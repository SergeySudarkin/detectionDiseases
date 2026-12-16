
from contextlib import asynccontextmanager

import app.models  # Регистрация всех ORM-моделей

from fastapi import FastAPI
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

@app.middleware("http")
async def prevent_session_caching(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/v1/screening/"):
        response.headers["Cache-Control"] = "no-store"
    return response


app.include_router(
    api_router,
    prefix="/api/v1",
)