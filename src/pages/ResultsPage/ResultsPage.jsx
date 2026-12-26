
import cls from "./ResultsPage.module.css";
import mainQuestionnaire from "../../json/rheuma_screening_v1.json";
import { Link, Navigate, useOutletContext } from "react-router-dom";

const plural = new Intl.PluralRules("ru");
function pointLabel(value) {
    return ({ one: "балл", few: "балла", many: "баллов" })[plural.select(value)];
}

export const ResultsPage = () => {
    const { quest, search, session, result, download, busy } = useOutletContext();
    if (!result) return <Navigate to={"/screening" + search} replace />;
    const isMainForm = quest.id === mainQuestionnaire.id;
    const questions = (isMainForm ? mainQuestionnaire : quest).blocks.flatMap(block => block.questions);
    const scoredBlocks = isMainForm ? quest.blocks : quest.blocks.filter(
        ({ code }) => Object.hasOwn(result.block_scores, code)
    );

    const riskClasses = {
        low: cls.low,
        medium: cls.medium,
        high: cls.high,
        red_flag: cls.redFlag
    };

    return (
        <section className={cls.results}>
            <div className={cls.wrapper}>
                <h2 className={cls.title}>
                    Результаты анкетирования
                </h2>

                <div className={`${cls.riskCard} ${riskClasses[result.level]}`}>
                    <p className={cls.riskLabel}>
                        {result.level_label}
                    </p>

                    <p className={cls.score}>
                        {result.total_score}<span> {isMainForm ? "баллов" : pointLabel(result.total_score)}</span>
                    </p>
                </div>

                <div className={cls.description}>
                    <h3 className={cls.sectionTitle}>
                        Заключение
                    </h3>

                    <p>{result.result_text}</p>
                </div>

                <section className={cls.description}>
                    <h3 className={cls.sectionTitle}>
                        {isMainForm ? "Баллы по блокам" : "Что повлияло на результат"}
                    </h3>
                    <dl className={cls.breakdown}>
                        {scoredBlocks.map(({ code, title }) => {
                            const score = result.block_scores[code];

                            return (
                                <div key={code}>
                                    <dt>{title || code}</dt>
                                    <dd>{score === undefined ? "Не входит в сумму" : `${score} ${pointLabel(score)}`}</dd>
                                </div>
                            );
                        })}
                    </dl>
                    {!isMainForm && <p>Версия шкалы — {result.weights_version}</p>}
                </section>

                {result.red_flag_codes.length > 0 && (
                    <div className={cls.redFlags}>
                        <h3 className={cls.sectionTitle}>
                            Обнаруженные красные флаги
                        </h3>

                        <ul>
                            {result.red_flag_codes.map((code) => (
                                <li key={code}>
                                    <strong>{code}.</strong> {questions.find(q => q.code === code)?.text}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className={cls.notice}>
                    <p>
                        {!isMainForm && "Учебный режим. "}
                        {result.result_notice}
                    </p>
                </div>

                <div className={cls.actions}>
                    <div className={cls.navigationActions}>
                        <Link to="/" className={cls.button}>
                            На главную
                        </Link>

                        <Link
                            to={"/screening" + search}
                            state={{ restartSessionId: session.id }}
                            className={cls.button}
                        >
                            Пройти анкетирование заново
                        </Link>
                    </div>

                    <button className={cls.button} type="button" disabled={busy} onClick={download}>
                        Скачать PDF
                    </button>
                </div>
            </div>
        </section>
    );
};
