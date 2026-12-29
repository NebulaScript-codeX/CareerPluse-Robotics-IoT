import { useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { CourseMapEngine, type ProjectedPoint } from '../scene/CourseMapEngine';
import type { CurriculumPhase, MergedModuleState, PhaseId } from '../types/course';
import { Minimap } from './Minimap';
import { ModuleInfoPopup } from './ModuleInfoPopup';

interface CourseMapViewportProps {
  phases: CurriculumPhase[];
  modules: MergedModuleState[];
  currentModuleId: number;
  selectedModuleId: number | null;
  focusRequestId: number | null;
  onSelectModule: (moduleId: number | null) => void;
  onLaunchMission: (module: MergedModuleState) => void;
}

function PhaseIcon({ icon, active }: { icon: CurriculumPhase['icon']; active: boolean }) {
  const stroke = active ? '#0284c7' : '#334155';
  if (icon === 'arm') {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" fill="none" aria-hidden="true">
        <path d="M8 29h14M11 29v-4h8v4" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 25l-4-9 8-7" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="11" cy="16" r="2.2" fill="#e0f2fe" stroke={stroke} strokeWidth="1.7" />
        <circle cx="19" cy="9" r="2.2" fill="#e0f2fe" stroke={stroke} strokeWidth="1.7" />
        <path d="M21 9l6 3-1 4-5-1" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (icon === 'signal') {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" fill="none" aria-hidden="true">
        <path d="M7 15a16 16 0 0122 0" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
        <path d="M11 19a11 11 0 0114 0" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
        <path d="M15 23a5.5 5.5 0 016 0" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="18" cy="27" r="2" fill={stroke} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" fill="none" aria-hidden="true">
      <rect x="11" y="11" width="14" height="14" rx="2.5" stroke={stroke} strokeWidth="1.9" fill="#f8fafc" />
      <rect x="15" y="15" width="6" height="6" rx="1" fill={active ? '#bae6fd' : '#e2e8f0'} stroke={stroke} strokeWidth="1.4" />
      <path d="M14 7v4M18 7v4M22 7v4M14 25v4M18 25v4M22 25v4M7 14h4M7 18h4M7 22h4M25 14h4M25 18h4M25 22h4" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function CourseMapViewport({
  phases,
  modules,
  currentModuleId,
  selectedModuleId,
  focusRequestId,
  onSelectModule,
  onLaunchMission,
}: CourseMapViewportProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CourseMapEngine | null>(null);
  const onSelectModuleRef = useRef(onSelectModule);
  onSelectModuleRef.current = onSelectModule;

  const [activePhaseId, setActivePhaseId] = useState<PhaseId>(1);
  const [hoveredModuleId, setHoveredModuleId] = useState<number | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 1180, height: 700 });
  const [robotAnchor, setRobotAnchor] = useState<ProjectedPoint>({ x: 0, y: 0, visible: false });
  const [selectedAnchor, setSelectedAnchor] = useState<ProjectedPoint | null>(null);
  const [cameraNormTarget, setCameraNormTarget] = useState({ x: 0.55, z: 0.55 });

  // Mount Three.js engine once inside isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    const wrapper = wrapperRef.current;
    if (!mount || !wrapper) return;

    const updateSize = () => {
      setContainerSize({
        width: wrapper.clientWidth || 1180,
        height: wrapper.clientHeight || 700,
      });
    };
    updateSize();

    const engine = new CourseMapEngine(mount, {
      onSelectModule: (moduleId) => {
        onSelectModuleRef.current(moduleId);
      },
      onHoverModule: (moduleId) => {
        setHoveredModuleId(moduleId);
      },
      onProjectionsUpdate: (payload) => {
        setRobotAnchor(payload.robot);
        setSelectedAnchor(payload.selected);
        setCameraNormTarget(payload.cameraNormTarget);
      },
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });

    engineRef.current = engine;

    const ro = new ResizeObserver(updateSize);
    ro.observe(wrapper);

    return () => {
      ro.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync live curriculum/student progress states into 3D scene without remounting
  useEffect(() => {
    engineRef.current?.syncModules(modules, currentModuleId);
    const currentMod = modules.find((m) => m.id === currentModuleId);
    if (currentMod) {
      setActivePhaseId(currentMod.phaseId);
    }
  }, [modules, currentModuleId]);

  // Sync selected module focus
  useEffect(() => {
    engineRef.current?.setSelectedModule(selectedModuleId, selectedModuleId !== null);
    if (selectedModuleId !== null) {
      const mod = modules.find((m) => m.id === selectedModuleId);
      if (mod) setActivePhaseId(mod.phaseId);
    }
  }, [selectedModuleId, modules]);

  // External locate request (from Modules page)
  useEffect(() => {
    if (focusRequestId !== null) {
      engineRef.current?.focusModule(focusRequestId);
    }
  }, [focusRequestId]);

  const selectedModule = selectedModuleId
    ? modules.find((m) => m.id === selectedModuleId) ?? null
    : null;
  const hoveredModule =
    hoveredModuleId && hoveredModuleId !== selectedModuleId
      ? modules.find((m) => m.id === hoveredModuleId) ?? null
      : null;
  const currentModule = modules.find((m) => m.id === currentModuleId) ?? modules[0];

  const handlePhaseClick = (phaseId: PhaseId) => {
    setActivePhaseId(phaseId);
    onSelectModule(null);
    engineRef.current?.focusPhase(phaseId);
  };

  const handleReset = () => {
    onSelectModule(null);
    engineRef.current?.resetView();
  };

  const handleFit = () => {
    onSelectModule(null);
    engineRef.current?.fitView();
  };

  return (
    <div ref={wrapperRef} className="cp-blueprint-bg relative flex-1 w-full h-full overflow-hidden">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Interactive 3D Robotics & IoT Course Map"
      />

      {/* WebGL Context Lost fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-white/95 p-6 text-center">
          <div className="max-w-md space-y-2">
            <h3 className="text-base font-bold text-slate-900">3D Graphics Context Paused</h3>
            <p className="text-sm text-slate-600">
              WebGL rendering was interrupted by the browser. Click below to restore the Course Map.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Restore Map
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking HUD overlay wrapper */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {/* Top-left connected Phase 01 / 02 / 03 stepper cards */}
        <div className="pointer-events-auto absolute top-3.5 left-4 right-4 sm:right-auto flex flex-wrap items-center gap-0">
          {phases.map((phase, idx) => {
            const active = activePhaseId === phase.id;
            return (
              <div key={phase.id} className="flex items-center">
                {idx > 0 && (
                  <div className="hidden sm:block h-[1.5px] w-3.5 bg-slate-300" aria-hidden="true" />
                )}
                <button
                  type="button"
                  onClick={() => handlePhaseClick(phase.id)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'border-sky-500 bg-white shadow-[0_6px_20px_-6px_rgba(14,165,233,0.3)]'
                      : 'border-slate-200/90 bg-white/92 hover:border-slate-300 hover:bg-white shadow-sm'
                  }`}
                >
                  <PhaseIcon icon={phase.icon} active={active} />
                  <div className="min-w-0 leading-tight">
                    <div className="text-[11px] font-bold text-slate-900 whitespace-nowrap">
                      {phase.code}
                    </div>
                    <div className="text-[11px] font-medium text-slate-600 whitespace-nowrap max-w-[148px] truncate">
                      {phase.shortTitle}
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Floating "You're Here" callout anchored above the humanoid robot */}
        {robotAnchor.visible &&
          robotAnchor.x > 40 &&
          robotAnchor.x < containerSize.width - 40 &&
          robotAnchor.y > 76 &&
          robotAnchor.y < containerSize.height - 96 &&
          !selectedModule && (
            <button
              type="button"
              onClick={() => onSelectModule(currentModuleId)}
              className="pointer-events-auto absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl bg-gradient-to-br from-[#0284c7] to-[#1d4ed8] px-3 py-1.5 text-center text-white shadow-[0_10px_24px_-6px_rgba(2,132,199,0.55)] transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              style={{
                left: `${Math.round(robotAnchor.x)}px`,
                top: `${Math.round(robotAnchor.y - 6)}px`,
              }}
            >
              <div className="text-[10.5px] font-medium text-sky-100 leading-tight">
                You're Here
              </div>
              <div className="text-[12.5px] font-bold leading-tight tabular-nums whitespace-nowrap">
                Module {currentModule?.code ?? '01'}
              </div>
            </button>
          )}

        {/* Quiet hover tooltip when hovering another checkpoint */}
        {hoveredModule && (
          <div className="pointer-events-none absolute top-[72px] left-4 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-md">
            <span className="font-bold text-slate-900 tabular-nums">
              Module {hoveredModule.code}
            </span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="font-medium text-slate-700">{hoveredModule.title}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="font-semibold text-sky-700 tabular-nums">
              {hoveredModule.completionPercent}%
            </span>
          </div>
        )}

        {/* Floating Module Information Popup */}
        {selectedModule && (
          <ModuleInfoPopup
            module={selectedModule}
            anchorX={selectedAnchor?.visible ? selectedAnchor.x : undefined}
            anchorY={selectedAnchor?.visible ? selectedAnchor.y : undefined}
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
            onClose={() => onSelectModule(null)}
            onLaunchMission={onLaunchMission}
          />
        )}

        {/* Bottom-left crisp white Map Controls */}
        <div className="pointer-events-auto absolute bottom-4 left-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/96 px-3.5 py-2 text-[12.5px] font-semibold text-slate-800 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.14)] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-700" />
            <span>Reset View</span>
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.zoomBy(0.82)}
            aria-label="Zoom in"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/96 px-3.5 py-2 text-[12.5px] font-semibold text-slate-800 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.14)] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
          >
            <ZoomIn className="h-3.5 w-3.5 text-slate-700" />
            <span>Zoom +</span>
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.zoomBy(1.22)}
            aria-label="Zoom out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/96 px-3.5 py-2 text-[12.5px] font-semibold text-slate-800 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.14)] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
          >
            <ZoomOut className="h-3.5 w-3.5 text-slate-700" />
            <span>Zoom −</span>
          </button>

          <button
            type="button"
            onClick={handleFit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/96 px-3.5 py-2 text-[12.5px] font-semibold text-slate-800 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.14)] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 whitespace-nowrap"
          >
            <Maximize2 className="h-3.5 w-3.5 text-slate-700" />
            <span>Fit View</span>
          </button>
        </div>

        {/* Bottom-right compact Minimap */}
        <div className="hidden sm:block absolute bottom-4 right-4">
          <Minimap
            modules={modules}
            selectedModuleId={selectedModuleId}
            cameraNormTarget={cameraNormTarget}
            onSelectModule={(moduleId) => onSelectModule(moduleId)}
          />
        </div>
      </div>
    </div>
  );
}
