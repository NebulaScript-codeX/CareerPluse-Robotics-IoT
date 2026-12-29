import * as THREE from 'three';
import type { ComponentTypeId } from '../types/platform';
import type { ExplodedPart } from './modelsM34';
import {
  addBeveledBox,
  addBoxM,
  addCableTube,
  addCoolingFins,
  addCylM,
  addDetailedWheel,
  addDisplayPanel,
  addGearDisc,
  addHexBoltRing,
  addLedDot,
  addPinHeader,
  addRj45Port,
  buildDetailedRoboticArm,
  createRealismKit,
  makeDisplayCanvasTexture,
} from './realismM13to18';

interface BuildResult {
  handled: boolean;
  motorRotor?: THREE.Object3D;
  statusLeds: THREE.MeshStandardMaterial[];
  explodedParts: ExplodedPart[];
}

/**
 * Advanced Realistic 3D Engineering Component Builders — Modules 14–18.
 * Every model uses cached procedural PBR materials (brushed aluminum, cast iron,
 * carbon twill, solder-mask PCB, powder-coated enclosures, clearcoated industrial
 * lacquer, optical glass lenses, treaded rubber), fasteners, connectors, cable
 * harnesses, backlit HMI displays, functional rotors, and meaningful exploded layers.
 */
export function buildM14to18Component3D(typeId: ComponentTypeId, root: THREE.Group, maxAniso: number): BuildResult {
  const statusLeds: THREE.MeshStandardMaterial[] = [];
  const explodedParts: ExplodedPart[] = [];
  let motorRotor: THREE.Object3D | undefined;

  const k = createRealismKit(maxAniso);

  switch (typeId) {
    // ═══ MODULE 14: ROS 2 & Robotics Simulation ═══
    case 'ros2_compute_unit': {
      const chassis = new THREE.Group();
      addBeveledBox(chassis, 1.44, 0.22, 1.06, 0, 0.11, 0, k.castIron, 0.04, 0.015);
      // Corner flange mounting ears with socket bolts
      [[-0.72, -0.44], [0.72, -0.44], [-0.72, 0.44], [0.72, 0.44]].forEach(([ex, ez]) => {
        addBoxM(chassis, 0.14, 0.045, 0.16, ex, 0.025, ez, k.anodizedDark);
        addCylM(chassis, 0.024, 0.024, 0.05, ex, 0.05, ez, k.chrome, 6);
      });
      // Front I/O panel: dual GbE RJ45 + USB-C + GPIO header + power barrel
      addBoxM(chassis, 1.38, 0.16, 0.04, 0, 0.12, 0.52, k.anodizedDark);
      addRj45Port(chassis, -0.42, 0.11, 0.55, k.brushedSteel, k.absBlack, k.led(0x22c55e, 1.0));
      addRj45Port(chassis, -0.22, 0.11, 0.55, k.brushedSteel, k.absBlack, k.led(0x38bdf8, 1.0));
      addBoxM(chassis, 0.18, 0.065, 0.09, 0.04, 0.1, 0.55, k.anodizedSilver);
      addBoxM(chassis, 0.18, 0.065, 0.09, 0.26, 0.1, 0.55, k.anodizedSilver);
      addCylM(chassis, 0.036, 0.036, 0.08, 0.52, 0.11, 0.54, k.brass, 12).rotation.x = Math.PI / 2;
      // Gold accent bumper rail
      addBoxM(chassis, 1.4, 0.026, 0.055, 0, 0.22, 0.51, k.brass);
      // Rear dual Wi-Fi SMA antennas
      [-0.5, 0.5].forEach((ax) => {
        addCylM(chassis, 0.032, 0.032, 0.055, ax, 0.16, -0.55, k.brass, 10).rotation.x = Math.PI / 2;
        addCylM(chassis, 0.022, 0.028, 0.44, ax, 0.36, -0.58, k.absBlack, 10);
      });
      addLedDot(chassis, 0.54, 0.22, 0.46, 0x22c55e, k, statusLeds, 0.026);
      addLedDot(chassis, 0.44, 0.22, 0.46, 0x38bdf8, k, statusLeds, 0.024);
      root.add(chassis);

      const topSink = new THREE.Group();
      addCoolingFins(topSink, 11, 1.24, 0.048, 0.15, 0.94, 0.295, k.anodizedDark);
      const tex = makeDisplayCanvasTexture('ROS 2 HOST', 'DDS / HUMBLE', '#0c1624', '#f8fafc', '#38bdf8', maxAniso, 'ARM64 · DUAL GbE');
      addDisplayPanel(topSink, 0.78, 0.4, tex, 0, 0.375, 0, -Math.PI / 2, 0, 0, 0.52);
      addHexBoltRing(topSink, 0.54, 0.23, 4, 0.02, 0.028, k.chrome);
      root.add(topSink);

      explodedParts.push(
        { obj: chassis, rest: chassis.position.clone(), offset: new THREE.Vector3(0, -0.14, 0) },
        { obj: topSink, rest: topSink.position.clone(), offset: new THREE.Vector3(0, 0.46, 0) }
      );
      return { handled: true, statusLeds, explodedParts };
    }

    case 'dds_broker_switch': {
      const body = new THREE.Group();
      addBeveledBox(body, 1.56, 0.22, 0.78, 0, 0.11, 0, k.cabinetSlate, 0.025, 0.01);
      // Rackmount side ears with slotted screws
      [-0.84, 0.84].forEach((ex) => {
        addBoxM(body, 0.12, 0.22, 0.04, ex, 0.11, 0.36, k.anodizedDark);
        addCylM(body, 0.02, 0.02, 0.03, ex, 0.17, 0.385, k.chrome, 6).rotation.x = Math.PI / 2;
        addCylM(body, 0.02, 0.02, 0.03, ex, 0.05, 0.385, k.chrome, 6).rotation.x = Math.PI / 2;
      });
      // Front faceplate + 6 shielded RJ45 Ethernet ports
      addBoxM(body, 1.5, 0.18, 0.03, 0, 0.11, 0.385, k.anodizedDark);
      for (let i = 0; i < 6; i++) {
        const px = -0.57 + i * 0.225;
        const ledCol = i % 2 === 0 ? 0x22c55e : 0xf59e0b;
        const lm = k.led(ledCol, 0.95);
        statusLeds.push(lm);
        addRj45Port(body, px, 0.11, 0.415, k.brushedSteel, k.absBlack, lm);
      }
      // Side cooling vents
      [-0.79, 0.79].forEach((vx) => {
        addBoxM(body, 0.02, 0.14, 0.56, vx, 0.11, -0.02, k.ventGrille);
      });
      root.add(body);

      const lid = new THREE.Group();
      addBoxM(lid, 1.48, 0.03, 0.7, 0, 0.225, -0.01, k.anodizedDark);
      const tex = makeDisplayCanvasTexture('DDS SWITCH', 'QoS MULTICAST', '#0f172a', '#f8fafc', '#eab308', maxAniso, '6× GbE · RTPS');
      addDisplayPanel(lid, 1.02, 0.46, tex, 0, 0.244, -0.02, -Math.PI / 2, 0, 0, 0.48);
      root.add(lid);

      explodedParts.push({ obj: lid, rest: lid.position.clone(), offset: new THREE.Vector3(0, 0.42, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'ros2_lidar_3d': {
      const base = new THREE.Group();
      addCylM(base, 0.4, 0.46, 0.12, 0, 0.06, 0, k.castIron, 32);
      addCylM(base, 0.36, 0.38, 0.08, 0, 0.16, 0, k.anodizedSilver, 32);
      addHexBoltRing(base, 0.41, 0.13, 8, 0.022, 0.03, k.chrome);
      addCoolingFins(base, 8, 0.52, 0.022, 0.09, 0.09, 0.11, k.anodizedDark, -0.38);
      addCableTube(base, [[-0.38, 0.07, 0], [-0.54, 0.06, -0.1], [-0.58, 0.02, -0.24]], 0.024, k.rubberMatte, 14);
      addLedDot(base, 0.34, 0.17, 0.24, 0x38bdf8, k, statusLeds, 0.026);
      root.add(base);

      // Multi-beam spinning optical drum
      const rotor = new THREE.Group();
      rotor.position.set(0, 0.38, 0);
      addCylM(rotor, 0.32, 0.32, 0.32, 0, 0, 0, k.opticSmoked, 32);
      addCylM(rotor, 0.33, 0.33, 0.036, 0, -0.145, 0, k.brass, 32);
      addCylM(rotor, 0.33, 0.33, 0.036, 0, 0.145, 0, k.anodizedSilver, 32);
      const beamBand = addCylM(rotor, 0.324, 0.324, 0.06, 0, 0, 0, k.led(0x38bdf8, 0.65), 32);
      statusLeds.push(beamBand.material as THREE.MeshStandardMaterial);
      // Internal angled laser emitter lenses visible inside groove
      [-0.31, 0.31].forEach((lz) => {
        const lens = addCylM(rotor, 0.055, 0.055, 0.04, 0, 0.02, lz, k.lensBlue, 16);
        lens.rotation.x = Math.PI / 2;
      });
      root.add(rotor);
      motorRotor = rotor;

      const cap = new THREE.Group();
      cap.position.set(0, 0.58, 0);
      addCylM(cap, 0.32, 0.34, 0.07, 0, 0, 0, k.castIron, 32);
      addCylM(cap, 0.2, 0.22, 0.018, 0, 0.042, 0, k.anodizedSilver, 24);
      addHexBoltRing(cap, 0.27, 0.04, 6, 0.018, 0.022, k.chrome);
      root.add(cap);

      explodedParts.push(
        { obj: base, rest: base.position.clone(), offset: new THREE.Vector3(0, -0.2, 0) },
        { obj: rotor, rest: rotor.position.clone(), offset: new THREE.Vector3(0, 0.25, 0) },
        { obj: cap, rest: cap.position.clone(), offset: new THREE.Vector3(0, 0.68, 0) }
      );
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'ros2_urdf_arm': {
      const joints = buildDetailedRoboticArm(root, k, true, statusLeds);
      motorRotor = joints.waist;
      explodedParts.push(
        { obj: joints.shoulder, rest: joints.shoulder.position.clone(), offset: new THREE.Vector3(0, 0.28, 0) },
        { obj: joints.elbow, rest: joints.elbow.position.clone(), offset: new THREE.Vector3(0, 0.32, 0.16) },
        { obj: joints.wrist, rest: joints.wrist.position.clone(), offset: new THREE.Vector3(0, 0.38, 0) }
      );
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'gazebo_sim_beacon': {
      addCylM(root, 0.34, 0.42, 0.1, 0, 0.05, 0, k.castIron, 28);
      addHexBoltRing(root, 0.35, 0.105, 6, 0.02, 0.028, k.chrome);
      addCylM(root, 0.065, 0.08, 0.56, 0, 0.38, 0, k.anodizedSilver, 16);
      // Mounting clamp collar
      addCylM(root, 0.095, 0.095, 0.08, 0, 0.64, 0, k.anodizedDark, 16);
      const panel = new THREE.Group();
      panel.position.set(0, 0.78, 0);
      addBeveledBox(panel, 0.54, 0.54, 0.06, 0, 0, 0, k.cabinetSlate, 0.025, 0.01);
      const tex = makeDisplayCanvasTexture('TF2 / map', 'APRILTAG ID 00', '#f1f5f9', '#0f172a', '#eab308', maxAniso, 'ORIGIN 0,0,0');
      addDisplayPanel(panel, 0.46, 0.46, tex, 0, 0, 0.034, 0, 0, 0, 0.18);
      // Rear label
      addDisplayPanel(panel, 0.46, 0.46, tex, 0, 0, -0.034, 0, Math.PI, 0, 0.18);
      addLedDot(panel, 0, 0.31, 0, 0x38bdf8, k, statusLeds, 0.042);
      root.add(panel);
      explodedParts.push({ obj: panel, rest: panel.position.clone(), offset: new THREE.Vector3(0, 0.38, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'ros2_mobile_base': {
      const lower = new THREE.Group();
      addBeveledBox(lower, 1.36, 0.18, 1.08, 0, 0.21, 0, k.cabinetDoor, 0.09, 0.015);
      addBoxM(lower, 1.4, 0.045, 1.12, 0, 0.15, 0, k.safetyYellow);
      // Front bumper with ultrasonic eyes & LED status bar
      addBoxM(lower, 1.4, 0.055, 0.05, 0, 0.19, 0.55, k.rubberMatte);
      addBoxM(lower, 0.72, 0.032, 0.02, 0, 0.24, 0.55, k.led(0x38bdf8, 0.95));
      [-0.28, 0.28].forEach((ux) => {
        const port = addCylM(lower, 0.045, 0.045, 0.06, ux, 0.21, 0.56, k.anodizedSilver, 16);
        port.rotation.x = Math.PI / 2;
      });
      // Treaded differential drive wheels with machined rims & encoder hubs
      addDetailedWheel(lower, -0.58, 0.22, 0, 0.22, 0.14, k, 'x');
      addDetailedWheel(lower, 0.58, 0.22, 0, 0.22, 0.14, k, 'x');
      // Brass standoffs
      [[-0.4, -0.32], [0.4, -0.32], [-0.4, 0.32], [0.4, 0.32]].forEach(([sx, sz]) => {
        addCylM(lower, 0.03, 0.03, 0.15, sx, 0.37, sz, k.brass, 6);
      });
      addLedDot(lower, -0.45, 0.32, 0.5, 0x22c55e, k, statusLeds, 0.026);
      root.add(lower);

      const deck = new THREE.Group();
      addBeveledBox(deck, 1.0, 0.06, 0.82, 0, 0.45, 0, k.carbon, 0.06, 0.01);
      addBoxM(deck, 0.54, 0.03, 0.4, -0.14, 0.495, 0.1, k.pcbGreen);
      addPinHeader(deck, 5, 2, -0.14, 0.51, 0.26, k.brass, k.absBlack, 0.04);
      root.add(deck);

      const turret = new THREE.Group();
      turret.position.set(0.08, 0.55, -0.1);
      addCylM(turret, 0.19, 0.2, 0.06, 0, -0.04, 0, k.castIron, 24);
      addCylM(turret, 0.175, 0.175, 0.11, 0, 0.04, 0, k.opticSmoked, 24);
      const beam = addBoxM(turret, 0.045, 0.04, 0.36, 0, 0.04, 0, k.led(0x38bdf8, 0.9));
      statusLeds.push(beam.material as THREE.MeshStandardMaterial);
      addCylM(turret, 0.18, 0.18, 0.028, 0, 0.105, 0, k.anodizedSilver, 24);
      root.add(turret);
      motorRotor = turret;

      explodedParts.push(
        { obj: deck, rest: deck.position.clone(), offset: new THREE.Vector3(0, 0.24, 0) },
        { obj: turret, rest: turret.position.clone(), offset: new THREE.Vector3(0, 0.62, 0) }
      );
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'imu_9dof_sensor': {
      const board = new THREE.Group();
      addBeveledBox(board, 0.78, 0.052, 0.62, 0, 0.06, 0, k.pcbBlue, 0.03, 0.008);
      // 4 corner brass mounting pads
      [[-0.31, -0.23], [0.31, -0.23], [-0.31, 0.23], [0.31, 0.23]].forEach(([hx, hz]) => {
        addCylM(board, 0.042, 0.042, 0.062, hx, 0.06, hz, k.brass, 12);
      });
      // Main MEMS QFN IMU package with laser orientation dot
      addBeveledBox(board, 0.26, 0.068, 0.26, 0, 0.12, -0.04, k.absBlack, 0.015, 0.006);
      addCylM(board, 0.022, 0.022, 0.01, -0.08, 0.158, -0.12, k.anodizedSilver, 10);
      // SMD passives & voltage regulator
      addBoxM(board, 0.09, 0.045, 0.07, -0.22, 0.1, 0.04, k.absBlack);
      addBoxM(board, 0.06, 0.032, 0.04, 0.22, 0.095, -0.08, k.copper);
      addPinHeader(board, 8, 1, 0, 0.08, 0.22, k.brass, k.absBlack, 0.06);
      addLedDot(board, -0.22, 0.095, -0.18, 0x22c55e, k, statusLeds, 0.026);
      // Crisp 3D XYZ reference triad arrows
      const triad = new THREE.Group();
      triad.position.set(0.06, 0.18, -0.04);
      addBoxM(triad, 0.22, 0.022, 0.022, 0.11, 0, 0, k.redPaint);
      addCylM(triad, 0, 0.042, 0.08, 0.24, 0, 0, k.redPaint, 10).rotation.z = -Math.PI / 2;
      addBoxM(triad, 0.022, 0.22, 0.022, 0, 0.11, 0, k.led(0x22c55e, 0.5));
      addCylM(triad, 0, 0.042, 0.08, 0, 0.24, 0, k.led(0x22c55e, 0.5), 10);
      addBoxM(triad, 0.022, 0.022, 0.22, 0, 0, 0.11, k.bluePaint);
      addCylM(triad, 0, 0.042, 0.08, 0, 0, 0.24, k.bluePaint, 10).rotation.x = Math.PI / 2;
      board.add(triad);
      root.add(board);

      explodedParts.push({ obj: triad, rest: triad.position.clone(), offset: new THREE.Vector3(0, 0.36, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 15: AI-Powered Robotics ═══
    case 'edge_ai_jetson': {
      const carrier = new THREE.Group();
      addBeveledBox(carrier, 1.46, 0.09, 1.06, 0, 0.06, 0, k.pcbDark, 0.03, 0.01);
      // Carrier I/O shield: GbE + dual USB + barrel jack + 40-pin GPIO
      addRj45Port(carrier, -0.52, 0.17, 0.44, k.brushedSteel, k.absBlack, k.led(0x22c55e, 1.0));
      addBoxM(carrier, 0.22, 0.16, 0.18, -0.22, 0.17, 0.43, k.anodizedSilver);
      addBoxM(carrier, 0.16, 0.12, 0.16, 0.06, 0.15, 0.44, k.anodizedSilver);
      addPinHeader(carrier, 14, 2, 0.12, 0.1, -0.42, k.brass, k.absBlack, 0.046);
      // Standoffs & status LEDs
      [[-0.63, -0.43], [0.63, -0.43], [-0.63, 0.43], [0.63, 0.43]].forEach(([sx, sz]) => {
        addCylM(carrier, 0.034, 0.034, 0.12, sx, 0.06, sz, k.brass, 6);
      });
      addLedDot(carrier, 0.56, 0.125, 0.42, 0x22c55e, k, statusLeds, 0.026);
      addLedDot(carrier, 0.44, 0.125, 0.42, 0xf59e0b, k, statusLeds, 0.024);
      root.add(carrier);

      // Machined finned aluminum thermal heatsink + copper heatpipe + shroud
      const sink = new THREE.Group();
      addBeveledBox(sink, 1.02, 0.1, 0.88, 0, 0.19, 0, k.castIron, 0.025, 0.008);
      addCoolingFins(sink, 10, 0.9, 0.038, 0.2, 0.84, 0.31, k.anodizedDark);
      addCylM(sink, 0.026, 0.026, 0.92, -0.4, 0.22, 0.2, k.copper, 12).rotation.z = Math.PI / 2;
      addHexBoltRing(sink, 0.42, 0.415, 4, 0.02, 0.025, k.chrome);
      root.add(sink);

      // Spinning axial cooling fan
      const fan = new THREE.Group();
      fan.position.set(0, 0.43, 0);
      addCylM(fan, 0.11, 0.11, 0.055, 0, 0, 0, k.castIron, 18);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const blade = addBoxM(fan, 0.24, 0.016, 0.072, Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16, k.brass);
        blade.rotation.y = -a;
        blade.rotation.x = 0.28;
      }
      root.add(fan);
      motorRotor = fan;

      // Protective fan guard ring
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.018, 10, 32), k.anodizedSilver);
      guard.rotation.x = Math.PI / 2;
      guard.position.set(0, 0.44, 0);
      sink.add(guard);

      explodedParts.push(
        { obj: carrier, rest: carrier.position.clone(), offset: new THREE.Vector3(0, -0.2, 0) },
        { obj: sink, rest: sink.position.clone(), offset: new THREE.Vector3(0, 0.22, 0) },
        { obj: fan, rest: fan.position.clone(), offset: new THREE.Vector3(0, 0.56, 0) }
      );
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'stereo_depth_camera': {
      // Machined tripod mount pedestal
      addCylM(root, 0.15, 0.22, 0.08, 0, 0.04, 0, k.castIron, 24);
      addCylM(root, 0.09, 0.11, 0.14, 0, 0.13, 0, k.anodizedDark, 16);

      const bar = new THREE.Group();
      bar.position.set(0, 0.29, 0);
      addBeveledBox(bar, 1.46, 0.26, 0.34, 0, 0, 0, k.anodizedSilver, 0.06, 0.018);
      addCoolingFins(bar, 9, 1.0, 0.032, 0.05, 0.28, 0.145, k.anodizedDark);
      // Smoked optical front visor
      addBeveledBox(bar, 1.38, 0.2, 0.048, 0, 0, 0.16, k.opticSmoked, 0.04, 0.008);
      // Left & right global-shutter AR-coated stereo lenses
      [-0.46, 0.46].forEach((lx) => {
        const ring = addCylM(bar, 0.098, 0.104, 0.08, lx, 0, 0.185, k.anodizedDark, 24);
        ring.rotation.x = Math.PI / 2;
        const barrel = addCylM(bar, 0.082, 0.082, 0.09, lx, 0, 0.19, k.chrome, 24);
        barrel.rotation.x = Math.PI / 2;
        const glass = addCylM(bar, 0.068, 0.068, 0.095, lx, 0, 0.196, k.lensBlue, 24);
        glass.rotation.x = Math.PI / 2;
      });
      // Center IR structured-light projector
      const irRing = addCylM(bar, 0.055, 0.058, 0.06, 0, 0, 0.188, k.castIron, 18);
      irRing.rotation.x = Math.PI / 2;
      const irGlass = addCylM(bar, 0.04, 0.04, 0.07, 0, 0, 0.192, k.lensIr, 16);
      irGlass.rotation.x = Math.PI / 2;
      // Rear USB-C cable
      addCableTube(bar, [[-0.36, 0, -0.17], [-0.46, -0.1, -0.26], [-0.48, -0.26, -0.22]], 0.022, k.rubberMatte, 12);
      addLedDot(bar, -0.22, 0.06, 0.19, 0x22c55e, k, statusLeds, 0.022);
      root.add(bar);

      explodedParts.push({ obj: bar, rest: bar.position.clone(), offset: new THREE.Vector3(0, 0.34, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'vision_ring_light': {
      addBeveledBox(root, 0.34, 0.055, 0.34, -0.36, 0.028, -0.22, k.castIron, 0.02, 0.008);
      addHexBoltRing(root, 0.14, 0.06, 4, 0.018, 0.022, k.chrome, -0.36, -0.22);
      addCylM(root, 0.055, 0.072, 0.54, -0.36, 0.31, -0.22, k.anodizedDark, 16);
      addBeveledBox(root, 0.44, 0.06, 0.1, -0.18, 0.56, -0.12, k.anodizedSilver, 0.015, 0.008);
      const head = new THREE.Group();
      head.position.set(0, 0.56, 0.04);
      // Machined aluminum outer housing + diffuser ring
      const housing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.072, 18, 40), k.anodizedDark);
      housing.rotation.x = Math.PI / 2;
      housing.position.y = 0.015;
      head.add(housing);
      const ledMat = k.led(0xfefce8, 1.05);
      statusLeds.push(ledMat);
      const diffuser = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 16, 40), ledMat);
      diffuser.rotation.x = Math.PI / 2;
      diffuser.position.y = -0.028;
      head.add(diffuser);
      addCableTube(root, [[-0.36, 0.56, -0.18], [-0.46, 0.4, -0.26], [-0.42, 0.08, -0.28]], 0.018, k.rubberMatte, 14);
      root.add(head);

      explodedParts.push({ obj: head, rest: head.position.clone(), offset: new THREE.Vector3(0, 0.36, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'ai_sorting_bin': {
      // Heavy industrial ESD tote bin with ribbed sidewalls & chamfered lip
      addBeveledBox(root, 1.0, 0.065, 0.88, 0, 0.032, 0, k.castIron, 0.03, 0.008);
      addBoxM(root, 0.98, 0.48, 0.055, 0, 0.27, -0.41, k.cobaltBlue);
      addBoxM(root, 0.98, 0.48, 0.055, 0, 0.27, 0.41, k.cobaltBlue);
      addBoxM(root, 0.055, 0.48, 0.88, -0.46, 0.27, 0, k.cobaltBlue);
      addBoxM(root, 0.055, 0.48, 0.88, 0.46, 0.27, 0, k.cobaltBlue);
      // Structural stiffening ribs
      [-0.28, 0, 0.28].forEach((rx) => {
        addBoxM(root, 0.035, 0.38, 0.025, rx, 0.26, 0.445, k.anodizedDark);
        addBoxM(root, 0.035, 0.38, 0.025, rx, 0.26, -0.445, k.anodizedDark);
      });
      // Safety rim & front card slot label
      addBoxM(root, 1.04, 0.045, 0.08, 0, 0.51, 0.41, k.safetyYellow);
      addBoxM(root, 1.04, 0.045, 0.08, 0, 0.51, -0.41, k.anodizedDark);
      const tex = makeDisplayCanvasTexture('BIN A', 'SORTED PARTS', '#0f172a', '#f8fafc', '#38bdf8', maxAniso);
      addDisplayPanel(root, 0.54, 0.24, tex, 0, 0.28, 0.445, 0, 0, 0, 0.28);
      addLedDot(root, 0.38, 0.56, 0.41, 0x22c55e, k, statusLeds, 0.028);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'smart_camera_sensor': {
      addBeveledBox(root, 0.34, 0.06, 0.34, 0, 0.03, 0, k.castIron, 0.02, 0.008);
      addHexBoltRing(root, 0.14, 0.065, 4, 0.016, 0.02, k.chrome);
      const body = new THREE.Group();
      body.position.set(0, 0.27, 0);
      addBeveledBox(body, 0.62, 0.38, 0.5, 0, 0, 0, k.safetyYellow, 0.04, 0.015);
      addBeveledBox(body, 0.56, 0.32, 0.05, 0, 0, 0.24, k.anodizedDark, 0.03, 0.008);
      addCoolingFins(body, 5, 0.42, 0.032, 0.04, 0.42, 0.21, k.castIron);
      // C-mount lens barrel with knurled focus ring & AR glass
      const barrel = addCylM(body, 0.155, 0.175, 0.24, 0, 0, 0.32, k.castIron, 24);
      barrel.rotation.x = Math.PI / 2;
      const focusRing = addCylM(body, 0.165, 0.165, 0.06, 0, 0, 0.36, k.anodizedSilver, 24);
      focusRing.rotation.x = Math.PI / 2;
      const glass = addCylM(body, 0.115, 0.115, 0.05, 0, 0, 0.435, k.lensBlue, 24);
      glass.rotation.x = Math.PI / 2;
      // Built-in ring LEDs
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addLedDot(body, Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.268, 0xfef3c7, k, statusLeds, 0.018);
      }
      // Rear M12 industrial connector
      addCylM(body, 0.048, 0.048, 0.1, 0, 0, -0.29, k.brass, 12).rotation.x = Math.PI / 2;
      root.add(body);

      explodedParts.push({ obj: body, rest: body.position.clone(), offset: new THREE.Vector3(0, 0.26, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'object_token_red': {
      addBeveledBox(root, 0.46, 0.44, 0.46, 0, 0.22, 0, k.redPaint, 0.04, 0.015);
      const tex = makeDisplayCanvasTexture('CLASS A', 'RED TOKEN', '#7f1d1d', '#fef2f2', '#facc15', maxAniso);
      addDisplayPanel(root, 0.32, 0.2, tex, 0, 0.444, 0, -Math.PI / 2, 0, 0, 0.2);
      return { handled: true, statusLeds, explodedParts };
    }
    case 'object_token_blue': {
      addBeveledBox(root, 0.46, 0.44, 0.46, 0, 0.22, 0, k.bluePaint, 0.04, 0.015);
      const tex = makeDisplayCanvasTexture('CLASS B', 'BLUE TOKEN', '#1e3a8a', '#eff6ff', '#38bdf8', maxAniso);
      addDisplayPanel(root, 0.32, 0.2, tex, 0, 0.444, 0, -Math.PI / 2, 0, 0, 0.2);
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 16: Industrial Robotics ═══
    case 'industrial_arm_6axis': {
      const joints = buildDetailedRoboticArm(root, k, false, statusLeds);
      motorRotor = joints.waist;
      explodedParts.push(
        { obj: joints.shoulder, rest: joints.shoulder.position.clone(), offset: new THREE.Vector3(0, 0.28, 0) },
        { obj: joints.elbow, rest: joints.elbow.position.clone(), offset: new THREE.Vector3(0, 0.32, 0.16) },
        { obj: joints.wrist, rest: joints.wrist.position.clone(), offset: new THREE.Vector3(0, 0.38, 0) }
      );
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'vacuum_gripper_tool': {
      const manifold = new THREE.Group();
      addBeveledBox(manifold, 0.72, 0.11, 0.72, 0, 0.33, 0, k.anodizedSilver, 0.03, 0.012);
      addCylM(manifold, 0.13, 0.14, 0.14, 0, 0.45, 0, k.castIron, 20);
      addHexBoltRing(manifold, 0.11, 0.525, 6, 0.014, 0.018, k.chrome);
      // Pneumatic blue air tubes
      [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([cx, cz]) => {
        addCableTube(manifold, [[0, 0.44, 0], [cx * 0.6, 0.46, cz * 0.6], [cx, 0.39, cz]], 0.016, k.cyanAccent, 12);
      });
      addLedDot(manifold, 0.26, 0.4, 0.26, 0x38bdf8, k, statusLeds, 0.026);
      root.add(manifold);

      const cups = new THREE.Group();
      [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([cx, cz]) => {
        addCylM(cups, 0.044, 0.044, 0.08, cx, 0.24, cz, k.brass, 12);
        addCylM(cups, 0.055, 0.088, 0.06, cx, 0.17, cz, k.suctionBlue, 18);
        addCylM(cups, 0.068, 0.11, 0.1, cx, 0.1, cz, k.suctionBlue, 20);
        addCylM(cups, 0.112, 0.116, 0.02, cx, 0.05, cz, k.anodizedDark, 20);
      });
      root.add(cups);

      explodedParts.push({ obj: cups, rest: cups.position.clone(), offset: new THREE.Vector3(0, -0.28, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'robot_controller_cab': {
      const cab = new THREE.Group();
      // Heavy steel plinth + hazard toe-kick
      addBoxM(cab, 1.18, 0.09, 0.86, 0, 0.045, 0, k.castIron);
      addBoxM(cab, 1.19, 0.04, 0.02, 0, 0.05, 0.435, k.hazard);
      // Main powder-coated enclosure
      addBeveledBox(cab, 1.14, 1.4, 0.8, 0, 0.78, 0, k.cabinetSlate, 0.025, 0.012);
      // Recessed side louver vents
      [-0.58, 0.58].forEach((vx) => addBoxM(cab, 0.022, 0.7, 0.56, vx, 0.65, 0, k.ventGrille));
      // Three-color stack signal tower on roof
      addCylM(cab, 0.045, 0.055, 0.14, 0.36, 1.54, 0.18, k.castIron, 14);
      const rM = k.led(0xef4444, 0.35);
      const yM = k.led(0xf59e0b, 0.55);
      const gM = k.led(0x22c55e, 1.0);
      statusLeds.push(gM, yM);
      addCylM(cab, 0.048, 0.048, 0.09, 0.36, 1.65, 0.18, gM, 16);
      addCylM(cab, 0.048, 0.048, 0.09, 0.36, 1.74, 0.18, yM, 16);
      addCylM(cab, 0.048, 0.048, 0.09, 0.36, 1.83, 0.18, rM, 16);
      root.add(cab);

      const door = new THREE.Group();
      addBeveledBox(door, 1.04, 1.28, 0.05, 0, 0.78, 0.41, k.cabinetDoor, 0.02, 0.008);
      const hmiTex = makeDisplayCanvasTexture('RC-600 CTRL', 'CAT 3 / PL d', '#0d1522', '#f8fafc', '#eab308', maxAniso, 'SERVO READY · 400V');
      addDisplayPanel(door, 0.7, 0.36, hmiTex, 0, 1.12, 0.442, 0, 0, 0, 0.62);
      // Key lock handle + main rotary disconnect switch
      addBeveledBox(door, 0.08, 0.24, 0.05, 0.4, 0.74, 0.44, k.castIron, 0.015, 0.006);
      addCylM(door, 0.06, 0.065, 0.05, -0.34, 0.62, 0.44, k.redPaint, 16).rotation.x = Math.PI / 2;
      addBoxM(door, 0.14, 0.035, 0.035, -0.34, 0.62, 0.47, k.safetyYellow);
      addLedDot(door, -0.32, 1.35, 0.442, 0x22c55e, k, statusLeds, 0.026);
      addLedDot(door, -0.21, 1.35, 0.442, 0xf59e0b, k, statusLeds, 0.024);
      root.add(door);

      explodedParts.push({ obj: door, rest: door.position.clone(), offset: new THREE.Vector3(0, 0, 0.48) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'safety_light_curtain': {
      [-0.5, 0.5].forEach((px) => {
        // Bolted footplate
        addBoxM(root, 0.24, 0.04, 0.24, px, 0.02, 0, k.castIron);
        addHexBoltRing(root, 0.09, 0.045, 4, 0.014, 0.018, k.chrome, px, 0);
        // Extruded safety-yellow aluminum column
        addBeveledBox(root, 0.14, 1.28, 0.14, px, 0.68, 0, k.safetyYellow, 0.02, 0.008);
        addBoxM(root, 0.065, 1.12, 0.036, px, 0.68, 0.065, k.opticSmoked);
        // M12 bottom pigtail connector
        addCylM(root, 0.032, 0.032, 0.09, px, 0.09, -0.1, k.brass, 10).rotation.x = Math.PI / 2;
        addLedDot(root, px, 1.36, 0, 0x22c55e, k, statusLeds, 0.032);
      });
      // Active red safety IR beam array
      const beamMat = k.led(0xef4444, 0.85);
      statusLeds.push(beamMat);
      for (let i = 0; i < 6; i++) {
        addCylM(root, 0.009, 0.009, 0.88, 0, 0.22 + i * 0.18, 0, beamMat, 8).rotation.z = Math.PI / 2;
      }
      return { handled: true, statusLeds, explodedParts };
    }

    case 'estop_pedestal': {
      addBeveledBox(root, 0.48, 0.075, 0.48, 0, 0.038, 0, k.castIron, 0.025, 0.01);
      addHexBoltRing(root, 0.18, 0.082, 4, 0.018, 0.025, k.chrome);
      addCylM(root, 0.058, 0.068, 0.82, 0, 0.48, 0, k.cabinetSlate, 18);
      addCylM(root, 0.085, 0.095, 0.06, 0, 0.88, 0, k.anodizedDark, 16);
      const boxHead = new THREE.Group();
      boxHead.position.set(0, 1.0, 0);
      addBeveledBox(boxHead, 0.36, 0.28, 0.34, 0, 0, 0, k.safetyYellow, 0.028, 0.012);
      // Protective collar shroud
      addCylM(boxHead, 0.135, 0.145, 0.06, 0, 0.16, 0, k.anodizedDark, 24);
      // Iconic mushroom E-stop actuator
      addCylM(boxHead, 0.062, 0.062, 0.08, 0, 0.18, 0, k.anodizedDark, 18);
      addCylM(boxHead, 0.118, 0.085, 0.075, 0, 0.235, 0, k.redPaint, 28);
      const tex = makeDisplayCanvasTexture('E-STOP', 'PUSH TO LOCK', '#7f1d1d', '#fef2f2', '#facc15', maxAniso);
      addDisplayPanel(boxHead, 0.28, 0.14, tex, 0, 0.01, 0.176, 0, 0, 0, 0.15);
      addLedDot(boxHead, 0.12, 0.09, 0.174, 0xef4444, k, statusLeds, 0.022);
      root.add(boxHead);
      explodedParts.push({ obj: boxHead, rest: boxHead.position.clone(), offset: new THREE.Vector3(0, 0.28, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'safety_fence_panel': {
      [-0.84, 0.84].forEach((px) => {
        addBoxM(root, 0.11, 1.48, 0.11, px, 0.74, 0, k.safetyYellow);
        addBoxM(root, 0.22, 0.04, 0.22, px, 0.02, 0, k.castIron);
        addHexBoltRing(root, 0.08, 0.045, 4, 0.014, 0.018, k.chrome, px, 0);
        addBoxM(root, 0.13, 0.04, 0.13, px, 1.49, 0, k.anodizedDark);
      });
      addBoxM(root, 1.72, 0.075, 0.065, 0, 1.41, 0, k.anodizedDark);
      addBoxM(root, 1.72, 0.075, 0.065, 0, 0.18, 0, k.anodizedDark);
      addBoxM(root, 1.62, 0.055, 0.025, 0, 0.22, 0.036, k.hazard);
      for (let i = -3; i <= 3; i++) addBoxM(root, 0.022, 1.2, 0.022, i * 0.22, 0.8, 0, k.brushedSteel);
      for (let j = 0; j < 4; j++) addBoxM(root, 1.62, 0.022, 0.022, 0, 0.38 + j * 0.28, 0, k.brushedSteel);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'pallet_workcell_table': {
      [[-0.7, -0.46], [0.7, -0.46], [-0.7, 0.46], [0.7, 0.46]].forEach(([lx, lz]) => {
        addBoxM(root, 0.095, 0.56, 0.095, lx, 0.28, lz, k.anodizedDark);
        addCylM(root, 0.065, 0.075, 0.04, lx, 0.02, lz, k.rubberMatte, 12);
      });
      // Lower cross stretchers
      addBoxM(root, 1.38, 0.06, 0.06, 0, 0.16, -0.46, k.castIron);
      addBoxM(root, 1.38, 0.06, 0.06, 0, 0.16, 0.46, k.castIron);
      addBoxM(root, 1.6, 0.08, 1.14, 0, 0.6, 0, k.anodizedSilver);
      addBoxM(root, 1.62, 0.035, 0.02, 0, 0.59, 0.575, k.hazard);
      // 3×3 machined fixture pallet grid
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          addBeveledBox(root, 0.38, 0.026, 0.28, c * 0.44, 0.655, r * 0.31, k.cabinetSlate, 0.012, 0.005);
        }
      }
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 17: Digital Twin Engineering ═══
    case 'dt_sync_gateway': {
      const box = new THREE.Group();
      addBeveledBox(box, 1.38, 0.3, 0.96, 0, 0.15, 0, k.castIron, 0.035, 0.012);
      addCoolingFins(box, 10, 1.16, 0.03, 0.2, 0.08, 0.16, k.anodizedDark, -0.5);
      addRj45Port(box, -0.36, 0.14, 0.49, k.brushedSteel, k.absBlack, k.led(0x38bdf8, 1.0));
      addRj45Port(box, -0.16, 0.14, 0.49, k.brushedSteel, k.absBlack, k.led(0x22c55e, 1.0));
      addLedDot(box, 0.48, 0.2, 0.48, 0x38bdf8, k, statusLeds, 0.028);
      addLedDot(box, 0.36, 0.2, 0.48, 0x22c55e, k, statusLeds, 0.026);
      root.add(box);

      const cap = new THREE.Group();
      addBeveledBox(cap, 1.3, 0.055, 0.88, 0, 0.325, 0, k.cyanAccent, 0.025, 0.008);
      const tex = makeDisplayCanvasTexture('DT SYNC GW', 'OPC-UA · 50 Hz', '#0c1522', '#e0f2fe', '#38bdf8', maxAniso, 'mTLS ENCRYPTED');
      addDisplayPanel(cap, 0.98, 0.48, tex, 0, 0.356, 0, -Math.PI / 2, 0, 0, 0.62);
      root.add(cap);

      explodedParts.push({ obj: cap, rest: cap.position.clone(), offset: new THREE.Vector3(0, 0.4, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'dt_turbine_asset': {
      const skid = new THREE.Group();
      addBeveledBox(skid, 1.6, 0.14, 1.1, 0, 0.07, 0, k.castIron, 0.03, 0.012);
      addBoxM(skid, 1.62, 0.032, 0.02, 0, 0.07, 0.555, k.hazard);
      addHexBoltRing(skid, 0.52, 0.148, 6, 0.022, 0.028, k.chrome);
      // Stator casing with bolted mounting feet & radial cooling fins
      addBoxM(skid, 0.86, 0.2, 0.56, -0.1, 0.22, 0, k.anodizedDark);
      const housing = addCylM(skid, 0.38, 0.4, 0.84, -0.1, 0.54, 0, k.cabinetSlate, 28);
      housing.rotation.z = Math.PI / 2;
      for (let i = -3; i <= 3; i++) {
        const fin = addCylM(skid, 0.445, 0.445, 0.028, -0.1 + i * 0.115, 0.54, 0, k.anodizedSilver, 28);
        fin.rotation.z = Math.PI / 2;
      }
      // Top junction box + vibration piezo accelerometer
      addBeveledBox(skid, 0.28, 0.2, 0.28, -0.1, 1.0, 0, k.cobaltBlue, 0.02, 0.008);
      addCylM(skid, 0.048, 0.056, 0.08, 0.18, 0.94, 0.1, k.brass, 12);
      addCableTube(skid, [[0.18, 0.96, 0.1], [0.06, 1.04, 0.24], [-0.1, 1.0, 0.16]], 0.016, k.rubberMatte, 12);
      addLedDot(skid, 0.62, 0.16, 0.44, 0x22c55e, k, statusLeds, 0.028);
      root.add(skid);

      // Rotating precision turbine impeller assembly (spins around X axis!)
      const rotor = new THREE.Group();
      rotor.position.set(0.42, 0.54, 0);
      addCylM(rotor, 0.12, 0.14, 0.26, 0.02, 0, 0, k.chrome, 20).rotation.z = Math.PI / 2;
      addCylM(rotor, 0.08, 0.12, 0.08, 0.17, 0, 0, k.anodizedDark, 18).rotation.z = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const blade = addBoxM(rotor, 0.045, 0.54, 0.11, 0.08, 0, 0, k.brass);
        blade.rotation.x = (i / 8) * Math.PI * 2;
      }
      root.add(rotor);
      motorRotor = rotor;

      explodedParts.push({ obj: rotor, rest: rotor.position.clone(), offset: new THREE.Vector3(0.46, 0, 0) });
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'dt_cnc_spindle': {
      addBeveledBox(root, 0.9, 0.14, 0.9, 0, 0.07, 0, k.castIron, 0.03, 0.01);
      addHexBoltRing(root, 0.36, 0.148, 4, 0.022, 0.028, k.chrome);
      addCylM(root, 0.24, 0.29, 0.72, 0, 0.5, 0, k.anodizedSilver, 28);
      // Cooling jacket rings
      [0.34, 0.48, 0.62].forEach((ry) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.022, 10, 28), k.anodizedDark);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ry;
        root.add(ring);
      });
      addCylM(root, 0.26, 0.26, 0.075, 0, 0.84, 0, k.safetyYellow, 28);
      // Air coolant nozzle
      addCableTube(root, [[0.24, 0.58, 0.12], [0.34, 0.76, 0.16], [0.16, 1.0, 0.12]], 0.018, k.cyanAccent, 14);

      const tip = new THREE.Group();
      tip.position.set(0, 0.96, 0);
      addCylM(tip, 0.095, 0.165, 0.18, 0, 0, 0, k.chrome, 20);
      addCylM(tip, 0.068, 0.068, 0.05, 0, 0.11, 0, k.brass, 6); // ER collet nut
      addCylM(tip, 0.028, 0.028, 0.24, 0, 0.22, 0, k.anodizedDark, 12); // end mill bit
      root.add(tip);
      motorRotor = tip;
      addLedDot(root, 0.32, 0.18, 0.32, 0x38bdf8, k, statusLeds, 0.026);
      explodedParts.push({ obj: tip, rest: tip.position.clone(), offset: new THREE.Vector3(0, 0.38, 0) });
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'dt_thermal_camera': {
      addCylM(root, 0.14, 0.2, 0.08, 0, 0.04, 0, k.castIron, 20);
      addCylM(root, 0.06, 0.08, 0.18, 0, 0.16, 0, k.anodizedDark, 14);
      const body = new THREE.Group();
      body.position.set(0, 0.39, 0);
      addBeveledBox(body, 0.76, 0.38, 0.54, 0, 0, 0, k.castIron, 0.04, 0.015);
      addBoxM(body, 0.72, 0.055, 0.5, 0, 0.21, 0, k.safetyYellow);
      addCoolingFins(body, 7, 0.52, 0.028, 0.26, 0.06, 0, k.anodizedDark, -0.29);
      const barrel = addCylM(body, 0.175, 0.195, 0.22, 0, 0, 0.32, k.anodizedDark, 24);
      barrel.rotation.x = Math.PI / 2;
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.018, 10, 24), k.brass);
      bezel.position.set(0, 0, 0.425);
      body.add(bezel);
      const lens = addCylM(body, 0.13, 0.13, 0.05, 0, 0, 0.43, k.lensThermal, 24);
      lens.rotation.x = Math.PI / 2;
      addLedDot(body, 0.26, 0.14, 0.275, 0xf97316, k, statusLeds, 0.024);
      root.add(body);
      explodedParts.push({ obj: body, rest: body.position.clone(), offset: new THREE.Vector3(0, 0.3, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'dt_telemetry_mirror': {
      addBeveledBox(root, 0.72, 0.075, 0.58, 0, 0.038, 0, k.castIron, 0.03, 0.01);
      addBeveledBox(root, 0.18, 0.44, 0.14, 0, 0.28, -0.06, k.anodizedDark, 0.02, 0.008);
      const scr = new THREE.Group();
      scr.position.set(0, 0.88, 0);
      addBeveledBox(scr, 1.84, 1.0, 0.085, 0, 0, 0, k.castIron, 0.03, 0.012);
      const tex = makeDisplayCanvasTexture('TWIN MIRROR', 'LIVE vs PREDICTED', '#0b1322', '#e2e8f0', '#38bdf8', maxAniso, '1792 RPM · 62.4°C · 1.8 mm/s');
      addDisplayPanel(scr, 1.7, 0.86, tex, 0, 0, 0.048, 0, 0, 0, 0.68);
      addLedDot(scr, 0.8, -0.44, 0.048, 0x22c55e, k, statusLeds, 0.02);
      root.add(scr);
      explodedParts.push({ obj: scr, rest: scr.position.clone(), offset: new THREE.Vector3(0, 0.32, 0.22) });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'dt_current_clamp': {
      addBeveledBox(root, 0.32, 0.18, 0.28, 0, 0.09, 0, k.castIron, 0.025, 0.01);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.088, 16, 32), k.safetyYellow);
      ring.position.set(0, 0.38, 0);
      ring.castShadow = true;
      root.add(ring);
      // Hinged split-core jaw seam & brass latch
      addBoxM(root, 0.14, 0.03, 0.19, 0.28, 0.38, 0, k.anodizedDark);
      addBoxM(root, 0.07, 0.12, 0.08, -0.34, 0.38, 0, k.brass);
      addCableTube(root, [[0.14, 0.09, 0], [0.34, 0.07, 0.1], [0.46, 0.03, 0.22]], 0.02, k.rubberMatte, 12);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'dt_fault_injector': {
      addBeveledBox(root, 1.1, 0.32, 0.82, 0, 0.16, 0, k.castIron, 0.03, 0.012);
      const top = new THREE.Group();
      const tex = makeDisplayCanvasTexture('FAULT GEN', 'VIB · HEAT · DRIFT', '#2a1215', '#fee2e2', '#ef4444', maxAniso, 'TEST INJECTION ACTIVE');
      addDisplayPanel(top, 0.88, 0.44, tex, 0, 0.326, -0.04, -Math.PI / 2, 0, 0, 0.65);
      // Physical toggle switches on front edge
      [-0.3, 0, 0.3].forEach((tx, idx) => {
        addCylM(top, 0.032, 0.038, 0.05, tx, 0.33, 0.28, k.anodizedSilver, 10);
        const bat = addCylM(top, 0.014, 0.014, 0.09, tx, 0.38, 0.28, idx === 0 ? k.redPaint : k.chrome, 10);
        bat.rotation.x = idx === 0 ? 0.32 : -0.25;
      });
      addLedDot(top, -0.38, 0.34, 0.28, 0xef4444, k, statusLeds, 0.026);
      addLedDot(top, -0.18, 0.34, 0.28, 0xf59e0b, k, statusLeds, 0.024);
      root.add(top);
      explodedParts.push({ obj: top, rest: top.position.clone(), offset: new THREE.Vector3(0, 0.34, 0) });
      return { handled: true, statusLeds, explodedParts };
    }

    // ═══ MODULE 18: Advanced Autonomous Systems ═══
    case 'quadcopter_uav': {
      // Carbon X-frame arms
      const armA = addBeveledBox(root, 1.54, 0.058, 0.11, 0, 0.25, 0, k.carbon, 0.02, 0.008);
      armA.rotation.y = Math.PI / 4;
      const armB = addBeveledBox(root, 1.54, 0.058, 0.11, 0, 0.25, 0, k.carbon, 0.02, 0.008);
      armB.rotation.y = -Math.PI / 4;
      // Central flight controller canopy + battery underside
      const canopy = new THREE.Group();
      addBeveledBox(canopy, 0.5, 0.17, 0.5, 0, 0.33, 0, k.cobaltBlue, 0.05, 0.014);
      addBeveledBox(canopy, 0.36, 0.045, 0.36, 0, 0.43, 0, k.safetyYellow, 0.03, 0.008);
      addCylM(canopy, 0.018, 0.02, 0.26, 0, 0.56, -0.08, k.anodizedSilver, 10);
      addCylM(canopy, 0.1, 0.1, 0.035, 0, 0.7, -0.08, k.cabinetDoor, 20);
      const gpsRing = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.01, 8, 20), k.brass);
      gpsRing.rotation.x = Math.PI / 2;
      gpsRing.position.set(0, 0.7, -0.08);
      canopy.add(gpsRing);
      // Forward gimballed camera pod
      addBeveledBox(canopy, 0.18, 0.14, 0.16, 0, 0.19, 0.28, k.castIron, 0.02, 0.006);
      const camLens = addCylM(canopy, 0.052, 0.052, 0.05, 0, 0.19, 0.37, k.lensBlue, 18);
      camLens.rotation.x = Math.PI / 2;
      root.add(canopy);
      // Landing skids with rubber foot caps
      [-0.34, 0.34].forEach((sx) => {
        addCylM(root, 0.02, 0.02, 0.86, sx, 0.025, 0, k.rubberMatte, 10).rotation.x = Math.PI / 2;
        addBoxM(root, 0.035, 0.22, 0.04, sx, 0.135, -0.22, k.carbon);
        addBoxM(root, 0.035, 0.22, 0.04, sx, 0.135, 0.22, k.carbon);
      });
      // Brushless motors with copper bell hints & counter-rotating props
      const propGroup = new THREE.Group();
      const offsets: [number, number][] = [[-0.53, -0.53], [0.53, -0.53], [-0.53, 0.53], [0.53, 0.53]];
      offsets.forEach(([ox, oz], idx) => {
        addCylM(root, 0.09, 0.09, 0.045, ox, 0.29, oz, k.copper, 18);
        addCylM(root, 0.088, 0.088, 0.07, ox, 0.34, oz, k.anodizedSilver, 18);
        const hubGroup = new THREE.Group();
        hubGroup.position.set(ox, 0.39, oz);
        hubGroup.rotation.y = idx * 0.78;
        addCylM(hubGroup, 0.032, 0.042, 0.04, 0, 0, 0, k.brass, 12);
        addBoxM(hubGroup, 0.56, 0.016, 0.058, 0, 0.005, 0, idx < 2 ? k.safetyYellow : k.carbon);
        propGroup.add(hubGroup);
      });
      root.add(propGroup);
      motorRotor = propGroup;
      addLedDot(root, -0.53, 0.23, 0.53, 0xef4444, k, statusLeds, 0.024);
      addLedDot(root, 0.53, 0.23, 0.53, 0x22c55e, k, statusLeds, 0.024);

      explodedParts.push(
        { obj: canopy, rest: canopy.position.clone(), offset: new THREE.Vector3(0, 0.28, 0) },
        { obj: propGroup, rest: propGroup.position.clone(), offset: new THREE.Vector3(0, 0.58, 0) }
      );
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'swarm_leader_bot': {
      addBeveledBox(root, 1.16, 0.2, 0.96, 0, 0.22, 0, k.safetyYellow, 0.07, 0.014);
      addBeveledBox(root, 0.82, 0.16, 0.66, 0, 0.39, 0, k.castIron, 0.04, 0.01);
      addBoxM(root, 1.18, 0.035, 0.04, 0, 0.2, 0.48, k.hazard);
      addDetailedWheel(root, -0.5, 0.2, 0, 0.2, 0.12, k, 'x');
      addDetailedWheel(root, 0.5, 0.2, 0, 0.2, 0.12, k, 'x');
      // Elevated mesh radio mast + LiDAR puck
      addCylM(root, 0.16, 0.17, 0.09, 0.18, 0.52, -0.1, k.opticSmoked, 20);
      addCylM(root, 0.024, 0.03, 0.44, -0.24, 0.68, -0.16, k.anodizedSilver, 10);
      addLedDot(root, -0.24, 0.92, -0.16, 0x38bdf8, k, statusLeds, 0.036);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'swarm_follower_bot': {
      addBeveledBox(root, 0.88, 0.17, 0.78, 0, 0.19, 0, k.cabinetDoor, 0.06, 0.012);
      addBoxM(root, 0.92, 0.045, 0.82, 0, 0.14, 0, k.cobaltBlue);
      addBoxM(root, 0.52, 0.04, 0.42, 0, 0.295, 0, k.carbon);
      addDetailedWheel(root, -0.4, 0.16, 0, 0.16, 0.1, k, 'x');
      addDetailedWheel(root, 0.4, 0.16, 0, 0.16, 0.1, k, 'x');
      addLedDot(root, 0, 0.34, 0.24, 0x22c55e, k, statusLeds, 0.028);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'smart_traffic_node': {
      addBeveledBox(root, 0.62, 0.09, 0.62, 0, 0.045, 0, k.concretePad, 0.025, 0.01);
      addHexBoltRing(root, 0.16, 0.095, 4, 0.018, 0.024, k.chrome);
      addCylM(root, 0.062, 0.078, 1.08, 0, 0.62, 0, k.anodizedSilver, 16);
      // Signal head housing with individual sun visors
      addBeveledBox(root, 0.36, 0.88, 0.28, 0, 1.34, 0, k.castIron, 0.03, 0.012);
      const colors = [0xef4444, 0xf59e0b, 0x22c55e];
      [1.58, 1.34, 1.1].forEach((ly, i) => {
        const visor = addCylM(root, 0.095, 0.095, 0.09, 0, ly, 0.16, k.absBlack, 20);
        visor.rotation.x = Math.PI / 2;
        const lm = k.led(colors[i], i === 2 ? 1.1 : 0.48);
        statusLeds.push(lm);
        const lens = addCylM(root, 0.078, 0.078, 0.05, 0, ly, 0.155, lm, 20);
        lens.rotation.x = Math.PI / 2;
      });
      return { handled: true, statusLeds, explodedParts };
    }

    case 'solar_weather_mast': {
      addBeveledBox(root, 0.58, 0.08, 0.58, 0, 0.04, 0, k.concretePad, 0.02, 0.01);
      addHexBoltRing(root, 0.16, 0.088, 4, 0.016, 0.02, k.chrome);
      addCylM(root, 0.044, 0.056, 1.28, 0, 0.68, 0, k.anodizedSilver, 14);
      // Weatherproof IP65 electronics enclosure
      addBeveledBox(root, 0.34, 0.28, 0.24, 0, 0.44, -0.06, k.cabinetDoor, 0.025, 0.008);
      addBoxM(root, 0.18, 0.06, 0.02, 0, 0.48, 0.065, k.cabinetSlate);
      // Framed monocrystalline solar panel
      const panelGroup = new THREE.Group();
      panelGroup.position.set(0, 0.8, 0.18);
      panelGroup.rotation.x = 0.55;
      addBeveledBox(panelGroup, 0.78, 0.045, 0.56, 0, 0, 0, k.anodizedSilver, 0.015, 0.006);
      addBoxM(panelGroup, 0.72, 0.015, 0.5, 0, 0.024, 0, k.solar);
      root.add(panelGroup);
      // Spinning 3-cup anemometer
      const anemo = new THREE.Group();
      anemo.position.set(0, 1.37, 0);
      addCylM(anemo, 0.045, 0.052, 0.08, 0, -0.02, 0, k.castIron, 14);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addBoxM(anemo, 0.28, 0.018, 0.018, Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13, k.chrome).rotation.y = -a;
        const cup = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), k.safetyYellow);
        cup.position.set(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27);
        anemo.add(cup);
      }
      root.add(anemo);
      motorRotor = anemo;
      return { handled: true, motorRotor, statusLeds, explodedParts };
    }

    case 'agri_valve_actuator': {
      // Brass inline manifold pipe + bolted flanges
      const pipe = addCylM(root, 0.115, 0.115, 0.96, 0, 0.16, 0, k.copper, 22);
      pipe.rotation.z = Math.PI / 2;
      [-0.44, 0.44].forEach((fx) => {
        const fl = addCylM(root, 0.18, 0.18, 0.05, fx, 0.16, 0, k.brass, 20);
        fl.rotation.z = Math.PI / 2;
      });
      // Waterproof IP68 solenoid actuator housing
      addBeveledBox(root, 0.36, 0.34, 0.34, 0, 0.44, 0, k.castIron, 0.03, 0.012);
      addBeveledBox(root, 0.3, 0.07, 0.28, 0, 0.64, 0, k.cobaltBlue, 0.02, 0.008);
      addCableTube(root, [[0.18, 0.44, 0], [0.3, 0.42, 0.12], [0.32, 0.32, 0.22]], 0.018, k.rubberMatte, 12);
      addLedDot(root, 0.12, 0.68, 0.08, 0x22c55e, k, statusLeds, 0.026);
      return { handled: true, statusLeds, explodedParts };
    }

    case 'drone_landing_pad': {
      addCylM(root, 0.86, 0.92, 0.07, 0, 0.035, 0, k.castIron, 8);
      const tex = makeDisplayCanvasTexture('H', 'RTK DOCK · IP65', '#151921', '#f8fafc', '#eab308', maxAniso, '100W INDUCTIVE');
      addDisplayPanel(root, 1.18, 1.18, tex, 0, 0.074, 0, -Math.PI / 2, 0, 0, 0.28);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        addLedDot(root, Math.cos(a) * 0.76, 0.09, Math.sin(a) * 0.76, 0x38bdf8, k, statusLeds, 0.034);
      }
      return { handled: true, statusLeds, explodedParts };
    }

    default:
      return { handled: false, statusLeds, explodedParts };
  }
}
