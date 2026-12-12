export type GameMode = 'sanctuary' | 'expedition';

export type ResourceType = 'pureInk' | 'cedarWood' | 'vermilionSeals' | 'blankScrolls';

export interface Resources {
  pureInk: number;
  cedarWood: number;
  vermilionSeals: number;
  blankScrolls: number;
}

export type BuildingCategory = 'production' | 'military' | 'mystic' | 'infrastructure';

export type GuideTab = 'tutorial' | 'economy' | 'combat' | 'synergies';

export type BuildingId =
  | 'suzuri'
  | 'bamboo_forest'
  | 'water_basin'
  | 'pine_soot_kiln'
  | 'mulberry_paper_mill'
  | 'monastery_bell'
  | 'bronze_bell_foundry'
  | 'calligraphy_dojo'
  | 'archery_pavilion'
  | 'lantern_watchtower'
  | 'black_lacquer_armory'
  | 'spearman_barracks'
  | 'shadow_stables'
  | 'cherry_garden'
  | 'zen_tea_pavilion'
  | 'print_workshop'
  | 'vermilion_shrine'
  | 'glyph_altar'
  | 'astronomy_observatory'
  | 'ink_path'
  | 'calligraphic_bridge'
  | 'forbidden_library'
  | 'tenshu_castle'
  | 'calligraphy_academy'
  | 'karesansui_garden'
  | 'legends_pavilion';

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  japaneseName: string;
  kanji: string;
  category: BuildingCategory;
  footprint?: 1 | 2;
  unlockLevel: number;
  maxCount?: number;
  maxCountMax?: number;
  description: string;
  synergyHint: string;
  cost: Partial<Resources>;
  baseProduction?: Partial<Record<'pureInk' | 'cedarWood', number>>;
}

export interface PlacedBuilding {
  instanceId: string;
  buildingId: BuildingId;
  row: number;
  col: number;
  level?: number; // 1+ upgradeable
  placedAt: number;
}

export interface SynergyLink {
  from: { row: number; col: number };
  to: { row: number; col: number };
  label: string;
  bonusPercent: number;
  viaPath?: boolean;
}

export interface SanctuaryBonuses {
  pureInkPerSec: number;
  cedarWoodPerSec: number;
  vermilionSealsPerSec: number;
  xpPerSec: number;
  scrollFragmentsPerSec: number;
  meleeBaseLevel: number;
  meleeDamageBonusPct: number;
  meleeArmorPierce: number;
  meleeSummonSpeedMult: number;
  rangedBaseLevel: number;
  rangedSummonSpeedMult: number;
  globalUnitHpBonusPct: number;
  startingHarmonyBonus: number;
  harmonyGainMult: number;
  bossWavePreviewUnlocked: boolean;
  gateTurretCount: number;
  extraMatSlots: number;
  cavalryUnlocked: boolean;
  glyphDrawChanceBonus: number;
  sanctuaryGateHpBonus: number;
  vermilionLootMult: number;
  expeditionInkStartBonus: number;
  expeditionInkRegenBonus: number;
  upgradeDiscount: number;
  cellBonuses: Record<string, { totalBonusPct: number; activeSynergies: string[]; upgradeDiscountPct?: number }>;
  synergyLinks: SynergyLink[];
}

export type RelicId =
  | 'obsidian_inkwell'
  | 'wolf_brush'
  | 'imperial_seal'
  | 'storm_fan'
  | 'magma_anvil'
  | 'void_crown';

export interface RelicDefinition {
  id: RelicId;
  name: string;
  kanji: string;
  actId: number;
  description: string;
  shortBonus: string;
}

export type CardKind = 'unit' | 'glyph' | 'support';
export type UnitRole =
  | 'melee'
  | 'ranged'
  | 'tank'
  | 'assassin'
  | 'healer'
  | 'barricade'
  | 'cavalry'
  | 'summoner'
  | 'buffer'
  | 'dragon';
export type GlyphElement = 'lightning' | 'stone' | 'wind' | 'vermilion' | 'mist';
export type CardFamily = 'ashigaru' | 'archer' | 'monk' | 'ninja' | 'komainu' | 'cavalry';

export interface CardDefinition {
  id: string;
  name: string;
  kanji: string;
  kind: CardKind;
  rank: 1 | 2 | 3 | 4;
  unlockLevel: number;
  role?: UnitRole;
  glyphElement?: GlyphElement;
  description: string;
  inkCost: number;
  hp?: number;
  damage?: number;
  attackSpeed?: number;
  range?: number;
  moveSpeed?: number;
  summonInterval?: number;
  chainTargets?: number;
  knockback?: number;
  armor?: number;
  splashRadius?: number;
  healAmount?: number;
  lifesteal?: number;
  critChance?: number;
  dodgeChance?: number;
  backlineDash?: boolean;
  chargeImpact?: number;
  supportEffect?:
    | 'barricade'
    | 'ink_rain'
    | 'haste_seal'
    | 'calligraphy_slash'
    | 'ink_barrier'
    | 'ink_overcharge'
    | 'ink_storm_seal'
    | 'transmute_talisman'
    | 'duplicate_glyph';
  family?: CardFamily;
}

export interface OfudaCard {
  uid: string;
  cardId: string;
  infusedGlyph?: GlyphElement;
  createdAt: number;
}

export interface SummonSlotState {
  card: OfudaCard;
  cooldownRemaining: number;
  cooldownTotal: number;
}

export interface CodexRecipe {
  id: string;
  ingredientA: string;
  ingredientB: string;
  resultName: string;
  resultCardId: string;
  category: 'evolution' | 'ultimate' | 'glyph';
  summary: string;
}

export interface BlessingDefinition {
  id: string;
  name: string;
  kanji: string;
  rarity: 'common' | 'rare' | 'imperial';
  description: string;
  effectType:
    | 'draw_speed'
    | 'double_summon'
    | 'boss_damage'
    | 'ink_regen'
    | 'unit_hp'
    | 'unit_damage'
    | 'attack_speed'
    | 'gate_heal'
    | 'loot_boost'
    | 'glyph_power';
  value: number;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  kanji: string;
  isBoss?: boolean;
  hp: number;
  damage: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  radius: number;
  rewardInk: number;
  rewardPureInk: number;
  rewardWood: number;
  rewardSeals: number;
}

export interface WaveDefinition {
  waveNumber: number;
  isBossWave: boolean;
  spawns: { enemyId: string; count: number; interval: number }[];
}

export interface ActDefinition {
  id: number;
  name: string;
  subtitle: string;
  kanji: string;
  minLevel: number;
  bossName: string;
  themeTint: string;
  relicReward: RelicId;
  waves: WaveDefinition[];
  clearRewardScrolls: number;
  clearRewardSeals: number;
}

export type LaneIndex = 0 | 1 | 2;

export interface BattlefieldUnit {
  id: string;
  cardId?: string;
  heroId?: HeroId;
  enemyArchetype?: 'oni_grunt' | 'oni_brute' | 'ink_specter' | 'crimson_archer' | 'oni_miniboss' | 'oni_warlord';
  side: 'player' | 'enemy';
  name: string;
  kanji: string;
  x: number;
  y: number;
  lane: LaneIndex;
  laneOffset: number;
  hp: number;
  maxHp: number;
  damage: number;
  attackSpeed: number;
  attackCooldown: number;
  skillEnergy?: number;
  skillMaxEnergy?: number;
  skillName?: string;
  skillAnim?: number;
  walkPhase?: number;
  range: number;
  moveSpeed: number;
  radius: number;
  role?: UnitRole;
  glyphElement?: GlyphElement;
  chainTargets?: number;
  knockback?: number;
  armor?: number;
  splashRadius?: number;
  healAmount?: number;
  lifesteal?: number;
  critChance?: number;
  dodgeChance?: number;
  chargeReady?: boolean;
  chargeImpact?: number;
  slowTimer?: number;
  buffTimer?: number;
  summonTimer?: number;
  bossSlamTimer?: number;
  isBoss?: boolean;
  hitFlash: number;
  attackAnim: number;
  rewardInk?: number;
  rewardPureInk?: number;
  rewardWood?: number;
  rewardSeals?: number;
}

export interface InkProjectile {
  id: string;
  side: 'player' | 'enemy';
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetId: string;
  progress: number;
  flightDuration: number;
  arcHeight: number;
  angle: number;
  speed: number;
  damage: number;
  knockback: number;
  glyphElement?: GlyphElement;
  isGunshot?: boolean;
}

export interface InkParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxLife: number;
  life: number;
  color: string;
}

export interface LightningArc {
  id: string;
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
}

export interface SlashEffect {
  id: string;
  x: number;
  y: number;
  angle: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingDamage {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  isCrit?: boolean;
  life: number;
  maxLife: number;
}

export interface InkDecal {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface HealHalo {
  id: string;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface BossTelegraph {
  id: string;
  bossId: string;
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  damage: number;
  elapsed: number;
  duration: number;
}

export interface CombatSnapshot {
  gateHp: number;
  gateMaxHp: number;
  gateShield: number;
  gateTurretCount: number;
  portalHp: number;
  portalMaxHp: number;
  units: BattlefieldUnit[];
  projectiles: InkProjectile[];
  particles: InkParticle[];
  decals: InkDecal[];
  healHalos: HealHalo[];
  telegraphs: BossTelegraph[];
  arcs: LightningArc[];
  slashes: SlashEffect[];
  floatingTexts: FloatingDamage[];
  shakeIntensity: number;
  laneThreats: [boolean, boolean, boolean];
  dragonStrokeTimer: number;
  stormTimer: number;
  waveCleared: boolean;
  gateDestroyed: boolean;
  waveProgressPct: number;
  enemiesRemaining: number;
}

export type HeroRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type HeroId =
  | 'kenta'
  | 'hana'
  | 'taro'
  | 'jiro'
  | 'benkei'
  | 'kaze'
  | 'tomoe'
  | 'seimei'
  | 'hanzo'
  | 'kojiro'
  | 'musashi'
  | 'nobunaga';

export type HeroClass =
  | 'lancer'
  | 'archer'
  | 'tank'
  | 'assassin'
  | 'healer'
  | 'mage'
  | 'cavalry'
  | 'summoner'
  | 'swordsman'
  | 'warlord';

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  kanji: string;
  rarity: HeroRarity;
  heroClass: HeroClass;
  isHistorical: boolean;
  description: string;
  skillName: string;
  skillDescription: string;
  baseHp: number;
  baseAtk: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  skillCooldown: number;
  colorAccent: string;
}

export interface OwnedHeroState {
  level: number;
  shards: number;
}

export interface GachaPullResult {
  heroId: HeroId;
  isNew: boolean;
  shardsGained: number;
  rarity: HeroRarity;
}

export type PowerId =
  | 'lightning_blade'
  | 'crit_mastery'
  | 'taiko_shockwave'
  | 'pure_water_heal'
  | 'signature_awakening'
  | 'ink_armor'
  | 'vermilion_petals'
  | 'cutting_wind';

export interface PowerDefinition {
  id: PowerId;
  name: string;
  kanji: string;
  description: string;
  shortBonus: string;
  accent: string;
  baseValue: number;
  unit: string;
}

export interface EquippedPower {
  uid: string;
  powerId: PowerId;
  rank: 1 | 2 | 3 | 4;
  assignedHeroId?: HeroId;
}

export interface SanctuaryState {
  version?: number;
  hasSeenV5Intro?: boolean;
  gridSize: number;
  buildings: PlacedBuilding[];
  resources: Resources;
  scrollFragments: number; // 0..100 -> +1 blankScroll
  cardRanks: Record<string, number>;
  highestActUnlocked: number;
  highestStageReached: number;
  ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>;
  activeSquad: (HeroId | null)[];
  freeGachaAvailable: boolean;
  unlockedRelics: RelicId[];
  discoveredRecipes: string[];
  scribeLevel: number;
  scribeXp: number;
  tutorialStep: number; // 0 = lore preamble, 1..6 = steps, -1 = completed/skipped
  totalExpeditions: number;
  totalEnemiesDefeated: number;
}

export interface ExpeditionState {
  active: boolean;
  actId: number;
  stage: number;
  waveIndex: number;
  speed: 0 | 1 | 2;
  runLevel: number;
  runXp: number;
  runXpToNext: number;
  powerSlots: (EquippedPower | null)[];
  pendingPowerChoices: PowerId[] | null;
  autoChoiceEnabled: boolean;
  stageClearBanner: { stage: number; isBoss: boolean; timestamp: number } | null;
  expeditionInk: number;
  maxExpeditionInk: number;
  drawCooldown: number;
  drawInterval: number;
  harmony: number;
  workSlots: (OfudaCard | null)[];
  summonSlots: (SummonSlotState | null)[];
  hasteRemaining: number;
  overchargeRemaining: number;
  activeBlessings: string[];
  pendingBlessingChoices: BlessingDefinition[] | null;
  lootEarned: Resources;
  status: 'fighting' | 'blessing_choice' | 'act_victory' | 'defeat';
}
