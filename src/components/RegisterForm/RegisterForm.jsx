import cls from "./RegisterForm.module.css";
import { useNavigate } from "react-router-dom";
import { useState, useRef } from "react";
import { Eye, EyeOff } from "lucide-react";

export const RegisterForm = ({ onSwitch }) => {
    const navigate = useNavigate();
    const confirmPasswordRef = useRef(null);

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const passwordsMatch =
        confirmPassword.length === 0 || password === confirmPassword;

    const handleSubmit = (e) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            confirmPasswordRef.current?.focus();
        } else {
            e.currentTarget.reset();

            setPassword("");
            setConfirmPassword("");
            setShowPassword(false);
            setShowConfirmPassword(false);

            navigate("/login");
        }
    };

    return (
        <div className={cls.formWrapper}>
            <h2 className={cls.title}>Регистрация</h2>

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
                        placeholder="Придумайте пароль"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <span className={cls.labelText}>Пароль</span>

                    <button
                        className={cls.passwordToggle}
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                            showPassword ? "Скрыть пароль" : "Показать пароль"
                        }
                    >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                </label>

                <div className={cls.confirmPasswordWrapper}>
                    <label className={cls.label}>
                        <input
                            ref={confirmPasswordRef}
                            className={`${cls.input} ${!passwordsMatch ? cls.inputError : ""
                                }`}
                            type={showConfirmPassword ? "text" : "password"}
                            name="confirmPassword"
                            placeholder="Повторите пароль"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />

                        <span className={cls.labelText}>
                            Повторите пароль
                        </span>

                        <button
                            className={cls.passwordToggle}
                            type="button"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                            aria-label={
                                showConfirmPassword
                                    ? "Скрыть пароль"
                                    : "Показать пароль"
                            }
                        >
                            {showConfirmPassword ? (
                                <EyeOff size={20} />
                            ) : (
                                <Eye size={20} />
                            )}
                        </button>
                    </label>
                </div>

                <label className={cls.consent}>
                    <input
                        className={cls.checkbox}
                        type="checkbox"
                        name="consent"
                        required
                    />
                    <span>
                        Я согласен(на) на обработку персональных данных,
                        включая медицинские данные
                    </span>
                </label>

                <button className={cls.submit} type="submit">
                    Зарегистрироваться
                </button>
            </form>

            <p className={cls.switchText}>
                Уже есть аккаунт?
                <button
                    className={cls.switchButton}
                    type="button"
                    onClick={() => {
                        onSwitch?.();
                        navigate("/login");
                    }}
                >
                    Войти
                </button>
            </p>
        </div>
    );
};
