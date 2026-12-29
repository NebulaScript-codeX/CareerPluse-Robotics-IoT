import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Send, RefreshCw, Plus, Cable } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SparkChart } from '../../components/SparkChart';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createContactShadow,
  createLabFloorGridTexture,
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
  flushRetryQueue,
  getIotTelemetry,
  INITIAL_IOT_STATE,
  publishEvent,
  validateIotMission,
  type IotState,
} from './simulation';

interface ActivePulse {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  t: number;
}

const IOT_INVENTORY: InventoryItem[] = [
  {
    id: 'node-temp-01',
    name: 'Thermal Node A',
    sku: 'IOT-TMP1',
    category: 'Field Nodes',
    spec: 'MQTT · factory/line1/temp',
    whyNeeded: 'Publishes live process temperature telemetry to the edge gateway.',
    acceptsSockets: ['slot-1'],
    accentColor: '#c5960a',
  },
  {
    id: 'node-vib-02',
    name: 'Vibration Node B',
    sku: 'IOT-VIB2',
    category: 'Field Nodes',
    spec: 'MQTT · factory/line1/vib',
    whyNeeded: 'Streams RMS accelerometer readings for bearing diagnostics.',
    acceptsSockets: ['slot-2'],
    accentColor: '#0e7c86',
  },
  {
    id: 'node-pwr-03',
    name: 'Power Meter C',
    sku: 'IOT-PWR3',
    category: 'Field Nodes',
    spec: 'MQTT · factory/line2/power',
    whyNeeded: 'Reports kW load from Line 2 motor drives.',
    acceptsSockets: ['slot-3'],
    accentColor: '#1b7f4b',
  },
  {
    id: 'edge-gw',
    name: 'Edge Gateway Tower',
    sku: 'GW-LTE',
    category: 'Infrastructure',
    spec: 'Dual-band Wi-Fi / LTE',
    whyNeeded: 'Aggregates local sensor packets and forwards them to the cloud broker.',
    acceptsSockets: ['gw-bay'],
    accentColor: '#c9ced8',
  },
  {
    id: 'cloud-broker',
    name: 'MQTT Cloud Broker',
    sku: 'BRK-CLS',
    category: 'Infrastructure',
    spec: 'QoS 0/1/2 · TLS 1.3',
    whyNeeded: 'Routes wildcard subscriptions and sends PUBACK confirmations.',
    acceptsSockets: ['cloud-bay'],
    accentColor: '#0e7c86',
  },
];

const IOT_PINS: TerminalPin[] = [
  { id: 'NODE_1', componentId: 'n1', label: 'Node A TX', kind: 'net_link', position: [-4.6, 1.35, -2.4], color: 0x38bdf8, cssColor: '#38bdf8' },
  { id: 'NODE_2', componentId: 'n2', label: 'Node B TX', kind: 'net_link', position: [-4.8, 1.35, 0.4], color: 0x38bdf8, cssColor: '#38bdf8' },
  { id: 'NODE_3', componentId: 'n3', label: 'Node C TX', kind: 'net_link', position: [-4.2, 1.35, 2.8], color: 0x38bdf8, cssColor: '#38bdf8' },
  { id: 'GW_IN', componentId: 'gw', label: 'Gateway IN', kind: 'net_link', position: [-0.4, 1.35, 0], color: 0x38bdf8, cssColor: '#38bdf8' },
  { id: 'GW_OUT', componentId: 'gw', label: 'Gateway UP', kind: 'net_link', position: [0.4, 1.5, -0.2], color: 0x38bdf8, cssColor: '#38bdf8' },
  { id: 'BROKER_IN', componentId: 'broker', label: 'Broker IN', kind: 'net_link', position: [4.1, 2.2, -2.2], color: 0x38bdf8, cssColor: '#38bdf8' },
];

const DEFAULT_IOT_WIRES: [string, string][] = [
  ['NODE_1', 'GW_IN'],
  ['NODE_2', 'GW_IN'],
  ['NODE_3', 'GW_IN'],
  ['GW_OUT', 'BROKER_IN'],
];

export function IotLabView() {
  const lab = getLabById('iot');
  const activeMission = useLabStore((s) => s.activeMissions.iot ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('node-temp-01');
  const [state, setState] = useState<IotState>(INITIAL_IOT_STATE);
  const [wires, setWires] = useState<WireConnection[]>(() =>
    DEFAULT_IOT_WIRES.map(([a, b]) => createWireConnection(IOT_PINS, a, b).wire!).filter(Boolean)
  );
  const [pendingPinId, setPendingPinId] = useState<string | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const selectedItemRef = useRef(selectedItemId);
  selectedItemRef.current = selectedItemId;

  const uplinkOk = hasValidWire(wires, 'GW_OUT', 'BROKER_IN');
  const linkedNodeCount = ['NODE_1', 'NODE_2', 'NODE_3'].filter((id) =>
    hasValidWire(wires, id, 'GW_IN')
  ).length;

  const syncConnections = useCallback((nextWires: WireConnection[]) => {
    const up = hasValidWire(nextWires, 'GW_OUT', 'BROKER_IN');
    setState((prev) => ({
      ...prev,
      brokerOnline: up,
      devices: prev.devices.map((d, idx) => {
        if (idx === 0) return { ...d, connected: hasValidWire(nextWires, 'NODE_1', 'GW_IN') };
        if (idx === 1) return { ...d, connected: hasValidWire(nextWires, 'NODE_2', 'GW_IN') };
        if (idx === 2) return { ...d, connected: hasValidWire(nextWires, 'NODE_3', 'GW_IN') };
        return d;
      }),
    }));
  }, []);

  const { telemetry, alerts: baseAlerts } = useMemo(() => getIotTelemetry(state), [state]);
  const alerts = useMemo(() => {
    const extra = [] as typeof baseAlerts;
    if (!uplinkOk) {
      extra.push({
        id: 'uplink-missing',
        severity: 'error',
        title: 'Gateway Uplink Unwired',
        detail: 'Connect Gateway UP → Broker IN in the Wiring tab to stream telemetry to the cloud.',
      });
    }
    return [...extra, ...baseAlerts];
  }, [uplinkOk, baseAlerts]);

  const validation = useMemo(() => validateIotMission(activeMission, state), [activeMission, state]);

  useEffect(() => {
    if (validation.passed) markComplete(lab.missions[activeMission].id);
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  // Periodic edge telemetry events from connected devices
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        if (!prev.brokerOnline || !prev.gatewayOnline) return prev;
        const active = prev.devices.filter((d) => d.connected);
        if (active.length === 0) return prev;
        const dev = active[prev.totalSent % active.length];
        const fakeVal = (23.5 + ((prev.totalSent * 7) % 12) * 0.4).toFixed(1);
        return publishEvent(prev, {
          deviceId: dev.id,
          topic: dev.topic,
          payload: dev.topic.includes('temp')
            ? `{"tempC":${fakeVal}}`
            : dev.topic.includes('vib')
            ? `{"rms":${(1.2 + (prev.totalSent % 5) * 0.2).toFixed(1)}}`
            : `{"w":${410 + (prev.totalSent % 8) * 15}}`,
        });
      });
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const handlePublish = () => {
    try {
      JSON.parse(state.publishPayload);
    } catch {
      labAudio.alert();
      return;
    }
    labAudio.ping();
    setState((prev) => publishEvent(prev));
  };

  const handleAddDevice = () => {
    labAudio.snap();
    setState((prev) => {
      const idx = prev.devices.length + 1;
      const newDev = {
        id: `node-ext-0${idx}`,
        name: `Sensor Node ${idx}`,
        topic: `factory/line${idx}/temp`,
        connected: true,
        lastValue: '—',
      };
      return { ...prev, devices: [...prev.devices, newDev] };
    });
  };

  const handleConnectPins = useCallback(
    (fromId: string, toId: string) => {
      const res = createWireConnection(IOT_PINS, fromId, toId);
      if (!res.wire) return;
      if (res.wire.valid) labAudio.snap();
      else labAudio.alert();
      setWires((prev) => {
        if (prev.some((w) => w.id === res.wire!.id)) return prev;
        const next = [...prev, res.wire!];
        syncConnections(next);
        return next;
      });
      setPendingPinId(null);
    },
    [syncConnections]
  );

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
    const built = DEFAULT_IOT_WIRES.map(([a, b]) => createWireConnection(IOT_PINS, a, b).wire!).filter(Boolean);
    setWires(built);
    syncConnections(built);
    setPendingPinId(null);
  }, [syncConnections]);

  const handleDropItem = useCallback(
    (itemId: string) => {
      labAudio.snap();
      if (itemId === 'edge-gw') {
        setState((p) => ({ ...p, gatewayOnline: true }));
      } else if (itemId === 'cloud-broker') {
        setState((p) => ({ ...p, brokerOnline: true }));
      } else {
        setState((p) => ({
          ...p,
          devices: p.devices.map((d) => (d.id === itemId ? { ...d, connected: true } : d)),
        }));
      }
      setSelectedItemId(itemId);
    },
    []
  );

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(INITIAL_IOT_STATE);
    const built = DEFAULT_IOT_WIRES.map(([a, b]) => createWireConnection(IOT_PINS, a, b).wire!).filter(Boolean);
    setWires(built);
    setPendingPinId(null);
    setStepIdx(0);
  }, []);

  const mountedCounts = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {
      'edge-gw': state.gatewayOnline ? 1 : 0,
      'cloud-broker': state.brokerOnline ? 1 : 0,
    };
    state.devices.forEach((d) => {
      map[d.id] = d.connected ? 1 : 0;
    });
    return map;
  }, [state.gatewayOnline, state.brokerOnline, state.devices]);

  const guidedSteps = useMemo(
    () => [
      {
        title: 'Inspect Network Links',
        instruction: 'Open the Wiring tab and confirm Nodes A–C link to Gateway IN and Gateway UP links to Broker IN.',
        why: 'Network links use the dedicated signal link class so data buses stay isolated from power lines.',
        hint: 'Try disconnecting and reconnecting a link or click Auto-Link Topology.',
        expectedOutcome: '3 field nodes + Gateway uplink show valid blue links.',
        completed: linkedNodeCount >= 3 && uplinkOk,
      },
      {
        title: 'Verify Broker & Gateway',
        instruction: 'Ensure both Gateway and Cloud Broker are ONLINE in Properties.',
        why: 'If either relay drops offline, QoS 1+ frames buffer inside the retry queue.',
        hint: 'Keep both green ONLINE toggles active.',
        expectedOutcome: 'Packet pulses animate from pedestals through the gateway to the cloud rack.',
        completed: state.gatewayOnline && state.brokerOnline,
      },
      {
        title: 'Publish Valid JSON Payload',
        instruction: 'Keep QoS ≥ 1 and click Publish Payload with a valid JSON string.',
        why: 'Structured JSON payloads allow downstream dashboards and rules to parse keys reliably.',
        hint: 'Default topic factory/line1/temp matches subscription factory/+/temp.',
        expectedOutcome: 'Delivered counter increments and ACK status appears in the log.',
        completed: state.totalDelivered >= 1,
      },
      {
        title: 'Complete Edge Commissioning',
        instruction: 'Let telemetry reach ≥ 5 delivered packets with zero dropped uplink.',
        why: 'Sustained delivery proves end-to-end commissioning stability.',
        hint: 'Click Publish Payload a couple more times or wait for the automatic heartbeat.',
        expectedOutcome: 'Mission status turns VERIFIED.',
        completed: validation.passed,
      },
    ],
    [linkedNodeCount, uplinkOk, state.gatewayOnline, state.brokerOnline, state.totalDelivered, validation.passed]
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

    const pickables: THREE.Object3D[] = [];

    const gwGroup = new THREE.Group();
    gwGroup.position.set(0, 0, 0);
    gwGroup.add(createContactShadow(1.3, 0.2));
    const gwBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.25, 1.5), mats.darkAnodized);
    gwBase.position.y = 0.125;
    gwBase.castShadow = true;
    gwBase.userData.iotTarget = 'edge-gw';
    gwGroup.add(gwBase);
    pickables.push(gwBase);
    const gwBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.45, 0.85), mats.chrome);
    gwBody.position.y = 0.95;
    gwBody.castShadow = true;
    gwBody.userData.iotTarget = 'edge-gw';
    gwGroup.add(gwBody);
    pickables.push(gwBody);
    const gwLedMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x16a34a,
      emissiveIntensity: 1.2,
    });
    const gwLed = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.08), gwLedMat);
    gwLed.position.set(0, 1.42, 0.42);
    gwGroup.add(gwLed);
    for (const ax of [-0.36, 0.36]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.0, 12), mats.darkAnodized);
      ant.position.set(ax, 2.15, -0.15);
      gwGroup.add(ant);
    }
    scene.add(gwGroup);

    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(4.5, 0, -2.5);
    cloudGroup.add(createContactShadow(2.0, 0.2));
    for (let i = 0; i < 3; i++) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.6 - i * 0.22, 1.25), mats.darkAnodized);
      rack.position.set((i - 1) * 1.05, (2.6 - i * 0.22) / 2, 0);
      rack.castShadow = true;
      rack.userData.iotTarget = 'cloud-broker';
      cloudGroup.add(rack);
      pickables.push(rack);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.05), mats.yellow);
      trim.position.set((i - 1) * 1.05, 2.1 - i * 0.22, 0.63);
      cloudGroup.add(trim);
    }
    const cloudStatusMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x16a34a,
      emissiveIntensity: 1.2,
    });
    const cloudRing = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.07, 12, 32), cloudStatusMat);
    cloudRing.rotation.x = Math.PI / 2;
    cloudRing.position.set(0, 3.0, 0);
    cloudGroup.add(cloudRing);
    scene.add(cloudGroup);

    const cloudCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 1.5, -0.2),
      new THREE.Vector3(2.2, 2.8, -1.2),
      new THREE.Vector3(4.1, 2.2, -2.2),
    ]);
    const cloudCableMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.25 });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(cloudCurve, 28, 0.045, 8, false), cloudCableMat));

    const sensorCoords: [number, number][] = [
      [-4.6, -2.4],
      [-4.8, 0.4],
      [-4.2, 2.8],
      [-2.1, 3.6],
    ];
    const sensorGroups: THREE.Group[] = [];
    const sensorLedMats: THREE.MeshStandardMaterial[] = [];
    const sensorCurves: THREE.CatmullRomCurve3[] = [];
    const sensorCableMeshes: THREE.Mesh[] = [];

    const slot4Wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.95, 1.45, 0.95)),
      new THREE.LineBasicMaterial({ color: 0x0e7c86, transparent: true, opacity: 0.72 })
    );
    slot4Wire.position.set(sensorCoords[3][0], 0.75, sensorCoords[3][1]);
    scene.add(slot4Wire);

    const slot4Hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.5, 1.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    slot4Hit.position.set(sensorCoords[3][0], 0.75, sensorCoords[3][1]);
    slot4Hit.userData.iotTarget = 'add-slot-4';
    scene.add(slot4Hit);
    pickables.push(slot4Hit);

    sensorCoords.forEach(([sx, sz], i) => {
      const g = new THREE.Group();
      g.position.set(sx, 0, sz);
      g.add(createContactShadow(0.75, 0.16));
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.85, 16), mats.offWhite);
      ped.position.y = 0.425;
      ped.castShadow = true;
      ped.userData.iotNodeIndex = i;
      g.add(ped);
      pickables.push(ped);
      const pod = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.52, 0.62),
        i % 2 === 0 ? mats.yellow : mats.darkAnodized
      );
      pod.position.y = 1.12;
      pod.castShadow = true;
      pod.userData.iotNodeIndex = i;
      g.add(pod);
      pickables.push(pod);
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        emissive: 0x16a34a,
        emissiveIntensity: 1.2,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), ledMat);
      bulb.position.y = 1.5;
      g.add(bulb);
      sensorLedMats.push(ledMat);
      sensorGroups.push(g);
      scene.add(g);

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.35, sz),
        new THREE.Vector3(sx * 0.45, 2.1, sz * 0.45),
        new THREE.Vector3(0, 1.35, 0),
      ]);
      sensorCurves.push(curve);
      const cableMesh = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 22, 0.032, 8, false),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.35 })
      );
      sensorCableMeshes.push(cableMesh);
      scene.add(cableMesh);
    });

    const selectRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.8, 32),
      new THREE.MeshBasicMaterial({ color: 0x0e7c86, side: THREE.DoubleSide })
    );
    selectRing.rotation.x = -Math.PI / 2;
    selectRing.position.y = 0.02;
    selectRing.visible = false;
    scene.add(selectRing);

    const pulseGeo = new THREE.SphereGeometry(0.12, 12, 10);
    const pulses: ActivePulse[] = [];
    let lastPulseSeq = 0;

    return {
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const hits = raycaster.intersectObjects(pickables, false);
        const hit = hits.find((h: THREE.Intersection) => h.object.visible || h.object === slot4Hit);
        if (!hit) return;
        const target = hit.object.userData.iotTarget as string | undefined;
        const nodeIdx = hit.object.userData.iotNodeIndex as number | undefined;
        if (target === 'edge-gw') {
          setSelectedItemId('edge-gw');
          setState((p) => {
            labAudio.toggle(!p.gatewayOnline);
            return { ...p, gatewayOnline: !p.gatewayOnline };
          });
        } else if (target === 'cloud-broker') {
          setSelectedItemId('cloud-broker');
          setState((p) => {
            labAudio.toggle(!p.brokerOnline);
            return { ...p, brokerOnline: !p.brokerOnline };
          });
        } else if (target === 'add-slot-4' && stateRef.current.devices.length < 4) {
          handleAddDevice();
        } else if (nodeIdx !== undefined && stateRef.current.devices[nodeIdx]) {
          const dev = stateRef.current.devices[nodeIdx];
          setSelectedItemId(dev.id);
          labAudio.toggle(!dev.connected);
          setState((p) => ({
            ...p,
            devices: p.devices.map((d, i) => (i === nodeIdx ? { ...d, connected: !d.connected } : d)),
          }));
        }
      },
      update: (dt: number) => {
        const s = stateRef.current;
        const selId = selectedItemRef.current;

        gwLedMat.color.setHex(s.gatewayOnline ? 0x16a34a : 0xdc2626);
        gwLedMat.emissive.setHex(s.gatewayOnline ? 0x16a34a : 0xdc2626);
        cloudStatusMat.color.setHex(s.brokerOnline ? 0x16a34a : 0xdc2626);
        cloudStatusMat.emissive.setHex(s.brokerOnline ? 0x16a34a : 0xdc2626);
        cloudCableMat.color.setHex(s.brokerOnline && s.gatewayOnline ? 0x0284c7 : 0xcbd5e1);

        const has4 = s.devices.length >= 4;
        sensorGroups[3].visible = has4;
        sensorCableMeshes[3].visible = has4;
        slot4Wire.visible = !has4;
        slot4Hit.visible = !has4;

        sensorLedMats.forEach((m, i) => {
          const on = Boolean(s.devices[i]?.connected);
          m.color.setHex(on ? 0x16a34a : 0x9ca3af);
          m.emissive.setHex(on ? 0x16a34a : 0x4b5563);
          m.emissiveIntensity = on ? 1.2 : 0.15;
          if (sensorCableMeshes[i]) {
            (sensorCableMeshes[i].material as THREE.MeshStandardMaterial).color.setHex(
              on ? 0x475569 : 0xcbd5e1
            );
          }
        });

        // Update ground selection ring
        if (selId === 'edge-gw') {
          selectRing.visible = true;
          selectRing.position.set(0, 0.02, 0);
          selectRing.scale.set(1.6, 1.6, 1);
        } else if (selId === 'cloud-broker') {
          selectRing.visible = true;
          selectRing.position.set(4.5, 0.02, -2.5);
          selectRing.scale.set(2.4, 2.4, 1);
        } else {
          const idx = s.devices.findIndex((d) => d.id === selId);
          if (idx >= 0 && idx < sensorCoords.length) {
            selectRing.visible = true;
            selectRing.position.set(sensorCoords[idx][0], 0.02, sensorCoords[idx][1]);
            selectRing.scale.set(1, 1, 1);
          } else {
            selectRing.visible = false;
          }
        }

        if (s.pulseSeq !== lastPulseSeq) {
          const delta = Math.min(3, s.pulseSeq - lastPulseSeq);
          lastPulseSeq = s.pulseSeq;
          const activeCount = Math.min(s.devices.length, sensorCurves.length);
          for (let k = 0; k < delta; k++) {
            const devIdx = activeCount > 0 ? (s.totalSent + k) % activeCount : 0;
            const matA = new THREE.MeshBasicMaterial({ color: 0xd97706 });
            const mA = new THREE.Mesh(pulseGeo, matA);
            scene.add(mA);
            pulses.push({ mesh: mA, curve: sensorCurves[devIdx], t: 0 });

            const matB = new THREE.MeshBasicMaterial({ color: 0x0284c7 });
            const mB = new THREE.Mesh(pulseGeo, matB);
            scene.add(mB);
            pulses.push({ mesh: mB, curve: cloudCurve, t: -0.35 });
          }
        }

        const speed = Math.max(0.4, 1.3 - s.latencyMs / 350);
        for (let i = pulses.length - 1; i >= 0; i--) {
          const p = pulses[i];
          p.t += dt * speed;
          if (p.t >= 1) {
            scene.remove(p.mesh);
            (p.mesh.material as THREE.Material).dispose();
            pulses.splice(i, 1);
          } else if (p.t >= 0) {
            p.mesh.visible = true;
            p.curve.getPointAt(p.t, p.mesh.position);
          } else {
            p.mesh.visible = false;
          }
        }
      },
    };
  }, []);

  const inspector = (
    <div className="space-y-2">
      <button
        onClick={handleAutoWire}
        className={`w-full py-1.5 px-2.5 rounded-[4px] border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
          linkedNodeCount >= 3 && uplinkOk
            ? 'bg-[#eef6f1] border-[#b7dac5] text-[#1b7f4b]'
            : 'bg-[#f4f6f8] border-[#c8ced8] text-[#14171d] hover:border-[#0e7c86] hover:text-[#0e7c86]'
        }`}
      >
        <Cable className="w-3.5 h-3.5" />
        <span>
          {linkedNodeCount >= 3 && uplinkOk ? 'Topology Linked (4/4)' : 'Auto-Link Network Topology'}
        </span>
      </button>

      <InspectorSection
        title="Gateway & Broker"
        badge={state.gatewayOnline && state.brokerOnline ? 'ONLINE' : 'DEGRADED'}
        defaultOpen
      >
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              labAudio.toggle(!state.gatewayOnline);
              setState((p) => ({ ...p, gatewayOnline: !p.gatewayOnline }));
            }}
            className={`py-1.5 px-2 rounded-[4px] text-[10.5px] font-medium border cursor-pointer transition-colors ${
              state.gatewayOnline
                ? 'bg-[#eef6f1] text-[#1b7f4b] border-[#b7dac5]'
                : 'bg-[#fdf2f2] text-[#c23030] border-[#e7baba]'
            }`}
          >
            Gateway: {state.gatewayOnline ? 'ONLINE' : 'OFFLINE'}
          </button>
          <button
            onClick={() => {
              labAudio.toggle(!state.brokerOnline);
              setState((p) => ({ ...p, brokerOnline: !p.brokerOnline }));
            }}
            className={`py-1.5 px-2 rounded-[4px] text-[10.5px] font-medium border cursor-pointer transition-colors ${
              state.brokerOnline
                ? 'bg-[#eef6f1] text-[#1b7f4b] border-[#b7dac5]'
                : 'bg-[#fdf2f2] text-[#c23030] border-[#e7baba]'
            }`}
          >
            Broker: {state.brokerOnline ? 'ONLINE' : 'OFFLINE'}
          </button>
        </div>
        {state.retryQueueCount > 0 && (
          <button
            onClick={() => {
              labAudio.ping();
              setState(flushRetryQueue);
            }}
            className="w-full py-1.5 rounded-[4px] bg-[#14171d] hover:bg-[#232833] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#0e7c86]" />
            <span>Flush Retry Queue ({state.retryQueueCount})</span>
          </button>
        )}
      </InspectorSection>

      <InspectorSection
        title="MQTT Publish / Subscribe"
        badge={`QoS ${state.qos}`}
        defaultOpen
      >
        <div className="grid grid-cols-3 gap-1.5">
          <input
            value={state.subscription}
            onChange={(e) => setState((p) => ({ ...p, subscription: e.target.value }))}
            placeholder="Sub topic"
            className="col-span-2 px-2 py-1 bg-[#f7f8fa] text-[#14171d] border border-[#d8dce3] rounded-[3px] font-mono-tech text-[11px] focus:outline-none focus:border-[#0e7c86]"
          />
          <select
            value={state.qos}
            onChange={(e) => setState((p) => ({ ...p, qos: Number(e.target.value) as 0 | 1 | 2 }))}
            className="px-1.5 py-1 bg-[#f7f8fa] text-[#14171d] border border-[#d8dce3] rounded-[3px] font-mono-tech text-[11px] focus:outline-none focus:border-[#0e7c86]"
          >
            <option value={0}>QoS 0</option>
            <option value={1}>QoS 1</option>
            <option value={2}>QoS 2</option>
          </select>
        </div>
        <input
          value={state.publishTopic}
          onChange={(e) => setState((p) => ({ ...p, publishTopic: e.target.value }))}
          className="w-full px-2 py-1 bg-[#f7f8fa] text-[#14171d] border border-[#d8dce3] rounded-[3px] font-mono-tech text-[11px] focus:outline-none focus:border-[#0e7c86]"
        />
        <input
          value={state.publishPayload}
          onChange={(e) => setState((p) => ({ ...p, publishPayload: e.target.value }))}
          className="w-full px-2 py-1 bg-[#f7f8fa] text-[#14171d] border border-[#d8dce3] rounded-[3px] font-mono-tech text-[11px] focus:outline-none focus:border-[#0e7c86]"
        />
        <button
          onClick={handlePublish}
          className="w-full py-1.5 rounded-[4px] bg-[#14171d] hover:bg-[#232833] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Publish Payload</span>
        </button>
      </InspectorSection>

      <InspectorSection
        title="Network Link Tuning"
        badge={`${state.latencyMs}ms · ${state.packetLossPct}%`}
        defaultOpen={false}
      >
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="font-medium text-[#14171d]">Simulated Latency</span>
            <span className="font-mono-tech tabular-nums text-[#0e7c86]">{state.latencyMs} ms</span>
          </div>
          <input
            type="range"
            min={10}
            max={400}
            step={5}
            value={state.latencyMs}
            onChange={(e) => setState((p) => ({ ...p, latencyMs: Number(e.target.value) }))}
            className="cp-slider"
          />
        </div>
        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="font-medium text-[#14171d]">Packet Loss</span>
            <span className="font-mono-tech tabular-nums text-[#4e5563]">{state.packetLossPct}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            step={5}
            value={state.packetLossPct}
            onChange={(e) =>
              setState((p) => ({
                ...p,
                packetLossPct: Number(e.target.value),
                hadFaultEvent: p.hadFaultEvent || Number(e.target.value) >= 20,
              }))
            }
            className="cp-slider"
          />
        </div>
      </InspectorSection>

      <InspectorSection
        title="Registered Devices"
        badge={`${state.devices.filter((d) => d.connected).length}/${state.devices.length}`}
        defaultOpen={false}
      >
        <div className="flex justify-end">
          <button
            onClick={handleAddDevice}
            className="text-[10.5px] font-medium text-[#0e7c86] flex items-center gap-0.5 hover:underline cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add Node
          </button>
        </div>
        {state.devices.map((d) => {
          const isSel = selectedItemId === d.id;
          return (
            <div
              key={d.id}
              onClick={() => setSelectedItemId(d.id)}
              className={`flex items-center justify-between px-2 py-1.5 rounded-[4px] border text-[11px] cursor-pointer transition-colors ${
                isSel ? 'border-[#0e7c86] bg-[#edf6f7]' : 'border-[#e3e6ec] bg-[#fafbfc] hover:border-[#c8ced8]'
              }`}
            >
              <div className="min-w-0">
                <div className="font-medium text-[#14171d] truncate">{d.name}</div>
                <div className="font-mono-tech text-[9.5px] text-[#737b8b] truncate">{d.topic}</div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setState((p) => ({
                    ...p,
                    devices: p.devices.map((item) =>
                      item.id === d.id ? { ...item, connected: !item.connected } : item
                    ),
                  }));
                }}
                className={`px-2 py-0.5 rounded-[3px] font-mono-tech text-[9.5px] cursor-pointer border ${
                  d.connected
                    ? 'bg-[#0e7c86] text-white border-[#0e7c86] font-medium'
                    : 'bg-white text-[#737b8b] border-[#d8dce3]'
                }`}
              >
                {d.connected ? 'ON' : 'OFF'}
              </button>
            </div>
          );
        })}
        <p className="text-[10px] text-[#737b8b] leading-snug">
          Click any 3D field node, the Gateway tower, or the Cloud rack to toggle status directly.
        </p>
      </InspectorSection>
    </div>
  );

  const bottomPanel = (
    <div className="h-full grid grid-cols-1 md:grid-cols-12 gap-2.5 p-2 bg-[#f7f8fa]">
      <div className="md:col-span-5 min-h-0 flex flex-col">
        <SparkChart
          title="Link Latency (RTT)"
          unit="ms"
          min={0}
          max={400}
          height={64}
          series={[{ label: 'RTT', color: '#0e7c86', values: state.latencyHistory }]}
        />
      </div>
      <div className="md:col-span-7 min-h-0 flex flex-col bg-white border border-[#d8dce3] rounded-[4px] overflow-hidden">
        <div className="px-2.5 py-1 border-b border-[#e3e6ec] bg-[#fafbfc] flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#737b8b]">
            MQTT Broker Message Log
          </span>
          <span className="font-mono-tech text-[10px] tabular-nums text-[#4e5563]">
            Sent {state.totalSent} · Ack {state.totalDelivered} · Q {state.retryQueueCount}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto cp-scroll px-2.5 py-1 font-mono-tech text-[10px] space-y-0.5">
          {state.messages.length === 0 ? (
            <div className="text-[#737b8b] py-1">Waiting for broker traffic...</div>
          ) : (
            state.messages.slice(0, 14).map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 border-b border-[#f0f2f5] last:border-0 py-0.5">
                <span className="truncate text-[#14171d]">
                  <span
                    className={
                      m.status === 'ACKED'
                        ? 'text-[#1b7f4b] font-semibold'
                        : m.status === 'QUEUED'
                        ? 'text-[#b45309] font-semibold'
                        : 'text-[#c23030] font-semibold'
                    }
                  >
                    [{m.status}]
                  </span>{' '}
                  {m.topic}{' '}
                  <span className="text-[#737b8b]">{m.payload}</span>
                </span>
                <span className="text-[#737b8b] shrink-0">Q{m.qos}</span>
              </div>
            ))
          )}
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
      inventory={IOT_INVENTORY}
      mountedCounts={mountedCounts}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleDropItem}
      pins={IOT_PINS}
      wires={wires}
      pendingPinId={pendingPinId}
      onPinClick={handlePinClick}
      onConnectPins={handleConnectPins}
      onCancelPendingPin={() => setPendingPinId(null)}
      recommendedWirePins={DEFAULT_IOT_WIRES.find(([a, b]) => !hasValidWire(wires, a, b))}
      onRemoveWire={(id) =>
        setWires((prev) => {
          const next = prev.filter((w) => w.id !== id);
          syncConnections(next);
          return next;
        })
      }
      onUndoWire={() =>
        setWires((prev) => {
          const next = prev.slice(0, -1);
          syncConnections(next);
          return next;
        })
      }
      onClearWires={() => {
        setWires([]);
        syncConnections([]);
      }}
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
      bottomPanelLabel="MQTT Broker & Signal"
      bottomPanelHeight={132}
      bottomPanelDefaultOpen
      viewport={
        <SharedViewport
          cameraPos={[0.5, 6.2, 10.6]}
          cameraTarget={[0, 1.0, 0.2]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={10}
        />
      }
    />
  );
}
