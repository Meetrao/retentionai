// Shared constants and helpers. No components here (see components/ui.jsx).

// Set VITE_API_BASE_URL at build time for a deployed API. Without it, dev uses the local
// backend and a production build runs on the bundled offline snapshot.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || (import.meta.env.DEV ? 'http://127.0.0.1:8000' : '');

// Same minimum allocation the backend uses for a package with no raise or bonus.
export const MIN_PACKAGE_COST_INR = 75000;

export const SECTIONS = {
  overview: 'Overview',
  people: 'People',
  matrix: 'Talent matrix',
  departments: 'Departments',
  simulator: 'Simulator',
  plans: 'Plans',
  model: 'Model',
};

export const ROLES = {
  'HR Executive': {
    label: 'HR Executive',
    title: 'HR Administrator',
    sections: ['overview', 'people', 'matrix', 'departments', 'simulator', 'plans'],
    home: 'overview',
    canExport: true,
    canApprove: true,
  },
  'Team Lead': {
    label: 'Team Lead',
    title: 'Engineering Team Lead',
    sections: ['people', 'matrix', 'simulator', 'plans'],
    home: 'people',
    canExport: false,
    canApprove: false,
  },
  'Data Analyst': {
    label: 'Data Analyst',
    title: 'ML Ops Specialist',
    sections: ['model', 'overview', 'people', 'matrix', 'departments', 'simulator'],
    home: 'model',
    canExport: false,
    canApprove: false,
  },
};

export const TIERS = ['Critical', 'High', 'Medium', 'Low'];

export const tierFor = (score) =>
  score >= 75 ? 'Critical' : score >= 60 ? 'High' : score >= 35 ? 'Medium' : 'Low';

export const shortDept = (d) => ({ 'Research & Development': 'R&D', 'Human Resources': 'HR' }[d] || d);

export const highestRisk = (list) =>
  list.reduce((top, e) => ((e.riskScore ?? 0) > (top?.riskScore ?? -1) ? e : top), null);

// Indian number formatting: ₹11.2 L, ₹3.4 Cr
export const inrShort = (n) => {
  if (n == null || Number.isNaN(n)) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `₹${(n / 1e5).toFixed(1)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
};

export const inrFull = (n) => `₹${Math.round(n ?? 0).toLocaleString('en-IN')}`;

export const monthsLabel = (m) => {
  if (m == null) return '—';
  if (m < 12) return `${m} mo`;
  const y = Math.floor(m / 12);
  return `${y} yr${y > 1 ? 's' : ''}`;
};

// Parse the hash route: #/people/EMP-12 -> { section: 'people', id: 'EMP-12' }
export const parseHash = () => {
  const [section = '', id = ''] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { section, id: decodeURIComponent(id) };
};

export const postJSON = async (path, body) => {
  if (!API_BASE_URL) throw new Error('No API configured');
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
};

export const getJSON = async (path) => {
  if (!API_BASE_URL) throw new Error('No API configured');
  const res = await fetch(`${API_BASE_URL}${path}`);
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res.json();
};

export const downloadCSV = (filename, headers, rows) => {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

// The "suggested package" the simulator starts from, and the "no change" state.
export const SUGGESTED_LEVERS = { salary: 12, overtime: 15, remote: 3, promotion: true, bonus: 150000 };
export const currentLevers = (emp) => ({
  salary: 0,
  overtime: emp?.overtimeHoursMonth ?? 20,
  remote: 0,
  promotion: false,
  bonus: 0,
});

// Offline estimate, used only when the backend is unreachable.
export const offlineSimulation = (emp, lv) => {
  const score = Math.max(6, Math.min(95, Math.round(
    emp.riskScore
    - lv.salary * 1.8
    - (emp.overtimeHoursMonth - lv.overtime) * 0.9
    - lv.remote * 4
    - (lv.promotion ? 14 : 0)
    - (lv.bonus / 50000) * 1.5
  )));
  const replacement = Math.round(emp.salary * 1.5);
  const raw = Math.round(emp.salary * (lv.salary / 100)) + lv.bonus;
  const cost = raw > 0 ? raw : MIN_PACKAGE_COST_INR;
  const avoided = Math.round(replacement * (Math.max(0, emp.riskScore - score) / 100));
  return {
    simulated_risk_score: score,
    simulated_risk_tier: tierFor(score),
    risk_reduced_points: emp.riskScore - score,
    full_replacement_cost_inr: replacement,
    replacement_cost_avoided_inr: avoided,
    package_cost_inr: cost,
    roi_multiplier: `${(avoided / cost).toFixed(1)}x`,
    offline: true,
  };
};

// Same grouping the backend's 9-box matrix uses (backend/main.py get_talent_matrix).
export const perfBand = (e) =>
  e.performanceRating >= 4 || (e.performanceRating >= 3 && e.satisfactionScore >= 7.5)
    ? 'High' : e.satisfactionScore >= 5 ? 'Medium' : 'Low';

export const riskBand = (e) =>
  e.riskTier === 'Critical' || e.riskTier === 'High' ? 'High' : e.riskTier === 'Medium' ? 'Medium' : 'Low';

// Expected replacement cost if someone leaves: 1.5x salary weighted by risk (backend formula).
export const expectedLoss = (e) => Math.round(e.salary * 1.5 * (e.riskScore / 100));

// The nine groups of the talent matrix (same copy as backend/main.py QUAD_CONFIG).
// Rows run high -> low performance, columns low -> high risk.
export const QUADRANTS = [
  { perf: 'High', risk: 'Low', title: 'Star anchors', tagline: 'High performing and engaged', priority: 'Benchmark', tone: 'good', strategy: 'Keep recognising them, offer leadership tracks and mentor roles.' },
  { perf: 'High', risk: 'Medium', title: 'High potentials under strain', tagline: 'Strong performers showing early burnout', priority: 'High priority', tone: 'warn', strategy: 'Rebalance workload, offer flexible remote days, align the promotion timeline.' },
  { perf: 'High', risk: 'High', title: 'Critical stars at risk', tagline: 'Top performers likely to leave soon', priority: 'Urgent', tone: 'bad', strategy: 'Calibrate pay now (about +12%), cap overtime, and set up a senior 1-on-1.' },
  { perf: 'Medium', risk: 'Low', title: 'Solid foundation', tagline: 'Dependable and loyal', priority: 'Healthy', tone: 'good', strategy: 'Competitive benefits, steady progression, a good team culture.' },
  { perf: 'Medium', risk: 'Medium', title: 'Core steady workforce', tagline: 'Reliable, with some risk', priority: 'Monitor', tone: 'neutral', strategy: 'Skill-building, quarterly recognition, clear promotion paths.' },
  { perf: 'Medium', risk: 'High', title: 'Solid contributors at risk', tagline: 'Consistent performers likely to leave', priority: 'Elevated', tone: 'warn', strategy: 'Career review 1-on-1, a market pay check, recognition incentives.' },
  { perf: 'Low', risk: 'Low', title: 'Stable, still developing', tagline: 'Loyal, need capability building', priority: 'Develop', tone: 'neutral', strategy: 'Structured upskilling, mentor pairing, milestone coaching.' },
  { perf: 'Low', risk: 'Medium', title: 'Disengaged', tagline: 'Need guidance and clearer goals', priority: 'Coach', tone: 'warn', strategy: 'Manager check-in on blockers, training, and clearer goals.' },
  { perf: 'Low', risk: 'High', title: 'Low engagement, likely to leave', tagline: 'Underperforming and disengaging', priority: 'Act now', tone: 'bad', strategy: 'Role realignment, an improvement plan, or a planned transition.' },
];
