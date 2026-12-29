import { useState } from 'react';
import { Play, Terminal } from 'lucide-react';
import {
  executeSafePythonRobotics,
  type PythonRunResult,
} from '../../../platform/engine/pythonRoboticsRuntime';

interface SensorProgrammingLabProps {
  onInteracted: () => void;
}

const DEFAULT_CODE = `# Read live simulated sensors & threshold logic
dist = robot.read_distance()
temp = robot.read_temp()
lux = robot.read_light()
motion = robot.read_motion()
line = robot.read_line()

print(f"Dist={dist}cm  Temp={temp}C  Lux={lux}  PIR={motion}")
print(f"Line Array: {line}")

if dist < 18 or motion:
    robot.set_led(True)
    print("ALERT: Trigger active!")
else:
    robot.set_led(False)
    print("STATUS: Clear")`;

export function SensorProgrammingLab({ onInteracted }: SensorProgrammingLabProps) {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [distanceCm, setDistanceCm] = useState(28);
  const [temperatureC, setTemperatureC] = useState(24.5);
  const [lightLux, setLightLux] = useState(410);
  const [motionDetected, setMotionDetected] = useState(false);
  const [lineCenter, setLineCenter] = useState(2);
  const [history, setHistory] = useState<number[]>([35, 32, 28]);
  const [result, setResult] = useState<PythonRunResult | null>(null);

  const runSample = () => {
    onInteracted();
    const pattern: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    pattern[lineCenter] = 1;
    const res = executeSafePythonRobotics(code, {
      distanceCm,
      temperatureC,
      humidityPct: 54,
      lightLux,
      motionDetected,
      linePattern: pattern,
      adcValue: Math.round((lightLux / 1000) * 4095),
    });
    setResult(res);
    setHistory((prev) => [...prev.slice(-14), distanceCm]);
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 06 · Live Telemetry &amp; Thresholds
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Sensor Programming Workstation</h4>
        </div>
        <button onClick={runSample} className="flex items-center gap-1 bg-[#141414] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]">
          <Play className="h-3 w-3" /> Read &amp; Run
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[10.5px]">
          <label className="block">
            <div className="flex justify-between font-mono"><span>HC-SR04 Distance</span><span>{distanceCm} cm</span></div>
            <input type="range" min={3} max={100} value={distanceCm} onChange={(e) => { setDistanceCm(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#0284C7]" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono"><span>DHT22 Temperature</span><span>{temperatureC.toFixed(1)} °C</span></div>
            <input type="range" min={0} max={50} step={0.5} value={temperatureC} onChange={(e) => { setTemperatureC(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono"><span>LDR Ambient Light</span><span>{lightLux} lux</span></div>
            <input type="range" min={20} max={1000} step={10} value={lightLux} onChange={(e) => { setLightLux(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#C7A42E]" />
          </label>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-1.5 text-[11px]">
              <input type="checkbox" checked={motionDetected} onChange={(e) => { setMotionDetected(e.target.checked); onInteracted(); }} className="accent-[#141414]" />
              PIR Motion Active
            </label>
            <div className="flex items-center gap-1 font-mono text-[9.5px]">
              <span>Line:</span>
              {[0, 1, 2, 3, 4].map((idx) => (
                <button
                  key={idx}
                  onClick={() => { setLineCenter(idx); onInteracted(); }}
                  className={`h-5 w-5 border ${lineCenter === idx ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white'}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Telemetry SVG Chart */}
        <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-1.5">
          <div className="flex items-center justify-between font-mono text-[10px] text-[#5C5C58]">
            <span>LIVE DISTANCE TELEMETRY (cm)</span>
            <span className={`px-1.5 py-0.5 font-semibold ${result?.ledState ? 'bg-[#B42318] text-white' : 'bg-[#EEEEEB] text-[#141414]'}`}>
              {result?.ledState ? 'ALERT ON' : 'CLEAR'}
            </span>
          </div>
          <svg viewBox="0 0 260 90" className="h-24 w-full border border-[#DCDCD6] bg-white">
            <line x1={0} y1={90 - 18 * 0.85} x2={260} y2={90 - 18 * 0.85} stroke="#B42318" strokeDasharray="3 3" strokeWidth={1} />
            <polyline
              fill="none"
              stroke="#0284C7"
              strokeWidth={2}
              points={history
                .map((v, i) => `${(i / Math.max(1, history.length - 1)) * 250 + 5},${Math.max(6, Math.min(84, 88 - v * 0.82))}`)
                .join(' ')}
            />
          </svg>
        </div>
      </div>

      <textarea
        value={code}
        onChange={(e) => { setCode(e.target.value); onInteracted(); }}
        spellCheck={false}
        rows={8}
        className="w-full border border-[#DCDCD6] bg-[#17191E] p-3 font-mono text-[11px] leading-relaxed text-[#E5E7EB] focus:border-[#0284C7] focus:outline-none"
      />

      <div className="border border-[#DCDCD6] bg-[#141414] p-2.5 font-mono text-[10.5px] text-[#E5E7EB]">
        <div className="mb-1 flex items-center gap-1.5 text-[9.5px] uppercase tracking-wider text-[#9CA3AF]">
          <Terminal className="h-3 w-3" /> Serial Telemetry Log
        </div>
        <div className="max-h-24 space-y-0.5 overflow-y-auto cp-scroll">
          {result?.stdout.map((l, i) => <div key={i} className="text-[#BAE6FD]">{l}</div>)}
          {result?.errors.map((e, i) => <div key={i} className="text-[#FCA5A5]">Line {e.line}: {e.message}</div>)}
          {!result && <div className="text-[#6B7280]">Adjust sensor inputs above and click Read &amp; Run.</div>}
        </div>
      </div>
    </div>
  );
}
