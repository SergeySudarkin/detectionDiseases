import { request, useAction } from "../../../context/accountApi";

import cls from "./ScreeningResults.module.css";
import { Link } from "react-router-dom";
import { ClipboardCheck, CalendarDays, ChevronRight, AlertTriangle, ClipboardList } from "lucide-react";

import { useState } from "react";
import { savePdf } from "../../../context/screeningApi";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long" });

export const ScreeningResults = ({ history }) => {
    const [detail, setDetail] = useState(null);
    const { run, busy, error } = useAction();
    const screeningHistory = history.map(item => ({ ...item, date: dateFormat.format(new Date(item.date)) }));
    const lastResult = screeningHistory[0];

    function toggle(id) {
        run(async () => {
            setDetail(detail?.session_id === id ? null : await request("/account/screenings/" + id));
        });
    }

    const getStatusClass = (status) => {
        switch (status) {
            case "low":
                return cls.low;
            case "medium":
                return cls.medium;
            case "high":
                return cls.high;
            default:
                return "";
        }
    };

    return (
        <section className={cls.results}>
            <div className={cls.header}>
                <div className={cls.title}>
                    <ClipboardCheck size={22} />
                    <h2>Результаты скрининга</h2>
                </div>
            </div>

            {!lastResult ? (
                <div className={cls.empty}>
                    <ClipboardList size={30} />
                    <p>Вы ещё не проходили скрининг</p>
                    <span>
                        Результаты пройденных скринингов будут отображаться здесь
                    </span>
                    <Link to="/screening" className={cls.startLink}>
                        Пройти анкету
                    </Link>
                </div>
            ) : (
                <>
                    <div className={cls.lastResult}>
                        <div className={cls.resultInfo}>
                            <span className={cls.caption}>
                                Последний скрининг
                            </span>

                            <div className={cls.date}>
                                <CalendarDays size={16} />
                                <span>{lastResult.date}</span>
                            </div>
                        </div>

                        <div className={cls.score}>
                            <span className={cls.scoreValue}>
                                {lastResult.score}
                            </span>
                            <span className={cls.scoreLabel}>баллов</span>
                        </div>

                        <div className={cls.level}>
                            <span className={cls.caption}>
                                Уровень настороженности
                            </span>

                            {lastResult.hasRedFlags ? (
                                <div className={cls.redFlags}>
                                    <AlertTriangle size={17} />
                                    <span>Обнаружены красные флаги</span>
                                </div>
                            ) : (
                                <span
                                    className={`${cls.levelBadge} ${getStatusClass(
                                        lastResult.status
                                    )}`}
                                >
                                    {lastResult.level}
                                </span>
                            )}
                        </div>

                        {lastResult.hasRedFlags && (
                            <div className={cls.warning}>
                                <AlertTriangle size={20} />
                                <div>
                                    <strong>Обратите внимание</strong>
                                    <p>
                                        Обнаружены признаки, требующие срочной медицинской оценки.
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className={cls.history}>
                        <h3>История скринингов</h3>

                        {screeningHistory.map((item) => (
                            <div key={item.id}>
                                <div className={cls.historyItem}>
                                    <div className={cls.historyInfo} id={`screening-summary-${item.id}`}>
                                        <span className={cls.historyDate}>
                                            {item.date}
                                        </span>

                                        <span className={cls.historyScore}>
                                            {item.score} баллов
                                        </span>
                                    </div>

                                    <div className={cls.historyRight}>
                                        {item.hasRedFlags ? (
                                            <span
                                                className={`${cls.levelBadge} ${cls.redFlagsBadge}`}
                                            >
                                                <AlertTriangle size={14} />
                                                Красные флаги
                                            </span>
                                        ) : (
                                            <span
                                                className={`${cls.levelBadge} ${getStatusClass(
                                                    item.status
                                                )}`}
                                            >
                                                {item.level}
                                            </span>
                                        )}

                                        <button
                                            type="button"
                                            disabled={busy}
                                            aria-expanded={detail?.session_id === item.id}
                                            aria-controls={`screening-detail-${item.id}`}
                                            aria-describedby={`screening-summary-${item.id}`}
                                            onClick={() => toggle(item.id)}
                                            className={cls.detailsLink}
                                            aria-label="Подробнее о результате"
                                        >
                                            <ChevronRight size={20} />
                                        </button>
                                    </div>
                                </div>
                                <div className={cls.detail} id={`screening-detail-${item.id}`}
                                    hidden={detail?.session_id !== item.id}>
                                    {detail?.session_id === item.id && <>
                                        <strong>{detail.level_label}</strong>
                                        <p>{detail.result_text}</p>
                                        <p>{detail.result_notice}</p>
                                        <button type="button" className={cls.startLink} disabled={busy} onClick={() => run(async () => {
                                            savePdf(await request("/account/screenings/" + item.id + "/report.pdf"));
                                        })}>Скачать PDF</button>
                                    </>}
                                </div>
                            </div>
                        ))}
                        {error && <p role="alert">{error}</p>}
                    </div>
                </>
            )}
        </section>
    );
};
