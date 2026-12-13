import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { soundEngine } from '../audio/soundEngine';
import { useGame } from '../context/GameContext';
import { getScribeTitle, getXpForNextLevel } from '../data/gameData';
import { GrimoireModal } from './GrimoireModal';
import {
  BookOpen,
  HelpCircle,
  Maximize2,
  Menu,
  Music,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export const HeaderBar: React.FC = () => {
  const {
    mode,
    setMode,
    uiScale,
    toggleUiScale,
    sanctuary,
    expedition,
    levelUpNotice,
    startExpedition,
    openGuide,
    openHeroesModal,
    openEndgameModal,
    claimableAchievementsCount,
    resetSave,
  } = useGame();

  const [confirmReset, setConfirmReset] = useState(false);
  const [grimoireOpen, setGrimoireOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [volume, setVolume] = useState(soundEngine.getVolume());
  const [ambientOn, setAmbientOn] = useState(soundEngine.isAmbientEnabled());

  const xpNeeded = getXpForNextLevel(sanctuary.scribeLevel);
  const xpPct = Math.min(100, Math.round((sanctuary.scribeXp / xpNeeded) * 100));

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
    if (next) setAmbientOn(false);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    soundEngine.setVolume(val);
    if (val > 0 && muted) {
      soundEngine.setMuted(false);
      setMuted(false);
    }
  };

  const handleToggleAmbient = () => {
    const next = soundEngine.toggleAmbient();
    setAmbientOn(next);
    if (next && muted) {
      soundEngine.setMuted(false);
      setMuted(false);
    }
  };

  return (
    <>
      <header className="washi-bg border-b border-[#161616]/30 shadow-[0_2px_12px_rgba(22,22,22,0.06)] z-40 w-full shrink-0">
        {/* === MOBILE 2-ROW COMPACT HEADER (< md) === */}
        <div className="md:hidden px-2.5 py-1.5 flex flex-col gap-1">
          {/* Ligne 1 : Titre compact + Nav Sanctuaire/Expédition + Menu Burger */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="hanko-seal w-7 h-7 flex items-center justify-center font-display text-base font-extrabold select-none shrink-0">
                墨
              </div>
              <h1 className="font-display text-sm font-extrabold tracking-wide leading-none text-[#161616] truncate">
                SUMI-NO-SHIRO
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <nav className="flex items-center border border-[#161616]/35 bg-[#EFE8D8]">
                <button
                  type="button"
                  onClick={() => setMode('sanctuary')}
                  className={`px-2 py-1 text-xs font-display font-bold uppercase flex items-center gap-1 cursor-pointer ${
                    mode === 'sanctuary'
                      ? 'bg-[#161616] text-[#FAF8F5]'
                      : 'text-[#161616]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  Cité
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (expedition.active) setMode('expedition');
                    else {
                      const checkpoint = Math.floor((sanctuary.highestStageReached - 1) / 10) * 10 + 1;
                      startExpedition(checkpoint);
                    }
                  }}
                  className={`px-2 py-1 text-xs font-display font-bold uppercase border-l border-[#161616]/35 flex items-center gap-1 cursor-pointer ${
                    mode === 'expedition'
                      ? 'bg-[#C81D25] text-[#FAF8F5]'
                      : 'text-[#161616]'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  Combat
                </button>
              </nav>

              <button
                type="button"
                onClick={() => openHeroesModal(sanctuary.freeGachaAvailable ? 'gacha' : 'squad')}
                className={`min-h-[34px] px-2 flex items-center gap-1 border border-[#161616]/35 bg-[#EFE8D8] text-xs font-display font-bold text-[#161616] cursor-pointer ${
                  sanctuary.freeGachaAvailable ? 'tutorial-pulse' : ''
                }`}
                title="Héros & Invocation"
              >
                <Users className="w-3.5 h-3.5 text-[#C81D25]" />
                {sanctuary.activeSquad.filter(Boolean).length}/5
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center border border-[#161616]/35 bg-[#EFE8D8] text-[#161616] cursor-pointer"
                aria-label="Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Ligne 2 : Barre fine des ressources + XP sur une seule ligne */}
          <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#EFE8D8] border border-[#161616]/30 font-mono-stats text-xs text-[#161616]">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span title="Encre Pure"><strong>墨{Math.floor(sanctuary.resources.pureInk)}</strong></span>
              <span title="Bois de Cèdre"><strong>杉{Math.floor(sanctuary.resources.cedarWood)}</strong></span>
              <span title="Sceaux Vermillon"><strong className="text-[#C81D25]">印{sanctuary.resources.vermilionSeals}</strong></span>
              <span title="Parchemins Vierges"><strong>巻{sanctuary.resources.blankScrolls}</strong></span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-display font-bold text-[#C81D25]">N.{sanctuary.scribeLevel}</span>
              <div className="w-12 h-2 bg-[#F4EFE6] border border-[#1A1917] overflow-hidden">
                <div className="h-full bg-[#161616] transition-all" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* === DESKTOP SINGLE-ROW HEADER (>= md) === */}
        <div className="hidden md:flex w-full px-5 py-2 flex-wrap items-center justify-between gap-2.5">
          {/* Brand & Scribe Mastery Level */}
          <div className="flex items-center gap-3">
            <div className="hanko-seal w-10 h-10 flex items-center justify-center font-display text-2xl font-extrabold select-none shrink-0">
              墨
            </div>
            <div>
              <h1 className="font-display text-xl font-extrabold tracking-wider leading-none text-[#161616]">
                SUMI-NO-SHIRO
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm font-display font-bold text-[#C81D25]">
                  Niv. {sanctuary.scribeLevel}
                  <span className="hidden lg:inline"> — {getScribeTitle(sanctuary.scribeLevel)}</span>
                </span>
                <div
                  className="w-20 h-2.5 bg-[#EAE2D3] border border-[#1A1917] overflow-hidden"
                  title={`XP : ${sanctuary.scribeXp} / ${xpNeeded}`}
                >
                  <div className="h-full bg-[#161616] transition-all" style={{ width: `${xpPct}%` }} />
                </div>
                <span className="text-sm font-mono-stats text-[#161616] font-bold">
                  {sanctuary.scribeXp}/{xpNeeded}
                </span>
              </div>
            </div>
          </div>

          {/* Mode Navigation + Grimoire */}
          <div className="flex items-center gap-2">
            <nav className="flex items-center border border-[#161616]/35 bg-[#EFE8D8] shadow-[0_2px_8px_rgba(22,22,22,0.06)]">
              <button
                type="button"
                onClick={() => setMode('sanctuary')}
                className={`px-3.5 py-1.5 text-sm font-display font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
                  mode === 'sanctuary'
                    ? 'bg-[#161616] text-[#FAF8F5]'
                    : 'text-[#161616] hover:bg-[#FAF6EE]'
                }`}
              >
                <Shield className="w-4 h-4" />
                Sanctuaire
              </button>
              <button
                type="button"
                onClick={() => {
                  if (expedition.active) setMode('expedition');
                  else {
                    const checkpoint = Math.floor((sanctuary.highestStageReached - 1) / 10) * 10 + 1;
                    startExpedition(checkpoint);
                  }
                }}
                className={`px-3.5 py-1.5 text-sm font-display font-bold uppercase border-l border-[#161616]/35 flex items-center gap-1.5 cursor-pointer ${
                  mode === 'expedition'
                    ? 'bg-[#C81D25] text-[#FAF8F5]'
                    : 'text-[#161616] hover:bg-[#FAF6EE]'
                }`}
              >
                <Swords className="w-4 h-4" />
                Campagne AFK
              </button>
            </nav>

            <button
              type="button"
              onClick={() => openHeroesModal(sanctuary.freeGachaAvailable ? 'gacha' : 'squad')}
              className={`flex px-3 py-1.5 text-sm font-display font-bold border border-[#161616]/35 bg-[#FAF6EE] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] shadow-[0_2px_8px_rgba(22,22,22,0.06)] items-center gap-1.5 cursor-pointer ${
                sanctuary.freeGachaAvailable ? 'tutorial-pulse' : ''
              }`}
            >
              <Users className="w-4 h-4 text-[#C81D25]" />
              Héros ({sanctuary.activeSquad.filter(Boolean).length}/5)
            </button>

            <button
              type="button"
              onClick={() => openEndgameModal('achievements')}
              className="relative flex px-3 py-1.5 text-sm font-display font-bold border border-[#161616]/35 bg-[#FAF6EE] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] shadow-[0_2px_8px_rgba(22,22,22,0.06)] items-center gap-1.5 cursor-pointer"
              title="Hauts Faits & Prestige Céleste"
            >
              <Trophy className="w-4 h-4 text-[#B47B2B]" />
              Succès
              {claimableAchievementsCount > 0 && (
                <span className="px-1.5 py-0 bg-[#C81D25] text-[#FAF8F5] text-xs font-mono-stats">
                  {claimableAchievementsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setGrimoireOpen(true)}
              className="flex px-3 py-1.5 text-sm font-display font-bold border border-[#161616]/35 bg-[#FAF6EE] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] shadow-[0_2px_8px_rgba(22,22,22,0.06)] items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#C81D25]" />
              Grimoire
            </button>
          </div>

          {/* Resources + Desktop Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-3 px-3.5 py-1 bg-[#EFE8D8] border border-[#161616]/35 shadow-[0_2px_8px_rgba(22,22,22,0.06)] font-mono-stats text-lg text-[#161616]">
              <span title="Encre Pure">
                <strong>墨 {Math.floor(sanctuary.resources.pureInk)}</strong>
              </span>
              <span className="text-[#292524]">|</span>
              <span title="Bois de Cèdre">
                <strong>杉 {Math.floor(sanctuary.resources.cedarWood)}</strong>
              </span>
              <span className="text-[#292524]">|</span>
              <span title="Sceaux Vermillon">
                <strong className="text-[#C81D25]">印 {sanctuary.resources.vermilionSeals}</strong>
              </span>
              <span className="text-[#292524]">|</span>
              <span title="Parchemins Vierges" className="flex items-center gap-1">
                <ScrollText className="w-4 h-4 text-[#161616]" />
                <strong>{sanctuary.resources.blankScrolls}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2 py-1 bg-[#EFE8D8] border border-[#161616]/35 text-[#161616]">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="p-1 hover:text-[#C81D25] cursor-pointer"
                  title={muted ? 'Activer le son' : 'Couper le son'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-14 accent-[#161616] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={handleToggleAmbient}
                  className={`px-2 py-0.5 text-sm font-display font-bold border border-[#1A1917] flex items-center gap-1 cursor-pointer ${
                    ambientOn
                      ? 'bg-[#161616] text-[#FAF8F5]'
                      : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#EAE2D3]'
                  }`}
                >
                  <Music className="w-3.5 h-3.5" />
                  Koto
                </button>
              </div>

              <button
                type="button"
                onClick={toggleUiScale}
                className="px-2.5 py-1.5 text-sm font-mono-stats font-bold border border-[#161616]/35 bg-[#EFE8D8] text-[#161616] hover:bg-[#FAF6EE] flex items-center gap-1 cursor-pointer"
                title="Taille d'interface (100% / 115%)"
              >
                <Maximize2 className="w-4 h-4" />
                {uiScale}%
              </button>

              <button
                type="button"
                onClick={() => openGuide('tutorial')}
                className="px-2.5 py-1.5 text-sm font-display font-bold border border-[#161616]/35 bg-[#EFE8D8] text-[#161616] hover:bg-[#161616] hover:text-[#FAF8F5] flex items-center gap-1 cursor-pointer"
                title="Ouvrir le Manuel du Maître-Scribe"
              >
                <HelpCircle className="w-4 h-4" />
                Guide
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetSave();
                      setConfirmReset(false);
                    }}
                    className="px-2.5 py-1.5 text-sm font-mono-stats font-bold bg-[#C81D25] text-[#FAF8F5] border border-[#1A1917] cursor-pointer"
                  >
                    Oui
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1.5 text-sm font-mono-stats font-bold bg-[#EAE2D3] text-[#161616] border border-[#1A1917] cursor-pointer"
                  >
                    Non
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="p-1.5 border border-[#161616]/35 bg-[#EFE8D8] text-[#161616] hover:bg-[#C81D25] hover:text-[#FAF8F5] cursor-pointer"
                  title="Réinitialiser la sauvegarde"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Floating Level Up Toast (absolute so zero layout shift) */}
        {levelUpNotice && Date.now() - levelUpNotice.timestamp < 5500 && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#161616] text-[#FAF8F5] border-2 border-[#B47B2B] px-4 sm:px-5 py-2.5 flex items-center gap-2.5 text-sm sm:text-base font-display shadow-[4px_4px_0px_#C81D25] animate-card-slide max-w-[92vw]">
            <Sparkles className="w-5 h-5 text-[#B47B2B] shrink-0" />
            <span className="font-bold text-[#FAF8F5] shrink-0">NIVEAU {levelUpNotice.level} !</span>
            <span className="leading-snug">{levelUpNotice.unlocks}</span>
          </div>
        )}
      </header>

      {/* Mobile Burger Drawer (Portal) */}
      {mobileMenuOpen &&
        createPortal(
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
            className="bg-[#161616]/60 flex justify-end"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="w-72 max-w-[85vw] h-full bg-[#F4EFE6] border-l border-[#161616]/40 p-4 flex flex-col gap-3 overflow-y-auto text-[#161616]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#161616]/25 pb-2.5">
                <span className="font-display font-bold text-base">MENU DU SCRIBE</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-[#161616]/30"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-[#EFE8D8] border border-[#161616]/25 p-3 font-mono-stats text-sm space-y-1">
                <div>Parchemins Vierges : <strong>巻 {sanctuary.resources.blankScrolls}</strong></div>
                <div>XP : <strong>{sanctuary.scribeXp} / {xpNeeded}</strong></div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openHeroesModal('gacha');
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-display font-bold border border-[#161616]/35 bg-[#EFE8D8] flex items-center gap-2"
              >
                <Users className="w-4 h-4 text-[#C81D25]" />
                Héros & Invocation ({sanctuary.activeSquad.filter(Boolean).length}/5)
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openEndgameModal('achievements');
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-display font-bold border border-[#161616]/35 bg-[#EFE8D8] flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#B47B2B]" />
                  Hauts Faits & Prestige
                </span>
                {claimableAchievementsCount > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#C81D25] text-[#FAF8F5] text-xs font-mono-stats">
                    {claimableAchievementsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openGuide('tutorial');
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-display font-bold border border-[#161616]/35 bg-[#EFE8D8] flex items-center gap-2"
              >
                <HelpCircle className="w-4 h-4 text-[#C81D25]" />
                Manuel & Guide (4 onglets)
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGrimoireOpen(true);
                }}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-display font-bold border border-[#161616]/35 bg-[#EFE8D8] flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4 text-[#C81D25]" />
                Grimoire des Fusions
              </button>

              <div className="bg-[#EFE8D8] border border-[#161616]/25 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">Audio</span>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="px-2.5 py-1 text-sm border border-[#161616]/30 bg-[#F4EFE6] flex items-center gap-1"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    {muted ? 'Muet' : 'Actif'}
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-full accent-[#161616]"
                />
                <button
                  type="button"
                  onClick={handleToggleAmbient}
                  className={`w-full min-h-[40px] text-sm font-display font-bold border border-[#161616] flex items-center justify-center gap-1.5 ${
                    ambientOn ? 'bg-[#161616] text-[#FAF8F5]' : 'bg-[#F4EFE6] text-[#161616]'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  Musique Koto : {ambientOn ? 'ON' : 'OFF'}
                </button>
              </div>

              <button
                type="button"
                onClick={toggleUiScale}
                className="w-full min-h-[44px] px-3 py-2 text-sm font-mono-stats font-bold border border-[#161616]/35 bg-[#EFE8D8] flex items-center gap-2"
              >
                <Maximize2 className="w-4 h-4" />
                Échelle UI : {uiScale}%
              </button>

              <div className="mt-auto pt-3 border-t border-[#161616]/25">
                {confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetSave();
                        setConfirmReset(false);
                        setMobileMenuOpen(false);
                      }}
                      className="flex-1 min-h-[44px] text-sm font-bold bg-[#C81D25] text-[#FAF8F5]"
                    >
                      Confirmer Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 min-h-[44px] text-sm font-bold bg-[#EAE2D3] border border-[#161616]"
                    >
                      Annuler
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-bold border border-[#C81D25] text-[#C81D25] flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Réinitialiser la partie
                  </button>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      <GrimoireModal open={grimoireOpen} onClose={() => setGrimoireOpen(false)} />
    </>
  );
};
