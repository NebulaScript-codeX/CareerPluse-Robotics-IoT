import * as THREE from 'three';
import type { SceneMaterialSet } from './materials';

/**
 * Helper to create a sculpted floating island terrace made of a beveled metallic
 * deck cap, dark slate rim band, tapered rock hull underside, cyan under-conduits,
 * and floating micro-rock shards.
 */
export function buildFloatingTerrace(
  mats: SceneMaterialSet,
  shapePoints: Array<[number, number]>,
  deckHeight: number,
  rockDepth: number,
  seed: number,
  includeConduits = true,
): THREE.Group {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shapePoints.forEach(([x, z], idx) => {
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  // Top metallic deck slab with clean beveled grey rim
  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: deckHeight,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.18,
    bevelSegments: 2,
  });
  deckGeo.rotateX(-Math.PI / 2);
  // Scale UVs gently so tile seams read cleanly
  const uv = deckGeo.attributes.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 0.08, uv.getY(i) * 0.08);
    }
    uv.needsUpdate = true;
  }
  const deckMesh = new THREE.Mesh(deckGeo, [mats.deckTop, mats.deckEdge]);
  deckMesh.position.y = -deckHeight;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  group.add(deckMesh);

  // Dark metallic collar directly under deck so platforms pop sharply against white
  const collarGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.12,
    bevelSegments: 1,
  });
  collarGeo.rotateX(-Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, mats.metalDark);
  collar.position.y = -deckHeight - 0.42;
  collar.scale.set(0.985, 1, 0.985);
  collar.castShadow = true;
  collar.receiveShadow = true;
  group.add(collar);

  // Tapered faceted rock hull underneath
  const rockGeo = new THREE.ExtrudeGeometry(shape, {
    depth: rockDepth,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.2,
    bevelSegments: 1,
    steps: 2,
  });
  rockGeo.rotateX(-Math.PI / 2);
  const posAttr = rockGeo.attributes.position;
  // Compute centroid for inward tapering
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < posAttr.count; i++) {
    cx += posAttr.getX(i);
    cz += posAttr.getZ(i);
  }
  cx /= Math.max(1, posAttr.count);
  cz /= Math.max(1, posAttr.count);

  // Deterministic pseudo-random helper
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i);
    const t = THREE.MathUtils.clamp(1 - py / rockDepth, 0, 1);
    const taper = 1 - Math.pow(t, 1.35) * 0.62;
    const jitter = t > 0.1 ? (Math.sin(i * 1.9 + seed) * 0.28 + (rand() - 0.5) * 0.22) : 0;
    const nx = cx + (posAttr.getX(i) - cx) * taper + jitter;
    const nz = cz + (posAttr.getZ(i) - cz) * taper + jitter;
    const ny = py - t * Math.abs(Math.sin(i * 0.7 + seed)) * 0.85;
    posAttr.setXYZ(i, nx, ny, nz);
  }
  rockGeo.computeVertexNormals();

  const rockMesh = new THREE.Mesh(rockGeo, mats.rock);
  rockMesh.position.y = -deckHeight - 0.35 - rockDepth;
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  group.add(rockMesh);

  // Hanging cyan energy conduit pipes along underside perimeter
  if (includeConduits) {
    for (let i = 0; i < shapePoints.length; i += 2) {
      const [px, pz] = shapePoints[i];
      const dx = px - cx;
      const dz = pz - cz;
      const len = Math.hypot(dx, dz) || 1;
      const rx = cx + dx * 0.84;
      const rz = cz + dz * 0.84;

      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx, -deckHeight - 0.25, rz),
        new THREE.Vector3(rx + (dx / len) * 0.25, -deckHeight - rockDepth * 0.55, rz + (dz / len) * 0.25),
        new THREE.Vector3(cx + dx * 0.48, -deckHeight - rockDepth * 0.9, cz + dz * 0.48),
      ]);
      const pipeGeo = new THREE.TubeGeometry(pipeCurve, 8, 0.08, 6, false);
      const pipe = new THREE.Mesh(pipeGeo, i % 4 === 0 ? mats.cyanEmissive : mats.metalDark);
      group.add(pipe);
    }
  }

  // Subtle floating mini rock shards below terrace
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + seed * 0.7;
    const dist = 3.2 + (i % 2) * 2.2;
    const shard = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28 + (i % 3) * 0.14, 0),
      i % 2 === 0 ? mats.rock : mats.rockDark,
    );
    shard.position.set(
      cx + Math.cos(angle) * dist,
      -deckHeight - rockDepth - 0.6 - (i % 2) * 0.7,
      cz + Math.sin(angle) * dist,
    );
    shard.scale.set(1.2, 0.8, 0.95);
    shard.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    group.add(shard);
  }

  // Soft radial ambient ground shadow floating below the island
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  shapePoints.forEach(([x, z]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  });
  const spanX = Math.max(8, (maxX - minX) * 1.24);
  const spanZ = Math.max(8, (maxZ - minZ) * 1.28);
  const shadowGeo = new THREE.PlaneGeometry(spanX, spanZ);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(shadowGeo, mats.shadowPlane);
  shadow.position.set((minX + maxX) / 2, -deckHeight - rockDepth - 1.95, (minZ + maxZ) / 2 + 0.6);
  group.add(shadow);

  return group;
}

/**
 * Miniature stylized multi-canopy tree (4 parts: flared trunk + 3 foliage spheres).
 */
export function buildTree(mats: SceneMaterialSet, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.65, 7), mats.trunk);
  trunk.position.y = 0.325;
  trunk.castShadow = true;
  g.add(trunk);

  const mainCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), mats.grass);
  mainCanopy.position.set(0, 0.88, 0);
  mainCanopy.scale.set(1.05, 0.92, 1.0);
  mainCanopy.castShadow = true;
  g.add(mainCanopy);

  const leftCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), mats.grassAlt);
  leftCanopy.position.set(-0.28, 0.72, 0.16);
  leftCanopy.castShadow = true;
  g.add(leftCanopy);

  const rightCanopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), mats.grass);
  rightCanopy.position.set(0.26, 0.76, -0.14);
  rightCanopy.castShadow = true;
  g.add(rightCanopy);

  g.scale.setScalar(scale);
  return g;
}

/**
 * Phase 01 prop: Electronics workbench with PCB mat, oscilloscope display, and capacitors.
 */
export function buildElectronicsStation(mats: SceneMaterialSet): THREE.Group {
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.35), mats.metalDark);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 1.15), mats.metalLight);
  bench.position.y = 0.48;
  bench.castShadow = true;
  bench.receiveShadow = true;
  g.add(bench);

  const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.72), mats.pcbGreen);
  pcb.position.set(-0.25, 0.75, 0.05);
  g.add(pcb);

  // Tiny copper coils / capacitors
  for (let i = 0; i < 3; i++) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), i === 1 ? mats.copper : mats.metalDark);
    cap.position.set(-0.55 + i * 0.26, 0.89, -0.05);
    g.add(cap);
  }

  // Oscilloscope tower
  const scopeBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.56), mats.metalDark);
  scopeBody.position.set(0.55, 1.03, -0.16);
  scopeBody.castShadow = true;
  g.add(scopeBody);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), mats.cyanEmissive);
  screen.position.set(0.55, 1.07, 0.125);
  g.add(screen);

  return g;
}

/**
 * Phase 01 prop: Raised microcontroller IC chip monument with metallic gull-wing pins.
 */
export function buildMicrocontrollerStation(mats: SceneMaterialSet): THREE.Group {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 1.8), mats.metalDark);
  plinth.position.y = 0.15;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 1.45), mats.pcbGreen);
  board.position.y = 0.36;
  board.receiveShadow = true;
  g.add(board);

  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.84), mats.graphiteJoint);
  chip.position.y = 0.53;
  chip.castShadow = true;
  g.add(chip);

  // Corner pins
  const pinGeo = new THREE.BoxGeometry(0.08, 0.08, 0.2);
  for (let i = -2; i <= 2; i++) {
    const p1 = new THREE.Mesh(pinGeo, mats.metalLight);
    p1.position.set(i * 0.16, 0.45, 0.5);
    g.add(p1);
    const p2 = new THREE.Mesh(pinGeo, mats.metalLight);
    p2.position.set(i * 0.16, 0.45, -0.5);
    g.add(p2);
  }

  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 20), mats.cyanEmissive);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 0.65;
  g.add(ledRing);

  return g;
}

/**
 * Phase 02 prop: Parabolic Satellite Dish with articulated tripod & feed horn.
 */
export function buildSatelliteDish(mats: SceneMaterialSet): THREE.Group {
  const g = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.98, 0.28, 12), mats.metalDark);
  pad.position.y = 0.14;
  pad.castShadow = true;
  pad.receiveShadow = true;
  g.add(pad);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 10), mats.metalLight);
  mast.position.y = 0.88;
  mast.castShadow = true;
  g.add(mast);

  // Parabolic dish via LatheGeometry
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 1.65, 0);
  dishPivot.rotation.set(-0.55, 0.45, 0);

  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.35, 0.07),
    new THREE.Vector2(0.7, 0.24),
    new THREE.Vector2(1.02, 0.52),
    new THREE.Vector2(1.08, 0.6),
    new THREE.Vector2(0.95, 0.58),
  ];
  const dishGeo = new THREE.LatheGeometry(pts, 20);
  const dish = new THREE.Mesh(dishGeo, mats.metalLight);
  dish.castShadow = true;
  dishPivot.add(dish);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.045, 8, 24), mats.metalDark);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.54;
  dishPivot.add(rim);

  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.85, 6), mats.metalDark);
  stalk.position.y = 0.48;
  dishPivot.add(stalk);

  const lnb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.cyanEmissive);
  lnb.position.y = 0.92;
  dishPivot.add(lnb);

  g.add(dishPivot);
  return g;
}

export interface AnimatedTower {
  group: THREE.Group;
  rings: THREE.Mesh[];
}

/**
 * Phase 02 prop: Lattice IoT communication tower with expanding cyan signal rings.
 */
export function buildIoTTower(mats: SceneMaterialSet): AnimatedTower {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 1.4), mats.metalDark);
  plinth.position.y = 0.17;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Tapered lattice legs
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const legCurve = new THREE.LineCurve3(
      new THREE.Vector3(Math.cos(angle) * 0.52, 0.3, Math.sin(angle) * 0.52),
      new THREE.Vector3(Math.cos(angle) * 0.12, 3.35, Math.sin(angle) * 0.12),
    );
    const leg = new THREE.Mesh(new THREE.TubeGeometry(legCurve, 4, 0.055, 6, false), mats.metalDark);
    leg.castShadow = true;
    g.add(leg);
  }

  // Horizontal cross-braces
  [1.1, 2.0, 2.85].forEach((y, idx) => {
    const r = 0.46 - idx * 0.12;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(r * 1.8, 0.08, r * 1.8), mats.metalLight);
    brace.position.y = y;
    g.add(brace);
  });

  // Top spire + glowing beacon sphere
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.7, 8), mats.metalLight);
  spire.position.y = 3.7;
  g.add(spire);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), mats.cyanEmissive);
  beacon.position.y = 4.08;
  g.add(beacon);

  // Three animated expanding wireless wave rings
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 4.08;
    ring.userData.phaseOffset = i / 3;
    g.add(ring);
    rings.push(ring);
  }

  return { group: g, rings };
}

/**
 * Phase 02 prop: Miniature smart city architectural building.
 */
export function buildSmartBuilding(
  mats: SceneMaterialSet,
  w: number,
  h: number,
  d: number,
): THREE.Group {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.22, d + 0.25), mats.metalDark);
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.buildingGlass);
  body.position.y = 0.22 + h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.16, d + 0.12), mats.metalDark);
  roofRim.position.y = 0.22 + h + 0.08;
  g.add(roofRim);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.06, d + 0.14), mats.cyanEmissive);
  strip.position.y = 0.22 + h + 0.02;
  g.add(strip);

  const hvac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, 0.22, d * 0.42), mats.metalLight);
  hvac.position.set(-w * 0.14, 0.22 + h + 0.26, -d * 0.1);
  g.add(hvac);

  return g;
}

/**
 * Phase 02 Hero prop: IoT Cloud Server Hub crowned by a glowing 3D Cloud emblem.
 */
export function buildCloudServerHub(mats: SceneMaterialSet): {
  group: THREE.Group;
  cloud: THREE.Group;
} {
  const g = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.4, 2.5), mats.metalDark);
  base.position.y = 0.2;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.85, 2.0), mats.buildingGlass);
  body.position.y = 1.32;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.26, 2.2), mats.metalDark);
  cap.position.y = 2.38;
  g.add(cap);

  const glowTrim = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.08, 2.26), mats.blueEmissive);
  glowTrim.position.y = 2.28;
  g.add(glowTrim);

  // Sculpted glowing blue 3D Cloud floating above hub
  const cloud = new THREE.Group();
  cloud.position.set(0, 3.35, 0);

  const cloudMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b82f6,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.15,
    clearcoat: 0.75,
  });

  const cCenter = new THREE.Mesh(new THREE.SphereGeometry(0.66, 16, 14), cloudMat);
  cCenter.position.set(0, 0.25, 0);
  cCenter.scale.set(1.15, 0.95, 0.8);
  cloud.add(cCenter);

  const cLeft = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), cloudMat);
  cLeft.position.set(-0.62, -0.02, 0);
  cLeft.scale.set(1.05, 0.9, 0.8);
  cloud.add(cLeft);

  const cRight = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), cloudMat);
  cRight.position.set(0.62, 0.0, 0);
  cRight.scale.set(1.1, 0.9, 0.8);
  cloud.add(cRight);

  const cBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.7), cloudMat);
  cBase.position.set(0, -0.22, 0);
  cloud.add(cBase);

  g.add(cloud);

  return { group: g, cloud };
}

export interface AnimatedRoboticArm {
  group: THREE.Group;
  turret: THREE.Group;
  shoulder: THREE.Group;
  elbow: THREE.Group;
}

/**
 * Phase 03 Hero prop: Articulated 6-DOF industrial robotic arm on bolted pedestal.
 */
export function buildIndustrialRoboticArm(mats: SceneMaterialSet): AnimatedRoboticArm {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.42, 16), mats.metalDark);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const turretRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 8, 24), mats.cyanEmissive);
  turretRing.rotation.x = Math.PI / 2;
  turretRing.position.y = 0.44;
  g.add(turretRing);

  const turret = new THREE.Group();
  turret.position.y = 0.44;

  const baseDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.65, 16), mats.metalLight);
  baseDrum.position.y = 0.32;
  baseDrum.castShadow = true;
  turret.add(baseDrum);

  const shoulder = new THREE.Group();
  shoulder.position.set(0, 0.68, 0);
  shoulder.rotation.z = 0.28;

  const shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.9, 14), mats.graphiteJoint);
  shoulderJoint.rotation.x = Math.PI / 2;
  shoulder.add(shoulderJoint);

  const lowerBoom = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.25, 0.48), mats.metalLight);
  lowerBoom.position.y = 1.12;
  lowerBoom.castShadow = true;
  shoulder.add(lowerBoom);

  const boomStripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.52), mats.blueEmissive);
  boomStripe.position.y = 1.4;
  shoulder.add(boomStripe);

  const elbow = new THREE.Group();
  elbow.position.set(0, 2.2, 0);
  elbow.rotation.z = -1.1;

  const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 14), mats.graphiteJoint);
  elbowJoint.rotation.x = Math.PI / 2;
  elbow.add(elbowJoint);

  const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.9, 0.38), mats.metalLight);
  upperArm.position.y = 0.95;
  upperArm.castShadow = true;
  elbow.add(upperArm);

  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.35, 12), mats.metalDark);
  wrist.position.y = 1.95;
  elbow.add(wrist);

  // Dual gripper jaws
  const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.22), mats.graphiteJoint);
  jawL.position.set(-0.14, 2.28, 0);
  jawL.rotation.z = -0.15;
  elbow.add(jawL);

  const jawR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.22), mats.graphiteJoint);
  jawR.position.set(0.14, 2.28, 0);
  jawR.rotation.z = 0.15;
  elbow.add(jawR);

  shoulder.add(elbow);
  turret.add(shoulder);
  g.add(turret);

  return { group: g, turret, shoulder, elbow };
}

/**
 * Phase 03 Hero prop: Stepped Championship Capstone Trophy at Module 18.
 */
export function buildCapstoneTrophy(mats: SceneMaterialSet): {
  group: THREE.Group;
  cup: THREE.Group;
  auraRing: THREE.Mesh;
} {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.46, 2.6), mats.metalDark);
  plinth.position.y = 0.23;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const step = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.42, 8), mats.metalLight);
  step.position.y = 0.67;
  step.castShadow = true;
  g.add(step);

  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.055, 8, 24), mats.goldBrushed);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.88;
  g.add(trim);

  const cup = new THREE.Group();
  cup.position.y = 0.9;

  // Trophy cup body via LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.55, 0.0),
    new THREE.Vector2(0.45, 0.25),
    new THREE.Vector2(0.18, 0.55),
    new THREE.Vector2(0.16, 0.92),
    new THREE.Vector2(0.32, 1.1),
    new THREE.Vector2(0.68, 1.55),
    new THREE.Vector2(0.8, 2.25),
    new THREE.Vector2(0.7, 2.25),
    new THREE.Vector2(0.55, 1.6),
    new THREE.Vector2(0.0, 1.38),
  ];
  const cupMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mats.goldBrushed);
  cupMesh.castShadow = true;
  cup.add(cupMesh);

  // Twin curved sculpted handles
  [-1, 1].forEach((side) => {
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.72, 2.02, 0),
      new THREE.Vector3(side * 1.12, 1.9, 0),
      new THREE.Vector3(side * 1.06, 1.48, 0),
      new THREE.Vector3(side * 0.62, 1.34, 0),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 14, 0.065, 8, false), mats.goldBrushed);
    cup.add(handle);
  });

  g.add(cup);

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 8, 32), auraMat);
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 1.95;
  g.add(auraRing);

  return { group: g, cup, auraRing };
}

export interface RobotRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
}

/**
 * Premium white-metallic & black-jointed miniature humanoid robot avatar.
 * Stands flush at y=0 (feet bottom) and supports smooth idle + walk cycles.
 */
export function buildHumanoidRobot(mats: SceneMaterialSet): RobotRig {
  const root = new THREE.Group();

  // Contact shadow disc under feet
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 20),
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.02;
  root.add(contact);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Legs (pivot at hips y=0.78)
  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.22, 0.78, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mats.robotBlack);
    leg.add(hipJoint);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 10), mats.robotWhite);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    leg.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), mats.robotBlack);
    knee.position.y = -0.4;
    leg.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.22, 6, 10), mats.robotWhite);
    shin.position.y = -0.58;
    shin.castShadow = true;
    leg.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.4), mats.robotBlack);
    foot.position.set(0, -0.71, 0.08);
    foot.castShadow = true;
    leg.add(foot);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.16), mats.robotWhite);
    toeCap.position.set(0, -0.68, 0.2);
    leg.add(toeCap);

    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Pelvis / waist
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.2, 14), mats.robotBlack);
  pelvis.position.y = 0.86;
  bodyGroup.add(pelvis);

  // Torso armor
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.44), mats.robotWhite);
  torso.position.y = 1.28;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Rounded chest bevel shell
  const chestPlate = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.22, 8, 14), mats.robotWhite);
  chestPlate.rotation.z = Math.PI / 2;
  chestPlate.position.set(0, 1.38, 0.06);
  chestPlate.castShadow = true;
  bodyGroup.add(chestPlate);

  // Chest core ring
  const chestRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 20), mats.cyanEmissive);
  chestRing.position.set(0, 1.34, 0.26);
  bodyGroup.add(chestRing);

  const chestCore = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), mats.robotEyeCyan);
  chestCore.position.set(0, 1.34, 0.265);
  bodyGroup.add(chestCore);

  // Backpack thruster module
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.2), mats.robotBlack);
  pack.position.set(0, 1.32, -0.27);
  bodyGroup.add(pack);

  // Arms (pivot at shoulders)
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.46, 1.48, 0);

    const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), mats.robotBlack);
    arm.add(shoulderPad);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10), mats.robotWhite);
    upper.position.set(side * 0.04, -0.22, 0);
    upper.castShadow = true;
    arm.add(upper);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), mats.robotBlack);
    elbow.position.set(side * 0.04, -0.4, 0);
    arm.add(elbow);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.2, 6, 10), mats.robotWhite);
    fore.position.set(side * 0.04, -0.57, 0.04);
    fore.castShadow = true;
    arm.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), mats.robotBlack);
    hand.position.set(side * 0.04, -0.74, 0.06);
    arm.add(hand);

    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  // Neck + Futuristic Helmet Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 12), mats.robotBlack);
  neck.position.y = 1.66;
  bodyGroup.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.98, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), mats.robotWhite);
  skull.scale.set(1.16, 0.96, 1.0);
  skull.castShadow = true;
  head.add(skull);

  // Ear sensor pods
  [-1, 1].forEach((side) => {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12), mats.robotBlack);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(side * 0.48, 0, 0);
    head.add(pod);

    const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 16), mats.cyanEmissive);
    podRing.rotation.y = Math.PI / 2;
    podRing.position.set(side * 0.545, 0, 0);
    head.add(podRing);
  });

  // Glossy black face visor
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), mats.robotVisor);
  visor.scale.set(1.06, 0.7, 0.6);
  visor.position.set(0, 0.01, 0.24);
  head.add(visor);

  // Expressive glowing cyan eyes
  const eyeGeo = new THREE.SphereGeometry(0.068, 10, 10);
  const leftEye = new THREE.Mesh(eyeGeo, mats.robotEyeCyan);
  leftEye.scale.set(1.0, 1.25, 0.4);
  leftEye.position.set(-0.15, 0.03, 0.43);
  head.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, mats.robotEyeCyan);
  rightEye.scale.set(1.0, 1.25, 0.4);
  rightEye.position.set(0.15, 0.03, 0.43);
  head.add(rightEye);

  // Cute antenna fin
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 6), mats.robotBlack);
  antenna.position.set(0.24, 0.42, -0.05);
  antenna.rotation.z = -0.25;
  head.add(antenna);

  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.cyanEmissive);
  antennaTip.position.set(0.28, 0.54, -0.05);
  head.add(antennaTip);

  bodyGroup.add(head);

  // Scale nicely to match checkpoint pads
  root.scale.setScalar(1.22);

  return {
    root,
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEye,
    rightEye,
  };
}
