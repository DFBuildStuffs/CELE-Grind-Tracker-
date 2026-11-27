import React, { useEffect, useMemo, useState } from 'react';
import { Check, Crown, Grid, Lock, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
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
import { HunterRankAvatar, RANK_VISUAL_CONFIG } from './HunterRankAvatar';
import { getRankButtonTheme } from '../utils/rankAuraTheme';

interface HunterAvatarSelectionPanelProps {
  onOpenFullArmory: () => void;
}

const SLOT_ROMAN: Record<1 | 2 | 3, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
};

export const HunterAvatarSelectionPanel: React.FC<HunterAvatarSelectionPanelProps> = ({
  onOpenFullArmory,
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
  const currentRank = ascensionMetrics.effectiveRank;

  const equippedAvatar = useMemo(
    () => resolveEquippedAvatar(ascensionState.equippedAvatarId, ascensionMetrics),
    [ascensionState.equippedAvatarId, ascensionMetrics]
  );

  const currentRankAvatars = useMemo(
    () => getAvatarsByRank(currentRank.id),
    [currentRank.id]
  );

  const [previewAvatar, setPreviewAvatar] = useState<HunterAvatarDef>(equippedAvatar);
  const [showOtherRanks, setShowOtherRanks] = useState(false);

  // Keep preview synchronized if user equips a new avatar or ranks up
  useEffect(() => {
    setPreviewAvatar(equippedAvatar);
  }, [equippedAvatar.id]);

  const previewUnlocked = isAvatarUnlocked(previewAvatar, ascensionMetrics);
  const previewEquipped = equippedAvatar.id === previewAvatar.id;
  const previewRankCfg = RANK_VISUAL_CONFIG[previewAvatar.rankId];
  const previewRankMeta = HUNTER_RANKS.find((r) => r.id === previewAvatar.rankId);
  const rankBtnTheme = getRankButtonTheme(currentRank.id, isLight);
  const previewRankBtnTheme = getRankButtonTheme(previewAvatar.rankId, isLight);

  const unlockedCount = useMemo(
    () => HUNTER_AVATARS.filter((a) => isAvatarUnlocked(a, ascensionMetrics)).length,
    [ascensionMetrics]
  );

  const otherRanks = useMemo(
    () => HUNTER_RANKS.filter((r) => r.id !== currentRank.id),
    [currentRank.id]
  );

  return (
    <section className="space-y-5 min-w-0" aria-label="Avatar Selection Sub-Menu">
      {/* Main Split: Visual Character Preview + Current Rank's 3 Unique Avatars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Visual Character Preview Stage */}
        <div
          className={`lg:col-span-5 rounded-3xl border p-5 sm:p-6 flex flex-col justify-between gap-5 relative overflow-hidden ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
              : 'bg-zinc-950 border-zinc-800 text-zinc-100'
          }`}
          style={{
            boxShadow: `0 18px 44px -20px ${previewRankCfg.glow}`,
          }}
        >
          <div
            className="absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-44 rounded-full blur-3xl pointer-events-none opacity-35"
            style={{ backgroundColor: previewAvatar.auraPrimary }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-mono">
            <span
              className="font-black uppercase tracking-wider"
              style={{
                color: isLight ? previewRankCfg.primary : previewRankCfg.secondary,
              }}
            >
              Character Preview &middot; {previewRankCfg.label}
            </span>
            <span className={isLight ? 'text-[#5a5247]' : 'text-zinc-400'}>
              Variant {SLOT_ROMAN[previewAvatar.slot]} of III
            </span>
          </div>

          <div className="relative z-10 flex flex-col items-center text-center gap-4 my-auto py-2">
            <div className="relative flex items-center justify-center">
              <div
                className="w-36 h-36 rounded-full blur-2xl opacity-35 pointer-events-none absolute"
                style={{
                  background: `radial-gradient(circle, ${previewAvatar.auraPrimary}, ${previewAvatar.auraSecondary})`,
                }}
                aria-hidden="true"
              />
              <HunterRankAvatar
                rankId={previewAvatar.rankId}
                avatarId={previewAvatar.id}
                size="ceremony"
                isLight={isLight}
                animated={!reducedMotion}
                showRankLabel={true}
              />
            </div>

            <div className="space-y-1.5 max-w-sm">
              <div
                className="text-[11px] font-mono font-bold uppercase tracking-wider"
                style={{
                  color: isLight
                    ? previewAvatar.auraPrimary
                    : previewAvatar.auraSecondary,
                }}
              >
                {previewAvatar.monarchClass}
              </div>
              <h2 className="font-mono font-black text-xl sm:text-2xl leading-tight">
                {previewAvatar.name}
              </h2>
              <p
                className={`text-xs font-mono leading-relaxed ${
                  isLight ? 'text-[#5a5247]' : 'text-zinc-400'
                }`}
              >
                {previewAvatar.lore}
              </p>
            </div>
          </div>

          <div className="relative z-10 pt-3 border-t border-zinc-800/30 space-y-2.5">
            {previewUnlocked ? (
              <button
                type="button"
                disabled={previewEquipped}
                onClick={() => equipAscensionAvatar(previewAvatar.id)}
                className={`w-full py-3 px-4 rounded-2xl font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                  previewEquipped
                    ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40 cursor-default'
                    : `${previewRankBtnTheme.primaryBtn} cursor-pointer`
                }`}
              >
                {previewEquipped ? (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Currently Equipped</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4 shrink-0" />
                    <span>Equip This Avatar</span>
                  </>
                )}
              </button>
            ) : (
              <div
                className={`w-full py-2.5 px-3.5 rounded-2xl border font-mono text-xs text-center flex items-center justify-center gap-2 ${
                  isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#5a5247]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <Lock className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                <span>
                  Unlock at {previewRankMeta?.name} (
                  {previewAvatar.minRpRequired.toLocaleString()} RP
                  {previewRankMeta && previewRankMeta.minAreaCompletionPct > 0
                    ? ` & ${previewRankMeta.minAreaCompletionPct}% Each Area`
                    : ''}
                  )
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Current Rank's 3 Unique Solo Leveling Avatars */}
        <div
          className={`lg:col-span-7 rounded-3xl border p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0 ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
              : 'bg-zinc-900/90 border-zinc-800 text-zinc-100'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono">
                <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-black uppercase tracking-wider">
                  {currentRank.name} Avatars
                </span>
              </div>
              <p
                className={`text-xs font-mono mt-0.5 ${
                  isLight ? 'text-[#5a5247]' : 'text-zinc-400'
                }`}
              >
                Select any of the 3 Solo Leveling forms unlocked for your{' '}
                {currentRank.shortLabel} status to preview &amp; equip.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenFullArmory}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-mono font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${rankBtnTheme.outlineBtn}`}
            >
              <Grid className={`w-3.5 h-3.5 shrink-0 ${rankBtnTheme.accentText}`} />
              <span>Full Armory ({unlockedCount}/{HUNTER_AVATARS.length})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 my-auto">
            {currentRankAvatars.map((avatar) => {
              const isSelectedPreview = previewAvatar.id === avatar.id;
              const isEquipped = equippedAvatar.id === avatar.id;

              return (
                <div
                  key={avatar.id}
                  onClick={() => setPreviewAvatar(avatar)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewAvatar(avatar);
                    }
                  }}
                  className={`rounded-2xl border p-4 flex flex-col items-center text-center justify-between gap-3 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    isSelectedPreview
                      ? isLight
                        ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-500/25'
                        : 'bg-sky-950/30 border-sky-400 ring-2 ring-sky-400/25'
                      : isEquipped
                      ? isLight
                        ? 'bg-emerald-50/70 border-emerald-400'
                        : 'bg-emerald-950/20 border-emerald-500/50'
                      : isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] hover:border-sky-400'
                      : 'bg-zinc-950/80 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <div className="text-[10px] font-mono uppercase tracking-wider opacity-70">
                    Form {SLOT_ROMAN[avatar.slot]}
                  </div>

                  <HunterRankAvatar
                    rankId={avatar.rankId}
                    avatarId={avatar.id}
                    size="xl"
                    isLight={isLight}
                    animated={!reducedMotion && (isSelectedPreview || isEquipped)}
                    showRankLabel={false}
                  />

                  <div className="space-y-1 min-w-0 w-full">
                    <div className="font-mono font-black text-xs sm:text-sm leading-snug line-clamp-2">
                      {avatar.name}
                    </div>
                    <div
                      className="text-[10px] font-mono font-bold truncate"
                      style={{
                        color: isLight
                          ? avatar.auraPrimary
                          : avatar.auraSecondary,
                      }}
                    >
                      {avatar.monarchClass}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewAvatar(avatar);
                      equipAscensionAvatar(avatar.id);
                    }}
                    disabled={isEquipped}
                    className={`w-full py-2 px-3 rounded-xl font-mono font-bold text-[11px] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                      isEquipped
                        ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40 cursor-default'
                        : `${rankBtnTheme.primaryBtn} cursor-pointer`
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Equipped</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>Select</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div
            className={`pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
              isLight ? 'border-[#ded7c8] text-[#5a5247]' : 'border-zinc-800 text-zinc-400'
            }`}
          >
            <span>
              Equipped:{' '}
              <strong className={isLight ? 'text-[#28231d]' : 'text-zinc-100'}>
                {equippedAvatar.name}
              </strong>{' '}
              ({equippedAvatar.rankId}-Rank)
            </span>
            <button
              type="button"
              onClick={() => setShowOtherRanks((prev) => !prev)}
              className={`font-bold underline underline-offset-4 cursor-pointer whitespace-nowrap ${rankBtnTheme.accentText}`}
            >
              {showOtherRanks
                ? 'Hide Other Ranks'
                : `Browse Earlier & Upcoming Rank Avatars (${HUNTER_AVATARS.length - 3})`}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Progression Roster across E -> NATIONAL Ranks */}
      {showOtherRanks && (
        <div
          className={`rounded-3xl border p-5 space-y-5 ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8]'
              : 'bg-zinc-900/85 border-zinc-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-mono font-black text-sm uppercase tracking-wider">
                Rank Avatar Progression Roster
              </h3>
              <p
                className={`text-xs font-mono ${
                  isLight ? 'text-[#5a5247]' : 'text-zinc-400'
                }`}
              >
                Click any avatar to preview it on the stage above or equip unlocked lower-rank forms.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-amber-500 tabular-nums">
              {unlockedCount} / {HUNTER_AVATARS.length} Unlocked
            </span>
          </div>

          <div className="space-y-4">
            {otherRanks.map((rank) => {
              const rankAvatars = getAvatarsByRank(rank.id);
              const rankCfg = RANK_VISUAL_CONFIG[rank.id];
              const rankUnlocked = isAvatarUnlocked(rankAvatars[0], ascensionMetrics);

              return (
                <div
                  key={rank.id}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8]'
                      : 'bg-zinc-950/75 border-zinc-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-black"
                        style={{
                          color: isLight ? rankCfg.primary : rankCfg.secondary,
                        }}
                      >
                        {rank.name}
                      </span>
                      <span className="opacity-50">&middot;</span>
                      <span className="opacity-75">
                        {rank.minRp.toLocaleString()} RP
                        {rank.minAreaCompletionPct > 0
                          ? ` · ${rank.minAreaCompletionPct}% Each Area`
                          : ''}
                      </span>
                    </div>
                    <span
                      className={`font-bold ${
                        rankUnlocked ? 'text-emerald-500' : 'opacity-65'
                      }`}
                    >
                      {rankUnlocked ? 'Unlocked ✓' : 'Locked'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {rankAvatars.map((av) => {
                      const unlocked = isAvatarUnlocked(av, ascensionMetrics);
                      const equipped = equippedAvatar.id === av.id;
                      const previewing = previewAvatar.id === av.id;

                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setPreviewAvatar(av)}
                          className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                            previewing
                              ? 'border-sky-400 ring-1 ring-sky-400/40 ' +
                                (isLight ? 'bg-sky-50' : 'bg-sky-950/30')
                              : isLight
                              ? 'bg-white border-[#ded7c8] hover:border-amber-500'
                              : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'
                          } ${!unlocked ? 'opacity-70' : ''}`}
                        >
                          <div className="relative shrink-0">
                            <HunterRankAvatar
                              rankId={av.rankId}
                              avatarId={av.id}
                              size="md"
                              isLight={isLight}
                              animated={false}
                              showRankLabel={false}
                            />
                            {!unlocked && (
                              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                                <Lock className="w-2.5 h-2.5 text-zinc-400" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-mono font-bold text-xs truncate">
                              {av.name}
                            </div>
                            <div
                              className="text-[10px] font-mono truncate"
                              style={{
                                color: isLight ? av.auraPrimary : av.auraSecondary,
                              }}
                            >
                              {equipped
                                ? 'Equipped ✓'
                                : unlocked
                                ? av.monarchClass
                                : `Unlock at ${rank.shortLabel}`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
