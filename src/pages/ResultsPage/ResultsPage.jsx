
import cls from "./ResultsPage.module.css";
import quest from "../../json/rheuma_screening_v1.json";
import { useScreening } from "../../context/ScreeningContext";
import { calculateScreeningResult } from "../../helper/screening/calculateScreeningResult";
import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";

const plural = new Intl.PluralRules("ru");
const pointLabels = { one: "балл", few: "балла", many: "баллов" };

export const ResultsPage = () => {
    const navigate = useNavigate();

    const { answers } = useScreening();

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

                <section className={cls.description}>
                    <h3 className={cls.sectionTitle}>Баллы по блокам</h3>
                    <dl className={cls.breakdown}>
                        {quest.blocks.map(({ code, title }) => {
                            const score = result.blockScores[code];

                            return (
                                <div key={code}>
                                    <dt>{title || code}</dt>
                                    <dd>{score === undefined
                                        ? "Не входит в сумму"
                                        : `${score} ${pointLabels[plural.select(score)]}`}
                                    </dd>
                                </div>
                            );
                        })}
                    </dl>
                </section>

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
                    <div className={cls.navigationActions}>
                        <Link to="/" className={cls.button}>
                            На главную
                        </Link>

                        <Link
                            to="/screening"
                            state={{ restartedFromResults: true }}
                            className={cls.button}
                        >
                            Пройти анкетирование заново
                        </Link>
                    </div>

                    <button className={cls.button} type="button">
                        Скачать PDF
                    </button>
                </div>
            </div>
        </section>
    );
};
