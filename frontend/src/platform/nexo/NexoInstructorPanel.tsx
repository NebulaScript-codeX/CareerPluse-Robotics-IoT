import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  HelpCircle,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { detectBeginnerConcepts } from './beginnerGlossary';
import type { NexoPhase, NexoScriptStep, NexoStepEvaluation } from './types';

const PHASE_LABELS: Record<NexoPhase, string> = {
  PROJECT_INTRODUCTION: 'Intro',
  COMPONENT_SELECTION: 'Select Part',
  COMPONENT_PLACEMENT: 'Place Part',
  CIRCUIT_CONNECTION: 'Wire Pin',
  CODE_CONFIGURATION: 'Code',
  SIMULATION: 'Simulate',
  VALIDATION: 'Validate',
  PROJECT_COMPLETION: 'Complete',
};

interface NexoInstructorPanelProps {
  step: NexoScriptStep;
  stepIdx: number;
  totalSteps: number;
  evaluation: NexoStepEvaluation;
  customMessage?: string | null;
  paused: boolean;
  muted: boolean;
  canGoNext: boolean;
  canGoPrev?: boolean;
  onShowMe: () => void;
  onRepeat: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onHintUsed: () => void;
  onNextStep: () => void;
  onPrevStep?: () => void;
  onRestart?: () => void;
  onExitGuided: () => void;
  onSkipStep?: () => void;
}

export function NexoInstructorPanel({
  step,
  stepIdx,
  totalSteps,
  evaluation,
  customMessage,
  paused,
  muted,
  canGoNext,
  canGoPrev = false,
  onShowMe,
  onRepeat,
  onTogglePause,
  onToggleMute,
  onHintUsed,
  onNextStep,
  onPrevStep,
  onRestart,
  onExitGuided,
  onSkipStep,
}: NexoInstructorPanelProps) {
  const [showWhy, setShowWhy] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showBasics, setShowBasics] = useState(false);

  const isDone = evaluation.passed;
  const hasError = Boolean(evaluation.error);
  const displayLine =
    customMessage ??
    (hasError
      ? evaluation.error!
      : isDone
        ? step.successLine
        : step.instruction);

  const concepts = detectBeginnerConcepts(
    `${step.title} ${displayLine} ${step.expectedConnection?.label ?? ''} ${evaluation.error ?? ''}`
  );

  const accentBorder = hasError
    ? 'border-l-[#B42318]'
    : isDone
      ? 'border-l-[#1D6E48]'
      : 'border-l-[#1EC8FF]';

  const statusDot = hasError
    ? 'bg-[#B42318]'
    : isDone
      ? 'bg-[#1D6E48]'
      : paused
        ? 'bg-[#8E8E88]'
        : 'bg-[#1EC8FF]';

  return (
    <div
      className={`w-[308px] border border-[#141414] border-l-[3px] ${accentBorder} bg-white shadow-xl transition-colors`}
    >
      {/* Header: NEXO · Phase · Step X/Y · Controls */}
      <div className="flex items-center justify-between gap-2 border-b border-[#EEEEEB] px-3 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`h-2 w-2 shrink-0 rounded-full ${statusDot}`} />
          <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#141414]">NEXO</span>
          <span className="font-mono text-[9.5px] uppercase text-[#5C5C58] truncate">
            {PHASE_LABELS[step.phase]} · {stepIdx + 1}/{totalSteps}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            title={paused ? 'Resume guidance' : 'Pause guidance'}
            aria-label={paused ? 'Resume guidance' : 'Pause guidance'}
            className="p-1 text-[#5C5C58] hover:bg-[#F2F2EE] hover:text-[#141414]"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-1 text-[#5C5C58] hover:bg-[#F2F2EE] hover:text-[#141414]"
          >
            {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
          </button>
          <button
            type="button"
            onClick={onExitGuided}
            title="Exit Guided Mode (switch to Free Build)"
            aria-label="Exit Guided Mode"
            className="p-1 text-[#5C5C58] hover:bg-[#FEF3F2] hover:text-[#B42318]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Body: Task Title + Short Conversational Line + Target Chip */}
      <div className="space-y-2 px-3 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[12.5px] font-bold leading-snug text-[#141414]">{step.title}</div>
          {isDone ? (
            <span className="inline-flex shrink-0 items-center gap-1 border border-[#B6E2CA] bg-[#EFFAF4] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#1D6E48]">
              <CheckCircle2 className="h-2.5 w-2.5" />
              Done
            </span>
          ) : hasError ? (
            <span className="inline-flex shrink-0 items-center gap-1 border border-[#F3C6C3] bg-[#FEF3F2] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#B42318]">
              <AlertTriangle className="h-2.5 w-2.5" />
              Fix
            </span>
          ) : paused ? (
            <span className="shrink-0 border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#5C5C58]">
              Paused
            </span>
          ) : null}
        </div>

        <p className={`text-[11.5px] leading-relaxed ${hasError ? 'text-[#912018]' : 'text-[#3F3F3B]'}`}>
          {displayLine}
        </p>

        {/* Compact Target Indicator */}
        {(step.expectedConnection || evaluation.progressNote) && (
          <div className="flex items-center justify-between gap-2 border border-[#E6E6E0] bg-[#FAFAF8] px-2 py-1 text-[10.5px]">
            <span className="truncate font-mono text-[#141414]">
              {step.expectedConnection ? step.expectedConnection.label : step.requiredAction}
            </span>
            {evaluation.progressNote && (
              <span className="shrink-0 font-mono text-[9.5px] font-semibold text-[#5C5C58]">
                {evaluation.progressNote}
              </span>
            )}
          </div>
        )}

        {/* Missing code items */}
        {evaluation.codeMissing && evaluation.codeMissing.length > 0 && (
          <ul className="space-y-0.5 border border-[#F3C6C3] bg-[#FEF8F7] px-2 py-1.5 text-[10.5px] text-[#7A271A]">
            {evaluation.codeMissing.slice(0, 3).map((m) => (
              <li key={m} className="truncate">· {m}</li>
            ))}
          </ul>
        )}

        {/* Expandable Why Rationale */}
        {showWhy && (
          <div className="border-l-2 border-[#1EC8FF] bg-[#F2FAFE] px-2.5 py-1.5 text-[11px] leading-snug text-[#141414]">
            <strong className="font-semibold">Why:</strong> {step.whyNeeded}
          </div>
        )}

        {/* Expandable Hint */}
        {showHint && (
          <div className="border-l-2 border-[#141414] bg-[#F6F6F4] px-2.5 py-1.5 text-[11px] leading-snug text-[#3F3F3B]">
            <strong className="font-semibold text-[#141414]">Hint:</strong> {step.hint}
          </div>
        )}

        {/* Expandable Beginner Concept Glossary Cards */}
        {showBasics && concepts.length > 0 && (
          <div className="space-y-1.5 border border-[#E6DEC0] bg-[#FCF9EC] px-2.5 py-2 text-[10.5px] leading-snug text-[#3F3F3B]">
            {concepts.map((c) => (
              <div key={c.id}>
                <div className="font-semibold text-[#141414]">{c.term}</div>
                <p>{c.shortDef}</p>
                <p className="mt-0.5 text-[10px] text-[#6B5A18]">Tip: {c.tip}</p>
              </div>
            ))}
          </div>
        )}

        {/* Progress Track */}
        <div className="h-1 w-full bg-[#ECECE6]">
          <div
            className={`h-full transition-all duration-300 ${isDone ? 'bg-[#1D6E48]' : 'bg-[#1EC8FF]'}`}
            style={{ width: `${Math.round(((stepIdx + (isDone ? 1 : 0)) / Math.max(1, totalSteps)) * 100)}%` }}
          />
        </div>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-[#EEEEEB] bg-[#FAFAF8] px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={onShowMe}
            className="flex items-center gap-1 bg-[#141414] px-2 py-1 text-[10.5px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <Eye className="h-3 w-3 text-[#1EC8FF]" />
            Show me
          </button>
          <button
            type="button"
            onClick={() => setShowWhy((v) => !v)}
            className={`flex items-center gap-1 border px-1.5 py-1 text-[10px] font-medium ${
              showWhy ? 'border-[#1EC8FF] bg-[#EAF8FE] text-[#141414]' : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:text-[#141414]'
            }`}
            title="Why is this action needed?"
          >
            <HelpCircle className="h-3 w-3" />
            Why?
          </button>
          <button
            type="button"
            onClick={() => {
              if (!showHint) onHintUsed();
              setShowHint((v) => !v);
            }}
            className={`flex items-center gap-1 border px-1.5 py-1 text-[10px] font-medium ${
              showHint ? 'border-[#141414] bg-[#EEEEEB] text-[#141414]' : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:text-[#141414]'
            }`}
            title="Show contextual hint"
          >
            <Lightbulb className="h-3 w-3" />
            Hint
          </button>
          {concepts.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBasics((v) => !v)}
              className={`flex items-center gap-1 border px-1.5 py-1 text-[10px] font-medium ${
                showBasics ? 'border-[#C7A42E] bg-[#FBF4D8] text-[#141414]' : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:text-[#141414]'
              }`}
              title="Plain-English definition of key terms in this step"
            >
              <BookOpen className="h-3 w-3" />
              Basics
            </button>
          )}
          <button
            type="button"
            onClick={onRepeat}
            className="border border-[#DCDCD6] bg-white p-1 text-[#5C5C58] hover:text-[#141414]"
            title="Repeat instruction"
            aria-label="Repeat instruction"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        {canGoNext && (isDone || step.phase === 'PROJECT_INTRODUCTION') && (
          <button
            type="button"
            onClick={onNextStep}
            className="flex items-center gap-0.5 bg-[#1D6E48] px-2 py-1 text-[10.5px] font-semibold text-white hover:bg-[#175B3B]"
          >
            Next
            <ChevronRight className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Subtle Prev / Skip / Restart / Free-Build links */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0F0EC] px-2.5 py-1">
        <div className="flex items-center gap-2">
          {canGoPrev && onPrevStep && (
            <button
              type="button"
              onClick={onPrevStep}
              className="inline-flex items-center gap-0.5 text-[9.5px] font-medium text-[#5C5C58] hover:text-[#141414]"
            >
              <ChevronLeft className="h-2.5 w-2.5" />
              Prev
            </button>
          )}
          {canGoNext && !isDone && step.phase !== 'PROJECT_INTRODUCTION' && (
            <button
              type="button"
              onClick={onSkipStep ?? onNextStep}
              className="inline-flex items-center gap-0.5 text-[9.5px] font-medium text-[#8E8E88] hover:text-[#141414]"
            >
              Skip
              <ChevronRight className="h-2.5 w-2.5" />
            </button>
          )}
          {onRestart && stepIdx > 0 && (
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-0.5 text-[9.5px] font-medium text-[#8E8E88] hover:text-[#141414]"
            >
              Restart
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onExitGuided}
          className="inline-flex items-center gap-1 text-[9.5px] font-medium text-[#8E8E88] hover:text-[#141414]"
        >
          <Compass className="h-2.5 w-2.5" />
          Free Build
        </button>
      </div>
    </div>
  );
}
