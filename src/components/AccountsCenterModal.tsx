import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import {
  Shield,
  User,
  LogOut,
  Sparkles,
  CheckCircle2,
  X,
  AlertCircle,
  AlertTriangle,
  Trash2,
  HelpCircle,
  Download,
  UploadCloud,
  RefreshCw,
  FolderSync,
} from 'lucide-react';

import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';

export const AccountsCenterModal: React.FC = () => {
  const {
    isAccountsCenterOpen,
    setIsAccountsCenterOpen,
    authUser,
    loginWithGoogle,
    loginAsGuest,
    logout,
    clearAllDeviceData,
    userProfile,
    activeThemeId,
    studyLogs,
    examScores,
    streak,
    importLocalDataToCurrentAccount,
    exportAccountBackup,
    importAccountBackup,
    isCloudSyncing,
    syncStatus,
    offlineQueueCount,
    lastSyncError,
    isSyncRetryPaused,
    retryOfflineQueue,
    syncNowWithFirestore,
  } = useApp();

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useModalDismiss(isAccountsCenterOpen, () => setIsAccountsCenterOpen(false));

  if (!isAccountsCenterOpen) return null;

  const isLight = isLightTheme(activeThemeId);
  const isGoogleUser = authUser && !authUser.isAnonymous;

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      await loginWithGoogle();
      setIsAccountsCenterOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google sign-in could not be completed.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      await loginAsGuest();
      setIsAccountsCenterOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Guest mode could not be activated.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      await logout();
      setIsAccountsCenterOpen(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign out failed.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const modalContent = (
    <div
      style={{ zIndex: 99999 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-overlay-fade"
    >
      <div
        className="fixed inset-0 cursor-pointer"
        onClick={() => setIsAccountsCenterOpen(false)}
      />

      <SwipeableModalCard
        onClose={() => setIsAccountsCenterOpen(false)}
        isLight={isLight}
        className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-6 z-10 transition-colors max-h-[92vh] overflow-y-auto overflow-x-hidden ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-zinc-950 border-zinc-800 text-white'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800/60">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-lg tracking-tight font-mono">Accounts Center</h2>
              <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Authentication & Data Sync
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsAccountsCenterOpen(false)}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isLight ? 'hover:bg-[#ded7c8]/60 text-[#6e6558]' : 'hover:bg-zinc-800 text-zinc-400'
            }`}
            aria-label="Close Accounts Center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-start space-x-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Current User Card */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            isLight
              ? 'bg-[#f5f0e6] border-[#ded7c8]'
              : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          <div className="flex items-center space-x-3.5">
            {isGoogleUser && authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt={authUser.displayName || 'Google Account'}
                className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-500/60 shadow-md"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-black flex items-center justify-center font-black text-lg shadow-md">
                <User className="w-6 h-6 stroke-[2.5]" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm truncate font-mono">
                  {isGoogleUser
                    ? authUser?.displayName || 'Google User'
                    : 'Guest Reviewee'}
                </span>
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isGoogleUser
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                  }`}
                >
                  {isGoogleUser ? 'Google Sync' : 'Guest Mode'}
                </span>
              </div>
              <p className={`text-xs truncate font-mono mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                {isGoogleUser
                  ? authUser?.email
                  : 'Data stored locally on this device'}
              </p>
            </div>
          </div>
        </div>

        {/* Account Actions */}
        <div className="space-y-3">
          {/* Continue with Google */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className={`w-full py-3.5 px-4 rounded-2xl border font-mono font-bold text-sm flex items-center justify-center space-x-3 transition-all cursor-pointer shadow-md active:scale-[0.99] ${
              isGoogleUser
                ? isLight
                  ? 'bg-[#ded7c8]/50 border-amber-600/30 text-amber-900 hover:bg-[#ded7c8]'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700'
                : 'bg-white hover:bg-zinc-100 text-zinc-900 border-zinc-200 shadow-amber-500/10'
            }`}
          >
            {/* Google colored SVG Icon */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.97 0 12s.45 3.83 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>{isGoogleUser ? 'Switch Google Account' : 'Continue with Google'}</span>
          </button>

          {/* Continue as Guest */}
          <button
            type="button"
            onClick={handleGuestLogin}
            disabled={isLoading || (!isGoogleUser && !!authUser)}
            className={`w-full py-3.5 px-4 rounded-2xl border font-mono font-bold text-sm flex items-center justify-center space-x-2.5 transition-all cursor-pointer ${
              !isGoogleUser
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-500 shadow-sm'
                : isLight
                ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] hover:bg-[#ede7db]'
                : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900'
            }`}
          >
            <User className="w-4 h-4 text-amber-500" />
            <span>Continue as Guest</span>
            {!isGoogleUser && (
              <span className="text-[10px] ml-1 bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-mono">
                Current
              </span>
            )}
          </button>

          {/* Sign Out Button (if logged in) */}
          {authUser && (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isLoading}
              className={`w-full py-3 px-4 rounded-2xl border font-mono font-semibold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                isLight
                  ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-rose-900/50 bg-rose-950/30 text-rose-400 hover:bg-rose-950/60'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>

        {/* Device Data & Sync Controls */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isLight
              ? 'bg-[#f5f0e6]/70 border-[#ded7c8]'
              : 'bg-zinc-950/60 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FolderSync className="w-4 h-4 text-amber-500" />
              <span className="font-mono font-bold text-xs uppercase tracking-wide">
                Device Data & Sync
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-400">
              {studyLogs.length} logs &bull; {examScores.length} exams &bull; {streak.currentStreak}d 🔥
            </span>
          </div>

          <div className="space-y-2 pt-1">
            {isGoogleUser && (() => {
              const lowerSyncError = (lastSyncError || '').toLowerCase();
              const isQuotaError =
                syncStatus === 'error' &&
                (lowerSyncError.includes('resource-exhausted') || lowerSyncError.includes('quota'));

              return (
              <div
                className={`p-3 rounded-xl border flex items-start justify-between gap-2.5 text-xs font-mono ${
                  syncStatus === 'offline' || syncStatus === 'error'
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    : isLight
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900'
                    : 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <div className="flex items-start space-x-2 min-w-0 flex-1">
                  <div
                    className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${
                      isCloudSyncing
                        ? 'bg-amber-400 animate-ping'
                        : syncStatus === 'offline' || syncStatus === 'error'
                        ? 'bg-rose-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="font-bold block">
                      {isCloudSyncing
                        ? 'Syncing to Google Cloud...'
                        : syncStatus === 'error'
                        ? isQuotaError
                          ? offlineQueueCount > 0
                            ? `Quota Exceeded (${offlineQueueCount} queued)`
                            : 'Quota Exceeded (resource-exhausted)'
                          : offlineQueueCount > 0
                          ? isSyncRetryPaused
                            ? `Sync Paused (${offlineQueueCount} queued)`
                            : `Sync Error (${offlineQueueCount} queued)`
                          : 'Sync Error'
                        : syncStatus === 'offline'
                        ? offlineQueueCount > 0
                          ? `Offline (${offlineQueueCount} queued)`
                          : 'Offline — Local Cache Active'
                        : 'Google Cloud Firestore'}
                    </span>
                    <span className="text-[10px] opacity-85 block leading-relaxed mt-0.5 break-words">
                      {syncStatus === 'offline' || syncStatus === 'error'
                        ? lastSyncError
                          ? isQuotaError
                            ? `${lastSyncError} Local progress remains saved on this device.`
                            : `${lastSyncError}${
                                isSyncRetryPaused && !lastSyncError.includes('Retry Queue')
                                  ? ' Tap Retry Queue to try again.'
                                  : ''
                              }`
                          : isSyncRetryPaused
                          ? 'Auto-retry paused — tap Retry Queue to try again.'
                          : offlineQueueCount > 0
                          ? 'Auto-retrying with backoff once connection is restored'
                          : 'Operating on local storage cache.'
                        : offlineQueueCount > 0
                        ? 'Auto-retrying queued changes with backoff...'
                        : 'Cross-device sync active for this account'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => (offlineQueueCount > 0 ? retryOfflineQueue() : syncNowWithFirestore())}
                  disabled={isCloudSyncing}
                  className={`px-3 py-1.5 rounded-lg border font-mono font-bold text-xs flex items-center space-x-1.5 transition-all cursor-pointer shrink-0 ${
                    isLight
                      ? 'bg-white border-emerald-600/30 text-emerald-800 hover:bg-emerald-50'
                      : 'bg-emerald-900/40 border-emerald-600/50 text-emerald-200 hover:bg-emerald-900/60'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin' : ''}`} />
                  <span>{isCloudSyncing ? 'Syncing...' : offlineQueueCount > 0 ? 'Retry Queue' : 'Sync Now'}</span>
                </button>
              </div>
              );
            })()}

            {isGoogleUser && (
              <button
                type="button"
                onClick={importLocalDataToCurrentAccount}
                className={`w-full py-2.5 px-3 rounded-xl border font-mono font-bold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                  isLight
                    ? 'bg-amber-500/10 border-amber-600/30 text-amber-800 hover:bg-amber-500/20'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                }`}
              >
                <UploadCloud className="w-4 h-4 text-amber-500" />
                <span>Save Device Data to This Google Account</span>
              </button>
            )}

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={exportAccountBackup}
                className={`flex-1 py-2 px-3 rounded-xl border font-mono font-semibold text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-stone-50'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Download className="w-3.5 h-3.5 text-amber-500" />
                <span>Export Backup</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 py-2 px-3 rounded-xl border font-mono font-semibold text-xs flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-stone-50'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
                <span>Restore Backup</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const content = ev.target?.result as string;
                    if (content) {
                      importAccountBackup(content);
                    }
                  };
                  reader.readAsText(file);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </div>

        {/* Clear Data Section */}
        <div className="pt-2 border-t border-zinc-800/60">
          {!showConfirmClear ? (
            <button
              type="button"
              onClick={() => setShowConfirmClear(true)}
              className={`w-full py-3 px-4 rounded-2xl border font-mono font-bold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                isLight
                  ? 'border-rose-200 bg-rose-50/80 text-rose-700 hover:bg-rose-100 hover:border-rose-300'
                  : 'border-rose-900/40 bg-rose-950/20 text-rose-400 hover:bg-rose-950/40 hover:border-rose-800/50'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Clear Data</span>
            </button>
          ) : (
            <div
              className={`p-4 rounded-2xl border space-y-3 animate-in fade-in duration-200 ${
                isLight
                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                  : 'bg-rose-950/30 border-rose-800/60 text-rose-200'
              }`}
            >
              <div className="flex items-start space-x-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-mono font-bold text-xs text-rose-500 uppercase tracking-wide">
                    Warning: Delete All Device Data?
                  </h4>
                  <p className="text-[11px] font-mono mt-1 leading-relaxed opacity-90">
                    This will permanently erase all study logs, Gradebook exam scores, Ascension rank progress, counters, and calendar entries on this device. This action cannot be undone.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setShowConfirmClear(false)}
                  className={`flex-1 py-2 px-3 rounded-xl border font-semibold transition-all cursor-pointer ${
                    isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-zinc-50'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAllDeviceData();
                    setShowConfirmClear(false);
                    setIsAccountsCenterOpen(false);
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 font-bold transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-rose-600/30 cursor-pointer ${
                    isLight ? 'text-[#fdfbf7]' : 'text-white'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Yes, Delete All</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* App Tag */}
        <div className="text-center text-[10px] font-mono text-zinc-500 pt-1">
          CELE Grind Tracker
        </div>
      </SwipeableModalCard>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
