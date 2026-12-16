from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class GuestSessionCreateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    questionnaire_id: str
    id: UUID
    session_token: UUID
    status: Literal["in_progress"]


class ScreeningSessionResponse(BaseModel):
    questionnaire_id: str
    id: UUID
    status: Literal[
        "in_progress",
        "completed",
        "abandoned",
    ]
    started_at: datetime
    completed_at: datetime | None
