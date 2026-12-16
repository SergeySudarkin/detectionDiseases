import cls from "./AuthPage.module.css";
import { useLocation } from "react-router-dom";
import { LoginForm } from "../../components/LoginForm/LoginForm";
import { RegisterForm } from "../../components/RegisterForm/RegisterForm";

export const AuthPage = () => {
    const location = useLocation();
    const isRegister = location.pathname === "/register";

    return (
        <section className={cls.auth}>
            <div className={cls.authWrapper}>
                <div className={`${cls.card} ${isRegister ? cls.flipped : ""}`}>
                    <div className={cls.login}>
                        <LoginForm />
                    </div>
                    <div className={cls.register}>
                        <RegisterForm />
                    </div>
                </div>
            </div>
        </section>
    );
};