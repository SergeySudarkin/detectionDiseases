
import cls from "./ResultsPage.module.css";
import quest from "../../json/rheuma_screening_v1.json";
import { useScreening } from "../../context/ScreeningContext";
import { calculateScreeningResult } from "../../helper/screening/calculateScreeningResult";
import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";

export const ResultsPage = () => {
    const navigate = useNavigate();

    const { answers, resetScreening } = useScreening();

    // Проверка заполнения обязательных вопросов
    const hasIncompleteQuestions = quest.blocks.some((block) =>
        block.questions.some(
            (question) =>
                question.required && !answers[question.code]
        )
    );

    useEffect(() => {
        if (hasIncompleteQuestions) {
            navigate("/screening", { replace: true });
        }
    }, [hasIncompleteQuestions, navigate]);

    const result = calculateScreeningResult(quest, answers);

    const riskLabels = {
        low: "Низкий уровень настороженности",
        medium: "Средний уровень настороженности",
        high: "Высокий уровень настороженности",
        red_flag: "Требуется срочная медицинская оценка"
    };

    const riskClasses = {
        low: cls.low,
        medium: cls.medium,
        high: cls.high,
        red_flag: cls.redFlag
    };

    const handleNewScreening = () => {
        resetScreening();
    };

    // Не показываем результаты, если анкета заполнена не полностью
    if (hasIncompleteQuestions) {
        return null;
    }

    return (
        <section className={cls.results}>
            <div className={cls.wrapper}>
                <h2 className={cls.title}>
                    Результаты анкетирования
                </h2>

                <div className={`${cls.riskCard} ${riskClasses[result.riskLevel]}`}>
                    <p className={cls.riskLabel}>
                        {riskLabels[result.riskLevel]}
                    </p>

                    <p className={cls.score}>
                        {result.totalScore}
                        <span> баллов</span>
                    </p>
                </div>

                <div className={cls.description}>
                    <h3 className={cls.sectionTitle}>
                        Заключение
                    </h3>

                    <p>{result.resultText}</p>
                </div>

                {result.redFlags.length > 0 && (
                    <div className={cls.redFlags}>
                        <h3 className={cls.sectionTitle}>
                            Обнаруженные красные флаги
                        </h3>

                        <ul>
                            {result.redFlags.map((flag) => (
                                <li key={flag.code}>
                                    <strong>{flag.code}.</strong> {flag.text}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className={cls.notice}>
                    <p>
                        Результаты анкетирования носят информационный характер,
                        не являются медицинским диагнозом и не заменяют
                        консультацию врача.
                    </p>
                </div>

                <div className={cls.actions}>
                    <Link
                        to="/"
                        className={cls.button}
                    >
                        На главную
                    </Link>

                    <Link
                        to="/screening"
                        className={cls.button}
                        onClick={handleNewScreening}
                    >
                        Пройти анкетирование заново
                    </Link>
                </div>
            </div>
        </section>
    );
};
