import { useEffect, useState } from 'react';
import { Download, Search, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import {
  CATEGORY_META,
  type CertificateRecord,
  type CertificateVerifyResponse,
} from '../shared/types';
import { BadgeSnapshotImg } from './BadgeSnapshotImg';
import { exportVerifiableCertificatePdf } from '../utils/certificatePdf';

interface CertificateVerifyModalProps {
  open: boolean;
  initialCode?: string;
  onClose: () => void;
}

export function CertificateVerifyModal({
  open,
  initialCode = '',
  onClose,
}: CertificateVerifyModalProps) {
  const [code, setCode] = useState(initialCode);
  const [studentIdInput, setStudentIdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CertificateVerifyResponse | null>(null);
  const [exporting, setExporting] = useState(false);

  async function verifyCode(target: string, studentIdVal = studentIdInput) {
    const cleaned = target.trim().toUpperCase();
    const cleanedStudent = studentIdVal.trim();
    if (!cleaned || !cleanedStudent) {
      setResult({ valid: false, error: 'Please enter both Certificate ID and Student ID.' });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(
        `http://localhost:5000/api/certificates/verify/${encodeURIComponent(cleaned)}?studentId=${encodeURIComponent(cleanedStudent)}`,
        { cache: 'no-store' }
      );
      const body = (await res.json()) as CertificateVerifyResponse;
      setResult(body);
    } catch {
      setResult({ valid: false, error: 'Unable to reach verification registry.' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    setCode(initialCode);
    if (initialCode) {
      void verifyCode(initialCode);
    } else {
      setResult(null);
    }
  }, [open, initialCode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const cert: CertificateRecord | undefined = result?.certificate;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Verify CareerPluse certificate"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl bg-white border border-[#e3e6ec] shadow-2xl p-6 space-y-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 w-8 h-8 rounded-full hover:bg-[#f5f6f8] flex items-center justify-center text-[#5a6270] hover:text-[#0d0f12] cursor-pointer"
          aria-label="Close verification dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pr-8">
          <p className="text-xs font-medium text-[#5a6270]">CareerPluse Credential Registry</p>
          <h2 className="text-xl font-bold text-[#0d0f12]">Verify Achievement Certificate</h2>
          <p className="text-xs text-[#4b5563]">
            Enter a certificate ID (e.g. CP-RIOT-A1B2C3D4) or scan the QR code printed on any exported portfolio PDF.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verifyCode(code, studentIdInput);
          }}
          className="flex flex-col gap-2.5"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#5a6270] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Certificate ID (CP-RIOT-XXXXXXXX)"
                className="w-full pl-9 pr-3 py-2.5 text-xs font-mono-num bg-white border border-[#e3e6ec] rounded-xl text-[#0d0f12] focus:outline-none focus:border-[#0d0f12]"
              />
            </div>
            <input
              type="text"
              value={studentIdInput}
              onChange={(e) => setStudentIdInput(e.target.value)}
              placeholder="Student ID (e.g. stu_demo_001)"
              className="flex-1 px-3 py-2.5 text-xs font-mono-num bg-white border border-[#e3e6ec] rounded-xl text-[#0d0f12] focus:outline-none focus:border-[#0d0f12]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#0d0f12] hover:bg-[#1f252e] text-white text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Checking…' : 'Verify'}
          </button>
        </form>

        {result && result.valid && cert && (
          <div className="rounded-2xl border border-[#f2b705] bg-[#fffcf2] p-5 space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-20 h-20 rounded-xl vault-stage-bg border border-[#e3e6ec] shrink-0 p-1">
                <BadgeSnapshotImg
                  badgeId={cert.achievementId}
                  finish="claimed"
                  alt={cert.achievementTitle}
                />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" />
                  Authentic Verified Credential
                </p>
                <h3 className="text-base font-bold text-[#0d0f12] leading-tight">
                  {cert.achievementTitle}
                </h3>
                <p className="text-xs text-[#4b5563]">
                  Awarded to <strong>{cert.studentName}</strong> · {cert.cohort}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#f2b705]/30 text-xs">
              <div>
                <p className="text-[#5a6270]">Discipline</p>
                <p className="font-medium text-[#0d0f12]">{CATEGORY_META[cert.category].label}</p>
              </div>
              <div>
                <p className="text-[#5a6270]">Engineering Rank</p>
                <p className="font-medium text-[#0d0f12]">{cert.engineeringRankName}</p>
              </div>
              <div>
                <p className="text-[#5a6270]">XP Awarded</p>
                <p className="font-mono-num font-semibold text-[#0d0f12]">
                  +{cert.xpAwarded.toLocaleString()} XP
                </p>
              </div>
              <div>
                <p className="text-[#5a6270]">Issued On</p>
                <p className="font-medium text-[#0d0f12]">
                  {new Date(cert.claimedAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#f2b705]/30 space-y-1">
              <p className="text-[11px] font-mono-num text-[#4b5563]">
                ID: {cert.certificateId}
              </p>
              <p className="text-[10px] font-mono-num text-[#5a6270] break-all">
                SHA-256: {cert.verificationHash}
              </p>
            </div>

            <button
              type="button"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await exportVerifiableCertificatePdf(cert);
                } finally {
                  setExporting(false);
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0d0f12] hover:bg-[#1f252e] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#f2b705]" />
              {exporting ? 'Preparing PDF…' : 'Download Verified PDF Copy'}
            </button>
          </div>
        )}

        {result && !result.valid && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{result.error ?? 'Certificate could not be verified.'}</span>
          </div>
        )}
      </div>
    </div>
  );
}
