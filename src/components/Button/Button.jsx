import cls from "./Button.module.css";

export const Button = ({ onClick, isDisabled, children }) => {
    return (
        <button className={cls.btn} onClick={onClick} disabled={isDisabled}>
            {children}
        </button>
    );
};
