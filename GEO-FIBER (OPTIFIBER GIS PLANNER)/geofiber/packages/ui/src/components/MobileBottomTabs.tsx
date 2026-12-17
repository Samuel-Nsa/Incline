// ════════════════════════════════════════════════════════════════════════════
//  GEO-FIBER ui — Mobile Bottom Tab Navigation
//  Touch-first bottom navigation bar for mobile (< 768px)
// ═════════════════════════════════════════════════════════════════════════════
import { usePlanner } from '../store';

const TABS = [
  { id: 'map', label: 'Map', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg> },
  { id: 'detour', label: 'Detour', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg> },
  { id: 'log', label: 'Log', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" /></svg> },
  { id: 'ai', label: 'AI Tools', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8V4H8" /><rect x="8" y="14" width="16" height="6" rx="2" /><path d="M12 18h.01" /></svg> },
  { id: 'report', label: 'Report', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg> },
] as const;

export function MobileBottomTabs() {
  const { mobileTab, setMobileTab } = usePlanner();

  return (
    <nav className="mobile-bottom-tabs" role="navigation" aria-label="Mobile navigation">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`mob-tab${mobileTab === tab.id ? ' active' : ''}`}
          onClick={() => setMobileTab(tab.id)}
          aria-current={mobileTab === tab.id ? 'page' : undefined}
          aria-label={tab.label}
          type="button"
        >
          <span className="mob-tab-icon" aria-hidden="true">{tab.icon}</span>
          <span className="mob-tab-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}