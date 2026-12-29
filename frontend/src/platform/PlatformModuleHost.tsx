import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ALL_MODULES } from './data/allModules';
import { LessonView } from './components/LessonView';
import { WorkbenchView } from './components/WorkbenchView';
import { AssessmentView } from './components/AssessmentView';
import {
  CompletionCelebrationModal,
  type CelebrationPayload,
} from './components/CompletionCelebrationModal';
import type { AssessmentAttemptRecord, CourseLesson, ModuleId, PracticalActivity } from './types/platform';

const API_BASE = 'http://localhost:5000';

type StudioTab = 'lessons' | 'labs' | 'assessment' | 'project';

interface PlatformModuleHostProps {
  moduleNumber: number;
  initialTab?: StudioTab;
  initialLabNumber?: number;
  onBack: () => void;
  onOpenNextModule?: (nextModuleNumber: number) => void;
  onProgressChanged?: () => void;
}

function authHeaders() {
  const token = localStorage.getItem('cp_auth_token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function PlatformModuleHost({
  moduleNumber,
  initialTab = 'lessons',
  initialLabNumber,
  onBack,
  onOpenNextModule,
  onProgressChanged,
}: PlatformModuleHostProps) {
  const safeModuleNumber = Math.min(18, Math.max(1, Number(moduleNumber) || 1));
  const module = useMemo(() => ALL_MODULES[safeModuleNumber] || ALL_MODULES[1], [safeModuleNumber]);
  const moduleCode = `module-${String(safeModuleNumber).padStart(2, '0')}` as ModuleId;
  const moduleLabel = `Module ${String(safeModuleNumber).padStart(2, '0')}`;

  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [activeLesson, setActiveLesson] = useState<CourseLesson>(module.lessons[0]);
  const [activeLab, setActiveLab] = useState<PracticalActivity>(() => {
    const idx = initialLabNumber ? Math.max(0, Math.min(module.practicalActivities.length - 1, initialLabNumber - 1)) : 0;
    return module.practicalActivities[idx] || module.practicalActivities[0];
  });

  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [completedActivities, setCompletedActivities] = useState<Record<string, string[]>>({});
  const [completedLabs, setCompletedLabs] = useState<string[]>([]);
  const [projectDone, setProjectDone] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState<AssessmentAttemptRecord[]>([]);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);

  // Reset active lesson/lab when switching modules
  useEffect(() => {
    setActiveLesson(module.lessons[0]);
    const idx = initialLabNumber ? Math.max(0, Math.min(module.practicalActivities.length - 1, initialLabNumber - 1)) : 0;
    setActiveLab(module.practicalActivities[idx] || module.practicalActivities[0]);
    setTab(initialTab);
    setAttemptHistory([]);
  }, [module, initialTab, initialLabNumber]);

  // Load real MongoDB progress for the active module
  const loadProgress = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/course/modules/${safeModuleNumber}`, {
        headers: authHeaders(),
        cache: 'no-store',
      });
      const payload = await res.json();
      if (!payload?.success || !payload?.data) return;

      const doneL: string[] = [];
      for (const l of payload.data.lessons || []) {
        if (l.status === 'completed') {
          const match = module.lessons[l.lessonNumber - 1];
          if (match) doneL.push(match.lessonId);
        }
      }
      setCompletedLessons(doneL);

      const doneLb: string[] = [];
      for (const lb of payload.data.labs || []) {
        if (lb.passed) {
          const match = module.practicalActivities[lb.labNumber - 1];
          if (match && !doneLb.includes(match.practicalId)) doneLb.push(match.practicalId);
        }
      }
      for (const labNum of payload.data.completedLabNumbers || []) {
        const match = module.practicalActivities[labNum - 1];
        if (match && !doneLb.includes(match.practicalId)) doneLb.push(match.practicalId);
      }
      setCompletedLabs(doneLb);

      setProjectDone(payload.data.miniProject?.status === 'completed');
    } catch {
      // Keep UI responsive on transient network errors
    }
  }, [safeModuleNumber, module.lessons, module.practicalActivities]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  const handleCompleteLesson = useCallback(
    async (lessonId: string) => {
      const idx = module.lessons.findIndex((l) => l.lessonId === lessonId);
      const lessonNumber = idx >= 0 ? idx + 1 : 1;
      try {
        const res = await fetch(`${API_BASE}/api/course/lessons/complete`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ moduleId: safeModuleNumber, lessonNumber }),
        });
        const payload = await res.json();
        if (!res.ok || !payload?.success) {
          throw new Error(payload?.message || 'Unable to save lesson progress.');
        }
        setCompletedLessons((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
        const nextLesson = module.lessons[lessonNumber];
        setCelebration({
          kind: 'lesson',
          moduleLabel,
          moduleTitle: module.title,
          title: module.lessons[idx]?.title || `Lesson ${lessonNumber}`,
          xpAwarded: payload.alreadyCompleted ? 0 : Number(payload.xpAwarded ?? 25),
          hasNext: Boolean(nextLesson || module.practicalActivities.length > 0),
          nextLabel: nextLesson ? 'Next Lesson' : 'Go to Labs',
        });
        onProgressChanged?.();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save lesson progress.');
      }
    },
    [safeModuleNumber, module.lessons, onProgressChanged]
  );

  const handleLabComplete = useCallback(
    async (id: string): Promise<boolean> => {
      const idx = module.practicalActivities.findIndex((p) => p.practicalId === id);
      const labNumber = idx >= 0 ? idx + 1 : 1;
      try {
        const res = await fetch(`${API_BASE}/api/course/labs/attempt`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            moduleId: safeModuleNumber,
            labNumber,
            passed: true,
            inputs: { labId: id },
            result: { status: 'validated', validatedAt: new Date().toISOString() },
          }),
        });
        const payload = await res.json();
        if (!res.ok || !payload?.success) {
          throw new Error(payload?.message || 'Unable to save lab completion.');
        }
        setCompletedLabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
        if (payload.alreadyCompleted) {
          toast.success(`Lab ${labNumber} is already completed.`);
        } else {
          const nextLab = module.practicalActivities[labNumber];
          setCelebration({
            kind: 'lab',
            moduleLabel,
            moduleTitle: module.title,
            title: module.practicalActivities[idx]?.title || `Lab ${labNumber}`,
            xpAwarded: Number(payload.xpAwarded ?? 100),
            hasNext: true,
            nextLabel: nextLab ? 'Next Lab' : 'Go to Assessment',
          });
        }
        onProgressChanged?.();
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save lab completion.');
        return false;
      }
    },
    [safeModuleNumber, module.practicalActivities, onProgressChanged]
  );

  const handleProjectComplete = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/course/projects/submit`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          moduleId: safeModuleNumber,
          submissionUrl: `platform://${moduleCode}/mini-project`,
          notes: `Validated and submitted from ${moduleLabel} Mini Project Workbench.`,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Unable to submit mini project.');
      }
      setProjectDone(true);
      if (!payload.alreadyCompleted) {
        const hasNextModule = safeModuleNumber < 18;
        setCelebration({
          kind: 'project',
          moduleLabel,
          moduleTitle: module.title,
          title: module.miniProject.title,
          xpAwarded: Number(payload.xpAwarded ?? 180),
          hasNext: true,
          nextLabel: hasNextModule ? `Module ${String(safeModuleNumber + 1).padStart(2, '0')}` : 'Back to Modules',
        });
      } else {
        toast.success(`${moduleLabel} Mini Project is already submitted.`);
      }
      onProgressChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit mini project.');
    }
  }, [safeModuleNumber, moduleCode, moduleLabel, onProgressChanged]);

  const bestAttempt = useMemo(() => {
    if (attemptHistory.length === 0) return undefined;
    return attemptHistory.reduce((best, cur) => (cur.percent > best.percent ? cur : best), attemptHistory[0]);
  }, [attemptHistory]);

  return (
    <div
      className="cp-platform-scope flex h-screen w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#f8f9fb]"
      style={{ color: '#0d0f12' }}
    >
      <div className="relative h-full w-full min-h-0 min-w-0 flex-1 overflow-hidden">
        {tab === 'lessons' && (
          <div className="h-full w-full overflow-y-auto overflow-x-hidden">
            <LessonView
              module={module}
              lesson={activeLesson}
              associatedPractical={module.practicalActivities.find((p) => p.lessonId === activeLesson.lessonId)}
              completedLessons={completedLessons}
              completedActivities={completedActivities[activeLesson.lessonId] || []}
              onCompleteActivity={(activityId) =>
                setCompletedActivities((prev) => {
                  const list = prev[activeLesson.lessonId] || [];
                  if (list.includes(activityId)) return prev;
                  return { ...prev, [activeLesson.lessonId]: [...list, activityId] };
                })
              }
              onCompleteLesson={handleCompleteLesson}
              onInspectComponent={() => {}}
              onLaunchPractical={(practical) => {
                setActiveLab(practical);
                setTab('labs');
              }}
              onSelectLesson={(lesson) => setActiveLesson(lesson)}
              onBack={onBack}
            />
          </div>
        )}

        {tab === 'labs' && (
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[#e4e6eb] bg-white px-4 py-2">
              {module.practicalActivities.map((lab, idx) => (
                <button
                  key={lab.practicalId}
                  type="button"
                  onClick={() => setActiveLab(lab)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    activeLab.practicalId === lab.practicalId
                      ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                      : 'border-[#e4e6eb] bg-white text-[#0d0f12]'
                  }`}
                >
                  Lab {idx + 1}: {lab.title} {completedLabs.includes(lab.practicalId) ? '✓' : ''}
                </button>
              ))}
            </div>
            <div className="min-h-0 flex-1">
              <WorkbenchView
                key={activeLab.practicalId}
                mode="practical"
                moduleLabel={moduleLabel}
                title={activeLab.title}
                moduleId={moduleCode}
                lessonId={activeLab.lessonId}
                practical={activeLab}
                availableInventory={activeLab.availableInventory || module.inventory}
                initialComponents={activeLab.initialComponents || []}
                initialWires={activeLab.initialWires || []}
                requiresCode={Boolean(activeLab.requiresCode || activeLab.defaultCode)}
                defaultCode={activeLab.defaultCode}
                alreadyCompleted={completedLabs.includes(activeLab.practicalId)}
                embedded
                onBack={onBack}
                onValidatedComplete={handleLabComplete}
              />
            </div>
          </div>
        )}

        {tab === 'assessment' && (
          <div className="h-full w-full overflow-y-auto overflow-x-hidden">
            <AssessmentView
              module={module}
              attemptHistory={attemptHistory}
              bestAttempt={bestAttempt}
              onComplete={(record) => {
                setAttemptHistory((prev) => [...prev, record]);
                if (record.passed) {
                  toast.success(`Assessment passed with ${record.percent}%!`);
                }
              }}
              onReviewLesson={(lessonId) => {
                const found = module.lessons.find((l) => l.lessonId === lessonId);
                if (found) setActiveLesson(found);
                setTab('lessons');
              }}
              onBack={onBack}
              onLaunchMiniProject={() => setTab('project')}
            />
          </div>
        )}

        {tab === 'project' && (
          <WorkbenchView
            key={module.miniProject.projectId}
            mode="project"
            moduleLabel={moduleLabel}
            title={module.miniProject.title}
            moduleId={moduleCode}
            miniProject={module.miniProject}
            projectId={module.miniProject.projectId}
            projectBrief={module.miniProject.objective}
            availableInventory={module.miniProject.availableInventory || module.inventory}
            initialComponents={module.miniProject.initialComponents || []}
            initialWires={module.miniProject.initialWires || []}
            requiresCode={Boolean(module.miniProject.requiresCode || module.miniProject.defaultCode)}
            defaultCode={module.miniProject.defaultCode}
            alreadyCompleted={projectDone}
            embedded
            onBack={onBack}
            onValidatedComplete={handleProjectComplete}
          />
        )}
      </div>

      <CompletionCelebrationModal
        payload={celebration}
        onClose={() => setCelebration(null)}
        onBack={() => {
          setCelebration(null);
          onBack();
        }}
        onNext={() => {
          const current = celebration;
          setCelebration(null);
          if (!current) return;
          if (current.kind === 'lesson') {
            const idx = module.lessons.findIndex((l) => l.lessonId === activeLesson.lessonId);
            if (idx >= 0 && idx < module.lessons.length - 1) {
              setActiveLesson(module.lessons[idx + 1]);
            } else {
              setTab('labs');
            }
          } else if (current.kind === 'lab') {
            const idx = module.practicalActivities.findIndex((p) => p.practicalId === activeLab.practicalId);
            if (idx >= 0 && idx < module.practicalActivities.length - 1) {
              setActiveLab(module.practicalActivities[idx + 1]);
            } else {
              setTab('assessment');
            }
          } else if (safeModuleNumber < 18 && onOpenNextModule) {
            onOpenNextModule(safeModuleNumber + 1);
          } else {
            onBack();
          }
        }}
      />
    </div>
  );
}
