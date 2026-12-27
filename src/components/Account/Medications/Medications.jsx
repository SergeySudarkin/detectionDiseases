import { request, useAction } from "../../../context/accountApi";
import cls from "./Medications.module.css";
import { useState } from "react";
import {
    Pill,
    Bell,
    Clock3,
    Plus,
    X,
    Pencil,
    Trash2
} from "lucide-react";

const initialFormData = {
    name: "",
    dosage: "",
    frequency: "",
    time: "",
    reminder: false,
};

export const Medications = ({ initial }) => {
    const { run, busy, error } = useAction();
    const [medications, setMedications] = useState(initial);
    const [isAdding, setIsAdding] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState(initialFormData);

    const save = (id, fields, close) => run(async () => {
        const path = "/account/medications";
        const saved = id
            ? await request(path + "/" + id, "PUT", fields)
            : await request(path, "POST", fields);
        setMedications(prev => id ? prev.map(item => item.id === id ? saved : item) : [...prev, saved]);
        if (close) handleCancel();
        else if (editingId === id) setFormData(prev => ({ ...prev, reminder: saved.reminder }));
    });

    const handleReminderToggle = ({ id, reminder, ...fields }) => {
        save(id, { ...fields, reminder: !reminder }, false);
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

        save(editingId, formData, true);
    };

    const handleDeleteMedication = (id) => run(async () => {
        await request("/account/medications/" + id, "DELETE");
        setMedications(prev => prev.filter(item => item.id !== id));
        if (editingId === id) handleCancel();
    });

    // Закрытие формы
    const handleCancel = () => {
        setFormData(initialFormData);
        setEditingId(null);
        setIsAdding(false);
    };

    return (
        <section className={cls.medications}>
            {error && <p role="alert">{error}</p>}
            <div className={cls.header}>
                <div className={cls.title}>
                    <Pill size={22} />
                    <h2>Препараты и напоминания</h2>
                </div>

                <button disabled={busy}
                    type="button"
                    aria-expanded={isAdding}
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
                    <h3 className={cls.formTitle}>
                        {editingId !== null
                            ? "Редактирование препарата"
                            : "Новый препарат"}
                    </h3>

                    <div className={cls.formGrid}>
                        <label className={cls.field}>
                            <span>Название препарата</span>
                            <input disabled={busy}
                                type="text" maxLength={200}
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Например, Метотрексат"
                                required
                            />
                        </label>

                        <label className={cls.field}>
                            <span>Дозировка</span>
                            <input disabled={busy}
                                type="text" maxLength={200}
                                name="dosage"
                                value={formData.dosage}
                                onChange={handleChange}
                                placeholder="Например, 10 мг"
                                required
                            />
                        </label>

                        <label className={cls.field}>
                            <span>Частота приёма</span>
                            <input disabled={busy}
                                type="text" maxLength={200}
                                name="frequency"
                                value={formData.frequency}
                                onChange={handleChange}
                                placeholder="Например, 1 раз в неделю"
                                required
                            />
                        </label>

                        <label className={cls.field}>
                            <span>Время приёма</span>
                            <input disabled={busy}
                                type="text" maxLength={200}
                                name="time"
                                value={formData.time}
                                onChange={handleChange}
                                placeholder="Например, после завтрака"
                                required
                            />
                        </label>
                    </div>

                    <label className={cls.formReminder}>
                        <input disabled={busy}
                            type="checkbox"
                            name="reminder"
                            checked={formData.reminder}
                            onChange={handleChange}
                        />
                        <Bell size={17} />
                        Включить напоминание
                    </label>

                    <div className={cls.formActions}>
                        <button disabled={busy}
                            type="submit"
                            className={cls.saveButton}
                        >
                            {editingId !== null
                                ? "Сохранить изменения"
                                : "Добавить"}
                        </button>

                        <button disabled={busy}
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
                                    <h3 id={`medication-name-${medication.id}`}>{medication.name}</h3>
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

                                <button disabled={busy}
                                    type="button"
                                    className={`${cls.toggle} ${medication.reminder
                                        ? cls.toggleActive
                                        : ""
                                        }`}
                                    onClick={() =>
                                        handleReminderToggle(medication)
                                    }
                                    role="switch"
                                    aria-checked={medication.reminder}
                                    aria-label={`Напоминание для препарата ${medication.name}`}
                                >
                                    <span className={cls.toggleCircle}></span>
                                </button>
                            </div>

                            <div className={cls.medicationActions}>
                                <button disabled={busy}
                                    type="button"
                                    className={cls.editMedication}
                                    aria-describedby={`medication-name-${medication.id}`}
                                    onClick={() =>
                                        handleEditMedication(medication)
                                    }
                                >
                                    <Pencil size={16} />
                                    Редактировать
                                </button>

                                <button disabled={busy}
                                    type="button"
                                    className={cls.deleteMedication}
                                    aria-describedby={`medication-name-${medication.id}`}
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
