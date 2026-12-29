import { useState } from 'react';
import { FileDown, ListTree, Printer, Save, RefreshCw } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { CapstoneProjectState, StudentProfile } from '../../types/studio';
import { formatDate } from '../../utils/cn';

interface DocumentationTabProps {
  project: CapstoneProjectState;
  student: StudentProfile;
  onUpdateSection: (sectionId: string, content: string) => void;
  onRegenerateSummary: () => void;
  onExportPdf: () => Promise<void>;
  onExpand22Sections?: () => void;
}

export function DocumentationTab({
  project,
  student,
  onUpdateSection,
  onRegenerateSummary,
  onExportPdf,
  onExpand22Sections,
}: DocumentationTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [exporting, setExporting] = useState(false);

  const completedCount = project.docSections.filter(
    (s) => !s.content.startsWith('[Student input required]') && s.content.trim().length > 20
  ).length;
  const completionPct = Math.round(
    (completedCount / Math.max(1, project.docSections.length)) * 100
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExportPdf();
    } finally {
      setExporting(false);
    }
  };

  const startEdit = (id: string, content: string) => {
    setEditingId(id);
    setDraft(content);
  };

  const commitEdit = (id: string) => {
    onUpdateSection(id, draft);
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">Technical Report Workspace</p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">Project Documentation</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onExpand22Sections && project.docSections.length < 22 && (
            <button
              type="button"
              onClick={onExpand22Sections}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F2B705]/20 transition-colors cursor-pointer"
            >
              <ListTree className="w-3.5 h-3.5" />
              22-Section Report Template
            </button>
          )}
          <button
            type="button"
            onClick={onRegenerateSummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Data
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#171717] text-white text-xs font-medium hover:bg-[#2a2a2a] transition-colors cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5 text-[#F2B705]" />
            {exporting ? 'Generating PDF...' : 'Export PDF Report'}
          </button>
        </div>
      </div>

      {/* Branded Document Sheet */}
      <div className="print-area bg-white border border-[#E7E7E5] rounded-lg p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E7E7E5]">
          <BrandLogo showText subtitle />
          <div className="sm:text-right text-xs text-[#686868] space-y-0.5">
            <p className="font-medium text-[#171717]">{project.code} — Technical Report</p>
            <p>Author: {student.name}</p>
            <p>Updated: {formatDate(project.lastUpdated)}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#171717]">{project.title}</h2>
            <p className="text-sm text-[#686868]">{project.category} · Status: {project.status}</p>
          </div>
          <div className="text-xs font-mono text-[#686868] tabular-nums">
            Report Completion: <strong className="text-[#171717]">{completedCount}/{project.docSections.length} ({completionPct}%)</strong>
          </div>
        </div>

        {/* Table of Contents */}
        <div className="no-print p-4 rounded-md bg-[#F7F7F5] border border-[#E7E7E5] space-y-2">
          <p className="text-[11px] font-semibold text-[#171717]">Table of Contents</p>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]">
            {project.docSections.map((s) => (
              <a
                key={s.id}
                href={`#doc-${s.id}`}
                className="text-[#686868] hover:text-[#171717] transition-colors"
              >
                {s.title}
              </a>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {project.docSections.map((sec) => {
            const isEditing = editingId === sec.id;
            return (
              <section id={`doc-${sec.id}`} key={sec.id} className="space-y-2 pb-6 border-b border-[#E7E7E5] last:border-b-0 last:pb-0 scroll-mt-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-base font-semibold text-[#171717]">{sec.title}</h3>
                    <p className="text-[11px] text-[#686868]">
                      {sec.origin === 'generated'
                        ? 'Auto-generated from project state'
                        : 'Manual student engineering note'}
                    </p>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => startEdit(sec.id, sec.content)}
                      className="no-print text-xs font-medium text-[#171717] hover:text-[#B48600] cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      rows={5}
                      className="w-full p-3 rounded-md bg-[#F7F7F5] border border-[#E7E7E5] text-sm text-[#171717] leading-relaxed focus:outline-none focus:border-[#171717]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => commitEdit(sec.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#F2B705] hover:bg-[#DFA600] text-[#171717] text-xs font-semibold cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save Section
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded border border-[#E7E7E5] text-xs text-[#686868] hover:text-[#171717] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#171717]/85 leading-relaxed whitespace-pre-line">
                    {sec.content}
                  </p>
                )}
              </section>
            );
          })}
        </div>

        {/* Live Test Results Snapshot embedded in report */}
        <div className="pt-4 border-t border-[#E7E7E5] space-y-2">
          <h3 className="font-display text-sm font-semibold text-[#171717]">
            Attached Validation Snapshot
          </h3>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            {project.tests.map((t) => (
              <div key={t.id} className="p-3 rounded-md bg-[#F7F7F5] border border-[#E7E7E5]">
                <p className="font-medium text-[#171717]">{t.title}</p>
                <p className="font-mono mt-1 text-[#686868]">{t.status}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
