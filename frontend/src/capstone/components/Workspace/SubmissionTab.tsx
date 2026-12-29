import { useState, useMemo } from 'react';
import { Award, CheckCircle2, Download, FileCode, FileDown, Folder, History, MessageSquare, Send } from 'lucide-react';
import { CapstoneProjectState, StudentProfile } from '../../types/studio';
import { buildRepositoryFiles, downloadCapstoneZip } from '../../services/exportService';
import { formatDate, formatTime } from '../../utils/cn';

interface SubmissionTabProps {
  project: CapstoneProjectState;
  student: StudentProfile;
  onSubmitProject: (note: string) => void;
  onOpenCertificate: () => void;
  onExportPdf: () => Promise<void>;
}

export function SubmissionTab({
  project,
  student,
  onSubmitProject,
  onOpenCertificate,
  onExportPdf,
}: SubmissionTabProps) {
  const files = useMemo(() => buildRepositoryFiles(project, student), [project, student]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || 'README.md');
  const [note, setNote] = useState(project.submissionNote || '');
  const [exporting, setExporting] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const selectedFile = files.find((f) => f.path === selectedPath) || files[0];
  const allTestsPassed = project.tests.every((t) => t.status === 'PASS');

  const handleDownload = async () => {
    setExporting(true);
    try {
      await downloadCapstoneZip(project, student);
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await onExportPdf();
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">Repository Export &amp; Final Submission</p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">
            {project.id}-capstone Repository
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCertificate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-[#B48600]" />
            Certificate
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exportingPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5" />
            {exportingPdf ? 'Generating PDF...' : 'Export PDF Report'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#171717] text-white text-xs font-medium hover:bg-[#2a2a2a] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#F2B705]" />
            {exporting ? 'Building ZIP...' : 'Download Project ZIP'}
          </button>
        </div>
      </div>

      {/* Repository Explorer */}
      <div className="bg-white border border-[#E7E7E5] rounded-lg overflow-hidden grid lg:grid-cols-12 min-h-[380px]">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E7E7E5] bg-[#F7F7F5] p-3 space-y-1">
          <div className="px-2.5 py-1.5 flex items-center gap-2 text-xs font-semibold text-[#171717]">
            <Folder className="w-3.5 h-3.5 text-[#F2B705]" />
            <span>{project.id}-capstone/</span>
          </div>
          {files.map((f) => (
            <button
              key={f.path}
              type="button"
              onClick={() => setSelectedPath(f.path)}
              className={`w-full px-3 py-1.5 rounded text-left text-xs font-mono flex items-center gap-2 transition-colors cursor-pointer ${
                selectedPath === f.path
                  ? 'bg-white text-[#171717] border border-[#E7E7E5] font-medium'
                  : 'text-[#686868] hover:text-[#171717] hover:bg-white/60'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{f.path}</span>
            </button>
          ))}
        </div>
        <div className="lg:col-span-8 flex flex-col min-w-0">
          <div className="px-4 py-2 border-b border-[#E7E7E5] text-xs font-mono text-[#686868] bg-white">
            {selectedFile.path}
          </div>
          <pre className="p-4 text-xs font-mono leading-relaxed text-[#171717] bg-[#FCFCFA] overflow-auto flex-1 max-h-[420px]">
            {selectedFile.content}
          </pre>
        </div>
      </div>

      {/* Reviewer Feedback Banner */}
      {(project.reviewComments?.length ?? 0) > 0 && (
        <div className="bg-white border border-[#E7E7E5] rounded-lg p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#171717]">
            <span className="inline-flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#B48600]" />
              Reviewer Feedback ({project.status})
            </span>
            <span className="font-mono text-[11px] text-[#686868]">
              {project.reviewComments!.length} comment{project.reviewComments!.length === 1 ? '' : 's'}
            </span>
          </div>
          <div className="divide-y divide-[#E7E7E5]">
            {project.reviewComments!.slice(0, 4).map((c) => (
              <div key={c.id} className="py-2 text-xs">
                <span className="font-medium text-[#171717]">{c.section}:</span>{' '}
                <span className="text-[#686868]">{c.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Submission Panel */}
      <div className="bg-white border border-[#E7E7E5] rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[#171717]">
            {project.status === 'Changes Requested'
              ? 'Resubmit Capstone Revision (Prototype Demo)'
              : 'Submit Capstone Revision (Prototype Demo)'}
          </h2>
          <span
            className={`text-xs font-medium inline-flex items-center gap-1.5 ${
              allTestsPassed ? 'text-[#16A34A]' : 'text-[#B48600]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {allTestsPassed
              ? 'All validation checks passed'
              : 'Complete Testing tab validation checks before submission'}
          </span>
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder="Summarize changes, tested scenarios, or notes for the reviewer..."
          className="w-full p-3 rounded-md bg-[#F7F7F5] border border-[#E7E7E5] text-sm text-[#171717] focus:outline-none focus:border-[#171717]"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#686868]">
            Each submission freezes a revision snapshot locally. GitHub publishing is not connected in this prototype.
          </p>
          <button
            type="button"
            disabled={!allTestsPassed}
            onClick={() => onSubmitProject(note)}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-md bg-[#F2B705] hover:bg-[#DFA600] text-[#171717] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Send className="w-3.5 h-3.5" />
            {project.status === 'Changes Requested'
              ? 'Submit New Revision'
              : project.status === 'Submitted' || project.status === 'Resubmitted'
              ? 'Submit Updated Revision'
              : 'Submit Validated Capstone'}
          </button>
        </div>
      </div>

      {/* Immutable Submission Revisions History */}
      {(project.revisions?.length ?? 0) > 0 && (
        <div className="bg-white border border-[#E7E7E5] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E7E7E5] flex items-center gap-2 text-xs font-semibold text-[#171717]">
            <History className="w-4 h-4 text-[#686868]" />
            <span>Submission Revision History ({project.revisions!.length})</span>
          </div>
          <div className="divide-y divide-[#E7E7E5]">
            {project.revisions!.map((rev) => (
              <div key={rev.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#171717]">
                    Revision v{rev.version} ·{' '}
                    <span
                      className={
                        rev.status === 'Approved'
                          ? 'text-[#16A34A]'
                          : rev.status === 'Changes Requested'
                          ? 'text-[#DC2626]'
                          : 'text-[#B48600]'
                      }
                    >
                      {rev.status}
                    </span>
                  </p>
                  <p className="text-[#686868]">{rev.note || 'No submission note.'}</p>
                  {rev.reviewerFeedback && (
                    <p className="text-[#171717] pt-0.5">
                      Reviewer: {rev.reviewerFeedback}
                    </p>
                  )}
                </div>
                <div className="text-[11px] font-mono text-[#686868] tabular-nums sm:text-right shrink-0">
                  <p>Tests {rev.passedTests}/{rev.totalTests} · Evidence {rev.evidenceCount}</p>
                  <p>{formatDate(rev.submittedAt)} {formatTime(rev.submittedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
