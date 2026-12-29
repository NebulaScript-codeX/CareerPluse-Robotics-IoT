import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, FolderGit2, RefreshCw, Rocket, Search, Sparkles } from 'lucide-react';
import './engineeringHubs.css';

const API_BASE = 'http://localhost:5000';

export default function MiniProjectsHubPage({ onOpenProject }) {
  const [projects, setProjects] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchProjects = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/course/projects`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || `Failed to load mini projects (${res.status})`);
      }
      setProjects(payload.data?.projects || []);
      setSubmissions(payload.data?.submissions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Mini Projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const subMap = useMemo(() => new Map(submissions.map((s) => [s.moduleId, s])), [submissions]);

  const enriched = useMemo(
    () =>
      projects.map((p) => {
        const sub = subMap.get(p.moduleId);
        return {
          ...p,
          status: sub?.status || 'not_started',
          submittedAt: sub?.submittedAt || null,
        };
      }),
    [projects, subMap]
  );

  const completedCount = enriched.filter((p) => p.status === 'completed').length;
  const overallPct = enriched.length > 0 ? Math.round((completedCount / enriched.length) * 100) : 0;
  const featured = enriched.find((p) => p.status !== 'completed') || enriched[0] || null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((p) => {
      if (statusFilter === 'completed' && p.status !== 'completed') return false;
      if (statusFilter === 'pending' && p.status === 'completed') return false;
      if (
        q &&
        !`${p.title || ''} ${p.objective || ''} ${p.description || ''} module ${p.moduleId}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [enriched, query, statusFilter]);

  if (loading) {
    return (
      <main className="cp-hub-wrap" role="status">
        <div className="mb-5 h-56 animate-pulse rounded-3xl bg-[#eceef2]" />
        <div className="cp-hub-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-[#eceef2]" />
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
            <h2 className="font-semibold">Mini Projects unavailable</h2>
            <p className="mt-0.5 text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={fetchProjects}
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
      {/* Premium Project Showcase Hero */}
      <section className="cp-hub-hero">
        <div>
          <div className="cp-hub-kicker">
            <span className="cp-hub-kicker-dot" />
            CareerPluse Project Showcase
          </div>
          <h1 className="cp-hub-title">Build Real Robotics &amp; IoT Systems</h1>
          <p className="cp-hub-desc">
            Apply every module&apos;s theory in complete, portfolio-ready engineering builds—complete with 3D workspace wiring, firmware execution, live validation, and MongoDB submission tracking.
          </p>
          <div className="cp-hub-stats">
            <div className="cp-hub-stat">
              <div className="cp-hub-stat-val">{enriched.length}</div>
              <div className="cp-hub-stat-label">Projects</div>
            </div>
            <div className="cp-hub-stat">
              <div className="cp-hub-stat-val">{completedCount}</div>
              <div className="cp-hub-stat-label">Submitted</div>
            </div>
            <div className="cp-hub-stat">
              <div className="cp-hub-stat-val">{overallPct}%</div>
              <div className="cp-hub-stat-label">Progress</div>
            </div>
          </div>
          {featured && (
            <button
              type="button"
              className="cp-hub-cta"
              onClick={() => onOpenProject?.(featured.moduleId)}
            >
              <Rocket className="h-4 w-4 text-[#f5c518]" />
              {featured.status === 'completed' ? 'Review Featured Project' : 'Start Building'}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="cp-hub-stage">
          <div className="cp-hub-stage-grid" />
          <div className="cp-hub-orb">
            <FolderGit2 className="h-11 w-11" />
          </div>
          <span className="cp-hub-stage-badge">
            <Sparkles className="h-3 w-3" /> Featured Build
          </span>
          <h2 className="cp-hub-stage-title">
            {featured ? featured.title : 'Engineering Capstone Studio'}
          </h2>
          <p className="cp-hub-stage-sub">
            {featured
              ? `Module ${String(featured.moduleId).padStart(2, '0')} · Full 3D workspace & code runtime`
              : 'Interactive build environment'}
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
            placeholder="Search mini projects by title, module, or objective…"
          />
        </div>
        <select
          className="cp-hub-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="completed">Submitted</option>
          <option value="pending">Not Started</option>
        </select>
      </section>

      {/* Project Showcase Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e2e5ec] bg-white p-12 text-center text-sm text-[#5a6270]">
          No mini projects match your current filter.
        </div>
      ) : (
        <section className="cp-hub-grid">
          {filtered.map((p) => (
            <article key={p.moduleId} className="cp-hub-card">
              <div>
                <div className="cp-hub-card-top">
                  <span className="cp-hub-mod-tag">
                    Module {String(p.moduleId).padStart(2, '0')}
                  </span>
                  {p.status === 'completed' ? (
                    <span className="cp-hub-status-done">
                      <CheckCircle2 className="h-3 w-3" /> Submitted
                    </span>
                  ) : (
                    <span className="cp-hub-status-pending">Not Started</span>
                  )}
                </div>
                <h3 className="cp-hub-card-title">{p.title}</h3>
                <p className="cp-hub-card-desc">
                  {p.objective || p.description || 'End-to-end applied robotics & IoT engineering build.'}
                </p>
              </div>
              <div className="cp-hub-card-foot flex-nowrap gap-2">
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#f5c518]/50 bg-[#fff8e1] px-2 py-0.5 text-[10px] font-bold text-[#9a6b00]">
                  ⚡ {p.status === 'completed' ? 'Earned 180 XP' : '+180 XP'}
                </span>
                <button
                  type="button"
                  className="cp-hub-launch-btn shrink-0 whitespace-nowrap"
                  onClick={() => onOpenProject?.(p.moduleId)}
                >
                  {p.status === 'completed' ? 'Open Project' : 'Start Project'}{' '}
                  <ArrowRight className="h-3.5 w-3.5 text-[#f5c518]" />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
