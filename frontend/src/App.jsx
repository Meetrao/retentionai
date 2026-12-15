import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Moon, Sparkles, Sun, ChevronDown, Check, Menu } from 'lucide-react';
import useWorkforce from './useWorkforce';
import { ROLES, SECTIONS, parseHash } from './lib';
import Overview from './pages/Overview';
import People from './pages/People';
import Plans from './pages/Plans';
import Model from './pages/Model';
import Matrix from './pages/Matrix';
import Departments from './pages/Departments';
import Simulator from './pages/Simulator';
import { Alerts, Copilot, Schedule, TalkingPoints } from './components/Overlays';
import { Logo } from './components/ui';
import './App.css';

const NO_FILTERS = { q: '', dept: 'All', tiers: [], perf: null, risk: null, sort: 'risk' };

const initialRole = () => (ROLES[localStorage.getItem('retentionai_active_role')] ? localStorage.getItem('retentionai_active_role') : 'HR Executive');
// Smooth scrolling unless the user asked the OS for reduced motion.
const scrollBehavior = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

const initialDark = () => localStorage.getItem('retentionai_theme') === 'dark';

export default function App() {
  const data = useWorkforce();
  const [roleKey, setRoleKey] = useState(initialRole);
  const role = ROLES[roleKey];
  const [route, setRoute] = useState(parseHash);
  const [dark, setDark] = useState(initialDark);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [toastMsg, setToastMsg] = useState(null);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPending, setCopilotPending] = useState(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [guideFor, setGuideFor] = useState(null);
  const [scheduleFor, setScheduleFor] = useState(null);

  const section = role.sections.includes(route.section) ? route.section : role.home;
  const selectedId = section === 'people' ? route.id || null : null;

  const go = useCallback((sec, id = '', { scroll = true } = {}) => {
    const hash = `#/${sec}${id ? `/${encodeURIComponent(id)}` : ''}`;
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    setRoute({ section: sec, id });
    setNavOpen(false);
    if (scroll) window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }, []);

  useEffect(() => {
    const onPop = () => setRoute(parseHash());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('hashchange', onPop); };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('retentionai_theme', dark ? 'dark' : 'light');
  }, [dark]);

  const toastTimer = useRef(null);
  const toast = useCallback((msg) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3500);
  }, []);

  // Jump to People with a filter or a person selected.
  const openMatrix = useCallback((dept) => go('matrix', dept && dept !== 'All' ? dept : ''), [go]);

  const openPeople = useCallback(({ id, dept, tiers, perf, risk } = {}) => {
    if (!id) setFilters({ ...NO_FILTERS, dept: dept || 'All', tiers: tiers || [], perf: perf || null, risk: risk || null });
    go('people', id || '');
  }, [go]);

  const switchRole = (key) => {
    setRoleKey(key);
    localStorage.setItem('retentionai_active_role', key);
    setRoleOpen(false);
    if (!ROLES[key].sections.includes(section)) go(ROLES[key].home);
    toast(`Viewing as ${ROLES[key].label}`);
  };

  const actions = {
    toast,
    commitPlan: data.commitPlan,
    talkingPoints: setGuideFor,
    schedule: setScheduleFor,
    askCopilot: (emp) => {
      setCopilotPending({ text: `Draft a retention plan for ${emp.name} (${emp.id})`, empId: emp.id });
      setCopilotOpen(true);
    },
  };

  const unread = data.alerts.filter((a) => !a.read).length;
  const highRisk = data.employees.filter((e) => e.riskTier === 'Critical' || e.riskTier === 'High').length;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand" onClick={() => go(role.home)} aria-label="RetentionAI home">
            <Logo size={26} />
            RetentionAI
          </button>
          <div className="anchor nav-menu">
            <button className="nav-toggle" onClick={() => setNavOpen((o) => !o)} aria-haspopup="menu" aria-expanded={navOpen} aria-label="Sections menu">
              <Menu size={17} />
              <span>{SECTIONS[section]}</span>
              <ChevronDown size={14} />
            </button>
            {navOpen && (
              <div className="menu nav-dropdown" role="menu">
                {role.sections.map((s) => (
                  <button key={s} role="menuitem" className={`menu-item ${section === s ? 'on' : ''}`} onClick={() => go(s)} aria-current={section === s ? 'page' : undefined}>
                    <span><strong>{SECTIONS[s]}</strong></span>
                    {s === 'people' ? <span className="tab-count">{highRisk}</span> : section === s && <Check size={15} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <nav className="tabs" aria-label="Sections">
            {role.sections.map((s) => (
              <button key={s} className={`tab ${section === s ? 'on' : ''}`} onClick={() => go(s)} aria-current={section === s ? 'page' : undefined}>
                {SECTIONS[s]}
                {s === 'people' && <span className="tab-count">{highRisk}</span>}
              </button>
            ))}
          </nav>
          <div className="topbar-actions">
            <button className="btn btn-soft" onClick={() => setCopilotOpen((o) => !o)}><Sparkles size={15} /><span className="hide-sm">Copilot</span></button>
            <div className="anchor">
              <button className="icon-btn" onClick={() => setAlertsOpen((o) => !o)} aria-label={`Alerts, ${unread} unread`}>
                <Bell size={18} />
                {unread > 0 && <span className="badge">{unread}</span>}
              </button>
              {alertsOpen && <Alerts alerts={data.alerts} setAlerts={data.setAlerts} onClose={() => setAlertsOpen(false)} openPerson={(id) => openPeople({ id })} />}
            </div>
            <button className="icon-btn" onClick={() => setDark((d) => !d)} aria-label={dark ? 'Use light theme' : 'Use dark theme'}>
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="anchor">
              <button className="role-btn" onClick={() => setRoleOpen((o) => !o)} aria-haspopup="menu" aria-expanded={roleOpen}>
                <span className="role-initial">{role.label[0]}</span>
                <span className="hide-sm">{role.label}</span>
                <ChevronDown size={14} />
              </button>
              {roleOpen && (
                <div className="menu role-menu" role="menu">
                  <p className="menu-note">View the app as</p>
                  {Object.entries(ROLES).map(([k, r]) => (
                    <button key={k} role="menuitemradio" aria-checked={k === roleKey} className="menu-item" onClick={() => switchRole(k)}>
                      <span><strong>{r.label}</strong><span className="muted">{r.sections.map((s) => SECTIONS[s]).join(', ')}</span></span>
                      {k === roleKey && <Check size={15} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {!data.online && <div className="offline-bar">Backend offline: showing a saved snapshot of the model's scores.</div>}

      <main className={`main main-${section}`}>
        {section === 'overview' && <Overview data={data} openPeople={openPeople} openMatrix={role.sections.includes('matrix') ? openMatrix : null} openDepartments={role.sections.includes('departments') ? () => go('departments') : null} />}
        {section === 'matrix' && (
          <Matrix data={data} dept={data.departments.some((d) => d.department === route.id) ? route.id : 'All'} setDept={(d) => go('matrix', d === 'All' ? '' : d, { scroll: false })} openPeople={openPeople} />
        )}
        {section === 'departments' && <Departments data={data} openPeople={openPeople} openMatrix={role.sections.includes('matrix') ? openMatrix : null} />}
        {section === 'simulator' && (
          <Simulator data={data} empId={route.id} setEmp={(id) => go('simulator', id, { scroll: false })} role={role} actions={actions} openPeople={openPeople} />
        )}
        {section === 'people' && (
          <People
            data={data} filters={filters} setFilters={setFilters} role={role} actions={actions}
            selectedId={selectedId} select={(id) => go('people', id || '')}
          />
        )}
        {section === 'plans' && <Plans data={data} openPeople={openPeople} />}
        {section === 'model' && <Model data={data} />}
      </main>

      <Copilot
        open={copilotOpen} onClose={() => setCopilotOpen(false)} role={roleKey}
        pending={copilotPending} clearPending={() => setCopilotPending(null)}
        openPerson={(id) => { setCopilotOpen(false); openPeople({ id }); }}
      />
      {copilotOpen && <div className="scrim" onClick={() => setCopilotOpen(false)} />}
      {guideFor && <TalkingPoints emp={guideFor} onClose={() => setGuideFor(null)} />}
      {scheduleFor && <Schedule emp={scheduleFor} onClose={() => setScheduleFor(null)} toast={toast} />}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </div>
  );
}
