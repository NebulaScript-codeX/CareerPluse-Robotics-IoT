import { BookOpen, CheckCircle2, Clock, FlaskConical, Lock, Play, X, Box } from 'lucide-react';
import type { MergedModuleState } from '../types/course';

interface ModuleInfoPopupProps {
  module: MergedModuleState;
  anchorX?: number;
  anchorY?: number;
  containerWidth: number;
  containerHeight: number;
  onClose: () => void;
  onLaunchMission: (module: MergedModuleState) => void;
}

function miniProjectLabel(status: MergedModuleState['miniProjectStatus']): string {
  if (status === 'completed') return 'Completed';
  if (status === 'in_progress') return 'In Progress';
  return 'Not Started';
}

export function ModuleInfoPopup({
  module,
  anchorX,
  anchorY,
  containerWidth,
  containerHeight,
  onClose,
  onLaunchMission,
}: ModuleInfoPopupProps) {
  const cardWidth = 286;
  const cardHeight = 294;
  const margin = 16;

  // Smart positioning near selected checkpoint while avoiding edges and controls
  let left = margin;
  let top = 92;

  if (typeof anchorX === 'number' && typeof anchorY === 'number' && containerWidth > 640) {
    // Prefer left of checkpoint if space allows, otherwise right
    const preferRight = anchorX < containerWidth * 0.48;
    left = preferRight ? anchorX + 34 : anchorX - cardWidth - 34;
    top = anchorY - cardHeight * 0.56;

    left = Math.max(margin, Math.min(left, containerWidth - cardWidth - margin));
    top = Math.max(82, Math.min(top, containerHeight - cardHeight - 84));
  } else {
    left = Math.max(margin, (containerWidth - cardWidth) / 2);
    top = Math.max(76, containerHeight - cardHeight - 88);
  }

  const statusMeta = {
    completed: {
      label: 'Completed',
      icon: CheckCircle2,
      bg: 'bg-emerald-500 text-white',
    },
    current: {
      label: 'Current Module',
      icon: Play,
      bg: 'bg-sky-500 text-white',
    },
    unlocked: {
      label: 'Unlocked',
      icon: Play,
      bg: 'bg-blue-600 text-white',
    },
    locked: {
      label: 'Locked',
      icon: Lock,
      bg: 'bg-slate-600 text-slate-100',
    },
  }[module.status];

  const StatusIcon = statusMeta.icon;
  const ctaLabel =
    module.status === 'completed'
      ? 'Review Module'
      : module.completionPercent > 0
        ? 'Continue Mission'
        : module.status === 'locked'
          ? 'Preview Locked Module'
          : 'Start Mission';

  return (
    <div
      className="pointer-events-auto absolute z-30 w-[286px] rounded-2xl border border-sky-400/40 bg-[#0b1c38]/95 p-4 text-white shadow-[0_18px_40px_-10px_rgba(7,20,38,0.6)] transition-transform duration-150"
      style={{
        left: `${Math.round(left)}px`,
        top: `${Math.round(top)}px`,
      }}
      role="dialog"
      aria-label={`Module ${module.code}: ${module.title}`}
    >
      {/* Top kicker & close button */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
            <span>Module {module.code}</span>
            <span aria-hidden="true" className="text-sky-400/50">·</span>
            <span className="truncate text-slate-300 normal-case tracking-normal font-medium">
              {module.phase.code}
            </span>
          </div>
          <h3 className="mt-1 text-[16px] leading-snug font-bold text-white">
            {module.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close module details"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Phase subtitle */}
      <div className="mt-1 text-[11.5px] text-slate-300/90">
        {module.phase.title}
      </div>

      {/* Completion progress bar */}
      <div className="mt-3 flex items-center gap-2.5">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-700/80">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-300"
            style={{ width: `${module.completionPercent}%` }}
          />
        </div>
        <span className="w-10 text-right text-[12.5px] font-bold text-white tabular-nums">
          {module.completionPercent}%
        </span>
      </div>

      {/* Breakdown rows */}
      <div className="mt-3.5 space-y-2 text-[12.5px]">
        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-sky-300" />
            <span>
              <span className="font-semibold tabular-nums">{module.lessonsCompleted}</span>
              {' / '}
              <span className="tabular-nums">{module.lessonsTotal}</span> Lessons
            </span>
          </span>
          {module.lessonsCompleted >= module.lessonsTotal ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-label="Lessons complete" />
          ) : (
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-2">
            <FlaskConical className="h-3.5 w-3.5 text-sky-300" />
            <span>
              <span className="font-semibold tabular-nums">{module.labsCompleted}</span>
              {' / '}
              <span className="tabular-nums">{module.labsTotal}</span> Labs
            </span>
          </span>
          {module.labsCompleted >= module.labsTotal ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-label="Labs complete" />
          ) : (
            <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          )}
        </div>

        <div className="flex items-center justify-between text-slate-200">
          <span className="flex items-center gap-2 min-w-0">
            <Box className="h-3.5 w-3.5 shrink-0 text-sky-300" />
            <span className="truncate">
              Mini Project: <span className="font-medium text-white">{miniProjectLabel(module.miniProjectStatus)}</span>
            </span>
          </span>
          {module.miniProjectStatus === 'completed' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="Mini project complete" />
          ) : null}
        </div>
      </div>

      {/* Explicit status + primary CTA */}
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${statusMeta.bg}`}>
          <StatusIcon className="h-3 w-3" />
          <span className="whitespace-nowrap">{statusMeta.label}</span>
        </span>

        <button
          type="button"
          onClick={() => onLaunchMission(module)}
          className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 px-3 py-1.5 text-[12px] font-semibold text-white shadow-sm transition-all hover:from-sky-400 hover:to-blue-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 whitespace-nowrap"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}
