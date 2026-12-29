import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createStudioRenderer,
  disposeObjectTree,
  isSoftwareGl,
  setupStudioEnvironment,
  setupStudioLighting,
} from './threeUtils';

export interface SceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  requestRender: () => void;
  setCameraGoal: (pos: [number, number, number], target: [number, number, number]) => void;
}

export interface SceneController {
  update?: (dt: number, elapsed: number) => void;
  onPointerDown?: (event: PointerEvent, raycaster: THREE.Raycaster, pointer: THREE.Vector2) => void;
  onPointerDragStart?: (event: PointerEvent, raycaster: THREE.Raycaster, pointer: THREE.Vector2) => boolean | void;
  onPointerMove?: (event: PointerEvent, raycaster: THREE.Raycaster, pointer: THREE.Vector2) => void;
  onPointerUp?: (event: PointerEvent, raycaster: THREE.Raycaster, pointer: THREE.Vector2) => void;
  dispose?: () => void;
}

interface SharedViewportProps {
  cameraPos: [number, number, number];
  cameraTarget?: [number, number, number];
  fov?: number;
  bgColor?: number;
  shadowBounds?: number;
  continuous?: boolean;
  onBuildScene: (ctx: SceneContext) => SceneController;
  onReady?: (ctx: SceneContext) => void;
  className?: string;
  children?: React.ReactNode;
}

const _goalPos = new THREE.Vector3();
const _goalTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export function SharedViewport({
  cameraPos,
  cameraTarget = [0, 0.5, 0],
  fov = 40,
  bgColor = 0xf0f2f6,
  shadowBounds = 10,
  continuous = true,
  onBuildScene,
  onReady,
  className = '',
  children,
}: SharedViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onBuildRef = useRef(onBuildScene);
  const onReadyRef = useRef(onReady);
  onBuildRef.current = onBuildScene;
  onReadyRef.current = onReady;
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    const renderer = createStudioRenderer(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTex = setupStudioEnvironment(renderer, scene);
    setupStudioLighting(scene, { bgColor, shadowBounds });

    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 120);
    camera.position.set(...cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 2.2;
    controls.maxDistance = 36;
    controls.target.set(...cameraTarget);
    controls.update();

    let camAnimating = false;
    const targetGoalPos = _goalPos.clone();
    const targetGoalLook = _goalTarget.clone();

    const setCameraGoal = (pos: [number, number, number], target: [number, number, number]) => {
      targetGoalPos.set(...pos);
      targetGoalLook.set(...target);
      camAnimating = true;
      if (!continuous) requestRender();
    };

    const onControlStart = () => {
      camAnimating = false;
    };
    controls.addEventListener('start', onControlStart);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stepCamera = (dt: number) => {
      if (!camAnimating) return;
      const alpha = 1 - Math.exp(-7 * dt);
      camera.position.lerp(targetGoalPos, alpha);
      controls.target.lerp(targetGoalLook, alpha);
      if (camera.position.distanceTo(targetGoalPos) < 0.02 && controls.target.distanceTo(targetGoalLook) < 0.02) {
        camera.position.copy(targetGoalPos);
        controls.target.copy(targetGoalLook);
        camAnimating = false;
      }
    };

    let controller: SceneController = {};

    const requestRender = () => {
      if (disposed || continuous) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;
        stepCamera(dt);
        controls.update();
        controller.update?.(dt, elapsed);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty || camAnimating) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const ctx: SceneContext = {
      scene,
      camera,
      renderer,
      controls,
      requestRender,
      setCameraGoal,
    };

    controller = onBuildRef.current(ctx) || {};
    onReadyRef.current?.(ctx);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onControlChange = () => {
      if (!continuous) requestRender();
    };
    controls.addEventListener('change', onControlChange);

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
    };

    let downInCanvas = false;
    let downPos = { x: 0, y: 0 };
    let dragging3D = false;
    const handlePointerDown = (ev: PointerEvent) => {
      downInCanvas = true;
      downPos = { x: ev.clientX, y: ev.clientY };
      if (controller.onPointerDragStart) {
        updatePointer(ev);
        const grabbed = controller.onPointerDragStart(ev, _raycaster, _pointer);
        if (grabbed) {
          dragging3D = true;
          controls.enabled = false;
        }
      }
    };
    const handlePointerUp = (ev: PointerEvent) => {
      if (!downInCanvas && !dragging3D) return;
      const wasDownInCanvas = downInCanvas;
      downInCanvas = false;
      updatePointer(ev);
      if (dragging3D) {
        dragging3D = false;
        controls.enabled = true;
        controller.onPointerUp?.(ev, _raycaster, _pointer);
        return;
      }
      controller.onPointerUp?.(ev, _raycaster, _pointer);
      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      if (wasDownInCanvas && dist < 6 && controller.onPointerDown) {
        controller.onPointerDown(ev, _raycaster, _pointer);
      }
    };
    const handleWindowPointerUp = (ev: PointerEvent) => {
      if (ev.target === renderer.domElement) return;
      if (!dragging3D) {
        downInCanvas = false;
        return;
      }
      dragging3D = false;
      downInCanvas = false;
      controls.enabled = true;
      updatePointer(ev);
      controller.onPointerUp?.(ev, _raycaster, _pointer);
    };
    let lastMove = 0;
    const handlePointerMove = (ev: PointerEvent) => {
      if (!controller.onPointerMove) return;
      const now = performance.now();
      if (!dragging3D && now - lastMove < 32) return;
      lastMove = now;
      updatePointer(ev);
      controller.onPointerMove(ev, _raycaster, _pointer);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointerup', handleWindowPointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      stepCamera(dt);
      controls.update();
      controller.update?.(dt, elapsed);
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (continuous) {
      tick();
    } else {
      requestRender();
    }

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 1);
        const h = Math.max(entry.contentRect.height, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (!continuous) requestRender();
      }
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controller.dispose?.();
      disposeObjectTree(scene);
      envTex.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`relative w-full h-full overflow-hidden studio-canvas-bg ${className}`}>
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#f4f6f9]/95 text-[#111216] z-20">
          <div className="text-center max-w-xs p-6 bg-white border border-[#dcdfe6] rounded-xl shadow-sm">
            <p className="font-display text-sm mb-2">Graphics Context Interrupted</p>
            <p className="text-xs text-[#5d626d]">
              Restoring the 3D simulation viewport automatically.
            </p>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}
