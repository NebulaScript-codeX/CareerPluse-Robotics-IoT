import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArduinoSketchRunner, createInitialMcuState } from '../../../platform/engine/cppRuntime';
import { CodeWorkspace } from '../../../platform/components/CodeWorkspace';
import { SignalScope } from '../../../platform/components/SignalScope';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface MotorControlStationProps {
  onInteracted: () => void;
}

const DEFAULT_MOTOR_SKETCH = `// L298N Speed & Direction Sketch
// ENA (PWM speed) -> Pin 9, IN1 -> Pin 7, IN2 -> Pin 8
int speedPwm = 190; // 0..255 (~75% duty)

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  Serial.println("Motor driver initialized.");
}

void loop() {
  digitalWrite(7, HIGH);
  digitalWrite(8, LOW);
  analogWrite(9, speedPwm);
  Serial.print("FWD PWM=");
  Serial.println(speedPwm);
  delay(800);
}`;

/**
 * Integrated Speed & Direction Control Station combining:
 * - PWM duty cycle, direction (FWD / REV / BRAKE), acceleration ramp
 * - Live spinning 3D rotor synced to effective speed
 * - SignalScope PWM trace
 * - Real embedded C++ editor/runner via ArduinoSketchRunner
 */
export function MotorControlStation({ onInteracted }: MotorControlStationProps) {
  const [dutyPct, setDutyPct] = useState(75);
  const [dir, setDir] = useState<'FWD' | 'REV' | 'BRAKE'>('FWD');
  const [rampRate, setRampRate] = useState(40); // % per sec
  const [currentSpeedPct, setCurrentSpeedPct] = useState(0);
  const [code, setCode] = useState(DEFAULT_MOTOR_SKETCH);
  const [mcuState, setMcuState] = useState(() => createInitialMcuState('arduino_uno'));

  const runnerRef = useRef<ArduinoSketchRunner | null>(null);
  const targetSpeedPct = dir === 'BRAKE' ? 0 : dir === 'FWD' ? dutyPct : -dutyPct;
  const speedRef = useRef(0);
  speedRef.current = currentSpeedPct;

  useEffect(() => {
    const id = window.setInterval(() => {
      setCurrentSpeedPct((prev) => {
        const step = rampRate * 0.05;
        const diff = targetSpeedPct - prev;
        if (Math.abs(diff) <= step) return targetSpeedPct;
        return prev + Math.sign(diff) * step;
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [targetSpeedPct, rampRate]);

  useEffect(() => {
    if (!mcuState.running) return;
    const id = window.setInterval(() => {
      const r = runnerRef.current;
      if (!r) return;
      const snap = r.tick(200);
      setMcuState(snap);
      // Sync live PWM and direction from student's sketch
      const pwm9 = snap.pinPwm[9] ?? (snap.pinDigital[9] ? 255 : 0);
      const in1 = snap.pinDigital[7] ?? 0;
      const in2 = snap.pinDigital[8] ?? 0;
      setDutyPct(Math.round((pwm9 / 255) * 100));
      if (in1 === 1 && in2 === 0) setDir('FWD');
      else if (in1 === 0 && in2 === 1) setDir('REV');
      else setDir('BRAKE');
    }, 200);
    return () => window.clearInterval(id);
  }, [mcuState.running]);

  useEffect(() => {
    return () => {
      runnerRef.current?.stop();
    };
  }, []);

  const handleRun = () => {
    if (!runnerRef.current) {
      runnerRef.current = new ArduinoSketchRunner('arduino_uno', () => 0);
    }
    const snap = runnerRef.current.compileAndStart(code);
    setMcuState(snap);
    onInteracted();
  };

  const handleStop = () => {
    if (runnerRef.current) {
      setMcuState(runnerRef.current.stop());
    }
  };

  const effectiveVoltage = ((Math.abs(currentSpeedPct) / 100) * 12).toFixed(1);
  const rpmEst = Math.round((currentSpeedPct / 100) * 320);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <LabStage3D
            cameraPos={[2.2, 2.0, 2.9]}
            cameraTarget={[0, 0.55, 0]}
            className="h-[240px] w-full"
            onInteract={onInteracted}
            onBuild={({ scene }) => {
              const body = new THREE.Mesh(
                new THREE.CylinderGeometry(0.45, 0.45, 0.9, 24),
                new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.4, metalness: 0.65 })
              );
              body.rotation.x = Math.PI / 2;
              body.position.set(0, 0.55, -0.2);
              body.castShadow = true;
              scene.add(body);

              const rotor = new THREE.Group();
              rotor.position.set(0, 0.55, 0.45);
              scene.add(rotor);

              const hub = new THREE.Mesh(
                new THREE.CylinderGeometry(0.26, 0.26, 0.14, 20),
                new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.35 })
              );
              hub.rotation.x = Math.PI / 2;
              const blade1 = new THREE.Mesh(
                new THREE.BoxGeometry(1.1, 0.12, 0.06),
                new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3 })
              );
              const blade2 = new THREE.Mesh(
                new THREE.BoxGeometry(0.12, 1.1, 0.06),
                new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.3 })
              );
              rotor.add(hub, blade1, blade2);

              let theta = 0;
              return {
                update(_elapsed, dt) {
                  theta -= (speedRef.current / 100) * 14 * dt;
                  rotor.rotation.z = theta;
                },
              };
            }}
          />

          <SignalScope
            mode="pwm"
            amplitudeV={12}
            dutyCycle={dir === 'BRAKE' ? 0 : dutyPct}
            height={110}
            label={`ENA PWM Output · ${Math.round((dutyPct / 100) * 255)}/255`}
          />

          <div className="grid grid-cols-3 gap-2">
            <div className="border border-[#DCDCD6] bg-white p-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">Speed</div>
              <div className="font-mono text-[17px] font-bold text-[#141414]">{rpmEst} RPM</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">Avg Voltage</div>
              <div className="font-mono text-[17px] font-bold text-[#0284C7]">{effectiveVoltage} V</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white p-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">Direction</div>
              <div className="font-mono text-[17px] font-bold text-[#1D6E48]">{dir}</div>
            </div>
          </div>
        </div>

        <div className="flex min-h-[420px] flex-col border border-[#DCDCD6] bg-white lg:col-span-6">
          <CodeWorkspace
            code={code}
            onChangeCode={(next) => {
              setCode(next);
              onInteracted();
            }}
            defaultCode={DEFAULT_MOTOR_SKETCH}
            mcuState={mcuState}
            onRunCode={handleRun}
            onStopCode={handleStop}
            onResetCode={() => {
              handleStop();
              setCode(DEFAULT_MOTOR_SKETCH);
            }}
            compact
          />
        </div>
      </div>

      {/* Direct Manual Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-3">
        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>PWM Duty Cycle</span>
            <span className="font-mono">{dutyPct}% ({Math.round((dutyPct / 100) * 255)}/255)</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={dutyPct}
            onChange={(e) => {
              handleStop();
              setDutyPct(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Acceleration Ramp</span>
            <span className="font-mono">{rampRate}% / s</span>
          </div>
          <input
            type="range"
            min={10}
            max={120}
            value={rampRate}
            onChange={(e) => {
              setRampRate(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="text-[12px] font-medium text-[#141414]">Direction Override</div>
          <div className="grid grid-cols-3 gap-1">
            {(['FWD', 'REV', 'BRAKE'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  handleStop();
                  setDir(d);
                  onInteracted();
                }}
                className={`border px-2 py-1.5 text-[11.5px] font-semibold ${
                  dir === d
                    ? 'border-[#141414] bg-[#141414] text-white'
                    : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
