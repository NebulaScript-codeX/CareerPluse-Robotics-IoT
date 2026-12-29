import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  projectApi,
  type AuthUser,
  type ProjectArtifactDTO,
  type ProjectReviewDTO,
  type ProjectSubmissionDTO,
} from '../lib/projectApi';

const CRITERIA = [
  { key: 'circuitDesign', label: 'Circuit Design & Safety' },
  { key: 'codeQuality', label: 'Code Quality & Structure' },
  { key: 'simulationAccuracy', label: 'Simulation & Validation Accuracy' },
  { key: 'documentationQuality', label: 'Documentation Quality (README/Docs)' },
  { key: 'evidenceCompleteness', label: 'Evidence Completeness (Screenshots/Video)' },
  { key: 'repositoryStructure', label: 'Repository Structure & Artifacts' },
  { key: 'engineeringExplanation', label: 'Engineering Explanation' },
] as const;

function isSafeUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

interface ReviewerDashboardProps {
  user: AuthUser;
  onBack: () => void;
}

export function ReviewerDashboard({ user, onBack }: ReviewerDashboardProps) {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [items, setItems] = useState<ProjectSubmissionDTO[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    submission: ProjectSubmissionDTO;
    artifacts: ProjectArtifactDTO[];
    reviews: ProjectReviewDTO[];
    circuitSvg: string;
  } | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [loadingList, setLoadingList] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [scores, setScores] = useState<Record<string, number>>(() =>
    Object.fromEntries(CRITERIA.map((c) => [c.key, 8]))
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await projectApi.listReviewerSubmissions(statusFilter || undefined);
      setItems(res.submissions);
      if (!selectedId && res.submissions.length > 0) {
        setSelectedId(res.submissions[0]._id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load submissions.');
    } finally {
      setLoadingList(false);
    }
  }, [statusFilter, selectedId]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    setNotice(null);
    setError(null);
    projectApi
      .getSubmissionDetail(selectedId)
      .then((res) => {
        setDetail(res);
        setFeedback(res.submission.reviewerFeedback || '');
        const lastReview = res.reviews[0];
        if (lastReview?.scores) {
          setScores({
            ...Object.fromEntries(CRITERIA.map((c) => [c.key, 0])),
            ...lastReview.scores,
          });
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load submission details.'))
      .finally(() => setLoadingDetail(false));
  }, [selectedId]);

  useEffect(() => {
    if (!detail) return;
    const screens = detail.artifacts.filter((a) => a.kind === 'screenshot');
    screens.forEach((sc) => {
      if (previewUrls[sc._id]) return;
      projectApi
        .fetchAuthorizedBlob(projectApi.downloadUrl(sc._id))
        .then((blob) => {
          const url = URL.createObjectURL(blob);
          setPreviewUrls((prev) => ({ ...prev, [sc._id]: url }));
        })
        .catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail]);

  const totalScore = CRITERIA.reduce((sum, c) => sum + (Number(scores[c.key]) || 0), 0);

  const handleDecision = async (decision: 'UNDER_REVIEW' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED') => {
    if (!selectedId) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await projectApi.reviewSubmission(selectedId, { decision, scores, feedback });
      setDetail((prev) => (prev ? { ...prev, submission: res.submission, reviews: [res.review, ...prev.reviews] } : prev));
      setItems((prev) => prev.map((x) => (x._id === selectedId ? res.submission : x)));
      setNotice(`Saved decision: ${decision} (${res.review.totalScore}/70).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (art: ProjectArtifactDTO) => {
    const blob = await projectApi.fetchAuthorizedBlob(projectApi.downloadUrl(art._id));
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = art.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F6F4] text-[#141414]">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#DCDCD6] bg-white px-5">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414]">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <span className="h-4 w-px bg-[#DCDCD6]" />
          <ShieldCheck className="h-4 w-4 text-[#141414]" />
          <h1 className="text-[13.5px] font-bold">Reviewer & Evaluation Console</h1>
        </div>
        <div className="flex items-center gap-3 text-[11.5px] text-[#5C5C58]">
          <span>{user.name} ({user.role})</span>
          <button
            type="button"
            onClick={loadList}
            className="flex items-center gap-1 border border-[#DCDCD6] px-2.5 py-1 text-[11px] hover:bg-[#EEEEEB]"
          >
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left queue */}
        <aside className="flex w-[320px] shrink-0 flex-col border-r border-[#DCDCD6] bg-white">
          <div className="border-b border-[#DCDCD6] p-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1.5 text-[12px]"
            >
              <option value="">All Statuses</option>
              <option value="SUBMITTED">SUBMITTED</option>
              <option value="UNDER_REVIEW">UNDER_REVIEW</option>
              <option value="CHANGES_REQUESTED">CHANGES_REQUESTED</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
              <option value="completed">completed (legacy)</option>
            </select>
          </div>
          <div className="cp-scroll flex-1 overflow-y-auto">
            {loadingList ? (
              <div className="p-4 text-[12px] text-[#8E8E88]">Loading submissions...</div>
            ) : items.length === 0 ? (
              <div className="p-4 text-[12px] text-[#8E8E88]">No submissions found.</div>
            ) : (
              items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setSelectedId(item._id)}
                  className={`block w-full border-b border-[#EEEEEB] p-3.5 text-left ${
                    selectedId === item._id ? 'bg-[#F6F6F4]' : 'hover:bg-[#FAFAF8]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-semibold">
                    <span>{item.submissionCode || `M${item.moduleId}`}</span>
                    <span className="border border-[#DCDCD6] bg-white px-1.5 py-0.5">{item.status}</span>
                  </div>
                  <div className="mt-1 truncate text-[13px] font-semibold">{item.projectTitle || `Module ${item.moduleId} Project`}</div>
                  <div className="mt-0.5 text-[11px] text-[#5C5C58]">
                    {item.studentName || item.studentId} · v{item.revisionNumber || 1}
                    {typeof item.totalScore === 'number' ? ` · ${item.totalScore}/70` : ''}
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Right inspector */}
        <main className="cp-scroll flex-1 overflow-y-auto p-6">
          {error && (
            <div className="mb-4 border border-[#F3C6C3] bg-[#FEF3F2] px-3 py-2 text-[12px] text-[#B42318]">{error}</div>
          )}
          {notice && (
            <div className="mb-4 flex items-center gap-2 border border-[#B6E2CA] bg-[#EFFAF4] px-3 py-2 text-[12px] text-[#1D6E48]">
              <CheckCircle2 className="h-4 w-4" />
              {notice}
            </div>
          )}

          {loadingDetail ? (
            <div className="text-[13px] text-[#8E8E88]">Loading submission details...</div>
          ) : !detail ? (
            <div className="text-[13px] text-[#8E8E88]">Select a submission from the left queue to review.</div>
          ) : (
            <div className="mx-auto max-w-[960px] space-y-5">
              <div className="border border-[#DCDCD6] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10.5px] font-semibold text-[#5C5C58]">
                      {detail.submission.submissionCode || detail.submission._id} · Module {detail.submission.moduleId} · Revision v{detail.submission.revisionNumber || 1}
                    </div>
                    <h2 className="mt-1 text-[22px] font-bold">{detail.submission.projectTitle || 'Mini Project Submission'}</h2>
                    <div className="mt-1 text-[12.5px] text-[#5C5C58]">
                      Student: <strong>{detail.submission.studentName || detail.submission.studentId}</strong>
                      {detail.submission.studentEmail ? ` (${detail.submission.studentEmail})` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detail.submission.githubRepoUrl && isSafeUrl(detail.submission.githubRepoUrl) && (
                      <a
                        href={detail.submission.githubRepoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 border border-[#141414] px-3 py-1.5 text-[11.5px] font-medium hover:bg-[#EEEEEB]"
                      >
                        GitHub Repo <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {detail.submission.videoUrl && isSafeUrl(detail.submission.videoUrl) && (
                      <a
                        href={detail.submission.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 border border-[#DCDCD6] px-3 py-1.5 text-[11.5px] font-medium hover:bg-[#EEEEEB]"
                      >
                        Demo Video <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
                {detail.submission.summary && (
                  <p className="mt-3 border-t border-[#EEEEEB] pt-3 text-[13px] text-[#3F3F3B]">{detail.submission.summary}</p>
                )}
              </div>

              {/* Artifacts & Circuit */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="border border-[#DCDCD6] bg-white p-4">
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">Circuit Schematic (SVG)</h3>
                  {detail.circuitSvg ? (
                    <img
                      src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(detail.circuitSvg)}`}
                      alt="Submitted circuit diagram"
                      className="mt-2 w-full border border-[#EEEEEB]"
                    />
                  ) : (
                    <p className="mt-2 text-[12px] text-[#8E8E88]">No schematic available.</p>
                  )}
                </div>

                <div className="border border-[#DCDCD6] bg-white p-4">
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">Source Code Snapshot</h3>
                  <pre className="mt-2 max-h-[260px] overflow-auto border border-[#EEEEEB] bg-[#FAFAF8] p-3 font-mono text-[11px]">
                    {detail.submission.sourceCodeSnapshot || '// Empty'}
                  </pre>
                </div>
              </div>

              {/* Screenshots & Downloads */}
              <div className="border border-[#DCDCD6] bg-white p-4">
                <h3 className="font-mono text-[10.5px] font-semibold uppercase text-[#5C5C58]">
                  Evidence & Exports ({detail.artifacts.length})
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {detail.artifacts
                    .filter((a) => a.kind === 'screenshot')
                    .map((sc) => (
                      <div key={sc._id} className="border border-[#EEEEEB]">
                        {previewUrls[sc._id] ? (
                          <img src={previewUrls[sc._id]} alt={sc.caption || sc.fileName} className="aspect-video w-full object-cover" />
                        ) : (
                          <div className="flex aspect-video items-center justify-center bg-[#F6F6F4] text-[10px]">Loading</div>
                        )}
                      </div>
                    ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {detail.artifacts
                    .filter((a) => a.kind === 'zip_export' || a.kind === 'video')
                    .map((art) => (
                      <button
                        key={art._id}
                        type="button"
                        onClick={() => handleDownload(art)}
                        className="flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5 text-[11.5px] hover:bg-[#EEEEEB]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {art.fileName}
                      </button>
                    ))}
                </div>
              </div>

              {/* 7-Criteria Scoring Rubric */}
              <div className="border border-[#141414] bg-white p-5">
                <div className="flex items-center justify-between border-b border-[#EEEEEB] pb-3">
                  <h3 className="text-[15px] font-bold">Evaluation Rubric (0–10 each)</h3>
                  <div className="font-mono text-[18px] font-bold tabular-nums">{totalScore} / 70</div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {CRITERIA.map((c) => (
                    <div key={c.key} className="flex items-center justify-between gap-3 border border-[#EEEEEB] px-3 py-2 text-[12px]">
                      <span>{c.label}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={10}
                          value={scores[c.key] ?? 0}
                          onChange={(e) => setScores((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))}
                          className="w-24"
                        />
                        <span className="w-6 text-right font-mono font-bold">{scores[c.key] ?? 0}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <label className="block text-[11.5px] font-semibold">Reviewer Feedback</label>
                  <textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Specific strengths, wiring/code notes, and revision instructions if needed..."
                    className="mt-1 w-full border border-[#DCDCD6] px-3 py-2 text-[12.5px]"
                  />
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('UNDER_REVIEW')}
                    className="border border-[#DCDCD6] px-3.5 py-2 text-[12px] font-semibold hover:bg-[#EEEEEB]"
                  >
                    Mark Under Review
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('CHANGES_REQUESTED')}
                    className="border border-[#C7A42E] bg-[#FBF7EB] px-3.5 py-2 text-[12px] font-semibold text-[#855B14]"
                  >
                    Request Changes
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('REJECTED')}
                    className="border border-[#F3C6C3] bg-[#FEF3F2] px-3.5 py-2 text-[12px] font-semibold text-[#B42318]"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDecision('APPROVED')}
                    className="bg-[#1D6E48] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#175B3B]"
                  >
                    Approve
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
