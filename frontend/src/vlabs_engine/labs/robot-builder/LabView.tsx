import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Gamepad2, Trash2, ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createContactShadow,
  createLabFloorGridTexture,
  createHazardStripeTexture,
  createPcbTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type { LabAlert, TelemetryMetric } from '../../core/types';
import { RotateCw } from 'lucide-react';
import type { LabStation, WorkshopMode } from '../../workshop/types';
import { createWireConnection } from '../../workshop/wiring';
import { MotorControllerLabView } from '../motor-controller/LabView';
import {
  computeRobotStats,
  GUIDED_ROBOT_STEPS,
  INITIAL_ROBOT_BUILD,
  ROBOT_INVENTORY,
  ROBOT_PINS,
  ROBOT_SOCKETS,
  type RobotBuildState,
} from './workshopData';

const RB_STATIONS: LabStation[] = [
  { id: 'assembly', label: 'Assembly Rig' },
  { id: 'motor-bench', label: 'L298N Motor Bench' },
];

export function RobotBuilderLabView() {
  const [station, setStation] = useState<'assembly' | 'motor-bench'>('assembly');
  if (station === 'motor-bench') {
    return (
      <MotorControllerLabView
        stations={RB_STATIONS}
        activeStationId={station}
        onStationChange={(id) => setStation(id as 'assembly' | 'motor-bench')}
      />
    );
  }
  return <RobotAssemblyStation onStationChange={(id) => setStation(id as 'assembly' | 'motor-bench')} />;
}

function RobotAssemblyStation({ onStationChange }: { onStationChange: (id: string) => void }) {
  const lab = getLabById('robot-builder');
  const activeMission = useLabStore((s) => s.activeMissions['robot-builder'] ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);
  const markStep = useLabStore((s) => s.markStepComplete);
  const updateBlueprint = useLabStore((s) => s.updateRobotBlueprint);
  const setActiveLab = useLabStore((s) => s.setActiveLab);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [state, setState] = useState<RobotBuildState>(INITIAL_ROBOT_BUILD);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<LabAlert | null>(null);
  const [rigYawDeg, setRigYawDeg] = useState(0);
  const rigYawRef = useRef(0);
  rigYawRef.current = rigYawDeg;

  const stateRef = useRef(state);
  stateRef.current = state;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const stepIdxRef = useRef(stepIdx);
  stepIdxRef.current = stepIdx;

  const stats = useMemo(() => computeRobotStats(state), [state]);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  // Sync assembled robot blueprint to global store for Lab 04 Obstacle Avoidance!
  useEffect(() => {
    updateBlueprint({
      chassisType: state.mounted.chassis === 'chassis_4wd' ? '4wd' : '2wd',
      motorsCount: stats.motorCount,
      hasWheels: stats.wheelCount >= 2,
      hasBattery: stats.hasBattery,
      hasController: stats.hasController,
      hasUltrasonic: stats.hasUltrasonic,
      hasIrSensor: stats.hasIrSensor,
      powerWired: stats.powerWired,
      sensorWired: stats.sensorWired,
      totalMassKg: stats.massKg,
      maxSpeedMs: stats.motorCount >= 4 ? 3.8 : 2.8,
      verified: stats.canDrive && stats.hasUltrasonic && stats.sensorWired,
    });
  }, [state.mounted, stats, updateBlueprint]);

  // Evaluate Guided Step progression
  const currentStep = GUIDED_ROBOT_STEPS[stepIdx] ?? GUIDED_ROBOT_STEPS[0];
  const stepCheck = useMemo(() => currentStep.check(state), [currentStep, state]);

  useEffect(() => {
    if (stepCheck.ok) {
      markStep(`rb-${currentStep.id}`);
    }
  }, [stepCheck.ok, currentStep.id, markStep]);

  // Evaluate overall Missions
  const missionPassed = useMemo(() => {
    if (activeMission === 0) {
      return stats.canDrive && stats.hasUltrasonic && stats.sensorWired && state.testedDrive;
    }
    if (activeMission === 1) {
      return (
        state.mounted.chassis === 'chassis_4wd' &&
        stats.motorCount === 4 &&
        stats.wheelCount === 4 &&
        stats.hasUltrasonic &&
        stats.hasIrSensor &&
        stats.powerWired &&
        stats.sensorWired
      );
    }
    return false; // rb-m3 validates inside L298N Motor Bench station
  }, [activeMission, state.mounted.chassis, state.testedDrive, stats]);

  useEffect(() => {
    if (missionPassed && activeMission < 2) {
      markComplete(lab.missions[activeMission].id);
    }
  }, [missionPassed, activeMission, lab.missions, markComplete]);

  // Keyboard drive controls
  const keysRef = useRef<Record<string, boolean>>({});
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const blur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  // Smart socket mount validator (checks dependency & compatibility!)
  const tryMountItem = useCallback((itemId: string, preferredSocketId?: string) => {
    const item = ROBOT_INVENTORY.find((i) => i.id === itemId);
    if (!item) return;

    setState((prev) => {
      const preferred = preferredSocketId
        ? ROBOT_SOCKETS.find((sk) => sk.id === preferredSocketId && sk.accepts.includes(itemId))
        : undefined;
      const compatible = ROBOT_SOCKETS.filter((sk) => sk.accepts.includes(itemId));
      const candidates = preferred
        ? [preferred, ...compatible.filter((sk) => sk.id !== preferred.id)]
        : compatible;

      // Check empty matching socket first (allow replacing chassis freely)
      const target =
        candidates.find((sk) => !prev.mounted[sk.id] || itemId.startsWith('chassis_')) ??
        candidates[0];

      if (!target) {
        labAudio.alert();
        setActionAlert({
          id: 'incompat',
          severity: 'error',
          title: 'Incompatible Socket',
          detail: `${item.name} cannot mount here.`,
        });
        return prev;
      }

      if (!target.accepts.includes(itemId)) {
        labAudio.alert();
        setActionAlert({
          id: 'wrong-part',
          severity: 'error',
          title: 'Wrong Component Type',
          detail: `${target.label} does not accept ${item.name}.`,
        });
        return prev;
      }

      // Check mechanical dependencies (e.g., Wheels need Motors; Motors need Chassis!)
      if (target.dependsOn && target.dependsOn.length > 0) {
        const missingDep = target.dependsOn.find((d) => !prev.mounted[d]);
        if (missingDep) {
          const depLabel = ROBOT_SOCKETS.find((s) => s.id === missingDep)?.label ?? missingDep;
          labAudio.alert();
          setActionAlert({
            id: 'dep',
            severity: 'warning',
            title: 'Mount Prerequisite First',
            detail: `Install ${depLabel} before attaching ${item.name}.`,
          });
          return prev;
        }
      }

      labAudio.snap();
      setActionAlert({
        id: 'ok',
        severity: 'success',
        title: 'Component Mounted',
        detail: `${item.name} snapped onto ${target.label}.`,
      });
      return {
        ...prev,
        selectedSocketId: target.id,
        mounted: { ...prev.mounted, [target.id]: itemId },
      };
    });
  }, []);

  const connectPins = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setState((prev) => {
      const { wire, error } = createWireConnection(ROBOT_PINS, fromId, toId);
      if (!wire || error) {
        labAudio.alert();
        return prev;
      }
      if (prev.wires.some((w) => w.id === wire.id)) return prev;
      if (!wire.valid) {
        labAudio.alert();
        setActionAlert({
          id: 'wire-fault',
          severity: 'error',
          title: wire.faultTitle ?? 'Wiring Error',
          detail: wire.faultReason ?? 'Check terminal compatibility.',
        });
      } else {
        labAudio.snap();
        setActionAlert({
          id: 'wire-ok',
          severity: 'success',
          title: 'Wire Connected',
          detail: `${fromId} ↔ ${toId}`,
        });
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

  const handleRemoveWire = useCallback((wireId: string) => {
    labAudio.click();
    setState((prev) => ({
      ...prev,
      wires: prev.wires.filter((w) => w.id !== wireId),
    }));
  }, []);

  const handleDismantle = useCallback((socketId: string) => {
    labAudio.click();
    setState((prev) => {
      const next = { ...prev.mounted };
      delete next[socketId];
      // Cascade remove dependent wheels if removing motor
      if (socketId.startsWith('motor_')) {
        delete next[socketId.replace('motor_', 'wheel_')];
      }
      return { ...prev, mounted: next, driveMode: false };
    });
  }, []);

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(INITIAL_ROBOT_BUILD);
    setStepIdx(0);
    setPendingPinId(null);
    setActionAlert(null);
  }, []);

  const alerts: LabAlert[] = useMemo(() => {
    const list: LabAlert[] = [];
    for (const w of stats.shortWires) {
      list.push({
        id: w.id,
        severity: 'error',
        title: w.faultTitle ?? 'Wiring Fault',
        detail: w.faultReason ?? 'Remove invalid wire.',
      });
    }
    if (actionAlert) list.push(actionAlert);
    return list;
  }, [stats.shortWires, actionAlert]);

  const telemetry: TelemetryMetric[] = [
    { label: 'Mass', value: stats.massKg.toFixed(2), unit: 'kg', state: stats.massKg > 3.5 ? 'warning' : 'neutral' },
    { label: 'Motors', value: `${stats.motorCount}/4`, state: stats.motorCount >= 2 ? 'nominal' : 'warning' },
    { label: 'Torque Margin', value: stats.torqueRatio.toFixed(2), unit: '×', state: stats.torqueRatio >= 1.4 ? 'nominal' : 'warning' },
    { label: 'Wiring', value: stats.shortWires.length > 0 ? 'SHORT' : stats.powerWired && stats.sensorWired ? 'OK' : 'INCOMP', state: stats.shortWires.length > 0 ? 'fault' : stats.powerWired && stats.sensorWired ? 'nominal' : 'warning' },
    { label: 'Sonar Range', value: stats.hasUltrasonic ? state.ultrasonicCm.toFixed(0) : '—', unit: stats.hasUltrasonic ? 'cm' : '', state: 'neutral' },
  ];

  const selectedItem = state.selectedSocketId
    ? ROBOT_INVENTORY.find((i) => i.id === state.mounted[state.selectedSocketId!])
    : null;
  const mountedCounts = useMemo(() => {
    const map: Record<string, number> = {};
    Object.values(state.mounted).forEach((id) => {
      if (id) map[id] = (map[id] ?? 0) + 1;
    });
    return map;
  }, [state.mounted]);

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;
    const mats = makeStudioMaterials();

    // Light Studio Assembly Floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({
        map: createLabFloorGridTexture(renderer),
        roughness: 0.85,
        metalness: 0.04,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Calibration target barrier for live drive test
    const barrier = new THREE.Group();
    barrier.position.set(0, 0, -4.8);
    const barBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.9, 0.35),
      new THREE.MeshStandardMaterial({ map: createHazardStripeTexture(), roughness: 0.45 })
    );
    barBody.position.y = 0.45;
    barBody.castShadow = true;
    barrier.add(barBody);
    scene.add(barrier);

    const robot = new THREE.Group();
    robot.add(createContactShadow(1.75, 0.24));
    scene.add(robot);

    // Assembly Jig Base Frame (always visible even before chassis!)
    const jigRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.66, 48),
      new THREE.MeshBasicMaterial({ color: 0xd99e00, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    jigRing.rotation.x = -Math.PI / 2;
    jigRing.position.y = 0.01;
    robot.add(jigRing);

    // Socket hit proxies + glowing wireframe guides
    const socketMeshes = new Map<string, THREE.Mesh>();
    const socketTargets: THREE.Mesh[] = [];
    for (const sk of ROBOT_SOCKETS) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(...sk.size),
        new THREE.MeshBasicMaterial({
          color: 0xf2b705,
          wireframe: true,
          transparent: true,
          opacity: 0.35,
        })
      );
      m.position.set(...sk.position);
      m.userData.socketId = sk.id;
      robot.add(m);
      socketMeshes.set(sk.id, m);
      socketTargets.push(m);
    }

    // ---- Composite Hardware Sub-Assemblies ----
    const chassis2G = new THREE.Group();
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 2.1), mats.darkAnodized);
    deck2.position.set(0, 0.56, 0);
    deck2.castShadow = true;
    chassis2G.add(deck2);
    const rail2F = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.12), mats.yellow);
    rail2F.position.set(0, 0.56, -1.06);
    chassis2G.add(rail2F);
    for (const sx of [-0.62, 0.62]) {
      for (const sz of [-0.72, 0.72]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.38, 12), mats.chrome);
        post.position.set(sx, 0.8, sz);
        chassis2G.add(post);
      }
    }
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 1.72), mats.chrome);
    upperDeck.position.set(0, 0.99, 0);
    upperDeck.castShadow = true;
    chassis2G.add(upperDeck);
    robot.add(chassis2G);

    const chassis4G = chassis2G.clone();
    chassis4G.scale.set(1.06, 1, 1.14);
    robot.add(chassis4G);

    const makeMotorMesh = (x: number, z: number, side: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0.44, z);
      const gear = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.34), mats.yellow);
      gear.castShadow = true;
      g.add(gear);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.28, 12), mats.chrome);
      axle.rotation.z = Math.PI / 2;
      axle.position.x = side * 0.22;
      g.add(axle);
      robot.add(g);
      return g;
    };
    const mFL = makeMotorMesh(-0.82, -0.72, -1);
    const mFR = makeMotorMesh(0.82, -0.72, 1);
    const mRL = makeMotorMesh(-0.82, 0.72, -1);
    const mRR = makeMotorMesh(0.82, 0.72, 1);

    const wheelSpinners: THREE.Group[] = [];
    const makeWheelMesh = (x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0.44, z);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 24), mats.rubber);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      g.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.27, 16), mats.chrome);
      hub.rotation.z = Math.PI / 2;
      g.add(hub);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.32, 0.06), mats.yellow);
      g.add(bar);
      robot.add(g);
      wheelSpinners.push(g);
      return g;
    };
    const wFL = makeWheelMesh(-1.14, -0.72);
    const wFR = makeWheelMesh(1.14, -0.72);
    const wRL = makeWheelMesh(-1.14, 0.72);
    const wRR = makeWheelMesh(1.14, 0.72);

    const batteryG = new THREE.Group();
    batteryG.position.set(0, 0.74, 0.38);
    const batBody = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.72), mats.yellow);
    batBody.castShadow = true;
    batteryG.add(batBody);
    const batBand = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.24, 0.16), mats.darkAnodized);
    batteryG.add(batBand);
    robot.add(batteryG);

    const mcuG = new THREE.Group();
    mcuG.position.set(0, 1.04, 0);
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, 0.06, 0.76),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('uno', renderer), roughness: 0.42, metalness: 0.15 })
    );
    pcb.castShadow = true;
    mcuG.add(pcb);
    robot.add(mcuG);

    const sonarG = new THREE.Group();
    sonarG.position.set(0, 0.82, -1.2);
    const sBoard = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.06), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 }));
    sonarG.add(sBoard);
    for (const dx of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 18), mats.chrome);
      eye.rotation.x = Math.PI / 2;
      eye.position.set(dx, 0, -0.08);
      sonarG.add(eye);
    }
    robot.add(sonarG);

    const irG = new THREE.Group();
    irG.position.set(0, 0.3, -1.02);
    irG.add(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.2), mats.darkAnodized));
    for (let i = -2; i <= 2; i++) {
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.1 }));
      led.position.set(i * 0.2, -0.04, 0);
      irG.add(led);
    }
    robot.add(irG);

    // Live Ultrasonic Cone
    const sonarRay = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.82, -1.32), new THREE.Vector3(0, 0.82, -3.5)]),
      new THREE.LineBasicMaterial({ color: 0x3b82f6 })
    );
    robot.add(sonarRay);

    // Interactive 3D Pin Terminal Spheres
    const pinMeshes = new Map<string, THREE.Mesh>();
    const pinTargets: THREE.Mesh[] = [];
    for (const pin of ROBOT_PINS) {
      const pm = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 14, 12),
        new THREE.MeshStandardMaterial({ color: pin.color, emissive: pin.color, emissiveIntensity: 0.7 })
      );
      pm.position.set(...pin.position);
      pm.userData.pinId = pin.id;
      robot.add(pm);
      pinMeshes.set(pin.id, pm);
      pinTargets.push(pm);
    }

    // Dynamic 3D Wire Meshes
    const wireGroup = new THREE.Group();
    robot.add(wireGroup);
    let lastWireSig = '';

    let posX = 0;
    let posZ = 0;
    let heading = 0;
    let speed = 0;
    let wheelRot = 0;
    let lastReport = 0;

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        // Check pins first for fast wiring
        const pinHits = raycaster.intersectObjects(pinTargets, false);
        if (pinHits.length > 0 && pinHits[0].object.visible) {
          const pinId = pinHits[0].object.userData.pinId as string;
          if (pinId) {
            handlePinClick(pinId);
            return;
          }
        }
        // Then sockets
        const sockHits = raycaster.intersectObjects(socketTargets, false);
        if (sockHits.length > 0) {
          const socketId = sockHits[0].object.userData.socketId as string;
          setState((prev) => ({ ...prev, selectedSocketId: socketId }));
          labAudio.click();
        }
      },
      update: (dt: number, elapsed: number) => {
        const s = stateRef.current;
        const st = statsRef.current;
        const exp = s.exploded;

        chassis2G.visible = s.mounted.chassis === 'chassis_2wd';
        chassis4G.visible = s.mounted.chassis === 'chassis_4wd';
        mFL.visible = Boolean(s.mounted.motor_fl);
        mFR.visible = Boolean(s.mounted.motor_fr);
        mRL.visible = Boolean(s.mounted.motor_rl);
        mRR.visible = Boolean(s.mounted.motor_rr);
        wFL.visible = Boolean(s.mounted.wheel_fl);
        wFR.visible = Boolean(s.mounted.wheel_fr);
        wRL.visible = Boolean(s.mounted.wheel_rl);
        wRR.visible = Boolean(s.mounted.wheel_rr);
        batteryG.visible = Boolean(s.mounted.battery);
        mcuG.visible = Boolean(s.mounted.controller);
        sonarG.visible = Boolean(s.mounted.ultrasonic);
        irG.visible = Boolean(s.mounted.ir_array);
        sonarRay.visible = Boolean(s.mounted.ultrasonic && st.sensorWired);

        // Exploded assembly view offsets
        batteryG.position.y = 0.74 + exp * 0.4;
        mcuG.position.y = 1.04 + exp * 0.85;
        sonarG.position.z = -1.2 - exp * 0.45;
        wFL.position.x = -1.14 - exp * 0.35;
        wFR.position.x = 1.14 + exp * 0.35;
        wRL.position.x = -1.14 - exp * 0.35;
        wRR.position.x = 1.14 + exp * 0.35;

        // Highlight active Guided socket or selected socket
        const activeTarget =
          modeRef.current === 'guided' ? GUIDED_ROBOT_STEPS[stepIdxRef.current]?.targetSocketId : null;
        for (const sk of ROBOT_SOCKETS) {
          const m = socketMeshes.get(sk.id);
          if (!m) continue;
          const isMounted = Boolean(s.mounted[sk.id]);
          const isTarget = activeTarget === sk.id && !isMounted;
          const isSel = s.selectedSocketId === sk.id;
          m.visible = !isMounted || isSel;
          const mat = m.material as THREE.MeshBasicMaterial;
          mat.color.setHex(isTarget ? 0xf2b705 : isSel ? 0x38bdf8 : 0x64748b);
          mat.opacity = isTarget ? 0.55 + Math.sin(elapsed * 6) * 0.2 : isSel ? 0.45 : isMounted ? 0 : 0.16;
        }

        // Show pins only when their parent component is mounted
        for (const pin of ROBOT_PINS) {
          const pm = pinMeshes.get(pin.id);
          if (!pm) continue;
          const parentSocket = pin.componentId;
          pm.visible = Boolean(s.mounted[parentSocket]);
          const offsetY = parentSocket === 'controller' ? exp * 0.85 : parentSocket === 'battery' ? exp * 0.4 : 0;
          pm.position.set(pin.position[0], pin.position[1] + offsetY, pin.position[2]);
        }

        // Rebuild curved TubeGeometry wires when changed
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
            const a = ROBOT_PINS.find((p) => p.id === w.fromPinId);
            const b = ROBOT_PINS.find((p) => p.id === w.toPinId);
            if (!a || !b) continue;
            const pA = new THREE.Vector3(...a.position);
            const pB = new THREE.Vector3(...b.position);
            const mid = pA.clone().lerp(pB, 0.5);
            mid.y += 0.34;
            const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
            const mesh = new THREE.Mesh(
              new THREE.TubeGeometry(curve, 18, 0.022, 8, false),
              new THREE.MeshStandardMaterial({ color: w.color, emissive: w.valid ? 0x000000 : 0xef4444, emissiveIntensity: w.valid ? 0 : 0.7 })
            );
            wireGroup.add(mesh);
          }
        }

        // Live Drive Test Physics
        if (s.driveMode && st.canDrive) {
          const k = keysRef.current;
          const throttle = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
          const steer = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
          const maxSpd = st.motorCount >= 4 ? 3.5 : 2.5;
          speed += (throttle * maxSpd - speed) * (1 - Math.exp(-6 * dt));
          heading += steer * 1.9 * dt;
          posX = Math.max(-5, Math.min(5, posX - Math.sin(heading) * speed * dt));
          posZ = Math.max(-3.6, Math.min(5, posZ - Math.cos(heading) * speed * dt));
          wheelRot -= (speed / 0.42) * dt;
        } else {
          posX *= 0.92;
          posZ *= 0.92;
          heading *= 0.92;
          speed *= 0.85;
        }

        robot.position.set(posX, 0, posZ);
        robot.rotation.y = s.driveMode ? heading : THREE.MathUtils.degToRad(rigYawRef.current);
        wheelSpinners.forEach((w) => {
          w.rotation.x = wheelRot;
        });

        const distM = Math.max(0.05, Math.min(4.0, Math.hypot(posX, posZ + 4.8) - 1.35));
        const rAttr = sonarRay.geometry.getAttribute('position') as THREE.BufferAttribute;
        rAttr.setXYZ(1, 0, 0.82, -1.32 - distM);
        rAttr.needsUpdate = true;

        if (elapsed - lastReport > 0.25) {
          lastReport = elapsed;
          const cm = Math.round(distM * 100);
          if (Math.abs(s.ultrasonicCm - cm) > 3) {
            setState((prev) => ({ ...prev, ultrasonicCm: cm }));
          }
        }
      },
    };
  }, [handlePinClick]);

  const inspector = (
    <div className="space-y-2">
      {/* Live Drive Test CTA */}
      <div className="space-y-2 pb-2 border-b border-[#e5e8ee]">
        <button
          disabled={!stats.canDrive}
          onClick={() => {
            labAudio.toggle(!state.driveMode);
            setState((p) => ({ ...p, driveMode: !p.driveMode, testedDrive: true }));
          }}
          className={`w-full py-2 px-3 rounded-[3px] text-[11px] font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
            state.driveMode
              ? 'bg-[#c5960a] text-white hover:bg-[#ab8207]'
              : 'bg-[#14171d] text-white hover:bg-[#2b303a]'
          }`}
        >
          <Gamepad2 className="w-4 h-4" />
          <span>
            {state.driveMode
              ? 'Stop Drive Test (WASD)'
              : stats.canDrive
              ? 'Test-Drive Assembled Robot'
              : 'Complete Assembly & Power Wiring'}
          </span>
        </button>

        {stats.canDrive && stats.hasUltrasonic && stats.sensorWired && (
          <button
            onClick={() => setActiveLab('navigation')}
            className="w-full py-1.5 px-2.5 rounded-[3px] border border-[#0e7c86] bg-[#eef7f8] text-[#0c5d65] hover:bg-[#e1f1f3] text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Send Blueprint to Avoidance Arena</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <InspectorSection
        title="Selected Socket"
        badge={state.selectedSocketId ? state.selectedSocketId.toUpperCase() : 'NONE'}
        defaultOpen
      >
        {state.selectedSocketId ? (
          <div className="bg-[#f7f8fa] border border-[#d8dce3] rounded-[4px] p-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#14171d]">
                {ROBOT_SOCKETS.find((s) => s.id === state.selectedSocketId)?.label}
              </span>
              {selectedItem && (
                <button
                  onClick={() => handleDismantle(state.selectedSocketId!)}
                  className="text-[10px] text-[#c23030] hover:underline flex items-center gap-1 cursor-pointer font-medium"
                >
                  <Trash2 className="w-3 h-3" /> Dismantle
                </button>
              )}
            </div>
            {selectedItem ? (
              <div className="text-[10.5px] text-[#4e5563]">
                <div className="text-[#0e7c86] font-mono-tech text-[9.5px] font-semibold">
                  {selectedItem.name} ({selectedItem.sku})
                </div>
                <p className="mt-1 leading-snug">{selectedItem.whyNeeded}</p>
              </div>
            ) : (
              <p className="text-[10px] text-[#5a6270]">Empty socket. Drag a compatible part or click Place.</p>
            )}
          </div>
        ) : (
          <p className="text-[10px] text-[#5a6270]">Click any wireframe socket on the 3D jig.</p>
        )}
      </InspectorSection>

      <InspectorSection
        title="View Controls"
        badge={`${Math.round(state.exploded * 100)}%`}
        defaultOpen={false}
      >
        <div className="flex items-center justify-between text-[10.5px] mb-1">
          <span className="font-medium text-[#14171d] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#4e5563]" />
            Exploded View
          </span>
          <span className="font-mono-tech text-[#5a6270]">{Math.round(state.exploded * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={state.exploded}
          onChange={(e) => setState((p) => ({ ...p, exploded: Number(e.target.value) }))}
          className="cp-slider"
        />
        <div className="flex gap-1.5">
          <button
            onClick={() => {
              labAudio.click();
              setRigYawDeg((d) => (d + 45) % 360);
            }}
            className="flex-1 py-1 px-2 rounded-[3px] border border-[#d8dce3] bg-white text-[#14171d] hover:border-[#9aa3b2] text-[10.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3 h-3 text-[#4e5563]" />
            <span>Rotate Rig ({rigYawDeg}°)</span>
          </button>
          {rigYawDeg !== 0 && (
            <button
              onClick={() => {
                labAudio.click();
                setRigYawDeg(0);
              }}
              className="px-2 py-1 rounded-[3px] border border-[#d8dce3] bg-[#f3f4f6] text-[#5a6270] hover:text-[#14171d] text-[10.5px] font-medium cursor-pointer"
            >
              0°
            </button>
          )}
        </div>
      </InspectorSection>

      <InspectorSection title="Pre-Flight Checklist" defaultOpen={false}>
        <div className="space-y-1">
          {[
            ['Chassis Deck Mounted', stats.hasChassis],
            ['Front Drive Motors (2+)', stats.motorCount >= 2],
            ['Traction Wheels (2+)', stats.wheelCount >= 2],
            ['Battery + Controller', stats.hasBattery && stats.hasController],
            ['Power Rails Wired (BAT→MCU)', stats.powerWired],
            ['Sonar Mounted & Wired', stats.hasUltrasonic && stats.sensorWired],
            ['Zero Short Circuits', stats.shortWires.length === 0],
          ].map(([label, ok]) => (
            <div key={String(label)} className="flex items-center justify-between text-[10.5px] py-0.5">
              <span className={ok ? 'text-[#14171d] font-medium' : 'text-[#737b8b]'}>{label}</span>
              <CheckCircle2 className={`w-3.5 h-3.5 ${ok ? 'text-[#1b7f4b]' : 'text-[#d8dce3]'}`} />
            </div>
          ))}
        </div>
      </InspectorSection>
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#14171d"
      stations={RB_STATIONS}
      activeStationId="assembly"
      onStationChange={onStationChange}
      mode={mode}
      onModeChange={setMode}
      inventory={ROBOT_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={(itemId) => tryMountItem(itemId, state.selectedSocketId ?? undefined)}
      pins={ROBOT_PINS.filter((p) => Boolean(state.mounted[p.componentId]))}
      wires={state.wires}
      pendingPinId={pendingPinId}
      onPinClick={handlePinClick}
      onConnectPins={connectPins}
      onCancelPendingPin={() => setPendingPinId(null)}
      onRemoveWire={handleRemoveWire}
      onUndoWire={() => setState((p) => ({ ...p, wires: p.wires.slice(0, -1) }))}
      onClearWires={() => setState((p) => ({ ...p, wires: [] }))}
      guidedStepInfo={{
        index: stepIdx,
        total: GUIDED_ROBOT_STEPS.length,
        title: currentStep.title,
        instruction: currentStep.instruction,
        why: currentStep.why,
        hint: currentStep.hint,
        targetPins: currentStep.targetPins,
        completed: stepCheck.ok,
        onPrev: () => setStepIdx((i) => Math.max(0, i - 1)),
        onNext: () => setStepIdx((i) => Math.min(GUIDED_ROBOT_STEPS.length - 1, i + 1)),
      }}
      telemetry={telemetry}
      alerts={alerts}
      missionPassed={missionPassed}
      missionStatusText={
        missionPassed ? 'VERIFIED' : `${Math.min(100, Math.round(((stepIdx + (stepCheck.ok ? 1 : 0)) / GUIDED_ROBOT_STEPS.length) * 100))}% Built`
      }
      onReset={handleReset}
      inspector={inspector}
      viewport={
        <SharedViewport
          cameraPos={[3.8, 3.2, 4.6]}
          cameraTarget={[0, 0.72, -0.25]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={9}
        />
      }
    />
  );
}
