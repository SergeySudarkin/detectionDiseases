import cls from "./HomePage.module.css";
import { Screening } from "../../components/Screening/Screening";
import { Explanations } from "../../components/Explanations/Explanations";

export const HomePage = () => {
    return (
        <>
            <Screening />
            <Explanations />
        </>
    );
};
