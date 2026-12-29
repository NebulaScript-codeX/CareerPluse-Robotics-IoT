import type { LabAlert, TelemetryMetric } from '../../core/types';
import type { GuidedStep, InventoryItem, TerminalPin, WireConnection } from '../../workshop/types';
import { hasValidWire } from '../../workshop/wiring';

export type SensorType = 'ultrasonic' | 'ir' | 'ldr' | 'dht22';
export type TargetMaterial = 'aluminum' | 'wood' | 'acrylic' | 'matte_black';

export const MATERIAL_PROPS: Record<TargetMaterial, { label: string; irReflect: number; acousticReflect: number; color: number }> = {
  aluminum: { label: 'Brushed Aluminum', irReflect: 0.96, acousticReflect: 0.99, color: 0xc9ced8 },
  wood: { label: 'Oak Block', irReflect: 0.62, acousticReflect: 0.88, color: 0x9c7248 },
  acrylic: { label: 'Clear Acrylic', irReflect: 0.25, acousticReflect: 0.92, color: 0x7dd3fc },
  matte_black: { label: 'Matte Black ABS', irReflect: 0.14, acousticReflect: 0.84, color: 0x181b21 },
};

export interface SensorLabState {
  mountedSensor: SensorType | null;
  wires: WireConnection[];
  targetDistCm: number; // 1..200
  targetMaterial: TargetMaterial;
  irThreshold: number; // 0..1
  ambientLux: number; // 10..1000
  chamberTempC: number; // 10..55
  measuredNear: boolean;
  measuredFar: boolean;
  testedMatteBlack: boolean;
  testedAluminum: boolean;
  testedLowLux: boolean;
  testedHighLux: boolean;
}

export const SENSOR_INVENTORY: InventoryItem[] = [
  { id: 'ultrasonic', name: 'HC-SR04 Ultrasonic', sku: 'SN-US4', category: 'Acoustic', spec: '40 kHz · 2–400 cm', whyNeeded: 'Measures range accurately regardless of color via sound echo flight time.', acceptsSockets: ['bay'], accentColor: '#3b82f6' },
  { id: 'ir', name: 'IR Proximity Sensor', sku: 'SN-IR1', category: 'Optical', spec: '940 nm · Adjustable', whyNeeded: 'Fast short-range detection, sensitive to target surface reflectance.', acceptsSockets: ['bay'], accentColor: '#22c55e' },
  { id: 'ldr', name: 'LDR Photoresistor', sku: 'SN-LDR', category: 'Light', spec: 'Divider · 10kΩ Ref', whyNeeded: 'Converts ambient lux changes into analog voltage for ADC reading.', acceptsSockets: ['bay'], accentColor: '#f2b705' },
  { id: 'dht22', name: 'DHT22 Temp/RH', sku: 'SN-DHT', category: 'Env', spec: '±0.5°C · Digital', whyNeeded: 'Monitors ambient temperature & relative humidity inside enclosures.', acceptsSockets: ['bay'], accentColor: '#c9ced8' },
];

export const SENSOR_PINS: TerminalPin[] = [
  { id: 'MCU_5V', componentId: 'mcu', label: 'MCU 5V', kind: 'vcc_5v', voltage: 5, position: [-2.4, 0.44, -0.55], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'MCU_GND', componentId: 'mcu', label: 'MCU GND', kind: 'gnd', voltage: 0, position: [-2.4, 0.44, 0.55], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'MCU_D9', componentId: 'mcu', label: 'MCU D9 (TRIG)', kind: 'trig', voltage: 5, position: [-2.0, 0.44, -0.2], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D10', componentId: 'mcu', label: 'MCU D10 / A0', kind: 'echo', voltage: 5, position: [-2.0, 0.44, 0.2], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'S_VCC', componentId: 'sensor', label: 'Sensor VCC', kind: 'vcc_5v', voltage: 5, position: [-0.8, 0.72, -0.5], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'S_GND', componentId: 'sensor', label: 'Sensor GND', kind: 'gnd', voltage: 0, position: [-0.8, 0.72, 0.5], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'S_TRIG', componentId: 'sensor', label: 'Sensor TRIG', kind: 'trig', voltage: 5, position: [-0.4, 0.72, -0.2], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'S_OUT', componentId: 'sensor', label: 'ECHO / OUT', kind: 'echo', voltage: 5, position: [-0.4, 0.72, 0.2], color: 0x22c55e, cssColor: '#22c55e' },
];

export const INITIAL_SENSOR_STATE: SensorLabState = {
  mountedSensor: null,
  wires: [],
  targetDistCm: 78,
  targetMaterial: 'aluminum',
  irThreshold: 0.45,
  ambientLux: 350,
  chamberTempC: 24.5,
  measuredNear: false,
  measuredFar: false,
  testedMatteBlack: false,
  testedAluminum: false,
  testedLowLux: false,
  testedHighLux: false,
};

export function evaluateSensor(s: SensorLabState): {
  powered: boolean;
  signalWired: boolean;
  shortCircuit: boolean;
  echoUs: number;
  vOut: number;
  adcRaw: number;
  irDetected: boolean;
  irConfidence: number;
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const shortCircuit = s.wires.some((w) => !w.valid);
  const powered =
    Boolean(s.mountedSensor) &&
    hasValidWire(s.wires, 'MCU_5V', 'S_VCC') &&
    hasValidWire(s.wires, 'MCU_GND', 'S_GND');
  const signalWired =
    hasValidWire(s.wires, 'MCU_D10', 'S_OUT') &&
    (s.mountedSensor !== 'ultrasonic' || hasValidWire(s.wires, 'MCU_D9', 'S_TRIG'));

  const mat = MATERIAL_PROPS[s.targetMaterial];
  const speedCmPerUs = 0.0343; // 343 m/s
  const deadZone = s.targetDistCm < 3;
  const echoUs =
    powered && signalWired && !shortCircuit && s.mountedSensor === 'ultrasonic' && !deadZone
      ? (2 * s.targetDistCm) / speedCmPerUs
      : 0;

  // IR attenuation inverse-square + material reflectance
  const irRawSignal = Math.min(1, mat.irReflect * Math.pow(38 / Math.max(12, s.targetDistCm), 1.4));
  const irConfidence = powered && signalWired && !shortCircuit ? irRawSignal : 0;
  const irDetected = irConfidence >= s.irThreshold;

  // LDR voltage divider (10k fixed, R_ldr drops with lux)
  const rLdr = Math.max(400, 180000 / Math.max(10, s.ambientLux));
  const rFixed = 10000;
  const vOut =
    shortCircuit
      ? 0
      : !powered
      ? 0
      : !signalWired
      ? 5.0
      : 5.0 * (rFixed / (rFixed + rLdr));
  const adcRaw = Math.round((vOut / 5) * 1023);

  const alerts: LabAlert[] = [];
  if (shortCircuit) {
    alerts.push({ id: 'sc', severity: 'error', title: 'Short Circuit', detail: 'Remove the faulted wire immediately.' });
  } else if (s.mountedSensor === 'ultrasonic' && deadZone) {
    alerts.push({ id: 'dz', severity: 'warning', title: 'Ultrasonic Dead Zone (<3 cm)', detail: 'Target is too close to the transducer ring for valid echo timing.' });
  } else if (s.mountedSensor === 'ir' && s.targetMaterial === 'matte_black' && !irDetected && powered && signalWired) {
    alerts.push({ id: 'abs', severity: 'warning', title: 'IR Absorption Miss', detail: 'Matte Black absorbs 86% of 940 nm IR energy—adjust threshold or switch to Ultrasonic.' });
  } else if (s.mountedSensor && (!powered || !signalWired)) {
    alerts.push({ id: 'unwired', severity: 'info', title: 'Incomplete Wiring', detail: 'Connect VCC, GND, and signal pins in the Wiring tab (or click 3D pins).' });
  }

  return {
    powered,
    signalWired,
    shortCircuit,
    echoUs,
    vOut,
    adcRaw,
    irDetected,
    irConfidence,
    telemetry: [
      { label: 'Target Dist', value: s.targetDistCm.toFixed(0), unit: 'cm', state: deadZone ? 'warning' : 'neutral' },
      s.mountedSensor === 'ultrasonic'
        ? { label: 'Echo Pulse', value: echoUs.toFixed(0), unit: 'µs', state: echoUs > 0 ? 'nominal' : 'warning' }
        : s.mountedSensor === 'ir'
        ? { label: 'IR Return', value: `${Math.round(irConfidence * 100)}%`, state: irDetected ? 'nominal' : 'warning' }
        : s.mountedSensor === 'ldr'
        ? { label: 'Divider Vout', value: vOut.toFixed(2), unit: 'V', state: powered ? 'nominal' : 'warning' }
        : { label: 'Chamber Temp', value: s.chamberTempC.toFixed(1), unit: '°C', state: 'nominal' },
      { label: 'ADC (10-bit)', value: String(adcRaw), state: 'neutral' },
      { label: 'Surface', value: mat.label.split(' ')[0], state: 'neutral' },
      { label: 'Wiring', value: shortCircuit ? 'SHORT' : powered && signalWired ? 'OK' : 'OPEN', state: shortCircuit ? 'fault' : powered && signalWired ? 'nominal' : 'warning' },
    ],
    alerts,
  };
}

export const GUIDED_SENSOR_STEPS: GuidedStep<SensorLabState>[] = [
  {
    id: 'sl-mount',
    title: 'Mount HC-SR04 Ultrasonic Sensor',
    instruction: 'Drag HC-SR04 Ultrasonic from the toolbox onto the rail mount (or click Place).',
    why: 'Places the transducer aligned with the calibrated target rail.',
    hint: 'Click Place on SN-US4 in the left toolbox.',
    check: (s) => ({ ok: Boolean(s.mountedSensor) }),
  },
  {
    id: 'sl-wire',
    title: 'Wire Power & Signal Terminals',
    instruction: 'Connect 5V → VCC, GND → GND, D9 → TRIG, and D10 → ECHO / OUT.',
    why: 'Powers the transducer and links trigger/echo lines to the MCU.',
    hint: 'Use the Wiring tab or click the colored spheres directly on the bench.',
    check: (s) => ({
      ok:
        hasValidWire(s.wires, 'MCU_5V', 'S_VCC') &&
        hasValidWire(s.wires, 'MCU_GND', 'S_GND') &&
        hasValidWire(s.wires, 'MCU_D10', 'S_OUT') &&
        (s.mountedSensor !== 'ultrasonic' || hasValidWire(s.wires, 'MCU_D9', 'S_TRIG')),
    }),
  },
  {
    id: 'sl-near',
    title: 'Measure Near & Far Range',
    instruction: 'Slide the target block below 45 cm AND above 110 cm to observe echo pulse scaling.',
    why: 'Echo duration scales linearly with round-trip sound travel (58.3 µs/cm).',
    hint: 'Move Target Distance down to 30 cm, then up past 125 cm.',
    check: (s) => ({ ok: s.measuredNear && s.measuredFar }),
  },
  {
    id: 'sl-mat',
    title: 'Compare IR Material Reflectance',
    instruction: 'Switch to IR Proximity Sensor and toggle Matte Black vs Aluminum target surfaces.',
    why: 'Optical sensors depend heavily on target albedo, unlike acoustic sonar.',
    hint: 'Click Place on SN-IR1, then test both Brushed Aluminum and Matte Black ABS.',
    check: (s) => ({ ok: s.testedAluminum && s.testedMatteBlack }),
  },
];
