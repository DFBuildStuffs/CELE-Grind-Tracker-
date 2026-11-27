import React, { useId, useMemo } from 'react';
import { CheckCircle2, Crown, Pause, Play, X } from 'lucide-react';
import { ActiveMonarchDomainSession } from '../types';
import { formatClockDigital, formatElapsedTimer } from '../utils/gateStorage';

interface MonarchSystemTimerProps {
  session: ActiveMonarchDomainSession;
  isLight: boolean;
  reducedMotion: boolean;
  hunterRankLabel?: string;
  onTogglePause: () => void;
  onCompleteAndEnterScore: () => void;
  onMinimizeToVault: () => void;
  onRequestExit: () => void;
}

export const MonarchSystemTimer: React.FC<MonarchSystemTimerProps> = ({
  session,
  isLight,
  reducedMotion,
  hunterRankLabel,
  onTogglePause,
  onCompleteAndEnterScore,
  onMinimizeToVault,
  onRequestExit,
}) => {
  const uid = useId().replace(/:/g, '');
  const arcGradId = `monarch-arc-grad-${uid}`;
  const coreGlowId = `monarch-core-glow-${uid}`;
  const allocatedSec = Math.max(1, session.timeLimitSeconds);
  const remainingSec = Math.max(0, session.remainingSeconds);
  const elapsedSec = Math.max(0, session.elapsedSeconds);
  const progressPct = Math.min(100, Math.max(0, Math.round((elapsedSec / allocatedSec) * 100)));
  const remainingRatio = Math.min(1, Math.max(0, remainingSec / allocatedSec));
  const remainingPct = Math.round(remainingRatio * 100);

  const isComplete = Boolean(session.isCompletedAwaitingScore || remainingSec === 0);
  const isPaused = Boolean(session.isPaused && !isComplete);
  const isLowTime = !isComplete && remainingSec > 0 && remainingSec < 120;
  const isActivelySpinning = !isPaused && !isComplete && !reducedMotion;

  // Radial Sigil Geometry
  const SIZE = 360;
  const CX = 180;
  const CY = 180;
  const ARC_R = 148;
  const CIRCUMFERENCE = 2 * Math.PI * ARC_R;
  const strokeDashoffset = isComplete
    ? 0
    : CIRCUMFERENCE * (1 - remainingRatio);

  // Leading-edge Mana Tip coordinates (starting from 12 o'clock, sweeping clockwise with remaining ratio)
  const tipAngleRad = (-90 + remainingRatio * 360) * (Math.PI / 180);
  const tipX = CX + ARC_R * Math.cos(tipAngleRad);
  const tipY = CY + ARC_R * Math.sin(tipAngleRad);

  // Precompute 60 radial dial ticks and 8 octagonal seal vertices
  const dialTicks = useMemo(() => {
    return Array.from({ length: 60 }, (_, idx) => {
      const angle = ((idx * 6 - 90) * Math.PI) / 180;
      const isCardinal = idx % 15 === 0;
      const isMajor = idx % 5 === 0;
      const rInner = isCardinal ? 156 : isMajor ? 158 : 161;
      const rOuter = isCardinal ? 170 : isMajor ? 167 : 165;
      return {
        idx,
        isCardinal,
        isMajor,
        x1: CX + rInner * Math.cos(angle),
        y1: CY + rInner * Math.sin(angle),
        x2: CX + rOuter * Math.cos(angle),
        y2: CY + rOuter * Math.sin(angle),
      };
    });
  }, []);

  const octagonPoints = useMemo(() => {
    const r = 122;
    return Array.from({ length: 8 }, (_, idx) => {
      const angle = ((idx * 45 + 22.5) * Math.PI) / 180;
      return `${(CX + r * Math.cos(angle)).toFixed(1)},${(CY + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
  }, []);

  const innerSquarePoints = useMemo(() => {
    const r = 122;
    return Array.from({ length: 4 }, (_, idx) => {
      const angle = ((idx * 90) * Math.PI) / 180;
      return `${(CX + r * Math.cos(angle)).toFixed(1)},${(CY + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
  }, []);

  // State-driven System Palette
  const palette = isComplete
    ? {
        bracket: 'border-emerald-400',
        headerTag: isLight ? 'text-emerald-700' : 'text-emerald-400',
        statusText: '[ SYSTEM ] QUEST COMPLETE — ENTER YOUR SCORE',
        arcStart: '#10b981',
        arcMid: '#34d399',
        arcEnd: '#38bdf8',
        sigilStroke: isLight ? 'rgba(16, 185, 129, 0.35)' : 'rgba(52, 211, 153, 0.32)',
        tickColor: isLight ? 'rgba(5, 150, 105, 0.45)' : 'rgba(52, 211, 153, 0.48)',
        tipFill: '#34d399',
        clockClass: 'text-emerald-400',
        barGradient: 'linear-gradient(90deg, #10b981, #34d399)',
        pauseBtnClass: '',
        primaryBtnClass: isLight
          ? 'bg-emerald-600 hover:bg-emerald-700 text-[#fdfbf7] shadow-md shadow-emerald-600/20'
          : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-emerald-500/25',
        secondaryBtnClass: isLight
          ? 'bg-white border-emerald-300 text-emerald-900 hover:border-emerald-500'
          : 'bg-[#081512] border-emerald-500/35 text-emerald-200 hover:border-emerald-400',
        exitBtnClass: isLight
          ? 'bg-white border-emerald-300 text-emerald-700 hover:text-rose-600 hover:border-rose-400'
          : 'bg-[#091613] border-emerald-500/35 text-emerald-300 hover:text-rose-400',
      }
    : isLowTime
    ? {
        bracket: 'border-rose-500',
        headerTag: isLight ? 'text-rose-700' : 'text-rose-400',
        statusText: '[ SYSTEM ALERT ] CRITICAL TIME — UNDER 2 MINUTES',
        arcStart: '#f43f5e',
        arcMid: '#fb7185',
        arcEnd: '#f59e0b',
        sigilStroke: isLight ? 'rgba(225, 29, 72, 0.34)' : 'rgba(244, 63, 94, 0.36)',
        tickColor: isLight ? 'rgba(225, 29, 72, 0.42)' : 'rgba(251, 113, 133, 0.5)',
        tipFill: '#fb7185',
        clockClass: 'text-rose-500',
        barGradient: 'linear-gradient(90deg, #f43f5e, #f59e0b)',
        pauseBtnClass: isPaused
          ? 'bg-amber-400 hover:bg-amber-300 text-black border-amber-300'
          : isLight
          ? 'bg-white border-rose-300 text-rose-900 hover:border-rose-500'
          : 'bg-[#1a0a12] border-rose-500/45 text-rose-200 hover:border-rose-400',
        primaryBtnClass: isLight
          ? 'bg-rose-600 hover:bg-rose-700 text-[#fdfbf7] shadow-md shadow-rose-600/20'
          : 'bg-gradient-to-r from-rose-500 via-rose-400 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-rose-500/30',
        secondaryBtnClass: isLight
          ? 'bg-white border-rose-300 text-rose-800 hover:border-rose-500'
          : 'bg-[#12090e] border-rose-500/35 text-rose-200/80 hover:text-rose-100 hover:border-rose-400',
        exitBtnClass: isLight
          ? 'bg-white border-rose-300 text-rose-700 hover:text-rose-900 hover:border-rose-500'
          : 'bg-[#170b11] border-rose-500/40 text-rose-300 hover:text-rose-100',
      }
    : isPaused
    ? {
        bracket: 'border-amber-400',
        headerTag: isLight ? 'text-amber-700' : 'text-amber-400',
        statusText: '[ SYSTEM ] DOMAIN TIME SUSPENDED',
        arcStart: '#f59e0b',
        arcMid: '#fbbf24',
        arcEnd: '#d97706',
        sigilStroke: isLight ? 'rgba(217, 119, 6, 0.32)' : 'rgba(245, 158, 11, 0.34)',
        tickColor: isLight ? 'rgba(180, 83, 9, 0.4)' : 'rgba(251, 191, 36, 0.45)',
        tipFill: '#fbbf24',
        clockClass: 'text-amber-500',
        barGradient: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
        pauseBtnClass: 'bg-amber-400 hover:bg-amber-300 text-black border-amber-300 shadow-md shadow-amber-500/20',
        primaryBtnClass: isLight
          ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-md shadow-amber-500/20'
          : 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black shadow-lg shadow-amber-500/25',
        secondaryBtnClass: isLight
          ? 'bg-white border-amber-300 text-amber-900 hover:border-amber-500'
          : 'bg-[#141008] border-amber-500/35 text-amber-200/85 hover:text-amber-100 hover:border-amber-400',
        exitBtnClass: isLight
          ? 'bg-white border-amber-300 text-amber-800 hover:text-rose-600'
          : 'bg-[#141008] border-amber-500/35 text-amber-300 hover:text-rose-400',
      }
    : {
        bracket: 'border-violet-400',
        headerTag: isLight ? 'text-violet-700' : 'text-violet-300',
        statusText: '[ SYSTEM ] MONARCH DOMAIN ACTIVE',
        arcStart: '#a78bfa',
        arcMid: '#6366f1',
        arcEnd: '#38bdf8',
        sigilStroke: isLight ? 'rgba(109, 40, 217, 0.28)' : 'rgba(139, 92, 246, 0.38)',
        tickColor: isLight ? 'rgba(109, 40, 217, 0.35)' : 'rgba(167, 139, 250, 0.45)',
        tipFill: '#38bdf8',
        clockClass: isLight ? 'text-[#28231d]' : 'text-white',
        barGradient: 'linear-gradient(90deg, #8b5cf6, #6366f1, #38bdf8)',
        pauseBtnClass: isLight
          ? 'bg-white border-violet-300 text-violet-950 hover:border-violet-500'
          : 'bg-[#121022] border-violet-500/35 text-violet-100 hover:border-cyan-400',
        primaryBtnClass: isLight
          ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
          : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25',
        secondaryBtnClass: isLight
          ? 'bg-white border-violet-200 text-violet-800 hover:border-violet-500'
          : 'bg-[#0c0b16] border-violet-500/25 text-violet-200/80 hover:text-white hover:border-violet-400',
        exitBtnClass: isLight
          ? 'bg-white border-violet-200 text-violet-700 hover:text-rose-600'
          : 'bg-[#10101c] border-violet-500/30 text-violet-200 hover:text-rose-400',
      };

  return (
    <div
      className={`relative rounded-3xl border overflow-hidden shadow-2xl transition-colors duration-700 ${
        isLowTime ? 'monarch-low-time-arena' : ''
      } ${
        isLowTime
          ? isLight
            ? 'bg-[#fff6f7] border-rose-400/80 text-[#28231d]'
            : 'bg-gradient-to-br from-[#230e17] via-[#120d17] to-[#07070c] border-rose-500/60 text-white'
          : isLight
          ? 'bg-[#faf8ff] border-violet-300 text-[#28231d]'
          : 'bg-gradient-to-br from-[#120e24] via-[#0b0c16] to-[#06060b] border-violet-500/45 text-white'
      }`}
    >
      {/* Subtle Pulsing Low-Time Warning Wash (< 2 minutes remaining) */}
      {isLowTime && (
        <div
          className="absolute inset-0 pointer-events-none monarch-low-time-wash z-0"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 50% 45%, rgba(244, 63, 94, 0.14) 0%, rgba(245, 158, 11, 0.12) 55%, rgba(225, 29, 72, 0.16) 100%)'
              : 'radial-gradient(circle at 50% 45%, rgba(244, 63, 94, 0.22) 0%, rgba(245, 158, 11, 0.12) 52%, rgba(225, 29, 72, 0.2) 100%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Shadow Monarch Ambient Center Wash */}
      {!isLowTime && (
        <div
          className="absolute inset-0 pointer-events-none z-0"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 50% 48%, rgba(139, 92, 246, 0.08) 0%, rgba(56, 189, 248, 0.04) 45%, transparent 72%)'
              : 'radial-gradient(circle at 50% 48%, rgba(124, 58, 237, 0.16) 0%, rgba(56, 189, 248, 0.06) 42%, transparent 72%)',
          }}
          aria-hidden="true"
        />
      )}

      {/* Solo Leveling System Window Corner Brackets */}
      <span
        className={`pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 rounded-tl-md opacity-80 z-20 ${palette.bracket}`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 rounded-tr-md opacity-80 z-20 ${palette.bracket}`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 rounded-bl-md opacity-80 z-20 ${palette.bracket}`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 rounded-br-md opacity-80 z-20 ${palette.bracket}`}
        aria-hidden="true"
      />

      {/* Top System Window Header */}
      <div
        className={`relative z-10 px-5 py-4 sm:px-7 sm:py-5 border-b flex items-start justify-between gap-3 transition-colors duration-700 ${
          isLowTime
            ? isLight
              ? 'border-rose-300/80 bg-rose-50/60'
              : 'border-rose-500/35 bg-rose-950/35'
            : isLight
            ? 'border-violet-200/80 bg-white/70'
            : 'border-violet-500/25 bg-[#0a0914]/75'
        }`}
      >
        <div className="min-w-0 space-y-1">
          <div className={`flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold ${palette.headerTag}`}>
            <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>Monarch&apos;s Domain</span>
            </span>
            <span className="opacity-40" aria-hidden="true">&middot;</span>
            <span>{session.examType}</span>
            <span className="opacity-40" aria-hidden="true">&middot;</span>
            <span>{session.area}</span>
            {hunterRankLabel && (
              <>
                <span className="opacity-40" aria-hidden="true">&middot;</span>
                <span>{hunterRankLabel}</span>
              </>
            )}
          </div>
          <h2 className="text-lg sm:text-2xl font-black tracking-tight break-words">
            {session.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onRequestExit}
          className={`p-2.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${palette.exitBtnClass}`}
          title="Exit Monarch's Domain"
          aria-label="Exit Monarch's Domain"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main System Chrono-Gate Dial & Controls */}
      <div className="relative z-10 px-5 py-6 sm:px-8 sm:py-8 flex flex-col items-center text-center space-y-6">
        {/* System Notification Banner */}
        <div
          className={`text-[11px] sm:text-xs font-mono font-extrabold tracking-widest uppercase transition-colors duration-500 ${palette.headerTag}`}
        >
          {palette.statusText}
        </div>

        {/* Arcane Shadow Monarch Radial Chrono-Sigil */}
        <div className="relative w-full max-w-[336px] aspect-square flex items-center justify-center">
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="w-full h-full select-none overflow-visible"
            role="img"
            aria-label={`Monarch's Domain timer: ${formatClockDigital(remainingSec)} remaining`}
          >
            <defs>
              <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={palette.arcStart} />
                <stop offset="55%" stopColor={palette.arcMid} />
                <stop offset="100%" stopColor={palette.arcEnd} />
              </linearGradient>
              <radialGradient id={coreGlowId} cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={isLowTime ? '#f43f5e' : isComplete ? '#10b981' : '#8b5cf6'}
                  stopOpacity={isLight ? '0.12' : '0.24'}
                />
                <stop
                  offset="68%"
                  stopColor={isLowTime ? '#f59e0b' : isComplete ? '#34d399' : '#6366f1'}
                  stopOpacity={isLight ? '0.04' : '0.08'}
                />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Core Mana Aura Disc */}
            <circle
              cx={CX}
              cy={CY}
              r={138}
              fill={`url(#${coreGlowId})`}
              className={isActivelySpinning ? 'monarch-mana-core-pulse' : undefined}
            />

            {/* Outer Calibration Dial (60 radial ticks) */}
            <g>
              {dialTicks.map((t) => (
                <line
                  key={t.idx}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={palette.tickColor}
                  strokeWidth={t.isCardinal ? 2.2 : t.isMajor ? 1.4 : 0.9}
                  strokeLinecap="round"
                  opacity={t.isCardinal ? 0.95 : t.isMajor ? 0.7 : 0.4}
                />
              ))}
            </g>

            {/* Rotating Outer Shadow Runic Ring */}
            <g className={isActivelySpinning ? 'monarch-sigil-spin' : undefined}>
              <circle
                cx={CX}
                cy={CY}
                r={136}
                fill="none"
                stroke={palette.sigilStroke}
                strokeWidth="1.25"
                strokeDasharray="10 6 3 6"
              />
              {/* 4 Cardinal Diamond Anchors */}
              {[0, 90, 180, 270].map((deg) => {
                const rad = ((deg - 90) * Math.PI) / 180;
                const px = CX + 136 * Math.cos(rad);
                const py = CY + 136 * Math.sin(rad);
                return (
                  <rect
                    key={deg}
                    x={px - 3}
                    y={py - 3}
                    width={6}
                    height={6}
                    transform={`rotate(45 ${px} ${py})`}
                    fill={palette.arcStart}
                    opacity={0.75}
                  />
                );
              })}
            </g>

            {/* Counter-Rotating Inner Octagonal Monarch Seal */}
            <g className={isActivelySpinning ? 'monarch-sigil-counter' : undefined}>
              <polygon
                points={octagonPoints}
                fill="none"
                stroke={palette.sigilStroke}
                strokeWidth="1"
                strokeDasharray="6 4"
                opacity="0.7"
              />
              <polygon
                points={innerSquarePoints}
                fill="none"
                stroke={palette.sigilStroke}
                strokeWidth="0.9"
                opacity="0.45"
              />
              <circle
                cx={CX}
                cy={CY}
                r={104}
                fill="none"
                stroke={palette.sigilStroke}
                strokeWidth="1"
                strokeDasharray="2 8"
                opacity="0.75"
              />
            </g>

            {/* Track Ring Behind Progress Arc */}
            <circle
              cx={CX}
              cy={CY}
              r={ARC_R}
              fill="none"
              stroke={isLight ? 'rgba(109, 40, 217, 0.12)' : 'rgba(139, 92, 246, 0.14)'}
              strokeWidth="8"
            />

            {/* Soft Outer Arc Halo */}
            <circle
              cx={CX}
              cy={CY}
              r={ARC_R}
              fill="none"
              stroke={`url(#${arcGradId})`}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${CX} ${CY})`}
              opacity={isLight ? 0.16 : 0.25}
              style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}
            />

            {/* Primary High-Precision Remaining Time Arc */}
            <circle
              cx={CX}
              cy={CY}
              r={ARC_R}
              fill="none"
              stroke={`url(#${arcGradId})`}
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              transform={`rotate(-90 ${CX} ${CY})`}
              style={{ transition: 'stroke-dashoffset 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}
            />

            {/* Leading Mana Tip Marker on Active Arc */}
            {!isComplete && remainingRatio > 0 && (
              <g>
                <circle
                  cx={tipX}
                  cy={tipY}
                  r="8"
                  fill={palette.tipFill}
                  opacity="0.28"
                />
                <circle
                  cx={tipX}
                  cy={tipY}
                  r="4"
                  fill={palette.tipFill}
                  stroke={isLight ? '#ffffff' : '#09090f'}
                  strokeWidth="1.5"
                />
              </g>
            )}
          </svg>

          {/* Centered Digital Countdown Inside the Chrono-Sigil */}
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pointer-events-none">
            <span
              className={`text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-[0.2em] mb-1 ${
                isLight ? 'text-[#6e6558]' : 'text-zinc-400'
              }`}
            >
              {isComplete
                ? 'Time Completed'
                : isPaused
                ? 'Paused'
                : isLowTime
                ? 'Final Sprint'
                : 'Remaining'}
            </span>

            <div
              className={`text-4xl sm:text-5xl font-black font-mono tracking-tight tabular-nums leading-none transition-colors duration-500 ${palette.clockClass}`}
            >
              {formatClockDigital(remainingSec)}
            </div>

            <div
              className={`mt-2 text-[11px] font-mono tabular-nums ${
                isLight ? 'text-[#6e6558]' : 'text-zinc-400'
              }`}
            >
              <span>{remainingPct}% left</span>
              <span className="mx-1.5 opacity-40" aria-hidden="true">&middot;</span>
              <span>{Math.round(allocatedSec / 60)}m limit</span>
            </div>
          </div>
        </div>

        {/* Unboxed System Telemetry Strip & Linear Progress */}
        <div className="w-full max-w-lg space-y-3">
          <div
            className={`grid grid-cols-3 divide-x font-mono py-2.5 border-y ${
              isLight
                ? 'divide-[#ded7c8] border-[#ded7c8]'
                : 'divide-violet-500/20 border-violet-500/20'
            }`}
          >
            <div className="px-2">
              <div className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Elapsed
              </div>
              <div className="text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                {formatElapsedTimer(elapsedSec)}
              </div>
            </div>
            <div className="px-2">
              <div className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Target
              </div>
              <div className="text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                {Math.round(allocatedSec / 60)} mins
              </div>
            </div>
            <div className="px-2">
              <div className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Progress
              </div>
              <div className="text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                {progressPct}%
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls (Plain Human-Readable Labels) */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          {!isComplete && (
            <button
              type="button"
              onClick={onTogglePause}
              className={`w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border font-mono text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${palette.pauseBtnClass}`}
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-black shrink-0" />
                  <span>Resume Timer</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 shrink-0" />
                  <span>Pause Timer</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onCompleteAndEnterScore}
            className={`w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${palette.primaryBtnClass}`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Complete &amp; Enter Score</span>
          </button>

          <button
            type="button"
            onClick={onMinimizeToVault}
            className={`w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border font-mono text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${palette.secondaryBtnClass}`}
          >
            Minimize to Gate Vault
          </button>
        </div>
      </div>
    </div>
  );
};
