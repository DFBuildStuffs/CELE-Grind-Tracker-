import React, { createContext, useContext, useEffect, useState, useRef, useMemo } from 'react';
import {
  CurrentSession,
  StudyLogRecord,
  ExamScoreRecord,
  LedgerEntry,
  StreakState,
  UserProfile,
  ScheduledReminder,
  StudyShift,
  StudyArea,
  TimerEngine,
  AmbientSoundType,
  CalendarEvent,
  AppTheme,
  AppNotification,
  NotificationType,
  AppAuthUser,
  ExamType,
  PersonalityThemeId,
  SoundEvent,
  SoundSettings,
  SyncStatus,
  ActiveRadioStream,
  AscensionState,
  AscensionTopicClaim,
  ChallengeTier,
  AmbientProfileMode,
  AmbientProfileMap,
  ActiveGateExamSession,
  AscensionGateKey,
  GateAscensionImpact,
  GateAttemptReviewItem,
  GateAttemptSummary,
  GateFeedbackMode,
  GateTopicImpactResult,
  ActiveMonarchDomainSession,
  MonarchDomainArea,
  MonarchDomainExamType,
  MonarchDomainSummary,
  HapticEvent,
} from '../types';
import {
  ASCENSION_ACHIEVEMENTS,
  AscensionAchievementDef,
  AscensionMetrics,
  HunterRankDef,
  ASCENSION_TOPIC_MAP,
  CHALLENGE_TIERS,
  HUNTER_RANKS,
  TIER_ORDER,
  computeAscensionMetrics,
  computeAssessmentAscensionRp,
  createInitialAscensionState,
  evaluateGateAscensionQualification,
  getTierUpgradeDelta,
  mergeAscensionStates,
  reconcileAssessmentRewards,
  sanitizeAscensionState,
} from '../data/ascensionData';
import { HUNTER_AVATAR_MAP, isAvatarUnlocked } from '../data/hunterAvatars';
import { StreakMilestoneBadge, STREAK_BADGES, getBadgeForDays } from '../data/streakBadges';
import { formatStudyAreaLabel } from '../utils/studyAreaUtils';
import { soundEngine } from '../services/soundEngine';
import { soundPackManager } from '../services/soundPackManager';
import { hapticEngine } from '../services/hapticEngine';
import {
  PERSONALITY_THEMES,
  resolveThemeId,
  isLightTheme,
  isSoloLevelingTheme,
  isRetroGamingTheme,
  isNightTheme,
  soundEventToHapticEvent,
} from '../themes/themeConfig';
import { NotificationService } from '../services/notificationService';
import { presenceService } from '../services/presenceService';
import {
  backfillClaimsToSubcollection,
  fetchSubcollectionClaims,
  handleFirestoreError,
  OperationType,
  subscribeSubcollectionClaims,
  syncAscensionClaimToSubcollection,
  updateAscensionMetaOnUserDoc,
} from '../services/ascensionSyncService';
import {
  GATE_SYNCED_SECONDS_KEY,
  GATE_TIMER_SECONDS_KEY,
  GENERAL_STUDY_SECONDS_KEY,
  clearAllGatePdfBlobs,
  formatElapsedTimer,
  getGateTopics,
  loadGateKeys,
  loadRawGateKeys,
  loadStoredSeconds,
  saveGateKeys,
  saveStoredSeconds,
  sanitizeGateKeyMetadata,
} from '../utils/gateStorage';
import {
  OfflineSyncQueueItem,
  OfflineSyncTaskKind,
  MAX_AUTO_RETRY_ATTEMPTS,
  classifySyncError,
  extractFirebaseErrorCode,
  formatRawFirebaseError,
  formatSyncErrorReason,
  isDuplicateTargetOrAlreadyExistsError,
  isNonRetryableSyncErrorMessage,
  isQuotaExceededError,
  loadOfflineSyncQueue,
  saveOfflineSyncQueue,
  upsertOfflineSyncQueueItem,
} from '../utils/offlineSyncQueue';
import { generateUniqueId } from '../utils/idGenerator';
import { auth, googleProvider, db } from '../firebase';
import { doc, getDoc, getDocFromServer, setDoc, FieldValue, serverTimestamp, onSnapshot, enableNetwork, disableNetwork } from 'firebase/firestore';
import {
  signInWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';

export type AppView =
  | 'home'
  | 'timer'
  | 'calendar'
  | 'dashboard'
  | 'calculator'
  | 'reports'
  | 'ledger'
  | 'board-hub'
  | 'ascension'
  | 'ascension-gate'
  | 'food-for-soul'
  | 'sounds'
  | 'themes';

interface AppContextType {
  view: AppView;
  setView: (view: AppView) => void;
  userProfile: UserProfile;
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  // Appearance & Sounds
  previewTheme: PersonalityThemeId | null;
  setPreviewTheme: (theme: PersonalityThemeId | null) => void;
  activeThemeId: PersonalityThemeId;
  applyTheme: (theme: PersonalityThemeId) => void;
  soundSettings: SoundSettings;
  updateSoundSettings: (settings: Partial<SoundSettings>) => void;
  playSoundEvent: (event: SoundEvent) => void;
  previewSoundPack: (themeId: PersonalityThemeId, onDone?: () => void) => void;
  previewSoundEvent: (themeId: PersonalityThemeId, event: SoundEvent) => void;
  triggerHaptic: (event?: HapticEvent) => void;
  resetAppearanceAndSounds: () => void;
  // Auth & Accounts Center
  authUser: AppAuthUser | null;
  isAccountsCenterOpen: boolean;
  setIsAccountsCenterOpen: (open: boolean) => void;
  loginWithGoogle: () => Promise<void>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  clearAllDeviceData: () => void;
  // Counters for Analytics
  incrementTermsAnswered: (count?: number) => void;
  incrementProblemsAnswered: (count?: number) => void;
  setTermsAnswered: (count: number) => void;
  setProblemsAnswered: (count: number) => void;
  // Timer & Session
  currentSession: CurrentSession;
  startSession: (params: {
    type: 'study' | 'mock';
    shift?: StudyShift;
    area: StudyArea;
    hours: number;
    engine: TimerEngine;
    pomodoroFocusMinutes?: number;
    pomodoroBreakMinutes?: number;
    pomodoroPresetLabel?: string;
    examType?: ExamType;
    numberOfItems?: number;
    numberOfChoices?: number;
  }) => void;
  togglePauseSession: () => void;
  skipBreakPhase: () => void;
  completeSession: (overrideSession?: CurrentSession) => void;
  abortSession: () => void;
  // Decoupled Timer Metrics (General Study Timer vs Gate Timer)
  generalStudySeconds: number;
  gateTimerSeconds: number;
  isGateTimerRunning: boolean;
  setIsGateTimerRunning: (running: boolean) => void;
  // Examination Simulation Features
  setUserAnswer: (itemIndex: number, choice: string) => void;
  submitExamForChecking: () => void;
  cancelExamChecking: () => void;
  recordCheckedExamScore: (params: {
    examType: ExamType | string;
    area: string;
    totalItems: number;
    correctItems: number;
    notes?: string;
    userAnswers?: Record<number, string>;
    answerKey?: Record<number, string>;
  }) => void;
  // Study Logs
  studyLogs: StudyLogRecord[];
  addStudyLog: (log: Omit<StudyLogRecord, 'id' | 'timestamp'>) => void;
  updateStudyLog: (id: string, patch: Partial<StudyLogRecord>) => void;
  deleteStudyLog: (id: string) => void;
  resetStudyLogs: () => void;
  // Exam Scores / Gradebook
  examScores: ExamScoreRecord[];
  addExamScore: (record: Omit<ExamScoreRecord, 'id' | 'timestamp'>) => string;
  updateExamScore: (id: string, patch: Partial<ExamScoreRecord>) => void;
  deleteExamScore: (id: string) => void;
  // Ledger
  ledgerEntries: LedgerEntry[];
  addLedgerEntry: (entry: Omit<LedgerEntry, 'id' | 'timestamp'>) => void;
  updateLedgerEntry: (id: string, patch: Partial<LedgerEntry>) => void;
  deleteLedgerEntry: (id: string) => void;
  toggleStarLedger: (id: string) => void;
  // Streak
  streak: StreakState;
  checkInStreak: () => void;
  // Streak Milestone Celebration
  activeStreakCelebration: StreakMilestoneBadge | null;
  triggerStreakCelebration: (badge: StreakMilestoneBadge) => void;
  closeStreakCelebration: () => void;
  // Reminders
  reminders: ScheduledReminder[];
  toggleReminder: (id: string) => void;
  addReminder: (reminder: Omit<ScheduledReminder, 'id'>) => void;
  deleteReminder: (id: string) => void;
  // Calendar Events
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => Promise<void> | void;
  deleteCalendarEvent: (id: string) => void;
  toggleCompleteCalendarEvent: (id: string) => void;
  resetCalendarToSyllabusSchedule?: () => void;
  // Sounds & Persistent Board Radio
  playingSounds: Record<AmbientSoundType, boolean>;
  soundVolumes: Record<AmbientSoundType, number>;
  masterVolume: number;
  toggleSound: (type: AmbientSoundType) => void;
  setTrackVolume: (type: AmbientSoundType, vol: number) => void;
  setMasterVolume: (vol: number) => void;
  stopAllSounds: () => void;
  // Persistent Board Radio & Stream Engine
  activeRadioStream: ActiveRadioStream | null;
  activeAmbientStation: ActiveRadioStream | null;
  recentRadioTracks: ActiveRadioStream[];
  isRadioPlaying: boolean;
  hasActiveRadioBarSession: boolean;
  isAmbientShuffle: boolean;
  ambientShuffleIntervalSec: number;
  setAmbientShuffleIntervalSec: (seconds: number) => void;
  toggleAmbientShuffle: () => void;
  cycleNextAmbientStation: () => void;
  playRecentTrack: (track: ActiveRadioStream) => void;
  clearRecentRadioTracks: () => void;
  dismissRadioBar: () => void;
  tubeWarmthEnabled: boolean;
  setTubeWarmthEnabled: (enabled: boolean) => void;
  showRadioVideoPeek: boolean;
  setShowRadioVideoPeek: (show: boolean) => void;
  playRadioStream: (stream: ActiveRadioStream) => void;
  pauseRadioStream: () => void;
  resumeRadioStream: () => void;
  toggleRadioStream: () => void;
  stopRadioStream: () => void;
  radioSleepMinutes: number | null;
  radioSleepRemainingSeconds: number;
  setRadioSleepTimer: (minutes: number | null) => void;
  applyAudioScene: (sceneId: 'rainy-1920s' | 'deep-psad' | 'midnight-cafe' | 'board-pacing') => void;
  // Timer-Synced Focus vs Relax Ambient Profiles
  autoSwitchSoundProfile: boolean;
  setAutoSwitchSoundProfile: (enabled: boolean) => void;
  activeAmbientProfile: AmbientProfileMode | null;
  ambientProfiles: AmbientProfileMap;
  applyAmbientProfile: (mode: AmbientProfileMode, silentToast?: boolean) => void;
  saveCurrentMixAsProfile: (mode: AmbientProfileMode) => void;
  resetAmbientProfilesToDefault: () => void;
  // Favorite Verses
  favoriteVerseIds: string[];
  toggleFavoriteVerse: (id: string) => void;
  // Notifications & Tablet Push
  notifications: AppNotification[];
  unreadNotificationCount: number;
  sendNotification: (params: {
    title: string;
    body: string;
    type?: NotificationType;
    tag?: string;
    actionUrl?: string;
    playAudio?: boolean;
    chimeType?: 'success' | 'alert' | 'pomodoro';
  }) => Promise<string>;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  isNotificationCenterOpen: boolean;
  setIsNotificationCenterOpen: (open: boolean) => void;
  isNavigationDrawerOpen: boolean;
  setIsNavigationDrawerOpen: (open: boolean) => void;
  isSoundDrawerOpen: boolean;
  setIsSoundDrawerOpen: (open: boolean) => void;
  // Toast
  toastMessage: string | null;
  showToast: (msg: string) => void;
  // First Launch
  isFirstLaunch: boolean;
  setIsFirstLaunch: (val: boolean) => void;
  // Quick Calculator helper
  saveCeleCalcResult: (mste: number, hpge: number, psad: number, gwa: number, status: string) => void;
  // Google Sign In Data Import & Sync
  pendingDataImport: PendingDataImport | null;
  isSyncDataPending: boolean;
  isCloudSyncing: boolean;
  syncStatus: SyncStatus;
  lastSyncedTime: number | null;
  offlineQueueCount: number;
  lastSyncError: string | null;
  isSyncRetryPaused: boolean;
  retryOfflineQueue: () => Promise<void>;
  syncNowWithFirestore: (silent?: boolean) => Promise<void>;
  resolveDataImport: (action: 'import-fresh' | 'merge' | 'use-cloud' | 'start-clean' | 'overwrite-cloud') => void;
  cancelDataImport: () => void;
  exportAccountBackup: () => void;
  importAccountBackup: (backupJson: string) => boolean;
  importLocalDataToCurrentAccount: () => void;
  // Ascension Progression Engine
  ascensionState: AscensionState;
  ascensionMetrics: AscensionMetrics;
  activeRankUpEvent: {
    previousRank: HunterRankDef;
    newRank: HunterRankDef;
    totalRp: number;
    newlyUnlockedAchievements: AscensionAchievementDef[];
    triggerTopicTitle?: string;
    isReplay?: boolean;
  } | null;
  dismissRankUpEvent: () => void;
  replayRankCeremony: (rank: HunterRankDef) => void;
  toggleAscensionInProgress: (topicId: string) => void;
  completeAscensionChallenge: (params: {
    topicId: string;
    tier: ChallengeTier;
    note?: string;
    verificationMode?: 'drill' | 'derivation' | 'concept';
    verificationSource?: 'manual' | 'practice-gate' | 'red-gate';
    gateId?: string;
    bestGateScore?: number;
    gateClearedAt?: number;
    silentToast?: boolean;
    skipMetaRootWrite?: boolean;
  }) => {
    success: boolean;
    reason?: string;
    rpAwarded?: number;
    deltaRp?: number;
    isUpgrade?: boolean;
    rankUp?: boolean;
    previousRankName?: string;
    newRankName?: string;
  };
  equipAscensionTitle: (achievementId: string) => void;
  equipAscensionAvatar: (avatarId: string) => void;
  recordGateClearToAscension: (params: {
    gate: AscensionGateKey;
    mode: GateFeedbackMode;
    percentage: number;
    totalItems: number;
  }) => GateAscensionImpact;
  // Persistent Active Ascension Gate Exam Engine (survives view switches)
  activeGateExam: ActiveGateExamSession | null;
  lastGateSummary: GateAttemptSummary | null;
  clearLastGateSummary: () => void;
  pendingGateTopicId: string | null;
  setPendingGateTopicId: (topicId: string | null) => void;
  launchGateForTopic: (topicId: string) => void;
  enterGateExam: (
    gate: AscensionGateKey,
    timeMinutes: number,
    mode: GateFeedbackMode,
    options?: {
      sessionItemsCount?: number;
      continueSaved?: boolean;
    }
  ) => Promise<{ ok: boolean; reason?: 'error' }>;
  togglePauseGateExam: () => void;
  selectGateScantronChoice: (itemNum: number, letter: string) => void;
  toggleGateScantronFlag: (itemNum: number) => void;
  saveGateProgressAndExit: () => void;
  clearGateSavedProgress: (gateId: string) => void;
  updateGateAnswerKeyItem: (gateId: string, itemNum: number, newLetter: string | null) => void;
  exitGateExamWithoutSaving: () => void;
  clearAndSubmitGateExam: () => GateAttemptSummary | null;
  // Monarch's Domain Special Gate (Timed Assessment / Evaluation / Preboards Exam)
  activeMonarchDomain: ActiveMonarchDomainSession | null;
  lastMonarchSummary: MonarchDomainSummary | null;
  clearLastMonarchSummary: () => void;
  startMonarchDomain: (params: {
    title: string;
    examType: MonarchDomainExamType;
    area: MonarchDomainArea;
    timeMinutes: number;
  }) => boolean;
  togglePauseMonarchDomain: () => void;
  completeMonarchDomainTimer: () => void;
  submitMonarchDomainScore: (params: {
    correctItems: number;
    totalItems: number;
    notes?: string;
  }) => MonarchDomainSummary | null;
  exitMonarchDomainWithoutScore: () => void;
}

export interface PendingDataImport {
  googleUser: AppAuthUser;
  mode: 'new-account-import' | 'merge-existing-account';
  localStats: {
    hours: number;
    sessionsCount: number;
    scoresCount: number;
    ledgerCount: number;
    streakDays: number;
    eventsCount: number;
  };
  cloudStats?: {
    hours: number;
    sessionsCount: number;
    scoresCount: number;
    ledgerCount: number;
    streakDays: number;
    eventsCount: number;
  };
  unmergedItemsCount?: number;
  localSnapshot: {
    userProfile: UserProfile;
    studyLogs: StudyLogRecord[];
    examScores: ExamScoreRecord[];
    ledgerEntries: LedgerEntry[];
    streak: StreakState;
    calendarEvents: CalendarEvent[];
    reminders: ScheduledReminder[];
    favoriteVerseIds: string[];
    ascensionState?: AscensionState;
  };
  cloudSnapshot?: any;
}

const STORAGE_KEYS = {
  PROFILE: 'cele_grinder_profile_v6',
  SESSION: 'cele_grinder_session_v6',
  LOGS: 'cele_grinder_logs_v6',
  SCORES: 'cele_grinder_scores_v6',
  LEDGER: 'cele_grinder_ledger_v6',
  STREAK: 'cele_grinder_streak_v6',
  REMINDERS: 'cele_grinder_reminders_v6',
  FAVORITES: 'cele_grinder_fav_verses_v6',
  CALENDAR: 'cele_grinder_calendar_clean_v1',
  NOTIFICATIONS: 'cele_grinder_notifications_v6',
  ASCENSION: 'cele_grinder_ascension_v1',
  MONARCH_DOMAIN: 'cele_monarch_domain_active_v1',
  FIRST_GOOGLE_UID: 'cele_grinder_first_google_uid',
  ACCOUNTS_DATA_PREFIX: 'cele_account_data_',
};

// Clean up any legacy mock data keys from earlier prototype versions
try {
  [
    'cele_grinder_logs_v4',
    'cele_grinder_scores_v4',
    'cele_grinder_ledger_v4',
    'cele_grinder_streak_v4',
    'cele_grinder_notifications_v1',
    'cele_grinder_calendar_v5',
    'cele_grinder_calendar_v6',
  ].forEach((key) => {
    localStorage.removeItem(key);
  });
} catch {}

const defaultNotifications: AppNotification[] = [
  {
    id: 'notif-welcome',
    title: '🎉 Welcome to CELE Grind Tracker!',
    body: 'Your all-in-one PRC Civil Engineering Licensure Exam companion is ready. Start your first study shift or mock exam to begin your streak!',
    timestamp: Date.now(),
    read: false,
    type: 'system',
    actionUrl: 'home',
  },
];

const initialSession: CurrentSession = {
  isActive: false,
  isPaused: false,
  type: 'study',
  shift: 'Morning Shift',
  area: 'PSAD',
  selectedHours: 1,
  engine: 'pomodoro',
  phase: 'focus',
  totalDurationSeconds: 3600,
  remainingSeconds: 50 * 60,
  elapsedFocusSeconds: 0,
  lastTimestamp: Date.now(),
  pomodoroCycle: 1,
  pomodoroFocusMinutes: 50,
  pomodoroBreakMinutes: 10,
  pomodoroPresetLabel: 'CELE Grind 50/10',
};

const defaultReminders: ScheduledReminder[] = [
  { id: 'rem-1', label: 'Morning CELE Shift (PSAD)', time: '08:00', enabled: true, shift: 'Morning Shift' },
  { id: 'rem-2', label: 'Afternoon CELE Shift (HPGE)', time: '13:00', enabled: true, shift: 'Afternoon Shift' },
  { id: 'rem-3', label: 'Night CELE Shift (MSTE)', time: '19:30', enabled: true, shift: 'Night Shift' },
];

const AppContext = createContext<AppContextType | null>(null);

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getYesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setViewRaw] = useState<AppView>('home');
  const [isNavigationDrawerOpen, setIsNavigationDrawerOpen] = useState(false);
  const [isSoundDrawerOpen, setIsSoundDrawerOpen] = useState(false);

  const setView = (newView: AppView) => {
    const resolvedView: AppView = (newView as string) === 'syllabus' ? 'ascension' : newView;
    if (view === 'ascension-gate' && resolvedView !== 'ascension-gate' && activeGateExamRef.current) {
      logGateSittingTimeRef.current(
        activeGateExamRef.current,
        activeGateExamRef.current.isPaused ? 'Paused in Gate' : 'In Progress',
        5
      );
      checkpointActiveGateProgressRef.current(activeGateExamRef.current, { syncNow: false });
    }
    setViewRaw(resolvedView);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Authentication & Accounts Center State
  const [authUser, setAuthUser] = useState<AppAuthUser | null>(null);
  const authUserRef = useRef<AppAuthUser | null>(null);
  authUserRef.current = authUser;
  const [isAccountsCenterOpen, setIsAccountsCenterOpen] = useState(false);
  const activeUidRef = useRef<string>('guest');
  const isSwitchingAccountRef = useRef<boolean>(false);
  const isApplyingRemoteUpdateRef = useRef<boolean>(false);
  const [pendingDataImport, setPendingDataImport] = useState<PendingDataImport | null>(null);
  const [isSyncDataPending, setIsSyncDataPending] = useState<boolean>(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [lastSyncedTime, setLastSyncedTime] = useState<number | null>(null);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [isSyncRetryPaused, setIsSyncRetryPaused] = useState<boolean>(false);

  // User Profile
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PROFILE) || localStorage.getItem('cele_grinder_profile_v5');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          examDate: parsed.examDate || '2027-04-18',
          petSpecies: parsed.petSpecies || 'cat',
          termsAnswered: parsed.termsAnswered || 0,
          problemsAnswered: parsed.problemsAnswered || 0,
        };
      }
    } catch {}
    return {
      name: '',
      goal: 'TOP 1st PLACER 🥇',
      examDate: '2027-04-18',
      dailyGoalHours: 4,
      theme: 'dark',
      petSpecies: 'cat',
      termsAnswered: 0,
      problemsAnswered: 0,
    };
  });

  const [isFirstLaunch, setIsFirstLaunch] = useState<boolean>(!userProfile.name);

  // Study Logs - Default to 0 / empty for first time user
  const [studyLogs, setStudyLogs] = useState<StudyLogRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter((x) => x && !x.isDeleted) : [];
      }
    } catch {}
    return [];
  });

  // Exam Scores / Gradebook - Default to 0 / empty for first time user
  const [examScores, setExamScores] = useState<ExamScoreRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SCORES);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter((x) => x && !x.isDeleted) : [];
      }
    } catch {}
    return [];
  });

  // Ledger Entries - Default to empty for first time user
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LEDGER);
      if (saved) {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter((x) => x && !x.isDeleted) : [];
      }
    } catch {}
    return [];
  });

  // Streak - Default to 0 days for first time user
  const [streak, setStreak] = useState<StreakState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.STREAK);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activeDates: [],
      streakShields: 0,
    };
  });

  // Streak Milestone Celebration Modal State
  const [activeStreakCelebration, setActiveStreakCelebration] = useState<StreakMilestoneBadge | null>(null);
  const [celebratedMilestones, setCelebratedMilestones] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('cele_grinder_celebrated_badges_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const triggerStreakCelebration = (badge: StreakMilestoneBadge) => {
    setActiveStreakCelebration(badge);
  };

  const closeStreakCelebration = () => {
    setActiveStreakCelebration(null);
  };

  // Helper to celebrate milestone if not celebrated yet
  const checkAndTriggerCelebration = (streakDays: number) => {
    const badge = getBadgeForDays(streakDays);
    if (!badge) return;

    setCelebratedMilestones((prev) => {
      if (prev.includes(badge.days)) return prev;
      const updated = [...prev, badge.days];
      try {
        localStorage.setItem('cele_grinder_celebrated_badges_v1', JSON.stringify(updated));
      } catch {}
      // Trigger the pop-up celebration
      setActiveStreakCelebration(badge);
      return updated;
    });
  };

  // Reminders
  const [reminders, setReminders] = useState<ScheduledReminder[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REMINDERS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return defaultReminders;
  });

  // Notifications State (Synchronized with Tablet & In-App)
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return defaultNotifications;
  });
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);

  // Favorite Verses
  const [favoriteVerseIds, setFavoriteVerseIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FAVORITES);
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['s1', 'w3', 'p1'];
  });

  // Ascension Progression State (Persisted per account & validated against 211 canonical topics)
  const [ascensionState, setAscensionState] = useState<AscensionState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ASCENSION);
      if (saved) {
        return sanitizeAscensionState(JSON.parse(saved));
      }
    } catch {}
    return createInitialAscensionState();
  });

  const ascensionMetrics = useMemo(
    () => computeAscensionMetrics(ascensionState),
    [ascensionState]
  );

  const [activeRankUpEvent, setActiveRankUpEvent] = useState<{
    previousRank: HunterRankDef;
    newRank: HunterRankDef;
    totalRp: number;
    newlyUnlockedAchievements: AscensionAchievementDef[];
    triggerTopicTitle?: string;
    isReplay?: boolean;
  } | null>(null);

  const dismissRankUpEvent = () => {
    setActiveRankUpEvent(null);
  };

  // Calendar Events - Clean calendar (all pre-seeded syllabus events removed per request)
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CALENDAR);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Keep only user-created custom events; strip any previous generator events
          return parsed.filter(
            (e: CalendarEvent) =>
              !e.id.startsWith('event-cele-') &&
              !e.id.startsWith('drift-') &&
              e.category !== 'Review Center'
          );
        }
      }
    } catch {}
    return [];
  });

  // Active Timer Session
  const [currentSession, setCurrentSession] = useState<CurrentSession>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (saved) {
        const parsed: CurrentSession = JSON.parse(saved);
        if (parsed.isActive && !parsed.isPaused) {
          // Compensate for background time passed while closed
          const elapsed = Math.max(0, Math.floor((Date.now() - parsed.lastTimestamp) / 1000));
          const usedSec = Math.min(parsed.remainingSeconds, elapsed);
          if (parsed.phase === 'focus') {
            parsed.elapsedFocusSeconds = (parsed.elapsedFocusSeconds || 0) + usedSec;
          }
          parsed.remainingSeconds = Math.max(0, parsed.remainingSeconds - elapsed);
          parsed.lastTimestamp = Date.now();
        }
        return parsed;
      }
    } catch {}
    return initialSession;
  });

  const completeSessionRef = useRef<(session?: CurrentSession) => void>(() => {});

  // Decoupled Timer States: General Study Timer vs Ascension Gate Timer
  const [generalStudySeconds, setGeneralStudySeconds] = useState<number>(() =>
    loadStoredSeconds(GENERAL_STUDY_SECONDS_KEY)
  );
  const [gateTimerSeconds, setGateTimerSeconds] = useState<number>(() =>
    loadStoredSeconds(GATE_TIMER_SECONDS_KEY)
  );
  const gateTimerSecondsRef = useRef<number>(gateTimerSeconds);
  gateTimerSecondsRef.current = gateTimerSeconds;
  const [isGateTimerRunning, setIsGateTimerRunning] = useState<boolean>(false);

  // Persistent Ascension Gate Active Exam Engine (survives navigating between views)
  const [activeGateExam, setActiveGateExam] = useState<ActiveGateExamSession | null>(null);
  const activeGateExamRef = useRef<ActiveGateExamSession | null>(null);
  activeGateExamRef.current = activeGateExam;
  const [lastGateSummary, setLastGateSummary] = useState<GateAttemptSummary | null>(null);
  const [pendingGateTopicId, setPendingGateTopicId] = useState<string | null>(null);
  const gateAutoSubmittedRef = useRef<boolean>(false);
  const loggedGateSittingSecondsRef = useRef<Map<number, number>>(new Map());
  const preSittingSavedProgressRef = useRef<Record<string, AscensionGateKey['savedProgress']>>({});
  const gateCheckpointDebounceTimer = useRef<number | null>(null);
  const checkpointActiveGateProgressRef = useRef<
    (examSnapshot: ActiveGateExamSession, options?: { syncNow?: boolean }) => void
  >(() => {});
  const logGateSittingTimeRef = useRef<
    (examSnapshot: ActiveGateExamSession, statusLabel: string, minSeconds?: number) => number
  >(() => 0);
  const clearAndSubmitGateExamRef = useRef<() => GateAttemptSummary | null>(() => null);

  // Persistent Monarch's Domain Timer Session (survives tab switches & page reloads locally)
  const [activeMonarchDomain, setActiveMonarchDomain] = useState<ActiveMonarchDomainSession | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.MONARCH_DOMAIN);
      if (!raw) return null;
      const parsed: ActiveMonarchDomainSession = JSON.parse(raw);
      if (!parsed || !parsed.id || !parsed.title) return null;
      if (!parsed.isPaused && !parsed.isCompletedAwaitingScore) {
        const now = Date.now();
        const delta = Math.max(0, Math.floor((now - (parsed.lastTimestamp || parsed.startedAt)) / 1000));
        const usedSec = Math.min(parsed.remainingSeconds, delta);
        const nextRemaining = Math.max(0, parsed.remainingSeconds - delta);
        return {
          ...parsed,
          remainingSeconds: nextRemaining,
          elapsedSeconds: (parsed.elapsedSeconds || 0) + usedSec,
          sittingElapsedSeconds: (parsed.sittingElapsedSeconds || 0) + usedSec,
          isCompletedAwaitingScore: nextRemaining === 0 ? true : Boolean(parsed.isCompletedAwaitingScore),
          lastTimestamp: now,
        };
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const activeMonarchDomainRef = useRef<ActiveMonarchDomainSession | null>(activeMonarchDomain);
  activeMonarchDomainRef.current = activeMonarchDomain;
  const [lastMonarchSummary, setLastMonarchSummary] = useState<MonarchDomainSummary | null>(null);
  const monarchAutoCompletedRef = useRef<boolean>(Boolean(activeMonarchDomain?.isCompletedAwaitingScore));
  const loggedMonarchSittingSecondsRef = useRef<Map<number, number>>(new Map());
  const submittedMonarchSittingsRef = useRef<Set<number>>(new Set());
  const hasCompletedInitialExamScanRef = useRef<boolean>(false);
  const logMonarchSittingTimeRef = useRef<
    (sessionSnapshot: ActiveMonarchDomainSession, statusLabel: string, minSeconds?: number) => number
  >(() => 0);

  useEffect(() => {
    try {
      if (activeMonarchDomain) {
        localStorage.setItem(STORAGE_KEYS.MONARCH_DOMAIN, JSON.stringify(activeMonarchDomain));
      } else {
        localStorage.removeItem(STORAGE_KEYS.MONARCH_DOMAIN);
      }
    } catch {}
  }, [activeMonarchDomain]);

  // One-time cleanup of legacy locally hosted Gate PDF IndexedDB cache
  useEffect(() => {
    clearAllGatePdfBlobs().catch(() => {});
  }, []);

  useEffect(() => {
    saveStoredSeconds(GENERAL_STUDY_SECONDS_KEY, generalStudySeconds);
  }, [generalStudySeconds]);

  useEffect(() => {
    saveStoredSeconds(GATE_TIMER_SECONDS_KEY, gateTimerSeconds);
  }, [gateTimerSeconds]);

  // Ambient Sound States
  const [playingSounds, setPlayingSounds] = useState<Record<AmbientSoundType, boolean>>({
    'brown-noise': false,
    'white-noise': false,
    'binaural-alpha': false,
    'soft-rain': false,
    'library-cafe': false,
    'clock-tick': false,
  });

  const [soundVolumes, setSoundVolumes] = useState<Record<AmbientSoundType, number>>({
    'brown-noise': 0.5,
    'white-noise': 0.35,
    'binaural-alpha': 0.4,
    'soft-rain': 0.45,
    'library-cafe': 0.4,
    'clock-tick': 0.3,
  });

  const [masterVolume, setMasterVolState] = useState<number>(0.8);

  const AMBIENT_PRESET_STATIONS: Array<{
    ambientId: AmbientSoundType;
    title: string;
    category: string;
    freqLabel: string;
    defaultVol: number;
  }> = [
    { ambientId: 'brown-noise', title: 'Brown Noise', category: 'Deep Flow', freqLabel: '550 KC', defaultVol: 0.55 },
    { ambientId: 'binaural-alpha', title: 'Binaural Alpha (10.5 Hz)', category: 'Brainwaves', freqLabel: '770 KC', defaultVol: 0.4 },
    { ambientId: 'soft-rain', title: 'Gentle Rain', category: 'Nature', freqLabel: '980 KC', defaultVol: 0.45 },
    { ambientId: 'white-noise', title: 'White Noise', category: 'Masking', freqLabel: '1360 KC', defaultVol: 0.35 },
    { ambientId: 'library-cafe', title: 'Library Cafe', category: 'Atmosphere', freqLabel: '1480 KC', defaultVol: 0.45 },
    { ambientId: 'clock-tick', title: 'Metronome (60 BPM)', category: 'Pacing Drill', freqLabel: '1600 KC', defaultVol: 0.35 },
  ];

  const DEFAULT_AMBIENT_PROFILES: AmbientProfileMap = {
    focus: {
      'brown-noise': { enabled: true, volume: 0.55 },
      'binaural-alpha': { enabled: true, volume: 0.4 },
      'soft-rain': { enabled: false, volume: 0.4 },
      'white-noise': { enabled: false, volume: 0.35 },
      'library-cafe': { enabled: false, volume: 0.4 },
      'clock-tick': { enabled: false, volume: 0.3 },
    },
    relax: {
      'brown-noise': { enabled: false, volume: 0.4 },
      'binaural-alpha': { enabled: false, volume: 0.25 },
      'soft-rain': { enabled: true, volume: 0.55 },
      'white-noise': { enabled: false, volume: 0.25 },
      'library-cafe': { enabled: true, volume: 0.4 },
      'clock-tick': { enabled: false, volume: 0.2 },
    },
  };

  const [autoSwitchSoundProfile, setAutoSwitchSoundProfileState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cele_ambient_auto_profile_v1') === 'true';
    } catch {
      return false;
    }
  });

  const [activeAmbientProfile, setActiveAmbientProfile] = useState<AmbientProfileMode | null>(null);

  const [ambientProfiles, setAmbientProfiles] = useState<AmbientProfileMap>(() => {
    try {
      const saved = localStorage.getItem('cele_ambient_profiles_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.focus && parsed.relax) {
          return {
            focus: { ...DEFAULT_AMBIENT_PROFILES.focus, ...parsed.focus },
            relax: { ...DEFAULT_AMBIENT_PROFILES.relax, ...parsed.relax },
          };
        }
      }
    } catch {}
    return DEFAULT_AMBIENT_PROFILES;
  });

  const lastAutoProfileTriggerRef = useRef<string | null>(null);

  const setAutoSwitchSoundProfile = (enabled: boolean) => {
    setAutoSwitchSoundProfileState(enabled);
    try {
      localStorage.setItem('cele_ambient_auto_profile_v1', String(enabled));
    } catch {}
    if (!enabled) {
      lastAutoProfileTriggerRef.current = null;
      showToast('🎛️ Auto-switch Focus / Relax audio disabled (Manual mode).');
    } else {
      showToast('🎧 Auto-switch Focus / Relax audio enabled for General Study Timer!');
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('cele_ambient_profiles_v1', JSON.stringify(ambientProfiles));
    } catch {}
  }, [ambientProfiles]);

  // Persistent Board Radio & Old Radio Broadcast Stream State
  const [activeRadioStream, setActiveRadioStream] = useState<ActiveRadioStream | null>(() => {
    try {
      const saved = localStorage.getItem('cele_active_radio_stream_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      id: 'beethoven-moonlight',
      title: 'Beethoven — Moonlight Sonata & Masterpieces',
      embedUrl: 'https://www.youtube.com/embed/4Tr0otuiQuU?autoplay=1&enablejsapi=1',
      source: 'playlist',
      category: 'Classical',
    };
  });
  const [recentRadioTracks, setRecentRadioTracks] = useState<ActiveRadioStream[]>(() => {
    try {
      const saved = localStorage.getItem('cele_recent_radio_tracks_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [activeAmbientStation, setActiveAmbientStation] = useState<ActiveRadioStream | null>(null);
  const [isRadioPlaying, setIsRadioPlaying] = useState<boolean>(false);
  const [hasActiveRadioBarSession, setHasActiveRadioBarSession] = useState<boolean>(false);
  const [isAmbientShuffle, setIsAmbientShuffle] = useState<boolean>(false);
  const [ambientShuffleIntervalSec, setAmbientShuffleIntervalSec] = useState<number>(90);
  const [tubeWarmthEnabled, setTubeWarmthEnabled] = useState<boolean>(false);
  const [showRadioVideoPeek, setShowRadioVideoPeek] = useState<boolean>(false);
  const [radioSleepMinutes, setRadioSleepMinutes] = useState<number | null>(null);
  const [radioSleepRemainingSeconds, setRadioSleepRemainingSeconds] = useState<number>(0);
  const tubeAudioRef = useRef<{ ctx: AudioContext; gainNode: GainNode; stop: () => void } | null>(null);

  // Persist current radio stream & recent tracks history
  useEffect(() => {
    if (activeRadioStream) {
      try {
        localStorage.setItem('cele_active_radio_stream_v1', JSON.stringify(activeRadioStream));
      } catch {}
    }
  }, [activeRadioStream]);

  useEffect(() => {
    try {
      localStorage.setItem('cele_recent_radio_tracks_v1', JSON.stringify(recentRadioTracks.slice(0, 8)));
    } catch {}
  }, [recentRadioTracks]);

  const recordRecentRadioTrack = (track: ActiveRadioStream) => {
    const entry: ActiveRadioStream = { ...track, playedAt: Date.now() };
    setRecentRadioTracks((prev) => {
      const filtered = prev.filter((item) => item.id !== entry.id);
      return [entry, ...filtered].slice(0, 8);
    });
  };

  // Persistent 1920s Analog Tube Warmth / Static Generator (AudioContext created once, volume adjusted cleanly)
  useEffect(() => {
    if (isRadioPlaying && tubeWarmthEnabled) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          const crackle = Math.random() < 0.0006 ? Math.random() * 0.4 - 0.2 : 0;
          data[i] = (lastOut * 0.35 + crackle) * 0.12;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 0.8;

        const gainNode = ctx.createGain();
        gainNode.gain.value = Math.max(0.015, masterVolume * 0.06);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        noise.start();

        tubeAudioRef.current = {
          ctx,
          gainNode,
          stop: () => {
            try {
              noise.stop();
              noise.disconnect();
              ctx.close();
            } catch {}
          },
        };
      } catch (err) {
        console.warn('Tube static audio error:', err);
      }
    } else if (tubeAudioRef.current) {
      tubeAudioRef.current.stop();
      tubeAudioRef.current = null;
    }

    return () => {
      if (tubeAudioRef.current) {
        tubeAudioRef.current.stop();
        tubeAudioRef.current = null;
      }
    };
  }, [isRadioPlaying, tubeWarmthEnabled]);

  // Update tube static gain smoothly without tearing down AudioContext on slider drag
  useEffect(() => {
    if (tubeAudioRef.current) {
      try {
        const { ctx, gainNode } = tubeAudioRef.current;
        gainNode.gain.setValueAtTime(Math.max(0.015, masterVolume * 0.06), ctx.currentTime);
      } catch {}
    }
  }, [masterVolume]);

  // Tablet / Desktop Hardware & Lock-Screen Media Session Controls
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!activeRadioStream) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeRadioStream.title,
        artist: activeRadioStream.channel || 'CELE Grind Radio',
        album: activeRadioStream.category || 'Board Exam Focus Audio',
      });
      navigator.mediaSession.playbackState = isRadioPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => setIsRadioPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => setIsRadioPlaying(false));
      navigator.mediaSession.setActionHandler('stop', () => setIsRadioPlaying(false));
    } catch {
      // Ignore environments that restrict MediaMetadata
    }
  }, [activeRadioStream, isRadioPlaying]);

  const playRadioStream = (stream: ActiveRadioStream) => {
    setActiveRadioStream(stream);
    setIsRadioPlaying(true);
    setHasActiveRadioBarSession(true);
    recordRecentRadioTrack(stream);
    showToast(`📻 Tuned in: ${stream.title}`);
  };

  const pauseRadioStream = () => {
    setIsRadioPlaying(false);
  };

  const resumeRadioStream = () => {
    if (activeRadioStream) {
      setIsRadioPlaying(true);
      setHasActiveRadioBarSession(true);
      recordRecentRadioTrack(activeRadioStream);
    }
  };

  const toggleRadioStream = () => {
    setIsRadioPlaying((prev) => {
      const next = !prev;
      if (next) setHasActiveRadioBarSession(true);
      return next;
    });
  };

  const stopRadioStream = () => {
    setIsRadioPlaying(false);
    setRadioSleepMinutes(null);
    setRadioSleepRemainingSeconds(0);
  };

  const dismissRadioBar = () => {
    soundEngine.stopAll();
    setIsRadioPlaying(false);
    setIsAmbientShuffle(false);
    setActiveAmbientStation(null);
    setActiveAmbientProfile(null);
    setHasActiveRadioBarSession(false);
    setRadioSleepMinutes(null);
    setRadioSleepRemainingSeconds(0);
    setPlayingSounds({
      'brown-noise': false,
      'white-noise': false,
      'binaural-alpha': false,
      'soft-rain': false,
      'library-cafe': false,
      'clock-tick': false,
    });
  };

  const playPresetAmbientStation = (presetId: AmbientSoundType, silentToast = false) => {
    const preset = AMBIENT_PRESET_STATIONS.find((p) => p.ambientId === presetId) || AMBIENT_PRESET_STATIONS[0];
    const vol = soundVolumes[preset.ambientId] ?? preset.defaultVol;
    soundEngine.stopAll();
    soundEngine.playTrack(preset.ambientId, vol);

    const empty: Record<AmbientSoundType, boolean> = {
      'brown-noise': false,
      'white-noise': false,
      'binaural-alpha': false,
      'soft-rain': false,
      'library-cafe': false,
      'clock-tick': false,
    };
    setPlayingSounds({ ...empty, [preset.ambientId]: true });

    const ambientStream: ActiveRadioStream = {
      id: `ambient-${preset.ambientId}`,
      title: preset.title,
      embedUrl: '',
      source: 'ambient',
      ambientId: preset.ambientId,
      category: preset.category,
      freqLabel: preset.freqLabel,
      channel: 'Focus Synth Radio',
    };
    setActiveAmbientStation(ambientStream);
    setHasActiveRadioBarSession(true);
    recordRecentRadioTrack(ambientStream);
    if (!silentToast) {
      showToast(`🔀 Ambient Station: ${preset.title} (${preset.freqLabel})`);
    }
  };

  const cycleNextAmbientStation = (silentToast = false) => {
    const currentId = activeAmbientStation?.ambientId;
    const candidates = AMBIENT_PRESET_STATIONS.filter((p) => p.ambientId !== currentId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || AMBIENT_PRESET_STATIONS[0];
    playPresetAmbientStation(chosen.ambientId, silentToast);
  };

  const toggleAmbientShuffle = () => {
    setIsAmbientShuffle((prev) => {
      const next = !prev;
      if (next) {
        cycleNextAmbientStation(false);
      } else {
        showToast('Ambient station shuffle paused.');
      }
      return next;
    });
  };

  const playRecentTrack = (track: ActiveRadioStream) => {
    if (track.source === 'ambient' && track.ambientId) {
      setIsRadioPlaying(false);
      playPresetAmbientStation(track.ambientId, false);
    } else {
      playRadioStream(track);
    }
  };

  const clearRecentRadioTracks = () => {
    setRecentRadioTracks([]);
    showToast('Cleared recent Grind Radio tracks.');
  };

  // Auto-cycle preset ambient study stations when Shuffle is enabled
  useEffect(() => {
    if (!isAmbientShuffle) return;
    const id = window.setInterval(() => {
      cycleNextAmbientStation(true);
    }, Math.max(15, ambientShuffleIntervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [isAmbientShuffle, ambientShuffleIntervalSec, activeAmbientStation?.ambientId]);

  const setRadioSleepTimer = (minutes: number | null) => {
    if (!minutes || minutes <= 0) {
      setRadioSleepMinutes(null);
      setRadioSleepRemainingSeconds(0);
      showToast('Sleep timer turned off.');
      return;
    }
    setRadioSleepMinutes(minutes);
    setRadioSleepRemainingSeconds(minutes * 60);
    showToast(`🌙 Grind Radio sleep timer set for ${minutes} min`);
  };

  // Sleep Timer countdown interval
  useEffect(() => {
    if (!radioSleepMinutes || radioSleepRemainingSeconds <= 0) return;
    const id = window.setInterval(() => {
      setRadioSleepRemainingSeconds((prev) => {
        if (prev <= 1) {
          soundEngine.stopAll();
          setIsRadioPlaying(false);
          setPlayingSounds({
            'brown-noise': false,
            'white-noise': false,
            'binaural-alpha': false,
            'soft-rain': false,
            'library-cafe': false,
            'clock-tick': false,
          });
          setRadioSleepMinutes(null);
          showToast('🌙 Grind Radio sleep timer finished. Good rest, Engr.!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [radioSleepMinutes, radioSleepRemainingSeconds > 0]);

  // Themes & Custom Sound Packs State
  const [previewTheme, setPreviewTheme] = useState<PersonalityThemeId | null>(null);

  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() => {
    try {
      const saved = localStorage.getItem('cele_grinder_sound_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          soundEffectsEnabled: true,
          masterVolume: 0.75,
          isMuted: false,
          distractionFreeMode: false,
          reducedMotion: false,
          ...parsed,
          hapticsEnabled: parsed?.hapticsEnabled !== false,
          uhdEffectsEnabled: parsed?.uhdEffectsEnabled !== false,
        };
      }
    } catch {}
    return {
      soundEffectsEnabled: true,
      hapticsEnabled: true,
      masterVolume: 0.75,
      isMuted: false,
      distractionFreeMode: false,
      reducedMotion: false,
      uhdEffectsEnabled: true,
    };
  });

  const activeThemeId: PersonalityThemeId = resolveThemeId(previewTheme || userProfile.theme);

  const lastDarkOrSoloThemeRef = useRef<PersonalityThemeId>(
    resolveThemeId(userProfile.theme) !== 'light' ? resolveThemeId(userProfile.theme) : 'dark'
  );
  useEffect(() => {
    const savedId = resolveThemeId(userProfile.theme);
    if (savedId !== 'light') {
      lastDarkOrSoloThemeRef.current = savedId;
    }
  }, [userProfile.theme]);

  const toggleTheme = () => {
    const currentlyLight = resolveThemeId(userProfile.theme) === 'light';
    const next: PersonalityThemeId = currentlyLight ? lastDarkOrSoloThemeRef.current : 'light';
    setPreviewTheme(null);
    setUserProfile((prev) => ({ ...prev, theme: next }));
    soundPackManager.playEvent(next, 'button_click');
    hapticEngine.play(next, 'toggle');
    showToast(`Switched to ${PERSONALITY_THEMES[next].name}`);
  };

  // Sync Active Theme (Light / Dark / Solo Leveling Pack) classes, CSS variables & native color-scheme
  useEffect(() => {
    const root = document.documentElement;
    const isLight = isLightTheme(activeThemeId);
    const isSolo = isSoloLevelingTheme(activeThemeId);
    const isRetro = isRetroGamingTheme(activeThemeId);
    const uhdOn = soundSettings.uhdEffectsEnabled !== false && !soundSettings.distractionFreeMode;
    const palette = PERSONALITY_THEMES[activeThemeId].palette;

    root.classList.remove(
      'theme-light',
      'dark',
      'theme-solo',
      'theme-system-blue',
      'theme-shadow-monarch',
      'theme-red-gate',
      'theme-retro',
      'theme-retro-arcade',
      'theme-retro-gameboy',
      'theme-retro-synthwave',
      'solo-uhd-effects'
    );

    root.dataset.theme = activeThemeId;
    root.style.colorScheme = isLight ? 'light' : 'dark';

    const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (colorSchemeMeta) {
      colorSchemeMeta.setAttribute('content', isLight ? 'light' : 'dark');
    }
    const themeColorMeta = document.getElementById('cele-theme-color-meta') || document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', palette.background);
    }

    root.style.setProperty('--theme-bg', palette.background);
    root.style.setProperty('--theme-surface', palette.surface);
    root.style.setProperty('--theme-surface-subtle', palette.surfaceSubtle);
    root.style.setProperty('--theme-surface-muted', palette.surfaceMuted);
    root.style.setProperty('--theme-border', palette.border);
    root.style.setProperty('--theme-border-subtle', palette.borderSubtle);
    root.style.setProperty('--theme-text-primary', palette.textPrimary);
    root.style.setProperty('--theme-text-secondary', palette.textSecondary);
    root.style.setProperty('--theme-text-muted', palette.textMuted);
    root.style.setProperty('--theme-accent', palette.accent);
    root.style.setProperty('--theme-accent-hover', palette.accentHover);
    root.style.setProperty('--theme-accent-glow', palette.accentGlow);
    root.style.setProperty('--theme-accent-rgb', palette.accentRgb);
    root.style.setProperty('--theme-secondary-rgb', palette.secondaryRgb);

    if (isLight) {
      root.classList.add('theme-light');
      document.body.className = 'theme-light font-sans antialiased selection:bg-amber-500 selection:text-black min-h-screen';
      root.style.backgroundColor = palette.background;
      root.style.color = palette.textPrimary;
      document.body.style.backgroundColor = palette.background;
      document.body.style.color = palette.textPrimary;
    } else if (isSolo) {
      root.classList.add('dark', 'theme-solo', `theme-${activeThemeId}`);
      if (uhdOn) {
        root.classList.add('solo-uhd-effects');
      }
      document.body.className = `dark theme-solo theme-${activeThemeId} font-sans antialiased min-h-screen`;
      root.style.backgroundColor = palette.background;
      root.style.color = palette.textPrimary;
      document.body.style.backgroundColor = palette.background;
      document.body.style.color = palette.textPrimary;
    } else if (isRetro) {
      root.classList.add('dark', 'theme-retro', `theme-${activeThemeId}`);
      if (uhdOn) {
        root.classList.add('solo-uhd-effects');
      }
      document.body.className = `dark theme-retro theme-${activeThemeId} font-sans antialiased min-h-screen`;
      root.style.backgroundColor = palette.background;
      root.style.color = palette.textPrimary;
      document.body.style.backgroundColor = palette.background;
      document.body.style.color = palette.textPrimary;
    } else {
      root.classList.add('dark');
      document.body.className = 'dark font-sans antialiased selection:bg-amber-500 selection:text-black min-h-screen';
      root.style.backgroundColor = palette.background;
      root.style.color = palette.textPrimary;
      document.body.style.backgroundColor = palette.background;
      document.body.style.color = palette.textPrimary;
    }

    if (soundSettings.distractionFreeMode) {
      root.classList.add('distraction-free-mode');
    } else {
      root.classList.remove('distraction-free-mode');
    }

    if (soundSettings.reducedMotion) {
      root.classList.add('reduced-motion');
    } else {
      root.classList.remove('reduced-motion');
    }
  }, [
    activeThemeId,
    soundSettings.distractionFreeMode,
    soundSettings.reducedMotion,
    soundSettings.uhdEffectsEnabled,
  ]);

  // Sync sound pack & haptic settings & persist
  useEffect(() => {
    soundPackManager.updateSettings(soundSettings);
    hapticEngine.updateSettings(soundSettings);
    const effectiveVol = soundSettings.isMuted ? 0 : soundSettings.masterVolume;
    setMasterVolState(soundSettings.masterVolume);
    soundEngine.setMasterVolume(effectiveVol);
    try {
      localStorage.setItem('cele_grinder_sound_settings_v1', JSON.stringify(soundSettings));
    } catch {}
  }, [soundSettings]);

  // Persist Profile
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(userProfile));
  }, [userProfile]);

  // Persist Calendar Events
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CALENDAR, JSON.stringify(calendarEvents));
  }, [calendarEvents]);

  // Persist Logs
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(studyLogs));
  }, [studyLogs]);

  // Persist Scores
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(examScores));
  }, [examScores]);

  // Persist Ledger
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(ledgerEntries));
  }, [ledgerEntries]);

  // Persist Streak
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(streak));
  }, [streak]);

  // Persist Reminders
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
  }, [reminders]);

  // Persist Notifications
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
  }, [notifications]);

  // Listen to Service Worker message when user taps "Mark as Read" in Tablet status bar notification
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const handleSWMessage = (event: MessageEvent) => {
        if (event.data && event.data.type === 'CELE_NOTIFICATION_MARK_READ') {
          const notifId = event.data.id;
          if (notifId) {
            setNotifications((prev) =>
              prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
            );
            showToast('✓ Notification marked as read from tablet status bar!');
          }
        }
      };

      navigator.serviceWorker.addEventListener('message', handleSWMessage);
      return () => {
        navigator.serviceWorker.removeEventListener('message', handleSWMessage);
      };
    }
  }, []);

  // Persist Favorites
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favoriteVerseIds));
  }, [favoriteVerseIds]);

  // Persist Ascension State
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(ascensionState));
    } catch {}
  }, [ascensionState]);

  // Persist Session
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(currentSession));
  }, [currentSession]);

  const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

  // Ephemeral per-tab client ID & tombstone/echo-suppression tracking
  const syncClientIdRef = useRef<string>(
    `tab-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`
  );
  const tombstoneCacheRef = useRef<{
    studyLogs: Record<string, StudyLogRecord>;
    examScores: Record<string, ExamScoreRecord>;
    ledgerEntries: Record<string, LedgerEntry>;
  }>({
    studyLogs: {},
    examScores: {},
    ledgerEntries: {},
  });
  const WRITE_SOFT_STALL_MS = 25000;

  const dirtyCloudSyncRef = useRef<boolean>(false);
  const wasOfflineRef = useRef<boolean>(false);
  const lastAppliedSignatureRef = useRef<string>('');
  const lastPushedSignatureRef = useRef<string>('');
  const lastConfirmedSignatureRef = useRef<string>('');
  const lastServerFetchAtRef = useRef<number>(0);
  const scheduledSyncDeadlineRef = useRef<number | null>(null);
  const quotaPausedRef = useRef<boolean>(false);
  const inFlightRootWriteRef = useRef<Promise<void> | null>(null);
  const inFlightRootWriteUidRef = useRef<string | null>(null);
  const pendingFollowUpWriteRef = useRef<boolean>(false);
  const pendingImmediateFlushRef = useRef<boolean>(false);
  const pendingAllowActiveGateUploadRef = useRef<boolean>(false);
  const submittedGateSittingsRef = useRef<Set<number>>(new Set());
  const offlineQueueRef = useRef<OfflineSyncQueueItem[]>([]);
  const offlineRetryTimerRef = useRef<number | null>(null);
  const isProcessingOfflineQueueRef = useRef<boolean>(false);
  const processOfflineQueueRef = useRef<
    (options?: { forceResetBackoff?: boolean; silent?: boolean }) => Promise<void>
  >(async () => {});

  const setQuotaPausedState = (paused: boolean) => {
    quotaPausedRef.current = paused;
    setIsSyncRetryPaused(paused);
    presenceService.setQuotaPaused(paused);
  };

  const pruneTombstoneMap = <T extends { timestamp: number; updatedAt?: number; isDeleted?: boolean }>(
    map: Record<string, T>
  ) => {
    const cutoff = Date.now() - TOMBSTONE_TTL_MS;
    for (const [k, v] of Object.entries(map)) {
      if (!v?.isDeleted || (v.updatedAt || v.timestamp || 0) < cutoff) {
        delete map[k];
      }
    }
  };

  const attachTombstones = <T extends { id: string; timestamp: number; updatedAt?: number; isDeleted?: boolean }>(
    bucket: 'studyLogs' | 'examScores' | 'ledgerEntries',
    activeItems: T[]
  ): T[] => {
    const map = tombstoneCacheRef.current[bucket] as Record<string, T>;
    pruneTombstoneMap(map);
    const activeIds = new Set(activeItems.map((item) => item.id));
    const survivingTombstones: T[] = [];
    for (const [id, tomb] of Object.entries(map)) {
      if (!activeIds.has(id) && tomb.isDeleted) {
        survivingTombstones.push(tomb);
      }
    }
    if (survivingTombstones.length === 0) return activeItems;
    return [...activeItems, ...survivingTombstones];
  };

  const mergeGateKeysMetadata = (
    cloudKeys: AscensionGateKey[] | undefined,
    localKeys: AscensionGateKey[]
  ): AscensionGateKey[] => {
    const cutoff = Date.now() - TOMBSTONE_TTL_MS;
    const map = new Map<string, AscensionGateKey>();
    const ingest = (items: AscensionGateKey[]) => {
      for (const rawItem of items) {
        const item = sanitizeGateKeyMetadata(rawItem);
        if (!item) continue;
        if (item.isDeleted && (item.updatedAt || item.createdAt || 0) < cutoff) continue;
        const existing = map.get(item.id);
        if (!existing) {
          map.set(item.id, item);
        } else {
          const existingTime = existing.updatedAt || existing.createdAt || 0;
          const incomingTime = item.updatedAt || item.createdAt || 0;
          const bothAlive = !existing.isDeleted && !item.isDeleted;

          if (!bothAlive) {
            // Tombstone vs alive (or two tombstones): newest updatedAt wins
            const winner = incomingTime >= existingTime ? item : existing;
            map.set(item.id, winner);
            continue;
          }

          const existingAttempts = existing.attemptsCount || 0;
          const incomingAttempts = item.attemptsCount || 0;
          const preferIncomingMeta =
            incomingTime > existingTime ||
            (incomingTime === existingTime && incomingAttempts >= existingAttempts);
          const primaryMeta = preferIncomingMeta ? item : existing;
          const secondaryMeta = preferIncomingMeta ? existing : item;

          const maxAttempts = Math.max(existingAttempts, incomingAttempts);
          let resolvedBestScore: number | null = null;
          let resolvedBestRawScore: number | null = null;
          const bestCandidates = [existing.bestScore, item.bestScore].filter(
            (s): s is number => typeof s === 'number' && Number.isFinite(s)
          );
          if (bestCandidates.length > 0) {
            resolvedBestScore = Math.max(...bestCandidates);
            resolvedBestRawScore =
              item.bestScore === resolvedBestScore
                ? item.bestRawScore ?? existing.bestRawScore ?? null
                : existing.bestRawScore ?? item.bestRawScore ?? null;
          }

          const resolvedLastAttemptDate =
            [existing.lastAttemptDate, item.lastAttemptDate].filter(Boolean).sort().pop() || null;

          // Resolve savedProgress cleanly: pick newest checkpoint unless a newer clear wiped it
          const existingSaved = existing.savedProgress || null;
          const incomingSaved = item.savedProgress || null;
          let resolvedSavedProgress = primaryMeta.savedProgress ?? secondaryMeta.savedProgress ?? null;
          if (existingSaved && incomingSaved) {
            resolvedSavedProgress =
              (incomingSaved.lastSavedAt || 0) >= (existingSaved.lastSavedAt || 0)
                ? incomingSaved
                : existingSaved;
          } else if (existingSaved && !incomingSaved) {
            const incomingClearedAfter =
              incomingAttempts > existingAttempts ||
              incomingTime > (existingSaved.lastSavedAt || 0);
            resolvedSavedProgress = incomingClearedAfter ? null : existingSaved;
          } else if (!existingSaved && incomingSaved) {
            const existingClearedAfter =
              existingAttempts > incomingAttempts ||
              existingTime > (incomingSaved.lastSavedAt || 0);
            resolvedSavedProgress = existingClearedAfter ? null : incomingSaved;
          }

          const merged = sanitizeGateKeyMetadata({
            ...secondaryMeta,
            ...primaryMeta,
            attemptsCount: maxAttempts,
            bestScore: resolvedBestScore,
            bestRawScore: resolvedBestRawScore,
            lastAttemptDate: resolvedLastAttemptDate,
            savedProgress: resolvedSavedProgress,
            updatedAt: Math.max(existingTime, incomingTime),
          });
          if (merged) {
            map.set(item.id, merged);
          }
        }
      }
    };
    ingest(Array.isArray(cloudKeys) ? cloudKeys : []);
    ingest(Array.isArray(localKeys) ? localKeys : []);
    return Array.from(map.values()).sort(
      (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
    );
  };

  const computeSyncSignature = (state: {
    userProfile?: UserProfile;
    studyLogs?: StudyLogRecord[];
    examScores?: ExamScoreRecord[];
    ledgerEntries?: LedgerEntry[];
    streak?: StreakState;
    calendarEvents?: CalendarEvent[];
    reminders?: ScheduledReminder[];
    favoriteVerseIds?: string[];
    ascensionState?: AscensionState;
  }, gateKeysList?: AscensionGateKey[]): string => {
    const logs = state.studyLogs || [];
    const scores = state.examScores || [];
    const ledger = state.ledgerEntries || [];
    const rawGates = gateKeysList || loadRawGateKeys();
    const gates = [...rawGates].sort((a, b) => (a.id || '').localeCompare(b.id || ''));
    const maxTs = (arr: Array<{ updatedAt?: number; timestamp?: number; createdAt?: number }>) => {
      let max = 0;
      for (let i = 0; i < arr.length; i++) {
        const t = arr[i]?.updatedAt || arr[i]?.timestamp || arr[i]?.createdAt || 0;
        if (t > max) max = t;
      }
      return max;
    };
    const p = state.userProfile;
    const st = state.streak;
    const asc = state.ascensionState;
    const assessmentValues = Object.values(asc?.assessmentRewards || {});
    const assessmentRpSum = assessmentValues.reduce((sum, r) => sum + (r?.rpAwarded || 0), 0);
    const cal = state.calendarEvents || [];
    const rem = state.reminders || [];
    const fav = state.favoriteVerseIds || [];
    return [
      p ? `${p.name}|${p.nickname || ''}|${p.goal}|${p.examDate}|${p.dailyGoalHours}|${p.theme}|${p.petSpecies || ''}|${p.avatarId || ''}|${p.termsAnswered || 0}|${p.problemsAnswered || 0}` : '',
      `L:${logs.length}:${maxTs(logs)}`,
      `S:${scores.length}:${maxTs(scores)}`,
      `E:${ledger.length}:${maxTs(ledger)}`,
      `T:${st?.currentStreak || 0}:${st?.longestStreak || 0}:${st?.lastActiveDate || ''}:${st?.activeDates?.length || 0}:${st?.streakShields || 0}`,
      `C:${cal.length}:${cal.map((c) => `${c.id}:${Boolean(c.completed)}:${c.date}:${c.title}`).join(',')}`,
      `R:${rem.length}:${rem.map((r) => `${r.id}:${Boolean(r.enabled)}:${r.time}`).join(',')}`,
      `F:${fav.join(',')}`,
      `A:${asc?.version || 0}:${asc?.updatedAt || 0}:${Object.keys(asc?.topicClaims || {}).length}:${assessmentValues.length}:${assessmentRpSum}:${asc?.inProgressTopicIds?.length || 0}:${asc?.equippedTitleId || ''}:${asc?.equippedAvatarId || ''}`,
      `G:${gates.length}:${maxTs(gates)}:${gates.map((g) => `${g.id}:${g.title}:${g.subject}:${g.totalItems}:${g.numChoices}:${getGateTopics(g).length}:${g.attemptsCount}:${g.bestScore ?? ''}:${Boolean(g.isDeleted)}:${g.updatedAt || 0}:${Object.keys(g.answerKey || {}).length}:${Object.keys(g.savedProgress?.userAnswers || {}).length}:${Object.keys(g.savedProgress?.flaggedItems || {}).length}:${g.savedProgress?.elapsedSeconds || 0}:${g.savedProgress?.lastSavedAt || 0}`).join(',')}`,
    ].join('||');
  };

  // Helper to load snapshot from cloud / local into active state
  const applyAccountData = (data: any, isFromRemote: boolean = false) => {
    isSwitchingAccountRef.current = true;
    if (isFromRemote) {
      isApplyingRemoteUpdateRef.current = true;
    }

    const nextProfile: UserProfile | undefined = data.userProfile
      ? {
          ...liveStateRef.current.userProfile,
          ...data.userProfile,
          examDate: data.userProfile.examDate || liveStateRef.current.userProfile.examDate || '2027-04-18',
        }
      : undefined;

    if (nextProfile) {
      setUserProfile(nextProfile);
      try {
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(nextProfile));
      } catch {}
    }

    let nextActiveLogs = liveStateRef.current.studyLogs;
    if (Array.isArray(data.studyLogs)) {
      const tomLogs: Record<string, StudyLogRecord> = {};
      nextActiveLogs = [];
      for (const l of data.studyLogs) {
        if (!l) continue;
        if (l.isDeleted) {
          if (l.id !== undefined && l.id !== null) tomLogs[String(l.id)] = l;
        } else {
          nextActiveLogs.push(l);
        }
      }
      tombstoneCacheRef.current.studyLogs = tomLogs;
      setStudyLogs(nextActiveLogs);
      try { localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(nextActiveLogs)); } catch {}
    }

    let nextActiveScores = liveStateRef.current.examScores;
    if (Array.isArray(data.examScores)) {
      const tomScores: Record<string, ExamScoreRecord> = {};
      nextActiveScores = [];
      for (const s of data.examScores) {
        if (!s) continue;
        if (s.isDeleted) {
          if (s.id !== undefined && s.id !== null) tomScores[String(s.id)] = s;
        } else {
          nextActiveScores.push(s);
        }
      }
      tombstoneCacheRef.current.examScores = tomScores;
      setExamScores(nextActiveScores);
      try { localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(nextActiveScores)); } catch {}
    }

    let nextActiveLedger = liveStateRef.current.ledgerEntries;
    if (Array.isArray(data.ledgerEntries)) {
      const tomLedger: Record<string, LedgerEntry> = {};
      nextActiveLedger = [];
      for (const e of data.ledgerEntries) {
        if (!e) continue;
        if (e.isDeleted) {
          if (e.id !== undefined && e.id !== null) tomLedger[String(e.id)] = e;
        } else {
          nextActiveLedger.push(e);
        }
      }
      tombstoneCacheRef.current.ledgerEntries = tomLedger;
      setLedgerEntries(nextActiveLedger);
      try { localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(nextActiveLedger)); } catch {}
    }

    if (data.streak) {
      setStreak(data.streak);
      try { localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(data.streak)); } catch {}
    }
    if (data.calendarEvents) {
      setCalendarEvents(data.calendarEvents);
      try { localStorage.setItem(STORAGE_KEYS.CALENDAR, JSON.stringify(data.calendarEvents)); } catch {}
    }
    if (data.reminders) {
      setReminders(data.reminders);
      try { localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(data.reminders)); } catch {}
    }
    if (data.favoriteVerseIds) {
      setFavoriteVerseIds(data.favoriteVerseIds);
      try { localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(data.favoriteVerseIds)); } catch {}
    }
    let nextAscension = data.ascensionState
      ? sanitizeAscensionState(data.ascensionState)
      : liveStateRef.current.ascensionState;
    const reconciledOnLoad = reconcileAssessmentRewards(nextAscension, nextActiveScores);
    if (reconciledOnLoad.changed) {
      nextAscension = reconciledOnLoad.nextState;
    }
    if (data.ascensionState || reconciledOnLoad.changed) {
      setAscensionState(nextAscension);
      try { localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(nextAscension)); } catch {}
    }

    let mergedGates = loadRawGateKeys();
    if (Array.isArray(data.gateKeys)) {
      mergedGates = mergeGateKeysMetadata(data.gateKeys, mergedGates);
      saveGateKeys(mergedGates, { fromRemote: true, exactTombstones: true, source: 'remote' });
    }

    if (typeof data.gateTimerSeconds === 'number' && Number.isFinite(data.gateTimerSeconds)) {
      const remoteGateSec = Math.floor(data.gateTimerSeconds);
      const nextGateTimerSec = Math.max(
        remoteGateSec,
        gateTimerSecondsRef.current,
        loadStoredSeconds(GATE_TIMER_SECONDS_KEY)
      );
      if (nextGateTimerSec !== gateTimerSecondsRef.current) {
        gateTimerSecondsRef.current = nextGateTimerSec;
        setGateTimerSeconds(nextGateTimerSec);
        saveStoredSeconds(GATE_TIMER_SECONDS_KEY, nextGateTimerSec);
      }
      if (isFromRemote && Array.isArray(data.studyLogs)) {
        const syncedWatermark = loadStoredSeconds(GATE_SYNCED_SECONDS_KEY);
        if (remoteGateSec > syncedWatermark) {
          saveStoredSeconds(GATE_SYNCED_SECONDS_KEY, remoteGateSec);
        }
      }
    }

    liveStateRef.current = {
      userProfile: nextProfile || liveStateRef.current.userProfile,
      studyLogs: nextActiveLogs,
      examScores: nextActiveScores,
      ledgerEntries: nextActiveLedger,
      streak: data.streak || liveStateRef.current.streak,
      calendarEvents: data.calendarEvents || liveStateRef.current.calendarEvents,
      reminders: data.reminders || liveStateRef.current.reminders,
      favoriteVerseIds: data.favoriteVerseIds || liveStateRef.current.favoriteVerseIds,
      ascensionState: nextAscension,
    };

    if (isFromRemote) {
      lastAppliedSignatureRef.current = computeSyncSignature(liveStateRef.current, mergedGates);
    }

    queueMicrotask(() => {
      isSwitchingAccountRef.current = false;
      if (isFromRemote) {
        queueMicrotask(() => {
          isApplyingRemoteUpdateRef.current = false;
        });
      }
    });
  };

  // Allocation-light recursive Firestore sanitizer (preserves FieldValue sentinels & Date without JSON stringify spikes)
  const isFirestoreSentinel = (val: any): boolean => {
    if (!val || typeof val !== 'object') return false;
    if (val instanceof FieldValue) return true;
    const ctorName = val.constructor?.name;
    return Boolean(ctorName && ctorName.includes('FieldValue'));
  };

  const sanitizeForFirestore = <T,>(payload: T): T => {
    if (payload === undefined) return null as unknown as T;
    if (payload === null || typeof payload !== 'object') {
      if (typeof payload === 'number' && !Number.isFinite(payload)) {
        return 0 as unknown as T;
      }
      return payload;
    }
    if (payload instanceof Date || isFirestoreSentinel(payload)) {
      return payload;
    }
    if (Array.isArray(payload)) {
      return payload.map((item) => sanitizeForFirestore(item)) as unknown as T;
    }
    const out: Record<string, any> = {};
    for (const [key, value] of Object.entries(payload)) {
      out[key] = value === undefined ? null : sanitizeForFirestore(value);
    }
    return out as T;
  };

  const buildAccountStoragePayload = (
    uid: string,
    overrideState?: typeof liveStateRef.current,
    syncTime: number = Date.now()
  ) => {
    const current = overrideState || liveStateRef.current;
    const gateKeys = loadRawGateKeys();
    const resolvedGateTimerSeconds = Math.max(
      gateTimerSecondsRef.current,
      loadStoredSeconds(GATE_TIMER_SECONDS_KEY)
    );
    return {
      uid,
      email: authUser?.email || null,
      displayName: authUser?.displayName || current.userProfile?.name || null,
      photoURL: authUser?.photoURL || null,
      lastSyncedAt: syncTime,
      lastSyncClientId: syncClientIdRef.current,
      userProfile: current.userProfile,
      studyLogs: attachTombstones<StudyLogRecord>('studyLogs', current.studyLogs || []),
      examScores: attachTombstones<ExamScoreRecord>('examScores', current.examScores || []),
      ledgerEntries: attachTombstones<LedgerEntry>('ledgerEntries', current.ledgerEntries || []),
      streak: current.streak,
      calendarEvents: current.calendarEvents,
      reminders: current.reminders,
      favoriteVerseIds: current.favoriteVerseIds,
      ascensionState: current.ascensionState,
      gateKeys,
      gateTimerSeconds: resolvedGateTimerSeconds,
    };
  };

  const saveLocalAccountSnapshot = (uid: string, overrideState?: any, prebuiltPayload?: any) => {
    if (!uid || uid === 'guest') return null;
    const payload = prebuiltPayload || buildAccountStoragePayload(uid, overrideState);
    try {
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS_DATA_PREFIX + uid, JSON.stringify(payload));
    } catch (e) {
      console.warn('Error saving local account snapshot', e);
    }
    return payload;
  };

  const isNavigatorOffline = (): boolean =>
    typeof navigator !== 'undefined' && navigator.onLine === false;

  const resetFirestoreNetworkTransport = async () => {
    try {
      await disableNetwork(db);
    } catch {}
    try {
      await enableNetwork(db);
    } catch {}
  };

  const isTransientOfflineError = (err: unknown): boolean => {
    if (!err) return false;
    const { category } = classifySyncError(err);
    if (
      category === 'duplicate-target' ||
      category === 'quota' ||
      category === 'permission' ||
      category === 'invalid-argument'
    ) {
      return false;
    }
    if (category === 'transient-network') {
      return true;
    }
    return isNavigatorOffline();
  };

  const resolveQueueSyncStatus = (queue: OfflineSyncQueueItem[]): SyncStatus => {
    if (!queue || queue.length === 0) return 'synced';
    const hasNonRetryable = queue.some((q) => {
      const candidate = q.errorCode || q.lastError;
      return q.errorCategory === 'quota' || q.errorCategory === 'permission' || q.errorCategory === 'invalid-argument' || isNonRetryableSyncErrorMessage(candidate);
    });
    const allAutoRetriesExhausted = queue.every((q) => (q.attempts || 1) > MAX_AUTO_RETRY_ATTEMPTS);
    if (hasNonRetryable || allAutoRetriesExhausted) {
      return 'error';
    }
    return 'offline';
  };

  const syncQueueDiagnostics = (queue: OfflineSyncQueueItem[], explicitRawError?: unknown) => {
    if (!queue || queue.length === 0) {
      if (!quotaPausedRef.current) {
        setIsSyncRetryPaused(false);
      }
      if (explicitRawError) {
        setLastSyncError(formatSyncErrorReason(explicitRawError));
      } else {
        setLastSyncError(null);
      }
      return;
    }
    const hasQuotaErr = queue.some(
      (q) =>
        q.errorCategory === 'quota' ||
        isQuotaExceededError(q.errorCode || q.lastError)
    );
    const hasNonRetryable = queue.some(
      (q) =>
        q.errorCategory === 'permission' ||
        q.errorCategory === 'invalid-argument' ||
        isNonRetryableSyncErrorMessage(q.errorCode || q.lastError)
    );
    const allExhausted = queue.every((q) => (q.attempts || 1) > MAX_AUTO_RETRY_ATTEMPTS);
    if (hasQuotaErr) {
      setQuotaPausedState(true);
    } else if (hasNonRetryable || allExhausted) {
      setIsSyncRetryPaused(true);
    } else if (!quotaPausedRef.current) {
      setIsSyncRetryPaused(false);
    }

    const latestWithErr = [...queue]
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .find((q) => Boolean(q.lastError));
    const formattedStored = latestWithErr
      ? latestWithErr.errorCode &&
        latestWithErr.lastError &&
        !latestWithErr.lastError.toLowerCase().includes(latestWithErr.errorCode.toLowerCase())
        ? `${latestWithErr.errorCode}: ${latestWithErr.lastError}`
        : latestWithErr.lastError || latestWithErr.errorCode
      : undefined;
    const rawForMessage = explicitRawError ?? formattedStored;
    setLastSyncError(rawForMessage ? formatSyncErrorReason(rawForMessage) : null);
  };

  const estimateUtf8ByteSize = (obj: unknown): number => {
    try {
      const json = JSON.stringify(obj);
      if (typeof TextEncoder !== 'undefined') {
        return new TextEncoder().encode(json).length;
      }
      return json.length;
    } catch {
      return 0;
    }
  };

  const compactPayloadForFirestore = (rawPayload: any) => {
    const compactDeletedBucket = <T extends { id?: string; timestamp?: number; updatedAt?: number; version?: number; isDeleted?: boolean }>(
      items: T[] | undefined,
      cutoffMs?: number
    ): T[] | undefined => {
      if (!Array.isArray(items)) return items;
      const out: T[] = [];
      for (const item of items) {
        if (!item) continue;
        if (item.isDeleted) {
          const ts = item.updatedAt || item.timestamp || 0;
          if (cutoffMs !== undefined && ts < cutoffMs) continue;
          out.push({
            id: item.id,
            timestamp: item.timestamp || ts,
            updatedAt: item.updatedAt || ts,
            version: item.version || 1,
            isDeleted: true,
          } as T);
        } else {
          out.push(item);
        }
      }
      return out;
    };

    const compactGateKeys = Array.isArray(rawPayload?.gateKeys)
      ? rawPayload.gateKeys
          .map((g: AscensionGateKey & { pdfFileName?: string; pdfSizeBytes?: number }) => {
            if (!g) return null;
            if (g.isDeleted) {
              return {
                id: g.id,
                isDeleted: true,
                createdAt: g.createdAt || g.updatedAt || Date.now(),
                updatedAt: g.updatedAt || Date.now(),
              };
            }
            const clone: Record<string, any> = { ...g };
            delete clone.pdfFileName;
            delete clone.pdfSizeBytes;
            return clone;
          })
          .filter(Boolean)
      : rawPayload?.gateKeys;

    const compactExamScores = (scores: ExamScoreRecord[] | undefined, stripAllMaps: boolean) => {
      if (!Array.isArray(scores)) return scores;
      return scores.map((s, idx) => {
        if (!s || s.isDeleted) return s;
        const shouldStripMaps = stripAllMaps || idx >= 15 || Boolean(s.gateId);
        if (!shouldStripMaps || (!s.userAnswers && !s.answerKey)) {
          return s;
        }
        const clone: Record<string, any> = { ...s };
        if (stripAllMaps || idx >= 15) {
          delete clone.userAnswers;
          delete clone.answerKey;
        } else if (s.gateId) {
          delete clone.answerKey;
        }
        return clone as ExamScoreRecord;
      });
    };

    let candidate: Record<string, any> = {
      ...rawPayload,
      studyLogs: compactDeletedBucket(rawPayload?.studyLogs),
      examScores: compactExamScores(compactDeletedBucket(rawPayload?.examScores), false),
      ledgerEntries: compactDeletedBucket(rawPayload?.ledgerEntries),
      gateKeys: compactGateKeys,
    };

    let bytes = estimateUtf8ByteSize(candidate);
    if (bytes > 550_000) {
      candidate = {
        ...candidate,
        examScores: compactExamScores(candidate.examScores, true),
      };
      bytes = estimateUtf8ByteSize(candidate);
    }

    if (bytes > 750_000 && candidate.ascensionState && typeof candidate.ascensionState === 'object') {
      const recentCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
      candidate = {
        ...candidate,
        studyLogs: compactDeletedBucket(candidate.studyLogs, recentCutoff),
        examScores: compactDeletedBucket(candidate.examScores, recentCutoff),
        ledgerEntries: compactDeletedBucket(candidate.ledgerEntries, recentCutoff),
        ascensionState: {
          ...candidate.ascensionState,
          topicClaims: {},
        },
      };
      bytes = estimateUtf8ByteSize(candidate);
    }

    return { data: candidate, bytes };
  };

  const clearOfflineRetryTimer = () => {
    if (offlineRetryTimerRef.current !== null) {
      window.clearTimeout(offlineRetryTimerRef.current);
      offlineRetryTimerRef.current = null;
    }
  };

  const setOfflineQueueForUid = (uid: string, nextQueue: OfflineSyncQueueItem[]) => {
    offlineQueueRef.current = nextQueue;
    setOfflineQueueCount(nextQueue.length);
    syncQueueDiagnostics(nextQueue);
    if (uid && uid !== 'guest') {
      saveOfflineSyncQueue(uid, nextQueue);
    }
  };

  const removeOfflineQueueItems = (uid: string, predicate: (item: OfflineSyncQueueItem) => boolean) => {
    if (!uid || uid === 'guest') return;
    const filtered = offlineQueueRef.current.filter((item) => !(item.uid === uid && predicate(item)));
    if (filtered.length !== offlineQueueRef.current.length) {
      setOfflineQueueForUid(uid, filtered);
    }
    if (filtered.length === 0) {
      clearOfflineRetryTimer();
    }
  };

  const scheduleOfflineQueueRetry = (uid: string, queue: OfflineSyncQueueItem[]) => {
    clearOfflineRetryTimer();
    if (!uid || uid === 'guest' || activeUidRef.current !== uid) return;
    if (quotaPausedRef.current) return;
    if (activeGateExamRef.current !== null) return;
    const eligible = queue.filter(
      (item) =>
        item.uid === uid &&
        item.attempts <= MAX_AUTO_RETRY_ATTEMPTS &&
        item.errorCategory !== 'quota' &&
        item.errorCategory !== 'permission' &&
        item.errorCategory !== 'invalid-argument' &&
        !isNonRetryableSyncErrorMessage(item.errorCode || item.lastError)
    );
    if (eligible.length === 0) return;

    if (isNavigatorOffline()) return;

    const now = Date.now();
    const earliestNextRetryAt = Math.min(...eligible.map((item) => item.nextRetryAt || now));
    const delayMs = Math.max(500, earliestNextRetryAt - now);

    offlineRetryTimerRef.current = window.setTimeout(() => {
      offlineRetryTimerRef.current = null;
      void processOfflineQueueRef.current({ silent: true });
    }, delayMs);
  };

  const enqueueOfflineSyncTask = (
    uid: string,
    task: {
      id: string;
      kind: OfflineSyncTaskKind;
      topicId?: string;
      claim?: AscensionTopicClaim;
      claimsMap?: Record<string, AscensionTopicClaim>;
    },
    err: unknown,
    options?: { incrementAttempts?: boolean }
  ) => {
    if (!uid || uid === 'guest') return;
    const parsed = classifySyncError(err);
    const rawErrString = formatRawFirebaseError(err);

    if (parsed.category === 'duplicate-target') {
      removeOfflineQueueItems(uid, (q) => q.id === task.id);
      const remaining = offlineQueueRef.current;
      if (remaining.length === 0) {
        setLastSyncError(null);
        setIsSyncRetryPaused(quotaPausedRef.current);
        setSyncStatus('synced');
      } else {
        setSyncStatus(resolveQueueSyncStatus(remaining));
      }
      void resetFirestoreNetworkTransport();
      return;
    }

    if (parsed.category === 'quota') {
      setQuotaPausedState(true);
      clearOfflineRetryTimer();
      if (firestoreDebounceTimer.current !== null) {
        window.clearTimeout(firestoreDebounceTimer.current);
        firestoreDebounceTimer.current = null;
        scheduledSyncDeadlineRef.current = null;
      }
      pendingFollowUpWriteRef.current = false;
      pendingImmediateFlushRef.current = false;
      dirtyCloudSyncRef.current = true;

      const nextQueue = upsertOfflineSyncQueueItem(
        offlineQueueRef.current,
        {
          ...task,
          uid,
          lastError: rawErrString,
          errorCode: parsed.code || 'resource-exhausted',
          errorCategory: 'quota',
        },
        { incrementAttempts: false }
      ).map((item) =>
        item.id === task.id && item.uid === uid
          ? {
              ...item,
              attempts: MAX_AUTO_RETRY_ATTEMPTS + 1,
              lastError: rawErrString,
              errorCode: parsed.code || 'resource-exhausted',
              errorCategory: 'quota' as const,
            }
          : item
      );
      setOfflineQueueForUid(uid, nextQueue);
      setLastSyncError(formatSyncErrorReason(err));
      setSyncStatus('error');
      return;
    }

    const isTransient = parsed.category === 'transient-network' || isNavigatorOffline();

    if (isTransient) {
      const nextQueue = upsertOfflineSyncQueueItem(
        offlineQueueRef.current,
        {
          ...task,
          uid,
          lastError: rawErrString,
          errorCode: parsed.code || undefined,
          errorCategory: 'transient-network',
        },
        { incrementAttempts: options?.incrementAttempts }
      );
      setOfflineQueueForUid(uid, nextQueue);
      wasOfflineRef.current = true;
      setSyncStatus(resolveQueueSyncStatus(nextQueue));
      scheduleOfflineQueueRetry(uid, nextQueue);
    } else {
      clearOfflineRetryTimer();
      const nextQueue = upsertOfflineSyncQueueItem(
        offlineQueueRef.current,
        {
          ...task,
          uid,
          lastError: rawErrString,
          errorCode: parsed.code || undefined,
          errorCategory: parsed.category,
        },
        { incrementAttempts: false }
      ).map((item) =>
        item.id === task.id && item.uid === uid
          ? {
              ...item,
              attempts: MAX_AUTO_RETRY_ATTEMPTS + 1,
              lastError: rawErrString,
              errorCode: parsed.code || undefined,
              errorCategory: parsed.category,
            }
          : item
      );
      setOfflineQueueForUid(uid, nextQueue);
      setLastSyncError(formatSyncErrorReason(err));
      setSyncStatus('error');
    }
  };

  const readUserRootDoc = async (
    uid: string
  ): Promise<{
    snap: any | null;
    isOffline: boolean;
    errorMessage?: string;
    errorCode?: string;
    rawError?: unknown;
    isPermanentError?: boolean;
    isQuotaError?: boolean;
  }> => {
    const docPath = `users/${uid}`;
    const userDocRef = doc(db, 'users', uid);
    try {
      const snap = await Promise.race([
        getDocFromServer(userDocRef),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Server read timeout')), 15000)),
      ]);
      return { snap, isOffline: false };
    } catch (serverErr: unknown) {
      const code = extractFirebaseErrorCode(serverErr);
      const errMsg = formatRawFirebaseError(serverErr);
      if (isDuplicateTargetOrAlreadyExistsError(serverErr)) {
        await resetFirestoreNetworkTransport();
        try {
          const fallbackSnap = await getDoc(userDocRef);
          return { snap: fallbackSnap, isOffline: false };
        } catch {
          return { snap: null, isOffline: false };
        }
      }
      if (code === 'permission-denied' || code === 'unauthenticated' || isQuotaExceededError(serverErr)) {
        handleFirestoreError(serverErr, OperationType.GET, docPath);
        return {
          snap: null,
          isOffline: false,
          errorMessage: errMsg,
          errorCode: code,
          rawError: serverErr,
          isPermanentError: true,
          isQuotaError: isQuotaExceededError(serverErr),
        };
      }
      try {
        const cachedSnap = await getDoc(userDocRef);
        return {
          snap: cachedSnap,
          isOffline: isTransientOfflineError(serverErr),
          errorMessage: errMsg,
          errorCode: code,
          rawError: serverErr,
        };
      } catch (cacheErr: unknown) {
        const cacheMsg = formatRawFirebaseError(cacheErr);
        const cacheCode = extractFirebaseErrorCode(cacheErr);
        if (isDuplicateTargetOrAlreadyExistsError(cacheErr)) {
          return { snap: null, isOffline: false };
        }
        if (isQuotaExceededError(cacheErr) || cacheCode === 'permission-denied' || cacheCode === 'unauthenticated') {
          handleFirestoreError(cacheErr, OperationType.GET, docPath);
          return {
            snap: null,
            isOffline: false,
            errorMessage: cacheMsg,
            errorCode: cacheCode,
            rawError: cacheErr,
            isPermanentError: true,
            isQuotaError: isQuotaExceededError(cacheErr),
          };
        }
        if (isTransientOfflineError(cacheErr) || isTransientOfflineError(serverErr)) {
          return { snap: null, isOffline: true, errorMessage: errMsg, errorCode: code, rawError: serverErr };
        }
        handleFirestoreError(cacheErr, OperationType.GET, docPath);
        return {
          snap: null,
          isOffline: false,
          errorMessage: cacheMsg,
          errorCode: cacheCode,
          rawError: cacheErr,
          isPermanentError: true,
        };
      }
    }
  };

  /**
   * Single-flight Firestore root upsert (`users/{uid}`) without Promise.race write cancellation.
   * Only one `setDoc` is in flight at a time per user; unresolved writes stay tracked until settled.
   */
  const writePayloadToFirestore = async (
    uid: string,
    payload: any,
    options?: {
      onSoftStall?: () => void;
      softStallMs?: number;
    }
  ): Promise<{ softStalled: boolean; writePromise: Promise<void> }> => {
    if (isNavigatorOffline()) {
      throw new Error('Client is offline');
    }

    if (inFlightRootWriteRef.current && inFlightRootWriteUidRef.current === uid) {
      await inFlightRootWriteRef.current;
    }

    const docPath = `users/${uid}`;
    const userDocRef = doc(db, 'users', uid);
    const { data: compactedPayload } = compactPayloadForFirestore(payload);
    const firestoreData = sanitizeForFirestore({
      ...compactedPayload,
      serverUpdatedAt: serverTimestamp(),
      lastSyncClientId: syncClientIdRef.current,
    });

    const sdkWritePromise: Promise<void> = setDoc(userDocRef, firestoreData, { merge: true })
      .catch((err: unknown) => {
        handleFirestoreError(err, OperationType.WRITE, docPath);
        throw err;
      })
      .finally(() => {
        if (inFlightRootWriteRef.current === sdkWritePromise) {
          inFlightRootWriteRef.current = null;
          inFlightRootWriteUidRef.current = null;
        }
      });

    inFlightRootWriteRef.current = sdkWritePromise;
    inFlightRootWriteUidRef.current = uid;

    if (!options?.onSoftStall) {
      await sdkWritePromise;
      return { softStalled: false, writePromise: sdkWritePromise };
    }

    const stallMs = options.softStallMs ?? WRITE_SOFT_STALL_MS;
    let stallTimer: number | null = null;
    const outcome = await new Promise<'settled' | 'stalled'>((resolve, reject) => {
      stallTimer = window.setTimeout(() => {
        stallTimer = null;
        options.onSoftStall?.();
        resolve('stalled');
      }, stallMs);

      sdkWritePromise.then(
        () => {
          if (stallTimer !== null) {
            window.clearTimeout(stallTimer);
            stallTimer = null;
          }
          resolve('settled');
        },
        (err) => {
          if (stallTimer !== null) {
            window.clearTimeout(stallTimer);
            stallTimer = null;
          }
          reject(err);
        }
      );
    });

    return { softStalled: outcome === 'stalled', writePromise: sdkWritePromise };
  };

  // Single unified remote persistence helper with single-flight coalescing & post-confirmation signatures
  const saveAccountSnapshot = async (
    uid: string,
    overrideState?: any,
    options?: {
      force?: boolean;
      immediate?: boolean;
      clearQuotaPause?: boolean;
      allowActiveGateUpload?: boolean;
    }
  ) => {
    if (!uid || uid === 'guest') return;
    const syncTime = Date.now();
    const payload = buildAccountStoragePayload(uid, overrideState, syncTime);
    saveLocalAccountSnapshot(uid, overrideState, payload);

    if (isApplyingRemoteUpdateRef.current) {
      return;
    }

    // Never upload unsent Gate progress while an attempt is active unless explicitly authorized (Pause)
    if (activeGateExamRef.current !== null && !options?.allowActiveGateUpload) {
      dirtyCloudSyncRef.current = true;
      return;
    }

    if (options?.clearQuotaPause) {
      setQuotaPausedState(false);
    }

    const writeSig = computeSyncSignature(payload, payload.gateKeys);

    if (quotaPausedRef.current && !options?.clearQuotaPause) {
      dirtyCloudSyncRef.current = true;
      return;
    }

    // Never start overlapping root setDoc writes while one is still in flight on the SDK
    if (inFlightRootWriteRef.current !== null && inFlightRootWriteUidRef.current === uid) {
      dirtyCloudSyncRef.current = true;
      pendingFollowUpWriteRef.current = true;
      if (options?.immediate) {
        pendingImmediateFlushRef.current = true;
      }
      if (options?.allowActiveGateUpload) {
        pendingAllowActiveGateUploadRef.current = true;
      }
      return;
    }

    const hasQueuedRoot = offlineQueueRef.current.some(
      (q) => q.uid === uid && (q.kind === 'user-snapshot' || q.kind === 'ascension-meta')
    );
    if (!options?.force && writeSig === lastConfirmedSignatureRef.current && !hasQueuedRoot) {
      dirtyCloudSyncRef.current = false;
      const nextStatus = resolveQueueSyncStatus(offlineQueueRef.current);
      if (syncStatus === 'syncing') {
        setSyncStatus(nextStatus);
      }
      return;
    }

    if (isNavigatorOffline()) {
      dirtyCloudSyncRef.current = true;
      enqueueOfflineSyncTask(
        uid,
        { id: 'user-snapshot', kind: 'user-snapshot' },
        new Error('Client is offline'),
        { incrementAttempts: false }
      );
      return;
    }

    const finalizeSuccess = () => {
      if (activeUidRef.current !== uid) return;
      lastConfirmedSignatureRef.current = writeSig;
      lastPushedSignatureRef.current = writeSig;
      lastRemoteSyncTimestampRef.current = syncTime;
      setLastSyncedTime(syncTime);
      removeOfflineQueueItems(uid, (q) => q.kind === 'user-snapshot' || q.kind === 'ascension-meta');
      wasOfflineRef.current = false;
      const latestLiveSig = computeSyncSignature(liveStateRef.current, loadRawGateKeys());
      if (!pendingFollowUpWriteRef.current && latestLiveSig === writeSig) {
        dirtyCloudSyncRef.current = false;
      } else if (latestLiveSig !== writeSig) {
        dirtyCloudSyncRef.current = true;
        if (activeGateExamRef.current === null) {
          pendingFollowUpWriteRef.current = true;
        }
      }
      const nextStatus = resolveQueueSyncStatus(offlineQueueRef.current);
      setSyncStatus(nextStatus);
      if (nextStatus === 'synced') {
        setLastSyncError(null);
      }
    };

    const handleFailure = (e: unknown) => {
      dirtyCloudSyncRef.current = true;
      if (activeUidRef.current !== uid) return;
      enqueueOfflineSyncTask(
        uid,
        { id: 'user-snapshot', kind: 'user-snapshot' },
        e,
        { incrementAttempts: false }
      );
    };

    const scheduleFollowUpIfNeeded = () => {
      const shouldFollowUp = pendingFollowUpWriteRef.current;
      const flushNow = pendingImmediateFlushRef.current || activeGateExamRef.current === null;
      const allowActiveUpload = pendingAllowActiveGateUploadRef.current;
      pendingFollowUpWriteRef.current = false;
      pendingImmediateFlushRef.current = false;
      pendingAllowActiveGateUploadRef.current = false;

      if (!shouldFollowUp || activeUidRef.current !== uid || quotaPausedRef.current || isNavigatorOffline()) {
        return;
      }
      if (activeGateExamRef.current !== null && !allowActiveUpload) {
        // Active Gate attempt in progress: keep changes locally until Pause, Save & Exit, Submit, or Exit Without Saving
        dirtyCloudSyncRef.current = true;
        return;
      }
      if (flushNow) {
        void saveAccountSnapshot(uid, undefined, {
          immediate: true,
          allowActiveGateUpload: allowActiveUpload,
        });
      } else {
        scheduleCloudSync(450);
      }
    };

    try {
      setIsCloudSyncing(true);
      setSyncStatus('syncing');
      const result = await writePayloadToFirestore(uid, payload, {
        softStallMs: WRITE_SOFT_STALL_MS,
        onSoftStall: () => {
          // Unfreeze UI without cancelling or overlapping the underlying SDK write
          setIsCloudSyncing(false);
          setSyncStatus('offline');
          setLastSyncError(
            'Cloud write still pending server acknowledgement — progress is saved locally and will complete automatically once connected.'
          );
        },
      });

      if (result.softStalled) {
        // Attach completion/rejection handlers to the still-running SDK write without overlapping another write
        result.writePromise
          .then(() => {
            finalizeSuccess();
          })
          .catch((lateErr) => {
            handleFailure(lateErr);
          })
          .finally(() => {
            setIsCloudSyncing(false);
            scheduleFollowUpIfNeeded();
          });
        return;
      }

      finalizeSuccess();
      setIsCloudSyncing(false);
      scheduleFollowUpIfNeeded();
    } catch (e) {
      handleFailure(e);
      setIsCloudSyncing(false);
      scheduleFollowUpIfNeeded();
    }
  };

  const flushCloudSyncRef = useRef<
    (options?: {
      immediate?: boolean;
      force?: boolean;
      clearQuotaPause?: boolean;
      allowActiveGateUpload?: boolean;
    }) => Promise<void>
  >(async () => {});
  flushCloudSyncRef.current = async (options) => {
    if (firestoreDebounceTimer.current !== null) {
      window.clearTimeout(firestoreDebounceTimer.current);
      firestoreDebounceTimer.current = null;
    }
    scheduledSyncDeadlineRef.current = null;
    const uid = activeUidRef.current;
    if (!uid || uid === 'guest' || isSwitchingAccountRef.current || isApplyingRemoteUpdateRef.current) {
      return;
    }
    await saveAccountSnapshot(uid, undefined, {
      immediate: options?.immediate ?? true,
      force: options?.force,
      clearQuotaPause: options?.clearQuotaPause,
      allowActiveGateUpload: options?.allowActiveGateUpload,
    });
  };

  const scheduleCloudSync = (delayMs: number = 450, options?: { immediate?: boolean }) => {
    const uid = activeUidRef.current;
    if (!uid || uid === 'guest' || isSwitchingAccountRef.current || isApplyingRemoteUpdateRef.current) {
      return;
    }
    dirtyCloudSyncRef.current = true;
    saveLocalAccountSnapshot(uid);

    // Never upload or schedule timer-based cloud writes while an Ascension Gate attempt is active
    if (activeGateExamRef.current !== null) {
      if (firestoreDebounceTimer.current !== null) {
        window.clearTimeout(firestoreDebounceTimer.current);
        firestoreDebounceTimer.current = null;
        scheduledSyncDeadlineRef.current = null;
      }
      return;
    }

    if (quotaPausedRef.current) {
      return;
    }

    if (inFlightRootWriteRef.current !== null && inFlightRootWriteUidRef.current === uid) {
      pendingFollowUpWriteRef.current = true;
      if (options?.immediate) {
        pendingImmediateFlushRef.current = true;
      }
      return;
    }

    const resolvedDelay = Math.max(40, delayMs);

    if (firestoreDebounceTimer.current !== null) {
      window.clearTimeout(firestoreDebounceTimer.current);
    }
    scheduledSyncDeadlineRef.current = Date.now() + resolvedDelay;
    firestoreDebounceTimer.current = window.setTimeout(() => {
      firestoreDebounceTimer.current = null;
      scheduledSyncDeadlineRef.current = null;
      void flushCloudSyncRef.current({ immediate: Boolean(options?.immediate) });
    }, resolvedDelay);
  };

  // Helper to load snapshot of an account's data
  const loadAccountSnapshot = async (uid: string): Promise<boolean> => {
    if (!uid || uid === 'guest') return false;
    let found = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ACCOUNTS_DATA_PREFIX + uid);
      if (raw) {
        const data = JSON.parse(raw);
        applyAccountData(data, false);
        found = true;
      }
    } catch (e) {
      console.warn('Error loading account snapshot from localStorage', e);
    }

    try {
      setIsCloudSyncing(true);
      setSyncStatus('syncing');
      const { snap, isOffline, errorMessage, rawError, isPermanentError, isQuotaError } = await readUserRootDoc(uid);
      if (isPermanentError) {
        if (isQuotaError) {
          setQuotaPausedState(true);
        }
        setLastSyncError(formatSyncErrorReason(rawError || errorMessage));
        setSyncStatus('error');
        return found;
      }
      if (snap && snap.exists()) {
        const cloudData = snap.data();
        lastServerFetchAtRef.current = Date.now();
        applyAccountData(cloudData, true);
        saveLocalAccountSnapshot(uid, undefined, cloudData);
        if (isOffline) {
          setLastSyncError(formatSyncErrorReason(rawError || errorMessage));
          setSyncStatus('offline');
        } else {
          setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
        }
        setLastSyncedTime(cloudData.lastSyncedAt || Date.now());
        return true;
      }
      if (isOffline) {
        setLastSyncError(formatSyncErrorReason(rawError || errorMessage));
        setSyncStatus('offline');
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setQuotaPausedState(true);
      }
      setLastSyncError(formatSyncErrorReason(err));
      setSyncStatus('error');
    } finally {
      setIsCloudSyncing(false);
    }

    return found;
  };

  // Helper to reset to zero data (good as new) for a new/different Google account
  const resetToZeroData = (displayName: string) => {
    isSwitchingAccountRef.current = true;
    tombstoneCacheRef.current = { studyLogs: {}, examScores: {}, ledgerEntries: {} };
    const freshProfile: UserProfile = {
      name: displayName || '',
      goal: 'TOP 1st PLACER 🥇',
      dailyGoalHours: 4,
      theme: 'dark',
      petSpecies: 'cat',
      termsAnswered: 0,
      problemsAnswered: 0,
    };
    setUserProfile(freshProfile);
    setStudyLogs([]);
    setExamScores([]);
    setLedgerEntries([]);
    setStreak({
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activeDates: [],
      streakShields: 0,
    });
    setCalendarEvents([]);
    setReminders(defaultReminders);
    setAscensionState(createInitialAscensionState());
    saveGateKeys([], { fromRemote: false, exactTombstones: true, source: 'context' });
    queueMicrotask(() => {
      isSwitchingAccountRef.current = false;
      if (activeUidRef.current && activeUidRef.current !== 'guest') {
        void saveAccountSnapshot(activeUidRef.current);
      }
    });
  };

  // Completely erase all previous data stored on this device
  const clearAllDeviceData = () => {
    isSwitchingAccountRef.current = true;
    tombstoneCacheRef.current = { studyLogs: {}, examScores: {}, ledgerEntries: {} };
    clearOfflineRetryTimer();
    offlineQueueRef.current = [];
    setOfflineQueueCount(0);
    setLastSyncError(null);
    setIsSyncRetryPaused(false);
    try {
      localStorage.clear();
    } catch (e) {
      console.warn('Error clearing localStorage', e);
    }
    clearAllGatePdfBlobs().catch(() => {});
    const freshProfile: UserProfile = {
      name: authUser?.displayName || '',
      goal: 'TOP 1st PLACER 🥇',
      dailyGoalHours: 4,
      theme: 'dark',
      petSpecies: 'cat',
      termsAnswered: 0,
      problemsAnswered: 0,
    };
    setUserProfile(freshProfile);
    setStudyLogs([]);
    setExamScores([]);
    setLedgerEntries([]);
    setStreak({
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: '',
      activeDates: [],
      streakShields: 0,
    });
    setCalendarEvents([]);
    setReminders(defaultReminders);
    setFavoriteVerseIds([]);
    setAscensionState(createInitialAscensionState());
    setActiveRankUpEvent(null);
    setCurrentSession(initialSession);
    setGeneralStudySeconds(0);
    setGateTimerSeconds(0);
    saveStoredSeconds(GATE_SYNCED_SECONDS_KEY, 0);
    loggedGateSittingSecondsRef.current.clear();
    submittedGateSittingsRef.current.clear();
    setIsGateTimerRunning(false);
    activeGateExamRef.current = null;
    setActiveGateExam(null);
    setLastGateSummary(null);
    setPendingGateTopicId(null);
    activeMonarchDomainRef.current = null;
    setActiveMonarchDomain(null);
    setLastMonarchSummary(null);
    loggedMonarchSittingSecondsRef.current.clear();
    submittedMonarchSittingsRef.current.clear();
    monarchAutoCompletedRef.current = false;
    setAutoSwitchSoundProfileState(false);
    setActiveAmbientProfile(null);
    setAmbientProfiles(DEFAULT_AMBIENT_PROFILES);
    setNotifications([]);
    queueMicrotask(() => {
      isSwitchingAccountRef.current = false;
    });
    showToast('🗑️ All device data erased successfully.');
  };

  // Debounce ref for background Firestore synchronization
  const firestoreDebounceTimer = useRef<number | null>(null);
  // Real-time Firestore snapshot listener unsubscribe ref
  const firestoreSnapshotUnsubRef = useRef<(() => void) | null>(null);
  const ascensionClaimsUnsubRef = useRef<(() => void) | null>(null);
  // Timestamp tracker to avoid redundant re-renders from our own writes
  const lastRemoteSyncTimestampRef = useRef<number>(0);

  // Non-destructive cloud + local data union merge function with tombstone preservation & conflict resolution
  const mergeCloudAndLocalState = (cloudData: any, localData: any, user: FirebaseUser | AppAuthUser) => {
    const cutoff = Date.now() - TOMBSTONE_TTL_MS;
    const reconcileRecords = <T extends { timestamp: number; updatedAt?: number; version?: number; isDeleted?: boolean }>(
      cloud: T,
      local: T
    ): T => {
      const cloudTime = cloud.updatedAt || cloud.timestamp || 0;
      const localTime = local.updatedAt || local.timestamp || 0;
      const cloudVer = cloud.version || 1;
      const localVer = local.version || 1;

      if (local.updatedAt && (!cloud.updatedAt || local.updatedAt > cloud.updatedAt)) {
        return { ...cloud, ...local };
      }
      if (localTime > cloudTime) {
        return { ...cloud, ...local };
      }
      if (localVer > cloudVer && localTime >= cloudTime) {
        return { ...cloud, ...local };
      }

      return { ...local, ...cloud };
    };

    const mergeRecordList = <T extends { id?: string | number; timestamp: number; updatedAt?: number; version?: number; isDeleted?: boolean; date?: string }>(
      cloudList: T[],
      localActiveList: T[],
      bucket: 'studyLogs' | 'examScores' | 'ledgerEntries'
    ): T[] => {
      const map = new Map<string, T>();
      const localWithTombstones = attachTombstones(bucket, localActiveList as any[]) as unknown as T[];

      for (const c of cloudList) {
        if (!c) continue;
        const key =
          c.id !== undefined && c.id !== null && String(c.id).length > 0
            ? String(c.id)
            : `${c.date || ''}_${c.timestamp}`;
        map.set(key, c);
      }
      for (const l of localWithTombstones) {
        if (!l) continue;
        const key =
          l.id !== undefined && l.id !== null && String(l.id).length > 0
            ? String(l.id)
            : `${l.date || ''}_${l.timestamp}`;
        const existing = map.get(key);
        if (!existing) {
          map.set(key, l);
        } else {
          map.set(key, reconcileRecords(existing, l));
        }
      }

      return Array.from(map.values())
        .filter((item) => !item.isDeleted || (item.updatedAt || item.timestamp || 0) >= cutoff)
        .sort((a, b) => b.timestamp - a.timestamp);
    };

    // 1. Logs, Exam Scores, Ledger (preserve <30d tombstones in payload so deletes sync reliably)
    const mergedLogs = mergeRecordList<StudyLogRecord>(
      Array.isArray(cloudData?.studyLogs) ? cloudData.studyLogs : [],
      Array.isArray(localData?.studyLogs) ? localData.studyLogs : [],
      'studyLogs'
    );
    const mergedScores = mergeRecordList<ExamScoreRecord>(
      Array.isArray(cloudData?.examScores) ? cloudData.examScores : [],
      Array.isArray(localData?.examScores) ? localData.examScores : [],
      'examScores'
    );
    const mergedLedger = mergeRecordList<LedgerEntry>(
      Array.isArray(cloudData?.ledgerEntries) ? cloudData.ledgerEntries : [],
      Array.isArray(localData?.ledgerEntries) ? localData.ledgerEntries : [],
      'ledgerEntries'
    );

    // 2. Streak: union of active dates, max of streaks
    const cloudStreak = cloudData?.streak || { currentStreak: 0, longestStreak: 0, activeDates: [] };
    const localStreak = localData?.streak || { currentStreak: 0, longestStreak: 0, activeDates: [] };
    const allDates = Array.from(new Set([...(cloudStreak.activeDates || []), ...(localStreak.activeDates || [])]));
    const mergedStreak: StreakState = {
      currentStreak: Math.max(cloudStreak.currentStreak || 0, localStreak.currentStreak || 0),
      longestStreak: Math.max(cloudStreak.longestStreak || 0, localStreak.longestStreak || 0),
      lastActiveDate: [cloudStreak.lastActiveDate, localStreak.lastActiveDate].filter(Boolean).sort().pop() || '',
      activeDates: allDates,
      streakShields: Math.max(cloudStreak.streakShields || 0, localStreak.streakShields || 0),
    };

    // 3. Calendar Events: union by id or `${date}_${title}`
    const eventMap = new Map<string, CalendarEvent>();
    const cloudEvents = Array.isArray(cloudData?.calendarEvents) ? cloudData.calendarEvents : [];
    const localEvents = Array.isArray(localData?.calendarEvents) ? localData.calendarEvents : [];
    [...cloudEvents, ...localEvents].forEach((ev: CalendarEvent) => {
      if (!ev) return;
      const key =
        ev.id !== undefined && ev.id !== null && String(ev.id).length > 0
          ? String(ev.id)
          : `${ev.date}_${ev.title}`;
      const existing = eventMap.get(key);
      if (!existing) {
        eventMap.set(key, ev);
      } else {
        eventMap.set(key, { ...existing, ...ev });
      }
    });
    const mergedEvents = Array.from(eventMap.values());

    // 4. User Profile
    const cloudProfile = cloudData?.userProfile || {};
    const localProfile = localData?.userProfile || {};
    const isCloudNewer = (cloudData?.lastSyncedAt || 0) > (localData?.lastSyncedAt || 0);
    const resolvedExamDate = isCloudNewer
      ? (cloudProfile.examDate || localProfile.examDate || '2027-04-18')
      : (localProfile.examDate || cloudProfile.examDate || '2027-04-18');

    const mergedProfile: UserProfile = {
      ...localProfile,
      ...cloudProfile,
      name: cloudProfile.name || localProfile.name || user.displayName || '',
      goal: cloudProfile.goal || localProfile.goal || 'TOP 1st PLACER 🥇',
      examDate: resolvedExamDate,
      dailyGoalHours: cloudProfile.dailyGoalHours || localProfile.dailyGoalHours || 4,
      theme: localProfile.theme || cloudProfile.theme || 'dark',
      petSpecies: localProfile.petSpecies || cloudProfile.petSpecies || 'cat',
      termsAnswered: Math.max(localProfile.termsAnswered || 0, cloudProfile.termsAnswered || 0),
      problemsAnswered: Math.max(localProfile.problemsAnswered || 0, cloudProfile.problemsAnswered || 0),
    };

    // 5. Reminders, Verses, Ascension State, Gate Keys Metadata & Gate Timer Seconds
    const mergedReminders = (cloudData?.reminders && cloudData.reminders.length > 0) ? cloudData.reminders : (localData?.reminders || defaultReminders);
    const mergedVerses = Array.from(new Set([...(cloudData?.favoriteVerseIds || []), ...(localData?.favoriteVerseIds || [])]));
    const mergedAscension = mergeAscensionStates(cloudData?.ascensionState, localData?.ascensionState);
    const mergedGateKeys = mergeGateKeysMetadata(cloudData?.gateKeys, loadRawGateKeys());
    const mergedGateTimerSeconds = Math.max(
      typeof cloudData?.gateTimerSeconds === 'number' && Number.isFinite(cloudData.gateTimerSeconds)
        ? Math.floor(cloudData.gateTimerSeconds)
        : 0,
      typeof localData?.gateTimerSeconds === 'number' && Number.isFinite(localData.gateTimerSeconds)
        ? Math.floor(localData.gateTimerSeconds)
        : 0,
      gateTimerSecondsRef.current,
      loadStoredSeconds(GATE_TIMER_SECONDS_KEY)
    );

    return {
      uid: user.uid,
      email: user.email || null,
      displayName: user.displayName || mergedProfile.name || null,
      photoURL: user.photoURL || null,
      lastSyncedAt: Date.now(),
      lastSyncClientId: syncClientIdRef.current,
      userProfile: mergedProfile,
      studyLogs: mergedLogs,
      examScores: mergedScores,
      ledgerEntries: mergedLedger,
      streak: mergedStreak,
      calendarEvents: mergedEvents,
      reminders: mergedReminders,
      favoriteVerseIds: mergedVerses,
      ascensionState: mergedAscension,
      gateKeys: mergedGateKeys,
      gateTimerSeconds: mergedGateTimerSeconds,
    };
  };

  // Keep live ref of current device state to prevent stale closures
  const liveStateRef = useRef({
    userProfile,
    studyLogs,
    examScores,
    ledgerEntries,
    streak,
    calendarEvents,
    reminders,
    favoriteVerseIds,
    ascensionState,
  });

  // Always keep liveStateRef synchronously updated with current render values
  liveStateRef.current = {
    userProfile,
    studyLogs,
    examScores,
    ledgerEntries,
    streak,
    calendarEvents,
    reminders,
    favoriteVerseIds,
    ascensionState,
  };

  // Single debounced persistence when local states change (zero duplicate double-writes)
  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    if (isApplyingRemoteUpdateRef.current) {
      isApplyingRemoteUpdateRef.current = false;
      return;
    }

    const uid = activeUidRef.current;
    if (!uid || uid === 'guest') return;

    const currentSnapshot = {
      userProfile,
      studyLogs,
      examScores,
      ledgerEntries,
      streak,
      calendarEvents,
      reminders,
      favoriteVerseIds,
      ascensionState,
    };

    const sig = computeSyncSignature(currentSnapshot);
    if (sig === lastAppliedSignatureRef.current && !dirtyCloudSyncRef.current) {
      return;
    }

    scheduleCloudSync(450);
  }, [userProfile, studyLogs, examScores, ledgerEntries, streak, calendarEvents, reminders, favoriteVerseIds, ascensionState]);

  // Trigger cloud sync when Gate Keys metadata changes locally (deferred while a Gate attempt is active)
  useEffect(() => {
    const handleGateKeysChanged = (event: Event) => {
      const custom = event as CustomEvent<{ fromRemote?: boolean; immediate?: boolean }>;
      if (custom.detail?.fromRemote) return;
      const uid = activeUidRef.current;
      if (!uid || uid === 'guest' || isSwitchingAccountRef.current || isApplyingRemoteUpdateRef.current) {
        return;
      }
      if (activeGateExamRef.current !== null) {
        dirtyCloudSyncRef.current = true;
        saveLocalAccountSnapshot(uid);
        return;
      }
      if (custom.detail?.immediate) {
        void flushCloudSyncRef.current({ immediate: true });
      } else {
        scheduleCloudSync(350);
      }
    };
    window.addEventListener('cele_gate_keys_updated', handleGateKeysChanged);
    return () => window.removeEventListener('cele_gate_keys_updated', handleGateKeysChanged);
  }, []);

  // Firebase Auth State Listener with Seamless Auto-Save & Cross-Device Cloud Sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firestoreSnapshotUnsubRef.current) {
        firestoreSnapshotUnsubRef.current();
        firestoreSnapshotUnsubRef.current = null;
      }
      if (ascensionClaimsUnsubRef.current) {
        ascensionClaimsUnsubRef.current();
        ascensionClaimsUnsubRef.current = null;
      }

      if (firebaseUser) {
        const isAnon = firebaseUser.isAnonymous;
        const appUser: AppAuthUser = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          isAnonymous: isAnon,
        };
        setAuthUser(appUser);

        if (!isAnon) {
          activeUidRef.current = firebaseUser.uid;
          setIsSyncDataPending(false);
          clearOfflineRetryTimer();
          lastConfirmedSignatureRef.current = '';
          const persistedQueue = loadOfflineSyncQueue(firebaseUser.uid);
          const hasPersistedQuotaPause = persistedQueue.some(
            (q) =>
              q.errorCategory === 'quota' ||
              isQuotaExceededError(q.errorCode || q.lastError)
          );
          setQuotaPausedState(hasPersistedQuotaPause);
          offlineQueueRef.current = persistedQueue;
          setOfflineQueueCount(persistedQueue.length);
          syncQueueDiagnostics(persistedQueue);

          // Skip automatic startup server fetch/writes when a persisted quota pause is active
          if (hasPersistedQuotaPause) {
            try {
              const raw = localStorage.getItem(STORAGE_KEYS.ACCOUNTS_DATA_PREFIX + firebaseUser.uid);
              if (raw) {
                applyAccountData(JSON.parse(raw), false);
              }
            } catch {}
            setSyncStatus('error');
            return;
          }

          // 1. Fetch & reconcile cloud root doc + isolated ascension_claims subcollection
          try {
            setIsCloudSyncing(true);
            setSyncStatus('syncing');
            const [rootResult, subClaims] = await Promise.all([
              readUserRootDoc(firebaseUser.uid),
              fetchSubcollectionClaims(firebaseUser.uid),
            ]);
            if (rootResult.isPermanentError) {
              throw rootResult.rawError || new Error(rootResult.errorMessage || 'Cloud permission or quota error');
            }
            const snap: any = rootResult.snap;
            const current = liveStateRef.current;

            const rawCloud = snap && snap.exists() ? snap.data() : {};
            if (!rootResult.isOffline) {
              lastServerFetchAtRef.current = Date.now();
            }
            const cloudAscensionWithSub = mergeAscensionStates(
              { ...(rawCloud?.ascensionState || {}), topicClaims: subClaims },
              rawCloud?.ascensionState
            );
            const mergedPayload = mergeCloudAndLocalState(
              { ...rawCloud, ascensionState: cloudAscensionWithSub },
              current,
              firebaseUser
            );

            // Apply merged dataset locally & persist local snapshot
            applyAccountData(mergedPayload, true);
            saveLocalAccountSnapshot(firebaseUser.uid, undefined, mergedPayload);

            const claimsToBackfill: Record<string, AscensionTopicClaim> = {};
            for (const [topicId, mergedClaim] of Object.entries(
              (mergedPayload.ascensionState?.topicClaims || {}) as Record<string, AscensionTopicClaim>
            )) {
              const remoteSub = subClaims[topicId];
              if (!remoteSub || TIER_ORDER[mergedClaim.tier] > TIER_ORDER[remoteSub.tier]) {
                claimsToBackfill[topicId] = mergedClaim;
              }
            }
            if (Object.keys(claimsToBackfill).length > 0 && !quotaPausedRef.current) {
              backfillClaimsToSubcollection(firebaseUser.uid, claimsToBackfill).catch((err) => {
                enqueueOfflineSyncTask(
                  firebaseUser.uid,
                  {
                    id: 'ascension-backfill',
                    kind: 'ascension-backfill',
                    claimsMap: claimsToBackfill,
                  },
                  err
                );
              });
            }

            // Write merged baseline to Firestore if online and cloud didn't exist or merged added local records
            const cloudSig = computeSyncSignature(rawCloud || {}, Array.isArray(rawCloud?.gateKeys) ? rawCloud.gateKeys : []);
            const mergedSig = computeSyncSignature(mergedPayload, mergedPayload.gateKeys);
            const hasQueuedSnapshot = offlineQueueRef.current.some((q) => q.kind === 'user-snapshot');
            if (!snap || !snap.exists() || cloudSig !== mergedSig || hasQueuedSnapshot) {
              lastPushedSignatureRef.current = mergedSig;
              try {
                await writePayloadToFirestore(firebaseUser.uid, mergedPayload);
                lastConfirmedSignatureRef.current = mergedSig;
                dirtyCloudSyncRef.current = false;
                removeOfflineQueueItems(firebaseUser.uid, (q) => q.kind === 'user-snapshot');
              } catch (writeErr) {
                dirtyCloudSyncRef.current = true;
                enqueueOfflineSyncTask(
                  firebaseUser.uid,
                  { id: 'user-snapshot', kind: 'user-snapshot' },
                  writeErr
                );
                if (!isTransientOfflineError(writeErr)) {
                  throw writeErr;
                }
              }
            } else {
              lastConfirmedSignatureRef.current = mergedSig;
            }
            lastRemoteSyncTimestampRef.current = mergedPayload.lastSyncedAt;
            setLastSyncedTime(mergedPayload.lastSyncedAt);
            if (rootResult.isOffline || dirtyCloudSyncRef.current) {
              wasOfflineRef.current = true;
              if ((rootResult.rawError || rootResult.errorMessage) && !lastSyncError) {
                setLastSyncError(formatSyncErrorReason(rootResult.rawError || rootResult.errorMessage));
              }
              setSyncStatus(
                offlineQueueRef.current.length > 0 ? resolveQueueSyncStatus(offlineQueueRef.current) : 'offline'
              );
            } else {
              wasOfflineRef.current = false;
              const nextStatus = resolveQueueSyncStatus(offlineQueueRef.current);
              setSyncStatus(nextStatus);
              if (nextStatus === 'synced') {
                setLastSyncError(null);
              }
              const activeSessionCount = (mergedPayload.studyLogs || []).filter((l: any) => !l.isDeleted).length;
              showToast(`✓ Cloud Synced: ${activeSessionCount} study sessions & streak updated`);
              if (offlineQueueRef.current.length > 0 && nextStatus === 'offline') {
                void processOfflineQueueRef.current({ forceResetBackoff: true, silent: true });
              }
            }
          } catch (err) {
            if (isDuplicateTargetOrAlreadyExistsError(err)) {
              void resetFirestoreNetworkTransport();
              removeOfflineQueueItems(firebaseUser.uid, (q) => q.kind === 'user-snapshot');
              setLastSyncError(null);
              setIsSyncRetryPaused(quotaPausedRef.current);
              setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
            } else if (isQuotaExceededError(err)) {
              enqueueOfflineSyncTask(
                firebaseUser.uid,
                { id: 'user-snapshot', kind: 'user-snapshot' },
                err
              );
            } else if (isTransientOfflineError(err)) {
              enqueueOfflineSyncTask(
                firebaseUser.uid,
                { id: 'user-snapshot', kind: 'user-snapshot' },
                err
              );
            } else {
              enqueueOfflineSyncTask(
                firebaseUser.uid,
                { id: 'user-snapshot', kind: 'user-snapshot' },
                err
              );
            }
          } finally {
            setIsCloudSyncing(false);
          }

          // 2. Real-time root user listener with metadata & self-echo suppression
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          firestoreSnapshotUnsubRef.current = onSnapshot(
            userDocRef,
            { includeMetadataChanges: true },
            (docSnap) => {
              if (isNavigatorOffline()) {
                wasOfflineRef.current = true;
                setSyncStatus(
                  offlineQueueRef.current.length > 0
                    ? resolveQueueSyncStatus(offlineQueueRef.current)
                    : 'offline'
                );
                return;
              }
              if (docSnap.metadata.hasPendingWrites) {
                if (offlineQueueRef.current.length === 0 && !isProcessingOfflineQueueRef.current) {
                  setSyncStatus('syncing');
                }
                return;
              }
              const queueHasEligibleRetry = offlineQueueRef.current.some(
                (q) =>
                  q.attempts <= MAX_AUTO_RETRY_ATTEMPTS &&
                  !isNonRetryableSyncErrorMessage(q.lastError) &&
                  (q.nextRetryAt || 0) <= Date.now()
              );
              if (
                !docSnap.metadata.fromCache &&
                !activeGateExamRef.current &&
                queueHasEligibleRetry &&
                !isProcessingOfflineQueueRef.current
              ) {
                void processOfflineQueueRef.current({ silent: true });
              }
              wasOfflineRef.current = false;
              setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
              if (!docSnap.exists()) return;

              const remote = docSnap.data();
              if (!remote) return;

              const remoteTime = remote.lastSyncedAt || Date.now();
              lastRemoteSyncTimestampRef.current = remoteTime;
              setLastSyncedTime(remoteTime);

              // Skip expensive merge/re-render when snapshot confirmation echoes our own tab write
              if (remote.lastSyncClientId === syncClientIdRef.current) {
                return;
              }

              const latestLocal = liveStateRef.current;
              const autoMerged = mergeCloudAndLocalState(remote, latestLocal, firebaseUser);
              const mergedSig = computeSyncSignature(autoMerged, autoMerged.gateKeys);
              const localSig = computeSyncSignature(latestLocal, loadRawGateKeys());

              if (mergedSig !== localSig) {
                applyAccountData(autoMerged, true);
                saveLocalAccountSnapshot(firebaseUser.uid, undefined, autoMerged);
              }
            },
            (listenerErr) => {
              if (isDuplicateTargetOrAlreadyExistsError(listenerErr)) {
                void resetFirestoreNetworkTransport();
                const nextStatus = resolveQueueSyncStatus(offlineQueueRef.current);
                setSyncStatus(nextStatus);
                if (nextStatus === 'synced') {
                  setLastSyncError(null);
                  setIsSyncRetryPaused(quotaPausedRef.current);
                }
                return;
              }
              handleFirestoreError(listenerErr, OperationType.GET, `users/${firebaseUser.uid}`);
              if (isQuotaExceededError(listenerErr)) {
                setQuotaPausedState(true);
              }
              setLastSyncError(formatSyncErrorReason(listenerErr));
              if (isTransientOfflineError(listenerErr)) {
                wasOfflineRef.current = true;
                setSyncStatus('offline');
              } else {
                setSyncStatus('error');
              }
            }
          );

          // 3. Real-time subcollection listener for users/{uid}/ascension_claims
          ascensionClaimsUnsubRef.current = subscribeSubcollectionClaims(
            firebaseUser.uid,
            (remoteSubClaims, hasPendingWrites) => {
              if (isNavigatorOffline()) {
                return;
              }
              if (hasPendingWrites) {
                if (offlineQueueRef.current.length === 0 && !isProcessingOfflineQueueRef.current) {
                  setSyncStatus('syncing');
                }
                return;
              }
              if (Object.keys(remoteSubClaims).length === 0) return;
              const latestLocalAscension = liveStateRef.current.ascensionState;
              const mergedAsc = mergeAscensionStates(
                { ...latestLocalAscension, topicClaims: remoteSubClaims },
                latestLocalAscension
              );
              const prevClaimKeys = Object.keys(latestLocalAscension.topicClaims || {});
              const nextClaimKeys = Object.keys(mergedAsc.topicClaims || {});
              const hasClaimDelta =
                prevClaimKeys.length !== nextClaimKeys.length ||
                nextClaimKeys.some((k) => {
                  const a = latestLocalAscension.topicClaims[k];
                  const b = mergedAsc.topicClaims[k];
                  return (
                    !a ||
                    a.tier !== b.tier ||
                    a.updatedAt !== b.updatedAt ||
                    a.version !== b.version ||
                    a.verificationSource !== b.verificationSource ||
                    a.bestGateScore !== b.bestGateScore ||
                    a.gateClearedAt !== b.gateClearedAt ||
                    a.gateId !== b.gateId ||
                    Boolean(a.isDeleted) !== Boolean(b.isDeleted)
                  );
                });

              if (hasClaimDelta) {
                isApplyingRemoteUpdateRef.current = true;
                const nextSnapshot = {
                  ...liveStateRef.current,
                  ascensionState: mergedAsc,
                };
                liveStateRef.current = nextSnapshot;
                lastAppliedSignatureRef.current = computeSyncSignature(nextSnapshot);
                setAscensionState(mergedAsc);
                try {
                  localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(mergedAsc));
                } catch {}
                queueMicrotask(() => {
                  isApplyingRemoteUpdateRef.current = false;
                });
              }
            }
          );
        } else {
          activeUidRef.current = 'guest';
          clearOfflineRetryTimer();
          offlineQueueRef.current = [];
          setOfflineQueueCount(0);
          setLastSyncError(null);
          setIsSyncRetryPaused(false);
          setIsSyncDataPending(false);
          setSyncStatus('local');
        }
      } else {
        setAuthUser(null);
        activeUidRef.current = 'guest';
        clearOfflineRetryTimer();
        setQuotaPausedState(false);
        offlineQueueRef.current = [];
        setOfflineQueueCount(0);
        setLastSyncError(null);
        setIsSyncRetryPaused(false);
        setIsSyncDataPending(false);
        setSyncStatus('local');
      }
    });

    return () => {
      unsubscribe();
      clearOfflineRetryTimer();
      if (firestoreSnapshotUnsubRef.current) {
        firestoreSnapshotUnsubRef.current();
        firestoreSnapshotUnsubRef.current = null;
      }
      if (ascensionClaimsUnsubRef.current) {
        ascensionClaimsUnsubRef.current();
        ascensionClaimsUnsubRef.current = null;
      }
    };
  }, []);

  // Build latest presence snapshot ref so countdown minute ticks never tear down/restart the heartbeat timer
  const equippedPresenceAchievement = ascensionMetrics.unlockedAchievements.find(
    (a) => a.id === ascensionState.equippedTitleId
  );
  const resolvedPresenceTitle =
    equippedPresenceAchievement?.unlockableHunterTitle || ascensionMetrics.effectiveRank.rankTitle;
  const activePresenceRemainingMins =
    currentSession.isActive && !currentSession.isPaused
      ? Math.ceil(currentSession.remainingSeconds / 60)
      : null;

  const latestPresenceUserRef = useRef<Parameters<typeof presenceService.setUserPresence>[0]>(null);
  latestPresenceUserRef.current =
    authUser && !authUser.isAnonymous
      ? {
          uid: authUser.uid,
          displayName: authUser.displayName || userProfile.name,
          email: null,
          photoURL: authUser.photoURL,
          nickname: userProfile.nickname || userProfile.name || 'Engineer',
          avatarId: userProfile.avatarId || null,
          studyArea: currentSession.area || 'PSAD',
          streakDays: streak.currentStreak || 0,
          isStudying: currentSession.isActive && !currentSession.isPaused,
          sessionTitle: currentSession.isActive ? `${currentSession.shift} • ${currentSession.area}` : null,
          currentShift: currentSession.shift,
          remainingMinutes: activePresenceRemainingMins,
          petSpecies: userProfile.petSpecies || 'cat',
          ascensionRankId: ascensionMetrics.effectiveRank.id,
          ascensionTitle: resolvedPresenceTitle,
        }
      : null;

  // Effect 1: Lifetime heartbeat interval bound only to authenticated session UID
  useEffect(() => {
    if (authUser && !authUser.isAnonymous) {
      const cleanup = presenceService.startPresenceHeartbeat(() => latestPresenceUserRef.current);
      return cleanup;
    }
  }, [authUser?.uid, authUser?.isAnonymous]);

  // Effect 2: Immediate transition ping only when meaningful presence fields change (deduplicated in presenceService)
  useEffect(() => {
    if (authUser && !authUser.isAnonymous && latestPresenceUserRef.current) {
      void presenceService.setUserPresence(latestPresenceUserRef.current, true);
    }
  }, [
    authUser?.uid,
    authUser?.isAnonymous,
    userProfile.name,
    userProfile.nickname,
    userProfile.avatarId,
    userProfile.petSpecies,
    currentSession.isActive,
    currentSession.isPaused,
    currentSession.area,
    currentSession.shift,
    streak.currentStreak,
    ascensionMetrics.effectiveRank.id,
    resolvedPresenceTitle,
  ]);

  // Process queued offline Firebase sync tasks sequentially with exponential backoff on transient failures
  const processOfflineQueue = async (options?: { forceResetBackoff?: boolean; silent?: boolean }) => {
    const uid = activeUidRef.current;
    const currentAuthUser = authUserRef.current;
    if (
      !uid ||
      uid === 'guest' ||
      !currentAuthUser ||
      currentAuthUser.isAnonymous ||
      isSwitchingAccountRef.current ||
      isProcessingOfflineQueueRef.current
    ) {
      return;
    }

    if (offlineQueueRef.current.length === 0) {
      return;
    }

    if (activeGateExamRef.current !== null) {
      if (!options?.silent) {
        showToast('⚔️ Active Ascension Gate in progress — Pause, Save & Exit, or Submit Gate to upload progress.');
      }
      return;
    }

    if (quotaPausedRef.current && !options?.forceResetBackoff) {
      return;
    }

    if (isNavigatorOffline()) {
      wasOfflineRef.current = true;
      setSyncStatus('offline');
      return;
    }

    if (inFlightRootWriteRef.current !== null && inFlightRootWriteUidRef.current === uid) {
      if (!options?.silent) {
        showToast('Cloud sync write is still awaiting server acknowledgement.');
      }
      return;
    }

    const now = Date.now();
    let hadStuckDuplicateItem = false;
    let workingQueue = offlineQueueRef.current.map((item) => {
      if (isDuplicateTargetOrAlreadyExistsError(item.lastError)) {
        hadStuckDuplicateItem = true;
      }
      return options?.forceResetBackoff && item.uid === uid
        ? {
            ...item,
            attempts: 1,
            nextRetryAt: now,
            lastError: undefined,
            errorCode: undefined,
            errorCategory: undefined,
          }
        : { ...item };
    });
    if (options?.forceResetBackoff) {
      setQuotaPausedState(false);
      setOfflineQueueForUid(uid, workingQueue);
      setLastSyncError(null);
    }

    const dueItems = workingQueue.filter(
      (item) =>
        item.uid === uid &&
        (options?.forceResetBackoff ||
          (!options?.silent && item.attempts <= MAX_AUTO_RETRY_ATTEMPTS + 1) ||
          (item.attempts <= MAX_AUTO_RETRY_ATTEMPTS &&
            item.errorCategory !== 'quota' &&
            item.errorCategory !== 'permission' &&
            item.errorCategory !== 'invalid-argument' &&
            !isNonRetryableSyncErrorMessage(item.errorCode || item.lastError) &&
            (item.nextRetryAt || 0) <= now))
    );

    if (dueItems.length === 0) {
      scheduleOfflineQueueRetry(uid, workingQueue);
      return;
    }

    clearOfflineRetryTimer();
    isProcessingOfflineQueueRef.current = true;
    setIsCloudSyncing(true);
    setSyncStatus('syncing');

    const kindOrder: Record<OfflineSyncTaskKind, number> = {
      'ascension-claim': 1,
      'ascension-backfill': 2,
      'ascension-meta': 3,
      'user-snapshot': 4,
    };
    const orderedDueItems = [...dueItems].sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind]);

    let processedCount = 0;
    let hadTransientFailure = false;
    let hadPermanentFailure = false;
    let latestFailureError: unknown = null;

    try {
      if (!options?.silent || options?.forceResetBackoff) {
        try {
          await auth.currentUser?.getIdToken(true);
        } catch {}
      }
      if (hadStuckDuplicateItem || options?.forceResetBackoff) {
        await resetFirestoreNetworkTransport();
      } else {
        try {
          await enableNetwork(db);
        } catch {}
      }

      for (const task of orderedDueItems) {
        if (activeUidRef.current !== uid || isNavigatorOffline()) {
          hadTransientFailure = true;
          latestFailureError = new Error('Device reports no internet connection right now.');
          break;
        }

        if (quotaPausedRef.current) {
          hadPermanentFailure = true;
          break;
        }

        try {
          if (task.kind === 'ascension-claim' && task.topicId) {
            const liveClaim = liveStateRef.current.ascensionState?.topicClaims?.[task.topicId];
            const targetClaim =
              liveClaim && task.claim
                ? TIER_ORDER[liveClaim.tier] > TIER_ORDER[task.claim.tier] ||
                  (liveClaim.updatedAt || 0) >= (task.claim.updatedAt || 0)
                  ? liveClaim
                  : task.claim
                : liveClaim || task.claim;
            if (targetClaim) {
              await syncAscensionClaimToSubcollection(uid, targetClaim);
            }
          } else if (task.kind === 'ascension-backfill' && task.claimsMap) {
            await backfillClaimsToSubcollection(uid, task.claimsMap);
          } else if (task.kind === 'ascension-meta') {
            await updateAscensionMetaOnUserDoc(
              uid,
              liveStateRef.current.ascensionState,
              syncClientIdRef.current
            );
          } else if (task.kind === 'user-snapshot') {
            if (firestoreDebounceTimer.current !== null) {
              window.clearTimeout(firestoreDebounceTimer.current);
              firestoreDebounceTimer.current = null;
              scheduledSyncDeadlineRef.current = null;
            }
            const [rootResult, subClaims] = await Promise.all([
              readUserRootDoc(uid),
              fetchSubcollectionClaims(uid),
            ]);
            if (rootResult.isPermanentError) {
              throw rootResult.rawError || new Error(rootResult.errorMessage || 'Cloud permission or quota error');
            }
            if (rootResult.isOffline) {
              throw rootResult.rawError || new Error(rootResult.errorMessage || 'Server unreachable during offline queue snapshot reconciliation');
            }
            lastServerFetchAtRef.current = Date.now();
            const cloudData = rootResult.snap && rootResult.snap.exists() ? rootResult.snap.data() : {};
            const cloudAscensionWithSub = mergeAscensionStates(
              { ...(cloudData?.ascensionState || {}), topicClaims: subClaims },
              cloudData?.ascensionState
            );
            const mergedPayload = mergeCloudAndLocalState(
              { ...cloudData, ascensionState: cloudAscensionWithSub },
              liveStateRef.current,
              currentAuthUser
            );
            applyAccountData(mergedPayload, true);
            saveLocalAccountSnapshot(uid, undefined, mergedPayload);
            lastRemoteSyncTimestampRef.current = mergedPayload.lastSyncedAt;
            setLastSyncedTime(mergedPayload.lastSyncedAt);
            const mergedSig = computeSyncSignature(mergedPayload, mergedPayload.gateKeys);
            lastPushedSignatureRef.current = mergedSig;
            await writePayloadToFirestore(uid, mergedPayload);
            lastConfirmedSignatureRef.current = mergedSig;
            dirtyCloudSyncRef.current = false;
          }

          workingQueue = workingQueue.filter((q) => q.id !== task.id);
          setOfflineQueueForUid(uid, workingQueue);
          processedCount++;
        } catch (taskErr) {
          if (isDuplicateTargetOrAlreadyExistsError(taskErr)) {
            await resetFirestoreNetworkTransport();
            workingQueue = workingQueue.filter((q) => q.id !== task.id);
            setOfflineQueueForUid(uid, workingQueue);
            processedCount++;
            continue;
          }

          latestFailureError = taskErr;
          const parsedErr = classifySyncError(taskErr);
          const rawErrString = formatRawFirebaseError(taskErr);

          if (parsedErr.category === 'quota') {
            setQuotaPausedState(true);
            clearOfflineRetryTimer();
            workingQueue = workingQueue.map((q) =>
              q.id === task.id
                ? {
                    ...q,
                    attempts: MAX_AUTO_RETRY_ATTEMPTS + 1,
                    updatedAt: Date.now(),
                    lastError: rawErrString,
                    errorCode: parsedErr.code || 'resource-exhausted',
                    errorCategory: 'quota' as const,
                  }
                : q
            );
            setOfflineQueueForUid(uid, workingQueue);
            hadPermanentFailure = true;
            break;
          } else if (parsedErr.category === 'transient-network' || isNavigatorOffline()) {
            workingQueue = upsertOfflineSyncQueueItem(
              workingQueue,
              {
                id: task.id,
                uid: task.uid,
                kind: task.kind,
                topicId: task.topicId,
                claim: task.claim,
                claimsMap: task.claimsMap,
                lastError: rawErrString,
                errorCode: parsedErr.code || undefined,
                errorCategory: 'transient-network',
              },
              { incrementAttempts: true }
            );
            setOfflineQueueForUid(uid, workingQueue);
            hadTransientFailure = true;
            break;
          } else {
            workingQueue = workingQueue.map((q) =>
              q.id === task.id
                ? {
                    ...q,
                    attempts: MAX_AUTO_RETRY_ATTEMPTS + 1,
                    updatedAt: Date.now(),
                    lastError: rawErrString,
                    errorCode: parsedErr.code || undefined,
                    errorCategory: parsedErr.category,
                  }
                : q
            );
            setOfflineQueueForUid(uid, workingQueue);
            hadPermanentFailure = true;
            break;
          }
        }
      }

      if (workingQueue.length === 0 && !hadTransientFailure && !hadPermanentFailure) {
        dirtyCloudSyncRef.current = false;
        wasOfflineRef.current = false;
        setQuotaPausedState(false);
        setLastSyncError(null);
        setSyncStatus('synced');
        setLastSyncedTime(Date.now());
        if (processedCount > 0) {
          showToast(
            `✓ Connection restored — synced ${processedCount} queued offline update${
              processedCount === 1 ? '' : 's'
            } to Google Cloud!`
          );
        }
      } else if (hadPermanentFailure) {
        const reason = formatSyncErrorReason(latestFailureError);
        setLastSyncError(reason);
        setSyncStatus('error');
        if (!options?.silent) {
          showToast(`Sync failed: ${reason}`);
        }
      } else if (hadTransientFailure || isNavigatorOffline()) {
        wasOfflineRef.current = true;
        const nextStatus = resolveQueueSyncStatus(workingQueue);
        setSyncStatus(nextStatus);
        if (nextStatus === 'offline') {
          scheduleOfflineQueueRetry(uid, workingQueue);
        }
        if (!options?.silent) {
          const reason = formatSyncErrorReason(latestFailureError);
          showToast(`Sync delayed: ${reason}`);
        }
      } else {
        setSyncStatus(resolveQueueSyncStatus(workingQueue));
        scheduleOfflineQueueRetry(uid, workingQueue);
      }
    } finally {
      isProcessingOfflineQueueRef.current = false;
      setIsCloudSyncing(false);
    }
  };
  processOfflineQueueRef.current = processOfflineQueue;

  const retryOfflineQueue = async () => {
    if (!authUserRef.current || authUserRef.current.isAnonymous) {
      showToast('Please sign in with Google to sync queued offline changes.');
      return;
    }
    if (activeGateExamRef.current !== null) {
      showToast('⚔️ Active Ascension Gate in progress — Pause, Save & Exit, or Submit Gate to upload progress.');
      return;
    }
    setQuotaPausedState(false);
    if (offlineQueueRef.current.length === 0) {
      await syncNowWithFirestore(false);
      return;
    }
    await processOfflineQueue({ forceResetBackoff: true, silent: false });
  };

  // Event-driven Lifecycle Sync (deferred while a Gate attempt is active; reconciles & drains queue when no Gate is active)
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (!authUser || authUser.isAnonymous) return;
      if (activeGateExamRef.current !== null) return;
      if (document.visibilityState === 'hidden') {
        if (!quotaPausedRef.current && (dirtyCloudSyncRef.current || firestoreDebounceTimer.current !== null)) {
          flushCloudSyncRef.current({ immediate: true }).catch(() => {});
        }
        return;
      }
      if (document.visibilityState === 'visible') {
        if (quotaPausedRef.current) return;
        try {
          await enableNetwork(db);
        } catch {}
        if (activeGateExamRef.current !== null) return;
        if (offlineQueueRef.current.length > 0) {
          await processOfflineQueueRef.current({ silent: true });
        } else if (dirtyCloudSyncRef.current || firestoreDebounceTimer.current !== null) {
          await flushCloudSyncRef.current({ immediate: true }).catch(() => {});
        } else if (wasOfflineRef.current || Date.now() - lastServerFetchAtRef.current > 5 * 60 * 1000) {
          syncNowWithFirestore(true).catch(() => {});
        }
      }
    };

    const handleOnline = async () => {
      if (!authUser || authUser.isAnonymous) return;
      // Reconnection must not upload Gate progress during an active attempt; wait for Pause / Save & Exit / Submit
      if (activeGateExamRef.current !== null) {
        wasOfflineRef.current = false;
        if (!quotaPausedRef.current) {
          setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
        }
        return;
      }
      if (quotaPausedRef.current) return;
      try {
        await enableNetwork(db);
      } catch {}
      if (activeGateExamRef.current !== null) return;
      if (offlineQueueRef.current.length > 0) {
        if (dirtyCloudSyncRef.current || firestoreDebounceTimer.current !== null) {
          if (firestoreDebounceTimer.current !== null) {
            window.clearTimeout(firestoreDebounceTimer.current);
            firestoreDebounceTimer.current = null;
            scheduledSyncDeadlineRef.current = null;
          }
          const uid = activeUidRef.current;
          if (uid && uid !== 'guest') {
            const withSnapshot = upsertOfflineSyncQueueItem(
              offlineQueueRef.current,
              { id: 'user-snapshot', uid, kind: 'user-snapshot' },
              { incrementAttempts: false }
            );
            setOfflineQueueForUid(uid, withSnapshot);
          }
        }
        await processOfflineQueueRef.current({ forceResetBackoff: true, silent: false });
      } else if (dirtyCloudSyncRef.current || firestoreDebounceTimer.current !== null) {
        await flushCloudSyncRef.current({ immediate: true }).catch(() => {});
      } else {
        syncNowWithFirestore(true).catch(() => {});
      }
    };

    const handleOffline = () => {
      if (!authUser || authUser.isAnonymous) return;
      clearOfflineRetryTimer();
      wasOfflineRef.current = true;
      if (!quotaPausedRef.current) {
        setSyncStatus('offline');
      }
    };

    const handlePageHide = () => {
      if (
        authUser &&
        !authUser.isAnonymous &&
        activeGateExamRef.current === null &&
        !quotaPausedRef.current &&
        (dirtyCloudSyncRef.current || firestoreDebounceTimer.current !== null)
      ) {
        flushCloudSyncRef.current({ immediate: true }).catch(() => {});
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      window.addEventListener('pagehide', handlePageHide);
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        window.removeEventListener('pagehide', handlePageHide);
      }
    };
  }, [authUser]);

  // Handle user's decision from Data Import Modal
  const resolveDataImport = async (action: 'import-fresh' | 'merge' | 'use-cloud' | 'start-clean' | 'overwrite-cloud') => {
    if (!pendingDataImport) return;
    const { googleUser, localSnapshot, cloudSnapshot } = pendingDataImport;

    if (action === 'import-fresh' || action === 'overwrite-cloud') {
      activeUidRef.current = googleUser.uid;
      const updatedProfile: UserProfile = {
        ...localSnapshot.userProfile,
        name: localSnapshot.userProfile?.name || googleUser.displayName || '',
      };
      setUserProfile(updatedProfile);
      const dataToSave = {
        ...localSnapshot,
        userProfile: updatedProfile,
        uid: googleUser.uid,
        email: googleUser.email,
        displayName: googleUser.displayName,
        lastSyncedAt: Date.now(),
        lastSyncClientId: syncClientIdRef.current,
        gateKeys: loadRawGateKeys(),
      };
      try {
        saveLocalAccountSnapshot(googleUser.uid, undefined, dataToSave);
        await writePayloadToFirestore(googleUser.uid, dataToSave);
        removeOfflineQueueItems(googleUser.uid, (q) => q.kind === 'user-snapshot');
        setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
        setLastSyncedTime(dataToSave.lastSyncedAt);
      } catch (e) {
        enqueueOfflineSyncTask(
          googleUser.uid,
          { id: 'user-snapshot', kind: 'user-snapshot' },
          e
        );
      }
      showToast('✓ Saved and synced all device data to your Google account!');
    } else if (action === 'merge') {
      activeUidRef.current = googleUser.uid;
      const mergedData = mergeCloudAndLocalState(cloudSnapshot, localSnapshot, googleUser);
      applyAccountData(mergedData, true);

      try {
        saveLocalAccountSnapshot(googleUser.uid, undefined, mergedData);
        lastRemoteSyncTimestampRef.current = mergedData.lastSyncedAt;
        setLastSyncedTime(mergedData.lastSyncedAt);
        await writePayloadToFirestore(googleUser.uid, mergedData);
        removeOfflineQueueItems(googleUser.uid, (q) => q.kind === 'user-snapshot');
        setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
      } catch (e) {
        enqueueOfflineSyncTask(
          googleUser.uid,
          { id: 'user-snapshot', kind: 'user-snapshot' },
          e
        );
      }

      showToast('✓ Successfully reconciled and merged study records across devices!');
    } else if (action === 'use-cloud') {
      activeUidRef.current = googleUser.uid;
      if (cloudSnapshot) {
        applyAccountData(cloudSnapshot, true);
        saveLocalAccountSnapshot(googleUser.uid, undefined, cloudSnapshot);
      } else {
        await loadAccountSnapshot(googleUser.uid);
      }
      showToast('✓ Restored account cloud data.');
    } else if (action === 'start-clean') {
      activeUidRef.current = googleUser.uid;
      resetToZeroData(googleUser.displayName || '');
      showToast('Started with a fresh clean account.');
    }

    setIsSyncDataPending(false);
    setPendingDataImport(null);
  };

  const cancelDataImport = () => {
    if (!pendingDataImport) return;
    const { googleUser, localSnapshot } = pendingDataImport;
    activeUidRef.current = googleUser.uid;
    saveLocalAccountSnapshot(googleUser.uid, undefined, localSnapshot);
    setIsSyncDataPending(false);
    setPendingDataImport(null);
    showToast('Device study data preserved.');
  };

  const syncNowWithFirestore = async (silent: boolean = false) => {
    if (!authUser || authUser.isAnonymous) {
      if (!silent) showToast('Please sign in with Google to sync to cloud.');
      setSyncStatus('local');
      return;
    }
    if (activeGateExamRef.current !== null) {
      if (!silent) {
        showToast('⚔️ Active Ascension Gate in progress — Pause, Save & Exit, or Submit Gate to upload progress.');
      }
      return;
    }
    const uid = authUser.uid;
    if (silent && quotaPausedRef.current) {
      return;
    }
    if (!silent) {
      setQuotaPausedState(false);
    }
    if (inFlightRootWriteRef.current !== null && inFlightRootWriteUidRef.current === uid) {
      if (!silent) {
        showToast('Cloud write is still pending server acknowledgement.');
      }
      return;
    }

    try {
      setIsCloudSyncing(true);
      setSyncStatus('syncing');
      if (firestoreDebounceTimer.current !== null) {
        window.clearTimeout(firestoreDebounceTimer.current);
        firestoreDebounceTimer.current = null;
      }
      scheduledSyncDeadlineRef.current = null;

      if (isNavigatorOffline()) {
        throw new Error('Client is offline');
      }

      if (!silent) {
        try {
          await auth.currentUser?.getIdToken(true);
        } catch {}
      }
      try {
        await enableNetwork(db);
      } catch {}

      const queuedClaimTasks = offlineQueueRef.current.filter(
        (q) => q.uid === uid && (q.kind === 'ascension-claim' || q.kind === 'ascension-backfill')
      );
      for (const task of queuedClaimTasks) {
        try {
          if (task.kind === 'ascension-claim' && task.topicId) {
            const liveClaim = liveStateRef.current.ascensionState?.topicClaims?.[task.topicId] || task.claim;
            if (liveClaim) {
              await syncAscensionClaimToSubcollection(uid, liveClaim);
            }
            removeOfflineQueueItems(uid, (q) => q.id === task.id);
          } else if (task.kind === 'ascension-backfill' && task.claimsMap) {
            await backfillClaimsToSubcollection(uid, task.claimsMap);
            removeOfflineQueueItems(uid, (q) => q.id === task.id);
          }
        } catch (claimTaskErr) {
          if (isDuplicateTargetOrAlreadyExistsError(claimTaskErr)) {
            await resetFirestoreNetworkTransport();
            removeOfflineQueueItems(uid, (q) => q.id === task.id);
            continue;
          }
          throw claimTaskErr;
        }
      }

      const [rootResult, subClaims] = await Promise.all([
        readUserRootDoc(uid),
        fetchSubcollectionClaims(uid),
      ]);
      if (rootResult.isPermanentError) {
        throw rootResult.rawError || new Error(rootResult.errorMessage || 'Cloud permission or quota error');
      }
      if (rootResult.isOffline) {
        throw rootResult.rawError || new Error(rootResult.errorMessage || 'Server read timed out');
      }
      const snap: any = rootResult.snap;
      lastServerFetchAtRef.current = Date.now();

      const current = liveStateRef.current;
      const cloudData = snap && snap.exists() ? snap.data() : {};
      const cloudAscensionWithSub = mergeAscensionStates(
        { ...(cloudData?.ascensionState || {}), topicClaims: subClaims },
        cloudData?.ascensionState
      );
      const mergedPayload = mergeCloudAndLocalState(
        { ...cloudData, ascensionState: cloudAscensionWithSub },
        current,
        authUser
      );

      applyAccountData(mergedPayload, true);
      saveLocalAccountSnapshot(uid, undefined, mergedPayload);

      const claimsToBackfill: Record<string, AscensionTopicClaim> = {};
      for (const [topicId, mergedClaim] of Object.entries(
        (mergedPayload.ascensionState?.topicClaims || {}) as Record<string, AscensionTopicClaim>
      )) {
        const remoteSub = subClaims[topicId];
        if (!remoteSub || TIER_ORDER[mergedClaim.tier] > TIER_ORDER[remoteSub.tier]) {
          claimsToBackfill[topicId] = mergedClaim;
        }
      }
      if (Object.keys(claimsToBackfill).length > 0 && !quotaPausedRef.current) {
        backfillClaimsToSubcollection(uid, claimsToBackfill).catch((err) => {
          enqueueOfflineSyncTask(
            uid,
            { id: 'ascension-backfill', kind: 'ascension-backfill', claimsMap: claimsToBackfill },
            err
          );
        });
      }

      const mergedSig = computeSyncSignature(mergedPayload, mergedPayload.gateKeys);
      lastRemoteSyncTimestampRef.current = mergedPayload.lastSyncedAt;
      setLastSyncedTime(mergedPayload.lastSyncedAt);
      lastPushedSignatureRef.current = mergedSig;
      await writePayloadToFirestore(uid, mergedPayload);
      lastConfirmedSignatureRef.current = mergedSig;
      removeOfflineQueueItems(uid, (q) => q.kind === 'user-snapshot' || q.kind === 'ascension-meta');
      dirtyCloudSyncRef.current = false;
      wasOfflineRef.current = false;
      const nextStatus = resolveQueueSyncStatus(offlineQueueRef.current);
      setSyncStatus(nextStatus);
      if (nextStatus === 'synced') {
        setLastSyncError(null);
      }
      if (!silent) {
        const activeLogsCount = (mergedPayload.studyLogs || []).filter((l: any) => !l.isDeleted).length;
        const activeScoresCount = (mergedPayload.examScores || []).filter((s: any) => !s.isDeleted).length;
        showToast(`✓ Cloud Synced: ${activeLogsCount} sessions, ${activeScoresCount} exams & ${mergedPayload.streak?.currentStreak || 0}d streak!`);
      }
    } catch (e) {
      const reason = formatSyncErrorReason(e);
      dirtyCloudSyncRef.current = true;
      enqueueOfflineSyncTask(
        uid,
        { id: 'user-snapshot', kind: 'user-snapshot' },
        e,
        { incrementAttempts: false }
      );
      if (!silent) {
        showToast(isTransientOfflineError(e) ? `Sync delayed: ${reason}` : `Sync error: ${reason}`);
      }
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const importLocalDataToCurrentAccount = async () => {
    if (!authUser || authUser.isAnonymous) {
      showToast('Please sign in with Google first.');
      return;
    }
    if (activeGateExamRef.current !== null) {
      showToast('⚔️ Pause, Save & Exit, or Submit your active Ascension Gate before uploading device data.');
      return;
    }
    const uid = authUser.uid;
    if (inFlightRootWriteRef.current !== null && inFlightRootWriteUidRef.current === uid) {
      showToast('Cloud write is still pending server acknowledgement.');
      return;
    }
    const syncTime = Date.now();
    const currentData = buildAccountStoragePayload(uid, liveStateRef.current, syncTime);
    setQuotaPausedState(false);
    try {
      setIsCloudSyncing(true);
      setSyncStatus('syncing');
      clearOfflineRetryTimer();
      saveLocalAccountSnapshot(uid, undefined, currentData);
      try {
        await auth.currentUser?.getIdToken(true);
      } catch {}
      await resetFirestoreNetworkTransport();

      // Clean full-state idempotent UPSERT (setDoc with { merge: true })
      await writePayloadToFirestore(uid, currentData);
      const pushedSig = computeSyncSignature(currentData, currentData.gateKeys);

      const topicClaims = (currentData.ascensionState?.topicClaims || {}) as Record<string, AscensionTopicClaim>;
      if (Object.keys(topicClaims).length > 0) {
        await backfillClaimsToSubcollection(uid, topicClaims).catch((subErr) => {
          if (!isDuplicateTargetOrAlreadyExistsError(subErr)) {
            throw subErr;
          }
        });
      }

      // Clear all stale queue items & errors for this account
      removeOfflineQueueItems(uid, () => true);
      dirtyCloudSyncRef.current = false;
      wasOfflineRef.current = false;
      setLastSyncError(null);
      setQuotaPausedState(false);
      setSyncStatus('synced');
      lastRemoteSyncTimestampRef.current = syncTime;
      lastPushedSignatureRef.current = pushedSig;
      lastConfirmedSignatureRef.current = pushedSig;
      setLastSyncedTime(syncTime);
      showToast(`✓ All ${studyLogs.length} logs and ${examScores.length} scores synced to Google Cloud!`);
    } catch (e) {
      if (isDuplicateTargetOrAlreadyExistsError(e)) {
        await resetFirestoreNetworkTransport();
        removeOfflineQueueItems(uid, () => true);
        dirtyCloudSyncRef.current = false;
        wasOfflineRef.current = false;
        setLastSyncError(null);
        setQuotaPausedState(false);
        setSyncStatus('synced');
        setLastSyncedTime(syncTime);
        showToast(`✓ All ${studyLogs.length} logs and ${examScores.length} scores synced to Google Cloud!`);
        return;
      }
      const reason = formatSyncErrorReason(e);
      enqueueOfflineSyncTask(
        uid,
        { id: 'user-snapshot', kind: 'user-snapshot' },
        e
      );
      showToast(isTransientOfflineError(e) ? `Sync delayed: ${reason}` : `Sync error: ${reason}`);
    } finally {
      setIsCloudSyncing(false);
    }
  };

  const exportAccountBackup = () => {
    const backupObj = {
      version: '1.3',
      exportedAt: new Date().toISOString(),
      account: authUser?.email || 'guest',
      data: {
        userProfile,
        studyLogs,
        examScores,
        ledgerEntries,
        streak,
        calendarEvents,
        reminders,
        favoriteVerseIds,
        ascensionState,
        gateKeys: loadRawGateKeys(),
        gateTimerSeconds: Math.max(gateTimerSecondsRef.current, loadStoredSeconds(GATE_TIMER_SECONDS_KEY)),
      },
    };
    const jsonStr = JSON.stringify(backupObj, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cele-grind-backup-${getTodayString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('✓ Study backup file downloaded!');
  };

  const importAccountBackup = (backupJson: string): boolean => {
    try {
      const parsed = JSON.parse(backupJson);
      const data = parsed.data || parsed;
      if (!data) return false;

      isSwitchingAccountRef.current = true;
      if (data.userProfile) setUserProfile(data.userProfile);
      if (data.studyLogs) setStudyLogs(data.studyLogs);
      if (data.examScores) setExamScores(data.examScores);
      if (data.ledgerEntries) setLedgerEntries(data.ledgerEntries);
      if (data.streak) setStreak(data.streak);
      if (data.calendarEvents) setCalendarEvents(data.calendarEvents);
      if (data.reminders) setReminders(data.reminders);
      if (data.favoriteVerseIds) setFavoriteVerseIds(data.favoriteVerseIds);
      if (data.ascensionState) setAscensionState(sanitizeAscensionState(data.ascensionState));
      if (Array.isArray(data.gateKeys)) {
        const mergedGates = mergeGateKeysMetadata(data.gateKeys, loadRawGateKeys());
        saveGateKeys(mergedGates, { exactTombstones: true, source: 'context', immediate: true });
      }
      if (typeof data.gateTimerSeconds === 'number' && Number.isFinite(data.gateTimerSeconds)) {
        const nextSec = Math.max(Math.floor(data.gateTimerSeconds), gateTimerSecondsRef.current);
        gateTimerSecondsRef.current = nextSec;
        setGateTimerSeconds(nextSec);
        saveStoredSeconds(GATE_TIMER_SECONDS_KEY, nextSec);
      }

      setTimeout(() => {
        isSwitchingAccountRef.current = false;
        if (activeUidRef.current && activeUidRef.current !== 'guest') {
          saveAccountSnapshot(activeUidRef.current);
        }
      }, 120);

      showToast('✓ Successfully restored study data from backup!');
      return true;
    } catch (e) {
      console.error('Failed to import backup JSON', e);
      showToast('Error: Invalid backup file format.');
      return false;
    }
  };

  // Auth Operations
  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        showToast(`Signed in as ${result.user.displayName || 'Google User'}`);
      }
    } catch (err: unknown) {
      console.error('Google login error:', err);
      throw err;
    }
  };

  const loginAsGuest = async () => {
    try {
      await signInAnonymously(auth);
      showToast('Continuing as Guest Reviewee');
    } catch (err: unknown) {
      console.warn('Anonymous signin fallback:', err);
      setAuthUser({
        uid: 'guest-offline',
        email: null,
        displayName: 'Guest Reviewee',
        photoURL: null,
        isAnonymous: true,
      });
      showToast('Continuing as Guest Reviewee');
    }
  };

  const logout = async () => {
    try {
      clearOfflineRetryTimer();
      if (activeGateExamRef.current) {
        checkpointActiveGateProgressRef.current(activeGateExamRef.current, { syncNow: false });
      }
      if (activeUidRef.current && activeUidRef.current !== 'guest' && !isNavigatorOffline()) {
        await flushCloudSyncRef.current().catch(() => {});
      }
      await signOut(auth);
      setAuthUser(null);
      activeUidRef.current = 'guest';
      offlineQueueRef.current = [];
      setOfflineQueueCount(0);
      showToast('Signed out of account');
    } catch (err: unknown) {
      console.error('Sign out error:', err);
      throw err;
    }
  };

  // Counter Helpers for Analytics
  const incrementTermsAnswered = (delta: number = 1) => {
    setUserProfile((prev) => ({
      ...prev,
      termsAnswered: Math.max(0, (prev.termsAnswered || 0) + delta),
    }));
  };

  const incrementProblemsAnswered = (delta: number = 1) => {
    setUserProfile((prev) => ({
      ...prev,
      problemsAnswered: Math.max(0, (prev.problemsAnswered || 0) + delta),
    }));
  };

  const setTermsAnswered = (count: number) => {
    setUserProfile((prev) => ({
      ...prev,
      termsAnswered: Math.max(0, count),
    }));
  };

  const setProblemsAnswered = (count: number) => {
    setUserProfile((prev) => ({
      ...prev,
      problemsAnswered: Math.max(0, count),
    }));
  };

  // Toast Helper
  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Notification Methods (Available across all app engines)
  const sendNotification = async (params: {
    title: string;
    body: string;
    type?: NotificationType;
    tag?: string;
    actionUrl?: string;
    playAudio?: boolean;
    chimeType?: 'success' | 'alert' | 'pomodoro';
  }): Promise<string> => {
    const id = generateUniqueId('notif');
    const newNotif: AppNotification = {
      id,
      title: params.title,
      body: params.body,
      timestamp: Date.now(),
      read: false,
      type: params.type || 'system',
      tag: params.tag || `cele-${id}`,
      actionUrl: params.actionUrl,
    };

    setNotifications((prev) => [newNotif, ...prev]);

    if (params.playAudio !== false) {
      NotificationService.playChime(
        params.chimeType || (params.type === 'timer' ? 'pomodoro' : 'alert')
      );
    }

    // Deliver real system push notification to tablet/browser status bar & lockscreen
    await NotificationService.sendPushNotification(params.title, {
      id,
      body: params.body,
      tag: newNotif.tag,
      actions: [
        { action: 'mark-read', title: '✓ Mark as Read' },
        { action: 'open-app', title: 'Open App' },
      ],
    });

    return id;
  };

  // Check streak on app launch / daily login
  useEffect(() => {
    const today = getTodayString();
    const yesterday = getYesterdayString();

    setStreak((prev) => {
      // First-time user with 0 streak: keep at 0
      if (prev.currentStreak === 0 && prev.activeDates.length === 0) {
        return prev;
      }

      // Already active today
      if (prev.lastActiveDate === today) {
        return prev;
      }

      // Logged in on consecutive day
      if (prev.lastActiveDate === yesterday) {
        const newCurrent = prev.currentStreak + 1;
        const longest = Math.max(prev.longestStreak, newCurrent);
        showToast(`🔥 Welcome back! Day ${newCurrent} login streak locked in.`);
        sendNotification({
          title: `🔥 Day ${newCurrent} Login Streak!`,
          body: `Welcome back to your CELE review! You are ${newCurrent} days strong. Keep the consistency going!`,
          type: 'streak',
          actionUrl: 'dashboard',
          chimeType: 'success',
        });
        checkAndTriggerCelebration(newCurrent);
        return {
          ...prev,
          currentStreak: newCurrent,
          longestStreak: longest,
          lastActiveDate: today,
          activeDates: [...prev.activeDates, today],
        };
      }

      // Missed more than 1 day without streak shield
      if (prev.lastActiveDate && prev.lastActiveDate !== yesterday && prev.lastActiveDate !== today) {
        return {
          ...prev,
          currentStreak: 0,
        };
      }

      return prev;
    });
  }, []);

  // Streak verification logic
  const checkInStreak = () => {
    const today = getTodayString();
    const yesterday = getYesterdayString();

    setStreak((prev) => {
      if (prev.activeDates.includes(today)) {
        showToast(`🔥 Today's grind already recorded! (Day ${prev.currentStreak} Streak)`);
        return prev;
      }

      const newDates = [...prev.activeDates, today];
      let newCurrent = prev.currentStreak;

      if (prev.lastActiveDate === yesterday) {
        newCurrent += 1;
      } else if (prev.lastActiveDate === today) {
        // already today
      } else {
        // Started or restarted streak
        newCurrent = 1;
      }

      const longest = Math.max(prev.longestStreak, newCurrent);

      if (newCurrent === 1) {
        showToast('🔥 Streak started! Day 1 locked in.');
      } else {
        showToast(`🔥 Streak updated! Day ${newCurrent} locked in.`);
      }
      NotificationService.playChime('success');

      sendNotification({
        title: newCurrent === 1 ? '🔥 Day 1 Streak Started!' : `🔥 Day ${newCurrent} Board Streak Active!`,
        body:
          newCurrent === 1
            ? 'Your daily CELE review streak has begun. Come back tomorrow to keep the flame burning!'
            : `Consistency builds licensed civil engineers! You have maintained a ${newCurrent}-day grind streak.`,
        type: 'streak',
        actionUrl: 'dashboard',
        chimeType: 'success',
      });

      // Check if this streak day hits any milestone badge (3, 7, 14, 30, 60, 90, 120, 150, 180, 200 days)
      checkAndTriggerCelebration(newCurrent);

      return {
        ...prev,
        currentStreak: newCurrent,
        longestStreak: longest,
        lastActiveDate: today,
        activeDates: newDates,
      };
    });
  };

  // ==========================================
  // BACKGROUND STUDY TIMER ENGINE
  // ==========================================
  useEffect(() => {
    if (!currentSession.isActive || currentSession.isPaused) return;

    const interval = setInterval(() => {
      setCurrentSession((prev) => {
        if (!prev.isActive || prev.isPaused) return prev;

        const now = Date.now();
        const elapsedMs = now - prev.lastTimestamp;
        const deltaSec = Math.floor(elapsedMs / 1000);
        if (deltaSec < 1) return prev;

        const nextRemaining = prev.remainingSeconds - deltaSec;
        const nextElapsedFocus = prev.phase === 'focus' ? prev.elapsedFocusSeconds + deltaSec : prev.elapsedFocusSeconds;
        const nextTimestamp = prev.lastTimestamp + (deltaSec * 1000);

        // Check if current phase finished
        if (nextRemaining <= 0) {
          if (prev.type === 'study' && prev.engine === 'pomodoro') {
            const focusMins = prev.pomodoroFocusMinutes || 50;
            const breakMins = prev.pomodoroBreakMinutes || 10;

            if (prev.phase === 'focus') {
              // Focus phase done, switch to configured break duration
              sendNotification({
                title: '🍅 Focus Block Done!',
                body: `Great ${focusMins}-min study work! Take a ${breakMins}-minute break now.`,
                type: 'timer',
                actionUrl: 'timer',
                chimeType: 'pomodoro',
              });
              showToast(`☕ Focus block completed! ${breakMins}-minute rest phase started.`);

              return {
                ...prev,
                phase: 'break',
                remainingSeconds: breakMins * 60,
                elapsedFocusSeconds: nextElapsedFocus,
                lastTimestamp: now,
              };
            } else {
              // Break phase done, switch back to configured focus duration
              sendNotification({
                title: '⚡ Rest Over!',
                body: `${breakMins}-minute break ended. Time to lock back in for your next ${focusMins}-min block!`,
                type: 'timer',
                actionUrl: 'timer',
                chimeType: 'pomodoro',
              });
              showToast(`⚡ Break over! Resuming ${focusMins}m focus grind.`);

              return {
                ...prev,
                phase: 'focus',
                remainingSeconds: focusMins * 60,
                pomodoroCycle: prev.pomodoroCycle + 1,
                lastTimestamp: now,
              };
            }
          } else {
            // Continuous or mock session completed!
            const finishedSession: CurrentSession = {
              ...prev,
              remainingSeconds: 0,
              elapsedFocusSeconds: nextElapsedFocus,
            };

            sendNotification({
              title: '🎉 Session Completed!',
              body: `${prev.type === 'study' ? 'Study Shift' : 'Mock Exam'} for ${prev.area} finished!`,
              type: 'timer',
              actionUrl: 'reports',
              chimeType: 'success',
            });

            // Automatically log and wrap up reliably with full session snapshot
            completeSessionRef.current(finishedSession);

            return {
              ...initialSession,
            };
          }
        }

        // Low-time warning during mockboard simulation (at 5 minutes remaining)
        if (prev.type === 'mock' && prev.remainingSeconds > 300 && nextRemaining <= 300) {
          playSoundEvent('mock_low_time');
          showToast('⚠️ 5 Minutes Remaining in Examination Window!');
        }

        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedFocusSeconds: nextElapsedFocus,
          lastTimestamp: nextTimestamp,
        };
      });
    }, 250);

    return () => clearInterval(interval);
  }, [currentSession.isActive, currentSession.isPaused]);

  // Increment General Study Timer ONLY when an active General Study session (focus phase) is running
  useEffect(() => {
    if (
      !currentSession.isActive ||
      currentSession.isPaused ||
      currentSession.type !== 'study' ||
      currentSession.phase !== 'focus'
    ) {
      return;
    }

    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.floor((now - lastTick) / 1000);
      if (delta >= 1) {
        lastTick += delta * 1000;
        setGeneralStudySeconds((prev) => prev + delta);
      }
    }, 500);

    return () => window.clearInterval(id);
  }, [currentSession.isActive, currentSession.isPaused, currentSession.type, currentSession.phase]);

  // Keep global Gate Timer running indicator synced with persistent activeGateExam or activeMonarchDomain
  useEffect(() => {
    setIsGateTimerRunning(
      Boolean(
        (activeGateExam && !activeGateExam.isPaused) ||
          (activeMonarchDomain &&
            !activeMonarchDomain.isPaused &&
            !activeMonarchDomain.isCompletedAwaitingScore)
      )
    );
  }, [
    activeGateExam?.isPaused,
    Boolean(activeGateExam),
    activeMonarchDomain?.isPaused,
    activeMonarchDomain?.isCompletedAwaitingScore,
    Boolean(activeMonarchDomain),
  ]);

  // Increment cumulative Gate Timer ONLY while an active Ascension Gate or Monarch's Domain session is running and unpaused
  useEffect(() => {
    if (!isGateTimerRunning) return;

    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.floor((now - lastTick) / 1000);
      if (delta >= 1) {
        lastTick += delta * 1000;
        setGateTimerSeconds((prev) => prev + delta);
      }
    }, 500);

    return () => window.clearInterval(id);
  }, [isGateTimerRunning]);

  // Wall-clock accurate countdown loop for Active Ascension Gate exam (continues even when navigating away)
  useEffect(() => {
    if (!activeGateExam || activeGateExam.isPaused) return;

    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.floor((now - lastTick) / 1000);
      if (delta < 1) return;
      lastTick += delta * 1000;

      setActiveGateExam((prev) => {
        if (!prev || prev.isPaused) return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - delta);
        const nextElapsed = prev.elapsedSeconds + delta;

        if (prev.remainingSeconds > 300 && nextRemaining <= 300) {
          playSoundEvent('mock_low_time');
          showToast('⚠️ 5 Minutes Remaining in Ascension Gate!');
        }

        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedSeconds: nextElapsed,
          sittingElapsedSeconds: (prev.sittingElapsedSeconds || 0) + delta,
        };
      });
    }, 500);

    return () => window.clearInterval(id);
  }, [Boolean(activeGateExam), activeGateExam?.isPaused]);

  // Wall-clock accurate countdown loop for Monarch's Domain (local-only per tick; zero Firestore writes until Pause/Exit/Submit)
  useEffect(() => {
    if (
      !activeMonarchDomain ||
      activeMonarchDomain.isPaused ||
      activeMonarchDomain.isCompletedAwaitingScore
    ) {
      return;
    }

    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.floor((now - lastTick) / 1000);
      if (delta < 1) return;
      lastTick += delta * 1000;

      setActiveMonarchDomain((prev) => {
        if (!prev || prev.isPaused || prev.isCompletedAwaitingScore) return prev;
        const nextRemaining = Math.max(0, prev.remainingSeconds - delta);
        const nextElapsed = prev.elapsedSeconds + delta;

        if (prev.remainingSeconds > 300 && nextRemaining <= 300) {
          playSoundEvent('mock_low_time');
          showToast("⚠️ 5 Minutes Remaining in Monarch's Domain!");
        }

        return {
          ...prev,
          remainingSeconds: nextRemaining,
          elapsedSeconds: nextElapsed,
          sittingElapsedSeconds: (prev.sittingElapsedSeconds || 0) + delta,
          isCompletedAwaitingScore: nextRemaining === 0 ? true : prev.isCompletedAwaitingScore,
          lastTimestamp: now,
        };
      });
    }, 500);

    return () => window.clearInterval(id);
  }, [
    Boolean(activeMonarchDomain),
    activeMonarchDomain?.isPaused,
    activeMonarchDomain?.isCompletedAwaitingScore,
  ]);

  // Trigger completion sound & notification when Monarch's Domain timer hits 00:00
  useEffect(() => {
    if (
      activeMonarchDomain &&
      activeMonarchDomain.isCompletedAwaitingScore &&
      !monarchAutoCompletedRef.current
    ) {
      monarchAutoCompletedRef.current = true;
      logMonarchSittingTimeRef.current(activeMonarchDomain, 'Timer Completed', 5);
      playSoundEvent('mana_level_up');
      window.dispatchEvent(
        new CustomEvent('cele_mana_overload', { detail: { sessionId: activeMonarchDomain.id } })
      );
      showToast("⏰ Monarch's Domain complete — enter your score to claim Ascension RP!");
      sendNotification({
        title: `👑 Monarch's Domain Completed: ${activeMonarchDomain.title}`,
        body: 'Timer finished! Open Ascension Gate to record your score and claim Ascension RP.',
        type: 'exam',
        actionUrl: 'ascension-gate',
        chimeType: 'success',
      });
    }
  }, [activeMonarchDomain?.isCompletedAwaitingScore, Boolean(activeMonarchDomain)]);

  // Auto-submit active Gate Exam when countdown reaches 00:00
  useEffect(() => {
    if (activeGateExam && activeGateExam.remainingSeconds === 0 && !gateAutoSubmittedRef.current) {
      gateAutoSubmittedRef.current = true;
      showToast('⏰ Gate Timer reached 00:00 — Saving your session!');
      clearAndSubmitGateExamRef.current();
    }
  }, [activeGateExam?.remainingSeconds, Boolean(activeGateExam)]);

  // Periodically flush active Ascension Gate sitting time & local elapsed checkpoint (every 15s, local storage only)
  useEffect(() => {
    if (!activeGateExam || activeGateExam.isPaused) return;
    const sittingSec = activeGateExam.sittingElapsedSeconds || 0;
    const prevFlushed = loggedGateSittingSecondsRef.current.get(activeGateExam.startedAt) || 0;
    if (sittingSec >= 15 && sittingSec - prevFlushed >= 15) {
      logGateSittingTimeRef.current(activeGateExam, 'In Progress', 15);
      checkpointActiveGateProgressRef.current(activeGateExam, { syncNow: false });
    }
  }, [activeGateExam?.sittingElapsedSeconds, activeGateExam?.isPaused]);

  // Immediately save active Ascension Gate answers & flags to local storage (no Firestore upload during active attempt)
  useEffect(() => {
    if (!activeGateExam) return;
    if (gateCheckpointDebounceTimer.current) {
      window.clearTimeout(gateCheckpointDebounceTimer.current);
      gateCheckpointDebounceTimer.current = null;
    }
    if (activeGateExamRef.current) {
      checkpointActiveGateProgressRef.current(activeGateExamRef.current, { syncNow: false });
    }
  }, [activeGateExam?.userAnswers, activeGateExam?.flaggedItems]);

  // Locally checkpoint active Ascension Gate & Monarch's Domain sitting time when tab hides or unloads (never uploads to Firestore)
  useEffect(() => {
    const flushIfActive = () => {
      if (activeGateExamRef.current) {
        logGateSittingTimeRef.current(
          activeGateExamRef.current,
          activeGateExamRef.current.isPaused ? 'Paused in Gate' : 'In Progress',
          5
        );
        checkpointActiveGateProgressRef.current(activeGateExamRef.current, { syncNow: false });
      }
      if (activeMonarchDomainRef.current) {
        logMonarchSittingTimeRef.current(
          activeMonarchDomainRef.current,
          activeMonarchDomainRef.current.isPaused
            ? "Paused in Monarch's Domain"
            : "In Progress — Monarch's Domain",
          5
        );
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushIfActive();
    };
    window.addEventListener('pagehide', flushIfActive);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flushIfActive);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Reconcile any unlogged accumulated gateTimerSeconds (e.g. from prior sessions or abrupt reloads) into today's studyLogs
  useEffect(() => {
    if (
      isSwitchingAccountRef.current ||
      isApplyingRemoteUpdateRef.current ||
      Boolean(activeGateExam) ||
      Boolean(activeMonarchDomain) ||
      gateTimerSeconds <= 0
    ) {
      return;
    }

    let rawSynced: string | null = null;
    try {
      rawSynced = localStorage.getItem(GATE_SYNCED_SECONDS_KEY);
    } catch {
      return;
    }

    let unloggedSec = 0;
    if (rawSynced === null) {
      const existingGateLoggedSec = Math.round(
        studyLogs
          .filter((l) => !l.isDeleted && l.engine === 'Ascension Gate')
          .reduce((sum, l) => sum + (Number(l.hours) || 0), 0) * 3600
      );
      unloggedSec = Math.max(0, gateTimerSeconds - existingGateLoggedSec);
      saveStoredSeconds(GATE_SYNCED_SECONDS_KEY, gateTimerSeconds);
    } else {
      const syncedBase = Number(rawSynced) || 0;
      unloggedSec = Math.max(0, gateTimerSeconds - syncedBase);
      if (unloggedSec >= 5) {
        saveStoredSeconds(GATE_SYNCED_SECONDS_KEY, gateTimerSeconds);
      }
    }

    if (unloggedSec < 5) return;

    const addHours = Math.max(0.1, Number((unloggedSec / 3600).toFixed(1)));
    const todayStr = getTodayString();
    const now = Date.now();
    const recordId = `log-gate-accumulated-${todayStr}`;
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;

    setStudyLogs((prev) => {
      const idx = prev.findIndex((l) => l.id === recordId && !l.isDeleted);
      if (idx >= 0) {
        const existing = prev[idx];
        const nextHours = Number((existing.hours + addHours).toFixed(1));
        const updated: StudyLogRecord = {
          ...existing,
          hours: nextHours,
          notes: `Accumulated Ascension Gate time (+${formatElapsedTimer(unloggedSec)})`,
          updatedAt: now,
          version: (existing.version || 1) + 1,
        };
        return prev.map((item, i) => (i === idx ? updated : item));
      }
      const recoveredRecord: StudyLogRecord = {
        id: recordId,
        date: todayStr,
        area: 'PSAD+HPGE+MSTE',
        hours: addHours,
        shift: 'Ascension Gate Timer',
        engine: 'Ascension Gate',
        timestamp: now,
        updatedAt: now,
        version: 1,
        userId: currentUid,
        notes: `Accumulated Ascension Gate time (${formatElapsedTimer(unloggedSec)})`,
      };
      return [recoveredRecord, ...prev];
    });
    checkInStreak();
  }, [gateTimerSeconds, Boolean(activeGateExam), Boolean(activeMonarchDomain)]);

  const notifiedCalendarEventIdsRef = useRef<Set<string>>(new Set());

  // Reminder interval checker (checks for study reminders & scheduled calendar events)
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const currentHours = String(now.getHours()).padStart(2, '0');
      const currentMinutes = String(now.getMinutes()).padStart(2, '0');
      const currentTimeStr = `${currentHours}:${currentMinutes}`;
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      reminders.forEach((r) => {
        if (r.enabled && r.time === currentTimeStr) {
          const key = `rem-${r.id}-${todayStr}-${currentTimeStr}`;
          if (!notifiedCalendarEventIdsRef.current.has(key)) {
            notifiedCalendarEventIdsRef.current.add(key);
            sendNotification({
              title: `🔔 CELE Study Reminder: ${r.label}`,
              body: `It's ${r.time}! Time to begin your ${r.shift} grind. Let's dominate the boards!`,
              type: 'reminder',
              actionUrl: 'timer',
              chimeType: 'alert',
            });
            showToast(`🔔 Scheduled Grind Time: ${r.label}`);
          }
        }
      });

      calendarEvents.forEach((ev) => {
        if (!ev.completed && ev.date === todayStr && ev.time === currentTimeStr) {
          const key = `cal-${ev.id}-${todayStr}-${currentTimeStr}`;
          if (!notifiedCalendarEventIdsRef.current.has(key)) {
            notifiedCalendarEventIdsRef.current.add(key);
            sendNotification({
              title: `📅 Event Alert: ${ev.title}`,
              body: `Scheduled for ${ev.time} (${ev.category})${ev.notes ? ` • ${ev.notes}` : ''}`,
              type: 'reminder',
              actionUrl: 'calendar',
              chimeType: 'alert',
            });
            showToast(`📅 Event Time: ${ev.title}`);
          }
        }
      });
    };

    checkReminders();
    const interval = setInterval(checkReminders, 25000);
    return () => clearInterval(interval);
  }, [reminders, calendarEvents]);

  // Actions
  const startSession = (params: {
    type: 'study' | 'mock';
    shift?: StudyShift;
    area: StudyArea;
    hours: number;
    engine: TimerEngine;
    pomodoroFocusMinutes?: number;
    pomodoroBreakMinutes?: number;
    pomodoroPresetLabel?: string;
    examType?: ExamType;
    numberOfItems?: number;
    numberOfChoices?: number;
  }) => {
    const focusMins = Math.max(1, params.pomodoroFocusMinutes || 50);
    const breakMins = Math.max(1, params.pomodoroBreakMinutes || 10);
    const totalSec = params.hours * 3600;
    const initialRemaining = params.engine === 'pomodoro' ? focusMins * 60 : totalSec;
    const isMock = params.type === 'mock';
    const presetLabel = params.pomodoroPresetLabel || `${focusMins}/${breakMins}`;

    const newSession: CurrentSession = {
      isActive: true,
      isPaused: false,
      type: params.type,
      shift: params.shift || (isMock ? 'Custom Simulation' : 'Morning Shift'),
      area: params.area,
      selectedHours: params.hours,
      engine: params.engine,
      phase: 'focus',
      totalDurationSeconds: totalSec,
      remainingSeconds: initialRemaining,
      elapsedFocusSeconds: 0,
      lastTimestamp: Date.now(),
      pomodoroCycle: 1,
      pomodoroFocusMinutes: focusMins,
      pomodoroBreakMinutes: breakMins,
      pomodoroPresetLabel: presetLabel,
      examType: params.examType || (isMock ? 'Practice Problems' : undefined),
      numberOfItems: params.numberOfItems || (isMock ? 25 : undefined),
      numberOfChoices: params.numberOfChoices || (isMock ? 4 : undefined),
      userAnswers: {},
      answerKey: {},
      isCheckingExam: false,
    };

    setCurrentSession(newSession);
    const sessionLabel = isMock
      ? `${params.examType || 'Examination'} (${params.numberOfItems || 25} Items - ${params.area})`
      : `${params.shift || 'Study Shift'} (${params.area})`;
    showToast(
      `🚀 Started ${sessionLabel} (${params.engine === 'pomodoro' ? `Pomodoro ${focusMins}/${breakMins}` : `${params.hours}h Continuous`}).`
    );
    playSoundEvent(isMock ? 'mock_start' : 'session_start');

    // Automatic push notification on session start
    sendNotification({
      title: `🚀 ${isMock ? (params.examType || 'Examination') : (params.shift || 'Study Shift')} Started (${params.area})`,
      body: `${params.hours}-hour session initiated (${params.engine === 'pomodoro' ? `Pomodoro ${focusMins}m study / ${breakMins}m rest` : 'Continuous'}). Real-time background notifications active!`,
      type: 'timer',
      actionUrl: 'timer',
      chimeType: 'success',
    });
  };

  const skipBreakPhase = () => {
    setCurrentSession((prev) => {
      if (!prev.isActive || prev.phase !== 'break') return prev;
      const focusMins = prev.pomodoroFocusMinutes || 50;
      playSoundEvent('session_resume');
      showToast(`⚡ Break ended early! Resuming ${focusMins}m focus clock.`);
      return {
        ...prev,
        isPaused: false,
        phase: 'focus',
        remainingSeconds: focusMins * 60,
        pomodoroCycle: prev.pomodoroCycle + 1,
        lastTimestamp: Date.now(),
      };
    });
  };

  const setUserAnswer = (itemIndex: number, choice: string) => {
    setCurrentSession((prev) => ({
      ...prev,
      userAnswers: {
        ...(prev.userAnswers || {}),
        [itemIndex]: choice,
      },
    }));
  };

  const submitExamForChecking = () => {
    setCurrentSession((prev) => ({
      ...prev,
      isPaused: true,
      isCheckingExam: true,
    }));
    playSoundEvent('mock_submit');
    showToast('📝 Examination submitted! Time to check your answers.');
  };

  const cancelExamChecking = () => {
    setCurrentSession((prev) => ({
      ...prev,
      isCheckingExam: false,
    }));
  };

  const recordCheckedExamScore = (params: {
    examType: ExamType | string;
    area: string;
    totalItems: number;
    correctItems: number;
    notes?: string;
    userAnswers?: Record<number, string>;
    answerKey?: Record<number, string>;
  }) => {
    const total = Math.max(1, params.totalItems || 25);
    const correct = Math.max(0, Math.min(total, params.correctItems || 0));
    const percentage = Number(((correct / total) * 100).toFixed(1));
    const todayStr = getTodayString();
    const safeArea = params.area || 'PSAD';
    const primaryArea = safeArea.includes('+') ? safeArea.split('+')[0] : safeArea;

    const now = Date.now();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;

    const record: ExamScoreRecord = {
      id: generateUniqueId('score'),
      type: params.examType || 'Practice Problems',
      area: safeArea,
      totalItems: total,
      correctItems: correct,
      percentage,
      date: todayStr,
      timestamp: now,
      updatedAt: now,
      version: 1,
      userId: currentUid,
      notes: params.notes,
      userAnswers: params.userAnswers,
      answerKey: params.answerKey,
    };

    setExamScores((prev) => [record, ...prev]);

    // Also update problemsAnswered counter in UserProfile!
    incrementProblemsAnswered(total);

    // Accrue study hours from the exam session
    const elapsedSec = currentSession.elapsedFocusSeconds || (currentSession.totalDurationSeconds - currentSession.remainingSeconds);
    const accruedHours = Math.max(0.1, Number((Math.max(60, elapsedSec) / 3600).toFixed(1)));

    const logRecord: StudyLogRecord = {
      id: generateUniqueId('log'),
      date: todayStr,
      area: primaryArea as any,
      hours: accruedHours,
      shift: `${params.examType || 'Exam'} Simulation`,
      engine: 'Continuous',
      timestamp: now,
      updatedAt: now,
      version: 1,
      userId: currentUid,
    };
    setStudyLogs((prev) => [logRecord, ...prev]);
    checkInStreak();

    // Reset session
    setCurrentSession(initialSession);

    playSoundEvent('mock_complete');
    showToast(`🎉 Exam recorded in Gradebook! ${correct}/${total} (${percentage}%)`);
    sendNotification({
      title: `📊 ${params.examType || 'Exam'} Checked & Recorded!`,
      body: `Score: ${correct}/${total} (${percentage}% in ${safeArea}). Saved to your Gradebook!`,
      type: 'exam',
      actionUrl: 'reports',
      chimeType: 'success',
    });
  };

  const togglePauseSession = () => {
    setCurrentSession((prev) => {
      const isPaused = !prev.isPaused;
      playSoundEvent(isPaused ? 'session_pause' : 'session_resume');
      showToast(isPaused ? '⏸️ Timer paused' : '▶️ Timer resumed');
      return {
        ...prev,
        isPaused,
        lastTimestamp: Date.now(),
      };
    });
  };

  const completeSession = (overrideSession?: CurrentSession | unknown) => {
    // Discriminate between an actual CurrentSession object and a DOM/React SyntheticEvent
    const isGenuineSession = Boolean(
      overrideSession &&
      typeof overrideSession === 'object' &&
      'remainingSeconds' in overrideSession &&
      'area' in overrideSession &&
      'selectedHours' in overrideSession
    );

    const s: CurrentSession = isGenuineSession ? (overrideSession as CurrentSession) : currentSession;
    if (!s.isActive && !isGenuineSession) return;

    // Calculate accrued study hours with safe defaults
    const selectedHrs = typeof s.selectedHours === 'number' && !isNaN(s.selectedHours) ? s.selectedHours : 2;
    const elapsedSeconds =
      typeof s.elapsedFocusSeconds === 'number' && !isNaN(s.elapsedFocusSeconds) && s.elapsedFocusSeconds > 0
        ? s.elapsedFocusSeconds
        : selectedHrs * 3600;

    const accruedHours = Math.max(0.1, Number((elapsedSeconds / 3600).toFixed(1)));
    const safeArea = (s.area && typeof s.area === 'string' ? s.area : 'PSAD') as StudyArea;
    const now = Date.now();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;
    const todayStr = getTodayString();

    const logRecord: StudyLogRecord = {
      id: generateUniqueId('log'),
      date: todayStr,
      area: safeArea,
      hours: accruedHours,
      shift: s.shift || 'Review Shift',
      engine: s.engine === 'pomodoro' ? 'Pomodoro' : 'Continuous',
      timestamp: now,
      updatedAt: now,
      version: 1,
      userId: currentUid,
    };

    setStudyLogs((prev) => {
      const updated = [logRecord, ...prev];

      // Check if daily study goal was reached (ignore soft-deleted logs)
      const todayHours = updated
        .filter((l) => !l.isDeleted && l.date === todayStr)
        .reduce((sum, l) => sum + l.hours, 0);

      const prevHours = prev
        .filter((l) => !l.isDeleted && l.date === todayStr)
        .reduce((sum, l) => sum + l.hours, 0);

      if (prevHours < userProfile.dailyGoalHours && todayHours >= userProfile.dailyGoalHours) {
        setTimeout(() => {
          sendNotification({
            title: '🎯 Daily Study Goal Achieved!',
            body: `Congratulations Engr.! You reached your ${userProfile.dailyGoalHours}-hour daily target with ${todayHours.toFixed(1)} total study hours!`,
            type: 'timer',
            actionUrl: 'reports',
            chimeType: 'success',
          });
        }, 800);
      }

      return updated;
    });

    checkInStreak();

    setCurrentSession(initialSession);
    playSoundEvent(s.type === 'mock' ? 'mock_complete' : 'session_complete');
    showToast(`🎉 Shift finished! ${accruedHours} hrs logged for ${formatStudyAreaLabel(safeArea)}.`);
    NotificationService.playChime('success');

    // Automatic push notification upon completing session
    if (s.type === 'mock') {
      sendNotification({
        title: `🎉 Mock Exam Simulation Completed! (${formatStudyAreaLabel(safeArea)})`,
        body: `You finished a ${accruedHours}-hr simulated exam session for ${formatStudyAreaLabel(safeArea)}. Remember to log your question score in Mock Exams & Scores!`,
        type: 'exam',
        actionUrl: 'reports',
        chimeType: 'success',
      });
    } else {
      sendNotification({
        title: `🎉 Study Shift Completed! (${formatStudyAreaLabel(safeArea)})`,
        body: `Logged ${accruedHours} hrs of ${s.shift || 'Shift'} (${formatStudyAreaLabel(safeArea)}). Review statistics and mastery progress updated!`,
        type: 'timer',
        actionUrl: 'reports',
        chimeType: 'success',
      });
    }
  };

  completeSessionRef.current = completeSession;

  const abortSession = () => {
    setCurrentSession(initialSession);
    showToast('⚠️ Session aborted. No study hours logged.');
  };

  const addStudyLog = (log: Omit<StudyLogRecord, 'id' | 'timestamp'>) => {
    const now = Date.now();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;
    const newLog: StudyLogRecord = {
      ...log,
      id: generateUniqueId('log'),
      timestamp: now,
      updatedAt: now,
      version: 1,
      userId: currentUid,
    };
    const todayStr = getTodayString();
    setStudyLogs((prev) => {
      const next = [newLog, ...prev];
      if (log.date === todayStr) {
        const currentTodayHours = prev
          .filter((l) => !l.isDeleted && l.date === todayStr)
          .reduce((sum, l) => sum + l.hours, 0);
        const newTodayHours = currentTodayHours + log.hours;

        if (currentTodayHours < userProfile.dailyGoalHours && newTodayHours >= userProfile.dailyGoalHours) {
          setTimeout(() => {
            sendNotification({
              title: '🎯 Daily Study Goal Achieved!',
              body: `Congratulations Engr.! You reached your ${userProfile.dailyGoalHours}-hour daily target with ${newTodayHours.toFixed(1)} total study hours!`,
              type: 'timer',
              actionUrl: 'dashboard',
              chimeType: 'success',
            });
          }, 500);
        }
      }
      return next;
    });
    checkInStreak();
    showToast(`✓ Added ${log.hours} hrs to total study time (${formatStudyAreaLabel(log.area)})!`);
  };

  const updateStudyLog = (id: string, patch: Partial<StudyLogRecord>) => {
    const now = Date.now();
    const targetId = String(id);
    const currentLogs = liveStateRef.current.studyLogs;
    const nextLogs = currentLogs.map((log) => {
      if (String(log.id) === targetId) {
        const merged: StudyLogRecord = {
          ...log,
          ...patch,
          updatedAt: now,
          version: (log.version || 1) + 1,
        };
        if (Array.isArray(merged.tags) && merged.tags.length === 0) {
          delete merged.tags;
        }
        return merged;
      }
      return log;
    });
    setStudyLogs(nextLogs);
    liveStateRef.current = {
      ...liveStateRef.current,
      studyLogs: nextLogs,
    };

    showToast('✓ Study session updated successfully!');
  };

  const deleteStudyLog = (id: string) => {
    const now = Date.now();
    const targetId = String(id);
    const currentLogs = liveStateRef.current.studyLogs;
    const target = currentLogs.find((l) => String(l.id) === targetId);
    if (target) {
      tombstoneCacheRef.current.studyLogs[targetId] = {
        ...target,
        isDeleted: true,
        updatedAt: now,
        version: (target.version || 1) + 1,
      };
    }
    const activeLogs = currentLogs.filter((l) => String(l.id) !== targetId);
    setStudyLogs(activeLogs);
    liveStateRef.current = {
      ...liveStateRef.current,
      studyLogs: activeLogs,
    };
    showToast('Study log entry removed.');
  };

  const resetStudyLogs = () => {
    const now = Date.now();
    for (const l of liveStateRef.current.studyLogs) {
      tombstoneCacheRef.current.studyLogs[String(l.id)] = {
        ...l,
        isDeleted: true,
        updatedAt: now,
        version: (l.version || 1) + 1,
      };
    }
    setStudyLogs([]);
    liveStateRef.current = {
      ...liveStateRef.current,
      studyLogs: [],
    };
    showToast('Study hours history cleared.');
  };

  const addExamScore = (record: Omit<ExamScoreRecord, 'id' | 'timestamp'>): string => {
    const now = Date.now();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;
    const cat = record.category || (record.type === 'Quiz' ? 'terms' : 'problems');
    const newRecord: ExamScoreRecord = {
      ...record,
      id: generateUniqueId('score'),
      timestamp: now,
      updatedAt: now,
      version: 1,
      userId: currentUid,
      category: cat,
    };
    const nextScores = [newRecord, ...liveStateRef.current.examScores];
    setExamScores(nextScores);
    liveStateRef.current = {
      ...liveStateRef.current,
      examScores: nextScores,
    };

    // Automatically update the selected Analytics counter (Terms Answered vs Problems Answered)
    if (cat === 'terms') {
      incrementTermsAnswered(newRecord.totalItems);
    } else {
      incrementProblemsAnswered(newRecord.totalItems);
    }

    checkInStreak();
    showToast(`📊 ${record.type} recorded! Added +${newRecord.totalItems} to ${cat === 'terms' ? 'Terms' : 'Problems'} Answered!`);

    const passed = record.percentage >= 70;
    sendNotification({
      title: `📝 Mock Exam Logged: ${record.type} (${record.area})`,
      body: `Scored ${record.correctItems}/${record.totalItems} (${record.percentage}%). ${
        passed
          ? '🎯 Passed 70% CELE passing threshold! Topnotcher performance!'
          : 'Keep drilling! Review incorrect concepts in your Error Diary Ledger to push past 70%.'
      }`,
      type: 'exam',
      actionUrl: 'reports',
      chimeType: passed ? 'success' : 'alert',
    });

    return newRecord.id;
  };

  const deleteExamScore = (id: string) => {
    const now = Date.now();
    const targetId = String(id);
    const currentScores = liveStateRef.current.examScores;
    const target = currentScores.find((s) => String(s.id) === targetId);
    if (target) {
      tombstoneCacheRef.current.examScores[targetId] = {
        ...target,
        isDeleted: true,
        updatedAt: now,
        version: (target.version || 1) + 1,
      };
    }
    const activeScores = currentScores.filter((s) => String(s.id) !== targetId);
    setExamScores(activeScores);
    liveStateRef.current = {
      ...liveStateRef.current,
      examScores: activeScores,
    };
    showToast('Exam record removed.');
  };

  const updateExamScore = (id: string, patch: Partial<ExamScoreRecord>) => {
    const now = Date.now();
    const targetId = String(id);
    const nextScores = liveStateRef.current.examScores.map((s) => {
      if (String(s.id) === targetId) {
        const trimmedNotes = patch.notes !== undefined ? (patch.notes.trim() || undefined) : s.notes;
        const updated: ExamScoreRecord = {
          ...s,
          ...patch,
          notes: trimmedNotes,
          gateTitle:
            patch.notes !== undefined && s.gateTitle
              ? trimmedNotes?.replace(/\s*\(Attempt #\d+\)\s*$/i, '').trim() || s.gateTitle
              : s.gateTitle,
          category: patch.category !== undefined ? patch.category : (s.category || 'problems'),
          updatedAt: now,
          version: (s.version || 1) + 1,
        };
        if (patch.correctItems !== undefined || patch.totalItems !== undefined) {
          const total = patch.totalItems !== undefined ? patch.totalItems : s.totalItems;
          const correct = patch.correctItems !== undefined ? patch.correctItems : s.correctItems;
          updated.percentage = total > 0 ? Number(((correct / total) * 100).toFixed(1)) : 0;
        }
        return updated;
      }
      return s;
    });

    setExamScores(nextScores);
    liveStateRef.current = {
      ...liveStateRef.current,
      examScores: nextScores,
    };

    showToast('✓ Gradebook score updated and synced across devices!');
  };

  const addLedgerEntry = (entry: Omit<LedgerEntry, 'id' | 'timestamp'>) => {
    const now = Date.now();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;
    const newEntry: LedgerEntry = {
      ...entry,
      id: generateUniqueId('led'),
      timestamp: now,
      updatedAt: now,
      version: 1,
      userId: currentUid,
    };
    const nextLedger = [newEntry, ...liveStateRef.current.ledgerEntries];
    setLedgerEntries(nextLedger);
    liveStateRef.current = {
      ...liveStateRef.current,
      ledgerEntries: nextLedger,
    };

    checkInStreak();
    showToast(`📝 Saved "${entry.topic}" to Error Diary Ledger!`);

    sendNotification({
      title: `📖 Mistake Logged: ${entry.topic}`,
      body: `Mistake recorded under ${entry.area}. "Smart engineers never make the same mistake twice!"`,
      type: 'system',
      actionUrl: 'ledger',
      chimeType: 'alert',
    });
  };

  const updateLedgerEntry = (id: string, patch: Partial<LedgerEntry>) => {
    const now = Date.now();
    const targetId = String(id);
    const baseEntries = liveStateRef.current.ledgerEntries;

    const nextLedger = baseEntries.map((item) => {
      if (String(item.id) !== targetId) return item;
      const merged: LedgerEntry = {
        ...item,
        ...patch,
        updatedAt: now,
        version: (item.version || 1) + 1,
      };
      if (Array.isArray(merged.tags) && merged.tags.length === 0) {
        delete merged.tags;
      }
      return merged;
    });

    setLedgerEntries(nextLedger);
    liveStateRef.current = {
      ...liveStateRef.current,
      ledgerEntries: nextLedger,
    };

    showToast('✓ Ledger entry updated!');
  };

  const deleteLedgerEntry = (id: string) => {
    const now = Date.now();
    const targetId = String(id);
    const currentLedger = liveStateRef.current.ledgerEntries;
    const target = currentLedger.find((e) => String(e.id) === targetId);
    if (target) {
      tombstoneCacheRef.current.ledgerEntries[targetId] = {
        ...target,
        isDeleted: true,
        updatedAt: now,
        version: (target.version || 1) + 1,
      };
    }
    const activeLedger = currentLedger.filter((e) => String(e.id) !== targetId);
    setLedgerEntries(activeLedger);
    liveStateRef.current = {
      ...liveStateRef.current,
      ledgerEntries: activeLedger,
    };

    showToast('Ledger entry deleted.');
  };

  const toggleStarLedger = (id: string) => {
    const now = Date.now();
    const targetId = String(id);
    const nextLedger = liveStateRef.current.ledgerEntries.map((item) =>
      String(item.id) === targetId
        ? {
            ...item,
            starred: !item.starred,
            updatedAt: now,
            version: (item.version || 1) + 1,
          }
        : item
    );
    setLedgerEntries(nextLedger);
    liveStateRef.current = {
      ...liveStateRef.current,
      ledgerEntries: nextLedger,
    };
  };

  // ==========================================
  // ASCENSION PROGRESSION & REWARD ENGINE (UNIFIED WITH ASCENSION GATE)
  // ==========================================
  const toggleAscensionInProgress = (topicId: string) => {
    if (!ASCENSION_TOPIC_MAP[topicId]) return;
    const latestAscension = liveStateRef.current.ascensionState;
    if (latestAscension.topicClaims[topicId]) {
      showToast('This topic has already been cleared & claimed.');
      return;
    }

    const now = Date.now();
    const isAlreadyInProgress = latestAscension.inProgressTopicIds.includes(topicId);
    const nextInProgress = isAlreadyInProgress
      ? latestAscension.inProgressTopicIds.filter((id) => id !== topicId)
      : [...latestAscension.inProgressTopicIds, topicId];

    const nextState: AscensionState = {
      ...latestAscension,
      inProgressTopicIds: nextInProgress,
      updatedAt: now,
      version: (latestAscension.version || 1) + 1,
    };

    setAscensionState(nextState);
    liveStateRef.current = {
      ...liveStateRef.current,
      ascensionState: nextState,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(nextState));
    } catch {}

    if (activeUidRef.current && activeUidRef.current !== 'guest') {
      const uid = activeUidRef.current;
      if (quotaPausedRef.current) {
        dirtyCloudSyncRef.current = true;
      } else {
        updateAscensionMetaOnUserDoc(uid, nextState, syncClientIdRef.current)
          .then(() => {
            removeOfflineQueueItems(uid, (q) => q.kind === 'ascension-meta');
          })
          .catch((err) => {
            enqueueOfflineSyncTask(uid, { id: 'ascension-meta', kind: 'ascension-meta' }, err);
          });
      }
    }

    showToast(isAlreadyInProgress ? 'Removed from Active Quests.' : '⚔️ Added to Active Study Quests!');
  };

  const completeAscensionChallenge = (params: {
    topicId: string;
    tier: ChallengeTier;
    note?: string;
    verificationMode?: 'drill' | 'derivation' | 'concept';
    verificationSource?: 'manual' | 'practice-gate' | 'red-gate';
    gateId?: string;
    bestGateScore?: number;
    gateClearedAt?: number;
    silentToast?: boolean;
    skipMetaRootWrite?: boolean;
  }): {
    success: boolean;
    reason?: string;
    rpAwarded?: number;
    deltaRp?: number;
    isUpgrade?: boolean;
    rankUp?: boolean;
    previousRankName?: string;
    newRankName?: string;
  } => {
    const topicDef = ASCENSION_TOPIC_MAP[params.topicId];
    if (!topicDef) {
      if (!params.silentToast) showToast('Invalid CELE topic reference.');
      return { success: false, reason: 'Invalid topic' };
    }

    const tierDef = CHALLENGE_TIERS[params.tier];
    if (!tierDef) {
      return { success: false, reason: 'Invalid challenge tier' };
    }

    const latestAscension = liveStateRef.current.ascensionState;
    const existingClaim = latestAscension.topicClaims[topicDef.id];
    const isUpgrade = Boolean(existingClaim);

    // Tier Delta Guardrail: Block duplicate/same-tier/downgrade claims; only higher tier unlocks delta RP up to 30 RP cap
    if (existingClaim && TIER_ORDER[tierDef.id] <= TIER_ORDER[existingClaim.tier]) {
      if (!params.silentToast) {
        playSoundEvent('error_action');
        showToast('⚠️ Select a higher challenge tier to earn delta Rank Points (max 30 RP/topic).');
      }
      return { success: false, reason: 'Tier already claimed or capped at 30 RP' };
    }

    const deltaRp = getTierUpgradeDelta(existingClaim, tierDef.id);
    if (deltaRp <= 0) {
      if (!params.silentToast) {
        playSoundEvent('error_action');
        showToast('⚠️ Topic already at maximum 30 RP mastery.');
      }
      return { success: false, reason: 'Already at max 30 RP' };
    }

    const now = Date.now();
    const prevMetrics = computeAscensionMetrics(latestAscension);

    const sourcePriority = { manual: 1, 'practice-gate': 2, 'red-gate': 3 } as const;
    const prevSource = existingClaim?.verificationSource || 'manual';
    const nextSource = params.verificationSource || 'manual';
    const resolvedSource =
      sourcePriority[nextSource] >= sourcePriority[prevSource] ? nextSource : prevSource;
    const resolvedBestGateScore =
      typeof params.bestGateScore === 'number'
        ? Math.max(existingClaim?.bestGateScore || 0, params.bestGateScore)
        : existingClaim?.bestGateScore;

    const savedClaim: AscensionTopicClaim = {
      id: existingClaim?.id || topicDef.id,
      topicId: topicDef.id,
      area: topicDef.area,
      tier: tierDef.id,
      rpAwarded: tierDef.rp,
      completedAt: existingClaim ? existingClaim.completedAt : now,
      updatedAt: now,
      userId: activeUidRef.current !== 'guest' ? activeUidRef.current : undefined,
      initialTier: existingClaim?.initialTier || existingClaim?.tier || tierDef.id,
      upgradeCount: existingClaim ? (existingClaim.upgradeCount || 0) + 1 : 0,
      isDeleted: false,
      version: (existingClaim?.version || 0) + 1,
      note: params.note?.trim()
        ? params.note.trim().slice(0, 600)
        : existingClaim?.note,
      verificationMode: params.verificationMode || existingClaim?.verificationMode || 'drill',
      verificationSource: resolvedSource,
      gateId: params.gateId || existingClaim?.gateId,
      bestGateScore: resolvedBestGateScore,
      gateClearedAt: params.gateClearedAt || existingClaim?.gateClearedAt,
    };

    const draftState: AscensionState = sanitizeAscensionState({
      ...latestAscension,
      topicClaims: {
        ...latestAscension.topicClaims,
        [topicDef.id]: savedClaim,
      },
      inProgressTopicIds: latestAscension.inProgressTopicIds.filter((id) => id !== topicDef.id),
      updatedAt: now,
      version: (latestAscension.version || 1) + 1,
    });

    const nextMetrics = computeAscensionMetrics(draftState);

    const unlockedRankChanged = nextMetrics.effectiveRank.id !== prevMetrics.effectiveRank.id;
    const rankHistory = [...draftState.unlockedRankHistory];
    if (
      unlockedRankChanged &&
      !rankHistory.some((h) => h.rank === nextMetrics.effectiveRank.id)
    ) {
      rankHistory.push({
        rank: nextMetrics.effectiveRank.id,
        unlockedAt: now,
        totalRp: nextMetrics.totalRp,
      });
    }

    const finalState: AscensionState = {
      ...draftState,
      unlockedRankHistory: rankHistory,
    };

    setAscensionState(finalState);
    liveStateRef.current = {
      ...liveStateRef.current,
      ascensionState: finalState,
    };

    try {
      localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(finalState));
    } catch {}

    if (activeUidRef.current && activeUidRef.current !== 'guest') {
      const uid = activeUidRef.current;
      if (quotaPausedRef.current) {
        dirtyCloudSyncRef.current = true;
        const nextQueue = upsertOfflineSyncQueueItem(
          offlineQueueRef.current,
          {
            id: `ascension-claim:${savedClaim.topicId}`,
            uid,
            kind: 'ascension-claim',
            topicId: savedClaim.topicId,
            claim: savedClaim,
            lastError: lastSyncError || 'resource-exhausted',
            errorCode: 'resource-exhausted',
            errorCategory: 'quota',
          },
          { incrementAttempts: false }
        );
        setOfflineQueueForUid(uid, nextQueue);
      } else {
        lastRemoteSyncTimestampRef.current = now;
        setSyncStatus('syncing');
        const writes: Array<Promise<void>> = [
          syncAscensionClaimToSubcollection(uid, savedClaim),
        ];
        if (!params.skipMetaRootWrite) {
          writes.push(updateAscensionMetaOnUserDoc(uid, finalState, syncClientIdRef.current));
        }
        Promise.all(writes)
          .then(() => {
            removeOfflineQueueItems(
              uid,
              (q) =>
                (!params.skipMetaRootWrite && q.kind === 'ascension-meta') ||
                (q.kind === 'ascension-claim' && q.topicId === savedClaim.topicId)
            );
            setSyncStatus(resolveQueueSyncStatus(offlineQueueRef.current));
          })
          .catch((err) => {
            enqueueOfflineSyncTask(
              uid,
              {
                id: `ascension-claim:${savedClaim.topicId}`,
                kind: 'ascension-claim',
                topicId: savedClaim.topicId,
                claim: savedClaim,
              },
              err
            );
            if (!params.skipMetaRootWrite) {
              enqueueOfflineSyncTask(
                uid,
                { id: 'ascension-meta', kind: 'ascension-meta' },
                err,
                { incrementAttempts: false }
              );
            }
          });
      }
    }

    checkInStreak();

    if (unlockedRankChanged) {
      const prevUnlockedIds = new Set(prevMetrics.unlockedAchievements.map((a) => a.id));
      const newlyUnlockedAchievements = nextMetrics.unlockedAchievements.filter(
        (a) => !prevUnlockedIds.has(a.id)
      );
      soundPackManager.playRankAscensionFanfare(nextMetrics.effectiveRank.id);
      setActiveRankUpEvent({
        previousRank: prevMetrics.effectiveRank,
        newRank: nextMetrics.effectiveRank,
        totalRp: nextMetrics.totalRp,
        newlyUnlockedAchievements,
        triggerTopicTitle: topicDef.title,
        isReplay: false,
      });
      showToast(
        `⚡ Rank Up! ${prevMetrics.effectiveRank.shortLabel} → ${nextMetrics.effectiveRank.shortLabel} (+${deltaRp} RP)`
      );
      sendNotification({
        title: `⚡ Ascension Rank Up: ${nextMetrics.effectiveRank.name}!`,
        body: `${isUpgrade ? 'Upgraded' : 'Cleared'} "${topicDef.title}" (${tierDef.name}, +${deltaRp} RP). Total: ${nextMetrics.totalRp.toLocaleString()} RP.`,
        type: 'system',
        actionUrl: 'ascension',
        chimeType: 'success',
      });
    } else if (!prevMetrics.isBalanceLocked && nextMetrics.isBalanceLocked && nextMetrics.blockedTargetRank) {
      if (!params.silentToast) {
        playSoundEvent('topic_complete');
        showToast(
          `+${deltaRp} RP earned! Complete >=${nextMetrics.blockedTargetRank.minAreaCompletionPct}% in MSTE, PSAD & HPGE to unlock ${nextMetrics.blockedTargetRank.shortLabel}.`
        );
      }
      sendNotification({
        title: `⚖️ Balance Gate Active for ${nextMetrics.blockedTargetRank.shortLabel}`,
        body: `You reached ${nextMetrics.totalRp.toLocaleString()} RP! Reach at least ${nextMetrics.blockedTargetRank.minAreaCompletionPct}% completion in MSTE, PSAD, and HPGE to unlock ${nextMetrics.blockedTargetRank.name}.`,
        type: 'system',
        actionUrl: 'ascension',
        chimeType: 'alert',
      });
    } else if (!params.silentToast) {
      playSoundEvent('topic_complete');
      showToast(
        isUpgrade
          ? `⬆️ Tier Upgraded: "${topicDef.title}" → ${tierDef.name} (+${deltaRp} RP delta)`
          : `⚔️ Quest Cleared: "${topicDef.title}" (+${deltaRp} RP)`
      );
    }

    return {
      success: true,
      rpAwarded: tierDef.rp,
      deltaRp,
      isUpgrade,
      rankUp: unlockedRankChanged,
      previousRankName: prevMetrics.effectiveRank.shortLabel,
      newRankName: nextMetrics.effectiveRank.shortLabel,
    };
  };

  /**
   * Unifies Ascension Gate PDF clears directly with Ascension Mastery (RP, tier upgrades,
   * Gate-Verified provenance badges, Red Gate remediation quests, and Rank-Up celebrations).
   */
  const recordGateClearToAscension = (params: {
    gate: AscensionGateKey;
    mode: GateFeedbackMode;
    percentage: number;
    totalItems: number;
  }): GateAscensionImpact => {
    const linkedTopicRefs = getGateTopics(params.gate);
    const validTargets = linkedTopicRefs
      .map((ref) => ASCENSION_TOPIC_MAP[ref.topicId])
      .filter((def): def is NonNullable<typeof def> => Boolean(def));

    const qualification = evaluateGateAscensionQualification({
      mode: params.mode,
      percentage: params.percentage,
      totalItems: params.totalItems,
    });

    const roundedPct = Number(params.percentage.toFixed(1));

    if (validTargets.length === 0) {
      return {
        qualifiedTier: null,
        rpAwarded: 0,
        deltaRp: 0,
        isUpgrade: false,
        rankUp: false,
        scoreRecorded: roundedPct,
        statusText: qualification.summaryReason,
        isRemediationMarked: false,
      };
    }

    const now = Date.now();
    const initialMetrics = computeAscensionMetrics(liveStateRef.current.ascensionState);
    const topicResults: GateTopicImpactResult[] = [];
    let totalDeltaRp = 0;
    let highestRpAwarded = 0;
    let anyUpgrade = false;
    let anyRankUp = false;
    let latestNewRankShortLabel: string | undefined;
    let anyRemediationMarked = false;
    let singleTopicStatusText: string | null = null;

    for (const topicDef of validTargets) {
      const latestAscension = liveStateRef.current.ascensionState;
      const existingClaim = latestAscension.topicClaims[topicDef.id] || null;

      // Case 1: Score qualified for an Ascension Tier AND either unclaimed or higher tier upgrade
      if (
        qualification.qualifiedTier &&
        (!existingClaim || TIER_ORDER[qualification.qualifiedTier] > TIER_ORDER[existingClaim.tier])
      ) {
        const challengeRes = completeAscensionChallenge({
          topicId: topicDef.id,
          tier: qualification.qualifiedTier,
          verificationMode: 'drill',
          verificationSource: qualification.verificationSource,
          gateId: params.gate.id,
          bestGateScore: roundedPct,
          gateClearedAt: now,
          note: `${params.mode === 'red' ? 'Red Gate' : 'Practice Raid'} Clear: ${roundedPct.toFixed(1)}% (${params.totalItems} items) on "${params.gate.title}"`,
          silentToast: true,
          skipMetaRootWrite: true,
        });

        const deltaRp = challengeRes.deltaRp || 0;
        if (challengeRes.success) {
          totalDeltaRp += deltaRp;
          highestRpAwarded = Math.max(highestRpAwarded, challengeRes.rpAwarded || 0);
          if (existingClaim) anyUpgrade = true;
          if (challengeRes.rankUp) {
            anyRankUp = true;
            latestNewRankShortLabel = challengeRes.newRankName;
          }
          topicResults.push({
            topicId: topicDef.id,
            code: topicDef.code,
            title: topicDef.title,
            deltaRp,
            qualifiedTier: qualification.qualifiedTier,
            isUpgrade: Boolean(existingClaim),
            isRemediationMarked: false,
          });
          if (validTargets.length === 1) {
            singleTopicStatusText = existingClaim
              ? `Upgraded "${topicDef.title}" to ${CHALLENGE_TIERS[qualification.qualifiedTier].name} (+${deltaRp} RP delta via ${params.mode === 'red' ? 'Red Gate' : 'Practice Raid'})!`
              : `Verified "${topicDef.title}" at ${CHALLENGE_TIERS[qualification.qualifiedTier].name} (+${deltaRp} RP via ${params.mode === 'red' ? 'Red Gate' : 'Practice Raid'})!`;
          }
          continue;
        }
      }

      // Case 2: Cleared gate, already owned same or higher tier -> upgrade Gate provenance & best score silently (no double RP)
      if (qualification.qualifiedTier && existingClaim) {
        const sourcePriority = { manual: 1, 'practice-gate': 2, 'red-gate': 3 } as const;
        const prevSource = existingClaim.verificationSource || 'manual';
        const resolvedSource =
          sourcePriority[qualification.verificationSource] >= sourcePriority[prevSource]
            ? qualification.verificationSource
            : prevSource;
        const nextBest = Math.max(existingClaim.bestGateScore || 0, roundedPct);
        const shouldUpdateClaim =
          resolvedSource !== prevSource ||
          nextBest > (existingClaim.bestGateScore || 0) ||
          !existingClaim.gateClearedAt;

        if (shouldUpdateClaim) {
          const updatedClaim: AscensionTopicClaim = {
            ...existingClaim,
            verificationSource: resolvedSource,
            gateId: params.gate.id,
            bestGateScore: nextBest,
            gateClearedAt: now,
            updatedAt: now,
            version: (existingClaim.version || 1) + 1,
          };
          const updatedState = sanitizeAscensionState({
            ...latestAscension,
            topicClaims: {
              ...latestAscension.topicClaims,
              [topicDef.id]: updatedClaim,
            },
            updatedAt: now,
            version: (latestAscension.version || 1) + 1,
          });
          setAscensionState(updatedState);
          liveStateRef.current = {
            ...liveStateRef.current,
            ascensionState: updatedState,
          };
          try {
            localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(updatedState));
          } catch {}
          if (activeUidRef.current && activeUidRef.current !== 'guest') {
            const uid = activeUidRef.current;
            if (quotaPausedRef.current) {
              dirtyCloudSyncRef.current = true;
              const nextQueue = upsertOfflineSyncQueueItem(
                offlineQueueRef.current,
                {
                  id: `ascension-claim:${updatedClaim.topicId}`,
                  uid,
                  kind: 'ascension-claim',
                  topicId: updatedClaim.topicId,
                  claim: updatedClaim,
                  lastError: lastSyncError || 'resource-exhausted',
                  errorCode: 'resource-exhausted',
                  errorCategory: 'quota',
                },
                { incrementAttempts: false }
              );
              setOfflineQueueForUid(uid, nextQueue);
            } else {
              syncAscensionClaimToSubcollection(uid, updatedClaim)
                .then(() => {
                  removeOfflineQueueItems(
                    uid,
                    (q) => q.kind === 'ascension-claim' && q.topicId === updatedClaim.topicId
                  );
                })
                .catch((err) => {
                  enqueueOfflineSyncTask(
                    uid,
                    {
                      id: `ascension-claim:${updatedClaim.topicId}`,
                      kind: 'ascension-claim',
                      topicId: updatedClaim.topicId,
                      claim: updatedClaim,
                    },
                    err
                  );
                });
            }
          }
        }

        highestRpAwarded = Math.max(highestRpAwarded, existingClaim.rpAwarded);
        topicResults.push({
          topicId: topicDef.id,
          code: topicDef.code,
          title: topicDef.title,
          deltaRp: 0,
          qualifiedTier: existingClaim.tier,
          isUpgrade: false,
          isRemediationMarked: false,
        });

        if (validTargets.length === 1) {
          singleTopicStatusText =
            existingClaim.rpAwarded >= 30
              ? `Topic already maxed at 30/30 RP — recorded ${roundedPct.toFixed(1)}% Gate defense!`
              : `Already holds ${CHALLENGE_TIERS[existingClaim.tier].name} (${existingClaim.rpAwarded}/30 RP). Clear a ${existingClaim.tier === 'basic' ? 'Practice >=85% or Red Gate >=60%' : 'Red Gate >=80% (10+ items)'} to earn +${30 - existingClaim.rpAwarded} delta RP.`;
        }
        continue;
      }

      // Case 3: Failed Red Gate (<60%) on unclaimed topic -> mark as Active Quest remediation
      let markedThisTopic = false;
      if (
        qualification.isRemediationRecommended &&
        !existingClaim &&
        !latestAscension.inProgressTopicIds.includes(topicDef.id)
      ) {
        markedThisTopic = true;
        anyRemediationMarked = true;
        const nextState = sanitizeAscensionState({
          ...latestAscension,
          inProgressTopicIds: [...latestAscension.inProgressTopicIds, topicDef.id],
          updatedAt: now,
          version: (latestAscension.version || 1) + 1,
        });
        setAscensionState(nextState);
        liveStateRef.current = {
          ...liveStateRef.current,
          ascensionState: nextState,
        };
        try {
          localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(nextState));
        } catch {}
        // Remediation active-quest list changes are included in clearAndSubmitGateExam's coalesced root snapshot flush
        if (activeUidRef.current && activeUidRef.current !== 'guest') {
          dirtyCloudSyncRef.current = true;
        }
      }

      highestRpAwarded = Math.max(highestRpAwarded, existingClaim?.rpAwarded || 0);
      topicResults.push({
        topicId: topicDef.id,
        code: topicDef.code,
        title: topicDef.title,
        deltaRp: 0,
        qualifiedTier: existingClaim?.tier || null,
        isUpgrade: false,
        isRemediationMarked: markedThisTopic,
      });
    }

    const finalMetrics = computeAscensionMetrics(liveStateRef.current.ascensionState);
    if (anyRankUp && finalMetrics.effectiveRank.id !== initialMetrics.effectiveRank.id && validTargets.length > 1) {
      const initialUnlockedIds = new Set(initialMetrics.unlockedAchievements.map((a) => a.id));
      const newlyUnlocked = finalMetrics.unlockedAchievements.filter(
        (a) => !initialUnlockedIds.has(a.id)
      );
      setActiveRankUpEvent({
        previousRank: initialMetrics.effectiveRank,
        newRank: finalMetrics.effectiveRank,
        totalRp: finalMetrics.totalRp,
        newlyUnlockedAchievements: newlyUnlocked,
        triggerTopicTitle: validTargets.map((t) => t.code).join(' + '),
        isReplay: false,
      });
      latestNewRankShortLabel = finalMetrics.effectiveRank.shortLabel;
    }

    let statusText = singleTopicStatusText || qualification.summaryReason;
    if (validTargets.length > 1) {
      const awardedTopics = topicResults.filter((r) => r.deltaRp > 0);
      const remediatedTopics = topicResults.filter((r) => r.isRemediationMarked);
      if (totalDeltaRp > 0 && qualification.qualifiedTier) {
        statusText = `Awarded +${totalDeltaRp} RP across ${awardedTopics.length}/${validTargets.length} linked topics (${awardedTopics.map((r) => r.code).join(', ')}) at ${CHALLENGE_TIERS[qualification.qualifiedTier].name} via ${params.mode === 'red' ? 'Red Gate' : 'Practice Raid'}!`;
      } else if (qualification.qualifiedTier) {
        statusText = `All ${validTargets.length} linked topics (${validTargets.map((t) => t.code).join(', ')}) already hold >= ${CHALLENGE_TIERS[qualification.qualifiedTier].name} mastery — recorded ${roundedPct.toFixed(1)}% Gate defense.`;
      } else if (remediatedTopics.length > 0) {
        statusText = `Flagged ${remediatedTopics.length} unclaimed topic${remediatedTopics.length > 1 ? 's' : ''} (${remediatedTopics.map((r) => r.code).join(', ')}) as Active Quests for review (<60% in Red Gate).`;
      }
    }

    return {
      qualifiedTier: qualification.qualifiedTier,
      rpAwarded: highestRpAwarded,
      deltaRp: totalDeltaRp,
      isUpgrade: anyUpgrade,
      rankUp: anyRankUp,
      newRankShortLabel: latestNewRankShortLabel,
      scoreRecorded: roundedPct,
      isRemediationMarked: anyRemediationMarked,
      statusText,
      topicResults,
    };
  };

  // ==========================================
  // PERSISTENT ASCENSION GATE EXAM ENGINE
  // ==========================================
  const clearLastGateSummary = () => {
    setLastGateSummary(null);
  };

  const launchGateForTopic = (topicId: string) => {
    if (!ASCENSION_TOPIC_MAP[topicId]) return;
    setPendingGateTopicId(topicId);
    setView('ascension-gate');
  };

  const enterGateExam = async (
    gate: AscensionGateKey,
    timeMinutes: number,
    mode: GateFeedbackMode,
    options?: {
      sessionItemsCount?: number;
      continueSaved?: boolean;
    }
  ): Promise<{ ok: boolean; reason?: 'error' }> => {
    try {
      if (activeMonarchDomainRef.current) {
        showToast("👑 Finish or exit your active Monarch's Domain session first.");
        return { ok: false, reason: 'error' };
      }
      const freshGate = loadGateKeys().find((g) => g.id === gate.id) || gate;

      const totalItems = Math.max(1, freshGate.totalItems || 1);
      const shouldResume = Boolean(options?.continueSaved && freshGate.savedProgress);

      let restoredAnswers: Record<number, string> = {};
      let restoredFlags: Record<number, boolean> = {};
      let restoredElapsed = 0;
      let sessionItemNumbers: number[] = [];

      if (shouldResume && freshGate.savedProgress) {
        restoredAnswers = { ...(freshGate.savedProgress.userAnswers || {}) };
        restoredFlags = { ...(freshGate.savedProgress.flaggedItems || {}) };
        restoredElapsed = Math.max(0, freshGate.savedProgress.elapsedSeconds || 0);
        const unansweredPool = Array.from({ length: totalItems }, (_, idx) => idx + 1).filter(
          (itemNum) => !restoredAnswers[itemNum]
        );
        const targetCount = Math.max(
          1,
          Math.min(
            unansweredPool.length > 0 ? unansweredPool.length : totalItems,
            options?.sessionItemsCount ?? (unansweredPool.length > 0 ? unansweredPool.length : totalItems)
          )
        );
        sessionItemNumbers =
          unansweredPool.length > 0
            ? unansweredPool.slice(0, targetCount)
            : Array.from({ length: totalItems }, (_, idx) => idx + 1);
      } else {
        const targetCount = Math.max(
          1,
          Math.min(totalItems, options?.sessionItemsCount ?? totalItems)
        );
        sessionItemNumbers = Array.from({ length: targetCount }, (_, idx) => idx + 1);
      }

      const limitSec = Math.max(60, Math.round(timeMinutes) * 60);
      preSittingSavedProgressRef.current[freshGate.id] = freshGate.savedProgress
        ? {
            ...freshGate.savedProgress,
            userAnswers: { ...(freshGate.savedProgress.userAnswers || {}) },
            flaggedItems: { ...(freshGate.savedProgress.flaggedItems || {}) },
          }
        : null;
      gateAutoSubmittedRef.current = false;
      if (firestoreDebounceTimer.current !== null) {
        window.clearTimeout(firestoreDebounceTimer.current);
        firestoreDebounceTimer.current = null;
        scheduledSyncDeadlineRef.current = null;
        dirtyCloudSyncRef.current = true;
      }
      const nextSession: ActiveGateExamSession = {
        gate: freshGate,
        mode,
        timeLimitSeconds: limitSec,
        remainingSeconds: limitSec,
        elapsedSeconds: restoredElapsed,
        sittingElapsedSeconds: 0,
        isPaused: false,
        userAnswers: restoredAnswers,
        flaggedItems: restoredFlags,
        startedAt: Date.now(),
        sessionItemNumbers,
        sessionTargetCount: sessionItemNumbers.length,
        resumedFromProgress: shouldResume,
      };
      activeGateExamRef.current = nextSession;
      setActiveGateExam(nextSession);
      playSoundEvent('mock_start');
      showToast(
        shouldResume
          ? `⚔️ Resumed Quest: ${freshGate.title} (${sessionItemNumbers.length} target items)`
          : `⚔️ Entered Gate: ${freshGate.title} (${sessionItemNumbers.length}/${totalItems} items • ${
              mode === 'practice' ? 'Practice Raid' : 'Red Gate'
            })`
      );
      return { ok: true };
    } catch (err) {
      console.error('Error launching Ascension Gate exam:', err);
      return { ok: false, reason: 'error' };
    }
  };

  const togglePauseGateExam = () => {
    const currentSnapshot = activeGateExamRef.current;
    if (!currentSnapshot) return;
    const willPause = !currentSnapshot.isPaused;
    const toggledSnapshot: ActiveGateExamSession = { ...currentSnapshot, isPaused: willPause };
    activeGateExamRef.current = toggledSnapshot;

    if (willPause) {
      checkpointActiveGateProgressRef.current(toggledSnapshot, { syncNow: false });
      logGateSittingTimeRef.current(toggledSnapshot, 'Paused in Gate', 5);
    }

    setActiveGateExam((prev) => {
      if (!prev) return prev;
      const nextPaused = willPause;
      playSoundEvent(nextPaused ? 'session_pause' : 'session_resume');
      return { ...prev, isPaused: nextPaused };
    });

    if (willPause && !quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
      // Allow single-flight checkpoint upload when user explicitly pauses the Gate
      window.setTimeout(() => {
        if (!quotaPausedRef.current && activeGateExamRef.current?.isPaused) {
          void flushCloudSyncRef.current({ immediate: true, allowActiveGateUpload: true });
        }
      }, 60);
    }
  };

  const selectGateScantronChoice = (itemNum: number, letter: string) => {
    setActiveGateExam((prev) => {
      if (!prev) return prev;
      const current = prev.userAnswers[itemNum];
      const hasOfficialKey = Boolean(prev.gate.answerKey?.[itemNum]);

      // Anti-exploit guard: Once Practice Raid reveals green/red for a keyed item, lock first-attempt selection
      if (prev.mode === 'practice' && current && hasOfficialKey) {
        return prev;
      }

      const nextAnswers = { ...prev.userAnswers };
      if (current === letter) {
        delete nextAnswers[itemNum];
      } else {
        nextAnswers[itemNum] = letter;
      }
      return { ...prev, userAnswers: nextAnswers };
    });
  };

  const toggleGateScantronFlag = (itemNum: number) => {
    setActiveGateExam((prev) => {
      if (!prev) return prev;
      const nextFlags = { ...prev.flaggedItems };
      if (nextFlags[itemNum]) {
        delete nextFlags[itemNum];
      } else {
        nextFlags[itemNum] = true;
      }
      return { ...prev, flaggedItems: nextFlags };
    });
  };

  const resolveGateStudyArea = (gate: AscensionGateKey): StudyArea => {
    const gateTopics = getGateTopics(gate);
    const areas = new Set<'PSAD' | 'HPGE' | 'MSTE'>();
    gateTopics.forEach((t) => {
      const a = ASCENSION_TOPIC_MAP[t.topicId]?.area || gate.subject;
      if (a === 'PSAD' || a === 'HPGE' || a === 'MSTE') areas.add(a);
    });
    if (areas.size === 0 && (gate.subject === 'PSAD' || gate.subject === 'HPGE' || gate.subject === 'MSTE')) {
      areas.add(gate.subject);
    }
    if (areas.size === 3) return 'PSAD+HPGE+MSTE';
    if (areas.size === 2) {
      if (areas.has('PSAD') && areas.has('MSTE')) return 'PSAD+MSTE';
      if (areas.has('MSTE') && areas.has('HPGE')) return 'MSTE+HPGE';
      if (areas.has('HPGE') && areas.has('PSAD')) return 'HPGE+PSAD';
    }
    return (Array.from(areas)[0] || gate.subject || 'PSAD') as StudyArea;
  };

  const logGateSittingTime = (
    examSnapshot: ActiveGateExamSession,
    statusLabel: string,
    minSeconds = 5
  ): number => {
    const sittingSec = Math.max(0, examSnapshot.sittingElapsedSeconds || 0);
    if (sittingSec < minSeconds) {
      return 0;
    }

    const prevFlushedForSitting = loggedGateSittingSecondsRef.current.get(examSnapshot.startedAt) || 0;
    const isFirstFlushForSitting = !loggedGateSittingSecondsRef.current.has(examSnapshot.startedAt);
    const newlySyncedSec = Math.max(0, sittingSec - prevFlushedForSitting);
    if (newlySyncedSec > 0 || isFirstFlushForSitting) {
      loggedGateSittingSecondsRef.current.set(examSnapshot.startedAt, sittingSec);
      if (newlySyncedSec > 0) {
        const currentWatermark = loadStoredSeconds(GATE_SYNCED_SECONDS_KEY);
        saveStoredSeconds(GATE_SYNCED_SECONDS_KEY, currentWatermark + newlySyncedSec);
      }
    }

    const loggedHours = Math.max(0.1, Number((sittingSec / 3600).toFixed(1)));
    const now = Date.now();
    const todayStr = getTodayString();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;
    const area = resolveGateStudyArea(examSnapshot.gate);
    const gateTopics = getGateTopics(examSnapshot.gate);
    const topicCodes = gateTopics.map((t) => t.code).join(', ');
    const answeredCount = Object.keys(examSnapshot.userAnswers || {}).filter((k) =>
      Boolean(examSnapshot.userAnswers[Number(k)])
    ).length;
    const totalItems = Math.max(1, examSnapshot.gate.totalItems);
    const durationText = formatElapsedTimer(sittingSec);
    const recordId = `log-gate-${examSnapshot.startedAt}`;
    const nextNotes = `${examSnapshot.gate.title} (${answeredCount}/${totalItems} items • ${statusLabel}) • Sitting: ${durationText}${
      topicCodes ? ` • ${topicCodes}` : ''
    }`;

    const prevLogs = liveStateRef.current.studyLogs;
    const existingIdx = prevLogs.findIndex((l) => l.id === recordId && !l.isDeleted);
    const prevHours = prevLogs
      .filter((l) => !l.isDeleted && l.date === todayStr)
      .reduce((sum, l) => sum + l.hours, 0);

    let next: StudyLogRecord[];
    let nextHours: number;

    if (existingIdx >= 0) {
      const existing = prevLogs[existingIdx];
      if (existing.hours === loggedHours && existing.notes === nextNotes) {
        return loggedHours;
      }
      const updatedRecord: StudyLogRecord = {
        ...existing,
        hours: loggedHours,
        notes: nextNotes,
        updatedAt: now,
        version: (existing.version || 1) + 1,
      };
      next = prevLogs.map((item, idx) => (idx === existingIdx ? updatedRecord : item));
      nextHours = prevHours - existing.hours + loggedHours;
    } else {
      const logRecord: StudyLogRecord = {
        id: recordId,
        date: todayStr,
        area,
        hours: loggedHours,
        shift: examSnapshot.mode === 'red' ? 'Ascension Red Gate' : 'Ascension Practice Raid',
        engine: 'Ascension Gate',
        timestamp: now,
        updatedAt: now,
        version: 1,
        userId: currentUid,
        notes: nextNotes,
      };
      next = [logRecord, ...prevLogs];
      nextHours = prevHours + loggedHours;
    }

    if (prevHours < userProfile.dailyGoalHours && nextHours >= userProfile.dailyGoalHours) {
      setTimeout(() => {
        sendNotification({
          title: '🎯 Daily Study Goal Achieved!',
          body: `Congratulations Engr.! Your Ascension Gate grind pushed today's total to ${nextHours.toFixed(
            1
          )} hrs (${userProfile.dailyGoalHours}h goal reached)!`,
          type: 'timer',
          actionUrl: 'reports',
          chimeType: 'success',
        });
      }, 600);
    }

    setStudyLogs(next);
    liveStateRef.current = {
      ...liveStateRef.current,
      studyLogs: next,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(next));
    } catch {}

    if (isFirstFlushForSitting) {
      checkInStreak();
    }
    return loggedHours;
  };
  logGateSittingTimeRef.current = logGateSittingTime;

  const checkpointActiveGateProgress = (
    examSnapshot: ActiveGateExamSession,
    options?: { syncNow?: boolean }
  ) => {
    const { gate, mode, elapsedSeconds, userAnswers, flaggedItems, sessionTargetCount } = examSnapshot;
    const answeredCount = Object.values(userAnswers || {}).filter(Boolean).length;
    const flaggedCount = Object.values(flaggedItems || {}).filter(Boolean).length;
    const preExisting = preSittingSavedProgressRef.current[gate.id];
    if (answeredCount === 0 && flaggedCount === 0 && !preExisting) {
      return;
    }
    const now = Date.now();
    const storedGates = loadGateKeys();
    let changed = false;
    const updatedGates = storedGates.map((g) => {
      if (g.id !== gate.id) return g;
      changed = true;
      return {
        ...g,
        savedProgress: {
          userAnswers: { ...userAnswers },
          flaggedItems: { ...flaggedItems },
          elapsedSeconds,
          mode,
          lastSavedAt: now,
          targetItemsCount: sessionTargetCount,
        },
        updatedAt: now,
      };
    });
    if (!changed) return;
    saveGateKeys(updatedGates, { source: 'context' });
    if (options?.syncNow && activeUidRef.current && activeUidRef.current !== 'guest') {
      void flushCloudSyncRef.current();
    }
  };
  checkpointActiveGateProgressRef.current = checkpointActiveGateProgress;

  const saveGateProgressAndExit = () => {
    const examSnapshot = activeGateExamRef.current || activeGateExam;
    if (!examSnapshot) return;

    if (gateCheckpointDebounceTimer.current) {
      window.clearTimeout(gateCheckpointDebounceTimer.current);
      gateCheckpointDebounceTimer.current = null;
    }

    const { gate, mode, elapsedSeconds, userAnswers, flaggedItems, sessionTargetCount } = examSnapshot;
    const totalItems = Math.max(1, gate.totalItems);
    let answeredCount = 0;
    for (let i = 1; i <= totalItems; i++) {
      if (userAnswers[i]) answeredCount++;
    }

    const now = Date.now();
    const storedGates = loadGateKeys();
    const updatedGates = storedGates.map((g) => {
      if (g.id !== gate.id) return g;
      return {
        ...g,
        savedProgress: {
          userAnswers: { ...userAnswers },
          flaggedItems: { ...flaggedItems },
          elapsedSeconds,
          mode,
          lastSavedAt: now,
          targetItemsCount: sessionTargetCount,
        },
        updatedAt: now,
      };
    });
    delete preSittingSavedProgressRef.current[gate.id];
    saveGateKeys(updatedGates, { source: 'context' });

    const loggedHours = logGateSittingTime(examSnapshot, 'Checkpoint Saved');

    gateAutoSubmittedRef.current = false;
    setIsGateTimerRunning(false);
    activeGateExamRef.current = null;
    setActiveGateExam(null);
    playSoundEvent('session_pause');
    if (!quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
      window.setTimeout(() => {
        if (!quotaPausedRef.current) {
          void flushCloudSyncRef.current({ immediate: true });
        }
      }, 60);
    }
    showToast(
      loggedHours > 0
        ? `💾 Progress saved (${answeredCount}/${totalItems} items) & logged +${loggedHours}h study time. Score logs at 100% completion.`
        : `💾 Progress saved (${answeredCount}/${totalItems} items). Gradebook updates only after all ${totalItems} items are finished.`
    );
  };

  const clearGateSavedProgress = (gateId: string) => {
    const storedGates = loadGateKeys();
    const updatedGates = storedGates.map((g) =>
      g.id === gateId ? { ...g, savedProgress: null, updatedAt: Date.now() } : g
    );
    saveGateKeys(updatedGates, { source: 'context' });
  };

  const updateGateAnswerKeyItem = (gateId: string, itemNum: number, newLetter: string | null) => {
    const normalized = newLetter ? newLetter.toUpperCase() : null;
    const storedGates = loadGateKeys();
    const targetGate = storedGates.find((g) => g.id === gateId);
    const nextAnswerKey: Record<number, string> = { ...(targetGate?.answerKey || {}) };
    if (normalized) {
      nextAnswerKey[itemNum] = normalized;
    } else {
      delete nextAnswerKey[itemNum];
    }

    const updatedGates = storedGates.map((g) => {
      if (g.id !== gateId) return g;
      return {
        ...g,
        answerKey: nextAnswerKey,
        updatedAt: Date.now(),
      };
    });
    saveGateKeys(updatedGates, { source: 'context' });

    // Sync active session if open
    setActiveGateExam((prev) => {
      if (!prev || prev.gate.id !== gateId) return prev;
      return {
        ...prev,
        gate: {
          ...prev.gate,
          answerKey: nextAnswerKey,
          updatedAt: Date.now(),
        },
      };
    });

    // Sync summary review modal live and update Gradebook only if this attempt was already recorded
    setLastGateSummary((prev) => {
      if (!prev || prev.gateId !== gateId) return prev;
      const updatedReviewItems = prev.reviewItems.map((item) => {
        if (item.itemNumber !== itemNum) return item;
        const isCorrect = Boolean(item.userAnswer && normalized && item.userAnswer === normalized);
        return {
          ...item,
          correctAnswer: normalized,
          isCorrect,
        };
      });
      const nextCorrectItems = updatedReviewItems.filter((item) => item.isCorrect).length;
      const denom = prev.isPartial
        ? Math.max(1, prev.answeredItemsCount ?? updatedReviewItems.filter((r) => Boolean(r.userAnswer)).length)
        : Math.max(1, prev.totalItems);
      const nextPercentage = Number(((nextCorrectItems / denom) * 100).toFixed(1));

      if (prev.recordedToGradebook && prev.gradebookRecordId) {
        updateExamScore(prev.gradebookRecordId, {
          correctItems: nextCorrectItems,
          percentage: nextPercentage,
          answerKey: nextAnswerKey,
        });
        const reloaded = loadGateKeys().map((g) => {
          if (g.id !== gateId) return g;
          const nextBest = g.bestScore === null ? nextPercentage : Math.max(g.bestScore, nextPercentage);
          return {
            ...g,
            bestScore: nextBest,
            bestRawScore: nextPercentage >= nextBest ? nextCorrectItems : g.bestRawScore,
            updatedAt: Date.now(),
          };
        });
        saveGateKeys(reloaded, { source: 'context' });
      }

      return {
        ...prev,
        correctItems: nextCorrectItems,
        percentage: nextPercentage,
        reviewItems: updatedReviewItems,
      };
    });

    showToast(
      normalized
        ? `🔑 Updated Item #${itemNum} Answer Key to ${normalized}!`
        : `🔑 Cleared Item #${itemNum} Answer Key.`
    );
  };

  const exitGateExamWithoutSaving = () => {
    const examSnapshot = activeGateExamRef.current || activeGateExam;
    if (gateCheckpointDebounceTimer.current) {
      window.clearTimeout(gateCheckpointDebounceTimer.current);
      gateCheckpointDebounceTimer.current = null;
    }
    if (examSnapshot) {
      const gateId = examSnapshot.gate.id;
      const priorCheckpoint =
        gateId in preSittingSavedProgressRef.current
          ? preSittingSavedProgressRef.current[gateId] ?? null
          : null;
      delete preSittingSavedProgressRef.current[gateId];
      const storedGates = loadGateKeys();
      const restoredGates = storedGates.map((g) =>
        g.id === gateId ? { ...g, savedProgress: priorCheckpoint, updatedAt: Date.now() } : g
      );
      // Synchronously restore prior checkpoint BEFORE clearing activeGateExamRef so no discarded answers reach cloud
      saveGateKeys(restoredGates, { source: 'context' });
    }
    const loggedHours = examSnapshot ? logGateSittingTime(examSnapshot, 'Unfinished Sitting') : 0;
    gateAutoSubmittedRef.current = false;
    setIsGateTimerRunning(false);
    activeGateExamRef.current = null;
    setActiveGateExam(null);
    if (!quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
      window.setTimeout(() => {
        if (!quotaPausedRef.current && (loggedHours > 0 || dirtyCloudSyncRef.current)) {
          void flushCloudSyncRef.current({ immediate: true });
        }
      }, 60);
    }
    if (loggedHours > 0) {
      showToast(`⏱️ Unfinished sitting exited — automatically logged +${loggedHours}h study time.`);
    }
  };

  const clearAndSubmitGateExam = (): GateAttemptSummary | null => {
    const examSnapshot = activeGateExamRef.current;
    if (!examSnapshot) return null;
    if (submittedGateSittingsRef.current.has(examSnapshot.startedAt)) {
      return null;
    }
    submittedGateSittingsRef.current.add(examSnapshot.startedAt);
    activeGateExamRef.current = null;

    if (gateCheckpointDebounceTimer.current) {
      window.clearTimeout(gateCheckpointDebounceTimer.current);
      gateCheckpointDebounceTimer.current = null;
    }

    setIsGateTimerRunning(false);
    const { gate, mode, elapsedSeconds, userAnswers, flaggedItems, sessionTargetCount } = examSnapshot;
    delete preSittingSavedProgressRef.current[gate.id];
    const freshGate = loadGateKeys().find((g) => g.id === gate.id) || gate;
    const totalItems = Math.max(1, freshGate.totalItems);
    const reviewItems: GateAttemptReviewItem[] = [];
    let correctItems = 0;
    let flaggedCount = 0;
    let unansweredCount = 0;
    let answeredItemsCount = 0;

    for (let i = 1; i <= totalItems; i++) {
      const userChoice = userAnswers[i] || null;
      const correctChoice = freshGate.answerKey[i] || null;
      const isFlagged = Boolean(flaggedItems[i]);
      const isCorrect = Boolean(userChoice && correctChoice && userChoice === correctChoice);

      if (isCorrect) correctItems++;
      if (isFlagged) flaggedCount++;
      if (!userChoice) {
        unansweredCount++;
      } else {
        answeredItemsCount++;
      }

      reviewItems.push({
        itemNumber: i,
        userAnswer: userChoice,
        correctAnswer: correctChoice,
        isCorrect,
        isFlagged,
      });
    }

    const isQuestFullyCompleted = answeredItemsCount === totalItems;
    const todayStr = getTodayString();
    const gateTopics = getGateTopics(freshGate);
    const primaryTopic = gateTopics[0] || freshGate.ascensionTopic;

    // Always log accumulated study time from this sitting, even if the quest isn't finished
    const sittingLoggedHours = logGateSittingTime(
      examSnapshot,
      isQuestFullyCompleted ? 'Quest Cleared' : 'Checkpoint Saved'
    );

    // REQUIREMENT C: Only record score in the Gradebook after finishing ALL items of a quest!
    if (!isQuestFullyCompleted) {
      const partialPct =
        answeredItemsCount > 0 ? Number(((correctItems / answeredItemsCount) * 100).toFixed(1)) : 0;

      const storedGates = loadGateKeys();
      const updatedGates = storedGates.map((g) => {
        if (g.id !== freshGate.id) return g;
        return {
          ...g,
          savedProgress: {
            userAnswers: { ...userAnswers },
            flaggedItems: { ...flaggedItems },
            elapsedSeconds,
            mode,
            lastSavedAt: Date.now(),
            targetItemsCount: sessionTargetCount,
          },
          updatedAt: Date.now(),
        };
      });
      saveGateKeys(updatedGates, { source: 'context' });

      const partialSummary: GateAttemptSummary = {
        gateId: freshGate.id,
        gateTitle: freshGate.title,
        subject: freshGate.subject,
        ascensionTopic: primaryTopic,
        ascensionTopics: gateTopics,
        mode,
        attemptNumber: freshGate.attemptsCount || 0,
        correctItems,
        totalItems,
        percentage: partialPct,
        elapsedSeconds,
        flaggedCount,
        unansweredCount,
        date: todayStr,
        reviewItems,
        isPartial: true,
        answeredItemsCount,
        remainingItemsCount: totalItems - answeredItemsCount,
        recordedToGradebook: false,
        sittingLoggedHours,
      };

      activeGateExamRef.current = null;
      setActiveGateExam(null);
      setLastGateSummary(partialSummary);
      playSoundEvent('session_pause');
      if (!quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
        window.setTimeout(() => {
          if (!quotaPausedRef.current) {
            void flushCloudSyncRef.current({ immediate: true });
          }
        }, 60);
      }
      showToast(
        sittingLoggedHours > 0
          ? `💾 Checkpoint saved (${answeredItemsCount}/${totalItems}) & logged +${sittingLoggedHours}h study time. Score logs at 100% completion.`
          : `💾 Checkpoint saved (${answeredItemsCount}/${totalItems}). Finish the remaining ${
              totalItems - answeredItemsCount
            } items next time to log your score to the Gradebook.`
      );
      return partialSummary;
    }

    // Full Quest Completion (all items answered)
    const percentage = Number(((correctItems / totalItems) * 100).toFixed(1));
    const attemptNumber = (freshGate.attemptsCount || 0) + 1;

    // 1. Update persistent cele_ascension_gates metadata & clear savedProgress
    const storedGates = loadGateKeys();
    const updatedGates = storedGates.map((g) => {
      if (g.id !== freshGate.id) return g;
      const prevBest = g.bestScore;
      const nextBest = prevBest === null ? percentage : Math.max(prevBest, percentage);
      const nextBestRaw =
        prevBest === null || percentage >= prevBest ? correctItems : (g.bestRawScore ?? correctItems);
      return {
        ...g,
        attemptsCount: attemptNumber,
        bestScore: nextBest,
        bestRawScore: nextBestRaw,
        lastAttemptDate: todayStr,
        savedProgress: null,
        updatedAt: Date.now(),
      };
    });
    saveGateKeys(updatedGates, { source: 'context' });

    // 2. Record Gradebook entry (clean title format: "Name of Ascension Gate (Attempt #__)")
    const modeLabel = mode === 'practice' ? 'Practice Raid' : 'Red Gate';
    const topicString =
      gateTopics.length > 1
        ? gateTopics.map((t) => `${t.code} (${t.title})`).join(', ')
        : `${primaryTopic.code} — ${primaryTopic.title}`;

    const gradebookRecordId = addExamScore({
      type: modeLabel,
      area: freshGate.subject,
      totalItems,
      correctItems,
      percentage,
      date: todayStr,
      category: 'problems',
      notes: `${freshGate.title} (Attempt #${attemptNumber})`,
      gateId: freshGate.id,
      gateTitle: freshGate.title,
      attemptNumber,
      ascensionTopic: topicString,
      gateMode: mode,
      gateElapsedSeconds: elapsedSeconds,
      userAnswers,
      answerKey: freshGate.answerKey,
    });

    // 3. Synchronize clear result directly into Ascension progression & rewards!
    const ascensionImpact = recordGateClearToAscension({
      gate: freshGate,
      mode,
      percentage,
      totalItems,
    });

    const summary: GateAttemptSummary = {
      gateId: freshGate.id,
      gateTitle: freshGate.title,
      subject: freshGate.subject,
      ascensionTopic: primaryTopic,
      ascensionTopics: gateTopics,
      mode,
      attemptNumber,
      correctItems,
      totalItems,
      percentage,
      elapsedSeconds,
      flaggedCount,
      unansweredCount,
      date: todayStr,
      reviewItems,
      ascensionImpact,
      isPartial: false,
      answeredItemsCount: totalItems,
      remainingItemsCount: 0,
      recordedToGradebook: true,
      gradebookRecordId,
      sittingLoggedHours,
    };

    activeGateExamRef.current = null;
    setActiveGateExam(null);
    setLastGateSummary(summary);
    if (!quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
      window.setTimeout(() => {
        if (!quotaPausedRef.current) {
          void flushCloudSyncRef.current({ immediate: true });
        }
      }, 60);
    }
    if (!ascensionImpact.rankUp) {
      playSoundEvent('mock_complete');
    }
    return summary;
  };

  clearAndSubmitGateExamRef.current = clearAndSubmitGateExam;

  // ============================================================================
  // RETROACTIVE & CONTINUOUS GRADEBOOK SCAN (Evaluation Exam & Preboards Exam)
  // ============================================================================
  useEffect(() => {
    if (isSwitchingAccountRef.current) return;
    const isInitialScan = !hasCompletedInitialExamScanRef.current;
    hasCompletedInitialExamScanRef.current = true;

    const currentAscension = liveStateRef.current.ascensionState;
    const prevMetrics = computeAscensionMetrics(currentAscension);
    const reconciled = reconcileAssessmentRewards(currentAscension, examScores);
    if (!reconciled.changed) return;

    let finalState = reconciled.nextState;
    const nextMetrics = computeAscensionMetrics(finalState);
    const rankAdvanced =
      HUNTER_RANKS.findIndex((r) => r.id === nextMetrics.effectiveRank.id) >
      HUNTER_RANKS.findIndex((r) => r.id === prevMetrics.effectiveRank.id);

    if (rankAdvanced) {
      const unlockedAt = Date.now();
      const hasRankEntry = finalState.unlockedRankHistory.some(
        (h) => h.rank === nextMetrics.effectiveRank.id
      );
      if (!hasRankEntry) {
        finalState = sanitizeAscensionState({
          ...finalState,
          unlockedRankHistory: [
            ...finalState.unlockedRankHistory,
            { rank: nextMetrics.effectiveRank.id, unlockedAt, totalRp: nextMetrics.totalRp },
          ],
        });
      }
    }

    setAscensionState(finalState);
    liveStateRef.current = {
      ...liveStateRef.current,
      ascensionState: finalState,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(finalState));
    } catch {}

    if (reconciled.newlyAddedCount > 0 && reconciled.newlyAddedRp > 0 && !isApplyingRemoteUpdateRef.current) {
      showToast(
        isInitialScan
          ? `👑 Gradebook Scan: +${reconciled.newlyAddedRp} Ascension RP awarded from ${reconciled.newlyAddedCount} Evaluation/Preboards score${
              reconciled.newlyAddedCount === 1 ? '' : 's'
            }!`
          : `👑 Ascension +${reconciled.newlyAddedRp} RP awarded for recorded Exam score!`
      );
      if (!isInitialScan && rankAdvanced) {
        const prevAchIds = new Set(prevMetrics.unlockedAchievements.map((a) => a.id));
        const newlyUnlocked = nextMetrics.unlockedAchievements.filter((a) => !prevAchIds.has(a.id));
        soundPackManager.playRankAscensionFanfare(nextMetrics.effectiveRank.id);
        setActiveRankUpEvent({
          previousRank: prevMetrics.effectiveRank,
          newRank: nextMetrics.effectiveRank,
          totalRp: nextMetrics.totalRp,
          newlyUnlockedAchievements: newlyUnlocked,
          triggerTopicTitle: 'Evaluation & Preboards Mastery',
          isReplay: false,
        });
      }
    }
  }, [examScores]);

  // ============================================================================
  // MONARCH'S DOMAIN SPECIAL GATE ENGINE
  // ============================================================================
  const clearLastMonarchSummary = () => {
    setLastMonarchSummary(null);
  };

  const logMonarchSittingTime = (
    sessionSnapshot: ActiveMonarchDomainSession,
    statusLabel: string,
    minSeconds = 5
  ): number => {
    const sittingSec = Math.max(0, sessionSnapshot.sittingElapsedSeconds || 0);
    if (sittingSec < minSeconds) {
      return 0;
    }

    const prevFlushed = loggedMonarchSittingSecondsRef.current.get(sessionSnapshot.startedAt) || 0;
    const isFirstFlush = !loggedMonarchSittingSecondsRef.current.has(sessionSnapshot.startedAt);
    const newlySyncedSec = Math.max(0, sittingSec - prevFlushed);
    if (newlySyncedSec > 0 || isFirstFlush) {
      loggedMonarchSittingSecondsRef.current.set(sessionSnapshot.startedAt, sittingSec);
      if (newlySyncedSec > 0) {
        const currentWatermark = loadStoredSeconds(GATE_SYNCED_SECONDS_KEY);
        saveStoredSeconds(GATE_SYNCED_SECONDS_KEY, currentWatermark + newlySyncedSec);
      }
    }

    const loggedHours = Math.max(0.1, Number((sittingSec / 3600).toFixed(1)));
    const now = Date.now();
    const todayStr = getTodayString();
    const currentUid = activeUidRef.current !== 'guest' ? activeUidRef.current : undefined;
    const mappedArea: StudyArea =
      sessionSnapshot.area === 'Board Exam GWA' || sessionSnapshot.area === 'All 3 Areas'
        ? 'PSAD+HPGE+MSTE'
        : (sessionSnapshot.area as StudyArea);
    const durationText = formatElapsedTimer(sittingSec);
    const recordId = `log-monarch-${sessionSnapshot.startedAt}`;
    const nextNotes = `${sessionSnapshot.title} (${sessionSnapshot.examType} • ${statusLabel}) • Sitting: ${durationText}`;

    const prevLogs = liveStateRef.current.studyLogs;
    const existingIdx = prevLogs.findIndex((l) => l.id === recordId && !l.isDeleted);
    const prevHours = prevLogs
      .filter((l) => !l.isDeleted && l.date === todayStr)
      .reduce((sum, l) => sum + l.hours, 0);

    let next: StudyLogRecord[];
    let nextHours: number;

    if (existingIdx >= 0) {
      const existing = prevLogs[existingIdx];
      if (existing.hours === loggedHours && existing.notes === nextNotes) {
        return loggedHours;
      }
      const updatedRecord: StudyLogRecord = {
        ...existing,
        hours: loggedHours,
        notes: nextNotes,
        updatedAt: now,
        version: (existing.version || 1) + 1,
      };
      next = prevLogs.map((item, idx) => (idx === existingIdx ? updatedRecord : item));
      nextHours = prevHours - existing.hours + loggedHours;
    } else {
      const logRecord: StudyLogRecord = {
        id: recordId,
        date: todayStr,
        area: mappedArea,
        hours: loggedHours,
        shift: "Monarch's Domain",
        engine: 'Ascension Gate',
        timestamp: now,
        updatedAt: now,
        version: 1,
        userId: currentUid,
        notes: nextNotes,
      };
      next = [logRecord, ...prevLogs];
      nextHours = prevHours + loggedHours;
    }

    if (prevHours < userProfile.dailyGoalHours && nextHours >= userProfile.dailyGoalHours) {
      setTimeout(() => {
        sendNotification({
          title: '🎯 Daily Study Goal Achieved!',
          body: `Congratulations Engr.! Your Monarch's Domain grind pushed today's total to ${nextHours.toFixed(
            1
          )} hrs (${userProfile.dailyGoalHours}h goal reached)!`,
          type: 'timer',
          actionUrl: 'reports',
          chimeType: 'success',
        });
      }, 600);
    }

    setStudyLogs(next);
    liveStateRef.current = {
      ...liveStateRef.current,
      studyLogs: next,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(next));
    } catch {}

    if (isFirstFlush) {
      checkInStreak();
    }
    return loggedHours;
  };
  logMonarchSittingTimeRef.current = logMonarchSittingTime;

  const startMonarchDomain = (params: {
    title: string;
    examType: MonarchDomainExamType;
    area: MonarchDomainArea;
    timeMinutes: number;
  }): boolean => {
    if (activeGateExamRef.current) {
      showToast('⚔️ Finish or exit your active Gate exam before entering Monarch’s Domain.');
      return false;
    }
    if (activeMonarchDomainRef.current) {
      showToast("👑 A Monarch's Domain timer is already active.");
      return false;
    }
    const cleanTitle = params.title.trim() || `${params.examType} — ${params.area}`;
    const limitSec = Math.max(60, Math.round(params.timeMinutes || 60) * 60);
    const now = Date.now();
    const session: ActiveMonarchDomainSession = {
      id: generateUniqueId('monarch'),
      title: cleanTitle,
      examType: params.examType,
      area: params.area,
      timeLimitSeconds: limitSec,
      remainingSeconds: limitSec,
      elapsedSeconds: 0,
      sittingElapsedSeconds: 0,
      isPaused: false,
      isCompletedAwaitingScore: false,
      startedAt: now,
      lastTimestamp: now,
    };
    monarchAutoCompletedRef.current = false;
    setLastMonarchSummary(null);
    activeMonarchDomainRef.current = session;
    setActiveMonarchDomain(session);
    playSoundEvent('mock_start');
    showToast(`👑 Entered Monarch's Domain: ${cleanTitle} (${Math.round(limitSec / 60)} mins)`);
    return true;
  };

  const togglePauseMonarchDomain = () => {
    const current = activeMonarchDomainRef.current;
    if (!current || current.isCompletedAwaitingScore) return;
    const willPause = !current.isPaused;
    const now = Date.now();
    const toggled: ActiveMonarchDomainSession = {
      ...current,
      isPaused: willPause,
      lastTimestamp: now,
    };
    if (willPause) {
      logMonarchSittingTime(toggled, "Paused in Monarch's Domain", 5);
    }
    activeMonarchDomainRef.current = toggled;
    setActiveMonarchDomain(toggled);
    playSoundEvent(willPause ? 'session_pause' : 'session_resume');
  };

  const completeMonarchDomainTimer = () => {
    const current = activeMonarchDomainRef.current;
    if (!current) return;
    const now = Date.now();
    monarchAutoCompletedRef.current = true;
    logMonarchSittingTime(current, 'Awaiting Score Entry', 5);
    const awaiting: ActiveMonarchDomainSession = {
      ...current,
      isPaused: false,
      isCompletedAwaitingScore: true,
      lastTimestamp: now,
    };
    activeMonarchDomainRef.current = awaiting;
    setActiveMonarchDomain(awaiting);
    playSoundEvent('mana_level_up');
    window.dispatchEvent(
      new CustomEvent('cele_mana_overload', { detail: { sessionId: current.id } })
    );
    showToast("👑 Timer complete! Type your assessment score to claim Ascension RP.");
  };

  const submitMonarchDomainScore = (params: {
    correctItems: number;
    totalItems: number;
    notes?: string;
  }): MonarchDomainSummary | null => {
    const session = activeMonarchDomainRef.current;
    if (!session) return null;
    if (submittedMonarchSittingsRef.current.has(session.startedAt)) {
      return null;
    }
    submittedMonarchSittingsRef.current.add(session.startedAt);

    const total = Math.max(1, Math.round(params.totalItems || 1));
    const correct = Math.max(0, Math.min(total, Math.round(params.correctItems || 0)));
    const percentage = Number(((correct / total) * 100).toFixed(1));
    const todayStr = getTodayString();
    const sittingLoggedHours = logMonarchSittingTime(session, 'Domain Cleared', 5);

    const extraNotes = params.notes?.trim();
    const scoreNotes = extraNotes ? `${session.title} — ${extraNotes}` : session.title;
    const prevMetrics = computeAscensionMetrics(liveStateRef.current.ascensionState);

    const scoreId = addExamScore({
      type: session.examType,
      area: session.area,
      totalItems: total,
      correctItems: correct,
      percentage,
      date: todayStr,
      category: 'problems',
      notes: scoreNotes,
      gateElapsedSeconds: session.elapsedSeconds,
      isMonarchDomain: true,
    });

    const reconciled = reconcileAssessmentRewards(
      liveStateRef.current.ascensionState,
      liveStateRef.current.examScores
    );
    let finalAscension = reconciled.nextState;
    const nextMetrics = computeAscensionMetrics(finalAscension);
    const rankUp =
      HUNTER_RANKS.findIndex((r) => r.id === nextMetrics.effectiveRank.id) >
      HUNTER_RANKS.findIndex((r) => r.id === prevMetrics.effectiveRank.id);

    if (rankUp) {
      const hasEntry = finalAscension.unlockedRankHistory.some(
        (h) => h.rank === nextMetrics.effectiveRank.id
      );
      if (!hasEntry) {
        finalAscension = sanitizeAscensionState({
          ...finalAscension,
          unlockedRankHistory: [
            ...finalAscension.unlockedRankHistory,
            {
              rank: nextMetrics.effectiveRank.id,
              unlockedAt: Date.now(),
              totalRp: nextMetrics.totalRp,
            },
          ],
        });
      }
      const prevAchIds = new Set(prevMetrics.unlockedAchievements.map((a) => a.id));
      const newlyUnlocked = nextMetrics.unlockedAchievements.filter((a) => !prevAchIds.has(a.id));
      soundPackManager.playRankAscensionFanfare(nextMetrics.effectiveRank.id);
      setActiveRankUpEvent({
        previousRank: prevMetrics.effectiveRank,
        newRank: nextMetrics.effectiveRank,
        totalRp: nextMetrics.totalRp,
        newlyUnlockedAchievements: newlyUnlocked,
        triggerTopicTitle: session.title,
        isReplay: false,
      });
    } else {
      playSoundEvent('mock_complete');
    }

    if (reconciled.changed || rankUp) {
      setAscensionState(finalAscension);
      liveStateRef.current = {
        ...liveStateRef.current,
        ascensionState: finalAscension,
      };
      try {
        localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(finalAscension));
      } catch {}
    }

    const rpAwarded =
      finalAscension.assessmentRewards?.[scoreId]?.rpAwarded ??
      computeAssessmentAscensionRp({ type: session.examType, percentage });

    const summary: MonarchDomainSummary = {
      scoreId,
      title: session.title,
      examType: session.examType,
      area: session.area,
      correctItems: correct,
      totalItems: total,
      percentage,
      elapsedSeconds: session.elapsedSeconds,
      sittingLoggedHours,
      rpAwarded,
      rankUp,
      newRankShortLabel: rankUp ? nextMetrics.effectiveRank.shortLabel : undefined,
      date: todayStr,
    };

    activeMonarchDomainRef.current = null;
    setActiveMonarchDomain(null);
    monarchAutoCompletedRef.current = false;
    setLastMonarchSummary(summary);
    showToast(
      `👑 Monarch's Domain Cleared: ${correct}/${total} (${percentage}%) · +${rpAwarded} Ascension RP!`
    );

    if (!quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
      window.setTimeout(() => {
        if (!quotaPausedRef.current) {
          void flushCloudSyncRef.current({ immediate: true });
        }
      }, 60);
    }

    return summary;
  };

  const exitMonarchDomainWithoutScore = () => {
    const session = activeMonarchDomainRef.current;
    const loggedHours = session ? logMonarchSittingTime(session, 'Exited Domain', 5) : 0;
    activeMonarchDomainRef.current = null;
    setActiveMonarchDomain(null);
    monarchAutoCompletedRef.current = false;
    if (loggedHours > 0 && !quotaPausedRef.current && activeUidRef.current && activeUidRef.current !== 'guest') {
      window.setTimeout(() => {
        if (!quotaPausedRef.current) {
          void flushCloudSyncRef.current({ immediate: true });
        }
      }, 60);
    }
    showToast(
      loggedHours > 0
        ? `⏱️ Exited Monarch's Domain — logged +${loggedHours}h sitting time (no score recorded).`
        : "Exited Monarch's Domain without recording a score."
    );
  };

  const replayRankCeremony = (rank: HunterRankDef) => {
    const idx = HUNTER_RANKS.findIndex((r) => r.id === rank.id);
    const prevRank = idx > 0 ? HUNTER_RANKS[idx - 1] : HUNTER_RANKS[0];
    soundPackManager.playRankAscensionFanfare(rank.id);
    setActiveRankUpEvent({
      previousRank: prevRank,
      newRank: rank,
      totalRp: ascensionMetrics.totalRp,
      newlyUnlockedAchievements: [],
      isReplay: true,
    });
  };

  const equipAscensionTitle = (achievementId: string) => {
    const now = Date.now();
    const latestAscension = liveStateRef.current.ascensionState;
    const nextState: AscensionState = {
      ...latestAscension,
      equippedTitleId: achievementId,
      updatedAt: now,
      version: (latestAscension.version || 1) + 1,
    };
    setAscensionState(nextState);
    liveStateRef.current = {
      ...liveStateRef.current,
      ascensionState: nextState,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(nextState));
    } catch {}
    if (activeUidRef.current && activeUidRef.current !== 'guest') {
      const uid = activeUidRef.current;
      if (quotaPausedRef.current) {
        dirtyCloudSyncRef.current = true;
      } else {
        updateAscensionMetaOnUserDoc(uid, nextState, syncClientIdRef.current)
          .then(() => {
            removeOfflineQueueItems(uid, (q) => q.kind === 'ascension-meta');
          })
          .catch((err) => {
            enqueueOfflineSyncTask(uid, { id: 'ascension-meta', kind: 'ascension-meta' }, err);
          });
      }
    }
    showToast('🏅 Hunter Title equipped!');
  };

  const equipAscensionAvatar = (avatarId: string) => {
    const avatar = HUNTER_AVATAR_MAP[avatarId];
    if (!avatar) return;
    const latestAscension = liveStateRef.current.ascensionState;
    const liveMetrics = computeAscensionMetrics(latestAscension);
    if (!isAvatarUnlocked(avatar, liveMetrics)) {
      showToast(`Reach ${avatar.rankId === 'NATIONAL' ? 'National Level' : `${avatar.rankId}-Rank`} (${avatar.minRpRequired.toLocaleString()} RP) to unlock ${avatar.name}.`);
      return;
    }

    const now = Date.now();
    const nextState: AscensionState = {
      ...latestAscension,
      equippedAvatarId: avatar.id,
      updatedAt: now,
      version: (latestAscension.version || 1) + 1,
    };
    setAscensionState(nextState);
    liveStateRef.current = {
      ...liveStateRef.current,
      ascensionState: nextState,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.ASCENSION, JSON.stringify(nextState));
    } catch {}
    if (activeUidRef.current && activeUidRef.current !== 'guest') {
      const uid = activeUidRef.current;
      if (quotaPausedRef.current) {
        dirtyCloudSyncRef.current = true;
      } else {
        updateAscensionMetaOnUserDoc(uid, nextState, syncClientIdRef.current)
          .then(() => {
            removeOfflineQueueItems(uid, (q) => q.kind === 'ascension-meta');
          })
          .catch((err) => {
            enqueueOfflineSyncTask(uid, { id: 'ascension-meta', kind: 'ascension-meta' }, err);
          });
      }
    }
    playSoundEvent('button_click');
    showToast(`Avatar equipped: ${avatar.name} (${avatar.rankId === 'NATIONAL' ? 'National' : `${avatar.rankId}-Rank`})`);
  };

  // Sound Controls
  const toggleSound = (type: AmbientSoundType) => {
    const currentlyPlaying = playingSounds[type];
    const willPlay = !currentlyPlaying;
    if (willPlay) {
      soundEngine.playTrack(type, soundVolumes[type]);
      const preset = AMBIENT_PRESET_STATIONS.find((p) => p.ambientId === type);
      if (preset) {
        const ambientStream: ActiveRadioStream = {
          id: `ambient-${preset.ambientId}`,
          title: preset.title,
          embedUrl: '',
          source: 'ambient',
          ambientId: preset.ambientId,
          category: preset.category,
          freqLabel: preset.freqLabel,
          channel: 'Focus Synth Radio',
        };
        setActiveAmbientStation(ambientStream);
        setHasActiveRadioBarSession(true);
        recordRecentRadioTrack(ambientStream);
      }
    } else {
      soundEngine.stopTrack(type);
      if (activeAmbientStation?.ambientId === type) {
        setActiveAmbientStation(null);
      }
    }
    setPlayingSounds((prev) => ({ ...prev, [type]: willPlay }));
  };

  const setTrackVolume = (type: AmbientSoundType, vol: number) => {
    setSoundVolumes((prev) => ({ ...prev, [type]: vol }));
    soundEngine.setTrackVolume(type, vol);
  };

  const setMasterVolume = (vol: number) => {
    setMasterVolState(vol);
    setSoundSettings((prev) => ({ ...prev, masterVolume: vol, isMuted: vol === 0 }));
    soundEngine.setMasterVolume(vol);
  };

  const stopAllSounds = () => {
    soundEngine.stopAll();
    setIsRadioPlaying(false);
    setIsAmbientShuffle(false);
    setActiveAmbientStation(null);
    setActiveAmbientProfile(null);
    setHasActiveRadioBarSession(false);
    setRadioSleepMinutes(null);
    setRadioSleepRemainingSeconds(0);
    setPlayingSounds({
      'brown-noise': false,
      'white-noise': false,
      'binaural-alpha': false,
      'soft-rain': false,
      'library-cafe': false,
      'clock-tick': false,
    });
    showToast('All radio music & ambient noises muted.');
  };

  const applyAudioScene = (sceneId: 'rainy-1920s' | 'deep-psad' | 'midnight-cafe' | 'board-pacing') => {
    soundEngine.stopAll();
    setActiveAmbientProfile(null);
    const empty: Record<AmbientSoundType, boolean> = {
      'brown-noise': false,
      'white-noise': false,
      'binaural-alpha': false,
      'soft-rain': false,
      'library-cafe': false,
      'clock-tick': false,
    };

    if (sceneId === 'rainy-1920s') {
      setTubeWarmthEnabled(true);
      soundEngine.playTrack('soft-rain', 0.35);
      setSoundVolumes((prev) => ({ ...prev, 'soft-rain': 0.35 }));
      setPlayingSounds({ ...empty, 'soft-rain': true });
      playRadioStream({
        id: 'st-speakeasy-1920',
        title: '1920s Radio Days & Speakeasy Jazz',
        embedUrl: 'https://www.youtube.com/embed/DWXLsTRXlvA?autoplay=1&enablejsapi=1',
        source: 'vintage-radio',
        category: 'Rainy 1920s Study Scene',
        freqLabel: '680 KC',
        channel: 'Classical Tunes',
      });
      showToast('🌧️ Scene Activated: Rainy 1920s Radio + Tube Static');
    } else if (sceneId === 'deep-psad') {
      setIsRadioPlaying(false);
      setTubeWarmthEnabled(false);
      soundEngine.playTrack('brown-noise', 0.6);
      soundEngine.playTrack('binaural-alpha', 0.4);
      setSoundVolumes((prev) => ({ ...prev, 'brown-noise': 0.6, 'binaural-alpha': 0.4 }));
      setPlayingSounds({ ...empty, 'brown-noise': true, 'binaural-alpha': true });
      showToast('⚡ Scene Activated: Deep PSAD Focus (Brown Noise + Alpha 10.5Hz)');
    } else if (sceneId === 'midnight-cafe') {
      setIsRadioPlaying(false);
      setTubeWarmthEnabled(false);
      soundEngine.playTrack('library-cafe', 0.55);
      soundEngine.playTrack('soft-rain', 0.3);
      setSoundVolumes((prev) => ({ ...prev, 'library-cafe': 0.55, 'soft-rain': 0.3 }));
      setPlayingSounds({ ...empty, 'library-cafe': true, 'soft-rain': true });
      showToast('☕ Scene Activated: Midnight Library & Rain');
    } else if (sceneId === 'board-pacing') {
      setIsRadioPlaying(false);
      setTubeWarmthEnabled(false);
      soundEngine.playTrack('clock-tick', 0.45);
      soundEngine.playTrack('white-noise', 0.25);
      setSoundVolumes((prev) => ({ ...prev, 'clock-tick': 0.45, 'white-noise': 0.25 }));
      setPlayingSounds({ ...empty, 'clock-tick': true, 'white-noise': true });
      showToast('⏱️ Scene Activated: Board Pacing Drill (60 BPM + Masking)');
    }
  };

  const applyAmbientProfile = (mode: AmbientProfileMode, silentToast = false) => {
    const profile = ambientProfiles[mode] || DEFAULT_AMBIENT_PROFILES[mode];
    soundEngine.stopAll();
    setIsAmbientShuffle(false);

    const nextPlaying: Record<AmbientSoundType, boolean> = {
      'brown-noise': false,
      'white-noise': false,
      'binaural-alpha': false,
      'soft-rain': false,
      'library-cafe': false,
      'clock-tick': false,
    };
    const nextVolumesPatch: Partial<Record<AmbientSoundType, number>> = {};
    let firstEnabledId: AmbientSoundType | null = null;

    (Object.keys(nextPlaying) as AmbientSoundType[]).forEach((trackId) => {
      const cfg = profile[trackId];
      if (cfg) {
        nextVolumesPatch[trackId] = cfg.volume;
        if (cfg.enabled) {
          if (!firstEnabledId) firstEnabledId = trackId;
          nextPlaying[trackId] = true;
          soundEngine.playTrack(trackId, cfg.volume);
        }
      }
    });

    setSoundVolumes((prev) => ({ ...prev, ...nextVolumesPatch }));
    setPlayingSounds(nextPlaying);
    setActiveAmbientProfile(mode);

    if (firstEnabledId) {
      const preset = AMBIENT_PRESET_STATIONS.find((p) => p.ambientId === firstEnabledId);
      const profileStream: ActiveRadioStream = {
        id: `profile-${mode}`,
        title: mode === 'focus' ? 'Focus Profile Mix' : 'Relax Break Mix',
        embedUrl: '',
        source: 'ambient',
        ambientId: firstEnabledId,
        category: mode === 'focus' ? 'Timer Study Profile' : 'Timer Break Profile',
        freqLabel: preset?.freqLabel || 'AUTO',
        channel: 'Focus ↔ Relax Sync',
      };
      setActiveAmbientStation(profileStream);
      setHasActiveRadioBarSession(true);
    }

    if (!silentToast) {
      showToast(
        mode === 'focus'
          ? '🎧 Focus Sound Profile activated for study session!'
          : '☕ Relax Sound Profile activated for break time!'
      );
    }
  };

  const saveCurrentMixAsProfile = (mode: AmbientProfileMode) => {
    const anyActive = (Object.values(playingSounds) as boolean[]).some(Boolean);
    if (!anyActive) {
      showToast('Play at least one ambient sound first to save it to this profile.');
      return;
    }

    const updated = { ...DEFAULT_AMBIENT_PROFILES[mode] };
    (Object.keys(updated) as AmbientSoundType[]).forEach((trackId) => {
      updated[trackId] = {
        enabled: Boolean(playingSounds[trackId]),
        volume: soundVolumes[trackId] ?? updated[trackId].volume,
      };
    });

    setAmbientProfiles((prev) => ({ ...prev, [mode]: updated }));
    setActiveAmbientProfile(mode);
    showToast(
      mode === 'focus'
        ? '✓ Saved current mix to Focus Profile!'
        : '✓ Saved current mix to Relax Profile!'
    );
  };

  const resetAmbientProfilesToDefault = () => {
    setAmbientProfiles(DEFAULT_AMBIENT_PROFILES);
    showToast('↺ Restored default Focus & Relax ambient sound profiles.');
  };

  // Automatically toggle Focus vs Relax sound profile when General Study Timer switches between study & break
  useEffect(() => {
    if (!autoSwitchSoundProfile || !currentSession.isActive || currentSession.type !== 'study') {
      lastAutoProfileTriggerRef.current = null;
      return;
    }

    const phaseKey = `${currentSession.phase}-${currentSession.pomodoroCycle}`;
    if (lastAutoProfileTriggerRef.current === phaseKey) return;
    lastAutoProfileTriggerRef.current = phaseKey;

    const targetMode: AmbientProfileMode = currentSession.phase === 'break' ? 'relax' : 'focus';
    applyAmbientProfile(targetMode);
  }, [
    autoSwitchSoundProfile,
    currentSession.isActive,
    currentSession.type,
    currentSession.phase,
    currentSession.pomodoroCycle,
  ]);

  // Reminders
  const toggleReminder = (id: string) => {
    const targetId = String(id);
    setReminders((prev) =>
      prev.map((r) => (String(r.id) === targetId ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const addReminder = (rem: Omit<ScheduledReminder, 'id'>) => {
    const newRem = { ...rem, id: generateUniqueId('rem') };
    setReminders((prev) => [...prev, newRem]);
    showToast(`⏰ Added reminder for ${rem.time}`);

    sendNotification({
      title: `⏰ Daily Shift Reminder Set: ${rem.shift}`,
      body: `Scheduled daily at ${rem.time} (${rem.label || rem.shift}). Push notifications will alert your tablet on time.`,
      type: 'reminder',
      actionUrl: 'home',
      chimeType: 'alert',
    });
  };

  const deleteReminder = (id: string) => {
    const targetId = String(id);
    setReminders((prev) => prev.filter((r) => String(r.id) !== targetId));
    showToast('Reminder deleted.');
  };

  // Favorite Verses
  const toggleFavoriteVerse = (id: string) => {
    setFavoriteVerseIds((prev) =>
      prev.includes(id) ? prev.filter((vId) => vId !== id) : [...prev, id]
    );
  };

  const updateUserProfile = (patch: Partial<UserProfile>) => {
    setUserProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(next));
      } catch {}
      liveStateRef.current = {
        ...liveStateRef.current,
        userProfile: next,
      };
      return next;
    });
  };

  const triggerHaptic = (event: HapticEvent = 'tap') => {
    hapticEngine.play(activeThemeId, event);
  };

  const playSoundEvent = (event: SoundEvent) => {
    soundPackManager.playEvent(activeThemeId, event);
    hapticEngine.play(activeThemeId, soundEventToHapticEvent(event));
  };

  const previewSoundPack = (themeId: PersonalityThemeId, onDone?: () => void) => {
    hapticEngine.previewSignature(themeId);
    soundPackManager.previewThemeSoundPack(themeId, onDone);
  };

  const previewSoundEvent = (themeId: PersonalityThemeId, event: SoundEvent) => {
    soundPackManager.previewSoundEvent(themeId, event);
    hapticEngine.play(themeId, soundEventToHapticEvent(event));
  };

  const applyTheme = (themeId: PersonalityThemeId) => {
    setPreviewTheme(null);
    const resolvedTheme = resolveThemeId(themeId);
    updateUserProfile({ theme: resolvedTheme });
    soundPackManager.playEvent(resolvedTheme, 'task_complete');
    hapticEngine.play(resolvedTheme, 'success');
    showToast(`Switched to ${PERSONALITY_THEMES[resolvedTheme].name}`);
  };

  const resetAppearanceAndSounds = () => {
    setPreviewTheme(null);
    updateUserProfile({ theme: 'dark' });
    setMasterVolState(0.75);
    soundEngine.setMasterVolume(0.75);
    setSoundSettings({
      soundEffectsEnabled: true,
      hapticsEnabled: true,
      masterVolume: 0.75,
      isMuted: false,
      distractionFreeMode: false,
      reducedMotion: false,
      uhdEffectsEnabled: true,
    });
    hapticEngine.play('dark', 'toggle');
    showToast('Appearance, Sound & Haptics reset to defaults.');
  };

  const updateSoundSettings = (patch: Partial<SoundSettings>) => {
    setSoundSettings((prev) => ({ ...prev, ...patch }));
  };

  const setTheme = (theme: AppTheme) => {
    const resolved = resolveThemeId(theme);
    applyTheme(resolved);
  };

  // Calendar Event Methods
  const addCalendarEvent = (event: Omit<CalendarEvent, 'id'>) => {
    const newEvent: CalendarEvent = {
      ...event,
      id: generateUniqueId('cal'),
    };

    setCalendarEvents((prev) => [...prev, newEvent]);
    showToast(`📅 Event "${event.title}" saved.`);

    sendNotification({
      title: `📅 Review Event Scheduled: ${event.title}`,
      body: `Set for ${event.date}${event.time ? ` at ${event.time}` : ''} (${event.category})`,
      type: 'reminder',
      actionUrl: 'calendar',
      chimeType: 'alert',
    });
  };

  const deleteCalendarEvent = (id: string) => {
    const targetId = String(id);
    setCalendarEvents((prev) => prev.filter((e) => String(e.id) !== targetId));
    showToast('Calendar event deleted.');
  };

  const toggleCompleteCalendarEvent = (id: string) => {
    const targetId = String(id);
    let completedTitle = '';
    let isNowCompleted = false;

    setCalendarEvents((prev) =>
      prev.map((e) => {
        if (String(e.id) === targetId) {
          isNowCompleted = !e.completed;
          completedTitle = e.title;
          return { ...e, completed: isNowCompleted };
        }
        return e;
      })
    );

    if (isNowCompleted && completedTitle) {
      showToast(`✅ Milestone completed: "${completedTitle}"!`);
      sendNotification({
        title: `✅ Milestone Completed: ${completedTitle}`,
        body: `Outstanding discipline checking this off your CELE master roadmap!`,
        type: 'system',
        actionUrl: 'calendar',
        chimeType: 'success',
      });
    }
  };

  const resetCalendarToSyllabusSchedule = () => {
    setCalendarEvents([]);
    showToast('Calendar schedule reset.');
  };

  const saveCeleCalcResult = (mste: number, hpge: number, psad: number, gwa: number, status: string) => {
    const record: Omit<ExamScoreRecord, 'id' | 'timestamp'> = {
      type: 'Official CELE Calculation',
      area: 'Board Exam GWA',
      totalItems: 200,
      correctItems: Math.round(mste + hpge + psad),
      percentage: Number(gwa.toFixed(2)),
      date: getTodayString(),
      notes: `MSTE: ${mste.toFixed(1)}/75, HPGE: ${hpge.toFixed(1)}/50, PSAD: ${psad.toFixed(1)}/75 -> ${status}`,
    };
    addExamScore(record);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('✓ All notifications marked as read');
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    showToast('All notifications cleared');
  };

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const contextValue = useMemo<AppContextType>(
    () => ({
      view,
      setView,
      userProfile,
      updateUserProfile,
      setTheme,
      toggleTheme,
      // Themes & Custom Sound Packs
      previewTheme,
      setPreviewTheme,
      activeThemeId,
      applyTheme,
      soundSettings,
      updateSoundSettings,
      playSoundEvent,
      previewSoundPack,
      previewSoundEvent,
      triggerHaptic,
      resetAppearanceAndSounds,
      // Auth & Accounts Center
      authUser,
      isAccountsCenterOpen,
      setIsAccountsCenterOpen,
      loginWithGoogle,
      loginAsGuest,
      logout,
      clearAllDeviceData,
      pendingDataImport,
      isSyncDataPending,
      isCloudSyncing,
      syncStatus,
      lastSyncedTime,
      offlineQueueCount,
      lastSyncError,
      isSyncRetryPaused,
      retryOfflineQueue,
      syncNowWithFirestore,
      resolveDataImport,
      cancelDataImport,
      exportAccountBackup,
      importAccountBackup,
      importLocalDataToCurrentAccount,
      // Counters
      incrementTermsAnswered,
      incrementProblemsAnswered,
      setTermsAnswered,
      setProblemsAnswered,
      // Timer & Session
      currentSession,
      startSession,
      togglePauseSession,
      skipBreakPhase,
      completeSession,
      abortSession,
      generalStudySeconds,
      gateTimerSeconds,
      isGateTimerRunning,
      setIsGateTimerRunning,
      // Examination Simulation
      setUserAnswer,
      submitExamForChecking,
      cancelExamChecking,
      recordCheckedExamScore,
      // Study Logs
      studyLogs,
      addStudyLog,
      updateStudyLog,
      deleteStudyLog,
      resetStudyLogs,
      examScores,
      addExamScore,
      updateExamScore,
      deleteExamScore,
      ledgerEntries,
      addLedgerEntry,
      updateLedgerEntry,
      deleteLedgerEntry,
      toggleStarLedger,
      streak,
      checkInStreak,
      activeStreakCelebration,
      triggerStreakCelebration,
      closeStreakCelebration,
      reminders,
      toggleReminder,
      addReminder,
      deleteReminder,
      calendarEvents,
      addCalendarEvent,
      deleteCalendarEvent,
      toggleCompleteCalendarEvent,
      resetCalendarToSyllabusSchedule,
      playingSounds,
      soundVolumes,
      masterVolume,
      toggleSound,
      setTrackVolume,
      setMasterVolume,
      stopAllSounds,
      activeRadioStream,
      activeAmbientStation,
      recentRadioTracks,
      isRadioPlaying,
      hasActiveRadioBarSession,
      isAmbientShuffle,
      ambientShuffleIntervalSec,
      setAmbientShuffleIntervalSec,
      toggleAmbientShuffle,
      cycleNextAmbientStation,
      playRecentTrack,
      clearRecentRadioTracks,
      dismissRadioBar,
      tubeWarmthEnabled,
      setTubeWarmthEnabled,
      showRadioVideoPeek,
      setShowRadioVideoPeek,
      playRadioStream,
      pauseRadioStream,
      resumeRadioStream,
      toggleRadioStream,
      stopRadioStream,
      radioSleepMinutes,
      radioSleepRemainingSeconds,
      setRadioSleepTimer,
      applyAudioScene,
      autoSwitchSoundProfile,
      setAutoSwitchSoundProfile,
      activeAmbientProfile,
      ambientProfiles,
      applyAmbientProfile,
      saveCurrentMixAsProfile,
      resetAmbientProfilesToDefault,
      favoriteVerseIds,
      toggleFavoriteVerse,
      toastMessage,
      showToast,
      isFirstLaunch,
      setIsFirstLaunch,
      saveCeleCalcResult,
      notifications,
      unreadNotificationCount,
      sendNotification,
      markNotificationAsRead,
      markAllNotificationsAsRead,
      deleteNotification,
      clearAllNotifications,
      isNotificationCenterOpen,
      setIsNotificationCenterOpen,
      isNavigationDrawerOpen,
      setIsNavigationDrawerOpen,
      isSoundDrawerOpen,
      setIsSoundDrawerOpen,
      ascensionState,
      ascensionMetrics,
      activeRankUpEvent,
      dismissRankUpEvent,
      replayRankCeremony,
      toggleAscensionInProgress,
      completeAscensionChallenge,
      equipAscensionTitle,
      equipAscensionAvatar,
      recordGateClearToAscension,
      activeGateExam,
      lastGateSummary,
      clearLastGateSummary,
      pendingGateTopicId,
      setPendingGateTopicId,
      launchGateForTopic,
      enterGateExam,
      togglePauseGateExam,
      selectGateScantronChoice,
      toggleGateScantronFlag,
      saveGateProgressAndExit,
      clearGateSavedProgress,
      updateGateAnswerKeyItem,
      exitGateExamWithoutSaving,
      clearAndSubmitGateExam,
      activeMonarchDomain,
      lastMonarchSummary,
      clearLastMonarchSummary,
      startMonarchDomain,
      togglePauseMonarchDomain,
      completeMonarchDomainTimer,
      submitMonarchDomainScore,
      exitMonarchDomainWithoutScore,
    }),
    // Re-compute memoized value object only when underlying state updates
    [
      view,
      userProfile,
      previewTheme,
      activeThemeId,
      soundSettings,
      authUser,
      isAccountsCenterOpen,
      pendingDataImport,
      isSyncDataPending,
      isCloudSyncing,
      syncStatus,
      lastSyncedTime,
      offlineQueueCount,
      lastSyncError,
      isSyncRetryPaused,
      currentSession,
      generalStudySeconds,
      gateTimerSeconds,
      isGateTimerRunning,
      studyLogs,
      examScores,
      ledgerEntries,
      streak,
      activeStreakCelebration,
      reminders,
      calendarEvents,
      playingSounds,
      soundVolumes,
      masterVolume,
      activeRadioStream,
      activeAmbientStation,
      recentRadioTracks,
      isRadioPlaying,
      hasActiveRadioBarSession,
      isAmbientShuffle,
      ambientShuffleIntervalSec,
      tubeWarmthEnabled,
      showRadioVideoPeek,
      radioSleepMinutes,
      radioSleepRemainingSeconds,
      autoSwitchSoundProfile,
      activeAmbientProfile,
      ambientProfiles,
      favoriteVerseIds,
      toastMessage,
      isFirstLaunch,
      notifications,
      unreadNotificationCount,
      isNotificationCenterOpen,
      isNavigationDrawerOpen,
      isSoundDrawerOpen,
      ascensionState,
      ascensionMetrics,
      activeRankUpEvent,
      activeGateExam,
      lastGateSummary,
      pendingGateTopicId,
      activeMonarchDomain,
      lastMonarchSummary,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
