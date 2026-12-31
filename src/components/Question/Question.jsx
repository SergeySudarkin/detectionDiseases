import cls from "./Question.module.css";

export const Question = ({ currentBlock, answers = {}, disabled, onAnswer }) => {
    return (
        <div className={cls.question}>
            {currentBlock.title ? <h1 className={cls.title}>{currentBlock.title}</h1>
                : <h1 className="visuallyHidden">Блок {currentBlock.code}</h1>}

            {currentBlock.questions.map((question) => (
                <fieldset className={cls.questionWrapper} key={question.code}>
                    <legend className={cls.text}>
                        Вопрос {question.code}. {question.text}
                    </legend>

                    <div className={cls.answers}>
                        {question.options.map((option) => (
                            <label className={cls.answer} key={option.value}>
                                <input
                                    type="radio"
                                    disabled={disabled}
                                    required={question.required}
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
                </fieldset>
            ))}
        </div>
    );
};
