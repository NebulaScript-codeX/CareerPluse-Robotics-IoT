import { useState } from 'react';
import { CheckCircle2, XCircle, CircleDashed, Play, RotateCcw, FileDown } from 'lucide-react';
import { CapstoneProjectState } from '../../types/studio';
import { formatTime } from '../../utils/cn';

interface TestingTabProps {
  project: CapstoneProjectState;
  onRunValidation: () => void;
  onResetValidation: () => void;
  onExportPdf: () => Promise<void>;
}

export function TestingTab({
  project,
  onRunValidation,
  onResetValidation,
  onExportPdf,
}: TestingTabProps) {
  const [exporting, setExporting] = useState(false);
  const passed = project.tests.filter((t) => t.status === 'PASS').length;
  const failed = project.tests.filter((t) => t.status === 'FAIL').length;

  const handleExport = async () => {
    setExporting(true);
    try {
      await onExportPdf();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">Transparent Engineering Validation</p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">Testing &amp; Validation Suite</h1>
          <p className="text-xs text-[#686868] mt-1">
            Tests evaluate your actual live simulation state and configuration. Projects are never auto-passed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5" />
            {exporting ? 'Exporting...' : 'Export PDF Report'}
          </button>
          <button
            type="button"
            onClick={onResetValidation}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onRunValidation}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#F2B705] hover:bg-[#DFA600] text-[#171717] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Run Validation Checks
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E7E5] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#686868]">Passed</p>
          <p className="font-mono text-2xl font-semibold text-[#16A34A] tabular-nums">{passed}</p>
        </div>
        <div className="bg-white border border-[#E7E7E5] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#686868]">Failed</p>
          <p className="font-mono text-2xl font-semibold text-[#DC2626] tabular-nums">{failed}</p>
        </div>
        <div className="bg-white border border-[#E7E7E5] rounded-lg px-4 py-3.5">
          <p className="text-xs text-[#686868]">Not Tested</p>
          <p className="font-mono text-2xl font-semibold text-[#171717] tabular-nums">
            {project.tests.length - passed - failed}
          </p>
        </div>
      </div>

      {/* Test Cases List */}
      <div className="bg-white border border-[#E7E7E5] rounded-lg divide-y divide-[#E7E7E5]">
        {project.tests.map((t) => (
          <div key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {t.status === 'PASS' ? (
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              ) : t.status === 'FAIL' ? (
                <XCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
              ) : (
                <CircleDashed className="w-5 h-5 text-[#A3A39E] shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <h3 className="font-display text-sm font-semibold text-[#171717]">{t.title}</h3>
                <p className="text-xs text-[#686868] leading-relaxed">{t.description}</p>
                <p className="text-[11px] font-mono text-[#686868]">
                  Criterion: <span className="text-[#171717]">{t.criterion}</span>
                </p>
                {t.details && (
                  <p
                    className={`text-xs pt-1 ${
                      t.status === 'PASS' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                    }`}
                  >
                    {t.details}
                    {t.measuredValue ? ` (Measured: ${t.measuredValue})` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="sm:text-right shrink-0 space-y-1">
              <span
                className={`text-xs font-mono font-semibold ${
                  t.status === 'PASS'
                    ? 'text-[#16A34A]'
                    : t.status === 'FAIL'
                    ? 'text-[#DC2626]'
                    : 'text-[#686868]'
                }`}
              >
                {t.status}
              </span>
              {t.lastRunAt && (
                <p className="text-[11px] font-mono text-[#686868] tabular-nums">
                  {formatTime(t.lastRunAt)}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
