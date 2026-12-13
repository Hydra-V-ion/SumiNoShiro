import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  ACHIEVEMENTS,
  CELESTIAL_TALENTS,
  EQUIPMENT_TEMPLATES,
  getPrestigeRewardCelestialInk,
  rollEquipmentDrop,
} from '../data/endgameData';
import { BUILDINGS, getBuildingMaxCount, getXpForNextLevel } from '../data/gameData';
import {
  DRAWABLE_POWER_ORDER,
  getHeroLevelUpCost,
  HEROES,
  POWERS,
  RARITY_ORDER,
  rollGachaHero,
} from '../data/heroesData';
import { TRANSCENDENT_RECIPES } from '../data/v11Content';
import { AfkSquadSimulation } from '../engine/afkCombatEngine';
import { createEmptyLoot } from '../engine/combatEngine';
import { canPlaceFootprint, computeSanctuaryBonuses } from '../engine/synergyEngine';
import {
  BuildingId,
  CardFamily,
  CelestialTalentId,
  DungeonMode,
  EquippedPower,
  ExpeditionState,
  GachaPullResult,
  GameMode,
  GuideTab,
  HeroId,
  HeroRarity,
  PlacedBuilding,
  PowerId,
  Resources,
  SanctuaryBonuses,
  SanctuaryState,
} from '../types/game';

const STORAGE_KEY = 'sumi-no-shiro-save-v1';

const DEFAULT_TALENTS: Record<CelestialTalentId, number> = {
  global_prod: 0,
  hero_atk: 0,
  hero_hp: 0,
  gacha_luck: 0,
  start_stage: 0,
  equip_loot: 0,
};

const DEFAULT_STATS = {
  totalFusions: 0,
  maxPowerRank: 1,
  totalGachaPulls: 0,
  totalEquipForged: 0,
  totalDungeonsCleared: 0,
  bossTowerRecord: 0,
  totalPrestiges: 0,
};

const INITIAL_SANCTUARY: SanctuaryState = {
  version: 11,
  hasSeenV5Intro: true,
  gridSize: 6,
  buildings: [
    { instanceId: 'b_init_1', buildingId: 'bamboo_forest', row: 2, col: 2, level: 1, placedAt: Date.now() },
    { instanceId: 'b_init_legends', buildingId: 'legends_pavilion', row: 2, col: 3, level: 1, placedAt: Date.now() },
  ],
  resources: {
    pureInk: 75,
    cedarWood: 65,
    vermilionSeals: 8,
    blankScrolls: 0,
  },
  scrollFragments: 0,
  cardRanks: {
    ashigaru: 1,
    archer: 1,
    monk: 1,
    ninja: 1,
    komainu: 1,
    cavalry: 1,
  },
  highestActUnlocked: 1,
  highestStageReached: 1,
  ownedHeroes: {
    kenta: { level: 1, shards: 0 },
  },
  activeSquad: ['kenta', null, null, null, null],
  freeGachaAvailable: true,
  inventory: [
    {
      uid: 'eq_starter_1',
      templateId: 'monohoshizao',
      rarity: 'common',
      level: 0,
      equippedHeroId: 'kenta',
    },
  ],
  claimedAchievements: [],
  stats: { ...DEFAULT_STATS },
  celestialInk: 0,
  celestialTalents: { ...DEFAULT_TALENTS },
  unlockedRelics: [],
  discoveredRecipes: [],
  scribeLevel: 1,
  scribeXp: 0,
  tutorialStep: 0,
  totalExpeditions: 0,
  totalEnemiesDefeated: 0,
};

function loadSanctuary(): SanctuaryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SANCTUARY;
    const parsed = JSON.parse(raw) as Partial<SanctuaryState>;
    if (!parsed || typeof parsed.gridSize !== 'number' || !Array.isArray(parsed.buildings)) {
      return INITIAL_SANCTUARY;
    }

    const ownedHeroes =
      parsed.ownedHeroes && Object.keys(parsed.ownedHeroes).length > 0
        ? parsed.ownedHeroes
        : { kenta: { level: 1, shards: 0 } };
    const activeSquad: (HeroId | null)[] =
      Array.isArray(parsed.activeSquad) && parsed.activeSquad.length === 5
        ? parsed.activeSquad
        : ['kenta', null, null, null, null];

    // Preserve every owned/equipped Forge item safely across save migrations
    const restoredInventory = Array.isArray(parsed.inventory)
      ? parsed.inventory
          .filter(
            (it): it is SanctuaryState['inventory'][number] =>
              Boolean(it && typeof it.uid === 'string' && typeof it.templateId === 'string')
          )
          .map((it) => ({
            uid: it.uid,
            templateId: it.templateId,
            rarity: it.rarity ?? 'common',
            level: typeof it.level === 'number' ? it.level : 0,
            ...(it.equippedHeroId ? { equippedHeroId: it.equippedHeroId } : {}),
          }))
      : INITIAL_SANCTUARY.inventory;

    return {
      version: 11,
      hasSeenV5Intro: true,
      gridSize: Math.max(6, Math.min(16, parsed.gridSize)),
      buildings: parsed.buildings.map((b) => ({ ...b, level: b.level ?? 1 })),
      resources: {
        pureInk: parsed.resources?.pureInk ?? 75,
        cedarWood: parsed.resources?.cedarWood ?? 65,
        vermilionSeals: parsed.resources?.vermilionSeals ?? 8,
        blankScrolls: parsed.resources?.blankScrolls ?? 0,
      },
      scrollFragments: parsed.scrollFragments ?? 0,
      cardRanks: {
        ashigaru: 1,
        archer: 1,
        monk: 1,
        ninja: 1,
        komainu: 1,
        cavalry: 1,
        ...(parsed.cardRanks ?? {}),
      },
      highestActUnlocked: parsed.highestActUnlocked ?? 1,
      highestStageReached: Math.max(1, parsed.highestStageReached ?? 1),
      ownedHeroes,
      activeSquad,
      freeGachaAvailable: parsed.freeGachaAvailable ?? true,
      inventory: restoredInventory,
      claimedAchievements: Array.isArray(parsed.claimedAchievements) ? parsed.claimedAchievements : [],
      stats: { ...DEFAULT_STATS, ...(parsed.stats ?? {}) },
      celestialInk: parsed.celestialInk ?? 0,
      celestialTalents: { ...DEFAULT_TALENTS, ...(parsed.celestialTalents ?? {}) },
      unlockedRelics: parsed.unlockedRelics ?? [],
      discoveredRecipes: parsed.discoveredRecipes ?? [],
      scribeLevel: parsed.scribeLevel ?? 1,
      scribeXp: parsed.scribeXp ?? 0,
      tutorialStep: parsed.tutorialStep ?? 0,
      totalExpeditions: parsed.totalExpeditions ?? 0,
      totalEnemiesDefeated: parsed.totalEnemiesDefeated ?? 0,
    };
  } catch {
    return INITIAL_SANCTUARY;
  }
}

function mergeInventoryPreservingEquipped(
  current: SanctuaryState['inventory'],
  incoming: SanctuaryState['inventory'],
  maxUnequipped = 200
): SanctuaryState['inventory'] {
  if (incoming.length === 0) return current;
  const all = [...current, ...incoming];
  const equipped = all.filter((it) => Boolean(it.equippedHeroId));
  const unequipped = all.filter((it) => !it.equippedHeroId);
  if (unequipped.length <= maxUnequipped) return all;
  // Never drop equipped items; only trim oldest unequipped lowest-tier items if > 200
  const keptUnequipped = [...unequipped]
    .sort((a, b) => {
      const rDiff = RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
      if (rDiff !== 0) return rDiff;
      return b.level - a.level;
    })
    .slice(0, maxUnequipped);
  return [...equipped, ...keptUnequipped];
}

let powerUidCounter = 1;
function makePower(powerId: PowerId, rank = 1, isTranscendent = false): EquippedPower {
  return {
    uid: `pwr_${Date.now()}_${powerUidCounter++}`,
    powerId,
    rank,
    stacks: 1,
    isTranscendent,
  };
}

function rollPowerChoices(count = 3): PowerId[] {
  return [...DRAWABLE_POWER_ORDER].sort(() => Math.random() - 0.5).slice(0, count);
}

function checkTranscendentEvolutions(slots: EquippedPower[]): {
  nextSlots: EquippedPower[];
  unlockedName: string | null;
} {
  const ownedIds = new Set(slots.map((s) => s.powerId));
  let unlockedName: string | null = null;
  const next = [...slots];

  for (const recipe of TRANSCENDENT_RECIPES) {
    if (ownedIds.has(recipe.a) && ownedIds.has(recipe.b) && !ownedIds.has(recipe.result)) {
      next.unshift(makePower(recipe.result, 1, true));
      ownedIds.add(recipe.result);
      unlockedName = POWERS[recipe.result].name;
    }
  }
  return { nextSlots: next, unlockedName };
}

function addOrMergePowerIntoSlots(
  slots: EquippedPower[],
  powerId: PowerId,
  autoMerge = true
): {
  nextSlots: EquippedPower[];
  mergedIdx: number;
  notice: string;
  maxRank: number;
  transcendentName: string | null;
} {
  const next = [...slots];
  let mergedIdx = -1;
  let notice = `Pouvoir : ${POWERS[powerId].name}`;
  let maxRank = 1;

  if (autoMerge) {
    const matchIdx = next.findIndex((s) => s.powerId === powerId);
    if (matchIdx !== -1) {
      const cur = next[matchIdx];
      const nextRank = Math.min(10, cur.rank + 1);
      const nextStacks = (cur.stacks ?? 1) + 1;
      next[matchIdx] = { ...cur, rank: nextRank, stacks: nextStacks };
      mergedIdx = matchIdx;
      maxRank = nextRank;
      notice = `${POWERS[powerId].name} → R.${nextRank} (×${nextStacks}) !`;
    } else {
      next.push(makePower(powerId, 1));
      mergedIdx = next.length - 1;
    }
  } else {
    next.push(makePower(powerId, 1));
    mergedIdx = next.length - 1;
  }

  const evo = checkTranscendentEvolutions(next);
  if (evo.unlockedName) {
    notice = `★ TRANSCENDANCE : ${evo.unlockedName} !`;
    mergedIdx = 0;
  }

  return {
    nextSlots: evo.nextSlots,
    mergedIdx,
    notice,
    maxRank,
    transcendentName: evo.unlockedName,
  };
}

function mergeAllIdenticalPowers(slots: EquippedPower[]): {
  nextSlots: EquippedPower[];
  merges: number;
  lastIdx: number;
  highestRank: number;
  transcendentName: string | null;
} {
  const byId = new Map<PowerId, EquippedPower>();
  let merges = 0;
  let highestRank = 1;

  for (const s of slots) {
    const existing = byId.get(s.powerId);
    if (!existing) {
      byId.set(s.powerId, { ...s, stacks: s.stacks ?? 1 });
      highestRank = Math.max(highestRank, s.rank);
    } else {
      const nextRank = Math.min(10, existing.rank + s.rank);
      const nextStacks = (existing.stacks ?? 1) + (s.stacks ?? 1);
      byId.set(s.powerId, { ...existing, rank: nextRank, stacks: nextStacks });
      merges += 1;
      highestRank = Math.max(highestRank, nextRank);
    }
  }

  const compacted = Array.from(byId.values());
  const evo = checkTranscendentEvolutions(compacted);
  return {
    nextSlots: evo.nextSlots,
    merges,
    lastIdx: evo.nextSlots.length > 0 ? 0 : -1,
    highestRank,
    transcendentName: evo.unlockedName,
  };
}

function createInitialExpedition(startStage = 1, dungeonMode: DungeonMode = 'campaign'): ExpeditionState {
  return {
    active: false,
    dungeonMode,
    timeRemaining: dungeonMode === 'ink_mine' || dungeonMode === 'bamboo_forest' ? 45 : undefined,
    actId: 1,
    stage: startStage,
    waveIndex: 0,
    speed: 1,
    runLevel: 1,
    runXp: 0,
    runXpToNext: 45,
    powerSlots: [makePower('lightning_blade', 1)],
    pendingPowerChoices: null,
    autoChoiceEnabled: false,
    autoMergeEnabled: true,
    stageModifier: null,
    stageClearBanner: null,
    droppedItemsCount: 0,
    expeditionInk: 0,
    maxExpeditionInk: 100,
    drawCooldown: 0,
    drawInterval: 3,
    harmony: 0,
    workSlots: [],
    summonSlots: [],
    hasteRemaining: 0,
    overchargeRemaining: 0,
    activeBlessings: [],
    pendingBlessingChoices: null,
    lootEarned: createEmptyLoot(),
    status: 'fighting',
  };
}

const LEVEL_UNLOCK_SUMMARIES: Record<number, string> = {
  2: 'Chemins d’Encre, Bassin d’Eau, Four à Suie & Pavillon de Thé Zen débloqués !',
  3: 'Limite Pierres/Bambous → 4 ! Pont Calligraphique, Cerisiers & Tour aux Lanternes !',
  4: 'Atelier d’Estampes, Caserne des Lanciers & Armurerie de Laque Noire !',
  5: 'Limite Pierres/Bambous → 5 ! Grille 8×8+, Papeterie & Autel de Glyphes !',
  6: 'Observatoire Astral & Écurie des Coursiers d’Ombre !',
  7: 'Limite Pierres/Bambous → 6 ! Fonderie de Cloches & Bibliothèque Interdite (2×2) !',
  8: 'Jardin de Pierres Secs Karesansui (2×2) débloqué !',
  9: 'Grand Château Tenshu (2×2) débloqué !',
};

interface GameContextValue {
  mode: GameMode;
  setMode: (m: GameMode) => void;
  uiScale: 100 | 115;
  toggleUiScale: () => void;
  sanctuary: SanctuaryState;
  bonuses: SanctuaryBonuses;
  expedition: ExpeditionState;
  afkCombatRef: React.MutableRefObject<AfkSquadSimulation | null>;
  lastFusionNotice: { text: string; timestamp: number } | null;
  lastFusedSlot: { idx: number; timestamp: number } | null;
  levelUpNotice: { level: number; unlocks: string; timestamp: number } | null;
  guideTab: GuideTab | null;
  openGuide: (tab: GuideTab) => void;
  closeGuide: () => void;
  // Heroes, Gacha & Forge modal
  heroesModalOpen: boolean;
  heroesModalTab: 'squad' | 'gacha' | 'forge';
  openHeroesModal: (tab?: 'squad' | 'gacha' | 'forge') => void;
  closeHeroesModal: () => void;
  pullGacha: (count: 1 | 10) => GachaPullResult[];
  levelUpHero: (heroId: HeroId) => boolean;
  toggleSquadHero: (heroId: HeroId) => void;
  equipItem: (itemUid: string, heroId: HeroId) => void;
  unequipItem: (itemUid: string) => void;
  reinforceEquipment: (itemUid: string) => boolean;
  fuseEquipment: (templateId: string, rarity: HeroRarity) => boolean;
  // Endgame modal (Achievements & Prestige)
  endgameModalTab: 'achievements' | 'prestige' | null;
  openEndgameModal: (tab: 'achievements' | 'prestige') => void;
  closeEndgameModal: () => void;
  claimAchievement: (achievementId: string) => boolean;
  buyCelestialTalent: (talentId: CelestialTalentId) => boolean;
  performPrestige: () => boolean;
  claimableAchievementsCount: number;
  // Sanctuary actions
  canAfford: (cost: Partial<Resources>) => boolean;
  getBuildingCount: (buildingId: BuildingId) => number;
  placeBuilding: (buildingId: BuildingId, row: number, col: number) => boolean;
  getBuildingUpgradeCost: (b: PlacedBuilding) => Partial<Resources>;
  upgradePlacedBuilding: (instanceId: string) => boolean;
  moveBuilding: (instanceId: string, toRow: number, toCol: number) => boolean;
  removeBuilding: (instanceId: string) => void;
  harvestBuildingBonus: (buildingId: BuildingId) => void;
  expandGrid: () => boolean;
  getUpgradeCost: (family: CardFamily) => Resources;
  upgradeCardFamily: (family: CardFamily) => boolean;
  resetSave: () => void;
  // Tutorial actions
  advanceFromPreamble: () => void;
  skipTutorial: () => void;
  restartTutorial: () => void;
  completeTutorialFinalStep: () => void;
  // AFK Squad Campaign & Dungeons
  startExpedition: (startStage?: number, dungeonMode?: DungeonMode) => void;
  setExpeditionSpeed: (speed: 0 | 1 | 2) => void;
  selectPowerChoice: (powerId: PowerId) => void;
  interactPowerSlots: (fromIdx: number, toIdx: number) => 'fused' | 'moved' | 'swapped' | 'none';
  fuseAllPowers: () => number;
  discardPowerSlot: (idx: number) => void;
  toggleAutoChoice: () => void;
  toggleAutoMerge: () => void;
  triggerDragonStroke: () => boolean;
  retreatExpedition: () => void;
  finishExpeditionModal: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<GameMode>('sanctuary');
  const [uiScale, setUiScale] = useState<100 | 115>(100);
  const [sanctuary, setSanctuary] = useState<SanctuaryState>(loadSanctuary);
  const [expedition, setExpedition] = useState<ExpeditionState>(() => createInitialExpedition(1, 'campaign'));
  const [lastFusionNotice, setLastFusionNotice] = useState<{ text: string; timestamp: number } | null>(null);
  const [lastFusedSlot, setLastFusedSlot] = useState<{ idx: number; timestamp: number } | null>(null);
  const [guideTab, setGuideTab] = useState<GuideTab | null>(null);
  const [heroesModalOpen, setHeroesModalOpen] = useState(false);
  const [heroesModalTab, setHeroesModalTab] = useState<'squad' | 'gacha' | 'forge'>('squad');
  const [endgameModalTab, setEndgameModalTab] = useState<'achievements' | 'prestige' | null>(null);
  const [levelUpNotice, setLevelUpNotice] = useState<{
    level: number;
    unlocks: string;
    timestamp: number;
  } | null>(null);

  const afkCombatRef = useRef<AfkSquadSimulation | null>(null);
  const sealFracRef = useRef(0);
  const xpFracRef = useRef(0);

  const baseBonuses = useMemo(() => computeSanctuaryBonuses(sanctuary.buildings), [sanctuary.buildings]);
  const prodMult = 1 + (sanctuary.celestialTalents?.global_prod ?? 0) * 0.5;
  const bonuses = useMemo<SanctuaryBonuses>(
    () => ({
      ...baseBonuses,
      pureInkPerSec: baseBonuses.pureInkPerSec * prodMult,
      cedarWoodPerSec: baseBonuses.cedarWoodPerSec * prodMult,
      vermilionSealsPerSec: baseBonuses.vermilionSealsPerSec * prodMult,
    }),
    [baseBonuses, prodMult]
  );

  const claimableAchievementsCount = useMemo(() => {
    return ACHIEVEMENTS.filter((a) => {
      if (sanctuary.claimedAchievements.includes(a.id)) return false;
      const { current, target } = a.check(sanctuary);
      return current >= target;
    }).length;
  }, [sanctuary]);

  const openGuide = useCallback((tab: GuideTab) => setGuideTab(tab), []);
  const closeGuide = useCallback(() => setGuideTab(null), []);

  const openHeroesModal = useCallback((tab: 'squad' | 'gacha' | 'forge' = 'squad') => {
    setHeroesModalTab(tab);
    setHeroesModalOpen(true);
  }, []);
  const closeHeroesModal = useCallback(() => setHeroesModalOpen(false), []);

  const openEndgameModal = useCallback((tab: 'achievements' | 'prestige') => setEndgameModalTab(tab), []);
  const closeEndgameModal = useCallback(() => setEndgameModalTab(null), []);

  useEffect(() => {
    soundEngine.setBgmMode(mode);
  }, [mode]);

  const toggleUiScale = useCallback(() => {
    setUiScale((prev) => (prev === 100 ? 115 : 100));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanctuary));
    } catch {
      // Ignore quota errors
    }
  }, [sanctuary]);

  const gainXp = useCallback((amount: number) => {
    if (amount <= 0) return;
    setSanctuary((prev) => {
      let xp = prev.scribeXp + amount;
      let level = prev.scribeLevel;
      let gridSize = prev.gridSize;
      let leveledUp = false;

      while (xp >= getXpForNextLevel(level)) {
        xp -= getXpForNextLevel(level);
        level += 1;
        leveledUp = true;
        if (level >= 5 && gridSize < 8) gridSize = 8;
      }

      if (leveledUp) {
        soundEngine.playPentatonicFanfare();
        setLevelUpNotice({
          level,
          unlocks: LEVEL_UNLOCK_SUMMARIES[level] ?? 'Maîtrise du pinceau accrue !',
          timestamp: Date.now(),
        });
      }

      return { ...prev, scribeLevel: level, scribeXp: xp, gridSize };
    });
  }, []);

  // Passive sanctuary production tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      let earnedSeals = 0;
      if (bonuses.vermilionSealsPerSec > 0) {
        sealFracRef.current += bonuses.vermilionSealsPerSec * 0.25;
        if (sealFracRef.current >= 1) {
          earnedSeals = Math.floor(sealFracRef.current);
          sealFracRef.current -= earnedSeals;
        }
      }

      let earnedXp = 0;
      if (bonuses.xpPerSec > 0) {
        xpFracRef.current += bonuses.xpPerSec * 0.25;
        if (xpFracRef.current >= 1) {
          earnedXp = Math.floor(xpFracRef.current);
          xpFracRef.current -= earnedXp;
        }
      }

      setSanctuary((prev) => {
        let nextFrags = prev.scrollFragments + bonuses.scrollFragmentsPerSec * 0.25;
        let bonusScrolls = 0;
        if (nextFrags >= 100) {
          bonusScrolls = Math.floor(nextFrags / 100);
          nextFrags -= bonusScrolls * 100;
        }
        return {
          ...prev,
          scrollFragments: nextFrags,
          resources: {
            ...prev.resources,
            pureInk: prev.resources.pureInk + bonuses.pureInkPerSec * 0.25,
            cedarWood: prev.resources.cedarWood + bonuses.cedarWoodPerSec * 0.25,
            vermilionSeals: prev.resources.vermilionSeals + earnedSeals,
            blankScrolls: prev.resources.blankScrolls + bonusScrolls,
          },
        };
      });

      if (earnedXp > 0) gainXp(earnedXp);
    }, 250);
    return () => window.clearInterval(timer);
  }, [
    bonuses.pureInkPerSec,
    bonuses.cedarWoodPerSec,
    bonuses.scrollFragmentsPerSec,
    bonuses.vermilionSealsPerSec,
    bonuses.xpPerSec,
    gainXp,
  ]);

  const canAfford = useCallback(
    (cost: Partial<Resources>) => {
      return (
        sanctuary.resources.pureInk >= (cost.pureInk ?? 0) &&
        sanctuary.resources.cedarWood >= (cost.cedarWood ?? 0) &&
        sanctuary.resources.vermilionSeals >= (cost.vermilionSeals ?? 0) &&
        sanctuary.resources.blankScrolls >= (cost.blankScrolls ?? 0)
      );
    },
    [sanctuary.resources]
  );

  const getBuildingCount = useCallback(
    (buildingId: BuildingId) => sanctuary.buildings.filter((b) => b.buildingId === buildingId).length,
    [sanctuary.buildings]
  );

  const placeBuilding = useCallback(
    (buildingId: BuildingId, row: number, col: number) => {
      const def = BUILDINGS[buildingId];
      if (!def) return false;
      if (def.unlockLevel > sanctuary.scribeLevel) return false;
      const maxAllowed = getBuildingMaxCount(buildingId, sanctuary.scribeLevel);
      if (getBuildingCount(buildingId) >= maxAllowed) return false;
      if (!canPlaceFootprint(sanctuary.buildings, sanctuary.gridSize, buildingId, row, col)) return false;
      if (!canAfford(def.cost)) return false;

      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => ({
        ...prev,
        tutorialStep: prev.tutorialStep === 1 && buildingId === 'suzuri' ? 2 : prev.tutorialStep,
        resources: {
          pureInk: prev.resources.pureInk - (def.cost.pureInk ?? 0),
          cedarWood: prev.resources.cedarWood - (def.cost.cedarWood ?? 0),
          vermilionSeals: prev.resources.vermilionSeals - (def.cost.vermilionSeals ?? 0),
          blankScrolls: prev.resources.blankScrolls - (def.cost.blankScrolls ?? 0),
        },
        buildings: [
          ...prev.buildings,
          {
            instanceId: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            buildingId,
            row,
            col,
            level: 1,
            placedAt: Date.now(),
          },
        ],
      }));
      gainXp(10);
      return true;
    },
    [sanctuary.buildings, sanctuary.gridSize, sanctuary.scribeLevel, getBuildingCount, canAfford, gainXp]
  );

  const getBuildingUpgradeCost = useCallback(
    (b: PlacedBuilding): Partial<Resources> => {
      const def = BUILDINGS[b.buildingId];
      const lvl = b.level ?? 1;
      const mult = Math.pow(1.65, lvl);
      const localDiscount = bonuses.cellBonuses[`${b.row},${b.col}`]?.upgradeDiscountPct ?? 0;
      const discountMult = Math.max(0.5, 1 - localDiscount / 100);
      return {
        pureInk: Math.max(12, Math.round((def.cost.pureInk ?? 20) * mult * discountMult)),
        cedarWood: Math.max(10, Math.round((def.cost.cedarWood ?? 15) * mult * discountMult)),
        vermilionSeals: def.cost.vermilionSeals
          ? Math.max(1, Math.round(def.cost.vermilionSeals * lvl * discountMult))
          : 0,
      };
    },
    [bonuses.cellBonuses]
  );

  const upgradePlacedBuilding = useCallback(
    (instanceId: string) => {
      const target = sanctuary.buildings.find((b) => b.instanceId === instanceId);
      if (!target || target.buildingId === 'ink_path' || target.buildingId === 'calligraphic_bridge') {
        return false;
      }
      const cost = getBuildingUpgradeCost(target);
      if (!canAfford(cost)) return false;

      const nextLvl = (target.level ?? 1) + 1;
      soundEngine.playSuzuMerge(nextLvl);
      setSanctuary((prev) => ({
        ...prev,
        resources: {
          ...prev.resources,
          pureInk: prev.resources.pureInk - (cost.pureInk ?? 0),
          cedarWood: prev.resources.cedarWood - (cost.cedarWood ?? 0),
          vermilionSeals: prev.resources.vermilionSeals - (cost.vermilionSeals ?? 0),
        },
        buildings: prev.buildings.map((b) =>
          b.instanceId === instanceId ? { ...b, level: nextLvl } : b
        ),
      }));
      gainXp(10);
      return true;
    },
    [sanctuary.buildings, getBuildingUpgradeCost, canAfford, gainXp]
  );

  const moveBuilding = useCallback(
    (instanceId: string, toRow: number, toCol: number) => {
      const target = sanctuary.buildings.find((b) => b.instanceId === instanceId);
      if (!target) return false;
      const others = sanctuary.buildings.filter((b) => b.instanceId !== instanceId);
      if (!canPlaceFootprint(others, sanctuary.gridSize, target.buildingId, toRow, toCol)) return false;
      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => ({
        ...prev,
        buildings: prev.buildings.map((b) =>
          b.instanceId === instanceId ? { ...b, row: toRow, col: toCol } : b
        ),
      }));
      return true;
    },
    [sanctuary.buildings, sanctuary.gridSize]
  );

  const removeBuilding = useCallback((instanceId: string) => {
    setSanctuary((prev) => {
      const target = prev.buildings.find((b) => b.instanceId === instanceId);
      if (!target) return prev;
      const def = BUILDINGS[target.buildingId];
      soundEngine.playBrushAndTaiko();
      return {
        ...prev,
        resources: {
          ...prev.resources,
          pureInk: prev.resources.pureInk + Math.floor((def.cost.pureInk ?? 0) * 0.8),
          cedarWood: prev.resources.cedarWood + Math.floor((def.cost.cedarWood ?? 0) * 0.8),
          vermilionSeals: prev.resources.vermilionSeals + Math.floor((def.cost.vermilionSeals ?? 0) * 0.8),
        },
        buildings: prev.buildings.filter((b) => b.instanceId !== instanceId),
      };
    });
  }, []);

  const harvestBuildingBonus = useCallback((buildingId: BuildingId) => {
    const def = BUILDINGS[buildingId];
    if (!def?.baseProduction) return;
    soundEngine.playSuzuMerge(1);
    setSanctuary((prev) => ({
      ...prev,
      resources: {
        ...prev.resources,
        pureInk: prev.resources.pureInk + (def.baseProduction?.pureInk ? 8 : 0),
        cedarWood:
          prev.resources.cedarWood +
          (def.baseProduction?.cedarWood && def.baseProduction.cedarWood > 0 ? 8 : 0),
      },
    }));
  }, []);

  const expandGrid = useCallback(() => {
    if (sanctuary.gridSize >= 16) return false;
    if (sanctuary.scribeLevel < 5 && sanctuary.gridSize >= 8) return false;
    if (sanctuary.scribeLevel < 20 && sanctuary.gridSize >= 12) return false;
    if (sanctuary.resources.blankScrolls < 1) return false;

    soundEngine.playPentatonicFanfare();
    setSanctuary((prev) => ({
      ...prev,
      gridSize: prev.gridSize + 1,
      resources: { ...prev.resources, blankScrolls: prev.resources.blankScrolls - 1 },
    }));
    gainXp(25);
    return true;
  }, [sanctuary.gridSize, sanctuary.scribeLevel, sanctuary.resources.blankScrolls, gainXp]);

  const getUpgradeCost = useCallback(
    (family: CardFamily): Resources => {
      const rank = sanctuary.cardRanks[family] ?? 1;
      const mult = 1 - bonuses.upgradeDiscount;
      return {
        pureInk: Math.round(45 * Math.pow(1.6, rank - 1) * mult),
        cedarWood: Math.round(35 * Math.pow(1.6, rank - 1) * mult),
        vermilionSeals: Math.max(1, Math.round(rank * 2 * mult)),
        blankScrolls: 0,
      };
    },
    [sanctuary.cardRanks, bonuses.upgradeDiscount]
  );

  const upgradeCardFamily = useCallback(
    (family: CardFamily) => {
      const hasWorkshop = sanctuary.buildings.some((b) => b.buildingId === 'print_workshop');
      if (!hasWorkshop) return false;
      const cost = getUpgradeCost(family);
      if (!canAfford(cost)) return false;

      const nextRank = (sanctuary.cardRanks[family] ?? 1) + 1;
      soundEngine.playSuzuMerge(nextRank);
      setSanctuary((prev) => ({
        ...prev,
        resources: {
          ...prev.resources,
          pureInk: prev.resources.pureInk - cost.pureInk,
          cedarWood: prev.resources.cedarWood - cost.cedarWood,
          vermilionSeals: prev.resources.vermilionSeals - cost.vermilionSeals,
        },
        cardRanks: { ...prev.cardRanks, [family]: nextRank },
      }));
      gainXp(15);
      return true;
    },
    [sanctuary.buildings, sanctuary.cardRanks, getUpgradeCost, canAfford, gainXp]
  );

  // === HEROES, GACHA & FORGE ===
  const pullGacha = useCallback(
    (count: 1 | 10): GachaPullResult[] => {
      const isFree = count === 1 && sanctuary.freeGachaAvailable;
      const sealCost = isFree ? 0 : count === 1 ? 5 : 45;
      if (sanctuary.resources.vermilionSeals < sealCost) return [];

      const luckMult =
        Math.pow(2, sanctuary.celestialTalents?.gacha_luck ?? 0) *
        (1 + (bonuses.gachaEpicLegBonusPct ?? 0) * 5) *
        (bonuses.mythicGachaBonusMult ?? 1);
      const results: GachaPullResult[] = [];
      const nextOwned = { ...sanctuary.ownedHeroes };
      const nextSquad = [...sanctuary.activeSquad];

      for (let i = 0; i < count; i++) {
        const guaranteeRarePlus = count === 10 && i === count - 1;
        const heroId = rollGachaHero(guaranteeRarePlus, luckMult);
        const alreadyOwned = Boolean(nextOwned[heroId]);
        if (alreadyOwned) {
          nextOwned[heroId] = {
            level: nextOwned[heroId]!.level,
            shards: nextOwned[heroId]!.shards + 10,
          };
          results.push({ heroId, isNew: false, shardsGained: 10, rarity: HEROES[heroId].rarity });
        } else {
          nextOwned[heroId] = { level: 1, shards: 0 };
          const emptySlot = nextSquad.findIndex((s) => s === null);
          if (emptySlot !== -1) nextSquad[emptySlot] = heroId;
          results.push({ heroId, isNew: true, shardsGained: 0, rarity: HEROES[heroId].rarity });
        }
      }

      soundEngine.playPentatonicFanfare();
      setSanctuary((prev) => ({
        ...prev,
        freeGachaAvailable: isFree ? false : prev.freeGachaAvailable,
        tutorialStep: prev.tutorialStep === 2 ? 3 : prev.tutorialStep,
        stats: { ...prev.stats, totalGachaPulls: (prev.stats?.totalGachaPulls ?? 0) + count },
        resources: { ...prev.resources, vermilionSeals: prev.resources.vermilionSeals - sealCost },
        ownedHeroes: nextOwned,
        activeSquad: nextSquad,
      }));
      gainXp(count === 10 ? 40 : 10);
      return results;
    },
    [
      sanctuary.freeGachaAvailable,
      sanctuary.resources.vermilionSeals,
      sanctuary.ownedHeroes,
      sanctuary.activeSquad,
      sanctuary.celestialTalents,
      gainXp,
    ]
  );

  const levelUpHero = useCallback(
    (heroId: HeroId) => {
      const owned = sanctuary.ownedHeroes[heroId];
      if (!owned || owned.level >= 100) return false;
      const cost = getHeroLevelUpCost(heroId, owned.level, bonuses.heroUpgradeDiscountPct);
      if (!canAfford(cost)) return false;

      soundEngine.playSuzuMerge(2);
      setSanctuary((prev) => {
        const cur = prev.ownedHeroes[heroId];
        if (!cur) return prev;
        return {
          ...prev,
          resources: {
            ...prev.resources,
            pureInk: prev.resources.pureInk - cost.pureInk,
            cedarWood: prev.resources.cedarWood - cost.cedarWood,
            vermilionSeals: prev.resources.vermilionSeals - (cost.vermilionSeals ?? 0),
          },
          ownedHeroes: { ...prev.ownedHeroes, [heroId]: { ...cur, level: Math.min(100, cur.level + 1) } },
        };
      });
      gainXp(6);
      return true;
    },
    [sanctuary.ownedHeroes, bonuses.heroUpgradeDiscountPct, canAfford, gainXp]
  );

  const toggleSquadHero = useCallback((heroId: HeroId) => {
    setSanctuary((prev) => {
      if (!prev.ownedHeroes[heroId]) return prev;
      const next = [...prev.activeSquad];
      const existingIdx = next.indexOf(heroId);
      if (existingIdx !== -1) {
        if (next.filter(Boolean).length <= 1) return prev;
        next[existingIdx] = null;
      } else {
        const emptyIdx = next.findIndex((s) => s === null);
        if (emptyIdx === -1) return prev;
        next[emptyIdx] = heroId;
      }
      soundEngine.playBrushAndTaiko();
      return { ...prev, activeSquad: next };
    });
  }, []);

  const equipItem = useCallback((itemUid: string, heroId: HeroId) => {
    soundEngine.playBrushAndTaiko();
    setSanctuary((prev) => {
      const target = prev.inventory.find((i) => i.uid === itemUid);
      if (!target) return prev;
      const slot = EQUIPMENT_TEMPLATES[target.templateId]?.slot;
      return {
        ...prev,
        inventory: prev.inventory.map((it) => {
          if (it.uid === itemUid) return { ...it, equippedHeroId: heroId };
          if (it.equippedHeroId === heroId && EQUIPMENT_TEMPLATES[it.templateId]?.slot === slot) {
            return { ...it, equippedHeroId: undefined };
          }
          return it;
        }),
      };
    });
  }, []);

  const unequipItem = useCallback((itemUid: string) => {
    setSanctuary((prev) => ({
      ...prev,
      inventory: prev.inventory.map((it) => (it.uid === itemUid ? { ...it, equippedHeroId: undefined } : it)),
    }));
  }, []);

  const reinforceEquipment = useCallback(
    (itemUid: string) => {
      const item = sanctuary.inventory.find((i) => i.uid === itemUid);
      if (!item || item.level >= 15) return false;
      const disc = Math.max(0.5, 1 - (bonuses.forgeDiscountPct ?? 0));
      const cost = {
        pureInk: Math.round(20 * Math.pow(1.3, item.level) * disc),
        cedarWood: Math.round(15 * Math.pow(1.28, item.level) * disc),
      };
      if (!canAfford(cost)) return false;

      soundEngine.playSuzuMerge(2);
      setSanctuary((prev) => ({
        ...prev,
        stats: { ...prev.stats, totalEquipForged: (prev.stats?.totalEquipForged ?? 0) + 1 },
        resources: {
          ...prev.resources,
          pureInk: prev.resources.pureInk - cost.pureInk,
          cedarWood: prev.resources.cedarWood - cost.cedarWood,
        },
        inventory: prev.inventory.map((it) => (it.uid === itemUid ? { ...it, level: it.level + 1 } : it)),
      }));
      return true;
    },
    [sanctuary.inventory, canAfford]
  );

  const fuseEquipment = useCallback((templateId: string, rarity: HeroRarity) => {
    const rIdx = RARITY_ORDER.indexOf(rarity);
    if (rIdx < 0 || rIdx >= RARITY_ORDER.length - 1) return false;
    const nextRarity = RARITY_ORDER[rIdx + 1];

    let fused = false;
    setSanctuary((prev) => {
      const matches = prev.inventory.filter(
        (i) => i.templateId === templateId && i.rarity === rarity && !i.equippedHeroId
      );
      if (matches.length < 3) return prev;
      fused = true;
      const toRemove = new Set(matches.slice(0, 3).map((m) => m.uid));
      const newItem = {
        uid: `eq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        templateId,
        rarity: nextRarity,
        level: 0,
      };
      soundEngine.playPentatonicFanfare();
      return {
        ...prev,
        stats: { ...prev.stats, totalEquipForged: (prev.stats?.totalEquipForged ?? 0) + 1 },
        inventory: [...prev.inventory.filter((i) => !toRemove.has(i.uid)), newItem],
      };
    });
    return fused;
  }, []);

  // === ACHIEVEMENTS & PRESTIGE ===
  const claimAchievement = useCallback(
    (achievementId: string) => {
      const def = ACHIEVEMENTS.find((a) => a.id === achievementId);
      if (!def || sanctuary.claimedAchievements.includes(achievementId)) return false;
      const { current, target } = def.check(sanctuary);
      if (current < target) return false;

      soundEngine.playPentatonicFanfare();
      setSanctuary((prev) => ({
        ...prev,
        claimedAchievements: [...prev.claimedAchievements, achievementId],
        resources: {
          ...prev.resources,
          vermilionSeals: prev.resources.vermilionSeals + def.rewardSeals,
        },
      }));
      return true;
    },
    [sanctuary]
  );

  const buyCelestialTalent = useCallback((talentId: CelestialTalentId) => {
    const def = CELESTIAL_TALENTS.find((t) => t.id === talentId);
    if (!def) return false;
    let bought = false;
    setSanctuary((prev) => {
      const curLvl = prev.celestialTalents?.[talentId] ?? 0;
      if (curLvl >= def.maxLevel) return prev;
      const cost = Math.round(def.baseCost * Math.pow(1.7, curLvl));
      if (prev.celestialInk < cost) return prev;
      bought = true;
      soundEngine.playSuzuMerge(3);
      return {
        ...prev,
        celestialInk: prev.celestialInk - cost,
        celestialTalents: { ...prev.celestialTalents, [talentId]: curLvl + 1 },
      };
    });
    return bought;
  }, []);

  const performPrestige = useCallback(() => {
    const baseReward = getPrestigeRewardCelestialInk(sanctuary.highestStageReached);
    const reward = Math.round(baseReward * (bonuses.celestialPagodaMult ?? 1));
    if (reward <= 0) return false;

    soundEngine.playPentatonicFanfare();
    afkCombatRef.current = null;
    setExpedition(createInitialExpedition(1, 'campaign'));
    setMode('sanctuary');

    setSanctuary((prev) => {
      const startBonus = 1 + (prev.celestialTalents?.start_stage ?? 0) * 10;
      return {
        ...prev,
        gridSize: 6,
        buildings: INITIAL_SANCTUARY.buildings.map((b) => ({ ...b, placedAt: Date.now() })),
        resources: {
          pureInk: 100,
          cedarWood: 85,
          vermilionSeals: prev.resources.vermilionSeals + 5,
          blankScrolls: 0,
        },
        highestStageReached: startBonus,
        celestialInk: prev.celestialInk + reward,
        stats: { ...prev.stats, totalPrestiges: (prev.stats?.totalPrestiges ?? 0) + 1 },
      };
    });
    return true;
  }, [sanctuary.highestStageReached]);

  // === TUTORIAL & RESET ===
  const advanceFromPreamble = useCallback(() => setSanctuary((p) => ({ ...p, tutorialStep: 1 })), []);
  const skipTutorial = useCallback(() => setSanctuary((p) => ({ ...p, tutorialStep: -1 })), []);
  const restartTutorial = useCallback(() => {
    setSanctuary((p) => ({ ...p, tutorialStep: 0 }));
    setMode('sanctuary');
  }, []);
  const completeTutorialFinalStep = useCallback(() => {
    soundEngine.playPentatonicFanfare();
    setSanctuary((prev) => ({
      ...prev,
      tutorialStep: -1,
      resources: {
        ...prev.resources,
        pureInk: prev.resources.pureInk + 60,
        vermilionSeals: prev.resources.vermilionSeals + 5,
      },
    }));
    gainXp(50);
  }, [gainXp]);

  const resetSave = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSanctuary(INITIAL_SANCTUARY);
    setExpedition(createInitialExpedition(1, 'campaign'));
    afkCombatRef.current = null;
    setMode('sanctuary');
  }, []);

  // === INFINITE AFK SQUAD CAMPAIGN & 3 SPECIAL DUNGEONS ===
  const startExpedition = useCallback(
    (startStage = 1, dungeonMode: DungeonMode = 'campaign') => {
      const squad = sanctuary.activeSquad.filter((id): id is HeroId => Boolean(id));
      const finalSquad: HeroId[] = squad.length > 0 ? squad : ['kenta'];
      const initialPowers: EquippedPower[] = [makePower('lightning_blade', 1)];

      const sim = new AfkSquadSimulation(
        Math.max(1, startStage),
        finalSquad,
        sanctuary.ownedHeroes,
        bonuses,
        initialPowers,
        dungeonMode,
        sanctuary.inventory,
        sanctuary.celestialTalents
      );
      afkCombatRef.current = sim;

      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => ({
        ...prev,
        totalExpeditions: prev.totalExpeditions + 1,
        tutorialStep: prev.tutorialStep === 3 ? 4 : prev.tutorialStep,
      }));
      setExpedition({
        ...createInitialExpedition(Math.max(1, startStage), dungeonMode),
        active: true,
        powerSlots: initialPowers,
        harmony: bonuses.startingHarmonyBonus,
      });
      setMode('expedition');
    },
    [sanctuary.activeSquad, sanctuary.ownedHeroes, sanctuary.inventory, sanctuary.celestialTalents, bonuses]
  );

  useEffect(() => {
    if (afkCombatRef.current) {
      afkCombatRef.current.updateContext(
        sanctuary.ownedHeroes,
        bonuses,
        expedition.powerSlots,
        sanctuary.inventory,
        sanctuary.celestialTalents
      );
    }
  }, [sanctuary.ownedHeroes, sanctuary.inventory, sanctuary.celestialTalents, bonuses, expedition.powerSlots]);

  useEffect(() => {
    if (!expedition.active || mode !== 'expedition') return;

    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    let accInk = 0;
    let accWood = 0;
    let accSeals = 0;
    let accScrolls = 0;
    let accRunXp = 0;
    let accMasterXp = 0;
    let accKills = 0;
    let accDrops: ReturnType<typeof rollEquipmentDrop>[] = [];
    let clearedStageInfo: { stage: number; isBoss: boolean; dungeonMode: DungeonMode } | null = null;

    const flushSanctuaryLoot = () => {
      const pInk = accInk;
      const pWood = accWood;
      const pSeals = accSeals;
      const pScrolls = accScrolls;
      const pMasterXp = accMasterXp;
      const pKills = accKills;
      const pDrops = accDrops;
      const pClear = clearedStageInfo;

      accInk = 0;
      accWood = 0;
      accSeals = 0;
      accScrolls = 0;
      accMasterXp = 0;
      accKills = 0;
      accDrops = [];
      clearedStageInfo = null;

      if (pInk > 0 || pWood > 0 || pSeals > 0 || pScrolls > 0 || pKills > 0 || pClear || pDrops.length > 0) {
        setSanctuary((prev) => ({
          ...prev,
          highestStageReached:
            pClear && pClear.dungeonMode === 'campaign'
              ? Math.max(prev.highestStageReached, pClear.stage + 1)
              : prev.highestStageReached,
          stats: {
            ...prev.stats,
            bossTowerRecord:
              pClear && pClear.dungeonMode === 'boss_tower'
                ? Math.max(prev.stats?.bossTowerRecord ?? 0, pClear.stage)
                : prev.stats?.bossTowerRecord ?? 0,
          },
          inventory: mergeInventoryPreservingEquipped(prev.inventory, pDrops),
          totalEnemiesDefeated: prev.totalEnemiesDefeated + pKills,
          resources: {
            pureInk: prev.resources.pureInk + pInk,
            cedarWood: prev.resources.cedarWood + pWood,
            vermilionSeals: prev.resources.vermilionSeals + pSeals,
            blankScrolls: prev.resources.blankScrolls + pScrolls,
          },
        }));
      }
      if (pMasterXp > 0) gainXp(pMasterXp);
      return { pInk, pWood, pSeals, pScrolls, pKills, pDrops, pClear };
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const isPausedForChoice =
        expedition.status === 'blessing_choice' && !expedition.autoChoiceEnabled;

      if (
        expedition.status === 'fighting' &&
        !isPausedForChoice &&
        expedition.speed > 0 &&
        afkCombatRef.current
      ) {
        const dt = rawDt * expedition.speed;
        afkCombatRef.current.step(dt, {
          onEnemyKilled: (r) => {
            accInk += r.pureInk;
            accWood += r.wood;
            accSeals += r.seals;
            accRunXp += r.runXp;
            accMasterXp += r.masterXp;
            accKills += 1;
            if (Math.random() < r.equipDropChance) {
              const liveSt = afkCombatRef.current?.getSnapshot().stage ?? 1;
              accDrops.push(
                rollEquipmentDrop(liveSt, (sanctuary.celestialTalents?.equip_loot ?? 0) * 6)
              );
            }
          },
          onStageCleared: (info) => {
            accSeals += info.bonusSeals;
            accScrolls += info.bonusScrolls;
            accMasterXp += info.masterXp;
            clearedStageInfo = {
              stage: info.stage,
              isBoss: info.isMiniBoss || info.isLegendaryBoss,
              dungeonMode: info.dungeonMode,
            };
          },
          onDungeonTimerEnd: () => {
            flushSanctuaryLoot();
            soundEngine.playPentatonicFanfare();
            setSanctuary((prev) => ({
              ...prev,
              stats: {
                ...prev.stats,
                totalDungeonsCleared: (prev.stats?.totalDungeonsCleared ?? 0) + 1,
              },
            }));
            setExpedition((prev) => ({ ...prev, status: 'act_victory' }));
          },
          onSquadDefeated: () => {
            flushSanctuaryLoot();
            soundEngine.playBossRoar();
            setExpedition((prev) => ({ ...prev, status: 'defeat' }));
          },
        });

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.14) {
          uiSyncAccum = 0;
          const pRunXp = accRunXp;
          accRunXp = 0;
          const { pInk, pWood, pSeals, pScrolls, pKills, pDrops, pClear } = flushSanctuaryLoot();

          const snapNow = afkCombatRef.current?.getSnapshot();

          setExpedition((prev) => {
            if (prev.status !== 'fighting') return prev;
            let nextRunXp = prev.runXp + pRunXp;
            let nextRunLvl = prev.runLevel;
            let nextRunToNext = prev.runXpToNext;
            let nextPowerSlots = prev.powerSlots;
            let nextPending = prev.pendingPowerChoices;
            let nextStatus: ExpeditionState['status'] = prev.status;
            let nextHarmony = Math.min(100, prev.harmony + pKills * 3 * bonuses.harmonyGainMult);

            if (nextRunXp >= nextRunToNext) {
              nextRunXp -= nextRunToNext;
              nextRunLvl += 1;
              nextRunToNext = Math.round(nextRunToNext * 1.28 + 18);
              const choices = rollPowerChoices(3);

              if (prev.autoChoiceEnabled) {
                const existingIds = new Set(nextPowerSlots.map((s) => s.powerId));
                const pick = choices.find((c) => existingIds.has(c)) ?? choices[0];
                const added = addOrMergePowerIntoSlots(nextPowerSlots, pick, prev.autoMergeEnabled);
                const merged = prev.autoMergeEnabled
                  ? mergeAllIdenticalPowers(added.nextSlots)
                  : { nextSlots: added.nextSlots, merges: 0, lastIdx: added.mergedIdx, highestRank: added.maxRank, transcendentName: added.transcendentName };
                nextPowerSlots = merged.nextSlots;
                nextHarmony = Math.min(100, nextHarmony + 15);
                if (merged.merges > 0 || added.maxRank > 1) {
                  setSanctuary((s) => ({
                    ...s,
                    stats: {
                      ...s.stats,
                      totalFusions: (s.stats?.totalFusions ?? 0) + Math.max(1, merged.merges),
                      maxPowerRank: Math.max(s.stats?.maxPowerRank ?? 1, merged.highestRank, added.maxRank),
                    },
                  }));
                }
                setLastFusionNotice({ text: `Auto : ${added.notice}`, timestamp: Date.now() });
              } else {
                nextPending = choices;
                nextStatus = 'blessing_choice';
              }
            }

            return {
              ...prev,
              stage: snapNow?.stage ?? prev.stage,
              stageModifier: snapNow?.stageModifier ?? prev.stageModifier,
              timeRemaining: snapNow?.timeRemaining,
              runLevel: nextRunLvl,
              runXp: nextRunXp,
              runXpToNext: nextRunToNext,
              powerSlots: nextPowerSlots,
              pendingPowerChoices: nextPending,
              status: nextStatus,
              harmony: nextHarmony,
              droppedItemsCount: prev.droppedItemsCount + pDrops.length,
              stageClearBanner: pClear
                ? { stage: pClear.stage, isBoss: pClear.isBoss, timestamp: Date.now() }
                : prev.stageClearBanner,
              lootEarned: {
                pureInk: Math.round((prev.lootEarned.pureInk + pInk) * 10) / 10,
                cedarWood: Math.round((prev.lootEarned.cedarWood + pWood) * 10) / 10,
                vermilionSeals: prev.lootEarned.vermilionSeals + pSeals,
                blankScrolls: prev.lootEarned.blankScrolls + pScrolls,
              },
            };
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      flushSanctuaryLoot();
    };
  }, [
    expedition.active,
    expedition.status,
    expedition.speed,
    expedition.autoChoiceEnabled,
    expedition.stage,
    mode,
    bonuses.harmonyGainMult,
    sanctuary.celestialTalents,
    gainXp,
  ]);

  const setExpeditionSpeed = useCallback((speed: 0 | 1 | 2) => {
    setExpedition((prev) => ({ ...prev, speed }));
  }, []);

  const selectPowerChoice = useCallback((powerId: PowerId) => {
    soundEngine.playSuzuMerge(2);
    setExpedition((prev) => {
      const added = addOrMergePowerIntoSlots(prev.powerSlots, powerId, prev.autoMergeEnabled);
      if (added.transcendentName) soundEngine.playPentatonicFanfare();
      if (added.maxRank > 1) {
        setSanctuary((s) => ({
          ...s,
          stats: {
            ...s.stats,
            totalFusions: (s.stats?.totalFusions ?? 0) + 1,
            maxPowerRank: Math.max(s.stats?.maxPowerRank ?? 1, added.maxRank),
          },
        }));
      }
      setLastFusionNotice({ text: added.notice, timestamp: Date.now() });
      setLastFusedSlot({ idx: added.mergedIdx, timestamp: Date.now() });
      return {
        ...prev,
        powerSlots: added.nextSlots,
        pendingPowerChoices: null,
        status: 'fighting',
        harmony: Math.min(100, prev.harmony + 18),
      };
    });
  }, []);

  const interactPowerSlots = useCallback(
    (fromIdx: number, toIdx: number): 'fused' | 'moved' | 'swapped' | 'none' => {
      if (fromIdx === toIdx) return 'none';
      let outcome: 'fused' | 'moved' | 'swapped' | 'none' = 'none';
      setExpedition((prev) => {
        const src = prev.powerSlots[fromIdx];
        const dst = prev.powerSlots[toIdx];
        if (!src || !dst) return prev;
        const next = [...prev.powerSlots];

        if (src.powerId === dst.powerId && dst.rank < 10) {
          const nextRank = Math.min(10, src.rank + dst.rank);
          const nextStacks = (src.stacks ?? 1) + (dst.stacks ?? 1);
          next[toIdx] = { ...dst, rank: nextRank, stacks: nextStacks };
          next.splice(fromIdx, 1);
          const evo = checkTranscendentEvolutions(next);
          outcome = 'fused';
          soundEngine.playSuzuMerge(nextRank);
          if (evo.unlockedName) soundEngine.playPentatonicFanfare();
          setLastFusionNotice({
            text: evo.unlockedName
              ? `★ TRANSCENDANCE : ${evo.unlockedName} !`
              : `${POWERS[dst.powerId].name} → R.${nextRank} !`,
            timestamp: Date.now(),
          });
          setLastFusedSlot({ idx: Math.min(toIdx, evo.nextSlots.length - 1), timestamp: Date.now() });
          setSanctuary((s) => ({
            ...s,
            stats: {
              ...s.stats,
              totalFusions: (s.stats?.totalFusions ?? 0) + 1,
              maxPowerRank: Math.max(s.stats?.maxPowerRank ?? 1, nextRank),
            },
          }));
          gainXp(3);
          return { ...prev, harmony: Math.min(100, prev.harmony + 25), powerSlots: evo.nextSlots };
        }

        next[toIdx] = src;
        next[fromIdx] = dst;
        outcome = 'swapped';
        return { ...prev, powerSlots: next };
      });
      return outcome;
    },
    [gainXp]
  );

  const fuseAllPowers = useCallback(() => {
    let total = 0;
    setExpedition((prev) => {
      const { nextSlots, merges, lastIdx, highestRank, transcendentName } = mergeAllIdenticalPowers(
        prev.powerSlots
      );
      total = merges;
      if (merges > 0 || transcendentName) {
        soundEngine.playSuzuMerge(3);
        if (transcendentName) soundEngine.playPentatonicFanfare();
        setLastFusionNotice({
          text: transcendentName
            ? `★ TRANSCENDANCE : ${transcendentName} !`
            : `${merges} Fusion${merges > 1 ? 's' : ''} de Pouvoir !`,
          timestamp: Date.now(),
        });
        if (lastIdx >= 0) setLastFusedSlot({ idx: lastIdx, timestamp: Date.now() });
        setSanctuary((s) => ({
          ...s,
          stats: {
            ...s.stats,
            totalFusions: (s.stats?.totalFusions ?? 0) + merges,
            maxPowerRank: Math.max(s.stats?.maxPowerRank ?? 1, highestRank),
          },
        }));
        gainXp(3 * Math.max(1, merges));
        return { ...prev, powerSlots: nextSlots, harmony: Math.min(100, prev.harmony + merges * 20) };
      }
      return prev;
    });
    return total;
  }, [gainXp]);

  const discardPowerSlot = useCallback((idx: number) => {
    setExpedition((prev) => {
      if (!prev.powerSlots[idx] || prev.powerSlots.length <= 1) return prev;
      const next = prev.powerSlots.filter((_, i) => i !== idx);
      return { ...prev, powerSlots: next };
    });
  }, []);

  const toggleAutoChoice = useCallback(() => {
    setExpedition((prev) => {
      const nextAuto = !prev.autoChoiceEnabled;
      if (nextAuto && prev.pendingPowerChoices && prev.pendingPowerChoices.length > 0) {
        const added = addOrMergePowerIntoSlots(
          prev.powerSlots,
          prev.pendingPowerChoices[0],
          prev.autoMergeEnabled
        );
        const merged = prev.autoMergeEnabled
          ? mergeAllIdenticalPowers(added.nextSlots)
          : { nextSlots: added.nextSlots };
        return {
          ...prev,
          autoChoiceEnabled: true,
          powerSlots: merged.nextSlots,
          pendingPowerChoices: null,
          status: 'fighting',
        };
      }
      return { ...prev, autoChoiceEnabled: nextAuto };
    });
  }, []);

  const toggleAutoMerge = useCallback(() => {
    setExpedition((prev) => {
      const nextMerge = !prev.autoMergeEnabled;
      if (nextMerge) {
        const merged = mergeAllIdenticalPowers(prev.powerSlots);
        return { ...prev, autoMergeEnabled: true, powerSlots: merged.nextSlots };
      }
      return { ...prev, autoMergeEnabled: false };
    });
  }, []);

  const triggerDragonStroke = useCallback(() => {
    if (expedition.harmony < 100 || !afkCombatRef.current) return false;
    afkCombatRef.current.triggerDragonStroke();
    setExpedition((prev) => ({ ...prev, harmony: 0 }));
    return true;
  }, [expedition.harmony]);

  const retreatExpedition = useCallback(() => {
    afkCombatRef.current = null;
    setExpedition(createInitialExpedition(1, 'campaign'));
    setMode('sanctuary');
  }, []);

  const finishExpeditionModal = useCallback(() => {
    afkCombatRef.current = null;
    setExpedition(createInitialExpedition(1, 'campaign'));
    setMode('sanctuary');
  }, []);

  return (
    <GameContext.Provider
      value={{
        mode,
        setMode,
        uiScale,
        toggleUiScale,
        sanctuary,
        bonuses,
        expedition,
        afkCombatRef,
        lastFusionNotice,
        lastFusedSlot,
        levelUpNotice,
        guideTab,
        openGuide,
        closeGuide,
        heroesModalOpen,
        heroesModalTab,
        openHeroesModal,
        closeHeroesModal,
        pullGacha,
        levelUpHero,
        toggleSquadHero,
        equipItem,
        unequipItem,
        reinforceEquipment,
        fuseEquipment,
        endgameModalTab,
        openEndgameModal,
        closeEndgameModal,
        claimAchievement,
        buyCelestialTalent,
        performPrestige,
        claimableAchievementsCount,
        canAfford,
        getBuildingCount,
        placeBuilding,
        getBuildingUpgradeCost,
        upgradePlacedBuilding,
        moveBuilding,
        removeBuilding,
        harvestBuildingBonus,
        expandGrid,
        getUpgradeCost,
        upgradeCardFamily,
        resetSave,
        advanceFromPreamble,
        skipTutorial,
        restartTutorial,
        completeTutorialFinalStep,
        startExpedition,
        setExpeditionSpeed,
        selectPowerChoice,
        interactPowerSlots,
        fuseAllPowers,
        discardPowerSlot,
        toggleAutoChoice,
        toggleAutoMerge,
        triggerDragonStroke,
        retreatExpedition,
        finishExpeditionModal,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
