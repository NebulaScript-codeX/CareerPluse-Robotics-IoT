import * as THREE from 'three';
import type { ComponentTypeId } from '../types/platform';
import type { ExplodedPart } from './modelsM34';

/**
 * High-detail procedural engineering 3D models for Module 07 (IoT Architecture)
 * and Module 08 (IoT Communication Protocols).
 * Built with realistic proportions, CNC-style enclosures, heatsink fins, SMA dipole
 * antennas, RJ45 Ethernet ports, silkscreen PCBs, glowing status LEDs, and probes.
 */

export interface M78BuildResult {
  handled: boolean;
  statusLeds?: THREE.MeshStandardMaterial[];
  motorRotor?: THREE.Object3D;
  explodedParts: ExplodedPart[];
}

const M_MATTE_WHITE = new THREE.MeshStandardMaterial({ color: 0xeeeeea, roughness: 0.42, metalness: 0.04 });
const M_ALUMINUM = new THREE.MeshStandardMaterial({ color: 0xbac0c8, roughness: 0.28, metalness: 0.85 });
const M_DARK_ANOD = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.36, metalness: 0.72 });
const M_CHARCOAL = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.56, metalness: 0.14 });
const M_SLATE = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.5, metalness: 0.22 });
const M_GOLD = new THREE.MeshStandardMaterial({ color: 0xc9a848, roughness: 0.22, metalness: 0.94 });
const M_PCB_BLUE = new THREE.MeshStandardMaterial({ color: 0x164a78, roughness: 0.42, metalness: 0.12 });
const M_PCB_GREEN = new THREE.MeshStandardMaterial({ color: 0x1a5e3a, roughness: 0.45, metalness: 0.1 });
const M_PCB_RED = new THREE.MeshStandardMaterial({ color: 0x8d2424, roughness: 0.44, metalness: 0.1 });
const M_RUBBER = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.88, metalness: 0.0 });
const M_GLASS_CYAN = new THREE.MeshPhysicalMaterial({
  color: 0x0ea5e9,
  roughness: 0.12,
  metalness: 0.05,
  transmission: 0.45,
  transparent: true,
  opacity: 0.78,
});
const M_PORT_DARK = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.65, metalness: 0.2 });

function makeLed(color: number, intensity = 1.15): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial } {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    roughness: 0.25,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.05), mat);
  return { mesh, mat };
}

function addAntenna(group: THREE.Group, x: number, y: number, z: number, height = 1.05, tiltX = 0): THREE.Group {
  const ant = new THREE.Group();
  ant.position.set(x, y, z);
  ant.rotation.x = tiltX;
  const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.11, 10), M_GOLD);
  sma.position.y = 0.055;
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 12), M_RUBBER);
  hinge.position.y = 0.16;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, height, 12), M_RUBBER);
  mast.position.y = 0.22 + height / 2;
  mast.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), M_RUBBER);
  cap.position.y = 0.22 + height;
  ant.add(sma, hinge, mast, cap);
  group.add(ant);
  return ant;
}

function addRj45Port(group: THREE.Group, x: number, y: number, z: number) {
  const shell = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.12), M_ALUMINUM);
  shell.position.set(x, y, z);
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), M_PORT_DARK);
  cavity.position.set(x, y - 0.01, z + 0.05);
  group.add(shell, cavity);
}

function makeScreen(title: string, subtitle: string, accent = '#38bdf8'): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = accent;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(title, 18, 46);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '18px monospace';
    ctx.fillText(subtitle, 18, 86);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0x0b2538),
    emissiveMap: tex,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
}

export function buildM78Component3D(
  typeId: ComponentTypeId,
  root: THREE.Group,
  _maxAniso: number
): M78BuildResult {
  const statusLeds: THREE.MeshStandardMaterial[] = [];
  const explodedParts: ExplodedPart[] = [];

  switch (typeId) {
    case 'iot_gateway': {
      // Industrial DIN-rail IoT Edge Gateway with dual SMA antennas, heatsink ribs, OLED & RJ45 ports
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.52, 1.24), M_DARK_ANOD);
      base.position.y = 0.26;
      base.castShadow = true;
      base.receiveShadow = true;
      const topLid = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 1.16), M_SLATE);
      topLid.position.y = 0.55;
      root.add(base, topLid);
      explodedParts.push({ obj: topLid, rest: topLid.position.clone(), offset: new THREE.Vector3(0, 0.65, 0) });

      // Side cooling fins
      for (let i = -3; i <= 3; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.28), M_DARK_ANOD);
        fin.position.set(i * 0.22, 0.26, 0);
        root.add(fin);
      }

      // Dual antennas
      const antL = addAntenna(root, -0.58, 0.56, -0.45, 0.92, -0.1);
      const antR = addAntenna(root, 0.58, 0.56, -0.45, 0.92, -0.1);
      explodedParts.push({ obj: antL, rest: antL.position.clone(), offset: new THREE.Vector3(-0.2, 0.45, 0) });
      explodedParts.push({ obj: antR, rest: antR.position.clone(), offset: new THREE.Vector3(0.2, 0.45, 0) });

      // Status OLED screen on top
      const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.41), makeScreen('IOT-GW-01', 'EDGE ACTIVE', '#38bdf8'));
      oled.rotation.x = -Math.PI / 2;
      oled.position.set(-0.22, 0.595, 0.12);
      root.add(oled);

      // Front RJ45 Ethernet ports + LED strip
      addRj45Port(root, -0.48, 0.24, 0.61);
      addRj45Port(root, -0.16, 0.24, 0.61);
      [0x22c55e, 0x38bdf8, 0xf59e0b].forEach((c, i) => {
        const led = makeLed(c, 1.3);
        led.mesh.position.set(0.32 + i * 0.16, 0.60, 0.32);
        root.add(led.mesh);
        statusLeds.push(led.mat);
      });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'wifi_router': {
      // Modern 4-antenna dual-band Wi-Fi router
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.24, 1.15), M_MATTE_WHITE);
      body.position.y = 0.16;
      body.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 1.1), M_CHARCOAL);
      trim.position.y = 0.04;
      root.add(body, trim);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.5), M_PORT_DARK);
      vent.position.set(0, 0.28, -0.12);
      root.add(vent);

      [-0.78, -0.26, 0.26, 0.78].forEach((x) => {
        addAntenna(root, x, 0.22, -0.56, 1.05, -0.18);
      });
      [0x38bdf8, 0x38bdf8, 0x22c55e, 0x22c55e].forEach((c, i) => {
        const led = makeLed(c, 1.2);
        led.mesh.position.set(-0.36 + i * 0.24, 0.275, 0.42);
        root.add(led.mesh);
        statusLeds.push(led.mat);
      });
      [-0.6, -0.32, -0.04, 0.24].forEach((x) => addRj45Port(root, x, 0.14, 0.56));
      return { handled: true, statusLeds, explodedParts };
    }

    case 'wifi_access_point': {
      // Ceiling-mount saucer enterprise Wi-Fi AP with glowing cyan ring
      const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 0.09, 32), M_CHARCOAL);
      basePlate.position.y = 0.045;
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.76, 0.2, 32), M_MATTE_WHITE);
      dome.position.y = 0.18;
      dome.castShadow = true;
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 10, 28), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.285;
      statusLeds.push(ringMat);
      root.add(basePlate, dome, ring);
      explodedParts.push({ obj: dome, rest: dome.position.clone(), offset: new THREE.Vector3(0, 0.55, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'edge_computer': {
      // Industrial fanless aluminum edge compute box (Jetson/IPC class)
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.62, 1.32), M_ALUMINUM);
      chassis.position.y = 0.31;
      chassis.castShadow = true;
      root.add(chassis);
      for (let i = -5; i <= 5; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 1.24), M_DARK_ANOD);
        fin.position.set(i * 0.13, 0.68, 0);
        root.add(fin);
        explodedParts.push({ obj: fin, rest: fin.position.clone(), offset: new THREE.Vector3(0, 0.4, 0) });
      }
      const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 0.08), M_DARK_ANOD);
      frontPlate.position.set(0, 0.31, 0.65);
      root.add(frontPlate);
      addRj45Port(root, -0.42, 0.28, 0.69);
      addRj45Port(root, -0.1, 0.28, 0.69);
      const usb1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.06), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
      usb1.position.set(0.28, 0.32, 0.70);
      const led = makeLed(0x22c55e, 1.4);
      led.mesh.position.set(0.56, 0.42, 0.70);
      statusLeds.push(led.mat);
      root.add(usb1, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'cloud_server': {
      // Sleek vertical mini rack tower representing Cloud Server / API ingest cluster
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.95, 1.15), M_DARK_ANOD);
      frame.position.y = 0.975;
      frame.castShadow = true;
      root.add(frame);
      for (let r = 0; r < 5; r++) {
        const y = 0.28 + r * 0.34;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.08), M_SLATE);
        blade.position.set(0, y, 0.56);
        const led = makeLed(r === 0 ? 0x38bdf8 : 0x22c55e, 1.25);
        led.mesh.position.set(0.42, y, 0.61);
        statusLeds.push(led.mat);
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.04), M_PORT_DARK);
        slot.position.set(-0.1, y, 0.60);
        root.add(blade, led.mesh, slot);
      }
      const cloudCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 24), M_GLASS_CYAN);
      cloudCap.position.set(0, 1.99, 0);
      root.add(cloudCap);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'mqtt_broker_node': {
      // Dedicated Broker appliance with cyan top routing panel & OLED topic display
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.72, 1.12), M_CHARCOAL);
      box.position.y = 0.36;
      box.castShadow = true;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.48), makeScreen('MQTT:1883', 'PUB/SUB READY', '#22c55e'));
      screen.position.set(0, 0.42, 0.565);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.08, 1.16), M_ALUMINUM);
      topBar.position.y = 0.74;
      const led = makeLed(0x38bdf8, 1.5);
      led.mesh.position.set(-0.48, 0.79, 0.38);
      statusLeds.push(led.mat);
      addAntenna(root, 0.5, 0.76, -0.35, 0.55);
      root.add(box, screen, topBar, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'smart_relay_module': {
      // High-detail 2-channel smart relay module with blue relay cubes & screw terminals
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.92), M_PCB_BLUE);
      pcb.position.y = 0.06;
      pcb.castShadow = true;
      root.add(pcb);
      const relayMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.32 });
      [-0.28, 0.28].forEach((x) => {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.56), relayMat);
        cube.position.set(x, 0.29, -0.06);
        cube.castShadow = true;
        root.add(cube);
        explodedParts.push({ obj: cube, rest: cube.position.clone(), offset: new THREE.Vector3(0, 0.45, 0) });
      });
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.2, 0.22), M_PCB_GREEN);
      term.position.set(0, 0.18, 0.36);
      const led = makeLed(0xef4444, 1.1);
      led.mesh.position.set(-0.56, 0.11, 0.32);
      statusLeds.push(led.mat);
      root.add(term, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'smart_home_hub': {
      // Cylindrical matte-white Smart Home Hub with recessed cyan LED ring
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.38, 32), M_MATTE_WHITE);
      base.position.y = 0.19;
      base.castShadow = true;
      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.06, 32), M_SLATE);
      topCap.position.y = 0.4;
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.022, 12, 36), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.385;
      statusLeds.push(ringMat);
      root.add(base, topCap, ring);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'ble_beacon': {
      // Compact puck BLE 5.x beacon with perforated matte enclosure
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.22, 28), M_MATTE_WHITE);
      puck.position.y = 0.11;
      puck.castShadow = true;
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
      badge.position.y = 0.225;
      const led = makeLed(0x38bdf8, 1.5);
      led.mesh.position.set(0.28, 0.225, 0);
      statusLeds.push(led.mat);
      root.add(puck, badge, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'wearable_sensor': {
      // Smartwatch-style BLE wearable sensor with curved strap & OLED screen
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 1.5), M_RUBBER);
      strap.position.y = 0.07;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.78), M_DARK_ANOD);
      body.position.y = 0.18;
      body.castShadow = true;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.62), makeScreen('BLE 5.2', 'HR: 72 BPM', '#38bdf8'));
      screen.rotation.x = -Math.PI / 2;
      screen.position.set(0, 0.295, 0);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12), M_ALUMINUM);
      crown.rotation.z = Math.PI / 2;
      crown.position.set(0.37, 0.18, -0.1);
      root.add(strap, body, screen, crown);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'zigbee_coordinator': {
      // Zigbee IEEE 802.15.4 Coordinator with external 2.4GHz SMA antenna & amber badge
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.32, 0.86), M_CHARCOAL);
      base.position.y = 0.16;
      base.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.16), new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.38 }));
      stripe.position.set(0, 0.325, 0.18);
      addAntenna(root, -0.36, 0.32, -0.25, 0.86);
      const led = makeLed(0xf59e0b, 1.35);
      led.mesh.position.set(0.36, 0.33, 0.26);
      statusLeds.push(led.mat);
      root.add(base, stripe, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'zigbee_router': {
      // Compact Zigbee mesh router/repeater node
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.26, 0.84), M_MATTE_WHITE);
      body.position.y = 0.13;
      body.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 20), M_SLATE);
      cap.position.y = 0.27;
      addAntenna(root, 0, 0.28, -0.24, 0.62);
      const led = makeLed(0x22c55e, 1.25);
      led.mesh.position.set(0.24, 0.265, 0.24);
      statusLeds.push(led.mat);
      root.add(body, cap, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'lora_node': {
      // Red/dark LoRa Sub-GHz transceiver node with coiled whip antenna & RF shield
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.78), M_PCB_RED);
      pcb.position.y = 0.06;
      pcb.castShadow = true;
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.42), M_ALUMINUM);
      shield.position.set(-0.18, 0.15, 0);
      const oled = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), makeScreen('LoRa', 'SF9 · 868M', '#fbbf24'));
      oled.rotation.x = -Math.PI / 2;
      oled.position.set(0.28, 0.105, 0);
      addAntenna(root, -0.5, 0.1, -0.26, 0.92);
      const led = makeLed(0x38bdf8, 1.25);
      led.mesh.position.set(0.46, 0.11, 0.28);
      statusLeds.push(led.mat);
      root.add(pcb, shield, oled, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'lorawan_gateway': {
      // Outdoor-rated LoRaWAN 8-channel Gateway with tall fiberglass mast antenna & mount
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.05, 0.68), M_MATTE_WHITE);
      housing.position.y = 0.56;
      housing.castShadow = true;
      const gasket = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.72), M_CHARCOAL);
      gasket.position.y = 0.08;
      // Tall white fiberglass omni antenna
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 1.55, 16), M_MATTE_WHITE);
      pole.position.set(-0.32, 1.85, -0.1);
      pole.castShadow = true;
      const baseNut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12), M_GOLD);
      baseNut.position.set(-0.32, 1.12, -0.1);
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.36), makeScreen('LORAWAN', '8-CH RX/TX', '#38bdf8'));
      badge.position.set(0.04, 0.66, 0.345);
      const led = makeLed(0x22c55e, 1.4);
      led.mesh.position.set(0.42, 0.92, 0.345);
      statusLeds.push(led.mat);
      root.add(housing, gasket, pole, baseNut, badge, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'soil_moisture_sensor': {
      // Capacitive Soil Moisture probe with exposed copper trace forks & analog connector
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 1.42), M_CHARCOAL);
      body.position.y = 0.05;
      body.castShadow = true;
      const trace = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.88), M_GOLD);
      trace.position.set(0, 0.05, 0.18);
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.16), M_MATTE_WHITE);
      header.position.set(0, 0.13, -0.6);
      const led = makeLed(0x22c55e, 1.0);
      led.mesh.position.set(0.12, 0.09, -0.34);
      statusLeds.push(led.mat);
      root.add(body, trace, header, led.mesh);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'gas_mq2_sensor': {
      // MQ-2 gas/smoke sensor breakout with steel mesh dome
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.66), M_PCB_BLUE);
      pcb.position.y = 0.05;
      const meshMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.32 });
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 20), meshMat);
      dome.position.set(-0.08, 0.26, 0);
      dome.castShadow = true;
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.18), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
      pot.position.set(0.24, 0.16, -0.14);
      const led = makeLed(0xef4444, 1.15);
      led.mesh.position.set(0.26, 0.10, 0.18);
      statusLeds.push(led.mat);
      root.add(pcb, dome, pot, led.mesh);
      explodedParts.push({ obj: dome, rest: dome.position.clone(), offset: new THREE.Vector3(0, 0.42, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    default:
      return { handled: false, explodedParts };
  }
}
