import { test, expect } from "@playwright/test";
import { env } from "node:process";
import { randomUUID } from "node:crypto";

test.use({
    baseURL: env.BASE_URL || "http://127.0.0.1:5173",
    launchOptions: { executablePath: env.BROWSER_PATH },
    actionTimeout: 15000,
});

test("Регистрация, профиль, препараты, вход и сохранение скрининга", async ({ page, request }) => {
    test.setTimeout(90000);
    const email = randomUUID() + "@example.org";
    const password = randomUUID();
    const button = name => page.getByRole("button", { name, exact: true });
    const field = name => page.locator('main :not([inert]) > form').locator('input[name="' + name + '"]').filter({ visible: true });
    await page.goto("/account");
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/register");
    const register = page.locator("form").filter({ has: page.locator('[name="consent"]') });
    await register.locator('[name="email"]').fill(email);
    await register.locator('[name="password"]').fill(password);
    await register.locator('[name="confirmPassword"]').fill(password);
    await register.locator('[name="consent"]').check();
    await register.locator('[type="submit"]').click();
    await button("Редактировать").click();
    await page.locator('[name="name"]').fill("Анна");
    await page.locator('[name="birthYear"]').fill("1995");
    await button("Сохранить").click();
    await expect(page.getByText("Анна", { exact: true })).toBeVisible();
    await button("Добавить препарат").click();
    for (const [name, value] of Object.entries({ name: "Тест", dosage: "1", frequency: "утром", time: "08:00" })) {
        await field(name).fill(value);
    }
    await button("Добавить").click();
    await page.getByRole("switch").click();
    await expect(page.getByRole("switch")).toBeChecked();
    await page.reload();
    await expect(page.getByRole("switch")).toBeChecked();
    await button("Удалить").click();
    await expect(page.getByText("Список препаратов пока пуст")).toBeVisible();
    await button("Выйти").click();
    await expect(page).toHaveURL(/\/login$/);

    const sessions = "/api/v1/screening/sessions";
    const guest = await (await request.post(sessions)).json();
    const headers = { Authorization: "Bearer " + guest.session_token };
    const path = sessions + "/" + guest.id;
    const form = await (await request.get("/api/v1/questionnaires/" + guest.questionnaire_id)).json();
    for (const q of form.blocks.flatMap(block => block.questions)) {
        await request.put(path + "/answers/" + q.code, { headers, data: { answer: q.options[0].value } });
    }
    expect((await request.post(path + "/complete", { headers })).ok()).toBeTruthy();
    await page.evaluate(value => sessionStorage.setItem("screening.v1", JSON.stringify(value)), guest);
    await page.goto("/results");
    await page.getByText("Войти и сохранить результат").click();
    const login = page.locator("form").filter({ hasNot: page.locator('[name="consent"]') });
    await login.locator('[name="email"]').fill(email);
    await login.locator('[name="password"]').fill("wrong");
    await login.locator('[type="submit"]').click();
    await expect(page.getByRole("alert")).toContainText("Неверный");
    await login.locator('[name="password"]').fill(password);
    await login.locator('[type="submit"]').click();
    await button("Сохранить в кабинете").click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByText("Анна", { exact: true })).toBeVisible();
    await button("Подробнее о результате").click();
    const download = page.waitForEvent("download");
    await button("Скачать PDF").click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
});
