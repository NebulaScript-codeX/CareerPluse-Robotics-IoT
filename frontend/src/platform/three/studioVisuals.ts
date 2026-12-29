import * as THREE from 'three';

/**
 * Shared studio visualization utilities for CareerPluse 3D Engineering Explorers.
 * - Procedural CanvasTextures (zero external files, SRGBColorSpace)
 * - Soft radial contact shadow map
 * - Subtle CAD crease outlines (EdgesGeometry) so edges stay crisp on every background
 * - Per-mesh picking tag & material clone helper so raycasting and emissive highlights
 *   never leak across sibling parts.
 */

export function makeContactShadowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createRadialGradient(256, 256, 24, 256, 256, 248);
  g.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  g.addColorStop(0.45, 'rgba(15, 23, 42, 0.16)');
  g.addColorStop(0.78, 'rgba(15, 23, 42, 0.05)');
  g.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeWoodFloorTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#9c7c58';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const palette = ['#a4845f', '#92724f', '#ad8e68', '#8b6a48', '#9f7f5a'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let x = -128; x < 512; x += 256) {
      ctx.fillStyle = palette[(row + Math.abs(x)) % palette.length];
      ctx.fillRect(x + offset, y, 254, plankH - 2);
      // Subtle grain streaks
      ctx.fillStyle = 'rgba(55, 38, 22, 0.10)';
      for (let g = 0; g < 6; g++) {
        ctx.fillRect(x + offset + 6, y + 6 + g * 9, 240, 2);
      }
      // Plank seam
      ctx.fillStyle = 'rgba(40, 28, 16, 0.35)';
      ctx.fillRect(x + offset + 254, y, 2, plankH);
    }
    ctx.fillStyle = 'rgba(40, 28, 16, 0.35)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.25);
  tex.anisotropy = 4;
  return tex;
}

export function makePlasterWallTexture(baseHex: string, seamHex: string): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle micro-stipple & faint architectural panel lines
  for (let i = 0; i < 650; i++) {
    const x = (i * 97) % 256;
    const y = (i * 53 + Math.floor(i / 4) * 7) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.035)';
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 254);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeLineTrackTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 768;
  const ctx = cv.getContext('2d')!;

  // Matte light cool-grey testing mat (distinct from backdrop!)
  ctx.fillStyle = '#dfe5ec';
  ctx.fillRect(0, 0, 1024, 768);

  // Subtle calibration grid lines
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 768);
    ctx.stroke();
  }
  for (let y = 64; y < 768; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Outer safety amber dashed border
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 10;
  ctx.setLineDash([28, 18]);
  ctx.strokeRect(28, 28, 968, 712);
  ctx.setLineDash([]);

  // High-contrast closed-loop black IR track
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 42;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(140, 130, 744, 508, 175);
  ctx.stroke();

  // Start/finish checkered marker
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#111827';
    ctx.fillRect(500 + (i % 2) * 14, 594 + Math.floor(i / 2) * 28, 14, 28);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makePcbTexture(baseHex = '#0f5a42', traceHex = '#1e8a67'): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = traceHex;
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const y = 24 + i * 26;
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(140 + ((i * 47) % 160), y);
    ctx.lineTo(180 + ((i * 47) % 160), y + (i % 2 === 0 ? 18 : -18));
    ctx.lineTo(496, y + (i % 2 === 0 ? 18 : -18));
    ctx.stroke();
  }
  // Gold vias & mounting pad holes
  for (let i = 0; i < 28; i++) {
    const vx = 42 + ((i * 89) % 428);
    const vy = 42 + ((i * 131) % 428);
    ctx.fillStyle = '#c7a42e';
    ctx.beginPath();
    ctx.arc(vx, vy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071c15';
    ctx.beginPath();
    ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle silkscreen border
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 488);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeCarbonWeaveTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#181b21';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = alt ? '#252a33' : '#14171c';
      ctx.fillRect(x, y, 7, 7);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  return tex;
}

export function makeRoadIntersectionTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const ctx = cv.getContext('2d')!;

  // Concrete sidewalk corners
  ctx.fillStyle = '#b9c1cc';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (let i = 0; i < 512; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }

  // Asphalt roads
  ctx.fillStyle = '#272c35';
  ctx.fillRect(0, 184, 512, 144);
  ctx.fillRect(184, 0, 144, 512);

  // Subtle curb edges
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 5;
  ctx.strokeRect(184, 0, 144, 512);
  ctx.strokeRect(0, 184, 512, 144);
  ctx.fillStyle = '#272c35';
  ctx.fillRect(188, 188, 136, 136);

  // Zebra crosswalk stripes
  ctx.fillStyle = '#e5e7eb';
  for (let i = 0; i < 5; i++) {
    const p = 198 + i * 26;
    ctx.fillRect(p, 152, 16, 26);
    ctx.fillRect(p, 334, 16, 26);
    ctx.fillRect(152, p, 26, 16);
    ctx.fillRect(334, p, 26, 16);
  }

  // Yellow dashed centerlines
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(144, 256); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(368, 256); ctx.lineTo(512, 256); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(256, 144); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(256, 368); ctx.lineTo(256, 512); ctx.stroke();
  ctx.setLineDash([]);

  // Embedded induction vehicle sensor loops (cyan)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(112, 268, 30, 44);
  ctx.strokeRect(370, 200, 30, 44);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeSolarGridTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 192;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#0f275c';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 192); ctx.stroke();
  }
  for (let y = 0; y <= 192; y += 48) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  for (let y = 12; y < 192; y += 12) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 186);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeTwinDashboardTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 300;
  const ctx = cv.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 300);

  // Header strip
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 40);
  ctx.fillStyle = '#e7ce68';
  ctx.font = 'bold 16px "IBM Plex Mono", monospace';
  ctx.fillText('DIGITAL TWIN · LIVE TELEMETRY', 18, 26);

  // KPI Tiles
  const kpis = [
    { label: 'RPM', val: '1,792', color: '#38bdf8' },
    { label: 'TEMP', val: '62.4°C', color: '#f97316' },
    { label: 'VIB RMS', val: '1.8 mm/s', color: '#22c55e' },
  ];
  kpis.forEach((k, i) => {
    const x = 18 + i * 162;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, 56, 150, 68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.fillText(k.label, x + 12, 78);
    ctx.fillStyle = k.color;
    ctx.font = 'bold 22px "IBM Plex Mono", monospace';
    ctx.fillText(k.val, x + 12, 108);
  });

  // Waveform chart area
  ctx.fillStyle = '#111827';
  ctx.fillRect(18, 140, 476, 140);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  for (let y = 165; y < 280; y += 30) {
    ctx.beginPath(); ctx.moveTo(18, y); ctx.lineTo(494, y); ctx.stroke();
  }
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 460; x += 8) {
    const y = 210 + Math.sin(x * 0.055) * 28 + Math.cos(x * 0.13) * 10;
    if (x === 0) ctx.moveTo(26 + x, y);
    else ctx.lineTo(26 + x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= 460; x += 8) {
    const y = 225 + Math.sin(x * 0.045 - 0.6) * 20;
    if (x === 0) ctx.moveTo(26 + x, y);
    else ctx.lineTo(26 + x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeHazardStripeTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#18181b';
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Adds crisp technical crease edges around a mesh so light or neutral parts
 * remain sharply delineated even against similar lighting angles.
 */
export function addEdgeOutline(
  mesh: THREE.Mesh,
  color = 0x1e293b,
  opacity = 0.28,
  thresholdAngle = 24
) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  );
  line.raycast = () => {}; // never intercept pointer picking!
  line.userData.isOutline = true;
  mesh.add(line);
}

/**
 * Clones material per mesh (preventing shared emissive/opacity contamination),
 * tags `userData.partId`, and records base emissive & transparency values.
 */
export function tagPickableMesh(
  mesh: THREE.Mesh,
  partId: string,
  opts?: { outline?: boolean; outlineColor?: number; outlineOpacity?: number }
) {
  if (mesh.material instanceof THREE.MeshStandardMaterial) {
    const cloned = mesh.material.clone();
    mesh.material = cloned;
    mesh.userData.baseEmissive = cloned.emissive.clone();
    mesh.userData.baseEmissiveIntensity = cloned.emissiveIntensity;
    mesh.userData.baseOpacity = cloned.opacity;
    mesh.userData.baseTransparent = cloned.transparent;
    mesh.userData.baseDepthWrite = cloned.depthWrite;
  }
  mesh.userData.partId = partId;
  if (opts?.outline) {
    addEdgeOutline(mesh, opts.outlineColor ?? 0x1e293b, opts.outlineOpacity ?? 0.28);
  }
}

/** Checks whether an object AND all its ancestors are visible (fixes hidden nested groups). */
export function isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}
