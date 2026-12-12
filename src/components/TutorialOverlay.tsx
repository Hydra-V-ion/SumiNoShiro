import React from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../context/GameContext';
import { Gift, ScrollText, Shield, Swords, X } from 'lucide-react';

const STEPS: Record<number, { title: string; body: string }> = {
  1: {
    title: 'Action 1 / 5 — Bâtir la Source d’Encre',
    body: 'Sélectionnez la « Pierre à Encre » dans le dock en bas, puis cliquez sur une tuile libre du plateau isométrique.',
  },
  2: {
    title: 'Action 2 / 5 — Tracer une Synergie',
    body: 'Ouvrez l’onglet « Militaire », choisissez le « Dojo Calligraphique » et posez-le sur une tuile adjacente à la Pierre à Encre.',
  },
  3: {
    title: 'Action 3 / 5 — Ouvrir le Rouleau de Combat',
    body: 'Votre Sanctuaire génère désormais son encre ! Cliquez sur « Ouvrir le Rouleau » (en haut à droite) pour lancer l’Acte I.',
  },
  4: {
    title: 'Action 4 / 5 — Fusionner deux Talismans',
    body: 'Glissez une carte « Ashigaru » sur la seconde (ou cliquez sur les deux) pour calligraphier un Samouraï de Rang 2.',
  },
  5: {
    title: 'Action 5 / 5 — Choisir une Voie d’Invocation',
    body: 'Déposez votre « Samouraï » sur l’un des 3 Sceaux d’Invocation (Voie Haute, Centrale ou Basse) pour contrer les Oni !',
  },
  6: {
    title: 'Initiation Accomplie — Récompense du Scribe',
    body: 'Vous maîtrisez les 3 voies et les fusions ! Le bouton « Repli Stratégique » conserve 100% du butin. Réclamez votre tribut :',
  },
};

export const TutorialOverlay: React.FC = () => {
  const { sanctuary, advanceFromPreamble, skipTutorial, completeTutorialFinalStep } = useGame();
  const step = sanctuary.tutorialStep;

  if (typeof document === 'undefined' || step < 0) return null;

  // STEP 0: BLOCKING CENTERED WELCOME MODAL IN PORTAL (SCROLLABLE BODY + PINNED HEADER/FOOTER)
  if (step === 0) {
    return createPortal(
      <div
        style={{ position: 'fixed', inset: 0, zIndex: 9999 }}
        className="bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      >
        <div className="parchment-panel sumi-brush-frame max-h-[88dvh] w-[94vw] max-w-2xl flex flex-col overflow-hidden border-2 border-[#1A1917] shadow-[6px_6px_0px_#161616] animate-card-slide text-[#161616]">
          {/* Pinned Header */}
          <div className="shrink-0 text-center border-b-2 border-[#1A1917] px-3 py-3 sm:px-6 sm:py-4 relative">
            <button
              type="button"
              onClick={skipTutorial}
              className="absolute top-2.5 right-2.5 min-h-[38px] min-w-[38px] flex items-center justify-center border border-[#161616]/30 bg-[#F4EFE6] text-[#161616] hover:bg-[#C81D25] hover:text-[#FAF8F5] cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
            <span className="hanko-seal px-3 py-0.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wider">
              Rouleau Sacré — Sumi-no-Shiro
            </span>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-[#161616] mt-2">
              L’Éveil du Maître-Scribe
            </h2>
            <p className="text-sm sm:text-base text-[#292524] mt-0.5 font-semibold">
              Chaque trait de votre pinceau façonne un rempart contre les Oni.
            </p>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-2.5 sm:space-y-3.5 text-sm sm:text-base text-[#161616]">
            <div className="p-3 sm:p-3.5 bg-[#F4EFE6] border-2 border-[#1A1917] flex items-start gap-3">
              <ScrollText className="w-5 h-5 sm:w-6 sm:h-6 text-[#C81D25] shrink-0 mt-0.5" />
              <div>
                <strong className="font-display text-sm sm:text-base">Votre Rôle (Sumi-Shi) :</strong>{' '}
                Gardien du rouleau sacré, vous donnez vie à une citadelle d’encre et à ses guerriers
                calligraphiés pour repousser la souillure vermillon (<em>Kegare</em>).
              </div>
            </div>

            <div className="p-3 sm:p-3.5 bg-[#F4EFE6] border-2 border-[#1A1917] flex items-start gap-3">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-[#161616] shrink-0 mt-0.5" />
              <div>
                <strong className="font-display text-sm sm:text-base">1. Le Sanctuaire Isométrique :</strong>{' '}
                Construisez, reliez et améliorez vos édifices pour récolter de l’Encre Pure, du
                Bois de Cèdre et débloquer de nouvelles lignées.
              </div>
            </div>

            <div className="p-3 sm:p-3.5 bg-[#F4EFE6] border-2 border-[#1A1917] flex items-start gap-3">
              <Swords className="w-5 h-5 sm:w-6 sm:h-6 text-[#C81D25] shrink-0 mt-0.5" />
              <div>
                <strong className="font-display text-sm sm:text-base">2. L’Expédition à 3 Voies :</strong>{' '}
                Fusionnez vos talismans <em>Ofuda</em> et vos Glyphes sur le tapis, puis assignez
                vos champions aux <strong>3 Voies (Haute, Centrale, Basse)</strong> pour écraser les
                Boss Oni.
              </div>
            </div>
          </div>

          {/* Pinned Footer */}
          <div className="shrink-0 border-t-2 border-[#1A1917] bg-[#EFE8D8] px-3 py-2.5 sm:px-6 sm:py-3.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={skipTutorial}
              className="px-3 py-2 text-sm font-display font-bold text-[#292524] hover:text-[#C81D25] underline cursor-pointer"
            >
              Passer
            </button>
            <button
              type="button"
              onClick={advanceFromPreamble}
              className="px-5 sm:px-7 py-2.5 sm:py-3 hanko-seal font-display font-bold text-sm sm:text-base uppercase tracking-wider cursor-pointer hover:brightness-110"
            >
              Commencer l’initiation →
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  const info = STEPS[step];
  if (!info) return null;

  // STEPS 1..6: COMPACT FLOATING BANNER AT TOP-CENTER IN PORTAL (NEVER TOUCHES LAYOUT)
  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: '76px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
      }}
      className="max-w-xl w-[92vw] pointer-events-auto"
    >
      <aside className="parchment-panel sumi-brush-frame px-4 py-3 border-2 border-[#C81D25] shadow-[0_6px_22px_rgba(22,22,22,0.18)] animate-card-slide text-[#161616]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <span className="hanko-seal px-2 py-0.5 text-sm font-display font-bold">GUIDE</span>
            <h3 className="font-display font-bold text-base text-[#161616]">{info.title}</h3>
          </div>
          <button
            type="button"
            onClick={skipTutorial}
            className="text-[#292524] hover:text-[#C81D25] p-0.5 cursor-pointer"
            title="Fermer le guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#161616] font-medium leading-snug flex-1 min-w-[240px]">
            {info.body}
          </p>

          {step === 6 && (
            <button
              type="button"
              onClick={completeTutorialFinalStep}
              className="px-4 py-1.5 hanko-seal font-display font-bold text-sm flex items-center gap-1.5 cursor-pointer hover:brightness-110 shrink-0"
            >
              <Gift className="w-4 h-4" />
              +50 Encre & +50 XP
            </button>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
};
