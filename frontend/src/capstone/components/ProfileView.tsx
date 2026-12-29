import { ArrowLeft, Award, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { CapstoneId, StudioState } from '../types/studio';
import { formatDate } from '../utils/cn';

interface ProfileViewProps {
  state: StudioState;
  onBack: () => void;
  onOpenCapstone: (id: CapstoneId) => void;
  onOpenCertificate: (id: CapstoneId) => void;
}

export function ProfileView({
  state,
  onBack,
  onOpenCapstone,
  onOpenCertificate,
}: ProfileViewProps) {
  const projects = (['warehouse', 'agriculture', 'factory'] as CapstoneId[]).map(
    (id) => state.projects[id]
  );

  const achievements = [
    {
      title: 'System Architect',
      description: 'Configure sensor and actuator modules across a capstone workspace.',
      earned: projects.some((p) => p.milestones.some((m) => m.stage === 'CONFIGURE' && m.completed)),
    },
    {
      title: 'Embedded Controller Author',
      description: 'Apply edited navigation, irrigation, or inspection code to a live 3D simulation.',
      earned: projects.some((p) => p.milestones.some((m) => m.stage === 'CODE' && m.completed)),
    },
    {
      title: 'Simulation Operator',
      description: 'Execute a complete virtual scenario with live telemetry recording.',
      earned: projects.some((p) => p.milestones.some((m) => m.stage === 'SIMULATE' && m.completed)),
    },
    {
      title: 'Validation Engineer',
      description: 'Pass all automated verification checks in any capstone project.',
      earned: projects.some((p) => p.tests.every((t) => t.status === 'PASS')),
    },
    {
      title: 'Capstone Finisher',
      description: 'Submit a validated capstone project with repository evidence.',
      earned: projects.some((p) => p.status === 'Submitted'),
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141413]">
      <header className="sticky top-0 z-30 h-16 bg-white/95 text-[#141413] border-b border-[#E5E3DC]">
        <div className="max-w-[1400px] h-full mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52524C] hover:text-[#141413] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Project Hub
            </button>
            <span className="text-[#E5E3DC]">/</span>
            <BrandLogo compact showText />
          </div>
          <span className="text-xs text-[#76766E]">Demo Student Portfolio</span>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        {/* Identity Card */}
        <section className="studio-surface rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-[#F2B705] text-[#141413] font-display text-lg font-bold flex items-center justify-center shrink-0">
              {state.student.initials}
            </div>
            <div className="space-y-0.5">
              <h1 className="font-display text-2xl font-bold text-[#141413]">
                {state.student.name}
              </h1>
              <p className="text-xs text-[#52524C]">{state.student.email}</p>
              <p className="text-xs text-[#76766E]">
                {state.student.program} · {state.student.cohort}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-6 text-center bg-[#FAF9F6] border border-[#E5E3DC] rounded-xl px-6 py-3.5">
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#141413]">
                {projects.filter((p) => p.status === 'Submitted' || p.status === 'Approved').length}
              </p>
              <p className="text-[11px] text-[#76766E]">Submitted</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#141413]">
                {projects.reduce((s, p) => s + p.milestones.filter((m) => m.completed).length, 0)}
              </p>
              <p className="text-[11px] text-[#76766E]">Stages</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold tabular-nums text-[#141413]">
                {achievements.filter((a) => a.earned).length}/{achievements.length}
              </p>
              <p className="text-[11px] text-[#76766E]">Badges</p>
            </div>
          </div>
        </section>

        {/* Portfolio & Certificates */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#141413]">
            Capstone Portfolio &amp; Certificates
          </h2>
          <div className="studio-surface rounded-2xl divide-y divide-[#F0EFE9] overflow-hidden">
            {projects.map((p) => {
              const done = p.milestones.filter((m) => m.completed).length;
              const passed = p.tests.filter((t) => t.status === 'PASS').length;
              return (
                <div
                  key={p.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]/60 transition-colors"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#76766E]">
                      <span className="font-mono text-[#141413] font-medium">{p.code}</span> · {p.status} · Updated {formatDate(p.lastUpdated)}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#141413]">
                      {p.title}
                    </h3>
                    <p className="text-xs text-[#52524C]">
                      Stages: <span className="font-mono tabular-nums text-[#141413]">{done}/{p.milestones.length}</span> · Validation: <span className="font-mono tabular-nums text-[#141413]">{passed}/{p.tests.length} PASS</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenCertificate(p.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E5E3DC] bg-white text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-[#9A7200]" />
                      {p.status === 'Submitted' || p.status === 'Approved' ? 'View Certificate' : 'Demo Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCapstone(p.id)}
                      className="px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-medium hover:bg-[#2A2A27] transition-colors cursor-pointer"
                    >
                      Open Studio
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Earned Achievements based on real validation */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#141413]">
              Validated Engineering Achievements
            </h2>
            <span className="text-xs text-[#76766E]">Unlocked only by verified milestones</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((a) => (
              <div
                key={a.title}
                className="studio-surface studio-surface-hover rounded-2xl p-5 flex items-start gap-3"
              >
                {a.earned ? (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#B5B3AA] shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold text-[#141413]">{a.title}</p>
                  <p className="text-xs text-[#52524C] mt-1 leading-relaxed">{a.description}</p>
                  <p className={`text-[11px] font-medium mt-2 ${a.earned ? 'text-[#15803D]' : 'text-[#76766E]'}`}>
                    {a.earned ? 'Earned' : 'Pending validation'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
