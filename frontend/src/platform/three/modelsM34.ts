import * as THREE from 'three';
import type { ComponentTypeId } from '../types/platform';
import {
  createDhtGrilleTexture,
  createEncoderDiscTexture,
  createLabelTexture,
  createLdrFaceTexture,
  createModulePcbTexture,
  createTransducerMeshTexture,
} from './textures';

export interface ExplodedPart {
  obj: THREE.Object3D;
  rest: THREE.Vector3;
  offset: THREE.Vector3;
}

export interface M34BuildResult {
  handled: boolean;
  motorRotor?: THREE.Object3D;
  statusLeds?: THREE.MeshStandardMaterial[];
  explodedParts: ExplodedPart[];
}

const MAT = {
  chrome: new THREE.MeshStandardMaterial({ color: 0xdce1e7, metalness: 0.94, roughness: 0.16 }),
  brushedAl: new THREE.MeshStandardMaterial({ color: 0xb0b8c2, metalness: 0.88, roughness: 0.3 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a848, metalness: 0.92, roughness: 0.24 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xb86a35, metalness: 0.82, roughness: 0.3 }),
  blackMatte: new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.08, roughness: 0.65 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.72, roughness: 0.36 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x17181b, metalness: 0.0, roughness: 0.88 }),
  blueTrim: new THREE.MeshStandardMaterial({ color: 0x1f62a8, roughness: 0.38, metalness: 0.06 }),
  orangeTrim: new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.04 }),
  yellowNylon: new THREE.MeshStandardMaterial({ color: 0xe6be2e, roughness: 0.36, metalness: 0.04 }),
  whiteAbs: new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.38, metalness: 0.03 }),
  pcbBlue: new THREE.MeshStandardMaterial({ color: 0x185094, roughness: 0.42, metalness: 0.14 }),
  pcbGreen: new THREE.MeshStandardMaterial({ color: 0x1b5e3c, roughness: 0.44, metalness: 0.12 }),
  pcbRed: new THREE.MeshStandardMaterial({ color: 0x9e2222, roughness: 0.44, metalness: 0.14 }),
  pcbPurple: new THREE.MeshStandardMaterial({ color: 0x52317a, roughness: 0.44, metalness: 0.14 }),
  glassClear: new THREE.MeshPhysicalMaterial({ color: 0xeef6ff, roughness: 0.1, metalness: 0.0, transparent: true, opacity: 0.62, clearcoat: 0.8 }),
  glassDark: new THREE.MeshPhysicalMaterial({ color: 0x12161c, roughness: 0.12, metalness: 0.1, clearcoat: 0.85 }),
  ledRedOn: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.15 }),
  ledGreenOn: new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.0 }),
  ledCyanOn: new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.9 }),
};

function tagPart<T extends THREE.Object3D>(obj: T, label: string, desc: string): T {
  obj.userData = { ...obj.userData, isSubPart: true, partLabel: label, partDesc: desc };
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.userData = { ...child.userData, isSubPart: true, partLabel: label, partDesc: desc };
    }
  });
  return obj;
}

function addExplode(list: ExplodedPart[], obj: THREE.Object3D, dx: number, dy: number, dz: number) {
  list.push({ obj, rest: obj.position.clone(), offset: new THREE.Vector3(dx, dy, dz) });
}

function makeHeaderPins(count: number, spacing = 0.14, horizontal = true): THREE.Group {
  const g = new THREE.Group();
  const shroud = new THREE.Mesh(
    new THREE.BoxGeometry(
      horizontal ? count * spacing + 0.04 : 0.1,
      0.08,
      horizontal ? 0.1 : count * spacing + 0.04
    ),
    MAT.blackMatte
  );
  g.add(shroud);
  for (let i = 0; i < count; i++) {
    const pos = (i - (count - 1) / 2) * spacing;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22, 0.026), MAT.brass);
    if (horizontal) pin.position.set(pos, -0.04, 0);
    else pin.position.set(0, -0.04, pos);
    g.add(pin);
  }
  return g;
}

function makeTrimmerPot(colorMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.18), colorMat);
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.025, 16), MAT.chrome);
  bezel.position.y = 0.072;
  const slot1 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.016, 0.018), MAT.blackMatte);
  slot1.position.y = 0.082;
  const slot2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.075), MAT.blackMatte);
  slot2.position.y = 0.082;
  g.add(body, bezel, slot1, slot2);
  return g;
}

function makeDipIc(width: number, length: number, legsPerSide: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, length), MAT.blackMatte);
  const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.085, 12), MAT.darkSteel);
  notch.position.set(0, 0.002, -length / 2);
  g.add(body, notch);
  for (let i = 0; i < legsPerSide; i++) {
    const z = (i - (legsPerSide - 1) / 2) * (length / (legsPerSide + 0.5));
    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.022), MAT.chrome);
    lLeg.position.set(-width / 2 - 0.025, -0.025, z);
    const rLeg = lLeg.clone();
    rLeg.position.x = width / 2 + 0.025;
    g.add(lLeg, rLeg);
  }
  return g;
}

/**
 * Builds CAD-grade multi-part PBR engineering models for Module 03 & Module 04.
 * Reused verbatim by ComponentPreview3D, ComponentInspector, WorkbenchCanvas, and Lesson Labs.
 */
export function buildM34Component3D(
  typeId: ComponentTypeId,
  root: THREE.Group,
  maxAniso: number
): M34BuildResult {
  const explodedParts: ExplodedPart[] = [];
  const statusLeds: THREE.MeshStandardMaterial[] = [];

  switch (typeId) {
    /* =====================================================================
     * MODULE 03 — SENSORS & SMART DETECTION
     * ===================================================================== */
    case 'hc_sr04': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#174E8E', title: 'HC-SR04', subtitle: '40 kHz ULTRASONIC', pins: ['VCC', 'TRIG', 'ECHO', 'GND'] },
        maxAniso
      );
      const pcb = new THREE.Group();
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.075, 0.62),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42, metalness: 0.14 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      const xtal = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.085, 0.12), MAT.chrome), '4.000 MHz Crystal', 'Precision clock reference for 40 kHz burst synthesis.');
      xtal.position.set(0, 0.078, 0.06);
      const ic1 = tagPart(makeDipIc(0.18, 0.28, 4), 'MAX232 / Drive IC', 'Amplifies transmitter pulse and shapes receiver echo.');
      ic1.position.set(-0.34, 0.075, 0.14);
      const ic2 = tagPart(makeDipIc(0.18, 0.28, 4), 'LM324 Comparator', 'Filters and detects returning 40 kHz echo burst.');
      ic2.position.set(0.34, 0.075, 0.14);
      const hdr = makeHeaderPins(4, 0.18, true);
      hdr.position.set(0, -0.06, 0.26);
      pcb.add(board, xtal, ic1, ic2, hdr);
      pcb.position.y = 0.26;
      tagPart(pcb, 'HC-SR04 Carrier PCB', 'Double-sided FR-4 board with drive amp, crystal, and echo comparator.');
      root.add(pcb);

      const meshTex = createTransducerMeshTexture(maxAniso);
      const makeCan = (label: string, desc: string, xPos: number) => {
        const can = new THREE.Group();
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 28), MAT.brushedAl);
        shell.rotation.x = Math.PI / 2;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.018, 12, 28), MAT.chrome);
        rim.position.z = -0.17;
        const grille = new THREE.Mesh(
          new THREE.CircleGeometry(0.222, 24),
          new THREE.MeshStandardMaterial({ map: meshTex, metalness: 0.72, roughness: 0.34 })
        );
        grille.position.z = -0.175;
        grille.rotation.y = Math.PI;
        const piezo = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), MAT.brass);
        piezo.rotation.x = Math.PI / 2;
        piezo.position.z = 0.14;
        can.add(shell, rim, grille, piezo);
        can.position.set(xPos, 0.31, -0.18);
        tagPart(can, label, desc);
        return can;
      };
      const txCan = makeCan('TX Transducer (T)', 'Emits an 8-cycle 40 kHz acoustic pressure pulse.', -0.35);
      const rxCan = makeCan('RX Transducer (R)', 'Receives reflected ultrasonic waves to measure Time-of-Flight.', 0.35);
      root.add(txCan, rxCan);
      addExplode(explodedParts, txCan, -0.18, 0.14, -0.45);
      addExplode(explodedParts, rxCan, 0.18, 0.14, -0.45);
      addExplode(explodedParts, xtal, 0, 0.28, 0);
      return { handled: true, explodedParts };
    }

    case 'tof_vl53l0x': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#5B2B7E', title: 'VL53L0X', subtitle: 'LASER ToF 2m', pins: ['VCC', 'GND', 'SCL', 'SDA', 'XSH'] },
        maxAniso
      );
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.065, 0.74),
        [MAT.pcbPurple, MAT.pcbPurple, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbPurple, MAT.pcbPurple, MAT.pcbPurple]
      );
      board.position.y = 0.08;
      const chip = new THREE.Group();
      const lga = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 0.22), MAT.darkSteel);
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 16), MAT.glassDark);
      emitter.position.set(-0.075, 0.048, 0);
      const spad = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.025, 16), new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.75, roughness: 0.15 }));
      spad.position.set(0.075, 0.048, 0);
      chip.add(lga, emitter, spad);
      chip.position.set(0, 0.15, -0.06);
      tagPart(chip, 'VL53L0X Optical Module', '940 nm VCSEL laser emitter and SPAD photon receiver array.');
      const reg = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.14), MAT.blackMatte), '2.8V LDO Regulator', 'Steps 3.3–5V supply safely down to laser core voltage.');
      reg.position.set(-0.34, 0.13, -0.06);
      const hdr = makeHeaderPins(5, 0.18, true);
      hdr.position.set(0, 0.06, 0.28);
      root.add(board, chip, reg, hdr);
      addExplode(explodedParts, chip, 0, 0.34, 0);
      return { handled: true, explodedParts };
    }

    case 'ir_obstacle_module':
    case 'digital_sensor': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#174E8E', title: 'IR OBSTACLE', subtitle: 'LM393 COMP', pins: ['VCC', 'GND', 'OUT'] },
        maxAniso
      );
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.068, 0.68),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      board.position.y = 0.08;
      // Clear TX LED + dark RX photodiode protruding front
      const tx = new THREE.Group();
      const txBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 18), MAT.glassClear);
      txBody.rotation.z = Math.PI / 2;
      const txDome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), MAT.glassClear);
      txDome.position.x = -0.12;
      tx.add(txBody, txDome);
      tx.position.set(-0.68, 0.16, -0.14);
      tagPart(tx, '940 nm IR Emitter LED', 'Clear epoxy LED radiating modulated infrared forward.');

      const rx = new THREE.Group();
      const rxBody = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 18), MAT.glassDark);
      rxBody.rotation.z = Math.PI / 2;
      const rxDome = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), MAT.glassDark);
      rxDome.position.x = -0.12;
      rx.add(rxBody, rxDome);
      rx.position.set(-0.68, 0.16, 0.14);
      tagPart(rx, 'IR Photodiode Receiver', 'Dark daylight-filter lens conducting current proportional to reflected IR.');

      const pot = tagPart(makeTrimmerPot(MAT.blueTrim), 'Threshold Potentiometer', 'Adjusts LM393 switching distance from 2 cm to 30 cm.');
      pot.position.set(-0.16, 0.18, 0.0);
      const ic = tagPart(makeDipIc(0.22, 0.26, 4), 'LM393 Comparator IC', 'Compares reflected photodiode voltage against pot threshold.');
      ic.position.set(0.2, 0.15, -0.06);
      const ledPwr = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.05), MAT.ledRedOn);
      ledPwr.position.set(0.32, 0.135, 0.18);
      const ledDo = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.05), MAT.ledGreenOn.clone());
      ledDo.position.set(0.16, 0.135, 0.18);
      statusLeds.push(ledDo.material as THREE.MeshStandardMaterial);
      const hdr = makeHeaderPins(3, 0.18, false);
      hdr.position.set(0.55, 0.08, 0);
      root.add(board, tx, rx, pot, ic, ledPwr, ledDo, hdr);
      addExplode(explodedParts, pot, 0, 0.34, 0);
      addExplode(explodedParts, ic, 0, 0.22, 0);
      return { handled: true, explodedParts, statusLeds };
    }

    case 'dht11_sensor': {
      const grilleTex = createDhtGrilleTexture('#1A76C9', maxAniso);
      const pcbTex = createModulePcbTexture(
        { baseColor: '#1B2028', title: 'DHT11', subtitle: 'TEMP / HUMID', pins: ['VCC', 'DAT', 'GND'] },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.068, 0.84),
        [MAT.blackMatte, MAT.blackMatte, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.45 }), MAT.blackMatte, MAT.blackMatte, MAT.blackMatte]
      );
      pcb.position.y = 0.06;
      const core = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.12), MAT.pcbGreen), 'Internal Sensing Element', 'Resistive polymer humidity film + NTC thermistor.');
      core.position.set(0, 0.24, -0.06);
      const cage = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.44, 0.44),
        [new THREE.MeshStandardMaterial({ color: 0x1a76c9, roughness: 0.34 }), new THREE.MeshStandardMaterial({ color: 0x1a76c9, roughness: 0.34 }), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.36 }), new THREE.MeshStandardMaterial({ color: 0x1a76c9, roughness: 0.34 }), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.36 }), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.36 })]
      );
      cage.position.set(0, 0.31, -0.06);
      tagPart(cage, 'Blue Perforated Shell', 'Protects humidity element while letting ambient air diffuse.');
      const pullup = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), MAT.blackMatte), '10 kΩ Pull-Up', 'Maintains single-wire bus HIGH when idle.');
      pullup.position.set(-0.24, 0.11, 0.24);
      const hdr = makeHeaderPins(3, 0.22, true);
      hdr.position.set(0, 0.07, 0.34);
      root.add(pcb, core, cage, pullup, hdr);
      addExplode(explodedParts, cage, 0, 0.42, -0.1);
      addExplode(explodedParts, core, 0, 0.18, -0.05);
      return { handled: true, explodedParts };
    }

    case 'dht22_sensor': {
      const grilleTex = createDhtGrilleTexture('#F0F0EC', maxAniso);
      const labelTex = createLabelTexture('#F4F4F0', '#1E242B', 'DHT22', 'AM2302  ±0.5°C', maxAniso);
      const shell = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.92, 0.38),
        [MAT.whiteAbs, MAT.whiteAbs, MAT.whiteAbs, MAT.whiteAbs, new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.4 })]
      );
      body.position.set(0, 0.5, 0);
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.08), MAT.whiteAbs);
      tab.position.set(0, 1.03, -0.13);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 18), MAT.darkSteel);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, 1.03, -0.13);
      shell.add(body, tab, hole);
      tagPart(shell, 'AM2302 Ventilated Housing', 'Extended −40 to +80 °C ABS enclosure with louver vents.');
      const internal = new THREE.Group();
      const intPcb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.66, 0.08), MAT.pcbGreen);
      const humCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.09), MAT.whiteAbs);
      humCap.position.set(0, 0.14, 0.06);
      const ntc = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), MAT.copper);
      ntc.position.set(0.12, -0.12, 0.07);
      internal.add(intPcb, humCap, ntc);
      internal.position.set(0, 0.48, 0);
      tagPart(internal, 'Capacitive Film & NTC Core', '0.1 °C resolution thermistor + capacitive RH element.');
      const hdr = makeHeaderPins(3, 0.24, true);
      hdr.position.set(0, 0.08, 0.32);
      root.add(shell, internal, hdr);
      addExplode(explodedParts, shell, 0, 0.18, -0.35);
      addExplode(explodedParts, internal, 0, 0.05, 0.28);
      return { handled: true, explodedParts };
    }

    case 'bme280_sensor': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#5B2B7E', title: 'BME280', subtitle: 'TEMP·RH·hPa', pins: ['VCC', 'GND', 'SCL', 'SDA'] },
        maxAniso
      );
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.068, 0.86),
        [MAT.pcbPurple, MAT.pcbPurple, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbPurple, MAT.pcbPurple, MAT.pcbPurple]
      );
      board.position.y = 0.08;
      const can = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.24), MAT.chrome), 'Bosch MEMS Metal Can', 'Vented LGA lid containing pressure, humidity & temperature sensors.');
      can.position.set(0, 0.15, -0.12);
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.095, 12), MAT.blackMatte);
      port.position.set(0.04, 0.15, -0.12);
      const hdr = makeHeaderPins(4, 0.18, true);
      hdr.position.set(0, 0.06, 0.34);
      root.add(board, can, port, hdr);
      addExplode(explodedParts, can, 0, 0.36, 0);
      return { handled: true, explodedParts };
    }

    case 'pir_sensor': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#1B663E', title: 'HC-SR501', subtitle: 'PIR MOTION', pins: ['VCC', 'OUT', 'GND'] },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.075, 1.04),
        [MAT.pcbGreen, MAT.pcbGreen, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.45 }), MAT.pcbGreen, MAT.pcbGreen, MAT.pcbGreen]
      );
      pcb.position.y = 0.08;
      const pyro = new THREE.Group();
      const pyroCan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 24), MAT.brushedAl);
      const windowRect = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.14), MAT.glassDark);
      windowRect.position.y = 0.072;
      pyro.add(pyroCan, windowRect);
      pyro.position.set(0, 0.18, -0.02);
      tagPart(pyro, 'Dual-Element Pyroelectric Sensor', 'Detects differential infrared heat shifts crossing Fresnel segments.');

      const domeGroup = new THREE.Group();
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.82), MAT.whiteAbs);
      const dome = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.39, 1),
        new THREE.MeshPhysicalMaterial({ color: 0xf7f8f4, roughness: 0.28, metalness: 0.0, clearcoat: 0.4, transparent: true, opacity: 0.86 })
      );
      dome.scale.set(1, 0.82, 1);
      dome.position.y = 0.04;
      domeGroup.add(collar, dome);
      domeGroup.position.set(0, 0.15, -0.02);
      tagPart(domeGroup, 'Faceted Fresnel Lens Dome', 'Focuses wide 110° infrared zones onto the dual pyroelectric crystal.');

      const sensPot = tagPart(makeTrimmerPot(MAT.orangeTrim), 'Sensitivity Pot (3–7 m)', 'Tunes detection range distance.');
      sensPot.position.set(-0.36, 0.16, -0.34);
      const timePot = tagPart(makeTrimmerPot(MAT.orangeTrim), 'Time Delay Pot', 'Adjusts HIGH hold timer after motion triggers.');
      timePot.position.set(0.36, 0.16, -0.34);
      const hdr = makeHeaderPins(3, 0.24, true);
      hdr.position.set(0, 0.07, 0.45);
      root.add(pcb, pyro, domeGroup, sensPot, timePot, hdr);
      addExplode(explodedParts, domeGroup, 0, 0.65, 0);
      addExplode(explodedParts, pyro, 0, 0.22, 0);
      return { handled: true, explodedParts };
    }

    case 'ldr_module':
    case 'analog_sensor': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#174E8E', title: 'LDR MODULE', subtitle: 'AO + DO LM393', pins: ['VCC', 'GND', 'DO', 'AO'] },
        maxAniso
      );
      const ldrTex = createLdrFaceTexture(maxAniso);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.068, 0.72),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      board.position.y = 0.08;
      const ldrHead = new THREE.Group();
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 24), MAT.orangeTrim);
      puck.rotation.z = Math.PI / 2;
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.168, 22),
        new THREE.MeshStandardMaterial({ map: ldrTex, roughness: 0.28, metalness: 0.12 })
      );
      face.position.x = -0.048;
      face.rotation.y = -Math.PI / 2;
      const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), MAT.chrome);
      legA.rotation.z = Math.PI / 2;
      legA.position.set(0.11, 0, -0.06);
      const legB = legA.clone();
      legB.position.z = 0.06;
      ldrHead.add(puck, face, legA, legB);
      ldrHead.position.set(-0.66, 0.18, 0);
      tagPart(ldrHead, 'CdS Photoresistor (GL5528)', 'Serpentine track lowers resistance smoothly as ambient lux rises.');

      const pot = tagPart(makeTrimmerPot(MAT.blueTrim), 'Threshold Potentiometer', 'Sets DO trigger lux point.');
      pot.position.set(-0.14, 0.18, 0);
      const ic = tagPart(makeDipIc(0.22, 0.26, 4), 'LM393 Comparator', 'Digitizes voltage divider level into DO.');
      ic.position.set(0.22, 0.15, -0.06);
      const hdr = makeHeaderPins(4, 0.15, false);
      hdr.position.set(0.55, 0.08, 0);
      root.add(board, ldrHead, pot, ic, hdr);
      addExplode(explodedParts, pot, 0, 0.34, 0);
      addExplode(explodedParts, ldrHead, -0.22, 0.08, 0);
      return { handled: true, explodedParts };
    }

    case 'photodiode_module': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#1B5E3C', title: 'PHOTODIODE', subtitle: 'FAST OPTICAL', pins: ['VCC', 'GND', 'OUT'] },
        maxAniso
      );
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.068, 0.68),
        [MAT.pcbGreen, MAT.pcbGreen, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.44 }), MAT.pcbGreen, MAT.pcbGreen, MAT.pcbGreen]
      );
      board.position.y = 0.08;
      const diode = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 20), MAT.glassDark);
      body.rotation.z = Math.PI / 2;
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), MAT.glassDark);
      lens.position.x = -0.14;
      diode.add(body, lens);
      diode.position.set(-0.68, 0.17, 0);
      tagPart(diode, 'Silicon Photodiode Lens', 'High-speed (<10 µs) optical PN junction detector.');
      const pot = tagPart(makeTrimmerPot(MAT.blueTrim), 'Comparator Trim Pot', 'Sets switching trigger level.');
      pot.position.set(-0.14, 0.18, 0);
      const ic = tagPart(makeDipIc(0.22, 0.26, 4), 'LM393 Comparator', 'Shapes photocurrent pulse into clean digital output.');
      ic.position.set(0.22, 0.15, 0);
      const hdr = makeHeaderPins(3, 0.18, false);
      hdr.position.set(0.55, 0.08, 0);
      root.add(board, diode, pot, ic, hdr);
      addExplode(explodedParts, pot, 0, 0.34, 0);
      return { handled: true, explodedParts };
    }

    /* =====================================================================
     * MODULE 04 — MOTORS, DRIVERS & MECHANICAL ACTUATORS
     * ===================================================================== */
    case 'dc_motor': {
      const labelTex = createLabelTexture('#9DA6B2', '#14171A', 'RF-370', '6–12V DC MOTOR', maxAniso);
      const shell = new THREE.Group();
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.82, 28),
        new THREE.MeshStandardMaterial({ map: labelTex, metalness: 0.85, roughness: 0.28 })
      );
      can.rotation.z = Math.PI / 2;
      const frontBell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.08, 24), MAT.brushedAl);
      frontBell.rotation.z = Math.PI / 2;
      frontBell.position.x = 0.43;
      const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 18), MAT.brass);
      bearing.rotation.z = Math.PI / 2;
      bearing.position.x = 0.48;
      shell.add(can, frontBell, bearing);
      shell.position.set(0, 0.34, 0);
      tagPart(shell, 'Stamped Steel Stator Can', 'Houses permanent North/South curved ferrite magnets.');

      const endCap = new THREE.Group();
      const plasticCap = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.12, 24), MAT.blackMatte);
      plasticCap.rotation.z = Math.PI / 2;
      const lugP = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.03), MAT.copper);
      lugP.position.set(-0.09, 0.12, -0.14);
      const lugN = lugP.clone();
      lugN.position.z = 0.14;
      endCap.add(plasticCap, lugP, lugN);
      endCap.position.set(-0.46, 0.34, 0);
      tagPart(endCap, 'Brush Endbell & Terminals', 'Holds carbon brushes pressing against the split-ring commutator.');

      const internalRotor = new THREE.Group();
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.48, 12), MAT.darkSteel);
      core.rotation.z = Math.PI / 2;
      const winding = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.22), MAT.copper);
      const comm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 16), MAT.brass);
      comm.rotation.z = Math.PI / 2;
      comm.position.x = -0.3;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.38, 16), MAT.chrome);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = 0.18;
      // Spoked output fan/rotor indicator
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 18), MAT.blackMatte);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = 0.78;
      const bladeA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.09), MAT.yellowNylon);
      bladeA.position.x = 0.8;
      const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.56), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.35 }));
      bladeB.position.x = 0.8;
      internalRotor.add(core, winding, comm, shaft, hub, bladeA, bladeB);
      internalRotor.position.set(0, 0.34, 0);
      tagPart(internalRotor, 'Copper Armature & Commutator', 'Spins when Lorentz force acts on current-carrying windings.');

      root.add(shell, endCap, internalRotor);
      addExplode(explodedParts, shell, 0, 0.58, 0);
      addExplode(explodedParts, endCap, -0.55, 0, 0);
      return { handled: true, motorRotor: internalRotor, explodedParts };
    }

    case 'tt_gear_motor': {
      const gearbox = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.44, 0.42), MAT.yellowNylon);
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.46, 20), MAT.yellowNylon);
      boss.rotation.x = Math.PI / 2;
      boss.position.set(0.28, 0, 0);
      const gearInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14), MAT.whiteAbs);
      gearInner.rotation.x = Math.PI / 2;
      gearInner.position.set(0.04, 0, 0);
      gearbox.add(box, boss, gearInner);
      gearbox.position.set(0.22, 0.28, 0);
      tagPart(gearbox, '1:48 Nylon Reduction Gearbox', 'Trades motor speed for high wheel torque (~0.8 kg·cm).');

      const motorCan = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.56, 24), MAT.brushedAl);
      motorCan.rotation.z = Math.PI / 2;
      motorCan.position.set(-0.5, 0.28, 0);
      tagPart(motorCan, '3–6V Brushed Motor Core', 'High-RPM drive motor feeding the plastic spur gears.');

      const rotor = new THREE.Group();
      const dualShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 16), MAT.whiteAbs);
      dualShaft.rotation.x = Math.PI / 2;
      const flatFlag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), MAT.blackMatte);
      flatFlag.position.set(0, 0, 0.41);
      rotor.add(dualShaft, flatFlag);
      rotor.position.set(0.5, 0.28, 0);
      tagPart(rotor, 'Dual D-Flat Output Shaft', 'Press-fits directly into 65 mm robotics wheels.');

      root.add(gearbox, motorCan, rotor);
      addExplode(explodedParts, motorCan, -0.45, 0, 0);
      addExplode(explodedParts, gearbox, 0, 0.42, 0);
      return { handled: true, motorRotor: rotor, explodedParts };
    }

    case 'servo_sg90': {
      const labelTex = createLabelTexture('#1862C0', '#F4F4F0', 'SG90', 'Micro Servo 9g', maxAniso);
      const caseGrp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.62, 0.44),
        new THREE.MeshPhysicalMaterial({ color: 0x1e6ed4, roughness: 0.22, metalness: 0.04, clearcoat: 0.7, transparent: true, opacity: 0.72 })
      );
      const sticker = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.26),
        new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.35 })
      );
      sticker.position.set(-0.04, 0, 0.224);
      const ears = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.075, 0.44), MAT.blueTrim);
      ears.position.y = 0.16;
      caseGrp.add(body, sticker, ears);
      caseGrp.position.y = 0.32;
      tagPart(caseGrp, 'Translucent SG90 Housing', 'Blue polycarbonate case revealing the internal 4-stage gear train.');

      const gears = new THREE.Group();
      const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 14), MAT.whiteAbs);
      g1.position.set(-0.14, 0.12, 0);
      const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), MAT.brass);
      g2.position.set(0.22, 0.16, 0);
      gears.add(g1, g2);
      gears.position.set(0, 0.38, 0);
      tagPart(gears, 'Reduction Gear Train', 'Multiplies torque for holding angular positions up to 1.8 kg·cm.');

      const hornGrp = new THREE.Group();
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 20), MAT.blueTrim);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.13), MAT.whiteAbs);
      arm.position.set(0.24, 0.09, 0);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12), MAT.chrome);
      screw.position.set(0, 0.12, 0);
      hornGrp.add(turret, arm, screw);
      hornGrp.position.set(0.22, 0.68, 0);
      tagPart(hornGrp, 'Servo Spline & Output Horn', 'Rotates 0°–180° tracking 500–2500 µs PWM pulse width.');

      const cable = new THREE.Group();
      [
        { z: -0.06, col: 0x6b3e26 },
        { z: 0, col: 0xc92a2a },
        { z: 0.06, col: 0xe67700 },
      ].forEach((w) => {
        const strand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.045), new THREE.MeshStandardMaterial({ color: w.col, roughness: 0.5 }));
        strand.position.set(-0.62, 0.14, w.z);
        cable.add(strand);
      });
      root.add(caseGrp, gears, hornGrp, cable);
      addExplode(explodedParts, caseGrp, 0, -0.06, 0.32);
      addExplode(explodedParts, gears, 0, 0.28, 0);
      addExplode(explodedParts, hornGrp, 0, 0.55, 0);
      return { handled: true, motorRotor: hornGrp, explodedParts };
    }

    case 'servo_mg996r': {
      const labelTex = createLabelTexture('#1A1C20', '#E6C24C', 'MG996R', 'METAL GEAR 11kg·cm', maxAniso);
      const body = new THREE.Group();
      const lower = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.78, 0.58), MAT.blackMatte);
      const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.34), new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.38 }));
      sticker.position.set(0, -0.04, 0.294);
      const flange = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 0.58), MAT.blackMatte);
      flange.position.y = 0.24;
      body.add(lower, sticker, flange);
      body.position.y = 0.4;
      tagPart(body, 'High-Torque Matte Chassis', 'Heavy-duty reinforced glass-filled nylon case.');

      const metalGears = new THREE.Group();
      const g1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 18), MAT.brass);
      const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 16), MAT.chrome);
      g2.position.x = -0.34;
      metalGears.add(g1, g2);
      metalGears.position.set(0.28, 0.74, 0);
      tagPart(metalGears, 'All-Metal Gear Train', 'Hardened brass & steel gears resist stripping under 11 kg·cm stall torque.');

      const hornGrp = new THREE.Group();
      const spline = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 22), MAT.brass);
      const metalArm = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.075, 0.18), MAT.chrome);
      metalArm.position.set(0.32, 0.08, 0);
      hornGrp.add(spline, metalArm);
      hornGrp.position.set(0.28, 0.88, 0);
      tagPart(hornGrp, 'Aluminum Servo Horn', '25T splined metal horn for high-torque arm linkages.');

      root.add(body, metalGears, hornGrp);
      addExplode(explodedParts, metalGears, 0, 0.28, 0);
      addExplode(explodedParts, hornGrp, 0, 0.62, 0);
      return { handled: true, motorRotor: hornGrp, explodedParts };
    }

    case 'stepper_28byj': {
      const labelTex = createLabelTexture('#B0B8C2', '#14171A', '28BYJ-48', '5V DC  1:64 GEAR', maxAniso);
      const drum = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.44, 32), MAT.brushedAl);
      const topPlate = new THREE.Mesh(new THREE.CircleGeometry(0.44, 28), new THREE.MeshStandardMaterial({ map: labelTex, metalness: 0.55, roughness: 0.35 }));
      topPlate.rotation.x = -Math.PI / 2;
      topPlate.position.y = 0.222;
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.24), MAT.chrome);
      earL.position.set(-0.54, 0.19, 0);
      const earR = earL.clone();
      earR.position.x = 0.54;
      drum.add(body, topPlate, earL, earR);
      drum.position.set(0, 0.24, -0.04);
      tagPart(drum, '28BYJ-48 Stator & Gear Drum', 'Contains 4-phase stator coils + 1:64 metal reduction gearbox.');

      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.09, 20), MAT.chrome);
      boss.position.set(0, 0.49, 0.14);
      const rotor = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 16), MAT.brass);
      const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.32 }));
      ptr.position.set(0.18, 0.1, 0);
      rotor.add(shaft, ptr);
      rotor.position.set(0, 0.56, 0.14);
      tagPart(rotor, 'Offset D-Flat Brass Shaft', 'Steps smoothly at 2048 steps/rev in full-step mode.');

      const plug = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.26), MAT.blueTrim), '5-Wire Coil Connector', 'Blue JST molded shroud linking Phase A–D coils + COM.');
      plug.position.set(0, 0.14, 0.42);
      root.add(drum, boss, rotor, plug);
      addExplode(explodedParts, boss, 0, 0.22, 0);
      addExplode(explodedParts, rotor, 0, 0.46, 0);
      return { handled: true, motorRotor: rotor, explodedParts };
    }

    case 'stepper_nema17': {
      const labelTex = createLabelTexture('#1B1E23', '#D6DCE3', 'NEMA 17', '1.8° · 40 N·cm', maxAniso);
      const stack = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.62, 1.06),
        [new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.45, metalness: 0.4 }), MAT.blackMatte, MAT.blackMatte, MAT.blackMatte, MAT.blackMatte, MAT.blackMatte]
      );
      core.position.y = 0.42;
      const capBot = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 1.08), MAT.brushedAl);
      capBot.position.y = 0.08;
      const capTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.16, 1.08), MAT.brushedAl);
      capTop.position.y = 0.8;
      // 4 stainless flange bolt heads
      for (const bx of [-0.42, 0.42]) {
        for (const bz of [-0.42, 0.42]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 6), MAT.chrome);
          bolt.position.set(bx, 0.9, bz);
          stack.add(bolt);
        }
      }
      stack.add(capBot, core, capTop);
      tagPart(stack, '42 mm Hybrid Stator Stack', 'Laminated black iron core + brushed aluminum endplates.');

      const rotor = new THREE.Group();
      const pilot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 28), MAT.chrome);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 18), MAT.chrome);
      shaft.position.y = 0.24;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.1), MAT.brass);
      collar.position.set(0.16, 0.42, 0);
      rotor.add(pilot, shaft, collar);
      rotor.position.set(0, 0.9, 0);
      tagPart(rotor, '5 mm Precision Rotor Shaft', '200 full steps/rev (up to 6400 @ 1/32 microstep).');

      const coils = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.42, 16), MAT.copper);
      coils.position.y = 0.42;
      tagPart(coils, 'Bipolar Phase A/B Windings', 'High-current copper coils energized by A4988 / DRV8825.');

      const conn = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.24), MAT.whiteAbs), '4-Pin JST-XH Socket', 'Connects Phase A+/A− and B+/B−.');
      conn.position.set(0, 0.12, 0.62);
      root.add(stack, coils, rotor, conn);
      addExplode(explodedParts, capTop, 0, 0.46, 0);
      addExplode(explodedParts, rotor, 0, 0.72, 0);
      addExplode(explodedParts, capBot, 0, -0.25, 0);
      return { handled: true, motorRotor: rotor, explodedParts };
    }

    case 'l298n_driver': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#9E2222', title: 'L298N', subtitle: 'DUAL H-BRIDGE · 2A', pins: ['12V', 'GND', '5V', 'ENA'] },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.66, 0.09, 1.58),
        [MAT.pcbRed, MAT.pcbRed, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42, metalness: 0.14 }), MAT.pcbRed, MAT.pcbRed, MAT.pcbRed]
      );
      pcb.position.y = 0.08;

      const hs = new THREE.Group();
      const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.64, 0.16), MAT.darkSteel);
      hs.add(hsBase);
      for (let i = -3; i <= 3; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.36), MAT.darkSteel);
        fin.position.set(i * 0.095, 0, -0.18);
        hs.add(fin);
      }
      hs.position.set(-0.08, 0.44, -0.2);
      tagPart(hs, 'Multi-Fin Aluminum Heatsink', 'Dissipates heat from the L298N bipolar transistor bridge (up to 2 A/ch).');

      const cap1 = tagPart(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.32, 18), MAT.blackMatte), 'Filter Capacitor (220 µF)', 'Smooths motor switching ripple across supply rails.');
      cap1.position.set(-0.28, 0.28, 0.24);
      const cap1Top = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16), MAT.chrome);
      cap1Top.position.set(-0.28, 0.445, 0.24);
      const cap2 = cap1.clone();
      cap2.position.x = 0.18;
      const cap2Top = cap1Top.clone();
      cap2Top.position.x = 0.18;

      const outBlock = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 1.18), MAT.blueTrim), 'OUT1–OUT4 Screw Terminals', 'High-current outputs for 2 DC motors or 1 bipolar stepper.');
      outBlock.position.set(-0.68, 0.2, -0.14);
      const pwrBlock = tagPart(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.28), MAT.blueTrim), 'VMS / GND / 5V Power Block', 'Motor battery input (5–35V) + onboard 5V regulator output.');
      pwrBlock.position.set(-0.16, 0.2, 0.64);
      const hdr = makeHeaderPins(6, 0.16, false);
      hdr.position.set(0.56, 0.14, 0);
      const pwrLedMat = MAT.ledRedOn.clone();
      const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.06), pwrLedMat);
      pwrLed.position.set(0.32, 0.14, 0.48);
      statusLeds.push(pwrLedMat);

      root.add(pcb, hs, cap1, cap1Top, cap2, cap2Top, outBlock, pwrBlock, hdr, pwrLed);
      addExplode(explodedParts, hs, 0, 0.56, -0.15);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'l293d_ic': {
      const labelTex = createLabelTexture('#1A1C20', '#E2E6EB', 'L293D', 'QUAD HALF-H · DIP16', maxAniso);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.96, 0.18, 0.46),
        [MAT.blackMatte, MAT.blackMatte, new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.46 }), MAT.blackMatte, MAT.blackMatte, MAT.blackMatte]
      );
      body.position.y = 0.2;
      const icGroup = new THREE.Group();
      icGroup.add(body);
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 0.11;
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.2, 0.032), MAT.chrome);
        p1.position.set(x, 0.1, 0.26);
        const p2 = p1.clone();
        p2.position.z = -0.26;
        icGroup.add(p1, p2);
      }
      tagPart(icGroup, 'L293D DIP-16 Package', 'Monolithic dual H-bridge with integrated flyback diodes.');
      root.add(icGroup);
      addExplode(explodedParts, body, 0, 0.22, 0);
      return { handled: true, explodedParts };
    }

    case 'a4988_driver':
    case 'drv8825_driver': {
      const isDrv = typeId === 'drv8825_driver';
      const pcbTex = createModulePcbTexture(
        {
          baseColor: isDrv ? '#52317A' : '#A22525',
          title: isDrv ? 'DRV8825' : 'A4988',
          subtitle: isDrv ? '1/32 MICROSTEP' : '1/16 MICROSTEP',
          pins: ['DIR', 'STEP', '1A'],
        },
        maxAniso
      );
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.075, 0.7),
        [isDrv ? MAT.pcbPurple : MAT.pcbRed, isDrv ? MAT.pcbPurple : MAT.pcbRed, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), isDrv ? MAT.pcbPurple : MAT.pcbRed, isDrv ? MAT.pcbPurple : MAT.pcbRed, isDrv ? MAT.pcbPurple : MAT.pcbRed]
      );
      board.position.y = 0.09;
      const hs = new THREE.Group();
      const hsColor = isDrv ? MAT.darkSteel : MAT.brushedAl;
      const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.34), hsColor);
      hs.add(hsBase);
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.34), hsColor);
        fin.position.set(i * 0.075, 0.14, 0);
        hs.add(fin);
      }
      hs.position.set(-0.08, 0.15, -0.02);
      tagPart(hs, 'Snap-On Finned Heatsink', 'Keeps the PWM current-chopper IC cool under sustained load.');
      const pot = tagPart(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16), MAT.chrome), 'Vref Current-Limit Pot', 'Turn gently to cap coil current safely for NEMA 17.');
      pot.position.set(0.26, 0.15, -0.08);
      const p1 = makeHeaderPins(6, 0.13, true);
      p1.position.set(0, 0.05, 0.28);
      const p2 = makeHeaderPins(6, 0.13, true);
      p2.position.set(0, 0.05, -0.28);
      root.add(board, hs, pot, p1, p2);
      addExplode(explodedParts, hs, 0, 0.42, 0);
      return { handled: true, explodedParts };
    }

    case 'rotary_encoder': {
      const pcbTex = createModulePcbTexture(
        { baseColor: '#174E8E', title: 'ENCODER', subtitle: '20 PPR · EC11', pins: ['VCC', 'GND', 'CLK', 'DT'] },
        maxAniso
      );
      const discTex = createEncoderDiscTexture(maxAniso);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.07, 0.82),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      board.position.y = 0.08;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.44), MAT.brushedAl);
      body.position.set(0, 0.2, -0.06);
      const rotor = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 28), new THREE.MeshStandardMaterial({ map: discTex, metalness: 0.65, roughness: 0.3 }));
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.34, 18), MAT.chrome);
      shaft.position.y = 0.18;
      const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.22), MAT.yellowNylon);
      ptr.position.set(0, 0.36, 0.06);
      rotor.add(disc, shaft, ptr);
      rotor.position.set(0, 0.34, -0.06);
      tagPart(rotor, 'Slotted Encoder Disc & Shaft', 'Produces 90° phase-shifted CLK & DT pulses per detent.');
      const hdr = makeHeaderPins(4, 0.18, true);
      hdr.position.set(0, 0.07, 0.35);
      root.add(board, body, rotor, hdr);
      addExplode(explodedParts, rotor, 0, 0.42, 0);
      return { handled: true, motorRotor: rotor, explodedParts };
    }

    case 'robot_wheel': {
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.125, 16, 36), MAT.rubber);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 28), MAT.yellowNylon);
      rim.rotation.x = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.22, 16), MAT.blackMatte);
      hub.rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.2), MAT.darkSteel);
        spoke.rotation.z = (i * Math.PI) / 3;
        wheel.add(spoke);
      }
      wheel.add(tire, rim, hub);
      wheel.position.y = 0.5;
      tagPart(wheel, '65 mm TPE Drive Wheel', 'Press-fits onto TT Gear Motor D-shafts.');
      root.add(wheel);
      addExplode(explodedParts, tire, 0, 0, 0.28);
      return { handled: true, motorRotor: wheel, explodedParts };
    }

    case 'motor_mount': {
      const bracket = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.06), MAT.darkSteel);
      base.position.y = 0.04;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.96, 0.08), MAT.darkSteel);
      wall.position.set(0, 0.5, -0.49);
      const gusL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.42), MAT.darkSteel);
      gusL.position.set(-0.48, 0.28, -0.28);
      const gusR = gusL.clone();
      gusR.position.x = 0.48;
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 24), MAT.chrome);
      bore.rotation.x = Math.PI / 2;
      bore.position.set(0, 0.54, -0.49);
      bracket.add(base, wall, gusL, gusR, bore);
      tagPart(bracket, 'NEMA 17 L-Bracket', 'Rigid anodized aluminum 6061 mounting bracket with M3 pilot bore.');
      root.add(bracket);
      return { handled: true, explodedParts };
    }

    default:
      return { handled: false, explodedParts };
  }
}
