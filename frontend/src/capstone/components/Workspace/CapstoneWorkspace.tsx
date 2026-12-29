import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  Axis3D,
  Box,
  Camera,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Code2,
  Crosshair,
  FileText,
  FolderGit2,
  Gauge,
  Grid3X3,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  SlidersHorizontal,
  Terminal,
  Wrench,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import {
  AgricultureConfig,
  AgricultureTelemetrySnapshot,
  CapstoneId,
  CapstoneProjectState,
  CodeLanguage,
  ComponentItem,
  ConsoleLogEntry,
  DiagnosticsState,
  FactoryConfig,
  FactoryTelemetrySnapshot,
  RFInterferenceLevel,
  SceneMeasurement,
  SelectedTransformInfo,
  SimStatus,
  StudentProfile,
  SubmissionRevision,
  WarehouseConfig,
  WarehouseTelemetrySnapshot,
  WorkspaceTab,
} from '../../types/studio';
import { expandTo22SectionReport } from '../../data/reportTemplate';
import { applyCodeToSimulation } from '../../services/codeRunnerService';
import { exportCapstonePdfReport } from '../../services/pdfReportService';
import {
  createInitialDiagnostics,
  stepDiagnosticsState,
} from '../../services/diagnosticsService';
import { formatTime, uid } from '../../utils/cn';
import { CameraPreset, SimHandle, WarehouseSim } from '../ThreeCanvas/WarehouseSim';
import { AgricultureSim } from '../ThreeCanvas/AgricultureSim';
import { SmartFactorySim } from '../ThreeCanvas/SmartFactorySim';
import { OverviewTab } from './OverviewTab';
import { AssemblyStudioTab } from './AssemblyStudioTab';
import { CodeStudioTab } from './CodeStudioTab';
import { TelemetryTab } from './TelemetryTab';
import { DiagnosticsTab } from './DiagnosticsTab';
import { TestingTab } from './TestingTab';
import { DocumentationTab } from './DocumentationTab';
import { EvidenceTab } from './EvidenceTab';
import { SubmissionTab } from './SubmissionTab';
import { ContextualHelpDrawer } from './ContextualHelpDrawer';

interface CapstoneWorkspaceProps {
  project: CapstoneProjectState;
  student: StudentProfile;
  saveStatus: 'Saved' | 'Saving...';
  onBackDashboard: () => void;
  onOpenProfile: () => void;
  onOpenCertificate: () => void;
  onOpenReviewer?: () => void;
  onSwitchCapstone: (id: CapstoneId) => void;
  onUpdateProject: (updater: (prev: CapstoneProjectState) => CapstoneProjectState) => void;
  onLogActivity: (action: string, detail: string) => void;
  onRecordRun: (outcome: 'Completed' | 'Fault Detected' | 'Stopped', durationSec: number, summary: string) => void;
  onNotify: (title: string, description?: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

const RAIL_ITEMS: Array<{ id: WorkspaceTab; label: string; short: string; icon: typeof Box }> = [
  { id: 'overview', label: 'Challenge & Lifecycle', short: 'Brief', icon: LayoutDashboard },
  { id: 'simulation', label: '3D Simulation Viewport', short: '3D Sim', icon: Box },
  { id: 'assembly', label: 'Design & Assembly Studio', short: 'Build', icon: Layers },
  { id: 'code', label: 'Code Studio (Monaco)', short: 'Code', icon: Code2 },
  { id: 'telemetry', label: 'Live Telemetry', short: 'Data', icon: Activity },
  { id: 'diagnostics', label: 'Hardware Diagnostics', short: 'Diag', icon: Gauge },
  { id: 'testing', label: 'Validation Suite', short: 'Test', icon: CheckSquare },
  { id: 'documentation', label: 'Engineering Report', short: 'Docs', icon: FileText },
  { id: 'evidence', label: 'Evidence Locker', short: 'Media', icon: ImageIcon },
  { id: 'submission', label: 'Submission & Review', short: 'Submit', icon: FolderGit2 },
];

export function CapstoneWorkspace({
  project,
  student,
  saveStatus,
  onBackDashboard,
  onOpenProfile,
  onOpenCertificate,
  onOpenReviewer,
  onSwitchCapstone,
  onUpdateProject,
  onLogActivity,
  onRecordRun,
  onNotify,
}: CapstoneWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulation');
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [consoleTab, setConsoleTab] = useState<'logs' | 'serial' | 'live'>('logs');
  const [logFilter, setLogFilter] = useState<'ALL' | ConsoleLogEntry['level']>('ALL');
  const [helpOpen, setHelpOpen] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);

  // Resizable panel dimensions
  const [leftWidth, setLeftWidth] = useState(236);
  const [rightWidth, setRightWidth] = useState(312);
  const [bottomHeight, setBottomHeight] = useState(84);
  const [distractionFree, setDistractionFree] = useState(false);

  // 3D CAD tool states
  const [gridOn, setGridOn] = useState(true);
  const [axesOn, setAxesOn] = useState(false);
  const [wireframeOn, setWireframeOn] = useState(false);
  const [measureOn, setMeasureOn] = useState(false);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [measurement, setMeasurement] = useState<SceneMeasurement | null>(null);
  const [transformInfo, setTransformInfo] = useState<SelectedTransformInfo | null>(null);

  const [simStatus, setSimStatus] = useState<SimStatus>('idle');
  const [selectedSceneObj, setSelectedSceneObj] = useState<string | null>(null);
  const [serialOutput, setSerialOutput] = useState<string[]>([]);
  const [logs, setLogs] = useState<ConsoleLogEntry[]>([
    {
      id: uid('log'),
      timestamp: Date.now(),
      level: 'INFO',
      source: project.id,
      message: `Initialized ${project.title} workstation. Press Run or Space to start 3D simulation.`,
    },
  ]);

  const [warehouseSnap, setWarehouseSnap] = useState<WarehouseTelemetrySnapshot | null>(null);
  const [agricultureSnap, setAgricultureSnap] = useState<AgricultureTelemetrySnapshot | null>(null);
  const [factorySnap, setFactorySnap] = useState<FactoryTelemetrySnapshot | null>(null);
  const [diagnostics, setDiagnostics] = useState<DiagnosticsState>(() =>
    createInitialDiagnostics(project)
  );

  const simRef = useRef<SimHandle | null>(null);
  const runStartRef = useRef<number | null>(null);
  const lastTelemetryPushRef = useRef<number>(0);

  const projectRef = useRef(project);
  projectRef.current = project;
  const simStatusRef = useRef(simStatus);
  simStatusRef.current = simStatus;
  const warehouseSnapRef = useRef(warehouseSnap);
  warehouseSnapRef.current = warehouseSnap;
  const agricultureSnapRef = useRef(agricultureSnap);
  agricultureSnapRef.current = agricultureSnap;
  const factorySnapRef = useRef(factorySnap);
  factorySnapRef.current = factorySnap;

  const appendLog = useCallback(
    (level: ConsoleLogEntry['level'], message: string) => {
      setLogs((prev) => [
        ...prev.slice(-120),
        { id: uid('log'), timestamp: Date.now(), level, source: project.id, message },
      ]);
    },
    [project.id]
  );

  // Drag-resize helpers
  const startResizeLeft = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const initial = leftWidth;
    const onMove = (mv: MouseEvent) => {
      setLeftWidth(Math.max(180, Math.min(360, initial + (mv.clientX - startX))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResizeRight = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const initial = rightWidth;
    const onMove = (mv: MouseEvent) => {
      setRightWidth(Math.max(250, Math.min(440, initial - (mv.clientX - startX))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startResizeBottom = (e: React.MouseEvent) => {
    e.preventDefault();
    const startY = e.clientY;
    const initial = bottomHeight;
    const onMove = (mv: MouseEvent) => {
      setBottomHeight(Math.max(56, Math.min(320, initial - (mv.clientY - startY))));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  useEffect(() => {
    setSimStatus('idle');
    setSelectedSceneObj(null);
    setTransformInfo(null);
    setMeasurement(null);
    setMeasureOn(false);
    setExplodeFactor(0);
    setSerialOutput([]);
    setGridOn(true);
    setAxesOn(false);
    setWireframeOn(false);
    setDiagnostics(createInitialDiagnostics(projectRef.current));
    setLogs([
      {
        id: uid('log'),
        timestamp: Date.now(),
        level: 'INFO',
        source: project.id,
        message: `Loaded ${project.title} scene and subsystem configuration.`,
      },
    ]);
  }, [project.id, project.title]);

  useEffect(() => {
    const intervalMs = simStatus === 'running' ? 1050 : 2500;
    const timer = window.setInterval(() => {
      setDiagnostics((prev) =>
        stepDiagnosticsState(
          prev,
          projectRef.current,
          simStatusRef.current,
          warehouseSnapRef.current,
          agricultureSnapRef.current,
          factorySnapRef.current
        )
      );
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [simStatus, project.id]);

  const markMilestone = useCallback(
    (stage: CapstoneProjectState['milestones'][number]['stage']) => {
      onUpdateProject((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.stage === stage ? { ...m, completed: true } : m
        ),
        status: prev.status === 'Not Started' ? 'In Progress' : prev.status,
        lastUpdated: Date.now(),
      }));
    },
    [onUpdateProject]
  );

  const handleToggleRun = useCallback(() => {
    if (simStatus === 'running') {
      setSimStatus('paused');
      appendLog('INFO', 'Simulation paused.');
      if (runStartRef.current) {
        const dur = Math.max(1, Math.round((Date.now() - runStartRef.current) / 1000));
        onRecordRun('Stopped', dur, `${project.shortTitle} simulation paused after ${dur}s.`);
        runStartRef.current = null;
      }
    } else {
      setSimStatus('running');
      runStartRef.current = Date.now();
      appendLog('SIM', 'Simulation started.');
      markMilestone('SIMULATE');
      if (activeTab !== 'simulation' && activeTab !== 'design') {
        setActiveTab('simulation');
      }
    }
  }, [activeTab, appendLog, markMilestone, onRecordRun, project.shortTitle, simStatus]);

  const handleResetSim = useCallback(() => {
    setSimStatus('idle');
    runStartRef.current = null;
    simRef.current?.reset();
    simRef.current?.setExplodedView?.(0);
    setExplodeFactor(0);
    if (project.id === 'factory') {
      onUpdateProject((prev) => ({
        ...prev,
        factoryConfig: { ...prev.factoryConfig, correctiveActionApplied: false },
      }));
    }
    onNotify('Simulation Reset', 'Scene actors and timers returned to initial state.', 'info');
  }, [onNotify, onUpdateProject, project.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleToggleRun();
      } else if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleResetSim();
      } else if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setHudHidden((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleResetSim, handleToggleRun]);

  const handleWarehouseTelemetry = useCallback(
    (snap: WarehouseTelemetrySnapshot) => {
      setWarehouseSnap(snap);
      const now = Date.now();
      if (simStatus === 'running' && now - lastTelemetryPushRef.current > 950) {
        lastTelemetryPushRef.current = now;
        onUpdateProject((prev) => ({
          ...prev,
          telemetryHistory: [
            ...prev.telemetryHistory.slice(-60),
            {
              time: formatTime(now).slice(0, 8),
              t: now,
              speed: snap.speed,
              frontDist: snap.frontDistance,
              leftDist: snap.leftDistance,
              rightDist: snap.rightDistance,
            },
          ],
        }));
      }
    },
    [onUpdateProject, simStatus]
  );

  const handleAgricultureTelemetry = useCallback(
    (snap: AgricultureTelemetrySnapshot) => {
      setAgricultureSnap(snap);
      const now = Date.now();
      if (simStatus === 'running' && now - lastTelemetryPushRef.current > 1000) {
        lastTelemetryPushRef.current = now;
        onUpdateProject((prev) => ({
          ...prev,
          telemetryHistory: [
            ...prev.telemetryHistory.slice(-60),
            {
              time: formatTime(now).slice(0, 8),
              t: now,
              zoneA: snap.zones[0]?.moisture ?? 0,
              zoneB: snap.zones[1]?.moisture ?? 0,
              zoneC: snap.zones[2]?.moisture ?? 0,
              zoneD: snap.zones[3]?.moisture ?? 0,
            },
          ],
        }));
      }
    },
    [onUpdateProject, simStatus]
  );

  const handleFactoryTelemetry = useCallback(
    (snap: FactoryTelemetrySnapshot) => {
      setFactorySnap(snap);
      const now = Date.now();
      if (simStatus === 'running' && now - lastTelemetryPushRef.current > 1000) {
        lastTelemetryPushRef.current = now;
        onUpdateProject((prev) => ({
          ...prev,
          telemetryHistory: [
            ...prev.telemetryHistory.slice(-60),
            {
              time: formatTime(now).slice(0, 8),
              t: now,
              score: snap.lastInspectionScore,
              twinSync: snap.twinSyncPct,
              health: snap.healthPct,
            },
          ],
        }));
      }
    },
    [onUpdateProject, simStatus]
  );

  const handleMissionComplete = useCallback(() => {
    setSimStatus('completed');
    const dur = runStartRef.current
      ? Math.max(1, Math.round((Date.now() - runStartRef.current) / 1000))
      : 12;
    runStartRef.current = null;
    if (project.warehouseConfig.dynamicObstacleActive && project.warehouseConfig.obstacleAvoidance) {
      markMilestone('DEBUG');
    }
    onRecordRun('Completed', dur, `Delivered package to ${project.warehouseConfig.targetBay} in ${dur}s.`);
    onNotify('Delivery Mission Complete', `AMR arrived at ${project.warehouseConfig.targetBay}.`, 'success');
  }, [markMilestone, onNotify, onRecordRun, project.warehouseConfig]);

  const patchWarehouse = (patch: Partial<WarehouseConfig>) => {
    onUpdateProject((prev) => ({
      ...prev,
      status: prev.status === 'Not Started' ? 'In Progress' : prev.status,
      lastUpdated: Date.now(),
      warehouseConfig: { ...prev.warehouseConfig, ...patch },
    }));
    markMilestone('CONFIGURE');
  };

  const patchAgriculture = (patch: Partial<AgricultureConfig>) => {
    onUpdateProject((prev) => ({
      ...prev,
      status: prev.status === 'Not Started' ? 'In Progress' : prev.status,
      lastUpdated: Date.now(),
      agricultureConfig: { ...prev.agricultureConfig, ...patch },
    }));
    markMilestone('CONFIGURE');
    if (patch.scenario === 'overwatered') markMilestone('DEBUG');
  };

  const patchFactory = (patch: Partial<FactoryConfig>) => {
    onUpdateProject((prev) => ({
      ...prev,
      status: prev.status === 'Not Started' ? 'In Progress' : prev.status,
      lastUpdated: Date.now(),
      factoryConfig: { ...prev.factoryConfig, ...patch },
    }));
    markMilestone('CONFIGURE');
    if (patch.correctiveActionApplied) markMilestone('DEBUG');
  };

  const handleUpdateComponent = (compId: string, patch: Partial<ComponentItem>) => {
    onUpdateProject((prev) => ({
      ...prev,
      lastUpdated: Date.now(),
      components: prev.components.map((c) => (c.id === compId ? { ...c, ...patch } : c)),
    }));
    markMilestone('CONFIGURE');
    appendLog('INFO', `Updated module configuration: ${compId}`);
  };

  const handleRunCode = () => {
    const code = project.codeByLanguage[project.activeLanguage];
    const result = applyCodeToSimulation(project.id, code);
    setSerialOutput(result.logs);
    setConsoleOpen(true);
    setConsoleTab('serial');
    result.logs.forEach((l) => {
      if (l.startsWith('ERROR')) appendLog('ERROR', l);
      else if (l.startsWith('WARN')) appendLog('WARN', l);
      else appendLog('SERIAL', l);
    });

    if (result.success) {
      if (result.warehousePatch) patchWarehouse(result.warehousePatch);
      if (result.agriculturePatch) patchAgriculture(result.agriculturePatch);
      if (result.factoryPatch) patchFactory(result.factoryPatch);
      markMilestone('CODE');
      onLogActivity('Applied Code Controller', `Synchronized ${project.activeLanguage} parameters to simulation.`);
      onNotify('Controller Applied', result.changes.length ? result.changes.join(' · ') : 'No parameters changed.', 'success');
    } else {
      onNotify('Code Runtime Error', 'Check Serial Monitor for details.', 'error');
    }
  };

  const handleRunValidation = () => {
    const ts = Date.now();
    let updatedTests = project.tests;

    if (project.id === 'warehouse') {
      const snap = warehouseSnap;
      const reached = Boolean(snap && (snap.missionState === 'Delivered' || snap.progressPct >= 95));
      const noCol = Boolean(snap && snap.collisions === 0 && project.warehouseConfig.obstacleAvoidance);
      const integrity =
        project.warehouseConfig.sensorRange >= 3.0 &&
        project.warehouseConfig.maxSpeed <= 4.0 &&
        project.components.filter((c) => c.enabled).length >= 4;

      updatedTests = [
        {
          ...project.tests[0],
          status: reached ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: snap ? `${snap.missionState} (${snap.progressPct}%)` : 'No run recorded',
          details: reached
            ? 'Robot reached the target delivery bay.'
            : 'Run the 3D warehouse simulation until the robot reaches the target bay.',
        },
        {
          ...project.tests[1],
          status: noCol ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: snap ? `${snap.collisions} collisions` : 'Not run',
          details: noCol
            ? 'Obstacle avoidance enabled with zero collisions recorded.'
            : 'Ensure obstacle avoidance is enabled and complete a collision-free run.',
        },
        {
          ...project.tests[2],
          status: integrity ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: `LiDAR ${project.warehouseConfig.sensorRange.toFixed(1)}m · ${project.warehouseConfig.maxSpeed.toFixed(1)} m/s`,
          details: integrity
            ? 'All required drive and sensor modules are active within safe envelopes.'
            : 'Ensure LiDAR range >= 3.0m and at least 4 hardware modules are enabled.',
        },
      ];
    } else if (project.id === 'agriculture') {
      const snap = agricultureSnap;
      const anyDryActivated = Boolean(
        snap && (snap.pumpActive || snap.traceableEventCount > 0 || snap.zones.some((z) => z.valveOpen))
      );
      const gap = project.agricultureConfig.moistureThresholdHigh - project.agricultureConfig.moistureThresholdLow;
      const hysteresisOk = gap >= 12;
      const traceOk = Boolean(snap && snap.traceableEventCount >= 1);

      updatedTests = [
        {
          ...project.tests[0],
          status: anyDryActivated ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: snap ? `Pump ${snap.pumpActive ? 'ON' : 'OFF'} · ${snap.totalFlowLpm} L/min` : 'Not run',
          details: anyDryActivated
            ? 'Dry soil threshold correctly actuated irrigation valve and pump.'
            : 'Switch to Drought scenario and run the simulation to trigger irrigation.',
        },
        {
          ...project.tests[1],
          status: hysteresisOk ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: `Band = ${gap}%`,
          details: hysteresisOk
            ? 'Hysteresis band prevents rapid pump cycling.'
            : 'Set high moisture threshold at least 12% above low threshold.',
        },
        {
          ...project.tests[2],
          status: traceOk ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: `${snap?.traceableEventCount ?? 0} trace events`,
          details: traceOk
            ? 'Sensor-to-actuator rule events captured.'
            : 'Run the simulation long enough for at least one valve transition event.',
        },
      ];
    } else {
      const snap = factorySnap;
      const cycleOk = Boolean(snap && snap.producedCount >= 3);
      const faultOk = Boolean(snap && (snap.activeFault || snap.rejectedCount >= 1 || project.factoryConfig.faultScenario !== 'none'));
      const recoveryOk = Boolean(
        project.factoryConfig.correctiveActionApplied && (!snap || snap.twinSyncPct >= 95)
      );

      updatedTests = [
        {
          ...project.tests[0],
          status: cycleOk ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: `${snap?.producedCount ?? 0} units`,
          details: cycleOk
            ? 'Conveyor and robotic arm completed repeatable inspection cycles.'
            : 'Run the Smart Factory simulation until at least 3 units pass the QC gantry.',
        },
        {
          ...project.tests[1],
          status: faultOk ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: snap?.activeFault || `${snap?.rejectedCount ?? 0} rejects`,
          details: faultOk
            ? 'Fault injection or QC rejection event was detected cleanly.'
            : 'Inject a fault scenario (e.g., Conveyor Jam or Defect Spike) and run.',
        },
        {
          ...project.tests[2],
          status: recoveryOk ? 'PASS' : 'FAIL',
          lastRunAt: ts,
          measuredValue: recoveryOk ? `Twin ${snap?.twinSyncPct.toFixed(1)}%` : 'Recovery pending',
          details: recoveryOk
            ? 'Corrective action validated and digital twin synchronized.'
            : 'After injecting a fault, click "Apply Corrective Action" to verify recovery.',
        },
      ];
    }

    const allPass = updatedTests.every((t) => t.status === 'PASS');
    onUpdateProject((prev) => ({
      ...prev,
      tests: updatedTests,
      status: allPass && prev.status !== 'Submitted' && prev.status !== 'Approved' ? 'Validated' : prev.status,
      milestones: allPass
        ? prev.milestones.map((m) => (m.stage === 'TEST' ? { ...m, completed: true } : m))
        : prev.milestones,
      lastUpdated: ts,
    }));
    appendLog('TEST', `Validation suite executed: ${updatedTests.filter((t) => t.status === 'PASS').length}/${updatedTests.length} PASS.`);
    onLogActivity('Ran Validation Suite', `${updatedTests.filter((t) => t.status === 'PASS').length}/${updatedTests.length} checks passed.`);
    onNotify(
      allPass ? 'Validation Passed' : 'Validation Incomplete',
      `${updatedTests.filter((t) => t.status === 'PASS').length} of ${updatedTests.length} checks passed.`,
      allPass ? 'success' : 'warning'
    );
  };

  const handleCaptureScreenshot = () => {
    const dataUrl = simRef.current?.captureScreenshot();
    if (!dataUrl) {
      onNotify('Capture Unavailable', 'Switch to the 3D Simulation tab to capture a screenshot.', 'warning');
      return;
    }
    onUpdateProject((prev) => ({
      ...prev,
      evidence: [
        {
          id: uid('ev'),
          title: `${prev.shortTitle} 3D Snapshot`,
          description: `Captured while simulation status was "${simStatus}".`,
          type: 'screenshot',
          milestoneId: 'SIMULATE',
          createdAt: Date.now(),
          dataUrl,
        },
        ...prev.evidence,
      ],
      lastUpdated: Date.now(),
    }));
    appendLog('INFO', 'Captured 3D viewport screenshot to Evidence locker.');
    onNotify('Screenshot Captured', 'Saved under Evidence and included in PDF/ZIP exports.', 'success');
  };

  const handleCaptureTelemetryEvidence = () => {
    const payload =
      project.id === 'warehouse'
        ? JSON.stringify(warehouseSnap || { note: 'Standby' }, null, 2)
        : project.id === 'agriculture'
        ? JSON.stringify(agricultureSnap || { note: 'Standby' }, null, 2)
        : JSON.stringify(factorySnap || { note: 'Standby' }, null, 2);
    onUpdateProject((prev) => ({
      ...prev,
      evidence: [
        {
          id: uid('ev'),
          title: `${prev.shortTitle} Telemetry Snapshot`,
          description: `Live sensor/state snapshot (${prev.telemetryHistory.length} recorded series points).`,
          type: 'telemetry',
          milestoneId: 'TEST',
          createdAt: Date.now(),
          payloadSummary: payload,
        },
        ...prev.evidence,
      ],
    }));
    onNotify('Telemetry Snapshot Saved', 'Added to Evidence locker.', 'success');
  };

  const handleCaptureLogsEvidence = () => {
    const text = logs
      .slice(-16)
      .map((l) => `[${formatTime(l.timestamp)}] ${l.level}: ${l.message}`)
      .join('\n');
    onUpdateProject((prev) => ({
      ...prev,
      evidence: [
        {
          id: uid('ev'),
          title: 'Console Execution Trace',
          description: `Last ${Math.min(16, logs.length)} simulation/validation events.`,
          type: 'console-log',
          milestoneId: 'DEBUG',
          createdAt: Date.now(),
          payloadSummary: text,
        },
        ...prev.evidence,
      ],
    }));
    onNotify('Console Log Saved', 'Added to Evidence locker.', 'success');
  };

  const handleExportPdfReport = useCallback(async () => {
    try {
      const fileName = await exportCapstonePdfReport(project, student);
      onNotify('PDF Report Exported', `Downloaded ${fileName}.`, 'success');
    } catch {
      onNotify('Export Error', 'Unable to generate PDF report in this browser session.', 'error');
    }
  }, [onNotify, project, student]);

  const filteredLogs = useMemo(
    () => (logFilter === 'ALL' ? logs : logs.filter((l) => l.level === logFilter)),
    [logs, logFilter]
  );

  const selectedComp = useMemo(
    () =>
      selectedSceneObj
        ? project.components.find((c) => c.sceneObjectName === selectedSceneObj) ?? null
        : null,
    [project.components, selectedSceneObj]
  );

  const show3DViewport = activeTab === 'simulation' || activeTab === 'design';
  const doneMilestones = project.milestones.filter((m) => m.completed).length;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#FAF9F6] text-[#141413] overflow-hidden">
      {/* LIGHT LUMINOUS WORKSTATION TOP BAR */}
      <header className="h-12 px-3 bg-white text-[#141413] border-b border-[#E5E3DC] flex items-center justify-between gap-3 shrink-0 z-30">
        {/* Left: Navigation & Project Selector */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Return to Project Hub"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hub</span>
          </button>
          <span className="h-4 w-px bg-[#E5E3DC]" />
          <BrandLogo compact />
          <select
            aria-label="Switch capstone project"
            value={project.id}
            onChange={(e) => onSwitchCapstone(e.target.value as CapstoneId)}
            className="h-7 px-2 bg-[#FAF9F6] border border-[#E5E3DC] rounded-md text-xs font-semibold text-[#141413] cursor-pointer focus:border-[#F2B705] max-w-[220px] truncate"
          >
            <option value="warehouse">01 — Warehouse AMR</option>
            <option value="agriculture">02 — IoT Agriculture</option>
            <option value="factory">03 — Smart Factory</option>
          </select>
          <span className="hidden xl:inline text-[11px] font-mono text-[#76766E] tabular-nums whitespace-nowrap">
            {project.status} · {doneMilestones}/{project.milestones.length} stages
          </span>
        </div>

        {/* Center: Simulation Transport */}
        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleToggleRun}
            className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              simStatus === 'running'
                ? 'bg-[#FFF8E1] text-[#141413] border border-[#F2B705]'
                : 'bg-[#F2B705] text-[#141413] hover:bg-[#E0A800]'
            }`}
          >
            {simStatus === 'running' ? (
              <>
                <Pause className="w-3 h-3" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                {simStatus === 'paused' ? 'Resume' : 'Run Sim'}
              </>
            )}
          </motion.button>
          <button
            type="button"
            onClick={handleResetSim}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-[#E5E3DC] bg-white text-xs text-[#52524C] hover:text-[#141413] hover:bg-[#F4F3EF] transition-colors cursor-pointer"
            title="Reset simulation (R)"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden md:inline">Reset</span>
          </button>
          <span className="hidden lg:inline-block w-px h-4 bg-[#E5E3DC] mx-1" />
          {/* Layout Mode Quick Switcher */}
          <div className="hidden lg:flex items-center bg-[#F4F3EF] border border-[#E5E3DC] rounded-full p-0.5 text-[11px]">
            {[
              { id: 'sim', label: '3D', tab: 'simulation' as WorkspaceTab },
              { id: 'build', label: 'Build', tab: 'assembly' as WorkspaceTab },
              { id: 'code', label: 'Code', tab: 'code' as WorkspaceTab },
            ].map((mode) => {
              const active = activeTab === mode.tab;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(mode.tab);
                    setDistractionFree(false);
                  }}
                  className={`relative px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                    active ? 'text-[#141413] font-semibold' : 'text-[#52524C] hover:text-[#141413]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="workspaceModeChip"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white rounded-full shadow-sm border border-[#E5E3DC]"
                    />
                  )}
                  <span className="relative z-10">{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Utilities & Profile */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-[#76766E] mr-1">
            <Save className="w-3 h-3" />
            {saveStatus}
          </span>
          {onOpenReviewer && (
            <button
              type="button"
              onClick={onOpenReviewer}
              className="hidden sm:inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-[#E5E3DC] bg-white text-[11px] font-medium text-[#141413] hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap transition-colors"
              title="Demo Reviewer Queue"
            >
              <ClipboardCheck className="w-3 h-3 text-[#9A7200]" />
              Review
            </button>
          )}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-[#E5E3DC] bg-white text-[11px] font-medium text-[#141413] hover:bg-[#F4F3EF] cursor-pointer whitespace-nowrap transition-colors"
            title="Contextual Engineering Assistant"
          >
            <HelpCircle className="w-3 h-3 text-[#9A7200]" />
            <span className="hidden sm:inline">Assistant</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDistractionFree(false);
              setRightOpen((v) => !v);
            }}
            className={`h-7 w-7 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
              rightOpen && !distractionFree
                ? 'border-[#F2B705] bg-[#FFF8E1] text-[#141413]'
                : 'border-[#E5E3DC] bg-white text-[#52524C] hover:text-[#141413]'
            }`}
            title="Toggle Inspector Panel"
            aria-label="Toggle Inspector Panel"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="h-7 w-7 rounded-full bg-[#F2B705] text-[#141413] font-display text-[11px] font-bold flex items-center justify-center cursor-pointer ml-0.5 hover:bg-[#E0A800] transition-colors"
            title={student.name}
          >
            {student.initials}
          </button>
        </div>
      </header>

      {/* MAIN WORKSTATION BODY */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LIGHT LEFT ACTIVITY ICON RAIL */}
        {!distractionFree && (
          <nav
            aria-label="Workstation Modules"
            className="w-12 bg-[#FAF9F6] border-r border-[#E5E3DC] flex flex-col items-center py-2 gap-1 shrink-0 overflow-y-auto"
          >
            {RAIL_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (activeTab === item.id) {
                      setLeftDrawerOpen((v) => !v);
                    } else {
                      setActiveTab(item.id);
                    }
                  }}
                  title={item.label}
                  className={`relative w-9 h-9 rounded-lg flex flex-col items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    active
                      ? 'text-[#141413]'
                      : 'text-[#76766E] hover:text-[#141413] hover:bg-[#ECEBE5]/60'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="railActiveBg"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#FFF8E1] border border-[#F2B705]/70"
                    />
                  )}
                  <Icon className={`w-4 h-4 relative z-10 ${active ? 'text-[#9A7200]' : ''}`} />
                </button>
              );
            })}
          </nav>
        )}

        {/* RESIZABLE LEFT OUTLINER & HIERARCHY DRAWER */}
        {!distractionFree && leftDrawerOpen && (
          <>
            <aside
              style={{ width: leftWidth }}
              className="hidden md:flex bg-white border-r border-[#DCDCD7] flex-col shrink-0 overflow-hidden"
            >
              <div className="h-9 px-3 border-b border-[#DCDCD7] bg-[#FAFAF8] flex items-center justify-between text-[11px] font-semibold text-[#111111] shrink-0">
                <span>Stage Outliner</span>
                <span className="font-mono text-[#7A7A74] tabular-nums">{project.components.length} nodes</span>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#EAEAE6]">
                {/* Scene Hardware Tree */}
                <div className="p-2 space-y-0.5">
                  <p className="px-2 py-1 text-[10px] font-semibold text-[#7A7A74]">
                    {project.shortTitle} Assembly
                  </p>
                  {project.components.map((comp) => {
                    const isSel = selectedSceneObj && comp.sceneObjectName === selectedSceneObj;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          if (comp.sceneObjectName) {
                            setSelectedSceneObj(comp.sceneObjectName);
                            simRef.current?.focusObject?.(comp.sceneObjectName);
                            setActiveTab('simulation');
                          }
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                          isSel
                            ? 'bg-[#FFF8E1] text-[#141413] border border-[#F2B705]/60'
                            : 'text-[#141413] hover:bg-[#F4F3EF] border border-transparent'
                        }`}
                      >
                        <span className="truncate text-[11px] font-medium">{comp.name}</span>
                        <span
                          className={`text-[9px] font-mono shrink-0 ${
                            isSel
                              ? 'text-[#9A7200] font-semibold'
                              : !comp.installed
                              ? 'text-[#B91C1C]'
                              : comp.enabled
                              ? 'text-[#15803D]'
                              : 'text-[#76766E]'
                          }`}
                        >
                          {!comp.installed ? 'OUT' : comp.enabled ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Compact Module Navigation */}
                <div className="p-2 space-y-0.5">
                  <p className="px-2 py-1 text-[10px] font-semibold text-[#7A7A74]">
                    Workspace Views
                  </p>
                  {RAIL_ITEMS.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full text-left px-2 py-1.5 rounded-sm text-[11px] font-medium transition-colors cursor-pointer ${
                          active ? 'bg-[#F2B705]/25 text-[#111111] font-semibold' : 'text-[#5C5C57] hover:bg-[#F4F4F1] hover:text-[#111111]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Milestone Snapshot */}
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-[#5C5C57]">
                    <span className="font-semibold text-[#111111]">Milestones</span>
                    <span className="font-mono tabular-nums">{doneMilestones}/{project.milestones.length}</span>
                  </div>
                  <div className="h-1 bg-[#EAEAE6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#F2B705] transition-all"
                      style={{ width: `${Math.round((doneMilestones / Math.max(1, project.milestones.length)) * 100)}%` }}
                    />
                  </div>
                  <div className="space-y-1">
                    {project.milestones.slice(0, 5).map((m) => (
                      <div key={m.id} className="flex items-center gap-1.5 text-[11px] text-[#5C5C57]">
                        {m.completed ? (
                          <CheckCircle2 className="w-3 h-3 text-[#15803D] shrink-0" />
                        ) : (
                          <Circle className="w-3 h-3 text-[#C6C6BF] shrink-0" />
                        )}
                        <span className="truncate">{m.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
            <div
              onMouseDown={startResizeLeft}
              className="hidden md:block w-1 bg-transparent hover:bg-[#F2B705] transition-colors resize-handle-x shrink-0"
              title="Drag to resize outliner"
            />
          </>
        )}

        {/* CENTER STAGE + RESIZABLE BOTTOM CONSOLE */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <div className="flex-1 relative min-h-0 overflow-hidden">
            {/* Persistent 3D WebGL Viewport */}
            <div className={show3DViewport ? 'w-full h-full relative' : 'hidden'}>
              {project.id === 'warehouse' && (
                <WarehouseSim
                  ref={simRef}
                  config={project.warehouseConfig}
                  simStatus={simStatus}
                  onTelemetry={handleWarehouseTelemetry}
                  onLog={(lvl, msg) => appendLog(lvl, msg)}
                  onMeasure={setMeasurement}
                  onTransformChange={setTransformInfo}
                  onSelectObject={(name) => {
                    setSelectedSceneObj(name);
                    setRightOpen(true);
                  }}
                  onMissionComplete={handleMissionComplete}
                />
              )}
              {project.id === 'agriculture' && (
                <AgricultureSim
                  ref={simRef}
                  config={project.agricultureConfig}
                  simStatus={simStatus}
                  onTelemetry={handleAgricultureTelemetry}
                  onLog={(lvl, msg) => appendLog(lvl, msg)}
                  onMeasure={setMeasurement}
                  onSelectObject={(name) => {
                    setSelectedSceneObj(name);
                    setRightOpen(true);
                  }}
                />
              )}
              {project.id === 'factory' && (
                <SmartFactorySim
                  ref={simRef}
                  config={project.factoryConfig}
                  simStatus={simStatus}
                  onTelemetry={handleFactoryTelemetry}
                  onLog={(lvl, msg) => appendLog(lvl, msg)}
                  onMeasure={setMeasurement}
                  onSelectObject={(name) => {
                    setSelectedSceneObj(name);
                    setRightOpen(true);
                  }}
                />
              )}

              {/* Minimal Top-Left Scene Breadcrumb (solid bg, zero backdrop-blur) */}
              {!hudHidden && (
                <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2">
                  <div className="px-2.5 py-1 bg-white/95 border border-[#DCDCD7] rounded-sm font-mono text-[11px] text-[#111111] flex items-center gap-2">
                    <span className="font-semibold">{project.shortTitle}</span>
                    <span className="text-[#9E9E96]">/</span>
                    <span className={simStatus === 'running' ? 'text-[#15803D]' : 'text-[#5C5C57]'}>
                      {simStatus === 'running' ? 'Running' : simStatus === 'paused' ? 'Paused' : simStatus === 'completed' ? 'Completed' : 'Standby'}
                    </span>
                    {measureOn && (
                      <>
                        <span className="text-[#9E9E96]">/</span>
                        <span className="text-[#8A6500] font-semibold">
                          {measurement ? `${measurement.distanceMeters.toFixed(2)} m` : 'Click 2 pts'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Unified Collapsible Bottom CAD Control Dock */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 max-w-[96vw]">
                <button
                  type="button"
                  onClick={() => setHudHidden((v) => !v)}
                  className="px-2.5 py-0.5 bg-white/95 border border-[#DCDCD7] rounded-sm text-[10px] font-medium text-[#5C5C57] hover:text-[#111111] cursor-pointer"
                >
                  {hudHidden ? 'Show CAD Dock (H)' : 'Hide Dock (H)'}
                </button>

                {!hudHidden && (
                  <div className="flex items-center gap-1 px-2 py-1.5 rounded-sm bg-white/95 border border-[#DCDCD7] shadow-sm overflow-x-auto max-w-full">
                    {(['iso', 'front', 'top', 'side', 'follow', 'zoom2x'] as CameraPreset[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => simRef.current?.setCameraPreset(p)}
                        className="px-2 py-1 rounded-sm text-[11px] font-medium text-[#111111] hover:bg-[#EAEAE6] capitalize cursor-pointer whitespace-nowrap"
                      >
                        {p === 'iso' ? 'Iso' : p === 'follow' ? 'Focus' : p === 'zoom2x' ? '2x' : p}
                      </button>
                    ))}
                    <span className="w-px h-4 bg-[#DCDCD7] mx-0.5" />
                    <button
                      type="button"
                      onClick={() => {
                        const next = !gridOn;
                        setGridOn(next);
                        simRef.current?.setGridVisible?.(next);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                        gridOn ? 'bg-[#FFF8E1] text-[#141413] border border-[#F2B705]/70' : 'text-[#52524C] hover:bg-[#F4F3EF] border border-transparent'
                      }`}
                    >
                      <Grid3X3 className="w-3 h-3" />
                      Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !axesOn;
                        setAxesOn(next);
                        simRef.current?.setAxesVisible?.(next);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                        axesOn ? 'bg-[#FFF8E1] text-[#141413] border border-[#F2B705]/70' : 'text-[#52524C] hover:bg-[#F4F3EF] border border-transparent'
                      }`}
                    >
                      <Axis3D className="w-3 h-3" />
                      Axes
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !wireframeOn;
                        setWireframeOn(next);
                        simRef.current?.setWireframe?.(next);
                      }}
                      className={`px-2 py-1 rounded-sm text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        wireframeOn ? 'bg-[#F2B705] text-[#111111]' : 'text-[#5C5C57] hover:bg-[#EAEAE6]'
                      }`}
                    >
                      Wire
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !measureOn;
                        setMeasureOn(next);
                        simRef.current?.setMeasureMode?.(next);
                        if (!next) setMeasurement(null);
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        measureOn ? 'bg-[#F2B705] text-[#111111]' : 'text-[#5C5C57] hover:bg-[#EAEAE6]'
                      }`}
                      title="Click two points on the ground to measure distance in meters"
                    >
                      <Ruler className="w-3 h-3" />
                      Measure
                    </button>
                    <span className="w-px h-4 bg-[#DCDCD7] mx-0.5" />
                    <label className="inline-flex items-center gap-1.5 px-1.5 text-[11px] text-[#5C5C57] whitespace-nowrap">
                      <span>Explode</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={explodeFactor}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setExplodeFactor(v);
                          simRef.current?.setExplodedView?.(v);
                        }}
                        className="w-16 accent-[#F2B705] cursor-pointer"
                      />
                    </label>
                    <span className="w-px h-4 bg-[#DCDCD7] mx-0.5" />
                    <button
                      type="button"
                      onClick={handleCaptureScreenshot}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-medium text-[#111111] hover:bg-[#F2B705]/25 cursor-pointer whitespace-nowrap"
                      title="Save viewport screenshot to Evidence"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span className="hidden lg:inline">Capture</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDistractionFree((v) => !v)}
                      className="p-1 rounded-sm text-[#5C5C57] hover:text-[#111111] hover:bg-[#EAEAE6] cursor-pointer"
                      title={distractionFree ? 'Exit Zen Viewport' : 'Expand 3D Viewport'}
                      aria-label="Toggle full viewport"
                    >
                      {distractionFree ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Active Non-3D Workspace Modules */}
            {activeTab === 'overview' && (
              <OverviewTab
                project={project}
                onNavigateTab={setActiveTab}
                onRunSim={() => {
                  setSimStatus('running');
                  runStartRef.current = Date.now();
                  markMilestone('SIMULATE');
                  setActiveTab('simulation');
                }}
              />
            )}
            {(activeTab === 'assembly' || activeTab === 'components') && (
              <AssemblyStudioTab
                project={project}
                onUpdateComponent={handleUpdateComponent}
                onInspectIn3D={(name) => {
                  setSelectedSceneObj(name || null);
                  setActiveTab('simulation');
                  if (name) simRef.current?.focusObject?.(name);
                  else simRef.current?.setCameraPreset('follow');
                }}
                onJumpToCode={() => setActiveTab('code')}
              />
            )}
            {activeTab === 'code' && (
              <CodeStudioTab
                project={project}
                onChangeLanguage={(lang: CodeLanguage) =>
                  onUpdateProject((prev) => ({ ...prev, activeLanguage: lang }))
                }
                onChangeCode={(lang, code) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    lastUpdated: Date.now(),
                    codeByLanguage: { ...prev.codeByLanguage, [lang]: code },
                  }))
                }
                onSaveSnapshot={(label) => {
                  onUpdateProject((prev) => ({
                    ...prev,
                    codeHistory: [
                      {
                        id: uid('ver'),
                        timestamp: Date.now(),
                        label,
                        language: prev.activeLanguage,
                        code: prev.codeByLanguage[prev.activeLanguage],
                      },
                      ...prev.codeHistory,
                    ],
                  }));
                  onNotify('Version Saved', label, 'success');
                }}
                onRestoreVersion={(lang, code) => {
                  onUpdateProject((prev) => ({
                    ...prev,
                    activeLanguage: lang,
                    codeByLanguage: { ...prev.codeByLanguage, [lang]: code },
                  }));
                  onNotify('Snapshot Restored', `Loaded ${lang.toUpperCase()} revision.`, 'info');
                }}
                onRunCode={handleRunCode}
                serialOutput={serialOutput}
              />
            )}
            {activeTab === 'telemetry' && (
              <TelemetryTab
                project={project}
                warehouseSnap={warehouseSnap}
                agricultureSnap={agricultureSnap}
                factorySnap={factorySnap}
                onClearTelemetry={() =>
                  onUpdateProject((prev) => ({ ...prev, telemetryHistory: [] }))
                }
              />
            )}
            {activeTab === 'diagnostics' && (
              <DiagnosticsTab
                project={project}
                diagnostics={diagnostics}
                simStatus={simStatus}
                onSetInterference={(level: RFInterferenceLevel) => {
                  setDiagnostics((prev) =>
                    stepDiagnosticsState(
                      prev,
                      projectRef.current,
                      simStatusRef.current,
                      warehouseSnapRef.current,
                      agricultureSnapRef.current,
                      factorySnapRef.current,
                      level
                    )
                  );
                  appendLog('INFO', `Simulated RF interference set to ${level.toUpperCase()}.`);
                }}
                onToggleThermalStress={() => {
                  setDiagnostics((prev) => {
                    const next = !prev.thermalStressActive;
                    appendLog(
                      next ? 'WARN' : 'INFO',
                      next
                        ? 'Thermal stress test activated — actuator load & battery aging accelerated.'
                        : 'Thermal stress test disabled — cooling toward nominal envelope.'
                    );
                    return { ...prev, thermalStressActive: next };
                  });
                }}
                onPingBurst={() => {
                  setDiagnostics((prev) => {
                    let cur = prev;
                    for (let i = 0; i < 5; i++) {
                      cur = stepDiagnosticsState(
                        cur,
                        projectRef.current,
                        simStatusRef.current,
                        warehouseSnapRef.current,
                        agricultureSnapRef.current,
                        factorySnapRef.current
                      );
                    }
                    return cur;
                  });
                  appendLog('SIM', 'Executed 5-packet wireless RTT ping burst.');
                }}
                onResetDiagnostics={() => {
                  setDiagnostics(createInitialDiagnostics(projectRef.current));
                  appendLog('INFO', 'Hardware diagnostics baselines reset.');
                  onNotify('Diagnostics Reset', 'Actuator, battery, and link baselines restored.', 'info');
                }}
                onRunSim={handleToggleRun}
              />
            )}
            {activeTab === 'testing' && (
              <TestingTab
                project={project}
                onRunValidation={handleRunValidation}
                onExportPdf={handleExportPdfReport}
                onResetValidation={() =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    tests: prev.tests.map((t) => ({
                      ...t,
                      status: 'NOT TESTED',
                      details: undefined,
                      measuredValue: undefined,
                      lastRunAt: undefined,
                    })),
                  }))
                }
              />
            )}
            {activeTab === 'documentation' && (
              <DocumentationTab
                project={project}
                student={student}
                onExportPdf={handleExportPdfReport}
                onUpdateSection={(sectionId, content) => {
                  onUpdateProject((prev) => ({
                    ...prev,
                    lastUpdated: Date.now(),
                    docSections: prev.docSections.map((s) =>
                      s.id === sectionId ? { ...s, content, updatedAt: Date.now() } : s
                    ),
                  }));
                  markMilestone('DOCUMENT');
                  onNotify('Documentation Saved', 'Section updated and persisted locally.', 'success');
                }}
                onRegenerateSummary={() => {
                  const passed = project.tests.filter((t) => t.status === 'PASS').length;
                  onUpdateProject((prev) => ({
                    ...prev,
                    docSections: prev.docSections.map((s, idx) =>
                      idx === 0
                        ? {
                            ...s,
                            origin: 'generated',
                            updatedAt: Date.now(),
                            content: `${s.content.split('\n\nCurrent Validation Status:')[0]}\n\nCurrent Validation Status: ${passed}/${prev.tests.length} checks passing with ${prev.evidence.length} captured evidence artifact(s) and ${prev.telemetryHistory.length} live telemetry sample(s).`,
                          }
                        : s
                    ),
                  }));
                  onNotify('Report Synced', 'Generated section updated with live telemetry.', 'info');
                }}
                onExpand22Sections={() => {
                  onUpdateProject((prev) => ({
                    ...prev,
                    lastUpdated: Date.now(),
                    docSections: expandTo22SectionReport(prev),
                  }));
                  markMilestone('DOCUMENT');
                  onLogActivity('Expanded Report', 'Applied official 22-section engineering report template.');
                  onNotify(
                    '22-Section Template Applied',
                    'Existing content preserved; Hardware and Testing sections auto-populated.',
                    'success'
                  );
                }}
              />
            )}
            {activeTab === 'evidence' && (
              <EvidenceTab
                project={project}
                onCaptureScreenshot={handleCaptureScreenshot}
                onCaptureTelemetry={handleCaptureTelemetryEvidence}
                onCaptureLogs={handleCaptureLogsEvidence}
                onDeleteEvidence={(id) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    evidence: prev.evidence.filter((e) => e.id !== id),
                  }))
                }
              />
            )}
            {activeTab === 'submission' && (
              <SubmissionTab
                project={project}
                student={student}
                onExportPdf={handleExportPdfReport}
                onSubmitProject={(note) => {
                  onUpdateProject((prev) => {
                    const nextStatus =
                      prev.status === 'Changes Requested' ? 'Resubmitted' : 'Submitted';
                    const nextVersion = (prev.revisions?.length ?? 0) + 1;
                    const snapshot: SubmissionRevision = {
                      id: uid('rev'),
                      version: nextVersion,
                      submittedAt: Date.now(),
                      note,
                      activeLanguage: prev.activeLanguage,
                      codeSnapshot: { ...prev.codeByLanguage },
                      passedTests: prev.tests.filter((t) => t.status === 'PASS').length,
                      totalTests: prev.tests.length,
                      evidenceCount: prev.evidence.length,
                      docSectionCount: prev.docSections.length,
                      status: 'Submitted',
                    };
                    return {
                      ...prev,
                      status: nextStatus,
                      submittedAt: snapshot.submittedAt,
                      submissionNote: note,
                      revisions: [snapshot, ...(prev.revisions ?? [])],
                      milestones: prev.milestones.map((m) =>
                        m.stage === 'SUBMIT' ? { ...m, completed: true } : m
                      ),
                    };
                  });
                  onLogActivity(
                    project.status === 'Changes Requested' ? 'Resubmitted Capstone' : 'Submitted Capstone',
                    `${project.title} revision saved for reviewer evaluation.`
                  );
                  onNotify(
                    project.status === 'Changes Requested'
                      ? 'Revision Resubmitted'
                      : 'Capstone Submitted',
                    'Open the Review Queue to evaluate this submission.',
                    'success'
                  );
                }}
                onOpenCertificate={onOpenCertificate}
              />
            )}
          </div>

          {/* RESIZABLE BOTTOM CONSOLE & TERMINAL DOCK */}
          {!distractionFree && (
            <>
              {consoleOpen && (
                <div
                  onMouseDown={startResizeBottom}
                  className="h-1 bg-transparent hover:bg-[#F2B705] transition-colors resize-handle-y shrink-0"
                  title="Drag to resize console"
                />
              )}
              <div className="bg-white border-t border-[#DCDCD7] shrink-0">
                <div className="h-7 px-3 bg-[#FAFAF8] flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-1">
                    {[
                      { id: 'logs' as const, label: `Logs (${logs.length})` },
                      { id: 'serial' as const, label: `Serial (${serialOutput.length})` },
                      { id: 'live' as const, label: 'Telemetry Strip' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setConsoleTab(t.id);
                          setConsoleOpen(true);
                        }}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                          consoleTab === t.id && consoleOpen
                            ? 'bg-[#FFF8E1] text-[#141413] border border-[#F2B705]/60 font-semibold'
                            : 'text-[#5C5C57] hover:text-[#111111] border border-transparent'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {consoleOpen && consoleTab === 'logs' && (
                      <select
                        aria-label="Filter console logs"
                        value={logFilter}
                        onChange={(e) => setLogFilter(e.target.value as 'ALL' | ConsoleLogEntry['level'])}
                        className="h-5 px-1.5 bg-white border border-[#DCDCD7] rounded-sm text-[10px] font-mono text-[#111111]"
                      >
                        <option value="ALL">ALL</option>
                        <option value="SIM">SIM</option>
                        <option value="WARN">WARN</option>
                        <option value="ERROR">ERROR</option>
                        <option value="TEST">TEST</option>
                        <option value="SERIAL">SERIAL</option>
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => setConsoleOpen((v) => !v)}
                      className="p-0.5 text-[#5C5C57] hover:text-[#111111] cursor-pointer"
                      aria-label={consoleOpen ? 'Collapse console' : 'Expand console'}
                    >
                      {consoleOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {consoleOpen && (
                  <div
                    style={{ height: bottomHeight }}
                    className="overflow-y-auto px-3 py-1.5 bg-white text-[#141413] border-t border-[#EAEAE6] font-mono text-[11px]"
                  >
                    {consoleTab === 'logs' && (
                      <div className="space-y-0.5">
                        {filteredLogs.map((entry) => (
                          <div key={entry.id} className="flex items-start gap-2.5 leading-4">
                            <span className="text-[#888882] shrink-0 tabular-nums">{formatTime(entry.timestamp)}</span>
                            <span
                              className={`font-semibold shrink-0 w-12 ${
                                entry.level === 'ERROR'
                                  ? 'text-[#B91C1C]'
                                  : entry.level === 'WARN'
                                  ? 'text-[#A16207]'
                                  : entry.level === 'SIM'
                                  ? 'text-[#15803D]'
                                  : entry.level === 'TEST'
                                  ? 'text-[#0369A1]'
                                  : 'text-[#5C5C57]'
                              }`}
                            >
                              {entry.level}
                            </span>
                            <span className="text-[#141413]">{entry.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {consoleTab === 'serial' && (
                      <div className="space-y-0.5">
                        {serialOutput.length === 0 ? (
                          <p className="text-[#666660]">
                            <Terminal className="w-3 h-3 inline mr-1.5" />
                            Apply firmware from Code Studio to stream simulated serial output here.
                          </p>
                        ) : (
                          serialOutput.map((line, i) => (
                            <p key={i} className="leading-4 text-[#141413]">{line}</p>
                          ))
                        )}
                      </div>
                    )}
                    {consoleTab === 'live' && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-1 tabular-nums">
                        {project.id === 'warehouse' && (
                          <>
                            <div><span className="text-[#666660] block">Pose (X, Z)</span><span className="text-[#141413] font-medium">{warehouseSnap ? `${warehouseSnap.x}, ${warehouseSnap.z}` : '—'}</span></div>
                            <div><span className="text-[#666660] block">Heading</span><span className="text-[#141413] font-medium">{warehouseSnap ? `${warehouseSnap.headingDeg}°` : '—'}</span></div>
                            <div><span className="text-[#666660] block">Front LiDAR</span><span className="text-[#141413] font-medium">{warehouseSnap ? `${warehouseSnap.frontDistance} m` : '—'}</span></div>
                            <div><span className="text-[#666660] block">Battery</span><span className="text-[#141413] font-medium">{warehouseSnap ? `${warehouseSnap.batteryPct}%` : '—'}</span></div>
                          </>
                        )}
                        {project.id === 'agriculture' && (
                          <>
                            <div><span className="text-[#666660] block">Pump State</span><span className="text-[#141413] font-medium">{agricultureSnap?.pumpActive ? 'ACTIVE' : 'IDLE'}</span></div>
                            <div><span className="text-[#666660] block">Flow</span><span className="text-[#141413] font-medium">{agricultureSnap?.totalFlowLpm ?? 0} L/min</span></div>
                            <div><span className="text-[#666660] block">Water Used</span><span className="text-[#141413] font-medium">{agricultureSnap?.waterConsumedL ?? 0} L</span></div>
                            <div><span className="text-[#666660] block">Rule Traces</span><span className="text-[#141413] font-medium">{agricultureSnap?.traceableEventCount ?? 0}</span></div>
                          </>
                        )}
                        {project.id === 'factory' && (
                          <>
                            <div><span className="text-[#666660] block">Conveyor</span><span className="text-[#141413] font-medium">{factorySnap?.conveyorState || 'Stopped'}</span></div>
                            <div><span className="text-[#666660] block">Produced</span><span className="text-[#141413] font-medium">{factorySnap?.producedCount ?? 0} units</span></div>
                            <div><span className="text-[#666660] block">Twin Sync</span><span className="text-[#141413] font-medium">{factorySnap ? `${factorySnap.twinSyncPct.toFixed(1)}%` : '—'}</span></div>
                            <div><span className="text-[#666660] block">Health</span><span className="text-[#141413] font-medium">{factorySnap ? `${factorySnap.healthPct}%` : '—'}</span></div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* RESIZABLE RIGHT CONTEXTUAL INSPECTOR */}
        {rightOpen && !distractionFree && (
          <>
            <div
              onMouseDown={startResizeRight}
              className="hidden lg:block w-1 bg-transparent hover:bg-[#F2B705] transition-colors resize-handle-x shrink-0"
              title="Drag to resize inspector"
            />
            <aside
              style={{ width: rightWidth }}
              className="hidden lg:flex bg-white border-l border-[#DCDCD7] flex-col shrink-0 overflow-hidden"
            >
              <div className="h-9 px-3.5 border-b border-[#DCDCD7] bg-[#FAFAF8] flex items-center justify-between text-[11px] font-semibold text-[#111111] shrink-0">
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-[#5C5C57]" />
                  Inspector
                </span>
                <span className="font-mono text-[#7A7A74]">{selectedSceneObj ? 'Object' : 'Cell'}</span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
                {/* Selected 3D Object Context & Transform Controls */}
                {selectedComp && (
                  <div className="p-3 bg-[#FAFAF8] border border-[#DCDCD7] rounded-sm space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] text-[#7A7A74]">{selectedComp.partNumber}</p>
                        <p className="font-semibold text-[#111111]">{selectedComp.name}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => simRef.current?.focusObject?.(selectedComp.sceneObjectName || '')}
                        className="p-1 border border-[#DCDCD7] bg-white rounded-sm hover:bg-[#EAEAE6] cursor-pointer"
                        title="Focus camera on selected object"
                      >
                        <Crosshair className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#5C5C57] leading-relaxed">{selectedComp.description}</p>

                    {project.id === 'warehouse' && (
                      <div className="pt-2 border-t border-[#DCDCD7] space-y-2">
                        <p className="text-[10px] font-semibold text-[#111111] flex items-center gap-1">
                          <Move className="w-3 h-3 text-[#7A7A74]" />
                          Manual AMR Positioning
                        </p>
                        <div className="grid grid-cols-3 gap-1">
                          <button type="button" onClick={() => simRef.current?.nudgeActor?.(-0.5, 0, 0)} className="py-1 border border-[#DCDCD7] bg-white rounded-sm text-[10px] font-mono hover:bg-[#EAEAE6] cursor-pointer">-X 0.5m</button>
                          <button type="button" onClick={() => simRef.current?.nudgeActor?.(0, -0.5, 0)} className="py-1 border border-[#DCDCD7] bg-white rounded-sm text-[10px] font-mono hover:bg-[#EAEAE6] cursor-pointer">-Z 0.5m</button>
                          <button type="button" onClick={() => simRef.current?.nudgeActor?.(0.5, 0, 0)} className="py-1 border border-[#DCDCD7] bg-white rounded-sm text-[10px] font-mono hover:bg-[#EAEAE6] cursor-pointer">+X 0.5m</button>
                          <button type="button" onClick={() => simRef.current?.nudgeActor?.(0, 0, 15)} className="py-1 border border-[#DCDCD7] bg-white rounded-sm text-[10px] font-mono hover:bg-[#EAEAE6] cursor-pointer inline-flex items-center justify-center gap-0.5"><RotateCcw className="w-2.5 h-2.5" />15°</button>
                          <button type="button" onClick={() => simRef.current?.nudgeActor?.(0, 0.5, 0)} className="py-1 border border-[#DCDCD7] bg-white rounded-sm text-[10px] font-mono hover:bg-[#EAEAE6] cursor-pointer">+Z 0.5m</button>
                          <button type="button" onClick={() => simRef.current?.nudgeActor?.(0, 0, -15)} className="py-1 border border-[#DCDCD7] bg-white rounded-sm text-[10px] font-mono hover:bg-[#EAEAE6] cursor-pointer inline-flex items-center justify-center gap-0.5"><RotateCw className="w-2.5 h-2.5" />15°</button>
                        </div>
                        {transformInfo && (
                          <p className="font-mono text-[10px] text-[#7A7A74] tabular-nums">
                            Pose: ({transformInfo.position[0]}, {transformInfo.position[2]}) · {transformInfo.rotationYDeg}°
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {project.id === 'warehouse' && (
                  <WarehouseInspector
                    config={project.warehouseConfig}
                    snap={warehouseSnap}
                    onChange={patchWarehouse}
                  />
                )}
                {project.id === 'agriculture' && (
                  <AgricultureInspector
                    config={project.agricultureConfig}
                    snap={agricultureSnap}
                    onChange={patchAgriculture}
                  />
                )}
                {project.id === 'factory' && (
                  <FactoryInspector
                    config={project.factoryConfig}
                    snap={factorySnap}
                    onChange={patchFactory}
                  />
                )}
              </div>
            </aside>
          </>
        )}
      </div>

      <ContextualHelpDrawer
        open={helpOpen}
        capstoneId={project.id}
        activeTab={activeTab}
        onClose={() => setHelpOpen(false)}
        onJumpTab={(tab) => {
          setActiveTab(tab);
          setHelpOpen(false);
        }}
      />
    </div>
  );
}

/* ----- Contextual Capstone Inspectors ----- */

function WarehouseInspector({
  config,
  snap,
  onChange,
}: {
  config: WarehouseConfig;
  snap: WarehouseTelemetrySnapshot | null;
  onChange: (p: Partial<WarehouseConfig>) => void;
}) {
  return (
    <>
      <div className="space-y-2 pb-4 border-b border-[#DCDCD7]">
        <p className="font-semibold text-[#111111]">Mission Readout</p>
        <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-[11px]">
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">State</span>
            <span className="font-semibold text-[#111111]">{snap?.missionState || 'Standby'}</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Progress</span>
            <span className="font-semibold text-[#111111]">{snap?.progressPct ?? 0}%</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Front LiDAR</span>
            <span className="font-semibold text-[#111111]">{snap ? `${snap.frontDistance}m` : '—'}</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Collisions</span>
            <span className={`font-semibold ${snap && snap.collisions > 0 ? 'text-[#B91C1C]' : 'text-[#111111]'}`}>
              {snap?.collisions ?? 0}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-[#5C5C57] font-medium">Target Delivery Bay</span>
          <select
            value={config.targetBay}
            onChange={(e) => onChange({ targetBay: e.target.value as WarehouseConfig['targetBay'] })}
            className="w-full h-8 px-2.5 rounded-sm bg-[#FAFAF8] border border-[#DCDCD7] text-xs font-medium"
          >
            {(['Bay A', 'Bay B', 'Bay C', 'Bay D'] as const).map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[#5C5C57] font-medium">Path Planner Algorithm</span>
          <select
            value={config.algorithm}
            onChange={(e) => onChange({ algorithm: e.target.value as WarehouseConfig['algorithm'] })}
            className="w-full h-8 px-2.5 rounded-sm bg-[#FAFAF8] border border-[#DCDCD7] text-xs font-medium"
          >
            <option value="astar">A* Safe Detour</option>
            <option value="greedy">Greedy Waypoint</option>
            <option value="direct">Direct Line (collision test)</option>
          </select>
        </label>

        <SliderControl label="Max Drive Speed" value={config.maxSpeed} min={0.8} max={4.0} step={0.1} unit="m/s" onChange={(v) => onChange({ maxSpeed: v })} />
        <SliderControl label="LiDAR Sensor Range" value={config.sensorRange} min={2.0} max={7.5} step={0.1} unit="m" onChange={(v) => onChange({ sensorRange: v })} />
      </div>

      <div className="space-y-2.5 pt-3 border-t border-[#DCDCD7]">
        <p className="font-semibold text-[#111111]">Viewport Layers</p>
        <ToggleRow label="Obstacle Avoidance" checked={config.obstacleAvoidance} onChange={(v) => onChange({ obstacleAvoidance: v })} />
        <ToggleRow label="Dynamic Aisle Obstacle" checked={config.dynamicObstacleActive} onChange={(v) => onChange({ dynamicObstacleActive: v })} />
        <ToggleRow label="Planned Path" checked={config.showPlannedPath} onChange={(v) => onChange({ showPlannedPath: v })} />
        <ToggleRow label="Executed Trail" checked={config.showExecutedPath} onChange={(v) => onChange({ showExecutedPath: v })} />
        <ToggleRow label="LiDAR Scan Arc" checked={config.showLidarArc} onChange={(v) => onChange({ showLidarArc: v })} />
      </div>
    </>
  );
}

function AgricultureInspector({
  config,
  snap,
  onChange,
}: {
  config: AgricultureConfig;
  snap: AgricultureTelemetrySnapshot | null;
  onChange: (p: Partial<AgricultureConfig>) => void;
}) {
  return (
    <>
      <div className="space-y-2 pb-4 border-b border-[#DCDCD7]">
        <p className="font-semibold text-[#111111]">Field Telemetry</p>
        <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-[11px]">
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Main Pump</span>
            <span className={`font-semibold ${snap?.pumpActive ? 'text-[#0284C7]' : 'text-[#111111]'}`}>
              {snap?.pumpActive ? 'ACTIVE' : 'IDLE'}
            </span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Flow Rate</span>
            <span className="font-semibold text-[#111111]">{snap?.totalFlowLpm ?? 0} L/min</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Water Used</span>
            <span className="font-semibold text-[#111111]">{snap?.waterConsumedL ?? 0} L</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Rule Events</span>
            <span className="font-semibold text-[#111111]">{snap?.traceableEventCount ?? 0}</span>
          </div>
        </div>
        {snap && snap.activeAlerts.length > 0 && (
          <div className="p-2 rounded-sm bg-[#FEF9C3] border border-[#F2B705]/60 text-[11px] text-[#111111]">
            Alerts: {snap.activeAlerts.join(' · ')}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <label className="block space-y-1">
          <span className="text-[#5C5C57] font-medium">Environmental Scenario</span>
          <select
            value={config.scenario}
            onChange={(e) => onChange({ scenario: e.target.value as AgricultureConfig['scenario'] })}
            className="w-full h-8 px-2.5 rounded-sm bg-[#FAFAF8] border border-[#DCDCD7] text-xs font-medium"
          >
            <option value="drought">Drought (Dry Soil Trigger)</option>
            <option value="balanced">Balanced Moisture</option>
            <option value="overwatered">Overwatered (Cutoff Test)</option>
            <option value="heatwave">Heatwave (Fast Evaporation)</option>
          </select>
        </label>

        <SliderControl label="Low Moisture Trigger" value={config.moistureThresholdLow} min={15} max={60} step={1} unit="%" onChange={(v) => onChange({ moistureThresholdLow: v })} />
        <SliderControl label="High Moisture Cutoff" value={config.moistureThresholdHigh} min={40} max={90} step={1} unit="%" onChange={(v) => onChange({ moistureThresholdHigh: v })} />
        <SliderControl label="Pump Flow Rate" value={config.flowRateLpm} min={4} max={28} step={1} unit="L/m" onChange={(v) => onChange({ flowRateLpm: v })} />
        <ToggleRow label="Rule-Based Auto Irrigation" checked={config.autoIrrigation} onChange={(v) => onChange({ autoIrrigation: v })} />
      </div>

      <div className="space-y-2.5 pt-3 border-t border-[#DCDCD7]">
        <p className="font-semibold text-[#111111]">Zone Valve Overrides</p>
        {(['zone-a', 'zone-b', 'zone-c', 'zone-d'] as const).map((zid, idx) => {
          const zSnap = snap?.zones[idx];
          return (
            <div key={zid} className="flex items-center justify-between gap-2">
              <span className="text-[#111111] font-medium">
                Zone {String.fromCharCode(65 + idx)}{' '}
                <span className="font-mono text-[#7A7A74] tabular-nums">
                  {zSnap ? `${zSnap.moisture.toFixed(0)}%` : ''}
                </span>
              </span>
              <select
                value={config.valveOverride[zid] || 'AUTO'}
                onChange={(e) =>
                  onChange({
                    valveOverride: {
                      ...config.valveOverride,
                      [zid]: e.target.value as 'AUTO' | 'OPEN' | 'CLOSED',
                    },
                  })
                }
                className="h-7 px-2 rounded-sm bg-[#FAFAF8] border border-[#DCDCD7] text-[11px] font-mono"
              >
                <option value="AUTO">AUTO</option>
                <option value="OPEN">OPEN</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          );
        })}
      </div>
    </>
  );
}

function FactoryInspector({
  config,
  snap,
  onChange,
}: {
  config: FactoryConfig;
  snap: FactoryTelemetrySnapshot | null;
  onChange: (p: Partial<FactoryConfig>) => void;
}) {
  return (
    <>
      <div className="space-y-2 pb-4 border-b border-[#DCDCD7]">
        <p className="font-semibold text-[#111111]">Production Cell Status</p>
        <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-[11px]">
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Produced</span>
            <span className="font-semibold text-[#111111]">{snap?.producedCount ?? 0}</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Rejected</span>
            <span className={`font-semibold ${snap && snap.rejectedCount > 0 ? 'text-[#B91C1C]' : 'text-[#111111]'}`}>
              {snap?.rejectedCount ?? 0}
            </span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Twin Sync</span>
            <span className="font-semibold text-[#0E7490]">{snap ? `${snap.twinSyncPct.toFixed(1)}%` : '—'}</span>
          </div>
          <div className="p-2 rounded-sm bg-[#F4F4F1] border border-[#EAEAE6]">
            <span className="text-[#7A7A74] block">Health</span>
            <span className="font-semibold text-[#111111]">{snap ? `${snap.healthPct}%` : '—'}</span>
          </div>
        </div>
        {snap?.activeFault && (
          <div className="p-2.5 rounded-sm bg-[#FEE2E2] border border-[#DC2626]/30 text-[11px] text-[#991B1B] font-medium">
            {snap.activeFault}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <SliderControl label="Conveyor Speed" value={config.conveyorSpeed} min={0.5} max={3.0} step={0.1} unit="m/s" onChange={(v) => onChange({ conveyorSpeed: v })} />
        <SliderControl label="Robot Cycle Multiplier" value={config.robotCycleSpeed} min={0.5} max={2.0} step={0.1} unit="x" onChange={(v) => onChange({ robotCycleSpeed: v })} />
        <SliderControl label="Deterministic QC Threshold" value={config.inspectionThreshold} min={60} max={98} step={1} unit="pts" onChange={(v) => onChange({ inspectionThreshold: v })} />
        <ToggleRow label="Digital Twin Wireframe Overlay" checked={config.showDigitalTwin} onChange={(v) => onChange({ showDigitalTwin: v })} />
      </div>

      <div className="space-y-3 pt-3 border-t border-[#DCDCD7]">
        <label className="block space-y-1">
          <span className="font-semibold text-[#111111]">Fault Scenario Injection</span>
          <select
            value={config.faultScenario}
            onChange={(e) =>
              onChange({
                faultScenario: e.target.value as FactoryConfig['faultScenario'],
                correctiveActionApplied: false,
              })
            }
            className="w-full h-8 px-2.5 rounded-sm bg-[#FAFAF8] border border-[#DCDCD7] text-xs font-medium"
          >
            <option value="none">Nominal Operation (No Fault)</option>
            <option value="defect_part">High Defect Batch Rate</option>
            <option value="conveyor_jam">Conveyor Jam (Station B)</option>
            <option value="arm_overload">Robot Arm Torque Overload</option>
            <option value="sensor_drift">Optical Sensor Calibration Drift</option>
          </select>
        </label>

        {config.faultScenario !== 'none' && (
          <button
            type="button"
            onClick={() => onChange({ correctiveActionApplied: !config.correctiveActionApplied })}
            className={`w-full py-2 px-3 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
              config.correctiveActionApplied
                ? 'bg-[#15803D] text-white'
                : 'bg-[#F2B705] text-[#111111] hover:bg-[#E0A800]'
            }`}
          >
            {config.correctiveActionApplied ? 'Corrective Action Validated' : 'Apply Corrective Action'}
          </button>
        )}
      </div>
    </>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[#5C5C57] font-medium">{label}</span>
        <span className="font-mono text-[#111111] tabular-nums">
          {step < 1 ? value.toFixed(1) : value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#F2B705] cursor-pointer"
      />
    </label>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-0.5 select-none">
      <span className="text-[#111111]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-4 w-8 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
          checked ? 'bg-[#141413] border-[#141413]' : 'bg-[#EAEAE6] border-[#C6C6BF]'
        }`}
      >
        <span
          className={`inline-block h-2.5 w-2.5 rounded-full transition-transform ${
            checked ? 'translate-x-4 bg-[#F2B705]' : 'translate-x-0.5 bg-white'
          }`}
        />
      </button>
    </div>
  );
}
