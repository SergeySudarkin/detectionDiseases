import cls from "./Footer.module.css";
import { Link } from "react-router-dom";
import GitHubIcon from "../../assets/icons/github.svg?react";

export const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className={cls.footer}>
            <div className="container">
                <div className={cls.wrapper}>
                    <address className={cls.address} aria-label="address">
                        <div>
                            <Link className={cls.addressLink} to="/" aria-label="link to terms of use">Пользовательское соглашение</Link>
                            <Link className={cls.addressLink} to="/" aria-label="link to privacy policy">Политика конфиденциальности</Link>
                        </div>
                        <p className={cls.addressCopyright} aria-label="copyright">&copy; Detection Diseases {currentYear}. Все права защищены.</p>
                    </address>
                    <div className={cls.socials} aria-label="socials">
                        <Link className={cls.socialsLink} to="https://github.com/SergeySudarkin/detectionDiseases" target="_blank" aria-label="link to github">
                            <GitHubIcon className={cls.socialsLogo} aria-label="github icon" />
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
};
