import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  applyStudioEnvironment,
  configureStudioRenderer,
  createBlueToteTexture,
  createContactShadowTexture,
  createHazardStripeTexture,
  createRoundedRectShape,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from '../../utils/threeHelpers';

export function HeroScenePreview() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let envTarget: THREE.WebGLRenderTarget;
    const isSoftwareGl = detectSoftwareWebGL();

    try {
      renderer = configureStudioRenderer(container, isSoftwareGl);
    } catch {
      setWebglFailed(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#FAF9F6');
    scene.fog = new THREE.Fog('#FAF9F6', 12, 30);

    envTarget = applyStudioEnvironment(renderer, scene);

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 315;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(4.5, 2.9, 5.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.target.set(0, 0.88, 0);
    controls.minPolarAngle = Math.PI / 4.2;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.9;
    controls.update();

    // Three-point bright studio lighting
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e6de, 1.05);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffdf6, 1.85);
    key.position.set(6, 9, 6);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 24;
      key.shadow.camera.left = -4;
      key.shadow.camera.right = 4;
      key.shadow.camera.top = 4;
      key.shadow.camera.bottom = -4;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xfff4d4, 0.75);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const hazardTex = createHazardStripeTexture(maxAniso);
    const toteTex = createBlueToteTexture(maxAniso);
    const shadowTex = createContactShadowTexture();

    // Shared materials
    const plinthTopMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.38,
      metalness: 0.04,
    });
    const plinthRimMat = new THREE.MeshStandardMaterial({
      color: 0xe6e4dc,
      roughness: 0.45,
      metalness: 0.18,
    });
    const yellowArmMat = new THREE.MeshPhysicalMaterial({
      color: 0xf2b705,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.7,
      clearcoatRoughness: 0.16,
    });
    const darkAlloyMat = new THREE.MeshStandardMaterial({
      color: 0x2a2d32,
      roughness: 0.38,
      metalness: 0.68,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xc2c8d0,
      roughness: 0.26,
      metalness: 0.8,
    });
    const whiteCowlingMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.2,
      metalness: 0.06,
      clearcoat: 0.58,
      clearcoatRoughness: 0.16,
    });
    const hazardMat = new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.48,
      metalness: 0.1,
    });
    const toteMat = new THREE.MeshStandardMaterial({
      map: toteTex,
      roughness: 0.42,
      metalness: 0.08,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x23262b,
      roughness: 0.88,
      metalness: 0.04,
    });
    const cyanLineMat = new THREE.LineBasicMaterial({
      color: 0xf2b705,
      transparent: true,
      opacity: 0.52,
    });

    // Studio floor subtle shadow catcher plane
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ color: 0xfaf9f6, roughness: 0.96, metalness: 0.0 })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.18;
    studioFloor.receiveShadow = true;
    scene.add(studioFloor);

    // Subtle ground radial shadow
    const baseShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 6.4),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.22, depthWrite: false })
    );
    baseShadow.rotation.x = -Math.PI / 2;
    baseShadow.position.y = -0.175;
    scene.add(baseShadow);

    // Circular architectural plinth
    const plinthGroup = new THREE.Group();
    const plinthLower = new THREE.Mesh(
      new THREE.CylinderGeometry(2.58, 2.66, 0.18, 48),
      plinthRimMat
    );
    plinthLower.position.y = -0.09;
    plinthLower.receiveShadow = true;
    plinthGroup.add(plinthLower);

    const plinthTop = new THREE.Mesh(
      new THREE.CylinderGeometry(2.48, 2.52, 0.04, 48),
      plinthTopMat
    );
    plinthTop.position.y = 0.02;
    plinthTop.receiveShadow = true;
    plinthGroup.add(plinthTop);

    // Precision golden outer orbital accent ring
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.38, 2.41, 72),
      new THREE.MeshBasicMaterial({ color: 0xf2b705, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.043;
    plinthGroup.add(outerRing);

    // Precision polar grid ring etched on plinth
    const trackRing = new THREE.Mesh(
      new THREE.RingGeometry(1.56, 1.59, 64),
      new THREE.MeshBasicMaterial({ color: 0xd8d6ce, side: THREE.DoubleSide })
    );
    trackRing.rotation.x = -Math.PI / 2;
    trackRing.position.y = 0.042;
    plinthGroup.add(trackRing);

    const amrLane = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.73, 64),
      new THREE.MeshBasicMaterial({ color: 0xf4f3ef, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    amrLane.rotation.x = -Math.PI / 2;
    amrLane.position.y = 0.041;
    plinthGroup.add(amrLane);

    scene.add(plinthGroup);

    // Hero 1: 6-Axis Articulated Industrial Robot Arm at center-left
    const armRoot = new THREE.Group();
    armRoot.position.set(-0.2, 0.04, -0.15);

    const anchorPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.6, 0.08, 24),
      darkAlloyMat
    );
    anchorPlate.position.y = 0.04;
    anchorPlate.castShadow = true;
    armRoot.add(anchorPlate);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), steelMat);
      bolt.position.set(Math.cos(a) * 0.46, 0.05, Math.sin(a) * 0.46);
      armRoot.add(bolt);
    }

    const basePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.44, 0.38, 24),
      yellowArmMat
    );
    basePedestal.position.y = 0.27;
    basePedestal.castShadow = true;
    armRoot.add(basePedestal);

    const j1Turret = new THREE.Group();
    j1Turret.position.y = 0.46;
    armRoot.add(j1Turret);

    const turretBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.33, 0.24, 24),
      darkAlloyMat
    );
    turretBody.position.y = 0.12;
    turretBody.castShadow = true;
    j1Turret.add(turretBody);

    // Shoulder yoke cheeks
    const shoulderYokeShape = createRoundedRectShape(0.46, 0.42, 0.1);
    const shoulderYokeGeo = new THREE.ExtrudeGeometry(shoulderYokeShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    shoulderYokeGeo.center();
    const yokeL = new THREE.Mesh(shoulderYokeGeo, yellowArmMat);
    yokeL.position.set(0, 0.34, 0.2);
    yokeL.castShadow = true;
    j1Turret.add(yokeL);
    const yokeR = yokeL.clone();
    yokeR.position.z = -0.2;
    j1Turret.add(yokeR);

    // J2 Upper Arm
    const j2Pivot = new THREE.Group();
    j2Pivot.position.set(0, 0.44, 0);
    j1Turret.add(j2Pivot);

    const j2Drum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.56, 20), darkAlloyMat);
    j2Drum.rotation.x = Math.PI / 2;
    j2Pivot.add(j2Drum);

    const upperArmGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.26, 1.15, 0.09), {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3,
    });
    upperArmGeo.center();
    const upperArm = new THREE.Mesh(upperArmGeo, yellowArmMat);
    upperArm.position.set(0, 0.54, 0);
    upperArm.castShadow = true;
    j2Pivot.add(upperArm);

    // Side servo motor pod
    const servoPod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 16), darkAlloyMat);
    servoPod.rotation.x = Math.PI / 2;
    servoPod.position.set(-0.18, 0.02, 0.24);
    j2Pivot.add(servoPod);

    // J3 Elbow & Forearm
    const j3Pivot = new THREE.Group();
    j3Pivot.position.set(0, 1.06, 0);
    j2Pivot.add(j3Pivot);

    const elbowCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 20), darkAlloyMat);
    elbowCap.rotation.x = Math.PI / 2;
    j3Pivot.add(elbowCap);

    const forearmHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.145, 0.92, 20),
      yellowArmMat
    );
    forearmHousing.rotation.z = -Math.PI / 2;
    forearmHousing.position.set(0.46, 0, 0);
    forearmHousing.castShadow = true;
    j3Pivot.add(forearmHousing);

    // Cable dress pack along upper arm to elbow
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.12, 0.14),
      new THREE.Vector3(-0.28, 0.56, 0.18),
      new THREE.Vector3(-0.1, 1.05, 0.15),
      new THREE.Vector3(0.32, 1.18, 0.11),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 20, 0.025, 8, false),
      darkAlloyMat
    );
    j2Pivot.add(cable);

    // J5 Wrist + Parallel-Jaw Gripper
    const wristPivot = new THREE.Group();
    wristPivot.position.set(0.96, 0, 0);
    j3Pivot.add(wristPivot);

    const wristFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.14, 16), steelMat);
    wristFlange.rotation.z = Math.PI / 2;
    wristPivot.add(wristFlange);

    const gripperBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.18), darkAlloyMat);
    gripperBody.position.set(0.12, 0, 0);
    wristPivot.add(gripperBody);

    const jawL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), steelMat);
    jawL.position.set(0.28, 0.07, 0);
    wristPivot.add(jawL);
    const jawR = jawL.clone();
    jawR.position.y = -0.07;
    wristPivot.add(jawR);

    scene.add(armRoot);

    // Digital twin cyan wireframe bounding frame floating around arm envelope
    const twinGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.1, 2.15, 1.65));
    const twinBox = new THREE.LineSegments(twinGeo, cyanLineMat);
    twinBox.position.set(0.25, 1.24, -0.1);
    scene.add(twinBox);

    // Hero 2: Mini Beveled AMR orbiting plinth lane
    const amrPivot = new THREE.Group();
    const amr = new THREE.Group();
    amr.position.set(1.57, 0.04, 0);

    const amrBodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.68, 0.5, 0.1), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    amrBodyGeo.rotateX(Math.PI / 2);
    amrBodyGeo.center();
    const amrChassis = new THREE.Mesh(amrBodyGeo, whiteCowlingMat);
    amrChassis.position.y = 0.21;
    amrChassis.castShadow = true;
    amr.add(amrChassis);

    const amrBumper = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.06, 0.54), hazardMat);
    amrBumper.position.y = 0.12;
    amr.add(amrBumper);

    const tote = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.36), toteMat);
    tote.position.y = 0.45;
    tote.castShadow = true;
    amr.add(tote);

    const lidarDome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.095, 0.11, 20),
      darkAlloyMat
    );
    lidarDome.position.set(0.2, 0.38, 0);
    amr.add(lidarDome);

    const lidarGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.03, 20),
      new THREE.MeshBasicMaterial({ color: 0xf2b705 })
    );
    lidarGlow.position.set(0.2, 0.385, 0);
    amr.add(lidarGlow);

    // Mini wheels + aluminum hubs
    const wheelGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.065, 16);
    wheelGeo.rotateX(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.072, 12);
    hubGeo.rotateX(Math.PI / 2);
    [
      [-0.2, 0.26],
      [0.2, 0.26],
      [-0.2, -0.26],
      [0.2, -0.26],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.085, wz);
      amr.add(w);
      const h = new THREE.Mesh(hubGeo, steelMat);
      h.position.set(wx, 0.085, wz);
      amr.add(h);
    });

    // Face forward along circular orbit (+Z tangent)
    amr.rotation.y = Math.PI / 2;
    amrPivot.add(amr);
    scene.add(amrPivot);

    // Pause autoRotate while user drags
    const onControlStart = () => {
      controls.autoRotate = false;
    };
    controls.addEventListener('start', onControlStart);

    // Resize handling
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    // Animation loop (paced via scheduleAfterDraw on software WebGL)
    let rafId = 0;
    const timerRef = { id: 0 };
    let disposed = false;
    const clock = new THREE.Clock();
    let elapsed = 0;

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      // Smooth articulated arm pose motion
      j1Turret.rotation.y = Math.sin(elapsed * 0.6) * 0.55 - 0.35;
      j2Pivot.rotation.z = -0.32 + Math.sin(elapsed * 0.85) * 0.14;
      j3Pivot.rotation.z = -0.25 + Math.cos(elapsed * 0.85) * 0.16;
      wristPivot.rotation.z = Math.sin(elapsed * 1.1) * 0.18;

      // Mini AMR travels steadily around the plinth track
      amrPivot.rotation.y = elapsed * 0.42;

      // Subtle holographic twin frame breathing
      twinBox.rotation.y = Math.sin(elapsed * 0.35) * 0.08;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleAfterDraw(renderer, animate, timerRef);
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerRef.id);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      envTarget.dispose();
      hazardTex.dispose();
      toteTex.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <svg viewBox="0 0 640 360" className="w-full h-full" aria-hidden="true">
        <rect width="640" height="360" fill="#F3F3F0" />
        <polygon points="320,64 560,180 320,296 80,180" fill="#FFFFFF" stroke="#D4D4D0" strokeWidth="1.5" />
        <path d="M 164 176 L 260 222 L 372 168 L 430 198" fill="none" stroke="#F2B705" strokeWidth="3" strokeDasharray="8 5" />
        <circle cx="164" cy="176" r="10" fill="#171717" />
        <circle cx="164" cy="176" r="4" fill="#F2B705" />
      </svg>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D robotic arm and mobile robot preview"
    />
  );
}
