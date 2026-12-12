import { HeroDefinition, HeroId, HeroRarity, OwnedHeroState, PowerDefinition, PowerId } from '../types/game';

export const RARITY_META: Record<
  HeroRarity,
  { label: string; color: string; bg: string; border: string; pullWeight: number; shardBonusPct: number }
> = {
  common: {
    label: 'Commun',
    color: '#57534E',
    bg: '#EAE2D3',
    border: '#57534E',
    pullWeight: 52,
    shardBonusPct: 3,
  },
  rare: {
    label: 'Rare',
    color: '#2E4A62',
    bg: '#E4EAF0',
    border: '#2E4A62',
    pullWeight: 30,
    shardBonusPct: 4,
  },
  epic: {
    label: 'Épique',
    color: '#B47B2B',
    bg: '#F4EBD4',
    border: '#B47B2B',
    pullWeight: 13,
    shardBonusPct: 5,
  },
  legendary: {
    label: 'Légendaire',
    color: '#C81D25',
    bg: '#F6E2E2',
    border: '#C81D25',
    pullWeight: 5,
    shardBonusPct: 6,
  },
};

export const HEROES: Record<HeroId, HeroDefinition> = {
  // === COMMUN (Gris encre) ===
  kenta: {
    id: 'kenta',
    name: "Kenta l'Ashigaru",
    title: 'Lancier du Sanctuaire',
    kanji: '槍',
    rarity: 'common',
    heroClass: 'lancer',
    isHistorical: false,
    description: 'Fantassin discipliné armé d’un yari, première ligne fiable de votre escouade.',
    skillName: 'Percée de Yari',
    skillDescription: 'Embroche la ligne ennemie devant lui pour 220% d’ATQ avec recul.',
    baseHp: 210,
    baseAtk: 26,
    attackSpeed: 1.15,
    range: 72,
    moveSpeed: 76,
    skillCooldown: 6,
    colorAccent: '#57534E',
  },
  hana: {
    id: 'hana',
    name: "Hana l'Archère",
    title: 'Tireuse des Bambous',
    kanji: '弓',
    rarity: 'common',
    heroClass: 'archer',
    isHistorical: false,
    description: 'Archère agile à l’arc yumi qui crible les Oni depuis l’arrière-garde.',
    skillName: 'Volée de Plumes',
    skillDescription: 'Décoche 3 flèches rapides infligeant chacune 135% d’ATQ.',
    baseHp: 145,
    baseAtk: 30,
    attackSpeed: 1.25,
    range: 255,
    moveSpeed: 72,
    skillCooldown: 6.5,
    colorAccent: '#57534E',
  },
  taro: {
    id: 'taro',
    name: 'Taro le Bûcheron',
    title: 'Rempart de Cèdre',
    kanji: '斧',
    rarity: 'common',
    heroClass: 'tank',
    isHistorical: false,
    description: 'Colosse massif qui encaisse les coups lourds et protège ses alliés.',
    skillName: 'Frappe de Souche',
    skillDescription: 'Écrase le sol (180% ATQ en zone) et gagne un bouclier de 20% PV max.',
    baseHp: 320,
    baseAtk: 24,
    attackSpeed: 0.85,
    range: 56,
    moveSpeed: 64,
    skillCooldown: 7.5,
    colorAccent: '#57534E',
  },

  // === RARE (Bleu indigo) ===
  jiro: {
    id: 'jiro',
    name: 'Jiro le Shinobi',
    title: 'Ombre Rapide',
    kanji: '忍',
    rarity: 'rare',
    heroClass: 'assassin',
    isHistorical: false,
    description: 'Assassin rapide qui frappe l’ennemi avec des critiques mortels.',
    skillName: 'Danse des Kunai',
    skillDescription: 'Enchaîne 3 frappes critiques (160% ATQ) avec esquive accrue.',
    baseHp: 195,
    baseAtk: 40,
    attackSpeed: 1.55,
    range: 64,
    moveSpeed: 96,
    skillCooldown: 5.5,
    colorAccent: '#2E4A62',
  },
  benkei: {
    id: 'benkei',
    name: 'Moine Benkei',
    title: 'Gardien du Pont',
    kanji: '僧',
    rarity: 'rare',
    heroClass: 'healer',
    isHistorical: true,
    description: 'Moine guerrier légendaire maniant la naginata tout en restaurant l’escouade.',
    skillName: 'Sûtra d’Eau Pure',
    skillDescription: 'Soigne tous les héros de 26% de leurs PV max et repousse les ennemis.',
    baseHp: 295,
    baseAtk: 31,
    attackSpeed: 1.0,
    range: 92,
    moveSpeed: 70,
    skillCooldown: 7.0,
    colorAccent: '#2E4A62',
  },
  kaze: {
    id: 'kaze',
    name: 'Kaze le Maître du Vent',
    title: 'Calligraphe des Bourrasques',
    kanji: '風',
    rarity: 'rare',
    heroClass: 'mage',
    isHistorical: false,
    description: 'Mage de l’encre qui projette des lames de vent traversant les rangs ennemis.',
    skillName: 'Tourbillon d’Encre',
    skillDescription: 'Souffle une rafale de zone (240% ATQ) qui repousse tous les ennemis.',
    baseHp: 180,
    baseAtk: 42,
    attackSpeed: 1.15,
    range: 245,
    moveSpeed: 74,
    skillCooldown: 6.5,
    colorAccent: '#2E4A62',
  },

  // === ÉPIQUE (Or vieilli) ===
  tomoe: {
    id: 'tomoe',
    name: 'Tomoe Gozen',
    title: 'Cavalière Onna-Bugeisha',
    kanji: '騎',
    rarity: 'epic',
    heroClass: 'cavalry',
    isHistorical: true,
    description: 'Guerrière historique montée qui décoche des traits perforants à pleine allure.',
    skillName: 'Charge de l’Aube',
    skillDescription: 'Tire une flèche d’or perforante (300% ATQ) qui traverse toute la ligne.',
    baseHp: 290,
    baseAtk: 56,
    attackSpeed: 1.35,
    range: 235,
    moveSpeed: 94,
    skillCooldown: 6.0,
    colorAccent: '#B47B2B',
  },
  seimei: {
    id: 'seimei',
    name: 'Abe no Seimei',
    title: 'Grand Onmyōji Impérial',
    kanji: '陰',
    rarity: 'epic',
    heroClass: 'summoner',
    isHistorical: true,
    description: 'Maître des pentagrammes qui déchaîne des talismans Shikigami explosifs.',
    skillName: 'Sceau des Cinq Éléments',
    skillDescription: 'Fait pleuvoir 4 Shikigami explosifs (210% ATQ chacun) et soigne l’escouade.',
    baseHp: 240,
    baseAtk: 60,
    attackSpeed: 1.2,
    range: 260,
    moveSpeed: 74,
    skillCooldown: 6.5,
    colorAccent: '#B47B2B',
  },
  hanzo: {
    id: 'hanzo',
    name: 'Hattori Hanzō',
    title: 'Démon des Ombres d’Iga',
    kanji: '影',
    rarity: 'epic',
    heroClass: 'assassin',
    isHistorical: true,
    description: 'Chef ninja historique dont les lames d’encre exécutent les cibles affaiblies.',
    skillName: 'Éclipse d’Iga',
    skillDescription: 'Frappe jusqu’à 4 ennemis dans un nuage d’encre (260% ATQ critique).',
    baseHp: 265,
    baseAtk: 64,
    attackSpeed: 1.65,
    range: 82,
    moveSpeed: 102,
    skillCooldown: 5.5,
    colorAccent: '#B47B2B',
  },

  // === LÉGENDAIRE (Rouge Vermillon — Figures Historiques) ===
  kojiro: {
    id: 'kojiro',
    name: 'Sasaki Kojirō',
    title: 'Lame du Monohoshizao',
    kanji: '燕',
    rarity: 'legendary',
    heroClass: 'swordsman',
    isHistorical: true,
    description: 'Épéiste de génie armé de son immense nodachi courbé à la portée dévastatrice.',
    skillName: 'Tsubame Gaeshi',
    skillDescription: 'Triple croissant d’encre fulgurant balayant tous les ennemis devant lui (380% ATQ).',
    baseHp: 360,
    baseAtk: 88,
    attackSpeed: 1.4,
    range: 118,
    moveSpeed: 88,
    skillCooldown: 5.5,
    colorAccent: '#C81D25',
  },
  musashi: {
    id: 'musashi',
    name: 'Miyamoto Musashi',
    title: 'Maître Niten Ichi-ryū',
    kanji: '二',
    rarity: 'legendary',
    heroClass: 'swordsman',
    isHistorical: true,
    description: 'Invaincu aux deux sabres, il enchaîne des rafales critiques automatiques.',
    skillName: 'Niten Ichi-ryū',
    skillDescription: 'Déchaîne 5 entailles critiques garanties aux deux katanas (420% ATQ total) avec vol de vie.',
    baseHp: 390,
    baseAtk: 94,
    attackSpeed: 1.65,
    range: 84,
    moveSpeed: 92,
    skillCooldown: 5.0,
    colorAccent: '#C81D25',
  },
  nobunaga: {
    id: 'nobunaga',
    name: 'Oda Nobunaga',
    title: 'Roi Démon du Sixième Ciel',
    kanji: '覇',
    rarity: 'legendary',
    heroClass: 'warlord',
    isHistorical: true,
    description: 'Seigneur de guerre unificateur : +20% ATQ à toute l’escouade et salves d’arquebuses.',
    skillName: 'Salve de Nagashino',
    skillDescription: 'Déclenche un barrage vermillon d’arquebuses sur tout le champ de bataille (340% ATQ).',
    baseHp: 420,
    baseAtk: 86,
    attackSpeed: 1.25,
    range: 240,
    moveSpeed: 80,
    skillCooldown: 6.0,
    colorAccent: '#C81D25',
  },
};

export const HERO_ORDER: HeroId[] = [
  'kojiro',
  'musashi',
  'nobunaga',
  'tomoe',
  'seimei',
  'hanzo',
  'jiro',
  'benkei',
  'kaze',
  'kenta',
  'hana',
  'taro',
];

export function getHeroEffectiveStats(
  heroId: HeroId,
  owned: OwnedHeroState | undefined,
  sanctuaryHpBonusPct = 0,
  sanctuaryAtkBonusPct = 0
) {
  const def = HEROES[heroId];
  const level = Math.max(1, owned?.level ?? 1);
  const shards = owned?.shards ?? 0;
  const shardMult = 1 + shards * (RARITY_META[def.rarity].shardBonusPct / 100) * 0.1;
  const lvlMult = 1 + (level - 1) * 0.16;

  return {
    level,
    shards,
    hp: Math.round(def.baseHp * lvlMult * shardMult * (1 + sanctuaryHpBonusPct)),
    atk: Math.round(def.baseAtk * lvlMult * shardMult * (1 + sanctuaryAtkBonusPct)),
    attackSpeed: def.attackSpeed,
    range: def.range,
    moveSpeed: def.moveSpeed,
    skillCooldown: def.skillCooldown,
  };
}

export function getHeroLevelUpCost(heroId: HeroId, currentLevel: number) {
  const def = HEROES[heroId];
  const rarityFactor =
    def.rarity === 'legendary' ? 1.5 : def.rarity === 'epic' ? 1.25 : def.rarity === 'rare' ? 1.1 : 1;
  return {
    pureInk: Math.round(25 * Math.pow(1.22, currentLevel - 1) * rarityFactor),
    cedarWood: Math.round(18 * Math.pow(1.2, currentLevel - 1) * rarityFactor),
  };
}

export function rollGachaHero(guaranteeRarePlus = false): HeroId {
  const pool = HERO_ORDER.filter((id) =>
    guaranteeRarePlus ? HEROES[id].rarity !== 'common' : true
  );
  const totalWeight = pool.reduce((sum, id) => sum + RARITY_META[HEROES[id].rarity].pullWeight, 0);
  let r = Math.random() * totalWeight;
  for (const id of pool) {
    r -= RARITY_META[HEROES[id].rarity].pullWeight;
    if (r <= 0) return id;
  }
  return pool[pool.length - 1];
}

// === AFK RUN POWER CARDS (Altar of 6 Powers, Rank I -> IV) ===
export const POWERS: Record<PowerId, PowerDefinition> = {
  lightning_blade: {
    id: 'lightning_blade',
    name: 'Lame de Foudre',
    kanji: '雷',
    description: 'Les attaques des héros déclenchent automatiquement des éclairs en chaîne.',
    shortBonus: '+1 éclair en chaîne',
    accent: '#B47B2B',
    baseValue: 22,
    unit: '% ATQ foudre',
  },
  crit_mastery: {
    id: 'crit_mastery',
    name: 'Frappe Critique',
    kanji: '斬',
    description: 'Augmente les chances de coup critique (×2 dégâts) de toute l’escouade.',
    shortBonus: '+12% Critique',
    accent: '#C81D25',
    baseValue: 12,
    unit: '% Crit',
  },
  taiko_shockwave: {
    id: 'taiko_shockwave',
    name: 'Onde de Choc Taiko',
    kanji: '鼓',
    description: 'Toutes les 4 attaques, libère une onde sonore de zone qui repousse les Oni.',
    shortBonus: 'Onde de zone + Recul',
    accent: '#161616',
    baseValue: 35,
    unit: '% ATQ zone',
  },
  pure_water_heal: {
    id: 'pure_water_heal',
    name: "Soins d'Eau Pure",
    kanji: '水',
    description: 'Régénère passivement les PV de l’escouade à chaque seconde en combat.',
    shortBonus: '+3% PV/s',
    accent: '#2E4A62',
    baseValue: 3,
    unit: '% PV/s',
  },
  signature_awakening: {
    id: 'signature_awakening',
    name: 'Éveil Signature',
    kanji: '極',
    description: 'Accélère la recharge et amplifie les dégâts des compétences automatiques.',
    shortBonus: '+25% Compétences',
    accent: '#C81D25',
    baseValue: 25,
    unit: '% Comp.',
  },
  ink_armor: {
    id: 'ink_armor',
    name: "Armure d'Encre",
    kanji: '鎧',
    description: 'Renforce la défense et réduit les dégâts subis par les 5 héros.',
    shortBonus: '-10% Dégâts subis',
    accent: '#292524',
    baseValue: 10,
    unit: '% Déf.',
  },
  vermilion_petals: {
    id: 'vermilion_petals',
    name: 'Pétales Vermillon',
    kanji: '桜',
    description: 'Confère du vol de vie sur chaque attaque et compétence de l’escouade.',
    shortBonus: '+8% Vol de vie',
    accent: '#C81D25',
    baseValue: 8,
    unit: '% Vol vie',
  },
  cutting_wind: {
    id: 'cutting_wind',
    name: 'Vent Tranchant',
    kanji: '風',
    description: 'Accélère la cadence d’attaque de tous les héros de l’escouade.',
    shortBonus: '+15% Vitesse ATQ',
    accent: '#B47B2B',
    baseValue: 15,
    unit: '% Vitesse',
  },
};

export const POWER_ORDER: PowerId[] = [
  'lightning_blade',
  'crit_mastery',
  'taiko_shockwave',
  'pure_water_heal',
  'signature_awakening',
  'ink_armor',
  'vermilion_petals',
  'cutting_wind',
];

export function getPowerRankValue(powerId: PowerId, rank: 1 | 2 | 3 | 4): number {
  const mult = rank === 1 ? 1 : rank === 2 ? 1.85 : rank === 3 ? 3.1 : 5.0;
  return Math.round(POWERS[powerId].baseValue * mult);
}
