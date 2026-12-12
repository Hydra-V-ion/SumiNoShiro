import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { BUILDINGS, getBuildingMaxCount, getXpForNextLevel } from '../data/gameData';
import {
  getHeroLevelUpCost,
  HEROES,
  POWER_ORDER,
  POWERS,
  rollGachaHero,
} from '../data/heroesData';
import { AfkSquadSimulation } from '../engine/afkCombatEngine';
import { createEmptyLoot } from '../engine/combatEngine';
import { canPlaceFootprint, computeSanctuaryBonuses } from '../engine/synergyEngine';
import {
  BuildingId,
  CardFamily,
  EquippedPower,
  ExpeditionState,
  GachaPullResult,
  GameMode,
  GuideTab,
  HeroId,
  PlacedBuilding,
  PowerId,
  Resources,
  SanctuaryBonuses,
  SanctuaryState,
} from '../types/game';

const STORAGE_KEY = 'sumi-no-shiro-save-v1';

const INITIAL_SANCTUARY: SanctuaryState = {
  version: 8,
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

    return {
      version: 8,
      hasSeenV5Intro: true,
      gridSize: Math.max(6, Math.min(12, parsed.gridSize)),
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

let powerUidCounter = 1;
function makePower(powerId: PowerId, rank: 1 | 2 | 3 | 4 = 1): EquippedPower {
  return {
    uid: `pwr_${Date.now()}_${powerUidCounter++}`,
    powerId,
    rank,
  };
}

function rollPowerChoices(count = 3): PowerId[] {
  return [...POWER_ORDER].sort(() => Math.random() - 0.5).slice(0, count);
}

function addOrMergePowerIntoSlots(
  slots: (EquippedPower | null)[],
  powerId: PowerId
): { nextSlots: (EquippedPower | null)[]; mergedIdx: number; notice: string } {
  const next = [...slots];

  // Try to auto-merge with an existing Rank < 4 of same powerId first if full, or place in empty slot
  const emptyIdx = next.findIndex((s) => s === null);
  if (emptyIdx !== -1) {
    next[emptyIdx] = makePower(powerId, 1);
    return { nextSlots: next, mergedIdx: emptyIdx, notice: `Pouvoir : ${POWERS[powerId].name}` };
  }

  // If altar is full, try upgrading an existing matching power
  const matchIdx = next.findIndex((s) => s && s.powerId === powerId && s.rank < 4);
  if (matchIdx !== -1 && next[matchIdx]) {
    const nextRank = Math.min(4, next[matchIdx]!.rank + 1) as 1 | 2 | 3 | 4;
    next[matchIdx] = { ...next[matchIdx]!, rank: nextRank };
    return {
      nextSlots: next,
      mergedIdx: matchIdx,
      notice: `${POWERS[powerId].name} → Rang ${nextRank} !`,
    };
  }

  // Otherwise replace lowest rank slot
  let lowestIdx = 0;
  for (let i = 1; i < next.length; i++) {
    if ((next[i]?.rank ?? 0) < (next[lowestIdx]?.rank ?? 99)) {
      lowestIdx = i;
    }
  }
  next[lowestIdx] = makePower(powerId, 1);
  return { nextSlots: next, mergedIdx: lowestIdx, notice: `Pouvoir : ${POWERS[powerId].name}` };
}

function mergeAllIdenticalPowers(slots: (EquippedPower | null)[]): {
  nextSlots: (EquippedPower | null)[];
  merges: number;
  lastIdx: number;
} {
  const next = [...slots];
  let merges = 0;
  let lastIdx = -1;
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < next.length; i++) {
      const a = next[i];
      if (!a || a.rank >= 4) continue;
      for (let j = i + 1; j < next.length; j++) {
        const b = next[j];
        if (b && b.powerId === a.powerId && b.rank === a.rank) {
          next[i] = { ...a, rank: (a.rank + 1) as 1 | 2 | 3 | 4 };
          next[j] = null;
          merges += 1;
          lastIdx = i;
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
  }
  return { nextSlots: next, merges, lastIdx };
}

function createInitialExpedition(startStage = 1): ExpeditionState {
  return {
    active: false,
    actId: 1,
    stage: startStage,
    waveIndex: 0,
    speed: 1,
    runLevel: 1,
    runXp: 0,
    runXpToNext: 45,
    powerSlots: [makePower('lightning_blade', 1), null, null, null, null, null],
    pendingPowerChoices: null,
    autoChoiceEnabled: false,
    stageClearBanner: null,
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
  // Heroes & Gacha modal
  heroesModalOpen: boolean;
  heroesModalTab: 'squad' | 'gacha';
  openHeroesModal: (tab?: 'squad' | 'gacha') => void;
  closeHeroesModal: () => void;
  pullGacha: (count: 1 | 10) => GachaPullResult[];
  levelUpHero: (heroId: HeroId) => boolean;
  toggleSquadHero: (heroId: HeroId) => void;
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
  // AFK Squad Campaign actions
  startExpedition: (startStage?: number) => void;
  setExpeditionSpeed: (speed: 0 | 1 | 2) => void;
  selectPowerChoice: (powerId: PowerId) => void;
  interactPowerSlots: (fromIdx: number, toIdx: number) => 'fused' | 'moved' | 'swapped' | 'none';
  fuseAllPowers: () => number;
  discardPowerSlot: (idx: number) => void;
  toggleAutoChoice: () => void;
  triggerDragonStroke: () => boolean;
  retreatExpedition: () => void;
  finishExpeditionModal: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<GameMode>('sanctuary');
  const [uiScale, setUiScale] = useState<100 | 115>(100);
  const [sanctuary, setSanctuary] = useState<SanctuaryState>(loadSanctuary);
  const [expedition, setExpedition] = useState<ExpeditionState>(() => createInitialExpedition(1));
  const [lastFusionNotice, setLastFusionNotice] = useState<{ text: string; timestamp: number } | null>(null);
  const [lastFusedSlot, setLastFusedSlot] = useState<{ idx: number; timestamp: number } | null>(null);
  const [guideTab, setGuideTab] = useState<GuideTab | null>(null);
  const [heroesModalOpen, setHeroesModalOpen] = useState(false);
  const [heroesModalTab, setHeroesModalTab] = useState<'squad' | 'gacha'>('squad');
  const [levelUpNotice, setLevelUpNotice] = useState<{
    level: number;
    unlocks: string;
    timestamp: number;
  } | null>(null);

  const afkCombatRef = useRef<AfkSquadSimulation | null>(null);
  const sealFracRef = useRef(0);
  const xpFracRef = useRef(0);
  const bonuses = useMemo(() => computeSanctuaryBonuses(sanctuary.buildings), [sanctuary.buildings]);

  const openGuide = useCallback((tab: GuideTab) => setGuideTab(tab), []);
  const closeGuide = useCallback(() => setGuideTab(null), []);

  const openHeroesModal = useCallback((tab: 'squad' | 'gacha' = 'squad') => {
    setHeroesModalTab(tab);
    setHeroesModalOpen(true);
  }, []);
  const closeHeroesModal = useCallback(() => setHeroesModalOpen(false), []);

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
        if (level >= 5 && gridSize < 8) {
          gridSize = 8;
        }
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
      if (!canPlaceFootprint(sanctuary.buildings, sanctuary.gridSize, buildingId, row, col)) {
        return false;
      }
      if (!canAfford(def.cost)) return false;

      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => {
        let nextTut = prev.tutorialStep;
        if (prev.tutorialStep === 1 && buildingId === 'suzuri') nextTut = 2;

        return {
          ...prev,
          tutorialStep: nextTut,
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
        };
      });
      gainXp(15);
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
      if (
        !target ||
        target.buildingId === 'ink_path' ||
        target.buildingId === 'calligraphic_bridge'
      ) {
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
      gainXp(15);
      return true;
    },
    [sanctuary.buildings, getBuildingUpgradeCost, canAfford, gainXp]
  );

  const moveBuilding = useCallback(
    (instanceId: string, toRow: number, toCol: number) => {
      const target = sanctuary.buildings.find((b) => b.instanceId === instanceId);
      if (!target) return false;
      const others = sanctuary.buildings.filter((b) => b.instanceId !== instanceId);
      if (!canPlaceFootprint(others, sanctuary.gridSize, target.buildingId, toRow, toCol)) {
        return false;
      }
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
          vermilionSeals:
            prev.resources.vermilionSeals + Math.floor((def.cost.vermilionSeals ?? 0) * 0.8),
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
    if (sanctuary.gridSize >= 12) return false;
    if (sanctuary.scribeLevel < 5 && sanctuary.gridSize >= 8) return false;
    if (sanctuary.resources.blankScrolls < 1) return false;

    soundEngine.playPentatonicFanfare();
    setSanctuary((prev) => ({
      ...prev,
      gridSize: prev.gridSize + 1,
      resources: {
        ...prev.resources,
        blankScrolls: prev.resources.blankScrolls - 1,
      },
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
        cardRanks: {
          ...prev.cardRanks,
          [family]: nextRank,
        },
      }));
      gainXp(15);
      return true;
    },
    [sanctuary.buildings, sanctuary.cardRanks, getUpgradeCost, canAfford, gainXp]
  );

  // === HEROES & GACHA ===
  const pullGacha = useCallback(
    (count: 1 | 10): GachaPullResult[] => {
      const isFree = count === 1 && sanctuary.freeGachaAvailable;
      const sealCost = isFree ? 0 : count === 1 ? 5 : 45;
      if (sanctuary.resources.vermilionSeals < sealCost) return [];

      const results: GachaPullResult[] = [];
      const nextOwned = { ...sanctuary.ownedHeroes };
      const nextSquad = [...sanctuary.activeSquad];

      for (let i = 0; i < count; i++) {
        const guaranteeRarePlus = count === 10 && i === count - 1;
        const heroId = rollGachaHero(guaranteeRarePlus);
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
          if (emptySlot !== -1) {
            nextSquad[emptySlot] = heroId;
          }
          results.push({ heroId, isNew: true, shardsGained: 0, rarity: HEROES[heroId].rarity });
        }
      }

      soundEngine.playPentatonicFanfare();
      setSanctuary((prev) => ({
        ...prev,
        freeGachaAvailable: isFree ? false : prev.freeGachaAvailable,
        tutorialStep: prev.tutorialStep === 2 ? 3 : prev.tutorialStep,
        resources: {
          ...prev.resources,
          vermilionSeals: prev.resources.vermilionSeals - sealCost,
        },
        ownedHeroes: nextOwned,
        activeSquad: nextSquad,
      }));
      gainXp(count === 10 ? 40 : 10);
      return results;
    },
    [sanctuary.freeGachaAvailable, sanctuary.resources.vermilionSeals, sanctuary.ownedHeroes, sanctuary.activeSquad, gainXp]
  );

  const levelUpHero = useCallback(
    (heroId: HeroId) => {
      const owned = sanctuary.ownedHeroes[heroId];
      if (!owned || owned.level >= 100) return false;
      const cost = getHeroLevelUpCost(heroId, owned.level);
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
          },
          ownedHeroes: {
            ...prev.ownedHeroes,
            [heroId]: { ...cur, level: Math.min(100, cur.level + 1) },
          },
        };
      });
      gainXp(8);
      return true;
    },
    [sanctuary.ownedHeroes, canAfford, gainXp]
  );

  const toggleSquadHero = useCallback((heroId: HeroId) => {
    setSanctuary((prev) => {
      if (!prev.ownedHeroes[heroId]) return prev;
      const next = [...prev.activeSquad];
      const existingIdx = next.indexOf(heroId);
      if (existingIdx !== -1) {
        const activeCount = next.filter(Boolean).length;
        if (activeCount <= 1) return prev; // Keep at least 1 hero in squad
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

  // === TUTORIAL & RESET ===
  const advanceFromPreamble = useCallback(() => {
    setSanctuary((prev) => ({ ...prev, tutorialStep: 1 }));
  }, []);

  const skipTutorial = useCallback(() => {
    setSanctuary((prev) => ({ ...prev, tutorialStep: -1 }));
  }, []);

  const restartTutorial = useCallback(() => {
    setSanctuary((prev) => ({ ...prev, tutorialStep: 0 }));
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
    setExpedition(createInitialExpedition(1));
    afkCombatRef.current = null;
    setMode('sanctuary');
  }, []);

  // === INFINITE AFK SQUAD EXPEDITION ===
  const startExpedition = useCallback(
    (startStage = 1) => {
      const squad = sanctuary.activeSquad.filter((id): id is HeroId => Boolean(id));
      const finalSquad: HeroId[] = squad.length > 0 ? squad : ['kenta'];
      const initialPowers: (EquippedPower | null)[] = [
        makePower('lightning_blade', 1),
        null,
        null,
        null,
        null,
        null,
      ];

      const sim = new AfkSquadSimulation(
        Math.max(1, startStage),
        finalSquad,
        sanctuary.ownedHeroes,
        bonuses,
        initialPowers
      );
      afkCombatRef.current = sim;

      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => ({
        ...prev,
        totalExpeditions: prev.totalExpeditions + 1,
        tutorialStep: prev.tutorialStep === 3 ? 4 : prev.tutorialStep,
      }));
      setExpedition({
        ...createInitialExpedition(Math.max(1, startStage)),
        active: true,
        powerSlots: initialPowers,
        harmony: bonuses.startingHarmonyBonus,
      });
      setMode('expedition');
    },
    [sanctuary.activeSquad, sanctuary.ownedHeroes, bonuses]
  );

  // Sync powers & sanctuary bonuses into live AFK simulation
  useEffect(() => {
    if (afkCombatRef.current) {
      afkCombatRef.current.updateContext(sanctuary.ownedHeroes, bonuses, expedition.powerSlots);
    }
  }, [sanctuary.ownedHeroes, bonuses, expedition.powerSlots]);

  // Main 60fps AFK simulation loop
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
    let clearedStageInfo: { stage: number; isBoss: boolean } | null = null;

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
          },
          onStageCleared: (info) => {
            accSeals += info.bonusSeals;
            accScrolls += info.bonusScrolls;
            accMasterXp += info.masterXp;
            clearedStageInfo = {
              stage: info.stage,
              isBoss: info.isMiniBoss || info.isLegendaryBoss,
            };
          },
          onSquadDefeated: () => {
            soundEngine.playBossRoar();
            setExpedition((prev) => ({ ...prev, status: 'defeat' }));
          },
        });

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.14) {
          uiSyncAccum = 0;
          const pInk = accInk;
          const pWood = accWood;
          const pSeals = accSeals;
          const pScrolls = accScrolls;
          const pRunXp = accRunXp;
          const pMasterXp = accMasterXp;
          const pKills = accKills;
          const pClear = clearedStageInfo;

          accInk = 0;
          accWood = 0;
          accSeals = 0;
          accScrolls = 0;
          accRunXp = 0;
          accMasterXp = 0;
          accKills = 0;
          clearedStageInfo = null;

          // Immediately credit Sanctuary resources & Stage Record so AFK farming is always safe!
          if (pInk > 0 || pWood > 0 || pSeals > 0 || pScrolls > 0 || pKills > 0 || pClear) {
            setSanctuary((prev) => ({
              ...prev,
              highestStageReached: pClear
                ? Math.max(prev.highestStageReached, pClear.stage + 1)
                : prev.highestStageReached,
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

          const liveStage = afkCombatRef.current?.getSnapshot().stage ?? expedition.stage;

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
                // Pure AFK Auto-Choice: prefer matching existing power to merge, else first choice
                const existingIds = new Set(
                  nextPowerSlots.filter((s): s is EquippedPower => Boolean(s)).map((s) => s.powerId)
                );
                const pick = choices.find((c) => existingIds.has(c)) ?? choices[0];
                const added = addOrMergePowerIntoSlots(nextPowerSlots, pick);
                const merged = mergeAllIdenticalPowers(added.nextSlots);
                nextPowerSlots = merged.nextSlots;
                nextHarmony = Math.min(100, nextHarmony + 15);
                setLastFusionNotice({
                  text: `Auto : ${added.notice}`,
                  timestamp: Date.now(),
                });
              } else {
                nextPending = choices;
                nextStatus = 'blessing_choice';
              }
            }

            return {
              ...prev,
              stage: liveStage,
              runLevel: nextRunLvl,
              runXp: nextRunXp,
              runXpToNext: nextRunToNext,
              powerSlots: nextPowerSlots,
              pendingPowerChoices: nextPending,
              status: nextStatus,
              harmony: nextHarmony,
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
    return () => cancelAnimationFrame(rafId);
  }, [
    expedition.active,
    expedition.status,
    expedition.speed,
    expedition.autoChoiceEnabled,
    expedition.stage,
    mode,
    bonuses.harmonyGainMult,
    gainXp,
  ]);

  const setExpeditionSpeed = useCallback((speed: 0 | 1 | 2) => {
    setExpedition((prev) => ({ ...prev, speed }));
  }, []);

  const selectPowerChoice = useCallback((powerId: PowerId) => {
    soundEngine.playSuzuMerge(2);
    setExpedition((prev) => {
      const added = addOrMergePowerIntoSlots(prev.powerSlots, powerId);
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
        if (!src) return prev;
        const dst = prev.powerSlots[toIdx];
        const next = [...prev.powerSlots];

        if (!dst) {
          next[toIdx] = src;
          next[fromIdx] = null;
          outcome = 'moved';
          return { ...prev, powerSlots: next };
        }

        if (src.powerId === dst.powerId && src.rank === dst.rank && src.rank < 4) {
          const nextRank = (src.rank + 1) as 1 | 2 | 3 | 4;
          next[toIdx] = { ...dst, rank: nextRank };
          next[fromIdx] = null;
          outcome = 'fused';
          soundEngine.playSuzuMerge(nextRank);
          setLastFusionNotice({
            text: `${POWERS[dst.powerId].name} → Rang ${nextRank} !`,
            timestamp: Date.now(),
          });
          setLastFusedSlot({ idx: toIdx, timestamp: Date.now() });
          gainXp(5);
          return {
            ...prev,
            harmony: Math.min(100, prev.harmony + 25),
            powerSlots: next,
          };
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
      const { nextSlots, merges, lastIdx } = mergeAllIdenticalPowers(prev.powerSlots);
      total = merges;
      if (merges > 0) {
        soundEngine.playSuzuMerge(3);
        setLastFusionNotice({
          text: `${merges} Fusion${merges > 1 ? 's' : ''} de Pouvoir !`,
          timestamp: Date.now(),
        });
        if (lastIdx >= 0) setLastFusedSlot({ idx: lastIdx, timestamp: Date.now() });
        gainXp(5 * merges);
        return {
          ...prev,
          powerSlots: nextSlots,
          harmony: Math.min(100, prev.harmony + merges * 20),
        };
      }
      return prev;
    });
    return total;
  }, [gainXp]);

  const discardPowerSlot = useCallback((idx: number) => {
    setExpedition((prev) => {
      if (!prev.powerSlots[idx]) return prev;
      const next = [...prev.powerSlots];
      next[idx] = null;
      return { ...prev, powerSlots: next };
    });
  }, []);

  const toggleAutoChoice = useCallback(() => {
    setExpedition((prev) => {
      const nextAuto = !prev.autoChoiceEnabled;
      // If toggling ON while a modal choice is pending, auto-pick immediately!
      if (nextAuto && prev.pendingPowerChoices && prev.pendingPowerChoices.length > 0) {
        const added = addOrMergePowerIntoSlots(prev.powerSlots, prev.pendingPowerChoices[0]);
        const merged = mergeAllIdenticalPowers(added.nextSlots);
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

  const triggerDragonStroke = useCallback(() => {
    if (expedition.harmony < 100 || !afkCombatRef.current) return false;
    afkCombatRef.current.triggerDragonStroke();
    setExpedition((prev) => ({ ...prev, harmony: 0 }));
    return true;
  }, [expedition.harmony]);

  const retreatExpedition = useCallback(() => {
    afkCombatRef.current = null;
    setExpedition(createInitialExpedition(1));
    setMode('sanctuary');
  }, []);

  const finishExpeditionModal = useCallback(() => {
    afkCombatRef.current = null;
    setExpedition(createInitialExpedition(1));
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
