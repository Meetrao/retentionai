import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Avatar, RiskPill } from '../components/ui';
import { perfBand, riskBand, shortDept } from '../lib';

const PERF_ROWS = [
  { key: 'High', label: 'High performers' },
  { key: 'Medium', label: 'Solid contributors' },
  { key: 'Low', label: 'Disengaged' },
];
const RISK_COLS = [
  { key: 'Low', label: 'Low risk' },
  { key: 'Medium', label: 'Medium risk' },
  { key: 'High', label: 'High risk' },
];

export default function Overview({ data, openPeople, openMatrix, openDepartments }) {
  const { employees, departments, kpis } = data;

  const depts = useMemo(() => [...departments].sort((a, b) => b.avgRisk - a.avgRisk), [departments]);
  const maxRisk = Math.max(...depts.map((d) => d.avgRisk), 1);
  const top = depts[0];

  const grid = useMemo(() => {
    const g = {};
    employees.forEach((e) => {
      const k = `${perfBand(e)}|${riskBand(e)}`;
      g[k] = (g[k] || 0) + 1;
    });
    return g;
  }, [employees]);
  const gridMax = Math.max(...Object.values(grid), 1);

  const watch = useMemo(() => employees
    .filter((e) => e.riskTier === 'Critical' || e.riskTier === 'High')
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 6), [employees]);

  const change = kpis?.attrition_rate_change_pts;
  const starsAtRisk = grid['High|High'] || 0;

  return (
    <div className="page">
      <section className="band">
        <div className="band-lede">
          <p className="band-eyebrow">{kpis?.total_workforce?.toLocaleString('en-IN')} employees scored by the model</p>
          <h1>
            {kpis?.high_risk_headcount} people are likely to leave.{' '}
            <span>{kpis?.cost_at_risk_formatted} is at stake if they do.</span>
          </h1>
        </div>
        <div className="band-stats">
          <div>
            <span className="band-value">{kpis?.predicted_attrition_rate}</span>
            <span className="band-label">Average predicted risk</span>
            {change != null && (
              <span className="band-note">
                {change === 0 ? 'No change from plans yet' : `${change > 0 ? '+' : '−'}${Math.abs(change).toFixed(2)} pts since plans were saved`}
              </span>
            )}
          </div>
          <div>
            <span className="band-value band-alert">{kpis?.high_risk_headcount}</span>
            <span className="band-label">At high or critical risk</span>
            <span className="band-note">Predicted risk of 60% or more</span>
          </div>
          <div>
            <span className="band-value">{kpis?.cost_at_risk_formatted}</span>
            <span className="band-label">Replacement cost at stake</span>
            <span className="band-note">1.5× salary, weighted by risk</span>
          </div>
          <div>
            <span className="band-value">{kpis?.retention_roi_multiplier}</span>
            <span className="band-label">Return on saved plans</span>
            <span className="band-note">{kpis?.protected_savings_formatted} protected by {kpis?.intervention_count} plans</span>
          </div>
        </div>
        <button className="band-cta" onClick={() => openPeople({ tiers: ['Critical', 'High'] })}>
          Review the {kpis?.high_risk_headcount} people <ArrowRight size={16} />
        </button>
      </section>

      <div className="grid grid-2">
        <section className="panel">
          <header className="panel-head">
            <div>
              <h2>Risk by department</h2>
              <p>{top ? `${top.department} has the highest average risk.` : 'Average predicted risk per department.'}</p>
            </div>
            {openDepartments && <button className="btn btn-ghost sm" onClick={openDepartments}>Departments <ArrowRight size={14} /></button>}
          </header>
          <div className="bars">
            {depts.map((d, i) => (
              <button key={d.department} className="bar-row" onClick={() => openPeople({ dept: d.department })}>
                <span className="bar-name">
                  <strong>{d.department}</strong>
                  <span>{d.highRiskCount} of {d.headCount} at high risk</span>
                </span>
                <span className="bar-track"><span className={`bar-fill ${i === 0 ? 'lead' : ''}`} style={{ width: `${(d.avgRisk / maxRisk) * 100}%` }} /></span>
                <span className="bar-value">{d.avgRisk}%</span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <header className="panel-head">
            <div>
              <h2>Performance against risk</h2>
              <p>{starsAtRisk} high performers are at high risk. Select a box to see who.</p>
            </div>
            {openMatrix && <button className="btn btn-ghost sm" onClick={() => openMatrix()}>Talent matrix <ArrowRight size={14} /></button>}
          </header>
          <div className="nine">
            <span className="nine-corner" />
            {RISK_COLS.map((c) => <span key={c.key} className="nine-col">{c.label}</span>)}
            {PERF_ROWS.map((r) => (
              <div className="nine-row" key={r.key}>
                <span className="nine-rowlabel">{r.label}</span>
                {RISK_COLS.map((c) => {
                  const n = grid[`${r.key}|${c.key}`] || 0;
                  const hot = r.key === 'High' && c.key === 'High';
                  return (
                    <button
                      key={c.key}
                      className={`nine-cell ${hot ? 'hot' : ''}`}
                      style={{ '--fill': `${Math.round((n / gridMax) * 100)}%` }}
                      onClick={() => openPeople({ perf: r.key, risk: c.key })}
                      aria-label={`${r.label}, ${c.label}: ${n} people`}
                    >
                      <strong>{n}</strong>
                      <span>{((n / Math.max(employees.length, 1)) * 100).toFixed(0)}%</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel">
        <header className="panel-head">
          <div>
            <h2>Needs attention</h2>
            <p>The highest predicted risks. Open someone to see why and test a retention plan.</p>
          </div>
          <button className="btn btn-ghost" onClick={() => openPeople({ tiers: ['Critical', 'High'] })}>
            View all <ArrowRight size={15} />
          </button>
        </header>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Employee</th><th>Department</th><th>Main reason</th><th className="num">Risk</th></tr>
            </thead>
            <tbody>
              {watch.map((e) => (
                <tr key={e.id} className="clickable" onClick={() => openPeople({ id: e.id })}>
                  <td>
                    <span className="person">
                      <Avatar name={e.name} size={30} />
                      <span><strong>{e.name}</strong><span className="muted">{e.role}</span></span>
                    </span>
                  </td>
                  <td>{shortDept(e.department)}</td>
                  <td className="muted">{e.primaryDrivers?.[0]}</td>
                  <td className="num"><RiskPill tier={e.riskTier} score={e.riskScore} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
