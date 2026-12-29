import * as THREE from 'three';
import type { ModuleStatus } from '../types/course';

/**
 * Create a high-DPI circular checkpoint disk texture displaying the exact
 * module number, concentric metallic rings, and state-matched accent color.
 */
export function createCheckpointFaceTexture(
  code: string,
  status: ModuleStatus,
  isCapstone: boolean,
  anisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const palette = {
    completed: {
      outer: '#0d9488',
      ring: '#14b8a6',
      coreTop: '#0f766e',
      coreBot: '#042f2e',
      text: '#ecfeff',
      glow: 'rgba(20, 184, 166, 0.55)',
    },
    current: {
      outer: '#0284c7',
      ring: '#38bdf8',
      coreTop: '#0369a1',
      coreBot: '#0c2d57',
      text: '#ffffff',
      glow: 'rgba(56, 189, 248, 0.8)',
    },
    unlocked: {
      outer: '#1d4ed8',
      ring: '#60a5fa',
      coreTop: '#1e3a8a',
      coreBot: '#0f172a',
      text: '#f8fafc',
      glow: 'rgba(96, 165, 250, 0.45)',
    },
    locked: {
      outer: '#475569',
      ring: '#94a3b8',
      coreTop: '#334155',
      coreBot: '#1e293b',
      text: '#cbd5e1',
      glow: 'rgba(148, 163, 184, 0.25)',
    },
  }[status];

  // Outer brushed rim
  const rimGrad = ctx.createRadialGradient(cx, cy, size * 0.25, cx, cy, size * 0.5);
  rimGrad.addColorStop(0, palette.coreBot);
  rimGrad.addColorStop(0.76, '#cbd5e1');
  rimGrad.addColorStop(0.92, '#64748b');
  rimGrad.addColorStop(1, '#334155');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.495, 0, Math.PI * 2);
  ctx.fill();

  // State accent ring
  ctx.strokeStyle = isCapstone && status !== 'locked' ? '#eab308' : palette.ring;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.415, 0, Math.PI * 2);
  ctx.stroke();

  // Inner subtle glow
  ctx.strokeStyle = palette.glow;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.365, 0, Math.PI * 2);
  ctx.stroke();

  // Center medallion disk
  const coreGrad = ctx.createLinearGradient(0, size * 0.14, 0, size * 0.86);
  coreGrad.addColorStop(0, palette.coreTop);
  coreGrad.addColorStop(1, palette.coreBot);
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.345, 0, Math.PI * 2);
  ctx.fill();

  // Thin crisp inner bezel ring
  ctx.strokeStyle = isCapstone ? 'rgba(250, 204, 21, 0.85)' : 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.315, 0, Math.PI * 2);
  ctx.stroke();

  // Segmented precision ticks around outer core
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * size * 0.29, Math.sin(angle) * size * 0.29);
    ctx.lineTo(Math.cos(angle) * size * 0.33, Math.sin(angle) * size * 0.33);
    ctx.stroke();
  }
  ctx.restore();

  // Module number rotated cleanly for readable isometric camera view
  ctx.fillStyle = palette.text;
  ctx.font = '800 185px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, cx, cy + 8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, anisotropy);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Architectural metallic-slate deck texture giving floating platforms crisp
 * engineering seams and strong visual separation against the white dashboard.
 */
export function createDeckSurfaceTexture(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const c = colorCanvas.getContext('2d')!;

  c.fillStyle = '#dde5ef';
  c.fillRect(0, 0, size, size);

  // Subtle tile checker variance
  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step + y / step) % 2) === 0;
      c.fillStyle = alt ? '#e2e9f2' : '#d6e0ec';
      c.fillRect(x, y, step, step);
    }
  }

  // Crisp slate panel seams
  c.strokeStyle = 'rgba(71, 85, 105, 0.28)';
  c.lineWidth = 2;
  for (let i = 0; i <= size; i += step) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i, size);
    c.stroke();

    c.beginPath();
    c.moveTo(0, i);
    c.lineTo(size, i);
    c.stroke();
  }

  // Subtle circuit accent lines
  c.strokeStyle = 'rgba(14, 165, 233, 0.22)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 192);
  c.lineTo(192, 192);
  c.lineTo(256, 256);
  c.lineTo(512, 256);
  c.stroke();

  c.beginPath();
  c.moveTo(128, 0);
  c.lineTo(128, 128);
  c.lineTo(192, 192);
  c.stroke();

  // Micro corner rivets
  c.fillStyle = 'rgba(51, 65, 85, 0.35)';
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      c.beginPath();
      c.arc(x + 8, y + 8, 2, 0, Math.PI * 2);
      c.arc(x + step - 8, y + 8, 2, 0, Math.PI * 2);
      c.arc(x + 8, y + step - 8, 2, 0, Math.PI * 2);
      c.arc(x + step - 8, y + step - 8, 2, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const b = bumpCanvas.getContext('2d')!;
  b.fillStyle = '#909090';
  b.fillRect(0, 0, size, size);
  b.strokeStyle = '#383838';
  b.lineWidth = 3;
  for (let i = 0; i <= size; i += step) {
    b.beginPath();
    b.moveTo(i, 0);
    b.lineTo(i, size);
    b.stroke();
    b.beginPath();
    b.moveTo(0, i);
    b.lineTo(size, i);
    b.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.max(1, anisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

/**
 * Faceted cool-grey stone texture for island undersides so they carry rich
 * depth and contrast sharply against the bright white dashboard background.
 */
export function createRockTexture(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7e8fa3';
  ctx.fillRect(0, 0, size, size);

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const btx = bump.getContext('2d')!;
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random facets
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 14 + rand() * 34;
    const h = 10 + rand() * 24;
    const shade = Math.floor(104 + rand() * 48);
    ctx.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 26})`;
    ctx.fillRect(x, y, w, h);

    const bval = Math.floor(75 + rand() * 110);
    btx.fillStyle = `rgb(${bval}, ${bval}, ${bval})`;
    btx.fillRect(x, y, w, h);
  }

  // Horizontal strata seams
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.25)';
  ctx.lineWidth = 2;
  for (let y = 24; y < size; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + (rand() - 0.5) * 14);
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

/**
 * Soft radial elliptical ambient shadow plane placed directly beneath floating
 * platforms so the world hovers gracefully above the white dashboard backdrop.
 */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.49,
  );
  grad.addColorStop(0, 'rgba(30, 58, 95, 0.34)');
  grad.addColorStop(0.45, 'rgba(51, 78, 114, 0.16)');
  grad.addColorStop(0.75, 'rgba(100, 126, 160, 0.05)');
  grad.addColorStop(1, 'rgba(148, 163, 184, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Miniature smart-city window facade texture for Phase 02 IoT structures.
 */
export function createWindowGridTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d3dce7';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal concrete bands
  for (let row = 0; row < 8; row++) {
    const y = row * 32 + 6;
    for (let col = 0; col < 6; col++) {
      const x = col * 40 + 10;
      const lit = (row * 7 + col * 3) % 5 === 0;
      ctx.fillStyle = lit ? '#38bdf8' : '#1e3a5f';
      ctx.fillRect(x, y, 24, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x, y, 24, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crisp floating status badge sprite above each checkpoint (completed checkmark,
 * locked padlock, or gold capstone crown).
 */
export function createStatusSpriteTexture(
  kind: 'completed' | 'locked' | 'capstone' | 'current',
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  if (kind === 'completed') {
    ctx.shadowColor = 'rgba(13, 148, 136, 0.45)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 65);
    ctx.lineTo(58, 81);
    ctx.lineTo(86, 47);
    ctx.stroke();
  } else if (kind === 'locked') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Padlock shackle
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, 54, 15, Math.PI, 0, false);
    ctx.stroke();

    // Padlock body
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(42, 54, 44, 34, 8);
    ctx.fill();

    // Keyhole
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(cx, 69, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 2, 71, 4, 8);
  } else if (kind === 'capstone') {
    ctx.shadowColor = 'rgba(217, 119, 6, 0.45)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const outer = ((i * 72 - 90) * Math.PI) / 180;
      const inner = ((i * 72 - 54) * Math.PI) / 180;
      if (i === 0) ctx.moveTo(cx + Math.cos(outer) * 24, cy + Math.sin(outer) * 24);
      else ctx.lineTo(cx + Math.cos(outer) * 24, cy + Math.sin(outer) * 24);
      ctx.lineTo(cx + Math.cos(inner) * 10, cy + Math.sin(inner) * 10);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // Current subtle glowing beacon diamond
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Soft studio cool sky-blue / slate-mist backdrop gradient so metallic-white
 * floating islands, the white humanoid robot, and white UI cards stand out
 * unmistakably against the Course Map viewport.
 */
export function createMapBackdropTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const vert = ctx.createLinearGradient(0, 0, 0, height);
  vert.addColorStop(0, '#cfd4da');
  vert.addColorStop(0.5, '#dfe3e8');
  vert.addColorStop(1, '#c7cdd5');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, width, height);

  // Crisp light grey center lift fading into subtle charcoal-black studio vignette corners
  const radial = ctx.createRadialGradient(
    width * 0.52,
    height * 0.48,
    width * 0.1,
    width * 0.52,
    height * 0.48,
    width * 0.72,
  );
  radial.addColorStop(0, 'rgba(238, 240, 243, 0.55)');
  radial.addColorStop(0.58, 'rgba(180, 186, 194, 0.08)');
  radial.addColorStop(0.84, 'rgba(34, 38, 44, 0.28)');
  radial.addColorStop(1, 'rgba(17, 20, 24, 0.46)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

