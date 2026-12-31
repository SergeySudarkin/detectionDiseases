import cls from "./Cross.module.css"

export const Cross = ({ onClose }) => {
    return (
        <div className={cls.mobMenu}>
            <button type="button" className={cls.mobCross} onClick={onClose} aria-label="Закрыть меню">
                <svg className={cls.mobIcon} xmlns="http://www.w3.org/2000/svg" width="25" height="22" viewBox="0 0 25 22" fill="none" aria-hidden="true">
                    <line x1="0" y1="0" x2="25" y2="22" strokeWidth="3" />
                    <line x1="0" y1="22" x2="25" y2="0" strokeWidth="3" />
                </svg>
            </button>
        </div >
    );
};
