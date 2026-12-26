import cls from "./LibraryContents.module.css";
import { ArrowDown } from "lucide-react";
import { Link } from "react-router-dom";

export const LibraryContents = ({ articles }) => {
    return (
        <nav className={cls.contents} aria-label="Оглавление библиотеки">
            <ul className={cls.list}>
                {articles.map(({ id, title, description }) => (
                    <li key={id}>
                        <Link className={cls.link} to={`#${id}`}>
                            <span className={cls.details}>
                                <span className={cls.title}>{title}</span>
                                <span className={cls.description}>{description}</span>
                            </span>
                            <ArrowDown className={cls.arrow} size={19} aria-hidden="true" />
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
};
