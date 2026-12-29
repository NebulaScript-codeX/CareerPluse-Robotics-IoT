import * as THREE from 'three';

/**
 * Procedural PBR Material & Mechanical Geometry Library for Modules 13–18.
 * - Zero external image assets (all maps synthesized on offscreen Canvas).
 * - Raw offscreen HTMLCanvasElements are cached once at module level for speed,
 *   while every `createRealismKit()` call mints fresh `CanvasTexture` & `Material`
 *   instances so component unmounts can safely dispose GPU resources without ever
 *   affecting sibling WebGL views.
 * - Strictly additive: never imported by Modules 01–12.
 */

const _canvasCache = new Map<string, HTMLCanvasElement>();

function getOrMakeCanvas(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const existing = _canvasCache.get(key);
  if (existing) return existing;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  if (ctx) draw(ctx, w, h);
  _canvasCache.set(key, cv);
  return cv;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeTexFromCanvas(
  cv: HTMLCanvasElement,
  colorSpace: THREE.ColorSpace,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = colorSpace;
  t.wrapS = repeatX === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (repeatX !== 1 || repeatY !== 1) t.repeat.set(repeatX, repeatY);
  t.anisotropy = Math.min(8, Math.max(1, maxAniso));
  t.needsUpdate = true;
  return t;
}

/* ── Cached Procedural Canvas Generators ── */

function getBrushedCanvas(variant: 'light' | 'dark' | 'brass'): HTMLCanvasElement {
  return getOrMakeCanvas(`brushed_${variant}`, 256, 256, (ctx, w, h) => {
    const base = variant === 'light' ? '#c2cbd6' : variant === 'brass' ? '#c29837' : '#2a323d';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    const rnd = seededRand(variant === 'light' ? 101 : variant === 'brass' ? 202 : 303);
    for (let y = 0; y < h; y++) {
      const alpha = 0.03 + rnd() * 0.09;
      ctx.fillStyle = rnd() > 0.48 ? `rgba(255,255,255,${alpha.toFixed(3)})` : `rgba(0,0,0,${(alpha * 1.15).toFixed(3)})`;
      const x0 = Math.floor(rnd() * w * 0.3);
      const len = Math.floor(w * (0.45 + rnd() * 0.65));
      ctx.fillRect(x0, y, len, 1);
    }
    // Subtle machining cross-glint band
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.04)');
    grad.addColorStop(1, 'rgba(255,255,255,0.07)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

function getBrushedBumpCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('brushed_bump', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const rnd = seededRand(404);
    for (let y = 0; y < h; y++) {
      const v = Math.floor(96 + rnd() * 68);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, 1);
    }
  });
}

function getCastBumpCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('cast_bump', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const rnd = seededRand(505);
    for (let i = 0; i < 4200; i++) {
      const x = Math.floor(rnd() * w);
      const y = Math.floor(rnd() * h);
      const r = 1 + Math.floor(rnd() * 3);
      const v = Math.floor(88 + rnd() * 82);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, r, r);
    }
  });
}

function getCarbonCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('carbon_albedo', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#151920';
    ctx.fillRect(0, 0, w, h);
    const cell = 8;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const phase = ((x / cell) + (y / cell)) % 4;
        if (phase === 0 || phase === 1) {
          const g = ctx.createLinearGradient(x, y, x + cell, y);
          g.addColorStop(0, '#171c24');
          g.addColorStop(0.5, '#313946');
          g.addColorStop(1, '#191f28');
          ctx.fillStyle = g;
        } else {
          const g = ctx.createLinearGradient(x, y, x, y + cell);
          g.addColorStop(0, '#12161c');
          g.addColorStop(0.5, '#262d38');
          g.addColorStop(1, '#13171e');
          ctx.fillStyle = g;
        }
        ctx.fillRect(x, y, cell - 0.5, cell - 0.5);
      }
    }
  });
}

function getCarbonBumpCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('carbon_bump', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#606060';
    ctx.fillRect(0, 0, w, h);
    const cell = 8;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const phase = ((x / cell) + (y / cell)) % 4;
        ctx.fillStyle = phase < 2 ? '#b8b8b8' : '#707070';
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  });
}

function getRubberTreadCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('rubber_tread', 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0d0f12';
    for (let x = 0; x < w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 10, 0);
      ctx.lineTo(x + 22, h / 2);
      ctx.lineTo(x + 10, h);
      ctx.lineTo(x, h);
      ctx.lineTo(x + 12, h / 2);
      ctx.closePath();
      ctx.fill();
    }
    // Center circumferential groove
    ctx.fillRect(0, h / 2 - 4, w, 8);
  });
}

function getPcbDetailedCanvas(variant: 'green' | 'blue' | 'dark'): HTMLCanvasElement {
  return getOrMakeCanvas(`pcb_det_${variant}`, 512, 512, (ctx, w, h) => {
    const base = variant === 'green' ? '#0e4d39' : variant === 'blue' ? '#133a63' : '#181c22';
    const trace = variant === 'green' ? '#1b7a5a' : variant === 'blue' ? '#256099' : '#2a333f';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const rnd = seededRand(variant === 'green' ? 601 : variant === 'blue' ? 602 : 603);

    // Subtle ground-plane copper pour hatched grid
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < w; i += 16) {
      ctx.fillRect(i, 0, 1, h);
      ctx.fillRect(0, i, w, 1);
    }

    // Routed 45-degree bus traces
    ctx.strokeStyle = trace;
    ctx.lineCap = 'round';
    for (let i = 0; i < 34; i++) {
      ctx.lineWidth = i % 5 === 0 ? 5 : 2.5;
      const y = 20 + Math.floor(rnd() * (h - 40));
      const x1 = 16 + Math.floor(rnd() * 140);
      const jog = (rnd() > 0.5 ? 1 : -1) * (18 + Math.floor(rnd() * 44));
      const x2 = x1 + 60 + Math.floor(rnd() * 200);
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(x1, y);
      ctx.lineTo(x1 + Math.abs(jog), y + jog);
      ctx.lineTo(Math.min(w - 16, x2), y + jog);
      ctx.stroke();
    }

    // Gold vias + drill holes
    for (let i = 0; i < 42; i++) {
      const vx = 24 + Math.floor(rnd() * (w - 48));
      const vy = 24 + Math.floor(rnd() * (h - 48));
      ctx.fillStyle = '#c9a43b';
      ctx.beginPath();
      ctx.arc(vx, vy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d0c';
      ctx.beginPath();
      ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // SMD pad arrays & QFP footprints
    const drawSmdRow = (sx: number, sy: number, n: number, horiz: boolean) => {
      ctx.fillStyle = '#c8cfd6';
      for (let i = 0; i < n; i++) {
        if (horiz) ctx.fillRect(sx + i * 10, sy, 6, 12);
        else ctx.fillRect(sx, sy + i * 10, 12, 6);
      }
    };
    drawSmdRow(160, 180, 10, true);
    drawSmdRow(160, 290, 10, true);
    drawSmdRow(140, 196, 9, false);
    drawSmdRow(268, 196, 9, false);
    ctx.strokeStyle = 'rgba(241,245,249,0.68)';
    ctx.lineWidth = 2;
    ctx.strokeRect(156, 194, 108, 92);

    // Corner mounting holes
    const corners: [number, number][] = [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]];
    corners.forEach(([cx, cy]) => {
      ctx.fillStyle = '#d1ac42';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0a0e12';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Silkscreen border & board revision markings
    ctx.strokeStyle = 'rgba(241,245,249,0.58)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = 'rgba(241,245,249,0.82)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('REV 3.2  GND  +5V  +3V3  SCL  SDA', 48, h - 22);
    ctx.fillText('U1  MCU/NPU', 164, 244);
  });
}

function getVentGrilleCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('vent_grille', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#252d38';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0e1218';
    for (let y = 18; y < h - 18; y += 16) {
      ctx.fillRect(20, y, w - 40, 8);
      ctx.fillStyle = '#3a4656';
      ctx.fillRect(20, y + 8, w - 40, 2);
      ctx.fillStyle = '#0e1218';
    }
    ctx.strokeStyle = '#3d495a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  });
}

function getHazardCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('hazard_stripe_wear', 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#e09f14';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#181c21';
    for (let x = -64; x < w + 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 24, h);
      ctx.lineTo(x + 56, 0);
      ctx.lineTo(x + 32, 0);
      ctx.closePath();
      ctx.fill();
    }
    // Subtle industrial edge wear
    const rnd = seededRand(707);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 160; i++) {
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1.5);
    }
  });
}

function getWoodCrateCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('wood_crate', 256, 256, (ctx, w, h) => {
    const rnd = seededRand(808);
    const slats = 4;
    const sh = h / slats;
    const shades = ['#ab8153', '#9d7447', '#b68c5c', '#946b40'];
    for (let s = 0; s < slats; s++) {
      const y = s * sh;
      ctx.fillStyle = shades[s % shades.length];
      ctx.fillRect(0, y, w, sh - 3);
      for (let g = 0; g < 16; g++) {
        ctx.fillStyle = `rgba(52,32,14,${(0.05 + rnd() * 0.1).toFixed(3)})`;
        ctx.fillRect(0, y + rnd() * (sh - 4), w, 1 + rnd() * 2);
      }
      ctx.fillStyle = '#472f18';
      ctx.fillRect(0, y + sh - 3, w, 3);
    }
  });
}

function getCardboardCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('cardboard_box', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b98f61';
    ctx.fillRect(0, 0, w, h);
    const rnd = seededRand(909);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,244,220,0.07)' : 'rgba(80,50,20,0.07)';
      ctx.fillRect(rnd() * w, rnd() * h, 3, 2);
    }
    // Packing tape band
    ctx.fillStyle = 'rgba(209,179,130,0.68)';
    ctx.fillRect(0, h / 2 - 14, w, 28);
    // White shipping barcode sticker
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(24, 24, 92, 54);
    ctx.fillStyle = '#0f172a';
    for (let bx = 32; bx < 106; bx += 5) {
      ctx.fillRect(bx, 34, bx % 3 === 0 ? 3 : 1.5, 28);
    }
    ctx.font = 'bold 9px monospace';
    ctx.fillText('LOT #M13-482', 32, 72);
  });
}

function getRackUprightCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('rack_upright', 64, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f4b7a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0b1e33';
    for (let y = 12; y < h; y += 24) {
      ctx.fillRect(14, y, 10, 12);
      ctx.fillRect(40, y, 10, 12);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 0, 4, h);
    ctx.fillRect(w - 4, 0, 4, h);
  });
}

function getSolarGridCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('solar_cells_v2', 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#d4dbe4';
    ctx.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 4;
    const pad = 14;
    const cw = (w - pad * 2) / cols;
    const ch = (h - pad * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * cw + 2;
        const y = pad + r * ch + 2;
        const g = ctx.createLinearGradient(x, y, x + cw, y + ch);
        g.addColorStop(0, '#0b1e48');
        g.addColorStop(0.5, '#12316e');
        g.addColorStop(1, '#09183a');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cw - 4, ch - 4);
        // Silver micro-fingers
        ctx.fillStyle = 'rgba(203,213,225,0.22)';
        for (let fy = y + 8; fy < y + ch - 6; fy += 10) {
          ctx.fillRect(x + 2, fy, cw - 8, 1);
        }
        // Main busbars
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + cw * 0.28, y, 2, ch - 4);
        ctx.fillRect(x + cw * 0.68, y, 2, ch - 4);
      }
    }
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  });
}

function getConcretePadCanvas(): HTMLCanvasElement {
  return getOrMakeCanvas('concrete_pad', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b96a5';
    ctx.fillRect(0, 0, w, h);
    const rnd = seededRand(1111);
    for (let i = 0; i < 2400; i++) {
      const shade = rnd() > 0.5 ? 255 : 20;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${(0.03 + rnd() * 0.06).toFixed(3)})`;
      ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 2, 2 + rnd() * 2);
    }
    ctx.strokeStyle = 'rgba(30,41,59,0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
}

/* ── Public Label / Backlit HMI Display Texture Factory ── */

export function makeDisplayCanvasTexture(
  title: string,
  sub: string,
  bg = '#0c1522',
  fg = '#f1f5f9',
  accent = '#38bdf8',
  maxAniso = 4,
  footer?: string
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, bg);
  grad.addColorStop(1, '#080e18');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle scanline grid for LCD realism
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 512, 1);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);

  // Corner status bar
  ctx.fillStyle = accent;
  ctx.fillRect(24, 24, 18, 18);
  ctx.fillStyle = 'rgba(226,232,240,0.68)';
  ctx.font = 'bold 16px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ONLINE', 52, 39);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "IBM Plex Mono", monospace';
  ctx.fillText(title, 256, 126);

  ctx.fillStyle = accent;
  ctx.font = '600 24px "IBM Plex Mono", monospace';
  ctx.fillText(sub, 256, 174);

  if (footer) {
    ctx.fillStyle = 'rgba(203,213,225,0.65)';
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillText(footer, 256, 218);
  }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return t;
}

/* ── Per-Build Realism Material Kit ── */

export interface RealismKit {
  maxAniso: number;
  anodizedSilver: THREE.MeshStandardMaterial;
  anodizedDark: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
  cabinetSlate: THREE.MeshStandardMaterial;
  cabinetDoor: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshPhysicalMaterial;
  safetyOrange: THREE.MeshStandardMaterial;
  rackBlue: THREE.MeshStandardMaterial;
  cobaltBlue: THREE.MeshStandardMaterial;
  cyanAccent: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  rubberMatte: THREE.MeshStandardMaterial;
  carbon: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  absBlack: THREE.MeshStandardMaterial;
  absCoolGrey: THREE.MeshStandardMaterial;
  pcbGreen: THREE.MeshStandardMaterial;
  pcbBlue: THREE.MeshStandardMaterial;
  pcbDark: THREE.MeshStandardMaterial;
  opticSmoked: THREE.MeshPhysicalMaterial;
  lensBlue: THREE.MeshPhysicalMaterial;
  lensThermal: THREE.MeshPhysicalMaterial;
  lensIr: THREE.MeshStandardMaterial;
  suctionBlue: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  ventGrille: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  cardboard: THREE.MeshStandardMaterial;
  solar: THREE.MeshStandardMaterial;
  rackUpright: THREE.MeshStandardMaterial;
  concretePad: THREE.MeshStandardMaterial;
  redPaint: THREE.MeshPhysicalMaterial;
  bluePaint: THREE.MeshPhysicalMaterial;
  led: (color: number, intensity?: number) => THREE.MeshStandardMaterial;
}

export function createRealismKit(maxAniso = 4): RealismKit {
  const brushedBump = makeTexFromCanvas(getBrushedBumpCanvas(), THREE.NoColorSpace, maxAniso, 2, 2);
  const castBump = makeTexFromCanvas(getCastBumpCanvas(), THREE.NoColorSpace, maxAniso, 2, 2);
  const carbonMap = makeTexFromCanvas(getCarbonCanvas(), THREE.SRGBColorSpace, maxAniso, 3, 3);
  const carbonBump = makeTexFromCanvas(getCarbonBumpCanvas(), THREE.NoColorSpace, maxAniso, 3, 3);
  const treadMap = makeTexFromCanvas(getRubberTreadCanvas(), THREE.SRGBColorSpace, maxAniso, 3, 1);

  return {
    maxAniso,
    anodizedSilver: new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      map: makeTexFromCanvas(getBrushedCanvas('light'), THREE.SRGBColorSpace, maxAniso, 2, 2),
      bumpMap: brushedBump,
      bumpScale: 0.006,
      metalness: 0.86,
      roughness: 0.26,
    }),
    anodizedDark: new THREE.MeshStandardMaterial({
      color: 0x3b4553,
      map: makeTexFromCanvas(getBrushedCanvas('dark'), THREE.SRGBColorSpace, maxAniso, 2, 2),
      bumpMap: brushedBump,
      bumpScale: 0.006,
      metalness: 0.72,
      roughness: 0.34,
    }),
    brushedSteel: new THREE.MeshStandardMaterial({
      color: 0xb0bccb,
      map: makeTexFromCanvas(getBrushedCanvas('light'), THREE.SRGBColorSpace, maxAniso, 3, 3),
      bumpMap: brushedBump,
      bumpScale: 0.009,
      metalness: 0.9,
      roughness: 0.3,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe8edf3,
      metalness: 0.96,
      roughness: 0.12,
    }),
    castIron: new THREE.MeshStandardMaterial({
      color: 0x262d37,
      bumpMap: castBump,
      bumpScale: 0.014,
      metalness: 0.62,
      roughness: 0.46,
    }),
    cabinetSlate: new THREE.MeshStandardMaterial({
      color: 0x334155,
      bumpMap: castBump,
      bumpScale: 0.01,
      metalness: 0.42,
      roughness: 0.42,
    }),
    cabinetDoor: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      bumpMap: castBump,
      bumpScale: 0.008,
      metalness: 0.14,
      roughness: 0.48,
    }),
    safetyYellow: new THREE.MeshPhysicalMaterial({
      color: 0xdca010,
      bumpMap: castBump,
      bumpScale: 0.004,
      metalness: 0.18,
      roughness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
    }),
    safetyOrange: new THREE.MeshStandardMaterial({
      color: 0xd15616,
      bumpMap: castBump,
      bumpScale: 0.008,
      metalness: 0.18,
      roughness: 0.4,
    }),
    rackBlue: new THREE.MeshStandardMaterial({
      color: 0x1e4d7e,
      bumpMap: castBump,
      bumpScale: 0.007,
      metalness: 0.52,
      roughness: 0.38,
    }),
    cobaltBlue: new THREE.MeshStandardMaterial({
      color: 0x1d4f91,
      bumpMap: brushedBump,
      bumpScale: 0.004,
      metalness: 0.48,
      roughness: 0.3,
    }),
    cyanAccent: new THREE.MeshStandardMaterial({
      color: 0x0b7aa1,
      metalness: 0.42,
      roughness: 0.28,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x20242b,
      map: treadMap,
      bumpMap: treadMap,
      bumpScale: 0.022,
      metalness: 0.02,
      roughness: 0.92,
    }),
    rubberMatte: new THREE.MeshStandardMaterial({
      color: 0x1b1f26,
      bumpMap: castBump,
      bumpScale: 0.008,
      metalness: 0.02,
      roughness: 0.88,
    }),
    carbon: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: carbonMap,
      bumpMap: carbonBump,
      bumpScale: 0.012,
      metalness: 0.34,
      roughness: 0.34,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd6ad42,
      map: makeTexFromCanvas(getBrushedCanvas('brass'), THREE.SRGBColorSpace, maxAniso, 1, 1),
      bumpMap: brushedBump,
      bumpScale: 0.005,
      metalness: 0.9,
      roughness: 0.24,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xb8662e,
      bumpMap: brushedBump,
      bumpScale: 0.006,
      metalness: 0.88,
      roughness: 0.26,
    }),
    absBlack: new THREE.MeshStandardMaterial({
      color: 0x20262e,
      bumpMap: castBump,
      bumpScale: 0.006,
      metalness: 0.06,
      roughness: 0.56,
    }),
    absCoolGrey: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      bumpMap: castBump,
      bumpScale: 0.006,
      metalness: 0.08,
      roughness: 0.5,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeTexFromCanvas(getPcbDetailedCanvas('green'), THREE.SRGBColorSpace, maxAniso),
      roughness: 0.4,
      metalness: 0.16,
    }),
    pcbBlue: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeTexFromCanvas(getPcbDetailedCanvas('blue'), THREE.SRGBColorSpace, maxAniso),
      roughness: 0.4,
      metalness: 0.18,
    }),
    pcbDark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: makeTexFromCanvas(getPcbDetailedCanvas('dark'), THREE.SRGBColorSpace, maxAniso),
      roughness: 0.42,
      metalness: 0.18,
    }),
    opticSmoked: new THREE.MeshPhysicalMaterial({
      color: 0x0b1526,
      roughness: 0.06,
      metalness: 0.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.95,
    }),
    lensBlue: new THREE.MeshPhysicalMaterial({
      color: 0x0b4f8a,
      emissive: 0x07264a,
      emissiveIntensity: 0.35,
      roughness: 0.05,
      metalness: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    }),
    lensThermal: new THREE.MeshPhysicalMaterial({
      color: 0x9a3412,
      emissive: 0xf97316,
      emissiveIntensity: 0.38,
      roughness: 0.08,
      metalness: 0.6,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
    lensIr: new THREE.MeshStandardMaterial({
      color: 0x5c1111,
      emissive: 0xef4444,
      emissiveIntensity: 0.55,
      roughness: 0.16,
      metalness: 0.35,
    }),
    suctionBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.52,
      metalness: 0.05,
    }),
    hazard: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getHazardCanvas(), THREE.SRGBColorSpace, maxAniso, 2, 1),
      roughness: 0.52,
      metalness: 0.08,
    }),
    ventGrille: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getVentGrilleCanvas(), THREE.SRGBColorSpace, maxAniso),
      bumpMap: makeTexFromCanvas(getVentGrilleCanvas(), THREE.NoColorSpace, maxAniso),
      bumpScale: 0.015,
      roughness: 0.5,
      metalness: 0.55,
    }),
    wood: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getWoodCrateCanvas(), THREE.SRGBColorSpace, maxAniso),
      bumpMap: makeTexFromCanvas(getWoodCrateCanvas(), THREE.NoColorSpace, maxAniso),
      bumpScale: 0.012,
      roughness: 0.78,
      metalness: 0.02,
    }),
    cardboard: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getCardboardCanvas(), THREE.SRGBColorSpace, maxAniso),
      roughness: 0.86,
      metalness: 0.0,
    }),
    solar: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getSolarGridCanvas(), THREE.SRGBColorSpace, maxAniso),
      roughness: 0.18,
      metalness: 0.56,
    }),
    rackUpright: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getRackUprightCanvas(), THREE.SRGBColorSpace, maxAniso, 1, 3),
      roughness: 0.36,
      metalness: 0.56,
    }),
    concretePad: new THREE.MeshStandardMaterial({
      map: makeTexFromCanvas(getConcretePadCanvas(), THREE.SRGBColorSpace, maxAniso, 2, 2),
      roughness: 0.84,
      metalness: 0.04,
    }),
    redPaint: new THREE.MeshPhysicalMaterial({
      color: 0xc8232c,
      roughness: 0.26,
      metalness: 0.14,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    }),
    bluePaint: new THREE.MeshPhysicalMaterial({
      color: 0x1d5bbf,
      roughness: 0.26,
      metalness: 0.14,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    }),
    led: (color: number, intensity = 0.95) =>
      new THREE.MeshStandardMaterial({
        color,
        emissive: new THREE.Color(color),
        emissiveIntensity: intensity,
        roughness: 0.2,
        metalness: 0.08,
      }),
  };
}

/* ── Procedural Mechanical Geometry Helpers ── */

export function makeBeveledBoxGeo(w: number, h: number, d: number, radius = 0.03, bevel = 0.015): THREE.ExtrudeGeometry {
  const hw = Math.max(0.005, w / 2 - bevel);
  const hh = Math.max(0.005, h / 2 - bevel);
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const depth = Math.max(0.004, d - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  return geo;
}

export function addBeveledBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  radius = 0.025,
  bevel = 0.012
): THREE.Mesh {
  const mesh = new THREE.Mesh(makeBeveledBoxGeo(w, h, d, radius, bevel), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function addBoxM(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addCylM(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  seg = 24
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addHexBoltRing(
  parent: THREE.Object3D,
  radius: number,
  y: number,
  count: number,
  boltR: number,
  boltH: number,
  mat: THREE.Material,
  offsetX = 0,
  offsetZ = 0
): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = addCylM(parent, boltR, boltR, boltH, offsetX + Math.cos(a) * radius, y, offsetZ + Math.sin(a) * radius, mat, 6);
    out.push(b);
  }
  return out;
}

export function addCoolingFins(
  parent: THREE.Object3D,
  count: number,
  span: number,
  finW: number,
  finH: number,
  finD: number,
  y: number,
  mat: THREE.Material,
  zOffset = 0
): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const step = count > 1 ? span / (count - 1) : 0;
  for (let i = 0; i < count; i++) {
    const x = count > 1 ? -span / 2 + i * step : 0;
    out.push(addBoxM(parent, finW, finH, finD, x, y, zOffset, mat));
  }
  return out;
}

export function addPinHeader(
  parent: THREE.Object3D,
  cols: number,
  rows: number,
  x: number,
  y: number,
  z: number,
  goldMat: THREE.Material,
  plasticMat: THREE.Material,
  pitch = 0.048
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addBoxM(g, cols * pitch + 0.02, 0.032, rows * pitch + 0.02, 0, 0.016, 0, plasticMat);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const px = (c - (cols - 1) / 2) * pitch;
      const pz = (r - (rows - 1) / 2) * pitch;
      addBoxM(g, 0.012, 0.078, 0.012, px, 0.055, pz, goldMat);
    }
  }
  parent.add(g);
  return g;
}

export function addRj45Port(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  shieldMat: THREE.Material,
  recessMat: THREE.Material,
  ledMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addBoxM(g, 0.145, 0.115, 0.11, 0, 0, 0, shieldMat);
  addBoxM(g, 0.105, 0.068, 0.02, 0, -0.008, 0.05, recessMat);
  addBoxM(g, 0.042, 0.022, 0.022, 0, 0.032, 0.05, recessMat);
  if (ledMat) {
    addBoxM(g, 0.026, 0.018, 0.014, -0.044, 0.045, 0.054, ledMat);
  }
  parent.add(g);
  return g;
}

export function addCableTube(
  parent: THREE.Object3D,
  pts: [number, number, number][],
  radius: number,
  mat: THREE.Material,
  tubularSegs = 20
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, 8, false), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addGearDisc(
  parent: THREE.Object3D,
  outerR: number,
  innerR: number,
  depth: number,
  teeth: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.7;
    if (i === 0) shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    else shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.08, bevelSize: 0.005, bevelSegments: 1 });
  geo.center();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addDisplayPanel(
  parent: THREE.Object3D,
  w: number,
  h: number,
  tex: THREE.CanvasTexture,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  emissiveIntensity = 0.55
): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity,
    roughness: 0.16,
    metalness: 0.08,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

export function addLedDot(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
  kit: RealismKit,
  statusLeds?: THREE.MeshStandardMaterial[],
  radius = 0.032
): THREE.Mesh {
  const mat = kit.led(color, 0.92);
  if (statusLeds) statusLeds.push(mat);
  const bezel = addCylM(parent, radius * 1.25, radius * 1.35, radius * 0.6, x, y - radius * 0.25, z, kit.anodizedDark, 10);
  void bezel;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), mat);
  dot.position.set(x, y, z);
  parent.add(dot);
  return dot;
}

export function addDetailedWheel(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  width: number,
  kit: RealismKit,
  axis: 'x' | 'z' = 'z'
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 28), kit.rubber);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, width * 1.06, 20), kit.anodizedSilver);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, width * 1.16, 12), kit.brass);
  const flange = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.66, radius * 0.045, 8, 22), kit.anodizedDark);
  flange.position.y = width * 0.48;
  flange.rotation.x = Math.PI / 2;
  const flange2 = flange.clone();
  flange2.position.y = -width * 0.48;
  // Spokes for clear visual spin feedback
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.56, width * 1.09, radius * 0.1), kit.anodizedDark);
    spoke.position.set(Math.cos(a) * radius * 0.36, 0, Math.sin(a) * radius * 0.36);
    spoke.rotation.y = -a;
    g.add(spoke);
  }
  tire.castShadow = true;
  rim.castShadow = true;
  hub.castShadow = true;
  g.add(tire, rim, hub, flange, flange2);
  if (axis === 'z') {
    g.rotation.x = Math.PI / 2;
  } else {
    g.rotation.z = Math.PI / 2;
  }
  parent.add(g);
  return g;
}

export function addDetailedServoJoint(
  parent: THREE.Object3D,
  radius: number,
  width: number,
  bodyMat: THREE.Material,
  capMat: THREE.Material,
  boltMat: THREE.Material,
  x = 0,
  y = 0,
  z = 0
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 26), bodyMat);
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  [-width / 2 - 0.015, width / 2 + 0.015].forEach((cx) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.78, 0.036, 20), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = cx;
    cap.castShadow = true;
    g.add(cap);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.09, radius * 0.09, 0.025, 6), boltMat);
      b.rotation.z = Math.PI / 2;
      b.position.set(cx + (cx > 0 ? 0.02 : -0.02), Math.cos(a) * radius * 0.56, Math.sin(a) * radius * 0.56);
      g.add(b);
    }
  });
  parent.add(g);
  return g;
}

export function buildDetailedRoboticArm(
  root: THREE.Group,
  kit: RealismKit,
  isUrdf: boolean,
  statusLeds: THREE.MeshStandardMaterial[]
): { waist: THREE.Group; shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group } {
  const bodyPaint = isUrdf ? kit.cabinetDoor : kit.safetyYellow;
  const accent = isUrdf ? kit.cobaltBlue : kit.castIron;
  const trim = isUrdf ? kit.anodizedDark : kit.absBlack;

  // Cast pedestal base + chamfered mounting skirt + 8 hex anchor bolts
  addCylM(root, 0.44, 0.5, 0.12, 0, 0.06, 0, kit.castIron, 32);
  addCylM(root, 0.36, 0.4, 0.06, 0, 0.15, 0, kit.anodizedDark, 28);
  addHexBoltRing(root, 0.43, 0.135, 8, 0.028, 0.045, kit.chrome);
  // Junction box + M12 umbilical cable gland on base
  addBeveledBox(root, 0.24, 0.14, 0.18, -0.34, 0.16, 0, kit.cabinetSlate, 0.02, 0.008);
  addCableTube(root, [[-0.44, 0.14, 0], [-0.56, 0.12, -0.14], [-0.54, 0.04, -0.28]], 0.026, kit.rubberMatte, 14);

  // J1 rotating waist turret
  const waist = new THREE.Group();
  waist.position.set(0, 0.18, 0);
  root.add(waist);

  addCylM(waist, 0.29, 0.33, 0.26, 0, 0.13, 0, bodyPaint, 28);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.024, 10, 28), accent);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.02;
  waist.add(collar);
  // Rear counterbalance servo housing
  addBeveledBox(waist, 0.34, 0.24, 0.24, 0, 0.26, -0.2, kit.castIron, 0.03, 0.012);
  addCoolingFins(waist, 6, 0.24, 0.018, 0.18, 0.05, 0.26, kit.anodizedDark, -0.32);

  // J2 shoulder servo drum
  const shoulder = new THREE.Group();
  shoulder.position.set(0, 0.34, 0);
  shoulder.rotation.x = -0.3;
  waist.add(shoulder);
  addDetailedServoJoint(shoulder, 0.175, 0.38, kit.castIron, accent, kit.chrome);

  // Ribbed cast lower boom (tapered + side gusset ribs)
  addBeveledBox(shoulder, 0.18, 0.72, 0.21, 0, 0.38, 0, bodyPaint, 0.03, 0.014);
  [-0.095, 0.095].forEach((sx) => {
    addBoxM(shoulder, 0.025, 0.52, 0.09, sx, 0.38, 0, trim);
  });
  // Warning stripe collar & corrugated dress-pack cable
  addBoxM(shoulder, 0.215, 0.055, 0.23, 0, 0.16, 0, kit.hazard);
  addCableTube(
    shoulder,
    [[0, 0.08, -0.18], [-0.14, 0.38, -0.19], [-0.08, 0.7, -0.16]],
    0.028,
    kit.rubberMatte,
    18
  );

  // J3 elbow housing & forearm
  const elbow = new THREE.Group();
  elbow.position.set(0, 0.74, 0);
  elbow.rotation.x = 1.05;
  shoulder.add(elbow);
  addDetailedServoJoint(elbow, 0.135, 0.3, kit.castIron, accent, kit.chrome);

  addBeveledBox(elbow, 0.13, 0.58, 0.145, 0, 0.31, 0, bodyPaint, 0.025, 0.012);
  addBoxM(elbow, 0.148, 0.04, 0.165, 0, 0.44, 0, accent);
  addCableTube(
    elbow,
    [[0, 0.04, -0.14], [0.1, 0.3, -0.13], [0, 0.58, -0.1]],
    0.02,
    kit.cobaltBlue,
    16
  );

  // J4–J6 wrist cluster & parallel jaw gripper
  const wrist = new THREE.Group();
  wrist.position.set(0, 0.62, 0);
  elbow.add(wrist);
  addCylM(wrist, 0.082, 0.095, 0.14, 0, 0.04, 0, kit.castIron, 20);
  addCylM(wrist, 0.072, 0.072, 0.042, 0, 0.13, 0, kit.chrome, 18);
  addBeveledBox(wrist, 0.2, 0.048, 0.082, 0, 0.17, 0, trim, 0.01, 0.006);
  // Machined gripper jaws with rubber pads
  [-0.068, 0.068].forEach((jx) => {
    addBoxM(wrist, 0.028, 0.15, 0.048, jx, 0.25, 0, kit.anodizedSilver);
    addBoxM(wrist, 0.014, 0.1, 0.042, jx > 0 ? jx - 0.018 : jx + 0.018, 0.26, 0, kit.rubberMatte);
  });

  addLedDot(waist, 0.23, 0.21, 0.24, 0x22c55e, kit, statusLeds, 0.028);
  addLedDot(waist, -0.23, 0.21, 0.24, isUrdf ? 0x38bdf8 : 0xf59e0b, kit, statusLeds, 0.024);

  return { waist, shoulder, elbow, wrist };
}

/* ── Scoped Modules 13–18 Asset Registries & Studio Lighting / Shadow Rig ── */

export const M13_TO_18_COMPONENT_IDS: ReadonlySet<string> = new Set([
  // M13
  'lidar_scanner_2d', 'differential_robot_bot', 'warehouse_rack', 'delivery_station', 'charging_dock', 'obstacle_crate',
  // M14
  'ros2_compute_unit', 'dds_broker_switch', 'ros2_lidar_3d', 'ros2_urdf_arm', 'gazebo_sim_beacon', 'ros2_mobile_base', 'imu_9dof_sensor',
  // M15
  'edge_ai_jetson', 'stereo_depth_camera', 'vision_ring_light', 'ai_sorting_bin', 'smart_camera_sensor', 'object_token_red', 'object_token_blue',
  // M16
  'industrial_arm_6axis', 'vacuum_gripper_tool', 'robot_controller_cab', 'safety_light_curtain', 'estop_pedestal', 'safety_fence_panel', 'pallet_workcell_table',
  // M17
  'dt_sync_gateway', 'dt_turbine_asset', 'dt_cnc_spindle', 'dt_thermal_camera', 'dt_telemetry_mirror', 'dt_current_clamp', 'dt_fault_injector',
  // M18
  'quadcopter_uav', 'swarm_leader_bot', 'swarm_follower_bot', 'smart_traffic_node', 'solar_weather_mast', 'agri_valve_actuator', 'drone_landing_pad',
]);

export const M13_TO_18_STUDIO_MODEL_IDS: ReadonlySet<string> = new Set([
  // M13
  'autonomous_amr', 'line_track_arena',
  // M14
  'ros2_robot_stack', 'urdf_arm_6dof',
  // M15
  'edge_ai_camera', 'ai_sorting_cell',
  // M16
  'industrial_arm_6dof',
  // M17
  'digital_twin_machine',
  // M18
  'quadcopter_drone', 'smart_city_block', 'agri_sensor_zone',
]);

export const M13_TO_18_INSPECT_MODEL_IDS: ReadonlySet<string> = new Set([
  'autonomous_robot',
  'ros2_compute_rig',
  'edge_ai_camera_unit',
  'industrial_arm_cell',
  'digital_twin_turbine',
  'quadcopter_uav_rig',
]);

/**
 * High-contrast two-tier radial Ambient Occlusion contact shadow texture:
 * crisp dark umbra core directly under hardware footprints + soft penumbra apron.
 */
export function makeLayeredContactShadowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Broad soft studio bounce occlusion
  const outer = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
  outer.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
  outer.addColorStop(0.45, 'rgba(15, 23, 42, 0.14)');
  outer.addColorStop(0.78, 'rgba(15, 23, 42, 0.04)');
  outer.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 512, 512);

  // Tight dark contact core directly beneath pedestals / tires / chassis
  const core = ctx.createRadialGradient(256, 256, 6, 256, 256, 128);
  core.addColorStop(0, 'rgba(10, 15, 26, 0.44)');
  core.addColorStop(0.5, 'rgba(10, 15, 26, 0.18)');
  core.addColorStop(1, 'rgba(10, 15, 26, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface M13to18StudioLightingOptions {
  /** Whether to add a real-time ShadowMaterial floor plane to catch directional shadows. */
  addShadowCatcher?: boolean;
  /** Y height of the studio floor shadow catcher / AO contact decal. */
  floorY?: number;
  /** Shadow opacity for the real-time directional ShadowMaterial catcher. */
  shadowOpacity?: number;
  /** Whether to add the layered radial AO contact shadow decal. */
  addContactDecal?: boolean;
  /** PMREM environment reflection intensity (0–1). */
  environmentIntensity?: number;
  /** ACES Filmic tone-mapping exposure. */
  exposure?: number;
  /** Optional subtle backdrop ring glow / stage disc under the asset. */
  addStageDisc?: boolean;
}

export interface M13to18StudioLightingHandle {
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  kickLight: THREE.DirectionalLight;
  shadowCatcher?: THREE.Mesh;
  contactDecal?: THREE.Mesh;
  dispose: () => void;
}

/**
 * Configures a high-contrast 4-point sculpted industrial studio lighting &
 * crisp 2048×2048 PCFSoftShadowMap rig calibrated to a model's exact Box3 bounds.
 * Safe on software WebGL (automatically disables shadow maps when isSoftGl=true).
 */
export function setupStudioLightingM13to18(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftGl: boolean,
  bounds: THREE.Box3,
  opts: M13to18StudioLightingOptions = {}
): M13to18StudioLightingHandle {
  const {
    addShadowCatcher = true,
    floorY = -0.001,
    shadowOpacity = 0.30,
    addContactDecal = true,
    environmentIntensity = 0.78,
    exposure = 1.04,
    addStageDisc = false,
  } = opts;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  if (bounds.isEmpty()) {
    size.set(2.4, 1.8, 2.4);
    center.set(0, 0.7, 0);
  } else {
    bounds.getSize(size);
    bounds.getCenter(center);
  }

  const maxSpan = Math.max(size.x, size.y, size.z, 1.0);
  const frustumHalf = Math.max(1.2, maxSpan * 0.92 + 0.45);
  const dist = Math.max(4.5, maxSpan * 3.1);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = !isSoftGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.environmentIntensity = environmentIntensity;

  // Deep cool-slate lower hemisphere bounce preserves crisp crevice occlusion
  const hemiLight = new THREE.HemisphereLight(0xf3f7fc, 0x526074, 0.58);
  hemiLight.position.set(center.x, center.y + dist, center.z);
  scene.add(hemiLight);

  // Elevated 3/4 warm key light sculpting bevels, cooling fins & crisp diagonal shadows
  const keyLight = new THREE.DirectionalLight(0xfff4de, 2.45);
  keyLight.position.set(center.x + dist * 0.78, center.y + dist * 1.18, center.z + dist * 0.72);
  keyLight.target.position.set(center.x, center.y * 0.45, center.z);
  keyLight.castShadow = !isSoftGl;
  if (!isSoftGl) {
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -frustumHalf;
    keyLight.shadow.camera.right = frustumHalf;
    keyLight.shadow.camera.top = frustumHalf;
    keyLight.shadow.camera.bottom = -frustumHalf;
    keyLight.shadow.camera.near = Math.max(0.25, dist * 0.18);
    keyLight.shadow.camera.far = dist * 3.2;
    keyLight.shadow.bias = -0.00025;
    keyLight.shadow.normalBias = Math.min(0.024, Math.max(0.008, maxSpan * 0.005));
    keyLight.shadow.radius = 2.8;
    keyLight.shadow.camera.updateProjectionMatrix();
  }
  scene.add(keyLight, keyLight.target);

  // Cool soft fill opposite the key keeps carbon fiber, rubber & cast iron readable
  const fillLight = new THREE.DirectionalLight(0xcfe4ff, 0.48);
  fillLight.position.set(center.x - dist * 0.9, center.y + dist * 0.52, center.z + dist * 0.65);
  scene.add(fillLight);

  // Crisp cool rim light behind-left carves strong silhouette separation
  const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.28);
  rimLight.position.set(center.x - dist * 0.82, center.y + dist * 0.58, center.z - dist * 0.92);
  scene.add(rimLight);

  // Subtle warm grazing kick behind-right pops brushed aluminum, brass & chrome edges
  const kickLight = new THREE.DirectionalLight(0xffe2b8, 0.42);
  kickLight.position.set(center.x + dist * 0.88, center.y + dist * 0.34, center.z - dist * 0.82);
  scene.add(kickLight);

  const disposables: { dispose: () => void }[] = [];

  let shadowCatcher: THREE.Mesh | undefined;
  if (addShadowCatcher) {
    const scGeo = new THREE.PlaneGeometry(frustumHalf * 5.2, frustumHalf * 5.2);
    const scMat = new THREE.ShadowMaterial({ color: 0x0f172a, opacity: shadowOpacity, depthWrite: false });
    shadowCatcher = new THREE.Mesh(scGeo, scMat);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.set(center.x, floorY, center.z);
    shadowCatcher.receiveShadow = true;
    shadowCatcher.raycast = () => {};
    scene.add(shadowCatcher);
    disposables.push(scGeo, scMat);
  }

  let contactDecal: THREE.Mesh | undefined;
  if (addContactDecal) {
    const tex = makeLayeredContactShadowTexture();
    const w = Math.max(1.2, size.x * 1.48);
    const d = Math.max(1.2, size.z * 1.48);
    const cdGeo = new THREE.PlaneGeometry(w, d);
    const cdMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    contactDecal = new THREE.Mesh(cdGeo, cdMat);
    contactDecal.rotation.x = -Math.PI / 2;
    contactDecal.position.set(center.x, floorY - 0.001, center.z);
    contactDecal.raycast = () => {};
    scene.add(contactDecal);
    disposables.push(tex, cdGeo, cdMat);
  }

  if (addStageDisc) {
    const ringGeo = new THREE.RingGeometry(Math.max(0.8, maxSpan * 0.68), Math.max(0.82, maxSpan * 0.695), 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(center.x, floorY - 0.002, center.z);
    ring.raycast = () => {};
    scene.add(ring);
    disposables.push(ringGeo, ringMat);
  }

  return {
    keyLight,
    hemiLight,
    fillLight,
    rimLight,
    kickLight,
    shadowCatcher,
    contactDecal,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}

