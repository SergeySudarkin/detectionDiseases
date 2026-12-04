
import cls from "./ScreeningPage.module.css";
import quest from "../../json/rheuma_screening_v1.json";
import { useState, useEffect, useRef } from "react";
import { Question } from "../../components/Question/Question";
import { useNavigate } from "react-router-dom";
import { useScreening } from "../../context/ScreeningContext";

export const ScreeningPage = () => {
    const navigate = useNavigate();

    const [isStarted, setIsStarted] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);
    const [isInterrupted, setIsInterrupted] = useState(false);
    const [validationMessage, setValidationMessage] = useState("");

    const scrollTimer = useRef(null);

    const {
        answers,
        currentBlockIndex,
        setCurrentBlockIndex,
        dismissedRedFlags,
        setDismissedRedFlags,
        pendingRedFlag,
        setPendingRedFlag,
        handleAnswer: saveAnswer,
        resetScreening
    } = useScreening();

    const blocks = quest.blocks;
    const currentBlock = blocks[currentBlockIndex];

    const progress = ((currentBlockIndex + 1) / blocks.length) * 100;

    // Сброс анкеты при каждом новом открытии страницы
    useEffect(() => {
        resetScreening();

        setIsStarted(false);
        setIsAgreed(false);
        setIsInterrupted(false);
        setValidationMessage("");
    }, []);

    // Плавная прокрутка к началу анкеты
    const scrollToTop = () => {
        if (scrollTimer.current) {
            clearTimeout(scrollTimer.current);
        }

        scrollTimer.current = setTimeout(() => {
            document.getElementById("screening-top")?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }, 100);
    };

    // Очистка таймера при размонтировании компонента
    useEffect(() => {
        return () => {
            if (scrollTimer.current) {
                clearTimeout(scrollTimer.current);
            }
        };
    }, []);

    // Поиск обязательных вопросов без ответов
    const getUnansweredQuestions = (block) => {
        return block.questions.filter(
            (question) =>
                question.required &&
                !answers[question.code]
        );
    };

    // Скрываем сообщение, когда текущий блок заполнен
    useEffect(() => {
        if (
            validationMessage &&
            getUnansweredQuestions(currentBlock).length === 0
        ) {
            setValidationMessage("");
        }
    }, [answers, currentBlock, validationMessage]);

    const handleAnswer = (questionCode, value) => {
        saveAnswer(questionCode, value);

        const question = blocks
            .flatMap((block) => block.questions)
            .find((item) => item.code === questionCode);

        if (
            question?.red_flag &&
            value === "yes" &&
            !dismissedRedFlags.includes(questionCode)
        ) {
            setPendingRedFlag(questionCode);
            setIsInterrupted(true);
        }
    };

    const handleContinue = () => {
        if (pendingRedFlag) {
            setDismissedRedFlags((prev) => [
                ...prev,
                pendingRedFlag
            ]);
        }

        setPendingRedFlag(null);
        setIsInterrupted(false);
    };

    // Переход к следующему блоку
    const handleNext = () => {
        if (currentBlockIndex < blocks.length - 1) {
            setCurrentBlockIndex((prev) => prev + 1);
            scrollToTop();
        }
    };

    // Возврат к предыдущему блоку
    const handlePrevious = () => {
        if (currentBlockIndex > 0) {
            setCurrentBlockIndex((prev) => prev - 1);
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
        navigate("/results");
    };

    // Экран предупреждения при обнаружении красного флага
    if (isInterrupted) {
        return (
            <section className={cls.quest}>
                <div className={cls.wrapperDisclaimer}>
                    <div className={cls.intro}>
                        <h3 className={cls.introTitle}>
                            Обратите внимание на ваше состояние
                        </h3>

                        <p className={cls.introText}>
                            {quest.result_texts.red_flag}
                        </p>
                    </div>

                    <div className={cls.boxButtons}>
                        <button
                            className={`${cls.startButton} ${cls.continueButton}`}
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
    if (!isStarted) {
        return (
            <section className={cls.quest}>
                <div className={cls.wrapperDisclaimer}>
                    <div className={cls.intro}>
                        <h3 className={cls.introTitle}>
                            Перед началом анкетирования
                        </h3>

                        <p className={cls.introText}>
                            Ответьте на вопросы о своём самочувствии, симптомах и особенностях здоровья. На основе ваших ответов будет сформирована предварительная оценка возможных факторов риска ревматологических заболеваний.
                        </p>

                        <p className={cls.introNote}>
                            Постарайтесь отвечать внимательно и выбирать наиболее подходящие варианты.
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
                                onClick={() => navigate(-1)}
                            >
                                Вернуться назад
                            </button>

                            <button
                                className={cls.startButton}
                                disabled={!isAgreed}
                                onClick={() => setIsStarted(true)}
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
            <div
                className={cls.wrapperScreening}
                id="screening-top"
            >
                <div className={cls.progressInfo}>
                    <p className={cls.blocks}>
                        {blocks.map((block, index) => (
                            <button
                                key={block.code}
                                className={`${cls.block} ${currentBlock.code === block.code ? cls.blockActive : ""}`}
                                onClick={() => handleBlock(index)}
                            >
                                {block.code}
                            </button>
                        ))}
                    </p>

                    <p className={cls.questionsInfo}>
                        Блок {currentBlockIndex + 1} из {blocks.length}
                    </p>

                    <span className={cls.questionsPercent}>
                        {Math.round(progress)}%
                    </span>
                </div>

                <div
                    className={cls.progressBar}
                    role="progressbar"
                    aria-valuenow={Math.round(progress)}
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

                {validationMessage && (
                    <p className={cls.validationMessage} role="alert">
                        {validationMessage}
                    </p>
                )}

                <Question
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
                            onClick={handleFinish}
                        >
                            Завершить
                        </button>
                    ) : (
                        <button
                            className={cls.navButton}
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
