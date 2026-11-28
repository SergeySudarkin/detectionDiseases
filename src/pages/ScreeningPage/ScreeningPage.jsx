import cls from "./ScreeningPage.module.css";
import quest from "../../json/demo_scale_v1.json";
import { useState } from "react";
import { Question } from "../../components/Question/Question";
import { Link } from "react-router-dom";

export const ScreeningPage = () => {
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

    return (
        <section className={cls.quest}>
            <h2 className={cls.title}>Анкета</h2>
            <div className={cls.wrapper}>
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
};
