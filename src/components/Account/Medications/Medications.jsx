
import cls from "./Medications.module.css";
import { useState } from "react";
import {
    Pill,
    Bell,
    Clock3,
    Plus,
    X,
    Pencil,
    Trash2,
} from "lucide-react";

const initialFormData = {
    name: "",
    dosage: "",
    frequency: "",
    time: "",
    reminder: false,
};

export const Medications = () => {
    const [medications, setMedications] = useState([
        {
            id: 1,
            name: "Таблетка 1",
            dosage: "10 мг",
            frequency: "1 раз в неделю",
            time: "Каждую пятницу",
            reminder: true,
        },
        {
            id: 2,
            name: "Таблетка 2",
            dosage: "5 мг",
            frequency: "1 раз в неделю",
            time: "Каждую субботу",
            reminder: false,
        },
        {
            id: 3,
            name: "Таблетка 3",
            dosage: "10 мг",
            frequency: "Ежедневно",
            time: "После завтрака",
            reminder: true,
        },
    ]);

    const [isAdding, setIsAdding] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState(initialFormData);

    // Переключение напоминания
    const handleReminderToggle = (id) => {
        setMedications((prev) =>
            prev.map((medication) =>
                medication.id === id
                    ? {
                        ...medication,
                        reminder: !medication.reminder,
                    }
                    : medication
            )
        );
    };

    // Изменение полей формы
    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    // Открытие формы добавления
    const handleOpenAddForm = () => {
        if (isAdding) {
            handleCancel();
            return;
        }

        setFormData(initialFormData);
        setEditingId(null);
        setIsAdding(true);
    };

    // Открытие формы редактирования
    const handleEditMedication = (medication) => {
        setFormData({
            name: medication.name,
            dosage: medication.dosage,
            frequency: medication.frequency,
            time: medication.time,
            reminder: medication.reminder,
        });

        setEditingId(medication.id);
        setIsAdding(true);
    };

    // Добавление или сохранение изменений
    const handleSubmit = (e) => {
        e.preventDefault();

        if (editingId !== null) {
            setMedications((prev) =>
                prev.map((medication) =>
                    medication.id === editingId
                        ? {
                            ...medication,
                            ...formData,
                        }
                        : medication
                )
            );
        } else {
            const newMedication = {
                id: Date.now(),
                ...formData,
            };

            setMedications((prev) => [...prev, newMedication]);
        }

        handleCancel();
    };

    // Удаление препарата
    const handleDeleteMedication = (id) => {
        setMedications((prev) =>
            prev.filter((medication) => medication.id !== id)
        );

        if (editingId === id) {
            handleCancel();
        }
    };

    // Закрытие формы
    const handleCancel = () => {
        setFormData(initialFormData);
        setEditingId(null);
        setIsAdding(false);
    };

    return (
        <section className={cls.medications}>
            <div className={cls.header}>
                <div className={cls.title}>
                    <Pill size={22} />
                    <h3>Препараты и напоминания</h3>
                </div>

                <button
                    type="button"
                    className={cls.addButton}
                    onClick={handleOpenAddForm}
                >
                    {isAdding ? <X size={17} /> : <Plus size={17} />}
                    {isAdding ? "Закрыть" : "Добавить препарат"}
                </button>
            </div>

            {isAdding && (
                <form
                    className={cls.addForm}
                    onSubmit={handleSubmit}
                >
                    <h4>
                        {editingId !== null
                            ? "Редактирование препарата"
                            : "Новый препарат"}
                    </h4>

                    <div className={cls.formGrid}>
                        <label className={cls.field}>
                            <span>Название препарата</span>
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Например, Метотрексат"
                                required
                            />
                        </label>

                        <label className={cls.field}>
                            <span>Дозировка</span>
                            <input
                                type="text"
                                name="dosage"
                                value={formData.dosage}
                                onChange={handleChange}
                                placeholder="Например, 10 мг"
                                required
                            />
                        </label>

                        <label className={cls.field}>
                            <span>Частота приёма</span>
                            <input
                                type="text"
                                name="frequency"
                                value={formData.frequency}
                                onChange={handleChange}
                                placeholder="Например, 1 раз в неделю"
                                required
                            />
                        </label>

                        <label className={cls.field}>
                            <span>Время приёма</span>
                            <input
                                type="text"
                                name="time"
                                value={formData.time}
                                onChange={handleChange}
                                placeholder="Например, после завтрака"
                                required
                            />
                        </label>
                    </div>

                    <label className={cls.formReminder}>
                        <input
                            type="checkbox"
                            name="reminder"
                            checked={formData.reminder}
                            onChange={handleChange}
                        />
                        <Bell size={17} />
                        Включить напоминание
                    </label>

                    <div className={cls.formActions}>
                        <button
                            type="submit"
                            className={cls.saveButton}
                        >
                            {editingId !== null
                                ? "Сохранить изменения"
                                : "Добавить"}
                        </button>

                        <button
                            type="button"
                            className={cls.cancelButton}
                            onClick={handleCancel}
                        >
                            Отмена
                        </button>
                    </div>
                </form>
            )}

            {medications.length > 0 ? (
                <div className={cls.list}>
                    {medications.map((medication) => (
                        <div className={cls.item} key={medication.id}>
                            <div className={cls.medicineIcon}>
                                <Pill size={21} />
                            </div>

                            <div className={cls.details}>
                                <div className={cls.medicineHeader}>
                                    <h4>{medication.name}</h4>
                                    <span className={cls.dosage}>
                                        {medication.dosage}
                                    </span>
                                </div>

                                <p className={cls.frequency}>
                                    {medication.frequency}
                                </p>

                                <div className={cls.reminder}>
                                    {medication.reminder ? (
                                        <>
                                            <Bell size={15} />
                                            <span>{medication.time}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Clock3 size={15} />
                                            <span>Напоминание выключено</span>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className={cls.reminderControl}>
                                <span
                                    className={
                                        medication.reminder
                                            ? cls.activeStatus
                                            : cls.inactiveStatus
                                    }
                                >
                                    {medication.reminder
                                        ? "Напоминание включено"
                                        : "Без напоминания"}
                                </span>

                                <button
                                    type="button"
                                    className={`${cls.toggle} ${medication.reminder
                                            ? cls.toggleActive
                                            : ""
                                        }`}
                                    onClick={() =>
                                        handleReminderToggle(medication.id)
                                    }
                                    role="switch"
                                    aria-checked={medication.reminder}
                                    aria-label={`Напоминание для препарата ${medication.name}`}
                                >
                                    <span className={cls.toggleCircle}></span>
                                </button>
                            </div>

                            <div className={cls.medicationActions}>
                                <button
                                    type="button"
                                    className={cls.editMedication}
                                    onClick={() =>
                                        handleEditMedication(medication)
                                    }
                                >
                                    <Pencil size={16} />
                                    Редактировать
                                </button>

                                <button
                                    type="button"
                                    className={cls.deleteMedication}
                                    onClick={() =>
                                        handleDeleteMedication(medication.id)
                                    }
                                >
                                    <Trash2 size={16} />
                                    Удалить
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className={cls.empty}>
                    <Pill size={30} />
                    <p>Список препаратов пока пуст</p>
                    <span>Добавленные препараты будут отображаться здесь</span>
                </div>
            )}
        </section>
    );
};
