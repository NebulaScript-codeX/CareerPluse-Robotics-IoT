import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { LeaderboardSection } from './components/LeaderboardSection';

const API_BASE = 'http://localhost:5000';

export default function LeaderboardVaultPage() {
  const [period, setPeriod] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchLeaderboard = useCallback(async (targetPeriod) => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/vault/leaderboard?period=${targetPeriod}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok || !Array.isArray(payload?.entries)) {
        throw new Error(payload?.message || `Failed to load leaderboard (${res.status})`);
      }
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(period);
  }, [period, fetchLeaderboard]);

  return (
    <main className="mx-auto max-w-6xl px-5 py-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#6b7280]">
            <Trophy className="h-3.5 w-3.5 text-[#c99400]" />
            CareerPluse Live Standings
          </div>
          <h1
            className="font-['Space_Grotesk'] text-2xl font-bold tracking-tight"
            style={{ color: '#0d0f12' }}
          >
            Engineering Leaderboard
          </h1>
          <p className="mt-0.5 text-xs text-[#5a6270]">
            Live rankings powered by verified MongoDB XP transactions (max 18,000 XP).
          </p>
        </div>
      </header>

      {error ? (
        <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900">
          <div>
            <h2 className="font-semibold">Leaderboard unavailable</h2>
            <p className="mt-1 text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => fetchLeaderboard(period)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" /> Retry
          </button>
        </div>
      ) : (
        <LeaderboardSection
          data={data}
          period={period}
          loading={loading}
          onChangePeriod={setPeriod}
        />
      )}
    </main>
  );
}
