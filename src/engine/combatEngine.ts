import { soundEngine } from '../audio/soundEngine';
import { ACTS, BLESSINGS, CARDS, ENEMIES } from '../data/gameData';
import {
  BattlefieldUnit,
  BossTelegraph,
  CombatSnapshot,
  FloatingDamage,
  HealHalo,
  InkDecal,
  InkParticle,
  InkProjectile,
  LaneIndex,
  LightningArc,
  OfudaCard,
  Resources,
  SanctuaryBonuses,
  SlashEffect,
} from '../types/game';
import { getEffectiveUnitStats } from './synergyEngine';

export const BATTLEFIELD_WIDTH = 760;
export const BATTLEFIELD_HEIGHT = 340;
export const GATE_X = 94;
export const PORTAL_X = 666;
export const LANE_Y: [number, number, number] = [138, 212, 286];
export const BASE_Y = LANE_Y[1];

interface SpawnQueueItem {
  enemyId: string;
  remaining: number;
  interval: number;
  timer: number;
}

export interface CombatCallbacks {
  onEnemyKilled: (rewards: { ink: number; pureInk: number; wood: number; seals: number }) => void;
  onWaveCleared: () => void;
  onGateDestroyed: () => void;
}

export class CombatSimulation {
  public gateHp: number;
  public gateMaxHp: number;
  public gateShield = 0;
  public portalHp: number;
  public portalMaxHp: number;
  public units: BattlefieldUnit[] = [];
  public projectiles: InkProjectile[] = [];
  public particles: InkParticle[] = [];
  public decals: InkDecal[] = [];
  public healHalos: HealHalo[] = [];
  public telegraphs: BossTelegraph[] = [];
  public arcs: LightningArc[] = [];
  public slashes: SlashEffect[] = [];
  public floatingTexts: FloatingDamage[] = [];
  public shakeIntensity = 0;
  public dragonStrokeTimer = 0;
  public stormTimer = 0;
  public waveCleared = false;
  public gateDestroyed = false;

  private spawnQueue: SpawnQueueItem[] = [];
  private totalEnemiesInWave = 0;
  private enemiesDefeatedInWave = 0;
  private uidCounter = 1;
  private enemyLaneCursor = 0;
  private activeBlessings: string[] = [];
  private sanctuaryBonuses: SanctuaryBonuses;
  private cardRanks: Record<string, number>;
  private lastHitSoundAt = 0;
  private turretCooldown = 0.8;

  constructor(
    actId: number,
    waveIndex: number,
    sanctuaryBonuses: SanctuaryBonuses,
    cardRanks: Record<string, number>,
    activeBlessings: string[],
    carryGateHp?: number
  ) {
    this.sanctuaryBonuses = sanctuaryBonuses;
    this.cardRanks = cardRanks;
    this.activeBlessings = activeBlessings;
    this.gateMaxHp = 500 + sanctuaryBonuses.sanctuaryGateHpBonus;
    this.gateHp = carryGateHp !== undefined ? Math.min(this.gateMaxHp, carryGateHp) : this.gateMaxHp;
    this.portalMaxHp = 100;
    this.portalHp = 100;
    this.loadWave(actId, waveIndex);
  }

  public updateContext(
    sanctuaryBonuses: SanctuaryBonuses,
    cardRanks: Record<string, number>,
    activeBlessings: string[]
  ) {
    this.sanctuaryBonuses = sanctuaryBonuses;
    this.cardRanks = cardRanks;
    this.activeBlessings = activeBlessings;
  }

  public triggerShake(amount: number) {
    this.shakeIntensity = Math.min(14, Math.max(this.shakeIntensity, amount));
  }

  public healGate(fraction: number) {
    const heal = Math.round(this.gateMaxHp * fraction);
    this.gateHp = Math.min(this.gateMaxHp, this.gateHp + heal);
    this.spawnFloatingText(GATE_X + 20, BASE_Y - 70, `+${heal}`, '#B47B2B', false);
    this.healHalos.push({
      id: `hh_${this.uidCounter++}`,
      x: GATE_X + 8,
      y: BASE_Y,
      radius: 52,
      life: 0.65,
      maxLife: 0.65,
    });
  }

  public applyGateBarrier() {
    this.gateShield += 180;
    this.gateHp = Math.min(this.gateMaxHp, this.gateHp + 60);
    this.spawnFloatingText(GATE_X + 20, BASE_Y - 82, '+180 Bouclier', '#B47B2B', true);
    this.spawnInkParticles(GATE_X + 18, BASE_Y - 25, '#161616', 14);
    soundEngine.playBrushAndTaiko();
  }

  public loadWave(actId: number, waveIndex: number) {
    const act = ACTS.find((a) => a.id === actId) ?? ACTS[0];
    const wave = act.waves[waveIndex] ?? act.waves[0];

    this.waveCleared = false;
    this.projectiles = [];
    this.telegraphs = [];
    this.units = this.units.filter((u) => u.side === 'player' && u.hp > 0);
    for (const u of this.units) {
      if (u.role !== 'barricade') {
        u.x = Math.min(u.x, GATE_X + 140);
        u.y = LANE_Y[u.lane] + u.laneOffset;
      }
    }

    // Fast wave spawns so action engages in under 2 seconds!
    this.spawnQueue = wave.spawns.map((s, idx) => ({
      enemyId: s.enemyId,
      remaining: s.count,
      interval: Math.max(1.0, s.interval * 0.85),
      timer: idx * 0.45 + 0.15,
    }));

    this.totalEnemiesInWave = wave.spawns.reduce((acc, s) => acc + s.count, 0);
    this.enemiesDefeatedInWave = 0;
    this.portalMaxHp = this.totalEnemiesInWave;
    this.portalHp = this.totalEnemiesInWave;
  }

  public spawnPlayerUnit(ofuda: OfudaCard, lane: LaneIndex = 1) {
    const card = CARDS[ofuda.cardId];
    if (!card || card.kind !== 'unit') return;

    const stats = getEffectiveUnitStats(
      ofuda,
      this.sanctuaryBonuses,
      this.cardRanks,
      this.activeBlessings
    );

    const laneOffset = (Math.random() - 0.5) * 16;
    const startX = card.backlineDash ? GATE_X + 110 : GATE_X + 44;
    const startY = LANE_Y[lane] + laneOffset;
    // Slightly faster movement across tightened scroll so engagement takes <2s
    const tunedMoveSpeed = Math.round(stats.moveSpeed * 1.32);
    const tunedRange = card.range && card.range > 90 ? Math.round(stats.range * 0.82) : stats.range;

    this.units.push({
      id: `p_${this.uidCounter++}`,
      cardId: card.id,
      side: 'player',
      name: card.name,
      kanji: card.kanji,
      x: startX,
      y: startY,
      lane,
      laneOffset,
      hp: stats.hp,
      maxHp: stats.hp,
      damage: stats.damage,
      attackSpeed: stats.attackSpeed,
      attackCooldown: 0.12,
      range: tunedRange,
      moveSpeed: tunedMoveSpeed,
      radius: card.role === 'dragon' ? 26 : card.rank >= 3 ? 20 : card.rank === 2 ? 17 : 14,
      role: card.role,
      glyphElement: stats.glyphElement,
      chainTargets: stats.chainTargets,
      knockback: Math.max(stats.knockback, card.rank >= 3 ? 16 : 6),
      armor: stats.armor,
      splashRadius: stats.splashRadius,
      healAmount: stats.healAmount,
      lifesteal: stats.lifesteal,
      critChance: stats.critChance,
      dodgeChance: stats.dodgeChance,
      chargeReady: Boolean(stats.chargeImpact > 0),
      chargeImpact: stats.chargeImpact,
      summonTimer: card.role === 'summoner' ? 2.6 : undefined,
      hitFlash: 0,
      attackAnim: 0,
    });

    this.spawnInkParticles(startX, startY, '#161616', 7);
  }

  public spawnBarricade() {
    // Erect bamboo barricades across all 3 lanes!
    for (const lane of [0, 1, 2] as LaneIndex[]) {
      const bx = GATE_X + 165;
      const by = LANE_Y[lane];
      this.units.push({
        id: `p_${this.uidCounter++}`,
        cardId: 'bamboo_barricade',
        side: 'player',
        name: 'Mur de Bambou',
        kanji: '柵',
        x: bx,
        y: by,
        lane,
        laneOffset: 0,
        hp: 290,
        maxHp: 290,
        damage: 5,
        attackSpeed: 0.6,
        attackCooldown: 0.4,
        range: 38,
        moveSpeed: 0,
        radius: 19,
        role: 'barricade',
        armor: 9,
        hitFlash: 0,
        attackAnim: 0,
      });
      this.spawnInkParticles(bx, by, '#161616', 8);
    }
    soundEngine.playBrushAndTaiko();
  }

  public triggerCalligraphySlash(damage = 125) {
    const enemies = this.units.filter((u) => u.side === 'enemy' && u.hp > 0);
    for (const e of enemies) {
      this.applyDamage(e, damage, 24, true, false);
      this.slashes.push({
        id: `sl_${this.uidCounter++}`,
        x: e.x,
        y: e.y - 6,
        angle: -0.25,
        color: '#161616',
        life: 0.26,
        maxLife: 0.26,
      });
    }
    this.triggerShake(7);
    soundEngine.playBrushAndTaiko();
  }

  public triggerInkStorm(damage = 90) {
    this.stormTimer = 6.0;
    const enemies = this.units.filter((u) => u.side === 'enemy' && u.hp > 0);
    for (const e of enemies) {
      e.slowTimer = 6.0;
      this.applyDamage(e, damage, 14, false, false);
      this.spawnInkParticles(e.x, e.y - 20, '#161616', 9);
    }
    for (let i = 0; i < 32; i++) {
      this.particles.push({
        id: `pt_${this.uidCounter++}`,
        x: 130 + Math.random() * 520,
        y: 50 + Math.random() * 240,
        vx: -25,
        vy: 150 + Math.random() * 70,
        radius: 3 + Math.random() * 3,
        life: 0.5,
        maxLife: 0.5,
        color: '#161616',
      });
    }
    this.triggerShake(6);
    soundEngine.playBrushAndTaiko();
  }

  public triggerDragonStroke() {
    this.dragonStrokeTimer = 1.15;
    const enemies = this.units.filter((u) => u.side === 'enemy' && u.hp > 0);
    for (const e of enemies) {
      this.applyDamage(e, 260, 52, true, false);
      this.spawnInkParticles(e.x, e.y - 18, '#C81D25', 14);
      this.spawnDecal(e.x, e.y + 8, '#C81D25', 18);
    }
    for (let i = 0; i < 40; i++) {
      this.particles.push({
        id: `pt_${this.uidCounter++}`,
        x: 100 + (i / 40) * 560,
        y: 160 + Math.sin(i * 0.4) * 65,
        vx: 85 + Math.random() * 75,
        vy: (Math.random() - 0.5) * 90,
        radius: 3 + Math.random() * 6,
        life: 0.65,
        maxLife: 0.65,
        color: i % 3 === 0 ? '#C81D25' : '#161616',
      });
    }
    this.triggerShake(11);
    soundEngine.playDragonStroke();
  }

  private spawnEnemy(enemyId: string) {
    const def = ENEMIES[enemyId];
    if (!def) return;

    // Distribute enemies cleanly across all 3 lanes; Boss takes center lane
    const laneOrder: LaneIndex[] = [1, 0, 2];
    const lane: LaneIndex = def.isBoss
      ? 1
      : laneOrder[this.enemyLaneCursor++ % laneOrder.length];
    const laneOffset = def.isBoss ? 0 : (Math.random() - 0.5) * 16;
    const startX = PORTAL_X - 44;
    const startY = LANE_Y[lane] + laneOffset;

    this.units.push({
      id: `e_${this.uidCounter++}`,
      cardId: enemyId,
      side: 'enemy',
      name: def.name,
      kanji: def.kanji,
      x: startX,
      y: startY,
      lane,
      laneOffset,
      hp: def.hp,
      maxHp: def.hp,
      damage: def.damage,
      attackSpeed: def.attackSpeed,
      attackCooldown: 0.2,
      range: def.range > 90 ? Math.round(def.range * 0.82) : def.range,
      moveSpeed: Math.round(def.moveSpeed * 1.28),
      radius: def.radius,
      isBoss: def.isBoss,
      bossSlamTimer: def.isBoss ? 3.2 : undefined,
      hitFlash: 0,
      attackAnim: 0,
      rewardInk: def.rewardInk,
      rewardPureInk: def.rewardPureInk,
      rewardWood: def.rewardWood,
      rewardSeals: def.rewardSeals,
    });

    this.spawnInkParticles(startX, startY, '#C81D25', def.isBoss ? 18 : 6);
    if (def.isBoss) {
      this.triggerShake(8);
      soundEngine.playBossRoar();
    }
  }

  private createProjectile(
    side: 'player' | 'enemy',
    startX: number,
    startY: number,
    target: BattlefieldUnit,
    speed: number,
    damage: number,
    knockback: number,
    glyphElement?: BattlefieldUnit['glyphElement'],
    isGunshot = false
  ) {
    const dist = Math.max(40, Math.hypot(target.x - startX, target.y - startY));
    const flightDuration = dist / speed;
    const arcHeight = isGunshot ? 4 : Math.min(54, Math.max(18, dist * 0.22));
    this.projectiles.push({
      id: `pr_${this.uidCounter++}`,
      side,
      startX,
      startY,
      x: startX,
      y: startY,
      targetX: target.x,
      targetY: target.y,
      targetId: target.id,
      progress: 0,
      flightDuration,
      arcHeight,
      angle: side === 'player' ? -0.35 : Math.PI + 0.35,
      speed,
      damage,
      knockback,
      glyphElement,
      isGunshot,
    });
  }

  private spawnDecal(x: number, y: number, color: string, size = 14) {
    if (this.decals.length > 36) {
      this.decals.shift();
    }
    this.decals.push({
      id: `dc_${this.uidCounter++}`,
      x,
      y,
      rx: size * (0.85 + Math.random() * 0.4),
      ry: size * (0.35 + Math.random() * 0.2),
      rotation: (Math.random() - 0.5) * 0.7,
      color,
      life: 6.5,
      maxLife: 6.5,
    });
  }

  private spawnInkParticles(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 28 + Math.random() * 95;
      this.particles.push({
        id: `pt_${this.uidCounter++}`,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 14,
        radius: 2 + Math.random() * 4.5,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, isCrit = false) {
    if (this.floatingTexts.length > 35) return;
    this.floatingTexts.push({
      id: `ft_${this.uidCounter++}`,
      x: x + (Math.random() - 0.5) * 14,
      y: y - 16,
      text,
      color,
      isCrit,
      life: 0.75,
      maxLife: 0.75,
    });
  }

  private getBlessingBonus(type: string): number {
    let total = 0;
    for (const id of this.activeBlessings) {
      const b = BLESSINGS.find((x) => x.id === id);
      if (b && b.effectType === type) total += b.value;
    }
    return total;
  }

  public step(dt: number, callbacks: CombatCallbacks) {
    if (this.waveCleared || this.gateDestroyed) return;

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 26);
    }

    for (const q of this.spawnQueue) {
      if (q.remaining > 0) {
        q.timer -= dt;
        if (q.timer <= 0) {
          this.spawnEnemy(q.enemyId);
          q.remaining -= 1;
          q.timer = q.interval;
        }
      }
    }

    const bossDmgMult = 1 + this.getBlessingBonus('boss_damage');
    const lootMult =
      (1 + this.getBlessingBonus('loot_boost')) * this.sanctuaryBonuses.vermilionLootMult;

    const playerUnits = this.units.filter((u) => u.side === 'player' && u.hp > 0);
    const enemyUnits = this.units.filter((u) => u.side === 'enemy' && u.hp > 0);

    // Update Boss Telegraphed Heavy Slams
    const activeTelegraphs: BossTelegraph[] = [];
    for (const tg of this.telegraphs) {
      tg.elapsed += dt;
      if (tg.elapsed >= tg.duration) {
        // Detonate Boss heavy slam!
        this.triggerShake(9);
        this.spawnInkParticles(tg.x, tg.y, '#C81D25', 20);
        this.spawnDecal(tg.x, tg.y + 4, '#C81D25', 24);
        for (const p of playerUnits) {
          const dx = (p.x - tg.x) / tg.radiusX;
          const dy = (p.y - tg.y) / tg.radiusY;
          if (dx * dx + dy * dy <= 1.1) {
            this.applyDamage(p, tg.damage, 0, true, false);
            if (p.role !== 'barricade') {
              p.x = Math.max(GATE_X + 24, p.x - 36);
            }
          }
        }
      } else {
        activeTelegraphs.push(tg);
      }
    }
    this.telegraphs = activeTelegraphs;

    // Lantern Watchtower automatic Gate Turret
    if (this.sanctuaryBonuses.gateTurretCount > 0 && enemyUnits.length > 0) {
      this.turretCooldown -= dt;
      if (this.turretCooldown <= 0) {
        this.turretCooldown = Math.max(0.55, 1.35 / this.sanctuaryBonuses.gateTurretCount);
        const closest = [...enemyUnits].sort((a, b) => a.x - b.x)[0];
        if (closest && closest.x < PORTAL_X - 40) {
          this.createProjectile(
            'player',
            GATE_X + 12,
            LANE_Y[1] - 78,
            closest,
            460,
            24 + this.sanctuaryBonuses.gateTurretCount * 8,
            10,
            'vermilion',
            false
          );
        }
      }
    }

    for (const u of this.units) {
      if (u.hp <= 0) continue;
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt * 4);
      if (u.attackAnim > 0) u.attackAnim = Math.max(0, u.attackAnim - dt * 5);
      if (u.slowTimer && u.slowTimer > 0) u.slowTimer = Math.max(0, u.slowTimer - dt);
      if (u.buffTimer && u.buffTimer > 0) u.buffTimer = Math.max(0, u.buffTimer - dt);

      const speedBoost = u.buffTimer && u.buffTimer > 0 ? 1.35 : 1;
      const slowFactor = u.slowTimer && u.slowTimer > 0 ? 0.5 : 1;

      if (u.attackCooldown > 0) u.attackCooldown -= dt * speedBoost;

      // Shikigami Summoner spawns explosive paper spirits on its lane
      if (u.side === 'player' && u.role === 'summoner' && u.summonTimer !== undefined) {
        u.summonTimer -= dt;
        if (u.summonTimer <= 0 && enemyUnits.length > 0) {
          u.summonTimer = 3.4;
          this.units.push({
            id: `p_${this.uidCounter++}`,
            cardId: 'shikigami_spirit',
            side: 'player',
            name: 'Shikigami',
            kanji: '紙',
            x: u.x + 16,
            y: u.y,
            lane: u.lane,
            laneOffset: u.laneOffset,
            hp: 40,
            maxHp: 40,
            damage: 45,
            attackSpeed: 1.5,
            attackCooldown: 0.1,
            range: 36,
            moveSpeed: 155,
            radius: 11,
            role: 'melee',
            splashRadius: 55,
            hitFlash: 0,
            attackAnim: 0,
          });
        }
      }

      if (u.side === 'player') {
        const isRanged = u.range > 90 && u.role !== 'dragon';

        // 1. Prefer enemies on the unit's own lane (or Bosses which span wide)
        const sameLaneEnemies = enemyUnits.filter(
          (e) => e.hp > 0 && (e.lane === u.lane || e.isBoss)
        );
        const candidatePool =
          sameLaneEnemies.length > 0 ? sameLaneEnemies : enemyUnits.filter((e) => e.hp > 0);

        let target: BattlefieldUnit | null = null;
        let bestScore = u.role === 'assassin' ? -Infinity : Infinity;

        for (const e of candidatePool) {
          const dist2d = Math.hypot(e.x - u.x, (e.y - u.y) * 0.75);
          if (u.role === 'assassin') {
            if (dist2d <= u.range + e.radius) {
              target = e;
              break;
            }
            if (e.x > bestScore) {
              bestScore = e.x;
              target = e;
            }
          } else if (dist2d < bestScore) {
            bestScore = dist2d;
            target = e;
          }
        }

        const distToTarget = target
          ? Math.hypot(target.x - u.x, (target.y - u.y) * (isRanged ? 0.55 : 0.9))
          : Infinity;

        if (target && distToTarget <= u.range + target.radius) {
          if (u.attackCooldown <= 0) {
            u.attackCooldown = 1 / u.attackSpeed;
            u.attackAnim = 1;
            this.performPlayerAttack(u, target, enemyUnits, playerUnits, bossDmgMult);
          }
        } else if (u.moveSpeed > 0) {
          // If own lane is clear, flank smoothly toward the active target's lane!
          if (sameLaneEnemies.length === 0 && target) {
            const dy = target.y - u.y;
            if (Math.abs(dy) > 4) {
              u.y += Math.sign(dy) * Math.min(Math.abs(dy), u.moveSpeed * 0.75 * dt);
            }
            const dx = target.x - u.x;
            if (Math.abs(dx) > u.range * 0.7) {
              u.x = Math.max(
                GATE_X + 24,
                Math.min(PORTAL_X - 36, u.x + Math.sign(dx) * u.moveSpeed * dt)
              );
            }
          } else {
            // Return smoothly toward assigned lane Y and march right
            const homeY = LANE_Y[u.lane] + u.laneOffset;
            if (Math.abs(homeY - u.y) > 2) {
              u.y += Math.sign(homeY - u.y) * Math.min(Math.abs(homeY - u.y), u.moveSpeed * 0.6 * dt);
            }
            u.x = Math.min(PORTAL_X - 36, u.x + u.moveSpeed * dt);
          }
        }
      } else {
        // Enemy Oni logic + Boss Telegraphed Slam
        if (u.isBoss && u.bossSlamTimer !== undefined) {
          u.bossSlamTimer -= dt * slowFactor;
          if (u.bossSlamTimer <= 0 && playerUnits.length > 0) {
            const frontPlayer = [...playerUnits].sort(
              (a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y)
            )[0];
            if (frontPlayer && Math.abs(frontPlayer.x - u.x) < 150) {
              u.bossSlamTimer = 4.2;
              this.telegraphs.push({
                id: `tg_${this.uidCounter++}`,
                bossId: u.id,
                x: frontPlayer.x,
                y: frontPlayer.y,
                radiusX: 74,
                radiusY: 46,
                damage: Math.round(u.damage * 1.45),
                elapsed: 0,
                duration: 0.88,
              });
            }
          }
        }

        const isRanged = u.range > 90;
        const sameLanePlayers = playerUnits.filter(
          (p) => p.hp > 0 && (p.lane === u.lane || u.isBoss)
        );
        const pool = sameLanePlayers.length > 0 || !isRanged ? sameLanePlayers : playerUnits;

        let target: BattlefieldUnit | null = null;
        let minDist = Infinity;
        for (const p of pool) {
          const dist = Math.hypot(u.x - p.x, (u.y - p.y) * (isRanged ? 0.55 : 0.9));
          if (dist < minDist) {
            minDist = dist;
            target = p;
          }
        }

        const distToGate = u.x - GATE_X;
        if (target && minDist <= u.range + target.radius) {
          if (u.attackCooldown <= 0) {
            u.attackCooldown = 1 / (u.attackSpeed * slowFactor);
            u.attackAnim = 1;
            if (isRanged) {
              this.createProjectile(
                'enemy',
                u.x - 8,
                u.y - 14,
                target,
                360,
                u.damage,
                0,
                undefined,
                false
              );
            } else {
              this.slashes.push({
                id: `sl_${this.uidCounter++}`,
                x: target.x,
                y: target.y - 6,
                angle: -0.6 + Math.random() * 1.2,
                color: '#C81D25',
                life: 0.16,
                maxLife: 0.16,
              });
              const kb = u.isBoss ? 18 : 0;
              this.applyDamage(target, u.damage, kb, Boolean(u.isBoss), false);
            }
          }
        } else if (distToGate <= u.range + 24) {
          if (u.attackCooldown <= 0) {
            u.attackCooldown = 1 / (u.attackSpeed * slowFactor);
            u.attackAnim = 1;
            let dmgLeft = u.damage;
            if (this.gateShield > 0) {
              const absorbed = Math.min(this.gateShield, dmgLeft);
              this.gateShield -= absorbed;
              dmgLeft -= absorbed;
            }
            if (dmgLeft > 0) {
              this.gateHp = Math.max(0, this.gateHp - dmgLeft);
            }
            if (u.isBoss) this.triggerShake(5);
            this.spawnInkParticles(GATE_X + 12, u.y, '#C81D25', 4);
            this.spawnFloatingText(GATE_X + 12, u.y - 36, `-${u.damage}`, '#C81D25', false);
            if (this.gateHp <= 0 && !this.gateDestroyed) {
              this.gateDestroyed = true;
              callbacks.onGateDestroyed();
              return;
            }
          }
        } else {
          u.x = Math.max(GATE_X + 20, u.x - u.moveSpeed * slowFactor * dt);
        }
      }
    }

    // Update curved parabolic projectiles
    const survivingProjectiles: InkProjectile[] = [];
    for (const pr of this.projectiles) {
      const target = this.units.find((u) => u.id === pr.targetId && u.hp > 0);
      if (target) {
        pr.targetX = target.x;
        pr.targetY = target.y - 8;
      }

      const prevX = pr.x;
      const prevY = pr.y;
      pr.progress += dt / Math.max(0.08, pr.flightDuration);

      if (pr.progress >= 1) {
        if (target) {
          const dmg =
            pr.side === 'player' && target.isBoss ? pr.damage * bossDmgMult : pr.damage;
          this.applyDamage(target, dmg, pr.knockback, false, true);
        }
      } else {
        const p = pr.progress;
        pr.x = pr.startX + (pr.targetX - pr.startX) * p;
        pr.y =
          pr.startY +
          (pr.targetY - pr.startY) * p -
          Math.sin(p * Math.PI) * pr.arcHeight;
        pr.angle = Math.atan2(pr.y - prevY, pr.x - prevX);
        survivingProjectiles.push(pr);
      }
    }
    this.projectiles = survivingProjectiles;

    // Deaths, rewards & persistent ink decals on Washi paper
    const aliveUnits: BattlefieldUnit[] = [];
    for (const u of this.units) {
      if (u.hp > 0) {
        aliveUnits.push(u);
      } else if (u.side === 'enemy') {
        this.enemiesDefeatedInWave += 1;
        this.portalHp = Math.max(0, this.totalEnemiesInWave - this.enemiesDefeatedInWave);
        this.spawnInkParticles(u.x, u.y, '#C81D25', u.isBoss ? 28 : 13);
        this.spawnDecal(u.x, u.y + 10, '#C81D25', u.isBoss ? 28 : 14);
        if (u.isBoss) this.triggerShake(10);
        callbacks.onEnemyKilled({
          ink: u.rewardInk ?? 4,
          pureInk: Math.round((u.rewardPureInk ?? 2) * lootMult * 10) / 10,
          wood: Math.round((u.rewardWood ?? 1) * lootMult * 10) / 10,
          seals: Math.round((u.rewardSeals ?? 0) * lootMult),
        });
      } else {
        this.spawnInkParticles(u.x, u.y, '#161616', 9);
        this.spawnDecal(u.x, u.y + 10, '#161616', 12);
      }
    }
    this.units = aliveUnits;

    // Update particles, decals, halos, arcs, slashes, floating texts
    this.particles = this.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 90 * dt;
      p.life -= dt;
      return p.life > 0;
    });
    this.decals = this.decals.filter((d) => {
      d.life -= dt;
      return d.life > 0;
    });
    this.healHalos = this.healHalos.filter((h) => {
      h.life -= dt;
      return h.life > 0;
    });
    this.arcs = this.arcs.filter((a) => {
      a.life -= dt;
      return a.life > 0;
    });
    this.slashes = this.slashes.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
    this.floatingTexts = this.floatingTexts.filter((f) => {
      f.y -= 28 * dt;
      f.life -= dt;
      return f.life > 0;
    });

    if (this.dragonStrokeTimer > 0) {
      this.dragonStrokeTimer = Math.max(0, this.dragonStrokeTimer - dt);
    }
    if (this.stormTimer > 0) {
      this.stormTimer = Math.max(0, this.stormTimer - dt);
    }

    const pendingSpawns = this.spawnQueue.some((q) => q.remaining > 0);
    const aliveEnemies = this.units.some((u) => u.side === 'enemy' && u.hp > 0);
    if (!pendingSpawns && !aliveEnemies && !this.waveCleared) {
      this.waveCleared = true;
      callbacks.onWaveCleared();
    }
  }

  private buildZigzagArc(pts: { x: number; y: number }[]): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      out.push(a);
      const segs = 4;
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const mx = a.x + (b.x - a.x) * t + (Math.random() - 0.5) * 10;
        const my = a.y + (b.y - a.y) * t + (s % 2 === 0 ? -9 : 9);
        out.push({ x: mx, y: my });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  private performPlayerAttack(
    attacker: BattlefieldUnit,
    primary: BattlefieldUnit,
    allEnemies: BattlefieldUnit[],
    allAllies: BattlefieldUnit[],
    bossDmgMult: number
  ) {
    // Taiko Drummer buff aura
    if (attacker.role === 'buffer') {
      for (const a of allAllies) {
        if (Math.hypot(a.x - attacker.x, a.y - attacker.y) < 180) {
          a.buffTimer = 4.0;
        }
      }
      this.healHalos.push({
        id: `hh_${this.uidCounter++}`,
        x: attacker.x,
        y: attacker.y,
        radius: 44,
        life: 0.5,
        maxLife: 0.5,
      });
      this.spawnFloatingText(attacker.x, attacker.y - 25, 'Taiko +35%!', '#B47B2B', false);
    }

    // Monk / Seal Master Golden Healing Halo!
    if (attacker.healAmount && attacker.healAmount > 0) {
      const injured = allAllies
        .filter(
          (a) =>
            a.hp > 0 &&
            a.hp < a.maxHp &&
            Math.hypot(a.x - attacker.x, a.y - attacker.y) < 170
        )
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];

      this.healHalos.push({
        id: `hh_${this.uidCounter++}`,
        x: attacker.x,
        y: attacker.y,
        radius: 36,
        life: 0.55,
        maxLife: 0.55,
      });

      if (injured) {
        injured.hp = Math.min(injured.maxHp, injured.hp + attacker.healAmount);
        this.healHalos.push({
          id: `hh_${this.uidCounter++}`,
          x: injured.x,
          y: injured.y,
          radius: 30,
          life: 0.55,
          maxLife: 0.55,
        });
        this.spawnFloatingText(injured.x, injured.y, `+${attacker.healAmount}`, '#B47B2B', false);
      }
    }

    let chargeBonus = 0;
    if (attacker.chargeReady && attacker.chargeImpact) {
      chargeBonus = attacker.chargeImpact;
      attacker.chargeReady = false;
      this.triggerShake(5);
      this.spawnFloatingText(attacker.x, attacker.y - 26, 'CHARGE!', '#C81D25', true);
    }

    const isCrit = attacker.critChance ? Math.random() < attacker.critChance : false;
    const critMult = isCrit ? 1.8 : 1;
    const rawDamage = attacker.damage + chargeBonus;
    const baseDmg = (primary.isBoss ? rawDamage * bossDmgMult : rawDamage) * critMult;

    if (attacker.range > 90 && attacker.role !== 'dragon') {
      this.createProjectile(
        'player',
        attacker.x + 10,
        attacker.y - 16,
        primary,
        attacker.cardId === 'gunner' ? 520 : 390,
        rawDamage * critMult,
        attacker.knockback ?? 0,
        attacker.glyphElement,
        attacker.cardId === 'gunner'
      );
      return;
    }

    this.slashes.push({
      id: `sl_${this.uidCounter++}`,
      x: primary.x,
      y: primary.y - 6,
      angle: -0.7 + Math.random() * 1.4,
      color:
        attacker.glyphElement === 'vermilion' || attacker.role === 'dragon'
          ? '#C81D25'
          : '#161616',
      life: 0.18,
      maxLife: 0.18,
    });

    const heavyKnockback = Math.max(attacker.knockback ?? 0, isCrit ? 18 : 0);
    if (isCrit && primary.isBoss) this.triggerShake(3.5);
    this.applyDamage(primary, baseDmg, heavyKnockback, isCrit || chargeBonus > 0, false);

    if (attacker.lifesteal && attacker.lifesteal > 0) {
      const heal = Math.max(1, Math.round(baseDmg * attacker.lifesteal));
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    }

    if (attacker.splashRadius && attacker.splashRadius > 0) {
      for (const e of allEnemies) {
        if (
          e.id !== primary.id &&
          e.hp > 0 &&
          Math.hypot(e.x - primary.x, (e.y - primary.y) * 0.7) <= attacker.splashRadius
        ) {
          const splashDmg = (e.isBoss ? rawDamage * bossDmgMult : rawDamage) * 0.65;
          this.applyDamage(e, splashDmg, 8, false, false);
        }
      }
    }

    if (attacker.cardId === 'shikigami_spirit') {
      attacker.hp = 0;
    }

    // Zigzag Chain Lightning Arcs
    if (attacker.chainTargets && attacker.chainTargets > 0) {
      const rawNodes = [
        { x: attacker.x, y: attacker.y - 14 },
        { x: primary.x, y: primary.y - 12 },
      ];
      const nearby = allEnemies
        .filter(
          (e) =>
            e.id !== primary.id &&
            e.hp > 0 &&
            Math.hypot(e.x - primary.x, e.y - primary.y) < 185
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - primary.x, a.y - primary.y) -
            Math.hypot(b.x - primary.x, b.y - primary.y)
        )
        .slice(0, attacker.chainTargets - 1);

      for (const e of nearby) {
        const chainDmg = (e.isBoss ? attacker.damage * bossDmgMult : attacker.damage) * 0.6;
        this.applyDamage(e, chainDmg, 6, false, false);
        rawNodes.push({ x: e.x, y: e.y - 12 });
      }

      if (rawNodes.length >= 2) {
        this.arcs.push({
          id: `arc_${this.uidCounter++}`,
          points: this.buildZigzagArc(rawNodes),
          life: 0.22,
          maxLife: 0.22,
        });
      }
    }
  }

  private applyDamage(
    target: BattlefieldUnit,
    rawDmg: number,
    knockback: number,
    isCrit: boolean,
    isRanged: boolean
  ) {
    if (target.dodgeChance && target.dodgeChance > 0) {
      const chance = isRanged ? Math.min(0.65, target.dodgeChance * 1.8) : target.dodgeChance;
      if (Math.random() < chance) {
        this.spawnFloatingText(target.x, target.y - target.radius, 'Brume!', '#292524', false);
        return;
      }
    }

    const mitigation = target.armor ?? 0;
    const finalDmg = Math.max(2, Math.round(rawDmg - mitigation));
    target.hp -= finalDmg;
    target.hitFlash = 1;

    if (knockback > 0) {
      if (target.side === 'enemy') {
        target.x = Math.min(
          PORTAL_X - 22,
          target.x + (target.isBoss ? knockback * 0.28 : knockback)
        );
      } else if (target.role !== 'barricade') {
        target.x = Math.max(GATE_X + 24, target.x - knockback * 0.6);
      }
    }

    this.spawnFloatingText(
      target.x,
      target.y - target.radius,
      isCrit ? `${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#B47B2B' : target.side === 'enemy' ? '#C81D25' : '#161616',
      isCrit
    );

    this.spawnInkParticles(
      target.x,
      target.y - 6,
      target.side === 'enemy' ? '#C81D25' : '#161616',
      3
    );

    const now = performance.now();
    if (now - this.lastHitSoundAt > 140) {
      this.lastHitSoundAt = now;
      soundEngine.playCombatHit(isCrit || Boolean(target.isBoss));
    }
  }

  public getSnapshot(): CombatSnapshot {
    const laneThreats: [boolean, boolean, boolean] = [false, false, false];
    const laneOrder: LaneIndex[] = [1, 0, 2];
    let peekCursor = this.enemyLaneCursor;
    for (const q of this.spawnQueue) {
      if (q.remaining > 0 && q.timer <= 2.2) {
        const def = ENEMIES[q.enemyId];
        if (def) {
          const upcomingLane: LaneIndex = def.isBoss
            ? 1
            : laneOrder[peekCursor++ % laneOrder.length];
          if (def.isBoss || def.hp >= 110) {
            laneThreats[upcomingLane] = true;
          }
        }
      }
    }

    return {
      gateHp: this.gateHp,
      gateMaxHp: this.gateMaxHp,
      gateShield: this.gateShield,
      gateTurretCount: this.sanctuaryBonuses.gateTurretCount,
      portalHp: this.portalHp,
      portalMaxHp: this.portalMaxHp,
      units: this.units,
      projectiles: this.projectiles,
      particles: this.particles,
      decals: this.decals,
      healHalos: this.healHalos,
      telegraphs: this.telegraphs,
      arcs: this.arcs,
      slashes: this.slashes,
      floatingTexts: this.floatingTexts,
      shakeIntensity: this.shakeIntensity,
      laneThreats,
      dragonStrokeTimer: this.dragonStrokeTimer,
      stormTimer: this.stormTimer,
      waveCleared: this.waveCleared,
      gateDestroyed: this.gateDestroyed,
      waveProgressPct:
        this.totalEnemiesInWave > 0
          ? Math.round((this.enemiesDefeatedInWave / this.totalEnemiesInWave) * 100)
          : 0,
      enemiesRemaining: Math.max(0, this.totalEnemiesInWave - this.enemiesDefeatedInWave),
    };
  }
}

export function createEmptyLoot(): Resources {
  return { pureInk: 0, cedarWood: 0, vermilionSeals: 0, blankScrolls: 0 };
}
