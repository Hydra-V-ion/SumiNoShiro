import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext';
import { getPowerRankValue, HEROES, POWERS, RARITY_META } from '../../data/heroesData';
import { HeroId } from '../../types/game';
import { BattlefieldCanvas } from './BattlefieldCanvas';
import {
  ArrowLeft,
  Bot,
  ChevronDown,
  ChevronUp,
  Combine,
  FastForward,
  Flame,
  HelpCircle,
  Pause,
  Play,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';

export const ExpeditionView: React.FC = () => {
  const {
    sanctuary,
    expedition,
    afkCombatRef,
    lastFusionNotice,
    lastFusedSlot,
    openGuide,
    openHeroesModal,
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
  } = useGame();

  const [selectedPowerIdx, setSelectedPowerIdx] = useState<number | null>(null);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [powersExpanded, setPowersExpanded] = useState(false);

  const snap = afkCombatRef.current?.getSnapshot();
  const activeModifier = snap?.stageModifier ?? expedition.stageModifier;
  const stage = snap?.stage ?? expedition.stage;
  const isLegendaryBoss = stage % 10 === 0;
  const isMiniBoss = !isLegendaryBoss && stage % 5 === 0;
  const runXpPct = Math.min(100, Math.round((expedition.runXp / Math.max(1, expedition.runXpToNext)) * 100));
  const activeSquadIds = sanctuary.activeSquad.filter((id): id is HeroId => Boolean(id));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (expedition.status !== 'fighting') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setExpeditionSpeed(expedition.speed === 0 ? 1 : 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expedition.status, expedition.speed, setExpeditionSpeed]);

  const handlePowerSlotClick = (idx: number) => {
    const clicked = expedition.powerSlots[idx];
    if (selectedPowerIdx === null) {
      if (clicked) setSelectedPowerIdx(idx);
      return;
    }
    if (selectedPowerIdx === idx) {
      setSelectedPowerIdx(null);
      return;
    }
    interactPowerSlots(selectedPowerIdx, idx);
    setSelectedPowerIdx(null);
  };

  return (
    <div className="h-full flex flex-col justify-between gap-1.5 sm:gap-2 w-full overflow-hidden">
      {/* ZONE HAUTE : CHAMP DE BATAILLE AFK INFINI */}
      <section className="parchment-panel sumi-brush-frame p-1.5 sm:p-2.5 h-[36dvh] sm:h-[44dvh] lg:h-[48dvh] min-h-[160px] sm:min-h-[220px] shrink-0 flex flex-col">
        <div className="flex items-center justify-between gap-1.5 mb-1 sm:mb-1.5 text-xs sm:text-base text-[#161616] shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <span
              className={`px-2 sm:px-3 py-0.5 font-display font-bold text-xs sm:text-sm uppercase whitespace-nowrap ${
                isLegendaryBoss || expedition.dungeonMode === 'boss_tower'
                  ? 'hanko-seal'
                  : isMiniBoss
                  ? 'bg-[#B47B2B] text-[#FAF8F5]'
                  : 'bg-[#161616] text-[#FAF8F5]'
              }`}
            >
              {expedition.dungeonMode === 'ink_mine'
                ? `Mine d'Encre · ${Math.ceil(snap?.timeRemaining ?? expedition.timeRemaining ?? 45)}s`
                : expedition.dungeonMode === 'bamboo_forest'
                ? `Forêt Bambous · ${Math.ceil(snap?.timeRemaining ?? expedition.timeRemaining ?? 45)}s`
                : expedition.dungeonMode === 'boss_tower'
                ? `Tour des Boss · Étage ${stage}`
                : `Palier ${stage}${isLegendaryBoss ? ' · SEIGNEUR BOSS' : isMiniBoss ? ' · MINI-BOSS' : ''}`}
            </span>
            <span className="font-mono-stats font-bold text-xs sm:text-sm text-[#292524] flex items-center gap-1 whitespace-nowrap">
              <Trophy className="w-3.5 h-3.5 text-[#B47B2B]" />
              {expedition.dungeonMode === 'boss_tower'
                ? `Record T.${sanctuary.stats?.bossTowerRecord ?? 0}`
                : `Record P.${sanctuary.highestStageReached}`}
            </span>
            {expedition.droppedItemsCount > 0 && (
              <span className="px-1.5 py-0.5 bg-[#B47B2B] text-[#FAF8F5] text-xs font-mono-stats font-bold whitespace-nowrap">
                +{expedition.droppedItemsCount} Équip.
              </span>
            )}
            {activeModifier && (
              <span
                className="px-2 py-0.5 bg-[#EFE8D8] border border-[#C81D25] text-[#C81D25] text-xs font-display font-bold whitespace-nowrap"
                title={activeModifier.description}
              >
                {activeModifier.kanji} {activeModifier.name}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-4 font-mono-stats text-xs sm:text-sm shrink-0">
            <span className="whitespace-nowrap">
              Escouade{' '}
              <strong>
                {snap?.squadAliveCount ?? activeSquadIds.length}/{snap?.squadTotalCount ?? activeSquadIds.length}
              </strong>
            </span>
            <span className="font-bold whitespace-nowrap">
              +{expedition.lootEarned.pureInk.toFixed(0)}墨 +{expedition.lootEarned.cedarWood.toFixed(0)}杉{' '}
              <span className="text-[#C81D25]">+{expedition.lootEarned.vermilionSeals}印</span>
            </span>
          </div>
        </div>

        <BattlefieldCanvas />
      </section>

      {/* ZONE CENTRALE : AUTEL DES POUVOIRS ILLIMITÉS (LEGACY OF DEFENSE) + ESCOUADE */}
      <section className="parchment-panel sumi-brush-frame px-2 sm:px-3.5 py-1.5 sm:py-2 flex-1 min-h-0 flex flex-col justify-between gap-1.5 overflow-hidden">
        {/* Barre d'actions compacte sur 1 ligne */}
        <div className="flex items-center justify-between gap-1.5 border-b border-[#1A1917]/40 sm:border-b-2 sm:border-[#1A1917] pb-1 sm:pb-1.5 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <span className="font-display font-bold text-xs sm:text-base uppercase text-[#161616] whitespace-nowrap">
              Pouvoirs ({expedition.powerSlots.length}) · Niv.{expedition.runLevel}
            </span>
            <div
              className="w-12 sm:w-20 h-2.5 sm:h-3 bg-[#F4EFE6] border border-[#1A1917] overflow-hidden"
              title={`XP de Run : ${expedition.runXp} / ${expedition.runXpToNext}`}
            >
              <div className="h-full bg-[#B47B2B] transition-all" style={{ width: `${runXpPct}%` }} />
            </div>
            {lastFusionNotice && Date.now() - lastFusionNotice.timestamp < 2800 && (
              <span className="hidden md:inline-block hanko-seal px-2 py-0.5 text-xs font-display font-bold animate-hanko-stamp">
                {lastFusionNotice.text}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar">
            {/* Mode Auto-Fusion */}
            <button
              type="button"
              onClick={toggleAutoMerge}
              className={`px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-display font-bold border border-[#1A1917] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                expedition.autoMergeEnabled
                  ? 'bg-[#B47B2B] text-[#FAF8F5]'
                  : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#EAE2D3]'
              }`}
              title="Fusionne automatiquement les pouvoirs identiques obtenus (R.1 → R.10)"
            >
              <Combine className="w-3.5 h-3.5" />
              Auto-Fus. {expedition.autoMergeEnabled ? 'ON' : 'OFF'}
            </button>

            {/* Mode Auto-Choix AFK */}
            <button
              type="button"
              onClick={toggleAutoChoice}
              className={`px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-display font-bold border border-[#1A1917] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                expedition.autoChoiceEnabled
                  ? 'bg-[#2E4A62] text-[#FAF8F5]'
                  : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#EAE2D3]'
              }`}
              title="Laisse l’IA choisir et fusionner automatiquement les cartes de pouvoirs (pur mode AFK)"
            >
              <Bot className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Auto-Choix {expedition.autoChoiceEnabled ? 'ON' : 'OFF'}
            </button>

            {/* Harmonie / Trait du Dragon */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={triggerDragonStroke}
                disabled={expedition.harmony < 100}
                className={`px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-display font-bold border border-[#1A1917] flex items-center gap-1 whitespace-nowrap ${
                  expedition.harmony >= 100
                    ? 'hanko-seal tutorial-pulse cursor-pointer'
                    : 'bg-[#F4EFE6] text-[#161616] cursor-default'
                }`}
              >
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C81D25]" />
                {expedition.harmony >= 100 ? 'DRAGON !' : `${Math.floor(expedition.harmony)}%`}
              </button>
              <button
                type="button"
                onClick={() => openGuide('combat')}
                className="px-1 sm:px-1.5 py-1 border-y border-r border-[#1A1917] bg-[#EAE2D3] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] cursor-pointer"
                title="Guide du combat AFK & Pouvoirs"
              >
                <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>

            {/* Fusionner tout */}
            <button
              type="button"
              onClick={() => {
                fuseAllPowers();
                setSelectedPowerIdx(null);
              }}
              className="px-2 sm:px-2.5 py-1 text-xs sm:text-sm font-display font-bold border border-[#1A1917] bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Combine className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Fusionner
            </button>

            {/* Vue compacte / détaillée */}
            <button
              type="button"
              onClick={() => setPowersExpanded((v) => !v)}
              className="px-1.5 py-1 text-xs font-mono-stats font-bold border border-[#1A1917] bg-[#F4EFE6] text-[#161616] hover:bg-[#EAE2D3] cursor-pointer shrink-0"
              title={powersExpanded ? 'Mode compact' : 'Afficher plus de détails'}
            >
              {powersExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Collection ILLIMITÉE des Pouvoirs de Run (scrollable, badges R.1->R.10, cumul ×N, Transcendants) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-0.5">
          <div className="flex flex-wrap gap-1.5 sm:gap-2 content-start">
            {expedition.powerSlots.map((slot, idx) => {
              const def = POWERS[slot.powerId];
              if (!def) return null;
              const isSelected = selectedPowerIdx === idx;
              const selectedSlot = selectedPowerIdx !== null ? expedition.powerSlots[selectedPowerIdx] : null;
              const canMerge =
                selectedSlot &&
                selectedPowerIdx !== idx &&
                selectedSlot.powerId === slot.powerId &&
                slot.rank < 10;
              const showEnso =
                lastFusedSlot !== null &&
                lastFusedSlot.idx === idx &&
                Date.now() - lastFusedSlot.timestamp < 900;

              return (
                <div
                  key={slot.uid}
                  draggable
                  onDragStart={() => setDragFromIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragFromIdx !== null) {
                      interactPowerSlots(dragFromIdx, idx);
                      setDragFromIdx(null);
                      setSelectedPowerIdx(null);
                    }
                  }}
                  onClick={() => handlePowerSlotClick(idx)}
                  title={`${def.name} (R.${slot.rank} · ×${slot.stacks ?? 1}) — ${def.description}`}
                  className={`relative ${
                    powersExpanded
                      ? 'w-[120px] sm:w-[144px] min-h-[108px]'
                      : 'w-[92px] sm:w-[116px] h-[88px] sm:h-[102px]'
                  } p-1 sm:p-1.5 border flex flex-col items-center justify-between text-center select-none transition-all overflow-hidden ${
                    slot.isTranscendent
                      ? 'bg-[#FAF3E0] border-2 border-[#B47B2B] ring-1 ring-[#C81D25] cursor-pointer'
                      : isSelected
                      ? 'bg-[#FAF6EE] border-[#C81D25] ring-2 ring-[#C81D25] cursor-pointer'
                      : canMerge
                      ? 'bg-[#FAF6EE] border-[#B47B2B] ring-2 ring-[#B47B2B] cursor-pointer'
                      : 'parchment-card hover:border-[#C81D25] cursor-pointer'
                  }`}
                >
                  {showEnso && (
                    <svg
                      key={lastFusedSlot.timestamp}
                      viewBox="0 0 120 120"
                      className="pointer-events-none absolute inset-0 w-full h-full z-30 overflow-visible"
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r="52"
                        fill="none"
                        stroke="#C81D25"
                        strokeWidth="6"
                        strokeLinecap="round"
                        className="animate-enso"
                      />
                    </svg>
                  )}

                  <div className="w-full flex items-center justify-between gap-0.5 border-b border-[#161616]/20 pb-0.5 shrink-0">
                    <span
                      className={`px-1 py-0 text-[10px] font-mono-stats font-bold ${
                        slot.isTranscendent
                          ? 'bg-[#B47B2B] text-[#FAF8F5]'
                          : slot.rank >= 4
                          ? 'bg-[#C81D25] text-[#FAF8F5]'
                          : slot.rank >= 2
                          ? 'bg-[#B47B2B] text-[#FAF8F5]'
                          : 'bg-[#161616] text-[#FAF8F5]'
                      }`}
                    >
                      {slot.isTranscendent ? '★TR' : `R.${slot.rank}`}
                    </span>
                    {(slot.stacks ?? 1) > 1 && (
                      <span className="text-[10px] font-mono-stats font-bold text-[#C81D25]">
                        ×{slot.stacks}
                      </span>
                    )}
                    {expedition.powerSlots.length > 1 && !slot.isTranscendent && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (selectedPowerIdx === idx) setSelectedPowerIdx(null);
                          discardPowerSlot(idx);
                        }}
                        className="p-0.5 text-[#161616] hover:text-[#C81D25] cursor-pointer"
                        title="Retirer ce pouvoir"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div
                    className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center font-display text-base sm:text-lg font-bold text-[#FAF8F5] border border-[#161616] shrink-0"
                    style={{ backgroundColor: def.accent }}
                  >
                    {def.kanji}
                  </div>

                  <div className="text-[10px] sm:text-xs font-display font-bold text-[#161616] line-clamp-1 leading-tight w-full">
                    {def.name}
                  </div>

                  <div className="text-[10px] font-mono-stats font-bold text-[#292524] leading-none">
                    +{getPowerRankValue(slot.powerId, slot.rank)}
                    {def.unit}
                  </div>

                  {powersExpanded && (
                    <div className="text-[10px] text-[#3D3A35] leading-tight line-clamp-2 mt-0.5">
                      {def.description}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Barre Escouade de 5 Héros active (toujours visible au-dessus du pied de page) */}
        <div className="shrink-0 border-t border-[#1A1917]/35 pt-1.5 flex items-center justify-between gap-2">
          <div className="grid grid-cols-5 gap-1 sm:gap-2 flex-1">
            {sanctuary.activeSquad.map((hId, idx) => {
              const def = hId ? HEROES[hId] : null;
              const rar = def ? RARITY_META[def.rarity] : null;
              const liveUnit = snap?.units.find((u) => u.side === 'player' && u.heroId === hId);
              const hpPct = liveUnit ? Math.max(0, Math.round((liveUnit.hp / liveUnit.maxHp) * 100)) : 0;

              return (
                <div
                  key={idx}
                  onClick={() => openHeroesModal('squad')}
                  className="px-1.5 py-1 border bg-[#FAF6EE] flex items-center gap-1.5 cursor-pointer hover:border-[#C81D25] overflow-hidden"
                  style={rar ? { borderColor: rar.border } : { borderColor: 'rgba(22,22,22,0.25)' }}
                  title={def ? `${def.name} — ${def.skillName}` : 'Emplacement d’escouade libre (cliquer pour recruter)'}
                >
                  {def && rar ? (
                    <>
                      <span
                        className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center font-display text-xs sm:text-sm font-bold text-[#FAF8F5] shrink-0"
                        style={{ backgroundColor: rar.color }}
                      >
                        {def.kanji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] sm:text-xs font-display font-bold truncate leading-tight">
                          {def.name.split(' ')[0]}
                        </div>
                        <div className="w-full h-1.5 bg-[#EAE2D3] border border-[#161616]/40 mt-0.5">
                          <div
                            className="h-full bg-[#161616] transition-all"
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <span className="m-auto text-[10px] sm:text-xs font-mono-stats text-[#57534E]">
                      + Héros
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openHeroesModal('squad')}
            className="hidden sm:flex px-2.5 py-1.5 border border-[#161616] bg-[#EFE8D8] text-xs font-display font-bold items-center gap-1 hover:bg-[#161616] hover:text-[#FAF8F5] cursor-pointer shrink-0"
          >
            <Users className="w-4 h-4" />
            Caserne
          </button>
        </div>
      </section>

      {/* ZONE BASSE : PIED DE PAGE COMPACT */}
      <section className="parchment-panel px-2 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-mono-stats font-bold text-[#161616]">
          <span>
            Ennemis : <strong>{snap?.enemiesRemaining ?? 0}</strong>
          </span>
          <div className="hidden sm:block w-24 h-2.5 bg-[#F4EFE6] border border-[#1A1917] overflow-hidden">
            <div
              className="h-full bg-[#C81D25] transition-all"
              style={{ width: `${snap?.waveProgressPct ?? 0}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <div className="flex border border-[#1A1917] sm:border-2 bg-[#F4EFE6] text-[#161616]">
            <button
              type="button"
              onClick={() => setExpeditionSpeed(0)}
              className={`px-2 sm:px-3 py-1 text-xs sm:text-sm font-mono-stats font-bold flex items-center gap-1 cursor-pointer ${
                expedition.speed === 0 ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#EAE2D3]'
              }`}
              title="Pause"
            >
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Pause</span>
            </button>
            <button
              type="button"
              onClick={() => setExpeditionSpeed(1)}
              className={`px-2 sm:px-3 py-1 text-xs sm:text-sm font-mono-stats font-bold border-x border-[#1A1917] sm:border-x-2 flex items-center gap-1 cursor-pointer ${
                expedition.speed === 1 ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#EAE2D3]'
              }`}
            >
              <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 1x
            </button>
            <button
              type="button"
              onClick={() => setExpeditionSpeed(2)}
              className={`px-2 sm:px-3 py-1 text-xs sm:text-sm font-mono-stats font-bold flex items-center gap-1 cursor-pointer ${
                expedition.speed === 2 ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#EAE2D3]'
              }`}
            >
              <FastForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> 2x
            </button>
          </div>

          <button
            type="button"
            onClick={retreatExpedition}
            className="px-2.5 sm:px-3.5 py-1 border border-[#1A1917] sm:border-2 bg-[#F4EFE6] text-[#161616] hover:bg-[#C81D25] hover:text-[#FAF8F5] text-xs sm:text-sm font-display font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="sm:hidden">Sanctuaire</span>
            <span className="hidden sm:inline">Retour au Sanctuaire (100% Butin)</span>
          </button>
        </div>
      </section>

      {/* MODALE CHOIX DE CARTE DE POUVOIR AFK (NIVEAU DE RUN) */}
      {typeof document !== 'undefined' &&
        expedition.status === 'blessing_choice' &&
        expedition.pendingPowerChoices &&
        createPortal(
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
            className="bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          >
            <div className="parchment-panel sumi-brush-frame max-h-[88dvh] w-[94vw] max-w-3xl flex flex-col overflow-hidden animate-card-slide text-[#161616]">
              <div className="shrink-0 text-center border-b-2 border-[#1A1917] px-3 py-3 sm:px-6 sm:py-4">
                <span className="hanko-seal px-3 py-0.5 text-xs sm:text-sm font-display uppercase">
                  Niveau d’Escouade {expedition.runLevel} !
                </span>
                <h2 className="font-display text-lg sm:text-2xl font-bold mt-2">
                  Choisissez un Pouvoir Passif AFK
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
                {expedition.pendingPowerChoices.map((pId) => {
                  const p = POWERS[pId];
                  const hasExisting = expedition.powerSlots.some((s) => s?.powerId === pId);
                  return (
                    <button
                      key={pId}
                      type="button"
                      onClick={() => selectPowerChoice(pId)}
                      className="parchment-card p-3 sm:p-4 text-left hover:border-[#C81D25] hover:ring-2 hover:ring-[#C81D25] transition-all flex flex-col justify-between cursor-pointer"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className="w-10 h-10 sm:w-11 sm:h-11 border-2 border-[#1A1917] flex items-center justify-center font-display text-xl sm:text-2xl font-bold text-[#FAF8F5]"
                            style={{ backgroundColor: p.accent }}
                          >
                            {p.kanji}
                          </span>
                          <span className="text-xs font-mono-stats px-2 py-0.5 font-bold bg-[#161616] text-[#FAF8F5]">
                            {hasExisting ? 'FUSION POSSIBLE !' : p.shortBonus}
                          </span>
                        </div>
                        <h3 className="font-display font-bold text-base sm:text-lg">{p.name}</h3>
                        <p className="text-sm text-[#292524] mt-1 leading-snug">{p.description}</p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-[#1A1917]/25 text-sm font-display font-bold text-[#C81D25] flex items-center gap-1">
                        <Sparkles className="w-4 h-4" />
                        Équiper ce Pouvoir →
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="shrink-0 border-t border-[#1A1917]/25 bg-[#EFE8D8] px-3 py-2 flex items-center justify-between">
                <span className="text-xs sm:text-sm text-[#292524]">
                  Astuce : activez <strong>Auto-Choix</strong> pour jouer en pur mode AFK !
                </span>
                <button
                  type="button"
                  onClick={toggleAutoChoice}
                  className="px-3 py-1.5 bg-[#2E4A62] text-[#FAF8F5] text-xs sm:text-sm font-display font-bold cursor-pointer"
                >
                  Activer Auto-Choix
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODALE FIN DE RUN (ESCOUADE VAINCUE OU DONJON TERMINÉ) */}
      {typeof document !== 'undefined' &&
        (expedition.status === 'defeat' || expedition.status === 'act_victory') &&
        createPortal(
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
            className="bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
          >
            <div className="parchment-panel sumi-brush-frame max-h-[88dvh] w-[94vw] max-w-md flex flex-col overflow-hidden text-center animate-card-slide text-[#161616]">
              <div className="shrink-0 px-3 pt-4 pb-2 sm:px-6 sm:pt-5 border-b border-[#1A1917]/25">
                <div className="inline-block hanko-seal px-3 py-1 font-display text-xs sm:text-sm font-bold uppercase mb-2">
                  {expedition.status === 'act_victory'
                    ? 'Donjon Accompli !'
                    : `Fin de l’Assaut — Palier ${stage}`}
                </div>
                <h2 className="font-display text-lg sm:text-2xl font-bold">
                  {expedition.status === 'act_victory'
                    ? 'Récolte Exceptionnelle !'
                    : 'L’Escouade se Replie au Sanctuaire'}
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3">
                <p className="text-sm sm:text-base text-[#292524] font-medium">
                  Record Campagne : <strong>Palier {sanctuary.highestStageReached}</strong>. Tout le
                  butin et l’équipement looté sont déjà dans votre Sanctuaire !
                </p>

                <div className="p-3 bg-[#F4EFE6] border-2 border-[#1A1917] font-mono-stats text-sm sm:text-base space-y-1 text-[#161616]">
                  <div>Encre Pure : <strong>+{expedition.lootEarned.pureInk.toFixed(1)}</strong></div>
                  <div>Bois de Cèdre : <strong>+{expedition.lootEarned.cedarWood.toFixed(1)}</strong></div>
                  <div className="text-[#C81D25]">Sceaux Vermillon : <strong>+{expedition.lootEarned.vermilionSeals}</strong></div>
                  {expedition.droppedItemsCount > 0 && (
                    <div className="text-[#B47B2B]">
                      Équipements forgés/lootés : <strong>+{expedition.droppedItemsCount}</strong>
                    </div>
                  )}
                  {expedition.lootEarned.blankScrolls > 0 && (
                    <div>Parchemins Vierges : <strong>+{expedition.lootEarned.blankScrolls}</strong></div>
                  )}
                </div>
              </div>

              <div className="shrink-0 border-t border-[#1A1917]/25 bg-[#EFE8D8] p-3 sm:p-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    finishExpeditionModal();
                    openHeroesModal('forge');
                  }}
                  className="flex-1 py-2.5 bg-[#161616] text-[#FAF8F5] font-display font-bold text-sm uppercase cursor-pointer hover:bg-[#B47B2B]"
                >
                  Forge / Héros
                </button>
                <button
                  type="button"
                  onClick={finishExpeditionModal}
                  className="flex-1 py-2.5 hanko-seal font-display font-bold text-sm uppercase cursor-pointer"
                >
                  Sanctuaire
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
