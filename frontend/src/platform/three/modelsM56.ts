import * as THREE from 'three';
import type { ComponentTypeId } from '../types/platform';
import type { ExplodedPart, M34BuildResult } from './modelsM34';
import { createLabelTexture, createModulePcbTexture } from './textures';

const MAT = {
  alBrushed: new THREE.MeshStandardMaterial({ color: 0xc2c8d0, metalness: 0.88, roughness: 0.28 }),
  alDark: new THREE.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.72, roughness: 0.34 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xd9dfe6, metalness: 0.94, roughness: 0.16 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a848, metalness: 0.9, roughness: 0.25 }),
  bronze: new THREE.MeshStandardMaterial({ color: 0xa67c46, metalness: 0.86, roughness: 0.3 }),
  copper: new THREE.MeshStandardMaterial({ color: 0xb86a35, metalness: 0.84, roughness: 0.3 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x16181c, metalness: 0.0, roughness: 0.9 }),
  nylon: new THREE.MeshStandardMaterial({ color: 0xe6e6e1, metalness: 0.02, roughness: 0.48 }),
  yellow: new THREE.MeshStandardMaterial({ color: 0xc7a42e, metalness: 0.08, roughness: 0.42 }),
  cyan: new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.2, roughness: 0.36 }),
  pcbGreen: new THREE.MeshStandardMaterial({ color: 0x1d5f3e, metalness: 0.1, roughness: 0.44 }),
  pcbBlue: new THREE.MeshStandardMaterial({ color: 0x185094, metalness: 0.12, roughness: 0.42 }),
  pcbBlack: new THREE.MeshStandardMaterial({ color: 0x181a1f, metalness: 0.12, roughness: 0.48 }),
  acrylic: new THREE.MeshPhysicalMaterial({
    color: 0xd8eef8,
    metalness: 0.0,
    roughness: 0.1,
    transmission: 0.55,
    transparent: true,
    opacity: 0.58,
    clearcoat: 0.9,
  }),
  matteBlack: new THREE.MeshStandardMaterial({ color: 0x1b1d21, metalness: 0.06, roughness: 0.65 }),
};

function tagPart<T extends THREE.Object3D>(obj: T, label: string, desc: string): T {
  obj.userData = { ...obj.userData, isSubPart: true, partLabel: label, partDesc: desc };
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData = { ...child.userData, isSubPart: true, partLabel: label, partDesc: desc };
    }
  });
  return obj;
}

function addExplode(list: ExplodedPart[], obj: THREE.Object3D, dx: number, dy: number, dz: number) {
  list.push({ obj, rest: obj.position.clone(), offset: new THREE.Vector3(dx, dy, dz) });
}

/**
 * Generates an extruded true involute-style spur gear mesh with tooth profile, bore cutout, and optional spoked relief.
 */
export function buildSpurGearMesh(opts: {
  teeth: number;
  moduleSize: number;
  thickness: number;
  boreRadius?: number;
  spoked?: boolean;
  material?: THREE.Material;
}): THREE.Group {
  const { teeth, moduleSize, thickness, boreRadius = 0.075, spoked = teeth >= 24, material = MAT.alBrushed } = opts;
  const pitchR = (teeth * moduleSize) / 2;
  const addendum = moduleSize * 0.95;
  const dedendum = moduleSize * 1.15;
  const outerR = pitchR + addendum;
  const rootR = Math.max(boreRadius + 0.08, pitchR - dedendum);

  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.16;
    const a2 = a0 + step * 0.30;
    const a3 = a0 + step * 0.48;
    const a4 = a0 + step * 0.62;
    const a5 = a0 + step * 0.78;
    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    shape.lineTo(Math.cos(a5) * rootR, Math.sin(a5) * rootR);
  }
  shape.closePath();

  // Central shaft bore
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  // Weight-relief spoke windows for larger gears
  if (spoked && rootR > boreRadius + 0.22) {
    const spokes = 5;
    const rIn = boreRadius + 0.08;
    const rOut = rootR - 0.09;
    const wStep = (Math.PI * 2) / spokes;
    for (let s = 0; s < spokes; s++) {
      const start = s * wStep + wStep * 0.16;
      const end = s * wStep + wStep * 0.84;
      const win = new THREE.Path();
      win.moveTo(Math.cos(start) * rIn, Math.sin(start) * rIn);
      win.absarc(0, 0, rIn, start, end, false);
      win.lineTo(Math.cos(end) * rOut, Math.sin(end) * rOut);
      win.absarc(0, 0, rOut, end, start, true);
      win.closePath();
      shape.holes.push(win);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: Math.min(0.012, moduleSize * 0.1),
    bevelThickness: Math.min(0.012, thickness * 0.12),
  });
  geo.center();

  const group = new THREE.Group();
  const gearMesh = new THREE.Mesh(geo, material);
  gearMesh.castShadow = true;
  gearMesh.receiveShadow = true;
  group.add(gearMesh);

  // Machined hub collar + set screw indicator
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(boreRadius + 0.065, boreRadius + 0.065, thickness * 1.65, 20), MAT.alDark);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);

  const keyMark = new THREE.Mesh(new THREE.BoxGeometry(0.035, boreRadius + 0.075, thickness * 1.72), MAT.cyan);
  keyMark.position.y = (boreRadius + 0.035) * 0.55;
  group.add(keyMark);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(boreRadius * 0.92, boreRadius * 0.92, thickness * 2.1, 16), MAT.steel);
  shaft.rotation.x = Math.PI / 2;
  group.add(shaft);

  return group;
}

function makeHexBolt(x: number, y: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * scale, 0.042 * scale, 0.032 * scale, 6), MAT.steel);
  head.position.y = 0.016 * scale;
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * scale, 0.022 * scale, 0.09 * scale, 10), MAT.steel);
  shank.position.y = -0.04 * scale;
  g.add(head, shank);
  g.position.set(x, y, z);
  return g;
}

function makeRobotWheel(radius = 0.36, width = 0.16): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 28), MAT.rubber);
  tire.rotation.x = Math.PI / 2;
  g.add(tire);
  // Tread ribs
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, width + 0.008), MAT.matteBlack);
    rib.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    rib.rotation.z = a + Math.PI / 2;
    g.add(rib);
  }
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width * 0.92, 24), MAT.yellow);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  for (let s = 0; s < 5; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.15, 0.045, width * 0.98), MAT.alDark);
    spoke.rotation.z = (s / 5) * Math.PI;
    g.add(spoke);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width * 1.12, 16), MAT.steel);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

function makeChassisDeck(isAcrylic: boolean, explodedParts: ExplodedPart[], root: THREE.Group) {
  const deckMat = isAcrylic ? MAT.acrylic : MAT.alBrushed;
  const sideMat = isAcrylic ? MAT.acrylic : MAT.alDark;

  const bottomPlate = new THREE.Group();
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.07, 1.56), deckMat);
  bottomPlate.add(mainDeck);
  // Chamfered nose bumper
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.07, 24, 1, false, -Math.PI / 2, Math.PI), deckMat);
  nose.position.set(1.12, 0, 0);
  bottomPlate.add(nose);
  // Slotted M3 cutout stripes for realism
  for (let i = -3; i <= 3; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.076, 0.055), MAT.matteBlack);
    slot.position.set(i * 0.28, 0, -0.45);
    const slot2 = slot.clone();
    slot2.position.z = 0.45;
    bottomPlate.add(slot, slot2);
  }
  bottomPlate.position.y = 0.22;
  tagPart(
    bottomPlate,
    isAcrylic ? 'Lower PMMA Acrylic Deck' : 'Lower 6061 Aluminum Deck',
    'Primary load-bearing frame carrying motor brackets, battery bay, and caster wheel.'
  );

  // Side structural rails + motor mounting brackets
  const sideRails = new THREE.Group();
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.06), sideMat);
    rail.position.set(-0.08, 0.28, s * 0.78);
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.09), MAT.alDark);
    bracket.position.set(-0.22, 0.16, s * 0.62);
    sideRails.add(rail, bracket);
  }
  tagPart(sideRails, 'Side Rails & Motor Brackets', 'Reinforces longitudinal bending stiffness and clamps drive motors.');

  // Hex brass standoffs
  const standoffs = new THREE.Group();
  const corners = [
    [-0.95, -0.58],
    [-0.95, 0.58],
    [0.85, -0.58],
    [0.85, 0.58],
  ];
  for (const [cx, cz] of corners) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.48, 6), MAT.brass);
    col.position.set(cx, 0.48, cz);
    standoffs.add(col);
    standoffs.add(makeHexBolt(cx, 0.77, cz, 0.85));
  }
  tagPart(standoffs, 'M3 Brass Hex Standoffs', 'Separates upper electronics deck cleanly above motors and battery pack.');

  // Top electronics & sensor mounting deck
  const topPlate = new THREE.Group();
  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.38), deckMat);
  topPlate.add(upper);
  const sensorBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.62), MAT.alDark);
  sensorBar.position.set(1.06, 0.14, 0);
  topPlate.add(sensorBar);
  // Subtle deck markings
  const plateLbl = createLabelTexture('#141414', '#E7E7E0', isAcrylic ? 'CP-ACRYLIC 2WD' : 'CP-AL6061 AMR', 'M3 GRID · 220×150mm', 4);
  const plateTag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.26),
    new THREE.MeshStandardMaterial({ map: plateLbl, roughness: 0.5 })
  );
  plateTag.rotation.x = -Math.PI / 2;
  plateTag.position.set(-0.2, 0.033, 0);
  topPlate.add(plateTag);
  topPlate.position.y = 0.73;
  tagPart(topPlate, 'Upper Controller & Sensor Deck', 'Carries Arduino/ESP32 controller, motor driver, and front ultrasonic bracket.');

  // Front sensor mounting nose bracket
  const noseBracket = new THREE.Group();
  const eyeL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 18), MAT.steel);
  eyeL.rotation.z = Math.PI / 2;
  eyeL.position.set(0, 0, -0.16);
  const eyeR = eyeL.clone();
  eyeR.position.z = 0.16;
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.56), MAT.pcbBlue);
  noseBracket.add(board, eyeL, eyeR);
  noseBracket.position.set(1.22, 0.88, 0);
  tagPart(noseBracket, 'Front Sensor Mounting Point', 'Pre-aligned bracket for HC-SR04 or VL53L0X Time-of-Flight rangefinder.');

  root.add(bottomPlate, sideRails, standoffs, topPlate, noseBracket);
  addExplode(explodedParts, bottomPlate, 0, -0.15, 0);
  addExplode(explodedParts, sideRails, 0, 0.05, 0.28);
  addExplode(explodedParts, standoffs, 0, 0.28, 0);
  addExplode(explodedParts, topPlate, 0, 0.65, 0);
  addExplode(explodedParts, noseBracket, 0.52, 0.65, 0);
}

/**
 * Builds CAD-grade procedural multi-part 3D models for Module 05 & Module 06 components.
 */
export function buildM56Component3D(
  typeId: ComponentTypeId,
  root: THREE.Group,
  maxAniso: number
): M34BuildResult {
  const explodedParts: ExplodedPart[] = [];

  switch (typeId) {
    case 'chassis_aluminum':
      makeChassisDeck(false, explodedParts, root);
      return { handled: true, explodedParts };

    case 'chassis_acrylic':
      makeChassisDeck(true, explodedParts, root);
      return { handled: true, explodedParts };

    case 'caster_wheel': {
      const flange = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.44), MAT.steel);
      flange.add(plate);
      for (const sx of [-0.21, 0.21]) {
        for (const sz of [-0.15, 0.15]) {
          flange.add(makeHexBolt(sx, 0.025, sz, 0.65));
        }
      }
      flange.position.y = 0.42;
      tagPart(flange, '4-Bolt M3 Mounting Flange', 'Attaches to robot chassis deck matching drive-wheel axle height.');

      const swivel = new THREE.Group();
      const race = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.08, 20), MAT.alDark);
      race.position.y = 0.35;
      const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.04), MAT.steel);
      yokeL.position.set(-0.08, 0.24, -0.1);
      yokeL.rotation.z = 0.3;
      const yokeR = yokeL.clone();
      yokeR.position.z = 0.1;
      swivel.add(race, yokeL, yokeR);
      tagPart(swivel, 'Swivel Ball Race & Yoke', 'Permits low-friction 360° caster orientation with trailing offset.');

      const roller = new THREE.Group();
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 24), MAT.nylon);
      wheel.rotation.x = Math.PI / 2;
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.26, 12), MAT.steel);
      axle.rotation.x = Math.PI / 2;
      roller.add(wheel, axle);
      roller.position.set(-0.14, 0.15, 0);
      tagPart(roller, 'Nylon Swivel Roller', '24 mm low-scrubbing passive balance wheel.');

      root.add(flange, swivel, roller);
      addExplode(explodedParts, flange, 0, 0.28, 0);
      addExplode(explodedParts, roller, -0.25, -0.05, 0);
      return { handled: true, explodedParts };
    }

    case 'spur_gear_small': {
      const g = buildSpurGearMesh({ teeth: 12, moduleSize: 0.045, thickness: 0.16, boreRadius: 0.065, spoked: false, material: MAT.brass });
      g.position.set(0, 0.34, 0);
      g.rotation.x = Math.PI / 2;
      tagPart(g, '12T Brass Involute Pinion', 'Module 1.5 driver gear; meshes with 36T gear for 3:1 reduction.');
      root.add(g);
      return { handled: true, motorRotor: g, explodedParts };
    }

    case 'spur_gear_large': {
      const g = buildSpurGearMesh({ teeth: 28, moduleSize: 0.038, thickness: 0.16, boreRadius: 0.08, spoked: true, material: MAT.alBrushed });
      g.position.set(0, 0.34, 0);
      g.rotation.x = Math.PI / 2;
      tagPart(g, 'Spoked Driven Spur Gear', 'Weight-relieved driven gear multiplying torque while lowering RPM.');
      root.add(g);
      return { handled: true, motorRotor: g, explodedParts };
    }

    case 'compound_gearbox': {
      const housing = new THREE.Group();
      const plateBack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 0.06), MAT.alDark);
      plateBack.position.z = -0.34;
      const plateFront = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, 0.06), MAT.alDark);
      plateFront.position.z = 0.34;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.82), MAT.alBrushed);
      base.position.y = -0.44;
      housing.add(plateBack, plateFront, base);
      tagPart(housing, 'Anodized Gearbox Plates', 'Holds intermediate and output bearing bores rigidly aligned.');

      const gIn = buildSpurGearMesh({ teeth: 10, moduleSize: 0.03, thickness: 0.12, boreRadius: 0.045, spoked: false, material: MAT.brass });
      gIn.position.set(-0.46, 0, -0.14);
      const gMid1 = buildSpurGearMesh({ teeth: 20, moduleSize: 0.03, thickness: 0.12, boreRadius: 0.05, spoked: true, material: MAT.alBrushed });
      gMid1.position.set(-0.01, 0, -0.14);
      const gMid2 = buildSpurGearMesh({ teeth: 10, moduleSize: 0.03, thickness: 0.12, boreRadius: 0.05, spoked: false, material: MAT.brass });
      gMid2.position.set(-0.01, 0, 0.12);
      const gOut = buildSpurGearMesh({ teeth: 20, moduleSize: 0.03, thickness: 0.12, boreRadius: 0.06, spoked: true, material: MAT.cyan });
      gOut.position.set(0.44, 0, 0.12);

      const gearStack = new THREE.Group();
      gearStack.add(gIn, gMid1, gMid2, gOut);
      tagPart(gearStack, 'Two-Stage Compound Gear Train', 'Combines two external meshes; output spins in same direction as input.');

      const asm = new THREE.Group();
      asm.position.y = 0.48;
      asm.add(housing, gearStack);
      root.add(asm);
      addExplode(explodedParts, plateFront, 0, 0, 0.58);
      addExplode(explodedParts, gearStack, 0, 0.36, 0);
      return { handled: true, motorRotor: gOut, explodedParts };
    }

    case 'bearing_608': {
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 16, 36), MAT.steel);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.05, 14, 30), MAT.alDark);
      const balls = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), MAT.steel);
        b.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0);
        balls.add(b);
      }
      const cage = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 8, 28), MAT.brass);
      const grp = new THREE.Group();
      grp.add(outer, inner, balls, cage);
      grp.rotation.x = Math.PI / 2;
      grp.position.y = 0.16;
      tagPart(outer, 'Outer Bearing Race', 'Press-fit into wheel hub or gearbox housing bore.');
      tagPart(balls, '7× Chrome Steel Balls', 'Low-friction rolling elements carrying radial and axial loads.');
      tagPart(inner, 'Inner Bearing Race', 'Slides cleanly over an 8 mm smooth robot shaft.');
      root.add(grp);
      addExplode(explodedParts, cage, 0, 0, 0.24);
      addExplode(explodedParts, inner, 0, 0, 0.42);
      return { handled: true, motorRotor: balls, explodedParts };
    }

    case 'shaft_coupler': {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.56, 24), MAT.cyan);
      // Flex relief rings
      for (let i = -2; i <= 2; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.191, 0.012, 8, 28), MAT.alDark);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = i * 0.065;
        grp.add(ring);
      }
      const capA = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.12, 24), MAT.alBrushed);
      capA.position.y = 0.24;
      const capB = capA.clone();
      capB.position.y = -0.24;
      const bolt1 = makeHexBolt(0.19, 0.24, 0, 0.7);
      bolt1.rotation.z = -Math.PI / 2;
      const bolt2 = makeHexBolt(0.19, -0.24, 0, 0.7);
      bolt2.rotation.z = -Math.PI / 2;
      grp.add(body, capA, capB, bolt1, bolt2);
      grp.position.y = 0.34;
      tagPart(grp, 'Flexible Jaw/Helical Coupler', 'Links 5 mm motor shafts to 6 mm driven shafts while absorbing minor offset.');
      root.add(grp);
      addExplode(explodedParts, capA, 0, 0.24, 0);
      addExplode(explodedParts, capB, 0, -0.18, 0);
      return { handled: true, motorRotor: grp, explodedParts };
    }

    case 'revolute_joint': {
      const base = new THREE.Group();
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 28), MAT.alDark);
      flange.position.y = 0.05;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.38), MAT.alBrushed);
      sideL.position.set(-0.24, 0.32, 0);
      const sideR = sideL.clone();
      sideR.position.x = 0.24;
      base.add(flange, sideL, sideR);
      tagPart(base, 'Revolute Clevis Base', 'Fixed link frame holding dual bearing bosses for axis alignment.');

      const rotor = new THREE.Group();
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.68, 20), MAT.brass);
      pin.rotation.z = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 28), MAT.cyan);
      ring.rotation.y = Math.PI / 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.18), MAT.alBrushed);
      arm.position.y = 0.34;
      rotor.add(pin, ring, arm);
      rotor.position.y = 0.48;
      tagPart(rotor, '1-DOF Rotating Link', 'Pivots smoothly around the joint axis within calibrated hard stops.');

      root.add(base, rotor);
      addExplode(explodedParts, rotor, 0, 0.45, 0);
      return { handled: true, motorRotor: rotor, explodedParts };
    }

    case 'prismatic_joint': {
      const frame = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.66), MAT.alDark);
      base.position.y = 0.04;
      const endL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.64), MAT.alBrushed);
      endL.position.set(-0.82, 0.22, 0);
      const endR = endL.clone();
      endR.position.x = 0.82;
      const rail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.56, 14), MAT.steel);
      rail1.rotation.z = Math.PI / 2;
      rail1.position.set(0, 0.26, -0.2);
      const rail2 = rail1.clone();
      rail2.position.z = 0.2;
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.62, 12), MAT.brass);
      lead.rotation.z = Math.PI / 2;
      lead.position.set(0, 0.26, 0);
      frame.add(base, endL, endR, rail1, rail2, lead);
      tagPart(frame, 'Dual Linear Rails & T8 Leadscrew', 'Constrains motion strictly to 1-DOF straight-line translation.');

      const carriage = new THREE.Group();
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.58), MAT.cyan);
      block.position.y = 0.29;
      carriage.add(block, makeHexBolt(-0.12, 0.39, -0.2, 0.7), makeHexBolt(0.12, 0.39, 0.2, 0.7));
      tagPart(carriage, 'Linear Carriage Block', 'Translates along hardened rails with 120 mm total stroke.');

      root.add(frame, carriage);
      addExplode(explodedParts, carriage, 0, 0.42, 0);
      return { handled: true, explodedParts };
    }

    case 'end_effector_gripper': {
      const mount = new THREE.Group();
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 20), MAT.alDark);
      flange.position.y = 0.08;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.2, 0.44), MAT.alBrushed);
      body.position.y = 0.22;
      mount.add(flange, body);
      tagPart(mount, 'Wrist Flange & Rack Housing', 'Mounts to wrist link and encloses synchronized jaw gears.');

      const jawL = new THREE.Group();
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.18), MAT.alDark);
      const padL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.2), MAT.rubber);
      padL.position.set(0.055, 0.14, 0);
      jawL.add(armL, padL);
      jawL.position.set(-0.24, 0.56, 0);

      const jawR = new THREE.Group();
      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.18), MAT.alDark);
      const padR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.2), MAT.rubber);
      padR.position.set(-0.055, 0.14, 0);
      jawR.add(armR, padR);
      jawR.position.set(0.24, 0.56, 0);

      tagPart(jawL, 'Left Gripper Jaw + Rubber Pad', 'High-friction parallel clamping finger.');
      tagPart(jawR, 'Right Gripper Jaw + Rubber Pad', 'Mirrored parallel clamping finger.');

      root.add(mount, jawL, jawR);
      addExplode(explodedParts, jawL, -0.3, 0.22, 0);
      addExplode(explodedParts, jawR, 0.3, 0.22, 0);
      return { handled: true, explodedParts };
    }

    case 'fastener_kit': {
      const grp = new THREE.Group();
      grp.add(makeHexBolt(-0.26, 0.12, -0.15, 1.5));
      grp.add(makeHexBolt(0.0, 0.12, -0.15, 1.9));
      grp.add(makeHexBolt(0.28, 0.12, -0.15, 1.2));
      for (let i = 0; i < 3; i++) {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.055, 6), MAT.steel);
        nut.position.set(-0.24 + i * 0.24, 0.03, 0.2);
        const washer = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 8, 20), MAT.brass);
        washer.rotation.x = Math.PI / 2;
        washer.position.set(-0.24 + i * 0.24, 0.018, 0.38);
        grp.add(nut, washer);
      }
      tagPart(grp, 'M3 Stainless Bolts, Nyloc Nuts & Washers', 'Prevents chassis loosening under motor vibration.');
      root.add(grp);
      return { handled: true, explodedParts };
    }

    case 'servo_bracket': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.42), MAT.alDark);
      base.position.y = 0.03;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.42), MAT.alDark);
      sideL.position.set(-0.26, 0.27, 0);
      const sideR = sideL.clone();
      sideR.position.x = 0.26;
      const bearingBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16), MAT.steel);
      bearingBoss.rotation.z = Math.PI / 2;
      bearingBoss.position.set(0.28, 0.34, 0);
      const uBracket = new THREE.Group();
      uBracket.add(base, sideL, sideR, bearingBoss);
      tagPart(uBracket, 'U-Channel Aluminum Servo Bracket', 'Supports servo spline on both sides for zero-deflection arm joints.');
      root.add(uBracket);
      return { handled: true, explodedParts };
    }

    case 'standoff_spacer': {
      const grp = new THREE.Group();
      for (let i = -1; i <= 1; i++) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.46, 6), MAT.brass);
        col.position.set(i * 0.22, 0.23, 0);
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 10), MAT.brass);
        stud.position.set(i * 0.22, 0.5, 0);
        grp.add(col, stud);
      }
      tagPart(grp, 'Brass Hex Standoff Columns', 'Provides rigid vertical separation between chassis decks.');
      root.add(grp);
      return { handled: true, explodedParts };
    }

    case 'robot_arm_6dof': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.16, 30), MAT.alDark);
      base.position.y = 0.08;
      const waist = new THREE.Group();
      waist.position.y = 0.16;
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 24), MAT.alBrushed);
      turret.position.y = 0.11;
      waist.add(turret);

      const shoulder = new THREE.Group();
      shoulder.position.y = 0.24;
      const link1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.16), MAT.alBrushed);
      link1.position.y = 0.36;
      const jS = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 20), MAT.cyan);
      jS.rotation.x = Math.PI / 2;
      shoulder.add(jS, link1);
      shoulder.rotation.z = -0.35;

      const elbow = new THREE.Group();
      elbow.position.y = 0.72;
      const link2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.14), MAT.alDark);
      link2.position.y = 0.31;
      const jE = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 20), MAT.yellow);
      jE.rotation.x = Math.PI / 2;
      elbow.add(jE, link2);
      elbow.rotation.z = 0.85;

      const wrist = new THREE.Group();
      wrist.position.y = 0.62;
      const gripBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.16), MAT.alBrushed);
      const jaw1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.08), MAT.rubber);
      jaw1.position.set(-0.09, 0.18, 0);
      const jaw2 = jaw1.clone();
      jaw2.position.x = 0.09;
      wrist.add(gripBase, jaw1, jaw2);
      wrist.rotation.z = -0.5;

      elbow.add(wrist);
      shoulder.add(elbow);
      waist.add(shoulder);
      root.add(base, waist);
      tagPart(base, 'Fixed Turntable Base', 'Bolted rigidly to bench surface.');
      tagPart(shoulder, 'Shoulder & Upper Arm Link (L1)', 'Carries primary lifting torque.');
      tagPart(elbow, 'Elbow Joint & Forearm Link (L2)', 'Sets radial reach inside workspace.');
      tagPart(wrist, 'Wrist & Parallel Gripper End-Effector', 'Orients and grasps payloads.');
      addExplode(explodedParts, shoulder, 0, 0.28, 0);
      addExplode(explodedParts, elbow, 0.25, 0.32, 0);
      return { handled: true, motorRotor: waist, explodedParts };
    }

    case 'line_sensor_array': {
      const pcbTex = createModulePcbTexture(
        {
          title: '5CH LINE',
          subtitle: 'TCRT5000 IR',
          pins: ['VCC', 'GND', 'S1', 'S3', 'S5'],
          baseColor: '#161a22',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.07, 0.56),
        [MAT.pcbBlack, MAT.pcbBlack, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbBlack, MAT.pcbBlack, MAT.pcbBlack]
      );
      pcb.position.y = 0.11;
      const sensors = new THREE.Group();
      for (let i = -2; i <= 2; i++) {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.12), MAT.matteBlack);
        housing.position.set(i * 0.32, 0.04, 0.18);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.05), MAT.cyan);
        led.position.set(i * 0.32, 0.155, 0.02);
        sensors.add(housing, led);
      }
      root.add(pcb, sensors);
      tagPart(pcb, '5-Channel IR Array PCB', 'Outputs five independent surface reflectance states for PID tracking.');
      tagPart(sensors, 'TCRT5000 Emitter/Receiver Pairs', '940 nm IR emitter + phototransistor spaced across the track width.');
      return { handled: true, explodedParts };
    }

    case 'mobile_robot_base': {
      makeChassisDeck(false, explodedParts, root);
      const wheelL = makeRobotWheel(0.36, 0.16);
      wheelL.position.set(-0.22, 0.36, -0.94);
      const wheelR = makeRobotWheel(0.36, 0.16);
      wheelR.position.set(-0.22, 0.36, 0.94);
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 20), MAT.nylon);
      caster.rotation.x = Math.PI / 2;
      caster.position.set(0.95, 0.13, 0);
      const unoPlate = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 0.62), MAT.pcbBlue);
      unoPlate.position.set(-0.1, 0.81, 0);
      const wheelGroup = new THREE.Group();
      wheelGroup.add(wheelL, wheelR);
      root.add(wheelGroup, caster, unoPlate);
      tagPart(wheelL, 'Left Drive Wheel (r=32.5 mm)', 'Coupled to left TT geared motor.');
      tagPart(wheelR, 'Right Drive Wheel (r=32.5 mm)', 'Coupled to right TT geared motor.');
      tagPart(caster, 'Front Swivel Caster', 'Passive third-point balance wheel.');
      addExplode(explodedParts, wheelL, 0, 0, -0.45);
      addExplode(explodedParts, wheelR, 0, 0, 0.45);
      return { handled: true, motorRotor: wheelL, explodedParts };
    }

    case 'voltage_regulator_5v': {
      const pcbTex = createModulePcbTexture(
        {
          title: 'LM2596 BUCK',
          subtitle: 'IN 7-32V → 5V',
          pins: ['IN+', 'IN-', 'OUT+', 'OUT-'],
          baseColor: '#164d8c',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.07, 0.78),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.4 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      pcb.position.y = 0.09;
      const inductor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.38), MAT.matteBlack);
      inductor.position.set(-0.16, 0.24, -0.04);
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 18), MAT.alBrushed);
      cap1.position.set(-0.46, 0.26, 0.18);
      const cap2 = cap1.clone();
      cap2.position.set(0.46, 0.26, 0.18);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), MAT.cyan);
      trim.position.set(0.18, 0.23, -0.22);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), MAT.brass);
      screw.position.set(0.18, 0.35, -0.22);
      root.add(pcb, inductor, cap1, cap2, trim, screw);
      tagPart(inductor, 'Power Inductor Coil', 'Stores switching energy cleanly at ~150 kHz.');
      tagPart(trim, 'Multi-Turn Voltage Trimpot', 'Adjusts regulated output voltage precisely to 5.0V.');
      addExplode(explodedParts, inductor, 0, 0.28, 0);
      addExplode(explodedParts, trim, 0, 0.24, -0.15);
      return { handled: true, explodedParts };
    }

    case 'terminal_block': {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.26, 0.48), MAT.pcbGreen);
      housing.position.y = 0.14;
      const screws = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 16), MAT.steel);
        s.position.set(-0.36 + i * 0.24, 0.28, 0);
        const hole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), MAT.matteBlack);
        hole.position.set(-0.36 + i * 0.24, 0.12, 0.23);
        screws.add(s, hole);
      }
      root.add(housing, screws);
      tagPart(housing, '4-Way Screw Terminal Block', '5.08 mm pitch clamping strip for vibration-safe robot power leads.');
      return { handled: true, explodedParts };
    }

    // === 14 NEW MODULE 05 MECHANICAL, LOCOMOTION, TRANSMISSION, JOINT & INSPECTION MODELS ===
    case 'bracket_l': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.48), MAT.alBrushed);
      base.position.y = 0.03;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.48), MAT.alBrushed);
      wall.position.set(0.31, 0.31, 0);
      const gussetShape = new THREE.Shape();
      gussetShape.moveTo(0, 0);
      gussetShape.lineTo(0.32, 0);
      gussetShape.lineTo(0, 0.32);
      gussetShape.closePath();
      const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
      gussetGeo.rotateY(Math.PI);
      const g1 = new THREE.Mesh(gussetGeo, MAT.alDark);
      g1.position.set(0.28, 0.06, -0.18);
      const g2 = g1.clone();
      g2.position.set(0.28, 0.06, 0.22);
      const bolts = new THREE.Group();
      for (const z of [-0.14, 0.14]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 6), MAT.steel);
        b.position.set(-0.14, 0.075, z);
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), MAT.matteBlack);
        s.position.set(-0.14, 0.03, z);
        bolts.add(b, s);
      }
      root.add(base, wall, g1, g2, bolts);
      tagPart(base, 'Horizontal Flange', 'Slotted M3 mounting plate for robot decks.');
      tagPart(wall, 'Vertical Flange', '90° perpendicular sensor or motor support face.');
      return { handled: true, explodedParts };
    }

    case 'bracket_u': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.56), MAT.alDark);
      base.position.y = 0.03;
      const flangeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.56), MAT.alDark);
      flangeL.position.set(-0.39, 0.32, 0);
      const flangeR = flangeL.clone();
      flangeR.position.x = 0.39;
      const bearingRingL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 12, 24), MAT.steel);
      bearingRingL.rotation.y = Math.PI / 2;
      bearingRingL.position.set(-0.42, 0.44, 0);
      const bearingRingR = bearingRingL.clone();
      bearingRingR.position.x = 0.42;
      const crossPin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.9, 18), MAT.steel);
      crossPin.rotation.z = Math.PI / 2;
      crossPin.position.set(0, 0.44, 0);
      root.add(base, flangeL, flangeR, bearingRingL, bearingRingR, crossPin);
      tagPart(flangeL, 'Double-Shear Flange', 'Supports joint shafts from both sides to kill cantilever flex.');
      tagPart(bearingRingL, 'Bearing Bore', 'Seats 608 / MF105 ball bearing for low-friction pivots.');
      addExplode(explodedParts, crossPin, 0, 0.3, 0);
      return { handled: true, explodedParts };
    }

    case 'omni_wheel': {
      const hub = new THREE.Group();
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.3, 24), MAT.alDark);
      core.rotation.x = Math.PI / 2;
      const plateL = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), MAT.alBrushed);
      plateL.rotation.x = Math.PI / 2;
      plateL.position.z = -0.11;
      const plateR = plateL.clone();
      plateR.position.z = 0.11;
      const hexHub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.36, 6), MAT.brass);
      hexHub.rotation.x = Math.PI / 2;
      const rollerGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        for (const row of [-1, 1]) {
          const ang = (i / 6) * Math.PI * 2 + (row === 1 ? Math.PI / 6 : 0);
          const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 14), MAT.rubber);
          roller.position.set(Math.cos(ang) * 0.44, Math.sin(ang) * 0.44, row * 0.1);
          roller.rotation.z = ang;
          const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), MAT.steel);
          pin.position.copy(roller.position);
          pin.rotation.copy(roller.rotation);
          rollerGroup.add(roller, pin);
        }
      }
      hub.add(core, plateL, plateR, hexHub, rollerGroup);
      hub.position.y = 0.52;
      root.add(hub);
      tagPart(rollerGroup, 'Orthogonal EPDM Rollers', '12 free-spinning perpendicular rollers enable zero-scrub sideways slip.');
      tagPart(hexHub, 'Brass Hex Drive Bore', 'Transfers motor torque without rounding plastic hubs.');
      addExplode(explodedParts, plateR, 0, 0, 0.22);
      return { handled: true, motorRotor: hub, explodedParts };
    }

    case 'mecanum_wheel': {
      const wheel = new THREE.Group();
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.46, 24), MAT.matteBlack);
      rim.rotation.x = Math.PI / 2;
      const flangeL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), MAT.yellow);
      flangeL.rotation.x = Math.PI / 2;
      flangeL.position.z = -0.22;
      const flangeR = flangeL.clone();
      flangeR.position.z = 0.22;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 6), MAT.brass);
      hub.rotation.x = Math.PI / 2;
      const rollers = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const r = new THREE.Group();
        r.position.set(Math.cos(ang) * 0.46, Math.sin(ang) * 0.46, 0);
        r.rotation.z = ang;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.34, 14), MAT.rubber);
        barrel.rotation.x = Math.PI / 2;
        barrel.rotation.y = Math.PI / 4;
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8), MAT.steel);
        axle.rotation.x = Math.PI / 2;
        axle.rotation.y = Math.PI / 4;
        r.add(barrel, axle);
        rollers.add(r);
      }
      wheel.add(rim, flangeL, flangeR, hub, rollers);
      wheel.position.y = 0.55;
      root.add(wheel);
      tagPart(rollers, '45° Angled Rollers', 'Sums X/Y force vectors for full omnidirectional strafing in an X-drive.');
      tagPart(flangeL, 'Stamped Side Flange', 'Retains hardened steel roller axles at exact 45° pitch.');
      addExplode(explodedParts, flangeR, 0, 0, 0.26);
      return { handled: true, motorRotor: wheel, explodedParts };
    }

    case 'ball_caster': {
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 0.36), MAT.alBrushed);
      flange.position.y = 0.34;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.22, 22), MAT.brass);
      cup.position.y = 0.24;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.16, 26, 20), MAT.steel);
      ball.position.y = 0.16;
      const boltL = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 6), MAT.steel);
      boltL.position.set(-0.24, 0.35, 0);
      const boltR = boltL.clone();
      boltR.position.x = 0.24;
      root.add(flange, cup, ball, boltL, boltR);
      tagPart(ball, '16 mm Chrome Steel Sphere', 'Rolls freely in 360° with zero trailing swivel scrub.');
      tagPart(cup, 'Brass Bearing Cup', 'Holds miniature recirculating steel balls under load.');
      addExplode(explodedParts, ball, 0, -0.14, 0);
      return { handled: true, explodedParts };
    }

    case 'wheel_hub_hex': {
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 6), MAT.brass);
      hex.position.y = 0.13;
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), MAT.brass);
      flange.position.y = 0.025;
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.28, 16), MAT.matteBlack);
      bore.position.y = 0.14;
      const screw1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8), MAT.steel);
      screw1.rotation.z = Math.PI / 2;
      screw1.position.set(0.16, 0.16, 0);
      root.add(flange, hex, bore, screw1);
      tagPart(hex, '12 mm AF Hex Body', 'Matches standard robotics wheel recesses cleanly.');
      tagPart(screw1, 'M3 Set Screw', 'Locks firmly against the flat face of the motor D-shaft.');
      return { handled: true, explodedParts };
    }

    case 'worm_gear': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.68), MAT.alDark);
      frame.position.y = 0.04;
      const wheel = buildSpurGearMesh({ teeth: 20, moduleSize: 0.036, thickness: 0.16, boreRadius: 0.06, spoked: false, material: MAT.bronze ?? MAT.brass });
      wheel.position.set(0.18, 0.44, 0);
      const wheelShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 16), MAT.steel);
      wheelShaft.rotation.x = Math.PI / 2;
      wheelShaft.position.set(0.18, 0.44, 0);
      const worm = new THREE.Group();
      const wormShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.96, 16), MAT.steel);
      wormShaft.rotation.z = Math.PI / 2;
      worm.add(wormShaft);
      for (let i = 0; i < 8; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 10, 20), MAT.steel);
        ring.rotation.y = Math.PI / 2 + 0.16;
        ring.position.x = -0.26 + i * 0.074;
        worm.add(ring);
      }
      worm.position.set(-0.18, 0.88, 0);
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.24), MAT.alBrushed);
      pillarL.position.set(-0.62, 0.48, 0);
      const pillarR = pillarL.clone();
      pillarR.position.x = 0.26;
      pillarR.scale.y = 0.58;
      pillarR.position.y = 0.3;
      root.add(frame, wheel, wheelShaft, worm, pillarL, pillarR);
      tagPart(worm, 'Helical Steel Worm Screw', 'Each full turn advances the bronze wheel by 1 tooth.');
      tagPart(wheel, '20T Bronze Driven Wheel', 'Self-locking 20:1 right-angle reduction resists gravity back-drive.');
      addExplode(explodedParts, worm, 0, 0.26, 0);
      return { handled: true, motorRotor: wheel, explodedParts };
    }

    case 'bevel_gear_pair': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.07, 0.72), MAT.alDark);
      base.position.y = 0.035;
      const coneA = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.22, 20), MAT.steel);
      coneA.rotation.z = -Math.PI / 2;
      coneA.position.set(-0.18, 0.44, 0);
      const shaftA = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 16), MAT.steel);
      shaftA.rotation.z = Math.PI / 2;
      shaftA.position.set(-0.34, 0.44, 0);
      const coneB = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 0.22, 20), MAT.brass);
      coneB.position.set(0.14, 0.72, 0);
      const shaftB = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 16), MAT.steel);
      shaftB.position.set(0.14, 0.88, 0);
      const teethA = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.04), MAT.alDark);
        rib.position.set(-0.18, 0.44 + Math.cos(ang) * 0.23, Math.sin(ang) * 0.23);
        rib.rotation.x = ang;
        rib.rotation.z = 0.68;
        teethA.add(rib);
      }
      root.add(base, coneA, shaftA, teethA, coneB, shaftB);
      tagPart(coneA, 'Input Miter Bevel Cone', 'Transfers power cleanly around an intersecting 90° corner.');
      tagPart(coneB, 'Output Brass Bevel Gear', '1:1 ratio preserves speed while redirecting shaft axis.');
      addExplode(explodedParts, coneB, 0, 0.24, 0);
      return { handled: true, motorRotor: coneA, explodedParts };
    }

    case 'planetary_gearbox': {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.36, 32, 1, true), MAT.alDark);
      shell.rotation.z = Math.PI / 2;
      shell.position.set(0, 0.5, 0);
      const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 32), MAT.alBrushed);
      backPlate.rotation.z = Math.PI / 2;
      backPlate.position.set(-0.19, 0.5, 0);
      const sun = buildSpurGearMesh({ teeth: 10, moduleSize: 0.025, thickness: 0.2, boreRadius: 0.05, spoked: false, material: MAT.brass });
      sun.rotation.y = Math.PI / 2;
      sun.position.set(0, 0.5, 0);
      const planets = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const p = buildSpurGearMesh({ teeth: 12, moduleSize: 0.025, thickness: 0.18, boreRadius: 0.036, spoked: false, material: MAT.steel });
        p.rotation.y = Math.PI / 2;
        p.position.set(0, 0.5 + Math.cos(ang) * 0.24, Math.sin(ang) * 0.24);
        planets.add(p);
      }
      const inShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 16), MAT.steel);
      inShaft.rotation.z = Math.PI / 2;
      inShaft.position.set(-0.34, 0.5, 0);
      const outShaft = inShaft.clone();
      outShaft.position.x = 0.26;
      const mountBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.56), MAT.matteBlack);
      mountBase.position.y = 0.04;
      root.add(mountBase, shell, backPlate, sun, planets, inShaft, outShaft);
      tagPart(sun, 'Central Brass Sun Gear', 'Input pinion drives 3 symmetric planets simultaneously.');
      tagPart(planets, '3-Planet Epicyclic Carrier', 'Shares load across 3 teeth meshes for high torque density.');
      addExplode(explodedParts, planets, 0.26, 0, 0);
      return { handled: true, motorRotor: planets, explodedParts };
    }

    case 'linear_actuator': {
      const motorCan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 20), MAT.alDark);
      motorCan.position.set(-0.66, 0.24, 0.22);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.92, 20), MAT.alBrushed);
      body.rotation.z = Math.PI / 2;
      body.position.set(-0.18, 0.24, 0);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.72, 18), MAT.steel);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0.56, 0.24, 0);
      const clevisL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 10, 18), MAT.alDark);
      clevisL.position.set(-0.74, 0.24, 0);
      const clevisR = clevisL.clone();
      clevisR.position.x = 0.94;
      const wires = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.1), MAT.yellow);
      wires.position.set(-0.78, 0.1, 0.28);
      root.add(motorCan, body, rod, clevisL, clevisR, wires);
      tagPart(body, 'Leadscrew Barrel Housing', 'Houses acme screw & internal end-stop limit switches.');
      tagPart(rod, '100 mm Stainless Pushrod', 'Extends linearly up to 150 N thrust when powered via H-bridge.');
      addExplode(explodedParts, rod, 0.32, 0, 0);
      return { handled: true, explodedParts };
    }

    case 'arm_link_aluminum': {
      const shape = new THREE.Shape();
      shape.moveTo(-0.62, -0.14);
      shape.lineTo(0.62, -0.14);
      shape.absarc(0.62, 0, 0.14, -Math.PI / 2, Math.PI / 2, false);
      shape.lineTo(-0.62, 0.14);
      shape.absarc(-0.62, 0, 0.14, Math.PI / 2, -Math.PI / 2, false);
      shape.closePath();
      for (const x of [-0.3, 0, 0.3]) {
        const hole = new THREE.Path();
        hole.moveTo(x - 0.1, -0.07);
        hole.lineTo(x + 0.1, -0.07);
        hole.lineTo(x, 0.07);
        hole.closePath();
        shape.holes.push(hole);
      }
      for (const x of [-0.62, 0.62]) {
        const bore = new THREE.Path();
        bore.absarc(x, 0, 0.055, 0, Math.PI * 2, true);
        shape.holes.push(bore);
      }
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012 });
      geo.rotateX(-Math.PI / 2);
      const beam = new THREE.Mesh(geo, MAT.alBrushed);
      beam.position.y = 0.02;
      root.add(beam);
      tagPart(beam, '120 mm Truss-Pocket Link', 'Lightweighted 6061-T6 aluminum manipulator arm beam.');
      return { handled: true, explodedParts };
    }

    case 'digital_caliper': {
      const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.05, 0.2), MAT.steel);
      scaleBeam.position.set(0, 0.05, -0.04);
      const fixedJaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.56), MAT.steel);
      fixedJaw.position.set(-0.85, 0.05, 0.18);
      const slideJaw = fixedJaw.clone();
      slideJaw.position.set(-0.18, 0.05, 0.18);
      const topJaw1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.26), MAT.steel);
      topJaw1.position.set(-0.86, 0.05, -0.2);
      const topJaw2 = topJaw1.clone();
      topJaw2.position.x = -0.22;
      const lcdTex = createLabelTexture('#a3b899', '#111611', '32.50 mm', 'ZERO  ABS', maxAniso);
      const sliderHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.12, 0.34),
        [MAT.matteBlack, MAT.matteBlack, new THREE.MeshStandardMaterial({ map: lcdTex, roughness: 0.25 }), MAT.matteBlack, MAT.matteBlack, MAT.matteBlack]
      );
      sliderHousing.position.set(-0.02, 0.09, -0.04);
      const thumbWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), MAT.yellow);
      thumbWheel.position.set(0.22, 0.06, 0.16);
      root.add(scaleBeam, fixedJaw, slideJaw, topJaw1, topJaw2, sliderHousing, thumbWheel);
      tagPart(sliderHousing, 'Capacitive LCD Readout (±0.02 mm)', 'Displays exact OD, ID, step, and depth measurements.');
      tagPart(fixedJaw, 'Hardened Measuring Jaws', 'Verify actual wheel radii and 6 mm shaft flats.');
      addExplode(explodedParts, sliderHousing, 0.22, 0.08, 0);
      return { handled: true, explodedParts };
    }

    case 'threaded_rod_kit': {
      const rods = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const z = -0.22 + i * 0.145;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.38, 12), MAT.steel);
        rod.rotation.z = Math.PI / 2;
        rod.position.set(0, 0.08, z);
        for (const nx of [-0.52, 0.52]) {
          const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.055, 6), MAT.steel);
          nut.rotation.z = Math.PI / 2;
          nut.position.set(nx, 0.08, z);
          const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 16), MAT.brass);
          washer.rotation.z = Math.PI / 2;
          washer.position.set(nx + (nx < 0 ? 0.04 : -0.04), 0.08, z);
          rods.add(nut, washer);
        }
        rods.add(rod);
      }
      root.add(rods);
      tagPart(rods, 'M4 All-Thread Rods & Nyloc Kit', '304 stainless tie rods for multi-deck structural preload.');
      return { handled: true, explodedParts };
    }

    case 'continuous_servo': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.36), MAT.matteBlack);
      body.position.y = 0.28;
      const ears = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.36), MAT.matteBlack);
      ears.position.y = 0.44;
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 20), MAT.alDark);
      boss.position.set(0.18, 0.6, 0);
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.045, 24), MAT.yellow);
      horn.position.set(0.18, 0.67, 0);
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.12), MAT.cyan);
      cable.position.set(-0.44, 0.12, 0);
      root.add(body, ears, boss, horn, cable);
      tagPart(horn, '360° Velocity Output Wheel', '1500 µs stops; 1000/2000 µs drives full CW/CCW.');
      tagPart(body, 'Continuous Servo Gearbox', 'Direct PWM wheel drive with zero external H-bridge.');
      addExplode(explodedParts, horn, 0, 0.22, 0);
      return { handled: true, motorRotor: horn, explodedParts };
    }

    // === 6 NEW MODULE 06 DRIVERS, SENSORS, POWER & CONTROL MODELS ===
    case 'tb6612fng_driver': {
      const pcbTex = createModulePcbTexture(
        {
          title: 'TB6612FNG',
          subtitle: 'DUAL MOSFET 1.2A',
          pins: ['VM', 'VCC', 'GND', 'PWMA', 'AO1', 'AO2'],
          baseColor: '#8e1b29',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.06, 0.68),
        [MAT.pcbBlack, MAT.pcbBlack, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbBlack, MAT.pcbBlack, MAT.pcbBlack]
      );
      pcb.position.y = 0.09;
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.24), MAT.matteBlack);
      chip.position.set(0, 0.145, 0);
      const pins = new THREE.Group();
      for (const z of [-0.28, 0.28]) {
        for (let i = 0; i < 6; i++) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.1, 0.032), MAT.steel);
          p.position.set(-0.3 + i * 0.12, 0.05, z);
          pins.add(p);
        }
      }
      root.add(pcb, chip, pins);
      tagPart(chip, 'TB6612FNG MOSFET Stage', 'Only 0.2 V drop vs ~2.0 V on bipolar L298N drivers.');
      return { handled: true, explodedParts };
    }

    case 'pca9685_servo_driver': {
      const pcbTex = createModulePcbTexture(
        {
          title: 'PCA9685 16CH',
          subtitle: 'I2C PWM 0x40',
          pins: ['VCC', 'GND', 'SDA', 'SCL'],
          baseColor: '#164d8c',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.06, 0.78),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.4 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      pcb.position.y = 0.09;
      const term = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.22), MAT.pcbGreen);
      term.position.set(0, 0.22, -0.24);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16), MAT.alDark);
      cap.position.set(-0.46, 0.24, -0.18);
      const headerBank = new THREE.Group();
      for (let i = 0; i < 12; i++) {
        for (let r = 0; r < 3; r++) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.14, 0.025), MAT.brass);
          p.position.set(-0.55 + i * 0.1, 0.19, 0.04 + r * 0.11);
          headerBank.add(p);
        }
      }
      root.add(pcb, term, cap, headerBank);
      tagPart(headerBank, '16-Channel Servo Header Bank', 'Drives up to 16 servos over just 2 I2C wires.');
      tagPart(term, 'External Servo Power Rail', 'Feeds high-current 5–6V without stressing MCU regulators.');
      return { handled: true, explodedParts };
    }

    case 'mpu6050_imu': {
      const pcbTex = createModulePcbTexture(
        {
          title: 'MPU-6050 IMU',
          subtitle: '6-AXIS GY-521',
          pins: ['VCC', 'GND', 'SCL', 'SDA'],
          baseColor: '#1a5a96',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.05, 0.56),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.4 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      pcb.position.y = 0.08;
      const mems = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), MAT.matteBlack);
      mems.position.set(0.04, 0.125, -0.04);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.04), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.8 }));
      led.position.set(-0.22, 0.12, -0.14);
      const hdr = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.1, 0.028), MAT.brass);
        p.position.set(-0.25 + i * 0.1, 0.04, 0.22);
        hdr.add(p);
      }
      root.add(pcb, mems, led, hdr);
      tagPart(mems, 'MEMS 3-Axis Accel + 3-Axis Gyro', 'Reports tilt angle and yaw rate over I2C 0x68.');
      return { handled: true, explodedParts };
    }

    case 'relay_module_5v': {
      const pcbTex = createModulePcbTexture(
        {
          title: '5V RELAY 10A',
          subtitle: 'OPTO ISOLATED',
          pins: ['VCC', 'GND', 'IN'],
          baseColor: '#1d5f3e',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.24, 0.06, 0.72),
        [MAT.pcbGreen, MAT.pcbGreen, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbGreen, MAT.pcbGreen, MAT.pcbGreen]
      );
      pcb.position.y = 0.08;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.46), MAT.cyan);
      cube.position.set(0.06, 0.32, 0);
      const screwBlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.56), MAT.pcbGreen);
      screwBlock.position.set(0.48, 0.24, 0);
      const opto = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), MAT.matteBlack);
      opto.position.set(-0.34, 0.15, 0.06);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 }));
      led.position.set(-0.36, 0.13, -0.18);
      root.add(pcb, cube, screwBlock, opto, led);
      tagPart(cube, '5V Electromagnetic Relay Cube', 'Switches high-current loads safely isolated from MCU GPIO.');
      tagPart(screwBlock, 'NO / COM / NC Terminals', 'Normally Open, Common, and Normally Closed load contacts.');
      addExplode(explodedParts, cube, 0, 0.28, 0);
      return { handled: true, explodedParts };
    }

    case 'boost_converter': {
      const pcbTex = createModulePcbTexture(
        {
          title: 'MT3608 BOOST',
          subtitle: 'STEP-UP 2-28V',
          pins: ['IN+', 'IN-', 'OUT+', 'OUT-'],
          baseColor: '#1b4785',
        },
        maxAniso
      );
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.04, 0.06, 0.6),
        [MAT.pcbBlue, MAT.pcbBlue, new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.42 }), MAT.pcbBlue, MAT.pcbBlue, MAT.pcbBlue]
      );
      pcb.position.y = 0.08;
      const coil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), MAT.matteBlack);
      coil.position.set(-0.18, 0.22, -0.02);
      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), MAT.cyan);
      pot.position.set(0.2, 0.21, -0.14);
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 12), MAT.brass);
      screw.position.set(0.2, 0.32, -0.14);
      const diode = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.1), MAT.alDark);
      diode.position.set(0.04, 0.14, 0.18);
      root.add(pcb, coil, pot, screw, diode);
      tagPart(coil, 'Step-Up Inductor Coil', 'Stores energy briefly to elevate voltage above VIN.');
      tagPart(pot, 'Adjustable Output Trimpot', 'Always verify output on a multimeter before connecting logic.');
      return { handled: true, explodedParts };
    }

    case 'keypad_4x4': {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#1f2329';
      ctx.fillRect(0, 0, 512, 512);
      const keys = [
        ['1', '2', '3', 'A'],
        ['4', '5', '6', 'B'],
        ['7', '8', '9', 'C'],
        ['*', '0', '#', 'D'],
      ];
      for (let r = 0; r < 4; r++) {
        for (let col = 0; col < 4; col++) {
          const x = 32 + col * 116;
          const y = 32 + r * 116;
          ctx.fillStyle = col === 3 ? '#0284c7' : '#30363f';
          ctx.fillRect(x, y, 96, 96);
          ctx.strokeStyle = '#9ca3af';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, 96, 96);
          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 48px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(keys[r][col], x + 48, y + 50);
        }
      }
      const kpTex = new THREE.CanvasTexture(c);
      kpTex.colorSpace = THREE.SRGBColorSpace;
      kpTex.anisotropy = maxAniso;
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(1.26, 0.08, 1.26),
        [MAT.matteBlack, MAT.matteBlack, new THREE.MeshStandardMaterial({ map: kpTex, roughness: 0.48 }), MAT.matteBlack, MAT.matteBlack, MAT.matteBlack]
      );
      pad.position.y = 0.06;
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.34), MAT.matteBlack);
      ribbon.position.set(0, 0.03, 0.78);
      root.add(pad, ribbon);
      tagPart(pad, '4×4 Matrix Membrane Keypad', 'Reads 16 keys cleanly using just 8 GPIO pins (4R × 4C).');
      return { handled: true, explodedParts };
    }

    default:
      return { handled: false, explodedParts };
  }
}
