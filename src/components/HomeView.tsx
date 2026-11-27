import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { INITIAL_BIBLE_VERSES } from '../data/bibleVerses';
import { StudyShift } from '../types';
import { StudyPet } from './StudyPet';
import { FlipClockCountdown } from './FlipClockCountdown';
import { formatElapsedTimer } from '../utils/gateStorage';
import { isLightTheme } from '../themes/themeConfig';
import { ThemeIcon } from './ThemeIconPack';
import {
  Heart,
  Calendar,
  ArrowRight,
  Sun,
  Coffee,
  Moon,
  Zap,
  Bell,
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  CalendarCheck2,
  Copy,
  Play,
  Check,
  BookOpen,
  Calculator,
  Edit3,
  Settings,
} from 'lucide-react';

interface HomeViewProps {
  onOpenReminders: () => void;
  onOpenEditProfile: () => void;
  flipSoundEnabled: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenReminders,
  onOpenEditProfile,
  flipSoundEnabled,
}) => {
  const {
    userProfile,
    activeThemeId,
    playSoundEvent,
    studyLogs,
    addExamScore,
    streak,
    checkInStreak,
    startSession,
    setView,
    showToast,
    calendarEvents,
    toggleCompleteCalendarEvent,
    favoriteVerseIds,
    toggleFavoriteVerse,
    gateTimerSeconds,
    generalStudySeconds,
    isGateTimerRunning,
  } = useApp();

  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);
  const [copiedVerse, setCopiedVerse] = useState(false);

  // Close hero gear popover on outside click or Escape
  useEffect(() => {
    if (!isSettingsMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target as Node)) {
        setIsSettingsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSettingsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isSettingsMenuOpen]);

  // Pet accomplishment trigger (pops celebratory dialogue cloud)
  const [petAccomplishment, setPetAccomplishment] = useState<{
    id: string;
    text: string;
    timestamp: number;
  } | null>(null);

  const isLight = isLightTheme(activeThemeId);

  // Compute Today's grind
  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = String(today.getMonth() + 1).padStart(2, '0');
  const todayDay = String(today.getDate()).padStart(2, '0');
  const todayStr = `${todayYear}-${todayMonth}-${todayDay}`;

  const todayFormatted = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const todayHours = studyLogs
    .filter((l) => !l.isDeleted && l.date === todayStr)
    .reduce((sum, l) => sum + l.hours, 0);

  // Compute Terms and Problems Answered Today from Exam & Drill Scores
  // Synchronized directly with recorded progress in Analytics (userProfile.termsAnswered & userProfile.problemsAnswered)
  const recordedTermsAnswered = userProfile.termsAnswered || 0;
  const recordedProblemsAnswered = userProfile.problemsAnswered || 0;
  const totalRecordedDrills = recordedTermsAnswered + recordedProblemsAnswered;

  // Tug-of-War Ratio: Terms (Left) vs Problems (Right) with bounded clamp so spark clash remains visible
  const tugOfWarTermsPercent = useMemo(() => {
    if (totalRecordedDrills === 0) return 50;
    if (recordedTermsAnswered === 0) return 14;
    if (recordedProblemsAnswered === 0) return 86;
    const pct = Math.round((recordedTermsAnswered / totalRecordedDrills) * 100);
    return Math.max(14, Math.min(86, pct));
  }, [totalRecordedDrills, recordedTermsAnswered, recordedProblemsAnswered]);

  const tugOfWarProblemsPercent = 100 - tugOfWarTermsPercent;

  const handleQuickAddTerms = (count = 5) => {
    playSoundEvent('button_click');
    addExamScore({
      type: 'Quiz',
      area: 'MSTE',
      totalItems: count,
      correctItems: count,
      percentage: 100,
      date: todayStr,
      notes: `Quick recall drill (+${count} terms)`,
      category: 'terms',
    });
    showToast(`✓ Added +${count} Terms to Analytics & Gradebook!`);
  };

  const handleQuickAddProblems = (count = 5) => {
    playSoundEvent('button_click');
    addExamScore({
      type: 'Practice Problems',
      area: 'PSAD',
      totalItems: count,
      correctItems: count,
      percentage: 100,
      date: todayStr,
      notes: `Quick problem set (+${count} problems)`,
      category: 'problems',
    });
    showToast(`✓ Added +${count} Problems to Analytics & Gradebook!`);
  };

  const dailyGoalHours = Math.max(0.5, userProfile.dailyGoalHours || 4);
  const dailyGoalPercent = Math.min(100, Math.round((todayHours / dailyGoalHours) * 100));

  // Calculate target exam date string
  const examDateStr = userProfile.examDate || '2027-04-18';

  // Tasks Today: Syncing directly with calendarEvents
  const todayTasks = useMemo(() => {
    return calendarEvents.filter((ev) => ev.date === todayStr);
  }, [calendarEvents, todayStr]);

  const completedTodayCount = todayTasks.filter((t) => t.completed).length;
  const totalTodayCount = todayTasks.length;
  const progressPercent = totalTodayCount > 0 ? Math.round((completedTodayCount / totalTodayCount) * 100) : 0;

  // Daily Bible Verse (larger, prominent)
  const dayOfYear = Math.floor((today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
  const dailyVerse = INITIAL_BIBLE_VERSES[dayOfYear % INITIAL_BIBLE_VERSES.length];
  const isFavorite = favoriteVerseIds.includes(dailyVerse.id);

  const handleCopyVerse = () => {
    const textToCopy = `"${dailyVerse.text}" — ${dailyVerse.ref}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedVerse(true);
    showToast('Verse copied to clipboard!');
    setTimeout(() => setCopiedVerse(false), 2000);
  };

  // Dynamic time-of-day greeting
  const currentHour = today.getHours();
  const timeGreeting =
    currentHour < 12
      ? '🌅 Morning Focus Shift'
      : currentHour < 18
      ? '☀️ Afternoon Problem Drill'
      : '🌙 Night Recall & Memorizing';

  const handleQuickShift = (shift: StudyShift, area: 'PSAD' | 'HPGE' | 'PSAD+MSTE', hours: number) => {
    startSession({
      type: 'study',
      shift,
      area,
      hours,
      engine: 'pomodoro',
    });
    setView('timer');
    setPetAccomplishment({
      id: `quickshift-${Date.now()}`,
      text: `${shift} started!`,
      timestamp: Date.now(),
    });
  };

  const handleStartTaskSession = (task: typeof calendarEvents[0]) => {
    let targetArea: 'PSAD' | 'HPGE' | 'PSAD+MSTE' = 'PSAD';
    if (task.category === 'MSTE') targetArea = 'PSAD+MSTE';
    else if (task.category === 'HPGE') targetArea = 'HPGE';
    else if (task.category === 'PSAD') targetArea = 'PSAD';

    let targetShift: StudyShift = 'Morning Shift';
    let hours = 2;
    if (task.shift === 'Afternoon') {
      targetShift = 'Afternoon Shift';
      hours = 2;
    } else if (task.shift === 'Night') {
      targetShift = 'Night Shift';
      hours = 2.5;
    } else if (task.shift === 'Full Day') {
      targetShift = 'Custom Simulation';
      hours = 4;
    }

    startSession({
      type: 'study',
      shift: targetShift,
      area: targetArea,
      hours,
      engine: 'pomodoro',
    });
    setView('timer');
    showToast(`Started study session for ${task.shortTitle || task.title}`);

    setPetAccomplishment({
      id: `taskshift-${task.id}-${Date.now()}`,
      text: `Focusing on ${task.shortTitle || task.title}!`,
      timestamp: Date.now(),
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Hero Section: Greeting Card, Countdown Card, and Balanced 2-Column Streak + Companion Grid */}
      <div className="p-5 sm:p-8 rounded-3xl bg-gradient-to-br from-zinc-900 via-[#131317] to-zinc-900 border border-zinc-800 shadow-2xl relative overflow-hidden">
        {/* Glow orb */}
        <div className="absolute -top-10 right-0 w-96 h-96 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-5">
          {/* 1. Hero Greeting Header */}
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono font-bold">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>{timeGreeting}</span>
              </span>

              {/* Subtle Gear Menu for Profile Target & Push Reminders */}
              <div className="relative shrink-0" ref={settingsMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsSettingsMenuOpen((prev) => !prev)}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    isLight
                      ? 'bg-white/80 border-stone-300 text-stone-600 hover:text-amber-700 hover:border-amber-500/50'
                      : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-amber-400 hover:border-amber-500/40'
                  }`}
                  title="Profile target & reminder settings"
                  aria-label="Open profile and reminder settings"
                  aria-expanded={isSettingsMenuOpen}
                >
                  <Settings className="w-4 h-4" />
                </button>

                {isSettingsMenuOpen && (
                  <div
                    className={`absolute right-0 mt-2 w-52 rounded-2xl border p-1.5 shadow-2xl z-30 font-mono text-xs space-y-1 ${
                      isLight
                        ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsMenuOpen(false);
                        onOpenEditProfile();
                      }}
                      className={`w-full px-3 py-2 rounded-xl flex items-center space-x-2 text-left transition-colors cursor-pointer ${
                        isLight ? 'hover:bg-stone-100' : 'hover:bg-zinc-900 hover:text-amber-400'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Edit Target &amp; Name</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsMenuOpen(false);
                        onOpenReminders();
                      }}
                      className={`w-full px-3 py-2 rounded-xl flex items-center space-x-2 text-left transition-colors cursor-pointer ${
                        isLight ? 'hover:bg-stone-100' : 'hover:bg-zinc-900 hover:text-amber-400'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Study Push Reminders</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <h1 className={`text-3xl sm:text-4xl font-black tracking-tight ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
              Padayon, Engr.{' '}
              <span className={`text-transparent bg-clip-text ${
                isLight
                  ? 'bg-gradient-to-r from-amber-700 via-orange-600 to-amber-600'
                  : 'bg-gradient-to-r from-amber-400 via-orange-400 to-yellow-300'
              }`}>
                {userProfile.name || 'Future Engineer'}
              </span>
              ! 👷‍♂️
            </h1>

            <p className={`text-sm max-w-2xl leading-relaxed ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              Targeting: <strong className={isLight ? 'text-[#28231d]' : 'text-white'}>{userProfile.goal}</strong> &bull; CELE Exam Date: {examDateStr}
            </p>
          </div>

          {/* 2. Board Exam Countdown Card */}
          <div className="w-full min-w-0">
            <FlipClockCountdown
              targetDateString={examDateStr}
              onEditDate={onOpenEditProfile}
              isLight={isLight}
              soundEnabled={flipSoundEnabled}
            />
          </div>

          {/* 3. Streak & Companion Split Grid (Matched Compact Heights) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* Left Card: Daily Grind & Streak + Single Home for Daily Study Goal */}
            <div
              className={`p-5 sm:p-6 rounded-2xl border shadow-xl flex flex-col justify-between h-full fluid-card transition-all min-w-0 ${
                isLight ? 'bg-white/95 border-stone-200' : 'bg-zinc-950/90 border-zinc-800'
              }`}
            >
              {/* Top Header Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center space-x-2.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      streak.currentStreak > 0
                        ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-black shadow-md shadow-amber-500/20'
                        : isLight
                        ? 'bg-[#eee8dc] text-[#786e60] border border-[#ded7c8]'
                        : 'bg-zinc-900 text-zinc-600 border border-zinc-800'
                    }`}
                  >
                    <ThemeIcon
                      slot="streak"
                      themeId={activeThemeId}
                      className={`w-4 h-4 ${streak.currentStreak > 0 ? 'text-black' : isLight ? 'text-[#786e60]' : 'text-zinc-600'}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-mono font-extrabold uppercase tracking-wider ${
                      isLight ? 'text-stone-800' : 'text-zinc-200'
                    }`}
                  >
                    Daily Grind &amp; Streak
                  </span>
                </div>

                {!streak.activeDates.includes(todayStr) && (
                  <button
                    id="home-checkin-streak-btn"
                    type="button"
                    onClick={() => {
                      playSoundEvent('task_complete');
                      checkInStreak();
                      setPetAccomplishment({
                        id: `streak-${Date.now()}`,
                        text: 'Days stream checked in! Keep it blazing! 🔥',
                        timestamp: Date.now(),
                      });
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                      isLight
                        ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-600/35 text-amber-800'
                        : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/35 text-amber-400'
                    }`}
                  >
                    {streak.currentStreak === 0 ? 'Start Stream' : 'Check In'}
                  </button>
                )}
              </div>

              {/* Centered Streak Display */}
              <div className="my-auto py-4 flex flex-col items-center justify-center text-center">
                <div className="flex items-baseline justify-center gap-2.5">
                  <span
                    className={`font-mono text-5xl sm:text-6xl font-black tracking-tight tabular-nums ${
                      isLight ? 'text-stone-900' : 'text-white'
                    }`}
                  >
                    {streak.currentStreak}
                  </span>
                  <span className="text-xs sm:text-sm font-mono text-amber-400 font-black uppercase tracking-widest">
                    Days Stream
                  </span>
                </div>
                <p className={`text-[11px] font-mono mt-1.5 ${isLight ? 'text-stone-500' : 'text-zinc-400'}`}>
                  {streak.activeDates.includes(todayStr)
                    ? 'Today’s streak stream is locked in'
                    : 'Log study hours or check in to extend stream'}
                </p>
              </div>

              {/* Bottom Daily Study Goal Progress (Single Source of Truth) */}
              <div className={`pt-3.5 border-t space-y-2 ${isLight ? 'border-stone-200' : 'border-zinc-800/80'}`}>
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className={isLight ? 'text-stone-700 font-semibold' : 'text-zinc-300 font-semibold'}>
                    Today:{' '}
                    <strong className={isLight ? 'text-stone-900' : 'text-white'}>
                      {todayHours.toFixed(1)} / {userProfile.dailyGoalHours}h
                    </strong>
                  </span>
                  <span className="font-extrabold text-amber-400 tabular-nums">
                    {dailyGoalPercent}%
                  </span>
                </div>
                <div
                  className={`w-full h-2.5 rounded-full overflow-hidden ${
                    isLight ? 'bg-stone-200' : 'bg-zinc-900 border border-zinc-800'
                  }`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                    style={{ width: `${dailyGoalPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Right Card: Study Companion */}
            <div
              className={`p-5 sm:p-6 rounded-2xl border shadow-xl flex flex-col justify-between h-full fluid-card transition-all min-w-0 ${
                isLight ? 'bg-white/95 border-stone-200' : 'bg-zinc-950/90 border-zinc-800'
              }`}
            >
              <StudyPet accomplishmentTrigger={petAccomplishment} />
            </div>
          </div>
        </div>
      </div>

      {/* DAILY BIBLE VERSE (RELOCATED TO FOCUS LOCATION WITH ADJUSTED SIZE) */}
      <div
        id="home-daily-bible-verse-card"
        className={`p-5 sm:p-6 rounded-3xl border shadow-xl relative overflow-hidden transition-all ${
          isLight
            ? 'bg-gradient-to-br from-[#fdfbf7] via-[#faf5eb] to-[#f4ebda] border-amber-300/80'
            : 'bg-gradient-to-br from-[#1a1714] via-[#121110] to-zinc-950 border-amber-500/30'
        }`}
      >
        {/* Warm golden ambient glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/20 pb-3 min-w-0">
            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shadow-sm shrink-0">
                <Heart className="w-4 h-4 text-amber-400 fill-amber-400" />
              </div>
              <div className="flex items-center flex-wrap gap-2 min-w-0">
                <span className={`text-xs font-mono font-black uppercase tracking-wider ${
                  isLight ? 'text-[#b45309]' : 'text-amber-400'
                }`}>
                  Daily Scripture
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 font-bold">
                  {dailyVerse.category}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
              <button
                type="button"
                onClick={() => toggleFavoriteVerse(dailyVerse.id)}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-xs font-mono transition-all flex items-center space-x-1.5 cursor-pointer ${
                  isFavorite
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                    : isLight
                    ? 'bg-white/80 hover:bg-stone-100 text-stone-600 border-stone-300'
                    : 'bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 border-zinc-700'
                }`}
                title={isFavorite ? 'Saved in favorites' : 'Save to favorites'}
              >
                <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-rose-400 text-rose-400' : ''}`} />
                <span className="hidden sm:inline text-[11px] font-mono font-bold">
                  {isFavorite ? 'Favorited' : 'Favorite'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyVerse}
                className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-xs font-mono transition-all flex items-center space-x-1.5 cursor-pointer ${
                  isLight
                    ? 'bg-white/80 hover:bg-stone-100 border-stone-300 text-stone-700 hover:text-stone-900'
                    : 'bg-zinc-900/80 hover:bg-zinc-800 border-zinc-700 text-zinc-300 hover:text-white'
                }`}
                title="Copy verse"
              >
                {copiedVerse ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline text-[11px] font-mono font-bold">
                  {copiedVerse ? 'Copied' : 'Copy'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setView('food-for-soul')}
                className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500 hover:text-black border border-amber-500/40 text-amber-400 font-mono font-bold text-xs transition-all flex items-center space-x-1 cursor-pointer whitespace-nowrap"
              >
                <span>Food for Soul</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Scripture Quote (Resized & Well-Proportioned) */}
          <div className="space-y-2">
            <p className={`text-base sm:text-lg md:text-xl font-serif italic font-medium leading-relaxed tracking-tight ${
              isLight ? 'text-[#78350f]' : 'text-amber-100'
            }`}>
              &ldquo;{dailyVerse.text}&rdquo;
            </p>
            <div className="flex items-center space-x-2.5 pt-1">
              <span className={`h-0.5 w-8 inline-block ${
                isLight ? 'bg-[#b45309]/50' : 'bg-amber-500/50'
              }`} />
              <span className={`text-xs sm:text-sm font-mono font-black tracking-wider ${
                isLight ? 'text-[#b45309]' : 'text-amber-400'
              }`}>
                {dailyVerse.ref}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TUG-OF-WAR DRILL PROGRESS (TERMS ON LEFT VS PROBLEMS ON RIGHT WITH SPARK ANIMATION) */}
      <div
        id="home-tug-of-war-drill-progress"
        className={`p-4 sm:p-5 rounded-3xl border shadow-xl relative overflow-hidden transition-all ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8]'
            : 'bg-zinc-950/85 border-zinc-800'
        }`}
      >
        {/* Subtle dual-color ambient underglow */}
        <div className="absolute top-0 left-0 w-1/3 h-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute top-0 right-0 w-1/3 h-full bg-orange-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-3">
          {/* Minimalist Tug-of-War Header (Synchronized with Analytics) */}
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            {/* Left: Terms */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 min-w-0">
              <div className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${
                isLight ? 'bg-sky-500/15 text-sky-700 border-sky-500/30' : 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
              }`}>
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <div className="flex items-baseline space-x-1.5">
                <span className={`text-[11px] sm:text-xs font-mono font-black uppercase tracking-wide ${
                  isLight ? 'text-sky-700' : 'text-cyan-400'
                }`}>
                  Terms
                </span>
                <span className={`text-base sm:text-lg font-mono font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  {recordedTermsAnswered}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleQuickAddTerms(5)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer shrink-0 ${
                  isLight
                    ? 'bg-sky-500/15 text-sky-800 border-sky-500/35 hover:bg-sky-500/25'
                    : 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/30'
                }`}
                title="Log +5 Terms"
              >
                +5
              </button>
            </div>

            {/* Center: Clash Badge (Tap to View in Analytics) */}
            <button
              type="button"
              onClick={() => {
                playSoundEvent('button_click');
                setView('dashboard');
              }}
              className={`flex items-center space-x-1.5 px-2.5 sm:px-3 py-1 rounded-full border text-[10px] font-mono font-black shadow-xs cursor-pointer transition-all active:scale-95 shrink-0 ${
                isLight
                  ? 'bg-[#eee8dc] hover:bg-[#e4ded2] border-[#ded7c8]'
                  : 'bg-zinc-900/90 hover:bg-zinc-800 border-zinc-800'
              }`}
              title="View recorded progress in Analytics"
            >
              <span className={`font-bold ${isLight ? 'text-sky-700' : 'text-cyan-400'}`}>PULL</span>
              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span className={`font-bold ${isLight ? 'text-orange-700' : 'text-orange-400'}`}>WAR</span>
            </button>

            {/* Right: Problems */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 min-w-0">
              <button
                type="button"
                onClick={() => handleQuickAddProblems(5)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border transition-all cursor-pointer shrink-0 ${
                  isLight
                    ? 'bg-orange-500/15 text-orange-800 border-orange-500/35 hover:bg-orange-500/25'
                    : 'bg-orange-500/15 text-orange-400 border-orange-500/30 hover:bg-orange-500/30'
                }`}
                title="Log +5 Problems"
              >
                +5
              </button>
              <div className="flex items-baseline space-x-1.5">
                <span className={`text-base sm:text-lg font-mono font-black ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  {recordedProblemsAnswered}
                </span>
                <span className={`text-[11px] sm:text-xs font-mono font-black uppercase tracking-wide ${
                  isLight ? 'text-orange-700' : 'text-orange-400'
                }`}>
                  Problems
                </span>
              </div>
              <div className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${
                isLight ? 'bg-orange-500/15 text-orange-700 border-orange-500/30' : 'bg-orange-500/20 text-orange-400 border-orange-500/30'
              }`}>
                <Calculator className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Tug-of-War Horizontal Track with Clashing Spark in between */}
          <div className={`relative w-full h-5 sm:h-6 rounded-full overflow-visible border p-0.5 flex items-center shadow-inner ${
            isLight ? 'bg-[#e8e2d5] border-[#d4ccbd]' : 'bg-zinc-900 border-zinc-800/90'
          }`}>
            {/* Opposing force bars */}
            <div className="relative w-full h-full rounded-full overflow-hidden flex">
              {/* Left Bar (Terms): Teal/Cyan, stripes moving toward the right */}
              <div
                style={{
                  width: `${tugOfWarTermsPercent}%`,
                  backgroundImage: `repeating-linear-gradient(45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 8px, transparent 8px, transparent 16px)`,
                }}
                className="h-full bg-gradient-to-r from-teal-500 via-cyan-400 to-cyan-300 transition-all duration-500 ease-out animate-moving-stripe relative"
              />

              {/* Right Bar (Problems): Orange/Rose, stripes moving toward the left */}
              <div
                style={{
                  width: `${tugOfWarProblemsPercent}%`,
                  backgroundImage: `repeating-linear-gradient(-45deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 8px, transparent 8px, transparent 16px)`,
                }}
                className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 transition-all duration-500 ease-out animate-moving-stripe-reverse relative"
              />
            </div>

            {/* Dual-Beam Energy Clash Building Up & Fighting from Both Sides */}
            <div
              style={{ left: `${tugOfWarTermsPercent}%` }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none flex items-center justify-center transition-all duration-500 ease-out"
            >
              {/* Expanding Shockwave Rings from Energy Build-up */}
              <div className="absolute w-10 h-10 rounded-full border border-cyan-400/60 shadow-[0_0_10px_#22d3ee] animate-plasma-ring pointer-events-none" />
              <div
                className="absolute w-10 h-10 rounded-full border border-orange-500/60 shadow-[0_0_10px_#f97316] animate-plasma-ring pointer-events-none"
                style={{ animationDelay: '0.5s' }}
              />

              {/* Left Energy Beam Wave (Terms - Cyan) pushing forcefully right */}
              <div className="absolute right-3.5 w-7 sm:w-9 h-4 sm:h-5 bg-gradient-to-r from-transparent via-cyan-400/90 to-white rounded-l-full blur-[1px] animate-energy-surge-left flex items-center justify-end pr-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-200 shadow-[0_0_6px_#38bdf8]" />
              </div>

              {/* Right Energy Beam Wave (Problems - Orange) pushing forcefully left */}
              <div className="absolute left-3.5 w-7 sm:w-9 h-4 sm:h-5 bg-gradient-to-l from-transparent via-orange-500/90 to-white rounded-r-full blur-[1px] animate-energy-surge-right flex items-center justify-start pl-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-200 shadow-[0_0_6px_#f97316]" />
              </div>

              {/* Vertical High-Voltage Plasma Impact Blade */}
              <div className="w-1.5 h-7 sm:h-9 bg-white rounded-full shadow-[0_0_12px_#ffffff,0_0_20px_#22d3ee,0_0_24px_#f97316] animate-spark-flash relative z-10" />

              {/* Central Collision Core: Opposing Energy Blades / Dual Lightning Clash */}
              <div className="absolute w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-zinc-950/95 border-2 border-white/90 shadow-[0_0_18px_#38bdf8,0_0_22px_#f97316] animate-energy-clash flex items-center justify-center overflow-hidden z-20">
                {/* Dual split background: Cyan on left, Orange on right */}
                <div className="absolute inset-0 flex">
                  <div className="w-1/2 h-full bg-gradient-to-r from-teal-500/80 to-cyan-400/90" />
                  <div className="w-1/2 h-full bg-gradient-to-l from-amber-500/80 to-orange-500/90" />
                </div>

                {/* SVG Energy Clash: Opposing Energy Bolts colliding face-to-face */}
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5 relative z-10 drop-shadow-[0_0_4px_rgba(255,255,255,0.9)]"
                  fill="none"
                >
                  {/* Left lightning head pushing right */}
                  <path
                    d="M3 12L9 7L8 11L11 12L8 13L9 17L3 12Z"
                    fill="#ffffff"
                    stroke="#0891b2"
                    strokeWidth="0.8"
                  />
                  {/* Right lightning head pushing left */}
                  <path
                    d="M21 12L15 7L16 11L13 12L16 13L15 17L21 12Z"
                    fill="#ffffff"
                    stroke="#ea580c"
                    strokeWidth="0.8"
                  />
                  {/* Center collision spark burst */}
                  <circle cx="12" cy="12" r="2.5" fill="#ffffff" />
                  <line x1="12" y1="5" x2="12" y2="19" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
                </svg>

                {/* White-hot center flash point */}
                <div className="absolute w-2 h-2 rounded-full bg-white shadow-[0_0_8px_#ffffff] animate-ping" />
              </div>

              {/* Left crackling spark particle */}
              <div className="absolute -left-4 sm:-left-5 w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee] animate-ping" />
              {/* Right crackling spark particle */}
              <div className="absolute -right-4 sm:-right-5 w-1.5 h-1.5 rounded-full bg-orange-400 shadow-[0_0_8px_#f97316] animate-ping" />
            </div>
          </div>
        </div>
      </div>

      {/* TASKS TODAY (Synchronized with Calendar Events) */}
      <div
        id="home-tasks-today-section"
        className={`p-6 sm:p-7 rounded-3xl border shadow-xl transition-all ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8]'
            : 'bg-gradient-to-br from-zinc-900 via-[#141418] to-zinc-900 border-zinc-800'
        }`}
      >
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 mb-5 min-w-0 ${
          isLight ? 'border-[#ded7c8]' : 'border-zinc-800/70'
        }`}>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-black font-extrabold shadow-md shadow-amber-500/20 shrink-0">
                <CalendarCheck2 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                    Tasks Today
                  </h2>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                    Synced with Calendar
                  </span>
                </div>
                <p className={`text-xs mt-0.5 font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {todayFormatted}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 self-stretch sm:self-auto shrink-0">
            {totalTodayCount > 0 && (
              <div className="text-left sm:text-right">
                <div className="text-xs font-mono font-bold text-amber-400">
                  {completedTodayCount} of {totalTodayCount} Done ({progressPercent}%)
                </div>
                <div className={`w-28 sm:w-32 max-w-full h-2 rounded-full overflow-hidden mt-1 ${
                  isLight ? 'bg-[#e6dfd2]' : 'bg-zinc-800'
                }`}>
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-500 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}
            <button
              onClick={() => {
                playSoundEvent('button_click');
                setView('calendar');
              }}
              className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-bold transition-all flex items-center space-x-1.5 cursor-pointer fluid-btn whitespace-nowrap ${
                isLight
                  ? 'bg-white border-[#ded7c8] hover:border-amber-600 text-amber-800'
                  : 'bg-zinc-950 border-zinc-700 hover:border-amber-500 text-amber-400 hover:text-amber-300'
              }`}
            >
              <span>Full Calendar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Task Cards Grid */}
        {todayTasks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {todayTasks.map((task) => {
              const isMorning = task.shift === 'Morning' || task.time?.startsWith('08:00');
              const isAfternoon = task.shift === 'Afternoon' || task.time?.startsWith('13:00');
              const isNight = task.shift === 'Night' || task.time?.startsWith('19:30') || task.time?.startsWith('07:30');

              // Badge styling by category
              const categoryColor =
                task.category === 'MSTE'
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                  : task.category === 'PSAD'
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                  : task.category === 'HPGE'
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-purple-500/15 text-purple-400 border-purple-500/30';

              const shiftIcon = isMorning ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : isAfternoon ? (
                <Coffee className="w-4 h-4 text-orange-400" />
              ) : isNight ? (
                <Moon className="w-4 h-4 text-yellow-300" />
              ) : (
                <Zap className="w-4 h-4 text-purple-400" />
              );

              return (
                <div
                  key={task.id}
                  className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 shadow-lg fluid-card ${
                    task.completed
                      ? 'bg-zinc-950/60 border-emerald-500/30 opacity-80'
                      : isLight
                      ? 'bg-[#f7f2e7] border-[#ded7c8] hover:border-amber-600/50'
                      : 'bg-zinc-950/90 border-zinc-800 hover:border-amber-500/50'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Shift & Time Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                          {shiftIcon}
                        </div>
                        <span className="text-[11px] font-mono font-bold text-zinc-300 uppercase">
                          {task.shift || (isMorning ? 'Morning' : isAfternoon ? 'Afternoon' : 'Night')}
                        </span>
                      </div>

                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${categoryColor}`}>
                        {task.category}
                      </span>
                    </div>

                    {/* Time Window */}
                    {task.time && (
                      <div className="flex items-center space-x-1.5 text-[11px] font-mono text-zinc-400">
                        <Clock className="w-3.5 h-3.5 text-amber-500" />
                        <span>{task.time}</span>
                      </div>
                    )}

                    {/* Task Title & Code */}
                    <div>
                      <h4
                        className={`font-black text-sm sm:text-base leading-snug transition-colors ${
                          task.completed
                            ? 'line-through text-zinc-400'
                            : isLight
                            ? 'text-[#28231d]'
                            : 'text-white'
                        }`}
                      >
                        {task.shortTitle || task.title}
                      </h4>
                      {task.notes && (
                        <p className={`text-xs mt-1.5 leading-relaxed line-clamp-2 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                          {task.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions: Complete toggle & Launch Timer */}
                  <div className="pt-2 border-t border-zinc-800/60 flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        const wasCompleted = task.completed;
                        toggleCompleteCalendarEvent(task.id);
                        if (!wasCompleted) {
                          setPetAccomplishment({
                            id: `task-${task.id}-${Date.now()}`,
                            text: task.shortTitle || task.title,
                            timestamp: Date.now(),
                          });
                        }
                      }}
                      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                        task.completed
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-700 hover:text-white'
                      }`}
                      title={task.completed ? 'Mark uncompleted' : 'Mark completed'}
                    >
                      {task.completed ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Done</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-3.5 h-3.5 text-zinc-500" />
                          <span>Check</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleStartTaskSession(task)}
                      className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-extrabold text-xs transition-transform active:scale-95 shadow-sm shadow-amber-500/20 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-black" />
                      <span>Start Shift</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Empty day fallback */
          <div className="p-6 rounded-2xl bg-zinc-950/70 border border-zinc-800/80 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className={`font-bold text-base ${isLight ? 'text-[#28231d]' : 'text-white'}`}>No Schedule Today</h4>
              <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Add custom review sessions, exam dates, or mock drills in your Study Calendar!
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setView('calendar')}
                className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs inline-flex items-center space-x-2 cursor-pointer shadow-lg shadow-amber-500/20"
              >
                <span>Open Calendar</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Decoupled Timers Summary: Gate Timer vs General Study Timer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          id="home-gate-timer-stat-card"
          className={`p-4 sm:p-5 rounded-2xl border shadow-lg flex items-center justify-between gap-4 transition-all ${
            isLight
              ? 'bg-gradient-to-r from-amber-50/90 to-[#fdfbf7] border-amber-300/80'
              : 'bg-gradient-to-r from-zinc-900/95 via-[#131317] to-amber-950/20 border-amber-500/35'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                isGateTimerRunning
                  ? 'bg-amber-500 text-black border-amber-400 animate-pulse'
                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}
            >
              <ThemeIcon slot="gate" themeId={activeThemeId} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-500">
                  Gate Timer
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isGateTimerRunning
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                      : isLight
                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                  }`}
                >
                  {isGateTimerRunning ? 'RUNNING' : 'ASCENSION GATE'}
                </span>
              </div>
              <div
                className={`text-2xl font-black font-mono tabular-nums mt-0.5 ${
                  isLight ? 'text-[#28231d]' : 'text-white'
                }`}
              >
                {formatElapsedTimer(gateTimerSeconds)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playSoundEvent('button_click');
              setView('ascension-gate');
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-extrabold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
          >
            <span>Enter</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div
          id="home-general-study-timer-stat-card"
          className={`p-4 sm:p-5 rounded-2xl border shadow-lg flex items-center justify-between gap-4 transition-all ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8]'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/15 text-sky-400 border border-sky-500/30 flex items-center justify-center shrink-0">
              <ThemeIcon slot="timer" themeId={activeThemeId} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400">
                  General Study Timer
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isLight
                      ? 'bg-sky-50 text-sky-700 border-sky-200'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                  }`}
                >
                  FOCUS SHIFTS
                </span>
              </div>
              <div
                className={`text-2xl font-black font-mono tabular-nums mt-0.5 ${
                  isLight ? 'text-[#28231d]' : 'text-white'
                }`}
              >
                {formatElapsedTimer(generalStudySeconds)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setView('timer')}
            className={`px-3.5 py-2 rounded-xl border font-mono font-bold text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
              isLight
                ? 'bg-white hover:bg-stone-100 border-stone-300 text-zinc-800'
                : 'bg-zinc-950 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
            }`}
          >
            <span>Open</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Launch Study Shifts */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-lg text-white flex items-center space-x-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <span>Study Shifts</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Morning Shift */}
          <div className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-amber-500/50 transition-all flex flex-col justify-between space-y-4 shadow-lg group">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Sun className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-amber-400 border border-zinc-800 font-bold">
                  2 HOURS &bull; PSAD
                </span>
              </div>
              <h3 className="font-bold text-base text-white group-hover:text-amber-400 transition-colors">
                Morning Shift
              </h3>
              <p className="text-xs text-zinc-400">
                PSAD &bull; Structural Analysis & Design
              </p>
            </div>

            <button
              onClick={() => {
                playSoundEvent('timer_start');
                handleQuickShift('Morning Shift', 'PSAD', 2);
              }}
              className={`w-full py-2.5 rounded-xl border font-mono font-bold text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                isLight
                  ? 'bg-[#f5f0e6] hover:bg-amber-500 hover:text-black border-[#ded7c8] text-amber-800'
                  : 'bg-zinc-950 hover:bg-amber-500 hover:text-black border-zinc-700 text-amber-400'
              }`}
            >
              <span>START SHIFT</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Afternoon Shift */}
          <div className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-orange-500/50 transition-all flex flex-col justify-between space-y-4 shadow-lg group">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
                  <Coffee className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-orange-400 border border-zinc-800 font-bold">
                  2 HOURS &bull; HPGE
                </span>
              </div>
              <h3 className={`font-bold text-base group-hover:text-orange-500 transition-colors ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                Afternoon Shift
              </h3>
              <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                HPGE &bull; Hydraulics & Geotechnical
              </p>
            </div>

            <button
              onClick={() => {
                playSoundEvent('timer_start');
                handleQuickShift('Afternoon Shift', 'HPGE', 2);
              }}
              className={`w-full py-2.5 rounded-xl border font-mono font-bold text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                isLight
                  ? 'bg-[#f5f0e6] hover:bg-orange-500 hover:text-black border-[#ded7c8] text-orange-800'
                  : 'bg-zinc-950 hover:bg-orange-500 hover:text-black border-zinc-700 text-orange-400'
              }`}
            >
              <span>START SHIFT</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Night Shift */}
          <div className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-yellow-500/50 transition-all flex flex-col justify-between space-y-4 shadow-lg group">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-yellow-500/20 text-yellow-500 flex items-center justify-center">
                  <Moon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  isLight ? 'bg-[#f5f0e6] text-amber-800 border-[#ded7c8]' : 'bg-zinc-950 text-yellow-400 border-zinc-800'
                }`}>
                  3 HOURS &bull; COMBINED
                </span>
              </div>
              <h3 className={`font-bold text-base group-hover:text-amber-500 transition-colors ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                Night Shift
              </h3>
              <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                MSTE & PSAD &bull; Review & Problem Sets
              </p>
            </div>

            <button
              onClick={() => {
                playSoundEvent('timer_start');
                handleQuickShift('Night Shift', 'PSAD+MSTE', 3);
              }}
              className={`w-full py-2.5 rounded-xl border font-mono font-bold text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                isLight
                  ? 'bg-[#f5f0e6] hover:bg-amber-500 hover:text-black border-[#ded7c8] text-amber-800'
                  : 'bg-zinc-950 hover:bg-yellow-400 hover:text-black border-zinc-700 text-yellow-400'
              }`}
            >
              <span>START SHIFT</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
