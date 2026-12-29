import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Lock,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  type AchievementView,
  type CertificateRecord,
  type ClaimResponse,
} from '../shared/types';
import { LiveBadgeViewport } from './LiveBadgeViewport';
import { exportVerifiableCertificatePdf } from '../utils/certificatePdf';

interface AchievementModalProps {
  achievement: AchievementView | null;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onClose: () => void;
  onClaim: (id: string) => Promise<ClaimResponse | null>;
}

export function AchievementModal({
  achievement,
  muted,
  reducedMotion,
  onToggleMute,
  onClose,
  onClaim,
}: AchievementModalProps) {
  const [explode, setExplode] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [lighting, setLighting] = useState<'studio' | 'dramatic' | 'warm'>('studio');
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);

  useEffect(() => {
    setExplode(0);
    setError(null);
    setAutoRotate(true);
    setCopied(false);
    setPdfMessage(null);
  }, [achievement?.id]);

  useEffect(() => {
    if (!achievement) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [achievement, onClose]);

  if (!achievement) return null;

  const current = achievement;
  const finish =
    current.status === 'claimed'
      ? 'claimed'
      : current.status === 'locked'
        ? 'locked'
        : 'studio';

  async function handleClaim() {
    if (claiming || current.status !== 'ready') return;
    setClaiming(true);
    setError(null);
    try {
      await onClaim(current.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to claim achievement.');
    } finally {
      setClaiming(false);
    }
  }

  async function handleExportPdf() {
    if (exporting || current.status !== 'claimed') return;
    setExporting(true);
    setError(null);
    setPdfMessage(null);
    try {
      if (!current.certificateId) {
        throw new Error('Certificate ID unavailable for this badge.');
      }
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(
        `http://localhost:5000/api/certificates/verify/${encodeURIComponent(current.certificateId)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        }
      );
      const body = (await res.json()) as {
        certificate?: CertificateRecord;
        data?: { certificate?: CertificateRecord };
        error?: string;
        message?: string;
      };
      const certRecord = body.certificate || body.data?.certificate;
      if (!res.ok || !certRecord) {
        throw new Error(body.error || body.message || 'Certificate record unavailable.');
      }
      const filename = await exportVerifiableCertificatePdf(certRecord);
      setPdfMessage(`Exported ${filename}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export PDF certificate.');
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyVerifyLink() {
    if (!current.certificateId) return;
    const url = `${window.location.origin}/?verify=${encodeURIComponent(current.certificateId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[84vh] overflow-y-auto bg-white border border-[#e3e6ec] rounded-2xl shadow-2xl grid grid-cols-1 lg:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 flex items-center justify-center w-9 h-9 rounded-full bg-white/95 border border-[#e3e6ec] text-[#0d0f12] hover:bg-[#f5f6f8] transition-colors cursor-pointer"
          aria-label="Close inspection modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left: Live Interactive 3D Viewport */}
        <div className="lg:col-span-7 relative vault-stage-bg min-h-[340px] lg:min-h-[540px] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#e3e6ec] rounded-t-2xl lg:rounded-l-2xl lg:rounded-tr-none overflow-hidden">
          <div className="px-5 pt-5 flex items-center justify-between text-xs text-[#5a6270] relative z-10 pointer-events-none">
            <span>
              {CATEGORY_META[current.category].label} · {current.silhouette}
            </span>
          </div>

          <div className="absolute inset-0">
            <LiveBadgeViewport
              badgeId={current.id}
              finish={finish}
              explode={explode}
              autoRotate={autoRotate}
              lightingPreset={lighting}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Bottom compact dock inside viewport (zero backdrop-filter over WebGL) */}
          <div className="relative z-10 m-4 px-4 py-2.5 rounded-xl bg-white/95 border border-[#e3e6ec] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-[165px]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#5a6270]" />
              <label htmlFor="modal-explode" className="text-xs font-medium text-[#0d0f12] whitespace-nowrap">
                Exploded
              </label>
              <input
                id="modal-explode"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="w-24 accent-[#f2b705] cursor-pointer"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(['studio', 'dramatic', 'warm'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLighting(preset)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize whitespace-nowrap transition-colors cursor-pointer ${
                    lighting === preset
                      ? 'bg-[#0d0f12] text-white'
                      : 'text-[#5a6270] hover:bg-[#f5f6f8] hover:text-[#0d0f12]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAutoRotate((v) => !v)}
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  autoRotate
                    ? 'bg-[#f5f6f8] text-[#0d0f12]'
                    : 'text-[#5a6270] hover:bg-[#f5f6f8]'
                }`}
                aria-label={autoRotate ? 'Pause auto rotation' : 'Resume auto rotation'}
                title={autoRotate ? 'Pause rotation' : 'Resume rotation'}
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className="p-1.5 rounded-md text-[#5a6270] hover:bg-[#f5f6f8] hover:text-[#0d0f12] transition-colors cursor-pointer"
                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                title={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Achievement Metadata, Verified Requirements, Claim & Certificate Export */}
        <div className="lg:col-span-5 p-6 lg:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="pr-8 space-y-2">
              <p className="text-xs font-medium text-[#5a6270]">
                {current.syllabusModule} · <span className="capitalize">{current.rarity}</span> tier
              </p>
              <h2
                id="achievement-modal-title"
                className="text-xl font-bold tracking-tight"
                style={{ color: '#0d0f12' }}
              >
                {current.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#4b5563]">{current.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 py-4 border-y border-[#e3e6ec]">
              <div>
                <p className="text-xs text-[#5a6270]">XP Reward</p>
                <p className="mt-1 text-lg font-semibold font-mono-num text-[#0d0f12]">
                  +{current.xpReward.toLocaleString()} XP
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5a6270]">Status</p>
                <p className="mt-1 text-sm font-semibold text-[#0d0f12] flex items-center gap-1.5">
                  {current.status === 'claimed' && (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#b48300]" />
                      Claimed
                    </>
                  )}
                  {current.status === 'ready' && (
                    <span className="text-[#b48300]">Ready to Claim</span>
                  )}
                  {current.status === 'in_progress' && <span>In Progress ({current.progressPercent}%)</span>}
                  {current.status === 'locked' && (
                    <>
                      <Lock className="w-3.5 h-3.5 text-[#5a6270]" />
                      Locked
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Verified Certificate Credential Block (when claimed) */}
            {current.status === 'claimed' && current.certificateId && (
              <div className="rounded-xl bg-[#f8f9fb] border border-[#e3e6ec] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#0d0f12] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  Verifiable Portfolio Credential
                </p>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5a6270]">Certificate ID</span>
                  <span className="font-mono-num font-semibold text-[#0d0f12]">
                    {current.certificateId}
                  </span>
                </div>
                {current.verificationHash && (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#5a6270]">SHA-256 Digest</span>
                    <span className="font-mono-num text-[#4b5563]">
                      {current.verificationHash.slice(0, 14)}…
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Verified Requirements Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#0d0f12]">Verified Requirements</h3>
                <span className="text-xs font-mono-num text-[#5a6270]">
                  {current.overallCurrent}/{current.overallRequired}
                </span>
              </div>
              <ul className="space-y-3">
                {current.requirementProgress.map((req) => {
                  const pct = Math.min(100, Math.round((req.current / req.required) * 100));
                  return (
                    <li key={req.metric} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className={req.met ? 'text-[#0d0f12] font-medium' : 'text-[#4b5563]'}>
                          {req.label}
                        </span>
                        <span className="font-mono-num text-[#0d0f12]">
                          {req.current}/{req.required}
                          {req.met ? ' ✓' : ` (${req.required - req.current} left)`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#eceef2] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            req.met ? 'bg-[#f2b705]' : 'bg-[#0d0f12]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="text-xs text-[#5a6270] pt-1">
              Material finish: {current.materialNote}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            {error && <p className="text-xs text-red-700 font-medium">{error}</p>}
            {pdfMessage && <p className="text-xs text-emerald-700 font-medium">{pdfMessage}</p>}

            {current.status === 'ready' ? (
              <button
                type="button"
                onClick={handleClaim}
                disabled={claiming}
                className="w-full py-3 px-5 rounded-xl bg-[#f2b705] hover:bg-[#e0a800] text-[#0d0f12] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {claiming ? 'Validating & Unlocking…' : `Claim Achievement (+${current.xpReward} XP)`}
              </button>
            ) : current.status === 'claimed' ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={exporting}
                  className="w-full py-3 px-5 rounded-xl bg-[#0d0f12] hover:bg-[#1e242c] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 text-[#f2b705]" />
                  {exporting ? 'Generating PDF Certificate…' : 'Export Verifiable PDF Certificate'}
                </button>
                {current.certificateId && (
                  <button
                    type="button"
                    onClick={handleCopyVerifyLink}
                    className="w-full py-2.5 px-4 rounded-xl border border-[#e3e6ec] hover:border-[#0d0f12] bg-white text-[#0d0f12] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Verification Link Copied' : 'Copy Portfolio Verification Link'}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 px-5 rounded-xl bg-[#0d0f12] hover:bg-[#1e242c] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Continue Course Milestones
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
