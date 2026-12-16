from dataclasses import dataclass
from typing import Mapping, Literal

from app.schemas.questionnaire import (
    BooleanQuestion,
    Questionnaire,
    SingleChoiceQuestion,
)


ScreeningLevel = Literal[
    "low",
    "medium",
    "high",
    "red_flag",
]


class ScoringError(ValueError):
    """Ошибка проверки ответов или правил расчёта."""


class IncompleteQuestionnaireError(ScoringError):
    """Нельзя завершить анкету: не все обязательные ответы получены."""


@dataclass(frozen=True)
class ScoringResult:
    block_scores: dict[str, int]
    total_score: int
    level: ScreeningLevel | None
    red_flag_codes: list[str]
    is_complete: bool
    missing_required: list[str]
    weights_version: str


class ScoringEngine:
    def __init__(self, questionnaire: Questionnaire):
        if questionnaire.scoring is None:
            raise ScoringError(
                "Questionnaire does not support scoring"
            )

        if questionnaire.status == "reference_fragment":
            raise ScoringError("Reference fragment cannot be scored")

        if questionnaire.status == "ui_preview":
            raise ScoringError(
                "UI preview cannot be scored"
            )

        self.questionnaire = questionnaire
        self.scoring = questionnaire.scoring

        # Индекс вопросов и их блоков.
        self.questions = {}
        self.question_blocks = {}

        for block in questionnaire.blocks:
            for question in block.questions:
                if question.code in self.questions:
                    raise ScoringError(
                        f"Duplicate question: {question.code}"
                    )

                self.questions[question.code] = question
                self.question_blocks[question.code] = block

        self.red_flag_question_codes = {
            question.code
            for block in questionnaire.blocks
            for question in block.questions
            if question.red_flag or block.red_flag
        }

    def validate_answer(
        self,
        question_code: str,
        answer: str,
    ) -> None:
        """Проверить ответ по JSON-контракту."""

        question = self.questions.get(question_code)

        if question is None:
            raise ScoringError(
                f"Unknown question: {question_code}"
            )

        if not isinstance(answer, str):
            raise ScoringError(
                f"Answer for {question_code} must be a string"
            )

        if isinstance(question, BooleanQuestion):
            allowed = {"yes", "no"}

        elif isinstance(question, SingleChoiceQuestion):
            allowed = {
                option.value
                for option in question.options
            }

        else:
            raise ScoringError(
                f"Unsupported question type: {question_code}"
            )

        if answer not in allowed:
            raise ScoringError(
                f"Invalid answer '{answer}' for {question_code}. "
                f"Allowed: {sorted(allowed)}"
            )

    def get_answer_weight(
        self,
        question_code: str,
        answer: str,
    ) -> int:
        """
        Вычислить числовой вес одного ответа.

        Красные флаги не участвуют в сумме,
        поэтому их числовой вес равен 0.
        """

        self.validate_answer(question_code, answer)

        if question_code in self.red_flag_question_codes:
            return 0

        question = self.questions[question_code]

        if isinstance(question, BooleanQuestion):
            if question.weights is not None:
                weight = question.weights[answer]

            elif question.options is not None:
                weight = next(
                    option.weight
                    for option in question.options
                    if option.value == answer
                )
            else:
                weight = None

        else:
            weight = next(
                option.weight
                for option in question.options
                if option.value == answer
            )

        if weight is None:
            raise ScoringError(
                f"Missing weight for {question_code}"
            )

        if weight < 0:
            raise ScoringError(
                f"Negative weight for {question_code}"
            )

        return weight

    def calculate(
        self,
        answers: Mapping[str, str],
        *,
        require_complete: bool = False,
        previous_red_flag_codes: set[str] | None = None,
    ) -> ScoringResult:
        """
        Рассчитать результат по ответам.

        require_complete:
            True — требовать все обязательные ответы.

        previous_red_flag_codes:
            Ранее зафиксированные красные флаги
            из доверенного состояния сессии.
        """

        for question_code, answer in answers.items():
            self.validate_answer(question_code, answer)

        missing_required = [
            question.code
            for block in self.questionnaire.blocks
            for question in block.questions
            if question.required
            and question.code not in answers
        ]

        if require_complete and missing_required:
            raise IncompleteQuestionnaireError(
                "Missing required answers: "
                + ", ".join(missing_required)
            )

        block_scores = {
            block_code: 0
            for block_code in self.scoring.sum_blocks
        }

        # Только блоки из scoring.sum_blocks.
        for question_code, answer in answers.items():
            block = self.question_blocks[question_code]

            if block.code not in block_scores:
                continue

            block_scores[block.code] += (
                self.get_answer_weight(question_code, answer)
            )

        total_score = sum(block_scores.values())

        # Находим новые красные флаги.
        current_red_flags = {
            code
            for code, answer in answers.items()
            if code in self.red_flag_question_codes
            and answer == "yes"
        }

        # Учитываем ранее зафиксированные флаги.
        previous = previous_red_flag_codes or set()

        if not previous.issubset(self.red_flag_question_codes):
            raise ScoringError(
                "Unknown previously recorded red flag"
            )

        red_flag_codes = sorted(
            current_red_flags | previous
        )

        is_complete = not missing_required

        if red_flag_codes:
            # Приоритет выше любых числовых порогов.
            level: ScreeningLevel | None = "red_flag"

        elif not is_complete:
            # Неполная анкета без красных флагов.
            level = None

        else:
            level = self._get_level(total_score)

        return ScoringResult(
            block_scores=block_scores,
            total_score=total_score,
            level=level,
            red_flag_codes=red_flag_codes,
            is_complete=is_complete,
            missing_required=missing_required,
            weights_version=self.questionnaire.weights_version,
        )

    def _get_level(self, score: int) -> ScreeningLevel:
        """Определить уровень из порогов JSON."""

        for level in ("low", "medium", "high"):
            lower, upper = self.scoring.thresholds[level]

            if score >= lower and (
                upper is None or score <= upper
            ):
                return level

        raise ScoringError(
            f"No threshold defined for score={score}"
        )
