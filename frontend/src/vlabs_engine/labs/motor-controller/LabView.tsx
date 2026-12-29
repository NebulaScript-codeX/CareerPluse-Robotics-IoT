import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SparkChart } from '../../components/SparkChart';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createLabFloorGridTexture,
  createPcbTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type { LabAlert } from '../../core/types';
import type { LabStation, WorkshopMode } from '../../workshop/types';
import { createWireConnection } from '../../workshop/wiring';
import {
  evaluateMotorController,
  GUIDED_MC_STEPS,
  INITIAL_MC_STATE,
  MC_INVENTORY,
  MC_PINS,
  type DriveDir,
  type MotorCtrlState,
} from './simulation';

export function MotorControllerLabView({
  stations,
  activeStationId,
  onStationChange,
}: {
  stations?: LabStation[];
  activeStationId?: string;
  onStationChange?: (id: string) => void;
}) {
  const lab = getLabById('robot-builder');
  const activeMission = useLabStore((s) => s.activeMissions['robot-builder'] ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);
  const markStep = useLabStore((s) => s.markStepComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [state, setState] = useState<MotorCtrlState>(INITIAL_MC_STATE);
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [toastAlert, setToastAlert] = useState<LabAlert | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  const evalOut = useMemo(() => evaluateMotorController(state), [state]);
  const evalRef = useRef(evalOut);
  evalRef.current = evalOut;

  // Physics ticker (RPM, current, heatsink thermal model)
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        const out = evaluateMotorController(prev);
        const nextRpm = prev.rpmA + (out.targetRpm - prev.rpmA) * 0.25;
        const nextCurr = prev.currentA + (out.targetCurrent - prev.currentA) * 0.3;
        const targetTemp = 28 + nextCurr * 14 + (out.stalled ? 18 : 0);
        const nextTemp = prev.tempC + (targetTemp - prev.tempC) * 0.08;
        return {
          ...prev,
          rpmA: nextRpm,
          currentA: nextCurr,
          tempC: nextTemp,
          hadStall: prev.hadStall || out.stalled,
          rpmHistory: [...prev.rpmHistory.slice(1), Math.abs(nextRpm)],
          currHistory: [...prev.currHistory.slice(1), nextCurr],
        };
      });
    }, 180);
    return () => window.clearInterval(id);
  }, []);

  const currentStep = GUIDED_MC_STEPS[stepIdx] ?? GUIDED_MC_STEPS[0];
  const stepCheck = useMemo(() => currentStep.check(state), [currentStep, state]);
  useEffect(() => {
    if (stepCheck.ok) markStep(`mc-${currentStep.id}`);
  }, [stepCheck.ok, currentStep.id, markStep]);

  const motorBenchPassed =
    evalOut.powerOk &&
    evalOut.commonGroundOk &&
    evalOut.logicOk &&
    evalOut.motorWired &&
    !evalOut.shortCircuit &&
    state.pwmDuty >= 180 &&
    Math.abs(state.rpmA) > 100;

  const missionPassed = useMemo(() => {
    if (activeMission === 2) return motorBenchPassed;
    return motorBenchPassed && state.testedRev && state.testedBrake;
  }, [activeMission, motorBenchPassed, state.testedRev, state.testedBrake]);

  useEffect(() => {
    if (motorBenchPassed) markComplete('rb-m3');
  }, [motorBenchPassed, markComplete]);

  const handleMount = useCallback((itemId: string) => {
    labAudio.snap();
    setState((p) => {
      if (itemId === 'psu_12v') return { ...p, mounted: { ...p.mounted, psu: true } };
      if (itemId === 'l298n') return { ...p, mounted: { ...p.mounted, l298n: true } };
      if (itemId === 'mcu_uno') return { ...p, mounted: { ...p.mounted, mcu: true } };
      if (itemId === 'motor_a') return { ...p, mounted: { ...p.mounted, motorA: true } };
      if (itemId === 'motor_b') return { ...p, mounted: { ...p.mounted, motorB: true } };
      return p;
    });
  }, []);

  const connectPins = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setState((prev) => {
      const { wire } = createWireConnection(MC_PINS, fromId, toId);
      if (!wire || prev.wires.some((w) => w.id === wire.id)) return prev;
      if (!wire.valid) {
        labAudio.alert();
        setToastAlert({ id: wire.id, severity: 'error', title: wire.faultTitle ?? 'Fault', detail: wire.faultReason ?? '' });
      } else {
        labAudio.snap();
        setToastAlert(null);
      }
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

  const handleQuickWireReference = () => {
    const pairs: [string, string][] = [
      ['PSU_12V', 'L_VCC'],
      ['PSU_GND', 'L_GND'],
      ['MCU_GND', 'L_GND'],
      ['MCU_D9', 'L_ENA'],
      ['MCU_D7', 'L_IN1'],
      ['MCU_D8', 'L_IN2'],
      ['L_OUT1', 'M1_POS'],
      ['L_OUT2', 'M1_NEG'],
    ];
    labAudio.snap();
    setState((prev) => {
      const next = [...prev.wires];
      for (const [a, b] of pairs) {
        const { wire } = createWireConnection(MC_PINS, a, b);
        if (wire && !next.some((w) => w.id === wire.id)) next.push(wire);
      }
      return {
        ...prev,
        mounted: { ...prev.mounted, l298n: true, motorA: true, psu: true, mcu: true },
        wires: next,
      };
    });
  };

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;
    const mats = makeStudioMaterials();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ map: createLabFloorGridTexture(renderer), roughness: 0.85, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // 12V Bench Supply (Left)
    const psuG = new THREE.Group();
    psuG.position.set(-3.4, 0, -0.15);
    const psuBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.8), mats.darkAnodized);
    psuBox.position.y = 0.55;
    psuBox.castShadow = true;
    psuG.add(psuBox);
    const psuTrim = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 1.84), mats.yellow);
    psuTrim.position.y = 1.08;
    psuG.add(psuTrim);
    scene.add(psuG);

    // L298N Dual H-Bridge Module (Center)
    const l298G = new THREE.Group();
    const lPcb = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.14, 1.75),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42, metalness: 0.15 })
    );
    lPcb.position.y = 0.25;
    lPcb.castShadow = true;
    l298G.add(lPcb);
    // Multi-fin aluminum heatsink
    const hsMat = new THREE.MeshStandardMaterial({ color: 0xc9ced8, roughness: 0.2, metalness: 0.9, emissive: 0xef4444, emissiveIntensity: 0 });
    for (let i = -2; i <= 2; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.72), hsMat);
      fin.position.set(i * 0.18, 0.66, -0.1);
      fin.castShadow = true;
      l298G.add(fin);
    }
    scene.add(l298G);

    // MCU Logic Source (Front)
    const mcuG = new THREE.Group();
    mcuG.position.set(-0.2, 0, 2.25);
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.1, 1.25),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('uno', renderer), roughness: 0.42 })
    );
    pcb.position.y = 0.18;
    pcb.castShadow = true;
    mcuG.add(pcb);
    scene.add(mcuG);

    // Motor A with rotating flywheel disc
    const makeMotor = (z: number) => {
      const g = new THREE.Group();
      g.position.set(2.9, 0, z);
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.9), mats.darkAnodized);
      cradle.position.y = 0.1;
      g.add(cradle);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 24), mats.chrome);
      can.rotation.z = Math.PI / 2;
      can.position.y = 0.56;
      can.castShadow = true;
      g.add(can);
      const flywheel = new THREE.Group();
      flywheel.position.set(0.75, 0.56, 0);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 24), mats.darkAnodized);
      disc.rotation.z = Math.PI / 2;
      flywheel.add(disc);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.92, 0.14), mats.yellow);
      flywheel.add(stripe);
      g.add(flywheel);
      scene.add(g);
      return { g, flywheel };
    };
    const mA = makeMotor(-0.18);
    const mB = makeMotor(1.55);

    // Pin markers
    const pinMeshes = new Map<string, THREE.Mesh>();
    const pinTargets: THREE.Mesh[] = [];
    for (const p of MC_PINS) {
      const pm = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 14, 12),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.75 })
      );
      pm.position.set(...p.position);
      pm.userData.pinId = p.id;
      scene.add(pm);
      pinMeshes.set(p.id, pm);
      pinTargets.push(pm);
    }

    // Wire meshes
    const wireGroup = new THREE.Group();
    scene.add(wireGroup);
    let lastWireSig = '';
    let shaftAngle = 0;

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const hits = raycaster.intersectObjects(pinTargets, false);
        if (hits.length > 0 && hits[0].object.visible) {
          handlePinClick(hits[0].object.userData.pinId as string);
        }
      },
      update: (dt: number) => {
        const s = stateRef.current;
        const o = evalRef.current;

        psuG.visible = s.mounted.psu;
        l298G.visible = s.mounted.l298n;
        mcuG.visible = s.mounted.mcu;
        mA.g.visible = s.mounted.motorA;
        mB.g.visible = s.mounted.motorB;

        hsMat.emissiveIntensity = Math.max(0, (s.tempC - 40) / 35);

        for (const p of MC_PINS) {
          const pm = pinMeshes.get(p.id);
          if (pm) pm.visible = s.mounted[p.componentId as keyof MotorCtrlState['mounted']];
        }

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
            const a = MC_PINS.find((p) => p.id === w.fromPinId);
            const b = MC_PINS.find((p) => p.id === w.toPinId);
            if (!a || !b) continue;
            const pA = new THREE.Vector3(...a.position);
            const pB = new THREE.Vector3(...b.position);
            const mid = pA.clone().lerp(pB, 0.5);
            mid.y += 0.55;
            const mesh = new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, mid, pB]), 20, 0.025, 8, false),
              new THREE.MeshStandardMaterial({ color: w.color, emissive: w.valid ? 0x000000 : 0xef4444, emissiveIntensity: w.valid ? 0 : 0.8 })
            );
            wireGroup.add(mesh);
          }
        }

        shaftAngle += (s.rpmA / 60) * Math.PI * 2 * dt;
        mA.flywheel.rotation.x = shaftAngle;
        mB.flywheel.rotation.x = s.mounted.motorB ? shaftAngle : 0;

        if (o.stalled) {
          mA.g.position.y = Math.sin(performance.now() * 0.09) * 0.02;
        } else {
          mA.g.position.y = 0;
        }
      },
    };
  }, [handlePinClick]);

  const mountedCounts = {
    psu_12v: state.mounted.psu ? 1 : 0,
    l298n: state.mounted.l298n ? 1 : 0,
    mcu_uno: state.mounted.mcu ? 1 : 0,
    motor_a: state.mounted.motorA ? 1 : 0,
    motor_b: state.mounted.motorB ? 1 : 0,
  };

  const alerts = toastAlert ? [toastAlert, ...evalOut.alerts] : evalOut.alerts;

  const inspector = (
    <div className="space-y-2">
      <InspectorSection
        title="H-Bridge Drive Control"
        badge={state.direction.toUpperCase()}
        defaultOpen
      >
        <div className="grid grid-cols-4 p-[2px] bg-[#f3f4f6] border border-[#d8dce3] rounded-[4px]">
          {(['fwd', 'rev', 'brake', 'coast'] as DriveDir[]).map((d) => (
            <button
              key={d}
              onClick={() => {
                labAudio.click();
                setState((p) => ({
                  ...p,
                  direction: d,
                  testedRev: p.testedRev || d === 'rev',
                  testedBrake: p.testedBrake || d === 'brake',
                }));
              }}
              className={`py-1 rounded-[2px] text-[10px] font-mono-tech font-semibold uppercase cursor-pointer ${
                state.direction === d
                  ? 'bg-[#14171d] text-white'
                  : 'text-[#4e5563] hover:text-[#14171d]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-[10.5px] mb-1">
            <span className="font-medium text-[#14171d]">PWM Duty (ENA)</span>
            <span className="font-mono-tech font-semibold text-[#0e7c86]">{state.pwmDuty} / 255</span>
          </div>
          <input
            type="range"
            min={0}
            max={255}
            value={state.pwmDuty}
            onChange={(e) => setState((p) => ({ ...p, pwmDuty: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>

        <div>
          <div className="flex justify-between text-[10.5px] mb-1">
            <span className="font-medium text-[#14171d]">Applied Load Torque</span>
            <span className="font-mono-tech font-semibold text-[#14171d]">{state.loadTorqueNm.toFixed(2)} N·m</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.4}
            step={0.05}
            value={state.loadTorqueNm}
            onChange={(e) => setState((p) => ({ ...p, loadTorqueNm: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>
      </InspectorSection>

      <InspectorSection
        title="Bench Modules & Harness"
        badge={`${Object.values(state.mounted).filter(Boolean).length}/5`}
        defaultOpen={false}
      >
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ['psu', '12V PSU'],
              ['l298n', 'L298N'],
              ['mcu', 'MCU'],
              ['motorA', 'Motor A'],
              ['motorB', 'Motor B'],
            ] as [keyof MotorCtrlState['mounted'], string][]
          ).map(([k, lbl]) => {
            const on = state.mounted[k];
            return (
              <button
                key={k}
                onClick={() => {
                  labAudio.click();
                  setState((p) => ({ ...p, mounted: { ...p.mounted, [k]: !p.mounted[k] } }));
                }}
                className={`py-1 px-2 rounded border text-[10.5px] font-medium cursor-pointer flex items-center justify-between ${
                  on
                    ? 'bg-[#ecfdf5] border-[#86efac] text-[#065f46]'
                    : 'bg-[#f7f8fb] border-[#dde2ea] text-[#5d626d]'
                }`}
              >
                <span>{lbl}</span>
                <span className="font-mono-tech text-[9px]">{on ? 'ON' : 'OFF'}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={handleQuickWireReference}
          className="w-full py-1.5 rounded-[3px] border border-[#d8dce3] bg-white hover:border-[#0e7c86] text-[#14171d] text-[10.5px] font-medium cursor-pointer"
        >
          Auto-Harness Reference Wiring
        </button>
      </InspectorSection>
    </div>
  );

  const bottomPanel = (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#d8dce3] bg-white">
      <div className="p-2 flex flex-col justify-center overflow-hidden">
        <SparkChart
          title="Shaft Velocity"
          unit=" RPM"
          min={0}
          max={240}
          height={68}
          series={[{ label: 'RPM', color: '#0e7c86', values: state.rpmHistory }]}
        />
      </div>
      <div className="p-2 flex flex-col justify-center overflow-hidden">
        <SparkChart
          title="Current Draw"
          unit=" A"
          min={0}
          max={3.2}
          height={68}
          threshold={{ value: 2.0, label: 'LIMIT 2A', color: '#c23030' }}
          series={[{ label: 'I_MOT', color: '#334155', values: state.currHistory }]}
        />
      </div>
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
      inventory={MC_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleMount}
      pins={MC_PINS.filter((p) => state.mounted[p.componentId as keyof MotorCtrlState['mounted']])}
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
        total: GUIDED_MC_STEPS.length,
        title: currentStep.title,
        instruction: currentStep.instruction,
        why: currentStep.why,
        hint: currentStep.hint,
        targetPins: currentStep.targetPins,
        completed: stepCheck.ok,
        onPrev: () => setStepIdx((i) => Math.max(0, i - 1)),
        onNext: () => setStepIdx((i) => Math.min(GUIDED_MC_STEPS.length - 1, i + 1)),
      }}
      telemetry={evalOut.telemetry}
      alerts={alerts}
      missionPassed={missionPassed}
      missionStatusText={missionPassed ? 'VERIFIED' : `${Math.abs(state.rpmA).toFixed(0)} RPM`}
      onReset={() => {
        labAudio.click();
        setState(INITIAL_MC_STATE);
        setStepIdx(0);
        setPendingPinId(null);
        setToastAlert(null);
      }}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="Drive Plots"
      bottomPanelHeight={122}
      bottomPanelDefaultOpen={true}
      viewport={
        <SharedViewport
          cameraPos={[0.2, 5.2, 6.8]}
          cameraTarget={[0, 0.4, 0.4]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={9}
        />
      }
    />
  );
}
