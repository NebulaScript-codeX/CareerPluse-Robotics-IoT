import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Sparkles, Wrench } from 'lucide-react';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { ComponentTypeId, CourseModule } from '../types/platform';
import { ComponentHoverCard } from './ComponentHoverCard';
import { ComponentInspector } from './ComponentInspector';
import { ComponentThumbnail } from './ComponentThumbnail';

interface MiniProjectIntroProps {
  module: CourseModule;
  existingStatus?: string | null;
  existingVersion?: number | null;
  loading?: boolean;
  onStartMode: (buildMode: 'guided' | 'free') => void;
  onBack: () => void;
}

export function MiniProjectIntro({
  module,
  existingStatus,
  existingVersion,
  loading = false,
  onStartMode,
  onBack,
}: MiniProjectIntroProps) {
  const project = module.miniProject;
  const projectCode = `CP-M${module.number}-MP01`;
  const difficulty = module.level || 'Intermediate';
  const [inspectTypeId, setInspectTypeId] = useState<ComponentTypeId | null>(null);
  const [hoveredKit, setHoveredKit] = useState<{ typeId: ComponentTypeId; x: number; y: number } | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  const clearHover = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredKit(null);
  };

  useEffect(() => () => clearHover(), []);

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#141414]">
      <header className="flex h-12 items-center justify-between border-b border-[#DCDCD6] bg-white px-6">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414] whitespace-nowrap"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Module {module.number}
        </button>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[#5C5C58]">
          <span>{projectCode}</span>
          {existingStatus && (
            <span className="border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#141414]">
              {existingStatus} · v{existingVersion || 1}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1080px] space-y-6 px-6 py-8">
        <section className="border border-[#DCDCD6] bg-white p-7">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
            <span>Module {module.number} · Engineering Mini Project</span>
            <span className="text-[#C2C2BA]">•</span>
            <span className="border border-[#C7A42E] bg-[#FBF7EB] px-2 py-0.5 text-[#855B14]">{difficulty}</span>
          </div>

          <h1 className="mt-3 text-[32px] font-bold tracking-[-0.025em] text-[#141414]">{project.title}</h1>
          <p className="mt-1.5 text-[15px] text-[#5C5C58]">{project.subtitle}</p>

          <div className="mt-6 grid grid-cols-1 gap-5 border-t border-[#EEEEEB] pt-5 md:grid-cols-3">
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#8E8E88]">
                Objective
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#3F3F3B]">{project.projectBrief}</p>
            </div>
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#8E8E88]">
                Engineering Problem Statement
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#3F3F3B]">
                {project.problemStatement ??
                  'Design a safe, reproducible embedded circuit meeting all electrical, firmware, and documentation requirements, then export a complete repository package and submit for evaluation.'}
              </p>
            </div>
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#8E8E88]">
                Real-World Application
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#3F3F3B]">
                {project.realWorldApplication ??
                  'Applies directly to industrial status panels, smart lighting controllers, robotic telemetry indicators, and field-serviceable embedded prototypes.'}
              </p>
            </div>
          </div>
          {project.suggestedArchitecture && project.suggestedArchitecture.length > 0 && (
            <div className="mt-5 border-t border-[#EEEEEB] pt-4">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#8E8E88]">
                Suggested Reference Architecture (Build Independently on Empty Bench)
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {project.suggestedArchitecture.map((line, i) => (
                  <div key={i} className="border border-[#E5E5DF] bg-[#FAFAF8] px-3 py-2 font-mono text-[11px] text-[#3F3F3B]">
                    <span className="mr-1.5 font-bold text-[#0284C7]">{i + 1}.</span>
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Build Mode Selector */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col border-2 border-[#141414] bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#0EA5E9]" />
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-[#141414]">
                  Guided Build
                </span>
              </div>
              <span className="border border-[#1EC8FF] bg-[#F0FAFF] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0B74A6]">
                RECOMMENDED
              </span>
            </div>
            <h2 className="mt-2.5 text-[20px] font-bold text-[#141414]">Build with NEXO 3D Instructor</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C5C58]">
              NEXO guides you step-by-step from component selection and placement through terminal wiring, firmware,
              live simulation, and validation checks.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => onStartMode('guided')}
              className="mt-5 flex w-fit items-center gap-2 bg-[#141414] px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#2E2E2E] disabled:opacity-60"
            >
              <Compass className="h-4 w-4" />
              {loading ? 'Opening Workspace...' : existingStatus ? 'Resume Guided Build' : 'Start Guided Build'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col border border-[#DCDCD6] bg-white p-6">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#5C5C58]" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-[#5C5C58]">
                Free Build
              </span>
            </div>
            <h2 className="mt-2.5 text-[20px] font-bold text-[#141414]">Independent Engineering Mode</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#5C5C58]">
              Open the complete 10-tab engineering workspace without step-by-step prompts. All validation checks,
              documentation tools, GitHub publishing, and submission workflows remain active.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => onStartMode('free')}
              className="mt-5 flex w-fit items-center gap-2 border border-[#141414] bg-white px-5 py-2.5 text-[12.5px] font-semibold text-[#141414] hover:bg-[#141414] hover:text-white disabled:opacity-60"
            >
              {loading ? 'Opening Workspace...' : existingStatus ? 'Resume Free Build' : 'Start Free Build'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Hardware Kit + Deliverables */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="border border-[#DCDCD6] bg-white p-5 lg:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
              Available Hardware Kit ({project.availableInventory.length} components)
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {project.availableInventory.map((typeId) => {
                const spec = COMPONENT_CATALOG[typeId];
                if (!spec) return null;
                return (
                  <button
                    key={typeId}
                    type="button"
                    onClick={() => {
                      clearHover();
                      setInspectTypeId(typeId);
                    }}
                    onMouseEnter={(e) => {
                      const { clientX, clientY } = e;
                      clearHover();
                      hoverTimerRef.current = window.setTimeout(() => {
                        setHoveredKit({ typeId, x: clientX, y: clientY });
                      }, 180);
                    }}
                    onMouseLeave={clearHover}
                    className="flex flex-col items-center border border-[#EEEEEB] bg-[#FAFAF8] p-2.5 text-center transition-colors hover:border-[#141414] hover:bg-white focus:border-[#141414] focus:outline-none"
                  >
                    <div className="h-12 w-12">
                      <ComponentThumbnail typeId={typeId} alt={spec.shortName} className="h-full w-full" />
                    </div>
                    <div className="mt-1.5 text-[11px] font-semibold text-[#141414]">{spec.shortName}</div>
                    <div className="text-[10px] text-[#8E8E88]">{spec.category}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border border-[#DCDCD6] bg-white p-5">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
              Deliverables & Requirements
            </h3>
            <ul className="mt-3 space-y-2">
              {project.technicalRequirements.map((req) => (
                <li key={req} className="flex items-start gap-2 text-[12px] leading-snug text-[#3F3F3B]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                  <span>{req}</span>
                </li>
              ))}
              {project.codingRequirements.slice(0, 3).map((req) => (
                <li key={req} className="flex items-start gap-2 text-[12px] leading-snug text-[#3F3F3B]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5C5C58]" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      {hoveredKit && (
        <ComponentHoverCard
          typeId={hoveredKit.typeId}
          x={hoveredKit.x}
          y={hoveredKit.y}
          contextRole={`Included in ${project.title}`}
          interactionHint="Click to inspect 3D model, pins & specs"
        />
      )}
      {inspectTypeId && (
        <ComponentInspector
          typeId={inspectTypeId}
          modal
          contextRole={`Included in ${project.title} (Module ${module.number})`}
          onSelectRelated={(nextId) => setInspectTypeId(nextId)}
          onClose={() => setInspectTypeId(null)}
        />
      )}
    </div>
  );
}
