import { useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface LabProps {
  onInteracted: () => void;
}

const cardCls = 'rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4';
const btnCls = 'px-3 py-1.5 rounded-lg border border-[#D4D4D4] bg-white text-[12px] font-medium text-[#111] hover:bg-[#F5F5F5] transition cursor-pointer';
const btnDark = 'px-3.5 py-1.5 rounded-lg bg-[#111111] text-white text-[12px] font-medium hover:bg-[#2A2A2A] transition cursor-pointer inline-flex items-center gap-1.5';

/* ── L01: Digital Twin 3-Tier Architecture ── */
export function M17DtArchLab({ onInteracted }: LabProps) {
  const [tier, setTier] = useState<'model' | 'shadow' | 'twin'>('twin');
  const data = {
    model: { link: 'Manual CAD / Offline', dir: 'None', use: 'Static geometry & assembly drawings', arrow: '—' },
    shadow: { link: 'One-way Physical → Virtual', dir: 'Read-only live mirror', use: 'Dashboards, historians & alarms', arrow: '→' },
    twin: { link: 'Bidirectional Physical ⇄ Virtual', dir: 'Closed-loop feedback', use: 'Optimization, setpoint tuning & auto-control', arrow: '⇄' },
  }[tier];
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Digital Model vs Shadow vs True Digital Twin</h4>
      <div className="flex flex-wrap gap-2">
        {(['model', 'shadow', 'twin'] as const).map((t) => (
          <button key={t} onClick={() => { setTier(t); onInteracted(); }} className={tier === t ? btnDark : btnCls}>Digital {t.toUpperCase()}</button>
        ))}
      </div>
      <div className="rounded-lg border border-[#E5E5E5] bg-[#FAFAF8] p-4 flex items-center justify-center gap-6 font-mono text-[12px]">
        <div className="px-4 py-2.5 rounded border border-[#141414] bg-white text-[#111] font-semibold">PHYSICAL ASSET</div>
        <span className="text-xl font-bold text-[#C7A42E]">{data.arrow}</span>
        <div className="px-4 py-2.5 rounded border border-[#0284C7] bg-[#EFF6FF] text-[#1E3A8A] font-semibold">VIRTUAL MODEL</div>
      </div>
      <div className="grid sm:grid-cols-3 gap-2.5 text-[12px]">
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">DATA LINK</span><span className="font-medium text-[#111]">{data.link}</span></div>
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">DIRECTION</span><span className="font-medium text-[#111]">{data.dir}</span></div>
        <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">ENGINEERING USE</span><span className="font-medium text-[#111]">{data.use}</span></div>
      </div>
    </div>
  );
}

/* ── L02: Virtual Asset Parameter Calibration ── */
export function M17VirtualAssetLab({ onInteracted }: LabProps) {
  const [rpm, setRpm] = useState(1450);
  const [loadPct, setLoadPct] = useState(72);
  const estTemp = 28 + loadPct * 0.42 + (rpm / 1800) * 18;
  const estVib = 1.2 + (rpm / 1800) * 1.4 + (loadPct > 85 ? 1.8 : 0.3);
  const tempPct = Math.min(100, (estTemp / 110) * 100);
  const vibPct = Math.min(100, (estVib / 8) * 100);
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Virtual Turbine Twin Baseline Calibration</h4>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px]">
        <label className="block"><span className="font-mono">Rotor Speed: {rpm} RPM</span>
          <input type="range" min={600} max={2200} step={50} value={rpm} onChange={(e) => { setRpm(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-mono">Mechanical Load: {loadPct}%</span>
          <input type="range" min={20} max={100} value={loadPct} onChange={(e) => { setLoadPct(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3 text-[12px] font-mono">
        <div className="p-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] space-y-1.5">
          <div className="flex justify-between"><span>Stator Temp</span><strong>{estTemp.toFixed(1)} °C</strong></div>
          <div className="h-2 rounded-full bg-[#E5E7EB] overflow-hidden"><div className="h-full" style={{ width: `${tempPct}%`, background: estTemp > 82 ? '#DC2626' : estTemp > 70 ? '#D97706' : '#16A34A' }} /></div>
        </div>
        <div className="p-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] space-y-1.5">
          <div className="flex justify-between"><span>Bearing Vib</span><strong>{estVib.toFixed(2)} mm/s</strong></div>
          <div className="h-2 rounded-full bg-[#E5E7EB] overflow-hidden"><div className="h-full" style={{ width: `${vibPct}%`, background: estVib > 4.5 ? '#DC2626' : estVib > 2.8 ? '#D97706' : '#16A34A' }} /></div>
        </div>
      </div>
    </div>
  );
}

/* ── L03: Live Telemetry Sync Drift Checker ── */
export function M17TelemetrySyncLab({ onInteracted }: LabProps) {
  const [latencyMs, setLatencyMs] = useState(45);
  const status = latencyMs <= 80 ? 'SYNCHRONIZED' : latencyMs <= 250 ? 'MINOR DRIFT' : 'STALE TWIN';
  const hz = 1000 / Math.max(10, latencyMs);
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Physical ⇄ Twin Sync Latency & Drift Monitor</h4>
      <label className="block text-[12px]"><span className="font-mono">Round-Trip Sync Latency: {latencyMs} ms</span>
        <input type="range" min={10} max={500} step={10} value={latencyMs} onChange={(e) => { setLatencyMs(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
      </label>
      <div className="grid sm:grid-cols-3 gap-2 font-mono text-[11px]">
        <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Update Rate: <strong>{hz.toFixed(1)} Hz</strong></div>
        <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Phase Lag @ 1800 RPM: <strong>{((latencyMs / 1000) * 30).toFixed(1)} rev</strong></div>
        <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Buffer Mode: <strong>{latencyMs > 250 ? 'Hold Last' : 'Live Stream'}</strong></div>
      </div>
      <div className={`p-3 rounded-lg border text-[12px] font-mono flex items-center gap-2 ${status === 'SYNCHRONIZED' ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]' : status === 'MINOR DRIFT' ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'}`}>
        <Activity className="w-4 h-4" />Sync Status: <strong>{status}</strong>
      </div>
    </div>
  );
}

/* ── L04: Asset Condition Health Index ── */
export function M17ConditionMonLab({ onInteracted }: LabProps) {
  const [vib, setVib] = useState(2.8);
  const [temp, setTemp] = useState(64);
  const health = Math.max(0, Math.round(100 - Math.max(0, vib - 1.5) * 11 - Math.max(0, temp - 45) * 0.9));
  const zone = vib < 1.8 ? 'ISO Zone A (Good)' : vib < 4.5 ? 'ISO Zone B (Acceptable)' : vib < 7.1 ? 'ISO Zone C (Inspect)' : 'ISO Zone D (Trip)';
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Condition Monitoring & Health Index</h4>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px]">
        <label className="block"><span className="font-mono">RMS Vibration: {vib.toFixed(1)} mm/s</span>
          <input type="range" min={0.5} max={9.5} step={0.1} value={vib} onChange={(e) => { setVib(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-mono">Bearing Temp: {temp} °C</span>
          <input type="range" min={30} max={110} value={temp} onChange={(e) => { setTemp(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-3 rounded-full bg-[#EFEFEF] overflow-hidden">
          <div className="h-full transition-all" style={{ width: `${health}%`, background: health >= 70 ? '#16A34A' : health >= 45 ? '#D97706' : '#DC2626' }} />
        </div>
        <span className="font-mono font-semibold text-[13px] text-[#111]">Health: {health}%</span>
      </div>
      <div className="text-[11.5px] font-mono text-[#555]">{zone} · Recommended Action: <strong className="text-[#111]">{health >= 70 ? 'Continue monitoring' : health >= 45 ? 'Schedule maintenance ticket' : 'Controlled derate / stop'}</strong></div>
    </div>
  );
}

/* ── L05: Safe Fault Injection Sandbox ── */
export function M17FaultSimLab({ onInteracted }: LabProps) {
  const [fault, setFault] = useState<'none' | 'overheat' | 'bearing' | 'sensor_loss'>('none');
  const waves = {
    none: 'M 0 32 Q 25 22 50 32 T 100 32 T 150 32 T 200 32 T 250 32 T 300 32',
    overheat: 'M 0 42 Q 60 36 120 26 T 240 12 L 300 10',
    bearing: 'M 0 32 L 22 10 L 38 52 L 62 8 L 80 54 L 110 12 L 132 50 L 164 6 L 190 54 L 222 12 L 246 50 L 278 10 L 300 32',
    sensor_loss: 'M 0 32 Q 25 24 50 32 T 100 32 L 300 32',
  }[fault];
  const msg = {
    none: 'Normal baseline — physical readings match twin predictions within ±1.2%.',
    overheat: 'Thermal Fault: Stator temp jumped +34°C above baseline. Twin triggers cooling boost & derate.',
    bearing: 'Bearing Wear: Vibration spikes 6.8 mm/s @ 145 Hz harmonic. Schedule replacement within 48 hrs.',
    sensor_loss: 'Sensor Dropout: Frozen packet timestamp detected; twin switches to physics estimator fallback.',
  }[fault];
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Digital Twin Fault Injection Rehearsal</h4>
      <div className="flex flex-wrap gap-2">
        {(['none', 'overheat', 'bearing', 'sensor_loss'] as const).map((f) => (
          <button key={f} onClick={() => { setFault(f); onInteracted(); }} className={fault === f ? btnDark : btnCls}>{f.replace('_', ' ').toUpperCase()}</button>
        ))}
      </div>
      <svg viewBox="0 0 300 64" className="w-full h-[64px] rounded-lg border border-[#E5E5E5] bg-[#141619]">
        <line x1="0" y1="32" x2="300" y2="32" stroke="#2D3239" strokeWidth="1" strokeDasharray="3 3" />
        <path d={waves} fill="none" stroke={fault === 'none' ? '#4ADE80' : '#F87171'} strokeWidth="2.2" />
      </svg>
      <div className={`p-3 rounded-lg border text-[12px] flex items-center gap-2 ${fault === 'none' ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'}`}>
        {fault === 'none' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
        <span>{msg}</span>
      </div>
    </div>
  );
}

/* ── L06: Virtual Optimization What-If Lab ── */
export function M17VirtualOptLab({ onInteracted }: LabProps) {
  const [speedPct, setSpeedPct] = useState(85);
  const kwhPerUnit = 0.42 + Math.pow((speedPct - 75) / 45, 2) * 0.25;
  const throughput = Math.round(speedPct * 1.4);
  const pts = [50, 60, 70, 75, 85, 95, 105, 115].map((s) => {
    const k = 0.42 + Math.pow((s - 75) / 45, 2) * 0.25;
    return `${20 + ((s - 50) / 65) * 260},${76 - ((k - 0.38) / 0.32) * 60}`;
  }).join(' ');
  const curX = 20 + ((speedPct - 50) / 65) * 260;
  const curY = 76 - ((kwhPerUnit - 0.38) / 0.32) * 60;
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">What-If Throughput vs Energy Optimization</h4>
      <svg viewBox="0 0 300 90" className="w-full h-[90px] rounded-lg border border-[#E5E5E5] bg-[#FAFAF8]">
        <polyline points={pts} fill="none" stroke="#0284C7" strokeWidth="2.5" />
        <circle cx={curX} cy={curY} r="5.5" fill={speedPct >= 70 && speedPct <= 85 ? '#16A34A' : '#D97706'} stroke="#fff" strokeWidth="2" />
        <text x="20" y="86" fontSize="8" fontFamily="monospace" fill="#666">50%</text>
        <text x="120" y="86" fontSize="8" fontFamily="monospace" fill="#166534">75% OPT</text>
        <text x="262" y="86" fontSize="8" fontFamily="monospace" fill="#666">115%</text>
      </svg>
      <label className="block text-[12px]"><span className="font-mono">Simulated Line Speed: {speedPct}%</span>
        <input type="range" min={50} max={115} value={speedPct} onChange={(e) => { setSpeedPct(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
      </label>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px] font-mono">
        <div className="p-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Output: <strong>{throughput} units/hr</strong></div>
        <div className="p-3 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Energy Cost: <strong>{kwhPerUnit.toFixed(2)} kWh/unit</strong></div>
      </div>
      <div className="text-[12px] text-[#555]">{speedPct >= 70 && speedPct <= 85 ? 'Sweet spot — minimizes energy per produced part before drag/thermal losses climb.' : 'Sub-optimal point — tune closer to 70–85% to cut energy waste.'}</div>
    </div>
  );
}
