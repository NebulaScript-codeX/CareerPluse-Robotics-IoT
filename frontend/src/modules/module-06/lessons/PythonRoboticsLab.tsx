import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Square, Terminal } from 'lucide-react';
import {
  executeSafePythonRobotics,
  type LiveSensorInputs,
  type PythonRunResult,
} from '../../../platform/engine/pythonRoboticsRuntime';

interface PythonRoboticsLabProps {
  onInteracted: () => void;
}

const DEFAULT_PY = `# CareerPluse Robotics Python Workstation
# Drive forward, read ultrasonic sensor, turn if clear
speed = 70
distance = robot.read_distance()
print(f"Ultrasonic Reading: {distance} cm")

if distance > 20:
    print("Path clear -> moving forward")
    robot.forward(speed, 1100)
    robot.right(55, 550)
    robot.forward(speed, 800)
else:
    print("Obstacle close -> backing up & turning")
    robot.reverse(55, 700)
    robot.left(60, 700)

robot.stop()
print("Sequence complete.")`;

export function PythonRoboticsLab({ onInteracted }: PythonRoboticsLabProps) {
  const [code, setCode] = useState(DEFAULT_PY);
  const [distCm, setDistCm] = useState(34);
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [robotPose, setRobotPose] = useState({ x: 60, y: 110, deg: 0, status: 'IDLE' });
  const [trail, setTrail] = useState<[number, number][]>([[60, 110]]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const stopRun = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRunning(false);
  };

  const runProgram = () => {
    stopRun();
    onInteracted();
    const sensors: LiveSensorInputs = {
      distanceCm: distCm,
      temperatureC: 24.5,
      humidityPct: 52,
      lightLux: 420,
      motionDetected: false,
      linePattern: [0, 0, 1, 0, 0],
      adcValue: 1850,
    };
    const res = executeSafePythonRobotics(code, sensors, 'python');
    setResult(res);
    if (!res.ok || res.robotCommands.length === 0) {
      setRobotPose({ x: 60, y: 110, deg: 0, status: res.ok ? 'NO MOTION CMD' : 'ERROR' });
      setTrail([[60, 110]]);
      return;
    }

    // Play back robot commands smoothly onto the 2D arena preview
    let cmdIdx = 0;
    let x = 60;
    let y = 110;
    let deg = 0;
    const pts: [number, number][] = [[x, y]];
    setRunning(true);
    setRobotPose({ x, y, deg, status: 'RUNNING' });
    setTrail([...pts]);

    timerRef.current = window.setInterval(() => {
      const cmd = res.robotCommands[cmdIdx++];
      if (!cmd) {
        stopRun();
        setRobotPose({ x, y, deg, status: 'STOPPED' });
        return;
      }
      const stepDist = ((cmd.speed ?? 60) / 100) * 58;
      if (cmd.type === 'forward') {
        x = Math.max(20, Math.min(280, x + Math.cos((deg * Math.PI) / 180) * stepDist));
        y = Math.max(20, Math.min(180, y + Math.sin((deg * Math.PI) / 180) * stepDist));
        pts.push([x, y]);
      } else if (cmd.type === 'reverse') {
        x = Math.max(20, Math.min(280, x - Math.cos((deg * Math.PI) / 180) * stepDist));
        y = Math.max(20, Math.min(180, y - Math.sin((deg * Math.PI) / 180) * stepDist));
        pts.push([x, y]);
      } else if (cmd.type === 'right') {
        deg += 45;
      } else if (cmd.type === 'left') {
        deg -= 45;
      } else if (cmd.type === 'stop') {
        stopRun();
      }
      setRobotPose({ x, y, deg, status: cmd.type.toUpperCase() });
      setTrail([...pts]);
    }, 520);
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 06 · Safe Client-Side Python Simulator
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Python for Robotics Workstation</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={runProgram}
            className="flex items-center gap-1 bg-[#141414] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <Play className="h-3 w-3" /> Run
          </button>
          <button
            onClick={stopRun}
            disabled={!running}
            className="flex items-center gap-1 border border-[#DCDCD6] px-2.5 py-1 text-[11px] text-[#141414] disabled:opacity-40"
          >
            <Square className="h-3 w-3" /> Stop
          </button>
          <button
            onClick={() => {
              stopRun();
              setCode(DEFAULT_PY);
              setResult(null);
              setRobotPose({ x: 60, y: 110, deg: 0, status: 'IDLE' });
              setTrail([[60, 110]]);
            }}
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
            title="Reset code"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-2">
          <textarea
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              onInteracted();
            }}
            spellCheck={false}
            rows={13}
            className="w-full border border-[#DCDCD6] bg-[#17191E] p-3 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB] focus:border-[#0284C7] focus:outline-none"
          />
          <label className="flex items-center gap-3 border border-[#EEEEEB] bg-[#FAFAF8] px-3 py-1.5 text-[11px]">
            <span className="font-mono text-[#5C5C58]">Simulated Distance Input:</span>
            <input
              type="range"
              min={5}
              max={80}
              value={distCm}
              onChange={(e) => {
                setDistCm(Number(e.target.value));
                onInteracted();
              }}
              className="flex-1 accent-[#0284C7]"
            />
            <span className="w-12 text-right font-mono font-semibold text-[#141414]">{distCm} cm</span>
          </label>
        </div>

        <div className="lg:col-span-2 space-y-2">
          {/* Live Robot Trajectory Preview */}
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2">
            <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] text-[#5C5C58]">
              <span>VIRTUAL ROBOT PREVIEW</span>
              <span className="font-semibold text-[#0284C7]">{robotPose.status}</span>
            </div>
            <svg viewBox="0 0 300 200" className="h-[145px] w-full border border-[#DCDCD6] bg-[#F4F4F0]">
              {Array.from({ length: 10 }).map((_, i) => (
                <line key={`v${i}`} x1={i * 30} y1={0} x2={i * 30} y2={200} stroke="#E4E4DD" strokeWidth={1} />
              ))}
              {Array.from({ length: 7 }).map((_, i) => (
                <line key={`h${i}`} x1={0} y1={i * 30} x2={300} y2={i * 30} stroke="#E4E4DD" strokeWidth={1} />
              ))}
              <polyline
                fill="none"
                stroke="#0284C7"
                strokeWidth={2}
                points={trail.map((p) => p.join(',')).join(' ')}
              />
              <g transform={`translate(${robotPose.x}, ${robotPose.y}) rotate(${robotPose.deg})`}>
                <rect x={-14} y={-10} width={28} height={20} fill="#141414" rx={2} />
                <polygon points="14,-6 22,0 14,6" fill="#C7A42E" />
                <rect x={-10} y={-13} width={10} height={3} fill="#0284C7" />
                <rect x={-10} y={10} width={10} height={3} fill="#0284C7" />
              </g>
            </svg>
          </div>

          {/* Console + Variables */}
          <div className="border border-[#DCDCD6] bg-[#141414] p-2.5 font-mono text-[10.5px] text-[#E5E7EB]">
            <div className="mb-1 flex items-center gap-1.5 text-[9.5px] uppercase tracking-wider text-[#9CA3AF]">
              <Terminal className="h-3 w-3" /> Console Output
            </div>
            <div className="max-h-24 space-y-0.5 overflow-y-auto cp-scroll">
              {result?.stdout.map((line, idx) => (
                <div key={idx} className="text-[#86EFAC]">&gt; {line}</div>
              ))}
              {result?.errors.map((err, idx) => (
                <div key={idx} className="text-[#FCA5A5]">
                  Line {err.line} · {err.kind}: {err.message}
                </div>
              ))}
              {!result && <div className="text-[#6B7280]">Press Run to execute Python robot script.</div>}
            </div>
          </div>

          {result && Object.keys(result.variables).length > 0 && (
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2 font-mono text-[10px]">
              <div className="mb-1 text-[9px] uppercase tracking-wider text-[#5C5C58]">Variable Inspector</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(result.variables).map(([k, v]) => (
                  <span key={k} className="border border-[#DCDCD6] bg-white px-1.5 py-0.5">
                    <span className="text-[#5C5C58]">{k}</span>=<span className="font-semibold text-[#141414]">{JSON.stringify(v)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="text-[10px] text-[#8E8E88]">
        Note: Runs inside a safe deterministic client-side Python subset simulator (no arbitrary code execution or server `eval()`).
      </div>
    </div>
  );
}
