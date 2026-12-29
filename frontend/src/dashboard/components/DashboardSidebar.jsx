import { useEffect, useState } from 'react';
import careerPluseLogo from '../../landing/assets/careerpluse-logo.jpg';

const API_BASE = 'http://localhost:5000';

const ICONS = {
  dashboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </svg>
  ),
  path: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <circle cx="6" cy="19" r="3" />
      <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
      <circle cx="18" cy="5" r="3" />
    </svg>
  ),
  map: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
    </svg>
  ),
  modules: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  ),
  labs: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
    </svg>
  ),
  studio: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5" />
      <path d="M2 12l10 5 10-5" />
    </svg>
  ),
  mini: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9 9h6v6H9z" />
    </svg>
  ),
  capstone: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M12 2l3 6 6 .9-4.5 4.4 1 6.2L12 16.5 6.5 19.5l1-6.2L3 8.9 9 8z" />
    </svg>
  ),
  achievements: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  leaderboard: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M18 20V10M12 20V4M6 20v-6" />
    </svg>
  ),
  progress: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  profile: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  settings: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  logout: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

export default function DashboardSidebar({
  activeRoute,
  onNavigate,
  onLogout,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  refreshKey = 0,
}) {
  const [sidebarData, setSidebarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('cp_auth_token');
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`${API_BASE}/api/dashboard/sidebar`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed to load sidebar'))))
      .then((payload) => {
        if (!cancelled && payload?.success) {
          setSidebarData(payload.data);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Sidebar error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const counts = sidebarData?.counts || {};
  const student = sidebarData?.student;
  const progression = sidebarData?.progressSummary;

  const sections = [
    {
      label: 'WORKSPACE',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: ICONS.dashboard },
        { id: 'course-map', label: 'Course Map', icon: ICONS.map },
      ],
    },
    {
      label: 'CURRICULUM',
      items: [
        { id: 'modules', label: 'Modules', count: loading ? '...' : error ? '!' : `${counts.modules?.completed ?? 0}/${counts.modules?.total ?? 18}`, icon: ICONS.modules },
        { id: 'virtual-labs', label: 'Practical Labs', count: loading ? '...' : error ? '!' : `${counts.labs?.completed ?? 0}/${counts.labs?.total ?? 54}`, icon: ICONS.labs },
      ],
    },
    {
      label: 'PROJECTS',
      items: [
        { id: 'mini-projects', label: 'Mini Projects', count: loading ? '...' : error ? '!' : `${counts.miniProjects?.completed ?? 0}/${counts.miniProjects?.total ?? 18}`, icon: ICONS.mini },
        { id: 'capstones', label: 'Capstone Projects', count: loading ? '...' : error ? '!' : `${counts.capstones?.completed ?? 0}/${counts.capstones?.total ?? 3}`, icon: ICONS.capstone },
      ],
    },
    {
      label: 'ENGINEERING TOOLS',
      items: [
        { id: 'simulation-studio', label: 'Simulation Studio', count: `${counts.simulationStudio?.total ?? 8}`, icon: ICONS.studio },
      ],
    },
    {
      label: 'PROGRESSION',
      items: [
        { id: 'achievements', label: 'Achievements & Ranks', icon: ICONS.achievements },
        { id: 'leaderboard', label: 'Leaderboard', icon: ICONS.leaderboard },
        { id: 'my-progress', label: 'My Progress', icon: ICONS.progress },
      ],
    },
    {
      label: 'PROFILE',
      items: [
        { id: 'profile', label: 'Student Profile', icon: ICONS.profile },
        { id: 'logout', label: 'Logout', icon: ICONS.logout, danger: true },
      ],
    },
  ];

  const initials = student?.name
    ? student.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'CP';

  return (
    <>
      <div
        className={`cp-drawer-backdrop ${mobileOpen ? 'is-open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside
        className={`cp-sidebar ${collapsed ? 'is-collapsed' : ''} ${
          mobileOpen ? 'is-mobile-open' : ''
        }`}
        aria-label="Student Dashboard Navigation"
      >
        <div className="cp-sidebar-top">
          <div className="cp-sidebar-brand">
            <img src={careerPluseLogo} alt="CareerPluse" className="cp-sidebar-logo" />
            {!collapsed && (
              <span className="cp-sidebar-wordmark">
                <span style={{ color: '#ffffff' }}>Career</span>
                <span style={{ color: '#94a3b8' }}>Pluse</span>
              </span>
            )}
          </div>
          <button
            type="button"
            className="cp-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="cp-sidebar-nav">
          {sections.map((section) => (
            <div key={section.label}>
              <div className="cp-nav-group-label">
                {collapsed ? section.label.slice(0, 3) : section.label}
              </div>
              <div className="cp-nav-group-items">
                {section.items.map((item) => {
                  const isActive = activeRoute === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={collapsed ? item.label : undefined}
                      className={`cp-side-item ${isActive ? 'is-active' : ''} ${
                        item.danger ? 'is-danger' : ''
                      }`}
                      onClick={() => {
                        if (item.id === 'logout') {
                          onLogout();
                        } else {
                          onNavigate(item.id);
                          onCloseMobile();
                        }
                      }}
                    >
                      <span className="cp-side-icon">{item.icon}</span>
                      {!collapsed && (
                        <>
                          <span className="cp-side-label">{item.label}</span>
                          {item.count !== undefined && (
                            <span className="cp-side-count">{item.count}</span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="cp-sidebar-profile">
          <div className="cp-profile-avatar">{initials}</div>
          {!collapsed && (
            <div className="cp-profile-meta">
              {loading ? (
                <div className="cp-skeleton" />
              ) : (
                <>
                  <span className="cp-profile-name">{student?.name || 'Student'}</span>
                  <span className="cp-profile-sub">
                    {progression?.rank || student?.email || ''}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
