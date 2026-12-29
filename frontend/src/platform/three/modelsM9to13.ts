import * as THREE from 'three';
import type { ComponentTypeId } from '../types/platform';
import type { ExplodedPart } from './modelsM34';
import {
  addBeveledBox,
  addBoxM,
  addCableTube,
  addCoolingFins,
  addCylM,
  addDetailedWheel,
  addDisplayPanel,
  addGearDisc,
  addHexBoltRing,
  addLedDot,
  addPinHeader,
  createRealismKit,
  makeDisplayCanvasTexture,
} from './realismM13to18';

/**
 * High-detail procedural 3D engineering models for Modules 09–13:
 *  - M09: Cloud IoT & Live Monitoring
 *  - M10: Smart Home Automation
 *  - M11: Industrial IoT (IIoT) & PLC/SCADA
 *  - M12: IoT Cybersecurity & Ops
 *  - M13: Autonomous Robotics & Warehouse Arena
 *
 * Every model is a composite multi-part THREE.Group pivoted at bottom-center (y = 0)
 * with PBR roughness/metalness contrast and zero external 404 assets.
 */

export interface M9to13BuildResult {
  handled: boolean;
  statusLeds?: THREE.MeshStandardMaterial[];
  motorRotor?: THREE.Object3D;
  explodedParts: ExplodedPart[];
}

const MAT_WHITE = new THREE.MeshStandardMaterial({ color: 0xefefe9, roughness: 0.42, metalness: 0.04 });
const MAT_ALUM = new THREE.MeshStandardMaterial({ color: 0xbfc5cd, roughness: 0.28, metalness: 0.86 });
const MAT_DARK_METAL = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.36, metalness: 0.78 });
const MAT_SLATE = new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.52, metalness: 0.24 });
const MAT_STEEL_BLUE = new THREE.MeshStandardMaterial({ color: 0x2a4d6e, roughness: 0.38, metalness: 0.65 });
const MAT_SAFETY_YEL = new THREE.MeshStandardMaterial({ color: 0xd9aa28, roughness: 0.46, metalness: 0.1 });
const MAT_SAFETY_ORG = new THREE.MeshStandardMaterial({ color: 0xc96228, roughness: 0.48, metalness: 0.08 });
const MAT_RUBBER = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.9, metalness: 0.0 });
const MAT_COPPER = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.25, metalness: 0.9 });
const MAT_GOLD = new THREE.MeshStandardMaterial({ color: 0xc9a848, roughness: 0.22, metalness: 0.94 });
const MAT_PCB_BLUE = new THREE.MeshStandardMaterial({ color: 0x164a78, roughness: 0.44, metalness: 0.12 });
const MAT_PCB_GREEN = new THREE.MeshStandardMaterial({ color: 0x1a5e3a, roughness: 0.45, metalness: 0.1 });
const MAT_WOOD = new THREE.MeshStandardMaterial({ color: 0x9b744c, roughness: 0.76, metalness: 0.0 });

function makeLed(color: number, intensity = 1.15): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.22,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.045), mat);
  return { mesh, mat };
}

function makeScreen(line1: string, line2: string, accent = '#38bdf8', bg = '#0f172a'): THREE.MeshStandardMaterial {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
  }
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = accent;
    ctx.font = 'bold 21px monospace';
    ctx.fillText(line1, 16, 46);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = '16px monospace';
    ctx.fillText(line2, 16, 86);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0x0b1d2e),
    emissiveMap: tex,
    emissiveIntensity: 0.52,
    roughness: 0.18,
  });
}

function addBox(parent: THREE.Group, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildM9to13Component3D(
  typeId: ComponentTypeId,
  root: THREE.Group,
  _maxAniso: number
): M9to13BuildResult {
  const statusLeds: THREE.MeshStandardMaterial[] = [];
  const explodedParts: ExplodedPart[] = [];

  switch (typeId) {
    // ═══ MODULE 09: CLOUD IoT & LIVE MONITORING ═════════════════════════════
    case 'telemetry_streamer': {
      addBox(root, 1.35, 0.28, 0.95, MAT_DARK_METAL, 0, 0.14, 0);
      addBox(root, 1.28, 0.06, 0.88, MAT_PCB_BLUE, 0, 0.3, 0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.42), makeScreen('STREAM TX', '1Hz JSON -> API', '#38bdf8'));
      scr.rotation.x = -Math.PI / 2;
      scr.position.set(0, 0.335, -0.05);
      root.add(scr);
      for (let i = 0; i < 4; i++) {
        const fin = addBox(root, 0.06, 0.34, 0.72, MAT_ALUM, -0.68 + (i % 2 === 0 ? 0 : 1.36), 0.17, 0);
        if (i >= 2) fin.position.x = i === 2 ? -0.58 : 0.58;
      }
      const l1 = makeLed(0x22c55e);
      l1.mesh.position.set(-0.36, 0.16, 0.48);
      const l2 = makeLed(0x38bdf8);
      l2.mesh.position.set(-0.2, 0.16, 0.48);
      root.add(l1.mesh, l2.mesh);
      statusLeds.push(l1.mat, l2.mat);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'rest_api_server': {
      addBox(root, 1.4, 1.55, 0.95, MAT_DARK_METAL, 0, 0.775, 0);
      for (let i = 0; i < 3; i++) {
        addBox(root, 1.26, 0.36, 0.06, MAT_SLATE, 0, 0.32 + i * 0.46, 0.48);
        const led = makeLed(i === 0 ? 0x22c55e : 0x38bdf8);
        led.mesh.position.set(-0.46, 0.32 + i * 0.46, 0.52);
        root.add(led.mesh);
        statusLeds.push(led.mat);
      }
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.42), makeScreen('REST API', 'POST /telemetry', '#4ade80'));
      scr.position.set(0.12, 1.24, 0.52);
      root.add(scr);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'timeseries_db_node': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.18, 24), MAT_DARK_METAL);
      base.position.y = 0.09;
      base.castShadow = true;
      root.add(base);
      for (let i = 0; i < 4; i++) {
        const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.22, 24), i % 2 === 0 ? MAT_SLATE : MAT_ALUM);
        platter.position.y = 0.29 + i * 0.27;
        platter.castShadow = true;
        root.add(platter);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.018, 8, 28), i === 3 ? MAT_GOLD : makeLed(0x38bdf8, 0.9).mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.38 + i * 0.27;
        root.add(ring);
      }
      return { handled: true, statusLeds, explodedParts };
    }
    case 'dashboard_display': {
      addBox(root, 0.85, 0.08, 0.55, MAT_DARK_METAL, 0, 0.04, 0);
      addBox(root, 0.14, 0.55, 0.12, MAT_ALUM, 0, 0.35, -0.05);
      addBox(root, 1.9, 1.12, 0.08, MAT_DARK_METAL, 0, 1.05, 0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.96), makeScreen('LIVE CHARTS', 'TEMP 24.6C | OK', '#38bdf8'));
      scr.position.set(0, 1.05, 0.046);
      root.add(scr);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'alert_notifier': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.24, 20), MAT_DARK_METAL);
      base.position.y = 0.12;
      root.add(base);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 16), MAT_ALUM);
      stalk.position.y = 0.51;
      root.add(stalk);
      const colors = [0x22c55e, 0xeab308, 0xef4444];
      colors.forEach((c, idx) => {
        const l = makeLed(c, idx === 2 ? 1.3 : 0.7);
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.17, 18), l.mat);
        lamp.position.y = 0.86 + idx * 0.19;
        root.add(lamp);
        statusLeds.push(l.mat);
      });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), MAT_DARK_METAL);
      cap.position.y = 1.36;
      root.add(cap);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'bh1750_light_sensor': {
      addBox(root, 0.65, 0.08, 0.58, MAT_PCB_BLUE, 0, 0.08, 0);
      addBox(root, 0.24, 0.09, 0.2, MAT_WHITE, 0, 0.16, -0.02);
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.14), MAT_GOLD);
      cell.position.set(0, 0.21, -0.02);
      root.add(cell);
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), MAT_GOLD);
        p.position.set(-0.2 + i * 0.13, 0.06, 0.26);
        root.add(p);
      }
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 10: SMART HOME AUTOMATION (High-Detail Engineering PBR) ════
    case 'smart_bulb': {
      // Porcelain/aluminum mounting socket base with brass screw terminals (L/N)
      const baseGroup = new THREE.Group();
      const socketBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 24), MAT_WHITE);
      socketBase.position.y = 0.07;
      socketBase.castShadow = true;
      baseGroup.add(socketBase);
      // Terminal lugs at real catalog coordinates (-0.22 L, +0.22 N)
      for (const [tx, col] of [[-0.22, 0x7c431c], [0.22, 0x1d4ed8]] as const) {
        const block = addBox(baseGroup, 0.16, 0.12, 0.14, new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }), tx, 0.1, 0.24);
        block.castShadow = false;
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 12), MAT_GOLD);
        screw.position.set(tx, 0.17, 0.24);
        baseGroup.add(screw);
      }
      root.add(baseGroup);

      // E27 threaded Edison collar (multi-ring lathe silhouette)
      const collarGroup = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const thread = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 22), MAT_ALUM);
        thread.rotation.x = Math.PI / 2;
        thread.position.y = 0.17 + i * 0.045;
        collarGroup.add(thread);
      }
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.2, 22), MAT_ALUM);
      core.position.y = 0.24;
      collarGroup.add(core);
      root.add(collarGroup);

      // Finned aluminum LED driver heatsink + internal LED PCB
      const heatsinkGroup = new THREE.Group();
      const hsBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.22, 24), MAT_WHITE);
      hsBody.position.y = 0.44;
      hsBody.castShadow = true;
      heatsinkGroup.add(hsBody);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        const fin = addBox(heatsinkGroup, 0.028, 0.16, 0.06, MAT_ALUM, Math.cos(a) * 0.22, 0.43, Math.sin(a) * 0.22, false);
        fin.rotation.y = -a;
      }
      const ledPcb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 22), MAT_PCB_GREEN);
      ledPcb.position.y = 0.56;
      heatsinkGroup.add(ledPcb);
      root.add(heatsinkGroup);

      // Frosted polycarbonate A60 diffuser dome (emissive driven by live AC voltage!)
      const glow = makeLed(0xfde68a, 0.12);
      glow.mat.roughness = 0.28;
      glow.mat.transparent = true;
      glow.mat.opacity = 0.94;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.285, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.72),
        glow.mat
      );
      dome.position.y = 0.65;
      dome.castShadow = true;
      root.add(dome);

      statusLeds.push(glow.mat);
      explodedParts.push(
        { obj: collarGroup, rest: collarGroup.position.clone(), offset: new THREE.Vector3(0, 0.22, 0) },
        { obj: heatsinkGroup, rest: heatsinkGroup.position.clone(), offset: new THREE.Vector3(0, 0.55, 0) },
        { obj: dome, rest: dome.position.clone(), offset: new THREE.Vector3(0, 1.05, 0) }
      );
      return { handled: true, statusLeds, explodedParts };
    }
    case 'smart_ceiling_fan': {
      // Cast canopy + AC junction block (L, N, SPD)
      const canopy = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 24), MAT_DARK_METAL);
      base.position.y = 0.06;
      base.castShadow = true;
      canopy.add(base);
      const termStrip = addBox(canopy, 0.66, 0.12, 0.16, MAT_SLATE, 0, 0.08, 0.28);
      termStrip.castShadow = false;
      for (const [tx, col] of [[-0.24, 0x7c431c], [0, 0x1d4ed8], [0.24, 0xd97706]] as const) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }));
        cap.position.set(tx, 0.15, 0.28);
        canopy.add(cap);
      }
      root.add(canopy);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.92, 16), MAT_ALUM);
      rod.position.y = 0.58;
      rod.castShadow = true;
      root.add(rod);

      const hub = new THREE.Group();
      hub.position.y = 1.06;
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.16, 26), MAT_WHITE);
      motor.castShadow = true;
      hub.add(motor);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.018, 10, 28), MAT_GOLD);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.04;
      hub.add(trim);
      const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 20), MAT_DARK_METAL);
      centerCap.position.y = 0.1;
      hub.add(centerCap);
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI * 2) / 3;
        const arm = addBox(hub, 0.24, 0.035, 0.08, MAT_ALUM, Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3, false);
        arm.rotation.y = -angle;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.025, 0.19), MAT_SLATE);
        blade.position.set(Math.cos(angle) * 0.62, 0.005, Math.sin(angle) * 0.62);
        blade.rotation.set(0.09, -angle, 0);
        blade.castShadow = true;
        hub.add(blade);
      }
      root.add(hub);
      explodedParts.push(
        { obj: rod, rest: rod.position.clone(), offset: new THREE.Vector3(0, 0.25, 0) },
        { obj: hub, rest: hub.position.clone(), offset: new THREE.Vector3(0, 0.72, 0) }
      );
      return { handled: true, motorRotor: hub, statusLeds, explodedParts };
    }
    case 'smart_ac_unit': {
      // Mounting frame + legs
      const chassis = new THREE.Group();
      addBox(chassis, 0.1, 0.4, 0.12, MAT_ALUM, -0.66, 0.2, -0.08);
      addBox(chassis, 0.1, 0.4, 0.12, MAT_ALUM, 0.66, 0.2, -0.08);
      // Lower terminal junction box matching L/N/PE/CMD
      addBox(chassis, 1.24, 0.18, 0.2, MAT_DARK_METAL, 0, 0.1, 0.22);
      for (const [tx, col] of [[-0.46, 0x7c431c], [-0.14, 0x1d4ed8], [0.16, 0x4d7c0f], [0.46, 0xd97706]] as const) {
        const blk = addBox(chassis, 0.16, 0.14, 0.14, new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }), tx, 0.14, 0.28, false);
        blk.castShadow = false;
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12), MAT_GOLD);
        sc.position.set(tx, 0.22, 0.28);
        chassis.add(sc);
      }
      root.add(chassis);

      // Evaporator coil internal core (revealed in exploded view!)
      const coilGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const fin = addBox(coilGroup, 1.48, 0.03, 0.22, MAT_ALUM, 0, 0.52 + i * 0.055, -0.02, false);
        fin.castShadow = false;
      }
      const cuTube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.56, 12), MAT_COPPER);
      cuTube.rotation.z = Math.PI / 2;
      cuTube.position.set(0, 0.64, 0.06);
      coilGroup.add(cuTube);
      root.add(coilGroup);

      // Sculpted outer cabinet + louver + OLED readout
      const cover = new THREE.Group();
      addBox(cover, 1.8, 0.58, 0.44, MAT_WHITE, 0, 0.67, 0);
      addBox(cover, 1.66, 0.09, 0.06, MAT_SLATE, 0, 0.46, 0.22);
      const louver = addBox(cover, 1.6, 0.025, 0.08, MAT_ALUM, 0, 0.42, 0.25, false);
      louver.rotation.x = 0.28;
      // Top intake grille lines
      for (let i = 0; i < 5; i++) {
        addBox(cover, 1.54, 0.015, 0.025, MAT_SLATE, 0, 0.965, -0.14 + i * 0.07, false);
      }
      const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), makeScreen('22 C', '1.2 kW ECO', '#38bdf8'));
      disp.position.set(0.56, 0.72, 0.226);
      cover.add(disp);
      const runLed = makeLed(0x22c55e, 0.35);
      runLed.mesh.position.set(0.76, 0.84, 0.225);
      cover.add(runLed.mesh);
      statusLeds.push(runLed.mat);
      root.add(cover);

      explodedParts.push(
        { obj: coilGroup, rest: coilGroup.position.clone(), offset: new THREE.Vector3(0, 0.35, -0.3) },
        { obj: cover, rest: cover.position.clone(), offset: new THREE.Vector3(0, 0.65, 0.45) }
      );
      return { handled: true, statusLeds, explodedParts };
    }
    case 'smart_plug': {
      // Base tray with DIN/bench feet & side terminal blocks (L IN, N IN, LOAD L, LOAD N)
      const base = new THREE.Group();
      addBox(base, 0.9, 0.14, 0.64, MAT_DARK_METAL, 0, 0.07, 0);
      // Left IN block (L/N) & Right LOAD block (L/N) matching catalog coordinates
      for (const [tx, tz, col] of [
        [-0.44, -0.14, 0x7c431c],
        [-0.44, 0.14, 0x1d4ed8],
        [0.44, -0.14, 0x7c431c],
        [0.44, 0.14, 0x1d4ed8],
      ] as const) {
        addBox(base, 0.16, 0.18, 0.18, new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }), tx, 0.14, tz);
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 12), MAT_GOLD);
        screw.position.set(tx, 0.24, tz);
        base.add(screw);
      }
      // Front logic header (CTL, GND)
      addBox(base, 0.4, 0.1, 0.12, MAT_SLATE, 0, 0.09, 0.3, false);
      for (const tx of [-0.14, 0.14]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 10), MAT_GOLD);
        pin.position.set(tx, 0.14, 0.3);
        base.add(pin);
      }
      root.add(base);

      // Internal relay PCB + copper shunt (revealed in exploded view!)
      const internal = new THREE.Group();
      addBox(internal, 0.66, 0.04, 0.46, MAT_PCB_GREEN, 0, 0.18, 0, false);
      addBox(internal, 0.28, 0.2, 0.22, MAT_STEEL_BLUE, -0.1, 0.29, 0); // Relay coil cube
      const shunt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), MAT_COPPER);
      shunt.position.set(0.2, 0.22, -0.08);
      internal.add(shunt);
      root.add(internal);

      // Molded white outer housing + recessed Type-E/F socket face + physical power button
      const shell = new THREE.Group();
      addBox(shell, 0.74, 0.42, 0.54, MAT_WHITE, 0, 0.35, 0);
      addBox(shell, 0.5, 0.05, 0.38, MAT_DARK_METAL, 0, 0.57, -0.02);
      // Two recessed brass socket slots + earth pin
      const slotL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), MAT_RUBBER);
      slotL.position.set(-0.12, 0.59, -0.02);
      const slotR = slotL.clone();
      slotR.position.x = 0.12;
      const gndClip = addBox(shell, 0.06, 0.05, 0.04, MAT_GOLD, 0, 0.595, -0.14, false);
      gndClip.castShadow = false;
      shell.add(slotL, slotR);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.06, 16), MAT_ALUM);
      btn.position.set(0, 0.58, 0.18);
      shell.add(btn);
      const led = makeLed(0x22c55e, 0.35);
      led.mesh.position.set(0.24, 0.58, 0.18);
      shell.add(led.mesh);
      statusLeds.push(led.mat);
      root.add(shell);

      explodedParts.push(
        { obj: internal, rest: internal.position.clone(), offset: new THREE.Vector3(0, 0.34, 0) },
        { obj: shell, rest: shell.position.clone(), offset: new THREE.Vector3(0, 0.82, 0) }
      );
      return { handled: true, statusLeds, explodedParts };
    }
    case 'smart_door_lock': {
      addBox(root, 0.58, 1.28, 0.26, MAT_DARK_METAL, 0, 0.64, 0);
      const keypad = new THREE.Group();
      addBox(keypad, 0.44, 0.52, 0.05, MAT_SLATE, 0, 0.92, 0.13);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          addBox(keypad, 0.08, 0.08, 0.04, MAT_WHITE, -0.12 + c * 0.12, 1.06 - r * 0.14, 0.16, false);
        }
      }
      root.add(keypad);
      const bolt = addBox(root, 0.12, 0.12, 0.22, MAT_GOLD, -0.32, 0.58, 0, false);
      addBox(root, 0.38, 0.08, 0.14, MAT_ALUM, 0.16, 0.44, 0.18);
      const l = makeLed(0x22c55e);
      l.mesh.position.set(0, 1.2, 0.15);
      root.add(l.mesh);
      statusLeds.push(l.mat);
      explodedParts.push(
        { obj: keypad, rest: keypad.position.clone(), offset: new THREE.Vector3(0, 0, 0.42) },
        { obj: bolt, rest: bolt.position.clone(), offset: new THREE.Vector3(-0.35, 0, 0) }
      );
      return { handled: true, statusLeds, explodedParts };
    }
    case 'rfid_reader_rc522': {
      addBox(root, 0.92, 0.1, 0.68, MAT_PCB_BLUE, 0, 0.05, 0);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 28), MAT_GOLD);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(-0.08, 0.11, 0);
      root.add(coil);
      const ic = addBox(root, 0.2, 0.05, 0.2, MAT_DARK_METAL, 0.26, 0.12, 0);
      ic.castShadow = false;
      const card = addBox(root, 0.44, 0.025, 0.28, MAT_WHITE, -0.08, 0.28, 0.05);
      card.rotation.z = 0.08;
      explodedParts.push({ obj: card, rest: card.position.clone(), offset: new THREE.Vector3(0, 0.45, 0) });
      return { handled: true, statusLeds, explodedParts };
    }
    case 'energy_meter_pzem': {
      // DIN-rail rear chassis + 4 high-voltage screw terminal blocks (L IN, N IN, L OUT, N OUT) + UART pins
      const base = new THREE.Group();
      addBox(base, 1.44, 0.16, 0.88, MAT_DARK_METAL, 0, 0.08, 0);
      // DIN mounting ears
      addBox(base, 0.34, 0.06, 0.96, MAT_SLATE, 0, 0.03, 0, false);

      // Left MAINS INPUT screw block (L IN / N IN) & Right METERED OUTPUT screw block (L OUT / N OUT)
      for (const [tx, tz, col] of [
        [-0.66, -0.18, 0x7c431c],
        [-0.66, 0.16, 0x1d4ed8],
        [0.66, -0.18, 0x7c431c],
        [0.66, 0.16, 0x1d4ed8],
      ] as const) {
        addBox(base, 0.2, 0.2, 0.22, new THREE.MeshStandardMaterial({ color: col, roughness: 0.52 }), tx, 0.16, tz);
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), MAT_GOLD);
        screw.position.set(tx, 0.27, tz);
        base.add(screw);
      }
      // Front UART telemetry connector (TX, GND)
      addBox(base, 0.54, 0.1, 0.14, MAT_SLATE, 0, 0.12, 0.44, false);
      for (const tx of [-0.18, 0.18]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 10), MAT_GOLD);
        pin.position.set(tx, 0.17, 0.44);
        base.add(pin);
      }
      root.add(base);

      // Internal measurement PCB + copper shunt + split-core CT toroid
      const pcb = new THREE.Group();
      addBox(pcb, 1.04, 0.04, 0.66, MAT_PCB_GREEN, 0, 0.19, 0, false);
      addBox(pcb, 0.22, 0.09, 0.18, MAT_DARK_METAL, -0.22, 0.25, 0); // AC/DC module
      addBox(pcb, 0.18, 0.05, 0.18, MAT_DARK_METAL, 0.18, 0.23, 0); // Metering IC
      const shunt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.05), MAT_COPPER);
      shunt.position.set(0.24, 0.22, -0.2);
      pcb.add(shunt);
      const ct = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 12, 22), MAT_STEEL_BLUE);
      ct.position.set(0.68, 0.44, -0.34);
      pcb.add(ct);
      root.add(pcb);

      // Molded white DIN-rail enclosure lid + tilted high-contrast backlit LCD
      const lid = new THREE.Group();
      addBox(lid, 1.12, 0.48, 0.72, MAT_WHITE, 0, 0.43, 0);
      addBox(lid, 0.96, 0.06, 0.5, MAT_DARK_METAL, 0, 0.675, -0.02);
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.42),
        makeScreen('230V AC  PF0.92', 'PZEM-004T METER', '#fde047', '#0a1626')
      );
      scr.rotation.x = -Math.PI / 2;
      scr.position.set(0, 0.71, -0.02);
      lid.add(scr);
      // Engraved side labels strip
      const lbl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.14),
        makeScreen('L/N IN → L/N OUT', '230V 50Hz 100A', '#38bdf8', '#141414')
      );
      lbl.position.set(0, 0.46, 0.365);
      lid.add(lbl);
      const pwrLed = makeLed(0x22c55e, 0.45);
      pwrLed.mesh.position.set(-0.46, 0.69, 0.26);
      lid.add(pwrLed.mesh);
      statusLeds.push(pwrLed.mat);
      root.add(lid);

      explodedParts.push(
        { obj: pcb, rest: pcb.position.clone(), offset: new THREE.Vector3(0, 0.36, 0) },
        { obj: lid, rest: lid.position.clone(), offset: new THREE.Vector3(0, 0.88, 0) }
      );
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 11: INDUSTRIAL IoT (IIoT) ═══════════════════════════════════
    case 'industrial_motor_3ph': {
      addBox(root, 1.35, 0.16, 0.92, MAT_DARK_METAL, 0, 0.08, 0);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 22), MAT_STEEL_BLUE);
      body.rotation.z = Math.PI / 2;
      body.position.set(0, 0.54, 0);
      body.castShadow = true;
      root.add(body);
      for (let i = 0; i < 6; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.92), MAT_STEEL_BLUE);
        fin.position.set(0, 0.54 + Math.cos((i * Math.PI) / 3) * 0.41, Math.sin((i * Math.PI) / 3) * 0.41);
        fin.rotation.x = (i * Math.PI) / 3;
        root.add(fin);
      }
      addBox(root, 0.36, 0.22, 0.32, MAT_DARK_METAL, 0, 1.0, 0);
      const rotor = new THREE.Group();
      rotor.position.set(0.76, 0.54, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 16), MAT_ALUM);
      shaft.rotation.z = Math.PI / 2;
      const key = addBox(rotor, 0.36, 0.05, 0.18, MAT_SAFETY_YEL, 0.08, 0.09, 0);
      key.castShadow = false;
      rotor.add(shaft);
      root.add(rotor);
      return { handled: true, motorRotor: rotor, statusLeds, explodedParts };
    }
    case 'conveyor_belt_unit': {
      addBox(root, 2.5, 0.22, 0.96, MAT_DARK_METAL, 0, 0.52, 0);
      addBox(root, 2.38, 0.07, 0.78, MAT_RUBBER, 0, 0.66, 0);
      for (const sx of [-1.05, 1.05]) {
        for (const sz of [-0.36, 0.36]) {
          addBox(root, 0.1, 0.48, 0.1, MAT_SAFETY_YEL, sx, 0.24, sz);
        }
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.86, 16), MAT_ALUM);
        roller.rotation.x = Math.PI / 2;
        roller.position.set(sx * 1.15, 0.54, 0);
        root.add(roller);
      }
      addBox(root, 0.36, 0.28, 0.36, MAT_WOOD, -0.45, 0.84, 0);
      addBox(root, 0.32, 0.22, 0.32, MAT_SAFETY_ORG, 0.48, 0.8, 0.05);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'plc_controller': {
      addBox(root, 1.72, 0.95, 0.62, MAT_SLATE, 0, 0.475, 0);
      addBox(root, 1.66, 0.14, 0.08, MAT_SAFETY_YEL, 0, 0.9, 0.31);
      addBox(root, 0.48, 0.78, 0.08, MAT_DARK_METAL, -0.52, 0.46, 0.3);
      for (let m = 0; m < 4; m++) {
        const led = makeLed(m === 0 ? 0x22c55e : m === 1 ? 0x38bdf8 : 0xeab308);
        led.mesh.position.set(-0.62 + m * 0.14, 0.72, 0.35);
        root.add(led.mesh);
        statusLeds.push(led.mat);
      }
      for (let i = 0; i < 6; i++) {
        addBox(root, 0.12, 0.14, 0.08, MAT_PCB_GREEN, -0.1 + i * 0.16, 0.24, 0.31);
        addBox(root, 0.12, 0.14, 0.08, MAT_SAFETY_ORG, -0.1 + i * 0.16, 0.66, 0.31);
      }
      return { handled: true, statusLeds, explodedParts };
    }
    case 'vibration_sensor': {
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 6), MAT_ALUM);
      hex.position.y = 0.07;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 18), MAT_SAFETY_YEL);
      body.position.y = 0.36;
      const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12), MAT_DARK_METAL);
      conn.position.y = 0.66;
      root.add(hex, body, conn);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'pressure_sensor_ind': {
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 6), MAT_COPPER);
      port.position.y = 0.11;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 22), MAT_ALUM);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, 0.52, 0);
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.27, 22), makeScreen('6.2 BAR', 'NOMINAL', '#38bdf8', '#f8fafc'));
      face.position.set(0, 0.52, 0.095);
      root.add(port, dial, face);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'proximity_inductive': {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.85, 18), MAT_ALUM);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0, 0.22, 0);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.1, 18), MAT_SAFETY_ORG);
      tip.rotation.z = Math.PI / 2;
      tip.position.set(0.42, 0.22, 0);
      addBox(root, 0.18, 0.32, 0.32, MAT_DARK_METAL, -0.1, 0.16, 0);
      const l = makeLed(0xeab308);
      l.mesh.position.set(-0.36, 0.26, 0.13);
      root.add(barrel, tip, l.mesh);
      statusLeds.push(l.mat);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'scada_hmi_panel': {
      addBox(root, 1.55, 0.12, 0.72, MAT_DARK_METAL, 0, 0.06, 0);
      const panel = addBox(root, 1.5, 1.05, 0.16, MAT_SLATE, 0, 0.62, -0.1);
      panel.rotation.x = -0.18;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.82), makeScreen('SCADA HMI', 'M1:RUN  ALM:0', '#22c55e'));
      scr.position.set(0, 0.64, -0.01);
      scr.rotation.x = -0.18;
      root.add(scr);
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 12: IoT CYBERSECURITY ═══════════════════════════════════════
    case 'secure_element_atecc': {
      addBox(root, 0.78, 0.09, 0.68, MAT_PCB_GREEN, 0, 0.06, 0);
      addBox(root, 0.32, 0.09, 0.32, MAT_DARK_METAL, 0, 0.14, 0);
      const shield = addBox(root, 0.18, 0.02, 0.18, MAT_GOLD, 0, 0.195, 0);
      shield.castShadow = false;
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.08), MAT_ALUM);
        p.position.set(-0.2 + i * 0.13, 0.08, 0.32);
        root.add(p);
      }
      return { handled: true, statusLeds, explodedParts };
    }
    case 'tls_firewall_gw': {
      addBox(root, 1.65, 0.48, 0.92, MAT_DARK_METAL, 0, 0.24, 0);
      addBox(root, 1.58, 0.06, 0.86, MAT_STEEL_BLUE, 0, 0.5, 0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), makeScreen('TLS 1.3 GW', 'AES-256 ACTIVE', '#4ade80'));
      scr.position.set(-0.24, 0.26, 0.466);
      root.add(scr);
      for (let i = 0; i < 4; i++) {
        addBox(root, 0.14, 0.14, 0.05, MAT_ALUM, 0.3 + i * 0.16, 0.24, 0.46);
      }
      return { handled: true, statusLeds, explodedParts };
    }
    case 'cert_authority_node': {
      addBox(root, 1.18, 1.25, 0.85, MAT_DARK_METAL, 0, 0.625, 0);
      addBox(root, 0.98, 0.95, 0.06, MAT_SLATE, 0, 0.65, 0.43);
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 6), MAT_GOLD);
      badge.rotation.x = Math.PI / 2;
      badge.position.set(0, 0.72, 0.48);
      root.add(badge);
      const l = makeLed(0x22c55e);
      l.mesh.position.set(0, 1.05, 0.47);
      root.add(l.mesh);
      statusLeds.push(l.mat);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'ota_update_server': {
      addBox(root, 1.28, 1.35, 0.88, MAT_SLATE, 0, 0.675, 0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.56), makeScreen('OTA v2.4.1', 'SIG VERIFIED', '#38bdf8'));
      scr.position.set(0, 0.84, 0.448);
      root.add(scr);
      const l = makeLed(0x38bdf8);
      l.mesh.position.set(-0.38, 0.3, 0.45);
      root.add(l.mesh);
      statusLeds.push(l.mat);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'siem_monitor_node': {
      addBox(root, 0.8, 0.08, 0.5, MAT_DARK_METAL, 0, 0.04, 0);
      addBox(root, 1.75, 1.05, 0.09, MAT_DARK_METAL, 0, 0.9, 0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.9), makeScreen('SOC / SIEM', 'ALERTS: MONITOR', '#facc15'));
      scr.position.set(0, 0.9, 0.05);
      root.add(scr);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'hsm_key_vault': {
      addBox(root, 1.05, 0.72, 0.92, MAT_DARK_METAL, 0, 0.36, 0);
      const door = addBox(root, 0.88, 0.56, 0.06, MAT_ALUM, 0, 0.36, 0.46);
      door.castShadow = true;
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 18), MAT_GOLD);
      wheel.position.set(0.12, 0.36, 0.51);
      root.add(wheel);
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 13: AUTONOMOUS ROBOTICS (Advanced Realism Upgrade) ══════════
    case 'lidar_scanner_2d': {
      const k = createRealismKit(_maxAniso);
      const baseGroup = new THREE.Group();
      addBeveledBox(baseGroup, 0.92, 0.14, 0.92, 0, 0.07, 0, k.castIron, 0.05, 0.015);
      addBeveledBox(baseGroup, 0.78, 0.07, 0.78, 0, 0.165, 0, k.anodizedDark, 0.04, 0.01);
      addHexBoltRing(baseGroup, 0.44, 0.15, 4, 0.032, 0.038, k.chrome);
      // Ribbed aluminum cooling collar & rear JST/UART gland + braided cable
      addCoolingFins(baseGroup, 7, 0.62, 0.035, 0.08, 0.1, 0.13, k.anodizedSilver, -0.4);
      addCylM(baseGroup, 0.06, 0.065, 0.14, -0.42, 0.08, 0, k.brass, 12).rotation.z = Math.PI / 2;
      addCableTube(baseGroup, [[-0.48, 0.08, 0], [-0.62, 0.06, -0.1], [-0.66, 0.02, -0.24]], 0.024, k.rubberMatte, 14);
      addLedDot(baseGroup, 0.34, 0.16, 0.34, 0x22c55e, k, statusLeds, 0.028);
      addLedDot(baseGroup, 0.24, 0.16, 0.34, 0x38bdf8, k, statusLeds, 0.024);
      root.add(baseGroup);

      // Rotating optical turret assembly
      const turret = new THREE.Group();
      turret.position.set(0, 0.34, 0);
      addCylM(turret, 0.33, 0.35, 0.08, 0, -0.1, 0, k.anodizedSilver, 28);
      addCylM(turret, 0.315, 0.315, 0.18, 0, 0.02, 0, k.opticSmoked, 32);
      // Dual optical lens windows inside smoked visor
      const txLens = addCylM(turret, 0.055, 0.055, 0.05, -0.07, 0.02, 0.3, k.lensIr, 16);
      txLens.rotation.x = Math.PI / 2;
      const rxLens = addCylM(turret, 0.065, 0.065, 0.05, 0.07, 0.02, 0.3, k.lensBlue, 16);
      rxLens.rotation.x = Math.PI / 2;
      const scanStripe = addBoxM(turret, 0.22, 0.028, 0.025, 0, 0.02, 0.315, k.led(0xef4444, 1.15));
      statusLeds.push(scanStripe.material as THREE.MeshStandardMaterial);
      const topCap = addCylM(turret, 0.31, 0.325, 0.055, 0, 0.135, 0, k.anodizedDark, 28);
      void topCap;
      addCylM(turret, 0.18, 0.19, 0.015, 0, 0.168, 0, k.brass, 20);
      addHexBoltRing(turret, 0.25, 0.168, 6, 0.018, 0.018, k.chrome);
      root.add(turret);

      explodedParts.push(
        { obj: baseGroup, rest: baseGroup.position.clone(), offset: new THREE.Vector3(0, -0.18, 0) },
        { obj: turret, rest: turret.position.clone(), offset: new THREE.Vector3(0, 0.38, 0) }
      );
      return { handled: true, motorRotor: turret, statusLeds, explodedParts };
    }
    case 'differential_robot_bot': {
      const k = createRealismKit(_maxAniso);
      // Lower anodized 6061 aluminum deck
      const lowerDeck = new THREE.Group();
      addBeveledBox(lowerDeck, 1.42, 0.09, 1.06, 0, 0.22, 0, k.anodizedSilver, 0.08, 0.012);
      addBoxM(lowerDeck, 1.46, 0.035, 1.1, 0, 0.19, 0, k.safetyYellow);
      // Brass hex standoffs connecting lower and upper decks
      [[-0.52, -0.38], [0.52, -0.38], [-0.52, 0.38], [0.52, 0.38]].forEach(([sx, sz]) => {
        addCylM(lowerDeck, 0.036, 0.036, 0.18, sx, 0.35, sz, k.brass, 6);
      });
      // Rear ball caster housing & chrome ball
      addCylM(lowerDeck, 0.13, 0.15, 0.08, 0.48, 0.14, 0, k.castIron, 16);
      const caster = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), k.chrome);
      caster.position.set(0.48, 0.105, 0);
      caster.castShadow = true;
      lowerDeck.add(caster);
      // Front 5-channel IR reflectance array PCB
      const irBar = addBoxM(lowerDeck, 0.16, 0.04, 0.78, 0.68, 0.15, 0, k.pcbGreen);
      void irBar;
      for (let i = -2; i <= 2; i++) {
        addBoxM(lowerDeck, 0.06, 0.045, 0.06, 0.7, 0.12, i * 0.15, k.absBlack);
      }
      // Front ultrasonic HC-SR04 bumper eyes
      addBoxM(lowerDeck, 0.06, 0.16, 0.42, 0.71, 0.3, 0, k.pcbBlue);
      [-0.11, 0.11].forEach((uz) => {
        const can = addCylM(lowerDeck, 0.062, 0.062, 0.09, 0.76, 0.3, uz, k.brushedSteel, 18);
        can.rotation.z = Math.PI / 2;
        const meshCore = addCylM(lowerDeck, 0.048, 0.048, 0.095, 0.762, 0.3, uz, k.anodizedDark, 16);
        meshCore.rotation.z = Math.PI / 2;
      });
      // Drive wheels with tread, rims, spokes & brass encoder discs
      const wheelGroup = new THREE.Group();
      addDetailedWheel(wheelGroup, -0.18, 0.28, -0.58, 0.28, 0.15, k, 'z');
      addDetailedWheel(wheelGroup, -0.18, 0.28, 0.58, 0.28, 0.15, k, 'z');
      [-0.45, 0.45].forEach((ez) => {
        const disc = addGearDisc(wheelGroup, 0.12, 0.095, 0.018, 16, k.brass);
        disc.position.set(-0.18, 0.28, ez);
      });
      lowerDeck.add(wheelGroup);
      root.add(lowerDeck);

      // Upper carbon-fiber deck + compute PCB + LiFePO4 battery pack
      const upperDeck = new THREE.Group();
      addBeveledBox(upperDeck, 1.32, 0.065, 0.98, -0.02, 0.46, 0, k.carbon, 0.07, 0.01);
      addBoxM(upperDeck, 0.56, 0.035, 0.44, -0.26, 0.51, 0.16, k.pcbDark);
      addPinHeader(upperDeck, 6, 2, -0.26, 0.525, 0.34, k.brass, k.absBlack, 0.042);
      // Battery enclosure with safety label
      addBeveledBox(upperDeck, 0.48, 0.16, 0.58, -0.34, 0.57, -0.12, k.cobaltBlue, 0.02, 0.008);
      addBoxM(upperDeck, 0.08, 0.04, 0.12, -0.16, 0.66, -0.08, k.brass);
      addLedDot(upperDeck, 0.54, 0.51, 0.36, 0x22c55e, k, statusLeds, 0.028);
      addLedDot(upperDeck, 0.54, 0.51, 0.25, 0x38bdf8, k, statusLeds, 0.024);
      root.add(upperDeck);

      // Top rotating 360° LiDAR puck
      const puck = new THREE.Group();
      puck.position.set(0.18, 0.58, 0);
      addCylM(puck, 0.2, 0.22, 0.08, 0, -0.04, 0, k.castIron, 22);
      addCylM(puck, 0.185, 0.185, 0.1, 0, 0.045, 0, k.opticSmoked, 24);
      addBoxM(puck, 0.05, 0.035, 0.03, 0.18, 0.045, 0, k.led(0x38bdf8, 1.0));
      addCylM(puck, 0.185, 0.19, 0.028, 0, 0.105, 0, k.anodizedSilver, 22);
      root.add(puck);

      explodedParts.push(
        { obj: lowerDeck, rest: lowerDeck.position.clone(), offset: new THREE.Vector3(0, -0.22, 0) },
        { obj: upperDeck, rest: upperDeck.position.clone(), offset: new THREE.Vector3(0, 0.22, 0) },
        { obj: puck, rest: puck.position.clone(), offset: new THREE.Vector3(0, 0.62, 0) }
      );
      return { handled: true, motorRotor: puck, statusLeds, explodedParts };
    }
    case 'warehouse_rack': {
      const k = createRealismKit(_maxAniso);
      // Four punched steel-blue upright columns + bolted floor anchor plates
      for (const sx of [-0.74, 0.74]) {
        for (const sz of [-0.36, 0.36]) {
          addBoxM(root, 0.085, 1.76, 0.085, sx, 0.88, sz, k.rackUpright);
          addBoxM(root, 0.16, 0.035, 0.16, sx, 0.018, sz, k.castIron);
          addHexBoltRing(root, 0.055, 0.042, 4, 0.014, 0.02, k.chrome, sx, sz);
        }
        // Diagonal side truss cross-bracing
        for (let b = 0; b < 3; b++) {
          const brace = addBoxM(root, 0.028, 0.76, 0.028, sx, 0.38 + b * 0.52, 0, k.rackBlue);
          brace.rotation.x = b % 2 === 0 ? 0.68 : -0.68;
        }
      }
      // Three safety-orange step beams with wire decking, pallets, cartons & totes
      for (let lvl = 0; lvl < 3; lvl++) {
        const y = 0.28 + lvl * 0.58;
        addBoxM(root, 1.56, 0.072, 0.065, 0, y, -0.36, k.safetyOrange);
        addBoxM(root, 1.56, 0.072, 0.065, 0, y, 0.36, k.safetyOrange);
        // Steel cross-deck slats
        for (let s = -4; s <= 4; s++) {
          addBoxM(root, 0.045, 0.022, 0.7, s * 0.17, y + 0.028, 0, k.brushedSteel);
        }
        // Wooden pallet + cargo
        addBoxM(root, 0.56, 0.045, 0.54, -0.36, y + 0.062, 0, k.wood);
        [-0.22, 0, 0.22].forEach((px) => addBoxM(root, 0.06, 0.03, 0.52, -0.36 + px, y + 0.038, 0, k.wood));
        addBoxM(root, 0.48, 0.32, 0.44, -0.36, y + 0.24, 0, k.cardboard);
        if (lvl < 2) {
          addBeveledBox(root, 0.46, 0.24, 0.42, 0.34, y + 0.16, 0, lvl === 0 ? k.cobaltBlue : k.cabinetSlate, 0.025, 0.01);
          addBoxM(root, 0.5, 0.035, 0.46, 0.34, y + 0.29, 0, k.absBlack);
        } else {
          addBoxM(root, 0.4, 0.22, 0.38, 0.34, y + 0.15, 0, k.wood);
        }
      }
      return { handled: true, statusLeds, explodedParts };
    }
    case 'delivery_station': {
      const k = createRealismKit(_maxAniso);
      // Heavy chamfered industrial concrete/epoxy dock pad with hazard apron
      addBeveledBox(root, 1.52, 0.08, 1.32, 0, 0.04, 0, k.concretePad, 0.04, 0.01);
      addBoxM(root, 1.46, 0.024, 1.24, 0, 0.09, 0, k.hazard);
      addBeveledBox(root, 1.18, 0.032, 0.96, 0, 0.105, 0, k.castIron, 0.025, 0.008);
      // Alignment wheel-guide rails
      [-0.48, 0.48].forEach((gx) => {
        addBeveledBox(root, 0.08, 0.07, 0.88, gx, 0.14, 0.08, k.safetyYellow, 0.018, 0.008);
      });
      // Rubber dock bumper blocks
      [-0.36, 0.36].forEach((bx) => addBeveledBox(root, 0.2, 0.16, 0.09, bx, 0.18, -0.5, k.rubberMatte, 0.02, 0.008));
      // Brushed aluminum gantry mast + flanged foot + backlit Bay A LED sign
      addBoxM(root, 0.26, 0.04, 0.26, -0.56, 0.11, -0.48, k.castIron);
      addHexBoltRing(root, 0.1, 0.135, 4, 0.016, 0.02, k.chrome, -0.56, -0.48);
      addBoxM(root, 0.1, 0.96, 0.1, -0.56, 0.59, -0.48, k.anodizedSilver);
      const signGroup = new THREE.Group();
      signGroup.position.set(-0.2, 0.98, -0.42);
      addBeveledBox(signGroup, 0.78, 0.38, 0.075, 0, 0, 0, k.castIron, 0.02, 0.008);
      const signTex = makeDisplayCanvasTexture('BAY A', 'AMR DROP ZONE', '#0f172a', '#f8fafc', '#facc15', _maxAniso, 'MAX 50 KG');
      addDisplayPanel(signGroup, 0.7, 0.31, signTex, 0, 0, 0.041, 0, 0, 0, 0.65);
      root.add(signGroup);
      // Beacon lamp on gantry top
      addCylM(root, 0.055, 0.06, 0.06, -0.56, 1.1, -0.48, k.castIron, 16);
      const beaconMat = k.led(0x22c55e, 1.05);
      statusLeds.push(beaconMat);
      addCylM(root, 0.048, 0.048, 0.09, -0.56, 1.17, -0.48, beaconMat, 16);

      explodedParts.push({ obj: signGroup, rest: signGroup.position.clone(), offset: new THREE.Vector3(0, 0.35, 0.25) });
      return { handled: true, statusLeds, explodedParts };
    }
    case 'charging_dock': {
      const k = createRealismKit(_maxAniso);
      // Heavy steel base plate + chamfered alignment ramp
      addBeveledBox(root, 1.02, 0.1, 0.88, 0, 0.05, 0, k.castIron, 0.04, 0.012);
      addBoxM(root, 0.92, 0.025, 0.12, 0, 0.022, 0.44, k.hazard);
      // Spring-loaded machined brass charging contact blades
      [-0.22, 0.22].forEach((cx) => {
        addBoxM(root, 0.2, 0.05, 0.24, cx, 0.115, 0.22, k.absBlack);
        const blade = addBeveledBox(root, 0.14, 0.055, 0.2, cx, 0.155, 0.22, k.brass, 0.012, 0.006);
        blade.rotation.x = 0.08;
      });
      // Upright charger cabinet with contrast trim, vent grille, OLED readout & IR window
      const tower = new THREE.Group();
      addBeveledBox(tower, 0.86, 0.72, 0.24, 0, 0.46, -0.28, k.cabinetDoor, 0.035, 0.012);
      addBoxM(tower, 0.88, 0.05, 0.26, 0, 0.8, -0.28, k.cabinetSlate);
      addBoxM(tower, 0.88, 0.045, 0.26, 0, 0.12, -0.28, k.castIron);
      // Rear vent grille & cable gland
      addBoxM(tower, 0.56, 0.36, 0.02, 0, 0.48, -0.405, k.ventGrille);
      addCableTube(tower, [[0.32, 0.22, -0.4], [0.46, 0.14, -0.48], [0.5, 0.04, -0.58]], 0.026, k.rubberMatte, 12);
      // Front alignment IR homing window + backlit status screen
      addBoxM(tower, 0.48, 0.09, 0.028, 0, 0.28, -0.155, k.opticSmoked);
      const dockTex = makeDisplayCanvasTexture('DOCK 24V', 'AUTO-CHARGE', '#0c1624', '#f8fafc', '#22c55e', _maxAniso, '10A CC/CV');
      addDisplayPanel(tower, 0.52, 0.24, dockTex, 0, 0.56, -0.155, 0, 0, 0, 0.62);
      addLedDot(tower, -0.32, 0.72, -0.155, 0x22c55e, k, statusLeds, 0.028);
      addLedDot(tower, -0.22, 0.72, -0.155, 0x38bdf8, k, statusLeds, 0.024);
      root.add(tower);

      explodedParts.push({ obj: tower, rest: tower.position.clone(), offset: new THREE.Vector3(0, 0.32, -0.28) });
      return { handled: true, statusLeds, explodedParts };
    }
    case 'obstacle_crate': {
      const k = createRealismKit(_maxAniso);
      // Timber shipping crate core with framed outer battens & diagonal braces
      addBoxM(root, 0.72, 0.72, 0.72, 0, 0.39, 0, k.wood);
      // Pallet skid base with hazard bumper skirt
      addBoxM(root, 0.82, 0.07, 0.82, 0, 0.035, 0, k.castIron);
      addBoxM(root, 0.835, 0.055, 0.835, 0, 0.08, 0, k.hazard);
      // Corner steel reinforcement brackets
      for (const sx of [-0.36, 0.36]) {
        for (const sz of [-0.36, 0.36]) {
          addBoxM(root, 0.075, 0.72, 0.075, sx, 0.42, sz, k.anodizedDark);
        }
      }
      // Top steel lid rim & hazard edge
      addBoxM(root, 0.82, 0.06, 0.82, 0, 0.78, 0, k.safetyOrange);
      // Diagonal timber braces on front/back faces
      [-0.365, 0.365].forEach((fz) => {
        const d1 = addBoxM(root, 0.08, 0.84, 0.025, 0, 0.42, fz, k.wood);
        d1.rotation.z = Math.PI / 4;
      });
      // Stenciled shipping placard on front
      const labelTex = makeDisplayCanvasTexture('CAUTION', 'OBSTACLE 42 KG', '#1f242c', '#facc15', '#f97316', _maxAniso);
      addDisplayPanel(root, 0.44, 0.22, labelTex, 0, 0.42, 0.382, 0, 0, 0, 0.12);
      return { handled: true, statusLeds, explodedParts };
    }
    default:
      return { handled: false, explodedParts: [] };
  }
}
