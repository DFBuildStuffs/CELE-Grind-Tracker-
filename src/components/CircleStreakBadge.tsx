import React from 'react';
import { StreakMilestoneBadge } from '../data/streakBadges';
import { Lock, Sparkles, Flame } from 'lucide-react';

interface CircleStreakBadgeProps {
  badge: StreakMilestoneBadge;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showLabel?: boolean;
  onClick?: () => void;
  className?: string;
  isLight?: boolean;
}

/**
 * Custom Civil Engineering SVG Medallion Icons for each milestone badge
 */
export const CivilEngineeringBadgeIcon: React.FC<{
  badgeId: string;
  className?: string;
  color?: string;
}> = ({ badgeId, className = 'w-10 h-10', color = '#f59e0b' }) => {
  switch (badgeId) {
    case 'slump_cone':
      // ASTM C143 Concrete Slump Cone & Tamping Rod
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Base plate */}
          <line x1="20" y1="85" x2="80" y2="85" strokeWidth="3.5" />
          {/* Slump Cone (truncated cone) */}
          <polygon points="35,32 65,32 72,85 28,85" fill={color} fillOpacity="0.15" />
          {/* Handle ears on cone */}
          <path d="M26,55 Q21,55 23,65 Q25,75 29,75" strokeWidth="2" />
          <path d="M74,55 Q79,55 77,65 Q75,75 71,75" strokeWidth="2" />
          {/* Slump Subsidence Arrow & Ruler */}
          <line x1="50" y1="18" x2="50" y2="30" strokeWidth="2" strokeDasharray="2,2" />
          <path d="M47,26 L50,30 L53,26" fill={color} />
          {/* Tamping Rod lying diagonally */}
          <line x1="18" y1="28" x2="82" y2="28" strokeWidth="3" stroke={color} />
          <circle cx="50" cy="58" r="4" fill={color} fillOpacity="0.4" />
        </svg>
      );

    case 'theodolite_transit':
      // Total Station / Theodolite on Tripod with Crosshairs
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Tripod legs */}
          <line x1="50" y1="62" x2="25" y2="88" strokeWidth="3" />
          <line x1="50" y1="62" x2="50" y2="88" strokeWidth="3" />
          <line x1="50" y1="62" x2="75" y2="88" strokeWidth="3" />
          {/* Tribrach & leveling base */}
          <rect x="38" y="55" width="24" height="7" rx="2" fill={color} fillOpacity="0.2" />
          {/* Vertical standards */}
          <path d="M42,55 L42,35 L58,35 L58,55" fill={color} fillOpacity="0.1" />
          {/* Telescope barrel */}
          <rect x="28" y="32" width="44" height="10" rx="3" fill={color} fillOpacity="0.3" strokeWidth="2" />
          {/* Eyepiece / Objective lens */}
          <line x1="28" y1="30" x2="28" y2="44" strokeWidth="3" />
          <line x1="72" y1="30" x2="72" y2="44" strokeWidth="3" />
          {/* Surveying Target Reticle / Crosshair in background */}
          <circle cx="50" cy="24" r="10" strokeWidth="1.5" strokeDasharray="3,2" />
          <line x1="50" y1="12" x2="50" y2="36" strokeWidth="1" strokeDasharray="2,2" />
          <line x1="38" y1="24" x2="62" y2="24" strokeWidth="1" strokeDasharray="2,2" />
        </svg>
      );

    case 'rebar_cage':
      // Reinforced Concrete Rebar Cage: Longitudinal Bars & Stirrup Ties
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Outer rectangular stirrup tie with standard 135 deg seismic hooks */}
          <rect x="25" y="25" width="50" height="50" rx="6" fill={color} fillOpacity="0.1" strokeWidth="3" />
          {/* Internal diamond stirrup tie */}
          <polygon points="50,25 75,50 50,75 25,50" strokeWidth="2" strokeDasharray="4,2" />
          {/* 4 Corner Main Longitudinal Rebars (deformed bars) */}
          <circle cx="32" cy="32" r="6" fill={color} />
          <circle cx="68" cy="32" r="6" fill={color} />
          <circle cx="32" cy="68" r="6" fill={color} />
          <circle cx="68" cy="68" r="6" fill={color} />
          {/* 4 Mid-face Rebars */}
          <circle cx="50" cy="32" r="4.5" fill={color} />
          <circle cx="50" cy="68" r="4.5" fill={color} />
          <circle cx="32" cy="50" r="4.5" fill={color} />
          <circle cx="68" cy="50" r="4.5" fill={color} />
          {/* Rebar deformation ribs accent */}
          <line x1="29" y1="32" x2="35" y2="32" stroke="#000" strokeWidth="1.5" />
          <line x1="65" y1="32" x2="71" y2="32" stroke="#000" strokeWidth="1.5" />
          <line x1="29" y1="68" x2="35" y2="68" stroke="#000" strokeWidth="1.5" />
          <line x1="65" y1="68" x2="71" y2="68" stroke="#000" strokeWidth="1.5" />
        </svg>
      );

    case 'curing_cylinder':
      // 21-Day Concrete Curing Cylinder & Compression Testing Platens
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Top Compression Platen */}
          <rect x="24" y="16" width="52" height="8" rx="2" fill={color} fillOpacity="0.3" strokeWidth="2.5" />
          {/* Compression Load Vector Arrows */}
          <path d="M50,8 L50,16 M46,12 L50,16 L54,12" strokeWidth="2.5" />
          {/* Concrete Cylinder (6"x12" standard specimen) */}
          <path
            d="M30,32 L30,68 C30,76 70,76 70,68 L70,32 C70,24 30,24 30,32 Z"
            fill={color}
            fillOpacity="0.15"
            strokeWidth="3"
          />
          {/* Cylinder Top Rim Ellipse */}
          <ellipse cx="50" cy="32" rx="20" ry="6" fill={color} fillOpacity="0.25" strokeWidth="2" />
          {/* Bottom Platen */}
          <rect x="24" y="76" width="52" height="8" rx="2" fill={color} fillOpacity="0.3" strokeWidth="2.5" />
          {/* Upward Support Vector */}
          <path d="M50,92 L50,84 M46,88 L50,84 L54,88" strokeWidth="2.5" />
          {/* fc' Water Bubble Accents */}
          <circle cx="42" cy="50" r="2.5" fill={color} />
          <circle cx="56" cy="58" r="3.5" fill={color} />
          <circle cx="48" cy="62" r="2" fill={color} />
        </svg>
      );

    case 'pratt_truss':
      // Pratt Steel Bridge Truss: Verticals in Compression, Diagonals in Tension
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Bottom chord */}
          <line x1="14" y1="68" x2="86" y2="68" strokeWidth="3.5" />
          {/* Top chord */}
          <line x1="28" y1="36" x2="72" y2="36" strokeWidth="3.5" />
          {/* End posts */}
          <line x1="14" y1="68" x2="28" y2="36" strokeWidth="3" />
          <line x1="86" y1="68" x2="72" y2="36" strokeWidth="3" />
          {/* Vertical struts */}
          <line x1="28" y1="36" x2="28" y2="68" strokeWidth="2.5" />
          <line x1="50" y1="36" x2="50" y2="68" strokeWidth="2.5" />
          <line x1="72" y1="36" x2="72" y2="68" strokeWidth="2.5" />
          {/* Pratt Diagonals slanting toward center */}
          <line x1="28" y1="68" x2="50" y2="36" strokeWidth="2" />
          <line x1="72" y1="68" x2="50" y2="36" strokeWidth="2" />
          {/* Pin Joints (Gusset nodes) */}
          <circle cx="14" cy="68" r="3" fill={color} />
          <circle cx="28" cy="68" r="3" fill={color} />
          <circle cx="50" cy="68" r="3.5" fill={color} />
          <circle cx="72" cy="68" r="3" fill={color} />
          <circle cx="86" cy="68" r="3" fill={color} />
          <circle cx="28" cy="36" r="3" fill={color} />
          <circle cx="50" cy="36" r="3.5" fill={color} />
          <circle cx="72" cy="36" r="3" fill={color} />
          {/* Water reflection under bridge */}
          <path d="M22,78 C35,76 45,80 58,78 C70,76 80,80 88,78" strokeWidth="1.5" strokeOpacity="0.6" />
        </svg>
      );

    case 'hydraulic_flume':
      // Open Channel Hydraulic Jump & Manning Streamlines
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Concrete Channel Bed */}
          <path d="M15,75 L85,75" strokeWidth="4" />
          {/* Bed hatching */}
          <line x1="25" y1="75" x2="20" y2="83" strokeWidth="2" />
          <line x1="45" y1="75" x2="40" y2="83" strokeWidth="2" />
          <line x1="65" y1="75" x2="60" y2="83" strokeWidth="2" />
          <line x1="85" y1="75" x2="80" y2="83" strokeWidth="2" />
          {/* Supercritical flow into Hydraulic Jump to Subcritical water profile */}
          <path
            d="M15,64 L38,64 C42,64 45,38 52,38 L85,38 L85,75 L15,75 Z"
            fill={color}
            fillOpacity="0.2"
          />
          <path
            d="M15,64 L38,64 C43,64 46,38 52,38 L85,38"
            strokeWidth="3"
          />
          {/* Hydraulic Jump Roller turbulence circles */}
          <circle cx="43" cy="50" r="3.5" strokeWidth="1.5" strokeDasharray="3,2" />
          <circle cx="48" cy="46" r="2.5" strokeWidth="1.5" strokeDasharray="2,2" />
          {/* Streamlines */}
          <path d="M15,70 L38,70 Q46,70 52,56 L85,56" strokeWidth="1.5" strokeDasharray="4,2" />
          {/* Velocity arrow */}
          <path d="M22,54 L32,54 M30,51 L33,54 L30,57" strokeWidth="2" />
        </svg>
      );

    case 'mohr_circle':
      // Mohr's Stress Circle: Normal (σ) & Shear (τ) Axes with Failure Envelope
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Horizontal Normal Stress Axis (sigma) */}
          <line x1="16" y1="50" x2="88" y2="50" strokeWidth="2" />
          <path d="M84,47 L88,50 L84,53" fill={color} />
          {/* Vertical Shear Stress Axis (tau) */}
          <line x1="28" y1="84" x2="28" y2="16" strokeWidth="2" />
          <path d="M25,20 L28,16 L31,20" fill={color} />
          {/* Mohr's Circle */}
          <circle cx="56" cy="50" r="24" strokeWidth="3" fill={color} fillOpacity="0.15" />
          {/* Center Point C (sigma_avg, 0) */}
          <circle cx="56" cy="50" r="3" fill={color} />
          {/* Coulomb Failure Envelope Tangent Line */}
          <line x1="20" y1="42" x2="84" y2="24" strokeWidth="2" strokeDasharray="3,2" />
          {/* Principal stress points sigma_1 and sigma_3 */}
          <circle cx="32" cy="50" r="2.5" fill={color} />
          <circle cx="80" cy="50" r="2.5" fill={color} />
          {/* Angle theta radius indicator */}
          <line x1="56" y1="50" x2="72" y2="32" strokeWidth="1.5" />
          <circle cx="72" cy="32" r="2" fill={color} />
        </svg>
      );

    case 'seismic_isolator':
      // Lead-Rubber Bearing (LRB) Seismic Isolator with Sinusoidal Wave
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Superstructure Top Flange Plate */}
          <rect x="22" y="24" width="56" height="8" rx="2" fill={color} fillOpacity="0.3" strokeWidth="2.5" />
          {/* Laminated Rubber & Steel Shims */}
          <rect x="26" y="32" width="48" height="5" fill={color} fillOpacity="0.15" strokeWidth="1.5" />
          <rect x="26" y="37" width="48" height="5" fill={color} fillOpacity="0.25" strokeWidth="1.5" />
          <rect x="26" y="42" width="48" height="5" fill={color} fillOpacity="0.15" strokeWidth="1.5" />
          <rect x="26" y="47" width="48" height="5" fill={color} fillOpacity="0.25" strokeWidth="1.5" />
          <rect x="26" y="52" width="48" height="5" fill={color} fillOpacity="0.15" strokeWidth="1.5" />
          {/* Central Solid Lead Core Cylinder */}
          <rect x="44" y="32" width="12" height="25" fill={color} strokeWidth="2" />
          {/* Substructure Bottom Anchor Plate */}
          <rect x="22" y="57" width="56" height="8" rx="2" fill={color} fillOpacity="0.3" strokeWidth="2.5" />
          {/* Ground Acceleration Sine Wave */}
          <path d="M15,76 Q24,68 33,76 T51,76 T69,76 T85,76" strokeWidth="2.5" />
          <path d="M15,82 Q24,74 33,82 T51,82 T69,82 T85,82" strokeWidth="1.5" strokeOpacity="0.5" />
          {/* Damper Arrow */}
          <line x1="30" y1="18" x2="70" y2="18" strokeWidth="2" strokeDasharray="3,2" />
          <path d="M33,16 L30,18 L33,20 M67,16 L70,18 L67,20" strokeWidth="2" />
        </svg>
      );

    case 'deep_caisson':
      // Deep Foundation Drilled Shaft Socketed in Bedrock with Skin Friction
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Pile Cap at Ground Surface */}
          <rect x="26" y="16" width="48" height="12" rx="3" fill={color} fillOpacity="0.3" strokeWidth="2.5" />
          <line x1="16" y1="28" x2="84" y2="28" strokeWidth="2" />
          {/* Drilled Shaft Concrete Column */}
          <rect x="38" y="28" width="24" height="42" fill={color} fillOpacity="0.15" strokeWidth="2.5" />
          {/* Bedrock Socket (bell footing / rock socket) */}
          <polygon points="34,70 66,70 68,84 32,84" fill={color} fillOpacity="0.3" strokeWidth="2.5" />
          {/* Bedrock hatching */}
          <line x1="18" y1="70" x2="82" y2="70" strokeWidth="2.5" strokeDasharray="4,2" />
          <line x1="22" y1="78" x2="30" y2="86" strokeWidth="2" />
          <line x1="70" y1="78" x2="78" y2="86" strokeWidth="2" />
          {/* Skin friction side arrows (resistance) */}
          <path d="M33,40 L38,40 M35,37 L38,40 L35,43" strokeWidth="2" />
          <path d="M33,54 L38,54 M35,51 L38,54 L35,57" strokeWidth="2" />
          <path d="M67,40 L62,40 M65,37 L62,40 L65,43" strokeWidth="2" />
          <path d="M67,54 L62,54 M65,51 L62,54 L65,57" strokeWidth="2" />
          {/* End bearing load arrow */}
          <path d="M50,84 L50,92 M46,88 L50,84 L54,88" strokeWidth="2.5" />
        </svg>
      );

    case 'prestress_cable':
      // Post-Tensioned Tendon Cable & Barrel Anchorage Wedge
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Concrete Member Profile */}
          <rect x="18" y="26" width="64" height="48" rx="6" fill={color} fillOpacity="0.1" strokeWidth="2" />
          {/* Parabolic Tendon Duct */}
          <path d="M18,34 Q50,66 82,34" strokeWidth="4" />
          {/* 7-Wire High Strength Steel Strands */}
          <path d="M18,34 Q50,66 82,34" strokeWidth="1.5" strokeDasharray="4,2" stroke="#fff" />
          {/* Anchor Bearing Plates on Both Ends */}
          <rect x="14" y="28" width="6" height="18" rx="1.5" fill={color} strokeWidth="2" />
          <rect x="80" y="28" width="6" height="18" rx="1.5" fill={color} strokeWidth="2" />
          {/* Prestressing Jacks / Force Vectors (Compression into concrete) */}
          <path d="M8,37 L14,37 M11,34 L14,37 L11,40" strokeWidth="2.5" />
          <path d="M92,37 L86,37 M89,34 L86,37 L89,40" strokeWidth="2.5" />
          {/* Internal Compressive Stress Distribution Arrows */}
          <line x1="32" y1="40" x2="68" y2="40" strokeWidth="1.5" strokeDasharray="2,2" />
          <line x1="32" y1="60" x2="68" y2="60" strokeWidth="1.5" strokeDasharray="2,2" />
        </svg>
      );

    case 'suspension_tower':
      // Monumental Suspension Bridge Pylon Towers & Parabolic Main Cables
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Main Tower Pylons */}
          <line x1="38" y1="18" x2="36" y2="82" strokeWidth="3.5" />
          <line x1="62" y1="18" x2="64" y2="82" strokeWidth="3.5" />
          {/* Cross Bracing Portal Beams */}
          <line x1="38" y1="26" x2="62" y2="26" strokeWidth="2.5" />
          <line x1="37" y1="44" x2="63" y2="44" strokeWidth="2.5" />
          <line x1="36" y1="64" x2="64" y2="64" strokeWidth="2.5" />
          {/* Portal X-brace */}
          <line x1="37" y1="26" x2="63" y2="44" strokeWidth="1.5" strokeOpacity="0.7" />
          <line x1="63" y1="26" x2="37" y2="44" strokeWidth="1.5" strokeOpacity="0.7" />
          {/* Main Suspension Cable (Catenary curve) */}
          <path d="M12,40 Q50,68 88,40" strokeWidth="3" />
          {/* Vertical Suspenders */}
          <line x1="28" y1="51" x2="28" y2="64" strokeWidth="1.5" />
          <line x1="50" y1="64" x2="50" y2="64" strokeWidth="1.5" />
          <line x1="72" y1="51" x2="72" y2="64" strokeWidth="1.5" />
          {/* Bridge Deck Girder */}
          <line x1="12" y1="64" x2="88" y2="64" strokeWidth="4" />
          {/* Water waves at base of pier */}
          <path d="M20,84 C30,82 40,86 50,84 C60,82 70,86 80,84" strokeWidth="2" strokeOpacity="0.6" />
        </svg>
      );

    case 'prc_gold_seal':
    default:
      // Registered Civil Engineer Official Dry Seal with Gear Rim, Compass & Stars
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* 16-Tooth Gear / Sunburst Peripheral Teeth */}
          <circle cx="50" cy="50" r="42" strokeWidth="2" strokeDasharray="6,4" />
          <circle cx="50" cy="50" r="38" strokeWidth="2" fill={color} fillOpacity="0.1" />
          {/* Inner Circular Frame */}
          <circle cx="50" cy="50" r="30" strokeWidth="2.5" fill={color} fillOpacity="0.2" />
          {/* Central Surveying Transit Level */}
          <line x1="32" y1="50" x2="68" y2="50" strokeWidth="3.5" />
          <line x1="50" y1="36" x2="50" y2="64" strokeWidth="2.5" />
          {/* Plumb bob / Crosshair */}
          <circle cx="50" cy="50" r="6" strokeWidth="2" fill={color} />
          {/* 3 Philippines Laureate Stars */}
          <polygon points="50,22 52,26 56,26 53,28 54,32 50,30 46,32 47,28 44,26 48,26" fill={color} strokeWidth="0.5" />
          <polygon points="26,62 28,66 32,66 29,68 30,72 26,70 22,72 23,68 20,66 24,66" fill={color} strokeWidth="0.5" />
          <polygon points="74,62 76,66 80,66 77,68 78,72 74,70 70,72 71,68 68,66 72,66" fill={color} strokeWidth="0.5" />
        </svg>
      );
  }
};

export const CircleStreakBadge: React.FC<CircleStreakBadgeProps> = ({
  badge,
  unlocked,
  size = 'md',
  showLabel = true,
  onClick,
  className = '',
  isLight = false,
}) => {
  // Dimensions mapping
  const sizeMap = {
    sm: {
      outer: 'w-20 h-20',
      svgSize: 'w-9 h-9',
      dayPill: 'text-[9px] px-2 py-0.5 -bottom-2.5',
      title: 'text-[11px]',
      desc: 'text-[9px]',
    },
    md: {
      outer: 'w-28 h-28',
      svgSize: 'w-12 h-12',
      dayPill: 'text-[10px] px-2.5 py-0.5 -bottom-3',
      title: 'text-xs',
      desc: 'text-[10px]',
    },
    lg: {
      outer: 'w-32 h-32 sm:w-36 sm:h-36 max-w-full aspect-square',
      svgSize: 'w-14 h-14 sm:w-16 sm:h-16',
      dayPill: 'text-xs px-3 py-1 -bottom-3.5',
      title: 'text-sm',
      desc: 'text-xs',
    },
    xl: {
      outer: 'w-36 h-36 sm:w-44 sm:h-44 max-w-full aspect-square',
      svgSize: 'w-16 h-16 sm:w-20 sm:h-20',
      dayPill: 'text-xs px-3.5 py-1 -bottom-4',
      title: 'text-base',
      desc: 'text-xs',
    },
  };

  const dim = sizeMap[size];

  return (
    <div
      onClick={onClick}
      className={`flex flex-col items-center text-center select-none min-w-0 max-w-full ${onClick ? 'cursor-pointer group' : ''} ${className}`}
    >
      {/* Circular Badge Container */}
      <div className="relative flex items-center justify-center">
        {/* Animated Halo on Hover (when unlocked) */}
        {unlocked && (
          <div
            className={`absolute inset-0 rounded-full blur-md opacity-40 group-hover:opacity-80 transition-opacity pointer-events-none`}
            style={{ backgroundColor: badge.accentColor }}
          />
        )}

        {/* Outer Circular Medallion */}
        <div
          className={`relative rounded-full border-2 flex items-center justify-center transition-all duration-300 transform group-hover:scale-105 ${dim.outer} ${
            unlocked
              ? isLight
                ? 'bg-gradient-to-b from-white via-amber-50/50 to-stone-100 border-amber-400 shadow-md shadow-amber-500/20'
                : 'bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border-amber-500/60 shadow-lg shadow-amber-500/10'
              : isLight
              ? 'bg-stone-100/80 border-stone-300 opacity-60 grayscale'
              : 'bg-zinc-950/80 border-zinc-800 opacity-55 grayscale'
          }`}
          style={{
            borderColor: unlocked ? badge.accentColor : undefined,
          }}
        >
          {/* Concentric Engineering Calibration Ring (tick lines) */}
          <div className="absolute inset-1.5 rounded-full border border-dashed border-zinc-700/40 pointer-events-none" />

          {/* Crosshair coordinate axes markings */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
            <div className="w-full h-px bg-current" />
            <div className="h-full w-px bg-current absolute" />
          </div>

          {/* Inner Engineering Core Emblem */}
          <div className="relative z-10 flex flex-col items-center justify-center">
            {unlocked ? (
              <CivilEngineeringBadgeIcon
                badgeId={badge.badgeId}
                className={`${dim.svgSize} transition-transform duration-300 group-hover:scale-110`}
                color={badge.accentColor}
              />
            ) : (
              <div className="relative flex items-center justify-center">
                <CivilEngineeringBadgeIcon
                  badgeId={badge.badgeId}
                  className={`${dim.svgSize} opacity-40`}
                  color="#71717a"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-7 h-7 rounded-full bg-zinc-900/90 border border-zinc-700 flex items-center justify-center shadow-lg">
                    <Lock className="w-3.5 h-3.5 text-zinc-400" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Streak Days Curved Banner / Pill at bottom */}
          <div
            className={`absolute font-mono font-black rounded-full shadow-md flex items-center space-x-1 uppercase tracking-wider z-20 ${dim.dayPill} ${
              unlocked
                ? isLight
                  ? 'bg-amber-500 text-black border border-amber-600'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 text-black border border-amber-300'
                : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
            }`}
          >
            <Flame className="w-3 h-3 fill-current" />
            <span>{badge.days}D STREAK</span>
          </div>
        </div>
      </div>

      {/* Optional Metadata Labels below circle */}
      {showLabel && (
        <div className="mt-4 space-y-1 w-full max-w-[140px] sm:max-w-[160px]">
          <div className="flex items-center justify-center space-x-1">
            <span
              className={`text-[9px] font-mono uppercase tracking-widest font-extrabold px-1.5 py-0.5 rounded ${
                unlocked
                  ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                  : 'bg-zinc-800 text-zinc-500'
              }`}
            >
              {badge.tier}
            </span>
            <span className="text-[9px] font-mono text-zinc-500 uppercase">
              {badge.engineeringField}
            </span>
          </div>

          <h4
            className={`font-bold font-mono tracking-tight line-clamp-1 ${dim.title} ${
              unlocked
                ? isLight
                  ? 'text-zinc-900 group-hover:text-amber-600'
                  : 'text-white group-hover:text-amber-400'
                : 'text-zinc-500'
            }`}
          >
            {badge.title}
          </h4>

          <p className={`line-clamp-2 leading-tight ${dim.desc} ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
            {badge.desc}
          </p>

          <div className="pt-1">
            {unlocked ? (
              <span className="inline-flex items-center text-[10px] font-mono font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <Sparkles className="w-3 h-3 mr-1" /> Unlocked
              </span>
            ) : (
              <span className="text-[10px] font-mono text-zinc-500">
                Locked &bull; {badge.days} Days
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
