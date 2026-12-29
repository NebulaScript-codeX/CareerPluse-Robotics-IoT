import { useState } from 'react';
import { CheckCircle2, Navigation, Radio } from 'lucide-react';

interface LabProps {
  onInteracted: () => void;
}

const cardCls = 'rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4';
const btnCls = 'px-3 py-1.5 rounded-lg border border-[#D4D4D4] bg-white text-[12px] font-medium text-[#111] hover:bg-[#F5F5F5] transition cursor-pointer';
const btnDark = 'px-3.5 py-1.5 rounded-lg bg-[#111111] text-white text-[12px] font-medium hover:bg-[#2A2A2A] transition cursor-pointer inline-flex items-center gap-1.5';

/* ── L01: Multi-Robot Task Allocation ── */
export function M18MultiRobotLab({ onInteracted }: LabProps) {
  const [strategy, setStrategy] = useState<'nearest' | 'battery'>('nearest');
  const bots = [
    { id: 'AMR-01', dist: 5.4, bat: 92, costNearest: 5.4, costWeighted: 5.8 },
    { id: 'AMR-02', dist: 3.1, bat: 41, costNearest: 3.1, costWeighted: 9.0 },
    { id: 'AMR-03', dist: 7.8, bat: 76, costNearest: 7.8, costWeighted: 8.8 },
  ];
  const winnerId = strategy === 'nearest' ? 'AMR-02' : 'AMR-01';
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Multi-Robot Fleet Task Allocator</h4>
      <div className="flex gap-2">
        <button onClick={() => { setStrategy('nearest'); onInteracted(); }} className={strategy === 'nearest' ? btnDark : btnCls}>Nearest Distance</button>
        <button onClick={() => { setStrategy('battery'); onInteracted(); }} className={strategy === 'battery' ? btnDark : btnCls}>Battery-Weighted</button>
      </div>
      <div className="grid sm:grid-cols-3 gap-2.5 text-[11px] font-mono">
        {bots.map((b) => {
          const won = b.id === winnerId;
          return (
            <div key={b.id} className={`p-3 rounded-lg border space-y-1.5 ${won ? 'border-[#16A34A] bg-[#F0FDF4]' : 'border-[#E5E5E5] bg-[#FAFAFA]'}`}>
              <div className="flex justify-between font-semibold text-[#111]"><span>{b.id}</span><span>{won ? 'ASSIGNED' : `${b.dist}m`}</span></div>
              <div className="text-[#555]">Dist: {b.dist} m · SoC: {b.bat}%</div>
              <div className="h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden"><div className="h-full" style={{ width: `${b.bat}%`, background: b.bat < 50 ? '#D97706' : '#16A34A' }} /></div>
            </div>
          );
        })}
      </div>
      <div className="text-[12px] text-[#555]">
        {strategy === 'nearest' ? 'Warning: AMR-02 wins solely by distance despite 41% SoC — risking mid-aisle depletion.' : 'Balanced: AMR-01 wins with 92% SoC while AMR-02 heads to opportunity charging.'}
      </div>
    </div>
  );
}

/* ── L02: Swarm Formation & Separation Lab ── */
export function M18SwarmSimLab({ onInteracted }: LabProps) {
  const [shape, setShape] = useState<'line' | 'wedge' | 'ring'>('wedge');
  const coords: Record<typeof shape, [number, number][]> = {
    line: [[60, 75], [110, 75], [160, 75], [210, 75], [260, 75]],
    wedge: [[160, 35], [118, 72], [202, 72], [80, 112], [240, 112]],
    ring: [[160, 30], [215, 65], [195, 120], [125, 120], [105, 65]],
  };
  const pts = coords[shape];
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h4 className="text-[14px] font-semibold text-[#111]">Decentralized Swarm Formation Controller</h4>
        <div className="flex gap-2">
          {(['line', 'wedge', 'ring'] as const).map((s) => (
            <button key={s} onClick={() => { setShape(s); onInteracted(); }} className={shape === s ? btnDark : btnCls}>{s.toUpperCase()}</button>
          ))}
        </div>
      </div>
      <svg viewBox="0 0 320 148" className="w-full h-[148px] rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">
        {/* UWB mesh lines */}
        {pts.slice(1).map(([cx, cy], idx) => (
          <line key={`l-${idx}`} x1={pts[0][0]} y1={pts[0][1]} x2={cx} y2={cy} stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="3 2" />
        ))}
        {pts.map(([cx, cy], idx) => (
          <g key={idx}>
            <circle cx={cx} cy={cy} r="22" fill="none" stroke="#E5E7EB" strokeDasharray="3 3" />
            <circle cx={cx} cy={cy} r="9" fill={idx === 0 ? '#C7A42E' : '#111827'} />
            <text x={cx} y={cy + 3} textAnchor="middle" fill="#FFFFFF" fontSize="8" fontFamily="monospace">{idx === 0 ? 'L' : `F${idx}`}</text>
          </g>
        ))}
        <text x="10" y="14" fontSize="8.5" fontFamily="monospace" fill="#555">UWB MESH: CONNECTED · MIN SEP: 0.35 m</text>
      </svg>
    </div>
  );
}

/* ── L03: Adaptive Smart City Traffic Node ── */
export function M18SmartCityLab({ onInteracted }: LabProps) {
  const [nsCars, setNsCars] = useState(14);
  const [ewCars, setEwCars] = useState(6);
  const greenNs = Math.round(15 + (nsCars / Math.max(1, nsCars + ewCars)) * 45);
  const greenEw = 75 - greenNs;
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Adaptive V2X Traffic Signal Optimizer</h4>
      <div className="grid sm:grid-cols-2 gap-4 items-center">
        <div className="space-y-3 text-[12px]">
          <label className="block"><span className="font-mono">North-South Queue: {nsCars} vehicles</span>
            <input type="range" min={1} max={30} value={nsCars} onChange={(e) => { setNsCars(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <label className="block"><span className="font-mono">East-West Queue: {ewCars} vehicles</span>
            <input type="range" min={1} max={30} value={ewCars} onChange={(e) => { setEwCars(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#0284C7]" />
          </label>
        </div>
        <div className="space-y-2 text-[11px] font-mono">
          <div>
            <div className="flex justify-between mb-1"><span>N/S Green Phase</span><strong>{greenNs}s</strong></div>
            <div className="h-2.5 rounded-full bg-[#EFEFEF] overflow-hidden"><div className="h-full bg-[#C7A42E]" style={{ width: `${(greenNs / 75) * 100}%` }} /></div>
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>E/W Green Phase</span><strong>{greenEw}s</strong></div>
            <div className="h-2.5 rounded-full bg-[#EFEFEF] overflow-hidden"><div className="h-full bg-[#0284C7]" style={{ width: `${(greenEw / 75) * 100}%` }} /></div>
          </div>
          <div className="text-[#555]">All-Red Safety Interval locked at 4.0 s</div>
        </div>
      </div>
    </div>
  );
}

/* ── L04: Precision Agriculture Irrigation Controller ── */
export function M18PrecisionAgriLab({ onInteracted }: LabProps) {
  const [moisture, setMoisture] = useState(26);
  const [rainProb, setRainProb] = useState(15);
  const openValve = moisture < 35 && rainProb < 50;
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Precision Irrigation Hysteresis Controller</h4>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px]">
        <label className="block"><span className="font-mono">Soil Moisture: {moisture}% VWC</span>
          <input type="range" min={10} max={75} value={moisture} onChange={(e) => { setMoisture(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-mono">Rain Forecast: {rainProb}%</span>
          <input type="range" min={0} max={100} value={rainProb} onChange={(e) => { setRainProb(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#0284C7]" />
        </label>
      </div>
      <div className="space-y-1 font-mono text-[10px]">
        <div className="flex justify-between text-[#555]"><span>DRY (ON &lt; 35%)</span><span>OPTIMAL (35–55%)</span><span>SATURATED</span></div>
        <div className="h-2.5 rounded-full bg-[#EFEFEF] overflow-hidden"><div className="h-full transition-all" style={{ width: `${moisture}%`, background: moisture < 35 ? '#D97706' : moisture < 55 ? '#16A34A' : '#0284C7' }} /></div>
      </div>
      <div className={`p-3 rounded-lg border text-[12px] font-mono ${openValve ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]' : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'}`}>
        Solenoid Valve: <strong>{openValve ? 'OPEN — IRRIGATING (32 L/min)' : rainProb >= 50 ? 'CLOSED — RAIN DELAY ACTIVE' : 'CLOSED — MOISTURE OPTIMAL'}</strong>
      </div>
    </div>
  );
}

/* ── L05: Quadcopter Altitude PID Flight Sim ── */
export function M18DroneSimLab({ onInteracted }: LabProps) {
  const [altTarget, setAltTarget] = useState(18);
  const [wind, setWind] = useState(6);
  const throttle = Math.min(95, Math.round(52 + altTarget * 0.7 + wind * 1.4));
  const estMin = Math.max(8, Math.round(28 - throttle * 0.16));
  const pitchDeg = Math.round(wind * 1.8);
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Autonomous Quadcopter Flight & Endurance</h4>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px]">
        <label className="block"><span className="font-mono">Target Altitude: {altTarget} m</span>
          <input type="range" min={2} max={50} value={altTarget} onChange={(e) => { setAltTarget(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-mono">Crosswind: {wind} m/s</span>
          <input type="range" min={0} max={15} value={wind} onChange={(e) => { setWind(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="grid grid-cols-3 gap-2.5 font-mono text-[11.5px]">
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] flex items-center gap-1.5"><Navigation className="w-3.5 h-3.5 text-[#C7A42E]" />Thr: <strong>{throttle}%</strong></div>
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] flex items-center gap-1.5"><Radio className="w-3.5 h-3.5 text-[#0284C7]" />Time: <strong>{estMin} min</strong></div>
        <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]">Pitch: <strong>-{pitchDeg}°</strong></div>
      </div>
      <div className="h-2 rounded-full bg-[#EFEFEF] overflow-hidden">
        <div className="h-full transition-all" style={{ width: `${throttle}%`, background: throttle > 85 ? '#DC2626' : '#C7A42E' }} />
      </div>
    </div>
  );
}

/* ── L06: Integrated Multi-Domain Autonomy Mission ── */
export function M18IntegratedAutoLab({ onInteracted }: LabProps) {
  const [checks, setChecks] = useState([true, false, false, false]);
  const labels = ['Weather Mast Cleared Wind Limit', 'UAV Completed Field Scan', 'Swarm Rovers Mapped Zone', 'Irrigation Valve Scheduled'];
  const doneCount = checks.filter(Boolean).length;
  const toggle = (idx: number) => { setChecks((prev) => prev.map((v, i) => (i === idx ? !v : v))); onInteracted(); };
  const ready = doneCount === labels.length;
  return (
    <div className={cardCls}>
      <div className="flex justify-between items-center">
        <h4 className="text-[14px] font-semibold text-[#111]">End-to-End Autonomous System Coordination</h4>
        <span className="font-mono text-[11px] text-[#555]">{doneCount}/{labels.length} READY</span>
      </div>
      <div className="h-2 rounded-full bg-[#EFEFEF] overflow-hidden">
        <div className="h-full bg-[#16A34A] transition-all" style={{ width: `${(doneCount / labels.length) * 100}%` }} />
      </div>
      <div className="space-y-2">
        {labels.map((lbl, idx) => (
          <button key={lbl} onClick={() => toggle(idx)} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-[12px] cursor-pointer ${checks[idx] ? 'border-[#16A34A] bg-[#F0FDF4] text-[#166534]' : 'border-[#E5E5E5] bg-[#FAFAFA] text-[#333]'}`}>
            <span>{lbl}</span>
            <span className="font-mono text-[11px]">{checks[idx] ? 'DONE' : 'PENDING'}</span>
          </button>
        ))}
      </div>
      {ready && <div className="text-[12px] text-[#166534] font-medium flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" />Autonomous multi-domain mission synchronized and ready for deployment.</div>}
    </div>
  );
}
