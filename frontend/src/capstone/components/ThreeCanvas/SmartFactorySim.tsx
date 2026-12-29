import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  FactoryConfig,
  FactoryTelemetrySnapshot,
  SceneMeasurement,
  SimStatus,
} from '../../types/studio';
import {
  applyStudioEnvironment,
  configureStudioRenderer,
  createContactShadowTexture,
  createConveyorBeltTexture,
  createFactoryFloorTexture,
  createHazardStripeTexture,
  createLabelSprite,
  createSafetyMeshTexture,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from '../../utils/threeHelpers';
import { CameraPreset, SimHandle } from './WarehouseSim';

interface SmartFactorySimProps {
  config: FactoryConfig;
  simStatus: SimStatus;
  onTelemetry: (snap: FactoryTelemetrySnapshot) => void;
  onLog: (level: 'INFO' | 'SIM' | 'WARN' | 'ERROR', msg: string) => void;
  onSelectObject?: (name: string) => void;
  onMeasure?: (measurement: SceneMeasurement | null) => void;
}

export const SmartFactorySim = forwardRef<SimHandle, SmartFactorySimProps>(
  function SmartFactorySim({ config, simStatus, onTelemetry, onLog, onSelectObject, onMeasure }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const configRef = useRef(config);
    const statusRef = useRef(simStatus);
    const callbacksRef = useRef({ onTelemetry, onLog, onSelectObject, onMeasure });
    const resetTriggerRef = useRef<() => void>(() => {});
    const cameraPresetRef = useRef<(p: CameraPreset) => void>(() => {});
    const captureRef = useRef<() => string | null>(() => null);
    const gridToggleRef = useRef<(v: boolean) => void>(() => {});
    const axesToggleRef = useRef<(v: boolean) => void>(() => {});
    const wireToggleRef = useRef<(v: boolean) => void>(() => {});
    const explodeRef = useRef<(v: number) => void>(() => {});
    const measureModeRef = useRef<(v: boolean) => void>(() => {});
    const clearMeasureRef = useRef<() => void>(() => {});
    const focusObjRef = useRef<(name: string) => void>(() => {});

    configRef.current = config;
    statusRef.current = simStatus;
    callbacksRef.current = { onTelemetry, onLog, onSelectObject, onMeasure };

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
      focusObject: (n) => focusObjRef.current(n),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const renderer = configureStudioRenderer(container, isSoftwareGl);
      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#E3E7EC');
      scene.fog = new THREE.Fog('#E3E7EC', 26, 58);

      const envRT = applyStudioEnvironment(renderer, scene);

      const cadGrid = new THREE.GridHelper(24, 24, '#94A3B8', '#CBD5E1');
      cadGrid.position.y = 0.015;
      cadGrid.visible = false;
      scene.add(cadGrid);

      const cadAxes = new THREE.AxesHelper(4.0);
      cadAxes.position.y = 0.03;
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
      camera.position.set(11.4, 9.0, 12.6);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;
      controls.minDistance = 4;
      controls.maxDistance = 32;
      controls.target.set(0.1, 1.4, 0.2);

      const camGoal = { active: false, pos: new THREE.Vector3(), target: new THREE.Vector3() };
      controls.addEventListener('start', () => {
        camGoal.active = false;
      });

      const hemi = new THREE.HemisphereLight('#E2E8F0', '#334155', 0.92);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.85);
      keyLight.position.set(12, 20, 12);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0004;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#93C5FD', 0.78);
      rimLight.position.set(-14, 10, -10);
      scene.add(rimLight);

      const { map: floorMap, bumpMap: floorBump } = createFactoryFloorTexture(maxAniso);
      const beltTex = createConveyorBeltTexture(maxAniso);
      const meshTex = createSafetyMeshTexture();
      const hazardTex = createHazardStripeTexture(maxAniso);
      const shadowTex = createContactShadowTexture();

      // Industrial epoxy floor with bump grain
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshStandardMaterial({
          map: floorMap,
          bumpMap: floorBump,
          bumpScale: 0.015,
          roughness: 0.54,
          metalness: 0.16,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      // Painted workcell boundary stripe
      const yellowMat = new THREE.MeshStandardMaterial({
        color: '#F2B705',
        roughness: 0.36,
        metalness: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      [
        { x: 0, z: 4.6, w: 13.4, d: 0.15 },
        { x: 0, z: -4.6, w: 13.4, d: 0.15 },
        { x: -6.7, z: 0, w: 0.15, d: 9.2 },
        { x: 6.7, z: 0, w: 0.15, d: 9.2 },
      ].forEach((b) => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.015, b.d), yellowMat);
        s.position.set(b.x, 0.01, b.z);
        scene.add(s);
      });

      // Conveyor Line with scrolling cleated belt texture & roller drums
      const conveyorGroup = new THREE.Group();
      conveyorGroup.userData.selectableName = 'conveyor_line';
      const steelMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.3, metalness: 0.85 });
      const darkSteelMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.36, metalness: 0.82 });
      const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.82, metalness: 0.08 });

      const bed = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.24, 1.44), steelMat);
      bed.position.set(0, 1.05, 1.2);
      bed.castShadow = true;
      bed.receiveShadow = true;
      conveyorGroup.add(bed);

      const belt = new THREE.Mesh(new THREE.BoxGeometry(10.65, 0.055, 1.12), beltMat);
      belt.position.set(0, 1.19, 1.2);
      belt.receiveShadow = true;
      conveyorGroup.add(belt);

      // End drive rollers
      [-5.32, 5.32].forEach((rx) => {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.24, 20), steelMat);
        roller.rotation.x = Math.PI / 2;
        roller.position.set(rx, 1.12, 1.2);
        conveyorGroup.add(roller);
      });

      // Support H-legs with leveling pads
      [-4.6, -1.6, 1.6, 4.6].forEach((lx) => {
        [-0.58, 0.58].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.0, 0.13), darkSteelMat);
          leg.position.set(lx, 0.5, 1.2 + lz);
          leg.castShadow = true;
          conveyorGroup.add(leg);
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 12), yellowMat);
          pad.position.set(lx, 0.025, 1.2 + lz);
          conveyorGroup.add(pad);
        });
      });

      // Side yellow guide rails
      [-0.7, 0.7].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.09, 0.06), yellowMat);
        rail.position.set(0, 1.29, 1.2 + rz);
        conveyorGroup.add(rail);
      });
      scene.add(conveyorGroup);

      // Industrial CNC / Machining Enclosure beside the robot arm
      const cncGroup = new THREE.Group();
      cncGroup.position.set(-2.3, 0, -2.15);
      const cncShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 3.2),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
      );
      cncShadow.rotation.x = -Math.PI / 2;
      cncShadow.position.y = 0.022;
      cncGroup.add(cncShadow);
      const cncBody = new THREE.Mesh(
        new THREE.BoxGeometry(3.1, 2.45, 2.1),
        new THREE.MeshPhysicalMaterial({ color: '#E5E7EB', roughness: 0.28, metalness: 0.16, clearcoat: 0.4 })
      );
      cncBody.position.y = 1.225;
      cncBody.castShadow = true;
      cncGroup.add(cncBody);
      const cncDoor = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 1.85, 0.08),
        new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.5 })
      );
      cncDoor.position.set(-0.2, 1.15, 1.07);
      cncGroup.add(cncDoor);
      const cncWindow = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.85, 0.09),
        new THREE.MeshPhysicalMaterial({ color: '#0EA5E9', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35 })
      );
      cncWindow.position.set(-0.2, 1.38, 1.08);
      cncGroup.add(cncWindow);
      const cncAccent = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.14, 2.12), yellowMat);
      cncAccent.position.y = 2.46;
      cncGroup.add(cncAccent);
      scene.add(cncGroup);

      // Operator PLC Control Cabinet with E-Stop
      const plcGroup = new THREE.Group();
      plcGroup.position.set(-5.8, 0, 2.75);
      const plcCab = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.75, 0.52),
        new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.36, metalness: 0.35 })
      );
      plcCab.position.y = 0.875;
      plcCab.castShadow = true;
      plcGroup.add(plcCab);
      const hmiScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.38, 0.03),
        new THREE.MeshBasicMaterial({ color: '#0F172A' })
      );
      hmiScreen.position.set(0, 1.36, 0.27);
      plcGroup.add(hmiScreen);
      const estop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14),
        new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35 })
      );
      estop.rotation.x = Math.PI / 2;
      estop.position.set(0.24, 1.06, 0.28);
      plcGroup.add(estop);
      scene.add(plcGroup);

      // Optical Inspection Gantry (Deterministic QC Model)
      const gantryGroup = new THREE.Group();
      gantryGroup.position.set(0, 0, 1.2);
      gantryGroup.userData.selectableName = 'inspection_gantry';
      const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.4 });
      [-0.86, 0.86].forEach((gz) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.9, 0.24), darkSteelMat);
        col.position.set(0, 1.45, gz);
        col.castShadow = true;
        gantryGroup.add(col);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), hazardMat);
        foot.position.set(0, 0.07, gz);
        gantryGroup.add(foot);
      });
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 2.02), darkSteelMat);
      topBar.position.set(0, 2.82, 0);
      gantryGroup.add(topBar);
      // Stereo camera lens pods
      [-0.25, 0.25].forEach((cz) => {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 16), steelMat);
        lens.position.set(0, 2.58, cz);
        gantryGroup.add(lens);
      });
      const laserBeamMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.36,
      });
      const laserBeam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.38, 1.08), laserBeamMat);
      laserBeam.position.set(0, 1.92, 0);
      gantryGroup.add(laserBeam);
      const qcLabel = createLabelSprite('QC OPTICAL GANTRY', '#0F172A', '#38BDF8');
      qcLabel.position.set(0, 3.45, 0);
      qcLabel.scale.set(2.25, 0.4, 1);
      gantryGroup.add(qcLabel);
      scene.add(gantryGroup);

      // Brushed steel Reject Diverter Chute
      const rejectChute = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.12, 1.75),
        new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.42, metalness: 0.25 })
      );
      rejectChute.position.set(2.3, 0.88, 2.75);
      rejectChute.rotation.x = 0.24;
      scene.add(rejectChute);

      // Tri-state Stack Light Tower
      const towerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 3.1, 14), steelMat);
      towerPole.position.set(-4.9, 1.55, -2.5);
      scene.add(towerPole);
      const stackGreenMat = new THREE.MeshBasicMaterial({ color: '#16A34A' });
      const stackAmberMat = new THREE.MeshBasicMaterial({ color: '#3F3F46' });
      const stackRedMat = new THREE.MeshBasicMaterial({ color: '#3F3F46' });
      [
        { y: 2.8, m: stackGreenMat },
        { y: 3.01, m: stackAmberMat },
        { y: 3.22, m: stackRedMat },
      ].forEach((l) => {
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.18, 16), l.m);
        lamp.position.set(-4.9, l.y, -2.5);
        scene.add(lamp);
      });

      // See-Through Industrial Safety Mesh Fencing
      const fenceMeshMat = new THREE.MeshBasicMaterial({
        map: meshTex,
        transparent: true,
        side: THREE.DoubleSide,
      });
      for (let fx = -6.4; fx <= 6.4; fx += 3.2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.2, 0.09), yellowMat);
        post.position.set(fx, 1.1, -4.45);
        scene.add(post);
        if (fx < 6.4) {
          const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 1.9), fenceMeshMat);
          panel.position.set(fx + 1.6, 1.12, -4.45);
          scene.add(panel);
        }
      }
      const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.08, 0.08), yellowMat);
      fenceRail.position.set(0, 2.2, -4.45);
      scene.add(fenceRail);

      // =====================================================================
      // HERO 6-AXIS ARTICULATED INDUSTRIAL ROBOTIC ARM (Clearcoat Yellow PBR + Dress-Pack Tube)
      // =====================================================================
      const armYellowMat = new THREE.MeshPhysicalMaterial({
        color: '#F2B705',
        roughness: 0.22,
        metalness: 0.22,
        clearcoat: 0.78,
        clearcoatRoughness: 0.15,
      });
      const armDarkMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.3, metalness: 0.85 });

      const robotBaseGroup = new THREE.Group();
      robotBaseGroup.position.set(2.3, 0, -1.65);
      robotBaseGroup.userData.selectableName = 'robot_arm';

      const armShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 3.2),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
      );
      armShadow.rotation.x = -Math.PI / 2;
      armShadow.position.y = 0.025;
      robotBaseGroup.add(armShadow);

      // Bolted steel floor anchor plate
      const anchorPlate = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 1.55), armDarkMat);
      anchorPlate.position.y = 0.06;
      robotBaseGroup.add(anchorPlate);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 0.92, 28), armDarkMat);
      pedestal.position.y = 0.52;
      pedestal.castShadow = true;
      robotBaseGroup.add(pedestal);

      const turret = new THREE.Group();
      turret.position.y = 0.98;
      const turretDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.44, 24), armYellowMat);
      turretDrum.position.y = 0.22;
      turretDrum.castShadow = true;
      turret.add(turretDrum);

      // Counterweight servo pod
      const servoPod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.52, 18), armDarkMat);
      servoPod.rotation.x = Math.PI / 2;
      servoPod.position.set(0, 0.44, 0.42);
      turret.add(servoPod);

      const shoulderPivot = new THREE.Group();
      shoulderPivot.position.set(0, 0.48, 0);
      const shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.64, 22), armDarkMat);
      shoulderJoint.rotation.z = Math.PI / 2;
      shoulderPivot.add(shoulderJoint);

      const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.9, 0.36), armYellowMat);
      lowerArm.position.set(0, 0.95, 0);
      lowerArm.castShadow = true;
      shoulderPivot.add(lowerArm);

      // Flexible cable dress-pack tube along lower arm
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, 0.15, 0.16),
        new THREE.Vector3(-0.34, 0.95, 0.28),
        new THREE.Vector3(-0.2, 1.82, 0.12),
      ]);
      const cableTube = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 18, 0.045, 8, false),
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 })
      );
      shoulderPivot.add(cableTube);

      const elbowPivot = new THREE.Group();
      elbowPivot.position.set(0, 1.9, 0);
      const elbowJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.52, 20), armDarkMat);
      elbowJoint.rotation.z = Math.PI / 2;
      elbowPivot.add(elbowJoint);

      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.23, 1.65, 0.25), armYellowMat);
      upperArm.position.set(0, 0.82, 0);
      upperArm.castShadow = true;
      elbowPivot.add(upperArm);

      const wrist = new THREE.Group();
      wrist.position.set(0, 1.66, 0);
      const wristDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 18), armDarkMat);
      wrist.add(wristDrum);
      const jawBar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.12), steelMat);
      jawBar.position.y = 0.17;
      wrist.add(jawBar);
      [-0.12, 0.12].forEach((fx) => {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.08), steelMat);
        finger.position.set(fx, 0.31, 0);
        wrist.add(finger);
      });

      elbowPivot.add(wrist);
      shoulderPivot.add(elbowPivot);
      turret.add(shoulderPivot);
      robotBaseGroup.add(turret);
      scene.add(robotBaseGroup);

      // Holographic Cyan Digital Twin Overlay with Crisp EdgesGeometry
      const twinGroup = new THREE.Group();
      const twinEdgeMat = new THREE.LineBasicMaterial({ color: '#06B6D4', transparent: true, opacity: 0.72 });
      const twinWireMat = new THREE.MeshBasicMaterial({
        color: '#06B6D4',
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      });

      const addTwinBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
        const geo = new THREE.BoxGeometry(w, h, d);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), twinEdgeMat);
        edges.position.set(x, y, z);
        twinGroup.add(edges);
        const fill = new THREE.Mesh(geo, twinWireMat);
        fill.position.set(x, y, z);
        twinGroup.add(fill);
      };
      addTwinBox(11.0, 0.65, 1.7, 0, 1.15, 1.2);
      addTwinBox(0.85, 3.05, 2.2, 0, 1.52, 1.2);
      const twinCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 3.85, 16), twinWireMat);
      twinCyl.position.set(2.3, 1.92, -1.65);
      twinGroup.add(twinCyl);
      scene.add(twinGroup);

      // Multi-part machined products moving on conveyor
      interface ProdItem {
        mesh: THREE.Group;
        bodyMat: THREE.MeshStandardMaterial;
        x: number;
        inspected: boolean;
        rejected: boolean;
        zOffset: number;
        score: number;
      }
      const products: ProdItem[] = [-4.2, -1.6, 1.8, 4.1].map((px, i) => {
        const grp = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.28, metalness: 0.62 });
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.56), bodyMat);
        base.castShadow = true;
        grp.add(base);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 16), darkSteelMat);
        cap.position.y = 0.24;
        grp.add(cap);
        grp.position.set(px, 1.38, 1.2);
        scene.add(grp);
        return { mesh: grp, bodyMat, x: px, inspected: false, rejected: false, zOffset: 0, score: 88 + (i % 2) * 4 };
      });

      const sim = {
        produced: 0,
        passed: 0,
        rejected: 0,
        lastScore: 0,
        lastResult: 'NONE' as FactoryTelemetrySnapshot['lastInspectionResult'],
        armPhase: 0,
        activeFault: null as string | null,
        cycleCounter: 0,
        lastReport: 0,
        lastLoggedFault: '',
      };

      const resetSim = () => {
        sim.produced = 0;
        sim.passed = 0;
        sim.rejected = 0;
        sim.lastScore = 0;
        sim.lastResult = 'NONE';
        sim.activeFault = null;
        sim.cycleCounter = 0;
        sim.lastLoggedFault = '';
        products.forEach((p, i) => {
          p.x = -4.2 + i * 2.4;
          p.zOffset = 0;
          p.inspected = false;
          p.rejected = false;
          p.bodyMat.color.set('#CBD5E1');
          p.mesh.position.set(p.x, 1.38, 1.2);
        });
        callbacksRef.current.onLog('INFO', 'Smart Factory production line reset.');
      };
      resetTriggerRef.current = resetSim;

      cameraPresetRef.current = (preset) => {
        camGoal.active = true;
        if (preset === 'iso') {
          camGoal.pos.set(11.4, 9.0, 12.6);
          camGoal.target.set(0.1, 1.4, 0.2);
        } else if (preset === 'front') {
          camGoal.pos.set(0, 4.8, 14.5);
          camGoal.target.set(0, 1.6, 0.2);
        } else if (preset === 'top') {
          camGoal.pos.set(0, 21, 0.5);
          camGoal.target.set(0, 0, 0.2);
        } else if (preset === 'side') {
          camGoal.pos.set(13, 4.2, 2.0);
          camGoal.target.set(0, 1.6, 0.2);
        } else if (preset === 'zoom2x') {
          const dir = camera.position.clone().sub(controls.target).multiplyScalar(0.5);
          if (dir.length() < 3.8) dir.setLength(3.8);
          camGoal.pos.copy(controls.target).add(dir);
          camGoal.target.copy(controls.target);
        } else {
          camGoal.pos.set(6.0, 4.4, 3.2);
          camGoal.target.set(2.1, 1.9, -1.4);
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

      let targetExplode = 0;
      let currentExplode = 0;
      explodeRef.current = (v) => {
        targetExplode = Math.max(0, Math.min(1, v));
      };
      const baseGantryY = gantryGroup.position.y;
      const baseTwinY = twinGroup.position.y;

      const measureGroup = new THREE.Group();
      scene.add(measureGroup);
      let measureEnabled = false;
      const measurePts: THREE.Vector3[] = [];
      const markerGeo = new THREE.SphereGeometry(0.14, 16, 16);
      const markerMat = new THREE.MeshBasicMaterial({ color: '#F2B705' });
      const lineMat = new THREE.LineBasicMaterial({ color: '#111111' });
      const clearMeasure = () => {
        measurePts.length = 0;
        while (measureGroup.children.length > 0) measureGroup.remove(measureGroup.children[0]);
        callbacksRef.current.onMeasure?.(null);
      };
      clearMeasureRef.current = clearMeasure;
      measureModeRef.current = (v) => {
        measureEnabled = v;
        if (!v) clearMeasure();
      };

      focusObjRef.current = (name) => {
        camGoal.active = true;
        if (name === 'robot_arm') {
          camGoal.pos.set(6.0, 4.4, 3.2);
          camGoal.target.set(2.1, 1.9, -1.4);
        } else if (name === 'inspection_gantry') {
          camGoal.pos.set(0.8, 4.2, 6.2);
          camGoal.target.set(0, 2.0, 1.2);
        } else {
          camGoal.pos.set(11.4, 9.0, 12.6);
          camGoal.target.set(0.1, 1.4, 0.2);
        }
      };

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const planeHit = new THREE.Vector3();
      const onPointerDown = (e: PointerEvent) => {
        if (!measureEnabled) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(groundPlane, planeHit)) {
          if (measurePts.length >= 2) clearMeasure();
          const pt = planeHit.clone();
          pt.y = 0.08;
          measurePts.push(pt);
          const dot = new THREE.Mesh(markerGeo, markerMat);
          dot.position.copy(pt);
          measureGroup.add(dot);
          if (measurePts.length === 2) {
            measureGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(measurePts), lineMat));
            callbacksRef.current.onMeasure?.({
              pointA: [Number(measurePts[0].x.toFixed(2)), 0, Number(measurePts[0].z.toFixed(2))],
              pointB: [Number(measurePts[1].x.toFixed(2)), 0, Number(measurePts[1].z.toFixed(2))],
              distanceMeters: Number(measurePts[0].distanceTo(measurePts[1]).toFixed(2)),
            });
          }
        }
      };
      renderer.domElement.addEventListener('pointerdown', onPointerDown);

      const ro = new ResizeObserver(() => {
        if (!container) return;
        camera.aspect = (container.clientWidth || 800) / (container.clientHeight || 500);
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
      });
      ro.observe(container);

      const timerRef = { id: 0 };
      let rafId = 0;
      let disposed = false;
      let prevTime = performance.now();

      const tick = () => {
        if (disposed) return;
        const nowT = performance.now();
        const dt = Math.min((nowT - prevTime) / 1000, 0.05);
        prevTime = nowT;

        const cfg = configRef.current;
        twinGroup.visible = cfg.showDigitalTwin;

        const effectiveFault =
          cfg.faultScenario !== 'none' && !cfg.correctiveActionApplied
            ? cfg.faultScenario
            : null;

        sim.activeFault =
          effectiveFault === 'conveyor_jam'
            ? 'Conveyor Jam Detected (Station B)'
            : effectiveFault === 'arm_overload'
            ? 'Robotic Arm Torque Overload'
            : effectiveFault === 'sensor_drift'
            ? 'Optical Sensor Calibration Drift'
            : effectiveFault === 'defect_part'
            ? 'High Defect Batch Rate'
            : null;

        if (sim.activeFault && sim.lastLoggedFault !== sim.activeFault) {
          sim.lastLoggedFault = sim.activeFault;
          callbacksRef.current.onLog('ERROR', `FAULT: ${sim.activeFault}`);
        } else if (!sim.activeFault && sim.lastLoggedFault) {
          sim.lastLoggedFault = '';
          callbacksRef.current.onLog('SIM', 'Corrective action verified. Line restored to nominal state.');
        }

        const isJammed = effectiveFault === 'conveyor_jam';
        const isArmFault = effectiveFault === 'arm_overload';

        if (sim.activeFault) {
          stackGreenMat.color.set('#3F3F46');
          stackAmberMat.color.set('#F2B705');
          stackRedMat.color.set(isJammed || isArmFault ? '#DC2626' : '#3F3F46');
        } else if (statusRef.current === 'running') {
          stackGreenMat.color.set('#16A34A');
          stackAmberMat.color.set('#3F3F46');
          stackRedMat.color.set('#3F3F46');
        } else {
          stackGreenMat.color.set('#3F3F46');
          stackAmberMat.color.set('#F2B705');
          stackRedMat.color.set('#3F3F46');
        }

        let robotState: FactoryTelemetrySnapshot['robotState'] = 'Idle';
        let conveyorState: FactoryTelemetrySnapshot['conveyorState'] = 'Stopped';

        if (statusRef.current === 'running') {
          conveyorState = isJammed ? 'Jammed' : cfg.correctiveActionApplied ? 'Recovering' : 'Running';
          robotState = isArmFault ? 'Fault Hold' : 'Assembling';

          if (!isArmFault) {
            sim.armPhase += dt * 1.45 * cfg.robotCycleSpeed;
            turret.rotation.y = Math.sin(sim.armPhase) * 0.65;
            shoulderPivot.rotation.x = -0.35 + Math.sin(sim.armPhase * 1.2) * 0.35;
            elbowPivot.rotation.x = 0.85 + Math.cos(sim.armPhase * 1.2) * 0.28;
            if (Math.sin(sim.armPhase) > 0.3) robotState = 'Picking';
            else if (Math.sin(sim.armPhase) < -0.3) robotState = 'Placing';
          }

          if (!isJammed) {
            beltTex.offset.x -= cfg.conveyorSpeed * dt * 0.46;
            const v = cfg.conveyorSpeed * dt;
            products.forEach((p) => {
              p.x += v;
              if (!p.inspected && p.x >= 0) {
                p.inspected = true;
                sim.cycleCounter += 1;
                sim.produced += 1;
                const score =
                  effectiveFault === 'defect_part'
                    ? 58 + (sim.cycleCounter % 18)
                    : effectiveFault === 'sensor_drift'
                    ? 72 + (sim.cycleCounter % 14)
                    : 85 + (sim.cycleCounter % 13);
                p.score = score;
                sim.lastScore = score;
                if (score < cfg.inspectionThreshold) {
                  p.rejected = true;
                  sim.rejected += 1;
                  sim.lastResult = 'REJECT';
                  p.bodyMat.color.set('#DC2626');
                  laserBeamMat.color.set('#DC2626');
                  callbacksRef.current.onLog('WARN', `QC REJECT: Score ${score} < ${cfg.inspectionThreshold} threshold.`);
                } else {
                  sim.passed += 1;
                  sim.lastResult = 'PASS';
                  p.bodyMat.color.set('#16A34A');
                  laserBeamMat.color.set('#38BDF8');
                }
              }
              if (p.rejected && p.x > 1.8) {
                p.zOffset = Math.min(1.75, p.zOffset + dt * 1.8);
              }
              p.mesh.position.set(p.x, p.rejected && p.zOffset > 0.8 ? 1.12 : 1.38, 1.2 + p.zOffset);
              if (p.x > 5.2) {
                p.x = -5.1;
                p.zOffset = 0;
                p.inspected = false;
                p.rejected = false;
                p.bodyMat.color.set('#CBD5E1');
              }
            });
          }
        }

        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7.0, dt);
        gantryGroup.position.y = baseGantryY + currentExplode * 1.4;
        twinGroup.position.y = baseTwinY + currentExplode * 2.1;

        if (camGoal.active) {
          const damp = 1 - Math.exp(-5.0 * dt);
          camera.position.lerp(camGoal.pos, damp);
          controls.target.lerp(camGoal.target, damp);
          if (camera.position.distanceTo(camGoal.pos) < 0.08) camGoal.active = false;
        }
        controls.update();
        renderer.render(scene, camera);

        if (nowT - sim.lastReport > 260) {
          sim.lastReport = nowT;
          const twinSyncPct = effectiveFault === 'sensor_drift' ? 81.4 : isJammed || isArmFault ? 88.2 : 99.4;
          const healthPct = isJammed || isArmFault ? 42 : effectiveFault === 'defect_part' ? 68 : effectiveFault === 'sensor_drift' ? 76 : 98;
          callbacksRef.current.onTelemetry({
            producedCount: sim.produced,
            passedCount: sim.passed,
            rejectedCount: sim.rejected,
            conveyorState,
            robotState,
            lastInspectionScore: sim.lastScore,
            lastInspectionResult: sim.lastResult,
            activeFault: sim.activeFault,
            twinSyncPct,
            throughputPerMin: conveyorState === 'Running' || conveyorState === 'Recovering' ? Math.round(cfg.conveyorSpeed * 18) : 0,
            healthPct,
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
        className="w-full h-full relative select-none overflow-hidden bg-[#E3E7EC]"
        aria-label="Interactive 3D Autonomous Smart Factory Simulation"
      />
    );
  }
);
