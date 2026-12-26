import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

export const ScrollToAnchor = ({ scrollContainer }) => {
    const location = useLocation();

    useLayoutEffect(() => {
        const container = scrollContainer.current;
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
