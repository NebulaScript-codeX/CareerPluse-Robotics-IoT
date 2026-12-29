import type { LabAlert, TelemetryMetric } from '../../core/types';

export type ElectronicsTopology = 'series' | 'parallel' | 'rc';
export type LedColor = 'yellow' | 'red' | 'green' | 'blue';

export interface ElectronicsState {
  powerOn: boolean;
  switchClosed: boolean;
  supplyVoltage: number; // V
  topology: ElectronicsTopology;
  r1: number; // Ohms
  r2Enabled: boolean;
  r2: number; // Ohms
  ledEnabled: boolean;
  ledColor: LedColor;
  ledReversed: boolean;
  diodeEnabled: boolean;
  capEnabled: boolean;
  capUf: number; // µF
  capChargeRatio: number; // 0..1
  shortFault: boolean;
  probeMode: 'v_led' | 'v_r1' | 'v_cap' | 'i_total';
  waveform: number[];
}

export const LED_SPECS: Record<LedColor, { vf: number; hex: number; css: string; label: string }> = {
  yellow: { vf: 2.1, hex: 0xf2b705, css: '#f2b705', label: 'Yellow (2.1V)' },
  red: { vf: 1.9, hex: 0xef4444, css: '#ef4444', label: 'Red (1.9V)' },
  green: { vf: 2.2, hex: 0x22c55e, css: '#22c55e', label: 'Green (2.2V)' },
  blue: { vf: 3.0, hex: 0x3b82f6, css: '#3b82f6', label: 'Blue (3.0V)' },
};

export const INITIAL_ELECTRONICS_STATE: ElectronicsState = {
  powerOn: false,
  switchClosed: true,
  supplyVoltage: 5.0,
  topology: 'series',
  r1: 330,
  r2Enabled: false,
  r2: 330,
  ledEnabled: true,
  ledColor: 'yellow',
  ledReversed: false,
  diodeEnabled: false,
  capEnabled: false,
  capUf: 1000,
  capChargeRatio: 0,
  shortFault: false,
  probeMode: 'v_led',
  waveform: Array(32).fill(0),
};

export interface ElectronicsOutput {
  rEq: number;
  currentMa: number;
  iR1Ma: number;
  iR2Ma: number;
  vLed: number;
  vR1: number;
  vCap: number;
  vDiode: number;
  powerMw: number;
  tauSec: number;
  ledBrightness: number; // 0..1
  ledBurned: boolean;
  openCircuit: boolean;
  shortCircuit: boolean;
  reverseBiased: boolean;
  probeReading: string;
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
}

export function solveElectronics(state: ElectronicsState): ElectronicsOutput {
  const alerts: LabAlert[] = [];
  const vs = state.supplyVoltage;
  const spec = LED_SPECS[state.ledColor];

  // Equivalent resistance
  let rEq = state.r1;
  if (state.topology === 'parallel' && state.r2Enabled) {
    rEq = (state.r1 * state.r2) / Math.max(1, state.r1 + state.r2);
  } else if (state.topology === 'series' && state.r2Enabled) {
    rEq = state.r1 + state.r2;
  }

  const capF = state.capUf * 1e-6;
  const tauSec = state.capEnabled ? Math.max(0.01, rEq * capF) : 0;

  if (!state.powerOn || !state.switchClosed) {
    const vCap = state.capEnabled ? vs * state.capChargeRatio : 0;
    return {
      rEq,
      currentMa: 0,
      iR1Ma: 0,
      iR2Ma: 0,
      vLed: 0,
      vR1: 0,
      vCap,
      vDiode: 0,
      powerMw: 0,
      tauSec,
      ledBrightness: 0,
      ledBurned: false,
      openCircuit: true,
      shortCircuit: false,
      reverseBiased: false,
      probeReading: state.probeMode === 'v_cap' ? `${vCap.toFixed(2)} V` : '0.00',
      telemetry: [
        { label: 'Supply', value: vs.toFixed(1), unit: 'V', state: 'neutral' },
        { label: 'Current', value: '0.0', unit: 'mA', state: 'warning' },
        { label: 'R Eq', value: rEq.toFixed(0), unit: 'Ω', state: 'neutral' },
        { label: 'Power', value: '0.0', unit: 'mW', state: 'neutral' },
        { label: 'τ Constant', value: state.capEnabled ? tauSec.toFixed(2) : '—', unit: state.capEnabled ? 's' : '', state: 'neutral' },
      ],
      alerts: [
        {
          id: 'open',
          severity: 'info',
          title: !state.powerOn ? 'Supply OFF' : 'Switch Open',
          detail: !state.powerOn
            ? 'Turn bench power ON to energize the breadboard rails.'
            : 'Close the push button switch to complete the loop.',
        },
      ],
    };
  }

  if (state.shortFault) {
    alerts.push({
      id: 'short',
      severity: 'error',
      title: 'Short Circuit Detected',
      detail: 'Direct rail-to-ground bypass tripped current limiter at 500 mA.',
    });
    return {
      rEq: 0.2,
      currentMa: 500,
      iR1Ma: 0,
      iR2Ma: 0,
      vLed: 0,
      vR1: 0,
      vCap: 0,
      vDiode: 0,
      powerMw: vs * 500,
      tauSec: 0,
      ledBrightness: 0,
      ledBurned: false,
      openCircuit: false,
      shortCircuit: true,
      reverseBiased: false,
      probeReading: '500.0 mA',
      telemetry: [
        { label: 'Supply', value: vs.toFixed(1), unit: 'V', state: 'fault' },
        { label: 'Current', value: '500.0', unit: 'mA', state: 'fault' },
        { label: 'R Eq', value: '0.2', unit: 'Ω', state: 'fault' },
        { label: 'Power', value: (vs * 500).toFixed(0), unit: 'mW', state: 'fault' },
        { label: 'LED', value: 'BYPASS', state: 'fault' },
      ],
      alerts,
    };
  }

  if (state.ledEnabled && state.ledReversed) {
    alerts.push({
      id: 'rev',
      severity: 'warning',
      title: 'Reverse-Biased LED',
      detail: 'Anode and cathode are inverted; no forward current flows.',
    });
    return {
      rEq,
      currentMa: 0,
      iR1Ma: 0,
      iR2Ma: 0,
      vLed: vs,
      vR1: 0,
      vCap: 0,
      vDiode: 0,
      powerMw: 0,
      tauSec,
      ledBrightness: 0,
      ledBurned: false,
      openCircuit: true,
      shortCircuit: false,
      reverseBiased: true,
      probeReading: state.probeMode === 'v_led' ? `${vs.toFixed(2)} V` : '0.00',
      telemetry: [
        { label: 'Supply', value: vs.toFixed(1), unit: 'V', state: 'neutral' },
        { label: 'Current', value: '0.0', unit: 'mA', state: 'warning' },
        { label: 'V Drop LED', value: vs.toFixed(2), unit: 'V', state: 'warning' },
        { label: 'R Eq', value: rEq.toFixed(0), unit: 'Ω', state: 'neutral' },
        { label: 'Polarity', value: 'REV', state: 'warning' },
      ],
      alerts,
    };
  }

  const vDiodeDrop = state.diodeEnabled ? 0.7 : 0;
  const vLedDrop = state.ledEnabled ? spec.vf : 0;
  const totalThreshold = vDiodeDrop + vLedDrop;

  let currentA = 0;
  let vCap = 0;
  let vR1 = 0;
  let vLed = 0;
  let vDiode = 0;

  if (state.topology === 'rc' && state.capEnabled) {
    const vDrive = Math.max(0, vs - vDiodeDrop);
    vCap = vDrive * state.capChargeRatio;
    vR1 = Math.max(0, vDrive - vCap);
    currentA = vR1 / Math.max(1, rEq);
    vDiode = Math.min(vs, vDiodeDrop);
  } else {
    if (vs > totalThreshold) {
      vR1 = vs - totalThreshold;
      currentA = vR1 / Math.max(1, rEq);
      vLed = state.ledEnabled ? spec.vf + Math.min(0.4, currentA * 4) : 0;
      vDiode = vDiodeDrop;
      vCap = state.capEnabled ? vs * state.capChargeRatio : 0;
    } else {
      vLed = state.ledEnabled ? Math.min(vs, spec.vf) : 0;
      alerts.push({
        id: 'below-vf',
        severity: 'warning',
        title: 'Below Forward Voltage',
        detail: `Supply (${vs.toFixed(1)} V) is below threshold (${totalThreshold.toFixed(1)} V).`,
      });
    }
  }

  const currentMa = currentA * 1000;
  const iR1Ma =
    state.topology === 'parallel' && state.r2Enabled ? (vR1 / Math.max(1, state.r1)) * 1000 : currentMa;
  const iR2Ma =
    state.topology === 'parallel' && state.r2Enabled ? (vR1 / Math.max(1, state.r2)) * 1000 : 0;
  const ledBranchMa =
    state.topology === 'parallel' && state.r2Enabled ? currentMa : currentMa;
  const ledBurned = state.ledEnabled && ledBranchMa > 30 && state.topology !== 'parallel';
  const ledEffectiveMa =
    state.topology === 'parallel' && state.r2Enabled ? Math.min(currentMa, iR1Ma) : ledBranchMa;
  const ledOverCurrent = state.ledEnabled && (ledBurned || currentMa > 65);
  const powerMw = vs * currentMa;
  const ledBrightness =
    state.ledEnabled && !ledOverCurrent && ledEffectiveMa > 0.5
      ? Math.min(1, ledEffectiveMa / 20)
      : 0;

  if (ledOverCurrent) {
    alerts.push({
      id: 'burn',
      severity: 'error',
      title: 'LED Over-Current Fault',
      detail: `Current (${currentMa.toFixed(1)} mA) exceeds safe 30 mA rating. Increase resistance or reduce voltage.`,
    });
  } else if (state.ledEnabled && ledBrightness > 0.35 && currentMa <= 25) {
    alerts.push({
      id: 'nominal-led',
      severity: 'success',
      title: 'Nominal Operating Point',
      detail: `LED energized cleanly at ${ledEffectiveMa.toFixed(1)} mA.`,
    });
  }

  const probeReading =
    state.probeMode === 'v_led'
      ? `${vLed.toFixed(2)} V`
      : state.probeMode === 'v_r1'
      ? `${vR1.toFixed(2)} V`
      : state.probeMode === 'v_cap'
      ? `${vCap.toFixed(2)} V`
      : `${currentMa.toFixed(1)} mA`;

  return {
    rEq,
    currentMa,
    iR1Ma,
    iR2Ma,
    vLed,
    vR1,
    vCap,
    vDiode,
    powerMw,
    tauSec,
    ledBrightness,
    ledBurned: ledOverCurrent,
    openCircuit: false,
    shortCircuit: false,
    reverseBiased: false,
    probeReading,
    telemetry: [
      { label: 'Supply', value: vs.toFixed(1), unit: 'V', state: 'neutral' },
      {
        label: 'I Total',
        value: currentMa.toFixed(1),
        unit: 'mA',
        state: ledOverCurrent ? 'fault' : currentMa > 0.5 ? 'nominal' : 'warning',
      },
      { label: 'R Eq', value: rEq.toFixed(0), unit: 'Ω', state: 'neutral' },
      { label: 'V LED', value: vLed.toFixed(2), unit: 'V', state: ledOverCurrent ? 'fault' : 'neutral' },
      {
        label: state.capEnabled ? 'V Cap' : 'Power',
        value: state.capEnabled ? vCap.toFixed(2) : powerMw.toFixed(0),
        unit: state.capEnabled ? 'V' : 'mW',
        state: state.capEnabled && state.capChargeRatio >= 0.9 ? 'nominal' : 'neutral',
      },
    ],
    alerts,
  };
}

export function validateElectronicsMission(
  missionIndex: number,
  state: ElectronicsState,
  out: ElectronicsOutput
): { passed: boolean; statusText: string } {
  if (missionIndex === 0) {
    const ok =
      state.powerOn &&
      state.switchClosed &&
      state.ledEnabled &&
      !state.ledReversed &&
      !out.shortCircuit &&
      !out.ledBurned &&
      state.ledColor === 'yellow' &&
      out.currentMa >= 10 &&
      out.currentMa <= 22;
    return {
      passed: ok,
      statusText: ok ? 'VERIFIED' : `${out.currentMa.toFixed(1)} / 10–22 mA`,
    };
  }
  if (missionIndex === 1) {
    const ok =
      state.powerOn &&
      state.switchClosed &&
      state.topology === 'parallel' &&
      state.r2Enabled &&
      !out.shortCircuit &&
      !out.ledBurned &&
      Math.abs(state.supplyVoltage - 9) <= 0.6 &&
      out.currentMa >= 35 &&
      out.currentMa <= 55;
    return {
      passed: ok,
      statusText: ok ? 'VERIFIED' : `${out.currentMa.toFixed(1)} / 35–55 mA`,
    };
  }
  const ok =
    state.powerOn &&
    state.switchClosed &&
    state.topology === 'rc' &&
    state.capEnabled &&
    !out.shortCircuit &&
    out.tauSec >= 0.25 &&
    out.tauSec <= 0.6 &&
    state.capChargeRatio >= 0.9;
  return {
    passed: ok,
    statusText: ok
      ? 'VERIFIED'
      : `τ=${out.tauSec.toFixed(2)}s · ${Math.round(state.capChargeRatio * 100)}%`,
  };
}
