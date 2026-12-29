import * as THREE from 'three';

export interface SceneMaterialSet {
  deckTop: THREE.MeshStandardMaterial;
  deckEdge: THREE.MeshStandardMaterial;
  metalLight: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  graphiteJoint: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  rockDark: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  grassAlt: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  pathBase: THREE.MeshStandardMaterial;
  pathGlowCyan: THREE.MeshStandardMaterial;
  pathGlowTeal: THREE.MeshStandardMaterial;
  cyanEmissive: THREE.MeshStandardMaterial;
  blueEmissive: THREE.MeshStandardMaterial;
  tealEmissive: THREE.MeshStandardMaterial;
  goldBrushed: THREE.MeshPhysicalMaterial;
  pcbGreen: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  buildingGlass: THREE.MeshStandardMaterial;
  robotWhite: THREE.MeshPhysicalMaterial;
  robotBlack: THREE.MeshStandardMaterial;
  robotVisor: THREE.MeshPhysicalMaterial;
  robotEyeCyan: THREE.MeshBasicMaterial;
  shadowPlane: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createSceneMaterials(
  deckMap: THREE.CanvasTexture,
  deckBump: THREE.CanvasTexture,
  rockMap: THREE.CanvasTexture,
  rockBump: THREE.CanvasTexture,
  windowMap: THREE.CanvasTexture,
  shadowMap: THREE.CanvasTexture,
): SceneMaterialSet {
  const deckTop = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deckMap,
    bumpMap: deckBump,
    bumpScale: 0.03,
    roughness: 0.42,
    metalness: 0.28,
  });

  const deckEdge = new THREE.MeshStandardMaterial({
    color: 0x52657d,
    roughness: 0.5,
    metalness: 0.58,
  });

  const metalLight = new THREE.MeshStandardMaterial({
    color: 0xd5dfe9,
    roughness: 0.34,
    metalness: 0.52,
  });

  const metalDark = new THREE.MeshStandardMaterial({
    color: 0x3b4d63,
    roughness: 0.46,
    metalness: 0.65,
  });

  const graphiteJoint = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.6,
  });

  const rock = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    map: rockMap,
    bumpMap: rockBump,
    bumpScale: 0.08,
    roughness: 0.9,
    metalness: 0.05,
    flatShading: true,
  });

  const rockDark = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.94,
    metalness: 0.06,
    flatShading: true,
  });

  const grass = new THREE.MeshStandardMaterial({
    color: 0x4aa366,
    roughness: 0.88,
    metalness: 0.02,
  });

  const grassAlt = new THREE.MeshStandardMaterial({
    color: 0x3b8c58,
    roughness: 0.9,
    metalness: 0.02,
  });

  const trunk = new THREE.MeshStandardMaterial({
    color: 0x7c5841,
    roughness: 0.92,
    metalness: 0.0,
  });

  const pathBase = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.36,
    metalness: 0.25,
  });

  const pathGlowCyan = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.1,
  });

  const pathGlowTeal = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x0d9488,
    emissiveIntensity: 0.7,
    roughness: 0.28,
    metalness: 0.12,
  });

  const cyanEmissive = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.0,
    roughness: 0.2,
    metalness: 0.15,
  });

  const blueEmissive = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.2,
  });

  const tealEmissive = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x0d9488,
    emissiveIntensity: 0.85,
    roughness: 0.24,
    metalness: 0.2,
  });

  const goldBrushed = new THREE.MeshPhysicalMaterial({
    color: 0xd9a838,
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  });

  const pcbGreen = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.42,
    metalness: 0.22,
  });

  const copper = new THREE.MeshStandardMaterial({
    color: 0xc27a45,
    roughness: 0.3,
    metalness: 0.85,
  });

  const buildingGlass = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: windowMap,
    roughness: 0.28,
    metalness: 0.35,
  });

  const robotWhite = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    roughness: 0.22,
    metalness: 0.32,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const robotBlack = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.58,
  });

  const robotVisor = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.75,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const robotEyeCyan = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
  });

  const shadowPlane = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.86,
  });

  const all: THREE.Material[] = [
    deckTop,
    deckEdge,
    metalLight,
    metalDark,
    graphiteJoint,
    rock,
    rockDark,
    grass,
    grassAlt,
    trunk,
    pathBase,
    pathGlowCyan,
    pathGlowTeal,
    cyanEmissive,
    blueEmissive,
    tealEmissive,
    goldBrushed,
    pcbGreen,
    copper,
    buildingGlass,
    robotWhite,
    robotBlack,
    robotVisor,
    robotEyeCyan,
    shadowPlane,
  ];

  return {
    deckTop,
    deckEdge,
    metalLight,
    metalDark,
    graphiteJoint,
    rock,
    rockDark,
    grass,
    grassAlt,
    trunk,
    pathBase,
    pathGlowCyan,
    pathGlowTeal,
    cyanEmissive,
    blueEmissive,
    tealEmissive,
    goldBrushed,
    pcbGreen,
    copper,
    buildingGlass,
    robotWhite,
    robotBlack,
    robotVisor,
    robotEyeCyan,
    shadowPlane,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
