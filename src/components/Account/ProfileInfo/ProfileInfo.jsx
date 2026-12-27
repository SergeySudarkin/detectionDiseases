import { request, useAction } from "../../../context/accountApi";

import cls from "./ProfileInfo.module.css";
import { useState } from "react";
import { UserRound, CalendarDays, Stethoscope, Pencil, Save, X, AlertCircle } from "lucide-react";

function fields(profile) {
    return { name: profile.name ?? "", birthYear: profile.birthYear ?? "", diagnosis: profile.diagnosis ?? "" };
}

export const ProfileInfo = ({ profile }) => {
    const { run, busy, error } = useAction();
    const [isEditing, setIsEditing] = useState(false);

    const [userInfo, setUserInfo] = useState(() => fields(profile));
    const [formData, setFormData] = useState(userInfo);
    const [yearError, setYearError] = useState("");

    const handleEdit = () => {
        setFormData(userInfo);
        setYearError("");
        setIsEditing(true);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

        if (name === "birthYear") {
            setYearError("");
        }
    };

    const validateBirthYear = () => {
        if (!formData.birthYear) {
            return "";
        }

        const year = Number(formData.birthYear);
        const currentYear = new Date().getFullYear();

        if (!/^\d{4}$/.test(formData.birthYear)) {
            return "Введите год в формате ГГГГ";
        }

        if (year < 1900 || year > currentYear) {
            return `Укажите год от 1900 до ${currentYear}`;
        }

        return "";
    };

    const handleSave = () => {
        const error = validateBirthYear();

        if (error) {
            setYearError(error);
            return;
        }

        run(async () => {
            const saved = await request("/account/profile", "PATCH", formData);
            setUserInfo(fields(saved));
            setYearError("");
            setIsEditing(false);
        });
    };

    const handleCancel = () => {
        setFormData(userInfo);
        setYearError("");
        setIsEditing(false);
    };

    return (
        <section className={cls.profile}>
            {error && <p role="alert">{error}</p>}
            <div className={cls.header}>
                <div className={cls.title}>
                    <UserRound size={22} />
                    <h2>Личная информация</h2>
                </div>

                {!isEditing ? (
                    <button disabled={busy}
                        type="button"
                        className={cls.editButton}
                        onClick={handleEdit}
                    >
                        <Pencil size={16} />
                        Редактировать
                    </button>
                ) : (
                    <div className={cls.actions}>
                        <button disabled={busy}
                            type="button"
                            className={cls.saveButton}
                            onClick={handleSave}
                        >
                            <Save size={16} />
                            Сохранить
                        </button>

                        <button disabled={busy}
                            type="button"
                            className={cls.cancelButton}
                            onClick={handleCancel}
                        >
                            <X size={16} />
                            Отмена
                        </button>
                    </div>
                )}
            </div>

            <div className={cls.content}>
                <div className={cls.item}>
                    <div className={cls.icon}>
                        <UserRound size={20} />
                    </div>

                    <div className={cls.details}>
                        <span id="profile-name-label">Имя</span>

                        {isEditing ? (
                            <input disabled={busy}
                                aria-labelledby="profile-name-label"
                                type="text"
                                name="name" maxLength={150}
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Введите имя"
                            />
                        ) : (
                            <p>{userInfo.name || "Не указано"}</p>
                        )}
                    </div>
                </div>

                <div className={cls.item}>
                    <div className={cls.icon}>
                        <CalendarDays size={20} />
                    </div>

                    <div className={cls.details}>
                        <span id="profile-birth-year-label">Год рождения</span>

                        {isEditing ? (
                            <>
                                <input disabled={busy}
                                    aria-labelledby="profile-birth-year-label"
                                    aria-invalid={Boolean(yearError)}
                                    aria-describedby={yearError ? "profile-birth-year-error" : undefined}
                                    type="number"
                                    name="birthYear"
                                    value={formData.birthYear}
                                    onChange={handleChange}
                                    placeholder="Например, 1995"
                                    min="1900"
                                    max={new Date().getFullYear()}
                                />

                                {yearError && (
                                    <div className={cls.error} id="profile-birth-year-error" role="alert">
                                        <AlertCircle size={14} />
                                        <span>{yearError}</span>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p>{userInfo.birthYear || "Не указан"}</p>
                        )}
                    </div>
                </div>

                <div className={cls.item}>
                    <div className={cls.icon}>
                        <Stethoscope size={20} />
                    </div>

                    <div className={cls.details}>
                        <span id="profile-diagnosis-label">Диагноз</span>

                        {isEditing ? (
                            <input disabled={busy}
                                aria-labelledby="profile-diagnosis-label"
                                type="text"
                                name="diagnosis" maxLength={500}
                                value={formData.diagnosis}
                                onChange={handleChange}
                                placeholder="Необязательно"
                            />
                        ) : (
                            <p>{userInfo.diagnosis || "Не указан"}</p>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};
