
import cls from "./ProfileInfo.module.css";
import { useState } from "react";
import { UserRound, CalendarDays, Stethoscope, Pencil, Save, X, AlertCircle } from "lucide-react";

export const ProfileInfo = () => {
    const [isEditing, setIsEditing] = useState(false);

    const [userInfo, setUserInfo] = useState({
        name: "",
        birthYear: "",
        diagnosis: "",
    });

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

        setUserInfo(formData);
        setYearError("");
        setIsEditing(false);
    };

    const handleCancel = () => {
        setFormData(userInfo);
        setYearError("");
        setIsEditing(false);
    };

    return (
        <section className={cls.profile}>
            <div className={cls.header}>
                <div className={cls.title}>
                    <UserRound size={22} />
                    <h3>Личная информация</h3>
                </div>

                {!isEditing ? (
                    <button
                        type="button"
                        className={cls.editButton}
                        onClick={handleEdit}
                    >
                        <Pencil size={16} />
                        Редактировать
                    </button>
                ) : (
                    <div className={cls.actions}>
                        <button
                            type="button"
                            className={cls.saveButton}
                            onClick={handleSave}
                        >
                            <Save size={16} />
                            Сохранить
                        </button>

                        <button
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
                        <span>Имя</span>

                        {isEditing ? (
                            <input
                                type="text"
                                name="name"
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
                        <span>Год рождения</span>

                        {isEditing ? (
                            <>
                                <input
                                    type="number"
                                    name="birthYear"
                                    value={formData.birthYear}
                                    onChange={handleChange}
                                    placeholder="Например, 1995"
                                    min="1900"
                                    max={new Date().getFullYear()}
                                />

                                {yearError && (
                                    <div className={cls.error}>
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
                        <span>Диагноз</span>

                        {isEditing ? (
                            <input
                                type="text"
                                name="diagnosis"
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