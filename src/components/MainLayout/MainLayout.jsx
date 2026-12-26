import cls from "./MainLayout.module.css";
import { Outlet } from "react-router-dom";
import { Header } from "../Header/Header";
import { Footer } from "../Footer/Footer";

export const MainLayout = () => {
    return (
        <>
            <div className={cls.mainLayout}>
                <Header />
                <div className={cls.mainWrapper}>
                    <main className={cls.main} id="screening-top">
                        <div className="container">
                            <Outlet />
                        </div>
                    </main>
                    <Footer />
                </div>
            </div>
        </>
    );
};
