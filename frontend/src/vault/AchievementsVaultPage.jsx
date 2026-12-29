import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, RefreshCw, Search, ShieldCheck, Sparkles, Volume2, VolumeX } from 'lucide-react';
import toast from 'react-hot-toast';
import { BadgeCard } from './components/BadgeCard';
import { AchievementModal } from './components/AchievementModal';
import { ClaimCelebrationOverlay } from './components/ClaimCelebrationOverlay';
import { CertificateVerifyModal } from './components/CertificateVerifyModal';
import { RankInsignia } from './components/RankInsignia';
import { CATEGORY_META, RARITY_ORDER } from './shared/types';
import { playInspectChime } from './utils/sound';

const API_BASE = 'http://localhost:5000';

export default function AchievementsVaultPage() {
  const [vault, setVault] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [rarityFilter, setRarityFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [claimingId, setClaimingId] = useState(null);
  const [celebration, setCelebration] = useState(null);
  const [verifyCertId, setVerifyCertId] = useState(null);
  const [muted, setMuted] = useState(false);

  const loadVault = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/vault`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok || !payload?.summary) {
        throw new Error(payload?.message || `Failed to load Achievement Vault (${res.status})`);
      }
      setVault(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Achievement Vault.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVault();
  }, [loadVault]);

  const handleToggleSound = () => {
    const next = !muted;
    setMuted(next);
    if (!next) playInspectChime(false);
  };

  const handleClaim = async (achievementId) => {
    if (claimingId) return;
    setClaimingId(achievementId);
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/vault/claim/${achievementId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (res.status === 409) {
        toast('This achievement has already been claimed.', { icon: '✓' });
      } else if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Unable to claim achievement.');
      } else {
        setSelected(payload.achievement);
        setCelebration(payload);
        toast.success(`Claimed ${payload.achievement.title}! +${payload.xpAwarded} XP`);
      }
      await loadVault();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Claim failed.');
    } finally {
      setClaimingId(null);
    }
  };

  const filtered = useMemo(() => {
    const list = vault?.achievements || [];
    const q = query.trim().toLowerCase();
    return list.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (rarityFilter !== 'all' && a.rarity !== rarityFilter) return false;
      if (q && !`${a.title} ${a.subtitle} ${a.description} ${a.syllabusModule}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [vault, category, statusFilter, rarityFilter, query]);

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10" role="status">
        <div className="h-28 animate-pulse rounded-2xl bg-[#eceef2] mb-6" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-[#eceef2]" />
          ))}
        </div>
      </main>
    );
  }

  if (error || !vault) {
    return (
      <main className="mx-auto max-w-7xl px-6 py-10">
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900">
          <div>
            <h2 className="font-semibold">Achievement Vault unavailable</h2>
            <p className="mt-1 text-sm">{error || 'No vault data returned.'}</p>
          </div>
          <button
            type="button"
            onClick={loadVault}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      </main>
    );
  }

  const { summary } = vault;

  return (
    <main className="mx-auto max-w-6xl px-5 py-6">
      {/* Header */}
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6b7280]">
            <Award className="h-3.5 w-3.5 text-[#c99400]" />
            CareerPluse Achievement Vault
          </div>
          <h1
            className="font-['Space_Grotesk'] text-2xl font-bold tracking-tight"
            style={{ color: '#0d0f12' }}
          >
            3D Engineering Badges
          </h1>
          <p className="mt-0.5 text-xs text-[#5a6270]">
            {summary.claimedCount}/{summary.totalBadges} claimed · {summary.readyCount} ready to claim ·{' '}
            {summary.totalXp.toLocaleString()} / {summary.courseMaxXp.toLocaleString()} XP
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVerifyCertId('')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#e4e6eb] bg-white px-3.5 py-2 text-xs font-semibold text-[#0d0f12] hover:border-[#0d0f12]"
          >
            <ShieldCheck className="h-4 w-4" /> Verify Certificate
          </button>
          <button
            type="button"
            onClick={handleToggleSound}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e6eb] bg-white px-3 py-2 text-xs font-semibold text-[#0d0f12] hover:border-[#0d0f12]"
            title={muted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Rank Banner */}
      <section className="mb-6 flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-[#0d0f12] bg-[#0d0f12] p-5 text-white">
        <div className="flex min-w-0 items-center gap-4">
          <RankInsignia rankId={summary.currentRank.id} active size={52} />
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5c518]">
              Level {summary.currentRank.level} Engineering Rank
            </div>
            <div className="font-['Space_Grotesk'] text-xl font-bold leading-tight">{summary.currentRank.name}</div>
            <div className="mt-0.5 text-xs text-white/70">
              {summary.nextRank
                ? `${summary.xpToNextRank.toLocaleString()} XP to ${summary.nextRank.name}`
                : 'Maximum Autonomous Systems Architect rank achieved'}
            </div>
          </div>
        </div>
        <div className="w-full min-w-[220px] max-w-xs shrink-0">
          <div className="mb-1.5 flex justify-between text-xs text-white/75">
            <span>Rank Progress</span>
            <span className="font-semibold text-[#f5c518]">{summary.rankProgressPercent}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#f5c518] transition-all duration-700"
              style={{ width: `${Math.max(2, summary.rankProgressPercent)}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#e4e6eb] bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8a93a2]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search badges, modules, or skills…"
            className="w-full rounded-xl border border-[#e4e6eb] bg-[#f8f9fb] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#0d0f12]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[#e4e6eb] bg-white px-3 py-2 text-xs font-semibold text-[#0d0f12]"
        >
          <option value="all">All Categories</option>
          {Object.entries(CATEGORY_META).map(([key, meta]) => (
            <option key={key} value={key}>{meta.label}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#e4e6eb] bg-white px-3 py-2 text-xs font-semibold text-[#0d0f12]"
        >
          <option value="all">All States</option>
          <option value="ready">Ready to Claim</option>
          <option value="claimed">Claimed</option>
          <option value="in_progress">In Progress</option>
          <option value="locked">Locked</option>
        </select>
        <select
          value={rarityFilter}
          onChange={(e) => setRarityFilter(e.target.value)}
          className="rounded-xl border border-[#e4e6eb] bg-white px-3 py-2 text-xs font-semibold text-[#0d0f12]"
        >
          <option value="all">All Rarities</option>
          {RARITY_ORDER.map((r) => (
            <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
          ))}
        </select>
      </section>

      {/* Badge Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e4e6eb] bg-white p-12 text-center">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-[#8a93a2]" />
          <p className="text-sm font-semibold text-[#0d0f12]">No achievements match your current filters.</p>
        </div>
      ) : (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((ach) => (
            <BadgeCard
              key={ach.id}
              achievement={ach}
              onSelect={(item) => {
                playInspectChime(muted);
                setSelected(item);
              }}
              onQuickClaim={handleClaim}
              claiming={claimingId === ach.id}
            />
          ))}
        </section>
      )}

      {/* Achievement 3D Inspection Modal */}
      {selected && (
        <AchievementModal
          achievement={selected}
          studentName={summary.studentName}
          cohort={summary.cohort}
          onClose={() => setSelected(null)}
          onClaim={handleClaim}
          claiming={claimingId === selected.id}
          onOpenVerify={(certId) => setVerifyCertId(certId)}
        />
      )}

      {/* Celebration Overlay */}
      {celebration && (
        <ClaimCelebrationOverlay
          claimResult={celebration}
          onClose={() => setCelebration(null)}
          onOpenCertificate={() => {
            const certId = celebration.certificate?.certificateId;
            setCelebration(null);
            if (certId) setVerifyCertId(certId);
          }}
        />
      )}

      {/* Certificate Verification Modal */}
      {verifyCertId !== null && (
        <CertificateVerifyModal
          open={true}
          initialCode={verifyCertId}
          onClose={() => setVerifyCertId(null)}
        />
      )}
    </main>
  );
}
