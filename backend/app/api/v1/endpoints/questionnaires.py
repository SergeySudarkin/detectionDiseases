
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
from app.schemas.questionnaire_public import PublicQuestionnaire
from app.services.questionnaire_public import to_public_questionnaire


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



@router.get(
    "/{questionnaire_id}",
    response_model=PublicQuestionnaire,
)
async def get_questionnaire(
    questionnaire_id: str,
    loader: QuestionnaireLoaderDep,
):
    questionnaire = loader.get(questionnaire_id)

    if questionnaire is None:
        raise HTTPException(
            status_code=404,
            detail="Questionnaire not found",
        )

    return to_public_questionnaire(questionnaire)



# @router.post(
#     "/{questionnaire_id}/validate-answer",
#     response_model=ScreeningAnswerValidation,
# )
# async def validate_answer(
#     questionnaire_id: str,
#     data: ScreeningAnswerInput,
#     loader: QuestionnaireLoaderDep,
# ):
#     questionnaire = loader.get(questionnaire_id)

#     if questionnaire is None:
#         raise HTTPException(
#             status_code=404,
#             detail="Questionnaire not found",
#         )

#     try:
#         validated = AnswerValidator.validate(
#             questionnaire,
#             data,
#         )
#     except AnswerValidationError as exc:
#         raise HTTPException(
#             status_code=422,
#             detail=str(exc),
#         ) from exc

#     return ScreeningAnswerValidation(
#         question_code=validated.question_code,
#         answer=validated.answer,
#         questionnaire_id=questionnaire.id,
#     )
