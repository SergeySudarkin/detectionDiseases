import { logout, useAction, useSignedIn } from "../../context/accountApi";
import cls from "./Header.module.css";
import { Link } from "react-router-dom";
import { Burger } from "../Burger/Burger";
import { MobNav } from "../MobNav/MobNav";
import { useEffect, useRef, useState } from "react";

export const Header = () => {
    const signedIn = useSignedIn();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);
    const { busy, error, run } = useAction();

    useEffect(() => {
        const desktop = window.matchMedia("(width > 1200px)");
        const closeOnDesktop = event => {
            if (event.matches) menuRef.current?.close();
        };
        desktop.addEventListener("change", closeOnDesktop);
        return () => desktop.removeEventListener("change", closeOnDesktop);
    }, []);

    function handleLogout() {
        run(async () => {
            await logout();
            menuRef.current?.close();
        });
    }

    return (
        <>
            <header className={cls.header}>
                <div className={`${cls.wrapper} container`}>
                    <div className={cls.logo}>
                        <Link to="/">
                            Detection <span>Diseases</span>
                        </Link>
                    </div>
                    <nav className={cls.menu} aria-label="Основная навигация">
                        <ul className={cls.menuList}>
                            <li className={cls.menuItem}>
                                <Link to="/#work-id">
                                    Как это работает
                                </Link>
                            </li>
                            <li className={cls.menuItem}>
                                <Link to="/library">Библиотека знаний</Link>
                            </li>
                        </ul >
                    </nav >
                    <div className={cls.headerLinks}>
                        {signedIn ? <>
                            <Link className={cls.authLink} to="/account">Личный кабинет</Link>
                            <button type="button" className={cls.authLink} disabled={busy} onClick={handleLogout}>Выйти</button>
                        </> : <>
                            <Link className={cls.authLink} to="/login">Войти</Link>
                            <Link className={cls.authLink} to="/register">Зарегистрироваться</Link>
                        </>}
                    </div>
                    <Burger isMenuOpen={isMenuOpen} onOpen={() => {
                        menuRef.current.showModal();
                        setIsMenuOpen(true);
                    }} />
                </div>
                {!isMenuOpen && error && <p className={cls.error} role="alert">{error}</p>}
            </header>
            <MobNav dialogRef={menuRef} onClose={() => setIsMenuOpen(false)} signedIn={signedIn}
                onLogout={handleLogout} logoutBusy={busy} logoutError={error} />
        </>
    );
};
