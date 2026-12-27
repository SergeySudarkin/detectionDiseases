import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { logout, request, useAction, useSignedIn } from "../../context/accountApi";
import cls from "./AccountPage.module.css";
import { ProfileInfo } from "../../components/Account/ProfileInfo/ProfileInfo";
import { ScreeningResults } from "../../components/Account/ScreeningResults/ScreeningResults";
import { Medications } from "../../components/Account/Medications/Medications";

export const AccountPage = () => useSignedIn() ? <Account /> : <Navigate replace to="/login" />;

function Account() {
    const [data, setData] = useState(null);
    const [failure, setFailure] = useState("");
    const { busy, error, run } = useAction();

    useEffect(() => {
        let active = true;
        Promise.all(["profile", "screenings", "medications"].map(path => request("/account/" + path)))
            .then(([profile, screenings, medications]) => {
                if (active) setData({ profile, screenings, medications });
            })
            .catch(err => { if (active) setFailure(err.message); });
        return () => { active = false; };
    }, []);

    return (
        <section className={cls.account}>
            <div className={cls.wrapper}>
                <div className={cls.info}>
                    <h2>Личный кабинет</h2>
                    <p>Управляйте своей информацией и следите за результатами.</p>
                    <button disabled={busy} onClick={() => run(logout)}>Выйти</button>
                    {error && <p role="alert">{error}</p>}
                    {failure && <>
                        <p role="alert">{failure}</p>
                        <button onClick={() => window.location.reload()}>Повторить</button>
                    </>}
                    {!failure && !data && <p role="status">Загружаем данные…</p>}
                </div>
                {data && <>
                    <ProfileInfo profile={data.profile} />
                    <ScreeningResults history={data.screenings} />
                    <Medications initial={data.medications} />
                </>}
            </div>
        </section>
    );
}
