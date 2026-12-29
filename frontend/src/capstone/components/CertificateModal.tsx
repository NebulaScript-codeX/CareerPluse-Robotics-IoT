import { Printer, X, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CapstoneProjectState, StudentProfile } from '../types/studio';
import { formatDate } from '../utils/cn';

interface CertificateModalProps {
  project: CapstoneProjectState;
  student: StudentProfile;
  onClose: () => void;
}

export function CertificateModal({ project, student, onClose }: CertificateModalProps) {
  const isOfficiallyValidated = project.status === 'Approved';
  const certId = `CP-${project.id.toUpperCase().slice(0, 3)}-2026-DEMO-${student.id.slice(-3).toUpperCase()}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg border border-[#E7E7E5] max-w-4xl w-full shadow-2xl overflow-hidden">
        {/* Modal Toolbar (hidden in print) */}
        <div className="no-print px-6 py-3.5 border-b border-[#E7E7E5] bg-[#F7F7F5] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#686868]">
            <ShieldCheck className="w-4 h-4 text-[#171717]" />
            <span className="font-medium text-[#171717]">
              {isOfficiallyValidated ? 'Submitted Project Certificate Preview' : 'Sample Certificate (DEMO — Not Officially Issued)'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#171717] text-white text-xs font-medium hover:bg-[#2a2a2a] transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#F2B705]" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-[#686868] hover:text-[#171717] hover:bg-[#E7E7E5] transition-colors cursor-pointer"
              aria-label="Close certificate"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Sheet */}
        <div className="print-area p-8 sm:p-12 bg-white">
          <div className="border-2 border-[#171717] p-8 sm:p-12 relative">
            <div className="border border-[#F2B705] p-6 sm:p-10 text-center space-y-6">
              {/* Header with official CareerPluse logo */}
              <div className="flex flex-col items-center gap-3">
                <BrandLogo imgClassName="h-14 w-14" className="gap-3" />
                <div className="space-y-0.5">
                  <p className="font-display text-lg font-bold tracking-tight text-[#171717]">
                    CareerPluse Engineering Studio
                  </p>
                  <p className="text-xs text-[#686868]">HEAL BHARAT SERVICES LLP</p>
                </div>
              </div>

              <div className="w-20 h-0.5 bg-[#F2B705] mx-auto" />

              <div className="space-y-2">
                <p className="text-xs font-mono tracking-widest text-[#686868]">
                  DEMO PROTOTYPE CERTIFICATE
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#171717] tracking-tight">
                  Certificate of Capstone Project Completion
                </h2>
              </div>

              <p className="text-sm text-[#686868] max-w-xl mx-auto">
                This certifies that
              </p>

              <p className="font-display text-2xl sm:text-3xl font-bold text-[#171717] border-b border-[#E7E7E5] pb-3 max-w-md mx-auto">
                {student.name}
              </p>

              <p className="text-sm text-[#686868] max-w-2xl mx-auto leading-relaxed">
                has completed the virtual engineering simulation, configuration, coding, testing, and documentation workflow for the capstone project
              </p>

              <div className="space-y-1">
                <p className="font-display text-xl font-semibold text-[#171717]">
                  {project.title}
                </p>
                <p className="text-xs text-[#686868]">
                  {project.code} · {project.category}
                </p>
              </div>

              <div className="pt-8 grid sm:grid-cols-3 gap-6 items-end text-xs text-[#686868] max-w-2xl mx-auto border-t border-[#E7E7E5]">
                <div className="text-left space-y-1">
                  <p className="font-mono text-[#171717] font-medium tabular-nums">
                    {formatDate(project.submittedAt || Date.now())}
                  </p>
                  <p>Issue Date</p>
                </div>

                <div className="text-center space-y-1">
                  <div className="border-b border-[#171717]/40 w-36 mx-auto mb-1" />
                  <p className="font-medium text-[#171717]">Authorized Signatory</p>
                  <p>HEAL BHARAT SERVICES LLP</p>
                </div>

                <div className="text-right space-y-1">
                  <p className="font-mono text-[#171717] font-medium tabular-nums">
                    {certId}
                  </p>
                  <p>Demo Verification ID</p>
                </div>
              </div>

              <p className="text-[11px] text-[#686868] pt-2">
                Note: This preview certificate is labeled DEMO inside the browser prototype and is not an officially issued credential until verified capstone approval is completed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
