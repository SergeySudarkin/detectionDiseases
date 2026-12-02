
from pydantic import BaseModel, ConfigDict, Field, StrictStr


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

