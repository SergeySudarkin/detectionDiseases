import cls from "./AccountPage.module.css";
import { ProfileInfo } from "../../components/Account/ProfileInfo/ProfileInfo";
import { ScreeningResults } from "../../components/Account/ScreeningResults/ScreeningResults";
import { Medications } from "../../components/Account/Medications/Medications";

export const AccountPage = () => {
    return (
        <section className={cls.account}>
            <div className={cls.wrapper}>
                <div className={cls.info}>
                    <h2>Личный кабинет</h2>
                    <p>Управляйте своей информацией и следите за результатами.</p>
                </div>

                <ProfileInfo />
                <ScreeningResults />
                <Medications />
            </div>
        </section>
    );
};