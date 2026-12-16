import cls from "./Question.module.css";

export const Question = ({ currentBlock, answers = {}, disabled, onAnswer }) => {
    return (
        <div className={cls.question}>
            {currentBlock.title && (
                <h2 className={cls.title}>
                    {currentBlock.title}
                </h2>
            )}

            {currentBlock.questions.map((question) => (
                <div className={cls.questionWrapper} key={question.code}>
                    <p className={cls.text}>
                        Вопрос {question.code}. {question.text}
                    </p>

                    <div className={cls.answers}>
                        {question.options.map((option) => (
                            <label className={cls.answer} key={option.value}>
                                <input
                                    type="radio"
                                    disabled={disabled}
                                    name={question.code}
                                    value={option.value}
                                    checked={answers[question.code] === option.value}
                                    onChange={() => onAnswer(question.code, option.value)}
                                />
                                <span className={cls.radio}></span>
                                <span>{option.label}</span>
                            </label>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
};