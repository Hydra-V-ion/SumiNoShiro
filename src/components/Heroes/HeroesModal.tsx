import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '../../context/GameContext';
import { EQUIPMENT_TEMPLATES } from '../../data/endgameData';
import {
  computeSquadSynergies,
  ELEMENT_META,
  getEquipmentItemStats,
  getHeroEffectiveStats,
  getHeroLevelUpCost,
  HERO_ORDER,
  HEROES,
  RARITY_META,
  RARITY_ORDER,
} from '../../data/heroesData';
import { EquipSlot, GachaPullResult, HeroId, HeroRarity } from '../../types/game';
import { ArrowUpCircle, Check, Combine, Hammer, Lock, Sparkles, Swords, Users, X } from 'lucide-react';

const SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Arme',
  armor: 'Armure',
  talisman: 'Talisman',
};

export const HeroesModal: React.FC = () => {
  const {
    heroesModalOpen,
    heroesModalTab,
    openHeroesModal,
    closeHeroesModal,
    sanctuary,
    bonuses,
    canAfford,
    pullGacha,
    levelUpHero,
    toggleSquadHero,
    equipItem,
    unequipItem,
    reinforceEquipment,
    fuseEquipment,
  } = useGame();

  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [revealKey, setRevealKey] = useState(0);
  const [forgeHeroId, setForgeHeroId] = useState<HeroId>('kenta');

  const activeSquadIds = useMemo(
    () => sanctuary.activeSquad.filter((id): id is HeroId => Boolean(id)),
    [sanctuary.activeSquad]
  );
  const activeSynergies = useMemo(() => computeSquadSynergies(activeSquadIds), [activeSquadIds]);

  const fuseableGroups = useMemo(() => {
    const counts = new Map<string, { templateId: string; rarity: HeroRarity; count: number }>();
    for (const item of sanctuary.inventory) {
      if (item.equippedHeroId) continue;
      if (item.rarity === 'mythic') continue;
      const key = `${item.templateId}__${item.rarity}`;
      const existing = counts.get(key);
      if (existing) existing.count += 1;
      else counts.set(key, { templateId: item.templateId, rarity: item.rarity, count: 1 });
    }
    return Array.from(counts.values()).filter((g) => g.count >= 3);
  }, [sanctuary.inventory]);

  if (!heroesModalOpen || typeof document === 'undefined') return null;

  const ownedIds = HERO_ORDER.filter((id) => Boolean(sanctuary.ownedHeroes[id]));
  const selectedForgeHero: HeroId = sanctuary.ownedHeroes[forgeHeroId] ? forgeHeroId : ownedIds[0] ?? 'kenta';
  const heroEquipped = sanctuary.inventory.filter((i) => i.equippedHeroId === selectedForgeHero);
  const celAtk = (sanctuary.celestialTalents?.hero_atk ?? 0) * 0.4;
  const celHp = (sanctuary.celestialTalents?.hero_hp ?? 0) * 0.4;

  const handlePull = (count: 1 | 10) => {
    const res = pullGacha(count);
    if (res.length > 0) {
      setPullResults(res);
      setRevealKey((k) => k + 1);
    }
  };

  return createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9998 }}
      className="bg-black/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      onClick={closeHeroesModal}
    >
      <div
        className="w-[94vw] max-w-4xl max-h-[88dvh] bg-[#F4EFE6] border-2 border-[#1A1917] shadow-2xl flex flex-col overflow-hidden text-[#161616] animate-card-slide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 bg-[#161616] text-[#FAF8F5] px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-[#B47B2B] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-bold tracking-wide truncate">
                PAVILLON DES LÉGENDES & FORGE
              </h2>
              <p className="text-xs sm:text-sm text-[#EAE2D3]">
                Escouade : <strong>{activeSquadIds.length}/5</strong> · Héros :{' '}
                <strong>{ownedIds.length}/{HERO_ORDER.length}</strong> · Inventaire :{' '}
                <strong>{sanctuary.inventory.length}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeHeroesModal}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-[#FAF8F5]/30 hover:bg-[#C81D25] cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="shrink-0 bg-[#EAE2D3] border-b border-[#161616]/25 px-3 sm:px-5 py-2 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => openHeroesModal('squad')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-display font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              heroesModalTab === 'squad'
                ? 'bg-[#161616] text-[#FAF8F5] border-[#161616]'
                : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/30'
            }`}
          >
            <Swords className="w-4 h-4" />
            Escouade & Caserne
          </button>
          <button
            type="button"
            onClick={() => openHeroesModal('gacha')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-display font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              heroesModalTab === 'gacha'
                ? 'bg-[#C81D25] text-[#FAF8F5] border-[#8A1117]'
                : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/30'
            } ${sanctuary.freeGachaAvailable ? 'tutorial-pulse' : ''}`}
          >
            <Sparkles className="w-4 h-4" />
            Invocation (Gacha)
            {sanctuary.freeGachaAvailable && (
              <span className="px-1.5 py-0.5 bg-[#B47B2B] text-[#FAF8F5] text-[10px] font-mono-stats">
                GRATUIT
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => openHeroesModal('forge')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-display font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              heroesModalTab === 'forge'
                ? 'bg-[#B47B2B] text-[#FAF8F5] border-[#161616]'
                : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/30'
            }`}
          >
            <Hammer className="w-4 h-4" />
            Forge & Équipement ({sanctuary.inventory.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-4">
          {/* === TAB 1: SQUAD & 25-HERO ROSTER === */}
          {heroesModalTab === 'squad' && (
            <>
              <div className="bg-[#EFE8D8] border border-[#161616]/30 p-3 space-y-2">
                <div className="text-sm font-display font-bold uppercase flex flex-wrap items-center justify-between gap-2">
                  <span>Escouade Active ({activeSquadIds.length} / 5 Héros)</span>
                  <div className="flex flex-wrap items-center gap-1">
                    {activeSynergies.length > 0 ? (
                      activeSynergies.map((syn) => (
                        <span
                          key={syn.id}
                          className="px-2 py-0.5 bg-[#161616] text-[#B47B2B] text-xs font-mono-stats font-bold"
                          title={syn.description}
                        >
                          ★ {syn.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs font-mono-stats text-[#57534E]">
                        Astuce : combinez 3+ même Élément ou Musashi + Kojirō pour des Synergies !
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
                  {sanctuary.activeSquad.map((hId, slotIdx) => {
                    const def = hId ? HEROES[hId] : null;
                    const owned = hId ? sanctuary.ownedHeroes[hId] : undefined;
                    const rar = def ? RARITY_META[def.rarity] : null;
                    const el = def ? ELEMENT_META[def.element] : null;
                    return (
                      <div
                        key={slotIdx}
                        onClick={() => hId && toggleSquadHero(hId)}
                        className={`p-1.5 sm:p-2 border-2 text-center flex flex-col items-center justify-between min-h-[82px] sm:min-h-[96px] ${
                          def && rar
                            ? 'bg-[#FAF6EE] cursor-pointer hover:brightness-95'
                            : 'bg-[#F4EFE6]/60 border-dashed border-[#161616]/30'
                        }`}
                        style={rar ? { borderColor: rar.border } : undefined}
                        title={def ? 'Cliquer pour retirer de l’escouade' : 'Emplacement libre'}
                      >
                        {def && rar && owned && el ? (
                          <>
                            <span
                              className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center font-display text-base sm:text-lg font-bold text-[#FAF8F5]"
                              style={{ backgroundColor: rar.color }}
                            >
                              {def.kanji}
                            </span>
                            <div className="text-[11px] sm:text-xs font-display font-bold leading-tight line-clamp-1 mt-0.5">
                              {def.name.split(' ')[0]}
                            </div>
                            <div className="text-[10px] sm:text-xs font-mono-stats font-bold text-[#292524]">
                              N.{owned.level} · <span style={{ color: el.color }}>{el.kanji}</span>
                            </div>
                          </>
                        ) : (
                          <span className="m-auto text-xs font-mono-stats text-[#57534E]">
                            #{slotIdx + 1}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {HERO_ORDER.map((heroId) => {
                  const def = HEROES[heroId];
                  const rar = RARITY_META[def.rarity];
                  const el = ELEMENT_META[def.element];
                  const owned = sanctuary.ownedHeroes[heroId];
                  const inSquad = sanctuary.activeSquad.includes(heroId);
                  const gear = sanctuary.inventory.filter((i) => i.equippedHeroId === heroId);
                  const stats = getHeroEffectiveStats(
                    heroId,
                    owned,
                    bonuses.globalUnitHpBonusPct,
                    bonuses.meleeDamageBonusPct,
                    gear,
                    celAtk,
                    celHp
                  );
                  const upCost = owned
                    ? getHeroLevelUpCost(heroId, owned.level, bonuses.heroUpgradeDiscountPct)
                    : null;
                  const canLevel = Boolean(owned && upCost && owned.level < 100 && canAfford(upCost));

                  return (
                    <div
                      key={heroId}
                      className={`p-3 border-2 flex flex-col justify-between gap-2 ${
                        owned ? 'bg-[#FAF6EE]' : 'bg-[#EAE2D3]/75 opacity-75'
                      }`}
                      style={{ borderColor: owned ? rar.border : 'rgba(22,22,22,0.25)' }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-12 h-12 shrink-0 flex flex-col items-center justify-center font-display text-2xl font-bold text-[#FAF8F5] border border-[#161616]"
                          style={{ backgroundColor: owned ? rar.color : '#57534E' }}
                        >
                          {owned ? def.kanji : <Lock className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-display font-bold text-base leading-tight">
                              {def.name}
                            </span>
                            <div className="flex items-center gap-1">
                              <span
                                className="px-1.5 py-0.5 text-[11px] font-mono-stats font-bold text-[#FAF8F5]"
                                style={{ backgroundColor: el.color }}
                              >
                                {el.kanji} {el.label}
                              </span>
                              <span
                                className="px-1.5 py-0.5 text-[11px] font-mono-stats font-bold text-[#FAF8F5]"
                                style={{ backgroundColor: rar.color }}
                              >
                                {rar.label}
                              </span>
                            </div>
                          </div>
                          <div className="text-xs font-mono-stats text-[#292524] mt-0.5">
                            {owned ? (
                              <>
                                <strong>Niv.{owned.level}</strong> · ❤️ {stats.hp} · ⚔️ {stats.atk}
                                {gear.length > 0 && (
                                  <span className="ml-1.5 text-[#2E4A62] font-bold">
                                    · ⚔ {gear.length}/3 Équip.
                                  </span>
                                )}
                                {owned.shards > 0 && (
                                  <span className="ml-1.5 text-[#B47B2B] font-bold">
                                    · ★ {owned.shards}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span>Recrutable dans l’onglet Invocation</span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm text-[#292524] leading-snug mt-1">
                            <strong className="text-[#161616]">{def.skillName} :</strong>{' '}
                            {def.skillDescription}
                          </p>
                        </div>
                      </div>

                      {owned && upCost && (
                        <div className="flex items-center gap-2 pt-1 border-t border-[#161616]/15">
                          <button
                            type="button"
                            onClick={() => toggleSquadHero(heroId)}
                            className={`px-2.5 py-1.5 text-xs sm:text-sm font-display font-bold border border-[#161616] flex items-center gap-1 cursor-pointer ${
                              inSquad
                                ? 'bg-[#161616] text-[#FAF8F5]'
                                : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#EAE2D3]'
                            }`}
                          >
                            {inSquad ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Équipe
                              </>
                            ) : (
                              '+ Équiper'
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={!canLevel}
                            onClick={() => levelUpHero(heroId)}
                            className={`flex-1 px-2 py-1.5 text-xs sm:text-sm font-mono-stats font-bold border border-[#161616] flex items-center justify-center gap-1 ${
                              canLevel
                                ? 'bg-[#C81D25] text-[#FAF8F5] hover:brightness-110 cursor-pointer'
                                : 'bg-[#EAE2D3] text-[#292524] opacity-65 cursor-not-allowed'
                            }`}
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" />
                            Niv.{owned.level + 1} ({upCost.pureInk}墨 · {upCost.cedarWood}杉
                            {upCost.vermilionSeals ? ` · ${upCost.vermilionSeals}印` : ''})
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* === TAB 2: GACHA INVOCATION (5 RARITIES) === */}
          {heroesModalTab === 'gacha' && (
            <div className="space-y-4">
              <div className="bg-[#EFE8D8] border-2 border-[#1A1917] p-4 text-center space-y-2">
                <div className="inline-block hanko-seal px-3 py-0.5 text-xs sm:text-sm font-display font-bold uppercase">
                  Autel d’Invocation Impérial ({HERO_ORDER.length} Héros)
                </div>
                <h3 className="font-display text-lg sm:text-2xl font-extrabold">
                  Invoquez Héros Historiques & Divinités Mythiques
                </h3>
                <p className="text-sm text-[#292524] max-w-xl mx-auto">
                  Recrutez <strong>Susanoo</strong>, <strong>Amaterasu</strong>,{' '}
                  <strong>Sasaki Kojirō</strong>, <strong>Miyamoto Musashi</strong>,{' '}
                  <strong>Oda Nobunaga</strong>, <strong>Date Masamune</strong>,{' '}
                  <strong>Takeda Shingen</strong>, <strong>Uesugi Kenshin</strong>… Les doublons
                  octroient <strong>+10 Fragments d’Âme</strong> !
                </p>

                <div className="flex flex-wrap justify-center gap-1.5 text-xs font-mono-stats pt-1">
                  <span className="px-2 py-0.5 bg-[#57534E] text-[#FAF8F5]">Commun 48%</span>
                  <span className="px-2 py-0.5 bg-[#2E4A62] text-[#FAF8F5]">Rare 29%</span>
                  <span className="px-2 py-0.5 bg-[#B47B2B] text-[#FAF8F5]">Épique 15%</span>
                  <span className="px-2 py-0.5 bg-[#C81D25] text-[#FAF8F5]">Légendaire 6.5%</span>
                  <span className="px-2 py-0.5 bg-[#7A161E] text-[#F7E7C6] border border-[#B47B2B]">
                    Mythique 1.5%
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => handlePull(1)}
                    disabled={!sanctuary.freeGachaAvailable && sanctuary.resources.vermilionSeals < 5}
                    className={`px-5 py-2.5 text-sm sm:text-base font-display font-bold border-2 border-[#1A1917] flex items-center gap-2 ${
                      sanctuary.freeGachaAvailable || sanctuary.resources.vermilionSeals >= 5
                        ? 'hanko-seal cursor-pointer hover:brightness-110'
                        : 'bg-[#EAE2D3] text-[#292524] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Invocation ×1 ({sanctuary.freeGachaAvailable ? 'GRATUIT !' : '5 印'})
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePull(10)}
                    disabled={sanctuary.resources.vermilionSeals < 45}
                    className={`px-5 py-2.5 text-sm sm:text-base font-display font-bold border-2 border-[#1A1917] flex items-center gap-2 ${
                      sanctuary.resources.vermilionSeals >= 45
                        ? 'bg-[#161616] text-[#FAF8F5] hover:bg-[#B47B2B] cursor-pointer'
                        : 'bg-[#EAE2D3] text-[#292524] opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-[#B47B2B]" />
                    Invocation ×10 (45 印 · Rare+ garanti)
                  </button>
                </div>
              </div>

              {pullResults && pullResults.length > 0 && (
                <div key={revealKey} className="space-y-2">
                  <h4 className="font-display font-bold text-base uppercase text-center">
                    Sceaux Brisés — Résultat de l’Invocation
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {pullResults.map((res, idx) => {
                      const def = HEROES[res.heroId];
                      const rar = RARITY_META[res.rarity];
                      return (
                        <div
                          key={idx}
                          className="p-2.5 border-2 text-center flex flex-col items-center gap-1 animate-hanko-stamp"
                          style={{ borderColor: rar.border, backgroundColor: rar.bg }}
                        >
                          <span
                            className="w-10 h-10 flex items-center justify-center font-display text-2xl font-bold text-[#FAF8F5] border border-[#161616]"
                            style={{ backgroundColor: rar.color }}
                          >
                            {def.kanji}
                          </span>
                          <div className="font-display font-bold text-xs sm:text-sm leading-tight">
                            {def.name}
                          </div>
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-mono-stats font-bold text-[#FAF8F5]"
                            style={{ backgroundColor: rar.color }}
                          >
                            {rar.label}
                          </span>
                          <span className="text-[11px] font-mono-stats font-bold text-[#161616]">
                            {res.isNew ? '★ NOUVEAU !' : `+${res.shardsGained} Frag.`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === TAB 3: FORGE & HERO EQUIPMENT === */}
          {heroesModalTab === 'forge' && (
            <div className="space-y-4">
              {/* Select Hero to Equip */}
              <div className="bg-[#EFE8D8] border border-[#161616]/30 p-3 space-y-2.5">
                <div className="text-sm font-display font-bold uppercase">
                  1. Choisir un Héros ({HEROES[selectedForgeHero].name})
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {ownedIds.map((hId) => {
                    const h = HEROES[hId];
                    const active = selectedForgeHero === hId;
                    return (
                      <button
                        key={hId}
                        type="button"
                        onClick={() => setForgeHeroId(hId)}
                        className={`px-2.5 py-1.5 text-xs font-display font-bold border whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#161616] text-[#FAF8F5] border-[#161616]'
                            : 'bg-[#F4EFE6] text-[#161616] border-[#161616]/30'
                        }`}
                      >
                        {h.kanji} {h.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                {/* 3 Equipment Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['weapon', 'armor', 'talisman'] as EquipSlot[]).map((slot) => {
                    const item = heroEquipped.find(
                      (i) => EQUIPMENT_TEMPLATES[i.templateId]?.slot === slot
                    );
                    const tpl = item ? EQUIPMENT_TEMPLATES[item.templateId] : null;
                    const rar = item ? RARITY_META[item.rarity] : null;
                    const stats = item ? getEquipmentItemStats(item) : null;
                    const reinforceCost = item
                      ? {
                          pureInk: Math.round(20 * Math.pow(1.3, item.level)),
                          cedarWood: Math.round(15 * Math.pow(1.28, item.level)),
                        }
                      : null;

                    return (
                      <div
                        key={slot}
                        className="p-2.5 border-2 bg-[#FAF6EE] flex flex-col justify-between gap-2"
                        style={{ borderColor: rar ? rar.border : 'rgba(22,22,22,0.25)' }}
                      >
                        <div className="flex items-center justify-between text-xs font-mono-stats font-bold">
                          <span className="uppercase text-[#57534E]">{SLOT_LABELS[slot]}</span>
                          {item && rar && (
                            <span
                              className="px-1.5 py-0.5 text-[#FAF8F5]"
                              style={{ backgroundColor: rar.color }}
                            >
                              {rar.label} +{item.level}
                            </span>
                          )}
                        </div>
                        {item && tpl && stats && reinforceCost ? (
                          <>
                            <div className="font-display font-bold text-sm">{tpl.name}</div>
                            <div className="text-xs font-mono-stats text-[#292524]">
                              {stats.atk > 0 && <span className="mr-2">⚔️+{stats.atk}</span>}
                              {stats.hp > 0 && <span className="mr-2">❤️+{stats.hp}</span>}
                              {stats.critPct > 0 && <span>★+{stats.critPct}%</span>}
                            </div>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                disabled={item.level >= 15 || !canAfford(reinforceCost)}
                                onClick={() => reinforceEquipment(item.uid)}
                                className={`flex-1 py-1 text-xs font-mono-stats font-bold border border-[#161616] ${
                                  item.level < 15 && canAfford(reinforceCost)
                                    ? 'bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] cursor-pointer'
                                    : 'bg-[#EAE2D3] text-[#57534E] cursor-not-allowed'
                                }`}
                              >
                                Forger ({reinforceCost.pureInk}墨·{reinforceCost.cedarWood}杉)
                              </button>
                              <button
                                type="button"
                                onClick={() => unequipItem(item.uid)}
                                className="px-2 py-1 text-xs border border-[#161616] bg-[#F4EFE6] hover:bg-[#C81D25] hover:text-[#FAF8F5] cursor-pointer"
                              >
                                Retirer
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="text-xs text-[#57534E] py-3 text-center">
                            Emplacement vide — équipez un objet ci-dessous
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3-to-1 Rarity Fusion Bar */}
              {fuseableGroups.length > 0 && (
                <div className="bg-[#F4EBD4] border-2 border-[#B47B2B] p-3 space-y-2">
                  <div className="text-sm font-display font-bold flex items-center gap-1.5">
                    <Combine className="w-4 h-4 text-[#C81D25]" />
                    Fusion de Forge disponible (3 identiques → Rareté supérieure !)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {fuseableGroups.map((g) => {
                      const tpl = EQUIPMENT_TEMPLATES[g.templateId];
                      const nextRar = RARITY_ORDER[RARITY_ORDER.indexOf(g.rarity) + 1];
                      return (
                        <button
                          key={`${g.templateId}_${g.rarity}`}
                          type="button"
                          onClick={() => fuseEquipment(g.templateId, g.rarity)}
                          className="px-3 py-1.5 bg-[#161616] text-[#FAF8F5] hover:bg-[#C81D25] text-xs font-display font-bold cursor-pointer"
                        >
                          3× {tpl.name} ({RARITY_META[g.rarity].label}) → {RARITY_META[nextRar].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Inventory List */}
              <div>
                <div className="text-sm font-display font-bold uppercase mb-2">
                  Inventaire d’Équipement ({sanctuary.inventory.length}/60)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {sanctuary.inventory.map((item) => {
                    const tpl = EQUIPMENT_TEMPLATES[item.templateId];
                    if (!tpl) return null;
                    const rar = RARITY_META[item.rarity];
                    const stats = getEquipmentItemStats(item);
                    const isEquippedHere = item.equippedHeroId === selectedForgeHero;
                    return (
                      <div
                        key={item.uid}
                        className="p-2.5 border-2 bg-[#FAF6EE] flex flex-col justify-between gap-1.5"
                        style={{ borderColor: rar.border }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display font-bold text-xs sm:text-sm truncate">
                            {tpl.kanji} {tpl.name}
                          </span>
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-mono-stats font-bold text-[#FAF8F5] shrink-0"
                            style={{ backgroundColor: rar.color }}
                          >
                            {rar.label} +{item.level}
                          </span>
                        </div>
                        <div className="text-xs font-mono-stats text-[#292524]">
                          {SLOT_LABELS[tpl.slot]} · {stats.atk > 0 ? `⚔️+${stats.atk} ` : ''}
                          {stats.hp > 0 ? `❤️+${stats.hp} ` : ''}
                          {stats.critPct > 0 ? `★+${stats.critPct}%` : ''}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            isEquippedHere ? unequipItem(item.uid) : equipItem(item.uid, selectedForgeHero)
                          }
                          className={`w-full py-1 text-xs font-display font-bold border border-[#161616] cursor-pointer ${
                            isEquippedHere
                              ? 'bg-[#161616] text-[#FAF8F5]'
                              : 'bg-[#F4EFE6] text-[#161616] hover:bg-[#C81D25] hover:text-[#FAF8F5]'
                          }`}
                        >
                          {isEquippedHere
                            ? 'Équipé (Retirer)'
                            : item.equippedHeroId
                            ? `Porté par ${HEROES[item.equippedHeroId].name.split(' ')[0]} (Prendre)`
                            : `Équiper sur ${HEROES[selectedForgeHero].name.split(' ')[0]}`}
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
        <div className="shrink-0 bg-[#EAE2D3] border-t border-[#161616]/25 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-mono-stats text-[#292524]">
            墨 {Math.floor(sanctuary.resources.pureInk)} · 杉 {Math.floor(sanctuary.resources.cedarWood)} ·{' '}
            <strong className="text-[#C81D25]">印 {sanctuary.resources.vermilionSeals}</strong>
          </span>
          <button
            type="button"
            onClick={closeHeroesModal}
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
