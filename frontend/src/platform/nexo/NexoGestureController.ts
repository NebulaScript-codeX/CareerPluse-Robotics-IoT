import * as THREE from 'three';
import type { NexoCharacterRig, NexoHandRig } from './NexoCharacter';
import type { NexoGesture, NexoMood, ScreenPoint } from './types';

/**
 * NexoGestureController — Procedural Articulated Gesture & Expression Engine.
 *
 * Drives smooth coordinated poses across:
 *   - Floating hover & breathing rhythm
 *   - Head look-at & expressive eye glances/blinks
 *   - Left & right arm articulation (shoulder, elbow, wrist, index finger pointing!)
 *   - Mood-driven cyan / teal / amber eye & ring illumination
 *   - Zero abrupt snapping — all rotations smoothly damped.
 */

const _moodColor = new THREE.Color(0x3ce0ff);
const _ringColor = new THREE.Color(0x1ec8ff);

function dampArm(
  arm: NexoHandRig,
  sX: number,
  sY: number,
  sZ: number,
  eX: number,
  eZ: number,
  wX: number,
  indexExt: number,
  curledX: number,
  damp: number
) {
  arm.shoulder.rotation.x = THREE.MathUtils.lerp(arm.shoulder.rotation.x, sX, damp);
  arm.shoulder.rotation.y = THREE.MathUtils.lerp(arm.shoulder.rotation.y, sY, damp);
  arm.shoulder.rotation.z = THREE.MathUtils.lerp(arm.shoulder.rotation.z, sZ, damp);
  arm.elbow.rotation.x = THREE.MathUtils.lerp(arm.elbow.rotation.x, eX, damp);
  arm.elbow.rotation.z = THREE.MathUtils.lerp(arm.elbow.rotation.z, eZ, damp);
  arm.wrist.rotation.x = THREE.MathUtils.lerp(arm.wrist.rotation.x, wX, damp);
  // Index extends straight when pointing; other fingers curl inward cleanly
  arm.indexFinger.rotation.x = THREE.MathUtils.lerp(arm.indexFinger.rotation.x, indexExt, damp);
  arm.otherFingers.rotation.x = THREE.MathUtils.lerp(arm.otherFingers.rotation.x, curledX, damp);
}

export class NexoGestureController {
  private blinkTimer = 3.2;
  private blinkProgress = 0; // 0 = open, 1 = closed

  update(
    rig: NexoCharacterRig,
    dt: number,
    elapsed: number,
    gesture: NexoGesture,
    mood: NexoMood,
    currentPos: ScreenPoint,
    lookTarget: ScreenPoint,
    bankAngle: number,
    pitchAngle: number,
    reducedMotion = false
  ): void {
    const safeDt = Math.min(dt, 0.05);
    const damp = 1 - Math.exp(-7.5 * safeDt);
    const fastDamp = 1 - Math.exp(-13 * safeDt);

    // ── Continuous aerial floating hover ──
    const hoverBob = reducedMotion
      ? 0
      : Math.sin(elapsed * 2.2) * 0.065 + Math.sin(elapsed * 1.15) * 0.025;
    const celebrateBounce = gesture === 'celebrate' && !reducedMotion ? Math.abs(Math.sin(elapsed * 7.2)) * 0.14 : 0;
    rig.floatGroup.position.y = hoverBob + celebrateBounce;

    // Gentle thruster halo pulse matching height
    const haloScale = 0.96 - hoverBob * 0.9;
    rig.hoverHalo.scale.set(haloScale, haloScale, 1);
    rig.hoverHaloMat.opacity = gesture === 'celebrate' ? 0.9 : 0.62 - hoverBob * 0.8;

    // ── Subtle floating leg sway (never walking!) ──
    const legSway = reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.05;
    rig.legL.rotation.x = -0.1 + legSway;
    rig.legR.rotation.x = -0.1 - legSway * 0.8;

    // ── Body orientation & banking toward look target ──
    const dx = lookTarget.x - currentPos.x;
    const dy = lookTarget.y - currentPos.y;
    const targetBodyYaw = THREE.MathUtils.clamp(dx * 0.0014, -0.52, 0.52);

    rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, targetBodyYaw, damp);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, bankAngle, damp);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, pitchAngle, damp);

    // ── Head tracking & expressive gesture nods/tilts ──
    let headYaw = THREE.MathUtils.clamp(dx * 0.0011, -0.45, 0.45);
    let headPitch = THREE.MathUtils.clamp(dy * 0.0009, -0.28, 0.34);
    let headRoll = 0;

    if (gesture === 'think') {
      headRoll = 0.14;
      headPitch = -0.06;
    } else if (gesture === 'confirm' && !reducedMotion) {
      headPitch += Math.sin(elapsed * 9.5) * 0.14;
    } else if (gesture === 'warn' && !reducedMotion) {
      headYaw += Math.sin(elapsed * 10.5) * 0.14;
    } else if (gesture === 'celebrate' && !reducedMotion) {
      headRoll = Math.sin(elapsed * 6.0) * 0.08;
      headPitch = -0.1;
    } else if (gesture === 'neutral' && !reducedMotion) {
      headRoll = Math.sin(elapsed * 0.9) * 0.03;
    }

    rig.headPivot.rotation.y = THREE.MathUtils.lerp(rig.headPivot.rotation.y, headYaw, damp);
    rig.headPivot.rotation.x = THREE.MathUtils.lerp(rig.headPivot.rotation.x, headPitch, damp);
    rig.headPivot.rotation.z = THREE.MathUtils.lerp(rig.headPivot.rotation.z, headRoll, damp);

    // ── Eye color & subtle mood illumination (preserving cyan identity) ──
    if (mood === 'happy') {
      _moodColor.setHex(0x4fffe0);
      _ringColor.setHex(0x28e5c0);
    } else if (mood === 'warning') {
      _moodColor.setHex(0xffb44c);
      _ringColor.setHex(0xf59e0b);
    } else if (mood === 'focused') {
      _moodColor.setHex(0x52e5ff);
      _ringColor.setHex(0x0ea5e9);
    } else if (mood === 'thinking') {
      _moodColor.setHex(0x7ae3ff);
      _ringColor.setHex(0x38bdf8);
    } else {
      _moodColor.setHex(0x3ce0ff);
      _ringColor.setHex(0x1ec8ff);
    }

    rig.eyeMat.color.lerp(_moodColor, damp);
    rig.cyanRingMat.color.lerp(_ringColor, damp);
    rig.cyanRingMat.emissive.lerp(_ringColor, damp);

    // ── Natural automatic eye blink + directional glance ──
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkProgress = 1;
      this.blinkTimer = 2.8 + Math.random() * 2.4;
    }
    this.blinkProgress = Math.max(0, this.blinkProgress - safeDt * 7.5);
    const blinkScaleY = this.blinkProgress > 0 ? Math.max(0.12, 1 - Math.sin(this.blinkProgress * Math.PI) * 0.92) : 1;

    const moodScaleY =
      mood === 'happy' ? 0.82 : mood === 'thinking' ? 0.78 : mood === 'focused' ? 1.06 : 1.0;
    const eyeScaleY = blinkScaleY * moodScaleY;
    rig.eyeL.scale.y = THREE.MathUtils.lerp(rig.eyeL.scale.y, eyeScaleY, fastDamp);
    rig.eyeR.scale.y = THREE.MathUtils.lerp(rig.eyeR.scale.y, eyeScaleY, fastDamp);

    // Subtle eye offset inside visor following look target
    const eyeOffX = THREE.MathUtils.clamp(dx * 0.00018, -0.045, 0.045);
    const eyeOffY = THREE.MathUtils.clamp(-dy * 0.00012, -0.025, 0.025);
    rig.eyesGroup.position.x = THREE.MathUtils.lerp(rig.eyesGroup.position.x, eyeOffX, damp);
    rig.eyesGroup.position.y = THREE.MathUtils.lerp(rig.eyesGroup.position.y, 0.035 + eyeOffY, damp);

    // ── Articulated arm gestures (Left & Right + Finger pointing) ──
    const sway = reducedMotion ? 0 : Math.sin(elapsed * 2.0) * 0.04;
    const wave = reducedMotion ? 0 : Math.sin(elapsed * 8.5) * 0.24;

    switch (gesture) {
      case 'point_left': {
        // Left arm extends horizontally left toward inventory / target, index straight!
        dampArm(rig.leftArm, -0.35, -0.18, -1.25, -0.1, 0.08, -0.15, 0.0, 0.95, damp);
        // Right arm relaxes naturally
        dampArm(rig.rightArm, 0.12 + sway, 0, 0.24, -0.45, 0, 0.0, 0.25, 0.35, damp);
        break;
      }
      case 'point_right': {
        // Right arm extends right toward breadboard / workbench / code editor, index straight!
        dampArm(rig.rightArm, -0.35, 0.18, 1.25, -0.1, -0.08, -0.15, 0.0, 0.95, damp);
        // Left arm relaxes naturally
        dampArm(rig.leftArm, 0.12 - sway, 0, -0.24, -0.45, 0, 0.0, 0.25, 0.35, damp);
        break;
      }
      case 'welcome': {
        // Friendly waving right arm, open relaxed left arm
        dampArm(rig.rightArm, -0.45, 0.15, 1.55 + wave, -0.55, -0.25, -0.2, 0.05, 0.08, damp);
        dampArm(rig.leftArm, 0.1, 0, -0.32 - sway, -0.38, 0, 0.0, 0.15, 0.2, damp);
        break;
      }
      case 'celebrate': {
        // Both arms lifted joyfully!
        const cheer = reducedMotion ? 0 : Math.sin(elapsed * 7.5) * 0.18;
        dampArm(rig.leftArm, -0.55, -0.1, -2.15 - cheer, -0.35, 0.12, 0, 0.05, 0.1, damp);
        dampArm(rig.rightArm, -0.55, 0.1, 2.15 + cheer, -0.35, -0.12, 0, 0.05, 0.1, damp);
        break;
      }
      case 'confirm': {
        // Open affirmative presentation gesture
        dampArm(rig.rightArm, -0.6, 0.22, 0.85, -0.75, -0.15, -0.25, 0.0, 0.45, damp);
        dampArm(rig.leftArm, 0.14 - sway, 0, -0.24, -0.42, 0, 0, 0.2, 0.3, damp);
        break;
      }
      case 'think': {
        // Right hand gently raised toward chin
        dampArm(rig.rightArm, -1.15, -0.28, 0.35, -1.35, 0.15, 0.1, 0.12, 0.65, damp);
        dampArm(rig.leftArm, 0.18, 0, -0.22, -0.65, 0, 0, 0.2, 0.35, damp);
        break;
      }
      case 'warn': {
        // Attentive raised left/right hand signalling caution
        dampArm(rig.leftArm, -0.75, 0, -0.95, -0.65, 0.15, 0, 0.0, 0.05, damp);
        dampArm(rig.rightArm, 0.12, 0, 0.25, -0.45, 0, 0, 0.2, 0.3, damp);
        break;
      }
      case 'look_at': {
        dampArm(rig.leftArm, 0.1 + sway, 0, -0.28, -0.42, 0, 0, 0.15, 0.25, damp);
        dampArm(rig.rightArm, -0.15 - sway, 0.1, 0.42, -0.52, 0, 0, 0.12, 0.22, damp);
        break;
      }
      case 'neutral':
      default: {
        // Balanced relaxed aerial hovering arms matching reference image
        dampArm(rig.leftArm, 0.1 + sway, 0, -0.28 - sway * 0.6, -0.4, 0, 0, 0.14, 0.22, damp);
        dampArm(rig.rightArm, -0.18 - sway, 0.1, 0.5 + sway * 0.6, -0.58, 0, -0.08, 0.12, 0.2, damp);
        break;
      }
    }
  }
}
