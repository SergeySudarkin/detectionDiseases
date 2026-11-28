import cls from "./Question.module.css";

export const Question = ({ currentBlock }) => {

    return (
        <div className={cls.question}>
            {currentBlock.title && (
                <h2 className={cls.title}>
                    {currentBlock.title}
                </h2>
            )}

            {currentBlock.questions.map(question => (
                <div className={cls.questionWrapper} key={question.code}>
                    <p className={cls.text}>Вопрос {question.code}. {question.text}</p>
                    {
                        question.type === "boolean" && (
                            <div className={cls.answers}>
                                <label className={cls.answer}>
                                    <input type="radio" name={question.code} value="yes" />
                                    <span className={cls.radio}></span>
                                    <span>Да</span>
                                </label>
                                <label className={cls.answer}>
                                    <input type="radio" name={question.code} value="no" />
                                    <span className={cls.radio}></span>
                                    <span>Нет</span>
                                </label>
                            </div>
                        )
                    }

                    {
                        question.type === "single_choice" && (
                            <div className={cls.answers}>
                                {question.options.map((option) => (
                                    <label className={cls.answer} key={option.value}>
                                        <input
                                            type="radio"
                                            name={question.code}
                                            value={option.value}
                                        />
                                        <span className={cls.radio}></span>
                                        <span>{option.label}</span>
                                    </label>
                                ))}
                            </div>
                        )
                    }
                </div>
            ))}
        </div>
    );
};
