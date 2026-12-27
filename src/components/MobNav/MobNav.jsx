import cls from "./MobNav.module.css"
import { Link } from "react-router-dom";
import { Cross } from "../Cross/Cross";

export const MobNav = ({ isMenuOpen, setIsMenuOpen, signedIn, onLogout, logoutBusy, logoutError }) => {
    const closeMenu = () => setIsMenuOpen(false);

    return (
        <div className={`${cls.mob} ${isMenuOpen ? cls.mobOpen : ""}`} inert={!isMenuOpen} aria-hidden={!isMenuOpen}>
            <div className="container">
                <nav className={cls.mobNav}>
                    <ul className={cls.mobList}>
                        <li className={cls.mobItem}>
                            <Link to="/#work-id" onClick={closeMenu}>
                                Как это работает
                            </Link>
                        </li>
                        <li className={cls.mobItem}>
                            <Link to="/library" onClick={closeMenu}>Библиотека знаний</Link>
                        </li>
                    </ul >
                </nav >
                <div className={cls.mobButtons}>
                    {signedIn ? <>
                        <Link to="/account" onClick={closeMenu}>Личный кабинет</Link>
                        <button type="button" disabled={logoutBusy} onClick={onLogout}>Выйти</button>
                    </> : <>
                        <Link to="/login" onClick={closeMenu}>Войти</Link>
                        <Link to="/register" onClick={closeMenu}>Зарегистрироваться</Link>
                    </>}
                    {logoutError && <p className={cls.error} role="alert">{logoutError}</p>}
                </div>
                <Cross isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
            </div>
        </div>
    );
};
