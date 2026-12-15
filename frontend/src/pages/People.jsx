import { useMemo, useState } from 'react';
import { ArrowLeft, Download, MessageSquareText, CalendarPlus, Sparkles, Search, X } from 'lucide-react';
import { Avatar, RiskPill } from '../components/ui';
import RetentionPlan from '../components/RetentionPlan';
import {
  TIERS, downloadCSV, inrShort, monthsLabel, perfBand, riskBand, shortDept,
} from '../lib';

const PAGE = 60;
const SORTS = {
  risk: { label: 'Highest risk', fn: (a, b) => b.riskScore - a.riskScore },
  pay: { label: 'Furthest below market pay', fn: (a, b) => a.salaryMarketRatio - b.salaryMarketRatio },
  overtime: { label: 'Most overtime', fn: (a, b) => b.overtimeHoursMonth - a.overtimeHoursMonth },
  name: { label: 'Name', fn: (a, b) => a.name.localeCompare(b.name) },
};
const PERF_LABEL = { High: 'High performers', Medium: 'Solid contributors', Low: 'Disengaged' };

export default function People({ data, filters, setFilters, selectedId, select, role, actions }) {
  const { employees, departments } = data;
  const [shown, setShown] = useState(PAGE);

  const list = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return employees
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.role.toLowerCase().includes(q) || e.id.toLowerCase().includes(q))
      .filter((e) => filters.dept === 'All' || e.department === filters.dept)
      .filter((e) => !filters.tiers.length || filters.tiers.includes(e.riskTier))
      .filter((e) => !filters.perf || (perfBand(e) === filters.perf && riskBand(e) === filters.risk))
      .sort(SORTS[filters.sort].fn);
  }, [employees, filters]);

  const selected = employees.find((e) => e.id === selectedId) || null;
  const set = (patch) => { setFilters((f) => ({ ...f, ...patch })); setShown(PAGE); };
  const toggleTier = (t) => set({ tiers: filters.tiers.includes(t) ? filters.tiers.filter((x) => x !== t) : [...filters.tiers, t] });

  const exportCSV = () => {
    downloadCSV(
      `retention-risk-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Name', 'Department', 'Role', 'Risk %', 'Tier', 'Annual pay (INR)', 'Pay vs market', 'Overtime h/mo', 'Months since promotion', 'Main reasons'],
      list.map((e) => [e.id, e.name, e.department, e.role, e.riskScore, e.riskTier, e.salary, e.salaryMarketRatio, e.overtimeHoursMonth, e.lastPromotionMonths, (e.primaryDrivers || []).join('; ')]),
    );
    actions.toast(`Exported ${list.length} people to CSV`);
  };

  return (
    <div className={`workspace ${selected ? 'has-selection' : ''}`}>
      <aside className="list-pane">
        <div className="list-tools">
          <label className="search">
            <Search size={16} />
            <input value={filters.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search name, role or ID" />
            {filters.q && <button className="icon-btn sm" onClick={() => set({ q: '' })} aria-label="Clear search"><X size={14} /></button>}
          </label>
          <div className="filter-row">
            <select value={filters.dept} onChange={(e) => set({ dept: e.target.value })} aria-label="Department">
              <option value="All">All departments</option>
              {departments.map((d) => <option key={d.department} value={d.department}>{d.department}</option>)}
            </select>
            <select value={filters.sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort">
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
          <div className="chips">
            {TIERS.map((t) => (
              <button key={t} className={`chip ${filters.tiers.includes(t) ? 'on' : ''}`} onClick={() => toggleTier(t)} aria-pressed={filters.tiers.includes(t)}>
                <span className={`dot dot-${t.toLowerCase()}`} />{t}
              </button>
            ))}
          </div>
          {filters.perf && (
            <div className="active-filter">
              {PERF_LABEL[filters.perf]} at {filters.risk.toLowerCase()} risk
              <button className="icon-btn sm" onClick={() => set({ perf: null, risk: null })} aria-label="Remove filter"><X size={14} /></button>
            </div>
          )}
          <div className="list-count">
            <span>{list.length.toLocaleString('en-IN')} people</span>
            {role.canExport && <button className="btn btn-ghost sm" onClick={exportCSV}><Download size={14} /> Export</button>}
          </div>
        </div>

        <ul className="person-list">
          {list.slice(0, shown).map((e) => (
            <li key={e.id}>
              <button className={`person-row ${e.id === selectedId ? 'active' : ''}`} onClick={() => select(e.id)}>
                <Avatar name={e.name} size={34} />
                <span className="person-main">
                  <strong>{e.name}</strong>
                  <span>{e.role} · {shortDept(e.department)}</span>
                </span>
                <span className={`score score-${e.riskTier.toLowerCase()}`}>{e.riskScore}%</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="empty">No one matches these filters.</li>}
        </ul>
        {shown < list.length && (
          <button className="btn btn-ghost show-more" onClick={() => setShown((n) => n + PAGE)}>
            Show {Math.min(PAGE, list.length - shown)} more
          </button>
        )}
      </aside>

      <section className="detail-pane">
        {selected
          ? <EmployeeDetail key={selected.id} emp={selected} role={role} actions={actions} onBack={() => select(null)} />
          : (
            <div className="detail-empty">
              <h2>Select someone to see why they might leave</h2>
              <p>Each profile shows the model's main reasons and lets you test a retention plan before saving it.</p>
            </div>
          )}
      </section>
    </div>
  );
}

function EmployeeDetail({ emp, role, actions, onBack }) {
  const facts = [
    ['Annual pay', inrShort(emp.salary)],
    ['Pay vs market', `${Math.round(emp.salaryMarketRatio * 100)}%`],
    ['Overtime', `${emp.overtimeHoursMonth} h / month`],
    ['Since promotion', monthsLabel(emp.lastPromotionMonths)],
    ['Tenure', `${emp.tenureYears} yrs`],
    ['Satisfaction', `${emp.satisfactionScore} / 10`],
  ];

  return (
    <div className="detail">
      <button className="btn btn-ghost back-btn" onClick={onBack}><ArrowLeft size={15} /> All people</button>

      <header className="detail-head">
        <Avatar name={emp.name} size={48} />
        <div className="detail-id">
          <h2>{emp.name}</h2>
          <p>{emp.role} · {emp.department} · {emp.id}</p>
        </div>
        <RiskPill tier={emp.riskTier} score={emp.riskScore} />
      </header>

      <div className="detail-actions">
        <button className="btn btn-secondary" onClick={() => actions.talkingPoints(emp)}><MessageSquareText size={15} /> Talking points</button>
        <button className="btn btn-secondary" onClick={() => actions.schedule(emp)}><CalendarPlus size={15} /> Schedule 1-on-1</button>
        <button className="btn btn-secondary" onClick={() => actions.askCopilot(emp)}><Sparkles size={15} /> Ask Copilot</button>
      </div>

      <section className="card">
        <h3>Why the model flags {emp.name.split(' ')[0]}</h3>
        <ul className="reasons">
          {(emp.primaryDrivers || []).map((d) => <li key={d}>{d}</li>)}
        </ul>
        <dl className="facts">
          {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </section>

      <RetentionPlan emp={emp} role={role} actions={actions} />
    </div>
  );
}
