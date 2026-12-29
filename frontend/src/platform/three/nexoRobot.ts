import * as THREE from 'three';

/**
 * NEXO — CareerPluse 3D Articulated Robot Instructor.
 *
 * Industrial engineering aesthetic: matte ceramic white shell, anodized charcoal
 * joints, muted yellow subtle accent collar. Positioned cleanly to the upper-left
 * side of the workbench so it never obstructs the student's circuit.
 *
 * Computes real 3D vector orientation toward actual target world coordinates
 * for head look-at and articulated pointing arm kinematics.
 */
export interface NexoRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  rightShoulder: THREE.Group;
  rightForearm: THREE.Group;
  leftShoulder: THREE.Group;
  statusRingMat: THREE.MeshStandardMaterial;
  update: (dt: number, elapsed: number, targetWorldPos: THREE.Vector3 | null, mood: 'idle' | 'point' | 'confirm' | 'warn') => void;
}

const _targetLocal = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _defaultArmDir = new THREE.Vector3(0, -1, 0);
const _targetQuat = new THREE.Quaternion();
const _headLookQuat = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();

export function createNexoRobot(): NexoRig {
  const root = new THREE.Group();
  root.name = 'NEXO_Robot';

  const ceramicWhite = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.34, metalness: 0.08 });
  const anodizedDark = new THREE.MeshStandardMaterial({ color: 0x26282c, roughness: 0.42, metalness: 0.45 });
  const brushedAlum = new THREE.MeshStandardMaterial({ color: 0xb5bac2, roughness: 0.28, metalness: 0.8 });
  const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x101318, roughness: 0.08, metalness: 0.3, clearcoat: 1.0 });
  const statusRingMat = new THREE.MeshStandardMaterial({
    color: 0xc7a42e,
    emissive: new THREE.Color(0xc7a42e),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.4,
  });

  // Pedestal base grounded at y = 0
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.14, 32), anodizedDark);
  basePlate.position.y = 0.07;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  root.add(basePlate);

  const accentRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.025, 12, 48), statusRingMat);
  accentRing.rotation.x = Math.PI / 2;
  accentRing.position.y = 0.14;
  root.add(accentRing);

  // Tapered support mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.92, 20), brushedAlum);
  mast.position.y = 0.56;
  mast.castShadow = true;
  root.add(mast);

  // Articulated torso pivot
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 1.18;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.29, 0.74, 24), ceramicWhite);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const chestBand = new THREE.Mesh(new THREE.CylinderGeometry(0.388, 0.37, 0.1, 24), anodizedDark);
  chestBand.position.y = 0.18;
  bodyPivot.add(chestBand);

  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), statusRingMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.18, 0.375);
  bodyPivot.add(emblem);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16), anodizedDark);
  neck.position.y = 0.44;
  bodyPivot.add(neck);

  // Expressive head pivot
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.7;
  bodyPivot.add(headPivot);

  const headShell = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.48), ceramicWhite);
  headShell.castShadow = true;
  headPivot.add(headShell);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.06), visorMat);
  visor.position.set(0, 0.02, 0.23);
  headPivot.add(visor);

  // Expressive subtle eyes (clean geometric lenses, no childish cartoons)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xe7ce68 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.02), eyeMat);
  eyeL.position.set(-0.14, 0.03, 0.265);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;
  headPivot.add(eyeL, eyeR);

  // Subtle ear antenna fins
  const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), anodizedDark);
  earL.rotation.z = Math.PI / 2;
  earL.position.set(-0.37, 0.02, 0);
  const earR = earL.clone();
  earR.position.x = 0.37;
  headPivot.add(earL, earR);

  // Right pointing arm (facing workbench)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.45, 0.2, 0);
  bodyPivot.add(rightShoulder);

  const rBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), anodizedDark);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.48, 14), ceramicWhite);
  rUpper.position.y = -0.26;
  rUpper.castShadow = true;
  rightShoulder.add(rBall, rUpper);

  const rightForearm = new THREE.Group();
  rightForearm.position.y = -0.5;
  rightShoulder.add(rightForearm);

  const rElbow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), brushedAlum);
  const rLower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.48, 14), anodizedDark);
  rLower.position.y = -0.24;
  const rTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 12), statusRingMat);
  rTip.rotation.x = Math.PI;
  rTip.position.y = -0.52;
  rightForearm.add(rElbow, rLower, rTip);

  // Left stabilizing arm
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.45, 0.2, 0);
  bodyPivot.add(leftShoulder);
  const lBall = rBall.clone();
  const lUpper = rUpper.clone();
  const lLower = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.38, 14), anodizedDark);
  lLower.position.set(0, -0.64, 0.08);
  lLower.rotation.x = -0.35;
  leftShoulder.add(lBall, lUpper, lLower);

  let moodColorTarget = new THREE.Color(0xc7a42e);

  function update(
    dt: number,
    elapsed: number,
    targetWorldPos: THREE.Vector3 | null,
    mood: 'idle' | 'point' | 'confirm' | 'warn'
  ) {
    const damp = 1 - Math.exp(-6 * Math.min(dt, 0.05));

    // Gentle breathing bob
    bodyPivot.position.y = 1.18 + Math.sin(elapsed * 2.1) * 0.028;

    if (mood === 'confirm') moodColorTarget.setHex(0x1d6e48);
    else if (mood === 'warn') moodColorTarget.setHex(0xb42318);
    else moodColorTarget.setHex(0xc7a42e);
    statusRingMat.color.lerp(moodColorTarget, damp);
    statusRingMat.emissive.lerp(moodColorTarget, damp);
    (eyeL.material as THREE.MeshBasicMaterial).color.lerp(moodColorTarget, damp);

    // Subtle confirm nod
    const nod = mood === 'confirm' ? Math.sin(elapsed * 9) * 0.14 : 0;

    if (targetWorldPos) {
      // Orient head accurately toward real 3D target coordinates
      headPivot.parent!.worldToLocal(_targetLocal.copy(targetWorldPos));
      _lookMat.lookAt(headPivot.position, _targetLocal, _up);
      // Convert look direction (negative Z in Matrix4.lookAt) to face +Z toward target
      _headLookQuat.setFromRotationMatrix(_lookMat);
      const euler = new THREE.Euler().setFromQuaternion(_headLookQuat, 'YXZ');
      const clampedY = THREE.MathUtils.clamp(euler.y + Math.PI, -1.1, 1.1);
      const clampedX = THREE.MathUtils.clamp(-euler.x + nod, -0.45, 0.55);
      _headLookQuat.setFromEuler(new THREE.Euler(clampedX, clampedY, 0, 'YXZ'));
      headPivot.quaternion.slerp(_headLookQuat, damp);

      // Compute TRUE pointing vector for rightShoulder -> targetWorldPos
      rightShoulder.parent!.worldToLocal(_targetLocal.copy(targetWorldPos));
      _dir.copy(_targetLocal).sub(rightShoulder.position).normalize();
      _targetQuat.setFromUnitVectors(_defaultArmDir, _dir);
      rightShoulder.quaternion.slerp(_targetQuat, damp);
      rightForearm.rotation.x = THREE.MathUtils.lerp(rightForearm.rotation.x, 0.08, damp);
    } else {
      _headLookQuat.setFromEuler(new THREE.Euler(nod + Math.sin(elapsed * 1.1) * 0.04, 0.25, 0, 'YXZ'));
      headPivot.quaternion.slerp(_headLookQuat, damp);
      _targetQuat.setFromEuler(new THREE.Euler(0.18 + Math.sin(elapsed * 1.8) * 0.05, 0, 0.18));
      rightShoulder.quaternion.slerp(_targetQuat, damp);
      rightForearm.rotation.x = THREE.MathUtils.lerp(rightForearm.rotation.x, -0.45, damp);
    }

    // Subtle idle left arm
    leftShoulder.rotation.z = THREE.MathUtils.lerp(leftShoulder.rotation.z, -0.18 - Math.sin(elapsed * 1.6) * 0.04, damp);
  }

  return { root, bodyPivot, headPivot, rightShoulder, rightForearm, leftShoulder, statusRingMat, update };
}
