import { useRef, useState } from 'react';
import * as THREE from 'three';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

const SURFACES = [
  { id: 'white', label: 'White Paper', reflectivity: 0.92, color: 0xf4f4f1 },
  { id: 'cardboard', label: 'Cardboard', reflectivity: 0.58, color: 0xb78b56 },
  { id: 'matte_black', label: 'Matte Black', reflectivity: 0.14, color: 0x1b1d20 },
  { id: 'mirror', label: 'Gloss / Metal', reflectivity: 0.98, color: 0xcbd5e1 },
] as const;

interface IrSensorLab3DProps {
  onInteracted: () => void;
}

export function IrSensorLab3D({ onInteracted }: IrSensorLab3DProps) {
  const [distanceCm, setDistanceCm] = useState(12);
  const [surfaceId, setSurfaceId] = useState<(typeof SURFACES)[number]['id']>('white');
  const [thresholdPct, setThresholdPct] = useState(40);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);

  const surface = SURFACES.find((s) => s.id === surfaceId) ?? SURFACES[0];
  // Inverse-square style attenuation multiplied by surface reflectivity
  const receivedPct = Math.min(100, Math.round(surface.reflectivity * (100 / Math.pow(Math.max(2, distanceCm) / 4.5, 1.35))));
  const detected = receivedPct >= thresholdPct;
  const aoVoltage = (receivedPct / 100) * 5;

  const stateRef = useRef({ distanceCm, color: surface.color, detected, reflectivity: surface.reflectivity });
  stateRef.current = { distanceCm, color: surface.color, detected, reflectivity: surface.reflectivity };

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[2.7, 2.25, 3.8]}
          cameraTarget={[0.35, 0.35, 0]}
          className="h-[320px] w-full"
          onInteract={onInteracted}
          onPinClick={(label, desc) => {
            setPinInfo({ label, desc });
            onInteracted();
          }}
          onBuild={({ scene, maxAniso }) => {
            const sensor = buildComponent3D('digital_sensor', null, maxAniso);
            sensor.root.position.set(-1.15, 0.05, 0);
            sensor.root.rotation.y = Math.PI / 2;
            scene.add(sensor.root);

            // Live detection LED mounted on module edge
            const ledMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0 });
            const detLed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), ledMat);
            detLed.position.set(-1.15, 0.32, 0.25);
            scene.add(detLed);

            // Obstacle card with variable surface color
            const cardMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.5 });
            const card = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.95), cardMat);
            card.position.set(0.4, 0.5, 0);
            card.castShadow = true;
            scene.add(card);

            // IR TX ray (subtle cyan-violet indicator) & reflected bounce ray (amber)
            const txMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.65 });
            const txBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.065, 1, 14), txMat);
            txBeam.rotation.z = Math.PI / 2;
            txBeam.position.set(-0.3, 0.26, -0.1);
            scene.add(txBeam);

            const rxMat = new THREE.MeshBasicMaterial({ color: 0xc7a42e, transparent: true, opacity: 0.5 });
            const rxBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.06, 1, 14), rxMat);
            rxBeam.rotation.z = Math.PI / 2;
            rxBeam.position.set(-0.3, 0.26, 0.1);
            scene.add(rxBeam);

            let smX = 0.4;
            return {
              update(_elapsed, dt) {
                const st = stateRef.current;
                const targetX = -0.65 + (st.distanceCm / 35) * 2.55;
                smX = THREE.MathUtils.damp(smX, targetX, 9, dt);
                card.position.x = smX;
                cardMat.color.setHex(st.color);
                ledMat.emissiveIntensity = st.detected ? 2.2 : 0.0;

                const span = Math.max(0.15, smX - -0.82);
                txBeam.scale.set(1, span, 1);
                txBeam.position.x = -0.82 + span / 2;
                rxBeam.scale.set(1, span, 1);
                rxBeam.position.x = -0.82 + span / 2;
                rxMat.opacity = Math.max(0.06, st.reflectivity * 0.72 * Math.min(1, 12 / Math.max(4, st.distanceCm)));
              },
            };
          }}
        />
        <div
          className={`absolute right-3 top-3 border px-3 py-1.5 font-mono text-[11px] font-semibold ${
            detected
              ? 'border-[#0284C7] bg-[#F0F9FF] text-[#0369A1]'
              : 'border-[#DCDCD6] bg-white text-[#5C5C58]'
          }`}
        >
          DO: {detected ? 'LOW (OBJECT DETECTED)' : 'HIGH (CLEAR)'}
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-4 py-2 text-[12.5px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Distance</div>
          <div className="mt-1 font-mono text-[19px] font-bold">{distanceCm} cm</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Reflected IR Signal</div>
          <div className="mt-1 font-mono text-[19px] font-bold text-[#0284C7]">{receivedPct}%</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Analog Output (AO)</div>
          <div className="mt-1 font-mono text-[19px] font-bold">{aoVoltage.toFixed(2)} V</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Comparator State</div>
          <div className={`mt-1 font-mono text-[15px] font-bold ${detected ? 'text-[#1D6E48]' : 'text-[#8E8E88]'}`}>
            {detected ? 'TRIGGERED' : 'IDLE'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-3">
        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Object Distance</span>
            <span className="font-mono">{distanceCm} cm</span>
          </div>
          <input
            type="range"
            min={2}
            max={35}
            value={distanceCm}
            onChange={(e) => {
              setDistanceCm(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Potentiometer Threshold</span>
            <span className="font-mono">{thresholdPct}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={90}
            value={thresholdPct}
            onChange={(e) => {
              setThresholdPct(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#C7A42E]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="text-[12px] font-medium">Target Surface Material</div>
          <div className="grid grid-cols-2 gap-1.5">
            {SURFACES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSurfaceId(s.id);
                  onInteracted();
                }}
                className={`border px-2 py-1 text-[11px] font-medium ${
                  surfaceId === s.id
                    ? 'border-[#141414] bg-[#141414] text-white'
                    : 'border-[#DCDCD6] bg-white text-[#3F3F3B] hover:border-[#141414]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
