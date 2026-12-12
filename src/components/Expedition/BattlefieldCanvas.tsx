import React, { useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { ACTS } from '../../data/gameData';
import {
  BATTLEFIELD_HEIGHT,
  BATTLEFIELD_WIDTH,
  GATE_X,
  LANE_Y,
  PORTAL_X,
} from '../../engine/combatEngine';
import { drawCalligraphicDragonSweep } from '../../engine/inkEffects';
import {
  drawDryBrushVermilionSun,
  drawInkWashDab,
  drawOrganicPineTree,
  drawOrganicSakuraTree,
  drawOrganicTorii,
  drawSumiFujiPeak,
  drawSweepingSakuraBranch,
  drawTaperedBrushStroke,
  fillWashiBackground,
  sumiAssets,
} from '../../engine/sumiRenderer';
import { BattlefieldUnit } from '../../types/game';

const LANE_KANJI = ['上 · HAUTE', '中 · CENTRALE', '下 · BASSE'];

function drawExpressiveFighter(
  ctx: CanvasRenderingContext2D,
  u: BattlefieldUnit,
  ux: number,
  uy: number,
  unitScale: number,
  t: number
) {
  ctx.save();
  ctx.translate(ux, uy);
  ctx.scale(unitScale, unitScale);

  const isPlayer = u.side === 'player';
  const height = u.isBoss ? 72 : u.radius >= 20 ? 58 : 48;
  const halfH = height / 2;
  const mainColor = u.hitFlash > 0 ? '#57534E' : isPlayer ? '#161616' : '#C81D25';
  const accentColor =
    u.glyphElement === 'vermilion'
      ? '#C81D25'
      : u.glyphElement
      ? '#B47B2B'
      : isPlayer
      ? '#EAE2D3'
      : '#161616';

  const bob = u.role === 'barricade' ? 0 : Math.sin(t * 7 + u.x * 0.05) * 2.2;
  const lunge = u.attackAnim > 0 ? (isPlayer ? 9 : -9) * u.attackAnim : 0;
  const cx = lunge;
  const cy = -8 + bob;

  // Diffuse ground ink shadow
  drawInkWashDab(
    ctx,
    0,
    halfH * 0.62,
    height * 0.42,
    8,
    'rgba(22, 22, 22, 0.24)',
    'rgba(22, 22, 22, 0.08)'
  );

  if (u.role === 'barricade') {
    for (let dx = -14; dx <= 14; dx += 7) {
      drawTaperedBrushStroke(ctx, cx + dx, cy + 20, cx + dx + 1, cy, cx + dx, cy - 22, 4.5, 3, '#161616');
    }
    drawTaperedBrushStroke(ctx, cx - 20, cy - 6, cx, cy - 7, cx + 20, cy - 6, 3.5, 3.5, '#B47B2B');
    drawTaperedBrushStroke(ctx, cx - 20, cy + 8, cx, cy + 7, cx + 20, cy + 8, 3.5, 3.5, '#B47B2B');
    ctx.restore();
    return;
  }

  if (u.role === 'dragon') {
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 32, cy + 8 + Math.sin(t * 7) * 6);
    ctx.bezierCurveTo(cx - 12, cy - 22, cx + 10, cy + 20, cx + 30, cy - 8);
    ctx.stroke();

    ctx.strokeStyle = '#C81D25';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 8 + Math.sin(t * 7) * 6);
    ctx.bezierCurveTo(cx - 10, cy - 18, cx + 8, cy + 16, cx + 28, cy - 8);
    ctx.stroke();

    ctx.fillStyle = '#B47B2B';
    ctx.beginPath();
    ctx.arc(cx + 30, cy - 8, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Boss Vermilion Ink Aura
  if (u.isBoss) {
    drawInkWashDab(
      ctx,
      cx,
      cy,
      halfH + 16 + Math.sin(t * 5) * 4,
      halfH + 12,
      'rgba(200, 29, 37, 0.34)',
      'rgba(200, 29, 37, 0.12)'
    );
  }

  // Slowed ink mist visual
  if (u.slowTimer && u.slowTimer > 0) {
    drawInkWashDab(ctx, cx, cy + 8, 22, 12, 'rgba(22, 22, 22, 0.32)', 'rgba(22, 22, 22, 0.1)');
  }

  // Glyph Ring
  if (u.glyphElement) {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + halfH * 0.55, height * 0.44, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Flowing Cape / Haori
  const flutter = Math.sin(t * 9 + u.x * 0.1) * 5;
  ctx.fillStyle = isPlayer ? 'rgba(22, 22, 22, 0.86)' : 'rgba(138, 17, 23, 0.86)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - halfH * 0.25);
  ctx.quadraticCurveTo(
    cx + (isPlayer ? -22 : 22),
    cy + flutter * 0.5,
    cx + (isPlayer ? -30 : 30),
    cy + halfH * 0.52 + flutter
  );
  ctx.lineTo(cx + (isPlayer ? -7 : 7), cy + halfH * 0.58);
  ctx.closePath();
  ctx.fill();

  // Legs
  const stride = Math.sin(t * 10 + u.x * 0.08) * 5.5;
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = u.isBoss ? 6.5 : 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 4, cy + halfH * 0.2);
  ctx.lineTo(cx - 6 - stride, cy + halfH * 0.62);
  ctx.moveTo(cx + 4, cy + halfH * 0.2);
  ctx.lineTo(cx + 6 + stride, cy + halfH * 0.62);
  ctx.stroke();

  // Torso
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.moveTo(cx - height * 0.23, cy + halfH * 0.28);
  ctx.lineTo(cx - height * 0.17, cy - halfH * 0.32);
  ctx.lineTo(cx + height * 0.17, cy - halfH * 0.32);
  ctx.lineTo(cx + height * 0.23, cy + halfH * 0.28);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.beginPath();
  ctx.arc(cx, cy - halfH * 0.52, height * 0.18, 0, Math.PI * 2);
  ctx.fill();

  if (isPlayer) {
    // Kasa / Kabuto Helmet
    ctx.fillStyle = '#161616';
    ctx.beginPath();
    ctx.moveTo(cx - height * 0.3, cy - halfH * 0.58);
    ctx.quadraticCurveTo(cx, cy - halfH * 0.98, cx + height * 0.3, cy - halfH * 0.58);
    ctx.closePath();
    ctx.fill();

    if (u.role === 'ranged') {
      ctx.strokeStyle = accentColor === '#EAE2D3' ? '#161616' : accentColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(cx + 13, cy - 3, 17, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    } else if (u.role === 'assassin') {
      drawTaperedBrushStroke(
        ctx,
        cx - 4,
        cy - halfH * 0.36,
        cx - 22,
        cy - halfH * 0.48 + flutter,
        cx - 34,
        cy - halfH * 0.18 + flutter,
        4.5,
        1.0,
        '#C81D25'
      );
    } else if (u.role === 'healer' || u.role === 'buffer') {
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + 15, cy + halfH * 0.6);
      ctx.lineTo(cx + 15, cy - halfH * 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 15, cy - halfH * 0.78, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Tapered Katana / Yari Spear
      drawTaperedBrushStroke(
        ctx,
        cx + 5,
        cy + 4,
        cx + height * 0.36,
        cy - halfH * 0.3,
        cx + height * 0.72,
        cy - halfH * 0.7,
        4.2,
        1.0,
        '#161616'
      );
    }
  } else {
    // Tapered Curved Oni Horns
    drawTaperedBrushStroke(
      ctx,
      cx - 5,
      cy - halfH * 0.64,
      cx - 11,
      cy - halfH * 0.9,
      cx - 14,
      cy - halfH * 1.18,
      5,
      0.8,
      '#161616'
    );
    drawTaperedBrushStroke(
      ctx,
      cx + 5,
      cy - halfH * 0.64,
      cx + 11,
      cy - halfH * 0.9,
      cx + 14,
      cy - halfH * 1.18,
      5,
      0.8,
      '#161616'
    );

    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(cx - 6, cy - halfH * 0.56, 3.5, 2.5);
    ctx.fillRect(cx + 2, cy - halfH * 0.56, 3.5, 2.5);
  }

  // Kanji emblem
  ctx.fillStyle = '#FAF8F5';
  ctx.font = `bold ${u.isBoss ? 15 : 11}px "Cinzel", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.kanji, cx, cy);

  // Unit HP bar
  const hpPct = Math.max(0, u.hp / u.maxHp);
  const barW = u.isBoss ? 64 : 34;
  const barH = u.isBoss ? 6.5 : 4.5;
  ctx.fillStyle = '#EAE2D3';
  ctx.fillRect(cx - barW / 2, cy - halfH - 15, barW, barH);
  ctx.fillStyle = isPlayer ? '#161616' : '#C81D25';
  ctx.fillRect(cx - barW / 2, cy - halfH - 15, barW * hpPct, barH);
  ctx.strokeStyle = '#1A1917';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(cx - barW / 2, cy - halfH - 15, barW, barH);

  ctx.restore();
}

export const BattlefieldCanvas: React.FC = () => {
  const { combatRef, expedition } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ w: 960, h: 340, dpr: 1 });

  // ResizeObserver for distortion-free crisp canvas at any viewport / tab switch
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncMetrics = () => {
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(150, container.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    syncMetrics();
    const ro = new ResizeObserver(() => syncMetrics());
    ro.observe(container);
    window.addEventListener('resize', syncMetrics);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncMetrics);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const render = () => {
      const sim = combatRef.current;
      const { w, h, dpr } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scaleX = w / BATTLEFIELD_WIDTH;
      const scaleY = h / BATTLEFIELD_HEIGHT;
      const unitScale = Math.max(0.78, Math.min(1.22, Math.min(scaleX, scaleY) * 0.98));
      const t = performance.now() / 1000;

      // 1. Offscreen Washi Paper Grain + Act Theme Wash + Optional /assets/bg_battle.png
      fillWashiBackground(ctx, w, h);
      const activeAct = ACTS.find((a) => a.id === expedition.actId);
      if (activeAct?.themeTint) {
        ctx.fillStyle = activeAct.themeTint;
        ctx.fillRect(0, 0, w, h);
      }

      const snap = sim ? sim.getSnapshot() : null;
      ctx.save();
      if (snap && snap.shakeIntensity > 0.2) {
        const sx = (Math.random() - 0.5) * snap.shakeIntensity * 1.4;
        const sy = (Math.random() - 0.5) * snap.shakeIntensity * 1.4;
        ctx.translate(sx, sy);
      }

      const customBattleBg = sumiAssets.getAsset('bg_battle');
      if (customBattleBg) {
        ctx.drawImage(customBattleBg, 0, 0, w, h);
      } else {
        // Reference Sumi-e Composition: Dry-Brush Vermilion Sun + Snow-Capped Fuji + Sweeping Sakura Bough
        drawDryBrushVermilionSun(ctx, w * 0.85, h * 0.21, Math.max(24, Math.min(w, h) * 0.115));
        drawSumiFujiPeak(ctx, w * 0.62, h * 0.37, Math.min(w * 0.44, 420), Math.min(h * 0.32, 118));
        drawSweepingSakuraBranch(ctx, 8, 8, Math.min(0.84, h / 340), t);

        // Subtle Horizon Pine & Sakura accents
        const horizonY = h * 0.36;
        drawOrganicPineTree(ctx, w * 0.34, horizonY + 2, 0.68);
        drawOrganicSakuraTree(ctx, w * 0.88, horizonY + 4, 0.6, t + 1);
      }

      // 2. Three Parallel Calligraphic Lanes (Voie Haute, Centrale, Basse)
      for (let laneIdx = 0; laneIdx < 3; laneIdx++) {
        const ly = LANE_Y[laneIdx] * scaleY;
        const gx = GATE_X * scaleX;
        const px = PORTAL_X * scaleX;

        // Soft ink-wash path band
        const laneGrad = ctx.createLinearGradient(gx, ly, px, ly);
        laneGrad.addColorStop(0, 'rgba(26, 25, 23, 0.08)');
        laneGrad.addColorStop(0.5, 'rgba(180, 155, 115, 0.13)');
        laneGrad.addColorStop(1, 'rgba(200, 29, 37, 0.09)');
        ctx.fillStyle = laneGrad;
        ctx.fillRect(gx, ly - 16 * scaleY, px - gx, 28 * scaleY);

        // Tapered calligraphic lane baseline stroke
        drawTaperedBrushStroke(
          ctx,
          gx + 10,
          ly + 11 * scaleY,
          (gx + px) * 0.5,
          ly + 9 * scaleY + (laneIdx - 1) * 2,
          px - 10,
          ly + 11 * scaleY,
          2.6,
          1.4,
          'rgba(26, 25, 23, 0.34)'
        );

        // Subtle lane seal label on left edge
        ctx.fillStyle = 'rgba(41, 37, 36, 0.62)';
        ctx.font = 'bold 11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(LANE_KANJI[laneIdx], gx + 36, ly - 15 * scaleY);

        // Incoming strong-enemy threat glyph on right edge of the lane!
        if (snap && snap.laneThreats[laneIdx]) {
          const pulse = 0.65 + Math.sin(t * 9) * 0.35;
          const warnX = px - 26;
          const warnY = ly - 4 * scaleY;
          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = 'rgba(200, 29, 37, 0.16)';
          ctx.beginPath();
          ctx.arc(warnX, warnY, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#C81D25';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = '#C81D25';
          ctx.font = 'bold 13px "Cinzel", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('危', warnX, warnY + 0.5);
          ctx.restore();
        }
      }

      if (snap) {
        // 3. Temporary Persistent Ink Splatter Decals on Washi Floor
        for (const dc of snap.decals) {
          const alpha = Math.min(0.32, (dc.life / 2.0) * 0.32);
          ctx.save();
          ctx.translate(dc.x * scaleX, dc.y * scaleY);
          ctx.rotate(dc.rotation);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = dc.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, dc.rx * unitScale, dc.ry * unitScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 4. Telegraphed Vermilion Boss Oni Danger Zones
        for (const tg of snap.telegraphs) {
          const progress = Math.min(1, tg.elapsed / tg.duration);
          const tx = tg.x * scaleX;
          const ty = tg.y * scaleY;
          const rx = tg.radiusX * scaleX;
          const ry = tg.radiusY * scaleY;

          ctx.save();
          ctx.fillStyle = `rgba(200, 29, 37, ${0.12 + progress * 0.25})`;
          ctx.beginPath();
          ctx.ellipse(tx, ty, rx * progress, ry * progress, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#C81D25';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#C81D25';
          ctx.font = 'bold 12px "Cinzel", serif';
          ctx.textAlign = 'center';
          ctx.fillText('FRAPPE ONI !', tx, ty - ry - 5);
          ctx.restore();
        }

        // 5. Left: Allied Calligraphic Torii Gate (+ Optional /assets/torii.png)
        const gx = GATE_X * scaleX;
        const gy = LANE_Y[1] * scaleY + 26 * scaleY;
        drawOrganicTorii(ctx, gx, gy, unitScale * 1.15);

        const gatePct = Math.max(0, snap.gateHp / snap.gateMaxHp);
        const gateBarY = LANE_Y[0] * scaleY - 46 * scaleY;
        ctx.fillStyle = '#EAE2D3';
        ctx.fillRect(gx - 34, gateBarY, 68, 9);
        ctx.fillStyle = gatePct > 0.35 ? '#161616' : '#C81D25';
        ctx.fillRect(gx - 34, gateBarY, 68 * gatePct, 9);
        ctx.strokeStyle = '#1A1917';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx - 34, gateBarY, 68, 9);

        if (snap.gateTurretCount > 0) {
          drawInkWashDab(
            ctx,
            gx + 6,
            gateBarY + 22,
            14,
            14,
            'rgba(235, 165, 55, 0.75)',
            'rgba(200, 29, 37, 0.25)'
          );
        }

        // 6. Right: Vermilion Oni Corruption Portal spanning the scroll
        const px = PORTAL_X * scaleX;
        const py = LANE_Y[1] * scaleY;
        drawInkWashDab(
          ctx,
          px,
          py,
          38 * unitScale,
          88 * scaleY,
          'rgba(200, 29, 37, 0.44)',
          'rgba(22, 22, 22, 0.18)'
        );
        ctx.save();
        ctx.translate(px, py);
        ctx.strokeStyle = '#C81D25';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          20 * unitScale + Math.sin(t * 3) * 2.5,
          72 * scaleY + Math.cos(t * 3) * 3,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();

        const waveRemPct = snap.portalMaxHp > 0 ? snap.portalHp / snap.portalMaxHp : 0;
        ctx.fillStyle = '#EAE2D3';
        ctx.fillRect(px - 32, gateBarY, 64, 9);
        ctx.fillStyle = '#C81D25';
        ctx.fillRect(px - 32, gateBarY, 64 * waveRemPct, 9);
        ctx.strokeStyle = '#1A1917';
        ctx.strokeRect(px - 32, gateBarY, 64, 9);

        // 7. Golden Healing Halos around Monks & Allies
        for (const hh of snap.healHalos) {
          const p = 1 - hh.life / hh.maxLife;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - p);
          ctx.strokeStyle = '#B47B2B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(
            hh.x * scaleX,
            hh.y * scaleY + 6,
            (hh.radius * (0.55 + p * 0.55)) * unitScale,
            (hh.radius * 0.34 * (0.55 + p * 0.55)) * unitScale,
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
          ctx.restore();
        }

        // 8. Zigzag Electric Chain Lightning Arcs
        for (const arc of snap.arcs) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, arc.life / arc.maxLife);
          ctx.strokeStyle = '#161616';
          ctx.lineWidth = 5;
          ctx.beginPath();
          arc.points.forEach((pt, idx) => {
            const ax = pt.x * scaleX;
            const ay = pt.y * scaleY;
            if (idx === 0) ctx.moveTo(ax, ay);
            else ctx.lineTo(ax, ay);
          });
          ctx.stroke();

          ctx.strokeStyle = '#B47B2B';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.restore();
        }

        // 9. Expressive Units sorted by Y depth
        const sortedUnits = [...snap.units].sort((a, b) => a.y - b.y);
        for (const u of sortedUnits) {
          drawExpressiveFighter(ctx, u, u.x * scaleX, u.y * scaleY, unitScale, t);
        }

        // 10. Sword Slash Brush Arcs
        for (const sl of snap.slashes) {
          ctx.save();
          ctx.translate(sl.x * scaleX, sl.y * scaleY);
          ctx.rotate(sl.angle);
          ctx.globalAlpha = Math.max(0, sl.life / sl.maxLife);
          ctx.strokeStyle = sl.color;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(0, 0, 26 * unitScale, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
          ctx.restore();
        }

        // 11. Curved Arrows & Gun Projectiles
        for (const pr of snap.projectiles) {
          const prx = pr.x * scaleX;
          const pry = pr.y * scaleY;
          const col =
            pr.side === 'enemy'
              ? '#C81D25'
              : pr.glyphElement === 'wind' || pr.glyphElement === 'lightning'
              ? '#B47B2B'
              : pr.glyphElement === 'vermilion'
              ? '#C81D25'
              : '#161616';

          if (pr.isGunshot) {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(prx, pry, 4.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Oriented calligraphic arrow along parabolic tangent
            ctx.save();
            ctx.translate(prx, pry);
            ctx.rotate(pr.angle);
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-11, 0);
            ctx.lineTo(8, 0);
            ctx.stroke();
            // Arrowhead
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(4, -3.5);
            ctx.lineTo(4, 3.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        // 12. Ink Splatter Particles
        for (const pt of snap.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x * scaleX, pt.y * scaleY, pt.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 13. Floating Damage Numbers
        for (const ft of snap.floatingTexts) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
          ctx.fillStyle = ft.color;
          ctx.font = `bold ${ft.isCrit ? 18 : 14}px "IBM Plex Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(ft.text, ft.x * scaleX, ft.y * scaleY);
          ctx.restore();
        }

        if (snap.stormTimer > 0) {
          ctx.fillStyle = 'rgba(22, 22, 22, 0.07)';
          ctx.fillRect(0, 0, w, h);
        }

        // 14. Special Full-Screen Attack: Calligraphic Ink Dragon Sweep
        if (snap.dragonStrokeTimer > 0) {
          const progress = Math.min(1, Math.max(0, 1 - snap.dragonStrokeTimer / 1.15));
          drawCalligraphicDragonSweep(ctx, w, h, progress, t);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [combatRef, expedition.active, expedition.actId]);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex-1 min-h-0 bg-[#F4EFE6] border border-[#161616]/30 shadow-[0_4px_14px_rgba(22,22,22,0.06)] overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
