import type { LabAlert, TelemetryMetric } from '../../core/types';
import type { GuidedStep, InventoryItem, TerminalPin, WireConnection } from '../../workshop/types';
import { hasValidWire, hasWire } from '../../workshop/wiring';

export type DriveDir = 'fwd' | 'rev' | 'brake' | 'coast';

export interface MotorCtrlState {
  mounted: {
    psu: boolean;
    l298n: boolean;
    mcu: boolean;
    motorA: boolean;
    motorB: boolean;
  };
  wires: WireConnection[];
  pwmDuty: number; // 0..255
  direction: DriveDir;
  loadTorqueNm: number; // 0..1.5
  rpmA: number;
  currentA: number;
  tempC: number;
  testedRev: boolean;
  testedBrake: boolean;
  hadStall: boolean;
  rpmHistory: number[];
  currHistory: number[];
}

export const MC_INVENTORY: InventoryItem[] = [
  { id: 'psu_12v', name: '12V 3A Bench Supply', sku: 'PW-120', category: 'Power', spec: '12.0V DC · 3A Max', whyNeeded: 'Supplies high-current drive power to the H-Bridge motor rail.', acceptsSockets: ['psu'], accentColor: '#ef4444' },
  { id: 'l298n', name: 'L298N Dual H-Bridge', sku: 'DR-298', category: 'Driver', spec: '2A/ch · Heatsink', whyNeeded: 'Switches high motor current forward/reverse under 5V logic PWM.', acceptsSockets: ['l298n'], accentColor: '#f2b705' },
  { id: 'mcu_uno', name: 'MCU Signal Source', sku: 'MC-R3', category: 'Logic', spec: '5V PWM · D7/D8/D9', whyNeeded: 'Generates ENA PWM speed and IN1/IN2 H-Bridge direction states.', acceptsSockets: ['mcu'], accentColor: '#0ea5e9' },
  { id: 'motor_a', name: 'DC Gear Motor A', sku: 'MT-A12', category: 'Actuator', spec: '12V · 1.1 N·m Stall', whyNeeded: 'Primary driven shaft connected to H-Bridge Channel A (OUT1/OUT2).', acceptsSockets: ['motorA'], accentColor: '#c9ced8' },
  { id: 'motor_b', name: 'DC Gear Motor B', sku: 'MT-B12', category: 'Actuator', spec: '12V · 1.1 N·m Stall', whyNeeded: 'Secondary shaft for dual-motor differential drive testing.', acceptsSockets: ['motorB'], accentColor: '#94a3b8' },
];

export const MC_PINS: TerminalPin[] = [
  { id: 'PSU_12V', componentId: 'psu', label: 'PSU +12V', kind: 'vcc_12v', voltage: 12, position: [-3.1, 0.72, -0.5], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'PSU_GND', componentId: 'psu', label: 'PSU GND', kind: 'gnd', voltage: 0, position: [-3.1, 0.72, 0.2], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'L_VCC', componentId: 'l298n', label: 'L298N +12V', kind: 'vcc_12v', voltage: 12, position: [-0.85, 0.56, -0.7], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'L_GND', componentId: 'l298n', label: 'L298N GND', kind: 'gnd', voltage: 0, position: [-0.45, 0.56, -0.7], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'L_ENA', componentId: 'l298n', label: 'L298N ENA', kind: 'pwm', voltage: 5, position: [-0.85, 0.56, 0.72], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'L_IN1', componentId: 'l298n', label: 'L298N IN1', kind: 'digital_in', voltage: 5, position: [-0.45, 0.56, 0.72], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'L_IN2', componentId: 'l298n', label: 'L298N IN2', kind: 'digital_in', voltage: 5, position: [-0.05, 0.56, 0.72], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'L_OUT1', componentId: 'l298n', label: 'L298N OUT1', kind: 'motor_pos', voltage: 12, position: [0.65, 0.56, -0.4], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'L_OUT2', componentId: 'l298n', label: 'L298N OUT2', kind: 'motor_neg', voltage: 0, position: [0.65, 0.56, 0.25], color: 0xc9ced8, cssColor: '#c9ced8' },
  { id: 'MCU_GND', componentId: 'mcu', label: 'MCU GND', kind: 'gnd', voltage: 0, position: [-0.85, 0.42, 2.05], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'MCU_D9', componentId: 'mcu', label: 'MCU D9 (PWM)', kind: 'pwm', voltage: 5, position: [-0.4, 0.42, 2.05], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D7', componentId: 'mcu', label: 'MCU D7 (IN1)', kind: 'digital_out', voltage: 5, position: [0.05, 0.42, 2.05], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'MCU_D8', componentId: 'mcu', label: 'MCU D8 (IN2)', kind: 'digital_out', voltage: 5, position: [0.5, 0.42, 2.05], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'M1_POS', componentId: 'motorA', label: 'Motor A (+)', kind: 'motor_pos', position: [2.45, 0.62, -0.5], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'M1_NEG', componentId: 'motorA', label: 'Motor A (−)', kind: 'motor_neg', position: [2.45, 0.62, 0.15], color: 0xc9ced8, cssColor: '#c9ced8' },
];

export const INITIAL_MC_STATE: MotorCtrlState = {
  mounted: { psu: true, l298n: false, mcu: true, motorA: false, motorB: false },
  wires: [],
  pwmDuty: 190,
  direction: 'fwd',
  loadTorqueNm: 0.25,
  rpmA: 0,
  currentA: 0,
  tempC: 28,
  testedRev: false,
  testedBrake: false,
  hadStall: false,
  rpmHistory: Array(28).fill(0),
  currHistory: Array(28).fill(0),
};

export function evaluateMotorController(s: MotorCtrlState): {
  shortCircuit: boolean;
  commonGroundOk: boolean;
  powerOk: boolean;
  logicOk: boolean;
  motorWired: boolean;
  reversedPolarity: boolean;
  stalled: boolean;
  targetRpm: number;
  targetCurrent: number;
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const shortCircuit = s.wires.some((w) => !w.valid);
  const powerOk =
    s.mounted.psu &&
    s.mounted.l298n &&
    hasValidWire(s.wires, 'PSU_12V', 'L_VCC') &&
    hasValidWire(s.wires, 'PSU_GND', 'L_GND');
  const commonGroundOk = hasValidWire(s.wires, 'PSU_GND', 'MCU_GND') || hasValidWire(s.wires, 'L_GND', 'MCU_GND');
  const logicOk =
    s.mounted.mcu &&
    s.mounted.l298n &&
    hasValidWire(s.wires, 'MCU_D9', 'L_ENA') &&
    hasValidWire(s.wires, 'MCU_D7', 'L_IN1') &&
    hasValidWire(s.wires, 'MCU_D8', 'L_IN2');

  const normalMotor = hasWire(s.wires, 'L_OUT1', 'M1_POS') && hasWire(s.wires, 'L_OUT2', 'M1_NEG');
  const reversedPolarity = hasWire(s.wires, 'L_OUT1', 'M1_NEG') && hasWire(s.wires, 'L_OUT2', 'M1_POS');
  const motorWired = s.mounted.motorA && (normalMotor || reversedPolarity);

  const canSpin = !shortCircuit && powerOk && commonGroundOk && logicOk && motorWired;
  const dutyFrac = s.pwmDuty / 255;
  const vMotor = canSpin ? Math.max(0, (12.0 - 1.8) * dutyFrac) : 0; // L298N ~1.8V BJT drop!
  const stallTorque = 1.15 * dutyFrac;
  const stalled = canSpin && s.direction !== 'brake' && s.direction !== 'coast' && s.pwmDuty > 25 && s.loadTorqueNm >= stallTorque;

  let targetRpm = 0;
  let targetCurrent = 0;
  if (shortCircuit) {
    targetCurrent = 3.0;
  } else if (canSpin && (s.direction === 'fwd' || s.direction === 'rev')) {
    const dirSign = (s.direction === 'fwd' ? 1 : -1) * (reversedPolarity ? -1 : 1);
    if (stalled) {
      targetRpm = 0;
      targetCurrent = 2.8 * dutyFrac;
    } else {
      const noLoadRpm = vMotor * 19.5;
      const drop = (s.loadTorqueNm / Math.max(0.15, stallTorque)) * noLoadRpm * 0.72;
      targetRpm = dirSign * Math.max(0, noLoadRpm - drop);
      targetCurrent = 0.25 + (s.loadTorqueNm / 1.15) * 2.1 * dutyFrac;
    }
  } else if (canSpin && s.direction === 'brake') {
    targetRpm = 0;
    targetCurrent = 0.15;
  }

  const alerts: LabAlert[] = [];
  if (shortCircuit) {
    alerts.push({ id: 'sh', severity: 'error', title: 'Short / Overvoltage Fault', detail: 'Check Wiring tab and remove red-flagged fault wire.' });
  } else if (powerOk && !commonGroundOk) {
    alerts.push({ id: 'gnd', severity: 'warning', title: 'Missing Common Ground', detail: 'Tie MCU GND to L298N GND or PSU GND so 5V PWM logic has a reference.' });
  }
  if (reversedPolarity) {
    alerts.push({ id: 'pol', severity: 'warning', title: 'Reversed Motor Polarity', detail: 'OUT1/OUT2 are swapped—motor shaft rotates opposite to command.' });
  }
  if (stalled) {
    alerts.push({ id: 'stall', severity: 'error', title: 'Motor Stall Condition', detail: `Load torque (${s.loadTorqueNm.toFixed(2)} N·m) exceeds motor torque (${stallTorque.toFixed(2)} N·m). Raise PWM or cut load.` });
  }

  return {
    shortCircuit,
    commonGroundOk,
    powerOk,
    logicOk,
    motorWired,
    reversedPolarity,
    stalled,
    targetRpm,
    targetCurrent,
    telemetry: [
      { label: 'Shaft Speed', value: s.rpmA.toFixed(0), unit: 'RPM', state: stalled ? 'fault' : Math.abs(s.rpmA) > 40 ? 'nominal' : 'neutral' },
      { label: 'Motor Current', value: s.currentA.toFixed(2), unit: 'A', state: shortCircuit || stalled ? 'fault' : s.currentA > 1.8 ? 'warning' : 'nominal' },
      { label: 'PWM Duty', value: String(s.pwmDuty), unit: '/255', state: 'neutral' },
      { label: 'H-Bridge Temp', value: s.tempC.toFixed(1), unit: '°C', state: s.tempC > 65 ? 'fault' : s.tempC > 48 ? 'warning' : 'nominal' },
      { label: 'Dir / Mode', value: s.direction.toUpperCase(), state: 'neutral' },
    ],
    alerts,
  };
}

export const GUIDED_MC_STEPS: GuidedStep<MotorCtrlState>[] = [
  {
    id: 'mc-mount',
    title: 'Place L298N Driver & Motor A',
    instruction: 'Drag L298N Dual H-Bridge and DC Gear Motor A onto the workbench.',
    why: 'The L298N safely switches 12V motor power without damaging 5V MCU pins.',
    hint: 'Click Place on DR-298 and MT-A12 in the left Component Toolbox.',
    check: (s) => ({ ok: s.mounted.l298n && s.mounted.motorA }),
  },
  {
    id: 'mc-power',
    title: 'Wire 12V Supply & Common Ground',
    instruction: 'Connect PSU +12V → L298N +12V, PSU GND → L298N GND, and MCU GND → L298N GND.',
    why: 'Without a shared GND reference, PWM signals float and motors fail to respond.',
    hint: 'Switch to the Wiring tab and connect those 3 pairs cleanly.',
    check: (s) => ({
      ok:
        hasValidWire(s.wires, 'PSU_12V', 'L_VCC') &&
        hasValidWire(s.wires, 'PSU_GND', 'L_GND') &&
        (hasValidWire(s.wires, 'MCU_GND', 'L_GND') || hasValidWire(s.wires, 'MCU_GND', 'PSU_GND')),
    }),
  },
  {
    id: 'mc-logic',
    title: 'Wire PWM & Direction Logic',
    instruction: 'Connect MCU D9 → ENA, MCU D7 → IN1, and MCU D8 → IN2.',
    why: 'ENA controls speed via PWM duty while IN1/IN2 set H-Bridge current direction.',
    hint: 'Wire D9↔ENA, D7↔IN1, D8↔IN2 in the Wiring tab or on the 3D pins.',
    check: (s) => ({
      ok:
        hasValidWire(s.wires, 'MCU_D9', 'L_ENA') &&
        hasValidWire(s.wires, 'MCU_D7', 'L_IN1') &&
        hasValidWire(s.wires, 'MCU_D8', 'L_IN2'),
    }),
  },
  {
    id: 'mc-motor',
    title: 'Wire Motor A Outputs',
    instruction: 'Connect L298N OUT1 → Motor A (+) and OUT2 → Motor A (−).',
    why: 'Delivers switched bipolar 12V power across the DC motor coils.',
    hint: 'Watch polarity: swapping OUT1/OUT2 reverses shaft spin direction.',
    check: (s) => ({
      ok:
        (hasWire(s.wires, 'L_OUT1', 'M1_POS') && hasWire(s.wires, 'L_OUT2', 'M1_NEG')) ||
        (hasWire(s.wires, 'L_OUT1', 'M1_NEG') && hasWire(s.wires, 'L_OUT2', 'M1_POS')),
    }),
  },
  {
    id: 'mc-run',
    title: 'Spin Shaft ≥ 100 RPM',
    instruction: 'Set direction FWD and raise PWM Duty so Motor A reaches > 100 RPM with zero faults.',
    why: 'Confirms complete end-to-end signal and power chain integrity.',
    hint: 'Use PWM ≥ 180 and keep Load Torque below 0.5 N·m.',
    check: (s) => ({ ok: Math.abs(s.rpmA) > 100 && s.wires.every((w) => w.valid) }),
  },
];
