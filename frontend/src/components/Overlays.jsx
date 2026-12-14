import { useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import { Avatar, Markdown, Modal, RiskPill } from './ui';
import { getJSON, postJSON } from '../lib';

const WELCOME = {
  id: 'welcome',
  from: 'bot',
  headline: 'Ask about your workforce',
  text: 'I answer from the model\'s scores for all 1,470 employees: who is at risk, why, and which levers would help.',
  prompts: [
    'Show top 5 flight risks across all departments',
    'Why is Sales experiencing high attrition?',
    'Who is at risk due to overtime and burnout?',
    'Who has promotion lag ≥ 3 years?',
  ],
};

export function Copilot({ open, onClose, role, pending, clearPending, openPerson }) {
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  const send = async (text, empId = null) => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, from: 'user', text: q }]);
    setInput('');
    setBusy(true);
    try {
      const d = await postJSON('/api/copilot/query', { query: q, context_employee_id: empId, role });
      setMessages((m) => [...m, {
        id: `b-${Date.now()}`, from: 'bot', headline: d.headline, text: d.answer,
        employees: d.employees || [], recs: d.recommendations || [], prompts: d.suggestedPrompts || [],
      }]);
    } catch {
      setMessages((m) => [...m, {
        id: `b-${Date.now()}`, from: 'bot', headline: 'Copilot is offline',
        text: 'The backend is not reachable, so I can\'t answer from the model right now. Start the API on port 8000 and try again.',
      }]);
    } finally {
      setBusy(false);
    }
  };

  // A question handed over from elsewhere in the app (e.g. "Ask Copilot" on a profile).
  useEffect(() => {
    if (open && pending) {
      clearPending();
      send(pending.text, pending.empId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pending]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);

  return (
    <aside className={`drawer ${open ? 'open' : ''}`} aria-hidden={!open} aria-label="Copilot">
      <header className="drawer-head">
        <div>
          <h2>Copilot</h2>
          <p>Answers come from the model's scores</p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close Copilot"><X size={18} /></button>
      </header>
      <div className="drawer-body">
        {messages.map((m) => (
          <div key={m.id} className={`msg msg-${m.from}`}>
            {m.from === 'user' ? <p>{m.text}</p> : (
              <>
                {m.headline && <p className="msg-headline">{m.headline}</p>}
                <Markdown text={m.text} />
                {m.employees?.length > 0 && (
                  <div className="msg-people">
                    {m.employees.slice(0, 5).map((e) => (
                      <button key={e.id} className="msg-person" onClick={() => openPerson(e.id)}>
                        <Avatar name={e.name} size={26} />
                        <span><strong>{e.name}</strong><span className="muted">{e.role}</span></span>
                        <RiskPill tier={e.riskTier} score={e.riskScore} />
                      </button>
                    ))}
                  </div>
                )}
                {m.recs?.length > 0 && <ul className="msg-recs">{m.recs.map((r) => <li key={r}>{r}</li>)}</ul>}
                {m.prompts?.length > 0 && (
                  <div className="msg-prompts">
                    {m.prompts.map((p) => <button key={p} className="chip" onClick={() => send(p)}>{p}</button>)}
                  </div>
                )}
              </>
            )}
          </div>
        ))}
        {busy && <div className="msg msg-bot"><p className="muted">Thinking…</p></div>}
        <div ref={end} />
      </div>
      <form className="drawer-input" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question" aria-label="Ask Copilot" />
        <button className="btn btn-primary" type="submit" disabled={!input.trim() || busy} aria-label="Send"><Send size={16} /></button>
      </form>
    </aside>
  );
}

export function Alerts({ alerts, setAlerts, onClose, openPerson }) {
  const ref = useRef(null);
  useEffect(() => {
    const away = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [onClose]);
  const unread = alerts.filter((a) => !a.read).length;
  return (
    <div className="menu alerts" ref={ref} role="dialog" aria-label="Alerts">
      <header className="menu-head">
        <strong>Alerts</strong>
        {unread > 0 && <button className="link" onClick={() => setAlerts((l) => l.map((a) => ({ ...a, read: true })))}>Mark all read</button>}
      </header>
      <ul>
        {alerts.length === 0 && <li className="empty">No alerts.</li>}
        {alerts.map((a) => (
          <li key={a.id}>
            <button
              className={`alert ${a.read ? '' : 'unread'}`}
              onClick={() => { setAlerts((l) => l.map((x) => (x.id === a.id ? { ...x, read: true } : x))); if (a.employeeId) openPerson(a.employeeId); onClose(); }}
            >
              <span className={`dot dot-${a.severity === 'critical' ? 'critical' : 'high'}`} />
              <span className="alert-text">
                <strong>{a.employeeName || a.title}</strong>
                <span>{a.message}</span>
                <span className="muted">{a.timestamp}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TalkingPoints({ emp, onClose }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getJSON(`/api/workflow/talking-points/${emp.id}`).then(setData).catch(() => setFailed(true));
  }, [emp.id]);
  return (
    <Modal title={`1-on-1 guide: ${emp.name}`} onClose={onClose} wide>
      {!data && !failed && <p className="muted">Loading…</p>}
      {failed && <p className="muted">The backend is offline, so the guide can't be generated right now.</p>}
      {data && (
        <div className="guide">
          <p className="muted">Replacement cost at stake: <strong>{data.estimatedCostAtRisk}</strong>. Main reasons: {data.primaryBlockers.join(', ').toLowerCase()}.</p>
          {data.discussionPhases.map((ph) => (
            <section key={ph.phase}>
              <h3>{ph.phase}</h3>
              <p className="muted">{ph.goal}</p>
              <ul>{ph.samplePrompts.map((s) => <li key={s}>“{s}”</li>)}</ul>
            </section>
          ))}
          <section>
            <h3>Levers to offer</h3>
            <ul>{data.recommendedLevers.map((l) => <li key={l}>{l}</li>)}</ul>
          </section>
        </div>
      )}
    </Modal>
  );
}

const SLOTS = ['Tomorrow at 10:30 AM', 'Tomorrow at 3:00 PM', 'Friday at 11:00 AM', 'Next Monday at 10:00 AM'];

export function Schedule({ emp, onClose, toast }) {
  const [slot, setSlot] = useState(SLOTS[0]);
  const confirm = async () => {
    try {
      await postJSON('/api/workflow/schedule-meeting', { employee_id: emp.id, meeting_date: slot });
    } catch { /* still confirm locally */ }
    toast(`1-on-1 with ${emp.name} scheduled for ${slot}`);
    onClose();
  };
  return (
    <Modal
      title={`Schedule a 1-on-1 with ${emp.name}`}
      onClose={onClose}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={confirm}>Schedule</button></>}
    >
      <p className="muted">30-minute retention check-in. The agenda follows the model's main reasons for {emp.name.split(' ')[0]}.</p>
      <div className="slots">
        {SLOTS.map((s) => (
          <label key={s} className={`slot ${slot === s ? 'on' : ''}`}>
            <input type="radio" name="slot" checked={slot === s} onChange={() => setSlot(s)} />
            {s}
          </label>
        ))}
      </div>
    </Modal>
  );
}
