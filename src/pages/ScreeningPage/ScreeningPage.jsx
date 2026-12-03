import cls from "./ScreeningPage.module.css";
import questTest from "../../json/demo_scale_v1.json";
import quest from "../../json/rheuma_screening_v1.json";
import { useState } from "react";
import { Question } from "../../components/Question/Question";
import { Link, useNavigate } from "react-router-dom";

export const ScreeningPage = () => {
    const navigate = useNavigate();

    const [isStarted, setIsStarted] = useState(false);
    const [isAgreed, setIsAgreed] = useState(false);
    const [currentBlockIndex, setCurrentBlockIndex] = useState(0);

    const blocks = quest.blocks;

    const totalQuestions = blocks.reduce((sum, block) => sum + block.questions.length, 0);

    const currentBlock = blocks[currentBlockIndex];

    const progress = ((currentBlockIndex + 1) / blocks.length) * 100;

    const handleNext = () => {
        if (currentBlockIndex < blocks.length - 1) {
            setCurrentBlockIndex((prev) => prev + 1);
        }
    };

    const handlePrevious = () => {
        if (currentBlockIndex > 0) {
            setCurrentBlockIndex((prev) => prev - 1);
        }
    };

    const handleBlock = (idx) => {
        setCurrentBlockIndex(idx);
    }

    if (!isStarted) {
        return (
            <section className={cls.quest}>
                {/* <h2 className={cls.title}>Анкета</h2> */}
                <div className={cls.wrapperDisclaimer}>
                    <div className={cls.intro}>
                        <h3 className={cls.introTitle}>Перед началом анкетирования</h3>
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
                        <p className={cls.agreementDesc}>Пожалуйста, ознакомьтесь с информацией выше.</p>
                        <label className={cls.agreement}>
                            <input type="checkbox" checked={isAgreed}
                                onChange={(e) => setIsAgreed(e.target.checked)} />
                            <span>Я понимаю, что это не медицинская услуга и не диагноз</span>
                        </label>
                        <div className={cls.boxButtons}>
                            <button className={cls.prevButton} onClick={() => navigate(-1)}>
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
    } else {
        return (
            <section className={cls.quest}>
                {/* <h2 className={cls.title}>Анкета</h2> */}
                <div className={cls.wrapperScreening}>
                    <div className={cls.progressInfo}>
                        <p className={cls.blocks}>
                            {quest.blocks.map((block, index) => (
                                <button key={block.code} className={`${cls.block} ${currentBlock.code == block.code ? cls.blockActive : ""}`} onClick={() => handleBlock(index)}>{block.code}</button>
                            ))}
                        </p>
                        <p className={cls.questionsInfo}>
                            Блок {currentBlockIndex + 1} из {blocks.length}
                        </p>
                        <span className={cls.questionsPercent}>{Math.round(progress)}%</span>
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

                    <p className={cls.disclaimer}>Анкетирование носит информационный характер и не является медицинской услугой или способом постановки диагноза. Результаты не заменяют консультацию врача.</p>

                    <Question currentBlock={currentBlock} />

                    <div className={cls.navigation}>
                        <button
                            className={cls.navButton}
                            onClick={handlePrevious}
                            disabled={currentBlockIndex === 0}
                        >
                            Назад
                        </button>

                        {(currentBlockIndex === blocks.length - 1) &&
                            <Link to="/results"
                                className={cls.navButton}
                            >
                                Завершить
                            </Link>
                        }
                        {(currentBlockIndex !== blocks.length - 1) &&
                            <button
                                className={cls.navButton}
                                onClick={handleNext}
                            >
                                Далее
                            </button>
                        }
                    </div>
                </div>
            </section >
        );
    }
};
