
import cls from "./ScreeningPage.module.css";
import { useState, useEffect } from "react";
import { Question } from "../../components/Question/Question";
import { Navigate, useLocation, useNavigate, useOutletContext } from "react-router-dom";

export const ScreeningPage = () => {
    const navigate = useNavigate();
    const { state: navigationState } = useLocation();
    const [isAgreed, setIsAgreed] = useState(false);
    const [validationMessage, setValidationMessage] = useState("");
    const {
        quest, search, session, result, answers = {}, busy, finishing, start, finish, handleAnswer, resetScreening,
        currentBlockIndex, setCurrentBlockIndex, pendingRedFlag, dismiss
    } = useOutletContext();
    const blocks = quest.blocks;
    const currentBlock = blocks[currentBlockIndex];
    const progress = ((currentBlockIndex + 1) / blocks.length) * 100;
    const restartSessionId = navigationState?.restartSessionId;
    const shouldRestart = Boolean(result && session && session.id === restartSessionId);

    // Плавная прокрутка к началу анкеты
    const scrollToTop = () => {
        navigate({ search, hash: "#screening-top" });
    };

    // Поиск обязательных вопросов без ответов
    const getUnansweredQuestions = (block) => {
        return block.questions.filter(
            (question) =>
                question.required &&
                !answers[question.code]
        );
    };

    useEffect(() => {
        if (pendingRedFlag) document.getElementById("urgent-warning")?.focus();
    }, [pendingRedFlag]);

    useEffect(() => {
        if (shouldRestart) resetScreening();
    }, [shouldRestart, resetScreening]);

    if (shouldRestart) return null;
    if (result) return <Navigate to={"/results" + search} replace />;

    const handleIntroBack = () => {
        if (restartSessionId) {
            navigate("/");
        } else {
            navigate(-1);
        }
    };

    const handleContinue = () => {
        dismiss(pendingRedFlag);
        scrollToTop();
    };

    // Переход к следующему блоку
    const handleNext = () => {
        if (currentBlockIndex < blocks.length - 1) {
            setCurrentBlockIndex(currentBlockIndex + 1);
            scrollToTop();
        }
    };

    // Возврат к предыдущему блоку
    const handlePrevious = () => {
        if (currentBlockIndex > 0) {
            setCurrentBlockIndex(currentBlockIndex - 1);
            scrollToTop();
        }
    };

    // Переключение блоков по кругам
    const handleBlock = (idx) => {
        setCurrentBlockIndex(idx);
    };

    // Проверка обязательных вопросов перед завершением
    const handleFinish = () => {
        const firstIncompleteBlockIndex = blocks.findIndex(
            (block) => getUnansweredQuestions(block).length > 0
        );

        if (firstIncompleteBlockIndex !== -1) {
            setCurrentBlockIndex(firstIncompleteBlockIndex);

            setValidationMessage(
                "Пожалуйста, заполните все обязательные вопросы анкеты."
            );

            scrollToTop();
            return;
        }

        setValidationMessage("");
        finish();
    };

    // Экран предупреждения при обнаружении красного флага
    if (pendingRedFlag) {
        return (
            <section className={cls.quest}>
                <div className={cls.wrapperDisclaimer}>
                    <div className={cls.intro}>
                        <h1 id="urgent-warning" tabIndex={-1} aria-describedby="urgent-warning-text" className={cls.introTitle}>
                            {search ? "Тестовый флаг" : "Обратите внимание на ваше состояние"}
                        </h1>

                        <p className={cls.introText}>
                            <span id="urgent-warning-text" role="alert">{quest.urgent_text}</span>
                            {busy && <span role="status"> Сохраняем ответ…</span>}
                            <br />Учебный режим. Результат не заменяет консультацию врача.
                        </p>
                    </div>

                    <div className={cls.boxButtons}>
                        <button
                            className={`${cls.startButton} ${cls.continueButton}`}
                            disabled={busy}
                            onClick={handleContinue}
                        >
                            Продолжить анкетирование
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    // Вводный экран
    if (!session) {
        return (
            <section className={cls.quest}>
                <div className={cls.wrapperDisclaimer}>
                    <div className={cls.intro}>
                        <h1 className={cls.introTitle}>
                            Перед началом анкетирования
                        </h1>

                        <p className={cls.introText}>
                            {search ? "Тестовая анкета " + quest.id :
                                "Ответьте на вопросы о самочувствии, симптомах и особенностях здоровья."}
                        </p>

                        <p className={cls.introNote}>
                            {!search && <>Постарайтесь отвечать внимательно и выбирать наиболее подходящие варианты.{" "}</>}
                            Учебный режим. Используйте только вымышленные ответы.
                        </p>
                    </div>

                    <div>
                        <p className={cls.disclaimer}>
                            Данный сервис предназначен для предварительной оценки возможных рисков ревматологических заболеваний на основе предоставленных вами ответов.
                        </p>

                        <p className={cls.disclaimer}>
                            Результаты анкетирования носят информационный характер, не являются медицинским диагнозом и не заменяют консультацию врача. Сервис не предназначен для самостоятельной постановки диагноза или выбора лечения.
                        </p>

                        <p className={cls.disclaimer}>
                            При наличии жалоб на здоровье рекомендуем обратиться к медицинскому специалисту для получения профессиональной консультации.
                        </p>
                    </div>

                    <div>
                        <p className={cls.agreementDesc}>
                            Пожалуйста, ознакомьтесь с информацией выше.
                        </p>

                        <label className={cls.agreement}>
                            <input
                                type="checkbox"
                                checked={isAgreed}
                                onChange={(e) => setIsAgreed(e.target.checked)}
                            />
                            <span>
                                Я понимаю, что это не медицинская услуга и не диагноз
                            </span>
                        </label>

                        <div className={cls.boxButtons}>
                            <button
                                className={cls.prevButton}
                                type="button"
                                onClick={handleIntroBack}
                            >
                                Вернуться назад
                            </button>

                            <button
                                className={cls.startButton}
                                disabled={!isAgreed || busy}
                                onClick={start}
                            >
                                Начать анкетирование
                            </button>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    // Основной экран анкетирования
    return (
        <section className={cls.quest}>
            <div className={cls.wrapperScreening}>
                <div className={cls.progressInfo}>
                    <div className={cls.blocks} role="group" aria-label="Блоки анкеты">
                        {blocks.map((block, index) => (
                            <button
                                key={block.code}
                                type="button"
                                aria-label={`Блок ${block.code}. ${block.title || index + 1}`}
                                aria-current={currentBlockIndex === index ? "step" : undefined}
                                className={`${cls.block} ${currentBlock.code === block.code ? cls.blockActive : ""}`}
                                onClick={() => handleBlock(index)}
                            >
                                {block.code}
                            </button>
                        ))}
                    </div>

                    <p className={cls.questionsInfo} aria-live="polite">
                        Блок {currentBlockIndex + 1} из {blocks.length}
                    </p>

                    <span className={cls.questionsPercent}>
                        {Math.round(progress)}%
                    </span>
                </div>

                <div
                    className={cls.progressBar}
                    role="progressbar"
                    aria-label="Положение в анкете"
                    aria-valuenow={Math.round(progress)}
                    aria-valuetext={`Блок ${currentBlockIndex + 1} из ${blocks.length}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                >
                    <div
                        className={cls.progress}
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <p className={cls.disclaimer}>
                    Анкетирование носит информационный характер и не является медицинской услугой или способом постановки диагноза. Результаты не заменяют консультацию врача.
                </p>

                {validationMessage && getUnansweredQuestions(currentBlock).length > 0 && (
                    <p className={cls.validationMessage} role="alert">
                        {validationMessage}
                    </p>
                )}

                {search ? (
                    <p role="status" className={cls.introNote}>
                        {busy ? "Сохраняем…" : "Учебный режим. Ответы сохраняются автоматически."}
                    </p>
                ) : (
                    <span role="status" className={cls.saveStatus}>{busy ? "Сохраняем…" : ""}</span>
                )}
                <Question
                    disabled={finishing}
                    currentBlock={currentBlock}
                    answers={answers}
                    onAnswer={handleAnswer}
                />

                <div className={cls.navigation}>
                    <button
                        className={cls.navButton}
                        onClick={handlePrevious}
                        disabled={currentBlockIndex === 0}
                    >
                        Назад
                    </button>

                    {currentBlockIndex === blocks.length - 1 ? (
                        <button
                            className={cls.navButton}
                            disabled={busy}
                            onClick={handleFinish}
                        >
                            Завершить
                        </button>
                    ) : (
                        <button
                            className={cls.navButton}
                            disabled={busy}
                            onClick={handleNext}
                        >
                            Далее
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
};
