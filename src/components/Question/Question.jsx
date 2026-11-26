import cls from "./Question.module.css";

export const Question = ({ currentQuestion }) => {

    return (
        <div className={cls.question}>
            {currentQuestion.blockTitle && (
                <h2 className={cls.title}>
                    {currentQuestion.blockTitle}
                </h2>
            )}

            <p className={cls.text}>{currentQuestion.text}</p>

            {currentQuestion.type === "boolean" && (
                <div className={cls.answers}>
                    <label className={cls.answer}>
                        <input type="radio" name={currentQuestion.code} value="yes" />
                        <span className={cls.radio}></span>
                        <span>Да</span>
                    </label>
                    <label className={cls.answer}>
                        <input type="radio" name={currentQuestion.code} value="no" />
                        <span className={cls.radio}></span>
                        <span>Нет</span>
                    </label>
                </div>
            )}

            {currentQuestion.type === "single_choice" && (
                <div className={cls.answers}>
                    {currentQuestion.options.map((option) => (
                        <label className={cls.answer} key={option.value}>
                            <input
                                type="radio"
                                name={currentQuestion.code}
                                value={option.value}
                            />
                            <span className={cls.radio}></span>
                            <span>{option.label}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
};
