import React, { useEffect, useRef, useState } from 'react';
import { BUILDINGS } from '../../data/gameData';
import { drawFlowingSynergyBeads, SanctuaryInkFX } from '../../engine/inkEffects';
import {
  drawDryBrushVermilionSun,
  drawInkWashDab,
  drawOrganicPineTree,
  drawOrganicSakuraTree,
  drawSumiFujiPeak,
  drawSweepingSakuraBranch,
  fillWashiBackground,
  sumiAssets,
} from '../../engine/sumiRenderer';
import { getOccupiedCells, previewPlacementBonuses } from '../../engine/synergyEngine';
import { BuildingId, PlacedBuilding, SanctuaryBonuses } from '../../types/game';
import { Crosshair, ZoomIn, ZoomOut } from 'lucide-react';

const TILE_W = 96;
const TILE_H = 48;

interface IsoCanvasProps {
  gridSize: number;
  buildings: PlacedBuilding[];
  bonuses: SanctuaryBonuses;
  selectedBuildId: BuildingId | null;
  movingInstanceId: string | null;
  selectedBuildingId: string | null;
  onTileClick: (row: number, col: number) => void;
  onHarvestBubble: (buildingId: BuildingId) => void;
  cameraApiRef?: React.MutableRefObject<{
    zoomIn: () => void;
    zoomOut: () => void;
    recenter: () => void;
  } | null>;
  onHoverPreviewChange: (
    preview: {
      valid: boolean;
      inkDelta: number;
      woodDelta: number;
      gateHpDelta: number;
      glyphDeltaPct: number;
      synergyCount: number;
    } | null
  ) => void;
}

interface Disciple {
  id: number;
  fromR: number;
  fromC: number;
  toR: number;
  toC: number;
  progress: number;
  speed: number;
}

interface HarvestBubble {
  instanceId: string;
  buildingId: BuildingId;
  screenX: number;
  screenY: number;
}

function gridToIso(r: number, c: number) {
  return {
    x: (c - r) * (TILE_W / 2),
    y: (c + r) * (TILE_H / 2),
  };
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  fill: string,
  stroke?: string,
  lineWidth = 1
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  d: number,
  height: number,
  topColor: string,
  leftColor: string,
  rightColor: string
) {
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.lineTo(cx, cy + d / 2);
  ctx.lineTo(cx, cy + d / 2 - height);
  ctx.lineTo(cx - w / 2, cy - height);
  ctx.closePath();
  ctx.fillStyle = leftColor;
  ctx.fill();
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + d / 2);
  ctx.lineTo(cx, cy + d / 2 - height);
  ctx.lineTo(cx + w / 2, cy - height);
  ctx.closePath();
  ctx.fillStyle = rightColor;
  ctx.fill();
  ctx.stroke();

  drawDiamond(ctx, cx, cy - height, w, d, topColor, '#161616', 1.4);
}

function drawIrimoyaRoof(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  peak: number,
  color = '#161616',
  goldTrim = false
) {
  const tip = w * 0.62;
  const roofPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - peak);
    // right slope sweeping out to an upturned eave tip
    ctx.bezierCurveTo(cx + w * 0.28, cy - peak * 0.12, cx + w * 0.46, cy + 3, cx + tip, cy - 4);
    // front eave curve
    ctx.quadraticCurveTo(cx + w * 0.3, cy + h * 0.52, cx, cy + h * 0.58);
    ctx.quadraticCurveTo(cx - w * 0.3, cy + h * 0.52, cx - tip, cy - 4);
    // left slope back to the ridge
    ctx.bezierCurveTo(cx - w * 0.46, cy + 3, cx - w * 0.28, cy - peak * 0.12, cx, cy - peak);
    ctx.closePath();
  };

  // Diluted-ink gradient instead of a solid black block
  const isVermilion = color.toUpperCase() === '#C81D25';
  const grad = ctx.createLinearGradient(cx, cy - peak, cx, cy + h * 0.58);
  if (isVermilion) {
    grad.addColorStop(0, 'rgba(200, 29, 37, 0.94)');
    grad.addColorStop(1, 'rgba(228, 110, 112, 0.78)');
  } else {
    grad.addColorStop(0, 'rgba(22, 22, 22, 0.94)');
    grad.addColorStop(0.65, 'rgba(41, 37, 36, 0.84)');
    grad.addColorStop(1, 'rgba(87, 83, 78, 0.7)');
  }
  roofPath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Pale tile courses following the curve
  ctx.save();
  roofPath();
  ctx.clip();
  ctx.strokeStyle = 'rgba(244, 239, 230, 0.2)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i++) {
    const k = i / 5;
    ctx.beginPath();
    ctx.moveTo(cx - tip, cy - 4 + k * 2);
    ctx.quadraticCurveTo(cx, cy + h * 0.58 * k + 4, cx + tip, cy - 4 + k * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp brush outline
  roofPath();
  ctx.strokeStyle = goldTrim ? '#B47B2B' : 'rgba(17, 17, 17, 0.92)';
  ctx.lineWidth = goldTrim ? 1.8 : 1.3;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Ridge beam with rounded brush ends
  ctx.strokeStyle = goldTrim ? '#B47B2B' : 'rgba(234, 226, 211, 0.85)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.14, cy - peak + 3);
  ctx.lineTo(cx + w * 0.14, cy - peak + 3);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawLanternGlow(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const pulse = 0.72 + Math.sin(t * 4 + x) * 0.18;
  const g = ctx.createRadialGradient(x, y, 1, x, y, 11);
  g.addColorStop(0, `rgba(235, 165, 55, ${pulse})`);
  g.addColorStop(1, 'rgba(235, 165, 55, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#C81D25';
  ctx.fillRect(x - 2.5, y - 3.5, 5, 7);
}

function drawVolumetricBuilding(
  ctx: CanvasRenderingContext2D,
  b: PlacedBuilding,
  cx: number,
  cy: number,
  t: number,
  isSelected: boolean
) {
  const fp = BUILDINGS[b.buildingId]?.footprint ?? 1;
  const s = fp === 3 ? 2.4 : fp === 2 ? 1.75 : 1;
  const lvl = b.level ?? 1;
  const isPathLike = b.buildingId === 'ink_path' || b.buildingId === 'calligraphic_bridge';
  const goldTrim = lvl >= 5;

  if (isSelected) {
    drawDiamond(ctx, cx, cy, TILE_W * fp, TILE_H * fp, 'rgba(200, 29, 37, 0.14)', '#C81D25', 2.2);
  }

  if (!isPathLike) {
    // Soft diffuse Sumi-e cast shadow
    drawInkWashDab(
      ctx,
      cx + 10 * s,
      cy + 8 * s,
      40 * s,
      19 * s,
      'rgba(22, 22, 22, 0.24)',
      'rgba(22, 22, 22, 0.08)'
    );

    // Level 4+: Subtle mystical ink aura halo on the ground
    if (lvl >= 4) {
      ctx.save();
      const pulse = 0.22 + Math.sin(t * 2.6 + b.row + b.col) * 0.09;
      ctx.strokeStyle = lvl >= 5 ? `rgba(180, 123, 43, ${pulse + 0.18})` : `rgba(22, 22, 22, ${pulse})`;
      ctx.lineWidth = lvl >= 5 ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 34 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Level 2+: Carved stone plinth foundation under the structure
    if (lvl >= 2) {
      drawIsoBox(
        ctx,
        cx,
        cy + 7 * (fp === 3 ? 1.85 : fp === 2 ? 1.4 : 1),
        fp === 3 ? 176 : fp === 2 ? 120 : 62,
        fp === 3 ? 88 : fp === 2 ? 60 : 31,
        6,
        '#9A9080',
        '#6E665B',
        '#4E4840'
      );
    }
  }

  ctx.save();
  if (!isPathLike && lvl >= 2) {
    ctx.translate(0, -5);
  }

  switch (b.buildingId) {
    case 'ink_path': {
      drawDiamond(ctx, cx, cy, 56, 28, '#D8CEBC', '#292524', 1.2);
      ctx.fillStyle = '#3D3A35';
      ctx.beginPath();
      ctx.ellipse(cx - 10, cy - 2, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 10, cy + 2, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'suzuri': {
      drawIsoBox(ctx, cx, cy + 4, 52, 26, 12, '#3D3A35', '#292623', '#161616');
      ctx.fillStyle = '#161616';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy - 26);
      ctx.lineTo(cx + 12, cy - 8);
      ctx.stroke();
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.arc(cx + 13, cy - 7, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bamboo_forest': {
      const sway = Math.sin(t * 2 + b.row) * 2.5;
      for (const st of [
        { dx: -14, dy: 2, h: 42 },
        { dx: -2, dy: -4, h: 52 },
        { dx: 12, dy: 3, h: 45 },
        { dx: 4, dy: 8, h: 36 },
      ]) {
        ctx.strokeStyle = '#161616';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx + st.dx, cy + st.dy);
        ctx.quadraticCurveTo(cx + st.dx + sway * 0.5, cy + st.dy - st.h * 0.5, cx + st.dx + sway, cy + st.dy - st.h);
        ctx.stroke();
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        ctx.ellipse(cx + st.dx + sway + 6, cy + st.dy - st.h + 4, 7, 2.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'water_basin': {
      drawIsoBox(ctx, cx, cy + 4, 54, 28, 10, '#EAE2D3', '#C9BFA9', '#AFA48E');
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 6, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      const rPhase = (t * 0.8) % 1;
      ctx.strokeStyle = `rgba(244, 239, 230, ${1 - rPhase})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 6, 4 + rPhase * 12, 2 + rPhase * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'pine_soot_kiln': {
      drawIsoBox(ctx, cx, cy + 4, 48, 24, 20, '#292524', '#161616', '#161616');
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.6 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(22, 22, 22, ${(1 - p) * 0.5})`;
        ctx.beginPath();
        ctx.arc(cx - 2 + Math.sin(t + i) * 5, cy - 22 - p * 28, 4 + p * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'mulberry_paper_mill': {
      drawIsoBox(ctx, cx, cy + 4, 54, 27, 20, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 16, 62, 30, 18, '#292524', goldTrim);
      // Drying Washi sheets rack
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(cx - 20, cy - 8, 12, 10);
      ctx.strokeStyle = '#161616';
      ctx.strokeRect(cx - 20, cy - 8, 12, 10);
      break;
    }

    case 'cherry_garden': {
      drawDiamond(ctx, cx, cy, 68, 34, '#EAE2D3', '#161616', 1.4);
      drawOrganicSakuraTree(ctx, cx, cy - 4, 0.9, t);
      break;
    }

    case 'lantern_watchtower': {
      drawIsoBox(ctx, cx, cy + 4, 38, 20, 38, '#EAE2D3', '#D4C8B4', '#B8AA92');
      drawIrimoyaRoof(ctx, cx, cy - 34, 52, 26, 18, '#161616', goldTrim);
      drawLanternGlow(ctx, cx, cy - 24, t);
      break;
    }

    case 'black_lacquer_armory': {
      drawIsoBox(ctx, cx, cy + 4, 56, 28, 22, '#292524', '#161616', '#161616');
      drawIrimoyaRoof(ctx, cx, cy - 18, 66, 32, 18, '#161616', true);
      ctx.fillStyle = '#B47B2B';
      ctx.fillRect(cx - 5, cy - 10, 10, 10);
      break;
    }

    case 'shadow_stables': {
      drawIsoBox(ctx, cx, cy + 4, 58, 28, 18, '#EAE2D3', '#C9BFA9', '#AFA48E');
      drawIrimoyaRoof(ctx, cx, cy - 14, 66, 32, 16, '#292524', goldTrim);
      ctx.fillStyle = '#161616';
      ctx.fillRect(cx - 10, cy - 6, 8, 12);
      ctx.fillRect(cx + 4, cy - 6, 8, 12);
      break;
    }

    case 'calligraphy_dojo': {
      drawIsoBox(ctx, cx, cy + 4, 56, 28, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 18, 68, 34, 22, '#161616', goldTrim);
      drawLanternGlow(ctx, cx + 16, cy - 8, t);
      ctx.fillStyle = '#C81D25';
      ctx.fillRect(cx - 4, cy - 12, 8, 14);
      break;
    }

    case 'archery_pavilion': {
      drawIsoBox(ctx, cx, cy + 4, 52, 26, 18, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 15, 62, 30, 18, '#292524', goldTrim);
      ctx.fillStyle = '#F4EFE6';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#161616';
      ctx.stroke();
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 4, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'monastery_bell': {
      drawIsoBox(ctx, cx, cy + 4, 42, 22, 8, '#EAE2D3', '#C9BFA9', '#AFA48E');
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 4);
      ctx.lineTo(cx - 12, cy - 34);
      ctx.moveTo(cx + 12, cy - 4);
      ctx.lineTo(cx + 12, cy - 34);
      ctx.stroke();
      drawIrimoyaRoof(ctx, cx, cy - 34, 46, 22, 14, '#161616', goldTrim);
      const swing = Math.sin(t * 2.5) * 2;
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.moveTo(cx - 6 + swing, cy - 26);
      ctx.lineTo(cx + 6 + swing, cy - 26);
      ctx.lineTo(cx + 9 + swing, cy - 10);
      ctx.lineTo(cx - 9 + swing, cy - 10);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'glyph_altar': {
      drawDiamond(ctx, cx, cy, 66, 33, '#EAE2D3', '#161616', 1.8);
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 22, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      const floatY = Math.sin(t * 3) * 3;
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 28 + floatY);
      ctx.lineTo(cx + 8, cy - 16 + floatY);
      ctx.lineTo(cx, cy - 6 + floatY);
      ctx.lineTo(cx - 8, cy - 16 + floatY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#161616';
      ctx.stroke();
      break;
    }

    case 'print_workshop': {
      drawIsoBox(ctx, cx, cy + 4, 54, 27, 20, '#F4EFE6', '#EAE2D3', '#CFC2AA');
      drawIrimoyaRoof(ctx, cx, cy - 16, 64, 30, 18, '#161616', goldTrim);
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.55 + i * 0.33) % 1;
        ctx.fillStyle = `rgba(41, 37, 36, ${(1 - p) * 0.45})`;
        ctx.beginPath();
        ctx.arc(cx + 12 + Math.sin(t + i) * 4, cy - 34 - p * 26, 4 + p * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'vermilion_shrine': {
      ctx.fillStyle = '#C81D25';
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 1.5;
      ctx.fillRect(cx - 16, cy - 38, 6, 40);
      ctx.strokeRect(cx - 16, cy - 38, 6, 40);
      ctx.fillRect(cx + 10, cy - 38, 6, 40);
      ctx.strokeRect(cx + 10, cy - 38, 6, 40);
      ctx.beginPath();
      ctx.moveTo(cx - 28, cy - 42);
      ctx.quadraticCurveTo(cx, cy - 36, cx + 28, cy - 42);
      ctx.lineTo(cx + 25, cy - 34);
      ctx.quadraticCurveTo(cx, cy - 30, cx - 25, cy - 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawLanternGlow(ctx, cx, cy - 22, t);
      break;
    }

    case 'forbidden_library': {
      drawIsoBox(ctx, cx, cy + 12, 110, 55, 28, '#292524', '#161616', '#161616');
      drawIrimoyaRoof(ctx, cx, cy - 16, 126, 60, 28, '#C81D25', true);
      drawLanternGlow(ctx, cx - 28, cy - 4, t);
      drawLanternGlow(ctx, cx + 28, cy - 4, t);
      break;
    }

    case 'tenshu_castle': {
      drawIsoBox(ctx, cx, cy + 12, 110, 55, 22, '#292524', '#3D3A35', '#161616');
      drawIsoBox(ctx, cx, cy - 10, 86, 43, 24, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 34, 106, 52, 22, '#161616', true);
      drawIsoBox(ctx, cx, cy - 46, 56, 28, 20, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 66, 74, 36, 24, '#C81D25', true);
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 88);
      ctx.lineTo(cx, cy - 106);
      ctx.stroke();
      break;
    }

    case 'calligraphy_academy': {
      drawIsoBox(ctx, cx, cy + 12, 112, 56, 26, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 14, 128, 62, 30, '#161616', goldTrim);
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy - 48, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.arc(cx, cy - 48, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'zen_tea_pavilion': {
      drawIsoBox(ctx, cx, cy + 4, 52, 26, 16, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 12, 62, 30, 16, '#292524', goldTrim);
      // Warm incense / tea steam wisps
      for (let i = 0; i < 2; i++) {
        const p = (t * 0.5 + i * 0.5) % 1;
        ctx.strokeStyle = `rgba(180, 123, 43, ${(1 - p) * 0.7})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx + (i === 0 ? -4 : 5), cy - 26 - p * 18);
        ctx.quadraticCurveTo(
          cx + (i === 0 ? -8 : 9) + Math.sin(t * 3 + i) * 3,
          cy - 32 - p * 18,
          cx + (i === 0 ? -2 : 3),
          cy - 38 - p * 18
        );
        ctx.stroke();
      }
      break;
    }

    case 'calligraphic_bridge': {
      // Ink stream beneath bridge
      drawInkWashDab(ctx, cx, cy + 2, 38, 16, 'rgba(41, 37, 36, 0.35)', 'rgba(87, 83, 78, 0.12)');
      // Arched vermilion bridge deck
      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy + 6);
      ctx.quadraticCurveTo(cx, cy - 16, cx + 26, cy - 4);
      ctx.stroke();
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy + 10);
      ctx.quadraticCurveTo(cx, cy - 10, cx + 24, cy);
      ctx.stroke();
      // Posts
      for (const ox of [-14, 0, 14]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox, cy + 2 - Math.abs(ox) * 0.15);
        ctx.lineTo(cx + ox, cy - 9 + Math.abs(ox) * 0.25);
        ctx.stroke();
      }
      break;
    }

    case 'spearman_barracks': {
      drawIsoBox(ctx, cx, cy + 4, 56, 28, 20, '#EAE2D3', '#D4C8B4', '#B8AA92');
      drawIrimoyaRoof(ctx, cx, cy - 16, 66, 32, 18, '#161616', goldTrim);
      // Crossed spears with vermilion pennants
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 2);
      ctx.lineTo(cx + 12, cy - 34);
      ctx.moveTo(cx + 14, cy + 2);
      ctx.lineTo(cx - 12, cy - 34);
      ctx.stroke();
      ctx.fillStyle = '#C81D25';
      ctx.fillRect(cx + 10, cy - 34, 6, 4);
      ctx.fillRect(cx - 16, cy - 34, 6, 4);
      break;
    }

    case 'astronomy_observatory': {
      drawIsoBox(ctx, cx, cy + 4, 42, 22, 30, '#EAE2D3', '#D4C8B4', '#B8AA92');
      // Armillary golden sphere
      const rot = t * 1.4;
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy - 38, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 38, 13, 5 + Math.abs(Math.sin(rot)) * 4, rot * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.arc(cx, cy - 38, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'bronze_bell_foundry': {
      drawIsoBox(ctx, cx, cy + 4, 54, 27, 22, '#292524', '#161616', '#161616');
      drawIrimoyaRoof(ctx, cx, cy - 18, 62, 30, 16, '#292524', true);
      // Gleaming bronze bell on display
      ctx.fillStyle = '#B47B2B';
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 16);
      ctx.lineTo(cx + 7, cy - 16);
      ctx.lineTo(cx + 10, cy - 2);
      ctx.lineTo(cx - 10, cy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawLanternGlow(ctx, cx + 16, cy - 6, t);
      break;
    }

    case 'karesansui_garden': {
      drawDiamond(ctx, cx, cy + 4, 150, 75, '#F4EFE6', '#161616', 2);
      // Raked Zen gravel concentric ripples
      ctx.strokeStyle = 'rgba(87, 83, 78, 0.45)';
      ctx.lineWidth = 1.2;
      for (const rScale of [0.35, 0.55, 0.75]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy + 4, 56 * rScale, 26 * rScale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Sculpted dark ink boulders
      ctx.fillStyle = '#292524';
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy + 6);
      ctx.quadraticCurveTo(cx - 20, cy - 16, cx - 8, cy - 8);
      ctx.lineTo(cx - 4, cy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 14, cy + 2);
      ctx.quadraticCurveTo(cx + 22, cy - 14, cx + 32, cy - 2);
      ctx.lineTo(cx + 28, cy + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'legends_pavilion': {
      drawIsoBox(ctx, cx, cy + 4, 58, 29, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 18, 68, 34, 22, '#C81D25', true);
      ctx.fillStyle = '#B47B2B';
      ctx.beginPath();
      ctx.arc(cx, cy - 26, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawLanternGlow(ctx, cx - 16, cy - 8, t);
      drawLanternGlow(ctx, cx + 16, cy - 8, t);
      break;
    }

    case 'sword_training_hall': {
      drawIsoBox(ctx, cx, cy + 4, 56, 28, 20, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 16, 66, 32, 18, '#161616', goldTrim);
      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 2);
      ctx.lineTo(cx + 10, cy - 14);
      ctx.stroke();
      break;
    }

    case 'fireworks_workshop': {
      drawIsoBox(ctx, cx, cy + 4, 52, 26, 20, '#292524', '#161616', '#161616');
      drawIrimoyaRoof(ctx, cx, cy - 16, 60, 29, 16, '#C81D25', goldTrim);
      const sp = (t * 1.2) % 1;
      ctx.fillStyle = `rgba(200, 29, 37, ${1 - sp})`;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(t * 5) * 6, cy - 32 - sp * 20, 3 + sp * 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'ancestors_shrine': {
      drawIsoBox(ctx, cx, cy + 4, 48, 24, 18, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 14, 58, 28, 18, '#C81D25', true);
      drawLanternGlow(ctx, cx, cy - 6, t);
      break;
    }

    case 'whetstone_quarry': {
      drawIsoBox(ctx, cx, cy + 4, 56, 28, 12, '#6E665B', '#57534E', '#3D3A35');
      drawIsoBox(ctx, cx - 6, cy - 8, 30, 15, 12, '#EAE2D3', '#C9BFA9', '#9A9080');
      break;
    }

    case 'imperial_calligraphy_pavilion': {
      drawIsoBox(ctx, cx, cy + 4, 56, 28, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 18, 66, 32, 20, '#161616', true);
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy - 28, 8, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'cedar_warehouse': {
      drawIsoBox(ctx, cx, cy + 4, 60, 30, 22, '#D4C8B4', '#B8AA92', '#9A8C74');
      drawIrimoyaRoof(ctx, cx, cy - 18, 68, 34, 16, '#292524', goldTrim);
      break;
    }

    case 'shogun_military_academy': {
      drawIsoBox(ctx, cx, cy + 12, 114, 57, 24, '#292524', '#161616', '#161616');
      drawIsoBox(ctx, cx, cy - 12, 88, 44, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 34, 116, 56, 26, '#C81D25', true);
      drawLanternGlow(ctx, cx - 28, cy - 10, t);
      drawLanternGlow(ctx, cx + 28, cy - 10, t);
      break;
    }

    case 'celestial_nine_roof_pagoda': {
      drawIsoBox(ctx, cx, cy + 12, 114, 57, 18, '#3D3A35', '#292524', '#161616');
      for (let tier = 0; tier < 4; tier++) {
        const ty = cy - 6 - tier * 20;
        const tw = 96 - tier * 16;
        drawIsoBox(ctx, cx, ty, tw * 0.72, tw * 0.36, 12, '#F4EFE6', '#EAE2D3', '#D4C8B4');
        drawIrimoyaRoof(ctx, cx, ty - 12, tw, tw * 0.48, 16, tier % 2 === 0 ? '#161616' : '#C81D25', true);
      }
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 92);
      ctx.lineTo(cx, cy - 116);
      ctx.stroke();
      ctx.fillStyle = '#B47B2B';
      ctx.beginPath();
      ctx.arc(cx, cy - 118, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'shinsengumi_dojo': {
      drawIsoBox(ctx, cx, cy + 4, 58, 29, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 18, 68, 34, 18, '#161616', goldTrim);
      ctx.fillStyle = '#2E4A62';
      ctx.fillRect(cx - 12, cy - 10, 24, 6);
      break;
    }

    case 'wind_altar':
    case 'thunder_altar':
    case 'vermilion_fire_altar':
    case 'primordial_ink_altar': {
      const altarCol =
        b.buildingId === 'wind_altar'
          ? '#2F5D50'
          : b.buildingId === 'thunder_altar'
          ? '#B47B2B'
          : b.buildingId === 'vermilion_fire_altar'
          ? '#C81D25'
          : '#161616';
      drawIsoBox(ctx, cx, cy + 4, 52, 26, 12, '#EAE2D3', '#C9BFA9', '#9A9080');
      ctx.strokeStyle = altarCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 12, 16, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = altarCol;
      ctx.beginPath();
      ctx.arc(cx, cy - 22 + Math.sin(t * 3 + b.row) * 3, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'scroll_exchange': {
      drawIsoBox(ctx, cx, cy + 4, 58, 29, 20, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 16, 66, 32, 16, '#292524', true);
      ctx.fillStyle = '#C81D25';
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'legendary_armory': {
      drawIsoBox(ctx, cx, cy + 4, 60, 30, 24, '#292524', '#161616', '#161616');
      drawIrimoyaRoof(ctx, cx, cy - 20, 70, 35, 18, '#161616', true);
      drawLanternGlow(ctx, cx - 14, cy - 6, t);
      drawLanternGlow(ctx, cx + 14, cy - 6, t);
      break;
    }

    case 'sacred_onsen': {
      drawIsoBox(ctx, cx, cy + 4, 58, 29, 10, '#EAE2D3', '#C9BFA9', '#9A9080');
      ctx.fillStyle = '#2E4A62';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 6, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      const steam = (t * 0.7) % 1;
      ctx.strokeStyle = `rgba(244, 239, 230, ${0.8 - steam * 0.6})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 10 - steam * 16);
      ctx.quadraticCurveTo(cx, cy - 18 - steam * 16, cx - 4, cy - 26 - steam * 16);
      ctx.moveTo(cx + 6, cy - 12 - steam * 14);
      ctx.quadraticCurveTo(cx + 10, cy - 20 - steam * 14, cx + 6, cy - 28 - steam * 14);
      ctx.stroke();
      break;
    }

    case 'imperial_scriptorium': {
      drawIsoBox(ctx, cx, cy + 12, 114, 57, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 10, 126, 62, 26, '#C81D25', true);
      drawLanternGlow(ctx, cx - 26, cy - 4, t);
      drawLanternGlow(ctx, cx + 26, cy - 4, t);
      break;
    }

    case 'tengu_watchtower': {
      drawIsoBox(ctx, cx, cy + 4, 44, 22, 36, '#3D3A35', '#292524', '#161616');
      drawIrimoyaRoof(ctx, cx, cy - 32, 58, 28, 18, '#C81D25', true);
      drawLanternGlow(ctx, cx, cy - 20, t);
      break;
    }

    case 'deities_shrine': {
      drawIsoBox(ctx, cx, cy + 12, 112, 56, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 10, 124, 60, 26, '#161616', true);
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy - 38, 11, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'grand_tenshu_keep': {
      // Monumental 3x3 Tenshu Keep
      drawIsoBox(ctx, cx, cy + 18, 174, 87, 26, '#3D3A35', '#292524', '#161616');
      drawIsoBox(ctx, cx, cy - 8, 134, 67, 24, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 32, 158, 78, 26, '#161616', true);
      drawIsoBox(ctx, cx, cy - 52, 92, 46, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 74, 112, 54, 24, '#C81D25', true);
      drawLanternGlow(ctx, cx - 38, cy - 14, t);
      drawLanternGlow(ctx, cx + 38, cy - 14, t);
      break;
    }

    case 'horizon_grand_torii': {
      // Monumental 3x3 Vermilion Grand Torii
      drawIsoBox(ctx, cx, cy + 18, 168, 84, 10, '#EAE2D3', '#C9BFA9', '#9A9080');
      ctx.fillStyle = '#C81D25';
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 2;
      ctx.fillRect(cx - 56, cy - 72, 16, 84);
      ctx.strokeRect(cx - 56, cy - 72, 16, 84);
      ctx.fillRect(cx + 40, cy - 72, 16, 84);
      ctx.strokeRect(cx + 40, cy - 72, 16, 84);
      ctx.beginPath();
      ctx.moveTo(cx - 86, cy - 76);
      ctx.quadraticCurveTo(cx, cy - 60, cx + 86, cy - 76);
      ctx.lineTo(cx + 78, cy - 60);
      ctx.quadraticCurveTo(cx, cy - 48, cx - 78, cy - 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B47B2B';
      ctx.fillRect(cx - 10, cy - 64, 20, 18);
      break;
    }

    case 'amaterasu_celestial_palace': {
      // Monumental 3x3 Celestial Solar Palace
      drawIsoBox(ctx, cx, cy + 18, 174, 87, 22, '#F4EFE6', '#EAE2D3', '#D4C8B4');
      drawIrimoyaRoof(ctx, cx, cy - 4, 184, 90, 28, '#161616', true);
      drawIsoBox(ctx, cx, cy - 28, 118, 59, 24, '#FAF8F5', '#F4EFE6', '#EAE2D3');
      drawIrimoyaRoof(ctx, cx, cy - 52, 136, 66, 28, '#C81D25', true);
      // Floating Golden Sun Disc above the Palace
      ctx.fillStyle = 'rgba(200, 29, 37, 0.85)';
      ctx.beginPath();
      ctx.arc(cx, cy - 98 + Math.sin(t * 2) * 3, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 3;
      ctx.stroke();
      break;
    }
  }

  // === 5-TIER ARCHITECTURAL VISUAL EVOLUTION (Niv. 2 -> Niv. 5) ===
  if (!isPathLike) {
    const topOffset = fp === 3 ? 92 : fp === 2 ? 62 : 34;

    // Level 2+: Hanging warm lantern on right eave
    if (lvl >= 2) {
      drawLanternGlow(ctx, cx + (fp === 2 ? 32 : 18), cy - (fp === 2 ? 16 : 12), t);
    }

    // Level 3+: Second curved pagoda roof tier
    if (lvl >= 3) {
      drawIsoBox(
        ctx,
        cx,
        cy - topOffset + 4,
        fp === 2 ? 52 : 28,
        fp === 2 ? 26 : 14,
        10,
        '#F4EFE6',
        '#EAE2D3',
        '#D4C8B4'
      );
      drawIrimoyaRoof(
        ctx,
        cx,
        cy - topOffset - 6,
        fp === 2 ? 68 : 40,
        fp === 2 ? 32 : 19,
        fp === 2 ? 18 : 13,
        lvl >= 5 ? '#161616' : '#292524',
        lvl >= 5
      );
    }

    // Level 4+: Fluttering Vermilion Banners (#C81D25)
    if (lvl >= 4) {
      const wave = Math.sin(t * 4.5 + b.row * 2) * 3;
      for (const side of [-1, 1]) {
        const bx = cx + side * (fp === 2 ? 36 : 21);
        const by = cy - (fp === 2 ? 8 : 6);
        ctx.strokeStyle = '#161616';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx, by + 6);
        ctx.lineTo(bx, by - 16);
        ctx.stroke();
        ctx.fillStyle = '#C81D25';
        ctx.beginPath();
        ctx.moveTo(bx, by - 16);
        ctx.quadraticCurveTo(bx + side * 6 + wave, by - 13, bx + side * 11 + wave, by - 11);
        ctx.lineTo(bx + side * 9 + wave * 0.7, by - 5);
        ctx.lineTo(bx, by - 8);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Level 5+ (Master): Gold-leaf roof finial + miniature entrance Torii + rising golden particles
    if (lvl >= 5) {
      const peakY = cy - topOffset - (fp === 2 ? 25 : 20);
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, peakY + 4);
      ctx.lineTo(cx, peakY - 10);
      ctx.stroke();
      ctx.fillStyle = '#B47B2B';
      ctx.beginPath();
      ctx.arc(cx, peakY - 11, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Miniature entrance Torii at front
      const tx = cx;
      const ty = cy + (fp === 2 ? 26 : 14);
      ctx.fillStyle = '#C81D25';
      ctx.fillRect(tx - 7, ty - 11, 2.2, 11);
      ctx.fillRect(tx + 5, ty - 11, 2.2, 11);
      ctx.fillRect(tx - 10, ty - 12, 20, 2.5);
      ctx.fillStyle = '#B47B2B';
      ctx.fillRect(tx - 2, ty - 10, 4, 2.5);

      // Rising golden ink particles
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.55 + i * 0.33 + b.col * 0.2) % 1;
        const px = cx + Math.sin(t * 2 + i * 2.1) * (16 * s);
        const py = cy - p * (55 * s);
        ctx.fillStyle = `rgba(180, 123, 43, ${(1 - p) * 0.85})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.2 * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();

  // Discreet level badge for upgraded buildings
  if (lvl > 1 && !isPathLike) {
    ctx.fillStyle = lvl >= 5 ? '#161616' : 'rgba(22, 22, 22, 0.88)';
    ctx.beginPath();
    ctx.roundRect(cx - 34, cy - 10, lvl >= 5 ? 32 : 26, 15, 3);
    ctx.fill();
    if (lvl >= 5) {
      ctx.strokeStyle = '#B47B2B';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = lvl >= 5 ? '#B47B2B' : '#FAF8F5';
    ctx.font = 'bold 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lvl >= 5 ? `★${lvl}` : `N.${lvl}`, cx - (lvl >= 5 ? 18 : 21), cy + 1);
  }
}

export const IsometricSanctuaryCanvas: React.FC<IsoCanvasProps> = ({
  gridSize,
  buildings,
  bonuses,
  selectedBuildId,
  movingInstanceId,
  selectedBuildingId,
  onTileClick,
  onHarvestBubble,
  cameraApiRef,
  onHoverPreviewChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const camRef = useRef({ x: 0, y: 115, zoom: 0.95 });
  const sizeRef = useRef({ w: 960, h: 560, dpr: 1 });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef({
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    hasMoved: false,
    wasMultiTouch: false,
    pinchStartDist: 0,
    pinchStartZoom: 1,
  });
  const inkFxRef = useRef(new SanctuaryInkFX());
  const prevBuildingLevelsRef = useRef<Map<string, number>>(
    new Map(buildings.map((b) => [b.instanceId, b.level ?? 1]))
  );
  const hoverTileRef = useRef<{ row: number; col: number } | null>(null);
  const disciplesRef = useRef<Disciple[]>([]);
  const readyBubblesRef = useRef<Record<string, number>>({});
  const renderedBubblesRef = useRef<HarvestBubble[]>([]);

  const [zoomDisplay, setZoomDisplay] = useState(95);
  const hasAutoFittedRef = useRef(false);

  const computeFitCamera = (w: number, h: number, gSize: number) => {
    const fitZoomW = (w - 28) / (gSize * TILE_W);
    const fitZoomH = (h - 70) / (gSize * TILE_H + 80);
    const zoom = Math.max(0.45, Math.min(gSize > 8 ? 0.8 : 0.95, fitZoomW, fitZoomH));
    const boardH = gSize * TILE_H * zoom;
    const y = Math.max(48, Math.round((h - boardH) * 0.44));
    return { x: 0, y, zoom };
  };

  const recenter = () => {
    const { w, h } = sizeRef.current;
    const fitted = computeFitCamera(w, h, gridSize);
    camRef.current = fitted;
    setZoomDisplay(Math.round(fitted.zoom * 100));
  };

  const propsRef = useRef({
    gridSize,
    buildings,
    bonuses,
    selectedBuildId,
    movingInstanceId,
    selectedBuildingId,
  });
  propsRef.current = {
    gridSize,
    buildings,
    bonuses,
    selectedBuildId,
    movingInstanceId,
    selectedBuildingId,
  };

  useEffect(() => {
    const prevMap = prevBuildingLevelsRef.current;
    const nextMap = new Map<string, number>();
    for (const b of buildings) {
      const lvl = b.level ?? 1;
      nextMap.set(b.instanceId, lvl);
      const oldLvl = prevMap.get(b.instanceId);
      if (oldLvl === undefined || lvl > oldLvl) {
        const fp = BUILDINGS[b.buildingId]?.footprint ?? 1;
        const pt = gridToIso(b.row + fp * 0.5, b.col + fp * 0.5);
        inkFxRef.current.spawnBuildSplatter(pt.x, pt.y);
      }
    }
    prevBuildingLevelsRef.current = nextMap;

    const paths = buildings.filter(
      (b) => b.buildingId === 'ink_path' || b.buildingId === 'calligraphic_bridge'
    );
    const targetCount = Math.min(8, Math.max(0, Math.floor(paths.length / 2) + (paths.length > 0 ? 1 : 0)));
    if (paths.length === 0) {
      disciplesRef.current = [];
      return;
    }
    while (disciplesRef.current.length < targetCount) {
      const start = paths[Math.floor(Math.random() * paths.length)];
      disciplesRef.current.push({
        id: Math.random(),
        fromR: start.row,
        fromC: start.col,
        toR: start.row,
        toC: start.col,
        progress: 1,
        speed: 0.45 + Math.random() * 0.25,
      });
    }
    if (disciplesRef.current.length > targetCount) {
      disciplesRef.current = disciplesRef.current.slice(0, targetCount);
    }
  }, [buildings]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      for (const b of propsRef.current.buildings) {
        const def = BUILDINGS[b.buildingId];
        if (def?.baseProduction && !readyBubblesRef.current[b.instanceId]) {
          readyBubblesRef.current[b.instanceId] = now;
        }
      }
    }, 2000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncCanvasMetrics = () => {
      const w = Math.max(100, container.clientWidth);
      const h = Math.max(100, container.clientHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      if (!hasAutoFittedRef.current && w > 120 && h > 120) {
        hasAutoFittedRef.current = true;
        const fitted = computeFitCamera(w, h, propsRef.current.gridSize);
        camRef.current = fitted;
        setZoomDisplay(Math.round(fitted.zoom * 100));
      }
    };

    syncCanvasMetrics();
    const ro = new ResizeObserver(() => syncCanvasMetrics());
    ro.observe(container);
    window.addEventListener('resize', syncCanvasMetrics);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncCanvasMetrics);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        gridSize: gSize,
        buildings: bList,
        bonuses: bBonuses,
        selectedBuildId: selBuild,
        movingInstanceId: movId,
        selectedBuildingId: selInst,
      } = propsRef.current;

      const { w, h, dpr } = sizeRef.current;
      const cam = camRef.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Offscreen Washi Grain + Optional /assets/bg_sanctuary.png or Reference Sumi-e Composition
      fillWashiBackground(ctx, w, h);
      const customBg = sumiAssets.getAsset('bg_sanctuary');
      if (customBg) {
        ctx.drawImage(customBg, 0, 0, w, h);
      } else {
        drawDryBrushVermilionSun(ctx, w * 0.84, h * 0.19, Math.max(30, Math.min(w, h) * 0.085));
        drawSumiFujiPeak(ctx, w * 0.67, h * 0.56, Math.min(w * 0.54, 520), Math.min(h * 0.38, 175));
        drawSweepingSakuraBranch(ctx, 10, 10, Math.min(1.05, w / 940), t);
      }

      ctx.save();
      ctx.translate(w / 2 + cam.x, cam.y);
      ctx.scale(cam.zoom, cam.zoom);

      // 2. Plateau: one continuous soft ink-wash shadow, a thin gilded parchment edge,
      //    and a fluid ink-ribbon waterfall (no comb-like oblique strokes, no black slab).
      const topPt = gridToIso(0, 0);
      const rightPt = gridToIso(0, gSize);
      const bottomPt = gridToIso(gSize, gSize);
      const leftPt = gridToIso(gSize, 0);

      // Single blurred cast shadow polygon
      ctx.save();
      ctx.filter = 'blur(12px)';
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#161616';
      ctx.beginPath();
      ctx.moveTo(topPt.x, topPt.y + 12);
      ctx.lineTo(rightPt.x + 16, rightPt.y + 24);
      ctx.lineTo(bottomPt.x, bottomPt.y + 36);
      ctx.lineTo(leftPt.x - 16, leftPt.y + 24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 6px beige-gold parchment thickness along the two front edges
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(22, 22, 22, 0.28)';
      ctx.fillStyle = '#DCCB9E';
      ctx.beginPath();
      ctx.moveTo(leftPt.x, leftPt.y);
      ctx.lineTo(bottomPt.x, bottomPt.y);
      ctx.lineTo(bottomPt.x, bottomPt.y + 6);
      ctx.lineTo(leftPt.x, leftPt.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C9B37F';
      ctx.beginPath();
      ctx.moveTo(rightPt.x, rightPt.y);
      ctx.lineTo(bottomPt.x, bottomPt.y);
      ctx.lineTo(bottomPt.x, bottomPt.y + 6);
      ctx.lineTo(rightPt.x, rightPt.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Fluid ink waterfall: a sinuous ribbon that dissolves into mist
      const wfX = (bottomPt.x + rightPt.x) * 0.5;
      const wfY = (bottomPt.y + rightPt.y) * 0.5 + 6;
      const ribbonLen = 120;
      const centerAt = (d: number) => wfX + Math.sin(d * 0.06 + t * 2) * (4 + d * 0.05);
      const halfAt = (d: number) => 6 + d * 0.07;
      const ribbonGrad = ctx.createLinearGradient(0, wfY, 0, wfY + ribbonLen);
      ribbonGrad.addColorStop(0, 'rgba(22, 22, 22, 0.62)');
      ribbonGrad.addColorStop(0.6, 'rgba(41, 37, 36, 0.28)');
      ribbonGrad.addColorStop(1, 'rgba(244, 239, 230, 0)');
      ctx.fillStyle = ribbonGrad;
      ctx.beginPath();
      for (let d = 0; d <= ribbonLen; d += 6) {
        const px = centerAt(d) - halfAt(d);
        if (d === 0) ctx.moveTo(px, wfY + d);
        else ctx.lineTo(px, wfY + d);
      }
      for (let d = ribbonLen; d >= 0; d -= 6) {
        ctx.lineTo(centerAt(d) + halfAt(d), wfY + d);
      }
      ctx.closePath();
      ctx.fill();

      // Flowing pale highlight threads
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 239, 230, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([9, 12]);
      ctx.lineDashOffset = -t * 46;
      for (const off of [-3, 2]) {
        ctx.beginPath();
        for (let d = 0; d <= ribbonLen * 0.8; d += 6) {
          const px = centerAt(d) + off;
          if (d === 0) ctx.moveTo(px, wfY + d);
          else ctx.lineTo(px, wfY + d);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Mist where the water dissolves
      drawInkWashDab(ctx, wfX, wfY + ribbonLen, 54, 17, 'rgba(41, 37, 36, 0.2)', 'rgba(87, 83, 78, 0.07)');
      drawInkWashDab(ctx, wfX + 20, wfY + ribbonLen + 8, 40, 12, 'rgba(41, 37, 36, 0.14)', 'rgba(87, 83, 78, 0.05)');

      // Organic Calligraphic Sakura & Pine Trees framing the scroll
      drawOrganicSakuraTree(ctx, topPt.x - 48, topPt.y - 8, 1.12, t);
      drawOrganicSakuraTree(ctx, rightPt.x + 42, rightPt.y - 6, 1.02, t + 1);
      drawOrganicSakuraTree(ctx, leftPt.x - 42, leftPt.y - 6, 1.02, t + 2);
      drawOrganicPineTree(ctx, topPt.x + 54, topPt.y - 10, 1.0);

      // 3. Draw Isometric Tiles
      const hover = hoverTileRef.current;
      const movingB = movId ? bList.find((b) => b.instanceId === movId) : null;
      const activePreviewId = movingB ? movingB.buildingId : selBuild;

      let previewValid = false;
      const previewSet = new Set<string>();
      let previewLinks: typeof bBonuses.synergyLinks = [];

      if (hover && activePreviewId) {
        const baseList = movingB ? bList.filter((b) => b.instanceId !== movingB.instanceId) : bList;
        const prevRes = previewPlacementBonuses(baseList, gSize, activePreviewId, hover.row, hover.col);
        previewValid = prevRes.valid;
        previewLinks = prevRes.previewLinks;
        for (const c of getOccupiedCells({ buildingId: activePreviewId, row: hover.row, col: hover.col })) {
          previewSet.add(`${c.row},${c.col}`);
        }
      }

      for (let r = 0; r < gSize; r++) {
        for (let c = 0; c < gSize; c++) {
          const pt = gridToIso(r + 0.5, c + 0.5);
          const key = `${r},${c}`;
          const isPreview = previewSet.has(key);
          const isChecker = (r + c) % 2 === 0;
          const fill = isPreview
            ? previewValid
              ? 'rgba(180, 123, 43, 0.35)'
              : 'rgba(200, 29, 37, 0.35)'
            : isChecker
            ? '#F4EFE6'
            : '#EFE8DA';
          const stroke = isPreview
            ? previewValid
              ? '#B47B2B'
              : '#C81D25'
            : 'rgba(26, 25, 23, 0.32)';
          drawDiamond(ctx, pt.x, pt.y, TILE_W, TILE_H, fill, stroke, isPreview ? 2.4 : 1);
        }
      }

      // 4. Synergy Ink Lines + Flowing Ink Beads
      for (const link of bBonuses.synergyLinks) {
        const p1 = gridToIso(link.from.row + 0.5, link.from.col + 0.5);
        const p2 = gridToIso(link.to.row + 0.5, link.to.col + 0.5);
        ctx.save();
        ctx.strokeStyle = link.viaPath ? 'rgba(180, 123, 43, 0.72)' : 'rgba(22, 22, 22, 0.55)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
        drawFlowingSynergyBeads(ctx, p1.x, p1.y, p2.x, p2.y, t, link.viaPath);
      }

      if (previewValid) {
        for (const link of previewLinks) {
          const p1 = gridToIso(link.from.row + 0.5, link.from.col + 0.5);
          const p2 = gridToIso(link.to.row + 0.5, link.to.col + 0.5);
          ctx.save();
          ctx.strokeStyle = '#C81D25';
          ctx.lineWidth = 3.2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 5. Buildings, strictly depth-sorted (back to front) so nothing at the rear overlaps the front
      const depthOf = (b: PlacedBuilding) => {
        const f = BUILDINGS[b.buildingId]?.footprint ?? 1;
        return b.row + f - 1 + (b.col + f - 1);
      };
      const sortedBuildings = [...bList].sort(
        (a, b) => depthOf(a) - depthOf(b) || a.row - b.row || a.col - b.col
      );
      const newBubbles: HarvestBubble[] = [];
      const nowMs = Date.now();
      const hoveredInstanceId = hover
        ? bList.find((bb) =>
            getOccupiedCells(bb).some((c) => c.row === hover.row && c.col === hover.col)
          )?.instanceId
        : undefined;

      for (const b of sortedBuildings) {
        const fp = BUILDINGS[b.buildingId]?.footprint ?? 1;
        const centerR = b.row + fp * 0.5;
        const centerC = b.col + fp * 0.5;
        const pt = gridToIso(centerR, centerC);
        drawVolumetricBuilding(ctx, b, pt.x, pt.y, t, b.instanceId === selInst);

        // Synergy badge: only for the hovered or selected building
        const showBadge = b.instanceId === hoveredInstanceId || b.instanceId === selInst;
        const cb = bBonuses.cellBonuses[`${b.row},${b.col}`];
        if (showBadge && cb && cb.totalBonusPct > 0 && b.buildingId !== 'ink_path') {
          ctx.fillStyle = 'rgba(244, 239, 230, 0.94)';
          ctx.strokeStyle = 'rgba(180, 123, 43, 0.85)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(pt.x + 12, pt.y + 2, 38, 16, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#161616';
          ctx.font = 'bold 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(`+${cb.totalBonusPct}%`, pt.x + 31, pt.y + 13.5);
        }

        // Harvest: discreet dot after 12s, full bubble once 30s of production has accumulated
        const def = BUILDINGS[b.buildingId];
        const accStart = readyBubblesRef.current[b.instanceId];
        if (def?.baseProduction && accStart) {
          const accMs = nowMs - accStart;
          const bobY = Math.sin(t * 3 + b.row) * 3;
          const bx = pt.x;
          const by = pt.y - (fp === 3 ? 148 : fp === 2 ? 112 : 66) + bobY;

          if (accMs >= 30000) {
            const label = def.baseProduction.pureInk ? '+8墨' : '+8杉';
            ctx.fillStyle = '#F4EFE6';
            ctx.strokeStyle = '#C81D25';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(bx, by, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#161616';
            ctx.font = 'bold 12px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, bx, by);

            newBubbles.push({
              instanceId: b.instanceId,
              buildingId: b.buildingId,
              screenX: w / 2 + cam.x + bx * cam.zoom,
              screenY: cam.y + by * cam.zoom,
            });
          } else if (accMs >= 12000) {
            ctx.fillStyle = `rgba(200, 29, 37, ${0.55 + Math.sin(t * 4 + b.col) * 0.25})`;
            ctx.beginPath();
            ctx.arc(bx, by + 6, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      renderedBubblesRef.current = newBubbles;

      // 6. Walking Ink Disciples
      const pathTiles = bList.filter(
        (b) => b.buildingId === 'ink_path' || b.buildingId === 'calligraphic_bridge'
      );
      const pathSet = new Set(pathTiles.map((p) => `${p.row},${p.col}`));
      for (const d of disciplesRef.current) {
        d.progress += dt * d.speed;
        if (d.progress >= 1) {
          d.fromR = d.toR;
          d.fromC = d.toC;
          d.progress = 0;
          const dirs = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ];
          const validNext = dirs
            .map(([dr, dc]) => ({ r: d.fromR + dr, c: d.fromC + dc }))
            .filter((n) => pathSet.has(`${n.r},${n.c}`));
          if (validNext.length > 0) {
            const pick = validNext[Math.floor(Math.random() * validNext.length)];
            d.toR = pick.r;
            d.toC = pick.c;
          }
        }
        const curR = d.fromR + (d.toR - d.fromR) * d.progress;
        const curC = d.fromC + (d.toC - d.fromC) * d.progress;
        const pt = gridToIso(curR + 0.5, curC + 0.5);
        const stepBob = Math.abs(Math.sin(t * 9 + d.id * 10)) * 3;
        ctx.fillStyle = '#161616';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - 10 - stepBob, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pt.x - 4, pt.y - stepBob);
        ctx.lineTo(pt.x, pt.y - 9 - stepBob);
        ctx.lineTo(pt.x + 4, pt.y - stepBob);
        ctx.fill();
        ctx.fillStyle = '#B47B2B';
        ctx.beginPath();
        ctx.moveTo(pt.x - 6, pt.y - 12 - stepBob);
        ctx.lineTo(pt.x, pt.y - 17 - stepBob);
        ctx.lineTo(pt.x + 6, pt.y - 12 - stepBob);
        ctx.closePath();
        ctx.fill();
      }

      // 7. Calligraphic Ink Splatter & Shockwave FX
      inkFxRef.current.updateAndDraw(ctx, dt);

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getTileFromClientPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const { w, h } = sizeRef.current;
    const sx = (clientX - rect.left) * (w / rect.width);
    const sy = (clientY - rect.top) * (h / rect.height);
    const cam = camRef.current;

    const ix = (sx - (w / 2 + cam.x)) / cam.zoom;
    const iy = (sy - cam.y) / cam.zoom;

    const c = Math.floor(iy / TILE_H + ix / TILE_W);
    const r = Math.floor(iy / TILE_H - ix / TILE_W);

    if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
      return { row: r, col: c };
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Only primary mouse button for mouse; all touches allowed for touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }

    const pointers = activePointersRef.current;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1) {
      gestureRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        camStartX: camRef.current.x,
        camStartY: camRef.current.y,
        hasMoved: false,
        wasMultiTouch: false,
        pinchStartDist: 0,
        pinchStartZoom: camRef.current.zoom,
      };
    } else if (pointers.size >= 2) {
      // Multi-touch detected: immediately cancel placement preview & block building for the entire gesture
      gestureRef.current.wasMultiTouch = true;
      gestureRef.current.hasMoved = true;
      hoverTileRef.current = null;
      onHoverPreviewChange(null);

      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      gestureRef.current.pinchStartDist = Math.max(1, dist);
      gestureRef.current.pinchStartZoom = camRef.current.zoom;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointers = activePointersRef.current;

    if (pointers.has(e.pointerId)) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size >= 2) {
        gestureRef.current.wasMultiTouch = true;
        gestureRef.current.hasMoved = true;
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const ratio = dist / Math.max(1, gestureRef.current.pinchStartDist);
        const nextZoom = Math.max(0.45, Math.min(1.8, gestureRef.current.pinchStartZoom * ratio));
        camRef.current.zoom = nextZoom;
        setZoomDisplay(Math.round(nextZoom * 100));
        return;
      }

      // Single active pointer (and never multi-touch in this gesture): pan camera
      if (!gestureRef.current.wasMultiTouch) {
        const dx = e.clientX - gestureRef.current.startX;
        const dy = e.clientY - gestureRef.current.startY;
        if (Math.hypot(dx, dy) > 10) {
          gestureRef.current.hasMoved = true;
          hoverTileRef.current = null;
          onHoverPreviewChange(null);
        }
        camRef.current.x = gestureRef.current.camStartX + dx;
        camRef.current.y = gestureRef.current.camStartY + dy;
      }
      return;
    }

    // Hover preview (mouse only, when no pointer is pressed)
    if (e.pointerType !== 'mouse') return;

    const tile = getTileFromClientPos(e.clientX, e.clientY);
    hoverTileRef.current = tile;

    const movingB = movingInstanceId
      ? buildings.find((b) => b.instanceId === movingInstanceId)
      : null;
    const activePreviewId = movingB ? movingB.buildingId : selectedBuildId;

    if (tile && activePreviewId) {
      const baseList = movingB
        ? buildings.filter((b) => b.instanceId !== movingB.instanceId)
        : buildings;
      const res = previewPlacementBonuses(baseList, gridSize, activePreviewId, tile.row, tile.col);
      onHoverPreviewChange({
        valid: res.valid,
        inkDelta: res.inkDelta,
        woodDelta: res.woodDelta,
        gateHpDelta: res.gateHpDelta,
        glyphDeltaPct: res.glyphDeltaPct,
        synergyCount: res.previewLinks.length,
      });
    } else {
      onHoverPreviewChange(null);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>, isCancel = false) => {
    const pointers = activePointersRef.current;
    const wasTracked = pointers.delete(e.pointerId);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    // Wait until ALL fingers/pointers are lifted before evaluating or resetting the gesture
    if (pointers.size > 0) {
      return;
    }

    const { hasMoved, wasMultiTouch } = gestureRef.current;
    gestureRef.current.hasMoved = false;
    gestureRef.current.wasMultiTouch = false;

    // Never place or click if cancelled, multi-touch (pinch), or moved > 10px (pan)
    if (!wasTracked || isCancel || wasMultiTouch || hasMoved) {
      return;
    }

    // Valid single tap: check harvest bubbles first, then tile click
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const { w, h } = sizeRef.current;
      const sx = (e.clientX - rect.left) * (w / Math.max(1, rect.width));
      const sy = (e.clientY - rect.top) * (h / Math.max(1, rect.height));
      for (const bub of renderedBubblesRef.current) {
        if (Math.hypot(sx - bub.screenX, sy - bub.screenY) <= 24) {
          readyBubblesRef.current[bub.instanceId] = Date.now();
          onHarvestBubble(bub.buildingId);
          return;
        }
      }
    }

    const tile = getTileFromClientPos(e.clientX, e.clientY);
    if (tile) {
      onTileClick(tile.row, tile.col);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    camRef.current.zoom = Math.max(0.45, Math.min(1.8, camRef.current.zoom + delta));
    setZoomDisplay(Math.round(camRef.current.zoom * 100));
  };

  const adjustZoom = (delta: number) => {
    camRef.current.zoom = Math.max(0.45, Math.min(1.8, camRef.current.zoom + delta));
    setZoomDisplay(Math.round(camRef.current.zoom * 100));
  };

  if (cameraApiRef) {
    cameraApiRef.current = {
      zoomIn: () => adjustZoom(0.15),
      zoomOut: () => adjustZoom(-0.15),
      recenter,
    };
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#F4EFE6] border border-[#161616]/30 shadow-[0_4px_16px_rgba(22,22,22,0.06)] overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => handlePointerEnd(e, false)}
        onPointerCancel={(e) => handlePointerEnd(e, true)}
        onPointerLeave={() => {
          if (activePointersRef.current.size === 0) {
            hoverTileRef.current = null;
            onHoverPreviewChange(null);
          }
        }}
        onWheel={handleWheel}
        className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
      />

      {/* Desktop Camera Controls Overlay (>= md; on mobile these sit in the non-overlapping top bar) */}
      <div className="hidden md:flex absolute top-3 right-3 z-20 items-center gap-1 bg-[#EFE8D8]/95 border border-[#161616]/35 p-1 shadow-[0_4px_14px_rgba(22,22,22,0.08)] text-[#161616]">
        <button
          type="button"
          onClick={() => adjustZoom(-0.15)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-[#F4EFE6] cursor-pointer"
          title="Dézoomer"
        >
          <ZoomOut className="w-5 h-5" />
        </button>
        <span className="font-mono-stats text-sm font-bold px-1 hidden sm:inline">{zoomDisplay}%</span>
        <button
          type="button"
          onClick={() => adjustZoom(0.15)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-[#F4EFE6] cursor-pointer"
          title="Zoomer"
        >
          <ZoomIn className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={recenter}
          className="min-h-[44px] px-2.5 text-sm font-display font-bold border-l border-[#1A1917] hover:bg-[#161616] hover:text-[#FAF8F5] flex items-center gap-1 cursor-pointer"
          title="Recentrer sur le village"
        >
          <Crosshair className="w-4 h-4" />
          <span className="hidden sm:inline">Recentrer</span>
        </button>
      </div>
    </div>
  );
};
