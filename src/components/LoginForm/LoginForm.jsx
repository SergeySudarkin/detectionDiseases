import cls from "./LoginForm.module.css";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export const LoginForm = ({ onSwitch }) => {
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        e.currentTarget.reset();
        setShowPassword(false);
        navigate("/account");
    };

    return (
        <div className={cls.formWrapper}>
            <h2 className={cls.title}>Вход</h2>

            <form className={cls.form} onSubmit={handleSubmit}>
                <label className={cls.label}>
                    <input
                        className={cls.input}
                        type="email"
                        name="email"
                        placeholder="Введите email"
                        required
                    />
                    <span className={cls.labelText}>Email</span>
                </label>

                <label className={cls.label}>
                    <input
                        className={cls.input}
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="Введите пароль"
                        required
                    />
                    <span className={cls.labelText}>Пароль</span>

                    <button
                        className={cls.passwordToggle}
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                    >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                </label>

                <button className={cls.submit} type="submit">
                    Войти
                </button>
            </form>

            <p className={cls.switchText}>
                Нет аккаунта?
                <button
                    className={cls.switchButton}
                    type="button"
                    onClick={() => {
                        onSwitch?.();
                        navigate("/register");
                    }}
                >
                    Зарегистрироваться
                </button>
            </p>
        </div>
    );
};