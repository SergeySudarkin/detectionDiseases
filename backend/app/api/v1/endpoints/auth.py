from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe
from typing import Annotated
from uuid import UUID

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Depends, HTTPException, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from starlette.concurrency import run_in_threadpool

from app.database.dependencies import SessionDep
from app.models import AuthSession, PatientProfile, User
from app.schemas.account import Credentials, Registration, Token

router = APIRouter(prefix="/auth", tags=["Authentication"])
bearer = HTTPBearer(scheme_name="AccountToken", auto_error=False)
hasher = PasswordHasher()
dummy_hash = hasher.hash(token_urlsafe())


def digest(value: str) -> bytes:
    return sha256(value.encode()).digest()


async def find_auth_session(db: SessionDep, token: str) -> AuthSession | None:
    return await db.scalar(select(AuthSession).where(
        AuthSession.token_hash == digest(token),
        AuthSession.expires_at > func.now(),
    ))


async def current_session(
    db: SessionDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Security(bearer)],
) -> AuthSession:
    if credentials:
        session = await find_auth_session(db, credentials.credentials)
        if session:
            return session
    raise HTTPException(401, "Требуется вход", headers={"WWW-Authenticate": "Bearer"})


CurrentSession = Annotated[AuthSession, Depends(current_session)]


async def issue_token(db: SessionDep, user_id: UUID) -> Token:
    token = token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(days=1)
    await db.execute(delete(AuthSession).where(AuthSession.expires_at <= func.now()))
    db.add(AuthSession(token_hash=digest(token), user_id=user_id, expires_at=expires))
    await db.commit()
    return Token(access_token=token, expires_at=expires)


@router.post("/register", status_code=201)
async def register(data: Registration, db: SessionDep) -> Token:
    password_hash = await run_in_threadpool(hasher.hash, data.password.get_secret_value())
    user_id = await db.scalar(
        insert(User).values(
            email_hash=digest(data.email.casefold()),
            password_hash=password_hash,
            consent_version="v1",
            consent_accepted_at=func.now(),
        ).on_conflict_do_nothing(index_elements=[User.email_hash]).returning(User.id)
    )
    if user_id is None:
        raise HTTPException(409, "Этот email уже зарегистрирован")
    db.add(PatientProfile(user_id=user_id))
    return await issue_token(db, user_id)


@router.post("/login")
async def login(data: Credentials, db: SessionDep) -> Token:
    user = await db.scalar(select(User).where(User.email_hash == digest(data.email.casefold())))
    try:
        await run_in_threadpool(
            hasher.verify, user.password_hash if user else dummy_hash, data.password.get_secret_value()
        )
    except VerificationError:
        raise HTTPException(401, "Неверный email или пароль") from None
    if not user:
        raise HTTPException(401, "Неверный email или пароль")
    return await issue_token(db, user.id)


@router.post("/logout", status_code=204)
async def logout(db: SessionDep, session: CurrentSession):
    await db.delete(session)
    await db.commit()
