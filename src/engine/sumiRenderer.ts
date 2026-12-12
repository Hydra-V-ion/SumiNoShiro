// Authentic Sumi-e Procedural Renderer & Optional Custom Asset Loader (/public/assets/)
// Modeled directly on traditional Japanese Sumi-e: luminous Washi negative space (Ma),
// dry-brush horizontal bristle sun, snow-capped Fuji with radiating ink strokes & wet mist washes,
// and gnarled black-ink sakura branches with multi-tone vermilion/carmine/rose blossom dabs.

export type CustomAssetKey = 'bg_sanctuary' | 'bg_battle' | 'sakura' | 'torii';

const BASE = import.meta.env.BASE_URL;

const ASSET_PATHS: Record<CustomAssetKey, string> = {
  bg_sanctuary: `${BASE}assets/bg_sanctuary.png`,
  bg_battle: `${BASE}assets/bg_battle.png`,
  sakura: `${BASE}assets/sakura.png`,
  torii: `${BASE}assets/torii.png`,
};

class AssetRegistry {
  private images: Partial<Record<CustomAssetKey, HTMLImageElement>> = {};
  private status: Partial<Record<CustomAssetKey, 'loading' | 'ready' | 'missing'>> = {};
  private washiCanvas: HTMLCanvasElement | null = null;

  public getAsset(key: CustomAssetKey): HTMLImageElement | null {
    if (typeof window === 'undefined') return null;
    const st = this.status[key];
    if (st === 'ready') return this.images[key] ?? null;
    if (st === 'missing' || st === 'loading') return null;

    this.status[key] = 'loading';
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0) {
        this.images[key] = img;
        this.status[key] = 'ready';
      } else {
        this.status[key] = 'missing';
      }
    };
    img.onerror = () => {
      this.status[key] = 'missing';
    };
    img.src = ASSET_PATHS[key];
    return null;
  }

  public getWashiPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (typeof document === 'undefined') return null;
    if (!this.washiCanvas) {
      const off = document.createElement('canvas');
      off.width = 160;
      off.height = 160;
      const octx = off.getContext('2d');
      if (octx) {
        // Luminous warm Washi paper matching the reference's crisp negative space
        octx.fillStyle = '#F4EFE6';
        octx.fillRect(0, 0, 160, 160);

        for (let i = 0; i < 220; i++) {
          const x = (i * 41) % 160;
          const y = (i * 79 + (i % 7) * 13) % 160;
          octx.fillStyle = i % 3 === 0 ? 'rgba(22, 22, 22, 0.022)' : 'rgba(185, 165, 130, 0.032)';
          octx.fillRect(x, y, 1.5, 1.5);
        }

        // Delicate mulberry paper fibers
        octx.lineWidth = 0.65;
        for (let i = 0; i < 36; i++) {
          const sx = (i * 47) % 160;
          const sy = (i * 31) % 160;
          const len = 9 + (i % 5) * 3;
          const ang = (i * 1.19) % (Math.PI * 2);
          octx.strokeStyle =
            i % 2 === 0 ? 'rgba(26, 25, 23, 0.028)' : 'rgba(255, 255, 255, 0.48)';
          octx.beginPath();
          octx.moveTo(sx, sy);
          octx.quadraticCurveTo(
            sx + Math.cos(ang + 0.35) * len * 0.5,
            sy + Math.sin(ang + 0.35) * len * 0.5,
            sx + Math.cos(ang) * len,
            sy + Math.sin(ang) * len
          );
          octx.stroke();
        }
      }
      this.washiCanvas = off;
    }
    return ctx.createPattern(this.washiCanvas, 'repeat');
  }
}

export const sumiAssets = new AssetRegistry();

export function fillWashiBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const pat = sumiAssets.getWashiPattern(ctx);
  ctx.fillStyle = pat ?? '#F4EFE6';
  ctx.fillRect(0, 0, w, h);
}

// Tapered Sumi-e brush stroke (thick at start, pointed at tip)
export function drawTaperedBrushStroke(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  wStart: number,
  wEnd: number,
  color = '#111111'
) {
  const steps = 12;
  const leftPts: { x: number; y: number }[] = [];
  const rightPts: { x: number; y: number }[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const px = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const py = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;

    const tx = 2 * mt * (cx - x0) + 2 * t * (x1 - cx);
    const ty = 2 * mt * (cy - y0) + 2 * t * (y1 - cy);
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const halfW = (wStart * mt + wEnd * t) * 0.5;
    leftPts.push({ x: px + nx * halfW, y: py + ny * halfW });
    rightPts.push({ x: px - nx * halfW, y: py - ny * halfW });
  }

  ctx.fillStyle = color;
  ctx.beginPath();
  leftPts.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  for (let i = rightPts.length - 1; i >= 0; i--) {
    ctx.lineTo(rightPts[i].x, rightPts[i].y);
  }
  ctx.closePath();
  ctx.fill();
}

// Diffuse watercolor ink/vermilion wash dab
export function drawInkWashDab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgbaInner: string,
  rgbaMid: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(1, rx));
  const g = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  g.addColorStop(0, rgbaInner);
  g.addColorStop(0.55, rgbaMid);
  g.addColorStop(1, 'rgba(247, 243, 235, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Dry-Brush Vermilion Sun (Hinomaru) matching the reference:
// Horizontal bristle strokes with ragged dry-bristle gaps on the right edge!
export function drawDryBrushVermilionSun(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft watercolor core wash (slightly deeper vermilion at bottom)
  const grad = ctx.createLinearGradient(0, -radius, 0, radius);
  grad.addColorStop(0, 'rgba(216, 62, 64, 0.84)');
  grad.addColorStop(0.55, 'rgba(206, 36, 36, 0.92)');
  grad.addColorStop(1, 'rgba(196, 24, 24, 0.96)');

  // Build organic ragged sun silhouette using horizontal dry-brush bristle bands
  const bands = 18;
  for (let i = 0; i < bands; i++) {
    const ny = -1 + (i + 0.5) * (2 / bands); // -1 to 1
    const halfChord = Math.sqrt(Math.max(0, 1 - ny * ny)) * radius;
    const yPos = ny * radius;
    const bandH = (radius * 2.15) / bands;

    // Deterministic organic bristle irregularity (dry gaps on right side)
    const leftJitter = Math.sin(i * 2.3) * radius * 0.06;
    const rightDryGap =
      i % 4 === 1 ? -radius * 0.16 : i % 3 === 0 ? radius * 0.08 : Math.cos(i * 1.9) * radius * 0.09;

    const xLeft = -halfChord + leftJitter;
    const xRight = halfChord + rightDryGap;

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(xLeft, yPos - bandH * 0.52, Math.max(4, xRight - xLeft), bandH * 1.04, bandH * 0.4);
    ctx.fill();
  }

  // Dry-paper white bristle streaks scratching inward from the right edge
  ctx.strokeStyle = 'rgba(247, 243, 235, 0.72)';
  ctx.lineCap = 'round';
  const scratches = [
    { y: -0.45, len: 0.42, w: 2.2 },
    { y: -0.18, len: 0.34, w: 1.8 },
    { y: 0.06, len: 0.46, w: 2.5 },
    { y: 0.32, len: 0.28, w: 1.6 },
  ];
  for (const sc of scratches) {
    const halfChord = Math.sqrt(Math.max(0, 1 - sc.y * sc.y)) * radius;
    ctx.lineWidth = sc.w;
    ctx.beginPath();
    ctx.moveTo(halfChord + 4, sc.y * radius);
    ctx.lineTo(halfChord - radius * sc.len, sc.y * radius + 1.5);
    ctx.stroke();
  }

  ctx.restore();
}

// Reference Sumi-e Mount Fuji painted with stacked translucent 'multiply' washes.
// Every contour is a Bézier curve: no straight geometric edges, no triangles.
export function drawSumiFujiPeak(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  width: number,
  height: number
) {
  const w = width;
  const h = height;
  ctx.save();

  const silhouette = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 0.52 * w, baseY);
    ctx.bezierCurveTo(cx - 0.3 * w, baseY - 0.12 * h, cx - 0.16 * w, baseY - 0.62 * h, cx - 0.045 * w, baseY - 0.97 * h);
    ctx.quadraticCurveTo(cx, baseY - 1.02 * h, cx + 0.05 * w, baseY - 0.97 * h);
    ctx.bezierCurveTo(cx + 0.16 * w, baseY - 0.62 * h, cx + 0.32 * w, baseY - 0.14 * h, cx + 0.54 * w, baseY);
    ctx.bezierCurveTo(cx + 0.3 * w, baseY + 0.05 * h, cx + 0.1 * w, baseY - 0.03 * h, cx - 0.12 * w, baseY + 0.04 * h);
    ctx.bezierCurveTo(cx - 0.3 * w, baseY + 0.08 * h, cx - 0.42 * w, baseY - 0.01 * h, cx - 0.52 * w, baseY);
    ctx.closePath();
  };

  const shadeSlope = (dx: number) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY - 0.98 * h);
    ctx.bezierCurveTo(cx + 0.16 * w, baseY - 0.62 * h, cx + 0.32 * w, baseY - 0.14 * h, cx + 0.54 * w, baseY);
    ctx.bezierCurveTo(cx + 0.36 * w, baseY + 0.04 * h, cx + 0.2 * w, baseY - 0.02 * h, cx + 0.08 * w, baseY + 0.02 * h);
    ctx.bezierCurveTo(cx + 0.07 * w, baseY - 0.4 * h, cx + dx * 0.4, baseY - 0.7 * h, cx + dx, baseY - 0.98 * h);
    ctx.closePath();
  };

  ctx.globalCompositeOperation = 'multiply';

  // Pale wet underwash: three offset layers give the watercolor pooling
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate((i - 1) * 3, i * 1.5);
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#3D3A35';
    silhouette();
    ctx.fill();
    ctx.restore();
  }

  // Shaded right flank built up in successive washes
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#161616';
    shadeSlope(0.005 * w + i * 0.006 * w);
    ctx.fill();
  }

  // Diluted vertical gully washes on the left flank
  for (let i = 0; i < 4; i++) {
    const sx = cx - 0.05 * w - i * 0.05 * w;
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(sx, baseY - 0.85 * h);
    ctx.bezierCurveTo(sx - 0.03 * w, baseY - 0.55 * h, sx - 0.08 * w, baseY - 0.25 * h, sx - 0.14 * w, baseY - 0.02 * h);
    ctx.bezierCurveTo(sx - 0.08 * w, baseY - 0.05 * h, sx - 0.02 * w, baseY - 0.3 * h, sx + 0.015 * w, baseY - 0.6 * h);
    ctx.bezierCurveTo(sx + 0.02 * w, baseY - 0.72 * h, sx + 0.01 * w, baseY - 0.8 * h, sx, baseY - 0.85 * h);
    ctx.closePath();
    ctx.fill();
  }

  // Layered horizontal mist: soft elongated blobs that dissolve into the paper
  const mist = [
    { x: -0.4, y: 0.06, rx: 0.34, ry: 0.13 },
    { x: -0.1, y: 0.12, rx: 0.3, ry: 0.12 },
    { x: 0.24, y: 0.16, rx: 0.36, ry: 0.13 },
    { x: 0.44, y: -0.05, rx: 0.17, ry: 0.09 },
    { x: -0.3, y: -0.04, rx: 0.2, ry: 0.08 },
  ];
  for (const m of mist) {
    for (let layer = 0; layer < 3; layer++) {
      drawInkWashDab(
        ctx,
        cx + m.x * w + layer * 5,
        baseY + m.y * h,
        m.rx * w * (1 - layer * 0.14),
        m.ry * h * (1 - layer * 0.1),
        'rgba(48, 46, 44, 0.07)',
        'rgba(87, 83, 78, 0.035)'
      );
    }
  }

  ctx.globalCompositeOperation = 'source-over';

  // Dry-brush ridge strokes: pale on the left, deep sumi black on the right
  const strokes: { sx: number; sy: number; ex: number; ey: number; w0: number; w1: number; col: string }[] = [
    { sx: -0.06, sy: -0.8, ex: -0.4, ey: -0.02, w0: 4, w1: 1, col: 'rgba(55, 53, 50, 0.3)' },
    { sx: -0.04, sy: -0.74, ex: -0.22, ey: -0.03, w0: 6, w1: 1.4, col: 'rgba(26, 25, 23, 0.36)' },
    { sx: 0.03, sy: -0.74, ex: 0.09, ey: 0.02, w0: 10, w1: 2.4, col: 'rgba(17, 17, 17, 0.74)' },
    { sx: 0.06, sy: -0.72, ex: 0.24, ey: 0.01, w0: 12, w1: 3, col: 'rgba(17, 17, 17, 0.7)' },
    { sx: 0.09, sy: -0.66, ex: 0.38, ey: -0.01, w0: 8, w1: 1.8, col: 'rgba(26, 25, 23, 0.58)' },
    { sx: 0.12, sy: -0.58, ex: 0.5, ey: 0.02, w0: 5, w1: 1, col: 'rgba(35, 33, 30, 0.5)' },
  ];
  for (const st of strokes) {
    drawTaperedBrushStroke(
      ctx,
      cx + w * st.sx,
      baseY + h * st.sy,
      cx + w * ((st.sx + st.ex) * 0.5 + (st.sx > 0 ? 0.02 : -0.025)),
      baseY + h * ((st.sy + st.ey) * 0.5),
      cx + w * st.ex,
      baseY + h * st.ey,
      st.w0,
      st.w1,
      st.col
    );
  }

  // Snow cap kept as bare Washi paper (Ma), with an irregular melt line
  ctx.fillStyle = '#F4EFE6';
  ctx.beginPath();
  ctx.moveTo(cx - 0.09 * w, baseY - 0.7 * h);
  ctx.bezierCurveTo(cx - 0.07 * w, baseY - 0.9 * h, cx - 0.03 * w, baseY - 0.99 * h, cx, baseY - 1.01 * h);
  ctx.quadraticCurveTo(cx + 0.04 * w, baseY - 0.99 * h, cx + 0.06 * w, baseY - 0.96 * h);
  ctx.bezierCurveTo(cx + 0.09 * w, baseY - 0.85 * h, cx + 0.11 * w, baseY - 0.72 * h, cx + 0.13 * w, baseY - 0.62 * h);
  ctx.bezierCurveTo(cx + 0.09 * w, baseY - 0.7 * h, cx + 0.07 * w, baseY - 0.6 * h, cx + 0.04 * w, baseY - 0.72 * h);
  ctx.bezierCurveTo(cx + 0.02 * w, baseY - 0.58 * h, cx - 0.01 * w, baseY - 0.7 * h, cx - 0.03 * w, baseY - 0.64 * h);
  ctx.bezierCurveTo(cx - 0.06 * w, baseY - 0.74 * h, cx - 0.08 * w, baseY - 0.66 * h, cx - 0.09 * w, baseY - 0.7 * h);
  ctx.closePath();
  ctx.fill();

  drawTaperedBrushStroke(
    ctx,
    cx + 0.03 * w,
    baseY - 0.99 * h,
    cx + 0.1 * w,
    baseY - 0.78 * h,
    cx + 0.17 * w,
    baseY - 0.56 * h,
    2.2,
    0.5,
    'rgba(22, 22, 22, 0.4)'
  );

  ctx.restore();
}

// Irregular blossom cluster: many small uneven dabs in vermilion and pale rose at varying opacity.
function drawBlossomCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  seed: number
) {
  const rand = (n: number) => {
    const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const dabs = 5 + Math.floor(rand(0) * 4);
  for (let i = 0; i < dabs; i++) {
    const ang = rand(i + 1) * Math.PI * 2;
    const dist = rand(i + 9) * size * 0.9;
    const px = x + Math.cos(ang) * dist;
    const py = y + Math.sin(ang) * dist * 0.8;
    const r = size * (0.22 + rand(i + 17) * 0.26);
    const vermilion = rand(i + 25) > 0.42;
    const alpha = 0.4 + rand(i + 33) * 0.5;
    ctx.fillStyle = vermilion ? `rgba(200, 29, 37, ${alpha})` : `rgba(232, 165, 152, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * (0.65 + rand(i + 41) * 0.3), rand(i + 49) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  // a single tiny ink stamen
  ctx.fillStyle = 'rgba(22, 22, 22, 0.55)';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

// Sweeping gnarled sakura bough. It swells out of the paper with a soft ink bleed
// (never sliced flat by the canvas edge) and ends in hair-thin twigs.
export function drawSweepingSakuraBranch(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  scale = 1,
  t = 0
) {
  ctx.save();
  ctx.translate(startX, startY);
  ctx.scale(scale, scale);

  const sway = Math.sin(t * 1.3) * 2.2;

  // Ink bleed where the brush touches down
  drawInkWashDab(ctx, 14, 8, 30, 20, 'rgba(22, 22, 22, 0.34)', 'rgba(22, 22, 22, 0.1)');

  // Bough: brush press (thin -> thick) then gradual taper
  drawTaperedBrushStroke(ctx, 4, 0, 20, 10, 44, 30, 3, 17, '#111111');
  drawTaperedBrushStroke(ctx, 44, 30, 80, 44, 118, 56 + sway * 0.3, 17, 9, '#111111');
  drawTaperedBrushStroke(ctx, 30, 18, 70, 34, 112, 49 + sway * 0.3, 5, 2, 'rgba(95, 92, 86, 0.5)');

  drawTaperedBrushStroke(ctx, 114, 55 + sway * 0.3, 168, 92, 225, 118 + sway * 0.6, 9, 3.5, '#111111');
  drawTaperedBrushStroke(ctx, 162, 86 + sway * 0.4, 232, 86, 305, 58 + sway, 4.5, 1.0, '#1A1917');
  drawTaperedBrushStroke(ctx, 34, 24, 42, 82, 115, 108 + sway * 0.5, 9, 3.2, '#161616');
  drawTaperedBrushStroke(ctx, 112, 107 + sway * 0.5, 162, 128, 198, 165 + sway * 0.8, 3.6, 0.8, '#292524');
  drawTaperedBrushStroke(ctx, 88, 44, 118, 18, 152, -4 + sway * 0.4, 4.2, 0.9, '#161616');
  drawTaperedBrushStroke(ctx, 185, 84 + sway * 0.5, 225, 50, 260, 22 + sway * 0.8, 2.8, 0.7, '#292524');

  const clusters = [
    { x: 46, y: 56, s: 11 },
    { x: 70, y: 70, s: 13 },
    { x: 96, y: 40, s: 12 },
    { x: 116, y: 22, s: 14 },
    { x: 140, y: 8, s: 11 },
    { x: 132, y: 66, s: 13 },
    { x: 152, y: 46, s: 15 },
    { x: 172, y: 34, s: 12 },
    { x: 160, y: 96, s: 13 },
    { x: 186, y: 114, s: 11 },
    { x: 200, y: 74, s: 13 },
    { x: 228, y: 66, s: 14 },
    { x: 250, y: 50, s: 12 },
    { x: 272, y: 40, s: 13 },
    { x: 296, y: 60, s: 11 },
    { x: 142, y: 126, s: 12 },
    { x: 178, y: 148, s: 11 },
    { x: 80, y: 104, s: 12 },
    { x: 106, y: 116, s: 13 },
  ];
  clusters.forEach((c, i) => {
    drawBlossomCluster(ctx, c.x + sway * 0.5, c.y + sway * 0.4, c.s, i + 1);
  });

  ctx.restore();
}

// Multi-layered Sumi-e Mountain Ranges (keeps compatibility + adds snow-capped Fuji centerpiece)
export function drawOrganicSumiMountains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scrollOffset = 0,
  horizonRatio = 0.72
) {
  const baseH = h * horizonRatio;
  // Centerpiece Mount Fuji peak styled after the reference painting
  const peakX = w * 0.62 - (scrollOffset * 0.15) % (w * 0.25);
  drawSumiFujiPeak(ctx, peakX, baseH, Math.min(w * 0.58, 520), Math.min(baseH * 0.68, 175));
}

// Organic Calligraphic Sakura Tree (uses /assets/sakura.png if present, otherwise gnarled twigs + blossom dabs)
export function drawOrganicSakuraTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  t = 0
) {
  const customSakura = sumiAssets.getAsset('sakura');
  if (customSakura) {
    const sw = 88 * scale;
    const sh = 88 * scale;
    ctx.drawImage(customSakura, x - sw / 2, y - sh * 0.82, sw, sh);
    return;
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const sway = Math.sin(t * 1.6 + x * 0.05) * 1.6;

  // Gnarled crooked ink trunk & angular twigs
  drawTaperedBrushStroke(ctx, -2, 14, -7, -4, 3, -22, 8.5, 2.8, '#111111');
  drawTaperedBrushStroke(ctx, 0, -9, -12, -16, -24 + sway * 0.5, -26, 4.2, 0.8, '#111111');
  drawTaperedBrushStroke(ctx, 2, -15, 13, -21, 25 + sway * 0.5, -28, 3.8, 0.8, '#111111');
  drawTaperedBrushStroke(ctx, 1, -19, -3, -27, -7 + sway * 0.6, -35, 2.8, 0.6, '#292524');

  // Authentic multi-tone vermilion / carmine / rose sakura blossom dabs
  const dabs = [
    { dx: -22 + sway, dy: -26, s: 7.5, v: 0 },
    { dx: -13 + sway, dy: -31, s: 8.5, v: 1 },
    { dx: -4 + sway, dy: -35, s: 8, v: 2 },
    { dx: 8 + sway, dy: -33, s: 8.5, v: 0 },
    { dx: 18 + sway, dy: -28, s: 7.5, v: 3 },
    { dx: 25 + sway, dy: -25, s: 7, v: 0 },
    { dx: 2 + sway, dy: -24, s: 7, v: 1 },
  ];
  for (const d of dabs) {
    drawBlossomCluster(ctx, d.dx, d.dy, d.s * 1.5, d.v + 11);
  }

  ctx.restore();
}

// Organic Calligraphic Japanese Pine (Matsu) — zero triangles!
export function drawOrganicPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawTaperedBrushStroke(ctx, 0, 0, -6, -18, 4, -38, 6.5, 1.6, 'rgba(17, 17, 17, 0.52)');
  drawTaperedBrushStroke(ctx, -2, -18, -14, -22, -22, -21, 3.2, 0.7, 'rgba(17, 17, 17, 0.45)');
  drawTaperedBrushStroke(ctx, 2, -28, 13, -31, 20, -30, 2.8, 0.7, 'rgba(17, 17, 17, 0.45)');

  drawInkWashDab(ctx, -19, -23, 15, 6, 'rgba(17, 17, 17, 0.42)', 'rgba(22, 22, 22, 0.14)');
  drawInkWashDab(ctx, 17, -32, 15, 6, 'rgba(17, 17, 17, 0.38)', 'rgba(22, 22, 22, 0.14)');
  drawInkWashDab(ctx, 3, -41, 18, 7, 'rgba(17, 17, 17, 0.46)', 'rgba(22, 22, 22, 0.16)');

  ctx.restore();
}

// Organic Calligraphic Torii Gate (uses /assets/torii.png if present)
export function drawOrganicTorii(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  scale = 1
) {
  const customTorii = sumiAssets.getAsset('torii');
  if (customTorii) {
    const tw = 92 * scale;
    const th = 104 * scale;
    ctx.drawImage(customTorii, gx - tw / 2, gy - th + 6, tw, th);
    return;
  }

  ctx.save();
  ctx.translate(gx, gy);
  ctx.scale(scale, scale);

  ctx.fillStyle = '#292524';
  ctx.fillRect(-26, -8, 13, 8);
  ctx.fillRect(13, -8, 13, 8);

  drawTaperedBrushStroke(ctx, -20, -8, -19, -46, -18, -82, 9.5, 7.5, '#111111');
  drawTaperedBrushStroke(ctx, 20, -8, 19, -46, 18, -82, 9.5, 7.5, '#111111');
  drawTaperedBrushStroke(ctx, -29, -64, 0, -65, 29, -64, 6, 6, '#111111');

  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.moveTo(-38, -87);
  ctx.quadraticCurveTo(0, -78, 38, -87);
  ctx.lineTo(34, -77);
  ctx.quadraticCurveTo(0, -71, -34, -77);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#C81D25';
  ctx.fillRect(-6, -77, 12, 14);
  ctx.strokeStyle = '#B47B2B';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(-6, -77, 12, 14);

  ctx.restore();
}
