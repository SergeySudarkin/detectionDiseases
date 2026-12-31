import { readToken } from "./accountApi";

const sessions = "/screening/sessions";

async function request(path, { session, method = "GET", data, pdf = false, accountToken } = {}) {
    const headers = {};
    if (session) headers.Authorization = "Bearer " + session.session_token;
    if (accountToken) headers["X-Account-Token"] = accountToken;
    if (data) headers["Content-Type"] = "application/json";
    const response = await fetch("/api/v1" + path, {
        method, headers, body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000), cache: "no-store",
    });
    if (!response.ok) {
        const error = new Error("HTTP " + response.status);
        error.status = response.status;
        error.sessionUnavailable = session && !pdf && (
            [401, 403].includes(response.status) ||
            (response.status === 404 && (method === "PUT" || path === sessions + "/" + session.id)) ||
            (response.status === 422 && path === sessions + "/" + session.id)
        );
        throw error;
    }
    if (!pdf) return response.json();
    if (!response.headers.get("content-type")?.startsWith("application/pdf")) {
        throw new Error("PDF unavailable");
    }
    return response.blob();
}

function call(session, path, options) {
    return request(sessions + "/" + encodeURIComponent(session.id) + path, { session, ...options });
}

export const questionnaire = id => request("/questionnaires/" + encodeURIComponent(id));
export const create = id => request(sessions + "?questionnaire_id=" + encodeURIComponent(id), { method: "POST" });
export const save = (session, code, answer) =>
    call(session, "/answers/" + encodeURIComponent(code), { method: "PUT", data: { answer } });

export async function restore(session) {
    const { status } = await call(session, "");
    if (status === "completed") return { result: await call(session, "/result") };
    if (status !== "in_progress") throw Object.assign(new Error(status), { sessionUnavailable: true });
    const data = await call(session, "/answers");
    return {
        answers: Object.fromEntries(data.answers.map(item => [item.question_code, item.answer])),
        flags: data.red_flag_codes,
    };
}

export async function complete(session) {
    try {
        return await call(session, "/complete", { method: "POST" });
    } catch (error) {
        // Сервер мог завершить сессию до обрыва связи.
        if (error.status && error.status < 500 && error.status !== 409) throw error;
        const { result } = await restore(session);
        if (!result) throw error;
        return result;
    }
}

export async function download(session) {
    const blob = await call(session, "/report.pdf", { pdf: true, accountToken: readToken() });
    savePdf(blob);
}

export function savePdf(blob) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "screening-report.pdf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
