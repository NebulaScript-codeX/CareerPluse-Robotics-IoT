import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Crosshair, Play, Hand } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createContactShadow,
  createLabFloorGridTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type { LabAlert } from '../../core/types';
import type { InventoryItem, TerminalPin, WorkshopMode } from '../../workshop/types';
import { useTerminalWiring } from '../../workshop/useTerminalWiring';
import {
  ARM_BASE_H,
  ARM_L1,
  ARM_L2,
  ARM_L3,
  computeArmFK,
  getArmTelemetry,
  INITIAL_ARM_STATE,
  MARKER_A,
  MARKER_B,
  solveArmIK,
  SOURCE_POS,
  TRAY_POS,
  validateArmMission,
  type ArmState,
} from './simulation';

const ARM_INVENTORY: InventoryItem[] = [
  {
    id: 'arm-block',
    name: 'Aluminum Workpiece',
    sku: 'WP-ALU',
    category: 'Workcell Parts',
    spec: '0.32 m cube · 1.2 kg',
    whyNeeded: 'Pick-and-place payload transferred from Source Pad to Destination Tray.',
    acceptsSockets: ['source-pad'],
    accentColor: '#c5960a',
  },
  {
    id: 'arm-marker-a',
    name: 'Marker A (Yellow)',
    sku: 'TGT-A',
    category: 'Targets',
    spec: '(1.25, 1.15, 1.05) m',
    whyNeeded: 'Forward-kinematics positioning target for Mission 1.',
    acceptsSockets: ['work-space'],
    accentColor: '#c5960a',
  },
  {
    id: 'arm-marker-b',
    name: 'Marker B (Blue)',
    sku: 'TGT-B',
    category: 'Targets',
    spec: '(-1.1, 0.9, 0.8) m',
    whyNeeded: 'Inverse-kinematics precision target for Mission 2.',
    acceptsSockets: ['work-space'],
    accentColor: '#0e7c86',
  },
  {
    id: 'arm-tray',
    name: 'Destination Tray',
    sku: 'TRAY-OUT',
    category: 'Workcell Parts',
    spec: '(-1.45, 0.22, 0.95) m',
    whyNeeded: 'Green drop zone validated when the workpiece is released inside.',
    acceptsSockets: ['table-left'],
    accentColor: '#1b7f4b',
  },
  {
    id: 'arm-gripper',
    name: 'Parallel Gripper',
    sku: 'EFF-PAR',
    category: 'Actuators',
    spec: 'Stroke 0.19–0.36 m',
    whyNeeded: 'Clamps the aluminum block when TCP approaches within 0.55 m.',
    acceptsSockets: ['wrist-flange'],
    accentColor: '#c9ced8',
  },
];

const ARM_PINS: TerminalPin[] = [
  { id: 'CTRL_5V', componentId: 'Arm Controller', label: 'CTRL 5V', kind: 'vcc_5v', voltage: 5, position: [0, 0, 0], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'CTRL_GND', componentId: 'Arm Controller', label: 'CTRL GND', kind: 'gnd', voltage: 0, position: [0, 0, 0], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'J1_PWM', componentId: 'Arm Controller', label: 'J1 PWM', kind: 'pwm', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'BASE_DRV', componentId: 'Base Yaw', label: 'BASE DRV', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'J2_PWM', componentId: 'Arm Controller', label: 'J2 PWM', kind: 'pwm', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'SH_DRV', componentId: 'Shoulder', label: 'SH DRV', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'J3_PWM', componentId: 'Arm Controller', label: 'J3 PWM', kind: 'pwm', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'EL_DRV', componentId: 'Elbow', label: 'EL DRV', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'EFF_DO', componentId: 'Arm Controller', label: 'EFF DO', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'GRIP_IN', componentId: 'Gripper', label: 'GRIP IN', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x22c55e, cssColor: '#22c55e' },
];

const ARM_DEFAULT_PAIRS: [string, string][] = [
  ['J1_PWM', 'BASE_DRV'],
  ['J2_PWM', 'SH_DRV'],
  ['J3_PWM', 'EL_DRV'],
  ['EFF_DO', 'GRIP_IN'],
];

export function RoboticArmLabView() {
  const lab = getLabById('robotic-arm');
  const activeMission = useLabStore((s) => s.activeMissions['robotic-arm'] ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('arm-marker-a');
  const [state, setState] = useState<ArmState>(INITIAL_ARM_STATE);
  const [history, setHistory] = useState<ArmState[]>([]);
  const [blockPlaced, setBlockPlaced] = useState(true);

  const stateRef = useRef(state);
  stateRef.current = state;
  const blockPlacedRef = useRef(blockPlaced);
  blockPlacedRef.current = blockPlaced;

  const wiring = useTerminalWiring(ARM_PINS, ARM_DEFAULT_PAIRS, true);
  const gripperWired = wiring.isLinked('EFF_DO', 'GRIP_IN');

  const { fk, targetError, telemetry, alerts: baseAlerts } = useMemo(
    () => getArmTelemetry(state, activeMission),
    [state, activeMission]
  );
  const alerts = useMemo<LabAlert[]>(() => {
    const out = [...baseAlerts];
    if (wiring.faultWires.length > 0) {
      out.unshift({
        id: 'arm-wire-fault',
        severity: 'error',
        title: wiring.faultWires[0].faultTitle ?? 'Wiring Fault',
        detail: wiring.faultWires[0].faultReason ?? 'Remove faulted controller wire.',
      });
    }
    if (!gripperWired) {
      out.unshift({
        id: 'arm-grip-open',
        severity: 'warning',
        title: 'Gripper Actuator Offline',
        detail: 'Connect EFF DO → GRIP IN in the Wiring tab to clamp or run Pick & Place.',
      });
    }
    return out;
  }, [baseAlerts, wiring.faultWires, gripperWired]);
  const validation = useMemo(
    () => validateArmMission(activeMission, state, targetError),
    [activeMission, state, targetError]
  );

  useEffect(() => {
    if (validation.passed) markComplete(lab.missions[activeMission].id);
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  const pushState = useCallback((updater: (prev: ArmState) => ArmState) => {
    setState((prev) => {
      setHistory((h) => [...h.slice(-12), prev]);
      return updater(prev);
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      labAudio.click();
      setState(prev[prev.length - 1]);
      return prev.slice(0, -1);
    });
  }, []);

  const applyIk = useCallback(
    (tx: number, ty: number, tz: number) => {
      const sol = solveArmIK(tx, ty, tz);
      labAudio.snap();
      pushState((prev) => ({
        ...prev,
        mode: 'ik',
        targetX: tx,
        targetY: ty,
        targetZ: tz,
        baseDeg: Math.round(sol.baseDeg),
        shoulderDeg: Math.round(sol.shoulderDeg),
        elbowDeg: Math.round(sol.elbowDeg),
        wristDeg: Math.round(sol.wristDeg),
        outOfReach: sol.clamped,
      }));
    },
    [pushState]
  );

  const toggleGripper = () => {
    if (state.gripperOpen && (!gripperWired || wiring.faultWires.length > 0)) {
      labAudio.alert();
      return;
    }
    labAudio.snap();
    pushState((prev) => {
      const nextOpen = !prev.gripperOpen;
      const curFk = computeArmFK(prev);
      if (!nextOpen && !prev.blockHeld && blockPlaced) {
        const d = Math.hypot(
          curFk.tcp.x - prev.blockPos.x,
          curFk.tcp.y - prev.blockPos.y,
          curFk.tcp.z - prev.blockPos.z
        );
        if (d < 0.55) {
          return { ...prev, gripperOpen: false, blockHeld: true };
        }
      }
      if (nextOpen && prev.blockHeld) {
        const dropPos = { x: curFk.tcp.x, y: 0.22, z: curFk.tcp.z };
        const inTray = Math.hypot(dropPos.x - TRAY_POS.x, dropPos.z - TRAY_POS.z) < 0.72;
        if (inTray) labAudio.pass();
        return {
          ...prev,
          gripperOpen: true,
          blockHeld: false,
          blockPos: dropPos,
          blocksDelivered: prev.blocksDelivered + (inTray ? 1 : 0),
        };
      }
      return { ...prev, gripperOpen: nextOpen };
    });
  };

  const runPickAndPlace = () => {
    if (state.sequenceRunning) return;
    if (!gripperWired || wiring.faultWires.length > 0) {
      labAudio.alert();
      return;
    }
    setBlockPlaced(true);
    labAudio.toggle(true);
    setState((prev) => ({
      ...prev,
      sequenceRunning: true,
      gripperOpen: true,
      blockHeld: false,
      blockPos: { ...SOURCE_POS },
    }));

    const steps: { delay: number; fn: () => void }[] = [
      { delay: 100, fn: () => applyIk(SOURCE_POS.x, 1.05, SOURCE_POS.z) },
      { delay: 950, fn: () => applyIk(SOURCE_POS.x, 0.28, SOURCE_POS.z) },
      {
        delay: 1800,
        fn: () => setState((p) => ({ ...p, gripperOpen: false, blockHeld: true })),
      },
      { delay: 2300, fn: () => applyIk(SOURCE_POS.x, 1.25, SOURCE_POS.z) },
      { delay: 3300, fn: () => applyIk(TRAY_POS.x, 1.25, TRAY_POS.z) },
      { delay: 4300, fn: () => applyIk(TRAY_POS.x, 0.34, TRAY_POS.z) },
      {
        delay: 5200,
        fn: () => {
          labAudio.pass();
          setState((p) => ({
            ...p,
            gripperOpen: true,
            blockHeld: false,
            blockPos: { ...TRAY_POS },
            blocksDelivered: p.blocksDelivered + 1,
            sequenceRunning: false,
          }));
        },
      },
    ];
    steps.forEach((st) => window.setTimeout(st.fn, st.delay));
  };

  const handleDropItem = useCallback(
    (itemId: string) => {
      labAudio.snap();
      if (itemId === 'arm-block') {
        setBlockPlaced(true);
        setState((p) => ({ ...p, blockHeld: false, blockPos: { ...SOURCE_POS } }));
      } else if (itemId === 'arm-marker-a') {
        applyIk(MARKER_A.x, MARKER_A.y, MARKER_A.z);
      } else if (itemId === 'arm-marker-b') {
        applyIk(MARKER_B.x, MARKER_B.y, MARKER_B.z);
      }
      setSelectedItemId(itemId);
    },
    [applyIk]
  );

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(INITIAL_ARM_STATE);
    setHistory([]);
    setBlockPlaced(true);
    wiring.resetWires();
    setStepIdx(0);
  }, [wiring]);

  const mountedCounts = useMemo<Record<string, number>>(
    () => ({
      'arm-block': blockPlaced ? 1 : 0,
      'arm-marker-a': 1,
      'arm-marker-b': 1,
      'arm-tray': 1,
      'arm-gripper': 1,
    }),
    [blockPlaced]
  );

  const guidedSteps = useMemo(
    () => [
      {
        title: 'Inspect Workcell & Envelope',
        instruction: 'Review the reach ring (2.70 m max) and side-profile R–Y kinematic plot.',
        why: 'Commanding coordinates outside the envelope clamps joints and raises a warning.',
        hint: 'Check Output tab or the profile diagram beneath the sliders.',
        expectedOutcome: 'Table clearance reads SAFE.',
        completed: fk.tcp.y >= 0.14,
      },
      {
        title: 'Jog FK Joint Angles',
        instruction: 'Move Base Yaw, Shoulder, and Elbow sliders to bring TCP near Marker A (Yellow).',
        why: 'Forward Kinematics computes TCP position directly from joint angles.',
        hint: 'Target Marker A sits at (1.25, 1.15, 1.05) m.',
        expectedOutcome: 'Target Error drops below 0.28 m.',
        completed: targetError <= 0.28,
      },
      {
        title: 'Solve Inverse Kinematics',
        instruction: 'Switch to IK Target mode and solve Marker A or Marker B coordinates.',
        why: 'Analytical IK computes joint angles from a desired Cartesian pose.',
        hint: 'Click Marker B (Blue) preset under IK Target mode.',
        expectedOutcome: 'Arm smoothly interpolates to the marker with ≤ 0.14 m error.',
        completed: state.mode === 'ik' && targetError <= 0.28,
      },
      {
        title: 'Execute Pick & Place',
        instruction: 'Click Pick & Place (or manually close gripper near the block) to transfer into the green tray.',
        why: 'Synchronizes Cartesian path planning with parallel gripper actuation.',
        hint: 'Click Pick & Place to run the automated sequence.',
        expectedOutcome: 'Transferred counter increments to 1.',
        completed: state.blocksDelivered >= 1 || validation.passed,
      },
    ],
    [fk.tcp.y, targetError, state.mode, state.blocksDelivered, validation.passed]
  );

  const safeStepIdx = Math.min(stepIdx, guidedSteps.length - 1);
  const curStep = guidedSteps[safeStepIdx];

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;
    const mats = makeStudioMaterials();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ map: createLabFloorGridTexture(renderer), roughness: 0.88, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const table = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.14, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xe6eaf0, roughness: 0.65, metalness: 0.08 })
    );
    table.position.set(0, 0.07, 0.3);
    table.receiveShadow = true;
    scene.add(table);

    const reachRingMat = new THREE.MeshBasicMaterial({ color: 0x9ca3af, side: THREE.DoubleSide });
    const reachRing = new THREE.Mesh(new THREE.RingGeometry(2.58, 2.66, 64), reachRingMat);
    reachRing.rotation.x = -Math.PI / 2;
    reachRing.position.set(0, 0.145, 0);
    scene.add(reachRing);

    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.08, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.5 })
    );
    tray.position.set(TRAY_POS.x, 0.16, TRAY_POS.z);
    scene.add(tray);

    const makeMarker = (pos: { x: number; y: number; z: number }, hex: number, targetId: string) => {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16),
        new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.7, roughness: 0.25 })
      );
      m.position.set(pos.x, pos.y, pos.z);
      m.userData.armTarget = targetId;
      scene.add(m);
      return m;
    };
    const markA = makeMarker(MARKER_A, 0xf2b705, 'marker-a');
    const markB = makeMarker(MARKER_B, 0x2563eb, 'marker-b');

    const block = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), mats.yellow);
    block.castShadow = true;
    block.position.set(SOURCE_POS.x, SOURCE_POS.y, SOURCE_POS.z);
    block.userData.armTarget = 'block';
    scene.add(block);

    const sourceSlot = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.36, 0.34, 0.36)),
      new THREE.LineBasicMaterial({ color: 0x0e7c86, transparent: true, opacity: 0.85 })
    );
    sourceSlot.position.set(SOURCE_POS.x, SOURCE_POS.y, SOURCE_POS.z);
    sourceSlot.visible = false;
    scene.add(sourceSlot);

    const sourceSlotHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    sourceSlotHit.position.set(SOURCE_POS.x, SOURCE_POS.y, SOURCE_POS.z);
    sourceSlotHit.userData.armTarget = 'source-slot';
    sourceSlotHit.visible = false;
    scene.add(sourceSlotHit);

    const pickables: THREE.Object3D[] = [markA, markB, block, sourceSlotHit];

    const baseMount = new THREE.Group();
    baseMount.add(createContactShadow(0.95, 0.2));
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.24, 24), mats.darkAnodized);
    plinth.position.y = 0.26;
    plinth.castShadow = true;
    baseMount.add(plinth);
    scene.add(baseMount);

    const yawPivot = new THREE.Group();
    yawPivot.position.y = ARM_BASE_H;
    baseMount.add(yawPivot);

    const turretDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.45, 22), mats.yellow);
    turretDrum.position.y = -0.14;
    turretDrum.castShadow = true;
    yawPivot.add(turretDrum);

    const shoulderPivot = new THREE.Group();
    yawPivot.add(shoulderPivot);

    const shoulderCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.56, 20), mats.darkAnodized);
    shoulderCap.rotation.z = Math.PI / 2;
    shoulderPivot.add(shoulderCap);

    const link1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, ARM_L1, 0.3), mats.yellow);
    link1.position.y = ARM_L1 / 2;
    link1.castShadow = true;
    shoulderPivot.add(link1);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = ARM_L1;
    shoulderPivot.add(elbowPivot);

    const elbowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.46, 20), mats.darkAnodized);
    elbowCap.rotation.z = Math.PI / 2;
    elbowPivot.add(elbowCap);

    const link2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, ARM_L2, 0.24), mats.chrome);
    link2.position.y = ARM_L2 / 2;
    link2.castShadow = true;
    elbowPivot.add(link2);

    const wristPivot = new THREE.Group();
    wristPivot.position.y = ARM_L2;
    elbowPivot.add(wristPivot);

    const wristHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 16), mats.darkAnodized);
    wristHub.rotation.z = Math.PI / 2;
    wristPivot.add(wristHub);

    const wristStem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, ARM_L3 - 0.12, 16), mats.darkAnodized);
    wristStem.position.y = (ARM_L3 - 0.12) / 2;
    wristPivot.add(wristStem);

    const leftFinger = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.1), mats.chrome);
    leftFinger.position.set(-0.14, ARM_L3, 0);
    wristPivot.add(leftFinger);
    const rightFinger = leftFinger.clone();
    rightFinger.position.x = 0.14;
    wristPivot.add(rightFinger);

    let curBase = INITIAL_ARM_STATE.baseDeg;
    let curSh = INITIAL_ARM_STATE.shoulderDeg;
    let curEl = INITIAL_ARM_STATE.elbowDeg;
    let curWr = INITIAL_ARM_STATE.wristDeg;

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const hits = raycaster.intersectObjects(pickables, false);
        const hit = hits.find((h: THREE.Intersection) => h.object.visible);
        if (!hit) return;
        const target = hit.object.userData.armTarget as string | undefined;
        if (target === 'marker-a') {
          setSelectedItemId('arm-marker-a');
          applyIk(MARKER_A.x, MARKER_A.y, MARKER_A.z);
        } else if (target === 'marker-b') {
          setSelectedItemId('arm-marker-b');
          applyIk(MARKER_B.x, MARKER_B.y, MARKER_B.z);
        } else if (target === 'block') {
          setSelectedItemId('arm-block');
          labAudio.click();
        } else if (target === 'source-slot') {
          labAudio.snap();
          setBlockPlaced(true);
          setState((p) => ({ ...p, blockHeld: false, blockPos: { ...SOURCE_POS } }));
          setSelectedItemId('arm-block');
        }
      },
      update: (dt: number, elapsed: number) => {
        const s = stateRef.current;
        const k = 1 - Math.exp(-(2.5 + s.motionSpeed * 1.1) * dt);
        curBase += (s.baseDeg - curBase) * k;
        curSh += (s.shoulderDeg - curSh) * k;
        curEl += (s.elbowDeg - curEl) * k;
        curWr += (s.wristDeg - curWr) * k;

        yawPivot.rotation.y = THREE.MathUtils.degToRad(curBase);
        shoulderPivot.rotation.x = THREE.MathUtils.degToRad(curSh);
        elbowPivot.rotation.x = THREE.MathUtils.degToRad(curEl);
        wristPivot.rotation.x = THREE.MathUtils.degToRad(curWr);

        const fingerX = s.gripperOpen ? 0.18 : 0.095;
        leftFinger.position.x += (-fingerX - leftFinger.position.x) * (1 - Math.exp(-10 * dt));
        rightFinger.position.x += (fingerX - rightFinger.position.x) * (1 - Math.exp(-10 * dt));

        markA.rotation.y = elapsed * 1.4;
        markB.rotation.y = -elapsed * 1.4;

        const smoothFk = computeArmFK({
          baseDeg: curBase,
          shoulderDeg: curSh,
          elbowDeg: curEl,
          wristDeg: curWr,
          gripperOpen: s.gripperOpen,
        });
        reachRingMat.color.setHex(
          smoothFk.tcp.y < 0.2 ? 0xdc2626 : s.outOfReach ? 0xd97706 : 0x9ca3af
        );

        const isPlaced = blockPlacedRef.current;
        block.visible = isPlaced;
        sourceSlot.visible = !isPlaced;
        sourceSlotHit.visible = !isPlaced;
        if (s.blockHeld) {
          block.position.set(smoothFk.tcp.x, Math.max(0.22, smoothFk.tcp.y), smoothFk.tcp.z);
        } else {
          block.position.set(s.blockPos.x, s.blockPos.y, s.blockPos.z);
        }
      },
    };
  }, [applyIk]);

  const inspector = (
    <div className="space-y-2">
      <InspectorSection
        title="Gripper & Sequence"
        badge={state.sequenceRunning ? 'RUN' : state.gripperOpen ? 'OPEN' : 'GRIP'}
        defaultOpen
      >
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={toggleGripper}
            className={`py-1.5 px-2 rounded-[4px] text-[11px] font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              state.gripperOpen
                ? 'bg-[#f4f6f8] border-[#c8ced8] text-[#14171d] hover:border-[#334155]'
                : 'bg-[#edf6f7] border-[#0e7c86] text-[#0e7c86]'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
            <span>{state.gripperOpen ? 'Close Gripper' : 'Open Gripper'}</span>
          </button>
          <button
            disabled={state.sequenceRunning}
            onClick={runPickAndPlace}
            className="py-1.5 px-2 rounded-[4px] bg-[#14171d] hover:bg-[#232833] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{state.sequenceRunning ? 'Running...' : 'Pick & Place'}</span>
          </button>
        </div>

        <button
          onClick={() => {
            labAudio.snap();
            setBlockPlaced((prev) => {
              const next = !prev;
              if (next) {
                setState((p) => ({ ...p, blockHeld: false, blockPos: { ...SOURCE_POS } }));
              } else {
                setState((p) => ({ ...p, blockHeld: false }));
              }
              return next;
            });
          }}
          className={`w-full py-1.5 px-2.5 rounded-[4px] border text-[11px] font-medium cursor-pointer transition-colors ${
            blockPlaced
              ? 'bg-white border-[#d8dce3] text-[#4e5563] hover:text-[#14171d] hover:border-[#b8c0cc]'
              : 'bg-[#edf6f7] border-[#0e7c86] text-[#0e7c86]'
          }`}
        >
          {blockPlaced ? 'Remove Workpiece from Pad' : 'Place Workpiece on Source Pad'}
        </button>
      </InspectorSection>

      <InspectorSection
        title={state.mode === 'fk' ? 'FK Joint Controls' : 'IK Target Controls'}
        badge={state.mode.toUpperCase()}
        defaultOpen
      >
        <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#eaedf1] border border-[#d8dce3] rounded-[4px]">
          {(['fk', 'ik'] as const).map((m) => (
            <button
              key={m}
              onClick={() => pushState((p) => ({ ...p, mode: m }))}
              className={`py-1 rounded-[3px] text-[10.5px] font-semibold uppercase tracking-[0.04em] cursor-pointer transition-colors ${
                state.mode === m
                  ? 'bg-white text-[#14171d] shadow-[0_1px_2px_rgba(16,20,28,0.08)]'
                  : 'text-[#5c6472] hover:text-[#14171d]'
              }`}
            >
              {m === 'fk' ? 'FK Joints' : 'IK Target'}
            </button>
          ))}
        </div>

        {state.mode === 'fk' ? (
          <div className="space-y-2">
            {(
              [
                ['baseDeg', 'Base Yaw', -160, 160],
                ['shoulderDeg', 'Shoulder Pitch', -65, 85],
                ['elbowDeg', 'Elbow Pitch', -135, 135],
                ['wristDeg', 'Wrist Pitch', -120, 120],
              ] as ['baseDeg' | 'shoulderDeg' | 'elbowDeg' | 'wristDeg', string, number, number][]
            ).map(([k, label, min, max]) => (
              <div key={k}>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-medium text-[#14171d]">{label}</span>
                  <span className="font-mono-tech tabular-nums text-[#334155]">{state[k]}°</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  value={state[k]}
                  onChange={(e) =>
                    setState((p) => ({ ...p, [k]: Number(e.target.value), outOfReach: false }))
                  }
                  className="cp-slider"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {(['targetX', 'targetY', 'targetZ'] as const).map((k) => (
                <label key={k} className="text-[10.5px] font-medium text-[#737b8b]">
                  {k.replace('target', '')} (m)
                  <input
                    type="number"
                    step={0.1}
                    value={state[k]}
                    onChange={(e) => setState((p) => ({ ...p, [k]: Number(e.target.value) }))}
                    className="mt-1 w-full px-1.5 py-1 bg-[#f7f8fa] border border-[#d8dce3] rounded-[3px] font-mono-tech tabular-nums text-[11px] text-[#14171d] focus:outline-none focus:border-[#0e7c86]"
                  />
                </label>
              ))}
            </div>
            <button
              onClick={() => applyIk(state.targetX, state.targetY, state.targetZ)}
              className="w-full py-1.5 rounded-[4px] bg-[#14171d] hover:bg-[#232833] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#0e7c86]" />
              <span>Solve &amp; Move via IK</span>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => applyIk(MARKER_A.x, MARKER_A.y, MARKER_A.z)}
                className="py-1.5 text-[10px] font-mono-tech font-medium bg-[#fafbfc] text-[#8f6c05] border border-[#d8dce3] rounded-[3px] hover:border-[#c5960a] cursor-pointer"
              >
                Marker A (Amber)
              </button>
              <button
                onClick={() => applyIk(MARKER_B.x, MARKER_B.y, MARKER_B.z)}
                className="py-1.5 text-[10px] font-mono-tech font-medium bg-[#fafbfc] text-[#0e7c86] border border-[#d8dce3] rounded-[3px] hover:border-[#0e7c86] cursor-pointer"
              >
                Marker B (Teal)
              </button>
            </div>
          </div>
        )}
      </InspectorSection>

      <InspectorSection
        title="Workcell Settings"
        badge={`Speed ${state.motionSpeed}/10`}
        defaultOpen={false}
      >
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="font-medium text-[#14171d]">Motion Speed</span>
            <span className="font-mono-tech tabular-nums text-[#4e5563]">{state.motionSpeed}/10</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={state.motionSpeed}
            onChange={(e) => setState((p) => ({ ...p, motionSpeed: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>
        <p className="text-[10px] text-[#737b8b] leading-snug">
          Click Marker A or Marker B in 3D to solve IK directly, or click the dashed pad slot to restore the workpiece.
        </p>
      </InspectorSection>
    </div>
  );

  const rPt = (v: { x: number; y: number; z: number }) => ({ r: Math.hypot(v.x, v.z), y: v.y });
  const sx = (r: number) => 36 + r * 46;
  const sy = (y: number) => 126 - y * 36;
  const eR = rPt(fk.elbow);
  const wR = rPt(fk.wrist);
  const tR = rPt(fk.tcp);

  const bottomPanel = (
    <div className="h-full grid grid-cols-1 md:grid-cols-12 gap-2.5 p-2 bg-[#f7f8fa]">
      <div className="md:col-span-5 min-h-0 bg-white border border-[#d8dce3] rounded-[4px] px-2.5 py-1.5 flex flex-col">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#737b8b]">
            Kinematic Profile (R–Y Plane)
          </span>
          <span className="font-mono-tech text-[9.5px] text-[#4e5563]">Max 2.70 m</span>
        </div>
        <svg viewBox="0 0 210 140" className="w-full flex-1 min-h-0 block bg-[#fafbfc] border border-[#e3e6ec] rounded-[3px]">
          <line x1="12" y1={sy(0.14)} x2="198" y2={sy(0.14)} stroke="#cbd5e1" strokeWidth="1" />
          <line x1={sx(0)} y1="10" x2={sx(0)} y2={sy(0.14)} stroke="#e3e6ec" strokeWidth="1" strokeDasharray="3 3" />
          <polyline
            fill="none"
            stroke="#334155"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={`${sx(0)},${sy(0.14)} ${sx(0)},${sy(ARM_BASE_H)} ${sx(eR.r)},${sy(eR.y)} ${sx(wR.r)},${sy(wR.y)} ${sx(tR.r)},${sy(tR.y)}`}
          />
          <circle cx={sx(0)} cy={sy(ARM_BASE_H)} r="4" fill="#c5960a" stroke="#14171d" strokeWidth="1" />
          <circle cx={sx(eR.r)} cy={sy(eR.y)} r="4" fill="#c5960a" stroke="#14171d" strokeWidth="1" />
          <circle cx={sx(wR.r)} cy={sy(wR.y)} r="3.5" fill="#cbd5e1" stroke="#14171d" strokeWidth="1" />
          <circle cx={sx(tR.r)} cy={sy(tR.y)} r="4" fill="#0e7c86" stroke="#14171d" strokeWidth="1" />
        </svg>
      </div>
      <div className="md:col-span-7 min-h-0 bg-white border border-[#d8dce3] rounded-[4px] overflow-hidden flex flex-col">
        <div className="px-2.5 py-1 border-b border-[#e3e6ec] bg-[#fafbfc] flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#737b8b]">
            Forward Kinematics Matrix
          </span>
          <span className="font-mono-tech text-[9.5px] text-[#0e7c86]">
            {state.mode.toUpperCase()} · {state.gripperOpen ? 'GRIP OPEN' : 'GRIP CLAMPED'}
          </span>
        </div>
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#e3e6ec] font-mono-tech text-[10px]">
          {[
            { name: 'BASE J1', val: `${state.baseDeg}°`, sub: 'Yaw ±160°' },
            { name: 'SHOULDER J2', val: `${state.shoulderDeg}°`, sub: 'Pitch -65/+85°' },
            { name: 'ELBOW J3', val: `${state.elbowDeg}°`, sub: 'Pitch ±135°' },
            { name: 'WRIST J4', val: `${state.wristDeg}°`, sub: 'Pitch ±120°' },
          ].map((j) => (
            <div key={j.name} className="bg-white px-2 py-1.5 flex flex-col justify-center">
              <div className="text-[9px] text-[#737b8b]">{j.name}</div>
              <div className="text-[13px] font-semibold tabular-nums text-[#14171d]">{j.val}</div>
              <div className="text-[9px] text-[#737b8b]">{j.sub}</div>
            </div>
          ))}
          <div className="bg-[#fafbfc] px-2 py-1 col-span-2 flex items-center justify-between">
            <span className="text-[9.5px] text-[#737b8b]">TCP (X, Y, Z)</span>
            <span className="font-semibold tabular-nums text-[#14171d]">
              {fk.tcp.x.toFixed(2)}, {fk.tcp.y.toFixed(2)}, {fk.tcp.z.toFixed(2)} m
            </span>
          </div>
          <div className="bg-[#fafbfc] px-2 py-1 col-span-2 flex items-center justify-between">
            <span className="text-[9.5px] text-[#737b8b]">TARGET ERR / DELIVERED</span>
            <span className={`font-semibold tabular-nums ${targetError <= 0.28 ? 'text-[#1b7f4b]' : 'text-[#4e5563]'}`}>
              {targetError.toFixed(2)} m · {state.blocksDelivered}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#334155"
      mode={mode}
      onModeChange={setMode}
      inventory={ARM_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleDropItem}
      pins={ARM_PINS}
      wires={wiring.wires}
      pendingPinId={wiring.pendingPinId}
      onPinClick={wiring.handlePinClick}
      onConnectPins={wiring.connectPins}
      onCancelPendingPin={wiring.cancelPendingPin}
      onRemoveWire={wiring.removeWire}
      onUndoWire={wiring.undoWire}
      onClearWires={wiring.clearWires}
      recommendedWirePins={wiring.recommendedWirePins}
      guidedStepInfo={{
        index: safeStepIdx,
        total: guidedSteps.length,
        title: curStep.title,
        instruction: curStep.instruction,
        why: curStep.why,
        hint: curStep.hint,
        expectedOutcome: curStep.expectedOutcome,
        completed: curStep.completed,
        onPrev: () => setStepIdx((i) => Math.max(0, i - 1)),
        onNext: () => setStepIdx((i) => Math.min(guidedSteps.length - 1, i + 1)),
        onUndo: handleUndo,
      }}
      telemetry={telemetry}
      alerts={alerts}
      missionPassed={validation.passed}
      missionStatusText={validation.statusText}
      onReset={handleReset}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="Kinematics & Profile"
      bottomPanelHeight={132}
      bottomPanelDefaultOpen
      viewport={
        <SharedViewport
          cameraPos={[4.6, 3.8, 5.4]}
          cameraTarget={[0, 1.1, 0.3]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={8}
        />
      }
    />
  );
}
