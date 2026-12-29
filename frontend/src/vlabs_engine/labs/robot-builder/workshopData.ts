import type { GuidedStep, InventoryItem, SnapSocket, TerminalPin, WireConnection } from '../../workshop/types';
import { hasValidWire } from '../../workshop/wiring';

export type RobotBuildState = {
  mounted: Record<string, string | null>; // socketId -> itemId
  wires: WireConnection[];
  exploded: number; // 0..1
  driveMode: boolean;
  testedDrive: boolean;
  ultrasonicCm: number;
  selectedSocketId: string | null;
};

export const ROBOT_INVENTORY: InventoryItem[] = [
  {
    id: 'chassis_2wd',
    name: '2WD Compact Chassis',
    sku: 'CH-200',
    category: 'Frame',
    spec: '0.78 kg · Al-6061',
    massKg: 0.78,
    whyNeeded: 'Rigid structural deck that holds drive motors, battery, controller, and sensors.',
    acceptsSockets: ['chassis'],
    accentColor: '#c9ced8',
  },
  {
    id: 'chassis_4wd',
    name: '4WD Heavy Rover Deck',
    sku: 'CH-400',
    category: 'Frame',
    spec: '1.12 kg · Al-6061',
    massKg: 1.12,
    whyNeeded: 'Extended chassis providing 4 wheel bays and extra payload stability.',
    acceptsSockets: ['chassis'],
    accentColor: '#f2b705',
  },
  {
    id: 'dc_motor',
    name: 'DC Geared Motor 1:48',
    sku: 'MT-48G',
    category: 'Actuator',
    spec: '0.32 kg · 0.95 N·m',
    massKg: 0.32,
    whyNeeded: 'Converts battery power into wheel torque via reduction gearing.',
    acceptsSockets: ['motor_fl', 'motor_fr', 'motor_rl', 'motor_rr'],
    accentColor: '#f2b705',
  },
  {
    id: 'wheel_rubber',
    name: '65mm Traction Wheel',
    sku: 'WH-065',
    category: 'Mechanical',
    spec: '0.11 kg · High-grip',
    massKg: 0.11,
    whyNeeded: 'Transfers motor shaft torque to the floor with minimal slip.',
    acceptsSockets: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'],
    accentColor: '#64748b',
  },
  {
    id: 'battery_3s',
    name: 'LiPo 3S Battery Pack',
    sku: 'PW-111',
    category: 'Power',
    spec: '0.42 kg · 11.1V 2200mAh',
    massKg: 0.42,
    whyNeeded: 'Primary energy reservoir feeding the controller and DC motors.',
    acceptsSockets: ['battery'],
    accentColor: '#ef4444',
  },
  {
    id: 'mcu_board',
    name: 'Control Board + Driver',
    sku: 'MC-R3',
    category: 'Compute',
    spec: '0.16 kg · 5V Logic',
    massKg: 0.16,
    whyNeeded: 'Processes sensor echoes and drives PWM signals to the motors.',
    acceptsSockets: ['controller'],
    accentColor: '#0ea5e9',
  },
  {
    id: 'ultrasonic_sensor',
    name: 'HC-SR04 Ultrasonic',
    sku: 'SN-US4',
    category: 'Sensor',
    spec: '0.07 kg · 2–400 cm',
    massKg: 0.07,
    whyNeeded: 'Measures forward obstacle distance via acoustic time-of-flight.',
    acceptsSockets: ['ultrasonic'],
    accentColor: '#3b82f6',
  },
  {
    id: 'ir_sensor',
    name: 'IR Reflectance Array',
    sku: 'SN-IR5',
    category: 'Sensor',
    spec: '0.08 kg · 5-Ch',
    massKg: 0.08,
    whyNeeded: 'Detects floor edges and close-range reflective lines/obstacles.',
    acceptsSockets: ['ir_array'],
    accentColor: '#22c55e',
  },
];

export const ROBOT_SOCKETS: SnapSocket[] = [
  { id: 'chassis', label: 'Chassis Jig', position: [0, 0.56, 0], size: [1.85, 0.16, 2.4], accepts: ['chassis_2wd', 'chassis_4wd'], required: true },
  { id: 'motor_fl', label: 'Motor Front-L', position: [-0.82, 0.44, -0.72], size: [0.34, 0.28, 0.38], accepts: ['dc_motor'], dependsOn: ['chassis'], required: true },
  { id: 'motor_fr', label: 'Motor Front-R', position: [0.82, 0.44, -0.72], size: [0.34, 0.28, 0.38], accepts: ['dc_motor'], dependsOn: ['chassis'], required: true },
  { id: 'motor_rl', label: 'Motor Rear-L', position: [-0.82, 0.44, 0.72], size: [0.34, 0.28, 0.38], accepts: ['dc_motor'], dependsOn: ['chassis'] },
  { id: 'motor_rr', label: 'Motor Rear-R', position: [0.82, 0.44, 0.72], size: [0.34, 0.28, 0.38], accepts: ['dc_motor'], dependsOn: ['chassis'] },
  { id: 'wheel_fl', label: 'Wheel Front-L', position: [-1.14, 0.44, -0.72], size: [0.28, 0.88, 0.88], accepts: ['wheel_rubber'], dependsOn: ['motor_fl'], required: true },
  { id: 'wheel_fr', label: 'Wheel Front-R', position: [1.14, 0.44, -0.72], size: [0.28, 0.88, 0.88], accepts: ['wheel_rubber'], dependsOn: ['motor_fr'], required: true },
  { id: 'wheel_rl', label: 'Wheel Rear-L', position: [-1.14, 0.44, 0.72], size: [0.28, 0.88, 0.88], accepts: ['wheel_rubber'], dependsOn: ['motor_rl'] },
  { id: 'wheel_rr', label: 'Wheel Rear-R', position: [1.14, 0.44, 0.72], size: [0.28, 0.88, 0.88], accepts: ['wheel_rubber'], dependsOn: ['motor_rr'] },
  { id: 'battery', label: 'Battery Bay', position: [0, 0.74, 0.38], size: [0.96, 0.24, 0.82], accepts: ['battery_3s'], dependsOn: ['chassis'], required: true },
  { id: 'controller', label: 'MCU Deck', position: [0, 1.04, 0.0], size: [1.08, 0.14, 0.88], accepts: ['mcu_board'], dependsOn: ['chassis'], required: true },
  { id: 'ultrasonic', label: 'Front Sonar Mount', position: [0, 0.82, -1.2], size: [0.74, 0.3, 0.22], accepts: ['ultrasonic_sensor'], dependsOn: ['chassis'], required: true },
  { id: 'ir_array', label: 'Under-Nose IR Mount', position: [0, 0.3, -1.02], size: [1.12, 0.14, 0.26], accepts: ['ir_sensor'], dependsOn: ['chassis'] },
];

export const ROBOT_PINS: TerminalPin[] = [
  { id: 'BAT+', componentId: 'battery', label: 'BAT+ (11.1V)', kind: 'vcc_bat', voltage: 11.1, position: [-0.36, 0.9, 0.65], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'BAT-', componentId: 'battery', label: 'BAT− (GND)', kind: 'gnd', voltage: 0, position: [0.36, 0.9, 0.65], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'MCU_VIN', componentId: 'controller', label: 'MCU VIN', kind: 'vcc_bat', voltage: 11.1, position: [-0.4, 1.15, 0.26], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'MCU_GND', componentId: 'controller', label: 'MCU GND', kind: 'gnd', voltage: 0, position: [0.4, 1.15, 0.26], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'MCU_D9', componentId: 'controller', label: 'MCU D9 (TRIG)', kind: 'trig', voltage: 5, position: [-0.26, 1.15, -0.34], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D10', componentId: 'controller', label: 'MCU D10 (ECHO)', kind: 'echo', voltage: 5, position: [0.26, 1.15, -0.34], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'US_TRIG', componentId: 'ultrasonic', label: 'Sonar TRIG', kind: 'trig', voltage: 5, position: [-0.2, 0.96, -1.16], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'US_ECHO', componentId: 'ultrasonic', label: 'Sonar ECHO', kind: 'echo', voltage: 5, position: [0.2, 0.96, -1.16], color: 0x22c55e, cssColor: '#22c55e' },
];

export const INITIAL_ROBOT_BUILD: RobotBuildState = {
  mounted: {},
  wires: [],
  exploded: 0,
  driveMode: false,
  testedDrive: false,
  ultrasonicCm: 260,
  selectedSocketId: 'chassis',
};

export function computeRobotStats(s: RobotBuildState) {
  let massKg = 0;
  let motorCount = 0;
  let wheelCount = 0;
  for (const [, itemId] of Object.entries(s.mounted)) {
    if (!itemId) continue;
    const item = ROBOT_INVENTORY.find((i) => i.id === itemId);
    if (item?.massKg) massKg += item.massKg;
    if (itemId === 'dc_motor') motorCount++;
    if (itemId === 'wheel_rubber') wheelCount++;
  }

  const shortWires = s.wires.filter((w) => !w.valid);
  const powerWired = hasValidWire(s.wires, 'BAT+', 'MCU_VIN') && hasValidWire(s.wires, 'BAT-', 'MCU_GND');
  const sensorWired = hasValidWire(s.wires, 'MCU_D9', 'US_TRIG') && hasValidWire(s.wires, 'MCU_D10', 'US_ECHO');
  const hasChassis = Boolean(s.mounted.chassis);
  const hasBattery = Boolean(s.mounted.battery);
  const hasController = Boolean(s.mounted.controller);
  const hasUltrasonic = Boolean(s.mounted.ultrasonic);
  const hasIrSensor = Boolean(s.mounted.ir_array);
  const drivePairs =
    (s.mounted.wheel_fl && s.mounted.wheel_fr ? 1 : 0) +
    (s.mounted.wheel_rl && s.mounted.wheel_rr ? 1 : 0);

  const torqueTotal = motorCount * 0.95;
  const torqueRatio = massKg > 0 ? torqueTotal / Math.max(0.4, massKg * 0.65) : 0;
  const canDrive =
    hasChassis &&
    hasBattery &&
    hasController &&
    drivePairs >= 1 &&
    powerWired &&
    shortWires.length === 0;

  return {
    massKg,
    motorCount,
    wheelCount,
    torqueRatio,
    powerWired,
    sensorWired,
    hasChassis,
    hasBattery,
    hasController,
    hasUltrasonic,
    hasIrSensor,
    shortWires,
    canDrive,
  };
}

export const GUIDED_ROBOT_STEPS: GuidedStep<RobotBuildState>[] = [
  {
    id: 'step-chassis',
    title: 'Mount Chassis Deck',
    instruction: 'Drag the 2WD or 4WD Chassis from the toolbox onto the blueprint jig (or click Place).',
    why: 'Every mechanical and electronic module anchors to the chassis frame.',
    hint: 'Select CH-200 or CH-400 on the left panel and drag it onto the glowing yellow jig.',
    targetSocketId: 'chassis',
    targetItemId: 'chassis_2wd',
    check: (s) => ({ ok: Boolean(s.mounted.chassis) }),
  },
  {
    id: 'step-motors',
    title: 'Install Front Drive Motors',
    instruction: 'Mount DC Geared Motors onto both Front-L and Front-R chassis bays.',
    why: 'Differential drive needs independent left and right motors to move and steer.',
    hint: 'Drag MT-48G twice (or click Place twice) to populate Motor Front-L and Front-R.',
    targetSocketId: 'motor_fl',
    targetItemId: 'dc_motor',
    check: (s) => ({ ok: Boolean(s.mounted.motor_fl && s.mounted.motor_fr) }),
  },
  {
    id: 'step-wheels',
    title: 'Attach Traction Wheels',
    instruction: 'Snap 65mm Traction Wheels onto both front motor shafts.',
    why: 'Wheels convert rotary shaft torque into linear floor traction.',
    hint: 'Wheels require mounted motors underneath—click Place on WH-065 twice.',
    targetSocketId: 'wheel_fl',
    targetItemId: 'wheel_rubber',
    check: (s) => ({ ok: Boolean(s.mounted.wheel_fl && s.mounted.wheel_fr) }),
  },
  {
    id: 'step-power',
    title: 'Mount LiPo Battery Pack',
    instruction: 'Install the 3S 11.1V LiPo Battery inside the rear Battery Bay.',
    why: 'Keeps center of gravity low and supplies high-current motor power.',
    hint: 'Drag PW-111 onto the glowing battery bay socket.',
    targetSocketId: 'battery',
    targetItemId: 'battery_3s',
    check: (s) => ({ ok: Boolean(s.mounted.battery) }),
  },
  {
    id: 'step-mcu',
    title: 'Mount Control Board',
    instruction: 'Snap the MCU Control Board onto the upper deck standoffs.',
    why: 'Coordinates ultrasonic polling, obstacle logic, and PWM motor drive.',
    hint: 'Drag or Place MC-R3 onto the MCU Deck.',
    targetSocketId: 'controller',
    targetItemId: 'mcu_board',
    check: (s) => ({ ok: Boolean(s.mounted.controller) }),
  },
  {
    id: 'step-sonar',
    title: 'Mount Ultrasonic Sensor',
    instruction: 'Attach the HC-SR04 Ultrasonic module to the front nose bracket.',
    why: 'Provides real-time forward range measurements to detect obstacles.',
    hint: 'Drag or Place SN-US4 onto Front Sonar Mount.',
    targetSocketId: 'ultrasonic',
    targetItemId: 'ultrasonic_sensor',
    check: (s) => ({ ok: Boolean(s.mounted.ultrasonic) }),
  },
  {
    id: 'step-wire-power',
    title: 'Wire Power Rails',
    instruction: 'Connect BAT+ → MCU VIN and BAT− → MCU GND (avoid shorting + to −).',
    why: 'Energizes the controller safely with proper polarity and common ground.',
    hint: 'Open the Wiring tab or click glowing red/blue pins directly on the 3D robot.',
    targetPins: ['BAT+', 'MCU_VIN'],
    check: (s) => ({
      ok:
        hasValidWire(s.wires, 'BAT+', 'MCU_VIN') &&
        hasValidWire(s.wires, 'BAT-', 'MCU_GND') &&
        s.wires.every((w) => w.valid),
    }),
  },
  {
    id: 'step-wire-sonar',
    title: 'Wire Sensor Pins & Test-Drive',
    instruction: 'Connect MCU D9 → Sonar TRIG and MCU D10 → Sonar ECHO, then run the Drive Test.',
    why: 'Links trigger/echo pulse timing directly to the microcontroller.',
    hint: 'Use Wiring tab for D9→TRIG and D10→ECHO, then click Test-Drive Assembled Robot.',
    targetPins: ['MCU_D9', 'US_TRIG'],
    check: (s) => ({
      ok:
        hasValidWire(s.wires, 'MCU_D9', 'US_TRIG') &&
        hasValidWire(s.wires, 'MCU_D10', 'US_ECHO') &&
        s.testedDrive,
    }),
  },
];
