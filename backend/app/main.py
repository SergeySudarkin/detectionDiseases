
from contextlib import asynccontextmanager

import app.models  # Регистрация всех ORM-моделей

from fastapi import FastAPI
from sqlalchemy import text
from sqlalchemy.orm import configure_mappers

from app.core.config import get_settings
from app.database.engine import Database
from app.api.v1.router import api_router



@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    database = Database(settings)

    try:
        configure_mappers()

        # Проверяем доступность PostgreSQL
        async with database.engine.connect() as conn:
            await conn.execute(text("SELECT 1"))

        app.state.database = database

        yield

    finally:
        await database.close()


app = FastAPI(
    title="Detection Diseases API",
    lifespan=lifespan,
)

app.include_router(
    api_router,
    prefix="/api/v1",
)