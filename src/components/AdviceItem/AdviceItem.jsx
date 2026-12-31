import cls from "./AdviceItem.module.css"
import { useId } from "react";

export const AdviceItem = ({ advice, isOpen, onToggle }) => {
    const contentId = useId();

    return (
        <div className={`${cls.accordionItem} ${isOpen ? cls.open : ""}`}>
            <h3>
                <button type="button" className={cls.adviceQuestion} onClick={onToggle}
                    aria-expanded={isOpen} aria-controls={contentId}>
                    {advice.title}
                    <span className={cls.indicator} aria-hidden="true">+</span>
                </button>
            </h3>
            <div id={contentId} className={cls.adviceContent} inert={!isOpen} aria-hidden={!isOpen}>
                <p className={cls.adviceText}>{advice.text}</p>
            </div>
        </div>
    );
};
