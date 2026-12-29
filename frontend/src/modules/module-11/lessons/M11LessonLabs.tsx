import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Gauge,
  OctagonX,
  Play,
  Square,
  Wrench,
} from 'lucide-react';
import {
  createDefaultPlcState,
  scanPlcCycle,
  stepMachineTelemetry,
  type LadderRung,
  type MachineTelemetry,
  type PlcRuntimeState,
} from '../../../platform/engine/iiotPlcEngine';

interface LabProps {
  onInteracted: () => void;
}

const DEFAULT_RUNGS: LadderRung[] = [
  {
    id: 'r1',
    label: 'Rung 1: Start/Stop Seal-In Motor Latch',
    elements: [
      { id: 'e1', kind: 'NO', address: 'I0.0' },
      { id: 'e2', kind: 'NO', address: 'I0.1' },
      { id: 'e3', kind: 'NO', address: 'I0.3' },
    ],
    branchOrAddress: 'Q0.0',
    coilAddress: 'Q0.0',
  },
  {
    id: 'r2',
    label: 'Rung 2: 2s TON Delay -> Conveyor Run',
    elements: [
      { id: 'e4', kind: 'NO', address: 'Q0.0' },
      { id: 'e5', kind: 'TON', address: 'T0', presetMs: 2000 },
    ],
    coilAddress: 'Q0.1',
  },
];

/* 1. Industrial Sensor Networks (m11-l1) */
export function M11IndustrialSensorsLab({ onInteracted }: LabProps) {
  const [sensors, setSensors] = useState([
    { id: 'vib', name: 'Vibration RMS (ISO 10816)', bus: '4-20 mA', value: '2.1 mm/s', fault: false },
    { id: 'prs', name: 'Pneumatic Pressure', bus: '4-20 mA', value: '6.2 bar', fault: false },
    { id: 'prx', name: 'Inductive Proximity', bus: '24V PNP', value: 'ACTIVE', fault: false },
    { id: 'rtd', name: 'Bearing PT100 RTD', bus: 'RTD 3-wire', value: '51.4 °C', fault: false },
  ]);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {sensors.map((s) => (
        <div key={s.id} className={`rounded-xl border p-3 text-xs ${s.fault ? 'border-red-300 bg-red-50' : 'border-neutral-200 bg-white'}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-neutral-900">{s.name}</span>
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px]">{s.bus}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="font-mono text-base font-bold">{s.fault ? 'WIRE BREAK / FAULT' : s.value}</span>
            <button
              type="button"
              onClick={() => { onInteracted(); setSensors((p) => p.map((x) => (x.id === s.id ? { ...x, fault: !x.fault } : x))); }}
              className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-[11px] font-semibold"
            >
              {s.fault ? 'Clear Fault' : 'Simulate Fault'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* 2. Machine Monitoring Lab (m11-l2) */
export function M11MachineMonitoringLab({ onInteracted }: LabProps) {
  const [running, setRunning] = useState(true);
  const [loadPct, setLoadPct] = useState(60);
  const [faultMode, setFaultMode] = useState<MachineTelemetry['faultMode']>('none');
  const [seq, setSeq] = useState(0);
  const [tel, setTel] = useState<MachineTelemetry>({
    rpm: 1410,
    tempC: 52.0,
    vibrationRms: 2.1,
    pressureBar: 6.2,
    healthPct: 98,
    estimatedRulHours: 2350,
    status: 'HEALTHY',
    faultMode: 'none',
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setSeq((s) => {
        const next = s + 1;
        setTel((prev) => stepMachineTelemetry(prev, running, loadPct, faultMode, next));
        return next;
      });
    }, 900);
    return () => window.clearInterval(id);
  }, [running, loadPct, faultMode]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" onClick={() => { onInteracted(); setRunning((r) => !r); }} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">
          {running ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />} {running ? 'Stop Motor' : 'Start Motor'}
        </button>
        <select value={faultMode} onChange={(e) => { onInteracted(); setFaultMode(e.target.value as MachineTelemetry['faultMode']); }} className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5">
          <option value="none">Fault: None (Healthy)</option>
          <option value="bearing_wear">Inject Bearing Wear</option>
          <option value="overheat">Inject Overheat</option>
          <option value="pressure_drop">Inject Pressure Drop</option>
        </select>
        <label className="ml-auto flex items-center gap-2">
          <span className="text-neutral-500">Load {loadPct}%</span>
          <input type="range" min={10} max={100} value={loadPct} onChange={(e) => { onInteracted(); setLoadPct(Number(e.target.value)); }} className="w-24 accent-neutral-900" />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
        <div className="rounded-xl border border-neutral-200 bg-white p-2.5"><div className="text-[10px] text-neutral-500">RPM</div><div className="font-mono text-lg font-bold">{tel.rpm}</div></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-2.5"><div className="text-[10px] text-neutral-500">Vibration</div><div className="font-mono text-lg font-bold">{tel.vibrationRms} mm/s</div></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-2.5"><div className="text-[10px] text-neutral-500">Temp</div><div className="font-mono text-lg font-bold">{tel.tempC}°C</div></div>
        <div className={`rounded-xl border p-2.5 ${tel.status === 'CRITICAL' ? 'border-red-300 bg-red-50' : tel.status === 'WARNING' ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'}`}>
          <div className="text-[10px] text-neutral-600">Status / Health</div>
          <div className="font-mono text-base font-bold">{tel.status} ({tel.healthPct}%)</div>
        </div>
      </div>
    </div>
  );
}

/* 3. PLC Ladder Logic Studio (m11-l3) */
export function M11PlcFundamentalsLab({ onInteracted }: LabProps) {
  const [plc, setPlc] = useState<PlcRuntimeState>(() => createDefaultPlcState());

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlc((prev) => scanPlcCycle(prev, DEFAULT_RUNGS, 250));
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const setInput = (addr: string, val: boolean) => {
    onInteracted();
    setPlc((prev) => ({ ...prev, inputs: { ...prev.inputs, [addr]: val } }));
  };

  const t0 = plc.timers.T0 ?? { elapsedMs: 0, done: false };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          onMouseDown={() => setInput('I0.0', true)}
          onMouseUp={() => setInput('I0.0', false)}
          onClick={() => { setInput('I0.0', true); window.setTimeout(() => setInput('I0.0', false), 350); }}
          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white"
        >
          Pulse Start (I0.0)
        </button>
        <button
          type="button"
          onClick={() => { setInput('I0.1', false); window.setTimeout(() => setInput('I0.1', true), 400); }}
          className="rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white"
        >
          Press Stop (I0.1 NC)
        </button>
        <button
          type="button"
          onClick={() => setInput('I0.3', !plc.inputs['I0.3'])}
          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${plc.inputs['I0.3'] ? 'border border-red-300 bg-red-50 text-red-900' : 'bg-red-600 text-white'}`}
        >
          <OctagonX className="h-3.5 w-3.5" /> {plc.inputs['I0.3'] ? 'Trigger E-Stop' : 'Reset E-Stop'}
        </button>
        <button
          type="button"
          onClick={() => { setInput('I0.2', true); window.setTimeout(() => setInput('I0.2', false), 300); }}
          className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-semibold"
        >
          Pulse Prox Sensor (I0.2)
        </button>
      </div>

      <div className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-950 p-3 font-mono text-xs text-neutral-200">
        {DEFAULT_RUNGS.map((r) => {
          const hot = plc.energizedRungs.includes(r.id);
          return (
            <div key={r.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${hot ? 'border-emerald-500 bg-emerald-950/40' : 'border-neutral-800 bg-neutral-900'}`}>
              <span className="text-[11px]">{r.label}</span>
              <span className={`font-bold ${hot ? 'text-emerald-400' : 'text-neutral-500'}`}>
                {r.coilAddress}: {hot ? 'ENERGIZED' : 'OPEN'}
              </span>
            </div>
          );
        })}
        <div className="flex flex-wrap justify-between pt-1 text-[11px] text-neutral-400">
          <span>Motor Q0.0: <strong className={plc.outputs['Q0.0'] ? 'text-emerald-400' : ''}>{plc.outputs['Q0.0'] ? 'ON' : 'OFF'}</strong></span>
          <span>TON T0: {t0.elapsedMs}/2000ms</span>
          <span>Conveyor Q0.1: <strong className={plc.outputs['Q0.1'] ? 'text-emerald-400' : ''}>{plc.outputs['Q0.1'] ? 'ON' : 'OFF'}</strong></span>
          <span>Counter C0: <strong className="text-amber-300">{plc.partCount}</strong></span>
        </div>
      </div>
    </div>
  );
}

/* 4. SCADA Simulation Lab (m11-l4) */
export function M11ScadaSimulationLab({ onInteracted }: LabProps) {
  const [plantRunning, setPlantRunning] = useState(false);
  const [alarm, setAlarm] = useState<string | null>(null);
  const [parts, setParts] = useState(124);

  const toggleRun = () => {
    onInteracted();
    setPlantRunning((r) => !r);
    if (!plantRunning) setParts((p) => p + 3);
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3 text-xs">
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-center">
          <Cpu className={`mx-auto h-7 w-7 ${plantRunning ? 'text-emerald-600' : 'text-neutral-400'}`} />
          <div className="mt-1 font-bold">Cell Line 01</div>
          <div className="text-[11px] text-neutral-500">{plantRunning ? 'RUNNING' : 'IDLE'}</div>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-center">
          <Gauge className="mx-auto h-7 w-7 text-neutral-700" />
          <div className="mt-1 font-bold">Shift Output</div>
          <div className="font-mono text-lg font-bold">{parts} units</div>
        </div>
        <div className={`rounded-xl border p-3 text-center ${alarm ? 'border-red-300 bg-red-50' : 'border-emerald-200 bg-emerald-50'}`}>
          {alarm ? <AlertTriangle className="mx-auto h-7 w-7 text-red-600" /> : <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />}
          <div className="mt-1 font-bold">{alarm ? 'ALARM ACTIVE' : 'ALL CLEAR'}</div>
          <div className="text-[10px]">{alarm ?? 'Zero active faults'}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={toggleRun} className="rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">
          {plantRunning ? 'Stop Plant' : 'Start Plant'}
        </button>
        <button type="button" onClick={() => { onInteracted(); setAlarm('HIGH VIBRATION — Bearing #2'); }} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">
          Trigger Alarm
        </button>
        {alarm && (
          <button type="button" onClick={() => { onInteracted(); setAlarm(null); }} className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-900">
            Acknowledge Alarm
          </button>
        )}
      </div>
    </div>
  );
}

/* 5. Predictive Maintenance Lab (m11-l5) */
export function M11PredictiveMaintLab({ onInteracted }: LabProps) {
  const [mode, setMode] = useState<MachineTelemetry['faultMode']>('none');
  const sample = stepMachineTelemetry(
    { rpm: 1420, tempC: 50, vibrationRms: 2.0, pressureBar: 6.2, healthPct: 95, estimatedRulHours: 2200, status: 'HEALTHY', faultMode: 'none' },
    true,
    70,
    mode,
    4
  );

  const rec =
    mode === 'bearing_wear'
      ? 'Schedule bearing replacement within 24h; lubricate & verify shaft alignment.'
      : mode === 'overheat'
        ? 'Inspect cooling fan intake, ambient airflow, and stator current draw.'
        : mode === 'pressure_drop'
          ? 'Check pneumatic supply line leaks and compressor regulator.'
          : 'Continue normal condition-based monitoring.';

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {(['none', 'bearing_wear', 'overheat', 'pressure_drop'] as const).map((m) => (
          <button key={m} type="button" onClick={() => { onInteracted(); setMode(m); }} className={`rounded-lg border px-2.5 py-1 font-semibold capitalize ${mode === m ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 bg-white'}`}>
            {m.replace('_', ' ')}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-2.5"><div className="text-[10px] text-neutral-500">Health Index</div><div className="font-mono text-lg font-bold">{sample.healthPct}%</div></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-2.5"><div className="text-[10px] text-neutral-500">Est. RUL</div><div className="font-mono text-lg font-bold">{sample.estimatedRulHours} hrs</div></div>
        <div className="rounded-xl border border-neutral-200 bg-white p-2.5"><div className="text-[10px] text-neutral-500">ISO Status</div><div className="font-mono text-base font-bold">{sample.status}</div></div>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
        <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-neutral-700" />
        <div><strong>Maintenance Action:</strong> {rec}</div>
      </div>
    </div>
  );
}

/* 6. Industrial Automation Sequence Lab (m11-l6) */
export function M11IndustrialAutoLab({ onInteracted }: LabProps) {
  const stages = ['IDLE', 'FEED PART', 'PROX INSPECT', 'COUNT & SORT', 'COMPLETE'];
  const [stageIdx, setStageIdx] = useState(0);
  const [estop, setEstop] = useState(false);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {stages.map((s, idx) => (
          <div key={s} className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] font-bold ${estop ? 'border-red-300 bg-red-50 text-red-800' : idx === stageIdx ? 'border-neutral-900 bg-neutral-900 text-white' : idx < stageIdx ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-neutral-200 bg-white text-neutral-500'}`}>
            {idx + 1}. {s}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={estop}
          onClick={() => { onInteracted(); setStageIdx((i) => (i + 1) % stages.length); }}
          className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white disabled:opacity-40"
        >
          <Activity className="h-3.5 w-3.5" /> Advance Cycle
        </button>
        <button
          type="button"
          onClick={() => { onInteracted(); setEstop((e) => !e); }}
          className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-semibold ${estop ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}
        >
          <OctagonX className="h-3.5 w-3.5" /> {estop ? 'Reset E-Stop' : 'Emergency Stop'}
        </button>
      </div>
    </div>
  );
}
