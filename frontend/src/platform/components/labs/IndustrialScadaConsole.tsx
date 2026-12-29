import { useEffect, useState } from 'react';
import { Cpu, OctagonX, Play, Square, X } from 'lucide-react';
import {
  createDefaultPlcState,
  scanPlcCycle,
  stepMachineTelemetry,
  type LadderRung,
  type MachineTelemetry,
  type PlcRuntimeState,
} from '../../engine/iiotPlcEngine';

interface IndustrialScadaConsoleProps {
  labId: string;
  onClose?: () => void;
}

const RUNGS: LadderRung[] = [
  {
    id: 'r1',
    label: 'Rung 1: Start/Stop Latch -> Motor Q0.0',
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
    label: 'Rung 2: TON T0 (2s) -> Conveyor Q0.1',
    elements: [
      { id: 'e4', kind: 'NO', address: 'Q0.0' },
      { id: 'e5', kind: 'TON', address: 'T0', presetMs: 2000 },
    ],
    coilAddress: 'Q0.1',
  },
];

export function IndustrialScadaConsole({ labId, onClose }: IndustrialScadaConsoleProps) {
  const [tab, setTab] = useState<'plc' | 'telemetry'>(labId === 'm11-lab-02' ? 'plc' : 'telemetry');
  const [plc, setPlc] = useState<PlcRuntimeState>(() => createDefaultPlcState());
  const [running, setRunning] = useState(true);
  const [faultMode, setFaultMode] = useState<MachineTelemetry['faultMode']>('none');
  const [seq, setSeq] = useState(0);
  const [tel, setTel] = useState<MachineTelemetry>({
    rpm: 1420,
    tempC: 50,
    vibrationRms: 2.1,
    pressureBar: 6.2,
    healthPct: 97,
    estimatedRulHours: 2300,
    status: 'HEALTHY',
    faultMode: 'none',
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlc((prev) => scanPlcCycle(prev, RUNGS, 300));
      setSeq((s) => {
        const next = s + 1;
        setTel((prev) => stepMachineTelemetry(prev, running, 65, faultMode, next));
        return next;
      });
    }, 300);
    return () => window.clearInterval(id);
  }, [running, faultMode]);

  const setInput = (addr: string, val: boolean) => {
    setPlc((p) => ({ ...p, inputs: { ...p.inputs, [addr]: val } }));
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-neutral-900" />
          <span className="text-xs font-bold text-neutral-900">Industrial SCADA &amp; PLC Console</span>
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600">{labId}</span>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-neutral-100" aria-label="Close console">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-neutral-100 px-4 py-2 text-xs">
        <button type="button" onClick={() => setTab('telemetry')} className={`rounded-lg px-2.5 py-1 font-semibold ${tab === 'telemetry' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
          Machine Health
        </button>
        <button type="button" onClick={() => setTab('plc')} className={`rounded-lg px-2.5 py-1 font-semibold ${tab === 'plc' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
          PLC Ladder
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 text-xs">
        {tab === 'telemetry' ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">
                {running ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />} {running ? 'Stop' : 'Start'}
              </button>
              <select value={faultMode} onChange={(e) => setFaultMode(e.target.value as MachineTelemetry['faultMode'])} className="rounded-lg border border-neutral-300 px-2.5 py-1.5">
                <option value="none">Healthy</option>
                <option value="bearing_wear">Bearing Wear</option>
                <option value="overheat">Overheat</option>
                <option value="pressure_drop">Pressure Drop</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-neutral-200 p-2.5"><div className="text-[10px] text-neutral-500">RPM</div><div className="font-mono text-lg font-bold">{tel.rpm}</div></div>
              <div className="rounded-xl border border-neutral-200 p-2.5"><div className="text-[10px] text-neutral-500">Vib RMS</div><div className="font-mono text-lg font-bold">{tel.vibrationRms} mm/s</div></div>
              <div className="rounded-xl border border-neutral-200 p-2.5"><div className="text-[10px] text-neutral-500">Temp / Pressure</div><div className="font-mono text-base font-bold">{tel.tempC}°C · {tel.pressureBar} bar</div></div>
              <div className={`rounded-xl border p-2.5 ${tel.status === 'CRITICAL' ? 'border-red-300 bg-red-50' : tel.status === 'WARNING' ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'}`}>
                <div className="text-[10px] text-neutral-600">ISO Status / RUL</div>
                <div className="font-mono text-sm font-bold">{tel.status} · {tel.estimatedRulHours}h</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setInput('I0.0', true); window.setTimeout(() => setInput('I0.0', false), 350); }} className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white">Start I0.0</button>
              <button type="button" onClick={() => { setInput('I0.1', false); window.setTimeout(() => setInput('I0.1', true), 400); }} className="rounded-lg bg-neutral-900 px-3 py-1 font-semibold text-white">Stop I0.1</button>
              <button type="button" onClick={() => setInput('I0.3', !plc.inputs['I0.3'])} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1 font-semibold text-white">
                <OctagonX className="h-3.5 w-3.5" /> {plc.inputs['I0.3'] ? 'E-Stop' : 'Reset'}
              </button>
              <button type="button" onClick={() => { setInput('I0.2', true); window.setTimeout(() => setInput('I0.2', false), 350); }} className="rounded-lg border border-neutral-300 px-3 py-1 font-semibold">Prox I0.2</button>
            </div>
            <div className="space-y-2 rounded-xl bg-neutral-950 p-3 font-mono text-[11px] text-neutral-200">
              {RUNGS.map((r) => (
                <div key={r.id} className="flex justify-between">
                  <span>{r.label}</span>
                  <span className={plc.energizedRungs.includes(r.id) ? 'font-bold text-emerald-400' : 'text-neutral-500'}>
                    {plc.energizedRungs.includes(r.id) ? 'ON' : 'OFF'}
                  </span>
                </div>
              ))}
              <div className="border-t border-neutral-800 pt-2 text-amber-300">Part Counter C0: {plc.partCount}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
