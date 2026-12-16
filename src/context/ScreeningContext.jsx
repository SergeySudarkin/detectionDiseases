import { createContext, useContext, useState } from "react";

const ScreeningContext = createContext(null);

export const ScreeningProvider = ({ children }) => {
    const [answers, setAnswers] = useState({});
    const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
    const [dismissedRedFlags, setDismissedRedFlags] = useState([]);
    const [pendingRedFlag, setPendingRedFlag] = useState(null);

    const handleAnswer = (questionCode, value) => {
        setAnswers((prev) => ({
            ...prev,
            [questionCode]: value
        }));
    };

    const resetScreening = () => {
        setAnswers({});
        setCurrentBlockIndex(0);
        setDismissedRedFlags([]);
        setPendingRedFlag(null);
    };

    return (
        <ScreeningContext.Provider
            value={{
                answers,
                setAnswers,
                currentBlockIndex,
                setCurrentBlockIndex,
                dismissedRedFlags,
                setDismissedRedFlags,
                pendingRedFlag,
                setPendingRedFlag,
                handleAnswer,
                resetScreening
            }}
        >
            {children}
        </ScreeningContext.Provider>
    );
};

export const useScreening = () => {
    const context = useContext(ScreeningContext);

    if (!context) {
        throw new Error(
            "useScreening должен использоваться внутри ScreeningProvider"
        );
    }

    return context;
};