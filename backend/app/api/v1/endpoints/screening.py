
from typing import Annotated
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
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

from app.schemas.screening import (
    ScreeningAnswerSave,
    ScreeningAnswerSaved,
    ScreeningAnswersResponse,
    ScreeningAnswerItem,
)
from app.services.answer_validator import AnswerValidationError
from app.services.scoring_engine import ScoringError
from app.schemas.screening import ScreeningResultResponse
from app.services.scoring_engine import IncompleteQuestionnaireError
from app.services.screening_service import ScreeningResultNotFound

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
)

def parse_guest_token(
    credentials: HTTPAuthorizationCredentials,
) -> UUID:
    try:
        return UUID(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=401,
            detail="Invalid session token",
        ) from exc


@router.post(
    "/sessions",
    response_model=GuestSessionCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_guest_session(
    db: DbSession,
):
    service = ScreeningService(db)
    screening = await service.create_guest_session()

    return GuestSessionCreateResponse(
        id=screening.id,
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
    credentials: Annotated[
        HTTPAuthorizationCredentials,
        Security(guest_bearer),
    ],
):
    try:
        session_token = UUID(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=401,
            detail="Invalid guest session token",
        ) from exc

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
    credentials: Annotated[
        HTTPAuthorizationCredentials,
        Security(guest_bearer),
    ],
):
    try:
        session_token = UUID(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=401,
            detail="Invalid session token",
        ) from exc

    questionnaire = loader.get("rheuma_screening_v1")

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
    credentials: Annotated[
        HTTPAuthorizationCredentials,
        Security(guest_bearer),
    ],
):
    session_token = parse_guest_token(credentials)

    questionnaire = loader.get("rheuma_screening_v1")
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
        result_text=(questionnaire.result_texts or {}).get(level, ""),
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
    credentials: Annotated[
        HTTPAuthorizationCredentials,
        Security(guest_bearer),
    ],
):
    session_token = parse_guest_token(credentials)
    questionnaire = loader.get("rheuma_screening_v1")
    if questionnaire is None:
        raise HTTPException(status_code=503, detail="Questionnaire unavailable")

    service = ScreeningService(db)

    try:
        result = await service.get_session_result(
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

    level = (
        result.level.value
        if hasattr(result.level, "value")
        else result.level
    )

    return ScreeningResultResponse(
        result_text=(questionnaire.result_texts or {}).get(level, ""),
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
    credentials: Annotated[
        HTTPAuthorizationCredentials,
        Security(guest_bearer),
    ],
    response: Response,
):
    response.headers["Cache-Control"] = "no-store"

    session_token = parse_guest_token(credentials)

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
        red_flag_codes=await service.get_saved_flags(session_id, session_token),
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
    credentials: Annotated[
        HTTPAuthorizationCredentials,
        Security(guest_bearer),
    ],
):
    session_token = parse_guest_token(credentials)

    questionnaire = loader.get("rheuma_screening_v1")

    if questionnaire is None:
        raise HTTPException(
            status_code=503,
            detail="Questionnaire unavailable",
        )

    service = ScreeningService(db)

    try:
        # Метод уже проверяет токен и status=completed.
        result = await service.get_session_result(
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
