import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import DashboardSidebar from './components/DashboardSidebar';
import ModulesCommandCenter from './components/ModulesCommandCenter';
import VirtualLabsPage from './components/VirtualLabsPage';
import StudentDashboardOverview from './components/StudentDashboardOverview';
import AchievementsVaultPage from '../vault/AchievementsVaultPage';
import LeaderboardVaultPage from '../vault/LeaderboardVaultPage';
import PracticalLabsHubPage from './pages/PracticalLabsHubPage';
import MiniProjectsHubPage from './pages/MiniProjectsHubPage';
import CapstoneApp from '../capstone/App';
import MasterProgressPage from './pages/MasterProgressPage';
import StudentProfilePage from './pages/StudentProfilePage';
import MyCertificationPage from './pages/MyCertificationPage';
import Module12Studio from '../modules/module-12/Module12Studio';
import { Module1OriginalHost } from '../modules/module-01/Module1OriginalHost';
import { PlatformModuleHost } from '../platform/PlatformModuleHost';
import { CourseMapViewport } from '../components/CourseMapViewport';
import { buildCurriculumResponse } from '../data/curriculumCatalog';
import './dashboard.css';

const API_BASE = 'http://localhost:5000';

const ROUTE_TITLES = {
  'virtual-labs': 'Practical Labs',
  'mini-projects': 'Mini Projects',
  capstones: 'Capstone Projects',
  achievements: 'Achievements & Ranks',
  leaderboard: 'Leaderboard',
  'my-progress': 'My Progress',
  profile: 'Student Profile',
  settings: 'Settings',
};

function getInitialRoute() {
  const seg = window.location.pathname.replace(/^\/dashboard\/?/, '').split('/')[0];
  return seg || 'dashboard';
}

export default function CourseDashboard({ student, onLogout }) {
  const [activeRoute, setActiveRoute] = useState(getInitialRoute);
  const [studioInitialTab, setStudioInitialTab] = useState('lessons');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePhaseIdx, setActivePhaseIdx] = useState(0);
  const [activeModuleIdx, setActiveModuleIdx] = useState(0);
  const [activeLabId, setActiveLabId] = useState(() => {
    const parts = window.location.pathname.split('/');
    return (parts[2] === 'simulation-studio' || parts[2] === 'virtual-labs') && parts[3] ? parts[3] : null;
  });

  const curriculum = useMemo(() => buildCurriculumResponse(), []);
  const [apiCurriculum, setApiCurriculum] = useState(null);
  const [apiCurriculumError, setApiCurriculumError] = useState('');
  const [currentModuleId, setCurrentModuleId] = useState(1);
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [moduleProgressMap, setModuleProgressMap] = useState({});
  const [moduleDetail, setModuleDetail] = useState(null);
  const [moduleDetailLoading, setModuleDetailLoading] = useState(false);
  const [moduleDetailError, setModuleDetailError] = useState('');
  const [activeLesson, setActiveLesson] = useState(null);
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);

  useEffect(() => {
    const bump = () => setSidebarRefreshKey((k) => k + 1);
    window.addEventListener('cp:progress-updated', bump);
    return () => window.removeEventListener('cp:progress-updated', bump);
  }, []);
  const moduleDetailRequestId = useRef(0);

  const phases = useMemo(
    () =>
      (apiCurriculum?.course?.phases || []).map((phase) => ({
        ...phase,
        modules: (apiCurriculum?.modules || [])
          .filter((mod) => mod.phaseId === phase.id)
          .sort((a, b) => a.moduleId - b.moduleId),
      })),
    [apiCurriculum]
  );
  const activePhase = phases[activePhaseIdx];
  const activeModule = activePhase?.modules[activeModuleIdx];
  const selectedDashboardModuleNumber = activeModule?.moduleId;

  useEffect(() => {
    if (!student?.id) return undefined;
    let cancelled = false;

    const loadCurriculum = async () => {
      setApiCurriculumError('');
      try {
        const token = localStorage.getItem('cp_auth_token');
        const res = await fetch(`${API_BASE}/api/course/curriculum`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`Curriculum request failed (${res.status})`);
        const payload = await res.json();
        if (!payload?.success || !payload?.data?.course || !Array.isArray(payload.data.modules)) {
          throw new Error('The curriculum response is incomplete.');
        }
        if (!cancelled) setApiCurriculum(payload.data);
      } catch (error) {
        if (!cancelled) {
          setApiCurriculumError(error instanceof Error ? error.message : 'Unable to load curriculum.');
        }
      }
    };

    loadCurriculum();
    return () => {
      cancelled = true;
    };
  }, [student?.id]);

  const refreshCourseMap = useCallback(async () => {
    const token = localStorage.getItem('cp_auth_token');
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/dashboard/course-map`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) return;
      const payload = await res.json();
      if (payload?.success && payload?.data) {
        setCurrentModuleId(payload.data.currentModuleId || 1);
        setModuleProgressMap(payload.data.moduleProgress || {});
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const refreshModuleDetail = useCallback(async (modId) => {
    const token = localStorage.getItem('cp_auth_token');
    if (!token) return;
    const requestId = moduleDetailRequestId.current + 1;
    moduleDetailRequestId.current = requestId;
    setModuleDetail(null);
    setModuleDetailError('');
    setModuleDetailLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/course/modules/${modId}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`Module request failed (${res.status})`);
      const payload = await res.json();
      if (payload?.success && payload?.data) {
        if (requestId === moduleDetailRequestId.current) setModuleDetail(payload.data);
      } else {
        throw new Error('The module response is incomplete.');
      }
    } catch (error) {
      if (requestId === moduleDetailRequestId.current) {
        setModuleDetailError(error instanceof Error ? error.message : 'Unable to load module details.');
      }
    } finally {
      if (requestId === moduleDetailRequestId.current) setModuleDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('cp_auth_token');
    if (!token) return;
    fetch(`${API_BASE}/api/course/enroll`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => { });
  }, [student?.id]);

  useEffect(() => {
    const timerId = window.setTimeout(() => refreshCourseMap(), 0);
    return () => window.clearTimeout(timerId);
  }, [student?.id, activeRoute, refreshCourseMap]);

  useEffect(() => {
    if ((activeRoute === 'dashboard' || activeRoute === 'modules') && selectedDashboardModuleNumber) {
      const timerId = window.setTimeout(
        () => refreshModuleDetail(selectedDashboardModuleNumber),
        0
      );
      return () => window.clearTimeout(timerId);
    }
    return undefined;
  }, [activeRoute, selectedDashboardModuleNumber, refreshModuleDetail]);

  const handleOpenLesson = (lesson) => {
    setActiveLesson(lesson);
  };

  const handleSelectPhase = (index) => {
    setActivePhaseIdx(index);
    setActiveModuleIdx(0);
    setActiveLesson(null);
  };

  const handleSelectModule = (index) => {
    setActiveModuleIdx(index);
    setActiveLesson(null);
  };

  const handleCompleteLesson = () => {
    toast('Coming Soon! This feature will be available in an upcoming update.');
  };

  const handleRunLab = () => {
    toast('Coming Soon! This feature will be available in an upcoming update.');
  };

  const handleSubmitMiniProject = () => {
    toast('Coming Soon! This feature will be available in an upcoming update.');
  };

  const mapModules = useMemo(() => {
    const phaseMap = new Map(curriculum.phases.map((p) => [p.id, p]));
    return curriculum.modules.map((mod) => {
      const saved = moduleProgressMap[mod.id] || {};
      const lessonsCompleted = saved.lessonsCompleted ?? 0;
      const labsCompleted = saved.labsCompleted ?? 0;
      const miniProjectStatus = saved.miniProjectStatus ?? 'not_started';
      const isCompleted =
        lessonsCompleted >= mod.lessonsTotal &&
        labsCompleted >= mod.labsTotal &&
        miniProjectStatus === 'completed';

      const status = isCompleted
        ? 'completed'
        : mod.id === currentModuleId
          ? 'current'
          : 'unlocked';

      const totalUnits = mod.lessonsTotal + mod.labsTotal + 1;
      const doneUnits =
        lessonsCompleted + labsCompleted + (miniProjectStatus === 'completed' ? 1 : 0);
      const completionPercent = Math.min(100, Math.round((doneUnits / totalUnits) * 100));

      return {
        ...mod,
        phase: phaseMap.get(mod.phaseId) ?? curriculum.phases[0],
        status,
        lessonsCompleted,
        labsCompleted,
        completedLessons: Array.from({ length: lessonsCompleted }, (_, i) => i + 1),
        completedLabs: Array.from({ length: labsCompleted }, (_, i) => i + 1),
        miniProjectStatus,
        completionPercent,
        isCurrent: mod.id === currentModuleId,
        updatedAt: saved.updatedAt ?? null,
      };
    });
  }, [curriculum, currentModuleId, moduleProgressMap]);

  const handleLaunchMission = (mod) => {
    const phaseIdx = Math.max(0, mod.phaseId - 1);
    const modIdx = Math.max(0, (mod.id - 1) % 6);
    setActivePhaseIdx(phaseIdx);
    setActiveModuleIdx(modIdx);
    setActiveLesson(null);
    setActiveRoute('dashboard');
    if (window.location.pathname !== '/dashboard') {
      window.history.pushState({}, '', '/dashboard');
    }
  };

  return (
    <div className={`cp-dash-shell ${collapsed ? 'is-collapsed' : ''}`}>
      <DashboardSidebar
        activeRoute={activeRoute}
        onNavigate={(route) => {
          setActiveRoute(route);
          if (route === 'dashboard' || route === 'modules') setActiveLesson(null);
          if (route === 'simulation-studio') setActiveLabId(null);
          const targetPath = route === 'dashboard' ? '/dashboard' : `/dashboard/${route}`;
          if (window.location.pathname !== targetPath) {
            window.history.pushState({}, '', targetPath);
          }
        }}
        onLogout={onLogout}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        refreshKey={sidebarRefreshKey}
      />

      <div className="cp-dash-main">
        <div className="cp-mobile-bar">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            style={styles.menuBtn}
            aria-label="Open navigation menu"
          >
            ☰ Menu
          </button>
          <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>CareerPluse</span>
        </div>

        {activeRoute === 'course-map' ? (
          <div style={{ height: 'calc(100vh - 0px)', width: '100%', position: 'relative' }}>
            <CourseMapViewport
              phases={curriculum.phases}
              modules={mapModules}
              currentModuleId={currentModuleId}
              selectedModuleId={selectedModuleId}
              focusRequestId={null}
              onSelectModule={setSelectedModuleId}
              onLaunchMission={handleLaunchMission}
            />
          </div>
        ) : activeRoute === 'simulation-studio' ? (
          <VirtualLabsPage
            activeLabId={activeLabId}
            onSelectLab={(labId) => {
              setActiveLabId(labId);
              const targetPath = labId
                ? `/dashboard/simulation-studio/${labId}`
                : '/dashboard/simulation-studio';
              if (window.location.pathname !== targetPath) {
                window.history.pushState({}, '', targetPath);
              }
            }}
          />
        ) : activeRoute === 'virtual-labs' ? (
          <PracticalLabsHubPage
            onOpenLab={(modId, labNum) => {
              const num = Number(modId) || 1;
              setStudioInitialTab('labs');
              const nextRoute = `module-studio-${num}`;
              setActiveRoute(nextRoute);
              const search = labNum ? `?lab=${Number(labNum)}` : '';
              if (window.location.pathname !== `/dashboard/${nextRoute}` || window.location.search !== search) {
                window.history.pushState({}, '', `/dashboard/${nextRoute}${search}`);
              }
            }}
          />
        ) : activeRoute === 'mini-projects' ? (
          <MiniProjectsHubPage
            onOpenProject={(modId) => {
              const num = Number(modId) || 1;
              setStudioInitialTab('project');
              const nextRoute = `module-studio-${num}`;
              setActiveRoute(nextRoute);
              if (window.location.pathname !== `/dashboard/${nextRoute}`) {
                window.history.pushState({}, '', `/dashboard/${nextRoute}`);
              }
            }}
          />
        ) : activeRoute === 'capstones' ? (
          <div className="cp-platform-scope h-screen w-full overflow-y-auto overflow-x-hidden bg-white">
            <CapstoneApp />
          </div>
        ) : activeRoute === 'my-progress' ? (
          <div className="cp-platform-scope h-screen w-full overflow-y-auto overflow-x-hidden bg-[#f7f7f5]">
            <MasterProgressPage
              onOpenModule={(modId) => {
                setStudioInitialTab('lessons');
                const nextRoute = `module-studio-${modId}`;
                setActiveRoute(nextRoute);
                if (window.location.pathname !== `/dashboard/${nextRoute}`) {
                  window.history.pushState({}, '', `/dashboard/${nextRoute}`);
                }
              }}
              onOpenVault={() => {
                setActiveRoute('achievements');
                if (window.location.pathname !== '/dashboard/achievements') {
                  window.history.pushState({}, '', '/dashboard/achievements');
                }
              }}
            />
          </div>
        ) : activeRoute === 'profile' ? (
          <div className="cp-platform-scope h-screen w-full overflow-y-auto overflow-x-hidden bg-[#f7f7f5]">
            <StudentProfilePage
              onOpenCertification={() => {
                setActiveRoute('certifications');
                if (window.location.pathname !== '/dashboard/certifications') {
                  window.history.pushState({}, '', '/dashboard/certifications');
                }
              }}
            />
          </div>
        ) : activeRoute === 'certifications' ? (
          <div className="cp-platform-scope h-screen w-full overflow-y-auto overflow-x-hidden bg-[#f7f7f5]">
            <MyCertificationPage />
          </div>
        ) : activeRoute === 'achievements' ? (
          <AchievementsVaultPage />
        ) : activeRoute === 'leaderboard' ? (
          <LeaderboardVaultPage />
        ) : activeRoute.startsWith('module-studio-') ? (
          <PlatformModuleHost
            moduleNumber={Number(activeRoute.replace('module-studio-', '')) || 1}
            initialTab={studioInitialTab}
            initialLabNumber={Number(new URLSearchParams(window.location.search).get('lab')) || undefined}
            onBack={() => {
              const modNum = Number(activeRoute.replace('module-studio-', '')) || 1;
              refreshCourseMap();
              refreshModuleDetail(modNum);
              window.dispatchEvent(new CustomEvent('cp:progress-updated'));
              setActiveRoute('modules');
              if (window.location.pathname !== '/dashboard/modules') {
                window.history.pushState({}, '', '/dashboard/modules');
              }
            }}
            onOpenNextModule={(nextMod) => {
              refreshCourseMap();
              refreshModuleDetail(nextMod);
              window.dispatchEvent(new CustomEvent('cp:progress-updated'));
              setStudioInitialTab('lessons');
              const nextRoute = `module-studio-${nextMod}`;
              setActiveRoute(nextRoute);
              if (window.location.pathname !== `/dashboard/${nextRoute}`) {
                window.history.pushState({}, '', `/dashboard/${nextRoute}`);
              }
            }}
            onProgressChanged={() => {
              const modNum = Number(activeRoute.replace('module-studio-', '')) || 1;
              refreshCourseMap();
              refreshModuleDetail(modNum);
              window.dispatchEvent(new CustomEvent('cp:progress-updated'));
            }}
          />
        ) : ROUTE_TITLES[activeRoute] ? (
          <main style={styles.main}>
            <h1 style={styles.heading}>{ROUTE_TITLES[activeRoute]}</h1>
          </main>
        ) : activeRoute === 'dashboard' ? (
          <StudentDashboardOverview
            student={student}
            onNavigate={(route) => {
              setActiveRoute(route);
              const nextPath = route === 'dashboard' ? '/dashboard' : `/dashboard/${route}`;
              if (window.location.pathname !== nextPath) {
                window.history.pushState({}, '', nextPath);
              }
            }}
          />
        ) : apiCurriculumError ? (
          <main className="cp-mod-load-error" role="alert">
            <h1>Modules unavailable</h1>
            <p>{apiCurriculumError}</p>
          </main>
        ) : !apiCurriculum || !activePhase || !activeModule ? (
          <main className="cp-mod-load-error" role="status">Loading curriculum…</main>
        ) : (
          <ModulesCommandCenter
            course={apiCurriculum.course}
            phases={phases}
            activePhaseIdx={activePhaseIdx}
            setActivePhaseIdx={handleSelectPhase}
            activeModuleIdx={activeModuleIdx}
            setActiveModuleIdx={handleSelectModule}
            activePhase={activePhase}
            activeModule={activeModule}
            moduleProgressMap={moduleProgressMap}
            moduleDetail={moduleDetail}
            moduleDetailLoading={moduleDetailLoading}
            moduleDetailError={moduleDetailError}
            activeLesson={activeLesson}
            onOpenLesson={handleOpenLesson}
            onCompleteLesson={handleCompleteLesson}
            onRunLab={handleRunLab}
            onSubmitMiniProject={handleSubmitMiniProject}
            onOpenStudio={(modId, targetTab) => {
              const num = Number(modId) || 1;
              if (num >= 1 && num <= 18) {
                setStudioInitialTab(targetTab || 'lessons');
                const nextRoute = `module-studio-${num}`;
                setActiveRoute(nextRoute);
                if (window.location.pathname !== `/dashboard/${nextRoute}`) {
                  window.history.pushState({}, '', `/dashboard/${nextRoute}`);
                }
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

const styles = {
  menuBtn: {
    padding: '7px 12px',
    borderRadius: '8px',
    border: '1px solid #d2d5dc',
    backgroundColor: '#ffffff',
    fontWeight: 600,
    cursor: 'pointer',
  },
  main: { maxWidth: '1200px', margin: '0 auto', padding: '28px 32px' },
  welcomeBar: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '24px',
  },
  kicker: {
    fontSize: '0.72rem',
    fontWeight: 700,
    letterSpacing: '0.12em',
    color: '#646873',
    margin: '0 0 6px',
  },
  heading: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: '1.65rem',
    fontWeight: 700,
    margin: 0,
  },
  statsRow: { display: 'flex', gap: '12px', flexWrap: 'wrap' },
  statBox: {
    backgroundColor: '#ffffff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e4e6eb',
    borderRadius: '12px',
    padding: '8px 14px',
    fontSize: '0.82rem',
  },
  phaseTabs: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' },
  phaseTab: {
    padding: '10px 16px',
    borderRadius: '12px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e4e6eb',
    backgroundColor: '#ffffff',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  phaseTabActive: {
    backgroundColor: '#0a0a0c',
    borderColor: '#0a0a0c',
    color: '#ffffff',
  },
  grid: { display: 'grid', gridTemplateColumns: '300px 1fr', gap: '24px', alignItems: 'start' },
  moduleList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  moduleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 14px',
    borderRadius: '12px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e4e6eb',
    backgroundColor: '#ffffff',
    textAlign: 'left',
    fontSize: '0.88rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  moduleBtnActive: { borderColor: '#0a0a0c', boxShadow: '0 8px 20px rgba(10,10,12,0.06)' },
  modNum: { fontSize: '0.75rem', color: '#9b7e1c', fontWeight: 700 },
  workspace: {
    backgroundColor: '#ffffff',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e4e6eb',
    borderRadius: '20px',
    padding: '28px',
  },
  modTitle: { fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.4rem', margin: '6px 0 8px' },
  modDesc: { fontSize: '0.92rem', color: '#52555e', margin: '0 0 22px' },
  cols: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' },
  subHead: { fontSize: '0.72rem', letterSpacing: '0.1em', color: '#646873', margin: '0 0 10px' },
  list: { margin: '0 0 16px', paddingLeft: '18px', fontSize: '0.88rem', lineHeight: 1.7 },
  listItem: { marginBottom: '4px' },
  projectBox: {
    backgroundColor: '#0a0a0c',
    color: '#ffffff',
    borderRadius: '14px',
    padding: '16px',
  },
};
