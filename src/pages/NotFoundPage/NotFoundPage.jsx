import cls from "./NotFoundPage.module.css";
import NotFound from "./../../assets/img/NotFoundAnimate.svg";

export const NotFoundPage = () => {
    return <section className={cls.notFoundPage}>
        <img className={cls.img} src={NotFound} alt="not found" />
        {/* <h2 className={cls.title}>Страница не найдена</h2> */}
    </section>;
};
