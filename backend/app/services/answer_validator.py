from dataclasses import dataclass

from app.schemas.questionnaire import (
    BooleanQuestion,
    Questionnaire,
    Question,
)
from app.schemas.screening import ScreeningAnswerInput


@dataclass(frozen=True)
class ValidatedAnswer:
    question_code: str
    answer: str
    question: Question


class AnswerValidationError(ValueError):
    pass


class AnswerValidator:

    @staticmethod
    def validate(
        questionnaire: Questionnaire,
        data: ScreeningAnswerInput,
    ) -> ValidatedAnswer:

        question = next(
            (
                question
                for block in questionnaire.blocks
                for question in block.questions
                if question.code == data.question_code
            ),
            None,
        )

        if question is None:
            raise AnswerValidationError(
                f"Unknown question: {data.question_code}"
            )

        if isinstance(question, BooleanQuestion):
            allowed_values = {"yes", "no"}
        else:
            allowed_values = {
                option.value
                for option in question.options
            }

        if data.answer not in allowed_values:
            raise AnswerValidationError(
                f"Invalid answer for {question.code}. "
                f"Allowed: {sorted(allowed_values)}"
            )

        return ValidatedAnswer(
            question_code=question.code,
            answer=data.answer,
            question=question,
        )
