// Illustrated Ukiyo-e / Sumi-e Character Renderer (Zero Stickmen!)
// Draws layered ō-yoroi armor, flowing animated capes/kimonos, kasa/kabuto/eboshi headgear,
// and iconic weapons (Monohoshizao nodachi, dual katanas, yumi bow, yari spear, kanabō club).

import { HEROES, RARITY_META } from '../data/heroesData';
import { BattlefieldUnit } from '../types/game';
import { drawInkWashDab } from './sumiRenderer';

export function drawIllustratedCharacter(
  ctx: CanvasRenderingContext2D,
  u: BattlefieldUnit,
  ux: number,
  uy: number,
  scale: number,
  t: number
) {
  ctx.save();
  ctx.translate(ux, uy);
  ctx.scale(scale, scale);

  const isPlayer = u.side === 'player';
  const dir = isPlayer ? 1 : -1;
  const walk = Math.sin(u.walkPhase ?? t * 6);
  const bob = Math.abs(walk) * 2.5;
  const lunge = u.attackAnim > 0 ? dir * 10 * u.attackAnim : 0;
  const skillGlow = (u.skillAnim ?? 0) > 0;

  const sizeMult = u.isBoss
    ? u.enemyArchetype === 'oni_warlord'
      ? 1.55
      : 1.3
    : u.enemyArchetype === 'oni_brute'
    ? 1.15
    : 1.0;

  // Soft ink-wash ground shadow
  drawInkWashDab(
    ctx,
    lunge * 0.4,
    24 * sizeMult,
    22 * sizeMult,
    7 * sizeMult,
    'rgba(22, 22, 22, 0.28)',
    'rgba(22, 22, 22, 0.08)'
  );

  // Boss or Legendary Skill Aura
  if (u.isBoss || skillGlow) {
    const auraColor = isPlayer
      ? u.heroId
        ? HEROES[u.heroId].colorAccent
        : '#B47B2B'
      : '#C81D25';
    ctx.save();
    ctx.globalAlpha = 0.24 + Math.sin(t * 7) * 0.08;
    ctx.fillStyle = auraColor;
    ctx.beginPath();
    ctx.ellipse(lunge, 4, 28 * sizeMult, 32 * sizeMult, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(lunge, -bob);
  ctx.scale(dir * sizeMult, sizeMult);

  if (isPlayer) {
    drawHeroSilhouette(ctx, u, walk, t);
  } else {
    drawEnemySilhouette(ctx, u, walk, t);
  }

  ctx.restore();

  // Clean HP Bar + Skill Energy Gauge (for Heroes)
  const barW = (u.isBoss ? 58 : 38) * (sizeMult > 1.2 ? 1.1 : 1);
  const barY = -36 * sizeMult - bob;
  const hpPct = Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp)));

  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(-barW / 2, barY, barW, 5);
  ctx.fillStyle = isPlayer ? '#161616' : '#C81D25';
  ctx.fillRect(-barW / 2, barY, barW * hpPct, 5);
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1;
  ctx.strokeRect(-barW / 2, barY, barW, 5);

  if (isPlayer && u.skillMaxEnergy) {
    const enPct = Math.max(0, Math.min(1, (u.skillEnergy ?? 0) / u.skillMaxEnergy));
    const accent = u.heroId ? RARITY_META[HEROES[u.heroId].rarity].color : '#B47B2B';
    ctx.fillStyle = '#EAE2D3';
    ctx.fillRect(-barW / 2, barY + 6, barW, 2.8);
    ctx.fillStyle = accent;
    ctx.fillRect(-barW / 2, barY + 6, barW * enPct, 2.8);
  }

  // Hero name tag (compact, high-contrast)
  if (isPlayer && u.heroId) {
    ctx.fillStyle = '#161616';
    ctx.font = 'bold 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    const shortName = HEROES[u.heroId].name.split(' ')[0];
    ctx.fillText(shortName, 0, barY - 3);
  }

  ctx.restore();
}

function drawHeroSilhouette(
  ctx: CanvasRenderingContext2D,
  u: BattlefieldUnit,
  walk: number,
  t: number
) {
  const heroId = u.heroId ?? 'kenta';
  const def = HEROES[heroId];
  const primary = u.hitFlash > 0 ? '#57534E' : '#161616';
  const accent = def.colorAccent;
  const capeWave = Math.sin(t * 7 + u.x * 0.04) * 5;
  const swing = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * 0.85 : 0;

  // === MYTHIC SOLAR / STORM / THUNDER / MOON / KAMI HALO ===
  if (
    heroId === 'amaterasu' ||
    heroId === 'susanoo' ||
    heroId === 'raijin' ||
    heroId === 'tsukuyomi' ||
    heroId === 'izanagi' ||
    heroId === 'izanami' ||
    heroId === 'bishamonten' ||
    heroId === 'benzaiten' ||
    heroId === 'orochi' ||
    heroId === 'fujin' ||
    heroId === 'kaguya'
  ) {
    ctx.save();
    ctx.strokeStyle =
      heroId === 'amaterasu' || heroId === 'raijin' || heroId === 'kaguya' || heroId === 'bishamonten'
        ? '#B47B2B'
        : heroId === 'tsukuyomi' || heroId === 'izanami'
        ? '#161616'
        : heroId === 'fujin' || heroId === 'benzaiten' || heroId === 'izanagi'
        ? '#2F5D50'
        : '#C81D25';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -10, 18 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    if (heroId === 'raijin' || heroId === 'fujin') {
      const count = heroId === 'raijin' ? 6 : 4;
      for (let d = 0; d < count; d++) {
        const a = t * 1.8 + (d * Math.PI * 2) / count;
        ctx.fillStyle = heroId === 'raijin' ? '#C81D25' : '#2E4A62';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 19, -10 + Math.sin(a) * 19, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (heroId === 'orochi') {
      // Coiling vermilion-ink dragon heads behind Orochi
      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = 2.2;
      for (let h = -2; h <= 2; h++) {
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.quadraticCurveTo(-18, h * 9 + Math.sin(t * 4 + h) * 3, -25, h * 11 - 6);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // === KITSUNE TAMAMO: RADIATING VERMILION FOX TAILS ===
  if (heroId === 'tamamo') {
    ctx.fillStyle = '#C81D25';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-6, 4);
      ctx.quadraticCurveTo(-22, -4 + i * 10 + capeWave * 0.4, -26, -10 + i * 12);
      ctx.quadraticCurveTo(-18, 4 + i * 8, -6, 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // === TOMOE GOZEN / TAKEDA SHINGEN / MAEDA KEIJI: ARMORED HORSE MOUNT ===
  if (heroId === 'tomoe' || heroId === 'shingen' || heroId === 'keiji') {
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.ellipse(-2, 10, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Horse neck & head
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(19, -5);
    ctx.lineTo(24, -2);
    ctx.lineTo(17, 10);
    ctx.closePath();
    ctx.fill();
    // Horse legs animated
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-11, 15);
    ctx.lineTo(-14 + walk * 5, 24);
    ctx.moveTo(9, 15);
    ctx.lineTo(12 - walk * 5, 24);
    ctx.stroke();
    // Gold saddle cloth
    ctx.fillStyle = '#B47B2B';
    ctx.fillRect(-10, 2, 16, 7);
    ctx.translate(0, -10);
  }

  // 1. Flowing Animated Cape / Haori Cloak
  ctx.fillStyle =
    heroId === 'nobunaga' || heroId === 'kojiro' || heroId === 'shuten'
      ? '#C81D25'
      : heroId === 'okita' || heroId === 'hijikata' || heroId === 'saito'
      ? '#2E4A62'
      : heroId === 'seimei' || heroId === 'kaguya'
      ? '#F4EFE6'
      : accent;
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-4, -10);
  ctx.quadraticCurveTo(-18, -2 + capeWave * 0.5, -23, 14 + capeWave);
  ctx.lineTo(-8, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Hakama / Armored Greaves & Striding Legs
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.moveTo(-8, 8);
  ctx.lineTo(-11 + walk * 4, 23);
  ctx.lineTo(-3 + walk * 4, 23);
  ctx.lineTo(0, 10);
  ctx.lineTo(3 - walk * 4, 23);
  ctx.lineTo(10 - walk * 4, 23);
  ctx.lineTo(8, 8);
  ctx.closePath();
  ctx.fill();

  // 3. Layered Ō-Yoroi Armor / Kimono Torso
  ctx.fillStyle = heroId === 'seimei' ? '#FAF8F5' : primary;
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(10, -10);
  ctx.lineTo(12, 11);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Armor lamellar plates & sash (obi)
  ctx.fillStyle = accent;
  ctx.fillRect(-11, 3, 22, 4);
  ctx.strokeStyle = '#EAE2D3';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(8, -4);
  ctx.moveTo(-9, 0);
  ctx.lineTo(9, 0);
  ctx.stroke();

  // 4. Head & Distinct Japanese Headgear
  ctx.fillStyle = '#F4EFE6';
  ctx.beginPath();
  ctx.arc(0, -16, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (
    heroId === 'nobunaga' ||
    heroId === 'tomoe' ||
    heroId === 'yukimura' ||
    heroId === 'masamune' ||
    heroId === 'shingen' ||
    heroId === 'yoshitsune' ||
    heroId === 'tadakatsu' ||
    heroId === 'hideyoshi' ||
    heroId === 'ieyasu'
  ) {
    // Ornate Horned / Crescent Kabuto Helmet with Gold Crest (Maedate)
    ctx.fillStyle = heroId === 'yukimura' ? '#C81D25' : '#161616';
    ctx.beginPath();
    ctx.arc(0, -18, 7.5, Math.PI, 0);
    ctx.lineTo(9, -15);
    ctx.lineTo(-9, -15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#B47B2B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (heroId === 'masamune') {
      // Iconic asymmetric Date Masamune crescent moon!
      ctx.arc(2, -26, 9, 0.3, Math.PI * 1.15);
    } else {
      ctx.moveTo(0, -23);
      ctx.lineTo(-7, -32);
      ctx.moveTo(0, -23);
      ctx.lineTo(8, -32);
    }
    ctx.stroke();
  } else if (heroId === 'tamamo') {
    // Fox Ears
    ctx.fillStyle = '#C81D25';
    ctx.beginPath();
    ctx.moveTo(-5, -21);
    ctx.lineTo(-8, -31);
    ctx.lineTo(-1, -22);
    ctx.moveTo(5, -21);
    ctx.lineTo(8, -31);
    ctx.lineTo(1, -22);
    ctx.fill();
  } else if (
    heroId === 'amaterasu' ||
    heroId === 'susanoo' ||
    heroId === 'raijin' ||
    heroId === 'tsukuyomi' ||
    heroId === 'izanagi' ||
    heroId === 'izanami' ||
    heroId === 'bishamonten' ||
    heroId === 'benzaiten' ||
    heroId === 'orochi' ||
    heroId === 'fujin'
  ) {
    // Golden Kami Crown
    ctx.fillStyle = '#B47B2B';
    ctx.beginPath();
    ctx.moveTo(-7, -21);
    ctx.lineTo(-4, -30);
    ctx.lineTo(0, -24);
    ctx.lineTo(4, -30);
    ctx.lineTo(7, -21);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'shuten') {
    // Allied Oni Crimson Horns
    ctx.fillStyle = '#C81D25';
    ctx.beginPath();
    ctx.moveTo(-5, -21);
    ctx.lineTo(-9, -31);
    ctx.lineTo(-1, -22);
    ctx.moveTo(5, -21);
    ctx.lineTo(9, -31);
    ctx.lineTo(1, -22);
    ctx.fill();
  } else if (heroId === 'kenta' || heroId === 'kaze' || heroId === 'riku' || heroId === 'kenji') {
    // Conical Kasa Straw Hat
    ctx.fillStyle = '#B47B2B';
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.quadraticCurveTo(0, -30, 14, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (heroId === 'seimei') {
    // Tall Black Onmyōji Eboshi Hat
    ctx.fillStyle = '#161616';
    ctx.beginPath();
    ctx.moveTo(-6, -20);
    ctx.lineTo(-2, -34);
    ctx.lineTo(6, -32);
    ctx.lineTo(6, -20);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'jiro' || heroId === 'hanzo') {
    // Shinobi Hood & Mask
    ctx.fillStyle = '#161616';
    ctx.beginPath();
    ctx.arc(0, -16, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F4EFE6';
    ctx.fillRect(1, -18, 5, 2.5);
  } else if (heroId === 'kojiro' || heroId === 'musashi') {
    // Flowing Samurai Hair + Vermilion Headband (Hachimaki)
    ctx.fillStyle = '#161616';
    ctx.beginPath();
    ctx.arc(-1, -18, 6.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    ctx.strokeStyle = '#C81D25';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -19);
    ctx.lineTo(6, -19);
    ctx.moveTo(-6, -19);
    ctx.lineTo(-14, -15 + capeWave * 0.4);
    ctx.stroke();
  } else if (heroId === 'benkei') {
    // Warrior Monk Headwrap (Sōhei)
    ctx.fillStyle = '#FAF8F5';
    ctx.strokeStyle = '#161616';
    ctx.beginPath();
    ctx.arc(0, -17, 7, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.stroke();
  }

  // 5. Iconic Weapons with Attack Swing Animation
  ctx.save();
  ctx.translate(6, -2);
  ctx.rotate(-0.35 + swing);

  if (heroId === 'kojiro') {
    // Extra-long curved Monohoshizao Nodachi!
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(18, -10, 42, -26);
    ctx.stroke();
    ctx.strokeStyle = '#FAF8F5';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(19, -11, 41, -26);
    ctx.stroke();
  } else if (heroId === 'musashi') {
    // Dual Katanas (Niten Ichi-ryū)
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(28, -16);
    ctx.moveTo(-8, -2);
    ctx.lineTo(22, 12);
    ctx.stroke();
    ctx.strokeStyle = '#C81D25';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(28, -16);
    ctx.stroke();
  } else if (heroId === 'nobunaga') {
    // Tanegashima Matchlock Arquebus + Gold Muzzle
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.lineTo(26, -2);
    ctx.stroke();
    ctx.fillStyle = '#C81D25';
    ctx.beginPath();
    ctx.arc(27, -2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (heroId === 'hana' || heroId === 'tomoe') {
    // Curved Yumi Longbow
    ctx.strokeStyle = '#B47B2B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(4, 0, 17, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(11, -15);
    ctx.lineTo(11, 15);
    ctx.stroke();
  } else if (heroId === 'kenta' || heroId === 'benkei') {
    // Long Yari Spear / Naginata
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(30, -10);
    ctx.stroke();
    ctx.fillStyle = '#C81D25';
    ctx.beginPath();
    ctx.moveTo(28, -9);
    ctx.lineTo(38, -14);
    ctx.lineTo(31, -5);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'seimei') {
    // Orbiting Shikigami Paper Talismans
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.1;
      const sx = 8 + Math.cos(a) * 14;
      const sy = -8 + Math.sin(a) * 10;
      ctx.fillStyle = '#FAF8F5';
      ctx.strokeStyle = '#C81D25';
      ctx.lineWidth = 1.2;
      ctx.fillRect(sx - 3, sy - 4, 6, 8);
      ctx.strokeRect(sx - 3, sy - 4, 6, 8);
    }
  } else if (heroId === 'taro' || heroId === 'kintoki') {
    // Heavy Woodcutter / Golden Masakari Battle Axe
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(16, -14);
    ctx.stroke();
    ctx.fillStyle = heroId === 'kintoki' ? '#B47B2B' : '#161616';
    ctx.beginPath();
    ctx.arc(16, -12, 9.5, -0.8, 1.1);
    ctx.closePath();
    ctx.fill();
  } else if (heroId === 'ryoma') {
    // Katana + Revolver dual Bakumatsu silhouette
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(24, -14);
    ctx.moveTo(4, 2);
    ctx.lineTo(18, 2);
    ctx.stroke();
    ctx.fillStyle = '#B47B2B';
    ctx.beginPath();
    ctx.arc(19, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Twin Shinobi Blades / Wind Fan
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(18, -10);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEnemySilhouette(
  ctx: CanvasRenderingContext2D,
  u: BattlefieldUnit,
  walk: number,
  t: number
) {
  const arch = u.enemyArchetype ?? 'oni_grunt';
  const bodyColor = u.hitFlash > 0 ? '#57534E' : '#1A1917';
  const vermilion = '#C81D25';
  const swing = u.attackAnim > 0 ? Math.sin(u.attackAnim * Math.PI) * 0.9 : 0;

  if (arch === 'ink_specter' || arch === 'yuki_onna') {
    // Floating ghostly ink-wash specter or pale Snow Woman
    const floatY = Math.sin(t * 5 + u.x) * 4;
    ctx.translate(0, floatY);
    ctx.fillStyle = arch === 'yuki_onna' ? 'rgba(234, 226, 211, 0.94)' : 'rgba(22, 22, 22, 0.88)';
    ctx.strokeStyle = arch === 'yuki_onna' ? '#2E4A62' : '#161616';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, 18);
    ctx.quadraticCurveTo(-15, -6, 0, -22);
    ctx.quadraticCurveTo(15, -6, 12, 18);
    ctx.quadraticCurveTo(4, 12, 0, 22);
    ctx.quadraticCurveTo(-5, 12, -12, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing eyes
    ctx.fillStyle = arch === 'yuki_onna' ? '#2E4A62' : vermilion;
    ctx.beginPath();
    ctx.arc(3, -12, 2.3, 0, Math.PI * 2);
    ctx.arc(-2, -12, 2.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (arch === 'gashadokuro') {
    // Giant Ink Skeleton (Gashadokuro)
    ctx.fillStyle = '#F4EFE6';
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 2;
    // Ribcage
    for (let r = -6; r <= 8; r += 5) {
      ctx.beginPath();
      ctx.ellipse(0, r, 11, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Giant Skull
    ctx.beginPath();
    ctx.arc(0, -18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = vermilion;
    ctx.beginPath();
    ctx.arc(-3.5, -18, 2.6, 0, Math.PI * 2);
    ctx.arc(3.5, -18, 2.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (arch === 'corrupt_ink_dragon') {
    // Coiling Corrupt Ink Dragon
    const wave = Math.sin(t * 5 + u.x * 0.05) * 4;
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, 12 + wave);
    ctx.quadraticCurveTo(-8, -14 - wave, 4, 2);
    ctx.quadraticCurveTo(14, 14, 18, -14 + wave * 0.5);
    ctx.stroke();
    ctx.strokeStyle = vermilion;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#B47B2B';
    ctx.beginPath();
    ctx.arc(19, -15 + wave * 0.5, 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (arch === 'swamp_kappa') {
    // Jade-shelled Swamp Kappa
    ctx.fillStyle = '#2F5D50';
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-4, 2, 11, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3F7D58';
    ctx.beginPath();
    ctx.arc(2, -13, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Water dish on head
    ctx.fillStyle = '#F4EFE6';
    ctx.beginPath();
    ctx.ellipse(2, -19, 5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (arch === 'inugami' || arch === 'nekomata') {
    // Agile Yokai Spirit Beast (quadruped)
    ctx.fillStyle = arch === 'inugami' ? '#161616' : '#292524';
    ctx.beginPath();
    ctx.ellipse(0, 6, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(12, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = vermilion;
    ctx.beginPath();
    ctx.arc(14, -3, 2, 0, Math.PI * 2);
    ctx.fill();
    // Twin tails for Nekomata
    ctx.strokeStyle = vermilion;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.quadraticCurveTo(-22, -8, -18, -16);
    if (arch === 'nekomata') {
      ctx.moveTo(-12, 4);
      ctx.quadraticCurveTo(-24, 2, -22, -10);
    }
    ctx.stroke();
    return;
  }

  // Armored Oni / Brute / Boss Silhouette
  // Legs
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.moveTo(-9, 8);
  ctx.lineTo(-12 + walk * 4, 24);
  ctx.lineTo(-3 + walk * 4, 24);
  ctx.lineTo(0, 10);
  ctx.lineTo(4 - walk * 4, 24);
  ctx.lineTo(12 - walk * 4, 24);
  ctx.lineTo(9, 8);
  ctx.closePath();
  ctx.fill();

  // Muscular / Armored Torso with Crimson Sash
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.moveTo(-13, -12);
  ctx.lineTo(13, -12);
  ctx.lineTo(11, 12);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = vermilion;
  ctx.fillRect(-12, 2, 24, 5);

  // Horned Oni Mask Head
  ctx.fillStyle = vermilion;
  ctx.strokeStyle = '#161616';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -17, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sharp Oni Horns
  ctx.fillStyle = '#F4EFE6';
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(-9, -32);
  ctx.lineTo(-1, -24);
  ctx.moveTo(4, -22);
  ctx.lineTo(9, -32);
  ctx.lineTo(1, -24);
  ctx.fill();
  ctx.stroke();

  // Glowing Eyes
  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(1, -18, 3.5, 2);

  // Weapon: Spiked Kanabō Club or Crimson Bow
  ctx.save();
  ctx.translate(8, -2);
  ctx.rotate(-0.3 + swing);
  if (arch === 'crimson_archer') {
    ctx.strokeStyle = vermilion;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(4, 0, 15, -1.1, 1.1);
    ctx.stroke();
  } else {
    // Spiked Kanabō iron club
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(22, -16);
    ctx.lineTo(27, -10);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Studs
    ctx.fillStyle = '#B47B2B';
    ctx.beginPath();
    ctx.arc(14, -7, 1.8, 0, Math.PI * 2);
    ctx.arc(20, -11, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
