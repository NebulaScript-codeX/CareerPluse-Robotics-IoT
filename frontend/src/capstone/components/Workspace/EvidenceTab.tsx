import { Camera, FileSpreadsheet, Terminal, Trash2 } from 'lucide-react';
import { CapstoneProjectState } from '../../types/studio';
import { formatDate, formatTime } from '../../utils/cn';

interface EvidenceTabProps {
  project: CapstoneProjectState;
  onCaptureScreenshot: () => void;
  onCaptureTelemetry: () => void;
  onCaptureLogs: () => void;
  onDeleteEvidence: (id: string) => void;
}

export function EvidenceTab({
  project,
  onCaptureScreenshot,
  onCaptureTelemetry,
  onCaptureLogs,
  onDeleteEvidence,
}: EvidenceTabProps) {
  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E7E7E5]">
        <div>
          <p className="text-xs text-[#686868] mb-1">Verification Artifacts</p>
          <h1 className="font-display text-2xl font-bold text-[#171717]">Project Evidence</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCaptureScreenshot}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F2B705] hover:bg-[#DFA600] text-[#171717] text-xs font-semibold cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Capture 3D Viewport
          </button>
          <button
            type="button"
            onClick={onCaptureTelemetry}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Save Telemetry Snapshot
          </button>
          <button
            type="button"
            onClick={onCaptureLogs}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#E7E7E5] bg-white text-xs font-medium text-[#171717] hover:bg-[#F0F0ED] cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5" />
            Save Console Log
          </button>
        </div>
      </div>

      {project.evidence.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E7E7E5] rounded-lg p-12 text-center space-y-2">
          <p className="text-sm font-medium text-[#171717]">No evidence captured yet</p>
          <p className="text-xs text-[#686868] max-w-md mx-auto">
            Capture live 3D simulation screenshots, telemetry snapshots, or console traces. All evidence items are bundled into your exported capstone repository ZIP.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {project.evidence.map((ev) => (
            <article
              key={ev.id}
              className="bg-white border border-[#E7E7E5] rounded-lg overflow-hidden flex flex-col"
            >
              {ev.type === 'screenshot' && ev.dataUrl ? (
                <div className="h-44 bg-[#F0F0ED] border-b border-[#E7E7E5] overflow-hidden">
                  <img
                    src={ev.dataUrl}
                    alt={ev.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-32 bg-[#F7F7F5] border-b border-[#E7E7E5] p-3.5 font-mono text-[11px] text-[#686868] overflow-hidden whitespace-pre-wrap">
                  {ev.payloadSummary || ev.description}
                </div>
              )}

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#686868] font-mono">
                    {ev.type} · {formatDate(ev.createdAt)} {formatTime(ev.createdAt)}
                  </p>
                  <h3 className="text-sm font-semibold text-[#171717] mt-1">{ev.title}</h3>
                  <p className="text-xs text-[#686868] mt-1">{ev.description}</p>
                </div>

                <div className="pt-2 border-t border-[#E7E7E5] flex items-center justify-between">
                  <span className="text-[11px] text-[#686868]">Milestone: {ev.milestoneId}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteEvidence(ev.id)}
                    className="text-[#686868] hover:text-[#DC2626] p-1 rounded cursor-pointer"
                    title="Delete evidence"
                    aria-label="Delete evidence"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
