
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, StrictStr

RESULT_NOTICE = (
    "Результаты анкетирования носят информационный характер, "
    "не являются медицинским диагнозом и не заменяют консультацию врача."
)


class ScreeningAnswerInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question_code: StrictStr = Field(
        min_length=1,
        max_length=8,
    )
    answer: StrictStr = Field(min_length=1)


class ScreeningAnswerSave(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answer: StrictStr = Field(min_length=1)


class ScreeningAnswerValidation(BaseModel):
    valid: bool = True
    question_code: str
    answer: str
    questionnaire_id: str



class ScreeningAnswerSaved(BaseModel):
    question_code: str
    answer: str
    weighted_score: int
    red_flag: bool
    red_flag_codes: list[str]
    saved: bool = True

class ScreeningResultResponse(BaseModel):
    session_id: UUID
    status: Literal["completed"]
    result_text: str
    level_label: str
    result_notice: str = RESULT_NOTICE
    total_score: int
    block_scores: dict[str, int]
    level: Literal[
        "low",
        "medium",
        "high",
        "red_flag",
    ]
    red_flag_codes: list[str]
    weights_version: str

class ScreeningAnswerItem(BaseModel):
    question_code: str
    answer: str


class ScreeningAnswersResponse(BaseModel):
    session_id: UUID
    answers: list[ScreeningAnswerItem]
    red_flag_codes: list[str]
