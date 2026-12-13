import { soundEngine } from '../audio/soundEngine';
import {
  computeSquadSynergies,
  getHeroEffectiveStats,
  getPowerRankValue,
  HEROES,
} from '../data/heroesData';
import { STAGE_MODIFIERS, V11_BOSS_NAMES, V11_ENEMIES } from '../data/v11Content';
import {
  BattlefieldUnit,
  BossTelegraph,
  CelestialTalentId,
  CombatSnapshot,
  DungeonMode,
  EquipmentItem,
  EquippedPower,
  FloatingDamage,
  HealHalo,
  HeroId,
  InkDecal,
  InkParticle,
  InkProjectile,
  LaneIndex,
  LightningArc,
  OwnedHeroState,
  SanctuaryBonuses,
  SlashEffect,
  StageModifier,
} from '../types/game';
import { BATTLEFIELD_HEIGHT, BATTLEFIELD_WIDTH, LANE_Y } from './combatEngine';

export interface AfkStepCallbacks {
  onEnemyKilled: (rewards: {
    pureInk: number;
    wood: number;
    seals: number;
    runXp: number;
    masterXp: number;
    equipDropChance: number;
  }) => void;
  onStageCleared: (info: {
    stage: number;
    isMiniBoss: boolean;
    isLegendaryBoss: boolean;
    bonusSeals: number;
    bonusScrolls: number;
    masterXp: number;
    dungeonMode: DungeonMode;
  }) => void;
  onDungeonTimerEnd?: () => void;
  onSquadDefeated: () => void;
}

export interface AfkSnapshot extends CombatSnapshot {
  stage: number;
  dungeonMode: DungeonMode;
  stageModifier: StageModifier | null;
  timeRemaining?: number;
  scrollDistance: number;
  isBossStage: boolean;
  isMiniBossStage: boolean;
  squadAliveCount: number;
  squadTotalCount: number;
}

let uid = 1;
const nextId = (p: string) => `${p}_${uid++}`;

const SQUAD_FORMATION: { x: number; lane: LaneIndex }[] = [
  { x: 195, lane: 1 },
  { x: 165, lane: 0 },
  { x: 165, lane: 2 },
  { x: 115, lane: 0 },
  { x: 115, lane: 2 },
];

export class AfkSquadSimulation {
  private stage: number;
  private dungeonMode: DungeonMode;
  private timeRemaining?: number;
  private squadIds: HeroId[];
  private ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>;
  private inventory: EquipmentItem[];
  private celestialTalents: Record<CelestialTalentId, number>;
  private bonuses: SanctuaryBonuses;
  private powers: EquippedPower[];
  private stageModifier: StageModifier | null = null;
  private ruptureTimer = 0;

  private units: BattlefieldUnit[] = [];
  private projectiles: InkProjectile[] = [];
  private particles: InkParticle[] = [];
  private decals: InkDecal[] = [];
  private healHalos: HealHalo[] = [];
  private telegraphs: BossTelegraph[] = [];
  private arcs: LightningArc[] = [];
  private slashes: SlashEffect[] = [];
  private floatingTexts: FloatingDamage[] = [];

  private pendingSpawns: {
    archetype: NonNullable<BattlefieldUnit['enemyArchetype']>;
    name: string;
    kanji: string;
    delay: number;
    isBoss: boolean;
    hpMult: number;
    atkMult: number;
    range: number;
    speed: number;
    radius: number;
  }[] = [];

  private totalStageEnemies = 0;
  private enemiesKilledInStage = 0;
  private stageTransitionTimer = 0;
  private scrollDistance = 0;
  private shakeIntensity = 0;
  private dragonStrokeTimer = 0;
  private squadDefeated = false;
  private attackCounter = 0;
  private periodicPowerTimer = 0;
  private resurrectionUsedInStage = false;

  constructor(
    startStage: number,
    squadIds: HeroId[],
    ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>,
    bonuses: SanctuaryBonuses,
    powers: EquippedPower[],
    dungeonMode: DungeonMode = 'campaign',
    inventory: EquipmentItem[] = [],
    celestialTalents: Record<CelestialTalentId, number> = {
      global_prod: 0,
      hero_atk: 0,
      hero_hp: 0,
      gacha_luck: 0,
      start_stage: 0,
      equip_loot: 0,
    }
  ) {
    this.stage = Math.max(1, startStage);
    this.dungeonMode = dungeonMode;
    this.timeRemaining = dungeonMode === 'ink_mine' || dungeonMode === 'bamboo_forest' ? 45 : undefined;
    this.squadIds = squadIds.length > 0 ? squadIds : ['kenta'];
    this.ownedHeroes = ownedHeroes;
    this.inventory = inventory;
    this.celestialTalents = celestialTalents;
    this.bonuses = bonuses;
    this.powers = powers;

    this.spawnSquad();
    this.loadStage(this.stage);
  }

  public updateContext(
    ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>,
    bonuses: SanctuaryBonuses,
    powers: EquippedPower[],
    inventory: EquipmentItem[] = this.inventory,
    celestialTalents: Record<CelestialTalentId, number> = this.celestialTalents
  ) {
    this.ownedHeroes = ownedHeroes;
    this.bonuses = bonuses;
    this.powers = powers;
    this.inventory = inventory;
    this.celestialTalents = celestialTalents;
  }

  private getPowerAndSynergyTotals() {
    let lightningPct = 0;
    let critChance = 0.08;
    let taikoPct = 0;
    let healPctPerSec = 0;
    let skillMult = 1;
    let dmgReduction = 0;
    let reflectPct = 0;
    let lifesteal = 0;
    let atkSpeedMult = 1;
    let globalAtkMult = 1;
    let bossDmgMult = 1;
    let meteorPct = 0;
    let sealExplosionPct = 0;
    let echoChance = 0;
    let enemySlowPct = 0;
    let berserkerMaxPct = 0;
    let hasResurrection = false;
    let flatAtkFromInk = 0;
    let executeThreshold = 0;
    let lootMagnetMult = 1;
    let runXpBonusMult = 1;
    let critDmgMult = 2.0;
    let hasScrollRupture = false;
    let commonAscensionMult = 1;

    for (const slot of this.powers) {
      if (!slot) continue;
      const val = getPowerRankValue(slot.powerId, slot.rank) / 100;
      switch (slot.powerId) {
        case 'lightning_blade':
        case 'chain_lightning':
        case 'elemental_overload':
        case 'fujin_raijin_wrath':
          lightningPct += val;
          if (slot.powerId === 'fujin_raijin_wrath') meteorPct += val * 0.7;
          break;
        case 'crit_mastery':
          critChance += val;
          break;
        case 'katana_mastery':
          critDmgMult += val;
          break;
        case 'taiko_shockwave':
        case 'bamboo_spears':
        case 'vermilion_phoenix_breath':
        case 'shamisen_wave':
          taikoPct += val;
          break;
        case 'pure_water_heal':
        case 'phoenix_feather':
        case 'hot_spring_regen':
        case 'second_wind':
          healPctPerSec += val;
          break;
        case 'signature_awakening':
        case 'dragon_breath':
        case 'mythic_resonance':
          skillMult += val;
          break;
        case 'ink_armor':
        case 'iron_fortress':
        case 'jade_skin':
        case 'temp_invulnerability':
          dmgReduction += val;
          break;
        case 'lotus_blessing':
        case 'torii_barrier':
          dmgReduction += val * 0.6;
          healPctPerSec += 0.015 * slot.rank;
          break;
        case 'mirror_shield':
        case 'mirror_counter':
        case 'absorbing_ink_shield':
          dmgReduction += val * 0.4;
          reflectPct += val;
          break;
        case 'vermilion_petals':
        case 'vermilion_vampirism':
        case 'kyuketsu_blade':
        case 'vermilion_butterflies':
        case 'asura_demon_thirst':
          lifesteal += val;
          if (slot.powerId === 'asura_demon_thirst') atkSpeedMult += 0.65;
          break;
        case 'cutting_wind':
        case 'phantom_double_strike':
        case 'frenzied_tempo':
          atkSpeedMult += val;
          break;
        case 'thunder_drum':
          atkSpeedMult += val;
          lightningPct += val * 0.8;
          break;
        case 'shogun_aura':
        case 'frost_blade':
        case 'corrosive_ink_venom':
        case 'piercing_arrows':
        case 'imperial_command':
          globalAtkMult += val;
          if (slot.powerId === 'imperial_command') {
            atkSpeedMult += 0.4;
            dmgReduction += 0.25;
          }
          break;
        case 'daimyo_banner':
        case 'ancestors_heritage':
          globalAtkMult += val;
          atkSpeedMult += val * 0.5;
          dmgReduction += val * 0.4;
          break;
        case 'celestial_brush':
          globalAtkMult += val;
          skillMult += val;
          break;
        case 'void_slash':
        case 'imperial_armor_break':
          bossDmgMult += val;
          break;
        case 'ink_meteor':
        case 'shadow_wolves':
        case 'katana_rain':
        case 'poison_kunai_rain':
        case 'dimensional_slash':
        case 'ink_crow_swarm':
        case 'origami_dragon':
        case 'lunar_orbs':
        case 'northern_ice_lances':
        case 'stone_golem_summon':
        case 'rising_sun_beam':
        case 'calligraphy_meteors':
        case 'explosive_shadow_deluge':
          meteorPct += val;
          break;
        case 'seal_explosion':
          sealExplosionPct += val;
          break;
        case 'calligraphic_echo':
          echoChance += Math.min(0.75, val);
          break;
        case 'gravity_seal':
          enemySlowPct += Math.min(0.5, val);
          break;
        case 'oni_berserker_fury':
          berserkerMaxPct += Math.min(0.8, val);
          break;
        case 'resurrection_beads':
          hasResurrection = true;
          break;
        case 'elemental_harmony':
        case 'element_catalyst': {
          const uniqueEls = new Set(this.squadIds.map((id) => HEROES[id]?.element)).size;
          globalAtkMult += uniqueEls * val;
          break;
        }
        case 'master_scribe_pact':
          flatAtkFromInk += this.bonuses.pureInkPerSec * val;
          break;
        case 'execution_blade':
          executeThreshold = Math.max(executeThreshold, Math.min(0.3, val));
          break;
        case 'loot_magnet':
          lootMagnetMult += val;
          break;
        case 'scribe_xp_blessing':
          runXpBonusMult += val;
          break;
        case 'common_ascension':
          commonAscensionMult += val;
          break;
        case 'power_overcharge':
          globalAtkMult += this.powers.length * val;
          break;
        case 'celestial_scroll_rupture':
          hasScrollRupture = true;
          break;
      }
    }

    // Sanctuary Onsen & Tengu Watchtower bonuses
    healPctPerSec += this.bonuses.onsenRegenPct ?? 0;
    critChance += this.bonuses.tenguCritBonusPct ?? 0;

    // Stage Modifier bonuses
    if (this.stageModifier?.critBonusPct) critChance += this.stageModifier.critBonusPct;
    if (this.stageModifier?.lootMult) lootMagnetMult *= this.stageModifier.lootMult;

    // Squad synergies (amplified by Shogun Military Academy)
    const synMult = 1 + (this.bonuses.synergyBoostPct ?? 0);
    const synergies = computeSquadSynergies(this.squadIds);
    for (const syn of synergies) {
      if (syn.atkPct) globalAtkMult += syn.atkPct * synMult;
      if (syn.atkSpeedPct) atkSpeedMult += syn.atkSpeedPct * synMult;
      if (syn.critPct) critChance += syn.critPct * synMult;
      if (syn.skillPct) skillMult += syn.skillPct * synMult;
      if (syn.healPct) healPctPerSec += syn.healPct * 0.04 * synMult;
    }

    // Passive Hero Squad Auras (V9 + V10 + V11)
    if (this.squadIds.includes('nobunaga')) globalAtkMult += 0.2;
    if (this.squadIds.includes('ieyasu')) {
      dmgReduction += 0.3;
      healPctPerSec += 0.02;
    }
    if (this.squadIds.includes('ren')) dmgReduction += 0.1;
    if (this.squadIds.includes('sora_hawk')) atkSpeedMult += 0.1;
    if (this.squadIds.includes('fujin')) atkSpeedMult += 0.5;
    if (this.squadIds.includes('bishamonten')) skillMult *= 2.0;
    if (this.squadIds.includes('benzaiten')) skillMult += 0.5;
    if (this.squadIds.includes('izanagi')) hasResurrection = true;
    if (this.squadIds.includes('tsukuyomi')) {
      enemySlowPct += 0.4;
      critChance += 0.35;
    }
    const hideyoshiLootMult =
      (this.squadIds.includes('hideyoshi') ? 1.35 : 1) *
      (this.squadIds.includes('ryoma') ? 1.4 : 1) *
      lootMagnetMult;

    return {
      lightningPct,
      critChance: Math.min(0.95, critChance),
      critDmgMult,
      taikoPct,
      healPctPerSec,
      skillMult,
      dmgReduction: Math.min(0.82, dmgReduction),
      reflectPct,
      lifesteal: Math.min(0.6, lifesteal),
      atkSpeedMult,
      globalAtkMult,
      bossDmgMult,
      meteorPct,
      sealExplosionPct,
      echoChance,
      enemySlowPct: Math.min(0.65, enemySlowPct),
      berserkerMaxPct,
      hasResurrection,
      flatAtkFromInk,
      hideyoshiLootMult,
      executeThreshold,
      runXpBonusMult,
      hasScrollRupture,
      commonAscensionMult,
    };
  }

  private spawnSquad() {
    this.units = this.units.filter((u) => u.side === 'enemy');
    const hpBonus = this.bonuses.globalUnitHpBonusPct;
    const atkBonus = this.bonuses.meleeDamageBonusPct;
    const celAtk = (this.celestialTalents.hero_atk ?? 0) * 0.4;
    const celHp = (this.celestialTalents.hero_hp ?? 0) * 0.4;
    const synergies = computeSquadSynergies(this.squadIds);
    const synHpPct = synergies.reduce((s, x) => s + (x.hpPct ?? 0), 0);

    const sorted = [...this.squadIds].sort((a, b) => HEROES[a].range - HEROES[b].range);

    sorted.forEach((heroId, idx) => {
      const def = HEROES[heroId];
      const gear = this.inventory.filter((it) => it.equippedHeroId === heroId);
      const stats = getHeroEffectiveStats(
        heroId,
        this.ownedHeroes[heroId],
        hpBonus + synHpPct,
        atkBonus,
        gear,
        celAtk,
        celHp
      );
      const slot = SQUAD_FORMATION[idx % SQUAD_FORMATION.length];
      this.units.push({
        id: nextId(`hero_${heroId}`),
        heroId,
        side: 'player',
        name: def.name,
        kanji: def.kanji,
        x: slot.x,
        y: LANE_Y[slot.lane],
        lane: slot.lane,
        laneOffset: 0,
        hp: stats.hp,
        maxHp: stats.hp,
        damage: stats.atk,
        critChance: stats.critBonusPct,
        attackSpeed: stats.attackSpeed,
        attackCooldown: 0.15 + idx * 0.06,
        skillEnergy: def.skillCooldown * 0.45,
        skillMaxEnergy: def.skillCooldown,
        skillName: def.skillName,
        skillAnim: 0,
        walkPhase: idx * 1.1,
        range: stats.range,
        moveSpeed: stats.moveSpeed,
        radius: 20,
        hitFlash: 0,
        attackAnim: 0,
      });
    });
  }

  private loadStage(stageNum: number) {
    this.stage = stageNum;
    this.pendingSpawns = [];
    this.telegraphs = [];
    this.enemiesKilledInStage = 0;
    this.resurrectionUsedInStage = false;

    // Random Stage Modifier every 3 stages in Campaign
    if (this.dungeonMode === 'campaign' && stageNum % 3 === 0) {
      this.stageModifier = STAGE_MODIFIERS[(Math.floor(stageNum / 3) - 1) % STAGE_MODIFIERS.length];
    } else {
      this.stageModifier = null;
    }

    if (this.dungeonMode === 'boss_tower') {
      const bossDef = V11_BOSS_NAMES[(stageNum - 1) % V11_BOSS_NAMES.length];
      this.pendingSpawns.push({
        archetype: bossDef.archetype,
        name: `${bossDef.name} (T.${stageNum})`,
        kanji: bossDef.kanji,
        delay: 0.45,
        isBoss: true,
        hpMult: 4.5 + stageNum * 0.9,
        atkMult: 1.5 + stageNum * 0.15,
        range: 74,
        speed: 44,
        radius: 32,
      });
      soundEngine.playBossRoar();
      this.totalStageEnemies = 1;
      return;
    }

    const isLegendaryBoss = this.dungeonMode === 'campaign' && stageNum % 10 === 0;
    const isMiniBoss = this.dungeonMode === 'campaign' && !isLegendaryBoss && stageNum % 5 === 0;
    const count =
      this.dungeonMode === 'ink_mine' || this.dungeonMode === 'bamboo_forest'
        ? 7
        : isLegendaryBoss
        ? 5
        : isMiniBoss
        ? 6
        : Math.min(10, 4 + Math.floor(stageNum / 3));

    for (let i = 0; i < count; i++) {
      const pick = V11_ENEMIES[Math.floor(Math.random() * V11_ENEMIES.length)];
      this.pendingSpawns.push({
        archetype: pick.archetype,
        name: pick.name,
        kanji: pick.kanji,
        delay: 0.25 + i * 0.55,
        isBoss: false,
        hpMult: pick.hpMult,
        atkMult: pick.atkMult,
        range: pick.range,
        speed: pick.speed,
        radius: pick.radius,
      });
    }

    if (isMiniBoss || isLegendaryBoss) {
      const bossDef = V11_BOSS_NAMES[(Math.floor(stageNum / 5) - 1) % V11_BOSS_NAMES.length];
      this.pendingSpawns.push({
        archetype: bossDef.archetype,
        name: `${bossDef.name} (P.${stageNum})`,
        kanji: bossDef.kanji,
        delay: 1.25,
        isBoss: true,
        hpMult: isLegendaryBoss ? 8.5 : 4.5,
        atkMult: isLegendaryBoss ? 2.2 : 1.7,
        range: 74,
        speed: 40,
        radius: isLegendaryBoss ? 34 : 28,
      });
      soundEngine.playBossRoar();
    }

    this.totalStageEnemies = this.pendingSpawns.length;
  }

  private spawnEnemyFromQueue(item: AfkSquadSimulation['pendingSpawns'][number]) {
    const lane = (item.isBoss ? 1 : Math.floor(Math.random() * 3)) as LaneIndex;
    const diffMult = 1 - (this.bonuses.horizonDifficultyReduction ?? 0);
    const modHp = this.stageModifier?.enemyHpMult ?? 1;
    const modSpd = this.stageModifier?.enemySpeedMult ?? 1;
    const hpScale = Math.pow(1.16, this.stage - 1) * diffMult * modHp;
    const atkScale = Math.pow(1.12, this.stage - 1) * diffMult;
    const hp = Math.max(25, Math.round(92 * hpScale * item.hpMult));
    const dmg = Math.max(4, Math.round(12 * atkScale * item.atkMult));

    this.units.push({
      id: nextId('enemy'),
      side: 'enemy',
      enemyArchetype: item.archetype,
      name: item.name,
      kanji: item.kanji,
      x: BATTLEFIELD_WIDTH - 24 + Math.random() * 20,
      y: LANE_Y[lane] + (Math.random() * 14 - 7),
      lane,
      laneOffset: 0,
      hp,
      maxHp: hp,
      damage: dmg,
      attackSpeed: item.isBoss ? 0.72 : 0.9,
      attackCooldown: 0.4,
      bossSlamTimer: item.isBoss ? 4.5 : undefined,
      walkPhase: Math.random() * 6,
      range: item.range,
      moveSpeed: item.speed * modSpd,
      radius: item.radius,
      isBoss: item.isBoss,
      hitFlash: 0,
      attackAnim: 0,
    });
  }

  public triggerDragonStroke() {
    this.dragonStrokeTimer = 1.15;
    this.shakeIntensity = Math.max(this.shakeIntensity, 10);
    soundEngine.playBossRoar();
    const pwr = this.getPowerAndSynergyTotals();
    const avgAtk =
      this.units
        .filter((u) => u.side === 'player')
        .reduce((s, u) => s + u.damage, 0) / Math.max(1, this.squadIds.length);
    const dragonDmg = Math.round(avgAtk * 5.6 * pwr.globalAtkMult * pwr.skillMult);

    for (const e of this.units) {
      if (e.side === 'enemy' && e.hp > 0) {
        e.hp -= dragonDmg;
        e.hitFlash = 0.25;
        e.x = Math.min(BATTLEFIELD_WIDTH - 40, e.x + 28);
        this.floatingTexts.push({
          id: nextId('ft'),
          x: e.x,
          y: e.y - 24,
          text: `-${dragonDmg}`,
          color: '#C81D25',
          isCrit: true,
          life: 0.95,
          maxLife: 0.95,
        });
        this.spawnInkParticles(e.x, e.y, '#161616', 6);
      }
    }
  }

  private spawnInkParticles(x: number, y: number, color: string, count = 6) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      this.particles.push({
        id: nextId('pt'),
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        radius: 2 + Math.random() * 3.2,
        life: 0.4 + Math.random() * 0.25,
        maxLife: 0.65,
        color,
      });
    }
  }

  private addSlash(x: number, y: number, color: string, angle?: number) {
    this.slashes.push({
      id: nextId('sl'),
      x,
      y,
      angle: angle ?? (Math.random() * 1.4 - 0.7),
      color,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  private addLightningArc(x1: number, y1: number, x2: number, y2: number) {
    const midX = (x1 + x2) * 0.5;
    const midY = (y1 + y2) * 0.5 + (Math.random() * 24 - 12);
    this.arcs.push({
      id: nextId('arc'),
      points: [
        { x: x1, y: y1 },
        { x: midX, y: midY },
        { x: x2, y: y2 },
      ],
      life: 0.22,
      maxLife: 0.22,
    });
  }

  private castHeroSignatureSkill(
    hero: BattlefieldUnit,
    enemies: BattlefieldUnit[],
    pwr: ReturnType<AfkSquadSimulation['getPowerAndSynergyTotals']>
  ) {
    if (!hero.heroId || enemies.length === 0) return;
    hero.skillEnergy = 0;
    hero.skillAnim = 0.55;
    hero.attackAnim = 0.35;
    soundEngine.playSuzuMerge(2);

    const def = HEROES[hero.heroId];
    const baseSkillDmg = hero.damage * pwr.globalAtkMult * pwr.skillMult;

    this.floatingTexts.push({
      id: nextId('ft'),
      x: hero.x,
      y: hero.y - 46,
      text: `★ ${hero.skillName}`,
      color: def.colorAccent,
      isCrit: true,
      life: 1.05,
      maxLife: 1.05,
    });

    const hitEnemy = (target: BattlefieldUnit, mult: number, kb = 12, color = '#C81D25') => {
      const bossMult = target.isBoss ? pwr.bossDmgMult : 1;
      const dmg = Math.round(baseSkillDmg * mult * bossMult);
      target.hp -= dmg;
      target.hitFlash = 0.2;
      target.x = Math.min(BATTLEFIELD_WIDTH - 36, target.x + (target.isBoss ? kb * 0.25 : kb));
      this.addSlash(target.x, target.y, color);
      this.spawnInkParticles(target.x, target.y, color, 5);
      this.floatingTexts.push({
        id: nextId('ft'),
        x: target.x,
        y: target.y - 24,
        text: `-${dmg}`,
        color,
        isCrit: true,
        life: 0.85,
        maxLife: 0.85,
      });
      if (pwr.lifesteal > 0) {
        hero.hp = Math.min(hero.maxHp, hero.hp + dmg * pwr.lifesteal);
      }
    };

    const sorted = [...enemies].sort(
      (a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)
    );

    if (
      hero.heroId === 'susanoo' ||
      hero.heroId === 'amaterasu' ||
      hero.heroId === 'raijin' ||
      hero.heroId === 'tsukuyomi' ||
      hero.heroId === 'tametomo'
    ) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 8);
      for (const e of enemies) {
        hitEnemy(
          e,
          hero.heroId === 'raijin' ? 5.2 : hero.heroId === 'tsukuyomi' ? 4.9 : hero.heroId === 'tametomo' ? 4.0 : 4.8,
          22,
          hero.heroId === 'raijin' || hero.heroId === 'susanoo' ? '#B47B2B' : '#C81D25'
        );
        this.addLightningArc(hero.x + 12, hero.y - 16, e.x, e.y);
      }
      if (hero.heroId === 'amaterasu') {
        for (const a of this.units) {
          if (a.side === 'player' && a.hp > 0) {
            a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.35));
            this.healHalos.push({ id: nextId('hl'), x: a.x, y: a.y, radius: 30, life: 0.7, maxLife: 0.7 });
          }
        }
      }
      return;
    }

    if (hero.heroId === 'kojiro' || hero.heroId === 'musashi' || hero.heroId === 'kenshin') {
      this.shakeIntensity = Math.max(this.shakeIntensity, 5.5);
      for (const e of sorted.slice(0, 5)) {
        hitEnemy(e, hero.heroId === 'musashi' ? 3.9 : 3.6, 20, '#C81D25');
      }
      if (hero.heroId === 'musashi') hero.hp = Math.min(hero.maxHp, hero.hp + baseSkillDmg * 0.45);
      return;
    }

    if (hero.heroId === 'nobunaga' || hero.heroId === 'masamune' || hero.heroId === 'tamamo') {
      this.shakeIntensity = Math.max(this.shakeIntensity, 6);
      for (const e of enemies) {
        hitEnemy(e, 3.3, 16, '#C81D25');
        this.addLightningArc(hero.x + 16, hero.y - 12, e.x, e.y);
      }
      return;
    }

    if (hero.heroId === 'benkei' || hero.heroId === 'seimei' || hero.heroId === 'okuni' || hero.heroId === 'shingen') {
      const healFrac = hero.heroId === 'okuni' ? 0.3 : hero.heroId === 'shingen' ? 0.28 : 0.24;
      for (const a of this.units) {
        if (a.side === 'player' && a.hp > 0) {
          a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * healFrac));
          this.healHalos.push({ id: nextId('hl'), x: a.x, y: a.y, radius: 26, life: 0.65, maxLife: 0.65 });
        }
      }
      for (const e of sorted.slice(0, 4)) {
        hitEnemy(e, hero.heroId === 'shingen' ? 3.0 : 2.2, 20, '#B47B2B');
      }
      return;
    }

    // All other heroes (Tomoe, Hanzo, Yukimura, Yoshitsune, Kenta, Hana, Taro, etc.)
    const mult = def.rarity === 'epic' ? 2.7 : def.rarity === 'rare' ? 2.2 : 1.9;
    for (const e of sorted.slice(0, 4)) {
      hitEnemy(e, mult, 18, def.colorAccent);
    }
    if (hero.heroId === 'taro') {
      hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(hero.maxHp * 0.2));
    }
  }

  public step(dt: number, callbacks: AfkStepCallbacks) {
    if (this.squadDefeated) return;

    // Timed Dungeons (Mine d'Encre & Forêt des Bambous)
    if (this.timeRemaining !== undefined) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.squadDefeated = true;
        callbacks.onDungeonTimerEnd?.();
        return;
      }
    }

    const pwr = this.getPowerAndSynergyTotals();
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18);
    if (this.dragonStrokeTimer > 0) this.dragonStrokeTimer = Math.max(0, this.dragonStrokeTimer - dt);

    if (this.stageTransitionTimer > 0) {
      this.stageTransitionTimer -= dt;
      this.scrollDistance += dt * 115;
      for (const u of this.units) {
        if (u.side === 'player') {
          u.walkPhase = (u.walkPhase ?? 0) + dt * 9;
          // Gently recenter squad to left side during scroll transition
          const idx = this.squadIds.indexOf(u.heroId ?? 'kenta');
          const slot = SQUAD_FORMATION[Math.max(0, idx) % SQUAD_FORMATION.length];
          u.x += (slot.x - u.x) * Math.min(1, dt * 3.5);
        }
      }
      if (this.stageTransitionTimer <= 0) {
        this.loadStage(this.stage + 1);
      }
      this.updateVisualFX(dt);
      return;
    }

    // Spawn scheduled enemies
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      this.pendingSpawns[i].delay -= dt;
      if (this.pendingSpawns[i].delay <= 0) {
        this.spawnEnemyFromQueue(this.pendingSpawns[i]);
        this.pendingSpawns.splice(i, 1);
      }
    }

    const heroes = this.units.filter((u) => u.side === 'player' && u.hp > 0);
    const enemies = this.units.filter((u) => u.side === 'enemy' && u.hp > 0);

    if (heroes.length === 0) {
      this.squadDefeated = true;
      callbacks.onSquadDefeated();
      return;
    }

    // Transcendent Power: Rupture du Rouleau Céleste (slices ALL enemies every 4s!)
    if ((pwr.hasScrollRupture || this.stageModifier?.lightningStorm) && enemies.length > 0) {
      this.ruptureTimer += dt;
      if (this.ruptureTimer >= 4.0) {
        this.ruptureTimer = 0;
        const avgAtk = heroes.reduce((s, h) => s + h.damage, 0) / heroes.length;
        const dmg = Math.round(avgAtk * (pwr.hasScrollRupture ? 3.2 : 1.4) * pwr.globalAtkMult);
        this.shakeIntensity = Math.max(this.shakeIntensity, 5);
        for (const e of enemies) {
          e.hp -= dmg;
          e.hitFlash = 0.2;
          this.addSlash(e.x, e.y, '#C81D25');
          this.floatingTexts.push({
            id: nextId('ft'),
            x: e.x,
            y: e.y - 26,
            text: `-${dmg}`,
            color: '#7A161E',
            isCrit: true,
            life: 0.8,
            maxLife: 0.8,
          });
        }
      }
    }

    // Periodic AoE powers (Ink Meteor, Shadow Wolves, Katana Rain)
    if (pwr.meteorPct > 0 && enemies.length > 0) {
      this.periodicPowerTimer += dt;
      if (this.periodicPowerTimer >= 3.2) {
        this.periodicPowerTimer = 0;
        const avgAtk = heroes.reduce((s, h) => s + h.damage, 0) / heroes.length;
        const dmg = Math.round(avgAtk * pwr.meteorPct * pwr.globalAtkMult);
        const target = enemies[Math.floor(Math.random() * enemies.length)];
        this.shakeIntensity = Math.max(this.shakeIntensity, 4);
        this.healHalos.push({ id: nextId('mt'), x: target.x, y: target.y, radius: 58, life: 0.45, maxLife: 0.45 });
        this.spawnInkParticles(target.x, target.y, '#161616', 10);
        for (const e of enemies) {
          if (Math.hypot(e.x - target.x, e.y - target.y) <= 115) {
            e.hp -= dmg;
            e.hitFlash = 0.18;
            this.floatingTexts.push({
              id: nextId('ft'),
              x: e.x,
              y: e.y - 24,
              text: `-${dmg}`,
              color: '#161616',
              isCrit: true,
              life: 0.75,
              maxLife: 0.75,
            });
          }
        }
      }
    }

    // Passive squad healing
    if (pwr.healPctPerSec > 0) {
      for (const h of heroes) {
        if (h.hp < h.maxHp) {
          h.hp = Math.min(h.maxHp, h.hp + h.maxHp * pwr.healPctPerSec * dt);
        }
      }
    }

    // === HERO AI (FIXED V9: NEVER STOPS BEFORE OWN attackRange + MELEE DASH + NO ALLY BLOCKING) ===
    for (let hIdx = 0; hIdx < heroes.length; hIdx++) {
      const h = heroes[hIdx];
      h.hitFlash = Math.max(0, h.hitFlash - dt);
      h.attackAnim = Math.max(0, h.attackAnim - dt * 3);
      h.skillAnim = Math.max(0, (h.skillAnim ?? 0) - dt);
      const missingHpFrac = 1 - Math.max(0, h.hp / Math.max(1, h.maxHp));
      const berserkMult = 1 + missingHpFrac * pwr.berserkerMaxPct;
      h.attackCooldown = Math.max(0, h.attackCooldown - dt * pwr.atkSpeedMult * berserkMult);
      h.skillEnergy = Math.min(h.skillMaxEnergy ?? 6, (h.skillEnergy ?? 0) + dt * pwr.skillMult);

      let target: BattlefieldUnit | null = null;
      let bestDist = Infinity;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - h.x, e.y - h.y);
        if (d < bestDist) {
          bestDist = d;
          target = e;
        }
      }

      if (target) {
        if (bestDist <= h.range) {
          // Within own attackRange -> cast Signature Skill or Attack!
          if ((h.skillEnergy ?? 0) >= (h.skillMaxEnergy ?? 6)) {
            this.castHeroSignatureSkill(h, enemies, pwr);
            // Calligraphic Echo: chance to double-cast signature skill!
            if (pwr.echoChance > 0 && Math.random() < pwr.echoChance) {
              this.castHeroSignatureSkill(h, enemies, pwr);
            }
          } else if (h.attackCooldown <= 0) {
            h.attackCooldown = 1 / Math.max(0.4, h.attackSpeed);
            h.attackAnim = 1;
            this.attackCounter += 1;

            const isCrit = Math.random() < pwr.critChance + (h.critChance ?? 0);
            const bossMult = target.isBoss ? pwr.bossDmgMult : 1;
            const rangedBonus = h.range >= 150 ? 1 + (this.bonuses.rangedAoeBonusPct ?? 0) : 1;
            const commonBoost =
              h.heroId && HEROES[h.heroId]?.rarity === 'common' ? pwr.commonAscensionMult : 1;
            const dmg = Math.round(
              (h.damage + pwr.flatAtkFromInk) *
                pwr.globalAtkMult *
                bossMult *
                rangedBonus *
                commonBoost *
                (isCrit ? pwr.critDmgMult : 1.0)
            );
            if (!target.isBoss && pwr.executeThreshold > 0 && target.hp / target.maxHp <= pwr.executeThreshold) {
              target.hp = 0;
            }

            if (h.range >= 150) {
              // Ranged visible projectile (arrow / fireball / bolt)
              this.projectiles.push({
                id: nextId('pr'),
                side: 'player',
                startX: h.x + 12,
                startY: h.y - 10,
                x: h.x + 12,
                y: h.y - 10,
                targetX: target.x,
                targetY: target.y - 8,
                targetId: target.id,
                progress: 0,
                flightDuration: 0.24,
                arcHeight: 22,
                angle: 0,
                speed: 440,
                damage: dmg,
                knockback: 6,
                isGunshot: h.heroId === 'nobunaga' || h.heroId === 'masamune' || h.heroId === 'goro',
              });
            } else {
              target.hp -= dmg;
              target.hitFlash = 0.16;
              this.addSlash(target.x, target.y, isCrit ? '#C81D25' : '#161616');
              this.spawnInkParticles(target.x, target.y, '#161616', 3);
              this.floatingTexts.push({
                id: nextId('ft'),
                x: target.x,
                y: target.y - 20,
                text: isCrit ? `-${dmg}!` : `-${dmg}`,
                color: isCrit ? '#C81D25' : '#161616',
                isCrit,
                life: 0.65,
                maxLife: 0.65,
              });
              if (pwr.lifesteal > 0) {
                h.hp = Math.min(h.maxHp, h.hp + dmg * pwr.lifesteal);
              }
            }

            if (pwr.lightningPct > 0) {
              const chainDmg = Math.round(h.damage * pwr.lightningPct * pwr.globalAtkMult);
              target.hp -= chainDmg;
              const secondary = enemies.find((e) => e.id !== target!.id && e.hp > 0);
              if (secondary) {
                secondary.hp -= chainDmg;
                this.addLightningArc(target.x, target.y - 10, secondary.x, secondary.y - 10);
              } else {
                this.addLightningArc(h.x + 10, h.y - 12, target.x, target.y - 10);
              }
            }

            if (pwr.taikoPct > 0 && this.attackCounter % 4 === 0) {
              const waveDmg = Math.round(h.damage * pwr.taikoPct * pwr.globalAtkMult);
              this.healHalos.push({ id: nextId('tk'), x: target.x, y: target.y, radius: 46, life: 0.35, maxLife: 0.35 });
              for (const e of enemies) {
                if (Math.hypot(e.x - target.x, e.y - target.y) <= 95) {
                  e.hp -= waveDmg;
                  e.x = Math.min(BATTLEFIELD_WIDTH - 36, e.x + 14);
                }
              }
            }
          }
        } else {
          // NEVER stop until dist <= h.range!
          // Melee Dash (ruée) when closing in on a ranged attacker!
          const isMelee = h.range < 140;
          const isDashing = isMelee && (target.range >= 140 || bestDist > 130);
          const speed = isDashing ? h.moveSpeed * 2.35 : h.moveSpeed;

          const vx = (target.x - h.x) / Math.max(1, bestDist);
          const vy = (target.y - h.y) / Math.max(1, bestDist);
          h.x = Math.max(36, Math.min(BATTLEFIELD_WIDTH - 36, h.x + vx * speed * dt));
          h.y = Math.max(135, Math.min(280, h.y + vy * speed * dt));
          h.walkPhase = (h.walkPhase ?? 0) + dt * (isDashing ? 16 : 9);

          if (isDashing && Math.random() < 0.35) {
            this.spawnInkParticles(h.x - vx * 12, h.y + 6, '#161616', 1);
          }
        }
      } else {
        const slot = SQUAD_FORMATION[hIdx % SQUAD_FORMATION.length];
        h.x += (slot.x - h.x) * Math.min(1, dt * 2.5);
        h.y += (LANE_Y[slot.lane] - h.y) * Math.min(1, dt * 2.5);
        h.walkPhase = (h.walkPhase ?? 0) + dt * 6;
      }
    }

    // === ENEMY AI (OWN attackRange + VISIBLE RANGED PROJECTILES) ===
    for (const e of enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackAnim = Math.max(0, e.attackAnim - dt * 3);
      const enemyDt = dt * (1 - pwr.enemySlowPct);
      e.attackCooldown = Math.max(0, e.attackCooldown - enemyDt);

      let target: BattlefieldUnit | null = null;
      let bestDist = Infinity;
      for (const h of heroes) {
        if (h.hp <= 0) continue;
        const d = Math.hypot(h.x - e.x, h.y - e.y);
        if (d < bestDist) {
          bestDist = d;
          target = h;
        }
      }

      if (target) {
        if (e.isBoss && e.bossSlamTimer !== undefined) {
          e.bossSlamTimer -= dt;
          if (e.bossSlamTimer <= 0) {
            e.bossSlamTimer = 5.2;
            this.telegraphs.push({
              id: nextId('tel'),
              bossId: e.id,
              x: target.x,
              y: target.y,
              radiusX: 74,
              radiusY: 40,
              damage: Math.round(e.damage * 1.85),
              elapsed: 0,
              duration: 1.2,
            });
          }
        }

        if (bestDist <= e.range) {
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 1 / Math.max(0.35, e.attackSpeed);
            e.attackAnim = 1;
            const dmg = Math.max(1, Math.round(e.damage * (1 - pwr.dmgReduction)));

            if (e.range >= 140) {
              // Ranged enemy fires visible crimson arrow/bolt!
              this.projectiles.push({
                id: nextId('epr'),
                side: 'enemy',
                startX: e.x - 10,
                startY: e.y - 10,
                x: e.x - 10,
                y: e.y - 10,
                targetX: target.x,
                targetY: target.y - 8,
                targetId: target.id,
                progress: 0,
                flightDuration: 0.32,
                arcHeight: 20,
                angle: Math.PI,
                speed: 360,
                damage: dmg,
                knockback: 4,
              });
            } else {
              target.hp -= dmg;
              target.hitFlash = 0.16;
              this.addSlash(target.x, target.y, '#C81D25');
              this.floatingTexts.push({
                id: nextId('ft'),
                x: target.x,
                y: target.y - 18,
                text: `-${dmg}`,
                color: '#C81D25',
                life: 0.55,
                maxLife: 0.55,
              });
              if (pwr.reflectPct > 0) {
                e.hp -= Math.round(dmg * pwr.reflectPct);
              }
            }
          }
        } else {
          const vx = (target.x - e.x) / Math.max(1, bestDist);
          const vy = (target.y - e.y) / Math.max(1, bestDist);
          e.x = Math.max(36, Math.min(BATTLEFIELD_WIDTH - 24, e.x + vx * e.moveSpeed * dt));
          e.y = Math.max(135, Math.min(280, e.y + vy * e.moveSpeed * dt));
          e.walkPhase = (e.walkPhase ?? 0) + dt * 7;
        }
      }
    }

    // Resolve Boss Telegraphs
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tel = this.telegraphs[i];
      tel.elapsed += dt;
      if (tel.elapsed >= tel.duration) {
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        this.spawnInkParticles(tel.x, tel.y, '#C81D25', 12);
        for (const h of heroes) {
          if (Math.hypot(h.x - tel.x, h.y - tel.y) <= tel.radiusX) {
            const dmg = Math.max(1, Math.round(tel.damage * (1 - pwr.dmgReduction)));
            h.hp -= dmg;
            h.hitFlash = 0.25;
            this.floatingTexts.push({
              id: nextId('ft'),
              x: h.x,
              y: h.y - 22,
              text: `-${dmg}`,
              color: '#C81D25',
              isCrit: true,
              life: 0.8,
              maxLife: 0.8,
            });
          }
        }
        this.telegraphs.splice(i, 1);
      }
    }

    // Update Projectiles (Player & Enemy)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.progress += dt / Math.max(0.08, pr.flightDuration);
      const t = Math.min(1, pr.progress);
      const nx = pr.startX + (pr.targetX - pr.startX) * t;
      const ny = pr.startY + (pr.targetY - pr.startY) * t - Math.sin(t * Math.PI) * pr.arcHeight;
      pr.angle = Math.atan2(ny - pr.y, nx - pr.x);
      pr.x = nx;
      pr.y = ny;

      if (pr.progress >= 1) {
        const target = this.units.find((u) => u.id === pr.targetId && u.hp > 0);
        if (target) {
          target.hp -= pr.damage;
          target.hitFlash = 0.14;
          const col = pr.side === 'player' ? '#161616' : '#C81D25';
          this.spawnInkParticles(target.x, target.y, col, 3);
          this.floatingTexts.push({
            id: nextId('ft'),
            x: target.x,
            y: target.y - 20,
            text: `-${pr.damage}`,
            color: col,
            life: 0.6,
            maxLife: 0.6,
          });
        }
        this.projectiles.splice(i, 1);
      }
    }

    // Collect Dead Enemies & Award Loot
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      if (u.hp <= 0) {
        if (u.side === 'enemy') {
          this.enemiesKilledInStage += 1;
          this.spawnInkParticles(u.x, u.y, '#C81D25', u.isBoss ? 18 : 8);

          // Seal Explosion power proc on enemy death!
          if (pwr.sealExplosionPct > 0) {
            const expDmg = Math.round(u.maxHp * Math.min(0.4, pwr.sealExplosionPct * 0.4));
            for (const other of enemies) {
              if (other.id !== u.id && other.hp > 0 && Math.hypot(other.x - u.x, other.y - u.y) <= 95) {
                other.hp -= expDmg;
              }
            }
          }

          this.decals.push({
            id: nextId('dc'),
            x: u.x,
            y: u.y + 12,
            rx: u.isBoss ? 30 : 14,
            ry: u.isBoss ? 14 : 7,
            rotation: Math.random() * Math.PI,
            color: u.isBoss ? '#C81D25' : '#161616',
            life: 2.2,
            maxLife: 2.2,
          });

          const mult = this.bonuses.vermilionLootMult * pwr.hideyoshiLootMult;
          const stageFactor = 1 + (this.stage - 1) * 0.22;
          const inkMult = this.dungeonMode === 'ink_mine' ? 5 : 1;
          const woodMult = this.dungeonMode === 'bamboo_forest' ? 5 : 1;
          const equipBoost = 1 + (this.celestialTalents.equip_loot ?? 0) * 0.35;
          const baseDrop = u.isBoss ? 0.65 : this.dungeonMode === 'bamboo_forest' ? 0.22 : 0.07;
          const xpBoost = (1 + (this.bonuses.combatXpBonusPct ?? 0)) * pwr.hideyoshiLootMult;

          callbacks.onEnemyKilled({
            pureInk: Math.round(3.5 * stageFactor * mult * inkMult * (u.isBoss ? 5 : 1) * 10) / 10,
            wood: Math.round(2.5 * stageFactor * mult * woodMult * (u.isBoss ? 4 : 1) * 10) / 10,
            seals:
              this.dungeonMode === 'boss_tower'
                ? Math.max(4, Math.round((4 + this.stage) * mult))
                : u.isBoss
                ? Math.max(2, Math.round(3 * mult))
                : Math.random() < 0.14
                ? 1
                : 0,
            runXp: Math.round((u.isBoss ? 45 : 14) * xpBoost * pwr.runXpBonusMult),
            masterXp: Math.round((u.isBoss ? 24 : 2) * xpBoost),
            equipDropChance: Math.min(0.95, baseDrop * equipBoost),
          });
          this.units.splice(i, 1);
        } else {
          // Chapelet de Résurrection: auto-revive first fallen hero per stage with 60% HP!
          if (pwr.hasResurrection && !this.resurrectionUsedInStage) {
            this.resurrectionUsedInStage = true;
            u.hp = Math.round(u.maxHp * 0.6);
            this.healHalos.push({ id: nextId('res'), x: u.x, y: u.y, radius: 34, life: 0.75, maxLife: 0.75 });
            this.floatingTexts.push({
              id: nextId('ft'),
              x: u.x,
              y: u.y - 36,
              text: '★ RÉSURRECTION !',
              color: '#B47B2B',
              isCrit: true,
              life: 1.0,
              maxLife: 1.0,
            });
          } else {
            u.hp = 0;
          }
        }
      }
    }

    // Check Stage Clear
    const livingEnemies = this.units.some((u) => u.side === 'enemy' && u.hp > 0);
    if (!livingEnemies && this.pendingSpawns.length === 0) {
      const isLegendaryBoss = this.dungeonMode === 'campaign' && this.stage % 10 === 0;
      const isMiniBoss = this.dungeonMode === 'campaign' && !isLegendaryBoss && this.stage % 5 === 0;
      const bonusSeals =
        this.dungeonMode === 'boss_tower'
          ? 4 + Math.min(8, this.stage)
          : isLegendaryBoss
          ? 8
          : isMiniBoss
          ? 3
          : 1;
      const bonusScrolls = isLegendaryBoss ? 1 : 0;
      const masterXp = isLegendaryBoss ? 120 : isMiniBoss ? 45 : 15;

      soundEngine.playPentatonicFanfare();
      callbacks.onStageCleared({
        stage: this.stage,
        isMiniBoss,
        isLegendaryBoss,
        bonusSeals,
        bonusScrolls,
        masterXp,
        dungeonMode: this.dungeonMode,
      });

      for (const u of this.units) {
        if (u.side === 'player') {
          if (u.hp <= 0) u.hp = Math.round(u.maxHp * 0.4);
          else u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.24));
        }
      }

      this.stageTransitionTimer = 0.75;
    }

    this.updateVisualFX(dt);
  }

  private updateVisualFX(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) this.decals.splice(i, 1);
    }
    for (let i = this.healHalos.length - 1; i >= 0; i--) {
      this.healHalos[i].life -= dt;
      if (this.healHalos[i].life <= 0) this.healHalos.splice(i, 1);
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) this.arcs.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 26 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  public getSnapshot(): AfkSnapshot {
    const heroes = this.units.filter((u) => u.side === 'player');
    const aliveHeroes = heroes.filter((u) => u.hp > 0);
    const totalHp = heroes.reduce((s, h) => s + Math.max(0, h.hp), 0);
    const totalMaxHp = heroes.reduce((s, h) => s + h.maxHp, 0);

    return {
      stage: this.stage,
      dungeonMode: this.dungeonMode,
      stageModifier: this.stageModifier,
      timeRemaining: this.timeRemaining,
      scrollDistance: this.scrollDistance,
      isBossStage: this.dungeonMode === 'boss_tower' || this.stage % 10 === 0,
      isMiniBossStage: this.dungeonMode === 'campaign' && this.stage % 5 === 0 && this.stage % 10 !== 0,
      squadAliveCount: aliveHeroes.length,
      squadTotalCount: heroes.length,
      gateHp: totalHp,
      gateMaxHp: Math.max(1, totalMaxHp),
      gateShield: 0,
      gateTurretCount: 0,
      portalHp: 100,
      portalMaxHp: 100,
      units: this.units.filter((u) => u.hp > 0),
      projectiles: this.projectiles,
      particles: this.particles,
      decals: this.decals,
      healHalos: this.healHalos,
      telegraphs: this.telegraphs,
      arcs: this.arcs,
      slashes: this.slashes,
      floatingTexts: this.floatingTexts,
      shakeIntensity: this.shakeIntensity,
      laneThreats: [false, false, false],
      dragonStrokeTimer: this.dragonStrokeTimer,
      stormTimer: 0,
      waveCleared: this.stageTransitionTimer > 0,
      gateDestroyed: this.squadDefeated,
      waveProgressPct:
        this.totalStageEnemies > 0
          ? Math.min(100, Math.round((this.enemiesKilledInStage / this.totalStageEnemies) * 100))
          : 100,
      enemiesRemaining:
        this.pendingSpawns.length + this.units.filter((u) => u.side === 'enemy' && u.hp > 0).length,
    };
  }
}

export { BATTLEFIELD_HEIGHT, BATTLEFIELD_WIDTH };
