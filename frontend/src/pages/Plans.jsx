import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Avatar, Stat } from '../components/ui';
import { RETENTION_PLAYBOOK } from '../data/playbook';
import { inrShort, shortDept } from '../lib';

export default function Plans({ data, openPeople }) {
  const { plans, kpis } = data;
  const [cat, setCat] = useState('All');
  const cats = useMemo(() => ['All', ...new Set(RETENTION_PLAYBOOK.map((p) => p.category))], []);
  const playbook = RETENTION_PLAYBOOK.filter((p) => cat === 'All' || p.category === cat);

  const avgDrop = plans.length
    ? (plans.reduce((s, p) => s + (p.riskBefore - p.riskAfter), 0) / plans.length).toFixed(0)
    : 0;
  const spend = plans.reduce((s, p) => s + (p.costInr || 0), 0);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Retention plans</h1>
          <p>Plans saved from employee profiles, and the approaches they draw on.</p>
        </div>
        <button className="btn btn-primary" onClick={() => openPeople({ tiers: ['Critical', 'High'] })}>
          Find someone to help <ArrowRight size={15} />
        </button>
      </header>

      <div className="stats">
        <Stat label="Plans saved" value={plans.length} />
        <Stat label="Average risk reduction" value={`${avgDrop} pts`} />
        <Stat label="Spend committed" value={inrShort(spend)} />
        <Stat label="Expected loss avoided" value={kpis?.protected_savings_formatted} note={`${kpis?.retention_roi_multiplier} return on spend`} />
      </div>

      <section className="panel">
        <header className="panel-head"><div><h2>Saved plans</h2></div></header>
        {plans.length === 0 ? (
          <p className="empty">No plans yet. Open someone in People and save a plan.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>Plan</th><th className="num">Risk</th><th className="num">Cost</th><th className="num">Return</th><th>Status</th></tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.id} className="clickable" onClick={() => openPeople({ id: p.empId })}>
                    <td>
                      <span className="person">
                        <Avatar name={p.name} size={30} />
                        <span><strong>{p.name}</strong><span className="muted">{p.role} · {shortDept(p.department)}</span></span>
                      </span>
                    </td>
                    <td className="wrap">{p.action}</td>
                    <td className="num nowrap"><span className="muted">{p.riskBefore}%</span> → <strong>{p.riskAfter}%</strong></td>
                    <td className="num nowrap">{inrShort(p.costInr)}</td>
                    <td className="num">{p.roiMultiplier}</td>
                    <td><span className={`status status-${(p.status || '').toLowerCase()}`}>{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <header className="panel-head">
          <div>
            <h2>Playbook</h2>
            <p>Standard approaches HR can draw on. Guidance written by the team, not model output.</p>
          </div>
          <div className="seg">
            {cats.map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        </header>
        <div className="playbook">
          {playbook.map((p) => (
            <article key={p.id} className="play">
              <span className="play-cat">{p.category}</span>
              <h3>{p.title}</h3>
              <p>{p.description}</p>
              <dl>
                <div><dt>For</dt><dd>{p.targetRisk}</dd></div>
                <div><dt>Cost</dt><dd>{p.avgCostPerEmployee}</dd></div>
                <div><dt>Time to start</dt><dd>{p.implementationTime}</dd></div>
              </dl>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
