import React, { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  History,
  Minus,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AscensionAssessmentReward,
  AscensionState,
  ExamScoreRecord,
} from '../types';
import {
  computeAssessmentAscensionRp,
  isAscensionEligibleExamRecord,
} from '../data/ascensionData';
import { formatElapsedTimer } from '../utils/gateStorage';

export interface MonarchHistoryEntry {
  id: string;
  title: string;
  examType: string;
  area: string;
  correctItems: number | null;
  totalItems: number | null;
  percentage: number;
  date: string;
  timestamp: number;
  elapsedSeconds?: number;
  rpAwarded: number;
  isMonarchDomain: boolean;
}

interface MonarchDomainHistoryViewProps {
  examScores: ExamScoreRecord[];
  ascensionState: AscensionState;
  isLight: boolean;
  onBackToVault: () => void;
  onStartNewDomain: () => void;
  hasActiveMonarchDomain: boolean;
  onOpenActiveArena: () => void;
}

type HistoryFilterScope = 'monarch' | 'all';

function resolveChronologicalTime(dateStr: string, timestamp: number): number {
  if (dateStr) {
    const parsed = Date.parse(`${dateStr}T12:00:00`);
    if (Number.isFinite(parsed)) {
      // Combine date day with timestamp tie-breaker for same-day assessments
      return parsed + ((timestamp || 0) % 86400000);
    }
  }
  return timestamp || 0;
}

function formatShortDateLabel(dateStr: string, timestamp: number): string {
  if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    if (!isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  }
  if (timestamp > 0) {
    return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return 'Recorded';
}

function truncateLabel(text: string, maxLen: number): string {
  const clean = text.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trim()}…`;
}

export const MonarchDomainHistoryView: React.FC<MonarchDomainHistoryViewProps> = ({
  examScores,
  ascensionState,
  isLight,
  onBackToVault,
  onStartNewDomain,
  hasActiveMonarchDomain,
  onOpenActiveArena,
}) => {
  const uid = useId().replace(/:/g, '');
  const trendAreaGradId = `monarch-trend-area-grad-${uid}`;
  const allAssessments: MonarchHistoryEntry[] = useMemo(() => {
    const rewardsMap: Record<string, AscensionAssessmentReward> =
      ascensionState?.assessmentRewards || {};
    const byId = new Map<string, MonarchHistoryEntry>();

    for (const exam of examScores) {
      if (!exam || exam.isDeleted) continue;
      const isAssessmentType =
        isAscensionEligibleExamRecord(exam) || exam.type === 'Assessment';
      if (!isAssessmentType) continue;

      const reward = rewardsMap[exam.id];
      const isMonarch = Boolean(
        exam.isMonarchDomain || reward?.source === 'monarch-domain'
      );
      const pct = Math.max(
        0,
        Math.min(100, Number((Number(exam.percentage) || 0).toFixed(1)))
      );
      const rpAwarded =
        reward?.rpAwarded ??
        computeAssessmentAscensionRp({ type: exam.type, percentage: pct });
      const title = (
        exam.notes ||
        exam.gateTitle ||
        reward?.title ||
        `${exam.type} (${exam.area})`
      ).trim();

      byId.set(exam.id, {
        id: exam.id,
        title,
        examType: exam.type || 'Assessment',
        area: exam.area || 'PSAD',
        correctItems:
          typeof exam.correctItems === 'number' ? exam.correctItems : null,
        totalItems:
          typeof exam.totalItems === 'number' ? exam.totalItems : null,
        percentage: pct,
        date: exam.date || '',
        timestamp: exam.timestamp || reward?.recordedAt || 0,
        elapsedSeconds: exam.gateElapsedSeconds,
        rpAwarded,
        isMonarchDomain: isMonarch,
      });
    }

    // Include any assessmentRewards entries not present in examScores (safety fallback)
    for (const reward of Object.values(rewardsMap)) {
      if (!reward || byId.has(reward.scoreId)) continue;
      const ts = reward.recordedAt || reward.updatedAt || 0;
      const isoDate = ts > 0 ? new Date(ts).toISOString().slice(0, 10) : '';
      byId.set(reward.scoreId, {
        id: reward.scoreId,
        title: reward.title || `${reward.type} (${reward.area})`,
        examType: reward.type || 'Assessment',
        area: reward.area || 'PSAD',
        correctItems: null,
        totalItems: null,
        percentage: Math.max(
          0,
          Math.min(100, Number((Number(reward.percentage) || 0).toFixed(1)))
        ),
        date: isoDate,
        timestamp: ts,
        rpAwarded: reward.rpAwarded || 0,
        isMonarchDomain: reward.source === 'monarch-domain',
      });
    }

    return Array.from(byId.values()).sort(
      (a, b) =>
        resolveChronologicalTime(a.date, a.timestamp) -
        resolveChronologicalTime(b.date, b.timestamp)
    );
  }, [examScores, ascensionState?.assessmentRewards]);

  const monarchOnlyAssessments = useMemo(
    () => allAssessments.filter((entry) => entry.isMonarchDomain),
    [allAssessments]
  );

  const [scopeFilter, setScopeFilter] = useState<HistoryFilterScope>(() =>
    monarchOnlyAssessments.length > 0 ? 'monarch' : 'all'
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const scopedChronological = useMemo(() => {
    return scopeFilter === 'monarch' ? monarchOnlyAssessments : allAssessments;
  }, [scopeFilter, monarchOnlyAssessments, allAssessments]);

  // Last 5 assessments in chronological order (left = oldest of last 5, right = latest)
  const lastFiveAssessments = useMemo(() => {
    return scopedChronological.slice(-5);
  }, [scopedChronological]);

  const lastFiveIds = useMemo(
    () => new Set(lastFiveAssessments.map((item) => item.id)),
    [lastFiveAssessments]
  );

  // Reverse chronological for the history ledger list below
  const historyNewestFirst = useMemo(
    () => [...scopedChronological].reverse(),
    [scopedChronological]
  );

  // Trend & Summary Metrics
  const stats = useMemo(() => {
    const count = lastFiveAssessments.length;
    if (count === 0) {
      return {
        last5Avg: null as number | null,
        latest: null as MonarchHistoryEntry | null,
        deltaFromPrev: null as number | null,
        deltaSpan5: null as number | null,
        peakPct: null as number | null,
        totalRp: scopedChronological.reduce((s, r) => s + r.rpAwarded, 0),
        passCount5: 0,
      };
    }

    const last5Avg = Number(
      (
        lastFiveAssessments.reduce((sum, item) => sum + item.percentage, 0) /
        count
      ).toFixed(1)
    );
    const latest = lastFiveAssessments[count - 1];
    const previous = count >= 2 ? lastFiveAssessments[count - 2] : null;
    const first = lastFiveAssessments[0];
    const deltaFromPrev = previous
      ? Number((latest.percentage - previous.percentage).toFixed(1))
      : null;
    const deltaSpan5 =
      count >= 2 ? Number((latest.percentage - first.percentage).toFixed(1)) : null;
    const peakPct = Number(
      Math.max(...scopedChronological.map((item) => item.percentage)).toFixed(1)
    );
    const totalRp = scopedChronological.reduce((s, r) => s + r.rpAwarded, 0);
    const passCount5 = lastFiveAssessments.filter((i) => i.percentage >= 70).length;

    return {
      last5Avg,
      latest,
      deltaFromPrev,
      deltaSpan5,
      peakPct,
      totalRp,
      passCount5,
    };
  }, [lastFiveAssessments, scopedChronological]);

  // SVG Chart Geometry
  const SVG_W = 760;
  const SVG_H = 284;
  const PAD_LEFT = 54;
  const PAD_RIGHT = 44;
  const PAD_TOP = 30;
  const PAD_BOTTOM = 58;
  const CHART_W = SVG_W - PAD_LEFT - PAD_RIGHT;
  const CHART_H = SVG_H - PAD_TOP - PAD_BOTTOM;

  const chartPoints = useMemo(() => {
    const n = lastFiveAssessments.length;
    if (n === 0) return [];
    return lastFiveAssessments.map((entry, idx) => {
      const x =
        n === 1 ? PAD_LEFT + CHART_W / 2 : PAD_LEFT + (idx / (n - 1)) * CHART_W;
      const clampedPct = Math.max(0, Math.min(100, entry.percentage));
      const y = PAD_TOP + CHART_H * (1 - clampedPct / 100);
      return {
        idx,
        entry,
        x,
        y,
        passed: entry.percentage >= 70,
        shortDate: formatShortDateLabel(entry.date, entry.timestamp),
      };
    });
  }, [lastFiveAssessments, CHART_W, CHART_H]);

  const linePath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    return chartPoints
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [chartPoints]);

  const areaPath = useMemo(() => {
    if (chartPoints.length < 2) return '';
    const baseY = PAD_TOP + CHART_H;
    return `${linePath} L ${chartPoints[chartPoints.length - 1].x.toFixed(1)} ${baseY} L ${chartPoints[0].x.toFixed(1)} ${baseY} Z`;
  }, [chartPoints, linePath, CHART_H]);

  const inspectedPoint =
    activeIndex !== null && chartPoints[activeIndex]
      ? chartPoints[activeIndex]
      : chartPoints.length > 0
      ? chartPoints[chartPoints.length - 1]
      : null;

  const passingLineY = PAD_TOP + CHART_H * (1 - 70 / 100);

  return (
    <div className="space-y-5 animate-in fade-in duration-200 min-w-0">
      {/* Header Banner */}
      <div
        className={`p-5 sm:p-6 rounded-3xl border shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          isLight
            ? 'bg-gradient-to-br from-[#f8f5ff] via-[#fdfbf7] to-[#efeaff] border-violet-300 text-[#28231d]'
            : 'bg-gradient-to-br from-[#171229] via-zinc-900 to-zinc-950 border-violet-500/35 text-white'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-violet-400 font-mono text-[11px] font-bold uppercase tracking-wider">
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>Monarch&apos;s Domain · Assessment History &amp; Trends</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">
            Monarch&apos;s Domain History
          </h1>
          <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            Score progression across your last 5 timed assessments, evaluations, and preboards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToVault}
            className={`px-3.5 py-2.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isLight
                ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Gate Vault</span>
          </button>

          {hasActiveMonarchDomain ? (
            <button
              type="button"
              onClick={onOpenActiveArena}
              className={`px-4 py-2.5 rounded-xl font-black font-mono text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                isLight
                  ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
                  : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Return to Active Arena</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartNewDomain}
              className={`px-4 py-2.5 rounded-xl font-black font-mono text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                isLight
                  ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
                  : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>New Timed Assessment</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
        <div
          className={`p-4 rounded-2xl border space-y-1 ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/95 border-zinc-800'
          }`}
        >
          <div className={`text-[11px] font-bold uppercase ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            Last 5 Avg
          </div>
          <div
            className={`text-2xl font-black tabular-nums ${
              stats.last5Avg === null
                ? ''
                : stats.last5Avg >= 70
                ? 'text-emerald-400'
                : 'text-amber-400'
            }`}
          >
            {stats.last5Avg !== null ? `${stats.last5Avg.toFixed(1)}%` : '—'}
          </div>
          <div className={`text-[11px] tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
            {lastFiveAssessments.length > 0
              ? `${stats.passCount5}/${lastFiveAssessments.length} passed (≥70%)`
              : 'No assessments yet'}
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border space-y-1 ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/95 border-zinc-800'
          }`}
        >
          <div className={`text-[11px] font-bold uppercase ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            Latest Score
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tabular-nums">
              {stats.latest ? `${stats.latest.percentage.toFixed(1)}%` : '—'}
            </span>
            {stats.deltaFromPrev !== null && (
              <span
                className={`text-xs font-extrabold tabular-nums inline-flex items-center gap-0.5 ${
                  stats.deltaFromPrev > 0
                    ? 'text-emerald-400'
                    : stats.deltaFromPrev < 0
                    ? 'text-rose-400'
                    : 'text-zinc-400'
                }`}
              >
                {stats.deltaFromPrev > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : stats.deltaFromPrev < 0 ? (
                  <TrendingDown className="w-3.5 h-3.5" />
                ) : (
                  <Minus className="w-3.5 h-3.5" />
                )}
                <span>
                  {stats.deltaFromPrev > 0 ? `+${stats.deltaFromPrev}%` : `${stats.deltaFromPrev}%`}
                </span>
              </span>
            )}
          </div>
          <div className={`text-[11px] truncate ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
            {stats.latest ? stats.latest.title : 'Complete an assessment'}
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border space-y-1 ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/95 border-zinc-800'
          }`}
        >
          <div className={`text-[11px] font-bold uppercase ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            5-Exam Trend Delta
          </div>
          <div
            className={`text-2xl font-black tabular-nums ${
              stats.deltaSpan5 === null
                ? ''
                : stats.deltaSpan5 > 0
                ? 'text-emerald-400'
                : stats.deltaSpan5 < 0
                ? 'text-rose-400'
                : 'text-violet-400'
            }`}
          >
            {stats.deltaSpan5 !== null
              ? `${stats.deltaSpan5 > 0 ? '+' : ''}${stats.deltaSpan5.toFixed(1)}%`
              : '—'}
          </div>
          <div className={`text-[11px] tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
            {stats.peakPct !== null ? `Best Peak: ${stats.peakPct.toFixed(1)}%` : 'Needs 2+ exams'}
          </div>
        </div>

        <div
          className={`p-4 rounded-2xl border space-y-1 ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/95 border-zinc-800'
          }`}
        >
          <div className={`text-[11px] font-bold uppercase ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            Ascension Exam RP
          </div>
          <div className="text-2xl font-black text-amber-500 tabular-nums">
            +{stats.totalRp.toLocaleString()}
          </div>
          <div className={`text-[11px] tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
            {scopedChronological.length} assessment{scopedChronological.length === 1 ? '' : 's'} logged
          </div>
        </div>
      </div>

      {/* Visual Trends Chart: Last 5 Assessments */}
      <section
        className={`p-5 sm:p-6 rounded-3xl border shadow-xl space-y-4 min-w-0 ${
          isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/95 border-zinc-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3.5 border-zinc-800/40">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-violet-400 shrink-0" />
              <h2 className="font-extrabold text-base sm:text-lg tracking-tight">
                Score Progression · Last 5 Assessments
              </h2>
            </div>
            <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              Chronological rating trajectory vs 70% PRC passing benchmark
              {scopedChronological.length > 0
                ? ` · Plotting ${lastFiveAssessments.length} of ${scopedChronological.length}`
                : ''}
            </p>
          </div>

          {/* Segmented Scope Filter */}
          <div
            className={`inline-flex items-center gap-1 p-1 rounded-xl border font-mono text-xs self-start sm:self-auto ${
              isLight ? 'bg-[#efe8dc] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setScopeFilter('monarch');
                setActiveIndex(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                scopeFilter === 'monarch'
                  ? isLight
                    ? 'bg-violet-600 text-[#fdfbf7] shadow-sm'
                    : 'bg-violet-500 text-white shadow-sm'
                  : isLight
                  ? 'text-[#6e6558] hover:text-[#28231d]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Monarch&apos;s Domain ({monarchOnlyAssessments.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setScopeFilter('all');
                setActiveIndex(null);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                scopeFilter === 'all'
                  ? isLight
                    ? 'bg-violet-600 text-[#fdfbf7] shadow-sm'
                    : 'bg-violet-500 text-white shadow-sm'
                  : isLight
                  ? 'text-[#6e6558] hover:text-[#28231d]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              All Assessments ({allAssessments.length})
            </button>
          </div>
        </div>

        {chartPoints.length > 0 ? (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-2 sm:p-4 overflow-x-auto ${
                isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950/85 border-zinc-800'
              }`}
            >
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full min-w-[500px] h-64 sm:h-72 select-none"
                role="img"
                aria-label="Monarch's Domain last 5 assessments score progression chart"
              >
                <defs>
                  <linearGradient id={trendAreaGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Y-Axis Gridlines */}
                {[100, 75, 70, 50, 25, 0].map((pct) => {
                  const yPos = PAD_TOP + CHART_H * (1 - pct / 100);
                  const isPassLine = pct === 70;
                  return (
                    <g key={pct}>
                      <line
                        x1={PAD_LEFT}
                        y1={yPos}
                        x2={SVG_W - PAD_RIGHT}
                        y2={yPos}
                        stroke={
                          isPassLine
                            ? '#f59e0b'
                            : isLight
                            ? '#e5dec9'
                            : '#27272a'
                        }
                        strokeWidth={isPassLine ? 1.5 : 1}
                        strokeDasharray={isPassLine ? '5,4' : undefined}
                        opacity={isPassLine ? 0.9 : 0.8}
                      />
                      <text
                        x={PAD_LEFT - 10}
                        y={yPos + 3.5}
                        textAnchor="end"
                        fill={
                          isPassLine
                            ? '#d97706'
                            : isLight
                            ? '#6e6558'
                            : '#71717a'
                        }
                        fontSize={isPassLine ? '10' : '10'}
                        fontWeight={isPassLine ? '700' : '500'}
                        fontFamily="monospace"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* PRC 70% Target Callout on Right */}
                <text
                  x={SVG_W - PAD_RIGHT}
                  y={passingLineY - 6}
                  textAnchor="end"
                  fill="#f59e0b"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="monospace"
                >
                  70% PASSING LINE
                </text>

                {/* Area Gradient Under Curve */}
                {areaPath && (
                  <path d={areaPath} fill={`url(#${trendAreaGradId})`} />
                )}

                {/* Connecting Progression Line */}
                {chartPoints.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#8b5cf6"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Single-point horizontal guide */}
                {chartPoints.length === 1 && (
                  <line
                    x1={chartPoints[0].x - 36}
                    y1={chartPoints[0].y}
                    x2={chartPoints[0].x + 36}
                    y2={chartPoints[0].y}
                    stroke="#8b5cf6"
                    strokeWidth="2.5"
                    strokeDasharray="4,4"
                  />
                )}

                {/* Assessment Nodes & Direct Value Labels */}
                {chartPoints.map((pt, i) => {
                  const isFocused = inspectedPoint?.entry.id === pt.entry.id;
                  const nodeColor = pt.passed ? '#10b981' : '#f59e0b';
                  const labelY = Math.max(15, pt.y - 14);

                  return (
                    <g
                      key={pt.entry.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveIndex(i)}
                      onClick={() => setActiveIndex(i)}
                    >
                      {/* Vertical hairline guide for focused node */}
                      {isFocused && (
                        <line
                          x1={pt.x}
                          y1={pt.y}
                          x2={pt.x}
                          y2={PAD_TOP + CHART_H}
                          stroke="#8b5cf6"
                          strokeWidth="1.25"
                          strokeDasharray="3,3"
                          opacity="0.65"
                        />
                      )}

                      {/* Outer ring */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFocused ? 11 : 8}
                        fill={nodeColor}
                        opacity={isFocused ? 0.22 : 0.12}
                      />

                      {/* Core Node */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFocused ? 6.5 : 5}
                        fill={nodeColor}
                        stroke={isLight ? '#ffffff' : '#09090b'}
                        strokeWidth="2.2"
                      />

                      {/* Score Percentage Label */}
                      <text
                        x={pt.x}
                        y={labelY}
                        textAnchor="middle"
                        fill={
                          pt.passed
                            ? isLight
                              ? '#047857'
                              : '#34d399'
                            : isLight
                            ? '#b45309'
                            : '#fbbf24'
                        }
                        fontSize="11.5"
                        fontWeight="800"
                        fontFamily="monospace"
                      >
                        {pt.entry.percentage.toFixed(1)}%
                      </text>

                      {/* X-Axis Assessment Slot Label */}
                      <text
                        x={pt.x}
                        y={PAD_TOP + CHART_H + 18}
                        textAnchor="middle"
                        fill={isLight ? '#28231d' : '#e4e4e7'}
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="monospace"
                      >
                        {truncateLabel(pt.entry.title, 15)}
                      </text>
                      <text
                        x={pt.x}
                        y={PAD_TOP + CHART_H + 33}
                        textAnchor="middle"
                        fill={isLight ? '#6e6558' : '#71717a'}
                        fontSize="9.5"
                        fontFamily="monospace"
                      >
                        {pt.shortDate} · {pt.entry.area}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected Assessment Inspection Strip */}
            {inspectedPoint && (
              <div
                className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs ${
                  isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-950/90 border-zinc-800 text-zinc-200'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-bold text-violet-400">
                      Assessment #{inspectedPoint.idx + 1} of {chartPoints.length}
                    </span>
                    <span className="opacity-40">&middot;</span>
                    <span>{inspectedPoint.entry.examType}</span>
                    <span className="opacity-40">&middot;</span>
                    <span>{inspectedPoint.entry.area}</span>
                    <span className="opacity-40">&middot;</span>
                    <span>{inspectedPoint.entry.date || inspectedPoint.shortDate}</span>
                  </div>
                  <div className="font-extrabold text-sm truncate">
                    {inspectedPoint.entry.title}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0 tabular-nums">
                  {inspectedPoint.entry.correctItems !== null &&
                    inspectedPoint.entry.totalItems !== null && (
                      <div>
                        <span className="opacity-65">Score: </span>
                        <strong>
                          {inspectedPoint.entry.correctItems}/{inspectedPoint.entry.totalItems}
                        </strong>
                      </div>
                    )}
                  <div>
                    <span className="opacity-65">Rating: </span>
                    <strong
                      className={
                        inspectedPoint.passed ? 'text-emerald-400' : 'text-amber-400'
                      }
                    >
                      {inspectedPoint.entry.percentage.toFixed(1)}%
                    </strong>
                  </div>
                  {typeof inspectedPoint.entry.elapsedSeconds === 'number' &&
                    inspectedPoint.entry.elapsedSeconds > 0 && (
                      <div>
                        <span className="opacity-65">Time: </span>
                        <strong>{formatElapsedTimer(inspectedPoint.entry.elapsedSeconds)}</strong>
                      </div>
                    )}
                  <div className="font-bold text-amber-500">
                    +{inspectedPoint.entry.rpAwarded} RP
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`p-8 sm:p-10 rounded-2xl border text-center space-y-3 ${
              isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950/75 border-zinc-800'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/35 text-violet-400 flex items-center justify-center mx-auto">
              <History className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="font-extrabold text-base">
                {scopeFilter === 'monarch'
                  ? "No Monarch's Domain Assessments Recorded Yet"
                  : 'No Scored Assessments Recorded Yet'}
              </h3>
              <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                {scopeFilter === 'monarch' && allAssessments.length > 0
                  ? `You have ${allAssessments.length} scored Evaluation or Preboards exam(s) in Gradebook. Switch to All Assessments or complete a Monarch's Domain timer to plot your trendline.`
                  : "Start a Monarch's Domain countdown and submit your score upon completion to visualize your last 5 assessments trendline."}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {scopeFilter === 'monarch' && allAssessments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScopeFilter('all')}
                  className={`px-4 py-2.5 rounded-xl border font-mono text-xs font-bold cursor-pointer ${
                    isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d]'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                  }`}
                >
                  View All Assessments ({allAssessments.length})
                </button>
              )}
              <button
                type="button"
                onClick={hasActiveMonarchDomain ? onOpenActiveArena : onStartNewDomain}
                className={`px-5 py-2.5 rounded-xl font-black font-mono text-xs cursor-pointer transition-all ${
                  isLight
                    ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
                    : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25'
                }`}
              >
                {hasActiveMonarchDomain ? 'Open Active Arena' : "Start Monarch's Domain"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Assessment History Ledger */}
      <section
        className={`p-5 sm:p-6 rounded-3xl border shadow-xl space-y-4 ${
          isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/95 border-zinc-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500 shrink-0" />
            <h2 className="font-extrabold text-base">Recorded Assessments</h2>
          </div>
          <span className={`text-xs font-mono tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            {historyNewestFirst.length} record{historyNewestFirst.length === 1 ? '' : 's'}
          </span>
        </div>

        {historyNewestFirst.length > 0 ? (
          <div className="divide-y divide-zinc-800/30">
            {historyNewestFirst.map((item, idx) => {
              const passed = item.percentage >= 70;
              const inLast5 = lastFiveIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm break-words">{item.title}</h3>
                      {idx === 0 && (
                        <span className="text-[10px] font-mono font-bold uppercase text-violet-400">
                          Latest
                        </span>
                      )}
                      {inLast5 && (
                        <span className="text-[10px] font-mono font-bold text-sky-400">
                          Plotted in Last 5
                        </span>
                      )}
                    </div>
                    <div
                      className={`flex flex-wrap items-center gap-2 text-xs font-mono ${
                        isLight ? 'text-[#6e6558]' : 'text-zinc-400'
                      }`}
                    >
                      <span>{item.examType}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{item.area}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{item.date || formatShortDateLabel('', item.timestamp)}</span>
                      {typeof item.elapsedSeconds === 'number' && item.elapsedSeconds > 0 && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span className="tabular-nums">
                            {formatElapsedTimer(item.elapsedSeconds)}
                          </span>
                        </>
                      )}
                      {item.isMonarchDomain && (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span className="text-violet-400 font-semibold">Monarch&apos;s Domain</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 font-mono shrink-0 tabular-nums">
                    <div className="text-left sm:text-right">
                      <div className="font-black text-base">
                        {item.correctItems !== null && item.totalItems !== null
                          ? `${item.correctItems}/${item.totalItems} · `
                          : ''}
                        <span className={passed ? 'text-emerald-400' : 'text-amber-400'}>
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex items-center sm:justify-end gap-1 text-[11px]">
                        {passed ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <AlertCircle className="w-3 h-3 text-amber-400" />
                        )}
                        <span className={passed ? 'text-emerald-400' : 'text-amber-400'}>
                          {passed ? 'PASS (≥70%)' : 'BELOW 70%'}
                        </span>
                      </div>
                    </div>

                    <div className="text-sm font-black text-amber-500 min-w-[68px] text-right">
                      +{item.rpAwarded} RP
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={`text-xs font-mono py-4 text-center ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
            No assessments in this filter yet.
          </p>
        )}
      </section>
    </div>
  );
};
