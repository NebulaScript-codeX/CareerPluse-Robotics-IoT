import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function detectSoftwareWebGL(): boolean {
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

export interface LabStageHandles {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  maxAniso: number;
  soft: boolean;
}

interface LabStage3DProps {
  cameraPos?: [number, number, number];
  cameraTarget?: [number, number, number];
  className?: string;
  onBuild: (handles: LabStageHandles) => {
    update?: (elapsedSec: number, dtSec: number) => void;
    dispose?: () => void;
  };
  onPinClick?: (label: string, desc: string) => void;
  onInteract?: () => void;
}

/**
 * Reusable CareerPluse PBR 3D stage for interactive Module 03 & 04 lesson labs.
 * Uses RoomEnvironment studio reflections, warm/cool 3-point lighting, subtle grid bench,
 * software-WebGL pacing via afterDraw, isolated canvas mount, and clean disposal.
 */
export function LabStage3D({
  cameraPos = [3.6, 2.8, 4.4],
  cameraTarget = [0, 0.35, 0],
  className = 'h-[320px] w-full',
  onBuild,
  onPinClick,
  onInteract,
}: LabStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const buildRef = useRef(onBuild);
  buildRef.current = onBuild;
  const pinRef = useRef(onPinClick);
  pinRef.current = onPinClick;
  const interactRef = useRef(onInteract);
  interactRef.current = onInteract;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const soft = detectSoftwareWebGL();
    const width = Math.max(1, el.clientWidth || 640);
    const height = Math.max(1, el.clientHeight || 320);

    const renderer = new THREE.WebGLRenderer({ antialias: !soft, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(soft ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !soft;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf6f6f3);
    scene.fog = new THREE.Fog(0xf6f6f3, 14, 28);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0xd8d5cc, 0.85);
    const key = new THREE.DirectionalLight(0xfff5e4, 1.85);
    key.position.set(5, 8, 6);
    key.castShadow = !soft;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;

    const rim = new THREE.DirectionalLight(0xdce8f8, 0.72);
    rim.position.set(-5, 4, -5);
    scene.add(hemi, key, rim);

    // Subtle engineering bench floor + fine reference grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0xefefe9, roughness: 0.88, metalness: 0.02 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(12, 24, 0xd4d4cc, 0xe4e4dd);
    grid.position.y = 0.002;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.65;
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 50);
    camera.position.set(cameraPos[0], cameraPos[1], cameraPos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(cameraTarget[0], cameraTarget[1], cameraTarget[2]);
    controls.enableDamping = !soft;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.2;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const hooks = buildRef.current({ scene, camera, renderer, controls, maxAniso, soft });

    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    const onPointerDown = () => {
      interactRef.current?.();
    };
    const onClick = (ev: MouseEvent) => {
      if (!pinRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      const term = hits.find((h) => h.object.userData?.isTerminal);
      if (term) {
        pinRef.current(term.object.userData.terminalLabel, term.object.userData.terminalDesc);
        interactRef.current?.();
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('click', onClick);

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, el.clientWidth || 1);
      const h = Math.max(1, el.clientHeight || 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    const startTime = lastTime;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      controls.update();
      hooks.update?.(elapsed, dt);
      renderer.render(scene, camera);
      if (soft) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      hooks.dispose?.();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose?.();
          const m = mesh.material;
          if (Array.isArray(m)) m.forEach((mm) => mm.dispose?.());
          else m?.dispose?.();
        }
      });
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={mountRef} className={`${className} border border-[#DCDCD6] bg-[#F6F6F3]`} />;
}
