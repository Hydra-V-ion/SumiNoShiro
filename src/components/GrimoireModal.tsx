import React from 'react';
import { createPortal } from 'react-dom';
import { CODEX_RECIPES } from '../data/gameData';
import { useGame } from '../context/GameContext';
import { CardIllustration } from './Art/SumiIllustrations';
import { BookOpen, Lock, X } from 'lucide-react';

interface GrimoireModalProps {
  open: boolean;
  onClose: () => void;
}

export const GrimoireModal: React.FC<GrimoireModalProps> = ({ open, onClose }) => {
  const { sanctuary } = useGame();
  if (!open || typeof document === 'undefined') return null;

  const discoveredSet = new Set(sanctuary.discoveredRecipes);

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
                Grimoire des Combinaisons
              </h2>
              <p className="text-sm text-[#292524]">
                Recettes découvertes : <strong>{sanctuary.discoveredRecipes.length}</strong> /{' '}
                {CODEX_RECIPES.length}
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

        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {CODEX_RECIPES.map((recipe) => {
            const unlocked = discoveredSet.has(recipe.id);
            return (
              <div
                key={recipe.id}
                className={`p-3.5 border-2 flex items-center gap-3.5 ${
                  unlocked
                    ? 'bg-[#F4EFE6] border-[#1A1917]'
                    : 'bg-[#EAE2D3] border-[#1A1917]/50'
                }`}
              >
                <div className="w-14 h-14 shrink-0 border-2 border-[#1A1917] bg-[#EAE2D3] flex items-center justify-center p-1">
                  {unlocked ? (
                    <CardIllustration cardId={recipe.resultCardId} className="w-12 h-12" />
                  ) : (
                    <Lock className="w-6 h-6 text-[#292524]" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-[#161616]">
                      {unlocked ? recipe.resultName : 'Sceau Mystère ???'}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-sm font-mono-stats font-bold border border-[#1A1917] ${
                        recipe.category === 'ultimate'
                          ? 'bg-[#C81D25] text-[#FAF8F5]'
                          : recipe.category === 'glyph'
                          ? 'bg-[#161616] text-[#FAF8F5]'
                          : 'bg-[#EAE2D3] text-[#161616]'
                      }`}
                    >
                      {recipe.category === 'ultimate'
                        ? 'ULTIME'
                        : recipe.category === 'glyph'
                        ? 'GLYPHE'
                        : 'FUSION'}
                    </span>
                  </div>
                  <div className="text-sm font-mono-stats font-bold text-[#292524] mt-0.5">
                    {unlocked
                      ? `${recipe.ingredientA} + ${recipe.ingredientB}`
                      : `${recipe.ingredientA} + ???`}
                  </div>
                  <p className="text-sm text-[#292524] mt-0.5">
                    {unlocked ? recipe.summary : 'Réalisez cette fusion en expédition pour la révéler.'}
                  </p>
                </div>
              </div>
            );
          })}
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
