import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly to scale rendering cost (pixelRatio, shadows, transmission, frame pacing)
 * while preserving identical scene content, layout, and lighting intensity.
 */
export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedSoftwareGl = true;
  }
  return cachedSoftwareGl;
}

export function createPcbTexture(accentHex = '#f2b705', dark = false): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = dark ? '#161b22' : '#15342b';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven FR-4 substrate texture
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < size; y += 8) {
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 8) {
    ctx.fillRect(x, 0, 1, size);
  }

  // Copper/gold routed PCB traces
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = dark ? '#384353' : '#255c4b';
  ctx.lineWidth = 5;

  const paths = [
    [[40, 90], [150, 90], [190, 130], [190, 260]],
    [[472, 110], [360, 110], [320, 150], [320, 280]],
    [[60, 420], [160, 420], [210, 370], [210, 290]],
    [[452, 400], [340, 400], [300, 360], [300, 250]],
    [[120, 40], [120, 170], [160, 210]],
    [[392, 472], [392, 330], [345, 283]],
    [[256, 36], [256, 130]],
    [[256, 476], [256, 380]],
  ];

  for (const pts of paths) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }

  // Highlighted bus traces
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = 3;
  const accentPaths = [
    [[70, 256], [170, 256], [205, 220], [305, 220], [340, 256], [442, 256]],
    [[256, 70], [256, 160], [290, 194]],
    [[256, 442], [256, 345], [222, 311]],
  ];
  for (const pts of accentPaths) {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Gold-plated via pads
  const vias = [
    [40, 90], [190, 260], [472, 110], [320, 280], [60, 420], [452, 400],
    [120, 40], [392, 472], [70, 256], [442, 256], [256, 70], [256, 442],
    [150, 150], [362, 150], [150, 362], [362, 362],
  ];
  for (const [x, y] of vias) {
    ctx.fillStyle = '#e0b020';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark ? '#0d1117' : '#0d211b';
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp silkscreen markings
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '600 18px monospace';
  ctx.fillText('CP-LAB', 40, 56);
  ctx.fillText('REV.04', 404, 472);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBrushedRoughnessTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const v = 90 + Math.floor(Math.sin(y * 0.7) * 18 + Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createCodeMatrixTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#11161d';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(242, 183, 5, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  const rows = [
    { x: 26, w: 60, c: '#f2b705' },
    { x: 96, w: 110, c: '#94a3b8' },
    { x: 38, w: 140, c: '#cbd5e1' },
    { x: 38, w: 80, c: '#f2b705' },
    { x: 128, w: 72, c: '#64748b' },
    { x: 26, w: 170, c: '#e2e8f0' },
    { x: 38, w: 100, c: '#94a3b8' },
    { x: 38, w: 155, c: '#f2b705' },
    { x: 26, w: 90, c: '#cbd5e1' },
  ];

  rows.forEach((r, idx) => {
    const y = 38 + idx * 21;
    ctx.fillStyle = r.c;
    ctx.fillRect(r.x, y, r.w, 6);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#14181f';
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 3 === 0;
    const r0 = major ? 175 : 192;
    const r1 = 218;
    ctx.strokeStyle = i <= 22 ? '#f2b705' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = major ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
    ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(242,183,5,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('22°', c, c - 6);
  ctx.fillStyle = '#f2b705';
  ctx.font = '600 18px monospace';
  ctx.fillText('AUTO', c, c + 38);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(13, 15, 18, 0.34)');
  grad.addColorStop(0.55, 'rgba(13, 15, 18, 0.12)');
  grad.addColorStop(1, 'rgba(13, 15, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export interface BadgeMaterialSet {
  titanium: THREE.MeshPhysicalMaterial;
  charcoal: THREE.MeshStandardMaterial;
  brass: THREE.MeshPhysicalMaterial;
  copper: THREE.MeshStandardMaterial;
  chrome: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshStandardMaterial;
  pcb: THREE.MeshStandardMaterial;
  pcbDark: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  codeScreen: THREE.MeshStandardMaterial;
  dialFace: THREE.MeshStandardMaterial;
  darkAccent: THREE.MeshStandardMaterial;
  signalWire: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export type FinishMode = 'studio' | 'claimed' | 'locked';

export function createBadgeMaterialSet(
  mode: FinishMode = 'studio',
  maxAnisotropy = 4,
): BadgeMaterialSet {
  const isSoftware = detectSoftwareGl();
  const brushed = createBrushedRoughnessTexture();
  const pcbTex = createPcbTexture(mode === 'locked' ? '#7b8494' : '#f2b705', false);
  const pcbDarkTex = createPcbTexture(mode === 'locked' ? '#6c7585' : '#f2b705', true);
  const codeTex = createCodeMatrixTexture();
  const dialTex = createDialTexture();

  [brushed, pcbTex, pcbDarkTex, codeTex, dialTex].forEach((t) => {
    t.anisotropy = Math.max(1, Math.min(maxAnisotropy, 8));
  });

  const locked = mode === 'locked';
  const claimed = mode === 'claimed';

  const titanium = new THREE.MeshPhysicalMaterial({
    color: locked ? 0x8b929e : 0xcad0da,
    metalness: locked ? 0.6 : 0.92,
    roughness: locked ? 0.45 : 0.22,
    roughnessMap: brushed,
    clearcoat: locked ? 0 : 0.2,
    clearcoatRoughness: 0.35,
  });

  const charcoal = new THREE.MeshStandardMaterial({
    color: locked ? 0x3b4049 : 0x20252d,
    metalness: 0.42,
    roughness: 0.56,
  });

  const brass = new THREE.MeshPhysicalMaterial({
    color: locked ? 0x9c988c : claimed ? 0xeab61a : 0xd9aa22,
    metalness: locked ? 0.55 : 0.95,
    roughness: locked ? 0.48 : 0.18,
    roughnessMap: brushed,
    clearcoat: claimed ? 0.45 : 0.25,
    clearcoatRoughness: 0.16,
  });

  const copper = new THREE.MeshStandardMaterial({
    color: locked ? 0x7b7874 : 0xc87a4a,
    metalness: locked ? 0.5 : 0.88,
    roughness: 0.28,
  });

  const chrome = new THREE.MeshPhysicalMaterial({
    color: locked ? 0x98a0ac : 0xe4e8ef,
    metalness: 0.96,
    roughness: 0.12,
    clearcoat: 0.35,
  });

  const accent = new THREE.MeshStandardMaterial({
    color: locked ? 0x8d96a6 : 0xf2b705,
    metalness: locked ? 0.2 : 0.18,
    roughness: 0.32,
    emissive: locked ? 0x000000 : claimed ? 0xf2b705 : 0xc99200,
    emissiveIntensity: locked ? 0 : claimed ? 0.72 : 0.42,
  });

  const pcb = new THREE.MeshStandardMaterial({
    map: pcbTex,
    color: locked ? 0x8c949f : 0xffffff,
    metalness: 0.12,
    roughness: 0.68,
  });

  const pcbDark = new THREE.MeshStandardMaterial({
    map: pcbDarkTex,
    color: locked ? 0x8e95a0 : 0xffffff,
    metalness: 0.18,
    roughness: 0.58,
  });

  const ceramic = new THREE.MeshStandardMaterial({
    color: locked ? 0x4b515c : 0x1a1e24,
    metalness: 0.1,
    roughness: 0.72,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: locked ? 0xa3adbc : 0xf8fafc,
    metalness: 0,
    roughness: 0.08,
    transmission: isSoftware ? 0 : 0.84,
    transparent: true,
    opacity: isSoftware ? 0.36 : 0.92,
    ior: 1.52,
    thickness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    depthWrite: false,
  });

  const codeScreen = new THREE.MeshStandardMaterial({
    map: codeTex,
    emissive: locked ? 0x000000 : 0xf2b705,
    emissiveMap: codeTex,
    emissiveIntensity: locked ? 0 : 0.55,
    roughness: 0.28,
    metalness: 0.15,
  });

  const dialFace = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: locked ? 0x000000 : 0xf2b705,
    emissiveMap: dialTex,
    emissiveIntensity: locked ? 0 : 0.22,
    roughness: 0.22,
    metalness: 0.1,
  });

  const darkAccent = new THREE.MeshStandardMaterial({
    color: locked ? 0x525864 : 0x111419,
    metalness: 0.35,
    roughness: 0.62,
  });

  const signalWire = new THREE.MeshStandardMaterial({
    color: locked ? 0x7a8290 : 0xf2b705,
    metalness: 0.25,
    roughness: 0.28,
    emissive: locked ? 0x000000 : 0xe0a200,
    emissiveIntensity: locked ? 0 : 0.48,
  });

  const allMats = [
    titanium,
    charcoal,
    brass,
    copper,
    chrome,
    accent,
    pcb,
    pcbDark,
    ceramic,
    glass,
    codeScreen,
    dialFace,
    darkAccent,
    signalWire,
  ];
  const allTex = [brushed, pcbTex, pcbDarkTex, codeTex, dialTex];

  return {
    titanium,
    charcoal,
    brass,
    copper,
    chrome,
    accent,
    pcb,
    pcbDark,
    ceramic,
    glass,
    codeScreen,
    dialFace,
    darkAccent,
    signalWire,
    dispose: () => {
      allMats.forEach((m) => m.dispose());
      allTex.forEach((t) => t.dispose());
    },
  };
}
