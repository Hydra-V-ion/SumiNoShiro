import React from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import { getPowerRankValue, HERO_ORDER, HEROES, POWER_ORDER, POWERS, RARITY_META } from '../data/heroesData';
import { BookOpen, Lock, Sparkles, X } from 'lucide-react';

interface GrimoireModalProps {
  open: boolean;
  onClose: () => void;
}

export const GrimoireModal: React.FC<GrimoireModalProps> = ({ open, onClose }) => {
  const { sanctuary } = useGame();
  if (!open || typeof document === 'undefined') return null;

  const ownedCount = Object.keys(sanctuary.ownedHeroes).length;

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
      className="bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="parchment-panel sumi-brush-frame max-h-[88dvh] w-[94vw] max-w-3xl flex flex-col overflow-hidden animate-card-slide"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between border-b-2 border-[#1A1917] px-3 py-3 sm:px-5 sm:py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#C81D25] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold text-[#161616] leading-tight">
                Grimoire des Héros & Pouvoirs AFK
              </h2>
              <p className="text-sm text-[#292524]">
                Héros recrutés : <strong>{ownedCount}/{HERO_ORDER.length}</strong> ·{' '}
                Pouvoirs de Run : <strong>{POWER_ORDER.length}</strong> (R.1 → R.4)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border-2 border-[#1A1917] bg-[#F4EFE6] hover:bg-[#C81D25] hover:text-[#FAF8F5] cursor-pointer shrink-0"
            aria-label="Fermer le Grimoire"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-5">
          {/* Section 1: 8 AFK Powers */}
          <div>
            <h3 className="font-display text-base font-bold uppercase text-[#161616] mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#C81D25]" />
              Pouvoirs Passifs de l’Autel (Fusion R.1 → R.4)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {POWER_ORDER.map((pId) => {
                const p = POWERS[pId];
                return (
                  <div
                    key={pId}
                    className="p-3 border-2 border-[#1A1917] bg-[#F4EFE6] flex items-start gap-3"
                  >
                    <span
                      className="w-10 h-10 shrink-0 flex items-center justify-center font-display text-xl font-bold text-[#FAF8F5] border border-[#161616]"
                      style={{ backgroundColor: p.accent }}
                    >
                      {p.kanji}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-sm sm:text-base text-[#161616]">
                        {p.name}
                      </div>
                      <p className="text-xs sm:text-sm text-[#292524] leading-snug mt-0.5">
                        {p.description}
                      </p>
                      <div className="text-xs font-mono-stats font-bold text-[#161616] mt-1">
                        R.1: +{getPowerRankValue(pId, 1)} → R.4: +{getPowerRankValue(pId, 4)}{p.unit}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: 12 Heroes Codex */}
          <div>
            <h3 className="font-display text-base font-bold uppercase text-[#161616] mb-2">
              Codex des 12 Héros (Fictifs & Historiques)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {HERO_ORDER.map((hId) => {
                const h = HEROES[hId];
                const rar = RARITY_META[h.rarity];
                const owned = Boolean(sanctuary.ownedHeroes[hId]);
                return (
                  <div
                    key={hId}
                    className={`p-3 border-2 flex items-start gap-3 ${
                      owned ? 'bg-[#F4EFE6]' : 'bg-[#EAE2D3] opacity-75'
                    }`}
                    style={{ borderColor: owned ? rar.border : 'rgba(22,22,22,0.35)' }}
                  >
                    <span
                      className="w-10 h-10 shrink-0 flex items-center justify-center font-display text-xl font-bold text-[#FAF8F5] border border-[#161616]"
                      style={{ backgroundColor: owned ? rar.color : '#57534E' }}
                    >
                      {owned ? h.kanji : <Lock className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-bold text-sm sm:text-base text-[#161616]">
                          {h.name}
                        </span>
                        <span
                          className="px-1.5 py-0.5 text-[11px] font-mono-stats font-bold text-[#FAF8F5]"
                          style={{ backgroundColor: rar.color }}
                        >
                          {rar.label}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#292524] leading-snug mt-0.5">
                        <strong>{h.skillName} :</strong> {h.skillDescription}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t-2 border-[#1A1917] bg-[#EFE8D8] px-3 py-2.5 sm:px-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-[#161616] text-[#FAF8F5] text-sm font-display font-bold hover:bg-[#C81D25] cursor-pointer"
          >
            Fermer le Grimoire
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
