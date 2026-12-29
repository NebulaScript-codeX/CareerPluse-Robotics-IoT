import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import {
  solveForwardKinematics3D,
  solveInverseKinematicsPlanar,
  type ArmLinkLengths,
} from '../../../platform/engine/roboticsPhysics';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface KinematicsLab3DProps {
  onInteracted: () => void;
}

const LINKS: ArmLinkLengths = { baseHeight: 0.12, l1: 0.18, l2: 0.15, l3: 0.05 };

function buildAxisArrow(dir: 'x' | 'y' | 'z', color: number, length = 1.45) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, length, 8), mat);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 10), mat);
  shaft.position.y = length / 2;
  cone.position.y = length + 0.05;
  g.add(shaft, cone);
  if (dir === 'x') g.rotation.z = -Math.PI / 2;
  if (dir === 'z') g.rotation.x = Math.PI / 2;
  return g;
}

export function KinematicsLab3D({ onInteracted }: KinematicsLab3DProps) {
  const [mode, setMode] = useState<'ik' | 'fk'>('ik');
  const [branch, setBranch] = useState<'up' | 'down'>('up');
  const [showWorkspace, setShowWorkspace] = useState(true);
  const [clearTrailTick, setClearTrailTick] = useState(0);

  // IK Target (meters)
  const [tx, setTx] = useState(0.2);
  const [ty, setTy] = useState(0.24);
  const [tz, setTz] = useState(0.05);

  // FK Joint Angles (degrees)
  const [fkYaw, setFkYaw] = useState(15);
  const [fkShoulder, setFkShoulder] = useState(30);
  const [fkElbow, setFkElbow] = useState(55);

  const ik = useMemo(() => solveInverseKinematicsPlanar({ x: tx, y: ty, z: tz }, LINKS), [tx, ty, tz]);
  const activeJoints = useMemo(() => {
    if (mode === 'fk') return { baseYaw: fkYaw, shoulder: fkShoulder, elbow: fkElbow, wrist: 0 };
    const sol = branch === 'up' ? ik.elbowUp : ik.elbowDown;
    return { baseYaw: ik.baseYaw, shoulder: sol.shoulder, elbow: sol.elbow, wrist: sol.wrist };
  }, [mode, fkYaw, fkShoulder, fkElbow, branch, ik]);

  const fk = useMemo(() => solveForwardKinematics3D(activeJoints, LINKS), [activeJoints]);

  const stateRef = useRef({ activeJoints, tx, ty, tz, mode, reachable: ik.reachable, showWorkspace, clearTrailTick });
  stateRef.current = { activeJoints, tx, ty, tz, mode, reachable: ik.reachable, showWorkspace, clearTrailTick };
  const lastClearRef = useRef(clearTrailTick);

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 05 · Analytic Forward &amp; Inverse Kinematics
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">FK / IK Workspace Solver Lab</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => { setMode('ik'); onInteracted(); }}
            className={`border px-2.5 py-1 text-[10.5px] font-medium ${mode === 'ik' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'}`}
          >
            Inverse Kinematics (IK)
          </button>
          <button
            onClick={() => { setMode('fk'); onInteracted(); }}
            className={`border px-2.5 py-1 text-[10.5px] font-medium ${mode === 'fk' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'}`}
          >
            Forward Kinematics (FK)
          </button>
          <button
            onClick={() => { setClearTrailTick((t) => t + 1); onInteracted(); }}
            className="flex items-center gap-1 border border-[#DCDCD6] px-2 py-1 text-[10px] text-[#5C5C58] hover:text-[#141414]"
            title="Clear end-effector trail"
          >
            <RotateCcw className="h-3 w-3" /> Clear Trail
          </button>
        </div>
      </div>

      <LabStage3D
        cameraPos={[3.1, 2.3, 3.4]}
        cameraTarget={[0.5, 1.0, 0]}
        className="h-[300px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene }) => {
          const S = 5.5;
          const al = new THREE.MeshStandardMaterial({ color: 0xc2c8d0, metalness: 0.85, roughness: 0.3 });
          const dark = new THREE.MeshStandardMaterial({ color: 0x262b32, metalness: 0.72, roughness: 0.35 });
          const cyan = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32 });
          const gold = new THREE.MeshStandardMaterial({ color: 0xc7a42e, metalness: 0.8, roughness: 0.3 });

          // World XYZ coordinate axis arrows at origin (X red, Y green, Z blue)
          const axesGroup = new THREE.Group();
          axesGroup.position.y = 0.015;
          axesGroup.add(
            buildAxisArrow('x', 0xdc2626, 1.55),
            buildAxisArrow('y', 0x16a34a, 1.55),
            buildAxisArrow('z', 0x2563eb, 1.55)
          );
          scene.add(axesGroup);

          // Reachable workspace translucent shell
          const wsMesh = new THREE.Mesh(
            new THREE.SphereGeometry((LINKS.l1 + LINKS.l2) * S, 24, 18),
            new THREE.MeshBasicMaterial({ color: 0x0284c7, wireframe: true, transparent: true, opacity: 0.14 })
          );
          wsMesh.position.y = LINKS.baseHeight * S;
          scene.add(wsMesh);

          // Bevelled base pedestal with servo collar
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.12, 24), dark);
          base.position.y = 0.06;
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, LINKS.baseHeight * S - 0.12, 24), al);
          turret.position.y = 0.12 + (LINKS.baseHeight * S - 0.12) / 2;
          const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.022, 10, 24), gold);
          collar.rotation.x = Math.PI / 2;
          collar.position.y = LINKS.baseHeight * S;
          scene.add(base, turret, collar);

          const waist = new THREE.Group();
          waist.position.y = LINKS.baseHeight * S;

          const link1Grp = new THREE.Group();
          const j1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 18), cyan);
          j1.rotation.x = Math.PI / 2;
          const l1Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, LINKS.l1 * S, 0.12), al);
          l1Mesh.position.y = (LINKS.l1 * S) / 2;
          link1Grp.add(j1, l1Mesh);

          const link2Grp = new THREE.Group();
          link2Grp.position.y = LINKS.l1 * S;
          const j2 = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 18), cyan);
          j2.rotation.x = Math.PI / 2;
          const l2Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, LINKS.l2 * S, 0.1), dark);
          l2Mesh.position.y = (LINKS.l2 * S) / 2;
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), gold);
          tip.position.y = LINKS.l2 * S;
          link2Grp.add(j2, l2Mesh, tip);

          link1Grp.add(link2Grp);
          waist.add(link1Grp);
          scene.add(waist);

          // Target sphere marker
          const targetMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.4 });
          const targetMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.105, 0), targetMat);
          scene.add(targetMarker);

          // Dashed target-to-tip error line (IK mode)
          const errGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
          const errMat = new THREE.LineDashedMaterial({ color: 0xc7a42e, dashSize: 0.08, gapSize: 0.05 });
          const errLine = new THREE.Line(errGeo, errMat);
          scene.add(errLine);

          // Live end-effector trajectory trail
          const trailPts: THREE.Vector3[] = [];
          const trailGeo = new THREE.BufferGeometry();
          const trailLine = new THREE.Line(
            trailGeo,
            new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.85 })
          );
          scene.add(trailLine);

          const tipWorld = new THREE.Vector3();
          const targetPos = new THREE.Vector3();

          return {
            update: (_elapsed, dt) => {
              const s = stateRef.current;
              const k = Math.min(1, dt * 10);
              wsMesh.visible = s.showWorkspace;
              waist.rotation.y = THREE.MathUtils.lerp(waist.rotation.y, THREE.MathUtils.degToRad(s.activeJoints.baseYaw), k);
              link1Grp.rotation.z = THREE.MathUtils.lerp(link1Grp.rotation.z, -THREE.MathUtils.degToRad(s.activeJoints.shoulder), k);
              link2Grp.rotation.z = THREE.MathUtils.lerp(link2Grp.rotation.z, -THREE.MathUtils.degToRad(s.activeJoints.elbow), k);

              scene.updateMatrixWorld(true);
              tip.getWorldPosition(tipWorld);

              targetPos.set(s.tx * S, s.ty * S, s.tz * S);
              targetMarker.visible = s.mode === 'ik';
              targetMarker.position.copy(targetPos);
              targetMat.color.setHex(s.reachable ? 0x10b981 : 0xb42318);
              targetMat.emissive.setHex(s.reachable ? 0x10b981 : 0xb42318);

              // Update dashed error line
              errLine.visible = s.mode === 'ik';
              if (s.mode === 'ik') {
                errGeo.setFromPoints([tipWorld, targetPos]);
                errLine.computeLineDistances();
                errMat.color.setHex(s.reachable ? 0x10b981 : 0xb42318);
              }

              // Clear or append live end-effector trajectory trail
              if (s.clearTrailTick !== lastClearRef.current) {
                lastClearRef.current = s.clearTrailTick;
                trailPts.length = 0;
                trailGeo.setFromPoints([]);
              } else if (trailPts.length === 0 || trailPts[trailPts.length - 1].distanceTo(tipWorld) > 0.03) {
                trailPts.push(tipWorld.clone());
                if (trailPts.length > 220) trailPts.shift();
                trailGeo.setFromPoints(trailPts);
              }
            },
          };
        }}
      />

      <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-[#5C5C58]">
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 bg-[#DC2626]" /> X Axis</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 bg-[#16A34A]" /> Y Axis</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 bg-[#2563EB]" /> Z Axis</span>
        <span className="flex items-center gap-1"><span className="inline-block h-2 w-2 bg-[#0284C7]" /> Tip Trail</span>
        {mode === 'ik' && <span className="flex items-center gap-1"><span className="inline-block h-0.5 w-3 border-t border-dashed border-[#10B981]" /> Target Error Vector</span>}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {mode === 'ik' ? (
          <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[10.5px]">
            <label className="block">
              <div className="flex justify-between font-mono"><span>Target X</span><span>{(tx * 1000).toFixed(0)} mm</span></div>
              <input type="range" min={-0.36} max={0.36} step={0.01} value={tx} onChange={(e) => { setTx(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono"><span>Target Y (Height)</span><span>{(ty * 1000).toFixed(0)} mm</span></div>
              <input type="range" min={0.04} max={0.5} step={0.01} value={ty} onChange={(e) => { setTy(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono"><span>Target Z (Depth)</span><span>{(tz * 1000).toFixed(0)} mm</span></div>
              <input type="range" min={-0.3} max={0.3} step={0.01} value={tz} onChange={(e) => { setTz(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <div className="flex items-center justify-between pt-1">
              <div className="flex gap-1.5">
                <button onClick={() => { setBranch('up'); onInteracted(); }} className={`border px-2 py-0.5 text-[10px] ${branch === 'up' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6]'}`}>Elbow-Up</button>
                <button onClick={() => { setBranch('down'); onInteracted(); }} className={`border px-2 py-0.5 text-[10px] ${branch === 'down' ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6]'}`}>Elbow-Down</button>
              </div>
              <label className="flex items-center gap-1.5 text-[10px]">
                <input type="checkbox" checked={showWorkspace} onChange={(e) => setShowWorkspace(e.target.checked)} className="accent-[#141414]" />
                Workspace
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3 text-[10.5px]">
            <label className="block">
              <div className="flex justify-between font-mono"><span>Base Yaw θ0</span><span>{fkYaw}°</span></div>
              <input type="range" min={-180} max={180} value={fkYaw} onChange={(e) => { setFkYaw(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono"><span>Shoulder θ1</span><span>{fkShoulder}°</span></div>
              <input type="range" min={-80} max={80} value={fkShoulder} onChange={(e) => { setFkShoulder(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
            <label className="block">
              <div className="flex justify-between font-mono"><span>Elbow θ2</span><span>{fkElbow}°</span></div>
              <input type="range" min={-130} max={130} value={fkElbow} onChange={(e) => { setFkElbow(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
            </label>
          </div>
        )}

        <div className="space-y-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 font-mono text-[10.5px]">
          <div className={`border px-2 py-1.5 font-sans text-[10.5px] ${
            mode === 'ik' && !ik.reachable
              ? 'border-[#B42318]/40 bg-[#FEF3F2] text-[#B42318]'
              : mode === 'ik' && ik.singularity
                ? 'border-[#C7A42E]/60 bg-[#FCF9EE] text-[#8C6D14]'
                : 'border-[#0284C7]/40 bg-[#F0F9FF] text-[#075985]'
          }`}>
            {mode === 'ik' ? ik.reason : 'Forward Kinematics: wrist coordinates derived directly from joint angles.'}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="border border-[#DCDCD6] bg-white px-2 py-1"><div className="text-[9px] text-[#8E8E88]">Yaw θ0</div><div className="font-semibold">{activeJoints.baseYaw.toFixed(1)}°</div></div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1"><div className="text-[9px] text-[#8E8E88]">Shoulder θ1</div><div className="font-semibold">{activeJoints.shoulder.toFixed(1)}°</div></div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1"><div className="text-[9px] text-[#8E8E88]">Elbow θ2</div><div className="font-semibold">{activeJoints.elbow.toFixed(1)}°</div></div>
          </div>
          <div className="text-[10px] text-[#3F3F3B]">
            Calculated Wrist Pos: X={(fk.wristPos.x * 1000).toFixed(0)} · Y={(fk.wristPos.y * 1000).toFixed(0)} · Z={(fk.wristPos.z * 1000).toFixed(0)} mm
          </div>
        </div>
      </div>
    </div>
  );
}
