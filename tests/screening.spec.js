import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { env } from "node:process";
import { readFile } from "node:fs/promises";

test.use({
    baseURL: env.BASE_URL || "http://127.0.0.1:5173",
    launchOptions: { executablePath: env.BROWSER_PATH },
});
test.setTimeout(90000);

const base = "/api/v1/screening/sessions";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const select = (page, code, value) =>
    page.locator('input[name="' + code + '"][value="' + value + '"] + span').click();
const stored = page => page.evaluate(() => JSON.parse(sessionStorage.getItem("screening.v1")));

async function start(page) {
    await page.goto("/screening");
    const begin = button(page, "Начать анкетирование");
    await expect(begin).toBeDisabled();
    await page.getByRole("checkbox").check();
    await begin.click();
    await expect(page.getByText("Блок 1 из 4")).toBeVisible();
    return stored(page);
}

test("22 ответа, восстановление, потеря ответа при завершении, PDF и повтор", async ({ page, request }) => {
    const session = await start(page);
    const path = base + "/" + session.id;
    const headers = { Authorization: "Bearer " + session.session_token };
    const form = await (await request.get("/api/v1/questionnaires/rheuma_screening_v1")).json();
    expect(form.blocks.flatMap(b => b.questions)).toHaveLength(22);
    expect((await request.post(path + "/complete", { headers })).status()).toBe(422);
    await button(page, "G").click();
    await button(page, "Завершить").click();
    await expect(page.getByRole("alert")).toBeVisible();
    await select(page, "A1", "yes");
    await select(page, "A1", "no");
    await expect(button(page, "Далее")).toBeEnabled();
    await page.reload();
    await expect(page.locator('input[name="A1"][value="no"]')).toBeChecked();
    for (const [index, block] of form.blocks.entries()) {
        for (const q of block.questions) {
            const value = { A2: "large", A6: "lt30", G3: "other" }[q.code] || "no";
            await select(page, q.code, value);
        }
        if (index < 3) await button(page, "Далее").click();
    }
    await expect(button(page, "Завершить")).toBeEnabled();
    const saved = await (await request.get(path + "/answers", { headers })).json();
    expect(saved.answers).toHaveLength(22);
    let completions = 0;
    await page.route("**/complete", async route => {
        completions++;
        const response = await route.fetch();
        expect(response.status()).toBe(200);
        await route.abort();
    });
    await button(page, "Завершить").evaluate(node => {
        node.click();
        node.click();
    });
    await expect(page.getByText("Низкий уровень настороженности")).toBeVisible();
    await page.reload();
    const result = await (await request.get(path + "/result", { headers })).json();
    expect(completions).toBe(1);
    expect(result.total_score).toBe(1);
    await expect(page.getByText(result.result_text)).toBeVisible();
    const pending = page.waitForEvent("download");
    await button(page, "Скачать PDF").click();
    const pdf = await readFile(await (await pending).path());
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(10000);
    if (env.PDF_TO_TEXT) {
        const text = execFileSync(env.PDF_TO_TEXT, ["-", "-"], { input: pdf, encoding: "utf8" });
        expect(text).toContain("Учебный режим");
        expect(text).toContain("Сумма баллов: " + result.total_score);
        expect(text).toContain(result.weights_version);
        expect(text.match(/Ответ:/g)).toHaveLength(22);
        for (const item of saved.answers) expect(text).toContain(item.question_code + ".");
    }
    await page.getByText("Пройти анкетирование заново").click();
    await expect(button(page, "Начать анкетирование")).toBeDisabled();
    const other = await start(page);
    expect(other.id).not.toBe(session.id);
    for (const suffix of ["", "/answers", "/result", "/report.pdf"]) {
        const denied = await request.get(path + suffix, {
            headers: { Authorization: "Bearer " + other.session_token },
        });
        expect(denied.status()).toBe(404);
    }
});

test("Сбой PUT, сохранение флагов и предупреждения после перезагрузки", async ({ page, request }) => {
    const session = await start(page);
    await page.route("**/answers/V1", route => route.abort(), { times: 1 });
    await button(page, "V").click();
    await select(page, "V1", "yes");
    await button(page, "Повторить").click();
    const resume = button(page, "Продолжить анкетирование");
    await expect(resume).toBeVisible();
    await page.reload();
    await resume.click();
    await select(page, "V1", "no");
    await expect(button(page, "Далее")).toBeEnabled();
    await page.reload();
    await select(page, "V2", "yes");
    await resume.click();
    await select(page, "V3", "no");
    await expect(button(page, "Далее")).toBeEnabled();
    const path = base + "/" + session.id;
    const headers = { Authorization: "Bearer " + session.session_token };
    const saved = await (await request.get(path + "/answers", { headers })).json();
    expect(saved.red_flag_codes).toEqual(["V1", "V2"]);
    const form = await (await request.get("/api/v1/questionnaires/rheuma_screening_v1")).json();
    for (const q of form.blocks.flatMap(b => b.questions)) {
        if (saved.answers.some(item => item.question_code === q.code)) continue;
        const put = await request.put(path + "/answers/" + q.code, {
            headers, data: { answer: q.code === "V4" ? "no" : q.options[0].value },
        });
        expect(put.ok()).toBeTruthy();
    }
    const result = await (await request.post(path + "/complete", { headers })).json();
    expect(result.level).toBe("red_flag");
    expect(result.red_flag_codes).toEqual(["V1", "V2"]);
    await page.reload();
    await expect(page.getByText("Требуется срочная медицинская оценка", {exact: true})).toBeVisible();
});

test("Перезагрузка после сбоя записи, навигация и недействительный токен", async ({ page }) => {
    await start(page);
    await page.route("**/answers/A1", route => route.abort(), { times: 1 });
    await select(page, "A1", "yes");
    await expect(button(page, "Повторить")).toBeVisible();
    await page.reload();
    await expect(page.locator('input[name="A1"][value="yes"]')).toBeChecked();
    await button(page, "Далее").click();
    await button(page, "Назад").click();
    await expect(page.getByText("Блок 1 из 4")).toBeVisible();
    await page.evaluate(() => {
        const key = "screening.v1";
        const data = JSON.parse(sessionStorage.getItem(key));
        data.session_token = "invalid";
        sessionStorage.setItem(key, JSON.stringify(data));
    });
    await page.reload();
    await button(page, "Новая анкета").click();
    await expect(button(page, "Начать анкетирование")).toBeDisabled();
});

test("Удалённая сессия с неподтверждённым ответом не блокирует новый старт", async ({ page }) => {
    await start(page);
    await page.route("**/answers/A1", route => route.abort(), { times: 1 });
    await select(page, "A1", "yes");
    await expect(button(page, "Повторить")).toBeVisible();
    await page.route("**/answers/A1", route => route.fulfill({ status: 404 }));
    await page.reload();
    await button(page, "Новая анкета").click();
    await expect(button(page, "Начать анкетирование")).toBeDisabled();
});

test("Ошибка проверки одного ответа не удаляет следующий ответ", async ({ page, request }) => {
    const session = await start(page);
    await page.route("**/answers/A1", async route => {
        await page.locator('input[name="A3"]:checked').waitFor({ state: "attached" });
        await route.fulfill({ status: 422 });
    });
    await select(page, "A1", "yes");
    await select(page, "A3", "no");
    await button(page, "Повторить").click();
    await expect(page.locator('input[name="A3"][value="no"]')).toBeChecked();
    const response = await request.get(base + "/" + session.id + "/answers", {
        headers: { Authorization: "Bearer " + session.session_token },
    });
    expect((await response.json()).answers).toEqual([{question_code: "A3", answer: "no"}]);
});
