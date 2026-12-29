import { useMemo, useState } from 'react';
import {
  BatteryCharging,
  Navigation,
  Play,
  Radar,
  RefreshCw,
} from 'lucide-react';
import {
  computeAStarPath,
  simulatePidResponse,
  stepLineFollower,
  type GridPoint,
} from '../../../platform/engine/autonomousRoboticsEngine';

interface LabProps {
  onInteracted: () => void;
}

/* 1. Line-Following Robot Lab (m13-l1) */
export function M13LineFollowingLab({ onInteracted }: LabProps) {
  const [kp, setKp] = useState(2.4);
  const [kd, setKd] = useState(0.5);
  const [curve, setCurve] = useState(0.9);
  const [state, setState] = useState({ err: 0.45, integral: 0, left: 60, right: 56, ir: [0, 0, 0, 1, 0] as [number, number, number, number, number] });

  const step = () => {
    onInteracted();
    const res = stepLineFollower(state.err, state.integral, state.err * 0.9, kp, 0.05, kd, curve);
    setState({ err: res.nextError, integral: res.nextIntegral, left: res.leftSpeed, right: res.rightSpeed, ir: res.ir });
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
        <div className="flex items-center gap-1">
          {state.ir.map((v, i) => (
            <div key={i} className={`flex h-7 w-7 items-center justify-center rounded border font-mono text-[10px] font-bold ${v ? 'border-neutral-900 bg-neutral-900 text-amber-300' : 'border-neutral-300 bg-white text-neutral-400'}`}>
              S{i + 1}
            </div>
          ))}
        </div>
        <div className="font-mono">Error: <strong>{state.err}</strong> · L:{state.left}% / R:{state.right}%</div>
        <button type="button" onClick={step} className="ml-auto inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">
          <Play className="h-3.5 w-3.5" /> Step Steering
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>Kp: {kp.toFixed(1)}<input type="range" min={0.4} max={5} step={0.2} value={kp} onChange={(e) => { onInteracted(); setKp(Number(e.target.value)); }} className="w-full accent-neutral-900" /></label>
        <label>Kd: {kd.toFixed(1)}<input type="range" min={0} max={2} step={0.1} value={kd} onChange={(e) => { onInteracted(); setKd(Number(e.target.value)); }} className="w-full accent-neutral-900" /></label>
        <label>Curve: {curve.toFixed(1)}<input type="range" min={-2} max={2} step={0.2} value={curve} onChange={(e) => { onInteracted(); setCurve(Number(e.target.value)); }} className="w-full accent-neutral-900" /></label>
      </div>
    </div>
  );
}

/* 2. Obstacle Avoidance Lab (m13-l2) */
export function M13ObstacleAvoidLab({ onInteracted }: LabProps) {
  const [distCm, setDistCm] = useState(85);
  const stopCm = 30;
  const slowCm = 70;
  const zone = distCm < stopCm ? 'EMERGENCY STOP' : distCm < slowCm ? 'SLOW APPROACH' : 'CLEAR CRUISE';
  const speedPct = distCm < stopCm ? 0 : distCm < slowCm ? 40 : 100;

  return (
    <div className="space-y-3 text-xs">
      <div className={`flex items-center justify-between rounded-xl border p-4 ${distCm < stopCm ? 'border-red-300 bg-red-50' : distCm < slowCm ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'}`}>
        <div className="flex items-center gap-2">
          <Radar className="h-6 w-6" />
          <div>
            <div className="text-sm font-bold">{zone}</div>
            <div className="text-[11px] text-neutral-600">Front LiDAR/Sonar Distance: {distCm} cm</div>
          </div>
        </div>
        <div className="font-mono text-lg font-bold">Speed: {speedPct}%</div>
      </div>
      <label className="block">
        <span className="text-neutral-600">Drag Obstacle Crate Closer/Farther: {distCm} cm</span>
        <input type="range" min={10} max={150} value={distCm} onChange={(e) => { onInteracted(); setDistCm(Number(e.target.value)); }} className="w-full accent-neutral-900" />
      </label>
    </div>
  );
}

/* 3. Interactive A* Path Planning Lab (m13-l3) */
export function M13PathPlanningLab({ onInteracted }: LabProps) {
  const W = 8;
  const H = 5;
  const start: GridPoint = { x: 0, y: 2 };
  const goal: GridPoint = { x: 7, y: 2 };
  const [obstacles, setObstacles] = useState<string[]>(['3,1', '3,2', '3,3', '5,0', '5,1']);

  const res = useMemo(() => computeAStarPath(W, H, start, goal, new Set(obstacles)), [obstacles]);
  const pathSet = new Set(res.path.map((p) => `${p.x},${p.y}`));

  const toggleCell = (x: number, y: number) => {
    const k = `${x},${y}`;
    if (k === '0,2' || k === '7,2') return;
    onInteracted();
    setObstacles((p) => (p.includes(k) ? p.filter((c) => c !== k) : [...p, k]));
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>Click any cell to toggle an obstacle crate.</span>
        <span className="font-mono font-bold">
          {res.found ? `Path cost: ${res.cost} steps · visited ${res.visitedCount}` : 'BLOCKED — No path found'}
        </span>
      </div>
      <div className="grid grid-cols-8 gap-1">
        {Array.from({ length: H }, (_, y) =>
          Array.from({ length: W }, (_, x) => {
            const k = `${x},${y}`;
            const isStart = x === start.x && y === start.y;
            const isGoal = x === goal.x && y === goal.y;
            const isObs = obstacles.includes(k);
            const isPath = pathSet.has(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleCell(x, y)}
                className={`h-8 rounded border font-mono text-[10px] font-bold transition ${
                  isStart
                    ? 'border-emerald-700 bg-emerald-600 text-white'
                    : isGoal
                      ? 'border-neutral-900 bg-neutral-900 text-amber-300'
                      : isObs
                        ? 'border-neutral-700 bg-neutral-700 text-white'
                        : isPath
                          ? 'border-amber-400 bg-amber-200 text-neutral-900'
                          : 'border-neutral-200 bg-white hover:bg-neutral-100'
                }`}
              >
                {isStart ? 'S' : isGoal ? 'G' : isObs ? 'X' : isPath ? '•' : ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

/* 4. Robot Navigation Waypoints Lab (m13-l4) */
export function M13RobotNavigationLab({ onInteracted }: LabProps) {
  const stations = ['Charging Dock', 'Rack A', 'Delivery Bay B', 'Quality Gate'];
  const [target, setTarget] = useState('Delivery Bay B');
  const [battery, setBattery] = useState(92);
  const [pose, setPose] = useState('x=0, y=0, hdg=0°');

  const dispatch = (st: string) => {
    onInteracted();
    setTarget(st);
    setBattery((b) => (st === 'Charging Dock' ? 100 : Math.max(15, b - 11)));
    const idx = stations.indexOf(st);
    setPose(`x=${idx * 2}, y=${idx % 2}, hdg=${idx * 45}°`);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {stations.map((s) => (
          <button key={s} type="button" onClick={() => dispatch(s)} className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold ${target === s ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 bg-white'}`}>
            {s === 'Charging Dock' ? <BatteryCharging className="h-3.5 w-3.5" /> : <Navigation className="h-3.5 w-3.5" />} {s}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 font-mono">
        <div>Pose: <strong>{pose}</strong></div>
        <div className="text-right">Battery: <strong>{battery}%</strong></div>
      </div>
    </div>
  );
}

/* 5. Live PID Step-Response Lab (m13-l5) */
export function M13PidControlLab({ onInteracted }: LabProps) {
  const [kp, setKp] = useState(3.2);
  const [ki, setKi] = useState(0.2);
  const [kd, setKd] = useState(0.9);
  const pid = useMemo(() => simulatePidResponse(kp, ki, kd, 1.0), [kp, ki, kd]);

  return (
    <div className="space-y-3 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <label>Kp: {kp.toFixed(1)}<input type="range" min={0.5} max={8} step={0.1} value={kp} onChange={(e) => { onInteracted(); setKp(Number(e.target.value)); }} className="w-full accent-neutral-900" /></label>
        <label>Ki: {ki.toFixed(2)}<input type="range" min={0} max={2} step={0.05} value={ki} onChange={(e) => { onInteracted(); setKi(Number(e.target.value)); }} className="w-full accent-neutral-900" /></label>
        <label>Kd: {kd.toFixed(2)}<input type="range" min={0} max={3} step={0.05} value={kd} onChange={(e) => { onInteracted(); setKd(Number(e.target.value)); }} className="w-full accent-neutral-900" /></label>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-3">
        <svg viewBox="0 0 320 92" className="h-24 w-full">
          <line x1="0" y1="36" x2="320" y2="36" stroke="#d97706" strokeWidth="1" strokeDasharray="4 3" />
          <polyline
            fill="none"
            stroke="#171717"
            strokeWidth="2.2"
            points={pid.samples
              .map((s, i) => {
                const x = (i / (pid.samples.length - 1)) * 314 + 3;
                const y = 84 - Math.min(1.6, Math.max(0, s.actual)) * 48;
                return `${x},${y}`;
              })
              .join(' ')}
          />
        </svg>
        <div className="mt-2 flex flex-wrap justify-between font-mono text-[11px] text-neutral-600">
          <span>Overshoot: <strong>{pid.overshootPct}%</strong></span>
          <span>Settling: <strong>{pid.settlingTime}s</strong></span>
          <span>SS Error: <strong>{pid.steadyStateError}</strong></span>
        </div>
      </div>
    </div>
  );
}

/* 6. Autonomous Mission State Machine Lab (m13-l6) */
export function M13AutonomousMoveLab({ onInteracted }: LabProps) {
  const states = ['IDLE', 'PLANNING', 'NAVIGATING', 'OBSTACLE_HOLD', 'DELIVERED', 'RETURNING', 'DOCKED'];
  const [idx, setIdx] = useState(0);

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {states.map((s, i) => (
          <div key={s} className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold ${i === idx ? 'border-neutral-900 bg-neutral-900 text-amber-300' : 'border-neutral-200 bg-white text-neutral-500'}`}>
            {s}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => { onInteracted(); setIdx((i) => (i + 1) % states.length); }} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1.5 font-semibold text-white">
          <Play className="h-3.5 w-3.5" /> Next State
        </button>
        <button type="button" onClick={() => { onInteracted(); setIdx(3); }} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">
          Inject Obstacle Hold
        </button>
        <button type="button" onClick={() => { onInteracted(); setIdx(0); }} className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>
    </div>
  );
}
