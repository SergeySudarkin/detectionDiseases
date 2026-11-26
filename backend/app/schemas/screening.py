from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StrictStr,
)


class ScreeningAnswerInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question_code: StrictStr = Field(
        min_length=1,
        max_length=8,
    )

    answer: StrictStr = Field(min_length=1)


class ScreeningAnswerValidation(BaseModel):
    valid: Literal[True] = True
    question_code: str
    answer: str
    questionnaire_id: str
