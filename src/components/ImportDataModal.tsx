import React from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import {
  Download,
  UploadCloud,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Database,
  History,
  HardHat,
  Flame,
  Award,
  BookOpen,
  Calendar,
  X,
  FileCheck2,
  RefreshCw,
} from 'lucide-react';
import { isLightTheme, isNightTheme, PERSONALITY_THEMES } from '../themes/themeConfig';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';

export const ImportDataModal: React.FC = () => {
  const {
    pendingDataImport,
    resolveDataImport,
    cancelDataImport,
    activeThemeId,
    isSyncDataPending,
  } = useApp();

  useModalDismiss(Boolean(isSyncDataPending && pendingDataImport), cancelDataImport);

  if (!isSyncDataPending || !pendingDataImport) return null;

  const isLight = isLightTheme(activeThemeId);
  const isNight = isNightTheme(activeThemeId);
  const themeDef = PERSONALITY_THEMES[activeThemeId];

  const { googleUser, mode, localStats, cloudStats, unmergedItemsCount } = pendingDataImport;
  const isNewAccount = mode === 'new-account-import';

  const modalContent = (
    <div
      style={{ zIndex: 100000 }}
      className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-overlay-fade"
    >
      <div
        className="fixed inset-0 cursor-pointer"
        onClick={() => cancelDataImport()}
        aria-label="Backdrop"
      />

      <SwipeableModalCard
        onClose={() => cancelDataImport()}
        isLight={isLight}
        className={`relative w-full max-w-lg rounded-3xl border shadow-2xl p-6 sm:p-8 space-y-6 z-10 transition-colors animate-scaleIn max-h-[92vh] overflow-y-auto ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : isNight
            ? 'bg-zinc-950 border-zinc-900 text-white'
            : 'bg-zinc-900 border-zinc-800 text-white'
        }`}
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800/60">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0 shadow-inner">
              {isNewAccount ? (
                <UploadCloud className="w-6 h-6 stroke-[2.5]" />
              ) : (
                <RefreshCw className="w-6 h-6 stroke-[2.5]" />
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-mono uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                  Data Protection
                </span>
              </div>
              <h2 className="font-extrabold text-lg sm:text-xl tracking-tight font-mono mt-1">
                {isNewAccount ? 'Import Local Study History?' : 'Merge Local Study History?'}
              </h2>
              <p className={`text-xs font-mono mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Firebase Profile: <span className="text-amber-500 font-bold">{googleUser.email || googleUser.displayName || 'Google Account'}</span>
              </p>
            </div>
          </div>

          <button
            onClick={() => cancelDataImport()}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isLight ? 'hover:bg-[#ded7c8]/60 text-[#6e6558]' : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative Explanation */}
        <div
          className={`p-4 rounded-2xl border text-xs font-mono leading-relaxed space-y-2 ${
            isLight
              ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#4a4237]'
              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
          }`}
        >
          <div className="flex items-center space-x-2 text-amber-500 font-bold text-xs">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {isNewAccount
                ? 'Local Device Study History Detected'
                : 'Merge with Authenticated Profile'}
            </span>
          </div>
          <p>
            {isNewAccount ? (
              <>
                We detected existing local study history on this device. Would you like to <strong>merge this local study history with your newly authenticated Firebase profile</strong> so your study logs, streak, exams, and calendar synchronize seamlessly across all your devices?
              </>
            ) : (
              <>
                You have <strong>{unmergedItemsCount ?? 'new'}</strong> local study logs or mock exam scores recorded on this device. Would you like to merge your local study history with your newly authenticated Firebase profile in the cloud?
              </>
            )}
          </p>
        </div>

        {/* Side-by-Side or Detailed Comparison Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-amber-500 uppercase tracking-wider px-1">
            <span>Device Data Summary</span>
            <span className="text-[11px] text-zinc-400 lowercase font-normal">ready to import</span>
          </div>

          <div
            className={`grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-4 rounded-2xl border ${
              isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950/60 border-zinc-800'
            }`}
          >
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <div className="flex items-center space-x-1.5 text-amber-500 text-[10px] font-mono font-bold uppercase">
                <HardHat className="w-3.5 h-3.5" />
                <span>Study Hours</span>
              </div>
              <div className="text-lg font-black font-mono text-amber-500 mt-1">
                {localStats.hours.toFixed(1)}h
              </div>
              <div className="text-[10px] font-mono opacity-70">
                {localStats.sessionsCount} sessions
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20">
              <div className="flex items-center space-x-1.5 text-orange-500 text-[10px] font-mono font-bold uppercase">
                <Award className="w-3.5 h-3.5" />
                <span>Exams</span>
              </div>
              <div className="text-lg font-black font-mono text-orange-500 mt-1">
                {localStats.scoresCount}
              </div>
              <div className="text-[10px] font-mono opacity-70">mock scores</div>
            </div>

            <div className="p-2.5 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
              <div className="flex items-center space-x-1.5 text-yellow-500 text-[10px] font-mono font-bold uppercase">
                <Flame className="w-3.5 h-3.5" />
                <span>Streak</span>
              </div>
              <div className="text-lg font-black font-mono text-yellow-500 mt-1">
                {localStats.streakDays}d
              </div>
              <div className="text-[10px] font-mono opacity-70">streak count</div>
            </div>

            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-center space-x-1.5 text-blue-500 text-[10px] font-mono font-bold uppercase">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Ledger</span>
              </div>
              <div className="text-lg font-black font-mono text-blue-500 mt-1">
                {localStats.ledgerCount}
              </div>
              <div className="text-[10px] font-mono opacity-70">mistake notes</div>
            </div>

            <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 col-span-2 sm:col-span-2">
              <div className="flex items-center space-x-1.5 text-purple-400 text-[10px] font-mono font-bold uppercase">
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar & Reminders</span>
              </div>
              <div className="text-lg font-black font-mono text-purple-400 mt-1">
                {localStats.eventsCount} Events
              </div>
              <div className="text-[10px] font-mono opacity-70">custom dates & shift alarms</div>
            </div>
          </div>
        </div>

        {/* Existing Cloud Account Comparison if merging */}
        {!isNewAccount && cloudStats && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-mono space-y-1.5 ${
              isLight
                ? 'bg-[#f5f0e6]/70 border-[#ded7c8] text-[#554b3e]'
                : 'bg-zinc-950/40 border-zinc-800/80 text-zinc-400'
            }`}
          >
            <div className="font-bold text-[11px] uppercase tracking-wider text-zinc-400 flex items-center space-x-1.5">
              <Database className="w-3.5 h-3.5" />
              <span>Existing Cloud Account Records</span>
            </div>
            <div className="text-[11px]">
              • Currently saved: <strong>{cloudStats.hours.toFixed(1)} hrs</strong> across{' '}
              <strong>{cloudStats.sessionsCount} sessions</strong>,{' '}
              <strong>{cloudStats.scoresCount} exams</strong>, and{' '}
              <strong>{cloudStats.streakDays}-day streak</strong>.
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3 pt-2">
          {/* Primary Action: Import / Merge */}
          <button
            type="button"
            onClick={() => resolveDataImport(isNewAccount ? 'import-fresh' : 'merge')}
            className={`w-full py-4 px-5 rounded-2xl text-black font-mono font-black text-sm flex items-center justify-center space-x-3 transition-all cursor-pointer shadow-lg shadow-amber-500/20 active:scale-[0.99] ${
              isLight
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500'
            }`}
          >
            <Download className="w-5 h-5" />
            <span>
              {isNewAccount
                ? 'Merge Local Study History & Cloud Profile (Recommended)'
                : 'Merge Local Study History & Cloud Profile (Recommended)'}
            </span>
          </button>

          {/* Secondary Action: Keep Cloud or Start Fresh */}
          {!isNewAccount ? (
            <button
              type="button"
              onClick={() => resolveDataImport('use-cloud')}
              className={`w-full py-3.5 px-4 rounded-2xl border font-mono font-semibold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-stone-100'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900'
              }`}
            >
              <FileCheck2 className="w-4 h-4 text-zinc-400" />
              <span>Use Account Cloud Data Only (Discard Device Changes)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => resolveDataImport('start-clean')}
              className={`w-full py-3.5 px-4 rounded-2xl border font-mono font-semibold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-stone-100'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900'
              }`}
            >
              <History className="w-4 h-4 text-zinc-400" />
              <span>Start Fresh Account (Clean 0-hour profile)</span>
            </button>
          )}

          {/* Overwrite option if user strictly wants local to replace cloud */}
          {!isNewAccount && (
            <button
              type="button"
              onClick={() => resolveDataImport('overwrite-cloud')}
              className={`w-full py-2.5 px-4 rounded-xl border text-[11px] font-mono transition-colors text-zinc-400 hover:text-zinc-200 cursor-pointer ${
                isLight ? 'border-[#ded7c8]/80 hover:bg-[#ded7c8]/40' : 'border-zinc-800/60 hover:bg-zinc-800'
              }`}
            >
              Overwrite Cloud with Device Data
            </button>
          )}
        </div>

        {/* Footer Guarantee */}
        <div className="flex items-center justify-center space-x-2 text-[10px] font-mono text-zinc-500 pt-2 border-t border-zinc-800/40">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>CELE Grind Tracker safeguards your study history and offline progress.</span>
        </div>
      </SwipeableModalCard>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
