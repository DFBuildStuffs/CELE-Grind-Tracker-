import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { StudyArea, StudyLogRecord } from '../types';
import { allocateHoursByArea, formatStudyAreaLabel, isCombinedStudyArea } from '../utils/studyAreaUtils';
import { formatElapsedTimer } from '../utils/gateStorage';
import { STREAK_BADGES, StreakMilestoneBadge } from '../data/streakBadges';
import { CircleStreakBadge } from './CircleStreakBadge';
import {
  BarChart3,
  TrendingUp,
  Flame,
  Award,
  Calendar,
  Clock,
  CheckCircle2,
  Zap,
  Target,
  ChevronRight,
  Shield,
  Layers,
  BookOpen,
  Calculator,
  Plus,
  X,
  History,
  Trash2,
  Sparkles,
  Edit3,
  RotateCcw,
  Check,
  Printer,
  ArrowRight,
  Tag,
  BookMarked,
} from 'lucide-react';
import { SwipeableModalCard } from './SwipeableModalCard';
import { PerformanceTrendsCard } from './PerformanceTrendsCard';
import { PrintReportModal } from './PrintReportModal';
import { TagSelector } from './TagSelector';
import { getTagBadgeClasses, hasTag, normalizeTags } from '../utils/studyTags';

export const ProgressDashboard: React.FC = () => {
  const {
    studyLogs,
    addStudyLog,
    updateStudyLog,
    deleteStudyLog,
    examScores,
    ledgerEntries,
    streak,
    userProfile,
    updateUserProfile,
    showToast,
    incrementTermsAnswered,
    incrementProblemsAnswered,
    setTermsAnswered,
    setProblemsAnswered,
    triggerStreakCelebration,
    gateTimerSeconds,
    generalStudySeconds,
    isGateTimerRunning,
    setView,
  } = useApp();

  const isLight = userProfile?.theme === 'light';

  const [dailyGoalInput, setDailyGoalInput] = useState<number>(userProfile.dailyGoalHours || 4);
  const [showGoalEdit, setShowGoalEdit] = useState(false);

  // Manual Offline Study Time Modal State (Add)
  const [isAddHoursModalOpen, setIsAddHoursModalOpen] = useState(false);
  const [manualHours, setManualHours] = useState<number>(1.5);
  const [manualArea, setManualArea] = useState<'PSAD' | 'HPGE' | 'MSTE' | 'PSAD+HPGE+MSTE'>('PSAD');
  const [manualShift, setManualShift] = useState<string>('Afternoon Shift');
  const [manualDate, setManualDate] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [manualNotes, setManualNotes] = useState<string>('');
  const [manualTags, setManualTags] = useState<string[]>([]);

  // Edit Existing Session Modal State
  const [isEditSessionModalOpen, setIsEditSessionModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editSessionHours, setEditSessionHours] = useState<number>(1.5);
  const [editSessionArea, setEditSessionArea] = useState<StudyArea>('MSTE');
  const [editSessionDate, setEditSessionDate] = useState<string>('');
  const [editSessionShift, setEditSessionShift] = useState<string>('Afternoon Shift');
  const [editSessionNotes, setEditSessionNotes] = useState<string>('');
  const [editSessionTags, setEditSessionTags] = useState<string[]>([]);

  // History expansion & tag filtering state
  const [showAllHistory, setShowAllHistory] = useState<boolean>(false);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);

  // Standardized Print / PDF Report Modal State
  const [isPrintReportOpen, setIsPrintReportOpen] = useState<boolean>(false);

  // Inline Edit States for Terms & Problems Answered
  const [editingTerms, setEditingTerms] = useState(false);
  const [termsDraft, setTermsDraft] = useState<string>('0');
  const [editingProblems, setEditingProblems] = useState(false);
  const [problemsDraft, setProblemsDraft] = useState<string>('0');

  // Compute daily and weekly statistics
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

  // Past 7 days calculation
  const last7Days: Array<{ dateStr: string; dayLabel: string; hours: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });

    // Aggregate hours from studyLogs for this day
    const dayHours = studyLogs
      .filter((log) => !log.isDeleted && log.date === dateStr)
      .reduce((sum, item) => sum + item.hours, 0);

    last7Days.push({ dateStr, dayLabel, hours: Number(dayHours.toFixed(1)) });
  }

  const weeklyTotalHours = last7Days.reduce((acc, d) => acc + d.hours, 0);
  const maxDayHours = Math.max(...last7Days.map((d) => d.hours), userProfile.dailyGoalHours, 6);

  // Today's hours
  const todayHours = last7Days[6].hours;
  const todayGoalPercent = Math.min(100, Math.round((todayHours / (userProfile.dailyGoalHours || 4)) * 100));

  // Subject breakdown across all time
  let psadHours = 0;
  let hpgeHours = 0;
  let msteHours = 0;

  const activeStudyLogs = studyLogs.filter((log) => !log.isDeleted);
  const activeLedgerEntries = ledgerEntries.filter((entry) => !entry.isDeleted);

  const suggestedTags = normalizeTags([
    ...activeStudyLogs.flatMap((log) => log.tags || []),
    ...activeLedgerEntries.flatMap((entry) => entry.tags || []),
  ]);

  interface TagTrackingMetric {
    tag: string;
    hours: number;
    sessionCount: number;
    ledgerCount: number;
    latestDate: string;
  }

  const tagTrackingMap = new Map<string, TagTrackingMetric>();

  activeStudyLogs.forEach((log) => {
    const tagsForLog = normalizeTags(log.tags);
    tagsForLog.forEach((tag) => {
      const key = tag.toLowerCase();
      const existing = tagTrackingMap.get(key);
      if (existing) {
        existing.hours += Number(log.hours) || 0;
        existing.sessionCount += 1;
        if (log.date > existing.latestDate) existing.latestDate = log.date;
      } else {
        tagTrackingMap.set(key, {
          tag,
          hours: Number(log.hours) || 0,
          sessionCount: 1,
          ledgerCount: 0,
          latestDate: log.date,
        });
      }
    });
  });

  activeLedgerEntries.forEach((entry) => {
    const tagsForEntry = normalizeTags(entry.tags);
    tagsForEntry.forEach((tag) => {
      const key = tag.toLowerCase();
      const existing = tagTrackingMap.get(key);
      if (existing) {
        existing.ledgerCount += 1;
        if (entry.date > existing.latestDate) existing.latestDate = entry.date;
      } else {
        tagTrackingMap.set(key, {
          tag,
          hours: 0,
          sessionCount: 0,
          ledgerCount: 1,
          latestDate: entry.date,
        });
      }
    });
  });

  const tagAnalytics = Array.from(tagTrackingMap.values()).sort(
    (a, b) =>
      b.hours - a.hours ||
      b.sessionCount + b.ledgerCount - (a.sessionCount + a.ledgerCount) ||
      a.tag.localeCompare(b.tag)
  );

  const filteredStudyLogs = selectedTagFilter
    ? activeStudyLogs.filter((log) => hasTag(log.tags, selectedTagFilter))
    : activeStudyLogs;

  const filteredLedgerByTag = selectedTagFilter
    ? activeLedgerEntries.filter((entry) => hasTag(entry.tags, selectedTagFilter))
    : [];

  activeStudyLogs.forEach((log) => {
    const split = allocateHoursByArea(log.area, log.hours);
    psadHours += split.PSAD;
    hpgeHours += split.HPGE;
    msteHours += split.MSTE;
  });

  const allHours = psadHours + hpgeHours + msteHours;
  const psadPct = allHours > 0 ? Math.round((psadHours / allHours) * 100) : 0;
  const hpgePct = allHours > 0 ? Math.round((hpgeHours / allHours) * 100) : 0;
  const mstePct = allHours > 0 ? Math.round((msteHours / allHours) * 100) : 0;

  // Mock scores average
  const avgExamScore =
    examScores.length > 0
      ? (
          examScores.reduce((acc, item) => acc + item.percentage, 0) /
          examScores.length
        ).toFixed(1)
      : '0.0';

  // Badges milestones up to 200 days
  const badges = [
    { days: 3, title: 'Hard Hat Apprentice', icon: '👷', desc: 'Completed 3 consecutive study grind days' },
    { days: 7, title: 'Transit Surveyor', icon: '📐', desc: 'Maintained a full 1-week continuous grind' },
    { days: 14, title: 'Foundation Master', icon: '🏗️', desc: 'Two weeks of unshakeable board exam discipline' },
    { days: 30, title: 'Structural Titan', icon: '🏛️', desc: '30-day mastery streak across PSAD, HPGE, and MSTE' },
    { days: 60, title: 'Hydraulic Flow Achiever', icon: '🌊', desc: 'Two solid months of steady problem-solving momentum' },
    { days: 90, title: 'Quarter-Year Veteran', icon: '⚡', desc: '90 days of sustained grit, formulas, and mock exams' },
    { days: 120, title: 'Iron Will Engineer', icon: '🛡️', desc: 'Four months of unstoppable engineering mastery' },
    { days: 150, title: 'Licensure Prodigy', icon: '🏆', desc: 'Five months of elite topnotcher consistency' },
    { days: 180, title: 'CELE Board Legend', icon: '👑', desc: 'Half-year 180-day grind streak — Ready for the PRC Oath!' },
    { days: 200, title: '200-Day Grandmaster Engineer', icon: '🌟', desc: '200 days of unbroken study streak — Ultimate PRC CELE dedication!' },
  ];

  const handleUpdateGoal = () => {
    updateUserProfile({ dailyGoalHours: dailyGoalInput });
    setShowGoalEdit(false);
    showToast(`Daily study goal updated to ${dailyGoalInput} hours!`);
  };

  const handleSaveManualHours = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualHours || manualHours <= 0) {
      showToast('Please enter a valid study duration greater than 0.');
      return;
    }
    if (manualHours > 24) {
      showToast('Study duration cannot exceed 24 hours for a single entry.');
      return;
    }

    const cleanedTags = normalizeTags(manualTags);

    addStudyLog({
      date: manualDate,
      area: manualArea,
      hours: Number(Number(manualHours).toFixed(1)),
      shift: manualShift,
      engine: 'Manual Entry (Offline Study)',
      notes: manualNotes.trim() || undefined,
      ...(cleanedTags.length > 0 ? { tags: cleanedTags } : {}),
    });

    setIsAddHoursModalOpen(false);
    setManualNotes('');
    setManualTags([]);
  };

  const handleOpenEditSession = (log: StudyLogRecord) => {
    setEditingSessionId(log.id);
    setEditSessionHours(log.hours);
    const validArea: StudyArea =
      log.area === 'PSAD' ||
      log.area === 'HPGE' ||
      log.area === 'MSTE' ||
      log.area === 'PSAD+HPGE+MSTE' ||
      log.area === 'PSAD+MSTE' ||
      log.area === 'MSTE+HPGE' ||
      log.area === 'HPGE+PSAD' ||
      log.area === 'General'
        ? log.area
        : 'PSAD';
    setEditSessionArea(validArea);
    setEditSessionDate(log.date);
    setEditSessionShift(log.shift);
    setEditSessionNotes(log.notes || '');
    setEditSessionTags(normalizeTags(log.tags));
    setIsEditSessionModalOpen(true);
  };

  const handleSaveEditSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSessionId) return;

    if (editSessionHours <= 0) {
      showToast('Study duration must be greater than 0.');
      return;
    }
    if (editSessionHours > 24) {
      showToast('Study duration cannot exceed 24 hours.');
      return;
    }

    updateStudyLog(editingSessionId, {
      area: editSessionArea,
      hours: Number(Number(editSessionHours).toFixed(1)),
      date: editSessionDate,
      shift: editSessionShift,
      notes: editSessionNotes.trim() || undefined,
      tags: normalizeTags(editSessionTags),
    });

    setIsEditSessionModalOpen(false);
    setEditingSessionId(null);
    setEditSessionTags([]);
  };

  // Quick switch area handler (e.g. PSAD -> MSTE or Combined 3 Areas directly)
  const handleQuickSwitchArea = (log: StudyLogRecord, targetArea: StudyArea) => {
    updateStudyLog(log.id, { area: targetArea });
    showToast(`✓ Changed study area from ${formatStudyAreaLabel(log.area)} to ${formatStudyAreaLabel(targetArea)}!`);
  };

  const latestLog = activeStudyLogs.length > 0 ? activeStudyLogs[0] : null;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div
        className={`p-5 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden flex flex-col gap-4 ${
          isLight
            ? 'bg-gradient-to-r from-amber-50 via-orange-50/50 to-white border-amber-200/80 shadow-amber-500/5'
            : 'bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800'
        }`}
      >
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4 w-full min-w-0">
          <div className="min-w-0 flex-1">
            <div
              className={`inline-flex items-center space-x-2 px-3 py-1 rounded-lg border text-xs font-mono font-bold mb-3 max-w-full ${
                isLight
                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">PERFORMANCE & REVIEW ANALYTICS</span>
            </div>
            <h1
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              Progress Dashboard
            </h1>
            <p
              className={`text-xs mt-1 font-mono ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              Monitor review momentum, study distribution, and cumulative grind hours.
            </p>
          </div>

          {/* Action Hub & Quick Streak Card */}
          <div className="flex flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 min-w-0 max-w-full">
            {/* Print / PDF Summary Report Button */}
            <button
              type="button"
              onClick={() => setIsPrintReportOpen(true)}
              className={`px-4 py-3 rounded-2xl border font-bold font-mono text-xs flex items-center justify-center space-x-2 cursor-pointer transition-all active:scale-95 whitespace-nowrap shrink-0 ${
                isLight
                  ? 'bg-white hover:bg-zinc-50 border-zinc-300 text-zinc-800 shadow-sm'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-100'
              }`}
              title="Open standardized PDF & Print report preview for Analytics"
            >
              <Printer className="w-4 h-4 text-amber-500 shrink-0" />
              <span>PRINT REPORT</span>
            </button>

            {/* Log Offline / Untracked Hours Button */}
            <button
              onClick={() => {
                setManualDate(todayStr);
                setIsAddHoursModalOpen(true);
              }}
              className="px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold font-mono text-xs flex items-center justify-center space-x-2 shadow-lg shadow-amber-500/20 cursor-pointer transition-all active:scale-95 whitespace-nowrap shrink-0"
              title="Add untracked or offline study time to your total"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>ADD STUDY TIME</span>
            </button>

            {/* Streak Card */}
            <div
              className={`p-3.5 sm:p-4 rounded-2xl border flex items-center space-x-3 sm:space-x-4 shadow-xl min-w-0 max-w-full ${
                isLight
                  ? 'bg-white border-amber-300/80 shadow-amber-500/5'
                  : 'bg-zinc-950 border-amber-500/40'
              }`}
            >
              <div
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-extrabold text-2xl shadow-lg shrink-0 ${
                  streak.currentStreak > 0
                    ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-black shadow-amber-500/20'
                    : isLight
                    ? 'bg-zinc-100 text-zinc-400 border border-zinc-200'
                    : 'bg-zinc-900 text-zinc-600 border border-zinc-800'
                }`}
              >
                <Flame className={`w-6 h-6 sm:w-7 sm:h-7 ${streak.currentStreak > 0 ? 'fill-black text-black' : 'text-zinc-500'}`} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span
                    className={`text-2xl sm:text-3xl font-black font-mono ${
                      isLight ? 'text-amber-600' : 'text-amber-400'
                    }`}
                  >
                    {streak.currentStreak}
                  </span>
                  <span
                    className={`text-xs font-mono uppercase font-bold ${
                      isLight ? 'text-zinc-600' : 'text-zinc-400'
                    }`}
                  >
                    Day Streak
                  </span>
                </div>
                <p className={`text-[11px] truncate ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  Best Streak: {streak.longestStreak} days
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Latest Session Quick Action / Undo Banner (Specifically solves mistake corrections) */}
      {latestLog && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-md transition-all overflow-hidden ${
            isLight
              ? 'bg-amber-50/90 border-amber-300/80 text-zinc-900'
              : 'bg-zinc-900/95 border-amber-500/40 text-white'
          }`}
        >
          <div className="flex items-start sm:items-center space-x-3 min-w-0 flex-1">
            <div
              className={`p-2 rounded-xl mt-0.5 sm:mt-0 shrink-0 ${
                isLight ? 'bg-amber-200 text-amber-800' : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              <History className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                <span className="text-[10px] font-mono uppercase font-extrabold px-1.5 py-0.5 rounded bg-amber-500 text-black shrink-0">
                  Latest Log
                </span>
                <span
                  className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                    isCombinedStudyArea(latestLog.area)
                      ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40'
                      : latestLog.area === 'PSAD'
                      ? 'bg-orange-500/20 text-orange-500 border border-orange-500/40'
                      : latestLog.area === 'HPGE'
                      ? 'bg-amber-500/20 text-amber-500 border border-amber-500/40'
                      : 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/40'
                  }`}
                >
                  {formatStudyAreaLabel(latestLog.area)}
                </span>
                <span className="font-extrabold text-sm">
                  +{latestLog.hours} hrs ({latestLog.shift})
                </span>
                {latestLog.notes && (
                  <span className={`text-xs italic truncate max-w-full sm:max-w-xs ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                    &ldquo;{latestLog.notes}&rdquo;
                  </span>
                )}
              </div>
              <p className={`text-[11px] font-mono mt-0.5 truncate ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                Date: {latestLog.date} &bull; Engine: {latestLog.engine}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto max-w-full">
            {/* Quick-switch buttons for common area corrections */}
            {latestLog.area !== 'MSTE' && (
              <button
                onClick={() => handleQuickSwitchArea(latestLog, 'MSTE')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-900 border-yellow-300'
                    : 'bg-yellow-500/15 hover:bg-yellow-500/25 text-yellow-400 border-yellow-500/40'
                }`}
                title="Switch area directly to MSTE"
              >
                &rarr; Switch to MSTE
              </button>
            )}

            {latestLog.area !== 'PSAD' && (
              <button
                onClick={() => handleQuickSwitchArea(latestLog, 'PSAD')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-orange-100 hover:bg-orange-200 text-orange-900 border-orange-300'
                    : 'bg-orange-500/15 hover:bg-orange-500/25 text-orange-400 border-orange-500/40'
                }`}
                title="Switch area directly to PSAD"
              >
                &rarr; Switch to PSAD
              </button>
            )}

            {latestLog.area !== 'HPGE' && (
              <button
                onClick={() => handleQuickSwitchArea(latestLog, 'HPGE')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                    : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border-amber-500/40'
                }`}
                title="Switch area directly to HPGE"
              >
                &rarr; Switch to HPGE
              </button>
            )}

            {latestLog.area !== 'PSAD+HPGE+MSTE' && (
              <button
                onClick={() => handleQuickSwitchArea(latestLog, 'PSAD+HPGE+MSTE')}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
                    : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border-emerald-500/40'
                }`}
                title="Switch area directly to Combined All 3 Areas (PSAD + HPGE + MSTE)"
              >
                &rarr; All 3 Areas
              </button>
            )}

            <button
              onClick={() => handleOpenEditSession(latestLog)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center space-x-1 cursor-pointer transition-colors ${
                isLight
                  ? 'bg-white hover:bg-zinc-100 text-zinc-700 border-zinc-300'
                  : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700'
              }`}
              title="Edit session details, hours, or subject"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>

            <button
              onClick={() => deleteStudyLog(latestLog.id)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center space-x-1 cursor-pointer transition-colors ${
                isLight
                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-300'
                  : 'bg-rose-950/30 hover:bg-rose-950/60 text-rose-400 border-rose-800/60'
              }`}
              title="Undo and remove this logged session"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
          </div>
        </div>
      )}

      {/* Highlights Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Grind Card */}
        <div
          className={`p-5 rounded-2xl border space-y-3 shadow-lg ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div
            className={`flex justify-between items-center text-xs font-mono ${
              isLight ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            <span>TODAY'S GRIND</span>
            <Target className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <span
              className={`text-3xl font-extrabold font-mono ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {todayHours.toFixed(1)}
            </span>
            <span
              className={`text-xs font-mono ml-1 ${
                isLight ? 'text-zinc-500' : 'text-zinc-500'
              }`}
            >
              / {userProfile.dailyGoalHours} hrs
            </span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div
              className={`w-full rounded-full h-2 overflow-hidden border ${
                isLight
                  ? 'bg-zinc-100 border-zinc-200'
                  : 'bg-zinc-950 border-zinc-800'
              }`}
            >
              <div
                className="bg-gradient-to-r from-amber-500 to-orange-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${todayGoalPercent}%` }}
              />
            </div>
            <div
              className={`flex justify-between text-[10px] font-mono ${
                isLight ? 'text-zinc-600' : 'text-zinc-400'
              }`}
            >
              <span>Goal: {todayGoalPercent}% completed</span>
              <button
                onClick={() => setShowGoalEdit(!showGoalEdit)}
                className="text-amber-500 hover:underline cursor-pointer"
              >
                Edit Target
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => {
                setManualDate(todayStr);
                setIsAddHoursModalOpen(true);
              }}
              className="text-[11px] font-mono text-amber-500 hover:text-amber-600 flex items-center space-x-1 cursor-pointer font-bold"
            >
              <Plus className="w-3 h-3" />
              <span>Add Untracked Time</span>
            </button>
          </div>

          {showGoalEdit && (
            <div
              className={`pt-2 flex items-center space-x-2 border-t ${
                isLight ? 'border-zinc-200' : 'border-zinc-800'
              }`}
            >
              <input
                type="number"
                min="1"
                max="16"
                value={dailyGoalInput}
                onChange={(e) => setDailyGoalInput(Number(e.target.value))}
                className={`w-16 p-1.5 text-center text-xs rounded-lg border font-mono ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                    : 'bg-zinc-950 border-zinc-700 text-white'
                }`}
              />
              <button
                onClick={handleUpdateGoal}
                className="px-2.5 py-1 text-xs rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold font-mono cursor-pointer"
              >
                Save
              </button>
            </div>
          )}
        </div>

        {/* Weekly Total Card */}
        <div
          className={`p-5 rounded-2xl border space-y-3 shadow-lg ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div
            className={`flex justify-between items-center text-xs font-mono ${
              isLight ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            <span>PAST 7 DAYS TOTAL</span>
            <Calendar className="w-4 h-4 text-orange-500" />
          </div>
          <div>
            <span
              className={`text-3xl font-extrabold font-mono ${
                isLight ? 'text-amber-600' : 'text-amber-400'
              }`}
            >
              {weeklyTotalHours.toFixed(1)}
            </span>
            <span
              className={`text-xs font-mono ml-1 ${
                isLight ? 'text-zinc-500' : 'text-zinc-500'
              }`}
            >
              hours
            </span>
          </div>
          <p className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
            Avg. {(weeklyTotalHours / 7).toFixed(1)} hrs/day across all shifts
          </p>
        </div>

        {/* Cumulative All Time Card */}
        <div
          className={`p-5 rounded-2xl border space-y-3 shadow-lg ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div
            className={`flex justify-between items-center text-xs font-mono ${
              isLight ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            <span>CUMULATIVE GRIND</span>
            <Clock className="w-4 h-4 text-yellow-500" />
          </div>
          <div>
            <span
              className={`text-3xl font-extrabold font-mono ${
                isLight ? 'text-yellow-600' : 'text-yellow-400'
              }`}
            >
              {(psadHours + hpgeHours + msteHours).toFixed(1)}
            </span>
            <span
              className={`text-xs font-mono ml-1 ${
                isLight ? 'text-zinc-500' : 'text-zinc-500'
              }`}
            >
              hrs total
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className={isLight ? 'text-zinc-500' : 'text-zinc-400'}>
              {activeStudyLogs.length} session{activeStudyLogs.length === 1 ? '' : 's'} recorded
            </span>
            <button
              onClick={() => {
                setManualDate(todayStr);
                setIsAddHoursModalOpen(true);
              }}
              className="text-[11px] font-mono text-amber-500 hover:text-amber-600 font-bold flex items-center space-x-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Hours</span>
            </button>
          </div>
        </div>

        {/* Gradebook Average Card */}
        <div
          className={`p-5 rounded-2xl border space-y-3 shadow-lg ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div
            className={`flex justify-between items-center text-xs font-mono ${
              isLight ? 'text-zinc-500' : 'text-zinc-400'
            }`}
          >
            <span>GRADEBOOK AVERAGE</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <span
              className={`text-3xl font-extrabold font-mono ${
                Number(avgExamScore) >= 70
                  ? isLight
                    ? 'text-emerald-600'
                    : 'text-emerald-400'
                  : isLight
                  ? 'text-amber-600'
                  : 'text-amber-400'
              }`}
            >
              {avgExamScore}%
            </span>
          </div>
          <p className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
            {examScores.length === 0
              ? '0 exams recorded in Gradebook'
              : Number(avgExamScore) >= 70
              ? 'Above 70% passing threshold! 🎯'
              : 'Keep grinding toward 70% GWA'}
          </p>
        </div>
      </div>

      {/* Decoupled Timers: Gate Timer & General Study Timer Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Gate Timer Dedicated Stat Card */}
        <div
          id="dashboard-gate-timer-card"
          className={`p-5 rounded-2xl border shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            isLight
              ? 'bg-gradient-to-br from-amber-50/90 to-white border-amber-300/80'
              : 'bg-gradient-to-br from-zinc-900/95 via-zinc-900 to-amber-950/20 border-amber-500/35'
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-amber-500">
                <Shield className="w-4 h-4 shrink-0" />
                <span>GATE TIMER</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  isGateTimerRunning
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35 animate-pulse'
                    : isLight
                    ? 'bg-amber-100 text-amber-800 border-amber-300'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                }`}
              >
                {isGateTimerRunning ? 'RAID ACTIVE' : 'EXAM ONLY'}
              </span>
            </div>
            <div
              className={`text-3xl font-extrabold font-mono tabular-nums ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {formatElapsedTimer(gateTimerSeconds)}
            </div>
            <p className={`text-xs ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Dedicated Ascension Gate exam time &mdash; automatically added to daily study hours.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setView('ascension-gate')}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <span>Ascension Gate</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* General Study Timer Stat Card */}
        <div
          id="dashboard-general-study-timer-card"
          className={`p-5 rounded-2xl border shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
                <Clock className="w-4 h-4 shrink-0" />
                <span>GENERAL STUDY TIMER</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                  isLight
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                }`}
              >
                FOCUS SHIFTS
              </span>
            </div>
            <div
              className={`text-3xl font-extrabold font-mono tabular-nums ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              {formatElapsedTimer(generalStudySeconds)}
            </div>
            <p className={`text-xs ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Pomodoro &amp; continuous shift duration tracked separately from Gate exams.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setView('timer')}
            className={`px-3.5 py-2 rounded-xl border font-mono font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
              isLight
                ? 'bg-zinc-100 hover:bg-zinc-200 border-zinc-300 text-zinc-800'
                : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
            }`}
          >
            <span>Study Timer</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terms & Problems Answered Counters (Analytics Tracker) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Terms Answered Counter Card */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border space-y-4 shadow-xl min-w-0 ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-md shrink-0 ${
                  isLight
                    ? 'bg-amber-100 text-amber-700 border-amber-200'
                    : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                }`}
              >
                <BookOpen className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4
                  className={`font-extrabold text-sm sm:text-base font-mono truncate ${
                    isLight ? 'text-zinc-900' : 'text-white'
                  }`}
                >
                  Terms Answered
                </h4>
                <p className={`text-xs font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  Definitions, formulas & concept flashcards
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span
                className={`text-3xl sm:text-4xl font-black font-mono ${
                  isLight ? 'text-amber-600' : 'text-amber-400'
                }`}
              >
                {userProfile.termsAnswered || 0}
              </span>
              <span className={`text-[10px] font-mono block uppercase font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                Terms
              </span>
            </div>
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t ${
              isLight ? 'border-zinc-200' : 'border-zinc-800/80'
            }`}
          >
            <span className={`text-xs font-mono ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Log answered terms:
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
              <button
                onClick={() => incrementTermsAnswered(1)}
                className={`px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-amber-500'
                    : 'bg-zinc-950 border-zinc-700 hover:border-amber-500 text-amber-400'
                }`}
                title="Add 1 Term"
              >
                +1
              </button>
              <button
                onClick={() => incrementTermsAnswered(5)}
                className={`px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-amber-500'
                    : 'bg-zinc-950 border-zinc-700 hover:border-amber-500 text-amber-400'
                }`}
                title="Add 5 Terms"
              >
                +5
              </button>
              <button
                onClick={() => incrementTermsAnswered(10)}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono text-xs font-black transition-all cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
                title="Add 10 Terms"
              >
                +10
              </button>
              {editingTerms ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const val = parseInt(termsDraft, 10);
                    if (!isNaN(val) && val >= 0) {
                      setTermsAnswered(val);
                      showToast(`Terms answered updated to ${val}`);
                      setEditingTerms(false);
                    } else {
                      showToast('Please enter a valid non-negative number.');
                    }
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={termsDraft}
                    onChange={(e) => setTermsDraft(e.target.value)}
                    autoFocus
                    aria-label="Exact number of terms answered"
                    className={`w-20 px-2 py-1 rounded-xl border font-mono text-xs font-bold focus:outline-none focus:border-amber-500 ${
                      isLight
                        ? 'bg-white border-zinc-300 text-zinc-900'
                        : 'bg-zinc-950 border-zinc-700 text-white'
                    }`}
                  />
                  <button
                    type="submit"
                    className="p-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black cursor-pointer"
                    title="Save Terms Count"
                    aria-label="Save Terms Count"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTerms(false)}
                    className={`p-1.5 rounded-xl cursor-pointer ${
                      isLight
                        ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                    }`}
                    title="Cancel"
                    aria-label="Cancel Terms Edit"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTermsDraft(String(userProfile.termsAnswered || 0));
                    setEditingTerms(true);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl font-mono text-xs cursor-pointer active:scale-95 ${
                    isLight
                      ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                  }`}
                  title="Edit Exact Count"
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Problems Answered Counter Card */}
        <div
          className={`p-5 sm:p-6 rounded-2xl border space-y-4 shadow-xl min-w-0 ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              <div
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-md shrink-0 ${
                  isLight
                    ? 'bg-orange-100 text-orange-700 border-orange-200'
                    : 'bg-orange-500/20 text-orange-400 border-orange-500/30'
                }`}
              >
                <Calculator className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4
                  className={`font-extrabold text-sm sm:text-base font-mono truncate ${
                    isLight ? 'text-zinc-900' : 'text-white'
                  }`}
                >
                  Problems Answered
                </h4>
                <p className={`text-xs font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                  Exam items, quizzes & CELE drills
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span
                className={`text-3xl sm:text-4xl font-black font-mono ${
                  isLight ? 'text-orange-600' : 'text-orange-400'
                }`}
              >
                {userProfile.problemsAnswered || 0}
              </span>
              <span className={`text-[10px] font-mono block uppercase font-bold ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
                Items
              </span>
            </div>
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t ${
              isLight ? 'border-zinc-200' : 'border-zinc-800/80'
            }`}
          >
            <span className={`text-xs font-mono ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
              Log solved problems:
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
              <button
                onClick={() => incrementProblemsAnswered(1)}
                className={`px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-orange-500'
                    : 'bg-zinc-950 border-zinc-700 hover:border-orange-500 text-orange-400'
                }`}
                title="Add 1 Problem"
              >
                +1
              </button>
              <button
                onClick={() => incrementProblemsAnswered(5)}
                className={`px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95 ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-orange-500'
                    : 'bg-zinc-950 border-zinc-700 hover:border-orange-500 text-orange-400'
                }`}
                title="Add 5 Problems"
              >
                +5
              </button>
              <button
                onClick={() => incrementProblemsAnswered(10)}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-mono text-xs font-black transition-all cursor-pointer shadow-md shadow-orange-500/20 active:scale-95"
                title="Add 10 Problems"
              >
                +10
              </button>
              {editingProblems ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const val = parseInt(problemsDraft, 10);
                    if (!isNaN(val) && val >= 0) {
                      setProblemsAnswered(val);
                      showToast(`Problems answered updated to ${val}`);
                      setEditingProblems(false);
                    } else {
                      showToast('Please enter a valid non-negative number.');
                    }
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={problemsDraft}
                    onChange={(e) => setProblemsDraft(e.target.value)}
                    autoFocus
                    aria-label="Exact number of problems answered"
                    className={`w-20 px-2 py-1 rounded-xl border font-mono text-xs font-bold focus:outline-none focus:border-orange-500 ${
                      isLight
                        ? 'bg-white border-zinc-300 text-zinc-900'
                        : 'bg-zinc-950 border-zinc-700 text-white'
                    }`}
                  />
                  <button
                    type="submit"
                    className="p-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black cursor-pointer"
                    title="Save Problems Count"
                    aria-label="Save Problems Count"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProblems(false)}
                    className={`p-1.5 rounded-xl cursor-pointer ${
                      isLight
                        ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                    }`}
                    title="Cancel"
                    aria-label="Cancel Problems Edit"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setProblemsDraft(String(userProfile.problemsAnswered || 0));
                    setEditingProblems(true);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl font-mono text-xs cursor-pointer active:scale-95 ${
                    isLight
                      ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                  }`}
                  title="Edit Exact Count"
                >
                  Edit
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Chart & Subject Balance Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Bar Chart (2 columns) */}
        <div
          className={`lg:col-span-2 p-5 sm:p-6 rounded-2xl border space-y-6 shadow-xl min-w-0 ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${
              isLight ? 'border-zinc-200' : 'border-zinc-800'
            }`}
          >
            <div className="min-w-0">
              <h3
                className={`font-bold text-base flex items-center space-x-2 ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                <span>Weekly Study Grind (Past 7 Days)</span>
              </h3>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                Daily logged study hours vs daily target line
              </p>
            </div>
            <div className="flex items-center space-x-3 text-xs font-mono shrink-0">
              <div
                className={`flex items-center space-x-1.5 ${
                  isLight ? 'text-amber-700' : 'text-amber-400'
                }`}
              >
                <div className="w-3 h-3 rounded bg-amber-500" />
                <span>Logged Hours</span>
              </div>
            </div>
          </div>

          {/* Bar Chart Visualizer */}
          <div className="h-56 flex items-end justify-between gap-1.5 sm:gap-4 pt-6 pb-2 px-1 sm:px-2">
            {last7Days.map((d, idx) => {
              const heightPercent = Math.min(100, Math.max(8, (d.hours / maxDayHours) * 100));
              const isToday = idx === 6;
              const metGoal = d.hours >= (userProfile.dailyGoalHours || 4);

              return (
                <div key={d.dateStr} className="flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end group">
                  {/* Hours tooltip on hover */}
                  <span
                    className={`text-[11px] font-mono font-bold transition-opacity ${
                      isLight ? 'text-amber-700' : 'text-amber-400'
                    } opacity-80 group-hover:opacity-100`}
                  >
                    {d.hours > 0 ? `${d.hours}h` : '0'}
                  </span>

                  {/* Bar */}
                  <div
                    className={`w-full max-w-[42px] rounded-xl h-full flex items-end p-1 border ${
                      isLight
                        ? 'bg-zinc-100 border-zinc-200'
                        : 'bg-zinc-950 border-zinc-800/80'
                    }`}
                  >
                    <div
                      className={`w-full rounded-lg transition-all duration-700 ${
                        metGoal
                          ? 'bg-gradient-to-t from-orange-600 to-amber-400'
                          : isToday
                          ? 'bg-gradient-to-t from-amber-600 to-yellow-400'
                          : isLight
                          ? 'bg-zinc-300 group-hover:bg-amber-400'
                          : 'bg-zinc-700 group-hover:bg-amber-500/80'
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>

                  {/* Day Label */}
                  <span
                    className={`text-xs font-mono font-bold ${
                      isToday
                        ? isLight
                          ? 'text-amber-700 underline underline-offset-4'
                          : 'text-amber-400 underline underline-offset-4'
                        : isLight
                        ? 'text-zinc-500'
                        : 'text-zinc-400'
                    }`}
                  >
                    {d.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subject Breakdown & Balance (1 column) */}
        <div
          className={`p-6 rounded-2xl border space-y-6 shadow-xl flex flex-col justify-between ${
            isLight
              ? 'bg-white border-zinc-200'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div>
            <h3
              className={`font-bold text-base flex items-center space-x-2 ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              <Layers className="w-4 h-4 text-amber-500" />
              <span>CELE Subject Distribution</span>
            </h3>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
              Ensure balanced grind between all three exam clusters.
            </p>
          </div>

          <div className="space-y-4">
            {/* PSAD */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className={`font-bold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                  PSAD (Structures)
                </span>
                <span className={`font-bold ${isLight ? 'text-orange-700' : 'text-amber-400'}`}>
                  {psadHours.toFixed(1)} hrs ({psadPct}%)
                </span>
              </div>
              <div
                className={`w-full rounded-full h-2.5 overflow-hidden border ${
                  isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="bg-orange-500 h-2.5 rounded-full" style={{ width: `${psadPct}%` }} />
              </div>
            </div>

            {/* HPGE */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className={`font-bold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                  HPGE (Hydraulics & Geotech)
                </span>
                <span className={`font-bold ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                  {hpgeHours.toFixed(1)} hrs ({hpgePct}%)
                </span>
              </div>
              <div
                className={`w-full rounded-full h-2.5 overflow-hidden border ${
                  isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="bg-amber-400 h-2.5 rounded-full" style={{ width: `${hpgePct}%` }} />
              </div>
            </div>

            {/* MSTE */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className={`font-bold ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                  MSTE (Math & Transport)
                </span>
                <span className={`font-bold ${isLight ? 'text-yellow-700' : 'text-amber-400'}`}>
                  {msteHours.toFixed(1)} hrs ({mstePct}%)
                </span>
              </div>
              <div
                className={`w-full rounded-full h-2.5 overflow-hidden border ${
                  isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="bg-yellow-400 h-2.5 rounded-full" style={{ width: `${mstePct}%` }} />
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border text-xs font-mono ${
              isLight
                ? 'bg-amber-50/70 border-amber-200 text-zinc-700'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400'
            }`}
          >
            💡 <strong>Review Strategy:</strong> The PRC exam assigns 35% weight each to PSAD & MSTE, and 30% to HPGE. Maintain balanced coverage!
          </div>
        </div>
      </div>

      {/* Performance Trends: Time-of-Day Session Density (Recharts) */}
      <PerformanceTrendsCard
        studyLogs={activeStudyLogs}
        isLight={isLight}
        onLogStudyTime={() => {
          setManualDate(todayStr);
          setIsAddHoursModalOpen(true);
        }}
      />

      {/* Study Tag Tracking & Ledger Breakdown */}
      <div
        className={`p-5 sm:p-6 rounded-2xl border space-y-4 shadow-xl min-w-0 ${
          isLight
            ? 'bg-white border-zinc-200'
            : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5 min-w-0">
            <Tag className={`w-5 h-5 shrink-0 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
            <div className="min-w-0">
              <h3 className={`font-bold text-base ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                Session Tags &amp; Topic Tracking
              </h3>
              <p className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                Track hours logged and Problem Ledger entries across labels (e.g. Hydraulics, Steel Design, Review). Click any tag to filter.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {selectedTagFilter && (
              <button
                type="button"
                onClick={() => setSelectedTagFilter(null)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                  isLight
                    ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                }`}
              >
                Clear #{selectedTagFilter} Filter
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('ledger')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center space-x-1.5 cursor-pointer transition-colors ${
                isLight
                  ? 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5 text-amber-500" />
              <span>Manage Tags in Ledger</span>
            </button>
          </div>
        </div>

        {tagAnalytics.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pt-1">
            {tagAnalytics.map((item) => {
              const isSelected = selectedTagFilter?.toLowerCase() === item.tag.toLowerCase();
              return (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => setSelectedTagFilter(isSelected ? null : item.tag)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? isLight
                        ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/50 shadow-sm'
                        : 'bg-amber-500/15 border-amber-500 ring-2 ring-amber-500/40 shadow-md'
                      : isLight
                      ? 'bg-zinc-50 border-zinc-200 hover:border-amber-400'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-mono font-bold truncate ${
                        isSelected
                          ? 'bg-amber-500 text-black border-amber-500'
                          : getTagBadgeClasses(item.tag, isLight)
                      }`}
                    >
                      #{item.tag}
                    </span>
                    <span
                      className={`text-xs font-extrabold font-mono whitespace-nowrap ${
                        isLight ? 'text-amber-700' : 'text-amber-400'
                      }`}
                    >
                      {item.hours.toFixed(1)} hrs
                    </span>
                  </div>

                  <div
                    className={`flex items-center justify-between text-[11px] font-mono ${
                      isLight ? 'text-zinc-600' : 'text-zinc-400'
                    }`}
                  >
                    <span>
                      {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'}
                    </span>
                    <span>
                      {item.ledgerCount} ledger {item.ledgerCount === 1 ? 'note' : 'notes'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className={`p-4 rounded-xl border text-xs font-mono ${
              isLight
                ? 'bg-zinc-50 border-zinc-200 text-zinc-600'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400'
            }`}
          >
            No tagged sessions or ledger notes yet. Add tags when logging study hours, editing a session below, or recording problems in Problem Ledger.
          </div>
        )}

        {/* Matching Problem Ledger Notes for Selected Tag */}
        {selectedTagFilter && (
          <div
            className={`p-4 rounded-xl border space-y-2.5 ${
              isLight
                ? 'bg-amber-50/50 border-amber-200'
                : 'bg-zinc-950/80 border-amber-500/30'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-mono font-bold ${
                  isLight ? 'text-amber-800' : 'text-amber-300'
                }`}
              >
                Problem Ledger Entries Tagged #{selectedTagFilter} ({filteredLedgerByTag.length})
              </span>
              <button
                type="button"
                onClick={() => setView('ledger')}
                className="text-[11px] font-mono font-bold text-amber-500 hover:underline flex items-center space-x-1 cursor-pointer"
              >
                <span>Open Ledger</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {filteredLedgerByTag.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredLedgerByTag.slice(0, 4).map((entry) => (
                  <div
                    key={entry.id}
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      isLight
                        ? 'bg-white border-zinc-200 text-zinc-800'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold truncate">{entry.topic}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold shrink-0">
                        {entry.area}
                      </span>
                    </div>
                    <p className={`text-[11px] line-clamp-2 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      {entry.difficulty}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className={`text-[11px] font-mono ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                No Problem Ledger notes tagged #{selectedTagFilter} yet.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Study Session History & Manager */}
      <div
        className={`p-5 sm:p-6 rounded-2xl border space-y-4 shadow-xl min-w-0 ${
          isLight
            ? 'bg-white border-zinc-200'
            : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2 min-w-0">
            <History className={`w-5 h-5 shrink-0 ${isLight ? 'text-amber-600' : 'text-amber-400'}`} />
            <div className="min-w-0">
              <h3
                className={`font-bold text-base ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}
              >
                Study Session History
              </h3>
              <p className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                {selectedTagFilter
                  ? `Showing ${filteredStudyLogs.length} sessions tagged #${selectedTagFilter}`
                  : `${activeStudyLogs.length} total logged sessions`} &bull; Click &ldquo;Edit&rdquo; to manage tags or details
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
            <button
              onClick={() => {
                setManualDate(todayStr);
                setManualTags(selectedTagFilter ? [selectedTagFilter] : []);
                setIsAddHoursModalOpen(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs flex items-center space-x-1.5 cursor-pointer shadow-md shadow-amber-500/20 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Offline Time</span>
            </button>

            {filteredStudyLogs.length > 5 && (
              <button
                onClick={() => setShowAllHistory(!showAllHistory)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:bg-zinc-100'
                    : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {showAllHistory ? 'Show Less' : `View All (${filteredStudyLogs.length})`}
              </button>
            )}
          </div>
        </div>

        {/* Session Tag Filter Chips */}
        {tagAnalytics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className={`text-[10px] font-mono font-bold uppercase mr-1 ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
              Tag Filter:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTagFilter(null)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                selectedTagFilter === null
                  ? 'bg-amber-500 text-black border-amber-500'
                  : isLight
                  ? 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:border-zinc-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              All ({activeStudyLogs.length})
            </button>
            {tagAnalytics.map((t) => {
              const active = selectedTagFilter?.toLowerCase() === t.tag.toLowerCase();
              return (
                <button
                  key={t.tag}
                  type="button"
                  onClick={() => setSelectedTagFilter(active ? null : t.tag)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-black border-amber-500'
                      : getTagBadgeClasses(t.tag, isLight)
                  }`}
                >
                  #{t.tag} ({t.sessionCount})
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-2.5 pt-2 border-t border-zinc-800/60">
          {(showAllHistory ? filteredStudyLogs : filteredStudyLogs.slice(0, 5)).map((log) => {
            const logTags = normalizeTags(log.tags);
            return (
              <div
                key={log.id}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors min-w-0 ${
                  isLight
                    ? 'bg-zinc-50 border-zinc-200 hover:border-zinc-300'
                    : 'bg-zinc-950 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-1.5">
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                        isCombinedStudyArea(log.area)
                          ? isLight
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : log.area === 'PSAD'
                          ? isLight
                            ? 'bg-orange-100 text-orange-700 border border-orange-200'
                            : 'bg-orange-500/20 text-orange-400'
                          : log.area === 'HPGE'
                          ? isLight
                            ? 'bg-amber-100 text-amber-700 border border-amber-200'
                            : 'bg-amber-500/20 text-amber-400'
                          : isLight
                          ? 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}
                    >
                      {formatStudyAreaLabel(log.area)}
                    </span>
                    <span
                      className={`text-xs font-mono font-bold ${
                        isLight ? 'text-zinc-800' : 'text-zinc-300'
                      }`}
                    >
                      {log.shift}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded break-words ${
                        log.engine.includes('Manual')
                          ? isLight
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          : isLight
                          ? 'bg-zinc-200 text-zinc-700'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {log.engine}
                    </span>
                  </div>

                  {logTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {logTags.map((tag) => {
                        const isFiltered = selectedTagFilter?.toLowerCase() === tag.toLowerCase();
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setSelectedTagFilter(isFiltered ? null : tag)}
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                              isFiltered
                                ? 'bg-amber-500 text-black border-amber-500'
                                : getTagBadgeClasses(tag, isLight)
                            }`}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {log.notes && (
                    <p className={`text-xs italic break-words ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      &ldquo;{log.notes}&rdquo;
                    </p>
                  )}
                  <span className={`text-[11px] font-mono block ${isLight ? 'text-zinc-500' : 'text-zinc-500'}`}>
                    Date: {log.date}
                  </span>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 self-stretch sm:self-auto shrink-0">
                  <span
                    className={`text-base font-extrabold font-mono whitespace-nowrap ${
                      isLight ? 'text-amber-600' : 'text-amber-400'
                    }`}
                  >
                    +{log.hours} hrs
                  </span>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => handleOpenEditSession(log)}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-white hover:bg-amber-100 border-zinc-200 text-zinc-600 hover:text-amber-700'
                          : 'bg-zinc-900 hover:bg-amber-500/20 border-zinc-800 text-zinc-400 hover:text-amber-400'
                      }`}
                      title="Edit study area, hours, date, or tags"
                      aria-label="Edit session"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => deleteStudyLog(log.id)}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-white hover:bg-rose-100 border-zinc-200 text-zinc-400 hover:text-rose-600'
                          : 'bg-zinc-900 hover:bg-rose-950/40 border-zinc-800 text-zinc-500 hover:text-rose-400'
                      }`}
                      title="Undo / Delete this log entry"
                      aria-label="Delete session log"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredStudyLogs.length === 0 && (
            <div className={`py-6 text-center font-mono text-xs space-y-2 ${isLight ? 'text-zinc-400' : 'text-zinc-500'}`}>
              <p>
                {selectedTagFilter
                  ? `No study sessions tagged #${selectedTagFilter} yet.`
                  : 'No study sessions recorded yet. Start the study timer or log offline study time above!'}
              </p>
              {selectedTagFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedTagFilter(null)}
                  className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-400 text-[11px] font-bold cursor-pointer"
                >
                  Show All Sessions
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Motivational Streak Badges Hub */}
      <div
        className={`p-5 sm:p-6 rounded-2xl border space-y-4 shadow-xl min-w-0 ${
          isLight
            ? 'bg-white border-zinc-200'
            : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h3
              className={`font-bold text-base flex items-center space-x-2 ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}
            >
              <Award className="w-5 h-5 text-amber-500 shrink-0" />
              <span>Streak Milestones & Engineering Badges</span>
            </h3>
            <p className={`text-xs ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
              Click any unlocked badge to replay its milestone celebration and inspect examinee lore!
            </p>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <span
              className={`text-xs font-mono font-bold px-3 py-1 rounded-full border whitespace-nowrap ${
                isLight
                  ? 'text-amber-800 bg-amber-100/80 border-amber-300'
                  : 'text-amber-400 bg-amber-500/15 border-amber-500/30'
              }`}
            >
              Current Streak: {streak.currentStreak} Days 🔥
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4 pt-2">
          {STREAK_BADGES.map((b) => {
            const unlocked = streak.longestStreak >= b.days || streak.currentStreak >= b.days;

            return (
              <div
                key={b.days}
                className={`p-3 sm:p-3.5 rounded-2xl border transition-all flex flex-col items-center justify-between relative group ${
                  unlocked
                    ? isLight
                      ? 'bg-gradient-to-b from-amber-50/70 via-white to-amber-50/40 border-amber-300/80 shadow-sm hover:border-amber-400 hover:shadow-md hover:-translate-y-0.5'
                      : 'bg-gradient-to-b from-amber-500/10 via-zinc-950/80 to-zinc-950 border-amber-500/40 shadow-md hover:border-amber-400 hover:shadow-amber-500/20 hover:-translate-y-0.5'
                    : isLight
                    ? 'bg-zinc-50/70 border-zinc-200/90 opacity-60 hover:opacity-85 hover:border-zinc-300'
                    : 'bg-zinc-950/40 border-zinc-900 opacity-55 hover:opacity-80 hover:border-zinc-800'
                }`}
              >
                <CircleStreakBadge
                  badge={b}
                  unlocked={unlocked}
                  size="md"
                  showLabel={true}
                  onClick={() => triggerStreakCelebration(b)}
                  isLight={isLight}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Log Untracked / Offline Study Time Modal */}
      {isAddHoursModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddHoursModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto"
        >
          <SwipeableModalCard
            onClose={() => setIsAddHoursModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-lg sm:max-w-xl landscape:max-w-4xl md:max-w-3xl border rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[96vh] overflow-y-auto ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-900'
                : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-2.5 ${
                isLight ? 'border-zinc-200' : 'border-zinc-800'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <div
                  className={`p-2 sm:p-2.5 rounded-2xl ${
                    isLight ? 'bg-amber-100 text-amber-700' : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h3
                    className={`font-extrabold text-base sm:text-lg leading-tight ${
                      isLight ? 'text-zinc-900' : 'text-white'
                    }`}
                  >
                    Log Untracked Study Hours
                  </h3>
                  <p
                    className={`text-[10px] font-mono ${
                      isLight ? 'text-zinc-500' : 'text-zinc-400'
                    }`}
                  >
                    Add offline study time &bull; Instant view without scrolling in landscape
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsAddHoursModalOpen(false)}
                className={`p-1.5 sm:p-2 rounded-xl cursor-pointer ${
                  isLight
                    ? 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveManualHours} className="space-y-4 landscape:space-y-2.5 text-xs font-mono">
              <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
                {/* Left Column: Duration & Area Selection */}
                <div className="space-y-3 landscape:space-y-2">
                  {/* Quick Duration Preset Pills */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      QUICK DURATION PRESETS
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2">
                      {[
                        { label: '30m', val: 0.5 },
                        { label: '1 hr', val: 1.0 },
                        { label: '1.5h', val: 1.5 },
                        { label: '2 hrs', val: 2.0 },
                        { label: '3 hrs', val: 3.0 },
                        { label: '4 hrs', val: 4.0 },
                      ].map((preset) => (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => setManualHours(preset.val)}
                          className={`py-1.5 px-1 rounded-xl font-bold font-mono text-center transition-all cursor-pointer border text-[11px] ${
                            manualHours === preset.val
                              ? 'bg-amber-500 text-black border-amber-500 shadow-md shadow-amber-500/20'
                              : isLight
                              ? 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-amber-400'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Exact Hours Input */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      STUDY DURATION (HOURS)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="24"
                        required
                        value={manualHours}
                        onChange={(e) => setManualHours(parseFloat(e.target.value) || 0)}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-mono font-bold text-base focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                      <span
                        className={`absolute right-3.5 top-3 text-xs font-mono ${
                          isLight ? 'text-zinc-500' : 'text-zinc-500'
                        }`}
                      >
                        hrs ({Math.round(manualHours * 60)} mins)
                      </span>
                    </div>
                  </div>

                  {/* Subject Area Selection */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      CELE SUBJECT AREA
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'PSAD', name: 'PSAD', full: 'Structural', color: 'orange' },
                        { id: 'HPGE', name: 'HPGE', full: 'Hydraulics', color: 'amber' },
                        { id: 'MSTE', name: 'MSTE', full: 'Math & Transpo', color: 'yellow' },
                      ].map((sub) => {
                        const isSelected = manualArea === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setManualArea(sub.id as 'PSAD' | 'HPGE' | 'MSTE')}
                            className={`p-2.5 sm:p-3 rounded-xl border text-center transition-all cursor-pointer ${
                              isSelected
                                ? sub.color === 'orange'
                                  ? 'bg-orange-500/20 border-orange-500 text-orange-400 font-extrabold shadow-sm'
                                  : sub.color === 'amber'
                                  ? 'bg-amber-500/20 border-amber-500 text-amber-400 font-extrabold shadow-sm'
                                  : 'bg-yellow-500/20 border-yellow-500 text-yellow-400 font-extrabold shadow-sm'
                                : isLight
                                ? 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:border-zinc-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                            }`}
                          >
                            <div className="text-sm font-black font-mono">{sub.name}</div>
                            <div className="text-[9px] opacity-75 truncate">{sub.full}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Combination of All 3 Areas Option */}
                    <button
                      type="button"
                      onClick={() => setManualArea('PSAD+HPGE+MSTE')}
                      className={`mt-2 w-full px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 text-left ${
                        manualArea === 'PSAD+HPGE+MSTE'
                          ? isLight
                            ? 'bg-emerald-50 border-emerald-600 text-emerald-900 font-extrabold shadow-sm ring-1 ring-emerald-500/40'
                            : 'bg-emerald-500/15 border-emerald-500 text-emerald-300 font-extrabold shadow-sm ring-1 ring-emerald-500/40'
                          : isLight
                          ? 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-emerald-500/60'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-emerald-500/50'
                      }`}
                    >
                      <div className="min-w-0 flex items-center space-x-2">
                        <Layers
                          className={`w-4 h-4 shrink-0 ${
                            manualArea === 'PSAD+HPGE+MSTE'
                              ? 'text-emerald-500'
                              : isLight
                              ? 'text-zinc-500'
                              : 'text-zinc-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-black font-mono truncate">
                            PSAD + HPGE + MSTE
                          </div>
                          <div className="text-[10px] opacity-80 truncate">
                            All 3 Areas Combined · +{(Math.max(0, manualHours || 0) / 3).toFixed(2)}h each
                          </div>
                        </div>
                      </div>
                      {manualArea === 'PSAD+HPGE+MSTE' && (
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Right Column: Date, Shift, Notes & Action Buttons */}
                <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
                  {/* Date & Quick Buttons */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className={`font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                        STUDY DATE
                      </label>
                      <div className="space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setManualDate(todayStr)}
                          className={`text-[10px] px-2 py-0.5 rounded cursor-pointer ${
                            manualDate === todayStr
                              ? 'bg-amber-500 text-black font-bold'
                              : isLight
                              ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                              : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setManualDate(yesterdayStr)}
                          className={`text-[10px] px-2 py-0.5 rounded cursor-pointer ${
                            manualDate === yesterdayStr
                              ? 'bg-amber-500 text-black font-bold'
                              : isLight
                              ? 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                              : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          Yesterday
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      value={manualDate}
                      onChange={(e) => setManualDate(e.target.value)}
                      className={`w-full p-2 sm:p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  {/* Shift Selection */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      STUDY SHIFT / SESSION TAG
                    </label>
                    <select
                      value={manualShift}
                      onChange={(e) => setManualShift(e.target.value)}
                      className={`w-full p-2 sm:p-2.5 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    >
                      <option value="Morning Shift">Morning Shift (8:00 AM - 12:00 PM)</option>
                      <option value="Afternoon Shift">Afternoon Shift (1:00 PM - 5:00 PM)</option>
                      <option value="Night Shift">Night Shift (6:00 PM - 10:00 PM)</option>
                      <option value="Custom Offline Grind">Custom Offline Self-Study Drill</option>
                      <option value="Review Center Lecture">Review Center Lecture / Class</option>
                      <option value="Mock Exam Drill">Mockboard / Practice Drill</option>
                    </select>
                  </div>

                  {/* Optional Notes */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      TOPIC / NOTES (OPTIONAL)
                    </label>
                    <input
                      type="text"
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      placeholder="e.g. 25 Hydraulics weir problems, steel flexure"
                      className={`w-full p-2 sm:p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  {/* Session Tags */}
                  <div
                    className={`p-2.5 rounded-xl border ${
                      isLight ? 'bg-zinc-50/70 border-zinc-200' : 'bg-zinc-900/60 border-zinc-800'
                    }`}
                  >
                    <TagSelector
                      tags={manualTags}
                      onChange={setManualTags}
                      suggestedTags={suggestedTags}
                      isLight={isLight}
                      label="SESSION TAGS (OPTIONAL)"
                      compact
                    />
                  </div>

                  {/* Live Impact Preview Card */}
                  <div
                    className={`p-2.5 sm:p-3 rounded-xl border space-y-1 ${
                      isLight
                        ? 'bg-amber-50/70 border-amber-200 text-zinc-800'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>
                        NEW CUMULATIVE:
                      </span>
                      <span className={isLight ? 'text-amber-700' : 'text-amber-400'}>
                        {(allHours + (manualHours || 0)).toFixed(1)} hrs (+{manualHours || 0} hrs)
                      </span>
                    </div>
                    {manualArea === 'PSAD+HPGE+MSTE' && (
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold tabular-nums">
                        <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>
                          3-AREA SPLIT:
                        </span>
                        <span className={isLight ? 'text-emerald-700' : 'text-emerald-400'}>
                          PSAD +{(Math.max(0, manualHours || 0) / 3).toFixed(2)}h &middot; HPGE +{(Math.max(0, manualHours || 0) / 3).toFixed(2)}h &middot; MSTE +{(Math.max(0, manualHours || 0) / 3).toFixed(2)}h
                        </span>
                      </div>
                    )}
                    {manualDate === todayStr && (
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className={isLight ? 'text-zinc-600' : 'text-zinc-400'}>
                          TODAY'S GRIND:
                        </span>
                        <span className={isLight ? 'text-emerald-700' : 'text-emerald-400'}>
                          {(todayHours + (manualHours || 0)).toFixed(1)} / {userProfile.dailyGoalHours} hrs
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-1 flex justify-end space-x-2.5">
                    <button
                      type="button"
                      onClick={() => setIsAddHoursModalOpen(false)}
                      className={`px-4 py-2.5 rounded-xl cursor-pointer ${
                        isLight
                          ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold cursor-pointer transition-all shadow-md shadow-amber-500/20 flex items-center space-x-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>ADD TIME</span>
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </SwipeableModalCard>
        </div>
      )}

      {/* Edit Existing Study Session Modal */}
      {isEditSessionModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditSessionModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto"
        >
          <SwipeableModalCard
            onClose={() => setIsEditSessionModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-lg sm:max-w-xl landscape:max-w-4xl md:max-w-3xl border rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[96vh] overflow-y-auto ${
              isLight
                ? 'bg-white border-zinc-300 text-zinc-900'
                : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-2.5 ${
                isLight ? 'border-zinc-200' : 'border-zinc-800'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <div
                  className={`p-2 sm:p-2.5 rounded-2xl ${
                    isLight ? 'bg-amber-100 text-amber-700' : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  <Edit3 className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h3
                    className={`font-extrabold text-base sm:text-lg leading-tight ${
                      isLight ? 'text-zinc-900' : 'text-white'
                    }`}
                  >
                    Edit Study Session
                  </h3>
                  <p
                    className={`text-[10px] font-mono ${
                      isLight ? 'text-zinc-500' : 'text-zinc-400'
                    }`}
                  >
                    Update subject, hours, or date &bull; Instant view without scrolling in landscape
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsEditSessionModalOpen(false);
                  setEditingSessionId(null);
                }}
                className={`p-1.5 sm:p-2 rounded-xl cursor-pointer ${
                  isLight
                    ? 'text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditSession} className="space-y-4 landscape:space-y-2.5 text-xs font-mono">
              <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
                {/* Left Column: Subject Area & Hours */}
                <div className="space-y-3 landscape:space-y-2">
                  {/* Subject Area Selection */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      CELE SUBJECT AREA (CLICK TO SWITCH)
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'PSAD', name: 'PSAD', full: 'Structural', color: 'orange' },
                        { id: 'HPGE', name: 'HPGE', full: 'Hydraulics', color: 'amber' },
                        { id: 'MSTE', name: 'MSTE', full: 'Math & Survey', color: 'yellow' },
                      ].map((sub) => {
                        const isSelected = editSessionArea === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => setEditSessionArea(sub.id as StudyArea)}
                            className={`p-2.5 sm:p-3 rounded-xl border text-center transition-all cursor-pointer ${
                              isSelected
                                ? sub.color === 'orange'
                                  ? 'bg-orange-500/25 border-orange-500 text-orange-400 font-extrabold shadow-sm ring-2 ring-orange-500/50'
                                  : sub.color === 'amber'
                                  ? 'bg-amber-500/25 border-amber-500 text-amber-400 font-extrabold shadow-sm ring-2 ring-amber-500/50'
                                  : 'bg-yellow-500/25 border-yellow-500 text-yellow-400 font-extrabold shadow-sm ring-2 ring-yellow-500/50'
                                : isLight
                                ? 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:border-zinc-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                            }`}
                          >
                            <div className="text-sm font-black font-mono flex items-center justify-center space-x-1">
                              <span>{sub.name}</span>
                              {isSelected && <Check className="w-3.5 h-3.5" />}
                            </div>
                            <div className="text-[9px] opacity-75 truncate">{sub.full}</div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Combined All 3 Areas Option */}
                    <button
                      type="button"
                      onClick={() => setEditSessionArea('PSAD+HPGE+MSTE')}
                      className={`mt-2 w-full px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 text-left ${
                        isCombinedStudyArea(editSessionArea)
                          ? isLight
                            ? 'bg-emerald-50 border-emerald-600 text-emerald-900 font-extrabold shadow-sm ring-2 ring-emerald-500/40'
                            : 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-extrabold shadow-sm ring-2 ring-emerald-500/40'
                          : isLight
                          ? 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-emerald-500/60'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-emerald-500/50'
                      }`}
                    >
                      <div className="min-w-0 flex items-center space-x-2">
                        <Layers
                          className={`w-4 h-4 shrink-0 ${
                            isCombinedStudyArea(editSessionArea)
                              ? 'text-emerald-500'
                              : isLight
                              ? 'text-zinc-500'
                              : 'text-zinc-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-black font-mono truncate">
                            PSAD + HPGE + MSTE
                          </div>
                          <div className="text-[10px] opacity-80 truncate">
                            All 3 Areas Combined &middot; +{(Math.max(0, editSessionHours || 0) / 3).toFixed(2)}h each
                          </div>
                        </div>
                      </div>
                      {isCombinedStudyArea(editSessionArea) && (
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </button>
                  </div>

                  {/* Hours Input */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      STUDY DURATION (HOURS)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="24"
                        required
                        value={editSessionHours}
                        onChange={(e) => setEditSessionHours(parseFloat(e.target.value) || 0)}
                        className={`w-full p-2.5 sm:p-3 rounded-xl border font-mono font-bold text-base focus:outline-none focus:border-amber-500 ${
                          isLight
                            ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                            : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                      <span
                        className={`absolute right-3.5 top-3 text-xs font-mono ${
                          isLight ? 'text-zinc-500' : 'text-zinc-500'
                        }`}
                      >
                        hrs ({Math.round(editSessionHours * 60)} mins)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Date, Shift, Notes & Action Buttons */}
                <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
                  {/* Date Input */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      STUDY DATE
                    </label>
                    <input
                      type="date"
                      required
                      value={editSessionDate}
                      onChange={(e) => setEditSessionDate(e.target.value)}
                      className={`w-full p-2 sm:p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  {/* Shift Selection */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      STUDY SHIFT / SESSION TAG
                    </label>
                    <select
                      value={editSessionShift}
                      onChange={(e) => setEditSessionShift(e.target.value)}
                      className={`w-full p-2 sm:p-2.5 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    >
                      <option value="Morning Shift">Morning Shift (8:00 AM - 12:00 PM)</option>
                      <option value="Afternoon Shift">Afternoon Shift (1:00 PM - 5:00 PM)</option>
                      <option value="Night Shift">Night Shift (6:00 PM - 10:00 PM)</option>
                      <option value="Custom Offline Grind">Custom Offline Self-Study Drill</option>
                      <option value="Review Center Lecture">Review Center Lecture / Class</option>
                      <option value="Mock Exam Drill">Mockboard / Practice Drill</option>
                    </select>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                      TOPIC / NOTES
                    </label>
                    <input
                      type="text"
                      value={editSessionNotes}
                      onChange={(e) => setEditSessionNotes(e.target.value)}
                      placeholder="e.g. MSTE surveying & highways, or PSAD"
                      className={`w-full p-2 sm:p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
                          : 'bg-zinc-900 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  {/* Session Tags */}
                  <div
                    className={`p-2.5 rounded-xl border ${
                      isLight ? 'bg-zinc-50/70 border-zinc-200' : 'bg-zinc-900/60 border-zinc-800'
                    }`}
                  >
                    <TagSelector
                      tags={editSessionTags}
                      onChange={setEditSessionTags}
                      suggestedTags={suggestedTags}
                      isLight={isLight}
                      label="SESSION TAGS"
                      compact
                    />
                  </div>

                  <div className="pt-1 flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        if (editingSessionId) {
                          deleteStudyLog(editingSessionId);
                          setIsEditSessionModalOpen(false);
                          setEditingSessionId(null);
                        }
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-1 cursor-pointer transition-colors ${
                        isLight
                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                          : 'bg-rose-950/40 hover:bg-rose-950/70 text-rose-400'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </button>

                    <div className="flex space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditSessionModalOpen(false);
                          setEditingSessionId(null);
                        }}
                        className={`px-3.5 py-2 rounded-xl cursor-pointer ${
                          isLight
                            ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold cursor-pointer transition-all shadow-md shadow-amber-500/20 flex items-center space-x-1"
                      >
                        <Check className="w-4 h-4" />
                        <span>UPDATE</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </SwipeableModalCard>
        </div>
      )}

      {/* Standardized Analytics Print & PDF Report Preview */}
      <PrintReportModal
        isOpen={isPrintReportOpen}
        onClose={() => setIsPrintReportOpen(false)}
        defaultScope="analytics"
      />
    </div>
  );
};
