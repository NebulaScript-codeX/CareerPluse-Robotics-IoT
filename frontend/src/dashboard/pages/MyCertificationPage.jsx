import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import logoUrl from '../../landing/assets/careerpluse-logo.jpg';

const API_BASE = 'http://localhost:5000';

function CertificatePreviewCard({ cert, counts, qrDataUrl, blurred = false }) {
  const displayName = cert?.studentName || 'Your Name';
  const certId = cert?.certificateId || 'CP-2026-SAMPLE';
  const issuedDate = cert?.claimedAt
    ? new Date(cert.claimedAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

  const modulesDone = cert ? counts?.totalModules || 18 : counts?.completedModules ?? 0;
  const lessonsDone = cert ? counts?.totalLessons || 108 : counts?.completedLessons ?? 0;
  const labsDone = cert ? counts?.totalLabs || 54 : counts?.completedLabs ?? 0;

  return (
    <div
      className={`relative mx-auto w-full max-w-[560px] rounded-xl border-2 border-[#0d0f12] bg-white p-7 text-center text-[#0d0f12] shadow-lg ${
        blurred ? 'blur-[2.5px] opacity-80 select-none' : ''
      }`}
    >
      {/* Inner Yellow Engineering Frame */}
      <div className="pointer-events-none absolute inset-2 rounded-lg border border-[#f2b705]" />
      <span className="pointer-events-none absolute left-4 top-4 h-3 w-3 border-l-2 border-t-2 border-[#0d0f12]" />
      <span className="pointer-events-none absolute right-4 top-4 h-3 w-3 border-r-2 border-t-2 border-[#0d0f12]" />
      <span className="pointer-events-none absolute bottom-4 left-4 h-3 w-3 border-b-2 border-l-2 border-[#0d0f12]" />
      <span className="pointer-events-none absolute bottom-4 right-4 h-3 w-3 border-b-2 border-r-2 border-[#0d0f12]" />

      {/* CareerPluse Logo */}
      <img
        src={logoUrl}
        alt="CareerPluse"
        className="mx-auto mb-2.5 h-11 w-11 rounded-lg object-cover ring-1 ring-[#d8dbe2]"
      />
      <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#b48300]">
        CAREERPLUSE · ROBOTICS &amp; IoT ACADEMY
      </div>
      <h2
        className="mt-1.5 font-serif text-2xl font-bold tracking-tight"
        style={{ color: '#0d0f12' }}
      >
        Certificate of Completion
      </h2>
      <div className="mx-auto mt-2 h-[2px] w-16 bg-[#f2b705]" />

      <p className="mt-5 text-[10px] uppercase tracking-wider text-[#6b7280]">This is to certify that</p>
      <div className="mt-1 font-serif text-2xl font-bold text-[#0d0f12]">{displayName}</div>

      <p className="mx-auto mt-2.5 max-w-[380px] text-[10px] leading-relaxed text-[#52524c]">
        has successfully completed the{' '}
        <strong className="text-[#0d0f12]">
          Robotics &amp; IoT Master Engineering Program
        </strong>{' '}
        on CareerPluse, demonstrating hands-on mastery in electronics, embedded firmware, IoT systems, and autonomous robotics.
      </p>

      {/* 3-Column Program Stats */}
      <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#e4e6eb] py-3">
        <div>
          <div className="font-mono text-sm font-bold text-[#0d0f12]">
            {modulesDone}/{counts?.totalModules || 18}
          </div>
          <div className="mt-0.5 text-[7px] font-semibold uppercase tracking-[0.12em] text-[#6b7280]">
            Modules
          </div>
        </div>
        <div>
          <div className="font-mono text-sm font-bold text-[#0d0f12]">
            {lessonsDone}/{counts?.totalLessons || 108}
          </div>
          <div className="mt-0.5 text-[7px] font-semibold uppercase tracking-[0.12em] text-[#6b7280]">
            Lessons
          </div>
        </div>
        <div>
          <div className="font-mono text-sm font-bold text-[#0d0f12]">
            {labsDone}/{counts?.totalLabs || 54}
          </div>
          <div className="mt-0.5 text-[7px] font-semibold uppercase tracking-[0.12em] text-[#6b7280]">
            Hands-On Labs
          </div>
        </div>
      </div>

      {/* Signatory Designations */}
      <div className="mt-7 grid grid-cols-2 gap-6 text-center">
        <div>
          <div className="mx-auto mb-1.5 h-[1px] w-24 bg-[#0d0f12]/30" />
          <div className="text-[9px] font-bold text-[#0d0f12]">Program Director</div>
          <div className="text-[8px] text-[#6b7280]">CareerPluse</div>
        </div>
        <div>
          <div className="mx-auto mb-1.5 h-[1px] w-24 bg-[#0d0f12]/30" />
          <div className="text-[9px] font-bold text-[#0d0f12]">Curriculum &amp; Training</div>
          <div className="text-[8px] text-[#6b7280]">Robotics &amp; IoT Division</div>
        </div>
      </div>

      {/* Bottom Metadata, Seal & QR Code */}
      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="text-left">
          <div className="text-[7px] font-semibold uppercase tracking-wider text-[#6b7280]">Issued On</div>
          <div className="font-mono text-[9px] font-bold text-[#0d0f12]">{issuedDate}</div>
          <div className="mt-1.5 text-[7px] font-semibold uppercase tracking-wider text-[#6b7280]">Certificate ID</div>
          <div className="font-mono text-[9px] font-bold text-[#b48300]">{certId}</div>
        </div>

        <div className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#f2b705] bg-[#fffbeb] text-[#0d0f12]">
          <CheckCircle2 className="h-5 w-5 text-[#0d0f12]" />
        </div>

        <div className="rounded border border-[#d8dbe2] bg-white p-1">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Verification QR" className="h-11 w-11" />
          ) : (
            <div className="grid h-11 w-11 place-items-center text-[7px] font-bold text-[#0d0f12]">
              QR
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 font-mono text-[7px] text-[#6b7280]">
        Verify at {window.location.origin}/verify/certificate/{certId}
      </div>
    </div>
  );
}

export default function MyCertificationPage() {
  const [elig, setElig] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [issuing, setIssuing] = useState(false);

  const loadEligibility = useCallback(async () => {
    setError('');
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/certifications/eligibility`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || `Failed to load certification eligibility (${res.status})`);
      }
      setElig(payload.data);
      const certId = payload.data?.issuedCertificate?.certificateId || 'CP-2026-SAMPLE';
      const verifyUrl = `${window.location.origin}/verify/certificate/${certId}`;
      const qr = await QRCode.toDataURL(verifyUrl, { width: 160, margin: 1 });
      setQrUrl(qr);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load certification data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEligibility();
  }, [loadEligibility]);

  const handleIssueCertificate = async () => {
    if (issuing) return;
    setIssuing(true);
    try {
      const token = localStorage.getItem('cp_auth_token');
      const res = await fetch(`${API_BASE}/api/certifications/issue`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await res.json();
      if (!res.ok || !payload?.success) {
        throw new Error(payload?.message || 'Certificate could not be issued.');
      }
      toast.success('Official CareerPluse Certificate issued!');
      await loadEligibility();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Issue failed.');
    } finally {
      setIssuing(false);
    }
  };

  const handleDownloadPdf = async (cert) => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const w = doc.internal.pageSize.getWidth();
      const h = doc.internal.pageSize.getHeight();

      // Match exact dark obsidian Cybersecurity Certificate PDF
      doc.setFillColor(11, 15, 20);
      doc.rect(0, 0, w, h, 'F');
      doc.setDrawColor(56, 189, 248);
      doc.setLineWidth(0.4);
      doc.rect(12, 12, w - 24, h - 24);

      try {
        doc.addImage(logoUrl, 'JPEG', w / 2 - 12, 24, 24, 24);
      } catch {
        // Ignore if logo fails to decode
      }

      doc.setFont('courier', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(56, 189, 248);
      doc.text('// CERTIFICATE OF COMPLETION', w / 2, 58, { align: 'center' });

      doc.setFont('times', 'bold');
      doc.setFontSize(30);
      doc.setTextColor(255, 255, 255);
      doc.text('Certificate of Completion', w / 2, 74, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(160, 170, 180);
      doc.text('This is to certify that', w / 2, 108, { align: 'center' });

      doc.setFont('times', 'bold');
      doc.setFontSize(28);
      doc.setTextColor(255, 255, 255);
      doc.text(cert.studentName || 'Student Engineer', w / 2, 124, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(180, 190, 200);
      doc.text('has successfully completed the', w / 2, 140, { align: 'center' });
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('Robotics & IoT Master Engineering Program', w / 2, 148, { align: 'center' });

      const verifyUrl = `${window.location.origin}/verify/certificate/${cert.certificateId}`;
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1 });
      doc.addImage(qrDataUrl, 'PNG', w - 54, h - 54, 30, 30);

      doc.setFont('courier', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(242, 183, 5);
      doc.text(`ID: ${cert.certificateId}`, 24, h - 30);
      doc.setTextColor(170, 180, 190);
      doc.text(`Issued: ${new Date(cert.claimedAt).toLocaleDateString('en-IN')}`, 24, h - 24);

      doc.save(`${cert.certificateId}.pdf`);
      toast.success('Certificate PDF downloaded.');
    } catch {
      toast.error('Failed to generate PDF certificate.');
    }
  };

  if (loading) {
    return (
      <section className="rounded-2xl border border-[#d8dbe2] bg-white p-6 text-xs text-[#52524c]">
        Loading certification status…
      </section>
    );
  }

  if (error || !elig) {
    return (
      <section className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
        <span className="text-xs">{error || 'Certification unavailable.'}</span>
        <button
          type="button"
          onClick={loadEligibility}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </section>
    );
  }

  const cert = elig.issuedCertificate;
  const { counts } = elig;

  return (
    <section className="space-y-5 rounded-2xl border border-[#d8dbe2] bg-[#0f141b] p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            {cert ? (
              <ShieldCheck className="h-4 w-4 text-[#f2b705]" />
            ) : (
              <Lock className="h-4 w-4 text-[#f2b705]" />
            )}
            Course Completion Certificate ({cert ? 'Issued' : elig.eligible ? 'Unlocked' : 'Locked'})
          </div>
          <p className="mt-1 text-xs text-white/60">
            Completed: <strong className="text-white">{counts.completedLessons} / {counts.totalLessons} lessons</strong> · Remaining:{' '}
            <strong className="text-white">{counts.totalLessons - counts.completedLessons} lessons</strong> · Modules:{' '}
            <strong className="text-white">{counts.completedModules} / {counts.totalModules}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cert ? (
            <>
              <button
                type="button"
                onClick={() => handleDownloadPdf(cert)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2b705] px-4 py-2 text-xs font-bold text-[#0b0f14]"
              >
                <Download className="h-3.5 w-3.5" /> Download PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(cert.certificateId);
                  toast.success('Certificate ID copied.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white"
              >
                <Copy className="h-3.5 w-3.5" /> Copy ID
              </button>
            </>
          ) : elig.eligible ? (
            <button
              type="button"
              disabled={issuing}
              onClick={handleIssueCertificate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#f2b705] px-4 py-2 text-xs font-bold text-[#0b0f14]"
            >
              <ShieldCheck className="h-4 w-4" /> {issuing ? 'Issuing…' : 'Issue Certificate'}
            </button>
          ) : (
            <span className="rounded-lg bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/80">
              {elig.eligibilityPercent}% Eligible
            </span>
          )}
        </div>
      </div>

      {/* Robotics & IoT Certificate Preview Card */}
      <div className="rounded-xl border border-[#d8dbe2] bg-[#f7f7f5] p-6">
        <CertificatePreviewCard
          cert={cert}
          counts={counts}
          qrDataUrl={qrUrl}
          blurred={!cert && !elig.eligible}
        />
      </div>

      {/* Compact Eligibility Checklist */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {elig.checklist.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px]"
          >
            <span className="flex items-center gap-1.5 text-white/80">
              {item.met ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#f2b705]" />
              ) : (
                <Circle className="h-3.5 w-3.5 text-white/25" />
              )}
              {item.label}
            </span>
            <span className="font-mono font-semibold text-white">
              {item.completed}/{item.required}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
