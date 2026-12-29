import { useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';
import {
  executeSafePythonRobotics,
  type PythonRunResult,
} from '../../../platform/engine/pythonRoboticsRuntime';

interface MicroPythonLabProps {
  onInteracted: () => void;
}

const DEFAULT_MP = `# ESP32 DevKit V1 — MicroPython GPIO & PWM
from machine import Pin, PWM, ADC

led = Pin(2, Pin.OUT)
motor = PWM(Pin(18))
pot = ADC(Pin(34))

raw = pot.read()
duty = int(raw / 4)
print(f"ADC 12-bit: {raw} -> PWM Duty: {duty}/1023")

motor.duty(duty)
if duty > 450:
    led.on()
    print("High throttle: Status LED ON")
else:
    led.off()
    print("Safe idle throttle: Status LED OFF")`;

export function MicroPythonLab({ onInteracted }: MicroPythonLabProps) {
  const [code, setCode] = useState(DEFAULT_MP);
  const [adcRaw, setAdcRaw] = useState(2400);
  const [result, setResult] = useState<PythonRunResult | null>(null);

  const runScript = () => {
    onInteracted();
    const res = executeSafePythonRobotics(
      code,
      {
        distanceCm: 30,
        temperatureC: 25,
        humidityPct: 50,
        lightLux: 450,
        motionDetected: false,
        linePattern: [0, 0, 1, 0, 0],
        adcValue: adcRaw,
      },
      'micropython'
    );
    setResult(res);
  };

  const pwm18 = result?.pwmDuty[18] ?? 0;
  const led2 = result?.pinStates[2] === 1 || result?.ledState;

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 06 · ESP32 DevKit V1 · 3.3V Logic
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">MicroPython GPIO, PWM &amp; ADC Workstation</h4>
        </div>
        <div className="flex gap-1.5">
          <button onClick={runScript} className="flex items-center gap-1 bg-[#141414] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]">
            <Play className="h-3 w-3" /> Execute
          </button>
          <button onClick={() => { setCode(DEFAULT_MP); setResult(null); }} className="border border-[#DCDCD6] p-1 text-[#5C5C58]">
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-2">
          <textarea
            value={code}
            onChange={(e) => { setCode(e.target.value); onInteracted(); }}
            spellCheck={false}
            rows={13}
            className="w-full border border-[#DCDCD6] bg-[#17191E] p-3 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB] focus:border-[#0284C7] focus:outline-none"
          />
          <label className="flex items-center gap-3 border border-[#EEEEEB] bg-[#FAFAF8] px-3 py-1.5 text-[11px]">
            <span className="font-mono text-[#5C5C58]">GPIO34 Analog (12-bit):</span>
            <input type="range" min={0} max={4095} value={adcRaw} onChange={(e) => { setAdcRaw(Number(e.target.value)); onInteracted(); }} className="flex-1 accent-[#0284C7]" />
            <span className="w-16 text-right font-mono font-semibold text-[#141414]">{adcRaw}</span>
          </label>
        </div>

        <div className="lg:col-span-2 space-y-2.5">
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="text-[#5C5C58]">GPIO2 Status LED</span>
              <span className={`px-1.5 py-0.5 font-semibold ${led2 ? 'bg-[#0284C7] text-white' : 'bg-[#EEEEEB] text-[#5C5C58]'}`}>
                {led2 ? 'HIGH (3.3V)' : 'LOW (0V)'}
              </span>
            </div>
            <div className="font-mono text-[10px] text-[#5C5C58]">GPIO18 PWM Duty: {pwm18}/1023 ({Math.round((pwm18 / 1023) * 100)}%)</div>
            {/* PWM Square Waveform SVG */}
            <svg viewBox="0 0 240 50" className="h-12 w-full border border-[#DCDCD6] bg-white">
              {(() => {
                const duty = Math.max(0.05, Math.min(0.95, pwm18 / 1023));
                const pts: string[] = [];
                for (let c = 0; c < 4; c++) {
                  const x0 = c * 60;
                  const x1 = x0 + 60 * duty;
                  const x2 = x0 + 60;
                  pts.push(`${x0},40 ${x0},10 ${x1},10 ${x1},40 ${x2},40`);
                }
                return <polyline fill="none" stroke="#0284C7" strokeWidth={2} points={pts.join(' ')} />;
              })()}
            </svg>
          </div>

          <div className="border border-[#DCDCD6] bg-[#141414] p-2.5 font-mono text-[10.5px] text-[#E5E7EB]">
            <div className="mb-1 flex items-center gap-1.5 text-[9.5px] uppercase tracking-wider text-[#9CA3AF]">
              <Terminal className="h-3 w-3" /> REPL Output
            </div>
            <div className="max-h-28 space-y-0.5 overflow-y-auto cp-scroll">
              {result?.stdout.map((l, i) => <div key={i} className="text-[#86EFAC]">&gt;&gt;&gt; {l}</div>)}
              {result?.errors.map((e, i) => <div key={i} className="text-[#FCA5A5]">Line {e.line}: {e.kind}: {e.message}</div>)}
              {!result && <div className="text-[#6B7280]">Execute to test GPIO, PWM, and ADC reads.</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
