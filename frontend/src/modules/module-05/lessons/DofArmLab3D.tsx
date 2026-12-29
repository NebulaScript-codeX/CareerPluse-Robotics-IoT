import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { solveForwardKinematics3D, type ArmLinkLengths } from '../../../platform/engine/roboticsPhysics';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface DofArmLab3DProps {
  onInteracted: () => void;
}

const LINKS: ArmLinkLengths = { baseHeight: 0.14, l1: 0.18, l2: 0.15, l3: 0.06 };

export function DofArmLab3D({ onInteracted }: DofArmLab3DProps) {
  const [dof, setDof] = useState<2 | 3 | 6>(6);
  const [baseYaw, setBaseYaw] = useState(20);
  const [shoulder, setShoulder] = useState(28);
  const [elbow, setElbow] = useState(52);
  const [wristPitch, setWristPitch] = useState(-35);
  const [wristRoll, setWristRoll] = useState(0);
  const [gripperOpen, setGripperOpen] = useState(0.6);

  const ref = useRef({ dof, baseYaw, shoulder, elbow, wristPitch, wristRoll, gripperOpen });
  ref.current = { dof, baseYaw, shoulder, elbow, wristPitch, wristRoll, gripperOpen };

  const fk = useMemo(
    () =>
      solveForwardKinematics3D(
        {
          baseYaw: dof === 2 ? 0 : baseYaw,
          shoulder,
          elbow,
          wrist: dof === 6 ? wristPitch : 0,
        },
        LINKS
      ),
    [dof, baseYaw, shoulder, elbow, wristPitch]
  );

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 05 · Degrees of Freedom &amp; Joints
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Articulated Robotic Arm Configurator</h4>
        </div>
        <div className="flex items-center gap-1.5">
          {([2, 3, 6] as const).map((d) => (
            <button
              key={d}
              onClick={() => {
                setDof(d);
                onInteracted();
              }}
              className={`border px-2.5 py-1 text-[10.5px] font-medium ${
                dof === d ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
              }`}
            >
              {d}-DOF
            </button>
          ))}
          <button
            onClick={() => {
              setBaseYaw(0);
              setShoulder(20);
              setElbow(45);
              setWristPitch(-20);
              setWristRoll(0);
              setGripperOpen(0.6);
              onInteracted();
            }}
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
            title="Home pose"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <LabStage3D
        cameraPos={[2.9, 2.2, 3.2]}
        cameraTarget={[0, 1.0, 0]}
        className="h-[300px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene }) => {
          const SCALE = 5.5;
          const al = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, metalness: 0.88, roughness: 0.28 });
          const dark = new THREE.MeshStandardMaterial({ color: 0x262b32, metalness: 0.72, roughness: 0.34 });
          const cyan = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.2 });
          const brass = new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.32, metalness: 0.75 });

          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.16, 28), dark);
          base.position.y = 0.08;
          scene.add(base);

          const waist = new THREE.Group();
          waist.position.y = 0.16;
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.62, 22), al);
          turret.position.y = 0.31;
          waist.add(turret);

          const shoulderGrp = new THREE.Group();
          shoulderGrp.position.y = LINKS.baseHeight * SCALE - 0.16;
          const jS = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 18), cyan);
          jS.rotation.x = Math.PI / 2;
          const link1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, LINKS.l1 * SCALE, 0.16), al);
          link1.position.y = (LINKS.l1 * SCALE) / 2;
          shoulderGrp.add(jS, link1);

          const elbowGrp = new THREE.Group();
          elbowGrp.position.y = LINKS.l1 * SCALE;
          const jE = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.24, 18), brass);
          jE.rotation.x = Math.PI / 2;
          const link2 = new THREE.Mesh(new THREE.BoxGeometry(0.13, LINKS.l2 * SCALE, 0.13), dark);
          link2.position.y = (LINKS.l2 * SCALE) / 2;
          elbowGrp.add(jE, link2);

          const wristGrp = new THREE.Group();
          wristGrp.position.y = LINKS.l2 * SCALE;
          const jW = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 16), cyan);
          jW.rotation.x = Math.PI / 2;
          const rollGrp = new THREE.Group();
          const gripBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.16), al);
          gripBody.position.y = 0.1;
          const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.08), dark);
          const jawR = jawL.clone();
          jawL.position.set(-0.08, 0.24, 0);
          jawR.position.set(0.08, 0.24, 0);
          rollGrp.add(gripBody, jawL, jawR);
          wristGrp.add(jW, rollGrp);

          elbowGrp.add(wristGrp);
          shoulderGrp.add(elbowGrp);
          waist.add(shoulderGrp);
          scene.add(waist);

          return {
            update: (_elapsed, dt) => {
              const s = ref.current;
              const k = Math.min(1, dt * 10);
              const yawTarget = s.dof === 2 ? 0 : THREE.MathUtils.degToRad(s.baseYaw);
              waist.rotation.y = THREE.MathUtils.lerp(waist.rotation.y, yawTarget, k);
              shoulderGrp.rotation.z = THREE.MathUtils.lerp(shoulderGrp.rotation.z, -THREE.MathUtils.degToRad(s.shoulder), k);
              elbowGrp.rotation.z = THREE.MathUtils.lerp(elbowGrp.rotation.z, -THREE.MathUtils.degToRad(s.elbow), k);
              wristGrp.rotation.z = THREE.MathUtils.lerp(wristGrp.rotation.z, s.dof === 6 ? -THREE.MathUtils.degToRad(s.wristPitch) : 0, k);
              rollGrp.rotation.y = THREE.MathUtils.lerp(rollGrp.rotation.y, s.dof === 6 ? THREE.MathUtils.degToRad(s.wristRoll) : 0, k);
              const jawOff = 0.03 + s.gripperOpen * 0.08;
              jawL.position.x = -jawOff;
              jawR.position.x = jawOff;
            },
          };
        }}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-1.5 border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[10.5px]">
          {dof >= 3 && (
            <label className="block">
              <div className="flex justify-between font-mono"><span>J1 Base Yaw (−180°..+180°)</span><span>{baseYaw}°</span></div>
              <input type="range" min={-180} max={180} value={baseYaw} onChange={(e) => { setBaseYaw(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
          )}
          <label className="block">
            <div className="flex justify-between font-mono"><span>J2 Shoulder Pitch (−75°..+75°)</span><span>{shoulder}°</span></div>
            <input type="range" min={-75} max={75} value={shoulder} onChange={(e) => { setShoulder(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
          </label>
          <label className="block">
            <div className="flex justify-between font-mono"><span>J3 Elbow Pitch (−120°..+120°)</span><span>{elbow}°</span></div>
            <input type="range" min={-120} max={120} value={elbow} onChange={(e) => { setElbow(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
          </label>
          {dof === 6 && (
            <>
              <label className="block">
                <div className="flex justify-between font-mono"><span>J4/5 Wrist Pitch (−90°..+90°)</span><span>{wristPitch}°</span></div>
                <input type="range" min={-90} max={90} value={wristPitch} onChange={(e) => { setWristPitch(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
              </label>
              <label className="block">
                <div className="flex justify-between font-mono"><span>J6 Wrist Roll (−180°..+180°)</span><span>{wristRoll}°</span></div>
                <input type="range" min={-180} max={180} value={wristRoll} onChange={(e) => { setWristRoll(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
              </label>
            </>
          )}
          <label className="block">
            <div className="flex justify-between font-mono"><span>End-Effector Gripper</span><span>{Math.round(gripperOpen * 55)} mm</span></div>
            <input type="range" min={0} max={1} step={0.05} value={gripperOpen} onChange={(e) => { setGripperOpen(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#0284C7]" />
          </label>
        </div>

        <div className="space-y-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 font-mono text-[10.5px]">
          <div className="font-sans text-[11px] font-semibold text-[#141414]">
            Active Configuration: {dof}-DOF Manipulator
          </div>
          <p className="font-sans text-[11px] leading-snug text-[#5C5C58]">
            {dof === 2 && 'Planar 2-DOF (Shoulder + Elbow): reaches (X, Y) in a single vertical plane only.'}
            {dof === 3 && 'Spatial 3-DOF (Base + Shoulder + Elbow): positions the wrist anywhere in 3D space.'}
            {dof === 6 && 'Full 6-DOF Arm + Gripper: independent 3D position AND tool orientation (pitch/roll/yaw).'}
          </p>
          <div className="space-y-1 border-t border-[#DCDCD6] pt-2">
            <div className="flex justify-between"><span className="text-[#5C5C58]">Elbow (X,Y,Z):</span><span>{(fk.elbowPos.x * 1000).toFixed(0)}, {(fk.elbowPos.y * 1000).toFixed(0)}, {(fk.elbowPos.z * 1000).toFixed(0)} mm</span></div>
            <div className="flex justify-between"><span className="text-[#5C5C58]">Wrist (X,Y,Z):</span><span>{(fk.wristPos.x * 1000).toFixed(0)}, {(fk.wristPos.y * 1000).toFixed(0)}, {(fk.wristPos.z * 1000).toFixed(0)} mm</span></div>
            <div className="flex justify-between text-[#0284C7] font-semibold"><span>End-Effector:</span><span>{(fk.endEffectorPos.x * 1000).toFixed(0)}, {(fk.endEffectorPos.y * 1000).toFixed(0)}, {(fk.endEffectorPos.z * 1000).toFixed(0)} mm</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
