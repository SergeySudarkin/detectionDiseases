import { useState, useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import { enqueue, drain, forget } from "./pendingAnswers";
import * as api from "./screeningApi";
import cls from "../pages/ScreeningPage/ScreeningPage.module.css";

const key = "screening.v1";

async function load() {
    const quest = await api.questionnaire();
    let session;
    try {
        session = JSON.parse(sessionStorage.getItem(key));
    } catch {
        sessionStorage.removeItem(key);
    }
    if (typeof session?.id !== "string" || typeof session.session_token !== "string") {
        return { quest };
    }
    if (!Number.isInteger(session.block) || !quest.blocks[session.block]) session.block = 0;
    if (!Array.isArray(session.dismissed)) session.dismissed = [];
    try {
        await drain(session);
    } catch (error) {
        if (![409, 422].includes(error.status)) throw error;
        session.recheck = true;
        forget(session);
    }
    const saved = await api.restore(session);
    if (saved.answers) {
        const missing = quest.blocks.findIndex(block =>
            block.questions.some(q => q.required && !saved.answers[q.code]));
        if (missing >= 0 && session.recheck) session.block = missing;
        delete session.recheck;
    }
    return { quest, session, ...saved };
}

export function ScreeningProvider() {
    const [state, setState] = useState(null);
    const [failure, setFailure] = useState(null);
    const [busy, setBusy] = useState(false);
    const [finishing, setFinishing] = useState(false);
    const locked = useRef(false);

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
        forget(session);
    }

    async function run(task) {
        if (locked.current) return;
        locked.current = true;
        setBusy(true);
        setFailure(null);
        try {
            await task();
        } catch (error) {
            if ([409, 422].includes(error.status) && session) {
                forget(session);
                remember({ ...session, recheck: true });
                setFailure({ error });
            } else {
                setFailure({ error, task });
            }
        } finally {
            setFinishing(false);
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

    function handleAnswer(code, value) {
        if (finishing) return;
        enqueue(session, code, value);
        setState(prev => ({ ...prev, answers: { ...prev.answers, [code]: value } }));
        run(() => drain(session, saved => {
            setState(prev => ({ ...prev, flags: saved.red_flag_codes }));
        }));
    }

    function finish() {
        run(async () => {
            setFinishing(true);
            const result = await api.complete(session);
            setState(prev => ({ ...prev, result }));
        });
    }

    if (failure || !state) {
        const expired = failure?.error.sessionUnavailable;
        return <section className={cls.quest}>
            <div className={cls.wrapperDisclaimer}>
                {!failure ? <p role="status">Загружаем анкету…</p> : <>
                    <p role="alert" className={cls.introText}>
                        {expired ? "Сессия недоступна. Начните новую анкету." :
                            failure.error.status === 422 ? "Проверьте ответы. Загрузите сохранённую анкету." :
                            "Сервер не подтвердил операцию. Проверьте соединение и повторите попытку."}
                    </p>
                    <button className={cls.startButton} onClick={() => {
                        if (expired) {
                            forget(JSON.parse(sessionStorage.getItem(key)));
                            sessionStorage.removeItem(key);
                        }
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
