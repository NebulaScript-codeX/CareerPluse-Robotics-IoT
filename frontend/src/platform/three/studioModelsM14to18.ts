import * as THREE from 'three';
import type { Studio3DModelId } from '../types/lessonActivities';
import type { ExplorerPartMeta, LiveStudioParams } from './EngineeringExplorer3D';
import {
  makeRoadIntersectionTexture,
  makeTwinDashboardTexture,
  tagPickableMesh,
} from './studioVisuals';
import {
  createRealismKit,
  makeBeveledBoxGeo,
  makeDisplayCanvasTexture,
} from './realismM13to18';

export interface StudioPartHandle {
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
  meshes: THREE.Mesh[];
  meta: ExplorerPartMeta;
}

export interface BuiltStudioModel {
  root: THREE.Group;
  parts: StudioPartHandle[];
  layers: string[];
  defaultCamPos: THREE.Vector3;
  defaultTarget: THREE.Vector3;
  updateLive?: (dt: number, elapsed: number, live: LiveStudioParams) => void;
}

function addPart(
  root: THREE.Group,
  parts: StudioPartHandle[],
  meta: ExplorerPartMeta,
  pos: [number, number, number],
  build: (g: THREE.Group, pushMesh: (m: THREE.Mesh, outline?: boolean) => THREE.Mesh) => void
) {
  const g = new THREE.Group();
  g.name = meta.id;
  g.position.set(pos[0], pos[1], pos[2]);
  const meshes: THREE.Mesh[] = [];
  const pushMesh = (m: THREE.Mesh, outline = false) => {
    m.castShadow = true;
    m.receiveShadow = true;
    tagPickableMesh(m, meta.id, { outline, outlineColor: 0x0f172a, outlineOpacity: 0.22 });
    meshes.push(m);
    g.add(m);
    return m;
  };
  build(g, pushMesh);
  root.add(g);
  parts.push({
    group: g,
    basePos: new THREE.Vector3(...pos),
    explodeVec: new THREE.Vector3(...meta.explodeVec),
    meshes,
    meta,
  });
  return g;
}

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

function bBox(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.04, bev = 0.015) {
  const mesh = new THREE.Mesh(makeBeveledBoxGeo(w, h, d, r, bev), m);
  mesh.position.set(x, y, z);
  return mesh;
}

function cyl(rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 24) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z);
  return mesh;
}

function torus(r: number, tube: number, m: THREE.Material, x = 0, y = 0, z = 0, rotX = 0, rotY = 0) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 30), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, rotY, 0);
  return mesh;
}

function tube(pts: [number, number, number][], radius: number, m: THREE.Material, segs = 18) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8, false), m);
}

function registerTree(partHandle: StudioPartHandle | undefined, rootObj: THREE.Object3D) {
  if (!partHandle) return;
  rootObj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      if (!m.userData.partId) tagPickableMesh(m, partHandle.meta.id);
      if (!partHandle.meshes.includes(m)) partHandle.meshes.push(m);
    }
  });
}

function mkWheelGroup(x: number, y: number, z: number, r: number, w: number, k: ReturnType<typeof createRealismKit>): THREE.Group {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28), k.rubber);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.64, r * 0.64, w * 1.07, 20), k.anodizedSilver);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, w * 1.18, 12), k.brass);
  tire.rotation.z = Math.PI / 2;
  rim.rotation.z = Math.PI / 2;
  hub.rotation.z = Math.PI / 2;
  wg.add(tire, rim, hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(w * 1.1, r * 0.56, r * 0.1), k.anodizedDark);
    sp.position.set(0, Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34);
    sp.rotation.x = -a;
    wg.add(sp);
  }
  return wg;
}

export function buildM14to18StudioModel(id: Studio3DModelId): BuiltStudioModel | null {
  const root = new THREE.Group();
  const parts: StudioPartHandle[] = [];
  const k = createRealismKit(4);

  const greenLed = k.led(0x22c55e, 0.9);
  const skyLed = k.led(0x38bdf8, 0.85);
  const amberLed = k.led(0xf59e0b, 0.72);
  const redLed = k.led(0xef4444, 0.75);

  if (id === 'ros2_robot_stack') {
    const leftWheelRef = mkWheelGroup(-1.02, -0.02, 0, 0.32, 0.2, k);
    const rightWheelRef = mkWheelGroup(1.02, -0.02, 0, 0.32, 0.2, k);

    addPart(root, parts, {
      id: 'chassis_base',
      name: 'Nav2 Differential Chassis',
      layer: 'Mobility',
      functionText: 'Executes /cmd_vel Twist commands and streams dual-wheel encoder odometry on /odom.',
      howItWorks: 'Two brushed/BLDC gearmotors drive independent wheels with 360 PPR quadrature encoders feeding differential-drive kinematics.',
      realWorldApp: 'Hospital delivery carts, warehouse tote movers, and autonomous floor scrubbers.',
      whyUsed: 'Low center-of-gravity anodized base prevents tipping during aggressive emergency stops.',
      specs: '2WD + Caster · 1.2 m/s · 24V LiFePO4',
      explodeVec: [0, -0.52, 0],
    }, [0, 0.34, 0], (g, push) => {
      push(bBox(2.26, 0.22, 1.72, k.carbon, 0, 0, 0, 0.14, 0.02), true);
      push(box(2.34, 0.055, 1.8, k.rubberMatte, 0, -0.09, 0));
      push(box(2.3, 0.045, 1.76, k.safetyYellow, 0, 0.1, 0), true);
      // Corner brass hex standoffs + anchor bolts
      [[-0.86, -0.62], [0.86, -0.62], [-0.86, 0.62], [0.86, 0.62]].forEach(([sx, sz]) => {
        push(cyl(0.052, 0.052, 0.28, k.brass, sx, 0.25, sz, 6));
      });
      // Front status light bar & dual ultrasonic bumper eyes
      push(box(1.36, 0.042, 0.036, skyLed, 0, 0.01, 0.88));
      [-0.32, 0.32].forEach((ux) => {
        const port = cyl(0.068, 0.068, 0.08, k.anodizedSilver, ux, -0.02, 0.89, 18);
        port.rotation.x = Math.PI / 2;
        push(port);
        const core = cyl(0.048, 0.048, 0.088, k.anodizedDark, ux, -0.02, 0.895, 16);
        core.rotation.x = Math.PI / 2;
        push(core);
      });
      // Side hazard safety trim
      [-1.14, 1.14].forEach((hx) => push(box(0.02, 0.045, 1.24, k.hazard, hx, -0.03, 0)));
      // Detailed treaded drive wheels
      g.add(leftWheelRef, rightWheelRef);
      // Rear caster
      push(cyl(0.11, 0.11, 0.08, k.rubberMatte, 0, -0.23, -0.66, 18));
      push(bBox(0.2, 0.12, 0.2, k.brushedSteel, 0, -0.15, -0.66, 0.02, 0.01), true);
    });
    const baseHandle = parts.find((p) => p.meta.id === 'chassis_base');
    registerTree(baseHandle, leftWheelRef);
    registerTree(baseHandle, rightWheelRef);

    addPart(root, parts, {
      id: 'dds_compute',
      name: 'ROS 2 DDS Compute Unit',
      layer: 'Compute',
      functionText: 'Hosts rclcpp/rclpy nodes, robot_state_publisher, Nav2 costmap planners, and TF2 broadcaster.',
      howItWorks: 'Peer-to-peer RTPS/DDS middleware discovers publishers and subscribers automatically over Gigabit Ethernet or Wi-Fi without a central master.',
      realWorldApp: 'Multi-sensor AMRs, orchard harvesters, and research manipulation platforms.',
      whyUsed: 'Eliminates single-point roscore failures and enforces configurable QoS reliability policies.',
      specs: 'ARM64 · ROS 2 Humble · Dual GbE',
      explodeVec: [0, 0.44, 0],
    }, [0, 0.72, 0], (_g, push) => {
      push(bBox(1.66, 0.085, 1.28, k.pcbGreen, 0, -0.09, 0, 0.04, 0.012), true);
      push(bBox(1.42, 0.22, 1.06, k.castIron, 0, 0.04, 0, 0.04, 0.016), true);
      for (let i = -5; i <= 5; i++) push(box(0.036, 0.15, 0.94, k.anodizedDark, i * 0.11, 0.21, 0));
      // Shielded GbE ports + link LEDs
      [-0.24, 0.24].forEach((px) => {
        push(box(0.24, 0.16, 0.22, k.brushedSteel, px, 0.02, -0.56), true);
        push(box(0.05, 0.03, 0.02, greenLed, px - 0.06, 0.08, -0.68));
      });
      // Dual SMA Wi-Fi antennas with brass collars
      [-0.64, 0.64].forEach((ax) => {
        push(cyl(0.02, 0.026, 0.46, k.absBlack, ax, 0.34, -0.46, 10));
        push(cyl(0.038, 0.038, 0.065, k.brass, ax, 0.11, -0.46, 10));
      });
      // Braided umbilical harness down to base deck
      push(tube([[0.58, 0.02, 0.36], [0.72, -0.1, 0.34], [0.68, -0.26, 0.26]], 0.028, k.rubberMatte, 14));
      push(box(0.18, 0.06, 0.12, k.anodizedSilver, 0.62, 0.02, 0.56), true);
    });

    const rotorRef = new THREE.Group();
    addPart(root, parts, {
      id: 'lidar_turret',
      name: '3D Multi-Beam LiDAR',
      layer: 'Perception',
      functionText: 'Streams 360° volumetric PointCloud2 sweeps on /points for AMCL localization & dynamic obstacle avoidance.',
      howItWorks: 'Rotating 16-channel near-IR laser diodes emit pulses and calculate range via time-of-flight (d = c·Δt / 2).',
      realWorldApp: 'Self-driving shuttles, forklift safety zones, and 3D building mapping.',
      whyUsed: 'Detects low pallets, overhangs, and narrow aisle edges missed by single-plane scanners.',
      specs: '16 beams · 50 m range · 10 Hz',
      explodeVec: [0.4, 1.05, 0],
    }, [0.35, 1.18, 0.08], (g, push) => {
      push(cyl(0.4, 0.45, 0.14, k.castIron, 0, -0.14, 0, 32), true);
      push(torus(0.39, 0.026, k.anodizedSilver, 0, -0.07, 0, Math.PI / 2));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        push(cyl(0.02, 0.02, 0.03, k.chrome, Math.cos(a) * 0.36, -0.065, Math.sin(a) * 0.36, 6));
      }
      const shell = cyl(0.35, 0.36, 0.28, k.opticSmoked, 0, 0.09, 0, 32);
      const lensRing = torus(0.356, 0.022, skyLed, 0, 0.09, 0, Math.PI / 2);
      const topCap = cyl(0.34, 0.35, 0.055, k.anodizedSilver, 0, 0.24, 0, 28);
      const eye = box(0.09, 0.12, 0.72, skyLed, 0, 0.09, 0);
      const brassCap = cyl(0.18, 0.18, 0.02, k.brass, 0, 0.275, 0, 20);
      rotorRef.add(shell, lensRing, topCap, eye, brassCap);
      g.add(rotorRef);
    });
    registerTree(parts.find((p) => p.meta.id === 'lidar_turret'), rotorRef);

    addPart(root, parts, {
      id: 'imu_unit',
      name: '9-DOF Tactical IMU',
      layer: 'Perception',
      functionText: 'Publishes 100 Hz quaternion orientation & angular velocity for Extended Kalman Filter fusion.',
      howItWorks: 'MEMS accelerometer, gyroscope, and magnetometer fuse angular rates with gravity/heading vectors to eliminate drift.',
      realWorldApp: 'Drone attitude control, legged robot balance, and GPS-denied tunnel navigation.',
      whyUsed: 'Stabilizes heading estimation whenever rubber tires slip on dusty warehouse epoxy.',
      specs: 'Acc/Gyro/Mag · I2C / SPI · ±0.2° yaw',
      explodeVec: [-0.82, 0.72, 0.42],
    }, [-0.56, 0.98, 0.28], (_g, push) => {
      push(bBox(0.48, 0.09, 0.42, k.pcbBlue, 0, 0, 0, 0.03, 0.01), true);
      push(bBox(0.3, 0.055, 0.26, k.absBlack, 0, 0.07, 0, 0.02, 0.008));
      push(box(0.3, 0.03, 0.03, redLed, 0.16, 0.14, 0));
      push(box(0.03, 0.3, 0.03, greenLed, 0, 0.27, 0));
      push(box(0.03, 0.03, 0.3, skyLed, 0, 0.14, 0.16));
    });

    return {
      root,
      parts,
      layers: ['Mobility', 'Compute', 'Perception'],
      defaultCamPos: new THREE.Vector3(3.65, 2.5, 4.15),
      defaultTarget: new THREE.Vector3(0, 0.76, 0),
      updateLive: (dt) => {
        rotorRef.rotation.y += dt * 3.4;
        leftWheelRef.rotation.x += dt * 1.1;
        rightWheelRef.rotation.x += dt * 1.1;
      },
    };
  }

  if (id === 'urdf_arm_6dof' || id === 'industrial_arm_6dof') {
    const isInd = id === 'industrial_arm_6dof';
    const armPaint = isInd ? k.safetyYellow : k.cabinetDoor;
    const accent = isInd ? k.castIron : k.cobaltBlue;

    let waistRef: THREE.Group | null = null;
    let shoulderRef: THREE.Group | null = null;
    let elbowRef: THREE.Group | null = null;

    addPart(root, parts, {
      id: 'base_link',
      name: 'base_link (Fixed Pedestal)',
      layer: 'Structure',
      functionText: 'Anchors robot world transform and houses J1 harmonic drive waist reducer + holding brake.',
      howItWorks: 'An AC servo drives a zero-backlash flexspline harmonic gear inside the bolted cast base, locking instantly when power drops.',
      realWorldApp: 'Automotive spot-welding lines, CNC machine tending, and heavy palletizing.',
      whyUsed: 'Resists overturning moments during full-speed emergency deceleration.',
      specs: isInd ? '10 kg payload · IP67' : 'URDF root frame · ±180° J1',
      explodeVec: [0, -0.42, 0],
    }, [0, 0.16, 0], (g, push) => {
      push(cyl(0.8, 0.88, 0.22, k.castIron, 0, -0.05, 0, 36), true);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        push(cyl(0.044, 0.044, 0.068, k.chrome, Math.cos(a) * 0.71, 0.09, Math.sin(a) * 0.71, 6));
      }
      waistRef = new THREE.Group();
      const turret = cyl(0.5, 0.57, 0.48, armPaint, 0, 0.29, 0, 32);
      const collar = torus(0.52, 0.036, accent, 0, 0.52, 0, Math.PI / 2);
      const jbox = bBox(0.36, 0.26, 0.28, k.cabinetSlate, -0.56, 0.24, 0, 0.03, 0.012);
      const warn = box(0.024, 0.18, 0.24, k.hazard, -0.75, 0.24, 0);
      const cable = tube([[-0.64, 0.18, 0], [-0.88, 0.12, -0.22], [-0.92, -0.08, -0.44]], 0.04, k.rubberMatte, 14);
      waistRef.add(turret, collar, jbox, warn, cable);
      g.add(waistRef);
    });
    registerTree(parts.find((p) => p.meta.id === 'base_link'), waistRef ?? root);

    const shoulderPart = addPart(root, parts, {
      id: 'shoulder_link',
      name: 'shoulder_link (J2 Pitch)',
      layer: 'Kinematics',
      functionText: 'Articulates primary structural boom using high-torque AC servo with absolute multi-turn encoder.',
      howItWorks: 'Closed-loop FOC servo control reads 23-bit absolute encoders so the arm knows its exact pose immediately after power-up.',
      realWorldApp: 'Pick-and-place packaging, semiconductor wafer transfer, and precision dispensing.',
      whyUsed: 'Rigid ribbed box section cuts tool deflection under heavy palletizing loads.',
      specs: 'Range ±120° · Repeatability ±0.02 mm',
      explodeVec: [0, 0.42, 0],
    }, [0, 0.84, 0], (_g, push) => {
      const drum = cyl(0.28, 0.28, 0.66, k.castIron, 0, 0, 0, 28);
      drum.rotation.z = Math.PI / 2;
      push(drum, true);
      const cap = cyl(0.18, 0.19, 0.72, accent, 0, 0, 0, 22);
      cap.rotation.z = Math.PI / 2;
      push(cap);
      // Ribbed beveled boom casting + side gussets + bolt caps
      push(bBox(0.32, 1.32, 0.36, armPaint, 0, 0.64, 0, 0.05, 0.02), true);
      push(box(0.35, 0.92, 0.06, k.cabinetSlate, 0, 0.62, 0.19), true);
      push(box(0.35, 0.92, 0.06, k.cabinetSlate, 0, 0.62, -0.19), true);
      push(box(0.37, 0.09, 0.41, k.hazard, 0, 0.22, 0));
      // Corrugated cable dress-pack hose
      push(tube([[-0.22, 0.05, -0.1], [-0.3, 0.62, -0.12], [-0.22, 1.24, -0.06]], 0.044, k.rubberMatte, 18));
      const elbowDrum = cyl(0.23, 0.23, 0.56, k.castIron, 0, 1.28, 0, 26);
      elbowDrum.rotation.z = Math.PI / 2;
      push(elbowDrum, true);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const b = cyl(0.022, 0.022, 0.6, k.chrome, 0, Math.cos(a) * 0.16, Math.sin(a) * 0.16, 6);
        b.rotation.z = Math.PI / 2;
        push(b);
      }
    });
    shoulderRef = shoulderPart;

    const wristPart = addPart(root, parts, {
      id: 'wrist_eoat',
      name: isInd ? 'Vacuum Gripper EOAT' : 'tool0 End-Effector',
      layer: 'Tooling',
      functionText: 'Positions ISO 9409 wrist flange and engages pneumatic suction cups with seal-confirm pressure switch.',
      howItWorks: 'Compressed air passes through a Venturi ejector creating −72 kPa vacuum; a digital pressure switch confirms part grip before lifting.',
      realWorldApp: 'Corrugated box palletizing, glass sheet handling, and solar panel assembly.',
      whyUsed: 'Modular quick-change flange allows swapping suction, jaw, or weld tools in seconds.',
      specs: isInd ? '65 N suction · -72 kPa' : 'TCP offset frame · 6-DOF',
      explodeVec: [0.85, 0.85, 0],
    }, [0.58, 2.1, 0.08], (_g, push) => {
      push(bBox(1.08, 0.21, 0.27, armPaint, -0.26, 0, 0, 0.04, 0.016), true);
      push(cyl(0.15, 0.16, 0.34, k.castIron, 0.28, 0, 0, 22), true);
      push(bBox(0.4, 0.16, 0.6, k.anodizedSilver, 0.3, -0.14, 0, 0.03, 0.012), true);
      [-0.2, 0.2].forEach((cz) => {
        push(cyl(0.042, 0.056, 0.1, k.brass, 0.3, -0.26, cz, 12));
        push(cyl(0.062, 0.13, 0.13, k.suctionBlue, 0.3, -0.36, cz, 18));
        push(tube([[0.12, 0.08, cz * 0.5], [0.22, -0.02, cz * 0.8], [0.3, -0.12, cz]], 0.02, k.cyanAccent, 12));
      });
      push(cyl(0.032, 0.032, 0.04, greenLed, 0.5, -0.1, 0, 10));
    });
    elbowRef = wristPart;

    return {
      root,
      parts,
      layers: ['Structure', 'Kinematics', 'Tooling'],
      defaultCamPos: new THREE.Vector3(3.85, 2.7, 4.25),
      defaultTarget: new THREE.Vector3(0.14, 1.16, 0),
      updateLive: (_dt, elapsed) => {
        const s = Math.sin(elapsed * 0.9);
        const c = Math.cos(elapsed * 0.9);
        if (waistRef) waistRef.rotation.y = s * 0.22;
        if (shoulderRef) shoulderRef.rotation.x = s * 0.11;
        if (elbowRef) elbowRef.rotation.z = c * 0.08;
      },
    };
  }

  if (id === 'edge_ai_camera' || id === 'ai_sorting_cell') {
    const rollerRefs: THREE.Mesh[] = [];
    let partARef: THREE.Mesh | null = null;
    let partBRef: THREE.Mesh | null = null;
    const scanRingMat = k.led(0xfef9c3, 0.95);

    addPart(root, parts, {
      id: 'conveyor_deck',
      name: 'Inspection Conveyor Deck',
      layer: 'Mechanics',
      functionText: 'Transports Class-A/B parts smoothly under fixed working-distance optics with encoder sync.',
      howItWorks: 'Variable-speed gearmotor drives a matte elastomer belt while an incremental encoder triggers camera capture at exact part centers.',
      realWorldApp: 'Pharmaceutical blister inspection, fruit grading, and e-commerce parcel sorting.',
      whyUsed: 'Matte dark belt surface maximizes foreground contrast and kills glare reflections.',
      specs: 'Belt 0.45 m/s · 1024 PPR encoder',
      explodeVec: [0, -0.46, 0],
    }, [0, 0.26, 0], (_g, push) => {
      push(bBox(3.64, 0.24, 1.46, k.castIron, 0, 0, 0, 0.04, 0.015), true);
      push(box(3.42, 0.045, 1.12, k.rubberMatte, 0, 0.14, 0));
      [-0.63, 0.63].forEach((rz) => push(box(3.56, 0.095, 0.055, k.anodizedSilver, 0, 0.18, rz), true));
      push(box(3.6, 0.068, 0.024, k.hazard, 0, -0.05, 0.74));
      // Drive motor barrel at rear end
      const mtr = cyl(0.11, 0.11, 0.34, k.cobaltBlue, -1.72, -0.02, -0.84, 18);
      mtr.rotation.x = Math.PI / 2;
      push(mtr, true);
      // End rollers (spin smoothly with belt)
      [-1.74, 1.74].forEach((rx) => {
        const roller = cyl(0.118, 0.118, 1.24, k.brushedSteel, rx, 0, 0, 22);
        roller.rotation.x = Math.PI / 2;
        push(roller);
        rollerRefs.push(roller);
      });
      // Gliding Class-A (red) & Class-B (blue) workpieces
      partARef = push(bBox(0.42, 0.34, 0.42, k.redPaint, -0.7, 0.33, 0, 0.04, 0.015), true);
      partBRef = push(bBox(0.42, 0.34, 0.42, k.bluePaint, 0.65, 0.33, 0, 0.04, 0.015), true);
    });

    addPart(root, parts, {
      id: 'vision_gantry',
      name: 'Stereo Depth Camera & Ring',
      layer: 'Perception',
      functionText: 'Coaxial 5600K LED ring eliminates shadows while dual lenses compute metric Z depth.',
      howItWorks: 'Disparity matching between left and right global-shutter CMOS sensors combines with structured IR speckles for dense depth maps.',
      realWorldApp: 'Bin picking robots, PCB solder defect QA, and automated logistics dimensioning.',
      whyUsed: 'Hardware-controlled illumination stabilizes HSV & neural classification across shifts.',
      specs: '720p @ 60 fps · Global Shutter',
      explodeVec: [0, 0.9, 0],
    }, [0, 1.66, 0], (_g, push) => {
      [-1.16, 1.16].forEach((gx) => {
        push(box(0.12, 1.46, 0.12, k.anodizedSilver, gx, -0.68, -0.58), true);
        push(bBox(0.28, 0.08, 0.28, k.castIron, gx, -1.36, -0.58, 0.02, 0.008), true);
      });
      push(box(2.48, 0.14, 0.16, k.anodizedSilver, 0, 0, -0.58), true);
      push(bBox(1.38, 0.28, 0.46, k.castIron, 0, 0.02, 0, 0.05, 0.015), true);
      [-0.42, 0.42].forEach((lx) => {
        push(cyl(0.135, 0.145, 0.15, k.anodizedDark, lx, -0.14, 0.02, 22));
        push(cyl(0.095, 0.095, 0.17, k.lensBlue, lx, -0.16, 0.02, 22));
      });
      push(cyl(0.07, 0.07, 0.12, k.lensIr, 0, -0.14, 0.02, 18));
      push(torus(0.41, 0.056, scanRingMat, 0, -0.22, 0, Math.PI / 2));
      push(tube([[0.64, 0.02, -0.12], [1.0, -0.16, -0.14], [1.24, -0.54, 0.22]], 0.026, k.rubberMatte, 16));
    });

    addPart(root, parts, {
      id: 'edge_npu',
      name: 'Edge AI NPU Module',
      layer: 'Inference',
      functionText: 'Runs INT8 quantized CNN detectors locally in < 14 ms without cloud latency or bandwidth costs.',
      howItWorks: 'Tensor cores multiply-accumulate quantized 8-bit feature maps directly over MIPI CSI-2 DMA streams for deterministic real-time sorting.',
      realWorldApp: 'Smart factory defect rejection, autonomous checkout kiosks, and traffic ANPR cameras.',
      whyUsed: 'Finned aluminum thermal plate sustains continuous 40 TOPS throughput.',
      specs: '40 TOPS INT8 · 15 W · MIPI CSI',
      explodeVec: [0.85, 0.42, 0.42],
    }, [1.36, 0.96, 0.46], (_g, push) => {
      push(bBox(0.88, 0.22, 0.72, k.castIron, 0, 0, 0, 0.03, 0.012), true);
      for (let i = -3; i <= 3; i++) push(box(0.048, 0.14, 0.58, k.brass, i * 0.1, 0.175, 0));
      push(box(0.11, 0.05, 0.04, greenLed, -0.26, 0.04, 0.37));
      push(box(0.11, 0.05, 0.04, skyLed, -0.1, 0.04, 0.37));
      push(box(0.2, 0.08, 0.18, k.brushedSteel, 0.24, 0.02, 0.37), true);
    });

    return {
      root,
      parts,
      layers: ['Mechanics', 'Perception', 'Inference'],
      defaultCamPos: new THREE.Vector3(3.85, 2.55, 4.35),
      defaultTarget: new THREE.Vector3(0, 0.88, 0),
      updateLive: (dt, elapsed) => {
        rollerRefs.forEach((r) => { r.rotation.z -= dt * 2.2; });
        const span = 2.55;
        if (partARef) {
          partARef.position.x = -1.25 + ((elapsed * 0.42) % span);
        }
        if (partBRef) {
          partBRef.position.x = -1.25 + ((elapsed * 0.42 + span * 0.5) % span);
        }
        // Subtle capture strobe pulse when a workpiece passes under center lens
        const nearA = partARef ? Math.abs(partARef.position.x) < 0.22 : false;
        const nearB = partBRef ? Math.abs(partBRef.position.x) < 0.22 : false;
        scanRingMat.emissiveIntensity = nearA || nearB ? 1.35 : 0.72;
      },
    };
  }

  if (id === 'digital_twin_machine') {
    const rotorRef = new THREE.Group();
    const dashTex = makeTwinDashboardTexture();
    const dashMat = new THREE.MeshStandardMaterial({
      map: dashTex,
      emissive: 0xffffff,
      emissiveMap: dashTex,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.1,
    });

    addPart(root, parts, {
      id: 'turbine_core',
      name: 'Instrumented Turbine Asset',
      layer: 'Physical',
      functionText: 'Primary rotating machine instrumented for live RPM, RMS vibration, load torque, and thermal monitoring.',
      howItWorks: 'Mounted piezo accelerometers and Hall-effect tachometers stream high-frequency waveforms to an edge gateway comparing actual vs modeled residuals.',
      realWorldApp: 'Wind turbines, industrial compressors, and HVAC chillers.',
      whyUsed: 'Provides real-world physical baselines mirrored 1:1 inside the virtual twin.',
      specs: '1800 RPM nominal · ISO 10816',
      explodeVec: [0, -0.28, 0],
    }, [-0.18, 0.64, 0], (g, push) => {
      push(bBox(2.88, 0.22, 1.68, k.castIron, 0, -0.54, 0, 0.04, 0.016), true);
      push(box(2.9, 0.045, 0.025, k.hazard, 0, -0.54, 0.845));
      const stator = cyl(0.58, 0.6, 1.4, k.cabinetSlate, -0.28, 0, 0, 32);
      stator.rotation.z = Math.PI / 2;
      push(stator, true);
      for (let f = -3; f <= 3; f++) {
        push(torus(0.615, 0.028, k.anodizedSilver, -0.28 + f * 0.18, 0, 0, 0, Math.PI / 2));
      }
      push(bBox(0.32, 0.24, 0.32, k.cobaltBlue, -0.28, 0.72, 0, 0.03, 0.012), true);
      push(box(0.08, 0.04, 0.08, greenLed, -0.28, 0.86, 0));
      // Piezo accelerometer brass stud + cable
      push(cyl(0.06, 0.065, 0.09, k.brass, 0.22, 0.62, 0.14, 12));
      push(tube([[0.22, 0.66, 0.14], [0.05, 0.76, 0.26], [-0.14, 0.72, 0.16]], 0.02, k.rubberMatte, 12));

      rotorRef.position.set(0.68, 0, 0);
      const hub = cyl(0.18, 0.2, 0.26, k.chrome, 0, 0, 0, 22);
      hub.rotation.z = Math.PI / 2;
      const cone = cyl(0.1, 0.18, 0.14, k.anodizedDark, 0.18, 0, 0, 20);
      cone.rotation.z = Math.PI / 2;
      rotorRef.add(hub, cone);
      for (let i = 0; i < 8; i++) {
        const b = box(0.055, 0.94, 0.16, k.brass, 0.02, 0, 0);
        b.rotation.x = (i / 8) * Math.PI * 2;
        rotorRef.add(b);
      }
      g.add(rotorRef);
    });
    registerTree(parts.find((p) => p.meta.id === 'turbine_core'), rotorRef);

    addPart(root, parts, {
      id: 'thermal_cam',
      name: 'Radiometric Thermal IR Cam',
      layer: 'Sensors',
      functionText: 'Captures continuous stator & bearing temperature maps to detect cooling blockage before failure.',
      howItWorks: 'An uncooled microbolometer array reads 8–14 µm long-wave infrared radiation through a germanium optical lens to output calibrated °C frames.',
      realWorldApp: 'Switchgear hotspot auditing, refinery kilns, and EV battery pack testing.',
      whyUsed: 'Non-contact optics safely monitor hot spinning assemblies.',
      specs: '−20 to 300 °C · ±1.5% accuracy',
      explodeVec: [0.68, 0.56, 0.72],
    }, [1.06, 0.82, 1.08], (_g, push) => {
      push(cyl(0.044, 0.064, 0.72, k.anodizedSilver, 0, -0.42, 0, 14));
      push(bBox(0.56, 0.38, 0.46, k.castIron, 0, 0, 0, 0.04, 0.015), true);
      push(box(0.52, 0.05, 0.42, k.safetyYellow, 0, 0.21, 0));
      const lens = cyl(0.145, 0.165, 0.17, k.lensThermal, 0, 0, -0.25, 24);
      lens.rotation.x = Math.PI / 2;
      push(lens);
      push(torus(0.155, 0.022, k.brass, 0, 0, -0.31, 0));
    });

    addPart(root, parts, {
      id: 'twin_console',
      name: 'Live State Mirror Console',
      layer: 'Virtual',
      functionText: 'Renders synchronized physical vs predicted KPIs, residual drift alerts, and health indices.',
      howItWorks: 'Consumes signed OPC-UA telemetry packets over mTLS at 50 Hz, plotting actual waveforms against physics-model baselines.',
      realWorldApp: 'SCADA control rooms, predictive maintenance portals, and remote fleet operations.',
      whyUsed: 'Gives operators one clear dashboard linking real machine state to virtual models.',
      specs: 'OPC-UA · 50 Hz sync · mTLS',
      explodeVec: [-0.85, 0.65, -0.58],
    }, [-1.24, 1.32, -0.72], (_g, push) => {
      push(bBox(1.56, 0.94, 0.12, k.castIron, 0, 0, 0, 0.04, 0.015), true);
      push(box(1.42, 0.8, 0.03, dashMat, 0, 0, 0.068));
      push(bBox(0.28, 0.18, 0.16, k.anodizedSilver, 0, -0.54, -0.02, 0.02, 0.01), true);
    });

    return {
      root,
      parts,
      layers: ['Physical', 'Sensors', 'Virtual'],
      defaultCamPos: new THREE.Vector3(3.95, 2.52, 4.35),
      defaultTarget: new THREE.Vector3(0, 0.78, 0),
      updateLive: (dt, _e, live) => {
        const rpmScale = (live.motorRpm ?? 1100) / 1000;
        rotorRef.rotation.x += dt * 4.5 * Math.max(0.2, rpmScale);
      },
    };
  }

  if (id === 'quadcopter_drone') {
    const props = new THREE.Group();
    const uavBodyRef = new THREE.Group();

    addPart(root, parts, {
      id: 'uav_frame',
      name: 'Carbon X-Frame & Autopilot',
      layer: 'Airframe',
      functionText: 'Houses vibration-isolated flight controller, 4S smart LiPo pack, and elevated RTK GPS/compass mast.',
      howItWorks: 'Dual-IMU autopilot executes 400 Hz PID attitude loops, commanding four brushless ESCs based on gyro rates and RTK positioning.',
      realWorldApp: 'Agricultural mapping, solar farm thermal inspection, and search-and-rescue.',
      whyUsed: 'High stiffness-to-weight ratio prevents resonance inside PID attitude loops.',
      specs: '450 mm X-frame · 4S 5200 mAh',
      explodeVec: [0, 0.08, 0],
    }, [0, 0.78, 0], (g, _push) => {
      const a1 = bBox(2.68, 0.095, 0.18, k.carbon, 0, 0, 0, 0.03, 0.01);
      a1.rotation.y = Math.PI / 4;
      const a2 = bBox(2.68, 0.095, 0.18, k.carbon, 0, 0, 0, 0.03, 0.01);
      a2.rotation.y = -Math.PI / 4;
      uavBodyRef.add(a1, a2);
      uavBodyRef.add(bBox(0.84, 0.28, 0.84, k.cobaltBlue, 0, 0.14, 0, 0.08, 0.02));
      uavBodyRef.add(bBox(0.62, 0.08, 0.62, k.safetyYellow, 0, 0.31, 0, 0.05, 0.012));
      // Gimballed camera pod
      uavBodyRef.add(bBox(0.28, 0.22, 0.26, k.castIron, 0, -0.1, 0.44, 0.03, 0.01));
      const cam = cyl(0.082, 0.082, 0.085, k.lensBlue, 0, -0.1, 0.58, 20);
      cam.rotation.x = Math.PI / 2;
      uavBodyRef.add(cam);
      [-0.46, 0.46].forEach((sx) => {
        uavBodyRef.add(box(0.065, 0.4, 0.065, k.carbon, sx, -0.21, 0.26));
        uavBodyRef.add(box(0.065, 0.4, 0.065, k.carbon, sx, -0.21, -0.26));
        const skid = cyl(0.034, 0.034, 1.12, k.rubberMatte, sx, -0.42, 0, 12);
        skid.rotation.x = Math.PI / 2;
        uavBodyRef.add(skid);
      });
      uavBodyRef.add(cyl(0.026, 0.028, 0.4, k.anodizedSilver, 0, 0.52, -0.15, 10));
      uavBodyRef.add(cyl(0.2, 0.2, 0.07, k.cabinetDoor, 0, 0.74, -0.15, 24));
      uavBodyRef.add(torus(0.2, 0.015, k.brass, 0, 0.74, -0.15, Math.PI / 2));
      g.add(uavBodyRef);
    });
    registerTree(parts.find((p) => p.meta.id === 'uav_frame'), uavBodyRef);

    addPart(root, parts, {
      id: 'propulsion',
      name: '4× Brushless Rotors',
      layer: 'Propulsion',
      functionText: 'Counter-rotating CW/CCW motor pairs generate lift, pitch, roll, and reaction-torque yaw.',
      howItWorks: 'Diagonal motor pairs spin in opposite directions so aerodynamic reaction torques cancel in hover; differential RPM produces yaw.',
      realWorldApp: 'Heavy-lift cinematography drones, autonomous delivery UAVs, and indoor inspection cages.',
      whyUsed: 'Instant electronic thrust vectoring replaces fragile mechanical swashplates.',
      specs: '920 KV · 10" carbon props · 24 min',
      explodeVec: [0, 0.78, 0],
    }, [0, 0.94, 0], (g, push) => {
      [[-0.94, -0.94], [0.94, -0.94], [-0.94, 0.94], [0.94, 0.94]].forEach(([ox, oz], idx) => {
        push(cyl(0.16, 0.16, 0.07, k.copper, ox, -0.09, oz, 22), true);
        push(cyl(0.16, 0.16, 0.12, k.anodizedSilver, ox, 0, oz, 22), true);
        push(cyl(0.06, 0.07, 0.09, k.brass, ox, 0.1, oz, 12));
        push(box(0.14, 0.055, 0.09, idx < 2 ? redLed : greenLed, ox, -0.17, oz));
        const rotorHub = new THREE.Group();
        rotorHub.position.set(ox, 0.11, oz);
        const blade = box(1.06, 0.028, 0.11, idx < 2 ? k.safetyYellow : k.carbon, 0, 0, 0);
        blade.rotation.y = idx * 0.8;
        rotorHub.add(blade);
        props.add(rotorHub);
      });
      g.add(props);
    });
    registerTree(parts.find((p) => p.meta.id === 'propulsion'), props);

    addPart(root, parts, {
      id: 'rtk_pad',
      name: 'RTK Landing & Charge Pad',
      layer: 'Ground',
      functionText: 'Provides AprilTag visual alignment and contact-free inductive pad charging after automated patrol.',
      howItWorks: 'RTK corrections reduce GNSS error to < 5 cm while downward vision locks onto the high-contrast "H" fiducial for precision touchdown.',
      realWorldApp: 'Drone-in-a-box security patrols, pipeline monitoring, and port inspections.',
      whyUsed: 'Achieves ±5 cm repeat landing accuracy outdoors without human intervention.',
      specs: '100 W charge · IP65 outdoor',
      explodeVec: [0, -0.58, 0],
    }, [0, 0.06, 0], (_g, push) => {
      push(cyl(1.44, 1.54, 0.12, k.castIron, 0, 0, 0, 8), true);
      const tex = makeDisplayCanvasTexture('H', 'RTK DOCK · IP65', '#151921', '#f8fafc', '#eab308', 4, '100W INDUCTIVE');
      const padDecal = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.9),
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25, roughness: 0.45 })
      );
      padDecal.rotation.x = -Math.PI / 2;
      padDecal.position.y = 0.064;
      push(padDecal);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        push(cyl(0.05, 0.05, 0.04, skyLed, Math.cos(a) * 1.18, 0.075, Math.sin(a) * 1.18, 12));
      }
    });

    return {
      root,
      parts,
      layers: ['Airframe', 'Propulsion', 'Ground'],
      defaultCamPos: new THREE.Vector3(3.65, 2.55, 4.1),
      defaultTarget: new THREE.Vector3(0, 0.72, 0),
      updateLive: (dt, elapsed) => {
        props.children.forEach((c, i) => {
          c.rotation.y += dt * (i % 2 === 0 ? 15 : -15);
        });
        uavBodyRef.position.y = Math.sin(elapsed * 2.2) * 0.025;
        props.position.y = Math.sin(elapsed * 2.2) * 0.025;
      },
    };
  }

  if (id === 'smart_city_block') {
    const roadMat = new THREE.MeshStandardMaterial({ map: makeRoadIntersectionTexture(), roughness: 0.78, metalness: 0.06 });
    const sigR = k.led(0xef4444, 0.22);
    const sigY = k.led(0xf59e0b, 0.22);
    const sigG = k.led(0x22c55e, 1.15);
    const anemoRef = new THREE.Group();

    addPart(root, parts, {
      id: 'road_grid',
      name: 'Urban V2X Intersection',
      layer: 'Infrastructure',
      functionText: '4-way adaptive crossing featuring zebra crosswalks, lane markings, and embedded induction vehicle loops.',
      howItWorks: 'Inductive copper loops buried under asphalt detect vehicle eddy currents and stream real-time queue density to the controller.',
      realWorldApp: 'Adaptive municipal corridors, bus rapid transit priority, and emergency response corridors.',
      whyUsed: 'Feeds real-time lane queue counts directly into the adaptive signal controller.',
      specs: '4-way adaptive · RSU V2X node',
      explodeVec: [0, -0.45, 0],
    }, [0, 0.07, 0], (_g, push) => {
      push(bBox(3.78, 0.14, 3.78, roadMat, 0, 0, 0, 0.04, 0.012), true);
      push(bBox(0.44, 0.56, 0.36, k.cabinetSlate, 1.38, 0.35, -1.38, 0.025, 0.01), true);
      push(box(0.32, 0.28, 0.02, k.ventGrille, 1.38, 0.28, -1.19));
      push(box(0.12, 0.04, 0.03, greenLed, 1.38, 0.52, -1.19));
    });

    addPart(root, parts, {
      id: 'traffic_node',
      name: 'Adaptive Signal Controller',
      layer: 'Control',
      functionText: 'Dynamically adjusts green splits from lane demand and enforces signed ambulance preemption.',
      howItWorks: 'A local PLC/edge controller runs safety-interlocked green-split optimization while rejecting unsigned V2X preemption frames.',
      realWorldApp: 'Smart city traffic management centers and autonomous shuttle corridors.',
      whyUsed: 'Cuts average vehicle idle delay by >45% while clamping hard all-red safety intervals.',
      specs: 'MQTT / V2X · ECDSA auth',
      explodeVec: [0.48, 0.72, 0.48],
    }, [0.92, 0.9, 0.92], (_g, push) => {
      push(cyl(0.08, 0.11, 1.44, k.anodizedSilver, 0, -0.18, 0, 16), true);
      push(bBox(0.44, 0.98, 0.34, k.castIron, 0, 0.68, 0, 0.03, 0.012), true);
      const mkLens = (ly: number, lm: THREE.Material) => {
        const visor = cyl(0.105, 0.105, 0.1, k.absBlack, 0, ly, 0.18, 18);
        visor.rotation.x = Math.PI / 2;
        push(visor);
        const l = cyl(0.085, 0.085, 0.06, lm, 0, ly, 0.175, 18);
        l.rotation.x = Math.PI / 2;
        push(l);
      };
      mkLens(0.94, sigR);
      mkLens(0.68, sigY);
      mkLens(0.42, sigG);
    });

    addPart(root, parts, {
      id: 'solar_mast',
      name: 'Solar Air-Quality & Weather',
      layer: 'Sensing',
      functionText: 'Measures PM2.5, CO₂, wind speed, and ambient temp continuously over off-grid LoRaWAN.',
      howItWorks: 'Laser scattering chambers count airborne PM2.5 particulates while the MPPT-charged LiFePO4 battery sustains multi-day overcast operation.',
      realWorldApp: 'Urban pollution heatmaps, school-zone advisories, and smart street lighting grids.',
      whyUsed: 'Zero AC trenching required across distributed municipal intersections.',
      specs: '15W Solar · LiFePO4 · LoRa',
      explodeVec: [-0.56, 0.78, -0.52],
    }, [-1.0, 0.9, -1.0], (g, push) => {
      push(cyl(0.06, 0.088, 1.56, k.anodizedSilver, 0, -0.15, 0, 16), true);
      push(bBox(0.38, 0.46, 0.28, k.cabinetDoor, 0, 0.05, 0.18, 0.025, 0.01), true);
      const pan = bBox(0.9, 0.05, 0.64, k.solar, 0, 0.56, 0.2, 0.02, 0.008);
      pan.rotation.x = 0.52;
      push(pan, true);
      anemoRef.position.set(0, 0.78, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const arm = box(0.3, 0.02, 0.02, k.chrome, Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
        arm.rotation.y = -a;
        const cup = cyl(0.048, 0.048, 0.07, k.safetyYellow, Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28, 12);
        anemoRef.add(arm, cup);
      }
      g.add(anemoRef);
    });
    registerTree(parts.find((p) => p.meta.id === 'solar_mast'), anemoRef);

    return {
      root,
      parts,
      layers: ['Infrastructure', 'Control', 'Sensing'],
      defaultCamPos: new THREE.Vector3(4.1, 2.95, 4.5),
      defaultTarget: new THREE.Vector3(0, 0.68, 0),
      updateLive: (dt, elapsed) => {
        anemoRef.rotation.y += dt * 3.8;
        const phase = elapsed % 9;
        sigG.emissiveIntensity = phase < 4.5 ? 1.25 : 0.18;
        sigY.emissiveIntensity = phase >= 4.5 && phase < 6.0 ? 1.25 : 0.18;
        sigR.emissiveIntensity = phase >= 6.0 ? 1.25 : 0.18;
      },
    };
  }

  if (id === 'agri_sensor_zone') {
    const anemoRef = new THREE.Group();
    const valveLed = k.led(0x22c55e, 1.0);
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.94, metalness: 0.02 });
    const subSoilMat = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.95, metalness: 0.02 });
    const cropMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72, metalness: 0.04 });

    addPart(root, parts, {
      id: 'soil_bed',
      name: 'Monitored Crop Root Zone',
      layer: 'Field',
      functionText: 'Houses buried capacitive soil probes measuring dielectric VWC without galvanic rust.',
      howItWorks: 'High-frequency oscillation measures the bulk dielectric permittivity of surrounding soil, converting capacitance into volumetric water content (%).',
      realWorldApp: 'Precision vineyards, commercial greenhouses, and automated orchard irrigation.',
      whyUsed: 'Reveals true root-zone stress independent of dry topsoil.',
      specs: '0–100% VWC · ±2% calibrated',
      explodeVec: [0, -0.45, 0],
    }, [0, 0.18, 0], (_g, push) => {
      push(bBox(3.48, 0.22, 2.58, soilMat, 0, 0.05, 0, 0.04, 0.015), true);
      push(box(3.48, 0.12, 2.58, subSoilMat, 0, -0.1, 0));
      for (let i = -1; i <= 1; i++) {
        push(bBox(2.96, 0.18, 0.44, cropMat, 0, 0.25, i * 0.74, 0.06, 0.02), true);
        const line = cyl(0.032, 0.032, 3.0, k.rubberMatte, 0, 0.18, i * 0.74 + 0.25, 10);
        line.rotation.z = Math.PI / 2;
        push(line);
      }
      // Stainless capacitive soil moisture probe + cable
      push(box(0.08, 0.36, 0.03, k.brushedSteel, -0.4, 0.18, 0.74), true);
      push(bBox(0.18, 0.1, 0.14, k.cobaltBlue, -0.4, 0.38, 0.74, 0.02, 0.008), true);
      push(tube([[-0.4, 0.42, 0.74], [-0.55, 0.5, 0.1], [-0.95, 0.8, -0.4]], 0.02, k.rubberMatte, 16));
    });

    addPart(root, parts, {
      id: 'agri_valve',
      name: 'Precision Irrigation Valve',
      layer: 'Actuation',
      functionText: '12V latching brass solenoid valve driven by soil-moisture hysteresis & rain forecast rules.',
      howItWorks: 'A short polarity-reversible DC pulse flips a permanent-magnet plunger open or closed, holding state with zero standby power draw.',
      realWorldApp: 'Solar drip manifolds, livestock troughs, and municipal park irrigation.',
      whyUsed: 'Draws power only during open/close pulses, cutting solar battery size 10×.',
      specs: '12V Latching · 32 L/min · IP68',
      explodeVec: [0.58, 0.65, 0],
    }, [1.08, 0.66, 0], (_g, push) => {
      const pipe = cyl(0.13, 0.13, 1.1, k.copper, 0, -0.1, 0, 22);
      pipe.rotation.z = Math.PI / 2;
      push(pipe, true);
      [-0.5, 0.5].forEach((fx) => {
        const fl = cyl(0.2, 0.2, 0.055, k.brass, fx, -0.1, 0, 20);
        fl.rotation.z = Math.PI / 2;
        push(fl);
      });
      push(bBox(0.44, 0.42, 0.42, k.castIron, 0, 0.22, 0, 0.035, 0.012), true);
      push(bBox(0.36, 0.09, 0.34, k.cobaltBlue, 0, 0.46, 0, 0.025, 0.01), true);
      push(box(0.09, 0.045, 0.04, valveLed, 0.12, 0.34, 0.22));
    });

    addPart(root, parts, {
      id: 'weather_node',
      name: 'Solar Micro-Weather Mast',
      layer: 'Sensing',
      functionText: 'Reports rain probability, wind speed, and canopy temperature over 5 km LoRaWAN links.',
      howItWorks: 'Sub-GHz LoRa chirp spread-spectrum modulation punches telemetry through dense crop foliage at ultra-low power budgets.',
      realWorldApp: 'Frost warning stations, evapotranspiration calculators, and remote watershed monitors.',
      whyUsed: 'Automatically halts scheduled watering prior to rainfall events.',
      specs: 'LoRaWAN · 10W Solar · IP65',
      explodeVec: [-0.62, 0.78, -0.38],
    }, [-1.06, 0.96, -0.58], (g, push) => {
      push(cyl(0.058, 0.078, 1.58, k.anodizedSilver, 0, -0.12, 0, 16), true);
      push(bBox(0.32, 0.38, 0.26, k.cabinetDoor, 0, 0.04, 0.16, 0.025, 0.01), true);
      const pan = bBox(0.86, 0.05, 0.62, k.solar, 0, 0.54, 0.2, 0.02, 0.008);
      pan.rotation.x = 0.5;
      push(pan, true);
      push(cyl(0.018, 0.022, 0.45, k.absBlack, 0.12, 0.85, -0.02, 10));
      anemoRef.position.set(-0.08, 0.74, -0.02);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const arm = box(0.26, 0.018, 0.018, k.chrome, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12);
        arm.rotation.y = -a;
        const cup = cyl(0.042, 0.042, 0.06, k.safetyYellow, Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24, 10);
        anemoRef.add(arm, cup);
      }
      g.add(anemoRef);
    });
    registerTree(parts.find((p) => p.meta.id === 'weather_node'), anemoRef);

    return {
      root,
      parts,
      layers: ['Field', 'Actuation', 'Sensing'],
      defaultCamPos: new THREE.Vector3(3.9, 2.65, 4.35),
      defaultTarget: new THREE.Vector3(0, 0.68, 0),
      updateLive: (dt, elapsed) => {
        anemoRef.rotation.y += dt * 3.1;
        valveLed.emissiveIntensity = 0.65 + Math.sin(elapsed * 2.6) * 0.45;
      },
    };
  }

  return null;
}
