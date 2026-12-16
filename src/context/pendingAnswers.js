import { save } from "./screeningApi";

const writes = new Map();
const key = session => "pending." + session.id;
const read = session => JSON.parse(sessionStorage.getItem(key(session)) || "[]");

export function enqueue(session, code, value) {
    const queue = read(session);
    queue.push({ code, value });
    sessionStorage.setItem(key(session), JSON.stringify(queue));
}

export function forget(session) {
    if (session) sessionStorage.removeItem(key(session));
}

// Повторяем неподтверждённые PUT после перезагрузки. Для каждой сессии
// одновременно работает только один обработчик очереди.
export function drain(session, onSaved) {
    if (writes.has(session.id)) return writes.get(session.id);
    const task = flush(session, onSaved).finally(() => writes.delete(session.id));
    writes.set(session.id, task);
    return task;
}

async function flush(session, onSaved) {
    let rejected;
    let queue = read(session);
    while (queue.length) {
        const { code, value } = queue[0];
        try {
            const saved = await save(session, code, value);
            onSaved?.(saved);
        } catch (error) {
            if (error.status !== 422) throw error;
            rejected = error;
        }
        queue = read(session).slice(1);
        if (queue.length) sessionStorage.setItem(key(session), JSON.stringify(queue));
        else forget(session);
    }
    if (rejected) throw rejected;
}
