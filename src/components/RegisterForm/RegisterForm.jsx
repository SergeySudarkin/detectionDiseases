import { useAuthForm } from "../../context/accountApi";
import cls from "./RegisterForm.module.css";
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export const RegisterForm = ({ onSwitch }) => {
    const location = useLocation();
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const passwordsMatch =
        confirmPassword.length === 0 || password === confirmPassword;

    const { submit, error, busy } = useAuthForm("register");

    return (
        <div className={cls.formWrapper}>
            <h1 className={cls.title}>Регистрация</h1>

            <form className={cls.form} onSubmit={submit}>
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

                <div className={cls.label}>
                    <input
                        className={cls.input}
                        type={showPassword ? "text" : "password"}
                        id="register-password"
                        name="password"
                        minLength={8}
                        maxLength={256}
                        placeholder="Пароль от 8 символов"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <label className={cls.labelText} htmlFor="register-password">Пароль</label>

                    <button
                        className={cls.passwordToggle}
                        type="button"
                        aria-controls="register-password"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={
                            showPassword ? "Скрыть пароль" : "Показать пароль"
                        }
                    >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                </div>

                <div className={cls.confirmPasswordWrapper}>
                    <div className={cls.label}>
                        <input
                            className={`${cls.input} ${!passwordsMatch ? cls.inputError : ""
                                }`}
                            type={showConfirmPassword ? "text" : "password"}
                            id="register-confirm-password"
                            name="confirmPassword"
                            placeholder="Повторите пароль"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            aria-invalid={!passwordsMatch || undefined}
                            required
                        />

                        <label className={cls.labelText} htmlFor="register-confirm-password">
                            Повторите пароль
                        </label>

                        <button
                            className={cls.passwordToggle}
                            type="button"
                            aria-controls="register-confirm-password"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                            aria-label={
                                showConfirmPassword
                                    ? "Скрыть повтор пароля"
                                    : "Показать повтор пароля"
                            }
                        >
                            {showConfirmPassword ? (
                                <EyeOff size={20} />
                            ) : (
                                <Eye size={20} />
                            )}
                        </button>
                    </div>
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

                {error && <p role="alert" style={{ color: "#a12534" }}>{error}</p>}
                <button disabled={busy} className={cls.submit} type="submit">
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
                        navigate("/login", { state: location.state });
                    }}
                >
                    Войти
                </button>
            </p>
        </div>
    );
};
