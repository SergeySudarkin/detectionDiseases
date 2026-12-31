import cls from "./MobNav.module.css"
import { Link } from "react-router-dom";
import { Cross } from "../Cross/Cross";

export const MobNav = ({ dialogRef, onClose, signedIn, onLogout, logoutBusy, logoutError }) => {
    const closeMenu = () => dialogRef.current.close();

    return (
        <dialog ref={dialogRef} id="mobile-menu" className={cls.mob} aria-label="Меню сайта"
            onCancel={event => event.preventDefault()} onClose={onClose}>
            <div className="container">
                <Cross onClose={closeMenu} />
                <nav className={cls.mobNav} aria-label="Основная навигация">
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
            </div>
        </dialog>
    );
};
