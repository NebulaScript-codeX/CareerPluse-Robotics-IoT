import { useEffect } from 'react';
import { Download, Printer, X, ShieldCheck } from 'lucide-react';
import { CapstoneProjectState, StudentProfile } from '../types/studio';
import { formatDate } from '../utils/cn';
import { exportVerifiableCertificatePdf } from '../../vault/utils/certificatePdf';
import careerPluseLogo from '../../landing/assets/careerpluse-logo.jpg';

interface CertificateModalProps {
  project: CapstoneProjectState;
  student: StudentProfile;
  onClose: () => void;
}

export function CertificateModal({ project, student, onClose }: CertificateModalProps) {
  const certId = `CP-CAP-${project.id.toUpperCase().slice(0, 3)}-${student.id.slice(-6).toUpperCase()}`;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = async () => {
    await exportVerifiableCertificatePdf({
      certificateId: certId,
      verificationHash: `${certId}-${student.id}-CAPSTONE-900XP`.padEnd(64, '0').slice(0, 64),
      studentId: student.id,
      studentName: student.name,
      cohort: 'Robotics & IoT Capstone Cohort',
      location: 'India',
      achievementId: `capstone-${project.id}`,
      achievementTitle: project.title,
      category: 'robotics',
      rarity: 'legendary',
      syllabusModule: `${project.code} · Capstone Project`,
      description: `Completed the virtual engineering simulation, configuration, coding, testing, and documentation workflow for ${project.title}.`,
      xpAwarded: 900,
      claimedAt: project.submittedAt || new Date().toISOString(),
      engineeringRankName: 'Robotics Engineer',
      engineeringRankLevel: 5,
      totalXpAtIssuance: 0,
      issuer: 'CareerPluse Robotics & IoT Academy',
      program: 'Robotics & IoT Master Engineering Program',
    });
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Capstone project completion certificate"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="relative max-w-4xl w-full rounded-2xl border border-[#E7E7E5] bg-white shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Toolbar (excluded from print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E7E5] bg-[#F7F7F5] px-5 py-3">
          <div className="flex items-center gap-2 text-xs text-[#686868]">
            <ShieldCheck className="h-4 w-4 text-[#171717]" />
            <span className="font-semibold text-[#171717]">
              Capstone Completion Certificate Preview
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-3.5 py-1.5 text-xs font-semibold text-[#171717] transition hover:bg-[#e0a800] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#2a2a2a] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-[#F2B705]" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d8dbe2] bg-white text-[#5a6270] transition hover:border-[#171717] hover:text-[#171717] cursor-pointer"
              aria-label="Close certificate preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Sheet */}
        <div className="print-area bg-white p-6 sm:p-10">
          <div className="relative border-2 border-[#171717] p-6 sm:p-8">
            {/* Refined Gold Corner Accents */}
            <div className="pointer-events-none absolute left-2 top-2 h-6 w-6 border-l-2 border-t-2 border-[#F2B705]" />
            <div className="pointer-events-none absolute right-2 top-2 h-6 w-6 border-r-2 border-t-2 border-[#F2B705]" />
            <div className="pointer-events-none absolute bottom-2 left-2 h-6 w-6 border-b-2 border-l-2 border-[#F2B705]" />
            <div className="pointer-events-none absolute bottom-2 right-2 h-6 w-6 border-b-2 border-r-2 border-[#F2B705]" />

            <div className="border border-[#F2B705]/70 px-6 py-8 sm:px-10 sm:py-10 text-center space-y-5">
              {/* Official CareerPluse Logo Header */}
              <div className="flex flex-col items-center gap-2.5">
                <img
                  src={careerPluseLogo}
                  alt="CareerPluse"
                  className="h-14 w-auto object-contain"
                />
                <div className="space-y-0.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#686868]">
                    Robotics &amp; IoT Master Engineering Program
                  </p>
                </div>
              </div>

              <div className="mx-auto h-0.5 w-20 bg-[#F2B705]" />

              <div className="space-y-1.5">
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#9a6b00]">
                  Verified Capstone Achievement
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
                  Certificate of Capstone Project Completion
                </h2>
              </div>

              <p className="text-xs uppercase tracking-[0.22em] text-[#686868]">
                This certifies that
              </p>

              {/* Prestigious Centered Student Name Centerpiece */}
              <div className="mx-auto max-w-xl py-2 text-center">
                <p
                  className="mx-auto text-center text-[#0d0f12] leading-tight"
                  style={{
                    fontFamily: "Georgia, 'Playfair Display', 'Times New Roman', serif",
                    fontStyle: 'italic',
                    fontWeight: 700,
                    fontSize: 'clamp(2.1rem, 4.4vw, 3.1rem)',
                    letterSpacing: '0.02em',
                    margin: 0,
                  }}
                >
                  {student.name}
                </p>
                <div className="mt-3 flex items-center justify-center gap-3">
                  <span className="h-[1px] w-20 bg-[#F2B705]/80" />
                  <span className="h-2 w-2 rotate-45 border border-[#F2B705] bg-[#fff8e1]" />
                  <span className="h-[1px] w-20 bg-[#F2B705]/80" />
                </div>
              </div>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#5a6270]">
                has successfully completed the virtual engineering simulation, configuration, coding, testing, and documentation workflow for the capstone project
              </p>

              <div className="space-y-1">
                <p className="font-display text-xl font-bold text-[#171717]">
                  {project.title}
                </p>
                <p className="text-xs font-medium text-[#686868]">
                  {project.code} · {project.category}
                </p>
              </div>

              {/* Clean 2-Column Metadata Row (No Signatory Section) */}
              <div className="mx-auto grid max-w-2xl grid-cols-1 gap-4 border-t border-[#E7E7E5] pt-6 text-xs sm:grid-cols-2">
                <div className="space-y-1.5 text-left">
                  <p className="text-[#686868]">
                    Issue Date:{' '}
                    <span className="font-semibold text-[#171717]">
                      {formatDate(project.submittedAt || Date.now())}
                    </span>
                  </p>
                  <p className="inline-flex items-center gap-1 rounded-full border border-[#F2B705]/50 bg-[#fff8e1] px-2.5 py-0.5 text-[11px] font-bold text-[#9a6b00]">
                    ⚡ +900 XP Awarded
                  </p>
                </div>

                <div className="space-y-1 text-left sm:text-right font-mono text-[11px] text-[#171717]">
                  <p className="whitespace-nowrap">
                    <span className="text-[#686868]">STUDENT ID: </span>
                    <span className="font-semibold">{student.id}</span>
                  </p>
                  <p className="whitespace-nowrap">
                    <span className="text-[#686868]">CERTIFICATE ID: </span>
                    <span className="font-semibold">{certId}</span>
                  </p>
                </div>
              </div>

              {/* Subtle Company Attribution */}
              <p className="pt-2 text-[11px] italic text-[#737a88]">
                CareerPluse · By Heal Bharat Services
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
