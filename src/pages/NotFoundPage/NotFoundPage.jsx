import cls from "./NotFoundPage.module.css";
import NotFound from "./../../assets/img/NotFoundAnimate.svg";

export const NotFoundPage = () => {
    return <section className={cls.notFoundPage}>
        <h1 className="visuallyHidden">Страница не найдена</h1>
        <img className={cls.img} src={NotFound} alt="" />
    </section>;
};
