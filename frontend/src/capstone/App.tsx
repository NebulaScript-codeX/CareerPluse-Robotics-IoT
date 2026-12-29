import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AppView,
  CapstoneId,
  CapstoneProjectState,
  ReviewCriterionScore,
  StudioState,
  ToastMessage,
} from './types/studio';
import { storageService } from './services/storageService';
import { uid } from './utils/cn';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { ProfileView } from './components/ProfileView';
import { ReviewerWorkspace } from './components/ReviewerWorkspace';
import { CertificateModal } from './components/CertificateModal';
import { ToastContainer } from './components/ToastContainer';
import { CapstoneWorkspace } from './components/Workspace/CapstoneWorkspace';
import { STUDIO_EASE } from './components/MotionPrimitives';

export default function App() {
  const [state, setState] = useState<StudioState>(() => storageService.loadState());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [view, setView] = useState<AppView>('dashboard');
  const [saveStatus, setSaveStatus] = useState<'Saved' | 'Unsaved Changes'>('Saved');
  const [hasLoaded, setHasLoaded] = useState(false);
  const [certificateProjectId, setCertificateProjectId] = useState<CapstoneId | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Mark unsaved changes when state changes (no automatic save while typing/editing)
  useEffect(() => {
    if (!hasLoaded) {
      setHasLoaded(true);
      return;
    }
    setSaveStatus('Unsaved Changes');
  }, [state]);

  // Manual save ONLY on Ctrl+S (Windows/Linux) or Cmd+S (macOS)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        storageService.saveState(state);
        setSaveStatus('Saved');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state]);

  const notify = useCallback(
    (
      title: string,
      description?: string,
      type: ToastMessage['type'] = 'info'
    ) => {
      const id = uid('toast');
      setToasts((prev) => [...prev.slice(-3), { id, title, description, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const handleLogin = () => {
    setIsAuthenticated(true);
    storageService.saveSession(true);
    setView('dashboard');
    notify('Welcome to CareerPluse Studio', `Signed in as ${state.student.name} (Demo account).`, 'success');
  };

  const handleLogout = () => {
    setView('dashboard');
  };

  const handleOpenCapstone = (id: CapstoneId) => {
    setState((prev) => ({ ...prev, activeCapstoneId: id }));
    if (!isAuthenticated) {
      setIsAuthenticated(true);
      storageService.saveSession(true);
    }
    setView('workspace');
  };

  const handleUpdateProject = useCallback(
    (updater: (prev: CapstoneProjectState) => CapstoneProjectState) => {
      setState((prev) => {
        const cid = prev.activeCapstoneId;
        const current = prev.projects[cid];
        const next = updater(current);
        return {
          ...prev,
          projects: { ...prev.projects, [cid]: next },
        };
      });
    },
    []
  );

  const handleLogActivity = useCallback((action: string, detail: string) => {
    setState((prev) => ({
      ...prev,
      activities: [
        {
          id: uid('act'),
          capstoneId: prev.activeCapstoneId,
          action,
          detail,
          timestamp: Date.now(),
        },
        ...prev.activities.slice(0, 29),
      ],
    }));
  }, []);

  const handleRecordRun = useCallback(
    (outcome: 'Completed' | 'Fault Detected' | 'Stopped', durationSec: number, summary: string) => {
      setState((prev) => ({
        ...prev,
        simulationRuns: [
          {
            id: uid('run'),
            capstoneId: prev.activeCapstoneId,
            startedAt: Date.now(),
            durationSec,
            outcome,
            summary,
          },
          ...prev.simulationRuns.slice(0, 19),
        ],
      }));
    },
    []
  );

  const handleReviewDecision = useCallback(
    (
      capstoneId: CapstoneId,
      decision: 'Under Review' | 'Changes Requested' | 'Approved',
      feedback: string,
      rubric: ReviewCriterionScore[],
      sectionComment?: { section: string; message: string }
    ) => {
      const now = Date.now();
      setState((prev) => {
        const target = prev.projects[capstoneId];
        const nextRevisions = (target.revisions ?? []).map((rev, idx) =>
          idx === 0
            ? {
                ...rev,
                status: decision,
                reviewerFeedback: feedback || rev.reviewerFeedback,
                reviewedAt: now,
                reviewerName: 'Demo Faculty Reviewer',
                rubricScores: rubric,
              }
            : rev
        );
        const nextComments = sectionComment?.message.trim()
          ? [
              {
                id: uid('cmt'),
                section: sectionComment.section,
                message: sectionComment.message.trim(),
                author: 'Demo Faculty Reviewer',
                createdAt: now,
              },
              ...(target.reviewComments ?? []),
            ]
          : target.reviewComments ?? [];
        return {
          ...prev,
          projects: {
            ...prev.projects,
            [capstoneId]: {
              ...target,
              status: decision,
              lastUpdated: now,
              latestRubric: rubric,
              revisions: nextRevisions,
              reviewComments: nextComments,
            },
          },
          activities: [
            {
              id: uid('act'),
              capstoneId,
              action: `Reviewer: ${decision}`,
              detail: feedback.trim() || `Updated status to ${decision} (Demo Reviewer Role).`,
              timestamp: now,
            },
            ...prev.activities.slice(0, 29),
          ],
        };
      });
      notify(
        `Review Saved: ${decision}`,
        `Demo Faculty Reviewer updated ${capstoneId} capstone status.`,
        decision === 'Approved' ? 'success' : decision === 'Changes Requested' ? 'warning' : 'info'
      );
    },
    [notify]
  );

  const handleResetDemo = () => {
    const fresh = storageService.resetState();
    setState(fresh);
    notify('Demo Workspace Reset', 'All three capstone projects restored to initial state.', 'info');
  };

  const activeProject = state.projects[state.activeCapstoneId] || state.projects.warehouse;
  const certProject = certificateProjectId ? state.projects[certificateProjectId] : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF9F6] text-[#141413]">
        <AnimatePresence mode="wait">
          {view === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
            >
              <LandingPage
                isAuthenticated={isAuthenticated}
                onEnterStudio={() => setView(isAuthenticated ? 'dashboard' : 'auth')}
                onOpenAuth={() => setView('dashboard')}
                onSelectCapstone={handleOpenCapstone}
              />
            </motion.div>
          )}

          {view === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
            >
              <Dashboard
                state={state}
                onOpenCapstone={handleOpenCapstone}
                onOpenProfile={() => setView('profile')}
                onOpenLanding={() => setView('landing')}
                onOpenReviewer={() => setView('reviewer')}
                onLogout={handleLogout}
                onResetDemo={handleResetDemo}
                onOpenCertificate={(id) => setCertificateProjectId(id)}
              />
            </motion.div>
          )}

          {view === 'reviewer' && (
            <motion.div
              key="reviewer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
            >
              <ReviewerWorkspace
                state={state}
                onBack={() => setView('dashboard')}
                onOpenProjectWorkspace={handleOpenCapstone}
                onReviewDecision={handleReviewDecision}
              />
            </motion.div>
          )}

          {view === 'profile' && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
            >
              <ProfileView
                state={state}
                onBack={() => setView('dashboard')}
                onOpenCapstone={handleOpenCapstone}
                onOpenCertificate={(id) => setCertificateProjectId(id)}
              />
            </motion.div>
          )}

          {view === 'workspace' && (
            <motion.div
              key="workspace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
            >
              <CapstoneWorkspace
                project={activeProject}
                student={state.student}
                saveStatus={saveStatus}
                onBackDashboard={() => setView('dashboard')}
                onOpenProfile={() => setView('profile')}
                onOpenCertificate={() => setCertificateProjectId(activeProject.id)}
                onOpenReviewer={() => setView('reviewer')}
                onSwitchCapstone={(id) => setState((prev) => ({ ...prev, activeCapstoneId: id }))}
                onUpdateProject={handleUpdateProject}
                onLogActivity={handleLogActivity}
                onRecordRun={handleRecordRun}
                onNotify={notify}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {certProject && (
          <CertificateModal
            project={certProject}
            student={state.student}
            onClose={() => setCertificateProjectId(null)}
          />
        )}

        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </div>
    </MotionConfig>
  );
}
