import cls from "./MobNav.module.css"
import { Link } from "react-router-dom";
import { Button } from "../Button/Button";
import { Cross } from "../Cross/Cross";

export const MobNav = ({ isMenuOpen, setIsMenuOpen }) => {
    const closeMenu = () => setIsMenuOpen(false);

    return (
        <div className={`${cls.mob} ${isMenuOpen ? cls.mobOpen : ""}`}>
            <div className="container">
                <nav className={cls.mobNav}>
                    <ul className={cls.mobList}>
                        <li className={cls.mobItem}>
                            <Link to="/#how-it-works" onClick={closeMenu}>
                                Как это работает
                            </Link>
                        </li>
                        <li className={cls.mobItem}>
                            <Link to="/library" onClick={closeMenu}>Библиотека знаний</Link>
                        </li>
                    </ul >
                </nav >
                <div className={cls.mobButtons}>
                    <Button>Войти</Button>
                    <Button>Зарегистрироваться</Button>
                </div>
                <Cross isMenuOpen={isMenuOpen} setIsMenuOpen={setIsMenuOpen} />
            </div>
        </div>
    );
};
