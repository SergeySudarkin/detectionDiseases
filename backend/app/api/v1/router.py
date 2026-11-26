
from fastapi import APIRouter

from app.api.v1.endpoints import patients, questionnaires


api_router = APIRouter()

api_router.include_router(patients.router)
api_router.include_router(questionnaires.router)
