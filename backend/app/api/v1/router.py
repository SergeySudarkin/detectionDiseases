
from fastapi import APIRouter

from app.api.v1.endpoints import questionnaires, screening


api_router = APIRouter()

api_router.include_router(screening.router)
api_router.include_router(questionnaires.router)