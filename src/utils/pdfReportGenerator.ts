import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ExamScoreRecord, StreakState, StudyLogRecord, UserProfile } from '../types';
import { allocateHoursByArea, formatStudyAreaLabel } from './studyAreaUtils';

export type ReportScope = 'analytics' | 'gradebook' | 'combined';
export type ReportTimeframe = '7d' | '30d' | '90d' | 'all' | 'custom';

export const DEFAULT_WATERMARK_TEXT = 'CELE Grind Tracker - Confidential';

export interface PdfExportOptions {
  watermarkEnabled?: boolean;
  watermarkText?: string;
}

export interface GradebookFilterContext {
  selectedArea: string;
  selectedType: string;
  searchQuery: string;
  startDate?: string;
  endDate?: string;
  datePreset?: ReportTimeframe;
  filteredExams: ExamScoreRecord[];
}

export interface AscensionAreaPrintRow {
  area: 'MSTE' | 'PSAD' | 'HPGE';
  completed: number;
  total: number;
  completionPct: number;
  earnedRp: number;
  maxRp: number;
}

export interface AscensionPrintSummary {
  rankName: string;
  rankShortLabel: string;
  equippedTitle: string;
  totalRp: number;
  maxRp: number;
  totalClaimed: number;
  totalTopics: number;
  overallCompletionPct: number;
  gateVerifiedCount?: number;
  redGateVerifiedCount?: number;
  gateTimerFormatted?: string;
  areas: AscensionAreaPrintRow[];
}

export interface ReportGenerationInput {
  scope: ReportScope;
  timeframe: ReportTimeframe;
  customStartDate?: string;
  customEndDate?: string;
  useFilteredGradebook: boolean;
  userProfile: UserProfile;
  streak: StreakState;
  studyLogs: StudyLogRecord[];
  examScores: ExamScoreRecord[];
  gradebookFilter?: GradebookFilterContext;
  ascensionSummary?: AscensionPrintSummary;
}

export interface TimeBlockSummary {
  label: string;
  windowName: string;
  hours: number;
  sessions: number;
  sharePct: number;
  dominantArea: 'PSAD' | 'HPGE' | 'MSTE' | '—';
  isPeak: boolean;
}

export interface SubjectCoverageRow {
  area: 'PSAD' | 'HPGE' | 'MSTE';
  title: string;
  hours: number;
  sharePct: number;
  prcWeightPct: number;
  variancePct: number;
}

export interface AreaGradebookRow {
  area: string;
  count: number;
  avgPct: number;
  highestPct: number;
  lowestPct: number;
  varianceFrom70: number;
  standing: 'PASSING' | 'NEEDS REVIEW' | 'NO DATA';
}

export interface TypeGradebookRow {
  type: string;
  count: number;
  avgPct: number;
  varianceFrom70: number;
}

export interface StandardizedReportData {
  docRef: string;
  generatedAtLabel: string;
  generatedDateIso: string;
  scope: ReportScope;
  scopeTitle: string;
  periodLabel: string;
  gradebookScopeLabel: string;
  candidateName: string;
  goal: string;
  examDateLabel: string;
  daysUntilExam: number | null;
  dailyGoalHours: number;

  // Analytics Summary
  totalHoursInPeriod: number;
  allTimeHours: number;
  past7DaysHours: number;
  past7DaysAvg: number;
  totalSessionsInPeriod: number;
  currentStreak: number;
  longestStreak: number;
  termsAnswered: number;
  problemsAnswered: number;
  subjectCoverage: SubjectCoverageRow[];
  timeBlocks: TimeBlockSummary[];
  peakBlock: TimeBlockSummary | null;
  filteredStudyLogs: StudyLogRecord[];

  // Gradebook Summary
  evaluatedExams: ExamScoreRecord[];
  allExamCount: number;
  meanExamRating: number;
  overallMeanExamRating: number;
  passedCount: number;
  passingRatePct: number;
  highestScore: number | null;
  lowestScore: number | null;
  estimatedWeightedGwa: number | null;
  areaBreakdown: AreaGradebookRow[];
  typeBreakdown: TypeGradebookRow[];

  // Ascension Mastery Summary
  ascensionSummary?: AscensionPrintSummary;

  // Diagnostic Remarks
  remarks: string[];
}

const BLOCK_DEFS = [
  { id: 0, label: '12a–3a', windowName: 'Midnight' },
  { id: 1, label: '3a–6a', windowName: 'Dawn' },
  { id: 2, label: '6a–9a', windowName: 'Early AM' },
  { id: 3, label: '9a–12p', windowName: 'Morning' },
  { id: 4, label: '12p–3p', windowName: 'Midday' },
  { id: 5, label: '3p–6p', windowName: 'Afternoon' },
  { id: 6, label: '6p–9p', windowName: 'Evening' },
  { id: 7, label: '9p–12a', windowName: 'Late Night' },
];

/** Strip non-ASCII symbols/emojis so standard Helvetica PDF fonts never render glyph boxes */
const sanitizeForPdf = (input: string): string =>
  input
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, '')
    .replace(/[–—]/g, '-')
    .replace(/[•·]/g, '|')
    .replace(/\s+/g, ' ')
    .trim();

const resolveSessionSpan = (log: StudyLogRecord): { startHour: number; duration: number } => {
  const duration = Math.max(0.05, Math.min(Number(log.hours) || 0, 16));
  const isManual = (log.engine || '').toLowerCase().includes('manual');

  if (isManual) {
    if (log.shift === 'Morning Shift') return { startHour: 8, duration };
    if (log.shift === 'Afternoon Shift') return { startHour: 13, duration };
    if (log.shift === 'Night Shift') return { startHour: 18, duration };
  }

  const ts = typeof log.timestamp === 'number' && !Number.isNaN(log.timestamp) ? log.timestamp : Date.now();
  const endDate = new Date(ts);
  const endHourFloat = endDate.getHours() + endDate.getMinutes() / 60 + endDate.getSeconds() / 3600;
  let startHourFloat = endHourFloat - duration;
  while (startHourFloat < 0) startHourFloat += 24;

  return { startHour: startHourFloat, duration };
};

export const toLocalIsoDate = (ts: number): string => {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const resolveRecordDateIso = (dateStr?: string, timestamp?: number): string => {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return dateStr.trim();
  }
  if (typeof timestamp === 'number' && !Number.isNaN(timestamp) && timestamp > 0) {
    return toLocalIsoDate(timestamp);
  }
  return '';
};

export const resolveEffectiveDateBounds = (
  timeframe: ReportTimeframe,
  customStartDate?: string,
  customEndDate?: string
): { startDate: string; endDate: string } => {
  if (timeframe === 'custom') {
    const start = (customStartDate || '').trim();
    const end = (customEndDate || '').trim();
    if (start && end && start > end) {
      return { startDate: end, endDate: start };
    }
    return { startDate: start, endDate: end };
  }
  if (timeframe === 'all') {
    return { startDate: '', endDate: '' };
  }
  const end = new Date();
  const start = new Date();
  const days = timeframe === '7d' ? 6 : timeframe === '30d' ? 29 : 89;
  start.setDate(end.getDate() - days);
  return {
    startDate: toLocalIsoDate(start.getTime()),
    endDate: toLocalIsoDate(end.getTime()),
  };
};

export const isWithinDateRange = (
  recordDateIso: string,
  startDate: string,
  endDate: string
): boolean => {
  if (!startDate && !endDate) return true;
  if (!recordDateIso) return false;
  if (startDate && recordDateIso < startDate) return false;
  if (endDate && recordDateIso > endDate) return false;
  return true;
};

export function buildSummaryReportData(input: ReportGenerationInput): StandardizedReportData {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');

  const prefix =
    input.scope === 'analytics' ? 'ANL' : input.scope === 'gradebook' ? 'GRB' : 'DOS';
  const docRef = `CELE-${prefix}-${yyyy}${mm}${dd}-${hh}${min}`;

  const generatedAtLabel = now.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const generatedDateIso = `${yyyy}-${mm}-${dd}`;

  const scopeTitle =
    input.scope === 'analytics'
      ? 'PERFORMANCE & STUDY ANALYTICS REPORT'
      : input.scope === 'gradebook'
      ? 'OFFICIAL GRADEBOOK & EXAM PERFORMANCE REPORT'
      : 'CELE COMPREHENSIVE REVIEW & GRADEBOOK DOSSIER';

  const { startDate: effectiveStart, endDate: effectiveEnd } = resolveEffectiveDateBounds(
    input.timeframe,
    input.customStartDate,
    input.customEndDate
  );

  const periodLabel =
    input.timeframe === '7d'
      ? `Past 7 Days (${effectiveStart} to ${effectiveEnd})`
      : input.timeframe === '30d'
      ? `Past 30 Days (${effectiveStart} to ${effectiveEnd})`
      : input.timeframe === '90d'
      ? `Past 90 Days (${effectiveStart} to ${effectiveEnd})`
      : input.timeframe === 'custom'
      ? effectiveStart && effectiveEnd
        ? `${effectiveStart} to ${effectiveEnd}`
        : effectiveStart
        ? `From ${effectiveStart}`
        : effectiveEnd
        ? `Up to ${effectiveEnd}`
        : 'All Recorded History'
      : 'All Recorded History';

  // Target exam date countdown
  let examDateLabel = 'Not Scheduled';
  let daysUntilExam: number | null = null;
  if (input.userProfile.examDate) {
    const parsed = new Date(`${input.userProfile.examDate}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      examDateLabel = parsed.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      const todayMid = new Date(yyyy, now.getMonth(), now.getDate()).getTime();
      daysUntilExam = Math.ceil((parsed.getTime() - todayMid) / (1000 * 60 * 60 * 24));
    }
  }

  // Active logs
  const activeLogs = input.studyLogs
    .filter((l) => !l.isDeleted && (Number(l.hours) || 0) > 0)
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const allTimeHours = activeLogs.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  const { startDate: start7d, endDate: end7d } = resolveEffectiveDateBounds('7d');
  const past7DaysHours = activeLogs
    .filter((l) => isWithinDateRange(resolveRecordDateIso(l.date, l.timestamp), start7d, end7d))
    .reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  const filteredStudyLogs = activeLogs.filter((l) =>
    isWithinDateRange(resolveRecordDateIso(l.date, l.timestamp), effectiveStart, effectiveEnd)
  );

  const totalHoursInPeriod = filteredStudyLogs.reduce((sum, l) => sum + (Number(l.hours) || 0), 0);

  // Subject breakdown
  const areaTotals: Record<'PSAD' | 'HPGE' | 'MSTE', number> = {
    PSAD: 0,
    HPGE: 0,
    MSTE: 0,
  };
  for (const log of filteredStudyLogs) {
    const split = allocateHoursByArea(log.area, Number(log.hours) || 0);
    areaTotals.PSAD += split.PSAD;
    areaTotals.HPGE += split.HPGE;
    areaTotals.MSTE += split.MSTE;
  }

  const baseSubjectRows: SubjectCoverageRow[] = [
    {
      area: 'PSAD',
      title: 'Structural Engineering & Construction',
      hours: Number(areaTotals.PSAD.toFixed(1)),
      sharePct: totalHoursInPeriod > 0 ? Math.round((areaTotals.PSAD / totalHoursInPeriod) * 100) : 0,
      prcWeightPct: 35,
      variancePct: 0,
    },
    {
      area: 'HPGE',
      title: 'Hydraulics & Geotechnical Engineering',
      hours: Number(areaTotals.HPGE.toFixed(1)),
      sharePct: totalHoursInPeriod > 0 ? Math.round((areaTotals.HPGE / totalHoursInPeriod) * 100) : 0,
      prcWeightPct: 30,
      variancePct: 0,
    },
    {
      area: 'MSTE',
      title: 'Mathematics, Surveying & Transportation',
      hours: Number(areaTotals.MSTE.toFixed(1)),
      sharePct: totalHoursInPeriod > 0 ? Math.round((areaTotals.MSTE / totalHoursInPeriod) * 100) : 0,
      prcWeightPct: 35,
      variancePct: 0,
    },
  ];

  const subjectCoverage: SubjectCoverageRow[] = baseSubjectRows.map((row) => ({
    ...row,
    variancePct: row.sharePct - row.prcWeightPct,
  }));

  // Time-of-day density aggregation
  const blockAccum = BLOCK_DEFS.map((b) => ({
    ...b,
    hours: 0,
    sessions: 0,
    PSAD: 0,
    HPGE: 0,
    MSTE: 0,
  }));

  for (const log of filteredStudyLogs) {
    const { startHour, duration } = resolveSessionSpan(log);
    const touched = new Set<number>();
    let cursor = startHour;
    let remaining = duration;

    while (remaining > 1e-6) {
      const hourIdx = Math.floor(cursor) % 24;
      const nextBoundary = Math.floor(cursor) + 1;
      const slice = Math.min(remaining, nextBoundary - cursor);
      const split = allocateHoursByArea(log.area, slice);
      const bIdx = Math.floor(hourIdx / 3);
      blockAccum[bIdx].hours += slice;
      blockAccum[bIdx].PSAD += split.PSAD;
      blockAccum[bIdx].HPGE += split.HPGE;
      blockAccum[bIdx].MSTE += split.MSTE;
      touched.add(bIdx);
      cursor += slice;
      remaining -= slice;
    }

    touched.forEach((bIdx) => {
      blockAccum[bIdx].sessions += 1;
    });
  }

  let peakIdx = -1;
  let peakVal = 0;
  blockAccum.forEach((b, idx) => {
    if (b.hours > peakVal) {
      peakVal = b.hours;
      peakIdx = idx;
    }
  });

  const timeBlocks: TimeBlockSummary[] = blockAccum.map((b, idx) => {
    const rawCandidates: Array<{ area: 'PSAD' | 'HPGE' | 'MSTE'; hrs: number }> = [
      { area: 'PSAD', hrs: b.PSAD },
      { area: 'HPGE', hrs: b.HPGE },
      { area: 'MSTE', hrs: b.MSTE },
    ];
    const candidates = rawCandidates.sort((x, y) => y.hrs - x.hrs);

    return {
      label: b.label,
      windowName: b.windowName,
      hours: Number(b.hours.toFixed(1)),
      sessions: b.sessions,
      sharePct: totalHoursInPeriod > 0 ? Math.round((b.hours / totalHoursInPeriod) * 100) : 0,
      dominantArea: candidates[0].hrs > 0 ? candidates[0].area : '—',
      isPeak: idx === peakIdx && b.hours > 0,
    };
  });

  const peakBlock = peakIdx >= 0 && timeBlocks[peakIdx].hours > 0 ? timeBlocks[peakIdx] : null;

  // Gradebook evaluation (filtered dynamically by date range & optional subject/type/search filters)
  const activeAllExams = input.examScores.filter((e) => !e.isDeleted);
  const usingFilter = Boolean(input.useFilteredGradebook && input.gradebookFilter);

  const evaluatedExams = activeAllExams
    .filter((exam) => {
      if (usingFilter && input.gradebookFilter) {
        if (input.gradebookFilter.selectedArea !== 'ALL' && exam.area !== input.gradebookFilter.selectedArea) {
          return false;
        }
        if (input.gradebookFilter.selectedType !== 'ALL' && exam.type !== input.gradebookFilter.selectedType) {
          return false;
        }
        if (input.gradebookFilter.searchQuery.trim()) {
          const q = input.gradebookFilter.searchQuery.toLowerCase();
          const matchTitle = (exam.notes || '').toLowerCase().includes(q);
          const matchType = (exam.type || '').toLowerCase().includes(q);
          const matchArea = (exam.area || '').toLowerCase().includes(q);
          const matchDate = (exam.date || '').toLowerCase().includes(q);
          if (!matchTitle && !matchType && !matchArea && !matchDate) return false;
        }
      }
      return isWithinDateRange(
        resolveRecordDateIso(exam.date, exam.timestamp),
        effectiveStart,
        effectiveEnd
      );
    })
    .sort((a, b) => {
      const dateA = resolveRecordDateIso(a.date, a.timestamp);
      const dateB = resolveRecordDateIso(b.date, b.timestamp);
      return dateB.localeCompare(dateA) || (b.timestamp || 0) - (a.timestamp || 0);
    });

  const scopeParts: string[] = [];
  if (effectiveStart || effectiveEnd) {
    scopeParts.push(`Period: ${periodLabel}`);
  }
  if (usingFilter && input.gradebookFilter) {
    if (input.gradebookFilter.selectedArea !== 'ALL') {
      scopeParts.push(`Area: ${input.gradebookFilter.selectedArea}`);
    }
    if (input.gradebookFilter.selectedType !== 'ALL') {
      scopeParts.push(`Type: ${input.gradebookFilter.selectedType}`);
    }
    if (input.gradebookFilter.searchQuery.trim()) {
      scopeParts.push(`Query: "${input.gradebookFilter.searchQuery.trim()}"`);
    }
  }
  const gradebookScopeLabel =
    scopeParts.length > 0 ? `Filtered (${scopeParts.join(' · ')})` : 'All Recorded Examinations';

  const meanExamRating =
    evaluatedExams.length > 0
      ? Number(
          (evaluatedExams.reduce((sum, e) => sum + e.percentage, 0) / evaluatedExams.length).toFixed(1)
        )
      : 0;

  const overallMeanExamRating =
    activeAllExams.length > 0
      ? Number(
          (activeAllExams.reduce((sum, e) => sum + e.percentage, 0) / activeAllExams.length).toFixed(1)
        )
      : 0;

  const passedCount = evaluatedExams.filter((e) => e.percentage >= 70).length;
  const passingRatePct =
    evaluatedExams.length > 0 ? Math.round((passedCount / evaluatedExams.length) * 100) : 0;

  const highestScore =
    evaluatedExams.length > 0
      ? Number(Math.max(...evaluatedExams.map((e) => e.percentage)).toFixed(1))
      : null;
  const lowestScore =
    evaluatedExams.length > 0
      ? Number(Math.min(...evaluatedExams.map((e) => e.percentage)).toFixed(1))
      : null;

  const targetAreas = ['PSAD', 'HPGE', 'MSTE', 'All 3 Areas', 'Board Exam GWA'];
  const areaBreakdown: AreaGradebookRow[] = targetAreas.map((areaName) => {
    const rows = evaluatedExams.filter((e) => e.area === areaName);
    if (rows.length === 0) {
      return {
        area: areaName,
        count: 0,
        avgPct: 0,
        highestPct: 0,
        lowestPct: 0,
        varianceFrom70: 0,
        standing: 'NO DATA',
      };
    }
    const avg = Number((rows.reduce((s, r) => s + r.percentage, 0) / rows.length).toFixed(1));
    return {
      area: areaName,
      count: rows.length,
      avgPct: avg,
      highestPct: Number(Math.max(...rows.map((r) => r.percentage)).toFixed(1)),
      lowestPct: Number(Math.min(...rows.map((r) => r.percentage)).toFixed(1)),
      varianceFrom70: Number((avg - 70).toFixed(1)),
      standing: avg >= 70 ? 'PASSING' : 'NEEDS REVIEW',
    };
  });

  // PRC CELE weighted GWA estimate (35% PSAD + 30% HPGE + 35% MSTE) from evaluated scores
  const psadRow = areaBreakdown.find((a) => a.area === 'PSAD');
  const hpgeRow = areaBreakdown.find((a) => a.area === 'HPGE');
  const msteRow = areaBreakdown.find((a) => a.area === 'MSTE');
  const estimatedWeightedGwa =
    psadRow && hpgeRow && msteRow && psadRow.count > 0 && hpgeRow.count > 0 && msteRow.count > 0
      ? Number((psadRow.avgPct * 0.35 + hpgeRow.avgPct * 0.3 + msteRow.avgPct * 0.35).toFixed(2))
      : null;

  const examTypesMap = new Map<string, ExamScoreRecord[]>();
  evaluatedExams.forEach((e) => {
    const key = e.type || 'Other';
    const list = examTypesMap.get(key) || [];
    list.push(e);
    examTypesMap.set(key, list);
  });

  const typeBreakdown: TypeGradebookRow[] = Array.from(examTypesMap.entries()).map(([type, rows]) => {
    const avg = Number((rows.reduce((s, r) => s + r.percentage, 0) / rows.length).toFixed(1));
    return {
      type,
      count: rows.length,
      avgPct: avg,
      varianceFrom70: Number((avg - 70).toFixed(1)),
    };
  });

  // Diagnostic remarks
  const remarks: string[] = [];
  if (input.scope === 'analytics' || input.scope === 'combined') {
    if (filteredStudyLogs.length === 0) {
      remarks.push('No study logs recorded within this reporting period. Log timed or offline sessions to generate trend diagnostics.');
    } else {
      if (peakBlock) {
        remarks.push(
          `Peak study density occurs during ${peakBlock.windowName} (${peakBlock.label}) with ${peakBlock.hours.toFixed(1)} hrs across ${peakBlock.sessions} active session(s), focused primarily on ${peakBlock.dominantArea}.`
        );
      }
      const lowestSubject = [...subjectCoverage].sort((a, b) => a.variancePct - b.variancePct)[0];
      if (lowestSubject && lowestSubject.variancePct <= -8) {
        remarks.push(
          `${lowestSubject.area} allocation is ${Math.abs(lowestSubject.variancePct)}% below PRC exam weighting (${lowestSubject.sharePct}% logged vs ${lowestSubject.prcWeightPct}% target). Rebalance upcoming shifts toward ${lowestSubject.area}.`
        );
      } else if (totalHoursInPeriod > 0) {
        remarks.push('Subject distribution across PSAD, HPGE, and MSTE aligns closely with the PRC 35% / 30% / 35% board exam blueprint.');
      }
    }
  }

  if (input.scope === 'gradebook' || input.scope === 'combined') {
    if (evaluatedExams.length === 0) {
      remarks.push('No recorded examination entries found in the active Gradebook scope.');
    } else {
      remarks.push(
        `Evaluated ${evaluatedExams.length} exam(s) with a mean rating of ${meanExamRating}% and a ${passingRatePct}% PRC 70%-threshold passing rate (${passedCount}/${evaluatedExams.length} passed).`
      );
      if (estimatedWeightedGwa !== null) {
        remarks.push(
          `Projected PRC Weighted GWA (35% PSAD / 30% HPGE / 35% MSTE): ${estimatedWeightedGwa}% (${
            estimatedWeightedGwa >= 70 ? 'MEETS PRC 70.0% PASSING STANDARD' : 'BELOW PRC 70.0% PASSING STANDARD'
          }).`
        );
      }
      const weakArea = areaBreakdown
        .filter((a) => a.count > 0 && a.area !== 'Board Exam GWA' && a.area !== 'All 3 Areas')
        .sort((a, b) => a.avgPct - b.avgPct)[0];
      if (weakArea && weakArea.avgPct < 70) {
        remarks.push(
          `Priority Remedial Area: ${weakArea.area} currently averages ${weakArea.avgPct}% (${weakArea.varianceFrom70}% vs PRC 70% threshold).`
        );
      }
    }
  }

  return {
    docRef,
    generatedAtLabel,
    generatedDateIso,
    scope: input.scope,
    scopeTitle,
    periodLabel,
    gradebookScopeLabel,
    candidateName: input.userProfile.name || input.userProfile.nickname || 'CELE Reviewee',
    goal: input.userProfile.goal || 'Pass the Civil Engineering Licensure Examination',
    examDateLabel,
    daysUntilExam,
    dailyGoalHours: input.userProfile.dailyGoalHours || 4,
    totalHoursInPeriod: Number(totalHoursInPeriod.toFixed(1)),
    allTimeHours: Number(allTimeHours.toFixed(1)),
    past7DaysHours: Number(past7DaysHours.toFixed(1)),
    past7DaysAvg: Number((past7DaysHours / 7).toFixed(1)),
    totalSessionsInPeriod: filteredStudyLogs.length,
    currentStreak: input.streak.currentStreak || 0,
    longestStreak: input.streak.longestStreak || 0,
    termsAnswered: input.userProfile.termsAnswered || 0,
    problemsAnswered: input.userProfile.problemsAnswered || 0,
    subjectCoverage,
    timeBlocks,
    peakBlock,
    filteredStudyLogs,
    evaluatedExams,
    allExamCount: activeAllExams.length,
    meanExamRating,
    overallMeanExamRating,
    passedCount,
    passingRatePct,
    highestScore,
    lowestScore,
    estimatedWeightedGwa,
    areaBreakdown,
    typeBreakdown,
    ascensionSummary: input.ascensionSummary,
    remarks,
  };
}

const getLastFinalY = (doc: jsPDF, fallback: number): number => {
  const internal = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return internal.lastAutoTable?.finalY ?? fallback;
};

export function downloadStandardPdfReport(
  report: StandardizedReportData,
  options?: PdfExportOptions
): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const drawSectionHeading = (title: string, y: number): number => {
    let curY = y;
    if (curY > pageHeight - 36) {
      doc.addPage();
      curY = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(24, 24, 27);
    doc.text(sanitizeForPdf(title), marginX, curY);
    doc.setDrawColor(217, 119, 6);
    doc.setLineWidth(0.5);
    doc.line(marginX, curY + 1.8, marginX + contentWidth, curY + 1.8);
    return curY + 5.5;
  };

  // Formal Top Document Banner
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFillColor(217, 119, 6);
  doc.rect(0, 30, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(251, 191, 36);
  doc.text('CELE GRIND TRACKER  |  CIVIL ENGINEERING LICENSURE REVIEW', marginX, 10.5);

  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(sanitizeForPdf(report.scopeTitle), marginX, 18.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(212, 212, 216);
  doc.text(`Doc Ref: ${report.docRef}   |   Generated: ${sanitizeForPdf(report.generatedAtLabel)}`, marginX, 25.5);

  // Candidate Metadata Grid
  let y = 37;
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [39, 39, 42],
      lineColor: [228, 228, 231],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      1: { cellWidth: 57 },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252], cellWidth: 34 },
      3: { cellWidth: 57 },
    },
    body: [
      [
        'Candidate',
        sanitizeForPdf(report.candidateName),
        'Target Exam Date',
        report.daysUntilExam !== null
          ? `${sanitizeForPdf(report.examDateLabel)} (${
              report.daysUntilExam >= 0
                ? `${report.daysUntilExam}d left`
                : `${Math.abs(report.daysUntilExam)}d ago`
            })`
          : sanitizeForPdf(report.examDateLabel),
      ],
      [
        'Review Goal',
        sanitizeForPdf(report.goal),
        'Report Scope',
        report.scope === 'analytics'
          ? `Analytics (${report.periodLabel})`
          : report.scope === 'gradebook'
          ? sanitizeForPdf(report.gradebookScopeLabel)
          : `Combined (${report.periodLabel})`,
      ],
      ...(report.ascensionSummary
        ? [
            [
              'Hunter Rank',
              `${sanitizeForPdf(report.ascensionSummary.rankName)} (${report.ascensionSummary.totalRp}/${report.ascensionSummary.maxRp} RP)`,
              'Equipped Title',
              sanitizeForPdf(report.ascensionSummary.equippedTitle),
            ],
          ]
        : []),
    ],
  });

  y = getLastFinalY(doc, y + 18) + 8;

  // ANALYTICS SECTIONS
  if (report.scope === 'analytics' || report.scope === 'combined') {
    y = drawSectionHeading('1. Executive Study Analytics Summary', y);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.5, lineColor: [228, 228, 231] },
      head: [['Metric', 'Recorded Value', 'Benchmark / Context']],
      body: [
        [
          `Study Hours (${report.periodLabel})`,
          `${report.totalHoursInPeriod.toFixed(1)} hrs (${report.totalSessionsInPeriod} sessions)`,
          `All-time cumulative: ${report.allTimeHours.toFixed(1)} hrs`,
        ],
        [
          'Past 7 Days Grind Velocity',
          `${report.past7DaysHours.toFixed(1)} hrs total`,
          `Daily avg: ${report.past7DaysAvg.toFixed(1)} hrs/day (Target: ${report.dailyGoalHours.toFixed(1)} hrs/day)`,
        ],
        [
          'Consistency Streak',
          `${report.currentStreak} day(s) active`,
          `Best unbroken streak: ${report.longestStreak} day(s)`,
        ],
        [
          'Drill Volume (Terms / Problems)',
          `${report.termsAnswered} terms  |  ${report.problemsAnswered} problems`,
          'Cumulative flashcards & problem drills logged',
        ],
        [
          'Peak Productivity Window',
          report.peakBlock
            ? `${report.peakBlock.windowName} (${sanitizeForPdf(report.peakBlock.label)})`
            : 'Insufficient session data',
          report.peakBlock
            ? `${report.peakBlock.hours.toFixed(1)} hrs (${report.peakBlock.sharePct}% share, top area: ${report.peakBlock.dominantArea})`
            : 'Complete study sessions to compute density',
        ],
      ],
    });

    y = getLastFinalY(doc, y + 36) + 8;
    y = drawSectionHeading('2. PRC CELE Subject Cluster Distribution', y);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      head: [['Code', 'PRC Exam Subject Cluster', 'Hours', 'Actual Share', 'PRC Weight', 'Variance']],
      body: report.subjectCoverage.map((row) => [
        row.area,
        row.title,
        `${row.hours.toFixed(1)} hrs`,
        `${row.sharePct}%`,
        `${row.prcWeightPct}%`,
        `${row.variancePct >= 0 ? '+' : ''}${row.variancePct}%`,
      ]),
    });

    y = getLastFinalY(doc, y + 28) + 8;
    y = drawSectionHeading('3. Time-of-Day Session Density Breakdown', y);

    const activeBlocks = report.timeBlocks.filter((b) => b.hours > 0);
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.2 },
      head: [['Time Block', 'Window', 'Hours', 'Sessions', 'Share', 'Dominant Area', 'Status']],
      body:
        activeBlocks.length > 0
          ? activeBlocks.map((b) => [
              sanitizeForPdf(b.label),
              b.windowName,
              `${b.hours.toFixed(1)} hrs`,
              String(b.sessions),
              `${b.sharePct}%`,
              b.dominantArea,
              b.isPeak ? 'PEAK WINDOW' : 'Active',
            ])
          : [['—', 'No timed blocks recorded', '0.0 hrs', '0', '0%', '—', '—']],
    });

    y = getLastFinalY(doc, y + 28) + 8;
    y = drawSectionHeading(
      `4. Study Session Log Ledger (${Math.min(report.filteredStudyLogs.length, 45)} of ${report.filteredStudyLogs.length} entries)`,
      y
    );

    const logRows = report.filteredStudyLogs.slice(0, 45);
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 2 },
      head: [['#', 'Date', 'Area', 'Shift', 'Mode / Engine', 'Duration', 'Notes']],
      body:
        logRows.length > 0
          ? logRows.map((log, idx) => [
              String(idx + 1),
              log.date,
              formatStudyAreaLabel(log.area),
              sanitizeForPdf(log.shift || '—'),
              sanitizeForPdf(log.engine || '—'),
              `${Number(log.hours).toFixed(1)} hrs`,
              sanitizeForPdf(log.notes || '—'),
            ])
          : [['—', '—', '—', 'No study sessions recorded in this period', '—', '0.0 hrs', '—']],
    });

    y = getLastFinalY(doc, y + 30) + 9;
  }

  // GRADEBOOK SECTIONS
  if (report.scope === 'gradebook' || report.scope === 'combined') {
    const numOffset = report.scope === 'combined' ? 5 : 1;

    y = drawSectionHeading(`${numOffset}. Gradebook Executive Performance Summary`, y);
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.5, lineColor: [228, 228, 231] },
      head: [['Metric', 'Evaluated Result', 'PRC Standard / Context']],
      body: [
        [
          'Total Evaluated Assessments',
          `${report.evaluatedExams.length} exam(s)`,
          `Scope: ${sanitizeForPdf(report.gradebookScopeLabel)} (All-time: ${report.allExamCount})`,
        ],
        [
          'Mean Percentage Rating',
          `${report.meanExamRating.toFixed(1)}%`,
          `Overall Gradebook average: ${report.overallMeanExamRating.toFixed(1)}%`,
        ],
        [
          'PRC 70% Passing Rate',
          `${report.passingRatePct}% (${report.passedCount}/${report.evaluatedExams.length} passed)`,
          'PRC CELE Passing Benchmark: 70.0%',
        ],
        [
          'Score Extremes (High / Low)',
          report.highestScore !== null && report.lowestScore !== null
            ? `${report.highestScore.toFixed(1)}% High  |  ${report.lowestScore.toFixed(1)}% Low`
            : 'No scores recorded',
          'Range across evaluated assessments',
        ],
        [
          'Estimated Weighted CELE GWA',
          report.estimatedWeightedGwa !== null
            ? `${report.estimatedWeightedGwa.toFixed(2)}%`
            : 'Incomplete (requires PSAD, HPGE & MSTE scores)',
          'Weighted formula: 0.35 PSAD + 0.30 HPGE + 0.35 MSTE',
        ],
      ],
    });

    y = getLastFinalY(doc, y + 34) + 8;
    y = drawSectionHeading(`${numOffset + 1}. Subject Area & Assessment Type Breakdown`, y);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.5 },
      styles: { fontSize: 8.2, cellPadding: 2.3 },
      head: [['Subject Area', 'Exams', 'Mean Score', 'High / Low', 'vs 70% PRC', 'Standing']],
      body: report.areaBreakdown.map((row) => [
        row.area,
        String(row.count),
        row.count > 0 ? `${row.avgPct.toFixed(1)}%` : '—',
        row.count > 0 ? `${row.highestPct.toFixed(1)}% / ${row.lowestPct.toFixed(1)}%` : '—',
        row.count > 0 ? `${row.varianceFrom70 >= 0 ? '+' : ''}${row.varianceFrom70.toFixed(1)}%` : '—',
        row.standing,
      ]),
    });

    if (report.typeBreakdown.length > 0) {
      y = getLastFinalY(doc, y + 24) + 5;
      autoTable(doc, {
        startY: y,
        margin: { left: marginX, right: marginX },
        theme: 'striped',
        headStyles: { fillColor: [63, 63, 70], textColor: [255, 255, 255], fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 2.2 },
        head: [['Assessment Type', 'Count', 'Mean Score (%)', 'Variance vs 70% PRC']],
        body: report.typeBreakdown.map((t) => [
          sanitizeForPdf(t.type),
          String(t.count),
          `${t.avgPct.toFixed(1)}%`,
          `${t.varianceFrom70 >= 0 ? '+' : ''}${t.varianceFrom70.toFixed(1)}%`,
        ]),
      });
    }

    y = getLastFinalY(doc, y + 24) + 8;
    y = drawSectionHeading(`${numOffset + 2}. Examination Score Transcript`, y);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8 },
      styles: { fontSize: 7.8, cellPadding: 2 },
      head: [['#', 'Date', 'Assessment Title / Notes', 'Area', 'Type', 'Raw Score', 'Rating', 'Remarks']],
      body:
        report.evaluatedExams.length > 0
          ? report.evaluatedExams.map((ex, idx) => [
              String(idx + 1),
              ex.date || '—',
              sanitizeForPdf(
                ex.gateTitle
                  ? `${ex.gateTitle}${ex.attemptNumber ? ` (Attempt #${ex.attemptNumber})` : ''}`
                  : ex.notes || `${ex.area} ${ex.type}`
              ),
              ex.area,
              sanitizeForPdf(ex.type),
              `${ex.correctItems}/${ex.totalItems}`,
              `${ex.percentage.toFixed(1)}%`,
              ex.percentage >= 70 ? 'PASSED' : 'BELOW 70%',
            ])
          : [['—', '—', 'No recorded exam entries in active Gradebook filter', '—', '—', '—', '—', '—']],
    });

    y = getLastFinalY(doc, y + 30) + 9;
  }

  // Ascension & Syllabus Mastery Section
  if (report.ascensionSummary) {
    const asc = report.ascensionSummary;
    const ascIndex = report.scope === 'combined' ? 8 : report.scope === 'analytics' ? 5 : 4;
    y = drawSectionHeading(`${ascIndex}. Ascension & Syllabus Mastery Summary`, y);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.2 },
      styles: { fontSize: 8.2, cellPadding: 2.3, lineColor: [228, 228, 231] },
      head: [['Hunter Rank', 'Equipped Title', 'Total Rank Points', 'Syllabus Mastery', 'Ascension Gate']],
      body: [
        [
          sanitizeForPdf(asc.rankName),
          sanitizeForPdf(asc.equippedTitle),
          `${asc.totalRp} / ${asc.maxRp} RP`,
          `${asc.totalClaimed} / ${asc.totalTopics} topics (${asc.overallCompletionPct.toFixed(1)}%)`,
          `${asc.gateVerifiedCount ?? 0} verified (${asc.redGateVerifiedCount ?? 0} Red) | ${sanitizeForPdf(asc.gateTimerFormatted || '00:00')}`,
        ],
      ],
    });

    y = getLastFinalY(doc, y + 18) + 4;

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'striped',
      headStyles: { fillColor: [39, 39, 42], textColor: [255, 255, 255], fontSize: 8.2 },
      styles: { fontSize: 8.2, cellPadding: 2.3 },
      head: [['CELE Area', 'Cleared Topics', 'Remaining', 'Completion (%)', 'Earned RP', 'Max RP']],
      body: asc.areas.map((a) => [
        a.area,
        String(a.completed),
        String(Math.max(0, a.total - a.completed)),
        `${a.completionPct.toFixed(1)}%`,
        `${a.earnedRp} RP`,
        `${a.maxRp} RP`,
      ]),
    });

    y = getLastFinalY(doc, y + 26) + 9;
  }

  // Diagnostic Remarks Section
  if (report.remarks.length > 0) {
    const baseRemarksIndex =
      report.scope === 'combined' ? 8 : report.scope === 'analytics' ? 5 : 4;
    const remarksIndex = baseRemarksIndex + (report.ascensionSummary ? 1 : 0);
    y = drawSectionHeading(`${remarksIndex}. Analytical Remarks & Action Plan`, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(39, 39, 42);
    report.remarks.forEach((remark, i) => {
      const wrapped = doc.splitTextToSize(`${i + 1}. ${sanitizeForPdf(remark)}`, contentWidth);
      const neededHeight = wrapped.length * 4.2 + 2;
      if (y + neededHeight > pageHeight - 22) {
        doc.addPage();
        y = 18;
      }
      doc.text(wrapped, marginX, y);
      y += neededHeight;
    });
  }

  // Standardized Footer & Optional Watermark on every page
  const totalPages = doc.getNumberOfPages();
  const watermarkEnabled = Boolean(options?.watermarkEnabled);
  const watermarkLabel = sanitizeForPdf(
    (options?.watermarkText || DEFAULT_WATERMARK_TEXT).trim() || DEFAULT_WATERMARK_TEXT
  );

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    if (watermarkEnabled && watermarkLabel) {
      doc.saveGraphicsState();
      doc.setGState(doc.GState({ opacity: 0.085 }));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(watermarkLabel.length > 34 ? 20 : 25);
      doc.setTextColor(100, 116, 139);
      doc.text(watermarkLabel, pageWidth / 2, pageHeight / 2 + 8, {
        align: 'center',
        baseline: 'middle',
        angle: 36,
      });
      doc.restoreGraphicsState();
    }

    doc.setDrawColor(212, 212, 216);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 13, marginX + contentWidth, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(113, 113, 122);
    doc.text(
      `CELE Grind Tracker  |  Standardized PDF Report (${report.docRef})`,
      marginX,
      pageHeight - 8.5
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, {
      align: 'right',
    });
  }

  const safeSlug = report.candidateName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'candidate';
  const filename = `cele-${report.scope}-report-${safeSlug}-${report.generatedDateIso}.pdf`;
  doc.save(filename);
  return filename;
}
