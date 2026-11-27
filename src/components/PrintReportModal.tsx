import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Printer,
  Download,
  X,
  FileText,
  BarChart3,
  BookOpen,
  Layers,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASCENSION_ACHIEVEMENTS } from '../data/ascensionData';
import {
  AscensionPrintSummary,
  buildSummaryReportData,
  DEFAULT_WATERMARK_TEXT,
  downloadStandardPdfReport,
  GradebookFilterContext,
  ReportScope,
  ReportTimeframe,
} from '../utils/pdfReportGenerator';
import { formatStudyAreaLabel } from '../utils/studyAreaUtils';
import { formatElapsedTimer } from '../utils/gateStorage';

interface PrintReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultScope: ReportScope;
  gradebookFilter?: GradebookFilterContext;
  defaultWatermarkEnabled?: boolean;
  defaultWatermarkText?: string;
  onWatermarkEnabledChange?: (enabled: boolean) => void;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  isOpen,
  onClose,
  defaultScope,
  gradebookFilter,
  defaultWatermarkEnabled,
  defaultWatermarkText,
  onWatermarkEnabledChange,
}) => {
  const {
    userProfile,
    streak,
    studyLogs,
    examScores,
    ascensionState,
    ascensionMetrics,
    gateTimerSeconds,
    showToast,
  } = useApp();

  const readStoredWatermarkEnabled = () => {
    if (typeof defaultWatermarkEnabled === 'boolean') return defaultWatermarkEnabled;
    try {
      return localStorage.getItem('cele_pdf_watermark_enabled') === 'true';
    } catch {
      return false;
    }
  };

  const readStoredWatermarkText = () => {
    if (defaultWatermarkText !== undefined) return defaultWatermarkText;
    try {
      return localStorage.getItem('cele_pdf_watermark_text') || DEFAULT_WATERMARK_TEXT;
    } catch {
      return DEFAULT_WATERMARK_TEXT;
    }
  };

  const [scope, setScope] = useState<ReportScope>(defaultScope);
  const [timeframe, setTimeframe] = useState<ReportTimeframe>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [useFilteredGradebook, setUseFilteredGradebook] = useState<boolean>(
    Boolean(gradebookFilter)
  );
  const [watermarkEnabled, setWatermarkEnabled] = useState<boolean>(readStoredWatermarkEnabled);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setScope(defaultScope);
      setUseFilteredGradebook(Boolean(gradebookFilter));
      setWatermarkEnabled(readStoredWatermarkEnabled());
      if (gradebookFilter?.datePreset) {
        setTimeframe(gradebookFilter.datePreset);
        setCustomStartDate(gradebookFilter.startDate || '');
        setCustomEndDate(gradebookFilter.endDate || '');
      } else if (gradebookFilter?.startDate || gradebookFilter?.endDate) {
        setTimeframe('custom');
        setCustomStartDate(gradebookFilter.startDate || '');
        setCustomEndDate(gradebookFilter.endDate || '');
      } else {
        setTimeframe('all');
        setCustomStartDate('');
        setCustomEndDate('');
      }
    }
  }, [isOpen, defaultScope, gradebookFilter, defaultWatermarkEnabled]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const ascensionSummary: AscensionPrintSummary = useMemo(() => {
    const equippedAch = ASCENSION_ACHIEVEMENTS.find((a) => a.id === ascensionState.equippedTitleId);
    const equippedTitle =
      equippedAch?.unlockableHunterTitle || ascensionMetrics.effectiveRank.rankTitle;
    return {
      rankName: ascensionMetrics.effectiveRank.name,
      rankShortLabel: ascensionMetrics.effectiveRank.shortLabel,
      equippedTitle,
      totalRp: ascensionMetrics.totalRp,
      maxRp: ascensionMetrics.maxRp,
      totalClaimed: ascensionMetrics.totalClaimed,
      totalTopics: ascensionMetrics.totalTopics,
      overallCompletionPct: ascensionMetrics.overallCompletionPct,
      gateVerifiedCount: ascensionMetrics.gateVerifiedCount,
      redGateVerifiedCount: ascensionMetrics.redGateVerifiedCount,
      gateTimerFormatted: formatElapsedTimer(gateTimerSeconds),
      areas: (['MSTE', 'PSAD', 'HPGE'] as const).map((area) => {
        const m = ascensionMetrics.areas[area];
        return {
          area,
          completed: m.completed,
          total: m.total,
          completionPct: m.completionPct,
          earnedRp: m.earnedRp,
          maxRp: m.maxRp,
        };
      }),
    };
  }, [ascensionState.equippedTitleId, ascensionMetrics, gateTimerSeconds]);

  const report = useMemo(() => {
    return buildSummaryReportData({
      scope,
      timeframe,
      customStartDate,
      customEndDate,
      useFilteredGradebook,
      userProfile,
      streak,
      studyLogs,
      examScores,
      gradebookFilter,
      ascensionSummary,
    });
  }, [
    scope,
    timeframe,
    customStartDate,
    customEndDate,
    useFilteredGradebook,
    userProfile,
    streak,
    studyLogs,
    examScores,
    gradebookFilter,
    ascensionSummary,
  ]);

  if (!isOpen) return null;

  const hasGradebookActiveFilter = Boolean(
    gradebookFilter &&
      (gradebookFilter.selectedArea !== 'ALL' ||
        gradebookFilter.selectedType !== 'ALL' ||
        gradebookFilter.searchQuery.trim() !== '')
  );

  const handleBrowserPrint = () => {
    window.print();
  };

  const resolvedWatermarkText =
    (readStoredWatermarkText() || DEFAULT_WATERMARK_TEXT).trim() || DEFAULT_WATERMARK_TEXT;

  const handleToggleWatermark = () => {
    const next = !watermarkEnabled;
    setWatermarkEnabled(next);
    if (onWatermarkEnabledChange) {
      onWatermarkEnabledChange(next);
    } else {
      try {
        localStorage.setItem('cele_pdf_watermark_enabled', String(next));
      } catch {
        // ignore storage errors
      }
    }
  };

  const handleDownloadPdf = () => {
    try {
      setIsExportingPdf(true);
      const filename = downloadStandardPdfReport(report, {
        watermarkEnabled,
        watermarkText: resolvedWatermarkText,
      });
      showToast(`Downloaded standardized PDF report: ${filename}`);
    } catch (err) {
      console.error('Failed to generate PDF report:', err);
      showToast('Could not generate PDF file. Try using Print / Save PDF instead.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const modalContent = (
    <div
      id="cele-print-modal-root"
      style={{ zIndex: 99999 }}
      className="fixed inset-0 bg-black/75 backdrop-blur-sm flex flex-col overflow-hidden cele-print-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Standardized Summary PDF Report Preview"
    >
      {/* Top Preview Controls Bar (Hidden when printing) */}
      <div className="no-print shrink-0 border-b border-zinc-800 bg-zinc-950/95 text-zinc-100 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <FileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight text-white">
              Standard Summary PDF Report
            </h2>
            <p className="text-[11px] font-mono text-zinc-400 tabular-nums">
              {report.docRef} &middot; A4 Portrait Standard Layout
            </p>
          </div>
        </div>

        {/* Interactive Scope & Date-Range Controls */}
        <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0">
          {/* Scope Selector */}
          <div
            role="group"
            aria-label="Report Scope"
            className="inline-flex flex-wrap items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800 max-w-full"
          >
            {(
              [
                { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                { id: 'gradebook', label: 'Gradebook', icon: BookOpen },
                { id: 'combined', label: 'Combined', icon: Layers },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScope(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Study Period Date-Range Filter */}
          <div
            role="group"
            aria-label="Study Period Filter"
            className="inline-flex flex-wrap items-center p-1 rounded-xl bg-zinc-900 border border-zinc-800 max-w-full"
          >
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: '90d', label: '90D' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeframe(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  timeframe === opt.id
                    ? 'bg-zinc-800 text-amber-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Custom Date Inputs */}
          {timeframe === 'custom' && (
            <div className="inline-flex flex-wrap items-center gap-1.5 text-xs font-mono max-w-full">
              <input
                type="date"
                aria-label="PDF Start Date"
                value={customStartDate}
                max={customEndDate || undefined}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs font-mono tabular-nums focus:outline-none focus:border-amber-500"
              />
              <span className="text-zinc-500">to</span>
              <input
                type="date"
                aria-label="PDF End Date"
                value={customEndDate}
                min={customStartDate || undefined}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-2 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs font-mono tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>
          )}

          {/* Gradebook Filter Scope Toggle */}
          {(scope === 'gradebook' || scope === 'combined') && hasGradebookActiveFilter && (
            <button
              type="button"
              onClick={() => setUseFilteredGradebook((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                useFilteredGradebook
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
              }`}
            >
              {useFilteredGradebook ? 'Subject/Type: Filtered' : 'Subject/Type: All'}
            </button>
          )}

          {/* Optional Watermark Toggle */}
          <button
            type="button"
            onClick={handleToggleWatermark}
            aria-pressed={watermarkEnabled}
            title={`Toggle diagonal PDF watermark ("${resolvedWatermarkText}")`}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              watermarkEnabled
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Watermark: {watermarkEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        {/* Primary Print & PDF Download Actions */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExportingPdf ? 'Exporting...' : 'Download PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleBrowserPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-semibold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Report Preview"
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Document Preview Canvas */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center items-start cele-print-scroll-area">
        <article
          id="cele-print-sheet"
          className="cele-paper-sheet w-full max-w-[210mm] bg-white text-zinc-900 rounded-xl shadow-2xl border border-zinc-300 overflow-hidden"
        >
          {/* Optional Confidential Diagonal Watermark */}
          {watermarkEnabled && (
            <div className="cele-paper-watermark" aria-hidden="true">
              <span className="cele-paper-watermark-text">{resolvedWatermarkText}</span>
            </div>
          )}

          {/* Institutional Header Banner */}
          <header className="cele-paper-banner bg-zinc-900 text-white px-7 py-6 border-b-4 border-amber-600">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="cele-paper-kicker text-[11px] font-mono font-bold tracking-wider uppercase text-amber-400">
                  CELE Grind Tracker &middot; Civil Engineering Licensure Review
                </div>
                <h1 className="cele-paper-white text-xl font-extrabold tracking-tight mt-1 text-white">
                  {report.scopeTitle}
                </h1>
              </div>
              <div className="cele-paper-meta text-left sm:text-right font-mono text-[11px] text-zinc-300 tabular-nums shrink-0">
                <div className="cele-paper-white font-bold text-white">{report.docRef}</div>
                <div>Generated: {report.generatedAtLabel}</div>
              </div>
            </div>
          </header>

          <div className="p-4 sm:p-7 space-y-7 text-zinc-900 min-w-0 max-w-full">
            {/* Candidate & Document Control Metadata Table */}
            <section className="cele-print-avoid-break w-full overflow-x-auto max-w-full">
              <table className="w-full border-collapse text-xs border border-zinc-300">
                <tbody>
                  <tr className="border-b border-zinc-300">
                    <th className="bg-zinc-100 text-left font-semibold text-zinc-700 px-3 py-2 w-32 border-r border-zinc-300">
                      Candidate
                    </th>
                    <td className="px-3 py-2 font-semibold text-zinc-900 border-r border-zinc-300">
                      {report.candidateName}
                    </td>
                    <th className="bg-zinc-100 text-left font-semibold text-zinc-700 px-3 py-2 w-36 border-r border-zinc-300">
                      Target Exam Date
                    </th>
                    <td className="px-3 py-2 font-mono tabular-nums text-zinc-900">
                      {report.examDateLabel}
                      {report.daysUntilExam !== null && (
                        <span className="text-zinc-600 ml-1">
                          (
                          {report.daysUntilExam >= 0
                            ? `${report.daysUntilExam}d left`
                            : `${Math.abs(report.daysUntilExam)}d ago`}
                          )
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr className={report.ascensionSummary ? 'border-b border-zinc-300' : ''}>
                    <th className="bg-zinc-100 text-left font-semibold text-zinc-700 px-3 py-2 border-r border-zinc-300">
                      Review Goal
                    </th>
                    <td className="px-3 py-2 text-zinc-800 border-r border-zinc-300">
                      {report.goal}
                    </td>
                    <th className="bg-zinc-100 text-left font-semibold text-zinc-700 px-3 py-2 border-r border-zinc-300">
                      Report Scope
                    </th>
                    <td className="px-3 py-2 font-mono text-zinc-800">
                      {report.scope === 'analytics'
                        ? `Analytics (${report.periodLabel})`
                        : report.scope === 'gradebook'
                        ? report.gradebookScopeLabel
                        : `Combined (${report.periodLabel})`}
                    </td>
                  </tr>
                  {report.ascensionSummary && (
                    <tr>
                      <th className="bg-zinc-100 text-left font-semibold text-zinc-700 px-3 py-2 border-r border-zinc-300">
                        Hunter Rank
                      </th>
                      <td className="px-3 py-2 font-mono font-semibold text-zinc-900 border-r border-zinc-300">
                        {report.ascensionSummary.rankName} ({report.ascensionSummary.totalRp}/
                        {report.ascensionSummary.maxRp} RP)
                      </td>
                      <th className="bg-zinc-100 text-left font-semibold text-zinc-700 px-3 py-2 border-r border-zinc-300">
                        Equipped Title
                      </th>
                      <td className="px-3 py-2 text-zinc-800">
                        {report.ascensionSummary.equippedTitle}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            {/* ANALYTICS REPORT SECTIONS */}
            {(report.scope === 'analytics' || report.scope === 'combined') && (
              <>
                {/* 1. Executive Study Analytics Summary */}
                <section className="space-y-2.5 cele-print-avoid-break">
                  <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                    1. Executive Study Analytics Summary
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-300 divide-y sm:divide-y-0 sm:divide-x divide-zinc-300">
                    <div className="p-3">
                      <div className="text-[11px] font-medium text-zinc-500">
                        Period Study Hours
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                        {report.totalHoursInPeriod.toFixed(1)} hrs
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                        {report.totalSessionsInPeriod} sessions &middot; All-time:{' '}
                        {report.allTimeHours.toFixed(1)}h
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="text-[11px] font-medium text-zinc-500">
                        Past 7 Days Velocity
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                        {report.past7DaysHours.toFixed(1)} hrs
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                        Avg {report.past7DaysAvg.toFixed(1)}h/d (Goal {report.dailyGoalHours}h)
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="text-[11px] font-medium text-zinc-500">
                        Consistency Streak
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                        {report.currentStreak} days
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                        Longest streak: {report.longestStreak} days
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="text-[11px] font-medium text-zinc-500">
                        Drill Counters
                      </div>
                      <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                        {report.termsAnswered + report.problemsAnswered}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                        {report.termsAnswered} terms &middot; {report.problemsAnswered} problems
                      </div>
                    </div>
                  </div>
                </section>

                {/* 2. PRC CELE Subject Cluster Distribution */}
                <section className="space-y-2.5 cele-print-avoid-break min-w-0 max-w-full">
                  <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                    2. PRC CELE Subject Cluster Distribution
                  </h2>
                  <div className="w-full overflow-x-auto max-w-full">
                    <table className="w-full border-collapse text-xs border border-zinc-300">
                    <thead>
                      <tr className="cele-paper-thead bg-zinc-900 text-white">
                        <th className="text-left px-3 py-2 font-semibold">Code</th>
                        <th className="text-left px-3 py-2 font-semibold">Subject Cluster</th>
                        <th className="text-right px-3 py-2 font-semibold">Hours</th>
                        <th className="text-right px-3 py-2 font-semibold">Actual Share</th>
                        <th className="text-right px-3 py-2 font-semibold">PRC Weight</th>
                        <th className="text-right px-3 py-2 font-semibold">Variance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                      {report.subjectCoverage.map((row) => (
                        <tr key={row.area} className="even:bg-zinc-50">
                          <td className="px-3 py-2 font-bold text-zinc-900">{row.area}</td>
                          <td className="px-3 py-2 font-sans text-zinc-700">{row.title}</td>
                          <td className="px-3 py-2 text-right">{row.hours.toFixed(1)} hrs</td>
                          <td className="px-3 py-2 text-right font-semibold">{row.sharePct}%</td>
                          <td className="px-3 py-2 text-right text-zinc-600">
                            {row.prcWeightPct}%
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-bold ${
                              Math.abs(row.variancePct) <= 5
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {row.variancePct >= 0 ? '+' : ''}
                            {row.variancePct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    </table>
                  </div>
                </section>

                {/* 3. Time-of-Day Session Density Breakdown */}
                <section className="space-y-2.5 cele-print-avoid-break min-w-0 max-w-full">
                  <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                    3. Time-of-Day Session Density & Peak Windows
                  </h2>
                  <div className="w-full overflow-x-auto max-w-full">
                    <table className="w-full border-collapse text-xs border border-zinc-300">
                    <thead>
                      <tr className="cele-paper-thead bg-zinc-900 text-white">
                        <th className="text-left px-3 py-2 font-semibold">Time Block</th>
                        <th className="text-left px-3 py-2 font-semibold">Window</th>
                        <th className="text-right px-3 py-2 font-semibold">Hours</th>
                        <th className="text-right px-3 py-2 font-semibold">Sessions</th>
                        <th className="text-right px-3 py-2 font-semibold">Share</th>
                        <th className="text-left px-3 py-2 font-semibold">Top Area</th>
                        <th className="text-left px-3 py-2 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                      {report.timeBlocks.filter((b) => b.hours > 0).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-4 text-center font-sans text-zinc-500">
                            No study sessions recorded within this reporting period.
                          </td>
                        </tr>
                      ) : (
                        report.timeBlocks
                          .filter((b) => b.hours > 0)
                          .map((b) => (
                            <tr
                              key={b.label}
                              className={b.isPeak ? 'bg-amber-50 font-semibold' : 'even:bg-zinc-50'}
                            >
                              <td className="px-3 py-2">{b.label}</td>
                              <td className="px-3 py-2 font-sans">{b.windowName}</td>
                              <td className="px-3 py-2 text-right">{b.hours.toFixed(1)} hrs</td>
                              <td className="px-3 py-2 text-right">{b.sessions}</td>
                              <td className="px-3 py-2 text-right">{b.sharePct}%</td>
                              <td className="px-3 py-2">{b.dominantArea}</td>
                              <td className="px-3 py-2">
                                {b.isPeak ? (
                                  <span className="text-amber-800 font-bold">PEAK WINDOW</span>
                                ) : (
                                  <span className="text-zinc-500">Active</span>
                                )}
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                    </table>
                  </div>
                </section>

                {/* 4. Study Session Ledger */}
                <section className="space-y-2.5 min-w-0 max-w-full">
                  <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                    4. Study Session Log Ledger (
                    {Math.min(report.filteredStudyLogs.length, 45)} of{' '}
                    {report.filteredStudyLogs.length} entries)
                  </h2>
                  <div className="w-full overflow-x-auto max-w-full">
                    <table className="w-full border-collapse text-xs border border-zinc-300">
                    <thead>
                      <tr className="cele-paper-thead bg-zinc-900 text-white">
                        <th className="text-left px-2.5 py-1.5 font-semibold w-8">#</th>
                        <th className="text-left px-2.5 py-1.5 font-semibold">Date</th>
                        <th className="text-left px-2.5 py-1.5 font-semibold">Area</th>
                        <th className="text-left px-2.5 py-1.5 font-semibold">Shift / Mode</th>
                        <th className="text-right px-2.5 py-1.5 font-semibold">Hours</th>
                        <th className="text-left px-2.5 py-1.5 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                      {report.filteredStudyLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-3 py-4 text-center font-sans text-zinc-500">
                            No study log records to display.
                          </td>
                        </tr>
                      ) : (
                        report.filteredStudyLogs.slice(0, 45).map((log, idx) => (
                          <tr key={log.id} className="even:bg-zinc-50">
                            <td className="px-2.5 py-1.5 text-zinc-500">{idx + 1}</td>
                            <td className="px-2.5 py-1.5 whitespace-nowrap">{log.date}</td>
                            <td className="px-2.5 py-1.5 font-bold">{formatStudyAreaLabel(log.area)}</td>
                            <td className="px-2.5 py-1.5 font-sans text-zinc-700">
                              {log.shift} &middot; {log.engine}
                            </td>
                            <td className="px-2.5 py-1.5 text-right font-semibold">
                              {Number(log.hours).toFixed(1)}h
                            </td>
                            <td className="px-2.5 py-1.5 font-sans text-zinc-600">
                              {log.notes || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    </table>
                  </div>
                </section>
              </>
            )}

            {/* GRADEBOOK REPORT SECTIONS */}
            {(report.scope === 'gradebook' || report.scope === 'combined') && (
              <>
                {(() => {
                  const secOffset = report.scope === 'combined' ? 5 : 1;
                  return (
                    <>
                      {/* Executive Gradebook Performance Summary */}
                      <section className="space-y-2.5 cele-print-avoid-break">
                        <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                          {secOffset}. Gradebook Executive Performance Summary
                        </h2>
                        <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-300 divide-y sm:divide-y-0 sm:divide-x divide-zinc-300">
                          <div className="p-3">
                            <div className="text-[11px] font-medium text-zinc-500">
                              Evaluated Exams
                            </div>
                            <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                              {report.evaluatedExams.length}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                              Total on file: {report.allExamCount}
                            </div>
                          </div>

                          <div className="p-3">
                            <div className="text-[11px] font-medium text-zinc-500">
                              Mean Score Rating
                            </div>
                            <div
                              className={`text-lg font-extrabold font-mono tabular-nums mt-0.5 ${
                                report.meanExamRating >= 70
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {report.meanExamRating.toFixed(1)}%
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                              Overall avg: {report.overallMeanExamRating.toFixed(1)}%
                            </div>
                          </div>

                          <div className="p-3">
                            <div className="text-[11px] font-medium text-zinc-500">
                              PRC 70% Passing Rate
                            </div>
                            <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                              {report.passingRatePct}%
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                              {report.passedCount} / {report.evaluatedExams.length} passed
                            </div>
                          </div>

                          <div className="p-3">
                            <div className="text-[11px] font-medium text-zinc-500">
                              Projected CELE GWA
                            </div>
                            <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                              {report.estimatedWeightedGwa !== null
                                ? `${report.estimatedWeightedGwa.toFixed(2)}%`
                                : 'Incomplete'}
                            </div>
                            <div className="text-[11px] font-mono text-zinc-500">
                              35% PSAD / 30% HPGE / 35% MSTE
                            </div>
                          </div>
                        </div>
                      </section>

                      {/* Subject Area & Assessment Type Breakdown */}
                      <section className="space-y-3 cele-print-avoid-break min-w-0 max-w-full">
                        <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                          {secOffset + 1}. Subject Area & Assessment Type Breakdown
                        </h2>
                        <div className="w-full overflow-x-auto max-w-full">
                          <table className="w-full border-collapse text-xs border border-zinc-300">
                          <thead>
                            <tr className="cele-paper-thead bg-zinc-900 text-white">
                              <th className="text-left px-3 py-2 font-semibold">Subject Area</th>
                              <th className="text-right px-3 py-2 font-semibold">Exams</th>
                              <th className="text-right px-3 py-2 font-semibold">Mean Score</th>
                              <th className="text-right px-3 py-2 font-semibold">High / Low</th>
                              <th className="text-right px-3 py-2 font-semibold">vs 70% PRC</th>
                              <th className="text-left px-3 py-2 font-semibold">Standing</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                            {report.areaBreakdown.map((row) => (
                              <tr key={row.area} className="even:bg-zinc-50">
                                <td className="px-3 py-2 font-bold">{row.area}</td>
                                <td className="px-3 py-2 text-right">{row.count}</td>
                                <td className="px-3 py-2 text-right font-semibold">
                                  {row.count > 0 ? `${row.avgPct.toFixed(1)}%` : '—'}
                                </td>
                                <td className="px-3 py-2 text-right text-zinc-600">
                                  {row.count > 0
                                    ? `${row.highestPct.toFixed(1)}% / ${row.lowestPct.toFixed(1)}%`
                                    : '—'}
                                </td>
                                <td
                                  className={`px-3 py-2 text-right font-bold ${
                                    row.count === 0
                                      ? 'text-zinc-400'
                                      : row.varianceFrom70 >= 0
                                      ? 'text-emerald-700'
                                      : 'text-rose-700'
                                  }`}
                                >
                                  {row.count > 0
                                    ? `${row.varianceFrom70 >= 0 ? '+' : ''}${row.varianceFrom70.toFixed(1)}%`
                                    : '—'}
                                </td>
                                <td className="px-3 py-2 font-bold">
                                  {row.standing === 'PASSING' ? (
                                    <span className="text-emerald-700">PASSING</span>
                                  ) : row.standing === 'NEEDS REVIEW' ? (
                                    <span className="text-rose-700">NEEDS REVIEW</span>
                                  ) : (
                                    <span className="text-zinc-400">NO DATA</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          </table>
                        </div>

                        {report.typeBreakdown.length > 0 && (
                          <div className="w-full overflow-x-auto max-w-full">
                            <table className="w-full border-collapse text-xs border border-zinc-300">
                            <thead>
                              <tr className="cele-paper-subthead bg-zinc-800 text-white">
                                <th className="text-left px-3 py-1.5 font-semibold">
                                  Assessment Type
                                </th>
                                <th className="text-right px-3 py-1.5 font-semibold">Count</th>
                                <th className="text-right px-3 py-1.5 font-semibold">
                                  Mean Score
                                </th>
                                <th className="text-right px-3 py-1.5 font-semibold">
                                  vs 70% PRC
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                              {report.typeBreakdown.map((t) => (
                                <tr key={t.type} className="even:bg-zinc-50">
                                  <td className="px-3 py-1.5 font-sans font-medium">{t.type}</td>
                                  <td className="px-3 py-1.5 text-right">{t.count}</td>
                                  <td className="px-3 py-1.5 text-right font-semibold">
                                    {t.avgPct.toFixed(1)}%
                                  </td>
                                  <td
                                    className={`px-3 py-1.5 text-right font-bold ${
                                      t.varianceFrom70 >= 0 ? 'text-emerald-700' : 'text-rose-700'
                                    }`}
                                  >
                                    {t.varianceFrom70 >= 0 ? '+' : ''}
                                    {t.varianceFrom70.toFixed(1)}%
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            </table>
                          </div>
                        )}
                      </section>

                      {/* Complete Examination Score Transcript */}
                      <section className="space-y-2.5 min-w-0 max-w-full">
                        <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                          {secOffset + 2}. Examination Score Transcript ({report.evaluatedExams.length}{' '}
                          entries)
                        </h2>
                        <div className="w-full overflow-x-auto max-w-full">
                          <table className="w-full border-collapse text-xs border border-zinc-300">
                          <thead>
                            <tr className="cele-paper-thead bg-zinc-900 text-white">
                              <th className="text-left px-2.5 py-1.5 font-semibold w-8">#</th>
                              <th className="text-left px-2.5 py-1.5 font-semibold">Date</th>
                              <th className="text-left px-2.5 py-1.5 font-semibold">
                                Assessment Title / Notes
                              </th>
                              <th className="text-left px-2.5 py-1.5 font-semibold">Area</th>
                              <th className="text-left px-2.5 py-1.5 font-semibold">Type</th>
                              <th className="text-right px-2.5 py-1.5 font-semibold">Raw</th>
                              <th className="text-right px-2.5 py-1.5 font-semibold">Rating</th>
                              <th className="text-left px-2.5 py-1.5 font-semibold">Remarks</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                            {report.evaluatedExams.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={8}
                                  className="px-3 py-4 text-center font-sans text-zinc-500"
                                >
                                  No recorded examination scores found for this scope.
                                </td>
                              </tr>
                            ) : (
                              report.evaluatedExams.map((ex, idx) => (
                                <tr key={ex.id} className="even:bg-zinc-50">
                                  <td className="px-2.5 py-1.5 text-zinc-500">{idx + 1}</td>
                                  <td className="px-2.5 py-1.5 whitespace-nowrap">
                                    {ex.date || '—'}
                                  </td>
                                  <td className="px-2.5 py-1.5 font-sans text-zinc-800">
                                    {ex.gateTitle
                                      ? `${ex.gateTitle}${ex.attemptNumber ? ` (Attempt #${ex.attemptNumber})` : ''}`
                                      : ex.notes || `${ex.area} ${ex.type}`}
                                  </td>
                                  <td className="px-2.5 py-1.5 font-bold">{ex.area}</td>
                                  <td className="px-2.5 py-1.5 font-sans text-zinc-700">
                                    {ex.type}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right">
                                    {ex.correctItems}/{ex.totalItems}
                                  </td>
                                  <td className="px-2.5 py-1.5 text-right font-bold">
                                    {ex.percentage.toFixed(1)}%
                                  </td>
                                  <td className="px-2.5 py-1.5 font-bold">
                                    {ex.percentage >= 70 ? (
                                      <span className="text-emerald-700">PASSED</span>
                                    ) : (
                                      <span className="text-rose-700">BELOW 70%</span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                          </table>
                        </div>
                      </section>
                    </>
                  );
                })()}
              </>
            )}

            {/* Ascension & Syllabus Mastery Summary */}
            {report.ascensionSummary && (
              <section className="space-y-2.5 cele-print-avoid-break min-w-0 max-w-full">
                <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                  {report.scope === 'combined'
                    ? '8. Ascension & Syllabus Mastery Summary'
                    : report.scope === 'analytics'
                    ? '5. Ascension & Syllabus Mastery Summary'
                    : '4. Ascension & Syllabus Mastery Summary'}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-zinc-300 divide-y sm:divide-y-0 sm:divide-x divide-zinc-300">
                  <div className="p-3">
                    <div className="text-[11px] font-medium text-zinc-500">Hunter Rank</div>
                    <div className="text-sm font-extrabold text-zinc-900 mt-0.5">
                      {report.ascensionSummary.rankName}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500">
                      {report.ascensionSummary.rankShortLabel}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] font-medium text-zinc-500">Equipped Title</div>
                    <div className="text-sm font-extrabold text-zinc-900 mt-0.5">
                      {report.ascensionSummary.equippedTitle}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500">Active Profile Crest</div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] font-medium text-zinc-500">Total Rank Points</div>
                    <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                      {report.ascensionSummary.totalRp}{' '}
                      <span className="text-xs font-normal text-zinc-500">
                        / {report.ascensionSummary.maxRp}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500">Cumulative RP</div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] font-medium text-zinc-500">Syllabus Cleared</div>
                    <div className="text-lg font-extrabold font-mono tabular-nums text-zinc-900 mt-0.5">
                      {report.ascensionSummary.overallCompletionPct.toFixed(1)}%
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 tabular-nums">
                      {report.ascensionSummary.totalClaimed} / {report.ascensionSummary.totalTopics}{' '}
                      topics
                    </div>
                  </div>
                </div>

                {(report.ascensionSummary.gateVerifiedCount !== undefined ||
                  report.ascensionSummary.gateTimerFormatted) && (
                  <div className="grid grid-cols-3 border border-zinc-300 divide-x divide-zinc-300 bg-zinc-50 text-xs">
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-600">Gate-Verified Topics</span>
                      <span className="font-mono font-bold text-zinc-900 tabular-nums">
                        {report.ascensionSummary.gateVerifiedCount ?? 0}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-600">Red Gate Cleared</span>
                      <span className="font-mono font-bold text-rose-700 tabular-nums">
                        {report.ascensionSummary.redGateVerifiedCount ?? 0}
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-600">Gate Timer Logged</span>
                      <span className="font-mono font-bold text-zinc-900 tabular-nums">
                        {report.ascensionSummary.gateTimerFormatted || '00:00'}
                      </span>
                    </div>
                  </div>
                )}

                <div className="w-full overflow-x-auto max-w-full">
                  <table className="w-full border-collapse text-xs border border-zinc-300">
                    <thead>
                      <tr className="cele-paper-thead bg-zinc-900 text-white">
                        <th className="text-left px-3 py-2 font-semibold">CELE Area</th>
                        <th className="text-right px-3 py-2 font-semibold">Cleared Topics</th>
                        <th className="text-right px-3 py-2 font-semibold">Remaining</th>
                        <th className="text-right px-3 py-2 font-semibold">Completion</th>
                        <th className="text-right px-3 py-2 font-semibold">Earned RP</th>
                        <th className="text-right px-3 py-2 font-semibold">Max RP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                      {report.ascensionSummary.areas.map((a) => (
                        <tr key={a.area} className="even:bg-zinc-50">
                          <td className="px-3 py-2 font-bold text-zinc-900">{a.area}</td>
                          <td className="px-3 py-2 text-right">{a.completed}</td>
                          <td className="px-3 py-2 text-right text-zinc-600">
                            {Math.max(0, a.total - a.completed)}
                          </td>
                          <td className="px-3 py-2 text-right font-semibold text-amber-700">
                            {a.completionPct.toFixed(1)}%
                          </td>
                          <td className="px-3 py-2 text-right font-semibold">
                            {a.earnedRp} RP
                          </td>
                          <td className="px-3 py-2 text-right text-zinc-500">{a.maxRp} RP</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Analytical Remarks & Action Plan */}
            {report.remarks.length > 0 && (
              <section className="space-y-2 cele-print-avoid-break">
                <h2 className="text-sm font-bold text-zinc-900 pb-1 border-b-2 border-amber-600">
                  {(() => {
                    const baseIdx =
                      report.scope === 'combined' ? 8 : report.scope === 'analytics' ? 5 : 4;
                    const finalIdx = baseIdx + (report.ascensionSummary ? 1 : 0);
                    return `${finalIdx}. Analytical Remarks & Action Plan`;
                  })()}
                </h2>
                <ul className="space-y-1.5 text-xs text-zinc-700 list-disc pl-5">
                  {report.remarks.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Formal Sign-Off Footer */}
            <footer className="pt-4 border-t border-zinc-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
              <div className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  CELE Grind Tracker &middot; Standardized PDF Report ({report.docRef})
                </span>
              </div>
              <span>PRC Passing Standard Reference: 70.0% GWA</span>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
