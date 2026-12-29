import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Lock, Unlock, Activity, Plus } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SparkChart } from '../../components/SparkChart';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createContactShadow,
  createExteriorLawnTexture,
  createMarbleCounterTexture,
  createPlasterWallTexture,
  createTileFloorTexture,
  createWoodFloorTexture,
  createWovenRugTexture,
} from '../../core/threeUtils';
import type { LabAlert } from '../../core/types';
import type { InventoryItem, TerminalPin, WorkshopMode } from '../../workshop/types';
import { useTerminalWiring } from '../../workshop/useTerminalWiring';
import {
  computeHomeWatts,
  getSmartHomeTelemetry,
  INITIAL_SMART_HOME_STATE,
  validateSmartHomeMission,
  type AccessMode,
  type AutomationRule,
  type SmartHomeState,
} from './simulation';

const HOME_INVENTORY: InventoryItem[] = [
  {
    id: 'dev-motion',
    name: 'PIR Motion Sensor',
    sku: 'SH-PIR',
    category: 'Sensors',
    spec: 'Living Room · 120° FOV',
    whyNeeded: 'Triggers occupancy lighting rules when movement is detected.',
    acceptsSockets: ['living-wall'],
    accentColor: '#0e7c86',
  },
  {
    id: 'dev-lock',
    name: 'Smart Door Lock',
    sku: 'SH-LOCK',
    category: 'Security',
    spec: 'Deadbolt · Zigbee',
    whyNeeded: 'Secures the entryway automatically when Away Mode engages.',
    acceptsSockets: ['entry-door'],
    accentColor: '#1b7f4b',
  },
  {
    id: 'dev-living',
    name: 'Living Pendant Light',
    sku: 'SH-L1',
    category: 'Lighting',
    spec: '55 W · Zone A',
    whyNeeded: 'Automated by the PIR occupancy rule.',
    acceptsSockets: ['ceil-living'],
    accentColor: '#c5960a',
  },
  {
    id: 'dev-kitchen',
    name: 'Kitchen Task Light',
    sku: 'SH-L2',
    category: 'Lighting',
    spec: '65 W · Zone B',
    whyNeeded: 'Primary kitchen illumination, shut off during Away lockdown.',
    acceptsSockets: ['ceil-kitch'],
    accentColor: '#b45309',
  },
  {
    id: 'dev-bedroom',
    name: 'Bedroom Ceiling Light',
    sku: 'SH-L3',
    category: 'Lighting',
    spec: '45 W · Zone C',
    whyNeeded: 'Rest-zone lighting included in eco power checks.',
    acceptsSockets: ['ceil-bed'],
    accentColor: '#4e6478',
  },
  {
    id: 'dev-fan',
    name: 'Ceiling Fan',
    sku: 'SH-FAN',
    category: 'Climate & Loads',
    spec: '75 W · Variable',
    whyNeeded: 'Assists HVAC circulation when indoor temperature rises.',
    acceptsSockets: ['ceil-living'],
    accentColor: '#5a6270',
  },
  {
    id: 'dev-hvac',
    name: 'Split AC Unit',
    sku: 'SH-AC',
    category: 'Climate & Loads',
    spec: '1150 W · Inverter',
    whyNeeded: 'High-draw cooling unit controlled by thermal threshold rules.',
    acceptsSockets: ['living-wall'],
    accentColor: '#0e7c86',
  },
  {
    id: 'dev-oven',
    name: 'Built-In Smart Oven',
    sku: 'SH-OVN',
    category: 'Climate & Loads',
    spec: '1800 W · Peak Load',
    whyNeeded: 'Demonstrates peak load warnings and eco lockdown shedding.',
    acceptsSockets: ['kitch-bay'],
    accentColor: '#c2410c',
  },
];

const INITIAL_PLACED: Record<string, boolean> = {
  'dev-motion': true,
  'dev-lock': true,
  'dev-living': true,
  'dev-kitchen': true,
  'dev-bedroom': true,
  'dev-fan': true,
  'dev-hvac': true,
  'dev-oven': true,
};

const HOME_PINS: TerminalPin[] = [
  { id: 'HUB_5V', componentId: 'Smart Hub', label: 'HUB 5V', kind: 'vcc_5v', voltage: 5, position: [0, 0, 0], color: 0xc23030, cssColor: '#c23030' },
  { id: 'HUB_GND', componentId: 'Smart Hub', label: 'HUB GND', kind: 'gnd', voltage: 0, position: [0, 0, 0], color: 0x2563eb, cssColor: '#2563eb' },
  { id: 'PIR_SIG', componentId: 'PIR Sensor', label: 'PIR SIG', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0x0e7c86, cssColor: '#0e7c86' },
  { id: 'HUB_IN1', componentId: 'Smart Hub', label: 'IN1 (PIR)', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x1b7f4b, cssColor: '#1b7f4b' },
  { id: 'HUB_RLY1', componentId: 'Smart Hub', label: 'RLY1 OUT', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0x0e7c86, cssColor: '#0e7c86' },
  { id: 'LIGHT_IN', componentId: 'Living Light', label: 'LIGHT IN', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x1b7f4b, cssColor: '#1b7f4b' },
  { id: 'HUB_RLY2', componentId: 'Smart Hub', label: 'RLY2 OUT', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0x0e7c86, cssColor: '#0e7c86' },
  { id: 'HVAC_IN', componentId: 'HVAC Unit', label: 'HVAC IN', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x1b7f4b, cssColor: '#1b7f4b' },
  { id: 'HUB_RLY3', componentId: 'Smart Hub', label: 'RLY3 OUT', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0x0e7c86, cssColor: '#0e7c86' },
  { id: 'LOCK_IN', componentId: 'Smart Lock', label: 'LOCK IN', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x1b7f4b, cssColor: '#1b7f4b' },
];

const HOME_DEFAULT_PAIRS: [string, string][] = [
  ['PIR_SIG', 'HUB_IN1'],
  ['HUB_RLY1', 'LIGHT_IN'],
  ['HUB_RLY2', 'HVAC_IN'],
  ['HUB_RLY3', 'LOCK_IN'],
];

function createSmartHubScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#182026';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#0e7c86';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('HOME HUB', 22, 36);
  ctx.fillStyle = '#2dd4bf';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('23.5°', 22, 86);
  ctx.fillStyle = '#64748b';
  ctx.font = '13px monospace';
  ctx.fillText('ZIGBEE · ONLINE', 22, 118);
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(214, 30, 6, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 180;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ebe8e1';
  ctx.fillRect(0, 0, 256, 180);
  ctx.fillStyle = '#c4a882';
  ctx.beginPath();
  ctx.arc(92, 92, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4e6478';
  ctx.fillRect(118, 52, 82, 82);
  ctx.fillStyle = '#2b303a';
  ctx.fillRect(46, 118, 128, 3);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addFramedWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  rotY: number
) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.42, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.58,
  });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.65 });

  // Backing recess pane
  const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, height - 0.12, 0.04), glassMat);
  g.add(glass);

  // Outer perimeter frame
  const t = 0.06;
  const d = 0.22;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, t, d), frameMat);
  top.position.y = height / 2 - t / 2;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(width, t, d), frameMat);
  bot.position.y = -height / 2 + t / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(t, height, d), frameMat);
  left.position.x = -width / 2 + t / 2;
  const right = new THREE.Mesh(new THREE.BoxGeometry(t, height, d), frameMat);
  right.position.x = width / 2 - t / 2;
  // Center vertical mullion
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.035, height - t, 0.08), frameMat);
  // Window sill projecting inward slightly
  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.05, 0.28), sillMat);
  sill.position.y = -height / 2 - 0.025;
  sill.castShadow = true;

  g.add(top, bot, left, right, mullion, sill);
  parent.add(g);
}

export function SmartHomeLabView() {
  const lab = getLabById('smart-home');
  const activeMission = useLabStore((s) => s.activeMissions['smart-home'] ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('dev-motion');
  const [placed, setPlaced] = useState<Record<string, boolean>>(INITIAL_PLACED);
  const [state, setState] = useState<SmartHomeState>(INITIAL_SMART_HOME_STATE);
  const [newRuleTrigger, setNewRuleTrigger] = useState<AutomationRule['trigger']>('away_lock');

  const stateRef = useRef(state);
  stateRef.current = state;
  const placedRef = useRef(placed);
  placedRef.current = placed;
  const selectedItemRef = useRef(selectedItemId);
  selectedItemRef.current = selectedItemId;

  const wiring = useTerminalWiring(HOME_PINS, HOME_DEFAULT_PAIRS, true);
  const pirWired = wiring.isLinked('PIR_SIG', 'HUB_IN1');
  const lightWired = wiring.isLinked('HUB_RLY1', 'LIGHT_IN');

  const { watts, telemetry, alerts: baseAlerts } = useMemo(() => getSmartHomeTelemetry(state), [state]);
  const alerts = useMemo<LabAlert[]>(() => {
    const out = [...baseAlerts];
    if (wiring.faultWires.length > 0) {
      out.unshift({
        id: 'home-wire-fault',
        severity: 'error',
        title: wiring.faultWires[0].faultTitle ?? 'Wiring Fault',
        detail: wiring.faultWires[0].faultReason ?? 'Remove the faulted terminal connection.',
      });
    }
    if (!pirWired || !lightWired) {
      out.push({
        id: 'home-rule-unwired',
        severity: 'warning',
        title: 'Automation Relay Unwired',
        detail: 'Restore PIR SIG → IN1 and RLY1 OUT → LIGHT IN for occupancy triggers.',
      });
    }
    return out;
  }, [baseAlerts, wiring.faultWires, pirWired, lightWired]);

  const validation = useMemo(
    () => validateSmartHomeMission(activeMission, state, watts),
    [activeMission, state, watts]
  );

  useEffect(() => {
    if (validation.passed) markComplete(lab.missions[activeMission].id);
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        const w = computeHomeWatts(prev);
        return {
          ...prev,
          energyKwh: prev.energyKwh + (w / 1000) * (1 / 360),
          powerHistory: [...prev.powerHistory.slice(1), w],
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const pushLog = (s: SmartHomeState, msg: string) => {
    const t = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
    return [`[${t}] ${msg}`, ...s.eventLog].slice(0, 18);
  };

  const triggerMotion = () => {
    if (!placed['dev-motion'] || !placed['dev-living']) {
      labAudio.alert();
      setState((prev) => ({
        ...prev,
        eventLog: pushLog(prev, 'Place PIR Motion Sensor & Living Light first.'),
      }));
      return;
    }
    if (!pirWired || !lightWired || wiring.faultWires.length > 0) {
      labAudio.alert();
      setState((prev) => ({
        ...prev,
        eventLog: pushLog(
          prev,
          !pirWired
            ? 'Blocked: PIR SIG → IN1 (PIR) is disconnected.'
            : !lightWired
              ? 'Blocked: RLY1 OUT → LIGHT IN is disconnected.'
              : 'Blocked: Clear hub wiring fault first.'
        ),
      }));
      return;
    }
    labAudio.ping();
    setState((prev) => {
      const rule = prev.rules.find((r) => r.trigger === 'living_motion' && r.enabled);
      const fired = Boolean(rule);
      return {
        ...prev,
        livingMotionActive: true,
        livingLight: fired ? true : prev.livingLight,
        motionTriggeredRule: prev.motionTriggeredRule || fired,
        eventLog: pushLog(
          prev,
          fired ? 'Rule fired: Living Motion → Living Light ON' : 'Motion detected (rule disabled)'
        ),
      };
    });
  };
  const triggerMotionRef = useRef(triggerMotion);
  triggerMotionRef.current = triggerMotion;

  const setTemperature = (temp: number) => {
    setState((prev) => {
      const rule = prev.rules.find((r) => r.trigger === 'temp_high' && r.enabled);
      const shouldCool = Boolean(rule && temp > 26 && prev.accessMode !== 'away');
      const newlyFired = shouldCool && (!prev.hvacOn || !prev.fanOn);
      return {
        ...prev,
        ambientTempC: temp,
        hvacOn: shouldCool ? true : prev.hvacOn,
        fanOn: shouldCool ? true : prev.fanOn,
        hvacTriggeredRule: prev.hvacTriggeredRule || shouldCool,
        eventLog: newlyFired
          ? pushLog(prev, `Rule fired: ${temp.toFixed(1)}°C → HVAC & Fan ON`)
          : prev.eventLog,
      };
    });
  };

  const setAccessMode = (nextMode: AccessMode) => {
    labAudio.toggle(nextMode === 'away');
    setState((prev) => {
      const awayRule = prev.rules.find((r) => r.trigger === 'away_lock' && r.enabled);
      const autoLock = nextMode === 'away' && Boolean(awayRule);
      return {
        ...prev,
        accessMode: nextMode,
        doorLocked: autoLock ? true : prev.doorLocked,
        livingLight: autoLock ? false : prev.livingLight,
        kitchenLight: autoLock ? false : prev.kitchenLight,
        bedroomLight: autoLock ? false : prev.bedroomLight,
        hvacOn: autoLock ? false : prev.hvacOn,
        ovenOn: autoLock ? false : prev.ovenOn,
        eventLog: pushLog(
          prev,
          autoLock ? 'Rule fired: Away Lockdown applied' : `Access mode → ${nextMode.toUpperCase()}`
        ),
      };
    });
  };

  const handleComposeRule = () => {
    labAudio.snap();
    const labelMap: Record<AutomationRule['trigger'], string> = {
      living_motion: 'Living Motion → Living Light ON',
      temp_high: 'Temp > 26°C → HVAC & Fan ON',
      away_lock: 'Away Mode → Lock Door & Lights OFF',
    };
    setState((prev) => {
      const exists = prev.rules.some((r) => r.trigger === newRuleTrigger);
      const rules = exists
        ? prev.rules.map((r) => (r.trigger === newRuleTrigger ? { ...r, enabled: true } : r))
        : [
            ...prev.rules,
            {
              id: `r-custom-${Date.now()}`,
              label: labelMap[newRuleTrigger],
              enabled: true,
              trigger: newRuleTrigger,
            },
          ];
      return {
        ...prev,
        rules,
        eventLog: pushLog(prev, `Rule enabled: ${labelMap[newRuleTrigger]}`),
      };
    });
  };

  const handleDropItem = useCallback((itemId: string) => {
    labAudio.snap();
    setPlaced((prev) => ({ ...prev, [itemId]: true }));
    setSelectedItemId(itemId);
  }, []);

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(INITIAL_SMART_HOME_STATE);
    setPlaced(INITIAL_PLACED);
    wiring.resetWires();
    setStepIdx(0);
  }, [wiring]);

  const mountedCounts = useMemo<Record<string, number>>(
    () => Object.fromEntries(HOME_INVENTORY.map((i) => [i.id, placed[i.id] ? 1 : 0])),
    [placed]
  );

  const guidedSteps = useMemo(
    () => [
      {
        title: 'Verify Installed Room Devices',
        instruction: 'Confirm PIR Motion Sensor and Living Pendant Light are mounted in the floorplan.',
        why: 'Automation rules require active sensor and actuator endpoints in each room.',
        hint: 'Drag a part from Component Library or click Place on Bench if missing.',
        expectedOutcome: 'Devices appear in the cutaway residence.',
        completed: placed['dev-motion'] && placed['dev-living'],
      },
      {
        title: 'Enable Occupancy Rule',
        instruction: 'Check "Living Motion → Living Light ON" in the Automation Rules list.',
        why: 'Rules execute automatically on sensor events instead of manual wall switches.',
        hint: 'Use the checkboxes or IF/THEN Rule Builder in the Properties panel.',
        expectedOutcome: 'Hub listens for motion triggers in the living zone.',
        completed: state.rules.some((r) => r.trigger === 'living_motion' && r.enabled),
      },
      {
        title: 'Trigger PIR Motion Event',
        instruction: 'Click Trigger Motion (or click the PIR sensor on the left wall).',
        why: 'Validates end-to-end sensor → hub relay → living light actuation.',
        hint: 'Ensure PIR SIG → IN1 and RLY1 OUT → LIGHT IN are wired in the Wiring tab.',
        expectedOutcome: 'Living light illuminates and event console logs the rule execution.',
        completed: state.motionTriggeredRule && state.livingLight,
      },
      {
        title: 'Verify Load & Away Lockdown',
        instruction: 'Monitor Home Power Load in the bottom console and test temperature or Away Mode.',
        why: 'Energy telemetry reflects live appliance demand across all three zones.',
        hint: 'Raise temperature above 26°C or enable Away Lockdown to complete higher tiers.',
        expectedOutcome: 'Verification indicator switches to VERIFIED.',
        completed: validation.passed,
      },
    ],
    [placed, state.rules, state.motionTriggeredRule, state.livingLight, validation.passed]
  );

  const safeStepIdx = Math.min(stepIdx, guidedSteps.length - 1);
  const curStep = guidedSteps[safeStepIdx];

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer }) => {
    const { scene, renderer } = ctx;

    // Ground plane (subtle architectural studio sweep)
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xe6e8ec,
      roughness: 0.94,
      metalness: 0.0,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const house = new THREE.Group();
    house.add(createContactShadow(6.8, 0.22));

    // Shared architectural PBR materials
    const oakMat = new THREE.MeshStandardMaterial({
      map: createWoodFloorTexture(renderer, 2.4, 3.2),
      roughness: 0.62,
      metalness: 0.03,
    });
    const oakBedMat = new THREE.MeshStandardMaterial({
      map: createWoodFloorTexture(renderer, 2.2, 2.0),
      roughness: 0.64,
      metalness: 0.03,
    });
    const tileMat = new THREE.MeshStandardMaterial({
      map: createTileFloorTexture(renderer, 2.2, 1.8),
      roughness: 0.42,
      metalness: 0.06,
    });
    const plasterMat = new THREE.MeshStandardMaterial({
      map: createPlasterWallTexture(),
      roughness: 0.88,
      metalness: 0.0,
    });
    const plasterExtMat = new THREE.MeshStandardMaterial({
      color: 0xe1dfd8,
      roughness: 0.9,
    });
    const baseboardMat = new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      roughness: 0.65,
    });
    const wallCapMat = new THREE.MeshStandardMaterial({
      color: 0x262a31,
      roughness: 0.52,
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x6f523b,
      roughness: 0.58,
      metalness: 0.04,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x252a32,
      roughness: 0.36,
      metalness: 0.78,
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xc2c8d1,
      roughness: 0.28,
      metalness: 0.84,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xb89648,
      roughness: 0.3,
      metalness: 0.82,
    });
    const cabinetMat = new THREE.MeshStandardMaterial({
      color: 0x5c666e,
      roughness: 0.52,
      metalness: 0.08,
    });
    const quartzMat = new THREE.MeshStandardMaterial({
      map: createMarbleCounterTexture(),
      roughness: 0.24,
      metalness: 0.08,
    });
    const sofaFabricMat = new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      roughness: 0.92,
      metalness: 0.0,
    });
    const linenMat = new THREE.MeshStandardMaterial({
      color: 0xe9e6df,
      roughness: 0.88,
    });
    const slateDuvetMat = new THREE.MeshStandardMaterial({
      color: 0x4e6478,
      roughness: 0.9,
    });
    const matteWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf4f4f1,
      roughness: 0.48,
      metalness: 0.04,
    });
    const terracottaMat = new THREE.MeshStandardMaterial({
      color: 0xa46244,
      roughness: 0.82,
    });
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x5d7252,
      roughness: 0.76,
    });

    // Subtle landscaped architectural model plinth
    const lawnPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.14, 9.0),
      new THREE.MeshStandardMaterial({
        map: createExteriorLawnTexture(renderer),
        roughness: 0.95,
      })
    );
    lawnPlinth.position.set(0, 0.07, 0.25);
    lawnPlinth.receiveShadow = true;
    house.add(lawnPlinth);

    // Architectural stone border around house slab
    const concreteSlab = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.22, 6.8),
      new THREE.MeshStandardMaterial({ color: 0xc9cdd4, roughness: 0.78 })
    );
    concreteSlab.position.set(0, 0.13, 0);
    concreteSlab.castShadow = true;
    concreteSlab.receiveShadow = true;
    house.add(concreteSlab);

    // Entry deck & stepping stones leading to front door
    const entryDeck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.05), walnutMat);
    entryDeck.position.set(-0.55, 0.18, 3.8);
    entryDeck.receiveShadow = true;
    entryDeck.castShadow = true;
    house.add(entryDeck);

    for (let i = 0; i < 2; i++) {
      const paver = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.05, 0.42),
        new THREE.MeshStandardMaterial({ color: 0xd0d3d8, roughness: 0.82 })
      );
      paver.position.set(-0.55, 0.165, 4.55 + i * 0.56);
      paver.receiveShadow = true;
      house.add(paver);
    }

    // Zoned flooring (top surface at Y = 0.26)
    const F = 0.26;
    const livingFloor = new THREE.Mesh(new THREE.BoxGeometry(4.52, 0.04, 6.24), oakMat);
    livingFloor.position.set(-2.08, F - 0.02, 0);
    livingFloor.receiveShadow = true;
    house.add(livingFloor);

    const kitchFloor = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 3.16), tileMat);
    kitchFloor.position.set(2.3, F - 0.02, -1.54);
    kitchFloor.receiveShadow = true;
    house.add(kitchFloor);

    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 3.08), oakBedMat);
    bedFloor.position.set(2.3, F - 0.02, 1.58);
    bedFloor.receiveShadow = true;
    house.add(bedFloor);

    // Subtle brass threshold strip between living oak & kitchen tile
    const threshold = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 3.0), brassMat);
    threshold.position.set(0.2, F + 0.005, -1.55);
    house.add(threshold);

    // Exterior cutaway walls (Height 2.55 above slab top = 2.81)
    const wallH = 2.52;
    const wallY = F + wallH / 2;

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(9.0, wallH, 0.2), plasterMat);
    backWall.position.set(0, wallY, -3.22);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    house.add(backWall);

    const backExt = new THREE.Mesh(new THREE.BoxGeometry(9.02, wallH, 0.04), plasterExtMat);
    backExt.position.set(0, wallY, -3.33);
    house.add(backExt);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, 6.64), plasterMat);
    leftWall.position.set(-4.42, wallY, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    house.add(leftWall);

    // Low front-left parapet cutaway rim for crisp framing
    const frontCutWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.16), plasterMat);
    frontCutWall.position.set(-2.72, F + 0.21, 3.24);
    frontCutWall.castShadow = true;
    frontCutWall.receiveShadow = true;
    house.add(frontCutWall);

    // Wall dark architectural cut caps
    const backCap = new THREE.Mesh(new THREE.BoxGeometry(9.06, 0.05, 0.26), wallCapMat);
    backCap.position.set(0, F + wallH + 0.025, -3.22);
    const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 6.68), wallCapMat);
    leftCap.position.set(-4.42, F + wallH + 0.025, 0);
    const frontCap = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.04, 0.18), wallCapMat);
    frontCap.position.set(-2.72, F + 0.44, 3.24);
    house.add(backCap, leftCap, frontCap);

    // Right-side low cutaway edge wall (bedroom flank)
    const rightLowWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 6.64), plasterMat);
    rightLowWall.position.set(4.42, F + 0.21, 0);
    rightLowWall.castShadow = true;
    house.add(rightLowWall);
    const rightCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 6.66), wallCapMat);
    rightCap.position.set(4.42, F + 0.44, 0);
    house.add(rightCap);

    // Baseboards along main walls
    const bbBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.1, 0.04), baseboardMat);
    bbBack.position.set(0, F + 0.05, -3.11);
    const bbLeft = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 6.32), baseboardMat);
    bbLeft.position.set(-4.31, F + 0.05, 0);
    house.add(bbBack, bbLeft);

    // Interior partition wall separating Living Room & Kitchen/Bedroom with framed opening
    const partBack = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 2.8), plasterMat);
    partBack.position.set(0.2, F + 1.125, -1.72);
    partBack.castShadow = true;
    partBack.receiveShadow = true;
    house.add(partBack);
    const partCap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 2.82), wallCapMat);
    partCap.position.set(0.2, F + 2.27, -1.72);
    house.add(partCap);

    // Kitchen / Bedroom low divider wall
    const kbWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.85, 0.14), plasterMat);
    kbWall.position.set(2.45, F + 0.925, 0.05);
    kbWall.castShadow = true;
    kbWall.receiveShadow = true;
    house.add(kbWall);
    const kbCap = new THREE.Mesh(new THREE.BoxGeometry(3.82, 0.04, 0.17), wallCapMat);
    kbCap.position.set(2.45, F + 1.87, 0.05);
    house.add(kbCap);

    // Recessed architectural framed windows
    addFramedWindow(house, -2.5, F + 1.48, -3.18, 2.15, 1.28, 0);
    addFramedWindow(house, 2.15, F + 1.56, -3.18, 1.65, 0.95, 0);
    addFramedWindow(house, -4.38, F + 1.48, -1.15, 1.85, 1.28, Math.PI / 2);

    // =========================================================================
    // LIVING ROOM — Realistic multi-part furniture
    // =========================================================================
    const livingRug = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.018, 2.55),
      new THREE.MeshStandardMaterial({ map: createWovenRugTexture('#9aa2ac', '#d5d9df'), roughness: 0.95 })
    );
    livingRug.position.set(-2.25, F + 0.009, -0.35);
    livingRug.receiveShadow = true;
    house.add(livingRug);

    // Modern sofa group
    const sofa = new THREE.Group();
    sofa.position.set(-2.35, F, -1.65);
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.24, 0.92), sofaFabricMat);
    sofaBase.position.y = 0.24;
    sofaBase.castShadow = true;
    sofaBase.receiveShadow = true;
    sofa.add(sofaBase);
    // 3 individual seat cushions
    for (let i = -1; i <= 1; i++) {
      const cush = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.14, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x56606f, roughness: 0.92 })
      );
      cush.position.set(i * 0.78, 0.42, 0.04);
      cush.castShadow = true;
      sofa.add(cush);
    }
    // Backrest & angled pillows
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.56, 0.22), sofaFabricMat);
    sofaBack.position.set(0, 0.58, -0.36);
    sofaBack.castShadow = true;
    sofa.add(sofaBack);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.92), sofaFabricMat);
      arm.position.set(side * 1.2, 0.48, 0);
      arm.castShadow = true;
      sofa.add(arm);
    }
    const accentPillow1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.34, 0.11),
      new THREE.MeshStandardMaterial({ color: 0x0e7c86, roughness: 0.88 })
    );
    accentPillow1.position.set(-0.88, 0.64, -0.18);
    accentPillow1.rotation.set(-0.2, 0.24, 0.06);
    const accentPillow2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.11), linenMat);
    accentPillow2.position.set(0.86, 0.63, -0.18);
    accentPillow2.rotation.set(-0.22, -0.26, -0.05);
    sofa.add(accentPillow1, accentPillow2);
    // Tapered legs
    for (const lx of [-1.14, 1.14]) {
      for (const lz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.12, 8), walnutMat);
        leg.position.set(lx, 0.06, lz);
        sofa.add(leg);
      }
    }
    house.add(sofa);

    // Coffee table with tray & books
    const coffee = new THREE.Group();
    coffee.position.set(-2.35, F, -0.2);
    const ctTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.72), walnutMat);
    ctTop.position.y = 0.36;
    ctTop.castShadow = true;
    ctTop.receiveShadow = true;
    coffee.add(ctTop);
    for (const lx of [-0.56, 0.56]) {
      for (const lz of [-0.26, 0.26]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.34, 8), darkMetalMat);
        leg.position.set(lx, 0.17, lz);
        leg.castShadow = true;
        coffee.add(leg);
      }
    }
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.26), darkMetalMat);
    tray.position.set(-0.22, 0.4, 0.04);
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.18), new THREE.MeshStandardMaterial({ color: 0x3b4d5e, roughness: 0.7 }));
    book.position.set(0.26, 0.408, -0.06);
    book.rotation.y = 0.18;
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 12), linenMat);
    mug.position.set(-0.22, 0.45, 0.04);
    coffee.add(tray, book, mug);
    house.add(coffee);

    // Media console & wall-mounted TV on left partition face
    const credenza = new THREE.Group();
    credenza.position.set(-0.22, F, -1.65);
    const credBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 1.85), walnutMat);
    credBody.position.y = 0.36;
    credBody.castShadow = true;
    credenza.add(credBody);
    for (const lz of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.04), darkMetalMat);
      leg.position.set(0, 0.06, lz);
      credenza.add(leg);
    }
    house.add(credenza);

    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 1.48), darkMetalMat);
    tvFrame.position.set(0.09, F + 1.38, -1.65);
    tvFrame.castShadow = true;
    const tvScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.015, 0.78, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.12, metalness: 0.4 })
    );
    tvScreen.position.set(0.055, F + 1.38, -1.65);
    house.add(tvFrame, tvScreen);

    // Wall-mounted Smart Hub / Thermostat touchscreen
    const hubBezel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.4), darkMetalMat);
    hubBezel.position.set(0.11, F + 1.32, -0.55);
    const hubScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.24),
      new THREE.MeshStandardMaterial({ map: createSmartHubScreenTexture(), roughness: 0.25 })
    );
    hubScreen.position.set(0.088, F + 1.32, -0.55);
    hubScreen.rotation.y = -Math.PI / 2;
    house.add(hubBezel, hubScreen);

    // Standing floor lamp
    const lamp = new THREE.Group();
    lamp.position.set(-3.82, F, -2.55);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 18), darkMetalMat);
    lampBase.position.y = 0.015;
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.48, 10), brassMat);
    lampStem.position.y = 0.75;
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 0.3, 20, 1, false),
      new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.85, emissive: 0xffdf9e, emissiveIntensity: 0.12 })
    );
    lampShade.position.y = 1.54;
    lampShade.castShadow = true;
    lamp.add(lampBase, lampStem, lampShade);
    house.add(lamp);

    // Potted indoor plant
    const plant = new THREE.Group();
    plant.position.set(-3.75, F, 2.25);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 16), terracottaMat);
    pot.position.y = 0.19;
    pot.castShadow = true;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.03, 14),
      new THREE.MeshStandardMaterial({ color: 0x3b3129, roughness: 0.96 })
    );
    soil.position.y = 0.37;
    plant.add(pot, soil);
    const leafCoords: [number, number, number, number][] = [
      [0, 0.62, 0, 0.22],
      [0.14, 0.78, 0.08, 0.18],
      [-0.14, 0.74, -0.09, 0.19],
      [0.05, 0.92, -0.1, 0.16],
      [-0.08, 0.88, 0.12, 0.17],
    ];
    for (const [lx, ly, lz, lr] of leafCoords) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(lr, 1), foliageMat);
      leaf.position.set(lx, ly, lz);
      leaf.scale.set(1, 0.78, 1);
      leaf.castShadow = true;
      plant.add(leaf);
    }
    house.add(plant);

    // =========================================================================
    // KITCHEN — Cabinetry, quartz counters, sink, cooktop, range hood, fridge, oven
    // =========================================================================
    const kBase = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.84, 0.72), cabinetMat);
    kBase.position.set(2.05, F + 0.42, -2.72);
    kBase.castShadow = true;
    kBase.receiveShadow = true;
    house.add(kBase);

    const kCounter = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.05, 0.78), quartzMat);
    kCounter.position.set(2.05, F + 0.865, -2.7);
    kCounter.castShadow = true;
    kCounter.receiveShadow = true;
    house.add(kCounter);

    // Cabinet bar handles
    for (let i = 0; i < 4; i++) {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.03), brushedSteelMat);
      handle.position.set(0.92 + i * 0.72, F + 0.72, -2.35);
      house.add(handle);
    }

    // Stainless sink & gooseneck faucet
    const sinkRim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, 0.44), brushedSteelMat);
    sinkRim.position.set(1.25, F + 0.895, -2.68);
    const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.015, 0.34), new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.35, metalness: 0.8 }));
    sinkBasin.position.set(1.25, F + 0.9, -2.68);
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.28, 10), brushedSteelMat);
    faucetStem.position.set(1.25, F + 1.04, -2.92);
    const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.16), brushedSteelMat);
    faucetSpout.position.set(1.25, F + 1.18, -2.85);
    house.add(sinkRim, sinkBasin, faucetStem, faucetSpout);

    // Induction cooktop & chimney range hood
    const cooktop = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.02, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.14, metalness: 0.35 })
    );
    cooktop.position.set(2.55, F + 0.895, -2.68);
    house.add(cooktop);
    for (const [bx, bz] of [[-0.18, -0.11], [0.18, -0.11], [-0.18, 0.11], [0.18, 0.11]]) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.075, 0.092, 18),
        new THREE.MeshBasicMaterial({ color: 0x525866, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(2.55 + bx, F + 0.91, -2.68 + bz);
      house.add(ring);
    }
    const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.52), brushedSteelMat);
    hoodBase.position.set(2.55, F + 1.66, -2.82);
    hoodBase.castShadow = true;
    const hoodFlue = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.24), brushedSteelMat);
    hoodFlue.position.set(2.55, F + 2.1, -2.96);
    house.add(hoodBase, hoodFlue);

    // French-door stainless refrigerator
    const fridge = new THREE.Group();
    fridge.position.set(3.98, F, -2.66);
    const fridgeBody = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.92, 0.78), brushedSteelMat);
    fridgeBody.position.y = 0.96;
    fridgeBody.castShadow = true;
    fridgeBody.receiveShadow = true;
    fridge.add(fridgeBody);
    const fSeam = new THREE.Mesh(new THREE.BoxGeometry(0.015, 1.25, 0.02), darkMetalMat);
    fSeam.position.set(0, 1.26, 0.39);
    const fBotSeam = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.018, 0.02), darkMetalMat);
    fBotSeam.position.set(0, 0.62, 0.39);
    const fHandleL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.04), darkMetalMat);
    fHandleL.position.set(-0.08, 1.28, 0.415);
    const fHandleR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.42, 0.04), darkMetalMat);
    fHandleR.position.set(0.08, 1.28, 0.415);
    fridge.add(fSeam, fBotSeam, fHandleL, fHandleR);
    house.add(fridge);

    // Kitchen island + 2 bar stools
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.84, 0.68), cabinetMat);
    island.position.set(2.1, F + 0.42, -1.08);
    island.castShadow = true;
    island.receiveShadow = true;
    const islandTop = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.84), quartzMat);
    islandTop.position.set(2.1, F + 0.865, -1.08);
    islandTop.castShadow = true;
    house.add(island, islandTop);

    for (const sx of [1.65, 2.55]) {
      const stool = new THREE.Group();
      stool.position.set(sx, F, -0.58);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.05, 16), walnutMat);
      seat.position.y = 0.62;
      seat.castShadow = true;
      stool.add(seat);
      for (const [lx, lz] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.62, 8), darkMetalMat);
        leg.position.set(lx, 0.31, lz);
        stool.add(leg);
      }
      house.add(stool);
    }

    // Built-in Smart Oven (clickable dev-oven)
    const ovenGroup = new THREE.Group();
    ovenGroup.position.set(2.55, F + 0.42, -2.35);
    const ovenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.56, 0.06), brushedSteelMat);
    ovenBezel.userData.devId = 'dev-oven';
    const ovenGlowMat = new THREE.MeshStandardMaterial({
      color: 0x16191f,
      emissive: 0xea580c,
      emissiveIntensity: 0,
      roughness: 0.15,
      metalness: 0.3,
    });
    const ovenGlass = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.03), ovenGlowMat);
    ovenGlass.position.set(0, -0.02, 0.025);
    ovenGlass.userData.devId = 'dev-oven';
    const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.024, 0.045), darkMetalMat);
    ovenHandle.position.set(0, 0.21, 0.045);
    ovenHandle.userData.devId = 'dev-oven';
    ovenGroup.add(ovenBezel, ovenGlass, ovenHandle);
    house.add(ovenGroup);

    // =========================================================================
    // BEDROOM — Platform bed, headboard, duvet, nightstands, wardrobe, artwork
    // =========================================================================
    const bedRug = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.018, 2.25),
      new THREE.MeshStandardMaterial({ map: createWovenRugTexture('#b6bbc2', '#dfe3e8'), roughness: 0.96 })
    );
    bedRug.position.set(2.65, F + 0.009, 1.55);
    bedRug.receiveShadow = true;
    house.add(bedRug);

    const bed = new THREE.Group();
    bed.position.set(2.85, F, 1.55);
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.72), walnutMat);
    bedFrame.position.y = 0.16;
    bedFrame.castShadow = true;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 1.82), sofaFabricMat);
    headboard.position.set(1.06, 0.56, 0);
    headboard.castShadow = true;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.2, 1.6), linenMat);
    mattress.position.set(-0.02, 0.35, 0);
    mattress.castShadow = true;
    const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.64), slateDuvetMat);
    duvet.position.set(-0.34, 0.38, 0);
    duvet.castShadow = true;
    const throwFold = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 1.66), linenMat);
    throwFold.position.set(0.18, 0.39, 0);
    bed.add(bedFrame, headboard, mattress, duvet, throwFold);
    for (const pz of [-0.42, 0.42]) {
      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.62), linenMat);
      pillow.position.set(0.68, 0.5, pz);
      pillow.rotation.z = -0.14;
      pillow.castShadow = true;
      bed.add(pillow);
    }
    house.add(bed);

    // Nightstands + ceramic lamps
    for (const nz of [0.36, 2.74]) {
      const ns = new THREE.Group();
      ns.position.set(3.62, F, nz);
      const nsBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.46), walnutMat);
      nsBody.position.y = 0.22;
      nsBody.castShadow = true;
      const lampPot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12), matteWhiteMat);
      lampPot.position.y = 0.52;
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 14), linenMat);
      shade.position.y = 0.68;
      ns.add(nsBody, lampPot, shade);
      house.add(ns);
    }

    // Minimalist bedroom wardrobe
    const wardrobe = new THREE.Group();
    wardrobe.position.set(0.68, F, 1.98);
    const wBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.88, 1.48), matteWhiteMat);
    wBody.position.y = 0.94;
    wBody.castShadow = true;
    wBody.receiveShadow = true;
    const wSeam = new THREE.Mesh(new THREE.BoxGeometry(0.015, 1.82, 0.015), darkMetalMat);
    wSeam.position.set(0.285, 0.94, 0);
    wardrobe.add(wBody, wSeam);
    house.add(wardrobe);

    // Framed wall art on kitchen/bedroom divider
    const artFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.82, 0.04), walnutMat);
    artFrame.position.set(2.45, F + 1.24, 0.14);
    const artCanvas = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.72),
      new THREE.MeshStandardMaterial({ map: createWallArtTexture(), roughness: 0.75 })
    );
    artCanvas.position.set(2.45, F + 1.24, 0.165);
    house.add(artFrame, artCanvas);

    // =========================================================================
    // SMART DEVICES (pickable, removable, slot guides)
    // =========================================================================
    const pickables: THREE.Object3D[] = [ovenBezel, ovenGlass, ovenHandle];
    const slotWires: Record<string, THREE.LineSegments> = {};
    const slotHitboxes: Record<string, THREE.Mesh> = {};
    const devCenters: Record<string, [number, number, number]> = {
      'dev-living': [-2.35, 2.52, -0.3],
      'dev-kitchen': [2.1, 2.52, -1.35],
      'dev-bedroom': [2.45, 2.52, 1.55],
      'dev-fan': [-2.35, 2.28, -0.3],
      'dev-hvac': [-2.35, 2.2, -3.0],
      'dev-motion': [-4.26, 2.02, 0.5],
      'dev-oven': [2.55, F + 0.42, -2.35],
      'dev-lock': [-0.55, F + 1.0, 3.24],
    };

    const addSlotGuide = (devId: string, size: [number, number, number]) => {
      const [x, y, z] = devCenters[devId];
      const w = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)),
        new THREE.LineBasicMaterial({ color: 0x0e7c86, transparent: true, opacity: 0.85 })
      );
      w.position.set(x, y, z);
      w.visible = false;
      house.add(w);
      slotWires[devId] = w;

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(size[0] + 0.18, size[1] + 0.18, size[2] + 0.18),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(x, y, z);
      hit.userData.slotDevId = devId;
      hit.visible = false;
      house.add(hit);
      slotHitboxes[devId] = hit;
      pickables.push(hit);
    };

    addSlotGuide('dev-living', [0.76, 0.24, 0.76]);
    addSlotGuide('dev-kitchen', [0.76, 0.24, 0.76]);
    addSlotGuide('dev-bedroom', [0.76, 0.24, 0.76]);
    addSlotGuide('dev-fan', [1.35, 0.2, 1.35]);
    addSlotGuide('dev-hvac', [1.32, 0.44, 0.36]);
    addSlotGuide('dev-motion', [0.3, 0.34, 0.22]);
    addSlotGuide('dev-oven', [0.8, 0.62, 0.2]);

    const makeLightRig = (x: number, z: number, devId: string) => {
      const group = new THREE.Group();
      group.position.set(x, 2.52, z);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.06, 24), darkMetalMat);
      canopy.userData.devId = devId;
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf6f6f3,
        emissive: 0xffd782,
        emissiveIntensity: 0,
        roughness: 0.3,
      });
      const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 24), mat);
      diffuser.position.y = -0.04;
      diffuser.userData.devId = devId;
      group.add(canopy, diffuser);
      house.add(group);
      pickables.push(canopy, diffuser);
      const pt = new THREE.PointLight(0xffe7b3, 0, 6.2, 2);
      pt.position.set(x, 2.22, z);
      house.add(pt);
      return { fixture: group, mat, pt };
    };
    const lLiving = makeLightRig(-2.35, -0.3, 'dev-living');
    const lKitchen = makeLightRig(2.1, -1.35, 'dev-kitchen');
    const lBed = makeLightRig(2.45, 1.55, 'dev-bedroom');

    // Contoured 4-blade ceiling fan
    const fanHub = new THREE.Group();
    fanHub.position.set(-2.35, 2.28, -0.3);
    const fanMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.08, 20), darkMetalMat);
    fanMotor.userData.devId = 'dev-fan';
    const fanCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.04, 14), brassMat);
    fanCap.position.y = -0.05;
    fanCap.userData.devId = 'dev-fan';
    fanHub.add(fanMotor, fanCap);
    for (let i = 0; i < 4; i++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.y = (i * Math.PI) / 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.68), walnutMat);
      blade.position.set(0, 0, 0.44);
      blade.rotation.x = 0.12;
      blade.castShadow = true;
      blade.userData.devId = 'dev-fan';
      bladeWrap.add(blade);
      fanHub.add(bladeWrap);
      pickables.push(blade);
    }
    pickables.push(fanMotor);
    house.add(fanHub);

    // Architectural entry door frame + paneled walnut door + smart deadbolt
    const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.2), wallCapMat);
    doorFrameTop.position.set(-0.55, F + 1.98, 3.24);
    const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.96, 0.2), wallCapMat);
    doorFrameL.position.set(-1.18, F + 0.98, 3.24);
    const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.96, 0.2), wallCapMat);
    doorFrameR.position.set(0.08, F + 0.98, 3.24);
    house.add(doorFrameTop, doorFrameL, doorFrameR);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-1.14, F + 0.96, 3.24);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.92, 0.07), walnutMat);
    door.position.x = 0.59;
    door.castShadow = true;
    door.userData.devId = 'dev-lock';
    const doorPanelTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.085), new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.62 }));
    doorPanelTop.position.set(0.59, 0.42, 0);
    const doorPanelBot = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.085), new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.62 }));
    doorPanelBot.position.set(0.59, -0.44, 0);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.12), brassMat);
    handle.position.set(0.98, -0.02, 0.04);
    handle.userData.devId = 'dev-lock';

    // Smart deadbolt module + LED ring
    const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.09), darkMetalMat);
    lockBody.position.set(1.01, 0.18, 0.04);
    lockBody.userData.devId = 'dev-lock';
    const lockLedMat = new THREE.MeshStandardMaterial({
      color: 0x1b7f4b,
      emissive: 0x1b7f4b,
      emissiveIntensity: 1.0,
    });
    const lockLed = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 14), lockLedMat);
    lockLed.rotation.x = Math.PI / 2;
    lockLed.position.set(1.01, 0.21, 0.088);
    lockLed.userData.devId = 'dev-lock';
    doorPivot.add(door, doorPanelTop, doorPanelBot, handle, lockBody, lockLed);
    pickables.push(door, handle, lockBody, lockLed);
    house.add(doorPivot);

    // Split-system Inverter AC unit with louvers & teal airflow indicator
    const hvacGroup = new THREE.Group();
    hvacGroup.position.set(-2.35, 2.2, -3.0);
    const hvacBody = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.36, 0.24), matteWhiteMat);
    hvacBody.castShadow = true;
    hvacBody.userData.devId = 'dev-hvac';
    const hvacSlot = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.06), darkMetalMat);
    hvacSlot.position.set(0, -0.12, 0.11);
    hvacSlot.userData.devId = 'dev-hvac';
    const hvacStripMat = new THREE.MeshStandardMaterial({
      color: 0x0e7c86,
      emissive: 0x0e7c86,
      emissiveIntensity: 0,
    });
    const hvacStrip = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.025, 0.03), hvacStripMat);
    hvacStrip.position.set(0, -0.04, 0.125);
    const airflowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const airflow = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.62), airflowMat);
    airflow.position.set(0, -0.44, 0.28);
    airflow.rotation.x = 0.55;
    hvacGroup.add(hvacBody, hvacSlot, hvacStrip, airflow);
    house.add(hvacGroup);
    pickables.push(hvacBody, hvacSlot);

    // PIR Motion sensor on left wall
    const motionGroup = new THREE.Group();
    motionGroup.position.set(-4.26, 2.02, 0.5);
    const motionBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.2), matteWhiteMat);
    motionBody.userData.devId = 'dev-motion';
    const motionLedMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0xc5960a,
      emissiveIntensity: 0,
    });
    const motionLens = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), motionLedMat);
    motionLens.position.set(0.045, 0.02, 0);
    motionLens.scale.set(0.7, 1, 1);
    motionLens.userData.devId = 'dev-motion';
    motionGroup.add(motionBody, motionLens);
    house.add(motionGroup);
    pickables.push(motionBody, motionLens);

    // Subtle selection floor indicator ring
    const selRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.48, 32),
      new THREE.MeshBasicMaterial({ color: 0x0e7c86, side: THREE.DoubleSide })
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.visible = false;
    house.add(selRing);

    scene.add(house);

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const hits = raycaster.intersectObjects(pickables, false);
        const hit = hits.find((h: THREE.Intersection) => h.object.visible);
        if (!hit) return;
        const slotId = hit.object.userData.slotDevId as string | undefined;
        if (slotId) {
          labAudio.snap();
          setPlaced((prev) => ({ ...prev, [slotId]: true }));
          setSelectedItemId(slotId);
          return;
        }
        const devId = hit.object.userData.devId as string | undefined;
        if (!devId) return;
        setSelectedItemId(devId);
        if (devId === 'dev-motion') {
          triggerMotionRef.current();
          return;
        }
        if (devId === 'dev-lock') {
          labAudio.snap();
          setState((p) => ({
            ...p,
            doorLocked: !p.doorLocked,
            eventLog: pushLog(p, `Smart Lock → ${!p.doorLocked ? 'LOCKED' : 'OPEN'}`),
          }));
          return;
        }
        const toggleMap: Record<string, [keyof SmartHomeState, string]> = {
          'dev-living': ['livingLight', 'Living Light'],
          'dev-kitchen': ['kitchenLight', 'Kitchen Light'],
          'dev-bedroom': ['bedroomLight', 'Bedroom Light'],
          'dev-fan': ['fanOn', 'Ceiling Fan'],
          'dev-hvac': ['hvacOn', 'HVAC Cool'],
          'dev-oven': ['ovenOn', 'Smart Oven'],
        };
        const pair = toggleMap[devId];
        if (pair) {
          labAudio.click();
          const [key, label] = pair;
          setState((p) => ({
            ...p,
            [key]: !p[key],
            eventLog: pushLog(p, `${label} → ${!p[key] ? 'ON' : 'OFF'}`),
          }));
        }
      },
      update: (dt: number) => {
        const s = stateRef.current;
        const p = placedRef.current;
        const sel = selectedItemRef.current;

        lLiving.fixture.visible = p['dev-living'];
        lKitchen.fixture.visible = p['dev-kitchen'];
        lBed.fixture.visible = p['dev-bedroom'];
        fanHub.visible = p['dev-fan'];
        hvacGroup.visible = p['dev-hvac'];
        motionGroup.visible = p['dev-motion'];
        ovenGroup.visible = p['dev-oven'];

        Object.entries(slotWires).forEach(([id, wire]) => {
          wire.visible = !p[id];
          slotHitboxes[id].visible = !p[id];
        });

        lLiving.mat.emissiveIntensity = s.livingLight && p['dev-living'] ? 1.5 : 0;
        lLiving.pt.intensity = s.livingLight && p['dev-living'] ? 7.2 : 0;
        lKitchen.mat.emissiveIntensity = s.kitchenLight && p['dev-kitchen'] ? 1.5 : 0;
        lKitchen.pt.intensity = s.kitchenLight && p['dev-kitchen'] ? 6.4 : 0;
        lBed.mat.emissiveIntensity = s.bedroomLight && p['dev-bedroom'] ? 1.5 : 0;
        lBed.pt.intensity = s.bedroomLight && p['dev-bedroom'] ? 5.6 : 0;

        ovenGlowMat.emissiveIntensity = s.ovenOn && p['dev-oven'] ? 1.65 : 0;
        hvacStripMat.emissiveIntensity = s.hvacOn && p['dev-hvac'] ? 1.8 : 0;
        airflowMat.opacity = s.hvacOn && p['dev-hvac'] ? 0.14 : 0;
        motionLedMat.emissiveIntensity = s.livingMotionActive && p['dev-motion'] ? 1.7 : 0;

        if (s.fanOn && p['dev-fan']) fanHub.rotation.y += dt * 7.2;

        lockLedMat.color.setHex(s.doorLocked ? 0x1b7f4b : 0xb45309);
        lockLedMat.emissive.setHex(s.doorLocked ? 0x1b7f4b : 0xb45309);
        const targetDoorAngle = s.doorLocked ? 0 : -0.42;
        doorPivot.rotation.y += (targetDoorAngle - doorPivot.rotation.y) * (1 - Math.exp(-8 * dt));

        if (sel && devCenters[sel]) {
          const [cx, , cz] = devCenters[sel];
          selRing.visible = true;
          selRing.position.set(cx, F + 0.025, cz);
        } else {
          selRing.visible = false;
        }
      },
    };
  }, []);

  const inspector = (
    <div className="space-y-2">
      <InspectorSection
        title="Occupancy & Security"
        badge={state.accessMode.toUpperCase()}
        defaultOpen
      >
        <div className="grid grid-cols-3 bg-[#f3f4f6] border border-[#d8dce3] p-[2px] rounded-[4px]">
          {(['resident', 'guest', 'away'] as AccessMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setAccessMode(m)}
              className={`py-1 rounded-[2px] text-[10.5px] font-medium capitalize cursor-pointer transition-colors ${
                state.accessMode === m
                  ? 'bg-[#14171d] text-white'
                  : 'text-[#4e5563] hover:text-[#14171d]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={triggerMotion}
            className="py-1.5 px-2 rounded-[3px] bg-[#c5960a] hover:bg-[#ab8207] text-white text-[10.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Activity className="w-3 h-3" />
            <span>Trigger Motion</span>
          </button>
          <button
            onClick={() => {
              labAudio.snap();
              setState((p) => ({
                ...p,
                doorLocked: !p.doorLocked,
                eventLog: pushLog(p, `Smart Lock → ${!p.doorLocked ? 'LOCKED' : 'OPEN'}`),
              }));
            }}
            className={`py-1.5 px-2 rounded-[3px] text-[10.5px] font-medium border flex items-center justify-center gap-1 cursor-pointer ${
              state.doorLocked
                ? 'bg-[#f0f9f4] text-[#1b7f4b] border-[#9fd4b6]'
                : 'bg-white text-[#14171d] border-[#d8dce3]'
            }`}
          >
            {state.doorLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            <span>{state.doorLocked ? 'Locked' : 'Unlocked'}</span>
          </button>
        </div>
      </InspectorSection>

      <InspectorSection
        title="Climate & Zone Loads"
        badge={`${state.ambientTempC.toFixed(1)} °C`}
        defaultOpen
      >
        <div>
          <div className="flex justify-between text-[10.5px] mb-1">
            <span className="font-medium text-[#14171d]">Indoor Temperature</span>
            <span className="font-mono-tech font-semibold text-[#0e7c86]">
              {state.ambientTempC.toFixed(1)} °C
            </span>
          </div>
          <input
            type="range"
            min={18}
            max={33}
            step={0.5}
            value={state.ambientTempC}
            onChange={(e) => setTemperature(Number(e.target.value))}
            className="cp-slider"
          />
        </div>

        <div className="divide-y divide-[#eaedf1] border border-[#d8dce3] rounded-[4px] bg-white">
          {(
            [
              ['livingLight', 'Living Pendant', '55W', 'dev-living'],
              ['kitchenLight', 'Kitchen Task', '65W', 'dev-kitchen'],
              ['bedroomLight', 'Bedroom Light', '45W', 'dev-bedroom'],
              ['fanOn', 'Ceiling Fan', '75W', 'dev-fan'],
              ['hvacOn', 'Split AC Unit', '1150W', 'dev-hvac'],
              ['ovenOn', 'Smart Oven', '1800W', 'dev-oven'],
            ] as [keyof SmartHomeState, string, string, string][]
          ).map(([key, label, watt, devId]) => {
            const isPlaced = placed[devId];
            const on = Boolean(state[key]) && isPlaced;
            return (
              <button
                key={key}
                disabled={!isPlaced}
                onClick={() => {
                  labAudio.click();
                  setSelectedItemId(devId);
                  setState((p) => ({
                    ...p,
                    [key]: !p[key],
                    eventLog: pushLog(p, `${label} → ${!p[key] ? 'ON' : 'OFF'}`),
                  }));
                }}
                className="w-full px-2.5 py-1.5 flex items-center justify-between text-[10.5px] hover:bg-[#f7f8fa] disabled:opacity-40 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-[#0e7c86]' : 'bg-[#cbd1db]'}`}
                  />
                  <span className={on ? 'text-[#14171d] font-medium' : 'text-[#5a6270]'}>
                    {label}
                  </span>
                </span>
                <span className="flex items-center gap-2 font-mono-tech text-[9.5px]">
                  <span className="text-[#8e97a6]">{watt}</span>
                  <span className={on ? 'text-[#0e7c86] font-semibold' : 'text-[#8e97a6]'}>
                    {on ? 'ON' : 'OFF'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </InspectorSection>

      <InspectorSection
        title="Automation Rules"
        badge={`${state.rules.filter((r) => r.enabled).length}/${state.rules.length}`}
        defaultOpen={false}
      >
        <div className="flex gap-1">
          <select
            value={newRuleTrigger}
            onChange={(e) => setNewRuleTrigger(e.target.value as AutomationRule['trigger'])}
            className="flex-1 min-w-0 px-2 py-1 rounded-[3px] bg-[#f7f8fa] border border-[#d8dce3] text-[10px] text-[#14171d]"
          >
            <option value="living_motion">IF Motion → Living Light</option>
            <option value="temp_high">IF Temp &gt; 26°C → HVAC+Fan</option>
            <option value="away_lock">IF Away → Lock + Shed Load</option>
          </select>
          <button
            onClick={handleComposeRule}
            className="px-2 py-1 rounded-[3px] bg-[#14171d] hover:bg-[#2b303a] text-white text-[10px] font-medium flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>
        <div className="divide-y divide-[#eaedf1] border border-[#d8dce3] rounded-[4px] bg-white">
          {state.rules.map((r) => (
            <label
              key={r.id}
              className="flex items-center justify-between text-[10.5px] px-2.5 py-1.5 cursor-pointer hover:bg-[#f7f8fa]"
            >
              <span className="text-[#14171d] truncate pr-2">{r.label}</span>
              <input
                type="checkbox"
                checked={r.enabled}
                onChange={(e) =>
                  setState((p) => ({
                    ...p,
                    rules: p.rules.map((item) =>
                      item.id === r.id ? { ...item, enabled: e.target.checked } : item
                    ),
                  }))
                }
                className="accent-[#0e7c86] w-3.5 h-3.5 shrink-0"
              />
            </label>
          ))}
        </div>
      </InspectorSection>

      <InspectorSection
        title="Mounted Devices"
        badge={`${HOME_INVENTORY.filter((i) => i.id !== 'dev-lock' && placed[i.id]).length}/${HOME_INVENTORY.length - 1}`}
        defaultOpen={false}
      >
        <div className="grid grid-cols-2 gap-1">
          {HOME_INVENTORY.filter((item) => item.id !== 'dev-lock').map((item) => {
            const isIn = placed[item.id];
            return (
              <button
                key={item.id}
                onClick={() => {
                  labAudio.snap();
                  setSelectedItemId(item.id);
                  setPlaced((p) => ({ ...p, [item.id]: !p[item.id] }));
                }}
                className={`px-2 py-1 rounded-[3px] border text-[9.5px] font-mono-tech flex items-center justify-between gap-1 cursor-pointer ${
                  isIn
                    ? 'bg-white border-[#d8dce3] text-[#14171d]'
                    : 'bg-[#f7f8fa] border-dashed border-[#bfc5d0] text-[#737b8b]'
                }`}
              >
                <span className="truncate">{item.name.replace('Pendant ', '').replace('Task ', '').replace('Ceiling ', '').replace('Built-In ', '')}</span>
                <span className={isIn ? 'text-[#0e7c86] font-semibold' : 'text-[#b45309]'}>
                  {isIn ? 'IN' : 'OUT'}
                </span>
              </button>
            );
          })}
        </div>
      </InspectorSection>
    </div>
  );

  const bottomPanel = (
    <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#d8dce3]">
      <div className="md:col-span-5 p-2 flex flex-col justify-center bg-white overflow-hidden">
        <SparkChart
          title="Home Power Load"
          unit="W"
          min={0}
          max={3200}
          height={74}
          threshold={{ value: 350, label: 'ECO 350W', color: '#1b7f4b' }}
          series={[{ label: 'LOAD', color: '#0e7c86', values: state.powerHistory }]}
        />
      </div>
      <div className="md:col-span-7 flex flex-col min-h-0 bg-[#fafbfc]">
        <div className="px-3 py-1 border-b border-[#e5e8ee] flex items-center justify-between shrink-0">
          <span className="text-[10px] font-semibold text-[#14171d]">Automation Event Log</span>
          <span className="font-mono-tech text-[9px] text-[#737b8b]">
            {state.energyKwh.toFixed(4)} kWh · {state.accessMode.toUpperCase()}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto cp-scroll px-3 py-1.5 font-mono-tech text-[9.5px] text-[#4e5563] space-y-0.5">
          {state.eventLog.map((e, i) => (
            <div key={i} className="truncate">
              {e}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#0e7c86"
      mode={mode}
      onModeChange={setMode}
      inventory={HOME_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleDropItem}
      pins={HOME_PINS}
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
      bottomPanelLabel="Energy & Log"
      bottomPanelHeight={132}
      bottomPanelDefaultOpen={true}
      viewport={
        <SharedViewport
          cameraPos={[8.2, 6.8, 9.2]}
          cameraTarget={[0.0, 0.9, 0.1]}
          bgColor={0xedf0f3}
          onBuildScene={buildScene}
          shadowBounds={11}
        />
      }
    />
  );
}
