import cls from "./Work.module.css";
import { CardWork } from "../CardWork/CardWork";

export const Work = () => {

    return (
        <section className={cls.work} id="work-id" aria-label="work section">
            <div className={cls.workWrapper}>
                <h2 className={cls.workTitle} aria-label="work title">Как это работает</h2>
                <div className={cls.workCards} aria-label="cards">
                    <CardWork icon={"Scenario"} title={"Выберите сценарий"} desc={"Определите, что вам нужно: пройти скрининг для оценки возможных рисков или воспользоваться личным кабинетом пациента."} />
                    <CardWork icon={"File"} title={"Заполните анкету"} desc={"Ответьте на вопросы о самочувствии, симптомах и особенностях состояния здоровья."} />
                    <CardWork icon={"Analysis"} title={"Обработка ответов"} desc={"Система обработает ваши ответы и оценит наличие признаков, которые могут указывать на необходимость дополнительного внимания."} />
                    <CardWork icon={"Chart"} title={"Получите результат"} desc={"Ознакомьтесь с результатами скрининга и предварительной оценкой выявленных факторов риска."} />
                    <CardWork icon={"Stethoscope"} title={"Узнайте дальнейшие действия"} desc={"Получите рекомендации по дальнейшим действиям и при необходимости обратитесь к врачу для консультации."} />
                    <CardWork icon={"Book"} title={"Изучайте полезные материалы"} desc={"Используйте библиотеку знаний, чтобы узнавать больше о ревматологических заболеваниях, симптомах и профилактике."} />
                </div>
            </div>
        </section>
    );
};
