import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  AgricultureConfig,
  AgricultureTelemetrySnapshot,
  AgricultureZoneSnapshot,
  SceneMeasurement,
  SimStatus,
} from '../../types/studio';
import {
  applyStudioEnvironment,
  configureStudioRenderer,
  createContactShadowTexture,
  createGrassSoilTexture,
  createLabelSprite,
  createSoilTexture,
  createSolarPanelTexture,
  detectSoftwareWebGL,
  scheduleAfterDraw,
} from '../../utils/threeHelpers';
import { CameraPreset, SimHandle } from './WarehouseSim';

interface AgricultureSimProps {
  config: AgricultureConfig;
  simStatus: SimStatus;
  onTelemetry: (snap: AgricultureTelemetrySnapshot) => void;
  onLog: (level: 'INFO' | 'SIM' | 'WARN' | 'ERROR', msg: string) => void;
  onSelectObject?: (name: string) => void;
  onMeasure?: (measurement: SceneMeasurement | null) => void;
}

const ZONE_DEFS = [
  { id: 'zone-a', name: 'Zone A', crop: 'Tomatoes', x: -4.2, z: -2.2, accent: '#DC2626' },
  { id: 'zone-b', name: 'Zone B', crop: 'Lettuce', x: 2.2, z: -2.2, accent: '#4ADE80' },
  { id: 'zone-c', name: 'Zone C', crop: 'Peppers', x: -4.2, z: 3.4, accent: '#F59E0B' },
  { id: 'zone-d', name: 'Zone D', crop: 'Wheat', x: 2.2, z: 3.4, accent: '#D4A017' },
];

export const AgricultureSim = forwardRef<SimHandle, AgricultureSimProps>(
  function AgricultureSim({ config, simStatus, onTelemetry, onLog, onSelectObject, onMeasure }, ref) {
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
      scene.background = new THREE.Color('#DCE7F0');
      scene.fog = new THREE.Fog('#DCE7F0', 26, 62);

      const envRT = applyStudioEnvironment(renderer, scene);

      const cadGrid = new THREE.GridHelper(28, 28, '#64748B', '#CBD5E1');
      cadGrid.position.y = 0.03;
      cadGrid.visible = false;
      scene.add(cadGrid);

      const cadAxes = new THREE.AxesHelper(4.5);
      cadAxes.position.y = 0.05;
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
      camera.position.set(14.5, 10.6, 15.2);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;
      controls.minDistance = 4.2;
      controls.maxDistance = 40;
      controls.target.set(-0.2, 0.9, 0.4);

      const camGoal = { active: false, pos: new THREE.Vector3(), target: new THREE.Vector3() };
      controls.addEventListener('start', () => {
        camGoal.active = false;
      });

      const hemi = new THREE.HemisphereLight('#BFDBFE', '#6E5A3E', 0.96);
      scene.add(hemi);

      const sun = new THREE.DirectionalLight('#FFF3D6', 1.9);
      sun.position.set(16, 24, 12);
      sun.castShadow = !isSoftwareGl;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -16;
      sun.shadow.camera.right = 16;
      sun.shadow.camera.top = 16;
      sun.shadow.camera.bottom = -16;
      sun.shadow.bias = -0.0004;
      scene.add(sun);

      const grassTex = createGrassSoilTexture('#7A995C', '#617F45', maxAniso);
      const soilTex = createSoilTexture(maxAniso);
      const solarTex = createSolarPanelTexture(maxAniso);
      const shadowTex = createContactShadowTexture();

      // Extended natural meadow terrain
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(52, 56),
        new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.95, metalness: 0.0 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      scene.add(ground);

      // Stylized instanced perimeter trees for natural outdoor horizon
      const treePositions = [
        [-14, -10], [-11, -13], [-5, -14], [3, -14.5], [10, -13],
        [15, -9], [16.5, -2], [-16, -2], [-15.5, 6], [15, 7],
        [-12, 12], [11, 12],
      ];
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 8);
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6B4F35', roughness: 0.95 });
      const canopyGeo = new THREE.DodecahedronGeometry(1.35, 1);
      const canopyMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.85 });
      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
      const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
      const dummy = new THREE.Object3D();
      const tintColor = new THREE.Color();
      treePositions.forEach(([tx, tz], idx) => {
        const s = 0.85 + (idx % 4) * 0.14;
        dummy.position.set(tx, 0.9 * s, tz);
        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, idx * 0.8, 0);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tx, 2.35 * s, tz);
        dummy.scale.set(s, s * 1.2, s);
        dummy.updateMatrix();
        canopyInst.setMatrixAt(idx, dummy.matrix);
        tintColor.set(idx % 3 === 0 ? '#4E7C44' : idx % 3 === 1 ? '#5F8F4F' : '#3E6B39');
        canopyInst.setColorAt(idx, tintColor);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      canopyInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      canopyInst.computeBoundingSphere();
      scene.add(trunkInst);
      scene.add(canopyInst);

      // Gravel service walkways with stone edging
      const pathMat = new THREE.MeshStandardMaterial({ color: '#C8C2B4', roughness: 0.94 });
      const pathX = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.04, 1.45), pathMat);
      pathX.position.set(-0.6, 0.02, 0.6);
      pathX.receiveShadow = true;
      scene.add(pathX);
      const pathZ = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 13.0), pathMat);
      pathZ.position.set(-1.0, 0.02, 0.6);
      pathZ.receiveShadow = true;
      scene.add(pathZ);

      // Steel-framed Research Glasshouse Structure (back left)
      const ghGroup = new THREE.Group();
      ghGroup.position.set(-4.2, 0, -7.8);
      const aluMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.3, metalness: 0.8 });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#E0F2FE',
        roughness: 0.12,
        metalness: 0.05,
        transparent: true,
        opacity: isSoftwareGl ? 0.28 : 0.36,
        depthWrite: false,
      });
      const ghBase = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.35, 3.6),
        new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.88 })
      );
      ghBase.position.y = 0.175;
      ghGroup.add(ghBase);
      const ghWalls = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.5, 3.4), glassMat);
      ghWalls.position.y = 1.6;
      ghGroup.add(ghWalls);
      // Frame ribs
      [-3.5, -1.75, 0, 1.75, 3.5].forEach((rx) => {
        const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.08), aluMat);
        ribL.position.set(rx, 1.6, 1.72);
        ghGroup.add(ribL);
        const ribR = ribL.clone();
        ribR.position.z = -1.72;
        ghGroup.add(ribR);
        // Gable roof rafters
        const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.0), aluMat);
        roofL.position.set(rx, 3.35, 0.86);
        roofL.rotation.x = 0.52;
        ghGroup.add(roofL);
        const roofR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.0), aluMat);
        roofR.position.set(rx, 3.35, -0.86);
        roofR.rotation.x = -0.52;
        ghGroup.add(roofR);
      });
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.1, 0.1), aluMat);
      ridge.position.y = 3.85;
      ghGroup.add(ridge);
      scene.add(ghGroup);

      // Ribbed Water Cistern Tank with steel hoops, ladder & sight glass
      const tankGroup = new THREE.Group();
      tankGroup.position.set(7.6, 0, -2.5);
      const tShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, 4.6),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.42 })
      );
      tShadow.rotation.x = -Math.PI / 2;
      tShadow.position.y = 0.02;
      tankGroup.add(tShadow);

      const tankBase = new THREE.Mesh(
        new THREE.CylinderGeometry(1.95, 2.08, 0.36, 28),
        new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.86 })
      );
      tankBase.position.y = 0.18;
      tankGroup.add(tankBase);
      const tankBody = new THREE.Mesh(
        new THREE.CylinderGeometry(1.68, 1.68, 3.2, 32),
        new THREE.MeshPhysicalMaterial({ color: '#0284C7', roughness: 0.32, metalness: 0.25, clearcoat: 0.45 })
      );
      tankBody.position.y = 1.96;
      tankBody.castShadow = true;
      tankGroup.add(tankBody);
      // Ribbed steel reinforcement hoops
      [0.9, 1.85, 2.8].forEach((hy) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.04, 8, 36), aluMat);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.y = hy;
        tankGroup.add(hoop);
      });
      const tankDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.68, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: '#0369A1', roughness: 0.3, metalness: 0.35 })
      );
      tankDome.position.y = 3.56;
      tankGroup.add(tankDome);
      const tankLabel = createLabelSprite('WATER CISTERN', '#0F172A', '#FFFFFF');
      tankLabel.position.set(0, 4.9, 0);
      tankLabel.scale.set(2.1, 0.4, 1);
      tankGroup.add(tankLabel);
      scene.add(tankGroup);

      // Pump & Twin Red Sand-Filter Filtration Manifold (echoing industrial irrigation reference)
      const pumpGroup = new THREE.Group();
      pumpGroup.position.set(7.1, 0, 1.3);
      pumpGroup.userData.selectableName = 'water_pump';
      const pumpPad = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.22, 2.2),
        new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 })
      );
      pumpPad.position.y = 0.11;
      pumpGroup.add(pumpPad);

      const filterRedMat = new THREE.MeshPhysicalMaterial({ color: '#DC2626', roughness: 0.3, metalness: 0.35, clearcoat: 0.55 });
      [-0.65, 0.65].forEach((fx) => {
        const fTank = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.62, 8, 18), filterRedMat);
        fTank.position.set(fx, 0.84, -0.45);
        fTank.castShadow = true;
        pumpGroup.add(fTank);
      });

      // Centrifugal pump motor with cooling fins
      const pumpMotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.88, 22),
        new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.32, metalness: 0.82 })
      );
      pumpMotor.rotation.z = Math.PI / 2;
      pumpMotor.position.set(0, 0.55, 0.52);
      pumpMotor.castShadow = true;
      pumpGroup.add(pumpMotor);

      const pumpImpellerLedMat = new THREE.MeshBasicMaterial({ color: '#64748B' });
      const pumpLed = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16), pumpImpellerLedMat);
      pumpLed.position.set(0, 0.98, 0.52);
      pumpGroup.add(pumpLed);
      const pumpLabel = createLabelSprite('PUMP & FILTERS', '#171717', '#F2B705');
      pumpLabel.position.set(0, 1.85, 0);
      pumpLabel.scale.set(2.05, 0.38, 1);
      pumpGroup.add(pumpLabel);
      scene.add(pumpGroup);

      // Solar LoRa IoT Gateway + Rotating Weather Anemometer Mast
      const gatewayGroup = new THREE.Group();
      gatewayGroup.position.set(7.4, 0, 4.7);
      gatewayGroup.userData.selectableName = 'iot_gateway';
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.11, 3.8, 16),
        aluMat
      );
      mast.position.y = 1.9;
      mast.castShadow = true;
      gatewayGroup.add(mast);
      const enclosure = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.72, 0.36),
        new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.32, metalness: 0.15 })
      );
      enclosure.position.set(0, 1.65, 0.24);
      enclosure.castShadow = true;
      gatewayGroup.add(enclosure);
      const solarPanel = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.06, 1.02),
        new THREE.MeshPhysicalMaterial({ map: solarTex, roughness: 0.15, metalness: 0.7, clearcoat: 0.8 })
      );
      solarPanel.position.set(0, 3.15, 0.22);
      solarPanel.rotation.x = 0.44;
      solarPanel.castShadow = true;
      gatewayGroup.add(solarPanel);
      // Whip antenna
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.9, 8), new THREE.MeshStandardMaterial({ color: '#171717' }));
      antenna.position.set(0.2, 2.4, 0.24);
      gatewayGroup.add(antenna);
      // Spinning anemometer cups
      const anemometer = new THREE.Group();
      anemometer.position.set(0, 3.9, 0);
      [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.02), aluMat);
        arm.position.set(Math.cos(ang) * 0.22, 0, Math.sin(ang) * 0.22);
        arm.rotation.y = -ang;
        anemometer.add(arm);
        const cup = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: 0.4 }));
        cup.position.set(Math.cos(ang) * 0.45, 0, Math.sin(ang) * 0.45);
        anemometer.add(cup);
      });
      gatewayGroup.add(anemometer);
      const gwLabel = createLabelSprite('SOLAR GATEWAY', '#0F172A', '#38BDF8');
      gwLabel.position.set(0, 4.45, 0);
      gwLabel.scale.set(2.05, 0.38, 1);
      gatewayGroup.add(gwLabel);
      scene.add(gatewayGroup);

      // Pressurized Steel Pipe Manifold
      const pipeMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.34, metalness: 0.78 });
      const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 14.0, 16), pipeMat);
      mainPipe.rotation.z = Math.PI / 2;
      mainPipe.position.set(0.3, 0.22, 0.6);
      scene.add(mainPipe);
      const tankPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.8, 16), pipeMat);
      tankPipe.rotation.x = Math.PI / 2;
      tankPipe.position.set(7.1, 0.25, -0.55);
      scene.add(tankPipe);

      // 4 Raised Crop Beds with textured soil, corner brackets, brass solenoid valves & distinct multi-part crops
      const woodMat = new THREE.MeshStandardMaterial({ color: '#8A5F36', roughness: 0.88 });
      const ironMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.45, metalness: 0.75 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#D4AF37', roughness: 0.28, metalness: 0.88 });

      interface ZoneRig {
        id: string;
        soilMat: THREE.MeshStandardMaterial;
        valveIndicatorMat: THREE.MeshBasicMaterial;
        sprayGroup: THREE.Group;
        plantMeshes: THREE.Mesh[];
      }
      const zoneRigs: ZoneRig[] = [];

      ZONE_DEFS.forEach((z) => {
        const zGroup = new THREE.Group();
        zGroup.position.set(z.x, 0, z.z);

        const frame = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.44, 3.7), woodMat);
        frame.position.y = 0.22;
        frame.castShadow = true;
        frame.receiveShadow = true;
        zGroup.add(frame);

        // Iron corner brackets
        [[-2.42, -1.82], [2.42, -1.82], [-2.42, 1.82], [2.42, 1.82]].forEach(([bx, bz]) => {
          const brk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.14), ironMat);
          brk.position.set(bx, 0.23, bz);
          zGroup.add(brk);
        });

        // Furrowed textured soil bed
        const soilMat = new THREE.MeshStandardMaterial({
          map: soilTex,
          color: '#A58362',
          roughness: 0.94,
        });
        const soil = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.38, 3.36), soilMat);
        soil.position.y = 0.27;
        soil.receiveShadow = true;
        zGroup.add(soil);

        // Drip irrigation rails
        [-0.95, 0, 0.95].forEach((rz) => {
          const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 4.35, 10), pipeMat);
          drip.rotation.z = Math.PI / 2;
          drip.position.set(0, 0.49, rz);
          zGroup.add(drip);
        });

        // Smart Solenoid Valve with brass flange & blue actuator coil
        const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.38, 12), brassMat);
        valveBody.rotation.z = Math.PI / 2;
        valveBody.position.set(2.58, 0.24, 0);
        zGroup.add(valveBody);
        const valveCoil = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.26, 0.24),
          new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.28, metalness: 0.45 })
        );
        valveCoil.position.set(2.58, 0.42, 0);
        valveCoil.userData.selectableName = 'solenoid_valves';
        zGroup.add(valveCoil);
        const valveIndicatorMat = new THREE.MeshBasicMaterial({ color: '#64748B' });
        const valveLed = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), valveIndicatorMat);
        valveLed.position.set(2.58, 0.6, 0);
        zGroup.add(valveLed);

        // Capacitive soil moisture probe with yellow top housing
        const probeStem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.03), ironMat);
        probeStem.position.set(-1.95, 0.54, -1.25);
        zGroup.add(probeStem);
        const probeCap = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.12, 0.14),
          new THREE.MeshStandardMaterial({ color: '#F2B705', roughness: 0.32, metalness: 0.2 })
        );
        probeCap.position.set(-1.95, 0.85, -1.25);
        probeCap.userData.selectableName = 'sensor_probes';
        zGroup.add(probeCap);

        // Distinct Multi-Part Crop Plants per Zone
        const plantMeshes: THREE.Mesh[] = [];
        for (let r = -1; r <= 1; r++) {
          for (let c = -2; c <= 2; c++) {
            const pMat = new THREE.MeshStandardMaterial({ color: '#2F855A', roughness: 0.78 });
            let plant: THREE.Mesh;
            if (z.id === 'zone-d') {
              // Wheat tall slender stalk cluster
              plant = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 7), pMat);
              plant.position.set(c * 0.82, 0.76, r * 0.95);
            } else if (z.id === 'zone-b') {
              // Lettuce layered rosette
              plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.29, 1), pMat);
              plant.scale.set(1.15, 0.62, 1.15);
              plant.position.set(c * 0.82, 0.58, r * 0.95);
            } else {
              // Tomatoes / Peppers bush + fruit dot
              plant = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), pMat);
              plant.scale.set(0.95, 1.25, 0.95);
              plant.position.set(c * 0.82, 0.72, r * 0.95);
              if ((r + c) % 2 === 0) {
                const fruit = new THREE.Mesh(
                  new THREE.SphereGeometry(0.065, 8, 8),
                  new THREE.MeshStandardMaterial({ color: z.accent, roughness: 0.35 })
                );
                fruit.position.set(0.14, 0.08, 0.14);
                plant.add(fruit);
              }
            }
            plant.castShadow = true;
            zGroup.add(plant);
            plantMeshes.push(plant);
          }
        }

        // Mist / sprinkler droplet array
        const sprayGroup = new THREE.Group();
        const dropMat = new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.75 });
        const dropGeo = new THREE.SphereGeometry(0.052, 6, 6);
        for (let i = 0; i < 24; i++) {
          const drop = new THREE.Mesh(dropGeo, dropMat);
          drop.position.set(
            ((i % 8) - 3.5) * 0.54,
            0.55 + Math.random() * 0.65,
            (Math.floor(i / 8) - 1) * 0.95
          );
          sprayGroup.add(drop);
        }
        sprayGroup.visible = false;
        zGroup.add(sprayGroup);

        const label = createLabelSprite(`${z.name} · ${z.crop}`, '#171717', '#FFFFFF');
        label.position.set(0, 1.52, -1.9);
        label.scale.set(2.15, 0.4, 1);
        zGroup.add(label);

        scene.add(zGroup);
        zoneRigs.push({ id: z.id, soilMat, valveIndicatorMat, sprayGroup, plantMeshes });
      });

      const getScenarioBaseMoisture = (sc: AgricultureConfig['scenario']): Record<string, number> => {
        if (sc === 'drought') return { 'zone-a': 24, 'zone-b': 31, 'zone-c': 28, 'zone-d': 35 };
        if (sc === 'overwatered') return { 'zone-a': 82, 'zone-b': 76, 'zone-c': 88, 'zone-d': 79 };
        if (sc === 'heatwave') return { 'zone-a': 29, 'zone-b': 34, 'zone-c': 26, 'zone-d': 41 };
        return { 'zone-a': 52, 'zone-b': 46, 'zone-c': 58, 'zone-d': 49 };
      };

      const sim = {
        moisture: getScenarioBaseMoisture(configRef.current.scenario),
        valveOpen: { 'zone-a': false, 'zone-b': false, 'zone-c': false, 'zone-d': false } as Record<string, boolean>,
        waterConsumedL: 0,
        traceableEvents: 0,
        lastScenario: configRef.current.scenario,
        lastReport: 0,
      };

      const resetSim = () => {
        sim.moisture = getScenarioBaseMoisture(configRef.current.scenario);
        sim.valveOpen = { 'zone-a': false, 'zone-b': false, 'zone-c': false, 'zone-d': false };
        sim.waterConsumedL = 0;
        sim.traceableEvents = 0;
        callbacksRef.current.onLog('INFO', `Agriculture simulation reset to "${configRef.current.scenario}" scenario.`);
      };
      resetTriggerRef.current = resetSim;

      cameraPresetRef.current = (preset) => {
        camGoal.active = true;
        if (preset === 'iso') {
          camGoal.pos.set(14.5, 10.6, 15.2);
          camGoal.target.set(-0.2, 0.9, 0.4);
        } else if (preset === 'front') {
          camGoal.pos.set(0, 5.8, 19.5);
          camGoal.target.set(0, 1.0, 0.4);
        } else if (preset === 'top') {
          camGoal.pos.set(0, 23, 0.5);
          camGoal.target.set(0, 0, 0.4);
        } else if (preset === 'side') {
          camGoal.pos.set(18, 5.5, 2.2);
          camGoal.target.set(0, 1.0, 0.4);
        } else if (preset === 'zoom2x') {
          const dir = camera.position.clone().sub(controls.target).multiplyScalar(0.5);
          if (dir.length() < 4.0) dir.setLength(4.0);
          camGoal.pos.copy(controls.target).add(dir);
          camGoal.target.copy(controls.target);
        } else {
          camGoal.pos.set(11, 4.2, 7.2);
          camGoal.target.set(7.2, 1.6, 1.2);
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
      const baseTankY = tankGroup.position.y;
      const basePumpY = pumpGroup.position.y;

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
        if (name === 'water_pump' || name === 'iot_gateway') {
          camGoal.pos.set(11, 4.2, 7.2);
          camGoal.target.set(7.2, 1.4, 1.2);
        } else {
          camGoal.pos.set(14.5, 10.6, 15.2);
          camGoal.target.set(-0.2, 0.9, 0.4);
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
          pt.y = 0.09;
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

        anemometer.rotation.y += dt * (configRef.current.scenario === 'heatwave' ? 5.2 : 2.2);

        const cfg = configRef.current;
        if (cfg.scenario !== sim.lastScenario) {
          sim.lastScenario = cfg.scenario;
          sim.moisture = getScenarioBaseMoisture(cfg.scenario);
          callbacksRef.current.onLog('INFO', `Scenario changed to "${cfg.scenario}" — updating root-zone sensors.`);
        }

        const alerts: string[] = [];
        let activeValveCount = 0;

        ZONE_DEFS.forEach((z, idx) => {
          const overrideVal = cfg.soilInputOverride[z.id];
          if (overrideVal !== null && overrideVal !== undefined && statusRef.current !== 'running') {
            sim.moisture[z.id] = overrideVal;
          }

          const currentM = sim.moisture[z.id];
          const vOverride = cfg.valveOverride[z.id] || 'AUTO';
          const prevOpen = sim.valveOpen[z.id];

          let open = prevOpen;
          if (vOverride === 'OPEN') open = true;
          else if (vOverride === 'CLOSED') open = false;
          else if (cfg.autoIrrigation) {
            if (currentM < cfg.moistureThresholdLow) open = true;
            else if (currentM >= cfg.moistureThresholdHigh) open = false;
          } else {
            open = false;
          }

          if (open !== prevOpen && statusRef.current === 'running') {
            sim.traceableEvents += 1;
            callbacksRef.current.onLog(
              'SIM',
              `${z.name} (${currentM.toFixed(1)}%): Valve ${open ? 'OPENED' : 'CLOSED'} (${vOverride === 'AUTO' ? 'auto rule' : 'manual override'})`
            );
          }
          sim.valveOpen[z.id] = open;
          if (open) activeValveCount += 1;

          if (statusRef.current === 'running') {
            const evapRate = cfg.scenario === 'heatwave' ? 1.8 : 0.65;
            const irrRate = open ? cfg.flowRateLpm * 0.48 : 0;
            sim.moisture[z.id] = Math.max(8, Math.min(98, currentM + (irrRate - evapRate) * dt));
            if (open) sim.waterConsumedL += (cfg.flowRateLpm / 60) * dt;
          }

          const rig = zoneRigs[idx];
          const mNorm = (sim.moisture[z.id] - 15) / 75;
          const dryCol = new THREE.Color('#C29B74');
          const wetCol = new THREE.Color('#4A3425');
          rig.soilMat.color.lerpColors(dryCol, wetCol, Math.max(0, Math.min(1, mNorm)));
          rig.valveIndicatorMat.color.set(open ? '#0EA5E9' : '#64748B');
          rig.sprayGroup.visible = open && statusRef.current === 'running';

          if (rig.sprayGroup.visible) {
            rig.sprayGroup.children.forEach((drop, di) => {
              drop.position.y -= dt * 1.45;
              if (drop.position.y < 0.48) drop.position.y = 1.08 + (di % 3) * 0.1;
            });
          }

          const healthyCol = new THREE.Color(z.id === 'zone-d' ? '#B79C35' : '#2F855A');
          const stressedCol = new THREE.Color('#B7791F');
          const plantLerp = sim.moisture[z.id] < cfg.moistureThresholdLow - 8 ? 0.65 : sim.moisture[z.id] > 80 ? 0.35 : 0;
          rig.plantMeshes.forEach((pm) => {
            (pm.material as THREE.MeshStandardMaterial).color.lerpColors(healthyCol, stressedCol, plantLerp);
          });

          if (sim.moisture[z.id] < cfg.moistureThresholdLow) {
            alerts.push(`${z.name} dry (${sim.moisture[z.id].toFixed(0)}%)`);
          } else if (sim.moisture[z.id] > 80) {
            alerts.push(`${z.name} saturated (${sim.moisture[z.id].toFixed(0)}%)`);
          }
        });

        const pumpActive = activeValveCount > 0;
        pumpImpellerLedMat.color.set(pumpActive && statusRef.current === 'running' ? '#0EA5E9' : '#64748B');

        currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7.0, dt);
        tankGroup.position.y = baseTankY + currentExplode * 1.45;
        pumpGroup.position.y = basePumpY + currentExplode * 0.9;

        if (camGoal.active) {
          const damp = 1 - Math.exp(-5.0 * dt);
          camera.position.lerp(camGoal.pos, damp);
          controls.target.lerp(camGoal.target, damp);
          if (camera.position.distanceTo(camGoal.pos) < 0.08) camGoal.active = false;
        }
        controls.update();
        renderer.render(scene, camera);

        if (nowT - sim.lastReport > 280) {
          sim.lastReport = nowT;
          const zones: AgricultureZoneSnapshot[] = ZONE_DEFS.map((z, i) => {
            const m = Number(sim.moisture[z.id].toFixed(1));
            const temp = Number((cfg.ambientTempInput + (i - 1.5) * 0.6 + (cfg.scenario === 'heatwave' ? 6 : 0)).toFixed(1));
            const hum = Number(Math.max(20, Math.min(96, cfg.ambientHumidityInput + (m - 50) * 0.18)).toFixed(1));
            const health: AgricultureZoneSnapshot['health'] =
              temp > 34 ? 'Heat Stress' : m < cfg.moistureThresholdLow ? 'Dry' : m > 80 ? 'Saturated' : 'Optimal';
            return {
              id: z.id,
              name: z.name,
              crop: z.crop,
              moisture: m,
              temperature: temp,
              humidity: hum,
              valveOpen: sim.valveOpen[z.id],
              health,
            };
          });

          callbacksRef.current.onTelemetry({
            zones,
            pumpActive: pumpActive && statusRef.current === 'running',
            totalFlowLpm: pumpActive && statusRef.current === 'running' ? activeValveCount * cfg.flowRateLpm : 0,
            waterConsumedL: Number(sim.waterConsumedL.toFixed(1)),
            gatewayOnline: true,
            activeAlerts: alerts,
            traceableEventCount: sim.traceableEvents,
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
        className="w-full h-full relative select-none overflow-hidden bg-[#DCE7F0]"
        aria-label="Interactive 3D Intelligent IoT Agriculture System Simulation"
      />
    );
  }
);
