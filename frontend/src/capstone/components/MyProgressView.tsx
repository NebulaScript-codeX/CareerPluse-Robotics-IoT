import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const API_BASE = 'http://localhost:5000';

interface Milestone {
  id: string;
  label: string;
  completed: boolean;
}

interface ProjectTracker {
  id: string;
  capstoneNumber: number;
  title: string;
  shortTitle: string;
  description: string;
  status: string;
  percent: number;
  completedMilestones: number;
  totalMilestones: number;
  milestones: Milestone[];
  simulationsCount: number;
  validationsCount: number;
  failedTestsCount: number;
  codeSavesCount: number;
  reportsCount: number;
  lastActivityAt: string | null;
  currentStage: string;
}

interface ActivityEvent {
  _id: string;
  projectId: string;
  eventType: string;
  title: string;
  detail?: string;
  timestamp: string;
}

interface ProgressResponse {
  summary: {
    overallPercent: number;
    totalProjects: number;
    started: number;
    inProgress: number;
    submitted: number;
    approved: number;
    totalSimulations: number;
    totalValidations: number;
    totalCodeSaves: number;
    totalReports: number;
    totalFailedTests: number;
  };
  projects: ProjectTracker[];
  achievements: { id: string; label: string; unlocked: boolean }[];
  recentActivity: ActivityEvent[];
}

interface AnalyticsResponse {
  projectComparison: {
    name: string;
    completion: number;
    simulations: number;
    validations: number;
    codeSaves: number;
  }[];
  activityByDay: { date: string; count: number }[];
}

interface MyProgressViewProps {
  onOpenCapstone?: () => void;
}

function formatDate(iso: string | null) {
  if (!iso) return 'No activity yet';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function MyProgressView({ onOpenCapstone }: MyProgressViewProps) {
  const [data, setData] = useState<ProgressResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const headers = { Authorization: `Bearer ${token}` };
      const [progRes, anaRes] = await Promise.all([
        fetch(`${API_BASE}/api/capstone/progress`, { headers }),
        fetch(`${API_BASE}/api/capstone/progress/analytics`, { headers }),
      ]);
      const progJson = await progRes.json();
      const anaJson = await anaRes.json();
      if (!progRes.ok || !progJson?.success) {
        throw new Error(progJson?.message || `Failed to load progress (${progRes.status})`);
      }
      setData(progJson.data);
      if (anaJson?.success) setAnalytics(anaJson.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Capstone progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-6" role="status">
        <div className="mb-5 h-32 animate-pulse rounded-2xl bg-[#eceef2]" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-2xl bg-[#eceef2]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#eceef2]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#eceef2]" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-6xl px-5 py-6">
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
          <div>
            <h2 className="font-semibold">My Progress unavailable</h2>
            <p className="mt-0.5 text-sm">{error || 'No progress data returned.'}</p>
          </div>
          <button
            type="button"
            onClick={loadProgress}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      </main>
    );
  }

  const { summary, projects, achievements, recentActivity } = data;

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-6 space-y-6 bg-[#f7f7f5]" style={{ color: '#0d0f12' }}>
      {/* Editorial Engineering Strip — Module-page aesthetic, zero big hover lifts */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="border border-[#d8dbe2] bg-white px-6 py-5"
        style={{
          borderRadius: '4px 22px 4px 22px',
          backgroundImage:
            'linear-gradient(to right, rgba(13,15,18,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(13,15,18,0.03) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {/* Animated Radial Progress Gauge */}
            <div className="relative h-16 w-16 shrink-0">
              <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90">
                <circle cx="32" cy="32" r="26" fill="none" stroke="#eceef2" strokeWidth="5" />
                <motion.circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#0d0f12"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: Math.max(summary.overallPercent > 0 ? 0.03 : 0, summary.overallPercent / 100) }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-xs font-bold text-[#0d0f12] tabular-nums">
                  {summary.overallPercent}%
                </span>
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.18em] text-[#6b7280]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f2b705] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#f2b705]" />
                </span>
                CAPSTONE TELEMETRY · LIVE SYNC
              </div>
              <h1 className="font-display text-2xl font-bold tracking-[-0.03em]" style={{ color: '#0d0f12' }}>
                Engineering Progress Ledger
              </h1>
              <p className="mt-0.5 text-xs text-[#52524c]">
                Verified milestone state, simulation counts, and build chronology across all three flagship systems.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap divide-x divide-[#e4e6eb] border border-[#d8dbe2] bg-white" style={{ borderRadius: '4px 12px 4px 12px' }}>
            {[
              { label: 'OVERALL', value: `${summary.overallPercent}%`, accent: true },
              { label: 'STARTED', value: `${summary.started}/3` },
              { label: 'SUBMITTED', value: `${summary.submitted}/3` },
              { label: 'SIMS', value: String(summary.totalSimulations) },
              { label: 'VALIDATED', value: String(summary.totalValidations) },
              { label: 'REPORTS', value: String(summary.totalReports) },
            ].map((stat) => (
              <div key={stat.label} className="px-3.5 py-2 text-right min-w-[74px]">
                <div className="font-mono text-[9px] font-semibold tracking-[0.14em] text-[#8a909c]">
                  {stat.label}
                </div>
                <div
                  className={`font-mono text-base font-bold tabular-nums ${
                    stat.accent ? 'text-[#0d0f12]' : 'text-[#272a31]'
                  }`}
                >
                  {stat.accent && (
                    <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[#f2b705] align-middle" />
                  )}
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 3 Chamfered Project Progress Tracks (Staggered Reveal, Hairline Precision) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {projects.map((p, idx) => (
          <motion.article
            key={p.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="group flex flex-col justify-between border border-[#d8dbe2] bg-white p-3.5 transition-colors duration-200 hover:border-[#0d0f12]"
            style={{ borderRadius: '4px 14px 4px 14px' }}
          >
            <div>
              <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#eceef2] pb-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0d0f12]">
                  CP—0{p.capstoneNumber}
                </span>
                <span
                  className={`font-mono text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 ${
                    p.status === 'approved' || p.status === 'submitted'
                      ? 'bg-[#0d0f12] text-[#f2b705]'
                      : p.status === 'in_progress'
                      ? 'bg-[#f2b705]/20 text-[#7a5900]'
                      : 'bg-[#f1f2f5] text-[#6b7280]'
                  }`}
                  style={{ borderRadius: '2px' }}
                >
                  {p.status.replace('_', ' ')}
                </span>
              </div>
              <h2 className="font-display text-sm font-bold tracking-tight" style={{ color: '#0d0f12' }}>
                {p.title}
              </h2>
              <p className="mt-0.5 text-[11px] leading-snug text-[#52524c] line-clamp-2">{p.description}</p>

              <div className="mt-2.5">
                <div className="mb-1 flex items-baseline justify-between font-mono text-[10px]">
                  <span className="text-[#6b7280]">
                    STAGE {p.completedMilestones}/{p.totalMilestones}
                  </span>
                  <span className="font-bold text-[#0d0f12] tabular-nums">{p.percent}%</span>
                </div>
                <div className="h-[3px] w-full overflow-hidden bg-[#eceef2]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(p.percent > 0 ? 4 : 0, p.percent)}%` }}
                    transition={{ duration: 0.7, delay: 0.15 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full bg-[#0d0f12]"
                  />
                </div>
              </div>

              <ul className="mt-2.5 space-y-1 border-t border-[#eceef2] pt-2">
                {p.milestones.slice(0, 4).map((m) => (
                  <li key={m.id} className="flex items-center gap-1.5 text-[10px] text-[#52524c]">
                    {m.completed ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[#0d0f12]" />
                    ) : (
                      <Circle className="h-3 w-3 shrink-0 text-[#d1d5db]" />
                    )}
                    <span className={m.completed ? 'font-medium text-[#0d0f12]' : ''}>{m.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-[#eceef2] pt-2">
              <span className="inline-flex items-center gap-1 font-mono text-[9px] text-[#76766e]">
                <Clock className="h-2.5 w-2.5" /> {formatDate(p.lastActivityAt)}
              </span>
              <button
                type="button"
                onClick={onOpenCapstone}
                className="inline-flex items-center gap-1 border-b border-transparent pb-0.5 text-[11px] font-bold text-[#0d0f12] transition-colors group-hover:border-[#f2b705]"
              >
                Open <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </motion.article>
        ))}
      </section>

      {/* Analytics + Timeline */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div
          className="border border-[#d8dbe2] bg-white p-5 lg:col-span-7"
          style={{ borderRadius: '4px 18px 4px 18px' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold" style={{ color: '#141413' }}>
              <TrendingUp className="h-4 w-4 text-[#C99400]" /> Project Completion Comparison
            </h2>
            <span className="text-[11px] text-[#76766E]">Real MongoDB metrics</span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.projectComparison || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEEE8" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#52524C' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#52524C' }} />
                <Tooltip />
                <Bar dataKey="completion" name="Completion %" fill="#141413" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div
          className="border border-[#d8dbe2] bg-white p-5 lg:col-span-5"
          style={{ borderRadius: '4px 18px 4px 18px' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold" style={{ color: '#141413' }}>
              <Activity className="h-4 w-4 text-[#C99400]" /> Engineering Journey Timeline
            </h2>
          </div>
          {recentActivity.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#76766E]">
              No engineering events recorded yet. Open a Capstone workspace to begin tracking.
            </p>
          ) : (
            <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
              {recentActivity.map((ev) => (
                <div key={ev._id} className="rounded-xl border border-[#F0EFEA] bg-[#FAF9F6] px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#141413]">{ev.title}</span>
                    <span className="text-[10px] text-[#76766E]">{formatDate(ev.timestamp)}</span>
                  </div>
                  <div className="text-[10px] text-[#52524C]">{ev.projectId} · {ev.eventType.replace('_', ' ')}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.section>

      {/* Achievements & Highlights */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="border border-[#d8dbe2] bg-white p-5"
        style={{ borderRadius: '4px 18px 4px 18px' }}
      >
        <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-bold" style={{ color: '#141413' }}>
          <Award className="h-4 w-4 text-[#C99400]" /> Engineering Highlights
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {achievements.map((a) => (
            <div
              key={a.id}
              className={`rounded-xl border px-3 py-2.5 text-center ${
                a.unlocked
                  ? 'border-[#141413] bg-[#141413] text-white'
                  : 'border-[#ECEEE8] bg-[#FAF9F6] text-[#76766E]'
              }`}
            >
              <CheckCircle2
                className={`mx-auto mb-1 h-4 w-4 ${a.unlocked ? 'text-[#F2B705]' : 'text-[#D1D5DB]'}`}
              />
              <div className="text-[10px] font-semibold leading-tight">{a.label}</div>
            </div>
          ))}
        </div>
      </motion.section>
    </main>
  );
}
