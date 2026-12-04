
export const calculateScreeningResult = (quest, answers) => {
    let totalScore = 0;
    const redFlags = [];

    // Рассчитываем баллы по блокам, указанным в scoring.sum_blocks
    quest.scoring.sum_blocks.forEach((blockCode) => {
        const block = quest.blocks.find(
            (item) => item.code === blockCode
        );

        if (!block) return;

        block.questions.forEach((question) => {
            const answer = answers[question.code];

            if (!answer) return;

            const option = question.options.find(
                (item) => item.value === answer
            );

            if (option && typeof option.weight === "number") {
                totalScore += option.weight;
            }
        });
    });

    // Проверяем красные флаги
    quest.blocks.forEach((block) => {
        block.questions.forEach((question) => {
            if (
                question.red_flag &&
                answers[question.code] === "yes"
            ) {
                redFlags.push({
                    code: question.code,
                    text: question.text
                });
            }
        });
    });

    // Определяем уровень настороженности
    let riskLevel;

    if (
        quest.scoring.red_flag_overrides &&
        redFlags.length > 0
    ) {
        riskLevel = "red_flag";
    } else {
        const thresholds = quest.scoring.thresholds;

        if (
            totalScore >= thresholds.low[0] &&
            totalScore <= thresholds.low[1]
        ) {
            riskLevel = "low";
        } else if (
            totalScore >= thresholds.medium[0] &&
            totalScore <= thresholds.medium[1]
        ) {
            riskLevel = "medium";
        } else {
            riskLevel = "high";
        }
    }

    return {
        totalScore,
        riskLevel,
        redFlags,
        resultText: quest.result_texts[riskLevel]
    };
};
