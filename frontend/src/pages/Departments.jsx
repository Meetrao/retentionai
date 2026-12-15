import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Avatar, RiskPill } from '../components/ui';
import { expectedLoss, inrShort, shortDept } from '../lib';

const avg = (list, f) => (list.length ? list.reduce((s, e) => s + f(e), 0) / list.length : 0);
const isHigh = (e) => e.riskTier === 'Critical' || e.riskTier === 'High';

// One card per department, computed from the scored employees so it stays in step with saved plans.
export default function Departments({ data, openPeople, openMatrix }) {
  const { employees } = data;
  const [q, setQ] = useState('');

  const depts = useMemo(() => {
    const by = {};
    employees.forEach((e) => { (by[e.department] ||= []).push(e); });
    return Object.entries(by).map(([name, list]) => {
      const drivers = {};
      list.forEach((e) => (e.primaryDrivers || []).forEach((d) => { drivers[d] = (drivers[d] || 0) + 1; }));
      const roles = {};
      list.forEach((e) => { (roles[e.role] ||= []).push(e); });
      return {
        name,
        list,
        headCount: list.length,
        avgRisk: avg(list, (e) => e.riskScore),
        high: list.filter(isHigh).length,
        avgPay: avg(list, (e) => e.salary),
        payRatio: avg(list, (e) => e.salaryMarketRatio),
        overtime: avg(list, (e) => e.overtimeHoursMonth),
        satisfaction: avg(list, (e) => e.satisfactionScore),
        cost: list.filter(isHigh).reduce((s, e) => s + expectedLoss(e), 0),
        drivers: Object.entries(drivers).sort((a, b) => b[1] - a[1]).slice(0, 3),
        roles: Object.entries(roles)
          .filter(([, r]) => r.length >= 3)
          .map(([role, r]) => ({ role, n: r.length, risk: avg(r, (e) => e.riskScore) }))
          .sort((a, b) => b.risk - a.risk)
          .slice(0, 3),
        top: [...list].sort((a, b) => b.riskScore - a.riskScore).slice(0, 3),
      };
    }).sort((a, b) => b.avgRisk - a.avgRisk);
  }, [employees]);

  const term = q.trim().toLowerCase();
  const shown = depts.filter((d) => !term
    || d.name.toLowerCase().includes(term)
    || d.roles.some((r) => r.role.toLowerCase().includes(term)));
  const maxRisk = Math.max(...depts.map((d) => d.avgRisk), 1);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Departments</h1>
          <p>Where risk concentrates, why, and who to talk to first in each team.</p>
        </div>
        <label className="search search-inline">
          <Search size={16} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search department or role" aria-label="Search departments" />
        </label>
      </header>

      <section className="panel">
        <header className="panel-head"><div><h2>Side by side</h2></div></header>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Department</th><th className="num">People</th><th className="num">Avg risk</th><th className="num">High risk</th>
                <th className="num hide-md">Avg pay</th><th className="num hide-md">Pay vs market</th><th className="num hide-md">Overtime</th><th className="num">At stake</th>
              </tr>
            </thead>
            <tbody>
              {depts.map((d) => (
                <tr key={d.name} className="clickable" onClick={() => openPeople({ dept: d.name })}>
                  <td><strong>{d.name}</strong></td>
                  <td className="num">{d.headCount}</td>
                  <td className="num">{d.avgRisk.toFixed(1)}%</td>
                  <td className="num">{d.high}</td>
                  <td className="num hide-md nowrap">{inrShort(d.avgPay)}</td>
                  <td className="num hide-md">{Math.round(d.payRatio * 100)}%</td>
                  <td className="num hide-md nowrap">{d.overtime.toFixed(0)} h</td>
                  <td className="num nowrap">{inrShort(d.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {shown.length === 0 && <p className="empty">No department or role matches “{q}”.</p>}

      <div className="dept-grid">
        {shown.map((d, i) => (
          <section className="panel dept" key={d.name}>
            <header className="dept-head">
              <div>
                <h2>{d.name}</h2>
                <p className="muted">{d.headCount} people · {d.high} at high risk</p>
              </div>
              {i === 0 && !term && <span className="quad-badge badge-bad">Highest risk</span>}
            </header>

            <div className="dept-risk">
              <span className="dept-risk-value">{d.avgRisk.toFixed(1)}%</span>
              <span className="muted">average predicted risk</span>
              <span className="bar-track"><span className={`bar-fill ${i === 0 && !term ? 'lead' : ''}`} style={{ width: `${(d.avgRisk / maxRisk) * 100}%` }} /></span>
            </div>

            <dl className="facts facts-3">
              <div><dt>Avg pay</dt><dd>{inrShort(d.avgPay)}</dd></div>
              <div><dt>Pay vs market</dt><dd>{Math.round(d.payRatio * 100)}%</dd></div>
              <div><dt>Overtime</dt><dd>{d.overtime.toFixed(0)} h / mo</dd></div>
              <div><dt>Satisfaction</dt><dd>{d.satisfaction.toFixed(1)} / 10</dd></div>
              <div><dt>At stake</dt><dd>{inrShort(d.cost)}</dd></div>
              <div><dt>High risk</dt><dd>{((d.high / d.headCount) * 100).toFixed(0)}%</dd></div>
            </dl>

            <div className="dept-block">
              <h3>Main reasons</h3>
              <ul className="dept-reasons">
                {d.drivers.map(([name, n]) => (
                  <li key={name}><span>{name}</span><span className="muted">{n}</span></li>
                ))}
              </ul>
            </div>

            {d.roles.length > 0 && (
              <div className="dept-block">
                <h3>Riskiest roles</h3>
                <ul className="dept-reasons">
                  {d.roles.map((r) => (
                    <li key={r.role}><span>{r.role} <span className="muted">· {r.n}</span></span><strong>{r.risk.toFixed(0)}%</strong></li>
                  ))}
                </ul>
              </div>
            )}

            <div className="dept-block">
              <h3>Talk to first</h3>
              <ul className="dept-people">
                {d.top.map((e) => (
                  <li key={e.id}>
                    <button className="person-row" onClick={() => openPeople({ id: e.id })}>
                      <Avatar name={e.name} size={30} />
                      <span className="person-main"><strong>{e.name}</strong><span>{e.role}</span></span>
                      <RiskPill tier={e.riskTier} score={e.riskScore} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="dept-actions">
              <button className="btn btn-secondary" onClick={() => openPeople({ dept: d.name })}>Everyone in {shortDept(d.name)} <ArrowRight size={15} /></button>
              {openMatrix && <button className="btn btn-ghost" onClick={() => openMatrix(d.name)}>Talent matrix</button>}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
