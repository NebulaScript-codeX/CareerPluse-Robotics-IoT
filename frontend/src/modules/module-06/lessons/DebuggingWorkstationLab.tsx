import { useState } from 'react';
import { Bug, CheckCircle2, Play } from 'lucide-react';
import {
  executeSafePythonRobotics,
  type PythonRunResult,
} from '../../../platform/engine/pythonRoboticsRuntime';

interface DebuggingWorkstationLabProps {
  onInteracted: () => void;
}

const SCENARIOS = [
  {
    id: 'logic-dir',
    title: 'Inverted Obstacle Condition (Logic Error)',
    symptom: 'Robot drives straight into close obstacles instead of stopping/turning!',
    hint: 'Check the comparison operator `>` vs `<` against the 20 cm safety threshold.',
    buggy: `distance = robot.read_distance()
if distance > 20:
    print("STOP: Obstacle detected!")
    robot.stop()
else:
    print("CLEAR: Moving forward")
    robot.forward(70, 800)`,
    verify: (res: PythonRunResult) =>
      res.ok && res.robotCommands.some((c) => c.type === 'stop'),
    testSensors: { distanceCm: 10, temperatureC: 24, humidityPct: 50, lightLux: 400, motionDetected: false, linePattern: [0, 0, 1, 0, 0] as [number, number, number, number, number], adcValue: 1800 },
  },
  {
    id: 'div-zero',
    title: 'Zero-Speed Normalization Crash (Runtime Error)',
    symptom: 'Program throws ZeroDivisionError when computing scaled motor duty.',
    hint: 'Ensure `max_speed` is non-zero before dividing.',
    buggy: `speed = 60
max_speed = 0
ratio = speed / max_speed
print(f"Duty ratio: {ratio}")`,
    verify: (res: PythonRunResult) => res.ok && res.stdout.length > 0,
    testSensors: { distanceCm: 35, temperatureC: 24, humidityPct: 50, lightLux: 400, motionDetected: false, linePattern: [0, 0, 1, 0, 0] as [number, number, number, number, number], adcValue: 1800 },
  },
  {
    id: 'name-err',
    title: 'Undefined Variable Typo (NameError)',
    symptom: 'Execution fails before sending forward command to robot.',
    hint: 'Compare the variable name declared on line 1 with line 2.',
    buggy: `target_speed = 80
print(f"Driving at {target_sped}")
robot.forward(target_speed, 700)`,
    verify: (res: PythonRunResult) => res.ok && res.robotCommands.some((c) => c.type === 'forward'),
    testSensors: { distanceCm: 40, temperatureC: 24, humidityPct: 50, lightLux: 400, motionDetected: false, linePattern: [0, 0, 1, 0, 0] as [number, number, number, number, number], adcValue: 1800 },
  },
];

export function DebuggingWorkstationLab({ onInteracted }: DebuggingWorkstationLabProps) {
  const [idx, setIdx] = useState(0);
  const scenario = SCENARIOS[idx];
  const [codes, setCodes] = useState<string[]>(SCENARIOS.map((s) => s.buggy));
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [fixed, setFixed] = useState<Record<string, boolean>>({});

  const runDebug = () => {
    onInteracted();
    const res = executeSafePythonRobotics(codes[idx], scenario.testSensors);
    setResult(res);
    if (scenario.verify(res)) {
      setFixed((prev) => ({ ...prev, [scenario.id]: true }));
    }
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 06 · Trace, Inspect &amp; Fix
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Robotics Debugging Workstation</h4>
        </div>
        <div className="flex flex-wrap gap-1">
          {SCENARIOS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => { setIdx(i); setResult(null); onInteracted(); }}
              className={`flex items-center gap-1 border px-2 py-1 text-[10px] font-medium ${
                idx === i ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
              }`}
            >
              {fixed[s.id] ? <CheckCircle2 className="h-3 w-3 text-[#10B981]" /> : <Bug className="h-3 w-3" />}
              Case 0{i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="border border-[#C7A42E]/60 bg-[#FCF9EE] px-3 py-2 text-[11px] text-[#5C4A0E]">
        <strong className="text-[#141414]">{scenario.title}:</strong> {scenario.symptom}
        <div className="mt-0.5 text-[10.5px] opacity-90">Hint: {scenario.hint}</div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <textarea
            value={codes[idx]}
            onChange={(e) => {
              const next = [...codes];
              next[idx] = e.target.value;
              setCodes(next);
              onInteracted();
            }}
            spellCheck={false}
            rows={8}
            className="w-full border border-[#DCDCD6] bg-[#17191E] p-3 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB]"
          />
          <button
            onClick={runDebug}
            className="flex items-center gap-1.5 bg-[#141414] px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <Play className="h-3 w-3" /> Run &amp; Verify Fix
          </button>
        </div>

        <div className="space-y-2">
          {fixed[scenario.id] && (
            <div className="flex items-center gap-2 border border-[#1D6E48]/40 bg-[#ECFDF3] px-3 py-1.5 text-[11px] font-medium text-[#14532D]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Bug fixed &amp; runtime behavior verified!
            </div>
          )}
          <div className="border border-[#DCDCD6] bg-[#141414] p-2.5 font-mono text-[10.5px] text-[#E5E7EB] space-y-0.5 min-h-[70px]">
            <div className="text-[9px] uppercase tracking-wider text-[#9CA3AF]">Diagnostics Console</div>
            {result?.errors.map((e, i) => (
              <div key={i} className="text-[#FCA5A5]">Line {e.line} · {e.kind}: {e.message}</div>
            ))}
            {result?.stdout.map((l, i) => <div key={i} className="text-[#86EFAC]">&gt; {l}</div>)}
            {!result && <div className="text-[#6B7280]">Click Run &amp; Verify Fix to trace execution.</div>}
          </div>
          {result && (
            <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-2 font-mono text-[10px] max-h-28 overflow-y-auto cp-scroll space-y-0.5">
              <div className="text-[9px] uppercase tracking-wider text-[#5C5C58]">Execution Trace ({result.trace.length} steps)</div>
              {result.trace.slice(0, 12).map((t, i) => (
                <div key={i} className="text-[#3F3F3B]">
                  <span className="text-[#8E8E88]">L{t.line}:</span> {t.code}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
