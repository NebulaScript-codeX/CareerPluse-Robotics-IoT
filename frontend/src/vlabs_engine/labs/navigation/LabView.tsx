import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Play, Pause, Trash2, CheckCircle2 } from 'lucide-react';
import { WorkshopShell } from '../../components/LabShell';
import { InspectorSection } from '../../components/InspectorSection';
import { SharedViewport } from '../../core/SharedViewport';
import { getLabById } from '../../core/catalog';
import { useLabStore } from '../../core/store';
import { labAudio } from '../../core/audio';
import {
  createContactShadow,
  createLabFloorGridTexture,
  createHazardStripeTexture,
  makeStudioMaterials,
} from '../../core/threeUtils';
import type { LabAlert } from '../../core/types';
import type { InventoryItem, LabStation, TerminalPin, WorkshopMode } from '../../workshop/types';
import { useTerminalWiring } from '../../workshop/useTerminalWiring';
import { SensorLabView } from '../sensor-lab/LabView';
import {
  ARENA_HALF,
  castLidarFan,
  createInitialNavState,
  getNavTelemetry,
  planAStarPath,
  START_POS,
  validateNavMission,
  type NavState,
} from './simulation';

const ARENA_INVENTORY: InventoryItem[] = [
  { id: 'crate_std', name: 'Warehouse Crate', sku: 'OB-090', category: 'Obstacle', spec: '0.9m Radius · Solid', whyNeeded: 'Tests reactive clearance and A* corridor re-routing.', acceptsSockets: [], accentColor: '#f2b705' },
  { id: 'pylon_tall', name: 'Safety Pylon', sku: 'OB-055', category: 'Obstacle', spec: '0.55m Radius · Narrow', whyNeeded: 'Tests narrow angular LiDAR detection fidelity.', acceptsSockets: [], accentColor: '#ef4444' },
];

const NAV_STATIONS: LabStation[] = [
  { id: 'arena', label: 'Avoidance Arena' },
  { id: 'sensor-cal', label: 'Sensor Calibration' },
];

const ARENA_PINS: TerminalPin[] = [
  { id: 'BAT+', componentId: 'Power Bus', label: 'BAT+', kind: 'vcc_bat', voltage: 11.1, position: [0, 0, 0], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'BAT-', componentId: 'Power Bus', label: 'BAT-', kind: 'gnd', voltage: 0, position: [0, 0, 0], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'MCU_5V', componentId: 'Rover MCU', label: 'MCU 5V', kind: 'vcc_5v', voltage: 5, position: [0, 0, 0], color: 0xef4444, cssColor: '#ef4444' },
  { id: 'MCU_GND', componentId: 'Rover MCU', label: 'MCU GND', kind: 'gnd', voltage: 0, position: [0, 0, 0], color: 0x3b82f6, cssColor: '#3b82f6' },
  { id: 'LIDAR_TX', componentId: 'LiDAR Unit', label: 'LIDAR TX', kind: 'digital_out', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MCU_RX', componentId: 'Rover MCU', label: 'MCU RX', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x22c55e, cssColor: '#22c55e' },
  { id: 'ESC_PWM', componentId: 'Motor Drive', label: 'ESC PWM', kind: 'pwm', voltage: 5, position: [0, 0, 0], color: 0xf2b705, cssColor: '#f2b705' },
  { id: 'MOT_IN', componentId: 'Motor Drive', label: 'MOT IN', kind: 'digital_in', voltage: 5, position: [0, 0, 0], color: 0x22c55e, cssColor: '#22c55e' },
];

const ARENA_DEFAULT_PAIRS: [string, string][] = [
  ['BAT+', 'MCU_5V'],
  ['BAT-', 'MCU_GND'],
  ['LIDAR_TX', 'MCU_RX'],
  ['ESC_PWM', 'MOT_IN'],
];

export function NavigationLabView() {
  const [station, setStation] = useState<'arena' | 'sensor-cal'>('arena');
  if (station === 'sensor-cal') {
    return (
      <SensorLabView
        stations={NAV_STATIONS}
        activeStationId={station}
        onStationChange={(id) => setStation(id as 'arena' | 'sensor-cal')}
      />
    );
  }
  return <NavigationArenaStation onStationChange={(id) => setStation(id as 'arena' | 'sensor-cal')} />;
}

function NavigationArenaStation({ onStationChange }: { onStationChange: (id: string) => void }) {
  const lab = getLabById('navigation');
  const activeMission = useLabStore((s) => s.activeMissions.navigation ?? 0);
  const markComplete = useLabStore((s) => s.markMissionComplete);
  const blueprint = useLabStore((s) => s.robotBlueprint);
  const setActiveLab = useLabStore((s) => s.setActiveLab);

  const [mode, setMode] = useState<WorkshopMode>('guided');
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [useReferenceRig, setUseReferenceRig] = useState(true);
  const [state, setState] = useState<NavState>(() => createInitialNavState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const [selectedObsId, setSelectedObsId] = useState<string | null>(null);
  const selectedObsIdRef = useRef<string | null>(null);
  selectedObsIdRef.current = selectedObsId;
  const sceneCtxRef = useRef<{ camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer } | null>(null);

  const wiring = useTerminalWiring(ARENA_PINS, ARENA_DEFAULT_PAIRS, true);
  const driveWired = wiring.isLinked('ESC_PWM', 'MOT_IN');
  const lidarWired = wiring.isLinked('LIDAR_TX', 'MCU_RX');
  const lidarWiredRef = useRef(lidarWired);
  lidarWiredRef.current = lidarWired;

  const { telemetry, alerts: baseAlerts } = useMemo(() => getNavTelemetry(state), [state]);
  const alerts = useMemo<LabAlert[]>(() => {
    const out = [...baseAlerts];
    if (wiring.faultWires.length > 0) {
      out.unshift({
        id: 'nav-wire-fault',
        severity: 'error',
        title: wiring.faultWires[0].faultTitle ?? 'Wiring Fault',
        detail: wiring.faultWires[0].faultReason ?? 'Remove faulted terminal connection.',
      });
    }
    if (!driveWired) {
      out.unshift({
        id: 'nav-drive-open',
        severity: 'error',
        title: 'Motor Drive Unwired',
        detail: 'Connect ESC PWM → MOT IN in the Wiring tab before launching a run.',
      });
    }
    if (!lidarWired) {
      out.push({
        id: 'nav-lidar-open',
        severity: 'warning',
        title: 'LiDAR Signal Lost',
        detail: 'Connect LIDAR TX → MCU RX to restore obstacle avoidance feedback.',
      });
    }
    return out;
  }, [baseAlerts, wiring.faultWires, driveWired, lidarWired]);
  const validation = useMemo(() => validateNavMission(activeMission, state), [activeMission, state]);

  useEffect(() => {
    if (validation.passed && activeMission < 2) markComplete(lab.missions[activeMission].id);
  }, [validation.passed, activeMission, lab.missions, markComplete]);

  const replan = useCallback((next: Partial<NavState>) => {
    setState((prev) => {
      const merged = { ...prev, ...next };
      const path: [number, number][] = merged.avoidanceEnabled
        ? planAStarPath(merged.robotX, merged.robotZ, merged.targetX, merged.targetZ, merged.obstacles)
        : [
            [merged.robotX, merged.robotZ],
            [merged.targetX, merged.targetZ],
          ];
      return {
        ...merged,
        path,
        noPath: merged.avoidanceEnabled && path.length === 0,
      };
    });
  }, []);

  const handleAddObstacle = useCallback((itemId: string, dropPoint?: { clientX: number; clientY: number }) => {
    const radius = itemId === 'pylon_tall' ? 0.55 : 0.88;
    let worldX: number | null = null;
    let worldZ: number | null = null;

    if (dropPoint && sceneCtxRef.current) {
      const { camera, renderer } = sceneCtxRef.current;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((dropPoint.clientX - rect.left) / rect.width) * 2 - 1,
        -((dropPoint.clientY - rect.top) / rect.height) * 2 + 1
      );
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, camera);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hitPt = new THREE.Vector3();
      if (rc.ray.intersectPlane(plane, hitPt)) {
        worldX = Math.max(-ARENA_HALF + 1, Math.min(ARENA_HALF - 1, Math.round(hitPt.x)));
        worldZ = Math.max(-ARENA_HALF + 1, Math.min(ARENA_HALF - 1, Math.round(hitPt.z)));
      }
    }

    setState((prev) => {
      let cx = worldX;
      let cz = worldZ;
      if (cx === null || cz === null) {
        // Pick first open non-colliding tile
        const openSpots: [number, number][] = [
          [-3, -2], [2, -3], [-2, 3], [3, 2], [0, -4], [-4, 1], [4, -1], [0, 3],
        ];
        const found = openSpots.find(
          ([x, z]) =>
            Math.hypot(x - prev.robotX, z - prev.robotZ) > 1.5 &&
            Math.hypot(x - prev.targetX, z - prev.targetZ) > 1.5 &&
            prev.obstacles.every((o) => Math.hypot(o.x - x, o.z - z) > 1.6)
        );
        cx = found ? found[0] : -3 + (prev.obstacles.length % 4) * 2.2;
        cz = found ? found[1] : -2 + Math.floor(prev.obstacles.length / 4) * 2.2;
      }

      if (
        Math.hypot(cx - prev.robotX, cz - prev.robotZ) < 1.3 ||
        Math.hypot(cx - prev.targetX, cz - prev.targetZ) < 1.3
      ) {
        labAudio.alert();
        return prev;
      }

      labAudio.snap();
      const id = `obs-${Date.now()}`;
      setSelectedObsId(id);
      const nextObs = [...prev.obstacles, { id, x: cx, z: cz, radius }];
      const path: [number, number][] = prev.avoidanceEnabled
        ? planAStarPath(prev.robotX, prev.robotZ, prev.targetX, prev.targetZ, nextObs)
        : [
            [prev.robotX, prev.robotZ],
            [prev.targetX, prev.targetZ],
          ];
      return { ...prev, obstacles: nextObs, path, noPath: prev.avoidanceEnabled && path.length === 0 };
    });
  }, []);

  const handleMoveObstacle = useCallback((id: string, x: number, z: number) => {
    const cx = Math.max(-ARENA_HALF + 0.9, Math.min(ARENA_HALF - 0.9, Math.round(x * 2) / 2));
    const cz = Math.max(-ARENA_HALF + 0.9, Math.min(ARENA_HALF - 0.9, Math.round(z * 2) / 2));
    setState((prev) => {
      if (
        Math.hypot(cx - prev.robotX, cz - prev.robotZ) < 1.2 ||
        Math.hypot(cx - prev.targetX, cz - prev.targetZ) < 1.2
      ) {
        return prev;
      }
      const nextObs = prev.obstacles.map((o) => (o.id === id ? { ...o, x: cx, z: cz } : o));
      const path: [number, number][] = prev.avoidanceEnabled
        ? planAStarPath(prev.robotX, prev.robotZ, prev.targetX, prev.targetZ, nextObs)
        : [
            [prev.robotX, prev.robotZ],
            [prev.targetX, prev.targetZ],
          ];
      return { ...prev, obstacles: nextObs, path, noPath: prev.avoidanceEnabled && path.length === 0 };
    });
  }, []);

  const handleDeleteSelectedObstacle = useCallback(() => {
    if (!selectedObsId) return;
    labAudio.click();
    replan({ obstacles: state.obstacles.filter((o) => o.id !== selectedObsId) });
    setSelectedObsId(null);
  }, [selectedObsId, state.obstacles, replan]);

  const handleReset = useCallback(() => {
    labAudio.click();
    setState(createInitialNavState());
    wiring.resetWires();
  }, [wiring]);

  const buildScene = useCallback((ctx: { scene: THREE.Scene; renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera }) => {
    const { scene, renderer, camera } = ctx;
    sceneCtxRef.current = { camera, renderer };
    const mats = makeStudioMaterials();

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2),
      new THREE.MeshStandardMaterial({
        map: createLabFloorGridTexture(renderer),
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0xe6e9f0, roughness: 0.94 })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.y = -0.02;
    scene.add(outer);

    const curbTex = createHazardStripeTexture();
    curbTex.repeat.set(6, 1);
    const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.5 });
    for (let i = 0; i < 4; i++) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(ARENA_HALF * 2 + 0.4, 0.36, 0.36), curbMat);
      if (i === 0) wall.position.set(0, 0.18, -ARENA_HALF - 0.18);
      if (i === 1) wall.position.set(0, 0.18, ARENA_HALF + 0.18);
      if (i === 2) {
        wall.position.set(-ARENA_HALF - 0.18, 0.18, 0);
        wall.rotation.y = Math.PI / 2;
      }
      if (i === 3) {
        wall.position.set(ARENA_HALF + 0.18, 0.18, 0);
        wall.rotation.y = Math.PI / 2;
      }
      wall.castShadow = true;
      scene.add(wall);
    }

    const beacon = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.78, 32),
      new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    beacon.add(ring);
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.4, 16), mats.yellow);
    pylon.position.y = 0.7;
    beacon.add(pylon);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.7 })
    );
    tip.position.y = 1.48;
    beacon.add(tip);
    scene.add(beacon);

    const obstacleGroup = new THREE.Group();
    scene.add(obstacleGroup);

    const makeCrate = (id: string, x: number, z: number, radius: number, selected: boolean) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.userData.obsId = id;
      const isPylon = radius < 0.7;
      if (isPylon) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.9, 1.25, 16),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 })
        );
        cone.position.y = 0.625;
        cone.castShadow = true;
        cone.userData.obsId = id;
        g.add(cone);
      } else {
        const size = radius * 1.45;
        const body = new THREE.Mesh(new THREE.BoxGeometry(size, 1.25, size), mats.darkAnodized);
        body.position.y = 0.625;
        body.castShadow = true;
        body.userData.obsId = id;
        g.add(body);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(size + 0.06, 0.12, size + 0.06), mats.yellow);
        cap.position.y = 1.26;
        cap.userData.obsId = id;
        g.add(cap);
      }
      if (selected) {
        const selRing = new THREE.Mesh(
          new THREE.RingGeometry(radius * 0.95, radius * 1.18, 28),
          new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide })
        );
        selRing.rotation.x = -Math.PI / 2;
        selRing.position.y = 0.02;
        g.add(selRing);
      }
      g.add(createContactShadow(radius * 1.15, 0.24));
      return g;
    };

    const pathGeo = new THREE.BufferGeometry();
    const pathLine = new THREE.Line(pathGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
    scene.add(pathLine);

    const rover = new THREE.Group();
    rover.add(createContactShadow(1.05, 0.38));
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.88), mats.darkAnodized);
    chassis.position.y = 0.34;
    chassis.castShadow = true;
    rover.add(chassis);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.72), mats.yellow);
    hood.position.set(0.06, 0.56, 0);
    rover.add(hood);
    const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.22, 18), mats.chrome);
    lidar.position.set(0.12, 0.74, 0);
    rover.add(lidar);
    for (const wx of [-0.34, 0.34]) {
      for (const wz of [-0.48, 0.48]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 18), mats.rubber);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.22, wz);
        rover.add(wheel);
      }
    }
    scene.add(rover);

    const rayAngles = [-0.7, -0.35, 0, 0.35, 0.7];
    const rayLines = rayAngles.map(() => {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(1, 0, 0)]);
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf2b705 }));
      scene.add(line);
      return line;
    });

    let lastObsSig = '';
    let lastPathSig = '';
    let wpIdx = 1;
    let simX = START_POS[0];
    let simZ = START_POS[1];
    let simHeading = -0.65;
    let simVel = 0;
    let simDist = 0;
    let simElapsed = 0;
    let simCollisions = 0;
    let lastCollideAt = 0;
    let lastReport = 0;
    let prevRunning = false;

    let draggingObsId: string | null = null;
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const dragHit = new THREE.Vector3();

    return {
      onPointerDragStart: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const obsHits = raycaster.intersectObjects(obstacleGroup.children, true);
        if (obsHits.length > 0) {
          let obj: THREE.Object3D | null = obsHits[0].object;
          while (obj && !obj.userData.obsId) obj = obj.parent;
          const oid = obj?.userData.obsId as string | undefined;
          if (oid) {
            draggingObsId = oid;
            setSelectedObsId(oid);
            labAudio.click();
            return true;
          }
        }
        return false;
      },
      onPointerMove: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        if (!draggingObsId) return;
        if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
          handleMoveObstacle(draggingObsId, dragHit.x, dragHit.z);
        }
      },
      onPointerUp: () => {
        if (draggingObsId) {
          labAudio.snap();
          draggingObsId = null;
        }
      },
      onPointerDown: (_ev: PointerEvent, raycaster: THREE.Raycaster) => {
        const obsHits = raycaster.intersectObjects(obstacleGroup.children, true);
        if (obsHits.length > 0) return;
        const hit = raycaster.intersectObject(floor, false);
        if (hit.length === 0) return;
        const px = Math.round(hit[0].point.x);
        const pz = Math.round(hit[0].point.z);
        if (Math.hypot(px - stateRef.current.targetX, pz - stateRef.current.targetZ) < 1.3) return;
        if (Math.hypot(px - stateRef.current.robotX, pz - stateRef.current.robotZ) < 1.3) return;
        const newId = `obs-${Date.now()}`;
        setSelectedObsId(newId);
        setState((prev) => {
          const nextObs = [...prev.obstacles, { id: newId, x: px, z: pz, radius: 0.88 }];
          labAudio.snap();
          const path: [number, number][] = prev.avoidanceEnabled
            ? planAStarPath(prev.robotX, prev.robotZ, prev.targetX, prev.targetZ, nextObs)
            : [
                [prev.robotX, prev.robotZ],
                [prev.targetX, prev.targetZ],
              ];
          return { ...prev, obstacles: nextObs, path, noPath: prev.avoidanceEnabled && path.length === 0 };
        });
      },
      update: (dt: number, elapsed: number) => {
        const s = stateRef.current;

        if (s.elapsedSec === 0 && !s.running && (prevRunning || s.robotX !== simX || s.robotZ !== simZ)) {
          simX = s.robotX;
          simZ = s.robotZ;
          simHeading = s.heading;
          simVel = 0;
          simDist = 0;
          simElapsed = 0;
          simCollisions = 0;
          wpIdx = 1;
        }
        prevRunning = s.running;

        beacon.position.set(s.targetX, 0, s.targetZ);
        tip.position.y = 1.48 + Math.sin(elapsed * 3) * 0.06;

        const obsSig = `${selectedObsIdRef.current ?? ''}|` + s.obstacles.map((o) => `${o.id}:${o.x},${o.z},${o.radius}`).join('|');
        if (obsSig !== lastObsSig) {
          lastObsSig = obsSig;
          while (obstacleGroup.children.length > 0) obstacleGroup.remove(obstacleGroup.children[0]);
          s.obstacles.forEach((o) =>
            obstacleGroup.add(makeCrate(o.id, o.x, o.z, o.radius, o.id === selectedObsIdRef.current))
          );
        }

        const pathSig = s.path.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('|');
        if (pathSig !== lastPathSig) {
          lastPathSig = pathSig;
          pathGeo.setFromPoints(s.path.map((p) => new THREE.Vector3(p[0], 0.08, p[1])));
          wpIdx = 1;
        }

        if (s.running && !s.reachedGoal && s.path.length > 1) {
          simElapsed += dt;
          const goalPt = s.path[Math.min(wpIdx, s.path.length - 1)];
          const dx = goalPt[0] - simX;
          const dz = goalPt[1] - simZ;
          const d = Math.hypot(dx, dz);

          if (d < 0.45) {
            if (wpIdx < s.path.length - 1) wpIdx++;
            else {
              labAudio.pass();
              setState((prev) => ({
                ...prev,
                running: false,
                reachedGoal: true,
                robotX: simX,
                robotZ: simZ,
                velocity: 0,
                distanceTraveled: simDist,
                elapsedSec: simElapsed,
                collisions: simCollisions,
              }));
            }
          } else {
            const desiredAngle = Math.atan2(dz, dx);
            let diff = desiredAngle - simHeading;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            simHeading += diff * (1 - Math.exp(-7 * dt));

            const speedTarget = s.cruiseSpeed * (Math.abs(diff) > 0.7 ? 0.55 : 1);
            simVel += (speedTarget - simVel) * (1 - Math.exp(-5 * dt));
            simX += Math.cos(simHeading) * simVel * dt;
            simZ += Math.sin(simHeading) * simVel * dt;
            simDist += simVel * dt;
          }

          for (const o of s.obstacles) {
            if (Math.hypot(simX - o.x, simZ - o.z) < o.radius + 0.42 && elapsed - lastCollideAt > 1.0) {
              lastCollideAt = elapsed;
              simCollisions++;
              labAudio.alert();
            }
          }
        } else {
          simVel *= 0.88;
        }

        rover.position.set(simX, 0, simZ);
        rover.rotation.y = -simHeading;
        lidar.rotation.y = elapsed * 5.0;

        const rays = castLidarFan(simX, simZ, simHeading, s.sensorRange, s.obstacles);
        rayLines.forEach((line, i) => {
          line.visible = lidarWiredRef.current;
          const a = simHeading + rayAngles[i];
          const len = rays[i];
          const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
          attr.setXYZ(0, simX, 0.72, simZ);
          attr.setXYZ(1, simX + Math.cos(a) * len, 0.72, simZ + Math.sin(a) * len);
          attr.needsUpdate = true;
          (line.material as THREE.LineBasicMaterial).color.setHex(len < 1.3 ? 0xdc2626 : 0xd99e00);
        });

        if (s.running && elapsed - lastReport > 0.14) {
          lastReport = elapsed;
          setState((prev) => ({
            ...prev,
            robotX: simX,
            robotZ: simZ,
            heading: simHeading,
            velocity: simVel,
            distanceTraveled: simDist,
            elapsedSec: simElapsed,
            collisions: simCollisions,
            rayDistances: rays,
          }));
        }
      },
    };
  }, []);

  const canRun = (useReferenceRig || blueprint.verified) && wiring.faultWires.length === 0 && driveWired;

  const selectedObstacle = state.obstacles.find((o) => o.id === selectedObsId) ?? null;

  const inspector = (
    <div className="space-y-2">
      <button
        disabled={state.noPath || !canRun}
            onClick={() => {
              labAudio.toggle(!state.running);
              setState((prev) => ({ ...prev, running: !prev.running, reachedGoal: false }));
            }}
            className={`w-full py-2 px-2 rounded-[3px] text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 mb-2 ${
              state.running ? 'bg-[#14171d] text-white' : 'bg-[#c5960a] text-white hover:bg-[#ab8207]'
            }`}
          >
            {state.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{state.running ? 'Pause Rover' : 'Start Autonomous Run'}</span>
          </button>

          <InspectorSection
            title="LiDAR & Navigation"
            badge={`${state.cruiseSpeed.toFixed(1)} m/s`}
            defaultOpen
          >
            <div>
              <div className="flex justify-between text-[10.5px] mb-1">
                <span className="font-medium text-[#14171d]">Cruise Speed</span>
                <span className="font-mono-tech font-semibold text-[#0e7c86]">{state.cruiseSpeed.toFixed(1)} m/s</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={4.5}
                step={0.1}
                value={state.cruiseSpeed}
                onChange={(e) => setState((prev) => ({ ...prev, cruiseSpeed: Number(e.target.value) }))}
                className="cp-slider"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10.5px] mb-1">
                <span className="font-medium text-[#14171d]">LiDAR Range</span>
                <span className="font-mono-tech font-semibold text-[#14171d]">{state.sensorRange.toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min={2.0}
                max={7.0}
                step={0.25}
                value={state.sensorRange}
                onChange={(e) => setState((prev) => ({ ...prev, sensorRange: Number(e.target.value) }))}
                className="cp-slider"
              />
            </div>
            <label className="flex items-center justify-between text-[10.5px] cursor-pointer">
              <span className="font-medium text-[#14171d]">A* Obstacle Protection</span>
              <input
                type="checkbox"
                checked={state.avoidanceEnabled}
                onChange={(e) => replan({ avoidanceEnabled: e.target.checked })}
                className="accent-[#0e7c86] w-3.5 h-3.5"
              />
            </label>
          </InspectorSection>

          <InspectorSection
            title="Arena Obstacles"
            badge={`${state.obstacles.length}`}
            defaultOpen={Boolean(selectedObstacle)}
          >
            <button
              onClick={() => {
                if (selectedObstacle) handleDeleteSelectedObstacle();
                else replan({ obstacles: state.obstacles.slice(0, Math.max(0, state.obstacles.length - 1)) });
              }}
              className="w-full py-1.5 px-2 rounded-[3px] text-[10.5px] font-medium border border-[#d8dce3] bg-white text-[#4e5563] hover:border-[#e5a3a3] hover:text-[#c23030] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{selectedObstacle ? 'Remove Selected Obstacle' : 'Remove Last Crate'}</span>
            </button>

            {selectedObstacle && (
              <div className="bg-[#f7f8fa] border border-[#0e7c86]/50 rounded-[4px] p-2 space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-semibold text-[#14171d]">Position</span>
                  <span className="font-mono-tech text-[9.5px] text-[#0e7c86]">
                    ({selectedObstacle.x.toFixed(1)}, {selectedObstacle.z.toFixed(1)}) m
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    ['−X', -1, 0],
                    ['+X', 1, 0],
                    ['−Z', 0, -1],
                    ['+Z', 0, 1],
                  ].map(([lbl, dx, dz]) => (
                    <button
                      key={String(lbl)}
                      onClick={() => handleMoveObstacle(selectedObstacle.id, selectedObstacle.x + (dx as number), selectedObstacle.z + (dz as number))}
                      className="py-1 rounded-[3px] bg-white border border-[#d8dce3] text-[9.5px] font-mono-tech text-[#14171d] hover:border-[#0e7c86] cursor-pointer"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </InspectorSection>

          <InspectorSection
            title="Active Rover Rig"
            badge={blueprint.verified ? 'BUILT' : 'REF'}
            defaultOpen={false}
          >
            <div className="font-mono-tech text-[9.5px] text-[#5a6270] flex items-center gap-1.5">
              {blueprint.verified && <CheckCircle2 className="w-3 h-3 text-[#1b7f4b] shrink-0" />}
              <span>
                {blueprint.verified
                  ? `${blueprint.chassisType.toUpperCase()} · ${blueprint.motorsCount} Motors · ${blueprint.totalMassKg.toFixed(2)} kg`
                  : 'Reference rover active (complete Lab 01 to sync build).'}
              </span>
            </div>
            <div className="flex gap-1">
              <button
                onClick={() => setUseReferenceRig(true)}
                className={`flex-1 py-1 rounded-[3px] text-[10px] font-medium cursor-pointer border ${
                  useReferenceRig
                    ? 'bg-[#14171d] border-[#14171d] text-white'
                    : 'border-[#d8dce3] bg-white text-[#4e5563]'
                }`}
              >
                Reference
              </button>
              <button
                onClick={() => (blueprint.verified ? setUseReferenceRig(false) : setActiveLab('robot-builder'))}
                className={`flex-1 py-1 rounded-[3px] text-[10px] font-medium cursor-pointer border ${
                  !useReferenceRig
                    ? 'bg-[#0e7c86] border-[#0e7c86] text-white'
                    : 'border-[#d8dce3] bg-white text-[#4e5563] hover:text-[#14171d]'
                }`}
              >
                {blueprint.verified ? 'Use My Build' : 'Open Lab 01'}
              </button>
            </div>
          </InspectorSection>
    </div>
  );

  const mapSize = 180;
  const toSvg = (v: number) => ((v + ARENA_HALF) / (ARENA_HALF * 2)) * mapSize;
  const bottomPanel = (
    <div className="flex-1 min-h-0 flex items-center divide-x divide-[#d8dce3] bg-white">
      <div className="h-full p-2 flex items-center justify-center shrink-0 bg-[#fafbfc]">
        <svg viewBox={`0 0 ${mapSize} ${mapSize}`} className="h-full w-auto block bg-white border border-[#d8dce3] rounded-[3px]">
          {state.path.length > 1 && (
            <polyline
              fill="none"
              stroke="#0e7c86"
              strokeWidth="2.4"
              strokeDasharray="4 2"
              points={state.path.map((p) => `${toSvg(p[0])},${toSvg(p[1])}`).join(' ')}
            />
          )}
          {state.obstacles.map((o) => (
            <rect
              key={o.id}
              x={toSvg(o.x) - 7}
              y={toSvg(o.z) - 7}
              width="14"
              height="14"
              fill={o.id === selectedObsId ? '#c5960a' : '#334155'}
              rx="1.5"
            />
          ))}
          <circle cx={toSvg(state.targetX)} cy={toSvg(state.targetZ)} r="6" fill="none" stroke="#1b7f4b" strokeWidth="2.5" />
          <circle cx={toSvg(state.robotX)} cy={toSvg(state.robotZ)} r="5" fill="#0e7c86" stroke="#14171d" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="flex-1 px-3 py-2 grid grid-cols-3 md:grid-cols-5 gap-3 items-center overflow-x-auto">
        {state.rayDistances.slice(0, 5).map((dist, idx) => (
          <div key={idx} className="min-w-[70px]">
            <div className="text-[9.5px] font-mono-tech text-[#737b8b]">RAY {idx + 1}</div>
            <div className={`font-mono-tech text-[13px] font-semibold ${dist < 1.3 ? 'text-[#c23030]' : 'text-[#14171d]'}`}>
              {dist.toFixed(2)}<span className="text-[9.5px] text-[#737b8b] ml-0.5">m</span>
            </div>
            <div className="h-1 bg-[#eaedf1] mt-1 overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${Math.min(100, (dist / Math.max(0.1, state.sensorRange)) * 100)}%`,
                  backgroundColor: dist < 1.3 ? '#c23030' : '#0e7c86',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const navSteps = [
    {
      title: 'Place Arena Obstacles',
      instruction: 'Drag a Crate or Pylon from the left toolbox (or click the arena floor) to test A* rerouting.',
      why: 'Validates dynamic corridor replanning before running the rover.',
      hint: 'Click any open grid tile on the 3D arena floor to place/toggle an obstacle.',
      ok: state.obstacles.length >= 4,
    },
    {
      title: 'Tune LiDAR & Cruise Speed',
      instruction: 'Adjust LiDAR Range ≥ 3.5 m and confirm A* Obstacle Protection is enabled.',
      why: 'Ensures sufficient braking distance before turns.',
      hint: 'Use the sliders in the right Properties panel.',
      ok: state.avoidanceEnabled && state.sensorRange >= 3.5,
    },
    {
      title: 'Launch Autonomous Run',
      instruction: 'Click Start Run and observe the rover navigate cleanly to the green Target Beacon.',
      why: 'Confirms end-to-end sensor fan + path planner execution.',
      hint: 'Click Start Run in Properties; switch to Sensor Calibration tab for Lab 04 Mission 3.',
      ok: state.reachedGoal && state.collisions === 0,
    },
  ];
  const curNavStep = navSteps[stepIdx] ?? navSteps[0];

  return (
    <WorkshopShell
      lab={lab}
      accentColor="#0e7c86"
      stations={NAV_STATIONS}
      activeStationId="arena"
      onStationChange={onStationChange}
      mode={mode}
      onModeChange={setMode}
      inventory={ARENA_INVENTORY}
      mountedCounts={{ crate_std: state.obstacles.length }}
      selectedItemId={selectedItemId}
      onSelectInventoryItem={setSelectedItemId}
      onDropItemOnCanvas={handleAddObstacle}
      pins={ARENA_PINS}
      wires={wiring.wires}
      pendingPinId={wiring.pendingPinId}
      onPinClick={wiring.handlePinClick}
      onConnectPins={wiring.connectPins}
      onCancelPendingPin={wiring.cancelPendingPin}
      onRemoveWire={wiring.removeWire}
      onUndoWire={wiring.undoWire}
      onClearWires={wiring.clearWires}
      recommendedWirePins={wiring.recommendedWirePins}
      guidedStepInfo={{
        index: stepIdx,
        total: navSteps.length,
        title: curNavStep.title,
        instruction: curNavStep.instruction,
        why: curNavStep.why,
        hint: curNavStep.hint,
        completed: curNavStep.ok,
        onPrev: () => setStepIdx((i) => Math.max(0, i - 1)),
        onNext: () => setStepIdx((i) => Math.min(navSteps.length - 1, i + 1)),
        onUndo: () => replan({ obstacles: state.obstacles.slice(0, -1) }),
      }}
      telemetry={telemetry}
      alerts={alerts}
      missionPassed={validation.passed}
      missionStatusText={validation.statusText}
      onReset={handleReset}
      inspector={inspector}
      bottomPanel={bottomPanel}
      bottomPanelLabel="LiDAR Radar"
      bottomPanelHeight={122}
      bottomPanelDefaultOpen={true}
      viewport={
        <SharedViewport
          cameraPos={[0, 13.5, 13.5]}
          cameraTarget={[0, 0, 0]}
          bgColor={0xf0f2f6}
          onBuildScene={buildScene}
          shadowBounds={11}
        />
      }
    />
  );
}
