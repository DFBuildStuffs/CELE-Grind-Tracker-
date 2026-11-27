import {
  ActiveGateExamSession,
  AscensionGateKey,
  AscensionState,
  ExamScoreRecord,
  LedgerEntry,
  StreakState,
  StudyLogRecord,
  UserProfile,
} from '../types';
import type { AscensionMetrics } from './ascensionData';

export type StatKey =
  | 'SPEED'
  | 'ACCURACY'
  | 'ENDURANCE'
  | 'LOGIC'
  | 'PROBLEM_SOLVING';

export type StatGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E';

export interface HunterStatAttribute {
  key: StatKey;
  code: string;
  label: string;
  fullTitle: string;
  value: number;
  fullMark: number;
  grade: StatGrade;
  primaryMetric: string;
  detailLine: string;
  howComputed: string;
  improvementActionLabel: string;
  improvementActionTarget: 'gate' | 'timer' | 'ledger' | 'tree';
}

export interface HunterSystemStats {
  level: number;
  xpIntoLevel: number;
  xpPerLevel: number;
  hunterJob: string;
  combatPower: number;
  hpPct: number;
  mpPct: number;
  fatiguePct: number;
  attributes: HunterStatAttribute[];
  strongestAttribute: HunterStatAttribute;
  weakestAttribute: HunterStatAttribute;
  hasTimedExamData: boolean;
  hasExamAccuracyData: boolean;
  summaryTelemetry: {
    totalStudyHours: number;
    timedGateCount: number;
    avgSecondsPerItem: number | null;
    avgExamAccuracyPct: number | null;
    triAreaBalancePct: number;
    todayHours: number;
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function getStatGrade(score: number): StatGrade {
  if (score >= 88) return 'S';
  if (score >= 74) return 'A';
  if (score >= 58) return 'B';
  if (score >= 42) return 'C';
  if (score >= 25) return 'D';
  return 'E';
}

function formatPace(secondsPerItem: number): string {
  const safe = Math.max(1, Math.round(secondsPerItem));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m === 0) return `${s}s/item`;
  return `${m}m ${String(s).padStart(2, '0')}s/item`;
}

export interface ComputeHunterSystemStatsInput {
  ascensionMetrics: AscensionMetrics;
  ascensionState?: AscensionState;
  examScores: ExamScoreRecord[];
  studyLogs: StudyLogRecord[];
  streak: StreakState;
  ledgerEntries: LedgerEntry[];
  gateTimerSeconds: number;
  generalStudySeconds: number;
  userProfile: UserProfile;
  gateKeys?: AscensionGateKey[];
  activeGateExam?: ActiveGateExamSession | null;
}

export function computeHunterSystemStats(
  input: ComputeHunterSystemStatsInput
): HunterSystemStats {
  const {
    ascensionMetrics,
    ascensionState,
    examScores,
    studyLogs,
    streak,
    ledgerEntries,
    gateTimerSeconds,
    generalStudySeconds,
    userProfile,
    gateKeys = [],
    activeGateExam = null,
  } = input;

  const activeLogs = studyLogs.filter((l) => !l.isDeleted);
  const activeExams = examScores.filter((e) => !e.isDeleted);
  const activeLedger = ledgerEntries.filter((l) => !l.isDeleted);
  const activeClaims = ascensionState
    ? Object.values(ascensionState.topicClaims).filter((c) => !c.isDeleted)
    : [];

  // -------------------------------------------------------------------------
  // 1. SPEED — Answering Pace across completed, checkpointed & active Gate runs
  // -------------------------------------------------------------------------
  const timedExams = activeExams.filter(
    (e) =>
      typeof e.gateElapsedSeconds === 'number' &&
      e.gateElapsedSeconds > 0 &&
      e.totalItems > 0
  );

  let totalTimedSecs = 0;
  let totalTimedItems = 0;
  let weightedTimedPctSum = 0;
  let weightedAccuracyItems = 0;
  for (const ex of timedExams) {
    totalTimedSecs += ex.gateElapsedSeconds || 0;
    totalTimedItems += ex.totalItems;
    weightedTimedPctSum += (ex.percentage || 0) * ex.totalItems;
    weightedAccuracyItems += ex.totalItems;
  }

  // Also include accumulated quest time + answered items from unfinished savedProgress & live activeGateExam
  let inProgressTimedRuns = 0;
  const activeGateId = activeGateExam?.gate.id || null;

  if (activeGateExam && activeGateExam.elapsedSeconds > 0) {
    const activeAnswered = Object.entries(activeGateExam.userAnswers || {}).filter(([, ans]) => Boolean(ans));
    if (activeAnswered.length > 0) {
      inProgressTimedRuns += 1;
      totalTimedSecs += activeGateExam.elapsedSeconds;
      totalTimedItems += activeAnswered.length;
      const key = activeGateExam.gate.answerKey || {};
      let keyedTotal = 0;
      let keyedCorrect = 0;
      for (const [itemStr, choice] of activeAnswered) {
        const official = key[Number(itemStr)];
        if (official) {
          keyedTotal += 1;
          if (choice === official) keyedCorrect += 1;
        }
      }
      if (keyedTotal > 0) {
        weightedTimedPctSum += (keyedCorrect / keyedTotal) * 100 * keyedTotal;
        weightedAccuracyItems += keyedTotal;
      }
    }
  }

  for (const g of gateKeys) {
    if (activeGateId && g.id === activeGateId) continue;
    const sp = g.savedProgress;
    if (!sp || !sp.elapsedSeconds || sp.elapsedSeconds <= 0) continue;
    const savedAnswered = Object.entries(sp.userAnswers || {}).filter(([, ans]) => Boolean(ans));
    if (savedAnswered.length === 0) continue;
    inProgressTimedRuns += 1;
    totalTimedSecs += sp.elapsedSeconds;
    totalTimedItems += savedAnswered.length;
    const key = g.answerKey || {};
    let keyedTotal = 0;
    let keyedCorrect = 0;
    for (const [itemStr, choice] of savedAnswered) {
      const official = key[Number(itemStr)];
      if (official) {
        keyedTotal += 1;
        if (choice === official) keyedCorrect += 1;
      }
    }
    if (keyedTotal > 0) {
      weightedTimedPctSum += (keyedCorrect / keyedTotal) * 100 * keyedTotal;
      weightedAccuracyItems += keyedTotal;
    }
  }

  const timedRunCount = timedExams.length + inProgressTimedRuns;
  const avgSecondsPerItem =
    totalTimedItems > 0 ? totalTimedSecs / totalTimedItems : null;
  const timedAccuracy =
    weightedAccuracyItems > 0 ? weightedTimedPctSum / weightedAccuracyItems : 70;

  let speedScore = 14;
  let speedPrimary = 'No timed Gate runs yet';
  let speedDetail =
    'Enter a timed Ascension Gate exam to calibrate your answering pace';

  if (avgSecondsPerItem !== null) {
    // 180s/item (3m PRC pace) = 70 pts; 60s/item = 94 pts; 360s/item = 36 pts
    const rawPaceScore = clamp(104 - (avgSecondsPerItem / 180) * 34, 18, 95);
    const accuracyScale =
      timedAccuracy >= 60 ? clamp((timedAccuracy - 60) / 40, 0, 1) * 5 : -8;
    speedScore = Math.round(clamp(rawPaceScore + accuracyScale, 15, 99));
    speedPrimary = formatPace(avgSecondsPerItem);
    const itemsPerHour =
      Math.round((3600 / Math.max(1, avgSecondsPerItem)) * 10) / 10;
    speedDetail =
      inProgressTimedRuns > 0 && timedExams.length === 0
        ? `${itemsPerHour} items/hr · ${inProgressTimedRuns} active/saved Gate quest${
            inProgressTimedRuns > 1 ? 's' : ''
          }`
        : `${itemsPerHour} items/hr · ${timedRunCount} timed Gate run${
            timedRunCount > 1 ? 's' : ''
          }`;
  } else {
    const solvedCount =
      (userProfile.problemsAnswered || 0) +
      (userProfile.termsAnswered || 0) +
      activeExams.reduce((acc, e) => acc + (e.totalItems || 0), 0);
    if (solvedCount > 0) {
      speedScore = Math.round(clamp(16 + Math.sqrt(solvedCount) * 2.2, 16, 48));
      speedPrimary = `${solvedCount.toLocaleString()} items solved`;
      speedDetail = 'Answer items in a timed Ascension Gate quest for exact sec/item speed';
    } else if (gateTimerSeconds >= 60) {
      const gateMins = Math.round(gateTimerSeconds / 60);
      speedScore = Math.round(clamp(16 + Math.sqrt(gateMins) * 2.1, 16, 40));
      speedPrimary = `${gateMins}m Gate timer`;
      speedDetail = 'Mark Scantron answers in Ascension Gate to calibrate sec/item speed';
    }
  }

  // -------------------------------------------------------------------------
  // 2. ACCURACY — Weighted Gradebook & Gate Exam Precision
  // -------------------------------------------------------------------------
  const validScoredExams = activeExams.filter(
    (e) =>
      typeof e.percentage === 'number' &&
      Number.isFinite(e.percentage) &&
      e.totalItems > 0
  );

  let accuracyScore = 12;
  let accuracyPrimary = '0 exams logged';
  let accuracyDetail =
    'Submit an Ascension Gate or Gradebook score to measure accuracy';
  let avgExamAccuracyPct: number | null = null;

  if (validScoredExams.length > 0) {
    let weightedSum = 0;
    let weightTotal = 0;
    let bestPct = 0;
    let rawSum = 0;

    for (const ex of validScoredExams) {
      const w =
        ex.gateMode === 'red' ||
        ex.type === 'Preboards Exam' ||
        ex.type === 'Mockboard'
          ? 1.35
          : 1.0;
      weightedSum += ex.percentage * w;
      weightTotal += w;
      rawSum += ex.percentage;
      if (ex.percentage > bestPct) bestPct = ex.percentage;
    }

    const weightedAvg = weightedSum / weightTotal;
    avgExamAccuracyPct = Number((rawSum / validScoredExams.length).toFixed(1));
    const volumeConfidence = Math.min(4, validScoredExams.length * 0.5);
    accuracyScore = Math.round(
      clamp(weightedAvg * 0.96 + volumeConfidence, 15, 99)
    );
    accuracyPrimary = `${avgExamAccuracyPct.toFixed(1)}% avg`;
    accuracyDetail = `Best ${bestPct.toFixed(0)}% across ${
      validScoredExams.length
    } exam${validScoredExams.length > 1 ? 's' : ''}`;
  }

  // -------------------------------------------------------------------------
  // 3. ENDURANCE — Study Stamina, Peak Day Grind & Streak Consistency
  // -------------------------------------------------------------------------
  const nonGateLoggedHours = activeLogs
    .filter((l) => l.engine !== 'Ascension Gate')
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
  const gateLoggedHours = activeLogs
    .filter((l) => l.engine === 'Ascension Gate')
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
  const studyHoursCombined = Math.max(nonGateLoggedHours, generalStudySeconds / 3600);
  const gateHours = Math.max(gateLoggedHours, gateTimerSeconds / 3600);
  const totalStudyHours = Number((studyHoursCombined + gateHours).toFixed(1));

  const hoursByDate = new Map<string, number>();
  for (const log of activeLogs) {
    hoursByDate.set(
      log.date,
      (hoursByDate.get(log.date) || 0) + (Number(log.hours) || 0)
    );
  }
  const peakDayHours =
    hoursByDate.size > 0 ? Math.max(...hoursByDate.values()) : 0;
  const nowDate = new Date();
  const todayStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(nowDate.getDate()).padStart(2, '0')}`;
  const todayHours = Number((hoursByDate.get(todayStr) || 0).toFixed(1));

  const enduranceHoursPart =
    totalStudyHours > 0 ? Math.min(56, Math.sqrt(totalStudyHours / 180) * 56) : 0;
  const peakBonus = Math.min(10, (peakDayHours / 8) * 10);
  const streakBonus = Math.min(
    23,
    Math.sqrt(Math.max(0, streak.currentStreak) / 30) * 16 +
      Math.min(7, streak.activeDates.length * 0.35)
  );
  const enduranceScore = Math.round(
    clamp(10 + enduranceHoursPart + peakBonus + streakBonus, 10, 99)
  );
  const endurancePrimary = `${totalStudyHours.toFixed(1)}h · ${streak.currentStreak}d streak`;
  const enduranceDetail =
    peakDayHours > 0
      ? `Peak ${peakDayHours.toFixed(1)}h/day · Best ${streak.longestStreak}d streak`
      : 'Log study shifts or Gate sessions to build grind endurance';

  // -------------------------------------------------------------------------
  // 4. LOGIC — Analytical Syllabus Mastery, Derivations & Tri-Area Parity
  // -------------------------------------------------------------------------
  const areaPcts = [
    ascensionMetrics.areas.MSTE.completionPct,
    ascensionMetrics.areas.PSAD.completionPct,
    ascensionMetrics.areas.HPGE.completionPct,
  ];
  const spread = Math.max(...areaPcts) - Math.min(...areaPcts);
  const triAreaBalancePct =
    ascensionMetrics.totalClaimed > 0
      ? Math.round(clamp(100 - spread, 0, 100))
      : 100;

  const rpRatio =
    ascensionMetrics.maxRp > 0
      ? Math.min(1, Math.max(0, ascensionMetrics.totalRp / ascensionMetrics.maxRp))
      : 0;
  const fiveStarRatio =
    ascensionMetrics.fiveStarTotal > 0
      ? ascensionMetrics.fiveStarCompleted / ascensionMetrics.fiveStarTotal
      : 0;
  const analyticalClaimsCount = activeClaims.filter(
    (c) => c.verificationMode === 'derivation' || c.verificationMode === 'concept'
  ).length;
  const analyticalAreaAvg =
    (ascensionMetrics.areas.MSTE.completionPct +
      ascensionMetrics.areas.PSAD.completionPct) /
    200;

  const logicBalanceContribution =
    ascensionMetrics.totalClaimed > 0 ? (triAreaBalancePct / 100) * 12 : 0;
  const logicScore = Math.round(
    clamp(
      12 +
        rpRatio * 42 +
        fiveStarRatio * 15 +
        analyticalAreaAvg * 14 +
        Math.min(12, analyticalClaimsCount * 1.5) +
        logicBalanceContribution,
      12,
      99
    )
  );
  const logicPrimary = `${ascensionMetrics.totalClaimed}/${ascensionMetrics.totalTopics} topics · ${triAreaBalancePct}% sync`;
  const logicDetail = `${ascensionMetrics.fiveStarCompleted}/${ascensionMetrics.fiveStarTotal} 5★ Must-Master · ${analyticalClaimsCount} derivation/concept clears`;

  // -------------------------------------------------------------------------
  // 5. PROBLEM-SOLVING — Red Gates, Advanced Solves & Ledger Diagnostics
  // -------------------------------------------------------------------------
  const advCount = ascensionMetrics.tierCounts.advanced;
  const redGateCount = ascensionMetrics.redGateVerifiedCount;
  const practiceGateCount =
    ascensionMetrics.gateVerifiedCount - ascensionMetrics.redGateVerifiedCount;
  const drillClaimsCount = activeClaims.filter(
    (c) => c.verificationMode === 'drill'
  ).length;
  const gatePassCount = gateKeys.filter((g) => (g.bestScore ?? 0) >= 70).length;
  const highEvalCount = validScoredExams.filter(
    (e) =>
      e.percentage >= 75 &&
      (e.gateMode === 'red' ||
        e.type === 'Preboards Exam' ||
        e.type === 'Evaluation Exam')
  ).length;

  const problemSolvingProgress =
    Math.min(28, advCount * 2.2) +
    Math.min(24, redGateCount * 4 + Math.max(0, practiceGateCount) * 2) +
    Math.min(16, gatePassCount * 3.2) +
    Math.min(12, activeLedger.length * 0.8 + drillClaimsCount * 0.8) +
    Math.min(10, highEvalCount * 2.5);
  const problemSolvingScore = Math.round(
    clamp(10 + problemSolvingProgress, 10, 99)
  );
  const problemSolvingPrimary = `${advCount} Adv · ${redGateCount} Red Gate`;
  const problemSolvingDetail = `${activeLedger.length} Ledger solves · ${gatePassCount} Gate Keys ≥70%`;

  const attributes: HunterStatAttribute[] = [
    {
      key: 'SPEED',
      code: 'SPD',
      label: 'Speed',
      fullTitle: 'Answering Speed',
      value: speedScore,
      fullMark: 100,
      grade: getStatGrade(speedScore),
      primaryMetric: speedPrimary,
      detailLine: speedDetail,
      howComputed:
        'Measured from timed Ascension Gate runs (sec/item vs 3m PRC board pace) weighted with Gate accuracy.',
      improvementActionLabel: 'Run Timed Gate',
      improvementActionTarget: 'gate',
    },
    {
      key: 'ACCURACY',
      code: 'ACC',
      label: 'Accuracy',
      fullTitle: 'Exam Accuracy',
      value: accuracyScore,
      fullMark: 100,
      grade: getStatGrade(accuracyScore),
      primaryMetric: accuracyPrimary,
      detailLine: accuracyDetail,
      howComputed:
        'Weighted exam precision across Gradebook & Ascension Gate attempts (Red Gates carry 1.35x weight).',
      improvementActionLabel: 'Challenge Gate',
      improvementActionTarget: 'gate',
    },
    {
      key: 'ENDURANCE',
      code: 'END',
      label: 'Endurance',
      fullTitle: 'Grind Endurance',
      value: enduranceScore,
      fullMark: 100,
      grade: getStatGrade(enduranceScore),
      primaryMetric: endurancePrimary,
      detailLine: enduranceDetail,
      howComputed:
        'Derived from cumulative Study Timer + Gate mock hours, daily streak consistency & peak daily shift.',
      improvementActionLabel: 'Start Study Shift',
      improvementActionTarget: 'timer',
    },
    {
      key: 'LOGIC',
      code: 'LOG',
      label: 'Logic',
      fullTitle: 'Analytical Logic',
      value: logicScore,
      fullMark: 100,
      grade: getStatGrade(logicScore),
      primaryMetric: logicPrimary,
      detailLine: logicDetail,
      howComputed:
        'Computed from syllabus RP depth, MSTE/PSAD theory coverage, 5★ concepts, derivation claims & area parity.',
      improvementActionLabel: 'Claim Topics',
      improvementActionTarget: 'tree',
    },
    {
      key: 'PROBLEM_SOLVING',
      code: 'PRB',
      label: 'Problem-Solving',
      fullTitle: 'Applied Problem-Solving',
      value: problemSolvingScore,
      fullMark: 100,
      grade: getStatGrade(problemSolvingScore),
      primaryMetric: problemSolvingPrimary,
      detailLine: problemSolvingDetail,
      howComputed:
        'Reflects Red Gate clears, 30 RP Advanced problem solves, Problem Ledger fixes & Gate Keys ≥70%.',
      improvementActionLabel: 'Clear Red Gate',
      improvementActionTarget: 'gate',
    },
  ];

  const sortedByValue = [...attributes].sort((a, b) => b.value - a.value);
  const strongestAttribute = sortedByValue[0];
  const weakestAttribute = sortedByValue[sortedByValue.length - 1];

  const rankId = ascensionMetrics.effectiveRank.id;
  const topKey = strongestAttribute.key;
  let hunterJob = 'Awakened Reviewee';
  if (rankId === 'NATIONAL') {
    hunterJob = 'National Level Shadow Monarch';
  } else if (rankId === 'S') {
    hunterJob =
      topKey === 'SPEED'
        ? 'Sovereign Speedrunner'
        : topKey === 'PROBLEM_SOLVING'
        ? 'Red Gate Sovereign'
        : 'Tri-Area Civil Sovereign';
  } else if (topKey === 'SPEED') {
    hunterJob = 'Chronos Calculator Striker';
  } else if (topKey === 'ACCURACY') {
    hunterJob = 'Precision Formula Marksman';
  } else if (topKey === 'ENDURANCE') {
    hunterJob = 'Iron Marathon Vanguard';
  } else if (topKey === 'LOGIC') {
    hunterJob = 'Shadow Syllabus Architect';
  } else if (topKey === 'PROBLEM_SOLVING') {
    hunterJob = 'Red Gate Breaker';
  }

  const xpPerLevel = 60;
  const level = 1 + Math.floor(ascensionMetrics.totalRp / xpPerLevel);
  const xpIntoLevel = ascensionMetrics.totalRp % xpPerLevel;

  const avgStat =
    attributes.reduce((sum, a) => sum + a.value, 0) / attributes.length;
  const combatPower = Math.round(ascensionMetrics.totalRp * 2 + avgStat * 18);

  const dailyTarget = Math.max(1, userProfile.dailyGoalHours || 4);
  const hpPct = Math.round(clamp(45 + enduranceScore * 0.55, 25, 100));
  const mpPct = Math.round(
    clamp(40 + logicScore * 0.4 + accuracyScore * 0.2, 25, 100)
  );
  const fatiguePct = Math.round(clamp((todayHours / dailyTarget) * 65, 0, 100));

  return {
    level,
    xpIntoLevel,
    xpPerLevel,
    hunterJob,
    combatPower,
    hpPct,
    mpPct,
    fatiguePct,
    attributes,
    strongestAttribute,
    weakestAttribute,
    hasTimedExamData: timedRunCount > 0,
    hasExamAccuracyData: validScoredExams.length > 0,
    summaryTelemetry: {
      totalStudyHours,
      timedGateCount: timedRunCount,
      avgSecondsPerItem,
      avgExamAccuracyPct,
      triAreaBalancePct,
      todayHours,
    },
  };
}
