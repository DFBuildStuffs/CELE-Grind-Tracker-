export interface StreakMilestoneBadge {
  days: number;
  title: string;
  icon: string;
  badgeId: string;
  engineeringField: 'Materials' | 'Surveying' | 'Structural' | 'Geotech' | 'Hydraulics' | 'Seismic' | 'Construction';
  desc: string;
  tier: 'Apprentice' | 'Surveyor' | 'Master' | 'Titan' | 'Veteran' | 'Prodigy' | 'Legend' | 'Grandmaster';
  quote: string;
  lore: string;
  gradient: string;
  ringColor: string;
  accentColor: string;
}

export const STREAK_BADGES: StreakMilestoneBadge[] = [
  {
    days: 3,
    badgeId: 'slump_cone',
    engineeringField: 'Materials',
    title: 'Slump Cone Pioneer',
    icon: '📐',
    desc: '3 consecutive grind days: Setting your initial workability and concrete consistency.',
    tier: 'Apprentice',
    quote: '"Every skyscraper begins with raw aggregate and a humble slump test."',
    lore: 'Just as fresh concrete must test for proper workability before pouring, your first 3 days prove your study habit is workable and ready to harden.',
    gradient: 'from-amber-600 via-orange-500 to-amber-400',
    ringColor: 'border-amber-500/80 shadow-amber-500/30',
    accentColor: '#f59e0b',
  },
  {
    days: 7,
    badgeId: 'theodolite_transit',
    engineeringField: 'Surveying',
    title: 'Transit Surveyor',
    icon: '🔭',
    desc: '7-day unbroken streak: True north aligned and baseline coordinates calibrated.',
    tier: 'Surveyor',
    quote: '"Measure twice, compute accurately, adjust your traverse."',
    lore: 'One full week of continuous angle measurements, leveling, and curve geometry. Your CELE review trajectory has zero closed traverse error!',
    gradient: 'from-emerald-500 via-teal-500 to-cyan-400',
    ringColor: 'border-emerald-500/80 shadow-emerald-500/30',
    accentColor: '#10b981',
  },
  {
    days: 14,
    badgeId: 'rebar_cage',
    engineeringField: 'Structural',
    title: 'Tensile Rebar Core',
    icon: '🏗️',
    desc: '14-day streak: Steel reinforcement resisting all review shear and tension forces.',
    tier: 'Master',
    quote: '"Concrete takes the compression; steel carries the tensile trial."',
    lore: 'Grade 60 deformed rebar tied with #4 stirrups. 14 days of solving past board exams means your knowledge resists cracking under extreme flexure.',
    gradient: 'from-blue-600 via-indigo-500 to-cyan-400',
    ringColor: 'border-blue-500/80 shadow-blue-500/30',
    accentColor: '#3b82f6',
  },
  {
    days: 21,
    badgeId: 'curing_cylinder',
    engineeringField: 'Materials',
    title: '21-Day Hydration Core',
    icon: '🧪',
    desc: '21 days of continuous hydration: Approaching 90% specified compressive strength (fc\').',
    tier: 'Master',
    quote: '"Hydration cannot be rushed; strength is born of patient, steady curing."',
    lore: 'Three weeks in the water bath! Cellular hydration reaction is locking in core engineering principles. The compressive testing machine cannot crush you.',
    gradient: 'from-cyan-500 via-teal-500 to-emerald-400',
    ringColor: 'border-cyan-500/80 shadow-cyan-500/30',
    accentColor: '#06b6d4',
  },
  {
    days: 30,
    badgeId: 'pratt_truss',
    engineeringField: 'Structural',
    title: 'Pratt Truss Titan',
    icon: '🌉',
    desc: '30-day streak: Perfect structural equilibrium across all method of joints & sections.',
    tier: 'Titan',
    quote: '"Verticals in compression, diagonals in tension — balance across every pin."',
    lore: 'A whole month of grinding! You have balanced your study load like a steel bridge truss spanning a canyon. Zero-force members eliminated.',
    gradient: 'from-amber-500 via-yellow-500 to-orange-600',
    ringColor: 'border-amber-400/90 shadow-amber-500/40',
    accentColor: '#eab308',
  },
  {
    days: 45,
    badgeId: 'hydraulic_flume',
    engineeringField: 'Hydraulics',
    title: 'Hydraulic Flow Master',
    icon: '🌊',
    desc: '45-day momentum: Manning\'s flow, Bernoulli energy lines, and zero hydraulic jump loss.',
    tier: 'Master',
    quote: '"Water carves through solid basalt not by sheer force, but by unbroken continuity."',
    lore: 'A month and a half of relentless momentum. Fluid mechanics, orifices, weirs, and pipe friction losses flow through your calculator effortlessly.',
    gradient: 'from-sky-500 via-blue-600 to-indigo-600',
    ringColor: 'border-sky-500/80 shadow-sky-500/30',
    accentColor: '#0284c7',
  },
  {
    days: 60,
    badgeId: 'mohr_circle',
    engineeringField: 'Geotech',
    title: 'Mohr\'s Circle Analyst',
    icon: '⭕',
    desc: '60 days: Principal stress orientation and Coulomb failure envelopes fully mastered.',
    tier: 'Master',
    quote: '"Map the normal and shear stress; find the plane where failure cannot occur."',
    lore: 'Two solid months of discipline. Like finding the maximum principal stress plane on Mohr’s circle, you know exactly where to focus your review power.',
    gradient: 'from-violet-600 via-purple-500 to-fuchsia-500',
    ringColor: 'border-purple-500/80 shadow-purple-500/30',
    accentColor: '#8b5cf6',
  },
  {
    days: 90,
    badgeId: 'seismic_isolator',
    engineeringField: 'Seismic',
    title: 'Seismic Base Isolator',
    icon: '⚡',
    desc: '90-day quarter-year veteran: Absorbing peak ground acceleration without structural damage.',
    tier: 'Veteran',
    quote: '"An earthquake may shake the Earth, but base-isolated structures stay calm."',
    lore: 'Three months on the study battlefield! When fatigue and exam anxiety hit like a magnitude 7.8 tremor, your base-isolation habits absorb every shock.',
    gradient: 'from-orange-500 via-rose-500 to-amber-500',
    ringColor: 'border-orange-500/80 shadow-orange-500/40',
    accentColor: '#f97316',
  },
  {
    days: 120,
    badgeId: 'deep_caisson',
    engineeringField: 'Geotech',
    title: 'Bedrock Caisson Anchor',
    icon: '⚓',
    desc: '120 days: Drilled shaft foundation locked into solid competent bedrock.',
    tier: 'Master',
    quote: '"When the surface soil is soft, drill deep until you find unyielding rock."',
    lore: 'Four full months! Your review retention is no longer resting on shallow clay; it is socketed deep into granite bedrock via reinforced concrete caissons.',
    gradient: 'from-stone-600 via-zinc-600 to-amber-500',
    ringColor: 'border-zinc-400/80 shadow-zinc-500/30',
    accentColor: '#78716c',
  },
  {
    days: 150,
    badgeId: 'prestress_cable',
    engineeringField: 'Structural',
    title: 'Prestressed Tendon Titan',
    icon: '🧬',
    desc: '150 days: High-strength post-tensioned tendons spanning vast exam horizons.',
    tier: 'Prodigy',
    quote: '"Introduce internal compressive stress before the external live load arrives."',
    lore: 'Five months of elite consistency. You have pre-stressed your mind with thousands of solved problems, ready to counter any challenging board question.',
    gradient: 'from-rose-500 via-pink-500 to-purple-600',
    ringColor: 'border-rose-500/80 shadow-rose-500/40',
    accentColor: '#f43f5e',
  },
  {
    days: 180,
    badgeId: 'suspension_tower',
    engineeringField: 'Construction',
    title: 'Suspension Bridge Pylon',
    icon: '🌉',
    desc: '180 days (Half-Year): Monumental twin towers supporting parabolic main cables.',
    tier: 'Legend',
    quote: '"Monumental bridges connect separate worlds; half a year of grind connects you to your license."',
    lore: 'Half a year of continuous excellence! Soaring above the mist like the San Juanico or Golden Gate pylons, you are fully primed for the PRC examination.',
    gradient: 'from-amber-400 via-yellow-400 to-orange-500',
    ringColor: 'border-yellow-400/90 shadow-yellow-400/40',
    accentColor: '#eab308',
  },
  {
    days: 200,
    badgeId: 'prc_gold_seal',
    engineeringField: 'Construction',
    title: 'PRC Board Seal Grandmaster',
    icon: '🏆',
    desc: '200-day ultimate streak: The official dry seal of the Registered Civil Engineer.',
    tier: 'Grandmaster',
    quote: '"Republic of the Philippines &bull; Professional Regulation Commission &bull; Reg. Civil Engineer."',
    lore: 'The supreme pinnacle of CELE grind dedication! 200 days unbroken. You have earned the right to stamp your name on national blueprints. Padayon, Engineer!',
    gradient: 'from-yellow-300 via-amber-400 to-amber-600',
    ringColor: 'border-amber-300 shadow-amber-400/70',
    accentColor: '#f59e0b',
  },
];

export function getBadgeForDays(days: number): StreakMilestoneBadge | undefined {
  return STREAK_BADGES.find((b) => b.days === days);
}

export function getNextMilestoneBadge(currentStreak: number): StreakMilestoneBadge | undefined {
  return STREAK_BADGES.find((b) => b.days > currentStreak);
}

export function getAchievedMilestoneBadges(currentStreak: number, longestStreak: number = 0): StreakMilestoneBadge[] {
  const max = Math.max(currentStreak, longestStreak);
  return STREAK_BADGES.filter((b) => max >= b.days);
}
