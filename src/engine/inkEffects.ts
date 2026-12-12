// Procedural Sumi-e Calligraphic Ink Effects Engine (Canvas 2D)
// Handles radial ink splatters on building placement, flowing synergy beads,
// and the full-scroll calligraphic Ink Dragon sweep.

export interface InkSplatter {
  x: number;
  y: number;
  elapsed: number;
  duration: number;
  droplets: { angle: number; dist: number; size: number }[];
}

export class SanctuaryInkFX {
  public splatters: InkSplatter[] = [];

  public spawnBuildSplatter(x: number, y: number) {
    const droplets = Array.from({ length: 14 }, (_, i) => ({
      angle: (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35,
      dist: 24 + Math.random() * 44,
      size: 2.5 + Math.random() * 5,
    }));
    this.splatters.push({
      x,
      y,
      elapsed: 0,
      duration: 0.75,
      droplets,
    });
  }

  public updateAndDraw(ctx: CanvasRenderingContext2D, dt: number) {
    const alive: InkSplatter[] = [];
    for (const sp of this.splatters) {
      sp.elapsed += dt;
      if (sp.elapsed >= sp.duration) continue;
      alive.push(sp);

      const p = sp.elapsed / sp.duration;
      const easeOut = 1 - Math.pow(1 - p, 3);
      const alpha = Math.max(0, 1 - p);

      ctx.save();
      // Expanding circular calligraphic shockwave ring
      ctx.strokeStyle = `rgba(22, 22, 22, ${alpha * 0.55})`;
      ctx.lineWidth = 3 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 18 + easeOut * 54, (18 + easeOut * 54) * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Radial ink droplets spreading onto Washi paper
      for (const d of sp.droplets) {
        const dx = sp.x + Math.cos(d.angle) * d.dist * easeOut;
        const dy = sp.y + Math.sin(d.angle) * d.dist * 0.52 * easeOut;
        ctx.fillStyle = `rgba(22, 22, 22, ${alpha * 0.78})`;
        ctx.beginPath();
        ctx.ellipse(dx, dy, d.size, d.size * 0.65, d.angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    this.splatters = alive;
  }
}

// Animated ink droplets flowing along synergy links and Ink Paths
export function drawFlowingSynergyBeads(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number,
  isGold = false
) {
  const count = 3;
  for (let i = 0; i < count; i++) {
    const phase = (t * 0.55 + i / count) % 1;
    const bx = x1 + (x2 - x1) * phase;
    const by = y1 + (y2 - y1) * phase;
    const r = 2.6 + Math.sin(phase * Math.PI) * 1.4;

    ctx.save();
    ctx.fillStyle = isGold ? 'rgba(180, 123, 43, 0.92)' : 'rgba(22, 22, 22, 0.85)';
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle luminous core
    ctx.fillStyle = isGold ? 'rgba(244, 239, 230, 0.85)' : 'rgba(200, 29, 37, 0.7)';
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Immense Calligraphic Ink Dragon sweeping across the entire Expedition scroll
export function drawCalligraphicDragonSweep(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  remainingTimer: number,
  maxTimer = 1.15
) {
  const progress = 1 - Math.max(0, Math.min(1, remainingTimer / maxTimer));
  const alpha = progress < 0.75 ? 1 : Math.max(0, (1 - progress) / 0.25);
  const headX = -80 + progress * (w + 260);

  ctx.save();
  ctx.globalAlpha = alpha;

  // Wide ink-wash trail behind the dragon body
  const segments = 26;
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const frac = i / segments;
    const sx = headX - frac * Math.min(w * 0.72, 540);
    const sy = h * 0.54 + Math.sin(sx * 0.016 - progress * 8) * (h * 0.22);
    pts.push({ x: sx, y: sy });
  }

  // Outer diluted ink wash aura
  ctx.strokeStyle = 'rgba(22, 22, 22, 0.22)';
  ctx.lineWidth = 54;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Core tapering Sumi-e dragon spine
  for (let i = 0; i < pts.length - 1; i++) {
    const taper = 1 - i / pts.length;
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = Math.max(4, 30 * taper);
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y);
    ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
    ctx.stroke();

    // Vermilion dorsal calligraphy ribbon
    if (i % 2 === 0) {
      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = Math.max(2, 9 * taper);
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y - 6 * taper);
      ctx.lineTo(pts[i + 1].x, pts[i + 1].y - 6 * taper);
      ctx.stroke();
    }
  }

  // Expressive Dragon Head, Horns & Whiskers
  const head = pts[0];
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.ellipse(head.x + 8, head.y, 26, 16, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Antler horns
  ctx.strokeStyle = '#B47B2B';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(head.x - 4, head.y - 10);
  ctx.lineTo(head.x - 24, head.y - 34);
  ctx.moveTo(head.x + 4, head.y - 12);
  ctx.lineTo(head.x - 10, head.y - 38);
  ctx.stroke();

  // Glowing vermilion eye
  ctx.fillStyle = '#C81D25';
  ctx.beginPath();
  ctx.arc(head.x + 14, head.y - 4, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Flowing calligraphy whiskers
  ctx.strokeStyle = '#C81D25';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(head.x + 26, head.y + 4);
  ctx.quadraticCurveTo(head.x + 44, head.y - 10, head.x + 58, head.y + 8);
  ctx.stroke();

  // Title calligraphy seal
  ctx.fillStyle = '#161616';
  ctx.font = 'bold 26px "Cinzel", serif';
  ctx.textAlign = 'center';
  ctx.fillText('龍 — TRAIT DU DRAGON — 龍', w / 2, h * 0.17);

  ctx.restore();
}
