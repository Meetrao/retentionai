import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Avatar, RiskPill } from '../components/ui';
import RetentionPlan from '../components/RetentionPlan';
import { highestRisk, inrShort, shortDept } from '../lib';

// Standalone what-if simulator: pick anyone, move the levers, see the model's new score.
export default function Simulator({ data, empId, setEmp, role, actions, openPeople }) {
  const { employees } = data;
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);

  const emp = employees.find((e) => e.id === empId) || highestRisk(employees);
  const quick = useMemo(() => [...employees].sort((a, b) => b.riskScore - a.riskScore).slice(0, 5), [employees]);
  const term = q.trim().toLowerCase();
  const matches = term
    ? employees.filter((e) => e.name.toLowerCase().includes(term) || e.id.toLowerCase().includes(term) || e.role.toLowerCase().includes(term)).slice(0, 8)
    : [];

  const choose = (id) => {
    setEmp(id);
    setQ('');
    setOpen(false);
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>What-if simulator</h1>
          <p>Pick anyone and test pay, overtime, remote days, a bonus or a promotion. The model re-scores them as you go.</p>
        </div>
      </header>

      <section className="panel picker">
        <div className="picker-search">
          <label className="search">
            <Search size={16} />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && matches[0]) choose(matches[0].id);
                if (e.key === 'Escape') setOpen(false);
              }}
              placeholder="Find someone by name, role or ID"
              aria-label="Find an employee"
              role="combobox"
              aria-expanded={open && matches.length > 0}
              aria-controls="sim-options"
            />
          </label>
          {open && matches.length > 0 && (
            <ul className="menu picker-menu" id="sim-options" role="listbox">
              {matches.map((e) => (
                <li key={e.id} role="option" aria-selected={e.id === emp?.id}>
                  <button className="menu-item" onClick={() => choose(e.id)}>
                    <span><strong>{e.name}</strong><span className="muted">{e.role} · {shortDept(e.department)} · {e.id}</span></span>
                    <span className={`score score-${e.riskTier.toLowerCase()}`}>{e.riskScore}%</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {open && term && matches.length === 0 && <p className="muted picker-none">No one matches “{q}”.</p>}
        </div>
        <div className="picker-quick">
          <span className="muted">Highest risk:</span>
          {quick.map((e) => (
            <button key={e.id} className={`chip ${e.id === emp?.id ? 'on' : ''}`} onClick={() => choose(e.id)}>
              {e.name} <span className="muted">{e.riskScore}%</span>
            </button>
          ))}
        </div>
      </section>

      {emp && (
        <>
          <section className="panel sim-person">
            <Avatar name={emp.name} size={44} />
            <div className="detail-id">
              <h2>{emp.name}</h2>
              <p>{emp.role} · {emp.department} · {emp.id}</p>
              <p className="muted">{inrShort(emp.salary)} a year · {emp.overtimeHoursMonth} h overtime / month · {(emp.primaryDrivers || []).join(', ')}</p>
            </div>
            <div className="sim-person-end">
              <RiskPill tier={emp.riskTier} score={emp.riskScore} />
              <button className="btn btn-ghost sm" onClick={() => openPeople({ id: emp.id })}>Full profile <ArrowRight size={14} /></button>
            </div>
          </section>
          <RetentionPlan key={emp.id} emp={emp} role={role} actions={actions} title="Retention plan" />
        </>
      )}
    </div>
  );
}
