import cls from "./CardWork.module.css";
import Scenario from "./../../assets/icons/scenario.svg?react";
import File from "./../../assets/icons/file.svg?react";
import Analysis from "./../../assets/icons/analysis.svg?react";
import Chart from "./../../assets/icons/chart.svg?react";
import Stethoscope from "./../../assets/icons/stethoscope.svg?react";
import Book from "./../../assets/icons/book.svg?react";

const icons = {
    Scenario,
    File,
    Analysis,
    Chart,
    Stethoscope,
    Book,
};

export const CardWork = ({ icon, title, desc }) => {
    const Icon = icons[icon];

    return (
        <figure className={`${cls.workCard} ${cls.card} ${cls[`card${icon}`]}`}>
            <Icon className={`${cls.cardIcon} ${cls[`cardIcon${icon}`]}`} aria-hidden="true" />
            <h3 className={cls.cardTitle}>{title}</h3>
            <p className={cls.cardDesc}>{desc}</p>
        </figure>
    );
};
