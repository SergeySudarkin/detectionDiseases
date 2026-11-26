
from fastapi import APIRouter, HTTPException

from app.api.dependencies import QuestionnaireLoaderDep
from app.schemas.screening import (
    ScreeningAnswerInput,
    ScreeningAnswerValidation,
)
from app.services.answer_validator import (
    AnswerValidator,
    AnswerValidationError,
)


router = APIRouter(
    prefix="/questionnaires",
    tags=["Questionnaires"],
)


@router.get("/")
async def list_questionnaires(
    loader: QuestionnaireLoaderDep,
):
    return {
        "questionnaires": loader.list_available()
    }


@router.get("/{questionnaire_id}")
async def get_questionnaire(
    questionnaire_id: str,
    loader: QuestionnaireLoaderDep,
):
    questionnaire = loader.get(questionnaire_id)

    print("Loader type:", type(loader))
    print("Questionnaire type:", type(questionnaire))
    print("Questionnaire ID:", questionnaire_id)

    if questionnaire is None:
        raise HTTPException(
            status_code=404,
            detail="Questionnaire not found",
        )

    # Не отдаём служебные замечания и веса клиенту.
    public_data = questionnaire.model_dump(
        exclude={"review"},
        exclude_none=True,
    )

    for block in public_data["blocks"]:
        for question in block["questions"]:
            question.pop("weights", None)

            for option in question.get("options", []):
                option.pop("weight", None)

    public_data.pop("scoring", None)

    return public_data


@router.post(
    "/{questionnaire_id}/validate-answer",
    response_model=ScreeningAnswerValidation,
)
async def validate_answer(
    questionnaire_id: str,
    data: ScreeningAnswerInput,
    loader: QuestionnaireLoaderDep,
):
    questionnaire = loader.get(questionnaire_id)

    if questionnaire is None:
        raise HTTPException(
            status_code=404,
            detail="Questionnaire not found",
        )

    try:
        validated = AnswerValidator.validate(
            questionnaire,
            data,
        )
    except AnswerValidationError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    return ScreeningAnswerValidation(
        question_code=validated.question_code,
        answer=validated.answer,
        questionnaire_id=questionnaire.id,
    )
