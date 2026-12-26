import cls from "./LibraryPage.module.css";
import { LibraryContents } from "../../components/LibraryContents/LibraryContents";
import { LibraryArticle } from "../../components/LibraryArticle/LibraryArticle";
import articles from "../../helper/library/libraryArticles.json";

export const LibraryPage = () => {
    return (
        <div className={cls.library}>
            <header className={cls.intro} id="library-contents">
                <h1 className={cls.title}>Библиотека знаний</h1>
                <p className={cls.description}>
                    Статьи о ревматологических заболеваниях, их признаках и подготовке к приёму врача.
                </p>
            </header>

            <LibraryContents articles={articles} />

            <div className={cls.articles}>
                {articles.map(article => (
                    <LibraryArticle key={article.id} article={article} />
                ))}
            </div>
        </div>
    );
};
