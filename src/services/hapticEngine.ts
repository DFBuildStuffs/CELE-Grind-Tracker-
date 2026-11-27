import { HapticEvent, PersonalityThemeId, SoundSettings } from '../types';
import { PERSONALITY_THEMES } from '../themes/themeConfig';

type ThemeHapticMap = Record<HapticEvent, number[]>;

const THEME_HAPTIC_PATTERNS: Record<PersonalityThemeId, ThemeHapticMap> = {
  dark: {
    tap: [10],
    toggle: [12, 24, 10],
    start: [16, 26, 22],
    success: [16, 32, 28],
    milestone: [22, 36, 22, 36, 44],
    warning: [24, 40, 24],
    error: [34, 28, 34],
  },
  light: {
    tap: [6],
    toggle: [8, 20, 7],
    start: [10, 24, 14],
    success: [12, 28, 18],
    milestone: [14, 30, 14, 30, 26],
    warning: [16, 32, 16],
    error: [22, 24, 22],
  },
  'system-blue': {
    tap: [7, 16, 7],
    toggle: [8, 18, 12],
    start: [10, 18, 10, 18, 22],
    success: [10, 16, 14, 16, 28],
    milestone: [10, 18, 12, 18, 16, 18, 36],
    warning: [16, 20, 16, 20, 22],
    error: [26, 18, 26, 18, 18],
  },
  'shadow-monarch': {
    tap: [15],
    toggle: [18, 32, 16],
    start: [24, 34, 34],
    success: [22, 40, 42],
    milestone: [32, 46, 28, 46, 62],
    warning: [30, 45, 30],
    error: [44, 32, 44],
  },
  'red-gate': {
    tap: [11, 12, 11],
    toggle: [14, 14, 16],
    start: [18, 16, 18, 16, 30],
    success: [16, 18, 24, 18, 36],
    milestone: [20, 16, 20, 16, 24, 16, 46],
    warning: [26, 24, 26, 24, 38],
    error: [38, 22, 38, 22, 38],
  },
  'retro-arcade': {
    tap: [9],
    toggle: [9, 14, 9],
    start: [10, 14, 10, 14, 18],
    success: [10, 14, 14, 14, 24],
    milestone: [12, 14, 12, 14, 16, 14, 30],
    warning: [18, 18, 18, 18, 24],
    error: [28, 18, 28],
  },
  'retro-gameboy': {
    tap: [11],
    toggle: [12, 20, 12],
    start: [14, 20, 22],
    success: [14, 22, 18, 22, 26],
    milestone: [16, 22, 16, 22, 32],
    warning: [22, 26, 22],
    error: [32, 24, 32],
  },
  'retro-synthwave': {
    tap: [10, 12, 8],
    toggle: [13, 15, 13],
    start: [14, 15, 16, 15, 26],
    success: [14, 16, 20, 16, 30],
    milestone: [16, 16, 20, 16, 24, 16, 36],
    warning: [22, 22, 22],
    error: [34, 20, 34],
  },
};

class HapticEngine {
  private enabled = true;
  private reducedMotion = false;
  private lastTapAt = 0;

  public updateSettings(settings: Partial<SoundSettings>) {
    if (settings.hapticsEnabled !== undefined) {
      this.enabled = settings.hapticsEnabled !== false;
    }
    if (settings.reducedMotion !== undefined) {
      this.reducedMotion = Boolean(settings.reducedMotion);
    }
  }

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public play(themeId: PersonalityThemeId, event: HapticEvent = 'tap'): boolean {
    if (!this.enabled) return false;

    const now = Date.now();
    if (event === 'tap' && now - this.lastTapAt < 35) return false;
    if (event === 'tap') this.lastTapAt = now;

    if (!this.isSupported()) return false;

    const patterns = THEME_HAPTIC_PATTERNS[themeId] || THEME_HAPTIC_PATTERNS.dark;
    let pattern = patterns[event] || patterns.tap;

    if (this.reducedMotion) {
      // Compress multi-pulse bursts into a gentle single tap when reduced motion is active
      pattern = [Math.min(12, pattern[0] || 8)];
    }

    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }

  public previewSignature(themeId: PersonalityThemeId): {
    vibrated: boolean;
    pattern: number[];
    feel: string;
  } {
    const def = PERSONALITY_THEMES[themeId] || PERSONALITY_THEMES.dark;
    const pattern = def.hapticPack.signaturePattern;
    let vibrated = false;

    if (this.enabled && this.isSupported()) {
      try {
        vibrated = navigator.vibrate(pattern);
      } catch {
        vibrated = false;
      }
    }

    return {
      vibrated,
      pattern,
      feel: def.hapticPack.feel,
    };
  }
}

export const hapticEngine = new HapticEngine();
