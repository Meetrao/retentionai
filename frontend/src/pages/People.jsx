import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, MessageSquareText, CalendarPlus, Sparkles, RotateCcw, Search, X } from 'lucide-react';
import { Avatar, RiskPill } from '../components/ui';
import {
  SUGGESTED_LEVERS, TIERS, currentLevers, downloadCSV, inrFull, inrShort, monthsLabel,
  offlineSimulation, perfBand, postJSON, riskBand, shortDept, tierFor,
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
  const [levers, setLevers] = useState(SUGGESTED_LEVERS);
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const leverKey = JSON.stringify(levers);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      postJSON('/api/predict/simulate', {
        employee_id: emp.id,
        salary_delta_pct: levers.salary,
        overtime_hours: levers.overtime,
        remote_days: levers.remote,
        promotion_fast_track: levers.promotion,
        bonus_inr: levers.bonus,
      })
        .then((r) => live && setResult({ key: leverKey, ...r }))
        .catch(() => live && setResult({ key: leverKey, ...offlineSimulation(emp, levers) }));
    }, 150);
    return () => { live = false; clearTimeout(t); };
  }, [emp, levers, leverKey]);

  const sim = result || offlineSimulation(emp, levers);
  const pending = result?.key !== leverKey;
  const after = sim.simulated_risk_score;
  const drop = emp.riskScore - after;
  const set = (patch) => setLevers((l) => ({ ...l, ...patch }));

  const save = async () => {
    setSaving(true);
    const status = role.canApprove ? 'Approved' : 'Proposed';
    const rec = await actions.commitPlan(emp, levers, sim, status);
    setSaving(false);
    actions.toast(`${role.canApprove ? 'Plan saved' : 'Plan proposed'} for ${emp.name}. Predicted risk ${rec.riskBefore}% → ${rec.riskAfter}%.`);
  };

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

      <section className="card">
        <div className="card-head">
          <div>
            <h3>Test a retention plan</h3>
            <p className="muted">Each change re-scores {emp.name.split(' ')[0]} with the model.</p>
          </div>
          <div className="seg">
            <button className={leverKey === JSON.stringify(SUGGESTED_LEVERS) ? 'on' : ''} onClick={() => setLevers(SUGGESTED_LEVERS)}>Suggested</button>
            <button className={leverKey === JSON.stringify(currentLevers(emp)) ? 'on' : ''} onClick={() => setLevers(currentLevers(emp))}><RotateCcw size={13} /> No change</button>
          </div>
        </div>

        <div className="sim">
          <div className="levers">
            <Lever label="Pay rise" value={`+${levers.salary}%`} hint={`${inrShort(emp.salary)} → ${inrShort(emp.salary * (1 + levers.salary / 100))}`}>
              <input type="range" min="0" max="30" step="1" value={levers.salary} onChange={(e) => set({ salary: +e.target.value })} aria-label="Pay rise percent" />
            </Lever>
            <Lever label="Overtime cap" value={`${levers.overtime} h / month`} hint={`Now ${emp.overtimeHoursMonth} h`}>
              <input type="range" min="0" max="40" step="1" value={levers.overtime} onChange={(e) => set({ overtime: +e.target.value })} aria-label="Overtime hours per month" />
            </Lever>
            <Lever label="Remote days" value={`${levers.remote} per week`} hint="Fewer commuting days">
              <input type="range" min="0" max="5" step="1" value={levers.remote} onChange={(e) => set({ remote: +e.target.value })} aria-label="Remote days per week" />
            </Lever>
            <Lever label="Retention bonus" value={inrShort(levers.bonus)} hint="One-off, paid this year">
              <input type="range" min="0" max="500000" step="25000" value={levers.bonus} onChange={(e) => set({ bonus: +e.target.value })} aria-label="Retention bonus" />
            </Lever>
            <label className="toggle">
              <input type="checkbox" checked={levers.promotion} onChange={(e) => set({ promotion: e.target.checked })} />
              <span>
                <strong>Fast-track promotion</strong>
                <span className="muted">Promotion in the next review cycle</span>
              </span>
            </label>
          </div>

          <div className={`outcome ${pending ? 'pending' : ''}`}>
            <span className="outcome-label">Predicted risk</span>
            <div className="outcome-scores">
              <span className="before">{emp.riskScore}%</span>
              <span className="arrow">→</span>
              <span className={`after tone-${tierFor(after).toLowerCase()}`}>{after}%</span>
            </div>
            <span className="outcome-drop">
              {drop > 0 ? `${drop} points lower · ${tierFor(after)}` : drop < 0 ? `${-drop} points higher` : 'No change'}
            </span>
            <dl className="money">
              <div><dt>Plan cost</dt><dd>{inrFull(sim.package_cost_inr)}</dd></div>
              <div><dt>Expected loss avoided</dt><dd>{inrFull(sim.replacement_cost_avoided_inr)}</dd></div>
              <div><dt>Return</dt><dd>{sim.roi_multiplier}</dd></div>
            </dl>
            <button className="btn btn-primary block" onClick={save} disabled={saving || drop <= 0}>
              {saving ? 'Saving…' : role.canApprove ? 'Save plan' : 'Propose plan'}
            </button>
            {sim.offline && <span className="outcome-note">Backend offline: showing an estimate.</span>}
          </div>
        </div>
      </section>
    </div>
  );
}

function Lever({ label, value, hint, children }) {
  return (
    <div className="lever">
      <div className="lever-top"><span>{label}</span><strong>{value}</strong></div>
      {children}
      <span className="lever-hint">{hint}</span>
    </div>
  );
}
