import { useState, useEffect, useRef } from "react";
import { Outlet, useSearchParams } from "react-router-dom";
import { enqueue, drain, forget } from "./pendingAnswers";
import * as api from "./screeningApi";
import cls from "../pages/ScreeningPage/ScreeningPage.module.css";

const defaultForm = "rheuma_screening_v1";

function readSession(key) {
    try {
        return JSON.parse(sessionStorage.getItem(key));
    } catch {
        sessionStorage.removeItem(key);
        return null;
    }
}

async function load(formId, key) {
    const quest = await api.questionnaire(formId);
    const session = readSession(key);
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
    const [params] = useSearchParams();
    const formId = params.get("form") || defaultForm;
    return <FormSession key={formId} formId={formId} />;
}

function FormSession({ formId }) {
    const key = formId === defaultForm ? "screening.v1" : "screening.form." + formId;
    const search = formId === defaultForm ? "" : "?form=" + encodeURIComponent(formId);
    const warningKey = "warning." + key;
    const [warning, setWarning] = useState(() => readSession(warningKey));
    const [state, setState] = useState(null);
    const [failure, setFailure] = useState(null);
    const [busy, setBusy] = useState(false);
    const [finishing, setFinishing] = useState(false);
    const locked = useRef(false);

    useEffect(() => {
        let active = true;
        load(formId, key).then(data => {
            if (active) setState(data);
        }).catch(error => {
            if (active) setFailure({ error });
        });
        return () => { active = false; };
    }, [key, formId]);

    function forgetSession() {
        if (readSession(key)?.id !== session?.id) return;
        sessionStorage.removeItem(warningKey);
        sessionStorage.removeItem(key);
        forget(session);
    }

    function resetScreening() {
        forgetSession();
        setWarning(null);
        setFinishing(false);
        setState({ quest: state.quest });
        setFailure(null);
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
            const { id, session_token } = await api.create(formId);
            remember({ id, session_token, block: 0, dismissed: [] });
        });
    }

    function clearWarning() {
        sessionStorage.removeItem(warningKey);
        setWarning(null);
    }

    function handleAnswer(code, value) {
        if (finishing) return;
        enqueue(session, code, value);
        const question = state.quest.blocks[session.block].questions.find(q => q.code === code);
        if (question?.red_flag) {
            if (value === "yes" && !session.dismissed.includes(code)) {
                const alert = { code, text: state.quest.urgent_text };
                sessionStorage.setItem(warningKey, JSON.stringify(alert));
                setWarning(alert);
            } else if (value !== "yes" && session.dismissed.includes(code)) {
                remember({ ...session, dismissed: session.dismissed.filter(flag => flag !== code) });
            }
        }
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
        if (!state && failure?.error.status === 404 && search) {
            return <section className={cls.quest}>
                <p role="alert">Анкета не найдена.</p>
                <a href="/screening">Открыть основную анкету</a>
            </section>;
        }
        const expired = failure?.error.sessionUnavailable;
        return <section className={cls.quest}>
            <div className={cls.wrapperDisclaimer}>
                {warning?.text && <p role="alert" className={cls.introText}>
                    {warning.text} Учебный режим. Результат не заменяет консультацию врача.
                </p>}
                {!failure ? <p role="status">Загружаем анкету…</p> : <>
                    <p role="alert" className={cls.introText}>
                        {expired ? "Сессия недоступна. Начните новую анкету." :
                            failure.error.status === 422 ? "Проверьте ответы. Загрузите сохранённую анкету." :
                            "Сервер не подтвердил операцию. Проверьте соединение и повторите попытку."}
                    </p>
                    <button className={cls.startButton} onClick={() => {
                        if (expired) {
                            clearWarning();
                            forget(readSession(key));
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
        ...state, search, busy, finishing, start, finish, handleAnswer, resetScreening, forgetSession,
        currentBlockIndex: session?.block ?? 0,
        setCurrentBlockIndex: block => remember({ ...session, block }),
        pendingRedFlag: warning?.code || state.flags?.find(
            code => state.answers?.[code] === "yes" && !session.dismissed.includes(code)
        ),
        dismiss: code => {
            clearWarning();
            remember({ ...session, dismissed: [...session.dismissed, code] });
        },
        download: () => run(() => api.download(session)),
    }} />;
}
