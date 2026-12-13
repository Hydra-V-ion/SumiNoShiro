import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext';
import {
  ACHIEVEMENTS,
  CELESTIAL_TALENTS,
  getPrestigeRewardCelestialInk,
} from '../../data/endgameData';
import { Award, Check, RefreshCw, Sparkles, Trophy, X } from 'lucide-react';

export const EndgameModal: React.FC = () => {
  const {
    endgameModalTab,
    openEndgameModal,
    closeEndgameModal,
    sanctuary,
    claimAchievement,
    buyCelestialTalent,
    performPrestige,
    claimableAchievementsCount,
  } = useGame();

  const [confirmPrestige, setConfirmPrestige] = useState(false);

  if (!endgameModalTab || typeof document === 'undefined') return null;

  const prestigeReward = getPrestigeRewardCelestialInk(sanctuary.highestStageReached);
  const canPrestige = sanctuary.highestStageReached >= 20 && prestigeReward > 0;

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
      className="bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={closeEndgameModal}
    >
      <div
        className="w-[94vw] max-w-3xl max-h-[88dvh] bg-[#F4EFE6] border-2 border-[#1A1917] shadow-2xl flex flex-col overflow-hidden text-[#161616] animate-card-slide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 bg-[#161616] text-[#FAF8F5] px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-5 h-5 text-[#B47B2B] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold truncate">
                HAUTS FAITS & RÉÉCRITURE CÉLESTE
              </h2>
              <p className="text-xs sm:text-sm text-[#EAE2D3]">
                Succès : <strong>{sanctuary.claimedAchievements.length}/{ACHIEVEMENTS.length}</strong> ·{' '}
                Encre Céleste : <strong className="text-[#B47B2B]">天 {sanctuary.celestialInk}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeEndgameModal}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-[#FAF8F5]/30 hover:bg-[#C81D25] cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 bg-[#EAE2D3] border-b border-[#161616]/25 px-3 sm:px-5 py-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEndgameModal('achievements')}
            className={`px-3.5 py-1.5 text-sm font-display font-bold border flex items-center gap-1.5 cursor-pointer ${
              endgameModalTab === 'achievements'
                ? 'bg-[#161616] text-[#FAF8F5] border-[#161616]'
                : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/30'
            }`}
          >
            <Award className="w-4 h-4 text-[#B47B2B]" />
            Hauts Faits ({ACHIEVEMENTS.length})
            {claimableAchievementsCount > 0 && (
              <span className="px-1.5 py-0.5 bg-[#C81D25] text-[#FAF8F5] text-xs font-mono-stats">
                {claimableAchievementsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => openEndgameModal('prestige')}
            className={`px-3.5 py-1.5 text-sm font-display font-bold border flex items-center gap-1.5 cursor-pointer ${
              endgameModalTab === 'prestige'
                ? 'bg-[#C81D25] text-[#FAF8F5] border-[#8A1117]'
                : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/30'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Prestige (天 {sanctuary.celestialInk})
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3">
          {endgameModalTab === 'achievements' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ACHIEVEMENTS.map((ach) => {
                const claimed = sanctuary.claimedAchievements.includes(ach.id);
                const { current, target } = ach.check(sanctuary);
                const pct = Math.min(100, Math.round((current / target) * 100));
                const ready = !claimed && current >= target;

                return (
                  <div
                    key={ach.id}
                    className={`p-3 border-2 flex flex-col justify-between gap-2 ${
                      ready
                        ? 'bg-[#F7E7C6] border-[#C81D25]'
                        : claimed
                        ? 'bg-[#EAE2D3]/70 border-[#161616]/25 opacity-75'
                        : 'bg-[#FAF6EE] border-[#161616]/35'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm sm:text-base">{ach.title}</span>
                        <span className="text-xs font-mono-stats font-bold text-[#C81D25] shrink-0">
                          +{ach.rewardSeals} 印
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#292524] mt-0.5">{ach.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex-1">
                        <div className="w-full h-2 bg-[#EAE2D3] border border-[#161616]/40 overflow-hidden">
                          <div
                            className="h-full bg-[#161616] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-[11px] font-mono-stats text-[#292524] mt-0.5">
                          {Math.min(current, target)} / {target}
                        </div>
                      </div>

                      {claimed ? (
                        <span className="px-2.5 py-1 bg-[#161616] text-[#FAF8F5] text-xs font-display font-bold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Acquis
                        </span>
                      ) : ready ? (
                        <button
                          type="button"
                          onClick={() => claimAchievement(ach.id)}
                          className="px-3 py-1.5 hanko-seal text-xs font-display font-bold cursor-pointer hover:brightness-110"
                        >
                          Réclamer
                        </button>
                      ) : (
                        <span className="text-xs font-mono-stats text-[#57534E]">{pct}%</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {endgameModalTab === 'prestige' && (
            <div className="space-y-4">
              {/* Prestige Action Box */}
              <div className="bg-[#EFE8D8] border-2 border-[#1A1917] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="hanko-seal px-2.5 py-0.5 text-xs font-display font-bold uppercase">
                      Réécriture du Parchemin (Palier 20+)
                    </span>
                    <h3 className="font-display text-lg sm:text-xl font-bold mt-1.5">
                      Transcendez votre Citadelle
                    </h3>
                  </div>
                  <div className="text-right font-mono-stats">
                    <div className="text-xs text-[#292524]">Encre Céleste actuelle</div>
                    <div className="text-xl font-bold text-[#B47B2B]">天 {sanctuary.celestialInk}</div>
                  </div>
                </div>

                <p className="text-sm text-[#292524] leading-snug">
                  Réinitialise les bâtiments et les ressources du Sanctuaire en échange d’
                  <strong>Encre Céleste (天)</strong> permanente. Vous <strong>conservez</strong>{' '}
                  tous vos <strong>Héros</strong>, votre <strong>Équipement</strong>, vos{' '}
                  <strong>Hauts Faits</strong> et vos <strong>Talents Célestes</strong> !
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-sm font-mono-stats font-bold">
                    Record actuel : Palier {sanctuary.highestStageReached} → Gain :{' '}
                    <span className="text-[#C81D25]">+{prestigeReward} 天</span>
                  </span>

                  {confirmPrestige ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          performPrestige();
                          setConfirmPrestige(false);
                          closeEndgameModal();
                        }}
                        className="px-4 py-2 hanko-seal text-sm font-display font-bold cursor-pointer"
                      >
                        Confirmer (+{prestigeReward} 天)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPrestige(false)}
                        className="px-3 py-2 border border-[#161616] bg-[#F4EFE6] text-sm font-bold cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canPrestige}
                      onClick={() => setConfirmPrestige(true)}
                      className={`px-4 py-2 text-sm font-display font-bold border-2 border-[#1A1917] flex items-center gap-1.5 ${
                        canPrestige
                          ? 'hanko-seal cursor-pointer hover:brightness-110'
                          : 'bg-[#EAE2D3] text-[#57534E] opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <RefreshCw className="w-4 h-4" />
                      {canPrestige ? `Réécrire (+${prestigeReward} 天)` : 'Atteignez le Palier 20'}
                    </button>
                  )}
                </div>
              </div>

              {/* Celestial Talent Tree */}
              <div>
                <h4 className="font-display font-bold text-base uppercase mb-2">
                  Arbre des Talents Célestes Permanents
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {CELESTIAL_TALENTS.map((tal) => {
                    const curLvl = sanctuary.celestialTalents?.[tal.id] ?? 0;
                    const maxed = curLvl >= tal.maxLevel;
                    const cost = Math.round(tal.baseCost * Math.pow(1.7, curLvl));
                    const canBuy = !maxed && sanctuary.celestialInk >= cost;

                    return (
                      <div
                        key={tal.id}
                        className="p-3 border-2 border-[#1A1917] bg-[#FAF6EE] flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="w-10 h-10 shrink-0 bg-[#161616] text-[#B47B2B] font-display text-xl font-bold flex items-center justify-center border border-[#B47B2B]">
                            {tal.kanji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display font-bold text-sm sm:text-base">
                                {tal.name}
                              </span>
                              <span className="text-xs font-mono-stats font-bold text-[#C81D25]">
                                Niv. {curLvl}/{tal.maxLevel}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-[#292524] leading-snug mt-0.5">
                              {tal.description}
                            </p>
                            <div className="text-xs font-mono-stats font-bold text-[#B47B2B] mt-0.5">
                              {tal.bonusPerLevelLabel}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => buyCelestialTalent(tal.id)}
                          className={`w-full py-1.5 text-xs sm:text-sm font-mono-stats font-bold border border-[#161616] ${
                            maxed
                              ? 'bg-[#161616] text-[#B47B2B]'
                              : canBuy
                              ? 'bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] cursor-pointer'
                              : 'bg-[#EAE2D3] text-[#57534E] cursor-not-allowed'
                          }`}
                        >
                          {maxed ? 'NIVEAU MAXIMUM' : `Améliorer (${cost} 天)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 bg-[#EAE2D3] border-t border-[#161616]/25 px-3 sm:px-5 py-2.5 flex justify-end">
          <button
            type="button"
            onClick={closeEndgameModal}
            className="px-5 py-2 bg-[#161616] text-[#FAF8F5] text-sm font-display font-bold hover:bg-[#C81D25] cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
