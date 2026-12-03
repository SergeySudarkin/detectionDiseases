import cls from "./Medications.module.css";
import { Pill, Bell, Clock3 } from "lucide-react";

const medications = [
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
];

export const Medications = () => {
    return (
        <section className={cls.medications}>
            <div className={cls.header}>
                <div className={cls.title}>
                    <Pill size={22} />
                    <h3>Препараты и напоминания</h3>
                </div>
            </div>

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