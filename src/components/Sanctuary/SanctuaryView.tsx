import React, { useMemo, useRef, useState } from 'react';
import {
  BUILDINGS,
  BUILDING_ORDER,
  getBuildingMaxCount,
  RELICS,
  RELIC_ORDER,
  UPGRADEABLE_FAMILIES,
} from '../../data/gameData';
import { DUNGEONS } from '../../data/endgameData';
import { HEROES, RARITY_META } from '../../data/heroesData';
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
  Crosshair,
  HelpCircle,
  Lock,
  Move,
  Plus,
  Sparkles,
  Swords,
  Trash2,
  Users,
  X,
  ZoomIn,
  ZoomOut,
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
    startExpedition,
    openGuide,
    openHeroesModal,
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
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<number>(1);
  const cameraApiRef = useRef<{
    zoomIn: () => void;
    zoomOut: () => void;
    recenter: () => void;
  } | null>(null);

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
          cameraApiRef={cameraApiRef}
          onHoverPreviewChange={setHoverPreview}
        />

        {/* === MOBILE TOP OVERLAY BAR (< md) — ZERO COLLISION === */}
        <div className="md:hidden absolute top-0 inset-x-0 z-20 flex justify-between items-start gap-2 w-full px-2 pt-2 pointer-events-none">
          {/* Left: Compact City Size + Expand */}
          <div className="pointer-events-auto flex flex-col items-start gap-1">
            <div className="parchment-panel px-2 py-1 text-xs font-mono-stats font-bold text-[#161616] whitespace-nowrap">
              Cité {sanctuary.gridSize}×{sanctuary.gridSize}
            </div>
            {sanctuary.gridSize < 16 && (
              <button
                type="button"
                onClick={expandGrid}
                disabled={
                  sanctuary.resources.blankScrolls < 1 ||
                  (sanctuary.scribeLevel < 5 && sanctuary.gridSize >= 8) ||
                  (sanctuary.scribeLevel < 20 && sanctuary.gridSize >= 12)
                }
                className={`px-2 py-1 text-xs font-display font-bold border border-[#1A1917] flex items-center gap-1 whitespace-nowrap ${
                  sanctuary.resources.blankScrolls >= 1 &&
                  (sanctuary.scribeLevel >= 5 || sanctuary.gridSize < 8) &&
                  (sanctuary.scribeLevel >= 20 || sanctuary.gridSize < 12)
                    ? 'bg-[#161616] text-[#FAF8F5] cursor-pointer'
                    : 'bg-[#EAE2D3] text-[#292524] opacity-75 cursor-not-allowed'
                }`}
                title="Agrandir la cité (1 Parchemin — jusqu'à 16×16)"
              >
                <Plus className="w-3.5 h-3.5" />
                Agrandir
              </button>
            )}
          </div>

          {/* Right: Main Expedition CTA + Single Horizontal Icon Row (Zoom / Relics / Workshop) */}
          <div className="pointer-events-auto flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={() => {
                if (sanctuary.tutorialStep === 3) {
                  startExpedition(1);
                  return;
                }
                setSideDrawer(sideDrawer === 'expedition' ? 'none' : 'expedition');
              }}
              className={`px-2.5 py-1.5 hanko-seal font-display font-bold text-xs uppercase tracking-wide flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                sanctuary.tutorialStep === 3 ? 'tutorial-pulse' : ''
              }`}
            >
              <Swords className="w-4 h-4" />
              Ouvrir le Rouleau
            </button>

            <div className="flex items-center gap-1 bg-[#EFE8D8]/95 border border-[#161616]/35 p-0.5 text-[#161616] shadow-sm">
              <button
                type="button"
                onClick={() => cameraApiRef.current?.zoomOut()}
                className="w-8 h-8 flex items-center justify-center hover:bg-[#F4EFE6] cursor-pointer"
                title="Dézoomer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => cameraApiRef.current?.zoomIn()}
                className="w-8 h-8 flex items-center justify-center hover:bg-[#F4EFE6] cursor-pointer"
                title="Zoomer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => cameraApiRef.current?.recenter()}
                className="w-8 h-8 flex items-center justify-center hover:bg-[#F4EFE6] cursor-pointer"
                title="Recentrer"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <span className="w-px h-5 bg-[#161616]/25" />
              <button
                type="button"
                onClick={() => openHeroesModal(sanctuary.freeGachaAvailable ? 'gacha' : 'squad')}
                className={`w-8 h-8 flex items-center justify-center cursor-pointer hover:bg-[#F4EFE6] ${
                  sanctuary.tutorialStep === 2 || sanctuary.freeGachaAvailable ? 'tutorial-pulse' : ''
                }`}
                title="Pavillon des Légendes (Héros & Invocation)"
              >
                <Users className="w-4 h-4 text-[#C81D25]" />
              </button>
              <button
                type="button"
                onClick={() => setSideDrawer(sideDrawer === 'relics' ? 'none' : 'relics')}
                className={`w-8 h-8 flex items-center justify-center cursor-pointer ${
                  sideDrawer === 'relics' ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#F4EFE6]'
                }`}
                title={`Autel des Reliques (${sanctuary.unlockedRelics.length}/${RELIC_ORDER.length})`}
              >
                <Award className="w-4 h-4 text-[#C81D25]" />
              </button>
              <button
                type="button"
                onClick={() => setSideDrawer(sideDrawer === 'workshop' ? 'none' : 'workshop')}
                className={`w-8 h-8 flex items-center justify-center cursor-pointer ${
                  sideDrawer === 'workshop' ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#F4EFE6]'
                }`}
                title="Atelier d’Estampes"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* === DESKTOP TOP-LEFT FLOATING SANCTUARY HUD (>= md) === */}
        <div className="hidden md:flex absolute top-3 left-3 z-20 flex-wrap items-center gap-2">
          <div className="parchment-panel px-3.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-mono-stats text-[#161616]">
            <span className="font-bold">
              Cité {sanctuary.gridSize}×{sanctuary.gridSize}
            </span>
            <span className="font-bold">+{bonuses.pureInkPerSec.toFixed(1)} 墨/s</span>
            <span className="font-bold">+{bonuses.cedarWoodPerSec.toFixed(1)} 杉/s</span>
            <span className="font-bold">Porte {500 + bonuses.sanctuaryGateHpBonus} PV</span>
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
              <span className="font-bold text-[#292524]">
                Parchemin {Math.floor(sanctuary.scrollFragments)}/100
              </span>
            )}
          </div>

          {sanctuary.gridSize < 16 && (
            <button
              type="button"
              onClick={expandGrid}
              disabled={
                sanctuary.resources.blankScrolls < 1 ||
                (sanctuary.scribeLevel < 5 && sanctuary.gridSize >= 8) ||
                (sanctuary.scribeLevel < 20 && sanctuary.gridSize >= 12)
              }
              className={`px-3 py-2 text-sm font-display font-bold border-2 border-[#1A1917] flex items-center gap-1.5 shadow-[2px_2px_0px_#1A1917] ${
                sanctuary.resources.blankScrolls >= 1 &&
                (sanctuary.scribeLevel >= 5 || sanctuary.gridSize < 8) &&
                (sanctuary.scribeLevel >= 20 || sanctuary.gridSize < 12)
                  ? 'bg-[#161616] text-[#FAF8F5] cursor-pointer hover:bg-[#C81D25]'
                  : 'bg-[#EAE2D3] text-[#292524] opacity-75 cursor-not-allowed'
              }`}
              title="Agrandir la cité avec un Parchemin Vierge (Niv. 5 pour 8×8+, Niv. 20 pour 12×12 → 16×16)"
            >
              <Plus className="w-4 h-4" />
              Agrandir (1 Parchemin)
            </button>
          )}
        </div>

        {/* === DESKTOP TOP-RIGHT ACTION BUTTONS (>= md) === */}
        <div className="hidden md:flex absolute top-16 right-3 z-20 flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              if (sanctuary.tutorialStep === 3) {
                startExpedition(1);
                return;
              }
              setSideDrawer(sideDrawer === 'expedition' ? 'none' : 'expedition');
            }}
            className={`px-4 py-2.5 hanko-seal font-display font-bold text-base uppercase tracking-wide flex items-center gap-2 cursor-pointer hover:brightness-110 ${
              sanctuary.tutorialStep === 3 ? 'tutorial-pulse' : ''
            }`}
          >
            <Swords className="w-5 h-5" />
            <span>Ouvrir le Rouleau</span>
          </button>

          <button
            type="button"
            onClick={() => openHeroesModal(sanctuary.freeGachaAvailable ? 'gacha' : 'squad')}
            className={`px-4 py-2 parchment-panel font-display font-bold text-sm text-[#161616] flex items-center gap-2 cursor-pointer hover:bg-[#F4EFE6] ${
              sanctuary.tutorialStep === 2 || sanctuary.freeGachaAvailable ? 'tutorial-pulse' : ''
            }`}
          >
            <Users className="w-4 h-4 text-[#C81D25]" />
            Pavillon des Légendes ({sanctuary.activeSquad.filter(Boolean).length}/5)
          </button>

          <button
            type="button"
            onClick={() => setSideDrawer(sideDrawer === 'relics' ? 'none' : 'relics')}
            className="px-4 py-2 parchment-panel font-display font-bold text-sm text-[#161616] flex items-center gap-2 cursor-pointer hover:bg-[#F4EFE6]"
          >
            <Award className="w-4 h-4 text-[#C81D25]" />
            Reliques ({sanctuary.unlockedRelics.length}/{RELIC_ORDER.length})
          </button>

          <button
            type="button"
            onClick={() => setSideDrawer(sideDrawer === 'workshop' ? 'none' : 'workshop')}
            className="px-4 py-2 parchment-panel font-display font-bold text-sm text-[#161616] flex items-center gap-2 cursor-pointer hover:bg-[#F4EFE6]"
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
              {inspectedBuilding.buildingId === 'legends_pavilion' && (
                <button
                  type="button"
                  onClick={() => openHeroesModal('squad')}
                  className="w-full px-3 py-2 hanko-seal font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  Ouvrir la Caserne & Invocation
                </button>
              )}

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

        {/* FLOATING SIDE DRAWER (Scrollable Modal Sheet on mobile with pinned header/footer, floating panel on desktop) */}
        {sideDrawer !== 'none' && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-2 md:bg-transparent md:pointer-events-none md:inset-auto md:absolute md:top-16 md:right-60 md:z-30 md:p-0">
            <div className="pointer-events-auto parchment-panel sumi-brush-frame max-h-[88dvh] w-[94vw] max-w-2xl md:w-[420px] md:max-h-[450px] flex flex-col overflow-hidden animate-card-slide text-[#161616]">
              {sideDrawer === 'expedition' && (
                <>
                  <div className="shrink-0 flex items-center justify-between border-b border-[#1A1917] px-3 py-2.5 sm:px-4 sm:py-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold uppercase flex items-center gap-2">
                      <Compass className="w-5 h-5 text-[#C81D25]" />
                      Campagne AFK Infinie
                    </h3>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openGuide('combat')}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#292524] hover:text-[#C81D25] cursor-pointer"
                        title="Aide sur la Campagne AFK"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSideDrawer('none')}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#161616] hover:text-[#C81D25] cursor-pointer"
                        aria-label="Fermer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-3">
                    <div className="bg-[#F4EFE6] border border-[#161616]/30 p-3 text-sm">
                      <div className="font-display font-bold text-base flex items-center justify-between">
                        <span>Palier Record : P.{sanctuary.highestStageReached}</span>
                        <span className="text-xs font-mono-stats text-[#C81D25]">100% AFK</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#292524] mt-1">
                        Votre escouade de 5 héros avance automatiquement. Mini-Boss tous les 5 paliers, Seigneur Boss tous les 10 paliers !
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        {sanctuary.activeSquad.map((hId, i) =>
                          hId ? (
                            <span
                              key={i}
                              className="px-2 py-0.5 text-xs font-display font-bold text-[#FAF8F5]"
                              style={{ backgroundColor: RARITY_META[HEROES[hId].rarity].color }}
                            >
                              {HEROES[hId].kanji} {HEROES[hId].name.split(' ')[0]}
                            </span>
                          ) : null
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-display font-bold uppercase text-[#292524]">
                        Choisir un Palier de départ (Checkpoints) :
                      </div>
                      {Array.from(
                        { length: Math.max(1, Math.floor((sanctuary.highestStageReached - 1) / 10) + 1) },
                        (_, idx) => idx * 10 + 1
                      ).map((cp) => (
                        <button
                          key={cp}
                          type="button"
                          onClick={() => setSelectedCheckpoint(cp)}
                          className={`w-full text-left p-2.5 border-2 text-sm flex items-center justify-between cursor-pointer ${
                            selectedCheckpoint === cp
                              ? 'bg-[#F4EFE6] border-[#C81D25]'
                              : 'bg-[#F4EFE6] border-[#1A1917]/40 hover:border-[#C81D25]'
                          }`}
                        >
                          <span className="font-display font-bold">
                            Palier {cp} {cp === 1 ? '— Départ' : `— Checkpoint #${Math.floor(cp / 10) + 1}`}
                          </span>
                          <span className="text-xs font-mono-stats text-[#292524]">
                            Boss au P.{cp + 9}
                          </span>
                        </button>
                      ))}
                    </div>

                    {/* 3 Special Dungeons */}
                    <div className="space-y-1.5 pt-2 border-t border-[#161616]/25">
                      <div className="text-xs font-display font-bold uppercase text-[#C81D25]">
                        3 Donjons Spéciaux (Farm Intensif) :
                      </div>
                      {DUNGEONS.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setSideDrawer('none');
                            startExpedition(1, d.id);
                          }}
                          className="w-full text-left p-2.5 border-2 border-[#1A1917] bg-[#FAF6EE] hover:border-[#C81D25] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm">
                              {d.kanji} {d.name}
                            </div>
                            <div className="text-xs text-[#292524]">{d.subtitle}</div>
                          </div>
                          <span className="px-2 py-0.5 bg-[#161616] text-[#B47B2B] text-[11px] font-mono-stats font-bold shrink-0">
                            Entrer →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="shrink-0 border-t border-[#1A1917] bg-[#EFE8D8] p-3 sm:p-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSideDrawer('none');
                        openHeroesModal('squad');
                      }}
                      className="px-3 py-2.5 bg-[#161616] text-[#FAF8F5] font-display font-bold text-sm cursor-pointer"
                    >
                      Escouade
                    </button>
                    <button
                      type="button"
                      onClick={() => startExpedition(selectedCheckpoint)}
                      className="flex-1 py-2.5 sm:py-3 hanko-seal font-display font-bold text-base uppercase tracking-wider cursor-pointer"
                    >
                      Lancer (Palier {selectedCheckpoint})
                    </button>
                  </div>
                </>
              )}

              {sideDrawer === 'relics' && (
                <>
                  <div className="shrink-0 flex items-center justify-between border-b border-[#1A1917] px-3 py-2.5 sm:px-4 sm:py-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold uppercase flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#C81D25]" />
                      Autel des Reliques
                    </h3>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openGuide('synergies')}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#292524] hover:text-[#C81D25] cursor-pointer"
                        title="Guide des Synergies & Reliques"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSideDrawer('none')}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#161616] hover:text-[#C81D25] cursor-pointer"
                        aria-label="Fermer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-2.5">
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
                  <div className="shrink-0 border-t border-[#1A1917] bg-[#EFE8D8] px-3 py-2 sm:hidden flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSideDrawer('none')}
                      className="px-4 py-1.5 bg-[#161616] text-[#FAF8F5] text-sm font-display font-bold"
                    >
                      Fermer
                    </button>
                  </div>
                </>
              )}

              {sideDrawer === 'workshop' && (
                <>
                  <div className="shrink-0 flex items-center justify-between border-b border-[#1A1917] px-3 py-2.5 sm:px-4 sm:py-3">
                    <h3 className="font-display text-lg sm:text-xl font-bold uppercase">
                      Atelier d’Estampes
                    </h3>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openGuide('economy')}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#292524] hover:text-[#C81D25] cursor-pointer"
                        title="Guide des Sceaux & Estampes"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSideDrawer('none')}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#161616] hover:text-[#C81D25] cursor-pointer"
                        aria-label="Fermer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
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
                  <div className="shrink-0 border-t border-[#1A1917] bg-[#EFE8D8] px-3 py-2 sm:hidden flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSideDrawer('none')}
                      className="px-4 py-1.5 bg-[#161616] text-[#FAF8F5] text-sm font-display font-bold"
                    >
                      Fermer
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* PERMANENT FIXED-HEIGHT INFO BAR (Desktop >= md, hidden on mobile to maximize isometric canvas) */}
      <div className="hidden md:flex h-12 shrink-0 parchment-panel px-4 items-center justify-between gap-4 text-sm text-[#161616] overflow-hidden">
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

      {/* CLASH-OF-CLANS RETRACTABLE BOTTOM BUILD DOCK (h-36 on mobile when open, zero clipping, no vertical scroll) */}
      <section
        className={`parchment-panel sumi-brush-frame p-2 sm:p-3 shrink-0 flex flex-col ${
          dockOpen ? 'h-36 sm:h-auto' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1 pr-2">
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
                  className={`px-2 sm:px-4 py-1 sm:py-1.5 text-xs sm:text-sm font-display font-bold border-2 border-[#1A1917] cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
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
            className="px-2 sm:px-3 py-1 sm:py-1.5 text-xs sm:text-sm font-display font-bold border-2 border-[#1A1917] bg-[#F4EFE6] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] flex items-center gap-1 cursor-pointer shrink-0"
            aria-label={dockOpen ? 'Réduire le dock' : 'Ouvrir le dock'}
          >
            {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            <span className="hidden sm:inline">{dockOpen ? 'Réduire' : 'Construire'}</span>
          </button>
        </div>

        {dockOpen && (
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto overflow-y-hidden no-scrollbar snap-x flex-1">
            {dockBuildings.map((bId) => {
              const def = BUILDINGS[bId];
              const locked = def.unlockLevel > sanctuary.scribeLevel;
              const currentCount = getBuildingCount(bId);
              const maxAllowed = getBuildingMaxCount(bId, sanctuary.scribeLevel);
              const atLimit = currentCount >= maxAllowed;
              const affordable = canAfford(def.cost);
              const isSelected = selectedBuildId === bId && !movingInstanceId && !atLimit;
              const isTutorialTarget = sanctuary.tutorialStep === 1 && bId === 'suzuri';

              return (
                <button
                  key={bId}
                  type="button"
                  disabled={locked || atLimit}
                  onMouseEnter={() => setHoveredDockBuilding(bId)}
                  onMouseLeave={() => setHoveredDockBuilding(null)}
                  onClick={() => {
                    setMovingInstanceId(null);
                    setSelectedBuildId(isSelected ? null : bId);
                  }}
                  className={`relative min-w-[168px] sm:min-w-[225px] h-24 sm:h-auto snap-start p-2 sm:p-2.5 border flex items-center gap-2 sm:gap-3 text-left transition-colors shadow-[0_3px_12px_rgba(22,22,22,0.07)] shrink-0 ${
                    locked || atLimit
                      ? 'bg-[#EFE8D8] border-[#161616]/25 opacity-65 cursor-not-allowed grayscale'
                      : isSelected
                      ? 'bg-[#FAF6EE] border-[#C81D25] ring-2 ring-[#C81D25] cursor-pointer'
                      : 'bg-[#FAF6EE] border-[#161616]/35 hover:border-[#C81D25] cursor-pointer'
                  } ${!locked && !atLimit && !affordable ? 'opacity-75' : ''} ${
                    isTutorialTarget ? 'tutorial-pulse' : ''
                  }`}
                >
                  <div className="w-11 h-11 sm:w-13 sm:h-13 shrink-0 border border-[#161616]/30 bg-[#EFE8D8] p-1 flex items-center justify-center">
                    <BuildingIllustration buildingId={bId} className="w-9 h-9 sm:w-11 sm:h-11" />
                  </div>
                  <div className="min-w-0 flex-1 text-[#161616] flex flex-col justify-center">
                    <div className="font-display text-xs sm:text-base font-bold line-clamp-2 leading-tight">
                      {def.name}
                    </div>
                    {locked ? (
                      <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#161616] text-[#FAF8F5] text-xs sm:text-sm font-mono-stats font-bold w-fit">
                        <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        Niv. {def.unlockLevel}
                      </div>
                    ) : (
                      <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0 font-mono-stats text-xs sm:text-sm font-bold text-[#161616] leading-tight">
                        {def.cost.pureInk ? <span>{def.cost.pureInk}墨</span> : null}
                        {def.cost.cedarWood ? <span>{def.cost.cedarWood}杉</span> : null}
                        {def.cost.vermilionSeals ? (
                          <span className="text-[#C81D25]">{def.cost.vermilionSeals}印</span>
                        ) : null}
                      </div>
                    )}
                    {!locked && (
                      <div className="text-[11px] sm:text-xs font-mono-stats font-bold leading-tight mt-0.5 flex items-center justify-between gap-1">
                        <span className={atLimit ? 'text-[#C81D25]' : 'text-[#292524]'}>
                          Posés : {currentCount}/{maxAllowed >= 99 ? '∞' : maxAllowed}
                        </span>
                        {def.baseProduction?.pureInk ? (
                          <span className="text-[#292524]">+{def.baseProduction.pureInk}墨/s</span>
                        ) : def.baseProduction?.cedarWood && def.baseProduction.cedarWood > 0 ? (
                          <span className="text-[#292524]">+{def.baseProduction.cedarWood}杉/s</span>
                        ) : null}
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
