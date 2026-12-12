import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { ACTS, BLESSINGS, BUILDINGS, CARDS, getXpForNextLevel } from '../data/gameData';
import { CombatSimulation, createEmptyLoot } from '../engine/combatEngine';
import {
  canCardsFuse,
  canPlaceFootprint,
  computeSanctuaryBonuses,
  getCodexRecipeId,
  getEffectiveUnitStats,
  getOfudaDisplayName,
  RANK_FUSIONS,
  resolveCardFusion,
} from '../engine/synergyEngine';
import {
  BuildingId,
  CardFamily,
  ExpeditionState,
  GameMode,
  GuideTab,
  LaneIndex,
  OfudaCard,
  PlacedBuilding,
  RelicId,
  Resources,
  SanctuaryBonuses,
  SanctuaryState,
} from '../types/game';

const STORAGE_KEY = 'sumi-no-shiro-save-v1';

const INITIAL_SANCTUARY: SanctuaryState = {
  version: 5,
  hasSeenV5Intro: true,
  gridSize: 6,
  buildings: [
    { instanceId: 'b_init_1', buildingId: 'bamboo_forest', row: 2, col: 2, level: 1, placedAt: Date.now() },
  ],
  resources: {
    pureInk: 65,
    cedarWood: 55,
    vermilionSeals: 3,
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
  unlockedRelics: [],
  discoveredRecipes: [],
  scribeLevel: 1,
  scribeXp: 0,
  tutorialStep: 0, // Step 0 = Lore Preamble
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
    const isOldVersion = (parsed.version ?? 1) < 4;
    let tut = parsed.tutorialStep ?? 0;
    if (isOldVersion && tut === 0) {
      tut = -1;
    }
    if (!parsed.hasSeenV5Intro) {
      tut = 0; // Show centered V5 Welcome Modal on first V5 launch
    }
    return {
      version: 5,
      hasSeenV5Intro: true,
      gridSize: Math.max(6, Math.min(12, parsed.gridSize)),
      buildings: parsed.buildings.map((b) => ({ ...b, level: b.level ?? 1 })),
      resources: {
        pureInk: parsed.resources?.pureInk ?? 65,
        cedarWood: parsed.resources?.cedarWood ?? 55,
        vermilionSeals: parsed.resources?.vermilionSeals ?? 3,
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
      unlockedRelics: parsed.unlockedRelics ?? [],
      discoveredRecipes: parsed.discoveredRecipes ?? [],
      scribeLevel: parsed.scribeLevel ?? 1,
      scribeXp: parsed.scribeXp ?? 0,
      tutorialStep: tut,
      totalExpeditions: parsed.totalExpeditions ?? 0,
      totalEnemiesDefeated: parsed.totalEnemiesDefeated ?? 0,
    };
  } catch {
    return INITIAL_SANCTUARY;
  }
}

interface GameContextValue {
  mode: GameMode;
  setMode: (m: GameMode) => void;
  uiScale: 100 | 115;
  toggleUiScale: () => void;
  sanctuary: SanctuaryState;
  bonuses: SanctuaryBonuses;
  expedition: ExpeditionState;
  combatRef: React.MutableRefObject<CombatSimulation | null>;
  lastFusionNotice: { text: string; timestamp: number } | null;
  lastFusedSlot: { idx: number; timestamp: number } | null;
  levelUpNotice: { level: number; unlocks: string; timestamp: number } | null;
  guideTab: GuideTab | null;
  openGuide: (tab: GuideTab) => void;
  closeGuide: () => void;
  // Sanctuary actions
  canAfford: (cost: Partial<Resources>) => boolean;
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
  // Expedition actions
  startExpedition: (actId: number) => void;
  setExpeditionSpeed: (speed: 0 | 1 | 2) => void;
  manualDrawCard: () => boolean;
  interactWorkSlots: (fromIdx: number, toIdx: number) => 'fused' | 'moved' | 'swapped' | 'none';
  fuseAllPairs: () => number;
  activateSupportCard: (workIdx: number) => boolean;
  triggerDragonStroke: () => boolean;
  deployToSummonSlot: (workIdx: number, summonIdx: number) => boolean;
  discardWorkSlot: (workIdx: number) => void;
  clearSummonSlot: (summonIdx: number) => void;
  selectBlessing: (blessingId: string) => void;
  retreatExpedition: () => void;
  finishExpeditionModal: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

let cardUidCounter = 1;
function makeCard(cardId: string): OfudaCard {
  return {
    uid: `ofuda_${Date.now()}_${cardUidCounter++}`,
    cardId,
    createdAt: Date.now(),
  };
}

function createInitialExpedition(slotCount = 6): ExpeditionState {
  return {
    active: false,
    actId: 1,
    waveIndex: 0,
    speed: 1,
    expeditionInk: 38,
    maxExpeditionInk: 110,
    drawCooldown: 1.4,
    drawInterval: 3.1,
    harmony: 0,
    workSlots: Array.from({ length: slotCount }, () => null),
    summonSlots: [null, null, null],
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
  3: 'Glyphes, Jardin de Cerisiers, Pont Calligraphique, Tour aux Lanternes & Taiko !',
  4: 'Atelier d’Estampes, Caserne des Lanciers, Armurerie, Moine & Shikigami !',
  5: 'Acte IV (Pont des Soupirs), Papeterie, Autel de Glyphes, Grille 8×8+, Ninja & Colosse !',
  6: 'Observatoire Astral, Écurie des Coursiers d’Ombre & Cavalier d’Encre !',
  7: 'Acte V (Forges Souterraines), Fonderie de Cloches & Bibliothèque Interdite (2×2) !',
  8: 'Jardin de Pierres Secs Karesansui (2×2) débloqué !',
  9: 'Acte VI (Sanctuaire Céleste Inversé) & Grand Château Tenshu (2×2) !',
};

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<GameMode>('sanctuary');
  const [uiScale, setUiScale] = useState<100 | 115>(100);
  const [sanctuary, setSanctuary] = useState<SanctuaryState>(loadSanctuary);
  const [expedition, setExpedition] = useState<ExpeditionState>(() => createInitialExpedition(6));
  const [lastFusionNotice, setLastFusionNotice] = useState<{ text: string; timestamp: number } | null>(
    null
  );
  const [lastFusedSlot, setLastFusedSlot] = useState<{ idx: number; timestamp: number } | null>(null);
  const [guideTab, setGuideTab] = useState<GuideTab | null>(null);
  const [levelUpNotice, setLevelUpNotice] = useState<{
    level: number;
    unlocks: string;
    timestamp: number;
  } | null>(null);

  const combatRef = useRef<CombatSimulation | null>(null);
  const sealFracRef = useRef(0);
  const xpFracRef = useRef(0);
  const bonuses = useMemo(() => computeSanctuaryBonuses(sanctuary.buildings), [sanctuary.buildings]);

  const openGuide = useCallback((tab: GuideTab) => {
    setGuideTab(tab);
  }, []);

  const closeGuide = useCallback(() => {
    setGuideTab(null);
  }, []);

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

  // Passive sanctuary production tick (including Scroll Fragments, Vermilion Seals & Zen Tea XP!)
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

      if (earnedXp > 0) {
        gainXp(earnedXp);
      }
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

  const recordRecipe = useCallback((recipeId: string | null) => {
    if (!recipeId) return;
    setSanctuary((prev) => {
      if (prev.discoveredRecipes.includes(recipeId)) return prev;
      return { ...prev, discoveredRecipes: [...prev.discoveredRecipes, recipeId] };
    });
  }, []);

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

  const placeBuilding = useCallback(
    (buildingId: BuildingId, row: number, col: number) => {
      const def = BUILDINGS[buildingId];
      if (!def) return false;
      if (def.unlockLevel > sanctuary.scribeLevel) return false;
      if (!canPlaceFootprint(sanctuary.buildings, sanctuary.gridSize, buildingId, row, col)) {
        return false;
      }
      if (!canAfford(def.cost)) return false;

      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => {
        let nextTut = prev.tutorialStep;
        if (prev.tutorialStep === 1 && buildingId === 'suzuri') nextTut = 2;
        else if (prev.tutorialStep === 2 && buildingId === 'calligraphy_dojo') nextTut = 3;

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
    [sanctuary.buildings, sanctuary.gridSize, sanctuary.scribeLevel, canAfford, gainXp]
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
        pureInk: prev.resources.pureInk + 50,
      },
    }));
    gainXp(50);
  }, [gainXp]);

  const resetSave = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSanctuary(INITIAL_SANCTUARY);
    setExpedition(createInitialExpedition(6));
    combatRef.current = null;
    setMode('sanctuary');
  }, []);

  // === EXPEDITION LOGIC ===
  const rollRandomCardId = useCallback(
    (glyphBonus: number, level: number, cavalryUnlocked: boolean): string => {
      const r = Math.random();
      const canGlyph = level >= 3;
      const glyphChance = canGlyph ? 0.25 + glyphBonus : 0;

      if (r < glyphChance) {
        const glyphs = [
          'glyph_lightning',
          'glyph_stone',
          'glyph_wind',
          'glyph_vermilion',
          'glyph_mist',
          ...(level >= 4 ? ['glyph_duplication', 'transmute_talisman'] : []),
        ];
        return glyphs[Math.floor(Math.random() * glyphs.length)];
      }

      const unlockedSupports = [
        'calligraphy_slash',
        'ink_barrier',
        'ink_overcharge',
        'bamboo_barricade',
        'ink_storm_seal',
        'haste_seal',
      ].filter((id) => CARDS[id].unlockLevel <= level);

      if (unlockedSupports.length > 0 && r < glyphChance + 0.17) {
        return unlockedSupports[Math.floor(Math.random() * unlockedSupports.length)];
      }

      const unlockedUnits = [
        'ashigaru',
        'archer',
        'taiko_drummer',
        'monk',
        'shikigami_summoner',
        'ninja',
        'komainu',
        ...(cavalryUnlocked ? ['ink_cavalry'] : []),
      ].filter((id) => CARDS[id].unlockLevel <= level);
      return unlockedUnits[Math.floor(Math.random() * unlockedUnits.length)] ?? 'ashigaru';
    },
    []
  );

  const startExpedition = useCallback(
    (actId: number) => {
      const actDef = ACTS.find((a) => a.id === actId);
      if (actDef && actDef.minLevel > sanctuary.scribeLevel) return;

      const hasInkwell = sanctuary.unlockedRelics.includes('obsidian_inkwell');
      const hasWolfBrush = sanctuary.unlockedRelics.includes('wolf_brush');
      const hasVoidCrown = sanctuary.unlockedRelics.includes('void_crown');
      const hasStormFan = sanctuary.unlockedRelics.includes('storm_fan');
      const slotCount = Math.min(8, 6 + (hasInkwell ? 1 : 0) + bonuses.extraMatSlots);
      const drawInterval = hasWolfBrush ? 2.65 : 3.1;
      const startInk = 42 + bonuses.expeditionInkStartBonus;
      const startHarmony = Math.min(100, bonuses.startingHarmonyBonus + (hasVoidCrown ? 50 : 0));

      const isTutStep3 = sanctuary.tutorialStep === 3;
      const initialCards: (OfudaCard | null)[] = Array.from({ length: slotCount }, () => null);
      if (isTutStep3) {
        initialCards[0] = makeCard('ashigaru');
        initialCards[1] = makeCard('ashigaru');
        initialCards[2] = makeCard('calligraphy_slash');
      } else {
        initialCards[0] = makeCard('ashigaru');
        initialCards[1] = makeCard('archer');
        initialCards[2] = makeCard('calligraphy_slash');
        initialCards[3] = makeCard(
          rollRandomCardId(bonuses.glyphDrawChanceBonus, sanctuary.scribeLevel, bonuses.cavalryUnlocked)
        );
      }

      const sim = new CombatSimulation(actId, 0, bonuses, sanctuary.cardRanks, []);
      const starterUnit = makeCard('ashigaru');
      sim.spawnPlayerUnit(starterUnit, 1);
      combatRef.current = sim;

      soundEngine.playBrushAndTaiko();
      setSanctuary((prev) => ({
        ...prev,
        totalExpeditions: prev.totalExpeditions + 1,
        tutorialStep: prev.tutorialStep === 3 ? 4 : prev.tutorialStep,
      }));
      setExpedition({
        active: true,
        actId,
        waveIndex: 0,
        speed: 1,
        expeditionInk: startInk,
        maxExpeditionInk: 110 + bonuses.expeditionInkStartBonus,
        drawCooldown: 2.0,
        drawInterval,
        harmony: startHarmony,
        workSlots: initialCards,
        summonSlots: [
          null,
          {
            card: starterUnit,
            cooldownRemaining: 1.2,
            cooldownTotal: hasStormFan ? 3.0 : 3.6,
          },
          null,
        ],
        hasteRemaining: 0,
        overchargeRemaining: 0,
        activeBlessings: [],
        pendingBlessingChoices: null,
        lootEarned: createEmptyLoot(),
        status: 'fighting',
      });
      setMode('expedition');
    },
    [
      bonuses,
      sanctuary.cardRanks,
      sanctuary.unlockedRelics,
      sanctuary.scribeLevel,
      sanctuary.tutorialStep,
      rollRandomCardId,
    ]
  );

  useEffect(() => {
    if (combatRef.current) {
      combatRef.current.updateContext(bonuses, sanctuary.cardRanks, expedition.activeBlessings);
    }
  }, [bonuses, sanctuary.cardRanks, expedition.activeBlessings]);

  useEffect(() => {
    if (!expedition.active || mode !== 'expedition') return;

    let rafId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    let inkAccum = 0;
    let lootPureInk = 0;
    let lootWood = 0;
    let lootSeals = 0;
    let enemiesKilledCount = 0;

    const imperialSealMult = sanctuary.unlockedRelics.includes('imperial_seal') ? 1.25 : 1;

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (expedition.status === 'fighting' && expedition.speed > 0 && combatRef.current) {
        const dt = rawDt * expedition.speed;
        const sim = combatRef.current;

        sim.step(dt, {
          onEnemyKilled: (r) => {
            inkAccum += r.ink;
            lootPureInk += r.pureInk * imperialSealMult;
            lootWood += r.wood * imperialSealMult;
            lootSeals += Math.round(r.seals * imperialSealMult);
            enemiesKilledCount += 1;
          },
          onWaveCleared: () => {
            soundEngine.playPentatonicFanfare();
            const act = ACTS.find((a) => a.id === expedition.actId) ?? ACTS[0];
            const isLastWave = expedition.waveIndex >= act.waves.length - 1;
            if (isLastWave) {
              gainXp(150);
              setExpedition((prev) => ({
                ...prev,
                status: 'act_victory',
                lootEarned: {
                  pureInk: Math.round((prev.lootEarned.pureInk + lootPureInk) * 10) / 10,
                  cedarWood: Math.round((prev.lootEarned.cedarWood + lootWood) * 10) / 10,
                  vermilionSeals: prev.lootEarned.vermilionSeals + lootSeals + act.clearRewardSeals,
                  blankScrolls: prev.lootEarned.blankScrolls + act.clearRewardScrolls,
                },
              }));
            } else {
              gainXp(25);
              const pool = [...BLESSINGS].sort(() => Math.random() - 0.5).slice(0, 3);
              setExpedition((prev) => ({
                ...prev,
                status: 'blessing_choice',
                pendingBlessingChoices: pool,
              }));
            }
          },
          onGateDestroyed: () => {
            soundEngine.playBossRoar();
            setExpedition((prev) => ({ ...prev, status: 'defeat' }));
          },
        });

        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.12) {
          const stepDt = uiSyncAccum;
          uiSyncAccum = 0;

          const pendingInk = inkAccum;
          const pInk = lootPureInk;
          const pWood = lootWood;
          const pSeals = lootSeals;
          const pKills = enemiesKilledCount;
          inkAccum = 0;
          lootPureInk = 0;
          lootWood = 0;
          lootSeals = 0;
          enemiesKilledCount = 0;

          if (pKills > 0) {
            setSanctuary((prev) => ({
              ...prev,
              totalEnemiesDefeated: prev.totalEnemiesDefeated + pKills,
            }));
          }

          setExpedition((prev) => {
            if (prev.status !== 'fighting') return prev;

            let inkRegen = 2.6 + bonuses.expeditionInkRegenBonus;
            let drawSpeedMult = prev.overchargeRemaining > 0 ? 2 : 1;
            let doubleSummonChance = 0;

            for (const bId of prev.activeBlessings) {
              const b = BLESSINGS.find((x) => x.id === bId);
              if (!b) continue;
              if (b.effectType === 'ink_regen') inkRegen += b.value;
              if (b.effectType === 'draw_speed') drawSpeedMult += b.value;
              if (b.effectType === 'double_summon') doubleSummonChance += b.value;
            }

            let nextInk = Math.min(
              prev.maxExpeditionInk,
              prev.expeditionInk + inkRegen * stepDt + pendingInk
            );
            let nextDrawCd = prev.drawCooldown - stepDt * drawSpeedMult;
            const nextWorkSlots = [...prev.workSlots];

            const emptyIdx = nextWorkSlots.findIndex((s) => s === null);
            if (nextDrawCd <= 0 && emptyIdx !== -1 && nextInk >= 10) {
              const newCardId = rollRandomCardId(
                bonuses.glyphDrawChanceBonus,
                sanctuary.scribeLevel,
                bonuses.cavalryUnlocked
              );
              nextWorkSlots[emptyIdx] = makeCard(newCardId);
              nextInk -= 10;
              nextDrawCd = prev.drawInterval;
            } else if (nextDrawCd < 0) {
              nextDrawCd = 0;
            }

            const nextHaste = Math.max(0, prev.hasteRemaining - stepDt);
            const nextOvercharge = Math.max(0, prev.overchargeRemaining - stepDt);
            const summonDt = nextHaste > 0 ? stepDt * 2 : stepDt;

            const nextSummonSlots = prev.summonSlots.map((slot, laneIdx) => {
              if (!slot) return null;
              let cd = slot.cooldownRemaining - summonDt;
              const lane = (Math.min(2, Math.max(0, laneIdx)) as LaneIndex);
              if (cd <= 0 && combatRef.current) {
                combatRef.current.spawnPlayerUnit(slot.card, lane);
                if (doubleSummonChance > 0 && Math.random() < doubleSummonChance) {
                  combatRef.current.spawnPlayerUnit(slot.card, lane);
                }
                cd = slot.cooldownTotal;
              }
              return { ...slot, cooldownRemaining: cd };
            });

            return {
              ...prev,
              expeditionInk: nextInk,
              drawCooldown: nextDrawCd,
              hasteRemaining: nextHaste,
              overchargeRemaining: nextOvercharge,
              workSlots: nextWorkSlots,
              summonSlots: nextSummonSlots,
              lootEarned: {
                pureInk: Math.round((prev.lootEarned.pureInk + pInk) * 10) / 10,
                cedarWood: Math.round((prev.lootEarned.cedarWood + pWood) * 10) / 10,
                vermilionSeals: prev.lootEarned.vermilionSeals + pSeals,
                blankScrolls: prev.lootEarned.blankScrolls,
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
    expedition.actId,
    expedition.waveIndex,
    mode,
    bonuses,
    sanctuary.scribeLevel,
    sanctuary.unlockedRelics,
    rollRandomCardId,
    gainXp,
  ]);

  const setExpeditionSpeed = useCallback((speed: 0 | 1 | 2) => {
    setExpedition((prev) => ({ ...prev, speed }));
  }, []);

  const manualDrawCard = useCallback(() => {
    let drew = false;
    setExpedition((prev) => {
      const emptyIdx = prev.workSlots.findIndex((s) => s === null);
      if (emptyIdx === -1 || prev.expeditionInk < 8) return prev;
      const nextSlots = [...prev.workSlots];
      nextSlots[emptyIdx] = makeCard(
        rollRandomCardId(bonuses.glyphDrawChanceBonus, sanctuary.scribeLevel, bonuses.cavalryUnlocked)
      );
      drew = true;
      soundEngine.playBrushAndTaiko();
      return {
        ...prev,
        expeditionInk: prev.expeditionInk - 8,
        workSlots: nextSlots,
      };
    });
    return drew;
  }, [bonuses.glyphDrawChanceBonus, bonuses.cavalryUnlocked, sanctuary.scribeLevel, rollRandomCardId]);

  const interactWorkSlots = useCallback(
    (fromIdx: number, toIdx: number): 'fused' | 'moved' | 'swapped' | 'none' => {
      if (fromIdx === toIdx) return 'none';
      let outcome: 'fused' | 'moved' | 'swapped' | 'none' = 'none';

      setExpedition((prev) => {
        const src = prev.workSlots[fromIdx];
        if (!src) return prev;
        const dst = prev.workSlots[toIdx];
        const nextSlots = [...prev.workSlots];

        if (!dst) {
          nextSlots[toIdx] = src;
          nextSlots[fromIdx] = null;
          outcome = 'moved';
          return { ...prev, workSlots: nextSlots };
        }

        // Special Utility: Glyphe de Duplication
        if (src.cardId === 'glyph_duplication' || dst.cardId === 'glyph_duplication') {
          const targetCard = src.cardId === 'glyph_duplication' ? dst : src;
          const dupIdx = src.cardId === 'glyph_duplication' ? fromIdx : toIdx;
          nextSlots[dupIdx] = {
            ...targetCard,
            uid: `ofuda_${Date.now()}_${cardUidCounter++}`,
          };
          soundEngine.playSuzuMerge(2);
          setLastFusionNotice({
            text: `Duplication : ${getOfudaDisplayName(targetCard)}`,
            timestamp: Date.now(),
          });
          outcome = 'fused';
          return { ...prev, workSlots: nextSlots };
        }

        // Special Utility: Talisman de Transmutation
        if (src.cardId === 'transmute_talisman' || dst.cardId === 'transmute_talisman') {
          const targetCard = src.cardId === 'transmute_talisman' ? dst : src;
          const targetDef = CARDS[targetCard.cardId];
          if (targetDef && targetDef.kind === 'unit') {
            const nextRank = Math.min(4, targetDef.rank + 1);
            const candidates = Object.values(CARDS).filter(
              (c) => c.kind === 'unit' && c.rank === nextRank
            );
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            if (pick) {
              nextSlots[toIdx] = makeCard(pick.id);
              nextSlots[fromIdx] = null;
              soundEngine.playSuzuMerge(nextRank);
              setLastFusionNotice({
                text: `Transmutation → ${pick.name}`,
                timestamp: Date.now(),
              });
              outcome = 'fused';
              return { ...prev, workSlots: nextSlots };
            }
          }
        }

        if (canCardsFuse(src, dst)) {
          const fused = resolveCardFusion(src, dst);
          if (fused) {
            const recipeId = getCodexRecipeId(src, dst);
            recordRecipe(recipeId);
            nextSlots[toIdx] = fused;
            nextSlots[fromIdx] = null;
            outcome = 'fused';
            const rank = CARDS[fused.cardId]?.rank ?? 2;
            soundEngine.playSuzuMerge(rank);
            setLastFusionNotice({
              text: `Fusion : ${getOfudaDisplayName(fused)}`,
              timestamp: Date.now(),
            });
            setLastFusedSlot({ idx: toIdx, timestamp: Date.now() });
            gainXp(5);
            setSanctuary((s) => (s.tutorialStep === 4 ? { ...s, tutorialStep: 5 } : s));
            return {
              ...prev,
              harmony: Math.min(100, prev.harmony + Math.round(25 * bonuses.harmonyGainMult)),
              workSlots: nextSlots,
            };
          }
        }

        nextSlots[toIdx] = src;
        nextSlots[fromIdx] = dst;
        outcome = 'swapped';
        return { ...prev, workSlots: nextSlots };
      });

      return outcome;
    },
    [gainXp, recordRecipe, bonuses.harmonyGainMult]
  );

  const fuseAllPairs = useCallback(() => {
    let totalFusions = 0;
    let lastMergedIdx = -1;
    setExpedition((prev) => {
      const slots = [...prev.workSlots];
      let mergedAny = true;
      while (mergedAny) {
        mergedAny = false;
        for (let i = 0; i < slots.length; i++) {
          const a = slots[i];
          if (!a || !RANK_FUSIONS[a.cardId]) continue;
          for (let j = i + 1; j < slots.length; j++) {
            const b = slots[j];
            if (!b) continue;
            if (a.cardId === b.cardId) {
              const fused = resolveCardFusion(a, b);
              if (fused) {
                recordRecipe(getCodexRecipeId(a, b));
                slots[i] = fused;
                slots[j] = null;
                lastMergedIdx = i;
                totalFusions += 1;
                mergedAny = true;
                break;
              }
            }
          }
          if (mergedAny) break;
        }
      }
      if (totalFusions > 0) {
        soundEngine.playSuzuMerge(3);
        setLastFusionNotice({
          text: `${totalFusions} Fusion${totalFusions > 1 ? 's' : ''} !`,
          timestamp: Date.now(),
        });
        if (lastMergedIdx >= 0) {
          setLastFusedSlot({ idx: lastMergedIdx, timestamp: Date.now() });
        }
        gainXp(5 * totalFusions);
        setSanctuary((s) => (s.tutorialStep === 4 ? { ...s, tutorialStep: 5 } : s));
        return {
          ...prev,
          harmony: Math.min(
            100,
            prev.harmony + Math.round(totalFusions * 25 * bonuses.harmonyGainMult)
          ),
          workSlots: slots,
        };
      }
      return prev;
    });
    return totalFusions;
  }, [gainXp, recordRecipe, bonuses.harmonyGainMult]);

  const triggerDragonStroke = useCallback(() => {
    if (expedition.harmony < 100 || !combatRef.current) return false;
    combatRef.current.triggerDragonStroke();
    setExpedition((prev) => ({ ...prev, harmony: 0 }));
    return true;
  }, [expedition.harmony]);

  const activateSupportCard = useCallback((workIdx: number) => {
    let activated = false;
    setExpedition((prev) => {
      const card = prev.workSlots[workIdx];
      if (!card) return prev;
      const def = CARDS[card.cardId];
      if (!def || def.kind !== 'support') return prev;

      const nextWork = [...prev.workSlots];
      nextWork[workIdx] = null;
      activated = true;

      if (def.supportEffect === 'barricade' && combatRef.current) {
        combatRef.current.spawnBarricade();
        return { ...prev, workSlots: nextWork };
      }
      if (def.supportEffect === 'calligraphy_slash' && combatRef.current) {
        combatRef.current.triggerCalligraphySlash(def.damage ?? 125);
        return { ...prev, workSlots: nextWork };
      }
      if (def.supportEffect === 'ink_barrier' && combatRef.current) {
        combatRef.current.applyGateBarrier();
        return { ...prev, workSlots: nextWork };
      }
      if (def.supportEffect === 'ink_storm_seal' && combatRef.current) {
        combatRef.current.triggerInkStorm(def.damage ?? 90);
        return { ...prev, workSlots: nextWork };
      }
      if (def.supportEffect === 'ink_overcharge') {
        soundEngine.playSuzuMerge(2);
        return { ...prev, workSlots: nextWork, overchargeRemaining: 8 };
      }
      if (def.supportEffect === 'haste_seal') {
        soundEngine.playSuzuMerge(2);
        return { ...prev, workSlots: nextWork, hasteRemaining: 10 };
      }
      return prev;
    });
    return activated;
  }, []);

  const deployToSummonSlot = useCallback(
    (workIdx: number, summonIdx: number) => {
      let deployed = false;
      setExpedition((prev) => {
        const card = prev.workSlots[workIdx];
        if (!card) return prev;
        const def = CARDS[card.cardId];
        if (!def || def.kind !== 'unit') return prev;

        const stats = getEffectiveUnitStats(card, bonuses, sanctuary.cardRanks, prev.activeBlessings);
        const hasStormFan = sanctuary.unlockedRelics.includes('storm_fan');
        const effectiveInterval = hasStormFan
          ? Math.max(1.2, Number((stats.summonInterval / 1.2).toFixed(2)))
          : stats.summonInterval;
        const nextWork = [...prev.workSlots];
        const nextSummon = [...prev.summonSlots];

        const existingSummon = nextSummon[summonIdx];
        nextWork[workIdx] = existingSummon ? existingSummon.card : null;
        nextSummon[summonIdx] = {
          card,
          cooldownRemaining: 0.35,
          cooldownTotal: effectiveInterval,
        };
        deployed = true;
        soundEngine.playBrushAndTaiko();
        setSanctuary((s) => (s.tutorialStep === 5 ? { ...s, tutorialStep: 6 } : s));
        return { ...prev, workSlots: nextWork, summonSlots: nextSummon };
      });
      return deployed;
    },
    [bonuses, sanctuary.cardRanks, sanctuary.unlockedRelics]
  );

  const discardWorkSlot = useCallback((workIdx: number) => {
    setExpedition((prev) => {
      const card = prev.workSlots[workIdx];
      if (!card) return prev;
      const nextWork = [...prev.workSlots];
      nextWork[workIdx] = null;
      return {
        ...prev,
        expeditionInk: Math.min(prev.maxExpeditionInk, prev.expeditionInk + 5),
        workSlots: nextWork,
      };
    });
  }, []);

  const clearSummonSlot = useCallback((summonIdx: number) => {
    setExpedition((prev) => {
      const slot = prev.summonSlots[summonIdx];
      if (!slot) return prev;
      const emptyWork = prev.workSlots.findIndex((s) => s === null);
      if (emptyWork === -1) return prev;
      const nextWork = [...prev.workSlots];
      nextWork[emptyWork] = slot.card;
      const nextSummon = [...prev.summonSlots];
      nextSummon[summonIdx] = null;
      return { ...prev, workSlots: nextWork, summonSlots: nextSummon };
    });
  }, []);

  const selectBlessing = useCallback((blessingId: string) => {
    const blessing = BLESSINGS.find((b) => b.id === blessingId);
    if (blessing?.effectType === 'gate_heal' && combatRef.current) {
      combatRef.current.healGate(blessing.value);
    }
    soundEngine.playSuzuMerge(3);

    setExpedition((prev) => {
      const nextWave = prev.waveIndex + 1;
      if (combatRef.current) {
        combatRef.current.loadWave(prev.actId, nextWave);
      }
      return {
        ...prev,
        waveIndex: nextWave,
        activeBlessings: [...prev.activeBlessings, blessingId],
        pendingBlessingChoices: null,
        status: 'fighting',
      };
    });
  }, []);

  const bankLootAndReturn = useCallback(
    (loot: Resources, unlockedNextAct?: number, relicUnlocked?: RelicId) => {
      setSanctuary((prev) => ({
        ...prev,
        highestActUnlocked: unlockedNextAct
          ? Math.max(prev.highestActUnlocked, unlockedNextAct)
          : prev.highestActUnlocked,
        unlockedRelics:
          relicUnlocked && !prev.unlockedRelics.includes(relicUnlocked)
            ? [...prev.unlockedRelics, relicUnlocked]
            : prev.unlockedRelics,
        resources: {
          pureInk: Math.round((prev.resources.pureInk + loot.pureInk) * 10) / 10,
          cedarWood: Math.round((prev.resources.cedarWood + loot.cedarWood) * 10) / 10,
          vermilionSeals: prev.resources.vermilionSeals + loot.vermilionSeals,
          blankScrolls: prev.resources.blankScrolls + loot.blankScrolls,
        },
      }));
      combatRef.current = null;
      setExpedition(createInitialExpedition(6));
      setMode('sanctuary');
    },
    []
  );

  const retreatExpedition = useCallback(() => {
    bankLootAndReturn(expedition.lootEarned);
  }, [expedition.lootEarned, bankLootAndReturn]);

  const finishExpeditionModal = useCallback(() => {
    const act = ACTS.find((a) => a.id === expedition.actId);
    const nextAct =
      expedition.status === 'act_victory'
        ? Math.min(ACTS.length, expedition.actId + 1)
        : undefined;
    const relic = expedition.status === 'act_victory' ? act?.relicReward : undefined;
    bankLootAndReturn(expedition.lootEarned, nextAct, relic);
  }, [expedition.status, expedition.actId, expedition.lootEarned, bankLootAndReturn]);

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
        combatRef,
        lastFusionNotice,
        lastFusedSlot,
        levelUpNotice,
        guideTab,
        openGuide,
        closeGuide,
        canAfford,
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
        manualDrawCard,
        interactWorkSlots,
        fuseAllPairs,
        activateSupportCard,
        triggerDragonStroke,
        deployToSummonSlot,
        discardWorkSlot,
        clearSummonSlot,
        selectBlessing,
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
