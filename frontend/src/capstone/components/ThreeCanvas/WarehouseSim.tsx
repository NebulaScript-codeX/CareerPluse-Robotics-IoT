import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  SceneMeasurement,
  SelectedTransformInfo,
  SimStatus,
  WarehouseConfig,
  WarehouseTelemetrySnapshot,
} from '../../types/studio';
import {
  applyStudioEnvironment,
  configureStudioRenderer,
  createBlueToteTexture,
  createCardboardTexture,
  createContactShadowTexture,
  createCorrugatedWallTexture,
  createHazardStripeTexture,
  createLabelSprite,
  createRoundedRectShape,
  createWarehouseFloorTexture,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from '../../utils/threeHelpers';

export type CameraPreset = 'iso' | 'front' | 'top' | 'side' | 'follow' | 'zoom2x';

export interface SimHandle {
  reset: () => void;
  captureScreenshot: () => string | null;
  setCameraPreset: (preset: CameraPreset) => void;
  setGridVisible?: (visible: boolean) => void;
  setAxesVisible?: (visible: boolean) => void;
  setWireframe?: (enabled: boolean) => void;
  setExplodedView?: (factor: number) => void;
  setMeasureMode?: (enabled: boolean) => void;
  clearMeasure?: () => void;
  nudgeActor?: (dx: number, dz: number, drotDeg: number) => void;
  focusObject?: (name: string) => void;
}

interface WarehouseSimProps {
  config: WarehouseConfig;
  simStatus: SimStatus;
  onTelemetry: (snap: WarehouseTelemetrySnapshot) => void;
  onLog: (level: 'INFO' | 'SIM' | 'WARN' | 'ERROR', msg: string) => void;
  onSelectObject?: (name: string) => void;
  onMissionComplete?: () => void;
  onMeasure?: (measurement: SceneMeasurement | null) => void;
  onTransformChange?: (info: SelectedTransformInfo) => void;
  selectedObject?: string | null;
  previewMode?: boolean;
}

const BAY_COORDS: Record<WarehouseConfig['targetBay'], { x: number; z: number }> = {
  'Bay A': { x: -7.5, z: -7.5 },
  'Bay B': { x: -2.5, z: -7.5 },
  'Bay C': { x: 2.5, z: -7.5 },
  'Bay D': { x: 7.5, z: -7.5 },
};

const START_POS = { x: -7.5, z: 7.5 };

const OBSTACLE_BOXES = [
  { x: -5.0, z: -1.5, rx: 1.1, rz: 3.1, name: 'rack_1' },
  { x: 0.0, z: -1.5, rx: 1.1, rz: 3.1, name: 'rack_2' },
  { x: 5.0, z: -1.5, rx: 1.1, rz: 3.1, name: 'rack_3' },
];

const DYNAMIC_OBS_POS = { x: 2.5, z: 3.2, r: 0.9 };

function buildPlannedWaypoints(config: WarehouseConfig): Array<{ x: number; z: number }> {
  const goal = BAY_COORDS[config.targetBay];
  if (config.algorithm === 'direct') {
    return [START_POS, goal];
  }
  const aisleX =
    config.targetBay === 'Bay A'
      ? -7.5
      : config.targetBay === 'Bay B'
      ? -2.5
      : config.targetBay === 'Bay C'
      ? 2.5
      : 7.5;

  const pts: Array<{ x: number; z: number }> = [START_POS];
  if (aisleX !== START_POS.x) {
    if (config.dynamicObstacleActive && config.obstacleAvoidance && aisleX >= 2.0) {
      pts.push({ x: -2.5, z: 6.2 });
      pts.push({ x: 2.5, z: 5.8 });
      if (config.algorithm === 'astar') {
        pts.push({ x: 7.5, z: 4.5 });
        pts.push({ x: 7.5, z: -5.6 });
        if (aisleX !== 7.5) pts.push({ x: aisleX, z: -6.2 });
      } else {
        pts.push({ x: 3.9, z: 3.2 });
        pts.push({ x: 2.5, z: 1.4 });
        pts.push({ x: aisleX, z: -5.4 });
      }
    } else {
      pts.push({ x: aisleX, z: 6.0 });
    }
  }
  pts.push({ x: aisleX, z: -5.8 });
  pts.push(goal);
  return pts;
}

export const WarehouseSim = forwardRef<SimHandle, WarehouseSimProps>(
  function WarehouseSim(
    {
      config,
      simStatus,
      onTelemetry,
      onLog,
      onSelectObject,
      onMissionComplete,
      onMeasure,
      onTransformChange,
      previewMode = false,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const configRef = useRef(config);
    const statusRef = useRef(simStatus);
    const callbacksRef = useRef({
      onTelemetry,
      onLog,
      onSelectObject,
      onMissionComplete,
      onMeasure,
      onTransformChange,
    });
    const resetTriggerRef = useRef<() => void>(() => {});
    const cameraPresetRef = useRef<(p: CameraPreset) => void>(() => {});
    const captureRef = useRef<() => string | null>(() => null);
    const gridToggleRef = useRef<(v: boolean) => void>(() => {});
    const axesToggleRef = useRef<(v: boolean) => void>(() => {});
    const wireToggleRef = useRef<(v: boolean) => void>(() => {});
    const explodeRef = useRef<(v: number) => void>(() => {});
    const measureModeRef = useRef<(v: boolean) => void>(() => {});
    const clearMeasureRef = useRef<() => void>(() => {});
    const nudgeRef = useRef<(dx: number, dz: number, drotDeg: number) => void>(() => {});
    const focusObjRef = useRef<(name: string) => void>(() => {});

    configRef.current = config;
    statusRef.current = simStatus;
    callbacksRef.current = {
      onTelemetry,
      onLog,
      onSelectObject,
      onMissionComplete,
      onMeasure,
      onTransformChange,
    };

    useImperativeHandle(ref, () => ({
      reset: () => resetTriggerRef.current(),
      captureScreenshot: () => captureRef.current(),
      setCameraPreset: (p) => cameraPresetRef.current(p),
      setGridVisible: (v) => gridToggleRef.current(v),
      setAxesVisible: (v) => axesToggleRef.current(v),
      setWireframe: (v) => wireToggleRef.current(v),
      setExplodedView: (v) => explodeRef.current(v),
      setMeasureMode: (v) => measureModeRef.current(v),
      clearMeasure: () => clearMeasureRef.current(),
      nudgeActor: (dx, dz, drot) => nudgeRef.current(dx, dz, drot),
      focusObject: (n) => focusObjRef.current(n),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const renderer = configureStudioRenderer(container, isSoftwareGl);
      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#E8ECF0');
      scene.fog = new THREE.Fog('#E8ECF0', 28, 62);

      const envRT = applyStudioEnvironment(renderer, scene);

      const cadGrid = new THREE.GridHelper(28, 28, '#94A3B8', '#CBD5E1');
      cadGrid.position.y = 0.012;
      cadGrid.visible = false;
      scene.add(cadGrid);

      const cadAxes = new THREE.AxesHelper(4.5);
      cadAxes.position.y = 0.025;
      cadAxes.visible = false;
      scene.add(cadAxes);

      gridToggleRef.current = (v) => {
        cadGrid.visible = v;
      };
      axesToggleRef.current = (v) => {
        cadAxes.visible = v;
      };
      wireToggleRef.current = (enabled) => {
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if ('wireframe' in m) {
                (m as THREE.MeshStandardMaterial).wireframe = enabled;
              }
            });
          }
        });
      };

      const camera = new THREE.PerspectiveCamera(
        40,
        (container.clientWidth || 800) / (container.clientHeight || 500),
        0.1,
        130
      );
      camera.position.set(14.0, 12.2, 15.2);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;
      controls.minDistance = 3.8;
      controls.maxDistance = 40;
      controls.target.set(-0.5, 1.0, -0.5);

      const camGoal = { active: false, pos: new THREE.Vector3(), target: new THREE.Vector3() };
      controls.addEventListener('start', () => {
        camGoal.active = false;
      });

      // Warm/cool studio warehouse lighting
      const hemi = new THREE.HemisphereLight('#E0ECFA', '#8A867E', 0.92);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#FFF6E8', 1.8);
      keyLight.position.set(14, 24, 14);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 55;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.03;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#BFDBFE', 0.72);
      rimLight.position.set(-16, 12, -14);
      scene.add(rimLight);

      // Shared Procedural PBR Textures
      const { map: floorMap, bumpMap: floorBump } = createWarehouseFloorTexture(maxAniso);
      const wallTex = createCorrugatedWallTexture(maxAniso);
      const toteTex = createBlueToteTexture(maxAniso);
      const boxTex = createCardboardTexture(maxAniso);
      const hazardTex = createHazardStripeTexture(maxAniso);
      const shadowTex = createContactShadowTexture();

      // Concrete Warehouse Floor with bump map
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 38),
        new THREE.MeshStandardMaterial({
          map: floorMap,
          bumpMap: floorBump,
          bumpScale: 0.018,
          roughness: 0.72,
          metalness: 0.06,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      // Painted safety yellow aisle markings + subtle center lane guides
      const stripeMat = new THREE.MeshStandardMaterial({
        color: '#F2B705',
        roughness: 0.48,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      [
        { x: 0, z: 9.2, w: 20.6, d: 0.16 },
        { x: 0, z: -9.2, w: 20.6, d: 0.16 },
        { x: -10.3, z: 0, w: 0.16, d: 18.4 },
        { x: 10.3, z: 0, w: 0.16, d: 18.4 },
        { x: -7.5, z: 0, w: 0.08, d: 14.2 },
        { x: -2.5, z: 0, w: 0.08, d: 14.2 },
        { x: 2.5, z: 0, w: 0.08, d: 14.2 },
        { x: 7.5, z: 0, w: 0.08, d: 14.2 },
      ].forEach((b, i) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, 0.012, b.d),
          i >= 4
            ? new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.65, transparent: true, opacity: 0.55 })
            : stripeMat
        );
        m.position.set(b.x, 0.01, b.z);
        m.receiveShadow = true;
        scene.add(m);
      });

      // Architectural corrugated warehouse walls + skylight ceiling trusses
      const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.72, metalness: 0.18 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 8.2, 0.45), wallMat);
      backWall.position.set(-0.5, 4.1, -12.6);
      backWall.receiveShadow = true;
      scene.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.2, 30), wallMat);
      leftWall.position.set(-14.8, 4.1, 1.5);
      scene.add(leftWall);

      // Roll-up loading dock door visual on back wall
      const doorFrame = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 4.4, 0.55),
        new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.5, metalness: 0.4 })
      );
      doorFrame.position.set(-10.8, 2.2, -12.55);
      scene.add(doorFrame);
      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 3.9, 0.6),
        new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.45, metalness: 0.25 })
      );
      doorPanel.position.set(-10.8, 2.0, -12.52);
      scene.add(doorPanel);

      // Structural steel roof trusses + LED light strips
      const trussMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.72 });
      const ledStripMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });
      [-8.5, -2.5, 3.5].forEach((z) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(29.5, 0.28, 0.34), trussMat);
        beam.position.set(-0.2, 7.6, z);
        scene.add(beam);
        [-7, 0, 7].forEach((lx) => {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.26), ledStripMat);
          lamp.position.set(lx, 7.42, z);
          scene.add(lamp);
        });
      });

      // Industrial Pallet Racking (blue frames + orange crossbeams + bolted feet + diagonal bracing)
      const uprightBlueMat = new THREE.MeshStandardMaterial({ color: '#1E3A8A', roughness: 0.42, metalness: 0.58 });
      const beamOrangeMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.38, metalness: 0.35 });
      const deckWireMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.45, metalness: 0.65 });
      const footMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.5, metalness: 0.75 });
      const binMat = new THREE.MeshStandardMaterial({ map: toteTex, roughness: 0.34, metalness: 0.08 });
      const boxMat = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.85, metalness: 0.0 });
      const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45, metalness: 0.12 });

      const binMatrices: THREE.Matrix4[] = [];
      const boxMatrices: THREE.Matrix4[] = [];
      const dummy = new THREE.Object3D();

      OBSTACLE_BOXES.forEach((rack) => {
        const rackGroup = new THREE.Group();
        rackGroup.position.set(rack.x, 0, rack.z);
        rackGroup.userData.selectableName = 'storage_rack';

        [-0.78, 0.78].forEach((ox) => {
          [-2.85, 0, 2.85].forEach((oz) => {
            // Upright post
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.7, 0.11), uprightBlueMat);
            post.position.set(ox, 2.35, oz);
            post.castShadow = true;
            rackGroup.add(post);

            // Anchored steel base footplate
            const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), footMat);
            foot.position.set(ox, 0.03, oz);
            rackGroup.add(foot);
          });
        });

        // Diagonal cross braces on rack ends
        [-2.85, 0, 2.85].forEach((oz) => {
          for (let h = 0.5; h < 4.0; h += 1.4) {
            const brace = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.05), uprightBlueMat);
            brace.position.set(0, h + 0.55, oz);
            brace.rotation.z = h % 2.8 < 1 ? 0.52 : -0.52;
            rackGroup.add(brace);
          }
        });

        // 3 Shelf levels with orange load beams + steel decks
        [0.45, 1.9, 3.35].forEach((sy) => {
          [-0.76, 0.76].forEach((ox) => {
            const orangeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 5.82), beamOrangeMat);
            orangeBeam.position.set(ox, sy - 0.03, 0);
            orangeBeam.castShadow = true;
            rackGroup.add(orangeBeam);
          });

          const deck = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.05, 5.72), deckWireMat);
          deck.position.set(0, sy + 0.03, 0);
          deck.receiveShadow = true;
          rackGroup.add(deck);

          // Populate ribbed blue totes & taped cardboard parcels
          [-2.1, -0.7, 0.7, 2.1].forEach((bz, bi) => {
            [-0.38, 0.38].forEach((bx, bxi) => {
              dummy.position.set(rack.x + bx, sy + 0.31, rack.z + bz);
              if ((bi + bxi) % 3 === 0) {
                dummy.scale.set(0.92, 0.92 + ((bi * 3) % 2) * 0.14, 0.94);
                dummy.rotation.set(0, bxi === 0 ? 0.03 : -0.04, 0);
                dummy.updateMatrix();
                boxMatrices.push(dummy.matrix.clone());
              } else {
                dummy.scale.set(1, 1, 1);
                dummy.rotation.set(0, 0, 0);
                dummy.updateMatrix();
                binMatrices.push(dummy.matrix.clone());
              }
            });
          });
        });
        scene.add(rackGroup);
      });

      if (binMatrices.length > 0) {
        const binInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.48, 0.95), binMat, binMatrices.length);
        binInst.castShadow = true;
        binInst.receiveShadow = true;
        binMatrices.forEach((m, i) => binInst.setMatrixAt(i, m));
        binInst.instanceMatrix.needsUpdate = true;
        binInst.computeBoundingSphere();
        scene.add(binInst);
      }

      if (boxMatrices.length > 0) {
        const boxInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.52, 0.88), boxMat, boxMatrices.length);
        boxInst.castShadow = true;
        boxInst.receiveShadow = true;
        boxMatrices.forEach((m, i) => boxInst.setMatrixAt(i, m));
        boxInst.instanceMatrix.needsUpdate = true;
        boxInst.computeBoundingSphere();
        scene.add(boxInst);
      }

      // Parked Industrial Counterbalance Forklift prop (back right corner for scale)
      const forkGroup = new THREE.Group();
      forkGroup.position.set(11.6, 0, -5.8);
      forkGroup.rotation.y = -Math.PI * 0.65;
      const flShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 4.2),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 })
      );
      flShadow.rotation.x = -Math.PI / 2;
      flShadow.position.y = 0.025;
      forkGroup.add(flShadow);

      const flBody = new THREE.Mesh(
        new THREE.ExtrudeGeometry(createRoundedRectShape(1.25, 2.05, 0.22), {
          depth: 0.72,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.06,
          bevelSegments: 2,
        }),
        new THREE.MeshPhysicalMaterial({ color: '#EA580C', roughness: 0.28, metalness: 0.2, clearcoat: 0.6 })
      );
      flBody.rotation.x = -Math.PI / 2;
      flBody.position.y = 0.34;
      flBody.castShadow = true;
      forkGroup.add(flBody);

      const flCounter = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.75, 0.65),
        new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.55, metalness: 0.4 })
      );
      flCounter.position.set(0, 0.85, 0.72);
      flCounter.castShadow = true;
      forkGroup.add(flCounter);

      // Roll cage pillars & roof
      const cageMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.35, metalness: 0.75 });
      [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.62], [0.5, 0.62]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.55, 8), cageMat);
        p.position.set(px, 1.65, pz);
        forkGroup.add(p);
      });
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 1.1), cageMat);
      roof.position.set(0, 2.42, 0.14);
      forkGroup.add(roof);
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.14, 12),
        new THREE.MeshBasicMaterial({ color: '#F2B705' })
      );
      beacon.position.set(0, 2.52, 0.14);
      forkGroup.add(beacon);

      // Dual mast rails & forks
      [-0.36, 0.36].forEach((mx) => {
        const mast = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.7, 0.12), cageMat);
        mast.position.set(mx, 1.5, -1.18);
        mast.castShadow = true;
        forkGroup.add(mast);
        const fork = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 1.18), deckWireMat);
        fork.position.set(mx * 0.85, 0.22, -1.78);
        forkGroup.add(fork);
      });
      // Forklift wheels
      const flTireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });
      [[-0.64, -0.68, 0.28], [0.64, -0.68, 0.28], [-0.58, 0.72, 0.22], [0.58, 0.72, 0.22]].forEach(([wx, wz, r]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 18), flTireMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, r, wz);
        w.castShadow = true;
        forkGroup.add(w);
      });
      scene.add(forkGroup);

      // Delivery Bays A-D with hazard bollards
      const bayHighlights: Record<string, THREE.Mesh> = {};
      (Object.keys(BAY_COORDS) as Array<WarehouseConfig['targetBay']>).forEach((name) => {
        const pos = BAY_COORDS[name];
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(2.35, 0.03, 2.35),
          new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.68, metalness: 0.12 })
        );
        pad.position.set(pos.x, 0.015, pos.z);
        pad.receiveShadow = true;
        scene.add(pad);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.92, 1.08, 40),
          new THREE.MeshBasicMaterial({ color: '#64748B', side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(pos.x, 0.036, pos.z);
        bayHighlights[name] = ring;
        scene.add(ring);

        // Dual safety bollards with hazard collar
        [-0.95, 0.95].forEach((bx) => {
          const bollard = new THREE.Mesh(
            new THREE.CylinderGeometry(0.085, 0.095, 1.05, 16),
            hazardMat
          );
          bollard.position.set(pos.x + bx, 0.525, pos.z - 1.42);
          bollard.castShadow = true;
          scene.add(bollard);
        });

        const label = createLabelSprite(name, '#171717', '#FFFFFF');
        label.position.set(pos.x, 1.55, pos.z - 1.42);
        label.scale.set(1.85, 0.4, 1);
        scene.add(label);
      });

      // Charging Dock Station
      const dockPad = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.04, 2.2),
        new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.55, metalness: 0.35 })
      );
      dockPad.position.set(START_POS.x, 0.02, START_POS.z);
      scene.add(dockPad);
      const chargerCab = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 1.4, 0.45),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.62 })
      );
      chargerCab.position.set(START_POS.x - 1.55, 0.7, START_POS.z);
      chargerCab.castShadow = true;
      scene.add(chargerCab);
      const chargerStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.48, 0.05),
        new THREE.MeshBasicMaterial({ color: '#16A34A' })
      );
      chargerStrip.position.set(START_POS.x - 1.22, 1.05, START_POS.z);
      scene.add(chargerStrip);
      const dockLabel = createLabelSprite('DOCK / CHARGE', '#F2B705', '#171717');
      dockLabel.position.set(START_POS.x, 1.15, START_POS.z + 1.35);
      dockLabel.scale.set(2.0, 0.38, 1);
      scene.add(dockLabel);

      // Dynamic Pallet Obstacle (with strapped cardboard cargo & safety cone)
      const dynamicObsGroup = new THREE.Group();
      dynamicObsGroup.position.set(DYNAMIC_OBS_POS.x, 0, DYNAMIC_OBS_POS.z);
      const obsShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 2.3),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
      );
      obsShadow.rotation.x = -Math.PI / 2;
      obsShadow.position.y = 0.022;
      dynamicObsGroup.add(obsShadow);
      const palletBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.38, 0.16, 1.38),
        new THREE.MeshStandardMaterial({ color: '#9C6644', roughness: 0.92 })
      );
      palletBase.position.y = 0.08;
      palletBase.castShadow = true;
      dynamicObsGroup.add(palletBase);
      const crateA = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.88, 1.0), boxMat);
      crateA.position.y = 0.6;
      crateA.castShadow = true;
      dynamicObsGroup.add(crateA);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.52, 16),
        new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.42 })
      );
      cone.position.set(0.45, 1.3, 0.45);
      cone.castShadow = true;
      dynamicObsGroup.add(cone);
      scene.add(dynamicObsGroup);

      // =====================================================================
      // HERO COMPOSITE 14-PART BEVELED AMR ROBOT
      // =====================================================================
      const robotGroup = new THREE.Group();
      robotGroup.position.set(START_POS.x, 0, START_POS.z);

      const contactShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 2.7),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.58 })
      );
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.024;
      robotGroup.add(contactShadow);

      // Beveled lower structural chassis
      const lowerGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.08, 1.44, 0.2), {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.035,
        bevelSize: 0.035,
        bevelSegments: 3,
      });
      const lowerHull = new THREE.Mesh(
        lowerGeo,
        new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.45, metalness: 0.52 })
      );
      lowerHull.rotation.x = -Math.PI / 2;
      lowerHull.position.y = 0.14;
      lowerHull.castShadow = true;
      lowerHull.userData.selectableName = 'robot_chassis';
      robotGroup.add(lowerHull);

      // Glossy beveled upper cowling (industrial robotics white clearcoat)
      const upperGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.96, 1.3, 0.18), {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.035,
        bevelSegments: 3,
      });
      const upperBody = new THREE.Mesh(
        upperGeo,
        new THREE.MeshPhysicalMaterial({ color: '#F8FAFC', roughness: 0.22, metalness: 0.1, clearcoat: 0.65, clearcoatRoughness: 0.18 })
      );
      upperBody.rotation.x = -Math.PI / 2;
      upperBody.position.y = 0.39;
      upperBody.castShadow = true;
      upperBody.userData.selectableName = 'robot_chassis';
      robotGroup.add(upperBody);

      // Hazard side bumper accent skirts
      [-0.56, 0.56].forEach((sx) => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.96), hazardMat);
        skirt.position.set(sx, 0.37, 0);
        robotGroup.add(skirt);
      });

      // Front & rear static LED status light bars
      const statusLedMat = new THREE.MeshBasicMaterial({ color: '#16A34A' });
      const frontLed = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.02), statusLedMat);
      frontLed.position.set(0, 0.42, -0.71);
      robotGroup.add(frontLed);
      const rearLed = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.02), statusLedMat);
      rearLed.position.set(0, 0.42, 0.71);
      robotGroup.add(rearLed);

      // Drive Wheels (treaded tire + machined aluminum hub + center nut cap)
      const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88, metalness: 0.04 });
      const hubMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.2, metalness: 0.92 });
      const wheels: THREE.Object3D[] = [];
      [-0.59, 0.59].forEach((wx) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(wx, 0.21, 0);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.12, 28), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        tire.userData.selectableName = 'robot_wheels';
        wGroup.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.132, 20), hubMat);
        rim.rotation.z = Math.PI / 2;
        wGroup.add(rim);
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.15, 6), new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: 0.35, metalness: 0.5 }));
        nut.rotation.z = Math.PI / 2;
        wGroup.add(nut);
        wheels.push(wGroup);
        robotGroup.add(wGroup);
      });

      // Swivel caster assemblies
      [-0.54, 0.54].forEach((wz) => {
        const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.065, 18), tireMat);
        caster.rotation.z = Math.PI / 2;
        caster.position.set(0, 0.085, wz);
        robotGroup.add(caster);
      });

      // Dual Tote-Picking Vertical Lift Masts (inspired by modern autonomous case robots!)
      const mastMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.32, metalness: 0.82 });
      [-0.43, 0.43].forEach((mx) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.92, 0.12), mastMat);
        col.position.set(mx, 1.02, 0.34);
        col.castShadow = true;
        robotGroup.add(col);
      });
      const crossBrace = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.1), new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: 0.35, metalness: 0.3 }));
      crossBrace.position.set(0, 1.44, 0.34);
      robotGroup.add(crossBrace);

      // Motorized Lift Deck + Ribbed Blue Fulfillment Tote + Barcode Cardboard Boxes
      const cargoDeck = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.06, 0.98),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.78 })
      );
      cargoDeck.position.set(0, 0.68, -0.02);
      robotGroup.add(cargoDeck);
      const cargoTote = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.86), binMat);
      cargoTote.position.set(0, 0.91, -0.02);
      cargoTote.castShadow = true;
      cargoTote.userData.selectableName = 'robot_cargo';
      robotGroup.add(cargoTote);
      const toteBox = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.64), boxMat);
      toteBox.position.set(0, 1.12, -0.02);
      robotGroup.add(toteBox);

      // Front Depth Camera Bar + Solid-State 360° LiDAR Turret
      const sensorBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.1, 0.09),
        new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.18, metalness: 0.75 })
      );
      sensorBar.position.set(0, 0.56, -0.66);
      sensorBar.userData.selectableName = 'robot_sensors';
      robotGroup.add(sensorBar);

      const lidarPed = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.14, 0.16, 24),
        new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.28, metalness: 0.82 })
      );
      lidarPed.position.set(0, 0.72, -0.5);
      lidarPed.userData.selectableName = 'robot_lidar';
      robotGroup.add(lidarPed);

      const lidarHead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.11, 24),
        new THREE.MeshPhysicalMaterial({
          color: '#0284C7',
          roughness: 0.12,
          metalness: 0.35,
          clearcoat: 1.0,
          emissive: '#0284C7',
          emissiveIntensity: 0.45,
        })
      );
      lidarHead.position.set(0, 0.85, -0.5);
      robotGroup.add(lidarHead);

      const lidarCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.112, 0.112, 0.025, 24),
        new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.3, metalness: 0.85 })
      );
      lidarCap.position.set(0, 0.915, -0.5);
      robotGroup.add(lidarCap);

      // LiDAR visual range arc
      const lidarArc = new THREE.Mesh(
        new THREE.RingGeometry(0.5, 4.5, 56, 1, -Math.PI * 0.38, Math.PI * 0.76),
        new THREE.MeshBasicMaterial({
          color: '#0EA5E9',
          transparent: true,
          opacity: 0.13,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      lidarArc.rotation.x = -Math.PI / 2;
      lidarArc.rotation.z = Math.PI / 2;
      lidarArc.position.set(0, 0.055, -0.35);
      robotGroup.add(lidarArc);

      scene.add(robotGroup);

      // Planned path & executed trail lines
      const plannedLine = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineDashedMaterial({ color: '#F2B705', dashSize: 0.42, gapSize: 0.24 })
      );
      plannedLine.position.y = 0.065;
      scene.add(plannedLine);

      const trailLine = new THREE.Line(
        new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: '#16A34A' })
      );
      trailLine.position.y = 0.085;
      scene.add(trailLine);

      // Simulation mutable state
      const sim = {
        x: START_POS.x,
        z: START_POS.z,
        heading: 0,
        wpIdx: 1,
        waypoints: buildPlannedWaypoints(configRef.current),
        trail: [{ x: START_POS.x, z: START_POS.z }],
        distance: 0,
        collisions: 0,
        collisionCooldown: 0,
        missionState: 'Standby' as WarehouseTelemetrySnapshot['missionState'],
        speed: 0,
        battery: 98,
        lastReport: 0,
        lastConfigKey: '',
      };

      const rebuildPathGeometry = () => {
        sim.waypoints = buildPlannedWaypoints(configRef.current);
        plannedLine.geometry.dispose();
        plannedLine.geometry = new THREE.BufferGeometry().setFromPoints(
          sim.waypoints.map((p) => new THREE.Vector3(p.x, 0, p.z))
        );
        plannedLine.computeLineDistances();
      };
      rebuildPathGeometry();

      const updateTrailGeometry = () => {
        trailLine.geometry.dispose();
        trailLine.geometry = new THREE.BufferGeometry().setFromPoints(
          sim.trail.map((p) => new THREE.Vector3(p.x, 0, p.z))
        );
      };
      updateTrailGeometry();

      const resetSim = () => {
        sim.x = START_POS.x;
        sim.z = START_POS.z;
        sim.heading = 0;
        sim.wpIdx = 1;
        sim.trail = [{ x: START_POS.x, z: START_POS.z }];
        sim.distance = 0;
        sim.collisions = 0;
        sim.collisionCooldown = 0;
        sim.speed = 0;
        sim.missionState = 'Standby';
        robotGroup.position.set(sim.x, 0, sim.z);
        robotGroup.rotation.y = sim.heading;
        statusLedMat.color.set('#16A34A');
        rebuildPathGeometry();
        updateTrailGeometry();
        callbacksRef.current.onLog('INFO', 'Warehouse AMR reset to DOCK station.');
      };
      resetTriggerRef.current = resetSim;

      cameraPresetRef.current = (preset) => {
        camGoal.active = true;
        if (preset === 'iso') {
          camGoal.pos.set(14.0, 12.2, 15.2);
          camGoal.target.set(-0.5, 1.0, -0.5);
        } else if (preset === 'front') {
          camGoal.pos.set(0, 6.2, 20.5);
          camGoal.target.set(0, 1.3, -1);
        } else if (preset === 'top') {
          camGoal.pos.set(0, 26, 0.1);
          camGoal.target.set(0, 0, 0);
        } else if (preset === 'side') {
          camGoal.pos.set(19, 6.2, 0.5);
          camGoal.target.set(0, 1.3, -1);
        } else if (preset === 'zoom2x') {
          const dir = camera.position.clone().sub(controls.target).multiplyScalar(0.5);
          if (dir.length() < 3.6) dir.setLength(3.6);
          camGoal.pos.copy(controls.target).add(dir);
          camGoal.target.copy(controls.target);
        } else {
          camGoal.pos.set(sim.x + 3.8, 3.8, sim.z + 4.4);
          camGoal.target.set(sim.x, 0.65, sim.z);
        }
      };

      captureRef.current = () => {
        renderer.render(scene, camera);
        try {
          return renderer.domElement.toDataURL('image/png');
        } catch {
          return null;
        }
      };

      // Exploded view & 3D caliper measurement state
      let targetExplode = 0;
      let currentExplode = 0;
      explodeRef.current = (v) => {
        targetExplode = Math.max(0, Math.min(1, v));
      };

      const measureGroup = new THREE.Group();
      scene.add(measureGroup);
      let measureEnabled = false;
      const measurePts: THREE.Vector3[] = [];
      const markerGeo = new THREE.SphereGeometry(0.14, 16, 16);
      const markerMat = new THREE.MeshBasicMaterial({ color: '#F2B705' });
      const lineMat = new THREE.LineBasicMaterial({ color: '#111111' });

      const clearMeasure = () => {
        measurePts.length = 0;
        while (measureGroup.children.length > 0) {
          measureGroup.remove(measureGroup.children[0]);
        }
        callbacksRef.current.onMeasure?.(null);
      };
      clearMeasureRef.current = clearMeasure;
      measureModeRef.current = (v) => {
        measureEnabled = v;
        if (!v) clearMeasure();
      };

      nudgeRef.current = (dx, dz, drotDeg) => {
        sim.x = Math.max(-9.4, Math.min(9.4, sim.x + dx));
        sim.z = Math.max(-8.4, Math.min(8.4, sim.z + dz));
        sim.heading += (drotDeg * Math.PI) / 180;
        robotGroup.position.set(sim.x, 0, sim.z);
        robotGroup.rotation.y = sim.heading;
        callbacksRef.current.onTransformChange?.({
          name: 'robot_chassis',
          position: [Number(sim.x.toFixed(2)), 0, Number(sim.z.toFixed(2))],
          rotationYDeg: Math.round(((sim.heading * 180) / Math.PI + 360) % 360),
        });
      };

      focusObjRef.current = (name) => {
        if (name.startsWith('robot_')) {
          camGoal.active = true;
          camGoal.pos.set(sim.x + 3.2, 2.8, sim.z + 3.6);
          camGoal.target.set(sim.x, 0.72, sim.z);
          return;
        }
        const rk = OBSTACLE_BOXES.find((o) => o.name === name);
        if (rk) {
          camGoal.active = true;
          camGoal.pos.set(rk.x + 4.5, 4.0, rk.z + 6.0);
          camGoal.target.set(rk.x, 1.4, rk.z);
        }
      };

      // Raycasting selection & measurement clicks
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const planeHit = new THREE.Vector3();

      const onPointerDown = (e: PointerEvent) => {
        if (previewMode) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        if (measureEnabled) {
          const hitOk = raycaster.ray.intersectPlane(groundPlane, planeHit);
          if (hitOk) {
            if (measurePts.length >= 2) clearMeasure();
            const pt = planeHit.clone();
            pt.y = 0.08;
            measurePts.push(pt);
            const dot = new THREE.Mesh(markerGeo, markerMat);
            dot.position.copy(pt);
            measureGroup.add(dot);
            if (measurePts.length === 2) {
              const segGeo = new THREE.BufferGeometry().setFromPoints(measurePts);
              measureGroup.add(new THREE.Line(segGeo, lineMat));
              const dist = measurePts[0].distanceTo(measurePts[1]);
              callbacksRef.current.onMeasure?.({
                pointA: [Number(measurePts[0].x.toFixed(2)), 0, Number(measurePts[0].z.toFixed(2))],
                pointB: [Number(measurePts[1].x.toFixed(2)), 0, Number(measurePts[1].z.toFixed(2))],
                distanceMeters: Number(dist.toFixed(2)),
              });
            }
          }
          return;
        }

        const hits = raycaster.intersectObjects(robotGroup.children, true);
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !obj.userData.selectableName) obj = obj.parent;
          if (obj?.userData.selectableName && callbacksRef.current.onSelectObject) {
            callbacksRef.current.onSelectObject(obj.userData.selectableName);
            callbacksRef.current.onTransformChange?.({
              name: obj.userData.selectableName,
              position: [Number(sim.x.toFixed(2)), 0, Number(sim.z.toFixed(2))],
              rotationYDeg: Math.round(((sim.heading * 180) / Math.PI + 360) % 360),
            });
          }
        }
      };
      renderer.domElement.addEventListener('pointerdown', onPointerDown);

      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 800;
        const h = container.clientHeight || 500;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      ro.observe(container);

      const timerRef = { id: 0 };
      let rafId = 0;
      let disposed = false;
      let prevTime = performance.now();

      const calcSectorDistance = (angleOffset: number): number => {
        const range = configRef.current.sensorRange;
        const dx = -Math.sin(sim.heading + angleOffset);
        const dz = -Math.cos(sim.heading + angleOffset);
        let best = range;
        const steps = 16;
        for (let i = 1; i <= steps; i++) {
          const d = (range * i) / steps;
          const px = sim.x + dx * d;
          const pz = sim.z + dz * d;
          if (px < -10.0 || px > 10.0 || pz < -9.0 || pz > 9.0) {
            best = Math.min(best, d);
            break;
          }
          if (configRef.current.dynamicObstacleActive) {
            if (Math.hypot(px - DYNAMIC_OBS_POS.x, pz - DYNAMIC_OBS_POS.z) < DYNAMIC_OBS_POS.r) {
              best = Math.min(best, d);
              break;
            }
          }
          for (const rk of OBSTACLE_BOXES) {
            if (Math.abs(px - rk.x) < rk.rx && Math.abs(pz - rk.z) < rk.rz) {
              return Math.min(best, d);
            }
          }
        }
        return best;
      };

      const tick = () => {
        if (disposed) return;
        const nowT = performance.now();
        const dt = Math.min((nowT - prevTime) / 1000, 0.05);
        prevTime = nowT;

        const cfg = configRef.current;
        const cfgKey = `${cfg.targetBay}|${cfg.algorithm}|${cfg.obstacleAvoidance}|${cfg.dynamicObstacleActive}`;
        if (cfgKey !== sim.lastConfigKey) {
          sim.lastConfigKey = cfgKey;
          rebuildPathGeometry();
          if (sim.missionState === 'Standby') sim.wpIdx = 1;
        }

        plannedLine.visible = cfg.showPlannedPath;
        trailLine.visible = cfg.showExecutedPath;
        lidarArc.visible = cfg.showLidarArc;
        const arcScale = cfg.sensorRange / 4.5;
        lidarArc.scale.set(arcScale, arcScale, 1);
        dynamicObsGroup.visible = cfg.dynamicObstacleActive;

        Object.entries(bayHighlights).forEach(([bay, mesh]) => {
          (mesh.material as THREE.MeshBasicMaterial).color.set(
            bay === cfg.targetBay ? '#F2B705' : '#64748B'
          );
        });

        lidarHead.rotation.y += dt * (statusRef.current === 'running' ? 7.0 : 1.6);

        if (statusRef.current === 'running' && sim.missionState !== 'Delivered') {
          const targetWp = sim.waypoints[Math.min(sim.wpIdx, sim.waypoints.length - 1)];
          const dx = targetWp.x - sim.x;
          const dz = targetWp.z - sim.z;
          const dist = Math.hypot(dx, dz);

          if (dist < 0.35) {
            if (sim.wpIdx < sim.waypoints.length - 1) {
              sim.wpIdx += 1;
              callbacksRef.current.onLog(
                'SIM',
                `Waypoint reached -> advancing to (${sim.waypoints[sim.wpIdx].x.toFixed(1)}, ${sim.waypoints[sim.wpIdx].z.toFixed(1)})`
              );
            } else {
              sim.speed = 0;
              sim.missionState = 'Delivered';
              statusLedMat.color.set('#16A34A');
              callbacksRef.current.onLog(
                'SIM',
                `Delivery COMPLETE at ${cfg.targetBay}. Distance: ${sim.distance.toFixed(1)} m, Collisions: ${sim.collisions}`
              );
              if (callbacksRef.current.onMissionComplete) callbacksRef.current.onMissionComplete();
            }
          } else {
            const desiredHeading = Math.atan2(-dx, -dz);
            let angleDiff = desiredHeading - sim.heading;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            sim.heading += Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), dt * 3.8);

            const frontD = calcSectorDistance(0);
            const speedFactor = frontD < 1.8 && cfg.obstacleAvoidance ? 0.55 : 1.0;
            sim.speed = cfg.maxSpeed * speedFactor;

            const step = sim.speed * dt;
            sim.x -= Math.sin(sim.heading) * step;
            sim.z -= Math.cos(sim.heading) * step;
            sim.distance += step;
            sim.battery = Math.max(20, sim.battery - step * 0.08);

            if (
              sim.trail.length === 0 ||
              Math.hypot(sim.x - sim.trail[sim.trail.length - 1].x, sim.z - sim.trail[sim.trail.length - 1].z) > 0.32
            ) {
              sim.trail.push({ x: sim.x, z: sim.z });
              if (sim.trail.length > 220) sim.trail.shift();
              updateTrailGeometry();
            }

            sim.collisionCooldown = Math.max(0, sim.collisionCooldown - dt);
            let hitObs = false;
            if (cfg.dynamicObstacleActive && Math.hypot(sim.x - DYNAMIC_OBS_POS.x, sim.z - DYNAMIC_OBS_POS.z) < 1.05) {
              hitObs = true;
            }
            for (const rk of OBSTACLE_BOXES) {
              if (Math.abs(sim.x - rk.x) < rk.rx + 0.3 && Math.abs(sim.z - rk.z) < rk.rz + 0.3) {
                hitObs = true;
              }
            }

            if (hitObs && sim.collisionCooldown <= 0) {
              sim.collisions += 1;
              sim.collisionCooldown = 1.6;
              sim.missionState = 'Collision Fault';
              statusLedMat.color.set('#DC2626');
              callbacksRef.current.onLog('ERROR', `COLLISION detected at (${sim.x.toFixed(1)}, ${sim.z.toFixed(1)}). Enable obstacle avoidance or A* planner.`);
            } else if (!hitObs) {
              if (frontD < 2.2 && cfg.obstacleAvoidance) {
                sim.missionState = 'Avoiding Obstacle';
                statusLedMat.color.set('#F2B705');
              } else {
                sim.missionState = 'Navigating';
                statusLedMat.color.set('#16A34A');
              }
            }

            wheels.forEach((w) => {
              w.rotation.x -= step * 4.5;
            });
          }

          robotGroup.position.set(sim.x, 0, sim.z);
          robotGroup.rotation.y = sim.heading;
        }

        // Smoothly damp exploded view sub-assemblies
        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7.0, dt);
        upperBody.position.y = 0.39 + currentExplode * 0.45;
        cargoDeck.position.y = 0.68 + currentExplode * 1.15;
        cargoTote.position.y = 0.91 + currentExplode * 1.7;
        toteBox.position.y = 1.12 + currentExplode * 2.15;
        sensorBar.position.set(0, 0.56 + currentExplode * 0.3, -0.66 - currentExplode * 0.72);
        lidarPed.position.set(0, 0.72 + currentExplode * 1.4, -0.5 - currentExplode * 0.25);
        lidarHead.position.set(0, 0.85 + currentExplode * 1.65, -0.5 - currentExplode * 0.25);
        lidarCap.position.set(0, 0.915 + currentExplode * 1.9, -0.5 - currentExplode * 0.25);

        if (camGoal.active) {
          const damp = 1 - Math.exp(-5.0 * dt);
          camera.position.lerp(camGoal.pos, damp);
          controls.target.lerp(camGoal.target, damp);
          if (camera.position.distanceTo(camGoal.pos) < 0.08) camGoal.active = false;
        }
        controls.update();
        renderer.render(scene, camera);

        if (nowT - sim.lastReport > 240) {
          sim.lastReport = nowT;
          const totalLen = Math.max(1, sim.waypoints.length - 1);
          const goal = BAY_COORDS[cfg.targetBay];
          const remaining = Math.hypot(goal.x - sim.x, goal.z - sim.z);
          const pct = sim.missionState === 'Delivered' ? 100 : Math.min(99, Math.max(0, Math.round((1 - remaining / 19) * 100)));

          callbacksRef.current.onTelemetry({
            x: Number(sim.x.toFixed(2)),
            z: Number(sim.z.toFixed(2)),
            headingDeg: Math.round(((sim.heading * 180) / Math.PI + 360) % 360),
            speed: Number(sim.speed.toFixed(2)),
            batteryPct: Math.round(sim.battery),
            frontDistance: Number(calcSectorDistance(0).toFixed(2)),
            leftDistance: Number(calcSectorDistance(Math.PI / 3).toFixed(2)),
            rightDistance: Number(calcSectorDistance(-Math.PI / 3).toFixed(2)),
            collisions: sim.collisions,
            missionState: sim.missionState,
            progressPct: sim.missionState === 'Standby' ? 0 : Math.max(pct, Math.round(((sim.wpIdx - 1) / totalLen) * 100)),
            distanceTraveled: Number(sim.distance.toFixed(2)),
          });
        }

        if (isSoftwareGl) {
          scheduleAfterDraw(renderer, tick, timerRef);
        } else {
          rafId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerRef.id);
        ro.disconnect();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        controls.dispose();
        envRT.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return (
      <div
        ref={mountRef}
        className="w-full h-full relative select-none overflow-hidden bg-[#E8ECF0]"
        aria-label="Interactive 3D Autonomous Warehouse Robot Simulation"
      />
    );
  }
);
