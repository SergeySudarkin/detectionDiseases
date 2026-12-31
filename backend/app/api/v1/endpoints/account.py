from uuid import UUID

from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import select, update

from app.api.dependencies import QuestionnaireLoaderDep
from app.api.v1.endpoints.auth import CurrentSession
from app.api.v1.endpoints.screening import report_response, result_response
from app.models import ScreeningAnswer
from app.schemas.screening import ScreeningAnswerItem, ScreeningResultResponse
from app.database.dependencies import SessionDep
from app.models import AccessAudit, Medication, PatientProfile, ScreeningResult, ScreeningSession
from app.models.enums import AuditAction, SessionStatus
from app.schemas.account import GuestClaim, HistoryItem, MedicationInput, MedicationView, Profile

router = APIRouter(prefix="/account", tags=["Account"])


async def record_access(db, session, action, resource, object_id=None):
    db.add(AccessAudit(
        actor_user_id=session.user_id, patient_id=session.user_id,
        action=action, object_type=resource, object_id=str(object_id or session.user_id),
    ))
    await db.commit()


def profile_view(profile: PatientProfile) -> Profile:
    return Profile(name=profile.name, birthYear=profile.year_of_birth,
                   diagnosis=profile.diagnosis, sex=profile.sex)


@router.get("/profile")
async def get_profile(db: SessionDep, session: CurrentSession) -> Profile:
    profile = await db.get(PatientProfile, session.user_id)
    await record_access(db, session, AuditAction.READ, "profile")
    return profile_view(profile) if profile else Profile()


@router.patch("/profile")
async def edit_profile(data: Profile, db: SessionDep, session: CurrentSession) -> Profile:
    profile = await db.get(PatientProfile, session.user_id)
    if not profile:
        profile = PatientProfile(user_id=session.user_id)
        db.add(profile)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(profile, "year_of_birth" if field == "birthYear" else field, value)
    await record_access(db, session, AuditAction.UPDATE, "profile")
    return profile_view(profile)


@router.post("/screenings/{session_id}/claim", status_code=204)
async def claim_screening(session_id: UUID, data: GuestClaim, db: SessionDep, session: CurrentSession):
    claimed = await db.scalar(
        update(ScreeningSession).where(
            ScreeningSession.id == session_id,
            ScreeningSession.session_token == data.session_token,
            ScreeningSession.user_id.is_(None),
            ScreeningSession.status == SessionStatus.COMPLETED,
        ).values(user_id=session.user_id).returning(ScreeningSession.id)
    )
    if not claimed:
        raise HTTPException(404, "Завершённый гостевой скрининг не найден")
    await record_access(db, session, AuditAction.UPDATE, "screening.claim", claimed)


@router.get("/screenings")
async def history(db: SessionDep, session: CurrentSession, loader: QuestionnaireLoaderDep) -> list[HistoryItem]:
    rows = await db.execute(
        select(ScreeningSession, ScreeningResult).join(ScreeningSession.result)
        .where(ScreeningSession.user_id == session.user_id,
               ScreeningSession.status == SessionStatus.COMPLETED)
        .order_by(ScreeningSession.completed_at.desc())
    )
    items = []
    for screening, result in rows:
        form = loader.get(screening.questionnaire_id)
        items.append(HistoryItem(
            id=screening.id, date=screening.completed_at or result.created_at,
            score=result.total_score, status=result.level, hasRedFlags=bool(result.red_flag_codes),
            level=form.get_result_level_label(result.level.value) if form else result.level.value,
        ))
    await record_access(db, session, AuditAction.READ, "screenings")
    return items


def medication_view(item: Medication) -> MedicationView:
    return MedicationView(id=item.id, name=item.name, dosage=item.dose, **item.schedule)


def active_medications(user_id: UUID):
    return select(Medication).where(Medication.user_id == user_id, Medication.is_active)


@router.get("/medications")
async def medications(db: SessionDep, session: CurrentSession) -> list[MedicationView]:
    items = await db.scalars(active_medications(session.user_id).order_by(Medication.id))
    result = [medication_view(item) for item in items]
    await record_access(db, session, AuditAction.READ, "medications")
    return result


async def find_medication(db, user_id: UUID, item_id: int) -> Medication:
    item = await db.scalar(active_medications(user_id).where(Medication.id == item_id).with_for_update())
    if not item:
        raise HTTPException(404, "Препарат не найден")
    return item


def set_medication(item: Medication, data: MedicationInput):
    item.name = data.name
    item.dose = data.dosage
    item.schedule = data.model_dump(include={"frequency", "time", "reminder"})


@router.post("/medications", status_code=201)
async def add_medication(data: MedicationInput, db: SessionDep, session: CurrentSession) -> MedicationView:
    item = Medication(user_id=session.user_id)
    set_medication(item, data)
    db.add(item)
    await db.flush()
    await record_access(db, session, AuditAction.CREATE, "medication", item.id)
    return medication_view(item)


@router.put("/medications/{item_id}")
async def edit_medication(item_id: int, data: MedicationInput, db: SessionDep, session: CurrentSession) -> MedicationView:
    item = await find_medication(db, session.user_id, item_id)
    set_medication(item, data)
    await record_access(db, session, AuditAction.UPDATE, "medication", item.id)
    return medication_view(item)


@router.delete("/medications/{item_id}", status_code=204)
async def remove_medication(item_id: int, db: SessionDep, session: CurrentSession):
    item = await find_medication(db, session.user_id, item_id)
    item.is_active = False
    await record_access(db, session, AuditAction.DELETE, "medication", item.id)


async def owned_result(db, session, loader, session_id):
    row = (await db.execute(
        select(ScreeningSession.questionnaire_id, ScreeningSession.completed_at, ScreeningResult)
        .join(ScreeningSession.result)
        .where(ScreeningSession.id == session_id,
               ScreeningSession.user_id == session.user_id,
               ScreeningSession.status == SessionStatus.COMPLETED)
    )).one_or_none()
    if not row:
        raise HTTPException(404, "Результат не найден")
    questionnaire_id, completed_at, result = row
    form = loader.get(questionnaire_id)
    if not form:
        raise HTTPException(503, "Анкета недоступна")
    return form, result, completed_at


@router.get("/screenings/{session_id}")
async def screening_result(session_id: UUID, db: SessionDep, session: CurrentSession,
                           loader: QuestionnaireLoaderDep) -> ScreeningResultResponse:
    form, result, _ = await owned_result(db, session, loader, session_id)
    await record_access(db, session, AuditAction.READ, "screening.result", session_id)
    return result_response(session_id, form, result)


@router.get("/screenings/{session_id}/report.pdf", response_class=Response)
async def screening_report(session_id: UUID, db: SessionDep, session: CurrentSession,
                           loader: QuestionnaireLoaderDep):
    form, result, completed_at = await owned_result(db, session, loader, session_id)
    rows = await db.scalars(select(ScreeningAnswer).where(
        ScreeningAnswer.session_id == session_id
    ).order_by(ScreeningAnswer.id))
    answers = [ScreeningAnswerItem(question_code=row.question_code, answer=row.value["answer"])
               for row in rows]
    profile = await db.get(PatientProfile, session.user_id)
    await record_access(db, session, AuditAction.EXPORT, "screening.report", session_id)
    return report_response(
        form, answers, result, completed_at=completed_at, profile=profile, is_guest=False,
    )
