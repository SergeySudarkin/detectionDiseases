
from typing import Literal

from pydantic import BaseModel, ConfigDict


class PublicOption(BaseModel):
    model_config = ConfigDict(extra="forbid")

    value: str
    label: str


class PublicQuestion(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str
    type: Literal["boolean", "single_choice"]
    text: str
    red_flag: bool
    required: bool
    options: list[PublicOption]


class PublicBlock(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str
    title: str | None = None
    questions: list[PublicQuestion]


class PublicQuestionnaire(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    weights_version: str
    language: str | None = None
    clinical_use: bool
    urgent_text: str
    blocks: list[PublicBlock]
