import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Play, Pause, CheckCircle2, Maximize2, Coffee, Zap, Loader2, Clock, Shield, Crown } from 'lucide-react';
import { useSwipeDownToClose } from '../hooks/useSwipeDownToClose';
import { SwipeDownHandle } from './SwipeDownHandle';
import { isLightTheme } from '../themes/themeConfig';
import { formatClockDigital, getGateTopics } from '../utils/gateStorage';

export const FloatingTimerBar: React.FC = () => {
  const {
    currentSession,
    togglePauseSession,
    completeSession,
    setView,
    view,
    activeThemeId,
    activeGateExam,
    togglePauseGateExam,
    activeMonarchDomain,
    togglePauseMonarchDomain,
  } = useApp();
  const [isCompleting, setIsCompleting] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const isLight = isLightTheme(activeThemeId);

  const { cardRef, handleProps, cardStyle } = useSwipeDownToClose({
    onClose: () => setIsMinimized(true),
    threshold: 50,
  });

  const handleComplete = () => {
    if (isCompleting) return;
    setIsCompleting(true);
    setTimeout(() => {
      completeSession();
      setIsCompleting(false);
    }, 450);
  };

  const showStudyBar = Boolean(currentSession.isActive && view !== 'timer');
  const showGateBar = Boolean(activeGateExam && view !== 'ascension-gate');
  const showMonarchBar = Boolean(activeMonarchDomain && view !== 'ascension-gate');
  const isMonarchLowTime = Boolean(
    activeMonarchDomain &&
      !activeMonarchDomain.isCompletedAwaitingScore &&
      activeMonarchDomain.remainingSeconds > 0 &&
      activeMonarchDomain.remainingSeconds < 120
  );

  if (!showStudyBar && !showGateBar && !showMonarchBar) {
    return null;
  }

  const m = Math.floor(currentSession.remainingSeconds / 60);
  const s = currentSession.remainingSeconds % 60;
  const timeFormatted = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const isBreak = currentSession.phase === 'break';

  const isStudyLowTime = Boolean(
    currentSession.isActive &&
      !isBreak &&
      currentSession.remainingSeconds > 0 &&
      currentSession.remainingSeconds < 120
  );

  if (isMinimized) {
    return (
      <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex flex-wrap items-center gap-2">
        {showMonarchBar && activeMonarchDomain && (
          <button
            onClick={() => setIsMinimized(false)}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
              activeMonarchDomain.isCompletedAwaitingScore
                ? isLight
                  ? 'bg-emerald-50/95 border-emerald-400 text-emerald-950 shadow-emerald-900/15'
                  : 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300 shadow-black/80'
                : isMonarchLowTime
                ? isLight
                  ? 'bg-rose-50/95 border-rose-400 text-rose-900 shadow-rose-900/15'
                  : 'bg-rose-950/90 border-rose-500/60 text-rose-300 shadow-black/80'
                : activeMonarchDomain.isPaused
                ? isLight
                  ? 'bg-amber-50/95 border-amber-400 text-amber-950 shadow-amber-900/15'
                  : 'bg-amber-950/90 border-amber-500/60 text-amber-300 shadow-black/80'
                : isLight
                ? 'bg-[#f8f5ff]/95 border-violet-300 text-violet-900 shadow-violet-900/10'
                : 'bg-zinc-950/95 border-violet-500/45 text-violet-300 shadow-black/80'
            }`}
            title="Monarch's Domain active in background. Tap to restore bar."
          >
            <Crown
              className={`w-3.5 h-3.5 ${
                activeMonarchDomain.isCompletedAwaitingScore
                  ? 'text-emerald-400'
                  : isMonarchLowTime
                  ? 'text-rose-400'
                  : activeMonarchDomain.isPaused
                  ? 'text-amber-400'
                  : 'text-violet-400'
              }`}
            />
            <span className="font-mono font-bold text-xs tabular-nums">
              {activeMonarchDomain.isCompletedAwaitingScore
                ? 'TIME UP'
                : formatClockDigital(activeMonarchDomain.remainingSeconds)}
            </span>
            <span
              className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded font-bold ${
                activeMonarchDomain.isCompletedAwaitingScore
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : isMonarchLowTime
                  ? 'bg-rose-500/20 text-rose-400'
                  : activeMonarchDomain.isPaused
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-violet-500/20 text-violet-400'
              }`}
            >
              {activeMonarchDomain.isCompletedAwaitingScore
                ? 'ENTER SCORE'
                : isMonarchLowTime
                ? 'LOW TIME'
                : 'MONARCH'}
            </span>
          </button>
        )}

        {showGateBar && activeGateExam && (
          <button
            onClick={() => setIsMinimized(false)}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
              activeGateExam.isPaused
                ? isLight
                  ? 'bg-amber-50/95 border-amber-400 text-amber-950 shadow-amber-900/10'
                  : 'bg-zinc-950/95 border-amber-500/50 text-amber-400 shadow-black/80'
                : activeGateExam.mode === 'red'
                ? isLight
                  ? 'bg-rose-50/95 border-rose-300 text-rose-900 shadow-rose-900/10'
                  : 'bg-zinc-950/95 border-rose-500/45 text-rose-400 shadow-black/80'
                : isLight
                ? 'bg-emerald-50/95 border-emerald-300 text-emerald-900 shadow-emerald-900/10'
                : 'bg-zinc-950/95 border-emerald-500/45 text-emerald-400 shadow-black/80'
            }`}
            title="Ascension Gate active in background. Tap to restore bar."
          >
            <Shield
              className={`w-3.5 h-3.5 ${
                activeGateExam.isPaused
                  ? 'text-amber-500'
                  : activeGateExam.mode === 'red'
                  ? 'text-rose-400'
                  : 'text-emerald-400'
              }`}
            />
            <span className="font-mono font-bold text-xs tabular-nums">
              {formatClockDigital(activeGateExam.remainingSeconds)}
            </span>
            <span
              className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded font-bold ${
                activeGateExam.isPaused
                  ? 'bg-amber-500/20 text-amber-400'
                  : activeGateExam.mode === 'red'
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-emerald-500/20 text-emerald-400'
              }`}
            >
              {activeGateExam.mode === 'red' ? 'RED GATE' : 'RAID'}
            </span>
          </button>
        )}

        {showStudyBar && (
          <button
            onClick={() => setIsMinimized(false)}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border shadow-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
              currentSession.isPaused
                ? isLight
                  ? 'bg-amber-50/95 border-amber-300 text-amber-900 shadow-amber-900/10'
                  : 'bg-zinc-950/95 border-amber-500/45 text-amber-400 shadow-black/80'
                : isBreak
                ? isLight
                  ? 'bg-emerald-50/95 border-emerald-300 text-emerald-900 shadow-emerald-900/10'
                  : 'bg-zinc-950/95 border-emerald-500/45 text-emerald-400 shadow-black/80'
                : isStudyLowTime
                ? isLight
                  ? 'bg-rose-50/95 border-rose-300 text-rose-900 shadow-rose-900/10'
                  : 'bg-zinc-950/95 border-rose-500/45 text-rose-400 shadow-black/80'
                : isLight
                ? 'bg-[#f4f7ff]/95 border-indigo-300 text-indigo-950 shadow-indigo-900/10'
                : 'bg-[#080b18]/95 border-sky-500/45 text-sky-400 shadow-black/80'
            }`}
            title="Timer running in background. Tap to restore floating bar."
          >
            <Clock
              className={`w-3.5 h-3.5 ${
                currentSession.isPaused
                  ? 'text-amber-500'
                  : isBreak
                  ? 'text-emerald-400'
                  : isStudyLowTime
                  ? 'text-rose-400'
                  : 'text-sky-400'
              }`}
            />
            <span className="font-mono font-bold text-xs tabular-nums">{timeFormatted}</span>
            <span
              className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded font-bold ${
                currentSession.isPaused
                  ? 'bg-amber-500/20 text-amber-400'
                  : isBreak
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : isStudyLowTime
                  ? 'bg-rose-500/20 text-rose-400'
                  : 'bg-sky-500/20 text-sky-400'
              }`}
            >
              {isBreak ? 'REST' : isStudyLowTime ? 'SPRINT' : 'FOCUS'}
            </span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      style={{ ...cardStyle, zIndex: 9998 }}
      className="fixed bottom-20 lg:bottom-4 left-1/2 -translate-x-1/2 w-[95%] max-w-[calc(100vw-1rem)] sm:max-w-xl flex flex-col gap-2"
    >
      {/* Active Monarch's Domain Floating Bar */}
      {showMonarchBar && activeMonarchDomain && (
        <div
          className={`relative overflow-hidden rounded-2xl shadow-2xl backdrop-blur-md p-3 px-3 sm:px-4 transition-all duration-500 animate-in fade-in slide-in-from-bottom-4 flex flex-col ${
            isMonarchLowTime
              ? isLight
                ? 'bg-[#fff5f6]/95 border border-rose-400/90 text-zinc-900 shadow-rose-900/15'
                : 'bg-[#1a0f16]/95 border border-rose-500/60 text-white shadow-black/80'
              : isLight
              ? 'bg-[#f8f5ff]/95 border border-violet-300/90 text-zinc-900 shadow-violet-900/15'
              : 'bg-zinc-950/95 border border-violet-500/45 text-white shadow-black/80'
          }`}
        >
          {/* Top System Mana Progress Hairline */}
          <div
            className="absolute top-0 left-0 right-0 h-[2.5px] pointer-events-none z-20"
            style={{ background: isLight ? 'rgba(139, 92, 246, 0.14)' : 'rgba(139, 92, 246, 0.18)' }}
            aria-hidden="true"
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round(
                      (activeMonarchDomain.remainingSeconds /
                        Math.max(1, activeMonarchDomain.timeLimitSeconds)) *
                        100
                    )
                  )
                )}%`,
                background: activeMonarchDomain.isCompletedAwaitingScore
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : isMonarchLowTime
                  ? 'linear-gradient(90deg, #f43f5e, #f59e0b)'
                  : 'linear-gradient(90deg, #a78bfa, #6366f1, #38bdf8)',
              }}
            />
          </div>
          {isMonarchLowTime && (
            <div
              className="absolute inset-0 pointer-events-none monarch-low-time-wash"
              style={{
                background:
                  'radial-gradient(circle at 20% 50%, rgba(244, 63, 94, 0.2), rgba(245, 158, 11, 0.08) 60%, transparent 100%)',
              }}
              aria-hidden="true"
            />
          )}
          {!showGateBar && !showStudyBar && (
            <SwipeDownHandle isLight={isLight} {...handleProps} className="pt-0 pb-1.5 relative z-10" label="Swipe down to minimize" />
          )}
          <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
            <div
              onClick={() => setView('ascension-gate')}
              className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer group flex-1 min-w-0"
            >
              <div
                className={`relative w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center border transition-colors ${
                  isMonarchLowTime
                    ? 'bg-rose-500/20 text-rose-400 border-rose-500/45'
                    : 'bg-violet-500/20 text-violet-400 border-violet-500/35'
                }`}
              >
                <svg
                  viewBox="0 0 36 36"
                  className="absolute inset-0 w-full h-full pointer-events-none p-0.5"
                  aria-hidden="true"
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke={isMonarchLowTime ? 'rgba(244,63,94,0.22)' : 'rgba(139,92,246,0.24)'}
                    strokeWidth="2"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke={
                      activeMonarchDomain.isCompletedAwaitingScore
                        ? '#10b981'
                        : isMonarchLowTime
                        ? '#f43f5e'
                        : '#8b5cf6'
                    }
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 15}
                    strokeDashoffset={
                      2 *
                      Math.PI *
                      15 *
                      (1 -
                        Math.min(
                          1,
                          Math.max(
                            0,
                            activeMonarchDomain.remainingSeconds /
                              Math.max(1, activeMonarchDomain.timeLimitSeconds)
                          )
                        ))
                    }
                    transform="rotate(-90 18 18)"
                  />
                </svg>
                <Crown className="w-4 h-4 relative z-10" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span
                    className={`font-mono font-extrabold text-xl tracking-tight tabular-nums ${
                      activeMonarchDomain.isCompletedAwaitingScore
                        ? 'text-emerald-400'
                        : isMonarchLowTime
                        ? 'text-rose-500'
                        : 'text-violet-400'
                    }`}
                  >
                    {activeMonarchDomain.isCompletedAwaitingScore
                      ? 'DONE'
                      : formatClockDigital(activeMonarchDomain.remainingSeconds)}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold uppercase ${
                      isMonarchLowTime ? 'text-rose-400' : 'text-violet-400'
                    }`}
                  >
                    {isMonarchLowTime ? "Low Time · Monarch's Domain" : "Monarch's Domain"}
                  </span>
                </div>
                <p className={`text-xs truncate ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  {activeMonarchDomain.area} &bull;{' '}
                  <strong className={isLight ? 'text-zinc-900' : 'text-zinc-200'}>
                    {activeMonarchDomain.title}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
              {!activeMonarchDomain.isCompletedAwaitingScore && (
                <button
                  onClick={togglePauseMonarchDomain}
                  className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                    activeMonarchDomain.isPaused
                      ? 'bg-amber-400 border-amber-400 text-black hover:bg-amber-300'
                      : isMonarchLowTime
                      ? isLight
                        ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
                        : 'bg-rose-950/60 border-rose-500/45 text-rose-300 hover:border-rose-400'
                      : isLight
                      ? 'bg-violet-50 border-violet-200 text-violet-700 hover:bg-violet-100'
                      : 'bg-zinc-900 border-violet-500/35 text-violet-300 hover:border-violet-400'
                  }`}
                  title={activeMonarchDomain.isPaused ? "Resume Monarch's Domain" : "Pause Monarch's Domain"}
                >
                  {activeMonarchDomain.isPaused ? (
                    <Play className="w-4 h-4 fill-black" />
                  ) : (
                    <Pause className="w-4 h-4" />
                  )}
                </button>
              )}

              <button
                onClick={() => {
                  if (activeMonarchDomain.isCompletedAwaitingScore) {
                    window.dispatchEvent(new CustomEvent('cele_open_monarch_overlay'));
                  } else {
                    setView('ascension-gate');
                  }
                }}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs font-mono transition-colors flex items-center space-x-1.5 shadow-md cursor-pointer whitespace-nowrap ${
                  activeMonarchDomain.isCompletedAwaitingScore
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : isMonarchLowTime
                    ? 'bg-rose-400 hover:bg-rose-300 text-slate-950'
                    : activeMonarchDomain.isPaused
                    ? 'bg-amber-400 hover:bg-amber-300 text-black'
                    : isLight
                    ? 'bg-violet-200 hover:bg-violet-300 border border-violet-400 text-violet-950'
                    : 'bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-400 hover:to-indigo-400 text-white'
                }`}
                title={
                  activeMonarchDomain.isCompletedAwaitingScore
                    ? 'Enter Assessment Score'
                    : "Open Monarch's Domain"
                }
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>
                  {activeMonarchDomain.isCompletedAwaitingScore ? 'Enter Score' : 'Open Domain'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Ascension Gate Exam Floating Bar */}
      {showGateBar && activeGateExam && (
        <div
          className={`overflow-hidden rounded-2xl shadow-2xl backdrop-blur-md p-3 px-3 sm:px-4 transition-all animate-in fade-in slide-in-from-bottom-4 flex flex-col ${
            activeGateExam.isPaused
              ? isLight
                ? 'bg-[#fffaf0]/95 border border-amber-300/80 text-zinc-900 shadow-amber-900/15'
                : 'bg-zinc-950/95 border border-amber-500/45 text-white shadow-black/80'
              : activeGateExam.mode === 'red'
              ? isLight
                ? 'bg-[#fff5f6]/95 border border-rose-300/80 text-zinc-900 shadow-rose-900/15'
                : 'bg-zinc-950/95 border border-rose-500/45 text-white shadow-black/80'
              : isLight
              ? 'bg-[#f4fbf8]/95 border border-emerald-300/80 text-zinc-900 shadow-emerald-900/15'
              : 'bg-zinc-950/95 border border-emerald-500/45 text-white shadow-black/80'
          }`}
        >
          {!showStudyBar && (
            <SwipeDownHandle isLight={isLight} {...handleProps} className="pt-0 pb-1.5" label="Swipe down to minimize" />
          )}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div
              onClick={() => setView('ascension-gate')}
              className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer group flex-1 min-w-0"
            >
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center font-bold text-sm ${
                  activeGateExam.isPaused
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/35'
                    : activeGateExam.mode === 'red'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/35'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35'
                }`}
              >
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span
                    className={`font-mono font-extrabold text-xl tracking-tight tabular-nums ${
                      activeGateExam.isPaused
                        ? 'text-amber-500'
                        : activeGateExam.mode === 'red'
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {formatClockDigital(activeGateExam.remainingSeconds)}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                      activeGateExam.mode === 'red'
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {activeGateExam.mode === 'red' ? 'Red Gate' : 'Practice Raid'}
                  </span>
                </div>
                <p className={`text-xs truncate ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  {(() => {
                    const topics = getGateTopics(activeGateExam.gate);
                    if (topics.length > 1) return `${topics[0].code} +${topics.length - 1}`;
                    return topics[0]?.code || activeGateExam.gate.subject;
                  })()}{' '}
                  &bull;{' '}
                  <strong className={isLight ? 'text-zinc-900' : 'text-zinc-200'}>
                    {activeGateExam.gate.title}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
              <button
                onClick={togglePauseGateExam}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  activeGateExam.isPaused
                    ? 'bg-amber-400 border-amber-400 text-black hover:bg-amber-300'
                    : activeGateExam.mode === 'red'
                    ? isLight
                      ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                      : 'bg-zinc-900 border-rose-500/40 text-rose-400 hover:bg-zinc-800'
                    : isLight
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-zinc-900 border-emerald-500/40 text-emerald-400 hover:bg-zinc-800'
                }`}
                title={activeGateExam.isPaused ? 'Resume Gate Timer' : 'Pause Gate Timer'}
              >
                {activeGateExam.isPaused ? <Play className="w-4 h-4 fill-black" /> : <Pause className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setView('ascension-gate')}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs font-mono transition-colors flex items-center space-x-1.5 shadow-md cursor-pointer ${
                  activeGateExam.isPaused
                    ? 'bg-amber-400 hover:bg-amber-300 text-black'
                    : activeGateExam.mode === 'red'
                    ? 'bg-rose-400 hover:bg-rose-300 text-slate-950'
                    : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                }`}
                title="Return to Split-Pane Gate Exam"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Return to Gate</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active General Study Timer Floating Bar */}
      {showStudyBar && (() => {
        const focusMins = currentSession.pomodoroFocusMinutes || 50;
        const breakMins = currentSession.pomodoroBreakMinutes || 10;
        const phaseTotalSec = Math.max(
          1,
          isBreak
            ? breakMins * 60
            : currentSession.engine === 'pomodoro'
            ? focusMins * 60
            : currentSession.totalDurationSeconds
        );
        const phasePct = Math.min(
          100,
          Math.max(0, Math.round(((phaseTotalSec - currentSession.remainingSeconds) / phaseTotalSec) * 100))
        );
        const r = 15;
        const c = 2 * Math.PI * r;
        const dashOffset = c * (1 - phasePct / 100);

        return (
        <div
          className={`relative overflow-hidden rounded-2xl shadow-2xl backdrop-blur-md p-3 px-3 sm:px-4 transition-all animate-in fade-in slide-in-from-bottom-4 flex flex-col ${
            currentSession.isPaused
              ? isLight
                ? 'bg-[#fffaf0]/95 border border-amber-300/80 text-zinc-900 shadow-amber-900/15'
                : 'bg-zinc-950/95 border border-amber-500/45 text-white shadow-black/80'
              : isBreak
              ? isLight
                ? 'bg-[#f4fbf8]/95 border border-emerald-300/80 text-zinc-900 shadow-emerald-900/15'
                : 'bg-zinc-950/95 border border-emerald-500/45 text-white shadow-black/80'
              : isLight
              ? 'bg-[#f4f7ff]/95 border border-indigo-300/80 text-zinc-900 shadow-indigo-900/15'
              : 'bg-[#080b18]/95 border border-sky-500/45 text-white shadow-black/80'
          }`}
        >
          {/* Top System Mana Progress Hairline */}
          <div
            className="absolute top-0 left-0 right-0 h-[2.5px] pointer-events-none z-20"
            style={{ background: isLight ? 'rgba(99, 102, 241, 0.14)' : 'rgba(56, 189, 248, 0.18)' }}
            aria-hidden="true"
          >
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${phasePct}%`,
                background: currentSession.isPaused
                  ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                  : isBreak
                  ? 'linear-gradient(90deg, #10b981, #38bdf8)'
                  : 'linear-gradient(90deg, #38bdf8, #6366f1, #a78bfa)',
              }}
            />
          </div>

          <SwipeDownHandle isLight={isLight} {...handleProps} className="pt-0 pb-1.5" label="Swipe down to minimize timer" />
          <div className="flex items-center justify-between gap-2 min-w-0">
            {/* Status & Title */}
            <div
              onClick={() => setView('timer')}
              className="flex items-center space-x-2.5 sm:space-x-3 cursor-pointer group flex-1 min-w-0"
            >
              <div
                className={`relative w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center font-bold text-sm border ${
                  currentSession.isPaused
                    ? 'bg-amber-500/20 text-amber-400 border-amber-500/35'
                    : isBreak
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/35'
                    : 'bg-sky-500/20 text-sky-400 border-sky-500/35'
                }`}
              >
                <svg
                  viewBox="0 0 36 36"
                  className="absolute inset-0 w-full h-full pointer-events-none p-0.5"
                  aria-hidden="true"
                >
                  <circle
                    cx="18"
                    cy="18"
                    r={r}
                    fill="none"
                    stroke={isBreak ? 'rgba(16,185,129,0.22)' : 'rgba(56,189,248,0.22)'}
                    strokeWidth="2"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={r}
                    fill="none"
                    stroke={
                      currentSession.isPaused
                        ? '#f59e0b'
                        : isBreak
                        ? '#10b981'
                        : '#38bdf8'
                    }
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90 18 18)"
                  />
                </svg>
                {isBreak ? <Coffee className="w-4 h-4 relative z-10" /> : <Zap className="w-4 h-4 relative z-10" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span
                    className={`font-mono font-extrabold text-xl tracking-tight tabular-nums ${
                      currentSession.isPaused
                        ? 'text-amber-500'
                        : isBreak
                        ? 'text-emerald-400'
                        : 'text-sky-400'
                    }`}
                  >
                    {timeFormatted}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold uppercase ${
                      currentSession.isPaused
                        ? 'text-amber-400'
                        : isBreak
                        ? 'text-emerald-400'
                        : 'text-sky-400'
                    }`}
                  >
                    {isBreak
                      ? 'Rest Break'
                      : currentSession.engine === 'pomodoro'
                      ? `Pomodoro ${focusMins}/${breakMins}`
                      : 'Study Shift'}
                  </span>
                </div>
                <p className={`text-xs truncate ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  {currentSession.shift} &bull; <strong className={isLight ? 'text-zinc-900' : 'text-zinc-200'}>{currentSession.area}</strong>
                </p>
              </div>
            </div>

            {/* Quick Controls */}
            <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
              <button
                onClick={togglePauseSession}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  currentSession.isPaused
                    ? 'bg-amber-400 border-amber-400 text-black hover:bg-amber-300'
                    : isBreak
                    ? isLight
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-zinc-900 border-emerald-500/35 text-emerald-400 hover:bg-zinc-800'
                    : isStudyLowTime
                    ? isLight
                      ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100'
                      : 'bg-zinc-900 border-rose-500/40 text-rose-400 hover:bg-zinc-800'
                    : isLight
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                    : 'bg-zinc-900 border-sky-500/30 text-sky-400 hover:bg-zinc-800'
                }`}
                title={currentSession.isPaused ? 'Resume Timer' : 'Pause Timer'}
              >
                {currentSession.isPaused ? <Play className="w-4 h-4 fill-black" /> : <Pause className="w-4 h-4" />}
              </button>

              <button
                onClick={handleComplete}
                disabled={isCompleting}
                className={`px-3 py-2 rounded-xl font-extrabold text-xs font-mono transition-colors flex items-center space-x-1 shadow-md ${
                  currentSession.isPaused
                    ? 'bg-amber-400 hover:bg-amber-300 text-black'
                    : isBreak
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : isStudyLowTime
                    ? 'bg-rose-400 hover:bg-rose-300 text-slate-950'
                    : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                } ${isCompleting ? 'opacity-85 cursor-wait' : 'cursor-pointer'}`}
                title="Complete Session and Log Hours"
              >
                {isCompleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{isCompleting ? 'SAVING...' : 'DONE'}</span>
              </button>

              <button
                onClick={() => setView('timer')}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                    : 'bg-zinc-900 border-sky-500/30 text-sky-300 hover:border-sky-400 hover:bg-zinc-800'
                }`}
                title="Open Full Screen Timer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        );
      })()}
    </div>
  );
};

