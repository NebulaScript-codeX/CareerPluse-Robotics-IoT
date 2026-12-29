import { useState } from 'react';
import { ScanSearch } from 'lucide-react';
import type { AssessmentHintTier } from '../types/platform';

interface HintConsoleProps {
  hints: AssessmentHintTier[];
  revealedCount: number;
  onRequestNextHint: () => void;
}

export function HintConsole({ hints, revealedCount, onRequestNextHint }: HintConsoleProps) {
  const [scanning, setScanning] = useState(false);

  const handleReveal = () => {
    if (revealedCount >= hints.length || scanning) return;
    setScanning(true);
    window.setTimeout(() => {
      onRequestNextHint();
      setScanning(false);
    }, 360);
  };

  const nextHint = hints[revealedCount];
  const penaltyUsed = hints.slice(0, revealedCount).reduce((s, h) => s + h.penaltyPoints, 0);

  return (
    <div className="border border-[#DCDCD6] bg-[#FAFAF8]">
      <div className="flex items-center justify-between border-b border-[#DCDCD6] px-3 py-2">
        <div className="flex items-center gap-2">
          <ScanSearch className="h-3.5 w-3.5 text-[#141414]" />
          <span className="text-[11px] font-semibold text-[#141414]">Diagnostic Hint Console</span>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-[#5C5C58]">
          {revealedCount}/{hints.length} used{penaltyUsed > 0 ? ` · −${penaltyUsed} pts` : ''}
        </span>
      </div>

      <div className="p-3 space-y-2.5">
        {revealedCount === 0 && !scanning && (
          <p className="text-[11.5px] leading-relaxed text-[#5C5C58]">
            Progressive hints provide conceptual clues and diagnostic prompts without revealing final answers.
          </p>
        )}

        {scanning && (
          <div className="border border-[#DCDCD6] bg-white px-3 py-2 font-mono text-[11px] text-[#5C5C58]">
            Running circuit principle scan...
          </div>
        )}

        {hints.slice(0, revealedCount).map((hint) => (
          <div key={hint.level} className="border border-[#DCDCD6] bg-white p-2.5 cp-panel-enter">
            <div className="flex items-center justify-between text-[10px] font-medium text-[#5C5C58]">
              <span>
                Hint {hint.level} · {hint.title}
              </span>
              <span className="font-mono tabular-nums">−{hint.penaltyPoints} pts</span>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-[#141414]">{hint.clue}</p>
          </div>
        ))}

        {nextHint ? (
          <button
            onClick={handleReveal}
            disabled={scanning}
            className="w-full border border-[#141414] bg-white px-3 py-1.5 text-[11px] font-medium text-[#141414] transition-colors hover:bg-[#141414] hover:text-white disabled:opacity-50"
          >
            Run Diagnostic Hint {nextHint.level} (−{nextHint.penaltyPoints} pts)
          </button>
        ) : (
          <div className="text-center font-mono text-[10px] text-[#5C5C58]">
            All progressive hints revealed for this challenge.
          </div>
        )}
      </div>
    </div>
  );
}
