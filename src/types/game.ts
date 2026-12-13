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
  | 'legends_pavilion'
  | 'sword_training_hall'
  | 'fireworks_workshop'
  | 'ancestors_shrine'
  | 'whetstone_quarry'
  | 'imperial_calligraphy_pavilion'
  | 'cedar_warehouse'
  | 'shogun_military_academy'
  | 'celestial_nine_roof_pagoda'
  | 'shinsengumi_dojo'
  | 'wind_altar'
  | 'thunder_altar'
  | 'vermilion_fire_altar'
  | 'primordial_ink_altar'
  | 'scroll_exchange'
  | 'legendary_armory'
  | 'sacred_onsen'
  | 'imperial_scriptorium'
  | 'tengu_watchtower'
  | 'deities_shrine'
  | 'grand_tenshu_keep'
  | 'horizon_grand_torii'
  | 'amaterasu_celestial_palace';

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  japaneseName: string;
  kanji: string;
  category: BuildingCategory;
  footprint?: 1 | 2 | 3;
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
  // V10 building bonuses
  combatXpBonusPct: number;
  rangedAoeBonusPct: number;
  gachaEpicLegBonusPct: number;
  forgeDiscountPct: number;
  minPowerRarityBoost: number;
  synergyBoostPct: number;
  heroUpgradeDiscountPct: number;
  celestialPagodaMult: number;
  // V11 building bonuses
  onsenRegenPct: number;
  tenguCritBonusPct: number;
  horizonDifficultyReduction: number;
  mythicGachaBonusMult: number;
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
  enemyArchetype?:
    | 'oni_grunt'
    | 'oni_brute'
    | 'ink_specter'
    | 'crimson_archer'
    | 'oni_miniboss'
    | 'oni_warlord'
    | 'ronin_deserter'
    | 'shadow_ninja'
    | 'corrupt_monk'
    | 'swamp_kappa'
    | 'yuki_onna'
    | 'gashadokuro'
    | 'demon_samurai'
    | 'inugami'
    | 'nekomata'
    | 'lava_golem'
    | 'corrupt_ink_dragon';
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

export type HeroRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type HeroElement = 'ink' | 'vermilion' | 'lightning' | 'wind' | 'jade';

export type HeroId =
  | 'kenta'
  | 'hana'
  | 'taro'
  | 'riku'
  | 'sora'
  | 'jiro'
  | 'benkei'
  | 'kaze'
  | 'yuki'
  | 'goro'
  | 'tomoe'
  | 'seimei'
  | 'hanzo'
  | 'okuni'
  | 'yukimura'
  | 'yoshitsune'
  | 'kojiro'
  | 'musashi'
  | 'nobunaga'
  | 'masamune'
  | 'shingen'
  | 'kenshin'
  | 'tamamo'
  | 'susanoo'
  | 'amaterasu'
  | 'ren'
  | 'sora_hawk'
  | 'goro_smith'
  | 'tadakatsu'
  | 'chiyome'
  | 'kotaro'
  | 'hideyoshi'
  | 'ieyasu'
  | 'tametomo'
  | 'raijin'
  | 'tsukuyomi'
  | 'daiki'
  | 'yumi'
  | 'kenji'
  | 'shinobu'
  | 'tetsuo'
  | 'okita'
  | 'hijikata'
  | 'saito'
  | 'keiji'
  | 'motonari'
  | 'motochika'
  | 'tsuna'
  | 'raiko'
  | 'kintoki'
  | 'ryoma'
  | 'mitsuhide'
  | 'kaguya'
  | 'shuten'
  | 'izanagi'
  | 'izanami'
  | 'bishamonten'
  | 'benzaiten'
  | 'orochi'
  | 'fujin';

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
  element: HeroElement;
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

export interface SquadSynergyBonus {
  id: string;
  name: string;
  description: string;
  atkPct?: number;
  hpPct?: number;
  atkSpeedPct?: number;
  critPct?: number;
  healPct?: number;
  skillPct?: number;
}

export type EquipSlot = 'weapon' | 'armor' | 'talisman';

export interface EquipmentTemplate {
  id: string;
  name: string;
  kanji: string;
  slot: EquipSlot;
  baseAtk: number;
  baseHp: number;
  baseCritPct?: number;
  description: string;
}

export interface EquipmentItem {
  uid: string;
  templateId: string;
  rarity: HeroRarity;
  level: number; // +0 to +15
  equippedHeroId?: HeroId;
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
  | 'cutting_wind'
  | 'ink_meteor'
  | 'chain_lightning'
  | 'vermilion_vampirism'
  | 'shadow_wolves'
  | 'mirror_shield'
  | 'katana_rain'
  | 'shogun_aura'
  | 'seal_explosion'
  | 'dragon_breath'
  | 'frost_blade'
  | 'bamboo_spears'
  | 'phoenix_feather'
  | 'thunder_drum'
  | 'void_slash'
  | 'lotus_blessing'
  | 'iron_fortress'
  | 'celestial_brush'
  | 'kyuketsu_blade'
  | 'calligraphic_echo'
  | 'poison_kunai_rain'
  | 'gravity_seal'
  | 'daimyo_banner'
  | 'mirror_counter'
  | 'oni_berserker_fury'
  | 'resurrection_beads'
  | 'dimensional_slash'
  | 'elemental_harmony'
  | 'vermilion_phoenix_breath'
  | 'master_scribe_pact'
  // V11 +30 Powers
  | 'ink_crow_swarm'
  | 'origami_dragon'
  | 'lunar_orbs'
  | 'northern_ice_lances'
  | 'stone_golem_summon'
  | 'vermilion_butterflies'
  | 'rising_sun_beam'
  | 'calligraphy_meteors'
  | 'katana_mastery'
  | 'piercing_arrows'
  | 'phantom_double_strike'
  | 'execution_blade'
  | 'elemental_overload'
  | 'corrosive_ink_venom'
  | 'shamisen_wave'
  | 'imperial_armor_break'
  | 'jade_skin'
  | 'hot_spring_regen'
  | 'absorbing_ink_shield'
  | 'loot_magnet'
  | 'scribe_xp_blessing'
  | 'temp_invulnerability'
  | 'second_wind'
  | 'torii_barrier'
  | 'common_ascension'
  | 'mythic_resonance'
  | 'power_overcharge'
  | 'element_catalyst'
  | 'frenzied_tempo'
  | 'ancestors_heritage'
  // V11 5 Transcendent Duo Powers
  | 'fujin_raijin_wrath'
  | 'asura_demon_thirst'
  | 'explosive_shadow_deluge'
  | 'imperial_command'
  | 'celestial_scroll_rupture';

export interface PowerDefinition {
  id: PowerId;
  name: string;
  kanji: string;
  description: string;
  shortBonus: string;
  accent: string;
  baseValue: number;
  unit: string;
  isTranscendent?: boolean;
}

export interface EquippedPower {
  uid: string;
  powerId: PowerId;
  rank: number; // 1..10 (unlimited scaling!)
  stacks?: number;
  isTranscendent?: boolean;
  assignedHeroId?: HeroId;
}

export interface StageModifier {
  id: string;
  name: string;
  kanji: string;
  description: string;
  enemySpeedMult?: number;
  enemyHpMult?: number;
  lootMult?: number;
  lightningStorm?: boolean;
  critBonusPct?: number;
}

export type DungeonMode = 'campaign' | 'ink_mine' | 'bamboo_forest' | 'boss_tower';

export type CelestialTalentId =
  | 'global_prod'
  | 'hero_atk'
  | 'hero_hp'
  | 'gacha_luck'
  | 'start_stage'
  | 'equip_loot';

export interface AchievementStats {
  totalFusions: number;
  maxPowerRank: number;
  totalGachaPulls: number;
  totalEquipForged: number;
  totalDungeonsCleared: number;
  bossTowerRecord: number;
  totalPrestiges: number;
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
  inventory: EquipmentItem[];
  claimedAchievements: string[];
  stats: AchievementStats;
  celestialInk: number; // 天 Encre Céleste (Prestige)
  celestialTalents: Record<CelestialTalentId, number>;
  unlockedRelics: RelicId[];
  discoveredRecipes: string[];
  scribeLevel: number;
  scribeXp: number;
  tutorialStep: number; // 0 = lore preamble, 1..4 = steps, -1 = completed/skipped
  totalExpeditions: number;
  totalEnemiesDefeated: number;
}

export interface ExpeditionState {
  active: boolean;
  dungeonMode: DungeonMode;
  timeRemaining?: number; // For timed dungeons (45s)
  actId: number;
  stage: number;
  waveIndex: number;
  speed: 0 | 1 | 2;
  runLevel: number;
  runXp: number;
  runXpToNext: number;
  powerSlots: EquippedPower[];
  pendingPowerChoices: PowerId[] | null;
  autoChoiceEnabled: boolean;
  autoMergeEnabled: boolean;
  stageModifier: StageModifier | null;
  stageClearBanner: { stage: number; isBoss: boolean; timestamp: number } | null;
  droppedItemsCount: number;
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
