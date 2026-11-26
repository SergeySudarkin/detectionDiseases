import cls from "./Explanations.module.css";

export const Explanations = () => {

    return (
        <section className={cls.explanations}>
            <div className={cls.explanationsWrapper}>
                <div id="how-it-works" className={cls.explanationsItem}>
                    <h2 className={cls.explanationsWork}>Как это работает</h2>
                    <p className={cls.explanationsWorkDesc}>Шаги с объяснением процесса.</p>
                </div>
                <div className={cls.explanationsItem}>
                    <h2 className={cls.explanationsAdvice}>Медицинский совет</h2>
                    <p className={cls.explanationsAdviceDesc}>Информационный блок с рекомендацией обратиться к врачу при беспокоящих симптомах.</p>
                </div>
            </div>
        </section>
    );
};
