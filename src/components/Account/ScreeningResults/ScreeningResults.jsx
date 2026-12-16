
import cls from "./ScreeningResults.module.css";
import { Link } from "react-router-dom";
import { ClipboardCheck, CalendarDays, ChevronRight, AlertTriangle, ClipboardList } from "lucide-react";

// null — пользователь ещё не проходил скрининг
const lastResult = {
    date: "15 ноября 2026",
    score: 3,
    level: "Низкий",
    status: "low",
    hasRedFlags: true,
};

const screeningHistory = [
    {
        id: 1,
        date: "15 ноября 2026",
        score: 3,
        level: "Низкий",
        status: "low",
        hasRedFlags: true,
    },
    {
        id: 2,
        date: "20 октября 2026",
        score: 8,
        level: "Средний",
        status: "medium",
        hasRedFlags: false,
    },
    {
        id: 3,
        date: "10 сентября 2026",
        score: 14,
        level: "Высокий",
        status: "high",
        hasRedFlags: false,
    },
    {
        id: 4,
        date: "5 августа 2026",
        score: 3,
        level: "Низкий",
        status: "low",
        hasRedFlags: false,
    },
];

export const ScreeningResults = () => {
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
                    <h3>Результаты скрининга</h3>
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
                        <h4>История скринингов</h4>

                        {screeningHistory.map((item) => (
                            <div className={cls.historyItem} key={item.id}>
                                <div className={cls.historyInfo}>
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

                                    <Link
                                        to="#"
                                        className={cls.detailsLink}
                                        aria-label="Подробнее о результате"
                                    >
                                        <ChevronRight size={20} />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </section>
    );
};