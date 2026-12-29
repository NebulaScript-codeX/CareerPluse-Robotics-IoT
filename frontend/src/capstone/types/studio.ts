export type CapstoneId = 'warehouse' | 'agriculture' | 'factory';

export type AppView = 'landing' | 'auth' | 'dashboard' | 'workspace' | 'profile' | 'reviewer';

export type ProjectStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'In Development'
  | 'Simulation'
  | 'Testing'
  | 'Documentation'
  | 'Ready for Submission'
  | 'Validated'
  | 'Submitted'
  | 'Under Review'
  | 'Changes Requested'
  | 'Resubmitted'
  | 'Approved';

export type WorkspaceTab =
  | 'overview'
  | 'design'
  | 'assembly'
  | 'components'
  | 'code'
  | 'simulation'
  | 'telemetry'
  | 'diagnostics'
  | 'testing'
  | 'documentation'
  | 'evidence'
  | 'submission';

export interface SceneMeasurement {
  pointA: [number, number, number];
  pointB: [number, number, number];
  distanceMeters: number;
}

export interface SelectedTransformInfo {
  name: string;
  position: [number, number, number];
  rotationYDeg: number;
}

export type SimStatus = 'idle' | 'running' | 'paused' | 'completed' | 'fault';

export type CodeLanguage = 'cpp' | 'arduino' | 'python' | 'micropython';

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  program: string;
  cohort: string;
  institution: string;
  initials: string;
  isDemo: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export interface ConsoleLogEntry {
  id: string;
  timestamp: number;
  level: 'INFO' | 'SIM' | 'WARN' | 'ERROR' | 'TEST' | 'SERIAL';
  source: string;
  message: string;
}

export interface ComponentItem {
  id: string;
  name: string;
  category: string;
  partNumber: string;
  description: string;
  enabled: boolean;
  installed: boolean;
  properties: Record<string, number | string | boolean>;
  status: 'nominal' | 'warning' | 'fault' | 'offline';
  sceneObjectName?: string;
}

export interface CodeVersion {
  id: string;
  timestamp: number;
  label: string;
  language: CodeLanguage;
  code: string;
}

export interface TelemetryPoint {
  time: string;
  t: number;
  [key: string]: string | number;
}

export interface TestCaseResult {
  id: string;
  title: string;
  description: string;
  criterion: string;
  status: 'NOT TESTED' | 'PASS' | 'FAIL';
  lastRunAt?: number;
  durationMs?: number;
  details?: string;
  measuredValue?: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  description: string;
  type: 'screenshot' | 'configuration' | 'telemetry' | 'test-report' | 'console-log' | 'diagram';
  milestoneId: string;
  createdAt: number;
  dataUrl?: string;
  payloadSummary?: string;
}

export interface DocSection {
  id: string;
  title: string;
  origin: 'generated' | 'manual';
  content: string;
  updatedAt: number;
}

export interface Milestone {
  id: string;
  stage: 'DESIGN' | 'CONFIGURE' | 'CODE' | 'SIMULATE' | 'DEBUG' | 'TEST' | 'DOCUMENT' | 'SUBMIT';
  title: string;
  description: string;
  completed: boolean;
  requirement: string;
}

export interface ActivityEntry {
  id: string;
  capstoneId: CapstoneId;
  action: string;
  detail: string;
  timestamp: number;
}

export interface SimulationRunRecord {
  id: string;
  capstoneId: CapstoneId;
  startedAt: number;
  durationSec: number;
  outcome: 'Completed' | 'Fault Detected' | 'Stopped';
  summary: string;
}

/* Capstone-specific simulation config & live runtime snapshots */
export interface WarehouseConfig {
  targetBay: 'Bay A' | 'Bay B' | 'Bay C' | 'Bay D';
  maxSpeed: number; // m/s
  sensorRange: number; // meters
  obstacleAvoidance: boolean;
  showPlannedPath: boolean;
  showExecutedPath: boolean;
  showLidarArc: boolean;
  dynamicObstacleActive: boolean;
  algorithm: 'astar' | 'greedy' | 'direct';
}

export interface WarehouseTelemetrySnapshot {
  x: number;
  z: number;
  headingDeg: number;
  speed: number;
  batteryPct: number;
  frontDistance: number;
  leftDistance: number;
  rightDistance: number;
  collisions: number;
  missionState: 'Standby' | 'Navigating' | 'Avoiding Obstacle' | 'Delivering' | 'Delivered' | 'Collision Fault';
  progressPct: number;
  distanceTraveled: number;
}

export interface AgricultureConfig {
  moistureThresholdLow: number; // %
  moistureThresholdHigh: number; // %
  autoIrrigation: boolean;
  scenario: 'balanced' | 'drought' | 'overwatered' | 'heatwave';
  flowRateLpm: number;
  valveOverride: Record<string, 'AUTO' | 'OPEN' | 'CLOSED'>;
  soilInputOverride: Record<string, number | null>;
  ambientTempInput: number;
  ambientHumidityInput: number;
}

export interface AgricultureZoneSnapshot {
  id: string;
  name: string;
  crop: string;
  moisture: number;
  temperature: number;
  humidity: number;
  valveOpen: boolean;
  health: 'Optimal' | 'Dry' | 'Saturated' | 'Heat Stress';
}

export interface AgricultureTelemetrySnapshot {
  zones: AgricultureZoneSnapshot[];
  pumpActive: boolean;
  totalFlowLpm: number;
  waterConsumedL: number;
  gatewayOnline: boolean;
  activeAlerts: string[];
  traceableEventCount: number;
}

export interface FactoryConfig {
  conveyorSpeed: number; // m/s
  robotCycleSpeed: number; // multiplier
  inspectionThreshold: number; // tolerance score
  showDigitalTwin: boolean;
  faultScenario: 'none' | 'defect_part' | 'conveyor_jam' | 'arm_overload' | 'sensor_drift';
  autoCorrectiveAction: boolean;
  correctiveActionApplied: boolean;
}

export interface FactoryTelemetrySnapshot {
  producedCount: number;
  passedCount: number;
  rejectedCount: number;
  conveyorState: 'Stopped' | 'Running' | 'Jammed' | 'Recovering';
  robotState: 'Idle' | 'Picking' | 'Assembling' | 'Placing' | 'Fault Hold';
  lastInspectionScore: number;
  lastInspectionResult: 'NONE' | 'PASS' | 'REJECT';
  activeFault: string | null;
  twinSyncPct: number;
  throughputPerMin: number;
  healthPct: number;
}

export interface ReviewCriterionScore {
  id: string;
  label: string;
  score: number; // 0 - 5
  maxScore: number;
  comment: string;
}

export interface ReviewComment {
  id: string;
  section: string;
  author: string;
  message: string;
  createdAt: number;
  resolved: boolean;
}

export interface SubmissionRevision {
  id: string;
  version: number;
  submittedAt: number;
  note: string;
  codeSnapshot: Record<CodeLanguage, string>;
  activeLanguage: CodeLanguage;
  passedTests: number;
  totalTests: number;
  evidenceCount: number;
  docSectionCount: number;
  status: 'Submitted' | 'Under Review' | 'Changes Requested' | 'Approved';
  reviewerFeedback?: string;
  reviewedAt?: number;
  reviewerName?: string;
  rubricScores?: ReviewCriterionScore[];
}

export interface CapstoneProjectState {
  id: CapstoneId;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  category: string;
  status: ProjectStatus;
  lastUpdated: number;
  activeLanguage: CodeLanguage;
  codeByLanguage: Record<CodeLanguage, string>;
  codeHistory: CodeVersion[];
  components: ComponentItem[];
  milestones: Milestone[];
  tests: TestCaseResult[];
  evidence: EvidenceItem[];
  docSections: DocSection[];
  telemetryHistory: TelemetryPoint[];
  warehouseConfig: WarehouseConfig;
  agricultureConfig: AgricultureConfig;
  factoryConfig: FactoryConfig;
  submittedAt?: number;
  submissionNote?: string;
  revisions?: SubmissionRevision[];
  reviewComments?: ReviewComment[];
  latestRubric?: ReviewCriterionScore[];
}

export interface StudioState {
  student: StudentProfile;
  projects: Record<CapstoneId, CapstoneProjectState>;
  activities: ActivityEntry[];
  simulationRuns: SimulationRunRecord[];
  activeCapstoneId: CapstoneId;
}

/* Hardware Diagnostics (simulated runtime layer) */
export type RFInterferenceLevel = 'clear' | 'moderate' | 'congested';

export interface ActuatorDiagnostic {
  id: string;
  name: string;
  partNumber: string;
  subsystem: string;
  status: 'nominal' | 'warning' | 'fault' | 'offline';
  healthPct: number;
  temperatureC: number;
  maxTempC: number;
  currentA: number;
  ratedCurrentA: number;
  dutyCyclePct: number;
  loadLabel: string;
  loadValue: string;
  cycleCount: number;
  wearRatePerHr: number;
  faultNote?: string;
}

export interface PowerPackState {
  label: string;
  chemistry: string;
  nominalVoltageV: number;
  voltageV: number;
  socPct: number;
  sohPct: number;
  currentA: number;
  internalResistanceMohm: number;
  tempC: number;
  equivalentCycles: number;
  stressFactor: number;
}

export interface DegradationCurvePoint {
  cycles: number;
  nominalPct: number;
  projectedPct: number;
}

export interface RuntimePowerPoint {
  time: string;
  socPct: number;
  voltageV: number;
  loadA: number;
}

export interface WirelessLatencySample {
  time: string;
  seq: number;
  rttMs: number;
  jitterMs: number;
  rssiDbm: number;
  packetLossPct: number;
  throughputKbps: number;
}

export interface DiagnosticsState {
  protocolLabel: string;
  frequencyLabel: string;
  budgetLatencyMs: number;
  actuators: ActuatorDiagnostic[];
  powerPack: PowerPackState;
  powerHistory: RuntimePowerPoint[];
  wirelessHistory: WirelessLatencySample[];
  packetsSent: number;
  packetsDropped: number;
  thermalStressActive: boolean;
  interference: RFInterferenceLevel;
  lastUpdatedAt: number;
}
