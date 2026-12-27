
from contextlib import asynccontextmanager

import app.models  # Регистрация всех ORM-моделей

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import configure_mappers

from app.core.config import get_settings
from app.database.engine import Database
from app.api.v1.router import api_router
from app.services.questionnaire_loader import QuestionnaireLoader


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    database = Database(settings)
    questionnaire_loader = QuestionnaireLoader()


    try:
        configure_mappers()
        questionnaire_loader.load_all()
        # Проверяем доступность PostgreSQL
        async with database.engine.connect() as conn:
            await conn.execute(text("SELECT 1"))

        app.state.database = database
        app.state.questionnaire_loader = questionnaire_loader

        yield

    finally:
        await database.close()


app = FastAPI(
    title="Detection Diseases API",
    lifespan=lifespan,
)

@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    if request.url.path.startswith(("/api/v1/auth/", "/api/v1/account/")):
        # Never echo passwords, guest tokens or medical input in error responses.
        errors = [{k: err[k] for k in ("loc", "msg", "type")} for err in exc.errors()]
        return JSONResponse({"detail": errors}, status_code=422)
    return await request_validation_exception_handler(request, exc)


@app.middleware("http")
async def prevent_session_caching(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith(("/api/v1/screening/", "/api/v1/auth/", "/api/v1/account/")):
        response.headers["Cache-Control"] = "no-store"
    return response


app.include_router(
    api_router,
    prefix="/api/v1",
)