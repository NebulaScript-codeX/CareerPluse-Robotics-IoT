import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeftRight, Play, RotateCw, Square, StepForward } from 'lucide-react';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface StepperLab3DProps {
  onInteracted: () => void;
}

type StepMode = 'full' | 'half' | 'micro';

const FULL_SEQ: [number, number, number, number][] = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];

const HALF_SEQ: [number, number, number, number][] = [
  [1, 0, 0, 0],
  [1, 1, 0, 0],
  [0, 1, 0, 0],
  [0, 1, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 1],
  [0, 0, 0, 1],
  [1, 0, 0, 1],
];

const MICRO_SEQ: [number, number, number, number][] = [
  [1.0, 0.0, 0.0, 0.0],
  [0.92, 0.38, 0.0, 0.0],
  [0.71, 0.71, 0.0, 0.0],
  [0.38, 0.92, 0.0, 0.0],
  [0.0, 1.0, 0.0, 0.0],
  [0.0, 0.92, 0.38, 0.0],
  [0.0, 0.71, 0.71, 0.0],
  [0.0, 0.38, 0.92, 0.0],
  [0.0, 0.0, 1.0, 0.0],
  [0.0, 0.0, 0.92, 0.38],
  [0.0, 0.0, 0.71, 0.71],
  [0.0, 0.0, 0.38, 0.92],
  [0.0, 0.0, 0.0, 1.0],
  [0.38, 0.0, 0.0, 0.92],
  [0.71, 0.0, 0.0, 0.71],
  [0.92, 0.0, 0.0, 0.38],
];

/**
 * Interactive 3D Stepper Motor Stator/Rotor Lab.
 * Visualizes 4 energized copper coils (A, B, C, D), toothed permanent-magnet rotor,
 * Full-Step, Half-Step, and Microstep modes, single-step trigger, direction, and sequence matrix.
 */
export function StepperLab3D({ onInteracted }: StepperLab3DProps) {
  const [mode, setMode] = useState<StepMode>('full');
  const [running, setRunning] = useState(true);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [speedHz, setSpeedHz] = useState(3);
  const [stepIdx, setStepIdx] = useState(0);

  const seq = mode === 'full' ? FULL_SEQ : mode === 'half' ? HALF_SEQ : MICRO_SEQ;
  const safeIdx = ((stepIdx % seq.length) + seq.length) % seq.length;
  const activeCoils = seq[safeIdx];
  const rotorAngleDeg = Math.round((safeIdx / seq.length) * 360);

  const coilStateRef = useRef({ coils: activeCoils, angleDeg: rotorAngleDeg });
  coilStateRef.current = { coils: activeCoils, angleDeg: rotorAngleDeg };

  useEffect(() => {
    if (!running) return;
    const ms = Math.max(60, Math.round(1000 / speedHz));
    const id = window.setInterval(() => {
      setStepIdx((prev) => prev + direction);
    }, ms);
    return () => window.clearInterval(id);
  }, [running, speedHz, direction]);

  const handleModeChange = (next: StepMode) => {
    setMode(next);
    setStepIdx(0);
    onInteracted();
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[0.2, 3.8, 3.2]}
          cameraTarget={[0, 0.4, 0]}
          className="h-[340px] w-full"
          onInteract={onInteracted}
          onBuild={({ scene }) => {
            // Circular stator ring
            const statorRing = new THREE.Mesh(
              new THREE.TorusGeometry(1.18, 0.14, 16, 48),
              new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.45, metalness: 0.65 })
            );
            statorRing.rotation.x = Math.PI / 2;
            statorRing.position.y = 0.4;
            statorRing.castShadow = true;
            scene.add(statorRing);

            // 4 cardinal copper stator coils (A=+Z, B=+X, C=-Z, D=-X)
            const coilAngles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
            const coilMats: THREE.MeshStandardMaterial[] = [];
            coilAngles.forEach((a) => {
              const pivot = new THREE.Group();
              pivot.rotation.y = a;
              pivot.position.y = 0.4;

              const pole = new THREE.Mesh(
                new THREE.BoxGeometry(0.32, 0.44, 0.42),
                new THREE.MeshStandardMaterial({ color: 0x4b5158, roughness: 0.4, metalness: 0.78 })
              );
              pole.position.set(0, 0, 0.88);
              pole.castShadow = true;

              const windingMat = new THREE.MeshStandardMaterial({
                color: 0xb86a35,
                roughness: 0.3,
                metalness: 0.72,
                emissive: 0x06b6d4,
                emissiveIntensity: 0,
              });
              coilMats.push(windingMat);
              const winding = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.28), windingMat);
              winding.position.set(0, 0, 0.9);
              pivot.add(pole, winding);
              scene.add(pivot);
            });

            // Toothed rotor + pointer arrow
            const rotor = new THREE.Group();
            rotor.position.y = 0.42;
            scene.add(rotor);

            const hub = new THREE.Mesh(
              new THREE.CylinderGeometry(0.44, 0.44, 0.36, 24),
              new THREE.MeshStandardMaterial({ color: 0xd0d4da, roughness: 0.28, metalness: 0.85 })
            );
            hub.castShadow = true;
            rotor.add(hub);

            const toothGeo = new THREE.BoxGeometry(0.16, 0.32, 0.26);
            const toothMat = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.35, metalness: 0.8 });
            for (let t = 0; t < 4; t++) {
              const tp = new THREE.Group();
              tp.rotation.y = (t * Math.PI) / 2;
              const tooth = new THREE.Mesh(toothGeo, toothMat);
              tooth.position.set(0, 0, 0.48);
              tp.add(tooth);
              rotor.add(tp);
            }

            // Golden magnetic pointer on North tooth
            const pointer = new THREE.Mesh(
              new THREE.BoxGeometry(0.12, 0.14, 0.56),
              new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.3 })
            );
            pointer.position.set(0, 0.26, 0.28);
            rotor.add(pointer);

            let currentRad = 0;
            return {
              update(_elapsed, dt) {
                const { coils, angleDeg } = coilStateRef.current;
                const targetRad = THREE.MathUtils.degToRad(angleDeg);
                // Shortest-angle wrap for smooth rotation across 359° -> 0°
                let delta = targetRad - currentRad;
                while (delta > Math.PI) delta -= Math.PI * 2;
                while (delta < -Math.PI) delta += Math.PI * 2;
                currentRad += delta * Math.min(1, dt * 12);
                rotor.rotation.y = currentRad;

                for (let i = 0; i < 4; i++) {
                  coilMats[i].emissiveIntensity = coils[i] * 1.45;
                  coilMats[i].color.setHex(coils[i] > 0.1 ? 0x0ea5e9 : 0xb86a35);
                }
              },
            };
          }}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 border border-[#DCDCD6] bg-white/95 px-3 py-1.5 font-mono text-[11px]">
          <span className="text-[#0284C7]">● Energized Coil</span>
          <span className="text-[#855B14]">■ Rotor Pointer</span>
        </div>
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5 border border-[#DCDCD6] bg-white/95 px-2.5 py-1 text-[11px] text-[#5C5C58]">
          <RotateCw className="h-3 w-3" />
          Angle: <span className="font-mono font-semibold text-[#141414]">{rotorAngleDeg}°</span> · Step {safeIdx + 1}/{seq.length}
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-12">
        <div className="space-y-1.5 md:col-span-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5C5C58]">Drive Mode</div>
          <div className="grid grid-cols-3 gap-1">
            {([
              ['full', 'Full (4)'],
              ['half', 'Half (8)'],
              ['micro', 'Micro (16)'],
            ] as const).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => handleModeChange(m)}
                className={`border px-2 py-1.5 text-[11.5px] font-semibold ${
                  mode === m
                    ? 'border-[#141414] bg-[#141414] text-white'
                    : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5 md:col-span-3">
          <div className="flex justify-between text-[11.5px] font-medium text-[#141414]">
            <span>Step Rate</span>
            <span className="font-mono">{speedHz} Hz</span>
          </div>
          <input
            type="range"
            min={1}
            max={12}
            value={speedHz}
            onChange={(e) => {
              setSpeedHz(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <div className="flex items-end gap-1.5 md:col-span-5">
          <button
            type="button"
            onClick={() => {
              setRunning((v) => !v);
              onInteracted();
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 border px-3 py-2 text-[12px] font-semibold ${
              running
                ? 'border-[#141414] bg-[#141414] text-white'
                : 'border-[#141414] bg-white text-[#141414]'
            }`}
          >
            {running ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Run'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setStepIdx((prev) => prev + direction);
              onInteracted();
            }}
            className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-3 py-2 text-[12px] font-semibold text-[#141414] hover:border-[#141414]"
          >
            <StepForward className="h-3.5 w-3.5" />
            Step
          </button>
          <button
            type="button"
            onClick={() => {
              setDirection((d) => (d === 1 ? -1 : 1));
              onInteracted();
            }}
            className="flex items-center gap-1 border border-[#DCDCD6] bg-white px-3 py-2 text-[12px] font-semibold text-[#141414] hover:border-[#141414]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {direction === 1 ? 'CW' : 'CCW'}
          </button>
        </div>
      </div>

      {/* Sequence Matrix Table */}
      <div className="overflow-x-auto border border-[#DCDCD6] bg-white">
        <table className="w-full text-left font-mono text-[11px]">
          <thead className="border-b border-[#DCDCD6] bg-[#FAFAF8] text-[#5C5C58]">
            <tr>
              <th className="px-3 py-2">Step</th>
              <th className="px-3 py-2">Coil A (IN1)</th>
              <th className="px-3 py-2">Coil B (IN2)</th>
              <th className="px-3 py-2">Coil C (IN3)</th>
              <th className="px-3 py-2">Coil D (IN4)</th>
              <th className="px-3 py-2">Angle</th>
            </tr>
          </thead>
          <tbody>
            {seq.slice(0, 8).map((row, idx) => {
              const active = idx === safeIdx && safeIdx < 8;
              return (
                <tr key={idx} className={active ? 'bg-[#E6F6FA] font-semibold text-[#0284C7]' : 'border-t border-[#EFEFEA] text-[#3A3A36]'}>
                  <td className="px-3 py-1.5">#{idx + 1}</td>
                  {row.map((val, c) => (
                    <td key={c} className="px-3 py-1.5">
                      {mode === 'micro' ? `${Math.round(val * 100)}%` : val ? 'HIGH' : 'LOW'}
                    </td>
                  ))}
                  <td className="px-3 py-1.5">{Math.round((idx / seq.length) * 360)}°</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {mode === 'micro' && (
          <div className="border-t border-[#EFEFEA] bg-[#FAFAF8] px-3 py-1.5 text-[10.5px] text-[#5C5C58]">
            Showing steps 1–8 of 16 sinusoidal microstep entries. Active coil current: A={Math.round(activeCoils[0] * 100)}%, B={Math.round(activeCoils[1] * 100)}%, C={Math.round(activeCoils[2] * 100)}%, D={Math.round(activeCoils[3] * 100)}%.
          </div>
        )}
      </div>
    </div>
  );
}
