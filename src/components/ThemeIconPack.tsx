import React from 'react';
import {
  HardHat,
  Clock,
  Shield,
  Swords,
  Calendar,
  Radio,
  Palette,
  BarChart3,
  Users,
  BookOpen,
  BookMarked,
  Calculator,
  Heart,
  Flame,
  Compass,
  Hourglass,
  Crown,
  Crosshair,
  TriangleAlert,
  Sparkles,
  Sun,
  Moon,
  Layers,
  Award,
  PenTool,
  Activity,
  Gamepad2,
  Trophy,
  Cpu,
} from 'lucide-react';
import { PersonalityThemeId, ThemeIconSlot } from '../types';
import { PERSONALITY_THEMES, resolveThemeId } from '../themes/themeConfig';

interface ThemeIconProps {
  slot: ThemeIconSlot;
  themeId?: PersonalityThemeId | string | null;
  className?: string;
  withFrame?: boolean;
}

/**
 * Renders distinct theme-calibrated iconography for each Theme Pack:
 * - dark (Command Core): precision engineering hardware icons
 * - light (Drafting Atelier): warm editorial & fine-nib drafting icons
 * - system-blue (Arcane HUD): geometric holographic HUD glyphs + custom SVG motifs
 * - shadow-monarch (Monarch Crest): obsidian sovereign crown/blade emblems
 * - red-gate (Crimson Raid): chamfered tactical combat & breach emblems
 */
export const ThemeIcon: React.FC<ThemeIconProps> = ({
  slot,
  themeId,
  className = 'w-5 h-5',
  withFrame = false,
}) => {
  const resolved = resolveThemeId(themeId);
  const pack = PERSONALITY_THEMES[resolved].iconPack;

  const renderGlyph = () => {
    // 1. Custom Bespoke SVG Glyphs for Solo Leveling & Signature Theme Slots
    if (resolved === 'system-blue') {
      if (slot === 'home') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M4 9V5.5C4 4.67 4.67 4 5.5 4H9M15 4H18.5C19.33 4 20 4.67 20 5.5V9M20 15V18.5C20 19.33 19.33 20 18.5 20H15M9 20H5.5C4.67 20 4 19.33 4 18.5V15"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              strokeLinecap="round"
            />
            <polygon
              points="12,6.5 17,11 17,16.5 7,16.5 7,11"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              strokeLinejoin="round"
              fill="currentColor"
              fillOpacity="0.14"
            />
            <circle cx="12" cy="12.5" r="1.4" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'timer') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <polygon
              points="12,2.5 20,7 20,17 12,21.5 4,17 4,7"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              strokeLinejoin="round"
            />
            <path d="M12 7.5V12.5L15.5 14.5" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinecap="round" />
            <circle cx="12" cy="12.5" r="1.1" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'gate') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M12 2.5L19.5 6.5V13C19.5 17.2 16.3 20.4 12 21.8C7.7 20.4 4.5 17.2 4.5 13V6.5L12 2.5Z"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              fill="currentColor"
              fillOpacity="0.12"
            />
            <path d="M12 7.5L15.5 12L12 16.5L8.5 12L12 7.5Z" stroke="currentColor" strokeWidth={1.7} />
          </svg>
        );
      }
      if (slot === 'ascension') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M12 2.5L15.2 9.2L22 12L15.2 14.8L12 21.5L8.8 14.8L2 12L8.8 9.2L12 2.5Z"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              strokeLinejoin="round"
              fill="currentColor"
              fillOpacity="0.14"
            />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'streak') {
        return <Sparkles className={className} strokeWidth={pack.strokeWidth} />;
      }
    }

    if (resolved === 'shadow-monarch') {
      if (slot === 'home') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M3.5 17.5L5.5 8L9.5 12L12 5L14.5 12L18.5 8L20.5 17.5H3.5Z"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              strokeLinejoin="round"
              fill="currentColor"
              fillOpacity="0.18"
            />
            <path d="M5 20H19" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinecap="round" />
            <circle cx="12" cy="14" r="1.2" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'timer') {
        return <Hourglass className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'gate') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M12 3L19 6.5V12.5C19 17 15.8 20.2 12 21.5C8.2 20.2 5 17 5 12.5V6.5L12 3Z"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              fill="currentColor"
              fillOpacity="0.16"
            />
            <path d="M9 10L12 15.5L15 10" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 7V15.5" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
          </svg>
        );
      }
      if (slot === 'ascension') {
        return <Crown className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'streak') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path
              d="M12.5 2.8C13.5 6.8 17 8.8 17 13.4C17 17.4 14.5 20.5 12 21C9.5 20.5 7 17.4 7 13.4C7 10.6 8.6 8.5 10.2 7.2C10.1 9.5 11.4 10.5 12 10.5C11.7 8 12.1 5.2 12.5 2.8Z"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              fill="currentColor"
              fillOpacity="0.2"
              strokeLinejoin="round"
            />
            <path d="M12 13.5L13.5 16L12 18.2L10.5 16L12 13.5Z" fill="currentColor" />
          </svg>
        );
      }
    }

    if (resolved === 'red-gate') {
      if (slot === 'home') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <polygon
              points="12,3 21,12 12,21 3,12"
              stroke="currentColor"
              strokeWidth={pack.strokeWidth}
              strokeLinejoin="round"
              fill="currentColor"
              fillOpacity="0.15"
            />
            <path d="M12 8V13M12 16H12.01" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" />
          </svg>
        );
      }
      if (slot === 'timer') {
        return <Crosshair className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'gate') {
        return <TriangleAlert className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'ascension') {
        return <Swords className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'streak') {
        return <Flame className={className} strokeWidth={pack.strokeWidth} />;
      }
    }

    if (resolved === 'retro-arcade') {
      if (slot === 'home') {
        // 8-Bit Pixel Arcade Cabinet / Gamepad Crest
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="3" y="7" width="18" height="10" rx="1" stroke="currentColor" strokeWidth={pack.strokeWidth} fill="currentColor" fillOpacity="0.14" />
            <path d="M7 10V14M5 12H9" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinecap="square" />
            <rect x="14.5" y="10" width="2" height="2" fill="currentColor" />
            <rect x="17" y="12.5" width="2" height="2" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'timer') {
        // Stepped 8-bit Pixel Hourglass
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path d="M6 4H18V7L14 12L18 17V20H6V17L10 12L6 7V4Z" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinejoin="miter" fill="currentColor" fillOpacity="0.14" />
            <rect x="10.5" y="15.5" width="3" height="2.5" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'gate') {
        // 8-Bit Pixel Shield
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path d="M5 4H19V13L12 20L5 13V4Z" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinejoin="miter" fill="currentColor" fillOpacity="0.14" />
            <rect x="10" y="8" width="4" height="5" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'ascension') {
        return <Trophy className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'streak') {
        // 8-Bit Power Star
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path d="M12 3L14.8 8.8L21 9.5L16.5 13.8L17.6 20L12 17L6.4 20L7.5 13.8L3 9.5L9.2 8.8L12 3Z" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinejoin="miter" fill="currentColor" fillOpacity="0.16" />
          </svg>
        );
      }
      if (slot === 'themes') {
        return <Gamepad2 className={className} strokeWidth={pack.strokeWidth} />;
      }
    }

    if (resolved === 'retro-gameboy') {
      if (slot === 'home') {
        // Handheld Cartridge & D-Pad Emblem
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <rect x="6" y="3" width="12" height="18" rx="1.5" stroke="currentColor" strokeWidth={pack.strokeWidth} fill="currentColor" fillOpacity="0.12" />
            <rect x="8.5" y="5.5" width="7" height="5.5" stroke="currentColor" strokeWidth={1.6} fill="currentColor" fillOpacity="0.22" />
            <path d="M10.5 14.5V17.5M9 16H12" stroke="currentColor" strokeWidth={1.8} strokeLinecap="square" />
            <circle cx="15" cy="15.5" r="1" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'timer') {
        return <Clock className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'gate') {
        // Dot-Matrix Cartridge Shield
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path d="M5 5H17L19 7V19H5V5Z" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinejoin="miter" fill="currentColor" fillOpacity="0.14" />
            <rect x="8" y="8" width="8" height="4" stroke="currentColor" strokeWidth={1.5} />
            <rect x="9" y="15" width="6" height="2" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'ascension') {
        return <Crown className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'streak') {
        // Pixel Heart Meter
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <path d="M4 8H9V6H11V8H13V6H15V8H20V13L12 20L4 13V8Z" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinejoin="miter" fill="currentColor" fillOpacity="0.18" />
          </svg>
        );
      }
      if (slot === 'themes') {
        return <Gamepad2 className={className} strokeWidth={pack.strokeWidth} />;
      }
    }

    if (resolved === 'retro-synthwave') {
      if (slot === 'home') {
        // 16-Bit CRT Vector Sun & Grid Crest
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <circle cx="12" cy="11" r="6" stroke="currentColor" strokeWidth={pack.strokeWidth} fill="currentColor" fillOpacity="0.14" />
            <path d="M4 17H20M6 20H18M8.5 11H15.5" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinecap="square" />
          </svg>
        );
      }
      if (slot === 'timer') {
        return <Cpu className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'gate') {
        return (
          <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
            <polygon points="12,3 20,8 20,16 12,21 4,16 4,8" stroke="currentColor" strokeWidth={pack.strokeWidth} strokeLinejoin="miter" fill="currentColor" fillOpacity="0.14" />
            <polygon points="12,8 16,12 12,16 8,12" fill="currentColor" />
          </svg>
        );
      }
      if (slot === 'ascension') {
        return <Swords className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'streak') {
        return <Flame className={className} strokeWidth={pack.strokeWidth} />;
      }
      if (slot === 'themes') {
        return <Gamepad2 className={className} strokeWidth={pack.strokeWidth} />;
      }
    }

    if (resolved === 'light') {
      switch (slot) {
        case 'home':
          return <Compass className={className} strokeWidth={pack.strokeWidth} />;
        case 'timer':
          return <Hourglass className={className} strokeWidth={pack.strokeWidth} />;
        case 'gate':
          return <Award className={className} strokeWidth={pack.strokeWidth} />;
        case 'ascension':
          return <Sun className={className} strokeWidth={pack.strokeWidth} />;
        case 'ledger':
          return <PenTool className={className} strokeWidth={pack.strokeWidth} />;
        case 'dashboard':
          return <Activity className={className} strokeWidth={pack.strokeWidth} />;
        case 'themes':
          return <Layers className={className} strokeWidth={pack.strokeWidth} />;
        default:
          break;
      }
    }

    if (resolved === 'dark') {
      switch (slot) {
        case 'home':
          return <HardHat className={className} strokeWidth={pack.strokeWidth} />;
        case 'ascension':
          return <Swords className={className} strokeWidth={pack.strokeWidth} />;
        case 'themes':
          return <Moon className={className} strokeWidth={pack.strokeWidth} />;
        default:
          break;
      }
    }

    // Shared clean mappings with theme-tuned strokeWeight
    switch (slot) {
      case 'home':
        return <HardHat className={className} strokeWidth={pack.strokeWidth} />;
      case 'timer':
        return <Clock className={className} strokeWidth={pack.strokeWidth} />;
      case 'gate':
        return <Shield className={className} strokeWidth={pack.strokeWidth} />;
      case 'ascension':
        return <Swords className={className} strokeWidth={pack.strokeWidth} />;
      case 'calendar':
        return <Calendar className={className} strokeWidth={pack.strokeWidth} />;
      case 'radio':
        return <Radio className={className} strokeWidth={pack.strokeWidth} />;
      case 'themes':
        return <Palette className={className} strokeWidth={pack.strokeWidth} />;
      case 'dashboard':
        return <BarChart3 className={className} strokeWidth={pack.strokeWidth} />;
      case 'hub':
        return <Users className={className} strokeWidth={pack.strokeWidth} />;
      case 'reports':
        return <BookOpen className={className} strokeWidth={pack.strokeWidth} />;
      case 'ledger':
        return <BookMarked className={className} strokeWidth={pack.strokeWidth} />;
      case 'calculator':
        return <Calculator className={className} strokeWidth={pack.strokeWidth} />;
      case 'soul':
        return <Heart className={className} strokeWidth={pack.strokeWidth} />;
      case 'streak':
        return <Flame className={className} strokeWidth={pack.strokeWidth} />;
      default:
        return <HardHat className={className} strokeWidth={pack.strokeWidth} />;
    }
  };

  if (!withFrame) {
    return renderGlyph();
  }

  const shapeClass =
    pack.containerShape === 'hex'
      ? 'rounded-lg rotate-0 ring-1 ring-current/30'
      : pack.containerShape === 'crest'
      ? 'rounded-2xl ring-1 ring-current/35'
      : pack.containerShape === 'angular'
      ? 'rounded-md ring-1 ring-current/35'
      : pack.containerShape === 'editorial'
      ? 'rounded-full ring-1 ring-current/25'
      : pack.containerShape === 'pixel'
      ? 'rounded-md ring-1 ring-current/40'
      : 'rounded-xl';

  return (
    <span className={`inline-flex items-center justify-center ${shapeClass}`}>
      {renderGlyph()}
    </span>
  );
};

interface ThemeIconPackPreviewStripProps {
  themeId: PersonalityThemeId;
}

const PREVIEW_SLOTS: Array<{ slot: ThemeIconSlot; label: string }> = [
  { slot: 'home', label: 'Base' },
  { slot: 'timer', label: 'Timer' },
  { slot: 'gate', label: 'Gate' },
  { slot: 'ascension', label: 'Rank' },
  { slot: 'calendar', label: 'Plan' },
  { slot: 'streak', label: 'Streak' },
];

export const ThemeIconPackPreviewStrip: React.FC<ThemeIconPackPreviewStripProps> = ({
  themeId,
}) => {
  const theme = PERSONALITY_THEMES[resolveThemeId(themeId)];
  const p = theme.palette;
  const shapeClass =
    theme.iconPack.containerShape === 'hex'
      ? 'rounded-lg'
      : theme.iconPack.containerShape === 'crest'
      ? 'rounded-2xl'
      : theme.iconPack.containerShape === 'angular'
      ? 'rounded-md'
      : theme.iconPack.containerShape === 'editorial'
      ? 'rounded-full'
      : theme.iconPack.containerShape === 'pixel'
      ? 'rounded-md'
      : 'rounded-xl';

  return (
    <div
      className="p-2.5 rounded-2xl border space-y-2"
      style={{
        backgroundColor: p.surfaceMuted,
        borderColor: p.border,
      }}
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
        <span className="font-extrabold truncate" style={{ color: p.accent }}>
          {theme.iconPack.name}
        </span>
        <span
          className="px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0"
          style={{
            backgroundColor: p.surface,
            color: p.textSecondary,
            border: `1px solid ${p.border}`,
          }}
        >
          {theme.iconPack.styleLabel}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {PREVIEW_SLOTS.map(({ slot, label }) => (
          <div
            key={slot}
            className="flex flex-col items-center gap-1"
            title={`${theme.iconPack.name}: ${label}`}
          >
            <div
              className={`w-8 h-8 ${shapeClass} border flex items-center justify-center transition-transform hover:scale-105`}
              style={{
                backgroundColor: p.surface,
                borderColor: p.borderSubtle,
                color: p.accent,
                boxShadow:
                  theme.category === 'solo-leveling' || theme.category === 'retro-gaming'
                    ? `0 0 10px ${p.accentGlow}`
                    : undefined,
              }}
            >
              <ThemeIcon slot={slot} themeId={theme.id} className="w-4 h-4" />
            </div>
            <span
              className="text-[8px] font-mono uppercase tracking-tight"
              style={{ color: p.textMuted }}
            >
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
