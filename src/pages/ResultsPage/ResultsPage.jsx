
import cls from "./ResultsPage.module.css";
import { Link, Navigate, useOutletContext } from "react-router-dom";

const plural = new Intl.PluralRules("ru");
function points(value) {
    return value + " " + ({ one: "балл", few: "балла", many: "баллов" })[plural.select(value)];
}

export const ResultsPage = () => {
    const { quest, search, result, resetScreening, download, busy } = useOutletContext();
    if (!result) return <Navigate to={"/screening" + search} replace />;
    const questions = quest.blocks.flatMap(block => block.questions);

    const riskLabels = {
        low: "Низкий уровень настороженности",
        medium: "Средний уровень настороженности",
        high: "Высокий уровень настороженности",
        red_flag: search ? "Тестовый флаг" : "Требуется срочная медицинская оценка"
    };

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
                        {riskLabels[result.level]}
                    </p>

                    <p className={cls.score}>
                        {points(result.total_score)}
                    </p>
                </div>

                <div className={cls.description}>
                    <h3 className={cls.sectionTitle}>
                        Заключение
                    </h3>

                    <p>{result.result_text}</p>
                </div>

                <div className={cls.description}>
                    <h3 className={cls.sectionTitle}>Что повлияло на результат</h3>
                    <dl className={cls.breakdown}>
                        {quest.blocks.filter(b => Object.hasOwn(result.block_scores, b.code)).map(block =>
                            <div key={block.code}>
                                <dt>{block.title || block.code}</dt>
                                <dd>{points(result.block_scores[block.code])}</dd>
                            </div>
                        )}
                    </dl>
                    <p>Версия шкалы — {result.weights_version}</p>
                </div>

                {result.red_flag_codes.length > 0 && (
                    <div className={cls.redFlags}>
                        <h3 className={cls.sectionTitle}>
                            Обнаруженные красные флаги
                        </h3>

                        <p>Флаги учитывают все ответы «Да» за время прохождения, даже если позже ответ изменён.</p>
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
                        Учебный режим. Результат не заменяет консультацию врача.
                    </p>
                </div>

                <div className={cls.actions}>
                    <button className={cls.button} disabled={busy} onClick={download}>
                        Скачать PDF
                    </button>
                    <Link
                        to="/"
                        className={cls.button}
                    >
                        На главную
                    </Link>

                    <Link
                        to={"/screening" + search}
                        className={cls.button}
                        onClick={resetScreening}
                    >
                        Пройти анкетирование заново
                    </Link>
                </div>
            </div>
        </section>
    );
};
