import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Layers, RotateCcw } from 'lucide-react';
import { computeCenterOfGravity } from '../../../platform/engine/roboticsPhysics';
import { buildComponent3D, type ExplodedPart } from '../../../platform/three/models';
import { LabStage3D } from '../../../platform/components/lessons/m34/LabStage3D';

interface RobotChassisLab3DProps {
  onInteracted: () => void;
}

export function RobotChassisLab3D({ onInteracted }: RobotChassisLab3DProps) {
  const [materialType, setMaterialType] = useState<'aluminum' | 'acrylic'>('aluminum');
  const [explode, setExplode] = useState(0);
  const [showTopDeck, setShowTopDeck] = useState(true);
  const [batteryX, setBatteryX] = useState(-0.02); // meters
  const [batteryZ, setBatteryZ] = useState(0);
  const [batteryHeight, setBatteryHeight] = useState(0.032);
  const [sensorX, setSensorX] = useState(0.095);

  const stateRef = useRef({ materialType, explode, showTopDeck, batteryX, batteryZ, batteryHeight, sensorX });
  stateRef.current = { materialType, explode, showTopDeck, batteryX, batteryZ, batteryHeight, sensorX };

  const cog = useMemo(
    () =>
      computeCenterOfGravity([
        {
          id: 'frame',
          label: materialType === 'aluminum' ? '6061 Aluminum Frame' : 'PMMA Acrylic Frame',
          massKg: materialType === 'aluminum' ? 0.34 : 0.18,
          x: 0,
          y: 0.038,
          z: 0,
        },
        { id: 'motors', label: 'Dual TT Drive Motors', massKg: 0.09, x: -0.02, y: 0.028, z: 0 },
        { id: 'battery', label: '7.4V Li-ion Battery Pack', massKg: 0.28, x: batteryX, y: batteryHeight, z: batteryZ },
        { id: 'mcu', label: 'Arduino UNO + Driver', massKg: 0.065, x: -0.015, y: 0.075, z: 0 },
        { id: 'sensor', label: 'Front Ultrasonic Sensor', massKg: 0.025, x: sensorX, y: 0.088, z: 0 },
      ]),
    [materialType, batteryX, batteryZ, batteryHeight, sensorX]
  );
  const cogRef = useRef(cog);
  cogRef.current = cog;

  return (
    <div className="space-y-3 border border-[#DCDCD6] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEB] pb-2.5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C5C58]">
            Module 05 · Interactive Mechanical Lab
          </div>
          <h4 className="text-[14px] font-semibold text-[#141414]">Mobile Robot Chassis &amp; Centre of Gravity</h4>
        </div>
        <div className="flex items-center gap-1.5">
          {(['aluminum', 'acrylic'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMaterialType(m);
                onInteracted();
              }}
              className={`border px-2.5 py-1 text-[10.5px] font-medium capitalize ${
                materialType === m ? 'border-[#141414] bg-[#141414] text-white' : 'border-[#DCDCD6] text-[#141414]'
              }`}
            >
              {m === 'aluminum' ? '6061 Aluminum' : 'Cast Acrylic'}
            </button>
          ))}
          <button
            onClick={() => {
              setExplode((v) => (v > 0.1 ? 0 : 1));
              onInteracted();
            }}
            className={`flex items-center gap-1 border px-2.5 py-1 text-[10.5px] font-medium ${
              explode > 0.1 ? 'border-[#0284C7] bg-[#0284C7] text-white' : 'border-[#DCDCD6] text-[#141414]'
            }`}
          >
            <Layers className="h-3 w-3" />
            {explode > 0.1 ? 'Assemble' : 'Explode'}
          </button>
          <button
            onClick={() => {
              setBatteryX(-0.02);
              setBatteryZ(0);
              setBatteryHeight(0.032);
              setSensorX(0.095);
              setExplode(0);
              setShowTopDeck(true);
              onInteracted();
            }}
            className="border border-[#DCDCD6] p-1 text-[#5C5C58] hover:text-[#141414]"
            title="Reset experiment"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <LabStage3D
        cameraPos={[3.3, 2.3, 3.6]}
        cameraTarget={[0, 0.45, 0]}
        className="h-[300px] w-full"
        onInteract={onInteracted}
        onBuild={({ scene, maxAniso }) => {
          const alAsset = buildComponent3D('chassis_aluminum', null, maxAniso);
          const acAsset = buildComponent3D('chassis_acrylic', null, maxAniso);
          alAsset.root.scale.setScalar(1.05);
          acAsset.root.scale.setScalar(1.05);
          scene.add(alAsset.root, acAsset.root);

          // Movable Battery pack proxy
          const battery = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.22, 0.42),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 })
          );
          const batBand = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 0.06, 0.44),
            new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.4 })
          );
          battery.add(batBand);
          battery.castShadow = true;
          scene.add(battery);

          // Movable Ultrasonic module proxy
          const sensor = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.24, 0.48),
            new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
          );
          scene.add(sensor);

          // Live Centre of Gravity sphere + vertical plumb line
          const cogMat = new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            emissive: 0x0284c7,
            emissiveIntensity: 0.55,
          });
          const cogMarker = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), cogMat);
          const plumbGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 1, 0),
          ]);
          const plumb = new THREE.Line(
            plumbGeo,
            new THREE.LineBasicMaterial({ color: 0x0284c7 })
          );
          scene.add(cogMarker, plumb);

          const target = new THREE.Vector3();
          const applyExplode = (parts: ExplodedPart[] | undefined, ef: number, dt: number) => {
            if (!parts) return;
            for (const p of parts) {
              target.copy(p.rest).addScaledVector(p.offset, ef);
              p.obj.position.lerp(target, Math.min(1, dt * 8));
            }
          };

          return {
            update: (_elapsed, dt) => {
              const s = stateRef.current;
              alAsset.root.visible = s.materialType === 'aluminum';
              acAsset.root.visible = s.materialType === 'acrylic';
              const active = s.materialType === 'aluminum' ? alAsset : acAsset;
              applyExplode(active.explodedParts, s.explode, dt);

              // Toggle upper deck visibility
              active.root.traverse((obj) => {
                if (obj.userData?.partLabel === 'Upper Controller & Sensor Deck') {
                  obj.visible = s.showTopDeck;
                }
              });

              battery.position.set(s.batteryX * 10, 0.14 + s.batteryHeight * 9, s.batteryZ * 10);
              sensor.position.set(s.sensorX * 10, 0.92 + s.explode * 0.65, 0);

              const c = cogRef.current;
              const cx = c.x * 10;
              const cy = Math.max(0.18, c.y * 9.5);
              const cz = c.z * 10;
              cogMarker.position.set(cx, cy, cz);
              const col = c.tipRisk === 'HIGH' ? 0xb42318 : c.tipRisk === 'MODERATE' ? 0xc7a42e : 0x0284c7;
              cogMat.color.setHex(col);
              cogMat.emissive.setHex(col);
              plumbGeo.setFromPoints([new THREE.Vector3(cx, 0.02, cz), new THREE.Vector3(cx, cy, cz)]);
            },
          };
        }}
      />

      {/* Controls */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 border border-[#EEEEEB] bg-[#FAFAF8] p-3">
          <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C5C58]">
            Component Placement &amp; View
          </div>
          <label className="block text-[11px] text-[#3F3F3B]">
            <div className="flex justify-between font-mono text-[10px]">
              <span>Battery Fore/Aft (X)</span>
              <span>{(batteryX * 1000).toFixed(0)} mm</span>
            </div>
            <input
              type="range"
              min={-0.09}
              max={0.09}
              step={0.005}
              value={batteryX}
              onChange={(e) => {
                setBatteryX(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#141414]"
            />
          </label>
          <label className="block text-[11px] text-[#3F3F3B]">
            <div className="flex justify-between font-mono text-[10px]">
              <span>Battery Lateral Offset (Z)</span>
              <span>{(batteryZ * 1000).toFixed(0)} mm</span>
            </div>
            <input
              type="range"
              min={-0.06}
              max={0.06}
              step={0.005}
              value={batteryZ}
              onChange={(e) => {
                setBatteryZ(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#141414]"
            />
          </label>
          <label className="block text-[11px] text-[#3F3F3B]">
            <div className="flex justify-between font-mono text-[10px]">
              <span>Battery Mounting Height (Y)</span>
              <span>{(batteryHeight * 1000).toFixed(0)} mm</span>
            </div>
            <input
              type="range"
              min={0.025}
              max={0.095}
              step={0.005}
              value={batteryHeight}
              onChange={(e) => {
                setBatteryHeight(Number(e.target.value));
                onInteracted();
              }}
              className="w-full accent-[#141414]"
            />
          </label>
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-[11px] text-[#141414]">
              <input
                type="checkbox"
                checked={showTopDeck}
                onChange={(e) => {
                  setShowTopDeck(e.target.checked);
                  onInteracted();
                }}
                className="accent-[#141414]"
              />
              Show Upper Electronics Deck
            </label>
            <span className="font-mono text-[10px] text-[#5C5C58]">Explode: {Math.round(explode * 100)}%</span>
          </div>
        </div>

        {/* Live CoG Telemetry */}
        <div className="space-y-2 border border-[#DCDCD6] bg-[#FAFAF8] p-3">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C5C58]">
              Calculated Centre of Gravity
            </span>
            <span
              className={`border px-1.5 py-0.5 font-mono text-[9.5px] font-semibold ${
                cog.tipRisk === 'HIGH'
                  ? 'border-[#B42318]/40 bg-[#FEF3F2] text-[#B42318]'
                  : cog.tipRisk === 'MODERATE'
                    ? 'border-[#C7A42E]/60 bg-[#FCF9EE] text-[#8C6D14]'
                    : 'border-[#0284C7]/40 bg-[#F0F9FF] text-[#0284C7]'
              }`}
            >
              TIP RISK: {cog.tipRisk}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">CoG X</div>
              <div className="font-semibold text-[#141414]">{(cog.x * 1000).toFixed(1)} mm</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">CoG Y</div>
              <div className="font-semibold text-[#141414]">{(cog.y * 1000).toFixed(1)} mm</div>
            </div>
            <div className="border border-[#DCDCD6] bg-white px-2 py-1.5">
              <div className="text-[9px] text-[#8E8E88]">CoG Z</div>
              <div className="font-semibold text-[#141414]">{(cog.z * 1000).toFixed(1)} mm</div>
            </div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[10px]">
              <span className="text-[#5C5C58]">Total Mass: {(cog.totalMassKg * 1000).toFixed(0)} g</span>
              <span className="font-semibold text-[#141414]">Stability: {cog.stabilityScore}/100</span>
            </div>
            <div className="h-1.5 w-full bg-[#EEEEEB]">
              <div
                className="h-full transition-all"
                style={{
                  width: `${cog.stabilityScore}%`,
                  backgroundColor: cog.tipRisk === 'HIGH' ? '#B42318' : cog.tipRisk === 'MODERATE' ? '#C7A42E' : '#0284C7',
                }}
              />
            </div>
          </div>
          <p className="text-[11px] leading-snug text-[#3F3F3B]">{cog.warning}</p>
        </div>
      </div>
    </div>
  );
}
