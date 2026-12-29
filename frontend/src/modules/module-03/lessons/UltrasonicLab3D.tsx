import { useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCw } from 'lucide-react';
import { buildComponent3D } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface UltrasonicLab3DProps {
  onInteracted: () => void;
}

export function UltrasonicLab3D({ onInteracted }: UltrasonicLab3DProps) {
  const [distanceCm, setDistanceCm] = useState(45);
  const [showWaves, setShowWaves] = useState(true);
  const [pinInfo, setPinInfo] = useState<{ label: string; desc: string } | null>(null);
  const [angleDeg, setAngleDeg] = useState(0);

  const stateRef = useRef({ distanceCm: 45, showWaves: true, angleDeg: 0 });
  stateRef.current = { distanceCm, showWaves, angleDeg };

  // Physics: Speed of sound ≈ 343 m/s = 0.0343 cm/µs
  const roundTripUs = Math.round((distanceCm * 2) / 0.0343);
  const effectiveAngleLoss = Math.abs(angleDeg) > 35;
  const outOfRange = distanceCm < 2 || distanceCm > 400;
  const measuredCm = outOfRange || effectiveAngleLoss ? null : distanceCm;

  return (
    <div className="space-y-4">
      <div className="relative">
        <LabStage3D
          cameraPos={[2.9, 2.35, 4.1]}
          cameraTarget={[0.5, 0.45, 0]}
          className="h-[340px] w-full"
          onInteract={onInteracted}
          onPinClick={(label, desc) => {
            setPinInfo({ label, desc });
            onInteracted();
          }}
          onBuild={({ scene, maxAniso }) => {
            // Mount HC-SR04 facing +X along the bench track
            const sensor = buildComponent3D('hc_sr04', null, maxAniso);
            sensor.root.position.set(-1.35, 0.05, 0);
            sensor.root.rotation.y = Math.PI / 2;
            scene.add(sensor.root);

            // Measurement rail track on floor
            const rail = new THREE.Mesh(
              new THREE.BoxGeometry(3.8, 0.03, 0.36),
              new THREE.MeshStandardMaterial({ color: 0xdeded6, roughness: 0.72 })
            );
            rail.position.set(0.55, 0.015, 0);
            rail.receiveShadow = true;
            scene.add(rail);

            // Draggable obstacle block
            const obstacleGroup = new THREE.Group();
            const obsBody = new THREE.Mesh(
              new THREE.BoxGeometry(0.18, 1.15, 1.1),
              new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.42, metalness: 0.18 })
            );
            obsBody.position.y = 0.58;
            obsBody.castShadow = true;
            const obsStripe = new THREE.Mesh(
              new THREE.BoxGeometry(0.2, 0.12, 1.12),
              new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.45 })
            );
            obsStripe.position.y = 0.96;
            obstacleGroup.add(obsBody, obsStripe);
            scene.add(obstacleGroup);

            // Animated 40 kHz TX (cyan) and Echo RX (amber) wavefront rings
            const txRings: THREE.Mesh[] = [];
            const rxRings: THREE.Mesh[] = [];
            for (let i = 0; i < 4; i++) {
              const tRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.18, 0.014, 10, 28),
                new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.0 })
              );
              tRing.rotation.y = Math.PI / 2;
              tRing.position.set(-1.0, 0.48, -0.22);
              scene.add(tRing);
              txRings.push(tRing);

              const rRing = new THREE.Mesh(
                new THREE.TorusGeometry(0.18, 0.014, 10, 28),
                new THREE.MeshBasicMaterial({ color: 0xc7a42e, transparent: true, opacity: 0.0 })
              );
              rRing.rotation.y = Math.PI / 2;
              rRing.position.set(0.5, 0.48, 0.22);
              scene.add(rRing);
              rxRings.push(rRing);
            }

            let smoothedX = 0.5;
            return {
              update(elapsed, dt) {
                const { distanceCm: d, showWaves: sw, angleDeg: ang } = stateRef.current;
                const targetX = -0.78 + Math.min(3.1, (d / 180) * 3.1);
                smoothedX = THREE.MathUtils.damp(smoothedX, targetX, 8, dt);
                obstacleGroup.position.x = smoothedX;
                obstacleGroup.rotation.y = THREE.MathUtils.degToRad(ang);

                const span = Math.max(0.25, smoothedX - -1.02);
                const deflected = Math.abs(ang) > 35;

                for (let i = 0; i < txRings.length; i++) {
                  const tPhase = (elapsed * 0.9 + i / txRings.length) % 1;
                  const tMesh = txRings[i];
                  const tMat = tMesh.material as THREE.MeshBasicMaterial;
                  tMesh.visible = sw;
                  if (sw) {
                    tMesh.position.x = -1.02 + tPhase * span;
                    const s = 0.65 + tPhase * 1.15;
                    tMesh.scale.set(s, s, 1);
                    tMat.opacity = (1 - tPhase) * 0.72;
                  }

                  const rPhase = (elapsed * 0.9 + i / rxRings.length + 0.5) % 1;
                  const rMesh = rxRings[i];
                  const rMat = rMesh.material as THREE.MeshBasicMaterial;
                  rMesh.visible = sw && !deflected;
                  if (sw && !deflected) {
                    rMesh.position.x = smoothedX - 0.1 - rPhase * span;
                    const s = 0.65 + rPhase * 1.1;
                    rMesh.scale.set(s, s, 1);
                    rMat.opacity = (1 - rPhase) * 0.65;
                  }
                }
              },
            };
          }}
        />
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-3 border border-[#DCDCD6] bg-white/95 px-3 py-1.5 font-mono text-[11px]">
          <span className="text-[#0284C7]">● TX 40 kHz Pulse</span>
          <span className="text-[#855B14]">● Echo Return</span>
        </div>
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-1.5 border border-[#DCDCD6] bg-white/95 px-2.5 py-1 text-[11px] text-[#5C5C58]">
          <RotateCw className="h-3 w-3" />
          Drag to orbit · Scroll to zoom · Click pins on HC-SR04
        </div>
      </div>

      {pinInfo && (
        <div className="border border-[#C7A42E] bg-[#FBF7EB] px-4 py-2 text-[12.5px] text-[#141414]">
          <strong className="font-mono">{pinInfo.label}</strong> — {pinInfo.desc}
        </div>
      )}

      {/* Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">True Distance</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#141414]">{distanceCm} cm</div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Echo Pulse (TOF)</div>
          <div className="mt-1 font-mono text-[20px] font-bold text-[#0284C7]">
            {measuredCm !== null ? `${roundTripUs} µs` : 'TIMEOUT'}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Calculated Readout</div>
          <div className={`mt-1 font-mono text-[20px] font-bold ${measuredCm !== null ? 'text-[#1D6E48]' : 'text-[#B42318]'}`}>
            {measuredCm !== null ? `${measuredCm.toFixed(1)} cm` : 'NO ECHO'}
          </div>
        </div>
        <div className="border border-[#DCDCD6] bg-white p-3">
          <div className="text-[10.5px] uppercase tracking-[0.05em] text-[#5C5C58]">Formula</div>
          <div className="mt-1 font-mono text-[12px] font-semibold text-[#141414]">
            (t × 0.0343) / 2
          </div>
          <div className="text-[10.5px] text-[#8E8E88]">Speed of sound: 343 m/s</div>
        </div>
      </div>

      {/* Bottom Controls Dock */}
      <div className="grid grid-cols-1 gap-4 border border-[#141414] bg-white p-4 md:grid-cols-3">
        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Obstacle Distance</span>
            <span className="font-mono">{distanceCm} cm</span>
          </div>
          <input
            type="range"
            min={2}
            max={200}
            value={distanceCm}
            onChange={(e) => {
              setDistanceCm(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
          <div className="flex justify-between text-[10px] text-[#8E8E88]">
            <span>2 cm (min)</span>
            <span>200 cm</span>
          </div>
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-medium text-[#141414]">
            <span>Target Surface Angle</span>
            <span className="font-mono">{angleDeg}°</span>
          </div>
          <input
            type="range"
            min={-55}
            max={55}
            value={angleDeg}
            onChange={(e) => {
              setAngleDeg(Number(e.target.value));
              onInteracted();
            }}
            className="w-full accent-[#141414]"
          />
          <div className="text-[10px] text-[#8E8E88]">
            {effectiveAngleLoss ? 'Steep angle deflects echo away from RX!' : 'Reflected wave returns to RX transducer.'}
          </div>
        </label>

        <div className="flex flex-col justify-between gap-2">
          <div className="text-[12px] font-medium text-[#141414]">Wave Visualization</div>
          <button
            type="button"
            onClick={() => {
              setShowWaves((v) => !v);
              onInteracted();
            }}
            className={`border px-3 py-2 text-[12px] font-semibold transition-colors ${
              showWaves
                ? 'border-[#141414] bg-[#141414] text-white'
                : 'border-[#DCDCD6] bg-white text-[#141414] hover:border-[#141414]'
            }`}
          >
            {showWaves ? 'Hide Ultrasonic Waves' : 'Show Ultrasonic Waves'}
          </button>
        </div>
      </div>
    </div>
  );
}
