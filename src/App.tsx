import React, { useState, Suspense, lazy } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { FloatingTimerBar } from './components/FloatingTimerBar';
import { HomeView } from './components/HomeView';
import { RemindersModal } from './components/RemindersModal';
import { NotificationCenterModal } from './components/NotificationCenterModal';
import { SoundDrawer } from './components/SoundDrawer';
import { AccountsCenterModal } from './components/AccountsCenterModal';
import { ImportDataModal } from './components/ImportDataModal';
import { LiveAmbientBackground } from './components/LiveAmbientBackground';
import { AscensionAuraBackground } from './components/AscensionAuraBackground';
import { ScrollToTop } from './components/ScrollToTop';
import { MobileBottomNav } from './components/MobileBottomNav';
import { StreakCelebrationModal } from './components/StreakCelebrationModal';
import { RankAdvancementModal } from './components/RankAdvancementModal';
import { MonarchDomainOverlay } from './components/MonarchDomainOverlay';
import { Loader2 } from 'lucide-react';
import { AppLogo } from './components/AppLogo';
import { PersistentRadioBar } from './components/PersistentRadioBar';
import { EditProfileModal } from './components/EditProfileModal';
import { soundEngine } from './services/soundEngine';
import { isLightTheme, isRetroGamingTheme, isSoloLevelingTheme, PERSONALITY_THEMES } from './themes/themeConfig';

const TimerView = lazy(() => import('./components/TimerView').then((m) => ({ default: m.TimerView })));
const ProgressDashboard = lazy(() =>
  import('./components/ProgressDashboard').then((m) => ({ default: m.ProgressDashboard }))
);
const CeleCalculator = lazy(() => import('./components/CeleCalculator').then((m) => ({ default: m.CeleCalculator })));
const AscensionView = lazy(() =>
  import('./components/AscensionView').then((m) => ({ default: m.AscensionView }))
);
const AscensionGateView = lazy(() =>
  import('./components/AscensionGateView').then((m) => ({ default: m.AscensionGateView }))
);
const AmbientSoundsView = lazy(() =>
  import('./components/AmbientSoundsView').then((m) => ({ default: m.AmbientSoundsView }))
);
const LedgerView = lazy(() => import('./components/LedgerView').then((m) => ({ default: m.LedgerView })));
const BoardHubView = lazy(() => import('./components/BoardHubView').then((m) => ({ default: m.BoardHubView })));
const ReportsView = lazy(() => import('./components/ReportsView').then((m) => ({ default: m.ReportsView })));
const FoodForSoulView = lazy(() =>
  import('./components/FoodForSoulView').then((m) => ({ default: m.FoodForSoulView }))
);
const CalendarView = lazy(() => import('./components/CalendarView').then((m) => ({ default: m.CalendarView })));
const ThemesView = lazy(() => import('./components/ThemesView').then((m) => ({ default: m.ThemesView })));

const MainContent: React.FC = () => {
  const {
    view,
    toastMessage,
    activeThemeId,
    setIsNavigationDrawerOpen,
    activeStreakCelebration,
    closeStreakCelebration,
    activeRadioStream,
    isRadioPlaying,
    showRadioVideoPeek,
    soundSettings,
    currentSession,
    activeGateExam,
    activeMonarchDomain,
    ascensionMetrics,
  } = useApp();
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [flipSoundEnabled, setFlipSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('cele_flip_sound_enabled');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const handleToggleFlipSound = () => {
    setFlipSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cele_flip_sound_enabled', JSON.stringify(next));
      } catch {}
      if (next) {
        soundEngine.playFlipTick(0.3);
      }
      return next;
    });
  };

  const isLight = isLightTheme(activeThemeId);
  const isSolo = isSoloLevelingTheme(activeThemeId);
  const isRetro = isRetroGamingTheme(activeThemeId);
  const isThemedPack = isSolo || isRetro;
  const uhdAuraEnabled = soundSettings?.uhdEffectsEnabled !== false;
  const isMonarchLowTime = Boolean(
    activeMonarchDomain &&
      !activeMonarchDomain.isCompletedAwaitingScore &&
      activeMonarchDomain.remainingSeconds > 0 &&
      activeMonarchDomain.remainingSeconds < 120
  );

  const soloAuraMode =
    activeThemeId === 'system-blue'
      ? 'solo-system'
      : activeThemeId === 'shadow-monarch'
      ? 'solo-monarch'
      : activeThemeId === 'red-gate'
      ? 'solo-red-gate'
      : activeThemeId === 'retro-arcade'
      ? 'retro-arcade'
      : activeThemeId === 'retro-gameboy'
      ? 'retro-gameboy'
      : 'retro-synthwave';

  const shouldRenderAura = Boolean(
    view === 'ascension' ||
      view === 'ascension-gate' ||
      (view === 'timer' && currentSession?.isActive) ||
      (isThemedPack && uhdAuraEnabled && !soundSettings?.distractionFreeMode)
  );

  const rootBgClass = isLight
    ? 'bg-[#f7f4ed] text-[#28231d] selection:bg-amber-500 selection:text-black'
    : isThemedPack
    ? 'text-zinc-100'
    : 'bg-[#0c0c0e] text-zinc-100 selection:bg-amber-500 selection:text-black';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-200 relative overflow-x-hidden ${rootBgClass}`}
      style={
        isThemedPack
          ? {
              backgroundColor: PERSONALITY_THEMES[activeThemeId].palette.background,
              color: PERSONALITY_THEMES[activeThemeId].palette.textPrimary,
            }
          : undefined
      }
    >
      {/* Live Ambient Background: ~30 FPS Moving Shapes & Still Water Ripple Wave Touch Effect */}
      <LiveAmbientBackground
        isLight={isLight}
        isNight={false}
        themeId={activeThemeId}
        paused={Boolean(
          soundSettings?.reducedMotion ||
            soundSettings?.distractionFreeMode ||
            (view === 'ascension-gate' && activeGateExam)
        )}
      />

      {/* Live Aura Effect Background for Ascension, Ascension Gate, Active Study Timer & Theme Pack UHD Mode */}
      {shouldRenderAura && (
        <AscensionAuraBackground
          mode={
            view === 'ascension'
              ? isThemedPack && uhdAuraEnabled
                ? soloAuraMode
                : 'ascension-rank'
              : view === 'timer' && currentSession?.isActive
              ? currentSession.isPaused
                ? 'study-paused'
                : currentSession.phase === 'break'
                ? 'study-break'
                : isThemedPack && uhdAuraEnabled
                ? soloAuraMode
                : 'study-focus'
              : view === 'ascension-gate'
              ? activeMonarchDomain
                ? isMonarchLowTime
                  ? 'monarch-low-time'
                  : 'monarch-domain'
                : activeGateExam?.mode === 'red'
                ? 'red-gate'
                : isThemedPack && uhdAuraEnabled
                ? soloAuraMode
                : 'gate-vault'
              : soloAuraMode
          }
          rankId={ascensionMetrics.effectiveRank.id}
          isLight={isLight}
          isNight={false}
          paused={Boolean(
            soundSettings?.reducedMotion ||
              soundSettings?.distractionFreeMode ||
              (view === 'timer' && currentSession?.isPaused)
          )}
        />
      )}

      {/* Top Navbar */}
      <Navbar
        onOpenEditProfile={() => setIsEditingProfile(true)}
        onOpenReminders={() => setIsRemindersOpen(true)}
      />

      {/* Main App Canvas with fluid page transition */}
      <main className="relative z-10 flex-1 max-w-7xl w-full min-w-0 overflow-x-hidden mx-auto px-3 sm:px-6 py-6 pb-28 lg:pb-24">
        <div key={view} className="animate-fadeInUp space-y-6 min-w-0 max-w-full">
          {view === 'home' ? (
            <HomeView
              onOpenReminders={() => setIsRemindersOpen(true)}
              onOpenEditProfile={() => setIsEditingProfile(true)}
              flipSoundEnabled={flipSoundEnabled}
            />
          ) : (
            <Suspense
              fallback={
                <div className="py-24 flex flex-col items-center justify-center space-y-3 text-amber-500 font-mono text-xs">
                  <Loader2 className="w-7 h-7 animate-spin" />
                  <span>Loading workspace module...</span>
                </div>
              }
            >
              {view === 'timer' && <TimerView />}
              {view === 'calendar' && <CalendarView />}
              {view === 'dashboard' && <ProgressDashboard />}
              {view === 'calculator' && <CeleCalculator />}
              {view === 'ascension' && <AscensionView />}
              {view === 'ascension-gate' && <AscensionGateView />}
              {view === 'sounds' && <AmbientSoundsView />}
              {view === 'themes' && <ThemesView />}
              {view === 'ledger' && <LedgerView />}
              {view === 'board-hub' && <BoardHubView />}
              {view === 'reports' && <ReportsView />}
              {view === 'food-for-soul' && <FoodForSoulView />}
            </Suspense>
          )}
        </div>
      </main>

      {/* Floating Scroll to Top Quick Action */}
      <ScrollToTop />

      {/* Mobile Sticky Bottom Navigation Bar (md:hidden) */}
      <MobileBottomNav onOpenMenu={() => setIsNavigationDrawerOpen(true)} />

      {/* Persistent Floating Timer Bar when running in background */}
      <FloatingTimerBar />

      {/* Persistent Background Radio / Music Stream Engine (Never unmounts across page navigation) */}
      {isRadioPlaying && activeRadioStream?.embedUrl && (
        <div
          className={`fixed z-50 transition-all duration-300 ${
            showRadioVideoPeek
              ? 'bottom-24 lg:bottom-8 right-4 w-72 sm:w-80 max-w-[calc(100vw-2rem)] aspect-video rounded-2xl border-2 border-amber-500 shadow-2xl bg-black overflow-hidden'
              : 'w-1 h-1 opacity-0 pointer-events-none -bottom-10 left-0'
          }`}
          aria-hidden={!showRadioVideoPeek}
        >
          <iframe
            key={activeRadioStream.id + activeRadioStream.embedUrl}
            title={activeRadioStream.title}
            src={activeRadioStream.embedUrl}
            width="100%"
            height="100%"
            frameBorder="0"
            allow="autoplay; encrypted-media"
            className="w-full h-full"
          />
        </div>
      )}

      {/* Persistent Floating Mini Board Radio Bar when navigating away from Grind Radio */}
      <PersistentRadioBar />

      {/* Edit Engineer Profile & Countdown Sound Modal */}
      <EditProfileModal
        isOpen={isEditingProfile}
        onClose={() => setIsEditingProfile(false)}
        flipSoundEnabled={flipSoundEnabled}
        onToggleFlipSound={handleToggleFlipSound}
      />

      {/* Study Push Reminders Modal */}
      <RemindersModal
        isOpen={isRemindersOpen}
        onClose={() => setIsRemindersOpen(false)}
      />

      {/* Push Notification Center & Tablet Alerts */}
      <NotificationCenterModal />

      {/* Right-Side Sound & Audio Mixer Drawer */}
      <SoundDrawer />

      {/* Firebase Accounts Center & Google / Guest Authentication */}
      <AccountsCenterModal />

      {/* Google Sign-in Previous Data Import Prompt Modal */}
      <ImportDataModal />

      {/* Streak Milestone Pop-up Celebration Animation Modal */}
      <StreakCelebrationModal
        badge={activeStreakCelebration}
        onClose={closeStreakCelebration}
      />

      {/* Ascension System Rank Advancement Notification Modal */}
      <RankAdvancementModal />

      {/* Monarch's Domain Global Timer Completion Score Overlay & Summary */}
      <MonarchDomainOverlay />

      {/* Global Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-20 right-4 z-50 max-w-[calc(100vw-2rem)] px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-md flex items-center space-x-2.5 animate-in slide-in-from-top-3 duration-200 border ${
            isLight
              ? 'bg-[#fdfbf7]/95 border-amber-600/50 text-[#28231d] shadow-amber-900/10'
              : 'bg-zinc-950/95 border-amber-500/40 text-white'
          }`}
        >
          <div className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
          <span className="text-xs font-mono font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Footer */}
      <footer
        className={`relative z-10 border-t py-6 text-center text-xs font-mono transition-colors ${
          isLight
            ? 'border-[#ded7c8] bg-[#f5f0e6] text-[#6e6558]'
            : 'border-zinc-800/80 bg-zinc-950/60 text-zinc-500'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-center">
          <div className="flex items-center space-x-2">
            <AppLogo className="w-5 h-5 shrink-0" />
            <span className={isLight ? 'text-[#28231d] font-bold' : 'text-zinc-300 font-bold'}>
              CELE GRIND TRACKER V1.0
            </span>
            <span>&bull;</span>
            <span className={isLight ? 'text-amber-700 font-bold' : 'text-amber-400 font-bold'}>
              Created by DFBuildsStuffs
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
