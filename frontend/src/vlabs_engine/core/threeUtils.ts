import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const isSoftwareGl: boolean = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

export function createStudioRenderer(width: number, height: number): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  return renderer;
}

export function setupStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

export function setupStudioLighting(
  scene: THREE.Scene,
  options?: { bgColor?: number; shadowBounds?: number; fogNear?: number; fogFar?: number }
) {
  const bg = options?.bgColor ?? 0xf0f2f6;
  const isDark = bg < 0x555555;
  const bounds = options?.shadowBounds ?? 10;
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(bg, options?.fogNear ?? 18, options?.fogFar ?? 46);

  const hemi = new THREE.HemisphereLight(
    isDark ? 0xdde7ff : 0xf6f9ff,
    isDark ? 0x262f40 : 0xcad0da,
    isDark ? 0.95 : 1.05
  );
  hemi.position.set(0, 20, 0);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff5e0, isDark ? 2.6 : 2.2);
  key.position.set(9, 14, 10);
  key.castShadow = !isSoftwareGl;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 42;
  key.shadow.camera.left = -bounds;
  key.shadow.camera.right = bounds;
  key.shadow.camera.top = bounds;
  key.shadow.camera.bottom = -bounds;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key);

  const rim = new THREE.DirectionalLight(isDark ? 0x93b4f5 : 0xd6e2f5, isDark ? 1.35 : 0.9);
  rim.position.set(-10, 8, -9);
  scene.add(rim);

  return { hemi, key, rim };
}

export function createContactShadow(radius = 2, opacity = 0.28): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(17,18,22,${opacity})`);
  grad.addColorStop(0.55, `rgba(17,18,22,${opacity * 0.4})`);
  grad.addColorStop(1, 'rgba(17,18,22,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  return mesh;
}

export function createLabFloorGridTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f3f5f9';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed surface texture
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(17,18,22,${Math.random() * 0.012})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, Math.random() * 36 + 8, 1);
  }

  // Minor grid
  ctx.strokeStyle = 'rgba(93,98,109,0.16)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major border
  ctx.strokeStyle = 'rgba(17,18,22,0.22)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(0, 0, size, size);

  // Crosshair ticks at center
  ctx.strokeStyle = 'rgba(217,158,0,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size / 2 - 9, size / 2);
  ctx.lineTo(size / 2 + 9, size / 2);
  ctx.moveTo(size / 2, size / 2 - 9);
  ctx.lineTo(size / 2, size / 2 + 9);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createDarkBlueprintTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#12161f';
  ctx.fillRect(0, 0, size, size);

  // Subtle brushed metal machining marks
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(201,206,216,${Math.random() * 0.02})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, Math.random() * 48 + 12, 1);
  }

  // Fine blueprint sub-grid
  ctx.strokeStyle = 'rgba(148,163,184,0.11)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major tile frame
  ctx.strokeStyle = 'rgba(201,206,216,0.22)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(0, 0, size, size);

  // Yellow calibration crosshairs at corners/center
  ctx.strokeStyle = 'rgba(242,183,5,0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size / 2 - 10, size / 2);
  ctx.lineTo(size / 2 + 10, size / 2);
  ctx.moveTo(size / 2, size / 2 - 10);
  ctx.lineTo(size / 2, size / 2 + 10);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createBrushedMetalTexture(
  baseHex = '#c9ced8',
  streakAlpha = 0.08
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const a = (Math.random() - 0.5) * streakAlpha;
    ctx.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(17,18,22,${-a})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createHazardStripeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#111216';
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 24, 0);
    ctx.lineTo(i - size + 24, size);
    ctx.lineTo(i - size, size);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBreadboardTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Matte off-white ABS plastic
  ctx.fillStyle = '#f6f6f3';
  ctx.fillRect(0, 0, w, h);

  // Subtle plastic grain
  ctx.strokeStyle = 'rgba(0,0,0,0.04)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Power rails (top & bottom)
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(54, 42);
  ctx.lineTo(w - 54, 42);
  ctx.moveTo(54, h - 86);
  ctx.lineTo(w - 54, h - 86);
  ctx.stroke();

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(54, 86);
  ctx.lineTo(w - 54, 86);
  ctx.moveTo(54, h - 42);
  ctx.lineTo(w - 54, h - 42);
  ctx.stroke();

  // Center DIP ravine
  ctx.fillStyle = '#e7e8e4';
  ctx.fillRect(0, h / 2 - 14, w, 28);

  // Tie point holes
  ctx.fillStyle = '#24272f';
  const cols = 30;
  const marginX = 68;
  const dx = (w - marginX * 2) / (cols - 1);

  for (let c = 0; c < cols; c++) {
    const x = marginX + c * dx;
    // Rails (skip every 5th gap slightly)
    const railY = [54, 74, h - 74, h - 54];
    for (const ry of railY) {
      ctx.fillRect(x - 4, ry - 4, 8, 8);
    }
    // Rows A-E and F-J
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(x - 4, 128 + r * 22 - 4, 8, 8);
      ctx.fillRect(x - 4, h / 2 + 28 + r * 22 - 4, 8, 8);
    }
  }

  // Column numbers
  ctx.fillStyle = '#5d626d';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  for (let c = 0; c < cols; c += 5) {
    const x = marginX + c * dx;
    ctx.fillText(String(c + 1), x, 114);
    ctx.fillText(String(c + 1), x, h - 106);
  }
  ctx.font = 'bold 16px monospace';
  ctx.fillStyle = '#dc2626';
  ctx.fillText('+', 30, 48);
  ctx.fillText('+', 30, h - 80);
  ctx.fillStyle = '#2563eb';
  ctx.fillText('−', 30, 92);
  ctx.fillText('−', 30, h - 36);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createPcbTexture(
  variant: 'uno' | 'esp32',
  renderer: THREE.WebGLRenderer
): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = variant === 'uno' ? '#144c52' : '#181b24';
  ctx.fillRect(0, 0, w, h);

  // Subtle copper traces
  ctx.strokeStyle = variant === 'uno' ? 'rgba(242,183,5,0.28)' : 'rgba(201,206,216,0.2)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.moveTo(40 + i * 28, 30);
    ctx.lineTo(40 + i * 28, 95);
    ctx.lineTo(80 + i * 22, 165);
    ctx.stroke();
  }

  // Gold border silk
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(variant === 'uno' ? 'CP-UNO R3' : 'CP-ESP32 S3', 135, 118);

  ctx.fillStyle = '#f2b705';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(variant === 'uno' ? '5V LOGIC · 10-BIT ADC' : '3.3V LOGIC · 12-BIT ADC', 135, 144);

  // Pin labels
  ctx.fillStyle = '#f3f4f6';
  ctx.font = 'bold 11px monospace';
  const topPins = ['GND', '13', '12', '11~', '10~', '9~', '8', '7', '6~', '5~', '4', '3~', '2'];
  topPins.forEach((p, idx) => {
    ctx.fillText(p, 70 + idx * 32, 34);
  });
  const botPins = ['5V', '3V3', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  botPins.forEach((p, idx) => {
    ctx.fillText(p, 110 + idx * 40, h - 22);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createResistorBandTexture(ohms: number): THREE.CanvasTexture {
  const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const colors: Record<string, string> = {
    '0': '#111216',
    '1': '#6b3a1f',
    '2': '#dc2626',
    '3': '#f97316',
    '4': '#facc15',
    '5': '#16a34a',
    '6': '#2563eb',
    '7': '#7c3aed',
    '8': '#6b7280',
    '9': '#f9fafb',
  };
  const safeOhms = Math.max(10, Math.round(ohms));
  const str = String(safeOhms);
  const d1 = digits.includes(str[0]) ? str[0] : '1';
  const d2 = str.length > 1 && digits.includes(str[1]) ? str[1] : '0';
  const mult = Math.max(0, Math.min(6, str.length - 2));

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e5cf9c';
  ctx.fillRect(0, 0, 256, 64);

  const bands = [
    { x: 46, c: colors[d1] },
    { x: 84, c: colors[d2] },
    { x: 122, c: colors[String(mult)] || '#111216' },
    { x: 190, c: '#d4af37' },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.c;
    ctx.fillRect(b.x, 0, 18, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeStudioMaterials() {
  return {
    yellow: new THREE.MeshStandardMaterial({
      color: 0xf2b705,
      roughness: 0.34,
      metalness: 0.25,
    }),
    darkAnodized: new THREE.MeshStandardMaterial({
      color: 0x181a20,
      roughness: 0.42,
      metalness: 0.72,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xc9ced8,
      roughness: 0.16,
      metalness: 0.92,
    }),
    greyMatte: new THREE.MeshStandardMaterial({
      color: 0x5d626d,
      roughness: 0.68,
      metalness: 0.18,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x1f2228,
      roughness: 0.9,
      metalness: 0.04,
    }),
    offWhite: new THREE.MeshStandardMaterial({
      color: 0xf4f5f7,
      roughness: 0.52,
      metalness: 0.08,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xc87a46,
      roughness: 0.25,
      metalness: 0.88,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 0.42,
      clearcoat: 1.0,
      depthWrite: false,
    }),
  };
}

export function createWoodFloorTexture(
  renderer: THREE.WebGLRenderer,
  repeatX = 3,
  repeatY = 3
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c8a982';
  ctx.fillRect(0, 0, size, size);

  const plankCount = 8;
  const plankH = size / plankCount;
  const tones = ['#c9aa84', '#bfa079', '#d0b38d', '#b79770', '#c4a57e', '#ccb089'];

  for (let row = 0; row < plankCount; row++) {
    const y = row * plankH;
    const offset = ((row * 137) % 3) * (size / 3);
    for (let seg = -1; seg <= 2; seg++) {
      const x = seg * (size / 2) + offset * 0.5;
      const w = size / 2;
      ctx.fillStyle = tones[(row * 3 + seg + 6) % tones.length];
      ctx.fillRect(x, y, w, plankH);

      // Subtle wood grain fibers
      for (let g = 0; g < 18; g++) {
        const gy = y + (g / 18) * plankH;
        const alpha = 0.03 + ((g * 7 + row * 11) % 5) * 0.008;
        ctx.fillStyle = g % 2 === 0 ? `rgba(74,52,30,${alpha})` : `rgba(255,244,225,${alpha * 0.8})`;
        ctx.fillRect(x, gy, w, 1 + (g % 2));
      }

      // Vertical butt joint
      ctx.fillStyle = 'rgba(72,50,28,0.28)';
      ctx.fillRect(x, y, 1.5, plankH);
    }
    // Horizontal bevel seam
    ctx.fillStyle = 'rgba(72,50,28,0.32)';
    ctx.fillRect(0, y, size, 1.5);
    ctx.fillStyle = 'rgba(255,248,235,0.16)';
    ctx.fillRect(0, y + 1.5, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createTileFloorTexture(
  renderer: THREE.WebGLRenderer,
  repeatX = 3,
  repeatY = 3
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dde0e4';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const step = size / tiles;
  const shades = ['#e4e7ea', '#dfe2e6', '#e7e9ec', '#dcdfe3'];
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      ctx.fillStyle = shades[(r * 3 + c) % shades.length];
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
      // Subtle matte speckle
      for (let i = 0; i < 40; i++) {
        const px = c * step + 4 + ((i * 37 + r * 19 + c * 53) % (step - 8));
        const py = r * step + 4 + ((i * 61 + r * 29 + c * 17) % (step - 8));
        ctx.fillStyle = i % 2 === 0 ? 'rgba(90,98,112,0.04)' : 'rgba(255,255,255,0.22)';
        ctx.fillRect(px, py, 2, 2);
      }
    }
  }

  ctx.strokeStyle = '#c2c7d0';
  ctx.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function createWovenRugTexture(baseHex = '#8d96a2', stripeHex = '#b8bec7'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,23,29,0.06)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = 'rgba(20,23,29,0.04)';
    ctx.fillRect(x, 0, 1, size);
  }

  // Minimal Scandinavian border lines
  ctx.strokeStyle = stripeHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, size - 28, size - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlasterWallTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f2f1ed';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % size;
    const y = (i * 139) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130,126,118,0.028)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function createMarbleCounterTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f1f2f3';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(120,126,136,0.18)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 41) % size, 0);
    ctx.bezierCurveTo(
      ((i * 67) % size) + 20,
      size * 0.35,
      ((i * 23) % size) - 18,
      size * 0.65,
      (i * 53 + 90) % size,
      size
    );
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createExteriorLawnTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Muted architectural model sage-slate (avoids neon grass)
  ctx.fillStyle = '#b9c4b1';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) {
    const x = (i * 59) % size;
    const y = (i * 97) % size;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(90,110,82,0.08)' : i % 3 === 1 ? 'rgba(222,230,214,0.09)' : 'rgba(70,84,64,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

export function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        Object.values(m).forEach((val) => {
          if (val && typeof val === 'object' && 'isTexture' in val && (val as THREE.Texture).isTexture) {
            (val as THREE.Texture).dispose();
          }
        });
        m.dispose();
      });
    }
  });
}
