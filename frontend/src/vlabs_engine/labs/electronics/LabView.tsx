import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Power, Zap, AlertTriangle, Cable } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SparkChart } from '../../components/SparkChart';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createBreadboardTexture,
  createContactShadow,
  createLabFloorGridTexture,
  createResistorBandTexture,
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
  INITIAL_ELECTRONICS_STATE,
  LED_SPECS,
  solveElectronics,
  validateElectronicsMission,
  type ElectronicsState,
  type ElectronicsTopology,
  type LedColor,
} from './simulation';

const ELEC_INVENTORY: InventoryItem[] = [
  {
    id: 'res-r1',
    name: 'Resistor R1 (Axial)',
    sku: 'RES-R1',
    category: 'Passives',
    spec: '47 Ω – 2.2 kΩ · 0.25W',
    whyNeeded: 'Limits LED current to a safe range (10–22 mA) and sets RC time constant.',
    acceptsSockets: ['bb-r1'],
    accentColor: '#f2b705',
  },
  {
    id: 'res-r2',
    name: 'Resistor R2 (Branch)',
    sku: 'RES-R2',
    category: 'Passives',
    spec: '47 Ω – 2.2 kΩ · Parallel',
    whyNeeded: 'Adds a second current branch to build a parallel current divider.',
    acceptsSockets: ['bb-r2'],
    accentColor: '#f59e0b',
  },
  {
    id: 'cap-c1',
    name: 'Capacitor C1 (Radial)',
    sku: 'CAP-1000',
    category: 'Passives',
    spec: '100–2200 µF · Electrolytic',
    whyNeeded: 'Stores charge and defines the RC charging curve τ = R × C.',
    acceptsSockets: ['bb-c1'],
    accentColor: '#38bdf8',
  },
  {
    id: 'led-main',
    name: '5mm LED Module',
    sku: 'LED-5MM',
    category: 'Actuators & Diodes',
    spec: 'Vf 1.9–3.0 V · Max 30 mA',
    whyNeeded: 'Visual load indicator; polarity matters (anode must face positive rail).',
    acceptsSockets: ['bb-led'],
    accentColor: '#f2b705',
  },
  {
    id: 'diode-d1',
    name: 'Protection Diode D1',
    sku: '1N4007',
    category: 'Actuators & Diodes',
    spec: 'Vf 0.7 V · Reverse block',
    whyNeeded: 'Prevents reverse-polarity current from damaging sensitive components.',
    acceptsSockets: ['bb-d1'],
    accentColor: '#9aa3b2',
  },
  {
    id: 'sw-tact',
    name: 'Tactile Push Switch',
    sku: 'SW-NO',
    category: 'Power & Control',
    spec: 'SPST Momentary · 500 mA',
    whyNeeded: 'Safely opens and closes the energized breadboard loop.',
    acceptsSockets: ['bb-sw'],
    accentColor: '#22c55e',
  },
];

const ELEC_PINS: TerminalPin[] = [
  { id: 'PSU+', componentId: 'psu', label: 'PSU +V', kind: 'vcc_5v', voltage: 5, position: [2.93, 0.48, 0.72], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'PSU-', componentId: 'psu', label: 'PSU GND', kind: 'gnd', voltage: 0, position: [3.27, 0.48, 0.72], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'SW_A', componentId: 'sw', label: 'SW IN', kind: 'digital_in', position: [-2.7, 0.4, 0.25], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'SW_B', componentId: 'sw', label: 'SW OUT', kind: 'digital_out', position: [-2.3, 0.4, 0.25], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'R1_A', componentId: 'r1', label: 'R1 IN', kind: 'digital_in', position: [-2.1, 0.42, -0.1], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'R1_B', componentId: 'r1', label: 'R1 OUT', kind: 'digital_out', position: [-1.1, 0.42, -0.1], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'LED+', componentId: 'led', label: 'LED +', kind: 'digital_in', position: [-0.04, 0.42, 0.1], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'LED-', componentId: 'led', label: 'LED -', kind: 'gnd', position: [0.14, 0.42, 0.1], color: 0x3b82f6, cssColor: '#3b82f6' },
];

const DEFAULT_ELEC_WIRES: [string, string][] = [
  ['PSU+', 'SW_A'],
  ['SW_B', 'R1_A'],
  ['R1_B', 'LED+'],
  ['LED-', 'PSU-'],
];

export function ElectronicsLabView() {
  const lab = getLabById('electronics');
  const activeMission = useLabStore((s) => s.activeMissions.electronics ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('res-r1');
  const [r1Mounted, setR1Mounted] = useState(true);
  const [switchMounted, setSwitchMounted] = useState(true);
  const [state, setState] = useState<ElectronicsState>(INITIAL_ELECTRONICS_STATE);
  const [wires, setWires] = useState<WireConnection[]>([]);
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);
  const [history, setHistory] = useState<ElectronicsState[]>([]);

  const stateRef = useRef(state);
  stateRef.current = state;
  const wiresRef = useRef(wires);
  wiresRef.current = wires;
  const r1MountedRef = useRef(r1Mounted);
  r1MountedRef.current = r1Mounted;
  const switchMountedRef = useRef(switchMounted);
  switchMountedRef.current = switchMounted;

  const harnessReady = useMemo(() => {
    const hasInvalid = wires.some((w) => !w.valid);
    if (hasInvalid) return false;
    return (
      hasValidWire(wires, 'PSU+', 'SW_A') &&
      hasValidWire(wires, 'SW_B', 'R1_A') &&
      hasValidWire(wires, 'R1_B', 'LED+') &&
      hasValidWire(wires, 'LED-', 'PSU-')
    );
  }, [wires]);

  const effectiveState = useMemo<ElectronicsState>(() => {
    const wireShort = wires.some((w) => !w.valid && w.faultTitle?.includes('Short'));
    if (wireShort) return { ...state, shortFault: true };
    if (!harnessReady || !r1Mounted || !switchMounted) {
      return { ...state, switchClosed: false };
    }
    return state;
  }, [state, wires, harnessReady, r1Mounted, switchMounted]);

  const output = useMemo(() => solveElectronics(effectiveState), [effectiveState]);
  const outputRef = useRef(output);
  outputRef.current = output;

  const combinedAlerts = useMemo(() => {
    const extra = [] as typeof output.alerts;
    const badWire = wires.find((w) => !w.valid);
    if (badWire) {
      extra.push({
        id: 'wire-fault',
        severity: 'error',
        title: badWire.faultTitle ?? 'Wiring Fault',
        detail: badWire.faultReason ?? 'Remove the invalid wire in the Wiring tab.',
      });
    } else if (!harnessReady) {
      extra.push({
        id: 'wire-open',
        severity: 'warning',
        title: 'Incomplete Wiring Loop',
        detail: 'Wire PSU+ → SW IN, SW OUT → R1 IN, R1 OUT → LED+, and LED- → PSU GND in the Wiring tab (or click Auto-Wire).',
      });
    }
    return [...extra, ...output.alerts];
  }, [wires, harnessReady, output.alerts]);

  const validation = useMemo(
    () => validateElectronicsMission(activeMission, effectiveState, output),
    [activeMission, effectiveState, output]
  );

  useEffect(() => {
    if (validation.passed) {
      markComplete(lab.missions[activeMission].id);
    }
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  // RC transient & oscilloscope sampling loop
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        const effPrev =
          harnessReady && r1MountedRef.current && switchMountedRef.current
            ? prev
            : { ...prev, switchClosed: false };
        const out = solveElectronics(effPrev);
        let nextCharge = prev.capChargeRatio;
        const dt = 0.08;
        if (prev.capEnabled) {
          const tau = Math.max(0.05, out.tauSec);
          if (effPrev.powerOn && effPrev.switchClosed && !effPrev.shortFault) {
            nextCharge = prev.capChargeRatio + (1 - prev.capChargeRatio) * (1 - Math.exp(-dt / tau));
          } else {
            nextCharge = prev.capChargeRatio * Math.exp(-dt / (tau * 1.4));
          }
        } else {
          nextCharge = 0;
        }
        const sampleVal =
          prev.probeMode === 'i_total'
            ? out.currentMa
            : prev.probeMode === 'v_cap'
            ? out.vCap
            : prev.probeMode === 'v_r1'
            ? out.vR1
            : out.vLed;
        const nextWave = [...prev.waveform.slice(1), sampleVal];
        return {
          ...prev,
          capChargeRatio: Math.max(0, Math.min(1, nextCharge)),
          waveform: nextWave,
        };
      });
    }, 80);
    return () => window.clearInterval(id);
  }, [harnessReady]);

  const update = useCallback(<K extends keyof ElectronicsState>(key: K, value: ElectronicsState[K]) => {
    setState((prev) => {
      setHistory((h) => [...h.slice(-14), prev]);
      return { ...prev, [key]: value };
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

  const handleConnectPins = useCallback((fromId: string, toId: string) => {
    const res = createWireConnection(ELEC_PINS, fromId, toId);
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
    for (const [a, b] of DEFAULT_ELEC_WIRES) {
      const res = createWireConnection(ELEC_PINS, a, b);
      if (res.wire) built.push(res.wire);
    }
    setWires(built);
    setPendingPinId(null);
  }, []);

  const handleDropItem = useCallback(
    (itemId: string) => {
      labAudio.snap();
      if (itemId === 'res-r1') setR1Mounted(true);
      if (itemId === 'res-r2') update('r2Enabled', true);
      if (itemId === 'cap-c1') update('capEnabled', true);
      if (itemId === 'led-main') update('ledEnabled', true);
      if (itemId === 'diode-d1') update('diodeEnabled', true);
      if (itemId === 'sw-tact') setSwitchMounted(true);
      setSelectedItemId(itemId);
    },
    [update]
  );

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(INITIAL_ELECTRONICS_STATE);
    setWires([]);
    setPendingPinId(null);
    setR1Mounted(true);
    setSwitchMounted(true);
    setHistory([]);
    setStepIdx(0);
  }, []);

  const mountedCounts = useMemo<Record<string, number>>(
    () => ({
      'res-r1': r1Mounted ? 1 : 0,
      'res-r2': state.r2Enabled ? 1 : 0,
      'cap-c1': state.capEnabled ? 1 : 0,
      'led-main': state.ledEnabled ? 1 : 0,
      'diode-d1': state.diodeEnabled ? 1 : 0,
      'sw-tact': switchMounted ? 1 : 0,
    }),
    [r1Mounted, switchMounted, state.r2Enabled, state.capEnabled, state.ledEnabled, state.diodeEnabled]
  );

  const guidedSteps = useMemo(
    () => [
      {
        title: 'Place Core Load Components',
        instruction: 'Ensure Resistor R1, 5mm LED Module, and Tactile Switch are mounted on the breadboard.',
        why: 'Every safe LED loop needs a supply switch, a current-limiting resistor, and the load.',
        hint: 'Drag parts from the left inventory or click Place on Bench if any show AVAIL.',
        expectedOutcome: 'R1, LED, and Switch all display USED ×1.',
        completed: r1Mounted && state.ledEnabled && switchMounted,
      },
      {
        title: 'Wire the Breadboard Loop',
        instruction: 'Open the Wiring tab and connect PSU+ → SW IN, SW OUT → R1 IN, R1 OUT → LED+, and LED- → PSU GND.',
        why: 'Open loops conduct zero current; shorting PSU+ to PSU GND trips the current limiter.',
        hint: 'Click or drag between matching pins, or click Auto-Wire Harness in Properties.',
        expectedOutcome: '4 valid wires connected with zero short-circuit faults.',
        completed: harnessReady,
      },
      {
        title: 'Energize Supply & Close Loop',
        instruction: 'Turn Power ON at 5.0 V and keep Switch Closed with LED Forward-biased.',
        why: '5 V exceeds the yellow LED forward voltage (2.1 V) so current flows cleanly.',
        hint: 'Click Power ON and verify LED shows Forward.',
        expectedOutcome: 'Yellow LED illuminates and electron dots flow around the loop.',
        completed: state.powerOn && state.switchClosed && !state.ledReversed && harnessReady,
      },
      {
        title: 'Tune Safe LED Current (10–22 mA)',
        instruction: 'Adjust Resistor R1 near 150–220 Ω so total loop current sits between 10 and 22 mA.',
        why: 'Above 30 mA overheats the LED die; too high resistance dims the output.',
        hint: 'Click the 150 Ω or 220 Ω preset chip under Resistor R1.',
        expectedOutcome: 'Mission status turns VERIFIED with current safely inside 10–22 mA.',
        completed: output.currentMa >= 10 && output.currentMa <= 22 && !output.ledBurned && !output.shortCircuit && harnessReady,
      },
    ],
    [r1Mounted, switchMounted, state.ledEnabled, state.powerOn, state.switchClosed, state.ledReversed, harnessReady, output]
  );

  const safeStepIdx = Math.min(stepIdx, guidedSteps.length - 1);
  const curStep = guidedSteps[safeStepIdx];

  // Refs for dynamic Three.js updates
  const sceneRefs = useRef<{
    ledDome?: THREE.Mesh;
    ledMat?: THREE.MeshPhysicalMaterial;
    ledGlowLight?: THREE.PointLight;
    ledGroup?: THREE.Group;
    r1Group?: THREE.Group;
    r1Body?: THREE.Mesh;
    r1Ohms?: number;
    r2Group?: THREE.Group;
    r2Body?: THREE.Mesh;
    r2Ohms?: number;
    swGroup?: THREE.Group;
    capGroup?: THREE.Group;
    diodeGroup?: THREE.Group;
    switchCap?: THREE.Mesh;
    shortWire?: THREE.Mesh;
    powerLedMat?: THREE.MeshStandardMaterial;
    smokeGroup?: THREE.Group;
    electronDots?: THREE.InstancedMesh;
  }>({});

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;
    const mats = makeStudioMaterials();

    const floorTex = createLabFloorGridTexture(renderer);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const matDesk = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.08, 5.8),
      new THREE.MeshStandardMaterial({ color: 0xe2e6ee, roughness: 0.78, metalness: 0.06 })
    );
    matDesk.position.set(0, 0.04, 0);
    matDesk.receiveShadow = true;
    scene.add(matDesk);

    const trimFront = new THREE.Mesh(new THREE.BoxGeometry(9.66, 0.05, 0.06), mats.darkAnodized);
    trimFront.position.set(0, 0.04, 2.91);
    scene.add(trimFront);

    const bbGroup = new THREE.Group();
    bbGroup.position.set(-0.5, 0.08, 0.25);
    const bbBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.22, 2.9), mats.chrome);
    bbBase.position.y = 0.11;
    bbBase.castShadow = true;
    bbBase.receiveShadow = true;
    bbGroup.add(bbBase);

    const bbTex = createBreadboardTexture(renderer);
    const bbTop = new THREE.Mesh(
      new THREE.PlaneGeometry(5.45, 2.75),
      new THREE.MeshStandardMaterial({ map: bbTex, roughness: 0.55, metalness: 0.02 })
    );
    bbTop.rotation.x = -Math.PI / 2;
    bbTop.position.y = 0.222;
    bbTop.receiveShadow = true;
    bbGroup.add(bbTop);
    scene.add(bbGroup);
    scene.add(createContactShadow(3.3, 0.22));

    const psuGroup = new THREE.Group();
    psuGroup.position.set(3.45, 0.08, -0.5);
    const psuChassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 2.3), mats.offWhite);
    psuChassis.position.y = 0.775;
    psuChassis.castShadow = true;
    psuChassis.receiveShadow = true;
    psuGroup.add(psuChassis);

    const psuFace = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.4, 0.08), mats.darkAnodized);
    psuFace.position.set(0, 0.78, 1.14);
    psuGroup.add(psuFace);

    const psuScreen = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.44, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x0b1714, emissive: 0x164e3f, emissiveIntensity: 0.85, roughness: 0.2 })
    );
    psuScreen.position.set(-0.22, 1.08, 1.18);
    psuGroup.add(psuScreen);

    const powerLedMat = new THREE.MeshStandardMaterial({
      color: 0x333333,
      emissive: 0x22c55e,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const powerLed = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), powerLedMat);
    powerLed.position.set(0.68, 1.1, 1.18);
    psuGroup.add(powerLed);

    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 20), mats.chrome);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.45, 0.56, 1.24);
    psuGroup.add(knob);
    const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 18), mats.yellow);
    knobCap.rotation.x = Math.PI / 2;
    knobCap.position.set(0.45, 0.56, 1.32);
    psuGroup.add(knobCap);

    const redJack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
    );
    redJack.rotation.x = Math.PI / 2;
    redJack.position.set(-0.52, 0.4, 1.22);
    psuGroup.add(redJack);
    const blkJack = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 16), mats.darkAnodized);
    blkJack.rotation.x = Math.PI / 2;
    blkJack.position.set(-0.18, 0.4, 1.22);
    psuGroup.add(blkJack);
    scene.add(psuGroup);

    const addCable = (pts: [number, number, number][], color: number, radius = 0.032) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, radius, 8, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.1 })
      );
      tube.castShadow = true;
      scene.add(tube);
      return tube;
    };

    addCable(
      [
        [2.93, 0.48, 0.72],
        [2.45, 0.9, 1.2],
        [1.95, 0.45, 1.3],
        [1.7, 0.31, -0.78],
      ],
      0xdc2626
    );
    addCable(
      [
        [3.27, 0.48, 0.72],
        [2.7, 0.72, 1.6],
        [2.1, 0.38, 1.48],
        [1.55, 0.31, 1.3],
      ],
      0x1f2228
    );

    const makeResistor = (x: number, z: number, ohms: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0.31, z);
      const tex = createResistorBandTexture(ohms);
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.72, 16),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.08 })
      );
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.16;
      body.castShadow = true;
      g.add(body);

      for (const side of [-1, 1]) {
        const leadH = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 8), mats.chrome);
        leadH.rotation.z = Math.PI / 2;
        leadH.position.set(side * 0.5, 0.16, 0);
        g.add(leadH);
        const leadV = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8), mats.chrome);
        leadV.position.set(side * 0.65, 0.05, 0);
        g.add(leadV);
      }
      bbGroup.add(g);
      return { g, body };
    };

    const r1 = makeResistor(-1.2, -0.35, stateRef.current.r1);
    const r2 = makeResistor(-1.2, 0.28, stateRef.current.r2);

    const swGroup = new THREE.Group();
    swGroup.position.set(-2.2, 0.31, 0.25);
    const swBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.46), mats.darkAnodized);
    swBody.position.y = 0.09;
    swBody.castShadow = true;
    swGroup.add(swBody);
    const switchCap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.14, 16), mats.yellow);
    switchCap.position.y = 0.22;
    switchCap.castShadow = true;
    swGroup.add(switchCap);
    bbGroup.add(swGroup);

    const ledGroup = new THREE.Group();
    ledGroup.position.set(0.55, 0.31, -0.15);
    for (const dx of [-0.09, 0.09]) {
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8), mats.chrome);
      lead.position.set(dx, 0.12, 0);
      ledGroup.add(lead);
    }
    const ledRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24), mats.offWhite);
    ledRim.position.y = 0.29;
    ledGroup.add(ledRim);

    const ledMat = new THREE.MeshPhysicalMaterial({
      color: LED_SPECS[stateRef.current.ledColor].hex,
      emissive: LED_SPECS[stateRef.current.ledColor].hex,
      emissiveIntensity: 0,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    });
    const ledDome = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.38, 24), ledMat);
    ledDome.position.y = 0.5;
    ledDome.castShadow = true;
    ledGroup.add(ledDome);
    const ledCap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), ledMat);
    ledCap.position.y = 0.69;
    ledGroup.add(ledCap);

    const ledGlowLight = new THREE.PointLight(0xf2b705, 0, 3.8, 2);
    ledGlowLight.position.set(0, 0.72, 0);
    ledGroup.add(ledGlowLight);
    bbGroup.add(ledGroup);

    const capGroup = new THREE.Group();
    capGroup.position.set(1.55, 0.31, 0.32);
    const capCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.68, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.34, metalness: 0.4 })
    );
    capCan.position.y = 0.44;
    capCan.castShadow = true;
    capGroup.add(capCan);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), mats.chrome);
    capTop.position.y = 0.79;
    capGroup.add(capTop);
    const capStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.64, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xc9ced8, roughness: 0.4 })
    );
    capStripe.position.set(0, 0.44, 0.235);
    capGroup.add(capStripe);
    bbGroup.add(capGroup);

    const diodeGroup = new THREE.Group();
    diodeGroup.position.set(-0.35, 0.31, 0.75);
    const dBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 16), mats.darkAnodized);
    dBody.rotation.z = Math.PI / 2;
    dBody.position.y = 0.16;
    diodeGroup.add(dBody);
    const dBand = new THREE.Mesh(new THREE.CylinderGeometry(0.113, 0.113, 0.1, 16), mats.chrome);
    dBand.rotation.z = Math.PI / 2;
    dBand.position.set(0.16, 0.16, 0);
    diodeGroup.add(dBand);
    bbGroup.add(diodeGroup);

    const shortWire = addCable(
      [
        [-2.6, 0.32, -0.68],
        [-0.8, 0.85, 0.1],
        [1.1, 0.32, 1.32],
      ],
      0xf2b705,
      0.042
    );
    shortWire.visible = false;

    const smokeGroup = new THREE.Group();
    smokeGroup.position.set(0.55, 0.9, -0.15);
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.12 + i * 0.03, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0x3b3f4a,
          transparent: true,
          opacity: 0.45,
          roughness: 1,
        })
      );
      puff.position.set((i % 2) * 0.08 - 0.04, i * 0.14, (i % 3 - 1) * 0.05);
      smokeGroup.add(puff);
    }
    smokeGroup.visible = false;
    bbGroup.add(smokeGroup);

    const dotGeo = new THREE.SphereGeometry(0.04, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xf2b705 });
    const electronCount = 24;
    const electronDots = new THREE.InstancedMesh(dotGeo, dotMat, electronCount);
    electronDots.frustumCulled = false;
    scene.add(electronDots);

    const dmm = new THREE.Group();
    dmm.position.set(-3.95, 0.08, 0.4);
    dmm.rotation.y = 0.25;
    const dmmBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 1.85), mats.yellow);
    dmmBody.position.y = 0.14;
    dmmBody.castShadow = true;
    dmm.add(dmmBody);
    const dmmFace = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 1.65), mats.darkAnodized);
    dmmFace.position.y = 0.28;
    dmm.add(dmmFace);
    const dmmLcd = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xb7c2b0, roughness: 0.35 })
    );
    dmmLcd.rotation.x = -Math.PI / 2;
    dmmLcd.position.set(0, 0.305, -0.45);
    dmm.add(dmmLcd);
    const dmmDial = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), mats.greyMatte);
    dmmDial.position.set(0, 0.31, 0.2);
    dmm.add(dmmDial);
    scene.add(dmm);

    sceneRefs.current = {
      ledDome,
      ledMat,
      ledGlowLight,
      ledGroup,
      r1Group: r1.g,
      r1Body: r1.body,
      r1Ohms: stateRef.current.r1,
      r2Group: r2.g,
      r2Body: r2.body,
      r2Ohms: stateRef.current.r2,
      swGroup,
      capGroup,
      diodeGroup,
      switchCap,
      shortWire,
      powerLedMat,
      smokeGroup,
      electronDots,
    };

    // Interactive 3D Terminal Pin Spheres & Wireframe Drop Slots
    const pinTargets: THREE.Mesh[] = [];
    for (const pin of ELEC_PINS) {
      const pm = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 14, 12),
        new THREE.MeshStandardMaterial({ color: pin.color, emissive: pin.color, emissiveIntensity: 0.5 })
      );
      pm.position.set(...pin.position);
      pm.userData.pinId = pin.id;
      scene.add(pm);
      pinTargets.push(pm);
    }

    const slotGuides = [
      { id: 'res-r1', pos: [-1.2, 0.44, -0.35] as [number, number, number], size: [1.3, 0.25, 0.34] as [number, number, number] },
      { id: 'res-r2', pos: [-1.2, 0.44, 0.28] as [number, number, number], size: [1.3, 0.25, 0.34] as [number, number, number] },
      { id: 'sw-tact', pos: [-2.2, 0.45, 0.25] as [number, number, number], size: [0.55, 0.3, 0.55] as [number, number, number] },
      { id: 'led-main', pos: [0.55, 0.65, -0.15] as [number, number, number], size: [0.52, 0.72, 0.52] as [number, number, number] },
      { id: 'cap-c1', pos: [1.55, 0.66, 0.32] as [number, number, number], size: [0.58, 0.76, 0.58] as [number, number, number] },
      { id: 'diode-d1', pos: [-0.35, 0.45, 0.75] as [number, number, number], size: [0.72, 0.28, 0.3] as [number, number, number] },
    ].map((slot) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(...slot.size),
        new THREE.MeshBasicMaterial({ color: 0xd99e00, wireframe: true, transparent: true, opacity: 0.42 })
      );
      m.position.set(...slot.pos);
      m.userData.itemId = slot.id;
      bbGroup.add(m);
      return { id: slot.id, mesh: m };
    });

    const wireGroup = new THREE.Group();
    scene.add(wireGroup);
    let lastWireSig = '';

    const dummy = new THREE.Object3D();
    const pathCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-2.7, 0.34, 0.5),
        new THREE.Vector3(-2.7, 0.34, -0.1),
        new THREE.Vector3(-1.7, 0.34, -0.1),
        new THREE.Vector3(0.05, 0.34, 0.1),
        new THREE.Vector3(1.15, 0.34, 0.55),
        new THREE.Vector3(1.15, 0.34, 1.35),
        new THREE.Vector3(-2.7, 0.34, 1.35),
      ],
      true
    );
    const pt = new THREE.Vector3();
    let electronPhase = 0;

    const componentHitTargets: Array<{ itemId: string; obj: THREE.Object3D }> = [
      { itemId: 'res-r1', obj: r1.g },
      { itemId: 'res-r2', obj: r2.g },
      { itemId: 'sw-tact', obj: swGroup },
      { itemId: 'led-main', obj: ledGroup },
      { itemId: 'cap-c1', obj: capGroup },
      { itemId: 'diode-d1', obj: diodeGroup },
    ];

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const pinHits = raycaster.intersectObjects(pinTargets, false);
        if (pinHits.length > 0 && pinHits[0].object.visible) {
          const pid = pinHits[0].object.userData.pinId as string;
          if (pid) {
            handlePinClick(pid);
            return;
          }
        }
        const slotHits = raycaster.intersectObjects(slotGuides.map((s) => s.mesh), false);
        if (slotHits.length > 0 && slotHits[0].object.visible) {
          const iid = slotHits[0].object.userData.itemId as string;
          if (iid) {
            handleDropItem(iid);
            return;
          }
        }
        for (const t of componentHitTargets) {
          if (!t.obj.visible) continue;
          if (raycaster.intersectObject(t.obj, true).length > 0) {
            setSelectedItemId(t.itemId);
            labAudio.click();
            if (t.itemId === 'sw-tact') {
              update('switchClosed', !stateRef.current.switchClosed);
            }
            return;
          }
        }
      },
      update: (dt: number, elapsed: number) => {
        const s = stateRef.current;
        const o = outputRef.current;
        const r = sceneRefs.current;
        if (!r.ledMat || !r.ledGlowLight || !r.ledGroup || !r.powerLedMat) return;

        r.powerLedMat.emissiveIntensity = s.powerOn ? 1.8 : 0;
        if (r.r1Group) r.r1Group.visible = r1MountedRef.current;
        if (r.swGroup) r.swGroup.visible = switchMountedRef.current;
        if (r.switchCap) r.switchCap.position.y = s.switchClosed ? 0.17 : 0.24;
        if (r.r2Group) r.r2Group.visible = s.r2Enabled;
        if (r.capGroup) r.capGroup.visible = s.capEnabled;
        if (r.diodeGroup) r.diodeGroup.visible = s.diodeEnabled;
        if (r.shortWire) r.shortWire.visible = s.shortFault || o.shortCircuit;
        r.ledGroup.visible = s.ledEnabled;
        r.ledGroup.rotation.y = s.ledReversed ? Math.PI : 0;

        // Show wireframe drop guides only for unmounted breadboard parts
        const mountedMap: Record<string, boolean> = {
          'res-r1': r1MountedRef.current,
          'res-r2': s.r2Enabled,
          'sw-tact': switchMountedRef.current,
          'led-main': s.ledEnabled,
          'cap-c1': s.capEnabled,
          'diode-d1': s.diodeEnabled,
        };
        for (const sg of slotGuides) {
          sg.mesh.visible = !mountedMap[sg.id];
        }

        // Sync 3D jumper wires on the breadboard
        const wList = wiresRef.current;
        const sig = wList.map((w) => `${w.id}:${w.valid}`).join('|');
        if (sig !== lastWireSig) {
          lastWireSig = sig;
          while (wireGroup.children.length > 0) {
            const c = wireGroup.children[0] as THREE.Mesh;
            c.geometry.dispose();
            (c.material as THREE.Material).dispose();
            wireGroup.remove(c);
          }
          for (const w of wList) {
            const a = ELEC_PINS.find((p) => p.id === w.fromPinId);
            const b = ELEC_PINS.find((p) => p.id === w.toPinId);
            if (!a || !b) continue;
            const pA = new THREE.Vector3(...a.position);
            const pB = new THREE.Vector3(...b.position);
            const mid = pA.clone().lerp(pB, 0.5);
            mid.y += 0.48;
            const mesh = new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pA, mid, pB]), 18, 0.022, 8, false),
              new THREE.MeshStandardMaterial({
                color: w.color,
                emissive: w.valid ? 0x000000 : 0xdc2626,
                emissiveIntensity: w.valid ? 0 : 0.65,
              })
            );
            wireGroup.add(mesh);
          }
        }

        if (r.r1Body && r.r1Ohms !== s.r1) {
          const mat = r.r1Body.material as THREE.MeshStandardMaterial;
          mat.map?.dispose();
          mat.map = createResistorBandTexture(s.r1);
          mat.needsUpdate = true;
          r.r1Ohms = s.r1;
        }
        if (r.r2Body && r.r2Ohms !== s.r2) {
          const mat = r.r2Body.material as THREE.MeshStandardMaterial;
          mat.map?.dispose();
          mat.map = createResistorBandTexture(s.r2);
          mat.needsUpdate = true;
          r.r2Ohms = s.r2;
        }

        const spec = LED_SPECS[s.ledColor];
        r.ledMat.color.setHex(o.ledBurned ? 0x262626 : spec.hex);
        r.ledMat.emissive.setHex(o.ledBurned ? 0x1a0808 : spec.hex);
        r.ledMat.emissiveIntensity = o.ledBrightness * 2.6;
        r.ledGlowLight.color.setHex(spec.hex);
        r.ledGlowLight.intensity = o.ledBrightness * 5.2;

        if (r.smokeGroup) {
          r.smokeGroup.visible = o.ledBurned || o.shortCircuit;
          if (r.smokeGroup.visible) {
            r.smokeGroup.children.forEach((p, idx) => {
              p.position.y = ((elapsed * 0.7 + idx * 0.22) % 1.2) + 0.1;
              p.scale.setScalar(0.8 + ((elapsed + idx * 0.3) % 1) * 0.8);
            });
          }
        }

        if (r.electronDots) {
          const flowSpeed = Math.min(2.2, o.currentMa / 40);
          electronPhase = (electronPhase + dt * flowSpeed * 0.35) % 1;
          for (let i = 0; i < electronCount; i++) {
            const u = (electronPhase + i / electronCount) % 1;
            pathCurve.getPointAt(u, pt);
            dummy.position.copy(pt);
            dummy.scale.setScalar(o.currentMa > 0.3 ? 1 : 0.001);
            dummy.updateMatrix();
            r.electronDots.setMatrixAt(i, dummy.matrix);
          }
          r.electronDots.instanceMatrix.needsUpdate = true;
        }
      },
    };
  }, [handlePinClick, handleDropItem, update]);

  const selectedElecMeta = ELEC_INVENTORY.find((i) => i.id === selectedItemId) ?? null;

  const inspector = (
    <div>
      {/* Contextual Selected Component Properties */}
      <InspectorSection
        title={selectedElecMeta ? selectedElecMeta.name : 'Selected Component'}
        badge={selectedElecMeta?.sku ?? 'NONE'}
        defaultOpen
      >
        <div className="flex flex-wrap gap-1 pb-1">
          {[
            ['res-r1', 'R1'],
            ['led-main', 'LED'],
            ['res-r2', 'R2'],
            ['cap-c1', 'C1'],
            ['diode-d1', 'D1'],
            ['sw-tact', 'SW'],
          ].map(([id, short]) => {
            const active = selectedItemId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedItemId(id)}
                className={`px-2 py-0.5 rounded-[3px] text-[10px] font-mono-tech border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#14171d] text-white border-[#14171d] font-semibold'
                    : 'bg-[#f7f8fa] text-[#4e5563] border-[#d8dce3] hover:text-[#14171d]'
                }`}
              >
                {short}
              </button>
            );
          })}
        </div>

        {selectedItemId === 'res-r1' && (
          <div className="space-y-2">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-[#14171d]">Resistance R1</span>
              <span className="font-mono-tech font-semibold text-[#0e7c86]">{state.r1} Ω</span>
            </div>
            <input
              type="range"
              min={47}
              max={2200}
              step={1}
              value={state.r1}
              onChange={(e) => update('r1', Number(e.target.value))}
              className="cp-slider"
            />
            <div className="flex gap-1">
              {[100, 150, 220, 330, 470, 1000].map((val) => (
                <button
                  key={val}
                  onClick={() => update('r1', val)}
                  className={`flex-1 py-0.5 text-[10px] font-mono-tech rounded-[3px] border cursor-pointer ${
                    state.r1 === val
                      ? 'bg-[#14171d] text-white border-[#14171d]'
                      : 'border-[#d8dce3] bg-white text-[#4e5563] hover:border-[#0e7c86] hover:text-[#14171d]'
                  }`}
                >
                  {val >= 1000 ? '1k' : val}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setR1Mounted((v) => !v)}
              className="w-full py-1 rounded-[3px] border border-[#d8dce3] bg-[#fafbfc] text-[10.5px] font-medium text-[#4e5563] hover:text-[#14171d] cursor-pointer"
            >
              {r1Mounted ? 'Remove R1 from Breadboard' : 'Mount R1 on Breadboard'}
            </button>
          </div>
        )}

        {selectedItemId === 'res-r2' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => update('r2Enabled', !state.r2Enabled)}
              className={`w-full py-1.5 rounded-[3px] border text-[10.5px] font-medium cursor-pointer ${
                state.r2Enabled
                  ? 'bg-[#eef7f8] border-[#0e7c86] text-[#0c5d65]'
                  : 'bg-white border-[#d8dce3] text-[#4e5563] hover:text-[#14171d]'
              }`}
            >
              Branch Resistor R2: {state.r2Enabled ? 'MOUNTED' : 'NOT MOUNTED'}
            </button>
            {state.r2Enabled && (
              <>
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-[#14171d]">Resistance R2</span>
                  <span className="font-mono-tech font-semibold text-[#0e7c86]">{state.r2} Ω</span>
                </div>
                <input
                  type="range"
                  min={47}
                  max={2200}
                  step={1}
                  value={state.r2}
                  onChange={(e) => update('r2', Number(e.target.value))}
                  className="cp-slider"
                />
              </>
            )}
          </div>
        )}

        {selectedItemId === 'led-main' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#14171d]">LED Color</span>
              <div className="flex gap-1.5">
                {(['yellow', 'red', 'green', 'blue'] as LedColor[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => update('ledColor', c)}
                    title={LED_SPECS[c].label}
                    className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                      state.ledColor === c ? 'border-[#14171d] scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: LED_SPECS[c].css }}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              <button
                onClick={() => update('ledReversed', !state.ledReversed)}
                className={`py-1.5 px-2 rounded-[3px] border cursor-pointer font-medium ${
                  state.ledReversed
                    ? 'bg-[#faf7f0] border-[#e2c278] text-[#8a4107]'
                    : 'bg-white border-[#d8dce3] text-[#14171d] hover:border-[#9aa3b2]'
                }`}
              >
                {state.ledReversed ? 'Reversed Bias' : 'Forward Bias'}
              </button>
              <button
                onClick={() => update('ledEnabled', !state.ledEnabled)}
                className={`py-1.5 px-2 rounded-[3px] border cursor-pointer font-medium ${
                  state.ledEnabled
                    ? 'bg-[#eef7f8] border-[#0e7c86] text-[#0c5d65]'
                    : 'bg-[#fafbfc] border-[#d8dce3] text-[#737b8b]'
                }`}
              >
                {state.ledEnabled ? 'Mounted' : 'Removed'}
              </button>
            </div>
          </div>
        )}

        {selectedItemId === 'cap-c1' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => update('capEnabled', !state.capEnabled)}
              className={`w-full py-1.5 rounded-[3px] border text-[10.5px] font-medium cursor-pointer ${
                state.capEnabled
                  ? 'bg-[#eef7f8] border-[#0e7c86] text-[#0c5d65]'
                  : 'bg-white border-[#d8dce3] text-[#4e5563] hover:text-[#14171d]'
              }`}
            >
              Capacitor C1: {state.capEnabled ? 'MOUNTED' : 'NOT MOUNTED'}
            </button>
            {state.capEnabled && (
              <>
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-[#14171d]">Capacitance</span>
                  <span className="font-mono-tech font-semibold text-[#0e7c86]">
                    {state.capUf} µF ({Math.round(state.capChargeRatio * 100)}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={2200}
                  step={50}
                  value={state.capUf}
                  onChange={(e) => update('capUf', Number(e.target.value))}
                  className="cp-slider"
                />
              </>
            )}
          </div>
        )}

        {selectedItemId === 'diode-d1' && (
          <button
            onClick={() => update('diodeEnabled', !state.diodeEnabled)}
            className={`w-full py-1.5 px-2 rounded-[3px] border cursor-pointer text-[10.5px] font-medium ${
              state.diodeEnabled
                ? 'bg-[#eef7f8] border-[#0e7c86] text-[#0c5d65]'
                : 'bg-white border-[#d8dce3] text-[#4e5563] hover:border-[#9aa3b2]'
            }`}
          >
            Protection Diode D1 (1N4007): {state.diodeEnabled ? 'ENABLED' : 'BYPASSED'}
          </button>
        )}

        {selectedItemId === 'sw-tact' && (
          <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
            <button
              type="button"
              onClick={() => {
                labAudio.snap();
                update('switchClosed', !state.switchClosed);
              }}
              className={`py-1.5 rounded-[3px] border font-medium cursor-pointer ${
                state.switchClosed
                  ? 'bg-[#eef7f8] border-[#0e7c86] text-[#0c5d65]'
                  : 'bg-white border-[#d8dce3] text-[#4e5563]'
              }`}
            >
              {state.switchClosed ? 'Closed' : 'Open'}
            </button>
            <button
              type="button"
              onClick={() => setSwitchMounted((v) => !v)}
              className={`py-1.5 rounded-[3px] border font-medium cursor-pointer ${
                switchMounted
                  ? 'bg-[#eef7f8] border-[#93c7cc] text-[#0c5d65]'
                  : 'bg-[#fafbfc] border-[#d8dce3] text-[#737b8b]'
              }`}
            >
              {switchMounted ? 'Mounted' : 'Removed'}
            </button>
          </div>
        )}

        {!selectedElecMeta && (
          <p className="text-[10.5px] text-[#737b8b] leading-snug">
            Select a component above (or from the Library / 3D breadboard) to configure its properties.
          </p>
        )}
      </InspectorSection>

      {/* Power & Supply */}
      <InspectorSection
        title="Power & Supply"
        badge={`${state.supplyVoltage.toFixed(1)} V`}
        defaultOpen
      >
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              labAudio.toggle(!state.powerOn);
              update('powerOn', !state.powerOn);
            }}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[3px] text-[10.5px] font-semibold transition-colors cursor-pointer ${
              state.powerOn
                ? 'bg-[#0e7c86] text-white hover:bg-[#0b666e]'
                : 'bg-[#14171d] text-white hover:bg-[#2b303a]'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            <span>Power {state.powerOn ? 'ON' : 'OFF'}</span>
          </button>
          <button
            onClick={() => {
              labAudio.snap();
              update('switchClosed', !state.switchClosed);
            }}
            className={`py-1.5 px-2 rounded-[3px] text-[10.5px] font-medium border transition-colors cursor-pointer ${
              state.switchClosed
                ? 'bg-[#eef7f8] border-[#0e7c86] text-[#0c5d65]'
                : 'bg-white border-[#d8dce3] text-[#4e5563] hover:text-[#14171d]'
            }`}
          >
            Switch: {state.switchClosed ? 'Closed' : 'Open'}
          </button>
        </div>

        <input
          type="range"
          min={1}
          max={15}
          step={0.5}
          value={state.supplyVoltage}
          onChange={(e) => update('supplyVoltage', Number(e.target.value))}
          className="cp-slider"
        />
        <div className="flex gap-1">
          {[3.3, 5, 9, 12].map((v) => (
            <button
              key={v}
              onClick={() => update('supplyVoltage', v)}
              className={`flex-1 py-1 rounded-[3px] text-[10px] font-mono-tech border cursor-pointer ${
                state.supplyVoltage === v
                  ? 'bg-[#14171d] text-white border-[#14171d] font-semibold'
                  : 'bg-white text-[#4e5563] border-[#d8dce3] hover:border-[#9aa3b2] hover:text-[#14171d]'
              }`}
            >
              {v}V
            </button>
          ))}
        </div>
      </InspectorSection>

      {/* Circuit Topology */}
      <InspectorSection title="Circuit Topology" badge={state.topology.toUpperCase()} defaultOpen={false}>
        <div className="grid grid-cols-3 p-[2px] bg-[#f3f4f6] border border-[#d8dce3] rounded-[4px]">
          {(['series', 'parallel', 'rc'] as ElectronicsTopology[]).map((t) => (
            <button
              key={t}
              onClick={() => {
                labAudio.click();
                update('topology', t);
                if (t === 'parallel') update('r2Enabled', true);
                if (t === 'rc') update('capEnabled', true);
              }}
              className={`py-1 rounded-[2px] text-[10px] font-medium capitalize cursor-pointer ${
                state.topology === t
                  ? 'bg-[#14171d] text-white'
                  : 'text-[#4e5563] hover:text-[#14171d]'
              }`}
            >
              {t === 'rc' ? 'Series RC' : t}
            </button>
          ))}
        </div>
      </InspectorSection>

      {/* Mounted Parts & Harness */}
      <InspectorSection
        title="Bench Harness & Parts"
        badge={harnessReady ? '4/4' : `${wires.filter((w) => w.valid).length}/4`}
        defaultOpen={false}
      >
        <button
          onClick={handleAutoWire}
          className={`w-full py-1.5 px-2.5 rounded-[3px] border text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
            harnessReady
              ? 'bg-[#f0f9f4] border-[#9fd4b6] text-[#145334]'
              : 'bg-white border-[#d8dce3] text-[#14171d] hover:border-[#0e7c86]'
          }`}
        >
          <Cable className="w-3.5 h-3.5" />
          <span>{harnessReady ? 'Harness Complete (4/4)' : 'Auto-Wire Breadboard Harness'}</span>
        </button>

        <div className="grid grid-cols-3 gap-1">
          {(
            [
              ['R1', r1Mounted, () => setR1Mounted((v) => !v)],
              ['R2', state.r2Enabled, () => update('r2Enabled', !state.r2Enabled)],
              ['Switch', switchMounted, () => setSwitchMounted((v) => !v)],
              ['LED', state.ledEnabled, () => update('ledEnabled', !state.ledEnabled)],
              ['Cap C1', state.capEnabled, () => update('capEnabled', !state.capEnabled)],
              ['Diode', state.diodeEnabled, () => update('diodeEnabled', !state.diodeEnabled)],
            ] as [string, boolean, () => void][]
          ).map(([label, mounted, toggle]) => (
            <button
              key={label}
              onClick={() => {
                labAudio.click();
                toggle();
              }}
              className={`py-1 px-1.5 rounded-[3px] border text-[9.5px] font-mono-tech font-medium cursor-pointer ${
                mounted
                  ? 'bg-[#eef7f8] border-[#93c7cc] text-[#0c5d65]'
                  : 'bg-[#f7f8fa] border-[#d8dce3] text-[#737b8b]'
              }`}
            >
              {label} · {mounted ? 'IN' : 'OUT'}
            </button>
          ))}
        </div>
      </InspectorSection>

      {/* Fault Testing */}
      <InspectorSection title="Fault Testing" badge={state.shortFault ? 'ACTIVE' : undefined} defaultOpen={false}>
        <button
          onClick={() => {
            labAudio.alert();
            update('shortFault', !state.shortFault);
          }}
          className={`w-full py-1.5 px-2.5 rounded-[3px] border text-[10.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
            state.shortFault
              ? 'bg-[#fdf2f2] border-[#e7baba] text-[#c23030]'
              : 'bg-white border-[#d8dce3] text-[#4e5563] hover:text-[#14171d]'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{state.shortFault ? 'Clear Short Circuit Fault' : 'Inject Short Circuit Fault'}</span>
        </button>
      </InspectorSection>
    </div>
  );

  const bottomPanel = (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#d8dce3]">
      <div className="md:col-span-4 px-3 py-2 flex flex-col justify-center bg-[#fafbfc]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10.5px] text-[#4e5563] font-medium flex items-center gap-1.5">
            <Zap className="w-3 h-3 text-[#0e7c86]" />
            Digital Multimeter
          </span>
          <select
            value={state.probeMode}
            onChange={(e) => update('probeMode', e.target.value as ElectronicsState['probeMode'])}
            className="bg-white text-[10px] text-[#14171d] rounded-[3px] px-1.5 py-0.5 border border-[#d8dce3]"
          >
            <option value="v_led">V_LED</option>
            <option value="v_r1">V_R1</option>
            <option value="v_cap">V_Cap</option>
            <option value="i_total">I_Total</option>
          </select>
        </div>
        <div className="font-mono-tech text-[22px] font-semibold text-[#14171d] leading-tight">
          {output.probeReading}
        </div>
        <div className="text-[9.5px] font-mono-tech text-[#737b8b] mt-0.5">
          I_R1={output.iR1Ma.toFixed(1)}mA · I_R2={output.iR2Ma.toFixed(1)}mA · P={output.powerMw.toFixed(0)}mW
        </div>
      </div>

      <div className="md:col-span-8 p-2 flex flex-col justify-center bg-white overflow-hidden">
        <SparkChart
          title="Oscilloscope Trace"
          unit={state.probeMode === 'i_total' ? 'mA' : 'V'}
          min={0}
          max={state.probeMode === 'i_total' ? 120 : 15}
          height={72}
          series={[{ label: state.probeMode.toUpperCase(), color: '#0e7c86', values: state.waveform }]}
        />
      </div>
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#0e7c86"
      mode={mode}
      onModeChange={setMode}
      inventory={ELEC_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleDropItem}
      pins={ELEC_PINS}
      wires={wires}
      pendingPinId={pendingPinId}
      onPinClick={handlePinClick}
      onConnectPins={handleConnectPins}
      onCancelPendingPin={() => setPendingPinId(null)}
      recommendedWirePins={DEFAULT_ELEC_WIRES.find(([a, b]) => !hasValidWire(wires, a, b))}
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
        onUndo: handleUndo,
      }}
      telemetry={output.telemetry}
      alerts={combinedAlerts}
      missionPassed={validation.passed}
      missionStatusText={validation.statusText}
      onReset={handleReset}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="Scope & DMM"
      bottomPanelHeight={122}
      bottomPanelDefaultOpen={true}
      viewport={
        <SharedViewport
          cameraPos={[0.6, 5.4, 7.6]}
          cameraTarget={[0.2, 0.2, 0.2]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={8}
        />
      }
    />
  );
}
