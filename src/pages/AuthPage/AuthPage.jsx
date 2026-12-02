import cls from "./AuthPage.module.css";
import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { LoginForm } from "../../components/LoginForm/LoginForm";
import { RegisterForm } from "../../components/RegisterForm/RegisterForm";

export const AuthPage = () => {
    const location = useLocation();
    const [isRegister, setIsRegister] = useState(
        location.pathname === "/register"
    );

    useEffect(() => {
        setIsRegister(location.pathname === "/register");
    }, [location.pathname]);

    return (
        <section className={cls.auth}>
            <div className={cls.authWrapper}>
                <div className={`${cls.card} ${isRegister ? cls.flipped : ""}`}>
                    <div className={cls.login}>
                        <LoginForm
                            onSwitch={() => setIsRegister(true)}
                        />
                    </div>
                    <div className={cls.register}>
                        <RegisterForm
                            onSwitch={() => setIsRegister(false)}
                        />
                    </div>
                </div>
            </div>
        </section>
    );
};