import cls from "./HomePage.module.css";
import { Screening } from "../../components/Screening/Screening";
import { Work } from "../../components/Work/Work";
import { Advice } from "../../components/Advice/Advice";

export const HomePage = () => {
    return (
        <>
            <Screening />
            <Work />
            <Advice />
        </>
    );
};
