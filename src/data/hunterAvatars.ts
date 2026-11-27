import { HunterRankId } from '../types';
import type { AscensionMetrics } from './ascensionData';

export interface HunterAvatarDef {
  id: string;
  rankId: HunterRankId;
  slot: 1 | 2 | 3;
  name: string;
  monarchClass: string;
  lore: string;
  auraPrimary: string;
  auraSecondary: string;
  minRpRequired: number;
}

export const RANK_ORDER: HunterRankId[] = ['E', 'D', 'C', 'B', 'A', 'S', 'NATIONAL'];

export function getRankIndex(rankId: HunterRankId): number {
  const idx = RANK_ORDER.indexOf(rankId);
  return idx >= 0 ? idx : 0;
}

export const HUNTER_AVATARS: HunterAvatarDef[] = [
  // =========================================================================
  // E-RANK (0–299 RP) — First Awakening
  // =========================================================================
  {
    id: 'E-1',
    rankId: 'E',
    slot: 1,
    name: 'Bandaged Novice',
    monarchClass: 'E-Rank Survivor',
    lore: 'Armed with a chipped steel blade and unyielding resolve after surviving the Double Dungeon.',
    auraPrimary: '#94a3b8',
    auraSecondary: '#38bdf8',
    minRpRequired: 0,
  },
  {
    id: 'E-2',
    rankId: 'E',
    slot: 2,
    name: 'Dungeon Torchbearer',
    monarchClass: 'Gate Scout',
    lore: 'Reads cracks in the dark cavern floor before the first mana surge strikes.',
    auraPrimary: '#64748b',
    auraSecondary: '#fbbf24',
    minRpRequired: 0,
  },
  {
    id: 'E-3',
    rankId: 'E',
    slot: 3,
    name: 'Player Reawakened',
    monarchClass: 'System Initiate',
    lore: 'First heard the translucent blue System chimes echo across an empty review desk.',
    auraPrimary: '#475569',
    auraSecondary: '#60a5fa',
    minRpRequired: 0,
  },

  // =========================================================================
  // D-RANK (300–799 RP) — Formula Builder
  // =========================================================================
  {
    id: 'D-1',
    rankId: 'D',
    slot: 1,
    name: "Kasaka's Fang",
    monarchClass: 'Venom Blade Striker',
    lore: 'Wields the serrated blue serpent dagger forged from the swamp dungeon boss.',
    auraPrimary: '#10b981',
    auraSecondary: '#34d399',
    minRpRequired: 300,
  },
  {
    id: 'D-2',
    rankId: 'D',
    slot: 2,
    name: 'Mana Circuit Scout',
    monarchClass: 'Surveyor Sentinel',
    lore: 'Projects hexagonal targeting sigils to lock onto formula traps in seconds.',
    auraPrimary: '#059669',
    auraSecondary: '#2dd4bf',
    minRpRequired: 300,
  },
  {
    id: 'D-3',
    rankId: 'D',
    slot: 3,
    name: 'Emerald Vanguard',
    monarchClass: 'Solo Raider',
    lore: 'Stepped past squad dependency to clear solo instant dungeons under strict timers.',
    auraPrimary: '#10b981',
    auraSecondary: '#a7f3d0',
    minRpRequired: 300,
  },

  // =========================================================================
  // C-RANK (800–1,499 RP) — Site Field Striker
  // =========================================================================
  {
    id: 'C-1',
    rankId: 'C',
    slot: 1,
    name: 'Cobalt Shadow Assassin',
    monarchClass: 'Midnight Duelist',
    lore: 'Moves through high-collar shadows with piercing cyan eyes locked on zero errors.',
    auraPrimary: '#0ea5e9',
    auraSecondary: '#38bdf8',
    minRpRequired: 800,
  },
  {
    id: 'C-2',
    rankId: 'C',
    slot: 2,
    name: 'Arcane Geodesic Mage',
    monarchClass: 'Orbital Tactician',
    lore: 'Commands twin cerulean mana rings calibrating trigonometry, surveying, and stresses.',
    auraPrimary: '#0284c7',
    auraSecondary: '#7dd3fc',
    minRpRequired: 800,
  },
  {
    id: 'C-3',
    rankId: 'C',
    slot: 3,
    name: 'Azure Gate Templar',
    monarchClass: 'Field Commander',
    lore: 'Holds broken dungeon gates steady with dual winged energy shields.',
    auraPrimary: '#2563eb',
    auraSecondary: '#60a5fa',
    minRpRequired: 800,
  },

  // =========================================================================
  // B-RANK (1,500–2,499 RP) — Code Vanguard
  // =========================================================================
  {
    id: 'B-1',
    rankId: 'B',
    slot: 1,
    name: 'Violet Arcane Knight',
    monarchClass: 'Code Vanguard',
    lore: 'Armored in amethyst mana plating forged from hundreds of NSCP & hydraulic drills.',
    auraPrimary: '#8b5cf6',
    auraSecondary: '#c4b5fd',
    minRpRequired: 1500,
  },
  {
    id: 'B-2',
    rankId: 'B',
    slot: 2,
    name: "Baruka's Frostblade",
    monarchClass: 'Ice Elf Slayer',
    lore: 'Crossed twin violet tanto blades that shatter Red Gate blizzard illusions.',
    auraPrimary: '#7c3aed',
    auraSecondary: '#a78bfa',
    minRpRequired: 1500,
  },
  {
    id: 'B-3',
    rankId: 'B',
    slot: 3,
    name: 'Shadow Extractionist',
    monarchClass: 'Necromancer Initiate',
    lore: 'Draws faint obsidian shadow smoke from every solved Problem Ledger entry.',
    auraPrimary: '#6d28d9',
    auraSecondary: '#38bdf8',
    minRpRequired: 1500,
  },

  // =========================================================================
  // A-RANK (2,500–3,699 RP) — Board Contender
  // =========================================================================
  {
    id: 'A-1',
    rankId: 'A',
    slot: 1,
    name: 'Blood-Red Commander Igris',
    monarchClass: 'Crimson Marshal',
    lore: 'Towering plumed crimson helm guarding the throne room—unmatched swordsmanship & discipline.',
    auraPrimary: '#ef4444',
    auraSecondary: '#fb923c',
    minRpRequired: 2500,
  },
  {
    id: 'A-2',
    rankId: 'A',
    slot: 2,
    name: 'Solar Guildmaster',
    monarchClass: 'Flare Greatsword',
    lore: 'Crowned in amber fire, blazing through multi-subject 4-hour mock exam marathons.',
    auraPrimary: '#f97316',
    auraSecondary: '#fbbf24',
    minRpRequired: 2500,
  },
  {
    id: 'A-3',
    rankId: 'A',
    slot: 3,
    name: 'Red Gate Warlord',
    monarchClass: 'Abyssal Breaker',
    lore: 'Obsidian visor glowing ember-gold inside locked dimensional exams with no retreat.',
    auraPrimary: '#ea580c',
    auraSecondary: '#f43f5e',
    minRpRequired: 2500,
  },

  // =========================================================================
  // S-RANK (3,700–5,199 RP + 60% Tri-Area Balance Seal) — Sovereign
  // =========================================================================
  {
    id: 'S-1',
    rankId: 'S',
    slot: 1,
    name: 'Shadow General Tank',
    monarchClass: 'Imperial Shield Sovereign',
    lore: 'Horned gold-and-obsidian general whose tri-area equilibrium resists any PRC curveball.',
    auraPrimary: '#f59e0b',
    auraSecondary: '#fde68a',
    minRpRequired: 3700,
  },
  {
    id: 'S-2',
    rankId: 'S',
    slot: 2,
    name: 'Radiant Valkyrie Sovereign',
    monarchClass: 'Celestial Blade',
    lore: 'Twin golden seraphic blades hovering behind a stoic sovereign helm.',
    auraPrimary: '#eab308',
    auraSecondary: '#fef08a',
    minRpRequired: 3700,
  },
  {
    id: 'S-3',
    rankId: 'S',
    slot: 3,
    name: 'Golden Architect',
    monarchClass: 'Ruler of Equilibrium',
    lore: 'Commands the sacred astrolabe keeping MSTE, PSAD, and HPGE in perfect symmetry.',
    auraPrimary: '#d97706',
    auraSecondary: '#38bdf8',
    minRpRequired: 3700,
  },

  // =========================================================================
  // NATIONAL LEVEL (5,200–6,330 RP + 90% Topnotcher Seal) — Monarch
  // =========================================================================
  {
    id: 'NATIONAL-1',
    rankId: 'NATIONAL',
    slot: 1,
    name: 'Shadow Monarch "ARISE"',
    monarchClass: 'Sovereign of Shadows',
    lore: 'Twin luminous violet-crimson eyes piercing through abyssal shadow flames and the Monarch Crown.',
    auraPrimary: '#8b5cf6',
    auraSecondary: '#38bdf8',
    minRpRequired: 5200,
  },
  {
    id: 'NATIONAL-2',
    rankId: 'NATIONAL',
    slot: 2,
    name: 'Marshal Ant King Beru',
    monarchClass: 'Jeju Shadow Marshal',
    lore: 'Razor insectoid crest pulsing with crimson-violet sovereign aura at impossible answering speed.',
    auraPrimary: '#f43f5e',
    auraSecondary: '#a855f7',
    minRpRequired: 5200,
  },
  {
    id: 'NATIONAL-3',
    rankId: 'NATIONAL',
    slot: 3,
    name: 'Kamish Dragon Monarch',
    monarchClass: 'National Calamity',
    lore: 'Ancient crimson-gold dragon horns crowned with twin celestial runes at topnotcher altitude.',
    auraPrimary: '#f43f5e',
    auraSecondary: '#fbbf24',
    minRpRequired: 5200,
  },
];

export const HUNTER_AVATAR_MAP: Record<string, HunterAvatarDef> = Object.fromEntries(
  HUNTER_AVATARS.map((a) => [a.id, a])
);

export function getAvatarsByRank(rankId: HunterRankId): HunterAvatarDef[] {
  return HUNTER_AVATARS.filter((a) => a.rankId === rankId);
}

/**
 * An avatar unlocks once the player reaches that rank's RP threshold
 * AND satisfies any rank advancement seal (or rank index <= effectiveRank).
 */
export function isAvatarUnlocked(
  avatar: HunterAvatarDef,
  metrics: Pick<AscensionMetrics, 'effectiveRank' | 'totalRp'>
): boolean {
  const effectiveIdx = getRankIndex(metrics.effectiveRank.id);
  const avatarIdx = getRankIndex(avatar.rankId);
  return effectiveIdx >= avatarIdx && metrics.totalRp >= avatar.minRpRequired;
}

/**
 * Resolves the active avatar to render:
 * - If user explicitly equipped an unlocked avatarId, use it.
 * - Otherwise fallback cleanly to Slot 1 of the player's current effective rank.
 */
export function resolveEquippedAvatar(
  equippedAvatarId: string | undefined | null,
  metrics: Pick<AscensionMetrics, 'effectiveRank' | 'totalRp'>
): HunterAvatarDef {
  if (equippedAvatarId && HUNTER_AVATAR_MAP[equippedAvatarId]) {
    const candidate = HUNTER_AVATAR_MAP[equippedAvatarId];
    if (isAvatarUnlocked(candidate, metrics)) {
      return candidate;
    }
  }
  const flagship = HUNTER_AVATARS.find(
    (a) => a.rankId === metrics.effectiveRank.id && a.slot === 1
  );
  return flagship || HUNTER_AVATARS[0];
}
