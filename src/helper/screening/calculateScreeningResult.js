
export const calculateScreeningResult = (quest, answers) => {
    const blockScores = {};
    const redFlags = [];

    // Рассчитываем баллы по блокам, указанным в scoring.sum_blocks
    quest.scoring.sum_blocks.forEach((blockCode) => {
        const block = quest.blocks.find(
            (item) => item.code === blockCode
        );

        if (!block) return;

        let blockScore = 0;
        block.questions.forEach((question) => {
            const answer = answers[question.code];

            if (!answer) return;

            const option = question.options.find(
                (item) => item.value === answer
            );

            if (option && typeof option.weight === "number") {
                blockScore += option.weight;
            }
        });
        blockScores[blockCode] = blockScore;
    });

    const totalScore = Object.values(blockScores).reduce((sum, score) => sum + score, 0);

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
        blockScores,
        totalScore,
        riskLevel,
        redFlags,
        resultText: quest.result_texts[riskLevel]
    };
};
