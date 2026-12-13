import { BLESSINGS, BUILDINGS, CARDS } from '../data/gameData';
import {
  BuildingId,
  GlyphElement,
  OfudaCard,
  PlacedBuilding,
  SanctuaryBonuses,
  SynergyLink,
} from '../types/game';

const cellKey = (r: number, c: number) => `${r},${c}`;

export function getOccupiedCells(
  b: Pick<PlacedBuilding, 'buildingId' | 'row' | 'col'>
): { row: number; col: number }[] {
  const fp = BUILDINGS[b.buildingId]?.footprint ?? 1;
  if (fp > 1) {
    const cells: { row: number; col: number }[] = [];
    for (let dr = 0; dr < fp; dr++) {
      for (let dc = 0; dc < fp; dc++) {
        cells.push({ row: b.row + dr, col: b.col + dc });
      }
    }
    return cells;
  }
  return [{ row: b.row, col: b.col }];
}

export function canPlaceFootprint(
  buildings: PlacedBuilding[],
  gridSize: number,
  buildingId: BuildingId,
  row: number,
  col: number
): boolean {
  const fp = BUILDINGS[buildingId]?.footprint ?? 1;
  if (row < 0 || col < 0 || row + fp > gridSize || col + fp > gridSize) {
    return false;
  }
  const occupied = new Set<string>();
  for (const b of buildings) {
    for (const c of getOccupiedCells(b)) {
      occupied.add(cellKey(c.row, c.col));
    }
  }
  const candidateCells = getOccupiedCells({ buildingId, row, col });
  return candidateCells.every((c) => !occupied.has(cellKey(c.row, c.col)));
}

function getBuildingCenter(b: PlacedBuilding): { row: number; col: number } {
  const fp = BUILDINGS[b.buildingId]?.footprint ?? 1;
  if (fp > 1) {
    return { row: b.row + (fp - 1) * 0.5, col: b.col + (fp - 1) * 0.5 };
  }
  return { row: b.row, col: b.col };
}

export function computeSanctuaryBonuses(buildings: PlacedBuilding[]): SanctuaryBonuses {
  let pureInkPerSec = 1.2;
  let cedarWoodPerSec = 0.6;
  let scrollFragmentsPerSec = 0;
  let vermilionSealsPerSec = 0;
  let xpPerSec = 0;
  let meleeBaseLevel = 0;
  let meleeSummonSpeedMult = 1;
  let meleeDamageBonusPct = 0;
  let meleeArmorPierce = 0;
  let rangedBaseLevel = 0;
  let rangedSummonSpeedMult = 1;
  let globalUnitHpBonusPct = 0;
  let startingHarmonyBonus = 0;
  let harmonyGainMult = 1;
  let bossWavePreviewUnlocked = false;
  let gateTurretCount = 0;
  let extraMatSlots = 0;
  let cavalryUnlocked = false;
  let glyphDrawChanceBonus = 0;
  let sanctuaryGateHpBonus = 0;
  let vermilionLootMult = 1;
  let expeditionInkStartBonus = 0;
  let expeditionInkRegenBonus = 0;
  let upgradeDiscount = 0;
  let combatXpBonusPct = 0;
  let rangedAoeBonusPct = 0;
  let gachaEpicLegBonusPct = 0;
  let forgeDiscountPct = 0;
  let minPowerRarityBoost = 0;
  let synergyBoostPct = 0;
  let heroUpgradeDiscountPct = 0;
  let celestialPagodaMult = 1;
  let onsenRegenPct = 0;
  let tenguCritBonusPct = 0;
  let horizonDifficultyReduction = 0;
  let mythicGachaBonusMult = 1;

  const hasTenshu = buildings.some((b) => b.buildingId === 'tenshu_castle');
  const hasKaresansui = buildings.some((b) => b.buildingId === 'karesansui_garden');
  const hasCedarWarehouse = buildings.some((b) => b.buildingId === 'cedar_warehouse');
  const hasCelestialPagoda = buildings.some((b) => b.buildingId === 'celestial_nine_roof_pagoda');
  const hasAmaterasuPalace = buildings.some((b) => b.buildingId === 'amaterasu_celestial_palace');
  const bellFoundryCount = buildings.filter((b) => b.buildingId === 'bronze_bell_foundry').length;
  const pathSynergyMult = hasTenshu ? 2 : 1;

  const cellBonuses: Record<
    string,
    { totalBonusPct: number; activeSynergies: string[]; upgradeDiscountPct?: number }
  > = {};
  const synergyLinks: SynergyLink[] = [];
  const seenLinks = new Set<string>();

  const cellToBuilding = new Map<string, PlacedBuilding>();
  for (const b of buildings) {
    for (const c of getOccupiedCells(b)) {
      cellToBuilding.set(cellKey(c.row, c.col), b);
    }
  }

  const getLinkedBuildings = (
    source: PlacedBuilding
  ): { target: PlacedBuilding; viaPath: boolean }[] => {
    const visited = new Set<string>();
    const queue: { r: number; c: number; viaPath: boolean }[] = [];
    const results = new Map<string, { target: PlacedBuilding; viaPath: boolean }>();

    for (const cell of getOccupiedCells(source)) {
      visited.add(cellKey(cell.row, cell.col));
      queue.push({ r: cell.row, c: cell.col, viaPath: false });
    }

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const [dr, dc] of dirs) {
        const nr = curr.r + dr;
        const nc = curr.c + dc;
        const nk = cellKey(nr, nc);
        if (visited.has(nk)) continue;
        visited.add(nk);

        const nb = cellToBuilding.get(nk);
        if (!nb || nb.instanceId === source.instanceId) continue;

        if (nb.buildingId === 'ink_path' || nb.buildingId === 'calligraphic_bridge') {
          queue.push({ r: nr, c: nc, viaPath: true });
          if (nb.buildingId === 'calligraphic_bridge' && !curr.viaPath && !results.has(nb.instanceId)) {
            results.set(nb.instanceId, { target: nb, viaPath: false });
          }
        } else if (!results.has(nb.instanceId)) {
          results.set(nb.instanceId, { target: nb, viaPath: curr.viaPath });
        }
      }
    }

    return Array.from(results.values());
  };

  const addLink = (
    a: PlacedBuilding,
    b: PlacedBuilding,
    label: string,
    bonusPercent: number,
    viaPath: boolean
  ) => {
    const id1 = a.instanceId;
    const id2 = b.instanceId;
    const k1 = `${id1}-${id2}`;
    const k2 = `${id2}-${id1}`;
    if (!seenLinks.has(k1) && !seenLinks.has(k2)) {
      seenLinks.add(k1);
      synergyLinks.push({
        from: getBuildingCenter(a),
        to: getBuildingCenter(b),
        label,
        bonusPercent,
        viaPath,
      });
    }
  };

  for (const b of buildings) {
    if (b.buildingId === 'ink_path' || b.buildingId === 'calligraphic_bridge') continue;
    const def = BUILDINGS[b.buildingId];
    if (!def) continue;

    const bLevel = b.level ?? 1;
    const levelMult = 1 + (bLevel - 1) * 0.25;
    const linked = getLinkedBuildings(b);
    let bonusPct = 0;
    let localUpgradeDiscountPct = 0;
    const activeSynergies: string[] = [];

    // Radius-2 check for Pine Soot Kiln -> Suzuri
    if (b.buildingId === 'suzuri') {
      for (const other of buildings) {
        if (other.buildingId === 'pine_soot_kiln') {
          const dist = Math.abs(other.row - b.row) + Math.abs(other.col - b.col);
          if (dist <= 2) {
            bonusPct += 20;
            activeSynergies.push('+20% Encre (Four à Suie)');
            addLink(b, other, '+20% Encre (Four)', 20, false);
          }
        }
      }
    }

    // Radius-3 serenity aura from Karesansui Garden
    if (b.buildingId !== 'karesansui_garden') {
      const bCenter = getBuildingCenter(b);
      for (const other of buildings) {
        if (other.buildingId === 'karesansui_garden') {
          const oCenter = getBuildingCenter(other);
          const dist = Math.abs(oCenter.row - bCenter.row) + Math.abs(oCenter.col - bCenter.col);
          if (dist <= 3.5) {
            bonusPct += 30;
            activeSynergies.push('+30% Sérénité (Karesansui)');
            addLink(b, other, '+30% Karesansui', 30, false);
          }
        }
      }
    }

    // Bronze Bell Foundry global boost to Monastery Bells
    if (b.buildingId === 'monastery_bell' && bellFoundryCount > 0) {
      const val = 35 * bellFoundryCount;
      bonusPct += val;
      activeSynergies.push(`+${val}% Fonderie de Cloches`);
    }

    let linkedMilitaryCount = 0;

    for (const { target: n, viaPath } of linked) {
      const m = viaPath ? pathSynergyMult : 1;
      const viaTag = viaPath ? ' (Chemin)' : '';
      const nDef = BUILDINGS[n.buildingId];

      if (nDef?.category === 'military') {
        linkedMilitaryCount += 1;
      }

      if (b.buildingId === 'suzuri' && n.buildingId === 'water_basin') {
        const val = 25 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Encre (Bassin)${viaTag}`);
        addLink(b, n, `+${val}% Encre`, val, viaPath);
      }
      if (b.buildingId === 'bamboo_forest' && n.buildingId === 'bamboo_forest') {
        const val = 25 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Bois (Forêt)${viaTag}`);
        addLink(b, n, `+${val}% Bois`, val, viaPath);
      }
      if (
        b.buildingId === 'calligraphy_dojo' &&
        (n.buildingId === 'glyph_altar' || n.buildingId === 'suzuri')
      ) {
        const pct = (n.buildingId === 'glyph_altar' ? 20 : 15) * m;
        bonusPct += pct;
        meleeSummonSpeedMult += pct / 100;
        activeSynergies.push(`+${pct}% Mêlée (${nDef.kanji})${viaTag}`);
        addLink(b, n, `+${pct}% Mêlée`, pct, viaPath);
      }
      if (
        b.buildingId === 'archery_pavilion' &&
        (n.buildingId === 'bamboo_forest' || n.buildingId === 'glyph_altar')
      ) {
        const val = 20 * m;
        bonusPct += val;
        rangedSummonSpeedMult += val / 100;
        activeSynergies.push(`+${val}% Tir (${nDef.kanji})${viaTag}`);
        addLink(b, n, `+${val}% Tir`, val, viaPath);
      }
      if (
        b.buildingId === 'mulberry_paper_mill' &&
        (n.buildingId === 'water_basin' || n.buildingId === 'bamboo_forest')
      ) {
        const val = 25 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Parchemin (${nDef.kanji})${viaTag}`);
        addLink(b, n, `+${val}% Parchemin`, val, viaPath);
      }
      if (b.buildingId === 'vermilion_shrine' && n.buildingId === 'glyph_altar') {
        const val = 25 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Sceau (Autel)${viaTag}`);
        addLink(b, n, `+${val}% Sceau`, val, viaPath);
      }
      if (b.buildingId === 'monastery_bell' && n.buildingId === 'water_basin') {
        const val = 20 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Flux (Bassin)${viaTag}`);
        addLink(b, n, `+${val}% Flux`, val, viaPath);
      }
      if (b.buildingId === 'print_workshop' && n.buildingId === 'suzuri') {
        const val = 15 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Gravure (Suzuri)${viaTag}`);
        addLink(b, n, `+${val}% Gravure`, val, viaPath);
      }
      if (n.buildingId === 'cherry_garden' && !viaPath) {
        bonusPct += 15;
        activeSynergies.push('+15% Cerisiers');
        addLink(b, n, '+15% Cerisiers', 15, false);
      }
      if (n.buildingId === 'calligraphic_bridge' && !viaPath) {
        bonusPct += 15;
        activeSynergies.push('+15% Pont Calligraphique');
        addLink(b, n, '+15% Pont', 15, false);
      }
      if (n.buildingId === 'zen_tea_pavilion' && !viaPath) {
        localUpgradeDiscountPct = Math.min(30, localUpgradeDiscountPct + 10);
        activeSynergies.push('-10% Coût Amélio. (Thé Zen)');
        addLink(b, n, '-10% Coût', 10, false);
      }
      if (b.buildingId === 'zen_tea_pavilion' && n.buildingId === 'water_basin') {
        const val = 25 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% XP (Bassin)${viaTag}`);
        addLink(b, n, `+${val}% XP`, val, viaPath);
      }
      if (
        b.buildingId === 'spearman_barracks' &&
        (n.buildingId === 'calligraphy_dojo' || n.buildingId === 'black_lacquer_armory')
      ) {
        const val = 15 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Lanciers (${nDef.kanji})${viaTag}`);
        addLink(b, n, `+${val}% Lanciers`, val, viaPath);
      }
      if (b.buildingId === 'astronomy_observatory' && n.buildingId === 'glyph_altar') {
        const val = 15 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Harmonie (Autel)${viaTag}`);
        addLink(b, n, `+${val}% Harmonie`, val, viaPath);
      }
      if (b.buildingId === 'bronze_bell_foundry' && n.buildingId === 'pine_soot_kiln') {
        const val = 25 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Sceaux (Four)${viaTag}`);
        addLink(b, n, `+${val}% Sceaux`, val, viaPath);
      }
      if (n.buildingId === 'glyph_altar' && b.buildingId !== 'glyph_altar') {
        const val = 15 * m;
        bonusPct += val;
        activeSynergies.push(`+${val}% Autel${viaTag}`);
        addLink(b, n, `+${val}% Autel`, val, viaPath);
      }
      if (
        n.buildingId === 'tenshu_castle' ||
        n.buildingId === 'calligraphy_academy' ||
        n.buildingId === 'forbidden_library' ||
        n.buildingId === 'shogun_military_academy' ||
        n.buildingId === 'celestial_nine_roof_pagoda'
      ) {
        const val = n.buildingId === 'forbidden_library' ? 20 : 30;
        bonusPct += val;
        activeSynergies.push(`+${val}% Merveille (${nDef.kanji})${viaTag}`);
        addLink(b, n, `+${val}% Merveille`, val, viaPath);
      }
    }

    const mult = (1 + bonusPct / 100) * levelMult;
    for (const c of getOccupiedCells(b)) {
      cellBonuses[cellKey(c.row, c.col)] = {
        totalBonusPct: bonusPct,
        activeSynergies,
        upgradeDiscountPct: localUpgradeDiscountPct,
      };
    }

    if (def.baseProduction?.pureInk) {
      pureInkPerSec += def.baseProduction.pureInk * mult;
    }
    if (def.baseProduction?.cedarWood) {
      cedarWoodPerSec +=
        def.baseProduction.cedarWood > 0
          ? def.baseProduction.cedarWood * mult
          : def.baseProduction.cedarWood;
    }

    switch (b.buildingId) {
      case 'calligraphy_dojo':
        meleeBaseLevel += bLevel;
        break;
      case 'archery_pavilion':
        rangedBaseLevel += bLevel;
        break;
      case 'lantern_watchtower':
        sanctuaryGateHpBonus += Math.round(200 * mult);
        gateTurretCount += 1;
        break;
      case 'black_lacquer_armory':
        globalUnitHpBonusPct += 0.15 * levelMult + linkedMilitaryCount * 0.05;
        break;
      case 'shadow_stables':
        cavalryUnlocked = true;
        meleeSummonSpeedMult += 0.1 * levelMult;
        rangedSummonSpeedMult += 0.1 * levelMult;
        break;
      case 'cherry_garden':
        startingHarmonyBonus = Math.min(100, startingHarmonyBonus + 25 * bLevel);
        break;
      case 'mulberry_paper_mill':
        scrollFragmentsPerSec += 0.85 * mult;
        break;
      case 'glyph_altar':
        glyphDrawChanceBonus += 0.07 * mult;
        break;
      case 'vermilion_shrine':
        sanctuaryGateHpBonus += Math.round(160 * mult);
        vermilionLootMult += 0.15 * mult;
        break;
      case 'monastery_bell':
        expeditionInkStartBonus += Math.round(12 * mult);
        expeditionInkRegenBonus += 0.7 * mult;
        break;
      case 'print_workshop':
        upgradeDiscount = Math.min(0.4, upgradeDiscount + 0.1 * mult);
        break;
      case 'forbidden_library':
        extraMatSlots += 1;
        break;
      case 'tenshu_castle':
        sanctuaryGateHpBonus += Math.round(300 * mult);
        vermilionLootMult += 0.25 * mult;
        break;
      case 'calligraphy_academy':
        glyphDrawChanceBonus += 0.12 * mult;
        meleeSummonSpeedMult += 0.15;
        rangedSummonSpeedMult += 0.15;
        break;
      case 'zen_tea_pavilion':
        xpPerSec += 1 * mult;
        break;
      case 'spearman_barracks':
        meleeDamageBonusPct += 0.12 * bLevel * (1 + bonusPct / 100);
        meleeArmorPierce += 4 * bLevel;
        break;
      case 'astronomy_observatory':
        bossWavePreviewUnlocked = true;
        harmonyGainMult += 0.2 * mult;
        break;
      case 'bronze_bell_foundry':
        vermilionSealsPerSec += 0.08 * mult;
        break;
      case 'karesansui_garden':
        xpPerSec += 0.5 * mult;
        break;
      case 'sword_training_hall':
        combatXpBonusPct += 0.15 * mult;
        meleeDamageBonusPct += 0.1 * mult;
        break;
      case 'fireworks_workshop':
        rangedAoeBonusPct += 0.2 * mult;
        break;
      case 'ancestors_shrine':
        gachaEpicLegBonusPct += 0.05 * mult;
        break;
      case 'whetstone_quarry':
        forgeDiscountPct = Math.min(0.45, forgeDiscountPct + 0.12 * levelMult);
        break;
      case 'imperial_calligraphy_pavilion':
        minPowerRarityBoost += bLevel;
        break;
      case 'shogun_military_academy':
        synergyBoostPct += 0.25 * levelMult;
        heroUpgradeDiscountPct = Math.min(0.4, heroUpgradeDiscountPct + 0.2);
        break;
      case 'celestial_nine_roof_pagoda':
        celestialPagodaMult = Math.max(celestialPagodaMult, 1.5);
        break;
      case 'shinsengumi_dojo':
        meleeDamageBonusPct += 0.2 * mult;
        meleeSummonSpeedMult += 0.15 * mult;
        break;
      case 'wind_altar':
        meleeSummonSpeedMult += 0.15 * mult;
        rangedSummonSpeedMult += 0.15 * mult;
        break;
      case 'thunder_altar':
        meleeDamageBonusPct += 0.15 * mult;
        break;
      case 'vermilion_fire_altar':
        meleeDamageBonusPct += 0.2 * mult;
        tenguCritBonusPct += 0.08 * mult;
        break;
      case 'primordial_ink_altar':
        globalUnitHpBonusPct += 0.25 * mult;
        break;
      case 'scroll_exchange':
        vermilionSealsPerSec += 0.12 * mult;
        scrollFragmentsPerSec += 1.8 * mult;
        break;
      case 'legendary_armory':
        globalUnitHpBonusPct += 0.2 * mult;
        meleeDamageBonusPct += 0.2 * mult;
        break;
      case 'sacred_onsen':
        onsenRegenPct += 0.03 * mult;
        break;
      case 'imperial_scriptorium':
        xpPerSec += 4.0 * mult;
        break;
      case 'tengu_watchtower':
        tenguCritBonusPct += 0.18 * mult;
        rangedAoeBonusPct += 0.25 * mult;
        break;
      case 'deities_shrine':
        mythicGachaBonusMult *= 1.8;
        break;
      case 'grand_tenshu_keep':
        globalUnitHpBonusPct += 0.4 * levelMult;
        meleeDamageBonusPct += 0.4 * levelMult;
        synergyBoostPct += 0.25;
        break;
      case 'horizon_grand_torii':
        horizonDifficultyReduction = 0.3;
        celestialPagodaMult = Math.max(celestialPagodaMult, 1.4);
        break;
      case 'amaterasu_celestial_palace':
        celestialPagodaMult = Math.max(celestialPagodaMult, 2.0);
        break;
    }
  }

  // Cedar Warehouse multiplies all Bamboo Forests (wood production x1.5)
  if (hasCedarWarehouse) {
    cedarWoodPerSec *= 1.5;
  }

  // Grand Tenshu global +25% city production multiplier
  if (hasTenshu) {
    pureInkPerSec *= 1.25;
    cedarWoodPerSec *= 1.25;
    scrollFragmentsPerSec *= 1.25;
    vermilionSealsPerSec *= 1.25;
  }

  // Karesansui Garden: x2 XP generation & +30% all productions
  if (hasKaresansui) {
    xpPerSec *= 2;
    pureInkPerSec *= 1.3;
    cedarWoodPerSec *= 1.3;
    scrollFragmentsPerSec *= 1.3;
    vermilionSealsPerSec *= 1.3;
  }

  // Celestial Nine-Roof Pagoda: +50% all production & hero stats
  if (hasCelestialPagoda) {
    pureInkPerSec *= 1.5;
    cedarWoodPerSec *= 1.5;
    scrollFragmentsPerSec *= 1.5;
    vermilionSealsPerSec *= 1.5;
    globalUnitHpBonusPct += 0.5;
    meleeDamageBonusPct += 0.5;
  }

  // Amaterasu Celestial Palace (3x3): +100% all hero stats & +100% global production!
  if (hasAmaterasuPalace) {
    pureInkPerSec *= 2.0;
    cedarWoodPerSec *= 2.0;
    scrollFragmentsPerSec *= 2.0;
    vermilionSealsPerSec *= 2.0;
    globalUnitHpBonusPct += 1.0;
    meleeDamageBonusPct += 1.0;
  }

  return {
    pureInkPerSec: Math.max(0.5, pureInkPerSec),
    cedarWoodPerSec: Math.max(0.2, cedarWoodPerSec),
    scrollFragmentsPerSec,
    vermilionSealsPerSec,
    xpPerSec,
    meleeBaseLevel,
    meleeSummonSpeedMult,
    meleeDamageBonusPct,
    meleeArmorPierce,
    rangedBaseLevel,
    rangedSummonSpeedMult,
    globalUnitHpBonusPct,
    startingHarmonyBonus,
    harmonyGainMult,
    bossWavePreviewUnlocked,
    gateTurretCount,
    extraMatSlots,
    cavalryUnlocked,
    glyphDrawChanceBonus: Math.min(0.45, glyphDrawChanceBonus),
    sanctuaryGateHpBonus,
    vermilionLootMult,
    expeditionInkStartBonus,
    expeditionInkRegenBonus,
    upgradeDiscount,
    combatXpBonusPct,
    rangedAoeBonusPct,
    gachaEpicLegBonusPct,
    forgeDiscountPct,
    minPowerRarityBoost,
    synergyBoostPct,
    heroUpgradeDiscountPct,
    celestialPagodaMult,
    onsenRegenPct,
    tenguCritBonusPct,
    horizonDifficultyReduction,
    mythicGachaBonusMult,
    cellBonuses,
    synergyLinks,
  };
}

export function previewPlacementBonuses(
  buildings: PlacedBuilding[],
  gridSize: number,
  buildingId: BuildingId,
  row: number,
  col: number
): {
  valid: boolean;
  inkDelta: number;
  woodDelta: number;
  gateHpDelta: number;
  glyphDeltaPct: number;
  previewLinks: SynergyLink[];
} {
  const valid = canPlaceFootprint(buildings, gridSize, buildingId, row, col);
  if (!valid) {
    return {
      valid: false,
      inkDelta: 0,
      woodDelta: 0,
      gateHpDelta: 0,
      glyphDeltaPct: 0,
      previewLinks: [],
    };
  }

  const current = computeSanctuaryBonuses(buildings);
  const candidate: PlacedBuilding = {
    instanceId: '__preview__',
    buildingId,
    row,
    col,
    level: 1,
    placedAt: 0,
  };
  const next = computeSanctuaryBonuses([...buildings, candidate]);
  const center = getBuildingCenter(candidate);
  const previewLinks = next.synergyLinks.filter(
    (l) =>
      (Math.abs(l.from.row - center.row) < 0.1 && Math.abs(l.from.col - center.col) < 0.1) ||
      (Math.abs(l.to.row - center.row) < 0.1 && Math.abs(l.to.col - center.col) < 0.1)
  );

  return {
    valid: true,
    inkDelta: Math.round((next.pureInkPerSec - current.pureInkPerSec) * 10) / 10,
    woodDelta: Math.round((next.cedarWoodPerSec - current.cedarWoodPerSec) * 10) / 10,
    gateHpDelta: next.sanctuaryGateHpBonus - current.sanctuaryGateHpBonus,
    glyphDeltaPct: Math.round((next.glyphDrawChanceBonus - current.glyphDrawChanceBonus) * 100),
    previewLinks,
  };
}

export const RANK_FUSIONS: Record<string, string> = {
  ashigaru: 'samurai',
  samurai: 'shogun',
  shogun: 'celestial_shogun',
  archer: 'master_archer',
  master_archer: 'gunner',
  monk: 'seal_master',
  ninja: 'kage_master',
  komainu: 'ink_colossus',
  ink_cavalry: 'cavalry_general',
};

const GLYPH_NAMES: Record<GlyphElement, string> = {
  lightning: 'Foudre',
  stone: 'Pierre',
  wind: 'Vent',
  vermilion: 'Vermillon',
  mist: 'Brume',
};

export function getOfudaDisplayName(card: OfudaCard): string {
  const def = CARDS[card.cardId];
  if (!def) return card.cardId;
  if (card.infusedGlyph) {
    return `${def.name} · ${GLYPH_NAMES[card.infusedGlyph]}`;
  }
  return def.name;
}

export function canCardsFuse(cardA: OfudaCard, cardB: OfudaCard): boolean {
  if (cardA.cardId === cardB.cardId && Boolean(RANK_FUSIONS[cardA.cardId])) {
    return true;
  }
  const a = CARDS[cardA.cardId];
  const b = CARDS[cardB.cardId];
  if (!a || !b) return false;
  if (a.kind === 'glyph' && b.kind === 'unit') return true;
  if (b.kind === 'glyph' && a.kind === 'unit') return true;
  return false;
}

export function getCodexRecipeId(cardA: OfudaCard, cardB: OfudaCard): string | null {
  if (cardA.cardId === cardB.cardId && RANK_FUSIONS[cardA.cardId]) {
    return `${cardA.cardId}+${cardB.cardId}`;
  }
  const ids = [cardA.cardId, cardB.cardId];
  if (ids.includes('shogun') && (ids.includes('glyph_lightning') || ids.includes('glyph_vermilion'))) {
    return 'shogun+dragon';
  }
  if (ids.includes('glyph_lightning')) return 'unit+glyph_lightning';
  if (ids.includes('glyph_mist')) return 'unit+glyph_mist';
  if (ids.includes('glyph_vermilion')) return 'unit+glyph_vermilion';
  return null;
}

export function resolveCardFusion(cardA: OfudaCard, cardB: OfudaCard): OfudaCard | null {
  if (cardA.cardId === cardB.cardId && RANK_FUSIONS[cardA.cardId]) {
    return {
      uid: `ofuda_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cardId: RANK_FUSIONS[cardA.cardId],
      infusedGlyph: cardA.infusedGlyph ?? cardB.infusedGlyph,
      createdAt: Date.now(),
    };
  }

  const a = CARDS[cardA.cardId];
  const b = CARDS[cardB.cardId];
  if (!a || !b) return null;

  // Ultimate Fusion: Rank 3 Shogun + Lightning or Vermilion Glyph -> Dragon d'Encre Ryū!
  if (
    (a.id === 'shogun' && (b.id === 'glyph_lightning' || b.id === 'glyph_vermilion')) ||
    (b.id === 'shogun' && (a.id === 'glyph_lightning' || a.id === 'glyph_vermilion'))
  ) {
    return {
      uid: `ofuda_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cardId: 'ink_dragon_ryu',
      createdAt: Date.now(),
    };
  }

  if (a.kind === 'glyph' && b.kind === 'unit' && a.glyphElement) {
    return { ...cardB, infusedGlyph: a.glyphElement };
  }
  if (b.kind === 'glyph' && a.kind === 'unit' && b.glyphElement) {
    return { ...cardA, infusedGlyph: b.glyphElement };
  }
  return null;
}

export function getFusionHint(card: OfudaCard): string {
  const rankTarget = RANK_FUSIONS[card.cardId];
  const def = CARDS[card.cardId];
  if (!def) return '';
  if (def.id === 'transmute_talisman') {
    return 'Glissez sur une unité du tapis → Carte aléatoire Rang +1';
  }
  if (def.id === 'glyph_duplication') {
    return 'Glissez sur une carte du tapis → Duplique sur une case vide';
  }
  if (def.kind === 'glyph') {
    return 'Glissez sur TOUTE unité pour l’infuser';
  }
  if (def.kind === 'support') {
    return 'Cliquez sur Activer pour déclencher immédiatement';
  }
  const parts: string[] = [];
  if (rankTarget) parts.push(`x2 → ${CARDS[rankTarget].name}`);
  if (card.cardId === 'shogun') parts.push('+ Foudre/Vermillon → Dragon Ryū !');
  return parts.join(' | ');
}

export function getEffectiveUnitStats(
  ofuda: OfudaCard,
  sanctuaryBonuses: SanctuaryBonuses,
  cardRanks: Record<string, number>,
  activeBlessings: string[]
) {
  const card = CARDS[ofuda.cardId];
  const glyph = ofuda.infusedGlyph ?? card.glyphElement;

  const familyRank = card.family ? (cardRanks[card.family] ?? 1) : 1;
  const rankBonus = (familyRank - 1) * 0.15;

  const dojoLevel =
    card.role === 'ranged'
      ? sanctuaryBonuses.rangedBaseLevel
      : sanctuaryBonuses.meleeBaseLevel;
  const dojoBonus = dojoLevel * 0.1;

  let hpMult = 1 + rankBonus + dojoBonus + sanctuaryBonuses.globalUnitHpBonusPct;
  const isMelee =
    card.role === 'melee' ||
    card.role === 'tank' ||
    card.role === 'assassin' ||
    card.role === 'cavalry';
  let dmgMult = 1 + rankBonus + dojoBonus + (isMelee ? sanctuaryBonuses.meleeDamageBonusPct : 0);
  let atkSpeedMult = 1;
  let glyphPowerMult = 1;

  for (const bId of activeBlessings) {
    const b = BLESSINGS.find((x) => x.id === bId);
    if (!b) continue;
    if (b.effectType === 'unit_hp') hpMult += b.value;
    if (b.effectType === 'unit_damage') dmgMult += b.value;
    if (b.effectType === 'attack_speed') atkSpeedMult += b.value;
    if (b.effectType === 'glyph_power' && glyph) glyphPowerMult += b.value;
  }

  let extraArmor = 0;
  let extraRange = 0;
  let extraKnockback = 0;
  let extraChain = 0;
  let extraLifesteal = 0;
  let extraCrit = 0;
  let extraDodge = 0;

  if (glyph === 'stone') {
    hpMult += 0.55;
    extraArmor += 10;
  } else if (glyph === 'lightning') {
    atkSpeedMult += 0.25;
    extraChain += 3;
  } else if (glyph === 'wind') {
    extraRange += 75;
    atkSpeedMult += 0.25;
    extraKnockback += 18;
  } else if (glyph === 'vermilion') {
    extraLifesteal += 0.25;
    extraCrit += 0.25;
  } else if (glyph === 'mist') {
    extraDodge += 0.3;
  }

  const summonSpeedMult =
    card.role === 'ranged'
      ? sanctuaryBonuses.rangedSummonSpeedMult
      : sanctuaryBonuses.meleeSummonSpeedMult;

  return {
    hp: Math.round((card.hp ?? 100) * hpMult),
    damage: Math.round((card.damage ?? 15) * dmgMult * glyphPowerMult),
    attackSpeed: Number(((card.attackSpeed ?? 1) * atkSpeedMult).toFixed(2)),
    range: (card.range ?? 45) + extraRange,
    moveSpeed: card.moveSpeed ?? 60,
    armor: (card.armor ?? 0) + extraArmor,
    summonInterval: Math.max(1.5, Number(((card.summonInterval ?? 4) / summonSpeedMult).toFixed(2))),
    chainTargets: (card.chainTargets ?? 0) + extraChain,
    knockback: (card.knockback ?? 0) + extraKnockback,
    splashRadius: card.splashRadius ?? 0,
    healAmount: Math.round((card.healAmount ?? 0) * dmgMult),
    lifesteal: (card.lifesteal ?? 0) + extraLifesteal,
    critChance: Math.min(0.85, (card.critChance ?? 0) + extraCrit),
    dodgeChance: Math.min(0.65, (card.dodgeChance ?? 0) + extraDodge),
    chargeImpact: Math.round((card.chargeImpact ?? 0) * dmgMult),
    glyphElement: glyph,
  };
}
