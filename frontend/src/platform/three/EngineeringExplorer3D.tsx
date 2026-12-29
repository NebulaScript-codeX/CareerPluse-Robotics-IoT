import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Eye, Layers, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { Studio3DModelId } from '../types/lessonActivities';
import { buildM14to18StudioModel } from './studioModelsM14to18';
import {
  createRealismKit,
  M13_TO_18_STUDIO_MODEL_IDS,
  makeBeveledBoxGeo,
  setupStudioLightingM13to18,
} from './realismM13to18';
import {
  isObjectVisibleInHierarchy,
  makeCarbonWeaveTexture,
  makeContactShadowTexture,
  makeHazardStripeTexture,
  makeLineTrackTexture,
  makePcbTexture,
  makePlasterWallTexture,
  makeWoodFloorTexture,
  tagPickableMesh,
} from './studioVisuals';

export interface ExplorerPartMeta {
  id: string;
  name: string;
  layer: string;
  functionText: string;
  howItWorks?: string;
  realWorldApp?: string;
  whyUsed: string;
  specs: string;
  explodeVec: [number, number, number];
}

interface PartHandle {
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
  meshes: THREE.Mesh[];
  meta: ExplorerPartMeta;
}

interface BuiltModel {
  root: THREE.Group;
  parts: PartHandle[];
  layers: string[];
  defaultCamPos: THREE.Vector3;
  defaultTarget: THREE.Vector3;
  /** Optional dynamic update callback driven by live lesson sliders/toggles */
  updateLive?: (dt: number, elapsed: number, live: LiveStudioParams) => void;
}

export interface LiveStudioParams {
  brightness?: number; // 0..100 for smart_room
  fanOn?: boolean;
  personX?: number; // -1..1 for smart_room PIR
  motorRpm?: number; // 0..1800 for industrial_cell
  conveyorOn?: boolean;
  secureMode?: boolean; // secure_gateway
  robotSteer?: number; // -1..1 for amr_drive / line_track_arena
  lidarRpm?: number; // 0..300
}

const _vec3 = new THREE.Vector3();
const _targetVec = new THREE.Vector3();
const _highlightColor = new THREE.Color('#C7A42E');
const _hoverColor = new THREE.Color('#0284C7');
const _zeroColor = new THREE.Color('#000000');

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeMat(
  color: number,
  roughness: number,
  metalness: number,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function makePart(meta: ExplorerPartMeta): PartHandle {
  const group = new THREE.Group();
  group.name = meta.id;
  return {
    group,
    basePos: new THREE.Vector3(),
    explodeVec: new THREE.Vector3(...meta.explodeVec),
    meshes: [],
    meta,
  };
}

function addMesh(
  part: PartHandle,
  geom: THREE.BufferGeometry,
  mat: THREE.MeshStandardMaterial,
  pos?: [number, number, number],
  rot?: [number, number, number],
  castShadow = true,
  outline = false
): THREE.Mesh {
  const m = new THREE.Mesh(geom, mat);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  tagPickableMesh(m, part.meta.id, { outline, outlineColor: 0x0f172a, outlineOpacity: 0.24 });
  part.group.add(m);
  part.meshes.push(m);
  return m;
}

function finalizePart(root: THREE.Group, part: PartHandle) {
  part.basePos.copy(part.group.position);
  root.add(part.group);
}

/* ==================== 8 Composite Multi-Part PBR Assemblies ==================== */

function buildIoTSensorNode(): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];

  // 1. Enclosure Base
  const base = makePart({
    id: 'enclosure_base',
    name: 'IP65 Enclosure Base',
    layer: 'Enclosure',
    functionText: 'Weather-sealed ABS housing anchoring PCB, battery, and cable glands.',
    whyUsed: 'Protects delicate 3.3 V electronics from dust, moisture, and mechanical shock.',
    specs: 'ABS · 92 × 62 × 32 mm · IP65',
    explodeVec: [0, -0.75, 0],
  });
  addMesh(base, new THREE.BoxGeometry(2.6, 0.28, 1.8), makeMat(0x2a2f36, 0.72, 0.08), [0, 0.14, 0]);
  addMesh(base, new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16), makeMat(0x525a64, 0.5, 0.25), [-1.38, 0.22, 0.3], [0, 0, Math.PI / 2]);
  addMesh(base, new THREE.CylinderGeometry(0.1, 0.1, 0.34, 16), makeMat(0x525a64, 0.5, 0.25), [-1.38, 0.22, -0.3], [0, 0, Math.PI / 2]);
  parts.push(base);
  finalizePart(root, base);

  // 2. LiFePO4 Battery
  const batt = makePart({
    id: 'battery_pack',
    name: 'LiFePO4 3.2V Cell',
    layer: 'Power',
    functionText: 'Rechargeable power pack supplying autonomous remote nodes between solar charges.',
    whyUsed: 'Flat discharge curve and >2,000 cycle life suit outdoor IoT deployments.',
    specs: '3.2 V · 1800 mAh · Protected BMS',
    explodeVec: [-0.95, 0.15, 0.5],
  });
  addMesh(batt, new THREE.BoxGeometry(1.05, 0.26, 0.65), makeMat(0x2563eb, 0.45, 0.2), [-0.55, 0.42, 0.38]);
  addMesh(batt, new THREE.BoxGeometry(0.18, 0.2, 0.22), makeMat(0xc7a42e, 0.28, 0.85), [-0.02, 0.42, 0.38]);
  parts.push(batt);
  finalizePart(root, batt);

  // 3. Main Carrier PCB
  const pcb = makePart({
    id: 'carrier_pcb',
    name: '2-Layer Carrier PCB',
    layer: 'Electronics',
    functionText: 'Routes 3.3 V regulated power, I²C sensor buses, and ESD protection traces.',
    whyUsed: 'Replaces fragile jumper wires with controlled-impedance copper routing.',
    specs: 'FR-4 1.6 mm · ENIG Gold Finish',
    explodeVec: [0, 0.35, 0],
  });
  addMesh(pcb, new THREE.BoxGeometry(2.3, 0.08, 1.5), makeMat(0x165a44, 0.42, 0.18), [0, 0.62, 0]);
  addMesh(pcb, new THREE.BoxGeometry(0.24, 0.14, 0.2), makeMat(0x1f2428, 0.55, 0.2), [-0.82, 0.72, -0.42]); // voltage reg
  addMesh(pcb, new THREE.CylinderGeometry(0.08, 0.08, 0.2, 16), makeMat(0x9ca3af, 0.22, 0.85), [-0.46, 0.74, -0.42]); // bulk cap
  parts.push(pcb);
  finalizePart(root, pcb);

  // 4. ESP-WROOM-32 RF Module
  const mcu = makePart({
    id: 'esp32_module',
    name: 'ESP-WROOM-32 Microcontroller',
    layer: 'Electronics',
    functionText: 'Dual-core MCU reading sensors, signing JSON payloads, and managing TLS sockets.',
    whyUsed: 'Integrates Wi-Fi, BLE, hardware AES/SHA acceleration, and deep sleep in one chip.',
    specs: '240 MHz Dual-Core · 520 KB SRAM · 3.3 V',
    explodeVec: [0.35, 0.9, 0.1],
  });
  addMesh(mcu, new THREE.BoxGeometry(0.76, 0.18, 0.68), makeMat(0xb8c0c8, 0.22, 0.88), [0.15, 0.76, 0]);
  addMesh(mcu, new THREE.BoxGeometry(0.32, 0.04, 0.26), makeMat(0x18181b, 0.5, 0.3), [0.15, 0.87, 0]);
  parts.push(mcu);
  finalizePart(root, mcu);

  // 5. PCB Trace Antenna
  const ant = makePart({
    id: 'pcb_antenna',
    name: '2.4 GHz PCB Trace Antenna',
    layer: 'RF / Wireless',
    functionText: 'Radiates and receives 2.4 GHz Wi-Fi and BLE frames in a copper-free keep-out zone.',
    whyUsed: 'Low-cost omni-directional antenna eliminating external whip connectors.',
    specs: '2.4–2.48 GHz · ~2 dBi Gain · 50 Ω',
    explodeVec: [1.1, 0.95, 0],
  });
  addMesh(ant, new THREE.BoxGeometry(0.36, 0.07, 0.66), makeMat(0x111827, 0.55, 0.15), [0.72, 0.71, 0]);
  for (let i = 0; i < 4; i++) {
    addMesh(ant, new THREE.BoxGeometry(0.28, 0.025, 0.045), makeMat(0xc7a42e, 0.25, 0.9), [0.72, 0.76, -0.22 + i * 0.14]);
  }
  parts.push(ant);
  finalizePart(root, ant);

  // 6. DHT22 Environmental Sensor Probe
  const sensor = makePart({
    id: 'dht22_probe',
    name: 'DHT22 Temp/Humidity Sensor',
    layer: 'Sensors',
    functionText: 'Captures ambient temperature and relative humidity for cloud telemetry frames.',
    whyUsed: 'Factory-calibrated digital signal avoids analog ADC noise drift.',
    specs: '−40 to +80 °C (±0.5 °C) · 0–100% RH',
    explodeVec: [0.25, 0.85, -1.05],
  });
  addMesh(sensor, new THREE.BoxGeometry(0.56, 0.28, 0.42), makeMat(0xf1f5f9, 0.48, 0.05), [-0.15, 0.8, -0.56]);
  for (let i = 0; i < 3; i++) {
    addMesh(sensor, new THREE.BoxGeometry(0.42, 0.03, 0.02), makeMat(0x334155, 0.6, 0.1), [-0.15, 0.74 + i * 0.06, -0.78]);
  }
  parts.push(sensor);
  finalizePart(root, sensor);

  // 7. Clear Protective Lid
  const lid = makePart({
    id: 'enclosure_lid',
    name: 'Polycarbonate Top Lid',
    layer: 'Enclosure',
    functionText: 'Seals the electronics cavity while keeping status LEDs visible for field techs.',
    whyUsed: 'RF-transparent plastic prevents attenuating the 2.4 GHz antenna signal.',
    specs: 'UV-Stabilized PC · Silicone Gasket',
    explodeVec: [0, 1.55, 0],
  });
  addMesh(
    lid,
    new THREE.BoxGeometry(2.6, 0.14, 1.8),
    makeMat(0xdce6f2, 0.22, 0.05, { transparent: true, opacity: 0.45, depthWrite: false }),
    [0, 1.15, 0],
    undefined,
    false
  );
  addMesh(lid, new THREE.BoxGeometry(2.64, 0.06, 0.08), makeMat(0x1f2937, 0.7, 0.1), [0, 1.08, 0.88]);
  addMesh(lid, new THREE.BoxGeometry(2.64, 0.06, 0.08), makeMat(0x1f2937, 0.7, 0.1), [0, 1.08, -0.88]);
  parts.push(lid);
  finalizePart(root, lid);

  return {
    root,
    parts,
    layers: ['Enclosure', 'Power', 'Electronics', 'RF / Wireless', 'Sensors'],
    defaultCamPos: new THREE.Vector3(3.4, 2.5, 3.6),
    defaultTarget: new THREE.Vector3(0, 0.55, 0),
  };
}

function buildCloudDbRack(): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];

  const frame = makePart({
    id: 'rack_frame',
    name: '19-Inch Server Rack Chassis',
    layer: 'Chassis',
    functionText: 'Grounded steel enclosure supplying airflow routing and vibration isolation.',
    whyUsed: 'Standardized U-height mounting lets cloud operators hot-swap failed nodes fast.',
    specs: '42U Rack · Cold-Rolled Steel · Dual PDU',
    explodeVec: [0, -0.4, -0.7],
  });
  addMesh(frame, new THREE.BoxGeometry(2.2, 2.8, 0.16), makeMat(0x1f2429, 0.55, 0.5), [0, 1.4, -0.72]);
  addMesh(frame, new THREE.BoxGeometry(0.14, 2.8, 1.5), makeMat(0x272d34, 0.52, 0.45), [-1.05, 1.4, 0]);
  addMesh(frame, new THREE.BoxGeometry(0.14, 2.8, 1.5), makeMat(0x272d34, 0.52, 0.45), [1.05, 1.4, 0]);
  addMesh(frame, new THREE.BoxGeometry(2.24, 0.14, 1.56), makeMat(0x181c20, 0.6, 0.4), [0, 0.07, 0]);
  addMesh(frame, new THREE.BoxGeometry(2.24, 0.14, 1.56), makeMat(0x181c20, 0.6, 0.4), [0, 2.75, 0]);
  parts.push(frame);
  finalizePart(root, frame);

  const apiNode = makePart({
    id: 'ingestion_blade',
    name: 'REST / MQTT Ingestion Node',
    layer: 'Ingestion',
    functionText: 'Authenticates devices, validates JSON schemas, and routes telemetry batches.',
    whyUsed: 'Stateless horizontal scaling absorbs fleet reconnect bursts smoothly.',
    specs: 'TLS 1.3 · 10 Gbps NIC · 50k msg/s',
    explodeVec: [0, 0.35, 1.1],
  });
  addMesh(apiNode, new THREE.BoxGeometry(1.9, 0.42, 1.25), makeMat(0x334155, 0.38, 0.65), [0, 2.28, 0.05]);
  addMesh(apiNode, new THREE.BoxGeometry(0.4, 0.14, 0.06), makeMat(0x0284c7, 0.35, 0.2), [-0.62, 2.28, 0.69]);
  addMesh(apiNode, new THREE.BoxGeometry(0.16, 0.12, 0.06), makeMat(0x22c55e, 0.3, 0.1, { emissive: 0x16a34a, emissiveIntensity: 0.6 }), [0.72, 2.28, 0.69]);
  parts.push(apiNode);
  finalizePart(root, apiNode);

  const tsdb = makePart({
    id: 'nvme_tsdb_array',
    name: 'Time-Series NVMe Storage Array',
    layer: 'Storage',
    functionText: 'Partitions telemetry by device tag + timestamp inside hot NVMe flash bays.',
    whyUsed: 'Columnar time-block compression shrinks IoT storage footprints by 8–12×.',
    specs: '6 × NVMe RAID-10 · Sub-10 ms Slice Query',
    explodeVec: [0.95, 0, 0.85],
  });
  addMesh(tsdb, new THREE.BoxGeometry(1.9, 0.66, 1.25), makeMat(0x1f2937, 0.42, 0.55), [0, 1.56, 0.05]);
  for (let i = 0; i < 6; i++) {
    addMesh(tsdb, new THREE.BoxGeometry(0.26, 0.46, 0.08), makeMat(0x475569, 0.32, 0.72), [-0.72 + i * 0.29, 1.56, 0.69]);
    addMesh(tsdb, new THREE.BoxGeometry(0.16, 0.04, 0.03), makeMat(0xc7a42e, 0.28, 0.85), [-0.72 + i * 0.29, 1.72, 0.74]);
  }
  parts.push(tsdb);
  finalizePart(root, tsdb);

  const indexNode = makePart({
    id: 'index_cache',
    name: 'Tag Index & Query Cache',
    layer: 'Compute',
    functionText: 'Accelerates multi-device rollups (AVG/MIN/MAX) and dashboard live polling.',
    whyUsed: 'Prevents repeated full-disk scans during concurrent control-room queries.',
    specs: '256 GB ECC RAM · LRU Hot Cache',
    explodeVec: [-0.95, 0, 0.85],
  });
  addMesh(indexNode, new THREE.BoxGeometry(1.9, 0.42, 1.25), makeMat(0x374151, 0.38, 0.58), [0, 0.88, 0.05]);
  addMesh(indexNode, new THREE.BoxGeometry(1.4, 0.08, 0.05), makeMat(0xc7a42e, 0.3, 0.75), [-0.15, 0.88, 0.69]);
  parts.push(indexNode);
  finalizePart(root, indexNode);

  const psu = makePart({
    id: 'redundant_psu',
    name: 'Redundant Hot-Swap PSU',
    layer: 'Power',
    functionText: 'Dual N+1 supplies prevent rack downtime if one utility feed fails.',
    whyUsed: 'Critical for 99.99% uptime telemetry ingestion pipelines.',
    specs: '2 × 1200 W · 80+ Platinum · Hot-Swap',
    explodeVec: [0, -0.35, 1.05],
  });
  addMesh(psu, new THREE.BoxGeometry(0.9, 0.36, 1.2), makeMat(0x111827, 0.5, 0.6), [-0.48, 0.36, 0.05]);
  addMesh(psu, new THREE.BoxGeometry(0.9, 0.36, 1.2), makeMat(0x111827, 0.5, 0.6), [0.48, 0.36, 0.05]);
  addMesh(psu, new THREE.BoxGeometry(0.18, 0.08, 0.05), makeMat(0xd97706, 0.4, 0.3), [-0.48, 0.36, 0.67]);
  addMesh(psu, new THREE.BoxGeometry(0.18, 0.08, 0.05), makeMat(0xd97706, 0.4, 0.3), [0.48, 0.36, 0.67]);
  parts.push(psu);
  finalizePart(root, psu);

  return {
    root,
    parts,
    layers: ['Chassis', 'Ingestion', 'Storage', 'Compute', 'Power'],
    defaultCamPos: new THREE.Vector3(3.8, 2.8, 4.4),
    defaultTarget: new THREE.Vector3(0, 1.35, 0),
  };
}

function buildSmartRoom(): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];

  const woodTex = makeWoodFloorTexture();
  const backWallTex = makePlasterWallTexture('#b7bec9', '#94a3b8');
  const sideWallTex = makePlasterWallTexture('#c3c9d3', '#94a3b8');

  // 1. High-Contrast Architectural Floor, Walls, Door & Window
  const room = makePart({
    id: 'room_shell',
    name: 'Smart Room Structure, Door & Window',
    layer: 'Structure',
    functionText: 'Open cutaway room framing the floor deck, painted drywall walls, entry door, double-pane window, and baseboard trim.',
    howItWorks: 'Dark anodized plinth grounding, warm oak planking, and neutral slate-grey plaster walls create clear spatial contrast for wall- and ceiling-mounted IoT hardware.',
    realWorldApp: 'Residential smart apartments, automated conference rooms, and energy-certified hotel suites.',
    whyUsed: 'Demonstrates realistic sensor coverage cones relative to doorways, glazing heat gain, and furniture zones.',
    specs: '4.4 m × 3.6 m Architectural Cutaway',
    explodeVec: [0, -0.45, 0],
  });
  // Dark plinth foundation
  addMesh(room, new THREE.BoxGeometry(4.62, 0.12, 3.82), makeMat(0x1f2937, 0.65, 0.28), [0, 0.06, 0], undefined, true, true);
  // Warm oak plank floor
  addMesh(room, new THREE.BoxGeometry(4.42, 0.08, 3.62), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.04 }), [0, 0.16, 0], undefined, false, true);
  // Subtle woven area rug
  addMesh(room, new THREE.BoxGeometry(2.1, 0.025, 1.45), makeMat(0x475569, 0.94, 0.02), [0.35, 0.215, 0.45], undefined, false, true);
  // Back wall (warm slate-grey drywall) + cap + baseboard
  addMesh(room, new THREE.BoxGeometry(4.42, 2.25, 0.14), new THREE.MeshStandardMaterial({ map: backWallTex, roughness: 0.85, metalness: 0.02 }), [0, 1.28, -1.74], undefined, true, true);
  addMesh(room, new THREE.BoxGeometry(4.46, 0.06, 0.18), makeMat(0x334155, 0.55, 0.25), [0, 2.43, -1.74]);
  addMesh(room, new THREE.BoxGeometry(4.44, 0.14, 0.17), makeMat(0x334155, 0.62, 0.2), [0, 0.26, -1.72]);
  // Left wall + cap + baseboard
  addMesh(room, new THREE.BoxGeometry(0.14, 2.25, 3.62), new THREE.MeshStandardMaterial({ map: sideWallTex, roughness: 0.85, metalness: 0.02 }), [-2.14, 1.28, 0], undefined, true, true);
  addMesh(room, new THREE.BoxGeometry(0.18, 0.06, 3.66), makeMat(0x334155, 0.55, 0.25), [-2.14, 2.43, 0]);
  addMesh(room, new THREE.BoxGeometry(0.17, 0.14, 3.64), makeMat(0x334155, 0.62, 0.2), [-2.12, 0.26, 0]);
  // Entry Door on left wall
  addMesh(room, new THREE.BoxGeometry(0.19, 1.72, 0.92), makeMat(0x1f2937, 0.52, 0.35), [-2.1, 1.06, 0.88], undefined, true, true); // frame
  addMesh(room, new THREE.BoxGeometry(0.21, 1.62, 0.78), makeMat(0x6b4423, 0.58, 0.06), [-2.09, 1.03, 0.88], undefined, true, true); // walnut panel
  addMesh(room, new THREE.BoxGeometry(0.26, 0.04, 0.14), makeMat(0xd4a428, 0.25, 0.85), [-2.05, 0.98, 0.62]); // brass handle
  // Double-pane Window on back wall
  addMesh(room, new THREE.BoxGeometry(1.28, 1.04, 0.19), makeMat(0x1e293b, 0.45, 0.45), [-0.72, 1.38, -1.72], undefined, true, true);
  addMesh(room, new THREE.BoxGeometry(1.12, 0.88, 0.21), makeMat(0x93c5fd, 0.12, 0.2, { emissive: 0x60a5fa, emissiveIntensity: 0.28, transparent: true, opacity: 0.78 }), [-0.72, 1.38, -1.71], undefined, false);
  addMesh(room, new THREE.BoxGeometry(0.05, 0.9, 0.22), makeMat(0x1e293b, 0.45, 0.4), [-0.72, 1.38, -1.7]); // mullion
  addMesh(room, new THREE.BoxGeometry(1.36, 0.07, 0.28), makeMat(0x334155, 0.48, 0.3), [-0.72, 0.85, -1.66], undefined, true, true); // sill
  // Grounding desk silhouette
  addMesh(room, new THREE.BoxGeometry(1.18, 0.06, 0.58), makeMat(0x525c6a, 0.5, 0.25), [-0.72, 0.72, -1.24], undefined, true, true);
  addMesh(room, new THREE.BoxGeometry(0.06, 0.52, 0.5), makeMat(0x1f2937, 0.5, 0.55), [-1.24, 0.44, -1.24]);
  addMesh(room, new THREE.BoxGeometry(0.06, 0.52, 0.5), makeMat(0x1f2937, 0.5, 0.55), [-0.2, 0.44, -1.24]);
  // EMT surface wiring conduit connecting breaker → switch → AC → ceiling fixture
  addMesh(room, new THREE.BoxGeometry(3.2, 0.04, 0.04), makeMat(0x64748b, 0.35, 0.72), [0.15, 2.26, -1.65]);
  addMesh(room, new THREE.BoxGeometry(0.04, 1.15, 0.04), makeMat(0x64748b, 0.35, 0.72), [1.75, 1.68, -1.65]);
  parts.push(room);
  finalizePart(root, room);

  // 2. Smart LED Lighting Zone (Pendant + Cove Rail)
  const bulb = makePart({
    id: 'smart_bulb',
    name: 'Dimmable Smart LED Lighting Zone',
    layer: 'Lighting',
    functionText: 'PWM-controlled LED pendant fixture and secondary track bar that scale lumen output and wattage smoothly.',
    howItWorks: 'An internal AC-DC constant-current buck driver modulates LED duty cycle from ESP32/Zigbee dimming commands without audible flicker.',
    realWorldApp: 'Daylight-harvesting office corridors, circadian smart bedrooms, and museum galleries.',
    whyUsed: 'Dimming to 40% cuts continuous power consumption dramatically while preserving comfortable lux.',
    specs: '9 W Max · 806 lm · 2700–6500 K',
    explodeVec: [0, 0.85, 0],
  });
  const bulbMat = makeMat(0xfef08a, 0.2, 0.05, { emissive: 0xf5c842, emissiveIntensity: 0.75 });
  addMesh(bulb, new THREE.BoxGeometry(1.6, 0.08, 0.14), makeMat(0x1f2937, 0.38, 0.68), [0, 2.34, -0.15], undefined, true, true);
  addMesh(bulb, new THREE.CylinderGeometry(0.18, 0.22, 0.1, 18), makeMat(0x334155, 0.35, 0.65), [0, 2.27, -0.15], undefined, true, true);
  addMesh(bulb, new THREE.CylinderGeometry(0.04, 0.04, 0.32, 12), makeMat(0x1f2937, 0.4, 0.65), [0, 2.1, -0.15]);
  const bulbMesh = addMesh(bulb, new THREE.SphereGeometry(0.24, 22, 18), bulbMat, [0, 1.84, -0.15]);
  addMesh(bulb, new THREE.TorusGeometry(0.26, 0.025, 10, 24), makeMat(0xd4a428, 0.26, 0.86), [0, 1.98, -0.15], [Math.PI / 2, 0, 0]);
  parts.push(bulb);
  finalizePart(root, bulb);

  const roomLight = new THREE.PointLight(0xffebb0, 2.2, 9.5);
  roomLight.position.set(0, 1.72, 0);
  root.add(roomLight);

  // 3. Ceiling Fan
  const fan = makePart({
    id: 'ceiling_fan',
    name: 'Smart BLDC Ceiling Fan',
    layer: 'Appliances',
    functionText: 'Brushless DC motor fan providing quiet variable-speed airflow coordinated with AC setpoints.',
    howItWorks: 'Electronic commutation drives neodymium rotor poles smoothly across 6 speeds, reporting wattage over Zigbee.',
    realWorldApp: 'Net-zero smart homes, coworking lounges, and tropical eco-resorts.',
    whyUsed: 'Uses ~60% less energy than legacy induction fans at low/medium speeds.',
    specs: '28 W Max · 0.85 PF · Zigbee Control',
    explodeVec: [-0.88, 0.72, 0.2],
  });
  const fanHub = new THREE.Group();
  fanHub.position.set(-1.12, 2.02, 0.42);
  const downrod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 12), makeMat(0x1f2937, 0.4, 0.65));
  downrod.position.y = 0.2;
  const hubMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.12, 20), makeMat(0x1e293b, 0.32, 0.72));
  const hubTrim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 10, 20), makeMat(0xd4a428, 0.28, 0.85));
  hubTrim.rotation.x = Math.PI / 2;
  [downrod, hubMesh, hubTrim].forEach((m) => {
    m.castShadow = true;
    tagPickableMesh(m, 'ceiling_fan');
    fanHub.add(m);
    fan.meshes.push(m);
  });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.025, 0.15), makeMat(0x475569, 0.44, 0.36));
    const a = (i * Math.PI * 2) / 3;
    blade.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
    blade.rotation.y = -a;
    blade.rotation.x = 0.12;
    blade.castShadow = true;
    tagPickableMesh(blade, 'ceiling_fan', { outline: true, outlineColor: 0x0f172a, outlineOpacity: 0.25 });
    fanHub.add(blade);
    fan.meshes.push(blade);
  }
  fan.group.add(fanHub);
  parts.push(fan);
  finalizePart(root, fan);

  // 4. Split AC Unit (distinct cool metallic chassis + dark grille + copper conduit)
  const ac = makePart({
    id: 'split_ac',
    name: 'Inverter Split AC Unit',
    layer: 'Appliances',
    functionText: 'High-load cooling appliance switched and monitored via smart contactor and IR/Wi-Fi bridge.',
    howItWorks: 'Variable-frequency compressor ramps output to match room thermal delta, while an inline current clamp logs real-time kW.',
    realWorldApp: 'Peak-demand grid response programs, smart classrooms, and server closets.',
    whyUsed: 'Dominates peak home wattage (1.2 kW+) — prime target for smart demand control.',
    specs: '230 V AC · 1200 W · Smart IR/Wi-Fi',
    explodeVec: [0.25, 0.55, -0.78],
  });
  addMesh(ac, new THREE.BoxGeometry(1.52, 0.44, 0.36), makeMat(0x475569, 0.34, 0.52), [0.85, 1.82, -1.52], undefined, true, true);
  addMesh(ac, new THREE.BoxGeometry(1.42, 0.08, 0.38), makeMat(0x1e293b, 0.45, 0.35), [0.85, 1.62, -1.51]);
  addMesh(ac, new THREE.BoxGeometry(1.26, 0.05, 0.06), makeMat(0x94a3b8, 0.28, 0.78), [0.85, 1.72, -1.32]);
  addMesh(ac, new THREE.BoxGeometry(0.18, 0.09, 0.02), makeMat(0x0ea5e9, 0.2, 0.1, { emissive: 0x0284c7, emissiveIntensity: 0.9 }), [1.38, 1.82, -1.33]);
  // Copper refrigerant line elbow
  addMesh(ac, new THREE.CylinderGeometry(0.032, 0.032, 0.42, 12), makeMat(0xb45309, 0.28, 0.8), [1.66, 1.74, -1.58], [0, 0, Math.PI / 2]);
  parts.push(ac);
  finalizePart(root, ac);

  // 5. PIR Motion Sensor + Environmental Sensor + detection cone
  const pir = makePart({
    id: 'pir_sensor',
    name: 'PIR Occupancy & IAQ Sensors',
    layer: 'Sensors',
    functionText: 'Detects moving infrared heat signatures across a segmented Fresnel lens cone alongside ambient temperature/humidity.',
    howItWorks: 'Two opposing pyroelectric crystals cancel uniform heat; a person crossing Fresnel zones creates a differential voltage pulse gated by a hold timer.',
    realWorldApp: 'Automated lighting hallways, security intrusion alarms, and HVAC occupancy setbacks.',
    whyUsed: 'Prevents lighting empty rooms by gating fixtures with occupancy + ambient lux.',
    specs: '110° FOV · 6 m Range · 3.3 V Digital Out',
    explodeVec: [-0.72, 0.35, -0.58],
  });
  addMesh(pir, new THREE.BoxGeometry(0.32, 0.32, 0.16), makeMat(0x1e293b, 0.4, 0.32), [-1.96, 1.72, -0.9], undefined, true, true);
  const pirDomeMat = makeMat(0xfde047, 0.24, 0.05, { emissive: 0xc7a42e, emissiveIntensity: 0.2 });
  addMesh(pir, new THREE.SphereGeometry(0.12, 16, 12), pirDomeMat, [-1.86, 1.72, -0.9]);
  // Secondary wall IAQ / DHT22 sensor pod with OLED readout
  addMesh(pir, new THREE.BoxGeometry(0.24, 0.3, 0.1), makeMat(0x0f5a42, 0.42, 0.2), [-1.98, 1.18, -0.35], undefined, true, true);
  addMesh(pir, new THREE.BoxGeometry(0.02, 0.12, 0.16), makeMat(0x38bdf8, 0.2, 0.2, { emissive: 0x0ea5e9, emissiveIntensity: 0.6 }), [-1.92, 1.21, -0.35]);
  const coneMat = makeMat(0xc7a42e, 0.5, 0.0, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const cone = addMesh(pir, new THREE.ConeGeometry(0.96, 2.25, 20, 1, true), coneMat, [-0.95, 1.12, -0.35], [0.3, 0, Math.PI / 2.6], false);
  parts.push(pir);
  finalizePart(root, pir);

  // 6. Smart Wall Switch + Local Hub Breaker Panel
  const sw = makePart({
    id: 'smart_switch',
    name: 'Smart Relay Switch & Control Hub',
    layer: 'Control',
    functionText: 'Hosts local IF-AND-THEN automation rules and physically switches lighting and appliance circuits.',
    howItWorks: 'Low-voltage ESP32/Zigbee logic energizes opto-isolated 10 A electromechanical relays inside a flame-retardant enclosure.',
    realWorldApp: 'Local-first home automation panels, retrofit wall gang boxes, and energy sub-metering.',
    whyUsed: 'Keeps room lighting responsive even when internet connectivity drops.',
    specs: '10 A Relay · Matter / Zigbee / Wi-Fi',
    explodeVec: [0.95, 0.18, 0.62],
  });
  addMesh(sw, new THREE.BoxGeometry(0.38, 0.52, 0.14), makeMat(0x181c22, 0.34, 0.55), [1.75, 1.1, -1.62], undefined, true, true);
  addMesh(sw, new THREE.BoxGeometry(0.16, 0.22, 0.04), makeMat(0xd4a428, 0.24, 0.85), [1.75, 1.14, -1.53]);
  addMesh(sw, new THREE.BoxGeometry(0.06, 0.03, 0.03), makeMat(0x22c55e, 0.25, 0.1, { emissive: 0x22c55e, emissiveIntensity: 0.9 }), [1.75, 0.94, -1.53]);
  // Main breaker / Matter hub box on right rear corner
  addMesh(sw, new THREE.BoxGeometry(0.48, 0.64, 0.16), makeMat(0x2563eb, 0.38, 0.35), [1.75, 1.98, -1.61], undefined, true, true);
  addMesh(sw, new THREE.BoxGeometry(0.36, 0.18, 0.03), makeMat(0x0f172a, 0.35, 0.2), [1.75, 2.08, -1.52]);
  parts.push(sw);
  finalizePart(root, sw);

  // Virtual occupant silhouette for motion demo
  const person = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.88, 16), makeMat(0x0284c7, 0.58, 0.12));
  body.position.y = 0.64;
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), makeMat(0x1e293b, 0.45, 0.12));
  head.position.y = 1.24;
  head.castShadow = true;
  person.add(body, head);
  person.position.set(1.2, 0, 0.72);
  root.add(person);

  return {
    root,
    parts,
    layers: ['Structure', 'Lighting', 'Appliances', 'Sensors', 'Control'],
    defaultCamPos: new THREE.Vector3(3.8, 3.15, 4.7),
    defaultTarget: new THREE.Vector3(0, 1.05, -0.2),
    updateLive: (dt, _elapsed, live) => {
      const b = Math.max(0, Math.min(100, live.brightness ?? 75)) / 100;
      const bm = bulbMesh.material as THREE.MeshStandardMaterial;
      bm.emissiveIntensity = 0.08 + b * 1.15;
      roomLight.intensity = 0.25 + b * 2.8;
      if (live.fanOn !== false) {
        fanHub.rotation.y += dt * 4.5;
      }
      const px = (live.personX ?? 0.6) * 1.65;
      person.position.x = THREE.MathUtils.damp(person.position.x, px, 6, dt);
      const inZone = person.position.x < 0.2;
      (cone.material as THREE.MeshStandardMaterial).opacity = inZone ? 0.34 : 0.12;
      pirDomeMat.emissiveIntensity = inZone ? 1.0 : 0.15;
    },
  };
}

function buildRfidLockAssembly(): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];

  const body = makePart({
    id: 'lock_housing',
    name: 'Brushed Alloy Lock Chassis',
    layer: 'Housing',
    functionText: 'Weather-resistant exterior body shielding keypad, antenna, and lock gears.',
    whyUsed: 'Resists physical tampering and outdoor corrosion at entry points.',
    specs: 'Zinc Alloy · IP54 · Anti-Tamper',
    explodeVec: [0, 0, 0.95],
  });
  addMesh(body, new THREE.BoxGeometry(1.15, 2.2, 0.24), makeMat(0x2d333b, 0.32, 0.78), [0, 1.15, 0.26]);
  parts.push(body);
  finalizePart(root, body);

  const rfid = makePart({
    id: 'rfid_loop',
    name: 'MFRC522 13.56 MHz Antenna Coil',
    layer: 'RF Reader',
    functionText: 'Inductively powers passive keycards and reads encrypted UID responses.',
    whyUsed: 'Short proximity range (<5 cm) prevents accidental or distant card skimming.',
    specs: '13.56 MHz · ISO/IEC 14443A · SPI',
    explodeVec: [-0.95, 0.3, 0.55],
  });
  addMesh(rfid, new THREE.BoxGeometry(0.75, 0.62, 0.06), makeMat(0x0f5c8c, 0.45, 0.15), [0, 1.65, 0.42]);
  addMesh(rfid, new THREE.TorusGeometry(0.2, 0.025, 10, 24), makeMat(0xc7a42e, 0.24, 0.9), [0, 1.65, 0.46]);
  parts.push(rfid);
  finalizePart(root, rfid);

  const keypad = makePart({
    id: 'keypad_matrix',
    name: 'Capacitive PIN Keypad',
    layer: 'Interface',
    functionText: 'Captures secondary PIN entry for dual-factor RFID + PIN door authentication.',
    whyUsed: 'Supports temporary guest codes and brute-force lockout timers.',
    specs: '12-Key Touch · Backlit · Auto-Lockout',
    explodeVec: [0, -0.3, 1.35],
  });
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      addMesh(keypad, new THREE.BoxGeometry(0.18, 0.14, 0.04), makeMat(0xe2e8f0, 0.3, 0.2), [-0.26 + c * 0.26, 1.15 - r * 0.22, 0.4]);
    }
  }
  parts.push(keypad);
  finalizePart(root, keypad);

  const bolt = makePart({
    id: 'motor_deadbolt',
    name: 'Motorized Steel Deadbolt',
    layer: 'Actuator',
    functionText: 'Gear-driven hardened bolt extending cleanly into the door strike plate.',
    whyUsed: 'Decouples solenoid force from microcontroller logic via H-bridge driver.',
    specs: 'Hardened Steel · 25 mm Throw · 6 V Motor',
    explodeVec: [1.05, 0, -0.25],
  });
  addMesh(bolt, new THREE.BoxGeometry(0.85, 0.38, 0.28), makeMat(0x94a3b8, 0.22, 0.9), [0.55, 1.05, -0.1]);
  addMesh(bolt, new THREE.CylinderGeometry(0.16, 0.16, 0.48, 16), makeMat(0x475569, 0.3, 0.85), [-0.1, 1.05, -0.1], [0, 0, Math.PI / 2]);
  parts.push(bolt);
  finalizePart(root, bolt);

  const core = makePart({
    id: 'ctrl_pcb',
    name: 'Access Controller PCB & Audit Flash',
    layer: 'Electronics',
    functionText: 'Checks authorized credential tables and records ALLOWED/DENIED audit timestamps.',
    whyUsed: 'Local verification guarantees doors unlock safely even during cloud outages.',
    specs: '3.3 V MCU · Encrypted NVS Log',
    explodeVec: [0, 0.15, -0.85],
  });
  addMesh(core, new THREE.BoxGeometry(0.9, 1.65, 0.08), makeMat(0x14532d, 0.42, 0.2), [0, 1.15, -0.32]);
  addMesh(core, new THREE.BoxGeometry(0.32, 0.32, 0.06), makeMat(0x18181b, 0.48, 0.3), [0, 1.35, -0.25]);
  parts.push(core);
  finalizePart(root, core);

  return {
    root,
    parts,
    layers: ['Housing', 'RF Reader', 'Interface', 'Actuator', 'Electronics'],
    defaultCamPos: new THREE.Vector3(2.9, 1.9, 3.2),
    defaultTarget: new THREE.Vector3(0, 1.1, 0),
  };
}

function buildIndustrialCell(): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];

  const conv = makePart({
    id: 'conveyor_belt',
    name: 'Industrial Conveyor Belt Unit',
    layer: 'Mechanics',
    functionText: 'Transports workpieces across inspection gates and downstream sorting stations.',
    whyUsed: 'Standardized aluminum frame integrates sensors, safety guards, and rollers.',
    specs: '24 V DC / 3-Ph Drive · 0.6 m/s Max',
    explodeVec: [0, -0.35, 0.7],
  });
  addMesh(conv, new THREE.BoxGeometry(3.8, 0.2, 0.96), makeMat(0x64748b, 0.45, 0.72), [0, 0.46, 0.25]);
  addMesh(conv, new THREE.BoxGeometry(3.55, 0.06, 0.78), makeMat(0x1e293b, 0.85, 0.05), [0, 0.59, 0.25]);
  addMesh(conv, new THREE.BoxGeometry(0.14, 0.42, 0.86), makeMat(0x334155, 0.5, 0.75), [-1.6, 0.21, 0.25]);
  addMesh(conv, new THREE.BoxGeometry(0.14, 0.42, 0.86), makeMat(0x334155, 0.5, 0.75), [1.6, 0.21, 0.25]);
  parts.push(conv);
  finalizePart(root, conv);

  const motor = makePart({
    id: 'motor_3ph',
    name: '3-Phase Induction Drive Motor',
    layer: 'Actuators',
    functionText: 'High-torque finned motor powering continuous factory conveyor motion.',
    whyUsed: 'Brushless squirrel-cage design delivers long life under industrial duty cycles.',
    specs: '400 V 3-Ph · 1.5 kW · 1440 RPM',
    explodeVec: [-1.0, 0.35, -0.7],
  });
  addMesh(motor, new THREE.CylinderGeometry(0.36, 0.36, 0.9, 20), makeMat(0x1e40af, 0.38, 0.68), [-1.45, 0.78, -0.72], [0, 0, Math.PI / 2]);
  const shaft = addMesh(motor, new THREE.CylinderGeometry(0.08, 0.08, 0.52, 16), makeMat(0xcbd5e1, 0.2, 0.92), [-0.88, 0.78, -0.72], [0, 0, Math.PI / 2]);
  parts.push(motor);
  finalizePart(root, motor);

  const vib = makePart({
    id: 'vibration_sensor',
    name: 'Stud-Mounted Vibration Sensor',
    layer: 'Sensors',
    functionText: 'Samples triaxial RMS velocity (mm/s) directly on the motor bearing housing.',
    whyUsed: 'Flags bearing wear and misalignment days before catastrophic thermal failure.',
    specs: '4–20 mA Output · ISO 10816 · IP67',
    explodeVec: [-0.95, 1.15, -0.7],
  });
  addMesh(vib, new THREE.CylinderGeometry(0.11, 0.14, 0.26, 16), makeMat(0xc7a42e, 0.25, 0.88), [-1.2, 1.24, -0.72]);
  addMesh(vib, new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), makeMat(0x1e293b, 0.6, 0.2), [-1.2, 1.44, -0.72]);
  parts.push(vib);
  finalizePart(root, vib);

  const prox = makePart({
    id: 'inductive_prox',
    name: 'Inductive Proximity Sensor',
    layer: 'Sensors',
    functionText: 'Detects passing metallic parts without contact to trigger PLC counting logic.',
    whyUsed: 'Immune to dust, oil mist, and ambient lighting fluctuations on plant floors.',
    specs: '24 V PNP · 8 mm Range · M12 Connector',
    explodeVec: [0.35, 0.9, 0.55],
  });
  addMesh(prox, new THREE.BoxGeometry(0.12, 0.55, 0.12), makeMat(0x475569, 0.42, 0.7), [0.3, 0.82, 0.72]);
  addMesh(prox, new THREE.CylinderGeometry(0.05, 0.05, 0.24, 14), makeMat(0x0284c7, 0.35, 0.65), [0.3, 0.96, 0.56], [Math.PI / 2, 0, 0]);
  parts.push(prox);
  finalizePart(root, prox);

  const plc = makePart({
    id: 'plc_rack',
    name: 'DIN-Rail Industrial PLC Rack',
    layer: 'Control',
    functionText: 'Executes deterministic ladder logic, safety interlocks, and I/O scanning.',
    whyUsed: 'Galvanically isolated 24 V I/O survives harsh electrical noise from VFDs.',
    specs: '24 V DC · 8 DI / 6 DO / 2 AI · Modbus TCP',
    explodeVec: [1.15, 0.55, -0.85],
  });
  addMesh(plc, new THREE.BoxGeometry(1.1, 0.78, 0.42), makeMat(0xe2e8f0, 0.38, 0.22), [1.15, 1.15, -0.95]);
  addMesh(plc, new THREE.BoxGeometry(0.45, 0.16, 0.08), makeMat(0x1d4ed8, 0.4, 0.2), [0.88, 1.44, -0.73]); // DI bank
  addMesh(plc, new THREE.BoxGeometry(0.45, 0.16, 0.08), makeMat(0x15803d, 0.4, 0.2), [0.88, 0.86, -0.73]); // DO bank
  addMesh(plc, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), makeMat(0xdc2626, 0.3, 0.2), [1.5, 1.44, -0.72], [Math.PI / 2, 0, 0]); // E-stop
  parts.push(plc);
  finalizePart(root, plc);

  // moving workpiece box on belt
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.32), makeMat(0xd97706, 0.65, 0.08));
  crate.position.set(-1.1, 0.75, 0.25);
  crate.castShadow = true;
  root.add(crate);

  return {
    root,
    parts,
    layers: ['Mechanics', 'Actuators', 'Sensors', 'Control'],
    defaultCamPos: new THREE.Vector3(4.1, 2.7, 4.3),
    defaultTarget: new THREE.Vector3(0, 0.78, -0.1),
    updateLive: (dt, _elapsed, live) => {
      const rpm = live.motorRpm ?? 1200;
      const on = live.conveyorOn !== false && rpm > 0;
      if (on) {
        shaft.rotation.x += dt * (rpm / 180);
        crate.position.x += dt * (rpm / 1600);
        if (crate.position.x > 1.55) crate.position.x = -1.55;
      }
    },
  };
}

function buildSecureGateway(): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];

  const board = makePart({
    id: 'gw_pcb',
    name: 'Hardened Edge Gateway PCB',
    layer: 'Board',
    functionText: 'Integrates isolated OT/IT Ethernet, dual RF buses, and secure boot flash banks.',
    whyUsed: 'Hardware isolation prevents compromised field devices from reaching core servers.',
    specs: '4-Layer PCB · Conformal Coat · −40–85 °C',
    explodeVec: [0, -0.35, 0],
  });
  addMesh(board, new THREE.BoxGeometry(3.0, 0.1, 2.0), makeMat(0x0f3f3a, 0.44, 0.18), [0, 0.2, 0]);
  parts.push(board);
  finalizePart(root, board);

  const soc = makePart({
    id: 'arm_soc',
    name: 'ARM SoC & Finned Heatsink',
    layer: 'Compute',
    functionText: 'Executes TLS 1.3 inspection, firewall filtering, and MQTT broker forwarding.',
    whyUsed: 'Hardware crypto engines accelerate mTLS handshakes without high CPU load.',
    specs: 'Quad Cortex-A53 · 2 GB ECC RAM',
    explodeVec: [-0.45, 0.75, 0.1],
  });
  addMesh(soc, new THREE.BoxGeometry(0.95, 0.24, 0.95), makeMat(0x94a3b8, 0.25, 0.85), [-0.35, 0.37, 0]);
  for (let i = 0; i < 4; i++) {
    addMesh(soc, new THREE.BoxGeometry(0.92, 0.14, 0.08), makeMat(0x64748b, 0.22, 0.88), [-0.35, 0.56, -0.32 + i * 0.21]);
  }
  parts.push(soc);
  finalizePart(root, soc);

  const se = makePart({
    id: 'secure_element',
    name: 'ATECC608 Hardware Secure Element',
    layer: 'Security',
    functionText: 'Generates and locks device private keys inside tamper-resistant silicon.',
    whyUsed: 'Private keys never leave the chip — immune to flash dumps or JTAG probing.',
    specs: 'ECDSA P-256 · FIPS-Style Isolation · I²C',
    explodeVec: [0.85, 0.95, 0.45],
  });
  addMesh(se, new THREE.BoxGeometry(0.46, 0.12, 0.46), makeMat(0x111827, 0.32, 0.45), [0.72, 0.31, 0.32]);
  addMesh(se, new THREE.BoxGeometry(0.5, 0.03, 0.5), makeMat(0xc7a42e, 0.22, 0.92), [0.72, 0.38, 0.32]);
  parts.push(se);
  finalizePart(root, se);

  const flash = makePart({
    id: 'ab_flash',
    name: 'Dual-Bank A/B OTA Flash Chips',
    layer: 'Storage',
    functionText: 'Separates active known-good Slot A from inactive update staging Slot B.',
    whyUsed: 'Enables atomic fail-closed rollback if a power loss or bad boot hits during OTA.',
    specs: '2 × 16 MB QSPI Flash · Signed Manifest',
    explodeVec: [0.85, 0.55, -0.55],
  });
  addMesh(flash, new THREE.BoxGeometry(0.44, 0.1, 0.36), makeMat(0x1f2937, 0.45, 0.3), [0.72, 0.3, -0.38]);
  addMesh(flash, new THREE.BoxGeometry(0.44, 0.1, 0.36), makeMat(0x1f2937, 0.45, 0.3), [0.72, 0.3, -0.8]);
  parts.push(flash);
  finalizePart(root, flash);

  const jtag = makePart({
    id: 'jtag_header',
    name: 'JTAG Debug Port (Production Disabled)',
    layer: 'Security',
    functionText: 'Factory debug pins that MUST be eFuse-locked before shipping field hardware.',
    whyUsed: 'Leaving JTAG unlocked lets attackers dump firmware and bypass authentication.',
    specs: '10-Pin SWD/JTAG · eFuse Lockable',
    explodeVec: [1.1, 0.75, -0.1],
  });
  addMesh(jtag, new THREE.BoxGeometry(0.18, 0.22, 0.54), makeMat(0xb91c1c, 0.45, 0.18), [1.26, 0.36, -0.1]);
  parts.push(jtag);
  finalizePart(root, jtag);

  const ants = makePart({
    id: 'sma_antennas',
    name: 'Dual Encrypted WAN / LAN Antennas',
    layer: 'RF / Ports',
    functionText: 'Provides segmented uplink connectivity behind the hardware firewall.',
    whyUsed: 'Supports failover from primary Ethernet to encrypted LTE backup.',
    specs: 'SMA 50 Ω · LTE Cat-M1 + Wi-Fi 6',
    explodeVec: [-0.45, 0.85, -1.0],
  });
  addMesh(ants, new THREE.CylinderGeometry(0.06, 0.08, 1.3, 14), makeMat(0x18181b, 0.52, 0.22), [-0.85, 0.85, -0.9]);
  addMesh(ants, new THREE.CylinderGeometry(0.06, 0.08, 1.3, 14), makeMat(0x18181b, 0.52, 0.22), [-0.15, 0.85, -0.9]);
  addMesh(ants, new THREE.BoxGeometry(0.45, 0.36, 0.52), makeMat(0x9ca3af, 0.24, 0.86), [-1.24, 0.42, 0.35]); // RJ45
  parts.push(ants);
  finalizePart(root, ants);

  return {
    root,
    parts,
    layers: ['Board', 'Compute', 'Security', 'Storage', 'RF / Ports'],
    defaultCamPos: new THREE.Vector3(3.4, 2.7, 3.6),
    defaultTarget: new THREE.Vector3(0, 0.45, 0),
  };
}

function buildAutonomousAmr(withTrack: boolean): BuiltModel {
  const root = new THREE.Group();
  const parts: PartHandle[] = [];
  const k = createRealismKit(4);

  if (withTrack) {
    const trackTex = makeLineTrackTexture();
    const arena = makePart({
      id: 'track_floor',
      name: 'High-Contrast Line Track Arena',
      layer: 'Environment',
      functionText: 'Framed matte calibration deck with closed-loop black tape path, obstacle crate, and charging dock.',
      howItWorks: 'Matte slate-grey laminate suppresses glare so IR reflectance sensors achieve >5:1 voltage contrast across the black tape edge.',
      realWorldApp: 'RoboCup/line-follower testbeds, AGV optical tape aisles, and warehouse docking lanes.',
      whyUsed: 'Consistent matte finish prevents specular glare from blinding IR photodiodes.',
      specs: '20 mm Matte Tape · High Albedo Ratio',
      explodeVec: [0, -0.58, 0],
    });
    addMesh(arena, new THREE.BoxGeometry(4.64, 0.1, 3.44), k.castIron, [0, 0.05, 0], undefined, true, true);
    addMesh(arena, new THREE.BoxGeometry(4.42, 0.03, 3.22), new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.88, metalness: 0.02 }), [0, 0.115, 0], undefined, false);
    // Detailed timber obstacle crate with steel corner rim & hazard skid
    addMesh(arena, new THREE.BoxGeometry(0.56, 0.44, 0.56), k.wood, [1.38, 0.34, -0.52], undefined, true, true);
    addMesh(arena, new THREE.BoxGeometry(0.6, 0.08, 0.6), k.hazard, [1.38, 0.16, -0.52]);
    addMesh(arena, new THREE.BoxGeometry(0.6, 0.05, 0.6), k.safetyOrange, [1.38, 0.58, -0.52]);
    // Detailed charging dock pad with brass contacts & backlit tower
    addMesh(arena, new THREE.BoxGeometry(0.7, 0.12, 0.7), k.castIron, [-1.62, 0.17, -0.82], undefined, true, true);
    addMesh(arena, new THREE.BoxGeometry(0.54, 0.44, 0.16), k.cabinetDoor, [-1.62, 0.42, -1.08], undefined, true, true);
    addMesh(arena, new THREE.BoxGeometry(0.14, 0.035, 0.18), k.brass, [-1.48, 0.245, -0.68]);
    addMesh(arena, new THREE.BoxGeometry(0.14, 0.035, 0.18), k.brass, [-1.76, 0.245, -0.68]);
    addMesh(arena, new THREE.BoxGeometry(0.32, 0.08, 0.04), k.led(0x22c55e, 1.0), [-1.62, 0.56, -0.99]);
    parts.push(arena);
    finalizePart(root, arena);
  }

  const robotRoot = new THREE.Group();
  root.add(robotRoot);
  if (withTrack) robotRoot.position.y = 0.13;

  const chassis = makePart({
    id: 'amr_chassis',
    name: 'Anodized Aluminum & Carbon AMR Chassis',
    layer: 'Mechanical',
    functionText: 'Rigid low-center-of-gravity deck carrying drive motors, battery, compute PCB, and sensor brackets.',
    howItWorks: 'Machined 6061 aluminum frame rails tie motor mounts, bumpers, and upper sensor standoffs into one vibration-damped chassis.',
    realWorldApp: 'Factory parts runners, hospital couriers, and university SLAM research kits.',
    whyUsed: 'Prevents tip-over during rapid braking and high-torque pivot maneuvers.',
    specs: '6061 Aluminum · 380 × 300 mm · 5 kg Payload',
    explodeVec: [0, 0, 0],
  });
  addMesh(chassis, makeBeveledBoxGeo(1.96, 0.14, 1.5, 0.08, 0.015), k.anodizedDark, [0, 0.32, 0], undefined, true, true);
  addMesh(chassis, new THREE.BoxGeometry(2.0, 0.035, 1.54), k.safetyYellow, [0, 0.27, 0]);
  addMesh(chassis, makeBeveledBoxGeo(1.9, 0.08, 1.44, 0.07, 0.012), k.carbon, [0, 0.46, 0], undefined, true, true);
  addMesh(chassis, new THREE.BoxGeometry(1.52, 0.04, 1.04), k.pcbGreen, [-0.08, 0.52, 0], undefined, false, true);
  [[-0.78, -0.56], [0.78, -0.56], [-0.78, 0.56], [0.78, 0.56]].forEach(([sx, sz]) => {
    addMesh(chassis, new THREE.CylinderGeometry(0.045, 0.045, 0.12, 6), k.brass, [sx, 0.39, sz]);
  });
  addMesh(chassis, new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16), k.castIron, [-0.74, 0.18, 0]);
  addMesh(chassis, new THREE.SphereGeometry(0.095, 16, 12), k.chrome, [-0.74, 0.12, 0]);
  parts.push(chassis);
  finalizePart(robotRoot, chassis);

  const wheels = makePart({
    id: 'drive_wheels',
    name: 'Differential Drive Wheels & Encoders',
    layer: 'Locomotion',
    functionText: 'Independent left/right driven wheels with optical encoders measuring ticks/rev for odometry.',
    howItWorks: 'Slotted brass encoder discs break IR beams inside optical fork sensors to output 90°-offset quadrature A/B pulses for speed and direction.',
    realWorldApp: 'Indoor mobile robots, smart wheelchairs, and warehouse tuggers.',
    whyUsed: 'Different left/right PWM speeds execute zero-radius turns and smooth PID arcs.',
    specs: 'Ø 90 mm Rubber · 360 PPR Optical Encoder',
    explodeVec: [0, -0.38, 0.88],
  });
  const lw = addMesh(wheels, new THREE.CylinderGeometry(0.29, 0.29, 0.2, 28), k.rubber, [0, 0.29, 0.84], [Math.PI / 2, 0, 0]);
  addMesh(wheels, new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20), k.anodizedSilver, [0, 0.29, 0.84], [Math.PI / 2, 0, 0]);
  addMesh(wheels, new THREE.CylinderGeometry(0.08, 0.08, 0.25, 12), k.brass, [0, 0.29, 0.84], [Math.PI / 2, 0, 0]);
  const rw = addMesh(wheels, new THREE.CylinderGeometry(0.29, 0.29, 0.2, 28), k.rubber, [0, 0.29, -0.84], [Math.PI / 2, 0, 0]);
  addMesh(wheels, new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20), k.anodizedSilver, [0, 0.29, -0.84], [Math.PI / 2, 0, 0]);
  addMesh(wheels, new THREE.CylinderGeometry(0.08, 0.08, 0.25, 12), k.brass, [0, 0.29, -0.84], [Math.PI / 2, 0, 0]);
  addMesh(wheels, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), k.brass, [0, 0.29, 0.69], [Math.PI / 2, 0, 0]);
  addMesh(wheels, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), k.brass, [0, 0.29, -0.69], [Math.PI / 2, 0, 0]);
  parts.push(wheels);
  finalizePart(robotRoot, wheels);

  const lidar = makePart({
    id: 'lidar_turret',
    name: '360° 2D LiDAR Scanning Turret',
    layer: 'Perception',
    functionText: 'Spins a laser rangefinder 360° to map obstacles and build SLAM occupancy grids.',
    howItWorks: 'Belt-driven optical head rotates continuously at 10 Hz, publishing polar (angle, distance) ranges over UART/USB.',
    realWorldApp: 'Autonomous floor mapping, warehouse navigation, and robot vacuum SLAM.',
    whyUsed: 'Wide unobstructed elevation catches walls and moving people from every angle.',
    specs: '0.15–12 m · 10 Hz Scan · UART/USB',
    explodeVec: [0, 1.18, 0],
  });
  addMesh(lidar, new THREE.CylinderGeometry(0.32, 0.36, 0.18, 28), k.castIron, [0.16, 0.62, 0], undefined, true, true);
  addMesh(lidar, new THREE.CylinderGeometry(0.3, 0.32, 0.05, 28), k.anodizedSilver, [0.16, 0.72, 0]);
  const turretHead = new THREE.Group();
  turretHead.position.set(0.16, 0.84, 0);
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.22, 28), k.opticSmoked);
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.16), k.led(0x38bdf8, 0.95));
  eye.position.set(0.25, 0, 0);
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.045, 28), k.anodizedSilver);
  topCap.position.y = 0.13;
  const brassRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20), k.brass);
  brassRing.position.y = 0.16;
  [dome, eye, topCap, brassRing].forEach((m) => {
    m.castShadow = true;
    tagPickableMesh(m, 'lidar_turret');
    turretHead.add(m);
    lidar.meshes.push(m);
  });
  lidar.group.add(turretHead);
  parts.push(lidar);
  finalizePart(robotRoot, lidar);

  const irArray = makePart({
    id: 'ir_array',
    name: '5-Channel IR Line Sensor Array',
    layer: 'Perception',
    functionText: 'Reads surface contrast beneath the front bumper to compute PID steering error.',
    howItWorks: 'Five spaced 940 nm LED/photodiode pairs sample reflected IR intensity and return a weighted line-offset error to the PID loop.',
    realWorldApp: 'Automated guided vehicles (AGVs), factory line carts, and precision docking.',
    whyUsed: 'Five spaced sensors tell the controller both direction AND magnitude of line drift.',
    specs: '940 nm LED/Photodiode · 5 × Analog Out',
    explodeVec: [1.05, 0.12, 0],
  });
  addMesh(irArray, new THREE.BoxGeometry(0.2, 0.08, 0.94), k.pcbGreen, [1.02, 0.2, 0], undefined, true, true);
  for (let i = 0; i < 5; i++) {
    addMesh(irArray, new THREE.BoxGeometry(0.08, 0.05, 0.08), k.absBlack, [1.02, 0.15, -0.32 + i * 0.16]);
  }
  parts.push(irArray);
  finalizePart(robotRoot, irArray);

  const ultra = makePart({
    id: 'ultrasonic_bumper',
    name: 'HC-SR04 Ultrasonic Bumper Sensor',
    layer: 'Perception',
    functionText: 'Measures short-range glass/clear obstacles that laser beams pass through.',
    howItWorks: 'Emits a 40 kHz acoustic ping and times the echo pulse width to compute distance (d = v·t / 2).',
    realWorldApp: 'Glass-door collision avoidance, parking assist, and liquid-level sensing.',
    whyUsed: 'Acoustic redundancy prevents collisions with glass doors and low crates.',
    specs: '40 kHz · 2–400 cm · ±15° Beam',
    explodeVec: [1.22, 0.58, 0],
  });
  addMesh(ultra, new THREE.BoxGeometry(0.11, 0.22, 0.54), k.pcbBlue, [1.02, 0.44, 0], undefined, true, true);
  addMesh(ultra, new THREE.CylinderGeometry(0.092, 0.092, 0.15, 20), k.brushedSteel, [1.1, 0.44, -0.14], [0, 0, Math.PI / 2]);
  addMesh(ultra, new THREE.CylinderGeometry(0.092, 0.092, 0.15, 20), k.brushedSteel, [1.1, 0.44, 0.14], [0, 0, Math.PI / 2]);
  parts.push(ultra);
  finalizePart(robotRoot, ultra);

  const batt = makePart({
    id: 'amr_battery',
    name: 'LiFePO4 Traction Battery Pack',
    layer: 'Power',
    functionText: 'High-current 12 V battery powering dual drive motors and compute board.',
    howItWorks: 'Built-in BMS balances 4 LiFePO4 cells and cuts output during short circuits, thermal spikes, or deep discharge.',
    realWorldApp: 'Autonomous warehouse fleets, solar backup cabinets, and field robotics.',
    whyUsed: 'Safely delivers transient motor stall current without brownouts.',
    specs: '12.8 V · 10 Ah · Integrated BMS',
    explodeVec: [-1.02, 0.78, 0],
  });
  addMesh(batt, makeBeveledBoxGeo(0.7, 0.28, 0.96, 0.04, 0.015), k.cobaltBlue, [-0.52, 0.68, 0], undefined, true, true);
  addMesh(batt, new THREE.BoxGeometry(0.14, 0.08, 0.22), k.brass, [-0.22, 0.84, 0.2]);
  addMesh(batt, new THREE.BoxGeometry(0.72, 0.04, 0.06), k.safetyYellow, [-0.52, 0.83, 0.46]);
  parts.push(batt);
  finalizePart(robotRoot, batt);

  return {
    root,
    parts,
    layers: withTrack
      ? ['Environment', 'Mechanical', 'Locomotion', 'Perception', 'Power']
      : ['Mechanical', 'Locomotion', 'Perception', 'Power'],
    defaultCamPos: new THREE.Vector3(withTrack ? 3.9 : 3.2, withTrack ? 2.85 : 2.35, withTrack ? 4.0 : 3.3),
    defaultTarget: new THREE.Vector3(0, 0.52, 0),
    updateLive: (dt, _elapsed, live) => {
      const lrpm = live.lidarRpm ?? 180;
      turretHead.rotation.y += dt * (lrpm / 30);
      const steer = live.robotSteer ?? 0;
      if (withTrack) {
        robotRoot.rotation.y = THREE.MathUtils.damp(robotRoot.rotation.y, steer * 0.45, 5, dt);
        robotRoot.position.z = THREE.MathUtils.damp(robotRoot.position.z, -steer * 0.28, 5, dt);
      }
      lw.rotation.z += dt * (1.8 - steer * 0.8);
      rw.rotation.z += dt * (1.8 + steer * 0.8);
    },
  };
}

function buildModelById(id: Studio3DModelId): BuiltModel {
  switch (id) {
    case 'iot_sensor_node':
      return buildIoTSensorNode();
    case 'cloud_db_rack':
      return buildCloudDbRack();
    case 'smart_room':
      return buildSmartRoom();
    case 'rfid_lock_assembly':
      return buildRfidLockAssembly();
    case 'industrial_cell':
      return buildIndustrialCell();
    case 'secure_gateway':
      return buildSecureGateway();
    case 'autonomous_amr':
      return buildAutonomousAmr(false);
    case 'line_track_arena':
      return buildAutonomousAmr(true);
    default: {
      const m1418 = buildM14to18StudioModel(id);
      if (m1418) return m1418;
      return buildIoTSensorNode();
    }
  }
}

/* ==================== Studio 3D Component ==================== */

export interface EngineeringExplorer3DProps {
  modelId: Studio3DModelId;
  modelTitle: string;
  allowExplode?: boolean;
  allowLayerToggle?: boolean;
  liveParams?: LiveStudioParams;
  initialFocusPartId?: string;
  heightClass?: string;
  onInteracted?: () => void;
}

export function EngineeringExplorer3D({
  modelId,
  modelTitle,
  allowExplode = true,
  allowLayerToggle = true,
  liveParams,
  initialFocusPartId,
  heightClass = 'h-[380px]',
  onInteracted,
}: EngineeringExplorer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef<LiveStudioParams>(liveParams ?? {});
  const onInteractedRef = useRef(onInteracted);
  liveRef.current = liveParams ?? {};
  onInteractedRef.current = onInteracted;

  const [explodePct, setExplodePct] = useState(0);
  const explodeRef = useRef(0);
  explodeRef.current = explodePct / 100;

  const [layers, setLayers] = useState<string[]>([]);
  const [activeLayer, setActiveLayer] = useState<string | null>(null);
  const activeLayerRef = useRef<string | null>(null);
  activeLayerRef.current = activeLayer;

  const [hoveredInfo, setHoveredInfo] = useState<{ meta: ExplorerPartMeta; x: number; y: number } | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<ExplorerPartMeta | null>(null);
  const selectedRef = useRef<string | null>(initialFocusPartId ?? null);

  const camGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const resetCamRef = useRef<() => void>(() => {});
  const zoomFnRef = useRef<(scale: number) => void>(() => {});
  const applyVisualStateRef = useRef<() => void>(() => {});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({ antialias: !isSw, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Cool neutral studio backdrop so BOTH white/silver and dark graphite assemblies stand out cleanly
    scene.background = new THREE.Color('#dbe1ea');
    scene.fog = new THREE.Fog('#dbe1ea', 12, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const built = buildModelById(modelId);
    scene.add(built.root);
    const isM13to18 = M13_TO_18_STUDIO_MODEL_IDS.has(modelId);

    // Subtle architectural engineering grid
    const grid = new THREE.GridHelper(14, 28, isM13to18 ? 0x8694a8 : 0x94a3b8, isM13to18 ? 0xc0cbd9 : 0xc0cad8);
    grid.position.y = -0.008;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = isM13to18 ? 0.36 : 0.48;
    scene.add(grid);

    let shadowTex: THREE.CanvasTexture | null = null;
    let m1318LightDispose: (() => void) | null = null;

    if (isM13to18) {
      // Sculpted 4-point industrial studio rig + crisp 2048×2048 shadow map + real floor shadow catcher
      const modelBounds = new THREE.Box3().setFromObject(built.root);
      const rig = setupStudioLightingM13to18(scene, renderer, isSw, modelBounds, {
        addShadowCatcher: true,
        floorY: -0.001,
        shadowOpacity: 0.32,
        addContactDecal: true,
        environmentIntensity: 0.78,
        exposure: 1.04,
        addStageDisc: true,
      });
      m1318LightDispose = rig.dispose;
    } else {
      // Original balanced 3-point + Hemisphere studio rig for Modules 01–12
      const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x94a3b8, 0.92);
      scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfff6e5, 1.9);
      key.position.set(5.5, 7.5, 5.2);
      key.castShadow = !isSw;
      if (!isSw) {
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.camera.near = 1;
        key.shadow.camera.far = 22;
        key.shadow.camera.left = -5.5;
        key.shadow.camera.right = 5.5;
        key.shadow.camera.top = 5.5;
        key.shadow.camera.bottom = -5.5;
        key.shadow.bias = -0.0005;
        key.shadow.normalBias = 0.02;
      }
      scene.add(key);

      const fill = new THREE.DirectionalLight(0xdbeafe, 0.72);
      fill.position.set(-5.2, 3.8, 3.5);
      scene.add(fill);

      const rim = new THREE.DirectionalLight(0x93c5fd, 0.85);
      rim.position.set(-4.5, 3.2, -5.2);
      scene.add(rim);

      shadowTex = makeContactShadowTexture();
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 5.8),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.58 })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.002;
      scene.add(shadowPlane);
    }

    // Exploded-view dashed alignment guide lines (updated dynamically as Explode slider moves)
    const guidePositions = new Float32Array(built.parts.length * 6);
    const guideGeom = new THREE.BufferGeometry();
    guideGeom.setAttribute('position', new THREE.BufferAttribute(guidePositions, 3));
    const guideLines = new THREE.LineSegments(
      guideGeom,
      new THREE.LineDashedMaterial({ color: 0x334155, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.55 })
    );
    guideLines.visible = false;
    guideLines.raycast = () => {};
    built.root.add(guideLines);

    setLayers(built.layers);
    setActiveLayer(null);
    activeLayerRef.current = null;
    const initialPart = built.parts.find((p) => p.meta.id === initialFocusPartId)?.meta ?? null;
    setSelectedMeta(initialPart);
    selectedRef.current = initialPart?.id ?? null;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 400;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.copy(built.defaultCamPos);
    renderer.setSize(width, height);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(built.defaultTarget);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 1.5;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    controls.addEventListener('start', () => {
      camGoalRef.current = null;
      onInteractedRef.current?.();
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    // Dynamically gather every tagged mesh inside built.root (handles nested animated groups too)
    const pickableSet = new Set<THREE.Mesh>();
    built.parts.forEach((p) => p.meshes.forEach((m) => pickableSet.add(m)));
    built.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && obj.userData?.partId) {
        pickableSet.add(obj as THREE.Mesh);
      }
    });
    const pickables = Array.from(pickableSet);

    const metaById = new Map<string, ExplorerPartMeta>();
    built.parts.forEach((p) => metaById.set(p.meta.id, p.meta));
    let hoveredId: string | null = null;
    let lastMove = 0;
    let downX = 0;
    let downY = 0;

    const applyVisualState = () => {
      const catFilter = activeLayerRef.current;
      for (const part of built.parts) {
        const isSel = selectedRef.current === part.meta.id;
        const isHov = hoveredId === part.meta.id;
        const inCategory = !catFilter || part.meta.layer === catFilter;

        for (const m of part.meshes) {
          if (!(m.material instanceof THREE.MeshStandardMaterial)) continue;
          const mat = m.material;
          const baseOp = Number(m.userData.baseOpacity ?? 1);
          const baseTrans = Boolean(m.userData.baseTransparent);
          const baseDepthWrite = m.userData.baseDepthWrite !== false;

          if (!inCategory && !isSel && !isHov) {
            mat.transparent = true;
            mat.opacity = Math.min(baseOp, 0.2);
            mat.depthWrite = false;
            mat.emissive.copy((m.userData.baseEmissive as THREE.Color) ?? _zeroColor);
            mat.emissiveIntensity = 0;
          } else {
            mat.transparent = baseTrans;
            mat.opacity = baseOp;
            mat.depthWrite = baseDepthWrite;
            if (isSel) {
              mat.emissive.copy(_highlightColor);
              mat.emissiveIntensity = 0.42;
            } else if (isHov) {
              mat.emissive.copy(_hoverColor);
              mat.emissiveIntensity = 0.34;
            } else if (catFilter && inCategory) {
              mat.emissive.copy(_hoverColor);
              mat.emissiveIntensity = 0.16;
            } else {
              mat.emissive.copy((m.userData.baseEmissive as THREE.Color) ?? _zeroColor);
              mat.emissiveIntensity = Number(m.userData.baseEmissiveIntensity ?? 0);
            }
          }
        }
      }
    };
    applyVisualStateRef.current = applyVisualState;

    const pickPart = (ev: PointerEvent): { meta: ExplorerPartMeta; x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const lx = ev.clientX - rect.left;
      const ly = ev.clientY - rect.top;
      pointer.x = (lx / rect.width) * 2 - 1;
      pointer.y = -(ly / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const visiblePickables = pickables.filter((m) => isObjectVisibleInHierarchy(m));
      const hits = raycaster.intersectObjects(visiblePickables, false);
      for (const h of hits) {
        const hitId = h.object?.userData?.partId as string | undefined;
        if (hitId) {
          const meta = metaById.get(hitId);
          if (meta) {
            return { meta, x: lx, y: ly };
          }
        }
      }
      return null;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMove < 28) return;
      lastMove = now;
      const pick = pickPart(ev);
      const nextId = pick?.meta.id ?? null;
      if (pick) {
        renderer.domElement.style.cursor = 'pointer';
        setHoveredInfo(pick);
      } else if (hoveredId !== null) {
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
      }
      if (nextId !== hoveredId) {
        hoveredId = nextId;
        applyVisualState();
        requestRender();
      }
    };

    const onPointerLeave = () => {
      if (hoveredId !== null) {
        hoveredId = null;
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
        applyVisualState();
        requestRender();
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      // Ignore camera orbit drags
      if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
      const pick = pickPart(ev);
      if (pick) {
        selectedRef.current = pick.meta.id;
        setSelectedMeta(pick.meta);
        applyVisualState();
        onInteractedRef.current?.();
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let frameId = 0;
    let alive = true;
    let lastTs = performance.now();
    let elapsed = 0;
    let currentExplode = 0;
    const isAnimated = Boolean(built.updateLive);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (!alive) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let renderBusy = false;
    let renderDirty = false;

    const advance = (dt: number) => {
      elapsed += dt;
      currentExplode = THREE.MathUtils.damp(currentExplode, explodeRef.current, 7, dt);
      const posAttr = guideGeom.getAttribute('position') as THREE.BufferAttribute;
      let anyMoved = false;

      built.parts.forEach((part, idx) => {
        _targetVec.copy(part.basePos).addScaledVector(part.explodeVec, currentExplode);
        part.group.position.copy(_targetVec);

        const dist = part.explodeVec.length() * currentExplode;
        if (dist > 0.03) {
          anyMoved = true;
          posAttr.setXYZ(idx * 2, part.basePos.x, part.basePos.y, part.basePos.z);
          posAttr.setXYZ(idx * 2 + 1, _targetVec.x, _targetVec.y, _targetVec.z);
        } else {
          posAttr.setXYZ(idx * 2, 0, -50, 0);
          posAttr.setXYZ(idx * 2 + 1, 0, -50, 0);
        }
      });
      posAttr.needsUpdate = true;
      guideLines.visible = anyMoved;
      if (anyMoved) guideLines.computeLineDistances();

      if (camGoalRef.current) {
        camera.position.lerp(camGoalRef.current.pos, 1 - Math.exp(-7 * dt));
        controls.target.lerp(camGoalRef.current.target, 1 - Math.exp(-7 * dt));
        if (camera.position.distanceTo(camGoalRef.current.pos) < 0.03) {
          camera.position.copy(camGoalRef.current.pos);
          controls.target.copy(camGoalRef.current.target);
          camGoalRef.current = null;
        }
      }
      built.updateLive?.(dt, elapsed, liveRef.current);
      controls.update();
      return Math.abs(currentExplode - explodeRef.current) > 0.004 || Boolean(camGoalRef.current);
    };

    const drawLoop = () => {
      if (!alive) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      advance(dt);
      renderer.render(scene, camera);
      if (isSw) afterDraw(drawLoop);
      else frameId = requestAnimationFrame(drawLoop);
    };

    const requestRender = () => {
      if (!alive || isAnimated) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (!alive) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.012, (now - lastTs) / 1000));
        lastTs = now;
        const stillMoving = advance(dt);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (alive && (renderDirty || stillMoving)) requestRender();
        };
        if (isSw) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    resetCamRef.current = () => {
      camGoalRef.current = { pos: built.defaultCamPos.clone(), target: built.defaultTarget.clone() };
      requestRender();
    };
    zoomFnRef.current = (scale: number) => {
      _vec3.copy(camera.position).sub(controls.target).multiplyScalar(scale);
      const len = THREE.MathUtils.clamp(_vec3.length(), controls.minDistance, controls.maxDistance);
      _vec3.setLength(len).add(controls.target);
      camGoalRef.current = { pos: _vec3.clone(), target: controls.target.clone() };
      requestRender();
    };

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    applyVisualState();
    if (!isSw) renderer.compile(scene, camera);
    if (isAnimated) {
      drawLoop();
    } else {
      requestRender();
    }

    return () => {
      alive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      shadowTex?.dispose();
      m1318LightDispose?.();
      guideGeom.dispose();
      (guideLines.material as THREE.Material).dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
    };
  }, [modelId, initialFocusPartId]);

  useEffect(() => {
    applyVisualStateRef.current();
    requestRenderRef.current();
  }, [explodePct, activeLayer]);

  const toggleCategory = (layer: string) => {
    onInteracted?.();
    setActiveLayer((prev) => (prev === layer ? null : layer));
  };

  return (
    <div className="space-y-3">
      {/* Unobstructed High-Contrast 3D Studio Frame (Title Bar -> Canvas -> Control Dock) */}
      <div className="flex w-full flex-col overflow-hidden border border-[#B8C2CF] bg-white">
        {/* Top Title Strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] bg-white px-3.5 py-2">
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-semibold text-[#141414]">{modelTitle}</div>
            <div className="text-[10.5px] text-[#475569]">Drag to orbit · Scroll to zoom · Hover or click any part</div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => zoomFnRef.current(0.82)}
              className="border border-[#CBD5E1] bg-[#FAFAF8] p-1 text-[#0F172A] hover:border-[#0F172A]"
              title="Zoom In"
              aria-label="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => zoomFnRef.current(1.22)}
              className="border border-[#CBD5E1] bg-[#FAFAF8] p-1 text-[#0F172A] hover:border-[#0F172A]"
              title="Zoom Out"
              aria-label="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setExplodePct(0);
                setActiveLayer(null);
                resetCamRef.current();
                onInteracted?.();
              }}
              className="inline-flex items-center gap-1 border border-[#CBD5E1] bg-[#FAFAF8] px-2 py-1 text-[10.5px] font-medium text-[#0F172A] hover:border-[#0F172A]"
              title="Reset Camera, Explode & Filters"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>

        {/* Unobstructed 3D Viewport */}
        <div className={`relative w-full overflow-hidden bg-[#DBE1EA] ${heightClass}`}>
          <div ref={mountRef} className="h-full w-full" />

          {/* Cursor-anchored Hover Nameplate Tooltip (solid surface — no backdrop-filter over WebGL) */}
          {hoveredInfo && (
            <div
              className="pointer-events-none absolute z-10 w-[236px] border border-[#0F172A] bg-white px-3 py-2 shadow-md"
              style={{
                left: Math.min(Math.max(12, hoveredInfo.x + 14), Math.max(12, (mountRef.current?.clientWidth ?? 640) - 252)),
                top: Math.min(Math.max(12, hoveredInfo.y - 16), Math.max(12, (mountRef.current?.clientHeight ?? 380) - 120)),
              }}
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#0284C7]">
                {hoveredInfo.meta.layer}
              </div>
              <div className="text-[12.5px] font-bold leading-snug text-[#0F172A]">{hoveredInfo.meta.name}</div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#334155]">{hoveredInfo.meta.functionText}</p>
              <div className="mt-1 font-mono text-[10px] text-[#64748B]">{hoveredInfo.meta.specs}</div>
            </div>
          )}
        </div>

        {/* Unified Bottom Control Dock (never covers the 3D model) */}
        {(allowExplode || (allowLayerToggle && layers.length > 0)) && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#CBD5E1] bg-white px-3.5 py-2">
            {allowExplode && (
              <label className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-[#141414]">
                <Layers className="h-3.5 w-3.5 text-[#C7A42E]" />
                <span className="whitespace-nowrap">Explode</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={explodePct}
                  onChange={(e) => {
                    setExplodePct(Number(e.target.value));
                    onInteracted?.();
                  }}
                  className="h-1.5 w-24 accent-[#141414]"
                />
                <span className="w-8 font-mono text-[10.5px] tabular-nums text-[#5C5C58]">{explodePct}%</span>
              </label>
            )}

            {allowLayerToggle && layers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveLayer(null);
                    onInteracted?.();
                  }}
                  className={`border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                    activeLayer === null
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0F172A]'
                  }`}
                >
                  All
                </button>
                {layers.map((layer) => {
                  const isActive = activeLayer === layer;
                  return (
                    <button
                      key={layer}
                      type="button"
                      onClick={() => toggleCategory(layer)}
                      className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'border-[#0284C7] bg-[#0284C7] text-white'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#0284C7]'
                      }`}
                      title={`Highlight ${layer} components`}
                    >
                      <Eye className="h-2.5 w-2.5" />
                      {layer}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected Component Detailed Engineering Inspector */}
      {selectedMeta ? (
        <div className="grid grid-cols-1 gap-3 border border-[#CBD5E1] bg-white p-4 md:grid-cols-12">
          <div className="space-y-1 md:col-span-4">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#9A7A17]">
              Selected Part · {selectedMeta.layer}
            </div>
            <div className="text-[15px] font-bold text-[#0F172A]">{selectedMeta.name}</div>
            <div className="font-mono text-[11px] text-[#475569]">{selectedMeta.specs}</div>
          </div>
          <div className="space-y-2 border-t border-[#E2E8F0] pt-2 md:col-span-4 md:border-l md:border-t-0 md:pl-4 md:pt-0">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">Engineering Purpose</div>
              <p className="text-[12.5px] leading-relaxed text-[#1E293B]">{selectedMeta.functionText}</p>
            </div>
            {selectedMeta.howItWorks && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">How It Works</div>
                <p className="text-[12px] leading-relaxed text-[#334155]">{selectedMeta.howItWorks}</p>
              </div>
            )}
          </div>
          <div className="space-y-2 border-t border-[#E2E8F0] pt-2 md:col-span-4 md:border-l md:border-t-0 md:pl-4 md:pt-0">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">Why Engineers Use It</div>
              <p className="text-[12.5px] leading-relaxed text-[#1E293B]">{selectedMeta.whyUsed}</p>
            </div>
            {selectedMeta.realWorldApp && (
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">Real-World Application</div>
                <p className="text-[12px] leading-relaxed text-[#334155]">{selectedMeta.realWorldApp}</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="border border-[#CBD5E1] bg-white px-4 py-2.5 text-[12px] text-[#475569]">
          Hover any mesh for a live readout, click a component to inspect its full engineering specs, select a category filter to highlight assemblies, or drag <strong>Explode</strong> to separate internal layers.
        </div>
      )}
    </div>
  );
}
