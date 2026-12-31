
from datetime import datetime
from typing import Annotated
from uuid import UUID

from fastapi import (
    APIRouter,
    Request,
    Depends,
    Header,
    HTTPException,
    Security,
    status,
    Response,
)
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.dependencies import get_db_session
from app.schemas.screening_session import (
    GuestSessionCreateResponse,
    ScreeningSessionResponse,
)
from app.services.screening_service import ScreeningService, ScreeningSessionNotActive, ScreeningSessionNotFound
from app.api.dependencies import QuestionnaireLoaderDep
from app.api.v1.endpoints.auth import find_auth_session

from app.schemas.screening import (
    ScreeningAnswerSave,
    ScreeningAnswerSaved,
    ScreeningAnswersResponse,
)
from app.models.access_audit import AccessAudit
from app.models.patient_profile import PatientProfile
from app.models.enums import AuditAction
from app.services.scoring_engine import ScoringEngine, ScoringError
from app.schemas.screening import ScreeningResultResponse
from app.services.scoring_engine import IncompleteQuestionnaireError

from app.services.screening_pdf_service import (
    generate_screening_pdf,
)
from app.services.screening_service import (
    ScreeningResultNotFound,
)


router = APIRouter(
    prefix="/screening",
    tags=["Screening"],
)

DbSession = Annotated[
    AsyncSession,
    Depends(get_db_session),
]

guest_bearer = HTTPBearer(
    scheme_name="GuestSessionToken",
    description="Токен гостевой сессии",
    auto_error=False,
)

async def guest_access(
    session_id: UUID,
    request: Request,
    response: Response,
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Security(guest_bearer)],
) -> tuple[UUID, str]:
    """Record the authorization decision before any answer or result is read."""
    response.headers["Cache-Control"] = "no-store"
    try:
        token = UUID(credentials.credentials) if credentials else None
    except ValueError:
        token = None

    # Commit separately so a rejected request cannot roll back its audit record.
    async with db.begin():
        guest = await ScreeningService(db).get_guest_session(session_id, token) if token else None
        form_id = guest.questionnaire_id if guest else None
        action = AuditAction.READ if request.method == "GET" else AuditAction.UPDATE
        if request.url.path.endswith("/report.pdf"):
            action = AuditAction.EXPORT
        decision = "allowed" if guest else "denied"
        db.add(AccessAudit(
            patient_id=session_id,
            action=action,
            object_type=f"guest.{request.scope['route'].name}.{decision}",
            object_id=str(session_id),
        ))
    if not token:
        raise HTTPException(401, "Invalid session token", headers={"WWW-Authenticate": "Bearer"})
    if not form_id:
        raise HTTPException(404, "Session not found")
    return token, form_id


Guest = Annotated[tuple[UUID, str], Depends(guest_access)]


@router.post(
    "/sessions",
    response_model=GuestSessionCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_guest_session(
    db: DbSession,
    loader: QuestionnaireLoaderDep,
    response: Response,
    questionnaire_id: str = "rheuma_screening_v1",
):
    response.headers["Cache-Control"] = "no-store"
    form = loader.get(questionnaire_id)
    if not form or not form.scoring:
        raise HTTPException(404, "Questionnaire unavailable")
    service = ScreeningService(db)
    screening = await service.create_guest_session(questionnaire_id)

    return GuestSessionCreateResponse(
        id=screening.id,
        questionnaire_id=screening.questionnaire_id,
        session_token=screening.session_token,
        status="in_progress",
    )


@router.get(
    "/sessions/{session_id}",
    response_model=ScreeningSessionResponse,
)
async def get_guest_session(
    session_id: UUID,
    db: DbSession,
    guest: Guest,
):
    session_token, _ = guest

    service = ScreeningService(db)

    screening = await service.get_guest_session(
        session_id=session_id,
        session_token=session_token,
    )

    if screening is None:
        raise HTTPException(
            status_code=404,
            detail="Guest session not found",
        )

    session_status = screening.status

    # Поддержка SQLAlchemy Enum и строковых статусов.
    if hasattr(session_status, "value"):
        session_status = session_status.value

    return ScreeningSessionResponse(
        id=screening.id,
        questionnaire_id=screening.questionnaire_id,
        status=session_status,
        started_at=screening.started_at,
        completed_at=screening.completed_at,
    )


@router.put(
    "/sessions/{session_id}/answers/{question_code}",
    response_model=ScreeningAnswerSaved,
)
async def save_screening_answer(
    session_id: UUID,
    question_code: str,
    data: ScreeningAnswerSave,
    db: DbSession,
    loader: QuestionnaireLoaderDep,
    guest: Guest,
):
    session_token, _ = guest

    questionnaire = loader.get(guest[1])

    if questionnaire is None:
        raise HTTPException(
            status_code=503,
            detail="Questionnaire unavailable",
        )

    service = ScreeningService(db)

    try:
        result = await service.save_answer(
            session_id=session_id,
            session_token=session_token,
            questionnaire=questionnaire,
            question_code=question_code,
            answer=data.answer,
        )

    except ScoringError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except ScreeningSessionNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Session not found",
        ) from exc

    except ScreeningSessionNotActive as exc:
        raise HTTPException(
            status_code=409,
            detail="Session is not in progress",
        ) from exc

    return ScreeningAnswerSaved(
        question_code=result.question_code,
        answer=result.answer,
        weighted_score=result.weighted_score,
        red_flag=result.red_flag,
        red_flag_codes=result.red_flag_codes,
    )


@router.post(
    "/sessions/{session_id}/complete",
    response_model=ScreeningResultResponse,
)
async def complete_screening_session(
    session_id: UUID,
    db: DbSession,
    loader: QuestionnaireLoaderDep,
    guest: Guest,
):
    session_token, _ = guest

    questionnaire = loader.get(guest[1])
    if questionnaire is None:
        raise HTTPException(
            status_code=503,
            detail="Questionnaire unavailable",
        )

    service = ScreeningService(db)

    try:
        result = await service.complete_session(
            session_id=session_id,
            session_token=session_token,
            questionnaire=questionnaire,
        )
    except ScreeningSessionNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Session not found",
        ) from exc
    except ScreeningSessionNotActive as exc:
        raise HTTPException(
            status_code=409,
            detail="Session is not in progress",
        ) from exc
    except IncompleteQuestionnaireError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    level = (
        result.level.value
        if hasattr(result.level, "value")
        else result.level
    )

    return ScreeningResultResponse(
        result_text=questionnaire.get_result_text(level),
        level_label=questionnaire.get_result_level_label(level),
        session_id=session_id,
        status="completed",
        total_score=result.total_score,
        block_scores=result.block_scores,
        level=level,
        red_flag_codes=result.red_flag_codes,
        weights_version=result.weights_version,
    )


@router.get(
    "/sessions/{session_id}/result",
    response_model=ScreeningResultResponse,
)
async def get_screening_result(
    loader: QuestionnaireLoaderDep,
    session_id: UUID,
    db: DbSession,
    guest: Guest,
):
    session_token, _ = guest
    questionnaire = loader.get(guest[1])
    if questionnaire is None:
        raise HTTPException(status_code=503, detail="Questionnaire unavailable")

    service = ScreeningService(db)

    try:
        _, result = await service.get_completed_session_with_result(
            session_id=session_id,
            session_token=session_token,
        )
    except ScreeningSessionNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Session not found",
        ) from exc
    except ScreeningSessionNotActive as exc:
        raise HTTPException(
            status_code=409,
            detail="Session is not completed",
        ) from exc
    except ScreeningResultNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Result not found",
        ) from exc

    return result_response(session_id, questionnaire, result)


def result_response(session_id, questionnaire, result):
    level = (
        result.level.value
        if hasattr(result.level, "value")
        else result.level
    )

    return ScreeningResultResponse(
        result_text=questionnaire.get_result_text(level),
        level_label=questionnaire.get_result_level_label(level),
        session_id=session_id,
        status="completed",
        total_score=result.total_score,
        block_scores=result.block_scores,
        level=level,
        red_flag_codes=result.red_flag_codes,
        weights_version=result.weights_version,
    )


@router.get(
    "/sessions/{session_id}/answers",
    response_model=ScreeningAnswersResponse,
)
async def get_screening_answers(
    session_id: UUID,
    db: DbSession,
    loader: QuestionnaireLoaderDep,
    guest: Guest,
    response: Response,
):
    response.headers["Cache-Control"] = "no-store"

    session_token, form_id = guest
    questionnaire = loader.get(form_id)
    if questionnaire is None:
        raise HTTPException(503, "Questionnaire unavailable")

    service = ScreeningService(db)

    try:
        answers = await service.get_session_answers(
            session_id=session_id,
            session_token=session_token,
        )

    except ScreeningSessionNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Session not found",
        ) from exc

    return ScreeningAnswersResponse(
        red_flag_codes=ScoringEngine(questionnaire).get_red_flag_codes({
            item.question_code: item.answer for item in answers
        }),
        session_id=session_id,
        answers=answers,
    )


@router.get(
    "/sessions/{session_id}/report.pdf",
    response_class=Response,
    responses={
        200: {
            "content": {
                "application/pdf": {}
            },
            "description": "PDF screening report",
        }
    },
)
async def download_screening_report(
    session_id: UUID,
    db: DbSession,
    loader: QuestionnaireLoaderDep,
    guest: Guest,
    x_account_token: Annotated[str | None, Header()] = None,
):
    session_token, _ = guest

    questionnaire = loader.get(guest[1])

    if questionnaire is None:
        raise HTTPException(
            status_code=503,
            detail="Questionnaire unavailable",
        )

    service = ScreeningService(db)

    try:
        # Метод уже проверяет токен и status=completed.
        screening, result = await service.get_completed_session_with_result(
            session_id=session_id,
            session_token=session_token,
        )

        # Получаем ответы той же гостевой сессии.
        answers = await service.get_session_answers(
            session_id=session_id,
            session_token=session_token,
        )

    except ScreeningSessionNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Session not found",
        ) from exc

    except ScreeningSessionNotActive as exc:
        raise HTTPException(
            status_code=409,
            detail="Session is not completed",
        ) from exc

    except ScreeningResultNotFound as exc:
        raise HTTPException(
            status_code=404,
            detail="Result not found",
        ) from exc

    if x_account_token:
        account = await find_auth_session(db, x_account_token)
        if account:
            profile = await db.get(PatientProfile, account.user_id)
            return report_response(
                questionnaire, answers, result, completed_at=screening.completed_at,
                profile=profile, is_guest=False,
            )
    return report_response(questionnaire, answers, result, completed_at=screening.completed_at)


def report_response(
    questionnaire, answers, result, *,
    completed_at: datetime | None,
    profile: PatientProfile | None = None, is_guest: bool = True,
):
    level = (
        result.level.value
        if hasattr(result.level, "value")
        else result.level
    )

    pdf_bytes = generate_screening_pdf(
        questionnaire=questionnaire,
        answers=answers,
        total_score=result.total_score,
        block_scores=result.block_scores,
        level=level,
        red_flag_codes=result.red_flag_codes or [],
        weights_version=result.weights_version,
        completed_at=completed_at,
        patient_name="Гость" if is_guest else (profile.name if profile else None),
        birth_year=profile.year_of_birth if profile else None,
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                'attachment; filename="screening-report.pdf"',
            "Cache-Control": "no-store",
            "Pragma": "no-cache",
            "X-Content-Type-Options": "nosniff",
        },
    )
