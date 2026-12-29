import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  Circle,
  Crosshair,
  MousePointer2,
  Play,
  Redo2,
  RotateCcw,
  Square,
  Undo2,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import { COMPONENT_CATALOG, WIRE_COLOR_PRESETS } from '../data/componentCatalog';
import { evaluateAssessmentQuestion } from '../engine/assessmentValidator';
import { soundEngine } from '../engine/audio';
import { evaluateMultimeter, simulateCircuit, validateWireConnection } from '../engine/circuitSolver';
import { createInitialMcuState } from '../engine/cppRuntime';
import { detectFirmwareLanguage, FirmwareRunner } from '../engine/firmwareRuntime';
import { AC_WIRE_COLOR_PRESETS, DC_WIRE_COLOR_PRESETS } from '../engine/wiringGuideEngine';
import { useCircuitHistory } from '../hooks/useCircuitHistory';
import { ComponentInspect3D } from '../three/ComponentInspect3D';
import { WorkbenchCanvas, type GuidedPinTarget, type WorkbenchTool } from '../three/WorkbenchCanvas';
import type {
  AssessmentAttemptRecord,
  AssessmentQuestionKind,
  ComponentTypeId,
  CourseModule,
  FirmwareLanguage,
  McuRuntimeState,
  MultimeterProbeState,
  PlacedComponent,
  WireConnection,
} from '../types/platform';
import {
  AssessmentInventoryDrawer,
  MatchComponentsWidget,
  OrderingBuilderWidget,
  ParamConfigWidget,
  SchematicReadingWidget,
  TelemetryChartWidget,
} from './AssessmentWidgets';
import { CodeWorkspace } from './CodeWorkspace';
import { HintConsole } from './HintConsole';
import { ToolbarDivider, ToolbarGroup, ViewportBannerStack, WorkspaceBottomBar, WorkspaceToolbar } from './WorkspaceChrome';

interface AssessmentViewProps {
  module: CourseModule;
  attemptHistory?: AssessmentAttemptRecord[];
  bestAttempt?: AssessmentAttemptRecord;
  initialShowReport?: boolean;
  onReportVisibilityChange?: (showReport: boolean) => void;
  onComplete: (record: AssessmentAttemptRecord) => void;
  onReviewLesson?: (lessonId: string) => void;
  onBack: () => void;
  onReturnToCourse?: () => void;
  onReturnToCourseMap?: () => void;
  onLaunchMiniProject: () => void;
}

const KIND_BADGE_LABEL: Record<AssessmentQuestionKind, string> = {
  identify_3d: '3D Object Detection',
  drag_architecture: 'Architecture Builder',
  sequence_build: 'Sequence Building',
  match_components: 'Component Matching',
  param_config: 'Parameter Configuration',
  data_interpret: 'Telemetry Analysis',
  circuit_reading: 'Schematic Reading',
  wire_circuit: 'Interactive Wiring',
  troubleshoot_3d: '3D Troubleshooting',
  code_debug: 'Code Debugging',
  build_verify: '3D System Assembly',
  build_circuit: '3D Circuit Build',
  repair_fault: 'Fault Repair',
  scenario_decision: 'Engineering Scenario',
  select_component: 'Concept Check',
  identify_pin: 'Pin Identification',
  measure_voltage: 'Measurement',
  calculate_verify: 'Calculation',
  code_gpio: 'GPIO Coding',
  code_pwm: 'PWM Coding',
  read_adc: 'ADC Reading',
};

function initialParamMap(controls?: { id: string; defaultValue: number | string | boolean }[]) {
  const out: Record<string, number | string | boolean> = {};
  for (const c of controls ?? []) out[c.id] = c.defaultValue;
  return out;
}

interface AssessmentDraftState {
  qIdx: number;
  hintsRevealed: Record<string, number>;
  attemptsCount: Record<string, number>;
  resultsMap: Record<string, { passed: boolean; earnedPoints: number; hintsUsed: number; attempts: number }>;
  finished: boolean;
}

function readAssessmentDraft(storageKey: string): Partial<AssessmentDraftState> | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AssessmentDraftState>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function AssessmentView({
  module,
  attemptHistory = [],
  bestAttempt,
  initialShowReport = false,
  onReportVisibilityChange,
  onComplete,
  onReviewLesson,
  onBack,
  onReturnToCourse,
  onReturnToCourseMap,
  onLaunchMiniProject,
}: AssessmentViewProps) {
  const assessment = module.assessment;
  const maxAttempts = assessment.maxAttempts ?? 2;
  const alreadyPassed = Boolean(bestAttempt?.passed);
  const attemptsExhausted = !alreadyPassed && attemptHistory.length >= maxAttempts;
  const draftStorageKey = `cp_assessment_draft_${assessment.assessmentId}`;
  const initialDraft = useMemo(() => readAssessmentDraft(draftStorageKey), [draftStorageKey]);

  const [qIdx, setQIdx] = useState(() => {
    const saved = typeof initialDraft?.qIdx === 'number' ? initialDraft.qIdx : 0;
    return Math.max(0, Math.min(assessment.questions.length - 1, saved));
  });
  const question = assessment.questions[qIdx];

  // Shared 3D Workbench state
  const [components, setComponents] = useState<PlacedComponent[]>(() => question.scenario.components.map((c) => ({ ...c })));
  const [wires, setWires] = useState<WireConnection[]>(() => question.scenario.wires.map((w) => ({ ...w })));
  const history = useCircuitHistory({ components, wires });
  useEffect(() => {
    history.syncCurrent({ components, wires });
  }, [components, wires, history]);

  const isAcChallenge =
    components.some((c) => ['energy_meter_pzem', 'smart_plug', 'smart_bulb', 'smart_ac_unit'].includes(c.typeId)) ||
    question.availableInventory.some((t) => ['energy_meter_pzem', 'smart_plug', 'smart_bulb'].includes(t));
  const domainWirePresets = isAcChallenge
    ? [...AC_WIRE_COLOR_PRESETS, ...DC_WIRE_COLOR_PRESETS.slice(0, 3)]
    : WIRE_COLOR_PRESETS;

  const [wireColor, setWireColor] = useState(domainWirePresets[0].value);
  const [wireToast, setWireToast] = useState<{ severity: 'ok' | 'warning' | 'error'; message: string } | null>(null);
  const showWireToast = (severity: 'ok' | 'warning' | 'error', message: string) => {
    setWireToast({ severity, message });
    window.setTimeout(() => setWireToast((c) => (c?.message === message ? null : c)), 3400);
  };

  const [running, setRunning] = useState(false);
  const [tool, setTool] = useState<WorkbenchTool>('select');
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [pendingWireStart, setPendingWireStart] = useState<{ instanceId: string; terminalId: string } | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);

  // Per-question interactive answer state
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedReasoning, setSelectedReasoning] = useState('');
  const [numericAnswer, setNumericAnswer] = useState('');
  const [selected3DPartId, setSelected3DPartId] = useState<string | null>(null);
  const [orderList, setOrderList] = useState<string[]>(() => (question.orderingItems ?? []).map((i) => i.id));
  const [matchMap, setMatchMap] = useState<Record<string, string>>({});
  const [paramValues, setParamValues] = useState<Record<string, number | string | boolean>>(() =>
    initialParamMap(question.paramControls)
  );
  const [code, setCode] = useState<string>(question.defaultCode ?? '');
  const [codeLanguage, setCodeLanguage] = useState<FirmwareLanguage>(
    question.codeLanguage ?? detectFirmwareLanguage(question.defaultCode ?? '', question.scenario.mcuType ?? 'arduino_uno')
  );
  const [codeRan, setCodeRan] = useState(false);
  const [mcuState, setMcuState] = useState<McuRuntimeState>(() =>
    createInitialMcuState(question.scenario.mcuType ?? 'arduino_uno')
  );
  const runnerRef = useRef<FirmwareRunner | null>(null);
  const mcuVoltageRef = useRef<Record<number, number>>({});

  const [multimeterRaw, setMultimeterRaw] = useState<MultimeterProbeState>({
    mode: 'V_DC',
    reading: null,
    unit: 'V',
    displayText: '---',
    note: 'Use Probe tool on two terminals.',
  });

  // Per-question persistent scoring/submission tracking
  const [hintsRevealed, setHintsRevealed] = useState<Record<string, number>>(
    () => (initialDraft?.hintsRevealed && typeof initialDraft.hintsRevealed === 'object' ? initialDraft.hintsRevealed : {})
  );
  const [attemptsCount, setAttemptsCount] = useState<Record<string, number>>(
    () => (initialDraft?.attemptsCount && typeof initialDraft.attemptsCount === 'object' ? initialDraft.attemptsCount : {})
  );
  const [resultsMap, setResultsMap] = useState<
    Record<string, { passed: boolean; earnedPoints: number; hintsUsed: number; attempts: number }>
  >(() => (initialDraft?.resultsMap && typeof initialDraft.resultsMap === 'object' ? initialDraft.resultsMap : {}));
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [hasChecked, setHasChecked] = useState(false);
  const [finished, setFinished] = useState(() => Boolean(initialShowReport || initialDraft?.finished));

  const persistDraft = (override?: Partial<AssessmentDraftState>) => {
    try {
      const payload: AssessmentDraftState = {
        qIdx,
        hintsRevealed,
        attemptsCount,
        resultsMap,
        finished,
        ...override,
      };
      window.localStorage.setItem(draftStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  };

  useEffect(() => {
    persistDraft();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftStorageKey, qIdx, hintsRevealed, attemptsCount, resultsMap, finished]);

  useEffect(() => {
    if (initialShowReport) {
      setFinished(true);
    }
  }, [initialShowReport]);

  const handleExitBack = () => {
    persistDraft();
    onBack();
  };

  const handleReturnToCourse = () => {
    persistDraft();
    if (onReturnToCourse) onReturnToCourse();
    else onBack();
  };

  const handleReturnToCourseMap = () => {
    persistDraft();
    if (onReturnToCourseMap) onReturnToCourseMap();
    else handleReturnToCourse();
  };

  // Reset question state cleanly when navigating across Q1–Q5
  useEffect(() => {
    setComponents(question.scenario.components.map((c) => ({ ...c })));
    setWires(question.scenario.wires.map((w) => ({ ...w })));
    setRunning(false);
    setTool(question.kind === 'wire_circuit' ? 'wire' : 'select');
    setInventoryOpen(false);
    setPendingWireStart(null);
    setSelectedWireId(null);
    setSelectedComponentId(null);
    setSelectedOption('');
    setSelectedReasoning('');
    setNumericAnswer('');
    setSelected3DPartId(null);
    setOrderList((question.orderingItems ?? []).map((i) => i.id));
    setMatchMap({});
    setParamValues(initialParamMap(question.paramControls));
    setCode(question.defaultCode ?? '');
    setCodeLanguage(
      question.codeLanguage ?? detectFirmwareLanguage(question.defaultCode ?? '', question.scenario.mcuType ?? 'arduino_uno')
    );
    setCodeRan(false);
    runnerRef.current = null;
    setMcuState(createInitialMcuState(question.scenario.mcuType ?? 'arduino_uno'));
    setFeedback(null);
    setHasChecked(false);
  }, [question]);

  useEffect(() => {
    if (!domainWirePresets.some((p) => p.value === wireColor)) {
      setWireColor(domainWirePresets[0].value);
    }
  }, [isAcChallenge, domainWirePresets, wireColor]);

  const sim = useMemo(
    () => simulateCircuit(components, wires, running, mcuState),
    [components, wires, running, mcuState]
  );

  useEffect(() => {
    mcuVoltageRef.current = sim.mcuPinVoltages;
  }, [sim.mcuPinVoltages]);

  useEffect(() => {
    if (!mcuState.running || !runnerRef.current) return;
    const t = window.setInterval(() => {
      if (runnerRef.current) setMcuState(runnerRef.current.tick(150));
    }, 150);
    return () => window.clearInterval(t);
  }, [mcuState.running]);

  const multimeter = useMemo(
    () => evaluateMultimeter(multimeterRaw, components, wires, sim),
    [multimeterRaw, components, wires, sim]
  );

  // Live requirement evaluation for crisp ✓ / ○ / ✕ UI feedback
  const liveEval = useMemo(
    () =>
      evaluateAssessmentQuestion({
        question,
        components,
        wires,
        sim,
        mcuState,
        running,
        selectedOption,
        selectedReasoning,
        numericAnswer,
        selected3DPartId,
        orderList,
        matchMap,
        paramValues,
        selectedFaultCompId: selectedComponentId,
        codeRan,
      }),
    [
      question,
      components,
      wires,
      sim,
      mcuState,
      running,
      selectedOption,
      selectedReasoning,
      numericAnswer,
      selected3DPartId,
      orderList,
      matchMap,
      paramValues,
      selectedComponentId,
      codeRan,
    ]
  );

  // Guided pin highlights for interactive wiring challenges
  const guidedPinTargets: GuidedPinTarget[] = useMemo(() => {
    if (question.kind !== 'wire_circuit' || !question.requiredWireLinks) return [];
    const targets: GuidedPinTarget[] = [];
    for (const link of question.requiredWireLinks) {
      const done = wires.some((w) => {
        const a = components.find((c) => c.instanceId === w.fromInstanceId);
        const b = components.find((c) => c.instanceId === w.toInstanceId);
        if (!a || !b) return false;
        return (
          (a.typeId === link.fromTypeId && w.fromTerminalId === link.fromTerminalId && b.typeId === link.toTypeId && w.toTerminalId === link.toTerminalId) ||
          (b.typeId === link.fromTypeId && w.toTerminalId === link.fromTerminalId && a.typeId === link.toTypeId && w.fromTerminalId === link.toTerminalId)
        );
      });
      if (!done) {
        const fc = components.find((c) => c.typeId === link.fromTypeId);
        const tc = components.find((c) => c.typeId === link.toTypeId);
        if (fc) targets.push({ instanceId: fc.instanceId, terminalId: link.fromTerminalId, label: link.fromTerminalId.toUpperCase(), tone: 'cyan' });
        if (tc) targets.push({ instanceId: tc.instanceId, terminalId: link.toTerminalId, label: link.toTerminalId.toUpperCase(), tone: 'cyan' });
        break;
      }
    }
    return targets;
  }, [question, components, wires]);

  const placedCounts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const c of components) out[c.typeId] = (out[c.typeId] ?? 0) + 1;
    return out;
  }, [components]);

  const revealedCount = hintsRevealed[question.id] ?? 0;
  const penalty = question.hints.slice(0, revealedCount).reduce((s, h) => s + h.penaltyPoints, 0);

  const handlePlaceComponent = (typeId: ComponentTypeId, dropOffset?: [number, number]) => {
    const spec = COMPONENT_CATALOG[typeId];
    if (!spec) return;
    history.pushHistory({ components, wires });
    const count = components.length;
    const col = count % 3;
    const row = Math.floor(count / 3);
    const pos: [number, number, number] = dropOffset
      ? [dropOffset[0], 0, dropOffset[1]]
      : [-0.4 + col * 2.2, 0, -1.0 + row * 1.9];
    const newComp: PlacedComponent = {
      instanceId: `${typeId}-${Date.now().toString(36).slice(-4)}`,
      typeId,
      label: spec.shortName,
      position: pos,
      rotationY: 0,
    };
    setComponents((prev) => [...prev, newComp]);
    setSelectedComponentId(newComp.instanceId);
    soundEngine.click();
    showWireToast('ok', `Placed ${spec.shortName} on workbench.`);
  };

  const handleRunCode = () => {
    const runner = new FirmwareRunner(
      question.scenario.mcuType ?? 'esp32_devkit',
      codeLanguage,
      (pin) => mcuVoltageRef.current[pin] ?? 0
    );
    runnerRef.current = runner;
    const st = runner.compileAndStart(code);
    const ticked = st.compiled ? runner.tick(180) : st;
    setMcuState(ticked);
    setCodeRan(true);
    if (ticked.compiled) {
      setRunning(true);
      soundEngine.success();
    } else {
      soundEngine.error();
    }
  };

  const evaluateCurrentQuestion = () => {
    const nextAttempts = (attemptsCount[question.id] ?? 0) + 1;
    setAttemptsCount((p) => ({ ...p, [question.id]: nextAttempts }));
    setHasChecked(true);

    if (liveEval.passed) {
      const earned = Math.max(4, question.maxPoints - penalty);
      setResultsMap((prev) => ({
        ...prev,
        [question.id]: { passed: true, earnedPoints: earned, hintsUsed: revealedCount, attempts: nextAttempts },
      }));
      setFeedback({ ok: true, msg: liveEval.message });
      soundEngine.success();
    } else {
      setResultsMap((prev) => ({
        ...prev,
        [question.id]: prev[question.id]?.passed
          ? prev[question.id]
          : { passed: false, earnedPoints: 0, hintsUsed: revealedCount, attempts: nextAttempts },
      }));
      setFeedback({ ok: false, msg: liveEval.message });
      soundEngine.error();
    }
  };

  const handleFinishAssessment = () => {
    const normalized = assessment.questions.map((q) => {
      const r = resultsMap[q.id];
      return {
        questionId: q.id,
        passed: Boolean(r?.passed),
        earnedPoints: r?.earnedPoints ?? 0,
        hintsUsed: hintsRevealed[q.id] ?? 0,
        attempts: attemptsCount[q.id] ?? 0,
      };
    });
    const score = normalized.reduce((s, r) => s + r.earnedPoints, 0);
    const maxScore = assessment.questions.reduce((s, q) => s + q.maxPoints, 0);
    const percent = Math.round((score / maxScore) * 100);
    const hintsUsed = normalized.reduce((s, r) => s + r.hintsUsed, 0);
    const incorrectAttempts = normalized.reduce((s, r) => s + Math.max(0, r.attempts - (r.passed ? 1 : 0)), 0);

    const record: AssessmentAttemptRecord = {
      score,
      maxScore,
      percent,
      passed: percent >= assessment.passScorePercent,
      hintsUsed,
      incorrectAttempts,
      questionResults: normalized,
      completedAt: new Date().toISOString(),
    };
    onComplete(record);
    setFinished(true);
    persistDraft({ finished: true });
    onReportVisibilityChange?.(true);
    if (record.passed) soundEngine.success();
  };

  // Final Report Screen
  if (finished || attemptsExhausted) {
    const latestScore = finished
      ? assessment.questions.reduce((s, q) => s + (resultsMap[q.id]?.earnedPoints ?? 0), 0)
      : bestAttempt?.score ?? 0;
    const latestMax = finished
      ? assessment.questions.reduce((s, q) => s + q.maxPoints, 0)
      : bestAttempt?.maxScore ?? 100;
    const percent = Math.round((latestScore / Math.max(1, latestMax)) * 100);
    const passed = percent >= assessment.passScorePercent || alreadyPassed;
    const totalHints = finished
      ? assessment.questions.reduce((s, q) => s + (hintsRevealed[q.id] ?? 0), 0)
      : bestAttempt?.hintsUsed ?? 0;
    const totalAttempts = finished
      ? assessment.questions.reduce((s, q) => s + (attemptsCount[q.id] ?? 0), 0)
      : bestAttempt?.incorrectAttempts ?? 0;

    return (
      <div className="min-h-screen bg-[#F6F6F4] text-[#141414]">
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-[#DCDCD6] bg-white px-4 sm:px-6">
          <button
            type="button"
            onClick={handleReturnToCourse}
            className="flex items-center gap-1.5 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Module {module.number}
          </button>
          <div className="flex items-center gap-2">
            {onReturnToCourseMap && (
              <button
                type="button"
                onClick={handleReturnToCourseMap}
                className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#141414] hover:border-[#141414] whitespace-nowrap"
              >
                Course Map
              </button>
            )}
          </div>
        </header>
        <div className="px-6 py-8">
        <div className="mx-auto max-w-3xl border border-[#DCDCD6] bg-white p-8 space-y-6">
          <div className="flex items-start justify-between border-b border-[#EEEEEB] pb-5">
            <div>
              <div className="text-[11px] font-medium text-[#5C5C58]">
                Module {module.number} · Assessment Report · Attempts {Math.min(maxAttempts, attemptHistory.length)}/{maxAttempts}
              </div>
              <h1 className="mt-1 text-[26px] font-bold text-[#141414]">
                {passed
                  ? 'Assessment Passed'
                  : attemptsExhausted && !finished
                    ? 'Maximum Attempts Reached'
                    : 'Review Recommended'}
              </h1>
              <p className="mt-1 text-[13px] text-[#5C5C58]">
                Pass threshold: {assessment.passScorePercent}% · Max {maxAttempts} attempts · Practical engineering evaluation.
              </p>
            </div>
            <div className="text-right">
              <div className={`font-mono text-[32px] font-bold tabular-nums ${passed ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                {percent}%
              </div>
              <div className="font-mono text-[12px] tabular-nums text-[#5C5C58]">
                {latestScore} / {latestMax} pts
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 border-b border-[#EEEEEB] pb-5 text-[12px]">
            <div>
              <div className="text-[#5C5C58]">Questions Passed</div>
              <div className="mt-0.5 font-mono text-[18px] font-bold tabular-nums">
                {assessment.questions.filter((q) => resultsMap[q.id]?.passed).length} / {assessment.questions.length}
              </div>
            </div>
            <div>
              <div className="text-[#5C5C58]">Hints Used</div>
              <div className="mt-0.5 font-mono text-[18px] font-bold tabular-nums">{totalHints}</div>
            </div>
            <div>
              <div className="text-[#5C5C58]">Total Submissions</div>
              <div className="mt-0.5 font-mono text-[18px] font-bold tabular-nums">{totalAttempts}</div>
            </div>
          </div>

          <div className="divide-y divide-[#EEEEEB]">
            {assessment.questions.map((q) => {
              const res = resultsMap[q.id];
              return (
                <div key={q.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[#141414]">
                      {res?.passed ? (
                        <CheckCircle2 className="h-4 w-4 text-[#1D6E48]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[#B42318]" />
                      )}
                      <span>
                        {q.number} · {q.title}
                      </span>
                      <span className="border border-[#DCDCD6] bg-[#FAFAF8] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[#5C5C58]">
                        {KIND_BADGE_LABEL[q.kind]}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#5C5C58]">
                      {res?.earnedPoints ?? 0} / {q.maxPoints} pts
                    </span>
                  </div>
                  <p className="pl-6 text-[12px] text-[#3F3F3B]">{q.explanation}</p>
                  {!res?.passed && q.recommendation && (
                    <p className="pl-6 text-[11.5px] font-medium text-[#9A5B13]">Recommendation: {q.recommendation}</p>
                  )}
                </div>
              );
            })}
          </div>

          {attemptHistory.length > 0 && (
            <div className="border-t border-[#EEEEEB] pt-4 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">
                Recorded Attempt History
              </div>
              <div className="divide-y divide-[#EEEEEB] border border-[#DCDCD6] bg-[#FAFAF8]">
                {attemptHistory.map((rec, idx) => (
                  <div key={rec.completedAt + idx} className="flex items-center justify-between px-3 py-2 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#141414]">Attempt {idx + 1}</span>
                      <span className="text-[#5C5C58]">{new Date(rec.completedAt).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span>{rec.score}/{rec.maxScore}</span>
                      <span className={`font-semibold ${rec.passed ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
                        {rec.percent}% {rec.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!passed && onReviewLesson && (
            <div className="border border-[#E5D6B2] bg-[#FBF7EB] p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#855B14]">
                <BookOpen className="h-3.5 w-3.5" />
                Recommended Revision Lessons
              </div>
              <div className="flex flex-wrap gap-1.5">
                {module.lessons.map((l) => (
                  <button
                    key={l.lessonId}
                    onClick={() => {
                      persistDraft();
                      onReviewLesson(l.lessonId);
                    }}
                    className="border border-[#DCDCD6] bg-white px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
                  >
                    Lesson {l.number}: {l.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReturnToCourse}
              className="flex items-center gap-1.5 border border-[#DCDCD6] bg-white px-4 py-2 text-[12.5px] font-medium hover:bg-[#EEEEEB]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Module {module.number}
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {!passed && attemptHistory.length < maxAttempts && (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      window.localStorage.removeItem(draftStorageKey);
                    } catch {
                      // Ignore storage errors.
                    }
                    setFinished(false);
                    setQIdx(0);
                    setResultsMap({});
                    setHintsRevealed({});
                    setAttemptsCount({});
                    onReportVisibilityChange?.(false);
                  }}
                  className="border border-[#141414] bg-white px-4 py-2 text-[12.5px] font-medium text-[#141414] hover:bg-[#EEEEEB]"
                >
                  Start Attempt {attemptHistory.length + 1} of {maxAttempts}
                </button>
              )}
              <button
                type="button"
                onClick={onLaunchMiniProject}
                className="flex items-center gap-2 bg-[#141414] px-5 py-2 text-[12.5px] font-medium text-white hover:bg-[#2E2E2E]"
              >
                Proceed to Mini Project
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    );
  }

  const usesWorkbenchCanvas = [
    'build_verify',
    'wire_circuit',
    'troubleshoot_3d',
    'build_circuit',
    'repair_fault',
    'code_debug',
    'code_gpio',
    'code_pwm',
    'measure_voltage',
    'read_adc',
    'calculate_verify',
    'select_component',
    'identify_pin',
  ].includes(question.kind);

  const hasInventory = question.availableInventory.length > 0;
  const passedCount = assessment.questions.filter((q) => resultsMap[q.id]?.passed).length;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F6F6F4] text-[#141414]">
      {/* Top Assessment Header */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#DCDCD6] bg-white px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleExitBack}
            title={`Save progress and return to Module ${module.number}`}
            className="flex items-center gap-1.5 text-[12px] font-medium text-[#5C5C58] hover:text-[#141414] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Back to Module {module.number}</span>
            <span className="sm:hidden">Back</span>
          </button>
          <span className="h-4 w-px bg-[#DCDCD6]" />
          <span className="truncate text-[13px] font-semibold">
            {assessment.title} · {question.number} of {assessment.questions.length}
          </span>
          <span className="hidden md:inline-block border border-[#DCDCD6] bg-[#FAFAF8] px-2 py-0.5 font-mono text-[10px] text-[#5C5C58]">
            Attempt {Math.min(maxAttempts, attemptHistory.length + 1)}/{maxAttempts} · {passedCount}/{assessment.questions.length} passed
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {assessment.questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setQIdx(i)}
              title={`${q.number}: ${q.title} (${KIND_BADGE_LABEL[q.kind]})`}
              className={`h-7 w-7 border font-mono text-[11px] font-medium transition-colors ${
                i === qIdx
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : resultsMap[q.id]?.passed
                    ? 'border-[#1D6E48] bg-[#EFFAF4] text-[#1D6E48]'
                    : 'border-[#DCDCD6] bg-white text-[#5C5C58] hover:border-[#141414]'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </header>

      {/* Main Split Workspace: Large Interactive Viewport | Right Requirements & Controls */}
      <div className="flex flex-1 min-h-0 flex-col overflow-hidden md:flex-row">
        {/* LEFT: Primary Interactive Stage */}
        <div
          className="relative flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden bg-[#F0F0EC]"
          onDragOver={(e) => {
            if (hasInventory) e.preventDefault();
          }}
          onDrop={(e) => {
            if (!hasInventory) return;
            const typeId = e.dataTransfer.getData('text/cp-component') as ComponentTypeId;
            if (typeId && COMPONENT_CATALOG[typeId]) {
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
              const nz = ((e.clientY - rect.top) / rect.height - 0.5) * 4;
              handlePlaceComponent(typeId, [nx, nz]);
            }
          }}
        >
          {question.kind === 'identify_3d' && question.identify3D ? (
            <ComponentInspect3D
              modelId={question.identify3D.modelId}
              selectedPartId={selected3DPartId}
              verifiedState={hasChecked ? (liveEval.passed ? 'ok' : 'error') : null}
              targetPartId={liveEval.passed ? question.identify3D.targetPartId : null}
              onSelectPart={(part) => {
                setSelected3DPartId(part.id);
                setHasChecked(false);
                setFeedback(null);
                soundEngine.click();
              }}
            />
          ) : (question.kind === 'drag_architecture' || question.kind === 'sequence_build') && question.orderingItems ? (
            <OrderingBuilderWidget
              items={question.orderingItems}
              order={orderList}
              direction={question.orderingDirection}
              checkedOrder={question.correctOrder}
              showStatus={hasChecked}
              onChangeOrder={(next) => {
                setOrderList(next);
                setHasChecked(false);
              }}
            />
          ) : question.kind === 'match_components' && question.matchConfig ? (
            <MatchComponentsWidget
              config={question.matchConfig}
              matchMap={matchMap}
              showStatus={hasChecked}
              onChangeMatch={(itemId, fnId) => {
                setMatchMap((prev) => ({ ...prev, [itemId]: fnId }));
                setHasChecked(false);
              }}
            />
          ) : question.kind === 'data_interpret' && question.telemetryChart ? (
            <TelemetryChartWidget config={question.telemetryChart} />
          ) : question.kind === 'circuit_reading' && question.schematicReading ? (
            <SchematicReadingWidget config={question.schematicReading} />
          ) : question.kind === 'param_config' && question.paramControls ? (
            <ParamConfigWidget
              controls={question.paramControls}
              values={paramValues}
              previewMode={question.paramPreviewMode}
              showStatus={hasChecked}
              onChangeValue={(id, v) => {
                setParamValues((prev) => ({ ...prev, [id]: v }));
                setHasChecked(false);
              }}
            />
          ) : question.kind === 'scenario_decision' ? (
            <div className="flex h-full flex-col justify-center overflow-y-auto bg-[#F4F4F1] p-8">
              <div className="mx-auto max-w-2xl border border-[#DCDCD6] bg-white p-7 space-y-4">
                <div className="inline-block border border-[#E5D6B2] bg-[#FBF7EB] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#855B14]">
                  Field Engineering Incident Brief
                </div>
                <h3 className="text-[20px] font-bold text-[#141414]">{question.title}</h3>
                <p className="text-[14px] leading-relaxed text-[#3F3F3B]">{question.prompt}</p>
                <div className="grid grid-cols-3 gap-3 border-t border-[#EEEEEB] pt-4 text-[11px]">
                  <div className="border border-[#E4E4DD] bg-[#FAFAF8] p-2.5">
                    <div className="text-[#5C5C58]">Severity</div>
                    <div className="mt-0.5 font-mono font-bold text-[#B42318]">CRITICAL</div>
                  </div>
                  <div className="border border-[#E4E4DD] bg-[#FAFAF8] p-2.5">
                    <div className="text-[#5C5C58]">Fleet Scope</div>
                    <div className="mt-0.5 font-mono font-bold text-[#141414]">5,000 Nodes</div>
                  </div>
                  <div className="border border-[#E4E4DD] bg-[#FAFAF8] p-2.5">
                    <div className="text-[#5C5C58]">Objective</div>
                    <div className="mt-0.5 font-mono font-bold text-[#141414]">Contain & Fix</div>
                  </div>
                </div>
              </div>
            </div>
          ) : usesWorkbenchCanvas ? (
            <>
              {/* Row 1: Structured Non-Overlapping Engineering Toolbar */}
              <WorkspaceToolbar>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hasInventory && (
                    <button
                      type="button"
                      onClick={() => setInventoryOpen((o) => !o)}
                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        inventoryOpen
                          ? 'border-[#9A7A17] bg-[#C7A42E] text-[#141414]'
                          : 'border-[#E5D6B2] bg-[#F7F2DF] text-[#141414] hover:bg-[#EFE4BD]'
                      }`}
                    >
                      <Boxes className="h-3.5 w-3.5" />
                      <span>Inventory ({question.availableInventory.length})</span>
                    </button>
                  )}

                  <ToolbarGroup label="Assessment tools">
                    <button
                      type="button"
                      onClick={() => {
                        setTool('select');
                        setPendingWireStart(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                        tool === 'select' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'
                      }`}
                    >
                      <MousePointer2 className="h-3.5 w-3.5" />
                      <span>Select</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTool('wire')}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                        tool === 'wire' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'
                      }`}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>Wire</span>
                    </button>
                    {tool === 'wire' && (
                      <>
                        <ToolbarDivider />
                        <div className="flex items-center gap-1 px-1">
                          {domainWirePresets.slice(0, 6).map((preset) => (
                            <button
                              key={preset.value}
                              type="button"
                              onClick={() => setWireColor(preset.value)}
                              title={preset.name}
                              className={`h-3.5 w-3.5 border ${
                                wireColor === preset.value ? 'border-[#141414] ring-1 ring-[#141414]' : 'border-black/20'
                              }`}
                              style={{ backgroundColor: preset.value }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setTool('probe')}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                        tool === 'probe' ? 'bg-[#141414] text-white' : 'text-[#5C5C58] hover:bg-[#EEEEEB]'
                      }`}
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                      <span>Probe</span>
                    </button>
                  </ToolbarGroup>

                  <ToolbarGroup label="Edit history">
                    <button
                      type="button"
                      onClick={() => {
                        const snap = history.undo();
                        if (!snap) return;
                        setComponents(snap.components);
                        setWires(snap.wires);
                      }}
                      disabled={!history.canUndo}
                      title="Undo"
                      aria-label="Undo"
                      className="p-1 text-[#5C5C58] hover:text-[#141414] disabled:opacity-35"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const snap = history.redo();
                        if (!snap) return;
                        setComponents(snap.components);
                        setWires(snap.wires);
                      }}
                      disabled={!history.canRedo}
                      title="Redo"
                      aria-label="Redo"
                      className="p-1 text-[#5C5C58] hover:text-[#141414] disabled:opacity-35"
                    >
                      <Redo2 className="h-3.5 w-3.5" />
                    </button>
                  </ToolbarGroup>
                </div>

                <div className="flex items-center gap-1.5">
                  {running ? (
                    <button
                      type="button"
                      onClick={() => setRunning(false)}
                      className="inline-flex items-center gap-1 bg-[#B42318] px-2.5 py-1 text-[11px] font-medium text-white whitespace-nowrap"
                    >
                      <Square className="h-3 w-3" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRunning(true)}
                      className="inline-flex items-center gap-1 bg-[#141414] px-2.5 py-1 text-[11px] font-medium text-white whitespace-nowrap"
                    >
                      <Play className="h-3 w-3" />
                      <span>Run</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setComponents(question.scenario.components.map((c) => ({ ...c })));
                      setWires(question.scenario.wires.map((w) => ({ ...w })));
                      setRunning(false);
                      setSelectedComponentId(null);
                    }}
                    className="border border-[#DCDCD6] bg-white p-1 text-[#5C5C58] hover:border-[#141414] hover:text-[#141414]"
                    title="Reset scene"
                    aria-label="Reset scene"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </WorkspaceToolbar>

              {/* Row 2: Unobstructed 3D Canvas + Collapsible Inventory + Stacked Toasts */}
              <div className="relative flex-1 min-h-0 overflow-hidden">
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
                guidedPinTargets={guidedPinTargets}
                wireColorPresets={domainWirePresets}
                onSelectComponent={(id) => {
                  setSelectedComponentId(id);
                  setSelectedWireId(null);
                  if (id) soundEngine.click();
                }}
                onMoveComponent={(id, pos) => {
                  setComponents((prev) => prev.map((c) => (c.instanceId === id ? { ...c, position: pos } : c)));
                }}
                onRemoveComponent={(id) => {
                  history.pushHistory({ components, wires });
                  setComponents((prev) => prev.filter((c) => c.instanceId !== id));
                  setWires((prev) => prev.filter((w) => w.fromInstanceId !== id && w.toInstanceId !== id));
                  setSelectedComponentId(null);
                  soundEngine.click();
                }}
                onSelectWire={(id) => {
                  setSelectedWireId(id);
                  setSelectedComponentId(null);
                  soundEngine.click();
                }}
                onChangeWireColor={(wireId, color) => {
                  history.pushHistory({ components, wires });
                  setWires((prev) => prev.map((w) => (w.id === wireId ? { ...w, color } : w)));
                  soundEngine.click();
                }}
                onRemoveWire={(wireId) => {
                  history.pushHistory({ components, wires });
                  setWires((prev) => prev.filter((w) => w.id !== wireId));
                  setSelectedWireId(null);
                  soundEngine.click();
                }}
                onTerminalClick={(instId, termId) => {
                  if (tool === 'probe') {
                    setMultimeterRaw((prev) => {
                      if (!prev.redTarget || (prev.redTarget && prev.blackTarget)) {
                        return { ...prev, redTarget: { instanceId: instId, terminalId: termId }, blackTarget: undefined };
                      }
                      soundEngine.beep();
                      return { ...prev, blackTarget: { instanceId: instId, terminalId: termId } };
                    });
                    return;
                  }
                  if (!pendingWireStart) {
                    setTool('wire');
                    setPendingWireStart({ instanceId: instId, terminalId: termId });
                    soundEngine.click();
                  } else {
                    const check = validateWireConnection(
                      components,
                      wires,
                      pendingWireStart.instanceId,
                      pendingWireStart.terminalId,
                      instId,
                      termId
                    );
                    showWireToast(check.severity, check.message);
                    if (!check.valid) {
                      setPendingWireStart(null);
                      soundEngine.error();
                      return;
                    }
                    history.pushHistory({ components, wires });
                    setWires((prev) => [
                      ...prev,
                      {
                        id: `aw-${Date.now().toString(36).slice(-4)}`,
                        fromInstanceId: pendingWireStart.instanceId,
                        fromTerminalId: pendingWireStart.terminalId,
                        toInstanceId: instId,
                        toTerminalId: termId,
                        color: wireColor,
                        wireType: 'wire_mm',
                      },
                    ]);
                    setPendingWireStart(null);
                    if (check.severity === 'warning') soundEngine.error();
                    else soundEngine.snapWire();
                  }
                }}
                onBackgroundClick={() => {
                  setSelectedWireId(null);
                  setPendingWireStart(null);
                }}
              />

                {/* Collapsible Component Inventory Drawer */}
                <AssessmentInventoryDrawer
                  open={inventoryOpen && hasInventory}
                  inventoryIds={question.availableInventory}
                  placedCounts={placedCounts}
                  onClose={() => setInventoryOpen(false)}
                  onPlaceComponent={(typeId) => handlePlaceComponent(typeId)}
                />

                {/* Wire Validation Diagnostic Toast */}
                {wireToast && (
                  <ViewportBannerStack>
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
                  </ViewportBannerStack>
                )}
              </div>

              {/* Row 3: Live Instrument Readout Strip */}
              <WorkspaceBottomBar className="font-mono text-[11px] tabular-nums">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>
                    V: {sim.sourceVoltage >= 50 ? `${sim.sourceVoltage.toFixed(0)}V AC` : `${sim.sourceVoltage.toFixed(1)}V`}
                  </span>
                  <span>
                    I: {sim.sourceVoltage >= 50 ? `${(sim.totalCurrentMa / 1000).toFixed(3)}A` : `${sim.totalCurrentMa.toFixed(1)}mA`}
                  </span>
                  {sim.sourceVoltage >= 50 && <span>P: {(sim.totalPowerMw / 1000).toFixed(1)}W</span>}
                </div>
                <span className="font-semibold text-[#141414]">DMM: {multimeter.displayText}</span>
              </WorkspaceBottomBar>
            </>
          ) : null}
        </div>

        {/* RIGHT: Instructions, Answers, Validation Status & Progressive Hints */}
        <aside className="cp-scroll flex max-h-[42vh] w-full shrink-0 flex-col overflow-y-auto border-t border-[#DCDCD6] bg-white p-4 space-y-4 md:max-h-none md:w-[340px] md:border-l md:border-t-0 lg:w-[380px] xl:w-[410px]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="border border-[#E5D6B2] bg-[#FBF7EB] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[#855B14]">
                {KIND_BADGE_LABEL[question.kind]}
              </span>
              <span className="font-mono text-[10.5px] font-medium text-[#5C5C58]">{question.maxPoints} pts max</span>
            </div>
            <h2 className="mt-2 text-[16px] font-semibold text-[#141414]">{question.title}</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#3F3F3B]">{question.prompt}</p>
          </div>

          {/* 3D Object Identification Selected Readout */}
          {question.kind === 'identify_3d' && question.identify3D && (
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 text-[12px]">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5C5C58]">
                Selected Physical Part
              </div>
              {selected3DPartId ? (
                <div className="mt-1 font-semibold text-[#141414]">
                  {question.identify3D.availableParts.find((p) => p.id === selected3DPartId)?.label ?? selected3DPartId}
                </div>
              ) : (
                <div className="mt-1 text-[#5C5C58]">
                  Rotate/zoom the 3D model and click directly on the target hardware element.
                </div>
              )}
            </div>
          )}

          {/* Inventory quick-open reminder on build questions */}
          {hasInventory && !inventoryOpen && (
            <button
              type="button"
              onClick={() => setInventoryOpen(true)}
              className="flex w-full items-center justify-center gap-2 border border-[#141414] bg-[#F7F2DF] px-3 py-2 text-[12px] font-semibold text-[#141414] hover:bg-[#EFE4BD]"
            >
              <Boxes className="h-4 w-4" />
              Open Component Inventory ({question.availableInventory.length} items)
            </button>
          )}

          {/* Multiple-choice / scenario / telemetry / schematic / troubleshoot options */}
          {question.selectableOptions && (
            <div className="space-y-2">
              {question.selectableOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    setSelectedOption(opt.id);
                    setHasChecked(false);
                  }}
                  className={`w-full border px-3 py-2.5 text-left transition-colors ${
                    selectedOption === opt.id
                      ? 'border-[#141414] bg-[#F7F2DF]'
                      : 'border-[#DCDCD6] bg-[#FAFAF8] hover:border-[#8E8E88]'
                  }`}
                >
                  <div className="text-[12.5px] font-semibold text-[#141414]">{opt.label}</div>
                  {opt.detail && <div className="mt-0.5 text-[11px] text-[#5C5C58]">{opt.detail}</div>}
                </button>
              ))}
            </div>
          )}

          {/* Secondary reasoning selection for scenario_decision */}
          {question.reasoningOptions && question.reasoningPrompt && (
            <div className="space-y-2 border-t border-[#EEEEEB] pt-3">
              <div className="text-[11.5px] font-semibold text-[#141414]">{question.reasoningPrompt}</div>
              {question.reasoningOptions.map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setSelectedReasoning(r.id);
                    setHasChecked(false);
                  }}
                  className={`w-full border px-3 py-2 text-left text-[12px] transition-colors ${
                    selectedReasoning === r.id
                      ? 'border-[#141414] bg-[#F7F2DF] font-medium'
                      : 'border-[#DCDCD6] bg-[#FAFAF8] hover:border-[#8E8E88]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}

          {/* Numeric target input */}
          {question.numericTarget && (
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#141414]">{question.numericTarget.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  value={numericAnswer}
                  onChange={(e) => setNumericAnswer(e.target.value)}
                  placeholder={`Enter value (${question.numericTarget.unit})`}
                  className="flex-1 border border-[#DCDCD6] bg-[#FAFAF8] px-3 py-2 font-mono text-[13px] focus:border-[#141414] focus:outline-none"
                />
                <span className="font-mono text-[12px] text-[#5C5C58]">{question.numericTarget.unit}</span>
              </div>
            </div>
          )}

          {/* Broken jumper quick-repair panel */}
          {(question.kind === 'repair_fault' || question.kind === 'troubleshoot_3d') && wires.some((w) => w.broken) && (
            <div className="border border-[#F3C6C3] bg-[#FEF3F2] p-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#B42318]">Open Wire Break Detected</div>
              {wires
                .filter((w) => w.broken)
                .map((w) => (
                  <button
                    key={w.id}
                    onClick={() => {
                      setWires((prev) => prev.map((x) => (x.id === w.id ? { ...x, broken: false } : x)));
                      setRunning(true);
                      soundEngine.success();
                    }}
                    className="flex w-full items-center justify-center gap-1.5 bg-[#B42318] px-3 py-1.5 text-[11.5px] font-medium text-white"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    Repair Jumper ({w.fromTerminalId} → {w.toTerminalId})
                  </button>
                ))}
            </div>
          )}

          {/* Embedded Multi-Language Safe Code Workspace */}
          {question.requiresCode && (
            <div className="h-[300px] border border-[#DCDCD6]">
              <CodeWorkspace
                code={code}
                onChangeCode={setCode}
                defaultCode={question.defaultCode ?? ''}
                mcuState={mcuState}
                language={codeLanguage}
                onChangeLanguage={setCodeLanguage}
                onRunCode={handleRunCode}
                onStopCode={() => {
                  setRunning(false);
                  setMcuState((prev) => ({
                    ...prev,
                    running: false,
                    serialLog: [
                      ...(prev.serialLog || []),
                      '[STOP] Firmware execution halted by user.',
                    ],
                  }));
                }}
                onResetCode={() => {
                  setMcuState(createInitialMcuState(question.scenario.mcuType ?? 'esp32_devkit'));
                  setCodeRan(false);
                }}
                compact
              />
            </div>
          )}

          {/* Unified Live Requirements Validation Checklist (✓ / ○ / ✕) */}
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-2">
            <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wide text-[#5C5C58]">
              <span>Validation Requirements</span>
              <span className="font-mono">
                {liveEval.checks.filter((c) => c.status === 'ok').length}/{liveEval.checks.length}
              </span>
            </div>
            <div className="space-y-1.5">
              {liveEval.checks.map((ch) => (
                <div key={ch.id} className="flex items-start gap-2 text-[11.5px]">
                  {ch.status === 'ok' ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6E48]" />
                  ) : ch.status === 'error' ? (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B42318]" />
                  ) : (
                    <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8E8E88]" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={
                        ch.status === 'ok'
                          ? 'font-medium text-[#1D6E48]'
                          : ch.status === 'error'
                            ? 'font-medium text-[#B42318]'
                            : 'text-[#3F3F3B]'
                      }
                    >
                      {ch.label}
                    </div>
                    {ch.detail && <div className="text-[10.5px] text-[#5C5C58]">{ch.detail}</div>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {feedback && (
            <div
              className={`border p-3 text-[12px] leading-relaxed ${
                feedback.ok
                  ? 'border-[#B6E2CA] bg-[#EFFAF4] text-[#1D6E48]'
                  : 'border-[#F3C6C3] bg-[#FEF3F2] text-[#B42318]'
              }`}
            >
              {feedback.msg}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={evaluateCurrentQuestion}
              className="flex-1 bg-[#141414] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#2E2E2E]"
            >
              Check Answer
            </button>
            {qIdx < assessment.questions.length - 1 ? (
              <button
                onClick={() => setQIdx((i) => i + 1)}
                className="border border-[#DCDCD6] bg-white px-3.5 py-2 text-[12px] font-medium hover:bg-[#EEEEEB]"
              >
                Next
              </button>
            ) : (
              <button
                onClick={handleFinishAssessment}
                className="border border-[#141414] bg-[#F7F2DF] px-3.5 py-2 text-[12px] font-semibold text-[#141414] hover:bg-[#EFE4BD]"
              >
                Finish Report
              </button>
            )}
          </div>

          <HintConsole
            hints={question.hints}
            revealedCount={revealedCount}
            onRequestNextHint={() => setHintsRevealed((prev) => ({ ...prev, [question.id]: revealedCount + 1 }))}
          />
        </aside>
      </div>
    </div>
  );
}
