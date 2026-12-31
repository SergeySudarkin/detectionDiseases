import { useState, useSyncExternalStore } from "react";

const key = "account.token";
export const readToken = () => sessionStorage.getItem(key);
function subscribe(callback) {
    window.addEventListener("account-change", callback);
    return () => window.removeEventListener("account-change", callback);
}

export function useSignedIn() {
    return Boolean(useSyncExternalStore(subscribe, readToken));
}

function setToken(token) {
    if (token) sessionStorage.setItem(key, token);
    else sessionStorage.removeItem(key);
    window.dispatchEvent(new Event("account-change"));
}

export async function request(path, method = "GET", data) {
    const auth = path === "/auth/login" || path === "/auth/register";
    const token = auth ? null : readToken();
    const headers = {};
    if (token) headers.Authorization = "Bearer " + token;
    if (data) headers["Content-Type"] = "application/json";
    const response = await fetch("/api/v1" + path, {
        method, headers, body: JSON.stringify(data), cache: "no-store",
        signal: AbortSignal.timeout(15000),
    }).catch(() => { throw new Error("Проверьте соединение и повторите попытку."); });
    if (response.status === 401 && !auth && token === readToken()) setToken(null);
    if (!response.ok) {
        const { detail } = await response.json().catch(() => ({}));
        if (typeof detail === "string") throw new Error(detail);
        if (response.status === 422) throw new Error("Проверьте правильность заполнения полей.");
        throw new Error("Сервер недоступен. Повторите попытку.");
    }
    if (response.status === 204) return;
    if (path.endsWith(".pdf")) return response.blob();
    return response.json();
}

export async function logout() {
    const token = readToken();
    await request("/auth/logout", "POST");
    if (readToken() === token) setToken(null);
}

export function useAction() {
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    async function run(action) {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            await action();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }
    return { error, busy, run };
}

export function useAuthForm(mode) {
    const { error, busy, run } = useAction();
    function submit(event) {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        run(async () => {
            if (mode === "register") {
                data.consent = Boolean(data.consent);
                if (data.password !== data.confirmPassword) throw new Error("Пароли не совпадают");
            }
            const result = await request("/auth/" + mode, "POST", data);
            setToken(result.access_token);
        });
    }
    return { submit, error, busy };
}
