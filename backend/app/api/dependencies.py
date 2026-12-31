from typing import Annotated

from fastapi import Depends, Request

from app.services.questionnaire_loader import QuestionnaireLoader


def get_questionnaire_loader(
    request: Request,
) -> QuestionnaireLoader:
    return request.app.state.questionnaire_loader


QuestionnaireLoaderDep = Annotated[
    QuestionnaireLoader,
    Depends(get_questionnaire_loader),
]
