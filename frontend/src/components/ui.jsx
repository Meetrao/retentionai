import { useEffect } from 'react';
import { X } from 'lucide-react';

// Initials instead of stock photos: the dataset has no real faces.
export function Avatar({ name = '', size = 32 }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>
      {initials}
    </span>
  );
}

export function RiskPill({ tier, score }) {
  return (
    <span className={`pill pill-${(tier || 'low').toLowerCase()}`}>
      {score != null && <strong>{score}%</strong>}
      {tier}
    </span>
  );
}

export function Modal({ title, onClose, children, footer, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}

export function Stat({ label, value, note, tone }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${tone ? `tone-${tone}` : ''}`}>{value}</span>
      {note && <span className="stat-note">{note}</span>}
    </div>
  );
}

// Minimal, safe markdown: headings, lists, **bold**, *italic*. Copilot answers use only these.
const inline = (str, key) => {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) out.push(str.slice(last, m.index));
    const t = m[0];
    out.push(t.startsWith('**')
      ? <strong key={`${key}-${m.index}`}>{t.slice(2, -2)}</strong>
      : <em key={`${key}-${m.index}`}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < str.length) out.push(str.slice(last));
  return out;
};

export function Markdown({ text }) {
  const blocks = [];
  let list = null;
  const flush = () => {
    if (list) {
      const Tag = list.ordered ? 'ol' : 'ul';
      blocks.push(<Tag key={`l-${blocks.length}`}>{list.items.map((it, i) => <li key={i}>{inline(it, i)}</li>)}</Tag>);
      list = null;
    }
  };
  (text || '').split('\n').forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return flush();
    const ordered = /^\d+\.\s/.test(line);
    const bullet = /^[-*]\s/.test(line);
    if (ordered || bullet) {
      if (list && list.ordered !== ordered) flush();
      if (!list) list = { ordered, items: [] };
      list.items.push(line.replace(/^(\d+\.|[-*])\s/, ''));
      return;
    }
    flush();
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) blocks.push(<p key={i} className="md-heading">{inline(h[2], i)}</p>);
    else blocks.push(<p key={i}>{inline(line, i)}</p>);
  });
  flush();
  return <div className="md">{blocks}</div>;
}
