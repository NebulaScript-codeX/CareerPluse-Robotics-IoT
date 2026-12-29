import { useEffect, useMemo } from 'react';
import { ArrowLeft, ArrowRight, Bot, CheckCircle2, Sparkles, X, Zap } from 'lucide-react';

export type CelebrationKind = 'lesson' | 'lab' | 'project';

export interface CelebrationPayload {
  kind: CelebrationKind;
  moduleLabel: string;
  moduleTitle: string;
  title: string;
  xpAwarded: number;
  hasNext?: boolean;
  nextLabel?: string;
}

interface CompletionCelebrationModalProps {
  payload: CelebrationPayload | null;
  onClose: () => void;
  onBack: () => void;
  onNext: () => void;
}

const DIALOGUES: Record<CelebrationKind, string[]> = {
  lesson: [
    "Fantastic work! You've mastered another important concept. Keep building your engineering skills!",
    'Brilliant progress! One more foundational concept locked into your engineering toolkit.',
    'Sharp thinking, Engineer! Ready to apply this concept in your next challenge?',
  ],
  lab: [
    'Excellent experiment! Your practical skills are getting stronger. Well done, Engineer!',
    'Circuit validated and saved! Real hands-on engineering right there.',
    'Great execution on the workbench! Your simulation and wiring passed with precision.',
  ],
  project: [
    "Amazing achievement! You've successfully built another project. You're one step closer to becoming a Robotics Engineer!",
    'Outstanding build! Your module mini-project is officially validated and recorded.',
    'Phenomenal engineering! You brought theory, wiring, and code together seamlessly.',
  ],
};

const KIND_LABELS: Record<CelebrationKind, string> = {
  lesson: 'LESSON COMPLETED',
  lab: 'PRACTICAL LAB COMPLETED',
  project: 'MINI PROJECT COMPLETED',
};

const CONFETTI_DOTS = [
  { left: '12%', top: '18%', color: '#f5c518', delay: '0ms', size: 7 },
  { left: '22%', top: '10%', color: '#0d0f12', delay: '80ms', size: 6 },
  { left: '36%', top: '14%', color: '#f5c518', delay: '140ms', size: 5 },
  { left: '66%', top: '12%', color: '#0d0f12', delay: '60ms', size: 6 },
  { left: '78%', top: '16%', color: '#f5c518', delay: '120ms', size: 7 },
  { left: '88%', top: '22%', color: '#d4a300', delay: '180ms', size: 5 },
  { left: '16%', top: '34%', color: '#d4a300', delay: '160ms', size: 5 },
  { left: '84%', top: '36%', color: '#0d0f12', delay: '100ms', size: 6 },
];

export function CompletionCelebrationModal({
  payload,
  onClose,
  onBack,
  onNext,
}: CompletionCelebrationModalProps) {
  useEffect(() => {
    if (!payload) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payload, onClose]);

  const dialogue = useMemo(() => {
    if (!payload) return '';
    const pool = DIALOGUES[payload.kind];
    let hash = 0;
    for (let i = 0; i < payload.title.length; i += 1) {
      hash = (hash + payload.title.charCodeAt(i)) % pool.length;
    }
    return pool[hash];
  }, [payload]);

  if (!payload) return null;

  return (
    <div
      className="fixed inset-0 z-[1300] flex items-center justify-center bg-[#0d0f12]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={KIND_LABELS[payload.kind]}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e4e6eb] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle Gold Accent Top Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#0d0f12] via-[#f5c518] to-[#0d0f12]" />

        {/* Subtle Engineering Confetti Particles */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {CONFETTI_DOTS.map((dot, idx) => (
            <span
              key={idx}
              className="absolute rounded-full opacity-80 animate-bounce"
              style={{
                left: dot.left,
                top: dot.top,
                width: dot.size,
                height: dot.size,
                backgroundColor: dot.color,
                animationDelay: dot.delay,
                animationDuration: '1.8s',
              }}
            />
          ))}
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e4e6eb] bg-white text-[#5a6270] transition hover:border-[#0d0f12] hover:text-[#0d0f12] cursor-pointer"
          aria-label="Close celebration"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative flex flex-col items-center px-6 pb-6 pt-7 text-center">
          {/* Animated Checkmark + Floating Nexo Badge */}
          <div className="relative mb-4 flex items-center justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#f5c518]/60 bg-[#0d0f12] text-[#f5c518] shadow-lg animate-pulse">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <div
              className="absolute -bottom-2 -right-3 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#f5c518] text-[#0d0f12] shadow-md animate-bounce"
              title="Nexo"
            >
              <Bot className="h-5 w-5" />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f5c518]/60 bg-[#fff8e1] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9a6b00]">
            <Sparkles className="h-3 w-3" />
            {KIND_LABELS[payload.kind]}
          </div>

          <p className="mt-3 text-xs font-semibold text-[#5a6270]">
            {payload.moduleLabel} · {payload.moduleTitle}
          </p>

          <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0d0f12]">
            {payload.title}
          </h2>

          {/* Exact Backend XP Reward Badge */}
          {payload.xpAwarded > 0 && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#f5c518] bg-[#0d0f12] px-4 py-1.5 text-sm font-bold text-white shadow-sm">
              <Zap className="h-4 w-4 text-[#f5c518]" />
              <span className="font-mono tabular-nums">+{payload.xpAwarded} XP EARNED</span>
            </div>
          )}

          {/* Nexo Dialogue Card */}
          <div className="mt-4 w-full rounded-2xl border border-[#e4e6eb] bg-[#f8f9fb] px-4 py-3 text-left">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#0d0f12]">
              <Bot className="h-3.5 w-3.5 text-[#d4a300]" />
              Nexo
            </div>
            <p className="text-xs leading-relaxed text-[#4b5563]">{dialogue}</p>
          </div>

          {/* Navigation Controls */}
          <div className="mt-5 flex w-full items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#e4e6eb] bg-white px-3 py-2.5 text-xs font-semibold text-[#0d0f12] transition hover:border-[#0d0f12] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#e4e6eb] bg-[#f8f9fb] px-3 py-2.5 text-xs font-semibold text-[#4b5563] transition hover:border-[#0d0f12] hover:text-[#0d0f12] cursor-pointer"
            >
              Close
            </button>
            {payload.hasNext && (
              <button
                type="button"
                onClick={onNext}
                className="inline-flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-[#0d0f12] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1f242d] cursor-pointer"
              >
                {payload.nextLabel || 'Next'}
                <ArrowRight className="h-3.5 w-3.5 text-[#f5c518]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
