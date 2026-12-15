import { useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Avatar, RiskPill, Stat } from '../components/ui';
import { QUADRANTS, expectedLoss, inrShort, perfBand, riskBand, shortDept } from '../lib';

const PAGE = 25;
const RISK_COLS = ['Low', 'Medium', 'High'];
const PERF_ROWS = [
  { key: 'High', label: 'High performers', short: 'High perf.' },
  { key: 'Medium', label: 'Solid contributors', short: 'Solid' },
  { key: 'Low', label: 'Disengaged', short: 'Low perf.' },
];
const keyOf = (q) => `${q.perf}|${q.risk}`;

// The full 9-box: performance (rows) against predicted risk (columns), with a cohort list.
export default function Matrix({ data, dept, setDept, openPeople }) {
  const { employees, departments } = data;
  const [selected, setSelected] = useState('High|High');
  const [shown, setShown] = useState(PAGE);
  const cohortRef = useRef(null);

  const pool = useMemo(
    () => (dept === 'All' ? employees : employees.filter((e) => e.department === dept)),
    [employees, dept],
  );

  const groups = useMemo(() => {
    const g = Object.fromEntries(QUADRANTS.map((q) => [keyOf(q), []]));
    pool.forEach((e) => g[`${perfBand(e)}|${riskBand(e)}`].push(e));
    Object.values(g).forEach((list) => list.sort((a, b) => b.riskScore - a.riskScore));
    return g;
  }, [pool]);

  const summary = (list) => ({
    count: list.length,
    pct: pool.length ? (list.length / pool.length) * 100 : 0,
    avgRisk: list.length ? list.reduce((s, e) => s + e.riskScore, 0) / list.length : 0,
    cost: list.reduce((s, e) => s + expectedLoss(e), 0),
  });

  const highRiskCost = PERF_ROWS.reduce((s, r) => s + summary(groups[`${r.key}|High`]).cost, 0);
  const highRiskCount = PERF_ROWS.reduce((s, r) => s + groups[`${r.key}|High`].length, 0);
  const stars = groups['High|High'].length;

  const quad = QUADRANTS.find((q) => keyOf(q) === selected);
  const cohort = groups[selected];
  const cohortStats = summary(cohort);

  // On narrow screens the list sits below the grid, so bring it into view.
  const pick = (k) => {
    setSelected(k);
    setShown(PAGE);
    if (window.innerWidth < 860) requestAnimationFrame(() => cohortRef.current?.scrollIntoView({ block: 'start' }));
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Talent matrix</h1>
          <p>Everyone placed by performance and predicted risk. Select a box to see who is in it and what to do.</p>
        </div>
        <select className="select" value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department">
          <option value="All">All departments</option>
          {departments.map((d) => <option key={d.department} value={d.department}>{d.department}</option>)}
        </select>
      </header>

      <div className="stats">
        <Stat label="People in view" value={pool.length.toLocaleString('en-IN')} note={dept === 'All' ? 'Whole company' : dept} />
        <Stat label="Top performers at high risk" value={stars} tone="critical" note="The most urgent group" />
        <Stat label="At high risk overall" value={highRiskCount} note={`${pool.length ? ((highRiskCount / pool.length) * 100).toFixed(1) : 0}% of people in view`} />
        <Stat label="Replacement cost at stake" value={inrShort(highRiskCost)} note="High-risk column, 1.5× salary × risk" />
      </div>

      <section className="panel">
        <div className="matrix" role="grid" aria-label="Talent matrix">
          <span className="matrix-axis matrix-axis-y">Performance</span>
          <span className="matrix-corner" />
          {RISK_COLS.map((c) => <span key={c} className="matrix-col">{c === 'Medium' ? <><span className="full">Medium</span><span className="short">Med</span></> : c} risk</span>)}
          {PERF_ROWS.map((r) => (
            <div className="matrix-row" role="row" key={r.key}>
              <span className="matrix-rowlabel"><span className="full">{r.label}</span><span className="short">{r.short}</span></span>
              {RISK_COLS.map((c) => {
                const q = QUADRANTS.find((x) => x.perf === r.key && x.risk === c);
                const k = keyOf(q);
                const s = summary(groups[k]);
                return (
                  <button
                    key={k}
                    role="gridcell"
                    className={`quad tone-bg-${q.tone} ${selected === k ? 'on' : ''}`}
                    onClick={() => pick(k)}
                    aria-pressed={selected === k}
                    aria-label={`${q.title}: ${s.count} people`}
                  >
                    <span className="quad-top">
                      <span className={`quad-badge badge-${q.tone}`}>{q.priority}</span>
                      <span className="quad-pct">{s.pct.toFixed(1)}%</span>
                    </span>
                    <strong className="quad-count">{s.count.toLocaleString('en-IN')}</strong>
                    <span className="quad-title">{q.title}</span>
                    <span className="quad-meta">Avg risk {s.avgRisk.toFixed(0)}% · {inrShort(s.cost)}</span>
                  </button>
                );
              })}
            </div>
          ))}
          <span className="matrix-axis matrix-axis-x">Predicted risk of leaving →</span>
        </div>
      </section>

      <section className="panel cohort" ref={cohortRef}>
        <header className="panel-head">
          <div>
            <span className={`quad-badge badge-${quad.tone}`}>{quad.priority}</span>
            <h2 className="cohort-title">{quad.title}</h2>
            <p>{quad.tagline}. {cohortStats.count} {cohortStats.count === 1 ? 'person' : 'people'}, average risk {cohortStats.avgRisk.toFixed(0)}%, {inrShort(cohortStats.cost)} at stake.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => openPeople({ perf: quad.perf, risk: quad.risk, dept })} disabled={!cohort.length}>
            Open in People <ArrowRight size={15} />
          </button>
        </header>
        <div className="strategy">
          <span>Recommended approach</span>
          <p>{quad.strategy}</p>
        </div>

        {cohort.length === 0 ? (
          <p className="empty">No one in this group{dept === 'All' ? '' : ` in ${dept}`}.</p>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Employee</th><th className="hide-md">Department</th><th className="hide-md">Main reason</th><th className="num hide-xs">At stake</th><th className="num">Risk</th></tr>
                </thead>
                <tbody>
                  {cohort.slice(0, shown).map((e) => (
                    <tr key={e.id} className="clickable" onClick={() => openPeople({ id: e.id })}>
                      <td>
                        <span className="person">
                          <Avatar name={e.name} size={30} />
                          <span><strong>{e.name}</strong><span className="muted">{e.role}</span></span>
                        </span>
                      </td>
                      <td className="hide-md">{shortDept(e.department)}</td>
                      <td className="muted hide-md">{e.primaryDrivers?.[0]}</td>
                      <td className="num nowrap hide-xs">{inrShort(expectedLoss(e))}</td>
                      <td className="num"><RiskPill tier={e.riskTier} score={e.riskScore} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {shown < cohort.length && (
              <button className="btn btn-ghost show-more" onClick={() => setShown((n) => n + PAGE)}>
                Show {Math.min(PAGE, cohort.length - shown)} more of {cohort.length}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
