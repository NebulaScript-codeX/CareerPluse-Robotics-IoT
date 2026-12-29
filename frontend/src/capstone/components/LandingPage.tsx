import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  CheckSquare,
  ChevronRight,
  Code2,
  Compass,
  Droplets,
  Factory,
  FileText,
  Gauge,
  Layers,
  Maximize2,
  RotateCcw,
  Warehouse,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { HeroScenePreview } from './ThreeCanvas/HeroScenePreview';
import { SimHandle, WarehouseSim } from './ThreeCanvas/WarehouseSim';
import { AgricultureSim } from './ThreeCanvas/AgricultureSim';
import { SmartFactorySim } from './ThreeCanvas/SmartFactorySim';
import { CAPSTONE_META, createInitialStudioState } from '../data/capstones';
import {
  AgricultureTelemetrySnapshot,
  CapstoneId,
  FactoryTelemetrySnapshot,
  WarehouseTelemetrySnapshot,
} from '../types/studio';
import {
  AmbientSignalBackdrop,
  Reveal,
  STUDIO_EASE,
  STUDIO_SPRING,
  ViewportMount,
} from './MotionPrimitives';

interface LandingPageProps {
  onEnterStudio: () => void;
  onSelectCapstone: (id: CapstoneId) => void;
  onOpenAuth: () => void;
  isAuthenticated: boolean;
}

const NOOP_LOG = () => {};

const LIFECYCLE_STAGES = [
  {
    index: '01',
    title: 'Challenge Analysis',
    summary: 'Inspect the operational brief, environmental constraints, and measurable pass conditions.',
    output: 'Problem framing & requirements checklist',
  },
  {
    index: '02',
    title: 'Solution Planning',
    summary: 'Define subsystem boundaries, sensor placement strategy, and target performance budgets.',
    output: 'Architecture target & trade-off matrix',
  },
  {
    index: '03',
    title: 'Architecture Design',
    summary: 'Map power rails, microcontroller I/O, and wireless telemetry topology across the assembly.',
    output: 'Interactive power & control schematic',
  },
  {
    index: '04',
    title: 'Component Selection',
    summary: 'Browse hardware modules, toggle power states, and tune physical parameters in real time.',
    output: 'Validated bill of materials',
  },
  {
    index: '05',
    title: 'System Assembly',
    summary: 'Verify wiring links, inspect exploded 3D sub-assemblies, and measure clearance tolerances.',
    output: 'Zero-fault bus audit',
  },
  {
    index: '06',
    title: 'Firmware & Code',
    summary: 'Author control thresholds in C++, Arduino, Python, or MicroPython with live parameter previews.',
    output: 'Versioned controller snapshot',
  },
  {
    index: '07',
    title: 'Live Simulation',
    summary: 'Run the interactive 3D digital twin and observe navigation, irrigation, or manufacturing loops.',
    output: 'Recorded telemetry run',
  },
  {
    index: '08',
    title: 'Fault Debugging',
    summary: 'Inspect actuator wear, battery health curves, wireless latency, and runtime diagnostic alerts.',
    output: 'Root-cause fault trace',
  },
  {
    index: '09',
    title: 'Validation Testing',
    summary: 'Execute automated pass/fail verification checks grounded directly in simulation state.',
    output: 'Verified check suite report',
  },
  {
    index: '10',
    title: 'Technical Report',
    summary: 'Capture 3D evidence screenshots and compile the structured 22-section engineering document.',
    output: 'Exportable PDF & ZIP archive',
  },
  {
    index: '11',
    title: 'Submission & Review',
    summary: 'Submit revisions through the structured 8-criterion rubric and iterate on reviewer feedback.',
    output: 'Reviewed capstone revision',
  },
];

function ChapterBlueprintFallback({ id }: { id: CapstoneId }) {
  const accent = id === 'agriculture' ? '#15803D' : '#F2B705';
  return (
    <div className="w-full h-full flex items-center justify-center bg-white/70 studio-grid-bg">
      <div className="flex flex-col items-center gap-3 text-center px-6">
        <svg viewBox="0 0 240 120" className="w-48 h-24" aria-hidden="true">
          <polygon points="120,16 212,60 120,104 28,60" fill="#FFFFFF" stroke="#D0CEC5" strokeWidth="1.2" />
          <path
            d="M 60 60 L 106 38 L 154 62 L 182 48"
            fill="none"
            stroke={accent}
            strokeWidth="2.5"
            className="animate-signal-flow"
          />
          <circle cx="60" cy="60" r="4" fill="#141413" />
          <circle cx="182" cy="48" r="4" fill={accent} />
        </svg>
        <span className="text-xs font-medium text-[#76766E]">Loading interactive 3D environment</span>
      </div>
    </div>
  );
}

export function LandingPage({
  onEnterStudio,
  onSelectCapstone,
  onOpenAuth,
  isAuthenticated,
}: LandingPageProps) {
  const defaults = useMemo(() => createInitialStudioState(), []);
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  // Per-chapter interactive preview states
  const warehouseRef = useRef<SimHandle | null>(null);
  const agricultureRef = useRef<SimHandle | null>(null);
  const factoryRef = useRef<SimHandle | null>(null);

  const [explodedMap, setExplodedMap] = useState<Record<CapstoneId, boolean>>({
    warehouse: false,
    agriculture: false,
    factory: false,
  });

  const [whSnap, setWhSnap] = useState<WarehouseTelemetrySnapshot | null>(null);
  const [agSnap, setAgSnap] = useState<AgricultureTelemetrySnapshot | null>(null);
  const [facSnap, setFacSnap] = useState<FactoryTelemetrySnapshot | null>(null);

  const toggleChapterExplode = (id: CapstoneId, ref: React.RefObject<SimHandle | null>) => {
    setExplodedMap((prev) => {
      const next = !prev[id];
      ref.current?.setExplodedView?.(next ? 0.85 : 0);
      return { ...prev, [id]: next };
    });
  };

  const activeStage = LIFECYCLE_STAGES[activeStageIdx];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#141413] flex flex-col overflow-x-clip">
      {/* Three-Zone Luminous White Top Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 border-b border-[#E5E3DC]">
        <div className="max-w-[1400px] h-full mx-auto px-6 flex items-center justify-between gap-8">
          <a href="#top" className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <BrandLogo compact showText />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52524C]">
            <a href="#capstones" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              Capstones
            </a>
            <a href="#capabilities" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#lifecycle" className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0">
              Engineering Flow
            </a>
            <button
              type="button"
              onClick={onOpenAuth}
              className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Project Hub' : 'Sign In'}
            </button>
          </nav>

          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={STUDIO_SPRING}
            onClick={onEnterStudio}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2A27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enter Studio
            <ArrowRight className="w-3.5 h-3.5 text-[#F2B705]" />
          </motion.button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* HERO — Bright Luminous Interactive 3D Showcase */}
        <section className="relative bg-[#FAF9F6] border-b border-[#E5E3DC] overflow-hidden">
          <AmbientSignalBackdrop variant="hero" />
          <div className="max-w-[1400px] mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center relative z-10">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 space-y-6">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: STUDIO_EASE }}
                className="text-xs font-medium text-[#76766E]"
              >
                CareerPluse Engineering Studio · Build. Simulate. Validate. Engineer.
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: STUDIO_EASE }}
                className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.04] text-[#141413]"
                style={{ textWrap: 'balance' }}
              >
                Design, simulate, and validate robotics in living 3D.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: STUDIO_EASE }}
                className="text-base text-[#52524C] leading-relaxed max-w-lg"
              >
                Step inside three full-scale virtual engineering environments. Assemble sensors, wire control buses, write embedded firmware, inspect real-time telemetry, and compile structured engineering reports right in the browser.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24, ease: STUDIO_EASE }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={STUDIO_SPRING}
                  onClick={onEnterStudio}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F2B705] text-[#141413] text-sm font-semibold hover:bg-[#E0A800] transition-colors cursor-pointer shadow-[0_8px_24px_-10px_rgba(242,183,5,0.6)]"
                >
                  Open Engineering Hub
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
                <motion.a
                  href="#capstones"
                  whileHover={{ y: -1 }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#E5E3DC] text-[#141413] text-sm font-medium hover:border-[#141413] transition-colors"
                >
                  Explore 3D Capstones
                </motion.a>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.34 }}
                className="flex flex-wrap items-center gap-8 pt-6 border-t border-[#E5E3DC] text-xs"
              >
                <div>
                  <span className="font-mono text-2xl font-semibold text-[#141413] tabular-nums block">03</span>
                  <span className="text-[#76766E]">Interactive 3D Twins</span>
                </div>
                <div>
                  <span className="font-mono text-2xl font-semibold text-[#141413] tabular-nums block">11</span>
                  <span className="text-[#76766E]">Engineering Stages</span>
                </div>
                <div>
                  <span className="font-mono text-2xl font-semibold text-[#141413] tabular-nums block">22</span>
                  <span className="text-[#76766E]">Report Sections</span>
                </div>
              </motion.div>
            </div>

            {/* Right Interactive 3D Hero Stage with Floating Technical Callouts */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.12, ease: STUDIO_EASE }}
              className="lg:col-span-7 relative h-[380px] sm:h-[460px] lg:h-[520px] flex items-center justify-center"
            >
              <div className="relative w-full h-full rounded-2xl overflow-hidden bg-[#FAF9F6] border border-[#E5E3DC]/80 shadow-[0_24px_60px_-28px_rgba(20,20,19,0.14)]">
                <HeroScenePreview />

                {/* Floating technical callout — top left */}
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.55, duration: 0.5, ease: STUDIO_EASE }}
                  className="pointer-events-none hidden sm:flex absolute top-5 left-5 flex-col px-3.5 py-2 rounded-xl bg-white/95 border border-[#E5E3DC] shadow-[0_8px_20px_-10px_rgba(20,20,19,0.1)] animate-float-slow"
                >
                  <span className="text-[10px] font-mono text-[#76766E]">Articulation</span>
                  <span className="text-xs font-semibold text-[#141413]">6-DOF Kinematic Cell</span>
                </motion.div>

                {/* Floating technical callout — top right */}
                <motion.div
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7, duration: 0.5, ease: STUDIO_EASE }}
                  className="pointer-events-none hidden sm:flex absolute top-16 right-5 flex-col px-3.5 py-2 rounded-xl bg-white/95 border border-[#E5E3DC] shadow-[0_8px_20px_-10px_rgba(20,20,19,0.1)] animate-float-slower"
                >
                  <span className="text-[10px] font-mono text-[#76766E]">Navigation</span>
                  <span className="text-xs font-semibold text-[#141413]">Autonomous LiDAR AMR</span>
                </motion.div>

                {/* Discreet interactive hint bottom bar */}
                <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] font-medium text-[#52524C]">
                  <span className="px-3 py-1 rounded-full bg-white/95 border border-[#E5E3DC]">
                    Drag to orbit live 3D assembly
                  </span>
                  <span className="hidden sm:inline px-3 py-1 rounded-full bg-white/95 border border-[#E5E3DC] font-mono tabular-nums text-[#141413]">
                    WebGL PBR · Real-time
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* CAPSTONE DISCOVERY — Three Distinct Visual Storytelling Chapters */}
        <section id="capstones" className="relative">
          {/* Chapter Intro */}
          <div className="max-w-[1400px] mx-auto px-6 pt-20 pb-12">
            <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#9A7200]">Capstone Project Discovery</p>
                <h2
                  className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-[#141413]"
                  style={{ textWrap: 'balance' }}
                >
                  Three living engineering worlds, ready to explore.
                </h2>
              </div>
              <p className="text-sm text-[#52524C] max-w-md leading-relaxed">
                Interact directly with each simulated environment below—orbit cameras, explode sub-assemblies, and inspect live sensor state before launching the full workspace.
              </p>
            </Reveal>
          </div>

          {/* CHAPTER 01: AUTONOMOUS WAREHOUSE ROBOT */}
          <div className="relative border-t border-[#E5E3DC] bg-gradient-to-b from-[#F5F6F8] to-[#FAF9F6] overflow-hidden">
            <AmbientSignalBackdrop variant="warehouse" />
            <div className="max-w-[1400px] mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
              <Reveal className="lg:col-span-7">
                <div className="studio-surface rounded-2xl overflow-hidden flex flex-col">
                  <div className="h-11 px-4 bg-white border-b border-[#E5E3DC] flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-[#141413] truncate">
                      <Warehouse className="w-3.5 h-3.5 text-[#9A7200] shrink-0" />
                      01 · Warehouse AMR Digital Twin
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {(['iso', 'top', 'side', 'follow'] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => warehouseRef.current?.setCameraPreset(preset)}
                          className="px-2 py-1 text-[11px] font-medium text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md capitalize cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {preset === 'follow' ? 'Focus' : preset}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => toggleChapterExplode('warehouse', warehouseRef)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                          explodedMap.warehouse
                            ? 'bg-[#F2B705] text-[#141413]'
                            : 'text-[#52524C] hover:bg-[#F4F3EF]'
                        }`}
                      >
                        {explodedMap.warehouse ? 'Assemble' : 'Explode'}
                      </button>
                      <button
                        type="button"
                        onClick={() => warehouseRef.current?.reset()}
                        className="p-1 text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md cursor-pointer"
                        title="Reset preview"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="relative h-[380px] lg:h-[440px] w-full bg-[#ECEEF2]">
                    <ViewportMount
                      className="w-full h-full"
                      fallback={<ChapterBlueprintFallback id="warehouse" />}
                    >
                      <WarehouseSim
                        ref={warehouseRef}
                        config={defaults.projects.warehouse.warehouseConfig}
                        simStatus="running"
                        onTelemetry={setWhSnap}
                        onLog={NOOP_LOG}
                        previewMode
                      />
                    </ViewportMount>
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <div className="px-3 py-1.5 rounded-lg bg-white/95 border border-[#E5E3DC] font-mono text-[11px] text-[#141413] flex items-center gap-4 tabular-nums shadow-sm">
                        <span>{whSnap?.missionState || 'Navigating'}</span>
                        <span>{whSnap ? `${whSnap.speed} m/s` : '—'}</span>
                        <span>LiDAR {whSnap ? `${whSnap.frontDistance} m` : '—'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectCapstone('warehouse')}
                        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-[11px] font-semibold hover:bg-[#2A2A27] cursor-pointer whitespace-nowrap shadow-sm"
                      >
                        <Maximize2 className="w-3 h-3 text-[#F2B705]" />
                        Full Studio
                      </button>
                    </div>
                  </div>
                </div>
              </Reveal>

              <Reveal delay={0.12} className="lg:col-span-5 space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#76766E]">
                    <span className="font-mono font-semibold text-[#141413]">01</span>
                    <span>·</span>
                    <span>{CAPSTONE_META.warehouse.code}</span>
                    <span>·</span>
                    <span>{CAPSTONE_META.warehouse.estimatedHours}</span>
                  </div>
                  <h3 className="font-display text-3xl font-bold tracking-tight text-[#141413]">
                    {CAPSTONE_META.warehouse.title}
                  </h3>
                  <p className="text-sm text-[#52524C] leading-relaxed">
                    {CAPSTONE_META.warehouse.objective}
                  </p>
                </div>

                <div className="grid grid-cols-3 border-y border-[#E5E3DC] py-4 gap-4">
                  <div>
                    <p className="text-[11px] text-[#76766E]">Control Loop</p>
                    <p className="font-mono text-base font-semibold text-[#141413] tabular-nums">50 Hz</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#76766E]">Payload Deck</p>
                    <p className="font-mono text-base font-semibold text-[#141413] tabular-nums">120 kg</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#76766E]">Target Bays</p>
                    <p className="font-mono text-base font-semibold text-[#141413] tabular-nums">4 Stations</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[#52524C]">
                  <p className="font-semibold text-[#141413]">Key Technologies</p>
                  <div className="grid grid-cols-2 gap-y-1.5 gap-x-4">
                    <span>Differential-Drive AMR</span>
                    <span>360° Planar LiDAR</span>
                    <span>A* Path Planner</span>
                    <span>C++ &amp; Python Control</span>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSelectCapstone('warehouse')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold hover:bg-[#2A2A27] transition-colors cursor-pointer"
                >
                  Launch Warehouse Workspace
                  <ArrowUpRight className="w-4 h-4 text-[#F2B705]" />
                </motion.button>
              </Reveal>
            </div>
          </div>

          {/* CHAPTER 02: INTELLIGENT IOT AGRICULTURE */}
          <div className="relative border-t border-[#E5E3DC] bg-gradient-to-b from-[#F2F6F1] to-[#FAF9F6] overflow-hidden">
            <AmbientSignalBackdrop variant="agriculture" />
            <div className="max-w-[1400px] mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center relative z-10">
              <Reveal delay={0.08} className="lg:col-span-5 space-y-6 order-2 lg:order-1">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#76766E]">
                    <span className="font-mono font-semibold text-[#141413]">02</span>
                    <span>·</span>
                    <span>{CAPSTONE_META.agriculture.code}</span>
                    <span>·</span>
                    <span>{CAPSTONE_META.agriculture.estimatedHours}</span>
                  </div>
                  <h3 className="font-display text-3xl font-bold tracking-tight text-[#141413]">
                    {CAPSTONE_META.agriculture.title}
                  </h3>
                  <p className="text-sm text-[#52524C] leading-relaxed">
                    {CAPSTONE_META.agriculture.objective}
                  </p>
                </div>

                {/* Live Moisture Wave SVG Story Graphic */}
                <div className="p-4 rounded-xl bg-white border border-[#E5E3DC] space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className="text-[#141413] inline-flex items-center gap-1.5">
                      <Droplets className="w-3.5 h-3.5 text-[#15803D]" />
                      Hysteresis Irrigation Loop
                    </span>
                    <span className="font-mono text-[#15803D] tabular-nums">
                      {agSnap?.pumpActive ? `${agSnap.totalFlowLpm} L/min` : 'Monitoring'}
                    </span>
                  </div>
                  <svg viewBox="0 0 320 44" className="w-full h-11" aria-hidden="true">
                    <line x1="0" y1="12" x2="320" y2="12" stroke="#E5E3DC" strokeDasharray="3 3" />
                    <line x1="0" y1="34" x2="320" y2="34" stroke="#E5E3DC" strokeDasharray="3 3" />
                    <path
                      d="M 0 28 C 36 10, 72 36, 110 22 S 186 10, 226 28 S 288 18, 320 14"
                      fill="none"
                      stroke="#15803D"
                      strokeWidth="2"
                      className="animate-signal-flow"
                    />
                  </svg>
                </div>

                <div className="grid grid-cols-3 border-y border-[#E5E3DC] py-4 gap-4">
                  <div>
                    <p className="text-[11px] text-[#76766E]">Crop Zones</p>
                    <p className="font-mono text-base font-semibold text-[#141413] tabular-nums">4 Beds</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#76766E]">Pump Head</p>
                    <p className="font-mono text-base font-semibold text-[#141413] tabular-nums">2.8 bar</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#76766E]">Control Mode</p>
                    <p className="font-mono text-base font-semibold text-[#141413]">Hysteresis</p>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSelectCapstone('agriculture')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold hover:bg-[#2A2A27] transition-colors cursor-pointer"
                >
                  Launch Agriculture Workspace
                  <ArrowUpRight className="w-4 h-4 text-[#F2B705]" />
                </motion.button>
              </Reveal>

              <Reveal className="lg:col-span-7 order-1 lg:order-2">
                <div className="studio-surface rounded-2xl overflow-hidden flex flex-col">
                  <div className="h-11 px-4 bg-white border-b border-[#E5E3DC] flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-[#141413] truncate">
                      <Droplets className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                      02 · Precision Farm &amp; Irrigation Twin
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {(['iso', 'top', 'side', 'follow'] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => agricultureRef.current?.setCameraPreset(preset)}
                          className="px-2 py-1 text-[11px] font-medium text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md capitalize cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {preset === 'follow' ? 'Focus' : preset}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => toggleChapterExplode('agriculture', agricultureRef)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                          explodedMap.agriculture
                            ? 'bg-[#F2B705] text-[#141413]'
                            : 'text-[#52524C] hover:bg-[#F4F3EF]'
                        }`}
                      >
                        {explodedMap.agriculture ? 'Assemble' : 'Explode'}
                      </button>
                      <button
                        type="button"
                        onClick={() => agricultureRef.current?.reset()}
                        className="p-1 text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md cursor-pointer"
                        title="Reset preview"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="relative h-[380px] lg:h-[440px] w-full bg-[#EDF3EB]">
                    <ViewportMount
                      className="w-full h-full"
                      fallback={<ChapterBlueprintFallback id="agriculture" />}
                    >
                      <AgricultureSim
                        ref={agricultureRef}
                        config={defaults.projects.agriculture.agricultureConfig}
                        simStatus="running"
                        onTelemetry={setAgSnap}
                        onLog={NOOP_LOG}
                      />
                    </ViewportMount>
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <div className="px-3 py-1.5 rounded-lg bg-white/95 border border-[#E5E3DC] font-mono text-[11px] text-[#141413] flex items-center gap-4 tabular-nums shadow-sm">
                        <span>Pump {agSnap?.pumpActive ? 'Active' : 'Standby'}</span>
                        <span>Flow {agSnap ? `${agSnap.totalFlowLpm} L/min` : '—'}</span>
                        <span>Alerts {agSnap?.activeAlerts.length ?? 0}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectCapstone('agriculture')}
                        className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141413] text-white text-[11px] font-semibold hover:bg-[#2A2A27] cursor-pointer whitespace-nowrap shadow-sm"
                      >
                        <Maximize2 className="w-3 h-3 text-[#F2B705]" />
                        Full Studio
                      </button>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>

          {/* CHAPTER 03: AUTONOMOUS SMART FACTORY */}
          <div className="relative border-t border-[#E5E3DC] bg-gradient-to-b from-[#FAF7EE] to-[#FAF9F6] overflow-hidden">
            <AmbientSignalBackdrop variant="factory" />
            <div className="max-w-[1400px] mx-auto px-6 py-16 lg:py-24 space-y-8 relative z-10">
              <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs text-[#76766E]">
                    <span className="font-mono font-semibold text-[#141413]">03</span>
                    <span>·</span>
                    <span>{CAPSTONE_META.factory.code}</span>
                    <span>·</span>
                    <span>{CAPSTONE_META.factory.estimatedHours}</span>
                  </div>
                  <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#141413]">
                    {CAPSTONE_META.factory.title}
                  </h3>
                  <p className="text-sm text-[#52524C] leading-relaxed">
                    {CAPSTONE_META.factory.objective}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSelectCapstone('factory')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F2B705] text-[#141413] text-sm font-semibold hover:bg-[#E0A800] transition-colors cursor-pointer shrink-0 shadow-[0_8px_22px_-10px_rgba(242,183,5,0.65)]"
                >
                  Launch Factory Workspace
                  <ArrowUpRight className="w-4 h-4" />
                </motion.button>
              </Reveal>

              <Reveal delay={0.1}>
                <div className="studio-surface rounded-2xl overflow-hidden flex flex-col">
                  <div className="h-11 px-4 bg-white border-b border-[#E5E3DC] flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-[#141413] truncate">
                      <Factory className="w-3.5 h-3.5 text-[#9A7200] shrink-0" />
                      03 · 6-Axis Industrial Cell &amp; Optical QC Twin
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {(['iso', 'top', 'side', 'follow'] as const).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => factoryRef.current?.setCameraPreset(preset)}
                          className="px-2 py-1 text-[11px] font-medium text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md capitalize cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {preset === 'follow' ? 'Focus' : preset}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => toggleChapterExplode('factory', factoryRef)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer whitespace-nowrap transition-colors ${
                          explodedMap.factory
                            ? 'bg-[#F2B705] text-[#141413]'
                            : 'text-[#52524C] hover:bg-[#F4F3EF]'
                        }`}
                      >
                        {explodedMap.factory ? 'Assemble' : 'Explode'}
                      </button>
                      <button
                        type="button"
                        onClick={() => factoryRef.current?.reset()}
                        className="p-1 text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md cursor-pointer"
                        title="Reset preview"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="relative h-[400px] lg:h-[480px] w-full bg-[#F2EFE7]">
                    <ViewportMount
                      className="w-full h-full"
                      fallback={<ChapterBlueprintFallback id="factory" />}
                    >
                      <SmartFactorySim
                        ref={factoryRef}
                        config={defaults.projects.factory.factoryConfig}
                        simStatus="running"
                        onTelemetry={setFacSnap}
                        onLog={NOOP_LOG}
                      />
                    </ViewportMount>
                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="px-3.5 py-2 rounded-lg bg-white/95 border border-[#E5E3DC] font-mono text-[11px] text-[#141413] flex items-center gap-5 tabular-nums shadow-sm">
                        <span>Arm: {facSnap?.robotState || 'Assembling'}</span>
                        <span>Produced: {facSnap?.producedCount ?? 0} units</span>
                        <span>Twin Sync: {facSnap ? `${facSnap.twinSyncPct.toFixed(1)}%` : '—'}</span>
                        <span className="hidden sm:inline">Reach: 1,450 mm</span>
                      </div>
                      <span className="hidden md:inline px-3 py-1.5 rounded-lg bg-white/95 border border-[#E5E3DC] text-[11px] font-medium text-[#52524C]">
                        Deterministic Optical QC · 0.04 mm Repeatability
                      </span>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* INTERACTIVE 11-STAGE ENGINEERING LIFECYCLE */}
        <section id="lifecycle" className="border-t border-[#E5E3DC] bg-white py-20">
          <div className="max-w-[1400px] mx-auto px-6 space-y-10">
            <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-medium text-[#9A7200]">Engineering Workflow</p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#141413]">
                  Eleven stages from concept to validated twin.
                </h2>
              </div>
              <p className="text-sm text-[#52524C] max-w-sm">
                Select any stage to inspect what you build, configure, and prove before advancing.
              </p>
            </Reveal>

            <div className="space-y-6">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
                {LIFECYCLE_STAGES.map((stage, i) => {
                  const active = activeStageIdx === i;
                  return (
                    <button
                      key={stage.index}
                      type="button"
                      onClick={() => setActiveStageIdx(i)}
                      className={`relative px-3.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active ? 'text-[#141413]' : 'text-[#52524C] hover:text-[#141413] hover:bg-[#FAF9F6]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="lifecycleActivePill"
                          transition={STUDIO_SPRING}
                          className="absolute inset-0 rounded-xl bg-[#FFF8E1] border border-[#F2B705]/60"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-2 text-xs font-medium">
                        <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-[#9A7200] font-semibold' : 'text-[#76766E]'}`}>
                          {stage.index}
                        </span>
                        {stage.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStage.index}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: STUDIO_EASE }}
                  className="p-7 rounded-2xl bg-[#FAF9F6] border border-[#E5E3DC] grid md:grid-cols-12 gap-6 items-center"
                >
                  <div className="md:col-span-8 space-y-2">
                    <p className="font-mono text-xs text-[#9A7200] font-semibold">
                      Stage {activeStage.index} of 11
                    </p>
                    <h3 className="font-display text-2xl font-bold text-[#141413]">
                      {activeStage.title}
                    </h3>
                    <p className="text-sm text-[#52524C] leading-relaxed max-w-2xl">
                      {activeStage.summary}
                    </p>
                  </div>
                  <div className="md:col-span-4 md:border-l md:border-[#E5E3DC] md:pl-6 flex flex-col gap-4">
                    <div>
                      <p className="text-[11px] text-[#76766E]">Verified Outcome</p>
                      <p className="text-sm font-semibold text-[#141413] mt-0.5">
                        {activeStage.output}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveStageIdx((i) => (i + 1) % LIFECYCLE_STAGES.length)
                      }
                      className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#9A7200] transition-colors cursor-pointer"
                    >
                      Next stage
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* ASYMMETRIC WORKSTATION CAPABILITIES */}
        <section id="capabilities" className="border-t border-[#E5E3DC] bg-[#FAF9F6] py-20">
          <div className="max-w-[1400px] mx-auto px-6 space-y-12">
            <Reveal className="max-w-2xl space-y-2">
              <p className="text-xs font-medium text-[#9A7200]">Integrated Workstation</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#141413]">
                Crafted like real engineering software, designed for clarity.
              </h2>
            </Reveal>

            <div className="grid md:grid-cols-12 gap-5">
              {/* Large Feature 1 */}
              <Reveal className="md:col-span-7 studio-surface studio-surface-hover rounded-2xl p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <Box className="w-5 h-5 text-[#9A7200]" />
                  <h3 className="font-display text-xl font-bold text-[#141413]">
                    Full-Canvas 3D Simulation Viewport
                  </h3>
                  <p className="text-sm text-[#52524C] leading-relaxed max-w-xl">
                    Orbit, pan, zoom, focus selected assemblies, toggle wireframe, grid, and axes, take real-meter caliper measurements, nudge robot poses, and smoothly explode hardware sub-assemblies.
                  </p>
                </div>
                <div className="flex flex-wrap gap-6 pt-4 border-t border-[#E5E3DC] text-xs font-medium text-[#52524C]">
                  <span className="inline-flex items-center gap-1.5"><Compass className="w-3.5 h-3.5 text-[#141413]" /> Camera Presets</span>
                  <span>Exploded Views</span>
                  <span>2-Point Caliper</span>
                  <span>Live Selection</span>
                </div>
              </Reveal>

              {/* Feature 2 */}
              <Reveal delay={0.08} className="md:col-span-5 studio-surface studio-surface-hover rounded-2xl p-8 flex flex-col justify-between gap-6 bg-gradient-to-br from-white to-[#FFFDF4]">
                <div className="space-y-3">
                  <Layers className="w-5 h-5 text-[#9A7200]" />
                  <h3 className="font-display text-xl font-bold text-[#141413]">
                    Design &amp; Assembly Studio
                  </h3>
                  <p className="text-sm text-[#52524C] leading-relaxed">
                    Browse categorized hardware modules, toggle power states, edit specs inline, and inspect an interactive power &amp; signal schematic with automated bus validation.
                  </p>
                </div>
                <span className="text-xs font-mono text-[#76766E]">Interactive SVG Schematics</span>
              </Reveal>

              {/* Feature 3 */}
              <Reveal delay={0.06} className="md:col-span-4 studio-surface studio-surface-hover rounded-2xl p-7 space-y-3">
                <Code2 className="w-5 h-5 text-[#141413]" />
                <h3 className="font-display text-lg font-bold text-[#141413]">
                  Light Monaco Code Studio
                </h3>
                <p className="text-sm text-[#52524C] leading-relaxed">
                  Edit C++, Arduino, Python, and MicroPython with live parameter detection, snapshot history, and honest simulated serial output.
                </p>
              </Reveal>

              {/* Feature 4 */}
              <Reveal delay={0.12} className="md:col-span-4 studio-surface studio-surface-hover rounded-2xl p-7 space-y-3">
                <Gauge className="w-5 h-5 text-[#141413]" />
                <h3 className="font-display text-lg font-bold text-[#141413]">
                  Telemetry &amp; Diagnostics
                </h3>
                <p className="text-sm text-[#52524C] leading-relaxed">
                  Inspect live actuator wear, battery degradation curves, thermal stress, and simulated wireless latency &amp; RSSI during runtime.
                </p>
              </Reveal>

              {/* Feature 5 */}
              <Reveal delay={0.18} className="md:col-span-4 studio-surface studio-surface-hover rounded-2xl p-7 space-y-3">
                <FileText className="w-5 h-5 text-[#141413]" />
                <h3 className="font-display text-lg font-bold text-[#141413]">
                  22-Section Reports &amp; Review
                </h3>
                <p className="text-sm text-[#52524C] leading-relaxed">
                  Save 3D evidence screenshots, generate structured PDF reports, run pass/fail checks, and submit revisions through an 8-criterion rubric.
                </p>
              </Reveal>
            </div>

            {/* Clean Closing CTA Banner (Light, Luminous) */}
            <Reveal delay={0.1}>
              <div className="rounded-2xl bg-gradient-to-r from-[#FFFFFF] via-[#FFFDF2] to-[#FFFFFF] border border-[#E5E3DC] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-[0_12px_36px_-22px_rgba(20,20,19,0.12)]">
                <div className="space-y-2 max-w-xl">
                  <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#141413]">
                    Ready to launch your first virtual capstone?
                  </h3>
                  <p className="text-sm text-[#52524C]">
                    All simulation state, code snapshots, evidence, and reports save automatically in your browser.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <motion.button
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onEnterStudio}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F2B705] text-[#141413] text-sm font-semibold hover:bg-[#E0A800] transition-colors cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4" />
                    Enter Engineering Hub
                  </motion.button>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E3DC] bg-white py-8">
        <div className="max-w-[1400px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#76766E]">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <span className="text-[#141413] font-medium">CareerPluse Engineering Studio</span>
            <span>· HEAL BHARAT SERVICES LLP</span>
          </div>
          <span>Browser simulation prototype using local storage and real-time WebGL models.</span>
        </div>
      </footer>
    </div>
  );
}
