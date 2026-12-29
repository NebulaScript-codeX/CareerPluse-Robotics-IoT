import { useRef, useState } from 'react';
import * as THREE from 'three';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface LightProximityLab3DProps {
  onInteracted: () => void;
}

export function LightProximityLab3D({ onInteracted }: LightProximityLab3DProps) {
  const [lux, setLux] = useState(420); // 10..1000 lux
  const [proximityCm, setProximityCm] = useState(18); // 2..40 cm
  const [thresholdAdc, setThresholdAdc] = useState(480);

  // Realistic LDR resistance curve: R = 100k * (lux / 10)^-0.75
  const ldrOhms = Math.round(Math.max(400, Math.min(200000, 100000 * Math.pow(Math.max(5, lux) / 10, -0.75))));
  const vOut = 5 * (10000 / (10000 + ldrOhms)); // 10k fixed pull-down resistor
  const adcUno = Math.round((vOut / 5) * 1023);
  const adcEsp = Math.round((vOut / 5) * 4095);
  const proxShadow = Math.max(0, 1 - proximityCm / 22);
  const effectiveAdc = Math.max(0, Math.round(adcUno * (1 - proxShadow * 0.55)));
  const nightAlert = effectiveAdc < thresholdAdc;

  const stateRef = useRef({ lux, proximityCm, nightAlert });
  stateRef.current = { lux, proximityCm, nightAlert };

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[2.7, 2.5, 3.8]}
          cameraTarget={[0, 0.5, 0]}
          className="h-[310px] w-full"
          onInteract={onInteracted}
          onBuild={({ scene, maxAniso }) => {
            const ldr = buildComponent3D('analog_sensor', null, maxAniso);
            ldr.root.position.set(0, 0, 0);
            scene.add(ldr.root);

            // Overhead lamp arm + glowing bulb
            const pole = new THREE.Mesh(
              new THREE.CylinderGeometry(0.045, 0.055, 2.0, 12),
              new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.45, roughness: 0.4 })
            );
            pole.position.set(-1.35, 1.0, 0);
            const arm = new THREE.Mesh(
              new THREE.BoxGeometry(1.45, 0.06, 0.08),
              new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.45, roughness: 0.4 })
            );
            arm.position.set(-0.65, 1.98, 0);
            const bulbMat = new THREE.MeshStandardMaterial({
              color: 0xfff8dc,
              emissive: 0xffe49c,
              emissiveIntensity: 1.5,
              roughness: 0.2,
            });
            const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 16), bulbMat);
            bulb.position.set(0, 1.82, 0);
            const lampLight = new THREE.PointLight(0xffe9b0, 3, 6);
            lampLight.position.set(0, 1.65, 0);
            scene.add(pole, arm, bulb, lampLight);

            // Translucent light cone
            const coneMat = new THREE.MeshBasicMaterial({
              color: 0xffe9b0,
              transparent: true,
              opacity: 0.14,
              depthWrite: false,
              side: THREE.DoubleSide,
            });
            const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 20, 1, true), coneMat);
            cone.position.set(0, 0.9, 0);
            scene.add(cone);

            // Proximity shadow blocker
            const blocker = new THREE.Mesh(
              new THREE.BoxGeometry(0.75, 0.08, 0.75),
              new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.55 })
            );
            blocker.castShadow = true;
            scene.add(blocker);

            let smProx = 1.1;
            return {
              update(_elapsed, dt) {
                const st = stateRef.current;
                const intensity = st.lux / 1000;
                bulbMat.emissiveIntensity = 0.2 + intensity * 2.4;
                lampLight.intensity = 0.3 + intensity * 5.0;
                coneMat.opacity = 0.03 + intensity * 0.22;

                const targetX = (st.proximityCm / 40) * 1.9;
                smProx = THREE.MathUtils.damp(smProx, targetX, 9, dt);
                blocker.position.set(smProx, 1.05, 0);
              },
            };
          }}
        />
        <div
          className={`absolute right-3 top-3 border px-3 py-1.5 font-mono text-[11px] font-semibold ${
            nightAlert
              ? 'border-[#C7A42E] bg-[#FBF7EB] text-[#855B14]'
              : 'border-[#DCDCD6] bg-white text-[#1D6E48]'
          }`}
        >
          {nightAlert ? 'AUTO-LIGHT: ON (BELOW THRESHOLD)' : 'AUTO-LIGHT: STANDBY'}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">LDR Resistance</div>
          <div className="mt-1 font-mono text-[18px] font-bold">
            {ldrOhms >= 1000 ? `${(ldrOhms / 1000).toFixed(1)} kΩ` : `${ldrOhms} Ω`}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">Divider Voltage</div>
          <div className="mt-1 font-mono text-[18px] font-bold text-[#0284C7]">{vOut.toFixed(2)} V</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">UNO 10-bit ADC</div>
          <div className="mt-1 font-mono text-[18px] font-bold">{effectiveAdc} / 1023</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase text-[#5C5C58]">ESP32 12-bit ADC</div>
          <div className="mt-1 font-mono text-[18px] font-bold">{adcEsp} / 4095</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-3">
        <label className="space-y-1">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Lamp Illumination</span>
            <span className="font-mono">{lux} lux</span>
          </div>
          <input
            type="range"
            min={10}
            max={1000}
            value={lux}
            onChange={(e) => {
              setLux(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#C7A42E]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Object Shadow Proximity</span>
            <span className="font-mono">{proximityCm} cm</span>
          </div>
          <input
            type="range"
            min={2}
            max={40}
            value={proximityCm}
            onChange={(e) => {
              setProximityCm(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
        </label>

        <label className="space-y-1">
          <div className="flex justify-between text-[12px] font-medium">
            <span>Alert Threshold (ADC)</span>
            <span className="font-mono">{thresholdAdc}</span>
          </div>
          <input
            type="range"
            min={100}
            max={900}
            value={thresholdAdc}
            onChange={(e) => {
              setThresholdAdc(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#0284C7]"
          />
        </label>
      </div>
    </div>
  );
}
