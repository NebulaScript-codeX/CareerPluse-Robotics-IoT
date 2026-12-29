import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applyBadgeAnimation,
  buildAchievementBadge,
  type BuiltBadgeModel,
} from '../three/badgeFactory';
import {
  createContactShadowTexture,
  detectSoftwareGl,
  type FinishMode,
} from '../three/materials';

interface LiveBadgeViewportProps {
  badgeId: string;
  finish: FinishMode;
  explode?: number;
  autoRotate?: boolean;
  lightingPreset?: 'studio' | 'dramatic' | 'warm';
  burstTrigger?: number;
  reducedMotion?: boolean;
  className?: string;
}

const SPARK_COUNT = 136;

export function LiveBadgeViewport({
  badgeId,
  finish,
  explode = 0,
  autoRotate = true,
  lightingPreset = 'studio',
  burstTrigger = 0,
  reducedMotion = false,
  className = '',
}: LiveBadgeViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const explodeTargetRef = useRef(explode);
  const autoRotateRef = useRef(autoRotate);
  const lightingPresetRef = useRef(lightingPreset);
  const reducedMotionRef = useRef(reducedMotion);
  const burstTriggerRef = useRef(burstTrigger);
  const badgeSpecRef = useRef({ badgeId, finish });

  useEffect(() => {
    explodeTargetRef.current = explode;
  }, [explode]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    lightingPresetRef.current = lightingPreset;
  }, [lightingPreset]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  const triggerBurstFnRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (burstTrigger > burstTriggerRef.current) {
      burstTriggerRef.current = burstTrigger;
      triggerBurstFnRef.current?.();
    }
  }, [burstTrigger]);

  const swapModelFnRef = useRef<((id: string, fin: FinishMode) => void) | null>(null);
  useEffect(() => {
    if (
      badgeSpecRef.current.badgeId !== badgeId ||
      badgeSpecRef.current.finish !== finish
    ) {
      badgeSpecRef.current = { badgeId, finish };
      swapModelFnRef.current?.(badgeId, finish);
    }
  }, [badgeId, finish]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 240);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !isSw;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0.3, 0.25, 4.75);

    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 7.4;
    controls.autoRotate = !isSw && autoRotateRef.current && !reducedMotionRef.current;
    controls.autoRotateSpeed = 1.25;

    // 3-point warm/cool studio rig
    const hemi = new THREE.HemisphereLight(0xdce8f8, 0xc7c2b9, 1.0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4df, 2.3);
    keyLight.position.set(4.5, 5.5, 5.5);
    keyLight.castShadow = !isSw;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    const d = 3;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 1.15);
    rimLight.position.set(-4.5, 2.5, -4);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0xf2b705, 0, 14, 2);
    accentPoint.position.set(0, 0.25, 2.2);
    scene.add(accentPoint);

    const rimFlash = new THREE.PointLight(0xffe79a, 0, 14, 2);
    rimFlash.position.set(0, 2.2, -1.5);
    scene.add(rimFlash);

    // Subtle soft contact shadow plane beneath floating badge
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.32;
    scene.add(shadowPlane);

    // Twin expanding 3D shockwave rings (gold & titanium)
    const waveGeo1 = new THREE.TorusGeometry(1.0, 0.036, 16, 64);
    const waveMat1 = new THREE.MeshBasicMaterial({
      color: 0xf2b705,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const shockWave1 = new THREE.Mesh(waveGeo1, waveMat1);
    shockWave1.visible = false;
    scene.add(shockWave1);

    const waveGeo2 = new THREE.TorusGeometry(1.0, 0.02, 12, 64);
    const waveMat2 = new THREE.MeshBasicMaterial({
      color: 0x0d0f12,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const shockWave2 = new THREE.Mesh(waveGeo2, waveMat2);
    shockWave2.rotation.x = Math.PI / 2;
    shockWave2.position.y = -0.5;
    shockWave2.visible = false;
    scene.add(shockWave2);

    // Celebratory vertical pedestal ring
    const haloGeo = new THREE.RingGeometry(1.18, 1.24, 64);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf2b705,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = -1.3;
    haloRing.visible = false;
    scene.add(haloRing);

    // Multi-color radial metallic spark burst (InstancedMesh shards for crisp 3D depth)
    const shardGeo = new THREE.BoxGeometry(0.055, 0.14, 0.02);
    const shardMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const shards = new THREE.InstancedMesh(shardGeo, shardMat, SPARK_COUNT);
    shards.frustumCulled = false;
    shards.visible = false;

    const palette = [0xf2b705, 0xffe07d, 0xd9a100, 0x0d0f12, 0xcbd5e1, 0xffffff];
    const tmpColor = new THREE.Color();
    for (let i = 0; i < SPARK_COUNT; i++) {
      tmpColor.setHex(palette[i % palette.length]);
      shards.setColorAt(i, tmpColor);
    }
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
    scene.add(shards);

    const shardPos = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
    const shardVel = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
    const shardRot = Array.from({ length: SPARK_COUNT }, () => new THREE.Euler());
    const shardSpin = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
    const dummy = new THREE.Object3D();

    let burstAge = 99;
    let revealScale = 1;
    let revealSpinY = 0;
    let revealExplode = 0;

    triggerBurstFnRef.current = () => {
      if (reducedMotionRef.current) return;
      burstAge = 0;
      revealScale = 0.25;
      revealSpinY = Math.PI * 2.2;
      revealExplode = 0.85;

      shockWave1.visible = true;
      shockWave2.visible = true;
      haloRing.visible = true;
      shards.visible = true;
      shardMat.opacity = 1;
      waveMat1.opacity = 0.95;
      waveMat2.opacity = 0.65;
      haloMat.opacity = 0.8;

      for (let i = 0; i < SPARK_COUNT; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 2.2 + Math.random() * 4.4;
        shardPos[i].set(0, 0, 0);
        shardVel[i].set(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.sin(phi) * Math.sin(theta) * speed + 1.1,
          Math.cos(phi) * speed,
        );
        shardRot[i].set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        shardSpin[i].set(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        );
      }
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let currentModel: BuiltBadgeModel | null = buildAchievementBadge(
      badgeSpecRef.current.badgeId,
      badgeSpecRef.current.finish,
      maxAniso,
    );
    scene.add(currentModel.group);

    let currentExplode = explodeTargetRef.current;

    swapModelFnRef.current = (nextId: string, nextFinish: FinishMode) => {
      if (currentModel) {
        scene.remove(currentModel.group);
        currentModel.dispose();
      }
      currentModel = buildAchievementBadge(nextId, nextFinish, maxAniso);
      scene.add(currentModel.group);
      currentExplode = explodeTargetRef.current;
      applyBadgeAnimation(currentModel, 0, currentExplode);
      revealScale = 0.82;
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!reducedMotionRef.current) {
        elapsed += dt;
      }

      // Smooth lighting preset update
      const lp = lightingPresetRef.current;
      if (lp === 'dramatic') {
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 3.0, 5, dt);
        keyLight.color.setHex(0xffffff);
        hemi.intensity = THREE.MathUtils.damp(hemi.intensity, 0.45, 5, dt);
        rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 1.9, 5, dt);
      } else if (lp === 'warm') {
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.5, 5, dt);
        keyLight.color.setHex(0xffe7b8);
        hemi.intensity = THREE.MathUtils.damp(hemi.intensity, 0.9, 5, dt);
        rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 1.0, 5, dt);
      } else {
        keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, 2.3, 5, dt);
        keyLight.color.setHex(0xfff4df);
        hemi.intensity = THREE.MathUtils.damp(hemi.intensity, 1.0, 5, dt);
        rimLight.intensity = THREE.MathUtils.damp(rimLight.intensity, 1.15, 5, dt);
      }

      controls.autoRotate = !isSw && autoRotateRef.current && !reducedMotionRef.current;
      controls.update();

      // Choreographed claim spring settle (rapid assembly + spin + overshoot)
      revealExplode = THREE.MathUtils.damp(revealExplode, 0, 3.6, dt);
      revealSpinY = THREE.MathUtils.damp(revealSpinY, 0, 3.2, dt);

      const scaleTarget = burstAge < 0.35 ? 1.16 : 1;
      revealScale = THREE.MathUtils.damp(revealScale, scaleTarget, 6.5, dt);

      const combinedExplode = Math.max(explodeTargetRef.current, revealExplode);
      currentExplode = THREE.MathUtils.damp(currentExplode, combinedExplode, 7, dt);

      if (currentModel) {
        currentModel.group.scale.setScalar(revealScale);
        currentModel.group.rotation.y = revealSpinY;
        currentModel.group.position.y = reducedMotionRef.current
          ? 0
          : Math.sin(elapsed * 1.1) * 0.065;
        applyBadgeAnimation(currentModel, elapsed, currentExplode);
      }

      // Grand claim celebration VFX update
      if (burstAge < 3.0) {
        burstAge += dt;

        // Expanding shockwaves
        const w1 = Math.min(1, burstAge / 1.05);
        shockWave1.scale.setScalar(0.45 + w1 * 3.1);
        waveMat1.opacity = Math.max(0, (1 - w1) * 0.9);

        const w2 = Math.min(1, Math.max(0, (burstAge - 0.12) / 1.2));
        shockWave2.scale.setScalar(0.35 + w2 * 3.4);
        waveMat2.opacity = Math.max(0, (1 - w2) * 0.55);

        // Glowing pedestal halo pulse
        haloMat.opacity = Math.max(0, (1 - burstAge / 2.6) * 0.75);
        haloRing.scale.setScalar(1 + Math.sin(burstAge * 5) * 0.04);

        // Instanced spark & ribbon shards physics
        for (let i = 0; i < SPARK_COUNT; i++) {
          shardVel[i].multiplyScalar(Math.max(0, 1 - dt * 1.35));
          shardVel[i].y -= dt * 2.1;
          shardPos[i].addScaledVector(shardVel[i], dt);
          shardRot[i].x += shardSpin[i].x * dt;
          shardRot[i].y += shardSpin[i].y * dt;
          shardRot[i].z += shardSpin[i].z * dt;

          const shrink = Math.max(0.01, 1 - burstAge / 2.6);
          dummy.position.copy(shardPos[i]);
          dummy.rotation.copy(shardRot[i]);
          dummy.scale.setScalar(shrink);
          dummy.updateMatrix();
          shards.setMatrixAt(i, dummy.matrix);
        }
        shards.instanceMatrix.needsUpdate = true;
        shardMat.opacity = Math.max(0, 1 - Math.max(0, burstAge - 1.1) / 1.5);

        // Dynamic light burst + orbiting warm rim
        const flash = Math.exp(-burstAge * 2.4);
        accentPoint.intensity = 9.5 * flash;
        rimFlash.intensity = 7.0 * flash;
        rimFlash.position.x = Math.cos(burstAge * 4.5) * 2.4;
        rimFlash.position.z = Math.sin(burstAge * 4.5) * 2.4;

        if (burstAge >= 3.0) {
          shockWave1.visible = false;
          shockWave2.visible = false;
          haloRing.visible = false;
          shards.visible = false;
          accentPoint.intensity = 0;
          rimFlash.intensity = 0;
        }
      }

      renderer.render(scene, camera);

      if (isSw) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (!isSw) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      controls.dispose();
      if (currentModel) currentModel.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      waveGeo1.dispose();
      waveMat1.dispose();
      waveGeo2.dispose();
      waveMat2.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      shardGeo.dispose();
      shardMat.dispose();
      envTexture.dispose();
      renderer.dispose();
    };
  }, []);

  if (contextLost) {
    return (
      <div
        className={`flex items-center justify-center bg-[#f4f5f7] text-[#5a6270] text-sm ${className}`}
      >
        3D viewport paused. Refresh or restore graphics context to continue inspecting.
      </div>
    );
  }

  return <div ref={mountRef} className={`relative w-full h-full cursor-grab active:cursor-grabbing ${className}`} />;
}
