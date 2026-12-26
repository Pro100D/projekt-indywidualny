import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAddresses } from '../addresses/AddressContext.jsx';
import Icon from '../components/Icon.jsx';
import { QUESTION_GROUPS } from './questions.js';
import './Assistant.css';

const GREETING = {
  id: 'greeting',
  from: 'bot',
  text: 'Cześć! Jestem asystentem HomeVault. Wybierz pytanie z listy poniżej.',
  links: [],
};

let nextId = 1;

export default function AssistantWidget() {
  const { activeAddress } = useAddresses();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [busy, setBusy] = useState(false);
  const toggleRef = useRef(null);
  const closeRef = useRef(null);
  const logRef = useRef(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) closeRef.current?.focus();
    else if (wasOpen.current) toggleRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, open]);

  async function ask(question) {
    if (busy) return;
    const userId = nextId++;
    const botId = nextId++;
    setBusy(true);
    setMessages((list) => [
      ...list,
      { id: userId, from: 'user', text: question.text, links: [] },
      { id: botId, from: 'bot', text: '', links: [], pending: true },
    ]);

    let reply;
    try {
      reply = await question.answer({ address: activeAddress });
    } catch (err) {
      reply = { text: `Nie udało się pobrać danych (${err.message}). Spróbuj jeszcze raz.`, links: [], error: true };
    }
    setMessages((list) => list.map((m) => (m.id === botId ? { ...m, ...reply, pending: false } : m)));
    setBusy(false);
  }

  function onLinkClick() {
    if (window.matchMedia('(max-width: 640px)').matches) setOpen(false);
  }

  return (
    <>
      {open && (
        <section className="assistant" aria-labelledby="assistant-title">
          <header className="assistant-head">
            <span className="assistant-avatar" aria-hidden="true"><Icon name="chat" size={18} /></span>
            <h2 id="assistant-title">Asystent HomeVault</h2>
            <button
              ref={closeRef}
              type="button"
              className="icon-btn"
              onClick={() => setOpen(false)}
              aria-label="Zamknij asystenta"
            >
              <Icon name="x" size={20} />
            </button>
          </header>

          <div ref={logRef} className="assistant-log" role="log" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`bubble bubble--${m.from}${m.error ? ' bubble--error' : ''}`}>
                {m.pending ? (
                  <span className="typing" aria-label="Asystent pisze">
                    <span />
                    <span />
                    <span />
                  </span>
                ) : (
                  <>
                    <p>{m.text}</p>
                    {m.links.length > 0 && (
                      <div className="bubble-links">
                        {m.links.map((l) => (
                          <Link key={l.to} to={l.to} className="btn btn--sm" onClick={onLinkClick}>
                            {l.label} →
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="assistant-questions">
            {QUESTION_GROUPS.map((group) => (
              <div key={group.title} className="question-group">
                <h3>{group.title}</h3>
                <div className="question-list">
                  {group.questions.map((q) => (
                    <button key={q.id} type="button" className="question" onClick={() => ask(q)} disabled={busy}>
                      {q.text}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        className={open ? 'assistant-toggle is-open' : 'assistant-toggle'}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Zamknij asystenta' : 'Otwórz asystenta'}
        title="Asystent"
      >
        <Icon name={open ? 'x' : 'chat'} size={24} />
      </button>
    </>
  );
}
