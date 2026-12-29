import * as THREE from 'three';

/**
 * NexoCharacter — High-craft articulated 3D floating robot instructor
 * modeled faithfully after the CareerPluse NEXO reference image:
 *   - Oversized rounded glossy white ceramic head with dark top dome cap
 *   - Recessed glossy black curved visor with expressive glowing cyan capsule eyes
 *   - Layered concentric circular cyan side ear pods
 *   - Tapered ringed dark metallic neck joint
 *   - Smooth rounded white chest/torso with glossy dark collar
 *   - Detailed dark mechanical pelvis/hip housing with procedural cyan ribbed strips
 *   - Two compact floating white thruster leg pods (aerial — never touches ground)
 *   - Articulated shoulders, elbows, wrists, and multi-finger mechanical hands
 *     with independently extendable index fingers for precise directional pointing
 */

export interface NexoHandRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  indexFinger: THREE.Group;
  otherFingers: THREE.Group;
  thumb: THREE.Group;
}

export interface NexoCharacterRig {
  root: THREE.Group;
  floatGroup: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  eyesGroup: THREE.Group;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  eyeMat: THREE.MeshBasicMaterial;
  cyanRingMat: THREE.MeshStandardMaterial;
  hoverHaloMat: THREE.MeshBasicMaterial;
  hoverHalo: THREE.Mesh;
  leftArm: NexoHandRig;
  rightArm: NexoHandRig;
  legL: THREE.Group;
  legR: THREE.Group;
  dispose: () => void;
}

function createPelvisRibTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#14171c';
  ctx.fillRect(0, 0, c.width, c.height);

  // Fine dark mechanical ribs with crisp cyan circuit micro-stripes
  for (let y = 10; y < c.height - 6; y += 12) {
    ctx.fillStyle = '#1f242c';
    ctx.fillRect(0, y, c.width, 6);
    const alpha = 0.25 + 0.5 * Math.sin((y / c.height) * Math.PI);
    ctx.fillStyle = `rgba(30, 200, 255, ${alpha.toFixed(2)})`;
    // Segmented scanlines matching reference
    ctx.fillRect(28, y + 2, 74, 2);
    ctx.fillRect(114, y + 2, 32, 2);
    ctx.fillRect(156, y + 2, 72, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createHoverHaloTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(30, 200, 255, 0.34)');
  grad.addColorStop(0.55, 'rgba(30, 200, 255, 0.14)');
  grad.addColorStop(1, 'rgba(30, 200, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRoundedVisorShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r * 0.85);
  s.quadraticCurveTo(x + w, y + h, x + w - r * 1.15, y + h);
  s.lineTo(x + r * 1.15, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r * 0.85);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function createNexoCharacter(): NexoCharacterRig {
  const root = new THREE.Group();
  root.name = 'NEXO_Floating_Instructor';

  const floatGroup = new THREE.Group();
  root.add(floatGroup);

  const bodyPivot = new THREE.Group();
  floatGroup.add(bodyPivot);

  const pelvisTex = createPelvisRibTexture();
  const haloTex = createHoverHaloTexture();

  // Premium materials matching reference image
  const whiteCeramic = new THREE.MeshPhysicalMaterial({
    color: 0xf7f9fc,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.34,
    metalness: 0.72,
  });
  const brushedDark = new THREE.MeshStandardMaterial({
    color: 0x262c36,
    roughness: 0.42,
    metalness: 0.58,
  });
  const visorBlack = new THREE.MeshPhysicalMaterial({
    color: 0x05080d,
    roughness: 0.06,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const cyanRingMat = new THREE.MeshStandardMaterial({
    color: 0x1ec8ff,
    emissive: new THREE.Color(0x00b4ff),
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.2,
  });
  const eyeMat = new THREE.MeshBasicMaterial({
    color: 0x3ce0ff,
  });
  const pelvisMat = new THREE.MeshStandardMaterial({
    map: pelvisTex,
    roughness: 0.38,
    metalness: 0.55,
  });
  const hoverHaloMat = new THREE.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });

  // ── HEAD ── Oversized smooth rounded white futuristic head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, 0);
  bodyPivot.add(headPivot);

  const headShell = new THREE.Mesh(new THREE.SphereGeometry(0.62, 42, 32), whiteCeramic);
  headShell.scale.set(1.16, 0.96, 1.02);
  headPivot.add(headShell);

  // Subtle dark glossy crown cap matching reference top detail
  const topCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    visorBlack
  );
  topCap.scale.set(1.18, 0.42, 0.98);
  topCap.position.set(0, 0.485, -0.02);
  headPivot.add(topCap);

  // Curved recessed visor bezel + inner glossy face screen
  const visorBezelGeo = new THREE.ExtrudeGeometry(buildRoundedVisorShape(0.92, 0.56, 0.19), {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 4,
    curveSegments: 16,
  });
  visorBezelGeo.center();
  const visorBezel = new THREE.Mesh(visorBezelGeo, brushedDark);
  visorBezel.position.set(0, 0.02, 0.52);
  visorBezel.scale.set(1.02, 0.98, 0.85);
  headPivot.add(visorBezel);

  const visorGeo = new THREE.ExtrudeGeometry(buildRoundedVisorShape(0.84, 0.48, 0.16), {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 16,
  });
  visorGeo.center();
  const visorMesh = new THREE.Mesh(visorGeo, visorBlack);
  visorMesh.position.set(0, 0.02, 0.565);
  headPivot.add(visorMesh);

  // Expressive glowing blue-cyan oval eyes inside visor
  const eyesGroup = new THREE.Group();
  eyesGroup.position.set(0, 0.035, 0.642);
  headPivot.add(eyesGroup);

  const eyeGeo = new THREE.CapsuleGeometry(0.068, 0.135, 10, 18);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.scale.set(0.88, 1.0, 0.35);
  eyeL.position.set(-0.21, 0, 0);
  eyeL.rotation.z = -0.05;

  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.scale.set(0.88, 1.0, 0.35);
  eyeR.position.set(0.21, 0, 0);
  eyeR.rotation.z = 0.05;
  eyesGroup.add(eyeL, eyeR);

  // Circular cyan side ear pods (both sides)
  const buildEarPod = (side: -1 | 1) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.69, 0.02, -0.02);
    ear.rotation.z = side * (Math.PI / 2);

    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 32), darkMetal);
    const midTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.135, 32), brushedDark);
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.024, 12, 36), cyanRingMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.055;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 32), cyanRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.068;
    const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.15, 24), darkMetal);

    ear.add(outer, midTrim, glowRing, innerRing, centerHub);
    return ear;
  };
  headPivot.add(buildEarPod(-1), buildEarPod(1));

  // ── NECK ── Articulated dark metallic ribbed cylinder
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.16, 0);
  bodyPivot.add(neckGroup);

  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 22), darkMetal);
  const neckRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.018, 10, 24), brushedDark);
  neckRing1.rotation.x = Math.PI / 2;
  neckRing1.position.y = -0.03;
  const neckRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 10, 24), brushedDark);
  neckRing2.rotation.x = Math.PI / 2;
  neckRing2.position.y = 0.04;
  neckGroup.add(neckCore, neckRing1, neckRing2);

  // ── TORSO ── Smooth compact rounded white chest shell
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 26), whiteCeramic);
  torso.scale.set(1.02, 0.92, 0.86);
  torso.position.set(0, -0.18, 0);
  bodyPivot.add(torso);

  // Dark upper collar plate matching reference
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.09, 28), visorBlack);
  collar.position.set(0, 0.115, 0.01);
  bodyPivot.add(collar);

  // Small cyan micro accent dots on collar front
  const chestDot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), cyanRingMat);
  chestDot.position.set(0, 0.105, 0.31);
  bodyPivot.add(chestDot);

  // Lower dark waist band + detailed cyan-ribbed mechanical pelvis
  const waistRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.14, 28), darkMetal);
  waistRing.position.set(0, -0.46, 0);
  bodyPivot.add(waistRing);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.19, 0.24, 28), pelvisMat);
  pelvis.position.set(0, -0.62, 0);
  bodyPivot.add(pelvis);

  // ── FLOATING LEGS / THRUSTER PODS ── Smooth rounded white floating pods
  const buildLegPod = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.21, -0.71, 0.01);
    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 16), darkMetal);
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.28, 12, 22), whiteCeramic);
    pod.position.set(0, -0.22, 0.02);
    pod.scale.set(0.95, 1.0, 1.02);
    leg.add(hipBall, pod);
    leg.rotation.z = side * 0.16;
    leg.rotation.x = -0.1;
    return leg;
  };
  const legL = buildLegPod(-1);
  const legR = buildLegPod(1);
  bodyPivot.add(legL, legR);

  // ── ARMS & ARTICULATED MULTI-FINGER HANDS ──
  const buildArm = (side: -1 | 1): NexoHandRig => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.44, -0.02, 0.01);
    bodyPivot.add(shoulder);

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 18), darkMetal);
    const shoulderRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.014, 8, 22), cyanRingMat);
    shoulderRing.rotation.y = Math.PI / 2;
    shoulderRing.position.x = side * 0.055;
    shoulder.add(shoulderBall, shoulderRing);

    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.21, 10, 18), whiteCeramic);
    upperSleeve.position.set(side * 0.04, -0.21, 0);
    upperSleeve.rotation.z = side * 0.12;
    shoulder.add(upperSleeve);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.075, -0.4, 0.01);
    shoulder.add(elbow);

    const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 16), darkMetal);
    const elbowAccent = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.01, 8, 20), cyanRingMat);
    elbowAccent.rotation.x = Math.PI / 2;
    elbow.add(elbowBall, elbowAccent);

    const forearmSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.2, 10, 18), whiteCeramic);
    forearmSleeve.position.set(0, -0.19, 0.02);
    elbow.add(forearmSleeve);

    const wrist = new THREE.Group();
    wrist.position.set(0, -0.36, 0.03);
    elbow.add(wrist);

    const wristJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.07, 16), darkMetal);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.11, 0.055), darkMetal);
    palm.position.set(0, -0.07, 0.0);
    const palmGlow = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), cyanRingMat);
    palmGlow.position.set(0, -0.07, 0.03);
    wrist.add(wristJoint, palm, palmGlow);

    // Extendable index finger (points straight when gesturing)
    const indexFinger = new THREE.Group();
    indexFinger.position.set(-side * 0.036, -0.12, 0.01);
    const idxSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.11, 6, 10), brushedDark);
    idxSeg.position.y = -0.065;
    const idxTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), cyanRingMat);
    idxTip.position.y = -0.13;
    indexFinger.add(idxSeg, idxTip);
    wrist.add(indexFinger);

    // Remaining three curled fingers
    const otherFingers = new THREE.Group();
    otherFingers.position.set(side * 0.015, -0.12, 0.0);
    for (let f = 0; f < 3; f++) {
      const fMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.085, 6, 8), brushedDark);
      fMesh.position.set((f - 1) * 0.028 * side, -0.048, -0.005 * f);
      otherFingers.add(fMesh);
    }
    wrist.add(otherFingers);

    // Opposable thumb
    const thumb = new THREE.Group();
    thumb.position.set(-side * 0.065, -0.065, 0.02);
    thumb.rotation.z = -side * 0.55;
    const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.065, 6, 8), brushedDark);
    thumbMesh.position.y = -0.035;
    thumb.add(thumbMesh);
    wrist.add(thumb);

    return { shoulder, elbow, wrist, indexFinger, otherFingers, thumb };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Subtle downward cyan hover aura directly beneath NEXO (aerial weightlessness cue)
  const hoverHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.45), hoverHaloMat);
  hoverHalo.position.set(0, -1.26, 0);
  hoverHalo.rotation.x = -Math.PI * 0.35;
  floatGroup.add(hoverHalo);

  const dispose = () => {
    pelvisTex.dispose();
    haloTex.dispose();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return {
    root,
    floatGroup,
    bodyPivot,
    headPivot,
    eyesGroup,
    eyeL,
    eyeR,
    eyeMat,
    cyanRingMat,
    hoverHaloMat,
    hoverHalo,
    leftArm,
    rightArm,
    legL,
    legR,
    dispose,
  };
}
