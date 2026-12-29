import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, maxAniso: number, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

export function createBenchMatTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  // Refined muted slate-blue ESD workbench mat for crisp component contrast
  ctx.fillStyle = '#536473';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle matte anti-static surface grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    const v = 78 + Math.floor(Math.random() * 16);
    ctx.fillStyle = `rgb(${v},${v + 15},${v + 28})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Fine millimeter sub-grid (32px)
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Major 128px grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 1024; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Edge metric ruler ticks & markings
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let i = 1; i < 8; i++) {
    const pos = i * 128;
    ctx.beginPath();
    ctx.moveTo(pos, 1006);
    ctx.lineTo(pos, 1024);
    ctx.stroke();
    ctx.fillText(`${i * 5}`, pos, 1000);
  }
  ctx.textAlign = 'left';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillText('1 SQUARE = 10 MM', 28, 34);
  ctx.textAlign = 'right';
  ctx.fillText('CAREERPLUSE · ESD LAB MAT', 996, 34);

  // Subtle corner frame line
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 1000, 1000);

  return finalizeTexture(c, maxAniso);
}

export function createBreadboardTopTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 620);
  ctx.fillStyle = '#F7F6F1';
  ctx.fillRect(0, 0, 1024, 620);

  // Subtle molded bevel border
  ctx.strokeStyle = '#DFDDD4';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 1016, 612);

  // Power rail colored stripes (top & bottom)
  ctx.fillStyle = '#B83A2F'; // + rail
  ctx.fillRect(46, 36, 932, 7);
  ctx.fillRect(46, 514, 932, 7);

  ctx.fillStyle = '#2B5B84'; // - rail
  ctx.fillRect(46, 128, 932, 7);
  ctx.fillRect(46, 580, 932, 7);

  // + and - symbols
  ctx.font = '700 26px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#B83A2F';
  ctx.fillText('+', 18, 48);
  ctx.fillText('+', 988, 48);
  ctx.fillText('+', 18, 526);
  ctx.fillText('+', 988, 526);
  ctx.fillStyle = '#2B5B84';
  ctx.fillText('−', 18, 138);
  ctx.fillText('−', 988, 138);
  ctx.fillText('−', 18, 588);
  ctx.fillText('−', 988, 588);

  // Center ravine shadow
  const ravineGrad = ctx.createLinearGradient(0, 290, 0, 330);
  ravineGrad.addColorStop(0, '#D4D2C8');
  ravineGrad.addColorStop(0.5, '#E3E1D8');
  ravineGrad.addColorStop(1, '#CFCDC2');
  ctx.fillStyle = ravineGrad;
  ctx.fillRect(24, 292, 976, 36);

  // Column numbers 1..10 matching electrical terminal positions
  ctx.fillStyle = '#5B5B56';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  for (let i = 0; i < 10; i++) {
    const px = 80 + i * 96;
    ctx.fillText(String(i + 1), px, 174);
    ctx.fillText(String(i + 1), px, 464);

    // Draw subtle vertical strip indicator line linking holes visually
    ctx.strokeStyle = 'rgba(20,20,20,0.06)';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(px, 198);
    ctx.lineTo(px, 272);
    ctx.moveTo(px, 348);
    ctx.lineTo(px, 422);
    ctx.stroke();

    // Draw dark socket holes (upper 3 + lower 3 visual)
    for (let r = 0; r < 5; r++) {
      const uy = 192 + r * 18;
      const ly = 350 + r * 18;
      ctx.fillStyle = '#1E1F22';
      ctx.fillRect(px - 6, uy - 5, 12, 10);
      ctx.fillRect(px - 6, ly - 5, 12, 10);
      ctx.fillStyle = '#9EA2A8';
      ctx.fillRect(px - 3, uy - 2, 6, 4);
      ctx.fillRect(px - 3, ly - 2, 6, 4);
    }
  }

  // Rail holes
  for (let i = 0; i < 6; i++) {
    const rx = 128 + i * 154;
    for (const ry of [66, 108, 536, 566]) {
      ctx.fillStyle = '#1E1F22';
      ctx.fillRect(rx - 6, ry - 5, 12, 10);
      ctx.fillStyle = '#A8ACB2';
      ctx.fillRect(rx - 3, ry - 2, 6, 4);
    }
  }

  // Row letters
  ctx.textAlign = 'left';
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#6A6A64';
  ['A', 'B', 'C', 'D', 'E'].forEach((ch, idx) => ctx.fillText(ch, 26, 198 + idx * 18));
  ['F', 'G', 'H', 'I', 'J'].forEach((ch, idx) => ctx.fillText(ch, 26, 356 + idx * 18));

  return finalizeTexture(c, maxAniso);
}

export function createArduinoPcbTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 720);
  // Classic teal-cyan solder mask
  ctx.fillStyle = '#0D5E70';
  ctx.fillRect(0, 0, 1024, 720);

  // Subtle copper traces beneath solder mask
  ctx.strokeStyle = 'rgba(22, 128, 150, 0.7)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 14; i++) {
    const x = 180 + i * 52;
    ctx.beginPath();
    ctx.moveTo(x, 70);
    ctx.lineTo(x, 190 + (i % 3) * 28);
    ctx.lineTo(x - 18, 260 + (i % 4) * 25);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const x = 220 + i * 64;
    ctx.beginPath();
    ctx.moveTo(x, 650);
    ctx.lineTo(x, 510 - (i % 3) * 30);
    ctx.stroke();
  }

  // White silkscreen border
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 988, 684);

  // Branding silkscreen
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('UNO R3', 420, 290);
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('ATMEGA328P · 5V · 16MHZ', 420, 326);
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText('DIGITAL (PWM ~)', 360, 108);
  ctx.fillText('POWER', 260, 616);
  ctx.fillText('ANALOG IN', 610, 616);

  // Pin labels top
  const dLabels = ['D13', 'D10~', 'D9~', 'D8', 'D7', 'D6~', 'D5~', 'D3~', 'D2'];
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  dLabels.forEach((lbl, i) => {
    const x = 132 + i * 86;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(lbl, x, 72);
  });

  // Pin labels bottom
  const pLabels = ['3V3', '5V', 'GND', 'GND', 'A0', 'A1', 'A2'];
  const pXs = [150, 240, 330, 420, 615, 705, 795];
  pLabels.forEach((lbl, i) => {
    ctx.fillStyle = lbl === '5V' ? '#FFD77A' : '#FFFFFF';
    ctx.fillText(lbl, pXs[i], 662);
  });

  // Mounting hole rings
  const holes = [
    [52, 52],
    [972, 52],
    [972, 668],
    [52, 668],
  ];
  for (const [hx, hy] of holes) {
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#D1B35C';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#182024';
    ctx.fill();
  }

  return finalizeTexture(c, maxAniso);
}

export function createEsp32PcbTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 620);
  // Matte charcoal solder mask
  ctx.fillStyle = '#1C1E22';
  ctx.fillRect(0, 0, 1024, 620);

  // Subtle dark copper routing
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(210 + i * 52, 70);
    ctx.lineTo(210 + i * 52, 165);
    ctx.moveTo(210 + i * 52, 550);
    ctx.lineTo(210 + i * 52, 455);
    ctx.stroke();
  }

  // Gold PCB meander Wi-Fi antenna on left side
  ctx.strokeStyle = '#C9A949';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(50, 210);
  ctx.lineTo(130, 210);
  ctx.lineTo(130, 260);
  ctx.lineTo(65, 260);
  ctx.lineTo(65, 310);
  ctx.lineTo(130, 310);
  ctx.lineTo(130, 360);
  ctx.lineTo(65, 360);
  ctx.lineTo(65, 410);
  ctx.lineTo(145, 410);
  ctx.stroke();

  // Silkscreen text
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ESP32 DevKit V1', 395, 320);
  ctx.font = '500 17px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.fillText('3.3V LOGIC · WI-FI / BLE · 12-BIT ADC', 395, 355);

  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  const topLabels = ['G2', 'G4', 'G16', 'G17', 'G18', 'G19', 'G23'];
  topLabels.forEach((lbl, i) => {
    ctx.fillStyle = '#E5E7EB';
    ctx.fillText(lbl, 250 + i * 110, 62);
  });
  const botLabels = ['3V3', 'GND', 'G34', 'G35', 'G32', 'G25', 'G26'];
  botLabels.forEach((lbl, i) => {
    ctx.fillStyle = lbl === '3V3' ? '#E7CE68' : '#E5E7EB';
    ctx.fillText(lbl, 195 + i * 102, 578);
  });

  // Silkscreen pads for EN / BOOT
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText('EN', 865, 225);
  ctx.fillText('BOOT', 865, 410);

  return finalizeTexture(c, maxAniso);
}

export function createLcdScreenTexture(title: string, value: string, unit: string, accent = '#1D2922'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 220);
  ctx.fillStyle = '#C9D2C4';
  ctx.fillRect(0, 0, 512, 220);
  ctx.strokeStyle = '#8F9A8A';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 212);

  ctx.fillStyle = '#334036';
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.fillText(title, 28, 48);

  ctx.fillStyle = accent;
  ctx.font = '700 84px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(value, 416, 152);

  ctx.font = '600 38px "IBM Plex Mono", monospace';
  ctx.fillText(unit, 484, 152);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15,15,18,0.28)');
  grad.addColorStop(0.55, 'rgba(15,15,18,0.12)');
  grad.addColorStop(1, 'rgba(15,15,18,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createSimpleBoardTexture(
  bgHex: string,
  title: string,
  subtitle: string,
  maxAniso: number,
  topPins: string[],
  botPins: string[]
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle circuit traces
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const x = 140 + i * 68;
    ctx.beginPath();
    ctx.moveTo(x, 60);
    ctx.lineTo(x, 180);
    ctx.moveTo(x, 332);
    ctx.lineTo(x, 452);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, 992, 480);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 245);
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.fillText(subtitle, 512, 286);

  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillStyle = '#FFFFFF';
  topPins.forEach((lbl, idx) => {
    const px = 180 + (idx / Math.max(1, topPins.length - 1)) * 664;
    ctx.fillText(lbl, px, 64);
  });
  botPins.forEach((lbl, idx) => {
    const px = 180 + (idx / Math.max(1, botPins.length - 1)) * 664;
    ctx.fillStyle = lbl === '5V' || lbl === '3V3' ? '#FFD77A' : '#FFFFFF';
    ctx.fillText(lbl, px, 468);
  });

  // Gold edge pad dots
  for (let i = 0; i < 14; i++) {
    const px = 110 + i * 62;
    ctx.fillStyle = '#C9A949';
    ctx.beginPath();
    ctx.arc(px, 28, 7, 0, Math.PI * 2);
    ctx.arc(px, 484, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(c, maxAniso);
}

export function createOledTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#090D12';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#E5C65B';
  ctx.fillRect(0, 0, 512, 52);
  ctx.fillStyle = '#090D12';
  ctx.font = '700 24px "IBM Plex Mono", monospace';
  ctx.fillText('CAREERPLUSE OLED · I2C', 24, 34);
  ctx.fillStyle = '#6BD6FF';
  ctx.font = '600 32px "IBM Plex Mono", monospace';
  ctx.fillText('128 × 64 SSD1306', 24, 128);
  ctx.fillText('READY  0x3C', 24, 184);
  return finalizeTexture(c, 4);
}

/* =========================================================================
 * MODULE 03 & 04 CAD-GRADE PROCEDURAL PBR TEXTURES
 * ========================================================================= */

export function createModulePcbTexture(
  opts: {
    baseColor: string;
    traceColor?: string;
    title: string;
    subtitle?: string;
    pins?: string[];
    width?: number;
    height?: number;
  },
  maxAniso: number
): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 320;
  const [c, ctx] = makeCanvas(w, h);

  // Solder mask base with subtle fiberglass weave variation
  ctx.fillStyle = opts.baseColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Stylized copper PCB traces under solder mask
  ctx.strokeStyle = opts.traceColor ?? 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const y = 52 + i * 38;
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(w * 0.36 + (i % 2) * 34, y);
    ctx.lineTo(w * 0.44 + (i % 2) * 34, y + 18);
    ctx.lineTo(w - 28, y + 18);
    ctx.stroke();
  }

  // Corner mounting holes with gold/tin plated rings
  const holes: [number, number][] = [
    [22, 22],
    [w - 22, 22],
    [22, h - 22],
    [w - 22, h - 22],
  ];
  for (const [hx, hy] of holes) {
    ctx.fillStyle = '#D4B96A';
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181A1D';
    ctx.beginPath();
    ctx.arc(hx, hy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp silkscreen border
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Silkscreen title & subtitle
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(h * 0.12)}px "IBM Plex Mono", monospace`;
  ctx.fillText(opts.title, w / 2, h * 0.46);
  if (opts.subtitle) {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = `500 ${Math.round(h * 0.065)}px "IBM Plex Mono", monospace`;
    ctx.fillText(opts.subtitle, w / 2, h * 0.58);
  }

  // Bottom pinout silkscreen labels + copper pads
  if (opts.pins && opts.pins.length > 0) {
    const n = opts.pins.length;
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    for (let i = 0; i < n; i++) {
      const px = (w / (n + 1)) * (i + 1);
      ctx.fillStyle = '#D4B96A';
      ctx.beginPath();
      ctx.arc(px, h - 32, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111418';
      ctx.beginPath();
      ctx.arc(px, h - 32, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fillText(opts.pins[i], px, h - 52);
    }
  }

  return finalizeTexture(c, maxAniso);
}

export function createTransducerMeshTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1A1C20';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle metallic cone behind mesh
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 118);
  grad.addColorStop(0, '#5A606A');
  grad.addColorStop(0.6, '#282C32');
  grad.addColorStop(1, '#121417');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  // Perforated honeycomb aluminum grille dots
  ctx.fillStyle = '#B8C0CA';
  for (let y = 18; y < 240; y += 16) {
    const off = (Math.round(y / 16) % 2) * 8;
    for (let x = 18 + off; x < 240; x += 16) {
      const dist = Math.hypot(x - 128, y - 128);
      if (dist < 108) {
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#101215';
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#B8C0CA';
      }
    }
  }

  // Outer machined rim highlight
  ctx.strokeStyle = '#C7CED6';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeTexture(c, maxAniso);
}

export function createLdrFaceTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  // Warm amber ceramic substrate
  ctx.fillStyle = '#C97B2E';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#8F4E16';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  // Iconic serpentine CdS conductive track
  ctx.strokeStyle = '#E6E9EC';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const rows = 8;
  for (let i = 0; i < rows; i++) {
    const y = 44 + i * 24;
    const xL = 46;
    const xR = 210;
    if (i === 0) ctx.moveTo(xL, y);
    if (i % 2 === 0) {
      ctx.lineTo(xR, y);
      if (i < rows - 1) ctx.lineTo(xR, y + 24);
    } else {
      ctx.lineTo(xL, y);
      if (i < rows - 1) ctx.lineTo(xL, y + 24);
    }
  }
  ctx.stroke();
  return finalizeTexture(c, maxAniso);
}

export function createDhtGrilleTexture(color: string, maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);

  // Dark internal sensing cavity behind grid slats
  ctx.fillStyle = '#181C22';
  for (let r = 0; r < 6; r++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillRect(26 + col * 42, 24 + r * 36, 28, 22);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 236);
  return finalizeTexture(c, maxAniso);
}

export function createLabelTexture(
  bg: string,
  fg: string,
  line1: string,
  line2: string,
  maxAniso: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 192);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = fg;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.globalAlpha = 1;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = '700 54px "IBM Plex Mono", monospace';
  ctx.fillText(line1, 256, 86);
  ctx.font = '500 28px "IBM Plex Mono", monospace';
  ctx.fillText(line2, 256, 138);
  return finalizeTexture(c, maxAniso);
}

export function createEncoderDiscTexture(maxAniso: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#1E2228';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#D4D9DF';
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#12151A';
  for (let i = 0; i < 20; i++) {
    const a0 = (i / 20) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / 40;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a0) * 62, 128 + Math.sin(a0) * 62);
    ctx.arc(128, 128, 108, a0, a1);
    ctx.arc(128, 128, 62, a1, a0, true);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#B8BEC6';
  ctx.beginPath();
  ctx.arc(128, 128, 30, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(c, maxAniso);
}


