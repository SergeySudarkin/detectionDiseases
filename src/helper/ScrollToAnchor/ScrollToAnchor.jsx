import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

const pageNames = {
    "/library": "Библиотека знаний",
    "/screening": "Анкетирование",
    "/results": "Результаты анкетирования",
    "/login": "Вход",
    "/register": "Регистрация",
    "/account": "Личный кабинет",
};
const siteName = "Выявление ревматологических заболеваний";

export const ScrollToAnchor = ({ scrollContainer }) => {
    const location = useLocation();

    useLayoutEffect(() => {
        const container = scrollContainer.current;
        const pageName = location.pathname === "/" ? "" : (pageNames[location.pathname] || "Страница не найдена");
        document.title = pageName ? `${pageName} — ${siteName}` : siteName;
        const target = location.hash
            ? document.getElementById(location.hash.slice(1))
            : null;

        if (target && container?.contains(target)) {
            target.scrollIntoView({ behavior: "smooth" });
        } else {
            container?.scrollTo({ top: 0, behavior: "instant" });
        }
    }, [location, scrollContainer]);

    return null;
};
