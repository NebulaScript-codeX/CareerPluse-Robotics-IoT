import { useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { stepDifferentialDrive, type DiffDriveState } from '../../../platform/engine/roboticsPhysics';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface LocomotionDriveLab3DProps {
  onInteracted: () => void;
}

export function LocomotionDriveLab3D({ onInteracted }: LocomotionDriveLab3DProps) {
  const [driveMode, setDriveMode] = useState<'2wd' | '4wd'>('2wd');
  const [omegaL, setOmegaL] = useState(6); // rad/s
  const [omegaR, setOmegaR] = useState(6); // rad/s
  const [wheelRadiusMm, setWheelRadiusMm] = useState(32.5);
  const [resetTick, setResetTick] = useState(0);
  const [readout, setReadout] = useState({ v: 0.195, w: 0, circ: 0.204, turnR: '∞ (Straight)', x: 0, z: 0 });

  const cfgRef = useRef({ driveMode, omegaL, omegaR, wheelRadiusMm, resetTick });
  cfgRef.current = { driveMode, omegaL, omegaR, wheelRadiusMm, resetTick };
  const lastResetRef = useRef(resetTick);

  const wheelbaseM = 0.135;

  const setPreset = (l: number, r: number) => {
    setOmegaL(l);
    setOmegaR(r);
    onInteracted();
  };

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 05 · Differential Drive Kinematics
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">2WD vs 4WD Robot Locomotion Lab</h4>
        </div>
        <div className="flex items-center gap-1.5">
          {(['2wd', '4wd'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setDriveMode(m);
                onInteracted();
              }}
              className={`border px-2.5 py-1 text-[10.5px] font-medium uppercase ${
                driveMode === m ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
              }`}
            >
              {m === '2wd' ? '2WD + Caster' : '4WD Skid-Steer'}
            </button>
          ))}
          <button
            onClick={() => {
              setResetTick((t) => t + 1);
              onInteracted();
            }}
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
            title="Reset robot pose & trail"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <LabStage3D
        cameraPos={[0, 4.4, 5.2]}
        cameraTarget={[0, 0.25, 0]}
        className="h-[300px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene }) => {
          const robot = new THREE.Group();

          const lowerMat = new THREE.MeshStandardMaterial({ color: 0x1d2229, metalness: 0.6, roughness: 0.42 });
          const upperMat = new THREE.MeshStandardMaterial({ color: 0x2c333d, metalness: 0.72, roughness: 0.32 });
          const brassMat = new THREE.MeshStandardMaterial({ color: 0xc7a42e, metalness: 0.86, roughness: 0.28 });
          const aluMat = new THREE.MeshStandardMaterial({ color: 0xcad0d6, metalness: 0.88, roughness: 0.25 });
          const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f5f73, roughness: 0.55, metalness: 0.12 });
          const rubberMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.92, metalness: 0.04 });
          const cyanMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32 });

          // Lower chassis deck
          const lowerDeck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.065, 0.84), lowerMat);
          lowerDeck.position.y = 0.20;
          lowerDeck.castShadow = true;
          lowerDeck.receiveShadow = true;
          robot.add(lowerDeck);

          // Upper deck plate with slotted cross-bar trim
          const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.72), upperMat);
          upperDeck.position.set(-0.02, 0.39, 0);
          upperDeck.castShadow = true;
          robot.add(upperDeck);

          const slotTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.014, 0.09), lowerMat);
          slotTrim.position.set(-0.02, 0.42, -0.18);
          const slotTrim2 = slotTrim.clone();
          slotTrim2.position.z = 0.18;
          robot.add(slotTrim, slotTrim2);

          // Four brass hex standoffs connecting lower & upper decks
          const postGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.15, 6);
          for (const [sx, sz] of [
            [-0.44, -0.29],
            [-0.44, 0.29],
            [0.4, -0.29],
            [0.4, 0.29],
          ] as [number, number][]) {
            const post = new THREE.Mesh(postGeo, brassMat);
            post.position.set(sx, 0.30, sz);
            robot.add(post);
          }

          // Top controller PCB & battery bay detail
          const batteryPack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.32), lowerMat);
          batteryPack.position.set(-0.22, 0.27, 0);
          const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.26), pcbMat);
          pcb.position.set(-0.08, 0.428, 0);
          const mcuChip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.12), rubberMat);
          mcuChip.position.set(-0.08, 0.445, 0);
          robot.add(batteryPack, pcb, mcuChip);

          // Rounded front bumper rail
          const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 14), aluMat);
          bumper.rotation.x = Math.PI / 2;
          bumper.position.set(0.61, 0.21, 0);
          robot.add(bumper);

          // HC-SR04 Ultrasonic nose bar
          const srBoard = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.32), pcbMat);
          srBoard.position.set(0.55, 0.31, 0);
          robot.add(srBoard);
          for (const ez of [-0.085, 0.085]) {
            const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 16), aluMat);
            eye.rotation.z = Math.PI / 2;
            eye.position.set(0.585, 0.31, ez);
            const core = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.074, 14), rubberMat);
            core.rotation.z = Math.PI / 2;
            core.position.set(0.59, 0.31, ez);
            robot.add(eye, core);
          }

          // Heading indicator arrow on upper deck
          const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.055), cyanMat);
          arrowShaft.position.set(0.26, 0.428, 0);
          const noseArrow = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 14), cyanMat);
          noseArrow.rotation.z = -Math.PI / 2;
          noseArrow.position.set(0.45, 0.428, 0);
          robot.add(arrowShaft, noseArrow);

          // Hubbed spoked wheels with yellow rims and rubber treads
          const makeWheel = () => {
            const g = new THREE.Group();
            const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24), rubberMat);
            tire.rotation.x = Math.PI / 2;
            tire.castShadow = true;
            const rim = new THREE.Mesh(
              new THREE.CylinderGeometry(0.145, 0.145, 0.126, 18),
              new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.38, metalness: 0.22 })
            );
            rim.rotation.x = Math.PI / 2;
            const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.036, 0.132), lowerMat);
            const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.28, 0.132), lowerMat);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.144, 14), aluMat);
            hub.rotation.x = Math.PI / 2;
            g.add(tire, rim, spoke1, spoke2, hub);
            return g;
          };

          const wRL = makeWheel();
          wRL.position.set(-0.24, 0.22, -0.5);
          const wRR = makeWheel();
          wRR.position.set(-0.24, 0.22, 0.5);
          const wFL = makeWheel();
          wFL.position.set(0.32, 0.22, -0.5);
          const wFR = makeWheel();
          wFR.position.set(0.32, 0.22, 0.5);

          // Swivel caster assembly (fork + axle + ball)
          const caster = new THREE.Group();
          caster.position.set(0.42, 0, 0);
          const casterPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.035, 16), aluMat);
          casterPlate.position.y = 0.16;
          const casterFork = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.14), aluMat);
          casterFork.position.y = 0.11;
          const casterBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.085, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xe2e4e0, roughness: 0.26, metalness: 0.65 })
          );
          casterBall.position.y = 0.085;
          caster.add(casterPlate, casterFork, casterBall);

          robot.add(wRL, wRR, wFL, wFR, caster);
          scene.add(robot);

          // Trajectory trail
          const trailPts: THREE.Vector3[] = [];
          const trailGeo = new THREE.BufferGeometry();
          const trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x0284c7 }));
          scene.add(trailLine);

          let pose: DiffDriveState = { x: 0, z: 0, theta: 0, wheelAngleL: 0, wheelAngleR: 0 };
          let uiAcc = 0;

          return {
            update: (_elapsed, dt) => {
              const c = cfgRef.current;
              if (c.resetTick !== lastResetRef.current) {
                lastResetRef.current = c.resetTick;
                pose = { x: 0, z: 0, theta: 0, wheelAngleL: 0, wheelAngleR: 0 };
                trailPts.length = 0;
                trailGeo.setFromPoints([]);
              }

              const rM = c.wheelRadiusMm / 1000;
              const step = stepDifferentialDrive(pose, c.omegaL, c.omegaR, rM, wheelbaseM, dt * 1.4);
              pose = step.next;

              // Keep inside arena bounds cleanly
              if (Math.hypot(pose.x, pose.z) > 1.8) {
                pose.x *= 0.99;
                pose.z *= 0.99;
              }

              const is4wd = c.driveMode === '4wd';
              wFL.visible = is4wd;
              wFR.visible = is4wd;
              caster.visible = !is4wd;

              const scaleW = c.wheelRadiusMm / 32.5;
              wRL.scale.set(scaleW, scaleW, 1);
              wRR.scale.set(scaleW, scaleW, 1);
              wFL.scale.set(scaleW, scaleW, 1);
              wFR.scale.set(scaleW, scaleW, 1);

              robot.position.set(pose.x * 2.2, 0, pose.z * 2.2);
              robot.rotation.y = pose.theta;
              wRL.rotation.z = -pose.wheelAngleL;
              wFL.rotation.z = -pose.wheelAngleL;
              wRR.rotation.z = -pose.wheelAngleR;
              wFR.rotation.z = -pose.wheelAngleR;

              if (trailPts.length === 0 || trailPts[trailPts.length - 1].distanceTo(robot.position) > 0.08) {
                trailPts.push(new THREE.Vector3(robot.position.x, 0.04, robot.position.z));
                if (trailPts.length > 180) trailPts.shift();
                trailGeo.setFromPoints(trailPts);
              }

              uiAcc += dt;
              if (uiAcc > 0.12) {
                uiAcc = 0;
                setReadout({
                  v: step.linearVelMs,
                  w: step.angularVelRadS,
                  circ: step.circumferenceM,
                  turnR: step.turningRadiusM === null ? '∞ (Straight)' : `${Math.abs(step.turningRadiusM).toFixed(2)} m`,
                  x: pose.x,
                  z: pose.z,
                });
              }
            },
          };
        }}
      />

      <div className="flex flex-wrap gap-1.5">
        <button onClick={() => setPreset(8, 8)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10.5px] hover:border-[#141414]">Forward</button>
        <button onClick={() => setPreset(-6, -6)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10.5px] hover:border-[#141414]">Reverse</button>
        <button onClick={() => setPreset(2, 8)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10.5px] hover:border-[#141414]">Curve Left</button>
        <button onClick={() => setPreset(8, 2)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10.5px] hover:border-[#141414]">Curve Right</button>
        <button onClick={() => setPreset(-6, 6)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10.5px] hover:border-[#141414]">Spin CCW</button>
        <button onClick={() => setPreset(0, 0)} className="border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[10.5px] hover:border-[#141414]">Stop</button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3">
          <label className="block text-[10.5px]">
            <div className="flex justify-between font-mono"><span>Left Wheel ωL</span><span>{omegaL.toFixed(1)} rad/s</span></div>
            <input type="range" min={-12} max={12} step={0.5} value={omegaL} onChange={(e) => { setOmegaL(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
          </label>
          <label className="block text-[10.5px]">
            <div className="flex justify-between font-mono"><span>Right Wheel ωR</span><span>{omegaR.toFixed(1)} rad/s</span></div>
            <input type="range" min={-12} max={12} step={0.5} value={omegaR} onChange={(e) => { setOmegaR(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
          </label>
          <label className="block text-[10.5px]">
            <div className="flex justify-between font-mono"><span>Wheel Radius (r)</span><span>{wheelRadiusMm.toFixed(1)} mm</span></div>
            <input type="range" min={20} max={55} step={0.5} value={wheelRadiusMm} onChange={(e) => { setWheelRadiusMm(Number(e.target.value)); onInteracted(); }} className="w-full accent-[#141414]" />
          </label>
        </div>

        <div className="space-y-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3 font-mono text-[11px]">
          <div className="text-[10px] text-[#5C5C58]">v = r(ωR + ωL)/2 · ω = r(ωR − ωL)/L · L = 135 mm</div>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="border border-[#DCDCD6] bg-white px-2 py-1">
              <div className="text-[9px] text-[#8E8E88]">Linear v</div>
              <div className="font-semibold text-[#141414]">{readout.v.toFixed(3)} m/s</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1">
              <div className="text-[9px] text-[#8E8E88]">Angular ω</div>
              <div className="font-semibold text-[#141414]">{readout.w.toFixed(2)} rad/s</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1">
              <div className="text-[9px] text-[#8E8E88]">Circumference</div>
              <div className="font-semibold text-[#141414]">{(readout.circ * 1000).toFixed(0)} mm</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1">
              <div className="text-[9px] text-[#8E8E88]">Turn Radius</div>
              <div className="font-semibold text-[#0284C7]">{readout.turnR}</div>
            </div>
          </div>
          <div className="text-[10px] text-[#5C5C58]">Pose: X={readout.x.toFixed(2)} m · Z={readout.z.toFixed(2)} m</div>
        </div>
      </div>
    </div>
  );
}
