import { ArrowRight, CheckCircle2, Database, LogIn, LogOut, ShieldCheck, Wrench } from 'lucide-react';
import type { AuthUser, CapstoneCatalogItem, MiniProjectCatalogItem } from '../lib/projectApi';
import type { CourseModule, StudentProgress } from '../types/platform';

interface ProjectsHubViewProps {
  mode: 'mini' | 'capstone';
  modules: CourseModule[];
  progress: StudentProgress;
  authUser?: AuthUser | null;
  dbConnected?: boolean | null;
  catalogItems?: MiniProjectCatalogItem[];
  capstones?: CapstoneCatalogItem[];
  onOpenProject: (mod: CourseModule) => void;
  onOpenCatalogProject?: (item: MiniProjectCatalogItem) => void;
  onOpenAssessment: (mod: CourseModule) => void;
  onOpenAuth?: () => void;
  onLogout?: () => void;
  onOpenReviewer?: () => void;
}

const FALLBACK_CAPSTONES: CapstoneCatalogItem[] = [
  {
    capstoneNumber: 1,
    phaseId: 1,
    title: 'Autonomous Warehouse Robot',
    objective: 'Design a virtual robot, configure its sensors and program navigation for delivery between warehouse locations.',
    deliverables: ['Robot model', 'Sensor & motor configuration', 'Path-planning logic', 'Mission telemetry & GitHub repository'],
    passCondition: null,
    unlocked: true,
  },
  {
    capstoneNumber: 2,
    phaseId: 2,
    title: 'Intelligent IoT Agriculture System',
    objective: 'Create a connected virtual agricultural environment with soil moisture, temperature and humidity monitoring, irrigation and alerts.',
    deliverables: ['Sensor network', 'Automated irrigation rules', 'Live telemetry dashboard'],
    passCondition: null,
    unlocked: true,
  },
  {
    capstoneNumber: 3,
    phaseId: 3,
    title: 'Autonomous Smart Factory',
    objective: 'Integrate robotic automation, IoT, AI-assisted inspection, cloud monitoring and a digital twin in a virtual production line.',
    deliverables: ['Production line model', 'Robotic arm integration', 'Cloud digital twin'],
    passCondition: null,
    unlocked: true,
  },
];

export function ProjectsHubView({
  mode,
  modules,
  progress,
  authUser,
  dbConnected,
  catalogItems = [],
  capstones = [],
  onOpenProject,
  onOpenCatalogProject,
  onOpenAuth,
  onLogout,
  onOpenReviewer,
}: ProjectsHubViewProps) {
  if (mode === 'capstone') {
    const capList = capstones.length > 0 ? capstones : FALLBACK_CAPSTONES;
    return (
      <div className="mx-auto max-w-[1060px] space-y-6 px-6 py-8">
        <header className="border-b border-[#DCDCD6] pb-5">
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5C58]">
            Major Capstones · Open Access ({capList.length} Capstones)
          </div>
          <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.02em] text-[#141414]">Capstone Projects</h1>
          <p className="mt-1.5 max-w-2xl text-[13.5px] text-[#5C5C58]">
            All 3 major capstone projects are open and directly inspectable with no prerequisite locking.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {capList.map((cap) => (
            <div key={cap.capstoneNumber} className="flex flex-col border border-[#DCDCD6] bg-white p-5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-mono font-semibold text-[#5C5C58]">
                  CAPSTONE {String(cap.capstoneNumber).padStart(2, '0')} · PHASE {cap.phaseId}
                </span>
                <span className="border border-[#B6E2CA] bg-[#EFFAF4] px-2 py-0.5 font-mono text-[9.5px] font-semibold text-[#1D6E48]">
                  Open
                </span>
              </div>
              <h2 className="mt-2 text-[17px] font-bold text-[#141414]">{cap.title}</h2>
              <p className="mt-2 text-[12px] leading-relaxed text-[#5C5C58]">{cap.objective}</p>
              {cap.deliverables?.length > 0 && (
                <div className="mt-3 space-y-1 border-t border-[#EEEEEB] pt-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.04em] text-[#8E8E88]">Deliverables</div>
                  {cap.deliverables.map((d) => (
                    <div key={d} className="text-[11.5px] text-[#3F3F3B]">· {d}</div>
                  ))}
                </div>
              )}
              <div className="mt-auto pt-5">
                <button
                  type="button"
                  onClick={() => onOpenProject(modules[0])}
                  className="flex items-center gap-1.5 bg-[#141414] px-3.5 py-2 text-[11.5px] font-semibold text-white hover:bg-[#2E2E2E]"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Launch Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const extraCatalogProjects = catalogItems.filter((c) => c.moduleId >= 5);

  return (
    <div className="mx-auto max-w-[1060px] space-y-6 px-6 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCDCD6] pb-5">
        <div>
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#5C5C58]">
            Applied Engineering Builds · All {catalogItems.length > 0 ? catalogItems.length : 18} Mini Projects Open
          </div>
          <h1 className="mt-1.5 text-[28px] font-bold tracking-[-0.02em] text-[#141414]">Mini Projects</h1>
          <p className="mt-1.5 max-w-2xl text-[13.5px] text-[#5C5C58]">
            Every Mini Project is open for direct access with no assessment-pass requirement. Real project validation,
            documentation, export, and submission rules remain active.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {typeof dbConnected === 'boolean' && (
            <span
              className={`flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10.5px] font-medium ${
                dbConnected
                  ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                  : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              <Database className="h-3 w-3" />
              {dbConnected ? 'Atlas Connected' : 'DB Offline'}
            </span>
          )}

          {authUser ? (
            <>
              <span className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#141414]">
                {authUser.name} · {authUser.role}
              </span>
              {(authUser.role === 'reviewer' || authUser.role === 'admin') && onOpenReviewer && (
                <button
                  type="button"
                  onClick={onOpenReviewer}
                  className="flex items-center gap-1.5 bg-[#141414] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#2E2E2E]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Reviewer Console
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] hover:bg-[#EEEEEB]"
                >
                  <LogOut className="h-3 w-3" />
                  Sign Out
                </button>
              )}
            </>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 bg-[#141414] px-3.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#2E2E2E]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In / Register
              </button>
            )
          )}
        </div>
      </header>

      {/* Modules 01–02 Mini Projects (Rich Guided + Free Build) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {modules.map((mod) => {
          const done = progress.completedProjects.includes(mod.miniProject.projectId);
          const catalogItem = catalogItems.find((c) => c.miniProjectKey === mod.miniProject.projectId);
          const wsStatus = catalogItem?.workspace?.status;
          const wsVersion = catalogItem?.workspace?.version;
          return (
            <div key={mod.miniProject.projectId} className="flex flex-col border border-[#DCDCD6] bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="font-mono text-[10.5px] font-semibold text-[#5C5C58]">
                  CP-M{mod.number}-MP01 · MODULE {mod.number}
                </div>
                {wsStatus ? (
                  <span
                    className={`border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      wsStatus === 'APPROVED'
                        ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                        : wsStatus === 'CHANGES_REQUESTED' || wsStatus === 'REJECTED'
                          ? 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
                          : 'border-[#C7A42E] bg-[#FBF7EB] text-[#855B14]'
                    }`}
                  >
                    {wsStatus} · v{wsVersion || 1}
                  </span>
                ) : done ? (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-[#1D6E48]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Validated
                  </span>
                ) : (
                  <span className="border border-[#C7A42E] bg-[#FBF7EB] px-2 py-0.5 text-[10px] font-semibold text-[#855B14]">
                    Open
                  </span>
                )}
              </div>

              <h2 className="mt-2 text-[20px] font-bold text-[#141414]">{mod.miniProject.title}</h2>
              <p className="mt-1 text-[12.5px] text-[#5C5C58]">{mod.miniProject.subtitle}</p>
              <p className="mt-3 text-[12.5px] leading-relaxed text-[#3F3F3B]">{mod.miniProject.projectBrief}</p>

              <div className="mt-4 space-y-1 border-t border-[#EEEEEB] pt-3">
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#8E8E88]">
                  Key Deliverables
                </div>
                {mod.miniProject.technicalRequirements.slice(0, 3).map((req) => (
                  <div key={req} className="text-[11.5px] text-[#3F3F3B]">
                    · {req}
                  </div>
                ))}
              </div>

              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <button
                  onClick={() => onOpenProject(mod)}
                  className="flex items-center gap-1.5 bg-[#141414] px-4 py-2 text-[12px] font-medium text-white hover:bg-[#2E2E2E]"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  {wsStatus ? 'Open Workspace' : done ? 'Reopen Project' : 'Launch Mini Project'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modules 05–18 Mini Projects from MongoDB Atlas */}
      {extraCatalogProjects.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
            Modules 05–18 Mini Projects ({extraCatalogProjects.length} Open)
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {extraCatalogProjects.map((item) => {
              const wsStatus = item.workspace?.status;
              return (
                <div key={item.miniProjectKey} className="flex flex-col border border-[#DCDCD6] bg-white p-4">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono font-semibold text-[#5C5C58]">{item.projectCode}</span>
                    <span className="border border-[#B6E2CA] bg-[#EFFAF4] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#1D6E48]">
                      {wsStatus || 'Open'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[15.5px] font-bold text-[#141414]">{item.title}</h3>
                  <p className="mt-1 line-clamp-3 text-[12px] text-[#5C5C58]">{item.objective}</p>
                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenCatalogProject?.(item)}
                      className="flex items-center gap-1.5 bg-[#141414] px-3.5 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      {wsStatus ? 'Open Workspace' : 'Launch Project'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
