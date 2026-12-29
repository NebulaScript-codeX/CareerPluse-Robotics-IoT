import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Square, Wrench, AlertTriangle, Snowflake, Cable, Trash2 } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SparkChart } from '../../components/SparkChart';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createContactShadow,
  createHazardStripeTexture,
  createLabFloorGridTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type { LabAlert, TelemetryMetric } from '../../core/types';
import type { InventoryItem, TerminalPin, WorkshopMode } from '../../workshop/types';
import { useTerminalWiring } from '../../workshop/useTerminalWiring';
import {
  getTwinTelemetry,
  INITIAL_TWIN_STATE,
  stepTwinPhysics,
  validateTwinMission,
  type TwinState,
} from './simulation';

type AssetId = 'motor' | 'conveyor' | 'press' | 'hmi' | 'probe-temp' | 'probe-vib' | 'probe-amp' | 'aux-cool';

const TWIN_INVENTORY: InventoryItem[] = [
  {
    id: 'probe-temp',
    name: 'Thermal Probe',
    sku: 'DT-TMP',
    category: 'Diagnostic Sensors',
    spec: '0–120 °C · ±0.5 °C',
    whyNeeded: 'Monitors induction drive housing temperature before thermal trip.',
    acceptsSockets: ['motor-body'],
    accentColor: '#dc2626',
  },
  {
    id: 'probe-vib',
    name: 'RMS Vibration Sensor',
    sku: 'DT-VIB',
    category: 'Diagnostic Sensors',
    spec: 'ISO 3.5 mm/s limit',
    whyNeeded: 'Detects bearing wear signatures on the drive shaft early.',
    acceptsSockets: ['motor-bearing'],
    accentColor: '#0284c7',
  },
  {
    id: 'probe-amp',
    name: 'Current Clamp',
    sku: 'DT-AMP',
    category: 'Diagnostic Sensors',
    spec: '0–30 A AC RMS',
    whyNeeded: 'Flags conveyor jams and overload spikes before breaker cutout.',
    acceptsSockets: ['hmi-bus'],
    accentColor: '#c5960a',
  },
  {
    id: 'aux-cool',
    name: 'Aux Cooling Pump',
    sku: 'DT-COOL',
    category: 'Support Assets',
    spec: '+65% Thermal Headroom',
    whyNeeded: 'Provides redundant heat rejection when primary coolant fails.',
    acceptsSockets: ['press-side'],
    accentColor: '#0e7c86',
  },
];

const ASSET_INFO: Record<AssetId, { label: string; spec: string }> = {
  motor: { label: 'Drive Motor', spec: '3-Phase Induction · 24A Trip' },
  conveyor: { label: 'Conveyor Belt', spec: 'Max 175 units/hr' },
  press: { label: 'Stamping Press', spec: 'Synced Reciprocating Ram' },
  hmi: { label: 'HMI Cabinet', spec: 'PLC Bus & Breaker Panel' },
  'probe-temp': { label: 'Thermal Probe', spec: 'RTD Pt100 · PLC AI0' },
  'probe-vib': { label: 'Vib Sensor', spec: 'Piezo RMS · PLC AI1' },
  'probe-amp': { label: 'Current Clamp', spec: 'Split-Core CT · PLC AI2' },
  'aux-cool': { label: 'Aux Cooling', spec: 'Secondary Loop · COOL DO' },
};

const TWIN_PINS: TerminalPin[] = [
  { id: 'PLC_5V', componentId: 'PLC Bus', label: 'PLC 5V', kind: 'vcc_5v', voltage: 5, position: [0, 0, 0], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'PLC_GND', componentId: 'PLC Bus', label: 'PLC GND', kind: 'gnd', voltage: 0, position: [0, 0, 0], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'TMP_AI', componentId: 'Thermal Probe', label: 'TMP AI', kind: 'analog', voltage: 5, position: [0, 0, 0], color: 0x0284c7, cssColor: '#0284c7' },
  { id: 'PLC_AI0', componentId: 'PLC Bus', label: 'PLC AI0', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x16a34a, cssColor: '#16a34a' },
  { id: 'VIB_AI', componentId: 'Vib Sensor', label: 'VIB AI', kind: 'analog', voltage: 5, position: [0, 0, 0], color: 0x0284c7, cssColor: '#0284c7' },
  { id: 'PLC_AI1', componentId: 'PLC Bus', label: 'PLC AI1', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x16a34a, cssColor: '#16a34a' },
  { id: 'AMP_AI', componentId: 'Current Clamp', label: 'AMP AI', kind: 'analog', voltage: 5, position: [0, 0, 0], color: 0x0284c7, cssColor: '#0284c7' },
  { id: 'PLC_AI2', componentId: 'PLC Bus', label: 'PLC AI2', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x16a34a, cssColor: '#16a34a' },
  { id: 'COOL_DO', componentId: 'PLC Bus', label: 'COOL DO', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'PUMP_IN', componentId: 'Aux Coolant', label: 'PUMP IN', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x16a34a, cssColor: '#16a34a' },
];

const TWIN_DEFAULT_PAIRS: [string, string][] = [
  ['TMP_AI', 'PLC_AI0'],
  ['VIB_AI', 'PLC_AI1'],
  ['AMP_AI', 'PLC_AI2'],
  ['COOL_DO', 'PUMP_IN'],
];

const PROBE_POSITIONS: Record<string, [number, number, number]> = {
  'probe-temp': [-3.2, 1.48, 1.65],
  'probe-vib': [-2.58, 1.15, 1.65],
  'probe-amp': [-4.05, 0.72, 0.35],
  'aux-cool': [2.85, 0.65, 1.68],
};

const ASSET_RING_POS: Record<AssetId, { x: number; z: number; scale: number }> = {
  motor: { x: -3.2, z: 1.65, scale: 1.15 },
  conveyor: { x: 0, z: 0.55, scale: 2.3 },
  press: { x: 0, z: -0.75, scale: 1.75 },
  hmi: { x: -4.35, z: -0.9, scale: 1.05 },
  'probe-temp': { x: -3.2, z: 1.65, scale: 0.85 },
  'probe-vib': { x: -2.58, z: 1.65, scale: 0.65 },
  'probe-amp': { x: -4.05, z: 0.35, scale: 0.68 },
  'aux-cool': { x: 2.85, z: 1.68, scale: 1.15 },
};

export function DigitalTwinLabView() {
  const lab = getLabById('digital-twin');
  const activeMission = useLabStore((s) => s.activeMissions['digital-twin'] ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('probe-temp');
  const [selectedAsset, setSelectedAsset] = useState<AssetId>('motor');
  const [mountedProbes, setMountedProbes] = useState<Record<string, boolean>>({
    'probe-temp': false,
    'probe-vib': false,
    'probe-amp': false,
    'aux-cool': false,
  });
  const [state, setState] = useState<TwinState>(INITIAL_TWIN_STATE);

  const wiring = useTerminalWiring(TWIN_PINS, TWIN_DEFAULT_PAIRS, true);
  const tmpWired = wiring.isLinked('TMP_AI', 'PLC_AI0');
  const vibWired = wiring.isLinked('VIB_AI', 'PLC_AI1');
  const ampWired = wiring.isLinked('AMP_AI', 'PLC_AI2');
  const coolWired = wiring.isLinked('COOL_DO', 'PUMP_IN');

  const tmpLive = mountedProbes['probe-temp'] && tmpWired;
  const vibLive = mountedProbes['probe-vib'] && vibWired;
  const ampLive = mountedProbes['probe-amp'] && ampWired;
  const coolReady = mountedProbes['aux-cool'] && coolWired;

  const stateRef = useRef(state);
  stateRef.current = state;
  const mountedRef = useRef(mountedProbes);
  mountedRef.current = mountedProbes;
  const selectedAssetRef = useRef(selectedAsset);
  selectedAssetRef.current = selectedAsset;
  const wiresLiveRef = useRef({ tmpWired, vibWired, ampWired, coolWired });
  wiresLiveRef.current = { tmpWired, vibWired, ampWired, coolWired };

  // Enforce cooling hardware & PLC wire gate in physics loop
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        const effectiveCoolingOn =
          prev.auxCoolantOn && mountedRef.current['aux-cool'] && wiresLiveRef.current.coolWired;
        const stepped = stepTwinPhysics({ ...prev, auxCoolantOn: effectiveCoolingOn }, 0.28);
        return { ...stepped, auxCoolantOn: prev.auxCoolantOn };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, []);

  const { statusLevel, telemetry: baseTelemetry, alerts: baseAlerts } = useMemo(
    () => getTwinTelemetry(state),
    [state]
  );

  // Mask telemetry channels when their physical probe or PLC wire is open
  const telemetry = useMemo<TelemetryMetric[]>(() => {
    return baseTelemetry.map((m) => {
      if (m.label === 'Temperature' && !tmpLive) {
        return { label: 'Temperature', value: 'NO SIG', state: 'warning' };
      }
      if (m.label === 'Vibration' && !vibLive) {
        return { label: 'Vibration', value: 'NO SIG', state: 'warning' };
      }
      if (m.label === 'Motor Load' && !ampLive) {
        return { label: 'Motor Load', value: 'NO SIG', state: 'warning' };
      }
      return m;
    });
  }, [baseTelemetry, tmpLive, vibLive, ampLive]);

  const alerts = useMemo<LabAlert[]>(() => {
    const out = [...baseAlerts];
    if (wiring.faultWires.length > 0) {
      out.unshift({
        id: 'twin-wire-fault',
        severity: 'error',
        title: wiring.faultWires[0].faultTitle ?? 'PLC Bus Fault',
        detail: wiring.faultWires[0].faultReason ?? 'Remove faulted terminal jumper.',
      });
    }
    const missingWires: string[] = [];
    if (!tmpWired) missingWires.push('TMP AI → PLC AI0');
    if (!vibWired) missingWires.push('VIB AI → PLC AI1');
    if (!ampWired) missingWires.push('AMP AI → PLC AI2');
    if (!coolWired) missingWires.push('COOL DO → PUMP IN');
    if (missingWires.length > 0) {
      out.push({
        id: 'twin-wire-open',
        severity: 'warning',
        title: 'PLC Telemetry / Control Link Open',
        detail: `Reconnect ${missingWires.join(', ')} in the Wiring tab.`,
      });
    }
    if (!mountedProbes['probe-temp'] || !mountedProbes['probe-vib']) {
      out.push({
        id: 'twin-probes-missing',
        severity: 'info',
        title: 'Mount Diagnostic Probes',
        detail: 'Click the dashed sockets on the 3D drive motor (or drag from Inventory) to attach Thermal & Vibration sensors.',
      });
    }
    return out;
  }, [baseAlerts, wiring.faultWires, tmpWired, vibWired, ampWired, coolWired, mountedProbes]);

  const statusRef = useRef(statusLevel);
  statusRef.current = statusLevel;

  const baseValidation = useMemo(() => validateTwinMission(activeMission, state), [activeMission, state]);
  const sensorsReady =
    activeMission !== 0 || (mountedProbes['probe-temp'] && mountedProbes['probe-vib'] && tmpWired && vibWired);
  const validation = useMemo(
    () => ({
      passed: baseValidation.passed && sensorsReady,
      statusText:
        baseValidation.passed && !sensorsReady
          ? !mountedProbes['probe-temp'] || !mountedProbes['probe-vib']
            ? 'Mount Temp + Vib Probes'
            : 'Wire Temp + Vib to PLC'
          : baseValidation.statusText,
    }),
    [baseValidation, sensorsReady, mountedProbes]
  );

  useEffect(() => {
    if (validation.passed) markComplete(lab.missions[activeMission].id);
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  const mountProbe = useCallback((itemId: string) => {
    labAudio.snap();
    setMountedProbes((prev) => ({ ...prev, [itemId]: true }));
    if (itemId === 'aux-cool') {
      setState((p) => ({ ...p, auxCoolantOn: true }));
    }
    setSelectedItemId(itemId);
    if (itemId in ASSET_INFO) {
      setSelectedAsset(itemId as AssetId);
    }
  }, []);

  const toggleProbeMounted = useCallback((itemId: string) => {
    labAudio.snap();
    setMountedProbes((prev) => {
      const next = !prev[itemId];
      if (itemId === 'aux-cool' && !next) {
        setState((p) => ({ ...p, auxCoolantOn: false }));
      }
      return { ...prev, [itemId]: next };
    });
    setSelectedItemId(itemId);
    if (itemId in ASSET_INFO) {
      setSelectedAsset(itemId as AssetId);
    }
  }, []);

  const handleToggleAuxCool = () => {
    if (!mountedProbes['aux-cool']) {
      labAudio.alert();
      mountProbe('aux-cool');
      return;
    }
    if (!coolWired) {
      labAudio.alert();
      return;
    }
    labAudio.toggle(!state.auxCoolantOn);
    setState((p) => ({ ...p, auxCoolantOn: !p.auxCoolantOn }));
  };

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(INITIAL_TWIN_STATE);
    setMountedProbes({
      'probe-temp': false,
      'probe-vib': false,
      'probe-amp': false,
      'aux-cool': false,
    });
    setSelectedAsset('motor');
    wiring.resetWires();
    setStepIdx(0);
  }, [wiring]);

  const mountedCounts = useMemo<Record<string, number>>(
    () => ({
      'probe-temp': mountedProbes['probe-temp'] ? 1 : 0,
      'probe-vib': mountedProbes['probe-vib'] ? 1 : 0,
      'probe-amp': mountedProbes['probe-amp'] ? 1 : 0,
      'aux-cool': mountedProbes['aux-cool'] ? 1 : 0,
    }),
    [mountedProbes]
  );

  const guidedSteps = useMemo(
    () => [
      {
        title: 'Mount Diagnostic Sensors',
        instruction: 'Drag Thermal Probe and RMS Vibration Sensor onto the drive motor, or click their dashed sockets directly in 3D.',
        why: 'Digital twins require calibrated physical telemetry before fault detection and PLC alarms function.',
        hint: 'Click the dashed boxes above the drive motor housing or use Place on Bench.',
        expectedOutcome: 'Both probes attach to the motor and show LIVE telemetry instead of NO SIG.',
        completed: mountedProbes['probe-temp'] && mountedProbes['probe-vib'],
      },
      {
        title: 'Verify PLC Analog & Control Bus',
        instruction: 'Confirm TMP AI → AI0, VIB AI → AI1, AMP AI → AI2, and COOL DO → PUMP IN are wired in the Wiring tab.',
        why: 'If any PLC signal wire drops open, the corresponding sensor reads NO SIG and Aux Cooling cannot start.',
        hint: 'Click Auto-Wire PLC Bus if any terminal link is open.',
        expectedOutcome: '4/4 PLC telemetry and coolant control links active.',
        completed: tmpWired && vibWired && ampWired && coolWired,
      },
      {
        title: 'Start Production Cell & Ramp Speed',
        instruction: 'Click Start Production Cell and set Conveyor Speed near 75% to reach ≥ 120 units/hr.',
        why: 'Balances line throughput against thermal (< 68°C) and vibration (< 3.5 mm/s) envelopes.',
        hint: 'Drag the Conveyor Speed slider to 75–85%.',
        expectedOutcome: 'Stack light glows green, pallets move, and throughput reads ≥ 120 u/h.',
        completed: state.running && state.throughputUph >= 120,
      },
      {
        title: 'Verify Healthy Cell Telemetry',
        instruction: 'Confirm Temperature < 68°C and RMS Vibration < 3.5 mm/s in the charts and telemetry bar.',
        why: 'Establishes a verified baseline before running Bearing Fault or Dual Fault recovery drills.',
        hint: 'Mount the Aux Cooling Pump and toggle it ON if temperature trends high.',
        expectedOutcome: 'Mission status turns VERIFIED.',
        completed: validation.passed,
      },
    ],
    [mountedProbes, tmpWired, vibWired, ampWired, coolWired, state.running, state.throughputUph, validation.passed]
  );

  const safeStepIdx = Math.min(stepIdx, guidedSteps.length - 1);
  const curStep = guidedSteps[safeStepIdx];

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;
    const mats = makeStudioMaterials();

    // Bright studio floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 44),
      new THREE.MeshStandardMaterial({
        map: createLabFloorGridTexture(renderer),
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Hazard stripe apron & light industrial concrete pad
    const hazTex = createHazardStripeTexture();
    hazTex.repeat.set(10, 1);
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(11.2, 0.04, 5.8),
      new THREE.MeshStandardMaterial({ map: hazTex, roughness: 0.65 })
    );
    apron.position.y = 0.02;
    apron.receiveShadow = true;
    scene.add(apron);

    const innerPad = new THREE.Mesh(
      new THREE.BoxGeometry(10.7, 0.05, 5.3),
      new THREE.MeshStandardMaterial({ color: 0xe3e7ef, roughness: 0.82, metalness: 0.05 })
    );
    innerPad.position.y = 0.03;
    innerPad.receiveShadow = true;
    scene.add(innerPad);

    // Safety guard rail along rear cell perimeter
    const railGroup = new THREE.Group();
    const postGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.95, 10);
    for (const rx of [-5.1, -2.5, 0, 2.5, 5.1]) {
      const post = new THREE.Mesh(postGeo, mats.yellow);
      post.position.set(rx, 0.5, -2.42);
      post.castShadow = true;
      railGroup.add(post);
    }
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.07, 0.07), mats.yellow);
    topRail.position.set(0, 0.92, -2.42);
    railGroup.add(topRail);
    const midRail = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.05, 0.05), mats.yellow);
    midRail.position.set(0, 0.52, -2.42);
    railGroup.add(midRail);
    scene.add(railGroup);

    const pickables: THREE.Object3D[] = [];
    const tagAsset = (obj: THREE.Object3D, assetId: AssetId) => {
      obj.userData.assetId = assetId;
      pickables.push(obj);
    };

    // Conveyor assembly
    const conv = new THREE.Group();
    conv.position.set(0, 0.05, 0.55);
    conv.add(createContactShadow(4.5, 0.16));
    for (const lx of [-3.6, -1.2, 1.2, 3.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 1.4), mats.darkAnodized);
      leg.position.set(lx, 0.425, 0);
      leg.castShadow = true;
      tagAsset(leg, 'conveyor');
      conv.add(leg);
    }
    const beltBed = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 1.25), mats.rubber);
    beltBed.position.y = 0.9;
    beltBed.receiveShadow = true;
    tagAsset(beltBed, 'conveyor');
    conv.add(beltBed);
    for (const rz of [-0.66, 0.66]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 0.08), mats.yellow);
      rail.position.set(0, 0.94, rz);
      tagAsset(rail, 'conveyor');
      conv.add(rail);
    }

    const pallets: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.26, 0.62), mats.chrome);
      p.position.set(-3.4 + i * 1.7, 1.11, 0);
      p.castShadow = true;
      tagAsset(p, 'conveyor');
      conv.add(p);
      pallets.push(p);
    }
    scene.add(conv);

    // 3-phase drive motor
    const motorGroup = new THREE.Group();
    motorGroup.position.set(-3.2, 0.95, 1.65);
    const motorBodyMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.4,
      metalness: 0.68,
    });
    const motorCan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 24), motorBodyMat);
    motorCan.rotation.z = Math.PI / 2;
    motorCan.castShadow = true;
    tagAsset(motorCan, 'motor');
    motorGroup.add(motorCan);
    // Pedestal base under motor
    const motorFoot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.72), mats.darkAnodized);
    motorFoot.position.y = -0.62;
    motorFoot.castShadow = true;
    tagAsset(motorFoot, 'motor');
    motorGroup.add(motorFoot);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 16), mats.chrome);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, -0.55);
    motorGroup.add(shaft);
    const rotorFin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.08), mats.yellow);
    rotorFin.position.set(0.55, 0, 0);
    motorGroup.add(rotorFin);
    scene.add(motorGroup);

    // Stamping Press
    const press = new THREE.Group();
    press.position.set(0, 0.05, -0.75);
    press.add(createContactShadow(1.6, 0.18));
    const pressFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.1, 1.4), mats.darkAnodized);
    pressFrame.position.y = 1.55;
    pressFrame.castShadow = true;
    tagAsset(pressFrame, 'press');
    press.add(pressFrame);
    const pressAccent = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.22, 1.48), mats.yellow);
    pressAccent.position.y = 2.95;
    press.add(pressAccent);
    const ram = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.75), mats.chrome);
    ram.position.set(0, 1.9, 0.75);
    ram.castShadow = true;
    tagAsset(ram, 'press');
    press.add(ram);
    scene.add(press);

    // Transfer Robot Arm (cell accent)
    const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.85, 20), mats.yellow);
    armBase.position.set(2.8, 0.48, -0.85);
    armBase.castShadow = true;
    scene.add(armBase);
    const armYaw = new THREE.Group();
    armYaw.position.set(2.8, 0.92, -0.85);
    const armSeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.35, 0.24), mats.chrome);
    armSeg.position.set(0, 0.68, 0);
    armSeg.rotation.x = 0.35;
    armSeg.castShadow = true;
    armYaw.add(armSeg);
    scene.add(armYaw);

    // HMI & PLC Cabinet
    const cab = new THREE.Group();
    cab.position.set(-4.35, 0.05, -0.9);
    const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.15, 0.85), mats.offWhite);
    cabBody.position.y = 1.075;
    cabBody.castShadow = true;
    tagAsset(cabBody, 'hmi');
    cab.add(cabBody);
    const hmiScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.48, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.65 })
    );
    hmiScreen.position.set(0, 1.45, 0.43);
    tagAsset(hmiScreen, 'hmi');
    cab.add(hmiScreen);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 12), mats.chrome);
    pole.position.y = 2.4;
    cab.add(pole);

    const lampRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xdc2626, emissiveIntensity: 0 });
    const lampYelMat = new THREE.MeshStandardMaterial({ color: 0xf2b705, emissive: 0xf2b705, emissiveIntensity: 0 });
    const lampGrnMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x16a34a, emissiveIntensity: 0 });
    const rL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), lampRedMat);
    rL.position.y = 2.95;
    cab.add(rL);
    const yL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), lampYelMat);
    yL.position.y = 2.77;
    cab.add(yL);
    const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), lampGrnMat);
    gL.position.y = 2.59;
    cab.add(gL);
    scene.add(cab);

    // ─── MOUNTABLE 3D DIAGNOSTIC PROBES & AUX COOLING PUMP ───

    // 1. Thermal Probe on top of Drive Motor
    const tempProbeGroup = new THREE.Group();
    tempProbeGroup.position.set(...PROBE_POSITIONS['probe-temp']);
    const tpStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 12), mats.chrome);
    tpStem.position.y = -0.02;
    tempProbeGroup.add(tpStem);
    const tpHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 })
    );
    tpHead.position.y = 0.15;
    tpHead.castShadow = true;
    tagAsset(tpHead, 'probe-temp');
    tempProbeGroup.add(tpHead);
    const tpLedMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x16a34a, emissiveIntensity: 1.0 });
    const tpLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), tpLedMat);
    tpLed.position.set(0, 0.26, 0);
    tempProbeGroup.add(tpLed);
    scene.add(tempProbeGroup);

    // 2. RMS Vibration Sensor bolted to motor bearing flange
    const vibProbeGroup = new THREE.Group();
    vibProbeGroup.position.set(...PROBE_POSITIONS['probe-vib']);
    const vpBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.14, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32, metalness: 0.4 })
    );
    vpBody.rotation.z = Math.PI / 2;
    vpBody.castShadow = true;
    tagAsset(vpBody, 'probe-vib');
    vibProbeGroup.add(vpBody);
    const vpLedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.0 });
    const vpLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), vpLedMat);
    vpLed.position.set(0.12, 0.08, 0);
    vibProbeGroup.add(vpLed);
    scene.add(vibProbeGroup);

    // 3. Current Clamp around motor power conduit
    const conduit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 2.2, 10),
      mats.greyMatte
    );
    conduit.position.set(-4.05, 0.12, 0.35);
    conduit.rotation.x = Math.PI / 2;
    scene.add(conduit);

    const ampProbeGroup = new THREE.Group();
    ampProbeGroup.position.set(...PROBE_POSITIONS['probe-amp']);
    const apRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 10, 20), mats.yellow);
    apRing.position.y = -0.35;
    tagAsset(apRing, 'probe-amp');
    ampProbeGroup.add(apRing);
    const apBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.22), mats.yellow);
    apBox.position.y = -0.05;
    apBox.castShadow = true;
    tagAsset(apBox, 'probe-amp');
    ampProbeGroup.add(apBox);
    const apLedMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x16a34a, emissiveIntensity: 1.0 });
    const apLed = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), apLedMat);
    apLed.position.set(0, 0.16, 0.06);
    ampProbeGroup.add(apLed);
    scene.add(ampProbeGroup);

    // 4. Auxiliary Cooling Pump Unit (skid + radiator + spinning fan + coolant pipes)
    const coolGroup = new THREE.Group();
    coolGroup.position.set(...PROBE_POSITIONS['aux-cool']);
    coolGroup.add(createContactShadow(0.95, 0.16));
    const coolSkid = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.14, 0.95), mats.darkAnodized);
    coolSkid.position.y = -0.52;
    coolSkid.castShadow = true;
    tagAsset(coolSkid, 'aux-cool');
    coolGroup.add(coolSkid);
    const coolTank = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.82, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.35 })
    );
    coolTank.position.y = -0.04;
    coolTank.castShadow = true;
    tagAsset(coolTank, 'aux-cool');
    coolGroup.add(coolTank);
    const coolFanHub = new THREE.Group();
    coolFanHub.position.set(0, 0, 0.4);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.035), mats.offWhite);
      blade.rotation.z = (i * Math.PI) / 4;
      coolFanHub.add(blade);
    }
    coolGroup.add(coolFanHub);
    const coolLedMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.15 });
    const coolBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), coolLedMat);
    coolBeacon.position.set(0.36, 0.45, 0);
    coolGroup.add(coolBeacon);
    scene.add(coolGroup);

    // Coolant pipe linking pump to rear press header
    const coolantPipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.85, 0.65, 1.3),
      new THREE.Vector3(2.1, 0.25, 0.45),
      new THREE.Vector3(1.1, 0.45, -0.75),
    ]);
    const coolantPipe = new THREE.Mesh(
      new THREE.TubeGeometry(coolantPipeCurve, 22, 0.048, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.32, metalness: 0.35 })
    );
    scene.add(coolantPipe);

    // 3D PLC signal harnesses connecting mounted probes -> HMI Cabinet
    const makeSignalTube = (from: [number, number, number], to: [number, number, number], hex: number) => {
      const mid: [number, number, number] = [
        (from[0] + to[0]) * 0.5,
        Math.max(from[1], to[1]) + 0.35,
        (from[2] + to[2]) * 0.5,
      ];
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(...from),
        new THREE.Vector3(...mid),
        new THREE.Vector3(...to),
      ]);
      const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.4, metalness: 0.25 });
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.024, 6, false), mat);
      scene.add(mesh);
      return { mesh, mat };
    };
    const cableTmp = makeSignalTube([-3.2, 1.62, 1.65], [-4.35, 1.15, -0.5], 0xdc2626);
    const cableVib = makeSignalTube([-2.58, 1.18, 1.65], [-4.22, 1.0, -0.5], 0x0284c7);
    const cableAmp = makeSignalTube([-4.05, 0.85, 0.35], [-4.35, 0.88, -0.5], 0xd99e00);

    // Wireframe drop sockets for unmounted inventory items
    const socketWires: Record<string, THREE.LineSegments> = {};
    const socketHits: Record<string, THREE.Mesh> = {};
    const addSocket = (id: string, size: [number, number, number]) => {
      const [x, y, z] = PROBE_POSITIONS[id];
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)),
        new THREE.LineBasicMaterial({ color: 0x0e7c86, transparent: true, opacity: 0.9 })
      );
      wire.position.set(x, y, z);
      scene.add(wire);
      socketWires[id] = wire;

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(size[0] + 0.22, size[1] + 0.22, size[2] + 0.22),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, y, z);
      hit.userData.socketItemId = id;
      scene.add(hit);
      socketHits[id] = hit;
      pickables.push(hit);
    };

    addSocket('probe-temp', [0.46, 0.42, 0.42]);
    addSocket('probe-vib', [0.42, 0.38, 0.4]);
    addSocket('probe-amp', [0.48, 0.72, 0.42]);
    addSocket('aux-cool', [1.35, 1.18, 1.0]);

    // Selection ring on floor
    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.8, 36),
      new THREE.MeshBasicMaterial({ color: 0x0e7c86, side: THREE.DoubleSide })
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.065;
    scene.add(selRing);

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const hits = raycaster.intersectObjects(pickables, false);
        const hit = hits.find((h: THREE.Intersection) => h.object.visible);
        if (!hit) return;
        const socketId = hit.object.userData.socketItemId as string | undefined;
        if (socketId) {
          mountProbe(socketId);
          return;
        }
        const assetId = hit.object.userData.assetId as AssetId | undefined;
        if (assetId) {
          labAudio.click();
          setSelectedAsset(assetId);
          if (
            assetId === 'probe-temp' ||
            assetId === 'probe-vib' ||
            assetId === 'probe-amp' ||
            assetId === 'aux-cool'
          ) {
            setSelectedItemId(assetId);
          }
        }
      },
      update: (dt: number, elapsed: number) => {
        const s = stateRef.current;
        const m = mountedRef.current;
        const w = wiresLiveRef.current;
        const lvl = statusRef.current;
        const active = s.running && !s.breakerTripped;
        const speed = active ? (s.beltSpeedPct / 100) * 2.4 : 0;

        pallets.forEach((p) => {
          p.position.x += speed * dt;
          if (p.position.x > 3.9) p.position.x = -3.9;
        });

        if (active) {
          ram.position.y = 1.68 + Math.sin(elapsed * (1.8 + (s.beltSpeedPct / 100) * 2.6)) * 0.42;
          armYaw.rotation.y = Math.sin(elapsed * 1.4) * 0.65;
          rotorFin.rotation.x += dt * (4 + (s.beltSpeedPct / 100) * 14);
        }

        const shake = active ? Math.max(0, (s.vibrationMmS - 2.0) * 0.012) : 0;
        motorGroup.position.x = -3.2 + Math.sin(elapsed * 48) * shake;
        motorGroup.position.y = 0.95 + Math.cos(elapsed * 55) * shake;

        const heatRatio = Math.max(0, Math.min(1, (s.tempC - 55) / 40));
        motorBodyMat.emissive.setHex(0xdc2626);
        motorBodyMat.emissiveIntensity = heatRatio * 1.25;

        // Mounted probes & wireframe sockets
        tempProbeGroup.visible = m['probe-temp'];
        vibProbeGroup.visible = m['probe-vib'];
        ampProbeGroup.visible = m['probe-amp'];
        coolGroup.visible = m['aux-cool'];
        coolantPipe.visible = m['aux-cool'];

        Object.entries(socketWires).forEach(([id, wire]) => {
          wire.visible = !m[id];
          socketHits[id].visible = !m[id];
        });

        // Signal cables follow both mounted + wired state
        cableTmp.mesh.visible = m['probe-temp'];
        cableTmp.mat.color.setHex(w.tmpWired ? 0xdc2626 : 0xcbd5e1);
        cableVib.mesh.visible = m['probe-vib'];
        cableVib.mat.color.setHex(w.vibWired ? 0x0284c7 : 0xcbd5e1);
        cableAmp.mesh.visible = m['probe-amp'];
        cableAmp.mat.color.setHex(w.ampWired ? 0xd99e00 : 0xcbd5e1);

        tpLedMat.color.setHex(w.tmpWired ? 0x16a34a : 0x9ca3af);
        tpLedMat.emissive.setHex(w.tmpWired ? 0x16a34a : 0x374151);
        vpLedMat.color.setHex(w.vibWired ? 0x38bdf8 : 0x9ca3af);
        vpLedMat.emissive.setHex(w.vibWired ? 0x0284c7 : 0x374151);
        apLedMat.color.setHex(w.ampWired ? 0x16a34a : 0x9ca3af);
        apLedMat.emissive.setHex(w.ampWired ? 0x16a34a : 0x374151);

        const coolingSpin = s.auxCoolantOn && m['aux-cool'] && w.coolWired;
        if (coolingSpin) {
          coolFanHub.rotation.z += dt * 11;
        }
        coolLedMat.color.setHex(coolingSpin ? 0x0ea5e9 : 0x94a3b8);
        coolLedMat.emissiveIntensity = coolingSpin ? 1.5 : 0.1;

        // Selection ring placement
        const ringInfo = ASSET_RING_POS[selectedAssetRef.current];
        if (ringInfo) {
          selRing.position.set(ringInfo.x, 0.065, ringInfo.z);
          selRing.scale.set(ringInfo.scale, ringInfo.scale, 1);
          selRing.visible = true;
        }

        // Stack light
        lampRedMat.emissiveIntensity = lvl === 'fault' ? 2.1 : 0;
        lampYelMat.emissiveIntensity = lvl === 'warning' ? 2.0 : 0;
        lampGrnMat.emissiveIntensity = lvl === 'nominal' ? 1.9 : 0;
      },
    };
  }, [mountProbe]);

  const allPlcWired = tmpWired && vibWired && ampWired && coolWired;
  const selectedIsProbe =
    selectedAsset === 'probe-temp' ||
    selectedAsset === 'probe-vib' ||
    selectedAsset === 'probe-amp' ||
    selectedAsset === 'aux-cool';

  const inspector = (
    <div className="space-y-2">
      <button
        onClick={() => {
          labAudio.snap();
          wiring.resetWires();
        }}
        className={`w-full py-1.5 px-2.5 rounded-[4px] border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
          allPlcWired
            ? 'bg-[#eef6f1] border-[#b7dac5] text-[#1b7f4b]'
            : 'bg-[#f4f6f8] border-[#c8ced8] text-[#14171d] hover:border-[#0e7c86] hover:text-[#0e7c86]'
        }`}
      >
        <Cable className="w-3.5 h-3.5" />
        <span>{allPlcWired ? 'PLC Bus Wired (4/4)' : 'Auto-Wire PLC Bus'}</span>
      </button>

      <InspectorSection
        title="Production Cell Controls"
        badge={state.running ? 'RUNNING' : 'STOPPED'}
        defaultOpen
      >
        <button
          onClick={() => {
            labAudio.toggle(!state.running);
            setState((p) => ({ ...p, running: !p.running }));
          }}
          className={`w-full py-2 rounded-[4px] text-[11px] font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors ${
            state.running
              ? 'bg-[#14171d] text-white hover:bg-[#232833]'
              : 'bg-[#0e7c86] hover:bg-[#0b6770] text-white'
          }`}
        >
          {state.running ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{state.running ? 'Stop Production Cell' : 'Start Production Cell'}</span>
        </button>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="font-medium text-[#14171d]">Conveyor Speed</span>
            <span className="font-mono-tech tabular-nums text-[#0e7c86]">{state.beltSpeedPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={state.beltSpeedPct}
            onChange={(e) => setState((p) => ({ ...p, beltSpeedPct: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="font-medium text-[#14171d]">Load Torque</span>
            <span className="font-mono-tech tabular-nums text-[#4e5563]">{state.loadTorquePct}%</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={state.loadTorquePct}
            onChange={(e) => setState((p) => ({ ...p, loadTorquePct: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>
        <button
          onClick={handleToggleAuxCool}
          className={`w-full py-1.5 rounded-[4px] text-[11px] font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            state.auxCoolantOn && coolReady
              ? 'bg-[#0e7c86] border-[#0e7c86] text-white'
              : 'bg-[#f4f6f8] border-[#d8dce3] text-[#14171d] hover:border-[#0e7c86]'
          }`}
        >
          <Snowflake className="w-3.5 h-3.5" />
          <span>
            {!mountedProbes['aux-cool']
              ? 'Mount Aux Cooling Pump'
              : !coolWired
              ? 'Aux Cooling (Wire COOL DO)'
              : state.auxCoolantOn
              ? 'Auxiliary Cooling: ACTIVE'
              : 'Auxiliary Cooling: STANDBY'}
          </span>
        </button>
      </InspectorSection>

      <InspectorSection
        title="Inspect Equipment"
        badge={ASSET_INFO[selectedAsset].label}
        defaultOpen
      >
        <div className="grid grid-cols-2 gap-1">
          {(['motor', 'conveyor', 'press', 'hmi'] as AssetId[]).map((aid) => (
            <button
              key={aid}
              onClick={() => setSelectedAsset(aid)}
              className={`px-2 py-1 rounded-[3px] text-[10.5px] font-medium border text-left cursor-pointer transition-colors ${
                selectedAsset === aid
                  ? 'bg-[#edf6f7] border-[#0e7c86] text-[#14171d] font-semibold'
                  : 'bg-[#fafbfc] border-[#e3e6ec] text-[#4e5563] hover:text-[#14171d] hover:border-[#c8ced8]'
              }`}
            >
              {ASSET_INFO[aid].label}
            </button>
          ))}
        </div>
        <div className="px-2 py-1.5 rounded-[3px] bg-[#f7f8fa] border border-[#e3e6ec] text-[10px] font-mono-tech text-[#14171d] flex items-center justify-between gap-2">
          <div className="min-w-0 truncate">
            <span className="font-semibold">{ASSET_INFO[selectedAsset].label}</span> ·{' '}
            <span className="text-[#737b8b]">{ASSET_INFO[selectedAsset].spec}</span>
          </div>
          <span
            className={`shrink-0 font-semibold ${
              statusLevel === 'fault'
                ? 'text-[#c23030]'
                : statusLevel === 'warning'
                ? 'text-[#b45309]'
                : statusLevel === 'nominal'
                ? 'text-[#1b7f4b]'
                : 'text-[#737b8b]'
            }`}
          >
            {statusLevel.toUpperCase()}
          </span>
        </div>
        {selectedIsProbe && mountedProbes[selectedAsset] && (
          <button
            onClick={() => toggleProbeMounted(selectedAsset)}
            className="w-full py-1 px-2 rounded-[3px] border border-[#e7baba] bg-[#fdf2f2] text-[#c23030] text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:bg-[#fae4e4]"
          >
            <Trash2 className="w-3 h-3" />
            <span>Unmount {ASSET_INFO[selectedAsset].label}</span>
          </button>
        )}
      </InspectorSection>

      <InspectorSection
        title="Installed Sensors & Cooling"
        badge={`${TWIN_INVENTORY.filter((i) => mountedProbes[i.id]).length}/${TWIN_INVENTORY.length}`}
        defaultOpen={false}
      >
        <div className="grid grid-cols-2 gap-1">
          {TWIN_INVENTORY.map((item) => {
            const isIn = mountedProbes[item.id];
            return (
              <button
                key={item.id}
                onClick={() => toggleProbeMounted(item.id)}
                className={`px-2 py-1 rounded-[3px] border text-[10px] font-mono-tech flex items-center justify-between gap-1 cursor-pointer ${
                  isIn
                    ? 'bg-white border-[#d8dce3] text-[#14171d]'
                    : 'bg-[#f4f6f8] border-dashed border-[#c8ced8] text-[#737b8b]'
                }`}
              >
                <span className="truncate">{item.name.replace('Sensor', '').replace('Pump', '')}</span>
                <span className={isIn ? 'text-[#1b7f4b] font-semibold' : 'text-[#b45309]'}>
                  {isIn ? 'IN' : 'OUT'}
                </span>
              </button>
            );
          })}
        </div>
      </InspectorSection>

      <InspectorSection
        title="Fault Injection & Recovery"
        badge={state.faultBearing || state.faultCoolant || state.faultOverload ? 'FAULT' : 'OK'}
        defaultOpen={false}
      >
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              labAudio.alert();
              setState((p) => ({ ...p, faultBearing: true, hadBearingFault: true }));
            }}
            className="py-1.5 px-2 rounded-[3px] border border-[#e7d4b3] bg-[#faf7f0] text-[#92620a] hover:bg-[#f5eee0] text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer"
          >
            <AlertTriangle className="w-3 h-3" /> Bearing Fault
          </button>
          <button
            onClick={() => {
              labAudio.alert();
              setState((p) => ({
                ...p,
                faultCoolant: true,
                faultOverload: true,
                hadDualFault: true,
              }));
            }}
            className="py-1.5 px-2 rounded-[3px] border border-[#e7baba] bg-[#fdf2f2] text-[#c23030] hover:bg-[#fae4e4] text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer"
          >
            <AlertTriangle className="w-3 h-3" /> Dual Fault
          </button>
        </div>
        <button
          onClick={() => {
            labAudio.snap();
            setState((p) => ({ ...p, faultBearing: false }));
          }}
          className="w-full py-1.5 px-2.5 rounded-[4px] border border-[#d8dce3] bg-white text-[#14171d] hover:border-[#0e7c86] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5 text-[#4e5563]" />
          <span>Lubricate Bearing &amp; Restore</span>
        </button>
        <button
          onClick={() => {
            labAudio.snap();
            setState((p) => ({
              ...p,
              faultCoolant: false,
              faultOverload: false,
              breakerTripped: false,
              coolantOn: true,
            }));
          }}
          className="w-full py-1.5 px-2.5 rounded-[4px] border border-[#c8ced8] bg-[#f4f6f8] text-[#14171d] hover:border-[#1b7f4b] hover:text-[#1b7f4b] text-[11px] font-medium cursor-pointer"
        >
          Clear Jam, Restore Coolant &amp; Reset
        </button>
        <p className="text-[10px] text-[#737b8b] leading-snug">
          Click any 3D machine or dashed probe socket to inspect or mount directly.
        </p>
      </InspectorSection>
    </div>
  );

  const bottomPanel = (
    <div className="h-full grid grid-cols-1 md:grid-cols-2 gap-2.5 p-2 bg-[#f7f8fa]">
      <SparkChart
        title={tmpLive ? 'Thermal Condition' : 'Thermal Condition (NO SIGNAL)'}
        unit="°C"
        min={20}
        max={105}
        height={60}
        threshold={{ value: 68, label: 'WARN 68°C', color: '#b45309' }}
        series={[{ label: 'TEMP', color: '#c23030', values: tmpLive ? state.tempHist : state.tempHist.map(() => 20) }]}
      />
      <SparkChart
        title={vibLive ? 'RMS Bearing Vibration' : 'RMS Bearing Vibration (NO SIGNAL)'}
        unit="mm/s"
        min={0}
        max={8}
        height={60}
        threshold={{ value: 3.5, label: 'ISO 3.5', color: '#c23030' }}
        series={[{ label: 'VIB', color: '#0e7c86', values: vibLive ? state.vibHist : state.vibHist.map(() => 0) }]}
      />
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#0e7c86"
      mode={mode}
      onModeChange={setMode}
      inventory={TWIN_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={mountProbe}
      pins={TWIN_PINS}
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
      }}
      telemetry={telemetry}
      alerts={alerts}
      missionPassed={validation.passed}
      missionStatusText={validation.statusText}
      onReset={handleReset}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="Thermal & Vibration"
      bottomPanelHeight={128}
      bottomPanelDefaultOpen
      viewport={
        <SharedViewport
          cameraPos={[1.4, 5.8, 9.8]}
          cameraTarget={[0, 1.0, 0]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={11}
        />
      }
    />
  );
}
