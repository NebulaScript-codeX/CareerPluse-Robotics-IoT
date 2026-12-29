import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getModuleCompletionPercent, isModuleComplete } from '../engine/progressStore';
import type { ModuleCatalogItem } from '../lib/projectApi';
import type { CourseModule, StudentProgress } from '../types/platform';

interface CourseMapViewProps {
  modules: CourseModule[];
  catalogModules?: ModuleCatalogItem[];
  progress: StudentProgress;
  onOpenModule: (mod: CourseModule) => void;
  onOpenCatalogModule?: (moduleId: number) => void;
}

const FALLBACK_MODULES_05_18: Array<{ moduleId: number; code: string; title: string; phaseId: number; summary: string }> = [
  { moduleId: 5, code: '05', title: 'Robotics Mechanical Systems', phaseId: 1, summary: 'Design mobile robot chassis, drivetrains, and mounting systems.' },
  { moduleId: 6, code: '06', title: 'Robotics Programming', phaseId: 1, summary: 'Write structured control loops and movement behaviors for robots.' },
  { moduleId: 7, code: '07', title: 'IoT Architecture', phaseId: 2, summary: 'Design end-to-end connected IoT node, gateway, and cloud layers.' },
  { moduleId: 8, code: '08', title: 'IoT Communication Protocols', phaseId: 2, summary: 'Work with MQTT, HTTP, Wi-Fi, BLE, and serial messaging protocols.' },
  { moduleId: 9, code: '09', title: 'Cloud IoT & Live Monitoring', phaseId: 2, summary: 'Stream telemetry and build real-time monitoring dashboards.' },
  { moduleId: 10, code: '10', title: 'Smart Home Automation', phaseId: 2, summary: 'Build automated lighting, climate, and rule-based smart home systems.' },
  { moduleId: 11, code: '11', title: 'Industrial IoT (IIoT)', phaseId: 2, summary: 'Monitor industrial assets, machine health, and plant telemetry.' },
  { moduleId: 12, code: '12', title: 'IoT Cybersecurity', phaseId: 2, summary: 'Harden device authentication, transport security, and network boundaries.' },
  { moduleId: 13, code: '13', title: 'Autonomous Robotics', phaseId: 3, summary: 'Combine sensing and navigation for autonomous delivery robots.' },
  { moduleId: 14, code: '14', title: 'ROS 2 & Robotics Simulation', phaseId: 3, summary: 'Coordinate nodes, topics, and robot simulations with ROS 2 concepts.' },
  { moduleId: 15, code: '15', title: 'AI-Powered Robotics', phaseId: 3, summary: 'Apply perception and classification pipelines to robotic sorting.' },
  { moduleId: 16, code: '16', title: 'Industrial Robotics', phaseId: 3, summary: 'Automate robotic arms and assembly-line stations.' },
  { moduleId: 17, code: '17', title: 'Digital Twin Engineering', phaseId: 3, summary: 'Synchronize physical plant models with live digital twin telemetry.' },
  { moduleId: 18, code: '18', title: 'Advanced Autonomous Systems', phaseId: 3, summary: 'Integrate smart city robotics, telemetry, and multi-agent autonomy.' },
];

export function CourseMapView({
  modules,
  catalogModules = [],
  progress,
  onOpenModule,
  onOpenCatalogModule,
}: CourseMapViewProps) {
  const extraModules =
    catalogModules.filter((m) => m.moduleId >= 5).length > 0
      ? catalogModules.filter((m) => m.moduleId >= 5)
      : FALLBACK_MODULES_05_18;

  return (
    <div className="mx-auto max-w-[1140px] space-y-8 px-6 py-8">
      <header className="border-b border-[#DCDCD6] pb-5">
        <div className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5C58]">
          Full Program Architecture · 18 Modules · 108 Lessons · 54 Practical Labs · 18 Mini Projects · 3 Capstones
        </div>
        <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.02em] text-[#141414]">Course Roadmap</h1>
        <p className="mt-1.5 max-w-2xl text-[13.5px] text-[#5C5C58]">
          All 18 modules, 108 lessons, 54 practical labs, assessments, and 18 mini projects are directly accessible in
          any order. Completion status always reflects your actual verified activities.
        </p>
      </header>

      {/* Interactive Core Modules 01–02 */}
      <section className="space-y-3">
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.07em] text-[#141414]">
          Modules 01–02 · Full Interactive Labs &amp; Assessments
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {modules.map((mod) => {
            const complete = isModuleComplete(progress, mod);
            const pct = getModuleCompletionPercent(progress, mod);
            return (
              <div key={mod.moduleId} className="border border-[#141414] bg-white p-5">
                <div className="flex items-start justify-between">
                  <span className="font-mono text-[11px] font-semibold text-[#5C5C58]">MODULE {mod.number}</span>
                  {complete ? (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-[#1D6E48]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                    </span>
                  ) : (
                    <span className="border border-[#C7A42E] bg-[#FBF7EB] px-2 py-0.5 text-[10px] font-semibold text-[#855B14]">
                      Open
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-[19px] font-bold text-[#141414]">{mod.title}</h3>
                <p className="mt-1.5 text-[12.5px] text-[#5C5C58]">{mod.description}</p>
                <div className="mt-4 flex items-center gap-2">
                  <div className="h-1.5 flex-1 bg-[#EEEEEB]">
                    <div className="h-full bg-[#C7A42E]" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-[11px] tabular-nums">{pct}%</span>
                </div>
                <button
                  onClick={() => onOpenModule(mod)}
                  className="mt-4 flex items-center gap-1.5 bg-[#141414] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E]"
                >
                  Open Module {mod.number}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modules 05–18 — Unlocked & Clickable */}
      <section className="space-y-3">
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.07em] text-[#141414]">
          Modules 05–18 · Open Curriculum Access
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {extraModules.map((item) => (
            <button
              key={item.moduleId}
              type="button"
              onClick={() => onOpenCatalogModule?.(item.moduleId)}
              className="flex flex-col border border-[#DCDCD6] bg-white p-4 text-left transition-colors hover:border-[#141414]"
            >
              <div className="flex w-full items-center justify-between text-[10px]">
                <span className="font-mono font-semibold text-[#5C5C58]">MODULE {item.code}</span>
                <span className="border border-[#B6E2CA] bg-[#EFFAF4] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#1D6E48]">
                  Open
                </span>
              </div>
              <div className="mt-2 text-[13.5px] font-bold text-[#141414]">{item.title}</div>
              <div className="mt-1 line-clamp-2 text-[11.5px] text-[#5C5C58]">{item.summary}</div>
              <div className="mt-auto flex items-center gap-1 pt-3 text-[11px] font-semibold text-[#141414]">
                Open Module <ArrowRight className="h-3 w-3" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
