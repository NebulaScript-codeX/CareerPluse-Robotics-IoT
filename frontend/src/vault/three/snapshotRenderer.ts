import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildAchievementBadge, buildPodiumTrophy } from './badgeFactory';
import { detectSoftwareGl, type FinishMode } from './materials';

/**
 * Single shared offscreen WebGL PBR studio renderer for baking crisp real Three.js
 * snapshots of all 18 badges + 3 podium trophies without exhausting browser WebGL contexts.
 */
class StudioSnapshotEngine {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envTex: THREE.Texture | null = null;
  private cache = new Map<string, string>();
  private queue: Array<{ key: string; renderFn: () => string; resolve: (url: string) => void }> = [];
  private processing = false;

  private ensureInit() {
    if (this.renderer && this.scene && this.camera) return true;
    try {
      const isSw = detectSoftwareGl();
      const canvas = document.createElement('canvas');
      const size = isSw ? 360 : 420;
      canvas.width = size;
      canvas.height = size;

      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isSw,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.setSize(size, size, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = env;
      pmrem.dispose();

      // Balanced 3-point warm/cool studio lighting
      const hemi = new THREE.HemisphereLight(0xdce8f8, 0xc8c3ba, 1.05);
      scene.add(hemi);

      const key = new THREE.DirectionalLight(0xfff4df, 2.35);
      key.position.set(4.2, 5.2, 5.4);
      scene.add(key);

      const rim = new THREE.DirectionalLight(0xdbeafe, 1.15);
      rim.position.set(-4.5, 2.2, -3.5);
      scene.add(rim);

      const fill = new THREE.DirectionalLight(0xffffff, 0.55);
      fill.position.set(-3, -2, 4);
      scene.add(fill);

      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
      camera.position.set(0.35, 0.28, 4.35);
      camera.lookAt(0, 0, 0);

      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.envTex = env;
      return true;
    } catch {
      return false;
    }
  }

  private pump() {
    if (this.processing || this.queue.length === 0) return;
    this.processing = true;
    const job = this.queue.shift()!;

    window.setTimeout(() => {
      try {
        if (this.cache.has(job.key)) {
          job.resolve(this.cache.get(job.key)!);
        } else {
          const url = job.renderFn();
          if (url) this.cache.set(job.key, url);
          job.resolve(url);
        }
      } catch {
        job.resolve('');
      } finally {
        this.processing = false;
        this.pump();
      }
    }, 10);
  }

  public getBadgeSnapshot(badgeId: string, finish: FinishMode): Promise<string> {
    const key = `badge:${badgeId}:${finish}`;
    if (this.cache.has(key)) {
      return Promise.resolve(this.cache.get(key)!);
    }

    return new Promise((resolve) => {
      this.queue.push({
        key,
        resolve,
        renderFn: () => {
          if (!this.ensureInit() || !this.renderer || !this.scene || !this.camera) return '';
          const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
          const model = buildAchievementBadge(badgeId, finish, maxAniso);
          model.group.rotation.set(-0.06, 0.26, 0);
          this.scene.add(model.group);
          this.camera.position.set(0.25, 0.22, 4.25);
          this.camera.lookAt(0, 0, 0);
          this.renderer.render(this.scene, this.camera);
          const dataUrl = this.renderer.domElement.toDataURL('image/png');
          this.scene.remove(model.group);
          model.dispose();
          return dataUrl;
        },
      });
      this.pump();
    });
  }

  public getTrophySnapshot(rank: 1 | 2 | 3): Promise<string> {
    const key = `trophy:${rank}`;
    if (this.cache.has(key)) {
      return Promise.resolve(this.cache.get(key)!);
    }

    return new Promise((resolve) => {
      this.queue.push({
        key,
        resolve,
        renderFn: () => {
          if (!this.ensureInit() || !this.renderer || !this.scene || !this.camera) return '';
          const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
          const model = buildPodiumTrophy(rank, maxAniso);
          model.group.rotation.set(0.08, -0.35, 0);
          this.scene.add(model.group);
          this.camera.position.set(0, 0.35, 4.35);
          this.camera.lookAt(0, -0.05, 0);
          this.renderer.render(this.scene, this.camera);
          const dataUrl = this.renderer.domElement.toDataURL('image/png');
          this.scene.remove(model.group);
          model.dispose();
          return dataUrl;
        },
      });
      this.pump();
    });
  }

  public getCached(key: string): string | null {
    return this.cache.get(key) ?? null;
  }

  public disposeAll() {
    this.envTex?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
  }
}

export const snapshotEngine = new StudioSnapshotEngine();
