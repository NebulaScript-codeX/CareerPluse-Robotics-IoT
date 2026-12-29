import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Award,
  CalendarClock,
  CheckCircle2,
  Cpu,
  Flame,
  FolderGit2,
  Play,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import './studentDashboard.css';
import { BadgeSnapshotImg } from '../../vault/components/BadgeSnapshotImg';

const API_BASE = 'http://localhost:5000';

function formatShortDate(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export default function StudentDashboardOverview({ student, onNavigate }) {
  const [data, setData] = useState(null);
  const [showcaseBadges, setShowcaseBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [savingPlanner, setSavingPlanner] = useState(false);
  const [plannerForm, setPlannerForm] = useState({
    dailyMinutes: 60,
    daysPerWeek: 5,
    preferredTimeSlot: 'evening',
  });

  const fetchDashboard = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/course/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Dashboard request failed (${res.status})`);
      const payload = await res.json();
      if (!payload?.success || !payload?.data) {
        throw new Error(payload?.message || 'Incomplete dashboard response.');
      }
      setData(payload.data);
      setPlannerForm({
        dailyMinutes: payload.data.studyPlanner?.dailyMinutes || 60,
        daysPerWeek: payload.data.studyPlanner?.daysPerWeek || 5,
        preferredTimeSlot: payload.data.studyPlanner?.preferredTimeSlot || 'evening',
      });
      fetch(`${API_BASE}/api/vault`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((v) => {
          const all = v?.achievements || [];
          const priority = [
            ...all.filter((a) => a.status === 'ready'),
            ...all.filter((a) => a.status === 'claimed'),
            ...all
              .filter((a) => a.status === 'in_progress')
              .sort((a, b) => (b.progressPercent || 0) - (a.progressPercent || 0)),
            ...all.filter((a) => a.status === 'locked'),
          ];
          setShowcaseBadges(priority.slice(0, 3));
        })
        .catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    window.addEventListener('cp:progress-updated', fetchDashboard);
    return () => window.removeEventListener('cp:progress-updated', fetchDashboard);
  }, [fetchDashboard]);

  const handleClaimDailyXP = async () => {
    if (claiming) return;
    setClaiming(true);
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/v1/xp/daily-claim`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (res.status === 409) {
        toast('Daily 1 XP already claimed for today (IST).', { icon: '✓' });
      } else if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to claim daily XP.');
      } else {
        toast.success('Claimed +1 Daily XP & streak maintained (IST)!');
      }
      await fetchDashboard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not claim daily XP.');
    } finally {
      setClaiming(false);
    }
  };

  const handleSavePlanner = async (e) => {
    e.preventDefault();
    if (savingPlanner) return;
    setSavingPlanner(true);
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/dashboard/study-preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(plannerForm),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to save study planner.');
      }
      toast.success('Study planner saved & estimates updated.');
      await fetchDashboard();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save study planner.');
    } finally {
      setSavingPlanner(false);
    }
  };

  if (loading) {
    return (
      <main className="cp-sd-wrap" role="status" aria-label="Loading dashboard">
        <div className="cp-sd-kpi-grid">
          <div className="cp-sd-skeleton" />
          <div className="cp-sd-skeleton" />
          <div className="cp-sd-skeleton" />
          <div className="cp-sd-skeleton" />
        </div>
        <div className="cp-sd-skeleton" style={{ height: 140, marginBottom: 20 }} />
        <div className="cp-sd-grid-main">
          <div className="cp-sd-skeleton" style={{ height: 280 }} />
          <div className="cp-sd-skeleton" style={{ height: 280 }} />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="cp-sd-wrap">
        <div className="cp-sd-error" role="alert">
          <div>
            <strong>Unable to load Robotics &amp; IoT Command Center</strong>
            <div style={{ fontSize: '0.86rem', marginTop: 4 }}>{error || 'No data returned.'}</div>
          </div>
          <button type="button" className="cp-sd-btn-ghost" onClick={fetchDashboard}>
            <RefreshCw size={15} /> Retry
          </button>
        </div>
      </main>
    );
  }

  const {
    xp,
    streak,
    courseProgress,
    skills,
    upcomingMilestones,
    recentProjects,
    weeklyActivity,
    heatmap28Days,
    learningAnalytics,
    studyPlanner,
    continueLearning,
  } = data;

  const maxWeeklyAct = Math.max(1, ...weeklyActivity.map((d) => d.activities || 0));
  const studentName = student?.fullName || student?.name || data.student?.fullName || 'Engineer';

  return (
    <main className="cp-sd-wrap">
      {/* Top Right Status Pills */}
      <div className="mb-3 flex items-center justify-end gap-2">
        <div
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d8dbe2] bg-[#0d0f12] px-3.5 py-2 text-xs font-bold text-white"
          title={`Total XP: ${xp.totalXP.toLocaleString()} / ${xp.maxXP.toLocaleString()} (${xp.rank.currentRank})`}
        >
          <Zap size={14} className="text-[#f2b705]" />
          <span className="font-mono tabular-nums">
            {xp.totalXP.toLocaleString()} / {xp.maxXP.toLocaleString()} XP
          </span>
        </div>
        <div
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d8dbe2] bg-[#0d0f12] px-3.5 py-2 text-xs font-bold text-white"
          title={`Daily Streak (IST): ${streak.currentStreak} day(s) · Best: ${streak.longestStreak}d`}
        >
          <Flame size={14} className="text-[#f2b705]" />
          <span className="font-mono tabular-nums">{streak.currentStreak}d</span>
        </div>
      </div>

      {/* Header */}
      <header className="cp-sd-hero">
        <div>
          <div className="cp-sd-kicker">
            <span className="cp-sd-kicker-dot" />
            CareerPluse Robotics &amp; IoT Command Center
          </div>
          <h1 className="cp-sd-title">Welcome back, {studentName}</h1>
          <p className="cp-sd-subtitle">
            {courseProgress.completedModules}/{courseProgress.totalModules} modules completed ·{' '}
            {courseProgress.overallPercent}% program progress · IST {streak.istDate}
          </p>
        </div>

        <div className="cp-sd-hero-actions">
          <button
            type="button"
            className="cp-sd-btn-yellow"
            onClick={handleClaimDailyXP}
            disabled={claiming || xp.dailyClaim?.collectedToday}
          >
            {xp.dailyClaim?.collectedToday ? (
              <>
                <CheckCircle2 size={16} /> Claimed Today (IST)
              </>
            ) : (
              <>
                <Sparkles size={16} /> {claiming ? 'Claiming…' : 'Claim Daily +1 XP'}
              </>
            )}
          </button>
          <button
            type="button"
            className="cp-sd-btn-ghost"
            onClick={() => onNavigate?.('course-map')}
          >
            Course Map <ArrowRight size={15} />
          </button>
        </div>
      </header>

      {/* Top KPI Cards */}
      <section className="cp-sd-kpi-grid" aria-label="Core engineering metrics">
        <article className="cp-sd-kpi-card dark">
          <div className="cp-sd-kpi-top">
            <span className="cp-sd-kpi-label">Total XP</span>
            <span className="cp-sd-kpi-icon">
              <Zap size={17} />
            </span>
          </div>
          <div className="cp-sd-kpi-value">
            {xp.totalXP.toLocaleString()} <small>/ {xp.maxXP.toLocaleString()}</small>
          </div>
          <div className="cp-sd-bar-track">
            <div className="cp-sd-bar-fill yellow" style={{ width: `${Math.max(2, xp.overallXPPercent)}%` }} />
          </div>
          <div className="cp-sd-kpi-meta">
            <span>{xp.overallXPPercent}% to mastery</span>
            <span>+{xp.dailyXP} XP today</span>
          </div>
        </article>

        <article className="cp-sd-kpi-card">
          <div className="cp-sd-kpi-top">
            <span className="cp-sd-kpi-label">Current Rank</span>
            <span className="cp-sd-kpi-icon">
              <Award size={17} />
            </span>
          </div>
          <div className="cp-sd-kpi-value" style={{ fontSize: '1.35rem', lineHeight: 1.2 }}>
            {xp.rank.currentRank}
          </div>
          <div className="cp-sd-bar-track">
            <div className="cp-sd-bar-fill" style={{ width: `${Math.max(2, xp.rank.progressPercentage)}%` }} />
          </div>
          <div className="cp-sd-kpi-meta">
            <span>Level {xp.rank.currentLevel} / 7</span>
            <span>
              {xp.rank.nextRank ? `${xp.rank.xpRemaining} XP to next` : 'Max rank reached'}
            </span>
          </div>
        </article>

        <article className="cp-sd-kpi-card">
          <div className="cp-sd-kpi-top">
            <span className="cp-sd-kpi-label">Daily Streak (IST)</span>
            <span className="cp-sd-kpi-icon">
              <Flame size={17} />
            </span>
          </div>
          <div className="cp-sd-kpi-value">
            {streak.currentStreak} <small>{streak.currentStreak === 1 ? 'day' : 'days'}</small>
          </div>
          <div className="cp-sd-kpi-meta">
            <span>Best: {streak.longestStreak} days</span>
            <span>{streak.activeToday ? 'Active today' : 'Pending today'}</span>
          </div>
        </article>

        <article className="cp-sd-kpi-card">
          <div className="cp-sd-kpi-top">
            <span className="cp-sd-kpi-label">Course Progress</span>
            <span className="cp-sd-kpi-icon">
              <Cpu size={17} />
            </span>
          </div>
          <div className="cp-sd-kpi-value">
            {courseProgress.overallPercent}%
          </div>
          <div className="cp-sd-bar-track">
            <div className="cp-sd-bar-fill yellow" style={{ width: `${Math.max(2, courseProgress.overallPercent)}%` }} />
          </div>
          <div className="cp-sd-kpi-meta">
            <span>{courseProgress.completedLessons}/{courseProgress.totalLessons} lessons</span>
            <span>{courseProgress.completedLabs}/{courseProgress.totalLabs} labs</span>
          </div>
        </article>
      </section>

      {/* Continue Learning */}
      {continueLearning && (
        <section className="cp-sd-continue" aria-label="Continue learning">
          <div>
            <div className="cp-sd-continue-badge">
              <Play size={12} /> {continueLearning.status === 'in_progress' ? 'Continue Learning' : 'Next Recommended Lesson'}
            </div>
            <h2>
              Module {continueLearning.moduleId}: {continueLearning.moduleTitle}
            </h2>
            <p>
              Lesson {continueLearning.lessonNumber} — {continueLearning.lessonTitle}
            </p>
          </div>
          <button
            type="button"
            className="cp-sd-btn-yellow"
            onClick={() => onNavigate?.('modules')}
          >
            Resume Module <ArrowRight size={16} />
          </button>
        </section>
      )}

      {/* Skills + Weekly Activity */}
      <section className="cp-sd-grid-main">
        <article className="cp-sd-panel">
          <div className="cp-sd-panel-head">
            <h3 className="cp-sd-panel-title">
              <Target size={18} /> Skill Progress
            </h3>
            <span className="cp-sd-panel-sub">Linked to 18 real modules</span>
          </div>
          <div className="cp-sd-skills">
            {skills.map((skill) => (
              <div key={skill.id} className="cp-sd-skill-row">
                <div className="cp-sd-skill-top">
                  <div>
                    <span className="cp-sd-skill-name">{skill.label}</span>{' '}
                    <span className="cp-sd-skill-meta">
                      (M{skill.modules[0]}–M{skill.modules[skill.modules.length - 1]} · {skill.completedUnits}/{skill.totalUnits})
                    </span>
                  </div>
                  <span className="cp-sd-skill-pct">{skill.percent}%</span>
                </div>
                <div className="cp-sd-bar-track">
                  <div
                    className={`cp-sd-bar-fill ${skill.color === '#f5c518' || skill.color === '#d4a300' ? 'yellow' : ''}`}
                    style={{ width: `${Math.max(skill.percent > 0 ? 4 : 0, skill.percent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="cp-sd-panel">
          <div className="cp-sd-panel-head">
            <h3 className="cp-sd-panel-title">
              <TrendingUp size={18} /> Weekly Activity (IST)
            </h3>
            <span className="cp-sd-panel-sub">
              {learningAnalytics.weeklyActiveDays}/7 active days · +{learningAnalytics.weeklyXPEarned} XP
            </span>
          </div>
          <div className="cp-sd-bars">
            {weeklyActivity.map((day, idx) => {
              const heightPct = day.activities > 0 ? Math.max(18, Math.round((day.activities / maxWeeklyAct) * 100)) : 8;
              const isToday = idx === weeklyActivity.length - 1;
              return (
                <div key={day.date} className="cp-sd-bar-col" title={`${day.date}: ${day.activities} activities, +${day.xpEarned} XP`}>
                  <div
                    className={`cp-sd-bar-pill ${day.active ? (isToday ? 'today' : 'active') : ''}`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="cp-sd-bar-day">{day.label}</span>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 18 }}>
            <div className="cp-sd-panel-sub" style={{ marginBottom: 6 }}>28-Day Activity Heatmap</div>
            <div className="cp-sd-heatmap">
              {heatmap28Days.map((cell) => (
                <div
                  key={cell.date}
                  className={`cp-sd-heat-cell lvl-${cell.level}`}
                  title={`${cell.date}: ${cell.activities} activities (+${cell.xpEarned} XP)`}
                />
              ))}
            </div>
          </div>
        </article>
      </section>

      {/* Milestones + Daily Goal (Left) | Recent Projects + XP Breakdown (Right) */}
      <section className="cp-sd-grid-2" style={{ alignItems: 'start' }}>
        <div className="flex flex-col gap-5">
        <article className="cp-sd-panel">
          <div className="cp-sd-panel-head">
            <h3 className="cp-sd-panel-title">
              <CalendarClock size={18} /> Upcoming Milestones
            </h3>
            <span className="cp-sd-panel-sub">Dynamic target dates</span>
          </div>
          {upcomingMilestones.length === 0 ? (
            <p className="cp-sd-panel-sub">All milestones completed! Outstanding work.</p>
          ) : (
            <div className="cp-sd-timeline">
              {upcomingMilestones.slice(0, 5).map((m) => (
                <div key={m.id} className="cp-sd-milestone">
                  <span className={`cp-sd-milestone-dot ${m.status}`} />
                  <div className="cp-sd-milestone-body">
                    <div className="cp-sd-milestone-title">{m.title}</div>
                    <div className="cp-sd-milestone-meta">
                      <span>{m.progressPercent}% complete</span>
                      <span>Est. {formatShortDate(m.estimatedDate)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="cp-sd-panel">
          <div className="cp-sd-panel-head" style={{ marginBottom: 10 }}>
            <h3 className="cp-sd-panel-title">
              <Target size={17} style={{ color: '#c99400' }} /> Daily Goal &amp; Study Plan
            </h3>
            <span className="font-mono text-xs font-bold text-[#0d0f12]">
              {xp.dailyXP} / {plannerForm.dailyMinutes} XP
            </span>
          </div>

          <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-[#eceef2]">
            <div
              className="h-full rounded-full bg-[#f2b705] transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.round((xp.dailyXP / Math.max(1, plannerForm.dailyMinutes)) * 100))}%`,
              }}
            />
          </div>

          {/* Side-by-side Compact Segmented Pills */}
          <div className="mb-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Daily Commitment</div>
              <div className="inline-flex gap-1">
                {[15, 30, 60].map((mins) => {
                  const active = plannerForm.dailyMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      disabled={savingPlanner}
                      onClick={async () => {
                        const next = { ...plannerForm, dailyMinutes: mins };
                        setPlannerForm(next);
                        setSavingPlanner(true);
                        try {
                          const token = localStorage.getItem('cp_auth_token');
                          const res = await fetch(`${API_BASE}/api/dashboard/study-preferences`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify(next),
                          });
                          if (!res.ok) throw new Error('Save failed');
                          toast.success(`Daily goal set to ${mins} min (saved).`);
                          await fetchDashboard();
                        } catch {
                          toast.error('Could not save daily goal.');
                        } finally {
                          setSavingPlanner(false);
                        }
                      }}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                          : 'border-[#d8dbe2] bg-white text-[#52524c] hover:border-[#0d0f12]'
                      }`}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">Weekly Pace</div>
              <div className="inline-flex gap-1">
                {[
                  { label: 'Relaxed', days: 3 },
                  { label: 'Steady', days: 5 },
                  { label: 'Intensive', days: 7 },
                ].map((pace) => {
                  const active = plannerForm.daysPerWeek === pace.days;
                  return (
                    <button
                      key={pace.label}
                      type="button"
                      disabled={savingPlanner}
                      onClick={async () => {
                        const next = { ...plannerForm, daysPerWeek: pace.days };
                        setPlannerForm(next);
                        setSavingPlanner(true);
                        try {
                          const token = localStorage.getItem('cp_auth_token');
                          const res = await fetch(`${API_BASE}/api/dashboard/study-preferences`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify(next),
                          });
                          if (!res.ok) throw new Error('Save failed');
                          toast.success(`Weekly pace set to ${pace.label} (saved).`);
                          await fetchDashboard();
                        } catch {
                          toast.error('Could not save weekly pace.');
                        } finally {
                          setSavingPlanner(false);
                        }
                      }}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                          : 'border-[#d8dbe2] bg-white text-[#52524c] hover:border-[#0d0f12]'
                      }`}
                    >
                      {pace.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Compact 3-Column Target Summary Box */}
          <div className="mb-3 grid grid-cols-3 gap-2 rounded-lg border border-[#e4e6eb] bg-[#f8f9fb] px-3 py-2">
            <div>
              <div className="text-[10px] font-medium text-[#6b7280]">Target</div>
              <div className="font-mono text-xs font-bold text-[#0d0f12]">
                {plannerForm.dailyMinutes >= 60 ? '3' : plannerForm.dailyMinutes >= 30 ? '2' : '1'} / day
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[#6b7280]">Schedule</div>
              <div className="font-mono text-xs font-bold text-[#0d0f12]">
                {plannerForm.daysPerWeek >= 7
                  ? 'Daily'
                  : plannerForm.daysPerWeek >= 5
                  ? 'Mon – Fri'
                  : 'Mon, Wed, Fri'}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-medium text-[#6b7280]">Finish Est.</div>
              <div className="font-mono text-xs font-bold text-[#0d0f12]">
                ~{studyPlanner.estimatedWeeks} wks
              </div>
            </div>
          </div>

          {/* Compact Today's Study Queue */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onNavigate?.('modules')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#e4e6eb] bg-white px-3 py-1.5 text-left text-[11px] transition hover:border-[#0d0f12]"
            >
              <span className="truncate font-semibold text-[#0d0f12]">
                01 · {continueLearning?.lessonTitle || 'Continue Next Robotics Lesson'}
              </span>
              <span className="shrink-0 font-semibold text-[#6b7280]">Lesson →</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('virtual-labs')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#e4e6eb] bg-white px-3 py-1.5 text-left text-[11px] transition hover:border-[#0d0f12]"
            >
              <span className="truncate font-semibold text-[#0d0f12]">
                02 · Complete 1 Practical Lab
              </span>
              <span className="shrink-0 font-semibold text-[#6b7280]">Labs →</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate?.('mini-projects')}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#e4e6eb] bg-white px-3 py-1.5 text-left text-[11px] transition hover:border-[#0d0f12]"
            >
              <span className="truncate font-semibold text-[#0d0f12]">
                03 · Work on 1 Mini Project
              </span>
              <span className="shrink-0 font-semibold text-[#6b7280]">Projects →</span>
            </button>
          </div>
        </article>

        </div>
        <div className="flex flex-col gap-5">
          <article className="cp-sd-panel">
          <div className="cp-sd-panel-head">
            <h3 className="cp-sd-panel-title">
              <FolderGit2 size={18} /> Recent Projects
            </h3>
            <span className="cp-sd-panel-sub">
              {courseProgress.completedProjects}/{courseProgress.totalProjects} submitted
            </span>
          </div>
          <div className="cp-sd-project-list">
            {recentProjects.map((p) => (
              <div key={p.id} className="cp-sd-project-item">
                <div>
                  <div className="cp-sd-project-title">{p.title}</div>
                  <div className="cp-sd-project-sub">
                    Module {p.moduleId} · {p.type}
                    {p.updatedAt ? ` · ${formatShortDate(p.updatedAt)}` : ''}
                  </div>
                </div>
                <span className={`cp-sd-status-pill ${p.status}`}>
                  {p.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>

          {/* Achievement Showcase — fills blank space cleanly with live Vault badges */}
          <div className="mt-4 border-t border-[#eceef2] pt-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-['Space_Grotesk'] text-xs font-bold text-[#0d0f12]">
                <Award size={14} style={{ color: '#c99400' }} /> Achievement Showcase
              </span>
              <button
                type="button"
                onClick={() => onNavigate?.('achievements')}
                className="text-[11px] font-semibold text-[#6b7280] hover:text-[#0d0f12]"
              >
                View Vault →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {showcaseBadges.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onNavigate?.('achievements')}
                  className="group flex flex-col items-center rounded-xl border border-[#e4e6eb] bg-[#f8f9fb] px-2 py-2.5 text-center transition hover:border-[#0d0f12] hover:bg-white"
                >
                  <div className="mb-1.5 h-12 w-12 overflow-hidden">
                    <BadgeSnapshotImg
                      badgeId={b.id}
                      finish={b.status === 'claimed' ? 'claimed' : b.status === 'locked' ? 'locked' : 'studio'}
                      alt={b.title}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="line-clamp-2 text-[10px] font-bold leading-tight text-[#0d0f12]">
                    {b.title}
                  </div>
                  <div className="mt-0.5 font-mono text-[9px] text-[#6b7280]">
                    {b.status === 'claimed'
                      ? 'Claimed'
                      : b.status === 'ready'
                      ? 'Ready to Claim'
                      : `${b.progressPercent || 0}%`}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </article>
        <article className="cp-sd-panel" style={{ padding: '14px 16px' }}>
          <div className="cp-sd-panel-head" style={{ marginBottom: 8 }}>
            <h3 className="cp-sd-panel-title" style={{ fontSize: 14 }}>XP Analytics Breakdown</h3>
            <span className="cp-sd-panel-sub">Verified transactions</span>
          </div>
          <div className="cp-sd-breakdown-grid" style={{ gap: 8 }}>
            <div className="cp-sd-breakdown-card" style={{ padding: '8px 10px' }}>
              <div className="cp-sd-breakdown-label" style={{ fontSize: 10 }}>Daily Claims</div>
              <div className="cp-sd-breakdown-val" style={{ fontSize: 15 }}>{xp.breakdown.daily} XP</div>
            </div>
            <div className="cp-sd-breakdown-card" style={{ padding: '8px 10px' }}>
              <div className="cp-sd-breakdown-label" style={{ fontSize: 10 }}>Lessons</div>
              <div className="cp-sd-breakdown-val" style={{ fontSize: 15 }}>{xp.breakdown.lessons} XP</div>
            </div>
            <div className="cp-sd-breakdown-card" style={{ padding: '8px 10px' }}>
              <div className="cp-sd-breakdown-label" style={{ fontSize: 10 }}>Practical Labs</div>
              <div className="cp-sd-breakdown-val" style={{ fontSize: 15 }}>{xp.breakdown.labs} XP</div>
            </div>
            <div className="cp-sd-breakdown-card" style={{ padding: '8px 10px' }}>
              <div className="cp-sd-breakdown-label" style={{ fontSize: 10 }}>Mini Projects</div>
              <div className="cp-sd-breakdown-val" style={{ fontSize: 15 }}>{xp.breakdown.miniProjects} XP</div>
            </div>
            <div className="cp-sd-breakdown-card" style={{ padding: '8px 10px' }}>
              <div className="cp-sd-breakdown-label" style={{ fontSize: 10 }}>Capstones</div>
              <div className="cp-sd-breakdown-val" style={{ fontSize: 15 }}>{xp.breakdown.capstones} XP</div>
            </div>
            <div className="cp-sd-breakdown-card" style={{ padding: '8px 10px' }}>
              <div className="cp-sd-breakdown-label" style={{ fontSize: 10 }}>Avg / Active Day</div>
              <div className="cp-sd-breakdown-val" style={{ fontSize: 15 }}>{learningAnalytics.avgXPPerActiveDay} XP</div>
            </div>
          </div>
        </article>
        </div>
      </section>
    </main>
  );
}
