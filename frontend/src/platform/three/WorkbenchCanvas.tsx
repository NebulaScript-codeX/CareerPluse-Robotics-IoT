import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getAssetEntry } from '../data/assetRegistry';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import { getBreadboardNodeTerminals, terminalKey } from '../engine/circuitSolver';
import { classifyWireFlow } from '../engine/wireFlow';
import type {
  CircuitSimulationResult,
  ComponentTypeId,
  MultimeterProbeState,
  PlacedComponent,
  WireConnection,
} from '../types/platform';
import { buildComponent3D, updateDmmTexture, type ComponentAssetRefs } from './models';
import { createNexoRobot, type NexoRig } from './nexoRobot';
import type { NexoWorldProjector } from '../nexo/types';
import { createBenchMatTexture, createContactShadowTexture } from './textures';
import { M13_TO_18_COMPONENT_IDS } from './realismM13to18';

export type WorkbenchTool = 'select' | 'wire' | 'probe';
export type CameraPresetKey = 'overview' | 'iso' | 'top' | 'breadboard' | 'mcu' | 'closeup' | 'multimeter';

export interface GuidedPinTarget {
  instanceId: string;
  terminalId: string;
  label: string;
  tone?: 'orange' | 'cyan';
}

interface WorkbenchCanvasProps {
  components: PlacedComponent[];
  wires: WireConnection[];
  sim: CircuitSimulationResult;
  tool: WorkbenchTool;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  pendingWireStart: { instanceId: string; terminalId: string } | null;
  pendingWireColor?: string;
  multimeter: MultimeterProbeState;
  showNexo: boolean;
  nexoTargetInstanceId?: string | null;
  nexoTargetTypeId?: ComponentTypeId | null;
  nexoMood?: 'idle' | 'point' | 'confirm' | 'warn';
  cameraPreset?: CameraPresetKey | null;
  cameraPresetTick?: number;
  focusComponentTick?: number;
  fitAssemblyTick?: number;
  exploded?: boolean;
  showFlowPulses?: boolean;
  diagnosticHighlightIds?: string[];
  guidedPinTargets?: GuidedPinTarget[];
  wireColorPresets?: { name: string; value: string }[];
  onSelectComponent: (instanceId: string | null) => void;
  onSelectWire: (wireId: string | null) => void;
  onTerminalClick: (instanceId: string, terminalId: string) => void;
  onMoveComponent?: (instanceId: string, position: [number, number, number]) => void;
  onRotateComponent?: (instanceId: string) => void;
  onRemoveComponent?: (instanceId: string) => void;
  onInspectType?: (typeId: ComponentTypeId) => void;
  onChangeWireColor?: (wireId: string, color: string) => void;
  onRemoveWire?: (wireId: string) => void;
  onBackgroundClick?: () => void;
  onRegisterProjector?: (projector: NexoWorldProjector | null) => void;
  onRegisterScreenshotCapture?: (fn: (() => string | null) | null) => void;
}

const CAMERA_PRESETS: Record<CameraPresetKey, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [0.35, 5.4, 6.2], target: [0, 0.22, 0.08] },
  iso: { pos: [5.0, 4.6, 5.0], target: [0, 0.22, 0.05] },
  top: { pos: [0.0, 9.2, 0.01], target: [0, 0, 0.05] },
  breadboard: { pos: [0.0, 4.6, 3.2], target: [0, 0.18, 0.1] },
  mcu: { pos: [-1.9, 3.8, 2.8], target: [-1.7, 0.15, -0.05] },
  closeup: { pos: [0.7, 2.2, 2.6], target: [0.3, 0.26, -0.05] },
  multimeter: { pos: [2.8, 3.6, 3.0], target: [2.0, 0.2, 0.1] },
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function WorkbenchCanvas(props: WorkbenchCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const [hoverTip, setHoverTip] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
    meta?: string;
    hint?: string;
  } | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const pinBadgeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const selectionAnchorRef = useRef<HTMLDivElement | null>(null);

  interface WirePulseEntry {
    wireId: string;
    curve: THREE.CubicBezierCurve3;
    length: number;
    group: THREE.Group;
    pulses: { cone: THREE.Mesh; halo: THREE.Mesh; phase: number }[];
    coneMat: THREE.MeshBasicMaterial;
    haloMat: THREE.MeshBasicMaterial;
    wireMesh: THREE.Mesh;
  }

  const sceneRefs = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    compGroup: THREE.Group;
    wireGroup: THREE.Group;
    pulseGroup: THREE.Group;
    probeGroup: THREE.Group;
    wirePulses: Map<string, WirePulseEntry>;
    pulseConeGeo: THREE.ConeGeometry;
    pulseHaloGeo: THREE.SphereGeometry;
    assets: Map<string, ComponentAssetRefs>;
    nexo: NexoRig;
    maxAniso: number;
    camTargetPos: THREE.Vector3 | null;
    camTargetLook: THREE.Vector3 | null;
    lastDmmText: string;
    isSoftwareGl: boolean;
    reducedMotion: boolean;
    lightingRig: {
      renderer: THREE.WebGLRenderer;
      hemi: THREE.HemisphereLight;
      keyLight: THREE.DirectionalLight;
      fillLight: THREE.DirectionalLight;
      rimLight: THREE.DirectionalLight;
      kickLight: THREE.DirectionalLight;
      enhanced: boolean;
    };
  } | null>(null);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 960, container.clientHeight || 560);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf3f3ef);
    scene.fog = new THREE.Fog(0xf3f3ef, 20, 42);

    // Studio environment reflections (RoomEnvironment PMREM)
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 960) / (container.clientHeight || 560),
      0.1,
      80
    );
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.0;
    controls.maxDistance = 16.0;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.update();

    // Balanced studio lighting rig (warm key + cool hemisphere fill + rim)
    const hemi = new THREE.HemisphereLight(0xf6f8fc, 0xd8d4ca, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.85);
    keyLight.position.set(6, 11, 7);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdce8f8, 0.68);
    rimLight.position.set(-7, 6, -7);
    scene.add(rimLight);

    // Optional studio fill & grazing kick lights (enabled exclusively when M13–M18 assets are on the bench)
    const fillLight = new THREE.DirectionalLight(0xcfe4ff, 0);
    fillLight.position.set(-6.5, 4.2, 5.5);
    scene.add(fillLight);

    const kickLight = new THREE.DirectionalLight(0xffe2b8, 0);
    kickLight.position.set(7.2, 3.8, -6.5);
    scene.add(kickLight);

    // Workbench desk slab & ESD mat
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0xe6e6e1, roughness: 0.9, metalness: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.22;
    floor.receiveShadow = true;
    scene.add(floor);

    const benchTop = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.22, 6.4),
      new THREE.MeshStandardMaterial({ color: 0xdeded8, roughness: 0.6, metalness: 0.05 })
    );
    benchTop.position.y = -0.11;
    benchTop.receiveShadow = true;
    scene.add(benchTop);

    const esdMat = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 5.6),
      new THREE.MeshStandardMaterial({
        map: createBenchMatTexture(maxAniso),
        roughness: 0.82,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    esdMat.rotation.x = -Math.PI / 2;
    esdMat.position.y = 0.002;
    esdMat.receiveShadow = true;
    scene.add(esdMat);

    // Soft contact shadow under bench
    const benchShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(13.5, 8.2),
      new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.5, depthWrite: false })
    );
    benchShadow.rotation.x = -Math.PI / 2;
    benchShadow.position.y = -0.215;
    scene.add(benchShadow);

    const compGroup = new THREE.Group();
    const wireGroup = new THREE.Group();
    const pulseGroup = new THREE.Group();
    const probeGroup = new THREE.Group();
    const pinIndicatorGroup = new THREE.Group();
    scene.add(compGroup, wireGroup, pulseGroup, probeGroup, pinIndicatorGroup);

    // Shared geometries for directional voltage/signal flow pulse indicators
    const pulseConeGeo = new THREE.ConeGeometry(0.056, 0.145, 10);
    pulseConeGeo.rotateX(Math.PI / 2); // align cone apex along +Z for lookAt() tangent tracking
    const pulseHaloGeo = new THREE.SphereGeometry(0.072, 8, 8);
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Reusable 3D pulsating indicators for hovered/active pins and connected connection nodes
    const pinRingGeo = new THREE.RingGeometry(0.068, 0.098, 28);
    const pinHaloGeo = new THREE.SphereGeometry(0.078, 12, 12);
    const primaryRingMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const primaryRing = new THREE.Mesh(pinRingGeo, primaryRingMat);
    primaryRing.renderOrder = 30;
    primaryRing.visible = false;
    pinIndicatorGroup.add(primaryRing);

    const primaryOuterRingMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const primaryOuterRing = new THREE.Mesh(pinRingGeo, primaryOuterRingMat);
    primaryOuterRing.renderOrder = 29;
    primaryOuterRing.visible = false;
    pinIndicatorGroup.add(primaryOuterRing);

    const primaryHaloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthTest: false,
      depthWrite: false,
    });
    const primaryHalo = new THREE.Mesh(pinHaloGeo, primaryHaloMat);
    primaryHalo.renderOrder = 28;
    primaryHalo.visible = false;
    pinIndicatorGroup.add(primaryHalo);

    const peerRingMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const peerRingPool: THREE.Mesh[] = Array.from({ length: 16 }, () => {
      const m = new THREE.Mesh(pinRingGeo, peerRingMat);
      m.renderOrder = 27;
      m.visible = false;
      pinIndicatorGroup.add(m);
      return m;
    });
    const _indPos = new THREE.Vector3();

    // Live cursor-following wire preview mesh (only visible during active wiring)
    const previewWireMat = new THREE.MeshStandardMaterial({
      color: 0xc7a42e,
      emissive: 0xc7a42e,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.88,
      roughness: 0.4,
    });
    let previewWireMesh: THREE.Mesh | null = null;
    const wirePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.32);
    const wireCursorWorld = new THREE.Vector3();
    let hoveredTerm: { instanceId: string; terminalId: string; isBreadboard: boolean } | null = null;
    let hoveredBbPeers = new Set<string>();
    let hoveredNetPeers = new Set<string>();
    let hoveredComponentId: string | null = null;

    const updatePreviewWire = (cursorPos: THREE.Vector3 | null) => {
      const start = propsRef.current.pendingWireStart;
      if (!start || !cursorPos) {
        if (previewWireMesh) {
          scene.remove(previewWireMesh);
          previewWireMesh.geometry.dispose();
          previewWireMesh = null;
        }
        return;
      }
      const startAsset = sceneRefs.current?.assets.get(start.instanceId);
      const startTermMesh = startAsset?.terminalMeshes.get(start.terminalId);
      if (!startTermMesh) return;
      const p1 = new THREE.Vector3();
      startTermMesh.getWorldPosition(p1);
      const p2 = cursorPos.clone();
      const dist = p1.distanceTo(p2);
      const arch = Math.min(1.4, Math.max(0.38, dist * 0.3));
      const c1 = new THREE.Vector3(p1.x, Math.max(p1.y, p2.y) + arch, p1.z);
      const c2 = new THREE.Vector3(p2.x, Math.max(p1.y, p2.y) + arch, p2.z);
      const curve = new THREE.CubicBezierCurve3(p1, c1, c2, p2);
      const geo = new THREE.TubeGeometry(curve, 22, 0.028, 8, false);
      previewWireMat.color.set(propsRef.current.pendingWireColor ?? '#C7A42E');
      previewWireMat.emissive.set(propsRef.current.pendingWireColor ?? '#C7A42E');
      if (previewWireMesh) {
        previewWireMesh.geometry.dispose();
        previewWireMesh.geometry = geo;
      } else {
        previewWireMesh = new THREE.Mesh(geo, previewWireMat);
        previewWireMesh.raycast = () => {}; // never block terminal picking
        scene.add(previewWireMesh);
      }
    };

    // NEXO articulated robot companion parked beside upper-left bench corner
    const nexo = createNexoRobot();
    nexo.root.position.set(-4.65, 0, -1.95);
    nexo.root.rotation.y = 0.65;
    nexo.root.visible = propsRef.current.showNexo;
    scene.add(nexo.root);

    sceneRefs.current = {
      scene,
      camera,
      controls,
      compGroup,
      wireGroup,
      pulseGroup,
      probeGroup,
      wirePulses: new Map(),
      pulseConeGeo,
      pulseHaloGeo,
      assets: new Map(),
      nexo,
      maxAniso,
      camTargetPos: null,
      camTargetLook: null,
      lastDmmText: '',
      isSoftwareGl,
      reducedMotion,
      lightingRig: {
        renderer,
        hemi,
        keyLight,
        fillLight,
        rimLight,
        kickLight,
        enhanced: false,
      },
    };

    const _projVec = new THREE.Vector3();
    const projectWorld: NexoWorldProjector = (instanceId, typeId, terminalId) => {
      const sr = sceneRefs.current;
      if (!sr) return null;
      const p = propsRef.current;
      let targetAsset: ComponentAssetRefs | undefined;
      if (instanceId) targetAsset = sr.assets.get(instanceId);
      if (!targetAsset && typeId) {
        const match = p.components.find((c) => c.typeId === typeId);
        if (match) targetAsset = sr.assets.get(match.instanceId);
      }
      if (!targetAsset) return null;
      if (terminalId && targetAsset.terminalMeshes.has(terminalId)) {
        targetAsset.terminalMeshes.get(terminalId)!.getWorldPosition(_projVec);
      } else {
        targetAsset.root.getWorldPosition(_projVec);
        _projVec.y += 0.32;
      }
      _projVec.project(sr.camera);
      if (_projVec.z > 1 || _projVec.z < -1) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        x: rect.left + (_projVec.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-_projVec.y * 0.5 + 0.5) * rect.height,
      };
    };
    propsRef.current.onRegisterProjector?.(projectWorld);

    const captureScreenshot = (): string | null => {
      try {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    };
    propsRef.current.onRegisterScreenshotCapture?.(captureScreenshot);

    // Cancel camera glide immediately when user drags
    controls.addEventListener('start', () => {
      if (sceneRefs.current) {
        sceneRefs.current.camTargetPos = null;
        sceneRefs.current.camTargetLook = null;
      }
    });

    // Raycasting & bench-plane drag setup
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const dragHitPoint = new THREE.Vector3();
    const dragOffset = new THREE.Vector3();
    let dragging: { instanceId: string; startY: number; moved: boolean } | null = null;
    let downPos = { x: 0, y: 0 };
    let lastMoveCheck = 0;

    const getCanvasPointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    };

    const findOwner = (obj: THREE.Object3D): THREE.Object3D | null => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.isTerminal || cur.userData?.isWire || cur.userData?.isComponent) return cur;
        cur = cur.parent;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
      if (ev.button !== 0 || propsRef.current.tool !== 'select' || !propsRef.current.onMoveComponent) return;
      getCanvasPointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([compGroup], true);
      if (hits.length === 0) return;
      if (hits.some((h) => h.object.userData?.isTerminal)) return; // Let click handler wire terminal cleanly
      const owner = findOwner(hits[0].object);
      if (!owner || owner.userData?.isTerminal || !owner.userData?.isComponent) return;
      const compId = owner.userData.instanceId as string;
      const comp = propsRef.current.components.find((c) => c.instanceId === compId);
      if (!comp || comp.locked) return;
      dragPlane.constant = -comp.position[1];
      if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
        dragOffset.set(comp.position[0] - dragHitPoint.x, 0, comp.position[2] - dragHitPoint.z);
        dragging = { instanceId: compId, startY: comp.position[1], moved: false };
        controls.enabled = false;
        renderer.domElement.style.cursor = 'grabbing';
        renderer.domElement.setPointerCapture?.(ev.pointerId);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (dragging) {
        getCanvasPointer(ev);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragHitPoint)) {
          const nextX = THREE.MathUtils.clamp(dragHitPoint.x + dragOffset.x, -4.8, 4.8);
          const nextZ = THREE.MathUtils.clamp(dragHitPoint.z + dragOffset.z, -2.4, 2.4);
          if (Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) > 4) {
            dragging.moved = true;
          }
          if (dragging.moved) {
            const asset = sceneRefs.current?.assets.get(dragging.instanceId);
            if (asset) asset.root.position.set(nextX, dragging.startY, nextZ);
            propsRef.current.onMoveComponent?.(dragging.instanceId, [
              Number(nextX.toFixed(2)),
              dragging.startY,
              Number(nextZ.toFixed(2)),
            ]);
            setHoverTip(null);
          }
        }
        return;
      }

      const now = performance.now();
      const local = getCanvasPointer(ev);
      raycaster.setFromCamera(pointer, camera);

      // Always keep live preview wire responsive every move while wiring
      if (propsRef.current.pendingWireStart) {
        const termHits = raycaster.intersectObjects([compGroup], true).filter((h) => h.object.userData?.isTerminal);
        if (termHits.length > 0) {
          const tData = termHits[0].object.userData;
          const snapMesh = sceneRefs.current?.assets.get(tData.instanceId)?.terminalMeshes.get(tData.terminalId);
          if (snapMesh) {
            snapMesh.getWorldPosition(wireCursorWorld);
            updatePreviewWire(wireCursorWorld);
          }
        } else if (raycaster.ray.intersectPlane(wirePlane, wireCursorWorld)) {
          updatePreviewWire(wireCursorWorld);
        }
      } else if (previewWireMesh) {
        updatePreviewWire(null);
      }

      if (now - lastMoveCheck < 35) return;
      lastMoveCheck = now;

      const hits = raycaster.intersectObjects([compGroup, wireGroup], true);
      if (hits.length > 0) {
        // Terminal-first priority makes pin selection crisp & effortless
        const termHit = hits.find((h) => h.object.userData?.isTerminal);
        if (termHit) {
          const owner = termHit.object;
          const instId = owner.userData.instanceId as string;
          const termId = owner.userData.terminalId as string;
          const compObj = propsRef.current.components.find((c) => c.instanceId === instId);
          const isBb = compObj?.typeId === 'breadboard';
          hoveredTerm = {
            instanceId: instId,
            terminalId: termId,
            isBreadboard: isBb,
          };
          hoveredComponentId = instId;
          hoveredBbPeers = isBb
            ? new Set(getBreadboardNodeTerminals(termId))
            : new Set();
          hoveredNetPeers.clear();
          const tKey = terminalKey(instId, termId);
          const simNet = propsRef.current.sim.netByTerminal[tKey];
          if (simNet) {
            for (const [k, n] of Object.entries(propsRef.current.sim.netByTerminal)) {
              if (n === simNet && k !== tKey) hoveredNetPeers.add(k);
            }
          }
          const nodeVoltage = propsRef.current.sim.nodeVoltages[tKey];
          const voltageText =
            propsRef.current.sim.running && typeof nodeVoltage === 'number'
              ? `${nodeVoltage.toFixed(2)} V`
              : null;
          const linkedCount = hoveredNetPeers.size;
          const metaParts = [
            owner.userData.terminalRole ? String(owner.userData.terminalRole).toUpperCase() : null,
            voltageText,
            linkedCount > 0 ? `${linkedCount} linked node${linkedCount > 1 ? 's' : ''}` : null,
          ].filter(Boolean);
          renderer.domElement.style.cursor = 'crosshair';
          setHoverTip({
            x: local.x,
            y: local.y,
            title: `${compObj?.label ?? 'Component'} · ${owner.userData.terminalLabel}`,
            subtitle: owner.userData.terminalDesc || owner.userData.terminalRole,
            meta: metaParts.length > 0 ? metaParts.join(' · ') : undefined,
            hint: propsRef.current.pendingWireStart
              ? 'Click to finish jumper wire here'
              : propsRef.current.tool === 'probe'
                ? 'Click to place multimeter probe'
                : 'Click to start wiring from this pin',
          });
          return;
        }
        hoveredTerm = null;
        hoveredBbPeers.clear();
        hoveredNetPeers.clear();
        const owner = findOwner(hits[0].object);
        if (owner?.userData?.isWire) {
          hoveredComponentId = null;
          renderer.domElement.style.cursor = 'pointer';
          const wObj = propsRef.current.wires.find((w) => w.id === owner.userData.wireId);
          const flow = wObj
            ? classifyWireFlow(wObj, propsRef.current.components, propsRef.current.sim)
            : null;
          setHoverTip({
            x: local.x,
            y: local.y,
            title: owner.userData.broken
              ? 'Jumper Wire (Open Fault)'
              : flow?.active
                ? `Jumper Wire · ${flow.label}`
                : 'Jumper Wire',
            subtitle: owner.userData.broken
              ? 'Click to inspect & repair open break'
              : flow?.active
                ? `${flow.oscillate ? 'Alternating AC flow' : flow.direction > 0 ? 'Flow direction: start → end' : 'Flow direction: end → start'} · Click to edit`
                : propsRef.current.sim.running
                  ? 'No active voltage/current detected · Click to edit'
                  : 'Click to recolor or remove',
          });
          return;
        }
        if (owner?.userData?.isComponent) {
          const typeId = owner.userData.typeId as ComponentTypeId;
          hoveredComponentId = (owner.userData.instanceId as string) ?? null;
          const spec = COMPONENT_CATALOG[typeId];
          const entry = getAssetEntry(typeId);
          renderer.domElement.style.cursor = propsRef.current.tool === 'select' && propsRef.current.onMoveComponent ? 'grab' : 'pointer';
          const vLabel = entry?.operatingVoltage
            ? entry.operatingVoltage.min === entry.operatingVoltage.max
              ? `${entry.operatingVoltage.recommended} V`
              : `${entry.operatingVoltage.min}–${entry.operatingVoltage.max} V`
            : null;
          const pinCount = spec?.terminals.length ?? 0;
          const keyPins = spec
            ? spec.id === 'breadboard'
              ? 'Power rails +/− · 5-pin rows'
              : spec.terminals
                  .slice(0, 4)
                  .map((t) => t.label)
                  .join(', ') + (pinCount > 4 ? ` (+${pinCount - 4})` : '')
            : '';
          const metaParts = [spec?.category, vLabel, keyPins].filter(Boolean);
          setHoverTip({
            x: local.x,
            y: local.y,
            title: spec?.name ?? typeId,
            subtitle: spec?.summary ?? '',
            meta: metaParts.join(' · '),
            hint:
              propsRef.current.tool === 'wire'
                ? 'Click a pin dot to connect wire'
                : propsRef.current.tool === 'probe'
                  ? 'Click two terminals to measure'
                  : propsRef.current.onMoveComponent
                    ? 'Click to inspect · Drag to move · R rotates'
                    : 'Click to inspect specifications',
          });
          return;
        }
      }
      hoveredTerm = null;
      hoveredBbPeers.clear();
      hoveredNetPeers.clear();
      hoveredComponentId = null;
      renderer.domElement.style.cursor = propsRef.current.tool === 'select' ? 'grab' : 'crosshair';
      setHoverTip(null);
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (dragging) {
        const wasMoved = dragging.moved;
        const compId = dragging.instanceId;
        dragging = null;
        controls.enabled = true;
        renderer.domElement.releasePointerCapture?.(ev.pointerId);
        renderer.domElement.style.cursor = 'grab';
        if (wasMoved) {
          propsRef.current.onSelectComponent(compId);
          return;
        }
      }

      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      if (dist > 6) return; // Was an orbit drag
      getCanvasPointer(ev);
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects([compGroup, wireGroup], true);
      if (hits.length === 0) {
        propsRef.current.onBackgroundClick?.();
        return;
      }

      const termHit = hits.find((h) => h.object.userData?.isTerminal);
      if (termHit) {
        propsRef.current.onTerminalClick(termHit.object.userData.instanceId, termHit.object.userData.terminalId);
        return;
      }

      const owner = findOwner(hits[0].object);
      if (owner?.userData?.isWire) {
        propsRef.current.onSelectWire(owner.userData.wireId);
      } else if (owner?.userData?.isComponent) {
        propsRef.current.onSelectComponent(owner.userData.instanceId);
      }
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }
      if (ev.key === 'r' || ev.key === 'R') {
        const selId = propsRef.current.selectedComponentId;
        if (selId && propsRef.current.onRotateComponent) {
          propsRef.current.onRotateComponent(selId);
        }
      } else if (ev.key === 'Escape') {
        propsRef.current.onBackgroundClick?.();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);

    // Resize observer for crisp dynamic container layout
    const ro = new ResizeObserver(() => {
      if (!container || !sceneRefs.current) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop with software-WebGL pacing & zero GC allocations
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    const _nexoTarget = new THREE.Vector3();
    const _proj = new THREE.Vector3();
    const _pulsePos = new THREE.Vector3();
    const _pulseTan = new THREE.Vector3();
    const _pulseLook = new THREE.Vector3();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const tick = () => {
      if (disposed || !sceneRefs.current) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const p = propsRef.current;
      const sr = sceneRefs.current;

      // Smooth damped camera preset transitions
      if (sr.camTargetPos && sr.camTargetLook) {
        const k = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(sr.camTargetPos, k);
        controls.target.lerp(sr.camTargetLook, k);
        if (camera.position.distanceTo(sr.camTargetPos) < 0.03) {
          sr.camTargetPos = null;
          sr.camTargetLook = null;
        }
      }

      // Live electrical visualization updates (LED glow, switch lever, pot knob, motor spin)
      for (const comp of p.components) {
        const asset = sr.assets.get(comp.instanceId);
        if (!asset) continue;
        const st = p.sim.componentStates[comp.instanceId];

        if (asset.ledDomeMat) {
          const glow = st?.litIntensity ?? 0;
          asset.ledDomeMat.emissiveIntensity = 0.05 + glow * 2.2;
          if (asset.ledGlowMesh) {
            const gm = asset.ledGlowMesh.material as THREE.MeshBasicMaterial;
            gm.opacity = glow * 0.36;
            asset.ledGlowMesh.scale.setScalar(0.85 + glow * 0.45);
          }
        }
        if (asset.switchLever) {
          const targetX = comp.switchClosed ? 0.12 : -0.12;
          asset.switchLever.position.x = THREE.MathUtils.lerp(asset.switchLever.position.x, targetX, 0.25);
        }
        if (asset.buttonCap) {
          const targetY = comp.buttonPressed ? 0.19 : 0.25;
          asset.buttonCap.position.y = THREE.MathUtils.lerp(asset.buttonCap.position.y, targetY, 0.35);
        }
        if (asset.potKnob) {
          const angle = (0.5 - (comp.potPosition ?? 0.5)) * 4.4;
          asset.potKnob.rotation.y = THREE.MathUtils.lerp(asset.potKnob.rotation.y, angle, 0.25);
        }
        if (asset.motorRotor && st?.active) {
          const speed = 3.5 + st.litIntensity * 12;
          if (comp.typeId === 'dc_motor' || comp.typeId === 'dt_turbine_asset') {
            asset.motorRotor.rotation.x += dt * speed;
          } else if (comp.typeId === 'tt_gear_motor' || comp.typeId === 'robot_wheel') {
            asset.motorRotor.rotation.z += dt * (speed * 0.7);
          } else if (comp.typeId === 'servo_sg90' || comp.typeId === 'servo_mg996r') {
            const targetAngle = ((st.litIntensity - 0.5) * 1.8);
            asset.motorRotor.rotation.y = THREE.MathUtils.lerp(asset.motorRotor.rotation.y, targetAngle, 0.18);
          } else if (comp.typeId === 'quadcopter_uav') {
            asset.motorRotor.children.forEach((hub, i) => {
              hub.rotation.y += dt * (i % 2 === 0 ? speed * 1.1 : -speed * 1.1);
            });
          } else if (comp.typeId === 'industrial_arm_6axis' || comp.typeId === 'ros2_urdf_arm') {
            const targetAngle = Math.sin(elapsed * 0.9) * 0.35;
            asset.motorRotor.rotation.y = THREE.MathUtils.lerp(asset.motorRotor.rotation.y, targetAngle, 0.12);
          } else {
            asset.motorRotor.rotation.y += dt * (speed * 0.55);
          }
        }
        if (asset.statusLeds && asset.statusLeds.length > 0) {
          const targetGlow = st?.active ? 1.15 : 0.4;
          for (const mat of asset.statusLeds) {
            mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetGlow, 0.15);
          }
        }
        if (asset.highlightRing) {
          const mat = asset.highlightRing.material as THREE.MeshBasicMaterial;
          const isSel = p.selectedComponentId === comp.instanceId;
          const isDiag = p.diagnosticHighlightIds?.includes(comp.instanceId) ?? false;
          const isNexo = p.nexoTargetInstanceId === comp.instanceId || (p.nexoTargetTypeId && comp.typeId === p.nexoTargetTypeId);
          mat.color.setHex(isDiag ? 0xb42318 : isSel ? 0x141414 : 0xc7a42e);
          mat.opacity = isSel ? 0.65 : isDiag ? 0.7 : isNexo ? 0.52 : 0.0;
        }
        if (asset.dmmScreenMesh && p.multimeter.displayText !== sr.lastDmmText) {
          sr.lastDmmText = p.multimeter.displayText;
          updateDmmTexture(asset.dmmScreenMesh, p.multimeter.mode.replace('_', ' '), p.multimeter.displayText, p.multimeter.unit);
        }
        // Highlight active, hovered, breadboard-node, net-peer, probe, and selected-wire terminals
        const selWire = p.selectedWireId ? p.wires.find((w) => w.id === p.selectedWireId) : null;
        const isCompHovered = hoveredComponentId === comp.instanceId;
        const wave = sr.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 6.4);
        const softWave = sr.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 4.0);
        for (const [tid, tMesh] of asset.terminalMeshes.entries()) {
          const tMat = tMesh.material as THREE.MeshStandardMaterial;
          const tKey = terminalKey(comp.instanceId, tid);
          const isStart = p.pendingWireStart?.instanceId === comp.instanceId && p.pendingWireStart?.terminalId === tid;
          const isHovered = hoveredTerm?.instanceId === comp.instanceId && hoveredTerm?.terminalId === tid;
          const isBbPeer =
            comp.typeId === 'breadboard' &&
            hoveredTerm?.instanceId === comp.instanceId &&
            hoveredBbPeers.has(tid);
          const isNetPeer = Boolean(hoveredTerm && hoveredNetPeers.has(tKey));
          const isWireEnd =
            selWire &&
            ((selWire.fromInstanceId === comp.instanceId && selWire.fromTerminalId === tid) ||
              (selWire.toInstanceId === comp.instanceId && selWire.toTerminalId === tid));
          const isProbeR = p.multimeter.redTarget?.instanceId === comp.instanceId && p.multimeter.redTarget?.terminalId === tid;
          const isProbeB = p.multimeter.blackTarget?.instanceId === comp.instanceId && p.multimeter.blackTarget?.terminalId === tid;
          const isEnergized =
            p.sim.running && Math.abs(p.sim.nodeVoltages[tKey] ?? 0) > 0.35;
          const isWiringMode = p.tool === 'wire' || p.tool === 'probe';

          if (isStart) {
            tMat.emissive.setHex(0xc7a42e);
            tMat.emissiveIntensity = 1.35 + wave * 0.7;
            tMesh.scale.setScalar(1.48 + wave * 0.24);
          } else if (isProbeR) {
            tMat.emissive.setHex(0xb92c25);
            tMat.emissiveIntensity = 1.15 + softWave * 0.5;
            tMesh.scale.setScalar(1.36 + softWave * 0.14);
          } else if (isProbeB) {
            tMat.emissive.setHex(0x2563eb);
            tMat.emissiveIntensity = 1.0 + softWave * 0.45;
            tMesh.scale.setScalar(1.36 + softWave * 0.14);
          } else if (isHovered) {
            tMat.emissive.setHex(0x0ea5e9);
            tMat.emissiveIntensity = 1.2 + wave * 0.65;
            tMesh.scale.setScalar(1.42 + wave * 0.22);
          } else if (isWireEnd) {
            tMat.emissive.setHex(0xc7a42e);
            tMat.emissiveIntensity = 1.05 + softWave * 0.45;
            tMesh.scale.setScalar(1.35 + softWave * 0.16);
          } else if (isNetPeer || isBbPeer) {
            tMat.emissive.setHex(0x38bdf8);
            tMat.emissiveIntensity = 0.7 + wave * 0.55;
            tMesh.scale.setScalar(1.22 + wave * 0.18);
          } else if (isCompHovered && comp.typeId !== 'breadboard') {
            tMat.emissive.setHex(isEnergized ? 0x0ea5e9 : 0xc7a42e);
            tMat.emissiveIntensity = (isEnergized ? 0.45 : 0.28) + softWave * 0.32;
            tMesh.scale.setScalar((isWiringMode ? 1.24 : 1.12) + softWave * 0.12);
          } else if (isWiringMode && comp.typeId !== 'breadboard') {
            tMat.emissive.setHex(isEnergized ? 0x0284c7 : 0x64748b);
            tMat.emissiveIntensity = isEnergized ? 0.35 + softWave * 0.25 : 0.12 + softWave * 0.1;
            tMesh.scale.setScalar(1.18 + softWave * 0.08);
          } else {
            tMat.emissive.setHex(0x000000);
            tMat.emissiveIntensity = 0;
            tMesh.scale.setScalar(isWiringMode ? 1.2 : 1.0);
          }
        }
      }

      // Position & animate pulsating 3D rings + halo on hovered/pending pin & linked nodes
      const primaryPinRef = hoveredTerm ?? p.pendingWireStart;
      const primaryPinMesh = primaryPinRef
        ? sr.assets.get(primaryPinRef.instanceId)?.terminalMeshes.get(primaryPinRef.terminalId)
        : undefined;
      if (primaryPinMesh && primaryPinRef) {
        const isStartOnly = !hoveredTerm && Boolean(p.pendingWireStart);
        const primaryColor = isStartOnly ? 0xc7a42e : 0x0ea5e9;
        const fastPulse = sr.reducedMotion ? 0.45 : (elapsed * 1.45) % 1;
        const breathe = sr.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 6.4);

        primaryPinMesh.getWorldPosition(_indPos);
        primaryRing.visible = true;
        primaryRing.position.copy(_indPos);
        primaryRing.quaternion.copy(camera.quaternion);
        primaryRing.scale.setScalar(1.0 + breathe * 0.45);
        primaryRingMat.color.setHex(primaryColor);
        primaryRingMat.opacity = 0.65 + breathe * 0.3;

        primaryOuterRing.visible = !sr.reducedMotion;
        primaryOuterRing.position.copy(_indPos);
        primaryOuterRing.quaternion.copy(camera.quaternion);
        primaryOuterRing.scale.setScalar(1.0 + fastPulse * 1.65);
        primaryOuterRingMat.color.setHex(primaryColor);
        primaryOuterRingMat.opacity = (1.0 - fastPulse) * 0.62;

        primaryHalo.visible = true;
        primaryHalo.position.copy(_indPos);
        primaryHalo.scale.setScalar(1.1 + breathe * 0.65);
        primaryHaloMat.color.setHex(isStartOnly ? 0xf5c842 : 0x38bdf8);
        primaryHaloMat.opacity = 0.16 + breathe * 0.2;
      } else {
        primaryRing.visible = false;
        primaryOuterRing.visible = false;
        primaryHalo.visible = false;
      }

      // Highlight connected electrical node peers (same net via wires OR same breadboard row/rail)
      let peerIdx = 0;
      if (hoveredTerm) {
        const peerWave = sr.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 5.2);
        const placedKeys = new Set<string>();
        const showPeerRing = (instId: string, tid: string) => {
          if (peerIdx >= peerRingPool.length) return;
          const k = terminalKey(instId, tid);
          if (placedKeys.has(k)) return;
          if (instId === hoveredTerm?.instanceId && tid === hoveredTerm?.terminalId) return;
          const mesh = sr.assets.get(instId)?.terminalMeshes.get(tid);
          if (!mesh) return;
          placedKeys.add(k);
          mesh.getWorldPosition(_indPos);
          const ring = peerRingPool[peerIdx++];
          ring.visible = true;
          ring.position.copy(_indPos);
          ring.quaternion.copy(camera.quaternion);
          ring.scale.setScalar(0.85 + peerWave * 0.48);
        };
        for (const k of hoveredNetPeers) {
          const sep = k.indexOf('::');
          if (sep > 0) showPeerRing(k.slice(0, sep), k.slice(sep + 2));
        }
        if (hoveredTerm.isBreadboard) {
          for (const tid of hoveredBbPeers) {
            showPeerRing(hoveredTerm.instanceId, tid);
          }
        }
        peerRingMat.opacity = 0.42 + peerWave * 0.42;
      }
      for (let i = peerIdx; i < peerRingPool.length; i++) {
        peerRingPool[i].visible = false;
      }

      if (!p.pendingWireStart && previewWireMesh) {
        updatePreviewWire(null);
      }

      // Live animated voltage / signal flow pulses along active circuit wires
      const pulsesEnabled = p.showFlowPulses !== false;
      for (const entry of sr.wirePulses.values()) {
        const w = p.wires.find((item) => item.id === entry.wireId);
        const wireMat = entry.wireMesh.material as THREE.MeshStandardMaterial;
        const isSel = w ? p.selectedWireId === w.id : false;

        if (!w || !p.sim.running || w.broken) {
          entry.group.visible = false;
          if (!isSel && !w?.broken) {
            wireMat.emissive.setHex(0x000000);
            wireMat.emissiveIntensity = 0;
          }
          continue;
        }

        const flow = classifyWireFlow(w, p.components, p.sim);
        if (!flow.active) {
          entry.group.visible = false;
          if (!isSel) {
            wireMat.emissive.setHex(0x000000);
            wireMat.emissiveIntensity = 0;
          }
          continue;
        }

        // Subtle luminous sheen on live energized conductors
        if (!isSel) {
          wireMat.emissive.setHex(flow.colorHex);
          const breathe = sr.reducedMotion ? 0.22 : 0.16 + 0.1 * Math.sin(elapsed * 4.2 + entry.length);
          wireMat.emissiveIntensity = flow.kind === 'short' ? 0.45 + 0.25 * Math.sin(elapsed * 14) : breathe;
        }

        if (!pulsesEnabled) {
          entry.group.visible = false;
          continue;
        }

        entry.group.visible = true;
        entry.coneMat.color.setHex(flow.colorHex);
        entry.haloMat.color.setHex(flow.colorHex);

        for (let i = 0; i < entry.pulses.length; i++) {
          const unit = entry.pulses[i];
          let u: number;
          let dirSign = flow.direction;

          if (sr.reducedMotion) {
            u = unit.phase;
          } else if (flow.oscillate) {
            const wave = Math.sin(elapsed * 4.6 + i * 1.4);
            u = THREE.MathUtils.clamp(unit.phase + wave * 0.16, 0.08, 0.92);
            dirSign = Math.cos(elapsed * 4.6 + i * 1.4) >= 0 ? 1 : -1;
          } else {
            const raw = (unit.phase + elapsed * flow.speed * flow.direction) % 1;
            u = raw < 0 ? raw + 1 : raw;
          }

          entry.curve.getPointAt(u, _pulsePos);
          entry.curve.getTangentAt(u, _pulseTan);
          if (dirSign < 0) _pulseTan.negate();

          const edgeFade = Math.sin(u * Math.PI);
          const pulseScale = 0.72 + 0.38 * edgeFade;
          unit.cone.position.copy(_pulsePos);
          _pulseLook.copy(_pulsePos).add(_pulseTan);
          unit.cone.lookAt(_pulseLook);
          unit.cone.scale.setScalar(pulseScale);

          unit.halo.position.copy(_pulsePos);
          unit.halo.scale.setScalar(pulseScale * (0.95 + (sr.reducedMotion ? 0 : 0.2 * Math.sin(elapsed * 6 + i))));
        }

        entry.coneMat.opacity = flow.kind === 'short' ? 0.98 : 0.92;
        entry.haloMat.opacity = flow.kind === 'short' ? 0.42 : 0.32;
      }

      // NEXO real 3D target tracking
      sr.nexo.root.visible = p.showNexo;
      if (p.showNexo) {
        let targetAsset: ComponentAssetRefs | undefined;
        if (p.nexoTargetInstanceId) targetAsset = sr.assets.get(p.nexoTargetInstanceId);
        if (!targetAsset && p.nexoTargetTypeId) {
          const match = p.components.find((c) => c.typeId === p.nexoTargetTypeId);
          if (match) targetAsset = sr.assets.get(match.instanceId);
        }
        if (targetAsset) {
          targetAsset.root.getWorldPosition(_nexoTarget);
          _nexoTarget.y += 0.35;
          sr.nexo.update(dt, elapsed, _nexoTarget, p.nexoMood ?? 'point');
        } else {
          sr.nexo.update(dt, elapsed, null, p.nexoMood ?? 'idle');
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Project 2D DOM pin callout badges directly without triggering React re-renders
      const cw = container.clientWidth || 1;
      const ch = container.clientHeight || 1;
      const targets = p.guidedPinTargets ?? [];
      for (const t of targets) {
        const key = `${t.instanceId}:${t.terminalId}`;
        const el = pinBadgeRefs.current.get(key);
        if (!el) continue;
        const asset = sr.assets.get(t.instanceId);
        const tMesh = asset?.terminalMeshes.get(t.terminalId);
        if (!tMesh) {
          el.style.display = 'none';
          continue;
        }
        tMesh.getWorldPosition(_proj);
        _proj.y += 0.08;
        _proj.project(camera);
        if (_proj.z > 1 || _proj.z < -1) {
          el.style.display = 'none';
          continue;
        }
        const sx = (_proj.x * 0.5 + 0.5) * cw;
        const sy = (-_proj.y * 0.5 + 0.5) * ch;
        el.style.display = 'flex';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    const onPointerLeave = () => {
      hoveredTerm = null;
      hoveredBbPeers.clear();
      hoveredNetPeers.clear();
      hoveredComponentId = null;
      updatePreviewWire(null);
      setHoverTip(null);
    };
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onKeyDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      propsRef.current.onRegisterProjector?.(null);
      propsRef.current.onRegisterScreenshotCapture?.(null);
      updatePreviewWire(null);
      previewWireMat.dispose();
      pulseConeGeo.dispose();
      pulseHaloGeo.dispose();
      pinRingGeo.dispose();
      pinHaloGeo.dispose();
      primaryRingMat.dispose();
      primaryOuterRingMat.dispose();
      primaryHaloMat.dispose();
      peerRingMat.dispose();
      controls.dispose();
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Sync placed components into 3D scene
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr) return;
    const activeIds = new Set(props.components.map((c) => c.instanceId));

    // Remove deleted components
    for (const [id, asset] of sr.assets.entries()) {
      if (!activeIds.has(id)) {
        sr.compGroup.remove(asset.root);
        sr.assets.delete(id);
      }
    }

    // Add or update existing components
    for (const comp of props.components) {
      let asset = sr.assets.get(comp.instanceId);
      if (!asset) {
        asset = buildComponent3D(comp.typeId, comp, sr.maxAniso);
        sr.compGroup.add(asset.root);
        sr.assets.set(comp.instanceId, asset);
      }
      asset.root.position.set(comp.position[0], comp.position[1], comp.position[2]);
      asset.root.rotation.y = comp.rotationY;
    }

    // Dynamically engage sculpted studio lighting & tight 2048×2048 shadows when M13–M18 hardware is placed
    const hasM13to18 = props.components.some((c) => M13_TO_18_COMPONENT_IDS.has(c.typeId));
    const rig = sr.lightingRig;
    if (rig.enhanced !== hasM13to18) {
      rig.enhanced = hasM13to18;
      if (hasM13to18) {
        rig.renderer.toneMappingExposure = 1.04;
        sr.scene.environmentIntensity = 0.78;
        rig.hemi.color.setHex(0xf3f7fc);
        rig.hemi.groundColor.setHex(0x526074);
        rig.hemi.intensity = 0.56;
        rig.keyLight.color.setHex(0xfff4de);
        rig.keyLight.intensity = 2.45;
        rig.keyLight.position.set(6.4, 9.8, 6.2);
        rig.fillLight.intensity = 0.42;
        rig.rimLight.color.setHex(0x93c5fd);
        rig.rimLight.intensity = 1.22;
        rig.kickLight.intensity = 0.38;
        if (!sr.isSoftwareGl) {
          rig.keyLight.shadow.mapSize.set(2048, 2048);
          rig.keyLight.shadow.camera.left = -6.2;
          rig.keyLight.shadow.camera.right = 6.2;
          rig.keyLight.shadow.camera.top = 5.6;
          rig.keyLight.shadow.camera.bottom = -5.6;
          rig.keyLight.shadow.bias = -0.00025;
          rig.keyLight.shadow.normalBias = 0.016;
          rig.keyLight.shadow.radius = 2.6;
          rig.keyLight.shadow.camera.updateProjectionMatrix();
          rig.keyLight.shadow.map?.dispose();
          rig.keyLight.shadow.map = null;
          rig.keyLight.shadow.needsUpdate = true;
        }
      } else {
        rig.renderer.toneMappingExposure = 1.08;
        sr.scene.environmentIntensity = 1.0;
        rig.hemi.color.setHex(0xf6f8fc);
        rig.hemi.groundColor.setHex(0xd8d4ca);
        rig.hemi.intensity = 0.78;
        rig.keyLight.color.setHex(0xfff5e4);
        rig.keyLight.intensity = 1.85;
        rig.keyLight.position.set(6, 11, 7);
        rig.fillLight.intensity = 0;
        rig.rimLight.color.setHex(0xdce8f8);
        rig.rimLight.intensity = 0.68;
        rig.kickLight.intensity = 0;
        if (!sr.isSoftwareGl) {
          rig.keyLight.shadow.mapSize.set(1024, 1024);
          rig.keyLight.shadow.camera.left = -8;
          rig.keyLight.shadow.camera.right = 8;
          rig.keyLight.shadow.camera.top = 7;
          rig.keyLight.shadow.camera.bottom = -7;
          rig.keyLight.shadow.bias = -0.0004;
          rig.keyLight.shadow.normalBias = 0.025;
          rig.keyLight.shadow.radius = 1;
          rig.keyLight.shadow.camera.updateProjectionMatrix();
          rig.keyLight.shadow.map?.dispose();
          rig.keyLight.shadow.map = null;
          rig.keyLight.shadow.needsUpdate = true;
        }
      }
    }
  }, [props.components]);

  // Sync curved 3D jumper wires & probe pins
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr) return;

    while (sr.wireGroup.children.length > 0) {
      const ch = sr.wireGroup.children.pop()!;
      if (ch instanceof THREE.Mesh) {
        ch.geometry.dispose();
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
        else ch.material.dispose();
      }
    }

    // Clear previous pulse entries cleanly
    for (const entry of sr.wirePulses.values()) {
      sr.pulseGroup.remove(entry.group);
      entry.coneMat.dispose();
      entry.haloMat.dispose();
    }
    sr.wirePulses.clear();

    const getTerminalWorldPos = (instId: string, termId: string): THREE.Vector3 | null => {
      const comp = props.components.find((c) => c.instanceId === instId);
      if (!comp) return null;
      const spec = COMPONENT_CATALOG[comp.typeId];
      const term = spec?.terminals.find((t) => t.id === termId);
      if (!term) return null;
      const local = new THREE.Vector3(term.position[0], term.position[1], term.position[2]);
      local.applyAxisAngle(new THREE.Vector3(0, 1, 0), comp.rotationY);
      local.add(new THREE.Vector3(comp.position[0], comp.position[1], comp.position[2]));
      return local;
    };

    for (const w of props.wires) {
      const p1 = getTerminalWorldPos(w.fromInstanceId, w.fromTerminalId);
      const p2 = getTerminalWorldPos(w.toInstanceId, w.toTerminalId);
      if (!p1 || !p2) continue;

      const dist = p1.distanceTo(p2);
      const arch = Math.min(1.5, Math.max(0.42, dist * 0.28));
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mid.y = Math.max(p1.y, p2.y) + arch;

      const isSelected = props.selectedWireId === w.id;
      const mat = new THREE.MeshStandardMaterial({
        color: w.broken ? 0xb42318 : isSelected ? 0xc7a42e : new THREE.Color(w.color),
        roughness: 0.48,
        metalness: 0.08,
        emissive: isSelected ? new THREE.Color(0xc7a42e) : w.broken ? new THREE.Color(0x6b140d) : new THREE.Color(0x000000),
        emissiveIntensity: isSelected ? 0.35 : w.broken ? 0.25 : 0,
      });

      if (w.broken) {
        // Render visibly split halves so engineers spot the physical open break
        const c1 = new THREE.QuadraticBezierCurve3(p1, p1.clone().lerp(mid, 0.72), p1.clone().lerp(mid, 0.92).setY(mid.y - 0.06));
        const c2 = new THREE.QuadraticBezierCurve3(p2.clone().lerp(mid, 0.92).setY(mid.y - 0.06), p2.clone().lerp(mid, 0.72), p2);
        const m1 = new THREE.Mesh(new THREE.TubeGeometry(c1, 14, 0.032, 8, false), mat);
        const m2 = new THREE.Mesh(new THREE.TubeGeometry(c2, 14, 0.032, 8, false), mat.clone());
        m1.castShadow = true;
        m2.castShadow = true;
        m1.userData = { isWire: true, wireId: w.id, broken: true };
        m2.userData = { isWire: true, wireId: w.id, broken: true };
        sr.wireGroup.add(m1, m2);
      } else {
        // Clean cubic Bezier arch rises vertically from Dupont boots to avoid clipping components
        const topY = Math.max(p1.y, p2.y) + arch;
        const cp1 = new THREE.Vector3(p1.x, topY, p1.z);
        const cp2 = new THREE.Vector3(p2.x, topY, p2.z);
        const curve = new THREE.CubicBezierCurve3(p1, cp1, cp2, p2);
        const length = curve.getLength();
        const geo = new THREE.TubeGeometry(curve, 26, isSelected ? 0.042 : 0.032, 10, false);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.userData = { isWire: true, wireId: w.id, broken: false };
        sr.wireGroup.add(mesh);

        // Build pooled directional pulse indicators along this wire curve
        const pulseCount = Math.min(4, Math.max(2, Math.round(length / 1.35)));
        const pGroup = new THREE.Group();
        pGroup.visible = false;
        const coneMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        });
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const pulses: { cone: THREE.Mesh; halo: THREE.Mesh; phase: number }[] = [];
        for (let i = 0; i < pulseCount; i++) {
          const cone = new THREE.Mesh(sr.pulseConeGeo, coneMat);
          const halo = new THREE.Mesh(sr.pulseHaloGeo, haloMat);
          cone.raycast = () => {};
          halo.raycast = () => {};
          pGroup.add(halo, cone);
          pulses.push({ cone, halo, phase: (i + 0.5) / pulseCount });
        }
        sr.pulseGroup.add(pGroup);
        sr.wirePulses.set(w.id, {
          wireId: w.id,
          curve,
          length,
          group: pGroup,
          pulses,
          coneMat,
          haloMat,
          wireMesh: mesh,
        });
      }

      // Molded Dupont terminal boots at each end
      const bootGeo = new THREE.BoxGeometry(0.085, 0.14, 0.085);
      const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.65 });
      const b1 = new THREE.Mesh(bootGeo, bootMat);
      b1.position.copy(p1).add(new THREE.Vector3(0, 0.05, 0));
      const b2 = new THREE.Mesh(bootGeo, bootMat);
      b2.position.copy(p2).add(new THREE.Vector3(0, 0.05, 0));
      sr.wireGroup.add(b1, b2);
    }
  }, [props.wires, props.components, props.selectedWireId]);

  // Trigger camera preset glides smoothly (also re-triggers when cameraPresetTick increments)
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !props.cameraPreset) return;
    const preset = CAMERA_PRESETS[props.cameraPreset];
    if (!preset) return;
    sr.camTargetPos = new THREE.Vector3(...preset.pos);
    sr.camTargetLook = new THREE.Vector3(...preset.target);
  }, [props.cameraPreset, props.cameraPresetTick]);

  // Smoothly focus camera on the currently selected component
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !props.focusComponentTick || !props.selectedComponentId) return;
    const asset = sr.assets.get(props.selectedComponentId);
    if (!asset) return;
    const box = new THREE.Box3().setFromObject(asset.root);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(0.55, Math.hypot(size.x, size.y, size.z) * 0.5);
    const dist = Math.max(2.1, radius * 3.1);
    sr.camTargetLook = center.clone();
    sr.camTargetPos = center.clone().add(new THREE.Vector3(dist * 0.62, dist * 0.62, dist * 0.85));
  }, [props.focusComponentTick, props.selectedComponentId]);

  // Auto-frame the active assembly so models appear large and centered
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !props.fitAssemblyTick) return;
    const box = new THREE.Box3().setFromObject(sr.compGroup);
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 2.2);
    const vFov = THREE.MathUtils.degToRad(sr.camera.fov);
    const fitH = maxDim / (2 * Math.tan(vFov / 2));
    const fitW = fitH / Math.max(0.65, sr.camera.aspect);
    const dist = Math.min(14, Math.max(3.6, Math.max(fitH, fitW) * 1.18));
    sr.camTargetLook = new THREE.Vector3(center.x, Math.max(0.18, center.y), center.z);
    sr.camTargetPos = new THREE.Vector3(center.x + dist * 0.14, center.y + dist * 0.72, center.z + dist * 0.86);
  }, [props.fitAssemblyTick]);

  // Non-destructive vertical exploded view offset for assembly inspection
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr) return;
    props.components.forEach((comp, idx) => {
      const asset = sr.assets.get(comp.instanceId);
      if (!asset) return;
      const basePosY = comp.position[1];
      const layer =
        comp.typeId.includes('breadboard') || comp.typeId.includes('chassis')
          ? 0
          : comp.typeId.includes('arduino') || comp.typeId.includes('esp32') || comp.typeId.includes('battery') || comp.typeId.includes('driver')
            ? 0.35
            : comp.typeId.includes('wheel') || comp.typeId.includes('caster')
              ? 0.65
              : comp.typeId.includes('led') || comp.typeId.includes('resistor') || comp.typeId.includes('sensor') || comp.typeId.includes('hc_sr04')
                ? 0.95
                : 0.45 + (idx % 3) * 0.18;
      asset.root.position.y = props.exploded ? basePosY + layer : basePosY;
    });
  }, [props.exploded, props.components]);

  const selectedComp = props.selectedComponentId
    ? props.components.find((c) => c.instanceId === props.selectedComponentId) ?? null
    : null;
  const selectedWireObj = props.selectedWireId
    ? props.wires.find((w) => w.id === props.selectedWireId) ?? null
    : null;

  const showCompBar = Boolean(selectedComp && (props.onRotateComponent || props.onRemoveComponent));
  const showWireBar = Boolean(selectedWireObj && (props.onChangeWireColor || props.onRemoveWire));
  const tipMaxLeft = Math.max(12, (mountRef.current?.clientWidth ?? 640) - 252);
  const tipMaxTop = Math.max(12, (mountRef.current?.clientHeight ?? 400) - 86);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#F0F0EC]">
      {/* Dedicated non-overlapping contextual selection bar (flex flow — never occludes 3D scene or toolbars) */}
      {(showCompBar || showWireBar) && (
        <div
          ref={showCompBar ? selectionAnchorRef : undefined}
          className="flex shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-[#DCDCD6] bg-[#FAFAF8] px-3 py-1.5"
        >
          {showCompBar && selectedComp && (
            <>
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-[11.5px] font-semibold text-[#141414]">
                  {selectedComp.label}
                </span>
                <span className="hidden sm:inline text-[10.5px] text-[#5C5C58] whitespace-nowrap">
                  Drag to move · R to rotate
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {props.onRotateComponent && (
                  <button
                    type="button"
                    onClick={() => props.onRotateComponent?.(selectedComp.instanceId)}
                    className="border border-[#DCDCD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
                    title="Rotate 90° (R)"
                  >
                    Rotate
                  </button>
                )}
                {props.onInspectType && (
                  <button
                    type="button"
                    onClick={() => props.onInspectType?.(selectedComp.typeId)}
                    className="border border-[#DCDCD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#141414] hover:border-[#141414]"
                  >
                    Inspect
                  </button>
                )}
                {props.onRemoveComponent && (
                  <button
                    type="button"
                    onClick={() => props.onRemoveComponent?.(selectedComp.instanceId)}
                    className="border border-[#DCDCD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#B42318] hover:border-[#F3C6C3] hover:bg-[#FEF3F2]"
                  >
                    Remove
                  </button>
                )}
              </div>
            </>
          )}

          {!showCompBar && showWireBar && selectedWireObj && (
            <>
              <div className="flex items-center gap-2">
                <span className="text-[11.5px] font-semibold text-[#141414]">Selected Wire</span>
                {props.onChangeWireColor && props.wireColorPresets && (
                  <div className="flex items-center gap-1">
                    {props.wireColorPresets.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => props.onChangeWireColor?.(selectedWireObj.id, preset.value)}
                        title={preset.name}
                        className={`h-4 w-4 rounded-full border ${
                          selectedWireObj.color.toLowerCase() === preset.value.toLowerCase()
                            ? 'border-[#141414] ring-1 ring-[#141414] ring-offset-1'
                            : 'border-black/20'
                        }`}
                        style={{ backgroundColor: preset.value }}
                      />
                    ))}
                  </div>
                )}
              </div>
              {props.onRemoveWire && (
                <button
                  type="button"
                  onClick={() => props.onRemoveWire?.(selectedWireObj.id)}
                  className="border border-[#DCDCD6] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#B42318] hover:border-[#F3C6C3] hover:bg-[#FEF3F2]"
                >
                  Remove Wire
                </button>
              )}
            </>
          )}
        </div>
      )}

      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div ref={mountRef} className="h-full w-full" />

        {/* Projected 2D guided pin callout badges */}
        {props.guidedPinTargets && props.guidedPinTargets.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {props.guidedPinTargets.map((t) => {
              const key = `${t.instanceId}:${t.terminalId}`;
              const isCyan = t.tone === 'cyan';
              return (
                <div
                  key={key}
                  ref={(el) => {
                    if (el) pinBadgeRefs.current.set(key, el);
                    else pinBadgeRefs.current.delete(key);
                  }}
                  style={{ display: 'none' }}
                  className="absolute left-0 top-0 flex-col items-center will-change-transform"
                >
                  <div
                    className={`border px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide text-white shadow-sm ${
                      isCyan ? 'border-[#0B74A6] bg-[#0EA5E9]' : 'border-[#9A3C14] bg-[#D95F26]'
                    }`}
                  >
                    {t.label}
                  </div>
                  <div
                    className={`h-0 w-0 border-x-[5px] border-t-[5px] border-x-transparent ${
                      isCyan ? 'border-t-[#0EA5E9]' : 'border-t-[#D95F26]'
                    }`}
                  />
                  <div
                    className={`mt-0.5 h-3.5 w-3.5 rounded-full border-2 ${
                      isCyan ? 'border-[#1EC8FF] bg-[#1EC8FF]/25' : 'border-[#D95F26] bg-[#D95F26]/20'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        )}

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F0F0EC] text-sm text-[#5C5C58]">
            WebGL rendering context paused. Refreshing hardware view...
          </div>
        )}

        {hoverTip && (
          <div
            className="pointer-events-none absolute z-20 max-w-[264px] border border-[#141414]/25 bg-white px-2.5 py-2 shadow-md"
            style={{
              left: Math.min(Math.max(12, hoverTip.x + 14), tipMaxLeft),
              top: Math.min(Math.max(12, hoverTip.y - 12), tipMaxTop),
            }}
          >
            <div className="text-[11px] font-semibold text-[#141414]">{hoverTip.title}</div>
            {hoverTip.meta && (
              <div className="mt-0.5 font-mono text-[9.5px] text-[#5C5C58]">{hoverTip.meta}</div>
            )}
            <div className="mt-1 text-[10px] leading-snug text-[#3F3F3B] line-clamp-2">{hoverTip.subtitle}</div>
            {hoverTip.hint && (
              <div className="mt-1 border-t border-[#EEEEEB] pt-1 text-[9.5px] font-medium text-[#855B14]">
                {hoverTip.hint}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
