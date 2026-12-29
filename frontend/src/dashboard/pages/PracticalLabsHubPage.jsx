import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu, FlaskConical, RefreshCw, Search, Sparkles } from 'lucide-react';
import './engineeringHubs.css';

const API_BASE = 'http://localhost:5000';

export default function PracticalLabsHubPage({ onOpenLab }) {
  const [labs, setLabs] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [moduleFilter, setModuleFilter] = useState('all');

  const fetchLabs = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/course/labs`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || `Failed to load labs (${res.status})`);
      }
      setLabs(payload.data?.labs || []);
      setProgress(payload.data?.progress || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Practical Labs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLabs();
    const handleRefresh = () => {
      if (document.visibilityState === 'visible') {
        fetchLabs();
      }
    };
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleRefresh);
    window.addEventListener('cp:progress-updated', fetchLabs);
    return () => {
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleRefresh);
      window.removeEventListener('cp:progress-updated', fetchLabs);
    };
  }, [fetchLabs]);

  const progressMap = useMemo(() => {
    const m = new Map();
    for (const p of progress) {
      m.set(`${Number(p.moduleId)}:${Number(p.labNumber)}`, p);
    }
    return m;
  }, [progress]);

  const enriched = useMemo(
    () =>
      labs.map((lb) => {
        const prog = progressMap.get(`${Number(lb.moduleId)}:${Number(lb.labNumber)}`);
        return {
          ...lb,
          passed: Boolean(prog?.passed),
          attempts: prog?.attempts || 0,
        };
      }),
    [labs, progressMap]
  );

  const passedCount = enriched.filter((l) => l.passed).length;
  const overallPct = enriched.length > 0 ? Math.round((passedCount / enriched.length) * 100) : 0;
  const featured = enriched.find((l) => !l.passed) || enriched[0] || null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((lb) => {
      if (moduleFilter !== 'all' && String(lb.moduleId) !== moduleFilter) return false;
      if (statusFilter === 'passed' && !lb.passed) return false;
      if (statusFilter === 'pending' && lb.passed) return false;
      if (
        q &&
        !`${lb.title || ''} ${lb.objective || ''} ${lb.description || ''} module ${lb.moduleId}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [enriched, query, statusFilter, moduleFilter]);

  if (loading) {
    return (
      <main className="cp-hub-wrap" role="status">
        <div className="mb-5 h-56 animate-pulse rounded-3xl bg-[#eceef2]" />
        <div className="cp-hub-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-[#eceef2]" />
          ))}
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="cp-hub-wrap">
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
          <div>
            <h2 className="font-semibold">Practical Labs unavailable</h2>
            <p className="mt-0.5 text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={fetchLabs}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="cp-hub-wrap">
      {/* Premium Engineering Lab Hero */}
      <section className="cp-hub-hero">
        <div>
          <div className="cp-hub-kicker">
            <span className="cp-hub-kicker-dot" />
            CareerPluse Practical Laboratory
          </div>
          <h1 className="cp-hub-title">Hands-On Robotics &amp; Electronics Labs</h1>
          <p className="cp-hub-desc">
            Build, wire, simulate, and validate circuits, sensors, actuators, IoT protocols, and autonomous systems inside real-time 3D engineering workbenches.
          </p>
          <div className="cp-hub-stats">
            <div className="cp-hub-stat">
              <div className="cp-hub-stat-val">{enriched.length}</div>
              <div className="cp-hub-stat-label">Total Labs</div>
            </div>
            <div className="cp-hub-stat">
              <div className="cp-hub-stat-val">{passedCount}</div>
              <div className="cp-hub-stat-label">Validated</div>
            </div>
            <div className="cp-hub-stat">
              <div className="cp-hub-stat-val">{overallPct}%</div>
              <div className="cp-hub-stat-label">Completion</div>
            </div>
          </div>
          {featured && (
            <button
              type="button"
              className="cp-hub-cta"
              onClick={() => onOpenLab?.(featured.moduleId, featured.labNumber)}
            >
              <FlaskConical className="h-4 w-4 text-[#f5c518]" />
              Explore Next Lab: M{String(featured.moduleId).padStart(2, '0')} Lab {featured.labNumber}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="cp-hub-stage">
          <div className="cp-hub-stage-grid" />
          <div className="cp-hub-orb">
            <Cpu className="h-11 w-11" />
          </div>
          <span className="cp-hub-stage-badge">
            <Sparkles className="h-3 w-3" /> Next Recommended
          </span>
          <h2 className="cp-hub-stage-title">
            {featured ? featured.title : 'Interactive 3D Workbench'}
          </h2>
          <p className="cp-hub-stage-sub">
            {featured
              ? `Module ${String(featured.moduleId).padStart(2, '0')} · Live wiring, simulation & validation`
              : 'Real-time physics and circuit engine'}
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="cp-hub-toolbar">
        <div className="cp-hub-search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a93a2]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search labs, sensors, motors, protocols, or module…"
          />
        </div>
        <select
          className="cp-hub-select"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
        >
          <option value="all">All 18 Modules</option>
          {Array.from({ length: 18 }, (_, i) => i + 1).map((m) => (
            <option key={m} value={String(m)}>
              Module {String(m).padStart(2, '0')}
            </option>
          ))}
        </select>
        <select
          className="cp-hub-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="passed">Validated</option>
          <option value="pending">Not Started</option>
        </select>
      </section>

      {/* Lab Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e2e5ec] bg-white p-12 text-center text-sm text-[#5a6270]">
          No practical labs match your current filter.
        </div>
      ) : (
        <section className="cp-hub-grid">
          {filtered.map((lb) => (
            <article key={`${lb.moduleId}-${lb.labNumber}`} className="cp-hub-card">
              <div>
                <div className="cp-hub-card-top">
                  <span className="cp-hub-mod-tag">
                    M{String(lb.moduleId).padStart(2, '0')} · Lab {lb.labNumber}
                  </span>
                  {lb.passed ? (
                    <span className="cp-hub-status-done">
                      <CheckCircle2 className="h-3 w-3" /> Validated
                    </span>
                  ) : (
                    <span className="cp-hub-status-pending">Not Started</span>
                  )}
                </div>
                <h3 className="cp-hub-card-title">{lb.title}</h3>
                <p className="cp-hub-card-desc">
                  {lb.objective || lb.description || 'Hands-on interactive robotics & IoT engineering lab.'}
                </p>
              </div>
              <div className="cp-hub-card-foot flex-nowrap gap-2">
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#f5c518]/50 bg-[#fff8e1] px-2 py-0.5 text-[10px] font-bold text-[#9a6b00]">
                  ⚡ {lb.passed ? 'Earned 100 XP' : '+100 XP'}
                </span>
                <button
                  type="button"
                  className="cp-hub-launch-btn shrink-0 whitespace-nowrap"
                  onClick={() => onOpenLab?.(lb.moduleId, lb.labNumber)}
                >
                  Launch Lab <ArrowRight className="h-3.5 w-3.5 text-[#f5c518]" />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
