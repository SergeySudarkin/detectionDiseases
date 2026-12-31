
from app.schemas.questionnaire import (
    BooleanQuestion,
    Questionnaire,
)
from app.schemas.questionnaire_public import (
    PublicBlock,
    PublicOption,
    PublicQuestion,
    PublicQuestionnaire,
)


def to_public_questionnaire(
    questionnaire: Questionnaire,
) -> PublicQuestionnaire:
    blocks: list[PublicBlock] = []

    for block in questionnaire.blocks:
        questions: list[PublicQuestion] = []

        for question in block.questions:

            if isinstance(question, BooleanQuestion):
                if question.options is not None:
                    options = [
                        PublicOption(
                            value=option.value,
                            label=option.label,
                        )
                        for option in question.options
                    ]
                else:
                    options = [
                        PublicOption(value="yes", label="Да"),
                        PublicOption(value="no", label="Нет"),
                    ]
            else:
                options = [
                    PublicOption(
                        value=option.value,
                        label=option.label,
                    )
                    for option in question.options
                ]

            questions.append(
                PublicQuestion(
                    code=question.code,
                    type=question.type,
                    text=question.text,
                    required=question.required,
                    red_flag=question.red_flag or block.red_flag,
                    options=options,
                )
            )

        blocks.append(
            PublicBlock(
                code=block.code,
                title=block.title,
                questions=questions,
            )
        )

    return PublicQuestionnaire(
        id=questionnaire.id,
        weights_version=questionnaire.weights_version,
        language=questionnaire.language,
        clinical_use=False,
        urgent_text=questionnaire.urgent_text or (questionnaire.result_texts or {}).get(
            "red_flag", "Сработал тестовый флаг анкеты."
        ),
        blocks=blocks,
    )
