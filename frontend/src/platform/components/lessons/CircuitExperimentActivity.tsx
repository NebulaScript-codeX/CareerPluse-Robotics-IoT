import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FlipHorizontal, AlertTriangle } from 'lucide-react';
import { soundEngine } from '../../engine/audio';
import { ArduinoSketchRunner } from '../../engine/cppRuntime';
import type { McuRuntimeState } from '../../types/platform';
import { CodeWorkspace } from '../CodeWorkspace';
import { SignalScope } from '../SignalScope';

interface CircuitExperimentActivityProps {
  title: string;
  prompt: string;
  kind:
    | 'ohms_law'
    | 'led_polarity'
    | 'gpio_output'
    | 'button_pullup'
    | 'pwm_adc'
    | 'troubleshoot_fault'
    | 'code_sandbox';
  onInteracted: () => void;
}

const DEFAULT_SANDBOX_CODE = `// Live Embedded C++ Sandbox
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  digitalWrite(9, HIGH);
  Serial.println("D9 HIGH -> LED ON (5.0V)");
  delay(500);
  digitalWrite(9, LOW);
  Serial.println("D9 LOW  -> LED OFF (0.0V)");
  delay(500);
}`;

const INITIAL_MCU_STATE: McuRuntimeState = {
  running: false,
  compiled: false,
  compileError: null,
  compileErrorLine: null,
  pinModes: {},
  pinDigital: {},
  pinPwm: {},
  pinVoltage: {},
  serialLines: [],
  millisElapsed: 0,
  loopIterations: 0,
  boardType: 'arduino_uno',
  logicVoltage: 5,
};

export function CircuitExperimentActivity({
  title,
  prompt,
  kind,
  onInteracted,
}: CircuitExperimentActivityProps) {
  // Ohm's law state
  const [voltage, setVoltage] = useState(5.0);
  const [resistance, setResistance] = useState(220);

  // LED polarity state
  const [ledReversed, setLedReversed] = useState(false);

  // GPIO output state
  const [pinModeOut, setPinModeOut] = useState(true);
  const [gpioHigh, setGpioHigh] = useState(true);

  // Button pull-up state
  const [resMode, setResMode] = useState<'pullup' | 'pulldown' | 'floating'>('pullup');
  const [btnPressed, setBtnPressed] = useState(false);

  // PWM & ADC state
  const [potRaw, setPotRaw] = useState(512);
  const [adcBoard, setAdcBoard] = useState<'uno' | 'esp32'>('uno');

  // Troubleshoot fault state
  const [fault, setFault] = useState<'open' | 'reverse' | 'short' | 'fixed'>('open');

  // Code sandbox state
  const [code, setCode] = useState(DEFAULT_SANDBOX_CODE);
  const [mcuState, setMcuState] = useState<McuRuntimeState>(INITIAL_MCU_STATE);
  const runnerRef = useRef<ArduinoSketchRunner | null>(null);
  const timerRef = useRef<number | null>(null);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (kind !== 'code_sandbox') return;
    const runner = new ArduinoSketchRunner('arduino_uno', () => 2.5);
    runnerRef.current = runner;
    return () => {
      stopTimer();
      runner.stop();
    };
  }, [kind]);

  const handleRunCode = () => {
    onInteracted();
    const runner = runnerRef.current;
    if (!runner) return;
    stopTimer();
    const next = runner.compileAndStart(code);
    setMcuState(next);
    if (next.running) {
      timerRef.current = window.setInterval(() => {
        setMcuState(runner.tick(100));
      }, 100);
    }
  };

  const handleStopCode = () => {
    stopTimer();
    const runner = runnerRef.current;
    if (runner) {
      setMcuState(runner.stop());
    } else {
      setMcuState((prev) => ({ ...prev, running: false }));
    }
  };

  // Calculations
  const vLed = voltage >= 2.0 ? 2.0 : voltage;
  const vRes = Math.max(0, voltage - vLed);
  const currentMa = (vRes / resistance) * 1000;
  const powerMw = vRes * currentMa;
  const overCurrent = currentMa > 25;

  const adcMax = adcBoard === 'uno' ? 1023 : 4095;
  const adcVref = adcBoard === 'uno' ? 5.0 : 3.3;
  const adcScaled = Math.round((potRaw / 1023) * adcMax);
  const adcVolts = (adcScaled / adcMax) * adcVref;
  const pwmDuty = Math.round((potRaw / 1023) * 100);
  const pwmByte = Math.round((potRaw / 1023) * 255);

  const btnVoltage =
    resMode === 'pullup'
      ? btnPressed ? 0.0 : 5.0
      : resMode === 'pulldown'
        ? btnPressed ? 5.0 : 0.0
        : btnPressed ? 5.0 : null;

  return (
    <div className="space-y-5 cp-panel-enter">
      <div className="space-y-1">
        <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141414]">{title}</h2>
        <p className="text-[14px] text-[#5C5C58] max-w-[66ch]">{prompt}</p>
      </div>

      {/* 1. OHM'S LAW */}
      {kind === 'ohms_law' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 border border-[#DCDCD6] bg-white p-5 sm:grid-cols-2">
            <div>
              <div className="flex justify-between text-[12.5px]">
                <span className="text-[#5C5C58]">Supply Voltage (V<sub>s</sub>)</span>
                <span className="font-mono font-bold tabular-nums">{voltage.toFixed(1)} V</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={12}
                step={0.5}
                value={voltage}
                onChange={(e) => {
                  setVoltage(Number(e.target.value));
                  onInteracted();
                }}
                className="mt-2 w-full accent-[#141414]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[12.5px]">
                <span className="text-[#5C5C58]">Series Resistor (R)</span>
                <span className="font-mono font-bold tabular-nums">{resistance} Ω</span>
              </div>
              <input
                type="range"
                min={47}
                max={1000}
                step={10}
                value={resistance}
                onChange={(e) => {
                  setResistance(Number(e.target.value));
                  onInteracted();
                }}
                className="mt-2 w-full accent-[#141414]"
              />
            </div>
          </div>

          <div className="cp-schematic-bg border border-[#DCDCD6] p-5">
            <svg viewBox="0 0 600 130" className="w-full h-32">
              <rect x="60" y="24" width="480" height="82" fill="none" stroke="#141414" strokeWidth="2.2" />
              {currentMa > 0.2 && (
                <rect
                  x="60"
                  y="24"
                  width="480"
                  height="82"
                  fill="none"
                  stroke={overCurrent ? '#B42318' : '#C7A42E'}
                  strokeWidth="2.2"
                  className="cp-flow-dash"
                />
              )}
              <rect x="28" y="46" width="64" height="38" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
              <text x="60" y="69" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="IBM Plex Mono">{voltage.toFixed(1)}V</text>
              <rect x="242" y="10" width="116" height="28" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
              <text x="300" y="28" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono">R = {resistance} Ω</text>
              <circle
                cx="540"
                cy="65"
                r="22"
                fill={currentMa > 0.5 ? (overCurrent ? '#FCA5A5' : '#FDE68A') : '#FFFFFF'}
                stroke="#141414"
                strokeWidth="2"
              />
              <text x="540" y="69" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono">LED</text>
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-[#DCDCD6] bg-white p-3.5">
              <div className="text-[11px] text-[#5C5C58]">Resistor Drop (V<sub>R</sub>)</div>
              <div className="mt-1 font-mono text-[20px] font-bold tabular-nums">{vRes.toFixed(2)} V</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-3.5">
              <div className="text-[11px] text-[#5C5C58]">Loop Current (I)</div>
              <div className={`mt-1 font-mono text-[20px] font-bold tabular-nums ${overCurrent ? 'text-[#B42318]' : 'text-[#1D6E48]'}`}>
                {currentMa.toFixed(1)} mA
              </div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-3.5">
              <div className="text-[11px] text-[#5C5C58]">Resistor Power (P)</div>
              <div className="mt-1 font-mono text-[20px] font-bold tabular-nums">{powerMw.toFixed(0)} mW</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-3.5">
              <div className="text-[11px] text-[#5C5C58]">LED Safety</div>
              <div className={`mt-1 text-[13px] font-semibold ${overCurrent ? 'text-[#B42318]' : currentMa >= 4 ? 'text-[#1D6E48]' : 'text-[#5C5C58]'}`}>
                {overCurrent ? 'Over-current risk' : currentMa >= 4 ? 'Safe & bright' : currentMa > 0.2 ? 'Very dim' : 'Below Vf'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. LED POLARITY */}
      {kind === 'led_polarity' && (
        <div className="border border-[#DCDCD6] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-semibold text-[#141414]">
                Orientation: {ledReversed ? 'Reverse Biased (Cathode → +5V)' : 'Forward Biased (Anode → +5V)'}
              </div>
              <div className="mt-1 font-mono text-[12px] text-[#5C5C58]">
                {ledReversed ? 'Measured current: 0.0 mA · LED blocked' : 'Measured current: 13.6 mA · LED conducting'}
              </div>
            </div>
            <button
              onClick={() => {
                setLedReversed((v) => !v);
                soundEngine.click();
                onInteracted();
              }}
              className="flex items-center gap-2 bg-[#141414] px-4 py-2 text-[12.5px] font-medium text-white"
            >
              <FlipHorizontal className="h-4 w-4" />
              Flip LED Orientation
            </button>
          </div>
          <div className={`border p-4 text-[13px] ${ledReversed ? 'border-[#B42318]/40 bg-[#FEF3F2] text-[#B42318]' : 'border-[#1D6E48]/40 bg-[#EFFAF4] text-[#1D6E48]'}`}>
            {ledReversed
              ? 'An LED is a diode: reversing the anode and cathode blocks electron flow completely. Always align the flat flange edge toward GND.'
              : 'Forward bias lowers the P-N junction barrier (~2.0 V for red), allowing safe regulated current to emit light.'}
          </div>
        </div>
      )}

      {/* 3. GPIO OUTPUT */}
      {kind === 'gpio_output' && (
        <div className="border border-[#DCDCD6] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                setPinModeOut((v) => !v);
                soundEngine.click();
                onInteracted();
              }}
              className={`border px-3.5 py-2 font-mono text-[12px] font-medium ${
                pinModeOut ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-[#FAFAF8] text-[#141414]'
              }`}
            >
              pinMode(9, {pinModeOut ? 'OUTPUT' : 'INPUT'});
            </button>
            <button
              onClick={() => {
                setGpioHigh((v) => !v);
                soundEngine.click();
                onInteracted();
              }}
              className={`border px-3.5 py-2 font-mono text-[12px] font-medium ${
                gpioHigh ? 'border-[#C7A42E] bg-[#F7F2DF] text-[#141414]' : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
              }`}
            >
              digitalWrite(9, {gpioHigh ? 'HIGH' : 'LOW'});
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-[#EEEEEB] pt-4 sm:grid-cols-3">
            <div>
              <div className="text-[11px] text-[#5C5C58]">Pin D9 Voltage</div>
              <div className="font-mono text-[20px] font-bold">
                {pinModeOut ? (gpioHigh ? '5.0 V' : '0.0 V') : 'High-Z'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5C5C58]">LED Brightness</div>
              <div className={`text-[14px] font-semibold mt-1 ${pinModeOut && gpioHigh ? 'text-[#1D6E48]' : 'text-[#5C5C58]'}`}>
                {pinModeOut && gpioHigh ? 'ON (13.6 mA)' : !pinModeOut && gpioHigh ? 'Barely visible (pull-up only)' : 'OFF (0 mA)'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5C5C58]">Diagnosis</div>
              <div className="text-[12.5px] text-[#3F3F3B] mt-0.5">
                {pinModeOut ? 'Output driver active.' : 'Remember to call OUTPUT in setup()!'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. BUTTON PULL-UP / PULL-DOWN */}
      {kind === 'button_pullup' && (
        <div className="border border-[#DCDCD6] bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 border border-[#DCDCD6] bg-[#F6F6F4] p-0.5">
              {([
                { id: 'pullup', label: 'INPUT_PULLUP' },
                { id: 'pulldown', label: 'Pull-Down (10kΩ)' },
                { id: 'floating', label: 'Floating (No Resistor)' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    setResMode(m.id);
                    onInteracted();
                  }}
                  className={`px-3 py-1 text-[12px] font-medium ${resMode === m.id ? 'bg-white text-[#141414] shadow-xs' : 'text-[#5C5C58]'}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setBtnPressed((v) => !v);
                soundEngine.click();
                onInteracted();
              }}
              className={`px-4 py-2 text-[12.5px] font-medium ${btnPressed ? 'bg-[#C7A42E] text-[#141414]' : 'bg-[#141414] text-white'}`}
            >
              {btnPressed ? 'Release Button' : 'Press Button'}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 border-t border-[#EEEEEB] pt-4 sm:grid-cols-3">
            <div>
              <div className="text-[11px] text-[#5C5C58]">Pin D2 Voltage</div>
              <div className="font-mono text-[20px] font-bold">
                {btnVoltage === null ? 'UNSTABLE (~1.8–3.2V)' : `${btnVoltage.toFixed(1)} V`}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5C5C58]">digitalRead(2)</div>
              <div className={`font-mono text-[20px] font-bold ${btnVoltage === null ? 'text-[#B42318]' : 'text-[#141414]'}`}>
                {btnVoltage === null ? 'RANDOM 0/1' : btnVoltage > 2.5 ? 'HIGH (1)' : 'LOW (0)'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5C5C58]">Engineering Note</div>
              <div className="text-[12.5px] text-[#3F3F3B] mt-0.5">
                {resMode === 'pullup'
                  ? 'Active-LOW: idle reads HIGH, pressing pulls cleanly to GND.'
                  : resMode === 'pulldown'
                    ? 'Active-HIGH: external 10 kΩ anchors idle state at 0 V.'
                    : 'Never leave an input unanchored — stray noise causes false triggers.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. PWM & ADC */}
      {kind === 'pwm_adc' && (
        <div className="space-y-4">
          <div className="border border-[#DCDCD6] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px]">
                <div className="flex justify-between text-[12.5px]">
                  <span className="text-[#5C5C58]">Potentiometer Position</span>
                  <span className="font-mono font-bold tabular-nums">{pwmDuty}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1023}
                  value={potRaw}
                  onChange={(e) => {
                    setPotRaw(Number(e.target.value));
                    onInteracted();
                  }}
                  className="mt-2 w-full accent-[#141414]"
                />
              </div>
              <div className="flex gap-1 border border-[#DCDCD6] bg-[#F6F6F4] p-0.5">
                <button
                  onClick={() => {
                    setAdcBoard('uno');
                    onInteracted();
                  }}
                  className={`px-3 py-1 text-[11.5px] font-medium ${adcBoard === 'uno' ? 'bg-white text-[#141414]' : 'text-[#5C5C58]'}`}
                >
                  UNO (10-bit)
                </button>
                <button
                  onClick={() => {
                    setAdcBoard('esp32');
                    onInteracted();
                  }}
                  className={`px-3 py-1 text-[11.5px] font-medium ${adcBoard === 'esp32' ? 'bg-white text-[#141414]' : 'text-[#5C5C58]'}`}
                >
                  ESP32 (12-bit)
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-[#EEEEEB] pt-4 sm:grid-cols-4">
              <div>
                <div className="text-[11px] text-[#5C5C58]">Input Voltage</div>
                <div className="font-mono text-[18px] font-bold">{adcVolts.toFixed(2)} V</div>
              </div>
              <div>
                <div className="text-[11px] text-[#5C5C58]">analogRead()</div>
                <div className="font-mono text-[18px] font-bold">{adcScaled} / {adcMax}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#5C5C58]">analogWrite()</div>
                <div className="font-mono text-[18px] font-bold">{pwmByte} / 255</div>
              </div>
              <div>
                <div className="text-[11px] text-[#5C5C58]">Simulated LED</div>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className="h-5 w-5 border border-[#141414]"
                    style={{ backgroundColor: `rgba(199, 164, 46, ${0.08 + (pwmDuty / 100) * 0.92})` }}
                  />
                  <span className="font-mono text-[12px]">{pwmDuty}%</span>
                </div>
              </div>
            </div>
          </div>
          <SignalScope mode="pwm" amplitudeV={adcVref} dutyCycle={pwmDuty} height={150} />
        </div>
      )}

      {/* 6. TROUBLESHOOT FAULT LAB */}
      {kind === 'troubleshoot_fault' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {([
              { id: 'open', label: 'Fault 1: Open Wire' },
              { id: 'reverse', label: 'Fault 2: Reversed LED' },
              { id: 'short', label: 'Fault 3: Shorted Resistor' },
              { id: 'fixed', label: 'Repaired Circuit' },
            ] as const).map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setFault(f.id);
                  soundEngine.click();
                  onInteracted();
                }}
                className={`border px-3 py-1.5 text-[12px] font-medium ${
                  fault === f.id ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] bg-white text-[#141414]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 border border-[#DCDCD6] bg-white p-5 sm:grid-cols-3">
            <div>
              <div className="text-[11px] text-[#5C5C58]">DMM Supply Rail</div>
              <div className="font-mono text-[20px] font-bold">{fault === 'short' ? '0.8 V (sag)' : '5.00 V'}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#5C5C58]">DMM Current</div>
              <div className={`font-mono text-[20px] font-bold ${fault === 'short' ? 'text-[#B42318]' : fault === 'fixed' ? 'text-[#1D6E48]' : 'text-[#5C5C58]'}`}>
                {fault === 'open' ? '0.0 mA' : fault === 'reverse' ? '0.0 mA' : fault === 'short' ? '85+ mA' : '13.6 mA'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#5C5C58]">Root Cause / Action</div>
              <div className="mt-0.5 flex items-start gap-1.5 text-[12.5px] font-medium">
                {fault === 'fixed' ? (
                  <>
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1D6E48]" />
                    <span className="text-[#1D6E48]">Verified closed loop within safe LED rating.</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B13]" />
                    <span>
                      {fault === 'open'
                        ? 'Continuity test fails on return wire — reseat GND jumper.'
                        : fault === 'reverse'
                          ? 'Full 5 V drops across LED with 0 mA — flip LED orientation.'
                          : 'Resistor legs share one breadboard column — move across the center gap.'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. LIVE EMBEDDED C++ SANDBOX */}
      {kind === 'code_sandbox' && (
        <div className="h-[400px] border border-[#DCDCD6] overflow-hidden">
          <CodeWorkspace
            code={code}
            onChangeCode={(next) => {
              setCode(next);
              onInteracted();
            }}
            defaultCode={DEFAULT_SANDBOX_CODE}
            mcuState={mcuState}
            onRunCode={handleRunCode}
            onStopCode={handleStopCode}
            onResetCode={() => {
              handleStopCode();
              setMcuState(INITIAL_MCU_STATE);
            }}
            compact
          />
        </div>
      )}
    </div>
  );
}
