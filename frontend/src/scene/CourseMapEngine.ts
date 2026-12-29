import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { MergedModuleState, PhaseId } from '../types/course';
import {
  buildCoursePathData,
  CAMERA_PRESETS,
  getModuleLayout,
  MODULE_NODE_LAYOUTS,
  type CoursePathData,
} from './mapLayout';
import { createSceneMaterials, type SceneMaterialSet } from './materials';
import {
  buildCapstoneTrophy,
  buildCloudServerHub,
  buildElectronicsStation,
  buildFloatingTerrace,
  buildHumanoidRobot,
  buildIndustrialRoboticArm,
  buildIoTTower,
  buildMicrocontrollerStation,
  buildSatelliteDish,
  buildSmartBuilding,
  buildTree,
  type AnimatedRoboticArm,
  type AnimatedTower,
  type RobotRig,
} from './props';
import {
  createCheckpointFaceTexture,
  createDeckSurfaceTexture,
  createMapBackdropTexture,
  createRockTexture,
  createSoftShadowTexture,
  createStatusSpriteTexture,
  createWindowGridTexture,
} from './textures';

export interface ProjectedPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface EngineCallbacks {
  onSelectModule: (moduleId: number) => void;
  onHoverModule: (moduleId: number | null) => void;
  onProjectionsUpdate: (payload: {
    robot: ProjectedPoint;
    selected: ProjectedPoint | null;
    cameraYaw: number;
    cameraNormTarget: { x: number; z: number };
  }) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

interface CheckpointVisual {
  moduleId: number;
  group: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  statusSprite: THREE.Sprite;
  hitMesh: THREE.Mesh;
  baseY: number;
  currentTexture: THREE.CanvasTexture | null;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _pointer = new THREE.Vector2();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class CourseMapEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private mats: SceneMaterialSet;
  private maxAnisotropy: number;

  private pathData: CoursePathData;
  private checkpoints: Map<number, CheckpointVisual> = new Map();
  private hitMeshes: THREE.Mesh[] = [];
  private progressLineMesh: THREE.Mesh | null = null;
  private raycaster = new THREE.Raycaster();

  private robot: RobotRig;
  private robotCurveT = 0;
  private robotTargetT = 0;
  private robotFacingYaw = Math.PI * 0.25;
  private currentModuleId = 1;
  private selectedModuleId: number | null = null;
  private hoveredModuleId: number | null = null;

  private animatedTower: AnimatedTower | null = null;
  private animatedArm: AnimatedRoboticArm | null = null;
  private animatedCloud: THREE.Group | null = null;
  private animatedTrophy: { cup: THREE.Group; auraRing: THREE.Mesh } | null = null;

  private spriteTextures: Record<'completed' | 'locked' | 'capstone' | 'current', THREE.CanvasTexture>;
  private deckTextures: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  private rockTextures: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture };
  private windowTexture: THREE.CanvasTexture;
  private shadowTexture: THREE.CanvasTexture;
  private backdropTexture: THREE.CanvasTexture;

  private transitionActive = false;
  private transitionGoalPos = new THREE.Vector3();
  private transitionGoalTarget = new THREE.Vector3();

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private lastProjectionEmit = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverRaycast = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0xd1d5db, 1);

    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.outline = 'none';

    this.backdropTexture = createMapBackdropTexture();

    this.scene = new THREE.Scene();
    this.scene.background = this.backdropTexture;
    this.scene.fog = new THREE.Fog(0xd1d5db, 62, 134);

    // Studio environment map for crisp metallic reflections on all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.5, 220);
    this.camera.position.copy(CAMERA_PRESETS.overview.position);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.target.copy(CAMERA_PRESETS.overview.target);
    this.controls.minDistance = 11;
    this.controls.maxDistance = 68;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.screenSpacePanning = true;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.transitionActive = false;
    });

    // Generate procedural textures once
    this.deckTextures = createDeckSurfaceTexture(this.maxAnisotropy);
    this.rockTextures = createRockTexture();
    this.windowTexture = createWindowGridTexture();
    this.shadowTexture = createSoftShadowTexture();
    this.spriteTextures = {
      completed: createStatusSpriteTexture('completed'),
      locked: createStatusSpriteTexture('locked'),
      capstone: createStatusSpriteTexture('capstone'),
      current: createStatusSpriteTexture('current'),
    };

    this.mats = createSceneMaterials(
      this.deckTextures.map,
      this.deckTextures.bumpMap,
      this.rockTextures.map,
      this.rockTextures.bumpMap,
      this.windowTexture,
      this.shadowTexture,
    );

    this.pathData = buildCoursePathData();
    this.robotCurveT = this.pathData.nodeTs[1] ?? 0;
    this.robotTargetT = this.robotCurveT;

    this.setupLighting();
    this.buildSubtleFloorGrid();
    this.buildFloatingWorld();
    this.buildPathways();
    this.buildCheckpoints();

    this.robot = buildHumanoidRobot(this.mats);
    const startPos = getModuleLayout(1).position;
    this.robot.root.position.set(startPos.x, startPos.y + 0.14, startPos.z);
    this.scene.add(this.robot.root);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.emitProjections(true);
    this.scheduleNextFrame();
  }

  private setupLighting(): void {
    // Cool sky / slate-ground hemisphere fill for clear crisp contrast on white
    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0x7c8ea3, 0.95);
    this.scene.add(hemi);

    // Warm sunlit key directional light casting soft tight shadows
    const key = new THREE.DirectionalLight(0xfff7ed, 1.55);
    key.position.set(-18, 32, 22);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 6;
    key.shadow.camera.far = 92;
    const d = 27;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    this.scene.add(key);

    // Cool rim light from behind-right to cleanly separate dark/light metallic silhouettes
    const rim = new THREE.DirectionalLight(0xbae6fd, 0.85);
    rim.position.set(24, 18, -22);
    this.scene.add(rim);
  }

  private buildSubtleFloorGrid(): void {
    // Crisp charcoal-black architectural grid beneath the islands over light grey canvas
    const grid = new THREE.GridHelper(90, 30, 0x181c22, 0x4b5563);
    grid.position.y = -5.6;
    const gridMat = grid.material as THREE.Material | THREE.Material[];
    const apply = (m: THREE.Material) => {
      m.transparent = true;
      m.opacity = 0.34;
    };
    if (Array.isArray(gridMat)) gridMat.forEach(apply);
    else apply(gridMat);
    this.scene.add(grid);
  }

  private buildFloatingWorld(): void {
    // PHASE 01 — Front-Left Engineering Island (Modules 01–06)
    const island1Shape: Array<[number, number]> = [
      [-18.6, 12.6],
      [-6.8, 13.0],
      [-2.0, 9.2],
      [2.8, 2.2],
      [3.4, -3.5],
      [-1.8, -4.4],
      [-6.8, 2.2],
      [-10.4, 5.4],
      [-18.2, 6.2],
    ];
    const island1 = buildFloatingTerrace(this.mats, island1Shape, 0.55, 2.8, 101, true);
    island1.position.y = 0.38;
    this.scene.add(island1);

    // Raised shelf around Module 05-06
    const p1StepShape: Array<[number, number]> = [
      [-3.8, 3.6],
      [2.6, 2.0],
      [2.9, -3.2],
      [-1.8, -3.8],
      [-4.2, -0.4],
    ];
    const p1Step = buildFloatingTerrace(this.mats, p1StepShape, 0.35, 0.9, 112, false);
    p1Step.position.y = 1.05;
    this.scene.add(p1Step);

    // PHASE 02 — Back Elevated IoT & Smart City Island (Modules 07–12)
    const island2Shape: Array<[number, number]> = [
      [-6.2, -5.8],
      [-3.5, -12.6],
      [12.2, -12.8],
      [18.6, -7.2],
      [18.2, -0.4],
      [12.4, 0.1],
      [8.4, -4.8],
      [-1.0, -4.6],
    ];
    const island2 = buildFloatingTerrace(this.mats, island2Shape, 0.55, 3.1, 207, true);
    island2.position.y = 2.52;
    this.scene.add(island2);

    // PHASE 03 — Front-Right Advanced Robotics & Trophy Island (Modules 13–18)
    const island3Shape: Array<[number, number]> = [
      [2.6, 4.6],
      [7.4, 0.5],
      [14.8, 0.2],
      [16.2, 4.4],
      [19.2, 7.6],
      [18.6, 12.8],
      [5.4, 13.4],
      [2.4, 9.4],
    ];
    const island3 = buildFloatingTerrace(this.mats, island3Shape, 0.55, 2.9, 309, true);
    island3.position.y = 0.72;
    this.scene.add(island3);

    // Green grass accents on island corners for warm life & visual richness
    const grassPads: Array<[number, number, number, number, number]> = [
      [-16.9, 0.42, 7.6, 1.8, 1.2],
      [-15.6, 0.42, 11.7, 1.5, 1.0],
      [-8.8, 0.44, 11.8, 1.9, 0.9],
      [-4.6, 2.57, -10.0, 1.6, 1.1],
      [3.0, 2.57, -11.0, 1.5, 1.0],
      [16.4, 2.57, -6.2, 1.6, 1.1],
      [4.0, 0.76, 8.8, 1.5, 1.1],
      [14.4, 0.76, 12.0, 1.9, 1.0],
    ];
    grassPads.forEach(([x, y, z, rx, rz], idx) => {
      const patch = new THREE.Mesh(
        new THREE.CylinderGeometry(rx, rx * 1.06, 0.14, 10),
        idx % 2 === 0 ? this.mats.grass : this.mats.grassAlt,
      );
      patch.position.set(x, y, z);
      patch.scale.set(1, 1, rz / rx);
      patch.receiveShadow = true;
      this.scene.add(patch);
    });

    // Trees distributed thoughtfully around edges (never blocking checkpoints)
    const treePlacements: Array<[number, number, number, number]> = [
      [-17.4, 0.45, 7.4, 1.05],
      [-16.4, 0.45, 6.8, 0.78],
      [-16.2, 0.45, 11.9, 0.85],
      [-8.7, 0.45, 12.0, 0.72],
      [-4.8, 2.58, -10.2, 0.95],
      [2.8, 2.58, -11.2, 0.88],
      [16.8, 2.58, -6.6, 1.0],
      [16.2, 2.58, -5.2, 0.7],
      [3.8, 0.78, 8.6, 0.95],
      [4.6, 0.78, 9.7, 0.7],
      [13.8, 0.78, 12.2, 0.78],
    ];
    treePlacements.forEach(([x, y, z, s]) => {
      const tree = buildTree(this.mats, s);
      tree.position.set(x, y, z);
      this.scene.add(tree);
    });

    // PHASE 01 Hero Engineering Props
    const electronicsBench = buildElectronicsStation(this.mats);
    electronicsBench.position.set(-13.1, 0.42, 6.8);
    electronicsBench.rotation.y = 0.3;
    this.scene.add(electronicsBench);

    const mcuStation = buildMicrocontrollerStation(this.mats);
    mcuStation.position.set(-6.0, 0.46, 4.4);
    mcuStation.rotation.y = -0.25;
    this.scene.add(mcuStation);

    // PHASE 02 Hero IoT & Smart City Props
    const dish = buildSatelliteDish(this.mats);
    dish.position.set(-2.6, 2.58, -11.0);
    this.scene.add(dish);

    this.animatedTower = buildIoTTower(this.mats);
    this.animatedTower.group.position.set(1.2, 2.58, -11.5);
    this.scene.add(this.animatedTower.group);

    const smartB1 = buildSmartBuilding(this.mats, 1.65, 1.8, 1.4);
    smartB1.position.set(5.4, 2.58, -10.8);
    this.scene.add(smartB1);

    const smartB2 = buildSmartBuilding(this.mats, 1.35, 2.45, 1.25);
    smartB2.position.set(7.4, 2.58, -11.2);
    this.scene.add(smartB2);

    const smartB3 = buildSmartBuilding(this.mats, 1.45, 1.5, 1.35);
    smartB3.position.set(11.1, 2.58, -10.6);
    this.scene.add(smartB3);

    const cloudHub = buildCloudServerHub(this.mats);
    cloudHub.group.position.set(14.5, 2.6, -5.0);
    cloudHub.group.rotation.y = -0.35;
    this.scene.add(cloudHub.group);
    this.animatedCloud = cloudHub.cloud;

    // PHASE 03 Hero Industrial Robotics & Trophy Props
    this.animatedArm = buildIndustrialRoboticArm(this.mats);
    this.animatedArm.group.position.set(9.4, 0.78, 6.9);
    this.animatedArm.group.rotation.y = -0.45;
    this.scene.add(this.animatedArm.group);

    const gantryBase = buildSmartBuilding(this.mats, 2.1, 1.15, 1.5);
    gantryBase.position.set(14.5, 0.78, 3.8);
    gantryBase.rotation.y = -0.25;
    this.scene.add(gantryBase);

    // Subtle energy core ring on Phase 03 deck between arm & trophy
    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.09, 10, 32),
      this.mats.blueEmissive,
    );
    coreRing.rotation.x = Math.PI / 2;
    coreRing.position.set(11.8, 0.79, 8.1);
    this.scene.add(coreRing);

    const coreDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.55, 0.08, 28),
      this.mats.metalDark,
    );
    coreDisk.position.set(11.8, 0.76, 8.1);
    this.scene.add(coreDisk);

    // Capstone Trophy right behind Module 18
    const trophy = buildCapstoneTrophy(this.mats);
    trophy.group.position.set(17.2, 0.78, 8.0);
    trophy.group.rotation.y = -0.4;
    this.scene.add(trophy.group);
    this.animatedTrophy = { cup: trophy.cup, auraRing: trophy.auraRing };

    // Bridge connector pillar between Phase 01 (M06) and Phase 02 (M07)
    const bridgeDeck1 = this.createGlowBridge(
      getModuleLayout(6).position,
      getModuleLayout(7).position,
    );
    this.scene.add(bridgeDeck1);

    // Bridge connector between Phase 02 (M12) and Phase 03 (M13)
    const bridgeDeck2 = this.createGlowBridge(
      getModuleLayout(12).position,
      getModuleLayout(13).position,
    );
    this.scene.add(bridgeDeck2);
  }

  private createGlowBridge(a: THREE.Vector3, b: THREE.Vector3): THREE.Group {
    const g = new THREE.Group();
    const mid = a.clone().lerp(b, 0.5);
    mid.y = Math.min(a.y, b.y) + (a.y + b.y) * 0.14;
    const curve = new THREE.CatmullRomCurve3([a.clone(), mid, b.clone()]);

    const deck = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 22, 0.34, 8, false),
      this.mats.metalLight,
    );
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    [-0.46, 0.46].forEach((offset) => {
      const sideCurve = new THREE.CatmullRomCurve3([
        a.clone().add(new THREE.Vector3(offset, 0.14, offset * 0.25)),
        mid.clone().add(new THREE.Vector3(offset, 0.14, offset * 0.25)),
        b.clone().add(new THREE.Vector3(offset, 0.14, offset * 0.25)),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(sideCurve, 20, 0.08, 6, false), this.mats.cyanEmissive));
    });

    return g;
  }

  private buildPathways(): void {
    // Sleek elevated metallic track bed connecting all 18 modules
    const baseTube = new THREE.Mesh(
      new THREE.TubeGeometry(this.pathData.curve, 220, 0.34, 8, false),
      this.mats.pathBase,
    );
    baseTube.receiveShadow = true;
    this.scene.add(baseTube);

    // Subtle dark slate underside rail for contrast
    const railTube = new THREE.Mesh(
      new THREE.TubeGeometry(this.pathData.curve, 220, 0.22, 6, false),
      this.mats.metalDark,
    );
    railTube.position.y = -0.14;
    this.scene.add(railTube);

    // Cyan interactive center ribbon
    const glowPoints = this.pathData.curve.getSpacedPoints(180).map((p) =>
      p.clone().add(new THREE.Vector3(0, 0.27, 0)),
    );
    const glowCurve = new THREE.CatmullRomCurve3(glowPoints);
    const glowRail = new THREE.Mesh(
      new THREE.TubeGeometry(glowCurve, 200, 0.07, 6, false),
      this.mats.pathGlowCyan,
    );
    this.scene.add(glowRail);
  }

  private updateCompletedPathRibbon(maxCompletedModuleId: number): void {
    if (this.progressLineMesh) {
      this.scene.remove(this.progressLineMesh);
      this.progressLineMesh.geometry.dispose();
      this.progressLineMesh = null;
    }

    if (maxCompletedModuleId < 1) return;

    const endT = this.pathData.nodeTs[Math.min(18, maxCompletedModuleId)] ?? 0;
    if (endT <= 0.01) return;

    const steps = Math.max(12, Math.floor(endT * 140));
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = this.pathData.curve.getPointAt((i / steps) * endT);
      pts.push(new THREE.Vector3(p.x, p.y + 0.3, p.z));
    }
    const subCurve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(subCurve, steps, 0.11, 6, false);
    this.progressLineMesh = new THREE.Mesh(geo, this.mats.pathGlowTeal);
    this.scene.add(this.progressLineMesh);
  }

  private buildCheckpoints(): void {
    const padRadius = 1.24;
    const baseGeo = new THREE.CylinderGeometry(padRadius, padRadius * 1.12, 0.36, 28);
    const ringGeo = new THREE.TorusGeometry(padRadius * 0.96, 0.08, 10, 32);
    const faceGeo = new THREE.CircleGeometry(padRadius * 0.91, 28);
    const haloGeo = new THREE.RingGeometry(padRadius * 1.05, padRadius * 1.38, 32);
    const hitGeo = new THREE.CylinderGeometry(padRadius * 1.25, padRadius * 1.25, 1.3, 14);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    MODULE_NODE_LAYOUTS.forEach((layout) => {
      const group = new THREE.Group();
      group.position.copy(layout.position);

      const base = new THREE.Mesh(baseGeo, this.mats.metalDark);
      base.position.y = 0.0;
      base.castShadow = true;
      base.receiveShadow = true;
      group.add(base);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        emissive: 0x334155,
        emissiveIntensity: 0.3,
        roughness: 0.25,
        metalness: 0.35,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.19;
      group.add(ring);

      const code = String(layout.moduleId).padStart(2, '0');
      const faceTex = createCheckpointFaceTexture(
        code,
        layout.moduleId === 1 ? 'current' : 'locked',
        layout.isCapstone,
        this.maxAnisotropy,
      );
      const faceMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        roughness: 0.32,
        metalness: 0.28,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const face = new THREE.Mesh(faceGeo, faceMat);
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.195;
      group.add(face);

      // Animated subtle halo ring shown for current / hovered / selected module
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.y = 0.21;
      group.add(haloMesh);

      // Floating status sprite icon (checkmark / padlock / capstone star)
      const spriteMat = new THREE.SpriteMaterial({
        map: layout.moduleId === 1 ? this.spriteTextures.current : this.spriteTextures.locked,
        transparent: true,
        depthTest: false,
      });
      const statusSprite = new THREE.Sprite(spriteMat);
      statusSprite.position.set(0, layout.labelOffsetY, 0);
      statusSprite.scale.set(0.86, 0.86, 1);
      statusSprite.renderOrder = 20;
      group.add(statusSprite);

      // Simplified invisible raycast hit proxy on layer 1
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = 0.55;
      hitMesh.userData.moduleId = layout.moduleId;
      hitMesh.layers.set(1);
      group.add(hitMesh);
      this.hitMeshes.push(hitMesh);

      this.scene.add(group);
      this.checkpoints.set(layout.moduleId, {
        moduleId: layout.moduleId,
        group,
        faceMat,
        ringMat,
        haloMesh,
        statusSprite,
        hitMesh,
        baseY: layout.position.y,
        currentTexture: faceTex,
      });
    });

    this.raycaster.layers.set(1);
  }

  public syncModules(modules: MergedModuleState[], currentModuleId: number): void {
    const moved = currentModuleId !== this.currentModuleId;
    this.currentModuleId = currentModuleId;
    this.robotTargetT = this.pathData.nodeTs[currentModuleId] ?? 0;

    if (moved && this.isSoftwareGl) {
      // Still smoothly animates via afterDraw loop
    }

    let highestCompleted = 0;

    modules.forEach((mod) => {
      if (mod.status === 'completed' && mod.id > highestCompleted) {
        highestCompleted = mod.id;
      }

      const vis = this.checkpoints.get(mod.id);
      if (!vis) return;

      // Update pad face canvas texture cleanly
      const nextTex = createCheckpointFaceTexture(
        mod.code,
        mod.status,
        mod.isCapstone,
        this.maxAnisotropy,
      );
      if (vis.currentTexture) vis.currentTexture.dispose();
      vis.currentTexture = nextTex;
      vis.faceMat.map = nextTex;
      vis.faceMat.needsUpdate = true;

      // Update rim emissive state
      if (mod.status === 'completed') {
        vis.ringMat.color.setHex(0x14b8a6);
        vis.ringMat.emissive.setHex(0x0d9488);
        vis.ringMat.emissiveIntensity = 0.8;
      } else if (mod.status === 'current') {
        vis.ringMat.color.setHex(0x38bdf8);
        vis.ringMat.emissive.setHex(0x0ea5e9);
        vis.ringMat.emissiveIntensity = 1.2;
      } else if (mod.status === 'unlocked') {
        vis.ringMat.color.setHex(0x60a5fa);
        vis.ringMat.emissive.setHex(0x2563eb);
        vis.ringMat.emissiveIntensity = 0.65;
      } else {
        vis.ringMat.color.setHex(mod.isCapstone ? 0xd9a838 : 0x94a3b8);
        vis.ringMat.emissive.setHex(mod.isCapstone ? 0x92400e : 0x334155);
        vis.ringMat.emissiveIntensity = mod.isCapstone ? 0.4 : 0.15;
      }

      // Status icon sprite
      const spriteMat = vis.statusSprite.material as THREE.SpriteMaterial;
      if (mod.status === 'completed') {
        spriteMat.map = this.spriteTextures.completed;
        vis.statusSprite.visible = true;
      } else if (mod.status === 'current') {
        spriteMat.map = this.spriteTextures.current;
        vis.statusSprite.visible = false; // Robot stands here!
      } else if (mod.isCapstone && mod.status === 'unlocked') {
        spriteMat.map = this.spriteTextures.capstone;
        vis.statusSprite.visible = true;
      } else {
        spriteMat.map = this.spriteTextures.locked;
        vis.statusSprite.visible = mod.status === 'locked';
      }
      spriteMat.needsUpdate = true;
    });

    this.updateCompletedPathRibbon(highestCompleted);
  }

  public setSelectedModule(moduleId: number | null, focusCamera = true): void {
    this.selectedModuleId = moduleId;
    if (moduleId !== null && focusCamera) {
      this.focusModule(moduleId);
    }
    this.emitProjections(true);
  }

  public focusModule(moduleId: number): void {
    const layout = getModuleLayout(moduleId);
    this.transitionGoalTarget.copy(layout.position).add(new THREE.Vector3(0, 0.7, 0));
    this.transitionGoalPos.copy(layout.position).add(new THREE.Vector3(-4.2, 8.8, 12.6));
    this.transitionActive = true;
  }

  public focusPhase(phaseId: PhaseId): void {
    const key = phaseId === 1 ? 'phase1' : phaseId === 2 ? 'phase2' : 'phase3';
    const preset = CAMERA_PRESETS[key];
    this.transitionGoalPos.copy(preset.position);
    this.transitionGoalTarget.copy(preset.target);
    this.transitionActive = true;
  }

  public resetView(): void {
    this.transitionGoalPos.copy(CAMERA_PRESETS.overview.position);
    this.transitionGoalTarget.copy(CAMERA_PRESETS.overview.target);
    this.transitionActive = true;
  }

  public fitView(): void {
    const aspect = Math.max(this.container.clientWidth / Math.max(this.container.clientHeight, 1), 0.7);
    const scale = aspect < 1.35 ? 1.26 : aspect > 1.9 ? 0.96 : 1.05;
    _vec3A
      .copy(CAMERA_PRESETS.overview.position)
      .sub(CAMERA_PRESETS.overview.target)
      .multiplyScalar(scale);
    this.transitionGoalTarget.copy(CAMERA_PRESETS.overview.target);
    this.transitionGoalPos.copy(CAMERA_PRESETS.overview.target).add(_vec3A);
    this.transitionActive = true;
  }

  public zoomBy(factor: number): void {
    this.transitionActive = false;
    _vec3A.copy(this.camera.position).sub(this.controls.target);
    const len = THREE.MathUtils.clamp(_vec3A.length() * factor, this.controls.minDistance, this.controls.maxDistance);
    _vec3A.setLength(len);
    this.camera.position.copy(this.controls.target).add(_vec3A);
    this.controls.update();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointerleave', this.onPointerLeave);
    dom.addEventListener('webglcontextlost', this.onWebGLContextLost);
    dom.addEventListener('webglcontextrestored', this.onWebGLContextRestored);
  }

  private onWebGLContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private onWebGLContextRestored = (): void => {
    this.callbacks.onContextRestored();
  };

  private updatePointer(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickModule(event: PointerEvent): number | null {
    this.updatePointer(event);
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length > 0) {
      return Number(hits[0].object.userData.moduleId) || null;
    }
    return null;
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  private onPointerMove = (event: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverRaycast < 40) return;
    this.lastHoverRaycast = now;

    const moduleId = this.pickModule(event);
    if (moduleId !== this.hoveredModuleId) {
      this.hoveredModuleId = moduleId;
      this.renderer.domElement.style.cursor = moduleId !== null ? 'pointer' : 'grab';
      this.callbacks.onHoverModule(moduleId);
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Was a drag, not a click

    const moduleId = this.pickModule(event);
    if (moduleId !== null) {
      this.callbacks.onSelectModule(moduleId);
    }
  };

  private onPointerLeave = (): void => {
    if (this.hoveredModuleId !== null) {
      this.hoveredModuleId = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverModule(null);
    }
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.emitProjections(true);
  }

  private projectWorld(worldPos: THREE.Vector3): ProjectedPoint {
    _projVec.copy(worldPos).project(this.camera);
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    const visible = _projVec.z >= -1 && _projVec.z <= 1;
    return {
      x: (_projVec.x * 0.5 + 0.5) * w,
      y: (-_projVec.y * 0.5 + 0.5) * h,
      visible,
    };
  }

  private emitProjections(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastProjectionEmit < 32) return;
    this.lastProjectionEmit = now;

    _vec3B.copy(this.robot.root.position).add(new THREE.Vector3(0, 3.15, 0));
    const robotProj = this.projectWorld(_vec3B);

    let selectedProj: ProjectedPoint | null = null;
    if (this.selectedModuleId !== null) {
      const layout = getModuleLayout(this.selectedModuleId);
      _vec3A.copy(layout.position).add(new THREE.Vector3(0, 1.35, 0));
      selectedProj = this.projectWorld(_vec3A);
    }

    const dx = this.camera.position.x - this.controls.target.x;
    const dz = this.camera.position.z - this.controls.target.z;

    this.callbacks.onProjectionsUpdate({
      robot: robotProj,
      selected: selectedProj,
      cameraYaw: Math.atan2(dx, dz),
      cameraNormTarget: {
        x: THREE.MathUtils.clamp((this.controls.target.x + 18) / 36, 0, 1),
        z: THREE.MathUtils.clamp((this.controls.target.z + 12) / 24, 0, 1),
      },
    });
  }

  private updateAnimations(dt: number): void {
    this.elapsed += dt;

    // 1. Damped camera transition
    if (this.transitionActive) {
      const k = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.transitionGoalPos, k);
      this.controls.target.lerp(this.transitionGoalTarget, k);
      if (
        this.camera.position.distanceTo(this.transitionGoalPos) < 0.08 &&
        this.controls.target.distanceTo(this.transitionGoalTarget) < 0.08
      ) {
        this.transitionActive = false;
      }
    }
    this.controls.update();

    // 2. Humanoid robot walking along spline & subtle idle animation
    const tDiff = this.robotTargetT - this.robotCurveT;
    const isWalking = Math.abs(tDiff) > 0.0025;

    if (isWalking) {
      const step = Math.sign(tDiff) * Math.min(Math.abs(tDiff), dt * 0.14);
      this.robotCurveT = THREE.MathUtils.clamp(this.robotCurveT + step, 0, 1);
      const pos = this.pathData.curve.getPointAt(this.robotCurveT);
      const nextT = THREE.MathUtils.clamp(this.robotCurveT + Math.sign(tDiff) * 0.015, 0, 1);
      const nextPos = this.pathData.curve.getPointAt(nextT);

      this.robot.root.position.set(pos.x, pos.y + 0.08, pos.z);
      const desiredYaw = Math.atan2(nextPos.x - pos.x, nextPos.z - pos.z);
      this.robotFacingYaw = THREE.MathUtils.lerp(this.robotFacingYaw, desiredYaw, 1 - Math.exp(-10 * dt));
      this.robot.root.rotation.y = this.robotFacingYaw;

      const stride = Math.sin(this.elapsed * 11.5);
      this.robot.leftLeg.rotation.x = stride * 0.55;
      this.robot.rightLeg.rotation.x = -stride * 0.55;
      this.robot.leftArm.rotation.x = -stride * 0.48;
      this.robot.rightArm.rotation.x = stride * 0.48;
      this.robot.bodyGroup.position.y = Math.abs(stride) * 0.09;
      this.robot.head.rotation.y = THREE.MathUtils.lerp(this.robot.head.rotation.y, 0, 1 - Math.exp(-6 * dt));
    } else {
      const padPos = getModuleLayout(this.currentModuleId).position;
      this.robot.root.position.lerp(
        _vec3A.set(padPos.x, padPos.y + 0.18, padPos.z),
        1 - Math.exp(-8 * dt),
      );
      // Turn robot gracefully toward camera isometric front-left
      const idleYaw = 0.25;
      this.robotFacingYaw = THREE.MathUtils.lerp(this.robotFacingYaw, idleYaw, 1 - Math.exp(-4 * dt));
      this.robot.root.rotation.y = this.robotFacingYaw;

      // Gentle breathing & curious head look
      this.robot.bodyGroup.position.y = Math.sin(this.elapsed * 2.2) * 0.04;
      this.robot.leftLeg.rotation.x = THREE.MathUtils.lerp(this.robot.leftLeg.rotation.x, 0, 1 - Math.exp(-8 * dt));
      this.robot.rightLeg.rotation.x = THREE.MathUtils.lerp(this.robot.rightLeg.rotation.x, 0, 1 - Math.exp(-8 * dt));
      this.robot.leftArm.rotation.x = Math.sin(this.elapsed * 1.6) * 0.09;
      this.robot.rightArm.rotation.x = -Math.sin(this.elapsed * 1.6) * 0.09;
      this.robot.head.rotation.y = Math.sin(this.elapsed * 0.85) * 0.22;
      this.robot.head.rotation.x = Math.sin(this.elapsed * 1.1) * 0.05;
    }

    // Subtle periodic eye blink
    const blinkCycle = this.elapsed % 4.6;
    const eyeScaleY = blinkCycle > 4.44 ? 0.15 : 1.25;
    this.robot.leftEye.scale.y = eyeScaleY;
    this.robot.rightEye.scale.y = eyeScaleY;

    // 3. Checkpoint halo highlight & gentle sprite bobbing
    this.checkpoints.forEach((vis) => {
      const isCurrent = vis.moduleId === this.currentModuleId;
      const isSelected = vis.moduleId === this.selectedModuleId;
      const isHovered = vis.moduleId === this.hoveredModuleId;
      const haloMat = vis.haloMesh.material as THREE.MeshBasicMaterial;

      if (isSelected) {
        haloMat.color.setHex(0x0284c7);
        haloMat.opacity = 0.72 + Math.sin(this.elapsed * 3.5) * 0.16;
        const s = 1.06 + Math.sin(this.elapsed * 3.5) * 0.05;
        vis.haloMesh.scale.set(s, s, 1);
      } else if (isCurrent) {
        haloMat.color.setHex(0x38bdf8);
        haloMat.opacity = 0.58 + Math.sin(this.elapsed * 2.6) * 0.18;
        const s = 1.08 + Math.sin(this.elapsed * 2.6) * 0.08;
        vis.haloMesh.scale.set(s, s, 1);
      } else if (isHovered) {
        haloMat.color.setHex(0x38bdf8);
        haloMat.opacity = 0.45;
        vis.haloMesh.scale.set(1.04, 1.04, 1);
      } else {
        haloMat.opacity = 0;
      }

      const layout = getModuleLayout(vis.moduleId);
      vis.statusSprite.position.y = layout.labelOffsetY + Math.sin(this.elapsed * 2.1 + vis.moduleId * 0.6) * 0.08;
    });

    // 4. Phase 02 IoT wireless tower signal rings
    if (this.animatedTower) {
      this.animatedTower.rings.forEach((ring) => {
        const offset = Number(ring.userData.phaseOffset) || 0;
        const p = (this.elapsed * 0.55 + offset) % 1;
        const scale = 0.55 + p * 2.4;
        ring.scale.set(scale, scale, 1);
        ring.position.y = 4.08 + p * 0.9;
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - p) * 0.65;
      });
    }

    // 5. Phase 02 Cloud gentle float
    if (this.animatedCloud) {
      this.animatedCloud.position.y = 3.35 + Math.sin(this.elapsed * 1.4) * 0.14;
    }

    // 6. Phase 03 Industrial robotic arm articulated sweep
    if (this.animatedArm) {
      this.animatedArm.turret.rotation.y = Math.sin(this.elapsed * 0.65) * 0.65;
      this.animatedArm.shoulder.rotation.z = 0.24 + Math.sin(this.elapsed * 1.1) * 0.18;
      this.animatedArm.elbow.rotation.z = -1.05 + Math.cos(this.elapsed * 1.1) * 0.22;
    }

    // 7. Capstone Trophy gentle rotation & shimmer ring
    if (this.animatedTrophy) {
      this.animatedTrophy.cup.rotation.y = Math.sin(this.elapsed * 0.5) * 0.35;
      const mat = this.animatedTrophy.auraRing.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.28 + Math.sin(this.elapsed * 2.0) * 0.14;
      const s = 1.0 + Math.sin(this.elapsed * 2.0) * 0.08;
      this.animatedTrophy.auraRing.scale.set(s, s, 1);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0.001), 0.05);
    this.lastTime = now;

    this.updateAnimations(dt);
    this.renderer.render(this.scene, this.camera);
    this.emitProjections(false);

    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointerleave', this.onPointerLeave);
    dom.removeEventListener('webglcontextlost', this.onWebGLContextLost);
    dom.removeEventListener('webglcontextrestored', this.onWebGLContextRestored);

    this.controls.dispose();
    this.checkpoints.forEach((vis) => {
      vis.currentTexture?.dispose();
      vis.faceMat.dispose();
      vis.ringMat.dispose();
      (vis.haloMesh.material as THREE.Material).dispose();
      (vis.statusSprite.material as THREE.Material).dispose();
    });
    this.checkpoints.clear();

    this.deckTextures.map.dispose();
    this.deckTextures.bumpMap.dispose();
    this.rockTextures.map.dispose();
    this.rockTextures.bumpMap.dispose();
    this.windowTexture.dispose();
    this.shadowTexture.dispose();
    this.backdropTexture.dispose();
    Object.values(this.spriteTextures).forEach((t) => t.dispose());
    this.mats.dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
    }

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });

    this.renderer.dispose();
    if (dom.parentElement) {
      dom.parentElement.removeChild(dom);
    }
  }
}
