import * as THREE from 'three';
import { COMPONENT_CATALOG } from '../data/componentCatalog';
import type { ComponentTypeId, PlacedComponent } from '../types/platform';
import {
  createArduinoPcbTexture,
  createBreadboardTopTexture,
  createEsp32PcbTexture,
  createLcdScreenTexture,
  createOledTexture,
  createSimpleBoardTexture,
} from './textures';
import { buildM34Component3D, type ExplodedPart } from './modelsM34';
import { buildM56Component3D } from './modelsM56';
import { buildM78Component3D } from './modelsM78';
import { buildM9to13Component3D } from './modelsM9to13';
import { buildM14to18Component3D } from './modelsM14to18';

export type { ExplodedPart };

export interface ComponentAssetRefs {
  root: THREE.Group;
  ledDomeMat?: THREE.MeshPhysicalMaterial;
  ledGlowMesh?: THREE.Mesh;
  switchLever?: THREE.Object3D;
  buttonCap?: THREE.Object3D;
  potKnob?: THREE.Object3D;
  motorRotor?: THREE.Object3D;
  dmmScreenMesh?: THREE.Mesh;
  psuScreenMesh?: THREE.Mesh;
  highlightRing?: THREE.Mesh;
  explodedParts?: ExplodedPart[];
  statusLeds?: THREE.MeshStandardMaterial[];
  terminalMeshes: Map<string, THREE.Mesh>;
}

const SHARED_GEO = {
  pinSphere: new THREE.SphereGeometry(0.052, 12, 12),
  pinHitSphere: new THREE.SphereGeometry(0.088, 8, 8),
  pinHitBreadboard: new THREE.SphereGeometry(0.058, 8, 8),
  pinHeaderPost: new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8),
  ledDome: new THREE.SphereGeometry(0.145, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6),
  ledCyl: new THREE.CylinderGeometry(0.145, 0.145, 0.24, 20),
  ledRim: new THREE.CylinderGeometry(0.165, 0.165, 0.045, 20),
};

const SHARED_MAT_PIN_HIT = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0,
  depthWrite: false,
});

const MAT_CHROME = new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.92, roughness: 0.18 });
const MAT_BRUSHED_METAL = new THREE.MeshStandardMaterial({ color: 0xadb3bc, metalness: 0.85, roughness: 0.34 });
const MAT_GOLD = new THREE.MeshStandardMaterial({ color: 0xc9a848, metalness: 0.95, roughness: 0.22 });
const MAT_DARK_PLASTIC = new THREE.MeshStandardMaterial({ color: 0x202226, metalness: 0.05, roughness: 0.62 });
const MAT_CHARCOAL = new THREE.MeshStandardMaterial({ color: 0x32353b, metalness: 0.12, roughness: 0.5 });
const MAT_RED_PLASTIC = new THREE.MeshStandardMaterial({ color: 0xb92c25, metalness: 0.05, roughness: 0.42 });
const MAT_BLACK_RUBBER = new THREE.MeshStandardMaterial({ color: 0x17181b, metalness: 0.0, roughness: 0.85 });

let cachedTextures: {
  breadboard?: THREE.CanvasTexture;
  arduino?: THREE.CanvasTexture;
  esp32?: THREE.CanvasTexture;
} = {};

function getBoardTexture(type: 'breadboard' | 'arduino' | 'esp32', maxAniso: number): THREE.CanvasTexture {
  if (!cachedTextures[type]) {
    if (type === 'breadboard') cachedTextures.breadboard = createBreadboardTopTexture(maxAniso);
    if (type === 'arduino') cachedTextures.arduino = createArduinoPcbTexture(maxAniso);
    if (type === 'esp32') cachedTextures.esp32 = createEsp32PcbTexture(maxAniso);
  }
  return cachedTextures[type]!;
}

function addTerminalAnchors(
  group: THREE.Group,
  comp: PlacedComponent | null,
  typeId: ComponentTypeId,
  terminalMeshes: Map<string, THREE.Mesh>
) {
  const spec = COMPONENT_CATALOG[typeId];
  for (const term of spec.terminals) {
    const color =
      term.role === 'power'
        ? 0xb92c25
        : term.role === 'ground'
          ? 0x2b3036
          : term.role === 'pwm'
            ? 0xc7a42e
            : term.role === 'adc'
              ? 0x2b6cb0
              : term.role === 'anode'
                ? 0xc7a42e
                : 0x7b818c;
    const mat = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.4,
      roughness: 0.35,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });
    const sphere = new THREE.Mesh(SHARED_GEO.pinSphere, mat);
    sphere.position.set(term.position[0], term.position[1], term.position[2]);
    sphere.layers.enable(1);
    const termUserData = {
      isTerminal: true,
      instanceId: comp?.instanceId ?? `preview_${typeId}`,
      terminalId: term.id,
      terminalLabel: term.label,
      terminalRole: term.role,
      terminalDesc: term.description,
    };
    sphere.userData = termUserData;
    group.add(sphere);
    terminalMeshes.set(term.id, sphere);

    // Larger invisible raycast hit target makes terminal picking effortless in 3D
    const hitSphere = new THREE.Mesh(
      typeId === 'breadboard' ? SHARED_GEO.pinHitBreadboard : SHARED_GEO.pinHitSphere,
      SHARED_MAT_PIN_HIT
    );
    hitSphere.position.copy(sphere.position);
    hitSphere.userData = termUserData;
    group.add(hitSphere);
  }
}

export function buildComponent3D(
  typeId: ComponentTypeId,
  comp: PlacedComponent | null,
  maxAniso: number
): ComponentAssetRefs {
  const root = new THREE.Group();
  root.userData = {
    isComponent: true,
    instanceId: comp?.instanceId ?? `preview_${typeId}`,
    typeId,
  };
  const terminalMeshes = new Map<string, THREE.Mesh>();
  const refs: ComponentAssetRefs = { root, terminalMeshes };

  // Subtle selection / highlight ring beneath component
  const spec = COMPONENT_CATALOG[typeId];
  const ringRadius = Math.max(spec.footprintSize[0], spec.footprintSize[1]) * 0.56;
  const ringGeo = new THREE.RingGeometry(ringRadius * 0.9, ringRadius, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xc7a42e,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const highlightRing = new THREE.Mesh(ringGeo, ringMat);
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.015;
  root.add(highlightRing);
  refs.highlightRing = highlightRing;

  // Delegate Module 03 & 04 CAD-grade multi-part engineering models
  const m34 = buildM34Component3D(typeId, root, maxAniso);
  if (m34.handled) {
    if (m34.motorRotor) refs.motorRotor = m34.motorRotor;
    if (m34.statusLeds && m34.statusLeds.length > 0) refs.statusLeds = m34.statusLeds;
    if (m34.explodedParts.length > 0) refs.explodedParts = m34.explodedParts;
    addTerminalAnchors(root, comp, typeId, terminalMeshes);
    return refs;
  }

  // Delegate Module 05 & 06 CAD-grade mechanical & robotics models
  const m56 = buildM56Component3D(typeId, root, maxAniso);
  if (m56.handled) {
    if (m56.motorRotor) refs.motorRotor = m56.motorRotor;
    if (m56.statusLeds && m56.statusLeds.length > 0) refs.statusLeds = m56.statusLeds;
    if (m56.explodedParts.length > 0) refs.explodedParts = m56.explodedParts;
    addTerminalAnchors(root, comp, typeId, terminalMeshes);
    return refs;
  }

  // Delegate Module 07 & 08 IoT engineering & networking models
  const m78 = buildM78Component3D(typeId, root, maxAniso);
  if (m78.handled) {
    if (m78.motorRotor) refs.motorRotor = m78.motorRotor;
    if (m78.statusLeds && m78.statusLeds.length > 0) refs.statusLeds = m78.statusLeds;
    if (m78.explodedParts.length > 0) refs.explodedParts = m78.explodedParts;
    addTerminalAnchors(root, comp, typeId, terminalMeshes);
    return refs;
  }

  // Delegate Modules 09–13 Cloud IoT, Smart Home, IIoT, Security & Autonomous Robotics models
  const m913 = buildM9to13Component3D(typeId, root, maxAniso);
  if (m913.handled) {
    if (m913.motorRotor) refs.motorRotor = m913.motorRotor;
    if (m913.statusLeds && m913.statusLeds.length > 0) refs.statusLeds = m913.statusLeds;
    if (m913.explodedParts.length > 0) refs.explodedParts = m913.explodedParts;
    addTerminalAnchors(root, comp, typeId, terminalMeshes);
    return refs;
  }

  // Delegate Modules 14–18 ROS 2, AI Robotics, Industrial Robotics, Digital Twin & Autonomy models
  const m1418 = buildM14to18Component3D(typeId, root, maxAniso);
  if (m1418.handled) {
    if (m1418.motorRotor) refs.motorRotor = m1418.motorRotor;
    if (m1418.statusLeds && m1418.statusLeds.length > 0) refs.statusLeds = m1418.statusLeds;
    if (m1418.explodedParts.length > 0) refs.explodedParts = m1418.explodedParts;
    addTerminalAnchors(root, comp, typeId, terminalMeshes);
    return refs;
  }

  switch (typeId) {
    case 'breadboard': {
      // Base rubber backing pad
      const pad = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.05, 2.52), MAT_DARK_PLASTIC);
      pad.position.y = 0.025;
      pad.receiveShadow = true;
      pad.castShadow = true;
      root.add(pad);

      // Main molded ABS body
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f3ee, roughness: 0.48, metalness: 0.02 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 2.48), bodyMat);
      body.position.y = 0.14;
      body.castShadow = true;
      body.receiveShadow = true;
      root.add(body);

      // Detailed printed top face with power rails & sockets
      const topPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(4.18, 2.46),
        new THREE.MeshStandardMaterial({
          map: getBoardTexture('breadboard', maxAniso),
          roughness: 0.44,
          metalness: 0.04,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      topPlane.rotation.x = -Math.PI / 2;
      topPlane.position.y = 0.232;
      topPlane.receiveShadow = true;
      root.add(topPlane);

      // Center ravine physical groove sides
      const groove = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.03, 0.15),
        new THREE.MeshStandardMaterial({ color: 0xd9d7ce, roughness: 0.65, metalness: 0.0 })
      );
      groove.position.y = 0.221;
      root.add(groove);
      break;
    }

    case 'resistor_100':
    case 'resistor_220':
    case 'resistor_330':
    case 'resistor_1k':
    case 'resistor_10k': {
      // Turned ceramic body via LatheGeometry
      const pts = [
        new THREE.Vector2(0.0, -0.26),
        new THREE.Vector2(0.075, -0.25),
        new THREE.Vector2(0.092, -0.2),
        new THREE.Vector2(0.078, -0.1),
        new THREE.Vector2(0.078, 0.1),
        new THREE.Vector2(0.092, 0.2),
        new THREE.Vector2(0.075, 0.25),
        new THREE.Vector2(0.0, 0.26),
      ];
      const latheGeo = new THREE.LatheGeometry(pts, 20);
      latheGeo.rotateZ(Math.PI / 2);
      const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xdcb883, roughness: 0.52, metalness: 0.04 });
      const body = new THREE.Mesh(latheGeo, ceramicMat);
      body.position.y = 0.16;
      body.castShadow = true;
      body.receiveShadow = true;
      root.add(body);

      // Accurate 4-band color rings
      const bands = spec.colorBands ?? ['#B91C1C', '#B91C1C', '#7C4A22', '#C5A03F'];
      const bandPositions = [-0.145, -0.055, 0.035, 0.155];
      bands.forEach((hex, idx) => {
        const ring = new THREE.Mesh(
          new THREE.CylinderGeometry(idx === 0 || idx === 3 ? 0.088 : 0.081, idx === 0 || idx === 3 ? 0.088 : 0.081, 0.04, 20),
          new THREE.MeshStandardMaterial({ color: hex, roughness: 0.3, metalness: idx === 3 ? 0.65 : 0.05 })
        );
        ring.rotation.z = Math.PI / 2;
        ring.position.set(bandPositions[idx], 0.16, 0);
        root.add(ring);
      });

      // Bent metallic leads left & right
      const leadL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.22, 8), MAT_CHROME);
      leadL.rotation.z = Math.PI / 2;
      leadL.position.set(-0.36, 0.16, 0);
      const leadR = leadL.clone();
      leadR.position.x = 0.36;
      const footL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 8), MAT_CHROME);
      footL.position.set(-0.46, 0.08, 0);
      const footR = footL.clone();
      footR.position.x = 0.46;
      root.add(leadL, leadR, footL, footR);
      break;
    }

    case 'led_red':
    case 'led_green':
    case 'led_yellow':
    case 'led_rgb': {
      const hex =
        typeId === 'led_red'
          ? 0xd93025
          : typeId === 'led_green'
            ? 0x1e8e54
            : typeId === 'led_yellow'
              ? 0xd9a11b
              : 0xf1f5f9;
      const ledMat = new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.14,
        metalness: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.88,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.06,
      });
      refs.ledDomeMat = ledMat;

      // Legs (longer anode +, shorter cathode -)
      const anodeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), MAT_CHROME);
      anodeLeg.position.set(0.14, 0.14, 0);
      const cathodeLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 8), MAT_CHROME);
      cathodeLeg.position.set(-0.14, 0.11, 0);
      root.add(anodeLeg, cathodeLeg);

      // Base rim flange (slightly higher)
      const rim = new THREE.Mesh(SHARED_GEO.ledRim, ledMat);
      rim.position.y = 0.27;
      rim.castShadow = true;
      root.add(rim);

      // Cylinder body + dome
      const body = new THREE.Mesh(SHARED_GEO.ledCyl, ledMat);
      body.position.y = 0.4;
      body.castShadow = true;
      const dome = new THREE.Mesh(SHARED_GEO.ledDome, ledMat);
      dome.position.y = 0.51;
      root.add(body, dome);

      // Internal metallic anvil/post detail
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.03), MAT_CHROME);
      post.position.set(-0.04, 0.37, 0);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.15, 0.025), MAT_CHROME);
      flag.position.set(0.045, 0.35, 0);
      root.add(post, flag);

      // Subtle glow halo when illuminated
      const glowMat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), glowMat);
      glow.position.y = 0.46;
      root.add(glow);
      refs.ledGlowMesh = glow;
      break;
    }

    case 'capacitor_100u': {
      // Polarized electrolytic cylinder
      const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), MAT_CHROME);
      legA.position.set(0.12, 0.1, 0);
      const legK = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), MAT_CHROME);
      legK.position.set(-0.12, 0.08, 0);
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.21, 0.52, 24),
        new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.36, metalness: 0.22 })
      );
      can.position.y = 0.42;
      can.castShadow = true;
      // Silver polarity stripe
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.213, 0.213, 0.49, 12, 1, false, -0.35, 0.7),
        new THREE.MeshStandardMaterial({ color: 0xd9dce1, roughness: 0.4, metalness: 0.35 })
      );
      stripe.position.y = 0.42;
      stripe.rotation.y = Math.PI;
      // Brushed aluminum top vent
      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 24), MAT_BRUSHED_METAL);
      topCap.position.y = 0.685;
      root.add(legA, legK, can, stripe, topCap);
      break;
    }

    case 'diode_1n4007': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.38, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.48, metalness: 0.1 })
      );
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.16;
      body.castShadow = true;
      // Silver cathode band
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.06, 18), MAT_CHROME);
      band.rotation.z = Math.PI / 2;
      band.position.set(0.11, 0.16, 0);
      const leadL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.24, 8), MAT_CHROME);
      leadL.rotation.z = Math.PI / 2;
      leadL.position.set(-0.31, 0.16, 0);
      const leadR = leadL.clone();
      leadR.position.x = 0.31;
      const footL = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.16, 8), MAT_CHROME);
      footL.position.set(-0.42, 0.08, 0);
      const footR = footL.clone();
      footR.position.x = 0.42;
      root.add(body, band, leadL, leadR, footL, footR);
      break;
    }

    case 'push_button': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.46), MAT_DARK_PLASTIC);
      base.position.y = 0.08;
      base.castShadow = true;
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.48), MAT_BRUSHED_METAL);
      collar.position.y = 0.16;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.14, 18), MAT_CHARCOAL);
      cap.position.y = 0.25;
      cap.castShadow = true;
      refs.buttonCap = cap;
      // 4 side pins
      for (const sx of [-0.26, 0.26]) {
        for (const sz of [-0.14, 0.14]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.03), MAT_CHROME);
          leg.position.set(sx, 0.05, sz);
          root.add(leg);
        }
      }
      root.add(base, collar, cap);
      break;
    }

    case 'toggle_switch': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.2, 0.34), MAT_BRUSHED_METAL);
      body.position.y = 0.12;
      body.castShadow = true;
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.16), MAT_DARK_PLASTIC);
      slot.position.y = 0.23;
      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.14), MAT_CHARCOAL);
      lever.position.set(comp?.switchClosed ? 0.12 : -0.12, 0.32, 0);
      lever.castShadow = true;
      refs.switchLever = lever;
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), MAT_GOLD);
      p1.position.set(-0.28, 0.06, 0);
      const p2 = p1.clone();
      p2.position.x = 0.28;
      root.add(body, slot, lever, p1, p2);
      break;
    }

    case 'battery_9v': {
      const lower = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.62, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.36, metalness: 0.25 })
      );
      lower.position.y = 0.31;
      lower.castShadow = true;
      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(0.682, 0.24, 0.422),
        new THREE.MeshStandardMaterial({ color: 0xc5a03f, roughness: 0.32, metalness: 0.6 })
      );
      upper.position.y = 0.72;
      upper.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.42), MAT_DARK_PLASTIC);
      cap.position.y = 0.86;
      const posSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 12), MAT_CHROME);
      posSnap.position.set(0.16, 0.92, 0);
      const negSnap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.09, 6), MAT_CHROME);
      negSnap.position.set(-0.16, 0.92, 0);
      root.add(lower, upper, cap, posSnap, negSnap);
      break;
    }

    case 'supply_5v':
    case 'supply_3v3': {
      const v = typeId === 'supply_5v' ? '5.0' : '3.3';
      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(1.44, 0.84, 1.06),
        new THREE.MeshStandardMaterial({ color: 0xf0efe9, roughness: 0.45, metalness: 0.08 })
      );
      chassis.position.y = 0.42;
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 0.06), MAT_DARK_PLASTIC);
      bezel.position.set(0, 0.44, 0.52);
      const lcdTex = createLcdScreenTexture('DC OUTPUT', v, 'V');
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.36),
        new THREE.MeshStandardMaterial({ map: lcdTex, roughness: 0.25, metalness: 0.05 })
      );
      screen.position.set(0, 0.54, 0.555);
      refs.psuScreenMesh = screen;
      // Binding posts
      const postPos = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 16), MAT_RED_PLASTIC);
      postPos.rotation.x = Math.PI / 2;
      postPos.position.set(0.35, 0.26, 0.56);
      const postNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 16), MAT_BLACK_RUBBER);
      postNeg.rotation.x = Math.PI / 2;
      postNeg.position.set(-0.35, 0.26, 0.56);
      // Side ventilation louvers
      const footMat = MAT_BLACK_RUBBER;
      for (const fx of [-0.55, 0.55]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.82), footMat);
        foot.position.set(fx, 0.025, 0);
        root.add(foot);
      }
      root.add(chassis, bezel, screen, postPos, postNeg);
      break;
    }

    case 'ground_node': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 20), MAT_DARK_PLASTIC);
      base.position.y = 0.05;
      base.castShadow = true;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 16), MAT_CHROME);
      post.position.y = 0.2;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 6), MAT_BLACK_RUBBER);
      cap.position.y = 0.31;
      root.add(base, post, cap);
      break;
    }

    case 'buzzer': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 24), MAT_DARK_PLASTIC);
      body.position.y = 0.2;
      body.castShadow = true;
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), MAT_BRUSHED_METAL);
      hole.position.y = 0.36;
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), MAT_GOLD);
      p1.position.set(0.14, 0.06, 0);
      const p2 = p1.clone();
      p2.position.x = -0.14;
      root.add(body, hole, p1, p2);
      break;
    }

    case 'dc_motor': {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.72, 22), MAT_BRUSHED_METAL);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.3;
      body.castShadow = true;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.1, 22), MAT_DARK_PLASTIC);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(-0.36, 0.3, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 14), MAT_CHROME);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.5, 0.3, 0);
      const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.12), MAT_GOLD);
      rotor.position.set(0.62, 0.3, 0);
      refs.motorRotor = rotor;
      root.add(body, cap, shaft, rotor);
      break;
    }

    case 'potentiometer': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.62), new THREE.MeshStandardMaterial({ color: 0x2b5b84, roughness: 0.45, metalness: 0.1 }));
      base.position.y = 0.14;
      base.castShadow = true;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 6), MAT_CHROME);
      nut.position.y = 0.28;
      const knobGroup = new THREE.Group();
      knobGroup.position.y = 0.44;
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.28, 22), MAT_CHARCOAL);
      knob.castShadow = true;
      const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.18), new THREE.MeshStandardMaterial({ color: 0xe7ce68, roughness: 0.3 }));
      indicator.position.set(0, 0.14, 0.07);
      knobGroup.add(knob, indicator);
      refs.potKnob = knobGroup;
      root.add(base, nut, knobGroup);
      break;
    }

    case 'analog_sensor': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.56), new THREE.MeshStandardMaterial({ color: 0x214e78, roughness: 0.42, metalness: 0.15 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const ldrBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20), new THREE.MeshStandardMaterial({ color: 0xd9903d, roughness: 0.4 }));
      ldrBase.position.set(-0.08, 0.16, -0.08);
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.16), MAT_DARK_PLASTIC);
      ic.position.set(0.18, 0.13, -0.08);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.16), new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.4 }));
      trim.position.set(0.15, 0.16, 0.14);
      root.add(pcb, ldrBase, ic, trim);
      break;
    }

    case 'digital_sensor': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.56), new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.44, metalness: 0.12 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const tx = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 14), new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.8, roughness: 0.15 }));
      tx.rotation.x = Math.PI / 2;
      tx.position.set(-0.16, 0.16, -0.26);
      const rx = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 14), MAT_DARK_PLASTIC);
      rx.rotation.x = Math.PI / 2;
      rx.position.set(0.16, 0.16, -0.26);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.4 }));
      trim.position.set(0, 0.16, 0.08);
      root.add(pcb, tx, rx, trim);
      break;
    }

    case 'arduino_uno': {
      // Main PCB slab
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(3.16, 0.09, 2.26),
        new THREE.MeshStandardMaterial({ color: 0x0d5e70, roughness: 0.42, metalness: 0.16 })
      );
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      pcb.receiveShadow = true;
      root.add(pcb);

      const topArt = new THREE.Mesh(
        new THREE.PlaneGeometry(3.14, 2.24),
        new THREE.MeshStandardMaterial({
          map: getBoardTexture('arduino', maxAniso),
          roughness: 0.4,
          metalness: 0.14,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      topArt.rotation.x = -Math.PI / 2;
      topArt.position.y = 0.127;
      root.add(topArt);

      // Metallic USB-B port
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.48), MAT_BRUSHED_METAL);
      usb.position.set(-1.38, 0.33, -0.45);
      usb.castShadow = true;
      // DC Barrel Jack
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.36), MAT_DARK_PLASTIC);
      barrel.position.set(-1.36, 0.29, 0.62);
      barrel.castShadow = true;
      // ATmega328P DIP IC socket & chip
      const ic = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 0.34), MAT_DARK_PLASTIC);
      ic.position.set(0.32, 0.18, 0.35);
      ic.castShadow = true;
      // 16 MHz crystal oscillator can
      const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.16), MAT_CHROME);
      crystal.position.set(-0.22, 0.16, 0.0);
      // Reset button (red cap)
      const rstBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.22), MAT_BRUSHED_METAL);
      rstBase.position.set(-1.26, 0.16, -0.94);
      const rstCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.09, 14), MAT_RED_PLASTIC);
      rstCap.position.set(-1.26, 0.21, -0.94);
      // Black female pin header strips
      const hTop = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.18, 0.16), MAT_DARK_PLASTIC);
      hTop.position.set(-0.05, 0.21, -1.08);
      const hBotL = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.16), MAT_DARK_PLASTIC);
      hBotL.position.set(-0.75, 0.21, 1.08);
      const hBotR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.16), MAT_DARK_PLASTIC);
      hBotR.position.set(0.66, 0.21, 1.08);
      // Onboard PWR LED
      const pwrLedMat = new THREE.MeshPhysicalMaterial({
        color: 0x35b878,
        emissive: 0x22c55e,
        emissiveIntensity: 0.6,
        roughness: 0.2,
      });
      const pwrLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.06), pwrLedMat);
      pwrLed.position.set(0.98, 0.15, -0.35);

      root.add(usb, barrel, ic, crystal, rstBase, rstCap, hTop, hBotL, hBotR, pwrLed);
      break;
    }

    case 'esp32_devkit': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(2.96, 0.08, 1.88),
        new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.48, metalness: 0.12 })
      );
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      pcb.receiveShadow = true;
      root.add(pcb);

      const topArt = new THREE.Mesh(
        new THREE.PlaneGeometry(2.94, 1.86),
        new THREE.MeshStandardMaterial({
          map: getBoardTexture('esp32', maxAniso),
          roughness: 0.46,
          metalness: 0.1,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      topArt.rotation.x = -Math.PI / 2;
      topArt.position.y = 0.122;
      root.add(topArt);

      // Brushed metal ESP-WROOM-32 RF shield
      const shield = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.15, 0.94), MAT_BRUSHED_METAL);
      shield.position.set(-0.22, 0.195, 0);
      shield.castShadow = true;
      // Micro-USB port
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.44), MAT_CHROME);
      usb.position.set(1.36, 0.19, 0);
      // EN & BOOT buttons
      const enBtn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), MAT_CHARCOAL);
      enBtn.position.set(1.05, 0.15, -0.45);
      const bootBtn = enBtn.clone();
      bootBtn.position.z = 0.45;
      // Pin header plastic rails
      const hTop = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 0.14), MAT_DARK_PLASTIC);
      hTop.position.set(0.22, 0.2, -0.92);
      const hBot = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.14), MAT_DARK_PLASTIC);
      hBot.position.set(-0.12, 0.2, 0.92);
      // Blue status LED
      const blueLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.05, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.7 })
      );
      blueLed.position.set(0.68, 0.14, 0.42);
      root.add(shield, usb, enBtn, bootBtn, hTop, hBot, blueLed);
      break;
    }

    case 'multimeter': {
      // Professional dark-charcoal rubberized DMM with muted-yellow accent dial
      const holster = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.26, 1.72),
        new THREE.MeshStandardMaterial({ color: 0x2c2f34, roughness: 0.65, metalness: 0.05 })
      );
      holster.position.y = 0.13;
      holster.castShadow = true;
      holster.receiveShadow = true;
      const face = new THREE.Mesh(
        new THREE.BoxGeometry(1.08, 0.04, 1.56),
        new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.46, metalness: 0.08 })
      );
      face.position.y = 0.27;
      // Screen
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.36),
        new THREE.MeshStandardMaterial({
          map: createLcdScreenTexture('DMM · DC V', '0.00', 'V'),
          roughness: 0.25,
        })
      );
      screen.rotation.x = -Math.PI / 2;
      screen.position.set(0, 0.295, -0.45);
      refs.dmmScreenMesh = screen;
      // Rotary selector dial
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.09, 28), MAT_CHARCOAL);
      dial.position.set(0, 0.31, 0.18);
      const knobBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 0.48),
        new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.36, metalness: 0.12 })
      );
      knobBar.position.set(0, 0.36, 0.18);
      // Probe jacks
      const jackR = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), MAT_RED_PLASTIC);
      jackR.position.set(0.22, 0.29, 0.68);
      const jackB = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 16), MAT_BLACK_RUBBER);
      jackB.position.set(-0.22, 0.29, 0.68);
      root.add(holster, face, screen, dial, knobBar, jackR, jackB);
      break;
    }

    case 'battery_4aa': {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 0.24, 1.06),
        new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.68, metalness: 0.08 })
      );
      tray.position.y = 0.12;
      tray.castShadow = true;
      root.add(tray);
      // Four cylindrical AA cells
      for (let i = 0; i < 4; i++) {
        const z = -0.34 + i * 0.225;
        const cell = new THREE.Mesh(
          new THREE.CylinderGeometry(0.105, 0.105, 1.18, 16),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x22262b : 0x333940, roughness: 0.35, metalness: 0.25 })
        );
        cell.rotation.z = Math.PI / 2;
        cell.position.set(0, 0.21, z);
        cell.castShadow = true;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.106, 0.106, 0.24, 16),
          new THREE.MeshStandardMaterial({ color: 0xc5a03f, roughness: 0.3, metalness: 0.6 })
        );
        cap.rotation.z = Math.PI / 2;
        cap.position.set(i % 2 === 0 ? 0.48 : -0.48, 0.21, z);
        root.add(cell, cap);
      }
      const leadR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), MAT_RED_PLASTIC);
      leadR.position.set(0.35, 0.22, 0.56);
      const leadB = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), MAT_BLACK_RUBBER);
      leadB.position.set(-0.35, 0.22, 0.56);
      root.add(leadR, leadB);
      break;
    }

    case 'dc_bench_psu': {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.86, 1.08, 1.38),
        new THREE.MeshStandardMaterial({ color: 0x3c4652, roughness: 0.46, metalness: 0.25 })
      );
      body.position.y = 0.54;
      body.castShadow = true;
      const front = new THREE.Mesh(
        new THREE.BoxGeometry(1.74, 0.96, 0.06),
        new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.5 })
      );
      front.position.set(0, 0.54, 0.68);
      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.42),
        new THREE.MeshStandardMaterial({ map: createLcdScreenTexture('BENCH PSU', '5.00', 'V'), roughness: 0.25 })
      );
      lcd.position.set(-0.18, 0.72, 0.715);
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 20), MAT_BRUSHED_METAL);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.58, 0.68, 0.74);
      const postPos = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 16), MAT_RED_PLASTIC);
      postPos.rotation.x = Math.PI / 2;
      postPos.position.set(0.45, 0.26, 0.74);
      const postNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 16), MAT_BLACK_RUBBER);
      postNeg.rotation.x = Math.PI / 2;
      postNeg.position.set(-0.45, 0.26, 0.74);
      root.add(body, front, lcd, knob, postPos, postNeg);
      break;
    }

    case 'oled_display': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.06, 0.86),
        new THREE.MeshStandardMaterial({ color: 0x164e7a, roughness: 0.42, metalness: 0.18 })
      );
      pcb.position.y = 0.06;
      pcb.castShadow = true;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.05, 0.62),
        new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.14, metalness: 0.2 })
      );
      glass.position.set(0, 0.11, 0.06);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.46),
        new THREE.MeshStandardMaterial({ map: createOledTexture(), roughness: 0.18 })
      );
      screen.rotation.x = -Math.PI / 2;
      screen.position.set(0, 0.138, 0.06);
      const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.1), MAT_GOLD);
      hdr.position.set(0, 0.11, -0.36);
      root.add(pcb, glass, screen, hdr);
      break;
    }

    case 'lcd_16x2': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(2.06, 0.08, 0.92),
        new THREE.MeshStandardMaterial({ color: 0x1f623d, roughness: 0.45, metalness: 0.14 })
      );
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.18, 0.66),
        new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.4, metalness: 0.2 })
      );
      bezel.position.set(0, 0.2, 0);
      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(1.56, 0.46),
        new THREE.MeshStandardMaterial({ map: createLcdScreenTexture('CAREERPLUSE 16x2', '5.0V', 'OK'), roughness: 0.22 })
      );
      lcd.rotation.x = -Math.PI / 2;
      lcd.position.set(0, 0.295, 0);
      root.add(pcb, bezel, lcd);
      break;
    }

    case 'servo_sg90': {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.56, 0.42),
        new THREE.MeshPhysicalMaterial({ color: 0x1e64c8, roughness: 0.24, metalness: 0.05, clearcoat: 0.6, transparent: true, opacity: 0.92 })
      );
      body.position.y = 0.3;
      body.castShadow = true;
      const flange = new THREE.Mesh(
        new THREE.BoxGeometry(1.16, 0.07, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x1a56b0, roughness: 0.3 })
      );
      flange.position.y = 0.44;
      const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 18), MAT_CHROME);
      gear.position.set(0.2, 0.62, 0);
      const horn = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.06, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.4 })
      );
      horn.position.set(0.38, 0.69, 0);
      horn.castShadow = true;
      // Three-wire ribbon tail
      const cable = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.18), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 }));
      cable.position.set(0, 0.1, 0.3);
      root.add(body, flange, gear, horn, cable);
      break;
    }

    case 'dht11_sensor': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.06, 0.68),
        new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.48 })
      );
      pcb.position.y = 0.05;
      pcb.castShadow = true;
      const cage = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.38, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x1c7ed6, roughness: 0.34, metalness: 0.06 })
      );
      cage.position.set(0, 0.27, -0.06);
      cage.castShadow = true;
      // Perforation bars on top
      for (let i = -1; i <= 1; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.06), MAT_DARK_PLASTIC);
        slot.position.set(0, 0.465, -0.06 + i * 0.1);
        root.add(slot);
      }
      const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.1), MAT_GOLD);
      hdr.position.set(0, 0.11, 0.26);
      root.add(pcb, cage, hdr);
      break;
    }

    case 'hc_sr04': {
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.26, 0.07, 0.58),
        new THREE.MeshStandardMaterial({ color: 0x1c59a8, roughness: 0.42, metalness: 0.15 })
      );
      pcb.position.y = 0.22;
      pcb.castShadow = true;
      const leftCan = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 24), MAT_BRUSHED_METAL);
      leftCan.rotation.x = Math.PI / 2;
      leftCan.position.set(-0.34, 0.28, -0.18);
      leftCan.castShadow = true;
      const rightCan = leftCan.clone();
      rightCan.position.x = 0.34;
      const meshL = new THREE.Mesh(new THREE.CircleGeometry(0.18, 20), MAT_DARK_PLASTIC);
      meshL.position.set(-0.34, 0.28, -0.352);
      meshL.rotation.y = Math.PI;
      const meshR = meshL.clone();
      meshR.position.x = 0.34;
      const xtal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), MAT_CHROME);
      xtal.position.set(0, 0.29, 0);
      const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.08), MAT_GOLD);
      hdr.position.set(0, 0.1, 0.26);
      root.add(pcb, leftCan, rightCan, meshL, meshR, xtal, hdr);
      break;
    }

    case 'pin_header': {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.1, 0.14), MAT_DARK_PLASTIC);
      strip.position.y = 0.09;
      strip.castShadow = true;
      root.add(strip);
      for (let i = 0; i < 8; i++) {
        const x = -0.42 + i * 0.12;
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.28, 0.028), MAT_GOLD);
        pin.position.set(x, 0.16, 0);
        root.add(pin);
      }
      break;
    }

    case 'jst_connector': {
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.26, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.45 })
      );
      housing.position.y = 0.13;
      housing.castShadow = true;
      const wR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), MAT_RED_PLASTIC);
      wR.position.set(0.1, 0.18, 0.18);
      wR.rotation.x = Math.PI / 2;
      const wB = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), MAT_BLACK_RUBBER);
      wB.position.set(-0.1, 0.18, 0.18);
      wB.rotation.x = Math.PI / 2;
      root.add(housing, wR, wB);
      break;
    }

    case 'logic_analyzer': {
      const caseBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.22, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.42, metalness: 0.35 })
      );
      caseBody.position.y = 0.11;
      caseBody.castShadow = true;
      const accentBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 0.04, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xc7a42e, roughness: 0.35 })
      );
      accentBar.position.set(0, 0.23, -0.2);
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.32), MAT_CHROME);
      usb.position.set(-0.56, 0.12, 0);
      const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.54), MAT_GOLD);
      hdr.position.set(0.5, 0.12, 0);
      root.add(caseBody, accentBar, usb, hdr);
      break;
    }

    case 'arduino_nano': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.07, 0.86), new THREE.MeshStandardMaterial({ color: 0x1652a2, roughness: 0.42, metalness: 0.14 }));
      pcb.position.y = 0.1;
      pcb.castShadow = true;
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(2.12, 0.84),
        new THREE.MeshStandardMaterial({
          map: createSimpleBoardTexture('#1652A2', 'NANO', 'ATMEGA328P · 5V', maxAniso, ['D13', 'D9', 'D2'], ['5V', 'GND', 'A0']),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.138;
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.34), MAT_CHROME);
      usb.position.set(-0.96, 0.18, 0);
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.38), MAT_DARK_PLASTIC);
      ic.position.set(0.12, 0.17, 0);
      ic.rotation.y = Math.PI / 4;
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 14), MAT_CHROME);
      btn.position.set(0.62, 0.17, 0);
      root.add(pcb, top, usb, ic, btn);
      break;
    }

    case 'arduino_mega': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.09, 2.24), new THREE.MeshStandardMaterial({ color: 0x0d6574, roughness: 0.42, metalness: 0.16 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(4.1, 2.22),
        new THREE.MeshStandardMaterial({
          map: createSimpleBoardTexture('#0D6574', 'MEGA 2560', 'ATMEGA2560 · 54 I/O · 5V', maxAniso, ['D13', 'D9~', 'D2', 'TX1'], ['5V', 'GND', 'A0', 'A15']),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.127;
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.48), MAT_BRUSHED_METAL);
      usb.position.set(-1.86, 0.33, -0.45);
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.36), MAT_DARK_PLASTIC);
      barrel.position.set(-1.84, 0.29, 0.62);
      const ic = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.64), MAT_DARK_PLASTIC);
      ic.position.set(0.15, 0.17, 0.1);
      const hTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.16), MAT_DARK_PLASTIC);
      hTop.position.set(0.15, 0.21, -1.04);
      const hBot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.16), MAT_DARK_PLASTIC);
      hBot.position.set(0.15, 0.21, 1.04);
      const hEnd = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 1.9), MAT_DARK_PLASTIC);
      hEnd.position.set(1.82, 0.21, 0);
      root.add(pcb, top, usb, barrel, ic, hTop, hBot, hEnd);
      break;
    }

    case 'nodemcu_esp8266': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.08, 1.24), new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.48 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(2.42, 1.22),
        new THREE.MeshStandardMaterial({
          map: createSimpleBoardTexture('#1E2024', 'NodeMCU', 'ESP8266 · WI-FI · 3.3V', maxAniso, ['D1', 'D4', 'D7'], ['3V3', 'GND', 'A0']),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.123;
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.13, 0.72), MAT_BRUSHED_METAL);
      shield.position.set(-0.22, 0.18, 0);
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.36), MAT_CHROME);
      usb.position.set(1.1, 0.17, 0);
      root.add(pcb, top, shield, usb);
      break;
    }

    case 'rpi_pico': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.07, 1.0), new THREE.MeshStandardMaterial({ color: 0x1e7c44, roughness: 0.42, metalness: 0.14 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(2.52, 0.98),
        new THREE.MeshStandardMaterial({
          map: createSimpleBoardTexture('#1E7C44', 'Pi Pico', 'RP2040 · 3.3V DUAL ARM', maxAniso, ['GP0', 'GP15', 'GP22'], ['3V3', 'GND', 'GP26']),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.118;
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.38), MAT_DARK_PLASTIC);
      chip.position.set(0.08, 0.14, 0);
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.34), MAT_CHROME);
      usb.position.set(-1.14, 0.15, 0);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.2), new THREE.MeshStandardMaterial({ color: 0xf4f4f1 }));
      boot.position.set(-0.56, 0.15, -0.04);
      root.add(pcb, top, chip, usb, boot);
      break;
    }

    case 'stm32_bluepill': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.08, 1.04), new THREE.MeshStandardMaterial({ color: 0x174fa0, roughness: 0.42, metalness: 0.15 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(2.32, 1.02),
        new THREE.MeshStandardMaterial({
          map: createSimpleBoardTexture('#174FA0', 'STM32', 'CORTEX-M3 · 72MHZ', maxAniso, ['PC13', 'PB9', 'PA8'], ['3V3', 'GND', 'PA0']),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.123;
      const chip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), MAT_DARK_PLASTIC);
      chip.position.set(0, 0.16, 0);
      chip.rotation.y = Math.PI / 4;
      const jmp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.18), new THREE.MeshStandardMaterial({ color: 0xe7ce68 }));
      jmp.position.set(0.68, 0.16, 0);
      const usb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.34), MAT_CHROME);
      usb.position.set(-1.05, 0.16, 0);
      root.add(pcb, top, chip, jmp, usb);
      break;
    }

    case 'rpi_4': {
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.09, 2.3), new THREE.MeshStandardMaterial({ color: 0x1b7a44, roughness: 0.42, metalness: 0.15 }));
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const top = new THREE.Mesh(
        new THREE.PlaneGeometry(3.52, 2.28),
        new THREE.MeshStandardMaterial({
          map: createSimpleBoardTexture('#1B7A44', 'Raspberry Pi 4', 'MODEL B · 40-PIN GPIO · 3.3V', maxAniso, ['3V3', 'GND', 'G17', 'G18'], ['USB-C', 'HDMI', 'CSI', 'DSI']),
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.127;
      // SoC shield + RAM
      const soc = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.68), MAT_CHROME);
      soc.position.set(-0.25, 0.17, 0.1);
      // Ethernet + dual USB blocks
      const eth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.64), MAT_BRUSHED_METAL);
      eth.position.set(1.42, 0.38, -0.62);
      const usb1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.52), MAT_BRUSHED_METAL);
      usb1.position.set(1.44, 0.41, 0.12);
      const usb2 = usb1.clone();
      usb2.position.z = 0.72;
      // 40-pin GPIO rail
      const gpio = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 0.24), MAT_DARK_PLASTIC);
      gpio.position.set(-0.35, 0.22, -0.94);
      root.add(pcb, top, soc, eth, usb1, usb2, gpio);
      break;
    }

    case 'oscilloscope': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 0.96), new THREE.MeshStandardMaterial({ color: 0x3f4852, roughness: 0.45 }));
      box.position.y = 0.46;
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.58), new THREE.MeshStandardMaterial({ color: 0x101820, emissive: 0x183828, emissiveIntensity: 0.6 }));
      scr.position.set(-0.26, 0.5, 0.49);
      const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), MAT_CHROME);
      kn.rotation.x = Math.PI / 2;
      kn.position.set(0.55, 0.62, 0.5);
      root.add(box, scr, kn);
      break;
    }

    case 'dht22_sensor': {
      // White ventilated AM2302 enclosure with mounting tab and front grille louvers
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.86, 0.34),
        new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.44, metalness: 0.04 })
      );
      body.position.set(0, 0.48, 0);
      body.castShadow = true;
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.16, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xe6e5df, roughness: 0.55 })
      );
      tab.position.set(0, 0.98, -0.12);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 16), MAT_CHARCOAL);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, 0.98, -0.12);
      // Dark sensing cavity + horizontal louver slats
      const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.05), MAT_DARK_PLASTIC);
      cavity.position.set(0, 0.46, 0.155);
      root.add(body, tab, hole, cavity);
      for (let i = 0; i < 6; i++) {
        const slat = new THREE.Mesh(
          new THREE.BoxGeometry(0.54, 0.032, 0.055),
          new THREE.MeshStandardMaterial({ color: 0xeaeae4, roughness: 0.48 })
        );
        slat.position.set(0, 0.26 + i * 0.082, 0.17);
        root.add(slat);
      }
      // 3-pin lower header bar
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.14), MAT_DARK_PLASTIC);
      header.position.set(0, 0.06, 0.28);
      for (const px of [-0.24, 0, 0.24]) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), MAT_GOLD);
        pin.position.set(px, 0.08, 0.34);
        root.add(pin);
      }
      root.add(header);
      break;
    }

    case 'pir_sensor': {
      // Green HC-SR501 PCB base with faceted white Fresnel dome and 2 orange trimmer pots
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.08, 0.96),
        new THREE.MeshStandardMaterial({ color: 0x1c6b42, roughness: 0.46, metalness: 0.12 })
      );
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      const domeRim = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.07, 0.76),
        new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.4 })
      );
      domeRim.position.y = 0.14;
      const dome = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.35, 1),
        new THREE.MeshPhysicalMaterial({
          color: 0xf7f8f4,
          roughness: 0.32,
          metalness: 0.0,
          clearcoat: 0.35,
          transparent: true,
          opacity: 0.9,
        })
      );
      dome.scale.set(1, 0.85, 1);
      dome.position.y = 0.18;
      dome.castShadow = true;
      // Trim pots (Sensitivity & Time delay)
      const potMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42 });
      const pot1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), potMat);
      pot1.position.set(-0.34, 0.16, -0.34);
      const pot2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), potMat);
      pot2.position.set(0.34, 0.16, -0.34);
      const screw1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), MAT_CHROME);
      screw1.position.set(-0.34, 0.23, -0.34);
      const screw2 = screw1.clone();
      screw2.position.set(0.34, 0.23, -0.34);
      for (const px of [-0.26, 0, 0.26]) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.14, 0.032), MAT_GOLD);
        pin.position.set(px, 0.1, 0.44);
        root.add(pin);
      }
      root.add(pcb, domeRim, dome, pot1, pot2, screw1, screw2);
      break;
    }

    case 'stepper_28byj': {
      // Brushed metal drum + blue plastic connector block + offset brass gearbox shaft
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, 0.42, 28),
        MAT_BRUSHED_METAL
      );
      drum.position.set(0, 0.22, -0.04);
      drum.castShadow = true;
      // Mounting ears
      const earMat = MAT_CHROME;
      const earL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), earMat);
      earL.position.set(-0.5, 0.4, -0.04);
      const earR = earL.clone();
      earR.position.x = 0.5;
      // Offset gear boss + brass output shaft + white pointer arm
      const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 18), earMat);
      boss.position.set(0, 0.45, 0.12);
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0.52, 0.12);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 16), MAT_GOLD);
      const pointer = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.038, 0.09),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 })
      );
      pointer.position.set(0.16, 0.1, 0);
      rotorGroup.add(shaft, pointer);
      refs.motorRotor = rotorGroup;
      // Blue molded wire housing
      const blueCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.22, 0.26),
        new THREE.MeshStandardMaterial({ color: 0x1e66b8, roughness: 0.45 })
      );
      blueCap.position.set(0, 0.14, 0.42);
      root.add(drum, earL, earR, boss, rotorGroup, blueCap);
      break;
    }

    case 'l298n_driver': {
      // Iconic red PCB + big black aluminum finned heatsink + screw terminal blocks + pin headers
      const pcb = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.09, 1.56),
        new THREE.MeshStandardMaterial({ color: 0xa62626, roughness: 0.44, metalness: 0.14 })
      );
      pcb.position.y = 0.08;
      pcb.castShadow = true;
      // Heatsink base + cooling fins
      const hsMat = new THREE.MeshStandardMaterial({ color: 0x1d2025, metalness: 0.72, roughness: 0.34 });
      const hsBase = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 0.14), hsMat);
      hsBase.position.set(-0.08, 0.42, -0.22);
      hsBase.castShadow = true;
      root.add(hsBase);
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.34), hsMat);
        fin.position.set(-0.08 + i * 0.125, 0.42, -0.34);
        root.add(fin);
      }
      // Dual electrolytic capacitors
      const capMat = new THREE.MeshStandardMaterial({ color: 0x14171a, metalness: 0.25, roughness: 0.42 });
      const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.32, 16), capMat);
      cap1.position.set(-0.26, 0.27, 0.22);
      const cap2 = cap1.clone();
      cap2.position.set(0.18, 0.27, 0.22);
      // Blue screw terminal blocks for OUT1-OUT4 and VMS/GND/5V
      const termMat = new THREE.MeshStandardMaterial({ color: 0x1f5ca8, roughness: 0.45 });
      const outBlock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 1.18), termMat);
      outBlock.position.set(-0.66, 0.2, -0.15);
      const pwrBlock = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.26), termMat);
      pwrBlock.position.set(-0.15, 0.2, 0.64);
      // Logic input header strip
      const logicHdr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.05), MAT_DARK_PLASTIC);
      logicHdr.position.set(0.56, 0.18, 0);
      // Power LED dot
      const pwrLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.05, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xe11d48, emissiveIntensity: 1.2 })
      );
      pwrLed.position.set(0.32, 0.14, 0.48);
      root.add(pcb, cap1, cap2, outBlock, pwrBlock, logicHdr, pwrLed);
      break;
    }

    default: {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.8), MAT_CHARCOAL);
      box.position.y = 0.15;
      root.add(box);
    }
  }

  addTerminalAnchors(root, comp, typeId, terminalMeshes);
  return refs;
}

export function updateDmmTexture(screenMesh: THREE.Mesh, modeLabel: string, valueText: string, unit: string) {
  const mat = screenMesh.material as THREE.MeshStandardMaterial;
  const oldMap = mat.map;
  const newTex = createLcdScreenTexture(`DMM · ${modeLabel}`, valueText.replace(unit, '').trim() || '---', unit);
  mat.map = newTex;
  mat.needsUpdate = true;
  if (oldMap) oldMap.dispose();
}
