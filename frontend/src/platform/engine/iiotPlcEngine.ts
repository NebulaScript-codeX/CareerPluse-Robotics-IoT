/**
 * Module 11 — Industrial IoT (IIoT), Executable PLC Ladder Logic & Predictive Maintenance Engine.
 * Supports NO/NC contacts, coils, seal-in latches, TON timers, counters, SCADA alarms & RUL estimation.
 */

export interface PlcElement {
  id: string;
  kind: 'NO' | 'NC' | 'TON';
  address: string; // e.g. I0.0, I0.1, Q0.0, T0
  presetMs?: number;
}

export interface LadderRung {
  id: string;
  label: string;
  elements: PlcElement[];
  coilAddress: string; // Q0.0, Q0.1, M0.0
  branchOrAddress?: string; // Optional parallel seal-in OR contact (e.g. Q0.0)
}

export interface PlcRuntimeState {
  inputs: Record<string, boolean>; // I0.0 Start, I0.1 Stop(NC), I0.2 Prox, I0.3 E-Stop
  outputs: Record<string, boolean>; // Q0.0 Motor, Q0.1 Conveyor, Q0.2 AlarmLamp
  memory: Record<string, boolean>; // M0.0
  timers: Record<string, { elapsedMs: number; done: boolean }>;
  counters: Record<string, number>;
  energizedRungs: string[];
  partCount: number;
}

export interface MachineTelemetry {
  rpm: number;
  tempC: number;
  vibrationRms: number; // mm/s ISO 10816
  pressureBar: number;
  healthPct: number;
  estimatedRulHours: number;
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'STOPPED';
  faultMode: 'none' | 'bearing_wear' | 'overheat' | 'pressure_drop';
}

export function createDefaultPlcState(): PlcRuntimeState {
  return {
    inputs: { 'I0.0': false, 'I0.1': true, 'I0.2': false, 'I0.3': true },
    outputs: { 'Q0.0': false, 'Q0.1': false, 'Q0.2': false },
    memory: { 'M0.0': false },
    timers: {},
    counters: { C0: 0 },
    energizedRungs: [],
    partCount: 0,
  };
}

export function readTag(state: PlcRuntimeState, addr: string): boolean {
  if (addr.startsWith('I')) return Boolean(state.inputs[addr]);
  if (addr.startsWith('Q')) return Boolean(state.outputs[addr]);
  if (addr.startsWith('M')) return Boolean(state.memory[addr]);
  if (addr.startsWith('T')) return Boolean(state.timers[addr]?.done);
  return false;
}

export function scanPlcCycle(
  prev: PlcRuntimeState,
  rungs: LadderRung[],
  dtMs: number
): PlcRuntimeState {
  const next: PlcRuntimeState = {
    inputs: { ...prev.inputs },
    outputs: { ...prev.outputs },
    memory: { ...prev.memory },
    timers: Object.fromEntries(Object.entries(prev.timers).map(([k, v]) => [k, { ...v }])),
    counters: { ...prev.counters },
    energizedRungs: [],
    partCount: prev.partCount,
  };

  for (const rung of rungs) {
    let rungPower = true;
    for (let i = 0; i < rung.elements.length; i++) {
      const el = rung.elements[i];
      if (el.kind === 'NO') {
        let on = readTag(next, el.address);
        // Optional parallel seal-in contact across first element
        if (i === 0 && rung.branchOrAddress && readTag(next, rung.branchOrAddress)) {
          on = true;
        }
        if (!on) rungPower = false;
      } else if (el.kind === 'NC') {
        if (readTag(next, el.address)) rungPower = false;
      } else if (el.kind === 'TON') {
        const preset = el.presetMs ?? 2000;
        const t = next.timers[el.address] ?? { elapsedMs: 0, done: false };
        if (rungPower) {
          t.elapsedMs = Math.min(preset, t.elapsedMs + dtMs);
          t.done = t.elapsedMs >= preset;
        } else {
          t.elapsedMs = 0;
          t.done = false;
        }
        next.timers[el.address] = t;
        if (!t.done) rungPower = false;
      }
    }

    if (rung.coilAddress.startsWith('Q')) next.outputs[rung.coilAddress] = rungPower;
    else if (rung.coilAddress.startsWith('M')) next.memory[rung.coilAddress] = rungPower;
    if (rungPower) next.energizedRungs.push(rung.id);
  }

  // Rising edge on proximity sensor increments part count when conveyor runs
  if (next.outputs['Q0.1'] && next.inputs['I0.2'] && !prev.inputs['I0.2']) {
    next.partCount += 1;
    next.counters.C0 = next.partCount;
  }

  return next;
}

export function stepMachineTelemetry(
  prev: MachineTelemetry,
  running: boolean,
  loadPct: number,
  faultMode: MachineTelemetry['faultMode'],
  seq: number
): MachineTelemetry {
  if (!running) {
    const cooledTemp = Math.max(24, prev.tempC - 1.2);
    return {
      ...prev,
      rpm: Math.max(0, prev.rpm - 260),
      tempC: Number(cooledTemp.toFixed(1)),
      vibrationRms: Number(Math.max(0.2, prev.vibrationRms * 0.6).toFixed(2)),
      pressureBar: 6.1,
      status: 'STOPPED',
      faultMode,
    };
  }

  const targetRpm = 1420 + (loadPct - 50) * -2.2 + Math.sin(seq * 0.8) * 14;
  let vib = 1.6 + (loadPct / 100) * 1.1 + Math.abs(Math.sin(seq * 1.3)) * 0.4;
  let temp = 44 + (loadPct / 100) * 16 + Math.sin(seq * 0.4) * 1.2;
  let pressure = 6.2 + Math.cos(seq * 0.5) * 0.25;

  if (faultMode === 'bearing_wear') vib += 6.2 + Math.abs(Math.sin(seq * 1.9)) * 1.8;
  if (faultMode === 'overheat') temp += 34 + Math.sin(seq * 0.3) * 3;
  if (faultMode === 'pressure_drop') pressure -= 2.8;

  // Compute ISO-inspired health index & estimated RUL
  const vibPenalty = Math.max(0, (vib - 2.8) * 9.5);
  const tempPenalty = Math.max(0, (temp - 62) * 1.8);
  const pressPenalty = Math.max(0, Math.abs(pressure - 6.2) * 10);
  const healthPct = Math.max(8, Math.min(100, Math.round(100 - vibPenalty - tempPenalty - pressPenalty)));
  const estimatedRulHours = Math.max(4, Math.round((healthPct / 100) * (faultMode === 'none' ? 2400 : 120)));

  const status: MachineTelemetry['status'] =
    vib >= 7.1 || temp >= 82 || pressure < 3.8
      ? 'CRITICAL'
      : vib >= 4.5 || temp >= 68 || pressure < 4.5
        ? 'WARNING'
        : 'HEALTHY';

  return {
    rpm: Math.round(targetRpm),
    tempC: Number(temp.toFixed(1)),
    vibrationRms: Number(vib.toFixed(2)),
    pressureBar: Number(Math.max(0, pressure).toFixed(2)),
    healthPct,
    estimatedRulHours,
    status,
    faultMode,
  };
}
