/**
 * Pure deterministic robotics physics & kinematics engine for CareerPluse Module 05.
 * Completely decoupled from React/Three.js so formulas remain testable and exact.
 */

export interface MassItem {
  id: string;
  label: string;
  massKg: number;
  x: number; // meters relative to chassis center
  y: number;
  z: number;
}

export interface CenterOfGravityResult {
  totalMassKg: number;
  x: number;
  y: number;
  z: number;
  stabilityScore: number; // 0..100
  tipRisk: 'LOW' | 'MODERATE' | 'HIGH';
  warning: string;
}

export function computeCenterOfGravity(
  items: MassItem[],
  halfLengthM = 0.11,
  halfWidthM = 0.075
): CenterOfGravityResult {
  const totalMassKg = items.reduce((sum, i) => sum + Math.max(0, i.massKg), 0);
  if (totalMassKg <= 0) {
    return {
      totalMassKg: 0,
      x: 0,
      y: 0,
      z: 0,
      stabilityScore: 100,
      tipRisk: 'LOW',
      warning: 'No masses placed on deck.',
    };
  }
  const x = items.reduce((s, i) => s + i.massKg * i.x, 0) / totalMassKg;
  const y = items.reduce((s, i) => s + i.massKg * i.y, 0) / totalMassKg;
  const z = items.reduce((s, i) => s + i.massKg * i.z, 0) / totalMassKg;

  const nx = Math.abs(x) / Math.max(0.01, halfLengthM);
  const nz = Math.abs(z) / Math.max(0.01, halfWidthM);
  const edgeRatio = Math.max(nx, nz);
  const heightPenalty = Math.max(0, (y - 0.045) * 450);
  const stabilityScore = Math.max(0, Math.min(100, Math.round(100 - edgeRatio * 68 - heightPenalty)));

  let tipRisk: 'LOW' | 'MODERATE' | 'HIGH' = 'LOW';
  let warning = 'CoG is centered and low — balanced traction and safe cornering.';
  if (edgeRatio > 0.68 || stabilityScore < 45) {
    tipRisk = 'HIGH';
    warning = 'CoG is too close to the chassis edge — risk of tipping or wheel slip during braking/turns.';
  } else if (edgeRatio > 0.42 || stabilityScore < 72) {
    tipRisk = 'MODERATE';
    warning = 'Uneven mass distribution detected — move heavy battery packs closer to the axle center.';
  }
  return { totalMassKg, x, y, z, stabilityScore, tipRisk, warning };
}

export interface DiffDriveState {
  x: number; // m
  z: number; // m
  theta: number; // rad (0 = +X forward)
  wheelAngleL: number;
  wheelAngleR: number;
}

export interface DiffDriveStepResult {
  next: DiffDriveState;
  linearVelMs: number; // v = r(wR + wL)/2
  angularVelRadS: number; // w = r(wR - wL)/L
  circumferenceM: number; // 2*pi*r
  turningRadiusM: number | null; // null when moving straight
}

export function stepDifferentialDrive(
  state: DiffDriveState,
  omegaL: number,
  omegaR: number,
  wheelRadiusM: number,
  wheelbaseM: number,
  dt: number
): DiffDriveStepResult {
  const linearVelMs = (wheelRadiusM * (omegaR + omegaL)) / 2;
  const angularVelRadS = (wheelRadiusM * (omegaR - omegaL)) / Math.max(0.05, wheelbaseM);
  const circumferenceM = 2 * Math.PI * wheelRadiusM;
  const turningRadiusM = Math.abs(angularVelRadS) < 1e-4 ? null : linearVelMs / angularVelRadS;

  const midTheta = state.theta + angularVelRadS * dt * 0.5;
  const x = state.x + Math.cos(midTheta) * linearVelMs * dt;
  const z = state.z - Math.sin(midTheta) * linearVelMs * dt;
  const theta = state.theta + angularVelRadS * dt;

  return {
    next: {
      x,
      z,
      theta,
      wheelAngleL: state.wheelAngleL + omegaL * dt,
      wheelAngleR: state.wheelAngleR + omegaR * dt,
    },
    linearVelMs,
    angularVelRadS,
    circumferenceM,
    turningRadiusM,
  };
}

export interface GearStage {
  driverTeeth: number;
  drivenTeeth: number;
}

export interface GearTrainResult {
  stageRatios: number[];
  totalRatio: number;
  outputRpm: number;
  idealOutputTorqueNm: number;
  actualOutputTorqueNm: number;
  inputPowerW: number;
  outputPowerW: number;
  totalEfficiency: number;
  outputSameDirection: boolean;
}

export function computeGearTrain(
  stages: GearStage[],
  inputRpm: number,
  inputTorqueNm: number,
  stageEfficiency = 0.92
): GearTrainResult {
  const safeEff = Math.max(0.4, Math.min(1.0, stageEfficiency));
  const stageRatios = stages.map((s) => Math.max(1, s.drivenTeeth) / Math.max(1, s.driverTeeth));
  const totalRatio = stageRatios.reduce((acc, r) => acc * r, 1);
  const totalEfficiency = Math.pow(safeEff, stages.length);
  const outputRpm = inputRpm / totalRatio;
  const idealOutputTorqueNm = inputTorqueNm * totalRatio;
  const actualOutputTorqueNm = idealOutputTorqueNm * totalEfficiency;
  const omegaIn = (inputRpm * 2 * Math.PI) / 60;
  const inputPowerW = inputTorqueNm * omegaIn;
  const outputPowerW = inputPowerW * totalEfficiency;
  // Each external gear mesh reverses rotation direction
  const outputSameDirection = stages.length % 2 === 0;

  return {
    stageRatios,
    totalRatio,
    outputRpm,
    idealOutputTorqueNm,
    actualOutputTorqueNm,
    inputPowerW,
    outputPowerW,
    totalEfficiency,
    outputSameDirection,
  };
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ArmLinkLengths {
  baseHeight: number; // meters
  l1: number; // shoulder -> elbow
  l2: number; // elbow -> wrist
  l3: number; // wrist -> tool tip
}

export interface ArmJointAnglesDeg {
  baseYaw: number;
  shoulder: number; // 0 = straight up, + = pitch forward
  elbow: number; // relative pitch
  wrist: number; // relative pitch
}

export interface ForwardKinematicsResult {
  shoulderPos: Vec3;
  elbowPos: Vec3;
  wristPos: Vec3;
  endEffectorPos: Vec3;
  radialReach: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function solveForwardKinematics3D(
  joints: ArmJointAnglesDeg,
  links: ArmLinkLengths
): ForwardKinematicsResult {
  const yaw = joints.baseYaw * DEG2RAD;
  const t1 = joints.shoulder * DEG2RAD;
  const t2 = (joints.shoulder + joints.elbow) * DEG2RAD;
  const t3 = (joints.shoulder + joints.elbow + joints.wrist) * DEG2RAD;

  const r1 = Math.sin(t1) * links.l1;
  const y1 = links.baseHeight + Math.cos(t1) * links.l1;

  const r2 = r1 + Math.sin(t2) * links.l2;
  const y2 = y1 + Math.cos(t2) * links.l2;

  const r3 = r2 + Math.sin(t3) * links.l3;
  const y3 = y2 + Math.cos(t3) * links.l3;

  const to3 = (r: number, y: number): Vec3 => ({
    x: r * Math.cos(yaw),
    y,
    z: -r * Math.sin(yaw),
  });

  return {
    shoulderPos: { x: 0, y: links.baseHeight, z: 0 },
    elbowPos: to3(r1, y1),
    wristPos: to3(r2, y2),
    endEffectorPos: to3(r3, y3),
    radialReach: Math.hypot(r3, y3 - links.baseHeight),
  };
}

export interface InverseKinematicsResult {
  reachable: boolean;
  singularity: boolean;
  reason: string;
  baseYaw: number;
  elbowUp: { shoulder: number; elbow: number; wrist: number };
  elbowDown: { shoulder: number; elbow: number; wrist: number };
  targetDistance: number;
  maxReach: number;
  minReach: number;
}

/**
 * Analytic 3-DOF law-of-cosines inverse kinematics solver positioning the wrist center
 * (with horizontal tool tip offset compensated). Clearly flags unreachable targets & singularities.
 */
export function solveInverseKinematicsPlanar(
  target: Vec3,
  links: ArmLinkLengths
): InverseKinematicsResult {
  const maxReach = links.l1 + links.l2;
  const minReach = Math.abs(links.l1 - links.l2) + 0.01;
  const baseYaw = Math.atan2(-target.z, target.x) * RAD2DEG;
  const rTarget = Math.hypot(target.x, target.z);
  const dy = target.y - links.baseHeight;
  const d = Math.hypot(rTarget, dy);

  if (d > maxReach - 0.002) {
    return {
      reachable: false,
      singularity: true,
      reason: `Target distance (${(d * 1000).toFixed(0)} mm) exceeds maximum arm reach (${(maxReach * 1000).toFixed(0)} mm).`,
      baseYaw,
      elbowUp: { shoulder: Math.atan2(rTarget, dy) * RAD2DEG, elbow: 0, wrist: 0 },
      elbowDown: { shoulder: Math.atan2(rTarget, dy) * RAD2DEG, elbow: 0, wrist: 0 },
      targetDistance: d,
      maxReach,
      minReach,
    };
  }
  if (d < minReach) {
    return {
      reachable: false,
      singularity: true,
      reason: `Target lies inside the minimum inner dead-zone (${(minReach * 1000).toFixed(0)} mm).`,
      baseYaw,
      elbowUp: { shoulder: -40, elbow: 150, wrist: 0 },
      elbowDown: { shoulder: 40, elbow: -150, wrist: 0 },
      targetDistance: d,
      maxReach,
      minReach,
    };
  }

  const cosE = Math.max(-1, Math.min(1, (d * d - links.l1 * links.l1 - links.l2 * links.l2) / (2 * links.l1 * links.l2)));
  const eRad = Math.acos(cosE);
  const alpha = Math.atan2(rTarget, dy); // angle from +Y vertical toward target
  const beta = Math.atan2(links.l2 * Math.sin(eRad), links.l1 + links.l2 * Math.cos(eRad));

  const sUp = (alpha - beta) * RAD2DEG;
  const eUp = eRad * RAD2DEG;
  const wUp = 90 - (sUp + eUp);

  const sDown = (alpha + beta) * RAD2DEG;
  const eDown = -eRad * RAD2DEG;
  const wDown = 90 - (sDown + eDown);

  const singularity = Math.abs(eUp) < 10 || Math.abs(eUp) > 170;

  return {
    reachable: true,
    singularity,
    reason: singularity
      ? 'Near kinematic singularity (arm nearly folded or fully extended) — joint velocities spike for small moves.'
      : 'Reachable target — two valid analytic solutions available (Elbow-Up and Elbow-Down).',
    baseYaw,
    elbowUp: { shoulder: sUp, elbow: eUp, wrist: wUp },
    elbowDown: { shoulder: sDown, elbow: eDown, wrist: wDown },
    targetDistance: d,
    maxReach,
    minReach,
  };
}
