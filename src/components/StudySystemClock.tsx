import React, { useId, useMemo } from 'react';

interface StudySystemClockProps {
  formattedTime: string;
  progressPercent: number;
  isPaused: boolean;
  isBreak: boolean;
  isMock: boolean;
  isLowTime: boolean;
  reducedMotion: boolean;
  isLight: boolean;
  cadenceLabel: string;
  elapsedSeconds: number;
  selectedHours: number;
}

export const StudySystemClock: React.FC<StudySystemClockProps> = ({
  formattedTime,
  progressPercent,
  isPaused,
  isBreak,
  isMock,
  isLowTime,
  reducedMotion,
  isLight,
  cadenceLabel,
  elapsedSeconds,
  selectedHours,
}) => {
  const uid = useId().replace(/:/g, '');
  const arcGradId = `study-system-arc-grad-${uid}`;
  const coreDiscId = `study-system-core-disc-${uid}`;
  const clampedPct = Math.min(100, Math.max(0, progressPercent));
  const progressRatio = clampedPct / 100;
  const isActivelyFlowing = !isPaused && !reducedMotion;

  const SIZE = 380;
  const CX = 190;
  const CY = 190;
  const ARC_R = 152;
  const CIRCUMFERENCE = 2 * Math.PI * ARC_R;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progressRatio);

  // Leading-edge Mana Tip coordinates (starting from 12 o'clock, sweeping clockwise)
  const tipAngleRad = (-90 + progressRatio * 360) * (Math.PI / 180);
  const tipX = CX + ARC_R * Math.cos(tipAngleRad);
  const tipY = CY + ARC_R * Math.sin(tipAngleRad);

  const dialTicks = useMemo(() => {
    return Array.from({ length: 60 }, (_, idx) => {
      const angle = ((idx * 6 - 90) * Math.PI) / 180;
      const isCardinal = idx % 15 === 0;
      const isMajor = idx % 5 === 0;
      const rInner = isCardinal ? 160 : isMajor ? 162 : 165;
      const rOuter = isCardinal ? 175 : isMajor ? 172 : 169;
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
    const r = 124;
    return Array.from({ length: 8 }, (_, idx) => {
      const angle = ((idx * 45 + 22.5) * Math.PI) / 180;
      return `${(CX + r * Math.cos(angle)).toFixed(1)},${(CY + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
  }, []);

  const diamondPoints = useMemo(() => {
    const r = 124;
    return Array.from({ length: 4 }, (_, idx) => {
      const angle = (idx * 90 * Math.PI) / 180;
      return `${(CX + r * Math.cos(angle)).toFixed(1)},${(CY + r * Math.sin(angle)).toFixed(1)}`;
    }).join(' ');
  }, []);

  const orbitalWisps = useMemo(() => {
    return [
      { angle: 18, r: 179, size: 3.4, opacity: 0.9 },
      { angle: 76, r: 184, size: 2.3, opacity: 0.65 },
      { angle: 142, r: 178, size: 3.0, opacity: 0.8 },
      { angle: 205, r: 183, size: 2.2, opacity: 0.6 },
      { angle: 268, r: 180, size: 3.6, opacity: 0.95 },
      { angle: 325, r: 183, size: 2.5, opacity: 0.7 },
    ].map((w, i) => {
      const rad = ((w.angle - 90) * Math.PI) / 180;
      return {
        id: i,
        cx: CX + w.r * Math.cos(rad),
        cy: CY + w.r * Math.sin(rad),
        size: w.size,
        opacity: w.opacity,
      };
    });
  }, []);

  const palette = isPaused
    ? {
        statusLabel: 'SUSPENDED',
        statusColor: 'text-amber-500',
        arcStart: '#f59e0b',
        arcMid: '#fbbf24',
        arcEnd: '#fb7185',
        auraPrimary: 'rgba(245, 158, 11, 0.24)',
        auraSecondary: 'rgba(217, 119, 6, 0.14)',
        coronaGradient:
          'conic-gradient(from 0deg, transparent 0deg, rgba(245,158,11,0.55) 75deg, transparent 170deg, rgba(251,191,36,0.45) 260deg, transparent 360deg)',
        sigilStroke: isLight ? 'rgba(217, 119, 6, 0.34)' : 'rgba(245, 158, 11, 0.36)',
        tickColor: isLight ? 'rgba(180, 83, 9, 0.45)' : 'rgba(251, 191, 36, 0.48)',
        tipFill: '#fbbf24',
        clockColor: isLight ? 'text-[#92400e]' : 'text-amber-300',
      }
    : isBreak
    ? {
        statusLabel: 'MANA RECHARGE',
        statusColor: 'text-emerald-400',
        arcStart: '#10b981',
        arcMid: '#34d399',
        arcEnd: '#38bdf8',
        auraPrimary: 'rgba(16, 185, 129, 0.24)',
        auraSecondary: 'rgba(56, 189, 248, 0.18)',
        coronaGradient:
          'conic-gradient(from 0deg, transparent 0deg, rgba(16,185,129,0.55) 70deg, transparent 160deg, rgba(56,189,248,0.55) 250deg, transparent 360deg)',
        sigilStroke: isLight ? 'rgba(5, 150, 105, 0.32)' : 'rgba(52, 211, 153, 0.34)',
        tickColor: isLight ? 'rgba(5, 150, 105, 0.4)' : 'rgba(52, 211, 153, 0.46)',
        tipFill: '#34d399',
        clockColor: isLight ? 'text-emerald-900' : 'text-emerald-200',
      }
    : isLowTime
    ? {
        statusLabel: 'FINAL SPRINT',
        statusColor: 'text-rose-400',
        arcStart: '#f43f5e',
        arcMid: '#fb7185',
        arcEnd: '#f59e0b',
        auraPrimary: 'rgba(244, 63, 94, 0.28)',
        auraSecondary: 'rgba(245, 158, 11, 0.18)',
        coronaGradient:
          'conic-gradient(from 0deg, transparent 0deg, rgba(244,63,94,0.65) 75deg, transparent 165deg, rgba(245,158,11,0.55) 255deg, transparent 360deg)',
        sigilStroke: isLight ? 'rgba(225, 29, 72, 0.34)' : 'rgba(244, 63, 94, 0.38)',
        tickColor: isLight ? 'rgba(225, 29, 72, 0.45)' : 'rgba(251, 113, 133, 0.52)',
        tipFill: '#fb7185',
        clockColor: isLight ? 'text-rose-700' : 'text-rose-300',
      }
    : isMock
    ? {
        statusLabel: 'RAID IN PROGRESS',
        statusColor: 'text-amber-400',
        arcStart: '#f59e0b',
        arcMid: '#6366f1',
        arcEnd: '#38bdf8',
        auraPrimary: 'rgba(99, 102, 241, 0.25)',
        auraSecondary: 'rgba(245, 158, 11, 0.18)',
        coronaGradient:
          'conic-gradient(from 0deg, transparent 0deg, rgba(245,158,11,0.55) 70deg, transparent 155deg, rgba(99,102,241,0.6) 245deg, transparent 340deg)',
        sigilStroke: isLight ? 'rgba(109, 40, 217, 0.28)' : 'rgba(129, 140, 248, 0.36)',
        tickColor: isLight ? 'rgba(180, 83, 9, 0.42)' : 'rgba(165, 180, 252, 0.48)',
        tipFill: '#fbbf24',
        clockColor: isLight ? 'text-[#28231d]' : 'text-white',
      }
    : {
        statusLabel: 'DEEP FOCUS · AURA ACTIVE',
        statusColor: isLight ? 'text-indigo-700' : 'text-sky-300',
        arcStart: '#38bdf8',
        arcMid: '#6366f1',
        arcEnd: '#a78bfa',
        auraPrimary: 'rgba(56, 189, 248, 0.28)',
        auraSecondary: 'rgba(139, 92, 246, 0.24)',
        coronaGradient:
          'conic-gradient(from 0deg, transparent 0deg, rgba(56,189,248,0.68) 65deg, transparent 145deg, rgba(99,102,241,0.65) 225deg, transparent 305deg, rgba(167,139,250,0.55) 345deg, transparent 360deg)',
        sigilStroke: isLight ? 'rgba(79, 70, 229, 0.28)' : 'rgba(99, 102, 241, 0.42)',
        tickColor: isLight ? 'rgba(56, 189, 248, 0.55)' : 'rgba(125, 211, 252, 0.48)',
        tipFill: '#38bdf8',
        clockColor: isLight ? 'text-[#1e1b2e]' : 'text-white',
      };

  const elapsedMins = Math.floor(elapsedSeconds / 60);

  return (
    <div className="relative w-full max-w-[336px] sm:max-w-[360px] aspect-square flex items-center justify-center">
      {/* Live Outer Radial Mana Aura */}
      <div
        className={`absolute inset-2 rounded-full blur-2xl pointer-events-none transition-opacity duration-700 ${
          isActivelyFlowing ? 'animate-aura-breathe' : 'opacity-60'
        }`}
        style={{
          background: `radial-gradient(circle at 50% 50%, ${palette.auraPrimary} 0%, ${palette.auraSecondary} 52%, transparent 76%)`,
        }}
        aria-hidden="true"
      />

      {/* Rotating Mana Corona Halo */}
      <div
        className={`absolute -inset-2 rounded-full blur-xl pointer-events-none transition-opacity duration-700 ${
          isActivelyFlowing ? 'animate-aura-corona' : 'opacity-35'
        }`}
        style={{
          opacity: isLight ? 0.35 : isPaused ? 0.25 : 0.6,
          background: palette.coronaGradient,
        }}
        aria-hidden="true"
      />

      {/* Precision Solo Leveling Chrono-Sigil SVG */}
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="relative z-10 w-full h-full select-none overflow-visible"
        role="img"
        aria-label={`Study timer clock: ${formattedTime} remaining`}
      >
        <defs>
          <linearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.arcStart} />
            <stop offset="52%" stopColor={palette.arcMid} />
            <stop offset="100%" stopColor={palette.arcEnd} />
          </linearGradient>
          <radialGradient id={coreDiscId} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={palette.arcStart}
              stopOpacity={isLight ? '0.11' : '0.22'}
            />
            <stop
              offset="66%"
              stopColor={palette.arcEnd}
              stopOpacity={isLight ? '0.04' : '0.08'}
            />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Inner Breathing Core Aura */}
        <circle
          cx={CX}
          cy={CY}
          r={138}
          fill={`url(#${coreDiscId})`}
          className={isActivelyFlowing ? 'monarch-mana-core-pulse' : undefined}
        />

        {/* Orbital Mana Wisps */}
        <g className={isActivelyFlowing ? 'monarch-sigil-spin' : undefined}>
          {orbitalWisps.map((wisp) => (
            <g key={wisp.id} opacity={isPaused ? 0.35 : wisp.opacity}>
              <circle cx={wisp.cx} cy={wisp.cy} r={wisp.size * 2.3} fill={palette.arcStart} opacity="0.22" />
              <circle cx={wisp.cx} cy={wisp.cy} r={wisp.size} fill={palette.tipFill} />
            </g>
          ))}
        </g>

        {/* 60 Radial Calibration Ticks */}
        <g>
          {dialTicks.map((t) => (
            <line
              key={t.idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={palette.tickColor}
              strokeWidth={t.isCardinal ? 2.4 : t.isMajor ? 1.4 : 0.9}
              strokeLinecap="round"
              opacity={t.isCardinal ? 0.95 : t.isMajor ? 0.72 : 0.42}
            />
          ))}
        </g>

        {/* Rotating Outer Runic Track */}
        <g className={isActivelyFlowing ? 'monarch-sigil-spin' : undefined}>
          <circle
            cx={CX}
            cy={CY}
            r={138}
            fill="none"
            stroke={palette.sigilStroke}
            strokeWidth="1.2"
            strokeDasharray="12 6 3 6"
          />
          {[0, 90, 180, 270].map((deg) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const px = CX + 138 * Math.cos(rad);
            const py = CY + 138 * Math.sin(rad);
            return (
              <rect
                key={deg}
                x={px - 3}
                y={py - 3}
                width={6}
                height={6}
                transform={`rotate(45 ${px} ${py})`}
                fill={palette.arcStart}
                opacity="0.82"
              />
            );
          })}
        </g>

        {/* Counter-Rotating Inner Hunter Lattice Seal */}
        <g className={isActivelyFlowing ? 'monarch-sigil-counter' : undefined}>
          <polygon
            points={octagonPoints}
            fill="none"
            stroke={palette.sigilStroke}
            strokeWidth="1"
            strokeDasharray="6 4"
            opacity="0.72"
          />
          <polygon
            points={diamondPoints}
            fill="none"
            stroke={palette.sigilStroke}
            strokeWidth="0.95"
            opacity="0.48"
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

        {/* Background Progress Track */}
        <circle
          cx={CX}
          cy={CY}
          r={ARC_R}
          fill="none"
          stroke={isLight ? 'rgba(79, 70, 229, 0.12)' : 'rgba(99, 102, 241, 0.16)'}
          strokeWidth="8"
        />

        {/* Soft Outer Aura Arc Halo */}
        <circle
          cx={CX}
          cy={CY}
          r={ARC_R}
          fill="none"
          stroke={`url(#${arcGradId})`}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${CX} ${CY})`}
          opacity={isLight ? 0.16 : 0.3}
          style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />

        {/* Primary High-Contrast Charged Mana Arc */}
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
          style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />

        {/* Leading Mana Core Tip */}
        {progressRatio > 0 && progressRatio < 1 && (
          <g>
            <circle cx={tipX} cy={tipY} r="9" fill={palette.tipFill} opacity="0.32" />
            <circle
              cx={tipX}
              cy={tipY}
              r="4.2"
              fill={palette.tipFill}
              stroke={isLight ? '#ffffff' : '#080912'}
              strokeWidth="1.6"
            />
          </g>
        )}
      </svg>

      {/* Center Digital Countdown Readout */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-6 pointer-events-none">
        <span
          className={`text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-[0.18em] mb-1.5 transition-colors duration-500 ${palette.statusColor}`}
        >
          {palette.statusLabel}
        </span>

        <div
          className={`text-4xl sm:text-5xl font-black font-mono tabular-nums tracking-tight leading-none transition-colors duration-500 ${palette.clockColor}`}
          style={{
            textShadow: isLight ? undefined : `0 0 26px ${palette.auraPrimary}`,
          }}
        >
          {formattedTime}
        </div>

        <div
          className={`mt-2.5 text-[11px] font-mono tabular-nums ${
            isLight ? 'text-[#6e6558]' : 'text-zinc-400'
          }`}
        >
          <span>{Math.round(clampedPct)}% charged</span>
          <span className="mx-1.5 opacity-40" aria-hidden="true">&middot;</span>
          <span>{cadenceLabel}</span>
        </div>

        <div
          className={`mt-1 text-[10px] font-mono tabular-nums ${
            isLight ? 'text-[#8c8273]' : 'text-zinc-500'
          }`}
        >
          {elapsedMins}m logged &middot; {selectedHours}h shift
        </div>
      </div>
    </div>
  );
};
