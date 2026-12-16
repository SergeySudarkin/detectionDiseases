from app.models.access_audit import AccessAudit
from app.models.enums import AuditAction
from uuid import UUID, uuid4
from dataclasses import dataclass
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.screening_session import ScreeningSession
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.models.screening_answer import ScreeningAnswer
from app.schemas.questionnaire import BooleanQuestion, Questionnaire
from app.schemas.screening import ScreeningAnswerSave, ScreeningAnswerInput
from app.services.answer_validator import AnswerValidator
from app.models.screening_result import ScreeningResult
from app.services.scoring_engine import ScoringEngine
from datetime import datetime, timezone

from sqlalchemy import select
from app.services.scoring_engine import (
    ScoringEngine,
    IncompleteQuestionnaireError,
)

from app.schemas.screening import ScreeningAnswerItem

class ScreeningResultNotFound(Exception):
    pass

@dataclass(frozen=True)
class SavedAnswerResult:
    question_code: str
    answer: str
    weighted_score: int
    red_flag: bool
    red_flag_codes: list[str]


class ScreeningSessionNotFound(Exception):
    pass


class ScreeningSessionNotActive(Exception):
    pass



class ScreeningService:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def create_guest_session(
        self, questionnaire_id: str,
    ) -> ScreeningSession:
        screening = ScreeningSession(
            id=uuid4(),
            questionnaire_id=questionnaire_id,
            session_token=uuid4(),
            user_id=None,
        )

        async with self.session.begin():
            self.session.add(screening)
            self.session.add(AccessAudit(
                patient_id=screening.id, action=AuditAction.CREATE,
                object_type="guest.session", object_id=str(screening.id),
            ))
            await self.session.flush()

        await self.session.refresh(screening)

        return screening

    async def get_guest_session(
        self,
        session_id: UUID,
        session_token: UUID,
    ) -> ScreeningSession | None:
        statement = (
            select(ScreeningSession)
            .where(
                ScreeningSession.id == session_id,
                ScreeningSession.session_token == session_token,
                ScreeningSession.user_id.is_(None),
            )
        )

        result = await self.session.execute(statement)
        return result.scalar_one_or_none()
    
        
    async def save_answer(
        self,
        session_id: UUID,
        session_token: UUID,
        questionnaire: Questionnaire,
        question_code: str,
        answer: str,
    ) -> SavedAnswerResult:

        engine = ScoringEngine(questionnaire)

        # 1. Проверяем ответ по JSON.
        engine.validate_answer(
            question_code=question_code,
            answer=answer,
        )

        # 2. Вычисляем вес на сервере.
        weight = engine.get_answer_weight(
            question_code=question_code,
            answer=answer,
        )

        async with self.session.begin():

            # 3. Проверяем владение сессией.
            # Блокируем строку до завершения транзакции.
            stmt = (
                select(ScreeningSession)
                .where(
                    ScreeningSession.id == session_id,
                    ScreeningSession.session_token == session_token,
                    ScreeningSession.user_id.is_(None),
                )
                .with_for_update()
            )

            screening = (
                await self.session.execute(stmt)
            ).scalar_one_or_none()

            if screening is None:
                raise ScreeningSessionNotFound()

            current_status = screening.status

            if hasattr(current_status, "value"):
                current_status = current_status.value

            if current_status != "in_progress":
                raise ScreeningSessionNotActive()

            # 4. Получаем ранее зафиксированный результат.
            existing_result = (
                await self.session.execute(
                    select(ScreeningResult).where(
                        ScreeningResult.session_id == session_id
                    )
                )
            ).scalar_one_or_none()

            previous_flags = (
                set(existing_result.red_flag_codes or [])
                if existing_result is not None
                else set()
            )

            # 5. Сохраняем или обновляем ответ.
            insert_stmt = pg_insert(ScreeningAnswer).values(
                session_id=session_id,
                question_code=question_code,
                value={"answer": answer},
                weighted_score=weight,
            )

            upsert_stmt = insert_stmt.on_conflict_do_update(
                index_elements=[
                    ScreeningAnswer.session_id,
                    ScreeningAnswer.question_code,
                ],
                set_={
                    "value": {"answer": answer},
                    "weighted_score": weight,
                },
            )

            await self.session.execute(upsert_stmt)

            # 6. Получаем все текущие ответы сессии.
            answers_stmt = select(
                ScreeningAnswer.question_code,
                ScreeningAnswer.value,
            ).where(
                ScreeningAnswer.session_id == session_id
            )

            rows = (
                await self.session.execute(answers_stmt)
            ).all()

            answers = {
                code: value["answer"]
                for code, value in rows
            }

            # 7. Рассчитываем промежуточный результат.
            score = engine.calculate(
                answers,
                previous_red_flag_codes=previous_flags,
            )

            # 8. При наличии красного флага немедленно
            # фиксируем результат в PostgreSQL.
            if score.red_flag_codes:

                if existing_result is None:
                    existing_result = ScreeningResult(
                        session_id=session_id,
                        block_scores=score.block_scores,
                        total_score=score.total_score,
                        red_flag_codes=score.red_flag_codes,
                        level="red_flag",
                        weights_version=score.weights_version,
                    )

                    self.session.add(existing_result)

                else:
                    existing_result.block_scores = (
                        score.block_scores
                    )
                    existing_result.total_score = (
                        score.total_score
                    )
                    existing_result.red_flag_codes = (
                        score.red_flag_codes
                    )
                    existing_result.level = "red_flag"
                    existing_result.weights_version = (
                        score.weights_version
                    )

                await self.session.flush()

        return SavedAnswerResult(
            question_code=question_code,
            answer=answer,
            weighted_score=weight,
            red_flag=bool(score.red_flag_codes),
            red_flag_codes=score.red_flag_codes,
        )

    
    async def complete_session(
        self,
        session_id: UUID,
        session_token: UUID,
        questionnaire: Questionnaire,
    ) -> ScreeningResult:

        engine = ScoringEngine(questionnaire)

        async with self.session.begin():
            # Блокируем сессию, чтобы нельзя было
            # одновременно завершить её и изменить ответ.
            screening = (
                await self.session.execute(
                    select(ScreeningSession)
                    .where(
                        ScreeningSession.id == session_id,
                        ScreeningSession.session_token == session_token,
                        ScreeningSession.user_id.is_(None),
                    )
                    .with_for_update()
                )
            ).scalar_one_or_none()

            if screening is None:
                raise ScreeningSessionNotFound()

            status = screening.status
            if hasattr(status, "value"):
                status = status.value

            if status != "in_progress":
                raise ScreeningSessionNotActive()

            # Загружаем все ответы.
            rows = (
                await self.session.execute(
                    select(
                        ScreeningAnswer.question_code,
                        ScreeningAnswer.value,
                    ).where(
                        ScreeningAnswer.session_id == session_id
                    )
                )
            ).all()

            answers = {
                code: value["answer"]
                for code, value in rows
            }

            # Получаем ранее сохранённый результат
            # (он мог появиться после красного флага).
            existing_result = (
                await self.session.execute(
                    select(ScreeningResult).where(
                        ScreeningResult.session_id == session_id
                    )
                )
            ).scalar_one_or_none()

            previous_flags = (
                set(existing_result.red_flag_codes or [])
                if existing_result is not None
                else set()
            )

            # Требуем все обязательные ответы.
            score = engine.calculate(
                answers,
                require_complete=True,
                previous_red_flag_codes=previous_flags,
            )

            if score.level is None:
                raise ValueError(
                    "Completed questionnaire has no level"
                )

            # Создаём или обновляем итоговый результат.
            if existing_result is None:
                result = ScreeningResult(
                    session_id=session_id,
                    block_scores=score.block_scores,
                    total_score=score.total_score,
                    red_flag_codes=score.red_flag_codes,
                    level=score.level,
                    weights_version=score.weights_version,
                )
                self.session.add(result)
            else:
                result = existing_result
                result.block_scores = score.block_scores
                result.total_score = score.total_score
                result.red_flag_codes = score.red_flag_codes
                result.level = score.level
                result.weights_version = score.weights_version

            # Завершаем сессию.
            screening.status = "completed"
            screening.completed_at = datetime.now(timezone.utc)

            await self.session.flush()

            # Получаем простые значения до закрытия транзакции.
            # ORM-объект остаётся доступен, пока session не закрыта.

        return result

    
    async def get_session_result(
        self,
        session_id: UUID,
        session_token: UUID,
    ) -> ScreeningResult:

        screening = await self.get_guest_session(
            session_id=session_id,
            session_token=session_token,
        )

        if screening is None:
            raise ScreeningSessionNotFound()

        status = screening.status
        if hasattr(status, "value"):
            status = status.value

        if status != "completed":
            raise ScreeningSessionNotActive()

        result = (
            await self.session.execute(
                select(ScreeningResult).where(
                    ScreeningResult.session_id == session_id
                )
            )
        ).scalar_one_or_none()

        if result is None:
            raise ScreeningResultNotFound()

        return result


    async def get_saved_flags(self, session_id: UUID, session_token: UUID) -> list[str]:
        flags = await self.session.scalar(
            select(ScreeningResult.red_flag_codes)
            .join(ScreeningSession)
            .where(
                ScreeningSession.id == session_id,
                ScreeningSession.session_token == session_token,
                ScreeningSession.user_id.is_(None),
            )
        )
        return flags or []

    async def get_session_answers(
        self,
        session_id: UUID,
        session_token: UUID,
    ) -> list[ScreeningAnswerItem]:

        # Проверка права доступа.
        screening = await self.get_guest_session(
            session_id=session_id,
            session_token=session_token,
        )

        if screening is None:
            raise ScreeningSessionNotFound()

        # Получаем только ответы этой сессии.
        stmt = (
            select(
                ScreeningAnswer.question_code,
                ScreeningAnswer.value,
            )
            .where(
                ScreeningAnswer.session_id == session_id
            )
            .order_by(ScreeningAnswer.id)
        )

        rows = (await self.session.execute(stmt)).all()

        return [
            ScreeningAnswerItem(
                question_code=question_code,
                answer=value["answer"],
            )
            for question_code, value in rows
        ]




