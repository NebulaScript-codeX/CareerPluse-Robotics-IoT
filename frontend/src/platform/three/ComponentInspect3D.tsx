import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Crosshair, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { Inspect3DModelId } from '../types/platform';
import { addEdgeOutline } from './studioVisuals';
import { M13_TO_18_INSPECT_MODEL_IDS, setupStudioLightingM13to18 } from './realismM13to18';

export interface Inspect3DPartMeta {
  id: string;
  label: string;
  region: string;
}

interface ComponentInspect3DProps {
  modelId: Inspect3DModelId;
  selectedPartId: string | null;
  verifiedState?: 'ok' | 'error' | null;
  targetPartId?: string | null;
  onSelectPart: (part: Inspect3DPartMeta) => void;
}

function makeLabelTexture(title: string, sub: string, bg: string, fg: string, accent?: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  if (accent) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px "IBM Plex Mono", monospace';
  ctx.fillText(title, c.width / 2, 114);
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.fillStyle = accent ?? fg;
  ctx.fillText(sub, c.width / 2, 168);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadow(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  g.addColorStop(0, 'rgba(20,20,20,0.28)');
  g.addColorStop(0.55, 'rgba(20,20,20,0.1)');
  g.addColorStop(1, 'rgba(20,20,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface BuiltModel {
  group: THREE.Group;
  pickables: THREE.Object3D[];
  partMeshes: Map<string, THREE.Mesh[]>;
  defaultCam: [number, number, number];
  defaultTarget: [number, number, number];
  rotor?: THREE.Object3D;
}

function registerPart(
  partMeshes: Map<string, THREE.Mesh[]>,
  pickables: THREE.Object3D[],
  mesh: THREE.Mesh,
  meta: Inspect3DPartMeta
) {
  mesh.userData.partId = meta.id;
  mesh.userData.partLabel = meta.label;
  mesh.userData.partRegion = meta.region;
  if (mesh.material instanceof THREE.MeshStandardMaterial) {
    const cloned = mesh.material.clone();
    mesh.material = cloned;
    mesh.userData.origEmissive = cloned.emissive.getHex();
    mesh.userData.origEmissiveIntensity = cloned.emissiveIntensity;
  }
  if (mesh.geometry.type === 'BoxGeometry') {
    addEdgeOutline(mesh, 0x0f172a, 0.22);
  }
  const existing = partMeshes.get(meta.id) ?? [];
  existing.push(mesh);
  partMeshes.set(meta.id, existing);
  pickables.push(mesh);
}

function boxMesh(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildInspectModel(modelId: Inspect3DModelId, maxAniso: number): BuiltModel {
  const group = new THREE.Group();
  const pickables: THREE.Object3D[] = [];
  const partMeshes = new Map<string, THREE.Mesh[]>();

  const matGold = new THREE.MeshStandardMaterial({ color: 0xd4a63a, metalness: 0.9, roughness: 0.22 });
  const matCopper = new THREE.MeshStandardMaterial({ color: 0xc87533, metalness: 0.85, roughness: 0.26 });
  const matSilver = new THREE.MeshStandardMaterial({ color: 0xcfd5dc, metalness: 0.88, roughness: 0.24 });
  const matDarkIc = new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.15, roughness: 0.62 });
  const matPlasticDark = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.05, roughness: 0.58 });
  const matWhitePlastic = new THREE.MeshStandardMaterial({ color: 0xe9e9e5, metalness: 0.04, roughness: 0.45 });
  const matRed = new THREE.MeshStandardMaterial({ color: 0xc82828, metalness: 0.08, roughness: 0.36 });
  const matBlueTerm = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.08, roughness: 0.48 });
  const matGreenTerm = new THREE.MeshStandardMaterial({ color: 0x15803d, metalness: 0.08, roughness: 0.5 });
  const matAmberTerm = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.08, roughness: 0.5 });

  const reg = (mesh: THREE.Mesh, id: string, label: string, region: string) =>
    registerPart(partMeshes, pickables, mesh, { id, label, region });

  if (modelId === 'esp32_devkit') {
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.68, metalness: 0.08 });
    group.add(boxMesh(3.4, 0.12, 1.85, pcbMat, 0, 0.06, 0));

    // Dual gold pin headers
    const railL = new THREE.Group();
    const railR = new THREE.Group();
    const pinBlockZ = [-0.76, 0.76];
    for (const [idx, z] of pinBlockZ.entries()) {
      const strip = boxMesh(2.65, 0.12, 0.16, matPlasticDark, -0.1, 0.16, z);
      reg(strip, 'pin_headers', idx === 0 ? 'GPIO Pin Headers (Left)' : 'GPIO Pin Headers (Right)', 'Long PCB edges');
      group.add(strip);
      for (let i = 0; i < 15; i++) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), matGold);
        pin.position.set(-1.35 + i * 0.178, 0.26, z);
        reg(pin, 'pin_headers', 'GPIO Pin Headers', 'Long PCB edges');
        group.add(pin);
      }
    }
    group.add(railL, railR);

    // Metallic RF Shield Can (ESP-WROOM-32)
    const shieldTex = makeLabelTexture('ESP-WROOM-32', 'Wi-Fi / BLE', '#c7ced6', '#1e293b', '#475569');
    shieldTex.anisotropy = maxAniso;
    const shield = boxMesh(1.08, 0.22, 1.12, new THREE.MeshStandardMaterial({ map: shieldTex, metalness: 0.85, roughness: 0.28 }), 0.56, 0.22, 0);
    reg(shield, 'rf_shield', 'ESP-WROOM-32 RF Shield', 'Center-front module');
    group.add(shield);

    // Meandered PCB 2.4 GHz Trace Antenna (TARGET!)
    const antBase = boxMesh(0.62, 0.04, 1.1, new THREE.MeshStandardMaterial({ color: 0x0f1316, roughness: 0.8, metalness: 0.05 }), 1.38, 0.125, 0);
    reg(antBase, 'pcb_antenna', '2.4 GHz PCB Trace Antenna', 'Keep-out RF tip');
    group.add(antBase);
    for (let i = 0; i < 5; i++) {
      const bar = boxMesh(0.055, 0.032, i % 2 === 0 ? 0.86 : 0.72, matGold, 1.16 + i * 0.105, 0.155, i % 2 === 0 ? 0 : 0.06);
      reg(bar, 'pcb_antenna', '2.4 GHz PCB Trace Antenna', 'Keep-out RF tip');
      group.add(bar);
    }
    // Cross meander links
    for (let i = 0; i < 4; i++) {
      const zEnd = i % 2 === 0 ? -0.39 : 0.39;
      const link = boxMesh(0.11, 0.032, 0.055, matGold, 1.21 + i * 0.105, 0.155, zEnd);
      reg(link, 'pcb_antenna', '2.4 GHz PCB Trace Antenna', 'Keep-out RF tip');
      group.add(link);
    }

    // CP2102 USB-to-UART bridge IC
    const uartTex = makeLabelTexture('CP2102', 'USB-UART', '#1d2228', '#d6dde5');
    uartTex.anisotropy = maxAniso;
    const uart = boxMesh(0.46, 0.09, 0.46, new THREE.MeshStandardMaterial({ map: uartTex, roughness: 0.55, metalness: 0.12 }), -0.78, 0.16, 0.06);
    reg(uart, 'usb_uart', 'CP2102 USB-UART Bridge', 'Near USB port');
    group.add(uart);

    // AMS1117 3.3V Voltage Regulator
    const vreg = boxMesh(0.42, 0.11, 0.28, matDarkIc, -0.58, 0.17, -0.42);
    const vregTab = boxMesh(0.16, 0.05, 0.22, matSilver, -0.76, 0.16, -0.42);
    reg(vreg, 'voltage_regulator', 'AMS1117-3.3 Regulator', 'Power input rail');
    reg(vregTab, 'voltage_regulator', 'AMS1117-3.3 Regulator', 'Power input rail');
    group.add(vreg, vregTab);

    // Micro-USB Port
    const usb = boxMesh(0.48, 0.24, 0.56, matSilver, -1.56, 0.24, 0);
    reg(usb, 'usb_port', 'Micro-USB Connector', 'Board rear edge');
    group.add(usb);

    // EN & BOOT Tactile Buttons
    for (const [z, id, lbl] of [
      [-0.44, 'en_button', 'EN (Reset) Button'],
      [0.44, 'boot_button', 'BOOT Button'],
    ] as const) {
      const btnBase = boxMesh(0.24, 0.09, 0.18, matSilver, -1.26, 0.16, z);
      const cap = boxMesh(0.13, 0.06, 0.11, matPlasticDark, -1.26, 0.23, z);
      reg(btnBase, id, lbl, 'Next to Micro-USB');
      reg(cap, id, lbl, 'Next to Micro-USB');
      group.add(btnBase, cap);
    }

    return { group, pickables, partMeshes, defaultCam: [2.8, 3.0, 3.8], defaultTarget: [0.1, 0.15, 0] };
  }

  if (modelId === 'rfid_reader_rc522') {
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x164a9a, roughness: 0.5, metalness: 0.1 });
    group.add(boxMesh(3.2, 0.12, 2.2, pcbMat, 0, 0.06, 0));

    // Concentric PCB Copper Antenna Coil (TARGET!)
    for (let i = 0; i < 4; i++) {
      const r = 0.72 - i * 0.11;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.022, 10, 48), matCopper);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.52, 0.135, 0);
      reg(ring, 'rfid_antenna', '13.56 MHz PCB Loop Antenna', 'Left coil region');
      group.add(ring);
    }
    const antPad = boxMesh(1.52, 0.02, 1.52, new THREE.MeshStandardMaterial({ color: 0x1b56ad, roughness: 0.55 }), -0.52, 0.124, 0);
    reg(antPad, 'rfid_antenna', '13.56 MHz PCB Loop Antenna', 'Left coil region');
    group.add(antPad);

    // MFRC522 QFN Controller IC
    const icTex = makeLabelTexture('MFRC522', '13.56 MHz', '#1b1f25', '#e2e8f0');
    icTex.anisotropy = maxAniso;
    const ic = boxMesh(0.56, 0.09, 0.56, new THREE.MeshStandardMaterial({ map: icTex, roughness: 0.52, metalness: 0.1 }), 0.74, 0.16, 0);
    reg(ic, 'mfrc522_ic', 'MFRC522 Transceiver IC', 'Right-center IC');
    group.add(ic);

    // 27.12 MHz Crystal Oscillator
    const xtal = boxMesh(0.22, 0.14, 0.44, matSilver, 0.72, 0.18, -0.62);
    reg(xtal, 'crystal_osc', '27.12 MHz Crystal Oscillator', 'Upper-right metal can');
    group.add(xtal);

    // 8-pin Gold SPI Header
    const hdr = boxMesh(0.2, 0.16, 1.66, matPlasticDark, 1.38, 0.18, 0);
    reg(hdr, 'spi_header', '8-Pin SPI Header (SDA/SCK/MOSI/MISO)', 'Right board edge');
    group.add(hdr);
    for (let i = 0; i < 8; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8), matGold);
      p.position.set(1.38, 0.29, -0.7 + i * 0.2);
      reg(p, 'spi_header', '8-Pin SPI Header', 'Right board edge');
      group.add(p);
    }

    // Power indicator LED
    const pwrLed = boxMesh(0.14, 0.06, 0.08, matRed, 0.78, 0.15, 0.62);
    reg(pwrLed, 'power_led', 'Power Indicator LED', 'Lower-right edge');
    group.add(pwrLed);

    return { group, pickables, partMeshes, defaultCam: [2.2, 3.2, 3.6], defaultTarget: [0, 0.12, 0] };
  }

  if (modelId === 'plc_controller') {
    // DIN-Rail base chassis
    group.add(boxMesh(4.4, 0.22, 2.2, matPlasticDark, 0, 0.11, 0));
    group.add(boxMesh(4.2, 1.45, 1.75, matWhitePlastic, 0, 0.94, 0));

    // Left: 24V Digital Input Terminal Module I0.0–I0.7 (TARGET!)
    const diBlock = boxMesh(1.18, 0.42, 0.56, matBlueTerm, -1.35, 1.76, 0.52);
    reg(diBlock, 'plc_digital_inputs', '24V Digital Input Module (I0.0–I0.7)', 'Upper-left blue terminal bank');
    group.add(diBlock);
    for (let i = 0; i < 6; i++) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), matGold);
      screw.position.set(-1.82 + i * 0.185, 1.99, 0.52);
      reg(screw, 'plc_digital_inputs', '24V Digital Input Module (I0.0–I0.7)', 'Upper-left blue terminal bank');
      group.add(screw);
    }

    // Center: CPU Module & OLED status screen
    const screenTex = makeLabelTexture('PLC CPU S7', 'RUN · SCAN 4ms', '#0f172a', '#e2e8f0', '#38bdf8');
    screenTex.anisotropy = maxAniso;
    const cpu = boxMesh(1.22, 0.65, 0.14, new THREE.MeshStandardMaterial({ map: screenTex, roughness: 0.35 }), -0.1, 1.04, 0.88);
    reg(cpu, 'plc_cpu', 'PLC CPU Processor & Status Display', 'Center front panel');
    group.add(cpu);

    // Bottom: Relay Output Module Q0.0–Q0.5
    const doBlock = boxMesh(1.55, 0.38, 0.54, matGreenTerm, -0.55, 0.32, 0.72);
    reg(doBlock, 'plc_relay_outputs', 'Relay Output Module (Q0.0–Q0.5)', 'Lower green terminal strip');
    group.add(doBlock);
    for (let i = 0; i < 6; i++) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12), matGold);
      screw.position.set(-1.18 + i * 0.25, 0.52, 0.72);
      reg(screw, 'plc_relay_outputs', 'Relay Output Module (Q0.0–Q0.5)', 'Lower green terminal strip');
      group.add(screw);
    }

    // Analog I/O Strip
    const aiBlock = boxMesh(0.95, 0.34, 0.44, matAmberTerm, 0.65, 1.72, 0.52);
    reg(aiBlock, 'plc_analog_io', 'Analog Input Strip (AI0–AI1 4–20mA)', 'Upper-right amber bank');
    group.add(aiBlock);

    // Industrial Ethernet Port (RJ45)
    const eth = boxMesh(0.42, 0.34, 0.36, matSilver, 0.88, 0.88, 0.84);
    reg(eth, 'ethernet_port', 'PROFINET / Modbus TCP RJ45 Port', 'Right front face');
    group.add(eth);

    // Red Mushroom Emergency Stop Switch
    const estopCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
    estopCollar.position.set(1.55, 1.72, 0.22);
    const estopStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 16), matPlasticDark);
    estopStem.position.set(1.55, 1.88, 0.22);
    const estopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.16, 24), matRed);
    estopCap.position.set(1.55, 2.02, 0.22);
    reg(estopCollar, 'emergency_stop', 'NC Emergency Stop Pushbutton', 'Top-right yellow collar');
    reg(estopStem, 'emergency_stop', 'NC Emergency Stop Pushbutton', 'Top-right yellow collar');
    reg(estopCap, 'emergency_stop', 'NC Emergency Stop Pushbutton', 'Top-right yellow collar');
    group.add(estopCollar, estopStem, estopCap);

    return { group, pickables, partMeshes, defaultCam: [2.8, 3.2, 4.9], defaultTarget: [0, 0.95, 0.15] };
  }

  if (modelId === 'secure_gateway') {
    // Cutaway industrial security gateway PCB inside brushed enclosure
    group.add(boxMesh(3.8, 0.22, 2.35, matPlasticDark, 0, 0.11, 0));
    group.add(boxMesh(3.45, 0.1, 2.02, new THREE.MeshStandardMaterial({ color: 0x0f3b2e, roughness: 0.62, metalness: 0.08 }), 0, 0.24, 0));

    // ARM Application SoC + Finned Aluminum Heatsink
    const soc = boxMesh(0.88, 0.26, 0.88, matSilver, -0.42, 0.42, -0.1);
    reg(soc, 'arm_soc', 'Main ARM Application SoC & Heatsink', 'Center-left large IC');
    group.add(soc);
    for (let i = 0; i < 6; i++) {
      const fin = boxMesh(0.06, 0.16, 0.86, matSilver, -0.78 + i * 0.144, 0.6, -0.1);
      reg(fin, 'arm_soc', 'Main ARM Application SoC & Heatsink', 'Center-left large IC');
      group.add(fin);
    }

    // Hardware Secure Element IC (ATECC608 — TARGET!)
    const seTex = makeLabelTexture('ATECC608', 'KEY VAULT', '#141414', '#facc15', '#d4a63a');
    seTex.anisotropy = maxAniso;
    const se = boxMesh(0.56, 0.16, 0.56, new THREE.MeshStandardMaterial({ map: seTex, roughness: 0.36, metalness: 0.25 }), 0.72, 0.36, 0.22);
    const seTrim = boxMesh(0.62, 0.04, 0.62, matGold, 0.72, 0.295, 0.22);
    reg(se, 'secure_element', 'ATECC608 Hardware Secure Element', 'Right gold-trimmed chip');
    reg(seTrim, 'secure_element', 'ATECC608 Hardware Secure Element', 'Right gold-trimmed chip');
    group.add(se, seTrim);

    // Dual External Wi-Fi/LTE Antennas
    for (const x of [-1.2, 1.2]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.35, 16), matPlasticDark);
      ant.position.set(x, 0.9, -1.05);
      const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.16, 12), matGold);
      sma.position.set(x, 0.26, -1.05);
      reg(ant, 'rf_antennas', 'Dual Wi-Fi / LTE SMA Antennas', 'Rear vertical stalks');
      reg(sma, 'rf_antennas', 'Dual Wi-Fi / LTE SMA Antennas', 'Rear vertical stalks');
      group.add(ant, sma);
    }

    // Exposed JTAG Debug Header (physical attack surface!)
    const jtagBase = boxMesh(0.72, 0.12, 0.24, matRed, 0.72, 0.34, -0.58);
    reg(jtagBase, 'jtag_header', 'JTAG Hardware Debug Header', 'Upper-right red header');
    group.add(jtagBase);
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), matGold);
      p.position.set(0.42 + i * 0.12, 0.44, -0.58);
      reg(p, 'jtag_header', 'JTAG Hardware Debug Header', 'Upper-right red header');
      group.add(p);
    }

    // Ethernet RJ45 Jack
    const eth = boxMesh(0.54, 0.38, 0.56, matSilver, -1.46, 0.44, 0.38);
    reg(eth, 'eth_jack', 'Isolated RJ45 Ethernet Port', 'Left front edge');
    group.add(eth);

    // microSD Slot
    const sd = boxMesh(0.46, 0.12, 0.44, matSilver, -0.32, 0.34, 0.72);
    reg(sd, 'sd_slot', 'microSD Storage Slot', 'Front edge');
    group.add(sd);

    return { group, pickables, partMeshes, defaultCam: [2.8, 3.2, 4.1], defaultTarget: [0, 0.35, 0] };
  }

  if (modelId === 'autonomous_robot') {
    // Anodized differential drive chassis
    const body = boxMesh(2.4, 0.36, 1.9, new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.42 }), 0, 0.48, 0);
    reg(body, 'chassis', 'AMR Anodized Chassis', 'Main robot body');
    group.add(body);
    group.add(boxMesh(2.15, 0.1, 1.68, matWhitePlastic, 0, 0.71, 0));

    // Twin Geared Drive Wheels + Rubber Tires
    for (const z of [-1.06, 1.06]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 24), matPlasticDark);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(0.28, 0.46, z);
      tire.castShadow = true;
      reg(tire, 'drive_wheels', 'Differential Drive Wheels', 'Left/Right axles');
      group.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.24, 18), matGold);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0.28, 0.46, z);
      reg(hub, 'drive_wheels', 'Differential Drive Wheels', 'Left/Right axles');
      group.add(hub);

      // Slotted Optical Wheel Encoder Discs (inner side of axle!)
      const encZ = z > 0 ? 0.88 : -0.88;
      const enc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 24), matSilver);
      enc.rotation.x = Math.PI / 2;
      enc.position.set(0.28, 0.46, encZ);
      reg(enc, 'wheel_encoder', 'Optical Wheel Encoder Disc', 'Inner wheel axle');
      group.add(enc);
      const opto = boxMesh(0.14, 0.22, 0.16, matBlueTerm, 0.48, 0.52, encZ);
      reg(opto, 'wheel_encoder', 'Optical Wheel Encoder Disc', 'Inner wheel axle');
      group.add(opto);
    }

    // Rear caster
    const caster = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), matSilver);
    caster.position.set(-0.92, 0.2, 0);
    group.add(caster);

    // Front Ultrasonic Sensor (HC-SR04) TX / RX transducers
    const usPcb = boxMesh(0.12, 0.36, 0.92, matBlueTerm, 1.24, 0.5, 0);
    reg(usPcb, 'ultrasonic_sensor', 'Ultrasonic Distance Sensor (HC-SR04)', 'Front bumper');
    group.add(usPcb);
    for (const z of [-0.26, 0.26]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 20), matSilver);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(1.36, 0.5, z);
      reg(tube, 'ultrasonic_sensor', 'Ultrasonic Distance Sensor (HC-SR04)', 'Front bumper');
      group.add(tube);
    }

    // Battery Pack on rear deck
    const bat = boxMesh(0.72, 0.28, 1.12, matAmberTerm, -0.58, 0.9, 0);
    reg(bat, 'battery_pack', 'LiFePO4 Traction Battery Pack', 'Rear top deck');
    group.add(bat);

    // 360° 2D LiDAR Scanning Turret (TARGET!)
    const lidarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 28), matPlasticDark);
    lidarBase.position.set(0.32, 0.86, 0);
    reg(lidarBase, 'lidar_scanner', '2D 360° LiDAR Scanning Unit', 'Elevated top turret');
    group.add(lidarBase);
    const lidarRotor = new THREE.Group();
    lidarRotor.position.set(0.32, 1.08, 0);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.26, 28), new THREE.MeshStandardMaterial({ color: 0x0b1628, metalness: 0.4, roughness: 0.15 }));
    reg(dome, 'lidar_scanner', '2D 360° LiDAR Scanning Unit', 'Elevated top turret');
    lidarRotor.add(dome);
    const windowEye = boxMesh(0.24, 0.12, 0.14, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55, roughness: 0.2 }), 0.29, 0, 0);
    reg(windowEye, 'lidar_scanner', '2D 360° LiDAR Scanning Unit', 'Elevated top turret');
    lidarRotor.add(windowEye);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 28), matSilver);
    cap.position.y = 0.15;
    reg(cap, 'lidar_scanner', '2D 360° LiDAR Scanning Unit', 'Elevated top turret');
    lidarRotor.add(cap);
    group.add(lidarRotor);

    return { group, pickables, partMeshes, defaultCam: [3.2, 2.7, 3.8], defaultTarget: [0.1, 0.65, 0], rotor: lidarRotor };
  }

  if (modelId === 'ros2_compute_rig') {
    const pcb = boxMesh(3.0, 0.14, 2.2, new THREE.MeshStandardMaterial({ color: 0x0f5f46, roughness: 0.48, metalness: 0.14 }), 0, 0.07, 0);
    group.add(pcb);
    [[-1.32, -0.92], [1.32, -0.92], [-1.32, 0.92], [1.32, 0.92]].forEach(([sx, sz]) => {
      const standoff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 12), matSilver);
      standoff.position.set(sx, 0.12, sz);
      group.add(standoff);
    });
    const heatsink = boxMesh(1.42, 0.24, 1.12, matPlasticDark, -0.35, 0.26, -0.08);
    reg(heatsink, 'dds_heatsink', 'DDS Compute Heatsink & ARM SoC', 'Center-left deck');
    group.add(heatsink);
    for (let f = -5; f <= 5; f++) {
      const fin = boxMesh(0.05, 0.24, 1.06, matSilver, -0.35 + f * 0.12, 0.48, -0.08);
      reg(fin, 'dds_heatsink', 'DDS Compute Heatsink & ARM SoC', 'Center-left deck');
      group.add(fin);
    }
    const eth = boxMesh(0.62, 0.36, 0.56, matBlueTerm, 0.92, 0.3, -0.52);
    const ethPort = boxMesh(0.4, 0.22, 0.12, matSilver, 0.92, 0.28, -0.78);
    const ethLed = boxMesh(0.08, 0.05, 0.04, new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.85 }), 0.78, 0.42, -0.78);
    reg(eth, 'dds_ethernet', 'Gigabit DDS Multicast Port', 'Rear-right corner');
    reg(ethPort, 'dds_ethernet', 'Gigabit DDS Multicast Port', 'Rear-right corner');
    group.add(eth, ethPort, ethLed);
    const lidarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.22, 24), matPlasticDark);
    lidarBase.position.set(0.85, 0.25, 0.48);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 12, 24), matSilver);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0.85, 0.35, 0.48);
    reg(lidarBase, 'lidar_3d_turret', '16-Beam 3D LiDAR Turret', 'Front-right corner');
    reg(collar, 'lidar_3d_turret', '16-Beam 3D LiDAR Turret', 'Front-right corner');
    group.add(lidarBase, collar);
    const rotor = new THREE.Group();
    rotor.position.set(0.85, 0.48, 0.48);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 26), new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.12, metalness: 0.6 }));
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.05, 24), matSilver);
    capTop.position.y = 0.15;
    const eye = boxMesh(0.28, 0.12, 0.14, new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.65 }), 0.28, 0, 0);
    reg(dome, 'lidar_3d_turret', '16-Beam 3D LiDAR Turret', 'Front-right corner');
    reg(capTop, 'lidar_3d_turret', '16-Beam 3D LiDAR Turret', 'Front-right corner');
    reg(eye, 'lidar_3d_turret', '16-Beam 3D LiDAR Turret', 'Front-right corner');
    rotor.add(dome, capTop, eye);
    group.add(rotor);
    const imu = boxMesh(0.5, 0.18, 0.44, matAmberTerm, -1.02, 0.22, 0.64);
    const imuChip = boxMesh(0.24, 0.05, 0.22, matDarkIc, -1.02, 0.32, 0.64);
    reg(imu, 'imu_module', '9-DOF Tactical IMU Sensor', 'Front-left corner');
    reg(imuChip, 'imu_module', '9-DOF Tactical IMU Sensor', 'Front-left corner');
    group.add(imu, imuChip);
    const pwr = boxMesh(0.46, 0.28, 0.38, matDarkIc, -1.05, 0.24, -0.62);
    const pwrJack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 16), matSilver);
    pwrJack.rotation.z = Math.PI / 2;
    pwrJack.position.set(-1.32, 0.24, -0.62);
    reg(pwr, 'power_rail', '12V Regulated Power Input', 'Rear-left edge');
    reg(pwrJack, 'power_rail', '12V Regulated Power Input', 'Rear-left edge');
    group.add(pwr, pwrJack);
    return { group, pickables, partMeshes, defaultCam: [3.3, 2.75, 3.7], defaultTarget: [0, 0.38, 0], rotor };
  }

  if (modelId === 'edge_ai_camera_unit') {
    const bar = boxMesh(2.96, 0.56, 0.76, matSilver, 0, 0.64, 0);
    const trim = boxMesh(3.0, 0.08, 0.78, matPlasticDark, 0, 0.36, 0);
    reg(bar, 'housing_bar', 'Machined Aluminum Optical Bar', 'Main enclosure');
    group.add(bar, trim);
    const stand = boxMesh(0.62, 0.36, 0.62, matPlasticDark, 0, 0.18, 0);
    const foot = boxMesh(1.1, 0.08, 0.9, matDarkIc, 0, 0.04, 0);
    group.add(stand, foot);
    for (const lx of [-0.92, 0.92]) {
      const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.24, 24), matPlasticDark);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(lx, 0.64, 0.43);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.025, 12, 24), matSilver);
      ring.position.set(lx, 0.64, 0.54);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 24), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.08, metalness: 0.88 }));
      glass.rotation.x = Math.PI / 2;
      glass.position.set(lx, 0.64, 0.46);
      reg(bezel, 'stereo_lens', 'Stereo RGB Optical Lens Pair', 'Left/Right front optics');
      reg(ring, 'stereo_lens', 'Stereo RGB Optical Lens Pair', 'Left/Right front optics');
      reg(glass, 'stereo_lens', 'Stereo RGB Optical Lens Pair', 'Left/Right front optics');
      group.add(bezel, ring, glass);
    }
    const irProj = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 20), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xef4444, emissiveIntensity: 0.72, roughness: 0.22 }));
    irProj.rotation.x = Math.PI / 2;
    irProj.position.set(0, 0.64, 0.43);
    reg(irProj, 'ir_projector', 'Infrared Structured-Light Projector', 'Center front emitter');
    group.add(irProj);
    const npuBase = boxMesh(1.22, 0.16, 0.6, matDarkIc, 0, 0.98, -0.04);
    reg(npuBase, 'edge_npu', 'Onboard Edge AI NPU Module', 'Top heatsink deck');
    group.add(npuBase);
    for (let i = -4; i <= 4; i++) {
      const fin = boxMesh(0.05, 0.14, 0.52, matAmberTerm, i * 0.12, 1.12, -0.04);
      reg(fin, 'edge_npu', 'Onboard Edge AI NPU Module', 'Top heatsink deck');
      group.add(fin);
    }
    const usb = boxMesh(0.46, 0.24, 0.28, matAmberTerm, 1.1, 0.54, -0.35);
    const usbSlot = boxMesh(0.3, 0.12, 0.08, matBlueTerm, 1.1, 0.54, -0.49);
    reg(usb, 'usb3_port', 'USB-3.2 Vision Uplink Port', 'Rear-right chassis');
    reg(usbSlot, 'usb3_port', 'USB-3.2 Vision Uplink Port', 'Rear-right chassis');
    group.add(usb, usbSlot);
    return { group, pickables, partMeshes, defaultCam: [2.9, 1.95, 3.9], defaultTarget: [0, 0.58, 0] };
  }

  if (modelId === 'industrial_arm_cell') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.06, 0.28, 30), matPlasticDark);
    base.position.set(-0.2, 0.14, 0);
    reg(base, 'arm_base', 'Floor-Anchored Base Pedestal', 'Bottom foundation');
    group.add(base);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), matSilver);
      bolt.position.set(-0.2 + Math.cos(a) * 0.84, 0.3, Math.sin(a) * 0.84);
      reg(bolt, 'arm_base', 'Floor-Anchored Base Pedestal', 'Bottom foundation');
      group.add(bolt);
    }
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.66, 0.62, 24), matAmberTerm);
    waist.position.set(-0.2, 0.58, 0);
    const waistRing = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.035, 12, 26), matDarkIc);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.set(-0.2, 0.88, 0);
    group.add(waist, waistRing);
    const lower = boxMesh(0.32, 1.38, 0.36, matAmberTerm, -0.1, 1.44, 0);
    lower.rotation.z = -0.22;
    group.add(lower);
    const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.56, 22), matDarkIc);
    elbow.rotation.x = Math.PI / 2;
    elbow.position.set(0.05, 2.04, 0);
    const elbowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.62, 18), matSilver);
    elbowCap.rotation.x = Math.PI / 2;
    elbowCap.position.set(0.05, 2.04, 0);
    reg(elbow, 'servo_joint', 'Servo Reducer Elbow Joint', 'Mid-arm articulation');
    reg(elbowCap, 'servo_joint', 'Servo Reducer Elbow Joint', 'Mid-arm articulation');
    group.add(elbow, elbowCap);
    const fore = boxMesh(1.18, 0.24, 0.24, matAmberTerm, 0.64, 2.02, 0);
    group.add(fore);
    const eoat = boxMesh(0.34, 0.44, 0.68, matSilver, 1.26, 1.94, 0);
    [-0.19, 0.19].forEach((cz) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.18, 16), matBlueTerm);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(1.48, 1.94, cz);
      reg(cup, 'vacuum_eoat', 'Pneumatic Vacuum Gripper EOAT', 'Wrist end-effector');
      group.add(cup);
    });
    reg(eoat, 'vacuum_eoat', 'Pneumatic Vacuum Gripper EOAT', 'Wrist end-effector');
    group.add(eoat);
    const estopBox = boxMesh(0.46, 0.42, 0.42, matAmberTerm, -1.65, 0.68, 0.72);
    const estopCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 20), matDarkIc);
    estopCollar.position.set(-1.65, 0.9, 0.72);
    const estopBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.14, 20), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28 }));
    estopBtn.position.set(-1.65, 0.98, 0.72);
    reg(estopBtn, 'estop_button', 'Dual-Channel NC E-Stop Button', 'Operator pedestal');
    reg(estopBox, 'estop_button', 'Dual-Channel NC E-Stop Button', 'Operator pedestal');
    group.add(estopBox, estopCollar, estopBtn);
    const post = boxMesh(0.14, 0.48, 0.14, matPlasticDark, -1.65, 0.24, 0.72);
    group.add(post);
    return { group, pickables, partMeshes, defaultCam: [3.9, 2.85, 4.5], defaultTarget: [-0.1, 1.15, 0] };
  }

  if (modelId === 'digital_twin_turbine') {
    const skid = boxMesh(3.25, 0.24, 1.85, matPlasticDark, 0, 0.12, 0);
    group.add(skid);
    const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 1.52, 28), matSilver);
    stator.rotation.z = Math.PI / 2;
    stator.position.set(-0.22, 0.96, 0);
    reg(stator, 'stator_housing', 'Finned Turbine Stator Housing', 'Center body');
    group.add(stator);
    for (let f = -3; f <= 3; f++) {
      const fin = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.032, 12, 28), matDarkIc);
      fin.rotation.y = Math.PI / 2;
      fin.position.set(-0.22 + f * 0.2, 0.96, 0);
      reg(fin, 'stator_housing', 'Finned Turbine Stator Housing', 'Center body');
      group.add(fin);
    }
    const vib = boxMesh(0.42, 0.34, 0.42, matBlueTerm, -0.22, 1.84, 0);
    const vibLed = boxMesh(0.12, 0.06, 0.12, new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.8 }), -0.22, 2.04, 0);
    reg(vib, 'vibration_pod', 'Piezo Bearing Vibration Sensor', 'Top bearing crown');
    reg(vibLed, 'vibration_pod', 'Piezo Bearing Vibration Sensor', 'Top bearing crown');
    group.add(vib, vibLed);
    const rotor = new THREE.Group();
    rotor.position.set(0.84, 0.96, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.38, 18), matPlasticDark);
    hub.rotation.z = Math.PI / 2;
    rotor.add(hub);
    for (let i = 0; i < 8; i++) {
      const b = boxMesh(0.07, 1.16, 0.2, matAmberTerm, 0.1, 0, 0);
      b.rotation.x = (i / 8) * Math.PI * 2;
      reg(b, 'turbine_rotor', 'Rotating Impeller / Rotor Blades', 'Right shaft end');
      rotor.add(b);
    }
    group.add(rotor);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 14, 24), matAmberTerm);
    clamp.position.set(-1.2, 0.7, 0.56);
    reg(clamp, 'ct_clamp', '3-Phase Current Transformer Clamp', 'Left supply harness');
    group.add(clamp);
    const gw = boxMesh(0.74, 0.54, 0.54, matDarkIc, -1.08, 0.52, -0.52);
    const gwAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 10), matSilver);
    gwAnt.position.set(-1.24, 0.98, -0.62);
    reg(gw, 'sync_gateway', 'OPC-UA Twin Sync Gateway', 'Rear-left skid');
    reg(gwAnt, 'sync_gateway', 'OPC-UA Twin Sync Gateway', 'Rear-left skid');
    group.add(gw, gwAnt);
    return { group, pickables, partMeshes, defaultCam: [3.7, 2.55, 4.1], defaultTarget: [0, 0.85, 0], rotor };
  }

  if (modelId === 'quadcopter_uav_rig') {
    const a1 = boxMesh(2.96, 0.12, 0.2, matPlasticDark, 0, 0.68, 0);
    a1.rotation.y = Math.PI / 4;
    const a2 = boxMesh(2.96, 0.12, 0.2, matPlasticDark, 0, 0.68, 0);
    a2.rotation.y = -Math.PI / 4;
    group.add(a1, a2);
    // Landing skids
    [-0.5, 0.5].forEach((sx) => {
      group.add(boxMesh(0.07, 0.42, 0.07, matPlasticDark, sx, 0.42, 0.28));
      group.add(boxMesh(0.07, 0.42, 0.07, matPlasticDark, sx, 0.42, -0.28));
      group.add(boxMesh(0.09, 0.07, 1.18, matDarkIc, sx, 0.2, 0));
    });
    const fc = boxMesh(0.92, 0.34, 0.92, matBlueTerm, 0, 0.82, 0);
    const fcCap = boxMesh(0.7, 0.08, 0.7, matSilver, 0, 1.02, 0);
    reg(fc, 'flight_controller', 'Autopilot Flight Controller Deck', 'Center fuselage');
    reg(fcCap, 'flight_controller', 'Autopilot Flight Controller Deck', 'Center fuselage');
    group.add(fc, fcCap);
    const gpsPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.54, 12), matSilver);
    gpsPole.position.set(0, 1.28, -0.18);
    const gpsPuck = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 24), matSilver);
    gpsPuck.position.set(0, 1.56, -0.18);
    reg(gpsPuck, 'rtk_gps_mast', 'RTK GPS / Magnetometer Mast', 'Elevated top mast');
    reg(gpsPole, 'rtk_gps_mast', 'RTK GPS / Magnetometer Mast', 'Elevated top mast');
    group.add(gpsPole, gpsPuck);
    const propGroup = new THREE.Group();
    [[-1.04, -1.04], [1.04, -1.04], [-1.04, 1.04], [1.04, 1.04]].forEach(([ox, oz], idx) => {
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 18), matSilver);
      motor.position.set(ox, 0.8, oz);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.09, 12), matAmberTerm);
      bell.position.set(ox, 0.94, oz);
      reg(motor, 'brushless_motor', 'Brushless Propulsion Motor', 'Arm tip pod');
      reg(bell, 'brushless_motor', 'Brushless Propulsion Motor', 'Arm tip pod');
      group.add(motor, bell);
      const blade = boxMesh(1.06, 0.04, 0.11, idx < 2 ? matAmberTerm : matSilver, ox, 0.96, oz);
      blade.rotation.y = idx * 0.65;
      propGroup.add(blade);
    });
    group.add(propGroup);
    const bat = boxMesh(0.78, 0.26, 0.46, matAmberTerm, 0, 0.48, 0);
    const batStrap = boxMesh(0.16, 0.28, 0.48, matPlasticDark, 0, 0.48, 0);
    reg(bat, 'lipo_battery', '4S Smart LiPo Battery Bay', 'Underside belly');
    reg(batStrap, 'lipo_battery', '4S Smart LiPo Battery Bay', 'Underside belly');
    group.add(bat, batStrap);
    return { group, pickables, partMeshes, defaultCam: [3.7, 2.75, 3.9], defaultTarget: [0, 0.8, 0], rotor: propGroup };
  }

  // Fallback / Arduino UNO R3
  const unoPcb = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.52, metalness: 0.08 });
  group.add(boxMesh(3.2, 0.12, 2.25, unoPcb, 0, 0.06, 0));
  const usbB = boxMesh(0.64, 0.48, 0.58, matSilver, -1.42, 0.34, -0.45);
  reg(usbB, 'usb_port', 'USB-B Programming Port', 'Upper-left edge');
  group.add(usbB);
  const jack = boxMesh(0.62, 0.42, 0.44, matPlasticDark, -1.4, 0.3, 0.62);
  reg(jack, 'dc_jack', '7–12V DC Barrel Jack', 'Lower-left edge');
  group.add(jack);
  const vreg = boxMesh(0.38, 0.16, 0.32, matDarkIc, -0.78, 0.2, 0.68);
  const vTab = boxMesh(0.18, 0.08, 0.28, matSilver, -0.62, 0.18, 0.68);
  reg(vreg, 'voltage_regulator', 'NCP1117 5V Voltage Regulator', 'Near DC barrel jack');
  reg(vTab, 'voltage_regulator', 'NCP1117 5V Voltage Regulator', 'Near DC barrel jack');
  group.add(vreg, vTab);
  const mcu = boxMesh(1.42, 0.18, 0.38, matDarkIc, 0.42, 0.2, 0.34);
  reg(mcu, 'atmega_mcu', 'ATmega328P Microcontroller', 'Center-lower DIP IC');
  group.add(mcu);
  const digHdr = boxMesh(2.2, 0.28, 0.16, matPlasticDark, 0.35, 0.24, -0.96);
  const anaHdr = boxMesh(1.4, 0.28, 0.16, matPlasticDark, 0.72, 0.24, 0.96);
  reg(digHdr, 'digital_headers', 'Digital I/O Header (D0–D13)', 'Top edge');
  reg(anaHdr, 'analog_headers', 'Analog Input Header (A0–A5)', 'Bottom edge');
  group.add(digHdr, anaHdr);
  const rst = boxMesh(0.24, 0.14, 0.24, matRed, -1.25, 0.18, -0.92);
  reg(rst, 'reset_button', 'Reset Pushbutton', 'Top-left corner');
  group.add(rst);

  return { group, pickables, partMeshes, defaultCam: [2.6, 3.0, 3.8], defaultTarget: [0, 0.2, 0] };
}

export function ComponentInspect3D({
  modelId,
  selectedPartId,
  verifiedState = null,
  targetPartId = null,
  onSelectPart,
}: ComponentInspect3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPart, setHoveredPart] = useState<Inspect3DPartMeta | null>(null);
  const onSelectRef = useRef(onSelectPart);
  onSelectRef.current = onSelectPart;

  const stateRef = useRef({ selectedPartId, verifiedState, targetPartId });
  stateRef.current = { selectedPartId, verifiedState, targetPartId };

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const defaultPoseRef = useRef<{ pos: [number, number, number]; target: [number, number, number] }>({
    pos: [2.8, 3.0, 3.8],
    target: [0, 0.2, 0],
  });
  const applyHighlightsRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbe1ea);
    scene.fog = new THREE.Fog(0xdbe1ea, 11, 24);

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 420;
    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 40);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const built = buildInspectModel(modelId, renderer.capabilities.getMaxAnisotropy());
    scene.add(built.group);
    defaultPoseRef.current = { pos: built.defaultCam, target: built.defaultTarget };
    const isM13to18 = M13_TO_18_INSPECT_MODEL_IDS.has(modelId);

    // Subtle studio floor grid
    const grid = new THREE.GridHelper(14, 28, isM13to18 ? 0x8694a8 : 0x94a3b8, isM13to18 ? 0xc0cbd9 : 0xc0cad8);
    grid.position.y = -0.01;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = isM13to18 ? 0.36 : 0.5;
    scene.add(grid);

    let shadowTex: THREE.CanvasTexture | null = null;
    let m1318LightDispose: (() => void) | null = null;

    if (isM13to18) {
      const modelBounds = new THREE.Box3().setFromObject(built.group);
      const rig = setupStudioLightingM13to18(scene, renderer, isSoftwareGl, modelBounds, {
        addShadowCatcher: true,
        floorY: 0.001,
        shadowOpacity: 0.32,
        addContactDecal: true,
        environmentIntensity: 0.78,
        exposure: 1.04,
        addStageDisc: true,
      });
      m1318LightDispose = rig.dispose;
    } else {
      // Original warm key + cool sky/ground hemi + soft fill + crisp rim light for M01–M12
      scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x94a3b8, 0.94));
      const key = new THREE.DirectionalLight(0xfff4e0, 1.75);
      key.position.set(4.5, 6.5, 4.5);
      key.castShadow = !isSoftwareGl;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 16;
      const d = 4.2;
      key.shadow.camera.left = -d;
      key.shadow.camera.right = d;
      key.shadow.camera.top = d;
      key.shadow.camera.bottom = -d;
      scene.add(key);

      const fill = new THREE.DirectionalLight(0xdbeafe, 0.65);
      fill.position.set(-4.5, 3.2, 3.5);
      scene.add(fill);

      const rim = new THREE.DirectionalLight(0x93c5fd, 0.8);
      rim.position.set(-4, 3, -5);
      scene.add(rim);

      shadowTex = makeContactShadow();
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 4.2),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.7 })
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.001;
      scene.add(shadowPlane);
    }

    camera.position.set(...built.defaultCam);
    const controls = new OrbitControls(camera, renderer.domElement);
    controlsRef.current = controls;
    controls.target.set(...built.defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    let hoveredId: string | null = null;
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;

    const applyHighlights = () => {
      const { selectedPartId: sel, verifiedState: ver, targetPartId: tgt } = stateRef.current;
      built.partMeshes.forEach((meshes, partId) => {
        for (const m of meshes) {
          if (!(m.material instanceof THREE.MeshStandardMaterial)) continue;
          const origHex = (m.userData.origEmissive as number) ?? 0x000000;
          const origInt = (m.userData.origEmissiveIntensity as number) ?? 0;
          if (ver === 'ok' && (partId === sel || partId === tgt)) {
            m.material.emissive.setHex(0x16a34a);
            m.material.emissiveIntensity = 0.55;
          } else if (ver === 'error' && partId === sel) {
            m.material.emissive.setHex(0xdc2626);
            m.material.emissiveIntensity = 0.55;
          } else if (partId === sel) {
            m.material.emissive.setHex(0xc7a42e);
            m.material.emissiveIntensity = 0.48;
          } else if (partId === hoveredId) {
            m.material.emissive.setHex(0x0284c7);
            m.material.emissiveIntensity = 0.34;
          } else {
            m.material.emissive.setHex(origHex);
            m.material.emissiveIntensity = origInt;
          }
        }
      });
      requestRender();
    };
    applyHighlightsRef.current = applyHighlights;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        if (built.rotor) built.rotor.rotation.y += 0.04;
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty || (built.rotor && !isSoftwareGl)) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    applyHighlights();
    requestRender();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastMove = 0;

    const pickAt = (clientX: number, clientY: number): Inspect3DPartMeta | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(built.pickables, false);
      if (hits.length === 0) return null;
      const obj = hits[0].object;
      if (!obj.userData.partId) return null;
      return {
        id: String(obj.userData.partId),
        label: String(obj.userData.partLabel),
        region: String(obj.userData.partRegion ?? ''),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMove < 40) return;
      lastMove = now;
      const hit = pickAt(e.clientX, e.clientY);
      const nextId = hit?.id ?? null;
      if (nextId !== hoveredId) {
        hoveredId = nextId;
        setHoveredPart(hit);
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        applyHighlights();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // ignore orbit drag
      const hit = pickAt(e.clientX, e.clientY);
      if (hit) {
        onSelectRef.current(hit);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      shadowTex?.dispose();
      m1318LightDispose?.();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m && 'map' in m && m.map instanceof THREE.Texture) m.map.dispose();
            m?.dispose();
          });
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelId]);

  useEffect(() => {
    applyHighlightsRef.current?.();
  }, [selectedPartId, verifiedState, targetPartId]);

  const handleResetView = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(...defaultPoseRef.current.pos);
    controlsRef.current.target.set(...defaultPoseRef.current.target);
    controlsRef.current.update();
  };

  const handleZoom = (factor: number) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const dir = cameraRef.current.position.clone().sub(controlsRef.current.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 1.6, 10.5);
    cameraRef.current.position.copy(controlsRef.current.target).add(dir.normalize().multiplyScalar(nextLen));
    controlsRef.current.update();
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden select-none bg-[#DBE1EA]">
      {/* Slim Top Instruction Bar (never overlaps model) */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#C2C2BA] bg-white px-3 py-1.5 text-[11px] text-[#5C5C58]">
        <div className="flex items-center gap-2 font-medium text-[#141414]">
          <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#855B14]" />
          <span>Drag to rotate · Scroll to zoom · Click physical part to identify</span>
        </div>
        {hoveredPart && (
          <div className="font-mono text-[10.5px] text-[#0F172A]">
            <span className="font-semibold">{hoveredPart.label}</span>
            <span className="text-[#64748B]"> · {hoveredPart.region}</span>
          </div>
        )}
      </div>

      {/* Unobstructed 3D Viewport */}
      <div className="relative flex-1 min-h-0">
        <div ref={mountRef} className="h-full w-full" />
      </div>

      {/* Compact Bottom Camera Dock (flex flow — never covers model) */}
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-1 border-t border-[#C2C2BA] bg-white px-3 py-1.5">
        <button
          type="button"
          onClick={() => handleZoom(0.78)}
          className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
          title="Zoom in"
        >
          <ZoomIn className="h-3.5 w-3.5" />
          Zoom In
        </button>
        <button
          type="button"
          onClick={() => handleZoom(1.28)}
          className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
          title="Zoom out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
          Zoom Out
        </button>
        <span className="mx-1 h-4 w-px bg-[#DCDCD6]" />
        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex items-center gap-1 border border-[#DCDCD6] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
          title="Reset camera angle"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset View
        </button>
      </div>
    </div>
  );
}
