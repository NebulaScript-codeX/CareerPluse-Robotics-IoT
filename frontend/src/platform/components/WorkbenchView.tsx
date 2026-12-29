import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Compass,
  Crosshair,
  Focus,
  GitBranch,
  Info,
  Layers,
  ListChecks,
  Maximize2,
  Minimize2,
  MousePointer2,
  PanelBottomClose,
  PanelBottomOpen,
  Play,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { COMPONENT_CATEGORIES, COMPONENT_CATALOG, WIRE_COLOR_PRESETS } from '../data/componentCatalog';
import { getAssetEntry, getCategoriesForModule, type InventorySubCategory } from '../data/assetRegistry';
import { checkComponentCompatibility } from '../engine/compatibilityEngine';
import { soundEngine } from '../engine/audio';
import { diagnoseCircuit, evaluateMultimeter, simulateCircuit, validateWireConnection } from '../engine/circuitSolver';
import { createInitialMcuState } from '../engine/cppRuntime';
import { detectFirmwareLanguage, FirmwareRunner } from '../engine/firmwareRuntime';
import type { FirmwareLanguage } from '../types/platform';
import {
  evaluateLabCompletion,
  getStepProgressCounts,
  resolveOrBuildLabConfig,
  resolveStepAcceptedTypes,
} from '../engine/labCompletionEngine';
import { type ValidationContext } from '../engine/validationEngine';
import {
  diagnoseWrongConnection,
  evaluateWiringPlan,
  getLabWiringPlan,
} from '../engine/wiringGuideEngine';
import { useCircuitHistory } from '../hooks/useCircuitHistory';
import { WorkbenchCanvas, type CameraPresetKey, type GuidedPinTarget, type WorkbenchTool } from '../three/WorkbenchCanvas';
import { ToolbarDivider, ToolbarGroup, ViewportBannerStack, WorkspaceBottomBar, WorkspaceToolbar } from './WorkspaceChrome';
import type {
  ComponentCategory,
  ComponentTypeId,
  LabCompletionStatus,
  LabProgressRecord,
  McuRuntimeState,
  MiniProject,
  MultimeterProbeState,
  PlacedComponent,
  PracticalActivity,
  SavedWorkbenchState,
  ValidationRuleResult,
  WireConnection,
} from '../types/platform';
import { CircuitSchematicView, ConnectionGuideView } from './CircuitSchematicPanel';
import { CodeWorkspace } from './CodeWorkspace';
import { CompletionDialog } from './CompletionDialog';
import { ComponentHoverCard } from './ComponentHoverCard';
import { ComponentInspector } from './ComponentInspector';
import { ComponentThumbnail } from './ComponentThumbnail';
import { SignalScope } from './SignalScope';
import { IotPracticalConsole, resolveIotConsoleMode, type IotConsolePersistedState } from './labs/IotPracticalConsole';
import { CloudMonitoringConsole } from './labs/CloudMonitoringConsole';
import { SmartHomeConsole } from './labs/SmartHomeConsole';
import { IndustrialScadaConsole } from './labs/IndustrialScadaConsole';
import { SecurityOpsConsole } from './labs/SecurityOpsConsole';
import { RoboticsArenaConsole } from './labs/RoboticsArenaConsole';
import { buildBeginnerStepGuidance, detectBeginnerConcepts } from '../nexo/beginnerGlossary';
import { NexoAnchorManager } from '../nexo/NexoAnchorManager';
import { NexoGuidanceEngine } from '../nexo/NexoGuidanceEngine';
import { NexoInstructorPanel } from '../nexo/NexoInstructorPanel';
import { getNexoProjectScript } from '../nexo/nexoProjectScripts';
import { buildFreeBuildContextHint, diagnoseWrongWire, evaluateNexoStep } from '../nexo/NexoStateMachine';
import { NexoOverlay } from '../nexo/NexoOverlay';
import type { NexoCommand, NexoEventPayload, NexoFlightWaypoint, NexoPointerGuide } from '../nexo/types';
import type { ModuleId } from '../types/platform';

interface WorkbenchViewProps {
  mode: 'practical' | 'free' | 'project' | 'environment';
  moduleLabel: string;
  title: string;
  moduleId?: ModuleId;
  lessonId?: string;
  envId?: string;
  practical?: PracticalActivity;
  miniProject?: MiniProject;
  availableInventory: ComponentTypeId[];
  initialComponents: PlacedComponent[];
  initialWires: WireConnection[];
  requiresCode: boolean;
  defaultCode?: string;
  projectId?: string;
  projectBrief?: string;
  projectHints?: { title: string; detail: string }[];
  savedState?: SavedWorkbenchState;
  labProgressRecord?: LabProgressRecord;
  nextActivityLabel?: string;
  onContinueNext?: () => void;
  onSaveLabProgress?: (record: LabProgressRecord) => void;
  onSaveWorkbench?: (state: Omit<SavedWorkbenchState, 'savedAt'>) => void;
  onBack: () => void;
  onValidatedComplete?: (id: string, meta?: {
    kind: 'practical' | 'project' | 'environment';
    title: string;
    moduleId?: ModuleId;
    lessonId?: string;
    completedSteps: string[];
    pendingSteps: string[];
    failedValidations: { id: string; label: string; detail: string }[];
    validationSummary: { id: string; label: string; passed: boolean; detail: string }[];
    simulationPassed: boolean;
    eligibleForCompletion: boolean;
  }) => void;
  alreadyCompleted?: boolean;
  embedded?: boolean;
  hideModeChooser?: boolean;
  initialBuildMode?: 'guided' | 'free';
  onCaptureScreenshot?: (dataUrl: string) => void;
  onStateSnapshot?: (snapshot: {
    components: PlacedComponent[];
    wires: WireConnection[];
    code: string;
    simResults: Record<string, unknown>;
    serialLines: string[];
    validationResults: ValidationRuleResult[];
    nexoState: Record<string, unknown>;
    buildMode: 'guided' | 'free';
  }) => void;
}

export function WorkbenchView({
  mode,
  moduleLabel,
  title,
  moduleId,
  lessonId,
  envId,
  practical,
  miniProject,
  availableInventory,
  initialComponents,
  initialWires,
  requiresCode,
  defaultCode = '',
  projectId,
  projectBrief,
  projectHints = [],
  savedState,
  labProgressRecord,
  nextActivityLabel,
  onContinueNext,
  onSaveLabProgress,
  onSaveWorkbench,
  onBack,
  onValidatedComplete,
  alreadyCompleted = false,
  embedded = false,
  hideModeChooser = false,
  initialBuildMode,
  onCaptureScreenshot,
  onStateSnapshot,
}: WorkbenchViewProps) {
  const nexoProjectScript = useMemo(
    () => (mode === 'project' ? getNexoProjectScript(projectId) : null),
    [mode, projectId]
  );
  const activeSteps = useMemo(
    () => practical?.guidedSteps ?? miniProject?.guidedSteps ?? [],
    [practical, miniProject]
  );
  const [showModeChooser, setShowModeChooser] = useState<boolean>(
    () =>
      !hideModeChooser &&
      mode === 'project' &&
      (activeSteps.length > 0 || Boolean(nexoProjectScript)) &&
      !alreadyCompleted &&
      !labProgressRecord?.buildMode
  );
  useEffect(() => {
    if (!showModeChooser) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowModeChooser(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModeChooser]);
  const [guidanceMode, setGuidanceMode] = useState<'guided' | 'free'>(() => {
    if (initialBuildMode) return initialBuildMode;
    if (labProgressRecord?.buildMode) return labProgressRecord.buildMode;
    return mode === 'practical' || (mode === 'project' && (activeSteps.length > 0 || Boolean(nexoProjectScript))) ? 'guided' : 'free';
  });
  const screenshotCaptureRef = useRef<(() => string | null) | null>(null);
  const snapshotTimerRef = useRef<number | null>(null);
  const [nexoStepIdx, setNexoStepIdx] = useState<number>(() => {
    const saved = labProgressRecord?.nexoState?.stepIdx;
    if (typeof saved === 'number' && nexoProjectScript && saved >= 0 && saved < nexoProjectScript.length) {
      return saved;
    }
    return 0;
  });
  const [nexoPaused, setNexoPaused] = useState<boolean>(() => Boolean(labProgressRecord?.nexoState?.paused));
  const [nexoHintsUsed, setNexoHintsUsed] = useState<number>(() => labProgressRecord?.nexoState?.hintsUsed ?? 0);
  const [nexoIntroAck, setNexoIntroAck] = useState<boolean>(() =>
    Boolean(labProgressRecord?.nexoState?.completedStepIds?.some((id) => id.endsWith('-intro')))
  );
  const [nexoCustomMsg, setNexoCustomMsg] = useState<string | null>(null);
  const [nexoWaypoints, setNexoWaypoints] = useState<NexoFlightWaypoint[] | null>(null);
  const [nexoPointerGuide, setNexoPointerGuide] = useState<NexoPointerGuide | null>(null);
  const nexoProjectorRef = useRef<((instanceId?: string | null, typeId?: string | null, terminalId?: string | null) => { x: number; y: number } | null) | null>(null);
  const nexoSeqRef = useRef(1000);
  const invFilterIdsRef = useRef<Set<string>>(new Set());
  const [completionDialog, setCompletionDialog] = useState<'completed' | 'incomplete' | null>(null);
  const [hasInteracted, setHasInteracted] = useState<boolean>(
    () => Boolean(savedState || (labProgressRecord && labProgressRecord.status !== 'NOT_STARTED'))
  );
  const [components, setComponents] = useState<PlacedComponent[]>(() =>
    (savedState?.components ?? initialComponents).map((c) => ({ ...c }))
  );
  const [wires, setWires] = useState<WireConnection[]>(() =>
    (savedState?.wires ?? initialWires).map((w) => ({ ...w }))
  );
  const history = useCircuitHistory({ components, wires });
  useEffect(() => {
    history.syncCurrent({ components, wires });
  }, [components, wires, history]);
  const [wireToast, setWireToast] = useState<{ severity: 'ok' | 'warning' | 'error'; message: string } | null>(null);
  const showWireToast = (severity: 'ok' | 'warning' | 'error', message: string) => {
    setWireToast({ severity, message });
    window.setTimeout(() => {
      setWireToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  };
  const [running, setRunning] = useState(false);
  const [tool, setTool] = useState<WorkbenchTool>('select');
  const [wireColor, setWireColor] = useState(WIRE_COLOR_PRESETS[0].value);
  const [pendingWireStart, setPendingWireStart] = useState<{ instanceId: string; terminalId: string } | null>(null);

  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [inspectTypeId, setInspectTypeId] = useState<ComponentTypeId | null>(null);
  const [workspaceView, setWorkspaceView] = useState<'3d' | 'schematic' | 'connections'>('3d');
  const [hoveredInv, setHoveredInv] = useState<{ typeId: ComponentTypeId; x: number; y: number } | null>(null);
  const invHoverTimerRef = useRef<number | null>(null);
  const [dragOverBench, setDragOverBench] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);

  const clearInvHover = () => {
    if (invHoverTimerRef.current !== null) {
      window.clearTimeout(invHoverTimerRef.current);
      invHoverTimerRef.current = null;
    }
    setHoveredInv(null);
  };

  useEffect(() => () => clearInvHover(), []);

  // Panels — maximize 3D viewport in Mini Project Free Build mode; show Inventory in Guided mode
  const [leftOpen, setLeftOpen] = useState(mode !== 'project' || guidanceMode === 'guided');
  const [rightOpen, setRightOpen] = useState(mode !== 'project');
  const [bottomOpen, setBottomOpen] = useState(mode !== 'project');
  const activeLabOrProjId = practical?.practicalId ?? miniProject?.projectId ?? projectId;
  const iotConsoleSpec = useMemo(
    () => resolveIotConsoleMode(activeLabOrProjId),
    [activeLabOrProjId]
  );
  const domainConsoleKind = useMemo(() => {
    if (!activeLabOrProjId) return null;
    if (/^m9-(lab|project)/.test(activeLabOrProjId)) return 'cloud';
    if (/^m10-(lab|project)/.test(activeLabOrProjId)) return 'smart_home';
    if (/^m11-(lab|project)/.test(activeLabOrProjId)) return 'iiot';
    if (/^m12-(lab|project)/.test(activeLabOrProjId)) return 'security';
    if (/^m13-(lab|project)/.test(activeLabOrProjId)) return 'robotics';
    return null;
  }, [activeLabOrProjId]);
  const [iotConsoleOpen, setIotConsoleOpen] = useState<boolean>(
    () => Boolean(practical?.practicalId && /^(m7|m8)-lab-/.test(practical.practicalId))
  );
  const [iotLabState, setIotLabState] = useState<IotConsolePersistedState | undefined>(
    () => labProgressRecord?.labState as IotConsolePersistedState | undefined
  );
  useEffect(() => {
    if (!iotConsoleOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIotConsoleOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [iotConsoleOpen]);
  const [bottomTab, setBottomTab] = useState<'telemetry' | 'scope' | 'serial'>('telemetry');
  const [rightTab, setRightTab] = useState<'guide' | 'inspector' | 'code' | 'circuit'>(
    mode === 'practical' || mode === 'project' ? 'guide' : requiresCode ? 'code' : 'inspector'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const workbenchRootRef = useRef<HTMLDivElement | null>(null);

  // Inventory search/filter (module-specific sub-categories via shared assetRegistry)
  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState<ComponentCategory | InventorySubCategory | 'all'>('all');

  // Camera presets, focus, auto-fit, and non-destructive exploded view
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey | null>('overview');
  const [cameraPresetTick, setCameraPresetTick] = useState(0);
  const [focusComponentTick, setFocusComponentTick] = useState(0);
  const [fitAssemblyTick, setFitAssemblyTick] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [showFlowPulses, setShowFlowPulses] = useState(true);
  const triggerCamera = (preset: CameraPresetKey) => {
    setCameraPreset(preset);
    setCameraPresetTick((t) => t + 1);
  };
  const triggerFitAssembly = () => {
    setFitAssemblyTick((t) => t + 1);
  };
  const triggerFocusSelected = () => {
    if (!selectedComponentId) return;
    setFocusComponentTick((t) => t + 1);
  };

  // Auto-frame assembly gently once after mount in Mini Project mode so models appear large & centered
  useEffect(() => {
    if (mode !== 'project') return;
    const t = window.setTimeout(() => setFitAssemblyTick((n) => n + 1), 180);
    return () => window.clearTimeout(t);
  }, [mode]);

  // Escape closes slide-in inventory drawer in Mini Project mode without resetting state
  useEffect(() => {
    if (mode !== 'project' || !leftOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !completionDialog && !showModeChooser) {
        setLeftOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, leftOpen, completionDialog, showModeChooser]);

  // Sync fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await (workbenchRootRef.current ?? document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback visual toggle when browser/iframe blocks native Fullscreen API
      setIsFullscreen((f) => !f);
    }
  };

  // Multimeter probe
  const [multimeterRaw, setMultimeterRaw] = useState<MultimeterProbeState>({
    mode: 'V_DC',
    reading: null,
    unit: 'V',
    displayText: '---',
    note: 'Switch to Probe tool and click two terminals.',
  });
  const [multimeterReadCount, setMultimeterReadCount] = useState(0);
  const [repairedFault, setRepairedFault] = useState(false);

  // Embedded C++ runtime
  const detectedBoard = useMemo<'arduino_uno' | 'esp32_devkit'>(() => {
    return components.some((c) => c.typeId === 'esp32_devkit' || c.typeId === 'nodemcu_esp8266' || c.typeId === 'rpi_pico' || c.typeId === 'stm32_bluepill')
      ? 'esp32_devkit'
      : 'arduino_uno';
  }, [components]);

  const [code, setCode] = useState(savedState?.code ?? defaultCode);
  const [codeLanguage, setCodeLanguage] = useState<FirmwareLanguage>(() =>
    detectFirmwareLanguage(savedState?.code ?? defaultCode, detectedBoard)
  );
  const [codeRan, setCodeRan] = useState(false);
  const [mcuState, setMcuState] = useState<McuRuntimeState>(() =>
    createInitialMcuState(detectedBoard, detectFirmwareLanguage(savedState?.code ?? defaultCode, detectedBoard))
  );
  const mcuVoltageRef = useRef<Record<number, number>>({});
  const runnerRef = useRef<FirmwareRunner | null>(null);

  // Guided step state (hydrated cleanly from saved progress record when available)
  const [stepIdx, setStepIdx] = useState(() => {
    if (!labProgressRecord || activeSteps.length === 0) return 0;
    const firstPending = activeSteps.findIndex((s) => !labProgressRecord.completedSteps.includes(s.id));
    return firstPending >= 0 ? firstPending : Math.max(0, activeSteps.length - 1);
  });
  const [manualAckMap, setManualAckMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    if (labProgressRecord?.completedSteps) {
      for (const sid of labProgressRecord.completedSteps) init[sid] = true;
    }
    return init;
  });
  const [showPinsForStep, setShowPinsForStep] = useState(true);
  const [muted, setMuted] = useState(soundEngine.muted);
  const [justValidated, setJustValidated] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [saveNotice, setSaveNotice] = useState(false);
  const lastSavedRecordSigRef = useRef<string>('');
  const prevCompletedStepsRef = useRef<Set<string> | null>(null);

  // Floating 3D NEXO Instructor Controller (persistent refs — zero scene rebuilds)
  const nexoAnchorsRef = useRef<NexoAnchorManager>(new NexoAnchorManager());
  const nexoEngineRef = useRef<NexoGuidanceEngine>(new NexoGuidanceEngine());
  const lastNexoSpeechKeyRef = useRef<string>('');
  const [nexoCommand, setNexoCommand] = useState<NexoCommand | null>(null);
  const [nexoHighlightId, setNexoHighlightId] = useState<string | null>(null);

  const emitNexoEvent = (payload: NexoEventPayload) => {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const cmd = nexoEngineRef.current.planForEvent(payload, nexoAnchorsRef.current, vw, vh);
    setNexoCommand(cmd);
    if (cmd.highlightAnchorId !== undefined) {
      setNexoHighlightId(cmd.highlightAnchorId ?? null);
    }
  };

  // Real-time Modified Nodal Analysis circuit solve
  const sim = useMemo(
    () => simulateCircuit(components, wires, running, mcuState),
    [components, wires, running, mcuState]
  );

  // Structured electrical diagnostics shared between UI and Nexo
  const circuitDiagnostics = useMemo(
    () => diagnoseCircuit(components, wires, sim),
    [components, wires, sim]
  );

  useEffect(() => {
    mcuVoltageRef.current = sim.mcuPinVoltages;
  }, [sim.mcuPinVoltages]);

  // Real-time MCU sketch execution tick loop
  useEffect(() => {
    if (!mcuState.running || !runnerRef.current) return;
    const timer = window.setInterval(() => {
      if (!runnerRef.current) return;
      const next = runnerRef.current.tick(150);
      setMcuState(next);
    }, 150);
    return () => window.clearInterval(timer);
  }, [mcuState.running]);

  const multimeter = useMemo(
    () => evaluateMultimeter(multimeterRaw, components, wires, sim),
    [multimeterRaw, components, wires, sim]
  );

  // Validation evaluation
  const validationCtx: ValidationContext = useMemo(
    () => ({
      components,
      wires,
      sim,
      mcu: mcuState,
      multimeter,
      codeRan,
      multimeterReadCount,
      repairedFault,
    }),
    [components, wires, sim, mcuState, multimeter, codeRan, multimeterReadCount, repairedFault]
  );

  const activeEntityId = practical?.practicalId ?? projectId ?? envId;
  const wiringPlan = useMemo(
    () => getLabWiringPlan(activeEntityId, components),
    [activeEntityId, components]
  );
  const wiringEval = useMemo(
    () => evaluateWiringPlan(wiringPlan, components, wires),
    [wiringPlan, components, wires]
  );
  // Keep selected wire color aligned with the active lab domain standard (AC Brown/Blue vs DC Red/Black)
  useEffect(() => {
    const valid = wiringPlan.colorPresets.some((p) => p.value === wireColor);
    if (!valid && wiringPlan.colorPresets.length > 0) {
      setWireColor(wiringPlan.colorPresets[0].value);
    }
  }, [wiringPlan.domain, wiringPlan.colorPresets, wireColor]);

  const isTrackedLab = (mode === 'practical' || mode === 'project' || mode === 'environment') && Boolean(activeEntityId);
  // Centralized Lab Completion Engine — single source of truth for status, progress, and validations
  const labConfig = useMemo(() => {
    if (!isTrackedLab || !activeEntityId) return null;
    return resolveOrBuildLabConfig({
      labId: activeEntityId,
      kind: mode === 'project' ? 'project' : mode === 'environment' ? 'environment' : 'practical',
      title,
      xpReward: 0,
      guidedSteps: activeSteps,
      requiresCode,
    });
  }, [isTrackedLab, activeEntityId, mode, title, activeSteps, requiresCode]);

  const isCompletedState = alreadyCompleted || justValidated;

  const labEval = useMemo(() => {
    if (!labConfig) return null;
    return evaluateLabCompletion(
      labConfig,
      {
        ...validationCtx,
        manualAckMap,
        hasInteracted,
        initialComponentCount: initialComponents.length,
        initialWireCount: initialWires.length,
        isFinalVerified: justValidated,
        isValidating,
        alreadyCompleted,
      },
      activeSteps.length > 0 ? activeSteps : undefined
    );
  }, [
    labConfig,
    validationCtx,
    manualAckMap,
    hasInteracted,
    initialComponents.length,
    initialWires.length,
    justValidated,
    isValidating,
    alreadyCompleted,
    activeSteps,
  ]);

  const rules: ValidationRuleResult[] = labEval?.validationRules ?? [];
  const allRulesPassed = Boolean(labEval?.eligibleForCompletion);

  // Guided mode current step resolution (derived from centralized engine — zero duplicate logic)
  const activeStep = activeSteps.length > 0 && guidanceMode === 'guided' ? activeSteps[stepIdx] ?? null : null;
  const stepCompletionFlags = activeSteps.map((s) => labEval?.completedStepIds.includes(s.id) ?? false);
  const completedStepIds = labEval?.completedStepIds ?? [];
  const pendingStepIds = labEval?.pendingStepIds ?? [];
  const currentStepDone = activeStep ? stepCompletionFlags[stepIdx] ?? false : false;

  const passedRuleCount = rules.filter((r) => r.passed).length;
  const progressPercent = labEval?.progressPercent ?? 0;
  const labStatus: LabCompletionStatus = labEval?.status ?? 'NOT_STARTED';

  // Show a calm, non-celebratory confirmation when an individual step completes while lab remains incomplete
  useEffect(() => {
    if (!isTrackedLab || !labEval) return;
    if (prevCompletedStepsRef.current === null) {
      prevCompletedStepsRef.current = new Set(completedStepIds);
      return;
    }
    const newlyDone = completedStepIds.find((id) => !prevCompletedStepsRef.current!.has(id));
    prevCompletedStepsRef.current = new Set(completedStepIds);
    if (newlyDone && !isCompletedState) {
      soundEngine.click();
      showWireToast('ok', 'Step completed successfully. Check remaining objectives to finish the lab.');
    }
  }, [isTrackedLab, labEval, completedStepIds, isCompletedState]);

  // Real-state NEXO Project State Machine evaluations (Mini Projects only)
  const nexoLiveSnap = useMemo(
    () => ({
      components,
      wires,
      code,
      sim,
      mcu: mcuState,
      codeRan,
      rules,
      manualIntroAck: nexoIntroAck,
    }),
    [components, wires, code, sim, mcuState, codeRan, rules, nexoIntroAck]
  );

  const nexoEvaluations = useMemo(() => {
    if (!nexoProjectScript) return [];
    return nexoProjectScript.map((step) => evaluateNexoStep(step, nexoLiveSnap));
  }, [nexoProjectScript, nexoLiveSnap]);

  const currentNexoStep = nexoProjectScript ? nexoProjectScript[nexoStepIdx] ?? null : null;
  const currentNexoEval = nexoEvaluations[nexoStepIdx] ?? { passed: false, error: null, missingItems: [] };
  const nexoCompletedStepIds = useMemo(() => {
    if (!nexoProjectScript) return [];
    return nexoProjectScript.filter((_, idx) => nexoEvaluations[idx]?.passed).map((s) => s.id);
  }, [nexoProjectScript, nexoEvaluations]);

  // Helper: guarantee a target component card is visible in Inventory without hitting mismatched sub-categories
  const ensureInventoryCardVisible = (typeId: string, preferredCategory?: string, forceOpen = false) => {
    if (forceOpen) setLeftOpen(true);
    const cardId = `component-${typeId}`;
    const alreadyVisible = Boolean(nexoAnchorsRef.current.getAnchorRect(cardId));
    if (preferredCategory && invFilterIdsRef.current.has(preferredCategory)) {
      if (!alreadyVisible) {
        setInvSearch('');
        setInvCategory(preferredCategory as ComponentCategory);
      }
      return;
    }
    if (!alreadyVisible) {
      if (invSearch) setInvSearch('');
      if (invCategory !== 'all') setInvCategory('all');
    }
  };

  // Helper: point the pulsing Nexo ring at a DOM anchor once layout settles
  const pointRingAtAnchor = (anchorId: string, tone: NexoPointerGuide['tone'] = 'cyan', delayMs = 140) => {
    window.setTimeout(() => {
      nexoAnchorsRef.current.scrollAnchorIntoView(anchorId);
      window.setTimeout(() => {
        const rect = nexoAnchorsRef.current.getAnchorRect(anchorId);
        if (rect && rect.width > 0 && rect.height > 0) {
          setNexoPointerGuide({
            target: { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 },
            tone,
          });
        }
      }, 100);
    }, delayMs);
  };

  // Helper: fly NEXO & show visual pointer for any NEXO script step (used by auto-guidance & Show Me)
  const guideToNexoStep = (stepIdxToGuide: number, showVisualDemo = false) => {
    if (!nexoProjectScript) return;
    const step = nexoProjectScript[stepIdxToGuide];
    if (!step) return;
    const vw = window.innerWidth || 1280;
    const evalRes = nexoEvaluations[stepIdxToGuide];
    nexoSeqRef.current += 1;

    setNexoWaypoints(null);
    setNexoPointerGuide(null);

    if (step.phase === 'COMPONENT_SELECTION' && step.targetTypeId) {
      ensureInventoryCardVisible(step.targetTypeId, step.inventoryCategory, showVisualDemo || guidanceMode === 'guided');
      const cardId = `component-${step.targetTypeId}`;
      pointRingAtAnchor(cardId, evalRes?.passed ? 'success' : 'cyan', showVisualDemo ? 180 : 120);
      const anchorId = nexoAnchorsRef.current.getAnchorRect(cardId) ? cardId : 'inventory';
      setNexoHighlightId(cardId);
      setNexoCommand({
        id: nexoSeqRef.current,
        anchorId,
        side: 'right',
        gesture: 'point_left',
        mood: evalRes?.passed ? 'happy' : 'focused',
        speech: null,
        highlightAnchorId: cardId,
      });
      return;
    }

    if (step.phase === 'CIRCUIT_CONNECTION' && step.expectedConnection) {
      setShowPinsForStep(true);
      if (showVisualDemo) {
        setTool('wire');
        triggerCamera(step.cameraPreset ?? 'overview');
      }
      const conn = step.expectedConnection;
      const fromPt = nexoAnchorsRef.current.projectWorldTarget(null, conn.fromTypeId, conn.fromTerminalId);
      const toPt = nexoAnchorsRef.current.projectWorldTarget(null, conn.toTypeId, conn.toTerminalId);
      if (fromPt || toPt) {
        if (showVisualDemo && fromPt && toPt) {
          setNexoPointerGuide({ from: fromPt, to: toPt, tone: evalRes?.error ? 'error' : 'cyan' });
          setNexoWaypoints([
            { anchorId: null, screenTarget: fromPt, gesture: 'point_left', mood: 'focused', dwellMs: 1400 },
            { anchorId: null, screenTarget: toPt, gesture: 'point_right', mood: 'focused', dwellMs: 1400 },
          ]);
        } else {
          setNexoPointerGuide({
            from: fromPt ?? undefined,
            to: toPt ?? undefined,
            target: fromPt ?? toPt ?? undefined,
            tone: evalRes?.error ? 'error' : 'cyan',
          });
          setNexoCommand({
            id: nexoSeqRef.current,
            anchorId: null,
            screenTarget: fromPt ?? toPt,
            gesture: (fromPt ?? toPt)!.x < vw * 0.5 ? 'point_left' : 'point_right',
            mood: evalRes?.error ? 'warning' : 'focused',
            speech: null,
          });
        }
        return;
      }
      setNexoHighlightId('wire-tool');
      pointRingAtAnchor('wire-tool', evalRes?.error ? 'error' : 'cyan', 80);
      setNexoCommand({
        id: nexoSeqRef.current,
        anchorId: 'wire-tool',
        side: 'bottom',
        gesture: 'point_left',
        mood: 'focused',
        speech: null,
        highlightAnchorId: 'wire-tool',
      });
      return;
    }

    if (step.phase === 'CODE_CONFIGURATION') {
      if (showVisualDemo && requiresCode) {
        setRightOpen(true);
        setRightTab('code');
      }
      const codeOpen = rightOpen && rightTab === 'code' && requiresCode;
      const hasCompileErr = Boolean(mcuState.compileError);
      const anchorId = hasCompileErr
        ? nexoAnchorsRef.current.getAnchorRect('code-editor')
          ? 'code-editor'
          : 'code-tab'
        : !codeOpen
          ? 'code-tab'
          : !mcuState.running && nexoAnchorsRef.current.getAnchorRect('code-run-button')
            ? 'code-run-button'
            : nexoAnchorsRef.current.getAnchorRect('code-editor')
              ? 'code-editor'
              : 'code-tab';
      const tone: NexoPointerGuide['tone'] = hasCompileErr || evalRes?.error ? 'error' : evalRes?.passed ? 'success' : 'cyan';
      setNexoHighlightId(anchorId);
      pointRingAtAnchor(anchorId, tone, showVisualDemo ? 200 : 100);
      setNexoCommand({
        id: nexoSeqRef.current,
        anchorId,
        side: 'left',
        gesture: hasCompileErr ? 'warn' : 'point_right',
        mood: hasCompileErr || evalRes?.error ? 'warning' : evalRes?.passed ? 'happy' : 'focused',
        speech: hasCompileErr ? `Compile error: ${mcuState.compileError}. Fix the highlighted line in the Code editor, then click Compile & Run.` : null,
        highlightAnchorId: anchorId,
      });
      return;
    }

    if (step.phase === 'SIMULATION') {
      if (showVisualDemo) {
        setBottomOpen(true);
        if (step.specialCheck === 'adc_serial_live') setBottomTab('serial');
        triggerCamera(step.cameraPreset ?? 'overview');
      }
      const anchorId = step.specialCheck === 'adc_serial_live' && running ? 'serial-tab' : 'run-button';
      setNexoHighlightId(anchorId);
      pointRingAtAnchor(anchorId, evalRes?.error ? 'error' : 'cyan', showVisualDemo ? 160 : 80);
      setNexoCommand({
        id: nexoSeqRef.current,
        anchorId,
        side: 'top',
        gesture: 'point_left',
        mood: evalRes?.error ? 'warning' : 'focused',
        speech: null,
        highlightAnchorId: anchorId,
      });
      return;
    }

    if (step.phase === 'VALIDATION') {
      const anchorId = nexoAnchorsRef.current.getAnchorRect('verify-button') ? 'verify-button' : 'workbench';
      setNexoHighlightId(anchorId === 'verify-button' ? anchorId : null);
      if (anchorId === 'verify-button') pointRingAtAnchor(anchorId, evalRes?.passed ? 'success' : 'cyan', 100);
      setNexoCommand({
        id: nexoSeqRef.current,
        anchorId,
        side: 'bottom',
        gesture: evalRes?.passed ? 'celebrate' : 'confirm',
        mood: evalRes?.passed ? 'happy' : 'focused',
        speech: null,
        highlightAnchorId: anchorId === 'verify-button' ? anchorId : null,
      });
      return;
    }

    setNexoHighlightId(null);
    setNexoCommand({
      id: nexoSeqRef.current,
      anchorId: 'workbench',
      side: 'auto',
      gesture: evalRes?.passed ? 'celebrate' : 'neutral',
      mood: evalRes?.passed ? 'happy' : 'neutral',
      speech: null,
    });
  };

  // Drive NEXO smoothly in Guided Mini Project mode when step/state changes
  useEffect(() => {
    if (!nexoProjectScript || guidanceMode !== 'guided' || showModeChooser || completionDialog || nexoPaused) return;
    const t = window.setTimeout(() => {
      guideToNexoStep(nexoStepIdx, false);
    }, 220);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nexoProjectScript, guidanceMode, showModeChooser, completionDialog, nexoPaused, nexoStepIdx, components.length, wires.length, leftOpen, rightOpen, rightTab, invCategory, invSearch, running, codeRan, mcuState.compileError, mcuState.running]);

  // Auto-advance NEXO Mini Project step ONLY when live simulator validator passes (never fake)
  useEffect(() => {
    if (!nexoProjectScript || !currentNexoStep || guidanceMode !== 'guided' || showModeChooser || nexoPaused) return;
    if (currentNexoStep.phase === 'PROJECT_INTRODUCTION' || currentNexoStep.phase === 'VALIDATION') return;
    if (currentNexoEval.passed && nexoStepIdx < nexoProjectScript.length - 1) {
      const t = window.setTimeout(() => {
        soundEngine.click();
        setNexoCustomMsg(null);
        setNexoPointerGuide(null);
        setNexoStepIdx((i) => Math.min(nexoProjectScript.length - 1, i + 1));
      }, 1500);
      return () => window.clearTimeout(t);
    }
  }, [nexoProjectScript, currentNexoStep, currentNexoEval.passed, guidanceMode, showModeChooser, nexoPaused, nexoStepIdx]);

  // Clear stale wrong-part message whenever step changes
  useEffect(() => {
    setNexoCustomMsg(null);
    setNexoPointerGuide(null);
    setNexoWaypoints(null);
  }, [nexoStepIdx]);

  // Emit debounced workspace state snapshot for backend auto-save when embedded
  useEffect(() => {
    if (!onStateSnapshot) return;
    if (snapshotTimerRef.current !== null) {
      window.clearTimeout(snapshotTimerRef.current);
    }
    snapshotTimerRef.current = window.setTimeout(() => {
      onStateSnapshot({
        components,
        wires,
        code,
        simResults: {
          valid: sim.valid,
          running: sim.running,
          sourceVoltage: sim.sourceVoltage,
          totalCurrentMa: sim.totalCurrentMa,
          totalPowerMw: sim.totalPowerMw,
          equivalentResistanceOhms: sim.equivalentResistanceOhms,
          shortCircuitDetected: sim.shortCircuitDetected,
          openCircuitDetected: sim.openCircuitDetected,
          errors: sim.errors,
          warnings: sim.warnings,
        },
        serialLines: mcuState.serialLines.slice(-120),
        validationResults: rules,
        nexoState: currentNexoStep
          ? {
              stepId: currentNexoStep.id,
              stepIdx: nexoStepIdx,
              phase: currentNexoStep.phase,
              paused: nexoPaused,
              completedStepIds: nexoCompletedStepIds,
              hintsUsed: nexoHintsUsed,
            }
          : {},
        buildMode: guidanceMode,
      });
    }, 900);
    return () => {
      if (snapshotTimerRef.current !== null) {
        window.clearTimeout(snapshotTimerRef.current);
      }
    };
  }, [
    onStateSnapshot,
    components,
    wires,
    code,
    sim,
    mcuState.serialLines,
    rules,
    currentNexoStep,
    nexoStepIdx,
    nexoPaused,
    nexoCompletedStepIds,
    nexoHintsUsed,
    guidanceMode,
  ]);

  // Persist granular lab/project/environment progress safely (NEVER promotes to COMPLETED or awards XP here)
  useEffect(() => {
    if (!isTrackedLab || !activeEntityId || !onSaveLabProgress) return;
    const summary = rules.map((r) => ({ id: r.id, label: r.label, passed: r.passed, detail: r.detail }));
    const effectiveCompletedSteps = nexoProjectScript ? nexoCompletedStepIds : completedStepIds;
    const effectivePendingSteps = nexoProjectScript
      ? nexoProjectScript.filter((s) => !nexoCompletedStepIds.includes(s.id)).map((s) => s.id)
      : pendingStepIds;
    const failedVals = labEval?.failedValidations.map((r) => ({ id: r.id, label: r.label, detail: r.detail })) ?? [];
    const safeSaveStatus: LabCompletionStatus = isCompletedState ? 'COMPLETED' : labStatus === 'COMPLETED' ? 'READY_TO_COMPLETE' : labStatus;
    const sig = JSON.stringify({
      id: activeEntityId,
      status: safeSaveStatus,
      pct: progressPercent,
      c: effectiveCompletedSteps,
      p: effectivePendingSteps,
      bm: showModeChooser ? undefined : guidanceMode,
      r: summary.map((x) => x.passed),
      ns: nexoProjectScript ? { idx: nexoStepIdx, p: nexoPaused, h: nexoHintsUsed } : null,
      ls: iotLabState ? JSON.stringify(iotLabState).length : 0,
    });
    if (sig === lastSavedRecordSigRef.current) return;
    lastSavedRecordSigRef.current = sig;
    onSaveLabProgress({
      labId: activeEntityId,
      kind: mode === 'project' ? 'project' : mode === 'environment' ? 'environment' : 'practical',
      moduleId: moduleId ?? 'module-01',
      lessonId: lessonId ?? practical?.lessonId,
      status: safeSaveStatus,
      completedSteps: effectiveCompletedSteps,
      pendingSteps: effectivePendingSteps,
      failedValidations: failedVals,
      validationSummary: summary,
      percent: progressPercent,
      buildMode: mode === 'project' && showModeChooser ? undefined : guidanceMode,
      nexoState:
        nexoProjectScript && currentNexoStep
          ? {
              stepId: currentNexoStep.id,
              stepIdx: nexoStepIdx,
              phase: currentNexoStep.phase,
              paused: nexoPaused,
              completedStepIds: nexoCompletedStepIds,
              hintsUsed: nexoHintsUsed,
              updatedAt: new Date().toISOString(),
            }
          : undefined,
      labState: iotLabState as Record<string, unknown> | undefined,
      updatedAt: new Date().toISOString(),
      completedAt: safeSaveStatus === 'COMPLETED' ? labProgressRecord?.completedAt ?? new Date().toISOString() : undefined,
    });
  }, [
    isTrackedLab,
    mode,
    activeEntityId,
    moduleId,
    lessonId,
    practical?.lessonId,
    labStatus,
    isCompletedState,
    progressPercent,
    completedStepIds,
    pendingStepIds,
    labEval?.failedValidations,
    rules,
    guidanceMode,
    showModeChooser,
    onSaveLabProgress,
    labProgressRecord?.completedAt,
    nexoProjectScript,
    nexoStepIdx,
    nexoPaused,
    nexoHintsUsed,
    nexoCompletedStepIds,
    iotLabState,
    currentNexoStep,
  ]);

  // NO auto-completion or auto-celebration on step changes!
  // Lab status transitions to READY_TO_COMPLETE when all mandatory requirements pass.
  // Final COMPLETED state, celebration, and sound trigger ONLY via handleVerifyAndComplete().

  // Drive floating NEXO with a true state-aware, deduplicated planner (Practical Labs only; Mini Projects use nexoProjectScript)
  useEffect(() => {
    if (nexoProjectScript) return;
    if (guidanceMode !== 'guided' || !activeStep || showModeChooser || completionDialog || nexoPaused) {
      if (completionDialog || showModeChooser || nexoPaused || guidanceMode !== 'guided') {
        setNexoHighlightId(null);
        setNexoPointerGuide(null);
      }
      return;
    }

    const allStepsDone = (labEval?.pendingStepIds.length ?? 1) === 0;
    const counts = getStepProgressCounts(activeStep, components, wires);

    // Derive a unique state key + exact dynamic instruction (NEVER repeat the same static line!)
    let speechKey = '';
    let liveHint:
      | {
          overrideSpeech?: string;
          overrideAnchorId?: string | null;
          overrideSide?: 'left' | 'right' | 'top' | 'bottom' | 'auto';
          mood?: NexoCommand['mood'];
          gesture?: NexoCommand['gesture'];
        }
      | undefined;

    const primaryFault =
      circuitDiagnostics.primary &&
      (circuitDiagnostics.primary.severity === 'error' ||
        (circuitDiagnostics.primary.severity === 'warning' &&
          circuitDiagnostics.primary.code !== 'power_missing' &&
          circuitDiagnostics.primary.code !== 'ground_missing'))
        ? circuitDiagnostics.primary
        : null;

    if (sim.shortCircuitDetected) {
      speechKey = `fault-short:${wires.length}`;
      liveHint = {
        overrideSpeech: 'Short circuit detected! Disconnect any direct power-to-ground jumper wire before running the simulation.',
        overrideAnchorId: 'workbench',
        overrideSide: 'auto',
        mood: 'warning',
        gesture: 'warn',
      };
    } else if (mcuState.compileError) {
      speechKey = `fault-compile:${mcuState.compileError}`;
      liveHint = {
        overrideSpeech: `Compile error: ${mcuState.compileError}. Open the Code editor, fix the error, and click Compile & Run again.`,
        overrideAnchorId: rightOpen && rightTab === 'code' && nexoAnchorsRef.current.getAnchorRect('code-editor') ? 'code-editor' : 'code-tab',
        overrideSide: 'left',
        mood: 'warning',
        gesture: 'warn',
      };
    } else if (primaryFault) {
      speechKey = `diag:${primaryFault.code}:${wires.length}:${primaryFault.componentIds.join(',')}`;
      liveHint = {
        overrideSpeech: `${primaryFault.title}. ${primaryFault.fixHint}`,
        overrideAnchorId: 'workbench',
        overrideSide: 'auto',
        mood: 'warning',
        gesture: 'warn',
      };
    } else if (isCompletedState) {
      speechKey = `completed:${activeEntityId}`;
      liveHint = {
        overrideSpeech: 'This lab is verified and complete. You can inspect the workbench or click View Summary anytime.',
        overrideAnchorId: 'verify-button',
        overrideSide: 'bottom',
        mood: 'happy',
        gesture: 'confirm',
      };
    } else if (labEval?.eligibleForCompletion) {
      speechKey = `ready:${activeEntityId}`;
      liveHint = {
        overrideSpeech: 'All mandatory steps, validations, and simulation checks passed! Click Verify & Complete Lab to finalize.',
        overrideAnchorId: 'verify-button',
        overrideSide: 'bottom',
        mood: 'happy',
        gesture: 'confirm',
      };
    } else if (allStepsDone && !sim.running) {
      speechKey = `need-sim:${activeEntityId}`;
      liveHint = {
        overrideSpeech: 'Checklist complete! Click Run Simulation to verify your live assembly before completing the lab.',
        overrideAnchorId: 'run-button',
        overrideSide: 'top',
        mood: 'focused',
      };
    } else if (!currentStepDone && activeStep.checkType === 'component_placed' && counts.needed > 1 && counts.current > 0) {
      speechKey = `step:${activeStep.id}:count:${counts.current}/${counts.needed}`;
      const rem = counts.needed - counts.current;
      liveHint = {
        overrideSpeech: `${counts.current} of ${counts.needed} ${counts.label}s placed! Add ${rem} more ${counts.label}${rem > 1 ? 's' : ''} from inventory to complete this step.`,
        overrideAnchorId: activeStep.highlightInventoryId ? `component-${activeStep.highlightInventoryId}` : 'inventory',
        overrideSide: 'right',
        mood: 'focused',
      };
    } else if (!currentStepDone && activeStep.checkType === 'wire_count') {
      const next = wiringEval.nextPending;
      speechKey = `step:${activeStep.id}:wires:${counts.current}/${counts.needed}:${next?.id ?? 'none'}`;
      const msg = buildBeginnerStepGuidance(activeStep, next, components);
      liveHint = {
        overrideSpeech: next && !next.missingComponentTypeId ? `${msg} (${counts.current}/${counts.needed} wired)` : msg,
        overrideAnchorId: next?.missingComponentTypeId ? `component-${next.missingComponentTypeId}` : 'wire-tool',
        overrideSide: next?.missingComponentTypeId ? 'right' : 'bottom',
        mood: 'focused',
      };
    } else if (!currentStepDone && (activeStep.checkType === 'wire_between_types' || activeStep.checkType === 'component_placed' || activeStep.checkType === 'inventory_selected' || activeStep.checkType === 'code_ran' || activeStep.checkType === 'pwm_active' || activeStep.checkType === 'adc_read' || activeStep.checkType === 'simulation_running' || activeStep.checkType === 'led_lit')) {
      const next = wiringEval.nextPending;
      const isCodeCheck = activeStep.checkType === 'code_ran' || activeStep.checkType === 'pwm_active' || activeStep.checkType === 'adc_read';
      const codeTabOpen = rightOpen && rightTab === 'code';
      speechKey = `step:${activeStep.id}:guide:${next?.id ?? 'none'}:${components.length}:${isCodeCheck ? (codeTabOpen ? (mcuState.running ? 'run' : 'btn') : 'tab') : 'na'}`;
      const anchorId =
        activeStep.checkType === 'component_placed' || activeStep.checkType === 'inventory_selected'
          ? activeStep.highlightInventoryId
            ? `component-${activeStep.highlightInventoryId}`
            : 'inventory'
          : isCodeCheck
            ? !codeTabOpen
              ? 'code-tab'
              : !mcuState.running && nexoAnchorsRef.current.getAnchorRect('code-run-button')
                ? 'code-run-button'
                : nexoAnchorsRef.current.getAnchorRect('code-editor')
                  ? 'code-editor'
                  : 'code-tab'
            : activeStep.checkType === 'simulation_running' || activeStep.checkType === 'led_lit'
              ? 'run-button'
              : next?.missingComponentTypeId
                ? `component-${next.missingComponentTypeId}`
                : 'wire-tool';
      liveHint = {
        overrideSpeech: buildBeginnerStepGuidance(activeStep, next, components),
        overrideAnchorId: anchorId,
        overrideSide: isCodeCheck ? 'left' : 'auto',
        mood: 'focused',
      };
    } else if (currentStepDone) {
      speechKey = `step:${activeStep.id}:done`;
    } else {
      speechKey = `step:${activeStep.id}:start`;
    }

    // Drive live visual pointer guide (animated dashed pin arc OR pulsing UI target ring)
    const updateLivePointer = (highlightId?: string | null) => {
      if (isCompletedState) {
        setNexoPointerGuide(null);
        return;
      }
      const nextWire = wiringEval.nextPending;
      if (
        !currentStepDone &&
        (activeStep.checkType === 'wire_count' || activeStep.checkType === 'wire_between_types') &&
        nextWire &&
        !nextWire.connected &&
        nextWire.fromInstanceId &&
        nextWire.toInstanceId &&
        !nextWire.missingComponentTypeId
      ) {
        const fromPt = nexoAnchorsRef.current.projectWorldTarget(nextWire.fromInstanceId, nextWire.fromTypeId, nextWire.fromTerminalId);
        const toPt = nexoAnchorsRef.current.projectWorldTarget(nextWire.toInstanceId, nextWire.toTypeId, nextWire.toTerminalId);
        if (fromPt && toPt) {
          setNexoPointerGuide({
            from: fromPt,
            to: toPt,
            tone: sim.shortCircuitDetected || primaryFault ? 'error' : 'cyan',
          });
          return;
        }
      }
      const targetKey = highlightId ?? liveHint?.overrideAnchorId ?? null;
      if (targetKey && targetKey !== 'workbench') {
        const rect = nexoAnchorsRef.current.getAnchorRect(targetKey);
        if (rect && rect.width > 0 && rect.height > 0) {
          setNexoPointerGuide({
            target: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
            tone: sim.shortCircuitDetected || mcuState.compileError || primaryFault ? 'error' : labEval?.eligibleForCompletion ? 'success' : 'cyan',
          });
          return;
        }
      }
      setNexoPointerGuide(null);
    };

    // Strict deduplication: do not re-emit identical guidance when unrelated UI panels toggle
    if (speechKey === lastNexoSpeechKeyRef.current) {
      updateLivePointer(liveHint?.overrideAnchorId ?? nexoHighlightId);
      return;
    }
    lastNexoSpeechKeyRef.current = speechKey;

    const timer = window.setTimeout(() => {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const cmd = nexoEngineRef.current.planForStep(
        activeStep,
        nexoAnchorsRef.current,
        vw,
        vh,
        currentStepDone,
        activeStep.targetInstanceId,
        activeStep.targetTypeId,
        liveHint
      );
      setNexoCommand(cmd);
      setNexoHighlightId(cmd.highlightAnchorId ?? null);
      updateLivePointer(cmd.highlightAnchorId ?? null);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [
    nexoProjectScript,
    guidanceMode,
    activeStep,
    currentStepDone,
    components,
    wires,
    wiringEval.nextPending?.id,
    wiringEval.nextPending?.fromInstanceId,
    wiringEval.nextPending?.toInstanceId,
    wiringEval.nextPending?.connected,
    sim.shortCircuitDetected,
    sim.running,
    mcuState.compileError,
    mcuState.running,
    leftOpen,
    rightOpen,
    rightTab,
    bottomOpen,
    invCategory,
    invSearch,
    circuitDiagnostics.primary?.code,
    circuitDiagnostics.primary?.severity,
    labEval?.pendingStepIds.length,
    labEval?.eligibleForCompletion,
    isCompletedState,
    activeEntityId,
    showModeChooser,
    completionDialog,
    nexoPaused,
  ]);

  // Auto-advance guided step to the FIRST remaining pending step when current requirement is satisfied
  useEffect(() => {
    if (nexoProjectScript) return;
    if (!activeStep || activeSteps.length === 0 || showModeChooser || nexoPaused) return;
    if (activeStep.checkType !== 'manual_ack' && currentStepDone) {
      const nextPendingIdx = activeSteps.findIndex((s) => !completedStepIds.includes(s.id) && !s.optional);
      if (nextPendingIdx >= 0 && nextPendingIdx !== stepIdx) {
        const t = window.setTimeout(() => {
          soundEngine.click();
          setStepIdx(nextPendingIdx);
        }, 1200);
        return () => window.clearTimeout(t);
      }
    }
  }, [nexoProjectScript, activeStep, currentStepDone, stepIdx, activeSteps, completedStepIds, showModeChooser, nexoPaused]);

  const handleVerifyAndComplete = async () => {
    if (!labConfig || !labEval || !activeEntityId) return;

    // Reopening an already completed lab opens summary ONLY — zero re-celebration
    if (isCompletedState) {
      setCompletionDialog('completed');
      return;
    }

    // Explicit VALIDATING gate via centralized engine
    setIsValidating(true);
    const freshEval = evaluateLabCompletion(
      labConfig,
      {
        ...validationCtx,
        manualAckMap,
        hasInteracted: true,
        initialComponentCount: initialComponents.length,
        initialWireCount: initialWires.length,
        isFinalVerified: false,
        isValidating: true,
        alreadyCompleted,
      },
      activeSteps.length > 0 ? activeSteps : undefined
    );

    if (!freshEval.eligibleForCompletion) {
      setIsValidating(false);
      soundEngine.error();
      setCompletionDialog('incomplete');
      emitNexoEvent({
        type: 'SIMULATION_FAILED',
        errorMessage: freshEval.nextAction.detail,
      });
      return;
    }

    const saved = await onValidatedComplete?.(activeEntityId, {
      kind: mode === 'project' ? 'project' : mode === 'environment' ? 'environment' : 'practical',
      title,
      moduleId,
      lessonId: lessonId ?? practical?.lessonId,
      completedSteps: freshEval.completedStepIds,
      pendingSteps: [],
      failedValidations: [],
      validationSummary: freshEval.validationRules.map((r) => ({
        id: r.id,
        label: r.label,
        passed: r.passed,
        detail: r.detail,
      })),
      simulationPassed: freshEval.simulationResult.passed,
      eligibleForCompletion: freshEval.eligibleForCompletion,
    });
    setIsValidating(false);

    if (saved === false) {
      return;
    }

    setJustValidated(true);
    soundEngine.success();
    emitNexoEvent({ type: 'MISSION_COMPLETED' });
    setCompletionDialog('completed');
  };

  const handleJumpToTask = (hint: 'inventory' | 'wire' | 'code' | 'run') => {
    setCompletionDialog(null);
    if (hint === 'code' && requiresCode) {
      setRightOpen(true);
      setRightTab('code');
    } else if (hint === 'wire') {
      setTool('wire');
      triggerCamera('overview');
    } else if (hint === 'run') {
      setBottomOpen(true);
      setRunning(true);
      if (requiresCode && !codeRan) handleRunCode();
    } else {
      setLeftOpen(true);
    }
  };

  // Actions
  const handleAddComponent = (typeId: ComponentTypeId) => {
    const spec = COMPONENT_CATALOG[typeId];
    if (!spec) return;
    if (!spec.placeable) {
      if (typeId.startsWith('wire_')) {
        setTool('wire');
        soundEngine.click();
      } else if (typeId === 'oscilloscope') {
        setBottomOpen(true);
        setBottomTab('scope');
      }
      return;
    }
    soundEngine.click();
    const count = components.filter((c) => c.typeId === typeId).length;
    const angle = (components.length * 0.7) % (Math.PI * 2);
    const offsetX = typeId === 'breadboard' ? 0 : Math.cos(angle) * (1.1 + (count % 3) * 0.6);
    const offsetZ = typeId === 'breadboard' ? 0.25 : Math.sin(angle) * 0.65;
    const nextComp: PlacedComponent = {
      instanceId: `${typeId}-${Date.now().toString(36).slice(-4)}`,
      typeId,
      label: `${spec.shortName}${count > 0 ? ` ${count + 1}` : ''}`,
      position: [Number(offsetX.toFixed(2)), typeId.startsWith('led_') || typeId.startsWith('resistor_') ? 0.22 : 0, Number(offsetZ.toFixed(2))],
      rotationY: 0,
      resistanceOhms: spec.defaultResistance,
      voltageSource: spec.voltageOutput,
      switchClosed: false,
      buttonPressed: false,
      potPosition: 0.5,
      sensorValue: 0.55,
      digitalSensorHigh: false,
    };
    history.pushHistory({ components, wires });
    setHasInteracted(true);
    setComponents((prev) => [...prev, nextComp]);
    setSelectedComponentId(nextComp.instanceId);
    setSelectedWireId(null);
    setRightOpen(true);
    if (guidanceMode === 'free') setRightTab('inspector');

    // Context-aware NEXO reaction: coach politely if student picks a different component in Guided Mode
    if (guidanceMode === 'guided' && currentNexoStep?.phase === 'COMPONENT_SELECTION' && currentNexoStep.targetTypeId) {
      if (typeId !== currentNexoStep.targetTypeId) {
        const expectedSpec = COMPONENT_CATALOG[currentNexoStep.targetTypeId as ComponentTypeId];
        const msg =
          currentNexoStep.wrongPartNote ??
          `You selected ${spec.shortName}. For this step we need ${expectedSpec?.shortName ?? currentNexoStep.targetTypeId}.`;
        setNexoCustomMsg(msg);
        soundEngine.error();
        setNexoHighlightId(`component-${currentNexoStep.targetTypeId}`);
        nexoSeqRef.current += 1;
        setNexoCommand({
          id: nexoSeqRef.current,
          anchorId: `component-${currentNexoStep.targetTypeId}`,
          side: 'right',
          gesture: 'warn',
          mood: 'warning',
          speech: null,
          highlightAnchorId: `component-${currentNexoStep.targetTypeId}`,
        });
      } else {
        setNexoCustomMsg(null);
        // After selection, fly NEXO smoothly toward the 3D workbench where the part sits!
        nexoSeqRef.current += 1;
        setNexoCommand({
          id: nexoSeqRef.current,
          anchorId: null,
          screenTarget: nexoProjectorRef.current?.(nextComp.instanceId, typeId) ?? null,
          gesture: 'confirm',
          mood: 'happy',
          speech: null,
        });
      }
    } else if (guidanceMode === 'guided' && activeStep?.highlightInventoryId) {
      const accepted = resolveStepAcceptedTypes(activeStep);
      const isCompatible = accepted.length > 0 ? accepted.includes(typeId) : typeId === activeStep.highlightInventoryId;
      if (!isCompatible) {
        const expectedSpec = COMPONENT_CATALOG[activeStep.highlightInventoryId];
        emitNexoEvent({
          type: 'WRONG_COMPONENT_SELECTED',
          componentName: spec.shortName,
          expectedComponentName: expectedSpec?.shortName ?? activeStep.highlightInventoryId,
          targetAnchorId: `component-${activeStep.highlightInventoryId}`,
        });
      }
      // Valid compatible placements are acknowledged cleanly by the state-aware step effect (exact live count X/Y)
    }
  };

  const handleTerminalClick = (instanceId: string, terminalId: string) => {
    if (tool === 'probe') {
      soundEngine.click();
      if (!multimeterRaw.redTarget || (multimeterRaw.redTarget && multimeterRaw.blackTarget)) {
        setMultimeterRaw((prev) => ({
          ...prev,
          redTarget: { instanceId, terminalId },
          blackTarget: undefined,
        }));
      } else {
        setMultimeterRaw((prev) => ({ ...prev, blackTarget: { instanceId, terminalId } }));
        setMultimeterReadCount((c) => c + 1);
        soundEngine.beep();
        if (guidanceMode === 'guided') emitNexoEvent({ type: 'MULTIMETER_USED' });
      }
      setBottomOpen(true);
      setBottomTab('telemetry');
      return;
    }

    // Two-point wiring works in Wire tool (or directly if student clicks terminal)
    if (!pendingWireStart) {
      const comp = components.find((c) => c.instanceId === instanceId);
      const term = comp && COMPONENT_CATALOG[comp.typeId]?.terminals.find((t) => t.id === terminalId);
      setTool('wire');
      setPendingWireStart({ instanceId, terminalId });
      if (guidanceMode === 'guided') {
        emitNexoEvent({ type: 'WIRE_START_SELECTED', terminalLabel: term?.label });
      }
      soundEngine.click();
      return;
    }
    if (pendingWireStart.instanceId === instanceId && pendingWireStart.terminalId === terminalId) {
      setPendingWireStart(null);
      return;
    }

    const check = validateWireConnection(
      components,
      wires,
      pendingWireStart.instanceId,
      pendingWireStart.terminalId,
      instanceId,
      terminalId
    );
    showWireToast(check.severity, check.message);
    if (!check.valid) {
      soundEngine.error();
      setPendingWireStart(null);
      emitNexoEvent({ type: 'WRONG_CONNECTION', errorMessage: check.message });
      return;
    }

    history.pushHistory({ components, wires });
    const newWire: WireConnection = {
      id: `w-${Date.now().toString(36).slice(-5)}`,
      fromInstanceId: pendingWireStart.instanceId,
      fromTerminalId: pendingWireStart.terminalId,
      toInstanceId: instanceId,
      toTerminalId: terminalId,
      color: wireColor,
      wireType: 'wire_mm',
    };
    setWires((prev) => [...prev, newWire]);
    setPendingWireStart(null);
    const fromCompObj = components.find((c) => c.instanceId === pendingWireStart.instanceId);
    const toCompObj = components.find((c) => c.instanceId === instanceId);
    const guidedDiag =
      fromCompObj && toCompObj
        ? diagnoseWrongConnection(fromCompObj, pendingWireStart.terminalId, toCompObj, terminalId, wiringEval.nextPending)
        : null;

    if (check.severity === 'warning') {
      soundEngine.error();
      const msg = guidedDiag ?? check.message;
      showWireToast('warning', msg);
      if (guidanceMode === 'guided') {
        setNexoCustomMsg(msg);
        setNexoPointerGuide((g) => (g ? { ...g, tone: 'error' } : g));
      } else {
        emitNexoEvent({ type: 'WRONG_CONNECTION', errorMessage: msg });
      }
    } else if (nexoProjectScript && guidanceMode === 'guided') {
      const diag = diagnoseWrongWire(newWire, currentNexoStep, components);
      if (diag.wrong && diag.message) {
        soundEngine.error();
        setNexoCustomMsg(diag.message);
        const conn = currentNexoStep?.expectedConnection;
        if (conn) {
          const fromPt = nexoProjectorRef.current?.(null, conn.fromTypeId, conn.fromTerminalId);
          const toPt = nexoProjectorRef.current?.(null, conn.toTypeId, conn.toTerminalId);
          if (fromPt && toPt) setNexoPointerGuide({ from: fromPt, to: toPt, tone: 'error' });
        }
      } else {
        soundEngine.snapWire();
        setNexoCustomMsg(null);
      }
    } else if (guidedDiag && guidanceMode === 'guided') {
      soundEngine.error();
      showWireToast('warning', guidedDiag);
      setNexoCustomMsg(guidedDiag);
    } else {
      soundEngine.snapWire();
      if (guidanceMode === 'guided') {
        setNexoCustomMsg(null);
        emitNexoEvent({ type: 'WIRE_CONNECTED' });
      }
    }
  };

  const handleRunCode = () => {
    const runner = new FirmwareRunner(detectedBoard, codeLanguage, (pin) => mcuVoltageRef.current[pin] ?? 0);
    runnerRef.current = runner;
    const state = runner.compileAndStart(code);
    setMcuState(state);
    if (state.compiled) {
      setCodeRan(true);
      setRunning(true);
      soundEngine.success();
      if (guidanceMode === 'guided') emitNexoEvent({ type: 'CODE_EXECUTED' });
    } else {
      soundEngine.error();
      emitNexoEvent({ type: 'CODE_FAILED', errorMessage: state.compileError ?? undefined });
    }
  };

  const handleStopAll = () => {
    setRunning(false);
    if (runnerRef.current) {
      setMcuState(runnerRef.current.stop());
    }
  };

  const handleResetScene = () => {
    setRunning(false);
    if (runnerRef.current) setMcuState(runnerRef.current.reset());
    setComponents(initialComponents.map((c) => ({ ...c })));
    setWires(initialWires.map((w) => ({ ...w })));
    setPendingWireStart(null);
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setCode(defaultCode);
    setCodeLanguage(detectFirmwareLanguage(defaultCode, detectedBoard));
    setCodeRan(false);
    setStepIdx(0);
    setManualAckMap({});
    setNexoStepIdx(0);
    setNexoIntroAck(false);
    setNexoPaused(false);
    setNexoCustomMsg(null);
    setNexoPointerGuide(null);
    setNexoWaypoints(null);
    setJustValidated(false);
    setIsValidating(false);
    setRepairedFault(false);
    setMultimeterReadCount(0);
    lastNexoSpeechKeyRef.current = '';
    soundEngine.click();
  };

  const handleRepairWire = (wireId: string) => {
    setWires((prev) => prev.map((w) => (w.id === wireId ? { ...w, broken: false } : w)));
    setRepairedFault(true);
    setRunning(true);
    soundEngine.success();
    emitNexoEvent({ type: 'FAULT_REPAIRED' });
  };

  const handleMoveComponent = (instanceId: string, pos: [number, number, number]) => {
    setComponents((prev) => prev.map((c) => (c.instanceId === instanceId ? { ...c, position: pos } : c)));
  };

  const handleRotateComponent = (instanceId: string) => {
    history.pushHistory({ components, wires });
    setComponents((prev) =>
      prev.map((c) => (c.instanceId === instanceId ? { ...c, rotationY: c.rotationY + Math.PI / 2 } : c))
    );
    soundEngine.click();
  };

  const handleRemoveComponent = (instanceId: string) => {
    history.pushHistory({ components, wires });
    const removedWires = wires.filter((w) => w.fromInstanceId === instanceId || w.toInstanceId === instanceId).length;
    setComponents((prev) => prev.filter((c) => c.instanceId !== instanceId));
    setWires((prev) => prev.filter((w) => w.fromInstanceId !== instanceId && w.toInstanceId !== instanceId));
    if (selectedComponentId === instanceId) setSelectedComponentId(null);
    if (removedWires > 0) showWireToast('ok', `Removed component and ${removedWires} connected wire(s).`);
    // Allow state-aware NEXO guidance to recalculate live counts after removal
    lastNexoSpeechKeyRef.current = '';
    soundEngine.click();
  };

  const handleChangeWireColor = (wireId: string, color: string) => {
    history.pushHistory({ components, wires });
    setWires((prev) => prev.map((w) => (w.id === wireId ? { ...w, color } : w)));
    soundEngine.click();
  };

  const handleRemoveWire = (wireId: string) => {
    history.pushHistory({ components, wires });
    setWires((prev) => prev.filter((w) => w.id !== wireId));
    if (selectedWireId === wireId) setSelectedWireId(null);
    soundEngine.click();
  };

  const handleUndo = () => {
    const snap = history.undo();
    if (!snap) return;
    setComponents(snap.components);
    setWires(snap.wires);
    setPendingWireStart(null);
    soundEngine.click();
  };

  const handleRedo = () => {
    const snap = history.redo();
    if (!snap) return;
    setComponents(snap.components);
    setWires(snap.wires);
    setPendingWireStart(null);
    soundEngine.click();
  };

  const handleResetWires = () => {
    if (wires.length === 0) return;
    history.pushHistory({ components, wires });
    setWires([]);
    setSelectedWireId(null);
    setPendingWireStart(null);
    showWireToast('ok', 'All jumper wires cleared. Press Undo to restore.');
    soundEngine.click();
  };

  const handleSave = () => {
    if (!onSaveWorkbench) return;
    onSaveWorkbench({ components, wires, code });
    setSaveNotice(true);
    soundEngine.click();
    window.setTimeout(() => setSaveNotice(false), 1600);
  };

  // Flush workbench state, embedded snapshot, and granular progress synchronously before leaving
  const handleExitBack = () => {
    try {
      if (snapshotTimerRef.current !== null) {
        window.clearTimeout(snapshotTimerRef.current);
        snapshotTimerRef.current = null;
      }
      if (onSaveWorkbench) {
        onSaveWorkbench({ components, wires, code });
      }
      if (onStateSnapshot) {
        onStateSnapshot({
          components,
          wires,
          code,
          simResults: {
            valid: sim.valid,
            running: sim.running,
            sourceVoltage: sim.sourceVoltage,
            totalCurrentMa: sim.totalCurrentMa,
            totalPowerMw: sim.totalPowerMw,
            equivalentResistanceOhms: sim.equivalentResistanceOhms,
            shortCircuitDetected: sim.shortCircuitDetected,
            openCircuitDetected: sim.openCircuitDetected,
            errors: sim.errors,
            warnings: sim.warnings,
          },
          serialLines: mcuState.serialLines.slice(-120),
          validationResults: rules,
          nexoState: currentNexoStep
            ? {
                stepId: currentNexoStep.id,
                stepIdx: nexoStepIdx,
                phase: currentNexoStep.phase,
                paused: nexoPaused,
                completedStepIds: nexoCompletedStepIds,
                hintsUsed: nexoHintsUsed,
              }
            : {},
          buildMode: guidanceMode,
        });
      }
      if (isTrackedLab && activeEntityId && onSaveLabProgress) {
        const summary = rules.map((r) => ({ id: r.id, label: r.label, passed: r.passed, detail: r.detail }));
        const effectiveCompletedSteps = nexoProjectScript ? nexoCompletedStepIds : completedStepIds;
        const effectivePendingSteps = nexoProjectScript
          ? nexoProjectScript.filter((s) => !nexoCompletedStepIds.includes(s.id)).map((s) => s.id)
          : pendingStepIds;
        const failedVals = labEval?.failedValidations.map((r) => ({ id: r.id, label: r.label, detail: r.detail })) ?? [];
        const safeSaveStatus: LabCompletionStatus = isCompletedState
          ? 'COMPLETED'
          : labStatus === 'COMPLETED'
            ? 'READY_TO_COMPLETE'
            : labStatus;
        onSaveLabProgress({
          labId: activeEntityId,
          kind: mode === 'project' ? 'project' : mode === 'environment' ? 'environment' : 'practical',
          moduleId: moduleId ?? 'module-01',
          lessonId: lessonId ?? practical?.lessonId,
          status: safeSaveStatus,
          completedSteps: effectiveCompletedSteps,
          pendingSteps: effectivePendingSteps,
          failedValidations: failedVals,
          validationSummary: summary,
          percent: progressPercent,
          buildMode: mode === 'project' && showModeChooser ? undefined : guidanceMode,
          nexoState:
            nexoProjectScript && currentNexoStep
              ? {
                  stepId: currentNexoStep.id,
                  stepIdx: nexoStepIdx,
                  phase: currentNexoStep.phase,
                  paused: nexoPaused,
                  completedStepIds: nexoCompletedStepIds,
                  hintsUsed: nexoHintsUsed,
                  updatedAt: new Date().toISOString(),
                }
              : undefined,
          updatedAt: new Date().toISOString(),
          completedAt:
            safeSaveStatus === 'COMPLETED' ? labProgressRecord?.completedAt ?? new Date().toISOString() : undefined,
        });
      }
    } catch {
      // Never block back navigation on persistence errors
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsFullscreen(false);
    setCompletionDialog(null);
    onBack();
  };

  const useModuleSubCats =
    moduleId === 'module-03' ||
    moduleId === 'module-04' ||
    moduleId === 'module-05' ||
    moduleId === 'module-06' ||
    moduleId === 'module-07' ||
    moduleId === 'module-08' ||
    moduleId === 'module-09' ||
    moduleId === 'module-10' ||
    moduleId === 'module-11' ||
    moduleId === 'module-12' ||
    moduleId === 'module-13';
  const inventoryFilterChips = useMemo(() => {
    if (useModuleSubCats && moduleId) {
      return getCategoriesForModule(moduleId).filter((cat) =>
        availableInventory.some((id) => getAssetEntry(id)?.subCategory === cat.id)
      );
    }
    return COMPONENT_CATEGORIES.filter((cat) =>
      availableInventory.some((id) => COMPONENT_CATALOG[id]?.category === cat.id)
    );
  }, [useModuleSubCats, moduleId, availableInventory]);
  invFilterIdsRef.current = useMemo(() => new Set(inventoryFilterChips.map((c) => c.id)), [inventoryFilterChips]);

  const filteredInventory = useMemo(() => {
    return availableInventory
      .map((id) => COMPONENT_CATALOG[id])
      .filter((spec) => {
        if (!spec) return false;
        if (invCategory !== 'all') {
          if (useModuleSubCats) {
            const entry = getAssetEntry(spec.id);
            if (entry?.subCategory !== invCategory) return false;
          } else if (spec.category !== invCategory) {
            return false;
          }
        }
        if (invSearch.trim()) {
          const q = invSearch.toLowerCase();
          const entry = getAssetEntry(spec.id);
          return (
            spec.name.toLowerCase().includes(q) ||
            spec.summary.toLowerCase().includes(q) ||
            (entry?.tags.some((t) => t.toLowerCase().includes(q)) ?? false)
          );
        }
        return true;
      });
  }, [availableInventory, invCategory, invSearch, useModuleSubCats]);

  const selectedComponent = components.find((c) => c.instanceId === selectedComponentId) ?? null;
  const selectedWire = wires.find((w) => w.id === selectedWireId) ?? null;
  const brokenWires = wires.filter((w) => w.broken);

  // Derive PWM duty cycle for live Oscilloscope view
  const scopePwmDuty = useMemo(() => {
    const vals = Object.values(mcuState.pinPwm);
    if (vals.length > 0) return Math.round((vals[0] / 255) * 100);
    if (running && components.some((c) => c.typeId.startsWith('led_'))) return 100;
    return 0;
  }, [mcuState.pinPwm, running, components]);

  // Build projected 2D pin callout targets for active guided step (cyan for Mini Project NEXO!)
  const guidedPinTargets: GuidedPinTarget[] = useMemo(() => {
    if (!showPinsForStep || guidanceMode !== 'guided') return [];
    const out: GuidedPinTarget[] = [];

    if (nexoProjectScript && currentNexoStep?.expectedConnection) {
      const conn = currentNexoStep.expectedConnection;
      const fromComp = components.find((c) => c.typeId === conn.fromTypeId);
      const toComp = components.find((c) => c.typeId === conn.toTypeId);
      if (fromComp) {
        out.push({
          instanceId: fromComp.instanceId,
          terminalId: conn.fromTerminalId,
          label: conn.fromLabel,
          tone: 'cyan',
        });
      }
      if (toComp) {
        out.push({
          instanceId: toComp.instanceId,
          terminalId: conn.toTerminalId,
          label: conn.toLabel,
          tone: 'cyan',
        });
      }
      return out;
    }

    // Global guided wiring plan: highlight exact source & destination terminals for next pending link
    const pending = wiringEval.nextPending;
    if (pending && pending.fromInstanceId && pending.toInstanceId) {
      out.push({
        instanceId: pending.fromInstanceId,
        terminalId: pending.fromTerminalId,
        label: pending.fromTerminalLabel,
        tone: 'cyan',
      });
      out.push({
        instanceId: pending.toInstanceId,
        terminalId: pending.toTerminalId,
        label: pending.toTerminalLabel,
        tone: 'cyan',
      });
      return out;
    }

    if (!activeStep) return [];
    const targetComp =
      (activeStep.targetInstanceId && components.find((c) => c.instanceId === activeStep.targetInstanceId)) ||
      (activeStep.targetTypeId && components.find((c) => c.typeId === activeStep.targetTypeId)) ||
      null;
    if (pendingWireStart) {
      const comp = components.find((c) => c.instanceId === pendingWireStart.instanceId);
      const term = comp && COMPONENT_CATALOG[comp.typeId]?.terminals.find((t) => t.id === pendingWireStart.terminalId);
      if (comp && term) {
        out.push({ instanceId: comp.instanceId, terminalId: term.id, label: term.label });
      }
    }
    if (targetComp) {
      const spec = COMPONENT_CATALOG[targetComp.typeId];
      const preferred =
        spec?.terminals.find((t) => t.role === 'gpio' || t.role === 'pwm' || t.role === 'signal' || t.role === 'anode') ??
        spec?.terminals[0];
      if (preferred && !out.some((o) => o.instanceId === targetComp.instanceId && o.terminalId === preferred.id)) {
        out.push({ instanceId: targetComp.instanceId, terminalId: preferred.id, label: preferred.label });
      }
    }
    return out;
  }, [nexoProjectScript, currentNexoStep, wiringEval.nextPending, activeStep, showPinsForStep, guidanceMode, components, pendingWireStart]);

  const tryItSensor =
    selectedComponent &&
    (selectedComponent.typeId === 'potentiometer' ||
      selectedComponent.typeId === 'analog_sensor' ||
      selectedComponent.typeId === 'dht11_sensor' ||
      selectedComponent.typeId === 'hc_sr04')
      ? selectedComponent
      : null;

  const execStatus = sim.shortCircuitDetected || sim.errors.length > 0
    ? { label: 'Fault', cls: 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]' }
    : running
      ? { label: 'Running', cls: 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]' }
      : { label: 'Standby', cls: 'border-[#DCDCD6] bg-[#FAFAF8] text-[#5C5C58]' };

  return (
    <div
      ref={workbenchRootRef}
      className={`flex flex-col overflow-hidden bg-[#F6F6F4] text-[#141414] ${
        isFullscreen ? 'fixed inset-0 z-40 h-screen w-screen' : embedded ? 'h-full' : 'h-screen'
      }`}
    >
      {/* Compact Engineering Top / Secondary Toolbar */}
      <header className="relative z-30 flex min-h-11 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[#DCDCD6] bg-white px-3 py-1">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleExitBack();
            }}
            title={
              embedded
                ? 'Save simulator state and return to Project Overview'
                : mode === 'practical'
                  ? 'Save progress and return to Lesson'
                  : mode === 'project'
                    ? 'Save progress and return to Project Overview'
                    : mode === 'environment'
                      ? 'Save progress and return to Common Labs'
                      : 'Save and go back'
            }
            className="relative z-10 -ml-1.5 flex cursor-pointer items-center gap-1.5 px-1.5 py-1 text-[11.5px] font-medium text-[#5C5C58] hover:text-[#141414] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {embedded ? 'Back to Overview' : mode === 'practical' ? 'Back to Lesson' : 'Back'}
          </button>
          <span className="h-4 w-px bg-[#DCDCD6] shrink-0" />

          {mode === 'project' && (
            <button
              type="button"
              onClick={() => {
                setLeftOpen((o) => !o);
                soundEngine.click();
              }}
              className={`flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                leftOpen
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#141414] hover:border-[#141414]'
              }`}
              title="Open or close component inventory drawer"
            >
              <Boxes className="h-3.5 w-3.5" />
              Inventory
              <span className={`font-mono text-[10px] tabular-nums ${leftOpen ? 'text-white/75' : 'text-[#5C5C58]'}`}>
                {availableInventory.length}
              </span>
            </button>
          )}

          {!embedded && (
            <>
              <span className="hidden md:inline text-[11px] font-medium text-[#5C5C58] whitespace-nowrap shrink-0">{moduleLabel}</span>
              <span className="hidden md:inline text-[#C2C2BA]">/</span>
              <h1 className="truncate text-[13px] font-semibold text-[#141414]">{title}</h1>
            </>
          )}

          {(nexoProjectScript || activeSteps.length > 0) && guidanceMode === 'guided' && !showModeChooser && (
            <span className="hidden sm:inline-block font-mono text-[10.5px] tabular-nums text-[#5C5C58] whitespace-nowrap shrink-0">
              {nexoProjectScript
                ? `Step ${nexoStepIdx + 1}/${nexoProjectScript.length}`
                : `Step ${stepIdx + 1}/${activeSteps.length}`}
            </span>
          )}

          {isTrackedLab && (
            <button
              type="button"
              onClick={handleVerifyAndComplete}
              className={`hidden xl:inline-flex items-center gap-1 text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${
                labStatus === 'COMPLETED'
                  ? 'text-[#1D6E48]'
                  : labStatus === 'READY_TO_COMPLETE'
                    ? 'text-[#855B14]'
                    : 'text-[#5C5C58] hover:text-[#141414]'
              }`}
              title="View completion status & validation summary"
            >
              {labStatus === 'COMPLETED' && <CheckCircle2 className="h-3 w-3" />}
              <span className="tabular-nums">
                {labStatus === 'COMPLETED'
                  ? 'Completed · 100%'
                  : labStatus === 'READY_TO_COMPLETE'
                    ? `Ready · ${progressPercent}%`
                    : labStatus === 'VALIDATING'
                      ? 'Validating…'
                      : labStatus === 'IN_PROGRESS'
                        ? `${progressPercent}% complete`
                        : 'Not started'}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(mode === 'practical' || (mode === 'project' && activeSteps.length > 0)) && (
            <div className="flex items-center border border-[#DCDCD6] bg-[#F6F6F4] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setShowModeChooser(false);
                  setGuidanceMode('guided');
                  setRightTab('guide');
                  setRightOpen(true);
                }}
                className={`px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                  guidanceMode === 'guided' ? 'bg-white text-[#141414] shadow-xs' : 'text-[#5C5C58] hover:text-[#141414]'
                }`}
              >
                Guided Build
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowModeChooser(false);
                  setGuidanceMode('free');
                  setNexoHighlightId(null);
                  emitNexoEvent({ type: 'RETURN_IDLE' });
                }}
                className={`px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                  guidanceMode === 'free' ? 'bg-white text-[#141414] shadow-xs' : 'text-[#5C5C58] hover:text-[#141414]'
                }`}
              >
                Free Build
              </button>
            </div>
          )}

          {isTrackedLab && (
            <button
              type="button"
              ref={(el) => nexoAnchorsRef.current.registerAnchor('verify-button', el)}
              disabled={isValidating}
              onClick={handleVerifyAndComplete}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60 disabled:cursor-wait ${
                allRulesPassed || isCompletedState
                  ? 'bg-[#1D6E48] text-white hover:bg-[#175B3B]'
                  : 'bg-[#141414] text-white hover:bg-[#2E2E2E]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompletedState
                ? 'View Summary'
                : mode === 'project'
                  ? 'Verify Project'
                  : 'Complete Lab'}
            </button>
          )}

          {onCaptureScreenshot && (
            <button
              type="button"
              onClick={() => {
                const dataUrl = screenshotCaptureRef.current?.();
                if (dataUrl) onCaptureScreenshot(dataUrl);
              }}
              className="hidden sm:flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414] whitespace-nowrap"
              title="Capture 3D simulator screenshot as project evidence"
            >
              <Camera className="h-3.5 w-3.5" />
              Capture
            </button>
          )}

          {onSaveWorkbench && !embedded && (
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:bg-[#EEEEEB] whitespace-nowrap"
              title="Save workbench layout & sketch"
            >
              <Save className="h-3 w-3" />
              {saveNotice ? 'Saved' : 'Save'}
            </button>
          )}

          <button
            type="button"
            onClick={handleResetScene}
            className="hidden sm:flex items-center gap-1 border border-[#DCDCD6] bg-white px-2 py-1 text-[11px] font-medium text-[#5C5C58] hover:border-[#141414] hover:text-[#141414] whitespace-nowrap"
            title="Reset bench to initial preset"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen workspace' : 'Fullscreen workspace'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen workspace'}
            className="border border-[#DCDCD6] bg-white p-1.5 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.muted = !muted;
              setMuted(soundEngine.muted);
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="border border-[#DCDCD6] bg-white p-1.5 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      {/* Main Workbench Area (Relative container supports slide-in Inventory drawer in Mini Project mode) */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* LEFT: Collapsible Component Inventory (Slide-in drawer in Mini Project mode, docked rail in Practical labs) */}
        <aside
          ref={(el) => nexoAnchorsRef.current.registerAnchor('inventory', el)}
          className={
            mode === 'project'
              ? leftOpen
                ? 'absolute inset-y-0 left-0 z-20 flex w-[320px] max-w-[85vw] flex-col border-r border-[#C2C2BA] bg-white shadow-xl cp-drawer-left'
                : 'hidden'
              : `flex shrink-0 flex-col border-r border-[#DCDCD6] bg-white transition-all duration-150 ${
                  leftOpen ? 'w-[252px]' : 'w-9'
                }`
          }
        >
          {leftOpen ? (
            <>
              <div className="flex items-center justify-between border-b border-[#DCDCD6] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-[#141414]">Component Inventory</div>
                  <div className="font-mono text-[10px] text-[#5C5C58] tabular-nums">
                    {filteredInventory.length} of {availableInventory.length} parts · Click Place to add
                  </div>
                </div>
                <button
                  onClick={() => setLeftOpen(false)}
                  aria-label="Collapse inventory"
                  className="p-0.5 text-[#5C5C58] hover:text-[#141414]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
              <div className="border-b border-[#EEEEEB] p-2.5 space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-[#8E8E88]" />
                  <input
                    ref={(el) => nexoAnchorsRef.current.registerAnchor('search', el)}
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Search parts..."
                    className="w-full border border-[#DCDCD6] bg-[#FAFAF8] py-1.5 pl-7 pr-2 text-[11.5px] text-[#141414] placeholder:text-[#8E8E88] focus:border-[#141414] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => setInvCategory('all')}
                    className={`px-1.5 py-0.5 text-[10px] font-medium ${
                      invCategory === 'all' ? 'bg-[#141414] text-white' : 'bg-[#EEEEEB] text-[#5C5C58] hover:text-[#141414]'
                    }`}
                  >
                    All
                  </button>
                  {inventoryFilterChips.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setInvCategory(cat.id as ComponentCategory | InventorySubCategory)}
                      className={`px-1.5 py-0.5 text-[10px] font-medium ${
                        invCategory === cat.id ? 'bg-[#141414] text-white' : 'bg-[#EEEEEB] text-[#5C5C58] hover:text-[#141414]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
              <div onScroll={clearInvHover} className="cp-scroll flex-1 overflow-y-auto divide-y divide-[#EEEEEB]">
                {filteredInventory.map((spec) => {
                  const usedCount = components.filter((c) => c.typeId === spec.id).length;
                  const entry = getAssetEntry(spec.id);
                  const maxQty = entry?.stockQty ?? spec.defaultQty;
                  const compat = checkComponentCompatibility(spec.id, components);
                  const hasCompatError = compat.some((i) => i.severity === 'error');
                  const hasCompatWarn = compat.some((i) => i.severity === 'warning');
                  const cardAnchorKey = `component-${spec.id}`;
                  const isHighlighted = activeStep?.highlightInventoryId === spec.id || nexoHighlightId === cardAnchorKey;
                  return (
                    <div
                      key={spec.id}
                      ref={(el) => nexoAnchorsRef.current.registerAnchor(cardAnchorKey, el)}
                      draggable={spec.placeable}
                      onDragStart={(e) => {
                        if (!spec.placeable) return;
                        clearInvHover();
                        e.dataTransfer.setData('application/x-cp-component', spec.id);
                        e.dataTransfer.setData('text/plain', spec.id);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onMouseEnter={(e) => {
                        const { clientX, clientY } = e;
                        clearInvHover();
                        invHoverTimerRef.current = window.setTimeout(() => {
                          setHoveredInv({ typeId: spec.id, x: clientX, y: clientY });
                        }, 180);
                      }}
                      onMouseLeave={clearInvHover}
                      className={`flex items-center gap-2 px-2.5 py-2 transition-colors ${
                        spec.placeable ? 'cursor-grab active:cursor-grabbing' : ''
                      } ${isHighlighted ? 'bg-[#EAF8FE] ring-1 ring-inset ring-[#1EC8FF]' : 'hover:bg-[#FAFAF8]'}`}
                    >
                      <button
                        onClick={() => handleAddComponent(spec.id)}
                        className="flex flex-1 items-center gap-2.5 text-left min-w-0"
                        title={`Add ${spec.name} to bench`}
                      >
                        <ComponentThumbnail typeId={spec.id} alt={spec.shortName} className="h-10 w-13" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[11px] font-semibold text-[#141414]">{spec.shortName}</span>
                            <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[#5C5C58]">
                              {spec.placeable ? `${Math.max(0, maxQty - usedCount)}/${maxQty}` : 'Tool'}
                            </span>
                          </div>
                          <div className="mt-0.5 line-clamp-2 text-[9.5px] leading-snug text-[#5C5C58]">{spec.summary}</div>
                          {(entry?.operatingVoltage || hasCompatError || hasCompatWarn || entry?.hasExplodedView) && (
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[8.5px]">
                              {entry?.operatingVoltage && (
                                <span className="text-[#8E8E88]">
                                  {entry.operatingVoltage.min === entry.operatingVoltage.max
                                    ? `${entry.operatingVoltage.recommended}V`
                                    : `${entry.operatingVoltage.min}–${entry.operatingVoltage.max}V`}
                                </span>
                              )}
                              {entry?.hasExplodedView && (
                                <span className="text-[#0284C7]">Exploded 3D</span>
                              )}
                              {(hasCompatError || hasCompatWarn) && (
                                <span
                                  className={hasCompatError ? 'text-[#B42318]' : 'text-[#8C6D14]'}
                                  title={compat.map((i) => i.title).join(' · ')}
                                >
                                  {hasCompatError ? 'Needs driver' : 'Check voltage'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {mode === 'project' && (
                          <button
                            type="button"
                            onClick={() => handleAddComponent(spec.id)}
                            className="border border-[#141414] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#141414] transition-colors hover:bg-[#141414] hover:text-white"
                          >
                            {spec.placeable ? 'Place' : 'Use'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInspectTypeId(spec.id)}
                          title={`Inspect ${spec.name}`}
                          aria-label={`Inspect ${spec.name}`}
                          className="shrink-0 p-1 text-[#8E8E88] hover:bg-[#EEEEEB] hover:text-[#141414]"
                        >
                          <Info className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredInventory.length === 0 && (
                  <div className="p-4 text-center text-[11px] text-[#8E8E88]">No components match your filter.</div>
                )}
              </div>
            </>
          ) : (
            <button
              onClick={() => setLeftOpen(true)}
              aria-label="Expand inventory"
              className="flex h-full w-full items-center justify-center text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </aside>

        {/* CENTER: Structured Non-Overlapping Workspace (Toolbar -> Viewport -> Status/Control Bar) */}
        <main
          ref={(el) => nexoAnchorsRef.current.registerAnchor('workbench', el)}
          className="flex flex-1 min-w-0 flex-col overflow-hidden bg-[#F0F0EC]"
        >
          {/* Row 1: Unified Responsive Workspace Toolbar (zero absolute overlap at any viewport width) */}
          <WorkspaceToolbar>
            {/* Left Group: Interactive Tools (3D View only) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {workspaceView === '3d' ? (
                <>
                  <ToolbarGroup label="Workbench tools">
                    <button
                      type="button"
                      onClick={() => {
                        setTool('select');
                        setPendingWireStart(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        tool === 'select' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                      }`}
                    >
                      <MousePointer2 className="h-3.5 w-3.5" />
                      <span>Select</span>
                    </button>
                    <button
                      type="button"
                      ref={(el) => nexoAnchorsRef.current.registerAnchor('wire-tool', el)}
                      onClick={() => {
                        setTool('wire');
                        if (guidanceMode === 'guided') emitNexoEvent({ type: 'WIRE_TOOL_SELECTED' });
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        tool === 'wire' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                      }`}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>Wire</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTool('probe');
                        setPendingWireStart(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        tool === 'probe' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                      }`}
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      <span>Probe</span>
                    </button>

                    {tool === 'wire' && (
                      <>
                        <ToolbarDivider />
                        <div className="flex items-center gap-1 px-1">
                          {wiringPlan.colorPresets.slice(0, 6).map((preset) => (
                            <button
                              key={preset.value}
                              type="button"
                              onClick={() => setWireColor(preset.value)}
                              title={preset.name}
                              className={`h-4 w-4 border ${wireColor === preset.value ? 'border-[#141414] ring-1 ring-[#141414]' : 'border-black/20'}`}
                              style={{ backgroundColor: preset.value }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </ToolbarGroup>

                  <ToolbarGroup label="Edit history">
                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={!history.canUndo}
                      title="Undo"
                      aria-label="Undo"
                      className="p-1 text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414] disabled:opacity-35"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRedo}
                      disabled={!history.canRedo}
                      title="Redo"
                      aria-label="Redo"
                      className="p-1 text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414] disabled:opacity-35"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                    </button>
                    {wires.length > 0 && (
                      <>
                        <ToolbarDivider />
                        <button
                          type="button"
                          onClick={handleResetWires}
                          title="Clear all wires"
                          className="px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap text-[#5C5C58] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                        >
                          Clear wires
                        </button>
                      </>
                    )}
                  </ToolbarGroup>
                </>
              ) : (
                <span className="px-1 text-[11px] font-medium text-[#5C5C58] whitespace-nowrap">
                  {workspaceView === 'schematic' ? 'Circuit Schematic' : 'Connection Guide'}
                </span>
              )}
            </div>

            {/* Center Group: Global Workspace View Switcher */}
            <ToolbarGroup label="Workspace view">
              <button
                type="button"
                onClick={() => setWorkspaceView('3d')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  workspaceView === '3d' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                }`}
              >
                <Boxes className="h-3.5 w-3.5" />
                <span>3D</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceView('schematic')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  workspaceView === 'schematic' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Schematic</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceView('connections')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  workspaceView === 'connections' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                <span>
                  Connections{wiringEval.totalCount > 0 ? ` (${wiringEval.completedCount}/${wiringEval.totalCount})` : ''}
                </span>
              </button>
            </ToolbarGroup>

            {/* Right Group: Camera & Presentation Controls (3D View only) */}
            {workspaceView === '3d' && (
              <ToolbarGroup label="Camera and display">
                {([
                  ['iso', 'Iso'],
                  ['top', 'Top'],
                  ['closeup', 'Close'],
                ] as Array<[CameraPresetKey, string]>).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => triggerCamera(key)}
                    className={`px-2 py-1 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                      cameraPreset === key ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <ToolbarDivider />
                <button
                  type="button"
                  onClick={triggerFocusSelected}
                  disabled={!selectedComponentId}
                  title={selectedComponentId ? 'Focus selected component' : 'Select a component to focus'}
                  className="inline-flex items-center gap-1 px-1.5 py-1 text-[10.5px] font-medium whitespace-nowrap text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414] disabled:opacity-35"
                >
                  <Focus className="h-3 w-3" />
                  <span className="hidden xl:inline">Focus</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExploded((e) => !e)}
                  title="Toggle exploded assembly view"
                  className={`inline-flex items-center gap-1 px-1.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                    exploded ? 'bg-[#0284C7] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  <span className="hidden xl:inline">Explode</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFlowPulses((v) => !v)}
                  title="Toggle animated voltage and signal flow pulses along wires"
                  className={`inline-flex items-center gap-1 px-1.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                    showFlowPulses ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                  }`}
                >
                  <Activity className={`h-3 w-3 ${showFlowPulses ? 'text-[#E7CE68]' : ''}`} />
                  <span className="hidden xl:inline">Flow</span>
                </button>
                <button
                  type="button"
                  onClick={triggerFitAssembly}
                  title="Auto-frame and reset camera view"
                  className="px-2 py-1 text-[10.5px] font-medium whitespace-nowrap text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
                >
                  Fit
                </button>
              </ToolbarGroup>
            )}
          </WorkspaceToolbar>

          {/* Row 2: Unobstructed Viewport Area */}
          <div
            className={`relative flex-1 min-h-0 overflow-hidden transition-shadow ${
              dragOverBench ? 'ring-2 ring-inset ring-[#C7A42E]' : ''
            }`}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('application/x-cp-component')) {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                if (!dragOverBench) setDragOverBench(true);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragOverBench(false);
              }
            }}
            onDrop={(e) => {
              const rawType = e.dataTransfer.getData('application/x-cp-component');
              setDragOverBench(false);
              if (rawType && rawType in COMPONENT_CATALOG) {
                e.preventDefault();
                handleAddComponent(rawType as ComponentTypeId);
              }
            }}
          >
            {dragOverBench && (
              <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center">
                <span className="border border-[#C7A42E] bg-[#FBF7EB] px-3 py-1 text-[11px] font-semibold text-[#855B14] shadow-sm">
                  Drop to place component on workbench
                </span>
              </div>
            )}
            <div className={workspaceView === '3d' ? 'h-full w-full' : 'pointer-events-none invisible absolute inset-0'}>
              <WorkbenchCanvas
                components={components}
                wires={wires}
                sim={sim}
                tool={tool}
                selectedComponentId={selectedComponentId}
                selectedWireId={selectedWireId}
                pendingWireStart={pendingWireStart}
                pendingWireColor={wireColor}
                multimeter={multimeter}
                showNexo={false}
                nexoTargetInstanceId={activeStep?.targetInstanceId ?? null}
                nexoTargetTypeId={activeStep?.targetTypeId ?? null}
                nexoMood="idle"
                cameraPreset={cameraPreset}
                cameraPresetTick={cameraPresetTick}
                focusComponentTick={focusComponentTick}
                fitAssemblyTick={fitAssemblyTick}
                exploded={exploded}
                showFlowPulses={showFlowPulses}
                guidedPinTargets={guidedPinTargets}
                diagnosticHighlightIds={circuitDiagnostics.highlightedComponentIds}
                wireColorPresets={wiringPlan.colorPresets}
                onRegisterProjector={(proj) => {
                  nexoProjectorRef.current = proj;
                  nexoAnchorsRef.current.registerWorldProjector(proj);
                }}
                onRegisterScreenshotCapture={(fn) => {
                  screenshotCaptureRef.current = fn;
                }}
                onSelectComponent={(id) => {
                  setSelectedComponentId(id);
                  setSelectedWireId(null);
                  if (id && guidanceMode === 'free' && rightTab === 'guide') setRightTab('inspector');
                  soundEngine.click();
                }}
                onSelectWire={(id) => {
                  setSelectedWireId(id);
                  setSelectedComponentId(null);
                  soundEngine.click();
                }}
                onMoveComponent={handleMoveComponent}
                onRotateComponent={handleRotateComponent}
                onRemoveComponent={handleRemoveComponent}
                onInspectType={(typeId) => setInspectTypeId(typeId)}
                onChangeWireColor={handleChangeWireColor}
                onRemoveWire={handleRemoveWire}
                onTerminalClick={handleTerminalClick}
                onBackgroundClick={() => {
                  setSelectedComponentId(null);
                  setSelectedWireId(null);
                  setPendingWireStart(null);
                }}
              />
            </div>

            {workspaceView === 'schematic' && (
              <div className="absolute inset-0 z-10 overflow-hidden bg-[#F7F7F4]">
                <CircuitSchematicView
                  components={components}
                  wires={wires}
                  sim={sim}
                  plan={wiringPlan}
                  evaluatedItems={wiringEval.items}
                  nextPending={wiringEval.nextPending}
                  showFlowPulses={showFlowPulses}
                  onFocusComponent={(id) => {
                    setSelectedComponentId(id);
                    setWorkspaceView('3d');
                    setFocusComponentTick((t) => t + 1);
                  }}
                />
              </div>
            )}

            {workspaceView === 'connections' && (
              <div className="absolute inset-0 z-10 overflow-hidden bg-[#F7F7F4]">
                <ConnectionGuideView
                  plan={wiringPlan}
                  evaluatedItems={wiringEval.items}
                  wires={wires}
                  components={components}
                  sim={sim}
                  onSelectWireColor={(color) => setWireColor(color)}
                  onActivateWireTool={() => {
                    setTool('wire');
                    setWorkspaceView('3d');
                  }}
                  onFocusComponent={(id) => {
                    setSelectedComponentId(id);
                    setWorkspaceView('3d');
                    setFocusComponentTick((t) => t + 1);
                  }}
                />
              </div>
            )}

            {/* Single stacked banner slot for transient wire toasts & active tool prompts (never overlaps) */}
            {(wireToast || ((pendingWireStart || tool === 'probe') && workspaceView === '3d')) && (
              <ViewportBannerStack>
                {wireToast && (
                  <div
                    className={`max-w-[92%] border px-3 py-1.5 text-[11px] font-medium shadow-sm ${
                      wireToast.severity === 'error'
                        ? 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
                        : wireToast.severity === 'warning'
                          ? 'border-[#E5D6B2] bg-[#FBF7EB] text-[#855B14]'
                          : 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                    }`}
                  >
                    {wireToast.message}
                  </div>
                )}
                {(pendingWireStart || tool === 'probe') && workspaceView === '3d' && (
                  <div className="max-w-[92%] bg-[#232321] px-3.5 py-1.5 text-[11px] font-medium text-white shadow-sm">
                    {tool === 'probe'
                      ? multimeterRaw.redTarget && !multimeterRaw.blackTarget
                        ? 'Red probe placed — click destination terminal for Black (−) probe'
                        : 'Multimeter Probe: click two terminals to measure'
                      : 'Pin selected — click the destination pin to connect (Esc to cancel)'}
                  </div>
                )}
              </ViewportBannerStack>
            )}
          </div>

          {/* Row 3: Dedicated Bottom Viewport Status & Control Bar (Checklist | Wire Flow Legend | TRY IT Sensor) */}
          {((!nexoProjectScript && activeStep && !showModeChooser) ||
            (workspaceView === '3d' && sim.running && showFlowPulses && wires.length > 0) ||
            Boolean(tryItSensor)) && (
            <WorkspaceBottomBar>
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                {/* Step Progress Controls */}
                {!nexoProjectScript && activeStep && !showModeChooser && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono text-[10.5px] font-semibold text-[#141414] whitespace-nowrap">
                      Checklist {completedStepIds.length}/{labEval?.totalSteps ?? activeSteps.length}
                    </span>
                    <ToolbarDivider />
                    <span className="font-mono text-[10px] text-[#5C5C58] whitespace-nowrap">
                      Step {stepIdx + 1}:
                    </span>
                    <span className="max-w-[200px] truncate text-[#141414]">{activeStep.title}</span>
                    {currentStepDone ? (
                      <span className="text-[10.5px] font-semibold text-[#1D6E48] whitespace-nowrap">Step done</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowPinsForStep(true);
                          if (activeStep.highlightInventoryId) {
                            ensureInventoryCardVisible(activeStep.highlightInventoryId, undefined, true);
                            pointRingAtAnchor(`component-${activeStep.highlightInventoryId}`, 'cyan', 160);
                          } else if (
                            activeStep.checkType === 'code_ran' ||
                            activeStep.checkType === 'pwm_active' ||
                            activeStep.checkType === 'adc_read'
                          ) {
                            setRightOpen(true);
                            setRightTab('code');
                            pointRingAtAnchor(mcuState.compileError ? 'code-editor' : 'code-run-button', mcuState.compileError ? 'error' : 'cyan', 200);
                          } else if (activeStep.checkType === 'simulation_running' || activeStep.checkType === 'led_lit') {
                            pointRingAtAnchor('run-button', 'cyan', 120);
                          } else {
                            if (activeStep.cameraPreset) triggerCamera(activeStep.cameraPreset);
                            else triggerCamera('overview');
                          }
                          lastNexoSpeechKeyRef.current = '';
                          const vw = window.innerWidth || 1280;
                          const vh = window.innerHeight || 720;
                          setNexoCommand(
                            nexoEngineRef.current.planForStep(
                              activeStep,
                              nexoAnchorsRef.current,
                              vw,
                              vh,
                              false,
                              activeStep.targetInstanceId,
                              activeStep.targetTypeId
                            )
                          );
                        }}
                        className="text-[10.5px] font-medium underline decoration-[#1EC8FF] underline-offset-2 text-[#141414] whitespace-nowrap"
                      >
                        Show me
                      </button>
                    )}
                    {activeStep.checkType === 'manual_ack' && !currentStepDone && (
                      <button
                        type="button"
                        onClick={() => {
                          setManualAckMap((m) => ({ ...m, [activeStep.id]: true }));
                          setHasInteracted(true);
                          soundEngine.click();
                        }}
                        className="bg-[#141414] px-2 py-0.5 text-[10.5px] font-medium text-white whitespace-nowrap"
                      >
                        Continue
                      </button>
                    )}
                    {stepIdx < activeSteps.length - 1 && currentStepDone && (
                      <button
                        type="button"
                        onClick={() => setStepIdx((i) => i + 1)}
                        className="bg-[#141414] px-2 py-0.5 text-[10.5px] font-medium text-white whitespace-nowrap"
                      >
                        Next
                      </button>
                    )}
                  </div>
                )}

                {/* Live Wire Flow Legend */}
                {workspaceView === '3d' && sim.running && showFlowPulses && wires.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2.5 border border-[#E4E4DD] bg-[#FAFAF8] px-2.5 py-1 text-[10px] font-medium text-[#3F3F3B]">
                    <span className="flex items-center gap-1 whitespace-nowrap">
                      <span className="inline-block h-2 w-2 rounded-full bg-[#F59E0B]" />
                      Power
                    </span>
                    <span className="flex items-center gap-1 whitespace-nowrap">
                      <span className="inline-block h-2 w-2 rounded-full bg-[#0EA5E9]" />
                      Signal
                    </span>
                    <span className="flex items-center gap-1 whitespace-nowrap">
                      <span className="inline-block h-2 w-2 rounded-full bg-[#10B981]" />
                      Return
                    </span>
                    {sim.sourceVoltage >= 50 && (
                      <span className="flex items-center gap-1 whitespace-nowrap">
                        <span className="inline-block h-2 w-2 rounded-full bg-[#EA580C]" />
                        AC
                      </span>
                    )}
                    {sim.shortCircuitDetected && (
                      <span className="flex items-center gap-1 font-semibold text-[#DC2626] whitespace-nowrap">
                        <span className="inline-block h-2 w-2 rounded-full bg-[#DC2626]" />
                        Short
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Inline TRY IT Sensor/Potentiometer Slider */}
              {tryItSensor && (
                <div className="flex items-center gap-2.5 border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1">
                  <span className="text-[9.5px] font-bold tracking-[0.08em] text-[#8E8E88] whitespace-nowrap">TRY IT</span>
                  {tryItSensor.typeId === 'potentiometer' && (() => {
                    const pct = Math.round((tryItSensor.potPosition ?? 0.5) * 100);
                    return (
                      <>
                        <span className="text-[11px] font-medium text-[#141414] whitespace-nowrap">Potentiometer</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={pct}
                          onChange={(e) => {
                            const v = Number(e.target.value) / 100;
                            setComponents((prev) =>
                              prev.map((c) => (c.instanceId === tryItSensor.instanceId ? { ...c, potPosition: v } : c))
                            );
                          }}
                          className="w-24 accent-[#D95F26]"
                        />
                        <span className="w-9 text-right font-mono text-[10.5px] font-semibold tabular-nums text-[#141414]">{pct}%</span>
                      </>
                    );
                  })()}
                  {tryItSensor.typeId === 'analog_sensor' && (() => {
                    const pct = Math.round((tryItSensor.sensorValue ?? 0.55) * 100);
                    return (
                      <>
                        <span className="text-[11px] font-medium text-[#141414] whitespace-nowrap">Light Sensor</span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={pct}
                          onChange={(e) => {
                            const v = Number(e.target.value) / 100;
                            setComponents((prev) =>
                              prev.map((c) => (c.instanceId === tryItSensor.instanceId ? { ...c, sensorValue: v } : c))
                            );
                          }}
                          className="w-24 accent-[#D95F26]"
                        />
                        <span className="w-9 text-right font-mono text-[10.5px] font-semibold tabular-nums text-[#141414]">{pct}%</span>
                      </>
                    );
                  })()}
                  {tryItSensor.typeId === 'hc_sr04' && (() => {
                    const cm = Math.round(2 + (tryItSensor.sensorValue ?? 0.5) * 200);
                    return (
                      <>
                        <span className="text-[11px] font-medium text-[#141414] whitespace-nowrap">HC-SR04</span>
                        <input
                          type="range"
                          min={2}
                          max={202}
                          value={cm}
                          onChange={(e) => {
                            const v = (Number(e.target.value) - 2) / 200;
                            setComponents((prev) =>
                              prev.map((c) => (c.instanceId === tryItSensor.instanceId ? { ...c, sensorValue: v } : c))
                            );
                          }}
                          className="w-24 accent-[#D95F26]"
                        />
                        <span className="w-12 text-right font-mono text-[10.5px] font-semibold tabular-nums text-[#141414]">{cm} cm</span>
                      </>
                    );
                  })()}
                  {tryItSensor.typeId === 'dht11_sensor' && (() => {
                    const tempC = Math.round(10 + (tryItSensor.sensorValue ?? 0.4) * 40);
                    return (
                      <>
                        <span className="text-[11px] font-medium text-[#141414] whitespace-nowrap">DHT11</span>
                        <input
                          type="range"
                          min={10}
                          max={50}
                          value={tempC}
                          onChange={(e) => {
                            const v = (Number(e.target.value) - 10) / 40;
                            setComponents((prev) =>
                              prev.map((c) => (c.instanceId === tryItSensor.instanceId ? { ...c, sensorValue: v } : c))
                            );
                          }}
                          className="w-24 accent-[#D95F26]"
                        />
                        <span className="w-11 text-right font-mono text-[10.5px] font-semibold tabular-nums text-[#141414]">{tempC}°C</span>
                      </>
                    );
                  })()}
                </div>
              )}
            </WorkspaceBottomBar>
          )}
        </main>

        {/* RIGHT: Collapsible Contextual Inspector / Brief / Code / Circuit */}
        <aside
          className={`flex shrink-0 flex-col border-l border-[#DCDCD6] bg-white transition-all duration-150 ${
            rightOpen ? (rightTab === 'code' ? 'w-[420px] max-w-[44vw] cp-drawer-right' : 'w-[300px] lg:w-[320px] xl:w-[340px] max-w-[38vw] cp-drawer-right') : 'w-11'
          }`}
        >
          {rightOpen ? (
            <>
              <div className="flex items-center justify-between border-b border-[#DCDCD6] px-2 py-1.5">
                <div className="flex items-center gap-0.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setRightTab('guide')}
                    className={`px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      rightTab === 'guide' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                    }`}
                  >
                    {mode === 'project' ? 'Brief' : 'Lab'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightTab('inspector')}
                    className={`px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      rightTab === 'inspector' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                    }`}
                  >
                    Inspector
                  </button>
                  {requiresCode && (
                    <button
                      type="button"
                      ref={(el) => nexoAnchorsRef.current.registerAnchor('code-tab', el)}
                      onClick={() => {
                        setRightTab('code');
                        emitNexoEvent({ type: 'CODE_EDITOR_OPENED' });
                      }}
                      className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        rightTab === 'code' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                      }`}
                    >
                      <Code2 className="h-3 w-3" />
                      Code
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setRightTab('circuit')}
                    className={`px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      rightTab === 'circuit' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]'
                    }`}
                  >
                    Circuit
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setRightOpen(false)}
                  aria-label="Collapse panel"
                  className="ml-1 shrink-0 p-1 text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {rightTab === 'circuit' ? (
                <div className="cp-scroll flex-1 overflow-y-auto p-3.5 space-y-4 cp-tab-panel">
                  <div>
                    <div className="text-[12px] font-semibold text-[#141414]">Circuit & Pin Telemetry</div>
                    <p className="mt-0.5 text-[11px] text-[#5C5C58]">Live electrical summary, wire connections, and continuity checks.</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-y border-[#EEEEEB] py-3">
                    <div>
                      <div className="text-[10px] text-[#5C5C58]">Source Voltage</div>
                      <div className="font-mono text-[14px] font-semibold tabular-nums text-[#141414]">
                        {sim.sourceVoltage >= 50
                          ? `${sim.sourceVoltage.toFixed(0)} V AC`
                          : `${sim.sourceVoltage.toFixed(2)} V`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5C5C58]">Total Current</div>
                      <div className="font-mono text-[14px] font-semibold tabular-nums text-[#141414]">
                        {sim.sourceVoltage >= 50
                          ? `${(sim.totalCurrentMa / 1000).toFixed(3)} A`
                          : `${sim.totalCurrentMa.toFixed(1)} mA`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5C5C58]">Resistance (Req)</div>
                      <div className="font-mono text-[13px] font-semibold tabular-nums text-[#141414]">
                        {sim.equivalentResistanceOhms !== null ? `${sim.equivalentResistanceOhms} Ω` : 'Open'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#5C5C58]">Continuity</div>
                      <div className={`text-[12.5px] font-semibold ${sim.shortCircuitDetected ? 'text-[#B42318]' : wires.some((w) => w.broken) ? 'text-[#855B14]' : 'text-[#1D6E48]'}`}>
                        {sim.shortCircuitDetected ? 'Short Circuit' : wires.some((w) => w.broken) ? 'Open Break' : 'Clear'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#141414]">
                      <span>Connections</span>
                      <span className="font-mono text-[10px] tabular-nums text-[#5C5C58]">{wires.length}</span>
                    </div>
                    {wires.length === 0 ? (
                      <p className="text-[11px] text-[#8E8E88]">No wires connected yet. Select the Wire tool to connect terminals.</p>
                    ) : (
                      <div className="divide-y divide-[#EEEEEB] border border-[#DCDCD6]">
                        {wires.map((w) => (
                          <div key={w.id} className="flex items-center justify-between gap-2 px-2.5 py-2 text-[11px]">
                            <div className="min-w-0">
                              <div className="truncate font-mono text-[10.5px] text-[#141414]">
                                {w.fromTerminalId} → {w.toTerminalId}
                              </div>
                              <div className="text-[10px] text-[#5C5C58]">
                                {w.broken ? 'Open / Faulty' : 'Connected'}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {w.broken && (
                                <button
                                  type="button"
                                  onClick={() => handleRepairWire(w.id)}
                                  className="border border-[#B42318] px-1.5 py-0.5 text-[10px] font-medium text-[#B42318] hover:bg-[#FEF3F2]"
                                >
                                  Repair
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveWire(w.id)}
                                aria-label="Remove wire"
                                className="p-1 text-[#8E8E88] hover:text-[#B42318]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {components.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#EEEEEB] pt-3">
                      <div className="text-[11px] font-semibold text-[#141414]">Pin Mapping</div>
                      <div className="space-y-1.5">
                        {components.slice(0, 8).map((c) => {
                          const spec = COMPONENT_CATALOG[c.typeId];
                          return (
                            <div key={c.instanceId} className="border border-[#EEEEEB] bg-[#FAFAF8] px-2.5 py-1.5">
                              <div className="text-[11px] font-medium text-[#141414]">{c.label}</div>
                              <div className="mt-0.5 font-mono text-[9.5px] text-[#5C5C58]">
                                {spec.terminals.map((t) => t.label || t.id).join(' · ') || 'Mechanical / No pins'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {rules.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#EEEEEB] pt-3">
                      <div className="text-[11px] font-semibold text-[#141414]">Connection Validation</div>
                      {rules.map((r) => (
                        <div key={r.id} className="flex items-start gap-2 text-[11px]">
                          <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${r.passed ? 'text-[#1D6E48]' : 'text-[#C2C2BA]'}`} />
                          <div>
                            <div className={`font-medium ${r.passed ? 'text-[#1D6E48]' : 'text-[#141414]'}`}>{r.label}</div>
                            <div className="text-[10px] text-[#5C5C58]">{r.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : rightTab === 'code' && requiresCode ? (
                <div
                  ref={(el) => nexoAnchorsRef.current.registerAnchor('code-editor', el)}
                  className="flex-1 min-h-0"
                >
                  <CodeWorkspace
                    code={code}
                    onChangeCode={setCode}
                    defaultCode={defaultCode}
                    mcuState={mcuState}
                    language={codeLanguage}
                    onChangeLanguage={setCodeLanguage}
                    onRunCode={handleRunCode}
                    onStopCode={handleStopAll}
                    onResetCode={() => {
                      if (runnerRef.current) setMcuState(runnerRef.current.reset());
                    }}
                    onRegisterRunAnchor={(el) => nexoAnchorsRef.current.registerAnchor('code-run-button', el)}
                    compact
                    nexoCodeBanner={
                      nexoProjectScript && guidanceMode === 'guided' && currentNexoStep?.phase === 'CODE_CONFIGURATION'
                        ? {
                            title: currentNexoStep.title,
                            highlightPins: currentNexoStep.highlightPins,
                            missing: currentNexoEval.codeMissing,
                          }
                        : null
                    }
                  />
                </div>
              ) : rightTab === 'guide' ? (
                <div className="cp-scroll flex-1 overflow-y-auto p-3.5 space-y-4">
                  {/* Visible Lab / Project Progress Card */}
                  <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                        {mode === 'project' ? 'Mini Project' : practical?.number ?? 'Free Build'}
                      </span>
                      <span
                        className={`font-mono text-[9.5px] font-semibold uppercase ${
                          labStatus === 'COMPLETED'
                            ? 'text-[#1D6E48]'
                            : labStatus === 'READY_TO_COMPLETE'
                              ? 'text-[#855B14]'
                              : 'text-[#5C5C58]'
                        }`}
                      >
                        {labStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h2 className="mt-1 text-[14px] font-bold text-[#141414]">{title}</h2>
                    {(nexoProjectScript ? currentNexoStep : activeStep) && (
                      <div className="mt-1 text-[11px] font-medium text-[#3F3F3B]">
                        Current Mission: <span className="text-[#141414]">{nexoProjectScript ? currentNexoStep?.title : activeStep?.title}</span>
                      </div>
                    )}
                    {isTrackedLab && (
                      <>
                        <div className="mt-2.5 flex items-center gap-2">
                          <div className="h-1.5 flex-1 bg-[#E3E3DC]">
                            <div
                              className={`h-full transition-all ${labStatus === 'COMPLETED' ? 'bg-[#1D6E48]' : 'bg-[#C7A42E]'}`}
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[#141414]">
                            {progressPercent}%
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[#5C5C58]">
                          <span>
                            {nexoProjectScript
                              ? `${nexoCompletedStepIds.length} done · ${nexoProjectScript.length - nexoCompletedStepIds.length} pending`
                              : activeSteps.length > 0
                                ? `${completedStepIds.length}/${labEval?.totalSteps ?? activeSteps.length} steps · ${pendingStepIds.length} pending`
                                : `${passedRuleCount} passed · ${rules.length - passedRuleCount} pending`}
                          </span>
                          <span className="font-mono">{passedRuleCount}/{rules.length} checks</span>
                        </div>
                        {labEval && !isCompletedState && labEval.simulationResult && (
                          <div className={`mt-2 border px-2 py-1 text-[10px] ${
                            labEval.simulationResult.passed
                              ? 'border-[#D7ECDF] bg-[#F5FBF7] text-[#1D6E48]'
                              : 'border-[#E5D6B2] bg-[#FBF9F2] text-[#855B14]'
                          }`}>
                            <strong>Simulation:</strong> {labEval.simulationResult.detail}
                          </div>
                        )}
                      </>
                    )}
                    <p className="mt-2 text-[11.5px] leading-relaxed text-[#5C5C58]">
                      {projectBrief ?? practical?.objective ?? 'Explore freely: place components, wire terminals, probe voltages, and run simulations.'}
                    </p>
                  </div>

                  {/* Structured Mission Checklist */}
                  {nexoProjectScript ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#141414]">
                        <span>Guided Build Checklist</span>
                        <span className="font-mono text-[10px] tabular-nums text-[#5C5C58]">
                          {nexoCompletedStepIds.length}/{nexoProjectScript.length}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {nexoProjectScript.map((s, idx) => {
                          const ev = nexoEvaluations[idx];
                          const done = Boolean(ev?.passed);
                          const isCurrent = idx === nexoStepIdx && guidanceMode === 'guided';
                          const hasFault = isCurrent && Boolean(ev?.error);
                          return (
                            <button
                              key={s.id}
                              onClick={() => {
                                setNexoStepIdx(idx);
                                setNexoPaused(false);
                                if (guidanceMode === 'free') setGuidanceMode('guided');
                                guideToNexoStep(idx, true);
                              }}
                              className={`flex w-full items-start gap-2 border px-2 py-1.5 text-left transition-colors ${
                                hasFault
                                  ? 'border-[#F3C6C3] bg-[#FEF3F2]'
                                  : done
                                    ? 'border-[#D7ECDF] bg-[#F5FBF7]'
                                    : isCurrent
                                      ? 'border-[#1EC8FF] bg-[#F0FAFE]'
                                      : 'border-[#E6E6E0] bg-white hover:bg-[#FAFAF8]'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                              ) : hasFault ? (
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B42318]" />
                              ) : isCurrent ? (
                                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#1EC8FF]/25 text-[#1EC8FF]" />
                              ) : (
                                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C2C2BA]" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`truncate text-[11px] font-semibold ${done ? 'text-[#1D6E48]' : hasFault ? 'text-[#B42318]' : 'text-[#141414]'}`}>
                                    {idx + 1}. {s.title}
                                  </span>
                                  <span className="shrink-0 font-mono text-[9px] uppercase text-[#5C5C58]">
                                    {done ? 'Done' : hasFault ? 'Fix' : isCurrent ? 'Active' : 'Pending'}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : activeSteps.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[#141414]">
                        <span>Mission Checklist</span>
                        <span className="font-mono text-[10px] tabular-nums text-[#5C5C58]">
                          {completedStepIds.length}/{activeSteps.length}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {activeSteps.map((s, idx) => {
                          const done = stepCompletionFlags[idx];
                          const isCurrent = idx === stepIdx && guidanceMode === 'guided';
                          const hasFault =
                            isCurrent &&
                            (sim.shortCircuitDetected || (s.checkType === 'code_ran' && Boolean(mcuState.compileError)));
                          return (
                            <button
                              key={s.id}
                              onClick={() => {
                                setStepIdx(idx);
                                if (guidanceMode === 'free') setGuidanceMode('guided');
                                if (s.cameraPreset) triggerCamera(s.cameraPreset);
                              }}
                              className={`flex w-full items-start gap-2 border px-2 py-1.5 text-left transition-colors ${
                                hasFault
                                  ? 'border-[#F3C6C3] bg-[#FEF3F2]'
                                  : done
                                    ? 'border-[#D7ECDF] bg-[#F5FBF7]'
                                    : isCurrent
                                      ? 'border-[#1EC8FF] bg-[#F0FAFE]'
                                      : 'border-[#E6E6E0] bg-white hover:bg-[#FAFAF8]'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                              ) : hasFault ? (
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B42318]" />
                              ) : isCurrent ? (
                                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 fill-[#1EC8FF]/25 text-[#1EC8FF]" />
                              ) : (
                                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C2C2BA]" />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className={`truncate text-[11px] font-semibold ${done ? 'text-[#1D6E48]' : hasFault ? 'text-[#B42318]' : 'text-[#141414]'}`}>
                                    {idx + 1}. {s.title}
                                  </span>
                                  <span className="shrink-0 font-mono text-[9px] uppercase text-[#5C5C58]">
                                    {done ? 'Done' : hasFault ? 'Check' : isCurrent ? 'Active' : 'Pending'}
                                  </span>
                                </div>
                                {isCurrent && !done && (
                                  <div className="mt-0.5 text-[10px] leading-snug text-[#5C5C58]">{s.instruction}</div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Mandatory Validation Evidence */}
                  {rules.length > 0 && (
                    <div className="border-t border-[#DCDCD6] pt-3">
                      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#141414]">
                        <span>Live Validation Rules</span>
                        <span className="font-mono text-[10px] tabular-nums text-[#5C5C58]">
                          {passedRuleCount}/{rules.length}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {rules.map((r) => (
                          <div key={r.id} className="border border-[#DCDCD6] bg-[#FAFAF8] p-2">
                            <div className="flex items-start gap-2">
                              <CheckCircle2
                                className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${r.passed ? 'text-[#1D6E48]' : 'text-[#C2C2BA]'}`}
                              />
                              <div>
                                <div className={`text-[11px] font-semibold ${r.passed ? 'text-[#1D6E48]' : 'text-[#141414]'}`}>
                                  {r.label}
                                </div>
                                <div className="mt-0.5 text-[10.5px] leading-snug text-[#5C5C58]">{r.detail}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {isTrackedLab && (
                        <button
                          onClick={handleVerifyAndComplete}
                          className={`mt-3 flex w-full items-center justify-center gap-1.5 px-3 py-2 text-[11.5px] font-semibold ${
                            allRulesPassed || isCompletedState
                              ? 'bg-[#1D6E48] text-white hover:bg-[#175B3B]'
                              : 'bg-[#141414] text-white hover:bg-[#2E2E2E]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isCompletedState
                            ? 'Open Completion Summary'
                            : mode === 'project'
                              ? 'Verify & Complete Project'
                              : allRulesPassed
                                ? 'Verify & Complete Lab'
                                : `Check Pending Requirements (${progressPercent}%)`}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Broken wire diagnostics panel */}
                  {brokenWires.length > 0 && (
                    <div className="border border-[#F3C6C3] bg-[#FEF3F2] p-2.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B42318]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Fault Diagnostics ({brokenWires.length})
                      </div>
                      <p className="mt-1 text-[10.5px] text-[#7A271A]">
                        Open-circuit break detected on jumper wire. Repair to restore continuity.
                      </p>
                      <div className="mt-2 space-y-1.5">
                        {brokenWires.map((bw) => (
                          <button
                            key={bw.id}
                            onClick={() => handleRepairWire(bw.id)}
                            className="flex w-full items-center justify-center gap-1.5 bg-[#B42318] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#912018]"
                          >
                            <Wrench className="h-3 w-3" />
                            Repair Wire ({bw.fromTerminalId} → {bw.toTerminalId})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {mode === 'project' && projectHints.length > 0 && (
                    <div className="border-t border-[#DCDCD6] pt-3 space-y-2">
                      <div className="text-[11px] font-semibold text-[#141414]">Optional Reference Hints</div>
                      {projectHints.map((h) => (
                        <div key={h.title} className="border border-[#DCDCD6] bg-[#FAFAF8] p-2">
                          <div className="text-[11px] font-semibold text-[#141414]">{h.title}</div>
                          <div className="mt-0.5 text-[10.5px] text-[#5C5C58]">{h.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {practical && guidanceMode === 'free' && (
                    <div className="border-t border-[#DCDCD6] pt-3">
                      <div className="text-[11px] font-semibold text-[#141414]">Engineering Notes</div>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-[#5C5C58]">
                        {practical.freeBuildNotes.map((n) => (
                          <li key={n}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="cp-scroll flex-1 overflow-y-auto p-3.5 space-y-3">
                  {selectedWire ? (
                    <div className="space-y-3">
                      <div>
                        <div className="text-[10.5px] font-medium text-[#5C5C58]">Selected Jumper Wire</div>
                        <div className="mt-0.5 text-[13px] font-semibold text-[#141414]">
                          {selectedWire.fromTerminalId} → {selectedWire.toTerminalId}
                        </div>
                        <div className="mt-1 text-[11px] text-[#5C5C58]">
                          Status: {selectedWire.broken ? 'Open-circuit break (faulty)' : 'Connected (continuous)'}
                        </div>
                      </div>
                      {selectedWire.broken && (
                        <button
                          onClick={() => handleRepairWire(selectedWire.id)}
                          className="flex w-full items-center justify-center gap-1.5 bg-[#1D6E48] px-3 py-2 text-[11.5px] font-medium text-white"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          Repair Open Wire
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setWires((prev) => prev.filter((w) => w.id !== selectedWire.id));
                          setSelectedWireId(null);
                          soundEngine.click();
                        }}
                        className="flex w-full items-center justify-center gap-1.5 border border-[#DCDCD6] px-3 py-1.5 text-[11px] font-medium text-[#B42318] hover:bg-[#FEF3F2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove Wire
                      </button>
                    </div>
                  ) : selectedComponent ? (
                    (() => {
                      const spec = COMPONENT_CATALOG[selectedComponent.typeId];
                      const st = sim.componentStates[selectedComponent.instanceId];
                      return (
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="text-[10.5px] font-medium text-[#5C5C58]">{spec.category}</div>
                              <div className="text-[13.5px] font-semibold text-[#141414]">{selectedComponent.label}</div>
                            </div>
                            <button
                              onClick={() => setInspectTypeId(selectedComponent.typeId)}
                              className="border border-[#DCDCD6] px-2 py-1 text-[10px] font-medium hover:bg-[#EEEEEB]"
                            >
                              3D Info
                            </button>
                          </div>

                          {/* Live Telemetry */}
                          <div className="grid grid-cols-2 gap-2 border-y border-[#EEEEEB] py-2.5 text-[11px]">
                            <div>
                              <div className="text-[10px] text-[#5C5C58]">Current</div>
                              <div className="font-mono font-semibold tabular-nums text-[#141414]">
                                {(st?.currentMa ?? 0).toFixed(2)} mA
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#5C5C58]">Voltage Drop</div>
                              <div className="font-mono font-semibold tabular-nums text-[#141414]">
                                {(st?.voltageDrop ?? 0).toFixed(2)} V
                              </div>
                            </div>
                          </div>

                          {/* Interactive hardware controls */}
                          {selectedComponent.typeId === 'toggle_switch' && (
                            <button
                              onClick={() => {
                                setComponents((prev) =>
                                  prev.map((c) =>
                                    c.instanceId === selectedComponent.instanceId ? { ...c, switchClosed: !c.switchClosed } : c
                                  )
                                );
                                soundEngine.click();
                              }}
                              className="w-full bg-[#141414] px-3 py-2 text-[11.5px] font-medium text-white"
                            >
                              {selectedComponent.switchClosed ? 'Switch: CLOSED (Open it)' : 'Switch: OPEN (Close it)'}
                            </button>
                          )}

                          {selectedComponent.typeId === 'push_button' && (
                            <button
                              onMouseDown={() =>
                                setComponents((prev) =>
                                  prev.map((c) =>
                                    c.instanceId === selectedComponent.instanceId ? { ...c, buttonPressed: true } : c
                                  )
                                )
                              }
                              onMouseUp={() =>
                                setComponents((prev) =>
                                  prev.map((c) =>
                                    c.instanceId === selectedComponent.instanceId ? { ...c, buttonPressed: false } : c
                                  )
                                )
                              }
                              onClick={() =>
                                setComponents((prev) =>
                                  prev.map((c) =>
                                    c.instanceId === selectedComponent.instanceId ? { ...c, buttonPressed: !c.buttonPressed } : c
                                  )
                                )
                              }
                              className="w-full bg-[#141414] px-3 py-2 text-[11.5px] font-medium text-white"
                            >
                              {selectedComponent.buttonPressed ? 'Button HELD / PRESSED' : 'Toggle Button Press'}
                            </button>
                          )}

                          {selectedComponent.typeId === 'potentiometer' && (
                            <div>
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[#5C5C58]">Wiper Position</span>
                                <span className="font-mono tabular-nums text-[#141414]">
                                  {Math.round((selectedComponent.potPosition ?? 0.5) * 100)}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={Math.round((selectedComponent.potPosition ?? 0.5) * 100)}
                                onChange={(e) => {
                                  const v = Number(e.target.value) / 100;
                                  setComponents((prev) =>
                                    prev.map((c) =>
                                      c.instanceId === selectedComponent.instanceId ? { ...c, potPosition: v } : c
                                    )
                                  );
                                }}
                                className="mt-1.5 w-full accent-[#141414]"
                              />
                            </div>
                          )}

                          {(selectedComponent.typeId === 'analog_sensor' ||
                            selectedComponent.typeId === 'hc_sr04' ||
                            selectedComponent.typeId === 'dht11_sensor') && (
                            <div>
                              <div className="flex justify-between text-[11px]">
                                <span className="text-[#5C5C58]">
                                  {selectedComponent.typeId === 'hc_sr04'
                                    ? 'Distance to Object'
                                    : selectedComponent.typeId === 'dht11_sensor'
                                      ? 'Temperature Reading'
                                      : 'Ambient Light Intensity'}
                                </span>
                                <span className="font-mono tabular-nums text-[#141414]">
                                  {selectedComponent.typeId === 'hc_sr04'
                                    ? `${Math.round(2 + (selectedComponent.sensorValue ?? 0.5) * 200)} cm`
                                    : selectedComponent.typeId === 'dht11_sensor'
                                      ? `${Math.round(10 + (selectedComponent.sensorValue ?? 0.4) * 40)} °C`
                                      : `${Math.round((selectedComponent.sensorValue ?? 0.55) * 100)}%`}
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={Math.round((selectedComponent.sensorValue ?? 0.5) * 100)}
                                onChange={(e) => {
                                  const v = Number(e.target.value) / 100;
                                  setComponents((prev) =>
                                    prev.map((c) =>
                                      c.instanceId === selectedComponent.instanceId ? { ...c, sensorValue: v } : c
                                    )
                                  );
                                }}
                                className="mt-1.5 w-full accent-[#141414]"
                              />
                            </div>
                          )}

                          {/* Coordinates, Focus Camera & Rotation */}
                          <div className="space-y-2 border-t border-[#EEEEEB] pt-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10.5px] font-medium text-[#5C5C58]">Transform</span>
                              <button
                                type="button"
                                onClick={triggerFocusSelected}
                                className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-white px-2 py-0.5 text-[10px] font-medium text-[#141414] hover:border-[#141414]"
                              >
                                <Focus className="h-3 w-3" />
                                Focus
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] text-[#5C5C58] tabular-nums">
                              <div className="border border-[#EEEEEB] bg-[#FAFAF8] px-2 py-1">X {selectedComponent.position[0].toFixed(2)}</div>
                              <div className="border border-[#EEEEEB] bg-[#FAFAF8] px-2 py-1">Y {selectedComponent.position[1].toFixed(2)}</div>
                              <div className="border border-[#EEEEEB] bg-[#FAFAF8] px-2 py-1">Z {selectedComponent.position[2].toFixed(2)}</div>
                            </div>
                            <div className="grid grid-cols-3 gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setComponents((prev) =>
                                    prev.map((c) =>
                                      c.instanceId === selectedComponent.instanceId
                                        ? { ...c, position: [c.position[0] - 0.35, c.position[1], c.position[2]] }
                                        : c
                                    )
                                  )
                                }
                                className="border border-[#DCDCD6] py-1 text-[10.5px] hover:bg-[#EEEEEB]"
                              >
                                Left
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setComponents((prev) =>
                                    prev.map((c) =>
                                      c.instanceId === selectedComponent.instanceId
                                        ? { ...c, rotationY: c.rotationY + Math.PI / 2 }
                                        : c
                                    )
                                  )
                                }
                                className="border border-[#DCDCD6] py-1 text-[10.5px] hover:bg-[#EEEEEB]"
                              >
                                Rotate 90°
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setComponents((prev) =>
                                    prev.map((c) =>
                                      c.instanceId === selectedComponent.instanceId
                                        ? { ...c, position: [c.position[0] + 0.35, c.position[1], c.position[2]] }
                                        : c
                                    )
                                  )
                                }
                                className="border border-[#DCDCD6] py-1 text-[10.5px] hover:bg-[#EEEEEB]"
                              >
                                Right
                              </button>
                            </div>
                          </div>

                          {/* Pin Configuration & Connected Wires */}
                          {spec.terminals.length > 0 && (
                            <div className="space-y-1.5 border-t border-[#EEEEEB] pt-2.5">
                              <div className="text-[10.5px] font-medium text-[#5C5C58]">
                                Pin Configuration ({spec.terminals.length})
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {spec.terminals.map((t) => {
                                  const connected = wires.some(
                                    (w) =>
                                      (w.fromInstanceId === selectedComponent.instanceId && w.fromTerminalId === t.id) ||
                                      (w.toInstanceId === selectedComponent.instanceId && w.toTerminalId === t.id)
                                  );
                                  return (
                                    <span
                                      key={t.id}
                                      className={`font-mono text-[10px] px-1.5 py-0.5 border ${
                                        connected
                                          ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                                          : 'border-[#EEEEEB] bg-[#FAFAF8] text-[#5C5C58]'
                                      }`}
                                    >
                                      {t.label || t.id}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <button
                            onClick={() => {
                              const id = selectedComponent.instanceId;
                              setComponents((prev) => prev.filter((c) => c.instanceId !== id));
                              setWires((prev) => prev.filter((w) => w.fromInstanceId !== id && w.toInstanceId !== id));
                              setSelectedComponentId(null);
                              soundEngine.click();
                            }}
                            className="flex w-full items-center justify-center gap-1.5 border border-[#DCDCD6] px-3 py-1.5 text-[11px] font-medium text-[#B42318] hover:bg-[#FEF3F2]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove Component
                          </button>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="space-y-3 text-[12px] text-[#5C5C58]">
                      <p>Click any component or jumper wire in the 3D workbench to inspect its pins, electrical telemetry, and properties.</p>
                      <div className="border-t border-[#EEEEEB] pt-3 space-y-1.5 text-[11px]">
                        <div className="font-semibold text-[#141414]">Simulation Assumptions</div>
                        {sim.assumptions.map((a) => (
                          <div key={a} className="leading-snug">
                            · {a}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center gap-1 bg-[#FAFAF8] py-2">
              {([
                ['guide', mode === 'project' ? 'Brief' : 'Lab'],
                ['inspector', 'Insp'],
                ...(requiresCode ? [['code', 'Code']] : []),
                ['circuit', 'Circ'],
              ] as Array<['guide' | 'inspector' | 'code' | 'circuit', string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setRightTab(id);
                    setRightOpen(true);
                    if (id === 'code') emitNexoEvent({ type: 'CODE_EDITOR_OPENED' });
                  }}
                  title={`Open ${label}`}
                  className="w-9 py-2 text-[9.5px] font-semibold tracking-tight text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      {/* BOTTOM: Collapsible Simulation Controls, Telemetry, Oscilloscope & Serial */}
      <footer className={`shrink-0 border-t border-[#DCDCD6] bg-white transition-all ${bottomOpen ? '' : 'h-10'}`}>
        <div className="flex h-10 items-center justify-between gap-3 overflow-x-auto border-b border-[#EEEEEB] px-3">
          <div className="flex shrink-0 items-center gap-2">
            {running ? (
              <button
                onClick={handleStopAll}
                className="flex items-center gap-1.5 bg-[#B42318] px-3 py-1 text-[11.5px] font-medium text-white hover:bg-[#912018]"
              >
                <Square className="h-3 w-3" />
                Stop
              </button>
            ) : (
              <button
                ref={(el) => nexoAnchorsRef.current.registerAnchor('run-button', el)}
                onClick={() => {
                  setRunning(true);
                  soundEngine.click();
                  if (requiresCode && !codeRan) handleRunCode();
                  else if (sim.shortCircuitDetected || sim.errors.length > 0) {
                    emitNexoEvent({ type: 'SIMULATION_FAILED', errorMessage: sim.errors[0] });
                  } else if (guidanceMode === 'guided') {
                    emitNexoEvent({ type: 'SIMULATION_STARTED' });
                  }
                }}
                className="flex items-center gap-1.5 bg-[#141414] px-3 py-1 text-[11.5px] font-medium text-white hover:bg-[#2E2E2E]"
              >
                <Play className="h-3 w-3" />
                Run Simulation
              </button>
            )}
            <button
              onClick={handleResetScene}
              className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#5C5C58] hover:bg-[#EEEEEB] hover:text-[#141414]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>

            <span className="mx-1 h-4 w-px bg-[#DCDCD6]" />

            <div className="hidden sm:flex items-center gap-4 text-[11px]">
              <span className={`border px-1.5 py-0.5 text-[10px] font-medium ${execStatus.cls}`}>
                {execStatus.label}
              </span>
              <span className="text-[#5C5C58]">
                V{' '}
                <strong className="font-mono tabular-nums text-[#141414]">
                  {sim.sourceVoltage >= 50
                    ? `${sim.sourceVoltage.toFixed(0)} V AC`
                    : `${sim.sourceVoltage.toFixed(1)} V`}
                </strong>
              </span>
              <span className="text-[#5C5C58]">
                I{' '}
                <strong className="font-mono tabular-nums text-[#141414]">
                  {sim.sourceVoltage >= 50
                    ? `${(sim.totalCurrentMa / 1000).toFixed(3)} A`
                    : `${sim.totalCurrentMa.toFixed(1)} mA`}
                </strong>
              </span>
              <span className="text-[#5C5C58]">
                P{' '}
                <strong className="font-mono tabular-nums text-[#141414]">
                  {sim.sourceVoltage >= 50
                    ? `${(sim.totalPowerMw / 1000).toFixed(1)} W`
                    : `${sim.totalPowerMw.toFixed(1)} mW`}
                </strong>
              </span>
              <span className="text-[#5C5C58]">
                Req{' '}
                <strong className="font-mono tabular-nums text-[#141414]">
                  {sim.equivalentResistanceOhms !== null ? `${sim.equivalentResistanceOhms} Ω` : 'Open'}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setBottomTab('telemetry');
                  setBottomOpen(true);
                }}
                className={`px-2 py-1 text-[11px] font-medium ${bottomTab === 'telemetry' && bottomOpen ? 'bg-[#EEEEEB] text-[#141414]' : 'text-[#5C5C58]'}`}
              >
                Multimeter
              </button>
              <button
                onClick={() => {
                  setBottomTab('scope');
                  setBottomOpen(true);
                }}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium ${bottomTab === 'scope' && bottomOpen ? 'bg-[#EEEEEB] text-[#141414]' : 'text-[#5C5C58]'}`}
              >
                <Activity className="h-3 w-3" />
                Scope
              </button>
              {requiresCode && (
                <button
                  ref={(el) => nexoAnchorsRef.current.registerAnchor('serial-tab', el)}
                  onClick={() => {
                    setBottomTab('serial');
                    setBottomOpen(true);
                  }}
                  className={`px-2 py-1 text-[11px] font-medium ${bottomTab === 'serial' && bottomOpen ? 'bg-[#EEEEEB] text-[#141414]' : 'text-[#5C5C58]'}`}
                >
                  Serial ({mcuState.serialLines.length})
                </button>
              )}
              {(iotConsoleSpec || domainConsoleKind) && (
                <button
                  onClick={() => setIotConsoleOpen(true)}
                  className="ml-1 border border-[#141414] bg-[#FEF9E7] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#141414] hover:bg-[#FCEFB4]"
                >
                  {domainConsoleKind === 'cloud'
                    ? 'Cloud Console'
                    : domainConsoleKind === 'smart_home'
                      ? 'Smart Home'
                      : domainConsoleKind === 'iiot'
                        ? 'SCADA / PLC'
                        : domainConsoleKind === 'security'
                          ? 'Security Ops'
                          : domainConsoleKind === 'robotics'
                            ? 'Robotics Arena'
                            : 'IoT Console'}
                </button>
              )}
            </div>

            <button
              onClick={() => setBottomOpen((v) => !v)}
              aria-label="Toggle bottom dock"
              className="p-1 text-[#5C5C58] hover:text-[#141414]"
            >
              {bottomOpen ? <PanelBottomClose className="h-4 w-4" /> : <PanelBottomOpen className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {bottomOpen && (
          <div className="h-[108px] overflow-hidden bg-[#FAFAF8] px-4 py-2.5">
            {bottomTab === 'telemetry' && (
              <div className="flex h-full items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="border border-[#C2C2BA] bg-[#C9D2C4] px-4 py-2 font-mono text-[20px] font-bold tabular-nums text-[#1D2922]">
                    {multimeter.displayText}
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      {(['V_DC', 'I_MA', 'R_OHM', 'CONT'] as MultimeterProbeState['mode'][]).map((m) => (
                        <button
                          key={m}
                          onClick={() => setMultimeterRaw((p) => ({ ...p, mode: m }))}
                          className={`border px-2 py-0.5 font-mono text-[10px] font-medium ${
                            multimeterRaw.mode === m
                              ? 'border-[#141414] bg-[#141414] text-white'
                              : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
                          }`}
                        >
                          {m.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                    <div className="text-[11px] text-[#5C5C58]">{multimeter.note}</div>
                  </div>
                </div>

                {/* Structured live circuit diagnostics + transparent model note */}
                <div className="relative hidden lg:block max-w-md text-right text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDiagOpen((o) => !o)}
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-left transition-colors ${
                      circuitDiagnostics.primary?.severity === 'error'
                        ? 'border-[#B42318]/40 bg-[#FEF3F2] font-semibold text-[#B42318]'
                        : circuitDiagnostics.primary?.severity === 'warning'
                          ? 'border-[#C7A42E] bg-[#FBF7EB] font-medium text-[#855B14]'
                          : circuitDiagnostics.primary?.severity === 'ok'
                            ? 'border-[#1D6E48]/30 bg-[#ECFDF3] font-medium text-[#1D6E48]'
                            : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
                    }`}
                    title="Inspect live circuit diagnostics and simulation model notes"
                  >
                    <span>{circuitDiagnostics.summary}</span>
                  </button>
                  {diagOpen && (
                    <div className="absolute bottom-full right-0 z-40 mb-2 w-[340px] border border-[#141414]/25 bg-white p-3 text-left shadow-xl">
                      <div className="flex items-center justify-between border-b border-[#EEEEEB] pb-1.5">
                        <span className="text-[11px] font-semibold text-[#141414]">Live Circuit Diagnostics</span>
                        <button
                          type="button"
                          onClick={() => setDiagOpen(false)}
                          aria-label="Close diagnostics"
                          className="text-[#5C5C58] hover:text-[#141414]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto cp-scroll">
                        {circuitDiagnostics.items.map((item) => (
                          <li key={item.code} className="border-b border-[#F2F2EE] pb-2 last:border-b-0 last:pb-0">
                            <div
                              className={`text-[11px] font-semibold ${
                                item.severity === 'error'
                                  ? 'text-[#B42318]'
                                  : item.severity === 'warning'
                                    ? 'text-[#855B14]'
                                    : item.severity === 'ok'
                                      ? 'text-[#1D6E48]'
                                      : 'text-[#141414]'
                              }`}
                            >
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-[10.5px] leading-snug text-[#3F3F3B]">{item.message}</div>
                            <div className="mt-0.5 text-[10px] leading-snug text-[#5C5C58]">Fix: {item.fixHint}</div>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 border-t border-[#EEEEEB] pt-1.5 text-[9.5px] leading-snug text-[#5C5C58]">
                        {circuitDiagnostics.modelNote}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {bottomTab === 'scope' && (
              <div className="h-full overflow-hidden">
                <SignalScope
                  mode={scopePwmDuty > 0 && scopePwmDuty < 100 ? 'pwm' : 'dc'}
                  amplitudeV={sim.sourceVoltage || 5}
                  dutyCycle={scopePwmDuty || 50}
                  height={64}
                />
              </div>
            )}

            {bottomTab === 'serial' && (
              <div className="cp-scroll h-full overflow-y-auto border border-[#DCDCD6] bg-[#161719] px-3 py-1.5 font-mono text-[11px] text-[#E5E7EB]">
                {mcuState.serialLines.length === 0
                  ? 'No serial output yet.'
                  : mcuState.serialLines.slice(-6).map((l, i) => <div key={i}>{l}</div>)}
              </div>
            )}
          </div>
        )}
      </footer>

      {/* Inventory Hover Spec Tooltip */}
      {hoveredInv && (
        <ComponentHoverCard
          typeId={hoveredInv.typeId}
          x={hoveredInv.x}
          y={hoveredInv.y}
          contextRole={
            practical
              ? `Used in ${practical.title} (${moduleLabel})`
              : miniProject
                ? `Part of ${miniProject.title} (${moduleLabel})`
                : undefined
          }
          interactionHint={
            COMPONENT_CATALOG[hoveredInv.typeId]?.placeable
              ? 'Click or drag onto bench to place · Info icon for 3D specs'
              : 'Click Info icon for full specifications'
          }
        />
      )}

      {/* Standalone Component Discovery Inspector Modal */}
      {inspectTypeId && (
        <ComponentInspector
          typeId={inspectTypeId}
          placedComponents={components}
          contextRole={
            practical
              ? `Used in ${practical.title} (${moduleLabel})`
              : miniProject
                ? `Part of ${miniProject.title} (${moduleLabel})`
                : undefined
          }
          onSelectRelated={(nextId) => setInspectTypeId(nextId)}
          modal
          onClose={() => setInspectTypeId(null)}
          onAddToBench={(id) => {
            handleAddComponent(id);
            setInspectTypeId(null);
          }}
        />
      )}
      {/* Interactive IoT Engineering Console Overlay (M07 & M08 Labs + Mini Projects) */}
      {iotConsoleOpen && (iotConsoleSpec || domainConsoleKind) && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIotConsoleOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
        >
          <div className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden border border-[#141414] bg-white shadow-2xl">
            {domainConsoleKind === 'cloud' ? (
              <CloudMonitoringConsole labId={activeLabOrProjId ?? 'm9-lab'} onClose={() => setIotConsoleOpen(false)} />
            ) : domainConsoleKind === 'smart_home' ? (
              <SmartHomeConsole labId={activeLabOrProjId ?? 'm10-lab'} onClose={() => setIotConsoleOpen(false)} />
            ) : domainConsoleKind === 'iiot' ? (
              <IndustrialScadaConsole labId={activeLabOrProjId ?? 'm11-lab'} onClose={() => setIotConsoleOpen(false)} />
            ) : domainConsoleKind === 'security' ? (
              <SecurityOpsConsole labId={activeLabOrProjId ?? 'm12-lab'} onClose={() => setIotConsoleOpen(false)} />
            ) : domainConsoleKind === 'robotics' ? (
              <RoboticsArenaConsole labId={activeLabOrProjId ?? 'm13-lab'} onClose={() => setIotConsoleOpen(false)} />
            ) : iotConsoleSpec ? (
              <IotPracticalConsole
                labId={activeLabOrProjId ?? 'iot-lab'}
                mode={iotConsoleSpec.mode}
                allowAllTabs={iotConsoleSpec.allowAllTabs}
                initialState={iotLabState}
                onStateChange={(next) => {
                  setHasInteracted(true);
                  setIotLabState(next);
                }}
                externalMqttEvents={mcuState.mqttEvents}
                onClose={() => setIotConsoleOpen(false)}
              />
            ) : null}
          </div>
        </div>
      )}
      {/* Mini Project Build Mode Chooser (Guided Build recommended vs Free Build) */}
      {showModeChooser && mode === 'project' && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModeChooser(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl border border-[#141414] bg-white shadow-2xl">
            <div className="h-1 w-full bg-[#C7A42E]" />
            <div className="relative border-b border-[#EEEEEB] px-6 py-5 pr-12">
              <button
                type="button"
                aria-label="Close build mode dialog"
                onClick={() => setShowModeChooser(false)}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded border border-[#DCDCD6] bg-white text-[#5C5C58] transition-colors hover:border-[#141414] hover:text-[#141414]"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#5C5C58]">
                {moduleLabel}
              </div>
              <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5C5C58]">
                Choose how you want to build this project. Both modes use the exact same 3D workbench, wiring engine, embedded C++ compiler, and live validation rules.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
              <button
                onClick={() => {
                  setGuidanceMode('guided');
                  setLeftOpen(true);
                  setRightTab('guide');
                  setRightOpen(true);
                  setShowPinsForStep(true);
                  setShowModeChooser(false);
                  setHasInteracted(true);
                  soundEngine.click();
                }}
                className="flex flex-col border-2 border-[#141414] bg-[#FAFAF8] p-4 text-left transition-colors hover:bg-[#F2F7FA]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#141414]">
                    <Sparkles className="h-3.5 w-3.5 text-[#1EC8FF]" />
                    Guided Build
                  </span>
                  <span className="bg-[#C7A42E] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                    Recommended
                  </span>
                </div>
                <p className="mt-2.5 text-[12px] leading-relaxed text-[#3F3F3B]">
                  Step-by-step coaching with floating 3D NEXO. Get clear explanations for every component, wire connection, C++ edit, and live test.
                </p>
                <div className="mt-auto pt-4 text-[11.5px] font-semibold text-[#141414]">
                  Start Guided Build →
                </div>
              </button>

              <button
                onClick={() => {
                  setGuidanceMode('free');
                  setShowModeChooser(false);
                  setHasInteracted(true);
                  emitNexoEvent({ type: 'RETURN_IDLE' });
                  soundEngine.click();
                }}
                className="flex flex-col border border-[#DCDCD6] bg-white p-4 text-left transition-colors hover:border-[#141414] hover:bg-[#FAFAF8]"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#141414]">
                    <Compass className="h-3.5 w-3.5 text-[#5C5C58]" />
                    Free Build
                  </span>
                  <span className="font-mono text-[9px] uppercase text-[#8E8E88]">Independent</span>
                </div>
                <p className="mt-2.5 text-[12px] leading-relaxed text-[#5C5C58]">
                  Build independently with full access to all components and code tools. NEXO stays quietly aside unless you click Ask NEXO.
                </p>
                <div className="mt-auto pt-4 text-[11.5px] font-semibold text-[#5C5C58]">
                  Start Free Build →
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lab / Project / Environment Verification & Completion Dialog */}
      {completionDialog && isTrackedLab && (
        <CompletionDialog
          kind={mode === 'project' ? 'project' : mode === 'environment' ? 'environment' : 'practical'}
          variant={completionDialog}
          status={labStatus}
          progressPercent={progressPercent}
          title={title}
          label={moduleLabel}
          completedAt={labProgressRecord?.completedAt}
          rules={rules}
          failedValidations={labEval?.failedValidations}
          completedObjectives={labEval?.completedObjectives}
          pendingObjectives={labEval?.pendingObjectives}
          nextAction={labEval?.nextAction}
          completedStepCount={nexoProjectScript ? nexoCompletedStepIds.length : labEval?.completedStepsCount ?? completedStepIds.length}
          totalStepCount={nexoProjectScript ? nexoProjectScript.length : labEval?.totalSteps ?? activeSteps.length}
          skills={practical?.skills ?? miniProject?.skills ?? []}
          milestones={miniProject?.milestones ?? []}
          nextActivityLabel={nextActivityLabel}
          onContinueNext={onContinueNext}
          onKeepExploring={() => setCompletionDialog(null)}
          onExitLab={() => {
            handleExitBack();
          }}
          onJumpToTask={handleJumpToTask}
        />
      )}

      {/* Full-Viewport Floating 3D NEXO Instructor Overlay */}
      <NexoOverlay
        enabled={!showModeChooser}
        modalOpen={Boolean(completionDialog || showModeChooser)}
        defaultMinimized={mode === 'project' && guidanceMode !== 'guided'}
        panelOffsets={{
          left: leftOpen ? (mode === 'project' ? 320 : 252) : 36,
          right: rightOpen ? (rightTab === 'code' ? 420 : 320) : 44,
          bottom: (bottomOpen ? 196 : 44) + (!nexoProjectScript && activeStep && !showModeChooser ? 38 : 0),
        }}
        anchors={nexoAnchorsRef.current}
        command={nexoCommand}
        guidanceMode={guidanceMode}
        muted={muted}
        paused={nexoPaused}
        canSkip={!nexoProjectScript && stepIdx < activeSteps.length - 1}
        canGoPrev={!nexoProjectScript && stepIdx > 0}
        beginnerConcepts={
          !nexoProjectScript && activeStep
            ? detectBeginnerConcepts(
                `${activeStep.title} ${activeStep.instruction} ${wiringEval.nextPending?.purpose ?? ''} ${nexoCommand?.speech ?? ''}`
              )
            : []
        }
        onSwitchFreeBuild={
          mode === 'project' || activeSteps.length > 0
            ? () => {
                setGuidanceMode('free');
                setNexoHighlightId(null);
                setNexoPointerGuide(null);
                emitNexoEvent({ type: 'RETURN_IDLE' });
              }
            : undefined
        }
        onShowMe={
          !nexoProjectScript && guidanceMode === 'guided' && activeStep
            ? () => {
                soundEngine.click();
                setNexoPaused(false);
                if (activeStep.highlightInventoryId) {
                  ensureInventoryCardVisible(activeStep.highlightInventoryId, undefined, true);
                  pointRingAtAnchor(`component-${activeStep.highlightInventoryId}`, 'cyan', 160);
                } else if (
                  activeStep.checkType === 'code_ran' ||
                  activeStep.checkType === 'pwm_active' ||
                  activeStep.checkType === 'adc_read'
                ) {
                  setRightOpen(true);
                  setRightTab('code');
                  pointRingAtAnchor(mcuState.compileError ? 'code-editor' : 'code-run-button', mcuState.compileError ? 'error' : 'cyan', 200);
                } else if (activeStep.checkType === 'simulation_running' || activeStep.checkType === 'led_lit') {
                  pointRingAtAnchor('run-button', 'cyan', 120);
                }
                lastNexoSpeechKeyRef.current = '';
                const next = wiringEval.nextPending;
                if (
                  next &&
                  !next.connected &&
                  next.fromInstanceId &&
                  next.toInstanceId &&
                  !next.missingComponentTypeId
                ) {
                  const fromPt = nexoAnchorsRef.current.projectWorldTarget(next.fromInstanceId, next.fromTypeId, next.fromTerminalId);
                  const toPt = nexoAnchorsRef.current.projectWorldTarget(next.toInstanceId, next.toTypeId, next.toTerminalId);
                  if (fromPt && toPt) setNexoPointerGuide({ from: fromPt, to: toPt, tone: 'cyan' });
                }
              }
            : undefined
        }
        onRepeat={
          !nexoProjectScript && guidanceMode === 'guided' && activeStep
            ? () => {
                soundEngine.click();
                setNexoPaused(false);
                lastNexoSpeechKeyRef.current = '';
                const vw = window.innerWidth || 1280;
                const vh = window.innerHeight || 720;
                const msg = buildBeginnerStepGuidance(activeStep, wiringEval.nextPending, components);
                setNexoCommand(
                  nexoEngineRef.current.planForStep(
                    activeStep,
                    nexoAnchorsRef.current,
                    vw,
                    vh,
                    currentStepDone,
                    activeStep.targetInstanceId,
                    activeStep.targetTypeId,
                    { overrideSpeech: msg }
                  )
                );
              }
            : undefined
        }
        onPrevStep={
          !nexoProjectScript && guidanceMode === 'guided' && stepIdx > 0
            ? () => {
                soundEngine.click();
                lastNexoSpeechKeyRef.current = '';
                setNexoPointerGuide(null);
                setStepIdx((i) => Math.max(0, i - 1));
              }
            : undefined
        }
        onTogglePause={
          !nexoProjectScript && guidanceMode === 'guided'
            ? () => {
                soundEngine.click();
                setNexoPaused((p) => !p);
              }
            : undefined
        }
        onSkipStep={
          !nexoProjectScript && guidanceMode === 'guided' && stepIdx < activeSteps.length - 1
            ? () => {
                soundEngine.click();
                lastNexoSpeechKeyRef.current = '';
                setNexoPointerGuide(null);
                setStepIdx((i) => Math.min(activeSteps.length - 1, i + 1));
              }
            : undefined
        }
        onRestart={
          !nexoProjectScript && guidanceMode === 'guided' && activeSteps.length > 0
            ? () => {
                soundEngine.click();
                lastNexoSpeechKeyRef.current = '';
                setNexoPointerGuide(null);
                setNexoPaused(false);
                setStepIdx(0);
              }
            : undefined
        }
        waypoints={nexoWaypoints}
        pointerGuide={nexoPointerGuide}
        stepBadge={
          nexoProjectScript
            ? `Step ${nexoStepIdx + 1}/${nexoProjectScript.length}`
            : activeStep
              ? `Step ${stepIdx + 1}/${activeSteps.length}`
              : undefined
        }
        panelContent={
          nexoProjectScript && currentNexoStep && guidanceMode === 'guided' && !completionDialog && !showModeChooser ? (
            <NexoInstructorPanel
              step={currentNexoStep}
              stepIdx={nexoStepIdx}
              totalSteps={nexoProjectScript.length}
              evaluation={currentNexoEval}
              customMessage={nexoCustomMsg}
              paused={nexoPaused}
              muted={muted}
              canGoNext={nexoStepIdx < nexoProjectScript.length - 1}
              canGoPrev={nexoStepIdx > 0}
              onShowMe={() => {
                soundEngine.click();
                setNexoPaused(false);
                guideToNexoStep(nexoStepIdx, true);
              }}
              onRepeat={() => {
                soundEngine.click();
                setNexoCustomMsg(null);
                guideToNexoStep(nexoStepIdx, true);
              }}
              onTogglePause={() => {
                soundEngine.click();
                setNexoPaused((p) => !p);
              }}
              onToggleMute={() => {
                soundEngine.muted = !muted;
                setMuted(soundEngine.muted);
              }}
              onHintUsed={() => setNexoHintsUsed((h) => h + 1)}
              onPrevStep={() => {
                soundEngine.click();
                setNexoCustomMsg(null);
                setNexoPointerGuide(null);
                setNexoStepIdx((i) => Math.max(0, i - 1));
              }}
              onNextStep={() => {
                soundEngine.click();
                if (currentNexoStep.phase === 'PROJECT_INTRODUCTION') {
                  setNexoIntroAck(true);
                }
                setNexoCustomMsg(null);
                setNexoPointerGuide(null);
                setNexoStepIdx((i) => Math.min(nexoProjectScript.length - 1, i + 1));
              }}
              onRestart={() => {
                soundEngine.click();
                setNexoCustomMsg(null);
                setNexoPointerGuide(null);
                setNexoPaused(false);
                setNexoStepIdx(0);
              }}
              onExitGuided={() => {
                soundEngine.click();
                setGuidanceMode('free');
                setNexoHighlightId(null);
                setNexoPointerGuide(null);
                setNexoWaypoints(null);
                emitNexoEvent({ type: 'RETURN_IDLE' });
              }}
            />
          ) : null
        }
        onToggleMute={() => {
          soundEngine.muted = !muted;
          setMuted(soundEngine.muted);
        }}
        onRobotClick={() => {
          soundEngine.click();
          if (nexoProjectScript && guidanceMode === 'guided') {
            guideToNexoStep(nexoStepIdx, true);
          } else if (nexoProjectScript && guidanceMode === 'free') {
            const ctxHint = buildFreeBuildContextHint(nexoLiveSnap);
            nexoSeqRef.current += 1;
            setNexoHighlightId(ctxHint.targetAnchorId);
            setNexoCommand({
              id: nexoSeqRef.current,
              anchorId: ctxHint.targetAnchorId,
              side: 'auto',
              gesture: 'think',
              mood: 'thinking',
              speech: `${ctxHint.title}: ${ctxHint.message}`,
              autoDismissMs: 6500,
              highlightAnchorId: ctxHint.targetAnchorId,
            });
          } else if (guidanceMode === 'guided' && activeStep) {
            const vw = window.innerWidth || 1280;
            const vh = window.innerHeight || 720;
            setNexoCommand(
              nexoEngineRef.current.planForStep(
                activeStep,
                nexoAnchorsRef.current,
                vw,
                vh,
                currentStepDone,
                activeStep.targetInstanceId,
                activeStep.targetTypeId
              )
            );
          } else {
            emitNexoEvent({
              type: 'HELP_REQUESTED',
              targetAnchorId: components.length === 0 ? 'inventory' : wires.length === 0 ? 'wire-tool' : 'run-button',
              stepTitle: activeStep?.title,
            });
          }
        }}
      />
    </div>
  );
}
