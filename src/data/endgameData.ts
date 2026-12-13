import {
  CelestialTalentId,
  DungeonMode,
  EquipmentItem,
  EquipmentTemplate,
  HeroRarity,
  SanctuaryState,
} from '../types/game';

// === EQUIPMENT CATALOG (WEAPONS, ARMORS, TALISMANS) ===
export const EQUIPMENT_TEMPLATES: Record<string, EquipmentTemplate> = {
  monohoshizao: {
    id: 'monohoshizao',
    name: 'Nodachi Monohoshizao',
    kanji: '刀',
    slot: 'weapon',
    baseAtk: 18,
    baseHp: 20,
    baseCritPct: 4,
    description: 'Lame longue légendaire augmentant fortement l’Attaque et le Critique.',
  },
  muramasa: {
    id: 'muramasa',
    name: 'Katana Muramasa',
    kanji: '妖',
    slot: 'weapon',
    baseAtk: 22,
    baseHp: 0,
    baseCritPct: 6,
    description: 'Sabre maudit vermillon taillé pour les coups critiques.',
  },
  yumi_bow: {
    id: 'yumi_bow',
    name: 'Grand Arc Yumi',
    kanji: '弓',
    slot: 'weapon',
    baseAtk: 16,
    baseHp: 30,
    baseCritPct: 3,
    description: 'Arc impérial équilibré en bois de cèdre et bambou.',
  },
  oyoroi_black: {
    id: 'oyoroi_black',
    name: 'Armure Ō-Yoroi Noire',
    kanji: '鎧',
    slot: 'armor',
    baseAtk: 4,
    baseHp: 110,
    description: 'Armure lamellaire laquée offrant une énorme réserve de PV.',
  },
  haori_vermilion: {
    id: 'haori_vermilion',
    name: 'Haori Vermillon',
    kanji: '羽',
    slot: 'armor',
    baseAtk: 10,
    baseHp: 75,
    description: 'Manteau de guerre tissé d’encre renforçant PV et Attaque.',
  },
  tengu_mask: {
    id: 'tengu_mask',
    name: 'Masque de Tengu',
    kanji: '天',
    slot: 'talisman',
    baseAtk: 14,
    baseHp: 45,
    baseCritPct: 5,
    description: 'Masque mystique conférant vitesse, critique et puissance.',
  },
  prayer_beads: {
    id: 'prayer_beads',
    name: 'Chapelet de Prière',
    kanji: '珠',
    slot: 'talisman',
    baseAtk: 8,
    baseHp: 90,
    description: 'Chapelet béni protégeant le porteur contre les Oni.',
  },
  yata_mirror: {
    id: 'yata_mirror',
    name: 'Miroir Sacré Yata',
    kanji: '鏡',
    slot: 'talisman',
    baseAtk: 16,
    baseHp: 85,
    baseCritPct: 4,
    description: 'Relique impériale équilibrant Attaque, PV et Critique.',
  },
};

export const EQUIPMENT_TEMPLATE_IDS = Object.keys(EQUIPMENT_TEMPLATES);

export function rollEquipmentDrop(stage: number, bonusRarityBoost = 0): EquipmentItem {
  const tplId = EQUIPMENT_TEMPLATE_IDS[Math.floor(Math.random() * EQUIPMENT_TEMPLATE_IDS.length)];
  const r = Math.random() * 100 - Math.min(25, stage * 0.6 + bonusRarityBoost);
  const rarity: HeroRarity =
    r < 2 ? 'mythic' : r < 10 ? 'legendary' : r < 28 ? 'epic' : r < 58 ? 'rare' : 'common';

  return {
    uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    templateId: tplId,
    rarity,
    level: 0,
  };
}

// === 3 SPECIAL DUNGEONS ===
export const DUNGEONS: {
  id: DungeonMode;
  name: string;
  kanji: string;
  subtitle: string;
  rewardSummary: string;
  durationSec?: number;
}[] = [
  {
    id: 'ink_mine',
    name: "Mine d'Encre Profonde",
    kanji: '墨',
    subtitle: 'Vagues chronométrées (45s) — Rendement massif en Encre Pure.',
    rewardSummary: '×5 Encre Pure 墨',
    durationSec: 45,
  },
  {
    id: 'bamboo_forest',
    name: 'Forêt des Bambous Anciens',
    kanji: '杉',
    subtitle: 'Vagues chronométrées (45s) — Gros rendement en Bois & Équipements.',
    rewardSummary: '×5 Bois 杉 + Loot Équipement garanti',
    durationSec: 45,
  },
  {
    id: 'boss_tower',
    name: 'Tour des Boss Légendaires',
    kanji: '塔',
    subtitle: 'Affrontement direct de Boss consécutifs pour farmer des Sceaux Gacha.',
    rewardSummary: '+4 à +12 Sceaux Vermillon 印 par Boss',
  },
];

// === CELESTIAL PRESTIGE TALENT TREE ===
export interface CelestialTalentDef {
  id: CelestialTalentId;
  name: string;
  kanji: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  bonusPerLevelLabel: string;
}

export const CELESTIAL_TALENTS: CelestialTalentDef[] = [
  {
    id: 'global_prod',
    name: 'Source Céleste',
    kanji: '泉',
    description: 'Augmente toute la production du Sanctuaire (Encre, Bois, Sceaux).',
    maxLevel: 10,
    baseCost: 2,
    bonusPerLevelLabel: '+50% Production / niv',
  },
  {
    id: 'hero_atk',
    name: 'Tranchant Divin',
    kanji: '剣',
    description: 'Augmente définitivement l’Attaque de tous vos héros.',
    maxLevel: 10,
    baseCost: 2,
    bonusPerLevelLabel: '+40% ATQ Héros / niv',
  },
  {
    id: 'hero_hp',
    name: 'Bastion Impérial',
    kanji: '盾',
    description: 'Augmente définitivement les PV de tous vos héros.',
    maxLevel: 10,
    baseCost: 2,
    bonusPerLevelLabel: '+40% PV Héros / niv',
  },
  {
    id: 'gacha_luck',
    name: 'Faveur des Kami',
    kanji: '運',
    description: 'Double la probabilité d’invoquer des Héros Légendaires et Mythiques.',
    maxLevel: 3,
    baseCost: 5,
    bonusPerLevelLabel: '×2 Chance Lég./Myth. / niv',
  },
  {
    id: 'start_stage',
    name: 'Saut Calligraphique',
    kanji: '跳',
    description: 'Débloque un départ direct plus élevé après chaque Réécriture.',
    maxLevel: 5,
    baseCost: 4,
    bonusPerLevelLabel: '+10 Palier de départ / niv',
  },
  {
    id: 'equip_loot',
    name: 'Forge Dorée',
    kanji: '鍛',
    description: 'Augmente les chances de loot d’équipement et leur rareté.',
    maxLevel: 5,
    baseCost: 3,
    bonusPerLevelLabel: '+35% Loot Équip. / niv',
  },
];

export function getPrestigeRewardCelestialInk(highestStage: number): number {
  if (highestStage < 20) return 0;
  return Math.max(3, Math.floor(Math.pow(highestStage - 15, 1.15) * 0.7));
}

// === 42 ACHIEVEMENTS (HAUTS FAITS) ===
export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardSeals: number;
  check: (s: SanctuaryState) => { current: number; target: number };
}

function makeMilestoneList(
  prefix: string,
  titleFn: (n: number) => string,
  descFn: (n: number) => string,
  targets: number[],
  seals: number[],
  getter: (s: SanctuaryState) => number
): AchievementDef[] {
  return targets.map((target, i) => ({
    id: `${prefix}_${target}`,
    title: titleFn(target),
    description: descFn(target),
    rewardSeals: seals[i] ?? 5,
    check: (s) => ({ current: getter(s), target }),
  }));
}

export const ACHIEVEMENTS: AchievementDef[] = [
  // Kills (7)
  ...makeMilestoneList(
    'kills',
    (n) => `Pourfendeur d’Oni (${n})`,
    (n) => `Vaincre ${n} ennemis au total.`,
    [25, 100, 300, 500, 1500, 5000, 15000],
    [3, 5, 8, 12, 18, 25, 40],
    (s) => s.totalEnemiesDefeated
  ),
  // Highest Stage (7)
  ...makeMilestoneList(
    'stage',
    (n) => `Conquérant du Palier ${n}`,
    (n) => `Atteindre le Palier ${n} en Campagne AFK.`,
    [5, 10, 20, 35, 50, 75, 100],
    [4, 8, 15, 20, 30, 40, 60],
    (s) => s.highestStageReached
  ),
  // Heroes Recruited (5)
  ...makeMilestoneList(
    'heroes',
    (n) => `Seigneur de Guerre (${n} Héros)`,
    (n) => `Recruter ${n} héros différents dans la Caserne.`,
    [3, 6, 10, 16, 24],
    [5, 10, 15, 25, 50],
    (s) => Object.keys(s.ownedHeroes).length
  ),
  // Max Hero Level (5)
  ...makeMilestoneList(
    'hero_lvl',
    (n) => `Maître d’Armes (Niv. ${n})`,
    (n) => `Monter un héros au Niveau ${n}.`,
    [5, 15, 30, 60, 100],
    [4, 8, 15, 25, 50],
    (s) => Math.max(1, ...Object.values(s.ownedHeroes).map((h) => h?.level ?? 1))
  ),
  // Buildings Placed (4)
  ...makeMilestoneList(
    'buildings',
    (n) => `Architecte d’Encre (${n})`,
    (n) => `Posséder ${n} bâtiments dans le Sanctuaire.`,
    [5, 10, 18, 28],
    [4, 8, 12, 20],
    (s) => s.buildings.length
  ),
  // Max Building Level (3)
  ...makeMilestoneList(
    'b_lvl',
    (n) => `Pagode Impériale (Niv. ${n})`,
    (n) => `Améliorer un bâtiment au Niveau ${n}.`,
    [2, 3, 5],
    [5, 10, 25],
    (s) => Math.max(1, ...s.buildings.map((b) => b.level ?? 1))
  ),
  // Power Fusions & Ranks (4)
  ...makeMilestoneList(
    'fusions',
    (n) => `Alchimiste de Run (${n} Fusions)`,
    (n) => `Réaliser ${n} fusions de Pouvoirs.`,
    [5, 25, 100],
    [5, 10, 20],
    (s) => s.stats?.totalFusions ?? 0
  ),
  {
    id: 'power_rank_4',
    title: 'Pouvoir Suprême (Rang 4)',
    description: 'Fusionner un Pouvoir de Run jusqu’au Rang 4.',
    rewardSeals: 15,
    check: (s) => ({ current: s.stats?.maxPowerRank ?? 1, target: 4 }),
  },
  // Gacha Pulls (3)
  ...makeMilestoneList(
    'gacha',
    (n) => `Invocateur (${n} Tirages)`,
    (n) => `Effectuer ${n} invocations au Pavillon des Légendes.`,
    [5, 20, 50],
    [5, 12, 25],
    (s) => s.stats?.totalGachaPulls ?? 0
  ),
  // Forge & Dungeons & Prestige (4)
  {
    id: 'forge_5',
    title: 'Forgeron d’Encre',
    description: 'Renforcer ou fusionner 5 pièces d’équipement à la Forge.',
    rewardSeals: 10,
    check: (s) => ({ current: s.stats?.totalEquipForged ?? 0, target: 5 }),
  },
  {
    id: 'dungeons_3',
    title: 'Explorateur de Donjons',
    description: 'Terminer 3 Donjons Spéciaux.',
    rewardSeals: 12,
    check: (s) => ({ current: s.stats?.totalDungeonsCleared ?? 0, target: 3 }),
  },
  {
    id: 'tower_5',
    title: 'Briseur de Boss (Tour 5)',
    description: 'Vaincre 5 Boss dans la Tour des Boss Légendaires.',
    rewardSeals: 18,
    check: (s) => ({ current: s.stats?.bossTowerRecord ?? 0, target: 5 }),
  },
  {
    id: 'prestige_1',
    title: 'Réécriture du Parchemin',
    description: 'Accomplir votre premier Prestige (Palier 20+).',
    rewardSeals: 30,
    check: (s) => ({ current: s.stats?.totalPrestiges ?? 0, target: 1 }),
  },
];
