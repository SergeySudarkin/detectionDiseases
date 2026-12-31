import cls from "./Burger.module.css"

export const Burger = ({ isMenuOpen, onOpen }) => {
    return (
        <div className={cls.mobMenu}>
            <button type="button" className={cls.mobBurger} onClick={onOpen}
                aria-label="Открыть меню" aria-haspopup="dialog" aria-controls="mobile-menu" aria-expanded={isMenuOpen}>
                <svg className={cls.mobIcon} xmlns="http://www.w3.org/2000/svg" width="25" height="22" viewBox="0 0 25 22" fill="none" aria-hidden="true">
                    <line x1="0" y1="2" x2="25" y2="2" strokeWidth="3" />
                    <line x1="0" y1="11" x2="25" y2="11" strokeWidth="3" />
                    <line x1="0" y1="20" x2="25" y2="20" strokeWidth="3" />
                </svg>
            </button>
        </div>
    );
};
