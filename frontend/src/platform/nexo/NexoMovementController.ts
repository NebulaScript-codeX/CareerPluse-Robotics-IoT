import * as THREE from 'three';
import type { ScreenPoint } from './types';

/**
 * NexoMovementController — Smooth Catmull-Rom Floating Flight Controller.
 *
 * Manages NEXO's full-viewport aerial trajectory:
 *  1. Turns naturally toward the destination
 *  2. Accelerates smoothly along an arced Catmull-Rom spline
 *  3. Banks/tilts subtly with horizontal velocity
 *  4. Decelerates cleanly into the target hover zone
 *  5. Stabilizes into continuous weightless hovering
 */
export class NexoMovementController {
  public currentPos: ScreenPoint = { x: 340, y: 420 };
  public lookTarget: ScreenPoint = { x: 640, y: 380 };
  public bankAngle = 0; // Z roll from lateral speed
  public pitchAngle = 0; // X tilt from vertical/forward motion
  public isFlying = false;
  public velocityX = 0;
  public velocityY = 0;

  private curve: THREE.CatmullRomCurve3 | null = null;
  private flightElapsed = 0;
  private flightDuration = 0.9;
  private prevPos = { x: 340, y: 420 };
  private _sample = new THREE.Vector3();

  constructor(initialPos?: ScreenPoint) {
    if (initialPos) {
      this.currentPos = { ...initialPos };
      this.prevPos = { ...initialPos };
    }
  }

  snapTo(pos: ScreenPoint, lookAt?: ScreenPoint): void {
    this.currentPos = { ...pos };
    this.prevPos = { ...pos };
    if (lookAt) this.lookTarget = { ...lookAt };
    this.curve = null;
    this.isFlying = false;
    this.velocityX = 0;
    this.velocityY = 0;
    this.bankAngle = 0;
    this.pitchAngle = 0;
  }

  flyTo(target: ScreenPoint, lookAt: ScreenPoint, reducedMotion = false): void {
    this.lookTarget = { ...lookAt };
    const dx = target.x - this.currentPos.x;
    const dy = target.y - this.currentPos.y;
    const dist = Math.hypot(dx, dy);

    if (reducedMotion || dist < 14) {
      this.currentPos = { ...target };
      this.prevPos = { ...target };
      this.curve = null;
      this.isFlying = false;
      this.bankAngle = 0;
      this.pitchAngle = 0;
      return;
    }

    // Build gentle curved flight arc lifted slightly upward so NEXO glides naturally
    const p0 = new THREE.Vector3(this.currentPos.x, this.currentPos.y, 0);
    const p3 = new THREE.Vector3(target.x, target.y, 0);
    const arcLift = Math.min(72, Math.max(22, dist * 0.14));
    const p1 = new THREE.Vector3(
      this.currentPos.x + dx * 0.32,
      this.currentPos.y + dy * 0.25 - arcLift,
      0
    );
    const p2 = new THREE.Vector3(
      this.currentPos.x + dx * 0.72,
      this.currentPos.y + dy * 0.78 - arcLift * 0.45,
      0
    );

    this.curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
    this.flightElapsed = 0;
    this.flightDuration = THREE.MathUtils.clamp(dist / 520, 0.52, 1.25);
    this.isFlying = true;
  }

  /** Quintic-style smooth ease-in-out for natural acceleration & gentle deceleration */
  private easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  update(dt: number, elapsed: number, reducedMotion = false): void {
    const safeDt = Math.max(0.001, Math.min(dt, 0.05));
    this.prevPos.x = this.currentPos.x;
    this.prevPos.y = this.currentPos.y;

    if (this.isFlying && this.curve) {
      this.flightElapsed += safeDt;
      const rawT = Math.min(1, this.flightElapsed / this.flightDuration);
      const easedT = this.easeInOutCubic(rawT);
      this.curve.getPoint(easedT, this._sample);
      this.currentPos.x = this._sample.x;
      this.currentPos.y = this._sample.y;

      if (rawT >= 1) {
        this.isFlying = false;
        this.curve = null;
      }
    }

    // Smooth instantaneous velocity for physical banking & stabilization tilt
    const instVx = (this.currentPos.x - this.prevPos.x) / safeDt;
    const instVy = (this.currentPos.y - this.prevPos.y) / safeDt;
    const damp = 1 - Math.exp(-7 * safeDt);
    this.velocityX = THREE.MathUtils.lerp(this.velocityX, instVx, damp);
    this.velocityY = THREE.MathUtils.lerp(this.velocityY, instVy, damp);

    if (reducedMotion) {
      this.bankAngle = 0;
      this.pitchAngle = 0;
    } else {
      const targetBank = THREE.MathUtils.clamp(-this.velocityX * 0.00055, -0.28, 0.28);
      const targetPitch =
        THREE.MathUtils.clamp(this.velocityY * 0.00032, -0.18, 0.18) +
        Math.sin(elapsed * 1.4) * 0.025;
      this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, targetBank, damp);
      this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, targetPitch, damp);
    }
  }
}
