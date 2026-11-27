import React from 'react';
import { Flame, ShieldCheck, TrendingUp } from 'lucide-react';
import { ActiveMonarchDomainSession } from '../types';
import {
  AscensionMetrics,
  HUNTER_RANKS,
  computeAssessmentAscensionRp,
} from '../data/ascensionData';

interface MonarchManaBarProps {
  session: ActiveMonarchDomainSession;
  ascensionMetrics: AscensionMetrics;
  isLight: boolean;
  reducedMotion: boolean;
}

export const MonarchManaBar: React.FC<MonarchManaBarProps> = ({
  session,
  ascensionMetrics,
  isLight,
  reducedMotion,
}) => {
  const allocatedSec = Math.max(1, session.timeLimitSeconds);
  const remainingSec = Math.max(0, session.remainingSeconds);
  const elapsedSec = Math.max(0, session.elapsedSeconds);
  const isComplete = Boolean(session.isCompletedAwaitingScore || remainingSec === 0);
  const isPaused = Boolean(session.isPaused && !isComplete);
  const isLowTime = !isComplete && remainingSec > 0 && remainingSec < 120;

  const taskFillPct = isComplete
    ? 100
    : Math.min(100, Math.max(0, Number(((elapsedSec / allocatedSec) * 100).toFixed(1))));
  const isFlowing = !isPaused && !isComplete && !reducedMotion && taskFillPct > 0;

  const {
    effectiveRank,
    nextRank,
    totalRp,
    remainingRpForNextRank,
    progressPctToNextRank,
    isBalanceLocked,
    blockedTargetRank,
  } = ascensionMetrics;

  const passRp = computeAssessmentAscensionRp({ type: session.examType, percentage: 70 });
  const perfectRp = computeAssessmentAscensionRp({ type: session.examType, percentage: 100 });

  // Projected rank progress if user completes with 70% pass vs 100% score
  const projectedNextRankPct = (() => {
    if (!nextRank) return 100;
    const floorRp = effectiveRank.minRp;
    const span = Math.max(1, nextRank.minRp - floorRp);
    const projectedTotal = totalRp + passRp;
    return Math.min(100, Math.max(progressPctToNextRank, ((projectedTotal - floorRp) / span) * 100));
  })();

  const effectiveIdx = HUNTER_RANKS.findIndex((r) => r.id === effectiveRank.id);

  const manaFillGradient = isComplete
    ? 'linear-gradient(90deg, #059669 0%, #10b981 55%, #34d399 100%)'
    : isLowTime
    ? 'linear-gradient(90deg, #e11d48 0%, #f43f5e 55%, #f59e0b 100%)'
    : isPaused
    ? 'linear-gradient(90deg, #b45309 0%, #d97706 55%, #fbbf24 100%)'
    : 'linear-gradient(90deg, #4f46e5 0%, #7c3aed 48%, #38bdf8 100%)';

  const manaEdgeGlow = isComplete
    ? '#34d399'
    : isLowTime
    ? '#fb7185'
    : isPaused
    ? '#fbbf24'
    : '#38bdf8';

  const statusText = isComplete
    ? 'Mana Overload · 100% Charged · Submit Score'
    : isLowTime
    ? 'Critical Surge · Under 2 Minutes Left'
    : isPaused
    ? 'Mana Flow Suspended'
    : 'Channeling Study Mana';

  return (
    <section
      aria-label="Monarch's Domain Mana Bar and Ascension Leveling Progress"
      className={`relative rounded-3xl border p-5 sm:p-6 shadow-xl transition-colors duration-500 overflow-hidden ${
        isComplete
          ? isLight
            ? 'bg-[#effcf5] border-emerald-400 text-[#28231d]'
            : 'bg-[#071813] border-emerald-400/60 text-white'
          : isLowTime
          ? isLight
            ? 'bg-[#fff6f7] border-rose-300 text-[#28231d]'
            : 'bg-[#170c13] border-rose-500/45 text-white'
          : isLight
          ? 'bg-[#faf8ff] border-violet-300 text-[#28231d]'
          : 'bg-[#0b0a17] border-violet-500/35 text-white'
      }`}
    >
      <div className="space-y-4">
        {/* Header Row: Task Mana & Current Hunter Rank */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-extrabold uppercase tracking-wider">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isComplete
                    ? 'text-emerald-400'
                    : isLowTime
                    ? 'text-rose-400'
                    : isPaused
                    ? 'text-amber-500'
                    : isLight
                    ? 'text-violet-700'
                    : 'text-sky-400'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Mana Bar</span>
              </span>
              <span className="opacity-35" aria-hidden="true">&middot;</span>
              <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>
                {statusText}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h3 className="text-sm sm:text-base font-black tracking-tight">
                {effectiveRank.name}
              </h3>
              <span className={`text-xs font-mono tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                {totalRp.toLocaleString()} RP
                {nextRank
                  ? ` · ${remainingRpForNextRank.toLocaleString()} RP to ${nextRank.shortLabel}`
                  : ' · Peak Rank Attained'}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-2 sm:text-right font-mono shrink-0 tabular-nums">
            <span className={`text-[11px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              Task Charge
            </span>
            <span
              className={`text-xl sm:text-2xl font-black ${
                isComplete
                  ? 'text-emerald-400'
                  : isLowTime
                  ? 'text-rose-400'
                  : isPaused
                  ? 'text-amber-500'
                  : isLight
                  ? 'text-violet-700'
                  : 'text-sky-300'
              }`}
            >
              {taskFillPct.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Segmented Crystalline Mana Bar */}
        <div className="space-y-1.5">
          <div
            data-monarch-mana-bar="true"
            role="progressbar"
            aria-valuenow={Math.round(taskFillPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Study task mana bar progress"
            className={`relative w-full h-5 sm:h-6 rounded-xl border overflow-hidden ${
              isComplete
                ? isLight
                  ? 'bg-emerald-100 border-emerald-400'
                  : 'bg-[#081c16] border-emerald-400/70 shadow-[0_0_24px_rgba(52,211,153,0.35)]'
                : isLight
                ? 'bg-[#ede8f9] border-violet-200'
                : 'bg-[#121024] border-violet-500/30'
            }`}
          >
            {/* Dynamic Mana Fill */}
            <div
              className={`relative h-full transition-[width] duration-500 ease-out overflow-hidden ${
                isComplete && !reducedMotion ? 'monarch-mana-bar-overload' : ''
              }`}
              style={{
                width: `${taskFillPct}%`,
                background: manaFillGradient,
                boxShadow: isLight ? undefined : `0 0 18px ${manaEdgeGlow}55`,
              }}
            >
              {/* Flowing Mana Shimmer */}
              {(isFlowing || (isComplete && !reducedMotion)) && (
                <div
                  className="absolute inset-y-0 w-1/2 pointer-events-none monarch-mana-shimmer"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.38) 50%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Crisp Leading Mana Core Edge */}
              {taskFillPct > 1 && taskFillPct < 100 && (
                <div
                  className="absolute top-0 right-0 bottom-0 w-1"
                  style={{
                    backgroundColor: '#ffffff',
                    opacity: 0.78,
                    boxShadow: `0 0 10px ${manaEdgeGlow}`,
                  }}
                  aria-hidden="true"
                />
              )}
            </div>

            {/* 10% Milestone Segment Dividers */}
            <div className="absolute inset-0 grid grid-cols-10 pointer-events-none" aria-hidden="true">
              {Array.from({ length: 10 }, (_, idx) => (
                <div
                  key={idx}
                  className={`h-full ${
                    idx < 9
                      ? isLight
                        ? 'border-r border-violet-300/60'
                        : 'border-r border-black/45'
                      : ''
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Mana Milestones Scale */}
          <div
            className={`flex items-center justify-between text-[10px] font-mono tabular-nums ${
              isLight ? 'text-[#6e6558]' : 'text-zinc-500'
            }`}
          >
            <span>0% Start</span>
            <span>50% Halfway</span>
            <span>100% Domain Clear</span>
          </div>
        </div>

        {/* Ascension Leveling-Up Journey Track */}
        <div
          className={`pt-3 border-t space-y-2.5 ${
            isLight ? 'border-violet-200/80' : 'border-violet-500/20'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <div className="flex items-center gap-1.5 font-bold">
              <TrendingUp className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span>
                {nextRank
                  ? `Leveling Progress: ${effectiveRank.shortLabel} → ${nextRank.shortLabel}`
                  : `Ascension Tier: ${effectiveRank.shortLabel}`}
              </span>
            </div>
            <div className={`tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              Reward on Clear: <strong className="text-amber-500">+{passRp}–{perfectRp} RP</strong>
            </div>
          </div>

          {/* Rank Progress Bar with Projected Assessment Gain Preview */}
          <div
            className={`relative w-full h-2 rounded-full overflow-hidden ${
              isLight ? 'bg-violet-100' : 'bg-[#17152a]'
            }`}
          >
            {/* Projected RP after passing this assessment */}
            {nextRank && projectedNextRankPct > progressPctToNextRank && (
              <div
                className="absolute inset-y-0 left-0 transition-all duration-500"
                style={{
                  width: `${projectedNextRankPct}%`,
                  background: isLight
                    ? 'rgba(139, 92, 246, 0.28)'
                    : 'rgba(56, 189, 248, 0.35)',
                }}
              />
            )}
            {/* Confirmed Current Rank RP */}
            <div
              className="relative h-full transition-all duration-500"
              style={{
                width: `${progressPctToNextRank}%`,
                background: 'linear-gradient(90deg, #8b5cf6, #f59e0b)',
              }}
            />
          </div>

          {/* 7-Stage Hunter Rank Ladder */}
          <div className="flex items-center justify-between gap-1 pt-0.5 font-mono text-[10px] tabular-nums">
            {HUNTER_RANKS.map((rank, idx) => {
              const isUnlocked = idx <= effectiveIdx;
              const isCurrent = idx === effectiveIdx;
              const isNext = nextRank?.id === rank.id;
              const label = rank.id === 'NATIONAL' ? 'NAT' : rank.id;

              return (
                <div
                  key={rank.id}
                  className="flex-1 flex flex-col items-center gap-1 min-w-0"
                  title={`${rank.name} (${rank.minRp.toLocaleString()} RP)`}
                >
                  <div
                    className={`w-full h-1 rounded-full transition-colors ${
                      isCurrent
                        ? 'bg-amber-400'
                        : isUnlocked
                        ? 'bg-violet-500'
                        : isNext
                        ? isLight
                          ? 'bg-violet-300'
                          : 'bg-sky-500/40'
                        : isLight
                        ? 'bg-zinc-200'
                        : 'bg-zinc-800'
                    }`}
                  />
                  <span
                    className={`truncate font-bold ${
                      isCurrent
                        ? 'text-amber-500'
                        : isNext
                        ? isLight
                          ? 'text-violet-700'
                          : 'text-sky-400'
                        : isUnlocked
                        ? isLight
                          ? 'text-[#28231d]'
                          : 'text-zinc-200'
                        : isLight
                        ? 'text-[#9c9283]'
                        : 'text-zinc-600'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>

          {isBalanceLocked && blockedTargetRank && (
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-amber-500 pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                RP qualifies for {blockedTargetRank.shortLabel} — balance MSTE, PSAD &amp; HPGE coverage to unlock promotion.
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
