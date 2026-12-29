import { useRef, useState, type MouseEvent } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { CATEGORY_META, RARITY_META, type AchievementView } from '../shared/types';
import { BadgeSnapshotImg } from './BadgeSnapshotImg';

interface BadgeCardProps {
  achievement: AchievementView;
  reducedMotion: boolean;
  onSelect: (achievement: AchievementView) => void;
  onQuickClaim: (achievement: AchievementView) => void;
  onExportPdf?: (achievement: AchievementView) => void;
}

export function BadgeCard({
  achievement,
  reducedMotion,
  onSelect,
  onQuickClaim,
  onExportPdf,
}: BadgeCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const finish =
    achievement.status === 'claimed'
      ? 'claimed'
      : achievement.status === 'locked'
        ? 'locked'
        : 'studio';

  function handleMove(e: MouseEvent<HTMLDivElement>) {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  }

  function handleLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  }

  const primaryReq = achievement.requirementProgress[0];
  const isReady = achievement.status === 'ready';
  const isClaimed = achievement.status === 'claimed';
  const isLocked = achievement.status === 'locked';

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={
        reducedMotion
          ? undefined
          : {
              transform: tilt.active
                ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
                : 'perspective(900px) rotateX(0deg) rotateY(0deg)',
            }
      }
      className={`vault-card-tilt group flex flex-col rounded-2xl bg-white border transition-colors ${
        isReady
          ? 'border-[#f2b705] shadow-[0_8px_28px_-12px_rgba(242,183,5,0.4)]'
          : 'border-[#e3e6ec] hover:border-[#b7beca]'
      }`}
    >
      {/* Real 3D Rendered Artifact Stage */}
      <button
        type="button"
        onClick={() => onSelect(achievement)}
        className="relative w-full aspect-[4/3] vault-stage-bg rounded-t-[15px] overflow-hidden flex items-center justify-center p-4 border-b border-[#e3e6ec] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f2b705]"
        aria-label={`Inspect ${achievement.title} 3D badge`}
      >
        <div
          className={`w-full h-full transition-transform duration-200 ${
            tilt.active && !reducedMotion ? 'scale-[1.06]' : 'scale-100'
          } ${isLocked ? 'opacity-65' : 'opacity-100'}`}
        >
          <BadgeSnapshotImg
            badgeId={achievement.id}
            finish={finish}
            alt={`${achievement.title} 3D engineering artifact`}
          />
        </div>

        {/* Dynamic soft specular sheen on hover */}
        {tilt.active && !reducedMotion && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.34), transparent 58%)`,
            }}
          />
        )}

        {/* Quiet corner index */}
        <span className="absolute top-3 left-3.5 text-[11px] font-mono-num text-[#646c7b] select-none">
          {String(achievement.order).padStart(2, '0')}
        </span>

        {/* Quiet state indicator top-right (unboxed text + icon, zero pills) */}
        <span className="absolute top-3 right-3.5 text-[11px] font-medium flex items-center gap-1 select-none">
          {isClaimed && (
            <span className="text-[#0d0f12] flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#b48300]" />
              Claimed
            </span>
          )}
          {isReady && <span className="text-[#9e7200] font-semibold">Ready</span>}
          {isLocked && (
            <span className="text-[#646c7b] flex items-center gap-1">
              <Lock className="w-3 h-3" />
              Locked
            </span>
          )}
        </span>
      </button>

      {/* Body Content */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] text-[#5a6270]">
            <span>{CATEGORY_META[achievement.category].shortLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{achievement.xpReward} XP</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: RARITY_META[achievement.rarity].dotColor }}
                aria-hidden="true"
              />
              <span style={{ color: RARITY_META[achievement.rarity].textColor }}>
                {RARITY_META[achievement.rarity].label}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(achievement)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-[15px] font-semibold tracking-tight text-[#0d0f12] group-hover:text-black transition-colors">
              {achievement.title}
            </h3>
          </button>

          <p className="text-xs text-[#5a6270] leading-relaxed line-clamp-2">
            {achievement.description}
          </p>
        </div>

        {/* Progress + Single Action Row */}
        <div className="space-y-2.5 pt-2 border-t border-[#eef0f4]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#5a6270]">
              <span className="truncate pr-2">
                {primaryReq
                  ? `${primaryReq.current}/${primaryReq.required} ${primaryReq.label.toLowerCase()}`
                  : 'Verified milestone'}
              </span>
              <span className="font-mono-num text-[#0d0f12] shrink-0">
                {achievement.progressPercent}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#eceef2] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isClaimed || isReady ? 'bg-[#f2b705]' : 'bg-[#0d0f12]'
                }`}
                style={{ width: `${achievement.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => onSelect(achievement)}
              className="text-xs font-medium text-[#0d0f12] hover:text-[#b48300] transition-colors cursor-pointer whitespace-nowrap"
            >
              Inspect 3D
            </button>
            {isReady && (
              <button
                type="button"
                onClick={() => onQuickClaim(achievement)}
                className="px-3 py-1.5 rounded-lg bg-[#f2b705] hover:bg-[#dfa800] text-[#0d0f12] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Claim +{achievement.xpReward}
              </button>
            )}
            {isClaimed && onExportPdf && (
              <button
                type="button"
                onClick={() => onExportPdf(achievement)}
                className="text-xs font-semibold text-[#0d0f12] hover:text-[#b48300] transition-colors cursor-pointer whitespace-nowrap"
                title="Download verifiable PDF certificate"
              >
                PDF Cert
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
