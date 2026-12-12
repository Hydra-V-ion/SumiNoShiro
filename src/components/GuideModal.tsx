import React from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Coins, Compass, Play, Shield, Sparkles, Swords, X } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { BUILDING_ORDER, BUILDINGS } from '../data/gameData';
import { GuideTab } from '../types/game';
import { BuildingIllustration } from './Art/SumiIllustrations';

const TABS: { id: GuideTab; label: string; icon: React.ReactNode }[] = [
  { id: 'tutorial', label: 'Tutoriel (8 étapes)', icon: <Compass className="w-4 h-4" /> },
  { id: 'economy', label: 'Ressources', icon: <Coins className="w-4 h-4" /> },
  { id: 'combat', label: 'Combat & Tapis', icon: <Swords className="w-4 h-4" /> },
  { id: 'synergies', label: 'Synergies & Cité', icon: <Sparkles className="w-4 h-4" /> },
];

const EIGHT_STEPS = [
  {
    num: 1,
    title: 'Poser une Pierre à Encre (Suzuri)',
    desc: 'Sélectionnez la Pierre à Encre dans le dock du bas et cliquez sur une case du plateau isométrique pour produire de l’Encre Pure en continu.',
  },
  {
    num: 2,
    title: 'Bâtir un Dojo Calligraphique adjacent',
    desc: 'Placez un Dojo à côté de votre Pierre à Encre : un filet d’encre vivant relie les deux bâtiments et accélère vos invocations (+15% vitesse).',
  },
  {
    num: 3,
    title: 'Améliorer un bâtiment (Niv. 1 → 5)',
    desc: 'Cliquez sur n’importe quel bâtiment posé pour ouvrir son inspecteur et l’améliorer. Chaque niveau ajoute des détails architecturaux (lanterne, pagode, bannières vermillon, feuille d’or).',
  },
  {
    num: 4,
    title: 'Ouvrir le Rouleau d’Expédition',
    desc: 'Cliquez sur « Expédition » à droite du Sanctuaire et choisissez l’Acte I (jusqu’à 6 Actes progressifs avec leurs propres Boss et Reliques).',
  },
  {
    num: 5,
    title: 'Fusionner les cartes Ofuda (R.1 → R.4)',
    desc: 'Sur le Tapis d’Assemblage, glissez (ou cliquez) deux cartes identiques ensemble pour les faire évoluer vers un rang supérieur (ex: 2 Ashigaru → Samouraï).',
  },
  {
    num: 6,
    title: 'Déployer sur les 3 Voies & Utiliser les Glyphes',
    desc: 'Assignez vos unités aux 3 Sceaux d’Invocation (Voie Haute, Centrale, Basse). Dès le Niveau 3, infusez des Glyphes élémentaires (Foudre, Pierre, Vent, Vermillon, Brume) sur vos unités.',
  },
  {
    num: 7,
    title: 'Déclencher l’Harmonie : Trait du Dragon',
    desc: 'Chaque fusion remplit la jauge d’Harmonie. À 100%, cliquez sur « Harmonie » pour invoquer un immense Dragon d’Encre qui balaie tout le champ de bataille !',
  },
  {
    num: 8,
    title: 'Repli Stratégique & Atelier d’Estampes',
    desc: 'Le bouton « Repli » rentre au Sanctuaire en conservant 100% du butin. Dépensez vos Sceaux Vermillon dans l’Atelier d’Estampes (Niv. 4) pour renforcer définitivement vos familles de cartes.',
  },
];

export const GuideModal: React.FC = () => {
  const { guideTab, openGuide, closeGuide, restartTutorial, sanctuary } = useGame();

  if (!guideTab) return null;

  const content = (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9999 }}
      className="bg-[#161616]/65 flex items-center justify-center p-2 sm:p-4"
      onClick={closeGuide}
    >
      <div
        className="w-[94vw] max-w-3xl max-h-[88dvh] bg-[#F4EFE6] border border-[#161616]/40 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#161616] text-[#F4EFE6] px-3 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#B47B2B] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-editorial text-lg sm:text-2xl font-bold tracking-wider truncate">
                MANUEL DU MAÎTRE-SCRIBE
              </h2>
              <p className="text-sm text-[#EAE2D3]">
                Encyclopédie · Niv. {sanctuary.scribeLevel}
              </p>
            </div>
          </div>
          <button
            onClick={closeGuide}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-[#F4EFE6]/30 hover:bg-[#C81D25] transition-colors shrink-0 cursor-pointer"
            aria-label="Fermer le manuel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="bg-[#EAE2D3] border-b border-[#161616]/25 px-3 sm:px-5 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
          {TABS.map((t) => {
            const active = guideTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => openGuide(t.id)}
                className={`px-3 py-1.5 text-sm font-bold flex items-center gap-1.5 whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#161616] text-[#F4EFE6] border-[#161616]'
                    : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/25 hover:bg-[#161616]/10'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-4 text-[#161616]">
          {/* TAB 1: TUTORIAL (8 STEPS) */}
          {guideTab === 'tutorial' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#EFE8D8] border border-[#161616]/25 p-4">
                <div>
                  <h3 className="font-editorial text-base font-bold">
                    Parcours d’Initiation Pas-à-Pas
                  </h3>
                  <p className="text-sm text-[#292524] mt-0.5">
                    Suivez ces 8 étapes clés ou relancez le guide interactif en direct sur votre écran.
                  </p>
                </div>
                <button
                  onClick={() => {
                    closeGuide();
                    restartTutorial();
                  }}
                  className="px-4 py-2.5 bg-[#C81D25] text-[#F4EFE6] text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#a6161d] shrink-0"
                >
                  <Play className="w-4 h-4" />
                  Lancer le guide en direct
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {EIGHT_STEPS.map((st) => (
                  <div
                    key={st.num}
                    className="bg-[#EFE8D8] border border-[#161616]/25 p-3.5 flex items-start gap-3"
                  >
                    <div className="w-8 h-8 bg-[#161616] text-[#F4EFE6] font-mono text-sm font-bold flex items-center justify-center shrink-0">
                      {st.num}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#161616]">{st.title}</h4>
                      <p className="text-sm text-[#292524] mt-1 leading-snug">{st.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: ECONOMY & RESOURCES */}
          {guideTab === 'economy' && (
            <div className="space-y-4">
              <p className="text-sm text-[#292524]">
                Votre cité produit des ressources en permanence, même pendant vos expéditions. Chaque ressource a un rôle précis :
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="w-8 h-8 bg-[#161616] text-[#F4EFE6] font-editorial font-bold flex items-center justify-center">
                      墨
                    </span>
                    <h4 className="font-bold text-base">Encre Pure</h4>
                  </div>
                  <p className="text-sm text-[#292524] leading-snug">
                    <strong>Usage :</strong> Construire et améliorer les bâtiments du Sanctuaire, graver les estampes.
                    <br />
                    <strong>Sources :</strong> Pierres à Encre (Suzuri), Fours à Suie de Pin, butin d’Expédition.
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="w-8 h-8 bg-[#292524] text-[#F4EFE6] font-editorial font-bold flex items-center justify-center">
                      杉
                    </span>
                    <h4 className="font-bold text-base">Bois de Cèdre</h4>
                  </div>
                  <p className="text-sm text-[#292524] leading-snug">
                    <strong>Usage :</strong> Charpentes, ponts, casernes, merveilles et améliorations architecturales.
                    <br />
                    <strong>Sources :</strong> Forêts de Bambous (synergie +25% entre forêts adjacentes), butin d’Expédition.
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="w-8 h-8 bg-[#C81D25] text-[#F4EFE6] font-editorial font-bold flex items-center justify-center">
                      印
                    </span>
                    <h4 className="font-bold text-base">Sceaux Vermillon</h4>
                  </div>
                  <p className="text-sm text-[#292524] leading-snug">
                    <strong>Usage :</strong> Bâtiments avancés, Merveilles 2×2 et amélioration permanente du rang des cartes dans l’<strong>Atelier d’Estampes</strong>.
                    <br />
                    <strong>Sources :</strong> Vagues et Boss en Expédition, et passivement via la <em>Fonderie de Cloches</em> (Niv. 7).
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="w-8 h-8 bg-[#B47B2B] text-[#F4EFE6] font-editorial font-bold flex items-center justify-center">
                      巻
                    </span>
                    <h4 className="font-bold text-base">Parchemins Vierges</h4>
                  </div>
                  <p className="text-sm text-[#292524] leading-snug">
                    <strong>Usage :</strong> Agrandir définitivement le plateau du Sanctuaire (de 6×6 jusqu’à 12×12 cases).
                    <br />
                    <strong>Sources :</strong> Victoire contre les Boss d’Acte, ou 100 fragments produits par la <em>Papeterie de Mûrier</em> (Niv. 5).
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4 md:col-span-2">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <span className="w-8 h-8 bg-[#161616] text-[#B47B2B] font-editorial font-bold flex items-center justify-center">
                      筆
                    </span>
                    <h4 className="font-bold text-base">Encre d’Expédition & XP de Maîtrise</h4>
                  </div>
                  <p className="text-sm text-[#292524] leading-snug">
                    <strong>Encre d’Expédition :</strong> Ressource temporaire propre à chaque combat. Elle se régénère automatiquement et à chaque ennemi vaincu pour piocher des talismans Ofuda sur le tapis.
                    <br />
                    <strong>XP de Maîtrise :</strong> Gagnée en construisant (+15), fusionnant (+5), vainquant des vagues (+25) et Boss (+150), ou passivement via le <em>Pavillon de Thé Zen</em> (Niv. 2). Débloque les nouveaux bâtiments et les Actes IV à VI.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: COMBAT & MAT */}
          {guideTab === 'combat' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4 space-y-1.5">
                  <h4 className="font-bold text-base flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#C81D25]" />
                    Les 3 Voies de Combat
                  </h4>
                  <p className="text-sm text-[#292524] leading-snug">
                    Le champ de bataille comporte 3 voies parallèles : <strong>Haute (1)</strong>, <strong>Centrale (2)</strong> et <strong>Basse (3)</strong>. Chaque Sceau d’Invocation déploie ses unités sur sa voie. Surveillez les glyphes rouges d’alerte à droite pour anticiper les ennemis lourds !
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4 space-y-1.5">
                  <h4 className="font-bold text-base">Fusion de Rangs (R.1 → R.4)</h4>
                  <p className="text-sm text-[#292524] leading-snug">
                    Glissez une carte sur une carte identique (ou tapez l’une puis l’autre sur mobile) pour la fusionner. Exemple : <em>Ashigaru → Samouraï → Général Shogun → Shogun Céleste</em>. Le bouton <strong>Fusionner tout</strong> combine instantanément toutes les paires.
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4 space-y-1.5">
                  <h4 className="font-bold text-base">Glyphes Élémentaires & Dragon Ryū</h4>
                  <p className="text-sm text-[#292524] leading-snug">
                    Glissez un <strong>Glyphe</strong> sur une unité pour l’infuser : <em>Foudre</em> (éclairs en chaîne), <em>Pierre</em> (+PV & armure), <em>Vent</em> (+portée & recul), <em>Vermillon</em> (vol de vie & critique), <em>Brume</em> (30% esquive). Fusionner un <strong>Shogun R.3 + Foudre/Vermillon</strong> invoque le <strong>Dragon d’Encre Ryū</strong> !
                  </p>
                </div>

                <div className="bg-[#EFE8D8] border border-[#161616]/25 p-4 space-y-1.5">
                  <h4 className="font-bold text-base">Harmonie & Repli Stratégique</h4>
                  <p className="text-sm text-[#292524] leading-snug">
                    Chaque fusion remplit la jauge d’<strong>Harmonie</strong>. À 100%, déclenchez le <strong>Trait du Dragon</strong> pour ravager toutes les voies. Si la Porte faiblit, utilisez le <strong>Repli Stratégique</strong> à tout moment : vous rentrez au Sanctuaire avec <strong>100% du butin</strong> récolté !
                  </p>
                </div>
              </div>

              <div className="bg-[#161616] text-[#F4EFE6] p-3.5 text-sm flex flex-wrap gap-x-6 gap-y-1.5">
                <span className="font-bold text-[#B47B2B]">Raccourcis clavier :</span>
                <span><kbd className="px-1.5 py-0.5 bg-[#292524] font-mono">1</kbd> <kbd className="px-1.5 py-0.5 bg-[#292524] font-mono">2</kbd> <kbd className="px-1.5 py-0.5 bg-[#292524] font-mono">3</kbd> Déployer la carte sélectionnée sur la voie</span>
                <span><kbd className="px-1.5 py-0.5 bg-[#292524] font-mono">Espace</kbd> Pause / Reprendre</span>
              </div>
            </div>
          )}

          {/* TAB 4: SYNERGIES & BUILDINGS */}
          {guideTab === 'synergies' && (
            <div className="space-y-4">
              <div className="bg-[#EFE8D8] border border-[#161616]/25 p-3.5 text-sm text-[#292524]">
                <strong>Chemins d’Encre & Ponts Calligraphiques :</strong> Reliez vos quartiers avec des <em>Chemins d’Encre</em> (Niv. 2) ou des <em>Ponts Calligraphiques</em> (Niv. 3) pour transmettre les bonus d’adjacence à travers toute la cité. Le <em>Grand Château Tenshu</em> (Niv. 9) double tous les bonus transmis par les chemins !
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {BUILDING_ORDER.map((id) => {
                  const b = BUILDINGS[id];
                  const locked = b.unlockLevel > sanctuary.scribeLevel;
                  return (
                    <div
                      key={id}
                      className={`p-3 border flex items-start gap-3 ${
                        locked
                          ? 'bg-[#EAE2D3]/60 border-[#161616]/15 opacity-75'
                          : 'bg-[#EFE8D8] border-[#161616]/25'
                      }`}
                    >
                      <div className="w-11 h-11 bg-[#F4EFE6] border border-[#161616]/20 flex items-center justify-center shrink-0">
                        <BuildingIllustration buildingId={id} className="w-9 h-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#161616]">
                            {b.name} {b.footprint === 2 ? '(2×2)' : ''}
                          </span>
                          <span className="text-xs font-mono font-bold px-1.5 py-0.5 bg-[#161616] text-[#F4EFE6] shrink-0">
                            Niv. {b.unlockLevel}
                          </span>
                        </div>
                        <p className="text-sm text-[#292524] leading-snug mt-0.5">{b.description}</p>
                        <p className="text-sm text-[#C81D25] font-semibold mt-0.5">
                          Synergie : {b.synergyHint}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="shrink-0 bg-[#EAE2D3] border-t border-[#161616]/25 px-3 sm:px-5 py-2.5 flex items-center justify-end">
          <button
            type="button"
            onClick={closeGuide}
            className="px-5 py-2 bg-[#161616] text-[#FAF8F5] text-sm font-display font-bold hover:bg-[#C81D25] cursor-pointer"
          >
            Fermer le Manuel
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
