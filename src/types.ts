export type StudyArea =
  | 'PSAD'
  | 'HPGE'
  | 'MSTE'
  | 'PSAD+HPGE+MSTE'
  | 'PSAD+MSTE'
  | 'MSTE+HPGE'
  | 'HPGE+PSAD'
  | 'General';

export type StudyShift = 'Morning Shift' | 'Afternoon Shift' | 'Night Shift' | 'Custom Simulation';

export type ExamType = 'Practice Problems' | 'Quiz' | 'Evaluation Exam' | 'Preboards Exam';

export type TimerEngine = 'pomodoro' | 'continuous';

export type TimerPhase = 'focus' | 'break';

export interface CurrentSession {
  isActive: boolean;
  isPaused: boolean;
  type: 'study' | 'mock';
  shift: StudyShift;
  area: StudyArea;
  selectedHours: number;
  engine: TimerEngine;
  phase: TimerPhase;
  totalDurationSeconds: number;
  remainingSeconds: number;
  elapsedFocusSeconds: number;
  lastTimestamp: number;
  pomodoroCycle: number;
  pomodoroFocusMinutes?: number;
  pomodoroBreakMinutes?: number;
  pomodoroPresetLabel?: string;
  // Examination Simulation Features
  examType?: ExamType;
  numberOfItems?: number;
  numberOfChoices?: number; // 4 (A, B, C, D) or 5 (A, B, C, D, E)
  userAnswers?: Record<number, string>; // itemIndex (1-based) -> choice letter
  answerKey?: Record<number, string>;
  isCheckingExam?: boolean;
}

export interface StudyLogRecord {
  id: string;
  date: string; // YYYY-MM-DD
  area: StudyArea;
  hours: number;
  shift: string;
  engine: string;
  timestamp: number;
  updatedAt?: number;
  version?: number;
  userId?: string;
  isDeleted?: boolean;
  notes?: string;
  tags?: string[];
}


export type ExamRecordType =
  | 'Practice Problems'
  | 'Quiz'
  | 'Evaluation Exam'
  | 'Preboards Exam'
  | 'Assessment'
  | 'Mockboard'
  | 'Official CELE Calculation';

export interface ExamScoreRecord {
  id: string;
  type: ExamRecordType | string;
  area: 'PSAD' | 'HPGE' | 'MSTE' | 'All 3 Areas' | 'Board Exam GWA' | string;
  totalItems: number;
  correctItems: number;
  percentage: number;
  date: string;
  timestamp: number;
  updatedAt?: number;
  version?: number;
  userId?: string;
  isDeleted?: boolean;
  notes?: string;
  category?: 'problems' | 'terms';
  userAnswers?: Record<number, string>;
  answerKey?: Record<number, string>;
  gateId?: string;
  gateTitle?: string;
  attemptNumber?: number;
  ascensionTopic?: string;
  gateMode?: GateFeedbackMode;
  gateElapsedSeconds?: number;
  isMonarchDomain?: boolean;
}

export interface LedgerEntry {
  id: string;
  area: 'PSAD' | 'HPGE' | 'MSTE';
  topic: string;
  difficulty: string;
  solution: string;
  date: string;
  timestamp: number;
  updatedAt?: number;
  version?: number;
  userId?: string;
  isDeleted?: boolean;
  starred?: boolean;
  tags?: string[];
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  activeDates: string[]; // List of YYYY-MM-DD strings
  streakShields: number;
}

export type AppTheme =
  | 'dark'
  | 'light'
  | 'system-blue'
  | 'shadow-monarch'
  | 'red-gate'
  | 'retro-arcade'
  | 'retro-gameboy'
  | 'retro-synthwave';

export type PersonalityThemeId = AppTheme;

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error' | 'local';

export type SoundEvent =
  | 'button_click'
  | 'session_start'
  | 'session_pause'
  | 'session_resume'
  | 'session_complete'
  | 'task_complete'
  | 'topic_complete'
  | 'revision_complete'
  | 'goal_reached'
  | 'streak_milestone'
  | 'mock_start'
  | 'mock_low_time'
  | 'mock_submit'
  | 'mock_complete'
  | 'mana_level_up'
  | 'data_transfer'
  | 'error_action';

export type ThemeIconPackId =
  | 'command-core'
  | 'drafting-atelier'
  | 'arcane-hud'
  | 'monarch-crest'
  | 'crimson-raid'
  | 'pixel-arcade'
  | 'handheld-dotmatrix'
  | 'crt-vector';

export type ThemeIconSlot =
  | 'home'
  | 'timer'
  | 'gate'
  | 'ascension'
  | 'calendar'
  | 'radio'
  | 'themes'
  | 'dashboard'
  | 'hub'
  | 'reports'
  | 'ledger'
  | 'calculator'
  | 'soul'
  | 'streak';

export type HapticEvent =
  | 'tap'
  | 'toggle'
  | 'start'
  | 'success'
  | 'milestone'
  | 'warning'
  | 'error';

export interface SoundSettings {
  soundEffectsEnabled: boolean;
  masterVolume: number; // 0 to 1
  isMuted: boolean;
  distractionFreeMode: boolean;
  reducedMotion: boolean;
  uhdEffectsEnabled?: boolean;
  hapticsEnabled?: boolean;
}

export type PetSpecies =
  | 'cat'
  | 'dog'
  | 'bird'
  | 'rabbit'
  | 'beru'
  | 'igris'
  | 'tank'
  | 'iron'
  | 'tusk'
  | 'bellion';

export interface UserProfile {
  name: string;
  goal: string;
  examDate?: string;
  dailyGoalHours: number;
  theme: AppTheme;
  soundSettings?: SoundSettings;
  petSpecies?: PetSpecies;
  petName?: string;
  termsAnswered?: number;
  problemsAnswered?: number;
  nickname?: string;
  avatarId?: string;
}

export interface AppAuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
}

export interface ScheduledReminder {
  id: string;
  label: string;
  time: string; // "08:00"
  enabled: boolean;
  shift: StudyShift;
}

export interface CalendarEvent {
  id: string;
  title: string;
  shortTitle?: string;
  topicCode?: string;
  shift?: 'Morning' | 'Afternoon' | 'Night' | 'Full Day';
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  category: 'CELE Exam' | 'Mock Board' | 'PSAD' | 'HPGE' | 'MSTE' | 'Review Center' | 'General';
  notes?: string;
  priority: 'high' | 'medium' | 'low';
  completed?: boolean;
}

export interface BibleVerse {
  id: string;
  ref: string;
  text: string;
  category: VerseCategory;
  isFavorite?: boolean;
}

export type VerseCategory =
  | 'Perseverance & Late Nights'
  | 'Anxiety, Fear & Exam Stress'
  | 'Wisdom & Mental Clarity'
  | 'Strength in Low Scores & Fatigue'
  | 'Faith & God’s Purpose'
  | 'Diligence & Work Ethic'
  | 'Peace & Stillness'
  | 'Courage & Boldness'
  | 'Gratitude & Humility';

export type CeleModule = 'HGE' | 'PSAD' | 'MSTE';
export type CeleTopicStatus = 'Not Started' | 'In Progress' | 'Needs Review' | 'Completed';

export interface CeleSubtopic {
  id: string;
  title: string;
  status: CeleTopicStatus;
  dateStarted?: string;
  dateFinished?: string;
  remarks?: string;
}

export interface CeleTopic {
  id: string;
  module: CeleModule;
  code: string;
  title: string;
  status: CeleTopicStatus;
  dateStarted?: string;
  dateFinished?: string;
  remarks?: string;
  subtopics: CeleSubtopic[];
}

export type AscensionArea = 'MSTE' | 'PSAD' | 'HPGE';

export type ChallengeTier = 'basic' | 'intermediate' | 'advanced';

export type HunterRankId = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'NATIONAL';

export interface AscensionTopicDef {
  id: string;
  area: AscensionArea;
  subjectArea: string;
  subjectOrder: number;
  topicNo: number;
  code: string;
  title: string;
  starRating: 1 | 2 | 3 | 4 | 5 | null;
  ratingNote?: string;
  remarks: string;
}

export interface AscensionTopicClaim {
  id?: string;
  topicId: string;
  area: AscensionArea;
  tier: ChallengeTier;
  rpAwarded: 10 | 20 | 30;
  completedAt: number;
  updatedAt: number;
  userId?: string;
  initialTier?: ChallengeTier;
  upgradeCount?: number;
  isDeleted?: boolean;
  version?: number;
  note?: string;
  verificationMode?: 'drill' | 'derivation' | 'concept';
  verificationSource?: 'manual' | 'practice-gate' | 'red-gate';
  gateId?: string;
  bestGateScore?: number;
  gateClearedAt?: number;
}

export interface AscensionRankUnlock {
  rank: HunterRankId;
  unlockedAt: number;
  totalRp: number;
}

export interface AscensionAssessmentReward {
  scoreId: string;
  title: string;
  type: string;
  area: string;
  percentage: number;
  rpAwarded: number;
  source: 'monarch-domain' | 'gradebook-scan';
  recordedAt: number;
  updatedAt: number;
}

export interface AscensionState {
  topicClaims: Record<string, AscensionTopicClaim>;
  inProgressTopicIds: string[];
  equippedTitleId: string;
  equippedAvatarId?: string;
  unlockedRankHistory: AscensionRankUnlock[];
  assessmentRewards?: Record<string, AscensionAssessmentReward>;
  updatedAt: number;
  version: number;
}

export type AmbientSoundType =
  | 'brown-noise'
  | 'white-noise'
  | 'binaural-alpha'
  | 'soft-rain'
  | 'library-cafe'
  | 'clock-tick';

export interface AmbientTrack {
  id: AmbientSoundType;
  name: string;
  subtitle: string;
  icon: string;
  volume: number; // 0 to 1
  isPlaying: boolean;
}

export type AmbientProfileMode = 'focus' | 'relax';

export type AmbientProfilePreset = Record<
  AmbientSoundType,
  {
    enabled: boolean;
    volume: number;
  }
>;

export type AmbientProfileMap = Record<AmbientProfileMode, AmbientProfilePreset>;

export type NotificationType = 'reminder' | 'timer' | 'streak' | 'exam' | 'system';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  timestamp: number;
  read: boolean;
  type: NotificationType;
  tag?: string;
  actionUrl?: string;
}

export interface ActiveUserPresence {
  uid: string;
  nickname: string;
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  avatarId?: string | null;
  isOnline: boolean;
  lastSeen: number;
  updatedAt?: number;
  studyArea?: string | null;
  streakDays?: number;
  // Virtual Study Hall details
  isStudying?: boolean;
  sessionTitle?: string | null;
  currentShift?: string | null;
  remainingMinutes?: number | null;
  petSpecies?: PetSpecies | null;
  customStatus?: string | null;
  kudosReceived?: number;
  ascensionRankId?: HunterRankId | null;
  ascensionTitle?: string | null;
}

export interface StudyHallKudo {
  id: string;
  fromUid: string;
  fromNickname: string;
  toUid: string;
  type: 'fistbump' | 'coffee' | 'hardhat' | 'calc' | 'fire';
  timestamp: number;
}

export interface StudyHallPledge {
  id: string;
  uid: string;
  nickname: string;
  avatarId?: string | null;
  text: string;
  area: StudyArea;
  targetMinutes: number;
  createdAt: number;
  likes: number;
  likedBy?: string[];
  isCompleted?: boolean;
  completedAt?: number;
  isDeleted?: boolean;
  updatedAt?: number;
}

export type ForumCategory =
  | 'ALL'
  | 'General'
  | 'PSAD'
  | 'HPGE'
  | 'MSTE'
  | 'Formulas & Shortcuts'
  | 'Calculator Techniques'
  | 'Review Tips';

export interface ForumReply {
  id: string;
  threadId: string;
  authorUid: string;
  authorNickname: string;
  authorAvatarId?: string | null;
  content: string;
  createdAt: number;
  likes: number;
  likedBy?: string[];
}

export interface ForumThread {
  id: string;
  authorUid: string;
  authorNickname: string;
  authorAvatarId?: string | null;
  title: string;
  content: string;
  category: ForumCategory;
  tags?: string[];
  createdAt: number;
  updatedAt: number;
  likes: number;
  likedBy?: string[];
  replyCount: number;
  isPinned?: boolean;
}

export interface ActiveRadioStream {
  id: string;
  title: string;
  embedUrl: string;
  source: 'playlist' | 'vintage-radio' | 'ambient';
  ambientId?: AmbientSoundType;
  category?: string;
  channel?: string;
  freqLabel?: string;
  thumbnail?: string;
  playedAt?: number;
}

export type GateFeedbackMode = 'practice' | 'red';

export interface AscensionGateTopicRef {
  topicId: string;
  code: string;
  title: string;
  subjectArea: string;
}

export interface GateSavedProgress {
  userAnswers: Record<number, string>;
  flaggedItems: Record<number, boolean>;
  elapsedSeconds: number;
  mode: GateFeedbackMode;
  lastSavedAt: number;
  targetItemsCount?: number;
}

export interface AscensionGateKey {
  id: string;
  title: string;
  subject: AscensionArea;
  ascensionTopic: AscensionGateTopicRef;
  ascensionTopics?: AscensionGateTopicRef[];
  answerKey: Record<number, string>;
  totalItems: number;
  numChoices: 4 | 5;
  attemptsCount: number;
  bestScore: number | null;
  bestRawScore?: number | null;
  lastAttemptDate: string | null;
  savedProgress?: GateSavedProgress | null;
  isDeleted?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GateAttemptReviewItem {
  itemNumber: number;
  userAnswer: string | null;
  correctAnswer: string | null;
  isCorrect: boolean;
  isFlagged: boolean;
}

export interface GateTopicImpactResult {
  topicId: string;
  code: string;
  title: string;
  deltaRp: number;
  qualifiedTier: ChallengeTier | null;
  isUpgrade: boolean;
  isRemediationMarked: boolean;
}

export interface GateAscensionImpact {
  qualifiedTier: ChallengeTier | null;
  rpAwarded: number;
  deltaRp: number;
  isUpgrade: boolean;
  rankUp: boolean;
  newRankShortLabel?: string;
  scoreRecorded: number;
  statusText: string;
  isRemediationMarked?: boolean;
  topicResults?: GateTopicImpactResult[];
}

export interface GateAttemptSummary {
  gateId: string;
  gateTitle: string;
  subject: AscensionArea;
  ascensionTopic: AscensionGateTopicRef;
  ascensionTopics?: AscensionGateTopicRef[];
  mode: GateFeedbackMode;
  attemptNumber: number;
  correctItems: number;
  totalItems: number;
  percentage: number;
  elapsedSeconds: number;
  flaggedCount: number;
  unansweredCount: number;
  date: string;
  reviewItems: GateAttemptReviewItem[];
  ascensionImpact?: GateAscensionImpact;
  isPartial?: boolean;
  answeredItemsCount?: number;
  remainingItemsCount?: number;
  recordedToGradebook?: boolean;
  gradebookRecordId?: string;
  sittingLoggedHours?: number;
}

export interface ActiveGateExamSession {
  gate: AscensionGateKey;
  mode: GateFeedbackMode;
  timeLimitSeconds: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  sittingElapsedSeconds?: number;
  isPaused: boolean;
  userAnswers: Record<number, string>;
  flaggedItems: Record<number, boolean>;
  startedAt: number;
  sessionItemNumbers?: number[];
  sessionTargetCount?: number;
  resumedFromProgress?: boolean;
}

export type MonarchDomainExamType = 'Evaluation Exam' | 'Preboards Exam' | 'Assessment';

export type MonarchDomainArea = 'PSAD' | 'HPGE' | 'MSTE' | 'All 3 Areas' | 'Board Exam GWA';

export interface ActiveMonarchDomainSession {
  id: string;
  title: string;
  examType: MonarchDomainExamType;
  area: MonarchDomainArea;
  timeLimitSeconds: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  sittingElapsedSeconds: number;
  isPaused: boolean;
  isCompletedAwaitingScore: boolean;
  startedAt: number;
  lastTimestamp: number;
}

export interface MonarchDomainSummary {
  scoreId: string;
  title: string;
  examType: MonarchDomainExamType;
  area: MonarchDomainArea;
  correctItems: number;
  totalItems: number;
  percentage: number;
  elapsedSeconds: number;
  sittingLoggedHours: number;
  rpAwarded: number;
  rankUp: boolean;
  newRankShortLabel?: string;
  date: string;
}
