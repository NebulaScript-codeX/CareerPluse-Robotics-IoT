import type { PlacedComponent, ValidationRuleResult, WireConnection } from '../types/platform';

export type UserRole = 'student' | 'reviewer' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface XpSummary {
  totalXP: number;
  level: number;
  miniProjectXP: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  required: boolean;
  passed: boolean;
  detail: string;
}

export interface ChecklistSummary {
  items: ChecklistItem[];
  ready: boolean;
  requiredPassed: number;
  requiredTotal: number;
}

export interface ProjectArtifactDTO {
  _id: string;
  workspaceId: string;
  kind: 'screenshot' | 'video' | 'zip_export' | 'report' | 'svg';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  caption?: string;
  selectedForSubmission: boolean;
  revisionNumber?: number;
  manifestFiles?: string[];
  createdAt: string;
}

export interface ProjectRevisionDTO {
  _id: string;
  revisionNumber: number;
  label: string;
  language: string;
  summary: string;
  createdAt: string;
}

export interface ProjectDocumentationDTO {
  readme?: string;
  architecture?: string;
  workingPrinciple?: string;
  problemStatement?: string;
  objectives?: string;
  limitations?: string;
  futureImprovements?: string;
  challengesFaced?: string;
  technologiesUsed?: string;
  generatedAt?: string;
  updatedAt?: string;
}

export interface ProjectWorkspaceDTO {
  _id: string;
  studentId: string;
  studentName?: string;
  moduleId: number;
  miniProjectKey: string;
  projectCode: string;
  title: string;
  subtitle?: string;
  objective?: string;
  problemStatement?: string;
  realWorldApplication?: string;
  difficulty?: string;
  buildMode: 'guided' | 'free';
  language: 'arduino' | 'cpp' | 'python' | 'micropython';
  version: number;
  status: string;
  components: PlacedComponent[];
  wires: WireConnection[];
  sourceCode: string;
  defaultCode: string;
  simulationResults: Record<string, unknown>;
  serialLogs: string[];
  validationResults: ValidationRuleResult[];
  testReports: Array<Record<string, unknown>>;
  nexoState: Record<string, unknown>;
  documentation: ProjectDocumentationDTO;
  submissionDraft: {
    summary?: string;
    description?: string;
    objectives?: string[];
    technologiesUsed?: string[];
    challengesFaced?: string;
    futureImprovements?: string;
    videoUrl?: string;
    selectedScreenshotIds?: string[];
  };
  lastSavedAt?: string;
  latestSubmissionId?: string;
  githubRepoUrl?: string;
  githubRepoName?: string;
  githubLastCommitSha?: string;
  githubPublishedAt?: string;
}

export interface ProjectSubmissionDTO {
  _id: string;
  submissionCode?: string;
  workspaceId?: string;
  revisionNumber?: number;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  moduleId: number;
  miniProjectKey?: string;
  projectTitle?: string;
  summary?: string;
  description?: string;
  objectives?: string[];
  technologiesUsed?: string[];
  challengesFaced?: string;
  futureImprovements?: string;
  videoUrl?: string;
  githubRepoUrl?: string;
  commitSha?: string;
  selectedScreenshotIds?: string[];
  exportArtifactId?: string;
  language?: string;
  sourceCodeSnapshot?: string;
  componentsSnapshot?: PlacedComponent[];
  wiresSnapshot?: WireConnection[];
  simulationResultsSnapshot?: Record<string, unknown>;
  validationResultsSnapshot?: ValidationRuleResult[];
  documentationSnapshot?: ProjectDocumentationDTO;
  checklistSnapshot?: ChecklistItem[];
  status: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewerFeedback?: string;
  totalScore?: number;
  maxScore?: number;
  xpAwarded?: boolean;
  xpAmount?: number;
  isResubmission?: boolean;
}

export interface ProjectReviewDTO {
  _id: string;
  submissionId: string;
  reviewerName?: string;
  decision: string;
  scores: Record<string, number>;
  totalScore: number;
  feedback: string;
  xpAwarded?: boolean;
  xpAmount?: number;
  createdAt: string;
}

export interface RepoFileDTO {
  path: string;
  content: string;
  language: string;
  sizeBytes: number;
}

export interface MiniProjectCatalogItem {
  moduleId: number;
  miniProjectKey: string;
  projectCode: string;
  title: string;
  objective: string;
  deliverables: string[];
  unlocked?: boolean;
  workspace: {
    workspaceId: string;
    status: string;
    version: number;
    latestSubmissionId?: string;
  } | null;
}

export interface ModuleCatalogItem {
  moduleId: number;
  code: string;
  title: string;
  summary: string;
  phaseId: number;
  estimatedHours: number;
  lessonsTotal: number;
  labsTotal: number;
  miniProjectTitle: string;
  topics: string[];
  isCapstone: boolean;
  capstoneLabel: string;
  unlocked: boolean;
}

export interface LessonCatalogItem {
  moduleId: number;
  lessonNumber: number;
  title: string;
  objective: string;
  content: string;
  keyTakeaways: string[];
  interactionPrompt: string;
  unlocked: boolean;
}

export interface LabCatalogItem {
  moduleId: number;
  labNumber: number;
  title: string;
  environment: string;
  objective: string;
  validationRules: unknown[];
  unlocked: boolean;
}

export interface CommonLabEnvironmentItem {
  environmentId: string;
  name: string;
  labCount: number;
  modules: number[];
  unlocked: boolean;
}

export interface CapstoneCatalogItem {
  capstoneNumber: number;
  phaseId: number;
  title: string;
  objective: string;
  deliverables: string[];
  passCondition: unknown;
  unlocked: boolean;
}

export interface AccessPolicyDTO {
  globalUnlock: boolean;
  modulesUnlocked: boolean;
  lessonsUnlocked: boolean;
  labsUnlocked: boolean;
  assessmentsUnlocked: boolean;
  miniProjectsUnlocked: boolean;
  commonLabsUnlocked: boolean;
  capstonesUnlocked: boolean;
  preserveCompletionLogic: boolean;
}

// In-memory bearer token only (never persisted to localStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (inMemoryToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const resp = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
  });
  const text = await resp.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!resp.ok) {
    const errObj = data && typeof data === 'object' ? (data as { error?: unknown }) : null;
    const errMsg =
      (errObj && typeof errObj.error === 'string' && errObj.error) ||
      `Request failed (${resp.status})`;
    const err = new Error(errMsg) as Error & { status?: number; payload?: unknown };
    err.status = resp.status;
    err.payload = data;
    throw err;
  }
  return data as T;
}

export const projectApi = {
  health: () =>
    apiFetch<{ ok: boolean; db: { connected: boolean; database: string; error: string | null }; reviewerPasscodeConfigured: boolean }>(
      '/api/health'
    ),

  setupStatus: () =>
    apiFetch<{ dbConnected: boolean; hasReviewer: boolean; passcodeConfigured: boolean }>('/api/auth/setup-status'),

  register: async (payload: { name: string; email: string; password: string }) => {
    const res = await apiFetch<{ user: AuthUser; token: string; xp: XpSummary }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  login: async (payload: { email: string; password: string }) => {
    const res = await apiFetch<{ user: AuthUser; token: string; xp: XpSummary }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  claimReviewer: async (payload: { name: string; email: string; password: string; passcode?: string }) => {
    const res = await apiFetch<{ user: AuthUser; token: string; xp: XpSummary }>('/api/auth/claim-reviewer', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  logout: async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  me: () => apiFetch<{ user: AuthUser; xp: XpSummary }>('/api/auth/me'),

  getAccessPolicy: () => apiFetch<AccessPolicyDTO>('/api/course/access-policy'),

  listModules: () => apiFetch<{ accessPolicy: AccessPolicyDTO; items: ModuleCatalogItem[] }>('/api/modules'),

  getModuleDetail: (moduleId: number | string) =>
    apiFetch<{
      accessPolicy: AccessPolicyDTO;
      module: ModuleCatalogItem;
      lessons: LessonCatalogItem[];
      labs: LabCatalogItem[];
      assessment: {
        moduleId: number;
        assessmentId: string;
        title: string;
        unlocked: boolean;
        passScorePercent: number;
        maxAttempts: number;
      };
      miniProject: { moduleId: number; title: string; objective: string; deliverables: string[]; unlocked: boolean } | null;
    }>(`/api/modules/${encodeURIComponent(String(moduleId))}`),

  listAllLabs: (params?: { moduleId?: number; environment?: string }) => {
    const qs = new URLSearchParams();
    if (params?.moduleId) qs.set('moduleId', String(params.moduleId));
    if (params?.environment) qs.set('environment', params.environment);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ accessPolicy: AccessPolicyDTO; items: LabCatalogItem[] }>(`/api/labs${suffix}`);
  },

  listCommonLabs: () =>
    apiFetch<{ accessPolicy: AccessPolicyDTO; count: number; items: CommonLabEnvironmentItem[] }>('/api/common-labs'),

  listCapstones: () => apiFetch<{ accessPolicy: AccessPolicyDTO; items: CapstoneCatalogItem[] }>('/api/capstones'),

  listMiniProjects: () => apiFetch<{ accessPolicy?: AccessPolicyDTO; items: MiniProjectCatalogItem[] }>('/api/mini-projects'),

  openWorkspace: (
    miniProjectId: string | number,
    payload: {
      title?: string;
      subtitle?: string;
      objective?: string;
      problemStatement?: string;
      realWorldApplication?: string;
      difficulty?: string;
      buildMode?: 'guided' | 'free';
      language?: string;
      components?: PlacedComponent[];
      wires?: WireConnection[];
      sourceCode?: string;
      defaultCode?: string;
    }
  ) =>
    apiFetch<{
      workspace: ProjectWorkspaceDTO;
      artifacts: ProjectArtifactDTO[];
      revisions: ProjectRevisionDTO[];
      submissions: ProjectSubmissionDTO[];
      checklist: ChecklistSummary;
    }>(`/api/mini-projects/${encodeURIComponent(String(miniProjectId))}/workspace`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getWorkspace: (workspaceId: string) =>
    apiFetch<{
      workspace: ProjectWorkspaceDTO;
      artifacts: ProjectArtifactDTO[];
      revisions: ProjectRevisionDTO[];
      submissions: ProjectSubmissionDTO[];
      repoMeta: Record<string, unknown> | null;
      checklist: ChecklistSummary;
    }>(`/api/project-workspaces/${encodeURIComponent(workspaceId)}`),

  patchWorkspace: (workspaceId: string, body: Record<string, unknown>) =>
    apiFetch<{ workspace: ProjectWorkspaceDTO; savedAt: string; checklist: ChecklistSummary }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}`,
      { method: 'PATCH', body: JSON.stringify(body) }
    ),

  saveWorkspace: (workspaceId: string, body: Record<string, unknown>) =>
    apiFetch<{
      workspace: ProjectWorkspaceDTO;
      revision: ProjectRevisionDTO | null;
      savedAt: string;
      checklist: ChecklistSummary;
    }>(`/api/project-workspaces/${encodeURIComponent(workspaceId)}/save`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  checkCode: (workspaceId: string, language: string, code: string) =>
    apiFetch<{ ok: boolean; errors: string[]; warnings: string[]; note: string }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/code/execute`,
      { method: 'POST', body: JSON.stringify({ language, code }) }
    ),

  restoreRevision: (workspaceId: string, revisionId: string) =>
    apiFetch<{ workspace: ProjectWorkspaceDTO; restoredRevision: number }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/revisions/${encodeURIComponent(revisionId)}/restore`,
      { method: 'POST' }
    ),

  generateDocs: (workspaceId: string) =>
    apiFetch<{ documentation: ProjectDocumentationDTO; checklist: ChecklistSummary }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/documentation/generate`,
      { method: 'POST' }
    ),

  getRepository: (workspaceId: string) =>
    apiFetch<{ files: RepoFileDTO[]; repoMeta: Record<string, unknown> | null; artifacts: ProjectArtifactDTO[] }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/repository`
    ),

  exportZip: (workspaceId: string) =>
    apiFetch<{ artifact: ProjectArtifactDTO; sha256: string; fileCount: number; downloadUrl: string }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/export`,
      { method: 'POST' }
    ),

  uploadScreenshot: (workspaceId: string, dataUrl: string, caption: string) =>
    apiFetch<{ artifact: ProjectArtifactDTO; downloadUrl: string; checklist: ChecklistSummary }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/evidence/screenshot`,
      { method: 'POST', body: JSON.stringify({ dataUrl, caption }) }
    ),

  uploadVideo: (workspaceId: string, file: File, caption: string) => {
    const fd = new FormData();
    fd.append('video', file);
    fd.append('caption', caption);
    return apiFetch<{ artifact: ProjectArtifactDTO; downloadUrl: string; checklist: ChecklistSummary }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/evidence/video`,
      { method: 'POST', body: fd }
    );
  },

  updateArtifact: (artifactId: string, body: { selectedForSubmission?: boolean; caption?: string }) =>
    apiFetch<{ artifact: ProjectArtifactDTO }>(`/api/project-artifacts/${encodeURIComponent(artifactId)}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deleteArtifact: (artifactId: string) =>
    apiFetch<{ ok: boolean }>(`/api/project-artifacts/${encodeURIComponent(artifactId)}`, { method: 'DELETE' }),

  githubStatus: () =>
    apiFetch<{ configured: boolean; connected: boolean; login: string | null; avatarUrl: string | null; callbackUrl: string }>(
      '/api/github/status'
    ),

  githubConnectUrl: () => apiFetch<{ url: string }>('/api/github/connect'),

  githubDisconnect: () => apiFetch<{ ok: boolean }>('/api/github/disconnect', { method: 'POST' }),

  githubPublish: (
    workspaceId: string,
    payload: { repoName: string; description: string; isPrivate: boolean; commitMessage: string }
  ) =>
    apiFetch<{ ok: boolean; repoUrl: string; owner: string; repoName: string; commitSha: string; fileCount: number }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/github/publish`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  submitProject: (workspaceId: string, payload: Record<string, unknown>) =>
    apiFetch<{ submission: ProjectSubmissionDTO; workspace: ProjectWorkspaceDTO }>(
      `/api/project-workspaces/${encodeURIComponent(workspaceId)}/submissions`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  listMySubmissions: () => apiFetch<{ submissions: ProjectSubmissionDTO[] }>('/api/project-submissions'),

  getSubmissionDetail: (submissionId: string) =>
    apiFetch<{
      submission: ProjectSubmissionDTO;
      artifacts: ProjectArtifactDTO[];
      reviews: ProjectReviewDTO[];
      circuitSvg: string;
    }>(`/api/project-submissions/${encodeURIComponent(submissionId)}`),

  listReviewerSubmissions: (status?: string) =>
    apiFetch<{ submissions: ProjectSubmissionDTO[] }>(
      `/api/reviewer/submissions${status ? `?status=${encodeURIComponent(status)}` : ''}`
    ),

  reviewSubmission: (
    submissionId: string,
    payload: {
      decision: 'UNDER_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED';
      scores: Record<string, number>;
      feedback: string;
    }
  ) =>
    apiFetch<{
      submission: ProjectSubmissionDTO;
      review: ProjectReviewDTO;
      xp: { awarded: boolean; amount: number; totalXP: number; reason: string };
    }>(`/api/reviewer/submissions/${encodeURIComponent(submissionId)}/review`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  downloadUrl: (artifactId: string) => `/api/project-artifacts/${encodeURIComponent(artifactId)}/download`,

  listLabProgress: () =>
    apiFetch<{ ok: boolean; items: Array<Record<string, unknown>> }>('/api/lab-progress'),

  saveLabProgress: (labId: string, payload: Record<string, unknown>) =>
    apiFetch<{ ok: boolean; record: Record<string, unknown> }>(`/api/lab-progress/${encodeURIComponent(labId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  completeLab: (labId: string, payload: Record<string, unknown>) =>
    apiFetch<{
      ok: boolean;
      record: Record<string, unknown>;
      xp: { awarded: boolean; amount: number; totalXP: number; reason: string };
    }>(`/api/lab-progress/${encodeURIComponent(labId)}/complete`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  fetchAuthorizedBlob: async (url: string): Promise<Blob> => {
    const headers = new Headers();
    if (inMemoryToken) headers.set('Authorization', `Bearer ${inMemoryToken}`);
    const resp = await fetch(url, { headers, credentials: 'include' });
    if (!resp.ok) throw new Error(`Download failed (${resp.status})`);
    return resp.blob();
  },
};
