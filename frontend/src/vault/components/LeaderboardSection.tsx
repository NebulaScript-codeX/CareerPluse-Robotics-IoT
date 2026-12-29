import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, Search } from 'lucide-react';
import {
  ENGINEERING_RANKS,
  MAX_COURSE_XP,
  type LeaderboardPeriod,
  type LeaderboardResponse,
} from '../shared/types';
import { TrophySnapshotImg } from './BadgeSnapshotImg';
import { RankInsignia } from './RankInsignia';

interface LeaderboardSectionProps {
  data: LeaderboardResponse | null;
  period: LeaderboardPeriod;
  loading: boolean;
  onChangePeriod: (period: LeaderboardPeriod) => void;
}

const FLIP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function runFlipGroup(
  elements: Map<string, HTMLElement>,
  prevRects: Map<string, DOMRect>,
  prevPositions: Map<string, number>,
  nextPositions: Map<string, number>,
  options: {
    duration: number;
    highlightChange?: boolean;
    subtleScale?: boolean;
    baseBgForId?: (id: string) => string;
  },
) {
  const reduced = prefersReducedMotion();
  const nextRects = new Map<string, DOMRect>();

  // Measure target resting positions after cancelling in-flight animations
  elements.forEach((el, id) => {
    const running = el.getAnimations({ subtree: false });
    if (running.length > 0) {
      running.forEach((anim) => anim.cancel());
    }
    nextRects.set(id, el.getBoundingClientRect());
  });

  if (!reduced && prevRects.size > 0) {
    elements.forEach((el, id) => {
      const prev = prevRects.get(id);
      const next = nextRects.get(id);
      if (!prev || !next) {
        // Newly revealed row (e.g. search filter cleared)
        el.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: Math.min(320, options.duration), easing: FLIP_EASING },
        );
        return;
      }

      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const moved = Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5;
      const oldPos = prevPositions.get(id);
      const newPos = nextPositions.get(id);
      const rankDelta =
        oldPos !== undefined && newPos !== undefined ? oldPos - newPos : 0;

      if (moved) {
        const startTransform = options.subtleScale
          ? `translate3d(${dx}px, ${dy}px, 0) scale(0.97)`
          : `translate3d(${dx}px, ${dy}px, 0)`;

        // Keep climbing entries stacked above dropping entries during the glide
        const prevZIndex = el.style.zIndex;
        const prevPosStyle = el.style.position;
        if (rankDelta > 0) {
          el.style.position = prevPosStyle || 'relative';
          el.style.zIndex = '10';
        } else if (rankDelta < 0) {
          el.style.zIndex = '1';
        }

        const anim = el.animate(
          [
            { transform: startTransform },
            { transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          {
            duration: options.duration,
            easing: FLIP_EASING,
          },
        );
        const cleanup = () => {
          el.style.zIndex = prevZIndex;
          el.style.position = prevPosStyle;
        };
        anim.onfinish = cleanup;
        anim.oncancel = cleanup;
      }

      if (options.highlightChange && rankDelta !== 0) {
        const restBg = options.baseBgForId ? options.baseBgForId(id) : 'transparent';
        const flashBg =
          rankDelta > 0
            ? 'rgba(16, 185, 129, 0.13)'
            : 'rgba(244, 63, 94, 0.09)';
        el.animate(
          [
            { backgroundColor: flashBg },
            { backgroundColor: flashBg, offset: 0.3 },
            { backgroundColor: restBg },
          ],
          { duration: 780, easing: 'ease-out' },
        );
      }
    });
  }

  prevRects.clear();
  nextRects.forEach((rect, id) => prevRects.set(id, rect));
}

export function LeaderboardSection({
  data,
  period,
  loading,
  onChangePeriod,
}: LeaderboardSectionProps) {
  const [search, setSearch] = useState('');

  // DOM node registries for FLIP animations
  const podiumNodesRef = useRef<Map<string, HTMLElement>>(new Map());
  const podiumRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const podiumPosRef = useRef<Map<string, number>>(new Map());

  const nearbyNodesRef = useRef<Map<string, HTMLElement>>(new Map());
  const nearbyRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const nearbyPosRef = useRef<Map<string, number>>(new Map());

  const rowNodesRef = useRef<Map<string, HTMLElement>>(new Map());
  const rowRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const rowPosRef = useRef<Map<string, number>>(new Map());

  const myPosRef = useRef<HTMLParagraphElement | null>(null);
  const prevMyPosRef = useRef<number | null>(null);
  const lastPeriodRef = useRef<LeaderboardPeriod | null>(null);

  const registerNode = useCallback(
    (mapRef: { current: Map<string, HTMLElement> }, id: string) =>
      (el: HTMLElement | null) => {
        if (el) {
          mapRef.current.set(id, el);
        } else {
          mapRef.current.delete(id);
        }
      },
    [],
  );

  // Snapshot mid-flight visual rects right before a new timeframe fetch starts
  const captureVisualSnapshot = useCallback((
    nodes: Map<string, HTMLElement>,
    rects: Map<string, DOMRect>,
  ) => {
    nodes.forEach((el, id) => {
      rects.set(id, el.getBoundingClientRect());
    });
  }, []);

  const handleSelectPeriod = useCallback(
    (nextPeriod: LeaderboardPeriod) => {
      if (nextPeriod === period) return;
      captureVisualSnapshot(podiumNodesRef.current, podiumRectsRef.current);
      captureVisualSnapshot(nearbyNodesRef.current, nearbyRectsRef.current);
      captureVisualSnapshot(rowNodesRef.current, rowRectsRef.current);
      onChangePeriod(nextPeriod);
    },
    [captureVisualSnapshot, onChangePeriod, period],
  );

  const filteredEntries = (data?.entries ?? []).filter((entry) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.name.toLowerCase().includes(q) ||
      entry.engineeringRank.name.toLowerCase().includes(q) ||
      entry.cohort.toLowerCase().includes(q)
    );
  });

  const currentUser = data?.currentUser;
  const podium = data?.podium ?? [];
  const first = podium[0];
  const second = podium[1];
  const third = podium[2];

  const orderedPodium = [
    second ? { entry: second, rank: 2 as const, heightClass: 'lg:pt-10' } : null,
    first ? { entry: first, rank: 1 as const, heightClass: 'lg:pt-0' } : null,
    third ? { entry: third, rank: 3 as const, heightClass: 'lg:pt-14' } : null,
  ].filter(Boolean) as Array<{
    entry: NonNullable<typeof first>;
    rank: 1 | 2 | 3;
    heightClass: string;
  }>;

  // Run FLIP animations synchronously after React commits new standings
  useLayoutEffect(() => {
    if (!data) return;

    const periodChanged =
      lastPeriodRef.current !== null && lastPeriodRef.current !== data.period;

    const nextPodiumPos = new Map<string, number>();
    data.podium.forEach((e) => nextPodiumPos.set(e.studentId, e.position));

    const nextNearbyPos = new Map<string, number>();
    data.nearbyCompetitors.forEach((e) => nextNearbyPos.set(e.studentId, e.position));

    const nextRowPos = new Map<string, number>();
    const currentUserId = data.currentUser.studentId;
    data.entries.forEach((e) => nextRowPos.set(e.studentId, e.position));

    runFlipGroup(
      podiumNodesRef.current,
      podiumRectsRef.current,
      podiumPosRef.current,
      nextPodiumPos,
      { duration: 600, subtleScale: true },
    );

    runFlipGroup(
      nearbyNodesRef.current,
      nearbyRectsRef.current,
      nearbyPosRef.current,
      nextNearbyPos,
      {
        duration: 480,
        highlightChange: periodChanged,
        baseBgForId: (id) => (id === currentUserId ? '#fff8dc' : 'transparent'),
      },
    );

    runFlipGroup(
      rowNodesRef.current,
      rowRectsRef.current,
      rowPosRef.current,
      nextRowPos,
      {
        duration: 540,
        highlightChange: periodChanged,
        baseBgForId: (id) => (id === currentUserId ? '#fffbea' : '#ffffff'),
      },
    );

    if (
      periodChanged &&
      prevMyPosRef.current !== null &&
      prevMyPosRef.current !== data.currentUser.position &&
      myPosRef.current &&
      !prefersReducedMotion()
    ) {
      myPosRef.current.animate(
        [
          { transform: 'scale(1.16)', color: '#9e7200' },
          { transform: 'scale(1)', color: '#0d0f12' },
        ],
        { duration: 480, easing: FLIP_EASING },
      );
    }

    podiumPosRef.current = nextPodiumPos;
    nearbyPosRef.current = nextNearbyPos;
    rowPosRef.current = nextRowPos;
    prevMyPosRef.current = data.currentUser.position;
    lastPeriodRef.current = data.period;
  }, [data, search]);

  return (
    <section
      id="global-leaderboard"
      className="pt-16 pb-20 border-t border-[#e3e6ec] space-y-12"
    >
      {/* Section Header + Period Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#5a6270]">
            Section B · Global Engineering Standings
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-[#0d0f12]">
            Global Leaderboard
          </h2>
          <p className="text-sm text-[#4b5563] leading-relaxed">
            Standings are computed directly from verified XP transactions. Engineering ranks
            reflect cumulative mastery up to the {MAX_COURSE_XP.toLocaleString()} XP program maximum.
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-[#f5f6f8] border border-[#e3e6ec] rounded-xl self-start md:self-auto"
          role="tablist"
          aria-label="Leaderboard timeframe"
        >
          {([
            { id: 'all', label: 'All Time' },
            { id: 'monthly', label: 'Monthly' },
            { id: 'weekly', label: 'Weekly' },
          ] as const).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPeriod(tab.id)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0d0f12] shadow-sm border border-[#e3e6ec]'
                    : 'text-[#5a6270] hover:text-[#0d0f12] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top-Three Engineering Podium */}
      {orderedPodium.length > 0 && (
        <div
          className={`grid grid-cols-1 lg:grid-cols-3 gap-5 items-end transition-opacity duration-200 ${
            loading ? 'opacity-85' : 'opacity-100'
          }`}
        >
          {orderedPodium.map(({ entry, rank, heightClass }) => {
            const isFirst = rank === 1;
            return (
              <div
                key={entry.studentId}
                ref={registerNode(podiumNodesRef, entry.studentId)}
                className={`${heightClass} will-change-transform`}
              >
                <div
                  className={`relative rounded-2xl border p-6 flex flex-col items-center text-center transition-colors duration-300 ${
                    isFirst
                      ? 'bg-white border-[#f2b705] shadow-[0_16px_42px_-20px_rgba(242,183,5,0.42)]'
                      : 'bg-[#f9fafb] border-[#e3e6ec]'
                  }`}
                >
                  {/* Subtle overhead spotlight wash for #1 */}
                  {isFirst && (
                    <div
                      className="absolute inset-x-8 top-0 h-28 pointer-events-none rounded-b-full"
                      style={{
                        background:
                          'radial-gradient(ellipse at top, rgba(242,183,5,0.18), transparent 72%)',
                      }}
                    />
                  )}

                  <span className="relative z-10 text-xs font-mono-num text-[#5a6270]">
                    Position #{rank}
                    {entry.rankMovement > 0 && (
                      <span className="ml-2 text-emerald-700 font-medium">▲ {entry.rankMovement}</span>
                    )}
                    {entry.rankMovement < 0 && (
                      <span className="ml-2 text-rose-700 font-medium">▼ {Math.abs(entry.rankMovement)}</span>
                    )}
                  </span>

                  {/* Real Three.js PBR Rendered Engineering Trophy */}
                  <div className={`relative z-10 my-3 transition-all duration-300 ${isFirst ? 'w-36 h-36' : 'w-28 h-28'}`}>
                    <TrophySnapshotImg
                      rank={rank}
                      alt={`Rank ${rank} engineering trophy`}
                    />
                  </div>

                  <div className="relative z-10 flex items-center gap-2.5 mt-1">
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                      style={{ backgroundColor: entry.avatarTone }}
                    >
                      {entry.initials}
                    </span>
                    <div className="text-left">
                      <p className="text-sm font-bold text-[#0d0f12] leading-tight">
                        {entry.name}
                        {entry.isCurrentUser ? ' (You)' : ''}
                      </p>
                      <p className="text-[11px] text-[#5a6270]">{entry.cohort}</p>
                    </div>
                  </div>

                  <p className="relative z-10 mt-4 text-2xl font-bold font-mono-num text-[#0d0f12]">
                    {entry.periodXp.toLocaleString()} XP
                  </p>
                  <p className="relative z-10 mt-1 text-xs text-[#5a6270]">
                    {entry.engineeringRank.name}
                  </p>
                  <p className="relative z-10 mt-0.5 text-[11px] font-mono-num text-[#646c7b]">
                    {entry.totalXp.toLocaleString()} total XP · {entry.claimedBadgesCount} badges
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Personal Standing + Nearby Competitors */}
      {currentUser && (
        <div
          className={`rounded-2xl border border-[#e3e6ec] bg-[#f8f9fb] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center transition-opacity duration-200 ${
            loading ? 'opacity-85' : 'opacity-100'
          }`}
        >
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-5">
            <div>
              <p className="text-xs text-[#5a6270]">My Position</p>
              <p
                ref={myPosRef}
                className="mt-1 text-2xl font-bold font-mono-num text-[#0d0f12] inline-block origin-left"
              >
                #{currentUser.position}
                <span className="text-xs font-normal text-[#5a6270] ml-1">
                  / {data.totalStudents}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5a6270]">
                {period === 'all' ? 'Total XP' : `${period === 'weekly' ? 'Weekly' : 'Monthly'} XP`}
              </p>
              <p className="mt-1 text-2xl font-bold font-mono-num text-[#0d0f12]">
                {currentUser.periodXp.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5a6270]">Engineering Rank</p>
              <p className="mt-1 text-sm font-semibold text-[#0d0f12] leading-snug">
                {currentUser.engineeringRank.name}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5a6270]">To Next Rank</p>
              <p className="mt-1 text-lg font-semibold font-mono-num text-[#0d0f12]">
                {currentUser.nextRank
                  ? `${data.xpToNextRank.toLocaleString()} XP`
                  : 'Max Achieved'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#e3e6ec] lg:pl-6 space-y-2">
            <p className="text-xs font-medium text-[#5a6270]">Nearby Competitors</p>
            <div className="space-y-1.5">
              {data.nearbyCompetitors.map((comp) => (
                <div
                  key={comp.studentId}
                  ref={registerNode(nearbyNodesRef, comp.studentId)}
                  className={`flex items-center justify-between text-xs px-3 py-1.5 rounded-lg will-change-transform ${
                    comp.isCurrentUser
                      ? 'bg-[#fff8dc] border border-[#f2b705]/60 font-semibold text-[#0d0f12]'
                      : 'text-[#4b5563]'
                  }`}
                >
                  <span className="truncate">
                    <span className="font-mono-num mr-2">#{comp.position}</span>
                    {comp.name}
                    {comp.isCurrentUser ? ' (You)' : ''}
                  </span>
                  <span className="font-mono-num shrink-0 ml-2">
                    {comp.periodXp.toLocaleString()} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Exact 7-Rank Engineering Progression Journey */}
      {currentUser && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[#0d0f12]">Engineering Rank Progression</h3>
              <p className="text-xs text-[#5a6270] mt-0.5">
                All seven program ranks from Robotics Explorer (0 XP) to Autonomous Systems Architect (18,000 XP).
              </p>
            </div>
            <p className="text-xs font-mono-num text-[#0d0f12]">
              {currentUser.totalXp.toLocaleString()} / {MAX_COURSE_XP.toLocaleString()} XP
            </p>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[820px] grid grid-cols-7 gap-2.5">
              {ENGINEERING_RANKS.map((rank) => {
                const isCurrent = rank.id === currentUser.engineeringRank.id;
                const isAchieved = currentUser.totalXp >= rank.minXp;
                const isNext = currentUser.nextRank?.id === rank.id;

                return (
                  <div
                    key={rank.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      isCurrent
                        ? 'bg-[#fffcf0] border-[#f2b705]'
                        : isAchieved
                          ? 'bg-white border-[#cfd4de]'
                          : 'bg-[#f8f9fb] border-[#e6e9ef]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <RankInsignia
                        rankId={rank.id}
                        active={isCurrent}
                        achieved={isAchieved}
                        size={40}
                      />
                      <span className="text-[11px] font-mono-num text-[#5a6270]">
                        0{rank.level}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p
                        className={`text-xs font-semibold leading-tight ${
                          isAchieved ? 'text-[#0d0f12]' : 'text-[#5a6270]'
                        }`}
                      >
                        {rank.name}
                      </p>
                      <p className="text-[11px] font-mono-num text-[#5a6270]">
                        {rank.minXp.toLocaleString()} XP
                      </p>
                    </div>

                    <div className="text-[11px] font-medium">
                      {isCurrent ? (
                        <span className="text-[#9e7200]">Current Rank</span>
                      ) : isAchieved ? (
                        <span className="text-[#0d0f12]">Achieved</span>
                      ) : isNext ? (
                        <span className="text-[#4b5563] font-mono-num">
                          {(rank.minXp - currentUser.totalXp).toLocaleString()} left
                        </span>
                      ) : (
                        <span className="text-[#7c8494]">Locked</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Full Competitive Leaderboard Table */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#0d0f12]">Full Standings</h3>
            <p className="text-xs text-[#5a6270]">
              {data?.periodWindowLabel ?? 'Loading verified standings…'}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#5a6270] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or rank…"
              aria-label="Search leaderboard"
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#e3e6ec] rounded-lg text-[#0d0f12] placeholder:text-[#868e9c] focus:outline-none focus:border-[#0d0f12]"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-[#e3e6ec] rounded-2xl bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e6ec] text-[11px] font-medium text-[#5a6270] bg-[#f8f9fb]">
                <th className="py-3 px-4 w-20">Pos</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Engineering Rank</th>
                <th className="py-3 px-4 w-44">Rank Progress</th>
                <th className="py-3 px-4 text-right w-24">Badges</th>
                <th className="py-3 px-4 text-right w-32">
                  {period === 'all' ? 'Total XP' : `${period === 'weekly' ? '7d' : '30d'} XP`}
                </th>
              </tr>
            </thead>
            <tbody
              className={`divide-y divide-[#eef0f4] text-sm transition-opacity duration-200 ${
                loading ? 'opacity-85' : 'opacity-100'
              }`}
            >
              {loading && !data ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#5a6270]">
                    Loading verified standings…
                  </td>
                </tr>
              ) : filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#5a6270]">
                    No students match “{search}”.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr
                    key={entry.studentId}
                    ref={registerNode(rowNodesRef, entry.studentId)}
                    className={`transition-colors will-change-transform ${
                      entry.isCurrentUser
                        ? 'bg-[#fffbea]'
                        : 'bg-white hover:bg-[#f9fafb]'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono-num text-xs font-semibold text-[#0d0f12]">
                      <div className="flex items-center gap-2">
                        <span>#{entry.position}</span>
                        {entry.rankMovement > 0 ? (
                          <span className="text-emerald-700 inline-flex items-center text-[11px]" title={`Up ${entry.rankMovement}`}>
                            <ArrowUpRight className="w-3 h-3" />
                            {entry.rankMovement}
                          </span>
                        ) : entry.rankMovement < 0 ? (
                          <span className="text-rose-700 inline-flex items-center text-[11px]" title={`Down ${Math.abs(entry.rankMovement)}`}>
                            <ArrowDownRight className="w-3 h-3" />
                            {Math.abs(entry.rankMovement)}
                          </span>
                        ) : (
                          <Minus className="w-3 h-3 text-[#9aa2b1]" />
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-semibold text-white shrink-0"
                          style={{ backgroundColor: entry.avatarTone }}
                        >
                          {entry.initials}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0d0f12] truncate">
                            {entry.name}
                            {entry.isCurrentUser && (
                              <span className="ml-1.5 text-xs font-medium text-[#9e7200]">
                                (You)
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[#5a6270] truncate">
                            {entry.cohort} · {entry.location}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#0d0f12]">
                      {entry.engineeringRank.name}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[#eceef2] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                              entry.isCurrentUser ? 'bg-[#f2b705]' : 'bg-[#0d0f12]'
                            }`}
                            style={{ width: `${entry.rankProgressPercent}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono-num text-[#5a6270] w-8 text-right">
                          {entry.rankProgressPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-xs text-[#4b5563]">
                      {entry.claimedBadgesCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-sm font-semibold text-[#0d0f12]">
                      {entry.periodXp.toLocaleString()} XP
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
