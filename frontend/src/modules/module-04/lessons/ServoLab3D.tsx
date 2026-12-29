import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCw } from 'lucide-react';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface ServoLab3DProps {
  onInteracted: () => void;
}

/**
 * Interactive 3D SG90 Servo Motor Lab.
 * Translucent blue housing reveals internal gear train & feedback potentiometer.
 * Students command angle (0–180°) or pulse width (500–2500 µs at 50 Hz) and watch
 * damped closed-loop slewing plus the live PWM waveform SVG.
 */
export function ServoLab3D({ onInteracted }: ServoLab3DProps) {
  const [pulseUs, setPulseUs] = useState(1500);
  const [actualAngle, setActualAngle] = useState(90);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);

  const targetAngle = Math.round(((pulseUs - 500) / 2000) * 180);
  const dutyPct = (pulseUs / 20000) * 100;

  const targetRef = useRef(targetAngle);
  targetRef.current = targetAngle;
  const actualRef = useRef(actualAngle);

  useEffect(() => {
    const id = window.setInterval(() => {
      const diff = targetRef.current - actualRef.current;
      if (Math.abs(diff) < 0.4) {
        if (actualRef.current !== targetRef.current) {
          actualRef.current = targetRef.current;
          setActualAngle(targetRef.current);
        }
        return;
      }
      // Realistic SG90 unloaded slew ≈ 60°/0.12s (500°/s), lightly damped
      const step = Math.sign(diff) * Math.min(Math.abs(diff), 10);
      actualRef.current = Math.round((actualRef.current + step) * 10) / 10;
      setActualAngle(actualRef.current);
    }, 30);
    return () => window.clearInterval(id);
  }, []);

  // Build 50 Hz PWM SVG waveform (2 periods = 40 ms window)
  const w = 440;
  const h = 76;
  const padX = 12;
  const usableW = w - padX * 2;
  const pW = usableW / 2;
  const hiW = Math.max(8, (pulseUs / 20000) * pW * 3.2); // slightly scaled pulse visual width for legibility
  const yLo = 60;
  const yHi = 18;
  const wavePath = `M ${padX} ${yLo} L ${padX} ${yHi} L ${padX + hiW} ${yHi} L ${padX + hiW} ${yLo} L ${padX + pW} ${yLo} L ${padX + pW} ${yHi} L ${padX + pW + hiW} ${yHi} L ${padX + pW + hiW} ${yLo} L ${padX + usableW} ${yLo}`;

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[2.7, 2.5, 3.4]}
          cameraTarget={[0, 0.72, 0]}
          className="h-[340px] w-full"
          onInteract={onInteracted}
          onPinClick={(label, desc) => {
            setPinInfo({ label, desc });
            onInteracted();
          }}
          onBuild={({ scene }) => {
            const grp = new THREE.Group();
            scene.add(grp);

            // Translucent SG90 blue case exposing internal gears
            const body = new THREE.Mesh(
              new THREE.BoxGeometry(1.42, 1.32, 0.72),
              new THREE.MeshPhysicalMaterial({
                color: 0x0b7ec8,
                roughness: 0.22,
                metalness: 0.05,
                transparent: true,
                opacity: 0.56,
              })
            );
            body.position.set(0, 0.66, 0);
            body.castShadow = true;
            grp.add(body);

            // Mounting ears
            const ears = new THREE.Mesh(
              new THREE.BoxGeometry(2.0, 0.14, 0.72),
              new THREE.MeshStandardMaterial({ color: 0x0966a3, roughness: 0.35 })
            );
            ears.position.set(0, 1.0, 0);
            grp.add(ears);

            // Internal brass/nylon gears visible through translucent housing
            const gear1 = new THREE.Mesh(
              new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12),
              new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.45 })
            );
            gear1.position.set(-0.28, 0.85, 0);
            const gear2 = new THREE.Mesh(
              new THREE.CylinderGeometry(0.3, 0.3, 0.18, 16),
              new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.32, metalness: 0.72 })
            );
            gear2.position.set(0.32, 0.92, 0);
            const potBlock = new THREE.Mesh(
              new THREE.BoxGeometry(0.32, 0.26, 0.34),
              new THREE.MeshStandardMaterial({ color: 0x1f2226, roughness: 0.6 })
            );
            potBlock.position.set(0.32, 0.46, 0);
            grp.add(gear1, gear2, potBlock);

            // Output spline turret
            const turret = new THREE.Mesh(
              new THREE.CylinderGeometry(0.32, 0.32, 0.28, 22),
              new THREE.MeshStandardMaterial({ color: 0x0966a3, roughness: 0.35 })
            );
            turret.position.set(0.32, 1.4, 0);
            grp.add(turret);

            // Rotating horn + pointer marker
            const hornPivot = new THREE.Group();
            hornPivot.position.set(0.32, 1.58, 0);
            grp.add(hornPivot);

            const hornHub = new THREE.Mesh(
              new THREE.CylinderGeometry(0.16, 0.16, 0.1, 18),
              new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.32 })
            );
            const hornArm = new THREE.Mesh(
              new THREE.BoxGeometry(0.95, 0.08, 0.18),
              new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.32 })
            );
            hornArm.position.x = 0.42;
            const hornTip = new THREE.Mesh(
              new THREE.BoxGeometry(0.14, 0.11, 0.14),
              new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.35 })
            );
            hornTip.position.x = 0.85;
            hornPivot.add(hornHub, hornArm, hornTip);

            // Target ghost arc indicator
            const targetMarkerPivot = new THREE.Group();
            targetMarkerPivot.position.set(0.32, 1.5, 0);
            const targetNeedle = new THREE.Mesh(
              new THREE.BoxGeometry(1.08, 0.02, 0.04),
              new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.72 })
            );
            targetNeedle.position.x = 0.54;
            targetMarkerPivot.add(targetNeedle);
            grp.add(targetMarkerPivot);

            // Degree dial ring sitting on bench top level around shaft
            const dialArc = new THREE.Mesh(
              new THREE.RingGeometry(0.95, 1.12, 36, 1, 0, Math.PI),
              new THREE.MeshBasicMaterial({ color: 0x141414, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
            );
            dialArc.rotation.x = -Math.PI / 2;
            dialArc.position.set(0.32, 1.46, 0);
            grp.add(dialArc);

            // 3 clickable servo wire pins exiting left side
            const wireDefs = [
              { z: -0.14, col: 0x6b3e26, label: 'GND (Brown)', desc: 'Reference ground shared between the external 5V supply and Arduino GND.' },
              { z: 0, col: 0xc92a2a, label: 'VCC +5V (Red)', desc: 'Power supply for the internal DC motor (typically 4.8V–6V).' },
              { z: 0.14, col: 0xe67700, label: 'PWM Signal (Orange)', desc: '50 Hz control pulse: 500 µs = 0°, 1500 µs = 90°, 2500 µs = 180°.' },
            ];
            wireDefs.forEach((wDef) => {
              const wire = new THREE.Mesh(
                new THREE.CylinderGeometry(0.036, 0.036, 0.65, 10),
                new THREE.MeshStandardMaterial({ color: wDef.col, roughness: 0.48 })
              );
              wire.rotation.z = Math.PI / 2;
              wire.position.set(-1.02, 0.24, wDef.z);
              wire.userData = { isTerminal: true, terminalLabel: wDef.label, terminalDesc: wDef.desc };
              grp.add(wire);
            });

            let visualDeg = actualRef.current;
            return {
              update(_elapsed, dt) {
                visualDeg = THREE.MathUtils.damp(visualDeg, targetRef.current, 10, dt);
                const rad = THREE.MathUtils.degToRad(visualDeg);
                hornPivot.rotation.y = rad;
                targetMarkerPivot.rotation.y = THREE.MathUtils.degToRad(targetRef.current);
                gear2.rotation.y = rad;
                gear1.rotation.y = -rad * 2.5;
              },
            };
          }}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 border border-[#DCDCD6] bg-white/95 px-3 py-1.5 font-mono text-[11px]">
          <span className="text-[#0284C7]">— Commanded</span>
          <span className="text-[#855B14]">■ Actual Horn</span>
        </div>
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5 border border-[#DCDCD6] bg-white/95 px-2.5 py-1 text-[11px] text-[#5C5C58]">
          <RotateCw className="h-3 w-3" />
          Drag to orbit · Click Brown / Red / Orange servo leads
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-4 py-2 text-[12.5px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      {/* Telemetry + PWM SVG */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="grid grid-cols-3 gap-3 lg:col-span-6">
          <div className="border border-[#DCDCD6] bg-white p-3">
            <div className="text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">Target Angle</div>
            <div className="mt-1 font-mono text-[20px] font-bold text-[#0284C7]">{targetAngle}°</div>
          </div>
          <div className="border border-[#DCDCD6] bg-white p-3">
            <div className="text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">Actual Shaft</div>
            <div className="mt-1 font-mono text-[20px] font-bold text-[#141414]">{Math.round(actualAngle)}°</div>
          </div>
          <div className="border border-[#DCDCD6] bg-white p-3">
            <div className="text-[10px] uppercase tracking-[0.05em] text-[#5C5C58]">Pulse Width</div>
            <div className="mt-1 font-mono text-[20px] font-bold text-[#1D6E48]">{pulseUs} µs</div>
            <div className="text-[10px] text-[#8E8E88]">{dutyPct.toFixed(1)}% @ 50 Hz</div>
          </div>
        </div>

        <div className="border border-[#DCDCD6] bg-white p-2.5 lg:col-span-6">
          <div className="mb-1 flex items-center justify-between text-[10.5px] text-[#5C5C58]">
            <span className="font-semibold text-[#141414]">50 Hz Servo Control Waveform (Period = 20 ms)</span>
            <span className="font-mono">HIGH: {pulseUs} µs</span>
          </div>
          <svg viewBox={`0 0 ${w} ${h}`} className="h-[68px] w-full bg-[#FAFAF8]">
            <line x1={padX} y1={yLo} x2={w - padX} y2={yLo} stroke="#DCDCD6" strokeWidth="1" />
            <line x1={padX} y1={yHi} x2={w - padX} y2={yHi} stroke="#EFEFEA" strokeDasharray="3 3" strokeWidth="1" />
            <path d={wavePath} fill="none" stroke="#0284C7" strokeWidth="2.2" />
            <text x={padX + 4} y={13} fontSize="9" fill="#5C5C58" fontFamily="monospace">5V HIGH</text>
            <text x={padX + 4} y={71} fontSize="9" fill="#5C5C58" fontFamily="monospace">0V LOW · 20 ms frame</text>
          </svg>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-12">
        <label className="space-y-1.5 md:col-span-5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Commanded Angle (0–180°)</span>
            <span className="font-mono">{targetAngle}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={180}
            value={targetAngle}
            onChange={(e) => {
              const deg = Number(e.target.value);
              setPulseUs(Math.round(500 + (deg / 180) * 2000));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1.5 md:col-span-4">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Raw Pulse Width (µs)</span>
            <span className="font-mono">{pulseUs} µs</span>
          </div>
          <input
            type="range"
            min={500}
            max={2500}
            step={10}
            value={pulseUs}
            onChange={(e) => {
              setPulseUs(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
        </label>

        <div className="flex items-end gap-1.5 md:col-span-3">
          {[0, 90, 180].map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => {
                setPulseUs(Math.round(500 + (deg / 180) * 2000));
                onInteracted();
              }}
              className={`flex-1 border px-2 py-2 font-mono text-[11.5px] font-semibold ${
                targetAngle === deg
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
              }`}
            >
              {deg}°
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
