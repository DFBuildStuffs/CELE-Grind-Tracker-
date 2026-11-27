import React, { useId } from 'react';

interface HunterAvatarArtProps {
  avatarId: string;
  className?: string;
}

/**
 * 21 distinct, multi-layered Solo Leveling-inspired vector illustrations
 * (3 avatars per rank across E, D, C, B, A, S, and NATIONAL).
 * Gradient IDs are scoped via useId() so all 21 can render simultaneously without collisions.
 */
export const HunterAvatarArt: React.FC<HunterAvatarArtProps> = ({
  avatarId,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const g1 = `g1-${uid}`;
  const g2 = `g2-${uid}`;
  const g3 = `g3-${uid}`;

  switch (avatarId) {
    // =========================================================================
    // E-RANK AVATARS (E-1, E-2, E-3)
    // =========================================================================
    case 'E-1': // Bandaged Novice — Chipped Dagger & Awakening Spark
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          {/* Novice hooded silhouette */}
          <path d="M16 56 C16 42 22 36 32 36 C42 36 48 42 48 56 Z" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <path d="M21 26 C21 15 43 15 43 26 L40 37 L24 37 Z" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
          {/* Bandaged cheek wrap */}
          <path d="M23 28 L41 25 L40 31 L24 33 Z" fill="#cbd5e1" fillOpacity="0.85" />
          {/* Sharp awakening eyes */}
          <path d="M25 22 L30 23.5 L26 24.5 Z" fill="#38bdf8" />
          <path d="M39 22 L34 23.5 L38 24.5 Z" fill="#38bdf8" />
          {/* Novice steel dagger across chest */}
          <path d="M44 14 L49 11 L39 39 L35 37 Z" fill={`url(#${g1})`} stroke="#f8fafc" strokeWidth="0.8" />
          <path d="M32 35 L42 41" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 40 L32 47" stroke="#475569" strokeWidth="2.6" strokeLinecap="round" />
          {/* Faint awakening mana spark */}
          <circle cx="48" cy="13" r="4" fill={`url(#${g2})`} />
        </svg>
      );

    case 'E-2': // Dungeon Torchbearer — Lantern & Broken Gate Compass
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={g1} cx="50%" cy="45%" r="50%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Torch glow halo */}
          <circle cx="32" cy="28" r="21" fill={`url(#${g1})`} />
          {/* Cavern archway */}
          <path d="M12 54 V28 C12 15 52 15 52 28 V54" fill="none" stroke="#64748b" strokeWidth="2.5" strokeDasharray="5 3" />
          {/* Suspended iron dungeon lantern */}
          <line x1="32" y1="10" x2="32" y2="18" stroke="#94a3b8" strokeWidth="2" />
          <polygon points="24,18 40,18 43,24 21,24" fill="#334155" stroke="#cbd5e1" strokeWidth="1.3" />
          <polygon points="23,24 41,24 38,41 26,41" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          {/* Bright inner flame */}
          <path d="M32 25 C36 29 36 36 32 39 C28 36 28 29 32 25 Z" fill="#fbbf24" />
          <path d="M32 29 C34 32 34 36 32 38 C30 36 30 32 32 29 Z" fill="#fef3c7" />
          {/* Base plate */}
          <rect x="24" y="41" width="16" height="4" rx="1.5" fill="#475569" stroke="#cbd5e1" strokeWidth="1" />
          {/* Subtle rune ring */}
          <polygon points="32,48 42,53 32,57 22,53" fill="#475569" fillOpacity="0.45" stroke="#94a3b8" strokeWidth="1.2" />
        </svg>
      );

    case 'E-3': // Player Reawakened — Translucent Blue System Window Silhouette
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          {/* Floating Solo Leveling System Window */}
          <rect x="12" y="13" width="40" height="38" rx="3" fill={`url(#${g1})`} stroke="#38bdf8" strokeWidth="1.5" />
          {/* Corner System brackets */}
          <path d="M10 19 V11 H18 M46 11 H54 V19 M10 45 V53 H18 M46 53 H54 V45" fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="square" />
          {/* Exclamation awakening prompt crest */}
          <circle cx="32" cy="24" r="7" fill="none" stroke="#bae6fd" strokeWidth="1.6" />
          <line x1="32" y1="20" x2="32" y2="25" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="28" r="1.2" fill="#e0f2fe" />
          {/* System telemetry bars */}
          <line x1="18" y1="36" x2="46" y2="36" stroke="#38bdf8" strokeWidth="1.8" strokeOpacity="0.8" />
          <line x1="18" y1="41" x2="39" y2="41" stroke="#7dd3fc" strokeWidth="1.6" strokeOpacity="0.65" />
          <line x1="18" y1="46" x2="32" y2="46" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.5" />
        </svg>
      );

    // =========================================================================
    // D-RANK AVATARS (D-1, D-2, D-3)
    // =========================================================================
    case 'D-1': // Kasaka's Venom Striker — Curved Serpent Dagger
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6ee7b7" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#065f46" />
            </linearGradient>
          </defs>
          {/* Venom aura droplets */}
          <circle cx="19" cy="20" r="2" fill="#34d399" fillOpacity="0.8" />
          <circle cx="48" cy="34" r="1.8" fill="#6ee7b7" fillOpacity="0.85" />
          <circle cx="24" cy="46" r="1.6" fill="#10b981" fillOpacity="0.7" />
          {/* Curved Kasaka blade */}
          <path
            d="M46 10 C32 14 23 23 24 38 L32 40 C34 29 39 20 49 12 Z"
            fill={`url(#${g1})`}
            stroke="#a7f3d0"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Serrated venom teeth */}
          <path d="M27 25 L23 27 L25 31 L22 33" fill="none" stroke="#6ee7b7" strokeWidth="1.5" />
          {/* Hilt & serpent eye pommel */}
          <path d="M20 37 L36 42" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M20 37 L36 42" stroke="#34d399" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M26 40 L21 53" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
          <circle cx="20" cy="54" r="2.6" fill="#34d399" stroke="#ecfdf5" strokeWidth="1" />
        </svg>
      );

    case 'D-2': // Mana Circuit Scout — Hexagonal Target Visor
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <polygon points="32,8 53,20 53,44 32,56 11,44 11,20" fill="#042f2e" fillOpacity="0.65" stroke={`url(#${g1})`} strokeWidth="2.2" />
          <polygon points="32,15 47,23.5 47,40.5 32,49 17,40.5 17,23.5" fill="none" stroke="#5eead4" strokeWidth="1.1" strokeDasharray="4 3" />
          {/* Targeting crosshairs */}
          <line x1="32" y1="12" x2="32" y2="22" stroke="#6ee7b7" strokeWidth="1.6" />
          <line x1="32" y1="42" x2="32" y2="52" stroke="#6ee7b7" strokeWidth="1.6" />
          <line x1="14" y1="32" x2="23" y2="32" stroke="#6ee7b7" strokeWidth="1.6" />
          <line x1="41" y1="32" x2="50" y2="32" stroke="#6ee7b7" strokeWidth="1.6" />
          {/* Glowing hunter visor */}
          <path d="M21 30 L32 27 L43 30 L39 36 L32 34 L25 36 Z" fill="#10b981" fillOpacity="0.35" stroke="#6ee7b7" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="2.5" fill="#ccfbf1" />
        </svg>
      );

    case 'D-3': // Emerald Vanguard — Hooded Raider & Twin Kinetic Rings
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="23" fill="none" stroke="#10b981" strokeWidth="1.3" strokeDasharray="9 5" opacity="0.65" />
          {/* Vanguard cape & hood */}
          <path d="M14 55 C16 40 24 35 32 35 C40 35 48 40 50 55 Z" fill="#064e3b" stroke="#34d399" strokeWidth="1.5" />
          <path d="M32 12 L44 24 L39 36 L25 36 L20 24 Z" fill="#022c22" stroke="#6ee7b7" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Glowing emerald eyes */}
          <path d="M25 25 L30 27 L26 28.5 Z" fill="#a7f3d0" />
          <path d="M39 25 L34 27 L38 28.5 Z" fill="#a7f3d0" />
          {/* Chest diamond emblem */}
          <polygon points="32,39 37,46 32,53 27,46" fill="#10b981" stroke="#d1fae5" strokeWidth="1.2" />
        </svg>
      );

    // =========================================================================
    // C-RANK AVATARS (C-1, C-2, C-3)
    // =========================================================================
    case 'C-1': // Cobalt Shadow Assassin — High Collar & Glowing Cyan Eyes
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          {/* Midnight assassin silhouette */}
          <path d="M14 56 L19 36 L32 42 L45 36 L50 56 Z" fill="#0c192c" stroke="#38bdf8" strokeWidth="1.5" />
          {/* High collar */}
          <path d="M18 39 L22 25 L32 33 L42 25 L46 39 L32 44 Z" fill="#091526" stroke="#7dd3fc" strokeWidth="1.4" />
          {/* Shadowed hair & face */}
          <path d="M22 26 C22 14 42 14 42 26 L39 34 L25 34 Z" fill="#06101f" />
          <path d="M20 24 L25 14 L31 19 L36 12 L42 20 L45 25 L40 22 L33 19 L27 22 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1" />
          {/* Intense glowing cyan Jinwoo assassin eyes */}
          <path d="M25 25 L30.5 26.8 L26.5 28 Z" fill="#38bdf8" />
          <path d="M39 25 L33.5 26.8 L37.5 28 Z" fill="#38bdf8" />
          {/* Vertical light streaks */}
          <line x1="27" y1="27" x2="22" y2="33" stroke="#7dd3fc" strokeWidth="1.2" strokeOpacity="0.7" />
          <line x1="37" y1="27" x2="42" y2="33" stroke="#7dd3fc" strokeWidth="1.2" strokeOpacity="0.7" />
          <polygon points="32,44 35,50 32,56 29,50" fill={`url(#${g1})`} stroke="#bae6fd" strokeWidth="1" />
        </svg>
      );

    case 'C-2': // Arcane Geodesic Mage — Cerulean Magic Circle & Polyhedron
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="23" fill="none" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="18" fill="none" stroke="#7dd3fc" strokeWidth="1" strokeDasharray="4 4" />
          {/* 6-pointed arcane star */}
          <polygon points="32,11 49,42 15,42" fill="#0ea5e9" fillOpacity="0.16" stroke="#38bdf8" strokeWidth="1.4" />
          <polygon points="32,53 49,22 15,22" fill="#0ea5e9" fillOpacity="0.16" stroke="#7dd3fc" strokeWidth="1.4" />
          {/* Core levitating crystal */}
          <polygon points="32,21 40,32 32,43 24,32" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.6" />
          <line x1="32" y1="21" x2="32" y2="43" stroke="#bae6fd" strokeWidth="1.2" />
          <line x1="24" y1="32" x2="40" y2="32" stroke="#bae6fd" strokeWidth="1.2" />
        </svg>
      );

    case 'C-3': // Azure Gate Templar — Winged Mana Shield
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
          </defs>
          {/* Twin energy wings */}
          <path d="M22 28 L8 18 L12 31 L20 35 Z" fill="#38bdf8" fillOpacity="0.35" stroke="#7dd3fc" strokeWidth="1.2" />
          <path d="M42 28 L56 18 L52 31 L44 35 Z" fill="#38bdf8" fillOpacity="0.35" stroke="#7dd3fc" strokeWidth="1.2" />
          {/* Central Templar shield */}
          <path d="M32 12 L47 19 V34 C47 45 39 51 32 55 C25 51 17 45 17 34 V19 Z" fill="#0f172a" stroke={`url(#${g1})`} strokeWidth="2.4" />
          <path d="M32 18 L41 23 V33 C41 40 36 45 32 48 C28 45 23 40 23 33 V23 Z" fill="#1e3a8a" fillOpacity="0.55" stroke="#93c5fd" strokeWidth="1.2" />
          {/* Shield cross */}
          <line x1="32" y1="22" x2="32" y2="44" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="25" y1="30" x2="39" y2="30" stroke="#e0f2fe" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // =========================================================================
    // B-RANK AVATARS (B-1, B-2, B-3)
    // =========================================================================
    case 'B-1': // Violet Arcane Knight — Amethyst Armored Helm
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="100%" stopColor="#6d28d9" />
            </linearGradient>
          </defs>
          {/* Knight shoulder pauldrons */}
          <path d="M12 55 L18 40 L32 45 L46 40 L52 55 Z" fill="#1e1b4b" stroke="#8b5cf6" strokeWidth="1.6" />
          {/* Armored helm */}
          <path d="M32 9 L44 20 L42 39 L32 45 L22 39 L20 20 Z" fill="#171033" stroke={`url(#${g1})`} strokeWidth="2" strokeLinejoin="round" />
          {/* Crown horn fins */}
          <path d="M21 23 L14 14 L25 18" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="1.2" />
          <path d="M43 23 L50 14 L39 18" fill="#5b21b6" stroke="#c4b5fd" strokeWidth="1.2" />
          {/* Glowing amethyst visor slit */}
          <path d="M24 27 L32 30 L40 27 L37 31 L32 33 L27 31 Z" fill="#c4b5fd" />
          <line x1="32" y1="34" x2="32" y2="43" stroke="#8b5cf6" strokeWidth="1.6" />
        </svg>
      );

    case 'B-2': // Baruka's Frostblade — Crossed Crystalline Tanto Blades
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e9d5ff" />
              <stop offset="55%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>
          </defs>
          {/* Ice crystal ring */}
          <polygon points="32,10 47,20 47,44 32,54 17,44 17,20" fill="none" stroke="#8b5cf6" strokeWidth="1.2" strokeDasharray="6 4" />
          {/* Left-to-right Frostblade */}
          <path d="M13 15 L18 12 L46 43 L42 46 Z" fill={`url(#${g1})`} stroke="#f5f3ff" strokeWidth="1" />
          <path d="M40 43 L48 37" stroke="#c4b5fd" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M45 43 L51 50" stroke="#3b0764" strokeWidth="3.5" strokeLinecap="round" />
          {/* Right-to-left Frostblade */}
          <path d="M51 15 L46 12 L18 43 L22 46 Z" fill={`url(#${g1})`} stroke="#f5f3ff" strokeWidth="1" />
          <path d="M24 43 L16 37" stroke="#c4b5fd" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M19 43 L13 50" stroke="#3b0764" strokeWidth="3.5" strokeLinecap="round" />
          {/* Central shard gem */}
          <polygon points="32,23 37,30 32,37 27,30" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.4" />
        </svg>
      );

    case 'B-3': // Shadow Extractionist — Obsidian Wisp & Violet Sparks
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Swirl of purple/blue shadow mist */}
          <path d="M16 48 C10 34 18 17 32 13 C46 17 54 34 48 48 C42 40 38 45 32 52 C26 45 22 40 16 48 Z" fill="#1e103c" stroke="#8b5cf6" strokeWidth="1.8" />
          {/* Rising shadow flames */}
          <path d="M25 23 C22 14 29 9 32 16 C35 9 42 14 39 23" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.2" />
          {/* Glowing extraction eyes */}
          <path d="M24 29 L30 31.5 L25 33 Z" fill="#38bdf8" />
          <path d="M40 29 L34 31.5 L39 33 Z" fill="#38bdf8" />
          {/* Orbiting shadow sparks */}
          <circle cx="17" cy="24" r="2.2" fill="#c4b5fd" />
          <circle cx="47" cy="22" r="2.2" fill="#38bdf8" />
          <circle cx="32" cy="44" r="3" fill="#8b5cf6" stroke="#e9d5ff" strokeWidth="1.1" />
        </svg>
      );

    // =========================================================================
    // A-RANK AVATARS (A-1, A-2, A-3)
    // =========================================================================
    case 'A-1': // Blood-Red Commander Igris — Plumed Crimson Knight Helm
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#991b1b" />
            </linearGradient>
            <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          {/* Flowing Crimson Hair Plume (Igris signature!) */}
          <path
            d="M32 10 C42 6 52 12 52 24 C52 33 47 40 42 46 C44 35 45 25 38 18 Z"
            fill={`url(#${g1})`}
            stroke="#fda4af"
            strokeWidth="1.1"
          />
          <path d="M32 10 C22 8 15 16 16 26 C18 20 24 16 30 16 Z" fill="#be123c" />
          {/* Pauldrons */}
          <path d="M12 56 L19 42 L32 47 L45 42 L52 56 Z" fill="#18181b" stroke="#fb923c" strokeWidth="1.6" />
          {/* Sharp Knight Helm */}
          <path
            d="M32 14 L42 23 L39 42 L32 47 L25 42 L22 23 Z"
            fill="#0f172a"
            stroke={`url(#${g2})`}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* T-visor grille & glowing crimson/orange eyes */}
          <path d="M25 27 L31 29 L26 30 Z" fill="#fb7185" />
          <path d="M39 27 L33 29 L38 30 Z" fill="#fb7185" />
          <line x1="32" y1="20" x2="32" y2="44" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="27" y1="36" x2="37" y2="36" stroke="#64748b" strokeWidth="1.2" />
          <line x1="28" y1="39" x2="36" y2="39" stroke="#64748b" strokeWidth="1.2" />
        </svg>
      );

    case 'A-2': // Solar Guildmaster — Blazing Flame Crown & Greatsword
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ea580c" />
              <stop offset="60%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
          {/* Radiant Flame Backdrop */}
          <path
            d="M32 8 C37 16 44 19 42 29 C46 26 49 30 47 37 C45 46 39 51 32 53 C25 51 19 46 17 37 C15 30 18 26 22 29 C20 19 27 16 32 8 Z"
            fill={`url(#${g1})`}
            fillOpacity="0.32"
            stroke="#fb923c"
            strokeWidth="1.6"
          />
          {/* Greatsword vertical centerpiece */}
          <polygon points="32,12 36,20 35,43 29,43 28,20" fill="#fed7aa" stroke="#ea580c" strokeWidth="1.2" />
          <path d="M22 43 L42 43" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="32" y1="44" x2="32" y2="54" stroke="#9a3412" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="32" cy="54" r="2.8" fill="#fbbf24" />
        </svg>
      );

    case 'A-3': // Red Gate Warlord — Horned Abyssal Mask
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Jagged dimensional gate fissure */}
          <polygon points="32,7 48,18 52,38 32,56 12,38 16,18" fill="#2b0907" stroke="#f97316" strokeWidth="1.8" />
          {/* Curved warlord horns */}
          <path d="M22 23 C14 17 13 10 19 8 C19 13 22 17 26 19 Z" fill="#ea580c" stroke="#fdba74" strokeWidth="1" />
          <path d="M42 23 C50 17 51 10 45 8 C45 13 42 17 38 19 Z" fill="#ea580c" stroke="#fdba74" strokeWidth="1" />
          {/* Armored visor mask */}
          <path d="M22 22 L42 22 L40 41 L32 48 L24 41 Z" fill="#180a08" stroke="#fb923c" strokeWidth="1.6" />
          {/* Ember eyes */}
          <path d="M24 29 L30 31.5 L25 33 Z" fill="#fbbf24" />
          <path d="M40 29 L34 31.5 L39 33 Z" fill="#fbbf24" />
          <path d="M28 40 L32 37 L36 40 L32 44 Z" fill="#f43f5e" />
        </svg>
      );

    // =========================================================================
    // S-RANK AVATARS (S-1, S-2, S-3)
    // =========================================================================
    case 'S-1': // Shadow General Tank — Horned Gold & Shadow Sovereign Shield
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          {/* Massive armored shoulders */}
          <path d="M9 56 L17 37 L32 43 L47 37 L55 56 Z" fill="#18120a" stroke={`url(#${g1})`} strokeWidth="2" />
          {/* Twin imperial horns */}
          <path d="M21 25 C12 20 10 11 16 7 C17 13 20 17 25 20 Z" fill={`url(#${g1})`} />
          <path d="M43 25 C52 20 54 11 48 7 C47 13 44 17 39 20 Z" fill={`url(#${g1})`} />
          {/* Sovereign shadow helm */}
          <path d="M22 20 L32 14 L42 20 L40 40 L32 45 L24 40 Z" fill="#09090b" stroke="#fbbf24" strokeWidth="1.8" />
          {/* Piercing S-Rank golden eyes */}
          <path d="M24 27 L30.5 29.5 L25 31 Z" fill="#fde047" />
          <path d="M40 27 L33.5 29.5 L39 31 Z" fill="#fde047" />
          {/* Central gold breastplate core */}
          <polygon points="32,45 37,51 32,57 27,51" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.2" />
        </svg>
      );

    case 'S-2': // Radiant Valkyrie Sovereign — Golden Wings & Sovereign Blade
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          {/* Halo crown */}
          <ellipse cx="32" cy="14" rx="13" ry="4" fill="none" stroke="#fde68a" strokeWidth="1.8" />
          {/* Layered golden wings */}
          <path d="M25 28 L8 15 L11 26 L20 32 L12 37 L23 39 Z" fill={`url(#${g1})`} fillOpacity="0.82" stroke="#fef9c3" strokeWidth="1" />
          <path d="M39 28 L56 15 L53 26 L44 32 L52 37 L41 39 Z" fill={`url(#${g1})`} fillOpacity="0.82" stroke="#fef9c3" strokeWidth="1" />
          {/* Stoic sovereign mask */}
          <path d="M25 22 L32 18 L39 22 L37 39 L32 44 L27 39 Z" fill="#1c1917" stroke="#fbbf24" strokeWidth="1.8" />
          <path d="M27 28 L31 29.5 L28 31 Z" fill="#fef08a" />
          <path d="M37 28 L33 29.5 L36 31 Z" fill="#fef08a" />
          {/* Vertical radiant blade */}
          <polygon points="32,43 35,48 32,57 29,48" fill="#fde68a" stroke="#f59e0b" strokeWidth="1" />
        </svg>
      );

    case 'S-3': // Golden Architect — Sacred Astrolabe & Imperial Crown
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Outer celestial astrolabe rings */}
          <circle cx="32" cy="33" r="22" fill="none" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="32" cy="33" r="16" fill="none" stroke="#fde68a" strokeWidth="1.1" strokeDasharray="5 3" />
          <polygon points="32,11 51,44 13,44" fill="none" stroke="#fbbf24" strokeWidth="1.3" opacity="0.7" />
          {/* Imperial Crown floating center */}
          <path d="M18 39 L20 22 L27 30 L32 17 L37 30 L44 22 L46 39 Z" fill="#f59e0b" fillOpacity="0.35" stroke="#fde68a" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="19" y="41" width="26" height="4.5" rx="2" fill="#fbbf24" />
          <circle cx="32" cy="14" r="2.3" fill="#fef08a" />
          <circle cx="32" cy="33" r="3" fill="#38bdf8" stroke="#fef9c3" strokeWidth="1.1" />
        </svg>
      );

    // =========================================================================
    // NATIONAL LEVEL AVATARS (NATIONAL-1, NATIONAL-2, NATIONAL-3)
    // =========================================================================
    case 'NATIONAL-1': // Shadow Monarch "ARISE" — Sung Jinwoo Crown & Violet-Cyan Eyes
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={g1} cx="50%" cy="48%" r="52%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.6" />
              <stop offset="65%" stopColor="#3b0764" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={g2} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>
          </defs>
          {/* Abyssal shadow mana aura */}
          <circle cx="32" cy="32" r="25" fill={`url(#${g1})`} />
          {/* Black Shadow Monarch floating crown */}
          <path d="M21 18 L24 9 L29 15 L32 6 L35 15 L40 9 L43 18 Z" fill="#09090b" stroke={`url(#${g2})`} strokeWidth="1.5" strokeLinejoin="round" />
          {/* Swirling shadow cloak */}
          <path d="M10 56 C12 40 20 35 32 36 C44 35 52 40 54 56 L44 51 L32 57 L20 51 Z" fill="#05050a" stroke="#7c3aed" strokeWidth="1.5" />
          {/* Dark shadowed visage */}
          <path d="M22 25 C22 17 42 17 42 25 L39 37 L32 41 L25 37 Z" fill="#030306" stroke="#8b5cf6" strokeWidth="1.3" />
          {/* Iconic Jinwoo Luminous Violet-Blue Monarch Eyes + Mana Flame Trails */}
          <path d="M24 27 L30.5 29 L25 30.5 Z" fill="#a78bfa" />
          <path d="M40 27 L33.5 29 L39 30.5 Z" fill="#a78bfa" />
          <path d="M24 28 L16 24 L21 31" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M40 28 L48 24 L43 31" fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeLinecap="round" />
          {/* Shadow soldier spires in background */}
          <path d="M13 44 L15 33 L18 42" fill="#4c1d95" fillOpacity="0.7" />
          <path d="M51 44 L49 33 L46 42" fill="#4c1d95" fillOpacity="0.7" />
        </svg>
      );

    case 'NATIONAL-2': // Marshal Ant King Beru — Chitinous Monarch Crest & Shadow Wings
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fb7185" />
              <stop offset="50%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          {/* Translucent jagged shadow wings */}
          <path d="M24 30 L7 15 L12 31 L22 36 Z" fill="#3b0764" fillOpacity="0.65" stroke="#a855f7" strokeWidth="1.3" />
          <path d="M40 30 L57 15 L52 31 L42 36 Z" fill="#3b0764" fillOpacity="0.65" stroke="#a855f7" strokeWidth="1.3" />
          {/* Jagged Beru crown horn */}
          <path d="M25 18 L28 7 L32 14 L36 7 L39 18 Z" fill="#180826" stroke="#f43f5e" strokeWidth="1.5" />
          {/* Armored insectoid visage */}
          <path d="M21 19 L43 19 L46 31 L39 45 L32 49 L25 45 L18 31 Z" fill="#090512" stroke={`url(#${g1})`} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Razor mandibles */}
          <path d="M25 40 L29 48 L32 43 L35 48 L39 40" fill="none" stroke="#e9d5ff" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Twin fierce crimson-violet eyes */}
          <path d="M22 26 L30 30 L24 32 Z" fill="#f43f5e" />
          <path d="M42 26 L34 30 L40 32 Z" fill="#f43f5e" />
          <circle cx="32" cy="23" r="2" fill="#c084fc" />
        </svg>
      );

    case 'NATIONAL-3': // Kamish Dragon Monarch — Crimson-Gold Dragon Sovereign
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={g1} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#881337" />
            </linearGradient>
            <linearGradient id={g2} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          {/* Celestial dragon halo */}
          <circle cx="32" cy="33" r="23" fill="none" stroke="#fbbf24" strokeWidth="1.4" strokeDasharray="8 4" opacity="0.7" />
          {/* Sweeping dragon horns */}
          <path d="M24 22 C13 18 9 9 14 5 C16 11 21 15 28 17 Z" fill={`url(#${g2})`} stroke="#fef3c7" strokeWidth="1" />
          <path d="M40 22 C51 18 55 9 50 5 C48 11 43 15 36 17 Z" fill={`url(#${g2})`} stroke="#fef3c7" strokeWidth="1" />
          {/* Dragon skull sovereign crest */}
          <path d="M22 20 L32 14 L42 20 L45 33 L32 51 L19 33 Z" fill="#1a060b" stroke={`url(#${g1})`} strokeWidth="2" strokeLinejoin="round" />
          {/* Blazing dragon eyes */}
          <path d="M23 28 L30 31 L24 33 Z" fill="#fbbf24" />
          <path d="M41 28 L34 31 L40 33 Z" fill="#fbbf24" />
          {/* Crown crystal & breath core */}
          <polygon points="32,19 35,25 32,31 29,25" fill="#fb7185" stroke="#fef08a" strokeWidth="1" />
          <polygon points="32,36 37,43 32,50 27,43" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.2" />
        </svg>
      );
  }
};
