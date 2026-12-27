import { useSignedIn } from "../../context/accountApi";
import cls from "./AuthPage.module.css";
import { Navigate, useLocation } from "react-router-dom";
import { LoginForm } from "../../components/LoginForm/LoginForm";
import { RegisterForm } from "../../components/RegisterForm/RegisterForm";

export const AuthPage = () => {
    const location = useLocation();
    if (useSignedIn()) {
        const from = location.state?.results;
        return <Navigate replace to={from?.pathname === "/results"
            ? { pathname: "/results", search: from.search } : "/account"} />;
    }
    const isRegister = location.pathname === "/register";

    return (
        <section className={cls.auth}>
            <div className={cls.authWrapper}>
                <div className={`${cls.card} ${isRegister ? cls.flipped : ""}`}>
                    <div className={cls.login} inert={isRegister} aria-hidden={isRegister}>
                        <LoginForm />
                    </div>
                    <div className={cls.register} inert={!isRegister} aria-hidden={!isRegister}>
                        <RegisterForm />
                    </div>
                </div>
            </div>
        </section>
    );
};
