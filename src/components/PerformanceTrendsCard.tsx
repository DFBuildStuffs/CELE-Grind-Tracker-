import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { Clock, TrendingUp, Layers, Plus } from 'lucide-react';
import { StudyLogRecord } from '../types';
import {
  isWithinDateRange,
  resolveEffectiveDateBounds,
  resolveRecordDateIso,
} from '../utils/pdfReportGenerator';
import { allocateHoursByArea } from '../utils/studyAreaUtils';

interface PerformanceTrendsCardProps {
  studyLogs: StudyLogRecord[];
  isLight: boolean;
  onLogStudyTime?: () => void;
}

type TimeRangeFilter = '7d' | '30d' | 'all';
type ChartViewMode = 'density' | 'subjects' | 'hourly';

interface TimeBlockBucket {
  id: number;
  shortLabel: string;
  windowLabel: string;
  rangeDetail: string;
  hours: number;
  sessions: number;
  PSAD: number;
  HPGE: number;
  MSTE: number;
  sharePct: number;
  avgSessionHours: number;
}

interface HourlyBucket {
  hour: number;
  label: string;
  fullLabel: string;
  hours: number;
  sessions: number;
  PSAD: number;
  HPGE: number;
  MSTE: number;
}

const BLOCK_DEFINITIONS = [
  { id: 0, shortLabel: '12a–3a', windowLabel: 'Midnight', rangeDetail: '12:00 AM – 3:00 AM' },
  { id: 1, shortLabel: '3a–6a', windowLabel: 'Dawn', rangeDetail: '3:00 AM – 6:00 AM' },
  { id: 2, shortLabel: '6a–9a', windowLabel: 'Early AM', rangeDetail: '6:00 AM – 9:00 AM' },
  { id: 3, shortLabel: '9a–12p', windowLabel: 'Morning', rangeDetail: '9:00 AM – 12:00 PM' },
  { id: 4, shortLabel: '12p–3p', windowLabel: 'Midday', rangeDetail: '12:00 PM – 3:00 PM' },
  { id: 5, shortLabel: '3p–6p', windowLabel: 'Afternoon', rangeDetail: '3:00 PM – 6:00 PM' },
  { id: 6, shortLabel: '6p–9p', windowLabel: 'Evening', rangeDetail: '6:00 PM – 9:00 PM' },
  { id: 7, shortLabel: '9p–12a', windowLabel: 'Late Night', rangeDetail: '9:00 PM – 12:00 AM' },
];

const formatHourLabel = (h: number): string => {
  if (h === 0) return '12a';
  if (h < 12) return `${h}a`;
  if (h === 12) return '12p';
  return `${h - 12}p`;
};

const formatFullHourRange = (h: number): string => {
  const next = (h + 1) % 24;
  const fmt = (val: number) => {
    const period = val < 12 ? 'AM' : 'PM';
    const hr12 = val % 12 === 0 ? 12 : val % 12;
    return `${hr12}:00 ${period}`;
  };
  return `${fmt(h)} – ${fmt(next)}`;
};

/**
 * Resolves the effective [startHourFloat, durationHours] within a 24h cycle for a study log.
 * - For manually logged entries tagged with an explicit shift (Morning/Afternoon/Night Shift),
 *   anchor to the intended shift window rather than the clock time when the user typed the entry.
 * - For timed or custom entries, backtrack from completion `timestamp` by `hours` so multi-hour
 *   sessions accurately credit each hour block they spanned.
 */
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

interface CustomTooltipPayloadItem {
  payload?: TimeBlockBucket | HourlyBucket;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<CustomTooltipPayloadItem>;
  isLight: boolean;
  peakBlockId: number;
  peakHour: number;
  mode: ChartViewMode;
}

const CustomTrendsTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  isLight,
  peakBlockId,
  peakHour,
  mode,
}) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }

  const item = payload[0].payload;
  const isHourly = mode === 'hourly';
  const blockItem = item as TimeBlockBucket;
  const hourItem = item as HourlyBucket;

  const isPeak = isHourly ? hourItem.hour === peakHour : blockItem.id === peakBlockId;
  const title = isHourly
    ? formatFullHourRange(hourItem.hour)
    : `${blockItem.windowLabel} · ${blockItem.rangeDetail}`;

  return (
    <div
      className={`rounded-xl border px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-sm min-w-[160px] sm:min-w-[200px] max-w-[calc(100vw-2rem)] ${
        isLight
          ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
          : 'bg-zinc-950/95 border-zinc-700/80 text-zinc-100'
      }`}
    >
      <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-current/10">
        <span className="font-semibold tracking-tight">{title}</span>
        {isPeak && item.hours > 0 && (
          <span
            className={`text-[10px] font-mono font-bold uppercase ${
              isLight ? 'text-amber-700' : 'text-amber-400'
            }`}
          >
            Peak
          </span>
        )}
      </div>

      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>Study Hours</span>
          <span className="font-bold">
            {item.hours.toFixed(1)} hrs
            {!isHourly && blockItem.sharePct > 0 ? ` (${blockItem.sharePct}%)` : ''}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>Sessions Active</span>
          <span className="font-semibold">
            {item.sessions} {item.sessions === 1 ? 'session' : 'sessions'}
          </span>
        </div>

        {!isHourly && blockItem.sessions > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>Avg Duration</span>
            <span>{blockItem.avgSessionHours.toFixed(1)} hrs</span>
          </div>
        )}

        {(item.PSAD > 0 || item.HPGE > 0 || item.MSTE > 0) && (
          <div className="pt-1.5 mt-1.5 border-t border-current/10 flex items-center justify-between gap-2 text-[11px]">
            <span className={isLight ? 'text-orange-700' : 'text-orange-400'}>
              PSAD {item.PSAD.toFixed(1)}h
            </span>
            <span className={isLight ? 'text-amber-700' : 'text-amber-400'}>
              HPGE {item.HPGE.toFixed(1)}h
            </span>
            <span className={isLight ? 'text-yellow-700' : 'text-yellow-300'}>
              MSTE {item.MSTE.toFixed(1)}h
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const PerformanceTrendsCard: React.FC<PerformanceTrendsCardProps> = ({
  studyLogs,
  isLight,
  onLogStudyTime,
}) => {
  const [rangeFilter, setRangeFilter] = useState<TimeRangeFilter>('all');
  const [viewMode, setViewMode] = useState<ChartViewMode>('density');

  const filteredLogs = useMemo(() => {
    const activeLogs = studyLogs.filter((l) => !l.isDeleted && (Number(l.hours) || 0) > 0);
    if (rangeFilter === 'all') return activeLogs;

    const { startDate, endDate } = resolveEffectiveDateBounds(rangeFilter);
    return activeLogs.filter((l) =>
      isWithinDateRange(resolveRecordDateIso(l.date, l.timestamp), startDate, endDate)
    );
  }, [studyLogs, rangeFilter]);

  const analytics = useMemo(() => {
    const blocks: TimeBlockBucket[] = BLOCK_DEFINITIONS.map((def) => ({
      ...def,
      hours: 0,
      sessions: 0,
      PSAD: 0,
      HPGE: 0,
      MSTE: 0,
      sharePct: 0,
      avgSessionHours: 0,
    }));

    const hourly: HourlyBucket[] = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: formatHourLabel(hour),
      fullLabel: formatFullHourRange(hour),
      hours: 0,
      sessions: 0,
      PSAD: 0,
      HPGE: 0,
      MSTE: 0,
    }));

    let totalHours = 0;

    for (const log of filteredLogs) {
      const { startHour, duration } = resolveSessionSpan(log);
      totalHours += duration;

      const touchedBlocks = new Set<number>();
      const touchedHours = new Set<number>();

      let cursor = startHour;
      let remaining = duration;

      while (remaining > 1e-6) {
        const currentHourIndex = Math.floor(cursor) % 24;
        const nextBoundary = Math.floor(cursor) + 1;
        const slice = Math.min(remaining, nextBoundary - cursor);
        const split = allocateHoursByArea(log.area, slice);

        const blockIdx = Math.floor(currentHourIndex / 3);
        blocks[blockIdx].hours += slice;
        blocks[blockIdx].PSAD += split.PSAD;
        blocks[blockIdx].HPGE += split.HPGE;
        blocks[blockIdx].MSTE += split.MSTE;
        touchedBlocks.add(blockIdx);

        hourly[currentHourIndex].hours += slice;
        hourly[currentHourIndex].PSAD += split.PSAD;
        hourly[currentHourIndex].HPGE += split.HPGE;
        hourly[currentHourIndex].MSTE += split.MSTE;
        touchedHours.add(currentHourIndex);

        cursor += slice;
        remaining -= slice;
      }

      touchedBlocks.forEach((bIdx) => {
        blocks[bIdx].sessions += 1;
      });
      touchedHours.forEach((hIdx) => {
        hourly[hIdx].sessions += 1;
      });
    }

    for (const b of blocks) {
      b.hours = Number(b.hours.toFixed(2));
      b.PSAD = Number(b.PSAD.toFixed(2));
      b.HPGE = Number(b.HPGE.toFixed(2));
      b.MSTE = Number(b.MSTE.toFixed(2));
      b.sharePct = totalHours > 0 ? Math.round((b.hours / totalHours) * 100) : 0;
      b.avgSessionHours = b.sessions > 0 ? Number((b.hours / b.sessions).toFixed(2)) : 0;
    }

    for (const h of hourly) {
      h.hours = Number(h.hours.toFixed(2));
      h.PSAD = Number(h.PSAD.toFixed(2));
      h.HPGE = Number(h.HPGE.toFixed(2));
      h.MSTE = Number(h.MSTE.toFixed(2));
    }

    const sortedBlocks = [...blocks]
      .filter((b) => b.hours > 0)
      .sort((a, b) => (b.hours !== a.hours ? b.hours - a.hours : b.sessions - a.sessions));

    const peakBlock = sortedBlocks[0] ?? null;
    const runnerUpBlock = sortedBlocks[1] ?? null;

    const sortedHours = [...hourly]
      .filter((h) => h.hours > 0)
      .sort((a, b) => (b.hours !== a.hours ? b.hours - a.hours : b.sessions - a.sessions));
    const peakHourBucket = sortedHours[0] ?? null;

    let dominantSubjectInPeak: { area: 'PSAD' | 'HPGE' | 'MSTE'; hours: number } | null = null;
    if (peakBlock) {
      const candidates: Array<{ area: 'PSAD' | 'HPGE' | 'MSTE'; hours: number }> = [
        { area: 'PSAD', hours: peakBlock.PSAD },
        { area: 'HPGE', hours: peakBlock.HPGE },
        { area: 'MSTE', hours: peakBlock.MSTE },
      ];
      candidates.sort((a, b) => b.hours - a.hours);
      if (candidates[0].hours > 0) {
        dominantSubjectInPeak = candidates[0];
      }
    }

    const activeBlockCount = sortedBlocks.length;

    return {
      blocks,
      hourly,
      totalHours,
      totalSessions: filteredLogs.length,
      peakBlock,
      runnerUpBlock,
      peakHourBucket,
      dominantSubjectInPeak,
      activeBlockCount,
    };
  }, [filteredLogs]);

  // Theme-aware chart palette (strictly aligned with CELE Warm Light & Dark surfaces)
  const palette = isLight
    ? {
        axis: '#6e6558',
        grid: '#e6dfd1',
        barDefault: '#cbd5e1',
        barPeak: '#d97706',
        lineSessions: '#0f766e',
        areaStroke: '#d97706',
        areaFill: '#f59e0b',
        psad: '#ea580c',
        hpge: '#d97706',
        mste: '#ca8a04',
      }
    : {
        axis: '#a1a1aa',
        grid: '#27272a',
        barDefault: '#3f3f46',
        barPeak: '#f59e0b',
        lineSessions: '#34d399',
        areaStroke: '#f59e0b',
        areaFill: '#f59e0b',
        psad: '#f97316',
        hpge: '#f59e0b',
        mste: '#facc15',
      };

  const peakBlockId = analytics.peakBlock?.id ?? -1;
  const peakHour = analytics.peakHourBucket?.hour ?? -1;

  return (
    <section
      aria-label="Performance Trends"
      className={`p-5 sm:p-6 rounded-2xl border space-y-6 shadow-xl min-w-0 overflow-hidden ${
        isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 min-w-0">
        <div className="min-w-0">
          <h3
            className={`font-bold text-base flex items-center gap-2 ${
              isLight ? 'text-zinc-900' : 'text-white'
            }`}
          >
            <TrendingUp className={`w-4 h-4 shrink-0 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
            <span>Performance Trends</span>
          </h3>
          <p className={`text-xs mt-0.5 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
            Study session density across the 24-hour cycle to identify peak productivity windows.
          </p>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          {/* View Mode Segmented Control */}
          <div
            role="group"
            aria-label="Chart View Mode"
            className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border max-w-full ${
              isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            {(
              [
                { id: 'density', label: 'Blocks (3h)' },
                { id: 'subjects', label: 'Subject Mix' },
                { id: 'hourly', label: 'Hourly (24h)' },
              ] as const
            ).map((opt) => {
              const active = viewMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setViewMode(opt.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? isLight
                        ? 'bg-white text-zinc-900 shadow-sm'
                        : 'bg-zinc-800 text-amber-400'
                      : isLight
                      ? 'text-zinc-600 hover:text-zinc-900'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Time Range Segmented Control */}
          <div
            role="group"
            aria-label="Timeframe Filter"
            className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border max-w-full ${
              isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            {(
              [
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => {
              const active = rangeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRangeFilter(opt.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-mono font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? isLight
                        ? 'bg-amber-600 text-[#fdfbf7] shadow-sm'
                        : 'bg-amber-500 text-zinc-950'
                      : isLight
                      ? 'text-zinc-600 hover:text-zinc-900'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {analytics.totalSessions === 0 ? (
        <div
          className={`py-12 px-6 text-center border-t border-b ${
            isLight ? 'border-zinc-200' : 'border-zinc-800'
          }`}
        >
          <Clock
            className={`w-8 h-8 mx-auto mb-3 ${isLight ? 'text-zinc-400' : 'text-zinc-600'}`}
          />
          <p className={`text-sm font-semibold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
            {studyLogs.length === 0
              ? 'No study sessions recorded yet'
              : 'No study sessions in this timeframe'}
          </p>
          <p
            className={`text-xs mt-1 max-w-md mx-auto ${
              isLight ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            {studyLogs.length === 0
              ? 'Complete a focus timer session or log offline review hours to reveal your most productive blocks of the day.'
              : 'Switch the timeframe filter to 30D or All Time, or log a new review session.'}
          </p>
          {onLogStudyTime && (
            <button
              type="button"
              onClick={onLogStudyTime}
              className={`mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isLight
                  ? 'bg-amber-600 hover:bg-amber-700 text-[#fdfbf7]'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Study Time</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Summary Insight Strip (Hairline-divided, tabular figures, zero nested cards) */}
          <div
            className={`grid grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-t border-b ${
              isLight ? 'border-zinc-200' : 'border-zinc-800'
            }`}
          >
            <div className="space-y-1">
              <div
                className={`text-xs font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}
              >
                Peak Productivity Block
              </div>
              <div
                className={`text-lg font-bold font-mono tabular-nums ${
                  isLight ? 'text-amber-700' : 'text-amber-400'
                }`}
              >
                {analytics.peakBlock
                  ? `${analytics.peakBlock.windowLabel} (${analytics.peakBlock.shortLabel})`
                  : '—'}
              </div>
              <div
                className={`text-xs font-mono tabular-nums ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                {analytics.peakBlock
                  ? `${analytics.peakBlock.hours.toFixed(1)} hrs · ${analytics.peakBlock.sharePct}% of total`
                  : 'No data'}
              </div>
            </div>

            <div className="space-y-1">
              <div
                className={`text-xs font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}
              >
                Peak Session Density
              </div>
              <div
                className={`text-lg font-bold font-mono tabular-nums ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                {analytics.peakBlock
                  ? `${analytics.peakBlock.sessions} ${
                      analytics.peakBlock.sessions === 1 ? 'session' : 'sessions'
                    }`
                  : '—'}
              </div>
              <div
                className={`text-xs font-mono tabular-nums ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                {analytics.peakBlock
                  ? `Avg ${analytics.peakBlock.avgSessionHours.toFixed(1)} hrs / session`
                  : '—'}
              </div>
            </div>

            <div className="space-y-1">
              <div
                className={`text-xs font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}
              >
                Dominant Peak Subject
              </div>
              <div
                className={`text-lg font-bold font-mono tabular-nums ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                {analytics.dominantSubjectInPeak ? analytics.dominantSubjectInPeak.area : '—'}
              </div>
              <div
                className={`text-xs font-mono tabular-nums ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                {analytics.dominantSubjectInPeak
                  ? `${analytics.dominantSubjectInPeak.hours.toFixed(1)} hrs in peak window`
                  : '—'}
              </div>
            </div>

            <div className="space-y-1">
              <div
                className={`text-xs font-medium ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}
              >
                Secondary Window
              </div>
              <div
                className={`text-lg font-bold font-mono tabular-nums ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                {analytics.runnerUpBlock
                  ? `${analytics.runnerUpBlock.windowLabel} (${analytics.runnerUpBlock.shortLabel})`
                  : 'Single Window'}
              </div>
              <div
                className={`text-xs font-mono tabular-nums ${
                  isLight ? 'text-zinc-500' : 'text-zinc-400'
                }`}
              >
                {analytics.runnerUpBlock
                  ? `${analytics.runnerUpBlock.hours.toFixed(1)} hrs · ${analytics.runnerUpBlock.sessions} sessions`
                  : `${analytics.totalSessions} total logged · ${analytics.totalHours.toFixed(1)} hrs`}
              </div>
            </div>
          </div>

          {/* Chart Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            {viewMode === 'density' && (
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette.barPeak }}
                  />
                  <span className={isLight ? 'text-zinc-700 font-medium' : 'text-zinc-200 font-medium'}>
                    Peak Block Hours
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette.barDefault }}
                  />
                  <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>Other Blocks</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-0.5 inline-block rounded-full"
                    style={{ backgroundColor: palette.lineSessions }}
                  />
                  <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>
                    Session Density (count)
                  </span>
                </span>
              </div>
            )}

            {viewMode === 'subjects' && (
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette.psad }}
                  />
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>PSAD</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette.hpge }}
                  />
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>HPGE</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette.mste }}
                  />
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>MSTE</span>
                </span>
              </div>
            )}

            {viewMode === 'hourly' && (
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette.areaStroke }}
                  />
                  <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                    Hourly Study Volume (hrs)
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-0.5 inline-block rounded-full"
                    style={{ backgroundColor: palette.lineSessions }}
                  />
                  <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>
                    Sessions Active
                  </span>
                </span>
              </div>
            )}

            <span className={`font-mono tabular-nums ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
              {analytics.totalSessions} sessions · {analytics.totalHours.toFixed(1)} hrs across{' '}
              {analytics.activeBlockCount} active {analytics.activeBlockCount === 1 ? 'block' : 'blocks'}
            </span>
          </div>

          {/* Recharts Visualization */}
          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {viewMode === 'density' ? (
                <ComposedChart
                  data={analytics.blocks}
                  margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={palette.grid} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={{ stroke: palette.grid }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="hours"
                    tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                    width={44}
                  />
                  <YAxis
                    yAxisId="sessions"
                    orientation="right"
                    allowDecimals={false}
                    tick={{ fill: palette.lineSessions, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip
                    cursor={{ fill: isLight ? 'rgba(40,35,29,0.05)' : 'rgba(255,255,255,0.04)' }}
                    content={
                      <CustomTrendsTooltip
                        isLight={isLight}
                        peakBlockId={peakBlockId}
                        peakHour={peakHour}
                        mode={viewMode}
                      />
                    }
                  />
                  <Bar
                    yAxisId="hours"
                    dataKey="hours"
                    name="Study Hours"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  >
                    {analytics.blocks.map((entry) => (
                      <Cell
                        key={`block-cell-${entry.id}`}
                        fill={
                          entry.id === peakBlockId && entry.hours > 0
                            ? palette.barPeak
                            : palette.barDefault
                        }
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="sessions"
                    type="monotone"
                    dataKey="sessions"
                    name="Sessions"
                    stroke={palette.lineSessions}
                    strokeWidth={2.2}
                    dot={{ r: 3.5, fill: palette.lineSessions, strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                </ComposedChart>
              ) : viewMode === 'subjects' ? (
                <BarChart
                  data={analytics.blocks}
                  margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={palette.grid} />
                  <XAxis
                    dataKey="shortLabel"
                    tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={{ stroke: palette.grid }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                    width={44}
                  />
                  <Tooltip
                    cursor={{ fill: isLight ? 'rgba(40,35,29,0.05)' : 'rgba(255,255,255,0.04)' }}
                    content={
                      <CustomTrendsTooltip
                        isLight={isLight}
                        peakBlockId={peakBlockId}
                        peakHour={peakHour}
                        mode={viewMode}
                      />
                    }
                  />
                  <Bar dataKey="PSAD" stackId="area" fill={palette.psad} maxBarSize={44} />
                  <Bar dataKey="HPGE" stackId="area" fill={palette.hpge} maxBarSize={44} />
                  <Bar
                    dataKey="MSTE"
                    stackId="area"
                    fill={palette.mste}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              ) : (
                <ComposedChart
                  data={analytics.hourly}
                  margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="hourlyDensityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={palette.areaFill} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={palette.areaFill} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={palette.grid} />
                  <XAxis
                    dataKey="label"
                    interval={2}
                    tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={{ stroke: palette.grid }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="hours"
                    tick={{ fill: palette.axis, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                    width={44}
                  />
                  <YAxis
                    yAxisId="sessions"
                    orientation="right"
                    allowDecimals={false}
                    tick={{ fill: palette.lineSessions, fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip
                    cursor={{ stroke: palette.axis, strokeDasharray: '3 3' }}
                    content={
                      <CustomTrendsTooltip
                        isLight={isLight}
                        peakBlockId={peakBlockId}
                        peakHour={peakHour}
                        mode={viewMode}
                      />
                    }
                  />
                  <Area
                    yAxisId="hours"
                    type="monotone"
                    dataKey="hours"
                    stroke={palette.areaStroke}
                    strokeWidth={2.2}
                    fill="url(#hourlyDensityFill)"
                  />
                  <Line
                    yAxisId="sessions"
                    type="monotone"
                    dataKey="sessions"
                    stroke={palette.lineSessions}
                    strokeWidth={1.8}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>

          {/* Actionable Scheduling Takeaway */}
          {analytics.peakBlock && (
            <div
              className={`pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                isLight ? 'border-zinc-200 text-zinc-600' : 'border-zinc-800 text-zinc-400'
              }`}
            >
              <div className="flex items-start sm:items-center gap-2">
                <Layers
                  className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${
                    isLight ? 'text-amber-600' : 'text-amber-400'
                  }`}
                />
                <span>
                  Highest focus density lands in{' '}
                  <strong className={isLight ? 'text-zinc-900' : 'text-zinc-100'}>
                    {analytics.peakBlock.windowLabel} ({analytics.peakBlock.rangeDetail})
                  </strong>
                  {analytics.peakHourBucket
                    ? ` with top output around ${analytics.peakHourBucket.fullLabel}.`
                    : '.'}
                </span>
              </div>
              {analytics.dominantSubjectInPeak && (
                <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                  Top area: {analytics.dominantSubjectInPeak.area}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
};
