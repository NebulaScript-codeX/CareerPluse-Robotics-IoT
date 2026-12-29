import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface PirMotionLab3DProps {
  onInteracted: () => void;
}

export function PirMotionLab3D({ onInteracted }: PirMotionLab3DProps) {
  const [personX, setPersonX] = useState(2.2); // distance from PIR in meters (simulated)
  const [personZ, setPersonZ] = useState(0); // lateral offset
  const [sensitivity, setSensitivity] = useState(70); // 0..100
  const [rangeM, setRangeM] = useState(5.0); // 3..7m
  const [heatDisturbance, setHeatDisturbance] = useState(false);
  const [holdSec, setHoldSec] = useState(0);

  const prevPosRef = useRef({ x: 2.2, z: 0 });
  const distM = Math.hypot(personX, personZ);
  const angleDeg = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(personZ, Math.max(0.01, personX))));
  const inCone = distM <= rangeM && angleDeg <= 55;
  const effectiveRange = rangeM * (0.45 + (sensitivity / 100) * 0.55);
  const inSensitiveZone = distM <= effectiveRange && angleDeg <= 55;

  const [lastMovedAt, setLastMovedAt] = useState(0);

  useEffect(() => {
    const moved = Math.hypot(personX - prevPosRef.current.x, personZ - prevPosRef.current.z);
    if (moved > 0.03) {
      prevPosRef.current = { x: personX, z: personZ };
      if (inSensitiveZone) {
        setLastMovedAt(Date.now());
        setHoldSec(3);
      }
    }
  }, [personX, personZ, inSensitiveZone]);

  useEffect(() => {
    if (heatDisturbance) {
      setHoldSec(3);
      setLastMovedAt(Date.now());
    }
  }, [heatDisturbance]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const elapsed = (Date.now() - lastMovedAt) / 1000;
      if (heatDisturbance) setHoldSec(3);
      else if (lastMovedAt > 0 && elapsed < 3) setHoldSec(Math.ceil(3 - elapsed));
      else setHoldSec(0);
    }, 250);
    return () => window.clearInterval(id);
  }, [lastMovedAt, heatDisturbance]);

  const motionActive = holdSec > 0 || heatDisturbance;

  const stateRef = useRef({ personX, personZ, effectiveRange, motionActive, heatDisturbance });
  stateRef.current = { personX, personZ, effectiveRange, motionActive, heatDisturbance };

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[2.5, 3.3, 4.9]}
          cameraTarget={[0.5, 0.45, 0]}
          className="h-[340px] w-full"
          onInteract={onInteracted}
          onBuild={({ scene, maxAniso }) => {
            // Mount PIR on a vertical test stand facing +X
            const stand = new THREE.Mesh(
              new THREE.BoxGeometry(0.18, 0.95, 0.45),
              new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.5 })
            );
            stand.position.set(-1.85, 0.47, 0);
            stand.castShadow = true;
            scene.add(stand);

            const pir = buildComponent3D('pir_sensor', null, maxAniso);
            pir.root.position.set(-1.68, 0.72, 0);
            pir.root.rotation.z = -Math.PI / 2;
            pir.root.scale.setScalar(0.8);
            scene.add(pir.root);

            // Translucent 110° detection cone
            const coneMat = new THREE.MeshBasicMaterial({
              color: 0x06b6d4,
              transparent: true,
              opacity: 0.14,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            const coneGeo = new THREE.ConeGeometry(1.0, 1.0, 24, 1, true);
            const cone = new THREE.Mesh(coneGeo, coneMat);
            cone.rotation.z = Math.PI / 2;
            scene.add(cone);

            // Articulated stylized human figure (torso, head, legs, arms)
            const person = new THREE.Group();
            const bodyMat = new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.55 });
            const headMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cb, roughness: 0.45 });
            const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 8, 14), bodyMat);
            torso.position.y = 0.78;
            torso.castShadow = true;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), headMat);
            head.position.y = 1.24;
            head.castShadow = true;
            const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.48, 10), bodyMat);
            legL.position.set(-0.08, 0.24, 0);
            const legR = legL.clone();
            legR.position.x = 0.08;
            person.add(torso, head, legL, legR);
            scene.add(person);

            // Thermal disturbance heat wave marker (shown when toggled)
            const heatMat = new THREE.MeshBasicMaterial({ color: 0xd97706, transparent: true, opacity: 0.45, wireframe: true });
            const heatPlume = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), heatMat);
            heatPlume.position.set(-0.4, 0.65, -0.95);
            scene.add(heatPlume);

            let smX = 0;
            let smZ = 0;
            return {
              update(elapsed, dt) {
                const st = stateRef.current;
                const worldX = -1.6 + (st.personX / 7) * 3.8;
                const worldZ = (st.personZ / 3.5) * 2.0;
                smX = THREE.MathUtils.damp(smX, worldX, 10, dt);
                smZ = THREE.MathUtils.damp(smZ, worldZ, 10, dt);
                person.position.set(smX, 0, smZ);

                const coneLen = (st.effectiveRange / 7) * 3.9;
                const radius = Math.tan(THREE.MathUtils.degToRad(50)) * coneLen * 0.55;
                cone.scale.set(radius, coneLen, radius);
                cone.position.set(-1.6 + coneLen / 2, 0.72, 0);
                coneMat.color.setHex(st.motionActive ? 0xc7a42e : 0x06b6d4);
                coneMat.opacity = st.motionActive ? 0.22 : 0.12;

                heatPlume.visible = st.heatDisturbance;
                if (st.heatDisturbance) {
                  heatPlume.position.y = 0.55 + Math.sin(elapsed * 4) * 0.18;
                  heatPlume.rotation.y = elapsed * 1.4;
                }
              },
            };
          }}
        />
        <div
          className={`absolute right-3 top-3 border px-3 py-1.5 font-mono text-[11px] font-semibold ${
            motionActive
              ? 'border-[#C7A42E] bg-[#FBF7EB] text-[#855B14]'
              : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
          }`}
        >
          OUT: {motionActive ? `HIGH · MOTION (${holdSec}s hold)` : 'LOW · CLEAR'}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Subject Distance</div>
          <div className="mt-1 font-mono text-[19px] font-bold">{distM.toFixed(1)} m</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Effective Range</div>
          <div className="mt-1 font-mono text-[19px] font-bold text-[#0284C7]">{effectiveRange.toFixed(1)} m</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Cone Status</div>
          <div className="mt-1 font-mono text-[14px] font-bold text-[#141414]">
            {inSensitiveZone ? 'INSIDE ZONE' : inCone ? 'LOW SENSITIVITY' : 'OUTSIDE FOV'}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Trigger Source</div>
          <div className="mt-1 font-mono text-[14px] font-bold text-[#855B14]">
            {heatDisturbance ? 'FALSE (HEAT)' : motionActive ? 'HUMAN IR' : 'NONE'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-4">
        <label className="space-y-1">
          <div className="flex justify-between text-[11.5px] font-medium">
            <span>Move Forward / Back</span>
            <span className="font-mono">{personX.toFixed(1)} m</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={6.8}
            step={0.1}
            value={personX}
            onChange={(e) => {
              setPersonX(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11.5px] font-medium">
            <span>Move Left / Right</span>
            <span className="font-mono">{personZ.toFixed(1)} m</span>
          </div>
          <input
            type="range"
            min={-3.2}
            max={3.2}
            step={0.1}
            value={personZ}
            onChange={(e) => {
              setPersonZ(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[11.5px] font-medium">
            <span>Sensitivity / Range</span>
            <span className="font-mono">{sensitivity}% · {rangeM.toFixed(1)}m</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={sensitivity}
            onChange={(e) => {
              const v = Number(e.target.value);
              setSensitivity(v);
              setRangeM(3 + (v / 100) * 4);
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
        </label>

        <div className="flex flex-col justify-end">
          <button
            type="button"
            onClick={() => {
              setHeatDisturbance((v) => !v);
              onInteracted();
            }}
            className={`border px-3 py-2 text-[11.5px] font-semibold ${
              heatDisturbance
                ? 'border-[#C7A42E] bg-[#FBF7EB] text-[#855B14]'
                : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
            }`}
          >
            {heatDisturbance ? 'Stop Heater Draft (False Trigger)' : 'Simulate Heater False Trigger'}
          </button>
        </div>
      </div>
    </div>
  );
}
