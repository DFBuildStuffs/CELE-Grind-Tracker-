import React from 'react';
import { HunterRankId } from '../types';
import { HUNTER_AVATAR_MAP } from '../data/hunterAvatars';
import { HunterAvatarArt } from './HunterAvatarArt';

interface HunterRankAvatarProps {
  rankId: HunterRankId;
  avatarId?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'ceremony';
  isLight?: boolean;
  animated?: boolean;
  showRankLabel?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<HunterRankAvatarProps['size']>, string> = {
  sm: 'w-10 h-10 rounded-xl',
  md: 'w-14 h-14 rounded-2xl',
  lg: 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl',
  xl: 'w-24 h-24 sm:w-28 sm:h-28 rounded-3xl',
  ceremony: 'w-32 h-32 sm:w-40 sm:h-40 rounded-3xl',
};

const ART_CLASSES: Record<NonNullable<HunterRankAvatarProps['size']>, string> = {
  sm: 'w-7 h-7',
  md: 'w-10 h-10',
  lg: 'w-14 h-14 sm:w-16 sm:h-16',
  xl: 'w-16 h-16 sm:w-20 sm:h-20',
  ceremony: 'w-24 h-24 sm:w-28 sm:h-28',
};

const LABEL_CLASSES: Record<NonNullable<HunterRankAvatarProps['size']>, string> = {
  sm: 'text-[7px]',
  md: 'text-[8px]',
  lg: 'text-[9px]',
  xl: 'text-[10px]',
  ceremony: 'text-xs',
};

interface RankVisualConfig {
  label: string;
  primary: string;
  secondary: string;
  glow: string;
  bgDark: string;
  bgLight: string;
  borderDark: string;
  borderLight: string;
  motionClass: string;
}

export const RANK_VISUAL_CONFIG: Record<HunterRankId, RankVisualConfig> = {
  E: {
    label: 'E-RANK',
    primary: '#94a3b8',
    secondary: '#cbd5e1',
    glow: 'rgba(148, 163, 184, 0.28)',
    bgDark: 'linear-gradient(145deg, #131722 0%, #1e293b 100%)',
    bgLight: 'linear-gradient(145deg, #1e293b 0%, #334155 100%)',
    borderDark: 'rgba(148, 163, 184, 0.45)',
    borderLight: 'rgba(100, 116, 139, 0.6)',
    motionClass: 'animate-rank-e',
  },
  D: {
    label: 'D-RANK',
    primary: '#10b981',
    secondary: '#6ee7b7',
    glow: 'rgba(16, 185, 129, 0.35)',
    bgDark: 'linear-gradient(145deg, #06281e 0%, #0d3b2d 100%)',
    bgLight: 'linear-gradient(145deg, #064e3b 0%, #065f46 100%)',
    borderDark: 'rgba(52, 211, 153, 0.5)',
    borderLight: 'rgba(16, 185, 129, 0.65)',
    motionClass: 'animate-rank-d',
  },
  C: {
    label: 'C-RANK',
    primary: '#0ea5e9',
    secondary: '#7dd3fc',
    glow: 'rgba(56, 189, 248, 0.42)',
    bgDark: 'linear-gradient(145deg, #082438 0%, #0c3654 100%)',
    bgLight: 'linear-gradient(145deg, #0c4a6e 0%, #075985 100%)',
    borderDark: 'rgba(56, 189, 248, 0.55)',
    borderLight: 'rgba(14, 165, 233, 0.65)',
    motionClass: 'animate-rank-c',
  },
  B: {
    label: 'B-RANK',
    primary: '#8b5cf6',
    secondary: '#c4b5fd',
    glow: 'rgba(167, 139, 250, 0.48)',
    bgDark: 'linear-gradient(145deg, #1d1138 0%, #2e1859 100%)',
    bgLight: 'linear-gradient(145deg, #2e1065 0%, #4c1d95 100%)',
    borderDark: 'rgba(167, 139, 250, 0.6)',
    borderLight: 'rgba(139, 92, 246, 0.65)',
    motionClass: 'animate-rank-b',
  },
  A: {
    label: 'A-RANK',
    primary: '#f97316',
    secondary: '#fdba74',
    glow: 'rgba(249, 115, 22, 0.52)',
    bgDark: 'linear-gradient(145deg, #331407 0%, #521f09 100%)',
    bgLight: 'linear-gradient(145deg, #431407 0%, #7c2d12 100%)',
    borderDark: 'rgba(251, 146, 60, 0.65)',
    borderLight: 'rgba(234, 88, 12, 0.7)',
    motionClass: 'animate-rank-a',
  },
  S: {
    label: 'S-RANK',
    primary: '#f59e0b',
    secondary: '#fde68a',
    glow: 'rgba(245, 158, 11, 0.62)',
    bgDark: 'linear-gradient(145deg, #2b1a04 0%, #573606 100%)',
    bgLight: 'linear-gradient(145deg, #451a03 0%, #78350f 100%)',
    borderDark: 'rgba(251, 191, 36, 0.75)',
    borderLight: 'rgba(217, 119, 6, 0.75)',
    motionClass: 'animate-rank-s',
  },
  NATIONAL: {
    label: 'NATL',
    primary: '#f43f5e',
    secondary: '#fbbf24',
    glow: 'rgba(244, 63, 94, 0.65)',
    bgDark: 'linear-gradient(145deg, #1b0514 0%, #2e0b22 50%, #140826 100%)',
    bgLight: 'linear-gradient(145deg, #3b071e 0%, #4c0519 50%, #2e1065 100%)',
    borderDark: 'rgba(251, 113, 133, 0.8)',
    borderLight: 'rgba(225, 29, 72, 0.8)',
    motionClass: 'animate-rank-national',
  },
};

export const HunterRankAvatar: React.FC<HunterRankAvatarProps> = ({
  rankId,
  avatarId,
  size = 'lg',
  isLight = false,
  animated = true,
  showRankLabel = true,
  className = '',
}) => {
  const resolvedAvatarId =
    avatarId && HUNTER_AVATAR_MAP[avatarId] ? avatarId : `${rankId}-1`;
  const avatarDef = HUNTER_AVATAR_MAP[resolvedAvatarId];
  const cfg = RANK_VISUAL_CONFIG[avatarDef?.rankId || rankId];

  const auraPrimary = avatarDef?.auraPrimary || cfg.primary;
  const auraSecondary = avatarDef?.auraSecondary || cfg.secondary;

  return (
    <div
      className={`relative flex flex-col items-center justify-center shrink-0 overflow-hidden select-none border ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: isLight ? cfg.bgLight : cfg.bgDark,
        borderColor: isLight ? cfg.borderLight : cfg.borderDark,
        boxShadow: `0 8px 24px -6px ${cfg.glow}`,
      }}
      aria-label={avatarDef ? `${avatarDef.name} (${cfg.label})` : `${cfg.label} Emblem`}
    >
      {/* Ambient Radial Mana Aura */}
      <div
        className="absolute inset-0 pointer-events-none opacity-55"
        style={{
          background: `radial-gradient(circle at center, ${auraPrimary}55 0%, transparent 74%)`,
        }}
      />

      {/* Rank-Specific Rotating Orbital Layer (ranks B and above) */}
      {(rankId === 'B' || rankId === 'A' || rankId === 'S' || rankId === 'NATIONAL') && (
        <svg
          viewBox="0 0 100 100"
          className={`absolute inset-1 w-[calc(100%-8px)] h-[calc(100%-8px)] pointer-events-none ${
            animated ? 'animate-ascension-orbit-cw' : ''
          }`}
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={auraPrimary}
            strokeWidth={rankId === 'NATIONAL' ? '2' : '1.4'}
            strokeDasharray={rankId === 'S' || rankId === 'NATIONAL' ? '10 6 3 6' : '8 8'}
            opacity="0.65"
          />
          {(rankId === 'S' || rankId === 'NATIONAL') && (
            <>
              <circle cx="50" cy="6" r="2.8" fill={auraSecondary} />
              <circle cx="50" cy="94" r="2.8" fill={auraSecondary} />
            </>
          )}
          {rankId === 'NATIONAL' && (
            <>
              <circle cx="6" cy="50" r="2.8" fill={auraPrimary} />
              <circle cx="94" cy="50" r="2.8" fill={auraPrimary} />
            </>
          )}
        </svg>
      )}

      {/* Secondary Counter-Rotating Ring for S & NATIONAL */}
      {(rankId === 'S' || rankId === 'NATIONAL') && (
        <svg
          viewBox="0 0 100 100"
          className={`absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] pointer-events-none ${
            animated ? 'animate-ascension-orbit-ccw' : ''
          }`}
          aria-hidden="true"
        >
          <polygon
            points="50,8 86,29 86,71 50,92 14,71 14,29"
            fill="none"
            stroke={auraSecondary}
            strokeWidth="1.2"
            opacity="0.45"
          />
        </svg>
      )}

      {/* Center Solo Leveling Avatar Artwork with Per-Rank Animation */}
      <div
        className={`relative z-10 flex flex-col items-center justify-center ${
          animated ? cfg.motionClass : ''
        }`}
      >
        <HunterAvatarArt
          avatarId={resolvedAvatarId}
          className={ART_CLASSES[size]}
        />

        {showRankLabel && size !== 'sm' && (
          <span
            className={`font-mono font-black tracking-wider -mt-0.5 leading-none ${LABEL_CLASSES[size]}`}
            style={{ color: cfg.secondary }}
          >
            {cfg.label}
          </span>
        )}
      </div>
    </div>
  );
};
