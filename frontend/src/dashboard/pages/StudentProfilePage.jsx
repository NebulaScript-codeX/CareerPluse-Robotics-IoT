import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Award,
  Flame,
  Lock,
  RefreshCw,
  Save,
  Shield,
  User,
  Zap,
} from 'lucide-react';
import MyCertificationPage from './MyCertificationPage';
import GitHubActivityHeatmap from '../components/GitHubActivityHeatmap';

const API_BASE = 'http://localhost:5000';

const INTEREST_OPTIONS = [
  'Electronics',
  'Microcontrollers',
  'Sensors',
  'Actuators',
  'Embedded C++',
  'IoT Protocols',
  'ROS 2',
  'Computer Vision',
  'Digital Twins',
  'Autonomous Systems',
];

export default function StudentProfilePage() {
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    bio: '',
    skills: '',
    interests: [],
    githubUrl: '',
    linkedinUrl: '',
    portfolioUrl: '',
  });

  const loadProfile = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/student/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to load profile');
      }
      setData(payload.data);
      const p = payload.data.profile || {};
      setForm({
        fullName: p.fullName || '',
        bio: p.bio || '',
        skills: (p.skills || []).join(', '),
        interests: p.interests || [],
        githubUrl: p.githubUrl || '',
        linkedinUrl: p.linkedinUrl || '',
        portfolioUrl: p.portfolioUrl || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/student/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: form.fullName,
          bio: form.bio,
          skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
          interests: form.interests,
          githubUrl: form.githubUrl,
          linkedinUrl: form.linkedinUrl,
          portfolioUrl: form.portfolioUrl,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Failed to update profile');
      }
      toast.success('Profile updated in MongoDB');
      await loadProfile();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const toggleInterest = (item) => {
    setForm((prev) => ({
      ...prev,
      interests: prev.interests.includes(item)
        ? prev.interests.filter((i) => i !== item)
        : [...prev.interests, item],
    }));
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-[1280px] px-5 py-6 text-sm text-[#52524c]">
        Loading student profile…
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-[1280px] px-5 py-6">
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
          <span className="text-sm">{error || 'Profile unavailable.'}</span>
          <button
            type="button"
            onClick={loadProfile}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      </main>
    );
  }

  const { profile, stats, overallPercent, streak } = data;
  const initials = (profile.fullName || 'SE')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="mx-auto max-w-[1280px] space-y-5 px-5 py-5" style={{ color: '#0d0f12' }}>
      {/* Profile Header (Cybersecurity Reference Structure) */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d8dbe2] bg-white p-5">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#0d0f12] font-['Space_Grotesk'] text-lg font-bold text-[#f2b705]">
            {initials}
          </div>
          <div>
            <h1 className="font-['Space_Grotesk'] text-xl font-bold" style={{ color: '#0d0f12' }}>
              {profile.fullName}
            </h1>
            <div className="text-xs text-[#52524c]">
              {profile.email || 'Enrolled Student'} • {profile.studentId} • {profile.programName}
            </div>
            {profile.bio && <p className="mt-1 text-xs text-[#6b7280]">{profile.bio}</p>}
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <div className="rounded-xl border border-[#e4e6eb] bg-[#f8f9fb] px-3.5 py-2 text-xs">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
              <Zap className="h-3 w-3 text-[#c99400]" /> Progress
            </div>
            <div className="font-mono text-sm font-bold text-[#0d0f12]">{overallPercent}%</div>
          </div>
          <div className="rounded-xl border border-[#e4e6eb] bg-[#f8f9fb] px-3.5 py-2 text-xs">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6b7280]">
              <Flame className="h-3 w-3 text-[#f2b705]" /> Streak (IST)
            </div>
            <div className="font-mono text-sm font-bold text-[#0d0f12]">
              {streak?.currentStreak ?? 0}d (Best {streak?.longestStreak ?? 0}d)
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview & Stats', icon: User },
          { id: 'edit', label: 'Edit Profile & Career', icon: Shield },
          { id: 'certifications', label: 'My Certifications', icon: Award },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              tab === id
                ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                : 'border-[#d8dbe2] bg-white text-[#0d0f12] hover:border-[#0d0f12]'
            }`}
          >
            <Icon className={`h-3.5 w-3.5 ${tab === id ? 'text-[#f2b705]' : ''}`} /> {label}
          </button>
        ))}
      </div>

      {/* Overview & Stats */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: 'Modules Completed', value: `${stats.completedModules}/${stats.totalModules}` },
              { label: 'Lessons Completed', value: `${stats.completedLessons}/${stats.totalLessons}` },
              { label: 'Practical Labs', value: `${stats.completedLabs}/${stats.totalLabs}` },
              { label: 'Mini Projects', value: `${stats.completedProjects}/${stats.totalProjects}` },
              { label: 'Capstones', value: `${stats.completedCapstones}/${stats.totalCapstones}` },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-[#d8dbe2] bg-white p-4">
                <div className="text-[11px] font-medium text-[#6b7280]">{s.label}</div>
                <div className="mt-1 font-mono text-xl font-bold text-[#0d0f12]">{s.value}</div>
              </div>
            ))}
          </div>

          <GitHubActivityHeatmap />

          <section className="rounded-2xl border border-[#d8dbe2] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-['Space_Grotesk'] text-sm font-bold" style={{ color: '#0d0f12' }}>
                Robotics &amp; IoT Interests
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {(profile.interests || []).map((item) => (
                <span
                  key={item}
                  className="rounded-md border border-[#d8dbe2] bg-[#f8f9fb] px-2.5 py-1 text-xs font-medium text-[#0d0f12]"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Edit Profile & Career */}
      {tab === 'edit' && (
        <form onSubmit={handleSaveProfile} className="space-y-4 rounded-2xl border border-[#d8dbe2] bg-white p-5">
          <h2 className="font-['Space_Grotesk'] text-base font-bold" style={{ color: '#0d0f12' }}>
            Edit Personal &amp; Career Information
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52524c]">Full Name</label>
              <input
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                required
                className="w-full rounded-lg border border-[#d8dbe2] bg-[#f8f9fb] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52524c]">Skills (comma-separated)</label>
              <input
                value={form.skills}
                onChange={(e) => setForm({ ...form, skills: e.target.value })}
                className="w-full rounded-lg border border-[#d8dbe2] bg-[#f8f9fb] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52524c]">GitHub URL</label>
              <input
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-[#d8dbe2] bg-[#f8f9fb] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#52524c]">LinkedIn URL</label>
              <input
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-lg border border-[#d8dbe2] bg-[#f8f9fb] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#52524c]">Bio / About Me</label>
            <textarea
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-[#d8dbe2] bg-[#f8f9fb] px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#52524c]">Robotics &amp; IoT Interests</label>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((item) => {
                const active = form.interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-[#0d0f12] bg-[#0d0f12] text-[#f2b705]'
                        : 'border-[#d8dbe2] bg-white text-[#52524c] hover:border-[#0d0f12]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2b705] px-4 py-2 text-xs font-bold text-[#0d0f12]"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* Embedded My Certifications tab */}
      {tab === 'certifications' && <MyCertificationPage />}
    </main>
  );
}
