import cls from "./Advice.module.css"
import { AdviceItem } from "../AdviceItem/AdviceItem";
import { adviceList } from "../../helper/advices/advices";
import { useState } from "react";

export const Advice = () => {
    const [activeAdvice, setActiveAdvice] = useState(null);

    const handleToggle = (id) => {
        setActiveAdvice(prev => prev === id ? null : id);
    }

    return (
        <section className={cls.advice} aria-label="advice section">
            <div className={cls.adviceWrapper}>
                <h2 className={cls.adviceTitle} aria-label="advice title">Медицинский совет</h2>
                <p className={cls.adviceDesc}>Полезная информация о симптомах, профилактике и заботе о здоровье суставов.</p>
                <div className={cls.accordion}>
                    {adviceList.map(advice =>
                        <AdviceItem key={advice.id} advice={advice} isOpen={activeAdvice === advice.id} onToggle={() => handleToggle(advice.id)} />
                    )}
                </div>
            </div>
        </section>
    );
};
