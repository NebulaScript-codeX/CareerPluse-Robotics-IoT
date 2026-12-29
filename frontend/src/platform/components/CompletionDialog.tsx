import { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Wrench,
  X,
} from 'lucide-react';
import type { LabCompletionStatus, ValidationRuleResult } from '../types/platform';

interface CompletionDialogProps {
  kind: 'practical' | 'project' | 'environment';
  variant: 'completed' | 'incomplete';
  status?: LabCompletionStatus;
  progressPercent?: number;
  title: string;
  label: string;
  completedAt?: string;
  rules: ValidationRuleResult[];
  failedValidations?: ValidationRuleResult[];
  completedObjectives?: { id: string; label: string; detail: string; category?: string }[];
  pendingObjectives?: { id: string; label: string; detail: string; category?: string }[];
  nextAction?: { hint: 'inventory' | 'wire' | 'code' | 'run' | 'verify'; label: string; detail: string };
  completedStepCount: number;
  totalStepCount: number;
  skills?: string[];
  milestones?: string[];
  nextActivityLabel?: string;
  onContinueNext?: () => void;
  onKeepExploring: () => void;
  onExitLab?: () => void;
  onJumpToTask?: (taskHint: 'inventory' | 'wire' | 'code' | 'run') => void;
}

function guessTaskHint(rule: { id: string; label: string; detail: string }): 'inventory' | 'wire' | 'code' | 'run' {
  const txt = `${rule.id} ${rule.label} ${rule.detail}`.toLowerCase();
  if (txt.includes('code') || txt.includes('compile') || txt.includes('pwm') || txt.includes('serial') || txt.includes('analog')) {
    return 'code';
  }
  if (txt.includes('wire') || txt.includes('short') || txt.includes('polarity') || txt.includes('repair')) {
    return 'wire';
  }
  if (txt.includes('run') || txt.includes('sim') || txt.includes('lit') || txt.includes('output') || txt.includes('telemetry')) {
    return 'run';
  }
  return 'inventory';
}

export function CompletionDialog({
  kind,
  variant,
  status,
  progressPercent,
  title,
  label,
  completedAt,
  rules,
  failedValidations,
  completedObjectives,
  pendingObjectives,
  nextAction,
  completedStepCount,
  totalStepCount,
  skills = [],
  milestones = [],
  nextActivityLabel,
  onContinueNext,
  onKeepExploring,
  onExitLab,
  onJumpToTask,
}: CompletionDialogProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onKeepExploring();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onKeepExploring]);

  const isProject = kind === 'project';
  const isEnv = kind === 'environment';
  const passedRules = rules.filter((r) => r.passed);
  const failedRules = failedValidations ?? rules.filter((r) => !r.passed);
  const completedItems = completedObjectives ?? [];
  const pendingItems = pendingObjectives ?? [];
  const rawPct =
    typeof progressPercent === 'number'
      ? progressPercent
      : rules.length
        ? Math.round((passedRules.length / rules.length) * 100)
        : 0;
  // Never display 100% while mandatory objectives or validations remain pending
  const pct =
    variant === 'incomplete' && (pendingItems.length > 0 || failedRules.length > 0)
      ? Math.min(99, rawPct)
      : rawPct;
  const formattedDate = completedAt
    ? new Date(completedAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  if (variant === 'incomplete') {
    const firstPending = pendingItems[0] ?? failedRules[0];
    const hintTarget = firstPending ? guessTaskHint(firstPending) : 'wire';
    const hintLabel =
      hintTarget === 'code'
        ? 'Open Code Editor'
        : hintTarget === 'wire'
          ? 'Inspect Circuit Wiring'
          : hintTarget === 'run'
            ? 'Run Simulation'
            : 'Open Component Inventory';

    const statusBadge = status === 'VALIDATING' ? 'VALIDATING' : 'IN PROGRESS';

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Lab progress and requirements"
        onClick={(e) => {
          if (e.target === e.currentTarget) onKeepExploring();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[90vh] overflow-y-auto border border-[#DCDCD6] bg-white shadow-2xl"
        >
          <div className="flex items-start justify-between border-b border-[#EEEEEB] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#FBF7EB] text-[#9A7A17]">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="border border-[#E5D6B2] bg-[#FBF7EB] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#855B14]">
                    {statusBadge} · {pct}%
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#5C5C58]">
                    {isProject ? 'Project Verification Pending' : 'Lab Verification Pending'}
                  </span>
                </div>
                <h2 className="mt-1 text-[16px] font-bold text-[#141414]">
                  Mandatory requirements not yet satisfied
                </h2>
              </div>
            </div>
            <button
              onClick={onKeepExploring}
              aria-label="Close"
              className="p-1 text-[#8E8E88] hover:bg-[#F2F2EE] hover:text-[#141414]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 px-5 py-4">
            <p className="text-[12.5px] leading-relaxed text-[#3F3F3B]">
              <strong>{title}</strong> remains <strong>IN PROGRESS ({pct}%)</strong>. Complete every pending mission
              step, validation rule, and simulation check to verify completion.
            </p>

            {/* Accurate mandatory progress bar */}
            <div className="space-y-1">
              <div className="flex justify-between font-mono text-[10px] text-[#5C5C58]">
                <span>Checklist: {completedStepCount}/{totalStepCount} steps</span>
                <span>{passedRules.length}/{rules.length} validations passing</span>
              </div>
              <div className="h-1.5 w-full bg-[#E3E3DC]">
                <div className="h-full bg-[#C7A42E] transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {nextAction && (
              <div className="border border-[#BAE6FD] bg-[#F0F9FF] px-3 py-2 text-[11.5px] text-[#0C4A6E]">
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.05em] text-[#0369A1]">
                  Next Recommended Action
                </span>
                <div className="mt-0.5 font-semibold text-[#141414]">{nextAction.label}</div>
                <div className="text-[11px] text-[#3F3F3B]">{nextAction.detail}</div>
              </div>
            )}

            {completedItems.length > 0 && (
              <div className="space-y-1">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#1D6E48]">
                  Completed ({completedItems.length})
                </div>
                <div className="cp-scroll max-h-24 space-y-1 overflow-y-auto pr-1">
                  {completedItems.map((item) => (
                    <div key={`done-${item.category ?? 'obj'}-${item.id}`} className="flex items-center gap-2 border border-[#D7ECDF] bg-[#F5FBF7] px-2 py-1 text-[11px]">
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[#1D6E48]" />
                      <span className="font-medium text-[#1D6E48]">{item.label}</span>
                      <span className="ml-auto font-mono text-[9px] text-[#5C5C58]">{item.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {pendingItems.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                  Pending Objectives ({pendingItems.length})
                </div>
                <div className="cp-scroll max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {pendingItems.map((item) => (
                    <div key={`${item.category ?? 'obj'}-${item.id}`} className="flex items-start gap-2.5 border border-[#E5D6B2] bg-[#FBF9F2] p-2">
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C7A42E]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11.5px] font-semibold text-[#141414]">{item.label}</span>
                          {item.category && (
                            <span className="font-mono text-[9px] uppercase text-[#855B14]">{item.category}</span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5C5C58]">{item.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {rules.length > 0 && (
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                  Live Validation Status
                </div>
                <div className="cp-scroll max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {rules.map((r) => (
                    <div
                      key={r.id}
                      className={`flex items-start gap-2.5 border p-2 ${
                        r.passed
                          ? 'border-[#D7ECDF] bg-[#F5FBF7]'
                          : 'border-[#F3C6C3] bg-[#FEF3F2]'
                      }`}
                    >
                      {r.passed ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B42318]" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11.5px] font-semibold ${r.passed ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                            {r.label}
                          </span>
                          <span className="font-mono text-[9.5px] uppercase text-[#5C5C58]">
                            {r.passed ? 'Passed' : 'Failed'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#5C5C58]">{r.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEEEEB] pt-3">
              <div className="flex items-center gap-2">
                {onExitLab && (
                  <button
                    type="button"
                    onClick={onExitLab}
                    className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#5C5C58] hover:bg-[#F2F2EE] hover:text-[#141414]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                )}
                <span className="font-mono text-[10.5px] text-[#5C5C58]">
                  Complete all mandatory checks to verify
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onKeepExploring}
                  className="border border-[#DCDCD6] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#5C5C58] hover:bg-[#F2F2EE] hover:text-[#141414]"
                >
                  Close
                </button>
                {onJumpToTask && firstPending && (
                  <button
                    type="button"
                    onClick={() => onJumpToTask(hintTarget)}
                    className="flex items-center gap-1.5 bg-[#141414] px-3.5 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    {hintLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lab completion summary"
      onClick={(e) => {
        if (e.target === e.currentTarget) onKeepExploring();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-[#141414] bg-white shadow-2xl"
      >
        {/* Crisp top accent band */}
        <div className="h-1 w-full bg-[#1D6E48]" />

        <div className="flex items-start justify-between gap-4 border-b border-[#EEEEEB] px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 border border-[#B6E2CA] bg-[#EFFAF4] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#1D6E48]">
                <CheckCircle2 className="h-3 w-3" />
                COMPLETED · 100%
              </span>
              <span className="font-mono text-[10.5px] text-[#5C5C58]">{label}</span>
            </div>
            <h2 className="mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#141414]">
              {isProject
                ? 'PROJECT VERIFICATION PASSED'
                : isEnv
                  ? 'ENVIRONMENT BUILD VERIFIED'
                  : 'LAB VERIFIED & COMPLETED'}
            </h2>
            <p className="mt-0.5 text-[13.5px] font-medium text-[#3F3F3B]">{title}</p>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-2">
            <button
              type="button"
              onClick={onKeepExploring}
              aria-label="Close modal"
              className="border border-[#DCDCD6] bg-white p-1.5 text-[#5C5C58] hover:bg-[#F2F2EE] hover:text-[#141414]"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1 text-[10.5px] text-[#8E8E88]">
              <Clock className="h-3 w-3" />
              {formattedDate}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 px-6 py-5 md:grid-cols-2">
          {/* Performance Summary & Validation Results */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#EEEEEB] pb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                Validation Evidence
              </span>
              <span className="font-mono text-[10.5px] font-semibold text-[#1D6E48]">
                {passedRules.length}/{rules.length} passed
              </span>
            </div>
            <div className="space-y-1.5">
              {rules.map((r) => (
                <div key={r.id} className="flex items-start gap-2 text-[11.5px]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                  <div>
                    <div className="font-medium text-[#141414]">{r.label}</div>
                    <div className="text-[10.5px] text-[#5C5C58]">{r.detail}</div>
                  </div>
                </div>
              ))}
            </div>

            {totalStepCount > 0 && (
              <div className="border-t border-[#EEEEEB] pt-2.5 text-[11px] text-[#5C5C58]">
                Mission checklist: <strong className="font-mono text-[#141414]">{completedStepCount}/{totalStepCount}</strong> mandatory steps verified
              </div>
            )}
          </div>

          {/* Skills / Milestones */}
          <div className="space-y-3">
            {milestones.length > 0 && (
              <div>
                <div className="border-b border-[#EEEEEB] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                  Completed Milestones
                </div>
                <ul className="mt-2 space-y-1.5">
                  {milestones.map((m) => (
                    <li key={m} className="flex items-center gap-2 text-[11.5px] text-[#141414]">
                      <span className="h-1.5 w-1.5 shrink-0 bg-[#1D6E48]" />
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {skills.length > 0 && (
              <div>
                <div className="border-b border-[#EEEEEB] pb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                  {isProject ? 'Technical Skills Demonstrated' : 'Skills Practiced'}
                </div>
                <ul className="mt-2 space-y-1.5">
                  {skills.map((s) => (
                    <li key={s} className="flex items-start gap-2 text-[11.5px] text-[#3F3F3B]">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#141414]" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {skills.length === 0 && milestones.length === 0 && (
              <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 text-[11.5px] text-[#3F3F3B]">
                Every mandatory mission step, component requirement, wiring rule, and live simulation check passed final verification.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCDCD6] bg-[#FAFAF8] px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {onExitLab && (
              <button
                type="button"
                onClick={onExitLab}
                className="inline-flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-3.5 py-2 text-[12px] font-medium text-[#141414] hover:border-[#141414] hover:bg-[#EEEEEB]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {isProject ? 'Back to Project' : isEnv ? 'Back to Labs' : 'Back to Lesson'}
              </button>
            )}
            <button
              type="button"
              onClick={onKeepExploring}
              className="border border-[#DCDCD6] bg-white px-4 py-2 text-[12px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
            >
              Inspect Workbench
            </button>
          </div>
          {onContinueNext && (
            <button
              type="button"
              onClick={onContinueNext}
              className="flex items-center gap-2 bg-[#141414] px-5 py-2 text-[12px] font-semibold text-white hover:bg-[#2E2E2E]"
            >
              {nextActivityLabel ?? 'Continue to Next Activity'}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
