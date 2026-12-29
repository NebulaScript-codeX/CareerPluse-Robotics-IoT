export type NexoMood = 'neutral' | 'happy' | 'focused' | 'thinking' | 'warning';

export type NexoGesture =
  | 'neutral'
  | 'point_left'
  | 'point_right'
  | 'welcome'
  | 'celebrate'
  | 'think'
  | 'confirm'
  | 'warn'
  | 'look_at';

export type NexoEventType =
  | 'MISSION_INTRO'
  | 'INVENTORY_OPENED'
  | 'COMPONENT_SELECTED'
  | 'WRONG_COMPONENT_SELECTED'
  | 'COMPONENT_PLACED'
  | 'WIRE_TOOL_SELECTED'
  | 'WIRE_START_SELECTED'
  | 'WIRE_CONNECTED'
  | 'WRONG_CONNECTION'
  | 'CODE_EDITOR_OPENED'
  | 'CODE_EXECUTED'
  | 'CODE_FAILED'
  | 'SIMULATION_STARTED'
  | 'SIMULATION_FAILED'
  | 'MULTIMETER_USED'
  | 'FAULT_REPAIRED'
  | 'MISSION_COMPLETED'
  | 'HELP_REQUESTED'
  | 'RETURN_IDLE';

export interface NexoEventPayload {
  type: NexoEventType;
  componentName?: string;
  expectedComponentName?: string;
  componentTypeId?: string;
  terminalLabel?: string;
  errorMessage?: string;
  customLine?: string;
  targetAnchorId?: string;
  stepTitle?: string;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export type NexoPreferredSide = 'left' | 'right' | 'top' | 'bottom' | 'auto';

export interface NexoCommand {
  id: number;
  anchorId: string | null;
  /** Optional explicit screen target (e.g., projected 3D terminal / component) */
  screenTarget?: ScreenPoint | null;
  /** Preferred offset side relative to anchor so NEXO never overlaps content */
  side?: NexoPreferredSide;
  gesture: NexoGesture;
  mood: NexoMood;
  speech: string | null;
  /** If true, speech bubble auto-dismisses after a comfortable reading period */
  autoDismissMs?: number;
  /** When true, NEXO looks directly at the anchor center while hovering beside it */
  lookAtAnchor?: boolean;
  /** Optional highlight key for inventory or UI glow feedback */
  highlightAnchorId?: string | null;
}

export type NexoWorldProjector = (
  instanceId?: string | null,
  typeId?: string | null,
  terminalId?: string | null
) => ScreenPoint | null;

export type NexoPhase =
  | 'PROJECT_INTRODUCTION'
  | 'COMPONENT_SELECTION'
  | 'COMPONENT_PLACEMENT'
  | 'CIRCUIT_CONNECTION'
  | 'CODE_CONFIGURATION'
  | 'SIMULATION'
  | 'VALIDATION'
  | 'PROJECT_COMPLETION';

export interface NexoConnectionSpec {
  id: string;
  label: string;
  fromTypeId: string;
  fromTerminalId: string;
  fromLabel: string;
  toTypeId: string;
  toTerminalId: string;
  toLabel: string;
  /** Optional alternate terminal IDs accepted symmetrically (e.g., resistor a/b, GND/GND2) */
  fromAlts?: string[];
  toAlts?: string[];
  /** True if order does not matter electrically (resistor passive legs) */
  symmetric?: boolean;
  /** Require a specific instance ordinal (0 = first, 1 = second) for multi-part circuits */
  toOrdinal?: number;
  why: string;
}

export interface NexoCodeCheck {
  label: string;
  pattern: RegExp;
  fixHint: string;
}

export interface NexoScriptStep {
  id: string;
  phase: NexoPhase;
  title: string;
  instruction: string;
  whyNeeded: string;
  hint: string;
  requiredAction: string;
  /** Inventory targeting for selection steps */
  inventoryCategory?: string;
  targetTypeId?: string;
  minCount?: number;
  /** 3D bench placement target [x, y, z] */
  targetPosition?: [number, number, number];
  /** Real terminal-to-terminal wiring spec */
  expectedConnection?: NexoConnectionSpec;
  /** Real C++ pattern validation rules */
  codeChecks?: NexoCodeCheck[];
  highlightPins?: string[];
  /** Camera preset hint when Show Me is pressed */
  cameraPreset?: 'overview' | 'top' | 'breadboard' | 'mcu' | 'closeup';
  /** Extra predicate key for intro / sim / validation / completion */
  specialCheck?: 'manual_intro' | 'code_compiled_running' | 'led_output_live' | 'adc_serial_live' | 'project_valid';
  successLine: string;
  /** Specific explanation when the wrong part is chosen */
  wrongPartNote?: string;
}

export interface NexoStepEvaluation {
  passed: boolean;
  error: string | null;
  missingItems: string[];
  wrongWireId?: string | null;
  wrongWireMessage?: string | null;
  codeMissing?: string[];
  progressNote?: string;
}

export interface NexoPointerGuide {
  /** Optional arrow pointing at a single screen point (DOM or projected 3D) */
  target?: ScreenPoint | null;
  targetLabel?: string | null;
  /** Optional animated dashed arc connecting two real 3D terminals */
  from?: ScreenPoint | null;
  fromLabel?: string | null;
  to?: ScreenPoint | null;
  toLabel?: string | null;
  tone?: 'cyan' | 'error' | 'success';
}

export interface NexoPersistedState {
  stepId: string;
  stepIdx: number;
  phase: NexoPhase;
  paused: boolean;
  completedStepIds: string[];
  hintsUsed: number;
  updatedAt: string;
}

export interface NexoFlightWaypoint {
  anchorId: string | null;
  screenTarget?: ScreenPoint | null;
  side?: NexoPreferredSide;
  gesture: NexoGesture;
  mood: NexoMood;
  dwellMs: number;
}
