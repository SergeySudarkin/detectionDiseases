from __future__ import annotations

from typing import Annotated, Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
    ValidationInfo,
)


class ContractModel(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
    )


class ChoiceOption(ContractModel):
    value: str = Field(min_length=1)
    label: str = Field(min_length=1)
    weight: int | None = Field(default=None, ge=0)


class BooleanQuestion(ContractModel):
    code: str = Field(min_length=1, max_length=8)
    type: Literal["boolean"]
    text: str = Field(min_length=1)
    required: bool
    red_flag: bool = False

    # Старый формат тестовой анкеты
    weights: dict[Literal["yes", "no"], int] | None = None

    # Новый формат медицинской анкеты
    options: list[ChoiceOption] | None = None

    @model_validator(mode="after")
    def validate_boolean(self):
        if self.red_flag and self.weights is None and self.options is None:
            return self
        if (self.weights is None) == (self.options is None):
            raise ValueError(
                "Specify either weights or options"
            )

        if self.options is not None:
            values = [option.value for option in self.options]

            if len(values) != len(set(values)):
                raise ValueError("Duplicate option values")

            if set(values) != {"yes", "no"}:
                raise ValueError(
                    "Boolean options must be yes and no"
                )

        if self.weights is not None:
            if (
                set(self.weights) != {"yes", "no"}
                or any(weight < 0 for weight in self.weights.values())
            ):
                raise ValueError("Invalid boolean weights")

        return self


class SingleChoiceQuestion(ContractModel):
    code: str = Field(min_length=1, max_length=8)
    type: Literal["single_choice"]
    text: str = Field(min_length=1)
    required: bool

    options: list[ChoiceOption] = Field(min_length=2)
    red_flag: bool = False

    @model_validator(mode="after")
    def check_options(self):
        values = [option.value for option in self.options]

        if len(values) != len(set(values)):
            raise ValueError("Duplicate choice values")

        return self


Question = Annotated[
    BooleanQuestion | SingleChoiceQuestion,
    Field(discriminator="type"),
]


class QuestionnaireBlock(ContractModel):
    code: str = Field(min_length=1)
    title: str | None = None

    max_score: int | None = Field(
        default=None,
        ge=0,
    )

    red_flag: bool = False
    interrupt: bool = False

    questions: list[Question] = Field(
        min_length=1,
    )



class ScoringConfig(ContractModel):
    sum_blocks: list[str] = Field(min_length=1)

    thresholds: dict[
        Literal["low", "medium", "high"],
        list[int | None],
    ]

    red_flag_overrides: bool

    @model_validator(mode="after")
    def validate_thresholds(self):
        for level, bounds in self.thresholds.items():
            if len(bounds) != 2:
                raise ValueError(
                    f"Threshold '{level}' must contain "
                    "exactly two values"
                )

            lower, upper = bounds

            if lower is None:
                raise ValueError(
                    f"Lower bound for '{level}' cannot be null"
                )

            if lower < 0:
                raise ValueError(
                    f"Lower bound for '{level}' cannot be negative"
                )

            if upper is not None and upper < lower:
                raise ValueError(
                    f"Invalid threshold range for '{level}'"
                )

        return self



class PreviewConfig(ContractModel):
    clinical_use: Literal[False]
    scoring_enabled: Literal[False]
    urgent_routing_enabled: Literal[False]
    completion_text: str
    integration_note: str | None = None


class ReviewConfig(ContractModel):
    reference_question_codes: list[str] = []
    proposed_question_codes: list[str] = []
    proposed_urgent_question_codes: list[str] = []
    pending: list[str] = []
    topic_sources: list[dict[str, Any]] = []


class Questionnaire(ContractModel):
    id: str = Field(min_length=1)
    weights_version: str = Field(
        min_length=1,
        max_length=16,
    )

    language: str | None = None
    status: str | None = None
    preview: PreviewConfig | None = None

    blocks: list[QuestionnaireBlock] = Field(
        min_length=1,
    )

    scoring: ScoringConfig | None = None

    result_texts: dict[str, str] | None = None
    red_flag_label: str = "Требуется срочная медицинская оценка"
    urgent_text: str | None = None
    review: ReviewConfig | None = None


    def get_result_text(self, level: str) -> str:
        return (self.result_texts or {}).get(level, "Результат учебной шкалы.")

    def get_result_level_label(self, level: str) -> str:
        return {
            "low": "Низкий уровень настороженности",
            "medium": "Средний уровень настороженности",
            "high": "Высокий уровень настороженности",
            "red_flag": self.red_flag_label,
        }.get(level, level)

    @model_validator(mode="after")
    def validate_contract(self, info: ValidationInfo):
        block_codes = [block.code for block in self.blocks]

        if len(block_codes) != len(set(block_codes)):
            raise ValueError("Duplicate block codes")

        questions = [
            question
            for block in self.blocks
            for question in block.questions
        ]

        codes = [question.code for question in questions]

        if len(codes) != len(set(codes)):
            raise ValueError("Duplicate question codes")

        if self.status == "ui_preview":
            if self.preview is None or self.scoring is not None:
                raise ValueError(
                    "UI preview must disable scoring"
                )
        else:
            if self.preview is not None:
                raise ValueError(
                    "Preview configuration is only for UI previews"
                )

            if self.scoring is None:
                raise ValueError(
                    "Scoring configuration is required"
                )

        if self.scoring is not None:
            if not self.scoring.red_flag_overrides:
                raise ValueError(
                    "Red flag override must be enabled"
                )

            unknown = (
                set(self.scoring.sum_blocks)
                - set(block_codes)
            )

            # Фрагмент из Дополнения №1 ссылается на отсутствующие блоки.
            # Загрузчик рабочих анкет всегда использует строгую проверку.
            if unknown and (info.context or {}).get("reference_fragment"):
                self.status = "reference_fragment"
            elif unknown:
                raise ValueError(
                    f"Unknown scoring blocks: {sorted(unknown)}"
                )

            if set(self.scoring.thresholds) != {
                "low", "medium", "high"
            }:
                raise ValueError(
                    "Expected low, medium and high thresholds"
                )

            for block in self.blocks:
                if block.code not in self.scoring.sum_blocks:
                    continue

                for question in block.questions:
                    if isinstance(question, BooleanQuestion):
                        if question.weights is not None:
                            # Старый формат: weights
                            weights = list(question.weights.values())

                        elif question.options is not None:
                            # Новый формат: options[].weight
                            weights = [
                                option.weight
                                for option in question.options
                            ]

                        else:
                            raise ValueError(
                                f"Missing weights: {question.code}"
                            )

                    else:
                        # single_choice
                        weights = [
                            option.weight
                            for option in question.options
                        ]

                    if any(
                        weight is None or weight < 0
                        for weight in weights
                    ):
                        raise ValueError(
                            f"Invalid weights: {question.code}"
                        )


            thresholds = self.scoring.thresholds
            low = thresholds["low"]
            medium = thresholds["medium"]
            high = thresholds["high"]

            if not (
                low[0] == 0
                and low[1] is not None
                and medium[1] is not None
                and high[1] is None
                and medium[0] == low[1] + 1
                and high[0] == medium[1] + 1
            ):
                raise ValueError(
                    "Scoring thresholds must be continuous"
                )

        return self
