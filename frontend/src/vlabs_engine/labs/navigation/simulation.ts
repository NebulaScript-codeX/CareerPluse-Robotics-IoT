import type { LabAlert, TelemetryMetric } from '../../core/types';

export interface Obstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface NavState {
  running: boolean;
  robotX: number;
  robotZ: number;
  heading: number; // rad (0 = +X? we use atan2(dz, dx))
  velocity: number;
  targetX: number;
  targetZ: number;
  cruiseSpeed: number;
  sensorRange: number;
  avoidanceEnabled: boolean;
  obstacles: Obstacle[];
  path: [number, number][];
  rayDistances: number[]; // 5 beams
  collisions: number;
  distanceTraveled: number;
  elapsedSec: number;
  reachedGoal: boolean;
  noPath: boolean;
}

export const ARENA_HALF = 8;
export const START_POS: [number, number] = [-6, 5];

export const INITIAL_OBSTACLES: Obstacle[] = [
  { id: 'obs-1', x: -1.5, z: 1.5, radius: 0.9 },
  { id: 'obs-2', x: 1.5, z: -1.0, radius: 0.9 },
  { id: 'obs-3', x: 0.0, z: 3.5, radius: 0.85 },
];

export function planAStarPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  obstacles: Obstacle[]
): [number, number][] {
  const min = -ARENA_HALF + 1;
  const max = ARENA_HALF - 1;
  const snap = (v: number) => Math.max(min, Math.min(max, Math.round(v)));
  const sx = snap(startX);
  const sz = snap(startZ);
  const gx = snap(goalX);
  const gz = snap(goalZ);

  const isBlocked = (x: number, z: number) => {
    if (x < min || x > max || z < min || z > max) return true;
    for (const o of obstacles) {
      if (Math.hypot(x - o.x, z - o.z) < o.radius + 0.68) return true;
    }
    return false;
  };

  if (isBlocked(gx, gz)) return [];

  const key = (x: number, z: number) => `${x},${z}`;
  const open: { x: number; z: number; g: number; f: number }[] = [
    { x: sx, z: sz, g: 0, f: Math.hypot(gx - sx, gz - sz) },
  ];
  const cameFrom = new Map<string, [number, number]>();
  const gScore = new Map<string, number>([[key(sx, sz), 0]]);
  const closed = new Set<string>();

  const dirs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let iter = 0;
  while (open.length > 0 && iter++ < 900) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift()!;
    const ck = key(cur.x, cur.z);
    if (cur.x === gx && cur.z === gz) {
      const path: [number, number][] = [[goalX, goalZ]];
      let trace: [number, number] | undefined = [cur.x, cur.z];
      while (trace) {
        path.push(trace);
        trace = cameFrom.get(key(trace[0], trace[1]));
      }
      return path.reverse();
    }
    closed.add(ck);

    for (const [dx, dz] of dirs) {
      const nx = cur.x + dx;
      const nz = cur.z + dz;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;
      if (!(nx === sx && nz === sz) && isBlocked(nx, nz)) continue;
      const step = dx !== 0 && dz !== 0 ? 1.414 : 1;
      const tentativeG = cur.g + step;
      if (tentativeG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, [cur.x, cur.z]);
        gScore.set(nk, tentativeG);
        open.push({ x: nx, z: nz, g: tentativeG, f: tentativeG + Math.hypot(gx - nx, gz - nz) });
      }
    }
  }
  return [];
}

export function castLidarFan(
  rx: number,
  rz: number,
  heading: number,
  maxRange: number,
  obstacles: Obstacle[]
): number[] {
  const angles = [-0.7, -0.35, 0, 0.35, 0.7];
  return angles.map((rel) => {
    const a = heading + rel;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    let best = maxRange;

    // Wall intersections
    for (const bound of [-ARENA_HALF, ARENA_HALF]) {
      if (Math.abs(dx) > 1e-4) {
        const t = (bound - rx) / dx;
        if (t > 0 && t < best) best = t;
      }
      if (Math.abs(dz) > 1e-4) {
        const t = (bound - rz) / dz;
        if (t > 0 && t < best) best = t;
      }
    }

    // Obstacle circle intersections
    for (const o of obstacles) {
      const fx = rx - o.x;
      const fz = rz - o.z;
      const b = 2 * (fx * dx + fz * dz);
      const c = fx * fx + fz * fz - o.radius * o.radius;
      const disc = b * b - 4 * c;
      if (disc >= 0) {
        const t = (-b - Math.sqrt(disc)) / 2;
        if (t > 0.05 && t < best) best = t;
      }
    }
    return best;
  });
}

export function createInitialNavState(): NavState {
  const path = planAStarPath(START_POS[0], START_POS[1], 6, -5, INITIAL_OBSTACLES);
  return {
    running: false,
    robotX: START_POS[0],
    robotZ: START_POS[1],
    heading: -0.65,
    velocity: 0,
    targetX: 6,
    targetZ: -5,
    cruiseSpeed: 2.6,
    sensorRange: 4.0,
    avoidanceEnabled: true,
    obstacles: [...INITIAL_OBSTACLES],
    path,
    rayDistances: castLidarFan(START_POS[0], START_POS[1], -0.65, 4.0, INITIAL_OBSTACLES),
    collisions: 0,
    distanceTraveled: 0,
    elapsedSec: 0,
    reachedGoal: false,
    noPath: path.length === 0,
  };
}

export function getNavTelemetry(s: NavState): {
  telemetry: TelemetryMetric[];
  alerts: LabAlert[];
} {
  const minRay = Math.min(...s.rayDistances);
  const alerts: LabAlert[] = [];
  if (s.noPath) {
    alerts.push({
      id: 'nopath',
      severity: 'error',
      title: 'No Valid Path',
      detail: 'Obstacles seal off the target destination. Click a crate to remove it.',
    });
  } else if (s.collisions > 0) {
    alerts.push({
      id: 'col',
      severity: 'error',
      title: 'Collision Detected',
      detail: `${s.collisions} obstacle contact(s). Enable Obstacle Protection and reset.`,
    });
  } else if (s.reachedGoal) {
    alerts.push({
      id: 'goal',
      severity: 'success',
      title: 'Target Reached',
      detail: `Arrived in ${s.elapsedSec.toFixed(1)} s across ${s.distanceTraveled.toFixed(1)} m with zero collisions.`,
    });
  }

  return {
    telemetry: [
      { label: 'Velocity', value: s.velocity.toFixed(2), unit: 'm/s', state: 'neutral' },
      { label: 'Min LiDAR', value: minRay.toFixed(2), unit: 'm', state: minRay < 1.2 ? 'warning' : 'nominal' },
      { label: 'Collisions', value: String(s.collisions), state: s.collisions > 0 ? 'fault' : 'nominal' },
      { label: 'Distance', value: s.distanceTraveled.toFixed(1), unit: 'm', state: 'neutral' },
      { label: 'Elapsed', value: s.elapsedSec.toFixed(1), unit: 's', state: 'neutral' },
    ],
    alerts,
  };
}

export function validateNavMission(missionIndex: number, s: NavState): { passed: boolean; statusText: string } {
  if (missionIndex === 0) {
    const ok = s.reachedGoal && s.collisions === 0 && s.avoidanceEnabled;
    return {
      passed: ok,
      statusText: ok ? 'VERIFIED' : s.running ? 'Navigating...' : 'Press Start',
    };
  }
  if (missionIndex === 1) {
    const ok = s.reachedGoal && s.collisions === 0 && s.obstacles.length >= 5;
    return {
      passed: ok,
      statusText: ok ? 'VERIFIED' : `${s.obstacles.length}/5 Obstacles`,
    };
  }
  const ok =
    s.reachedGoal &&
    s.collisions === 0 &&
    s.obstacles.length >= 5 &&
    s.cruiseSpeed >= 3.2 &&
    s.elapsedSec <= 14;
  return {
    passed: ok,
    statusText: ok ? 'VERIFIED' : `${s.cruiseSpeed.toFixed(1)} m/s · ${s.elapsedSec.toFixed(1)}s`,
  };
}
