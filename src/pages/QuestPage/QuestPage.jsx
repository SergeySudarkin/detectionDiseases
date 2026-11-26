
import cls from "./QuestPage.module.css";
import quest from "../../json/demo_scale_v1.json";
import { useState } from "react";
import { Question } from "../../components/Question/Question";

export const QuestPage = () => {
    const questions = quest.blocks.flatMap((block) =>
        block.questions.map((question) => ({
            ...question,
            blockTitle: block.title,
            blockCode: block.code,
        }))
    );

    const [currentIndex, setCurrentIndex] = useState(0);

    const currentQuestion = questions[currentIndex];

    const progress = ((currentIndex + 1) / questions.length) * 100;

    const handleNext = () => {
        if (currentIndex < questions.length - 1) {
            setCurrentIndex((prev) => prev + 1);
        }
    };

    const handlePrevious = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1);
        }
    };

    return (
        <section className={cls.quest}>
            <h2 className={cls.title}>Анкета</h2>
            <div className={cls.wrapper}>
                <div className={cls.progressInfo}>
                    <p className={cls.blocks}>
                        {quest.blocks.map(block => {
                            return <button key={block.code} className={`${cls.block} ${currentQuestion.blockCode == block.code ? cls.blockActive : ""}`}>{block.code}</button>;
                        })}
                    </p>
                    <p className={cls.questionsInfo}>
                        Вопрос {currentIndex + 1} из {questions.length}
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

                <Question currentQuestion={currentQuestion} />

                <div className={cls.navigation}>
                    <button
                        className={cls.navButton}
                        onClick={handlePrevious}
                        disabled={currentIndex === 0}
                    >
                        Назад
                    </button>

                    <button
                        className={cls.navButton}
                        onClick={handleNext}
                        disabled={currentIndex === questions.length - 1}
                    >
                        Далее
                    </button>
                </div>
            </div>
        </section >
    );
};
