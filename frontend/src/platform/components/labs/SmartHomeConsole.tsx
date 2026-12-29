import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  DoorOpen,
  KeyRound,
  Lightbulb,
  Lock,
  ShieldAlert,
  X,
  Zap,
} from 'lucide-react';
import {
  AUTHORIZED_RFID_CARDS,
  computeAppliancePower,
  detectRuleConflicts,
  VALID_DOOR_PIN,
  verifyAccessAttempt,
  type AccessEvent,
  type AutomationRule,
  type SmartAppliance,
} from '../../engine/smartHomeEngine';

interface SmartHomeConsoleProps {
  labId: string;
  onClose?: () => void;
}

export function SmartHomeConsole({ labId, onClose }: SmartHomeConsoleProps) {
  const [tab, setTab] = useState<'devices' | 'access' | 'rules'>(
    labId === 'm10-lab-02' ? 'rules' : 'devices'
  );
  const [apps, setApps] = useState<SmartAppliance[]>([
    { id: 'b1', name: 'Living Bulb', room: 'living', kind: 'light', on: true, level: 80, ratedWatts: 12, powerFactor: 0.95, voltageV: 230, kwhUsed: 0.14 },
    { id: 'f1', name: 'Ceiling Fan', room: 'living', kind: 'fan', on: true, level: 70, ratedWatts: 75, powerFactor: 0.85, voltageV: 230, kwhUsed: 0.42 },
    { id: 'ac1', name: 'Split AC Unit', room: 'bedroom', kind: 'ac', on: false, level: 100, ratedWatts: 1200, powerFactor: 0.9, voltageV: 230, kwhUsed: 1.8 },
    { id: 'p1', name: 'Smart Plug', room: 'kitchen', kind: 'plug', on: true, level: 100, ratedWatts: 180, powerFactor: 0.94, voltageV: 230, kwhUsed: 0.6 },
  ]);
  const [pin, setPin] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [accessEvents, setAccessEvents] = useState<AccessEvent[]>([]);
  const [rules, setRules] = useState<AutomationRule[]>([
    { id: 'r1', name: 'Night Entry Welcome', priority: 10, enabled: true, trigger: 'occupancy_detected', condition: 'ambient_low', targetApplianceId: 'b1', action: 'TURN_ON' },
    { id: 'r2', name: 'Peak Cooling Rule', priority: 8, enabled: true, trigger: 'temp_high', condition: 'temp_above_26', targetApplianceId: 'ac1', action: 'TURN_ON' },
  ]);

  const totals = apps.reduce((acc, a) => {
    const p = computeAppliancePower(a);
    return { w: acc.w + p.watts, a: acc.a + p.currentA };
  }, { w: 0, a: 0 });
  const conflicts = useMemo(() => detectRuleConflicts(rules), [rules]);

  const testAccess = (method: 'RFID' | 'PIN', cred: string) => {
    const ev = verifyAccessAttempt(method, cred);
    setAccessEvents((p) => [ev, ...p].slice(0, 8));
    setUnlocked(ev.result === 'ALLOWED');
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-amber-500" />
          <span className="text-xs font-bold text-neutral-900">Smart Home Console</span>
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600">{labId}</span>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-neutral-100" aria-label="Close console">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-neutral-100 px-4 py-2 text-xs">
        {(['devices', 'access', 'rules'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-lg px-2.5 py-1 font-semibold capitalize ${tab === k ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
            {k}
          </button>
        ))}
        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] font-bold">
          <Zap className="h-3.5 w-3.5 text-amber-500" /> {totals.w.toFixed(0)} W ({totals.a.toFixed(2)} A)
        </span>
      </div>

      <div className="flex-1 overflow-auto p-4 text-xs">
        {tab === 'devices' && (
          <div className="space-y-2">
            {apps.map((a) => {
              const p = computeAppliancePower(a);
              return (
                <div key={a.id} className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2">
                  <div>
                    <div className="font-bold">{a.name}</div>
                    <div className="text-[10px] text-neutral-500 capitalize">{a.room} · {p.watts} W · PF {a.powerFactor}</div>
                  </div>
                  <button type="button" onClick={() => setApps((prev) => prev.map((x) => (x.id === a.id ? { ...x, on: !x.on } : x)))} className={`rounded-lg px-2.5 py-1 font-semibold ${a.on ? 'bg-neutral-900 text-white' : 'bg-neutral-200 text-neutral-700'}`}>
                    {a.on ? 'ON' : 'OFF'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'access' && (
          <div className="space-y-3">
            <div className={`flex items-center gap-2 rounded-xl border p-3 font-bold ${unlocked ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-neutral-200 bg-neutral-50'}`}>
              {unlocked ? <DoorOpen className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              <span>{unlocked ? 'ENTRY UNLOCKED' : 'ENTRY LOCKED'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(AUTHORIZED_RFID_CARDS).map(([uid, name]) => (
                <button key={uid} type="button" onClick={() => testAccess('RFID', uid)} className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-900">
                  {name}
                </button>
              ))}
              <button type="button" onClick={() => testAccess('RFID', 'DE:AD:BE:EF')} className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-900">
                Unknown Card
              </button>
            </div>
            <div className="flex gap-1.5">
              <input value={pin} onChange={(e) => setPin(e.target.value)} placeholder={`PIN (${VALID_DOOR_PIN})`} className="flex-1 rounded-lg border border-neutral-300 px-2.5 py-1 font-mono" />
              <button type="button" onClick={() => testAccess('PIN', pin)} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1 font-semibold text-white">
                <KeyRound className="h-3.5 w-3.5" /> Test
              </button>
            </div>
            <div className="space-y-1">
              {accessEvents.map((e) => (
                <div key={e.id} className="flex justify-between rounded border border-neutral-200 px-2.5 py-1 text-[11px]">
                  <span>{e.method}: {e.actor}</span>
                  <span className={e.result === 'ALLOWED' ? 'font-bold text-emerald-700' : 'font-bold text-red-700'}>{e.result}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'rules' && (
          <div className="space-y-2">
            {conflicts.length > 0 ? (
              <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-amber-950">
                <ShieldAlert className="h-4 w-4 shrink-0" /> {conflicts.length} conflict detected!
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-900">
                <CheckCircle2 className="h-4 w-4" /> All rules conflict-free.
              </div>
            )}
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border border-neutral-200 px-3 py-2">
                <div>
                  <div className="font-bold">{r.name}</div>
                  <div className="text-[10px] text-neutral-500">IF {r.trigger} AND {r.condition} -&gt; {r.action}</div>
                </div>
                <button type="button" onClick={() => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))} className={`rounded px-2 py-0.5 text-[10px] font-bold ${r.enabled ? 'bg-neutral-900 text-white' : 'bg-neutral-200'}`}>
                  {r.enabled ? 'ON' : 'OFF'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
