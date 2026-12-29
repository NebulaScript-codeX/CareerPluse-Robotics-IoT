import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  FolderGit2,
  Github,
  History,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  projectApi,
  type AuthUser,
  type ChecklistSummary,
  type ProjectArtifactDTO,
  type ProjectDocumentationDTO,
  type ProjectRevisionDTO,
  type ProjectSubmissionDTO,
  type ProjectWorkspaceDTO,
  type RepoFileDTO,
} from '../lib/projectApi';
import { getAssetEntry } from '../data/assetRegistry';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { ComponentTypeId, CourseModule, PlacedComponent, ValidationRuleResult, WireConnection } from '../types/platform';
import { ComponentInspector } from './ComponentInspector';
import { ComponentThumbnail } from './ComponentThumbnail';
import { WorkbenchView } from './WorkbenchView';

type WorkspaceTab =
  | 'overview'
  | 'simulator'
  | 'code'
  | 'circuit'
  | 'components'
  | 'simulation'
  | 'docs'
  | 'evidence'
  | 'repository'
  | 'submission';

const TABS: Array<{ id: WorkspaceTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'simulator', label: 'Simulator', icon: Cpu },
  { id: 'code', label: 'Source Code', icon: Code2 },
  { id: 'circuit', label: 'Circuit', icon: Activity },
  { id: 'components', label: 'Components', icon: FileCode2 },
  { id: 'simulation', label: 'Results', icon: Play },
  { id: 'docs', label: 'Docs', icon: BookOpen },
  { id: 'evidence', label: 'Evidence', icon: ImageIcon },
  { id: 'repository', label: 'Repository', icon: FolderGit2 },
  { id: 'submission', label: 'Submission', icon: Send },
];

function isSafeExternalUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface MiniProjectWorkspaceProps {
  module: CourseModule;
  user: AuthUser;
  initialWorkspace: ProjectWorkspaceDTO;
  initialArtifacts: ProjectArtifactDTO[];
  initialRevisions: ProjectRevisionDTO[];
  initialSubmissions: ProjectSubmissionDTO[];
  initialChecklist: ChecklistSummary;
  initialTab?: WorkspaceTab;
  onBack: () => void;
}

export function MiniProjectWorkspace({
  module,
  user,
  initialWorkspace,
  initialArtifacts,
  initialRevisions,
  initialSubmissions,
  initialChecklist,
  initialTab = 'simulator',
  onBack,
}: MiniProjectWorkspaceProps) {
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [ws, setWs] = useState<ProjectWorkspaceDTO>(initialWorkspace);
  const [artifacts, setArtifacts] = useState<ProjectArtifactDTO[]>(initialArtifacts);
  const [revisions, setRevisions] = useState<ProjectRevisionDTO[]>(initialRevisions);
  const [submissions, setSubmissions] = useState<ProjectSubmissionDTO[]>(initialSubmissions);
  const [checklist, setChecklist] = useState<ChecklistSummary>(initialChecklist);

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Live simulator mirror
  const [liveCode, setLiveCode] = useState<string>(initialWorkspace.sourceCode || module.miniProject.defaultCode);
  const [liveLang, setLiveLang] = useState<'arduino' | 'cpp' | 'python' | 'micropython'>(initialWorkspace.language || 'arduino');
  const [syntaxCheck, setSyntaxCheck] = useState<{ ok: boolean; errors: string[]; warnings: string[]; note: string } | null>(null);
  const [checkingCode, setCheckingCode] = useState(false);

  // Docs editor
  const [docs, setDocs] = useState<ProjectDocumentationDTO>(initialWorkspace.documentation || {});
  const [generatingDocs, setGeneratingDocs] = useState(false);
  const [docsPreview, setDocsPreview] = useState(false);

  // Circuit & Components workspace controls
  const [circuitZoom, setCircuitZoom] = useState(1);
  const [compSearch, setCompSearch] = useState('');
  const [compCatFilter, setCompCatFilter] = useState('all');
  const [inspectTypeId, setInspectTypeId] = useState<ComponentTypeId | null>(null);
  const [copiedRepoFile, setCopiedRepoFile] = useState(false);

  // Repository tab
  const [repoFiles, setRepoFiles] = useState<RepoFileDTO[]>([]);
  const [selectedRepoPath, setSelectedRepoPath] = useState<string>('README.md');
  const [loadingRepo, setLoadingRepo] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);

  // GitHub OAuth
  const [ghStatus, setGhStatus] = useState<{ configured: boolean; connected: boolean; login: string | null; callbackUrl: string } | null>(null);
  const [ghConnecting, setGhConnecting] = useState(false);
  const [ghRepoName, setGhRepoName] = useState(() => `careerpluse-${initialWorkspace.projectCode.toLowerCase()}`);
  const [ghPrivate, setGhPrivate] = useState(false);
  const [ghCommitMsg, setGhCommitMsg] = useState(`Publish ${initialWorkspace.projectCode} v${initialWorkspace.version}`);
  const [ghPublishing, setGhPublishing] = useState(false);
  const [ghResult, setGhResult] = useState<{ repoUrl: string; commitSha: string; fileCount: number } | null>(null);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Evidence
  const [captionInput, setCaptionInput] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [videoUrlDraft, setVideoUrlDraft] = useState(initialWorkspace.submissionDraft?.videoUrl || '');
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  // Submission form
  const [subSummary, setSubSummary] = useState(initialWorkspace.submissionDraft?.summary || '');
  const [subDesc, setSubDesc] = useState(initialWorkspace.submissionDraft?.description || '');
  const [subTechs, setSubTechs] = useState((initialWorkspace.submissionDraft?.technologiesUsed || ['Arduino C++', 'Three.js Simulator']).join(', '));
  const [subChallenges, setSubChallenges] = useState(initialWorkspace.submissionDraft?.challengesFaced || '');
  const [subFuture, setSubFuture] = useState(initialWorkspace.submissionDraft?.futureImprovements || '');
  const [subConfirm, setSubConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);

  const normalizedTechs = useMemo(
    () =>
      subTechs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [subTechs]
  );

  const isDirty = useMemo(() => {
    const baselineCode = ws.sourceCode || module.miniProject.defaultCode;
    const baselineLang = ws.language || 'arduino';
    const baselineDocs = ws.documentation || {};
    const baselineSub = ws.submissionDraft || {};
    const baselineTechs = (baselineSub.technologiesUsed || ['Arduino C++', 'Three.js Simulator']).map((s) => s.trim()).filter(Boolean);
    return (
      liveCode !== baselineCode ||
      liveLang !== baselineLang ||
      JSON.stringify(docs) !== JSON.stringify(baselineDocs) ||
      subSummary !== (baselineSub.summary || '') ||
      subDesc !== (baselineSub.description || '') ||
      subChallenges !== (baselineSub.challengesFaced || '') ||
      subFuture !== (baselineSub.futureImprovements || '') ||
      videoUrlDraft !== (baselineSub.videoUrl || '') ||
      normalizedTechs.join('|') !== baselineTechs.join('|')
    );
  }, [ws, module.miniProject.defaultCode, liveCode, liveLang, docs, subSummary, subDesc, subChallenges, subFuture, videoUrlDraft, normalizedTechs]);

  const flushDraftChanges = useCallback(async () => {
    const res = await projectApi.patchWorkspace(ws._id, {
      sourceCode: liveCode,
      language: liveLang,
      documentation: docs,
      submissionDraft: {
        summary: subSummary,
        description: subDesc,
        technologiesUsed: normalizedTechs,
        challengesFaced: subChallenges,
        futureImprovements: subFuture,
        videoUrl: videoUrlDraft,
      },
    });
    setWs(res.workspace);
    setChecklist(res.checklist);
    setSaveState('saved');
    return res;
  }, [ws._id, liveCode, liveLang, docs, subSummary, subDesc, normalizedTechs, subChallenges, subFuture, videoUrlDraft]);

  const handleBackClick = useCallback(async () => {
    if (exiting) return;
    if (!isDirty) {
      onBack();
      return;
    }
    setExiting(true);
    setSaveState('saving');
    setErrorMsg(null);
    try {
      await flushDraftChanges();
      setExiting(false);
      onBack();
    } catch (err) {
      setExiting(false);
      setSaveState('error');
      setErrorMsg(err instanceof Error ? err.message : 'Could not save latest changes before leaving.');
      setShowUnsavedModal(true);
    }
  }, [exiting, isDirty, flushDraftChanges, onBack]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const res = await projectApi.getWorkspace(ws._id);
    setWs(res.workspace);
    setArtifacts(res.artifacts);
    setRevisions(res.revisions);
    setSubmissions(res.submissions);
    setChecklist(res.checklist);
    setDocs(res.workspace.documentation || {});
  }, [ws._id]);

  const loadRepo = useCallback(async () => {
    setLoadingRepo(true);
    try {
      const res = await projectApi.getRepository(ws._id);
      setRepoFiles(res.files);
      setArtifacts(res.artifacts);
      if (res.files.length > 0 && !res.files.some((f) => f.path === selectedRepoPath)) {
        setSelectedRepoPath(res.files[0].path);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load repository preview.');
    } finally {
      setLoadingRepo(false);
    }
  }, [ws._id, selectedRepoPath]);

  const refreshGitHub = useCallback(async () => {
    try {
      const s = await projectApi.githubStatus();
      setGhStatus(s);
    } catch {
      setGhStatus(null);
    }
  }, []);

  useEffect(() => {
    if (tab === 'repository' || tab === 'circuit' || tab === 'components') {
      loadRepo();
    }
    if (tab === 'repository') {
      refreshGitHub();
    }
  }, [tab, loadRepo, refreshGitHub]);

  // Authorized blob URLs for screenshot thumbnails so bearer-only sessions also render images cleanly
  useEffect(() => {
    const screens = artifacts.filter((a) => a.kind === 'screenshot');
    let cancelled = false;
    screens.forEach((sc) => {
      if (previewUrls[sc._id]) return;
      projectApi
        .fetchAuthorizedBlob(projectApi.downloadUrl(sc._id))
        .then((blob) => {
          if (cancelled) return;
          const objUrl = URL.createObjectURL(blob);
          setPreviewUrls((prev) => ({ ...prev, [sc._id]: objUrl }));
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [artifacts]);

  // Strict same-origin GitHub OAuth postMessage listener
  useEffect(() => {
    const stopPoll = () => {
      if (pollTimerRef.current !== null) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPoll();
        popupRef.current = null;
        setGhConnecting(false);
        refreshGitHub();
        flash('GitHub account connected.');
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        stopPoll();
        popupRef.current = null;
        setGhConnecting(false);
        setErrorMsg(String(event.data?.error || 'GitHub authentication failed.'));
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPoll();
    };
  }, [refreshGitHub, flash]);

  const handleStateSnapshot = useCallback(
    async (snap: {
      components: PlacedComponent[];
      wires: WireConnection[];
      code: string;
      simResults: Record<string, unknown>;
      serialLines: string[];
      validationResults: ValidationRuleResult[];
      nexoState: Record<string, unknown>;
      buildMode: 'guided' | 'free';
    }) => {
      setLiveCode(snap.code);
      setSaveState('saving');
      try {
        const res = await projectApi.patchWorkspace(ws._id, {
          components: snap.components,
          wires: snap.wires,
          sourceCode: snap.code,
          simulationResults: snap.simResults,
          serialLogs: snap.serialLines,
          validationResults: snap.validationResults,
          nexoState: snap.nexoState,
          buildMode: snap.buildMode,
        });
        setWs(res.workspace);
        setChecklist(res.checklist);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [ws._id]
  );

  const handleCaptureScreenshot = useCallback(
    async (dataUrl: string) => {
      setErrorMsg(null);
      try {
        const res = await projectApi.uploadScreenshot(ws._id, dataUrl, `3D Simulator capture (${new Date().toLocaleTimeString()})`);
        setArtifacts((prev) => [res.artifact, ...prev]);
        setChecklist(res.checklist);
        flash('Screenshot saved to Evidence gallery.');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not save screenshot.');
      }
    },
    [ws._id, flash]
  );

  const handleManualSave = async (createRevision = false) => {
    setSaveState('saving');
    setErrorMsg(null);
    try {
      const res = await projectApi.saveWorkspace(ws._id, {
        sourceCode: liveCode,
        language: liveLang,
        createRevision,
        label: createRevision ? `Snapshot v${ws.version + 1}` : undefined,
      });
      setWs(res.workspace);
      setChecklist(res.checklist);
      if (res.revision) setRevisions((prev) => [res.revision!, ...prev]);
      setSaveState('saved');
      flash(createRevision ? `Saved revision v${res.workspace.version}.` : 'Workspace saved to MongoDB.');
    } catch (err) {
      setSaveState('error');
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleSaveDocs = async () => {
    setSaveState('saving');
    try {
      const res = await projectApi.patchWorkspace(ws._id, { documentation: docs });
      setWs(res.workspace);
      setChecklist(res.checklist);
      setSaveState('saved');
      flash('Documentation saved.');
    } catch (err) {
      setSaveState('error');
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save documentation.');
    }
  };

  const handleGenerateDocs = async () => {
    setGeneratingDocs(true);
    setErrorMsg(null);
    try {
      const res = await projectApi.generateDocs(ws._id);
      setDocs(res.documentation);
      setChecklist(res.checklist);
      flash('Documentation auto-generated from simulator state.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Documentation generation failed.');
    } finally {
      setGeneratingDocs(false);
    }
  };

  const handleCheckSyntax = async () => {
    setCheckingCode(true);
    try {
      const res = await projectApi.checkCode(ws._id, liveLang, liveCode);
      setSyntaxCheck(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Syntax check failed.');
    } finally {
      setCheckingCode(false);
    }
  };

  const handleExportZip = async () => {
    setExportingZip(true);
    setErrorMsg(null);
    try {
      const res = await projectApi.exportZip(ws._id);
      setArtifacts((prev) => [res.artifact, ...prev]);
      const blob = await projectApi.fetchAuthorizedBlob(res.downloadUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.artifact.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      flash(`Exported ${res.fileCount} files (${res.artifact.fileName}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ZIP export failed.');
    } finally {
      setExportingZip(false);
    }
  };

  const handleDownloadArtifact = async (art: ProjectArtifactDTO) => {
    try {
      const blob = await projectApi.fetchAuthorizedBlob(projectApi.downloadUrl(art._id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = art.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleConnectGitHub = async () => {
    setErrorMsg(null);
    setGhConnecting(true);
    try {
      const { url } = await projectApi.githubConnectUrl();
      const popup = window.open(url, 'github_oauth_popup', 'width=640,height=720');
      if (!popup) {
        setGhConnecting(false);
        setErrorMsg('Please allow popups for this site to connect your GitHub account.');
        return;
      }
      popupRef.current = popup;
      if (pollTimerRef.current !== null) window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = window.setInterval(async () => {
        if (!popup.closed) return;
        if (pollTimerRef.current !== null) {
          window.clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
        popupRef.current = null;
        setGhConnecting(false);
        await refreshGitHub();
      }, 500);
    } catch (err) {
      setGhConnecting(false);
      setErrorMsg(err instanceof Error ? err.message : 'Could not start GitHub OAuth.');
    }
  };

  const handlePublishGitHub = async () => {
    setGhPublishing(true);
    setErrorMsg(null);
    try {
      const res = await projectApi.githubPublish(ws._id, {
        repoName: ghRepoName,
        description: `CareerPluse Mini Project: ${ws.title}`,
        isPrivate: ghPrivate,
        commitMessage: ghCommitMsg,
      });
      setGhResult({ repoUrl: res.repoUrl, commitSha: res.commitSha, fileCount: res.fileCount });
      await refreshWorkspace();
      flash(`Published ${res.fileCount} files to GitHub.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'GitHub publish failed.');
    } finally {
      setGhPublishing(false);
    }
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setUploadingMedia(true);
      try {
        const res = await projectApi.uploadScreenshot(ws._id, reader.result, captionInput || file.name);
        setArtifacts((prev) => [res.artifact, ...prev]);
        setChecklist(res.checklist);
        setCaptionInput('');
        flash('Screenshot uploaded.');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Screenshot upload failed.');
      } finally {
        setUploadingMedia(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleVideoFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    setErrorMsg(null);
    try {
      const res = await projectApi.uploadVideo(ws._id, file, captionInput || file.name);
      setArtifacts((prev) => [res.artifact, ...prev]);
      setChecklist(res.checklist);
      setCaptionInput('');
      flash('Demonstration video uploaded.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingMedia(false);
    }
    e.target.value = '';
  };

  const handleSubmitProject = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await projectApi.submitProject(ws._id, {
        summary: subSummary,
        description: subDesc,
        technologiesUsed: subTechs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        challengesFaced: subChallenges,
        futureImprovements: subFuture,
        videoUrl: videoUrlDraft,
        confirmationAccepted: subConfirm,
      });
      setWs(res.workspace);
      setSubmissions((prev) => [res.submission, ...prev]);
      setSubConfirm(false);
      flash(`Submitted! Receipt: ${res.submission.submissionCode}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const circuitSvg = useMemo(
    () => repoFiles.find((f) => f.path === 'circuit/circuit-diagram.svg')?.content || '',
    [repoFiles]
  );
  const bomItems = useMemo(() => {
    const f = repoFiles.find((x) => x.path === 'components/bill-of-materials.json');
    if (!f) return [];
    try {
      return JSON.parse(f.content) as Array<{ typeId: string; name: string; quantity: number; instances: string[] }>;
    } catch {
      return [];
    }
  }, [repoFiles]);

  const latestSubmission = submissions[0] || null;
  const screenshots = artifacts.filter((a) => a.kind === 'screenshot');
  const videos = artifacts.filter((a) => a.kind === 'video');
  const zipExports = artifacts.filter((a) => a.kind === 'zip_export');
  const selectedRepoFile = repoFiles.find((f) => f.path === selectedRepoPath) || repoFiles[0] || null;

  const canResubmit = Boolean(latestSubmission && ['CHANGES_REQUESTED', 'REJECTED'].includes(latestSubmission.status));
  const isLockedSubmitted = Boolean(latestSubmission && ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED'].includes(latestSubmission.status));

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F6F4] text-[#141414]">
      {/* Top Workspace Header — clean unboxed typography */}
      <header className="relative z-30 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-[#DCDCD6] bg-white px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            disabled={exiting}
            onClick={(e) => {
              e.stopPropagation();
              void handleBackClick();
            }}
            title={`Save draft and return to Module ${module.number}`}
            className="relative z-10 -ml-1.5 flex shrink-0 cursor-pointer items-center gap-1.5 px-1.5 py-1 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414] whitespace-nowrap disabled:opacity-60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {exiting ? 'Saving…' : 'Back'}
          </button>
          <span className="h-4 w-px bg-[#DCDCD6] shrink-0" />
          <span className="hidden shrink-0 font-mono text-[11px] font-medium text-[#5C5C58] sm:inline">
            {ws.projectCode}
          </span>
          <span className="hidden text-[#C2C2BA] sm:inline" aria-hidden="true">·</span>
          <h1 className="truncate text-[13.5px] font-semibold tracking-[-0.01em] text-[#141414]">{ws.title}</h1>
          <span className="hidden shrink-0 text-[#C2C2BA] md:inline" aria-hidden="true">·</span>
          <span className="hidden shrink-0 font-mono text-[11px] text-[#5C5C58] tabular-nums md:inline">
            v{ws.version}
          </span>
          <span className="hidden shrink-0 text-[#C2C2BA] md:inline" aria-hidden="true">·</span>
          <span
            className={`hidden shrink-0 text-[11px] font-semibold md:inline ${
              ws.status === 'APPROVED'
                ? 'text-[#1D6E48]'
                : ws.status === 'CHANGES_REQUESTED' || ws.status === 'REJECTED'
                  ? 'text-[#B42318]'
                  : 'text-[#855B14]'
            }`}
          >
            {ws.status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1 text-[11px] text-[#5C5C58] md:inline-flex transition-opacity">
            {saveState === 'saved' && <Check className="h-3 w-3 text-[#1D6E48]" />}
            {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Sync error' : 'Saved'}
          </span>
          <button
            type="button"
            onClick={() => handleManualSave(false)}
            className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] transition-colors hover:border-[#141414] whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>
          <button
            type="button"
            onClick={() => handleManualSave(true)}
            className="hidden items-center gap-1.5 border border-[#141414] bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#2E2E2E] sm:flex whitespace-nowrap"
          >
            <History className="h-3.5 w-3.5" />
            New Revision
          </button>
        </div>
      </header>

      {/* 10-Tab Engineering Navigation */}
      <nav className="relative z-20 flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-[#DCDCD6] bg-[#FAFAF8] px-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[11.5px] font-medium whitespace-nowrap transition-colors ${
              tab === id
                ? 'border-[#141414] bg-white text-[#141414]'
                : 'border-transparent text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </nav>

      {/* Inline feedback banners */}
      {(toast || errorMsg) && (
        <div className="shrink-0 space-y-1 border-b border-[#DCDCD6] bg-white px-4 py-1.5">
          {toast && <div className="text-[12px] font-medium text-[#1D6E48]">{toast}</div>}
          {errorMsg && (
            <div className="flex items-center justify-between text-[12px] text-[#B42318]">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="text-[11px] underline">
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === 'simulator' ? (
          <WorkbenchView
            key={ws._id}
            embedded
            hideModeChooser
            initialBuildMode={ws.buildMode}
            mode="project"
            moduleId={module.moduleId}
            moduleLabel={`Module ${module.number} · ${ws.projectCode}`}
            title={ws.title}
            miniProject={module.miniProject}
            projectId={module.miniProject.projectId}
            projectBrief={module.miniProject.projectBrief}
            projectHints={module.miniProject.optionalHints}
            availableInventory={module.miniProject.availableInventory}
            initialComponents={ws.components.length > 0 ? ws.components : module.miniProject.initialScene.components}
            initialWires={ws.wires.length > 0 ? ws.wires : module.miniProject.initialScene.wires}
            requiresCode
            defaultCode={liveCode || module.miniProject.defaultCode}
            onCaptureScreenshot={handleCaptureScreenshot}
            onStateSnapshot={handleStateSnapshot}
            onBack={() => setTab('overview')}
          />
        ) : tab === 'code' ? (
          /* FULL-HEIGHT DEDICATED PROGRAMMING IDE */
          <div className="flex h-full min-h-0 overflow-hidden bg-[#181818] text-[#E8E8E2] cp-tab-panel">
            <aside className="hidden w-[220px] shrink-0 flex-col border-r border-[#2C2C2A] bg-[#1E1E1C] md:flex">
              <div className="flex items-center justify-between border-b border-[#2C2C2A] px-3 py-2.5">
                <span className="text-[11px] font-semibold text-[#E8E8E2]">Project Files</span>
                <button
                  type="button"
                  onClick={() => handleManualSave(true)}
                  className="text-[10.5px] text-[#B8B8B0] hover:text-white"
                >
                  + Rev v{ws.version + 1}
                </button>
              </div>
              <div className="px-2 py-2 space-y-0.5">
                <div className="flex items-center gap-1.5 bg-[#2A2A28] px-2.5 py-1.5 font-mono text-[11px] text-white">
                  <FileCode2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                  main.{liveLang === 'python' || liveLang === 'micropython' ? 'py' : 'cpp'}
                </div>
              </div>
              <div className="mt-3 border-t border-[#2C2C2A] px-3 py-2.5 flex-1 min-h-0 overflow-y-auto cp-scroll">
                <div className="text-[10.5px] font-semibold text-[#A0A098] mb-2">Saved Revisions</div>
                <div className="space-y-1.5">
                  {revisions.length === 0 ? (
                    <p className="text-[11px] text-[#7A7A74]">No saved revisions yet.</p>
                  ) : (
                    revisions.map((rev) => (
                      <div key={rev._id} className="border border-[#2C2C2A] bg-[#232321] p-2 text-[11px]">
                        <div className="flex items-center justify-between gap-1 font-medium text-[#E8E8E2]">
                          <span className="truncate">v{rev.revisionNumber} · {rev.label}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              const r = await projectApi.restoreRevision(ws._id, rev._id);
                              setWs(r.workspace);
                              setLiveCode(r.workspace.sourceCode);
                              flash(`Restored revision v${r.restoredRevision}.`);
                            }}
                            className="shrink-0 text-[10px] text-[#38BDF8] hover:underline"
                          >
                            Restore
                          </button>
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#8E8E88]">{rev.summary}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2C2A] bg-[#1E1E1C] px-4 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('simulator')}
                    className="flex items-center gap-1 border border-[#3A3A36] bg-[#262624] px-2.5 py-1 text-[11.5px] font-medium text-[#D4D4CC] hover:text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Simulator
                  </button>
                  <select
                    value={liveLang}
                    onChange={(e) => setLiveLang(e.target.value as typeof liveLang)}
                    className="border border-[#3A3A36] bg-[#262624] px-2.5 py-1 text-[11.5px] font-medium text-[#F2F2EE]"
                  >
                    <option value="arduino">Arduino C++ (.cpp)</option>
                    <option value="cpp">C++ (.cpp)</option>
                    <option value="python">Python (.py)</option>
                    <option value="micropython">MicroPython (.py)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCheckSyntax}
                    disabled={checkingCode}
                    className="flex items-center gap-1.5 bg-[#0284C7] px-3 py-1 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#0369A1] disabled:opacity-60"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {checkingCode ? 'Checking…' : 'Run Check'}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLiveCode(ws.defaultCode || module.miniProject.defaultCode)}
                    className="border border-[#3A3A36] bg-[#262624] px-2.5 py-1 text-[11.5px] text-[#D4D4CC] hover:text-white"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => handleManualSave(false)}
                    className="bg-white px-3 py-1 text-[11.5px] font-semibold text-[#141414] hover:bg-[#EEEEEB]"
                  >
                    Save Code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ext = liveLang === 'python' || liveLang === 'micropython' ? 'py' : 'cpp';
                      const blob = new Blob([liveCode], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `main.${ext}`;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      URL.revokeObjectURL(url);
                    }}
                    title="Download source file"
                    className="flex items-center gap-1 border border-[#3A3A36] bg-[#262624] px-2 py-1 text-[11.5px] text-[#D4D4CC] hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <Editor
                  height="100%"
                  theme="vs-dark"
                  language={liveLang === 'python' || liveLang === 'micropython' ? 'python' : 'cpp'}
                  value={liveCode}
                  onChange={(v) => setLiveCode(v ?? '')}
                  options={{ minimap: { enabled: false }, fontSize: 13.5, automaticLayout: true, padding: { top: 12 } }}
                />
              </div>
              <div className="max-h-[168px] shrink-0 overflow-y-auto border-t border-[#2C2C2A] bg-[#141414] px-4 py-2.5 font-mono text-[11.5px] cp-scroll">
                <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#9A9A92]">
                  <span>Console & Diagnostics</span>
                  <span>Simplified in-browser GPIO/Serial runner</span>
                </div>
                {syntaxCheck ? (
                  <div className={syntaxCheck.ok ? 'text-[#4ADE80]' : 'text-[#F87171]'}>
                    <div>{syntaxCheck.ok ? 'PASS: Structural syntax check passed.' : 'ERROR: Syntax issues detected.'}</div>
                    {syntaxCheck.errors.map((er) => (
                      <div key={er} className="mt-0.5 text-[#FCA5A5]">• {er}</div>
                    ))}
                    {syntaxCheck.warnings.map((w) => (
                      <div key={w} className="mt-0.5 text-[#FCD34D]">Warning: {w}</div>
                    ))}
                    <div className="mt-1 text-[10.5px] text-[#8E8E88]">{syntaxCheck.note}</div>
                  </div>
                ) : (
                  <div className="text-[#7A7A74]">Click Run Check to validate syntax, or open Simulator to run firmware live against your circuit.</div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="cp-scroll h-full overflow-y-auto p-6 cp-tab-panel">
            <div className="mx-auto max-w-[1160px] space-y-5">
              {/* TAB 1: OVERVIEW */}
              {tab === 'overview' && (
                <>
                  {latestSubmission && (
                    <div
                      className={`border p-4 ${
                        latestSubmission.status === 'APPROVED'
                          ? 'border-[#B6E2CA] bg-[#EFFAF4]'
                          : latestSubmission.status === 'CHANGES_REQUESTED' || latestSubmission.status === 'REJECTED'
                            ? 'border-[#F3C6C3] bg-[#FEF3F2]'
                            : 'border-[#C7A42E] bg-[#FBF7EB]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-mono text-[11px] font-bold">
                          Submission {latestSubmission.submissionCode} · {latestSubmission.status}
                          {typeof latestSubmission.totalScore === 'number' && ` · Score: ${latestSubmission.totalScore}/70`}
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab('submission')}
                          className="text-[11.5px] font-semibold underline"
                        >
                          View Details
                        </button>
                      </div>
                      {latestSubmission.reviewerFeedback && (
                        <p className="mt-1.5 text-[12.5px] text-[#3F3F3B]">
                          <strong>Reviewer Feedback:</strong> {latestSubmission.reviewerFeedback}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="border border-[#DCDCD6] bg-white p-5 md:col-span-2">
                      <div className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                        {ws.projectCode} · {ws.buildMode === 'guided' ? 'Guided Build' : 'Free Build'} · Revision v{ws.version}
                      </div>
                      <h2 className="mt-1 text-[24px] font-bold text-[#141414]">{ws.title}</h2>
                      <p className="mt-2 text-[13px] leading-relaxed text-[#3F3F3B]">
                        {ws.objective || module.miniProject.projectBrief}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setTab('simulator')}
                          className="bg-[#141414] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#2E2E2E]"
                        >
                          Open 3D Simulator
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('repository')}
                          className="border border-[#141414] px-4 py-2 text-[12px] font-semibold hover:bg-[#EEEEEB]"
                        >
                          Repository & Export
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('submission')}
                          className="border border-[#DCDCD6] bg-[#FAFAF8] px-4 py-2 text-[12px] font-medium hover:bg-[#EEEEEB]"
                        >
                          Go to Submission
                        </button>
                      </div>
                    </div>

                    <div className="border border-[#DCDCD6] bg-white p-5">
                      <div className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                        Submission Readiness
                      </div>
                      <div className="mt-2 text-[28px] font-bold tabular-nums">
                        {checklist.requiredPassed}/{checklist.requiredTotal}
                      </div>
                      <div className="mt-2 h-2 w-full bg-[#EEEEEB]">
                        <div
                          className="h-full bg-[#1D6E48]"
                          style={{
                            width: `${Math.round((checklist.requiredPassed / Math.max(1, checklist.requiredTotal)) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="mt-3 space-y-1 text-[11.5px] text-[#5C5C58]">
                        <div>Student: {user.name}</div>
                        <div>Components: {ws.components.length} · Wires: {ws.wires.length}</div>
                        <div>Screenshots: {screenshots.length} · Exports: {zipExports.length}</div>
                        {ws.githubRepoUrl && isSafeExternalUrl(ws.githubRepoUrl) && (
                          <a
                            href={ws.githubRepoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#141414] underline"
                          >
                            GitHub Repo <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border border-[#DCDCD6] bg-white p-5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase text-[#5C5C58]">
                      Required Milestones Checklist
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {checklist.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between border border-[#EEEEEB] px-3 py-2 text-[12px]">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className={`h-4 w-4 ${item.passed ? 'text-[#1D6E48]' : 'text-[#C2C2BA]'}`} />
                            <span className={item.passed ? 'text-[#141414]' : 'text-[#5C5C58]'}>
                              {item.label} {!item.required && <span className="text-[10px] text-[#8E8E88]">(Optional)</span>}
                            </span>
                          </div>
                          <span className="font-mono text-[10.5px] text-[#8E8E88]">{item.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 4: CIRCUIT / SYSTEM DESIGN */}
              {tab === 'circuit' && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="border border-[#DCDCD6] bg-white lg:col-span-2 flex flex-col">
                    <div className="flex items-center justify-between border-b border-[#EEEEEB] px-4 py-3">
                      <div>
                        <h2 className="text-[15px] font-bold text-[#141414]">Circuit Schematic Diagram</h2>
                        <p className="text-[11px] text-[#5C5C58]">Auto-generated from live simulator wiring</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center border border-[#DCDCD6] bg-[#FAFAF8]">
                          <button
                            type="button"
                            onClick={() => setCircuitZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
                            aria-label="Zoom out diagram"
                            className="p-1.5 text-[#5C5C58] hover:text-[#141414]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-2 font-mono text-[10.5px] tabular-nums text-[#141414]">
                            {Math.round(circuitZoom * 100)}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setCircuitZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
                            aria-label="Zoom in diagram"
                            className="p-1.5 text-[#5C5C58] hover:text-[#141414]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={loadRepo}
                          className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11px] font-medium hover:border-[#141414]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Refresh
                        </button>
                      </div>
                    </div>
                    <div className="cp-schematic-bg min-h-[380px] flex-1 overflow-auto p-6">
                      {circuitSvg ? (
                        <img
                          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(circuitSvg)}`}
                          alt="Auto-generated circuit schematic diagram"
                          style={{ transform: `scale(${circuitZoom})`, transformOrigin: 'top center' }}
                          className="mx-auto max-w-full transition-transform duration-150"
                        />
                      ) : (
                        <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-2 text-[12.5px] text-[#5C5C58]">
                          <span>{loadingRepo ? 'Generating schematic diagram…' : 'Open the Simulator tab to place components and wires.'}</span>
                          {!loadingRepo && (
                            <button
                              type="button"
                              onClick={() => setTab('simulator')}
                              className="border border-[#141414] bg-white px-3 py-1 text-[11.5px] font-semibold hover:bg-[#141414] hover:text-white"
                            >
                              Open Simulator
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <h3 className="text-[12px] font-semibold text-[#141414]">Electrical Summary</h3>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-[11.5px]">
                        <div>
                          <div className="text-[10.5px] text-[#5C5C58]">Source</div>
                          <div className="font-mono text-[15px] font-semibold tabular-nums">{String(ws.simulationResults?.['sourceVoltage'] ?? '—')} V</div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-[#5C5C58]">Current</div>
                          <div className="font-mono text-[15px] font-semibold tabular-nums">{String(ws.simulationResults?.['totalCurrentMa'] ?? '—')} mA</div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-[#5C5C58]">Connections</div>
                          <div className="font-mono text-[15px] font-semibold tabular-nums">{ws.wires.length}</div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-[#5C5C58]">Continuity</div>
                          <div className={`text-[13px] font-semibold ${ws.simulationResults?.['shortCircuitDetected'] ? 'text-[#B42318]' : ws.wires.some((w) => w.broken) ? 'text-[#855B14]' : 'text-[#1D6E48]'}`}>
                            {ws.simulationResults?.['shortCircuitDetected'] ? 'Short' : ws.wires.some((w) => w.broken) ? 'Open Break' : 'Clear'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <h3 className="text-[12px] font-semibold text-[#141414]">Wiring Netlist ({ws.wires.length})</h3>
                      <div className="mt-3 max-h-[300px] overflow-y-auto cp-scroll divide-y divide-[#EEEEEB]">
                        {ws.wires.map((w, idx) => (
                          <div key={w.id} className="py-2 text-[11.5px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-medium text-[#141414]">
                                {idx + 1}. {w.fromInstanceId}.{w.fromTerminalId} → {w.toInstanceId}.{w.toTerminalId}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[10.5px] text-[#5C5C58]">
                              {w.color} · {w.broken ? 'Open / Broken' : 'Connected'}
                            </div>
                          </div>
                        ))}
                        {ws.wires.length === 0 && (
                          <p className="py-4 text-center text-[12px] text-[#8E8E88]">No wires connected yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: COMPONENTS — Visual Hardware Library & BOM */}
              {tab === 'components' && (() => {
                const projectCatalogIds = Array.from(
                  new Set([
                    ...module.miniProject.availableInventory,
                    ...ws.components.map((c) => c.typeId),
                  ])
                );
                const categories = Array.from(
                  new Set(projectCatalogIds.map((id) => COMPONENT_CATALOG[id]?.category).filter(Boolean))
                );
                const visibleCatalog = projectCatalogIds
                  .map((id) => COMPONENT_CATALOG[id])
                  .filter(Boolean)
                  .filter((spec) => {
                    if (compCatFilter !== 'all' && spec.category !== compCatFilter) return false;
                    if (compSearch.trim()) {
                      const q = compSearch.toLowerCase();
                      return (
                        spec.name.toLowerCase().includes(q) ||
                        spec.shortName.toLowerCase().includes(q) ||
                        spec.summary.toLowerCase().includes(q) ||
                        spec.category.toLowerCase().includes(q)
                      );
                    }
                    return true;
                  });
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border border-[#DCDCD6] bg-white p-4">
                      <div>
                        <h2 className="text-[16px] font-bold text-[#141414]">Component Library & Bill of Materials</h2>
                        <p className="text-[12px] text-[#5C5C58]">
                          {projectCatalogIds.length} project parts · {ws.components.length} placed in assembly
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8E8E88]" />
                          <input
                            value={compSearch}
                            onChange={(e) => setCompSearch(e.target.value)}
                            placeholder="Search library…"
                            className="w-48 border border-[#DCDCD6] bg-[#FAFAF8] py-1.5 pl-8 pr-2.5 text-[12px] focus:border-[#141414] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setCompCatFilter('all')}
                          className={`px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                            compCatFilter === 'all' ? 'bg-[#141414] text-white' : 'bg-[#EEEEEB] text-[#5C5C58] hover:text-[#141414]'
                          }`}
                        >
                          All
                        </button>
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCompCatFilter(cat)}
                            className={`px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                              compCatFilter === cat ? 'bg-[#141414] text-white' : 'bg-[#EEEEEB] text-[#5C5C58] hover:text-[#141414]'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {visibleCatalog.map((spec) => {
                        const entry = getAssetEntry(spec.id);
                        const placedQty = ws.components.filter((c) => c.typeId === spec.id).length;
                        return (
                          <div key={spec.id} className="flex flex-col border border-[#DCDCD6] bg-white p-4 transition-colors hover:border-[#141414]">
                            <div className="flex items-start gap-3">
                              <ComponentThumbnail typeId={spec.id} alt={spec.shortName} className="h-14 w-16 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <div className="text-[10.5px] text-[#5C5C58]">{spec.category}</div>
                                <div className="truncate text-[13px] font-semibold text-[#141414]">{spec.shortName}</div>
                                <div className="mt-0.5 font-mono text-[10.5px] text-[#5C5C58] tabular-nums">
                                  Placed: {placedQty}
                                  {entry?.operatingVoltage && ` · ${entry.operatingVoltage.recommended}V`}
                                </div>
                              </div>
                            </div>
                            <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-[#5C5C58]">{spec.summary}</p>
                            <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EEEEEB] pt-3">
                              <span className="font-mono text-[10px] text-[#8E8E88]">{spec.terminals.length} pins</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectTypeId(spec.id)}
                                  className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
                                >
                                  <Info className="h-3 w-3" />
                                  Inspect 3D
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setTab('simulator')}
                                  className="bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
                                >
                                  Simulator
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {bomItems.length > 0 && (
                      <div className="border border-[#DCDCD6] bg-white p-5">
                        <h3 className="text-[13px] font-semibold text-[#141414]">Active Assembly Bill of Materials</h3>
                        <div className="mt-3 overflow-x-auto">
                          <table className="w-full text-left text-[12px]">
                            <thead>
                              <tr className="border-b border-[#DCDCD6] text-[10.5px] font-semibold text-[#5C5C58]">
                                <th className="py-2 pr-3">Component</th>
                                <th className="py-2 pr-3">Catalog Type</th>
                                <th className="py-2 pr-3">Qty</th>
                                <th className="py-2">Instances</th>
                              </tr>
                            </thead>
                            <tbody>
                              {bomItems.map((b) => (
                                <tr key={b.typeId} className="border-b border-[#EEEEEB]">
                                  <td className="py-2 pr-3 font-medium">{b.name}</td>
                                  <td className="py-2 pr-3 font-mono text-[11px] text-[#5C5C58]">{b.typeId}</td>
                                  <td className="py-2 pr-3 font-mono tabular-nums">{b.quantity}</td>
                                  <td className="py-2 font-mono text-[11px] text-[#8E8E88]">{b.instances.join(', ')}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* TAB 6: SIMULATION RESULTS */}
              {tab === 'simulation' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <div className="font-mono text-[10px] uppercase text-[#8E8E88]">Source Voltage</div>
                      <div className="mt-1 text-[22px] font-bold tabular-nums">
                        {String(ws.simulationResults?.['sourceVoltage'] ?? '—')} V
                      </div>
                    </div>
                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <div className="font-mono text-[10px] uppercase text-[#8E8E88]">Total Current</div>
                      <div className="mt-1 text-[22px] font-bold tabular-nums">
                        {String(ws.simulationResults?.['totalCurrentMa'] ?? '—')} mA
                      </div>
                    </div>
                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <div className="font-mono text-[10px] uppercase text-[#8E8E88]">Total Power</div>
                      <div className="mt-1 text-[22px] font-bold tabular-nums">
                        {String(ws.simulationResults?.['totalPowerMw'] ?? '—')} mW
                      </div>
                    </div>
                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <div className="font-mono text-[10px] uppercase text-[#8E8E88]">Short Circuit</div>
                      <div className="mt-1 text-[22px] font-bold">
                        {ws.simulationResults?.['shortCircuitDetected'] ? 'YES' : 'NO'}
                      </div>
                    </div>
                  </div>

                  <div className="border border-[#DCDCD6] bg-white p-5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase text-[#5C5C58]">Validation Test Report</h3>
                    <div className="mt-3 space-y-2">
                      {(ws.validationResults || []).map((r) => (
                        <div key={r.id} className="flex items-start justify-between border border-[#EEEEEB] px-3 py-2 text-[12px]">
                          <div>
                            <div className="font-semibold">{r.label}</div>
                            <div className="text-[11px] text-[#5C5C58]">{r.detail}</div>
                          </div>
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                              r.passed ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
                            }`}
                          >
                            {r.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                      ))}
                      {(ws.validationResults || []).length === 0 && (
                        <p className="text-[12px] text-[#8E8E88]">Run the simulator to populate live validation checks.</p>
                      )}
                    </div>
                  </div>

                  <div className="border border-[#DCDCD6] bg-white p-5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase text-[#5C5C58]">Serial Monitor Log</h3>
                    <pre className="mt-2 max-h-56 overflow-auto border border-[#EEEEEB] bg-[#141414] p-3 font-mono text-[11.5px] text-[#E8E8E2]">
                      {(ws.serialLogs || []).length > 0 ? ws.serialLogs.join('\n') : '// No serial output recorded yet.'}
                    </pre>
                  </div>
                </div>
              )}

              {/* TAB 7: DOCUMENTATION */}
              {tab === 'docs' && (
                <div className="space-y-4 border border-[#DCDCD6] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-3">
                    <div>
                      <h2 className="text-[16px] font-bold">Engineering Documentation</h2>
                      <p className="text-[12px] text-[#5C5C58]">
                        Auto-generate a 19-section README from your live circuit, BOM, simulation, and code, then edit freely.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDocsPreview((p) => !p)}
                        className="inline-flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-3 py-1.5 text-[12px] font-medium hover:border-[#141414]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {docsPreview ? 'Edit Mode' : 'Preview README'}
                      </button>
                      <button
                        type="button"
                        onClick={handleGenerateDocs}
                        disabled={generatingDocs}
                        className="border border-[#141414] px-3 py-1.5 text-[12px] font-semibold hover:bg-[#EEEEEB]"
                      >
                        {generatingDocs ? 'Generating…' : 'Auto-Generate from Simulator'}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveDocs}
                        className="bg-[#141414] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#2E2E2E]"
                      >
                        Save Docs
                      </button>
                    </div>
                  </div>

                  {docsPreview ? (
                    <pre className="max-h-[600px] overflow-auto border border-[#EEEEEB] bg-[#FAFAF8] p-5 font-sans text-[13px] leading-relaxed whitespace-pre-wrap text-[#141414]">
                      {String(docs.readme || 'No README generated yet. Click Auto-Generate from Simulator to draft documentation.')}
                    </pre>
                  ) : (
                    (
                      [
                        ['readme', 'README.md (19-Section Report)', 14],
                        ['architecture', 'System Architecture (docs/architecture.md)', 6],
                        ['workingPrinciple', 'Working Principle', 5],
                        ['challengesFaced', 'Challenges Faced', 4],
                        ['limitations', 'Limitations', 3],
                        ['futureImprovements', 'Future Improvements', 3],
                      ] as Array<[keyof ProjectDocumentationDTO, string, number]>
                    ).map(([key, label, rows]) => (
                      <div key={key}>
                        <label className="block font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">{label}</label>
                        <textarea
                          rows={rows}
                          value={String(docs[key] || '')}
                          onChange={(e) => setDocs((prev) => ({ ...prev, [key]: e.target.value }))}
                          className="mt-1 w-full border border-[#DCDCD6] bg-[#FAFAF8] p-3 font-mono text-[12px] outline-none focus:border-[#141414]"
                        />
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 8: EVIDENCE */}
              {tab === 'evidence' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="border border-[#DCDCD6] bg-white p-5">
                      <h2 className="text-[15px] font-bold">Capture or Upload Screenshots</h2>
                      <p className="mt-1 text-[12px] text-[#5C5C58]">
                        Use the <strong>Capture</strong> button inside the Simulator tab for a real WebGL 3D render, or upload PNG/JPEG/WebP.
                      </p>
                      <input
                        type="text"
                        placeholder="Optional caption"
                        value={captionInput}
                        onChange={(e) => setCaptionInput(e.target.value)}
                        className="mt-3 w-full border border-[#DCDCD6] px-3 py-1.5 text-[12px]"
                      />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setTab('simulator')}
                          className="flex items-center gap-1.5 bg-[#141414] px-3 py-1.5 text-[12px] font-semibold text-white"
                        >
                          <Camera className="h-3.5 w-3.5" /> Open Simulator to Capture
                        </button>
                        <label className="flex cursor-pointer items-center gap-1.5 border border-[#DCDCD6] px-3 py-1.5 text-[12px] font-medium hover:bg-[#EEEEEB]">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingMedia ? 'Uploading...' : 'Upload Image'}
                          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleImageFileUpload} />
                        </label>
                      </div>
                    </div>

                    <div className="border border-[#DCDCD6] bg-white p-5">
                      <h2 className="text-[15px] font-bold">Demonstration Video (Optional)</h2>
                      <p className="mt-1 text-[12px] text-[#5C5C58]">Upload MP4/WebM/MOV (max 50 MB) or save an external video link.</p>
                      <label className="mt-3 flex w-fit cursor-pointer items-center gap-1.5 border border-[#141414] px-3 py-1.5 text-[12px] font-semibold hover:bg-[#EEEEEB]">
                        <Video className="h-3.5 w-3.5" />
                        Upload Video File
                        <input type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={handleVideoFileUpload} />
                      </label>
                      <div className="mt-3 flex gap-2">
                        <input
                          type="url"
                          placeholder="https://youtu.be/..."
                          value={videoUrlDraft}
                          onChange={(e) => setVideoUrlDraft(e.target.value)}
                          className="flex-1 border border-[#DCDCD6] px-3 py-1.5 text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await projectApi.patchWorkspace(ws._id, {
                                submissionDraft: { ...ws.submissionDraft, videoUrl: videoUrlDraft },
                              });
                              setWs(res.workspace);
                              setChecklist(res.checklist);
                              flash('Video URL saved.');
                            } catch (err) {
                              setErrorMsg(err instanceof Error ? err.message : 'Invalid video URL.');
                            }
                          }}
                          className="border border-[#DCDCD6] px-3 py-1.5 text-[12px] font-medium hover:bg-[#EEEEEB]"
                        >
                          Save Link
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="border border-[#DCDCD6] bg-white p-5">
                    <h3 className="font-mono text-[11px] font-semibold uppercase text-[#5C5C58]">
                      Screenshots ({screenshots.length})
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                      {screenshots.map((sc) => (
                        <div key={sc._id} className="border border-[#DCDCD6] bg-[#FAFAF8]">
                          <div className="aspect-video overflow-hidden bg-[#EEEEEB]">
                            {previewUrls[sc._id] ? (
                              <img src={previewUrls[sc._id]} alt={sc.caption || sc.fileName} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center text-[11px] text-[#8E8E88]">Loading...</div>
                            )}
                          </div>
                          <div className="space-y-1.5 p-2.5 text-[11.5px]">
                            <div className="truncate font-medium">{sc.caption || sc.fileName}</div>
                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-1.5 text-[11px] text-[#5C5C58]">
                                <input
                                  type="checkbox"
                                  checked={sc.selectedForSubmission}
                                  onChange={async (e) => {
                                    const res = await projectApi.updateArtifact(sc._id, {
                                      selectedForSubmission: e.target.checked,
                                    });
                                    setArtifacts((prev) => prev.map((x) => (x._id === sc._id ? res.artifact : x)));
                                  }}
                                />
                                Include
                              </label>
                              <button
                                type="button"
                                onClick={async () => {
                                  await projectApi.deleteArtifact(sc._id);
                                  setArtifacts((prev) => prev.filter((x) => x._id !== sc._id));
                                }}
                                className="text-[#B42318]"
                                aria-label="Delete screenshot"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {screenshots.length === 0 && (
                        <p className="col-span-full text-[12px] text-[#8E8E88]">No screenshots captured yet.</p>
                      )}
                    </div>
                  </div>

                  {videos.length > 0 && (
                    <div className="border border-[#DCDCD6] bg-white p-5">
                      <h3 className="font-mono text-[11px] font-semibold uppercase text-[#5C5C58]">Uploaded Videos</h3>
                      <div className="mt-2 space-y-2">
                        {videos.map((v) => (
                          <div key={v._id} className="flex items-center justify-between border border-[#EEEEEB] px-3 py-2 text-[12px]">
                            <span>{v.fileName} ({formatBytes(v.sizeBytes)})</span>
                            <button type="button" onClick={() => handleDownloadArtifact(v)} className="underline">
                              Download
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 9: REPOSITORY, ZIP EXPORT & GITHUB OAUTH */}
              {tab === 'repository' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#DCDCD6] bg-white p-5">
                    <div>
                      <h2 className="text-[18px] font-bold">Repository Package & Export</h2>
                      <p className="mt-1 text-[12.5px] text-[#5C5C58]">
                        Generates a complete engineering repository including README, code, SVG diagram, BOM, reports, and saved screenshots.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportZip}
                      disabled={exportingZip}
                      className="flex items-center gap-2 bg-[#141414] px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#2E2E2E] disabled:opacity-60"
                    >
                      <Download className="h-4 w-4" />
                      {exportingZip ? 'Building ZIP...' : 'Export Complete Project'}
                    </button>
                  </div>

                  {/* GitHub OAuth Publish Card */}
                  <div className="border border-[#DCDCD6] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Github className="h-5 w-5" />
                        <div>
                          <h3 className="text-[14.5px] font-bold">Publish to GitHub</h3>
                          <p className="text-[11.5px] text-[#5C5C58]">
                            {ghStatus?.connected
                              ? `Connected as @${ghStatus.login}`
                              : ghStatus?.configured === false
                                ? 'Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Settings > Secrets to enable publishing.'
                                : 'Connect your GitHub account via OAuth popup to create or update a repository.'}
                          </p>
                        </div>
                      </div>
                      {ghStatus?.connected ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await projectApi.githubDisconnect();
                            refreshGitHub();
                          }}
                          className="border border-[#DCDCD6] px-3 py-1.5 text-[11.5px] hover:bg-[#EEEEEB]"
                        >
                          Disconnect
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={ghConnecting || ghStatus?.configured === false}
                          onClick={handleConnectGitHub}
                          className="border border-[#141414] px-3.5 py-1.5 text-[12px] font-semibold hover:bg-[#141414] hover:text-white disabled:opacity-50"
                        >
                          {ghConnecting ? 'Connecting...' : 'Connect GitHub'}
                        </button>
                      )}
                    </div>

                    {ghStatus?.connected && (
                      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EEEEEB] pt-4 md:grid-cols-3">
                        <input
                          type="text"
                          value={ghRepoName}
                          onChange={(e) => setGhRepoName(e.target.value)}
                          placeholder="repository-name"
                          className="border border-[#DCDCD6] px-3 py-1.5 text-[12px]"
                        />
                        <input
                          type="text"
                          value={ghCommitMsg}
                          onChange={(e) => setGhCommitMsg(e.target.value)}
                          placeholder="Commit message"
                          className="border border-[#DCDCD6] px-3 py-1.5 text-[12px]"
                        />
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1.5 text-[12px]">
                            <input type="checkbox" checked={ghPrivate} onChange={(e) => setGhPrivate(e.target.checked)} />
                            Private
                          </label>
                          <button
                            type="button"
                            disabled={ghPublishing}
                            onClick={handlePublishGitHub}
                            className="bg-[#141414] px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#2E2E2E]"
                          >
                            {ghPublishing ? 'Publishing...' : 'Push Repository'}
                          </button>
                        </div>
                      </div>
                    )}

                    {(ghResult || ws.githubRepoUrl) && (
                      <div className="mt-3 border border-[#B6E2CA] bg-[#EFFAF4] px-3 py-2 text-[12px] text-[#1D6E48]">
                        Published:{' '}
                        {isSafeExternalUrl(ghResult?.repoUrl || ws.githubRepoUrl) ? (
                          <a
                            href={ghResult?.repoUrl || ws.githubRepoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold underline"
                          >
                            {ghResult?.repoUrl || ws.githubRepoUrl}
                          </a>
                        ) : (
                          ws.githubRepoUrl
                        )}{' '}
                        {(ghResult?.commitSha || ws.githubLastCommitSha) && (
                          <span className="font-mono text-[11px]">
                            (SHA {(ghResult?.commitSha || ws.githubLastCommitSha || '').slice(0, 7)})
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* File tree & preview */}
                  <div className="grid grid-cols-1 border border-[#DCDCD6] bg-white md:grid-cols-3">
                    <div className="border-b border-[#DCDCD6] p-3 md:border-b-0 md:border-r">
                      <div className="mb-2 font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                        Repository Files ({repoFiles.length})
                      </div>
                      <div className="space-y-0.5">
                        {repoFiles.map((f) => (
                          <button
                            key={f.path}
                            type="button"
                            onClick={() => setSelectedRepoPath(f.path)}
                            className={`flex w-full items-center justify-between px-2 py-1.5 text-left font-mono text-[11px] ${
                              selectedRepoPath === f.path ? 'bg-[#141414] text-white' : 'hover:bg-[#F6F6F4]'
                            }`}
                          >
                            <span className="truncate">{f.path}</span>
                            <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="p-4 md:col-span-2">
                      {selectedRepoFile ? (
                        <>
                          <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px] text-[#5C5C58]">
                            <span>{selectedRepoFile.path} · {formatBytes(selectedRepoFile.sizeBytes)}</span>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(selectedRepoFile.content);
                                  setCopiedRepoFile(true);
                                  window.setTimeout(() => setCopiedRepoFile(false), 1800);
                                } catch {
                                  flash('Clipboard unavailable in this browser.');
                                }
                              }}
                              className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-white px-2 py-0.5 font-sans text-[10.5px] font-medium text-[#141414] hover:border-[#141414]"
                            >
                              {copiedRepoFile ? <Check className="h-3 w-3 text-[#1D6E48]" /> : <Copy className="h-3 w-3" />}
                              {copiedRepoFile ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <pre className="max-h-[420px] overflow-auto border border-[#EEEEEB] bg-[#FAFAF8] p-3 font-mono text-[11.5px] leading-relaxed">
                            {selectedRepoFile.content}
                          </pre>
                        </>
                      ) : (
                        <p className="text-[12px] text-[#8E8E88]">Select a file to preview.</p>
                      )}
                    </div>
                  </div>

                  {zipExports.length > 0 && (
                    <div className="border border-[#DCDCD6] bg-white p-5">
                      <h3 className="font-mono text-[11px] font-semibold uppercase text-[#5C5C58]">Export History</h3>
                      <div className="mt-2 space-y-2">
                        {zipExports.map((z) => (
                          <div key={z._id} className="flex flex-wrap items-center justify-between gap-2 border border-[#EEEEEB] px-3 py-2 text-[12px]">
                            <div>
                              <span className="font-mono font-semibold">{z.fileName}</span>{' '}
                              <span className="text-[#8E8E88]">({formatBytes(z.sizeBytes)})</span>
                              <div className="font-mono text-[10px] text-[#8E8E88]">SHA-256: {z.sha256.slice(0, 16)}…</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDownloadArtifact(z)}
                              className="flex items-center gap-1 border border-[#DCDCD6] px-2.5 py-1 text-[11.5px] hover:bg-[#EEEEEB]"
                            >
                              <Download className="h-3.5 w-3.5" /> Download ZIP
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 10: SUBMISSION */}
              {tab === 'submission' && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="space-y-4 border border-[#DCDCD6] bg-white p-5 lg:col-span-2">
                    <h2 className="text-[18px] font-bold">
                      {canResubmit ? 'Resubmit New Revision' : 'Submit Mini Project for Review'}
                    </h2>

                    {isLockedSubmitted && (
                      <div className="border border-[#C7A42E] bg-[#FBF7EB] px-3 py-2 text-[12px] text-[#6E4B10]">
                        Your submission <strong>{latestSubmission?.submissionCode}</strong> is currently{' '}
                        <strong>{latestSubmission?.status}</strong>. Duplicate submissions are blocked until review completes.
                      </div>
                    )}

                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11.5px] font-semibold">Project Summary (required, ≥10 chars)</label>
                        <textarea
                          rows={2}
                          value={subSummary}
                          onChange={(e) => setSubSummary(e.target.value)}
                          placeholder="Concise summary of what you built and validated..."
                          className="mt-1 w-full border border-[#DCDCD6] px-3 py-2 text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold">Engineering Description</label>
                        <textarea
                          rows={3}
                          value={subDesc}
                          onChange={(e) => setSubDesc(e.target.value)}
                          className="mt-1 w-full border border-[#DCDCD6] px-3 py-2 text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold">Technologies Used (comma-separated)</label>
                        <input
                          type="text"
                          value={subTechs}
                          onChange={(e) => setSubTechs(e.target.value)}
                          className="mt-1 w-full border border-[#DCDCD6] px-3 py-2 text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold">Challenges Faced & Debugging</label>
                        <textarea
                          rows={2}
                          value={subChallenges}
                          onChange={(e) => setSubChallenges(e.target.value)}
                          className="mt-1 w-full border border-[#DCDCD6] px-3 py-2 text-[12.5px]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-semibold">Future Improvements</label>
                        <textarea
                          rows={2}
                          value={subFuture}
                          onChange={(e) => setSubFuture(e.target.value)}
                          className="mt-1 w-full border border-[#DCDCD6] px-3 py-2 text-[12.5px]"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await projectApi.patchWorkspace(ws._id, {
                              submissionDraft: {
                                summary: subSummary,
                                description: subDesc,
                                technologiesUsed: subTechs.split(',').map((s) => s.trim()).filter(Boolean),
                                challengesFaced: subChallenges,
                                futureImprovements: subFuture,
                                videoUrl: videoUrlDraft,
                              },
                            });
                            setWs(res.workspace);
                            setChecklist(res.checklist);
                            flash('Submission draft saved.');
                          }}
                          className="border border-[#DCDCD6] px-3.5 py-2 text-[12px] font-medium hover:bg-[#EEEEEB]"
                        >
                          Save Draft
                        </button>
                      </div>

                      <label className="flex items-start gap-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[12px]">
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={subConfirm}
                          onChange={(e) => setSubConfirm(e.target.checked)}
                        />
                        <span>
                          I confirm this circuit, source code, documentation, and captured evidence are my own work and ready for evaluation.
                        </span>
                      </label>

                      <button
                        type="button"
                        disabled={submitting || !subConfirm || isLockedSubmitted}
                        onClick={handleSubmitProject}
                        className="flex items-center gap-2 bg-[#141414] px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#2E2E2E] disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" />
                        {submitting ? 'Submitting...' : canResubmit ? 'Resubmit New Revision' : 'Submit Project'}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <h3 className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">Readiness Checklist</h3>
                      <div className="mt-2.5 space-y-1.5 text-[11.5px]">
                        {checklist.items.map((it) => (
                          <div key={it.id} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5">
                              <CheckCircle2 className={`h-3.5 w-3.5 ${it.passed ? 'text-[#1D6E48]' : 'text-[#C2C2BA]'}`} />
                              <span className={it.passed ? '' : 'text-[#5C5C58]'}>{it.label}</span>
                            </span>
                            <span className="font-mono text-[10px] text-[#8E8E88]">{it.required ? 'REQ' : 'OPT'}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border border-[#DCDCD6] bg-white p-4">
                      <h3 className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">Submission History</h3>
                      <div className="mt-2.5 space-y-2">
                        {submissions.length === 0 ? (
                          <p className="text-[11.5px] text-[#8E8E88]">No submissions yet.</p>
                        ) : (
                          submissions.map((s) => (
                            <div key={s._id} className="border border-[#EEEEEB] bg-[#FAFAF8] p-2.5 text-[11.5px]">
                              <div className="flex items-center justify-between font-mono font-semibold">
                                <span>{s.submissionCode || `Rev ${s.revisionNumber}`}</span>
                                <span>{s.status}</span>
                              </div>
                              {typeof s.totalScore === 'number' && <div className="mt-0.5">Score: {s.totalScore}/70</div>}
                              {s.reviewerFeedback && (
                                <div className="mt-1 text-[#3F3F3B]">
                                  <FileText className="mr-1 inline h-3 w-3" />
                                  {s.reviewerFeedback}
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3D Component Preview Modal triggered from Components Library */}
      {inspectTypeId && (
        <ComponentInspector
          modal
          typeId={inspectTypeId}
          placedComponents={ws.components}
          onClose={() => setInspectTypeId(null)}
        />
      )}

      {/* In-app unsaved-changes confirmation modal (only shown if auto-save fails on Back) */}
      {showUnsavedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/45 px-4">
          <div className="w-full max-w-md border border-[#DCDCD6] bg-white p-6 shadow-xl">
            <h2 className="text-[17px] font-bold text-[#141414]">Unsaved Changes Could Not Sync</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-[#5C5C58]">
              We couldn&apos;t save your latest edits to the project draft. You can stay to retry saving, or leave and discard those unsynced changes.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedModal(false);
                  onBack();
                }}
                className="border border-[#DCDCD6] bg-white px-3.5 py-2 text-[12px] font-medium text-[#B42318] hover:bg-[#FEF3F2]"
              >
                Discard & Leave
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedModal(false);
                  void handleBackClick();
                }}
                className="bg-[#141414] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E]"
              >
                Stay & Retry Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
