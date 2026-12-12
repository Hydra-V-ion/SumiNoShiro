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
      className="bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="parchment-panel sumi-brush-frame max-w-4xl w-full max-h-[84vh] flex flex-col p-6 animate-card-slide">
        <div className="flex items-center justify-between border-b-2 border-[#1A1917] pb-3 mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-[#C81D25]" />
            <div>
              <h2 className="font-display text-2xl font-bold text-[#161616]">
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
            className="p-2 border-2 border-[#1A1917] bg-[#F4EFE6] hover:bg-[#C81D25] hover:text-[#FAF8F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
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
      </div>
    </div>,
    document.body
  );
};
