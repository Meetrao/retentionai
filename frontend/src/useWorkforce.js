import { useCallback, useEffect, useState } from 'react';
// Offline fallback, generated from the real backend by backend/export_offline_snapshot.py
import OFFLINE from './data/offlineSnapshot.json';
import { getJSON, postJSON, tierFor } from './lib';

const mapMetrics = (m) => ({
  activeModel: m.active_model || 'Soft-Voting Ensemble',
  trainedRecords: m.trained_records,
  totalFeatures: m.total_features,
  accuracy: `${m.metrics.accuracy}%`,
  rocAuc: `${m.metrics.roc_auc}`,
  precision: `${m.metrics.precision}%`,
  recall: `${m.metrics.recall}%`,
  f1Score: `${m.metrics.f1_score}%`,
  topFeatures: m.top_features || OFFLINE.modelMetrics.topFeatures,
  confusionMatrix: {
    truePositive: m.metrics.confusion_matrix.true_positive,
    falsePositive: m.metrics.confusion_matrix.false_positive,
    trueNegative: m.metrics.confusion_matrix.true_negative,
    falseNegative: m.metrics.confusion_matrix.false_negative,
  },
});

const offlineMetrics = () => {
  const m = OFFLINE.modelMetrics;
  const [records, features] = (m.trainedOn.match(/[\d,]+/g) || []).map((s) => Number(s.replace(/,/g, '')));
  return { ...m, trainedRecords: records, totalFeatures: features };
};

// Everything the app reads from the backend, starting from the offline snapshot.
export default function useWorkforce() {
  const [employees, setEmployees] = useState(OFFLINE.employees);
  const [departments, setDepartments] = useState(OFFLINE.departments);
  const [kpis, setKpis] = useState(OFFLINE.kpis);
  const [metrics, setMetrics] = useState(offlineMetrics);
  const [matrix, setMatrix] = useState(null);
  const [plans, setPlans] = useState(OFFLINE.interventions);
  const [alerts, setAlerts] = useState([]);
  const [online, setOnline] = useState(false);

  // Retries with backoff: a cold serverless start or a backend that is still booting
  // should not leave the app stuck on the offline snapshot.
  useEffect(() => {
    let cancelled = false;
    const safe = (p) => getJSON(p).catch(() => null);
    const load = async (attempt) => {
      const [k, d, e, m, mx, a, i] = await Promise.all([
        safe('/api/kpis'), safe('/api/departments'), safe('/api/employees?limit=1470'),
        safe('/api/model/metrics'), safe('/api/matrix'), safe('/api/alerts'), safe('/api/interventions'),
      ]);
      if (cancelled) return;
      if (!k || !e?.data?.length) {
        if (attempt < 5) setTimeout(() => !cancelled && load(attempt + 1), 1500 * 2 ** attempt);
        return;
      }
      setKpis(k);
      setOnline(true);
      if (d?.length) setDepartments(d);
      setEmployees(e.data);
      if (m?.metrics) setMetrics(mapMetrics(m));
      if (mx) setMatrix(mx);
      if (a?.alerts) setAlerts(a.alerts);
      if (i?.interventions) setPlans(i.interventions);
    };
    load(0);
    return () => { cancelled = true; };
  }, []);

  const refreshKpis = useCallback(() => {
    getJSON('/api/kpis').then(setKpis).catch(() => {});
  }, []);

  // Save a retention plan. Falls back to a local record when the backend is down.
  const commitPlan = useCallback(async (emp, levers, sim, status) => {
    const body = {
      employee_id: emp.id,
      salary_delta_pct: levers.salary,
      overtime_hours: levers.overtime,
      remote_days: levers.remote,
      promotion_fast_track: levers.promotion,
      bonus_inr: levers.bonus,
      status,
    };
    let record;
    try {
      record = (await postJSON('/api/interventions/commit', body)).intervention;
      refreshKpis();
    } catch {
      record = {
        id: `INT-local-${Date.now().toString().slice(-5)}`,
        empId: emp.id, name: emp.name, department: emp.department, role: emp.role,
        action: `+${levers.salary}% pay, ${levers.overtime}h overtime cap, ${levers.remote} remote days`,
        costInr: sim.package_cost_inr, savingsInr: sim.replacement_cost_avoided_inr,
        riskBefore: emp.riskScore, riskAfter: sim.simulated_risk_score,
        date: 'Just now', status, roiMultiplier: sim.roi_multiplier,
      };
    }
    setPlans((prev) => [record, ...prev]);
    setEmployees((prev) => prev.map((e) => (e.id === emp.id
      ? { ...e, riskScore: record.riskAfter, riskTier: tierFor(record.riskAfter), status: 'Mitigation Active' }
      : e)));
    return record;
  }, [refreshKpis]);

  return { employees, departments, kpis, metrics, matrix, plans, alerts, setAlerts, online, commitPlan };
}
