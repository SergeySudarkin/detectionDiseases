
import json
from pathlib import Path

from app.schemas.questionnaire import Questionnaire


QUESTIONNAIRES_DIR = (
    Path(__file__).resolve().parents[1]
    / "questionnaires"
)


class QuestionnaireLoader:
    def __init__(
        self,
        directory: Path = QUESTIONNAIRES_DIR,
    ):
        self.directory = directory
        self._questionnaires: dict[str, Questionnaire] = {}

    def load_all(self) -> None:
        questionnaires = {}

        if not self.directory.is_dir():
            raise FileNotFoundError(
                f"Questionnaire directory not found: {self.directory}"
            )

        for path in sorted(self.directory.glob("*.json")):
            with path.open(encoding="utf-8") as file:
                raw_data = json.load(file)

            questionnaire = Questionnaire.model_validate(
                raw_data
            )

            if questionnaire.id != path.stem:
                raise ValueError(
                    f"Questionnaire ID mismatch: {path.name}"
                )

            if questionnaire.id in questionnaires:
                raise ValueError(
                    f"Duplicate questionnaire: {questionnaire.id}"
                )

            questionnaires[questionnaire.id] = questionnaire

        self._questionnaires = questionnaires

    def get(
        self,
        questionnaire_id: str,
    ) -> Questionnaire | None:
        return self._questionnaires.get(questionnaire_id)

    def list_available(self) -> list[str]:
        return sorted(self._questionnaires)
