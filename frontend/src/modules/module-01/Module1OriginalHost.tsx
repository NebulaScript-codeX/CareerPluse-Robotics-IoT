import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, BookOpen, ClipboardCheck, FlaskConical, Rocket } from 'lucide-react';
import { MODULE_01 } from './module01';
import { LessonView } from '../../platform/components/LessonView';
import { WorkbenchView } from '../../platform/components/WorkbenchView';
import { AssessmentView } from '../../platform/components/AssessmentView';
import type { AssessmentAttemptRecord, CourseLesson, PracticalActivity } from '../../platform/types/platform';

const API_BASE = 'http://localhost:5000';

type StudioTab = 'lessons' | 'labs' | 'assessment' | 'project';

interface Module1OriginalHostProps {
  initialTab?: StudioTab;
  onBack: () => void;
  onProgressChanged?: () => void;
}

function authHeaders() {
  const token = localStorage.getItem('cp_auth_token');
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function Module1OriginalHost({
  initialTab = 'lessons',
  onBack,
  onProgressChanged,
}: Module1OriginalHostProps) {
  const module = MODULE_01;
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [activeLesson, setActiveLesson] = useState<CourseLesson>(module.lessons[0]);
  const [activeLab, setActiveLab] = useState<PracticalActivity>(module.practicalActivities[0]);

  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [completedActivities, setCompletedActivities] = useState<Record<string, string[]>>({});
  const [completedLabs, setCompletedLabs] = useState<string[]>([]);
  const [projectDone, setProjectDone] = useState(false);
  const [attemptHistory, setAttemptHistory] = useState<AssessmentAttemptRecord[]>([]);

  // Load real MongoDB progress on mount
  const loadProgress = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/course/modules/1`, {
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
          if (match) doneLb.push(match.practicalId);
        }
      }
      setCompletedLabs(doneLb);

      setProjectDone(payload.data.miniProject?.status === 'completed');
    } catch {
      // Keep UI responsive on transient network errors
    }
  }, [module.lessons, module.practicalActivities]);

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
          body: JSON.stringify({ moduleId: 1, lessonNumber }),
        });
        const payload = await res.json();
        if (!res.ok || !payload?.success) {
          throw new Error(payload?.message || 'Unable to save lesson progress.');
        }
        setCompletedLessons((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
        toast.success(`Lesson ${lessonNumber} completed.`);
        onProgressChanged?.();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save lesson progress.');
      }
    },
    [module.lessons, onProgressChanged]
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
            moduleId: 1,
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
        } else if (payload.xpAwarded) {
          toast.success(`Lab ${labNumber} completed! +${payload.xpAwarded} XP awarded.`);
        } else {
          toast.success(`Lab ${labNumber} validated and saved.`);
        }
        onProgressChanged?.();
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to save lab completion.');
        return false;
      }
    },
    [module.practicalActivities, onProgressChanged]
  );

  const handleProjectComplete = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/course/projects/submit`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          moduleId: 1,
          submissionUrl: 'platform://module-01/mini-project',
          notes: 'Validated and submitted from Module 01 Mini Project Workbench.',
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Unable to submit mini project.');
      }
      setProjectDone(true);
      toast.success('Module 01 Mini Project saved to MongoDB.');
      onProgressChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit mini project.');
    }
  }, [onProgressChanged]);

  const bestAttempt = useMemo(() => {
    if (attemptHistory.length === 0) return undefined;
    return attemptHistory.reduce((best, cur) => (cur.percent > best.percent ? cur : best), attemptHistory[0]);
  }, [attemptHistory]);

  const totalUnits = module.lessons.length + module.practicalActivities.length + 1;
  const doneUnits = completedLessons.length + completedLabs.length + (projectDone ? 1 : 0);
  const overallPercent = Math.round((doneUnits / totalUnits) * 100);

  return (
    <div
      className="cp-platform-scope flex h-screen w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#f8f9fb]"
      style={{ color: '#0d0f12' }}
    >
      {/* Full-Screen Original ZIP Experience (No Outer Header / Tabs) */}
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
            <div className="flex shrink-0 items-center gap-2 border-b border-[#e4e6eb] bg-white px-4 py-2">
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
                moduleLabel="Module 01"
                title={activeLab.title}
                moduleId="module-01"
                lessonId={activeLab.lessonId}
                practical={activeLab}
                availableInventory={activeLab.availableInventory || module.inventory}
                initialComponents={activeLab.initialComponents || []}
                initialWires={activeLab.initialWires || []}
                requiresCode={Boolean(activeLab.requiresCode)}
                defaultCode={activeLab.defaultCode}
                alreadyCompleted={completedLabs.includes(activeLab.practicalId)}
                embedded
                onBack={() => setTab('lessons')}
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
              onBack={() => setTab('lessons')}
              onLaunchMiniProject={() => setTab('project')}
            />
          </div>
        )}

        {tab === 'project' && (
          <WorkbenchView
            key={module.miniProject.projectId}
            mode="project"
            moduleLabel="Module 01"
            title={module.miniProject.title}
            moduleId="module-01"
            miniProject={module.miniProject}
            projectId={module.miniProject.projectId}
            projectBrief={module.miniProject.objective}
            availableInventory={module.miniProject.availableInventory || module.inventory}
            initialComponents={module.miniProject.initialComponents || []}
            initialWires={module.miniProject.initialWires || []}
            requiresCode={Boolean(module.miniProject.requiresCode)}
            defaultCode={module.miniProject.defaultCode}
            alreadyCompleted={projectDone}
            embedded
            onBack={() => setTab('lessons')}
            onValidatedComplete={handleProjectComplete}
          />
        )}
      </div>
    </div>
  );
}
