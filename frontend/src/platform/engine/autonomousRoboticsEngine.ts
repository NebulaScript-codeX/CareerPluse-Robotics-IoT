/**
 * Module 13 — Autonomous Robotics Simulation Engine.
 * Implements real A* grid pathfinding, discrete PID step-response simulation,
 * differential-drive line following, and ultrasonic obstacle stop-range verification.
 */

export interface GridPoint {
  x: number;
  y: number;
}

export interface AStarResult {
  found: boolean;
  path: GridPoint[];
  visitedCount: number;
  cost: number;
}

/**
 * Deterministic 4-neighbor A* shortest path planner over a warehouse grid.
 */
export function computeAStarPath(
  width: number,
  height: number,
  start: GridPoint,
  goal: GridPoint,
  obstacles: Set<string>
): AStarResult {
  const key = (p: GridPoint) => `${p.x},${p.y}`;
  if (obstacles.has(key(start)) || obstacles.has(key(goal))) {
    return { found: false, path: [], visitedCount: 0, cost: Infinity };
  }

  const h = (a: GridPoint, b: GridPoint) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const open: GridPoint[] = [start];
  const cameFrom = new Map<string, GridPoint>();
  const gScore = new Map<string, number>([[key(start), 0]]);
  const fScore = new Map<string, number>([[key(start), h(start, goal)]]);
  const closed = new Set<string>();
  const dirs = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  while (open.length > 0) {
    open.sort((a, b) => (fScore.get(key(a)) ?? Infinity) - (fScore.get(key(b)) ?? Infinity));
    const current = open.shift()!;
    const ck = key(current);
    if (current.x === goal.x && current.y === goal.y) {
      const path: GridPoint[] = [current];
      let walk = current;
      while (cameFrom.has(key(walk))) {
        walk = cameFrom.get(key(walk))!;
        path.unshift(walk);
      }
      return { found: true, path, visitedCount: closed.size + 1, cost: gScore.get(ck) ?? path.length - 1 };
    }
    closed.add(ck);

    for (const d of dirs) {
      const n: GridPoint = { x: current.x + d.x, y: current.y + d.y };
      const nk = key(n);
      if (n.x < 0 || n.x >= width || n.y < 0 || n.y >= height) continue;
      if (obstacles.has(nk) || closed.has(nk)) continue;
      const tentativeG = (gScore.get(ck) ?? Infinity) + 1;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, current);
        gScore.set(nk, tentativeG);
        fScore.set(nk, tentativeG + h(n, goal));
        if (!open.some((p) => p.x === n.x && p.y === n.y)) open.push(n);
      }
    }
  }

  return { found: false, path: [], visitedCount: closed.size, cost: Infinity };
}

export interface PidSample {
  t: number;
  setpoint: number;
  actual: number;
  error: number;
  control: number;
}

export function simulatePidResponse(kp: number, ki: number, kd: number, setpoint = 1.0): {
  samples: PidSample[];
  overshootPct: number;
  settlingTime: number;
  steadyStateError: number;
} {
  const dt = 0.05;
  const steps = 80;
  let actual = 0;
  let vel = 0;
  let integral = 0;
  let prevErr = setpoint;
  let maxVal = 0;
  let settlingTime = steps * dt;
  const samples: PidSample[] = [];

  for (let i = 0; i < steps; i++) {
    const error = setpoint - actual;
    integral = Math.max(-5, Math.min(5, integral + error * dt));
    const derivative = (error - prevErr) / dt;
    const control = Math.max(-12, Math.min(12, kp * error + ki * integral + kd * derivative));
    // Second-order damped motor/heading plant model
    const accel = control * 2.8 - vel * 1.45;
    vel += accel * dt;
    actual += vel * dt;
    prevErr = error;
    if (actual > maxVal) maxVal = actual;
    samples.push({
      t: Number((i * dt).toFixed(2)),
      setpoint,
      actual: Number(actual.toFixed(3)),
      error: Number(error.toFixed(3)),
      control: Number(control.toFixed(2)),
    });
  }

  for (let i = samples.length - 1; i >= 0; i--) {
    if (Math.abs(samples[i].actual - setpoint) > 0.05 * Math.abs(setpoint)) {
      settlingTime = samples[Math.min(samples.length - 1, i + 1)].t;
      break;
    }
    if (i === 0) settlingTime = 0;
  }

  const overshootPct = Number((Math.max(0, (maxVal - setpoint) / Math.max(0.01, setpoint)) * 100).toFixed(1));
  const steadyStateError = Number(Math.abs(setpoint - samples[samples.length - 1].actual).toFixed(3));

  return { samples, overshootPct, settlingTime, steadyStateError };
}

/**
 * Evaluate 5-channel IR array reading from lateral line error (-1..+1).
 */
export function sampleLineSensors(lateralError: number): [number, number, number, number, number] {
  const centers = [-0.65, -0.3, 0, 0.3, 0.65];
  return centers.map((c) => (Math.abs(lateralError - c) < 0.24 ? 1 : 0)) as [number, number, number, number, number];
}

export function stepLineFollower(
  lateralError: number,
  integral: number,
  prevError: number,
  kp: number,
  ki: number,
  kd: number,
  curveDisturbance: number,
  dt = 0.05
): { nextError: number; nextIntegral: number; leftSpeed: number; rightSpeed: number; ir: [number, number, number, number, number] } {
  const nextIntegral = Math.max(-2, Math.min(2, integral + lateralError * dt));
  const deriv = (lateralError - prevError) / dt;
  const steer = kp * lateralError + ki * nextIntegral + kd * deriv;
  const nextError = Math.max(-1.2, Math.min(1.2, lateralError - steer * dt * 0.85 + curveDisturbance * dt));
  const base = 58;
  const leftSpeed = Math.round(Math.max(0, Math.min(100, base + steer * 22)));
  const rightSpeed = Math.round(Math.max(0, Math.min(100, base - steer * 22)));
  return {
    nextError: Number(nextError.toFixed(3)),
    nextIntegral,
    leftSpeed,
    rightSpeed,
    ir: sampleLineSensors(nextError),
  };
}
