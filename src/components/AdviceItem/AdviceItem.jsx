import cls from "./AdviceItem.module.css"

export const AdviceItem = ({ advice, isOpen, onToggle }) => {

    return (
        <div className={`${cls.accordionItem} ${isOpen ? cls.open : ""}`}>
            <h3 className={cls.adviceQuestion} onClick={onToggle}>{advice.title}</h3>
            <div className={cls.adviceContent}>
                <p className={cls.adviceText}>{advice.text}</p>
            </div>
        </div>
    );
};
