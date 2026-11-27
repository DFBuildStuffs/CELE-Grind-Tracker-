import React, { useState, useEffect } from 'react';
import { useApp, AppView } from '../context/AppContext';
import {
  Edit3,
  Moon,
  Sun,
  Sparkles,
  Bell,
  BellRing,
  Volume2,
  Menu,
  X,
  ChevronRight,
  Shield,
  VolumeX,
  Cloud,
  CloudOff,
  RefreshCw,
  ExternalLink,
  Palette,
} from 'lucide-react';
import { NotificationService } from '../services/notificationService';
import {
  isLightTheme,
  isNightTheme,
  isSoloLevelingTheme,
  ORIGINAL_THEMES,
  PERSONALITY_THEMES,
  RETRO_GAMING_THEMES,
  SOLO_LEVELING_THEMES,
} from '../themes/themeConfig';
import { presenceService } from '../services/presenceService';
import { AppLogo } from './AppLogo';
import { ThemeIcon } from './ThemeIconPack';

interface NavbarProps {
  onOpenEditProfile?: () => void;
  onOpenReminders?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenEditProfile,
  onOpenReminders,
}) => {
  const {
    view,
    setView,
    userProfile,
    activeThemeId,
    toggleTheme,
    applyTheme,
    playSoundEvent,
    triggerHaptic,
    streak,
    currentSession,
    playingSounds,
    isRadioPlaying,
    isAmbientShuffle,
    soundSettings,
    updateSoundSettings,
    setIsSoundDrawerOpen,
    unreadNotificationCount,
    setIsNotificationCenterOpen,
    isNavigationDrawerOpen,
    setIsNavigationDrawerOpen,
    showToast,
    authUser,
    setIsAccountsCenterOpen,
    isCloudSyncing,
    syncStatus,
    lastSyncedTime,
    offlineQueueCount,
    lastSyncError,
    isSyncRetryPaused,
    retryOfflineQueue,
    syncNowWithFirestore,
    ascensionMetrics,
    isGateTimerRunning,
  } = useApp();

  const menuOpen = isNavigationDrawerOpen;
  const setMenuOpen = setIsNavigationDrawerOpen;

  // Prevent background scroll and homepage bleed-through when drawer is open
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [menuOpen]);

  const [onlineExamineesCount, setOnlineExamineesCount] = useState<number>(0);

  useEffect(() => {
    const unsub = presenceService.subscribeToActiveUsers(authUser, (users) => {
      const count = users.filter((u) => u.isOnline).length;
      setOnlineExamineesCount(count);
    });
    return () => unsub();
  }, [authUser]);

  const [notifPerm, setNotifPerm] = useState<NotificationPermission>(
    NotificationService.getPermissionStatus()
  );

  const anySoundPlaying =
    Object.values(playingSounds).some(Boolean) || isRadioPlaying || isAmbientShuffle;

  const activeThemeDef = PERSONALITY_THEMES[activeThemeId];
  const isSoloActive = isSoloLevelingTheme(activeThemeId);

  const handleRequestNotif = async () => {
    const granted = await NotificationService.requestPermission();
    setNotifPerm(NotificationService.getPermissionStatus());
    if (granted) {
      showToast('🔔 Push notifications enabled! You will receive study reminders.');
      NotificationService.sendPushNotification('🎉 Notifications Activated!', {
        body: `Engr. ${userProfile.name || 'Future Engineer'}, we will keep you on track for the CELE boards!`,
      });
    } else {
      showToast('Notifications are blocked or not allowed by your browser.');
    }
  };

  const navSections: Array<{
    id: AppView;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    color: string;
    tag?: string;
  }> = [
    {
      id: 'home',
      label: 'Home Dashboard',
      subtitle: 'Review targets, daily shifts & countdown',
      icon: <ThemeIcon slot="home" themeId={activeThemeId} className="w-5 h-5 text-amber-500" />,
      color: 'amber',
    },
    {
      id: 'timer',
      label: 'General Study Timer',
      subtitle: 'Custom Pomodoro cadences & continuous focus shifts',
      icon: <ThemeIcon slot="timer" themeId={activeThemeId} className="w-5 h-5 text-orange-500" />,
      color: 'orange',
      tag: currentSession.isActive && currentSession.type === 'study' ? 'ACTIVE' : undefined,
    },
    {
      id: 'ascension-gate',
      label: 'Ascension Gate',
      subtitle: 'PDF Gate Keys vault, auto-scan & split-pane Scantron',
      icon: <ThemeIcon slot="gate" themeId={activeThemeId} className="w-5 h-5 text-amber-500" />,
      color: 'amber',
      tag: isGateTimerRunning ? 'GATE ACTIVE' : 'PDF EXAM',
    },
    {
      id: 'ascension',
      label: 'Ascension',
      subtitle: 'Hunter ranks, 211 CELE quests & mastery rewards',
      icon: <ThemeIcon slot="ascension" themeId={activeThemeId} className="w-5 h-5 text-amber-400" />,
      color: 'amber',
      tag: `${ascensionMetrics.effectiveRank.shortLabel} • ${ascensionMetrics.totalRp.toLocaleString()} RP`,
    },
    {
      id: 'calendar',
      label: 'Study Calendar',
      subtitle: 'Save mock boards, lecture dates & deadlines',
      icon: <ThemeIcon slot="calendar" themeId={activeThemeId} className="w-5 h-5 text-amber-400" />,
      color: 'amber',
      tag: 'NEW',
    },
    {
      id: 'sounds',
      label: 'Grind Radio',
      subtitle: 'Study playlists & ambient soundscapes',
      icon: <ThemeIcon slot="radio" themeId={activeThemeId} className="w-5 h-5 text-amber-500" />,
      color: 'yellow',
      tag: anySoundPlaying ? 'LIVE' : undefined,
    },
    {
      id: 'themes',
      label: 'Themes & HUD Pack',
      subtitle: 'Icon packs, sound cues, haptics & UHD effects',
      icon: <ThemeIcon slot="themes" themeId={activeThemeId} className="w-5 h-5 text-amber-500" />,
      color: 'amber',
      tag: activeThemeDef.badge,
    },
    {
      id: 'board-hub',
      label: 'Board Hub',
      subtitle: 'Reviewer lobby & live examinees list',
      icon: <ThemeIcon slot="hub" themeId={activeThemeId} className="w-5 h-5 text-amber-500" />,
      color: 'amber',
      tag: onlineExamineesCount > 0 ? `${onlineExamineesCount} Online` : 'LIVE',
    },
    {
      id: 'dashboard',
      label: 'Analytics & Streaks',
      subtitle: '200-day streak milestones & study distribution',
      icon: <ThemeIcon slot="dashboard" themeId={activeThemeId} className="w-5 h-5 text-yellow-400" />,
      color: 'yellow',
      tag: `${streak.currentStreak}d 🔥`,
    },
    {
      id: 'reports',
      label: 'Gradebook',
      subtitle: 'Exam scores, ratings & subject readiness',
      icon: <ThemeIcon slot="reports" themeId={activeThemeId} className="w-5 h-5 text-amber-500" />,
      color: 'amber',
    },
    {
      id: 'ledger',
      label: 'Problem Ledger',
      subtitle: 'Track difficult exam questions and error logs',
      icon: <ThemeIcon slot="ledger" themeId={activeThemeId} className="w-5 h-5 text-orange-500" />,
      color: 'orange',
    },
    {
      id: 'calculator',
      label: 'CELE Calculator',
      subtitle: 'PRC GWA simulator, target solver & mix batching',
      icon: <ThemeIcon slot="calculator" themeId={activeThemeId} className="w-5 h-5 text-orange-400" />,
      color: 'orange',
    },
    {
      id: 'food-for-soul',
      label: 'Food for the Soul',
      subtitle: '120 Biblical verses for engineering reviewees',
      icon: <ThemeIcon slot="soul" themeId={activeThemeId} className="w-5 h-5 text-rose-400" />,
      color: 'rose',
      tag: '120 Verses',
    },
  ];

  const formatTimerShort = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentSection = navSections.find((s) => s.id === view);

  const isLight = isLightTheme(activeThemeId);
  const isNight = isNightTheme(activeThemeId);

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors ${
          isLight
            ? 'border-[#ded7c8] bg-[#f7f4ed]/95 text-[#28231d] shadow-sm'
            : isNight
            ? 'border-zinc-900 bg-black/95 text-white'
            : 'border-zinc-800 bg-[#0e0e12]/95 text-zinc-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 min-w-0 h-16">
          {/* Left: Hamburger Button & App Identity */}
          <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
            {/* Hamburger Button that holds all sections */}
            <button
              onClick={() => {
                triggerHaptic('tap');
                setMenuOpen(true);
              }}
              className={`shrink-0 flex items-center justify-center p-2.5 rounded-2xl border transition-all shadow-md group cursor-pointer ${
                isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] hover:border-amber-600 text-[#28231d]'
                  : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/60 text-white hover:text-amber-400'
              }`}
              title="Open Navigation Menu"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5 text-amber-500 group-hover:scale-110 transition-transform" />
            </button>

            {/* Brand identity */}
            <div
              onClick={() => {
                playSoundEvent('button_click');
                setView('home');
              }}
              className="flex items-center space-x-2 sm:space-x-2.5 cursor-pointer group min-w-0"
            >
              <AppLogo className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform" />
              <div className="min-w-0">
                <span className={`font-extrabold text-xs sm:text-sm lg:text-base tracking-tight font-mono truncate block ${
                  isLight ? 'text-[#28231d]' : 'text-white'
                }`}>
                  CELE GRIND TRACKER
                </span>
              </div>
            </div>
          </div>

          {/* Right Status Controls */}
          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {/* Active Background Timer Pill */}
            {currentSession.isActive && (
              <button
                onClick={() => setView('timer')}
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-600 dark:text-orange-400 hover:bg-orange-500/25 transition-all text-xs font-mono font-bold animate-pulse cursor-pointer"
                title="Timer active in background. Click to view."
              >
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span>{formatTimerShort(currentSession.remainingSeconds)}</span>
              </button>
            )}

            {/* Push Reminders & Notification Center Bell */}
            <button
              id="open-notifications-bell-btn"
              onClick={() => setIsNotificationCenterOpen(true)}
              className={`relative p-2 rounded-xl border transition-all cursor-pointer ${
                unreadNotificationCount > 0
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-500 hover:bg-amber-500/30'
                  : notifPerm === 'granted'
                  ? isLight
                    ? 'bg-[#fdfbf7] border-[#ded7c8] text-amber-700 hover:bg-[#eee8dc]'
                    : 'bg-zinc-900 border-zinc-800 text-amber-400 hover:bg-zinc-800'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
              }`}
              title={`CELE Push Notifications & Inbox (${unreadNotificationCount} unread)`}
              aria-label="Push Notifications and Inbox"
            >
              {unreadNotificationCount > 0 ? (
                <BellRing className="w-4 h-4 animate-bounce" />
              ) : notifPerm === 'granted' ? (
                <BellRing className="w-4 h-4" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-black text-[10px] font-extrabold flex items-center justify-center shadow-md">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
            </button>

            {/* Real-time Sync Connectivity Status Indicator */}
            {authUser && !authUser.isAnonymous && (() => {
              const lowerErr = (lastSyncError || '').toLowerCase();
              const isQuotaErr =
                syncStatus === 'error' &&
                (lowerErr.includes('resource-exhausted') || lowerErr.includes('quota'));

              return (
              <button
                type="button"
                id="navbar-sync-status-indicator"
                onClick={() => (offlineQueueCount > 0 ? retryOfflineQueue() : syncNowWithFirestore())}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border transition-all text-xs font-mono font-bold cursor-pointer group shadow-xs ${
                  syncStatus === 'syncing' || isCloudSyncing
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 animate-pulse'
                    : syncStatus === 'offline' || syncStatus === 'error'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : isLight
                    ? 'bg-emerald-500/10 border-emerald-600/30 text-emerald-800 hover:bg-emerald-500/20'
                    : 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/40'
                }`}
                title={
                  syncStatus === 'syncing' || isCloudSyncing
                    ? 'Syncing changes with Cloud Firestore across all devices...'
                    : syncStatus === 'error'
                    ? `${lastSyncError || 'Cloud sync error'} — click to retry`
                    : syncStatus === 'offline'
                    ? offlineQueueCount > 0
                      ? `${lastSyncError || `Offline: ${offlineQueueCount} queued sync item${offlineQueueCount === 1 ? '' : 's'} waiting to retry automatically.`} Click to retry now.`
                      : 'Offline: Operating on local storage cache. Click to reconnect.'
                    : `✓ Cloud Synced ${lastSyncedTime ? `(${new Date(lastSyncedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})` : ''} • Click to force real-time sync`
                }
                aria-label="Cloud Sync Connectivity Status"
              >
                {syncStatus === 'syncing' || isCloudSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                ) : syncStatus === 'offline' || syncStatus === 'error' ? (
                  <CloudOff className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                )}
                <span className="hidden sm:inline text-[10px] uppercase tracking-wider">
                  {syncStatus === 'syncing' || isCloudSyncing
                    ? 'Syncing...'
                    : syncStatus === 'error'
                    ? isQuotaErr
                      ? offlineQueueCount > 0
                        ? `Quota (${offlineQueueCount})`
                        : 'Quota Error'
                      : offlineQueueCount > 0
                      ? isSyncRetryPaused
                        ? `Paused (${offlineQueueCount})`
                        : `Error (${offlineQueueCount})`
                      : 'Sync Error'
                    : syncStatus === 'offline'
                    ? offlineQueueCount > 0
                      ? `Offline (${offlineQueueCount})`
                      : 'Offline'
                    : 'Synced'}
                </span>
              </button>
              );
            })()}

            {/* Accounts Center (Google / Guest login system in upper right) */}
            <button
              id="navbar-accounts-center-btn"
              onClick={() => setIsAccountsCenterOpen(true)}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer shadow-xs ${
                authUser && !authUser.isAnonymous
                  ? isLight
                    ? 'bg-amber-500/15 border-amber-600/40 text-amber-900 hover:bg-amber-500/25'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                  : isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] hover:border-amber-600 text-[#28231d]'
                  : 'bg-zinc-900 border-zinc-800 hover:border-amber-500/40 text-zinc-300 hover:text-amber-400'
              }`}
              title={
                isCloudSyncing
                  ? 'Saving progress to Google Cloud...'
                  : authUser && !authUser.isAnonymous
                  ? `Logged in as ${authUser.displayName || authUser.email} (Auto-sync active)`
                  : 'Accounts Center: Continue with Google or Guest Mode'
              }
              aria-label="Accounts Center"
            >
              {authUser && !authUser.isAnonymous && authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName || 'Google Account'}
                  className="w-4 h-4 rounded-full object-cover border border-amber-500/60"
                />
              ) : (
                <Shield className="w-3.5 h-3.5 text-amber-500" />
              )}
              <span className="text-[10px] font-mono font-bold hidden sm:inline">
                {authUser && !authUser.isAnonymous
                  ? authUser.displayName?.split(' ')[0] || 'Google'
                  : 'Account'}
              </span>
              {authUser && !authUser.isAnonymous && (
                <span className="flex items-center ml-0.5">
                  <Cloud
                    className={`w-3 h-3 ${
                      isCloudSyncing
                        ? 'text-amber-400 animate-spin'
                        : 'text-emerald-400 opacity-90'
                    }`}
                  />
                </span>
              )}
            </button>

            {/* Sound & Audio Mixer Drawer Quick Button */}
            <button
              type="button"
              id="navbar-sound-drawer-btn"
              onClick={() => setIsSoundDrawerOpen(true)}
              className={`relative p-2 rounded-xl border transition-all cursor-pointer ${
                soundSettings.isMuted
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-400 hover:bg-rose-500/25'
                  : anySoundPlaying
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-500 hover:bg-amber-500/30'
                  : isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-amber-400 hover:border-amber-500/40'
              }`}
              aria-label="Open Sound Drawer"
              title={
                soundSettings.isMuted
                  ? 'Sound Muted — Open Sound Drawer'
                  : anySoundPlaying
                  ? `Audio Playing (${Math.round(soundSettings.masterVolume * 100)}%) — Open Sound Drawer`
                  : 'Open Sound & Audio Mixer Drawer'
              }
            >
              {soundSettings.isMuted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className={`w-4 h-4 ${anySoundPlaying ? 'animate-pulse' : ''}`} />
              )}
              {!soundSettings.isMuted && anySoundPlaying && (
                <span
                  className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ${
                    isLight ? 'ring-[#f7f4ed]' : 'ring-zinc-950'
                  }`}
                />
              )}
            </button>

            {/* Light / Dark Mode Quick Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
                isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-amber-400 hover:border-amber-500/40'
              }`}
              aria-label="Toggle Light and Dark Mode"
              title={
                isLight
                  ? 'Switch back to Dark / Solo Leveling Theme'
                  : `Active: ${activeThemeDef.name} — Click to toggle Light Mode`
              }
            >
              {isLight ? (
                <Moon className="w-4 h-4 text-amber-600" />
              ) : isSoloActive ? (
                <Sparkles className="w-4 h-4 text-amber-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
              <span className="text-[10px] font-mono font-bold hidden sm:inline uppercase">
                {activeThemeDef.badge}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Hamburger Drawer / Modal (Houses all sections) */}
      {menuOpen && (
        <div
          style={{ zIndex: 99999 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-md flex justify-start animate-overlay-fade"
        >
          {/* Backdrop Click */}
          <div
            style={{ zIndex: 99998 }}
            className="absolute inset-0 cursor-pointer"
            onClick={() => setMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div
            style={{ zIndex: 100000 }}
            className={`relative w-full max-w-md h-full flex flex-col shadow-2xl overflow-y-auto overscroll-contain border-r animate-drawer-panel transition-colors ${
              isLight
                ? 'bg-[#f7f4ed] border-[#ded7c8] text-[#28231d]'
                : 'bg-[#0e0e12] border-zinc-800 text-zinc-100'
            }`}
          >
            {/* Drawer Header */}
            <div
              className={`p-5 border-b flex items-center justify-between sticky top-0 z-10 backdrop-blur transition-colors ${
                isLight
                  ? 'bg-[#f5f0e6]/95 border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950/80 border-zinc-800 text-white'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <AppLogo className="w-8 h-8 shrink-0 rounded-xl shadow-md" />
                <div>
                  <h2 className={`font-extrabold text-sm font-mono ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                    CELE SECTIONS MENU
                  </h2>
                  <p className={`text-[10px] ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                    Civil Engineering Licensure Tracker
                  </p>
                </div>
              </div>

              <button
                onClick={() => setMenuOpen(false)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  isLight ? 'text-[#6e6558] hover:text-[#28231d] hover:bg-[#eee8dc]' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Engineer Profile Chip */}
            <div className={`p-4 mx-4 mt-4 rounded-2xl border flex items-center justify-between ${
              isLight
                ? 'bg-[#fdfbf7] border-[#ded7c8]'
                : 'bg-zinc-900/90 border-zinc-800'
            }`}>
              <div>
                <span className={`text-[10px] font-mono uppercase font-bold block ${
                  isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                }`}>
                  Logged in as
                </span>
                <span className={`font-bold text-xs ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                  Engr. {userProfile.name || 'Future Engineer'}
                </span>
                <span className={`text-[11px] block font-mono ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                  {userProfile.goal}
                </span>
              </div>
              <div className="text-right">
                <span className={`text-[10px] font-mono block uppercase ${isLight ? 'text-[#8c8273]' : 'text-zinc-500'}`}>Streak</span>
                <span className={`font-black font-mono text-sm ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                  {streak.currentStreak} Days 🔥
                </span>
              </div>
            </div>

            {/* Profile & Reminder Quick Settings (Relocated from Home Hero) */}
            {(onOpenEditProfile || onOpenReminders) && (
              <div className="grid grid-cols-2 gap-2 mx-4 mt-2.5">
                {onOpenEditProfile && (
                  <button
                    type="button"
                    id="drawer-edit-target-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenEditProfile();
                    }}
                    className={`px-3 py-2 rounded-xl border text-left flex items-center space-x-2 text-[11px] font-mono font-bold transition-all cursor-pointer ${
                      isLight
                        ? 'bg-[#fdfbf7] border-[#ded7c8] hover:bg-[#f0eae0] text-[#28231d]'
                        : 'bg-zinc-900/80 border-zinc-800 hover:border-amber-500/40 text-zinc-200 hover:text-amber-400'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">Edit Target &amp; Name</span>
                  </button>
                )}
                {onOpenReminders && (
                  <button
                    type="button"
                    id="drawer-push-reminders-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenReminders();
                    }}
                    className={`px-3 py-2 rounded-xl border text-left flex items-center space-x-2 text-[11px] font-mono font-bold transition-all cursor-pointer ${
                      isLight
                        ? 'bg-[#fdfbf7] border-[#ded7c8] hover:bg-[#f0eae0] text-[#28231d]'
                        : 'bg-zinc-900/80 border-zinc-800 hover:border-amber-500/40 text-zinc-200 hover:text-amber-400'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">Push Reminders</span>
                  </button>
                )}
              </div>
            )}

            {/* Navigation Items List */}
            <div className="p-4 space-y-2 flex-1">
              {/* Accounts Center Drawer Row */}
              <button
                id="drawer-accounts-center-btn"
                onClick={() => {
                  setMenuOpen(false);
                  setIsAccountsCenterOpen(true);
                }}
                className={`w-full p-3 mb-2 rounded-2xl border text-left flex items-center justify-between transition-all group cursor-pointer ${
                  authUser && !authUser.isAnonymous
                    ? isLight
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-900'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : isLight
                    ? 'bg-[#fdfbf7] border-[#ded7c8] hover:bg-[#f0eae0] text-[#28231d]'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900 hover:border-zinc-700 text-zinc-200'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      authUser && !authUser.isAnonymous
                        ? 'bg-amber-500 text-black shadow-sm'
                        : isLight
                        ? 'bg-[#eee8dc] text-amber-700 border border-[#ded7c8]'
                        : 'bg-zinc-950 text-amber-400 border border-zinc-800'
                    }`}
                  >
                    <Shield className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className={`font-bold text-xs ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                        Accounts Center
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                        authUser && !authUser.isAnonymous
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {authUser && !authUser.isAnonymous ? 'Google' : 'Guest'}
                      </span>
                    </div>
                    <p className={`text-[11px] truncate ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      {authUser && !authUser.isAnonymous ? authUser.email : 'Continue with Google or Guest'}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${isLight ? 'text-[#8c8273]' : 'text-zinc-500'}`} />
              </button>

              {/* Push Notification & Inbox Quick Drawer Row */}
              <button
                id="drawer-notifications-btn"
                onClick={() => {
                  setMenuOpen(false);
                  setIsNotificationCenterOpen(true);
                }}
                className={`w-full p-3 mb-2 rounded-2xl border text-left flex items-center justify-between transition-all group cursor-pointer ${
                  unreadNotificationCount > 0
                    ? isLight
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-900 shadow-sm shadow-amber-500/10'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-sm shadow-amber-500/10'
                    : isLight
                    ? 'bg-[#fdfbf7] border-[#ded7c8] hover:bg-[#f0eae0] text-[#28231d]'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900 hover:border-zinc-700 text-zinc-200'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      unreadNotificationCount > 0
                        ? 'bg-amber-500 text-black shadow-sm'
                        : isLight
                        ? 'bg-[#eee8dc] text-amber-700 border border-[#ded7c8]'
                        : 'bg-zinc-950 text-amber-400 border border-zinc-800'
                    }`}
                  >
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span
                        className={`font-bold text-xs ${
                          isLight ? 'text-[#28231d]' : 'text-white'
                        }`}
                      >
                        Tablet Push & Alerts
                      </span>
                      {unreadNotificationCount > 0 ? (
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-amber-500 text-black">
                          {unreadNotificationCount} unread
                        </span>
                      ) : (
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isLight ? 'bg-[#eee8dc] text-[#5a5144]' : 'bg-zinc-800 text-zinc-400'
                        }`}>
                          Inbox
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] truncate ${
                        isLight ? 'text-[#6e6558]' : 'text-zinc-400'
                      }`}
                    >
                      System push, mark as read, & tablet alerts
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className={`w-4 h-4 shrink-0 ${
                    isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                  }`}
                />
              </button>

              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 block ${
                isLight ? 'text-[#8c8273]' : 'text-zinc-500'
              }`}>
                All Sections & Tools
              </span>

              <div className="space-y-1.5">
                {navSections.map((item) => {
                  const isActive = view === item.id;

                  return (
                    <React.Fragment key={item.id}>
                      <button
                        onClick={() => {
                          playSoundEvent('button_click');
                          setView(item.id);
                          setMenuOpen(false);
                        }}
                        className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all group cursor-pointer ${
                          isActive
                            ? 'bg-amber-500 text-black border-amber-400 shadow-lg shadow-amber-500/20'
                            : isLight
                            ? 'bg-[#fdfbf7] border-[#ded7c8] hover:bg-[#f0eae0] text-[#28231d]'
                            : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900 hover:border-zinc-700 text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center space-x-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isActive
                                ? 'bg-black/20 text-black'
                                : isLight
                                ? 'bg-[#eee8dc] text-amber-700 border border-[#ded7c8]'
                                : 'bg-zinc-950 text-amber-400 border border-zinc-800'
                            }`}
                          >
                            {item.icon}
                          </div>
                          <div className="truncate">
                            <div className="flex items-center space-x-2">
                              <span
                                className={`font-bold text-xs truncate ${
                                  isActive ? 'text-black' : isLight ? 'text-[#28231d]' : 'text-white'
                                }`}
                              >
                                {item.label}
                              </span>
                              {item.tag && (
                                <span
                                  className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                    isActive
                                      ? 'bg-black text-amber-400'
                                      : isLight
                                      ? 'bg-amber-500/20 text-amber-800 border border-amber-500/30'
                                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                  }`}
                                >
                                  {item.tag}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-[10px] truncate ${
                                isActive
                                  ? 'text-zinc-900 font-medium'
                                  : isLight
                                  ? 'text-[#6e6558]'
                                  : 'text-zinc-400'
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          </div>
                        </div>

                        <ChevronRight
                          className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                            isActive ? 'text-black' : isLight ? 'text-[#a89f91]' : 'text-zinc-600'
                          }`}
                        />
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* More Apps Section inside Drawer */}
            <div className={`p-4 border-t space-y-2.5 ${
              isLight ? 'border-[#ded7c8] bg-[#fbf8f2]' : 'border-zinc-800/80 bg-zinc-950/40'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${
                  isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                }`}>
                  More Apps
                </span>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 dark:text-orange-400 border border-orange-500/30">
                  Ecosystem
                </span>
              </div>

              {/* CELEARN App Link Card */}
              <a
                href="https://celearn.ai.studio/"
                target="_blank"
                rel="noopener noreferrer"
                className={`p-3 rounded-2xl border flex items-center justify-between transition-all group cursor-pointer ${
                  isLight
                    ? 'bg-white border-[#ded7c8] hover:border-orange-500/50 hover:bg-[#faf6ee] text-[#28231d] shadow-xs'
                    : 'bg-zinc-900/80 border-zinc-800 hover:border-orange-500/50 hover:bg-zinc-900 text-white'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 rounded-[11px] bg-[#0b1630] overflow-hidden flex items-center justify-center shrink-0 shadow-sm border border-amber-500/35">
                    <img
                      src="/assets/aistudio/image_c2b28d6d.png"
                      alt="CELEARN logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.18]"
                    />
                  </div>
                  <div className="truncate">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-xs tracking-tight font-mono">
                        CELEARN
                      </span>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-600 dark:text-orange-400 border border-orange-500/30">
                        OPEN APP
                      </span>
                    </div>
                    <p className={`text-[10px] truncate ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      Interactive CE Review & Learning Hub
                    </p>
                  </div>
                </div>

                <ExternalLink
                  className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                    isLight ? 'text-[#a89f91] group-hover:text-orange-600' : 'text-zinc-500 group-hover:text-orange-400'
                  }`}
                />
              </a>
            </div>

            {/* Appearance: Original + Solo Leveling Theme Pack Selector inside Drawer */}
            <div className={`p-4 border-t space-y-3 ${
              isLight ? 'border-[#ded7c8] bg-[#f5f0e6]' : 'border-zinc-800 bg-zinc-950/60'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${
                  isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                }`}>
                  Appearance &amp; Theme Pack
                </span>
                <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                  {activeThemeDef.name}
                </span>
              </div>

              {/* Original Dark / Light */}
              <div className="grid grid-cols-2 gap-2">
                {ORIGINAL_THEMES.map((t) => {
                  const selected = userProfile.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => applyTheme(t.id)}
                      className={`p-2.5 rounded-2xl border text-center flex items-center justify-center space-x-2 transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-md'
                          : isLight
                          ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t.id === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                      <span className="text-xs font-mono font-bold">{t.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Solo Leveling Pack Quick Switcher */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                    isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                  }`}>
                    Solo Leveling Pack
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateSoundSettings({
                        uhdEffectsEnabled: soundSettings.uhdEffectsEnabled === false,
                      });
                    }}
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                      soundSettings.uhdEffectsEnabled !== false
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                        : isLight
                        ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                    }`}
                    title="Toggle Solo Leveling UHD HUD brackets, grid, and ambient aura"
                  >
                    UHD: {soundSettings.uhdEffectsEnabled !== false ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {SOLO_LEVELING_THEMES.map((t) => {
                    const selected = userProfile.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTheme(t.id)}
                        className={`px-2 py-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          selected
                            ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-md'
                            : isLight
                            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/30 shrink-0"
                          style={{ backgroundColor: t.palette.accent }}
                        />
                        <span className="text-[10px] font-mono font-bold leading-tight truncate max-w-full">
                          {t.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Retro Gaming Pack Quick Switcher */}
              <div className="space-y-1.5">
                <span className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${
                  isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                }`}>
                  Retro Gaming Pack
                </span>

                <div className="grid grid-cols-3 gap-1.5">
                  {RETRO_GAMING_THEMES.map((t) => {
                    const selected = userProfile.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTheme(t.id)}
                        className={`px-2 py-2 rounded-xl border text-center flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          selected
                            ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-md'
                            : isLight
                            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/30 shrink-0"
                          style={{ backgroundColor: t.palette.accent }}
                        />
                        <span className="text-[10px] font-mono font-bold leading-tight truncate max-w-full">
                          {t.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setView('themes');
                }}
                className={`w-full py-2 px-3 rounded-xl border text-[11px] font-mono font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-amber-500/50'
                }`}
              >
                <span className="flex items-center space-x-2">
                  <Palette className="w-3.5 h-3.5 text-amber-500" />
                  <span>Open Theme Studio &amp; Sound Packs</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-70" />
              </button>
            </div>

            {/* Sound Drawer Trigger inside Sections Menu */}
            <div className={`p-4 border-t space-y-2.5 font-mono ${
              isLight ? 'border-[#ded7c8] bg-[#fbf8f2]' : 'border-zinc-800 bg-zinc-950/60'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${
                  isLight ? 'text-[#8c8273]' : 'text-zinc-500'
                }`}>
                  Sound &amp; Audio
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !soundSettings.isMuted;
                    updateSoundSettings({ isMuted: nextMuted });
                    showToast(nextMuted ? 'Audio muted' : 'Audio unmuted');
                  }}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-xl border transition-colors cursor-pointer ${
                    soundSettings.isMuted
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                      : anySoundPlaying
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-500'
                      : isLight
                      ? 'bg-emerald-500/10 border-emerald-600/30 text-emerald-800'
                      : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  }`}
                >
                  {soundSettings.isMuted ? 'MUTED' : anySoundPlaying ? 'PLAYING · MUTE' : 'UNMUTED'}
                </button>
              </div>

              <button
                type="button"
                id="drawer-sound-btn"
                onClick={() => {
                  setMenuOpen(false);
                  setIsSoundDrawerOpen(true);
                }}
                className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all group cursor-pointer ${
                  anySoundPlaying && !soundSettings.isMuted
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : isLight
                    ? 'bg-[#fdfbf7] border-[#ded7c8] hover:bg-[#f0eae0] text-[#28231d]'
                    : 'bg-zinc-900/60 border-zinc-800/80 hover:bg-zinc-900 hover:border-zinc-700 text-zinc-200'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      soundSettings.isMuted
                        ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        : anySoundPlaying
                        ? 'bg-amber-500 text-black shadow-sm'
                        : isLight
                        ? 'bg-[#eee8dc] text-amber-700 border border-[#ded7c8]'
                        : 'bg-zinc-950 text-amber-400 border border-zinc-800'
                    }`}
                  >
                    {soundSettings.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className={`font-bold text-xs font-sans ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                        Sound &amp; Audio Drawer
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
                          soundSettings.isMuted
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-amber-500/20 text-amber-400'
                        }`}
                      >
                        {soundSettings.isMuted ? 'Muted' : `${Math.round(soundSettings.masterVolume * 100)}%`}
                      </span>
                    </div>
                    <p className={`text-[11px] font-sans truncate ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      {Object.values(playingSounds).filter(Boolean).length > 0
                        ? `${Object.values(playingSounds).filter(Boolean).length} soundscape(s), volume & sleep timer`
                        : 'Master volume, Focus/Relax mixes & soundscapes'}
                    </p>
                  </div>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${isLight ? 'text-[#8c8273]' : 'text-zinc-500'}`} />
              </button>
            </div>

              {/* Footer inside drawer */}
              <div className={`py-3 text-center text-[10px] font-mono ${
                isLight ? 'text-[#8c8273]' : 'text-zinc-500'
              }`}>
                Created by <strong className={isLight ? 'text-amber-700' : 'text-amber-400'}>DFBuildsStuffs</strong>
              </div>
            </div>
          </div>
        )}
      </>
  );
};
