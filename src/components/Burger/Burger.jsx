import cls from "./Burger.module.css"

export const Burger = ({ isMenuOpen, setIsMenuOpen }) => {
    return (
        <div className={cls.mobMenu} onClick={() => setIsMenuOpen(true)}>
            <label className={cls.mobBurger} aria-label="mobile navigation burger">
                <svg className={cls.mobIcon} xmlns="http://www.w3.org/2000/svg" width="25" height="22" viewBox="0 0 25 22" fill="none" aria-label="burger icon">
                    <line x1="0" y1="2" x2="25" y2="2" strokeWidth="3" />
                    <line x1="0" y1="11" x2="25" y2="11" strokeWidth="3" />
                    <line x1="0" y1="20" x2="25" y2="20" strokeWidth="3" />
                </svg>
            </label>
        </div>
    );
};
