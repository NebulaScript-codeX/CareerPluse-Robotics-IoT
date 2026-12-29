import type { LabAlert, TelemetryMetric } from '../../core/types';

export const ARM_BASE_H = 0.65;
export const ARM_L1 = 1.45;
export const ARM_L2 = 1.25;
export const ARM_L3 = 0.48; // wrist-to-TCP length
export const MAX_REACH = ARM_L1 + ARM_L2;

export interface ArmJoints {
  baseDeg: number; // -160..160
  shoulderDeg: number; // -65..85 (from vertical +Y)
  elbowDeg: number; // -135..135
  wristDeg: number; // -90..90
  gripperOpen: boolean;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ArmState extends ArmJoints {
  mode: 'fk' | 'ik';
  targetX: number;
  targetY: number;
  targetZ: number;
  motionSpeed: number; // 1..10
  blockPos: Vec3;
  blockHeld: boolean;
  blocksDelivered: number;
  outOfReach: boolean;
  tableCollision: boolean;
  sequenceRunning: boolean;
}

export const SOURCE_POS: Vec3 = { x: 1.55, y: 0.22, z: 0.75 };
export const TRAY_POS: Vec3 = { x: -1.45, y: 0.22, z: 0.95 };
export const MARKER_A: Vec3 = { x: 1.25, y: 1.15, z: 1.05 };
export const MARKER_B: Vec3 = { x: -1.1, y: 0.9, z: 0.8 };

export const INITIAL_ARM_STATE: ArmState = {
  mode: 'fk',
  baseDeg: 18,
  shoulderDeg: -16,
  elbowDeg: 58,
  wristDeg: -22,
  gripperOpen: true,
  targetX: MARKER_A.x,
  targetY: MARKER_A.y,
  targetZ: MARKER_A.z,
  motionSpeed: 5,
  blockPos: { ...SOURCE_POS },
  blockHeld: false,
  blocksDelivered: 0,
  outOfReach: false,
  tableCollision: false,
  sequenceRunning: false,
};

/** Exact planar-projected Forward Kinematics in robot world coordinates */
export function computeArmFK(j: ArmJoints): {
  base: Vec3;
  elbow: Vec3;
  wrist: Vec3;
  tcp: Vec3;
} {
  const psi = (j.baseDeg * Math.PI) / 180;
  const th1 = (j.shoulderDeg * Math.PI) / 180; // angle forward from +Y
  const th2 = th1 + (j.elbowDeg * Math.PI) / 180;
  const th3 = th2 + (j.wristDeg * Math.PI) / 180;

  const r1 = Math.sin(th1) * ARM_L1;
  const y1 = ARM_BASE_H + Math.cos(th1) * ARM_L1;

  const r2 = r1 + Math.sin(th2) * ARM_L2;
  const y2 = y1 + Math.cos(th2) * ARM_L2;

  const r3 = r2 + Math.sin(th3) * ARM_L3;
  const y3 = y2 + Math.cos(th3) * ARM_L3;

  const toWorld = (r: number, y: number): Vec3 => ({
    x: r * Math.sin(psi),
    y,
    z: r * Math.cos(psi),
  });

  return {
    base: { x: 0, y: ARM_BASE_H, z: 0 },
    elbow: toWorld(r1, y1),
    wrist: toWorld(r2, y2),
    tcp: toWorld(r3, y3),
  };
}

/** Analytical 3-DOF Inverse Kinematics for wrist/TCP target */
export function solveArmIK(tx: number, ty: number, tz: number): {
  baseDeg: number;
  shoulderDeg: number;
  elbowDeg: number;
  wristDeg: number;
  clamped: boolean;
} {
  const psi = Math.atan2(tx, tz);
  const rTcp = Math.hypot(tx, tz);

  // Place wrist straight above TCP slightly for clean pick/reach posture
  const wristR = Math.max(0.05, rTcp);
  const wristY = ty + ARM_L3;

  const dr = wristR;
  const dy = wristY - ARM_BASE_H;
  const rawDist = Math.hypot(dr, dy);
  const maxD = MAX_REACH - 0.04;
  const minD = Math.abs(ARM_L1 - ARM_L2) + 0.06;
  const clamped = rawDist > maxD || rawDist < minD;
  const dist = Math.max(minD, Math.min(maxD, rawDist));

  // Law of cosines for elbow angle
  const cosElbow = (dist * dist - ARM_L1 * ARM_L1 - ARM_L2 * ARM_L2) / (2 * ARM_L1 * ARM_L2);
  const elbowRad = Math.acos(Math.max(-1, Math.min(1, cosElbow)));

  // Angle from +Y axis to target vector
  const alpha = Math.atan2(dr, dy);
  const beta = Math.atan2(ARM_L2 * Math.sin(elbowRad), ARM_L1 + ARM_L2 * Math.cos(elbowRad));
  const shoulderRad = alpha - beta;

  // Keep wrist pointing downward toward target (th3 ≈ PI)
  const wristRad = Math.PI - (shoulderRad + elbowRad);

  const clampDeg = (d: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, d));

  return {
    baseDeg: clampDeg((psi * 180) / Math.PI, -160, 160),
    shoulderDeg: clampDeg((shoulderRad * 180) / Math.PI, -65, 85),
    elbowDeg: clampDeg((elbowRad * 180) / Math.PI, -135, 135),
    wristDeg: clampDeg((wristRad * 180) / Math.PI, -120, 120),
    clamped,
  };
}

export function getArmTelemetry(s: ArmState, activeMission: number): {
  fk: ReturnType<typeof computeArmFK>;
  targetError: number;
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const fk = computeArmFK(s);
  const goal = activeMission === 1 ? MARKER_B : activeMission === 0 ? MARKER_A : { x: s.targetX, y: s.targetY, z: s.targetZ };
  const targetError = Math.hypot(fk.tcp.x - goal.x, fk.tcp.y - goal.y, fk.tcp.z - goal.z);
  const tableHit = fk.tcp.y < 0.14;
  const alerts: LabAlert[] = [];

  if (tableHit) {
    alerts.push({
      id: 'col',
      severity: 'error',
      title: 'Worktable Collision Risk',
      detail: `End-effector height (${fk.tcp.y.toFixed(2)} m) dipped below safe table clearance.`,
    });
  }
  if (s.outOfReach) {
    alerts.push({
      id: 'reach',
      severity: 'warning',
      title: 'Target Clamped to Reach Sphere',
      detail: 'Requested coordinates exceed arm link envelope (2.70 m max).',
    });
  }

  return {
    fk,
    targetError,
    telemetry: [
      { label: 'TCP X/Y/Z', value: `${fk.tcp.x.toFixed(1)},${fk.tcp.y.toFixed(1)},${fk.tcp.z.toFixed(1)}`, unit: 'm', state: 'neutral' },
      { label: 'Target Error', value: targetError.toFixed(2), unit: 'm', state: targetError <= 0.25 ? 'nominal' : 'warning' },
      { label: 'Gripper', value: s.blockHeld ? 'HOLDING' : s.gripperOpen ? 'OPEN' : 'CLOSED', state: s.blockHeld ? 'nominal' : 'neutral' },
      { label: 'Transferred', value: String(s.blocksDelivered), state: s.blocksDelivered >= 1 ? 'nominal' : 'neutral' },
      { label: 'Table Clear', value: tableHit ? 'COLLIDE' : 'SAFE', state: tableHit ? 'fault' : 'nominal' },
    ],
    alerts,
  };
}

export function validateArmMission(
  missionIndex: number,
  s: ArmState,
  targetError: number
): { passed: boolean; statusText: string } {
  if (missionIndex === 0) {
    const ok = targetError <= 0.28 && !s.tableCollision;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `Error ${targetError.toFixed(2)} m` };
  }
  if (missionIndex === 1) {
    const ok = s.mode === 'ik' && targetError <= 0.14;
    return { passed: ok, statusText: ok ? 'VERIFIED' : `IK Err ${targetError.toFixed(2)} m` };
  }
  const ok = s.blocksDelivered >= 1;
  return { passed: ok, statusText: ok ? 'VERIFIED' : `${s.blocksDelivered}/1 Delivered` };
}
