import type {
  AssessmentAttemptRecord,
  ComponentTypeId,
  CourseModule,
  LabCompletionStatus,
  LabProgressRecord,
  SavedWorkbenchState,
  StudentProgress,
  Achievement,
} from '../types/platform';

const STORAGE_KEY = 'careerpluse_progress_v2';

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_light', title: 'First Light', description: 'Complete your first validated LED circuit.', xpBonus: 75 },
  { id: 'component_scout', title: 'Component Scout', description: 'Inspect 6 distinct 3D electronic components.', xpBonus: 60 },
  { id: 'circuit_diagnostician', title: 'Circuit Diagnostician', description: 'Locate and repair an open-circuit fault.', xpBonus: 90 },
  { id: 'm1_certified', title: 'Electronics Foundation', description: 'Pass the Module 01 practical assessment.', xpBonus: 150 },
  { id: 'smart_led_engineer', title: 'Smart LED Engineer', description: 'Validate the Module 01 Mini Project.', xpBonus: 200 },
  { id: 'embedded_pilot', title: 'Embedded Pilot', description: 'Run live C++ GPIO code on Arduino or ESP32.', xpBonus: 100 },
  { id: 'pwm_architect', title: 'PWM Architect', description: 'Complete the PWM brightness control lab.', xpBonus: 100 },
  { id: 'm2_certified', title: 'Microcontroller Engineer', description: 'Pass the Module 02 practical assessment.', xpBonus: 180 },
];

export const DEFAULT_PROGRESS: StudentProgress = {
  xp: 0,
  level: 1,
  completedLessons: [],
  readLessons: [],
  completedActivities: {},
  passedKnowledgeChecks: {},
  completedPracticals: [],
  labProgress: {},
  assessments: {},
  assessmentAttemptHistory: {},
  completedProjects: [],
  unlockedAchievements: [],
  inspectedComponents: [],
  savedWorkbenches: {},
};

export function calcLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / 250) + 1);
}

export function loadProgress(): StudentProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // One-time gentle migration from v1 key if present
      const legacy = window.localStorage.getItem('careerpluse_progress_v1');
      if (!legacy) return { ...DEFAULT_PROGRESS };
      const parsedLegacy = JSON.parse(legacy) as Partial<StudentProgress>;
      const migratedHistory: Record<string, AssessmentAttemptRecord[]> = {};
      if (parsedLegacy.assessments) {
        for (const [aid, rec] of Object.entries(parsedLegacy.assessments)) {
          migratedHistory[aid] = [rec];
        }
      }
      return {
        ...DEFAULT_PROGRESS,
        ...parsedLegacy,
        readLessons: parsedLegacy.completedLessons ?? [],
        assessmentAttemptHistory: migratedHistory,
        savedWorkbenches: {},
        xp: parsedLegacy.xp ?? 0,
        level: calcLevel(parsedLegacy.xp ?? 0),
      };
    }
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      readLessons: parsed.readLessons ?? [],
      completedActivities: parsed.completedActivities ?? {},
      labProgress: parsed.labProgress ?? {},
      assessmentAttemptHistory: parsed.assessmentAttemptHistory ?? {},
      savedWorkbenches: parsed.savedWorkbenches ?? {},
      xp: parsed.xp ?? 0,
      level: calcLevel(parsed.xp ?? 0),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: StudentProgress): StudentProgress {
  const normalized: StudentProgress = { ...progress, level: calcLevel(progress.xp) };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota issues silently
    }
  }
  return normalized;
}

/* ---------- Global Development-Phase Unlock Policy ---------- */
// All modules, lessons, labs, assessments, and mini projects are accessible.
// Completion tracking, validation, scoring, attempt limits, and XP remain strictly enforced.
export const GLOBAL_UNLOCK_ALL = true;

export function isAssessmentUnlocked(_progress: StudentProgress, _mod: CourseModule): boolean {
  return GLOBAL_UNLOCK_ALL;
}

export function getAssessmentAttempts(progress: StudentProgress, assessmentId: string): AssessmentAttemptRecord[] {
  return progress.assessmentAttemptHistory[assessmentId] ?? [];
}

export function getRemainingAssessmentAttempts(
  progress: StudentProgress,
  assessmentId: string,
  maxAttempts = 2
): number {
  const best = progress.assessments[assessmentId];
  if (best?.passed) return 0;
  return Math.max(0, maxAttempts - getAssessmentAttempts(progress, assessmentId).length);
}

export function isMiniProjectUnlocked(_progress: StudentProgress, _mod: CourseModule): boolean {
  return GLOBAL_UNLOCK_ALL;
}

export function isModuleComplete(progress: StudentProgress, mod: CourseModule): boolean {
  const allLessons = mod.lessons.every((l) => progress.completedLessons.includes(l.lessonId));
  const allLabs = mod.practicalActivities.every((p) => progress.completedPracticals.includes(p.practicalId));
  const assessmentPassed = Boolean(progress.assessments[mod.assessment.assessmentId]?.passed);
  const projectDone = progress.completedProjects.includes(mod.miniProject.projectId);
  return allLessons && allLabs && assessmentPassed && projectDone;
}

export function isModuleUnlocked(
  _progress: StudentProgress,
  _moduleId: string,
  _module01?: CourseModule
): boolean {
  return GLOBAL_UNLOCK_ALL;
}

export function getLabStatus(
  progress: StudentProgress,
  id: string,
  kind: 'practical' | 'project' | 'environment'
): LabCompletionStatus {
  const isCompleted =
    kind === 'practical'
      ? progress.completedPracticals.includes(id)
      : kind === 'project'
        ? progress.completedProjects.includes(id)
        : progress.labProgress?.[id]?.status === 'COMPLETED';
  if (isCompleted) return 'COMPLETED';
  return progress.labProgress?.[id]?.status ?? 'NOT_STARTED';
}

/**
 * Saves step-level lab progress ONLY.
 * - Never promotes an incomplete lab to COMPLETED (final verified completion goes through markPracticalCompleted/markProjectCompleted).
 * - Never downgrades an already COMPLETED lab back to IN_PROGRESS.
 * - Never awards XP.
 */
export function saveLabProgress(prev: StudentProgress, record: LabProgressRecord): StudentProgress {
  const existing = prev.labProgress?.[record.labId];
  const alreadyCompleted =
    existing?.status === 'COMPLETED' ||
    prev.completedPracticals.includes(record.labId) ||
    prev.completedProjects.includes(record.labId);

  const safeStatus: LabCompletionStatus = alreadyCompleted
    ? 'COMPLETED'
    : record.status === 'COMPLETED'
      ? 'READY_TO_COMPLETE'
      : record.status;

  const safePercent = alreadyCompleted ? 100 : Math.max(0, Math.min(99, Math.round(record.percent)));

  const merged: LabProgressRecord = {
    ...record,
    status: safeStatus,
    percent: safePercent,
    xpAwarded: existing?.xpAwarded ?? false,
    xpAwardedAt: existing?.xpAwardedAt,
    completedAt: alreadyCompleted ? existing?.completedAt ?? record.completedAt ?? new Date().toISOString() : undefined,
    updatedAt: new Date().toISOString(),
  };
  return saveProgress({
    ...prev,
    labProgress: {
      ...(prev.labProgress ?? {}),
      [record.labId]: merged,
    },
  });
}

const STATUS_RANK: Record<LabCompletionStatus, number> = {
  NOT_STARTED: 0,
  IN_PROGRESS: 1,
  VALIDATING: 2,
  READY_TO_COMPLETE: 3,
  COMPLETED: 4,
};

/** Merge MongoDB labprogresses records into local state without losing higher progress or double-counting XP */
export function mergeBackendLabProgress(
  prev: StudentProgress,
  items: Array<Record<string, unknown>>
): StudentProgress {
  if (!Array.isArray(items) || items.length === 0) return prev;
  const nextLabProgress = { ...(prev.labProgress ?? {}) };
  const nextPracticals = new Set(prev.completedPracticals);
  const nextProjects = new Set(prev.completedProjects);

  for (const raw of items) {
    const labId = typeof raw['labId'] === 'string' ? raw['labId'] : '';
    if (!labId) continue;
    const rawStatus = String(raw['status'] || 'NOT_STARTED') as LabCompletionStatus;
    const status: LabCompletionStatus = rawStatus in STATUS_RANK ? rawStatus : 'NOT_STARTED';
    const existing = nextLabProgress[labId];
    if (existing && STATUS_RANK[existing.status] > STATUS_RANK[status]) {
      continue;
    }
    const kind = raw['kind'] === 'project' || raw['kind'] === 'environment' ? raw['kind'] : 'practical';
    nextLabProgress[labId] = {
      labId,
      kind,
      moduleId: (String(raw['moduleId'] || 'module-01') as LabProgressRecord['moduleId']),
      lessonId: typeof raw['lessonId'] === 'string' ? raw['lessonId'] : undefined,
      status,
      completedSteps: Array.isArray(raw['completedSteps']) ? raw['completedSteps'].map(String) : [],
      pendingSteps: Array.isArray(raw['pendingSteps']) ? raw['pendingSteps'].map(String) : [],
      failedValidations: Array.isArray(raw['failedValidations'])
        ? (raw['failedValidations'] as LabProgressRecord['failedValidations'])
        : [],
      validationSummary: Array.isArray(raw['validationSummary'])
        ? (raw['validationSummary'] as LabProgressRecord['validationSummary'])
        : [],
      percent: status === 'COMPLETED' ? 100 : Math.min(99, Math.max(0, Number(raw['percent'] ?? 0))),
      buildMode: raw['buildMode'] === 'free' ? 'free' : raw['buildMode'] === 'guided' ? 'guided' : undefined,
      xpAwarded: Boolean(raw['xpAwarded'] || existing?.xpAwarded),
      xpAwardedAt: typeof raw['xpAwardedAt'] === 'string' ? raw['xpAwardedAt'] : existing?.xpAwardedAt,
      updatedAt: typeof raw['updatedAt'] === 'string' ? raw['updatedAt'] : new Date().toISOString(),
      completedAt: typeof raw['completedAt'] === 'string' ? raw['completedAt'] : existing?.completedAt,
    };
    if (status === 'COMPLETED') {
      if (kind === 'practical') nextPracticals.add(labId);
      else if (kind === 'project') nextProjects.add(labId);
    }
  }

  return saveProgress({
    ...prev,
    completedPracticals: Array.from(nextPracticals),
    completedProjects: Array.from(nextProjects),
    labProgress: nextLabProgress,
  });
}

export function getModuleCompletionPercent(progress: StudentProgress, mod: CourseModule): number {
  const lessonsDone = mod.lessons.filter((l) => progress.completedLessons.includes(l.lessonId)).length;
  const labsDone = mod.practicalActivities.filter((p) => progress.completedPracticals.includes(p.practicalId)).length;
  const assessDone = progress.assessments[mod.assessment.assessmentId]?.passed ? 1 : 0;
  const projDone = progress.completedProjects.includes(mod.miniProject.projectId) ? 1 : 0;
  const total = mod.lessons.length + mod.practicalActivities.length + 2;
  return Math.round(((lessonsDone + labsDone + assessDone + projDone) / total) * 100);
}

function grantAchievement(p: StudentProgress, id: string): StudentProgress {
  if (p.unlockedAchievements.includes(id)) return p;
  return {
    ...p,
    unlockedAchievements: [...p.unlockedAchievements, id],
  };
}

export function markComponentInspected(prev: StudentProgress, typeId: ComponentTypeId): StudentProgress {
  if (prev.inspectedComponents.includes(typeId)) return prev;
  let next: StudentProgress = {
    ...prev,
    inspectedComponents: [...prev.inspectedComponents, typeId],
  };
  if (next.inspectedComponents.length >= 6) {
    next = grantAchievement(next, 'component_scout');
  }
  return saveProgress(next);
}

export function markLessonRead(prev: StudentProgress, lessonId: string): StudentProgress {
  if (prev.readLessons.includes(lessonId)) return prev;
  return saveProgress({
    ...prev,
    readLessons: [...prev.readLessons, lessonId],
  });
}

export function markLessonActivityCompleted(
  prev: StudentProgress,
  lessonId: string,
  activityId: string
): StudentProgress {
  const existing = prev.completedActivities?.[lessonId] ?? [];
  if (existing.includes(activityId)) return prev;
  return saveProgress({
    ...prev,
    completedActivities: {
      ...(prev.completedActivities ?? {}),
      [lessonId]: [...existing, activityId],
    },
  });
}

export function markKnowledgeCheckPassed(prev: StudentProgress, checkId: string): StudentProgress {
  if (prev.passedKnowledgeChecks[checkId]) return prev;
  const next: StudentProgress = {
    ...prev,
    passedKnowledgeChecks: { ...prev.passedKnowledgeChecks, [checkId]: true },
  };
  return saveProgress(next);
}

export function markLessonCompleted(prev: StudentProgress, lessonId: string, _xpReward = 0): StudentProgress {
  if (prev.completedLessons.includes(lessonId)) return prev;
  const next: StudentProgress = {
    ...prev,
    readLessons: prev.readLessons.includes(lessonId) ? prev.readLessons : [...prev.readLessons, lessonId],
    completedLessons: [...prev.completedLessons, lessonId],
  };
  return saveProgress(next);
}

export function markPracticalCompleted(
  prev: StudentProgress,
  practicalId: string,
  _xpReward = 0
): StudentProgress {
  const existingRec = prev.labProgress?.[practicalId];
  const alreadyDone = prev.completedPracticals.includes(practicalId);
  const now = new Date().toISOString();

  let next: StudentProgress = {
    ...prev,
    completedPracticals: alreadyDone ? prev.completedPracticals : [...prev.completedPracticals, practicalId],
    labProgress: {
      ...(prev.labProgress ?? {}),
      [practicalId]: {
        ...(existingRec ?? {
          labId: practicalId,
          kind: 'practical' as const,
          moduleId: 'module-01' as const,
          completedSteps: [],
          pendingSteps: [],
          validationSummary: [],
        }),
        status: 'COMPLETED' as const,
        pendingSteps: [],
        failedValidations: [],
        percent: 100,
        xpAwarded: false,
        completedAt: existingRec?.completedAt ?? now,
        updatedAt: now,
      },
    },
  };
  if (!alreadyDone) {
    if (practicalId === 'm1-lab-01') next = grantAchievement(next, 'first_light');
    if (practicalId === 'm1-lab-03') next = grantAchievement(next, 'circuit_diagnostician');
    if (practicalId === 'm2-lab-01') next = grantAchievement(next, 'embedded_pilot');
    if (practicalId === 'm2-lab-02') next = grantAchievement(next, 'pwm_architect');
  }
  return saveProgress(next);
}

export function markEnvironmentCompleted(prev: StudentProgress, envId: string): StudentProgress {
  const existingRec = prev.labProgress?.[envId];
  if (existingRec?.status === 'COMPLETED') return prev;
  const now = new Date().toISOString();
  return saveProgress({
    ...prev,
    labProgress: {
      ...(prev.labProgress ?? {}),
      [envId]: {
        ...(existingRec ?? {
          labId: envId,
          kind: 'environment' as const,
          moduleId: 'module-01' as const,
          completedSteps: [],
          pendingSteps: [],
          validationSummary: [],
        }),
        status: 'COMPLETED',
        pendingSteps: [],
        failedValidations: [],
        percent: 100,
        xpAwarded: false,
        completedAt: existingRec?.completedAt ?? now,
        updatedAt: now,
      },
    },
  });
}

export function recordAssessmentAttempt(
  prev: StudentProgress,
  assessmentId: string,
  attempt: AssessmentAttemptRecord,
  _xpReward = 0,
  maxAttempts = 2
): StudentProgress {
  const existingHistory = prev.assessmentAttemptHistory[assessmentId] ?? [];
  const previousBest = prev.assessments[assessmentId];

  // Strictly enforce max attempt cap (never silently reset failed attempts)
  if (existingHistory.length >= maxAttempts || previousBest?.passed) {
    return prev;
  }

  const nextHistory = [...existingHistory, attempt];

  let next: StudentProgress = {
    ...prev,
    assessments: {
      ...prev.assessments,
      [assessmentId]:
        !previousBest || attempt.percent >= previousBest.percent ? attempt : previousBest,
    },
    assessmentAttemptHistory: {
      ...prev.assessmentAttemptHistory,
      [assessmentId]: nextHistory,
    },
  };
  if (attempt.passed && assessmentId === 'm1-assessment') {
    next = grantAchievement(next, 'm1_certified');
  }
  if (attempt.passed && assessmentId === 'm2-assessment') {
    next = grantAchievement(next, 'm2_certified');
  }
  return saveProgress(next);
}

export function markProjectCompleted(prev: StudentProgress, projectId: string, _xpReward = 0): StudentProgress {
  const existingRec = prev.labProgress?.[projectId];
  const alreadyDone = prev.completedProjects.includes(projectId);
  const now = new Date().toISOString();

  let next: StudentProgress = {
    ...prev,
    completedProjects: alreadyDone ? prev.completedProjects : [...prev.completedProjects, projectId],
    labProgress: {
      ...(prev.labProgress ?? {}),
      [projectId]: {
        ...(existingRec ?? {
          labId: projectId,
          kind: 'project' as const,
          moduleId: 'module-01' as const,
          completedSteps: [],
          pendingSteps: [],
          validationSummary: [],
        }),
        status: 'COMPLETED',
        pendingSteps: [],
        failedValidations: [],
        percent: 100,
        xpAwarded: false,
        completedAt: existingRec?.completedAt ?? now,
        updatedAt: now,
      },
    },
  };
  if (!alreadyDone && projectId === 'm1-project') next = grantAchievement(next, 'smart_led_engineer');
  return saveProgress(next);
}

export function saveWorkbenchState(
  prev: StudentProgress,
  key: string,
  state: Omit<SavedWorkbenchState, 'savedAt'>
): StudentProgress {
  return saveProgress({
    ...prev,
    savedWorkbenches: {
      ...prev.savedWorkbenches,
      [key]: { ...state, savedAt: new Date().toISOString() },
    },
  });
}

export function resetAllProgress(): StudentProgress {
  return saveProgress({ ...DEFAULT_PROGRESS });
}

