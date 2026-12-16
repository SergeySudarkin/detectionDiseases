import { useState, useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import * as api from "./screeningApi";
import cls from "../pages/ScreeningPage/ScreeningPage.module.css";

const key = "screening.v1";

async function load() {
    const quest = await api.questionnaire();
    const session = JSON.parse(sessionStorage.getItem(key));
    if (!session) return { quest };
    const saved = await api.restore(session);
    return { quest, session, ...saved };
}

export function ScreeningProvider() {
    const [state, setState] = useState(null);
    const [failure, setFailure] = useState(null);
    const [busy, setBusy] = useState(false);
    const [finishing, setFinishing] = useState(false);
    const locked = useRef(false);
    const queue = useRef([]);

    useEffect(() => {
        let active = true;
        load().then(data => {
            if (active) setState(data);
        }).catch(error => {
            if (active) setFailure({ error });
        });
        return () => { active = false; };
    }, []);

    function resetScreening() {
        sessionStorage.removeItem(key);
        setFinishing(false);
        setState({ quest: state.quest });
        setFailure(null);
        queue.current = [];
    }

    async function run(task) {
        if (locked.current) return;
        locked.current = true;
        setBusy(true);
        setFailure(null);
        try {
            await task();
        } catch (error) {
            setFailure({ error, task });
        } finally {
            locked.current = false;
            setBusy(false);
        }
    }

    const session = state?.session;
    function remember(value) {
        sessionStorage.setItem(key, JSON.stringify(value));
        setState(prev => ({ ...prev, session: value }));
    }

    function start() {
        run(async () => {
            const { id, session_token } = await api.create();
            remember({ id, session_token, block: 0, dismissed: [] });
        });
    }

    // Сохраняем изменения по порядку. При сбое первый неподтверждённый ответ
    // остаётся в очереди до повтора PUT.
    async function flush() {
        while (queue.current.length) {
            const { code, value } = queue.current[0];
            const saved = await api.save(session, code, value);
            queue.current.shift();
            setState(prev => ({ ...prev, flags: saved.red_flag_codes }));
        }
    }

    function handleAnswer(code, value) {
        setState(prev => ({ ...prev, answers: { ...prev.answers, [code]: value } }));
        queue.current.push({ code, value });
        run(flush);
    }

    function finish() {
        run(async () => {
            setFinishing(true);
            const result = await api.complete(session);
            setState(prev => ({ ...prev, result }));
        });
    }

    if (failure || !state) {
        const expired = [401, 403, 404, 409].includes(failure?.error.status);
        return <section className={cls.quest}>
            <div className={cls.wrapperDisclaimer}>
                {!failure ? <p role="status">Загружаем анкету…</p> : <>
                    <p role="alert" className={cls.introText}>
                        {expired ? "Сессия недоступна. Начните новую анкету." :
                            "Сервер не подтвердил операцию. Проверьте соединение и повторите попытку."}
                    </p>
                    <button className={cls.startButton} onClick={() => {
                        if (expired) sessionStorage.removeItem(key);
                        if (!expired && failure.task) run(failure.task);
                        else window.location.reload();
                    }}>{expired ? "Новая анкета" : "Повторить"}</button>
                </>}
            </div>
        </section>;
    }

    return <Outlet context={{
        ...state, busy, finishing, start, finish, handleAnswer, resetScreening,
        currentBlockIndex: session?.block ?? 0,
        setCurrentBlockIndex: block => remember({ ...session, block }),
        pendingRedFlag: state.flags?.find(code => !session.dismissed.includes(code)),
        dismiss: code => remember({ ...session, dismissed: [...session.dismissed, code] }),
        download: () => run(() => api.download(session)),
    }} />;
}
