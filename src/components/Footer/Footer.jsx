import cls from "./Footer.module.css";
import { Link } from "react-router-dom";
import GitHubIcon from "../../assets/icons/github.svg?react";

export const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className={cls.footer}>
            <div className="container">
                <div className={cls.wrapper}>
                    <address className={cls.address}>
                        <div>
                            <Link className={cls.addressLink} to="/">Пользовательское соглашение</Link>
                            <Link className={cls.addressLink} to="/">Политика конфиденциальности</Link>
                        </div>
                        <p className={cls.addressCopyright}>&copy; Detection Diseases {currentYear}. Все права защищены.</p>
                    </address>
                    <div className={cls.socials}>
                        <Link className={cls.socialsLink} to="https://github.com/SergeySudarkin/detectionDiseases" target="_blank" aria-label="Репозиторий проекта на GitHub, откроется в новой вкладке">
                            <GitHubIcon className={cls.socialsLogo} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};
