import {
  AscensionArea,
  AscensionAssessmentReward,
  AscensionState,
  AscensionTopicClaim,
  AscensionTopicDef,
  ChallengeTier,
  ExamScoreRecord,
  GateFeedbackMode,
  HunterRankId,
} from '../types';

export interface HunterRankDef {
  id: HunterRankId;
  name: string;
  shortLabel: string;
  minRp: number;
  maxRp: number;
  minAreaCompletionPct: number; // 0 for E..A, 60 for S, 90 for NATIONAL
  badgeColor: string;
  accentClass: string;
  borderClass: string;
  bgTintClass: string;
  subtitle: string;
  lore: string;
  rankTitle: string;
  rewards: string[];
}

export interface ChallengeTierDef {
  id: ChallengeTier;
  name: string;
  rp: 10 | 20 | 30;
  difficultyLabel: string;
  estimatedMinutes: string;
  description: string;
  requirements: string[];
  accentBadge: string;
}

export interface AscensionAchievementDef {
  id: string;
  title: string;
  unlockableHunterTitle: string;
  description: string;
  iconKey:
    | 'awakening'
    | 'flame'
    | 'compass'
    | 'shield'
    | 'crown'
    | 'swords'
    | 'book'
    | 'star'
    | 'balance'
    | 'national';
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary' | 'Mythic';
  checkUnlocked: (metrics: AscensionMetrics) => boolean;
}

export const HUNTER_RANKS: HunterRankDef[] = [
  {
    id: 'E',
    name: 'E-Rank Examinee',
    shortLabel: 'E-RANK',
    minRp: 0,
    maxRp: 299,
    minAreaCompletionPct: 0,
    badgeColor: '#94a3b8',
    accentClass: 'text-zinc-300',
    borderClass: 'border-zinc-600/60',
    bgTintClass: 'bg-zinc-800/40',
    subtitle: 'First Awakening',
    lore: 'Foundation stage across MSTE, PSAD, and HPGE.',
    rankTitle: 'Gate Initiate',
    rewards: [
      'Iron Octagon Rank Crest',
      'Skill Tree & Quest Board Access',
    ],
  },
  {
    id: 'D',
    name: 'D-Rank Apprentice',
    shortLabel: 'D-RANK',
    minRp: 300,
    maxRp: 799,
    minAreaCompletionPct: 0,
    badgeColor: '#34d399',
    accentClass: 'text-emerald-400',
    borderClass: 'border-emerald-500/40',
    bgTintClass: 'bg-emerald-500/10',
    subtitle: 'Formula Builder',
    lore: 'Core concepts across mathematics and mechanics.',
    rankTitle: 'Formula Apprentice',
    rewards: [
      'Emerald Compass Animated Crest',
      '300+ RP Mastery Milestone Seal',
      'D-Rank Apprentice Status Aura',
    ],
  },
  {
    id: 'C',
    name: 'C-Rank Tactician',
    shortLabel: 'C-RANK',
    minRp: 800,
    maxRp: 1499,
    minAreaCompletionPct: 0,
    badgeColor: '#38bdf8',
    accentClass: 'text-sky-400',
    borderClass: 'border-sky-500/40',
    bgTintClass: 'bg-sky-500/10',
    subtitle: 'Site Field Striker',
    lore: 'Sustained timed problem sets and cross-topic PRC drills.',
    rankTitle: 'Site Field Tactician',
    rewards: [
      'Sky-Wing Animated Crest',
      '800+ RP Tactician Qualification',
      'Elevated Progression Particle Aura',
    ],
  },
  {
    id: 'B',
    name: 'B-Rank Specialist',
    shortLabel: 'B-RANK',
    minRp: 1500,
    maxRp: 2499,
    minAreaCompletionPct: 0,
    badgeColor: '#a78bfa',
    accentClass: 'text-violet-400',
    borderClass: 'border-violet-500/40',
    bgTintClass: 'bg-violet-500/10',
    subtitle: 'Code Vanguard',
    lore: 'Commanding NSCP structural provisions, hydraulics, and economics.',
    rankTitle: 'Code Vanguard',
    rewards: [
      'Arcane Orbit Animated Crest',
      '1,500+ RP Specialist Recognition',
      'Violet Orbital Crest Profile',
    ],
  },
  {
    id: 'A',
    name: 'A-Rank Commander',
    shortLabel: 'A-RANK',
    minRp: 2500,
    maxRp: 3699,
    minAreaCompletionPct: 0,
    badgeColor: '#fb923c',
    accentClass: 'text-orange-400',
    borderClass: 'border-orange-500/50',
    bgTintClass: 'bg-orange-500/10',
    subtitle: 'Board Contender',
    lore: 'High-velocity mastery approaching S-Rank equilibrium.',
    rankTitle: 'Board Commander',
    rewards: [
      'Solar Blaze Animated Crest',
      '2,500+ RP Commander Distinction',
      'S-Rank Balance Trial Eligibility',
    ],
  },
  {
    id: 'S',
    name: 'S-Rank Sovereign',
    shortLabel: 'S-RANK',
    minRp: 3700,
    maxRp: 5199,
    minAreaCompletionPct: 60,
    badgeColor: '#f59e0b',
    accentClass: 'text-amber-400',
    borderClass: 'border-amber-500/60',
    bgTintClass: 'bg-amber-500/15',
    subtitle: 'Balanced Mastery Seal (>=60% Each Area)',
    lore: '3,700+ RP with >=60% mastery across MSTE, PSAD, and HPGE.',
    rankTitle: 'S-Rank Civil Sovereign',
    rewards: [
      'Imperial Gold Sovereign Crest',
      'Tri-Area 60% Equilibrium Seal Broken',
      'National Level Trial Unlocked',
    ],
  },
  {
    id: 'NATIONAL',
    name: 'National Level Monarch',
    shortLabel: 'NATIONAL LEVEL',
    minRp: 5200,
    maxRp: 6330,
    minAreaCompletionPct: 90,
    badgeColor: '#f43f5e',
    accentClass: 'text-rose-400',
    borderClass: 'border-rose-500/60',
    bgTintClass: 'bg-rose-500/15',
    subtitle: 'Topnotcher Pinnacle (>=90% Each Area)',
    lore: '5,200+ RP with >=90% completion across all three CELE areas.',
    rankTitle: 'National Level Monarch',
    rewards: [
      'Celestial Crimson-Gold Monarch Crest',
      'Tri-Area 90% Topnotcher Seal Verified',
      'Apex CELE Hunter Distinction',
    ],
  },
];

export const CHALLENGE_TIERS: Record<ChallengeTier, ChallengeTierDef> = {
  basic: {
    id: 'basic',
    name: 'Basic Challenge',
    rp: 10,
    difficultyLabel: 'D-GATE CLEAR',
    estimatedMinutes: '20–30 mins',
    description:
      'Master core definitions, governing equations, unit conversions, OR pass a Practice Raid at >=70%.',
    requirements: [
      'Review governing theories, units, and NSCP / PRC terms for this topic',
      'Solve 5 foundational concept problems (or pass a Practice Raid at >=70%)',
    ],
    accentBadge: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
  },
  intermediate: {
    id: 'intermediate',
    name: 'Intermediate Challenge',
    rp: 20,
    difficultyLabel: 'B-GATE CLEAR',
    estimatedMinutes: '45–60 mins',
    description:
      'Conquer multi-step board problems, Practice Raid >=85% (10+ items), OR Red Gate >=60% (5+ items).',
    requirements: [
      'Complete conceptual notes & derive key relationships without formula sheet peeks',
      'Solve 10 board-level problems OR clear Red Gate >=60% / Practice Raid >=85% (10+ items)',
    ],
    accentBadge: 'border-sky-500/40 bg-sky-500/10 text-sky-400',
  },
  advanced: {
    id: 'advanced',
    name: 'Advanced Challenge',
    rp: 30,
    difficultyLabel: 'RED GATE CLEAR',
    estimatedMinutes: '75–90 mins',
    description:
      'Achieve complete exam domination OR pass a strict timed Red Gate Exam (10+ items) at >=80% accuracy.',
    requirements: [
      'Derive critical cases and log tricky sign/assumption traps for recall',
      'Pass a 15+ manual drill or 10+ item strict Red Gate PDF exam at >=80% accuracy',
    ],
    accentBadge: 'border-amber-500/50 bg-amber-500/15 text-amber-400',
  },
};

export const MAX_TOTAL_RP = 6330; // 211 topics * 30 RP max

export const AREA_META: Record<
  AscensionArea,
  {
    code: AscensionArea;
    fullName: string;
    celeWeight: string;
    totalTopics: number;
    maxRp: number;
    colorClass: string;
    barClass: string;
    primaryColor: string;
    secondaryColor: string;
    borderClass: string;
    badgeClass: string;
  }
> = {
  MSTE: {
    code: 'MSTE',
    fullName: 'Mathematics, Surveying & Transportation Engineering',
    celeWeight: '35% Board Weight',
    totalTopics: 122,
    maxRp: 122 * 30,
    colorClass: 'text-sky-400',
    barClass: 'bg-sky-500',
    primaryColor: '#0ea5e9',
    secondaryColor: '#22d3ee',
    borderClass: 'border-sky-500/35',
    badgeClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  },
  PSAD: {
    code: 'PSAD',
    fullName: 'Principles of Structural Analysis & Design',
    celeWeight: '35% Board Weight',
    totalTopics: 50,
    maxRp: 50 * 30,
    colorClass: 'text-amber-400',
    barClass: 'bg-amber-500',
    primaryColor: '#f59e0b',
    secondaryColor: '#f97316',
    borderClass: 'border-amber-500/35',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  },
  HPGE: {
    code: 'HPGE',
    fullName: 'Hydraulics & Geotechnical Engineering',
    celeWeight: '30% Board Weight',
    totalTopics: 39,
    maxRp: 39 * 30,
    colorClass: 'text-emerald-400',
    barClass: 'bg-emerald-500',
    primaryColor: '#10b981',
    secondaryColor: '#2dd4bf',
    borderClass: 'border-emerald-500/35',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
};

type RawTopicSeed = [
  subjectArea: string,
  title: string,
  starRating: 1 | 2 | 3 | 4 | 5 | null,
  remarks: string,
  ratingNote?: string,
];

function buildAreaTopics(area: AscensionArea, prefix: string, rows: RawTopicSeed[]): AscensionTopicDef[] {
  const subjectOrderMap = new Map<string, number>();
  let subjectCounter = 0;

  return rows.map(([subjectArea, title, starRating, remarks, ratingNote], idx) => {
    if (!subjectOrderMap.has(subjectArea)) {
      subjectCounter += 1;
      subjectOrderMap.set(subjectArea, subjectCounter);
    }
    const topicNo = idx + 1;
    const slug = `${subjectArea}-${title}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);

    return {
      id: `${prefix}-${String(topicNo).padStart(3, '0')}-${slug}`,
      area,
      subjectArea,
      subjectOrder: subjectOrderMap.get(subjectArea) || 1,
      topicNo,
      code: `${area}-${String(topicNo).padStart(3, '0')}`,
      title,
      starRating,
      ratingNote,
      remarks,
    };
  });
}

// ============================================================================
// 1. MSTE — 122 TOPICS (18 SUBJECTS)
// ============================================================================
const MSTE_SEEDS: RawTopicSeed[] = [
  // ALGEBRA (12)
  ['ALGEBRA', 'Sets and Venn Diagram', 2, 'Set operations, union/intersection word problems & three-circle Venn counts'],
  ['ALGEBRA', 'Equality and Inequality', 5, 'Linear/quadratic inequalities, critical intervals & absolute-value bounds'],
  ['ALGEBRA', 'Exponents and logarithms', 5, 'Laws of indices, exponential equations, change-of-base & Richter/pH scales'],
  ['ALGEBRA', 'Systems of equations', 5, 'Simultaneous linear/nonlinear systems, determinants & calculator SOLVE'],
  ['ALGEBRA', 'Variation Problems', 2, 'Direct, inverse, joint & combined proportional variations'],
  ['ALGEBRA', 'Number/Digit Problems', 2, 'Place-value equations, consecutive integers & reversed digit problems'],
  ['ALGEBRA', 'Motion Problems', 2, 'Uniform velocity, relative speed, headwind/tailwind & circular track'],
  ['ALGEBRA', 'Mixture Problems', 2, 'Concentration blending, alloy percentages & replacement dilutions'],
  ['ALGEBRA', 'Work Problems', 2, 'Combined work rates, pipe filling/draining & crew efficiency shifts'],
  ['ALGEBRA', 'Money Problems', 2, 'Investment splits, markups, break-even pricing & coin denominations'],
  ['ALGEBRA', 'Arithmetic Progression', 3, 'nth term, arithmetic means, partial sums & linear growth problems'],
  ['ALGEBRA', 'Geometric Progression', 3, 'nth term, geometric means, finite sum & infinite convergent series'],

  // TRIGONOMETRY (5)
  ['TRIGONOMETRY', 'Angles', 5, 'Degree/radian/mil/grad conversions, coterminal angles, bearings & azimuths'],
  ['TRIGONOMETRY', 'Trigonometric Functions', 5, 'Unit circle values, identities, double/half-angle & inverse trig'],
  ['TRIGONOMETRY', 'Graph of Trigonometric Functions', 1, 'Amplitude, period, phase shift & vertical offset analysis'],
  ['TRIGONOMETRY', 'Laws of sine and cosine', 5, 'Oblique triangle solutions, ambiguous SSA case & Hero’s area'],
  ['TRIGONOMETRY', 'Application', 4, 'Angles of elevation/depression, surveying triangulation & height problems'],

  // PLANE GEOMETRY (6)
  ['PLANE GEOMETRY', 'Triangle', 5, 'Pythagorean triples, medians, angle bisectors, similarity & Heron formula'],
  ['PLANE GEOMETRY', 'Quadrilaterals', 5, 'Brahmagupta cyclic formula, trapezoids, rhombi & Varignon parallelogram'],
  ['PLANE GEOMETRY', 'Circle', 5, 'Chords, secants, tangents, inscribed angles, sectors & circular segments'],
  ['PLANE GEOMETRY', 'Polygon', 4, 'Interior/exterior angle sums, diagonals, apothem & regular polygon area'],
  ['PLANE GEOMETRY', 'Incircle, Circumcircle, and Escribed Circle', 3, 'Inradius r = A/s, circumradius R = abc/4A & exradius relations'],
  ['PLANE GEOMETRY', 'Approximations', 3, 'Simpson’s rule, trapezoidal offsets & irregular boundary areas'],

  // SOLID GEOMETRY (9)
  ['SOLID GEOMETRY', 'Prisms', 5, 'Right/oblique prisms, lateral surface area & truncated prism volume'],
  ['SOLID GEOMETRY', 'Cylinder', 5, 'Circular cylinders, oblique cuts, lateral area & hollow pipes'],
  ['SOLID GEOMETRY', 'Pyramid', 3, 'Right regular pyramids, slant height, lateral edges & V = Bh/3'],
  ['SOLID GEOMETRY', 'Cone', 3, 'Right circular cones, slant surface development & sector unrolling'],
  ['SOLID GEOMETRY', 'Sphere', 3, 'Surface area 4πr², spherical lune, wedge & sphere volume'],
  ['SOLID GEOMETRY', 'Paraboloid', 2, 'Paraboloid of revolution V = ½πr²h & liquid dish depth problems'],
  ['SOLID GEOMETRY', 'Platonic Solids', 1, 'Euler polyhedral formula V-E+F=2, tetrahedron, octahedron & dodecahedron'],
  ['SOLID GEOMETRY', 'Frustum', 1, 'Frustum of pyramid/cone & prismoidal formula V = (h/6)(B₁+4Bm+B₂)'],
  ['SOLID GEOMETRY', 'Spherical Segment', 2, 'Spherical cap/zone surface area 2πRh & single/two-base segment volume'],

  // ANALYTIC GEOMETRY (7)
  ['ANALYTIC GEOMETRY', 'Rectangular and Polar Coordinates', 5, 'Distance, midpoint, division of segments & r/θ polar conversions'],
  ['ANALYTIC GEOMETRY', 'Equations of Lines', 5, 'Point-slope, two-point, intercept & normal forms in Cartesian plane'],
  ['ANALYTIC GEOMETRY', 'Relationships of Lines', 5, 'Parallel/perpendicular slopes, angle between lines & point-to-line distance'],
  ['ANALYTIC GEOMETRY', 'Circle', 5, 'Center-radius equation, general form, tangent lines & radical axis'],
  ['ANALYTIC GEOMETRY', 'Parabola', 4, 'Vertex, focus, directrix, latus rectum & bridge arch applications'],
  ['ANALYTIC GEOMETRY', 'Ellipse', 3, 'Major/minor axes, eccentricity e < 1, foci & whispering gallery problems'],
  ['ANALYTIC GEOMETRY', 'Hyperbola', 3, 'Transverse/conjugate axes, asymptotes, eccentricity e > 1 & LORAN'],

  // VECTOR ANALYSIS (3)
  ['VECTOR ANALYSIS', 'Vector Algebra', 4, 'Unit vectors, resultant magnitudes, direction cosines & force components'],
  ['VECTOR ANALYSIS', 'Dot Product', 2, 'Scalar projection, angle between 3D vectors & work W = F·d'],
  ['VECTOR ANALYSIS', 'Cross Product', 2, 'Moment M = r × F, triangle/parallelogram area & scalar triple volume'],

  // MATRIX ANALYSIS (2)
  ['MATRIX ANALYSIS', 'Matrix Algebra', 2, 'Matrix multiplication, transpose, inverse 2×2/3×3 & Cramer/RREF'],
  ['MATRIX ANALYSIS', 'Determinant', 1, 'Cofactor expansion, 3×3 determinant rules & system solvability checks'],

  // DIFFERENTIAL CALCULUS (6)
  ['DIFFERENTIAL CALCULUS', 'Rules of Differentiation', 5, 'Limits, L’Hopital’s rule, chain rule, implicit & logarithmic derivatives'],
  ['DIFFERENTIAL CALCULUS', 'Slope', 4, 'Tangent & normal line equations, horizontal/vertical tangents'],
  ['DIFFERENTIAL CALCULUS', 'Mean Value Theorem', 2, 'Rolle’s Theorem, Lagrange MVT & instantaneous-equals-average rate point'],
  ['DIFFERENTIAL CALCULUS', 'Minima and Maxima', 4, 'First/second derivative tests & geometric/cost optimization problems'],
  ['DIFFERENTIAL CALCULUS', 'Time Rates', 4, 'Conical tank draining, sliding ladders, shadows & related rates'],
  ['DIFFERENTIAL CALCULUS', 'Circle of Curvature', 1, 'Radius of curvature R = (1+y\'²)^(3/2)/|y"| & highway curve sharpness'],

  // INTEGRAL CALCULUS (9)
  ['INTEGRAL CALCULUS', 'Rules of Integration', 5, 'u-substitution, integration by parts, partial fractions & trig subst.'],
  ['INTEGRAL CALCULUS', 'Erratic Motion', 2, 'v = ∫a dt, s = ∫v dt, displacement vs total distance traveled'],
  ['INTEGRAL CALCULUS', 'Plane Area', 5, 'Vertical/horizontal strips, bounded curve intersections & polar areas'],
  ['INTEGRAL CALCULUS', 'Centroid', 1, 'First moments Mx, My, composite areas & Pappus First/Second Theorems'],
  ['INTEGRAL CALCULUS', 'Moment of Inertia', 1, 'Ix, Iy by integration, parallel-axis theorem & radius of gyration'],
  ['INTEGRAL CALCULUS', 'Length of Curves', 2, 'Cartesian arc length ∫√(1+y\'²)dx, parametric & polar arc length'],
  ['INTEGRAL CALCULUS', 'Surface Area of Revolution', 2, 'Lateral surface S = 2π∫y ds around x-axis or y-axis'],
  ['INTEGRAL CALCULUS', 'Volume of Solid of Revolution', 4, 'Disk, washer & cylindrical shell methods around arbitrary axes'],
  ['INTEGRAL CALCULUS', 'Work', 2, 'Pumping fluid from tanks, spring extension & variable force work'],

  // DIFFERENTIAL EQUATIONS (3)
  ['DIFFERENTIAL EQUATIONS', 'Variable Separable', 2, 'First-order separable ODEs, initial conditions & general solutions'],
  ['DIFFERENTIAL EQUATIONS', 'Population Growth and Decay', 2, 'Exponential dP/dt = kP, doubling time & radioactive half-life'],
  ['DIFFERENTIAL EQUATIONS', 'Newton\'s Law of Cooling', 2, 'Thermal decay dT/dt = -k(T - Ts) & forensic/curing temperature timing'],

  // COMBINATORICS (3)
  ['COMBINATORICS', 'Fundamental Counting Principle', 3, 'Multiplication rule, digits/license plates & tree branching counts'],
  ['COMBINATORICS', 'Permutation', 3, 'Linear, repeated objects & circular (n-1)! arrangements'],
  ['COMBINATORICS', 'Combination', 3, 'nCr committee selection, poker hands & handshake/diagonal counts'],

  // PROBABILITY (10)
  ['PROBABILITY', 'Mutually Exclusive Events', 3, 'Addition rule P(A∪B) = P(A)+P(B)-P(A∩B) & disjoint sets'],
  ['PROBABILITY', 'Independent Probability', 3, 'Joint probability P(A∩B) = P(A)P(B) & "at least one" complements'],
  ['PROBABILITY', 'Conditional Probability', 3, 'P(A|B), total probability theorem & Bayes’ rule applications'],
  ['PROBABILITY', 'Binomial Distribution', 5, 'Exact/cumulative Bernoulli trials nCr·p^r·q^(n-r) & mean np'],
  ['PROBABILITY', 'Geometric Distribution', 4, 'Trials until first success p·q^(k-1) & expected waiting time 1/p'],
  ['PROBABILITY', 'Negative Binomial Dist.', 2, 'Trials until r-th success & negative binomial probability identity'],
  ['PROBABILITY', 'Hypergeometric Dist.', 4, 'Sampling without replacement from finite lot defects'],
  ['PROBABILITY', 'Multinomial Distribution', 4, 'Multi-category frequency trials n!/(n₁!n₂!...nₖ!)·p₁^n₁...'],
  ['PROBABILITY', 'Normal Distribution', 4, 'Z-score standardization, empirical rule & normal tail lookup'],
  ['PROBABILITY', 'Poisson Distribution', 2, 'Rare arrival rate λ^k·e^(-λ)/k! for traffic/defect incidents'],

  // STATISTICS (3)
  ['STATISTICS', 'Measure of Central Tendency', 4, 'Arithmetic/weighted/geometric/harmonic means, median & grouped mode'],
  ['STATISTICS', 'Measure of Dispersion', 4, 'Sample vs population variance s², standard deviation, range & CV'],
  ['STATISTICS', 'Measure of Position', 2, 'Quartiles, deciles, percentiles & interquartile range IQR'],

  // PHYSICS (9)
  ['PHYSICS', 'Kinematics in 1D', 5, 'Constant acceleration SUVAT equations & free-fall vertical timing'],
  ['PHYSICS', 'Projectile Motion', 5, 'Parabolic trajectory, max height, time of flight & inclined range'],
  ['PHYSICS', 'Rotational Motion', 4, 'Angular kinematics ω/α, tangential acceleration & torque Iα'],
  ['PHYSICS', 'Newton\'s Second Law of Motion', 4, 'F = ma systems, pulleys, inclined friction & elevator tension'],
  ['PHYSICS', 'Uniform Circular Motion', 3, 'Centripetal force mv²/r, conical pendulum & vertical loop safety'],
  ['PHYSICS', 'Newton\'s Law of Universal Gravitation', 3, 'Gm₁m₂/r², altitude gravity variation & orbital escape speed'],
  ['PHYSICS', 'Work and Energy', 3, 'Kinetic/potential energy conservation, friction losses & power P=Fv'],
  ['PHYSICS', 'Impulse and Momentum', 3, 'FΔt = Δp, elastic/inelastic collisions & coefficient of restitution'],
  ['PHYSICS', 'Waves', 3, 'Wave speed v = fλ, standing string harmonics & Doppler shifts'],

  // ENGINEERING ECONOMICS (10)
  ['ENGINEERING ECONOMICS', 'Simple Interest', 4, 'Ordinary (360d) vs exact simple interest & promissory discount'],
  ['ENGINEERING ECONOMICS', 'Compound Interest', 5, 'Nominal vs effective annual rate, continuous compounding e^rt'],
  ['ENGINEERING ECONOMICS', 'Economic Equivalence', 5, 'Single-payment P/F & F/P cash flow equivalence across time'],
  ['ENGINEERING ECONOMICS', 'Annuity', 5, 'Ordinary, annuity due, deferred annuity & perpetuities A/i'],
  ['ENGINEERING ECONOMICS', 'Capitalized Cost', 3, 'Infinite service life first cost + perpetual O&M & periodic renewal'],
  ['ENGINEERING ECONOMICS', 'Arithmetic Gradient', 3, 'Linearly increasing cash flow P/G, A/G & uniform equivalents'],
  ['ENGINEERING ECONOMICS', 'Depreciation', 2, 'Straight-line, sinking fund, SOYD, declining balance & DDB'],
  ['ENGINEERING ECONOMICS', 'Bond', 1, 'Bond valuation, semi-annual coupons & yield-to-maturity pricing'],
  ['ENGINEERING ECONOMICS', 'Breakeven Analysis', 3, 'Fixed vs variable cost breakeven volume & make-or-buy parity'],
  ['ENGINEERING ECONOMICS', 'Most Economic Decision', 3, 'PW, AW, ROR & Benefit-Cost ratio alternative selection'],

  // SURVEYING (12)
  ['SURVEYING', 'Theory of Errors', 2, 'Most probable value, probable error, residual weights & weighted mean'],
  ['SURVEYING', 'Error Propagation', 2, 'Sum/product error law E = √(e₁²+e₂²+...) for distance/area'],
  ['SURVEYING', 'Distance and Angle Measurement', 4, 'Tape temperature/pull/sag corrections, pacing & stadia'],
  ['SURVEYING', 'Traverse Balancing', 2, 'Latitudes & departures, Compass Rule, Transit Rule & closure precision'],
  ['SURVEYING', 'Area', 2, 'DMD/DPD method, coordinate shoelace method & trapezoidal/Simpson area'],
  ['SURVEYING', 'Simple Curve', 4, 'Degree of curve (arc/chord), T, Lc, E, M & stationing deflections'],
  ['SURVEYING', 'Compound Curve', 4, 'Two-radius transitions, common tangent length & PCC stationing'],
  ['SURVEYING', 'Reversed Curve', 4, 'Parallel vs converging tangents, PRC stationing & central angles'],
  ['SURVEYING', 'Spiral Curve', 4, 'Euler clothoid transition Ls, spiral angle, throw & superelevation runoff'],
  ['SURVEYING', 'Symmetric Parabolic Curve', 3, 'Grades g₁/g₂, vertical offset y = Ax², summit/sag & high/low point'],
  ['SURVEYING', 'Unsymmetric Parabolic Curve', 2, 'Unequal tangent lengths L₁ ≠ L₂, PVC-PVI-PVT & turning point'],
  ['SURVEYING', 'Earthworks', 2, 'Average end-area, prismoidal volume, prismoidal correction & borrow pit'],

  // TRANSPORTATION ENGINEERING (8)
  ['TRANSPORTATION ENGINEERING', 'Accident Analysis', 3, 'RMEV & RHM accident rates, severity index & blackspot reduction'],
  ['TRANSPORTATION ENGINEERING', 'Pavement Design', 2, 'Rigid/flexible thickness, ESAL load equivalency & Westergaard corner stress'],
  ['TRANSPORTATION ENGINEERING', 'Traffic Engineering', 3, 'Greenshields q = kv, jam density, peak hour factor & space-mean speed'],
  ['TRANSPORTATION ENGINEERING', 'Sight Distance', 3, 'Stopping sight distance (SSD), passing sight distance & headlight clearance'],
  ['TRANSPORTATION ENGINEERING', 'Banking', 3, 'Highway superelevation e + fs = V²/(127R) & minimum curve radius'],
  ['TRANSPORTATION ENGINEERING', 'Asphalt Mixture', 2, 'Marshall mix voids VMA, VFA, air voids & optimum bitumen content'],
  ['TRANSPORTATION ENGINEERING', 'Queueing Theory', 3, 'M/M/1 arrival/service rates λ/μ, average queue length & delay time'],
  ['TRANSPORTATION ENGINEERING', 'Transportation Matrix', 3, 'Origin-Destination trip distribution, Fratar & gravity models'],

  // CONSTRUCTION ENGINEERING (5)
  ['CONSTRUCTION ENGINEERING', 'Soil Volume-Change Characteristics', 3, 'Bank (BCY), loose (LCY) & compacted (CCY) swell/shrinkage factors'],
  ['CONSTRUCTION ENGINEERING', 'Spoil Bank', 3, 'Angle of repose conical/triangular spoil pile height & base dimensions'],
  ['CONSTRUCTION ENGINEERING', 'Earthwork Volume', 3, 'Grid cut-and-fill balancing, mass haul diagram & free-haul/overhaul'],
  ['CONSTRUCTION ENGINEERING', 'Production', 5, 'Equipment cycle efficiency, scraper/excavator hourly output & PERT/CPM'],
  ['CONSTRUCTION ENGINEERING', 'Loading and Hauling', 3, 'Loader-truck fleet matching, rolling/grade resistance & rimpull speed'],
];

// ============================================================================
// 2. PSAD — 50 TOPICS (7 SUBJECTS)
// ============================================================================
const PSAD_SEEDS: RawTopicSeed[] = [
  // STATICS OF RIGID BODIES (7)
  ['STATICS OF RIGID BODIES', 'Force', 5, '2D/3D force resolution, rectangular components, unit vectors & resultants'],
  ['STATICS OF RIGID BODIES', 'Moment of a Force', 5, 'Varignon’s theorem, couple systems, equivalent force-couple reduction'],
  ['STATICS OF RIGID BODIES', 'Equilibrium', 5, 'Free-body diagrams, ΣFx=0 ΣFy=0 ΣM=0, support reactions & dry friction'],
  ['STATICS OF RIGID BODIES', 'Analysis of Structures', 5, 'Plane trusses (Joints/Sections), zero-force members & multi-force frames'],
  ['STATICS OF RIGID BODIES', 'Linear Cables', 5, 'Concentrated-load cable geometry, sag ratios & segment tensions'],
  ['STATICS OF RIGID BODIES', 'Parabolic Cables', 4, 'Uniform horizontal load w, sag h, cable length & maximum tension Tmax'],
  ['STATICS OF RIGID BODIES', 'Section Properties', 5, 'Composite centroids, Ix/Iy, parallel-axis theorem Ad², product of inertia & r'],

  // STRENGTH OF MATERIALS (11)
  ['STRENGTH OF MATERIALS', 'Simple Stress', 5, 'Normal axial σ=P/A, single/double shear τ=V/A & bolt bearing stress'],
  ['STRENGTH OF MATERIALS', 'Axial Deformation', 5, 'Hooke’s law δ = PL/AE, stepped bars, Poisson ratio & volumetric strain'],
  ['STRENGTH OF MATERIALS', 'Statically Indeterminate Problems', 2, 'Compatibility geometry with multi-material rods & rigid bars'],
  ['STRENGTH OF MATERIALS', 'Thermal Stress', 2, 'Restrained thermal strain δT = αΔTL & composite bar compatibility'],
  ['STRENGTH OF MATERIALS', 'Thin-walled Pressure Vessels', 3, 'Hoop/tangential stress σt = pD/2t & longitudinal stress σL = pD/4t'],
  ['STRENGTH OF MATERIALS', 'Torsion', 4, 'Circular shaft shear τ = Tr/J, angle of twist θ = TL/JG & power transmission'],
  ['STRENGTH OF MATERIALS', 'Shear and Moment Diagram', 4, 'Beam V & M diagrams, point of zero shear, maximum moment & inflection'],
  ['STRENGTH OF MATERIALS', 'Flexural Stress', 5, 'Bending formula σ = Mc/I, unsymmetrical sections & transformed beams'],
  ['STRENGTH OF MATERIALS', 'Horizontal Shear Stress', 4, 'Shear flow q = VQ/I, τ = VQ/Ib, nail/bolt pitch & wide-flange shear'],
  ['STRENGTH OF MATERIALS', 'Combined Stresses', 5, 'Axial + biaxial bending P/A ± Mx/Sx ± My/Sy & middle-third kern'],
  ['STRENGTH OF MATERIALS', 'Mohr\'s Circle', 3, 'Principal normal stresses σ₁/σ₂, max in-plane shear & orientation angles'],

  // THEORY OF STRUCTURES (4)
  ['THEORY OF STRUCTURES', 'Determinacy', 3, 'Statical/kinematical indeterminacy degree for beams, trusses & frames'],
  ['THEORY OF STRUCTURES', 'Influence Lines', null, 'Muller-Breslau principle, beam/truss ordinates & envelope maxima', 'PDF star rating obscured; review with High-Yield priority'],
  ['THEORY OF STRUCTURES', 'Moving Loads', 2, 'Absolute maximum bending moment & critical wheel axle placement'],
  ['THEORY OF STRUCTURES', 'Slope and Deflection', 5, 'Double integration, Area-Moment theorems, Conjugate Beam & 3-Moment Eq.'],

  // REINFORCED CONCRETE DESIGN (14)
  ['REINFORCED CONCRETE DESIGN', 'Pattern Loading', 3, 'NSCP live-load checkerboard spans for max positive & negative moments'],
  ['REINFORCED CONCRETE DESIGN', 'ACI Coefficient', 4, 'NSCP/ACI approximate continuous beam/slab moments & end-span shears'],
  ['REINFORCED CONCRETE DESIGN', 'Working Stress Design', 1, 'Elastic cracked transformed section fc, fs, modular ratio n & kd'],
  ['REINFORCED CONCRETE DESIGN', 'Singly Reinforced Beams', 5, 'Whitney stress block a, ρmin/ρmax/ρbal, tension-controlled φ=0.90 & Mn'],
  ['REINFORCED CONCRETE DESIGN', 'Doubly Reinforced Beams', 5, 'Compression steel yield check ε\'s vs εy, balanced steel ratio & Mu'],
  ['REINFORCED CONCRETE DESIGN', 'T-beams', 3, 'Effective flange width bf, rectangular vs true T-beam neutral axis checks'],
  ['REINFORCED CONCRETE DESIGN', 'Pure Axial Column', 5, 'Tied vs spiral columns, α reduction (0.80/0.85), ΦPn(max) & tie spacing'],
  ['REINFORCED CONCRETE DESIGN', 'Eccentrically Loaded Column', 1, 'Plastic centroid, uniaxial eccentricity checks & tension/compression steel'],
  ['REINFORCED CONCRETE DESIGN', 'Column Interaction Diagram', 3, 'Balanced failure (Pb, Mb), pure bending, squash load & transition Φ'],
  ['REINFORCED CONCRETE DESIGN', 'Shear', 5, 'Vc, Vs = Av·fy·d/s, critical section at d, stirrup spacing & max Vs'],
  ['REINFORCED CONCRETE DESIGN', 'Torsion', 2, 'Cracking/threshold torsion Tu, closed stirrups At/s & longitudinal Al'],
  ['REINFORCED CONCRETE DESIGN', 'One-Way Slab', 2, '1-meter strip design, minimum thickness hmin, main bar & temp spacing'],
  ['REINFORCED CONCRETE DESIGN', 'Seismic Detailing', 1, 'Special moment frame strong-column/weak-beam, hoop confinement & hooks'],
  ['REINFORCED CONCRETE DESIGN', 'Development Length', 1, 'Tension/compression ld, standard 90°/180° hooks & lap splice classes'],

  // FOUNDATION DESIGN (4)
  ['FOUNDATION DESIGN', 'Wall Footing', 4, 'One-way wide-beam shear at d, critical moment at wall face & As/meter'],
  ['FOUNDATION DESIGN', 'Isolated Footing', 5, 'Net soil pressure qnet, wide-beam shear at d & punching shear at d/2'],
  ['FOUNDATION DESIGN', 'Combined Footing', 3, 'Centroidal alignment for two columns, trapezoidal sizing & punching checks'],
  ['FOUNDATION DESIGN', 'Piles', 4, 'Rigid pile cap group reactions Pi = P/n ± Mx·y/Σy² & two-way shear'],

  // PRESTRESSED CONCRETE DESIGN (1)
  ['PRESTRESSED CONCRETE DESIGN', 'Elastic Stresses', 4, 'P/A ± P·e·c/I ± M·c/I top/bottom fiber stresses at transfer & service'],

  // STEEL DESIGN (9)
  ['STEEL DESIGN', 'Tension Members', 3, 'Gross yielding, net fracture Ae = U·An, staggered paths (s²/4g) & block shear'],
  ['STEEL DESIGN', 'Compression Members', 5, 'Effective length KL/r, Euler buckling Fe, compact/slender Fcr (LRFD/ASD)'],
  ['STEEL DESIGN', 'Flexure', 4, 'Compact vs non-compact, plastic modulus Zx, LTB zones Lp/Lr & Cb'],
  ['STEEL DESIGN', 'Shear', 4, 'Web shear capacity Vn = 0.6Fy·Aw·Cv, web yielding & web crippling'],
  ['STEEL DESIGN', 'Biaxial Bending (e.g., Purlins)', 4, 'Sloped roof purlins with sag rods, Mx/Mnx + My/Mny interaction'],
  ['STEEL DESIGN', 'Bolted Connections', 5, 'Shear/bearing/tearout capacity, slip-critical bolts & eccentric bolt groups'],
  ['STEEL DESIGN', 'Welded Connections', 5, 'Fillet weld throat 0.707w, Fnw, balanced weld lengths & eccentric brackets'],
  ['STEEL DESIGN', 'Beam Bearing Plates', 1, 'Concrete bearing Pp = 0.85fc\'A₁√(A₂/A₁) & plate bending thickness t'],
  ['STEEL DESIGN', 'Column Base Plates', 2, 'Concentric/eccentric base plate thickness, n, m, λn\' & anchor bolts', 'PDF rating: At least 2★'],
];

// ============================================================================
// 3. HPGE — 39 TOPICS (4 SUBJECTS)
// ============================================================================
const HPGE_SEEDS: RawTopicSeed[] = [
  // FLUID MECHANICS (10)
  ['FLUID MECHANICS', 'Fluid Properties', 5, 'Mass density ρ, unit weight γ, specific gravity, viscosity μ & capillarity'],
  ['FLUID MECHANICS', 'Fluid Pressure', 5, 'Hydrostatic variation p = γh, gage vs absolute pressure & Pascal’s law'],
  ['FLUID MECHANICS', 'Manometry', 5, 'Open/differential U-tube manometers, inclined gages & multi-fluid jumps'],
  ['FLUID MECHANICS', 'Hydrostatic Force on Plane Surfaces', 5, 'F = γ·h̄·A, center of pressure yp = ȳ + Ig/(A·ȳ) & gate reactions'],
  ['FLUID MECHANICS', 'Hydrostatic Force on Curved Surfaces', 5, 'Horizontal projection FH, vertical fluid weight FV & resultant angle'],
  ['FLUID MECHANICS', 'Moving Vessel: Horizontal', 4, 'Linear horizontal acceleration tanθ = a/g, free surface tilt & spill'],
  ['FLUID MECHANICS', 'Moving Vessel: Vertical', 4, 'Effective gravity g(1 ± a/g) in accelerating elevators & fluid tanks'],
  ['FLUID MECHANICS', 'Rotational Motion', 4, 'Forced vortex paraboloid y = ω²r²/(2g), open/closed tank dome pressures'],
  ['FLUID MECHANICS', 'Buoyancy', 5, 'Archimedes principle BF = γ·Vsub, drafts & submerged equilibrium'],
  ['FLUID MECHANICS', 'Dams', 3, 'Gravity dam hydrostatic/uplift forces, overturning, sliding & core middle-third'],

  // HYDRAULICS ENGINEERING (15)
  ['HYDRAULICS ENGINEERING', 'Fluid Flow', 5, 'Volume/mass flow rate Q = Av, Reynolds number Re & laminar/turbulent flow'],
  ['HYDRAULICS ENGINEERING', 'Bernoulli\'s Equation', 5, 'Energy head z + p/γ + v²/2g, EGL/HGL lines, Venturi & Pitot meters'],
  ['HYDRAULICS ENGINEERING', 'Orifice', 2, 'Torricelli velocity √(2gh), Cv, Cc, Cd coefficients & jet trajectory'],
  ['HYDRAULICS ENGINEERING', 'Flow through Orifice', 2, 'Unsteady falling-head tank emptying time & submerged orifice discharge'],
  ['HYDRAULICS ENGINEERING', 'Pipe Flow', 5, 'Series/parallel pipe continuity & equivalent pipe head loss matching'],
  ['HYDRAULICS ENGINEERING', 'Head Loss', 5, 'Darcy-Weisbach fLV²/2gD, Hazen-Williams C=10.67L... & minor losses'],
  ['HYDRAULICS ENGINEERING', 'Pipe Connections', 3, 'Branching networks, Hardy Cross loop balancing & junction head balance'],
  ['HYDRAULICS ENGINEERING', 'Three Reservoir Problem', 1, 'Trial piezometric junction elevation Hz & inflows/outflows balance'],
  ['HYDRAULICS ENGINEERING', 'Pumps and Turbines', 3, 'Hydraulic power P = γQH, pump head added Hp, turbine Ht & efficiency'],
  ['HYDRAULICS ENGINEERING', 'Open Channel Flow', 5, 'Manning Q = (1/n)AR^(2/3)S^(1/2), Chezy formula & Froude critical flow'],
  ['HYDRAULICS ENGINEERING', 'Most Efficient Section', 3, 'Best hydraulic rectangle b=2d, trapezoid side=b & semicircle sections'],
  ['HYDRAULICS ENGINEERING', 'Flow in Vanes', 2, 'Impulse-momentum hydrodynamic force F = ρQΔv on flat/curved blades'],
  ['HYDRAULICS ENGINEERING', 'Hydraulic Jump', 1, 'Conjugate depths y₂/y₁, specific energy loss ΔE & jump Froude check'],
  ['HYDRAULICS ENGINEERING', 'Stability', 2, 'Metacentric height GM = MB ± BG, moment of inertia & floating stability'],
  ['HYDRAULICS ENGINEERING', 'Water Hammer', 1, 'Acoustic wave speed c, Joukowsky surge Δp = ρcv & valve closure time'],

  // SOIL MECHANICS (5)
  ['SOIL MECHANICS', 'Soil Phase Relationships', 5, 'Void ratio e, porosity n, degree of saturation S, w, Gs & γsat/γd'],
  ['SOIL MECHANICS', 'Soil Classification', 5, 'Sieve D10/D30/D60, Cu/Cc, USCS plasticity chart & AASHTO group index'],
  ['SOIL MECHANICS', 'Soil Consistency', 5, 'Atterberg limits LL/PL/SL, plasticity index PI, LI & shrinkage ratio'],
  ['SOIL MECHANICS', 'Permeability', 5, 'Darcy v = ki, constant/falling head tests & equivalent horizontal/vertical k'],
  ['SOIL MECHANICS', 'Aquifer', 4, 'Confined (Thiem) vs unconfined (Dupuit) steady well pumping drawdown'],

  // GEOTECHNICAL ENGINEERING (9)
  ['GEOTECHNICAL ENGINEERING', 'In Situ Stresses', 5, 'Total vertical stress σ, pore pressure u, effective stress σ\' & seepage/boiling'],
  ['GEOTECHNICAL ENGINEERING', 'Soil Compressibility', 5, 'Primary consolidation settlement Cc/Cr, OCR & Terzaghi time rate Tv'],
  ['GEOTECHNICAL ENGINEERING', 'Shear Strength of Soil', 5, 'Mohr-Coulomb τ = c + σ\'tanφ, direct shear & CU/CD/UU triaxial tests'],
  ['GEOTECHNICAL ENGINEERING', 'Mohr\'s Circle', 2, 'Principal stresses σ₁/σ₃, obliquity failure plane (45°+φ/2) & pole method'],
  ['GEOTECHNICAL ENGINEERING', 'Terzaghi\'s Bearing Capacity', 5, 'General/local shear qu, Nc/Nq/Nγ shape factors, water table & net FS'],
  ['GEOTECHNICAL ENGINEERING', 'Piles', 2, 'Driven/bored single pile Qp + Qs (α/β methods) & Converse-Labarre group'],
  ['GEOTECHNICAL ENGINEERING', 'Lateral Earth Pressure', 3, 'Rankine/Coulomb Ka, Kp, Ko with surcharge, water table & c-φ backfill'],
  ['GEOTECHNICAL ENGINEERING', 'Braced Sheets', 1, 'Cantilever & anchored sheet pile embedment depth & strut loads'],
  ['GEOTECHNICAL ENGINEERING', 'Slope Stability', 1, 'Infinite slope FS, Taylor stability number & Swedish circle of slices', 'PDF rating: 1★ provisional'],
];

export const ASCENSION_TOPICS: AscensionTopicDef[] = [
  ...buildAreaTopics('MSTE', 'asc-mste', MSTE_SEEDS),
  ...buildAreaTopics('PSAD', 'asc-psad', PSAD_SEEDS),
  ...buildAreaTopics('HPGE', 'asc-hpge', HPGE_SEEDS),
];

export const ASCENSION_TOPIC_MAP: Record<string, AscensionTopicDef> = Object.fromEntries(
  ASCENSION_TOPICS.map((t) => [t.id, t])
);

export const ASCENSION_ACHIEVEMENTS: AscensionAchievementDef[] = [
  {
    id: 'ach-first-awakening',
    title: 'First Awakening',
    unlockableHunterTitle: 'Awakened Examinee',
    description: 'Complete your very first CELE topic challenge.',
    iconKey: 'awakening',
    rarity: 'Common',
    checkUnlocked: (m) => m.totalClaimed >= 1,
  },
  {
    id: 'ach-first-blood-adv',
    title: 'Red Gate Conqueror',
    unlockableHunterTitle: 'Gate Breaker',
    description: 'Clear 5 topics at Advanced Tier (30 RP) or pass 3 strict Red Gate PDF exams.',
    iconKey: 'swords',
    rarity: 'Rare',
    checkUnlocked: (m) => m.tierCounts.advanced >= 5 || m.redGateVerifiedCount >= 3,
  },
  {
    id: 'ach-shadow-gate',
    title: 'Ascension Gate Warden',
    unlockableHunterTitle: 'Shadow Gate Sovereign',
    description: 'Clear at least 5 syllabus topics via Ascension Gate PDF exam simulations.',
    iconKey: 'shield',
    rarity: 'Rare',
    checkUnlocked: (m) => m.gateVerifiedCount >= 5,
  },
  {
    id: 'ach-d-rank',
    title: 'Evolving Candidate',
    unlockableHunterTitle: 'D-Rank Apprentice',
    description: 'Reach 300 Rank Points to unlock D-Rank.',
    iconKey: 'flame',
    rarity: 'Common',
    checkUnlocked: (m) => m.effectiveRank.id !== 'E',
  },
  {
    id: 'ach-trinity-seed',
    title: 'Trinity Synchronization',
    unlockableHunterTitle: 'Tri-Area Tactician',
    description: 'Clear at least 5 topics in EACH of MSTE, PSAD, and HPGE.',
    iconKey: 'balance',
    rarity: 'Rare',
    checkUnlocked: (m) =>
      m.areas.MSTE.completed >= 5 && m.areas.PSAD.completed >= 5 && m.areas.HPGE.completed >= 5,
  },
  {
    id: 'ach-high-yield-hunter',
    title: 'High-Yield Priority Hunter',
    unlockableHunterTitle: 'PRC Trend Specialist',
    description: 'Clear 25 five-star (★★★★★) high-importance board topics.',
    iconKey: 'star',
    rarity: 'Epic',
    checkUnlocked: (m) => m.fiveStarCompleted >= 25,
  },
  {
    id: 'ach-mste-master',
    title: 'MSTE Sovereign',
    unlockableHunterTitle: 'Master of Quantitative Systems',
    description: 'Complete at least 75% (92+ topics) of MSTE.',
    iconKey: 'compass',
    rarity: 'Epic',
    checkUnlocked: (m) => m.areas.MSTE.completionPct >= 75,
  },
  {
    id: 'ach-psad-master',
    title: 'PSAD Structural Architect',
    unlockableHunterTitle: 'Lord of Steel & Concrete',
    description: 'Complete at least 75% (38+ topics) of PSAD.',
    iconKey: 'shield',
    rarity: 'Epic',
    checkUnlocked: (m) => m.areas.PSAD.completionPct >= 75,
  },
  {
    id: 'ach-hpge-master',
    title: 'HPGE Hydro-Geo Sage',
    unlockableHunterTitle: 'Warden of Flow & Earth',
    description: 'Complete at least 75% (30+ topics) of HPGE.',
    iconKey: 'book',
    rarity: 'Epic',
    checkUnlocked: (m) => m.areas.HPGE.completionPct >= 75,
  },
  {
    id: 'ach-s-rank-seal',
    title: 'S-Rank Equilibrium',
    unlockableHunterTitle: 'S-Rank Civil Sovereign',
    description: 'Unlock S-Rank with 3,700+ RP and >=60% in MSTE, PSAD, and HPGE.',
    iconKey: 'crown',
    rarity: 'Legendary',
    checkUnlocked: (m) => m.effectiveRank.id === 'S' || m.effectiveRank.id === 'NATIONAL',
  },
  {
    id: 'ach-national-monarch',
    title: 'National Level Ascendant',
    unlockableHunterTitle: 'National Level Monarch',
    description: 'Achieve 5,200+ RP AND >=90% completion across all 3 CELE areas.',
    iconKey: 'national',
    rarity: 'Mythic',
    checkUnlocked: (m) => m.effectiveRank.id === 'NATIONAL',
  },
];

export interface AreaProgressMetrics {
  area: AscensionArea;
  total: number;
  completed: number;
  remaining: number;
  completionPct: number;
  earnedRp: number;
  maxRp: number;
  requiredForSCount: number; // Math.ceil(total * 0.6) -> guarantees >= 60%
  requiredForNationalCount: number; // Math.ceil(total * 0.9) -> guarantees >= 90%
  missingForS: number;
  missingForNational: number;
  meetsSBalance: boolean;
  meetsNationalBalance: boolean;
}

export interface AscensionMetrics {
  totalTopics: number;
  totalClaimed: number;
  totalRemaining: number;
  overallCompletionPct: number;
  topicRp: number;
  assessmentRp: number;
  assessmentCount: number;
  monarchDomainCount: number;
  totalRp: number;
  maxRp: number;
  areas: Record<AscensionArea, AreaProgressMetrics>;
  tierCounts: Record<ChallengeTier, number>;
  gateVerifiedCount: number;
  redGateVerifiedCount: number;
  practiceGateVerifiedCount: number;
  fiveStarTotal: number;
  fiveStarCompleted: number;
  rpRank: HunterRankDef;
  effectiveRank: HunterRankDef;
  isBalanceLocked: boolean;
  blockedTargetRank: HunterRankDef | null;
  balanceGateTargetRank: HunterRankDef | null; // S or NATIONAL when holding at A or S
  nextRank: HunterRankDef | null;
  remainingRpForNextRank: number;
  progressPctToNextRank: number;
  unlockedAchievements: AscensionAchievementDef[];
  lockedAchievements: AscensionAchievementDef[];
}

export function isAscensionEligibleExamRecord(record: ExamScoreRecord | null | undefined): boolean {
  if (!record || record.isDeleted) return false;
  return (
    record.type === 'Evaluation Exam' ||
    record.type === 'Preboards Exam' ||
    Boolean(record.isMonarchDomain)
  );
}

/**
 * Fair RP scale calibrated against canonical syllabus topics (10/20/30 RP each, max 6,330 RP):
 * - Preboards Exam: up to 80 RP (65 scaled by percentage + 15 passing bonus at >=70%; min 5 if >0%)
 * - Evaluation Exam / Monarch Assessment: up to 50 RP (40 scaled by percentage + 10 passing bonus at >=70%; min 3 if >0%)
 */
export function computeAssessmentAscensionRp(params: { type: string; percentage: number }): number {
  const pct = Math.max(0, Math.min(100, Number(params.percentage) || 0));
  if (pct <= 0) return 0;
  if (params.type === 'Preboards Exam') {
    const base = Math.round((pct / 100) * 65);
    const passBonus = pct >= 70 ? 15 : 0;
    return Math.min(80, Math.max(5, base + passBonus));
  }
  const base = Math.round((pct / 100) * 40);
  const passBonus = pct >= 70 ? 10 : 0;
  return Math.min(50, Math.max(3, base + passBonus));
}

export function reconcileAssessmentRewards(
  rawState: AscensionState,
  examScores: ExamScoreRecord[]
): {
  nextState: AscensionState;
  changed: boolean;
  newlyAddedCount: number;
  newlyAddedRp: number;
} {
  const state = sanitizeAscensionState(rawState);
  const prevRewards = state.assessmentRewards || {};
  const nextRewards: Record<string, AscensionAssessmentReward> = {};
  const now = Date.now();

  let newlyAddedCount = 0;
  let newlyAddedRp = 0;
  let hasDiff = false;

  for (const score of examScores) {
    if (!isAscensionEligibleExamRecord(score)) continue;
    const scoreId = String(score.id || '').trim();
    if (!scoreId) continue;

    const existing = prevRewards[scoreId];
    const pct = Math.max(0, Math.min(100, Number((Number(score.percentage) || 0).toFixed(1))));
    const rpAwarded = computeAssessmentAscensionRp({ type: score.type, percentage: pct });
    const source: 'monarch-domain' | 'gradebook-scan' =
      score.isMonarchDomain || existing?.source === 'monarch-domain'
        ? 'monarch-domain'
        : 'gradebook-scan';
    const title = (score.notes || score.gateTitle || `${score.type} (${score.area})`).slice(0, 140);
    const recordedAt =
      typeof score.timestamp === 'number' && score.timestamp > 0
        ? score.timestamp
        : existing?.recordedAt || now;

    let entryChanged = false;
    if (!existing) {
      newlyAddedCount += 1;
      newlyAddedRp += rpAwarded;
      hasDiff = true;
      entryChanged = true;
    } else if (
      existing.rpAwarded !== rpAwarded ||
      existing.percentage !== pct ||
      existing.type !== score.type ||
      existing.area !== score.area ||
      existing.title !== title ||
      existing.source !== source
    ) {
      if (rpAwarded > existing.rpAwarded) {
        newlyAddedRp += rpAwarded - existing.rpAwarded;
      }
      hasDiff = true;
      entryChanged = true;
    }

    nextRewards[scoreId] = {
      scoreId,
      title,
      type: String(score.type || 'Evaluation Exam'),
      area: String(score.area || 'PSAD'),
      percentage: pct,
      rpAwarded,
      source,
      recordedAt,
      updatedAt: existing && !entryChanged ? existing.updatedAt : now,
    };
  }

  if (!hasDiff && Object.keys(prevRewards).length !== Object.keys(nextRewards).length) {
    hasDiff = true;
  }

  if (!hasDiff) {
    return {
      nextState: state,
      changed: false,
      newlyAddedCount: 0,
      newlyAddedRp: 0,
    };
  }

  return {
    nextState: sanitizeAscensionState({
      ...state,
      assessmentRewards: nextRewards,
      updatedAt: now,
      version: (state.version || 1) + 1,
    }),
    changed: true,
    newlyAddedCount,
    newlyAddedRp,
  };
}

export function createInitialAscensionState(): AscensionState {
  return {
    topicClaims: {},
    inProgressTopicIds: [],
    equippedTitleId: 'ach-first-awakening',
    equippedAvatarId: 'E-1',
    unlockedRankHistory: [{ rank: 'E', unlockedAt: Date.now(), totalRp: 0 }],
    assessmentRewards: {},
    updatedAt: Date.now(),
    version: 1,
  };
}

export const TIER_ORDER: Record<ChallengeTier, number> = {
  basic: 1,
  intermediate: 2,
  advanced: 3,
};

const SOURCE_PRIORITY: Record<'manual' | 'practice-gate' | 'red-gate', number> = {
  manual: 1,
  'practice-gate': 2,
  'red-gate': 3,
};

export interface GateQualificationResult {
  qualifiedTier: ChallengeTier | null;
  verificationSource: 'practice-gate' | 'red-gate';
  isRemediationRecommended: boolean;
  summaryReason: string;
}

/**
 * Evaluates an Ascension Gate exam performance into an eligible Ascension tier upgrade.
 * - Red Gate (strict exam simulation, no immediate answer peeks):
 *   * >=80% with >=10 items -> Advanced (30 RP)
 *   * >=60% (or >=80% on micro-sets <10 items) with >=5 items -> Intermediate (20 RP)
 *   * >=60% on very short quizzes (<5 items) -> Basic (10 RP)
 *   * <60% -> Did not qualify yet; flagged for Active Quest remediation.
 * - Practice Raid (immediate feedback drill):
 *   * >=85% with >=10 items -> Intermediate (20 RP)
 *   * >=70% -> Basic (10 RP)
 *   * <70% -> Keep practicing to unlock Basic/Intermediate RP.
 */
export function evaluateGateAscensionQualification(params: {
  mode: GateFeedbackMode;
  percentage: number;
  totalItems: number;
}): GateQualificationResult {
  const pct = Number.isFinite(params.percentage) ? params.percentage : 0;
  const items = Math.max(1, Math.floor(params.totalItems || 1));

  if (params.mode === 'red') {
    if (pct >= 80 && items >= 10) {
      return {
        qualifiedTier: 'advanced',
        verificationSource: 'red-gate',
        isRemediationRecommended: false,
        summaryReason: `Red Gate >=80% (${items} items) qualifies for Advanced Mastery (30 RP)!`,
      };
    }
    if (pct >= 60 && items >= 5) {
      return {
        qualifiedTier: 'intermediate',
        verificationSource: 'red-gate',
        isRemediationRecommended: false,
        summaryReason:
          pct >= 80
            ? `Red Gate >=80% on ${items}-item set qualifies for Intermediate (20 RP). Pass a 10+ item Red Gate at >=80% for Advanced.`
            : `Red Gate >=60% qualifies for Intermediate Mastery (20 RP)! Hit >=80% on 10+ items for Advanced (30 RP).`,
      };
    }
    if (pct >= 60) {
      return {
        qualifiedTier: 'basic',
        verificationSource: 'red-gate',
        isRemediationRecommended: false,
        summaryReason: `Short Red Gate (<5 items) at >=60% qualifies for Basic Mastery (10 RP).`,
      };
    }
    return {
      qualifiedTier: null,
      verificationSource: 'red-gate',
      isRemediationRecommended: true,
      summaryReason: `Scored ${pct.toFixed(1)}% (<60% Red Gate threshold). Topic marked as Active Quest for review.`,
    };
  }

  // Practice Raid mode (capped at Intermediate 20 RP; Advanced 30 RP requires strict Red Gate or manual derivation verification)
  if (pct >= 85 && items >= 10) {
    return {
      qualifiedTier: 'intermediate',
      verificationSource: 'practice-gate',
      isRemediationRecommended: false,
      summaryReason: `Practice Raid >=85% (${items} items) qualifies for Intermediate Mastery (20 RP)! Clear a Red Gate >=80% for Advanced (+10 RP delta).`,
    };
  }
  if (pct >= 70) {
    return {
      qualifiedTier: 'basic',
      verificationSource: 'practice-gate',
      isRemediationRecommended: false,
      summaryReason: `Practice Raid >=70% qualifies for Basic Mastery (10 RP)! Hit >=85% (10+ items) for Intermediate or clear a Red Gate for up to 30 RP.`,
    };
  }
  return {
    qualifiedTier: null,
    verificationSource: 'practice-gate',
    isRemediationRecommended: false,
    summaryReason: `Scored ${pct.toFixed(1)}% in Practice Raid (need >=70% to qualify for Ascension RP).`,
  };
}

export function getUpgradeableTiers(existingClaim?: AscensionTopicClaim | null): ChallengeTier[] {
  if (!existingClaim) return ['basic', 'intermediate', 'advanced'];
  if (existingClaim.tier === 'basic') return ['intermediate', 'advanced'];
  if (existingClaim.tier === 'intermediate') return ['advanced'];
  return [];
}

export function getTierUpgradeDelta(
  existingClaim: AscensionTopicClaim | null | undefined,
  targetTier: ChallengeTier
): number {
  const targetRp = CHALLENGE_TIERS[targetTier].rp;
  if (!existingClaim) return targetRp;
  return Math.max(0, targetRp - existingClaim.rpAwarded);
}

/**
 * Sanitizes and validates an arbitrary AscensionState payload against canonical 211 topic IDs
 * and fixed tier RP awards (10/20/30) so score manipulation or duplicate claims are impossible.
 */
export function sanitizeAscensionState(raw: unknown): AscensionState {
  const base = createInitialAscensionState();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AscensionState>;

  const validClaims: Record<string, AscensionTopicClaim> = {};
  if (obj.topicClaims && typeof obj.topicClaims === 'object') {
    for (const [topicId, claim] of Object.entries(obj.topicClaims)) {
      const def = ASCENSION_TOPIC_MAP[topicId];
      if (!def || !claim || typeof claim !== 'object') continue;
      if (claim.isDeleted === true) continue;

      const tier: ChallengeTier =
        claim.tier === 'basic' || claim.tier === 'intermediate' || claim.tier === 'advanced'
          ? claim.tier
          : 'basic';
      const expectedRp = CHALLENGE_TIERS[tier].rp;
      const initialTier: ChallengeTier =
        claim.initialTier === 'basic' ||
        claim.initialTier === 'intermediate' ||
        claim.initialTier === 'advanced'
          ? claim.initialTier
          : tier;

      const verificationSource =
        claim.verificationSource === 'red-gate' ||
        claim.verificationSource === 'practice-gate' ||
        claim.verificationSource === 'manual'
          ? claim.verificationSource
          : 'manual';

      validClaims[topicId] = {
        id: typeof claim.id === 'string' && claim.id ? claim.id : def.id,
        topicId: def.id,
        area: def.area,
        tier,
        rpAwarded: expectedRp, // strictly derive RP from verified tier, capped at 30 RP max
        completedAt: typeof claim.completedAt === 'number' && claim.completedAt > 0 ? claim.completedAt : Date.now(),
        updatedAt: typeof claim.updatedAt === 'number' && claim.updatedAt > 0 ? claim.updatedAt : Date.now(),
        userId: typeof claim.userId === 'string' ? claim.userId : undefined,
        initialTier,
        upgradeCount:
          typeof claim.upgradeCount === 'number' && claim.upgradeCount >= 0
            ? Math.min(2, Math.floor(claim.upgradeCount))
            : 0,
        isDeleted: false,
        version: typeof claim.version === 'number' && claim.version > 0 ? Math.floor(claim.version) : 1,
        note: typeof claim.note === 'string' ? claim.note.slice(0, 600) : undefined,
        verificationMode:
          claim.verificationMode === 'drill' ||
          claim.verificationMode === 'derivation' ||
          claim.verificationMode === 'concept'
            ? claim.verificationMode
            : undefined,
        verificationSource,
        gateId: typeof claim.gateId === 'string' && claim.gateId ? claim.gateId.slice(0, 128) : undefined,
        bestGateScore:
          typeof claim.bestGateScore === 'number' &&
          Number.isFinite(claim.bestGateScore) &&
          claim.bestGateScore >= 0 &&
          claim.bestGateScore <= 100
            ? Number(claim.bestGateScore.toFixed(1))
            : undefined,
        gateClearedAt:
          typeof claim.gateClearedAt === 'number' && claim.gateClearedAt > 0 ? claim.gateClearedAt : undefined,
      };
    }
  }

  const inProgressSet = new Set<string>();
  if (Array.isArray(obj.inProgressTopicIds)) {
    for (const id of obj.inProgressTopicIds) {
      if (typeof id === 'string' && ASCENSION_TOPIC_MAP[id] && !validClaims[id]) {
        inProgressSet.add(id);
      }
    }
  }

  const historyMap = new Map<HunterRankId, { rank: HunterRankId; unlockedAt: number; totalRp: number }>();
  historyMap.set('E', { rank: 'E', unlockedAt: Date.now(), totalRp: 0 });
  if (Array.isArray(obj.unlockedRankHistory)) {
    for (const entry of obj.unlockedRankHistory) {
      if (entry && HUNTER_RANKS.some((r) => r.id === entry.rank)) {
        const existing = historyMap.get(entry.rank);
        if (!existing || entry.unlockedAt < existing.unlockedAt) {
          historyMap.set(entry.rank, {
            rank: entry.rank,
            unlockedAt: typeof entry.unlockedAt === 'number' ? entry.unlockedAt : Date.now(),
            totalRp: typeof entry.totalRp === 'number' ? entry.totalRp : 0,
          });
        }
      }
    }
  }

  const validAssessmentRewards: Record<string, AscensionAssessmentReward> = {};
  if (obj.assessmentRewards && typeof obj.assessmentRewards === 'object') {
    for (const [key, entry] of Object.entries(obj.assessmentRewards)) {
      if (!key || !entry || typeof entry !== 'object') continue;
      const scoreId = typeof entry.scoreId === 'string' && entry.scoreId ? entry.scoreId : key;
      const entryType = typeof entry.type === 'string' && entry.type ? entry.type : 'Evaluation Exam';
      const pct =
        typeof entry.percentage === 'number' && Number.isFinite(entry.percentage)
          ? Math.max(0, Math.min(100, Number(entry.percentage.toFixed(1))))
          : 0;
      const canonicalRp = computeAssessmentAscensionRp({ type: entryType, percentage: pct });
      validAssessmentRewards[scoreId] = {
        scoreId,
        title: typeof entry.title === 'string' && entry.title ? entry.title.slice(0, 140) : entryType,
        type: entryType,
        area: typeof entry.area === 'string' && entry.area ? entry.area : 'PSAD',
        percentage: pct,
        rpAwarded: canonicalRp,
        source: entry.source === 'monarch-domain' ? 'monarch-domain' : 'gradebook-scan',
        recordedAt: typeof entry.recordedAt === 'number' && entry.recordedAt > 0 ? entry.recordedAt : Date.now(),
        updatedAt: typeof entry.updatedAt === 'number' && entry.updatedAt > 0 ? entry.updatedAt : Date.now(),
      };
    }
  }

  return {
    topicClaims: validClaims,
    inProgressTopicIds: Array.from(inProgressSet),
    equippedTitleId: typeof obj.equippedTitleId === 'string' ? obj.equippedTitleId : 'ach-first-awakening',
    equippedAvatarId:
      typeof obj.equippedAvatarId === 'string' && obj.equippedAvatarId.length <= 40
        ? obj.equippedAvatarId
        : undefined,
    unlockedRankHistory: Array.from(historyMap.values()),
    assessmentRewards: validAssessmentRewards,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    version: typeof obj.version === 'number' ? obj.version : 1,
  };
}

/**
 * Union-merges cloud and local AscensionState cleanly:
 * - Never duplicates topics beyond 30 RP/topic.
 * - Preserves tier upgrades (`advanced` > `intermediate` > `basic`) across devices so upgrades never regress.
 * - Preserves highest Gate score and strongest verification provenance (`red-gate` > `practice-gate` > `manual`).
 */
export function mergeAscensionStates(cloudRaw: unknown, localRaw: unknown): AscensionState {
  const cloud = sanitizeAscensionState(cloudRaw);
  const local = sanitizeAscensionState(localRaw);

  const mergedClaims: Record<string, AscensionTopicClaim> = { ...cloud.topicClaims };
  for (const [topicId, localClaim] of Object.entries(local.topicClaims)) {
    const cloudClaim = mergedClaims[topicId];
    if (!cloudClaim) {
      mergedClaims[topicId] = localClaim;
      continue;
    }

    const earliestCompleted = Math.min(cloudClaim.completedAt, localClaim.completedAt);
    const localTierOrder = TIER_ORDER[localClaim.tier] || 1;
    const cloudTierOrder = TIER_ORDER[cloudClaim.tier] || 1;
    const localSrc = localClaim.verificationSource || 'manual';
    const cloudSrc = cloudClaim.verificationSource || 'manual';
    const strongerSource =
      SOURCE_PRIORITY[localSrc] >= SOURCE_PRIORITY[cloudSrc] ? localSrc : cloudSrc;
    const maxGateScore =
      typeof localClaim.bestGateScore === 'number' && typeof cloudClaim.bestGateScore === 'number'
        ? Math.max(localClaim.bestGateScore, cloudClaim.bestGateScore)
        : localClaim.bestGateScore ?? cloudClaim.bestGateScore;
    const mergedGateId =
      SOURCE_PRIORITY[localSrc] >= SOURCE_PRIORITY[cloudSrc]
        ? localClaim.gateId || cloudClaim.gateId
        : cloudClaim.gateId || localClaim.gateId;
    const latestGateClearedAt =
      typeof localClaim.gateClearedAt === 'number' && typeof cloudClaim.gateClearedAt === 'number'
        ? Math.max(localClaim.gateClearedAt, cloudClaim.gateClearedAt)
        : localClaim.gateClearedAt ?? cloudClaim.gateClearedAt;

    if (localTierOrder > cloudTierOrder) {
      mergedClaims[topicId] = {
        ...localClaim,
        completedAt: earliestCompleted,
        initialTier: cloudClaim.initialTier || cloudClaim.tier,
        verificationSource: strongerSource,
        gateId: mergedGateId,
        bestGateScore: maxGateScore,
        gateClearedAt: latestGateClearedAt,
        version: Math.max(cloudClaim.version || 1, localClaim.version || 1),
      };
    } else if (cloudTierOrder > localTierOrder) {
      mergedClaims[topicId] = {
        ...cloudClaim,
        completedAt: earliestCompleted,
        initialTier: localClaim.initialTier || cloudClaim.initialTier || localClaim.tier,
        verificationSource: strongerSource,
        gateId: mergedGateId,
        bestGateScore: maxGateScore,
        gateClearedAt: latestGateClearedAt,
        version: Math.max(cloudClaim.version || 1, localClaim.version || 1),
      };
    } else if ((localClaim.updatedAt || 0) > (cloudClaim.updatedAt || 0)) {
      mergedClaims[topicId] = {
        ...localClaim,
        completedAt: earliestCompleted,
        verificationSource: strongerSource,
        gateId: mergedGateId,
        bestGateScore: maxGateScore,
        gateClearedAt: latestGateClearedAt,
        version: Math.max(cloudClaim.version || 1, localClaim.version || 1),
      };
    } else {
      mergedClaims[topicId] = {
        ...cloudClaim,
        completedAt: earliestCompleted,
        verificationSource: strongerSource,
        gateId: mergedGateId,
        bestGateScore: maxGateScore,
        gateClearedAt: latestGateClearedAt,
      };
    }
  }

  const inProgress = Array.from(
    new Set([...cloud.inProgressTopicIds, ...local.inProgressTopicIds])
  ).filter((id) => !mergedClaims[id]);

  const historyMap = new Map<HunterRankId, { rank: HunterRankId; unlockedAt: number; totalRp: number }>();
  [...cloud.unlockedRankHistory, ...local.unlockedRankHistory].forEach((entry) => {
    const existing = historyMap.get(entry.rank);
    if (!existing || entry.unlockedAt < existing.unlockedAt) {
      historyMap.set(entry.rank, entry);
    }
  });

  const equippedTitleId =
    (local.updatedAt || 0) > (cloud.updatedAt || 0)
      ? local.equippedTitleId
      : cloud.equippedTitleId || local.equippedTitleId;

  const equippedAvatarId =
    (local.updatedAt || 0) > (cloud.updatedAt || 0)
      ? local.equippedAvatarId || cloud.equippedAvatarId
      : cloud.equippedAvatarId || local.equippedAvatarId;

  const mergedAssessmentRewards: Record<string, AscensionAssessmentReward> = {
    ...(cloud.assessmentRewards || {}),
  };
  for (const [scoreId, localReward] of Object.entries(local.assessmentRewards || {})) {
    const cloudReward = mergedAssessmentRewards[scoreId];
    if (!cloudReward) {
      mergedAssessmentRewards[scoreId] = localReward;
      continue;
    }
    const useLocal = (localReward.updatedAt || 0) >= (cloudReward.updatedAt || 0);
    mergedAssessmentRewards[scoreId] = {
      ...(useLocal ? localReward : cloudReward),
      source:
        localReward.source === 'monarch-domain' || cloudReward.source === 'monarch-domain'
          ? 'monarch-domain'
          : 'gradebook-scan',
    };
  }

  return sanitizeAscensionState({
    topicClaims: mergedClaims,
    inProgressTopicIds: inProgress,
    equippedTitleId,
    equippedAvatarId,
    unlockedRankHistory: Array.from(historyMap.values()),
    assessmentRewards: mergedAssessmentRewards,
    updatedAt: Math.max(cloud.updatedAt || 0, local.updatedAt || 0, Date.now()),
    version: Math.max(cloud.version || 1, local.version || 1),
  });
}

/**
 * Computes all real-time rank, RP, balance seal, area completion, and achievement metrics.
 */
export function computeAscensionMetrics(rawState: AscensionState): AscensionMetrics {
  const state = sanitizeAscensionState(rawState);

  const areaCompleted: Record<AscensionArea, number> = { MSTE: 0, PSAD: 0, HPGE: 0 };
  const areaEarnedRp: Record<AscensionArea, number> = { MSTE: 0, PSAD: 0, HPGE: 0 };
  const tierCounts: Record<ChallengeTier, number> = { basic: 0, intermediate: 0, advanced: 0 };

  let topicRp = 0;
  let totalClaimed = 0;
  let fiveStarCompleted = 0;
  let gateVerifiedCount = 0;
  let redGateVerifiedCount = 0;
  let practiceGateVerifiedCount = 0;

  for (const claim of Object.values(state.topicClaims)) {
    const topic = ASCENSION_TOPIC_MAP[claim.topicId];
    if (!topic) continue;
    totalClaimed += 1;
    topicRp += claim.rpAwarded;
    areaCompleted[topic.area] += 1;
    areaEarnedRp[topic.area] += claim.rpAwarded;
    tierCounts[claim.tier] += 1;
    if (topic.starRating === 5) {
      fiveStarCompleted += 1;
    }
    if (claim.verificationSource === 'red-gate') {
      redGateVerifiedCount += 1;
      gateVerifiedCount += 1;
    } else if (claim.verificationSource === 'practice-gate') {
      practiceGateVerifiedCount += 1;
      gateVerifiedCount += 1;
    }
  }

  const rewardEntries = Object.values(state.assessmentRewards || {});
  const assessmentCount = rewardEntries.length;
  let assessmentRp = 0;
  let monarchDomainCount = 0;
  for (const reward of rewardEntries) {
    assessmentRp += reward.rpAwarded;
    if (reward.source === 'monarch-domain') {
      monarchDomainCount += 1;
    }
  }
  const totalRp = topicRp + assessmentRp;

  const fiveStarTotal = ASCENSION_TOPICS.filter((t) => t.starRating === 5).length;

  const buildAreaMetric = (area: AscensionArea): AreaProgressMetrics => {
    const total = AREA_META[area].totalTopics;
    const completed = areaCompleted[area];
    const remaining = Math.max(0, total - completed);
    const completionPct = Number(((completed / total) * 100).toFixed(1));
    const requiredForSCount = Math.ceil(total * 0.6);
    const requiredForNationalCount = Math.ceil(total * 0.9);
    const meetsSBalance = completionPct >= 60;
    const meetsNationalBalance = completionPct >= 90;

    return {
      area,
      total,
      completed,
      remaining,
      completionPct,
      earnedRp: areaEarnedRp[area],
      maxRp: AREA_META[area].maxRp,
      requiredForSCount,
      requiredForNationalCount,
      missingForS: Math.max(0, requiredForSCount - completed),
      missingForNational: Math.max(0, requiredForNationalCount - completed),
      meetsSBalance,
      meetsNationalBalance,
    };
  };

  const areas: Record<AscensionArea, AreaProgressMetrics> = {
    MSTE: buildAreaMetric('MSTE'),
    PSAD: buildAreaMetric('PSAD'),
    HPGE: buildAreaMetric('HPGE'),
  };

  const allMeetSBalance =
    areas.MSTE.meetsSBalance && areas.PSAD.meetsSBalance && areas.HPGE.meetsSBalance;
  const allMeetNationalBalance =
    areas.MSTE.meetsNationalBalance &&
    areas.PSAD.meetsNationalBalance &&
    areas.HPGE.meetsNationalBalance;

  // Raw rank strictly by accumulated RP
  let rpRank = HUNTER_RANKS[0];
  for (const r of HUNTER_RANKS) {
    if (totalRp >= r.minRp) {
      rpRank = r;
    }
  }

  // Enforce Balanced Rank Advancement Gate on S-Rank (>=60% each) and National Level (>=90% each)
  let effectiveRank = HUNTER_RANKS[0];
  for (const r of HUNTER_RANKS) {
    if (totalRp < r.minRp) continue;
    if (r.id === 'S' && !allMeetSBalance) continue;
    if (r.id === 'NATIONAL' && !allMeetNationalBalance) continue;
    effectiveRank = r;
  }

  const isBalanceLocked = rpRank.id !== effectiveRank.id;
  const blockedTargetRank = isBalanceLocked ? rpRank : null;

  const effectiveIdx = HUNTER_RANKS.findIndex((r) => r.id === effectiveRank.id);
  const nextRank = effectiveIdx >= 0 && effectiveIdx < HUNTER_RANKS.length - 1 ? HUNTER_RANKS[effectiveIdx + 1] : null;
  const balanceGateTargetRank =
    nextRank && (nextRank.id === 'S' || nextRank.id === 'NATIONAL') ? nextRank : null;

  const remainingRpForNextRank = nextRank ? Math.max(0, nextRank.minRp - totalRp) : 0;

  let progressPctToNextRank = 100;
  if (nextRank) {
    const floorRp = effectiveRank.minRp;
    const span = Math.max(1, nextRank.minRp - floorRp);
    progressPctToNextRank = Math.min(100, Math.max(0, ((totalRp - floorRp) / span) * 100));
  }

  const totalTopics = ASCENSION_TOPICS.length; // 211
  const totalRemaining = Math.max(0, totalTopics - totalClaimed);
  const overallCompletionPct = Number(((totalClaimed / totalTopics) * 100).toFixed(1));

  const baseMetrics: AscensionMetrics = {
    totalTopics,
    totalClaimed,
    totalRemaining,
    overallCompletionPct,
    topicRp,
    assessmentRp,
    assessmentCount,
    monarchDomainCount,
    totalRp,
    maxRp: MAX_TOTAL_RP,
    areas,
    tierCounts,
    gateVerifiedCount,
    redGateVerifiedCount,
    practiceGateVerifiedCount,
    fiveStarTotal,
    fiveStarCompleted,
    rpRank,
    effectiveRank,
    isBalanceLocked,
    blockedTargetRank,
    balanceGateTargetRank,
    nextRank,
    remainingRpForNextRank,
    progressPctToNextRank,
    unlockedAchievements: [],
    lockedAchievements: [],
  };

  const unlockedAchievements = ASCENSION_ACHIEVEMENTS.filter((a) => a.checkUnlocked(baseMetrics));
  const lockedAchievements = ASCENSION_ACHIEVEMENTS.filter((a) => !a.checkUnlocked(baseMetrics));

  return {
    ...baseMetrics,
    unlockedAchievements,
    lockedAchievements,
  };
}

/**
 * Recommends the highest-yield un-cleared (or upgradeable) topic prioritizing
 * whichever CELE area is currently furthest behind balanced completion goals.
 */
export function getNextRecommendedTopics(
  metrics: AscensionMetrics,
  state: AscensionState,
  limit: number = 3
): AscensionTopicDef[] {
  const areaOrder = (['MSTE', 'PSAD', 'HPGE'] as AscensionArea[]).sort(
    (a, b) => metrics.areas[a].completionPct - metrics.areas[b].completionPct
  );
  const bottleneckArea = areaOrder[0];

  const unclaimed = ASCENSION_TOPICS.filter((t) => !state.topicClaims[t.id]);
  if (unclaimed.length === 0) return [];

  const sorted = [...unclaimed].sort((a, b) => {
    const aBottleneck = a.area === bottleneckArea ? 1 : 0;
    const bBottleneck = b.area === bottleneckArea ? 1 : 0;
    if (aBottleneck !== bBottleneck) return bBottleneck - aBottleneck;

    const aStar = a.starRating ?? 3;
    const bStar = b.starRating ?? 3;
    if (aStar !== bStar) return bStar - aStar;

    return a.topicNo - b.topicNo;
  });

  return sorted.slice(0, limit);
}

