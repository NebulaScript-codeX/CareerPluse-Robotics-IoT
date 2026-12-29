import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Square, Terminal, Cable } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createBreadboardTexture,
  createLabFloorGridTexture,
  createPcbTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type {
  InventoryItem,
  TerminalPin,
  WireConnection,
  WorkshopMode,
} from '../../workshop/types';
import { createWireConnection, hasValidWire } from '../../workshop/wiring';
import {
  compileMcuCode,
  getMcuTelemetry,
  INITIAL_MCU_RUNTIME,
  MCU_PRESETS,
  stepMcuCycle,
  validateMcuMission,
  type BoardType,
  type McuRuntime,
} from './simulation';

const MCU_INVENTORY: InventoryItem[] = [
  {
    id: 'board-uno',
    name: 'Arduino UNO R3',
    sku: 'MCU-UNO',
    category: 'Boards',
    spec: '5V Logic · 10-bit ADC · 9600',
    whyNeeded: 'Classic ATmega328P controller ideal for GPIO blink & servo control.',
    acceptsSockets: ['mcu-bay'],
    accentColor: '#22c55e',
  },
  {
    id: 'board-esp32',
    name: 'ESP32 DevKit',
    sku: 'MCU-ESP32',
    category: 'Boards',
    spec: '3.3V Logic · 12-bit ADC · 115200',
    whyNeeded: 'High-speed dual-core MCU required for the ultrasonic alert mission.',
    acceptsSockets: ['mcu-bay'],
    accentColor: '#38bdf8',
  },
  {
    id: 'led-d9',
    name: 'Yellow LED (D9)',
    sku: 'LED-D9',
    category: 'Outputs',
    spec: 'PWM / Digital · Pin D9',
    whyNeeded: 'External status LED paired with onboard D13 for dual blink signaling.',
    acceptsSockets: ['bb-d9'],
    accentColor: '#f2b705',
  },
  {
    id: 'led-d10',
    name: 'Green LED (D10)',
    sku: 'LED-D10',
    category: 'Outputs',
    spec: 'PWM / Digital · Pin D10',
    whyNeeded: 'Indicates safe/active state when the push button or proximity check triggers.',
    acceptsSockets: ['bb-d10'],
    accentColor: '#22c55e',
  },
  {
    id: 'led-d11',
    name: 'Red LED (D11)',
    sku: 'LED-D11',
    category: 'Outputs',
    spec: 'PWM / Digital · Pin D11',
    whyNeeded: 'Flashes alert warning when ultrasonic distance drops below 35 cm.',
    acceptsSockets: ['bb-d11'],
    accentColor: '#ef4444',
  },
  {
    id: 'servo-d6',
    name: 'Micro Servo (D6)',
    sku: 'SG90-D6',
    category: 'Actuators',
    spec: '0–180° · PWM Signal D6',
    whyNeeded: 'Rotates physical horn when commanded via servo.write(angle).',
    acceptsSockets: ['bb-d6'],
    accentColor: '#3b82f6',
  },
  {
    id: 'btn-d2',
    name: 'Push Button (D2)',
    sku: 'BTN-D2',
    category: 'Sensors & Input',
    spec: 'Digital INPUT · Pin D2',
    whyNeeded: 'Provides tactile HIGH/LOW state for digitalRead(2).',
    acceptsSockets: ['bb-d2'],
    accentColor: '#f2b705',
  },
  {
    id: 'sonar-a0',
    name: 'Ultrasonic Module (A0)',
    sku: 'US-A0',
    category: 'Sensors & Input',
    spec: 'Analog Dist · 5–180 cm',
    whyNeeded: 'Feeds analog distance reading into analogRead(A0).',
    acceptsSockets: ['bb-a0'],
    accentColor: '#38bdf8',
  },
];

const MCU_PINS: TerminalPin[] = [
  { id: 'MCU_D9', componentId: 'mcu', label: 'MCU D9', kind: 'digital_out', position: [-0.9, 0.28, -0.82], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D10', componentId: 'mcu', label: 'MCU D10', kind: 'digital_out', position: [-0.65, 0.28, -0.82], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D11', componentId: 'mcu', label: 'MCU D11', kind: 'digital_out', position: [-0.4, 0.28, -0.82], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D6', componentId: 'mcu', label: 'MCU D6', kind: 'pwm', position: [-0.15, 0.28, -0.82], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_D2', componentId: 'mcu', label: 'MCU D2', kind: 'digital_in', position: [0.1, 0.28, -0.82], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'MCU_A0', componentId: 'mcu', label: 'MCU A0', kind: 'analog', position: [0.35, 0.28, -0.82], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'LED9', componentId: 'periph', label: 'LED9 IN', kind: 'digital_in', position: [1.0, 0.32, -0.1], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'LED10', componentId: 'periph', label: 'LED10 IN', kind: 'digital_in', position: [1.55, 0.32, -0.1], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'LED11', componentId: 'periph', label: 'LED11 IN', kind: 'digital_in', position: [2.1, 0.32, -0.1], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'SERVO', componentId: 'periph', label: 'SERVO SIG', kind: 'digital_in', position: [3.1, 0.32, -0.25], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'BTN', componentId: 'periph', label: 'BTN OUT', kind: 'digital_out', position: [1.35, 0.32, 0.55], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'SONAR', componentId: 'periph', label: 'SONAR OUT', kind: 'digital_out', position: [2.6, 0.32, 0.55], color: 0xf2b705, cssColor: '#f2b705' },
];

const DEFAULT_MCU_WIRES: [string, string][] = [
  ['MCU_D9', 'LED9'],
  ['MCU_D10', 'LED10'],
  ['MCU_D11', 'LED11'],
  ['MCU_D6', 'SERVO'],
  ['MCU_D2', 'BTN'],
  ['MCU_A0', 'SONAR'],
];

export function MicrocontrollerLabView() {
  const lab = getLabById('microcontroller');
  const activeMission = useLabStore((s) => s.activeMissions.microcontroller ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('led-d9');
  const [rt, setRt] = useState<McuRuntime>(INITIAL_MCU_RUNTIME);
  const [wires, setWires] = useState<WireConnection[]>([]);
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);
  const [mountedPeriph, setMountedPeriph] = useState<Record<string, boolean>>({
    'led-d9': true,
    'led-d10': true,
    'led-d11': true,
    'servo-d6': true,
    'btn-d2': true,
    'sonar-a0': true,
  });

  const rtRef = useRef(rt);
  rtRef.current = rt;
  const wiresRef = useRef(wires);
  wiresRef.current = wires;
  const mountedPeriphRef = useRef(mountedPeriph);
  mountedPeriphRef.current = mountedPeriph;

  const d9Wired = hasValidWire(wires, 'MCU_D9', 'LED9');
  const d10Wired = hasValidWire(wires, 'MCU_D10', 'LED10');
  const d11Wired = hasValidWire(wires, 'MCU_D11', 'LED11');
  const d6Wired = hasValidWire(wires, 'MCU_D6', 'SERVO');
  const d2Wired = hasValidWire(wires, 'MCU_D2', 'BTN');
  const a0Wired = hasValidWire(wires, 'MCU_A0', 'SONAR');

  const { telemetry, alerts: baseAlerts } = useMemo(() => getMcuTelemetry(rt), [rt]);
  const alerts = useMemo(() => {
    const extra = [] as typeof baseAlerts;
    if (activeMission === 0 && !d9Wired) {
      extra.push({
        id: 'w-d9',
        severity: 'warning',
        title: 'D9 Peripheral Unwired',
        detail: 'Connect MCU D9 → LED9 in the Wiring tab (or click Auto-Wire GPIO).',
      });
    } else if (activeMission === 1 && (!d2Wired || !d10Wired || !d6Wired)) {
      extra.push({
        id: 'w-m2',
        severity: 'warning',
        title: 'Button/Servo Pins Unwired',
        detail: 'Wire D2↔BTN, D10↔LED10, and D6↔SERVO in the Wiring tab.',
      });
    } else if (activeMission === 2 && (!d11Wired || !a0Wired)) {
      extra.push({
        id: 'w-m3',
        severity: 'warning',
        title: 'Proximity Pins Unwired',
        detail: 'Wire D11↔LED11 and A0↔SONAR in the Wiring tab.',
      });
    }
    return [...extra, ...baseAlerts];
  }, [activeMission, d9Wired, d10Wired, d11Wired, d6Wired, d2Wired, a0Wired, baseAlerts]);

  const baseValidation = useMemo(() => validateMcuMission(activeMission, rt), [activeMission, rt]);
  const wiringOk =
    activeMission === 0
      ? d9Wired
      : activeMission === 1
      ? d2Wired && d10Wired && d6Wired
      : d11Wired && a0Wired;
  const validation = useMemo(
    () => ({
      passed: baseValidation.passed && wiringOk,
      statusText: baseValidation.passed && !wiringOk ? 'Wire GPIO Pins' : baseValidation.statusText,
    }),
    [baseValidation, wiringOk]
  );

  useEffect(() => {
    if (validation.passed) markComplete(lab.missions[activeMission].id);
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  useEffect(() => {
    if (!rt.running) return;
    const id = window.setInterval(() => {
      setRt((prev) => (prev.running ? stepMcuCycle(prev) : prev));
    }, 650);
    return () => window.clearInterval(id);
  }, [rt.running]);

  const handleRunToggle = () => {
    if (rt.running) {
      labAudio.toggle(false);
      setRt((prev) => ({ ...prev, running: false }));
      return;
    }
    const check = compileMcuCode(rt.code);
    if (check.errors.length > 0) {
      labAudio.alert();
      setRt((prev) => ({
        ...prev,
        running: false,
        errors: check.errors,
        serialLogs: [
          ...prev.serialLogs.slice(-18),
          `[COMPILE ERR] Line ${check.errors[0].line}: ${check.errors[0].message}`,
        ],
      }));
      return;
    }
    labAudio.toggle(true);
    setRt((prev) => stepMcuCycle({ ...prev, running: true, errors: [] }));
  };

  const handleConnectPins = useCallback((fromId: string, toId: string) => {
    const res = createWireConnection(MCU_PINS, fromId, toId);
    if (!res.wire) return;
    if (res.wire.valid) labAudio.snap();
    else labAudio.alert();
    setWires((prev) => {
      if (prev.some((w) => w.id === res.wire!.id)) return prev;
      return [...prev, res.wire!];
    });
    setPendingPinId(null);
  }, []);

  const handlePinClick = useCallback(
    (pinId: string) => {
      if (!pendingPinId) {
        setPendingPinId(pinId);
        return;
      }
      if (pendingPinId === pinId) {
        setPendingPinId(null);
        return;
      }
      handleConnectPins(pendingPinId, pinId);
    },
    [pendingPinId, handleConnectPins]
  );

  const handleAutoWire = useCallback(() => {
    labAudio.snap();
    const built: WireConnection[] = [];
    for (const [a, b] of DEFAULT_MCU_WIRES) {
      const res = createWireConnection(MCU_PINS, a, b);
      if (res.wire) built.push(res.wire);
    }
    setWires(built);
    setPendingPinId(null);
  }, []);

  const handleDropItem = useCallback((itemId: string) => {
    labAudio.snap();
    if (itemId === 'board-uno') setRt((prev) => ({ ...prev, board: 'uno' }));
    else if (itemId === 'board-esp32') setRt((prev) => ({ ...prev, board: 'esp32' }));
    else setMountedPeriph((prev) => ({ ...prev, [itemId]: true }));
    setSelectedItemId(itemId);
  }, []);

  const handleReset = useCallback(() => {
    labAudio.click();
    setRt(INITIAL_MCU_RUNTIME);
    setWires([]);
    setPendingPinId(null);
    setStepIdx(0);
  }, []);

  const mountedCounts = useMemo<Record<string, number>>(
    () => ({
      'board-uno': rt.board === 'uno' ? 1 : 0,
      'board-esp32': rt.board === 'esp32' ? 1 : 0,
      ...Object.fromEntries(Object.entries(mountedPeriph).map(([k, v]) => [k, v ? 1 : 0])),
    }),
    [rt.board, mountedPeriph]
  );

  const guidedSteps = useMemo(
    () => [
      {
        title: 'Choose MCU Board',
        instruction: 'Select Arduino UNO (5V) or drag ESP32 DevKit (3.3V) onto the bench.',
        why: 'Logic voltage and ADC resolution differ between UNO (10-bit) and ESP32 (12-bit).',
        hint: 'UNO is active by default; click ESP32 for Mission 3.',
        expectedOutcome: 'PCB silkscreen updates on the 3D workbench.',
        completed: true,
      },
      {
        title: 'Wire GPIO Peripherals',
        instruction: 'Open the Wiring tab and link MCU D9 → LED9 (or click Auto-Wire GPIO).',
        why: 'Unconnected pins drive nothing on the external breadboard.',
        hint: 'Drag or click MCU D9 then LED9 in the Wiring tab.',
        expectedOutcome: 'Yellow signal wire links the board header to the LED.',
        completed: d9Wired,
      },
      {
        title: 'Compile & Run Sketch',
        instruction: 'Review the supported Arduino subset sketch and click Compile & Run.',
        why: 'The deterministic interpreter checks pinMode() declarations and braces before executing.',
        hint: 'Load Dual LED Blink preset if you edited the sketch.',
        expectedOutcome: 'Onboard D13 and external D9 alternate HIGH/LOW with Serial logs.',
        completed: rt.running || rt.tickCount > 0,
      },
      {
        title: 'Inspect Serial Output',
        instruction: 'Verify Serial Monitor prints alternating LED logs with zero syntax errors.',
        why: 'Serial telemetry confirms live firmware execution and timing.',
        hint: 'Wait 1–2 cycles so both D13 and D9 toggle HIGH.',
        expectedOutcome: 'Mission status turns VERIFIED with active Serial logs.',
        completed: validation.passed,
      },
    ],
    [d9Wired, rt.running, rt.tickCount, validation.passed]
  );

  const safeStepIdx = Math.min(stepIdx, guidedSteps.length - 1);
  const curStep = guidedSteps[safeStepIdx];

  const sceneRefs = useRef<{
    pcbMesh?: THREE.Mesh;
    pcbVariant?: BoardType;
    led13?: THREE.MeshStandardMaterial;
    led11?: THREE.MeshStandardMaterial;
    led10?: THREE.MeshStandardMaterial;
    led9?: THREE.MeshStandardMaterial;
    servoHorn?: THREE.Group;
    btnCap?: THREE.Mesh;
  }>({});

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

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.1, 5.4),
      new THREE.MeshStandardMaterial({ color: 0xe2e6ee, roughness: 0.78, metalness: 0.06 })
    );
    bench.position.y = 0.05;
    bench.receiveShadow = true;
    scene.add(bench);

    const mcuGroup = new THREE.Group();
    mcuGroup.position.set(-1.9, 0.1, 0.1);
    const pcbMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.1, 2.3),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('uno', renderer), roughness: 0.42, metalness: 0.15 })
    );
    pcbMesh.position.y = 0.05;
    pcbMesh.castShadow = true;
    mcuGroup.add(pcbMesh);

    const usb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.55), mats.chrome);
    usb.position.set(-1.55, 0.18, -0.35);
    mcuGroup.add(usb);

    const ic = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, 0.7), mats.darkAnodized);
    ic.position.set(0.3, 0.13, 0.1);
    mcuGroup.add(ic);

    for (let i = 0; i < 12; i++) {
      const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.14), mats.yellow);
      pTop.position.set(-1.0 + i * 0.22, 0.14, -0.95);
      mcuGroup.add(pTop);
    }

    const makeLedMat = (hex: number) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0,
        roughness: 0.2,
      });

    const led13 = makeLedMat(0xf2b705);
    const onboardLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), led13);
    onboardLed.position.set(1.05, 0.13, -0.45);
    mcuGroup.add(onboardLed);
    scene.add(mcuGroup);

    const bb = new THREE.Group();
    bb.position.set(2.05, 0.1, 0.1);
    const bbBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 2.2), mats.chrome);
    bbBase.position.y = 0.09;
    bbBase.castShadow = true;
    bb.add(bbBase);
    const bbTop = new THREE.Mesh(
      new THREE.PlaneGeometry(3.48, 2.08),
      new THREE.MeshStandardMaterial({ map: createBreadboardTexture(renderer), roughness: 0.55 })
    );
    bbTop.rotation.x = -Math.PI / 2;
    bbTop.position.y = 0.182;
    bb.add(bbTop);

    const makeExtLed = (x: number, hex: number) => {
      const grp = new THREE.Group();
      const mat = makeLedMat(hex);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), mat);
      dome.position.set(x, 0.42, -0.2);
      grp.add(dome);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), mats.chrome);
      stem.position.set(x, 0.26, -0.2);
      grp.add(stem);
      bb.add(grp);
      return { mat, grp };
    };

    const led9Obj = makeExtLed(-1.05, 0xf2b705);
    const led10Obj = makeExtLed(-0.45, 0x22c55e);
    const led11Obj = makeExtLed(0.15, 0xef4444);

    const servoGrp = new THREE.Group();
    const servoBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.5, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 })
    );
    servoBase.position.set(1.1, 0.43, -0.25);
    servoBase.castShadow = true;
    servoGrp.add(servoBase);
    const servoHorn = new THREE.Group();
    servoHorn.position.set(1.1, 0.72, -0.25);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.85), mats.offWhite);
    arm.position.z = -0.3;
    servoHorn.add(arm);
    servoGrp.add(servoHorn);
    bb.add(servoGrp);

    const btnGrp = new THREE.Group();
    const btnBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), mats.darkAnodized);
    btnBase.position.set(-0.7, 0.26, 0.55);
    btnGrp.add(btnBase);
    const btnCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16), mats.yellow);
    btnCap.position.set(-0.7, 0.38, 0.55);
    btnCap.userData.action = 'button';
    btnGrp.add(btnCap);
    bb.add(btnGrp);

    const sonarGrp = new THREE.Group();
    sonarGrp.position.set(0.55, 0.36, 0.55);
    const sonarBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.28, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.4 })
    );
    sonarGrp.add(sonarBody);
    for (const dx of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16), mats.chrome);
      eye.rotation.x = Math.PI / 2;
      eye.position.set(dx, 0, 0.08);
      sonarGrp.add(eye);
    }
    bb.add(sonarGrp);

    scene.add(bb);

    // Interactive 3D pin spheres matching MCU_PINS
    const pinTargets: THREE.Mesh[] = [];
    for (const p of MCU_PINS) {
      const pm = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 12, 10),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.45 })
      );
      pm.position.set(...p.position);
      pm.userData.pinId = p.id;
      scene.add(pm);
      pinTargets.push(pm);
    }

    // Dynamic jumper wires reflecting wired connections
    const wireColors = [0xf2b705, 0x22c55e, 0xef4444, 0x3b82f6, 0x8b5cf6, 0x0ea5e9];
    const wirePairs: [string, string][] = [
      ['MCU_D9', 'LED9'],
      ['MCU_D10', 'LED10'],
      ['MCU_D11', 'LED11'],
      ['MCU_D6', 'SERVO'],
      ['MCU_D2', 'BTN'],
      ['MCU_A0', 'SONAR'],
    ];
    const jumperMeshes = wirePairs.map(([aId, bId], i) => {
      const a = MCU_PINS.find((p) => p.id === aId)!;
      const b = MCU_PINS.find((p) => p.id === bId)!;
      const pA = new THREE.Vector3(...a.position);
      const pB = new THREE.Vector3(...b.position);
      const mid = pA.clone().lerp(pB, 0.5);
      mid.y += 0.55 + (i % 3) * 0.14;
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, mid, pB]), 18, 0.022, 8, false),
        new THREE.MeshStandardMaterial({ color: wireColors[i], roughness: 0.45 })
      );
      scene.add(wire);
      return wire;
    });

    sceneRefs.current = {
      pcbMesh,
      pcbVariant: 'uno',
      led13,
      led11: led11Obj.mat,
      led10: led10Obj.mat,
      led9: led9Obj.mat,
      servoHorn,
      btnCap,
    };

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const pinHits = raycaster.intersectObjects(pinTargets, false);
        if (pinHits.length > 0) {
          const pid = pinHits[0].object.userData.pinId as string;
          if (pid) {
            handlePinClick(pid);
            return;
          }
        }
        if (btnGrp.visible && raycaster.intersectObject(btnGrp, true).length > 0) {
          labAudio.snap();
          setRt((prev) => ({ ...prev, buttonPressed: !prev.buttonPressed }));
        }
      },
      update: (dt: number) => {
        const s = rtRef.current;
        const w = wiresRef.current;
        const mp = mountedPeriphRef.current;
        const r = sceneRefs.current;
        if (r.pcbMesh && r.pcbVariant !== s.board) {
          const mat = r.pcbMesh.material as THREE.MeshStandardMaterial;
          mat.map?.dispose();
          mat.map = createPcbTexture(s.board, renderer);
          mat.needsUpdate = true;
          r.pcbVariant = s.board;
        }

        // Sync 3D peripheral visibility to mountedPeriph state
        led9Obj.grp.visible = Boolean(mp['led-d9']);
        led10Obj.grp.visible = Boolean(mp['led-d10']);
        led11Obj.grp.visible = Boolean(mp['led-d11']);
        servoGrp.visible = Boolean(mp['servo-d6']);
        btnGrp.visible = Boolean(mp['btn-d2']);
        sonarGrp.visible = Boolean(mp['sonar-a0']);

        jumperMeshes[0].visible = hasValidWire(w, 'MCU_D9', 'LED9');
        jumperMeshes[1].visible = hasValidWire(w, 'MCU_D10', 'LED10');
        jumperMeshes[2].visible = hasValidWire(w, 'MCU_D11', 'LED11');
        jumperMeshes[3].visible = hasValidWire(w, 'MCU_D6', 'SERVO');
        jumperMeshes[4].visible = hasValidWire(w, 'MCU_D2', 'BTN');
        jumperMeshes[5].visible = hasValidWire(w, 'MCU_A0', 'SONAR');

        if (r.led13) r.led13.emissiveIntensity = (s.pinDigital[13] ?? 0) * 2.5;
        if (r.led9) r.led9.emissiveIntensity = mp['led-d9'] && hasValidWire(w, 'MCU_D9', 'LED9') ? ((s.pinPwm[9] ?? 0) / 255) * 2.8 : 0;
        if (r.led10) r.led10.emissiveIntensity = mp['led-d10'] && hasValidWire(w, 'MCU_D10', 'LED10') ? ((s.pinPwm[10] ?? 0) / 255) * 2.8 : 0;
        if (r.led11) r.led11.emissiveIntensity = mp['led-d11'] && hasValidWire(w, 'MCU_D11', 'LED11') ? ((s.pinPwm[11] ?? 0) / 255) * 2.8 : 0;
        if (r.btnCap) r.btnCap.position.y = s.buttonPressed ? 0.32 : 0.38;
        if (r.servoHorn) {
          const targetDeg = mp['servo-d6'] && hasValidWire(w, 'MCU_D6', 'SERVO') ? s.servoAngle : 90;
          const targetRad = THREE.MathUtils.degToRad(90 - targetDeg);
          r.servoHorn.rotation.y += (targetRad - r.servoHorn.rotation.y) * (1 - Math.exp(-9 * dt));
        }
      },
    };
  }, [handlePinClick]);

  const inspector = (
    <div>
      <InspectorSection title="Board & Execution" badge={rt.board.toUpperCase()} defaultOpen>
        <div className="grid grid-cols-2 bg-[#f3f4f6] border border-[#d8dce3] p-[2px] rounded-[4px]">
          {(['uno', 'esp32'] as BoardType[]).map((b) => (
            <button
              key={b}
              onClick={() => setRt((prev) => ({ ...prev, board: b }))}
              className={`py-1 rounded-[2px] text-[10.5px] font-semibold uppercase cursor-pointer ${
                rt.board === b
                  ? 'bg-[#14171d] text-white'
                  : 'text-[#4e5563] hover:text-[#14171d]'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        <button
          onClick={handleRunToggle}
          className={`w-full py-2 px-3 rounded-[3px] text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
            rt.running
              ? 'bg-[#c23030] text-white hover:bg-[#a62626]'
              : 'bg-[#c5960a] text-white hover:bg-[#ab8207]'
          }`}
        >
          {rt.running ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{rt.running ? 'Stop Firmware' : 'Compile & Run Sketch'}</span>
        </button>

        <button
          onClick={handleAutoWire}
          className={`w-full py-1.5 px-2.5 rounded-[3px] border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
            wires.length >= 6
              ? 'bg-[#f0f9f4] border-[#9fd4b6] text-[#145334]'
              : 'bg-white border-[#d8dce3] text-[#14171d] hover:border-[#0e7c86]'
          }`}
        >
          <Cable className="w-3.5 h-3.5" />
          <span>{wires.length >= 6 ? 'GPIO Harness Wired (6/6)' : 'Auto-Wire GPIO Peripherals'}</span>
        </button>
      </InspectorSection>

      <InspectorSection title="Firmware Presets" badge={`${Object.keys(MCU_PRESETS).length}`} defaultOpen={false}>
        <div className="flex flex-wrap gap-1">
          {Object.entries(MCU_PRESETS).map(([key, p]) => (
            <button
              key={key}
              onClick={() => {
                labAudio.click();
                setRt((prev) => ({
                  ...prev,
                  running: false,
                  board: p.board ?? prev.board,
                  code: p.code,
                  errors: [],
                }));
              }}
              className="px-2 py-1 rounded-[3px] text-[10px] font-medium border border-[#d8dce3] bg-white text-[#4e5563] hover:border-[#0e7c86] hover:text-[#14171d] cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection title="Inputs & Virtual Sensors" defaultOpen>
        <button
          onClick={() => {
            labAudio.snap();
            setRt((prev) => ({ ...prev, buttonPressed: !prev.buttonPressed }));
          }}
          className={`w-full py-1.5 rounded-[3px] text-[10.5px] font-semibold border cursor-pointer ${
            rt.buttonPressed
              ? 'bg-[#14171d] border-[#14171d] text-white'
              : 'bg-white border-[#d8dce3] text-[#14171d] hover:border-[#0e7c86]'
          }`}
        >
          Virtual Button D2: {rt.buttonPressed ? 'PRESSED (HIGH)' : 'RELEASED (LOW)'}
        </button>

        <div>
          <div className="flex justify-between text-[10.5px] mb-1">
            <span className="font-medium text-[#14171d]">Ultrasonic Distance (A0)</span>
            <span className="font-mono-tech font-semibold text-[#0e7c86]">{rt.distanceCm} cm</span>
          </div>
          <input
            type="range"
            min={5}
            max={180}
            value={rt.distanceCm}
            onChange={(e) => setRt((prev) => ({ ...prev, distanceCm: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>
      </InspectorSection>

      <InspectorSection title="Mounted Peripherals" defaultOpen={false}>
        <div className="grid grid-cols-3 gap-1">
          {[
            ['led-d9', 'LED D9'],
            ['led-d10', 'LED D10'],
            ['led-d11', 'LED D11'],
            ['servo-d6', 'Servo D6'],
            ['btn-d2', 'Btn D2'],
            ['sonar-a0', 'Sonar A0'],
          ].map(([id, lbl]) => {
            const on = Boolean(mountedPeriph[id]);
            return (
              <button
                key={id}
                onClick={() => {
                  labAudio.click();
                  setMountedPeriph((p) => ({ ...p, [id]: !p[id] }));
                }}
                className={`py-1 px-1 rounded-[3px] border text-[9.5px] font-mono-tech font-medium cursor-pointer ${
                  on
                    ? 'bg-[#eef7f8] border-[#93c7cc] text-[#0c5d65]'
                    : 'bg-[#f7f8fa] border-[#d8dce3] text-[#737b8b]'
                }`}
              >
                {lbl} {on ? 'IN' : 'OUT'}
              </button>
            );
          })}
        </div>
      </InspectorSection>
    </div>
  );

  const bottomPanel = (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#d8dce3]">
      <div className="md:col-span-7 flex flex-col min-h-0 bg-white">
        <div className="px-3 py-1 border-b border-[#e5e8ee] bg-[#fafbfc] flex items-center justify-between shrink-0">
          <span className="text-[10px] font-semibold text-[#14171d]">
            sketch_{rt.board}.ino
          </span>
          <span className="font-mono-tech text-[9px] text-[#737b8b]">
            Arduino Subset Interpreter
          </span>
        </div>
        <textarea
          value={rt.code}
          onChange={(e) => setRt((prev) => ({ ...prev, code: e.target.value, errors: [] }))}
          spellCheck={false}
          className="flex-1 w-full min-h-0 font-mono-tech text-[10.5px] leading-relaxed bg-white text-[#14171d] px-3 py-2 focus:outline-none resize-none cp-scroll"
        />
      </div>
      <div className="md:col-span-5 flex flex-col min-h-0 bg-[#fafbfc]">
        <div className="px-3 py-1 border-b border-[#e5e8ee] flex items-center justify-between shrink-0">
          <span className="text-[10px] font-semibold text-[#14171d] flex items-center gap-1.5">
            <Terminal className="w-3 h-3 text-[#4e5563]" />
            Serial Monitor
          </span>
          <span className="font-mono-tech text-[9px] text-[#737b8b]">
            {rt.board === 'esp32' ? '115200' : '9600'} baud
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto cp-scroll px-3 py-1.5 font-mono-tech text-[9.5px] leading-relaxed text-[#4e5563]">
          {rt.serialLogs.map((line, i) => (
            <div
              key={i}
              className={
                line.includes('ERR')
                  ? 'text-[#c23030] font-medium'
                  : line.includes('ALERT')
                  ? 'text-[#b45309] font-medium'
                  : ''
              }
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#1b7f4b"
      mode={mode}
      onModeChange={setMode}
      inventory={MCU_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleDropItem}
      pins={MCU_PINS}
      wires={wires}
      pendingPinId={pendingPinId}
      onPinClick={handlePinClick}
      onConnectPins={handleConnectPins}
      onCancelPendingPin={() => setPendingPinId(null)}
      recommendedWirePins={
        (activeMission === 0
          ? [['MCU_D9', 'LED9']]
          : activeMission === 1
          ? [
              ['MCU_D2', 'BTN'],
              ['MCU_D10', 'LED10'],
              ['MCU_D6', 'SERVO'],
            ]
          : [
              ['MCU_D11', 'LED11'],
              ['MCU_A0', 'SONAR'],
            ]
        ).find(([a, b]) => !hasValidWire(wires, a, b)) as [string, string] | undefined
      }
      onRemoveWire={(id) => setWires((prev) => prev.filter((w) => w.id !== id))}
      onUndoWire={() => setWires((prev) => prev.slice(0, -1))}
      onClearWires={() => setWires([])}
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
      }}
      telemetry={telemetry}
      alerts={alerts}
      missionPassed={validation.passed}
      missionStatusText={validation.statusText}
      onReset={handleReset}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="Code IDE & Serial"
      bottomPanelHeight={168}
      bottomPanelDefaultOpen={true}
      viewport={
        <SharedViewport
          cameraPos={[0.4, 5.2, 6.2]}
          cameraTarget={[0.1, 0.25, 0.1]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={8}
        />
      }
    />
  );
}
