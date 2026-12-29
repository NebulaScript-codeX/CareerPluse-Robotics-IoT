import { useEffect, useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { projectApi, type AuthUser, type XpSummary } from '../lib/projectApi';

interface AuthModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onAuthenticated: (user: AuthUser, xp: XpSummary) => void;
}

export function AuthModal({ open, reason, onClose, onAuthenticated }: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'reviewer'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setup, setSetup] = useState<{ dbConnected: boolean; hasReviewer: boolean; passcodeConfigured: boolean } | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    projectApi
      .setupStatus()
      .then((s) => setSetup(s))
      .catch(() => setSetup(null));
  }, [open]);

  if (!open) return null;

  const showReviewerTab = Boolean(setup && (!setup.hasReviewer || setup.passcodeConfigured));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      let res: { user: AuthUser; xp: XpSummary };
      if (tab === 'login') {
        res = await projectApi.login({ email, password });
      } else if (tab === 'register') {
        res = await projectApi.register({ name, email, password });
      } else {
        res = await projectApi.claimReviewer({
          name,
          email,
          password,
          passcode: setup?.passcodeConfigured ? passcode : undefined,
        });
      }
      onAuthenticated(res.user, res.xp);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-[440px] border border-[#141414] bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-[#DCDCD6] px-5 py-4">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
              CareerPluse Account
            </div>
            <h2 className="mt-1 text-[18px] font-bold text-[#141414]">
              {tab === 'login' ? 'Sign In' : tab === 'register' ? 'Create Student Account' : 'Reviewer Setup'}
            </h2>
            {reason && <p className="mt-1 text-[12px] text-[#5C5C58]">{reason}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-transparent p-1 text-[#5C5C58] hover:border-[#DCDCD6] hover:text-[#141414]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-[#DCDCD6] bg-[#FAFAF8] px-5">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`border-b-2 px-3 py-2.5 text-[12px] font-medium ${
              tab === 'login' ? 'border-[#141414] text-[#141414]' : 'border-transparent text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`border-b-2 px-3 py-2.5 text-[12px] font-medium ${
              tab === 'register' ? 'border-[#141414] text-[#141414]' : 'border-transparent text-[#5C5C58] hover:text-[#141414]'
            }`}
          >
            Register
          </button>
          {showReviewerTab && (
            <button
              type="button"
              onClick={() => {
                setTab('reviewer');
                setError(null);
              }}
              className={`flex items-center gap-1 border-b-2 px-3 py-2.5 text-[12px] font-medium ${
                tab === 'reviewer' ? 'border-[#141414] text-[#141414]' : 'border-transparent text-[#5C5C58] hover:text-[#141414]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Reviewer
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          {setup && !setup.dbConnected && (
            <div className="border border-[#F3C6C3] bg-[#FEF3F2] px-3 py-2 text-[12px] text-[#B42318]">
              MongoDB Atlas is currently unreachable. Check server status and MONGODB_URI.
            </div>
          )}

          {tab === 'reviewer' && setup && !setup.hasReviewer && !setup.passcodeConfigured && (
            <div className="border border-[#C7A42E] bg-[#FBF7EB] px-3 py-2 text-[11.5px] leading-relaxed text-[#6E4B10]">
              First-run setup: claim the initial Reviewer account now. Once created, this setup form locks automatically unless{' '}
              <code className="font-mono">REVIEWER_PASSCODE</code> is configured.
            </div>
          )}

          {(tab === 'register' || tab === 'reviewer') && (
            <div>
              <label className="block text-[11.5px] font-medium text-[#3F3F3B]">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="mt-1 w-full border border-[#DCDCD6] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#141414]"
              />
            </div>
          )}

          <div>
            <label className="block text-[11.5px] font-medium text-[#3F3F3B]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@careerpluse.edu"
              className="mt-1 w-full border border-[#DCDCD6] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#141414]"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-medium text-[#3F3F3B]">Password</label>
            <input
              type="password"
              required
              minLength={tab === 'login' ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'login' ? 'Enter password' : 'Minimum 8 characters'}
              className="mt-1 w-full border border-[#DCDCD6] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#141414]"
            />
          </div>

          {tab === 'reviewer' && setup?.passcodeConfigured && (
            <div>
              <label className="block text-[11.5px] font-medium text-[#3F3F3B]">Reviewer Passcode</label>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter configured REVIEWER_PASSCODE"
                className="mt-1 w-full border border-[#DCDCD6] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#141414]"
              />
            </div>
          )}

          {error && (
            <div className="border border-[#F3C6C3] bg-[#FEF3F2] px-3 py-2 text-[12px] text-[#B42318]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#141414] px-4 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#2E2E2E] disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : tab === 'login'
                ? 'Sign In'
                : tab === 'register'
                  ? 'Create Account'
                  : 'Activate Reviewer Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
