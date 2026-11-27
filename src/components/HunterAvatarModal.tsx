import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Lock, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { HUNTER_RANKS } from '../data/ascensionData';
import {
  getAvatarsByRank,
  HUNTER_AVATARS,
  HunterAvatarDef,
  isAvatarUnlocked,
  resolveEquippedAvatar,
} from '../data/hunterAvatars';
import { HunterRankId } from '../types';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';
import { HunterRankAvatar, RANK_VISUAL_CONFIG } from './HunterRankAvatar';

interface HunterAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRankFilter?: 'ALL' | 'UNLOCKED' | HunterRankId;
}

export const HunterAvatarModal: React.FC<HunterAvatarModalProps> = ({
  isOpen,
  onClose,
  initialRankFilter = 'ALL',
}) => {
  const {
    activeThemeId,
    soundSettings,
    ascensionState,
    ascensionMetrics,
    equipAscensionAvatar,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const reducedMotion = soundSettings.reducedMotion;

  const equippedAvatar = useMemo(
    () => resolveEquippedAvatar(ascensionState.equippedAvatarId, ascensionMetrics),
    [ascensionState.equippedAvatarId, ascensionMetrics]
  );

  const [rankFilter, setRankFilter] = useState<'ALL' | 'UNLOCKED' | HunterRankId>(
    initialRankFilter
  );
  const [previewAvatar, setPreviewAvatar] = useState<HunterAvatarDef>(equippedAvatar);

  useModalDismiss(isOpen, onClose);

  // Sync preview if modal opens freshly
  React.useEffect(() => {
    if (isOpen) {
      setPreviewAvatar(equippedAvatar);
      setRankFilter(initialRankFilter);
    }
  }, [isOpen, equippedAvatar, initialRankFilter]);

  if (!isOpen || typeof document === 'undefined') return null;

  const totalUnlockedCount = HUNTER_AVATARS.filter((av) =>
    isAvatarUnlocked(av, ascensionMetrics)
  ).length;

  const previewUnlocked = isAvatarUnlocked(previewAvatar, ascensionMetrics);
  const previewIsEquipped = previewAvatar.id === equippedAvatar.id;
  const previewRankDef =
    HUNTER_RANKS.find((r) => r.id === previewAvatar.rankId) || HUNTER_RANKS[0];
  const previewRpNeeded = Math.max(
    0,
    previewAvatar.minRpRequired - ascensionMetrics.totalRp
  );
  const previewSealBlocked =
    !previewUnlocked &&
    previewRpNeeded === 0 &&
    previewRankDef.minAreaCompletionPct > 0;

  const visibleRanks = HUNTER_RANKS.filter((r) => {
    if (rankFilter === 'ALL') return true;
    if (rankFilter === 'UNLOCKED') {
      return getAvatarsByRank(r.id).some((av) =>
        isAvatarUnlocked(av, ascensionMetrics)
      );
    }
    return r.id === rankFilter;
  });

  return createPortal(
    <div
      style={{ zIndex: 100008 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-overlay-fade modal-landscape-container"
    >
      <div className="fixed inset-0 cursor-pointer" onClick={onClose} />

      <SwipeableModalCard
        onClose={onClose}
        isLight={isLight}
        className={`relative w-full max-w-4xl rounded-3xl border shadow-2xl p-4 sm:p-6 space-y-4 z-10 max-h-[92vh] overflow-y-auto animate-scaleIn modal-landscape-card ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-zinc-950 border-zinc-800 text-white'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-3 pb-3 border-b ${
            isLight ? 'border-[#ded7c8]' : 'border-zinc-800/80'
          }`}
        >
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-500 block">
              Ascension Armory
            </span>
            <h2 className="font-mono font-black text-lg sm:text-xl tracking-tight">
              Hunter Rank Avatars
            </h2>
            <p
              className={`text-xs font-mono mt-0.5 ${
                isLight ? 'text-[#5a5247]' : 'text-zinc-400'
              }`}
            >
              {totalUnlockedCount} of {HUNTER_AVATARS.length} unlocked &middot; Current:{' '}
              <span className="font-bold text-amber-500">
                {ascensionMetrics.effectiveRank.name}
              </span>{' '}
              ({ascensionMetrics.totalRp.toLocaleString()} RP)
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
              isLight
                ? 'hover:bg-[#eee8dc] text-[#6e6558]'
                : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            aria-label="Close Avatar Armory"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spotlight Inspector for Selected / Equipped Avatar */}
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isLight
              ? 'bg-[#f5f0e6] border-[#ded7c8]'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-4 min-w-0">
            <HunterRankAvatar
              rankId={previewAvatar.rankId}
              avatarId={previewAvatar.id}
              size="xl"
              isLight={isLight}
              animated={!reducedMotion}
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span
                  className="font-black uppercase"
                  style={{ color: RANK_VISUAL_CONFIG[previewAvatar.rankId].primary }}
                >
                  {previewRankDef.shortLabel} · Slot {previewAvatar.slot}/3
                </span>
                <span className="opacity-40">&middot;</span>
                <span className="font-bold opacity-80">{previewAvatar.monarchClass}</span>
              </div>
              <h3 className="font-mono font-black text-base sm:text-lg truncate">
                {previewAvatar.name}
              </h3>
              <p
                className={`text-xs leading-relaxed ${
                  isLight ? 'text-[#5a5247]' : 'text-zinc-400'
                }`}
              >
                {previewAvatar.lore}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex sm:flex-col items-stretch sm:items-end justify-end gap-2">
            {previewIsEquipped ? (
              <span className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 font-mono font-black text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                <Check className="w-4 h-4" />
                <span>Equipped</span>
              </span>
            ) : previewUnlocked ? (
              <button
                type="button"
                onClick={() => equipAscensionAvatar(previewAvatar.id)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 hover:from-sky-400 hover:to-cyan-300 text-slate-950 font-mono font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md whitespace-nowrap transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Equip Avatar</span>
              </button>
            ) : (
              <div
                className={`px-3.5 py-2 rounded-xl border text-[11px] font-mono font-bold inline-flex items-center gap-1.5 whitespace-nowrap ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  {previewSealBlocked
                    ? `Needs ≥${previewRankDef.minAreaCompletionPct}% All Areas`
                    : `Need ${previewRpNeeded.toLocaleString()} RP`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Rank Filter Segmented Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'ALL' as const, label: 'All (21)' },
            { id: 'UNLOCKED' as const, label: `Unlocked (${totalUnlockedCount})` },
            ...HUNTER_RANKS.map((r) => ({
              id: r.id,
              label: r.id === 'NATIONAL' ? 'National' : `${r.id}-Rank`,
            })),
          ].map((tab) => {
            const active = rankFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRankFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#5a5247] hover:border-sky-500'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Rank-by-Rank 3-Avatar Showcase Grid */}
        <div className="space-y-5">
          {visibleRanks.map((rank) => {
            const avatars = getAvatarsByRank(rank.id);
            const rankUnlocked = avatars.some((av) =>
              isAvatarUnlocked(av, ascensionMetrics)
            );
            const rpShortfall = Math.max(0, rank.minRp - ascensionMetrics.totalRp);
            const isSealHeld =
              !rankUnlocked && rpShortfall === 0 && rank.minAreaCompletionPct > 0;
            const cfg = RANK_VISUAL_CONFIG[rank.id];

            return (
              <section key={rank.id} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span
                      className="font-black uppercase tracking-wider"
                      style={{ color: isLight ? cfg.primary : cfg.secondary }}
                    >
                      {rank.name}
                    </span>
                    <span className="opacity-40">&middot;</span>
                    <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>
                      {rank.minRp.toLocaleString()}+ RP
                      {rank.minAreaCompletionPct > 0
                        ? ` · ≥${rank.minAreaCompletionPct}% Each Area`
                        : ''}
                    </span>
                  </div>

                  <span
                    className={`text-[11px] font-mono font-bold inline-flex items-center gap-1 ${
                      rankUnlocked ? 'text-emerald-500' : 'text-amber-500'
                    }`}
                  >
                    {rankUnlocked ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Unlocked (3/3)</span>
                      </>
                    ) : isSealHeld ? (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Balance Seal Locked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>+{rpShortfall.toLocaleString()} RP to Unlock</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {avatars.map((avatar) => {
                    const unlocked = isAvatarUnlocked(avatar, ascensionMetrics);
                    const isSelected = previewAvatar.id === avatar.id;
                    const isEquipped = equippedAvatar.id === avatar.id;

                    return (
                      <div
                        key={avatar.id}
                        className={`rounded-2xl border p-3.5 transition-all flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'border-sky-500 ring-2 ring-sky-500/30 ' +
                              (isLight ? 'bg-sky-50/70' : 'bg-sky-950/25')
                            : isEquipped
                            ? 'border-emerald-500/60 ' +
                              (isLight ? 'bg-emerald-50/40' : 'bg-emerald-950/20')
                            : isLight
                            ? 'bg-white border-[#ded7c8] hover:border-amber-500/50'
                            : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
                        } ${!unlocked ? 'opacity-75' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewAvatar(avatar)}
                          className="w-full text-left flex items-center gap-3 cursor-pointer"
                        >
                          <div className={`relative shrink-0 ${!unlocked ? 'grayscale-[45%]' : ''}`}>
                            <HunterRankAvatar
                              rankId={avatar.rankId}
                              avatarId={avatar.id}
                              size="md"
                              isLight={isLight}
                              animated={!reducedMotion && unlocked}
                              showRankLabel={false}
                            />
                            {!unlocked && (
                              <span
                                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center"
                                aria-hidden="true"
                              >
                                <Lock className="w-2.5 h-2.5 text-amber-400" />
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="font-mono font-black text-xs truncate">
                              {avatar.name}
                            </div>
                            <div
                              className={`text-[11px] font-mono truncate ${
                                isLight ? 'text-[#6e6558]' : 'text-zinc-400'
                              }`}
                            >
                              {avatar.monarchClass}
                            </div>
                            <div className="text-[10px] font-mono mt-0.5">
                              {isEquipped ? (
                                <span className="text-emerald-500 font-bold">
                                  Active Avatar
                                </span>
                              ) : unlocked ? (
                                <span className="text-sky-500 font-bold">
                                  Ready to Equip
                                </span>
                              ) : (
                                <span className="text-amber-500">
                                  {rank.shortLabel} Locked
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={!unlocked || isEquipped}
                          onClick={() => {
                            setPreviewAvatar(avatar);
                            equipAscensionAvatar(avatar.id);
                          }}
                          className={`w-full py-2 px-3 rounded-xl border font-mono font-bold text-[11px] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                            isEquipped
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500 cursor-default'
                              : unlocked
                              ? isLight
                                ? 'bg-[#fdfbf7] border-sky-500/50 text-sky-700 hover:bg-sky-500 hover:text-[#fdfbf7] cursor-pointer'
                                : 'bg-zinc-950 border-sky-500/40 text-sky-300 hover:bg-sky-500 hover:text-slate-950 cursor-pointer'
                              : isLight
                              ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#8c8273] cursor-not-allowed'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-500 cursor-not-allowed'
                          }`}
                        >
                          {isEquipped ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Equipped</span>
                            </>
                          ) : unlocked ? (
                            <span>Select &amp; Equip</span>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span>
                                {isSealHeld
                                  ? `Requires ${rank.minAreaCompletionPct}% Seal`
                                  : `Unlock at ${rank.minRp.toLocaleString()} RP`}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </SwipeableModalCard>
    </div>,
    document.body
  );
};
