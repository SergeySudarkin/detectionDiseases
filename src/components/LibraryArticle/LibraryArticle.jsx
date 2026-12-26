import cls from "./LibraryArticle.module.css";
import { ArrowUp } from "lucide-react";
import { Link } from "react-router-dom";

const renderCitations = (text, sources) => {
    return text.split(/(\[\d+\])/).map((part, index) => {
        const source = sources.find(({ number }) => part === `[${number}]`);

        return source ? (
            <a key={index} href={source.url} aria-label={`Источник ${source.number}. ${source.label}`}>
                {part}
            </a>
        ) : part;
    });
};

export const LibraryArticle = ({ article }) => {
    const { id, title, intro, sections, sources } = article;

    return (
        <article className={cls.article} id={id} aria-labelledby={`${id}-title`}>
            <h2 className={cls.title} id={`${id}-title`}>{title}</h2>
            <p className={cls.intro}>{renderCitations(intro, sources)}</p>

            {sections.map(section => (
                <section key={section.title} className={cls.section}>
                    <h3>{section.title}</h3>
                    {section.paragraphs.map(paragraph => (
                        <p key={paragraph}>{renderCitations(paragraph, sources)}</p>
                    ))}
                </section>
            ))}

            <footer className={cls.sources}>
                <h3>Источники</h3>
                <ol>
                    {sources.map(({ number, label, url }) => (
                        <li key={number}><a href={url}>{label}</a></li>
                    ))}
                </ol>
            </footer>

            <Link className={cls.back} to="#library-contents">
                <ArrowUp size={16} aria-hidden="true" />
                К оглавлению
            </Link>
        </article>
    );
};
