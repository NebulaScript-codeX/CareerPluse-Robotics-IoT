import { useState } from 'react';
import { CheckCircle2, Play, ShieldAlert } from 'lucide-react';

interface LabProps {
  onInteracted: () => void;
}

const cardCls = 'rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4';
const btnCls = 'px-3 py-1.5 rounded-lg border border-[#D4D4D4] bg-white text-[12px] font-medium text-[#111] hover:bg-[#F5F5F5] transition cursor-pointer';
const btnDark = 'px-3.5 py-1.5 rounded-lg bg-[#111111] text-white text-[12px] font-medium hover:bg-[#2A2A2A] transition cursor-pointer inline-flex items-center gap-1.5';

/* ── L01: Robot Arm Waypoint Program Sequencer ── */
export function M16ArmProgramLab({ onInteracted }: LabProps) {
  const [step, setStep] = useState(0);
  const wps = [
    { name: 'HOME', pose: 'J=[0, -25, 65, 0, 50, 0]', mode: 'MOVEJ', x: 110, y: 78, vac: false },
    { name: 'APPROACH_PICK', pose: 'X=420 Y=-180 Z=260', mode: 'MOVEJ', x: 56, y: 66, vac: false },
    { name: 'PICK_PART', pose: 'X=420 Y=-180 Z=120 · VAC=ON', mode: 'MOVEL', x: 56, y: 108, vac: true },
    { name: 'LIFT_CLEAR', pose: 'X=420 Y=-180 Z=310', mode: 'MOVEL', x: 56, y: 48, vac: true },
    { name: 'PLACE_PALLET', pose: 'X=510 Y=210 Z=130 · VAC=OFF', mode: 'MOVEL', x: 248, y: 104, vac: false },
  ];
  const cur = wps[step];
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div>
          <h4 className="text-[14px] font-semibold text-[#111]">Teach-Pendant Waypoint Program</h4>
          <p className="text-[11.5px] text-[#666]">Watch the 6-axis TCP move cleanly through approach, lift, and pallet drop waypoints.</p>
        </div>
        <button onClick={() => { setStep((s) => (s + 1) % wps.length); onInteracted(); }} className={btnDark}>
          <Play className="w-3.5 h-3.5" />Step Next Waypoint
        </button>
      </div>
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <svg viewBox="0 0 300 140" className="w-full h-[148px] rounded-lg border border-[#E5E5E5] bg-[#FAFAF8]">
          {/* Floor & fixtures */}
          <line x1="12" y1="120" x2="288" y2="120" stroke="#BDBDB6" strokeWidth="2" />
          <rect x="34" y="108" width="44" height="12" fill="#DC2626" opacity="0.22" stroke="#DC2626" rx="2" />
          <text x="56" y="133" textAnchor="middle" fontSize="8" fill="#555" fontFamily="monospace">PICK BAY</text>
          <rect x="224" y="108" width="48" height="12" fill="#0284C7" opacity="0.22" stroke="#0284C7" rx="2" />
          <text x="248" y="133" textAnchor="middle" fontSize="8" fill="#555" fontFamily="monospace">PALLET</text>
          {/* Path preview */}
          <polyline points={wps.map((w) => `${w.x},${w.y}`).join(' ')} fill="none" stroke="#D4D4D4" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Pedestal + 2-link arm preview */}
          <rect x="136" y="96" width="28" height="24" fill="#141414" rx="2" />
          <line x1="150" y1="96" x2={(150 + cur.x) / 2} y2={Math.min(72, (96 + cur.y) / 2 - 22)} stroke="#C7A42E" strokeWidth="7" strokeLinecap="round" />
          <line x1={(150 + cur.x) / 2} y1={Math.min(72, (96 + cur.y) / 2 - 22)} x2={cur.x} y2={cur.y} stroke="#141414" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx={(150 + cur.x) / 2} cy={Math.min(72, (96 + cur.y) / 2 - 22)} r="4" fill="#fff" stroke="#141414" strokeWidth="2" />
          <circle cx={cur.x} cy={cur.y} r="6" fill={cur.vac ? '#0284C7' : '#C7A42E'} stroke="#111" strokeWidth="1.5" />
          <text x="12" y="16" fontSize="9" fontFamily="monospace" fill="#111">MODE: {cur.mode} · VAC: {cur.vac ? 'ON (-62 kPa)' : 'OFF'}</text>
        </svg>
        <div className="space-y-1.5 font-mono text-[11px]">
          {wps.map((w, idx) => (
            <button key={w.name} onClick={() => { setStep(idx); onInteracted(); }} className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left cursor-pointer ${step === idx ? 'border-[#C7A42E] bg-[#FFFBEB] text-[#111]' : 'border-[#E5E5E5] bg-[#FAFAFA] text-[#555]'}`}>
              <span>{idx + 1}. {w.mode} <strong className="ml-1">{w.name}</strong></span>
              <span className="truncate ml-2">{w.pose.split(' · ')[0]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── L02: Joint vs Linear Motion Explorer ── */
export function M16JointMotionLab({ onInteracted }: LabProps) {
  const [speed, setSpeed] = useState(60);
  const [mode, setMode] = useState<'ptp' | 'lin'>('lin');
  const cycleSec = mode === 'ptp' ? 2.4 * (100 / speed) : 3.6 * (100 / speed);
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">MOVEJ (PTP) vs MOVEL (Cartesian Linear)</h4>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => { setMode('ptp'); onInteracted(); }} className={mode === 'ptp' ? btnDark : btnCls}>MOVEJ (Fast Arc)</button>
        <button onClick={() => { setMode('lin'); onInteracted(); }} className={mode === 'lin' ? btnDark : btnCls}>MOVEL (Straight Line)</button>
      </div>
      <div className="grid md:grid-cols-2 gap-4 items-center">
        <svg viewBox="0 0 280 120" className="w-full h-[126px] rounded-lg border border-[#E5E5E5] bg-[#FAFAF8]">
          {/* Fixture clamp obstacle */}
          <rect x="122" y="54" width="36" height="58" fill="#FEE2E2" stroke="#DC2626" strokeWidth="1.5" rx="2" />
          <text x="140" y="88" textAnchor="middle" fontSize="8" fill="#991B1B" fontFamily="monospace">CLAMP</text>
          <path d="M 38 78 Q 140 12 242 78" fill="none" stroke={mode === 'ptp' ? '#D97706' : '#E5E7EB'} strokeWidth={mode === 'ptp' ? 3 : 1.5} strokeDasharray={mode === 'ptp' ? '' : '4 3'} />
          <line x1="38" y1="78" x2="242" y2="78" stroke={mode === 'lin' ? '#16A34A' : '#E5E7EB'} strokeWidth={mode === 'lin' ? 3 : 1.5} />
          <circle cx="38" cy="78" r="5" fill="#141414" />
          <circle cx="242" cy="78" r="5" fill="#0284C7" />
          <text x="38" y="96" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#555">P1</text>
          <text x="242" y="96" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#555">P2</text>
          <text x="12" y="16" fontSize="9" fontFamily="monospace" fill="#111">{mode === 'ptp' ? 'Arc clears top but varies TCP speed' : 'Straight TCP vector — watch clamps!'}</text>
        </svg>
        <div className="space-y-3 text-[12px]">
          <label className="block"><span className="font-mono">Speed Override: {speed}%</span>
            <input type="range" min={20} max={100} value={speed} onChange={(e) => { setSpeed(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">CYCLE TIME</span><span className="font-mono font-semibold text-[#111]">{cycleSec.toFixed(2)} s</span></div>
            <div className="p-2.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5]"><span className="text-[10px] font-mono text-[#777] block">PEAK TCP</span><span className="font-mono font-semibold text-[#111]">{Math.round(speed * (mode === 'ptp' ? 18 : 11))} mm/s</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── L03: Pick-and-Place Vacuum Sequencer ── */
export function M16PickPlaceLab({ onInteracted }: LabProps) {
  const [vacOn, setVacOn] = useState(false);
  const [pallet, setPallet] = useState(0);
  const cycle = () => {
    setVacOn(true);
    setPallet((p) => (p >= 6 ? 1 : p + 1));
    onInteracted();
  };
  return (
    <div className={cardCls}>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h4 className="text-[14px] font-semibold text-[#111]">Vacuum EOAT Pick-and-Place Cell</h4>
        <div className="flex gap-2">
          <button onClick={() => { setVacOn((v) => !v); onInteracted(); }} className={btnCls}>Vacuum: {vacOn ? 'ON (-62 kPa)' : 'OFF'}</button>
          <button onClick={cycle} className={btnDark}>Execute Place Cycle</button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3, 4, 5, 6].map((slot) => (
          <div key={slot} className={`h-12 rounded-lg border flex items-center justify-center font-mono text-[11px] ${slot <= pallet ? 'border-[#C7A42E] bg-[#FFFBEB] text-[#92400E] font-semibold' : 'border-dashed border-[#D4D4D4] text-[#999]'}`}>
            {slot <= pallet ? `BOX #${slot}` : `SLOT ${slot}`}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 font-mono text-[11px]">
        <span>Pressure Switch: <strong className={vacOn ? 'text-[#166534]' : 'text-[#555]'}>{vacOn ? 'SEAL OK (-62 kPa)' : 'VENTED (0 kPa)'}</strong></span>
        <span>Pallet Fill: <strong>{pallet}/6 ({Math.round((pallet / 6) * 100)}%)</strong></span>
      </div>
    </div>
  );
}

/* ── L04: Conveyor Line Tracking Sync ── */
export function M16ConveyorAutoLab({ onInteracted }: LabProps) {
  const [belt, setBelt] = useState(0.45);
  const syncOk = belt <= 0.65;
  const windowSec = 0.8 / belt;
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Conveyor Tracking Synchronization</h4>
      <div className="grid sm:grid-cols-2 gap-4 items-center">
        <div className="space-y-3 text-[12px]">
          <label className="block"><span className="font-mono">Belt Speed: {belt.toFixed(2)} m/s</span>
            <input type="range" min={0.1} max={1.0} step={0.05} value={belt} onChange={(e) => { setBelt(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Window: <strong>{windowSec.toFixed(2)} s</strong></div>
            <div className="p-2.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">Encoder: <strong>{Math.round(belt * 4800)} Hz</strong></div>
          </div>
        </div>
        <div className={`p-3.5 rounded-lg border text-[12px] ${syncOk ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'}`}>
          {syncOk
            ? `Tracking locked — arm matches ${(belt * 100).toFixed(0)} cm/s inside 1.1 m reach window (${windowSec.toFixed(2)} s pickup window).`
            : `Over-speed fault — belt (${belt.toFixed(2)} m/s) exceeds safe robot intercept velocity (0.65 m/s max).`}
        </div>
      </div>
    </div>
  );
}

/* ── L05: Reach Envelope & Payload Checker ── */
export function M16WorkspaceReachLab({ onInteracted }: LabProps) {
  const [dist, setDist] = useState(0.75);
  const [payload, setPayload] = useState(6);
  const inReach = dist >= 0.25 && dist <= 1.1;
  const loadOk = payload <= 10;
  const px = 40 + (dist / 1.35) * 200;
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">Workspace Envelope & Payload Validator</h4>
      <svg viewBox="0 0 280 96" className="w-full h-[96px] rounded-lg border border-[#E5E5E5] bg-[#FAFAF8]">
        {/* Forbidden inner dead zone & outer out-of-reach */}
        <rect x="40" y="34" width={200 * (0.25 / 1.35)} height="28" fill="#FEE2E2" />
        <rect x={40 + 200 * (0.25 / 1.35)} y="34" width={200 * ((1.1 - 0.25) / 1.35)} height="28" fill="#DCFCE7" />
        <rect x={40 + 200 * (1.1 / 1.35)} y="34" width={200 * (0.25 / 1.35)} height="28" fill="#FEE2E2" />
        <line x1="40" y1="48" x2="240" y2="48" stroke="#999" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="40" cy="48" r="8" fill="#141414" />
        <circle cx={px} cy="48" r="7" fill={inReach && loadOk ? '#16A34A' : '#DC2626'} stroke="#fff" strokeWidth="2" />
        <text x="40" y="80" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#555">0 m</text>
        <text x={40 + 200 * (0.25 / 1.35)} y="26" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#166534">0.25m</text>
        <text x={40 + 200 * (1.1 / 1.35)} y="26" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#166534">1.10m</text>
        <text x="240" y="80" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#555">1.35m</text>
      </svg>
      <div className="grid sm:grid-cols-2 gap-3 text-[12px]">
        <label className="block"><span className="font-mono">Target Radius: {dist.toFixed(2)} m</span>
          <input type="range" min={0.1} max={1.35} step={0.05} value={dist} onChange={(e) => { setDist(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
        <label className="block"><span className="font-mono">Payload Mass: {payload} kg</span>
          <input type="range" min={1} max={14} step={1} value={payload} onChange={(e) => { setPayload(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
        </label>
      </div>
      <div className="p-3 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] text-[12px] flex items-center gap-2">
        {inReach && loadOk ? <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> : <ShieldAlert className="w-4 h-4 text-[#DC2626]" />}
        <span>{!inReach ? 'Out of reach (valid range: 0.25–1.10 m; avoid inner singularity).' : !loadOk ? 'Overload! Rated max payload is 10 kg.' : 'Safe operating envelope verified.'}</span>
      </div>
    </div>
  );
}

/* ── L06: Dual-Channel Safety Interlock Sim ── */
export function M16CollisionSafetyLab({ onInteracted }: LabProps) {
  const [estop, setEstop] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const safeRun = !estop && !curtain && !gateOpen;
  return (
    <div className={cardCls}>
      <h4 className="text-[14px] font-semibold text-[#111]">ISO 10218-2 Workcell Safety Interlock</h4>
      <svg viewBox="0 0 320 68" className="w-full h-[68px] rounded-lg border border-[#E5E5E5] bg-[#FAFAF8]">
        <line x1="20" y1="34" x2="300" y2="34" stroke={safeRun ? '#16A34A' : '#DC2626'} strokeWidth="3" />
        {[
          { x: 64, label: 'E-STOP', closed: !estop },
          { x: 140, label: 'CURTAIN', closed: !curtain },
          { x: 216, label: 'GATE', closed: !gateOpen },
        ].map((sw) => (
          <g key={sw.label}>
            <rect x={sw.x - 24} y="16" width="48" height="36" fill={sw.closed ? '#F0FDF4' : '#FEF2F2'} stroke={sw.closed ? '#16A34A' : '#DC2626'} strokeWidth="1.5" rx="4" />
            <text x={sw.x} y="32" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#111">{sw.label}</text>
            <text x={sw.x} y="44" textAnchor="middle" fontSize="7.5" fontFamily="monospace" fill={sw.closed ? '#166534' : '#991B1B'}>{sw.closed ? 'NC CLOSED' : 'OPEN!'}</text>
          </g>
        ))}
        <rect x="266" y="18" width="40" height="32" fill={safeRun ? '#16A34A' : '#DC2626'} rx="4" />
        <text x="286" y="37" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#fff">STO</text>
      </svg>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => { setEstop((v) => !v); onInteracted(); }} className={estop ? 'px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-[12px] font-medium cursor-pointer' : btnCls}>E-Stop: {estop ? 'PRESSED' : 'OK (NC)'}</button>
        <button onClick={() => { setCurtain((v) => !v); onInteracted(); }} className={curtain ? 'px-3 py-1.5 rounded-lg bg-[#D97706] text-white text-[12px] font-medium cursor-pointer' : btnCls}>Light Curtain: {curtain ? 'BREACHED' : 'CLEAR'}</button>
        <button onClick={() => { setGateOpen((v) => !v); onInteracted(); }} className={gateOpen ? 'px-3 py-1.5 rounded-lg bg-[#D97706] text-white text-[12px] font-medium cursor-pointer' : btnCls}>Fence Gate: {gateOpen ? 'OPEN' : 'LOCKED'}</button>
      </div>
      <div className={`p-3 rounded-lg border font-mono text-[12px] ${safeRun ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]' : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'}`}>
        Controller Safety State: <strong>{safeRun ? 'RUN PERMITTED (ALL NC LOOPS CLOSED)' : 'CATEGORY-0 SAFE STOP — SERVO POWER REMOVED'}</strong>
      </div>
    </div>
  );
}
