import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Flame,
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

export default function MasterProgressPage({ onOpenModule, onOpenVault }) {
  const [dash, setDash] = useState(null);
  const [modules, setModules] = useState([]);
  const [selectedModId, setSelectedModId] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const headers = { Authorization: `Bearer ${token}` };
      const [dashRes, modRes] = await Promise.all([
        fetch(`${API_BASE}/api/course/dashboard`, { headers }),
        fetch(`${API_BASE}/api/modules`, { headers }),
      ]);
      const dashJson = await dashRes.json();
      const modJson = await modRes.json();
      if (!dashRes.ok || !dashJson?.success) {
        throw new Error(dashJson?.message || `Failed to load progress (${dashRes.status})`);
      }
      setDash(dashJson.data);
      const list = Array.isArray(modJson?.data) ? modJson.data : [];
      setModules(list);
      if (dashJson.data?.courseProgress?.currentModuleId) {
        setSelectedModId(dashJson.data.courseProgress.currentModuleId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load My Progress.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    window.addEventListener('cp:progress-updated', loadAll);
    return () => window.removeEventListener('cp:progress-updated', loadAll);
  }, [loadAll]);

  const moduleMetrics = useMemo(() => {
    return modules.map((m) => {
      const p = m.progress || {};
      const lessons = p.lessonsCompleted || 0;
      const labs = p.labsCompleted || 0;
      const proj = p.miniProjectStatus === 'completed' ? 1 : 0;
      const doneUnits = lessons + labs + proj;
      const pct = Math.min(100, Math.round((doneUnits / 10) * 100));
      const status =
        doneUnits >= 10 ? 'completed' : doneUnits > 0 ? 'in_progress' : 'not_started';
      return {
        ...m,
        lessonsDone: lessons,
        labsDone: labs,
        projDone: proj === 1,
        pct,
        status,
        shortLabel: `M${String(m.moduleId).padStart(2, '0')}`,
      };
    });
  }, [modules]);

  const selectedMod =
    moduleMetrics.find((m) => m.moduleId === selectedModId) || moduleMetrics[0] || null;

  if (loading) {
    return (
      <main className="mx-auto max-w-[1320px] px-5 py-6" role="status">
        <div className="mb-5 h-32 animate-pulse rounded-2xl bg-[#eceef2]" />
        <div className="h-64 animate-pulse rounded-2xl bg-[#eceef2]" />
      </main>
    );
  }

  if (error || !dash) {
    return (
      <main className="mx-auto max-w-[1320px] px-5 py-6">
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
          <div>
            <h2 className="font-semibold">My Progress unavailable</h2>
            <p className="mt-0.5 text-sm">{error || 'No progress data returned.'}</p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      </main>
    );
  }

  const { courseProgress, streak, heatmap28Days = [], skills = [], learningAnalytics, xp } = dash;
  const totalDoneUnits =
    courseProgress.completedLessons +
    courseProgress.completedLabs +
    courseProgress.completedProjects +
    courseProgress.completedCapstones;
  const totalProgramUnits =
    courseProgress.totalLessons +
    courseProgress.totalLabs +
    courseProgress.totalProjects +
    courseProgress.totalCapstones;
  const remainingUnits = Math.max(0, totalProgramUnits - totalDoneUnits);

  return (
    <main className="mx-auto max-w-[1320px] px-5 py-5 space-y-5 bg-[#f7f7f5]" style={{ color: '#0d0f12' }}>
      {/* Hero Overview: Complete 90-Day Robotics & IoT Program */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="border border-[#d8dbe2] bg-white px-5 py-4"
        style={{
          borderRadius: '4px 20px 4px 20px',
          backgroundImage:
            'linear-gradient(to right, rgba(13,15,18,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(13,15,18,0.03) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Animated Overall Progress Ring */}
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
                  animate={{
                    pathLength: Math.max(
                      courseProgress.overallPercent > 0 ? 0.03 : 0,
                      courseProgress.overallPercent / 100
                    ),
                  }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                {courseProgress.overallPercent}%
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#6b7280]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f2b705] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#f2b705]" />
                </span>
                90-DAY MASTER ENGINEERING PROGRAM
              </div>
              <h1 className="font-['Space_Grotesk'] text-xl font-bold tracking-tight" style={{ color: '#0d0f12' }}>
                Complete Course Progress
              </h1>
              <p className="mt-0.5 text-xs text-[#52524c]">
                {totalDoneUnits} completed · {remainingUnits} remaining · Active Module{' '}
                {String(courseProgress.currentModuleId).padStart(2, '0')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap divide-x divide-[#e4e6eb] border border-[#d8dbe2] bg-white" style={{ borderRadius: '4px 12px 4px 12px' }}>
            {[
              { label: 'MODULES', value: `${courseProgress.completedModules}/${courseProgress.totalModules}` },
              { label: 'LESSONS', value: `${courseProgress.completedLessons}/${courseProgress.totalLessons}` },
              { label: 'LABS', value: `${courseProgress.completedLabs}/${courseProgress.totalLabs}` },
              { label: 'PROJECTS', value: `${courseProgress.completedProjects}/${courseProgress.totalProjects}` },
              { label: 'CAPSTONES', value: `${courseProgress.completedCapstones}/${courseProgress.totalCapstones}` },
            ].map((s) => (
              <div key={s.label} className="px-3.5 py-2 text-right min-w-[74px]">
                <div className="font-mono text-[9px] font-semibold tracking-[0.12em] text-[#8a909c]">
                  {s.label}
                </div>
                <div className="font-mono text-sm font-bold text-[#0d0f12] tabular-nums">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Interactive 18-Module Engineering Journey Map */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08 }}
        className="border border-[#d8dbe2] bg-white p-5"
        style={{ borderRadius: '4px 18px 4px 18px' }}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
            Interactive 18-Module Journey Map
          </h2>
          <div className="flex items-center gap-3 font-mono text-[10px] text-[#6b7280]">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0d0f12]" /> Completed</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#f2b705]" /> In Progress</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#e4e6eb]" /> Not Started</span>
          </div>
        </div>

        {/* Connected Horizontal Node Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
          {moduleMetrics.map((m) => {
            const isActive = m.moduleId === selectedModId;
            return (
              <button
                key={m.moduleId}
                type="button"
                onClick={() => setSelectedModId(m.moduleId)}
                className={`flex shrink-0 flex-col items-center rounded-lg border px-2.5 py-2 font-mono text-[10px] transition ${
                  isActive
                    ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                    : m.status === 'completed'
                    ? 'border-[#0d0f12] bg-[#f4f5f7] text-[#0d0f12]'
                    : m.status === 'in_progress'
                    ? 'border-[#f2b705] bg-[#fffbeb] text-[#0d0f12]'
                    : 'border-[#e4e6eb] bg-white text-[#6b7280] hover:border-[#0d0f12]'
                }`}
              >
                <span className="font-bold">{m.shortLabel}</span>
                <span className={`mt-0.5 text-[9px] ${isActive ? 'text-[#f2b705]' : 'opacity-75'}`}>
                  {m.pct}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Module Inspector Strip */}
        {selectedMod && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#eceef2] pt-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#6b7280]">
                Module {String(selectedMod.moduleId).padStart(2, '0')} · {selectedMod.status.replace('_', ' ')}
              </div>
              <div className="font-['Space_Grotesk'] text-sm font-bold text-[#0d0f12]">
                {selectedMod.title}
              </div>
              <div className="mt-0.5 text-[11px] text-[#52524c]">
                Lessons {selectedMod.lessonsDone}/6 · Labs {selectedMod.labsDone}/3 · Mini Project{' '}
                {selectedMod.projDone ? 'Completed' : 'Pending'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenModule?.(selectedMod.moduleId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d0f12] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1f2937]"
            >
              Open Module <ArrowUpRight className="h-3.5 w-3.5 text-[#f2b705]" />
            </button>
          </div>
        )}
      </motion.section>

      {/* Streak Heatmap + Module Comparison Chart */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.14 }}
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div
          className="border border-[#d8dbe2] bg-white p-5 lg:col-span-5"
          style={{ borderRadius: '4px 18px 4px 18px' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
              <Flame className="h-4 w-4 text-[#f2b705]" /> IST Streak &amp; Heatmap
            </h2>
            <span className="font-mono text-[10px] text-[#6b7280]">{streak.istDate}</span>
          </div>
          <div className="mb-3 flex items-baseline gap-4">
            <div>
              <div className="font-mono text-2xl font-bold text-[#0d0f12] tabular-nums">
                {streak.currentStreak}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Current Streak</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-[#272a31] tabular-nums">
                {streak.longestStreak}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Longest</div>
            </div>
            <div>
              <div className="font-mono text-lg font-bold text-[#272a31] tabular-nums">
                {learningAnalytics?.totalActiveDays || 0}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Active Days</div>
            </div>
          </div>
          <div className="grid grid-cols-14 gap-1.5">
            {heatmap28Days.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.activities} activities (+${cell.xpEarned} XP)`}
                className={`aspect-square rounded-[4px] transition-transform hover:scale-110 ${
                  cell.level === 0
                    ? 'bg-[#f1f2f5]'
                    : cell.level === 1
                    ? 'bg-[#fde68a]'
                    : cell.level === 2
                    ? 'bg-[#f2b705]'
                    : cell.level === 3
                    ? 'bg-[#3f3f46]'
                    : 'bg-[#0d0f12]'
                }`}
              />
            ))}
          </div>
        </div>

        <div
          className="border border-[#d8dbe2] bg-white p-5 lg:col-span-7"
          style={{ borderRadius: '4px 18px 4px 18px' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
              <TrendingUp className="h-4 w-4 text-[#c99400]" /> Module-Wise Completion
            </h2>
            <span className="font-mono text-[10px] text-[#6b7280]">18 Modules</span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moduleMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eceef2" />
                <XAxis dataKey="shortLabel" tick={{ fontSize: 10, fill: '#52524c' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#52524c' }} />
                <Tooltip />
                <Bar dataKey="pct" name="Completion %" fill="#0d0f12" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.section>

      {/* Skill Tracks + Recent Activity */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.2 }}
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div
          className="border border-[#d8dbe2] bg-white p-5 lg:col-span-7"
          style={{ borderRadius: '4px 18px 4px 18px' }}
        >
          <h2 className="mb-3 font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
            Engineering Skill Tracks
          </h2>
          <div className="space-y-3">
            {skills.map((s) => (
              <div key={s.id}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-semibold text-[#0d0f12]">{s.label}</span>
                  <span className="font-mono text-[11px] text-[#52524c] tabular-nums">{s.percent}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden bg-[#eceef2]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(s.percent > 0 ? 3 : 0, s.percent)}%` }}
                    transition={{ duration: 0.7 }}
                    className="h-full bg-[#0d0f12]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="border border-[#d8dbe2] bg-white p-5 lg:col-span-5"
          style={{ borderRadius: '4px 18px 4px 18px' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
              <Activity className="h-4 w-4 text-[#c99400]" /> Recent Verified Activity
            </h2>
            <button
              type="button"
              onClick={onOpenVault}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0d0f12] hover:underline"
            >
              <Award className="h-3.5 w-3.5 text-[#f2b705]" /> Vault
            </button>
          </div>
          {(xp?.recentTransactions || []).length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6b7280]">No activity recorded yet.</p>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {(xp?.recentTransactions || []).slice(0, 8).map((tx) => (
                <div key={tx._id} className="flex items-center justify-between gap-2 rounded-lg border border-[#eceef2] bg-[#fafbfc] px-3 py-2 text-xs">
                  <span className="truncate font-medium text-[#0d0f12]">{tx.description}</span>
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0d0f12]" />
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.section>
    </main>
  );
}
