import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DoorOpen,
  Fan,
  KeyRound,
  Lightbulb,
  Lock,
  Plus,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import {
  AUTHORIZED_RFID_CARDS,
  computeAppliancePower,
  detectRuleConflicts,
  evaluateAutomationRules,
  VALID_DOOR_PIN,
  verifyAccessAttempt,
  type AccessEvent,
  type AutomationRule,
  type SmartAppliance,
} from '../../../platform/engine/smartHomeEngine';

interface LabProps {
  onInteracted: () => void;
}

/* 1. Smart Lighting Lab (m10-l1) */
export function M10SmartLightingLab({ onInteracted }: LabProps) {
  const [rooms, setRooms] = useState([
    { id: 'living', name: 'Living Room', on: true, level: 80, watts: 12 },
    { id: 'kitchen', name: 'Kitchen', on: true, level: 100, watts: 15 },
    { id: 'bedroom', name: 'Bedroom', on: false, level: 30, watts: 9 },
    { id: 'entry', name: 'Entryway', on: true, level: 50, watts: 8 },
  ]);

  const applyScene = (scene: 'reading' | 'night' | 'away') => {
    onInteracted();
    setRooms((prev) =>
      prev.map((r) => {
        if (scene === 'away') return { ...r, on: false };
        if (scene === 'night') return { ...r, on: r.id === 'entry' || r.id === 'bedroom', level: 25 };
        return { ...r, on: true, level: r.id === 'living' ? 90 : 60 };
      })
    );
  };

  const totalW = rooms.reduce((s, r) => s + (r.on ? (r.watts * Math.max(0.15, r.level / 100)) : 0), 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(['reading', 'night', 'away'] as const).map((s) => (
            <button key={s} type="button" onClick={() => applyScene(s)} className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-semibold capitalize hover:bg-neutral-50">
              {s} Scene
            </button>
          ))}
        </div>
        <span className="font-mono text-xs font-bold text-neutral-800">Total Lighting: {totalW.toFixed(1)} W</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {rooms.map((r) => (
          <div key={r.id} className={`rounded-xl border p-3 transition ${r.on ? 'border-amber-300 bg-amber-50/40' : 'border-neutral-200 bg-white'}`}>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                <Lightbulb className={`h-4 w-4 ${r.on ? 'text-amber-500' : 'text-neutral-400'}`} /> {r.name}
              </span>
              <button
                type="button"
                onClick={() => { onInteracted(); setRooms((p) => p.map((x) => (x.id === r.id ? { ...x, on: !x.on } : x))); }}
                className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.on ? 'bg-neutral-900 text-white' : 'bg-neutral-200 text-neutral-700'}`}
              >
                {r.on ? 'ON' : 'OFF'}
              </button>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={r.level}
              onChange={(e) => { onInteracted(); const v = Number(e.target.value); setRooms((p) => p.map((x) => (x.id === r.id ? { ...x, level: v } : x))); }}
              className="mt-3 w-full accent-neutral-900"
            />
            <div className="flex justify-between text-[10px] text-neutral-500">
              <span>Dimmer: {r.level}%</span>
              <span>{(r.on ? r.watts * Math.max(0.15, r.level / 100) : 0).toFixed(1)} W</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2. Virtual Appliance Control Lab (m10-l2) */
export function M10ApplianceControlLab({ onInteracted }: LabProps) {
  const [apps, setApps] = useState<SmartAppliance[]>([
    { id: 'fan1', name: 'Ceiling Fan', room: 'living', kind: 'fan', on: true, level: 70, ratedWatts: 75, powerFactor: 0.85, voltageV: 230, kwhUsed: 0.42 },
    { id: 'ac1', name: 'Split AC Unit', room: 'bedroom', kind: 'ac', on: false, level: 100, ratedWatts: 1200, powerFactor: 0.9, voltageV: 230, kwhUsed: 2.1 },
    { id: 'plug1', name: 'Desk Smart Plug', room: 'living', kind: 'plug', on: true, level: 100, ratedWatts: 180, powerFactor: 0.95, voltageV: 230, kwhUsed: 0.65 },
  ]);

  const totals = apps.reduce((acc, a) => {
    const p = computeAppliancePower(a);
    return { watts: acc.watts + p.watts, current: acc.current + p.currentA };
  }, { watts: 0, current: 0 });

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs">
        <div><div className="text-[10px] text-neutral-500">Aggregate Active Power</div><div className="font-mono text-lg font-bold">{totals.watts.toFixed(1)} W</div></div>
        <div><div className="text-[10px] text-neutral-500">Estimated Current (230 V)</div><div className="font-mono text-lg font-bold">{totals.current.toFixed(2)} A</div></div>
      </div>

      <div className="space-y-2">
        {apps.map((a) => {
          const p = computeAppliancePower(a);
          return (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Fan className={`h-4 w-4 ${a.on ? 'text-neutral-900' : 'text-neutral-400'}`} />
                <div>
                  <div className="font-bold">{a.name}</div>
                  <div className="text-[10px] text-neutral-500">PF {a.powerFactor} · {p.watts} W · {p.currentA} A</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {a.kind === 'fan' && (
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={a.level}
                    onChange={(e) => { onInteracted(); const v = Number(e.target.value); setApps((prev) => prev.map((x) => (x.id === a.id ? { ...x, level: v } : x))); }}
                    className="w-24 accent-neutral-900"
                  />
                )}
                <button
                  type="button"
                  onClick={() => { onInteracted(); setApps((prev) => prev.map((x) => (x.id === a.id ? { ...x, on: !x.on } : x))); }}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${a.on ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-700'}`}
                >
                  {a.on ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 3. Motion-Based Automation Lab (m10-l3) */
export function M10MotionAutomationLab({ onInteracted }: LabProps) {
  const [motion, setMotion] = useState(false);
  const [ambientLux, setAmbientLux] = useState(90);
  const [luxCutoff, setLuxCutoff] = useState(150);
  const [absentSec, setAbsentSec] = useState(0);
  const timeoutSec = 30;

  const lightOn = motion ? ambientLux < luxCutoff : absentSec < timeoutSec && ambientLux < luxCutoff;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-neutral-200 bg-white p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold">PIR Motion Sensor</span>
            <button
              type="button"
              onClick={() => {
                onInteracted();
                setMotion((m) => !m);
                setAbsentSec(0);
              }}
              className={`rounded-lg px-3 py-1 font-semibold ${motion ? 'bg-emerald-600 text-white' : 'bg-neutral-200 text-neutral-800'}`}
            >
              {motion ? 'MOTION DETECTED' : 'NO MOTION'}
            </button>
          </div>
          <label className="block">
            <span className="text-[11px] text-neutral-500">Ambient Daylight: {ambientLux} lx (cutoff {luxCutoff} lx)</span>
            <input type="range" min={10} max={500} value={ambientLux} onChange={(e) => { onInteracted(); setAmbientLux(Number(e.target.value)); }} className="w-full accent-neutral-900" />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500">Inactivity Elapsed: {absentSec}s / {timeoutSec}s timeout</span>
            <input type="range" min={0} max={60} value={absentSec} onChange={(e) => { onInteracted(); setAbsentSec(Number(e.target.value)); }} className="w-full accent-neutral-900" />
          </label>
          <label className="block">
            <span className="text-[11px] text-neutral-500">Lux Gate Threshold: {luxCutoff} lx</span>
            <input type="range" min={50} max={350} value={luxCutoff} onChange={(e) => { onInteracted(); setLuxCutoff(Number(e.target.value)); }} className="w-full accent-neutral-900" />
          </label>
        </div>

        <div className={`flex flex-col items-center justify-center rounded-xl border p-4 text-center ${lightOn ? 'border-amber-300 bg-amber-50' : 'border-neutral-200 bg-neutral-50'}`}>
          <Lightbulb className={`h-10 w-10 ${lightOn ? 'text-amber-500' : 'text-neutral-400'}`} />
          <div className="mt-2 text-sm font-bold text-neutral-900">Hallway Lamp: {lightOn ? 'ILLUMINATED' : 'OFF'}</div>
          <div className="mt-1 text-[11px] text-neutral-600">
            {ambientLux >= luxCutoff
              ? 'Suppressed by daylight gating (lux >= threshold).'
              : motion
                ? 'Triggered by active motion in low light.'
                : absentSec < timeoutSec
                  ? 'Held ON within inactivity timeout window.'
                  : 'Timeout expired -> Auto-OFF.'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 4. Access Control Lab (m10-l4) */
export function M10AccessControlLab({ onInteracted }: LabProps) {
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [events, setEvents] = useState<AccessEvent[]>([]);

  const attempt = (method: 'RFID' | 'PIN', cred: string) => {
    onInteracted();
    const ev = verifyAccessAttempt(method, cred);
    setEvents((p) => [ev, ...p].slice(0, 6));
    setUnlocked(ev.result === 'ALLOWED');
  };

  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-neutral-200 bg-white p-3 text-xs">
          <div className="font-bold text-neutral-900">Test RFID Badges &amp; PIN</div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(AUTHORIZED_RFID_CARDS).map(([uid, name]) => (
              <button key={uid} type="button" onClick={() => attempt('RFID', uid)} className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900">
                Scan {name}
              </button>
            ))}
            <button type="button" onClick={() => attempt('RFID', 'FF:00:99:11')} className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-900">
              Scan Unknown Badge
            </button>
          </div>
          <div className="flex gap-1.5 pt-1">
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder={`PIN (valid: ${VALID_DOOR_PIN})`}
              className="flex-1 rounded-lg border border-neutral-300 px-2.5 py-1 font-mono"
            />
            <button type="button" onClick={() => attempt('PIN', pin)} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1 font-semibold text-white">
              <KeyRound className="h-3.5 w-3.5" /> Submit
            </button>
          </div>
        </div>

        <div className={`flex flex-col items-center justify-center rounded-xl border p-4 ${unlocked ? 'border-emerald-300 bg-emerald-50' : 'border-neutral-200 bg-neutral-50'}`}>
          {unlocked ? <DoorOpen className="h-10 w-10 text-emerald-700" /> : <Lock className="h-10 w-10 text-neutral-600" />}
          <div className="mt-2 text-sm font-bold">{unlocked ? 'DOOR UNLOCKED' : 'DOOR LOCKED'}</div>
          {unlocked && (
            <button type="button" onClick={() => setUnlocked(false)} className="mt-2 rounded bg-neutral-900 px-2.5 py-1 text-[11px] font-semibold text-white">
              Re-lock
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1">
        {events.map((ev) => (
          <div key={ev.id} className="flex items-center justify-between rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-[11px]">
            <span><strong>{ev.method}</strong> · {ev.actor} ({ev.credential})</span>
            <span className={`font-bold ${ev.result === 'ALLOWED' ? 'text-emerald-700' : 'text-red-700'}`}>{ev.result}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 5. Energy Monitoring Lab (m10-l5) */
export function M10EnergyMonitoringLab({ onInteracted }: LabProps) {
  const [hoursPerDay, setHoursPerDay] = useState(5);
  const [tariff, setTariff] = useState(0.16);
  const [loads, setLoads] = useState([
    { id: 'ac', name: 'Split AC (1200W)', watts: 1200, on: true },
    { id: 'plug', name: 'Workstation (180W)', watts: 180, on: true },
    { id: 'bulb', name: 'LED Group (48W)', watts: 48, on: false },
  ]);

  const totalW = loads.reduce((s, l) => s + (l.on ? l.watts : 0), 0);
  const dailyKwh = (totalW / 1000) * hoursPerDay;
  const monthlyCost = dailyKwh * 30 * tariff;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-center text-xs">
        <div><div className="text-[10px] text-neutral-500">Live Load</div><div className="font-mono text-lg font-bold">{totalW} W</div></div>
        <div><div className="text-[10px] text-neutral-500">Daily Energy</div><div className="font-mono text-lg font-bold">{dailyKwh.toFixed(2)} kWh</div></div>
        <div><div className="text-[10px] text-neutral-500">Est. Monthly</div><div className="font-mono text-lg font-bold text-amber-800">${monthlyCost.toFixed(2)}</div></div>
      </div>

      <div className="flex flex-wrap gap-2">
        {loads.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => { onInteracted(); setLoads((p) => p.map((x) => (x.id === l.id ? { ...x, on: !x.on } : x))); }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${l.on ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 bg-white text-neutral-700'}`}
          >
            <Zap className="h-3.5 w-3.5" /> {l.name}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 text-xs">
        <label>
          <span className="text-neutral-500">Runtime: {hoursPerDay} hrs/day</span>
          <input type="range" min={1} max={24} value={hoursPerDay} onChange={(e) => { onInteracted(); setHoursPerDay(Number(e.target.value)); }} className="w-full accent-neutral-900" />
        </label>
        <label>
          <span className="text-neutral-500">Tariff: ${tariff.toFixed(2)} / kWh</span>
          <input type="range" min={0.05} max={0.5} step={0.01} value={tariff} onChange={(e) => { onInteracted(); setTariff(Number(e.target.value)); }} className="w-full accent-neutral-900" />
        </label>
      </div>
    </div>
  );
}

/* 6. Automation Rules Lab (m10-l6) */
export function M10AutomationRulesLab({ onInteracted }: LabProps) {
  const [rules, setRules] = useState<AutomationRule[]>([
    { id: 'r1', name: 'Motion Welcome', priority: 10, enabled: true, trigger: 'occupancy_detected', condition: 'ambient_low', targetApplianceId: 'bulb-1', action: 'TURN_ON' },
    { id: 'r2', name: 'Conflict Demo (Off)', priority: 5, enabled: true, trigger: 'occupancy_detected', condition: 'ambient_low', targetApplianceId: 'bulb-1', action: 'TURN_OFF' },
  ]);
  const [evalLog, setEvalLog] = useState<string[]>([]);

  const conflicts = useMemo(() => detectRuleConflicts(rules), [rules]);

  const simulate = () => {
    onInteracted();
    const res = evaluateAutomationRules(
      rules,
      [{ id: 'bulb-1', name: 'Living Light', room: 'living', kind: 'light', on: false, level: 80, ratedWatts: 12, powerFactor: 0.95, voltageV: 230, kwhUsed: 0 }],
      { occupancy: true, absentForSec: 0, timeoutSec: 30, ambientLux: 80, tempC: 28, nightMode: true, doorUnlocked: false }
    );
    setEvalLog(res.firedRules);
  };

  return (
    <div className="space-y-3">
      {conflicts.length > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <strong>Conflict Detected ({conflicts.length}):</strong> {conflicts[0].reason}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4" /> Zero rule conflicts detected.
        </div>
      )}

      <div className="space-y-2">
        {rules.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs">
            <div>
              <div className="font-bold">{r.name} (P{r.priority})</div>
              <div className="text-[10px] text-neutral-500">IF {r.trigger} AND {r.condition} -&gt; {r.action}</div>
            </div>
            <button
              type="button"
              onClick={() => { onInteracted(); setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x))); }}
              className={`rounded px-2.5 py-1 text-[10px] font-bold ${r.enabled ? 'bg-neutral-900 text-white' : 'bg-neutral-200 text-neutral-600'}`}
            >
              {r.enabled ? 'ENABLED' : 'DISABLED'}
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={simulate} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white">
          <AlertTriangle className="h-3.5 w-3.5" /> Evaluate Rules
        </button>
        <button
          type="button"
          onClick={() => {
            onInteracted();
            setRules((p) => [
              ...p,
              { id: `r-${p.length + 1}`, name: 'Cool Room', priority: 8, enabled: true, trigger: 'temp_high', condition: 'always', targetApplianceId: 'bulb-1', action: 'DIM_50' },
            ]);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <Plus className="h-3.5 w-3.5" /> Add Rule
        </button>
      </div>

      {evalLog.length > 0 && (
        <div className="rounded-xl bg-neutral-950 p-2.5 font-mono text-[11px] text-neutral-200">
          {evalLog.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      )}
    </div>
  );
}
