import cls from "./Screening.module.css";
import { Link } from "react-router-dom";

export const Screening = () => {
    return (
        <section className={cls.screening}>
            <div className={cls.screeningWrapper}>
                <div className={cls.content}>
                    <h1 className={cls.title}>Узнайте Предупредите Живите</h1>
                    <Link className={cls.quest} to="/screening">Пройти анкету</Link>
                </div>
                <p className={cls.desc}>Detection Diseases — платформа для раннего выявления ревматологических заболеваний. Сервис помогает оценить возможные риски с помощью интерактивного скрининга, получить рекомендации по дальнейшим действиям и ознакомиться с информацией о ревматологических заболеваниях. Платформа также предоставляет возможности для пациентов с уже установленным диагнозом.</p>
                <div className={cls.scroll} aria-label="hero scroll">
                    <span className={cls.scrollDown}>Scroll down</span>
                </div>
            </div>
        </section >
    );
};
