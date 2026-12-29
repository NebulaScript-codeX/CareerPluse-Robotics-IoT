import { useState } from 'react';
import { Play, RotateCcw, Terminal } from 'lucide-react';
import { ArduinoSketchRunner, createInitialMcuState } from '../../../platform/engine/cppRuntime';
import type { McuRuntimeState } from '../../../platform/types/platform';

interface EmbeddedCppLabProps {
  onInteracted: () => void;
}

const DEFAULT_CPP = `// CareerPluse Embedded C++ Workstation (Arduino UNO R3)
const int LED_PIN = 13;
const int MOTOR_PWM = 9;

void setup() {
  pinMode(LED_PIN, OUTPUT);
  pinMode(MOTOR_PWM, OUTPUT);
  Serial.begin(9600);
  Serial.println("UNO Hardware Initialized");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  analogWrite(MOTOR_PWM, 190);
  Serial.println("Motor PWM: 190/255 (~75%)");
  delay(500);
  digitalWrite(LED_PIN, LOW);
  analogWrite(MOTOR_PWM, 80);
  Serial.println("Motor PWM: 80/255 (~31%)");
  delay(500);
}`;

export function EmbeddedCppLab({ onInteracted }: EmbeddedCppLabProps) {
  const [code, setCode] = useState(DEFAULT_CPP);
  const [mcu, setMcu] = useState<McuRuntimeState>(() => createInitialMcuState('arduino_uno'));

  const runSketch = () => {
    onInteracted();
    const runner = new ArduinoSketchRunner('arduino_uno', () => 2.5);
    let state = runner.compileAndStart(code);
    if (!state.compileError) {
      for (let i = 0; i < 6; i++) {
        state = runner.tick(300);
      }
    }
    setMcu({ ...state, serialLines: [...state.serialLines] });
  };

  const pwm9 = mcu.pinPwm[9] ?? 0;
  const led13 = mcu.pinDigital[13] === 1;

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 06 · Emulated Arduino C++ Runtime
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Embedded C++ (setup / loop) Workstation</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={runSketch}
            className="flex items-center gap-1 bg-[#141414] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#2E2E2E]"
          >
            <Play className="h-3 w-3" /> Compile &amp; Step
          </button>
          <button
            onClick={() => {
              setCode(DEFAULT_CPP);
              setMcu(createInitialMcuState('arduino_uno'));
            }}
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
        <textarea
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            onInteracted();
          }}
          spellCheck={false}
          rows={13}
          className="lg:col-span-3 w-full border border-[#DCDCD6] bg-[#17191E] p-3 font-mono text-[11.5px] leading-relaxed text-[#E5E7EB] focus:border-[#0284C7] focus:outline-none"
        />

        <div className="lg:col-span-2 space-y-2.5">
          <div className="border border-[#DCDCD6] bg-[#FAFAF8] p-3 space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5C58]">Simulated Hardware State</div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="flex items-center justify-between border border-[#DCDCD6] bg-white px-2.5 py-2">
                <span>D13 LED</span>
                <span className={`h-3 w-3 rounded-full ${led13 ? 'bg-[#10B981]' : 'bg-[#D4D4CE]'}`} />
              </div>
              <div className="border border-[#DCDCD6] bg-white px-2.5 py-2">
                <div className="text-[9px] text-[#8E8E88]">D9 PWM Duty</div>
                <div className="font-semibold text-[#0284C7]">{pwm9}/255 ({Math.round((pwm9 / 255) * 100)}%)</div>
              </div>
            </div>
            <div className="h-2 w-full bg-[#EEEEEB]">
              <div className="h-full bg-[#0284C7] transition-all" style={{ width: `${Math.round((pwm9 / 255) * 100)}%` }} />
            </div>
            {mcu.compileError && (
              <div className="border border-[#B42318]/40 bg-[#FEF3F2] px-2 py-1 font-mono text-[10px] text-[#B42318]">
                {mcu.compileError}
              </div>
            )}
          </div>

          <div className="border border-[#DCDCD6] bg-[#141414] p-2.5 font-mono text-[10.5px] text-[#E5E7EB]">
            <div className="mb-1 flex items-center gap-1.5 text-[9.5px] uppercase tracking-wider text-[#9CA3AF]">
              <Terminal className="h-3 w-3" /> Serial Monitor (9600 baud)
            </div>
            <div className="max-h-32 space-y-0.5 overflow-y-auto cp-scroll">
              {mcu.serialLines.map((l, i) => (
                <div key={i} className="text-[#BAE6FD]">{l}</div>
              ))}
              {mcu.serialLines.length === 0 && <div className="text-[#6B7280]">Click Compile &amp; Step to inspect Serial logs.</div>}
            </div>
          </div>
        </div>
      </div>
      <div className="text-[10px] text-[#8E8E88]">
        Runtime note: Uses CareerPluse&apos;s built-in Arduino behavioral emulator (`cppRuntime.ts`), not an AVR GCC compiler toolchain.
      </div>
    </div>
  );
}
