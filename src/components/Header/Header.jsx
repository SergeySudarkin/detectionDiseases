import cls from "./Header.module.css";
import { Link } from "react-router-dom";
import { Button } from "../Button/Button";
import { Burger } from "../Burger/Burger";
import { MobNav } from "../MobNav/MobNav";
import { useState } from "react";

export const Header = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <>
            <header className={cls.header}>
                <div className={`${cls.wrapper} container`}>
                    <div className={cls.logo}>
                        <Link to="/">
                            Detection <span>Diseases</span>
                        </Link>
                    </div>
                    <nav className={cls.menu}>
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
                        <Link className={cls.authLink} to="/login">Войти</Link>
                        <Link className={cls.authLink} to="/register">Зарегистрироваться</Link>
                    </div>
                    <Burger isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
                </div>
            </header>
            <MobNav isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
        </>
    );
};
