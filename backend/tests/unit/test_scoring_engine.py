import pytest

from app.services.questionnaire_loader import (
    QuestionnaireLoader,
)
from app.services.scoring_engine import (
    ScoringEngine,
    ScoringError,
    IncompleteQuestionnaireError,
)


@pytest.fixture
def engine():
    loader = QuestionnaireLoader()
    loader.load_all()

    questionnaire = loader.get("rheuma_screening_v1")
    assert questionnaire is not None

    return ScoringEngine(questionnaire)


def make_complete_answers(engine, choose_max=False):
    """Создать синтетические ответы на все вопросы."""

    answers = {}

    for code, question in engine.questions.items():
        if code in engine.red_flag_question_codes:
            answers[code] = "no"
            continue

        if question.type == "boolean":
            weights = {
                value: engine.get_answer_weight(code, value)
                for value in ("yes", "no")
            }

        else:
            weights = {
                option.value: engine.get_answer_weight(
                    code, option.value
                )
                for option in question.options
            }

        chooser = max if choose_max else min
        answers[code] = chooser(
            weights,
            key=weights.get,
        )

    return answers


def test_answer_weight(engine):
    assert engine.get_answer_weight("A1", "yes") == 1
    assert engine.get_answer_weight("A1", "no") == 0
    assert engine.get_answer_weight("A2", "small") == 2


def test_invalid_answer(engine):
    with pytest.raises(ScoringError):
        engine.get_answer_weight("A1", "banana")


def test_low_level(engine):
    answers = make_complete_answers(engine)

    result = engine.calculate(
        answers,
        require_complete=True,
    )

    assert result.total_score == 0
    assert result.is_complete is True
    assert result.level == "low"
    assert result.red_flag_codes == []


def test_medium_level(engine):
    answers = make_complete_answers(engine)

    answers["A1"] = "yes"
    answers["A3"] = "yes"
    answers["A6"] = "gt60"

    result = engine.calculate(
        answers,
        require_complete=True,
    )

    assert result.total_score == 5
    assert result.level == "medium"


def test_high_level(engine):
    answers = make_complete_answers(
        engine,
        choose_max=True,
    )

    result = engine.calculate(
        answers,
        require_complete=True,
    )

    assert result.total_score >= 11
    assert result.level == "high"


def test_red_flag_priority(engine):
    # Неполная анкета, но есть красный флаг.
    result = engine.calculate({
        "A1": "no",
        "V1": "yes",
    })

    assert result.is_complete is False
    assert result.level == "red_flag"
    assert result.red_flag_codes == ["V1"]


def test_red_flag_remains_after_continuation(engine):
    result = engine.calculate(
        {"A1": "yes", "V1": "no"},
        previous_red_flag_codes={"V1"},
    )

    assert result.level == "red_flag"
    assert "V1" in result.red_flag_codes


def test_incomplete_questionnaire(engine):
    result = engine.calculate({"A1": "yes"})

    assert result.is_complete is False
    assert result.level is None
    assert len(result.missing_required) > 0

    with pytest.raises(IncompleteQuestionnaireError):
        engine.calculate(
            {"A1": "yes"},
            require_complete=True,
        )


def test_unknown_question(engine):
    with pytest.raises(ScoringError):
        engine.calculate({"UNKNOWN": "yes"})


@pytest.mark.parametrize("total,level", [(4, "low"), (5, "medium"), (10, "medium"), (11, "high")])
def test_thresholds(engine, total, level):
    answers = make_complete_answers(engine)
    answers.update(A1="yes", A2="large", A3="yes")
    if total >= 10:
        answers.update(A4="yes", A7="yes", B1="yes")
    if total in (5, 11):
        answers["A5"] = "yes"
    result = engine.calculate(answers, require_complete=True)
    assert (result.total_score, result.level) == (total, level)


@pytest.mark.parametrize("code", ["V1", "V2", "V3", "V4"])
def test_each_flag_overrides_high_after_change(engine, code):
    answers = make_complete_answers(engine, choose_max=True)
    answers[code] = "yes"
    first = engine.calculate(answers)
    assert first.red_flag_codes == [code]
    answers[code] = "no"
    result = engine.calculate(answers, previous_red_flag_codes=set(first.red_flag_codes))
    assert (result.total_score, result.level) == (29, "red_flag")


def test_demo_scale():
    loader = QuestionnaireLoader()
    loader.load_all()
    demo = ScoringEngine(loader.get("sprint1_demo_scale_v1"))
    for value, level in [("zero", "medium"), ("two", "high")]:
        result = demo.calculate({"T1": "yes", "T2": value, "X1": "no"}, require_complete=True)
        assert result.level == level
    assert demo.calculate({"X1": "yes"}).level == "red_flag"


def test_reference_fragment_is_not_a_runnable_scale():
    from app.schemas.questionnaire import Questionnaire
    from pydantic import ValidationError

    loader = QuestionnaireLoader()
    loader.load_all()
    raw = loader.get("sprint1_demo_scale_v1").model_dump()
    raw["blocks"][1]["questions"][0]["code"] = "В1"
    raw["scoring"]["sum_blocks"].extend(["Б", "Г"])
    with pytest.raises(ValidationError, match="Unknown scoring blocks"):
        Questionnaire.model_validate(raw)
    fragment = Questionnaire.model_validate(raw, context={"reference_fragment": True})
    with pytest.raises(ScoringError, match="fragment"):
        ScoringEngine(fragment)
