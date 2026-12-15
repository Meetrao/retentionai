import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  SUGGESTED_LEVERS, currentLevers, inrFull, inrShort, offlineSimulation, postJSON, tierFor,
} from '../lib';

// "Test a retention plan": levers on the left, the model's re-score on the right.
export default function RetentionPlan({ emp, role, actions, title = 'Test a retention plan' }) {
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

  return (
      <section className="card">
        <div className="card-head">
          <div>
            <h3>{title}</h3>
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
            <span className={`outcome-drop ${drop < 0 ? 'worse' : drop === 0 ? 'same' : ''}`}>
              {drop > 0 ? `${drop} ${drop === 1 ? 'point' : 'points'} lower · ${tierFor(after)}` : drop < 0 ? `${-drop} ${drop === -1 ? 'point' : 'points'} higher` : 'No change'}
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
