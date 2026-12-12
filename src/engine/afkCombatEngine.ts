import { soundEngine } from '../audio/soundEngine';
import { getHeroEffectiveStats, getPowerRankValue, HEROES } from '../data/heroesData';
import {
  BattlefieldUnit,
  BossTelegraph,
  CombatSnapshot,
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
} from '../types/game';
import { BATTLEFIELD_HEIGHT, BATTLEFIELD_WIDTH, LANE_Y } from './combatEngine';

export interface AfkStepCallbacks {
  onEnemyKilled: (rewards: { pureInk: number; wood: number; seals: number; runXp: number; masterXp: number }) => void;
  onStageCleared: (info: {
    stage: number;
    isMiniBoss: boolean;
    isLegendaryBoss: boolean;
    bonusSeals: number;
    bonusScrolls: number;
    masterXp: number;
  }) => void;
  onSquadDefeated: () => void;
}

export interface AfkSnapshot extends CombatSnapshot {
  stage: number;
  scrollDistance: number;
  isBossStage: boolean;
  isMiniBossStage: boolean;
  squadAliveCount: number;
  squadTotalCount: number;
}

let uid = 1;
const nextId = (p: string) => `${p}_${uid++}`;

const SQUAD_FORMATION: { x: number; lane: LaneIndex }[] = [
  { x: 215, lane: 1 }, // Vanguard center
  { x: 185, lane: 0 }, // Front top
  { x: 185, lane: 2 }, // Front bottom
  { x: 130, lane: 0 }, // Back top
  { x: 130, lane: 2 }, // Back bottom
];

export class AfkSquadSimulation {
  private stage: number;
  private squadIds: HeroId[];
  private ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>;
  private bonuses: SanctuaryBonuses;
  private powers: (EquippedPower | null)[];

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

  constructor(
    startStage: number,
    squadIds: HeroId[],
    ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>,
    bonuses: SanctuaryBonuses,
    powers: (EquippedPower | null)[]
  ) {
    this.stage = Math.max(1, startStage);
    this.squadIds = squadIds.length > 0 ? squadIds : ['kenta'];
    this.ownedHeroes = ownedHeroes;
    this.bonuses = bonuses;
    this.powers = powers;

    this.spawnSquad();
    this.loadStage(this.stage);
  }

  public updateContext(
    ownedHeroes: Partial<Record<HeroId, OwnedHeroState>>,
    bonuses: SanctuaryBonuses,
    powers: (EquippedPower | null)[]
  ) {
    this.ownedHeroes = ownedHeroes;
    this.bonuses = bonuses;
    this.powers = powers;
  }

  private getPowerTotals() {
    let lightningPct = 0;
    let critChance = 0.08;
    let taikoPct = 0;
    let healPctPerSec = 0;
    let skillMult = 1;
    let dmgReduction = 0;
    let lifesteal = 0;
    let atkSpeedMult = 1;

    for (const slot of this.powers) {
      if (!slot) continue;
      const val = getPowerRankValue(slot.powerId, slot.rank);
      switch (slot.powerId) {
        case 'lightning_blade':
          lightningPct += val / 100;
          break;
        case 'crit_mastery':
          critChance += val / 100;
          break;
        case 'taiko_shockwave':
          taikoPct += val / 100;
          break;
        case 'pure_water_heal':
          healPctPerSec += val / 100;
          break;
        case 'signature_awakening':
          skillMult += val / 100;
          break;
        case 'ink_armor':
          dmgReduction += val / 100;
          break;
        case 'vermilion_petals':
          lifesteal += val / 100;
          break;
        case 'cutting_wind':
          atkSpeedMult += val / 100;
          break;
      }
    }

    // Oda Nobunaga global +20% ATK aura if in squad
    const hasNobunaga = this.squadIds.includes('nobunaga');

    return {
      lightningPct,
      critChance: Math.min(0.85, critChance),
      taikoPct,
      healPctPerSec,
      skillMult,
      dmgReduction: Math.min(0.65, dmgReduction),
      lifesteal: Math.min(0.45, lifesteal),
      atkSpeedMult,
      nobunagaAtkMult: hasNobunaga ? 1.2 : 1,
    };
  }

  private spawnSquad() {
    this.units = this.units.filter((u) => u.side === 'enemy');
    const hpBonus = this.bonuses.globalUnitHpBonusPct;
    const atkBonus = this.bonuses.meleeDamageBonusPct;

    // Sort melee/tank toward front slots, ranged toward back slots
    const sorted = [...this.squadIds].sort((a, b) => HEROES[a].range - HEROES[b].range);

    sorted.forEach((heroId, idx) => {
      const def = HEROES[heroId];
      const stats = getHeroEffectiveStats(heroId, this.ownedHeroes[heroId], hpBonus, atkBonus);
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
        attackSpeed: stats.attackSpeed,
        attackCooldown: 0.2 + idx * 0.08,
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

    const isLegendaryBoss = stageNum % 10 === 0;
    const isMiniBoss = !isLegendaryBoss && stageNum % 5 === 0;

    const count = isLegendaryBoss ? 5 : isMiniBoss ? 6 : Math.min(10, 4 + Math.floor(stageNum / 3));
    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      if (roll < 0.35) {
        this.pendingSpawns.push({
          archetype: 'oni_grunt',
          name: 'Oni Éclaireur',
          kanji: '鬼',
          delay: 0.35 + i * 0.65,
          isBoss: false,
          hpMult: 1,
          atkMult: 1,
          range: 48,
          speed: 62,
          radius: 17,
        });
      } else if (roll < 0.6) {
        this.pendingSpawns.push({
          archetype: 'ink_specter',
          name: "Spectre d'Encre",
          kanji: '霊',
          delay: 0.35 + i * 0.65,
          isBoss: false,
          hpMult: 0.85,
          atkMult: 1.15,
          range: 64,
          speed: 78,
          radius: 16,
        });
      } else if (roll < 0.82) {
        this.pendingSpawns.push({
          archetype: 'crimson_archer',
          name: 'Archer Vermillon',
          kanji: '射',
          delay: 0.45 + i * 0.7,
          isBoss: false,
          hpMult: 0.78,
          atkMult: 1.1,
          range: 205,
          speed: 55,
          radius: 16,
        });
      } else {
        this.pendingSpawns.push({
          archetype: 'oni_brute',
          name: 'Brute Oni',
          kanji: '剛',
          delay: 0.5 + i * 0.75,
          isBoss: false,
          hpMult: 1.75,
          atkMult: 1.2,
          range: 54,
          speed: 44,
          radius: 22,
        });
      }
    }

    if (isMiniBoss) {
      this.pendingSpawns.push({
        archetype: 'oni_miniboss',
        name: `Mini-Boss Oni (P.${stageNum})`,
        kanji: '魔',
        delay: 1.4,
        isBoss: true,
        hpMult: 4.5,
        atkMult: 1.8,
        range: 66,
        speed: 40,
        radius: 28,
      });
      soundEngine.playBossRoar();
    } else if (isLegendaryBoss) {
      this.pendingSpawns.push({
        archetype: 'oni_warlord',
        name: `Seigneur Oni (P.${stageNum})`,
        kanji: '王',
        delay: 1.6,
        isBoss: true,
        hpMult: 8.5,
        atkMult: 2.3,
        range: 76,
        speed: 36,
        radius: 34,
      });
      soundEngine.playBossRoar();
    }

    this.totalStageEnemies = this.pendingSpawns.length;
  }

  private spawnEnemyFromQueue(item: AfkSquadSimulation['pendingSpawns'][number]) {
    const lane = (item.isBoss ? 1 : Math.floor(Math.random() * 3)) as LaneIndex;
    const hpScale = Math.pow(1.16, this.stage - 1);
    const atkScale = Math.pow(1.12, this.stage - 1);
    const hp = Math.round(95 * hpScale * item.hpMult);
    const dmg = Math.round(12 * atkScale * item.atkMult);

    this.units.push({
      id: nextId('enemy'),
      side: 'enemy',
      enemyArchetype: item.archetype,
      name: item.name,
      kanji: item.kanji,
      x: BATTLEFIELD_WIDTH - 24 + Math.random() * 26,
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
      moveSpeed: item.speed,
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
    const pwr = this.getPowerTotals();
    const avgAtk =
      this.units
        .filter((u) => u.side === 'player')
        .reduce((s, u) => s + u.damage, 0) / Math.max(1, this.squadIds.length);
    const dragonDmg = Math.round(avgAtk * 5.2 * pwr.skillMult);

    for (const e of this.units) {
      if (e.side === 'enemy' && e.hp > 0) {
        e.hp -= dragonDmg;
        e.hitFlash = 0.25;
        e.x = Math.min(BATTLEFIELD_WIDTH - 40, e.x + 30);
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
        life: 0.42 + Math.random() * 0.25,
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

  private castHeroSignatureSkill(hero: BattlefieldUnit, enemies: BattlefieldUnit[], pwr: ReturnType<AfkSquadSimulation['getPowerTotals']>) {
    if (!hero.heroId || enemies.length === 0) return;
    hero.skillEnergy = 0;
    hero.skillAnim = 0.55;
    hero.attackAnim = 0.35;
    soundEngine.playSuzuMerge(2);

    const baseSkillDmg = hero.damage * pwr.nobunagaAtkMult * pwr.skillMult;

    // Show floating signature skill banner above hero
    this.floatingTexts.push({
      id: nextId('ft'),
      x: hero.x,
      y: hero.y - 46,
      text: `★ ${hero.skillName}`,
      color: HEROES[hero.heroId].colorAccent,
      isCrit: true,
      life: 1.05,
      maxLife: 1.05,
    });

    const hitEnemy = (target: BattlefieldUnit, mult: number, kb = 12, color = '#C81D25') => {
      const dmg = Math.round(baseSkillDmg * mult);
      target.hp -= dmg;
      target.hitFlash = 0.2;
      target.x = Math.min(BATTLEFIELD_WIDTH - 36, target.x + (target.isBoss ? kb * 0.3 : kb));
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

    const sortedByDist = [...enemies].sort(
      (a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)
    );

    switch (hero.heroId) {
      case 'kojiro': {
        // Tsubame Gaeshi: triple wide crescent slash hitting all enemies in front
        this.shakeIntensity = Math.max(this.shakeIntensity, 5);
        for (const e of sortedByDist.slice(0, 5)) {
          hitEnemy(e, 3.6, 22, '#C81D25');
          this.addSlash(e.x, e.y - 8, '#161616', -0.4);
          this.addSlash(e.x, e.y + 8, '#C81D25', 0.4);
        }
        break;
      }
      case 'musashi': {
        // Niten Ichi-ryū: 5-hit critical dual katana flurry + lifesteal
        this.shakeIntensity = Math.max(this.shakeIntensity, 5);
        for (let i = 0; i < 5; i++) {
          const target = sortedByDist[i % Math.min(3, sortedByDist.length)];
          if (target) {
            hitEnemy(target, 1.05, 10, i % 2 === 0 ? '#161616' : '#C81D25');
            hero.hp = Math.min(hero.maxHp, hero.hp + baseSkillDmg * 0.15);
          }
        }
        break;
      }
      case 'nobunaga': {
        // Salve de Nagashino: vermilion arquebus barrage across the battlefield
        this.shakeIntensity = Math.max(this.shakeIntensity, 6.5);
        for (const e of enemies) {
          hitEnemy(e, 2.9, 18, '#C81D25');
          this.addLightningArc(hero.x + 16, hero.y - 12, e.x, e.y);
        }
        break;
      }
      case 'benkei':
      case 'seimei': {
        // Squad heal + AoE strike
        const allies = this.units.filter((u) => u.side === 'player' && u.hp > 0);
        for (const a of allies) {
          const heal = Math.round(a.maxHp * (hero.heroId === 'benkei' ? 0.26 : 0.16));
          a.hp = Math.min(a.maxHp, a.hp + heal);
          this.healHalos.push({
            id: nextId('hl'),
            x: a.x,
            y: a.y,
            radius: 26,
            life: 0.65,
            maxLife: 0.65,
          });
        }
        for (const e of sortedByDist.slice(0, hero.heroId === 'seimei' ? 4 : 3)) {
          hitEnemy(e, hero.heroId === 'seimei' ? 2.2 : 1.6, 20, '#B47B2B');
        }
        break;
      }
      case 'kaze':
      case 'tomoe': {
        // Piercing wind / golden arrow across all enemies
        for (const e of sortedByDist.slice(0, 5)) {
          hitEnemy(e, hero.heroId === 'tomoe' ? 2.8 : 2.3, 28, '#B47B2B');
        }
        break;
      }
      case 'hanzo':
      case 'jiro': {
        for (const e of sortedByDist.slice(0, hero.heroId === 'hanzo' ? 4 : 3)) {
          hitEnemy(e, hero.heroId === 'hanzo' ? 2.6 : 1.9, 8, '#2E4A62');
        }
        break;
      }
      default: {
        // Kenta, Hana, Taro
        for (const e of sortedByDist.slice(0, 3)) {
          hitEnemy(e, 2.1, 18, '#161616');
        }
        if (hero.heroId === 'taro') {
          hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.2);
        }
        break;
      }
    }
  }

  public step(dt: number, callbacks: AfkStepCallbacks) {
    if (this.squadDefeated) return;

    const pwr = this.getPowerTotals();
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 18);
    if (this.dragonStrokeTimer > 0) this.dragonStrokeTimer = Math.max(0, this.dragonStrokeTimer - dt);

    // Stage transition marching
    if (this.stageTransitionTimer > 0) {
      this.stageTransitionTimer -= dt;
      this.scrollDistance += dt * 110;
      for (const u of this.units) {
        if (u.side === 'player') {
          u.walkPhase = (u.walkPhase ?? 0) + dt * 9;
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

    // Passive squad healing from Pure Water power
    if (pwr.healPctPerSec > 0) {
      for (const h of heroes) {
        if (h.hp < h.maxHp) {
          h.hp = Math.min(h.maxHp, h.hp + h.maxHp * pwr.healPctPerSec * dt);
        }
      }
    }

    // Scroll lightly while marching toward far enemies
    const nearestEnemyX = enemies.length > 0 ? Math.min(...enemies.map((e) => e.x)) : BATTLEFIELD_WIDTH;
    const leadHeroX = Math.max(...heroes.map((h) => h.x));
    if (nearestEnemyX - leadHeroX > 140) {
      this.scrollDistance += dt * 48;
    }

    // Update Hero AI (100% AFK)
    for (let hIdx = 0; hIdx < heroes.length; hIdx++) {
      const h = heroes[hIdx];
      h.hitFlash = Math.max(0, h.hitFlash - dt);
      h.attackAnim = Math.max(0, h.attackAnim - dt * 3);
      h.skillAnim = Math.max(0, (h.skillAnim ?? 0) - dt);
      h.attackCooldown = Math.max(0, h.attackCooldown - dt * pwr.atkSpeedMult);
      h.skillEnergy = Math.min(
        h.skillMaxEnergy ?? 6,
        (h.skillEnergy ?? 0) + dt * pwr.skillMult
      );

      // Find nearest living enemy
      let target: BattlefieldUnit | null = null;
      let bestDist = Infinity;
      for (const e of enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - h.x, (e.y - h.y) * 0.65);
        if (d < bestDist) {
          bestDist = d;
          target = e;
        }
      }

      if (target) {
        if (bestDist <= h.range) {
          // Cast Signature Skill automatically when full!
          if ((h.skillEnergy ?? 0) >= (h.skillMaxEnergy ?? 6)) {
            this.castHeroSignatureSkill(h, enemies, pwr);
          } else if (h.attackCooldown <= 0) {
            h.attackCooldown = 1 / Math.max(0.4, h.attackSpeed);
            h.attackAnim = 1;
            this.attackCounter += 1;

            const isCrit = Math.random() < pwr.critChance;
            const dmg = Math.round(h.damage * pwr.nobunagaAtkMult * (isCrit ? 2.0 : 1.0));

            if (h.range >= 180) {
              // Ranged projectile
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
                arcHeight: 24,
                angle: 0,
                speed: 420,
                damage: dmg,
                knockback: 6,
              });
            } else {
              // Melee strike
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

            // Lightning Blade AFK power proc
            if (pwr.lightningPct > 0) {
              const chainDmg = Math.round(h.damage * pwr.lightningPct);
              target.hp -= chainDmg;
              const secondary = enemies.find((e) => e.id !== target!.id && e.hp > 0);
              if (secondary) {
                secondary.hp -= chainDmg;
                this.addLightningArc(target.x, target.y - 10, secondary.x, secondary.y - 10);
              } else {
                this.addLightningArc(h.x + 10, h.y - 12, target.x, target.y - 10);
              }
            }

            // Taiko Shockwave AFK power proc every 4 attacks
            if (pwr.taikoPct > 0 && this.attackCounter % 4 === 0) {
              const waveDmg = Math.round(h.damage * pwr.taikoPct);
              this.healHalos.push({
                id: nextId('tk'),
                x: target.x,
                y: target.y,
                radius: 46,
                life: 0.35,
                maxLife: 0.35,
              });
              for (const e of enemies) {
                if (Math.hypot(e.x - target.x, e.y - target.y) <= 95) {
                  e.hp -= waveDmg;
                  e.x = Math.min(BATTLEFIELD_WIDTH - 36, e.x + 14);
                }
              }
            }
          }
        } else {
          // March smoothly toward combat line (keep formation tidy in left/mid screen)
          const targetX = Math.min(BATTLEFIELD_WIDTH * 0.54, target.x - h.range * 0.78);
          if (h.x < targetX) {
            h.x += h.moveSpeed * dt;
            h.walkPhase = (h.walkPhase ?? 0) + dt * 8;
          }
          // Subtle vertical tracking toward target
          const dy = target.y - h.y;
          if (Math.abs(dy) > 12) {
            h.y += Math.sign(dy) * Math.min(Math.abs(dy), h.moveSpeed * 0.45 * dt);
          }
        }
      } else {
        // Drift back to tidy formation while waiting for next spawn
        const slot = SQUAD_FORMATION[hIdx % SQUAD_FORMATION.length];
        h.x += (slot.x - h.x) * Math.min(1, dt * 2.5);
        h.y += (LANE_Y[slot.lane] - h.y) * Math.min(1, dt * 2.5);
        h.walkPhase = (h.walkPhase ?? 0) + dt * 6;
      }
    }

    // Update Enemy AI
    for (const e of enemies) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.attackAnim = Math.max(0, e.attackAnim - dt * 3);
      e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      let target: BattlefieldUnit | null = null;
      let bestDist = Infinity;
      for (const h of heroes) {
        if (h.hp <= 0) continue;
        const d = Math.hypot(h.x - e.x, (h.y - e.y) * 0.65);
        if (d < bestDist) {
          bestDist = d;
          target = h;
        }
      }

      if (target) {
        if (e.isBoss && e.bossSlamTimer !== undefined) {
          e.bossSlamTimer -= dt;
          if (e.bossSlamTimer <= 0) {
            e.bossSlamTimer = 5.5;
            this.telegraphs.push({
              id: nextId('tel'),
              bossId: e.id,
              x: target.x,
              y: target.y,
              radiusX: 75,
              radiusY: 42,
              damage: Math.round(e.damage * 1.9),
              elapsed: 0,
              duration: 1.25,
            });
          }
        }

        if (bestDist <= e.range) {
          if (e.attackCooldown <= 0) {
            e.attackCooldown = 1 / Math.max(0.35, e.attackSpeed);
            e.attackAnim = 1;
            const dmg = Math.max(1, Math.round(e.damage * (1 - pwr.dmgReduction)));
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
          }
        } else {
          e.x -= e.moveSpeed * dt;
          e.walkPhase = (e.walkPhase ?? 0) + dt * 7;
          const dy = target.y - e.y;
          if (Math.abs(dy) > 10) {
            e.y += Math.sign(dy) * Math.min(Math.abs(dy), e.moveSpeed * 0.4 * dt);
          }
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

    // Update Projectiles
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
          this.spawnInkParticles(target.x, target.y, '#161616', 3);
          this.floatingTexts.push({
            id: nextId('ft'),
            x: target.x,
            y: target.y - 20,
            text: `-${pr.damage}`,
            color: '#161616',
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
          const mult = this.bonuses.vermilionLootMult;
          const stageFactor = 1 + (this.stage - 1) * 0.22;
          callbacks.onEnemyKilled({
            pureInk: Math.round(3.5 * stageFactor * mult * (u.isBoss ? 5 : 1) * 10) / 10,
            wood: Math.round(2.5 * stageFactor * mult * (u.isBoss ? 4 : 1) * 10) / 10,
            seals: u.isBoss ? Math.max(2, Math.round(3 * mult)) : Math.random() < 0.14 ? 1 : 0,
            runXp: u.isBoss ? 45 : 14,
            masterXp: u.isBoss ? 30 : 3,
          });
          this.units.splice(i, 1);
        } else {
          // Fallen hero stays dead until next stage clear (or defeat if all fall)
          u.hp = 0;
        }
      }
    }

    // Check Stage Clear
    const livingEnemies = this.units.some((u) => u.side === 'enemy' && u.hp > 0);
    if (!livingEnemies && this.pendingSpawns.length === 0) {
      const isLegendaryBoss = this.stage % 10 === 0;
      const isMiniBoss = !isLegendaryBoss && this.stage % 5 === 0;
      const bonusSeals = isLegendaryBoss ? 8 : isMiniBoss ? 3 : 1;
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
      });

      // Heal survivors + revive fallen allies at 35% HP for next stage
      for (const u of this.units) {
        if (u.side === 'player') {
          if (u.hp <= 0) u.hp = Math.round(u.maxHp * 0.35);
          else u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.22));
        }
      }

      this.stageTransitionTimer = 0.85;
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
      scrollDistance: this.scrollDistance,
      isBossStage: this.stage % 10 === 0,
      isMiniBossStage: this.stage % 5 === 0 && this.stage % 10 !== 0,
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
