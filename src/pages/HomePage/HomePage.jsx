import cls from "./HomePage.module.css";
import { Link } from "react-router-dom";

export const HomePage = () => {
    return (
        <>
            <section className={cls.screening}>
                <div className={cls.screeningWrapper}>
                    <h1 className={cls.title}>Заботьтесь о здоровье суставов</h1>
                    <p className={cls.desc}>Краткое описание назначения сайта</p>
                    <Link className={cls.screening} to="/">Пройти анкету</Link>
                </div>
            </section>
            <section className={cls.explanations}>
                <div className={cls.explanationsWrapper}>
                    <div id="how-it-works" className={cls.explanationsItem}>
                        <h2 className={cls.explanationsWork}>Как это работает</h2>
                        <p className={cls.explanationsWorkDesc}>Три коротких шага с объяснением процесса.</p>
                    </div>
                    <div className={cls.explanationsItem}>
                        <h2 className={cls.explanationsAdvice}>Медицинский совет</h2>
                        <p className={cls.explanationsAdviceDesc}>Информационный блок с рекомендацией обратиться к врачу при беспокоящих симптомах.</p>
                    </div>
                </div>
            </section>
        </>
    );
};
