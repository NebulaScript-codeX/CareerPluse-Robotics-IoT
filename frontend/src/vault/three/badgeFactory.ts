import * as THREE from 'three';
import {
  createBadgeMaterialSet,
  type BadgeMaterialSet,
  type FinishMode,
} from './materials';

export interface AnimatedPart {
  object: THREE.Object3D;
  kind: 'spinY' | 'spinZ' | 'pulseWave' | 'bob' | 'orbit' | 'glowPulse' | 'sweepY';
  speed: number;
  phase?: number;
  amp?: number;
  baseScale?: number;
  baseY?: number;
}

export interface ExplodablePart {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

export interface BuiltBadgeModel {
  group: THREE.Group;
  animatedParts: AnimatedPart[];
  explodableParts: ExplodablePart[];
  dispose: () => void;
}

function registerExplodable(
  explodable: ExplodablePart[],
  object: THREE.Object3D,
  dx: number,
  dy: number,
  dz: number,
) {
  explodable.push({
    object,
    basePos: object.position.clone(),
    offset: new THREE.Vector3(dx, dy, dz),
  });
}

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function makePolygonShape(sides: number, radius: number, rotOffset = 0): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < sides; i++) {
    const a = rotOffset + (i / sides) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function makeGearShape(teeth: number, outerR: number, innerR: number, holeR = 0): THREE.Shape {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.45;
    const a3 = a0 + step * 0.67;
    if (i === 0) s.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    else s.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    s.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    s.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    s.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  s.closePath();
  if (holeR > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  return s;
}

function makeShieldShape(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, h * 0.56);
  s.lineTo(w * 0.48, h * 0.34);
  s.lineTo(w * 0.44, -h * 0.14);
  s.quadraticCurveTo(w * 0.32, -h * 0.44, 0, -h * 0.58);
  s.quadraticCurveTo(-w * 0.32, -h * 0.44, -w * 0.44, -h * 0.14);
  s.lineTo(-w * 0.48, h * 0.34);
  s.closePath();
  return s;
}

function extrudeCentered(shape: THREE.Shape, depth: number, bevel = 0.045): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

function makeTube(
  points: [number, number, number][],
  radius: number,
  mat: THREE.Material,
  tubularSegs = 28,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, 10, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function tagShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function buildFirstCircuit(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Beveled PCB plate
  const pcb = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(2.1, 1.5, 0.14), 0.12, 0.03), mats.pcb);
  root.add(pcb);

  // Brass corner mounting collar
  const frame = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(2.26, 1.66, 0.18), 0.08, 0.035), mats.charcoal);
  frame.position.z = -0.09;
  root.add(frame);
  registerExplodable(expl, frame, 0, 0, -0.35);

  // Gold edge connector fingers
  for (let i = -3; i <= 3; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.06), mats.brass);
    pin.position.set(i * 0.22, -0.78, 0.01);
    root.add(pin);
  }

  // Completed luminous yellow circuit loop
  const trace = makeTube(
    [
      [-0.78, -0.35, 0.1],
      [-0.78, 0.35, 0.1],
      [-0.1, 0.35, 0.1],
      [0.12, 0.12, 0.1],
      [0.62, 0.12, 0.1],
      [0.62, -0.35, 0.1],
      [-0.3, -0.35, 0.1],
    ],
    0.038,
    mats.signalWire,
    48,
  );
  root.add(trace);
  registerExplodable(expl, trace, 0, 0, 0.28);

  // Resistor body + brass leads
  const resistor = new THREE.Group();
  const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.46, 18), mats.copper);
  rBody.rotation.z = Math.PI / 2;
  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.06, 18), mats.charcoal);
  band1.rotation.z = Math.PI / 2;
  band1.position.x = -0.11;
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.06, 18), mats.accent);
  band2.rotation.z = Math.PI / 2;
  band2.position.x = 0.08;
  resistor.add(rBody, band1, band2);
  resistor.position.set(-0.42, 0.35, 0.2);
  root.add(resistor);
  registerExplodable(expl, resistor, -0.15, 0.22, 0.42);

  // Glowing LED dome assembly
  const led = new THREE.Group();
  const ledBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.12, 24), mats.titanium);
  ledBase.rotation.x = Math.PI / 2;
  const ledCore = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 20), mats.accent);
  ledCore.rotation.x = Math.PI / 2;
  ledCore.position.z = 0.14;
  const ledDome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.65), mats.glass);
  ledDome.rotation.x = Math.PI / 2;
  ledDome.position.z = 0.2;
  led.add(ledBase, ledCore, ledDome);
  led.position.set(0.42, 0.12, 0.14);
  root.add(led);
  registerExplodable(expl, led, 0.2, 0.15, 0.55);
  anim.push({ object: ledCore, kind: 'glowPulse', speed: 2.2, phase: 0 });

  // Two cylindrical electrolytic capacitors
  for (let i = 0; i < 2; i++) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 18), mats.titanium);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(-0.62 + i * 0.28, -0.12, 0.2);
    root.add(cap);
  }
}

function buildCircuitMaster(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Lower octagonal FR-4 layer
  const base = new THREE.Mesh(extrudeCentered(makePolygonShape(8, 1.18, Math.PI / 8), 0.1, 0.04), mats.pcbDark);
  base.position.z = -0.22;
  root.add(base);
  registerExplodable(expl, base, 0, 0, -0.5);

  // Brass mid-plane bus ring
  const midRing = new THREE.Mesh(extrudeCentered(makePolygonShape(8, 1.0, Math.PI / 8), 0.06, 0.03), mats.brass);
  midRing.position.z = -0.02;
  root.add(midRing);

  // Upper PCB layer
  const top = new THREE.Mesh(extrudeCentered(makePolygonShape(8, 0.88, Math.PI / 8), 0.09, 0.03), mats.pcb);
  top.position.z = 0.16;
  root.add(top);
  registerExplodable(expl, top, 0, 0, 0.32);

  // Instanced gold-plated vias around outer layer
  const viaGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.52, 10);
  const vias = new THREE.InstancedMesh(viaGeo, mats.brass, 24);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 0.96, Math.sin(a) * 0.96, -0.04);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    vias.setMatrixAt(i, dummy.matrix);
  }
  vias.computeBoundingSphere();
  root.add(vias);

  // Central QFP processor
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.16), mats.ceramic);
  chip.position.z = 0.3;
  const dieCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), mats.accent);
  dieCap.position.z = 0.4;
  root.add(chip, dieCap);
  registerExplodable(expl, chip, 0, 0, 0.65);
  registerExplodable(expl, dieCap, 0, 0, 0.9);

  // Toroidal copper inductor coil
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 14, 32), mats.copper);
  coil.position.set(0.55, 0.55, 0.3);
  root.add(coil);
  anim.push({ object: coil, kind: 'spinZ', speed: 0.7 });

  // Illuminated bus arcs
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bus = makeTube(
      [
        [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.29],
        [Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0.24],
        [Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.08],
      ],
      0.025,
      mats.signalWire,
      16,
    );
    root.add(bus);
  }
}

function buildElectronicsVirtuoso(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Architectural shield backplate
  const shield = new THREE.Mesh(extrudeCentered(makeShieldShape(1.9, 2.05), 0.14, 0.05), mats.charcoal);
  shield.position.z = -0.18;
  root.add(shield);
  registerExplodable(expl, shield, 0, 0, -0.45);

  // Anodized heatsink fin array
  const finGroup = new THREE.Group();
  for (let i = -4; i <= 4; i++) {
    const h = 1.25 - Math.abs(i) * 0.08;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.085, h, 0.28), mats.titanium);
    fin.position.set(i * 0.16, 0.04, 0.06);
    finGroup.add(fin);
  }
  root.add(finGroup);
  registerExplodable(expl, finGroup, 0, 0, 0.25);

  // Dual copper heat pipes looping around core
  const pipeL = makeTube(
    [[-0.36, -0.68, 0.12], [-0.45, 0.05, 0.28], [-0.25, 0.65, 0.26]],
    0.055,
    mats.copper,
    22,
  );
  const pipeR = makeTube(
    [[0.36, -0.68, 0.12], [0.45, 0.05, 0.28], [0.25, 0.65, 0.26]],
    0.055,
    mats.copper,
    22,
  );
  root.add(pipeL, pipeR);

  // Floating brass precision oscillator ring + crystal core
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 16, 40), mats.brass);
  ring.position.z = 0.34;
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.accent);
  core.position.z = 0.34;
  root.add(ring, core);
  registerExplodable(expl, ring, 0, 0, 0.62);
  registerExplodable(expl, core, 0, 0, 0.85);
  anim.push({ object: ring, kind: 'spinZ', speed: 0.45 });
  anim.push({ object: core, kind: 'spinY', speed: 1.1 });
}

function buildRobotBuilder(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Cranial titanium shell
  const head = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.52, 1.24, 0.28), 0.72, 0.08), mats.titanium);
  root.add(head);

  // Recessed dark visor slot
  const visor = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.24, 0.46, 0.12), 0.12, 0.025), mats.charcoal);
  visor.position.set(0, 0.1, 0.42);
  root.add(visor);
  registerExplodable(expl, visor, 0, 0, 0.35);

  // Twin optical lenses
  for (const dir of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 14, 28), mats.brass);
    bezel.position.set(dir * 0.32, 0.1, 0.5);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 22), mats.accent);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(dir * 0.32, 0.1, 0.5);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.glass);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(dir * 0.32, 0.1, 0.52);
    root.add(bezel, lens, glass);
    anim.push({ object: lens, kind: 'glowPulse', speed: 1.8, phase: dir * 0.5 });
  }

  // Articulated jaw grille plate
  const jaw = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(0.98, 0.34, 0.08), 0.26, 0.04), mats.charcoal);
  jaw.position.set(0, -0.58, 0.1);
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.05), mats.titanium);
    rib.position.set(i * 0.16, 0, 0.16);
    jaw.add(rib);
  }
  root.add(jaw);
  registerExplodable(expl, jaw, 0, -0.35, 0.15);

  // Brass ear-servo hubs
  for (const dir of [-1, 1]) {
    const servo = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 24), mats.brass);
    servo.rotation.z = Math.PI / 2;
    servo.position.set(dir * 0.9, 0.02, 0);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 16), mats.charcoal);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(dir * 0.92, 0.02, 0);
    root.add(servo, cap);
    registerExplodable(expl, servo, dir * 0.35, 0, 0);
  }

  // Antenna mast + beacon
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.48, 12), mats.chrome);
  mast.position.set(0.45, 0.88, -0.05);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), mats.accent);
  tip.position.set(0.45, 1.15, -0.05);
  root.add(mast, tip);
  anim.push({ object: tip, kind: 'glowPulse', speed: 2.8, phase: 0.7 });
}

function buildMotionEngineer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Structural mounting yoke
  const yoke = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(2.2, 1.6, 0.35), 0.14, 0.04), mats.charcoal);
  yoke.position.z = -0.22;
  root.add(yoke);
  registerExplodable(expl, yoke, 0, 0, -0.5);

  // Main drive gear (brass)
  const g1 = new THREE.Mesh(extrudeCentered(makeGearShape(12, 0.66, 0.52, 0.18), 0.2, 0.02), mats.brass);
  g1.position.set(-0.28, -0.06, 0.08);
  const hub1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 18), mats.chrome);
  hub1.rotation.x = Math.PI / 2;
  hub1.position.set(-0.28, -0.06, 0.1);
  root.add(g1, hub1);
  anim.push({ object: g1, kind: 'spinZ', speed: 0.6 });
  registerExplodable(expl, g1, -0.2, 0, 0.35);

  // Counter-meshed pinion gear (titanium)
  const g2 = new THREE.Mesh(extrudeCentered(makeGearShape(9, 0.44, 0.33, 0.11), 0.22, 0.02), mats.titanium);
  g2.position.set(0.58, 0.36, 0.1);
  const hub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.36, 16), mats.accent);
  hub2.rotation.x = Math.PI / 2;
  hub2.position.set(0.58, 0.36, 0.12);
  root.add(g2, hub2);
  anim.push({ object: g2, kind: 'spinZ', speed: -0.8 });
  registerExplodable(expl, g2, 0.25, 0.2, 0.48);

  // Lower idler gear (copper)
  const g3 = new THREE.Mesh(extrudeCentered(makeGearShape(8, 0.36, 0.27, 0.1), 0.18, 0.02), mats.copper);
  g3.position.set(0.56, -0.42, 0.06);
  root.add(g3);
  anim.push({ object: g3, kind: 'spinZ', speed: -0.9 });
  registerExplodable(expl, g3, 0.25, -0.2, 0.3);

  // Horizontal actuator rail + piston
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 14), mats.chrome);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(0, -0.78, 0.18);
  root.add(rail);
}

function buildRoboticsSpecialist(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Hexagonal rotary turret base
  const base = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.92), 0.22, 0.05), mats.charcoal);
  base.rotation.x = Math.PI / 2;
  base.position.y = -0.82;
  root.add(base);
  registerExplodable(expl, base, 0, -0.3, 0);

  // Articulated arm assembly that sways subtly
  const armPivot = new THREE.Group();
  armPivot.position.set(0, -0.68, 0);
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.32, 24), mats.titanium);
  armPivot.add(waist);

  const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.28), mats.brass);
  lowerArm.position.set(-0.18, 0.45, 0);
  lowerArm.rotation.z = 0.28;
  armPivot.add(lowerArm);

  const shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 20), mats.charcoal);
  shoulderJoint.rotation.x = Math.PI / 2;
  shoulderJoint.position.set(-0.02, 0.08, 0);
  armPivot.add(shoulderJoint);

  const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.36, 20), mats.accent);
  elbowJoint.rotation.x = Math.PI / 2;
  elbowJoint.position.set(-0.34, 0.88, 0);
  armPivot.add(elbowJoint);

  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.22), mats.titanium);
  forearm.position.set(0.12, 1.02, 0);
  forearm.rotation.z = 0.22;
  armPivot.add(forearm);

  // Hydraulic hose
  armPivot.add(
    makeTube(
      [[-0.25, 0.15, 0.2], [-0.52, 0.65, 0.2], [-0.15, 1.15, 0.16]],
      0.032,
      mats.copper,
      18,
    ),
  );

  // Dual-jaw gripper
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 16), mats.charcoal);
  wrist.rotation.z = Math.PI / 2;
  wrist.position.set(0.62, 1.12, 0);
  const jawTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.16), mats.chrome);
  jawTop.position.set(0.8, 1.24, 0);
  jawTop.rotation.z = -0.2;
  const jawBot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.16), mats.chrome);
  jawBot.position.set(0.8, 1.0, 0);
  jawBot.rotation.z = 0.2;
  armPivot.add(wrist, jawTop, jawBot);

  root.add(armPivot);
  registerExplodable(expl, armPivot, 0, 0.25, 0);
  anim.push({ object: armPivot, kind: 'sweepY', speed: 0.75, amp: 0.35 });
}

function buildSensorSpecialist(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Carrier PCB board
  const board = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(2.1, 1.08, 0.12), 0.12, 0.03), mats.pcb);
  root.add(board);
  registerExplodable(expl, board, 0, 0, -0.32);

  // Four brass standoffs
  for (const sx of [-0.88, 0.88]) {
    for (const sy of [-0.38, 0.38]) {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 6), mats.brass);
      nut.rotation.x = Math.PI / 2;
      nut.position.set(sx, sy, 0.06);
      root.add(nut);
    }
  }

  // Dual ultrasonic transducers
  for (const dir of [-1, 1]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.42, 28), mats.chrome);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(dir * 0.52, 0, 0.24);
    const meshCore = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.44, 24), mats.charcoal);
    meshCore.rotation.x = Math.PI / 2;
    meshCore.position.set(dir * 0.52, 0, 0.25);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 12, 24), mats.brass);
    innerRing.position.set(dir * 0.52, 0, 0.47);
    root.add(barrel, meshCore, innerRing);
    registerExplodable(expl, barrel, dir * 0.15, 0, 0.3);
  }

  // Center crystal oscillator
  const xtal = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(0.28, 0.14, 0.07), 0.16, 0.02), mats.titanium);
  xtal.position.set(0, 0.25, 0.12);
  root.add(xtal);

  // Three expanding acoustic scan wave rings
  for (let i = 0; i < 3; i++) {
    const wave = new THREE.Mesh(new THREE.TorusGeometry(0.55 + i * 0.24, 0.024, 12, 48), mats.signalWire);
    wave.position.set(0, 0, 0.65 + i * 0.24);
    root.add(wave);
    anim.push({ object: wave, kind: 'pulseWave', speed: 1.5, phase: i * 1.1, baseScale: 1 });
  }
}

function buildEmbeddedCoder(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Square ceramic QFP body
  const body = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.42, 1.42, 0.12), 0.24, 0.04), mats.ceramic);
  root.add(body);

  // Gull-wing lead pins on all 4 sides via InstancedMesh (32 pins)
  const pinGeo = new THREE.BoxGeometry(0.065, 0.34, 0.06);
  const pins = new THREE.InstancedMesh(pinGeo, mats.chrome, 32);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 8; i++) {
      const offset = -0.52 + i * 0.148;
      dummy.rotation.set(0, 0, side * (Math.PI / 2));
      if (side === 0) dummy.position.set(offset, 0.86, -0.02);
      if (side === 1) dummy.position.set(-0.86, offset, -0.02);
      if (side === 2) dummy.position.set(offset, -0.86, -0.02);
      if (side === 3) dummy.position.set(0.86, offset, -0.02);
      dummy.updateMatrix();
      pins.setMatrixAt(idx++, dummy.matrix);
    }
  }
  pins.computeBoundingSphere();
  root.add(pins);

  // Recessed brass die collar
  const collar = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(0.98, 0.98, 0.08), 0.08, 0.02), mats.brass);
  collar.position.z = 0.15;
  root.add(collar);
  registerExplodable(expl, collar, 0, 0, 0.3);

  // Glowing code-matrix silicon die
  const die = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.05), mats.codeScreen);
  die.position.z = 0.19;
  root.add(die);
  registerExplodable(expl, die, 0, 0, 0.56);
  anim.push({ object: die, kind: 'glowPulse', speed: 1.6, phase: 0 });

  // Gold pin-1 orientation dot
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 16), mats.accent);
  dot.rotation.x = Math.PI / 2;
  dot.position.set(-0.54, 0.54, 0.16);
  root.add(dot);
}

function buildMicrocontrollerMaster(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Aluminum protective shroud frame
  const shroud = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(2.15, 1.38, 0.18), 0.14, 0.04), mats.titanium);
  shroud.position.z = -0.14;
  root.add(shroud);
  registerExplodable(expl, shroud, 0, 0, -0.38);

  // Dark multi-bus MCU board
  const board = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.94, 1.18, 0.12), 0.1, 0.025), mats.pcbDark);
  root.add(board);

  // Dual rows of gold header pins
  const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8);
  const headers = new THREE.InstancedMesh(pinGeo, mats.brass, 24);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (const rowY of [-0.46, 0.46]) {
    for (let i = 0; i < 12; i++) {
      dummy.position.set(-0.76 + i * 0.138, rowY, 0.16);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      headers.setMatrixAt(idx++, dummy.matrix);
    }
  }
  headers.computeBoundingSphere();
  root.add(headers);

  // RF shield & BGA main core
  const rfCan = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(0.68, 0.62, 0.06), 0.16, 0.02), mats.chrome);
  rfCan.position.set(-0.22, 0, 0.15);
  const bga = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.18), mats.ceramic);
  bga.position.set(0.46, 0, 0.15);
  const bgaCore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.05), mats.accent);
  bgaCore.position.set(0.46, 0, 0.25);
  root.add(rfCan, bga, bgaCore);
  registerExplodable(expl, rfCan, -0.15, 0, 0.45);
  registerExplodable(expl, bga, 0.15, 0, 0.45);
  anim.push({ object: bgaCore, kind: 'glowPulse', speed: 2.0, phase: 0.4 });

  // USB-C metal shell on left edge
  const usb = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(0.32, 0.42, 0.08), 0.18, 0.02), mats.chrome);
  usb.position.set(-0.98, 0, 0.12);
  root.add(usb);
}

function buildIoTPioneer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Translucent inner core sphere
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.76, 32, 24), mats.charcoal);
  root.add(core);

  // Wireframe geodesic shell
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.84, 2), new THREE.MeshBasicMaterial({
    color: mats.brass.color,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  }));
  root.add(wire);
  anim.push({ object: wire, kind: 'spinY', speed: 0.3 });

  // Two tilted orbital signal rings
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.032, 12, 56), mats.titanium);
  ring1.rotation.x = 0.65;
  ring1.rotation.y = 0.35;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.026, 12, 56), mats.signalWire);
  ring2.rotation.x = -0.52;
  ring2.rotation.z = 0.48;
  root.add(ring1, ring2);
  registerExplodable(expl, ring1, 0, 0.25, 0);
  registerExplodable(expl, ring2, 0, -0.25, 0);
  anim.push({ object: ring1, kind: 'spinZ', speed: 0.45 });
  anim.push({ object: ring2, kind: 'spinY', speed: -0.55 });

  // Glowing network node spheres mounted on sphere surface
  const nodeDirs = [
    [0.82, 0.22, 0.28],
    [-0.78, 0.35, 0.22],
    [0.12, 0.8, 0.34],
    [0.2, -0.78, 0.34],
    [-0.32, -0.2, 0.8],
    [0.35, 0.15, -0.78],
  ];
  const nodeMeshes: THREE.Mesh[] = [];
  for (const [x, y, z] of nodeDirs) {
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), mats.accent);
    node.position.set(x, y, z);
    root.add(node);
    nodeMeshes.push(node);
  }
  anim.push({ object: nodeMeshes[0], kind: 'glowPulse', speed: 2.3, phase: 0 });
}

function buildConnectedSystemsEngineer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Central hexagonal gateway prism
  const hub = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.56), 0.34, 0.05), mats.charcoal);
  const hubTrim = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.4), 0.08, 0.025), mats.brass);
  hubTrim.position.z = 0.21;
  const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 20), mats.accent);
  hubCore.rotation.x = Math.PI / 2;
  hubCore.position.z = 0.25;
  root.add(hub, hubTrim, hubCore);
  anim.push({ object: hubCore, kind: 'glowPulse', speed: 1.9, phase: 0 });

  // Outer rotating link ring
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.028, 12, 56), mats.titanium);
  root.add(orbitRing);
  anim.push({ object: orbitRing, kind: 'spinZ', speed: 0.38 });

  // 3 connected satellite device nodes + signal conduits
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const sx = Math.cos(a) * 1.06;
    const sy = Math.sin(a) * 1.06;

    const conduit = makeTube(
      [[Math.cos(a) * 0.48, Math.sin(a) * 0.48, 0], [sx * 0.85, sy * 0.85, 0.14], [sx, sy, 0]],
      0.036,
      mats.signalWire,
      18,
    );
    root.add(conduit);

    const sat = new THREE.Group();
    const box = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(0.46, 0.46, 0.08), 0.24, 0.03), mats.titanium);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.06), mats.pcbDark);
    screen.position.z = 0.13;
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), mats.accent);
    led.position.set(0, 0, 0.18);
    sat.add(box, screen, led);
    sat.position.set(sx, sy, 0);
    root.add(sat);
    registerExplodable(expl, sat, Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.25);
    anim.push({ object: sat, kind: 'bob', speed: 1.5, phase: i * 1.3, amp: 0.06, baseY: sy });
  }
}

function buildSmartAutomationExpert(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Architectural chamfered wall controller plate
  const plate = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.9, 1.9, 0.28), 0.14, 0.05), mats.titanium);
  plate.position.z = -0.14;
  root.add(plate);
  registerExplodable(expl, plate, 0, 0, -0.35);

  // Rotary knurled aluminum dial bezel
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 20, 48), mats.charcoal);
  bezel.position.z = 0.08;
  root.add(bezel);
  anim.push({ object: bezel, kind: 'spinZ', speed: 0.28 });

  // Precision brass index collar
  const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.025, 12, 48), mats.brass);
  brassCollar.position.z = 0.16;
  root.add(brassCollar);

  // Circular smart display face
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 48), mats.dialFace);
  dial.rotation.x = Math.PI / 2;
  dial.position.z = 0.12;
  root.add(dial);
  registerExplodable(expl, dial, 0, 0, 0.35);

  // Optical glass cover lens
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.06, 48), mats.glass);
  cover.rotation.x = Math.PI / 2;
  cover.position.z = 0.2;
  root.add(cover);
  registerExplodable(expl, cover, 0, 0, 0.62);

  // Four corner tactile switches
  for (const sx of [-0.68, 0.68]) {
    for (const sy of [-0.68, 0.68]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.1, 16), mats.brass);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(sx, sy, 0.02);
      root.add(btn);
    }
  }
}

function buildRosExplorer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Hexagonal titanium outer shield
  const frame = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 1.18), 0.16, 0.05), mats.charcoal);
  frame.position.z = -0.16;
  root.add(frame);
  registerExplodable(expl, frame, 0, 0, -0.38);

  // Rotating brass precision collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.042, 16, 48), mats.brass);
  collar.position.z = 0.02;
  root.add(collar);
  anim.push({ object: collar, kind: 'spinZ', speed: 0.42 });

  // Iconic 9-node ROS matrix (3x3)
  const spacing = 0.44;
  const nodesGroup = new THREE.Group();
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      const isCenter = row === 0 && col === 0;
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(isCenter ? 0.16 : 0.125, 22, 18),
        isCenter ? mats.accent : mats.chrome,
      );
      node.position.set(col * spacing, row * spacing, 0.16);
      nodesGroup.add(node);
    }
  }

  // Connecting precision steel grid rods
  for (let i = -1; i <= 1; i++) {
    const hRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, spacing * 2, 10), mats.titanium);
    hRod.rotation.z = Math.PI / 2;
    hRod.position.set(0, i * spacing, 0.16);
    const vRod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, spacing * 2, 10), mats.titanium);
    vRod.position.set(i * spacing, 0, 0.16);
    nodesGroup.add(hRod, vRod);
  }
  root.add(nodesGroup);
  registerExplodable(expl, nodesGroup, 0, 0, 0.45);
}

function buildAiEngineer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // NPU dark substrate
  const substrate = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.9, 1.9, 0.14), 0.12, 0.03), mats.pcbDark);
  root.add(substrate);

  // Diamond-cut brass heat spreader frame
  const spreader = new THREE.Mesh(extrudeCentered(makePolygonShape(4, 0.96, 0), 0.14, 0.04), mats.brass);
  spreader.position.z = 0.14;
  root.add(spreader);
  registerExplodable(expl, spreader, 0, 0, 0.35);

  // Stacked HBM memory dies around central NPU
  for (const [x, y] of [[-0.58, 0], [0.58, 0], [0, -0.58], [0, 0.58]]) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), mats.titanium);
    stack.position.set(x, y, 0.16);
    root.add(stack);
    registerExplodable(expl, stack, x * 0.35, y * 0.35, 0.4);
  }

  // Central neural core icosahedron
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), mats.accent);
  core.position.z = 0.36;
  root.add(core);
  registerExplodable(expl, core, 0, 0, 0.72);
  anim.push({ object: core, kind: 'spinY', speed: 0.95 });

  // Synaptic curved buses
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    root.add(
      makeTube(
        [
          [Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.32],
          [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.22],
          [Math.cos(a) * 0.94, Math.sin(a) * 0.94, 0.1],
        ],
        0.025,
        mats.signalWire,
        16,
      ),
    );
  }
}

function buildDigitalTwinArchitect(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Physical solid engineering twin (left)
  const solidGroup = new THREE.Group();
  const sOct = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), mats.titanium);
  const sCollar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 14, 32), mats.brass);
  sCollar.rotation.x = Math.PI / 2;
  solidGroup.add(sOct, sCollar);
  solidGroup.position.set(-0.68, 0, 0);
  root.add(solidGroup);
  registerExplodable(expl, solidGroup, -0.35, 0, 0);
  anim.push({ object: solidGroup, kind: 'spinY', speed: 0.55 });

  // Digital wireframe/glass twin (right)
  const digitalGroup = new THREE.Group();
  const dWire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.6, 0),
    new THREE.MeshBasicMaterial({ color: mats.accent.color, wireframe: true }),
  );
  const dCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.glass);
  const dRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.025, 12, 32), mats.signalWire);
  dRing.rotation.x = Math.PI / 2;
  digitalGroup.add(dWire, dCore, dRing);
  digitalGroup.position.set(0.68, 0, 0);
  root.add(digitalGroup);
  registerExplodable(expl, digitalGroup, 0.35, 0, 0);
  anim.push({ object: digitalGroup, kind: 'spinY', speed: -0.55 });

  // Interconnecting telemetry bridges
  for (const yOff of [-0.26, 0, 0.26]) {
    root.add(
      makeTube(
        [[-0.3, yOff, 0], [0, yOff + (yOff === 0 ? 0.1 : 0), 0.18], [0.3, yOff, 0]],
        0.024,
        mats.signalWire,
        16,
      ),
    );
  }
}

function buildAutonomousSystemsEngineer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  const rover = new THREE.Group();

  // Main angled chassis deck
  const deck = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.5, 0.92, 0.16), 0.24, 0.04), mats.titanium);
  deck.rotation.x = Math.PI / 2;
  rover.add(deck);

  // Dark upper sensor deck
  const topDeck = new THREE.Mesh(extrudeCentered(makeRoundedRectShape(1.2, 0.72, 0.12), 0.08, 0.02), mats.charcoal);
  topDeck.rotation.x = Math.PI / 2;
  topDeck.position.y = 0.18;
  rover.add(topDeck);

  // Rotating LiDAR turret dome
  const turret = new THREE.Group();
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 24), mats.brass);
  const tDome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 24), mats.accent);
  tDome.position.y = 0.18;
  const tCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 24), mats.charcoal);
  tCap.position.y = 0.32;
  turret.add(tBase, tDome, tCap);
  turret.position.set(-0.08, 0.28, 0);
  rover.add(turret);
  registerExplodable(expl, turret, 0, 0.45, 0);
  anim.push({ object: turret, kind: 'spinY', speed: 1.8 });

  // Stereo camera bar
  const camBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.56), mats.charcoal);
  camBar.position.set(0.66, 0.22, 0);
  for (const zOff of [-0.16, 0.16]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 16), mats.chrome);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(0.76, 0.22, zOff);
    rover.add(lens);
  }
  rover.add(camBar);

  // Four ruggedized rover wheels
  for (const wx of [-0.62, 0.62]) {
    for (const wz of [-0.56, 0.56]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 22), mats.charcoal);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, -0.24, wz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 12), mats.brass);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, -0.24, wz);
      rover.add(wheel, rim);
    }
  }

  rover.rotation.y = -0.35;
  rover.rotation.x = 0.15;
  root.add(rover);
}

function buildCapstoneInnovator(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Stepped prototype pedestal base
  const plinth = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.78), 0.16, 0.04), mats.charcoal);
  plinth.rotation.x = Math.PI / 2;
  plinth.position.y = -0.88;
  root.add(plinth);
  registerExplodable(expl, plinth, 0, -0.3, 0);

  // Outer gimbal ring
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.058, 18, 56), mats.titanium);
  outerRing.position.y = 0.12;
  root.add(outerRing);
  anim.push({ object: outerRing, kind: 'spinY', speed: 0.48 });

  // Inner brass gimbal ring
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.048, 16, 48), mats.brass);
  innerRing.position.y = 0.12;
  innerRing.rotation.x = Math.PI / 3;
  root.add(innerRing);
  anim.push({ object: innerRing, kind: 'spinZ', speed: -0.68 });

  // Angled engineering fin braces
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.08), mats.copper);
    fin.position.set(Math.cos(a) * 0.45, -0.42, Math.sin(a) * 0.45);
    fin.rotation.y = -a;
    fin.rotation.z = -0.3;
    root.add(fin);
  }

  // Luminous prototype core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.accent);
  core.position.y = 0.12;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), mats.glass);
  shell.position.y = 0.12;
  root.add(core, shell);
  registerExplodable(expl, core, 0, 0.3, 0);
  anim.push({ object: core, kind: 'spinY', speed: 1.3 });
}

function buildMasterEngineer(
  root: THREE.Group,
  mats: BadgeMaterialSet,
  anim: AnimatedPart[],
  expl: ExplodablePart[],
) {
  // Titanium hexagonal master crest
  const crest = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 1.24, Math.PI / 6), 0.16, 0.06), mats.titanium);
  crest.position.z = -0.18;
  root.add(crest);
  registerExplodable(expl, crest, 0, 0, -0.48);

  // Recessed PCB substrate
  const pcb = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.96, Math.PI / 6), 0.08, 0.02), mats.pcbDark);
  pcb.position.z = -0.02;
  root.add(pcb);

  // Counter-rotating brass mechanical gear crown
  const gear = new THREE.Mesh(extrudeCentered(makeGearShape(16, 1.06, 0.88, 0.72), 0.12, 0.02), mats.brass);
  gear.position.z = 0.14;
  root.add(gear);
  registerExplodable(expl, gear, 0, 0, 0.25);
  anim.push({ object: gear, kind: 'spinZ', speed: 0.34 });

  // Four corner servo clamp locks
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.24), mats.charcoal);
    lock.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.08);
    lock.rotation.z = a;
    root.add(lock);
  }

  // Orbital IoT signal halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.028, 12, 48), mats.signalWire);
  halo.position.z = 0.36;
  halo.rotation.x = 0.48;
  root.add(halo);
  anim.push({ object: halo, kind: 'spinY', speed: -0.75 });

  // Crown-calibrated neural crystal core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), mats.accent);
  core.position.z = 0.36;
  const crystalShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mats.glass);
  crystalShell.position.z = 0.36;
  root.add(core, crystalShell);
  registerExplodable(expl, core, 0, 0, 0.72);
  registerExplodable(expl, crystalShell, 0, 0, 0.92);
  anim.push({ object: core, kind: 'spinY', speed: 1.0 });
}

export function buildAchievementBadge(
  badgeId: string,
  finish: FinishMode = 'studio',
  maxAnisotropy = 4,
): BuiltBadgeModel {
  const mats = createBadgeMaterialSet(finish, maxAnisotropy);
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);

  const animatedParts: AnimatedPart[] = [];
  const explodableParts: ExplodablePart[] = [];

  switch (badgeId) {
    case 'first-circuit':
      buildFirstCircuit(inner, mats, animatedParts, explodableParts);
      break;
    case 'circuit-master':
      buildCircuitMaster(inner, mats, animatedParts, explodableParts);
      break;
    case 'electronics-virtuoso':
      buildElectronicsVirtuoso(inner, mats, animatedParts, explodableParts);
      break;
    case 'robot-builder':
      buildRobotBuilder(inner, mats, animatedParts, explodableParts);
      break;
    case 'motion-engineer':
      buildMotionEngineer(inner, mats, animatedParts, explodableParts);
      break;
    case 'robotics-specialist':
      buildRoboticsSpecialist(inner, mats, animatedParts, explodableParts);
      break;
    case 'sensor-specialist':
      buildSensorSpecialist(inner, mats, animatedParts, explodableParts);
      break;
    case 'embedded-coder':
      buildEmbeddedCoder(inner, mats, animatedParts, explodableParts);
      break;
    case 'microcontroller-master':
      buildMicrocontrollerMaster(inner, mats, animatedParts, explodableParts);
      break;
    case 'iot-pioneer':
      buildIoTPioneer(inner, mats, animatedParts, explodableParts);
      break;
    case 'connected-systems-engineer':
      buildConnectedSystemsEngineer(inner, mats, animatedParts, explodableParts);
      break;
    case 'smart-automation-expert':
      buildSmartAutomationExpert(inner, mats, animatedParts, explodableParts);
      break;
    case 'ros-explorer':
      buildRosExplorer(inner, mats, animatedParts, explodableParts);
      break;
    case 'ai-engineer':
      buildAiEngineer(inner, mats, animatedParts, explodableParts);
      break;
    case 'digital-twin-architect':
      buildDigitalTwinArchitect(inner, mats, animatedParts, explodableParts);
      break;
    case 'autonomous-systems-engineer':
      buildAutonomousSystemsEngineer(inner, mats, animatedParts, explodableParts);
      break;
    case 'capstone-innovator':
      buildCapstoneInnovator(inner, mats, animatedParts, explodableParts);
      break;
    case 'master-engineer':
    default:
      buildMasterEngineer(inner, mats, animatedParts, explodableParts);
      break;
  }

  tagShadows(group);

  // Subtle initial hero orientation so beveled depth reads immediately
  inner.rotation.x = -0.08;
  inner.rotation.y = 0.24;

  const dispose = () => {
    const seenGeo = new Set<THREE.BufferGeometry>();
    group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
        seenGeo.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      if ((mesh as THREE.Mesh).material && !(Object.values(mats) as unknown[]).includes(mesh.material)) {
        const m = mesh.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m.dispose();
      }
    });
    mats.dispose();
  };

  return { group, animatedParts, explodableParts, dispose };
}

export function buildPodiumTrophy(rank: 1 | 2 | 3, maxAnisotropy = 4): BuiltBadgeModel {
  const mats = createBadgeMaterialSet(rank === 1 ? 'claimed' : 'studio', maxAnisotropy);
  const group = new THREE.Group();
  const animatedParts: AnimatedPart[] = [];
  const explodableParts: ExplodablePart[] = [];

  // Shared precision chamfered base plinth
  const plinthLower = new THREE.Mesh(
    extrudeCentered(makePolygonShape(rank === 1 ? 8 : 6, rank === 1 ? 0.86 : 0.72), 0.24, 0.04),
    mats.charcoal,
  );
  plinthLower.rotation.x = Math.PI / 2;
  plinthLower.position.y = -0.96;
  group.add(plinthLower);

  const plinthCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.56, 0.16, 24),
    rank === 1 ? mats.brass : rank === 2 ? mats.titanium : mats.copper,
  );
  plinthCollar.position.y = -0.74;
  group.add(plinthCollar);

  if (rank === 1) {
    // 1st: Precision Autonomous Core Trophy
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.72, 24), mats.titanium);
    stem.position.y = -0.34;
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 18, 56), mats.brass);
    outerRing.position.y = 0.56;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.036, 16, 44), mats.signalWire);
    innerRing.position.y = 0.56;
    innerRing.rotation.x = 0.85;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.accent);
    core.position.y = 0.56;
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), mats.glass);
    shell.position.y = 0.56;
    group.add(stem, outerRing, innerRing, core, shell);
    animatedParts.push({ object: outerRing, kind: 'spinY', speed: 0.45 });
    animatedParts.push({ object: core, kind: 'spinY', speed: -0.9 });
  } else if (rank === 2) {
    // 2nd: Dual-Helix Servo Trophy
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.92, 20), mats.titanium);
    tower.position.y = -0.18;
    const g1 = new THREE.Mesh(extrudeCentered(makeGearShape(12, 0.52, 0.4, 0.14), 0.16, 0.02), mats.chrome);
    g1.position.set(0, 0.44, 0);
    const g2 = new THREE.Mesh(extrudeCentered(makeGearShape(10, 0.36, 0.27, 0.1), 0.14, 0.02), mats.titanium);
    g2.position.set(0, 0.44, 0.22);
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 14, 48), mats.titanium);
    capRing.position.y = 0.44;
    group.add(tower, g1, g2, capRing);
    animatedParts.push({ object: g1, kind: 'spinZ', speed: 0.4 });
  } else {
    // 3rd: Hexagonal PCB Crest Trophy
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 0.65, 18), mats.copper);
    stem.position.y = -0.36;
    const shield = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.68), 0.16, 0.045), mats.copper);
    shield.position.y = 0.42;
    const pcb = new THREE.Mesh(extrudeCentered(makePolygonShape(6, 0.5), 0.07, 0.02), mats.pcb);
    pcb.position.set(0, 0.42, 0.1);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.accent);
    core.position.set(0, 0.42, 0.24);
    group.add(stem, shield, pcb, core);
  }

  tagShadows(group);

  const dispose = () => {
    const seen = new Set<THREE.BufferGeometry>();
    group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry && !seen.has(m.geometry)) {
        seen.add(m.geometry);
        m.geometry.dispose();
      }
    });
    mats.dispose();
  };

  return { group, animatedParts, explodableParts, dispose };
}

export function applyBadgeAnimation(
  model: BuiltBadgeModel,
  elapsed: number,
  explodeFactor: number,
) {
  for (const part of model.explodableParts) {
    part.object.position
      .copy(part.basePos)
      .addScaledVector(part.offset, explodeFactor);
  }

  for (const item of model.animatedParts) {
    const phase = item.phase ?? 0;
    if (item.kind === 'spinY') {
      item.object.rotation.y = elapsed * item.speed;
    } else if (item.kind === 'spinZ') {
      item.object.rotation.z = elapsed * item.speed;
    } else if (item.kind === 'sweepY') {
      item.object.rotation.y = Math.sin(elapsed * item.speed) * (item.amp ?? 0.3);
    } else if (item.kind === 'bob') {
      item.object.position.y = (item.baseY ?? 0) + Math.sin(elapsed * item.speed + phase) * (item.amp ?? 0.06);
    } else if (item.kind === 'pulseWave') {
      const t = (elapsed * item.speed + phase) % 3;
      const norm = t / 3;
      const s = 0.72 + norm * 0.65;
      item.object.scale.setScalar(s);
      item.object.position.z = 0.56 + norm * 0.78;
    } else if (item.kind === 'glowPulse') {
      const mesh = item.object as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat && typeof mat.emissiveIntensity === 'number' && mat.emissive.getHex() !== 0) {
        mat.emissiveIntensity = 0.42 + (Math.sin(elapsed * item.speed + phase) * 0.5 + 0.5) * 0.45;
      }
    }
  }
}
