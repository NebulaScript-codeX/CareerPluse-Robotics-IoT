import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { computeGearTrain } from '../../../platform/engine/roboticsPhysics';
import { buildSpurGearMesh } from '../../../platform/three/modelsM56';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface GearsTorqueLab3DProps {
  onInteracted: () => void;
}

export function GearsTorqueLab3D({ onInteracted }: GearsTorqueLab3DProps) {
  const [compound, setCompound] = useState(false);
  const [z1, setZ1] = useState(12);
  const [z2, setZ2] = useState(30);
  const [z3, setZ3] = useState(10);
  const [z4, setZ4] = useState(24);
  const [inputRpm, setInputRpm] = useState(180);
  const [inputTorque, setInputTorque] = useState(0.25); // N·m
  const [stageEff, setStageEff] = useState(0.92);

  const cfgRef = useRef({ compound, z1, z2, z3, z4, inputRpm });
  cfgRef.current = { compound, z1, z2, z3, z4, inputRpm };

  const result = useMemo(
    () =>
      computeGearTrain(
        compound
          ? [
              { driverTeeth: z1, drivenTeeth: z2 },
              { driverTeeth: z3, drivenTeeth: z4 },
            ]
          : [{ driverTeeth: z1, drivenTeeth: z2 }],
        inputRpm,
        inputTorque,
        stageEff
      ),
    [compound, z1, z2, z3, z4, inputRpm, inputTorque, stageEff]
  );

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 05 · Spur Gears &amp; Transmission Physics
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Gear Ratio, RPM &amp; Torque Simulator</h4>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              setCompound(false);
              onInteracted();
            }}
            className={`border px-2.5 py-1 text-[10.5px] font-medium ${
              !compound ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
            }`}
          >
            Single Pair
          </button>
          <button
            onClick={() => {
              setCompound(true);
              onInteracted();
            }}
            className={`border px-2.5 py-1 text-[10.5px] font-medium ${
              compound ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
            }`}
          >
            Compound 2-Stage
          </button>
        </div>
      </div>

      <LabStage3D
        key={`${compound}-${z1}-${z2}-${z3}-${z4}`}
        cameraPos={[0, 1.4, 4.4]}
        cameraTarget={[0, 0.85, 0]}
        className="h-[290px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene }) => {
          const mod = 0.042;
          const plateMat = new THREE.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.72, roughness: 0.36 });
          const stand = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 0.9), plateMat);
          stand.position.y = 0.05;
          scene.add(stand);

          const g1 = buildSpurGearMesh({
            teeth: z1,
            moduleSize: mod,
            thickness: 0.18,
            spoked: false,
            material: new THREE.MeshStandardMaterial({ color: 0xc9a848, metalness: 0.9, roughness: 0.25 }),
          });
          const g2 = buildSpurGearMesh({
            teeth: z2,
            moduleSize: mod,
            thickness: 0.18,
            spoked: z2 >= 20,
            material: new THREE.MeshStandardMaterial({ color: 0xc2c8d0, metalness: 0.88, roughness: 0.28 }),
          });
          const dist12 = (mod * (z1 + z2)) / 2;
          const xOffset = compound ? -0.55 : -dist12 * 0.45;
          g1.position.set(xOffset, 0.92, 0);
          g2.position.set(xOffset + dist12, 0.92, 0);
          // Half-tooth offset so teeth interlock cleanly
          g2.rotation.z = Math.PI / z2;
          scene.add(g1, g2);

          let g3: THREE.Group | null = null;
          let g4: THREE.Group | null = null;
          if (compound) {
            g3 = buildSpurGearMesh({
              teeth: z3,
              moduleSize: mod,
              thickness: 0.18,
              spoked: false,
              material: new THREE.MeshStandardMaterial({ color: 0xc9a848, metalness: 0.9, roughness: 0.25 }),
            });
            g4 = buildSpurGearMesh({
              teeth: z4,
              moduleSize: mod,
              thickness: 0.18,
              spoked: z4 >= 20,
              material: new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.34 }),
            });
            const dist34 = (mod * (z3 + z4)) / 2;
            g3.position.set(g2.position.x, 0.92, 0.24);
            g4.position.set(g2.position.x + dist34, 0.92, 0.24);
            g4.rotation.z = Math.PI / z4;
            scene.add(g3, g4);
          }

          let angle1 = 0;
          return {
            update: (_elapsed, dt) => {
              const c = cfgRef.current;
              const omega1 = (c.inputRpm * 2 * Math.PI) / 60;
              // Scale angular speed visually so teeth remain readable at high RPM
              angle1 += omega1 * dt * 0.22;
              g1.rotation.z = angle1;
              const ratio12 = c.z1 / c.z2;
              g2.rotation.z = -angle1 * ratio12 + Math.PI / c.z2;
              if (g3 && g4) {
                g3.rotation.z = g2.rotation.z;
                const ratio34 = c.z3 / c.z4;
                g4.rotation.z = angle1 * ratio12 * ratio34 + Math.PI / c.z4;
              }
            },
          };
        }}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px]">
              <div className="flex justify-between font-mono"><span>Driver Z1</span><span>{z1}T</span></div>
              <input type="range" min={8} max={24} value={z1} onChange={(e) => { setZ1(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="text-[10px]">
              <div className="flex justify-between font-mono"><span>Driven Z2</span><span>{z2}T</span></div>
              <input type="range" min={12} max={42} value={z2} onChange={(e) => { setZ2(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            {compound && (
              <>
                <label className="text-[10px]">
                  <div className="flex justify-between font-mono"><span>Stage 2 Z3</span><span>{z3}T</span></div>
                  <input type="range" min={8} max={20} value={z3} onChange={(e) => { setZ3(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
                </label>
                <label className="text-[10px]">
                  <div className="flex justify-between font-mono"><span>Stage 2 Z4</span><span>{z4}T</span></div>
                  <input type="range" min={12} max={36} value={z4} onChange={(e) => { setZ4(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
                </label>
              </>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <label className="text-[10px]">
              <div className="font-mono">In RPM: {inputRpm}</div>
              <input type="range" min={30} max={600} step={15} value={inputRpm} onChange={(e) => { setInputRpm(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="text-[10px]">
              <div className="font-mono">In τ: {inputTorque.toFixed(2)}</div>
              <input type="range" min={0.05} max={1.5} step={0.05} value={inputTorque} onChange={(e) => { setInputTorque(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="text-[10px]">
              <div className="font-mono">Eff: {Math.round(stageEff * 100)}%</div>
              <input type="range" min={0.7} max={1} step={0.02} value={stageEff} onChange={(e) => { setStageEff(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
          </div>
        </div>

        <div className="space-y-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 font-mono text-[11px]">
          <div className="grid grid-cols-2 gap-1.5">
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">Total Gear Ratio</div>
              <div className="text-[13px] font-semibold text-[#141414]">{result.totalRatio.toFixed(2)} : 1</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">Output RPM</div>
              <div className="text-[13px] font-semibold text-[#0284C7]">{result.outputRpm.toFixed(1)} RPM</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">Ideal Torque</div>
              <div className="font-semibold text-[#141414]">{result.idealOutputTorqueNm.toFixed(2)} N·m</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">Actual Torque ({Math.round(result.totalEfficiency * 100)}%)</div>
              <div className="font-semibold text-[#141414]">{result.actualOutputTorqueNm.toFixed(2)} N·m</div>
            </div>
          </div>
          <div className="flex justify-between text-[10px] text-[#5C5C58]">
            <span>Power Out: {result.outputPowerW.toFixed(2)} W</span>
            <span>Direction: {result.outputSameDirection ? 'Same as Input' : 'Reversed'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
