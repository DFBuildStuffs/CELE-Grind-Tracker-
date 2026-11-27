import {
  HapticEvent,
  PersonalityThemeId,
  ThemeIconPackId,
} from '../types';

export interface ThemePalette {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  surfaceSubtle: string;
  surfaceMuted: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentGlow: string;
  accentRgb: string;
  secondaryRgb: string;
  success: string;
  warning: string;
  error: string;
  chartColors: string[];
}

export interface ThemeSoundPackInfo {
  id: string;
  name: string;
  description: string;
  timbre: string;
  cuesSummary: string;
}

export interface ThemeIconPackInfo {
  id: ThemeIconPackId;
  name: string;
  styleLabel: string;
  description: string;
  strokeWidth: number;
  containerShape: 'squircle' | 'editorial' | 'hex' | 'crest' | 'angular' | 'pixel';
}

export interface ThemeHapticPackInfo {
  id: string;
  name: string;
  feel: string;
  description: string;
  signaturePattern: number[];
}

export interface ThemeVisualFxInfo {
  surfaceTexture: string;
  hudTag: string;
  ambientMood: string;
}

export interface PersonalityThemeDefinition {
  id: PersonalityThemeId;
  name: string;
  category: 'original' | 'solo-leveling' | 'retro-gaming';
  personality: string;
  atmosphere: string;
  bestSuitedFor: string;
  mode: 'dark' | 'light';
  palette: ThemePalette;
  soundPack: ThemeSoundPackInfo;
  iconPack: ThemeIconPackInfo;
  hapticPack: ThemeHapticPackInfo;
  visualFx: ThemeVisualFxInfo;
  badge: string;
}

export const PERSONALITY_THEMES: Record<PersonalityThemeId, PersonalityThemeDefinition> = {
  dark: {
    id: 'dark',
    name: 'Dark Mode',
    category: 'original',
    personality: 'Focused, high-contrast, eye-friendly for night study.',
    atmosphere: 'Engineering Command Center',
    bestSuitedFor: 'Late night problem drill, formula memorization, and timer focus.',
    mode: 'dark',
    badge: 'DARK',
    palette: {
      primary: '#f59e0b',
      secondary: '#f97316',
      background: '#0c0c0e',
      surface: '#18181b',
      surfaceSubtle: '#27272a',
      surfaceMuted: '#121215',
      border: '#27272a',
      borderSubtle: '#3f3f46',
      textPrimary: '#f4f4f5',
      textSecondary: '#a1a1aa',
      textMuted: '#71717a',
      accent: '#f59e0b',
      accentHover: '#d97706',
      accentGlow: 'rgba(245, 158, 11, 0.25)',
      accentRgb: '245, 158, 11',
      secondaryRgb: '249, 115, 22',
      success: '#10b981',
      warning: '#f59e0b',
      error: '#ef4444',
      chartColors: ['#f59e0b', '#0ea5e9', '#10b981', '#8b5cf6', '#ef4444'],
    },
    soundPack: {
      id: 'command-center-audio',
      name: 'Command Console Audio',
      description: 'Tactile brass-steel micro-switches, studio Rhodes chords, and telemetry chimes.',
      timbre: 'Crisp studio clicks & warm amber synth pads.',
      cuesSummary: 'Micro-switch · Focus Lock · Brass Chime',
    },
    iconPack: {
      id: 'command-core',
      name: 'Command Core Icons',
      styleLabel: 'Precision Steel',
      description: 'Clean caliper geometry, reticle timers, and high-visibility engineering badges.',
      strokeWidth: 2,
      containerShape: 'squircle',
    },
    hapticPack: {
      id: 'command-tactile',
      name: 'Mechanical Detent',
      feel: 'Crisp Single Snap',
      description: 'Clean hardware-switch pulse with distinct double-confirmations on completions.',
      signaturePattern: [12, 26, 20],
    },
    visualFx: {
      surfaceTexture: 'Matte Obsidian Slate',
      hudTag: 'CMD-01',
      ambientMood: 'Warm Tungsten & Slate',
    },
  },
  light: {
    id: 'light',
    name: 'Light Mode',
    category: 'original',
    personality: 'Warm, natural, comfortable during daytime study.',
    atmosphere: 'Warm Engineering Library',
    bestSuitedFor: 'Daytime reading, syllabus tracking, and board exam mock solving.',
    mode: 'light',
    badge: 'LIGHT',
    palette: {
      primary: '#b45309',
      secondary: '#c2410c',
      background: '#f7f4ed',
      surface: '#fdfbf7',
      surfaceSubtle: '#f5f0e6',
      surfaceMuted: '#eee8dc',
      border: '#ded7c8',
      borderSubtle: '#e8e2d5',
      textPrimary: '#28231d',
      textSecondary: '#5a5144',
      textMuted: '#786c5c',
      accent: '#d97706',
      accentHover: '#b45309',
      accentGlow: 'rgba(180, 83, 9, 0.2)',
      accentRgb: '217, 119, 6',
      secondaryRgb: '194, 65, 12',
      success: '#047857',
      warning: '#b45309',
      error: '#dc2626',
      chartColors: ['#b45309', '#0369a1', '#047857', '#6d28d9', '#dc2626'],
    },
    soundPack: {
      id: 'drafting-atelier-audio',
      name: 'Drafting Atelier Acoustic',
      description: 'Paper-tap clicks, warm rosewood marimba notes, and sunlit desk-bell resonance.',
      timbre: 'Organic acoustic wood, parchment & sunlit brass.',
      cuesSummary: 'Paper Tap · Wood Marimba · Atelier Bell',
    },
    iconPack: {
      id: 'drafting-atelier',
      name: 'Drafting Atelier Icons',
      styleLabel: 'Fine Nib Ink',
      description: 'Refined architectural linework, hourglass chronometers, and classic drafting seals.',
      strokeWidth: 1.85,
      containerShape: 'editorial',
    },
    hapticPack: {
      id: 'atelier-soft',
      name: 'Paper Press Feedback',
      feel: 'Featherlight Soft Tap',
      description: 'Gentle low-fatigue micro-pulses tuned for long daytime study sessions.',
      signaturePattern: [7, 22, 12],
    },
    visualFx: {
      surfaceTexture: 'Warm Vellum Drafting Grid',
      hudTag: 'ATELIER',
      ambientMood: 'Sunlit Ivory & Espresso Ink',
    },
  },
  'system-blue': {
    id: 'system-blue',
    name: 'System Window',
    category: 'solo-leveling',
    personality: 'Floating holographic interface calibrated for relentless clarity and precision.',
    atmosphere: 'Solo Leveling · Arcane Blue HUD',
    bestSuitedFor: 'Deep analytical solving, formula derivation, and structured daily quests.',
    mode: 'dark',
    badge: 'SYSTEM',
    palette: {
      primary: '#38bdf8',
      secondary: '#06b6d4',
      background: '#050a14',
      surface: '#0a1222',
      surfaceSubtle: '#101c34',
      surfaceMuted: '#070e1c',
      border: '#1a365d',
      borderSubtle: '#264d82',
      textPrimary: '#ecf6ff',
      textSecondary: '#9ec5e6',
      textMuted: '#5f87ad',
      accent: '#38bdf8',
      accentHover: '#0ea5e9',
      accentGlow: 'rgba(56, 189, 248, 0.32)',
      accentRgb: '56, 189, 248',
      secondaryRgb: '6, 182, 212',
      success: '#10b981',
      warning: '#38bdf8',
      error: '#f43f5e',
      chartColors: ['#38bdf8', '#06b6d4', '#818cf8', '#34d399', '#f43f5e'],
    },
    soundPack: {
      id: 'system-window-pack',
      name: 'System Interface Audio',
      description: 'Holographic crystal taps, Quest Complete triads, and ethereal mana chimes.',
      timbre: 'Crystalline glass & floating HUD harmonics.',
      cuesSummary: 'Holo Tick · Quest Triad · Mana Ping',
    },
    iconPack: {
      id: 'arcane-hud',
      name: 'System HUD Glyphs',
      styleLabel: 'Holographic Vector',
      description: 'Hexagonal mana nodes, HUD reticle targets, and floating rune emblems.',
      strokeWidth: 1.9,
      containerShape: 'hex',
    },
    hapticPack: {
      id: 'system-holo-pulse',
      name: 'Holographic Lock Pulse',
      feel: 'Crisp Crystalline Double-Tap',
      description: 'Sharp twin micro-pulses mimicking holographic System window projections.',
      signaturePattern: [8, 18, 8, 22, 18],
    },
    visualFx: {
      surfaceTexture: 'Arcane Scan-Grid + UHD Brackets',
      hudTag: 'SYS // HUD',
      ambientMood: 'Ice Cyan Mana Telemetry',
    },
  },
  'shadow-monarch': {
    id: 'shadow-monarch',
    name: 'Shadow Monarch',
    category: 'solo-leveling',
    personality: 'Command the abyssal aura of the Shadow Army during marathon study raids.',
    atmosphere: 'Solo Leveling · Abyssal Violet Aura',
    bestSuitedFor: "Monarch's Domain endurance blocks, late-night review, and rank ascension.",
    mode: 'dark',
    badge: 'MONARCH',
    palette: {
      primary: '#8b5cf6',
      secondary: '#a855f7',
      background: '#06040f',
      surface: '#0d091c',
      surfaceSubtle: '#16102d',
      surfaceMuted: '#090616',
      border: '#2d2054',
      borderSubtle: '#43307c',
      textPrimary: '#f2edff',
      textSecondary: '#b7a9df',
      textMuted: '#7868a8',
      accent: '#a78bfa',
      accentHover: '#8b5cf6',
      accentGlow: 'rgba(139, 92, 246, 0.36)',
      accentRgb: '167, 139, 250',
      secondaryRgb: '139, 92, 246',
      success: '#10b981',
      warning: '#a78bfa',
      error: '#f43f5e',
      chartColors: ['#a78bfa', '#8b5cf6', '#38bdf8', '#c084fc', '#f43f5e'],
    },
    soundPack: {
      id: 'shadow-monarch-pack',
      name: 'Shadow Monarch Audio',
      description: 'Deep sub-harmonic shadow swells, sovereign bells, and Arise surge chords.',
      timbre: 'Resonant abyssal bass & royal amethyst chimes.',
      cuesSummary: 'Abyssal Thrum · Sovereign Bell · Arise Surge',
    },
    iconPack: {
      id: 'monarch-crest',
      name: 'Shadow Sovereign Crests',
      styleLabel: 'Obsidian Crown',
      description: 'Horned shadow crowns, twin sovereign blades, and eclipse sigil frames.',
      strokeWidth: 2,
      containerShape: 'crest',
    },
    hapticPack: {
      id: 'monarch-sub-pulse',
      name: 'Sovereign Sub-Heartbeat',
      feel: 'Deep Weighted Cadence',
      description: 'Commanding low-frequency thuds that swell on Quest & Rank breakthroughs.',
      signaturePattern: [18, 34, 34, 42, 48],
    },
    visualFx: {
      surfaceTexture: 'Abyssal Violet Mist + Crown Halo',
      hudTag: 'ARISE // IX',
      ambientMood: 'Obsidian & Royal Amethyst',
    },
  },
  'red-gate': {
    id: 'red-gate',
    name: 'Dungeon Red Gate',
    category: 'solo-leveling',
    personality: 'High-stakes crimson raid HUD engineered for pressure-tested mockboard combat.',
    atmosphere: 'Solo Leveling · Crimson Ember HUD',
    bestSuitedFor: 'Timed preboard simulations, Red Gate assessments, and final sprint drills.',
    mode: 'dark',
    badge: 'RED GATE',
    palette: {
      primary: '#f43f5e',
      secondary: '#f97316',
      background: '#0c0407',
      surface: '#16080d',
      surfaceSubtle: '#220e15',
      surfaceMuted: '#100609',
      border: '#4a1b27',
      borderSubtle: '#6c2638',
      textPrimary: '#fff0f3',
      textSecondary: '#dfa6b2',
      textMuted: '#9e6270',
      accent: '#f43f5e',
      accentHover: '#e11d48',
      accentGlow: 'rgba(244, 63, 94, 0.34)',
      accentRgb: '244, 63, 94',
      secondaryRgb: '249, 115, 22',
      success: '#10b981',
      warning: '#f97316',
      error: '#ef4444',
      chartColors: ['#f43f5e', '#f97316', '#fbbf24', '#38bdf8', '#10b981'],
    },
    soundPack: {
      id: 'red-gate-pack',
      name: 'Red Gate Raid Audio',
      description: 'Sharp tactical locks, crimson gate pulses, and victorious raid fanfare.',
      timbre: 'Tactical metallic strikes & urgent brass-bell sweeps.',
      cuesSummary: 'Raid Latch · Gate Sweep · Boss Clear',
    },
    iconPack: {
      id: 'crimson-raid',
      name: 'Crimson Raid Tactical',
      styleLabel: 'Chamfered Combat',
      description: 'Hazard-diamond crests, breach reticles, and serrated combat emblems.',
      strokeWidth: 2.1,
      containerShape: 'angular',
    },
    hapticPack: {
      id: 'raid-strike',
      name: 'Tactical Raid Strike',
      feel: 'Sharp Rapid Triple-Beat',
      description: 'Urgent clipped pulses engineered for high-tempo mock exams & alerts.',
      signaturePattern: [14, 14, 14, 16, 28],
    },
    visualFx: {
      surfaceTexture: 'Crimson Perimeter Grid + Ember Flare',
      hudTag: 'GATE // S-RANK',
      ambientMood: 'Blood Crimson & Ember Flare',
    },
  },
  'retro-arcade': {
    id: 'retro-arcade',
    name: '8-Bit Arcade',
    category: 'retro-gaming',
    personality: 'Crisp coin-op pixel cabinet HUD with 8-bit chiptune feedback.',
    atmosphere: 'Retro Gaming · 8-Bit Coin-Op',
    bestSuitedFor: 'Rapid-fire drills, combo streaks, and arcade focus sprints.',
    mode: 'dark',
    badge: '8-BIT',
    palette: {
      primary: '#facc15',
      secondary: '#22d3ee',
      background: '#090818',
      surface: '#13112c',
      surfaceSubtle: '#1c193f',
      surfaceMuted: '#0d0b22',
      border: '#2f2b61',
      borderSubtle: '#423d82',
      textPrimary: '#f3f4ff',
      textSecondary: '#b4b8e8',
      textMuted: '#7c82b8',
      accent: '#facc15',
      accentHover: '#eab308',
      accentGlow: 'rgba(250, 204, 21, 0.32)',
      accentRgb: '250, 204, 21',
      secondaryRgb: '34, 211, 238',
      success: '#4ade80',
      warning: '#facc15',
      error: '#fb7185',
      chartColors: ['#facc15', '#22d3ee', '#4ade80', '#f472b6', '#fb7185'],
    },
    soundPack: {
      id: 'arcade-chiptune-pack',
      name: '8-Bit Chiptune Audio',
      description: 'NES-style square-wave blips, coin pickups, and 1-Up stage clear fanfares.',
      timbre: '8-bit square & triangle chiptune synthesis.',
      cuesSummary: 'Coin Blip · Stage Start · 1-Up Clear',
    },
    iconPack: {
      id: 'pixel-arcade',
      name: 'Pixel Arcade Icons',
      styleLabel: '8-Bit Pixel',
      description: 'Stepped 8-bit pixel crests, coin timers, and retro arcade badges.',
      strokeWidth: 2,
      containerShape: 'pixel',
    },
    hapticPack: {
      id: 'arcade-dpad',
      name: 'D-Pad Micro-Switch',
      feel: 'Snappy 8-Bit Click',
      description: 'Crisp retro D-pad micro-switch pulses.',
      signaturePattern: [9, 14, 9, 14, 18],
    },
    visualFx: {
      surfaceTexture: 'CRT Scanlines + Pixel Bezel',
      hudTag: 'INSERT COIN',
      ambientMood: 'Arcade Cabinet Gold & Cyan',
    },
  },
  'retro-gameboy': {
    id: 'retro-gameboy',
    name: 'Handheld DMG',
    category: 'retro-gaming',
    personality: 'Dot-matrix handheld phosphor console tuned for zero-fatigue endurance.',
    atmosphere: 'Retro Gaming · Dot-Matrix DMG',
    bestSuitedFor: 'Long study marathons, syllabus grinding, and pocket RPG pacing.',
    mode: 'dark',
    badge: 'DMG-01',
    palette: {
      primary: '#a3e635',
      secondary: '#4ade80',
      background: '#0b140d',
      surface: '#132116',
      surfaceSubtle: '#1b2e20',
      surfaceMuted: '#0f1a11',
      border: '#2c4731',
      borderSubtle: '#3c6143',
      textPrimary: '#ecfccb',
      textSecondary: '#a7d79a',
      textMuted: '#6f9d64',
      accent: '#a3e635',
      accentHover: '#84cc16',
      accentGlow: 'rgba(163, 230, 53, 0.30)',
      accentRgb: '163, 230, 53',
      secondaryRgb: '74, 222, 128',
      success: '#4ade80',
      warning: '#facc15',
      error: '#fb7185',
      chartColors: ['#a3e635', '#4ade80', '#2dd4bf', '#fde047', '#fb7185'],
    },
    soundPack: {
      id: 'dmg-pulse-pack',
      name: 'DMG Pulse Audio',
      description: 'Classic handheld pulse sweeps, cartridge chime, and pocket RPG fanfare.',
      timbre: 'Dual-pulse duty-cycle handheld waves.',
      cuesSummary: 'A-Button Pip · Boot Ding · Level Up',
    },
    iconPack: {
      id: 'handheld-dotmatrix',
      name: 'Dot-Matrix Icons',
      styleLabel: 'DMG Matrix',
      description: 'Chunky cartridge emblems and dot-matrix handheld glyphs.',
      strokeWidth: 2,
      containerShape: 'pixel',
    },
    hapticPack: {
      id: 'dmg-rumble',
      name: 'Cartridge Rumble',
      feel: 'Chunky Rumble Pak',
      description: 'Measured handheld cartridge rumble bursts.',
      signaturePattern: [12, 20, 14, 20, 22],
    },
    visualFx: {
      surfaceTexture: 'Dot-Matrix Phosphor LCD',
      hudTag: 'DMG // LCD',
      ambientMood: 'Olive Phosphor Glow',
    },
  },
  'retro-synthwave': {
    id: 'retro-synthwave',
    name: 'CRT Synthwave',
    category: 'retro-gaming',
    personality: '16-bit neon CRT arcade deck with FM synth chords and scanline depth.',
    atmosphere: 'Retro Gaming · 16-Bit CRT',
    bestSuitedFor: 'Night preboard sessions, deep focus blocks, and high-tempo reviews.',
    mode: 'dark',
    badge: '16-BIT',
    palette: {
      primary: '#fb7185',
      secondary: '#38bdf8',
      background: '#12071d',
      surface: '#1c0c2d',
      surfaceSubtle: '#291340',
      surfaceMuted: '#160924',
      border: '#4c2173',
      borderSubtle: '#682e9c',
      textPrimary: '#fdf2f8',
      textSecondary: '#e4b4d7',
      textMuted: '#a775a2',
      accent: '#fb7185',
      accentHover: '#f43f5e',
      accentGlow: 'rgba(251, 113, 133, 0.34)',
      accentRgb: '251, 113, 133',
      secondaryRgb: '56, 189, 248',
      success: '#34d399',
      warning: '#fbbf24',
      error: '#ef4444',
      chartColors: ['#fb7185', '#38bdf8', '#c084fc', '#fbbf24', '#34d399'],
    },
    soundPack: {
      id: 'fm-synth-16bit-pack',
      name: '16-Bit FM Synth',
      description: '16-bit FM synth stabs, turbo-boost sweeps, and neon victory chords.',
      timbre: 'Rich 16-bit FM sawtooth & neon bell pads.',
      cuesSummary: 'FM Stab · Turbo Sweep · Stage Clear',
    },
    iconPack: {
      id: 'crt-vector',
      name: '16-Bit Vector HUD',
      styleLabel: 'CRT Vector',
      description: 'Crisp vector arcade reticles and neon cartridge sigils.',
      strokeWidth: 2,
      containerShape: 'angular',
    },
    hapticPack: {
      id: 'arcade-stick',
      name: 'Arcade Stick Snap',
      feel: 'Punchy Cabinet Trigger',
      description: 'Fast micro-switch arcade button cadence.',
      signaturePattern: [13, 15, 13, 18, 26],
    },
    visualFx: {
      surfaceTexture: '16-Bit CRT Scanlines + Neon Frame',
      hudTag: 'OUTRUN // 16',
      ambientMood: 'Neon Coral & Midnight Plum',
    },
  },
};

export const THEME_LIST: PersonalityThemeDefinition[] = Object.values(PERSONALITY_THEMES);

export const SOLO_LEVELING_THEMES: PersonalityThemeDefinition[] = THEME_LIST.filter(
  (t) => t.category === 'solo-leveling'
);

export const RETRO_GAMING_THEMES: PersonalityThemeDefinition[] = THEME_LIST.filter(
  (t) => t.category === 'retro-gaming'
);

export const ORIGINAL_THEMES: PersonalityThemeDefinition[] = THEME_LIST.filter(
  (t) => t.category === 'original'
);

/**
 * Normalizes any theme string to a valid PersonalityThemeId.
 */
export function resolveThemeId(theme?: string | null): PersonalityThemeId {
  if (
    theme === 'light' ||
    theme === 'dark' ||
    theme === 'system-blue' ||
    theme === 'shadow-monarch' ||
    theme === 'red-gate' ||
    theme === 'retro-arcade' ||
    theme === 'retro-gameboy' ||
    theme === 'retro-synthwave'
  ) {
    return theme;
  }
  return 'dark';
}

/**
 * Checks if the active theme is light mode.
 */
export function isLightTheme(theme?: string | null): boolean {
  return resolveThemeId(theme) === 'light';
}

/**
 * Checks if the active theme belongs to the Solo Leveling Theme Pack.
 */
export function isSoloLevelingTheme(theme?: string | null): boolean {
  const id = resolveThemeId(theme);
  return id === 'system-blue' || id === 'shadow-monarch' || id === 'red-gate';
}

/**
 * Checks if the active theme belongs to the Retro Gaming Theme Pack.
 */
export function isRetroGamingTheme(theme?: string | null): boolean {
  const id = resolveThemeId(theme);
  return id === 'retro-arcade' || id === 'retro-gameboy' || id === 'retro-synthwave';
}

/**
 * Legacy night theme helper - preserved for compatibility.
 */
export function isNightTheme(_theme?: string | null): boolean {
  return false;
}

/**
 * Maps a SoundEvent to its corresponding HapticEvent intensity category.
 */
export function soundEventToHapticEvent(event: string): HapticEvent {
  switch (event) {
    case 'button_click':
      return 'tap';
    case 'session_start':
    case 'mock_start':
    case 'session_resume':
      return 'start';
    case 'session_pause':
    case 'data_transfer':
      return 'toggle';
    case 'session_complete':
    case 'task_complete':
    case 'topic_complete':
    case 'revision_complete':
    case 'mock_submit':
    case 'mock_complete':
      return 'success';
    case 'goal_reached':
    case 'streak_milestone':
    case 'mana_level_up':
      return 'milestone';
    case 'mock_low_time':
      return 'warning';
    case 'error_action':
      return 'error';
    default:
      return 'tap';
  }
}
