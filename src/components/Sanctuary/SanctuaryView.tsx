import React, { useMemo, useState } from 'react';
import {
  ACTS,
  BUILDINGS,
  BUILDING_ORDER,
  RELICS,
  RELIC_ORDER,
  UPGRADEABLE_FAMILIES,
} from '../../data/gameData';
import { useGame } from '../../context/GameContext';
import { getOccupiedCells } from '../../engine/synergyEngine';
import { BuildingCategory, BuildingId } from '../../types/game';
import { BuildingIllustration } from '../Art/SumiIllustrations';
import { IsometricSanctuaryCanvas } from './IsometricSanctuaryCanvas';
import {
  ArrowUpCircle,
  Award,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  HelpCircle,
  Lock,
  Move,
  Plus,
  Sparkles,
  Swords,
  Trash2,
  X,
} from 'lucide-react';

const DOCK_TABS: { id: BuildingCategory; label: string }[] = [
  { id: 'production', label: 'Production' },
  { id: 'military', label: 'Militaire' },
  { id: 'mystic', label: 'Magie' },
  { id: 'infrastructure', label: 'Chemins & Merveilles' },
];

export const SanctuaryView: React.FC = () => {
  const {
    sanctuary,
    bonuses,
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
    startExpedition,
    openGuide,
  } = useGame();

  const [dockTab, setDockTab] = useState<BuildingCategory>('production');
  const [dockOpen, setDockOpen] = useState(true);
  const [selectedBuildId, setSelectedBuildId] = useState<BuildingId | null>('suzuri');
  const [movingInstanceId, setMovingInstanceId] = useState<string | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [hoveredDockBuilding, setHoveredDockBuilding] = useState<BuildingId | null>(null);
  const [hoverPreview, setHoverPreview] = useState<{
    valid: boolean;
    inkDelta: number;
    woodDelta: number;
    gateHpDelta: number;
    glyphDeltaPct: number;
    synergyCount: number;
  } | null>(null);

  const [sideDrawer, setSideDrawer] = useState<'none' | 'expedition' | 'relics' | 'workshop'>('none');
  const [selectedActId, setSelectedActId] = useState<number>(1);

  const hasWorkshop = sanctuary.buildings.some((b) => b.buildingId === 'print_workshop');

  const cellToBuilding = useMemo(() => {
    const m = new Map<string, (typeof sanctuary.buildings)[number]>();
    for (const b of sanctuary.buildings) {
      for (const c of getOccupiedCells(b)) {
        m.set(`${c.row},${c.col}`, b);
      }
    }
    return m;
  }, [sanctuary.buildings]);

  const inspectedBuilding = useMemo(
    () => sanctuary.buildings.find((b) => b.instanceId === selectedBuildingId) ?? null,
    [sanctuary.buildings, selectedBuildingId]
  );

  const inspectedBonus = inspectedBuilding
    ? bonuses.cellBonuses[`${inspectedBuilding.row},${inspectedBuilding.col}`]
    : null;

  const inspectedUpgradeCost = inspectedBuilding
    ? getBuildingUpgradeCost(inspectedBuilding)
    : null;

  const handleTileClick = (row: number, col: number) => {
    if (movingInstanceId) {
      const moved = moveBuilding(movingInstanceId, row, col);
      if (moved) setMovingInstanceId(null);
      return;
    }

    const existing = cellToBuilding.get(`${row},${col}`);
    if (existing) {
      setSelectedBuildingId(existing.instanceId);
      return;
    }

    if (selectedBuildId) {
      placeBuilding(selectedBuildId, row, col);
    }
  };

  const dockBuildings = useMemo(
    () => BUILDING_ORDER.filter((id) => BUILDINGS[id].category === dockTab),
    [dockTab]
  );

  const activeTooltipDef = hoveredDockBuilding ? BUILDINGS[hoveredDockBuilding] : null;

  return (
    <div className="relative w-full h-full flex flex-col gap-2 overflow-hidden">
      {/* MAIN ISOMETRIC VILLAGE VIEWPORT */}
      <div className="relative flex-1 min-h-0">
        <IsometricSanctuaryCanvas
          gridSize={sanctuary.gridSize}
          buildings={sanctuary.buildings}
          bonuses={bonuses}
          selectedBuildId={selectedBuildId}
          movingInstanceId={movingInstanceId}
          selectedBuildingId={selectedBuildingId}
          onTileClick={handleTileClick}
          onHarvestBubble={harvestBuildingBonus}
          onHoverPreviewChange={setHoverPreview}
        />

        {/* TOP-LEFT FLOATING SANCTUARY HUD */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 max-w-[68%] sm:max-w-none">
          <div className="parchment-panel px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-mono-stats text-[#161616]">
            <span className="font-bold">
              Cité {sanctuary.gridSize}×{sanctuary.gridSize}
            </span>
            <span className="font-bold">+{bonuses.pureInkPerSec.toFixed(1)} 墨/s</span>
            <span className="font-bold">+{bonuses.cedarWoodPerSec.toFixed(1)} 杉/s</span>
            <span className="font-bold hidden sm:inline">Porte {500 + bonuses.sanctuaryGateHpBonus} PV</span>
            {bonuses.vermilionSealsPerSec > 0 && (
              <span className="font-bold text-[#C81D25]">
                +{bonuses.vermilionSealsPerSec.toFixed(2)} 印/s
              </span>
            )}
            {bonuses.xpPerSec > 0 && (
              <span className="font-bold text-[#B47B2B]">
                +{bonuses.xpPerSec.toFixed(1)} XP/s
              </span>
            )}
            {bonuses.scrollFragmentsPerSec > 0 && (
              <span className="font-bold text-[#292524] hidden md:inline">
                Parchemin {Math.floor(sanctuary.scrollFragments)}/100
              </span>
            )}
          </div>

          {sanctuary.gridSize < 12 && (
            <button
              type="button"
              onClick={expandGrid}
              disabled={
                sanctuary.resources.blankScrolls < 1 ||
                (sanctuary.scribeLevel < 5 && sanctuary.gridSize >= 8)
              }
              className={`px-3 py-2 text-sm font-display font-bold border-2 border-[#1A1917] flex items-center gap-1.5 shadow-[2px_2px_0px_#1A1917] ${
                sanctuary.resources.blankScrolls >= 1 &&
                (sanctuary.scribeLevel >= 5 || sanctuary.gridSize < 8)
                  ? 'bg-[#161616] text-[#FAF8F5] cursor-pointer hover:bg-[#C81D25]'
                  : 'bg-[#EAE2D3] text-[#292524] opacity-75 cursor-not-allowed'
              }`}
              title="Agrandir la cité avec un Parchemin Vierge (Niv. 5 requis au-delà de 8×8)"
            >
              <Plus className="w-4 h-4" />
              Agrandir (1 Parchemin)
            </button>
          )}
        </div>

        {/* TOP-RIGHT ACTION BUTTONS */}
        <div className="absolute top-16 right-3 z-20 flex flex-col gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              if (sanctuary.tutorialStep === 3) {
                startExpedition(1);
                return;
              }
              setSideDrawer(sideDrawer === 'expedition' ? 'none' : 'expedition');
            }}
            className={`px-3 sm:px-4 py-2 sm:py-2.5 hanko-seal font-display font-bold text-sm sm:text-base uppercase tracking-wide flex items-center gap-2 cursor-pointer hover:brightness-110 ${
              sanctuary.tutorialStep === 3 ? 'tutorial-pulse' : ''
            }`}
          >
            <Swords className="w-5 h-5" />
            <span>Ouvrir le Rouleau</span>
          </button>

          <button
            type="button"
            onClick={() => setSideDrawer(sideDrawer === 'relics' ? 'none' : 'relics')}
            className="px-3 sm:px-4 py-2 parchment-panel font-display font-bold text-sm text-[#161616] flex items-center gap-2 cursor-pointer hover:bg-[#F4EFE6]"
          >
            <Award className="w-4 h-4 text-[#C81D25]" />
            Reliques ({sanctuary.unlockedRelics.length}/{RELIC_ORDER.length})
          </button>

          <button
            type="button"
            onClick={() => setSideDrawer(sideDrawer === 'workshop' ? 'none' : 'workshop')}
            className="px-3 sm:px-4 py-2 parchment-panel font-display font-bold text-sm text-[#161616] flex items-center gap-2 cursor-pointer hover:bg-[#F4EFE6]"
          >
            <Sparkles className="w-4 h-4 text-[#161616]" />
            Atelier d’Estampes
          </button>
        </div>

        {/* HOVER PREVIEW BANNER (Fixed floating overlay, zero layout shift) */}
        {hoverPreview && selectedBuildId && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 parchment-panel px-4 py-2 text-sm font-mono-stats font-bold text-[#161616] flex items-center gap-3 pointer-events-none">
            {hoverPreview.valid ? (
              <>
                <span className="font-display">{BUILDINGS[selectedBuildId].name} :</span>
                {hoverPreview.inkDelta !== 0 && <span>+{hoverPreview.inkDelta} 墨/s</span>}
                {hoverPreview.woodDelta !== 0 && <span>+{hoverPreview.woodDelta} 杉/s</span>}
                {hoverPreview.gateHpDelta !== 0 && (
                  <span className="text-[#C81D25]">+{hoverPreview.gateHpDelta} PV</span>
                )}
                {hoverPreview.synergyCount > 0 && (
                  <span className="text-[#292524]">
                    {hoverPreview.synergyCount} synergie(s)
                  </span>
                )}
              </>
            ) : (
              <span className="text-[#C81D25]">Emplacement occupé ou hors limite</span>
            )}
          </div>
        )}

        {/* SELECTED BUILDING SIDE INSPECTOR (Bottom-sheet on mobile, floating card on desktop) */}
        {inspectedBuilding && (
          <div className="fixed inset-x-0 bottom-0 z-50 md:absolute md:inset-auto md:bottom-3 md:left-3 md:z-20 parchment-panel sumi-brush-frame p-4 md:w-[420px] max-h-[65vh] overflow-y-auto text-[#161616]">
            <div className="flex items-start justify-between gap-2 border-b border-[#161616]/30 pb-2 mb-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 border border-[#161616]/35 bg-[#F4EFE6] p-1 shrink-0">
                  <BuildingIllustration buildingId={inspectedBuilding.buildingId} className="w-full h-full" />
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-base leading-snug">
                    {BUILDINGS[inspectedBuilding.buildingId].name}
                  </div>
                  <div className="text-sm font-mono-stats font-bold text-[#292524]">
                    Niveau {inspectedBuilding.level ?? 1}
                    {inspectedBonus && inspectedBonus.totalBonusPct > 0
                      ? ` · Synergie +${inspectedBonus.totalBonusPct}%`
                      : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedBuildingId(null);
                  setMovingInstanceId(null);
                }}
                className="p-1 text-[#161616] hover:text-[#C81D25] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#292524] leading-snug mb-3">
              {inspectedBonus && inspectedBonus.activeSynergies.length > 0
                ? inspectedBonus.activeSynergies.join(' · ')
                : BUILDINGS[inspectedBuilding.buildingId].synergyHint}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              {inspectedBuilding.buildingId !== 'ink_path' &&
                inspectedBuilding.buildingId !== 'calligraphic_bridge' &&
                inspectedUpgradeCost && (
                <button
                  type="button"
                  onClick={() => upgradePlacedBuilding(inspectedBuilding.instanceId)}
                  disabled={!canAfford(inspectedUpgradeCost)}
                  className={`flex-1 min-w-[180px] px-3 py-1.5 text-sm font-display font-bold border border-[#161616]/40 flex items-center justify-center gap-1.5 ${
                    canAfford(inspectedUpgradeCost)
                      ? 'bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] cursor-pointer'
                      : 'bg-[#EAE2D3] text-[#292524] opacity-60 cursor-not-allowed'
                  }`}
                >
                  <ArrowUpCircle className="w-4 h-4 shrink-0" />
                  <span>
                    Niv. {(inspectedBuilding.level ?? 1) + 1} ({inspectedUpgradeCost.pureInk}墨 ·{' '}
                    {inspectedUpgradeCost.cedarWood}杉)
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setMovingInstanceId(
                    movingInstanceId === inspectedBuilding.instanceId
                      ? null
                      : inspectedBuilding.instanceId
                  )
                }
                className={`px-3 py-1.5 text-sm font-display font-bold border border-[#161616]/40 flex items-center gap-1 cursor-pointer ${
                  movingInstanceId === inspectedBuilding.instanceId
                    ? 'bg-[#C81D25] text-[#FAF8F5]'
                    : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5]'
                }`}
              >
                <Move className="w-4 h-4" />
                {movingInstanceId === inspectedBuilding.instanceId ? 'Annuler' : 'Déplacer'}
              </button>

              <button
                type="button"
                onClick={() => {
                  removeBuilding(inspectedBuilding.instanceId);
                  setSelectedBuildingId(null);
                  setMovingInstanceId(null);
                }}
                className="px-3 py-1.5 text-sm font-display font-bold border-2 border-[#C81D25] bg-[#F4EFE6] text-[#C81D25] hover:bg-[#C81D25] hover:text-[#FAF8F5] flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                80%
              </button>
            </div>
          </div>
        )}

        {/* FLOATING SIDE DRAWER (Bottom-sheet on mobile, floating panel on desktop) */}
        {sideDrawer !== 'none' && (
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[72vh] md:absolute md:inset-auto md:top-16 md:right-60 md:z-30 parchment-panel sumi-brush-frame p-4 md:w-[420px] md:max-h-[430px] overflow-y-auto animate-card-slide text-[#161616]">
            {sideDrawer === 'expedition' && (
              <div>
                <div className="flex items-center justify-between border-b border-[#1A1917] pb-2 mb-3">
                  <h3 className="font-display text-lg font-bold uppercase flex items-center gap-2">
                    <Compass className="w-5 h-5 text-[#C81D25]" />
                    Choisir un Acte ({ACTS.length})
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openGuide('combat')}
                      className="p-1 text-[#292524] hover:text-[#C81D25] cursor-pointer"
                      title="Aide sur le combat et les Actes"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSideDrawer('none')}
                      className="p-1 text-[#161616] hover:text-[#C81D25] cursor-pointer"
                      aria-label="Fermer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  {ACTS.map((act) => {
                    const actUnlocked =
                      act.id <= sanctuary.highestActUnlocked && act.minLevel <= sanctuary.scribeLevel;
                    const needsLevel = act.minLevel > sanctuary.scribeLevel;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={!actUnlocked}
                        onClick={() => setSelectedActId(act.id)}
                        className={`w-full text-left p-3 border-2 text-sm transition-all ${
                          !actUnlocked
                            ? 'bg-[#EAE2D3] border-[#1A1917]/40 text-[#292524] opacity-65 cursor-not-allowed'
                            : selectedActId === act.id
                            ? 'bg-[#F4EFE6] border-[#C81D25] cursor-pointer'
                            : 'bg-[#F4EFE6] border-[#1A1917] hover:border-[#C81D25] cursor-pointer'
                        }`}
                      >
                        <div className="font-display font-bold text-base flex items-center justify-between gap-2 text-[#161616]">
                          <span>
                            {act.kanji} {act.name}
                          </span>
                          {!actUnlocked && (
                            <span className="inline-flex items-center gap-1 text-xs font-mono-stats bg-[#161616] text-[#FAF8F5] px-1.5 py-0.5 shrink-0">
                              <Lock className="w-3 h-3" />
                              {needsLevel ? `Niv. ${act.minLevel}+` : `Acte ${act.id - 1}`}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#292524] mt-0.5">{act.subtitle}</p>
                        <div className="text-sm font-mono-stats text-[#161616] font-bold mt-1 flex flex-wrap items-center justify-between gap-1">
                          <span>Relique : {RELICS[act.relicReward].name}</span>
                          {bonuses.bossWavePreviewUnlocked && (
                            <span className="inline-flex items-center gap-1 text-[#C81D25]">
                              <Eye className="w-3.5 h-3.5" />
                              Boss : {act.bossName}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => startExpedition(selectedActId)}
                  className="w-full py-3 hanko-seal font-display font-bold text-base uppercase tracking-wider cursor-pointer"
                >
                  Lancer l’Expédition
                </button>
              </div>
            )}

            {sideDrawer === 'relics' && (
              <div>
                <div className="flex items-center justify-between border-b border-[#1A1917] pb-2 mb-3">
                  <h3 className="font-display text-lg font-bold uppercase flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#C81D25]" />
                    Autel des Reliques
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openGuide('synergies')}
                      className="p-1 text-[#292524] hover:text-[#C81D25] cursor-pointer"
                      title="Guide des Synergies & Reliques"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSideDrawer('none')}
                      className="p-1 text-[#161616] hover:text-[#C81D25] cursor-pointer"
                      aria-label="Fermer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {RELIC_ORDER.map((rId) => {
                    const relic = RELICS[rId];
                    const owned = sanctuary.unlockedRelics.includes(rId);
                    return (
                      <div
                        key={rId}
                        className={`p-3 border-2 ${
                          owned
                            ? 'bg-[#F4EFE6] border-[#1A1917]'
                            : 'bg-[#EAE2D3] border-[#1A1917]/50 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-base text-[#161616]">
                            {relic.kanji} {relic.name}
                          </span>
                          <span
                            className={`text-sm font-mono-stats px-2 py-0.5 font-bold shrink-0 ${
                              owned ? 'bg-[#C81D25] text-[#FAF8F5]' : 'bg-[#161616] text-[#FAF8F5]'
                            }`}
                          >
                            {owned ? relic.shortBonus : `Boss Acte ${relic.actId}`}
                          </span>
                        </div>
                        <p className="text-sm text-[#292524] mt-1">{relic.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {sideDrawer === 'workshop' && (
              <div>
                <div className="flex items-center justify-between border-b border-[#1A1917] pb-2 mb-3">
                  <h3 className="font-display text-lg font-bold uppercase">
                    Atelier d’Estampes
                  </h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openGuide('economy')}
                      className="p-1 text-[#292524] hover:text-[#C81D25] cursor-pointer"
                      title="Guide des Sceaux & Estampes"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSideDrawer('none')}
                      className="p-1 text-[#161616] hover:text-[#C81D25] cursor-pointer"
                      aria-label="Fermer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                {!hasWorkshop ? (
                  <p className="text-sm text-[#292524]">
                    Débloquez (Niv. 4) et construisez un <strong>Atelier d’Estampes</strong> pour
                    graver et améliorer définitivement vos lignées de cartes.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {UPGRADEABLE_FAMILIES.map((fam) => {
                      const locked = fam.unlockLevel > sanctuary.scribeLevel;
                      const rank = sanctuary.cardRanks[fam.family] ?? 1;
                      const cost = getUpgradeCost(fam.family);
                      const affordable = canAfford(cost);
                      return (
                        <div
                          key={fam.family}
                          className={`p-3 border-2 bg-[#F4EFE6] border-[#1A1917] ${
                            locked ? 'opacity-60' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between font-display font-bold text-base">
                            <span>
                              {fam.kanji} {fam.label}
                            </span>
                            <span className="font-mono-stats text-[#C81D25]">
                              {locked ? `Niv. ${fam.unlockLevel}` : `Rang ${rank}`}
                            </span>
                          </div>
                          <p className="text-sm text-[#292524] mt-0.5">{fam.description}</p>
                          {!locked && (
                            <button
                              type="button"
                              onClick={() => upgradeCardFamily(fam.family)}
                              disabled={!affordable}
                              className={`mt-2 w-full py-1.5 border border-[#1A1917] font-mono-stats text-sm font-bold ${
                                affordable
                                  ? 'bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] cursor-pointer'
                                  : 'bg-[#EAE2D3] text-[#292524] opacity-65 cursor-not-allowed'
                              }`}
                            >
                              Graver Rang {rank + 1} ({cost.pureInk}墨 · {cost.cedarWood}杉 ·{' '}
                              {cost.vermilionSeals}印)
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* PERMANENT FIXED-HEIGHT INFO BAR (h-12 / 48px) — ZERO LAYOUT SHIFT */}
      <div className="h-12 shrink-0 parchment-panel px-4 flex items-center justify-between gap-4 text-sm text-[#161616] overflow-hidden">
        {activeTooltipDef ? (
          <>
            <div className="line-clamp-2 leading-tight">
              <strong className="font-display text-base text-[#161616]">
                {activeTooltipDef.name}
              </strong>{' '}
              — <span className="text-[#292524] font-medium">{activeTooltipDef.description}</span>
            </div>
            <span className="text-[#161616] font-bold shrink-0 max-w-[40%] line-clamp-2 leading-tight text-right">
              Synergie : {activeTooltipDef.synergyHint}
            </span>
          </>
        ) : (
          <div className="line-clamp-2 leading-tight font-medium text-[#161616]">
            Survolez un édifice du dock pour inspecter ses synergies, ou cliquez sur un bâtiment posé pour l’améliorer (Niv. 1 → 2 → 3).
          </div>
        )}
      </div>

      {/* CLASH-OF-CLANS RETRACTABLE BOTTOM BUILD DOCK */}
      <section className="parchment-panel sumi-brush-frame p-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {DOCK_TABS.map((tab) => {
              const highlightTab =
                (sanctuary.tutorialStep === 1 && tab.id === 'production') ||
                (sanctuary.tutorialStep === 2 && tab.id === 'military');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDockTab(tab.id);
                    setDockOpen(true);
                  }}
                  className={`px-4 py-1.5 text-sm font-display font-bold border-2 border-[#1A1917] cursor-pointer transition-colors ${
                    dockTab === tab.id
                      ? 'bg-[#161616] text-[#FAF8F5]'
                      : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#EAE2D3]'
                  } ${highlightTab && dockTab !== tab.id ? 'tutorial-pulse' : ''}`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setDockOpen(!dockOpen)}
            className="px-3 py-1.5 text-sm font-display font-bold border-2 border-[#1A1917] bg-[#F4EFE6] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] flex items-center gap-1 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            {dockOpen ? 'Réduire' : 'Construire'}
          </button>
        </div>

        {dockOpen && (
          <div className="flex items-stretch gap-3 overflow-x-auto snap-x pb-1">
            {dockBuildings.map((bId) => {
              const def = BUILDINGS[bId];
              const locked = def.unlockLevel > sanctuary.scribeLevel;
              const affordable = canAfford(def.cost);
              const isSelected = selectedBuildId === bId && !movingInstanceId;
              const isTutorialTarget =
                (sanctuary.tutorialStep === 1 && bId === 'suzuri') ||
                (sanctuary.tutorialStep === 2 && bId === 'calligraphy_dojo');

              return (
                <button
                  key={bId}
                  type="button"
                  disabled={locked}
                  onMouseEnter={() => setHoveredDockBuilding(bId)}
                  onMouseLeave={() => setHoveredDockBuilding(null)}
                  onClick={() => {
                    setMovingInstanceId(null);
                    setSelectedBuildId(isSelected ? null : bId);
                  }}
                  className={`relative min-w-[225px] snap-start p-2.5 border flex items-center gap-3 text-left transition-colors shadow-[0_3px_12px_rgba(22,22,22,0.07)] ${
                    locked
                      ? 'bg-[#EFE8D8] border-[#161616]/25 opacity-65 cursor-not-allowed grayscale'
                      : isSelected
                      ? 'bg-[#FAF6EE] border-[#C81D25] ring-2 ring-[#C81D25] cursor-pointer'
                      : 'bg-[#FAF6EE] border-[#161616]/35 hover:border-[#C81D25] cursor-pointer'
                  } ${!locked && !affordable ? 'opacity-75' : ''} ${
                    isTutorialTarget ? 'tutorial-pulse' : ''
                  }`}
                >
                  <div className="w-13 h-13 shrink-0 border border-[#161616]/30 bg-[#EFE8D8] p-1 flex items-center justify-center">
                    <BuildingIllustration buildingId={bId} className="w-11 h-11" />
                  </div>
                  <div className="min-w-0 flex-1 text-[#161616]">
                    <div className="font-display text-base font-bold line-clamp-2 leading-snug">
                      {def.name}
                    </div>
                    {locked ? (
                      <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 bg-[#161616] text-[#FAF8F5] text-sm font-mono-stats font-bold">
                        <Lock className="w-3.5 h-3.5" />
                        Niv. {def.unlockLevel}
                      </div>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-stats text-sm font-bold text-[#161616]">
                        {def.cost.pureInk ? <span>{def.cost.pureInk}墨</span> : null}
                        {def.cost.cedarWood ? <span>{def.cost.cedarWood}杉</span> : null}
                        {def.cost.vermilionSeals ? (
                          <span className="text-[#C81D25]">{def.cost.vermilionSeals}印</span>
                        ) : null}
                      </div>
                    )}
                    {!locked && def.baseProduction && (
                      <div className="text-sm font-mono-stats text-[#292524] font-bold">
                        {def.baseProduction.pureInk ? `+${def.baseProduction.pureInk}墨/s` : ''}
                        {def.baseProduction.cedarWood && def.baseProduction.cedarWood > 0
                          ? ` +${def.baseProduction.cedarWood}杉/s`
                          : ''}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
