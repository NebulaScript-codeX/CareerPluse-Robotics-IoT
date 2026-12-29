import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createLabFloorGridTexture,
  createPcbTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type { LabStation, WorkshopMode } from '../../workshop/types';
import { createWireConnection } from '../../workshop/wiring';
import {
  evaluateSensor,
  GUIDED_SENSOR_STEPS,
  INITIAL_SENSOR_STATE,
  MATERIAL_PROPS,
  SENSOR_INVENTORY,
  SENSOR_PINS,
  type SensorLabState,
  type SensorType,
  type TargetMaterial,
} from './simulation';

export function SensorLabView({
  stations,
  activeStationId,
  onStationChange,
}: {
  stations?: LabStation[];
  activeStationId?: string;
  onStationChange?: (id: string) => void;
}) {
  const lab = getLabById('navigation');
  const activeMission = useLabStore((s) => s.activeMissions.navigation ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);
  const markStep = useLabStore((s) => s.markStepComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [state, setState] = useState<SensorLabState>(INITIAL_SENSOR_STATE);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const out = useMemo(() => evaluateSensor(state), [state]);
  const outRef = useRef(out);
  outRef.current = out;

  const currentStep = GUIDED_SENSOR_STEPS[stepIdx] ?? GUIDED_SENSOR_STEPS[0];
  const stepCheck = useMemo(() => currentStep.check(state), [currentStep, state]);
  useEffect(() => {
    if (stepCheck.ok) markStep(`sl-${currentStep.id}`);
  }, [stepCheck.ok, currentStep.id, markStep]);

  const sensorCalPassed =
    Boolean(state.mountedSensor) &&
    out.powered &&
    out.signalWired &&
    state.measuredNear &&
    state.measuredFar;

  const missionPassed = useMemo(() => {
    if (activeMission === 2) return sensorCalPassed;
    return sensorCalPassed && (state.testedMatteBlack || state.testedAluminum);
  }, [activeMission, sensorCalPassed, state.testedMatteBlack, state.testedAluminum]);

  useEffect(() => {
    if (sensorCalPassed) markComplete('nav-m3');
  }, [sensorCalPassed, markComplete]);

  const handleMountSensor = useCallback((itemId: string) => {
    labAudio.snap();
    setState((p) => ({
      ...p,
      mountedSensor: itemId as SensorType,
    }));
  }, []);

  const connectPins = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setState((prev) => {
      const { wire } = createWireConnection(SENSOR_PINS, fromId, toId);
      if (!wire || prev.wires.some((w) => w.id === wire.id)) return prev;
      if (!wire.valid) labAudio.alert();
      else labAudio.snap();
      return { ...prev, wires: [...prev.wires, wire] };
    });
  }, []);

  const handlePinClick = useCallback((pinId: string) => {
    setPendingPinId((prevPending) => {
      if (!prevPending) {
        labAudio.click();
        return pinId;
      }
      if (prevPending === pinId) return null;
      connectPins(prevPending, pinId);
      return null;
    });
  }, [connectPins]);

  const handleQuickWire = () => {
    const pairs: [string, string][] = [
      ['MCU_5V', 'S_VCC'],
      ['MCU_GND', 'S_GND'],
      ['MCU_D9', 'S_TRIG'],
      ['MCU_D10', 'S_OUT'],
    ];
    labAudio.snap();
    setState((prev) => {
      const next = [...prev.wires];
      for (const [a, b] of pairs) {
        const { wire } = createWireConnection(SENSOR_PINS, a, b);
        if (wire && !next.some((w) => w.id === wire.id)) next.push(wire);
      }
      return { ...prev, mountedSensor: prev.mountedSensor ?? 'ultrasonic', wires: next };
    });
  };

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;
    const mats = makeStudioMaterials();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ map: createLabFloorGridTexture(renderer), roughness: 0.86, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Calibrated Optical Rail Track (X = -0.3 .. +4.2)
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.65), mats.chrome);
    rail.position.set(2.0, 0.07, 0);
    rail.receiveShadow = true;
    scene.add(rail);

    // Tick marks along rail
    for (let i = 0; i <= 10; i++) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.55), i % 2 === 0 ? mats.yellow : mats.darkAnodized);
      tick.position.set(-0.2 + i * 0.44, 0.15, 0);
      scene.add(tick);
    }

    // MCU Bench Source (Left)
    const mcu = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.1, 1.45),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('uno', renderer), roughness: 0.42 })
    );
    mcu.position.set(-2.35, 0.25, 0);
    mcu.castShadow = true;
    scene.add(mcu);

    // Sensor Pedestal Bay
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 1.35), mats.darkAnodized);
    bay.position.set(-0.55, 0.26, 0);
    bay.castShadow = true;
    scene.add(bay);

    const sensorMeshG = new THREE.Group();
    sensorMeshG.position.set(-0.2, 0.85, 0);
    const sFace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.95), new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.4 }));
    sensorMeshG.add(sFace);
    for (const dz of [-0.24, 0.24]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 20), mats.chrome);
      eye.rotation.z = Math.PI / 2;
      eye.position.set(0.12, 0, dz);
      sensorMeshG.add(eye);
    }
    scene.add(sensorMeshG);

    // Acoustic/Optical Cone Visualization
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.0, 24, 1, true), beamMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(1.0, 0.85, 0);
    scene.add(beam);

    // Sliding Target Carriage Block
    const targetMat = new THREE.MeshStandardMaterial({ color: 0xc9ced8, roughness: 0.35, metalness: 0.5 });
    const targetG = new THREE.Group();
    const baseCar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.85), mats.yellow);
    baseCar.position.y = 0.23;
    targetG.add(baseCar);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 1.15), targetMat);
    plate.position.y = 0.98;
    plate.castShadow = true;
    targetG.add(plate);
    scene.add(targetG);

    // Pin markers
    const pinTargets: THREE.Mesh[] = [];
    for (const p of SENSOR_PINS) {
      const pm = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 14, 12),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.75 })
      );
      pm.position.set(...p.position);
      pm.userData.pinId = p.id;
      scene.add(pm);
      pinTargets.push(pm);
    }

    const wireGroup = new THREE.Group();
    scene.add(wireGroup);
    let lastWireSig = '';

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const hits = raycaster.intersectObjects(pinTargets, false);
        if (hits.length > 0) {
          handlePinClick(hits[0].object.userData.pinId as string);
        }
      },
      update: (_dt: number, elapsed: number) => {
        const s = stateRef.current;
        const o = outRef.current;

        sensorMeshG.visible = Boolean(s.mountedSensor);
        const sColor =
          s.mountedSensor === 'ir'
            ? 0x16a34a
            : s.mountedSensor === 'ldr'
            ? 0xf2b705
            : s.mountedSensor === 'dht22'
            ? 0xe2e8f0
            : 0x1e40af;
        (sFace.material as THREE.MeshStandardMaterial).color.setHex(sColor);

        // Move target carriage smoothly along calibrated rail
        const tx = 0.05 + (s.targetDistCm / 200) * 4.25;
        targetG.position.x += (tx - targetG.position.x) * 0.18;

        const matSpec = MATERIAL_PROPS[s.targetMaterial];
        targetMat.color.setHex(matSpec.color);
        targetMat.metalness = s.targetMaterial === 'aluminum' ? 0.85 : 0.1;
        targetMat.roughness = s.targetMaterial === 'matte_black' ? 0.92 : s.targetMaterial === 'acrylic' ? 0.1 : 0.45;

        // Beam visualization
        beam.visible = Boolean(s.mountedSensor && o.powered && o.signalWired && (s.mountedSensor === 'ultrasonic' || s.mountedSensor === 'ir'));
        const span = Math.max(0.15, targetG.position.x - 0.1);
        beam.scale.set(1, span / 2.0, 1);
        beam.position.x = -0.05 + span / 2;
        beamMat.color.setHex(s.mountedSensor === 'ir' ? (o.irDetected ? 0x22c55e : 0xef4444) : 0x38bdf8);
        beamMat.opacity = 0.14 + Math.sin(elapsed * 5) * 0.06;

        const sig = s.wires.map((w) => `${w.id}:${w.valid}`).join('|');
        if (sig !== lastWireSig) {
          lastWireSig = sig;
          while (wireGroup.children.length > 0) {
            const c = wireGroup.children[0] as THREE.Mesh;
            c.geometry.dispose();
            (c.material as THREE.Material).dispose();
            wireGroup.remove(c);
          }
          for (const w of s.wires) {
            const a = SENSOR_PINS.find((p) => p.id === w.fromPinId);
            const b = SENSOR_PINS.find((p) => p.id === w.toPinId);
            if (!a || !b) continue;
            const pA = new THREE.Vector3(...a.position);
            const pB = new THREE.Vector3(...b.position);
            const mid = pA.clone().lerp(pB, 0.5);
            mid.y += 0.4;
            const mesh = new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, mid, pB]), 18, 0.022, 8, false),
              new THREE.MeshStandardMaterial({ color: w.color })
            );
            wireGroup.add(mesh);
          }
        }
      },
    };
  }, [handlePinClick]);

  const mountedCounts: Record<string, number> = state.mountedSensor ? { [state.mountedSensor]: 1 } : {};

  // SVG Echo Timing Diagram or LDR Curve
  const echoRatio = Math.min(1, out.echoUs / 12000);
  const bottomPanel = (
    <div className="flex-1 min-h-0 px-3 py-2 flex items-center gap-4 bg-white">
      <div className="shrink-0 w-36">
        <div className="text-[10px] font-semibold text-[#14171d]">
          {state.mountedSensor === 'ldr' ? 'LDR Divider' : 'Echo Pulse Timing'}
        </div>
        <div className="font-mono-tech text-[18px] font-semibold text-[#0e7c86] mt-0.5">
          {state.mountedSensor === 'ldr' ? `${out.vOut.toFixed(2)} V` : `${out.echoUs.toFixed(0)} µs`}
        </div>
      </div>
      <svg viewBox="0 0 280 62" className="flex-1 h-full max-h-[82px] block bg-[#fafbfc] rounded-[3px] border border-[#d8dce3]">
        <line x1="8" y1="24" x2="272" y2="24" stroke="#e5e8ee" strokeWidth="1" />
        <line x1="8" y1="52" x2="272" y2="52" stroke="#e5e8ee" strokeWidth="1" />
        <polyline points="8,24 24,24 24,8 32,8 32,24 272,24" fill="none" stroke="#c5960a" strokeWidth="1.8" />
        {(() => {
          const endX = 48 + Math.max(8, echoRatio * 208);
          return (
            <polyline
              points={`8,52 48,52 48,${out.echoUs > 0 ? 35 : 52} ${endX},${out.echoUs > 0 ? 35 : 52} ${endX},52 272,52`}
              fill="none"
              stroke="#0e7c86"
              strokeWidth="1.8"
            />
          );
        })()}
        <text x="10" y="16" fontSize="7.5" fill="#737b8b" fontFamily="JetBrains Mono">TRIG</text>
        <text x="10" y="45" fontSize="7.5" fill="#0e7c86" fontFamily="JetBrains Mono">ECHO</text>
      </svg>
    </div>
  );

  const inspector = (
    <div className="space-y-2">
      <InspectorSection
        title="Target & Surface"
        badge={`${state.targetDistCm} cm`}
        defaultOpen
      >
        <div>
          <div className="flex justify-between text-[10.5px] mb-1">
            <span className="font-medium text-[#14171d]">Target Distance</span>
            <span className="font-mono-tech font-semibold text-[#0e7c86]">{state.targetDistCm} cm</span>
          </div>
          <input
            type="range"
            min={1}
            max={200}
            value={state.targetDistCm}
            onChange={(e) => {
              const d = Number(e.target.value);
              setState((p) => ({
                ...p,
                targetDistCm: d,
                measuredNear: p.measuredNear || d < 45,
                measuredFar: p.measuredFar || d > 110,
              }));
            }}
            className="cp-slider"
          />
        </div>

        <div>
          <div className="text-[10.5px] font-medium text-[#4e5563] mb-1.5">Surface Material</div>
          <div className="grid grid-cols-2 gap-1.5">
            {(['aluminum', 'wood', 'acrylic', 'matte_black'] as TargetMaterial[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  labAudio.click();
                  setState((p) => ({
                    ...p,
                    targetMaterial: m,
                    testedAluminum: p.testedAluminum || m === 'aluminum',
                    testedMatteBlack: p.testedMatteBlack || m === 'matte_black',
                  }));
                }}
                className={`py-1.5 px-2 rounded-[3px] border text-[10px] font-medium text-left cursor-pointer ${
                  state.targetMaterial === m
                    ? 'bg-[#14171d] border-[#14171d] text-white'
                    : 'bg-white border-[#d8dce3] text-[#4e5563] hover:text-[#14171d]'
                }`}
              >
                {MATERIAL_PROPS[m].label}
              </button>
            ))}
          </div>
        </div>
      </InspectorSection>

      {(state.mountedSensor === 'ir' || state.mountedSensor === 'ldr' || state.mountedSensor === 'dht22') && (
        <InspectorSection
          title="Sensor Calibration"
          badge={state.mountedSensor.toUpperCase()}
          defaultOpen
        >
          {state.mountedSensor === 'ir' && (
            <div>
              <div className="flex justify-between text-[10.5px] mb-1">
                <span className="font-medium text-[#14171d]">IR Pot Threshold</span>
                <span className="font-mono-tech text-[#14171d]">{Math.round(state.irThreshold * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.95}
                step={0.05}
                value={state.irThreshold}
                onChange={(e) => setState((p) => ({ ...p, irThreshold: Number(e.target.value) }))}
                className="cp-slider"
              />
            </div>
          )}

          {state.mountedSensor === 'ldr' && (
            <div>
              <div className="flex justify-between text-[10.5px] mb-1">
                <span className="font-medium text-[#14171d]">Ambient Illuminance</span>
                <span className="font-mono-tech font-semibold text-[#926800]">{state.ambientLux} lx</span>
              </div>
              <input
                type="range"
                min={10}
                max={1000}
                step={10}
                value={state.ambientLux}
                onChange={(e) => {
                  const lux = Number(e.target.value);
                  setState((p) => ({
                    ...p,
                    ambientLux: lux,
                    testedLowLux: p.testedLowLux || lux < 100,
                    testedHighLux: p.testedHighLux || lux > 800,
                  }));
                }}
                className="cp-slider"
              />
            </div>
          )}

          {state.mountedSensor === 'dht22' && (
            <div>
              <div className="flex justify-between text-[10.5px] mb-1">
                <span className="font-medium text-[#14171d]">Chamber Temp</span>
                <span className="font-mono-tech font-semibold text-[#926800]">{state.chamberTempC.toFixed(1)} °C</span>
              </div>
              <input
                type="range"
                min={10}
                max={55}
                step={0.5}
                value={state.chamberTempC}
                onChange={(e) => setState((p) => ({ ...p, chamberTempC: Number(e.target.value) }))}
                className="cp-slider"
              />
            </div>
          )}
        </InspectorSection>
      )}

      <InspectorSection
        title="Harness & Mounting"
        badge={state.mountedSensor ? 'MOUNTED' : 'EMPTY'}
        defaultOpen={false}
      >
        <div className="flex gap-1.5">
          <button
            onClick={handleQuickWire}
            className="flex-1 py-1.5 rounded-[3px] border border-[#d8dce3] bg-white hover:border-[#0e7c86] text-[#14171d] text-[10.5px] font-medium cursor-pointer"
          >
            Auto-Wire Harness
          </button>
          {state.mountedSensor && (
            <button
              onClick={() => {
                labAudio.click();
                setState((p) => ({ ...p, mountedSensor: null }));
              }}
              className="px-2.5 py-1.5 rounded-[3px] border border-[#e5a3a3] bg-[#fdf2f2] text-[#991b1b] text-[10.5px] font-medium cursor-pointer"
            >
              Unmount
            </button>
          )}
        </div>
      </InspectorSection>
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#334155"
      stations={stations}
      activeStationId={activeStationId}
      onStationChange={onStationChange}
      mode={mode}
      onModeChange={setMode}
      inventory={SENSOR_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleMountSensor}
      pins={state.mountedSensor ? SENSOR_PINS : SENSOR_PINS.filter((p) => p.componentId === 'mcu')}
      wires={state.wires}
      pendingPinId={pendingPinId}
      onPinClick={handlePinClick}
      onConnectPins={connectPins}
      onCancelPendingPin={() => setPendingPinId(null)}
      onRemoveWire={(id) => setState((p) => ({ ...p, wires: p.wires.filter((w) => w.id !== id) }))}
      onUndoWire={() => setState((p) => ({ ...p, wires: p.wires.slice(0, -1) }))}
      onClearWires={() => setState((p) => ({ ...p, wires: [] }))}
      guidedStepInfo={{
        index: stepIdx,
        total: GUIDED_SENSOR_STEPS.length,
        title: currentStep.title,
        instruction: currentStep.instruction,
        why: currentStep.why,
        hint: currentStep.hint,
        targetPins: currentStep.targetPins,
        completed: stepCheck.ok,
        onPrev: () => setStepIdx((i) => Math.max(0, i - 1)),
        onNext: () => setStepIdx((i) => Math.min(GUIDED_SENSOR_STEPS.length - 1, i + 1)),
      }}
      telemetry={out.telemetry}
      alerts={out.alerts}
      missionPassed={missionPassed}
      missionStatusText={missionPassed ? 'VERIFIED' : `${state.targetDistCm} cm`}
      onReset={() => {
        labAudio.click();
        setState(INITIAL_SENSOR_STATE);
        setStepIdx(0);
        setPendingPinId(null);
      }}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="Echo Scope"
      bottomPanelHeight={106}
      bottomPanelDefaultOpen={true}
      viewport={
        <SharedViewport
          cameraPos={[1.2, 4.1, 6.2]}
          cameraTarget={[0.6, 0.55, 0]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={9}
        />
      }
    />
  );
}
