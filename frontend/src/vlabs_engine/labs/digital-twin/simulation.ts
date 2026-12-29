import type { LabAlert, TelemetryMetric } from '../../core/types';

export interface TwinState {
  running: boolean;
  beltSpeedPct: number; // 0..100
  loadTorquePct: number; // 20..100
  coolantOn: boolean;
  auxCoolantOn: boolean;
  faultBearing: boolean;
  faultCoolant: boolean;
  faultOverload: boolean;
  breakerTripped: boolean;
  tempC: number;
  vibrationMmS: number;
  currentA: number;
  throughputUph: number;
  oeePct: number;
  tempHist: number[];
  vibHist: number[];
  hadBearingFault: boolean;
  hadDualFault: boolean;
}

export const INITIAL_TWIN_STATE: TwinState = {
  running: false,
  beltSpeedPct: 60,
  loadTorquePct: 55,
  coolantOn: true,
  auxCoolantOn: false,
  faultBearing: false,
  faultCoolant: false,
  faultOverload: false,
  breakerTripped: false,
  tempC: 34,
  vibrationMmS: 1.1,
  currentA: 0,
  throughputUph: 0,
  oeePct: 0,
  tempHist: Array(28).fill(34),
  vibHist: Array(28).fill(1.1),
  hadBearingFault: false,
  hadDualFault: false,
};

export function stepTwinPhysics(prev: TwinState, dt: number): TwinState {
  const active = prev.running && !prev.breakerTripped;
  const speedFrac = active ? prev.beltSpeedPct / 100 : 0;
  const loadFrac = prev.loadTorquePct / 100;

  const coolingFactor =
    (prev.coolantOn && !prev.faultCoolant ? 1.0 : 0.15) + (prev.auxCoolantOn ? 0.65 : 0);

  const targetTemp = active
    ? 32 + (speedFrac * 34 + loadFrac * 24) / Math.max(0.35, coolingFactor)
    : 28;
  const targetVib = active
    ? 0.9 + speedFrac * 1.45 + (prev.faultBearing ? 4.8 : 0) + (prev.faultOverload ? 2.4 : 0)
    : 0.15;
  const targetCurrent = active
    ? 3.2 + speedFrac * 6.8 + loadFrac * 5.2 + (prev.faultOverload ? 14.5 : 0)
    : 0;

  const kT = 1 - Math.exp(-0.55 * dt);
  const kV = 1 - Math.exp(-1.4 * dt);

  const tempC = prev.tempC + (targetTemp - prev.tempC) * kT;
  const vibrationMmS = prev.vibrationMmS + (targetVib - prev.vibrationMmS) * kV;
  const currentA = prev.currentA + (targetCurrent - prev.currentA) * kV;

  const breakerTripped = prev.breakerTripped || (active && (currentA > 24 || tempC > 105));
  const throughputUph = active && !breakerTripped ? Math.round(speedFrac * 175) : 0;

  const availability = breakerTripped ? 0 : active ? 0.96 : 0;
  const performance = active ? Math.min(1, 0.72 + speedFrac * 0.28) : 0;
  const quality =
    vibrationMmS > 4.5 ? 0.78 : tempC > 75 ? 0.88 : 0.985;
  const oeePct = Math.round(availability * performance * quality * 100);

  return {
    ...prev,
    tempC,
    vibrationMmS,
    currentA,
    breakerTripped,
    throughputUph,
    oeePct,
    tempHist: [...prev.tempHist.slice(1), tempC],
    vibHist: [...prev.vibHist.slice(1), vibrationMmS],
    hadDualFault: prev.hadDualFault || (prev.faultCoolant && prev.faultOverload),
  };
}

export function getTwinTelemetry(s: TwinState): {
  statusLevel: 'idle' | 'nominal' | 'warning' | 'fault';
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const alerts: LabAlert[] = [];
  if (s.breakerTripped) {
    alerts.push({
      id: 'trip',
      severity: 'error',
      title: 'Overload Breaker Tripped',
      detail: 'Clear Jam/Overload fault and reset breaker to resume production.',
    });
  }
  if (s.faultBearing) {
    alerts.push({
      id: 'bearing',
      severity: 'warning',
      title: 'Bearing Wear Vibration',
      detail: 'RMS vibration exceeds ISO 3.5 mm/s limit. Execute lubrication maintenance.',
    });
  }
  if (s.faultCoolant) {
    alerts.push({
      id: 'coolant',
      severity: 'warning',
      title: 'Primary Coolant Failure',
      detail: 'Thermal load climbing. Enable Auxiliary Cooling loop immediately.',
    });
  }
  if (s.faultOverload && !s.breakerTripped) {
    alerts.push({
      id: 'jam',
      severity: 'error',
      title: 'Conveyor Jam / Overload',
      detail: 'Motor draw spiking—clear jam before thermal cutout trips.',
    });
  }

  const statusLevel = s.breakerTripped || s.faultOverload || s.tempC > 82 || s.vibrationMmS > 5.0
    ? 'fault'
    : s.faultBearing || s.faultCoolant || s.tempC > 68 || s.vibrationMmS > 3.5
    ? 'warning'
    : s.running
    ? 'nominal'
    : 'idle';

  return {
    statusLevel,
    telemetry: [
      { label: 'Temperature', value: s.tempC.toFixed(1), unit: '°C', state: s.tempC > 80 ? 'fault' : s.tempC > 68 ? 'warning' : 'nominal' },
      { label: 'Vibration', value: s.vibrationMmS.toFixed(2), unit: 'mm/s', state: s.vibrationMmS > 4.5 ? 'fault' : s.vibrationMmS > 3.5 ? 'warning' : 'nominal' },
      { label: 'Motor Load', value: s.currentA.toFixed(1), unit: 'A', state: s.currentA > 19 ? 'fault' : 'neutral' },
      { label: 'Throughput', value: String(s.throughputUph), unit: 'u/h', state: s.throughputUph >= 120 ? 'nominal' : 'neutral' },
      { label: 'Line OEE', value: `${s.oeePct}%`, state: s.oeePct >= 88 ? 'nominal' : s.oeePct >= 60 ? 'warning' : 'neutral' },
    ],
    alerts,
  };
}

export function validateTwinMission(missionIndex: number, s: TwinState): { passed: boolean; statusText: string } {
  if (missionIndex === 0) {
    const ok = s.running && !s.breakerTripped && s.throughputUph >= 120 && s.tempC < 68 && s.vibrationMmS < 3.5;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `${s.throughputUph}/120 u/h` };
  }
  if (missionIndex === 1) {
    const ok = s.hadBearingFault && !s.faultBearing && s.vibrationMmS < 3.2 && s.running;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `${s.vibrationMmS.toFixed(1)} mm/s` };
  }
  const ok =
    s.hadDualFault &&
    !s.faultCoolant &&
    !s.faultOverload &&
    !s.breakerTripped &&
    s.oeePct >= 88;
  return { passed: ok, statusText: ok ? 'VERIFIED' : `OEE ${s.oeePct}% / 88%` };
}
