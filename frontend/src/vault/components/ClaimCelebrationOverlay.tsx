import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  type ClaimResponse,
} from '../shared/types';
import { LiveBadgeViewport } from './LiveBadgeViewport';
import { RankInsignia } from './RankInsignia';
import { exportVerifiableCertificatePdf } from '../utils/certificatePdf';

interface ClaimCelebrationOverlayProps {
  claim: ClaimResponse | null;
  reducedMotion: boolean;
  onClose: () => void;
  onReplay?: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  tilt: number;
  vtilt: number;
}

/**
 * Full-screen AAA engineering unlock ceremony featuring dual-cannon metallic confetti,
 * live interactive 3D badge reveal with shockwaves & shards, odometer XP roll-up,
 * rank-up transition, and direct verifiable PDF certificate export.
 */
export function ClaimCelebrationOverlay({
  claim,
  reducedMotion,
  onClose,
}: ClaimCelebrationOverlayProps) {
  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const [burstCount, setBurstCount] = useState(0);
  const [displayXp, setDisplayXp] = useState(0);
  const [displayDelta, setDisplayDelta] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  // Trigger 3D burst slightly after mount so the user sees the dramatic lock-in assembly
  useEffect(() => {
    if (!claim) return;
    setCopied(false);
    setPdfNotice(null);
    const t = window.setTimeout(() => {
      setBurstCount((c) => c + 1);
    }, 120);
    return () => clearTimeout(t);
  }, [claim]);

  // Smooth odometer count-up for both +XP badge reward and cumulative Total XP
  useEffect(() => {
    if (!claim) return;
    if (reducedMotion) {
      setDisplayXp(claim.newTotalXp);
      setDisplayDelta(claim.xpAwarded);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const duration = 1200;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayXp(
        Math.round(claim.previousTotalXp + (claim.newTotalXp - claim.previousTotalXp) * eased),
      );
      setDisplayDelta(Math.round(claim.xpAwarded * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [claim, reducedMotion]);

  // Full-viewport refined gold/champagne/obsidian/titanium confetti cannon canvas
  useEffect(() => {
    if (!claim || reducedMotion) return;
    const canvas = confettiRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#F2B705', '#FFD966', '#D49B00', '#0D0F12', '#CBD5E1', '#FFFFFF'];
    const pieces: ConfettiPiece[] = [];

    const spawnCannon = (originX: number, dir: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (dir > 0 ? -0.35 - Math.random() * 0.85 : -Math.PI + 0.35 + Math.random() * 0.85);
        const speed = 10 + Math.random() * 14;
        pieces.push({
          x: originX,
          y: canvas.height * 0.72,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          w: 6 + Math.random() * 6,
          h: 3 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.25,
          color: colors[i % colors.length],
          tilt: Math.random() * Math.PI,
          vtilt: 0.08 + Math.random() * 0.12,
        });
      }
    };

    // Wave 1 immediate dual cannon + Wave 2 delayed crown burst
    spawnCannon(0, 1, 70);
    spawnCannon(canvas.width, -1, 70);
    const wave2 = window.setTimeout(() => {
      spawnCannon(canvas.width * 0.2, 1, 40);
      spawnCannon(canvas.width * 0.8, -1, 40);
    }, 340);

    let raf = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        p.vx *= 0.985;
        p.vy += 0.32;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.tilt += p.vtilt;

        if (p.y > canvas.height + 40) {
          pieces.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (pieces.length > 0) {
        raf = requestAnimationFrame(render);
      }
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wave2);
      window.removeEventListener('resize', resize);
    };
  }, [claim, reducedMotion, burstCount]);

  useEffect(() => {
    if (!claim) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [claim, onClose]);

  if (!claim) return null;

  const cert = claim.certificate;
  const ach = claim.achievement;

  async function handleExportPdf() {
    if (!cert || exporting) return;
    setExporting(true);
    setPdfNotice(null);
    try {
      const filename = await exportVerifiableCertificatePdf(cert);
      setPdfNotice(`Saved ${filename}`);
    } catch {
      setPdfNotice('Could not generate PDF certificate.');
    } finally {
      setExporting(false);
    }
  }

  async function handleCopyLink() {
    if (!cert) return;
    const url = `${window.location.origin}/?verify=${encodeURIComponent(cert.certificateId)}`;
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
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0d0f12]/78 p-4 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Achievement unlocked celebration"
    >
      {/* Full-viewport metallic confetti layer */}
      <canvas
        ref={confettiRef}
        className="fixed inset-0 w-full h-full pointer-events-none z-10"
        aria-hidden="true"
      />

      <div className="relative z-20 w-full max-w-4xl rounded-3xl bg-white border border-[#f2b705]/70 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.55)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-30 w-9 h-9 rounded-full bg-white border border-[#e3e6ec] text-[#0d0f12] hover:bg-[#f5f6f8] flex items-center justify-center cursor-pointer"
          aria-label="Close celebration"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left / Main Hero Reveal Stage */}
        <div className="md:col-span-7 relative vault-stage-bg min-h-[340px] md:min-h-[500px] border-b md:border-b-0 md:border-r border-[#e3e6ec] overflow-hidden">
          {/* Subtle golden top spotlight wash */}
          <div
            className="absolute inset-x-0 top-0 h-56 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at top, rgba(242,183,5,0.28), transparent 72%)',
            }}
          />

          <div className="relative z-10 px-6 pt-5 flex items-center justify-between text-xs text-[#5a6270] pointer-events-none">
            <span>{CATEGORY_META[ach.category].label}</span>
            <button
              type="button"
              onClick={() => setBurstCount((n) => n + 1)}
              className="pointer-events-auto text-[11px] font-semibold text-[#0d0f12] hover:text-[#b48300] cursor-pointer"
            >
              Replay burst
            </button>
          </div>

          <div className="absolute inset-0">
            <LiveBadgeViewport
              badgeId={ach.id}
              finish="claimed"
              autoRotate={true}
              lightingPreset="warm"
              burstTrigger={burstCount}
              reducedMotion={reducedMotion}
            />
          </div>

          {/* Floating bottom XP odometer callout (solid white surface, zero backdrop-filter) */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 px-6 py-3 rounded-2xl bg-white border border-[#f2b705] shadow-lg flex items-center gap-5 whitespace-nowrap">
            <div>
              <p className="text-[11px] text-[#5a6270]">Reward Claimed</p>
              <p className="text-2xl font-bold font-mono-num text-[#9e7200]">
                +{displayDelta.toLocaleString()} XP
              </p>
            </div>
            <div className="w-px h-8 bg-[#e3e6ec]" aria-hidden="true" />
            <div>
              <p className="text-[11px] text-[#5a6270]">Total Verified XP</p>
              <p className="text-lg font-bold font-mono-num text-[#0d0f12]">
                {displayXp.toLocaleString()}
                <span className="text-xs font-normal text-[#5a6270]"> / 18,000</span>
              </p>
            </div>
          </div>
        </div>

        {/* Right / Unlock Summary & Verifiable Certificate Export */}
        <div className="md:col-span-5 p-6 md:p-8 flex flex-col justify-between gap-6 bg-white">
          <div className="space-y-5">
            <div className="space-y-2 pr-6">
              <p className="text-xs font-semibold text-[#9e7200] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Achievement Unlocked &amp; Verified
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0d0f12]">
                {ach.title}
              </h2>
              <p className="text-sm text-[#4b5563] leading-relaxed">
                {ach.description}
              </p>
            </div>

            {/* Rank-Up Celebration Banner when promoted */}
            {claim.rankedUp && (
              <div className="rounded-2xl bg-[#fff8dc] border border-[#f2b705] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#9e7200]">
                  Engineering Rank Promotion
                </p>
                <div className="flex items-center gap-3">
                  <RankInsignia rankId={claim.previousRank.id} achieved size={34} />
                  <span className="text-xs text-[#5a6270]">→</span>
                  <RankInsignia rankId={claim.newRank.id} active size={40} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0d0f12] leading-tight">
                      {claim.newRank.name}
                    </p>
                    <p className="text-[11px] font-mono-num text-[#5a6270]">
                      Threshold {claim.newRank.minXp.toLocaleString()} XP achieved
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Cryptographic Certificate Summary */}
            {cert && (
              <div className="rounded-2xl bg-[#f8f9fb] border border-[#e3e6ec] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#5a6270]">Certificate ID</span>
                  <span className="font-mono-num font-semibold text-[#0d0f12]">
                    {cert.certificateId}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#5a6270]">SHA-256 Digest</span>
                  <span className="font-mono-num text-[#4b5563]">
                    {cert.verificationHash.slice(0, 14)}…
                  </span>
                </div>
              </div>
            )}

            {pdfNotice && (
              <p className="text-xs font-medium text-[#0d0f12] bg-[#f5f6f8] px-3 py-2 rounded-lg">
                {pdfNotice}
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            {cert && (
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={exporting}
                className="w-full py-3 px-4 rounded-xl bg-[#f2b705] hover:bg-[#dfa800] text-[#0d0f12] text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Generating PDF Certificate…' : 'Export Verifiable PDF Certificate'}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              {cert && (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="py-2.5 px-3 rounded-xl border border-[#e3e6ec] hover:border-[#0d0f12] bg-white text-[#0d0f12] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Link Copied' : 'Copy Verify Link'}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-3 rounded-xl bg-[#0d0f12] hover:bg-[#1f252e] text-white text-xs font-semibold cursor-pointer"
              >
                Continue to Vault
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
