import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';

interface FeedbackControlLabProps {
  onInteracted: () => void;
}

interface Sample {
  target: number;
  actual: number;
  err: number;
}

/**
 * Closed-Loop vs Open-Loop PID Motor Speed Control Dashboard.
 * Models a first-order DC motor plant:  τ * dω/dt + ω = K * u - d_load
 * Students tune Kp, Ki, Kd, trigger load disturbances, and observe real overshoot,
 * steady-state error, and disturbance rejection on the live SVG plot.
 */
export function FeedbackControlLab({ onInteracted }: FeedbackControlLabProps) {
  const [closedLoop, setClosedLoop] = useState(true);
  const [targetRpm, setTargetRpm] = useState(180);
  const [kp, setKp] = useState(0.55);
  const [ki, setKi] = useState(0.35);
  const [kd, setKd] = useState(0.08);
  const [disturbancePulse, setDisturbancePulse] = useState(false);

  const [samples, setSamples] = useState<Sample[]>(() =>
    Array.from({ length: 60 }, () => ({ target: 180, actual: 0, err: 180 }))
  );

  const plantRef = useRef({
    omega: 0,
    integral: 0,
    prevErr: 0,
    disturbanceRemaining: 0,
    targetRpm: 180,
    closedLoop: true,
    kp: 0.55,
    ki: 0.35,
    kd: 0.08,
  });
  plantRef.current.targetRpm = targetRpm;
  plantRef.current.closedLoop = closedLoop;
  plantRef.current.kp = kp;
  plantRef.current.ki = ki;
  plantRef.current.kd = kd;

  useEffect(() => {
    const dt = 0.08;
    const tau = 0.48; // motor mechanical time constant (s)
    const id = window.setInterval(() => {
      const p = plantRef.current;
      const err = p.targetRpm - p.omega;

      let uCmd = 0;
      if (p.closedLoop) {
        p.integral = Math.max(-400, Math.min(400, p.integral + err * dt));
        const deriv = (err - p.prevErr) / dt;
        // Feedforward baseline + PID correction
        uCmd = p.kp * err + p.ki * p.integral + p.kd * deriv + p.targetRpm * 0.28;
        uCmd = Math.max(0, Math.min(320, uCmd));
      } else {
        // Open-loop assumes nominal gain; cannot see load disturbances
        uCmd = p.targetRpm;
        p.integral = 0;
      }
      p.prevErr = err;

      const loadDrop = p.disturbanceRemaining > 0 ? 85 : 0;
      if (p.disturbanceRemaining > 0) {
        p.disturbanceRemaining -= 1;
        if (p.disturbanceRemaining === 0) setDisturbancePulse(false);
      }

      const dOmega = ((uCmd - loadDrop - p.omega) / tau) * dt;
      p.omega = Math.max(0, Math.min(340, p.omega + dOmega));

      setSamples((prev) => [
        ...prev.slice(1),
        {
          target: p.targetRpm,
          actual: Math.round(p.omega),
          err: Math.round(p.targetRpm - p.omega),
        },
      ]);
    }, 80);
    return () => window.clearInterval(id);
  }, []);

  const latest = samples[samples.length - 1];
  const triggerLoad = () => {
    plantRef.current.disturbanceRemaining = 18;
    setDisturbancePulse(true);
    onInteracted();
  };

  const resetPlant = () => {
    plantRef.current.omega = 0;
    plantRef.current.integral = 0;
    plantRef.current.prevErr = 0;
    plantRef.current.disturbanceRemaining = 0;
    setDisturbancePulse(false);
    setSamples(Array.from({ length: 60 }, () => ({ target: targetRpm, actual: 0, err: targetRpm })));
    onInteracted();
  };

  const w = 620;
  const h = 210;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const maxY = 300;
  const toX = (i: number) => padL + (i / (samples.length - 1)) * (w - padL - padR);
  const toY = (v: number) => padT + (1 - Math.max(0, Math.min(maxY, v)) / maxY) * (h - padT - padB);

  const targetPath = samples.map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(s.target).toFixed(1)}`).join(' ');
  const actualPath = samples.map((s, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(s.actual).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Control Loop</div>
          <div className={`mt-1 font-mono text-[16px] font-bold ${closedLoop ? 'text-[#0284C7]' : 'text-[#855B14]'}`}>
            {closedLoop ? 'CLOSED (PID)' : 'OPEN-LOOP'}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Target RPM</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#141414]">{latest.target}</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Measured RPM</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#0284C7]">{latest.actual}</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Tracking Error</div>
          <div className={`mt-1 font-mono text-[20px] font-bold ${Math.abs(latest.err) <= 10 ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
            {latest.err > 0 ? `+${latest.err}` : latest.err}
          </div>
        </div>
      </div>

      {/* Live SVG Response Chart */}
      <div className="border border-[#DCDCD6] bg-white p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <span className="font-semibold text-[#141414]">Real-Time Step Response & Disturbance Recovery</span>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span className="text-[#141414]">- - - Target RPM</span>
            <span className="text-[#0284C7]">━━ Actual RPM</span>
            {disturbancePulse && <span className="font-semibold text-[#B42318]">LOAD APPLIED</span>}
          </div>
        </div>
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[220px] w-full bg-[#FAFAF8]">
          {[0, 100, 200, 300].map((val) => (
            <g key={val}>
              <line x1={padL} y1={toY(val)} x2={w - padR} y2={toY(val)} stroke="#E4E4DD" strokeWidth="1" />
              <text x={padL - 8} y={toY(val) + 4} textAnchor="end" fontSize="10" fill="#5C5C58" fontFamily="monospace">
                {val}
              </text>
            </g>
          ))}
          <path d={targetPath} fill="none" stroke="#141414" strokeWidth="1.6" strokeDasharray="5 4" />
          <path d={actualPath} fill="none" stroke="#0284C7" strokeWidth="2.4" />
        </svg>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-12">
        <div className="space-y-3 md:col-span-5">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setClosedLoop(true);
                onInteracted();
              }}
              className={`flex-1 border px-3 py-2 text-[12px] font-semibold ${
                closedLoop ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#141414]'
              }`}
            >
              Closed-Loop (PID)
            </button>
            <button
              type="button"
              onClick={() => {
                setClosedLoop(false);
                onInteracted();
              }}
              className={`flex-1 border px-3 py-2 text-[12px] font-semibold ${
                !closedLoop ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#141414]'
              }`}
            >
              Open-Loop
            </button>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[12px] font-medium text-[#141414]">
              <span>Target RPM</span>
              <span className="font-mono">{targetRpm}</span>
            </div>
            <input
              type="range"
              min={60}
              max={260}
              value={targetRpm}
              onChange={(e) => {
                setTargetRpm(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#141414]"
            />
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={triggerLoad}
              className="flex flex-1 items-center justify-center gap-1.5 border border-[#B42318] bg-[#B42318] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#912018]"
            >
              <Zap className="h-3.5 w-3.5" />
              Apply Load Disturbance
            </button>
            <button
              type="button"
              onClick={resetPlant}
              className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-3 py-2 text-[12px] font-semibold text-[#141414] hover:border-[#141414]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className={`space-y-2.5 md:col-span-7 ${!closedLoop ? 'opacity-45' : ''}`}>
          <label className="block space-y-1">
            <div className="flex justify-between text-[12px] font-medium text-[#141414]">
              <span>Proportional Gain (Kp) — reaction strength</span>
              <span className="font-mono">{kp.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2.2}
              step={0.05}
              value={kp}
              disabled={!closedLoop}
              onChange={(e) => {
                setKp(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#0284C7]"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[12px] font-medium text-[#141414]">
              <span>Integral Gain (Ki) — eliminates steady-state error</span>
              <span className="font-mono">{ki.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.8}
              step={0.05}
              value={ki}
              disabled={!closedLoop}
              onChange={(e) => {
                setKi(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#0284C7]"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-[12px] font-medium text-[#141414]">
              <span>Derivative Gain (Kd) — damps overshoot</span>
              <span className="font-mono">{kd.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.45}
              step={0.01}
              value={kd}
              disabled={!closedLoop}
              onChange={(e) => {
                setKd(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#0284C7]"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
