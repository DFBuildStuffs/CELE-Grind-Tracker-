import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  Cloud,
  CloudOff,
  Crown,
  Loader2,
  Minimize2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { computeAssessmentAscensionRp } from '../data/ascensionData';
import { formatElapsedTimer } from '../utils/gateStorage';
import { SwipeableModalCard } from './SwipeableModalCard';
import { ManaOverloadEffect } from './ManaOverloadEffect';

export const MonarchDomainOverlay: React.FC = () => {
  const {
    activeThemeId,
    authUser,
    isCloudSyncing,
    syncStatus,
    offlineQueueCount,
    soundSettings,
    activeMonarchDomain,
    lastMonarchSummary,
    clearLastMonarchSummary,
    submitMonarchDomainScore,
    exitMonarchDomainWithoutScore,
    setView,
    showToast,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const reducedMotion = Boolean(soundSettings?.reducedMotion);
  const isGoogleSignedIn = Boolean(authUser && !authUser.isAnonymous);

  const [correctInput, setCorrectInput] = useState<string>('');
  const [totalInput, setTotalInput] = useState<string>('100');
  const [notesInput, setNotesInput] = useState<string>('');
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const isAwaitingScore = Boolean(activeMonarchDomain?.isCompletedAwaitingScore);

  // Reset fields & ensure overlay pops open automatically whenever timer ends / awaits score
  useEffect(() => {
    if (isAwaitingScore && activeMonarchDomain) {
      setCorrectInput('');
      setTotalInput('100');
      setNotesInput('');
      setIsMinimized(false);
      setIsSaving(false);
    }
  }, [activeMonarchDomain?.id, isAwaitingScore]);

  useEffect(() => {
    const handleReopen = () => {
      setIsMinimized(false);
    };
    window.addEventListener('cele_open_monarch_overlay', handleReopen);
    return () => window.removeEventListener('cele_open_monarch_overlay', handleReopen);
  }, []);

  if (typeof document === 'undefined') return null;

  const renderDatabaseStatusLabel = () => {
    if (!isGoogleSignedIn) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-400">
          <CloudOff className="w-3.5 h-3.5 shrink-0" />
          <span>Saves locally &amp; updates Gradebook (Sign in with Google for cloud database sync)</span>
        </span>
      );
    }
    if (isCloudSyncing || isSaving) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-sky-400">
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>Syncing score &amp; Ascension RP to Firestore database...</span>
        </span>
      );
    }
    if (syncStatus === 'error') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-400">
          <CloudOff className="w-3.5 h-3.5 shrink-0" />
          <span>Saved locally · Cloud quota/sync paused (queued safely for retry)</span>
        </span>
      );
    }
    if (offlineQueueCount > 0 || syncStatus === 'offline') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-amber-400">
          <CloudOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline mode · Saves locally and queues for Firestore upload</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
        <Cloud className="w-3.5 h-3.5 shrink-0" />
        <span>Connected · Saves to Gradebook &amp; Firestore database</span>
      </span>
    );
  };

  // Phase 1: Post-Timer Completion Overlay (appears anywhere in the app when timer ends)
  if (isAwaitingScore && activeMonarchDomain && !isMinimized) {
    const totalNum = parseInt(totalInput, 10);
    const correctNum = parseInt(correctInput, 10);
    const hasValidNumbers =
      Number.isFinite(totalNum) &&
      totalNum >= 1 &&
      Number.isFinite(correctNum) &&
      correctNum >= 0 &&
      correctNum <= totalNum;
    const previewPct = hasValidNumbers ? Number(((correctNum / totalNum) * 100).toFixed(1)) : 0;
    const previewRp = hasValidNumbers
      ? computeAssessmentAscensionRp({
          type: activeMonarchDomain.examType,
          percentage: previewPct,
        })
      : 0;
    const passed = previewPct >= 70;
    const timedOut = activeMonarchDomain.remainingSeconds <= 0;

    const handleSubmitScore = (e: React.FormEvent) => {
      e.preventDefault();
      if (isSaving) return;
      if (!hasValidNumbers) {
        showToast('Enter your final exam score (0 up to total items).');
        return;
      }
      setIsSaving(true);
      submitMonarchDomainScore({
        correctItems: correctNum,
        totalItems: totalNum,
        notes: notesInput.trim() || undefined,
      });
      setIsSaving(false);
    };

    return (
      <>
        <ManaOverloadEffect isLight={isLight} reducedMotion={reducedMotion} />
        {createPortal(
          <div
            style={{ zIndex: 100000 }}
            className="fixed inset-0 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-overlay-fade"
          >
        {/* Monarch Aura Backdrop */}
        <div
          className="fixed inset-0 backdrop-blur-md"
          style={{
            background: isLight
              ? 'radial-gradient(circle at 50% 30%, rgba(139, 92, 246, 0.24), rgba(40, 35, 29, 0.52) 70%)'
              : 'radial-gradient(circle at 50% 25%, rgba(139, 92, 246, 0.28), rgba(9, 9, 14, 0.92) 65%)',
          }}
        />

        <SwipeableModalCard
          onClose={() => setIsMinimized(true)}
          isLight={isLight}
          className={`relative w-full max-w-lg rounded-3xl border shadow-2xl p-5 sm:p-7 space-y-5 z-10 overflow-hidden animate-scaleIn ${
            isLight
              ? 'bg-[#fdfbf7] border-violet-300 text-[#28231d]'
              : 'bg-zinc-950 border-violet-500/50 text-white'
          }`}
          style={{
            boxShadow: isLight
              ? '0 24px 60px -15px rgba(109, 40, 217, 0.28)'
              : '0 24px 64px -12px rgba(139, 92, 246, 0.45)',
          }}
        >
          {/* Subtle Top Crown Glow */}
          <div
            className="absolute -top-20 left-1/2 -translate-x-1/2 w-80 h-40 rounded-full blur-3xl pointer-events-none opacity-35"
            style={{ background: 'linear-gradient(90deg, #8b5cf6, #6366f1, #f59e0b)' }}
            aria-hidden="true"
          />

          {/* Header */}
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="relative w-11 h-11 rounded-2xl bg-violet-500/20 border border-violet-500/45 flex items-center justify-center shrink-0 text-violet-400">
                {!reducedMotion && (
                  <span
                    className="absolute inset-0 rounded-2xl border border-violet-400/40 animate-ping"
                    style={{ animationDuration: '2.4s' }}
                    aria-hidden="true"
                  />
                )}
                <Crown className="w-5 h-5" />
              </div>

              <div className="min-w-0 space-y-0.5">
                <div className="text-[11px] font-mono font-black uppercase tracking-wider text-violet-400">
                  {timedOut
                    ? "Timer Ended · Monarch's Domain"
                    : "Assessment Complete · Monarch's Domain"}
                </div>
                <h2 className="text-lg sm:text-xl font-black tracking-tight break-words">
                  {activeMonarchDomain.title}
                </h2>
                <p className={`text-xs font-mono tabular-nums ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {activeMonarchDomain.examType} &middot; {activeMonarchDomain.area} &middot; Elapsed:{' '}
                  <strong>{formatElapsedTimer(activeMonarchDomain.elapsedSeconds)}</strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-zinc-500 hover:text-zinc-800'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
              title="Minimize temporarily (reopen from Ascension Gate or Floating Bar)"
              aria-label="Minimize completion overlay"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Score Entry Form */}
          <form onSubmit={handleSubmitScore} className="relative space-y-4 font-mono text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="monarch-final-score-input"
                  className="block font-bold uppercase opacity-85"
                >
                  Final Exam Score
                </label>
                <input
                  id="monarch-final-score-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={Number.isFinite(totalNum) && totalNum > 0 ? totalNum : undefined}
                  value={correctInput}
                  onChange={(e) => setCorrectInput(e.target.value)}
                  placeholder="Type score..."
                  autoFocus
                  className={`w-full p-3.5 rounded-xl border text-xl font-black tabular-nums focus:outline-none focus:border-violet-500 ${
                    isLight
                      ? 'bg-white border-violet-300 text-[#28231d]'
                      : 'bg-zinc-900 border-violet-500/40 text-white placeholder:text-zinc-500'
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="monarch-total-items-input"
                  className="block font-bold uppercase opacity-85"
                >
                  Total Items
                </label>
                <input
                  id="monarch-total-items-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1000}
                  value={totalInput}
                  onChange={(e) => setTotalInput(e.target.value)}
                  className={`w-full p-3.5 rounded-xl border text-xl font-black tabular-nums focus:outline-none focus:border-violet-500 ${
                    isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d]'
                      : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                />
              </div>
            </div>

            {/* Quick Total Items Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="opacity-65 mr-1">Total Presets:</span>
              {[25, 50, 75, 100, 150].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTotalInput(String(preset))}
                  className={`px-2.5 py-1 rounded-lg border font-bold tabular-nums cursor-pointer ${
                    totalInput === String(preset)
                      ? isLight
                        ? 'bg-violet-600 text-[#fdfbf7] border-violet-700'
                        : 'bg-violet-500 text-white border-violet-400'
                      : isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* Live Percentage & Ascension RP Preview */}
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                hasValidNumbers
                  ? passed
                    ? 'bg-emerald-500/10 border-emerald-500/35'
                    : 'bg-amber-500/10 border-amber-500/35'
                  : isLight
                  ? 'bg-[#f5f0e6] border-[#ded7c8]'
                  : 'bg-zinc-900/90 border-zinc-800'
              }`}
            >
              <div>
                <div className="text-[10px] uppercase opacity-70">Calculated Result</div>
                <div className="text-2xl font-black tabular-nums">
                  {hasValidNumbers ? `${previewPct.toFixed(1)}%` : '—'}
                </div>
                <div className="text-[11px] opacity-80">
                  {hasValidNumbers
                    ? passed
                      ? 'Passing threshold met (≥70%)'
                      : 'Below 70% passing threshold'
                    : 'Enter your final score to preview RP'}
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] uppercase opacity-70">Ascension RP</div>
                <div className="text-2xl font-black text-amber-500 tabular-nums">
                  +{previewRp} RP
                </div>
                <div className="text-[10px] opacity-70">{activeMonarchDomain.examType}</div>
              </div>
            </div>

            {/* Optional Notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="monarch-notes-input"
                className="block font-bold uppercase opacity-75"
              >
                Notes / Remarks (Optional)
              </label>
              <input
                id="monarch-notes-input"
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="e.g. Needs review on Moment Distribution"
                maxLength={120}
                className={`w-full p-2.5 rounded-xl border text-xs focus:outline-none focus:border-violet-500 ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              />
            </div>

            {/* Database Connection Indicator */}
            <div className="pt-0.5">{renderDatabaseStatusLabel()}</div>

            {/* Submit & Secondary Actions */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => exitMonarchDomainWithoutScore()}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-rose-400 hover:bg-rose-500/10 font-bold cursor-pointer"
              >
                Discard Score (Time Only)
              </button>

              <button
                type="submit"
                disabled={!hasValidNumbers || isSaving}
                className={`w-full sm:w-auto px-6 py-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all whitespace-nowrap ${
                  hasValidNumbers && !isSaving
                    ? isLight
                      ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-violet-600/20 cursor-pointer'
                      : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-violet-500/25 cursor-pointer'
                    : 'bg-zinc-700 text-zinc-400 opacity-60 cursor-not-allowed'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Award className="w-4 h-4" />
                )}
                <span>
                  {hasValidNumbers
                    ? `Save Score & Claim +${previewRp} RP`
                    : 'Save Final Score to Database'}
                </span>
              </button>
            </div>
          </form>
        </SwipeableModalCard>
      </div>,
          document.body
        )}
      </>
    );
  }

  const modalPortal = (() => {
    // Phase 2: Post-Save Completion Summary Modal
    if (lastMonarchSummary) {
      return createPortal(
        <div
          style={{ zIndex: 100000 }}
          className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-overlay-fade"
        >
          <div className="fixed inset-0" onClick={clearLastMonarchSummary} />
          <SwipeableModalCard
            onClose={clearLastMonarchSummary}
            isLight={isLight}
            className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-5 z-10 animate-scaleIn ${
              isLight
                ? 'bg-[#fdfbf7] border-violet-300 text-[#28231d]'
                : 'bg-zinc-950 border-violet-500/45 text-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="inline-flex items-center gap-1.5 text-emerald-400 font-mono text-[11px] font-bold uppercase tracking-wider">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Monarch&apos;s Domain Saved</span>
                </div>
                <h2 className="text-xl font-black tracking-tight break-words">
                  {lastMonarchSummary.title}
                </h2>
                <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {lastMonarchSummary.examType} &middot; {lastMonarchSummary.area}
                </p>
              </div>
              <button
                type="button"
                onClick={clearLastMonarchSummary}
                className={`p-2 rounded-xl cursor-pointer ${
                  isLight ? 'text-zinc-500 hover:text-zinc-900' : 'text-zinc-400 hover:text-white'
                }`}
                aria-label="Close Monarch's Domain summary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 font-mono text-center">
              <div
                className={`p-3 rounded-2xl border ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <div className="text-[10px] uppercase opacity-65">Score</div>
                <div className="text-lg font-black tabular-nums">
                  {lastMonarchSummary.correctItems}/{lastMonarchSummary.totalItems}
                </div>
                <div className="text-[11px] font-bold text-emerald-400 tabular-nums">
                  {lastMonarchSummary.percentage.toFixed(1)}%
                </div>
              </div>
              <div
                className={`p-3 rounded-2xl border ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <div className="text-[10px] uppercase opacity-65">Time</div>
                <div className="text-lg font-black tabular-nums text-sky-400">
                  {lastMonarchSummary.sittingLoggedHours.toFixed(2)}h
                </div>
                <div className="text-[11px] opacity-65">Logged</div>
              </div>
              <div
                className={`p-3 rounded-2xl border ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <div className="text-[10px] uppercase opacity-65">Ascension</div>
                <div className="text-lg font-black tabular-nums text-amber-500">
                  +{lastMonarchSummary.rpAwarded}
                </div>
                <div className="text-[11px] opacity-65">RP Earned</div>
              </div>
            </div>

            {lastMonarchSummary.rankUp && lastMonarchSummary.newRankShortLabel && (
              <div className="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/15 font-mono text-xs text-center flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Hunter Rank Upgraded to <strong>{lastMonarchSummary.newRankShortLabel}</strong>!
                </span>
              </div>
            )}

            <div>{renderDatabaseStatusLabel()}</div>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-2 font-mono text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  clearLastMonarchSummary();
                  setView('reports');
                }}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl border font-bold cursor-pointer ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                }`}
              >
                Open Gradebook
              </button>
              <button
                type="button"
                onClick={() => {
                  clearLastMonarchSummary();
                  setView('ascension');
                }}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl border font-bold cursor-pointer ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                }`}
              >
                Ascension
              </button>
              <button
                type="button"
                onClick={clearLastMonarchSummary}
                className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-black cursor-pointer transition-all ${
                  isLight
                    ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
                    : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25'
                }`}
              >
                Done
              </button>
            </div>
          </SwipeableModalCard>
        </div>,
        document.body
      );
    }

    return null;
  })();

  return (
    <>
      <ManaOverloadEffect isLight={isLight} reducedMotion={reducedMotion} />
      {modalPortal}
    </>
  );
};
