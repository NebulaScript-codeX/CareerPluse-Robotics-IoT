import { useMemo, useState } from 'react';
import { Navigation, Play, RefreshCw, X } from 'lucide-react';
import {
  computeAStarPath,
  simulatePidResponse,
  type GridPoint,
} from '../../engine/autonomousRoboticsEngine';

interface RoboticsArenaConsoleProps {
  labId: string;
  onClose?: () => void;
}

export function RoboticsArenaConsole({ labId, onClose }: RoboticsArenaConsoleProps) {
  const [tab, setTab] = useState<'astar' | 'pid'>(labId === 'm13-lab-01' ? 'pid' : 'astar');
  const W = 8;
  const H = 5;
  const start: GridPoint = { x: 0, y: 2 };
  const goal: GridPoint = { x: 7, y: 2 };
  const [obstacles, setObstacles] = useState<string[]>(['3,1', '3,2', '3,3', '5,0', '5,1']);
  const [missionIdx, setMissionIdx] = useState(0);
  const [kp, setKp] = useState(3.2);
  const [ki, setKi] = useState(0.2);
  const [kd, setKd] = useState(0.9);

  const states = ['IDLE', 'PLANNING', 'NAVIGATING', 'OBSTACLE_HOLD', 'DELIVERED', 'RETURNING', 'DOCKED'];
  const res = useMemo(() => computeAStarPath(W, H, start, goal, new Set(obstacles)), [obstacles]);
  const pid = useMemo(() => simulatePidResponse(kp, ki, kd, 1.0), [kp, ki, kd]);
  const pathSet = new Set(res.path.map((p) => `${p.x},${p.y}`));

  const toggle = (x: number, y: number) => {
    const k = `${x},${y}`;
    if (k === '0,2' || k === '7,2') return;
    setObstacles((p) => (p.includes(k) ? p.filter((c) => c !== k) : [...p, k]));
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-neutral-900" />
          <span className="text-xs font-bold text-neutral-900">Robotics Arena Console</span>
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[10px] text-neutral-600">{labId}</span>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-neutral-100" aria-label="Close console">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-neutral-100 px-4 py-2 text-xs">
        <button type="button" onClick={() => setTab('astar')} className={`rounded-lg px-2.5 py-1 font-semibold ${tab === 'astar' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
          Warehouse A*
        </button>
        <button type="button" onClick={() => setTab('pid')} className={`rounded-lg px-2.5 py-1 font-semibold ${tab === 'pid' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
          PID Tuner
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 text-xs">
        {tab === 'astar' ? (
          <div className="space-y-3">
            <div className="flex justify-between font-mono text-[11px]">
              <span>State: <strong>{states[missionIdx]}</strong></span>
              <span>{res.found ? `Cost: ${res.cost} steps · visited ${res.visitedCount}` : 'BLOCKED'}</span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {Array.from({ length: H }, (_, y) =>
                Array.from({ length: W }, (_, x) => {
                  const k = `${x},${y}`;
                  const isS = x === start.x && y === start.y;
                  const isG = x === goal.x && y === goal.y;
                  const isO = obstacles.includes(k);
                  const isP = pathSet.has(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggle(x, y)}
                      className={`h-8 rounded border font-mono text-[10px] font-bold ${isS ? 'bg-emerald-600 text-white' : isG ? 'bg-neutral-900 text-amber-300' : isO ? 'bg-neutral-700 text-white' : isP ? 'bg-amber-200 text-neutral-900' : 'bg-white'}`}
                    >
                      {isS ? 'S' : isG ? 'G' : isO ? 'X' : isP ? '•' : ''}
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMissionIdx((i) => (i + 1) % states.length)} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-3 py-1 font-semibold text-white">
                <Play className="h-3 w-3" /> Step FSM
              </button>
              <button type="button" onClick={() => setObstacles(['3,1', '3,2', '3,3', '5,0', '5,1'])} className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 px-3 py-1 font-semibold">
                <RefreshCw className="h-3 w-3" /> Reset Map
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <label>Kp {kp.toFixed(1)}<input type="range" min={0.5} max={8} step={0.1} value={kp} onChange={(e) => setKp(Number(e.target.value))} className="w-full accent-neutral-900" /></label>
              <label>Ki {ki.toFixed(2)}<input type="range" min={0} max={2} step={0.05} value={ki} onChange={(e) => setKi(Number(e.target.value))} className="w-full accent-neutral-900" /></label>
              <label>Kd {kd.toFixed(2)}<input type="range" min={0} max={3} step={0.05} value={kd} onChange={(e) => setKd(Number(e.target.value))} className="w-full accent-neutral-900" /></label>
            </div>
            <div className="rounded-xl border border-neutral-200 p-3">
              <svg viewBox="0 0 320 88" className="h-24 w-full">
                <line x1="0" y1="34" x2="320" y2="34" stroke="#d97706" strokeWidth="1" strokeDasharray="4 3" />
                <polyline
                  fill="none"
                  stroke="#171717"
                  strokeWidth="2.2"
                  points={pid.samples.map((s, i) => `${(i / (pid.samples.length - 1)) * 314 + 3},${80 - Math.min(1.6, Math.max(0, s.actual)) * 46}`).join(' ')}
                />
              </svg>
              <div className="mt-2 flex justify-between font-mono text-[11px] text-neutral-600">
                <span>Overshoot: <strong>{pid.overshootPct}%</strong></span>
                <span>Settling: <strong>{pid.settlingTime}s</strong></span>
                <span>SS Error: <strong>{pid.steadyStateError}</strong></span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
