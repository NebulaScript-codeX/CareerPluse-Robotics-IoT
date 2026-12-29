import { ArrowRight, CheckCircle2, Circle, Play } from 'lucide-react';
import { CAPSTONE_META } from '../../data/capstones';
import { CapstoneProjectState, WorkspaceTab } from '../../types/studio';

interface OverviewTabProps {
  project: CapstoneProjectState;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onRunSim: () => void;
}

export function OverviewTab({ project, onNavigateTab, onRunSim }: OverviewTabProps) {
  const meta = CAPSTONE_META[project.id];
  const passedTests = project.tests.filter((t) => t.status === 'PASS').length;
  const installedComps = project.components.filter((c) => c.installed && c.enabled).length;
  const manualDocs = project.docSections.filter(
    (s) => s.origin === 'manual' && s.content.trim().length > 20
  ).length;

  // Honest 11-step engineering lifecycle derived strictly from real project state
  const lifecycle = [
    {
      step: '01',
      title: 'Understand the Challenge',
      detail: 'Review problem statement, scope, and validation pass condition.',
      done: project.milestones.some((m) => m.stage === 'DESIGN' && m.completed),
      tab: 'overview' as WorkspaceTab,
    },
    {
      step: '02',
      title: 'Plan the Solution',
      detail: 'Inspect required deliverables and target subsystem layout.',
      done: project.milestones.some((m) => m.stage === 'DESIGN' && m.completed),
      tab: 'simulation' as WorkspaceTab,
    },
    {
      step: '03',
      title: 'Design Architecture',
      detail: 'Verify wiring & bus topology between controllers, sensors, and actuators.',
      done: installedComps === project.components.length,
      tab: 'assembly' as WorkspaceTab,
    },
    {
      step: '04',
      title: 'Select Components',
      detail: 'Configure hardware modules and inspect technical specifications.',
      done: project.milestones.some((m) => m.stage === 'CONFIGURE' && m.completed),
      tab: 'assembly' as WorkspaceTab,
    },
    {
      step: '05',
      title: 'Assemble System',
      detail: `${installedComps}/${project.components.length} modules installed and powered.`,
      done: installedComps >= 4 && project.milestones.some((m) => m.stage === 'CONFIGURE' && m.completed),
      tab: 'assembly' as WorkspaceTab,
    },
    {
      step: '06',
      title: 'Write & Configure Code',
      detail: 'Edit firmware in Monaco Editor and push parameters to simulation.',
      done: project.milestones.some((m) => m.stage === 'CODE' && m.completed),
      tab: 'code' as WorkspaceTab,
    },
    {
      step: '07',
      title: 'Run 3D Simulation',
      detail: 'Execute live digital twin scenarios with telemetry recording.',
      done: project.milestones.some((m) => m.stage === 'SIMULATE' && m.completed),
      tab: 'simulation' as WorkspaceTab,
    },
    {
      step: '08',
      title: 'Debug Faults & Errors',
      detail: 'Diagnose obstacles, saturation, jams, or latency anomalies.',
      done: project.milestones.some((m) => m.stage === 'DEBUG' && m.completed),
      tab: 'diagnostics' as WorkspaceTab,
    },
    {
      step: '09',
      title: 'Perform Validation Testing',
      detail: `${passedTests}/${project.tests.length} automated checks verified PASS.`,
      done: project.milestones.some((m) => m.stage === 'TEST' && m.completed),
      tab: 'testing' as WorkspaceTab,
    },
    {
      step: '10',
      title: 'Document Implementation',
      detail: `${project.docSections.length} sections · ${manualDocs} manual notes saved.`,
      done: project.milestones.some((m) => m.stage === 'DOCUMENT' && m.completed),
      tab: 'documentation' as WorkspaceTab,
    },
    {
      step: '11',
      title: 'Submit & Review',
      detail: `Current lifecycle status: ${project.status}.`,
      done: project.status === 'Approved' || project.status === 'Submitted' || project.status === 'Resubmitted',
      tab: 'submission' as WorkspaceTab,
    },
  ];

  const completedSteps = lifecycle.filter((s) => s.done).length;
  const pct = Math.round((completedSteps / lifecycle.length) * 100);

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8 bg-[#F4F4F1]">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Challenge Header */}
        <section className="bg-white border border-[#DCDCD7] rounded p-6 lg:p-7 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5C57]">
              <span className="font-mono font-semibold text-[#111111]">{meta.code}</span>
              <span aria-hidden="true">·</span>
              <span>{meta.category}</span>
              <span aria-hidden="true">·</span>
              <span>{meta.estimatedHours}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#111111]">{project.status}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111111] tracking-tight">
              {meta.title}
            </h1>
            <p className="text-sm text-[#5C5C57] leading-relaxed">{meta.objective}</p>
            <div className="pt-2 border-t border-[#EAEAE6] flex flex-wrap gap-6 text-xs">
              <div>
                <span className="text-[#7A7A74] block">Validation Pass Condition</span>
                <span className="text-[#111111] font-medium">{meta.passCondition}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 shrink-0 min-w-[200px]">
            <button
              type="button"
              onClick={onRunSim}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F2B705] text-[#111111] text-xs font-semibold rounded-sm hover:bg-[#E0A800] cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Launch 3D Simulation
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('assembly')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#DCDCD7] bg-white text-[#111111] text-xs font-medium rounded-sm hover:bg-[#FAFAF8] cursor-pointer"
            >
              Open Assembly Studio
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <div className="pt-2 text-right font-mono text-[11px] text-[#5C5C57] tabular-nums">
              Lifecycle: <strong className="text-[#111111]">{completedSteps}/11 ({pct}%)</strong>
            </div>
          </div>
        </section>

        {/* 11-Stage Engineering Lifecycle Matrix */}
        <section className="bg-white border border-[#DCDCD7] rounded overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DCDCD7] bg-[#FAFAF8] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#111111]">
              Eleven-Stage Engineering Lifecycle
            </h2>
            <span className="text-[11px] text-[#5C5C57]">
              Stages complete strictly from verified project actions
            </span>
          </div>
          <div className="divide-y divide-[#EAEAE6]">
            {lifecycle.map((item) => (
              <div
                key={item.step}
                className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-[#FAFAF8] transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#C6C6BF] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111]">
                      <span className="font-mono text-[#7A7A74] mr-2 tabular-nums">{item.step}</span>
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#5C5C57] mt-0.5">{item.detail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="text-[11px] font-medium text-[#111111] hover:text-[#8A6500] inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Open
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Required Deliverables */}
        <section className="bg-white border border-[#DCDCD7] rounded p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#111111]">
              Required Capstone Deliverables
            </h2>
            <span className="font-mono text-[11px] text-[#7A7A74] tabular-nums">
              {meta.deliverables.length} items
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5 text-xs text-[#5C5C57]">
            {meta.deliverables.map((d, i) => (
              <div key={d} className="flex items-start gap-2">
                <span className="font-mono text-[10px] text-[#7A7A74] mt-0.5 tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="text-[#111111]">{d}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
