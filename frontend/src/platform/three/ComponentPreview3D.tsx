import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { ComponentTypeId } from '../types/platform';
import { buildComponent3D, type ExplodedPart } from './models';
import { M13_TO_18_COMPONENT_IDS, setupStudioLightingM13to18 } from './realismM13to18';

function isSoftGl(): boolean {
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

export interface PreviewHoverInfo {
  kind: 'pin' | 'part' | 'component';
  label: string;
  desc: string;
  x?: number;
  y?: number;
}

interface ComponentPreview3DProps {
  typeId: ComponentTypeId;
  className?: string;
  explodeFactor?: number;
  animate?: boolean;
  resetViewTick?: number;
  onPinClick?: (pinLabel: string, pinDesc: string) => void;
  onHoverPart?: (info: PreviewHoverInfo | null) => void;
}

function disposeObjectTree(root: THREE.Object3D) {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  const disposedTex = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      const geo = obj.geometry;
      if (geo && !disposedGeos.has(geo)) {
        disposedGeos.add(geo);
        geo.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || disposedMats.has(m)) continue;
        disposedMats.add(m);
        for (const val of Object.values(m)) {
          if (val && typeof val === 'object' && 'isTexture' in val && (val as THREE.Texture).isTexture) {
            const tex = val as THREE.Texture;
            if (!disposedTex.has(tex)) {
              disposedTex.add(tex);
              tex.dispose();
            }
          }
        }
        m.dispose();
      }
    }
  });
}

export function ComponentPreview3D({
  typeId,
  className = 'h-56 w-full',
  explodeFactor = 0,
  animate = true,
  resetViewTick = 0,
  onPinClick,
  onHoverPart,
}: ComponentPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onPinRef = useRef(onPinClick);
  const onHoverRef = useRef(onHoverPart);
  const explodeRef = useRef(explodeFactor);
  const animateRef = useRef(animate);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const resetCameraRef = useRef<(() => void) | null>(null);
  const explodedPartsRef = useRef<ExplodedPart[]>([]);

  onPinRef.current = onPinClick;
  onHoverRef.current = onHoverPart;
  explodeRef.current = Math.max(0, Math.min(1, explodeFactor));
  animateRef.current = animate;

  // Instant update for software GL when explode slider moves
  useEffect(() => {
    const parts = explodedPartsRef.current;
    if (parts.length > 0 && renderOnceRef.current) {
      for (const p of parts) {
        p.obj.position.copy(p.rest).addScaledVector(p.offset, explodeRef.current);
      }
      renderOnceRef.current();
    }
  }, [explodeFactor]);

  // Reset camera cleanly when user presses Reset View
  useEffect(() => {
    if (resetViewTick > 0) {
      resetCameraRef.current?.();
    }
  }, [resetViewTick]);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const soft = isSoftGl();
    const renderer = new THREE.WebGLRenderer({ antialias: !soft, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(soft ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth || 320, el.clientHeight || 224);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const isM13to18 = M13_TO_18_COMPONENT_IDS.has(typeId);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isM13to18 ? 0xe1e6ee : 0xf6f6f3);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const asset = buildComponent3D(typeId, null, renderer.capabilities.getMaxAnisotropy());
    scene.add(asset.root);
    explodedPartsRef.current = asset.explodedParts ?? [];

    // Apply initial explode factor immediately
    for (const p of explodedPartsRef.current) {
      p.obj.position.copy(p.rest).addScaledVector(p.offset, explodeRef.current);
    }

    // Frame camera automatically from unexploded bounding box
    const box = new THREE.Box3().setFromObject(asset.root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.8);

    let m1318LightDispose: (() => void) | null = null;
    if (isM13to18) {
      const rig = setupStudioLightingM13to18(scene, renderer, soft, box, {
        addShadowCatcher: false, // turntable disc directly receives crisp directional shadows
        floorY: -0.002,
        addContactDecal: true,
        environmentIntensity: 0.82,
        exposure: 1.04,
      });
      m1318LightDispose = rig.dispose;
    } else {
      const hemi = new THREE.HemisphereLight(0xf8fafc, 0xd8d5cc, 0.85);
      const key = new THREE.DirectionalLight(0xfff5e4, 1.85);
      key.position.set(4, 6, 5);
      const rim = new THREE.DirectionalLight(0xdce8f8, 0.72);
      rim.position.set(-4, 3, -4);
      const fill = new THREE.DirectionalLight(0xeef6ff, 0.45);
      fill.position.set(-3, 2, 5);
      scene.add(hemi, key, rim, fill);
    }

    const defaultCamPos = new THREE.Vector3(
      center.x + maxDim * 1.18,
      center.y + maxDim * 0.96,
      center.z + maxDim * 1.38
    );

    const camera = new THREE.PerspectiveCamera(36, (el.clientWidth || 320) / (el.clientHeight || 224), 0.05, 50);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(center);
    controls.enableDamping = !soft;
    controls.enablePan = false;
    controls.autoRotate = !soft;
    controls.autoRotateSpeed = 1.0;
    controls.minDistance = maxDim * 0.65;
    controls.maxDistance = maxDim * 4.5;
    controls.update();

    // Pause auto-rotate once the user interacts so inspection stays precise
    const onControlStart = () => {
      controls.autoRotate = false;
    };
    controls.addEventListener('start', onControlStart);

    // Subtle matte inspection turntable disc (receives real shadows on M13–M18)
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(maxDim * 0.72, maxDim * 0.74, 0.03, 40),
      new THREE.MeshStandardMaterial({
        color: isM13to18 ? 0xd8dfe8 : 0xe8e7e1,
        roughness: isM13to18 ? 0.84 : 0.78,
        metalness: isM13to18 ? 0.04 : 0.0,
      })
    );
    disc.position.set(center.x, -0.02, center.z);
    disc.receiveShadow = isM13to18 && !soft;
    scene.add(disc);

    // Reusable pulsating 3D pin indicator (billboarded ring + expanding ripple + halo)
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const indScale = Math.max(0.035, maxDim * 0.032);
    const pinRingGeo = new THREE.RingGeometry(indScale * 0.9, indScale * 1.28, 28);
    const pinHaloGeo = new THREE.SphereGeometry(indScale * 0.95, 12, 12);
    const pinRingMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const pinOuterRingMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const pinHaloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthTest: false,
      depthWrite: false,
    });
    const pinRing = new THREE.Mesh(pinRingGeo, pinRingMat);
    const pinOuterRing = new THREE.Mesh(pinRingGeo, pinOuterRingMat);
    const pinHalo = new THREE.Mesh(pinHaloGeo, pinHaloMat);
    pinRing.renderOrder = 30;
    pinOuterRing.renderOrder = 29;
    pinHalo.renderOrder = 28;
    pinRing.visible = false;
    pinOuterRing.visible = false;
    pinHalo.visible = false;
    scene.add(pinRing, pinOuterRing, pinHalo);
    const _pinWorldPos = new THREE.Vector3();

    // Smooth non-destructive emissive hover highlighting
    const spec = COMPONENT_CATALOG[typeId];
    let hoveredMesh: THREE.Mesh | null = null;
    let savedEmissive: { color: number; intensity: number } | null = null;
    const savedScale = new THREE.Vector3(1, 1, 1);
    let hoveredWasTerminal = false;

    const clearHoverHighlight = () => {
      if (hoveredMesh) {
        const mat = hoveredMesh.material;
        if (mat instanceof THREE.MeshStandardMaterial && savedEmissive) {
          mat.emissive.setHex(savedEmissive.color);
          mat.emissiveIntensity = savedEmissive.intensity;
        }
        if (hoveredWasTerminal) {
          hoveredMesh.scale.copy(savedScale);
        }
        hoveredMesh = null;
        savedEmissive = null;
        hoveredWasTerminal = false;
      }
      pinRing.visible = false;
      pinOuterRing.visible = false;
      pinHalo.visible = false;
    };

    const applyHoverHighlight = (mesh: THREE.Mesh, isPin: boolean) => {
      if (hoveredMesh === mesh) return;
      clearHoverHighlight();
      hoveredMesh = mesh;
      hoveredWasTerminal = isPin;
      if (isPin) savedScale.copy(mesh.scale);
      const mat = mesh.material;
      if (mat instanceof THREE.MeshStandardMaterial) {
        savedEmissive = { color: mat.emissive.getHex(), intensity: mat.emissiveIntensity };
        mat.emissive.setHex(isPin ? 0x0ea5e9 : 0xc7a42e);
        mat.emissiveIntensity = isPin ? 1.15 : 0.3;
      }
      if (isPin) {
        mesh.scale.setScalar(1.42);
        mesh.getWorldPosition(_pinWorldPos);
        pinRing.visible = true;
        pinRing.position.copy(_pinWorldPos);
        pinRing.quaternion.copy(camera.quaternion);
        pinOuterRing.visible = !reducedMotion;
        pinOuterRing.position.copy(_pinWorldPos);
        pinOuterRing.quaternion.copy(camera.quaternion);
        pinHalo.visible = true;
        pinHalo.position.copy(_pinWorldPos);
      }
    };

    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    const _targetVec = new THREE.Vector3();
    let lastHoverKey = '';
    let lastMoveMs = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const pick = (ev: MouseEvent | PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      return {
        hits: raycaster.intersectObjects([asset.root], true),
        localX: ev.clientX - rect.left,
        localY: ev.clientY - rect.top,
      };
    };

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const handlePointerUp = (ev: PointerEvent) => {
      // Ignore orbit drags so clicking pins works cleanly on both mouse and touch
      if (Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y) > 6) return;
      const { hits, localX, localY } = pick(ev);
      const term = hits.find((h) => h.object.userData?.isTerminal);
      if (term) {
        if (term.object instanceof THREE.Mesh) applyHoverHighlight(term.object, true);
        onPinRef.current?.(term.object.userData.terminalLabel, term.object.userData.terminalDesc);
        onHoverRef.current?.({
          kind: 'pin',
          label: term.object.userData.terminalLabel,
          desc: term.object.userData.terminalDesc,
          x: localX,
          y: localY,
        });
        renderOnceRef.current?.();
        return;
      }
      const part = hits.find((h) => h.object.userData?.isSubPart);
      if (part) {
        if (part.object instanceof THREE.Mesh) applyHoverHighlight(part.object, false);
        onHoverRef.current?.({
          kind: 'part',
          label: part.object.userData.partLabel,
          desc: part.object.userData.partDesc,
          x: localX,
          y: localY,
        });
        renderOnceRef.current?.();
      }
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveMs < 30) return;
      lastMoveMs = now;

      const { hits, localX, localY } = pick(ev);
      const term = hits.find((h) => h.object.userData?.isTerminal);
      if (term) {
        if (term.object instanceof THREE.Mesh) applyHoverHighlight(term.object, true);
        const key = `pin:${term.object.userData.terminalLabel}`;
        if (key !== lastHoverKey || onHoverRef.current) {
          lastHoverKey = key;
          onHoverRef.current?.({
            kind: 'pin',
            label: term.object.userData.terminalLabel,
            desc: term.object.userData.terminalDesc,
            x: localX,
            y: localY,
          });
        }
        renderer.domElement.style.cursor = 'pointer';
        if (soft) renderOnceRef.current?.();
        return;
      }
      const part = hits.find((h) => h.object.userData?.isSubPart);
      if (part) {
        if (part.object instanceof THREE.Mesh) applyHoverHighlight(part.object, false);
        const key = `part:${part.object.userData.partLabel}`;
        if (key !== lastHoverKey || onHoverRef.current) {
          lastHoverKey = key;
          onHoverRef.current?.({
            kind: 'part',
            label: part.object.userData.partLabel,
            desc: part.object.userData.partDesc,
            x: localX,
            y: localY,
          });
        }
        renderer.domElement.style.cursor = 'help';
        if (soft) renderOnceRef.current?.();
        return;
      }
      // Fallback identification for meshes without explicit sub-part metadata
      const meshHit = hits.find((h) => h.object instanceof THREE.Mesh);
      if (meshHit && spec) {
        if (meshHit.object instanceof THREE.Mesh) applyHoverHighlight(meshHit.object, false);
        const key = `comp:${spec.id}`;
        if (key !== lastHoverKey || onHoverRef.current) {
          lastHoverKey = key;
          onHoverRef.current?.({
            kind: 'component',
            label: spec.shortName,
            desc: spec.summary,
            x: localX,
            y: localY,
          });
        }
        renderer.domElement.style.cursor = 'grab';
        if (soft) renderOnceRef.current?.();
        return;
      }
      if (lastHoverKey !== '' || hoveredMesh) {
        lastHoverKey = '';
        clearHoverHighlight();
        onHoverRef.current?.(null);
        if (soft) renderOnceRef.current?.();
      }
      renderer.domElement.style.cursor = 'grab';
    };

    const handlePointerLeave = () => {
      lastHoverKey = '';
      clearHoverHighlight();
      onHoverRef.current?.(null);
      if (soft) renderOnceRef.current?.();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    const isServo = typeId === 'servo_sg90' || typeId === 'servo_mg996r';
    const isStepper = typeId === 'stepper_28byj' || typeId === 'stepper_nema17';
    const isWheelOrDc =
      typeId === 'dc_motor' || typeId === 'tt_gear_motor' || typeId === 'robot_wheel' || typeId === 'rotary_encoder';

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
    };
    renderOnceRef.current = render;
    resetCameraRef.current = () => {
      camera.position.copy(defaultCamPos);
      controls.target.copy(center);
      controls.autoRotate = false;
      controls.update();
      render();
    };
    render();

    if (!soft) {
      const loop = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        elapsed += dt;

        // Smoothly interpolate exploded view sub-assemblies
        const ef = explodeRef.current;
        const parts = explodedPartsRef.current;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          _targetVec.copy(p.rest).addScaledVector(p.offset, ef);
          p.obj.position.lerp(_targetVec, Math.min(1, dt * 8));
        }

        // Subtle live mechanical preview animation (axis-matched to each CAD model)
        if (animateRef.current && asset.motorRotor) {
          if (isServo) {
            asset.motorRotor.rotation.y = Math.sin(elapsed * 1.4) * 0.95;
          } else if (isStepper) {
            const step = Math.floor(elapsed * 3.5) * ((Math.PI * 2) / 16);
            asset.motorRotor.rotation.y = THREE.MathUtils.lerp(
              asset.motorRotor.rotation.y,
              step,
              Math.min(1, dt * 12)
            );
          } else if (typeId === 'dc_motor' || typeId === 'dt_turbine_asset') {
            asset.motorRotor.rotation.x += dt * (typeId === 'dt_turbine_asset' ? 3.2 : 2.4);
          } else if (typeId === 'tt_gear_motor' || typeId === 'robot_wheel') {
            asset.motorRotor.rotation.z += dt * 1.8;
          } else if (typeId === 'quadcopter_uav') {
            asset.motorRotor.children.forEach((hub, i) => {
              hub.rotation.y += dt * (i % 2 === 0 ? 12 : -12);
            });
          } else if (typeId === 'industrial_arm_6axis' || typeId === 'ros2_urdf_arm') {
            asset.motorRotor.rotation.y = Math.sin(elapsed * 0.85) * 0.35;
          } else if (
            isWheelOrDc ||
            typeId === 'lidar_scanner_2d' ||
            typeId === 'differential_robot_bot' ||
            typeId === 'ros2_lidar_3d' ||
            typeId === 'ros2_mobile_base' ||
            typeId === 'edge_ai_jetson' ||
            typeId === 'dt_cnc_spindle' ||
            typeId === 'solar_weather_mast'
          ) {
            const rate = typeId === 'edge_ai_jetson' || typeId === 'dt_cnc_spindle' ? 6.5 : 2.2;
            asset.motorRotor.rotation.y += dt * rate;
          }
        }

        // Subtle status LED breathing on driver modules
        if (animateRef.current && asset.statusLeds && asset.statusLeds.length > 0) {
          const pulse = 0.8 + 0.35 * Math.sin(elapsed * 3.2);
          for (const mat of asset.statusLeds) {
            mat.emissiveIntensity = pulse;
          }
        }

        // Pulsating 3D indicator ring + halo on hovered/selected pin or sub-part
        if (hoveredMesh) {
          const breathe = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 6.4);
          const ripple = reducedMotion ? 0.45 : (elapsed * 1.4) % 1;
          const mat = hoveredMesh.material;
          if (hoveredWasTerminal) {
            hoveredMesh.getWorldPosition(_pinWorldPos);
            hoveredMesh.scale.setScalar(1.38 + breathe * 0.24);
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.emissiveIntensity = 1.05 + breathe * 0.75;
            }
            pinRing.visible = true;
            pinRing.position.copy(_pinWorldPos);
            pinRing.quaternion.copy(camera.quaternion);
            pinRing.scale.setScalar(1.0 + breathe * 0.48);
            pinRingMat.opacity = 0.62 + breathe * 0.34;

            pinOuterRing.visible = !reducedMotion;
            pinOuterRing.position.copy(_pinWorldPos);
            pinOuterRing.quaternion.copy(camera.quaternion);
            pinOuterRing.scale.setScalar(1.0 + ripple * 1.75);
            pinOuterRingMat.opacity = (1.0 - ripple) * 0.6;

            pinHalo.visible = true;
            pinHalo.position.copy(_pinWorldPos);
            pinHalo.scale.setScalar(1.05 + breathe * 0.6);
            pinHaloMat.opacity = 0.16 + breathe * 0.2;
          } else if (mat instanceof THREE.MeshStandardMaterial) {
            mat.emissiveIntensity = 0.2 + breathe * 0.18;
          }
        }

        render();
        frameId = requestAnimationFrame(loop);
      };
      frameId = requestAnimationFrame(loop);
    } else {
      controls.addEventListener('change', () => {
        cancelAnimationFrame(frameId);
        frameId = requestAnimationFrame(render);
      });
    }

    return () => {
      disposed = true;
      clearHoverHighlight();
      renderOnceRef.current = null;
      resetCameraRef.current = null;
      explodedPartsRef.current = [];
      cancelAnimationFrame(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      controls.dispose();
      pinRingGeo.dispose();
      pinHaloGeo.dispose();
      pinRingMat.dispose();
      pinOuterRingMat.dispose();
      pinHaloMat.dispose();
      disposeObjectTree(asset.root);
      disposeObjectTree(disc);
      m1318LightDispose?.();
      scene.environment?.dispose();
      renderer.dispose();
    };
  }, [typeId]);

  return <div ref={mountRef} className={`${className} overflow-hidden border border-[#DCDCD6] bg-[#F6F6F3]`} />;
}

