import React, { useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { BATTLEFIELD_HEIGHT, BATTLEFIELD_WIDTH } from '../../engine/afkCombatEngine';
import { drawIllustratedCharacter } from '../../engine/heroRenderer';
import { drawCalligraphicDragonSweep } from '../../engine/inkEffects';
import {
  drawDryBrushVermilionSun,
  drawOrganicPineTree,
  drawOrganicSakuraTree,
  drawSumiFujiPeak,
  drawSweepingSakuraBranch,
  drawTaperedBrushStroke,
  fillWashiBackground,
  sumiAssets,
} from '../../engine/sumiRenderer';

export const BattlefieldCanvas: React.FC = () => {
  const { afkCombatRef, expedition } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ w: 960, h: 320, dpr: 1 });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncMetrics = () => {
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(140, container.clientHeight);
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
      const sim = afkCombatRef.current;
      const { w, h, dpr } = sizeRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scaleX = w / BATTLEFIELD_WIDTH;
      const scaleY = h / BATTLEFIELD_HEIGHT;
      const unitScale = Math.max(0.75, Math.min(1.2, Math.min(scaleX, scaleY) * 1.04));
      const t = performance.now() / 1000;

      // 1. Offscreen Washi Paper Background
      fillWashiBackground(ctx, w, h);

      const snap = sim ? sim.getSnapshot() : null;
      const scroll = snap?.scrollDistance ?? 0;

      // Subtle atmospheric wash tint cycling every 10 stages
      const biomeIdx = Math.floor(((snap?.stage ?? 1) - 1) / 10) % 4;
      const biomeTints = [
        'rgba(22, 22, 22, 0.02)',
        'rgba(180, 123, 43, 0.05)',
        'rgba(200, 29, 37, 0.045)',
        'rgba(46, 74, 98, 0.055)',
      ];
      ctx.fillStyle = biomeTints[biomeIdx];
      ctx.fillRect(0, 0, w, h);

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
        drawDryBrushVermilionSun(ctx, w * 0.85, h * 0.21, Math.max(24, Math.min(w, h) * 0.11));
        drawSumiFujiPeak(
          ctx,
          w * 0.62 - ((scroll * 0.04) % 90),
          h * 0.39,
          Math.min(w * 0.48, 440),
          Math.min(h * 0.34, 120)
        );
        drawSweepingSakuraBranch(ctx, 8, 8, Math.min(0.82, h / 340), t);

        // Parallax scrolling horizon pines & sakura trees
        const horizonY = h * 0.38;
        const spacing = 260;
        const offset = (scroll * 0.32) % spacing;
        for (let px = -offset; px < w + spacing; px += spacing) {
          drawOrganicPineTree(ctx, px + 70, horizonY + 2, 0.64);
          drawOrganicSakuraTree(ctx, px + 195, horizonY + 4, 0.56, t + px * 0.01);
        }
      }

      // 2. Calligraphic Endless Road Band
      const roadTop = h * 0.42;
      const roadH = h * 0.52;
      const roadGrad = ctx.createLinearGradient(0, roadTop, 0, roadTop + roadH);
      roadGrad.addColorStop(0, 'rgba(180, 155, 115, 0.06)');
      roadGrad.addColorStop(0.5, 'rgba(180, 155, 115, 0.14)');
      roadGrad.addColorStop(1, 'rgba(26, 25, 23, 0.08)');
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, roadTop, w, roadH);

      // Scrolling ink ground strokes & milestone stones
      drawTaperedBrushStroke(ctx, 12, roadTop + 4, w * 0.5, roadTop + 2, w - 12, roadTop + 4, 2.2, 1.2, 'rgba(22,22,22,0.28)');
      drawTaperedBrushStroke(ctx, 12, roadTop + roadH - 4, w * 0.5, roadTop + roadH - 2, w - 12, roadTop + roadH - 4, 2.5, 1.4, 'rgba(22,22,22,0.34)');

      const stoneStep = 140;
      const stoneOff = (scroll * 0.85) % stoneStep;
      ctx.fillStyle = 'rgba(41, 37, 36, 0.18)';
      for (let sx = -stoneOff; sx < w + stoneStep; sx += stoneStep) {
        ctx.beginPath();
        ctx.ellipse(sx, h * 0.88, 12, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (snap) {
        // 3. Persistent Ink Splatter Decals
        for (const dc of snap.decals) {
          const alpha = Math.min(0.32, (dc.life / 2.2) * 0.32);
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

        // 4. Boss Telegraphed Vermilion Impact Zones
        for (const tel of snap.telegraphs) {
          const p = Math.min(1, tel.elapsed / Math.max(0.1, tel.duration));
          const tx = tel.x * scaleX;
          const ty = tel.y * scaleY;
          const rx = tel.radiusX * scaleX;
          const ry = tel.radiusY * scaleY;
          ctx.save();
          ctx.fillStyle = `rgba(200, 29, 37, ${0.12 + p * 0.25})`;
          ctx.beginPath();
          ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#C81D25';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.ellipse(tx, ty, rx * p, ry * p, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 5. Heal / Taiko Shockwave Halos
        for (const hl of snap.healHalos) {
          const alpha = Math.max(0, hl.life / hl.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#B47B2B';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(hl.x * scaleX, hl.y * scaleY, hl.radius * (1.25 - alpha * 0.4) * unitScale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 6. Illustrated Sumi-e Heroes & Enemies (Depth-sorted by Y)
        const sortedUnits = [...snap.units].sort((a, b) => a.y - b.y);
        for (const u of sortedUnits) {
          drawIllustratedCharacter(ctx, u, u.x * scaleX, u.y * scaleY, unitScale, t);
        }

        // 7. Calligraphic Slash Arcs
        for (const sl of snap.slashes) {
          const alpha = Math.max(0, sl.life / sl.maxLife);
          ctx.save();
          ctx.translate(sl.x * scaleX, sl.y * scaleY);
          ctx.rotate(sl.angle);
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = sl.color;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, 22 * unitScale, -0.9, 0.9);
          ctx.stroke();
          ctx.restore();
        }

        // 8. Lightning Chain Arcs
        for (const arc of snap.arcs) {
          const alpha = Math.max(0, arc.life / arc.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#B47B2B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          arc.points.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x * scaleX, pt.y * scaleY);
            else ctx.lineTo(pt.x * scaleX, pt.y * scaleY);
          });
          ctx.stroke();
          ctx.restore();
        }

        // 9. Curved Arrows / Vermilion Fireballs / Gunshots (Player & Enemy)
        for (const pr of snap.projectiles) {
          ctx.save();
          ctx.translate(pr.x * scaleX, pr.y * scaleY);
          ctx.rotate(pr.angle);
          if (pr.isGunshot) {
            ctx.fillStyle = '#C81D25';
            ctx.beginPath();
            ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#B47B2B';
            ctx.beginPath();
            ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const shaftColor = pr.side === 'enemy' ? '#C81D25' : '#161616';
            const tipColor = pr.side === 'enemy' ? '#161616' : '#C81D25';
            ctx.strokeStyle = shaftColor;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(9, 0);
            ctx.stroke();
            ctx.fillStyle = tipColor;
            ctx.beginPath();
            ctx.moveTo(11, 0);
            ctx.lineTo(4, -3.5);
            ctx.lineTo(4, 3.5);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // 10. Ink Splatter Particles
        for (const pt of snap.particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x * scaleX, pt.y * scaleY, pt.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 11. Floating Damage & Skill Banners
        for (const ft of snap.floatingTexts) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
          ctx.fillStyle = ft.color;
          ctx.font = `bold ${ft.isCrit ? 15 : 13}px "IBM Plex Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.fillText(ft.text, ft.x * scaleX, ft.y * scaleY);
          ctx.restore();
        }

        // 12. Calligraphic Ink Dragon Sweep
        if (snap.dragonStrokeTimer > 0) {
          const progress = Math.min(1, Math.max(0, 1 - snap.dragonStrokeTimer / 1.15));
          drawCalligraphicDragonSweep(ctx, w, h, progress, t);
        }

        // 13. Stage Clear Banner Overlay
        if (snap.waveCleared) {
          ctx.save();
          ctx.fillStyle = 'rgba(22, 22, 22, 0.85)';
          ctx.fillRect(w / 2 - 110, h * 0.12, 220, 30);
          ctx.strokeStyle = '#B47B2B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(w / 2 - 110, h * 0.12, 220, 30);
          ctx.fillStyle = '#FAF8F5';
          ctx.font = 'bold 14px "Cinzel", serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`PALIER ${snap.stage} PURIFIÉ →`, w / 2, h * 0.12 + 15);
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [afkCombatRef, expedition.active]);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex-1 min-h-0 bg-[#F4EFE6] border border-[#161616]/30 shadow-[0_4px_14px_rgba(22,22,22,0.06)] overflow-hidden"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
