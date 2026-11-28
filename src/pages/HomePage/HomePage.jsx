import cls from "./HomePage.module.css";
import { Screening } from "../../components/Screening/Screening";
import { Work } from "../../components/Work/Work";

export const HomePage = () => {
    return (
        <>
            <Screening />
            <Work />

            <div className={cls.explanationsItem}>
                <h2 className={cls.explanationsAdvice}>Медицинский совет</h2>
                <p className={cls.explanationsAdviceDesc}>Информационный блок с рекомендацией обратиться к врачу при беспокоящих симптомах.</p>
            </div>
        </>
    );
};
