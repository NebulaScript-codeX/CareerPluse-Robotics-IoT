import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Droplets,
  Factory,
  FolderGit2,
  LogOut,
  Play,
  RotateCcw,
  User,
  Warehouse,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CapstoneId, StudioState } from '../types/studio';
import { CAPSTONE_META } from '../data/capstones';
import { formatDate, formatTime } from '../utils/cn';
import {
  AmbientSignalBackdrop,
  AnimatedProgressBar,
  STUDIO_EASE,
  STUDIO_SPRING,
} from './MotionPrimitives';

interface DashboardProps {
  state: StudioState;
  onOpenCapstone: (id: CapstoneId) => void;
  onOpenProfile: () => void;
  onOpenLanding: () => void;
  onOpenReviewer?: () => void;
  onLogout: () => void;
  onResetDemo: () => void;
  onOpenCertificate: (id: CapstoneId) => void;
}

const TRACK_STYLE: Record<
  CapstoneId,
  {
    bg: string;
    icon: typeof Box;
    iconColor: string;
  }
> = {
  warehouse: {
    bg: 'from-[#F6F7FA] to-white',
    icon: Warehouse,
    iconColor: 'text-[#9A7200]',
  },
  agriculture: {
    bg: 'from-[#F2F7F1] to-white',
    icon: Droplets,
    iconColor: 'text-[#15803D]',
  },
  factory: {
    bg: 'from-[#FAF6EC] to-white',
    icon: Factory,
    iconColor: 'text-[#9A7200]',
  },
};

export function Dashboard({
  state,
  onOpenCapstone,
  onOpenProfile,
  onOpenLanding,
  onOpenReviewer,
  onLogout,
  onResetDemo,
  onOpenCertificate,
}: DashboardProps) {
  const projectList = (['warehouse', 'agriculture', 'factory'] as CapstoneId[]).map(
    (id) => state.projects[id]
  );

  const totalMilestones = projectList.reduce((acc, p) => acc + p.milestones.length, 0);
  const doneMilestones = projectList.reduce(
    (acc, p) => acc + p.milestones.filter((m) => m.completed).length,
    0
  );
  const overallPct = Math.round((doneMilestones / Math.max(1, totalMilestones)) * 100);
  const totalTestsPassed = projectList.reduce(
    (acc, p) => acc + p.tests.filter((t) => t.status === 'PASS').length,
    0
  );
  const totalTests = projectList.reduce((acc, p) => acc + p.tests.length, 0);
  const totalEvidence = projectList.reduce((acc, p) => acc + p.evidence.length, 0);

  const activeProject = state.projects[state.activeCapstoneId] || state.projects.warehouse;
  const activeMeta = CAPSTONE_META[activeProject.id];
  const activeDone = activeProject.milestones.filter((m) => m.completed).length;
  const activePct = Math.round((activeDone / Math.max(1, activeProject.milestones.length)) * 100);
  const activeTestsPassed = activeProject.tests.filter((t) => t.status === 'PASS').length;
  const activeConfigured = activeProject.components.filter((c) => c.installed).length;
  const ActiveIcon = TRACK_STYLE[activeProject.id].icon;

  const statusTone = (status: string) => {
    if (status === 'Approved' || status === 'Validated') return 'text-[#15803D]';
    if (status === 'Changes Requested') return 'text-[#B91C1C]';
    if (
      status === 'Submitted' ||
      status === 'Under Review' ||
      status === 'Resubmitted' ||
      status === 'In Progress'
    ) {
      return 'text-[#9A7200]';
    }
    return 'text-[#76766E]';
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141413] flex flex-col">
      {/* Clean Compact Top Bar */}
      <header className="sticky top-0 z-30 h-12 bg-white/95 backdrop-blur-sm border-b border-[#E5E3DC]">
        <div className="max-w-[1280px] h-full mx-auto px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full bg-[#F2B705] shrink-0" />
            <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[#141413] whitespace-nowrap">
              Capstone Studio
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-[#52524C]">
            <span className="text-[#141413] font-semibold whitespace-nowrap shrink-0 relative py-1">
              Project Hub
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#F2B705] rounded-full" />
            </span>
            {onOpenReviewer && (
              <button
                type="button"
                onClick={onOpenReviewer}
                className="hover:text-[#141413] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ClipboardCheck className="w-3.5 h-3.5 text-[#9A7200]" />
                Review Queue
              </button>
            )}
            <button
              type="button"
              onClick={onOpenProfile}
              className="hover:text-[#141413] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="hover:text-[#141413] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-[1280px] w-full mx-auto px-5 py-5 space-y-5 flex-1">
        {/* Elevated Technical Blueprint Hero */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: STUDIO_EASE }}
          className="relative overflow-hidden rounded-2xl border border-[#E2E0D8] bg-white px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_8px_28px_rgba(20,20,19,0.05)]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(20,20,19,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,20,19,0.035) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        >
          <div
            className="pointer-events-none absolute -right-16 -bottom-16 h-48 w-48 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(242,183,5,0.16) 0%, transparent 70%)' }}
          />
          <div className="relative space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E3DC] bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#141413]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2B705]" />
              {state.student.program}
            </span>
            <h1 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#141413]">
              Engineering Capstone Studio
            </h1>
            <p className="text-xs text-[#52524C] max-w-xl">
              Build, wire, code, simulate, and certify three flagship Robotics &amp; IoT systems inside full 3D engineering workspaces.
            </p>
          </div>

          <div className="relative grid grid-cols-3 gap-2.5 shrink-0">
            <div className="rounded-xl border border-[#141413] bg-[#141413] px-4 py-2.5 text-white min-w-[96px]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Stages</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
                {doneMilestones}/{totalMilestones}
                <span className="text-[10px] font-semibold text-[#F2B705] ml-1">{overallPct}%</span>
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E0D8] bg-white px-4 py-2.5 min-w-[96px]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76766E]">Checks</p>
              <p className="font-mono text-lg font-bold text-[#141413] tabular-nums mt-0.5">
                {totalTestsPassed}/{totalTests}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E0D8] bg-white px-4 py-2.5 min-w-[96px]">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#76766E]">Evidence</p>
              <p className="font-mono text-lg font-bold text-[#141413] tabular-nums mt-0.5">
                {totalEvidence}
              </p>
            </div>
          </div>
        </motion.section>

        {/* Active Capstone Spotlight (Light Luminous Surface with Subtle Ambient Flow) */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: STUDIO_EASE }}
          className="relative studio-surface rounded-2xl overflow-hidden grid lg:grid-cols-12"
        >
          <AmbientSignalBackdrop variant={activeProject.id} />
          <div className="lg:col-span-8 p-7 lg:p-9 relative z-10 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#76766E]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#9A7200]">
                  <ActiveIcon className="w-3.5 h-3.5" />
                  Active Workspace
                </span>
                <span>·</span>
                <span className="font-mono">{activeProject.code}</span>
                <span>·</span>
                <span>{activeMeta.environmentLabel}</span>
                <span>·</span>
                <span className={`font-medium ${statusTone(activeProject.status)}`}>
                  {activeProject.status}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
                {activeProject.title}
              </h2>
              <p className="text-sm text-[#52524C] max-w-2xl leading-relaxed">
                {activeProject.subtitle}
              </p>
            </div>

            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#52524C] font-medium">Engineering Workflow Progress</span>
                <span className="font-mono text-[#141413] font-semibold tabular-nums">
                  {activeDone}/{activeProject.milestones.length} stages ({activePct}%)
                </span>
              </div>
              <AnimatedProgressBar value={activePct} heightClass="h-2" />
            </div>
          </div>

          <div className="lg:col-span-4 relative z-10 bg-white/85 border-t lg:border-t-0 lg:border-l border-[#E5E3DC] p-7 flex flex-col justify-between gap-6">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#76766E]">Installed Modules</p>
                <p className="font-mono text-base font-semibold text-[#141413] tabular-nums mt-0.5">
                  {activeConfigured}/{activeProject.components.length}
                </p>
              </div>
              <div>
                <p className="text-[#76766E]">Validation</p>
                <p className="font-mono text-base font-semibold text-[#141413] tabular-nums mt-0.5">
                  {activeTestsPassed}/{activeProject.tests.length} pass
                </p>
              </div>
              <div>
                <p className="text-[#76766E]">Evidence Items</p>
                <p className="font-mono text-base font-semibold text-[#141413] tabular-nums mt-0.5">
                  {activeProject.evidence.length}
                </p>
              </div>
              <div>
                <p className="text-[#76766E]">Last Updated</p>
                <p className="font-mono text-sm font-medium text-[#141413] tabular-nums mt-1">
                  {formatDate(activeProject.lastUpdated)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={STUDIO_SPRING}
                onClick={() => onOpenCapstone(activeProject.id)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#F2B705] hover:bg-[#E0A800] text-[#141413] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_20px_-10px_rgba(242,183,5,0.65)]"
              >
                <Box className="w-3.5 h-3.5" />
                Launch 3D Workspace
                <ArrowRight className="w-3.5 h-3.5" />
              </motion.button>
              <button
                type="button"
                onClick={() => onOpenCertificate(activeProject.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full border border-[#E5E3DC] bg-white text-[#141413] text-xs font-medium hover:border-[#141413] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5 text-[#9A7200]" />
                Certificate
              </button>
            </div>
          </div>
        </motion.section>

        {/* Three Distinct Capstone Tracks */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#141413]">
              Capstone Workspaces
            </h2>
            <span className="text-xs text-[#76766E]">Saved automatically in browser storage</span>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {projectList.map((proj, index) => {
              const meta = CAPSTONE_META[proj.id];
              const style = TRACK_STYLE[proj.id];
              const Icon = style.icon;
              const done = proj.milestones.filter((m) => m.completed).length;
              const pct = Math.round((done / Math.max(1, proj.milestones.length)) * 100);
              const passed = proj.tests.filter((t) => t.status === 'PASS').length;
              const isCurrent = proj.id === activeProject.id;

              return (
                <motion.article
                  key={proj.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, delay: 0.1 + index * 0.08, ease: STUDIO_EASE }}
                  className={`studio-surface studio-surface-hover rounded-2xl p-6 flex flex-col justify-between gap-6 bg-gradient-to-br ${style.bg}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-[#76766E]">
                          <span className="font-mono font-semibold text-[#141413]">0{index + 1}</span>
                          <span>·</span>
                          <span>{proj.code}</span>
                          <span>·</span>
                          <span className={`font-medium ${statusTone(proj.status)}`}>
                            {proj.status}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#141413]">
                          {proj.title}
                        </h3>
                        <p className="text-xs text-[#52524C]">{meta.environmentLabel}</p>
                      </div>
                      <Icon className={`w-5 h-5 shrink-0 ${style.iconColor}`} />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#76766E]">
                          {isCurrent ? 'Active Capstone' : 'Progress'}
                        </span>
                        <span className="font-mono text-[#141413] font-semibold tabular-nums">
                          {pct}%
                        </span>
                      </div>
                      <AnimatedProgressBar
                        value={pct}
                        tone={proj.id === 'agriculture' ? 'green' : 'amber'}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                      <div>
                        <span className="text-[#76766E] block text-[11px]">Stages</span>
                        <span className="font-mono font-semibold text-[#141413] tabular-nums">
                          {done}/{proj.milestones.length}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#76766E] block text-[11px]">Checks</span>
                        <span className="font-mono font-semibold text-[#141413] tabular-nums">
                          {passed}/{proj.tests.length}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#76766E] block text-[11px]">Evidence</span>
                        <span className="font-mono font-semibold text-[#141413] tabular-nums">
                          {proj.evidence.length}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E5E3DC] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#76766E] tabular-nums">
                      {formatDate(proj.lastUpdated)}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCertificate(proj.id)}
                        className="px-2.5 py-1 text-xs font-medium text-[#52524C] hover:text-[#141413] transition-colors cursor-pointer"
                      >
                        Certificate
                      </button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onOpenCapstone(proj.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#141413] text-white text-xs font-medium hover:bg-[#2A2A27] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Play className="w-3 h-3 text-[#F2B705]" />
                        Open Studio
                      </motion.button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* Activity & Run History */}
        <section className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 studio-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E3DC] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-[#9A7200]" />
                <h3 className="font-display text-sm font-semibold text-[#141413]">
                  Recent Engineering Activity
                </h3>
              </div>
              <span className="text-xs font-mono text-[#76766E] tabular-nums">
                {Math.min(6, state.activities.length)} entries
              </span>
            </div>
            <div className="divide-y divide-[#F0EFE9]">
              {state.activities.slice(0, 6).map((act) => (
                <div key={act.id} className="px-5 py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#141413]">{act.action}</p>
                    <p className="text-xs text-[#52524C] mt-0.5 truncate">{act.detail}</p>
                  </div>
                  <div className="text-right shrink-0 text-[11px] text-[#76766E] font-mono tabular-nums">
                    <p className="text-[#141413]">{CAPSTONE_META[act.capstoneId].shortTitle}</p>
                    <p className="mt-0.5">{formatTime(act.timestamp)}</p>
                  </div>
                </div>
              ))}
              {state.activities.length === 0 && (
                <div className="p-8 text-center text-xs text-[#76766E]">
                  No activity recorded yet. Open a capstone workspace to begin.
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 studio-surface rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E3DC] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#9A7200]" />
                <h3 className="font-display text-sm font-semibold text-[#141413]">
                  Simulation Run History
                </h3>
              </div>
              <span className="text-xs font-mono text-[#76766E] tabular-nums">
                {Math.min(5, state.simulationRuns.length)} runs
              </span>
            </div>
            <div className="divide-y divide-[#F0EFE9]">
              {state.simulationRuns.slice(0, 5).map((run) => (
                <div key={run.id} className="px-5 py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#141413]">
                      {CAPSTONE_META[run.capstoneId].shortTitle}
                    </span>
                    <span
                      className={`font-mono text-[11px] font-medium ${
                        run.outcome === 'Completed'
                          ? 'text-[#15803D]'
                          : run.outcome === 'Fault Detected'
                          ? 'text-[#B91C1C]'
                          : 'text-[#76766E]'
                      }`}
                    >
                      {run.outcome}
                    </span>
                  </div>
                  <p className="text-xs text-[#52524C]">{run.summary}</p>
                  <p className="text-[11px] font-mono text-[#76766E] tabular-nums">
                    Duration {run.durationSec}s · {formatTime(run.startedAt)}
                  </p>
                </div>
              ))}
              {state.simulationRuns.length === 0 && (
                <div className="p-8 text-center text-xs text-[#76766E]">
                  No simulation runs logged yet.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Portfolio Link */}
        <section className="studio-surface rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-full bg-[#FFF8E1] border border-[#F2B705]/60 text-[#9A7200] flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#141413]">
                Engineering Portfolio &amp; Validated Milestones
              </p>
              <p className="text-xs text-[#52524C]">
                Inspect earned engineering achievements and preview demo completion certificates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E5E3DC] bg-white text-xs font-semibold text-[#141413] hover:border-[#141413] transition-colors cursor-pointer whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
            Open Portfolio
          </button>
        </section>
      </main>
    </div>
  );
}
