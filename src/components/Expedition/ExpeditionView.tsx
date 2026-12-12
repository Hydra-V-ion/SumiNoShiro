import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ACTS, CARDS } from '../../data/gameData';
import { useGame } from '../../context/GameContext';
import {
  canCardsFuse,
  getEffectiveUnitStats,
  getFusionHint,
  getOfudaDisplayName,
} from '../../engine/synergyEngine';
import { CardIllustration } from '../Art/SumiIllustrations';
import { BattlefieldCanvas } from './BattlefieldCanvas';
import {
  ArrowLeft,
  Combine,
  FastForward,
  Flame,
  HelpCircle,
  Pause,
  Play,
  PlusCircle,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';

const SUMMON_LANE_LABELS = [
  { key: '1', badge: '[1] 上 · Haute', hint: 'Voie Haute' },
  { key: '2', badge: '[2] 中 · Centrale', hint: 'Voie Centrale' },
  { key: '3', badge: '[3] 下 · Basse', hint: 'Voie Basse' },
];

export const ExpeditionView: React.FC = () => {
  const {
    sanctuary,
    bonuses,
    expedition,
    combatRef,
    lastFusionNotice,
    lastFusedSlot,
    openGuide,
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
  } = useGame();

  const [selectedWorkIdx, setSelectedWorkIdx] = useState<number | null>(null);
  const [dragFromWorkIdx, setDragFromWorkIdx] = useState<number | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<string | null>(null);

  const act = useMemo(
    () => ACTS.find((a) => a.id === expedition.actId) ?? ACTS[0],
    [expedition.actId]
  );
  const currentWave = act.waves[expedition.waveIndex] ?? act.waves[0];
  const selectedCard =
    selectedWorkIdx !== null ? expedition.workSlots[selectedWorkIdx] : null;

  const snap = combatRef.current?.getSnapshot();

  // Keyboard shortcuts: 1/2/3 deploy selected card to Lane 0/1/2, Space toggles Pause/Resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (expedition.status !== 'fighting') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setExpeditionSpeed(expedition.speed === 0 ? 1 : 0);
        return;
      }

      if (selectedWorkIdx !== null && (e.key === '1' || e.key === '2' || e.key === '3')) {
        const laneIdx = Number(e.key) - 1;
        const ok = deployToSummonSlot(selectedWorkIdx, laneIdx);
        if (ok) setSelectedWorkIdx(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expedition.status, expedition.speed, selectedWorkIdx, setExpeditionSpeed, deployToSummonSlot]);

  const handleWorkSlotClick = (idx: number) => {
    const clickedCard = expedition.workSlots[idx];
    if (selectedWorkIdx === null) {
      if (clickedCard) setSelectedWorkIdx(idx);
      return;
    }
    if (selectedWorkIdx === idx) {
      setSelectedWorkIdx(null);
      return;
    }
    interactWorkSlots(selectedWorkIdx, idx);
    setSelectedWorkIdx(null);
  };

  const handleSummonSlotClick = (summonIdx: number) => {
    if (selectedWorkIdx !== null) {
      const ok = deployToSummonSlot(selectedWorkIdx, summonIdx);
      if (ok) {
        setSelectedWorkIdx(null);
        return;
      }
    }
    if (expedition.summonSlots[summonIdx]) {
      clearSummonSlot(summonIdx);
    }
  };

  return (
    <div className="h-full flex flex-col justify-between gap-2 w-full overflow-hidden">
      {/* ZONE HAUTE : LE ROULEAU DE COMBAT À 3 VOIES */}
      <section className="parchment-panel sumi-brush-frame p-2 sm:p-2.5 h-[34vh] sm:h-[44vh] lg:h-[48vh] min-h-[180px] sm:min-h-[240px] shrink-0 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 text-base text-[#161616] shrink-0">
          <div className="flex items-center gap-3">
            <span className="hanko-seal px-3 py-0.5 font-display font-bold text-sm uppercase">
              {act.kanji} {act.name}
            </span>
            <span className="font-mono-stats font-bold text-base">
              {currentWave.isBossWave
                ? 'BOSS GARDIEN ONI'
                : `Vague ${expedition.waveIndex + 1} / ${act.waves.length}`}
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono-stats text-base">
            <span>
              Torii :{' '}
              <strong>
                {snap ? Math.ceil(snap.gateHp) : '—'}/{snap ? snap.gateMaxHp : '—'}
              </strong>
              {snap && snap.gateShield > 0 && (
                <span className="ml-1.5 text-[#C81D25] font-bold">
                  (+{Math.ceil(snap.gateShield)} <Shield className="inline w-4 h-4" />)
                </span>
              )}
            </span>
            <span className="text-[#161616] font-bold">
              Butin : +{expedition.lootEarned.pureInk.toFixed(0)}墨 · +
              {expedition.lootEarned.cedarWood.toFixed(0)}杉 · +
              {expedition.lootEarned.vermilionSeals}印
            </span>
          </div>
        </div>

        <BattlefieldCanvas />
      </section>

      {/* ZONE CENTRALE : LE TAPIS D'ASSEMBLAGE + 3 SCEAUX DE VOIE */}
      <section className="parchment-panel sumi-brush-frame px-2.5 sm:px-3.5 py-2 sm:py-2.5 flex-1 min-h-0 flex flex-col justify-between overflow-y-auto xl:overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1A1917] pb-1.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wide text-[#161616]">
              Tapis d’Assemblage & 3 Voies
            </h2>
            {lastFusionNotice && Date.now() - lastFusionNotice.timestamp < 2600 && (
              <span className="hanko-seal px-2.5 py-0.5 text-sm font-display font-bold animate-hanko-stamp">
                {lastFusionNotice.text}
              </span>
            )}
            {expedition.hasteRemaining > 0 && (
              <span className="px-2.5 py-0.5 bg-[#161616] text-[#FAF8F5] text-sm font-mono-stats font-bold flex items-center gap-1">
                <Zap className="w-4 h-4 text-[#B47B2B]" />
                Hâte ×2 ({expedition.hasteRemaining.toFixed(0)}s)
              </span>
            )}
            {expedition.overchargeRemaining > 0 && (
              <span className="px-2.5 py-0.5 bg-[#C81D25] text-[#FAF8F5] text-sm font-mono-stats font-bold">
                Pioche ×2 ({expedition.overchargeRemaining.toFixed(0)}s)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="flex items-center">
              <button
                type="button"
                onClick={triggerDragonStroke}
                disabled={expedition.harmony < 100}
                className={`px-3 py-1 text-sm font-display font-bold border-2 border-[#1A1917] flex items-center gap-1.5 ${
                  expedition.harmony >= 100
                    ? 'hanko-seal tutorial-pulse cursor-pointer'
                    : 'bg-[#F4EFE6] text-[#161616] cursor-default'
                }`}
              >
                <Flame className="w-4 h-4 text-[#C81D25]" />
                {expedition.harmony >= 100 ? 'TRAIT DU DRAGON !' : `Harmonie ${expedition.harmony}%`}
              </button>
              <button
                type="button"
                onClick={() => openGuide('combat')}
                className="px-1.5 py-1 border-y-2 border-r-2 border-[#1A1917] bg-[#EAE2D3] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] cursor-pointer"
                title="Aide sur l’Harmonie et le Trait du Dragon"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-sm font-mono-stats text-[#161616]">
              <div className="w-20 h-3.5 bg-[#F4EFE6] border-2 border-[#1A1917] overflow-hidden">
                <div
                  className="h-full bg-[#161616] transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      (expedition.expeditionInk / expedition.maxExpeditionInk) * 100
                    )}%`,
                  }}
                />
              </div>
              <span className="font-bold">
                {Math.floor(expedition.expeditionInk)}/{expedition.maxExpeditionInk}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                fuseAllPairs();
                setSelectedWorkIdx(null);
              }}
              className="px-3 py-1 text-sm font-display font-bold border-2 border-[#1A1917] bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] flex items-center gap-1.5 cursor-pointer"
            >
              <Combine className="w-4 h-4" />
              Fusionner tout
            </button>

            <button
              type="button"
              onClick={manualDrawCard}
              disabled={
                expedition.expeditionInk < 8 ||
                expedition.workSlots.every((s) => s !== null)
              }
              className={`px-3 py-1 text-sm font-mono-stats font-bold border-2 border-[#1A1917] flex items-center gap-1 ${
                expedition.expeditionInk >= 8 &&
                expedition.workSlots.some((s) => s === null)
                  ? 'bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] cursor-pointer'
                  : 'bg-[#EAE2D3] text-[#292524] opacity-60 cursor-not-allowed'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              Piocher (8)
            </button>
          </div>
        </div>

        {/* Mat Grid: Work Slots (7 cols) + 3 Lane Summon Seals (5 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-center my-1 flex-1 min-h-0">
          <div className="xl:col-span-7">
            <div
              className={`grid gap-2 ${
                expedition.workSlots.length >= 7
                  ? 'grid-cols-4 lg:grid-cols-7'
                  : 'grid-cols-3 lg:grid-cols-6'
              }`}
            >
              {expedition.workSlots.map((card, idx) => {
                const def = card ? CARDS[card.cardId] : null;
                const stats =
                  card && def?.kind === 'unit'
                    ? getEffectiveUnitStats(
                        card,
                        bonuses,
                        sanctuary.cardRanks,
                        expedition.activeBlessings
                      )
                    : null;
                const isSelected = selectedWorkIdx === idx;
                const canFuseWithSelected =
                  selectedCard &&
                  card &&
                  selectedWorkIdx !== idx &&
                  (canCardsFuse(selectedCard, card) ||
                    selectedCard.cardId === 'glyph_duplication' ||
                    selectedCard.cardId === 'transmute_talisman');

                const isTutFuseTarget =
                  sanctuary.tutorialStep === 4 && card?.cardId === 'ashigaru';
                const isTutDeployTarget =
                  sanctuary.tutorialStep === 5 && card?.cardId === 'samurai';
                const showEnso =
                  lastFusedSlot !== null &&
                  lastFusedSlot.idx === idx &&
                  Date.now() - lastFusedSlot.timestamp < 900;

                return (
                  <div
                    key={idx}
                    draggable={Boolean(card)}
                    onDragStart={() => setDragFromWorkIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragFromWorkIdx !== null) {
                        interactWorkSlots(dragFromWorkIdx, idx);
                        setDragFromWorkIdx(null);
                        setSelectedWorkIdx(null);
                      }
                    }}
                    onClick={() => handleWorkSlotClick(idx)}
                    onMouseEnter={() => {
                      if (card && def) {
                        const hint = getFusionHint(card);
                        setHoveredInfo(
                          `${getOfudaDisplayName(card)} — ${def.description}${hint ? ` [${hint}]` : ''}`
                        );
                      }
                    }}
                    onMouseLeave={() => setHoveredInfo(null)}
                    className={`relative h-[138px] sm:h-[146px] p-1.5 border flex flex-col items-center justify-between text-center select-none transition-all ${
                      card
                        ? isSelected
                          ? 'bg-[#FAF6EE] border-[#C81D25] ring-2 ring-[#C81D25] cursor-pointer shadow-[0_4px_16px_rgba(200,29,37,0.18)]'
                          : canFuseWithSelected
                          ? 'bg-[#FAF6EE] border-[#B47B2B] ring-2 ring-[#B47B2B] cursor-pointer shadow-[0_4px_14px_rgba(180,123,43,0.18)]'
                          : 'parchment-card hover:border-[#C81D25] cursor-pointer'
                        : 'bg-[#FAF6EE]/50 border-dashed border-[#161616]/35'
                    } ${isTutFuseTarget || isTutDeployTarget ? 'tutorial-pulse' : ''}`}
                  >
                    {/* Calligraphic Ensō Brush Stroke on Fusion */}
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
                    {card && def ? (
                      <>
                        {/* Authentic Japanese Ofuda top calligraphic ribbon */}
                        <div className="w-full flex items-center justify-between gap-1 border-b border-[#161616]/20 pb-0.5">
                          <span
                            className={`px-1.5 py-0 text-sm font-mono-stats font-bold leading-tight ${
                              def.kind === 'glyph' || def.kind === 'support' || def.rank >= 2
                                ? def.rank >= 3
                                  ? 'bg-[#C81D25] text-[#FAF8F5]'
                                  : 'bg-[#161616] text-[#FAF8F5]'
                                : 'bg-[#EFE8D8] text-[#161616]'
                            }`}
                          >
                            {def.kind === 'glyph'
                              ? 'GLYPHE'
                              : def.kind === 'support'
                              ? 'SORT'
                              : `R.${def.rank}`}
                          </span>

                          {/* Small vermilion corner Hanko seal */}
                          <span className="w-4 h-4 bg-[#C81D25] text-[#FAF8F5] text-[10px] font-display font-bold flex items-center justify-center shrink-0">
                            {def.kanji}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (selectedWorkIdx === idx) setSelectedWorkIdx(null);
                              discardWorkSlot(idx);
                            }}
                            className="p-0.5 text-[#161616] hover:text-[#C81D25] cursor-pointer"
                            title="Recycler (+5 Encre)"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <CardIllustration
                          cardId={card.cardId}
                          infusedGlyph={card.infusedGlyph}
                          className="w-11 h-11 shrink-0"
                        />

                        <div className="text-sm font-display font-bold text-[#161616] line-clamp-2 leading-snug w-full px-0.5">
                          {getOfudaDisplayName(card)}
                        </div>

                        {stats && (
                          <div className="flex items-center justify-center gap-2 text-sm font-mono-stats font-bold text-[#161616] leading-none">
                            <span>⚔️{stats.damage}</span>
                            <span>❤️{stats.hp}</span>
                          </div>
                        )}

                        {def.kind === 'support' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedWorkIdx(null);
                              activateSupportCard(idx);
                            }}
                            className="w-full py-0.5 bg-[#C81D25] text-[#FAF8F5] text-sm font-display font-bold border border-[#8A1117] cursor-pointer hover:brightness-110 leading-tight"
                          >
                            Activer
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="m-auto text-sm text-[#292524] font-mono-stats font-semibold">
                        Vide
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3 ACTIVE LANE SUMMON SEALS (HAUTE, CENTRALE, BASSE) */}
          <div className="xl:col-span-5 border-t-2 xl:border-t-0 xl:border-l-2 border-[#1A1917] pt-2 xl:pt-0 xl:pl-3">
            <div className="grid grid-cols-3 gap-2">
              {expedition.summonSlots.map((slot, sIdx) => {
                const def = slot ? CARDS[slot.card.cardId] : null;
                const laneMeta = SUMMON_LANE_LABELS[sIdx] ?? SUMMON_LANE_LABELS[1];
                const canDeploySelected =
                  selectedCard && CARDS[selectedCard.cardId]?.kind === 'unit';
                const pct = slot
                  ? Math.max(0, 100 - (slot.cooldownRemaining / slot.cooldownTotal) * 100)
                  : 0;
                const isTutSummonHighlight = sanctuary.tutorialStep === 5 && !slot;

                return (
                  <div
                    key={sIdx}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragFromWorkIdx !== null) {
                        deployToSummonSlot(dragFromWorkIdx, sIdx);
                        setDragFromWorkIdx(null);
                        setSelectedWorkIdx(null);
                      }
                    }}
                    onClick={() => handleSummonSlotClick(sIdx)}
                    className={`relative h-[146px] p-2 border flex flex-col items-center justify-between text-center cursor-pointer shadow-[0_4px_14px_rgba(22,22,22,0.08)] ${
                      canDeploySelected
                        ? 'bg-[#FAF6EE] border-[#C81D25] ring-2 ring-[#C81D25]'
                        : slot
                        ? 'bg-[#FAF6EE] border-[#161616]/35'
                        : 'bg-[#FAF6EE]/55 border-dashed border-[#C81D25]/65'
                    } ${isTutSummonHighlight ? 'tutorial-pulse' : ''}`}
                  >
                    <span className="w-full px-1.5 py-0.5 bg-[#161616] text-[#FAF8F5] text-sm font-mono-stats font-bold leading-tight">
                      {laneMeta.badge}
                    </span>

                    {def && slot ? (
                      <>
                        <CardIllustration
                          cardId={slot.card.cardId}
                          infusedGlyph={slot.card.infusedGlyph}
                          className="w-11 h-11 shrink-0"
                        />
                        <div className="text-sm font-display font-bold text-[#161616] line-clamp-2 leading-snug w-full">
                          {getOfudaDisplayName(slot.card)}
                        </div>
                        <div className="w-full h-2 bg-[#EFE8D8] border border-[#161616]/35">
                          <div
                            className="h-full bg-[#C81D25] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="my-auto text-sm text-[#161616] font-bold leading-snug">
                        <Swords className="w-4 h-4 mx-auto mb-0.5 text-[#C81D25]" />
                        {laneMeta.hint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* PERMANENT FIXED-HEIGHT TOOLTIP & QUICK LANE DEPLOY BAR (h-12) — ZERO LAYOUT SHIFT */}
        <div className="h-12 shrink-0 px-3 sm:px-4 bg-[#161616] text-[#FAF8F5] text-sm font-medium flex items-center justify-between gap-2 sm:gap-3 overflow-hidden">
          {selectedWorkIdx !== null && selectedCard && CARDS[selectedCard.cardId]?.kind === 'unit' ? (
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="font-display font-bold text-[#B47B2B] whitespace-nowrap">
                Déployer {getOfudaDisplayName(selectedCard)} :
              </span>
              {[0, 1, 2].map((laneIdx) => (
                <button
                  key={laneIdx}
                  type="button"
                  onClick={() => {
                    const ok = deployToSummonSlot(selectedWorkIdx, laneIdx);
                    if (ok) setSelectedWorkIdx(null);
                  }}
                  className="px-2.5 py-1 bg-[#C81D25] text-[#FAF8F5] text-sm font-display font-bold hover:brightness-110 whitespace-nowrap cursor-pointer"
                >
                  Voie {laneIdx + 1}
                </button>
              ))}
            </div>
          ) : (
            <span className="line-clamp-2 leading-tight">
              {hoveredInfo ??
                'Tapez une carte puis une identique pour fusionner, ou déployez sur Voie 1 / 2 / 3 · [Espace] Pause.'}
            </span>
          )}
          <span className="font-mono-stats shrink-0 font-bold">
            Pioche : {expedition.drawCooldown.toFixed(1)}s
          </span>
        </div>
      </section>

      {/* ZONE BASSE : CONTRÔLES DE RYTHME & PROGRESSION */}
      <section className="parchment-panel px-3 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          {act.waves.map((w, i) => {
            const done = i < expedition.waveIndex;
            const active = i === expedition.waveIndex;
            return (
              <div
                key={w.waveNumber}
                className={`w-8 h-8 border-2 border-[#1A1917] flex items-center justify-center font-mono-stats text-sm font-bold ${
                  done
                    ? 'bg-[#161616] text-[#FAF8F5]'
                    : active
                    ? 'bg-[#C81D25] text-[#FAF8F5]'
                    : 'bg-[#F4EFE6] text-[#161616]'
                }`}
                title={w.isBossWave ? 'Boss Gardien Oni' : `Vague ${w.waveNumber}`}
              >
                {w.isBossWave ? '鬼' : w.waveNumber}
              </div>
            );
          })}
          {expedition.activeBlessings.length > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 ml-2 text-sm text-[#161616] font-bold">
              <Sparkles className="w-4 h-4 text-[#C81D25]" />
              {expedition.activeBlessings.length} Bénédiction(s)
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex border-2 border-[#1A1917] bg-[#F4EFE6] text-[#161616]">
            <button
              type="button"
              onClick={() => setExpeditionSpeed(0)}
              className={`px-3 py-1 text-sm font-mono-stats font-bold flex items-center gap-1 cursor-pointer ${
                expedition.speed === 0 ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#EAE2D3]'
              }`}
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
            <button
              type="button"
              onClick={() => setExpeditionSpeed(1)}
              className={`px-3 py-1 text-sm font-mono-stats font-bold border-x-2 border-[#1A1917] flex items-center gap-1 cursor-pointer ${
                expedition.speed === 1 ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#EAE2D3]'
              }`}
            >
              <Play className="w-4 h-4" /> 1x
            </button>
            <button
              type="button"
              onClick={() => setExpeditionSpeed(2)}
              className={`px-3 py-1 text-sm font-mono-stats font-bold flex items-center gap-1 cursor-pointer ${
                expedition.speed === 2 ? 'bg-[#161616] text-[#FAF8F5]' : 'hover:bg-[#EAE2D3]'
              }`}
            >
              <FastForward className="w-4 h-4" /> 2x
            </button>
          </div>

          <button
            type="button"
            onClick={retreatExpedition}
            className={`px-3.5 py-1 border-2 border-[#1A1917] bg-[#F4EFE6] text-[#161616] hover:bg-[#C81D25] hover:text-[#FAF8F5] text-sm font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              sanctuary.tutorialStep === 6 ? 'tutorial-pulse' : ''
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            Repli Stratégique (100% Butin)
          </button>
        </div>
      </section>

      {/* MODALE ROGUELIKE EN PORTAL : CHOIX DE BÉNÉDICTION */}
      {typeof document !== 'undefined' &&
        expedition.status === 'blessing_choice' &&
        expedition.pendingBlessingChoices &&
        createPortal(
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
            className="bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div className="parchment-panel sumi-brush-frame max-w-3xl w-full p-6 animate-card-slide text-[#161616]">
              <div className="text-center border-b-2 border-[#1A1917] pb-3 mb-4">
                <span className="hanko-seal px-3 py-0.5 text-sm font-display uppercase">
                  Vague {expedition.waveIndex + 1} Purifiée (+25 XP)
                </span>
                <h2 className="font-display text-2xl font-bold mt-2">
                  Choisissez une Bénédiction Calligraphique
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {expedition.pendingBlessingChoices.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectBlessing(b.id)}
                    className="parchment-card p-4 text-left hover:border-[#C81D25] hover:ring-2 hover:ring-[#C81D25] transition-all flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="w-11 h-11 border-2 border-[#1A1917] bg-[#EAE2D3] flex items-center justify-center font-display text-2xl font-bold text-[#161616]">
                          {b.kanji}
                        </span>
                        <span
                          className={`text-sm font-mono-stats uppercase px-2 py-0.5 border border-[#1A1917] font-bold ${
                            b.rarity === 'imperial'
                              ? 'bg-[#C81D25] text-[#FAF8F5]'
                              : b.rarity === 'rare'
                              ? 'bg-[#161616] text-[#FAF8F5]'
                              : 'bg-[#EAE2D3] text-[#161616]'
                          }`}
                        >
                          {b.rarity === 'imperial'
                            ? 'Impériale'
                            : b.rarity === 'rare'
                            ? 'Rare'
                            : 'Commune'}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-lg text-[#161616]">{b.name}</h3>
                      <p className="text-sm text-[#292524] mt-1 leading-relaxed font-medium">
                        {b.description}
                      </p>
                    </div>
                    <div className="mt-4 pt-2 border-t border-[#1A1917]/30 text-sm font-display font-bold text-[#C81D25]">
                      Apposer ce Sceau →
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODALE FIN D'EXPÉDITION EN PORTAL */}
      {typeof document !== 'undefined' &&
        (expedition.status === 'act_victory' || expedition.status === 'defeat') &&
        createPortal(
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
            className="bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div className="parchment-panel sumi-brush-frame max-w-md w-full p-6 text-center animate-card-slide text-[#161616]">
              <div className="inline-block hanko-seal px-3 py-1 font-display text-sm font-bold uppercase mb-3">
                {expedition.status === 'act_victory' ? 'Acte Accompli (+150 XP)' : 'Porte Brisée'}
              </div>
              <h2 className="font-display text-2xl font-bold">
                {expedition.status === 'act_victory'
                  ? `${act.name} Purifié !`
                  : 'Repli vers le Sanctuaire'}
              </h2>
              <p className="text-base text-[#292524] mt-1 font-medium">
                {expedition.status === 'act_victory'
                  ? 'Le Gardien Oni est dissous ! Une Relique permanente a été déposée sur votre Autel.'
                  : 'La Porte du Sanctuaire a cédé, mais vous conservez 100% du butin récolté.'}
              </p>

              <div className="my-4 p-3.5 bg-[#F4EFE6] border-2 border-[#1A1917] font-mono-stats text-base space-y-1 text-[#161616]">
                <div>
                  Encre Pure : <strong>+{expedition.lootEarned.pureInk.toFixed(1)}</strong>
                </div>
                <div>
                  Bois de Cèdre : <strong>+{expedition.lootEarned.cedarWood.toFixed(1)}</strong>
                </div>
                <div className="text-[#C81D25]">
                  Sceaux Vermillon : <strong>+{expedition.lootEarned.vermilionSeals}</strong>
                </div>
                {expedition.lootEarned.blankScrolls > 0 && (
                  <div>
                    Parchemins Vierges : <strong>+{expedition.lootEarned.blankScrolls}</strong>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={finishExpeditionModal}
                className="w-full py-3 hanko-seal font-display font-bold text-base uppercase tracking-wider cursor-pointer hover:brightness-110"
              >
                Retourner au Sanctuaire
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
