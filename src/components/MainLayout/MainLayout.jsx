import cls from "./MainLayout.module.css";
import { Outlet } from "react-router-dom";
import { useRef } from "react";
import { Header } from "../Header/Header";
import { Footer } from "../Footer/Footer";
import { ScrollToAnchor } from "../../helper/ScrollToAnchor/ScrollToAnchor";

export const MainLayout = () => {
    const scrollContainer = useRef(null);

    return (
        <>
            <div className={cls.mainLayout}>
                <Header />
                <div className={cls.mainWrapper} ref={scrollContainer}>
                    <main className={cls.main} id="screening-top">
                        <div className="container">
                            <Outlet />
                        </div>
                    </main>
                    <Footer />
                </div>
                <ScrollToAnchor scrollContainer={scrollContainer} />
            </div>
        </>
    );
};
