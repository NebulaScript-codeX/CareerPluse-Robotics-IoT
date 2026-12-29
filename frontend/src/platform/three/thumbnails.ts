import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ComponentTypeId } from '../types/platform';
import { buildComponent3D } from './models';

/**
 * Single-context cached offscreen 3D thumbnail renderer.
 * Renders product-style isometric PNG thumbnails on a clean off-white studio surface
 * without opening multiple WebGL contexts (avoids browser 8-16 context limit).
 */

const cache = new Map<ComponentTypeId, string>();
const listeners = new Map<ComponentTypeId, Set<(url: string) => void>>();
const queue: ComponentTypeId[] = [];
let processing = false;

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;

function ensureRenderer() {
  if (sharedRenderer && sharedScene && sharedCamera) return;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(1);
  renderer.setSize(192, 136);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6f6f4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd8d6ce, 1.05);
  const key = new THREE.DirectionalLight(0xfff8eb, 1.9);
  key.position.set(5, 8, 6);
  const rim = new THREE.DirectionalLight(0xd9e8ff, 0.7);
  rim.position.set(-5, 4, -5);
  scene.add(hemi, key, rim);

  const camera = new THREE.PerspectiveCamera(34, 192 / 136, 0.05, 40);

  sharedRenderer = renderer;
  sharedScene = scene;
  sharedCamera = camera;
}

function renderOne(typeId: ComponentTypeId): string {
  ensureRenderer();
  const renderer = sharedRenderer!;
  const scene = sharedScene!;
  const camera = sharedCamera!;

  const asset = buildComponent3D(typeId, null, 2);
  // Hide terminal anchor spheres for clean product thumbnail photography
  asset.terminalMeshes.forEach((m) => {
    m.visible = false;
  });
  if (asset.highlightRing) asset.highlightRing.visible = false;

  scene.add(asset.root);
  asset.root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(asset.root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.5);
  const dist = (maxDim / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)))) * 1.48;
  camera.position.set(center.x + dist * 0.72, center.y + dist * 0.68, center.z + dist * 0.85);
  camera.lookAt(center);

  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL('image/png');

  scene.remove(asset.root);
  asset.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      // Avoid disposing shared module geometries/materials — only plane textures/box created per build
      if (obj.userData?.isTerminal) return;
    }
  });

  return url;
}

function pumpQueue() {
  if (processing) return;
  if (queue.length === 0) return;
  processing = true;
  const runNext = () => {
    const id = queue.shift();
    if (!id) {
      processing = false;
      return;
    }
    if (!cache.has(id)) {
      try {
        const url = renderOne(id);
        cache.set(id, url);
        listeners.get(id)?.forEach((cb) => cb(url));
        listeners.delete(id);
      } catch {
        // Silently degrade if WebGL context unavailable
      }
    }
    window.setTimeout(runNext, 12);
  };
  window.setTimeout(runNext, 10);
}

export function getCachedThumbnail(typeId: ComponentTypeId): string | null {
  return cache.get(typeId) ?? null;
}

export function subscribeThumbnail(typeId: ComponentTypeId, cb: (url: string) => void): () => void {
  const existing = cache.get(typeId);
  if (existing) {
    cb(existing);
    return () => {};
  }
  if (!listeners.has(typeId)) listeners.set(typeId, new Set());
  listeners.get(typeId)!.add(cb);
  if (!queue.includes(typeId)) {
    queue.push(typeId);
    pumpQueue();
  }
  return () => {
    listeners.get(typeId)?.delete(cb);
  };
}
