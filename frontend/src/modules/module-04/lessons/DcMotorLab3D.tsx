import { useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeftRight, RotateCw } from 'lucide-react';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface DcMotorLab3DProps {
  onInteracted: () => void;
}

/**
 * Interactive 3D Brushed DC Motor Cutaway Lab.
 * Students control supply voltage (-12V..+12V), flip polarity, and apply mechanical load torque
 * to observe real back-EMF, armature current, RPM, and rotor/fan direction in real time.
 */
export function DcMotorLab3D({ onInteracted }: DcMotorLab3DProps) {
  const [voltage, setVoltage] = useState(6);
  const [loadTorquePct, setLoadTorquePct] = useState(20);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);

  // Physics constants for a small 12V brushed hobby motor
  const Ra = 2.4; // Armature resistance (Ohm)
  const Kt = 0.018; // Torque constant (N·m/A)
  const Ke = 0.018; // Back-EMF constant (V·s/rad)
  const maxStallCurrent = Math.abs(voltage) / Ra;
  const loadTorqueNm = (loadTorquePct / 100) * 0.07; // 0..0.07 N·m
  const frictionNm = 0.004;
  const requiredCurrent = (loadTorqueNm + frictionNm) / Kt;
  const stalled = Math.abs(voltage) > 0.2 && requiredCurrent >= maxStallCurrent;
  const steadyCurrentA = Math.abs(voltage) < 0.05 ? 0 : Math.min(maxStallCurrent, requiredCurrent);
  const backEmfV = stalled ? 0 : Math.max(0, Math.abs(voltage) - steadyCurrentA * Ra);
  const omegaRadS = backEmfV / Ke;
  const rpmSigned = Math.sign(voltage) * Math.round((omegaRadS * 60) / (2 * Math.PI));
  const elecPowerW = Math.abs(voltage) * steadyCurrentA;

  const simRef = useRef({ rpmSigned, voltage });
  simRef.current = { rpmSigned, voltage };

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[3.1, 2.3, 3.8]}
          cameraTarget={[0, 0.72, 0]}
          className="h-[340px] w-full"
          onInteract={onInteracted}
          onPinClick={(label, desc) => {
            setPinInfo({ label, desc });
            onInteracted();
          }}
          onBuild={({ scene }) => {
            const motorGroup = new THREE.Group();
            motorGroup.position.set(0, 0.78, 0);
            scene.add(motorGroup);

            // Cradle base
            const base = new THREE.Mesh(
              new THREE.BoxGeometry(1.75, 0.14, 1.35),
              new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.45, metalness: 0.3 })
            );
            base.position.set(0, 0.07, 0);
            base.castShadow = true;
            base.receiveShadow = true;
            scene.add(base);

            const standL = new THREE.Mesh(
              new THREE.BoxGeometry(0.18, 0.68, 0.9),
              new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.42, metalness: 0.65 })
            );
            standL.position.set(-0.55, 0.42, 0);
            standL.castShadow = true;
            const standR = standL.clone();
            standR.position.x = 0.55;
            scene.add(standL, standR);

            // Cutaway permanent magnet stator halves (North crimson, South steel-blue)
            const northGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.0, 28, 1, true, Math.PI * 0.15, Math.PI * 0.7);
            const northMat = new THREE.MeshStandardMaterial({
              color: 0xb42318,
              roughness: 0.38,
              metalness: 0.25,
              side: THREE.DoubleSide,
            });
            const northMag = new THREE.Mesh(northGeo, northMat);
            northMag.rotation.z = Math.PI / 2;
            motorGroup.add(northMag);

            const southGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.0, 28, 1, true, Math.PI * 1.15, Math.PI * 0.7);
            const southMat = new THREE.MeshStandardMaterial({
              color: 0x0284c7,
              roughness: 0.38,
              metalness: 0.25,
              side: THREE.DoubleSide,
            });
            const southMag = new THREE.Mesh(southGeo, southMat);
            southMag.rotation.z = Math.PI / 2;
            motorGroup.add(southMag);

            // Translucent outer cutaway sleeve
            const shell = new THREE.Mesh(
              new THREE.CylinderGeometry(0.73, 0.73, 1.08, 32, 1, true),
              new THREE.MeshPhysicalMaterial({
                color: 0xd0d4da,
                roughness: 0.16,
                metalness: 0.2,
                transparent: true,
                opacity: 0.26,
                side: THREE.DoubleSide,
              })
            );
            shell.rotation.z = Math.PI / 2;
            motorGroup.add(shell);

            // Rear endcap & terminal studs (clickable)
            const cap = new THREE.Mesh(
              new THREE.CylinderGeometry(0.72, 0.72, 0.1, 28),
              new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.5, metalness: 0.4 })
            );
            cap.rotation.z = Math.PI / 2;
            cap.position.x = -0.58;
            motorGroup.add(cap);

            const termGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.22, 14);
            const termPos = new THREE.Mesh(
              termGeo,
              new THREE.MeshStandardMaterial({ color: 0xd9382e, roughness: 0.3, metalness: 0.55 })
            );
            termPos.rotation.z = Math.PI / 2;
            termPos.position.set(-0.74, 0.22, 0.2);
            termPos.userData = {
              isTerminal: true,
              terminalLabel: 'Armature + Terminal',
              terminalDesc: 'Connects to supply positive. Reversing polarity reverses armature current and rotation direction.',
            };
            const termNeg = new THREE.Mesh(
              termGeo,
              new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.35, metalness: 0.55 })
            );
            termNeg.rotation.z = Math.PI / 2;
            termNeg.position.set(-0.74, 0.22, -0.2);
            termNeg.userData = {
              isTerminal: true,
              terminalLabel: 'Armature − Terminal',
              terminalDesc: 'Return path to ground or H-bridge complementary leg. Brushes slide over the split-ring commutator.',
            };
            motorGroup.add(termPos, termNeg);

            // Brushes pressing against commutator
            const brushMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.75, metalness: 0.2 });
            const brushA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.12), brushMat);
            brushA.position.set(-0.38, 0.22, 0);
            const brushB = brushA.clone();
            brushB.position.set(-0.38, -0.22, 0);
            motorGroup.add(brushA, brushB);

            // Rotating shaft + laminated armature + copper coil windings + split-ring commutator + front rotor disk
            const rotor = new THREE.Group();
            motorGroup.add(rotor);

            const shaft = new THREE.Mesh(
              new THREE.CylinderGeometry(0.065, 0.065, 2.25, 16),
              new THREE.MeshStandardMaterial({ color: 0xbac0c8, roughness: 0.2, metalness: 0.92 })
            );
            shaft.rotation.z = Math.PI / 2;
            shaft.position.x = 0.24;
            shaft.castShadow = true;
            rotor.add(shaft);

            // Armature iron core
            const coreMat = new THREE.MeshStandardMaterial({ color: 0x52575e, roughness: 0.45, metalness: 0.8 });
            const coreBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.24), coreMat);
            coreBar.position.x = 0.08;
            rotor.add(coreBar);

            // Copper coil windings
            const coilMat = new THREE.MeshStandardMaterial({ color: 0xc26e38, roughness: 0.3, metalness: 0.82 });
            const coilTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.34), coilMat);
            coilTop.position.set(0.08, 0.28, 0);
            const coilBot = coilTop.clone();
            coilBot.position.set(0.08, -0.28, 0);
            rotor.add(coilTop, coilBot);

            // Split-ring commutator
            const commA = new THREE.Mesh(
              new THREE.CylinderGeometry(0.145, 0.145, 0.14, 16, 1, false, 0, Math.PI * 0.9),
              new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.25, metalness: 0.88 })
            );
            commA.rotation.z = Math.PI / 2;
            commA.position.x = -0.38;
            const commB = commA.clone();
            commB.rotation.x = Math.PI;
            rotor.add(commA, commB);

            // Output spinner blade/wheel for unmistakable speed & direction perception
            const hub = new THREE.Mesh(
              new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24),
              new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, metalness: 0.3 })
            );
            hub.rotation.z = Math.PI / 2;
            hub.position.x = 1.18;
            rotor.add(hub);

            const bladeMat = new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.35, metalness: 0.2 });
            const bladeA = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.14), bladeMat);
            bladeA.position.x = 1.24;
            const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.92), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35, metalness: 0.2 }));
            bladeB.position.x = 1.24;
            rotor.add(bladeA, bladeB);

            // Direction indicator arrow on top
            const arrowGroup = new THREE.Group();
            arrowGroup.position.set(1.24, 1.48, 0);
            const arrowBar = new THREE.Mesh(
              new THREE.BoxGeometry(0.08, 0.06, 0.56),
              new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3 })
            );
            const arrowTip = new THREE.Mesh(
              new THREE.ConeGeometry(0.11, 0.22, 12),
              new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3 })
            );
            arrowTip.rotation.x = Math.PI / 2;
            arrowTip.position.z = 0.34;
            arrowGroup.add(arrowBar, arrowTip);
            scene.add(arrowGroup);

            let angle = 0;
            return {
              update(_elapsed, dt) {
                const { rpmSigned: rpm, voltage: v } = simRef.current;
                // Visually capped angular velocity so direction and blades stay crisp
                const visualRadPerSec = (rpm / 60) * 0.18;
                angle += visualRadPerSec * dt;
                rotor.rotation.x = angle;

                arrowGroup.visible = Math.abs(v) > 0.2;
                arrowGroup.rotation.y = rpm >= 0 ? 0 : Math.PI;
                const mat = arrowBar.material as THREE.MeshStandardMaterial;
                const tipMat = arrowTip.material as THREE.MeshStandardMaterial;
                const col = rpm >= 0 ? 0x06b6d4 : 0xc7a42e;
                mat.color.setHex(col);
                tipMat.color.setHex(col);
              },
            };
          }}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 border border-[#DCDCD6] bg-white/95 px-3 py-1.5 font-mono text-[11px]">
          <span className="text-[#B42318]">■ North Pole</span>
          <span className="text-[#0284C7]">■ South Pole</span>
          <span className="text-[#855B14]">■ Commutator</span>
        </div>
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5 border border-[#DCDCD6] bg-white/95 px-2.5 py-1 text-[11px] text-[#5C5C58]">
          <RotateCw className="h-3 w-3" />
          Drag to orbit · Click red/black motor terminals
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-4 py-2 text-[12.5px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      {/* Telemetry */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Shaft Speed</div>
          <div className={`mt-1 font-mono text-[20px] font-bold ${stalled ? 'text-[#B42318]' : 'text-[#141414]'}`}>
            {stalled ? 'STALL' : `${rpmSigned} RPM`}
          </div>
          <div className="text-[10px] text-[#8E8E88]">
            {Math.abs(rpmSigned) === 0 ? 'Stopped' : rpmSigned > 0 ? 'Forward (CW)' : 'Reverse (CCW)'}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Armature Current</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#0284C7]">
            {steadyCurrentA.toFixed(2)} A
          </div>
          <div className="text-[10px] text-[#8E8E88]">Ra = {Ra} Ω · Stall = {maxStallCurrent.toFixed(1)} A</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Back-EMF (E_b)</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#1D6E48]">
            {backEmfV.toFixed(2)} V
          </div>
          <div className="text-[10px] text-[#8E8E88]">V − I·Ra opposing supply</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Electrical Power</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#141414]">
            {elecPowerW.toFixed(1)} W
          </div>
          <div className="text-[10px] text-[#8E8E88]">Load τ = {(loadTorqueNm * 1000).toFixed(0)} mN·m</div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-3">
        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Supply Voltage</span>
            <span className="font-mono">{voltage > 0 ? `+${voltage}` : voltage} V</span>
          </div>
          <input
            type="range"
            min={-12}
            max={12}
            step={0.5}
            value={voltage}
            onChange={(e) => {
              setVoltage(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
          <div className="flex justify-between text-[10px] text-[#8E8E88]">
            <span>−12V (Reverse)</span>
            <span>0V</span>
            <span>+12V (Fwd)</span>
          </div>
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Mechanical Load Torque</span>
            <span className="font-mono">{loadTorquePct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={loadTorquePct}
            onChange={(e) => {
              setLoadTorquePct(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
          <div className="text-[10px] text-[#8E8E88]">
            Higher load slows RPM, lowers back-EMF, and spikes current.
          </div>
        </label>

        <div className="flex flex-col justify-between gap-2">
          <div className="text-[12px] font-medium text-[#141414]">Polarity Reversal</div>
          <button
            type="button"
            onClick={() => {
              setVoltage((v) => (v === 0 ? 6 : -v));
              onInteracted();
            }}
            className="flex items-center justify-center gap-2 border border-[#141414] bg-[#141414] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#2C2C2C]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Flip Polarity ({voltage >= 0 ? '→ Reverse' : '→ Forward'})
          </button>
        </div>
      </div>
    </div>
  );
}
