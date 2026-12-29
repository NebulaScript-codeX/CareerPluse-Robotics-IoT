import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import {
  CapstoneId,
  CapstoneProjectState,
  ReviewCriterionScore,
  StudioState,
} from '../types/studio';
import { formatDate, formatTime } from '../utils/cn';

const DEFAULT_RUBRIC: ReviewCriterionScore[] = [
  { id: 'problem', label: 'Problem Understanding', score: 4, maxScore: 5, comment: '' },
  { id: 'design', label: 'System Design', score: 4, maxScore: 5, comment: '' },
  { id: 'implementation', label: 'Engineering Implementation', score: 4, maxScore: 5, comment: '' },
  { id: 'code', label: 'Code Quality', score: 4, maxScore: 5, comment: '' },
  { id: 'simulation', label: 'Simulation Behavior', score: 4, maxScore: 5, comment: '' },
  { id: 'testing', label: 'Testing & Validation', score: 4, maxScore: 5, comment: '' },
  { id: 'documentation', label: 'Documentation', score: 4, maxScore: 5, comment: '' },
  { id: 'explanation', label: 'Technical Explanation', score: 4, maxScore: 5, comment: '' },
];

interface ReviewerWorkspaceProps {
  state: StudioState;
  onBack: () => void;
  onOpenProjectWorkspace: (id: CapstoneId) => void;
  onReviewDecision: (
    capstoneId: CapstoneId,
    decision: 'Under Review' | 'Changes Requested' | 'Approved',
    feedback: string,
    rubric: ReviewCriterionScore[],
    sectionComment?: { section: string; message: string }
  ) => void;
}

export function ReviewerWorkspace({
  state,
  onBack,
  onOpenProjectWorkspace,
  onReviewDecision,
}: ReviewerWorkspaceProps) {
  const projects = (['warehouse', 'agriculture', 'factory'] as CapstoneId[]).map(
    (id) => state.projects[id]
  );
  const [selectedId, setSelectedId] = useState<CapstoneId>(projects[0].id);
  const selected: CapstoneProjectState = state.projects[selectedId];

  const [rubric, setRubric] = useState<ReviewCriterionScore[]>(() =>
    selected.latestRubric?.length ? selected.latestRubric : DEFAULT_RUBRIC
  );
  const [overallFeedback, setOverallFeedback] = useState('');
  const [commentSection, setCommentSection] = useState('System Design');
  const [commentText, setCommentText] = useState('');

  const handleSelectProject = (id: CapstoneId) => {
    setSelectedId(id);
    const next = state.projects[id];
    setRubric(next.latestRubric?.length ? next.latestRubric : DEFAULT_RUBRIC);
    setOverallFeedback('');
    setCommentText('');
  };

  const totalScore = useMemo(
    () => rubric.reduce((acc, r) => acc + r.score, 0),
    [rubric]
  );
  const maxScore = useMemo(
    () => rubric.reduce((acc, r) => acc + r.maxScore, 0),
    [rubric]
  );

  const revisions = selected.revisions || [];
  const latestRev = revisions[0];

  const submitDecision = (
    decision: 'Under Review' | 'Changes Requested' | 'Approved'
  ) => {
    onReviewDecision(
      selected.id,
      decision,
      overallFeedback.trim() ||
        (decision === 'Approved'
          ? 'Approved all rubric criteria in prototype review.'
          : decision === 'Changes Requested'
          ? 'Please address reviewer comments and resubmit a new revision.'
          : 'Revision moved into active review.'),
      rubric,
      commentText.trim()
        ? { section: commentSection, message: commentText.trim() }
        : undefined
    );
    setCommentText('');
    setOverallFeedback('');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141413] flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-white/95 text-[#141413] border-b border-[#E5E3DC]">
        <div className="max-w-[1400px] h-full mx-auto px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52524C] hover:text-[#141413] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Project Hub
            </button>
            <span className="text-[#E5E3DC]">/</span>
            <BrandLogo compact showText />
          </div>
          <span className="text-xs font-medium text-[#9A7200]">
            Demo Reviewer Role (Client-Side Prototype)
          </span>
        </div>
      </header>

      <main className="max-w-[1440px] w-full mx-auto px-5 py-7 flex-1 space-y-5">
        <div className="bg-[#FFFBEA] border border-[#F2B705]/60 px-4 py-2.5 text-xs text-[#141413] flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#B48600] shrink-0 mt-0.5" />
          <p>
            <strong>Prototype Role Notice:</strong> This Reviewer Workspace operates locally inside the browser using demo state. Real reviewer authorization and immutable submission storage require a connected backend API.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-5">
          {/* Left Queue */}
          <aside className="lg:col-span-4 space-y-2.5">
            <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#141413]">
              Capstone Submission Queue
            </h2>
            <div className="bg-white border border-[#DCDCD7] divide-y divide-[#EAEAE6]">
              {projects.map((p) => {
                const active = p.id === selectedId;
                const revs = p.revisions?.length ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProject(p.id)}
                    className={`w-full text-left p-4 space-y-1 transition-colors cursor-pointer ${
                      active ? 'bg-[#F2B705]/15' : 'hover:bg-[#FAFAF8]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#666660]">{p.code}</span>
                      <span
                        className={
                          p.status === 'Approved'
                            ? 'text-[#15803D] font-semibold'
                            : p.status === 'Changes Requested'
                            ? 'text-[#B91C1C] font-semibold'
                            : 'text-[#B48600] font-medium'
                        }
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-[#141413]">
                      {p.title}
                    </p>
                    <p className="text-xs text-[#666660]">
                      {state.student.name} · {revs} revision{revs === 1 ? '' : 's'}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Evaluation Detail */}
          <section className="lg:col-span-8 space-y-5">
            <div className="bg-white border border-[#DCDCD7] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#EAEAE6]">
                <div>
                  <p className="text-[11px] font-mono text-[#666660]">
                    {selected.code} · Status: {selected.status}
                  </p>
                  <h1 className="font-display text-xl font-bold text-[#141413] mt-0.5">
                    {selected.title}
                  </h1>
                  <p className="text-xs text-[#666660] mt-1">
                    {state.student.name} ({state.student.email}) · {state.student.program}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenProjectWorkspace(selected.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#DCDCD7] bg-[#FAFAF8] text-xs font-medium text-[#141413] hover:border-[#141413] cursor-pointer shrink-0 transition-colors"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  Inspect in Workspace
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#DCDCD7] divide-y sm:divide-y-0 sm:divide-x divide-[#DCDCD7] bg-[#FAFAF8] text-xs font-mono tabular-nums">
                <div className="p-3">
                  <span className="text-[#666660] block font-sans text-[11px]">Validation</span>
                  <span className="font-semibold text-[#141413]">
                    {selected.tests.filter((t) => t.status === 'PASS').length}/{selected.tests.length} PASS
                  </span>
                </div>
                <div className="p-3">
                  <span className="text-[#666660] block font-sans text-[11px]">Stages</span>
                  <span className="font-semibold text-[#141413]">
                    {selected.milestones.filter((m) => m.completed).length}/{selected.milestones.length}
                  </span>
                </div>
                <div className="p-3">
                  <span className="text-[#666660] block font-sans text-[11px]">Evidence</span>
                  <span className="font-semibold text-[#141413]">{selected.evidence.length} items</span>
                </div>
                <div className="p-3">
                  <span className="text-[#666660] block font-sans text-[11px]">Report Sections</span>
                  <span className="font-semibold text-[#141413]">{selected.docSections.length}</span>
                </div>
              </div>

              {latestRev && (
                <div className="p-3.5 bg-[#FAFAF8] border border-[#DCDCD7] text-xs space-y-1">
                  <p className="font-semibold text-[#141413]">
                    Latest Revision v{latestRev.version} · {formatDate(latestRev.submittedAt)} {formatTime(latestRev.submittedAt)}
                  </p>
                  <p className="text-[#666660]">{latestRev.note || 'No submission note provided.'}</p>
                </div>
              )}
            </div>

            {/* 8-Criterion Evaluation Rubric */}
            <div className="bg-white border border-[#DCDCD7] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-[#141413]" />
                  <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-[#141413]">
                    Structured Evaluation Rubric (8 Criteria)
                  </h2>
                </div>
                <span className="font-mono text-sm font-semibold text-[#141413] tabular-nums">
                  {totalScore}/{maxScore}
                </span>
              </div>

              <div className="divide-y divide-[#EAEAE6]">
                {rubric.map((r, idx) => (
                  <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-xs font-medium text-[#141413]">{r.label}</span>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={r.maxScore}
                        step={1}
                        value={r.score}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          setRubric((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, score: v } : item))
                          );
                        }}
                        className="w-28 accent-[#F2B705] cursor-pointer"
                      />
                      <span className="font-mono text-xs w-8 text-right tabular-nums text-[#141413]">
                        {r.score}/{r.maxScore}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#EAEAE6]">
                <label className="block space-y-1">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#666660]">
                    Overall Reviewer Feedback
                  </span>
                  <textarea
                    value={overallFeedback}
                    onChange={(e) => setOverallFeedback(e.target.value)}
                    rows={3}
                    placeholder="Summarize technical strengths, simulation observations, or required fixes..."
                    className="w-full p-3 bg-[#F4F4F1] border border-[#DCDCD7] text-xs text-[#141413] focus:outline-none focus:border-[#141413]"
                  />
                </label>

                <div className="grid sm:grid-cols-3 gap-2">
                  <select
                    value={commentSection}
                    onChange={(e) => setCommentSection(e.target.value)}
                    className="h-9 px-2.5 bg-[#F4F4F1] border border-[#DCDCD7] text-xs"
                  >
                    <option>System Design</option>
                    <option>Code Quality</option>
                    <option>Simulation Behavior</option>
                    <option>Testing &amp; Validation</option>
                    <option>Documentation</option>
                  </select>
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Optional section-specific comment..."
                    className="sm:col-span-2 h-9 px-3 bg-[#F4F4F1] border border-[#DCDCD7] text-xs focus:outline-none focus:border-[#141413]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => submitDecision('Under Review')}
                    className="px-3.5 py-2 border border-[#DCDCD7] bg-white text-xs font-medium text-[#141413] hover:border-[#141413] cursor-pointer transition-colors"
                  >
                    Mark Under Review
                  </button>
                  <button
                    type="button"
                    onClick={() => submitDecision('Changes Requested')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#B91C1C]/40 bg-[#FEE2E2] text-xs font-semibold text-[#991B1B] hover:bg-[#FECACA] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Request Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => submitDecision('Approved')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2C29] cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#F2B705]" />
                    Approve Capstone
                  </button>
                </div>
              </div>
            </div>

            {/* Section Comments History */}
            {(selected.reviewComments?.length ?? 0) > 0 && (
              <div className="bg-white border border-[#DCDCD7] p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#141413]">
                  <MessageSquare className="w-3.5 h-3.5 text-[#666660]" />
                  <span>Recorded Review Comments</span>
                </div>
                <div className="divide-y divide-[#EAEAE6]">
                  {selected.reviewComments!.map((c) => (
                    <div key={c.id} className="py-2.5 text-xs space-y-0.5">
                      <div className="flex items-center justify-between text-[11px] text-[#666660]">
                        <span className="font-medium text-[#141413]">
                          {c.section} · {c.author}
                        </span>
                        <span className="font-mono tabular-nums">{formatDate(c.createdAt)}</span>
                      </div>
                      <p className="text-[#666660]">{c.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
