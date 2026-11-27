import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import {
  AscensionArea,
  AscensionGateKey,
  AscensionGateTopicRef,
  AscensionTopicDef,
  GateAttemptReviewItem,
  GateAttemptSummary,
  GateFeedbackMode,
  MonarchDomainArea,
  MonarchDomainExamType,
} from '../types';
import {
  ASCENSION_TOPIC_MAP,
  AREA_META,
  ASCENSION_TOPICS,
  CHALLENGE_TIERS,
  getTierUpgradeDelta,
} from '../data/ascensionData';
import {
  formatClockDigital,
  formatElapsedTimer,
  getGateTopics,
  loadGateKeys,
  markGateKeyDeleted,
  saveGateKeys,
} from '../utils/gateStorage';
import {
  parseAnswerKeyFromText,
  scanAnswerKeyFile,
} from '../utils/gatePdfScanner';
import { SwipeableModalCard } from './SwipeableModalCard';
import { MonarchDomainHistoryView } from './MonarchDomainHistoryView';
import { MonarchSystemTimer } from './MonarchSystemTimer';
import { MonarchManaBar } from './MonarchManaBar';
import { generateUniqueId } from '../utils/idGenerator';
import {
  Shield,
  ShieldCheck,
  Plus,
  KeyRound,
  FileUp,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Play,
  Pause,
  Flag,
  Clock,
  Sparkles,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  Search,
  Award,
  Check,
  X,
  Loader2,
  ClipboardPaste,
  RotateCcw,
  Edit2,
  Lock,
  BookMarked,
  Swords,
  Save,
  Cloud,
  CloudOff,
  RefreshCw,
  Crown,
  Timer,
  TrendingUp,
} from 'lucide-react';

type GateSubView = 'library' | 'wizard' | 'exam' | 'monarch-setup' | 'monarch-arena' | 'monarch-history';

interface MonarchTimePresetOption {
  id: '30m' | '1h' | '2h' | '3h' | '4h' | '5h' | 'custom';
  label: string;
  minutes: number;
}

const MONARCH_TIME_PRESETS: MonarchTimePresetOption[] = [
  { id: '30m', label: '30 mins', minutes: 30 },
  { id: '1h', label: '1 hr', minutes: 60 },
  { id: '2h', label: '2 hrs', minutes: 120 },
  { id: '3h', label: '3 hrs', minutes: 180 },
  { id: '4h', label: '4 hrs', minutes: 240 },
  { id: '5h', label: '5 hrs', minutes: 300 },
  { id: 'custom', label: 'Custom', minutes: 90 },
];

interface TimeLimitOption {
  id: '30m' | '1h' | '2h' | '4h' | 'custom';
  label: string;
  minutes: number;
}

const TIME_LIMIT_OPTIONS: TimeLimitOption[] = [
  { id: '30m', label: '30 mins', minutes: 30 },
  { id: '1h', label: '1 hr', minutes: 60 },
  { id: '2h', label: '2 hrs', minutes: 120 },
  { id: '4h', label: '4 hrs', minutes: 240 },
  { id: 'custom', label: 'Custom', minutes: 90 },
];

export const AscensionGateView: React.FC = () => {
  const {
    userProfile,
    activeThemeId,
    soundSettings,
    authUser,
    isCloudSyncing,
    syncStatus,
    offlineQueueCount,
    syncNowWithFirestore,
    ascensionState,
    ascensionMetrics,
    examScores,
    addLedgerEntry,
    setView,
    showToast,
    gateTimerSeconds,
    generalStudySeconds,
    activeGateExam,
    lastGateSummary,
    clearLastGateSummary,
    pendingGateTopicId,
    setPendingGateTopicId,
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
    startMonarchDomain,
    togglePauseMonarchDomain,
    completeMonarchDomainTimer,
    exitMonarchDomainWithoutScore,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const isGoogleSignedIn = Boolean(authUser && !authUser.isAnonymous);

  // Gate Keys Library State
  const [gates, setGates] = useState<AscensionGateKey[]>(() => loadGateKeys());
  const [librarySubjectFilter, setLibrarySubjectFilter] = useState<'ALL' | AscensionArea>('ALL');
  const [librarySearch, setLibrarySearch] = useState<string>('');

  // Navigation Mode inside Ascension Gate tab
  const [subView, setSubView] = useState<GateSubView>(() =>
    activeGateExam ? 'exam' : activeMonarchDomain ? 'monarch-arena' : 'library'
  );

  // Pre-Flight Modal State (Retake or Continue existing Gate Key)
  const [preflightGate, setPreflightGate] = useState<AscensionGateKey | null>(null);
  const [preflightTimePreset, setPreflightTimePreset] = useState<TimeLimitOption['id']>('1h');
  const [preflightCustomMinutes, setPreflightCustomMinutes] = useState<string>('90');
  const [preflightMode, setPreflightMode] = useState<GateFeedbackMode>('practice');
  const [preflightResumeMode, setPreflightResumeMode] = useState<'continue' | 'fresh'>('continue');
  const [preflightSessionItems, setPreflightSessionItems] = useState<number>(50);
  const [isLaunchingExam, setIsLaunchingExam] = useState<boolean>(false);

  // Edit Gate Key Modal State
  const [editingGate, setEditingGate] = useState<AscensionGateKey | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editSubject, setEditSubject] = useState<AscensionArea>('PSAD');
  const [editTopicIds, setEditTopicIds] = useState<string[]>([]);
  const [editTopicSearch, setEditTopicSearch] = useState<string>('');
  const [editTotalItems, setEditTotalItems] = useState<number>(50);
  const [editNumChoices, setEditNumChoices] = useState<4 | 5>(4);
  const [editAnswerKey, setEditAnswerKey] = useState<Record<number, string>>({});
  const [editShowRawPaste, setEditShowRawPaste] = useState<boolean>(false);
  const [editRawPasteInput, setEditRawPasteInput] = useState<string>('');
  const [editIsScanningKeyFile, setEditIsScanningKeyFile] = useState<boolean>(false);

  // Delete Key Confirmation Modal State
  const [deleteConfirmGate, setDeleteConfirmGate] = useState<AscensionGateKey | null>(null);

  // ============================================================================
  // OPEN NEW GATE WIZARD STATE (4-Step Flow)
  // ============================================================================
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [draftGateId, setDraftGateId] = useState<string | null>(null);
  const [draftSubject, setDraftSubject] = useState<AscensionArea>('PSAD');
  const [draftCategoryFilter, setDraftCategoryFilter] = useState<string>('ALL');
  const [draftTopicSearch, setDraftTopicSearch] = useState<string>('');
  const [draftTopics, setDraftTopics] = useState<AscensionTopicDef[]>([]);

  // Step 2 (Answer Key Upload: PDF / JSON / TXT / Image + Manual Editor)
  const [uploadedKeyFileName, setUploadedKeyFileName] = useState<string>('');
  const [isScanningKeyFile, setIsScanningKeyFile] = useState<boolean>(false);
  const [keyScanError, setKeyScanError] = useState<string | null>(null);
  const [keyScanSummaryText, setKeyScanSummaryText] = useState<string>('');
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftTotalItems, setDraftTotalItems] = useState<number>(50);
  const [draftAnswerKey, setDraftAnswerKey] = useState<Record<number, string>>({});
  const [showRawKeyPaste, setShowRawKeyPaste] = useState<boolean>(false);
  const [rawKeyPasteInput, setRawKeyPasteInput] = useState<string>('');
  const [isDraggingKeyFile, setIsDraggingKeyFile] = useState<boolean>(false);

  // Step 3 (Gate Settings)
  const [draftNumChoices, setDraftNumChoices] = useState<4 | 5>(4);
  const [draftSessionItems, setDraftSessionItems] = useState<number>(50);
  const [draftTimePreset, setDraftTimePreset] = useState<TimeLimitOption['id']>('1h');
  const [draftCustomMinutes, setDraftCustomMinutes] = useState<string>('90');
  const [draftMode, setDraftMode] = useState<GateFeedbackMode>('practice');

  // ============================================================================
  // ACTIVE DIGITAL SCANTRON EXAM UI STATE
  // ============================================================================
  const [scantronFilter, setScantronFilter] = useState<'batch' | 'all' | 'flagged' | 'unanswered'>('batch');
  const [showExitExamModal, setShowExitExamModal] = useState<boolean>(false);
  const [fixingScantronKeyItem, setFixingScantronKeyItem] = useState<number | null>(null);

  // "Gate Cleared" Results Summary Modal UI State
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed' | 'flagged' | 'correct'>('all');
  const [loggedLedgerItems, setLoggedLedgerItems] = useState<Record<number, boolean>>({});
  const [fixingSummaryKeyItem, setFixingSummaryKeyItem] = useState<number | null>(null);

  // ============================================================================
  // MONARCH'S DOMAIN (TIMED ASSESSMENT / EVALUATION / PREBOARDS GATE) UI STATE
  // ============================================================================
  const [monarchTitle, setMonarchTitle] = useState<string>('');
  const [monarchExamType, setMonarchExamType] = useState<MonarchDomainExamType>('Evaluation Exam');
  const [monarchArea, setMonarchArea] = useState<MonarchDomainArea>('PSAD');
  const [monarchTimePreset, setMonarchTimePreset] = useState<MonarchTimePresetOption['id']>('1h');
  const [monarchCustomMinutes, setMonarchCustomMinutes] = useState<string>('90');
  const [showExitMonarchModal, setShowExitMonarchModal] = useState<boolean>(false);

  // Persist Gate Keys metadata whenever updated
  const persistGates = useCallback(
    (nextGates: AscensionGateKey[], options?: { immediate?: boolean }) => {
      setGates(nextGates);
      saveGateKeys(nextGates, { source: 'view', immediate: options?.immediate });
    },
    []
  );

  // Keep subView synchronized with persistent AppContext activeGateExam & activeMonarchDomain
  useEffect(() => {
    if (activeGateExam) {
      setSubView('exam');
    } else if (subView === 'exam') {
      setSubView('library');
    } else if (subView === 'monarch-arena' && !activeMonarchDomain) {
      setSubView('library');
    }
  }, [Boolean(activeGateExam), Boolean(activeMonarchDomain), subView]);

  // Refresh Gate Keys metadata from localStorage whenever an attempt clears or remote/context sync updates
  useEffect(() => {
    if (lastGateSummary) {
      setGates(loadGateKeys());
      setReviewFilter('all');
      setLoggedLedgerItems({});
      setFixingSummaryKeyItem(null);
    }
  }, [lastGateSummary]);

  useEffect(() => {
    const handleGateKeysUpdated = (event: Event) => {
      const custom = event as CustomEvent<{ fromRemote?: boolean; source?: string }>;
      if (custom.detail?.source === 'view') return;
      setGates(loadGateKeys());
    };
    window.addEventListener('cele_gate_keys_updated', handleGateKeysUpdated);
    return () => window.removeEventListener('cele_gate_keys_updated', handleGateKeysUpdated);
  }, []);

  // Handle deep-link navigation from Ascension Skill Tree ("Challenge in Gate")
  useEffect(() => {
    if (!pendingGateTopicId) return;
    if (activeGateExam) {
      showToast('⚔️ Finish or exit your active Gate exam before launching another topic.');
      setPendingGateTopicId(null);
      return;
    }
    const topic = ASCENSION_TOPIC_MAP[pendingGateTopicId];
    setPendingGateTopicId(null);
    if (!topic) return;

    const currentKeys = loadGateKeys();
    const matchingKeys = currentKeys.filter((g) =>
      getGateTopics(g).some((t) => t.topicId === topic.id)
    );

    if (matchingKeys.length > 0) {
      setLibrarySubjectFilter(topic.area);
      setLibrarySearch(topic.code);
      setSubView('library');
      showToast(`🔑 Showing ${matchingKeys.length} Gate Key${matchingKeys.length > 1 ? 's' : ''} for ${topic.code} — click Enter Gate or Open New Gate!`);
    } else {
      setDraftGateId(generateUniqueId('gate'));
      setDraftSubject(topic.area);
      setDraftCategoryFilter(topic.subjectArea);
      setDraftTopicSearch('');
      setDraftTopics([topic]);
      setUploadedKeyFileName('');
      setIsScanningKeyFile(false);
      setKeyScanError(null);
      setKeyScanSummaryText('');
      setDraftTitle('');
      setDraftTotalItems(50);
      setDraftSessionItems(50);
      setDraftAnswerKey({});
      setShowRawKeyPaste(false);
      setRawKeyPasteInput('');
      setDraftNumChoices(4);
      setDraftTimePreset('1h');
      setDraftCustomMinutes('90');
      setDraftMode('red');
      setWizardStep(2);
      setSubView('wizard');
      showToast(`⚔️ Linked ${topic.code} (${topic.title}) — upload your Answer Key & name your quest!`);
    }
  }, [pendingGateTopicId, activeGateExam, setPendingGateTopicId, showToast]);

  const handleFinalizeGateExam = () => {
    const summary = clearAndSubmitGateExam();
    if (summary) {
      setGates(loadGateKeys());
      setSubView('library');
    }
  };

  // ============================================================================
  // SUBJECT TOPICS HELPERS FOR WIZARD STEP 1
  // ============================================================================
  const subjectTopics = useMemo(() => {
    return ASCENSION_TOPICS.filter((t) => t.area === draftSubject);
  }, [draftSubject]);

  const subjectCategories = useMemo(() => {
    const cats = new Set<string>();
    subjectTopics.forEach((t) => cats.add(t.subjectArea));
    return Array.from(cats);
  }, [subjectTopics]);

  const filteredTopics = useMemo(() => {
    const q = draftTopicSearch.trim().toLowerCase();
    return subjectTopics.filter((t) => {
      if (draftCategoryFilter !== 'ALL' && t.subjectArea !== draftCategoryFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.subjectArea.toLowerCase().includes(q)
      );
    });
  }, [subjectTopics, draftCategoryFilter, draftTopicSearch]);

  // ============================================================================
  // WIZARD ACTIONS
  // ============================================================================
  const resetWizardState = () => {
    setDraftGateId(null);
    setWizardStep(1);
    setDraftSubject('PSAD');
    setDraftCategoryFilter('ALL');
    setDraftTopicSearch('');
    setDraftTopics([]);
    setUploadedKeyFileName('');
    setIsScanningKeyFile(false);
    setKeyScanError(null);
    setKeyScanSummaryText('');
    setIsDraggingKeyFile(false);
    setDraftTitle('');
    setDraftTotalItems(50);
    setDraftSessionItems(50);
    setDraftAnswerKey({});
    setShowRawKeyPaste(false);
    setRawKeyPasteInput('');
    setDraftNumChoices(4);
    setDraftTimePreset('1h');
    setDraftCustomMinutes('90');
    setDraftMode('practice');
  };

  const handleOpenNewGateWizard = () => {
    resetWizardState();
    setDraftGateId(generateUniqueId('gate'));
    setSubView('wizard');
  };

  const handleCancelWizard = () => {
    resetWizardState();
    setSubView('library');
  };

  const handleWizardAnswerKeyUpload = async (file: File) => {
    if (!file) return;
    setKeyScanError(null);
    setKeyScanSummaryText('');
    setIsScanningKeyFile(true);
    try {
      setDraftGateId((prev) => prev || generateUniqueId('gate'));
      const result = await scanAnswerKeyFile(file);
      if (result.detectedCount === 0) {
        setKeyScanError(
          `No answer keys detected in "${file.name}". Use formats like "1. A", JSON maps/arrays, TXT pairs, clear key images, or click Paste Key Text.`
        );
        showToast(`No answer keys found in "${file.name}".`);
        return;
      }

      setDraftAnswerKey(result.answerKey);
      setUploadedKeyFileName(result.fileName);
      if (result.suggestedTitle && !draftTitle.trim()) {
        setDraftTitle(result.suggestedTitle);
      }
      if (result.detectedTotalItems > 0) {
        const nextTotal = Math.min(250, result.detectedTotalItems);
        setDraftTotalItems(nextTotal);
        setDraftSessionItems(nextTotal);
      }
      setDraftNumChoices(result.detectedNumChoices);
      setKeyScanSummaryText(`${result.sourceSummary} • ${result.detectedCount} answer keys imported`);
      showToast(`🔑 Imported ${result.detectedCount} answer keys from "${result.fileName}"!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse Answer Key file.';
      setKeyScanError(msg);
      showToast(msg);
    } finally {
      setIsScanningKeyFile(false);
    }
  };

  const handleApplyPastedRawKeys = () => {
    const parsed = parseAnswerKeyFromText(rawKeyPasteInput, { assumeKeyDocument: true });
    const count = Object.keys(parsed).length;
    if (count === 0) {
      showToast('No valid keys found. Use formats like "1. A, 2. B" or "1) C".');
      return;
    }
    const maxItem = Math.max(...Object.keys(parsed).map(Number));
    const hasE = Object.values(parsed).some((v) => v === 'E');
    setDraftAnswerKey((prev) => ({ ...prev, ...parsed }));
    if (maxItem > draftTotalItems) setDraftTotalItems(Math.min(250, maxItem));
    if (hasE) setDraftNumChoices(5);
    setShowRawKeyPaste(false);
    setRawKeyPasteInput('');
    showToast(`✓ Imported ${count} answer keys into editor!`);
  };

  const handleEditAnswerKeyBubble = (itemNum: number, letter: string) => {
    setDraftAnswerKey((prev) => {
      const next = { ...prev };
      if (next[itemNum] === letter) {
        delete next[itemNum];
      } else {
        next[itemNum] = letter;
      }
      return next;
    });
  };

  const resolveMinutesFromPreset = (preset: TimeLimitOption['id'], customStr: string): number => {
    if (preset === 'custom') {
      const parsed = parseInt(customStr, 10);
      return Math.max(1, Math.min(600, isNaN(parsed) ? 60 : parsed));
    }
    return TIME_LIMIT_OPTIONS.find((o) => o.id === preset)?.minutes || 60;
  };

  const toggleDraftTopic = (topic: AscensionTopicDef) => {
    setDraftTopics((prev) => {
      const exists = prev.some((t) => t.id === topic.id);
      if (exists) return prev.filter((t) => t.id !== topic.id);
      return [...prev, topic];
    });
  };

  const buildGateKeyFromWizard = (): AscensionGateKey | null => {
    if (draftTopics.length === 0 || !draftTitle.trim()) return null;
    const now = Date.now();
    const targetId = draftGateId || generateUniqueId('gate');
    const cleanTotal = Math.max(1, Math.min(250, draftTotalItems || 50));
    const trimmedKey: Record<number, string> = {};
    for (let i = 1; i <= cleanTotal; i++) {
      const val = draftAnswerKey[i];
      if (val && (draftNumChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D']).includes(val)) {
        trimmedKey[i] = val;
      }
    }

    const topicRefs: AscensionGateTopicRef[] = draftTopics.map((t) => ({
      topicId: t.id,
      code: t.code,
      title: t.title,
      subjectArea: t.subjectArea,
    }));
    const primaryTopic = topicRefs[0];
    const resolvedSubject: AscensionArea = draftTopics.some((t) => t.area === draftSubject)
      ? draftSubject
      : draftTopics[0].area;

    return {
      id: targetId,
      title: draftTitle.trim(),
      subject: resolvedSubject,
      ascensionTopic: primaryTopic,
      ascensionTopics: topicRefs,
      answerKey: trimmedKey,
      totalItems: cleanTotal,
      numChoices: draftNumChoices,
      attemptsCount: 0,
      bestScore: null,
      bestRawScore: null,
      lastAttemptDate: null,
      savedProgress: null,
      createdAt: now,
      updatedAt: now,
    };
  };

  const launchGateExam = async (
    gate: AscensionGateKey,
    timeMinutes: number,
    mode: GateFeedbackMode,
    options?: {
      sessionItemsCount?: number;
      continueSaved?: boolean;
    }
  ) => {
    setIsLaunchingExam(true);
    try {
      const res = await enterGateExam(gate, timeMinutes, mode, options);
      if (!res.ok) return;
      const total = Math.max(1, gate.totalItems);
      const count = options?.sessionItemsCount ?? total;
      setScantronFilter(count < total || options?.continueSaved ? 'batch' : 'all');
      setFixingScantronKeyItem(null);
      setPreflightGate(null);
      setSubView('exam');
    } finally {
      setIsLaunchingExam(false);
    }
  };

  const handleSaveWizardGateOnly = () => {
    const newGate = buildGateKeyFromWizard();
    if (!newGate) return;
    const nextGates = [newGate, ...gates];
    persistGates(nextGates, { immediate: true });
    resetWizardState();
    setSubView('library');
    showToast(
      isGoogleSignedIn
        ? `✓ Saved "${newGate.title}" to your Google account across devices!`
        : `🔑 Saved "${newGate.title}" to Gate Keys!`
    );
  };

  const handleSaveAndEnterWizardGate = async () => {
    const newGate = buildGateKeyFromWizard();
    if (!newGate) return;
    const nextGates = [newGate, ...gates];
    persistGates(nextGates, { immediate: true });
    const minutes = resolveMinutesFromPreset(draftTimePreset, draftCustomMinutes);
    const chosenMode = draftMode;
    const targetSessionCount = Math.max(1, Math.min(newGate.totalItems, draftSessionItems || newGate.totalItems));
    resetWizardState();
    await launchGateExam(newGate, minutes, chosenMode, {
      sessionItemsCount: targetSessionCount,
      continueSaved: false,
    });
  };

  // ============================================================================
  // GATE KEY LIBRARY ACTIONS (Enter, Edit, Delete)
  // ============================================================================
  const openPreflightModalForGate = (gate: AscensionGateKey) => {
    const savedCount = gate.savedProgress ? Object.keys(gate.savedProgress.userAnswers || {}).length : 0;
    const hasSaved = savedCount > 0 && savedCount < gate.totalItems;
    const remaining = Math.max(1, gate.totalItems - savedCount);
    setPreflightTimePreset('1h');
    setPreflightCustomMinutes('90');
    setPreflightResumeMode(hasSaved ? 'continue' : 'fresh');
    setPreflightSessionItems(hasSaved ? remaining : gate.totalItems);
    setPreflightMode(hasSaved && gate.savedProgress?.mode ? gate.savedProgress.mode : 'practice');
    setPreflightGate(gate);
  };

  const handleClickEnterGate = (gate: AscensionGateKey) => {
    openPreflightModalForGate(gate);
  };

  const handleConfirmDeleteKey = () => {
    if (!deleteConfirmGate) return;
    const targetId = deleteConfirmGate.id;
    const targetTitle = deleteConfirmGate.title;
    const nextGates = markGateKeyDeleted(targetId, { immediate: true });
    setGates(nextGates);
    setDeleteConfirmGate(null);
    showToast(`🗑️ Deleted Gate Key "${targetTitle}".`);
  };

  const handleOpenEditGate = (gate: AscensionGateKey) => {
    const existingTopics = getGateTopics(gate);
    setEditingGate(gate);
    setEditTitle(gate.title);
    setEditSubject(gate.subject);
    setEditTopicIds(existingTopics.map((t) => t.topicId));
    setEditTopicSearch('');
    setEditTotalItems(gate.totalItems);
    setEditNumChoices(gate.numChoices);
    setEditAnswerKey({ ...(gate.answerKey || {}) });
    setEditShowRawPaste(false);
    setEditRawPasteInput('');
    setEditIsScanningKeyFile(false);
  };

  const handleEditAnswerKeyUpload = async (file: File) => {
    if (!file) return;
    setEditIsScanningKeyFile(true);
    try {
      const result = await scanAnswerKeyFile(file);
      if (result.detectedCount === 0) {
        showToast(`No answer keys detected in "${file.name}". Try Paste Key Text or set items manually.`);
        return;
      }
      setEditAnswerKey((prev) => ({ ...prev, ...result.answerKey }));
      if (result.detectedTotalItems > editTotalItems) {
        setEditTotalItems(Math.min(250, result.detectedTotalItems));
      }
      if (result.detectedNumChoices === 5) {
        setEditNumChoices(5);
      }
      showToast(`🔑 Imported ${result.detectedCount} answer keys from "${result.fileName}"!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to parse Answer Key file.';
      showToast(msg);
    } finally {
      setEditIsScanningKeyFile(false);
    }
  };

  const toggleEditTopicId = (topicId: string) => {
    setEditTopicIds((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId]
    );
  };

  const handleSaveEditedGate = () => {
    if (!editingGate) return;
    const selectedDefs = editTopicIds
      .map((id) => ASCENSION_TOPIC_MAP[id])
      .filter((def): def is AscensionTopicDef => Boolean(def));

    if (selectedDefs.length === 0) {
      showToast('Select at least 1 Ascension syllabus topic.');
      return;
    }

    const cleanTotal = Math.max(1, Math.min(250, editTotalItems || 50));
    const allowedLetters = editNumChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
    const trimmedKey: Record<number, string> = {};
    for (let i = 1; i <= cleanTotal; i++) {
      const val = editAnswerKey[i];
      if (val && allowedLetters.includes(val)) {
        trimmedKey[i] = val;
      }
    }

    const topicRefs: AscensionGateTopicRef[] = selectedDefs.map((t) => ({
      topicId: t.id,
      code: t.code,
      title: t.title,
      subjectArea: t.subjectArea,
    }));
    const primaryTopic = topicRefs[0];
    const resolvedSubject: AscensionArea = selectedDefs.some((t) => t.area === editSubject)
      ? editSubject
      : selectedDefs[0].area;

    const updatedGates = gates.map((g) => {
      if (g.id !== editingGate.id) return g;
      return {
        ...g,
        title: editTitle.trim() || g.title,
        subject: resolvedSubject,
        ascensionTopic: primaryTopic,
        ascensionTopics: topicRefs,
        totalItems: cleanTotal,
        numChoices: editNumChoices,
        answerKey: trimmedKey,
        updatedAt: Date.now(),
      };
    });

    persistGates(updatedGates, { immediate: true });
    setEditingGate(null);
    showToast(
      isGoogleSignedIn
        ? `✓ Updated Gate Key "${editTitle.trim() || editingGate.title}" & synced to Google account!`
        : `✓ Updated Gate Key "${editTitle.trim() || editingGate.title}"!`
    );
  };

  const handleLogSummaryItemToLedger = (item: GateAttemptReviewItem, silentToast = false) => {
    if (!lastGateSummary) return;
    const summaryTopics = getGateTopics(lastGateSummary);
    const primaryTopic = summaryTopics[0] || lastGateSummary.ascensionTopic;
    const topicLabel =
      summaryTopics.length > 1
        ? `${summaryTopics.map((t) => t.code).join(' / ')} — ${primaryTopic.title} (+${summaryTopics.length - 1} more) (Item #${item.itemNumber})`
        : `${primaryTopic.code} — ${primaryTopic.title} (Item #${item.itemNumber})`;

    const statusWord = !item.userAnswer ? 'Blank / Skipped' : `Missed (Answered ${item.userAnswer})`;
    addLedgerEntry({
      area: lastGateSummary.subject,
      topic: topicLabel,
      difficulty: lastGateSummary.mode === 'red' ? 'Red Gate Mistake' : 'Practice Raid Mistake',
      solution: `${lastGateSummary.gateTitle} (Attempt #${lastGateSummary.attemptNumber}) • ${statusWord} | Official Key: ${
        item.correctAnswer || 'Unset'
      }. Re-solve problem #${item.itemNumber}.`,
      date: lastGateSummary.date,
    });
    setLoggedLedgerItems((prev) => ({ ...prev, [item.itemNumber]: true }));
    if (!silentToast) {
      showToast(`📒 Logged Item #${item.itemNumber} to Mistake Ledger!`);
    }
  };

  const handleLogAllMissedToLedger = () => {
    if (!lastGateSummary) return;
    const missedItems = lastGateSummary.reviewItems.filter(
      (item) => !item.isCorrect && Boolean(item.correctAnswer) && !loggedLedgerItems[item.itemNumber]
    );
    if (missedItems.length === 0) {
      showToast('All missed keyed items are already logged in Ledger.');
      return;
    }
    missedItems.forEach((item) => handleLogSummaryItemToLedger(item, true));
    showToast(`📒 Logged ${missedItems.length} missed items to Mistake Ledger!`);
  };

  // Helper to preview Ascension qualification & potential delta RP before launching a Gate
  const renderQualificationPreview = (
    topicIds: string[],
    totalItems: number,
    mode: GateFeedbackMode
  ) => {
    const uniqueIds = Array.from(new Set(topicIds.filter(Boolean)));
    const itemsCount = Math.max(1, totalItems || 1);
    const maxTierForMode =
      mode === 'red'
        ? itemsCount >= 10
          ? 'advanced'
          : itemsCount >= 5
          ? 'intermediate'
          : 'basic'
        : itemsCount >= 10
        ? 'intermediate'
        : 'basic';

    const totalDeltaPotential = uniqueIds.reduce((sum, tid) => {
      const claim = ascensionState.topicClaims[tid];
      return sum + getTierUpgradeDelta(claim, maxTierForMode);
    }, 0);

    const singleClaim = uniqueIds.length === 1 ? ascensionState.topicClaims[uniqueIds[0]] : undefined;
    const isMulti = uniqueIds.length > 1;

    return (
      <div
        className={`p-3 rounded-2xl border font-mono text-[11px] space-y-1.5 ${
          mode === 'red'
            ? isLight
              ? 'bg-rose-50/70 border-rose-300 text-rose-950'
              : 'bg-rose-950/25 border-rose-500/35 text-rose-200'
            : isLight
            ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
            : 'bg-emerald-950/25 border-emerald-500/35 text-emerald-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold">
          <span className="inline-flex items-center gap-1.5">
            <Swords className="w-3.5 h-3.5 text-amber-500" />
            <span>
              Ascension Verification Reward{isMulti ? ` (${uniqueIds.length} Topics)` : ''}
            </span>
          </span>
          <span className="text-amber-500">
            {totalDeltaPotential > 0
              ? `Up to +${totalDeltaPotential} ${isMulti ? 'Combined RP' : singleClaim ? 'Delta RP' : 'RP'}`
              : singleClaim
              ? `Tier Cleared (${singleClaim.rpAwarded}/30 RP)`
              : `All ${uniqueIds.length} Topics at >=${CHALLENGE_TIERS[maxTierForMode].rp} RP`}
          </span>
        </div>
        {mode === 'red' ? (
          <p className="opacity-85 leading-snug font-sans text-xs">
            Score <strong>&ge;80%</strong> ({itemsCount >= 10 ? 'eligible' : 'needs 10+ items'}) for <strong>Advanced (30 RP{isMulti ? '/topic' : ''})</strong>, or <strong>&ge;60%</strong> ({itemsCount >= 5 ? 'Intermediate 20 RP' : 'Basic 10 RP'}). Scoring &lt;60% marks unclaimed topics as Active Quests for review.
          </p>
        ) : (
          <p className="opacity-85 leading-snug font-sans text-xs">
            Score <strong>&ge;70%</strong> for <strong>Basic (10 RP{isMulti ? '/topic' : ''})</strong> or <strong>&ge;85%</strong> ({itemsCount >= 10 ? 'eligible' : 'needs 10+ items'}) for <strong>Intermediate (20 RP{isMulti ? '/topic' : ''})</strong>. Keyed answers lock on first click to keep mastery honest; Advanced (30 RP) requires a Red Gate.
          </p>
        )}
      </div>
    );
  };

  const gateMatchesArea = useCallback((g: AscensionGateKey, area: AscensionArea): boolean => {
    if (g.subject === area) return true;
    return getGateTopics(g).some((t) => ASCENSION_TOPIC_MAP[t.topicId]?.area === area);
  }, []);

  const filteredLibraryGates = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return gates.filter((g) => {
      if (librarySubjectFilter !== 'ALL' && !gateMatchesArea(g, librarySubjectFilter)) return false;
      if (!q) return true;
      if (g.title.toLowerCase().includes(q)) return true;
      return getGateTopics(g).some(
        (t) =>
          t.code.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.subjectArea.toLowerCase().includes(q)
      );
    });
  }, [gates, librarySubjectFilter, librarySearch, gateMatchesArea]);

  const subjectBadgeClass = (subject: AscensionArea) => {
    if (subject === 'MSTE') {
      return isLight
        ? 'bg-sky-100 text-sky-800 border-sky-300'
        : 'bg-sky-500/15 text-sky-400 border-sky-500/35';
    }
    if (subject === 'PSAD') {
      return isLight
        ? 'bg-amber-100 text-amber-800 border-amber-300'
        : 'bg-amber-500/15 text-amber-400 border-amber-500/35';
    }
    return isLight
      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
      : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35';
  };

  // ============================================================================
  // RENDER VIEW A: DIGITAL SCANTRON EXAM INTERFACE (CROSS-DEVICE SYNCED)
  // ============================================================================
  if (subView === 'exam' && activeGateExam) {
    const {
      gate,
      mode,
      remainingSeconds,
      isPaused,
      userAnswers,
      flaggedItems,
      sessionItemNumbers,
    } = activeGateExam;
    const totalItems = gate.totalItems;
    const choices = gate.numChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
    const allItemNums = Array.from({ length: totalItems }, (_, i) => i + 1);
    const activeBatchNums =
      sessionItemNumbers && sessionItemNumbers.length > 0 ? sessionItemNumbers : allItemNums;
    const isBatchSubset = activeBatchNums.length < totalItems;
    const batchSet = new Set<number>(activeBatchNums);

    const answeredCount = allItemNums.filter((n) => Boolean(userAnswers[n])).length;
    const batchAnsweredCount = activeBatchNums.filter((n) => Boolean(userAnswers[n])).length;
    const flaggedCount = allItemNums.filter((n) => Boolean(flaggedItems[n])).length;
    const unansweredCount = Math.max(0, totalItems - answeredCount);
    const allQuestItemsAnswered = answeredCount === totalItems;
    const isLowTime = remainingSeconds <= 300;
    const isRedGate = mode === 'red';
    const examBtnPrimary = allQuestItemsAnswered
      ? isLight
        ? 'bg-emerald-600 hover:bg-emerald-700 text-[#fdfbf7] shadow-lg shadow-emerald-600/20'
        : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-emerald-500/25'
      : isPaused
      ? 'bg-amber-400 hover:bg-amber-300 text-black shadow-lg shadow-amber-500/20'
      : isLowTime || isRedGate
      ? isLight
        ? 'bg-rose-600 hover:bg-rose-700 text-[#fdfbf7] shadow-lg shadow-rose-600/20'
        : 'bg-gradient-to-r from-rose-500 via-rose-400 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-rose-500/25'
      : isLight
      ? 'bg-emerald-600 hover:bg-emerald-700 text-[#fdfbf7] shadow-lg shadow-emerald-600/20'
      : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-emerald-500/25';
    const examFilterActive = isPaused
      ? 'bg-amber-400 text-black border-amber-300'
      : isLowTime || isRedGate
      ? isLight
        ? 'bg-rose-600 text-[#fdfbf7] border-rose-700'
        : 'bg-rose-500 text-white border-rose-400'
      : isLight
      ? 'bg-emerald-600 text-[#fdfbf7] border-emerald-700'
      : 'bg-emerald-400 text-slate-950 border-emerald-300';
    const examModeOutline = isPaused
      ? isLight
        ? 'bg-white border-amber-300 text-amber-900 hover:border-amber-500'
        : 'bg-zinc-900 border-amber-500/40 text-amber-200 hover:border-amber-400'
      : isLowTime || isRedGate
      ? isLight
        ? 'bg-white border-rose-300 text-rose-900 hover:border-rose-500'
        : 'bg-zinc-900 border-rose-500/40 text-rose-200 hover:border-rose-400'
      : isLight
      ? 'bg-white border-emerald-300 text-emerald-900 hover:border-emerald-500'
      : 'bg-zinc-900 border-emerald-500/40 text-emerald-200 hover:border-emerald-400';
    const effectiveFilter = scantronFilter === 'batch' && !isBatchSubset ? 'all' : scantronFilter;

    const visibleItems = allItemNums.filter((itemNum) => {
      if (effectiveFilter === 'batch') return batchSet.has(itemNum);
      if (effectiveFilter === 'flagged') return Boolean(flaggedItems[itemNum]);
      if (effectiveFilter === 'unanswered') return !userAnswers[itemNum];
      return true;
    });

    const examTopics = getGateTopics(gate);

    return (
      <div className="max-w-5xl mx-auto space-y-3 animate-in fade-in duration-200">
        <div
          className={`rounded-3xl border overflow-hidden shadow-2xl flex flex-col max-h-[calc(100dvh-7.5rem)] min-h-[520px] ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
              : 'bg-zinc-900/95 border-zinc-800 text-white'
          }`}
        >
          {/* Scantron Sticky Header */}
          <div
            className={`p-4 sm:p-5 border-b space-y-3 shrink-0 ${
              isLight ? 'bg-[#f7f2e7] border-[#ded7c8]' : 'bg-zinc-950/90 border-zinc-800'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  {examTopics.slice(0, 4).map((t) => {
                    const area = ASCENSION_TOPIC_MAP[t.topicId]?.area || gate.subject;
                    return (
                      <span
                        key={t.topicId}
                        className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${subjectBadgeClass(area)}`}
                      >
                        {t.code}
                      </span>
                    );
                  })}
                  {examTopics.length > 4 && (
                    <span className="px-2 py-0.5 rounded border border-amber-500/35 bg-amber-500/15 text-amber-400 text-[10px] font-mono font-bold">
                      +{examTopics.length - 4}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono font-extrabold uppercase ${
                      mode === 'practice'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                    }`}
                  >
                    {mode === 'practice' ? 'Practice Raid' : 'Red Gate'}
                  </span>
                </div>
                <h2 className="font-black text-base sm:text-xl leading-snug">{gate.title}</h2>
                <p
                  className={`text-xs font-mono truncate mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}
                  title={examTopics.map((t) => `${t.code}: ${t.title}`).join(', ')}
                >
                  {examTopics.map((t) => t.title).join(' • ')}
                </p>
              </div>

              <div className="flex items-center gap-2.5 self-stretch sm:self-auto justify-between sm:justify-end">
                {/* Live Countdown Gate Timer Box */}
                <div
                  className={`px-3.5 py-2 rounded-2xl border flex items-center gap-3 ${
                    isPaused
                      ? 'border-amber-500/45 bg-amber-500/10'
                      : isLowTime || isRedGate
                      ? 'border-rose-500/45 bg-rose-500/10'
                      : 'border-emerald-500/40 bg-emerald-500/10'
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-mono uppercase font-bold tracking-wider opacity-75 flex items-center gap-1">
                      <Clock
                        className={`w-3 h-3 ${
                          isPaused
                            ? 'text-amber-500'
                            : isLowTime || isRedGate
                            ? 'text-rose-500'
                            : 'text-emerald-400'
                        }`}
                      />
                      <span>Gate Timer</span>
                    </div>
                    <div
                      className={`text-xl font-black font-mono tabular-nums ${
                        isPaused
                          ? 'text-amber-500'
                          : isLowTime || isRedGate
                          ? 'text-rose-500'
                          : 'text-emerald-400'
                      }`}
                    >
                      {formatClockDigital(remainingSeconds)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={togglePauseGateExam}
                    className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isPaused
                        ? 'bg-amber-400 hover:bg-amber-300 text-black border-amber-300'
                        : examModeOutline
                    }`}
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5 fill-black" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowExitExamModal(true)}
                  className={`p-2.5 rounded-xl border text-xs transition-colors cursor-pointer shrink-0 ${
                    isLight
                      ? 'bg-white border-[#ded7c8] text-zinc-500 hover:text-rose-600'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-rose-400'
                  }`}
                  title="Exit Gate"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className={`grid ${isBatchSubset ? 'grid-cols-4' : 'grid-cols-3'} gap-1.5 font-mono text-xs`}>
              {isBatchSubset && (
                <button
                  type="button"
                  onClick={() => setScantronFilter('batch')}
                  className={`py-2 rounded-xl border font-bold cursor-pointer transition-colors tabular-nums ${
                    effectiveFilter === 'batch'
                      ? examFilterActive
                      : isLight
                      ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Batch ({activeBatchNums.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setScantronFilter('all')}
                className={`py-2 rounded-xl border font-bold cursor-pointer transition-colors tabular-nums ${
                  effectiveFilter === 'all'
                    ? examFilterActive
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                All ({totalItems})
              </button>
              <button
                type="button"
                onClick={() => setScantronFilter('flagged')}
                className={`py-2 rounded-xl border font-bold cursor-pointer transition-colors tabular-nums ${
                  effectiveFilter === 'flagged'
                    ? examFilterActive
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                Flag ({flaggedCount})
              </button>
              <button
                type="button"
                onClick={() => setScantronFilter('unanswered')}
                className={`py-2 rounded-xl border font-bold cursor-pointer transition-colors tabular-nums ${
                  effectiveFilter === 'unanswered'
                    ? examFilterActive
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                Left ({unansweredCount})
              </button>
            </div>
          </div>

          {/* Scantron Scrollable Responsive Multi-Column Body */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {visibleItems.map((itemNum) => {
                const selected = userAnswers[itemNum];
                const correctLetter = gate.answerKey[itemNum];
                const isFlagged = Boolean(flaggedItems[itemNum]);
                const hasPracticeFeedback = mode === 'practice' && Boolean(selected) && Boolean(correctLetter);
                const isPracticeCorrect = hasPracticeFeedback && selected === correctLetter;
                const isPracticeWrong = hasPracticeFeedback && selected !== correctLetter;

                return (
                  <div
                    key={itemNum}
                    className={`p-2 rounded-xl border transition-all space-y-1.5 ${
                      isPracticeCorrect
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : isPracticeWrong
                        ? 'bg-rose-500/10 border-rose-500/40'
                        : isFlagged
                        ? 'border-amber-500/50 bg-amber-500/10'
                        : selected
                        ? isRedGate
                          ? isLight
                            ? 'bg-rose-50/75 border-rose-300'
                            : 'bg-zinc-950 border-rose-500/35'
                          : isLight
                          ? 'bg-emerald-50/75 border-emerald-300'
                          : 'bg-zinc-950 border-emerald-500/35'
                        : isLight
                        ? 'bg-white border-[#ded7c8]'
                        : 'bg-zinc-950/75 border-zinc-800/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      {/* Item Number */}
                      <span
                        className={`w-7 h-7 rounded-lg font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                          isPracticeCorrect
                            ? 'bg-emerald-500 text-black'
                            : isPracticeWrong
                            ? isLight
                              ? 'bg-rose-600 text-[#fdfbf7]'
                              : 'bg-rose-500 text-white'
                            : selected
                            ? isRedGate
                              ? isLight
                                ? 'bg-rose-600 text-[#fdfbf7]'
                                : 'bg-rose-500 text-white'
                              : 'bg-emerald-500 text-black'
                            : isLight
                            ? 'bg-[#efe8da] text-[#28231d]'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {itemNum}
                      </span>

                      {/* Clickable Choice Bubbles */}
                      <div className="flex items-center gap-1 flex-wrap justify-center">
                        {choices.map((letter) => {
                          const isChosen = selected === letter;
                          const showAsCorrectReveal = isPracticeWrong && correctLetter === letter;
                          const isPracticeLocked = mode === 'practice' && Boolean(selected) && Boolean(correctLetter);

                          let bubbleClass = isLight
                            ? isRedGate
                              ? 'bg-[#f7f4ed] border border-[#d6cdbc] text-[#6e6558] hover:border-rose-500 hover:text-[#28231d]'
                              : 'bg-[#f7f4ed] border border-[#d6cdbc] text-[#6e6558] hover:border-emerald-500 hover:text-[#28231d]'
                            : isRedGate
                            ? 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-rose-400 hover:text-white'
                            : 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-emerald-400 hover:text-white';

                          if (isChosen) {
                            if (isPracticeCorrect) {
                              bubbleClass = 'bg-emerald-500 text-black border-emerald-400 font-black scale-105';
                            } else if (isPracticeWrong) {
                              bubbleClass = isLight
                                ? 'bg-rose-600 text-[#fdfbf7] border-rose-700 font-black scale-105'
                                : 'bg-rose-500 text-white border-rose-400 font-black scale-105';
                            } else if (isRedGate) {
                              bubbleClass = isLight
                                ? 'bg-rose-600 text-[#fdfbf7] border-rose-700 font-black scale-105'
                                : 'bg-rose-500 text-white border-rose-400 font-black scale-105';
                            } else {
                              bubbleClass = 'bg-emerald-500 text-black border-emerald-400 font-black scale-105';
                            }
                          } else if (showAsCorrectReveal) {
                            bubbleClass =
                              'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500 font-black';
                          } else if (isPracticeLocked) {
                            bubbleClass = isLight
                              ? 'bg-[#f7f4ed]/60 border border-[#d6cdbc]/60 text-[#6e6558]/50'
                              : 'bg-zinc-900/50 border border-zinc-800 text-zinc-600';
                          }

                          return (
                            <button
                              key={letter}
                              type="button"
                              disabled={isPracticeLocked}
                              onClick={() => selectGateScantronChoice(itemNum, letter)}
                              className={`w-7 h-7 rounded-full font-mono text-[11px] font-bold transition-all flex items-center justify-center ${
                                isPracticeLocked ? 'cursor-default' : 'cursor-pointer'
                              } ${bubbleClass}`}
                              aria-label={`Item ${itemNum} choice ${letter}`}
                            >
                              {letter}
                            </button>
                          );
                        })}
                      </div>

                      {/* Flag Toggle */}
                      <button
                        type="button"
                        onClick={() => toggleGateScantronFlag(itemNum)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                          isFlagged
                            ? 'bg-amber-500/20 border-amber-500/60 text-amber-400'
                            : isLight
                            ? 'bg-[#f7f4ed] border-[#ded7c8] text-zinc-400 hover:text-amber-600'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-amber-400'
                        }`}
                        title={isFlagged ? 'Remove flag' : 'Flag item for review'}
                        aria-label={`Flag item ${itemNum}`}
                      >
                        <Flag className={`w-3.5 h-3.5 ${isFlagged ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>

                    {/* Practice Raid Immediate Feedback Bar + Wrong-Key Fixer */}
                    {mode === 'practice' && selected && (
                      <div className="space-y-1 px-1 text-[10px] font-mono font-bold">
                        <div className="flex items-center justify-between gap-1">
                          {isPracticeCorrect && (
                            <span className="text-emerald-400 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              <span>Correct ({correctLetter})</span>
                            </span>
                          )}
                          {isPracticeWrong && (
                            <span className="text-rose-400 flex items-center gap-1">
                              <X className="w-3 h-3" />
                              <span>Incorrect &bull; Key: {correctLetter}</span>
                            </span>
                          )}
                          {!correctLetter && (
                            <span className="text-zinc-500">Selected {selected} (No answer key set)</span>
                          )}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setFixingScantronKeyItem((prev) => (prev === itemNum ? null : itemNum))
                              }
                              className={`px-1.5 py-0.5 rounded border text-[9px] font-bold cursor-pointer transition-colors ${
                                fixingScantronKeyItem === itemNum
                                  ? 'bg-amber-500 text-black border-amber-400'
                                  : isLight
                                  ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:border-amber-500'
                                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-amber-400'
                              }`}
                              title="Answer key wrong or missing? Correct it here."
                            >
                              {fixingScantronKeyItem === itemNum ? 'Close' : 'Fix Key'}
                            </button>
                            {correctLetter && (
                              <span className="inline-flex items-center gap-1 opacity-70 text-zinc-400">
                                <Lock className="w-2.5 h-2.5" />
                                <span>Locked</span>
                              </span>
                            )}
                          </div>
                        </div>
                        {fixingScantronKeyItem === itemNum && (
                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-zinc-800/40">
                            <span className="text-[9px] text-amber-400">Set Key:</span>
                            <div className="flex items-center gap-1">
                              {choices.map((letter) => (
                                <button
                                  key={letter}
                                  type="button"
                                  onClick={() => {
                                    updateGateAnswerKeyItem(gate.id, itemNum, letter);
                                    setGates(loadGateKeys());
                                    setFixingScantronKeyItem(null);
                                  }}
                                  className={`w-5 h-5 rounded-full text-[9px] font-black cursor-pointer ${
                                    correctLetter === letter
                                      ? 'bg-emerald-500 text-black'
                                      : isLight
                                      ? 'bg-[#efe8da] text-[#28231d]'
                                      : 'bg-zinc-800 text-zinc-300 hover:bg-amber-500 hover:text-black'
                                  }`}
                                >
                                  {letter}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {visibleItems.length === 0 && (
                <div className="md:col-span-2 py-10 text-center font-mono text-xs text-zinc-500">
                  No items match this filter.
                </div>
              )}
            </div>
          </div>

          {/* Scantron Sticky Footer: Batch Progress, Save & Continue Later, or Clear Gate */}
          <div
            className={`p-3.5 sm:p-4 border-t space-y-2.5 shrink-0 ${
              isLight ? 'bg-[#f7f2e7] border-[#ded7c8]' : 'bg-zinc-950/95 border-zinc-800'
            }`}
          >
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>
                  {isBatchSubset ? (
                    <>
                      Batch: <strong className="text-amber-500">{batchAnsweredCount}/{activeBatchNums.length}</strong> &bull; Total:{' '}
                      <strong className="text-emerald-400">{answeredCount}/{totalItems}</strong>
                    </>
                  ) : (
                    <>
                      Marked: <strong className="text-amber-500">{answeredCount}</strong> / {totalItems}
                    </>
                  )}
                </span>
                <span className={isLight ? 'text-[#6e6558]' : 'text-zinc-400'}>
                  Flagged: <strong className="text-amber-500">{flaggedCount}</strong>
                </span>
              </div>

              {/* Overall Quest Progress Bar */}
              <div className="w-full h-1.5 rounded-full bg-zinc-800/70 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    allQuestItemsAnswered ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.round((answeredCount / Math.max(1, totalItems)) * 100))}%` }}
                />
              </div>

              {!allQuestItemsAnswered && (
                <p className={`text-[10px] font-mono leading-tight ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {unansweredCount} remaining. Study time auto-logs even if unfinished; score logs to Gradebook at {totalItems}/{totalItems}.
                </p>
              )}

              <div className="space-y-1.5">
                {allQuestItemsAnswered ? (
                  <button
                    type="button"
                    onClick={handleFinalizeGateExam}
                    className={`w-full py-3 px-4 rounded-xl font-black font-mono text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${examBtnPrimary}`}
                  >
                    <Shield className="w-4 h-4 fill-current" />
                    <span>CLEAR GATE &amp; RECORD GRADE</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleFinalizeGateExam}
                      className={`w-full py-2.5 px-4 rounded-xl font-black font-mono text-xs tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] ${examBtnPrimary}`}
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>SAVE CHECKPOINT &amp; REVIEW ({answeredCount}/{totalItems})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        saveGateProgressAndExit();
                        setGates(loadGateKeys());
                        setSubView('library');
                      }}
                      className={`w-full py-2 px-3 rounded-xl border font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${examModeOutline}`}
                    >
                      <Pause className="w-3 h-3" />
                      <span>Save &amp; Continue Later</span>
                    </button>
                  </>
                )}
              </div>
          </div>
        </div>

        {/* Exit Exam Confirmation Modal */}
        {showExitExamModal &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              style={{ zIndex: 99999 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div className="fixed inset-0" onClick={() => setShowExitExamModal(false)} />
              <SwipeableModalCard
                onClose={() => setShowExitExamModal(false)}
                isLight={isLight}
                className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-4 z-10 ${
                  isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/35 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base font-mono">Leave Active Gate?</h3>
                    <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      Time spent in this sitting logs to Study Hours automatically. Save your answers to resume next time, or discard this sitting.
                    </p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitExamModal(false);
                      saveGateProgressAndExit();
                      setGates(loadGateKeys());
                      setSubView('library');
                    }}
                    className={`w-full py-2.5 rounded-xl font-black flex items-center justify-center gap-1.5 cursor-pointer transition-all ${examBtnPrimary}`}
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Progress &amp; Continue Next Time</span>
                  </button>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowExitExamModal(false)}
                      className={`flex-1 py-2.5 rounded-xl border font-bold cursor-pointer ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      Stay in Gate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExitExamModal(false);
                        exitGateExamWithoutSaving();
                        setSubView('library');
                      }}
                      className={`flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 font-extrabold cursor-pointer ${
                        isLight ? 'text-[#fdfbf7]' : 'text-white'
                      }`}
                    >
                      Discard Sitting
                    </button>
                  </div>
                </div>
              </SwipeableModalCard>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // ============================================================================
  // RENDER VIEW B: 4-STEP "OPEN NEW GATE" CREATION WIZARD
  // ============================================================================
  if (subView === 'wizard') {
    const canProceedStep1 = draftTopics.length > 0;
    const canProceedStep2 = Boolean(draftTitle.trim() && draftTotalItems >= 1);
    const wizardAnswerKeyCount = Object.keys(draftAnswerKey).filter((k) => Number(k) <= draftTotalItems).length;
    const wizardChoicesList = draftNumChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
    const wizardMinutes = resolveMinutesFromPreset(draftTimePreset, draftCustomMinutes);

    return (
      <div className="max-w-4xl mx-auto space-y-5 animate-in fade-in duration-200">
        {/* Wizard Header */}
        <div
          className={`p-5 sm:p-6 rounded-3xl border shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
              : 'bg-zinc-900/95 border-zinc-800 text-white'
          }`}
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-500 font-mono text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>OPEN NEW GATE</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Configure & Scan Gate Key</h1>
          </div>

          <button
            type="button"
            onClick={handleCancelWizard}
            className={`px-3.5 py-2 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto ${
              isLight
                ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Gate Keys</span>
          </button>
        </div>

        {/* Stepper Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
          {[
            { step: 1 as const, label: '1. Ascension Area' },
            { step: 2 as const, label: '2. Answer Key' },
            { step: 3 as const, label: '3. Gate Settings' },
            { step: 4 as const, label: '4. Save & Enter' },
          ].map((s) => {
            const active = wizardStep === s.step;
            const done = wizardStep > s.step;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => {
                  if (s.step === 1) setWizardStep(1);
                  if (s.step === 2 && canProceedStep1) setWizardStep(2);
                  if (s.step === 3 && canProceedStep1 && canProceedStep2) setWizardStep(3);
                  if (s.step === 4 && canProceedStep1 && canProceedStep2) setWizardStep(4);
                }}
                className={`p-2.5 rounded-xl border font-bold text-left flex items-center justify-between transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md'
                    : done
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <span className="truncate">{s.label}</span>
                {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Step Content Panel */}
        <div
          className={`p-5 sm:p-7 rounded-3xl border shadow-xl space-y-5 ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
              : 'bg-zinc-900/95 border-zinc-800 text-white'
          }`}
        >
          {/* STEP 1: ASCENSION AREA & TOPICS */}
          {wizardStep === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-extrabold text-base sm:text-lg font-mono">Step 1 — Select Ascension Area &amp; Topics</h2>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Pick one or multiple CELE syllabus topics covered by this Gate quest.
                </p>
              </div>

              {/* Subject Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['MSTE', 'PSAD', 'HPGE'] as AscensionArea[]).map((areaCode) => {
                  const meta = AREA_META[areaCode];
                  const selected = draftSubject === areaCode;
                  const selectedInAreaCount = draftTopics.filter((t) => t.area === areaCode).length;
                  return (
                    <button
                      key={areaCode}
                      type="button"
                      onClick={() => {
                        setDraftSubject(areaCode);
                        setDraftCategoryFilter('ALL');
                        setDraftTopicSearch('');
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-amber-500 bg-amber-500/15 shadow-md'
                          : isLight
                          ? 'bg-white border-[#ded7c8] hover:border-amber-500/50'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono font-black text-base ${meta.colorClass}`}>{meta.code}</span>
                        <div className="flex items-center gap-1.5">
                          {selectedInAreaCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black font-mono text-[10px] font-black tabular-nums">
                              {selectedInAreaCount} picked
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                            {meta.totalTopics} topics
                          </span>
                        </div>
                      </div>
                      <p className={`text-[11px] mt-1 line-clamp-1 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                        {meta.fullName}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Selected Topics Tray */}
              {draftTopics.length > 0 && (
                <div
                  className={`p-3 rounded-2xl border space-y-2 ${
                    isLight ? 'bg-amber-50/70 border-amber-300' : 'bg-amber-500/10 border-amber-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="font-extrabold text-amber-500 uppercase tracking-wider">
                      Linked Topics ({draftTopics.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftTopics([])}
                      className="text-rose-400 hover:text-rose-300 font-bold cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {draftTopics.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleDraftTopic(t)}
                        className={`px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                          isLight
                            ? 'bg-white border-amber-300 text-[#28231d] hover:border-rose-400'
                            : 'bg-zinc-950 border-amber-500/40 text-zinc-100 hover:border-rose-400'
                        }`}
                        title={`Remove ${t.code} — ${t.title}`}
                      >
                        <span className="text-amber-500">{t.code}</span>
                        <span className="truncate max-w-[180px]">{t.title}</span>
                        <X className="w-3 h-3 text-zinc-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Category + Search Filter */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                <select
                  value={draftCategoryFilter}
                  onChange={(e) => setDraftCategoryFilter(e.target.value)}
                  className={`p-3 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
                  }`}
                >
                  <option value="ALL">All {draftSubject} Categories ({subjectTopics.length})</option>
                  {subjectCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <input
                    type="text"
                    value={draftTopicSearch}
                    onChange={(e) => setDraftTopicSearch(e.target.value)}
                    placeholder="Search topic code or keyword..."
                    className={`w-full p-3 pl-9 rounded-xl border focus:outline-none focus:border-amber-500 ${
                      isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
                    }`}
                  />
                  <Search className="w-4 h-4 absolute left-3 top-3.5 text-zinc-500 pointer-events-none" />
                </div>
              </div>

              {/* Topic List (Multi-Select Toggle) */}
              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {filteredTopics.map((topic) => {
                  const isPicked = draftTopics.some((t) => t.id === topic.id);
                  const claim = ascensionState.topicClaims[topic.id];
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggleDraftTopic(topic)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isPicked
                          ? 'bg-amber-500/15 border-amber-500 shadow-sm'
                          : isLight
                          ? 'bg-white border-[#ded7c8] hover:border-amber-400'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${subjectBadgeClass(topic.area)}`}>
                            {topic.code}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-500 uppercase">
                            {topic.subjectArea}
                          </span>
                          {claim && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                              +{claim.rpAwarded} RP
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm mt-1 truncate">{topic.title}</div>
                      </div>
                      <div className="shrink-0">
                        {isPicked ? (
                          <CheckCircle2 className="w-5 h-5 text-amber-500" />
                        ) : (
                          <span className="text-xs font-mono text-zinc-500">+ Add</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <span className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {draftTopics.length === 0
                    ? 'Select at least 1 topic to proceed'
                    : `${draftTopics.length} topic${draftTopics.length > 1 ? 's' : ''} linked`}
                </span>
                <button
                  type="button"
                  disabled={!canProceedStep1}
                  onClick={() => setWizardStep(2)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-extrabold font-mono text-xs flex items-center gap-2 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next: Answer Key</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: ANSWER KEY UPLOAD & SETUP (PDF / JSON / TXT / IMAGE OR MANUAL) */}
          {wizardStep === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-extrabold text-base sm:text-lg font-mono">Step 2 — Upload Answer Key &amp; Setup</h2>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Upload an Answer Key file in <strong>PDF, JSON, TXT, or Image</strong> format to auto-fill items, paste raw key text, or tap bubbles manually. No exam PDF files are hosted — your Gate Keys sync cleanly across all devices.
                </p>
              </div>

              {/* Answer Key File Dropzone */}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingKeyFile(true);
                }}
                onDragLeave={() => setIsDraggingKeyFile(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingKeyFile(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleWizardAnswerKeyUpload(file);
                }}
                className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center space-y-2 ${
                  isDraggingKeyFile
                    ? 'border-amber-500 bg-amber-500/15'
                    : uploadedKeyFileName
                    ? 'border-emerald-500/50 bg-emerald-500/5'
                    : isLight
                    ? 'border-[#ded7c8] bg-white hover:border-amber-500'
                    : 'border-zinc-700 bg-zinc-950 hover:border-amber-500/60'
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,application/pdf,.json,application/json,.txt,.csv,.tsv,.md,text/plain,text/csv,.png,.jpg,.jpeg,.webp,image/*"
                  className="hidden"
                  disabled={isScanningKeyFile}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.currentTarget.value = '';
                    if (file) handleWizardAnswerKeyUpload(file);
                  }}
                />
                {isScanningKeyFile ? (
                  <>
                    <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                    <p className="font-mono text-xs font-bold text-amber-500">
                      Reading Answer Key (in-memory only)...
                    </p>
                  </>
                ) : uploadedKeyFileName ? (
                  <>
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                    <p className="font-mono text-sm font-bold">{uploadedKeyFileName}</p>
                    <p className="font-mono text-[11px] text-zinc-400">
                      {wizardAnswerKeyCount} keys loaded &bull; Click or drop to replace
                    </p>
                  </>
                ) : (
                  <>
                    <FileUp className="w-8 h-8 text-amber-500" />
                    <p className="font-mono text-sm font-bold">Drop Answer Key here or click to browse</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      Accepts PDF (.pdf), JSON (.json), Text (.txt/.csv), or Image (.png/.jpg) &bull; Optional if entering keys manually
                    </p>
                  </>
                )}
              </label>

              {keyScanError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 font-mono text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{keyScanError}</span>
                </div>
              )}

              {keyScanSummaryText && (
                <div className="p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/35 text-emerald-400 font-mono text-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{keyScanSummaryText}</span>
                </div>
              )}

              {/* Gate Title, Item Count & Answer Key Editor (Always available) */}
              <div className="space-y-4 pt-2 border-t border-zinc-800/40">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className={`block text-[11px] font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      QUEST / GATE NAME (MANUAL &amp; REQUIRED)
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Enter custom Quest / Gate Name..."
                      className={`w-full p-3 rounded-xl border font-bold text-sm focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    />
                    {!draftTitle.trim() && (
                      <p className="text-[11px] font-mono text-amber-500">
                        Enter a custom name for this quest before continuing.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className={`block text-[11px] font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      TOTAL QUEST ITEMS (1–250)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={250}
                      value={draftTotalItems}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) {
                          const clamped = Math.max(1, Math.min(250, v));
                          setDraftTotalItems(clamped);
                          setDraftSessionItems((prev) => Math.max(1, Math.min(clamped, prev || clamped)));
                        }
                      }}
                      className={`w-full p-3 rounded-xl border font-mono font-black text-sm tabular-nums focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-amber-400'
                      }`}
                    />
                  </div>
                </div>

                {/* Editable Answer Key Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider">
                      Answer Key Editor ({wizardAnswerKeyCount} / {draftTotalItems} Set)
                    </h3>
                    <p className={`text-[11px] ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      Click letters to set or fix answers, paste text, or upload a key file (.pdf / .json / .txt / image).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <label
                      className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isLight
                          ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                          : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                      }`}
                    >
                      <input
                        type="file"
                        accept=".pdf,application/pdf,.json,application/json,.txt,.csv,.tsv,.md,text/plain,text/csv,.png,.jpg,.jpeg,.webp,image/*"
                        className="hidden"
                        disabled={isScanningKeyFile}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.currentTarget.value = '';
                          if (file) handleWizardAnswerKeyUpload(file);
                        }}
                      />
                      {isScanningKeyFile ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileUp className="w-3.5 h-3.5" />
                      )}
                      <span>{isScanningKeyFile ? 'Scanning...' : 'Upload Key File'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowRawKeyPaste((p) => !p)}
                      className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 cursor-pointer ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d]'
                          : 'bg-zinc-950 border-zinc-700 text-amber-400'
                      }`}
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      <span>Paste Key Text</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftAnswerKey({});
                        setUploadedKeyFileName('');
                        setKeyScanSummaryText('');
                        setKeyScanError(null);
                      }}
                      className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1 cursor-pointer ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-rose-600'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-rose-400'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Clear Keys</span>
                    </button>
                  </div>
                </div>

                {showRawKeyPaste && (
                  <div className="p-3 rounded-2xl border border-amber-500/35 bg-amber-500/5 space-y-2">
                    <textarea
                      rows={3}
                      value={rawKeyPasteInput}
                      onChange={(e) => setRawKeyPasteInput(e.target.value)}
                      placeholder={'Paste raw text (e.g. 1. A  2. B  3) C  4 - D ...)'}
                      className={`w-full p-2.5 rounded-xl border font-mono text-xs focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    />
                    <div className="flex justify-end gap-2 font-mono text-xs">
                      <button
                        type="button"
                        onClick={handleApplyPastedRawKeys}
                        className="px-4 py-1.5 rounded-lg bg-amber-500 text-black font-extrabold cursor-pointer"
                      >
                        Parse & Apply
                      </button>
                    </div>
                  </div>
                )}

                {/* Editable Answer Key Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                  {Array.from({ length: draftTotalItems }, (_, idx) => idx + 1).map((itemNum) => {
                    const val = draftAnswerKey[itemNum];
                    return (
                      <div
                        key={itemNum}
                        className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                          val
                            ? 'border-emerald-500/40 bg-emerald-500/10'
                            : isLight
                            ? 'bg-white border-[#ded7c8]'
                            : 'bg-zinc-950 border-zinc-800'
                        }`}
                      >
                        <span className="font-mono text-xs font-extrabold w-7 text-center tabular-nums">
                          #{itemNum}
                        </span>
                        <div className="flex items-center gap-1">
                          {wizardChoicesList.map((letter) => (
                            <button
                              key={letter}
                              type="button"
                              onClick={() => handleEditAnswerKeyBubble(itemNum, letter)}
                              className={`w-6 h-6 rounded-full font-mono text-[10px] font-black transition-colors cursor-pointer ${
                                val === letter
                                  ? 'bg-emerald-500 text-black'
                                  : isLight
                                  ? 'bg-[#f5f0e6] text-[#6e6558] hover:border hover:border-emerald-500'
                                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
                              }`}
                            >
                              {letter}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className={`px-4 py-2.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={!canProceedStep2 || isScanningKeyFile}
                  onClick={() => setWizardStep(3)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-extrabold font-mono text-xs flex items-center gap-2 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>Next: Gate Settings</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: GATE SETTINGS */}
          {wizardStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-extrabold text-base sm:text-lg font-mono">Step 3 — Gate Examination Settings</h2>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Configure bubble choices, Gate Timer countdown duration, and feedback mode.
                </p>
              </div>

              {/* Number of Choices */}
              <div className="space-y-2">
                <label className="block text-xs font-mono font-bold opacity-80">NUMBER OF CHOICES</label>
                <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                  {[
                    { val: 4 as const, label: '4 Choices (A–D)', desc: 'Standard PRC CELE sheet' },
                    { val: 5 as const, label: '5 Choices (A–E)', desc: 'Extended multiple choice' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setDraftNumChoices(opt.val)}
                      className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                        draftNumChoices === opt.val
                          ? 'border-amber-500 bg-amber-500/15 shadow-md'
                          : isLight
                          ? 'bg-white border-[#ded7c8]'
                          : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      <div className="font-extrabold text-sm">{opt.label}</div>
                      <div className="text-[11px] opacity-70 mt-0.5">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Items to Answer This Session */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-mono font-bold opacity-80">
                    ITEMS TO ANSWER THIS SESSION (OF {draftTotalItems} TOTAL)
                  </label>
                  <span className="font-mono text-xs font-black text-amber-500 tabular-nums">
                    {draftSessionItems} / {draftTotalItems}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  {[10, 20, 30, 40, 50]
                    .filter((preset) => preset < draftTotalItems)
                    .map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDraftSessionItems(preset)}
                        className={`px-3 py-2 rounded-xl border font-extrabold cursor-pointer tabular-nums ${
                          draftSessionItems === preset
                            ? 'bg-amber-500 text-black border-amber-400'
                            : isLight
                            ? 'bg-white border-[#ded7c8] text-[#28231d]'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        {preset} items
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => setDraftSessionItems(draftTotalItems)}
                    className={`px-3 py-2 rounded-xl border font-extrabold cursor-pointer tabular-nums ${
                      draftSessionItems === draftTotalItems
                        ? 'bg-amber-500 text-black border-amber-400'
                        : isLight
                        ? 'bg-white border-[#ded7c8] text-[#28231d]'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    All ({draftTotalItems})
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={draftTotalItems}
                    value={draftSessionItems}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!isNaN(v)) {
                        setDraftSessionItems(Math.max(1, Math.min(draftTotalItems, v)));
                      }
                    }}
                    className={`w-24 p-2 rounded-xl border font-black tabular-nums focus:outline-none focus:border-amber-500 ${
                      isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-amber-400'
                    }`}
                  />
                </div>
                <p className={`text-[11px] font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {draftSessionItems < draftTotalItems
                    ? `You will tackle ${draftSessionItems} items first, and can continue the remaining ${
                        draftTotalItems - draftSessionItems
                      } items next time. Score logs to Gradebook once all ${draftTotalItems} items are finished.`
                    : `Full ${draftTotalItems}-item run. You can still save progress mid-way and finish remaining items later.`}
                </p>
              </div>

              {/* Time Limit */}
              <div className="space-y-2">
                <label className="block text-xs font-mono font-bold opacity-80">TIME LIMIT</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono text-xs">
                  {TIME_LIMIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraftTimePreset(opt.id)}
                      className={`py-3 px-3 rounded-xl border font-extrabold transition-all cursor-pointer ${
                        draftTimePreset === opt.id
                          ? 'bg-amber-500 text-black border-amber-400'
                          : isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d]'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {draftTimePreset === 'custom' && (
                  <div className="flex items-center gap-2 pt-1 font-mono text-xs">
                    <input
                      type="number"
                      min={1}
                      max={600}
                      value={draftCustomMinutes}
                      onChange={(e) => setDraftCustomMinutes(e.target.value)}
                      className={`w-28 p-2.5 rounded-xl border font-bold tabular-nums focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    />
                    <span className="opacity-70">minutes (1 – 600)</span>
                  </div>
                )}
              </div>

              {/* Feedback Mode */}
              <div className="space-y-2">
                <label className="block text-xs font-mono font-bold opacity-80">FEEDBACK MODE</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
                  <button
                    type="button"
                    onClick={() => setDraftMode('practice')}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      draftMode === 'practice'
                        ? 'border-emerald-500 bg-emerald-500/15 shadow-md'
                        : isLight
                        ? 'bg-white border-[#ded7c8]'
                        : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-emerald-400">Practice Raid</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                        IMMEDIATE FEEDBACK
                      </span>
                    </div>
                    <p className="text-xs opacity-75 mt-1.5 font-sans">
                      Clicking a bubble instantly reveals green if correct, or red + shows the correct letter if wrong.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDraftMode('red')}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      draftMode === 'red'
                        ? 'border-rose-500 bg-rose-500/15 shadow-md'
                        : isLight
                        ? 'bg-white border-[#ded7c8]'
                        : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm text-rose-400">Red Gate</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                        EXAM MODE
                      </span>
                    </div>
                    <p className="text-xs opacity-75 mt-1.5 font-sans">
                      Hides correctness until final &ldquo;Clear Gate&rdquo; submission and allows flagging items for review.
                    </p>
                  </button>
                </div>

                {renderQualificationPreview(draftTopics.map((t) => t.id), draftTotalItems, draftMode)}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className={`px-4 py-2.5 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-extrabold font-mono text-xs flex items-center gap-2 cursor-pointer"
                >
                  <span>Next: Review & Save</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: SAVE TO GATE KEYS & ENTER GATE */}
          {wizardStep === 4 && draftTopics.length > 0 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-extrabold text-base sm:text-lg font-mono">Step 4 — Confirm Gate Key &amp; Enter</h2>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {isGoogleSignedIn
                    ? 'Quest name, linked topics, Answer Keys, and progress save directly to your Google account across all devices.'
                    : 'Quest metadata and Answer Keys save locally on this device (sign in with Google to sync quests across devices).'}
                </p>
              </div>

              <div
                className={`p-4 sm:p-5 rounded-2xl border space-y-3 font-mono text-xs ${
                  isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800/40">
                  <span className="font-extrabold text-base">{draftTitle}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 font-bold text-[10px]">
                    {isGoogleSignedIn ? 'Cloud Synced Across Devices' : 'Ready on This Device'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="opacity-60 block text-[10px]">
                      ASCENSION TOPIC{draftTopics.length > 1 ? `S (${draftTopics.length})` : ''}
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {draftTopics.map((t) => (
                        <span
                          key={t.id}
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold ${subjectBadgeClass(t.area)}`}
                        >
                          {t.code} ({t.title})
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">SCANTRON FORMAT &amp; SESSION TARGET</span>
                    <span className="font-bold tabular-nums">
                      {draftSessionItems} of {draftTotalItems} Items &bull; {draftNumChoices} Choices ({draftNumChoices === 5 ? 'A–E' : 'A–D'})
                    </span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">TIME LIMIT & MODE</span>
                    <span className="font-bold">
                      {wizardMinutes} mins &bull; {draftMode === 'practice' ? 'Practice Raid (Immediate)' : 'Red Gate (Exam Mode)'}
                    </span>
                  </div>
                  <div>
                    <span className="opacity-60 block text-[10px]">ANSWER KEY COVERAGE</span>
                    <span className="font-bold tabular-nums">
                      {wizardAnswerKeyCount} / {draftTotalItems} keys saved
                    </span>
                  </div>
                </div>
              </div>

              {renderQualificationPreview(draftTopics.map((t) => t.id), draftTotalItems, draftMode)}

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className={`w-full sm:w-auto px-4 py-3 rounded-xl border font-mono text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleSaveWizardGateOnly}
                    className={`w-full sm:w-auto px-5 py-3 rounded-xl border font-mono text-xs font-extrabold cursor-pointer ${
                      isLight
                        ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-500'
                        : 'bg-zinc-950 border-zinc-700 text-zinc-200 hover:border-amber-500'
                    }`}
                  >
                    Save to Gate Keys Only
                  </button>

                  <button
                    type="button"
                    disabled={isLaunchingExam}
                    onClick={handleSaveAndEnterWizardGate}
                    className={`w-full sm:w-auto px-6 py-3 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      draftMode === 'red'
                        ? isLight
                          ? 'bg-rose-600 hover:bg-rose-700 text-[#fdfbf7] shadow-md shadow-rose-600/20'
                          : 'bg-gradient-to-r from-rose-500 via-rose-400 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-rose-500/25'
                        : isLight
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-[#fdfbf7] shadow-md shadow-emerald-600/20'
                        : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-emerald-500/25'
                    }`}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Enter Gate</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER VIEW B2: MONARCH'S DOMAIN SETUP (ASSESSMENT / EVALUATION / PREBOARDS)
  // ============================================================================
  const resolveMonarchMinutes = (): number => {
    if (monarchTimePreset === 'custom') {
      const parsed = parseInt(monarchCustomMinutes, 10);
      return Number.isFinite(parsed) ? Math.max(1, Math.min(600, parsed)) : 90;
    }
    return MONARCH_TIME_PRESETS.find((opt) => opt.id === monarchTimePreset)?.minutes || 60;
  };

  const handleOpenMonarchSetup = () => {
    if (activeGateExam) {
      showToast('⚔️ Finish or exit your active Gate exam before entering Monarch\'s Domain.');
      return;
    }
    if (activeMonarchDomain) {
      setSubView('monarch-arena');
      return;
    }
    setMonarchTitle('');
    setSubView('monarch-setup');
  };

  const handleStartMonarchSession = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = monarchTitle.trim();
    if (!trimmed) {
      showToast('Enter the assessment or exam name before proceeding.');
      return;
    }
    const mins = resolveMonarchMinutes();
    const ok = startMonarchDomain({
      title: trimmed,
      examType: monarchExamType,
      area: monarchArea,
      timeMinutes: mins,
    });
    if (ok) {
      setSubView('monarch-arena');
    }
  };

  if (subView === 'monarch-setup') {
    const selectedMinutes = resolveMonarchMinutes();
    const maxPotentialRp = monarchExamType === 'Preboards Exam' ? 80 : 50;

    return (
      <div className="max-w-3xl mx-auto space-y-5 animate-in fade-in duration-200">
        <div
          className={`p-5 sm:p-6 rounded-3xl border shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isLight
              ? 'bg-gradient-to-br from-[#f8f5ff] to-[#fdfbf7] border-violet-300 text-[#28231d]'
              : 'bg-gradient-to-br from-[#171229] via-zinc-900 to-zinc-950 border-violet-500/35 text-white'
          }`}
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-violet-400 font-mono text-[11px] font-bold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              <span>Special Gate &middot; Monarch&apos;s Domain</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Configure Timed Assessment</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSubView('monarch-history')}
              className={`px-3.5 py-2 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isLight
                  ? 'bg-white border-violet-300 text-violet-700 hover:bg-violet-50'
                  : 'bg-zinc-950 border-violet-500/40 text-violet-300 hover:bg-violet-500/15'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>History &amp; Trends</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('library')}
              className={`px-3.5 py-2 rounded-xl border font-mono text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Gate Vault</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleStartMonarchSession}
          className={`p-5 sm:p-7 rounded-3xl border shadow-xl space-y-6 ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
              : 'bg-zinc-900/95 border-zinc-800 text-white'
          }`}
        >
          {/* Assessment Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-mono font-bold uppercase opacity-80">
              Name of Assessment / Exam
            </label>
            <input
              type="text"
              value={monarchTitle}
              onChange={(e) => setMonarchTitle(e.target.value)}
              placeholder="e.g. RI Preboards 1 — Structural Design, Evaluation Quiz #4..."
              maxLength={120}
              autoFocus
              className={`w-full p-3.5 rounded-xl border font-mono text-sm focus:outline-none focus:border-violet-500 ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600'
              }`}
            />
          </div>

          {/* Exam Category */}
          <div className="space-y-2">
            <label className="block text-xs font-mono font-bold uppercase opacity-80">
              Assessment Category
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-xs">
              {(
                [
                  {
                    value: 'Evaluation Exam' as MonarchDomainExamType,
                    title: 'Evaluation Exam',
                    rp: 'Up to 50 Ascension RP',
                  },
                  {
                    value: 'Preboards Exam' as MonarchDomainExamType,
                    title: 'Preboards Exam',
                    rp: 'Up to 80 Ascension RP',
                  },
                  {
                    value: 'Assessment' as MonarchDomainExamType,
                    title: 'Assessment',
                    rp: 'Up to 50 Ascension RP',
                  },
                ] as const
              ).map((opt) => {
                const active = monarchExamType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMonarchExamType(opt.value)}
                    className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-violet-500 bg-violet-500/15'
                        : isLight
                        ? 'bg-white border-[#ded7c8] hover:border-violet-400'
                        : 'bg-zinc-950 border-zinc-800 hover:border-violet-500/50'
                    }`}
                  >
                    <div className={`font-extrabold text-sm ${active ? 'text-violet-400' : ''}`}>
                      {opt.title}
                    </div>
                    <div className="text-[11px] opacity-70 mt-0.5 tabular-nums">{opt.rp}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject Area */}
          <div className="space-y-2">
            <label className="block text-xs font-mono font-bold uppercase opacity-80">
              Subject Area
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 font-mono text-xs">
              {(['PSAD', 'HPGE', 'MSTE', 'All 3 Areas', 'Board Exam GWA'] as MonarchDomainArea[]).map((a) => {
                const active = monarchArea === a;
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setMonarchArea(a)}
                    className={`py-3 px-3 rounded-xl border font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? isLight
                          ? 'bg-violet-600 text-[#fdfbf7] border-violet-700'
                          : 'bg-violet-500 text-white border-violet-400'
                        : isLight
                        ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-violet-400'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-violet-500/50'
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Limit */}
          <div className="space-y-2">
            <label className="block text-xs font-mono font-bold uppercase opacity-80">
              Set Time Limit
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 font-mono text-xs">
              {MONARCH_TIME_PRESETS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMonarchTimePreset(opt.id)}
                  className={`py-2.5 px-2 rounded-xl border font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    monarchTimePreset === opt.id
                      ? isLight
                        ? 'bg-violet-600 text-[#fdfbf7] border-violet-700'
                        : 'bg-violet-500 text-white border-violet-400'
                      : isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {monarchTimePreset === 'custom' && (
              <div className="flex items-center gap-2 pt-1 font-mono text-xs">
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={monarchCustomMinutes}
                  onChange={(e) => setMonarchCustomMinutes(e.target.value)}
                  className={`w-28 p-2.5 rounded-xl border font-bold tabular-nums focus:outline-none focus:border-violet-500 ${
                    isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                  }`}
                />
                <span className="opacity-70">minutes (1 &ndash; 600)</span>
              </div>
            )}
          </div>

          {/* Fair RP Info */}
          <div
            className={`p-4 rounded-2xl border font-mono text-xs space-y-1 ${
              isLight
                ? 'bg-violet-50/70 border-violet-200 text-violet-950'
                : 'bg-violet-500/10 border-violet-500/30 text-violet-200'
            }`}
          >
            <div className="font-extrabold flex items-center gap-1.5 text-violet-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ascension Reward Preview</span>
            </div>
            <p className="font-sans text-xs opacity-85 leading-relaxed">
              When the {selectedMinutes}-minute timer finishes or you click Complete, you will enter your score to log the record in Gradebook and earn up to <strong>{maxPotentialRp} RP</strong> (with a passing bonus at &ge;70%).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setSubView('library')}
              className={`w-full sm:w-auto px-5 py-3 rounded-xl border font-mono text-xs font-bold cursor-pointer ${
                isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!monarchTitle.trim()}
              className={`w-full sm:w-auto px-6 py-3 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${
                monarchTitle.trim()
                  ? isLight
                    ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-violet-600/20 cursor-pointer'
                    : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-violet-500/25 cursor-pointer'
                  : 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-60'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Proceed &amp; Start Timer</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // RENDER VIEW B3: MONARCH'S DOMAIN ACTIVE TIMED ARENA (SOLO LEVELING SYSTEM)
  // ============================================================================
  if (subView === 'monarch-arena' && activeMonarchDomain) {
    return (
      <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-200">
        <MonarchSystemTimer
          session={activeMonarchDomain}
          isLight={isLight}
          reducedMotion={Boolean(soundSettings?.reducedMotion)}
          hunterRankLabel={ascensionMetrics?.effectiveRank?.shortLabel}
          onTogglePause={togglePauseMonarchDomain}
          onCompleteAndEnterScore={completeMonarchDomainTimer}
          onMinimizeToVault={() => setSubView('library')}
          onRequestExit={() => setShowExitMonarchModal(true)}
        />

        <MonarchManaBar
          session={activeMonarchDomain}
          ascensionMetrics={ascensionMetrics}
          isLight={isLight}
          reducedMotion={Boolean(soundSettings?.reducedMotion)}
        />

        {/* Exit Monarch's Domain Modal */}
        {showExitMonarchModal &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              style={{ zIndex: 99999 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div className="fixed inset-0" onClick={() => setShowExitMonarchModal(false)} />
              <SwipeableModalCard
                onClose={() => setShowExitMonarchModal(false)}
                isLight={isLight}
                className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-4 z-10 ${
                  isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-violet-500/20 text-violet-400 border border-violet-500/35 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base font-mono">Leave Monarch&apos;s Domain?</h3>
                    <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      Completed? Enter your score to claim Ascension RP, or discard this sitting.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitMonarchModal(false);
                      completeMonarchDomainTimer();
                    }}
                    className={`w-full py-2.5 rounded-xl font-extrabold cursor-pointer transition-colors ${
                      isLight
                        ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7]'
                        : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white'
                    }`}
                  >
                    Complete Assessment &amp; Enter Score
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitMonarchModal(false);
                      setSubView('library');
                    }}
                    className={`w-full py-2.5 rounded-xl border font-bold cursor-pointer ${
                      isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-200'
                    }`}
                  >
                    Keep Running in Background
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitMonarchModal(false);
                      exitMonarchDomainWithoutScore();
                      setSubView('library');
                    }}
                    className={`w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 font-extrabold cursor-pointer ${
                      isLight ? 'text-[#fdfbf7]' : 'text-white'
                    }`}
                  >
                    Discard Sitting (Exit Without Score)
                  </button>
                </div>
              </SwipeableModalCard>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // ============================================================================
  // RENDER VIEW B4: MONARCH'S DOMAIN HISTORY & LAST-5 TRENDS CHART
  // ============================================================================
  if (subView === 'monarch-history') {
    return (
      <MonarchDomainHistoryView
        examScores={examScores}
        ascensionState={ascensionState}
        isLight={isLight}
        onBackToVault={() => setSubView('library')}
        onStartNewDomain={handleOpenMonarchSetup}
        hasActiveMonarchDomain={Boolean(activeMonarchDomain)}
        onOpenActiveArena={() => setSubView('monarch-arena')}
      />
    );
  }

  // ============================================================================
  // RENDER VIEW C: "GATE KEYS" SAVED EXAM BANK LIBRARY
  // ============================================================================
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner + Decoupled Timer Metrics */}
      <div
        className={`p-5 sm:p-7 rounded-3xl border shadow-2xl relative overflow-hidden ${
          isLight
            ? 'bg-gradient-to-br from-[#fdfbf7] via-[#f7f2e7] to-[#efe7d6] border-[#ded7c8] text-[#28231d]'
            : 'bg-gradient-to-br from-zinc-900 via-[#121216] to-zinc-950 border-zinc-800 text-white'
        }`}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-500 font-mono text-xs font-bold">
                <KeyRound className="w-3.5 h-3.5" />
                <span>ASCENSION GATE VAULT</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 font-mono text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{ascensionMetrics.gateVerifiedCount} Topics Gate-Verified</span>
              </span>
              {isGoogleSignedIn ? (
                <button
                  type="button"
                  onClick={() => syncNowWithFirestore(false)}
                  disabled={isCloudSyncing}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-[11px] font-bold cursor-pointer transition-colors ${
                    syncStatus === 'offline' || offlineQueueCount > 0
                      ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                      : 'bg-sky-500/15 border-sky-500/35 text-sky-400 hover:bg-sky-500/25'
                  }`}
                  title="Quests, answer keys, scores, and progress sync cleanly with your Google account."
                >
                  {isCloudSyncing ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : syncStatus === 'offline' || offlineQueueCount > 0 ? (
                    <CloudOff className="w-3 h-3" />
                  ) : (
                    <Cloud className="w-3 h-3" />
                  )}
                  <span>
                    {isCloudSyncing
                      ? 'Syncing Quests...'
                      : offlineQueueCount > 0
                      ? `Quests Queued (${offlineQueueCount})`
                      : 'Quests Saved in Google Account'}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-500/15 border border-zinc-500/30 text-zinc-400 font-mono text-[11px] font-bold">
                  <CloudOff className="w-3 h-3" />
                  <span>Device Only (Sign in to Sync Quests)</span>
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Gate Keys &amp; Digital Scantron Raids</h1>
            <p className={`text-xs sm:text-sm ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              Upload answer keys in PDF, JSON, TXT, or Image format and test with the synced digital Scantron. Your quests, topics, answer keys, scores, and checkpoints sync automatically across all devices.
            </p>
          </div>

          {/* Decoupled Timers Strip + New Gate CTA */}
          <div className="flex flex-wrap items-stretch sm:items-center gap-3">
            <div
              className={`px-4 py-2.5 rounded-2xl border font-mono ${
                isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950/90 border-amber-500/30'
              }`}
            >
              <div className="text-[10px] uppercase font-bold opacity-70 flex items-center gap-1">
                <Shield className="w-3 h-3 text-amber-500" />
                <span>Gate Timer</span>
              </div>
              <div className="text-base sm:text-lg font-black text-amber-500 tabular-nums">
                {formatElapsedTimer(gateTimerSeconds)}
              </div>
            </div>

            <div
              className={`px-4 py-2.5 rounded-2xl border font-mono ${
                isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950/90 border-zinc-800'
              }`}
            >
              <div className="text-[10px] uppercase font-bold opacity-70 flex items-center gap-1">
                <Clock className="w-3 h-3 text-sky-400" />
                <span>General Study</span>
              </div>
              <div className="text-base sm:text-lg font-black text-sky-400 tabular-nums">
                {formatElapsedTimer(generalStudySeconds)}
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenMonarchSetup}
              className={`px-4 py-3 rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap shrink-0 transition-all ${
                isLight
                  ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
                  : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25'
              }`}
            >
              <Crown className="w-4 h-4" />
              <span>{activeMonarchDomain ? 'Resume Domain' : "Monarch's Domain"}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenNewGateWizard}
              className={`px-5 py-3 rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 whitespace-nowrap shrink-0 transition-all ${
                isLight
                  ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-md shadow-amber-500/20'
                  : 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-black shadow-lg shadow-amber-500/20'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Open New Gate</span>
            </button>
          </div>
        </div>
      </div>

      {/* Special Gate: Monarch's Domain Timed Assessment Banner */}
      <div
        className={`p-5 sm:p-6 rounded-3xl border shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          isLight
            ? 'bg-gradient-to-br from-[#f6f2ff] via-[#fdfbf7] to-[#efeaff] border-violet-300 text-[#28231d]'
            : 'bg-gradient-to-br from-[#161126] via-[#111118] to-zinc-950 border-violet-500/35 text-white'
        }`}
      >
        <div className="space-y-1.5 min-w-0 max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-wider text-violet-400">
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>Special Gate &middot; Evaluation, Preboards &amp; Assessment Timer</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black tracking-tight">Monarch&apos;s Domain</h2>
          <p className={`text-xs sm:text-sm ${isLight ? 'text-[#5b5347]' : 'text-zinc-400'}`}>
            Name your assessment, set your countdown timer, and enter your score upon completion to record Gradebook results and claim Ascension RP.
          </p>
          <div className={`text-xs font-mono tabular-nums pt-0.5 ${isLight ? 'text-[#5b5347]' : 'text-zinc-300'}`}>
            <span className="font-bold text-violet-400">{ascensionMetrics.monarchDomainCount} Domain Clears</span>
            {' '}&middot;{' '}
            <span>{ascensionMetrics.assessmentCount} Scored Exams</span>
            {' '}&middot;{' '}
            <span className="font-bold text-amber-500">+{ascensionMetrics.assessmentRp.toLocaleString()} Exam RP</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSubView('monarch-history')}
            className={`px-4 py-3 rounded-2xl border font-mono text-xs font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              isLight
                ? 'bg-white border-violet-300 text-violet-800 hover:bg-violet-50'
                : 'bg-zinc-950/90 border-violet-500/40 text-violet-300 hover:border-violet-400 hover:bg-violet-500/15'
            }`}
          >
            <TrendingUp className="w-4 h-4 shrink-0" />
            <span>History &amp; Trends</span>
          </button>

          {activeMonarchDomain ? (
            <div
              className={`relative overflow-hidden px-4 py-2.5 rounded-2xl border font-mono flex items-center justify-between gap-3 transition-colors duration-500 ${
                !activeMonarchDomain.isCompletedAwaitingScore &&
                activeMonarchDomain.remainingSeconds > 0 &&
                activeMonarchDomain.remainingSeconds < 120
                  ? isLight
                    ? 'bg-rose-50 border-rose-400'
                    : 'bg-rose-950/40 border-rose-500/60'
                  : isLight
                  ? 'bg-white border-violet-300'
                  : 'bg-zinc-950/90 border-violet-500/40'
              }`}
            >
              <div className="min-w-0">
                <div
                  className={`text-[10px] uppercase font-bold truncate max-w-[180px] ${
                    !activeMonarchDomain.isCompletedAwaitingScore &&
                    activeMonarchDomain.remainingSeconds > 0 &&
                    activeMonarchDomain.remainingSeconds < 120
                      ? 'text-rose-400'
                      : 'text-violet-400'
                  }`}
                >
                  {activeMonarchDomain.title}
                </div>
                <div
                  className={`text-base font-black tabular-nums ${
                    !activeMonarchDomain.isCompletedAwaitingScore &&
                    activeMonarchDomain.remainingSeconds > 0 &&
                    activeMonarchDomain.remainingSeconds < 120
                      ? 'text-rose-500'
                      : ''
                  }`}
                >
                  {activeMonarchDomain.isCompletedAwaitingScore
                    ? 'TIME COMPLETE'
                    : formatClockDigital(activeMonarchDomain.remainingSeconds)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (activeMonarchDomain.isCompletedAwaitingScore) {
                    window.dispatchEvent(new CustomEvent('cele_open_monarch_overlay'));
                  } else {
                    setSubView('monarch-arena');
                  }
                }}
                className={`px-4 py-2 rounded-xl font-black text-xs cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                  activeMonarchDomain.isCompletedAwaitingScore
                    ? isLight
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-[#fdfbf7]'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950'
                    : !activeMonarchDomain.isCompletedAwaitingScore &&
                      activeMonarchDomain.remainingSeconds > 0 &&
                      activeMonarchDomain.remainingSeconds < 120
                    ? isLight
                      ? 'bg-rose-600 hover:bg-rose-700 text-[#fdfbf7]'
                      : 'bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950'
                    : activeMonarchDomain.isPaused
                    ? 'bg-amber-400 hover:bg-amber-300 text-black'
                    : isLight
                    ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7]'
                    : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white'
                }`}
              >
                {activeMonarchDomain.isCompletedAwaitingScore ? 'Enter Score' : 'Open Arena'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleOpenMonarchSetup}
              className={`px-5 py-3 rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-all ${
                isLight
                  ? 'bg-violet-600 hover:bg-violet-700 text-[#fdfbf7] shadow-md shadow-violet-600/20'
                  : 'bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 hover:from-violet-400 hover:to-cyan-300 text-white shadow-lg shadow-violet-500/25'
              }`}
            >
              <Timer className="w-4 h-4" />
              <span>Enter Monarch&apos;s Domain</span>
            </button>
          )}
        </div>
      </div>

      {/* Library Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          {(['ALL', 'MSTE', 'PSAD', 'HPGE'] as const).map((subj) => {
            const count =
              subj === 'ALL' ? gates.length : gates.filter((g) => gateMatchesArea(g, subj)).length;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setLibrarySubjectFilter(subj)}
                className={`px-3 py-1.5 rounded-xl border font-bold transition-colors cursor-pointer tabular-nums ${
                  librarySubjectFilter === subj
                    ? 'bg-amber-500 text-black border-amber-400'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {subj} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-72">
          <input
            type="text"
            value={librarySearch}
            onChange={(e) => setLibrarySearch(e.target.value)}
            placeholder="Search Gate Key or Ascension topic..."
            className={`w-full p-2.5 pl-9 rounded-xl border font-mono text-xs focus:outline-none focus:border-amber-500 ${
              isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          />
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-500 pointer-events-none" />
        </div>
      </div>

      {/* Saved Gate Keys Grid */}
      {filteredLibraryGates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLibraryGates.map((gate) => {
            const gateTopics = getGateTopics(gate);
            const savedAnsweredCount = gate.savedProgress
              ? Object.keys(gate.savedProgress.userAnswers || {}).length
              : 0;
            const hasSavedProgress = savedAnsweredCount > 0 && savedAnsweredCount < gate.totalItems;
            const remainingCount = Math.max(0, gate.totalItems - savedAnsweredCount);

            return (
              <div
                key={gate.id}
                className={`p-5 rounded-3xl border shadow-xl flex flex-col justify-between gap-4 transition-all ${
                  isLight
                    ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-900/95 border-zinc-800 text-white hover:border-amber-500/40'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badges Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {gateTopics.slice(0, 2).map((t) => {
                        const area = ASCENSION_TOPIC_MAP[t.topicId]?.area || gate.subject;
                        return (
                          <span
                            key={t.topicId}
                            className={`px-2 py-0.5 rounded-lg border font-mono text-[10px] font-extrabold ${subjectBadgeClass(area)}`}
                          >
                            {t.code}
                          </span>
                        );
                      })}
                      {gateTopics.length > 2 && (
                        <span className="px-2 py-0.5 rounded-lg border border-amber-500/35 bg-amber-500/15 text-amber-400 font-mono text-[10px] font-extrabold">
                          +{gateTopics.length - 2} topics
                        </span>
                      )}
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 font-mono text-[10px] font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>{isGoogleSignedIn ? 'Synced' : 'Ready'}</span>
                    </span>
                  </div>

                  {/* Gate Title & Ascension Topics */}
                  <div>
                    <h3 className="font-extrabold text-base leading-snug line-clamp-2">{gate.title}</h3>
                    <p
                      className={`text-xs mt-1 line-clamp-2 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}
                      title={gateTopics.map((t) => `${t.code}: ${t.title}`).join(', ')}
                    >
                      {gateTopics
                        .map((t) => (gateTopics.length > 1 ? `${t.code}: ${t.title}` : t.title))
                        .join(' • ')}
                    </p>
                  </div>

                  {/* Saved Partial Progress Strip */}
                  {hasSavedProgress && (
                    <div
                      className={`p-2.5 rounded-2xl border space-y-1.5 font-mono text-[11px] ${
                        isLight
                          ? 'bg-sky-50 border-sky-300 text-sky-900'
                          : 'bg-sky-500/10 border-sky-500/35 text-sky-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold">
                        <span>IN PROGRESS</span>
                        <span className="tabular-nums">
                          {savedAnsweredCount}/{gate.totalItems} done ({remainingCount} left)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-zinc-800/50 overflow-hidden">
                        <div
                          className="h-full bg-sky-400 transition-all"
                          style={{ width: `${Math.min(100, Math.round((savedAnsweredCount / gate.totalItems) * 100))}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Stats Box */}
                  <div
                    className={`p-3 rounded-2xl border grid grid-cols-3 gap-2 font-mono text-center ${
                      isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
                    }`}
                  >
                    <div>
                      <div className="text-[10px] opacity-65">ITEMS</div>
                      <div className="text-sm font-black tabular-nums">
                        {gate.totalItems} ({gate.numChoices === 5 ? 'A–E' : 'A–D'})
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] opacity-65">CLEARS</div>
                      <div className="text-sm font-black tabular-nums">{gate.attemptsCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] opacity-65">BEST</div>
                      <div
                        className={`text-sm font-black tabular-nums ${
                          gate.bestScore === null
                            ? 'text-zinc-500'
                            : gate.bestScore >= 70
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {gate.bestScore !== null ? `${gate.bestScore.toFixed(1)}%` : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono opacity-80">
                    <span className={Object.keys(gate.answerKey || {}).length === 0 ? 'text-amber-500 font-bold' : ''}>
                      Keys: {Object.keys(gate.answerKey || {}).length}/{gate.totalItems}
                      {Object.keys(gate.answerKey || {}).length === 0 ? ' (No Key)' : ''}
                    </span>
                    <span>Last Attempt: {gate.lastAttemptDate || 'Never'}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pt-2 border-t border-zinc-800/40">
                  <button
                    type="button"
                    onClick={() => handleClickEnterGate(gate)}
                    className={`w-full py-2.5 px-4 rounded-xl font-black font-mono text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      isLight
                        ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-sm shadow-amber-500/15'
                        : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black shadow-md shadow-amber-500/15'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-black" />
                    <span>
                      {hasSavedProgress
                        ? `Continue Quest (${remainingCount} Left)`
                        : 'Enter Gate'}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleOpenEditGate(gate)}
                      className={`py-2 px-2 rounded-xl border font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-500'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-amber-400 hover:border-amber-500/50'
                      }`}
                      title="Edit Gate title, Ascension topic, items, or answer key"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit Key</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmGate(gate)}
                      className={`py-2 px-2 rounded-xl border font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-rose-600 hover:bg-rose-50'
                          : 'bg-zinc-950 border-zinc-800 text-rose-400 hover:bg-rose-950/40'
                      }`}
                      title="Delete quest from your account"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          className={`p-10 rounded-3xl border text-center space-y-4 ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/70 border-zinc-800'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-500 flex items-center justify-center mx-auto">
            <KeyRound className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h3 className="font-extrabold text-lg">
              {gates.length === 0 ? 'No Gate Keys Saved Yet' : 'No Matching Gate Keys'}
            </h3>
            <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              {gates.length === 0
                ? 'Open your first Ascension Gate by uploading an Answer Key in PDF, JSON, TXT, or Image format — or enter keys manually. All quests, answer keys, and progress sync seamlessly across devices.'
                : 'Adjust your subject filter or search query to locate saved Gate Keys.'}
            </p>
          </div>
          {gates.length === 0 && (
            <button
              type="button"
              onClick={handleOpenNewGateWizard}
              className={`px-6 py-3 rounded-2xl font-black font-mono text-xs inline-flex items-center gap-2 cursor-pointer transition-all ${
                isLight
                  ? 'bg-amber-500 hover:bg-amber-600 text-black shadow-md shadow-amber-500/20'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black shadow-lg shadow-amber-500/20'
              }`}
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Open New Gate</span>
            </button>
          )}
        </div>
      )}

      {/* PRE-FLIGHT SETTINGS MODAL (Retake or Continue Quest Launch) */}
      {preflightGate &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="fixed inset-0" onClick={() => setPreflightGate(null)} />
            <SwipeableModalCard
              onClose={() => setPreflightGate(null)}
              isLight={isLight}
              className={`relative w-full max-w-lg rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-4 z-10 max-h-[92vh] overflow-y-auto ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
              }`}
            >
              {(() => {
                const preflightTopics = getGateTopics(preflightGate);
                const savedCount = preflightGate.savedProgress
                  ? Object.keys(preflightGate.savedProgress.userAnswers || {}).length
                  : 0;
                const hasSaved = savedCount > 0 && savedCount < preflightGate.totalItems;
                const remainingCount = Math.max(1, preflightGate.totalItems - savedCount);
                const isContinuing = hasSaved && preflightResumeMode === 'continue';
                const maxSelectable = isContinuing ? remainingCount : preflightGate.totalItems;

                return (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {preflightTopics.map((t) => {
                            const area = ASCENSION_TOPIC_MAP[t.topicId]?.area || preflightGate.subject;
                            return (
                              <span
                                key={t.topicId}
                                className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${subjectBadgeClass(area)}`}
                              >
                                {t.code}
                              </span>
                            );
                          })}
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold ${subjectBadgeClass(preflightGate.subject)}`}>
                            {preflightGate.totalItems} Items
                          </span>
                        </div>
                        <h3 className="font-extrabold text-lg mt-1.5">{preflightGate.title}</h3>
                        <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                          Pre-Flight Settings &bull; {preflightTopics.map((t) => t.title).join(' • ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreflightGate(null)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Continue vs Fresh Switcher when saved checkpoint exists */}
                    {hasSaved && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="block text-[11px] font-mono font-bold opacity-75">
                            SAVED CHECKPOINT ({savedCount}/{preflightGate.totalItems} DONE)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              clearGateSavedProgress(preflightGate.id);
                              setGates(loadGateKeys());
                              setPreflightGate({ ...preflightGate, savedProgress: null });
                              setPreflightResumeMode('fresh');
                              setPreflightSessionItems(preflightGate.totalItems);
                              showToast('Cleared saved checkpoint for this Gate.');
                            }}
                            className="text-[10px] font-mono font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                          >
                            Discard Checkpoint
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setPreflightResumeMode('continue');
                              setPreflightSessionItems(remainingCount);
                            }}
                            className={`p-3 rounded-2xl border text-left cursor-pointer ${
                              preflightResumeMode === 'continue'
                                ? 'border-sky-500 bg-sky-500/15'
                                : isLight
                                ? 'bg-white border-[#ded7c8]'
                                : 'bg-zinc-950 border-zinc-800'
                            }`}
                          >
                            <div className="font-extrabold text-sky-400">Continue Quest</div>
                            <div className="text-[11px] opacity-75 mt-0.5 tabular-nums">
                              Resume remaining {remainingCount} items
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPreflightResumeMode('fresh');
                              setPreflightSessionItems(preflightGate.totalItems);
                            }}
                            className={`p-3 rounded-2xl border text-left cursor-pointer ${
                              preflightResumeMode === 'fresh'
                                ? 'border-amber-500 bg-amber-500/15'
                                : isLight
                                ? 'bg-white border-[#ded7c8]'
                                : 'bg-zinc-950 border-zinc-800'
                            }`}
                          >
                            <div className="font-extrabold text-amber-400">Start Fresh</div>
                            <div className="text-[11px] opacity-75 mt-0.5 tabular-nums">
                              New run from Item #1 ({preflightGate.totalItems})
                            </div>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Items to Answer This Session */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-[11px] font-mono font-bold opacity-75">
                          {isContinuing
                            ? `REMAINING ITEMS TO ANSWER NOW (UP TO ${maxSelectable})`
                            : `ITEMS TO ANSWER THIS SESSION (OF ${preflightGate.totalItems})`}
                        </label>
                        <span className="font-mono text-xs font-black text-amber-500 tabular-nums">
                          {Math.min(maxSelectable, Math.max(1, preflightSessionItems))} / {maxSelectable}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                        {[10, 20, 30, 40, 50]
                          .filter((n) => n < maxSelectable)
                          .map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setPreflightSessionItems(preset)}
                              className={`px-2.5 py-2 rounded-xl border font-bold cursor-pointer tabular-nums ${
                                preflightSessionItems === preset
                                  ? 'bg-amber-500 text-black border-amber-400'
                                  : isLight
                                  ? 'bg-white border-[#ded7c8]'
                                  : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                              }`}
                            >
                              {preset}
                            </button>
                          ))}
                        <button
                          type="button"
                          onClick={() => setPreflightSessionItems(maxSelectable)}
                          className={`px-3 py-2 rounded-xl border font-bold cursor-pointer tabular-nums ${
                            preflightSessionItems === maxSelectable
                              ? 'bg-amber-500 text-black border-amber-400'
                              : isLight
                              ? 'bg-white border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                          }`}
                        >
                          {isContinuing ? `All Remaining (${maxSelectable})` : `All (${maxSelectable})`}
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={maxSelectable}
                          value={preflightSessionItems}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10);
                            if (!isNaN(v)) {
                              setPreflightSessionItems(Math.max(1, Math.min(maxSelectable, v)));
                            }
                          }}
                          className={`w-20 p-2 rounded-xl border font-bold tabular-nums focus:outline-none focus:border-amber-500 ${
                            isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-amber-400'
                          }`}
                        />
                      </div>
                      <p className={`text-[10px] font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                        Gradebook only records this quest&apos;s score after all {preflightGate.totalItems} items are finished.
                      </p>
                    </div>

                    {/* Time Limit */}
                    <div className="space-y-2">
                      <label className="block text-[11px] font-mono font-bold opacity-75">TIME LIMIT</label>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 font-mono text-xs">
                        {TIME_LIMIT_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPreflightTimePreset(opt.id)}
                            className={`py-2.5 rounded-xl border font-bold cursor-pointer ${
                              preflightTimePreset === opt.id
                                ? 'bg-amber-500 text-black border-amber-400'
                                : isLight
                                ? 'bg-white border-[#ded7c8]'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      {preflightTimePreset === 'custom' && (
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <input
                            type="number"
                            min={1}
                            max={600}
                            value={preflightCustomMinutes}
                            onChange={(e) => setPreflightCustomMinutes(e.target.value)}
                            className={`w-24 p-2 rounded-xl border font-bold tabular-nums ${
                              isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                            }`}
                          />
                          <span className="opacity-70">minutes</span>
                        </div>
                      )}
                    </div>

                    {/* Feedback Mode */}
                    <div className="space-y-2">
                      <label className="block text-[11px] font-mono font-bold opacity-75">FEEDBACK MODE</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono">
                        <button
                          type="button"
                          onClick={() => setPreflightMode('practice')}
                          className={`p-3 rounded-2xl border text-left cursor-pointer ${
                            preflightMode === 'practice'
                              ? 'border-emerald-500 bg-emerald-500/15'
                              : isLight
                              ? 'bg-white border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800'
                          }`}
                        >
                          <div className="font-extrabold text-xs text-emerald-400">Practice Raid</div>
                          <div className="text-[11px] opacity-75 font-sans mt-0.5">Immediate correctness reveal per click</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreflightMode('red')}
                          className={`p-3 rounded-2xl border text-left cursor-pointer ${
                            preflightMode === 'red'
                              ? 'border-rose-500 bg-rose-500/15'
                              : isLight
                              ? 'bg-white border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800'
                          }`}
                        >
                          <div className="font-extrabold text-xs text-rose-400">Red Gate</div>
                          <div className="text-[11px] opacity-75 font-sans mt-0.5">Exam mode &bull; check after Clear Gate</div>
                        </button>
                      </div>
                    </div>

                    {renderQualificationPreview(
                      preflightTopics.map((t) => t.topicId),
                      preflightGate.totalItems,
                      preflightMode
                    )}

                    <div className="flex items-center gap-2.5 pt-2 font-mono text-xs">
                      <button
                        type="button"
                        onClick={() => setPreflightGate(null)}
                        className={`px-4 py-3 rounded-xl border font-bold cursor-pointer ${
                          isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                        }`}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isLaunchingExam}
                        onClick={() =>
                          launchGateExam(
                            preflightGate,
                            resolveMinutesFromPreset(preflightTimePreset, preflightCustomMinutes),
                            preflightMode,
                            {
                              sessionItemsCount: Math.max(1, Math.min(maxSelectable, preflightSessionItems)),
                              continueSaved: isContinuing,
                            }
                          )
                        }
                        className={`flex-1 py-3 rounded-xl font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
                          preflightMode === 'red'
                            ? isLight
                              ? 'bg-rose-600 hover:bg-rose-700 text-[#fdfbf7] shadow-md shadow-rose-600/20'
                              : 'bg-gradient-to-r from-rose-500 via-rose-400 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-rose-500/25'
                            : isLight
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-[#fdfbf7] shadow-md shadow-emerald-600/20'
                            : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 text-slate-950 shadow-lg shadow-emerald-500/25'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>
                          {isLaunchingExam
                            ? 'Opening Gate...'
                            : isContinuing
                            ? `Continue (${Math.min(maxSelectable, preflightSessionItems)} items)`
                            : `Enter Gate (${Math.min(maxSelectable, preflightSessionItems)} items)`}
                        </span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </SwipeableModalCard>
          </div>,
          document.body
        )}

      {/* EDIT GATE KEY MODAL */}
      {editingGate &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <div className="fixed inset-0" onClick={() => setEditingGate(null)} />
            <SwipeableModalCard
              onClose={() => setEditingGate(null)}
              isLight={isLight}
              className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-4 z-10 max-h-[92vh] flex flex-col ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2 shrink-0">
                <div>
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-500 font-mono text-[10px] font-bold">
                    EDIT GATE KEY METADATA &amp; ANSWERS
                  </span>
                  <h3 className="font-extrabold text-base sm:text-lg mt-1">
                    {editingGate.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingGate(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-xs">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold opacity-70 block">GATE TITLE</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold opacity-70 block">BROWSE CELE AREA</label>
                    <select
                      value={editSubject}
                      onChange={(e) => setEditSubject(e.target.value as AscensionArea)}
                      className={`w-full p-2.5 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    >
                      <option value="MSTE">MSTE</option>
                      <option value="PSAD">PSAD</option>
                      <option value="HPGE">HPGE</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold opacity-70 block">SEARCH TOPICS</label>
                    <input
                      type="text"
                      value={editTopicSearch}
                      onChange={(e) => setEditTopicSearch(e.target.value)}
                      placeholder="Filter code or keyword..."
                      className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[10px] font-bold opacity-70">
                        LINKED ASCENSION TOPICS ({editTopicIds.length})
                      </label>
                      {editTopicIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setEditTopicIds([])}
                          className="text-[10px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    {editTopicIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {editTopicIds.map((tid) => {
                          const def = ASCENSION_TOPIC_MAP[tid];
                          if (!def) return null;
                          return (
                            <button
                              key={tid}
                              type="button"
                              onClick={() => toggleEditTopicId(tid)}
                              className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                isLight
                                  ? 'bg-amber-50 border-amber-300 text-[#28231d]'
                                  : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              }`}
                            >
                              <span>{def.code}</span>
                              <span className="truncate max-w-[140px] opacity-80">{def.title}</span>
                              <X className="w-3 h-3 shrink-0" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <div
                      className={`max-h-36 overflow-y-auto rounded-xl border p-1.5 space-y-1 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      {ASCENSION_TOPICS.filter((t) => {
                        if (t.area !== editSubject) return false;
                        const q = editTopicSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          t.code.toLowerCase().includes(q) ||
                          t.title.toLowerCase().includes(q) ||
                          t.subjectArea.toLowerCase().includes(q)
                        );
                      }).map((t) => {
                        const checked = editTopicIds.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => toggleEditTopicId(t.id)}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              checked
                                ? 'bg-amber-500/15 text-amber-400 font-bold'
                                : isLight
                                ? 'hover:bg-stone-100 text-[#28231d]'
                                : 'hover:bg-zinc-900 text-zinc-300'
                            }`}
                          >
                            <span className="truncate text-[11px]">
                              <strong>{t.code}</strong> — {t.title}
                            </span>
                            {checked ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 opacity-45 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold opacity-70 block">TOTAL ITEMS (1–250)</label>
                    <input
                      type="number"
                      min={1}
                      max={250}
                      value={editTotalItems}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) setEditTotalItems(Math.max(1, Math.min(250, v)));
                      }}
                      className={`w-full p-2.5 rounded-xl border font-black tabular-nums focus:outline-none focus:border-amber-500 ${
                        isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-amber-400'
                      }`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold opacity-70 block">CHOICES</label>
                    <div className="grid grid-cols-2 gap-2">
                      {([4, 5] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setEditNumChoices(cnt)}
                          className={`py-2 rounded-xl border font-bold cursor-pointer ${
                            editNumChoices === cnt
                              ? 'bg-amber-500 text-black border-amber-400'
                              : isLight
                              ? 'bg-white border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                          }`}
                        >
                          {cnt} ({cnt === 5 ? 'A–E' : 'A–D'})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Edit Answer Key Toolbar + Grid */}
                <div className="space-y-2 pt-2 border-t border-zinc-800/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-extrabold">
                      Answer Key ({Object.keys(editAnswerKey).filter((k) => Number(k) <= editTotalItems).length}/{editTotalItems})
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        className={`px-2.5 py-1 rounded-lg border font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                          isLight
                            ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                            : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                        }`}
                      >
                        <input
                          type="file"
                          accept=".pdf,application/pdf,.json,application/json,.txt,.csv,.tsv,.md,text/plain,text/csv,.png,.jpg,.jpeg,.webp,image/*"
                          className="hidden"
                          disabled={editIsScanningKeyFile}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.currentTarget.value = '';
                            if (file) handleEditAnswerKeyUpload(file);
                          }}
                        />
                        {editIsScanningKeyFile ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <FileUp className="w-3 h-3" />
                        )}
                        <span>{editIsScanningKeyFile ? 'Scanning...' : 'Upload Key File'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditShowRawPaste((p) => !p)}
                        className={`px-2.5 py-1 rounded-lg border font-bold flex items-center gap-1 cursor-pointer ${
                          isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-700 text-amber-400'
                        }`}
                      >
                        <ClipboardPaste className="w-3 h-3" />
                        <span>Paste Key Text</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditAnswerKey({})}
                        className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                          isLight ? 'bg-white border-[#ded7c8] text-rose-600' : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-rose-400'
                        }`}
                      >
                        Clear Keys
                      </button>
                    </div>
                  </div>

                  {editShowRawPaste && (
                    <div className="p-2.5 rounded-xl border border-amber-500/35 bg-amber-500/5 space-y-2">
                      <textarea
                        rows={3}
                        value={editRawPasteInput}
                        onChange={(e) => setEditRawPasteInput(e.target.value)}
                        placeholder={'Paste raw text (e.g. 1. A  2. B  3) C ...)'}
                        className={`w-full p-2 rounded-xl border font-mono text-xs focus:outline-none focus:border-amber-500 ${
                          isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-white'
                        }`}
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const parsed = parseAnswerKeyFromText(editRawPasteInput, { assumeKeyDocument: true });
                            const count = Object.keys(parsed).length;
                            if (count === 0) {
                              showToast('No valid keys found.');
                              return;
                            }
                            const maxItem = Math.max(...Object.keys(parsed).map(Number));
                            const hasE = Object.values(parsed).some((v) => v === 'E');
                            setEditAnswerKey((prev) => ({ ...prev, ...parsed }));
                            if (maxItem > editTotalItems) setEditTotalItems(Math.min(250, maxItem));
                            if (hasE) setEditNumChoices(5);
                            setEditShowRawPaste(false);
                            setEditRawPasteInput('');
                            showToast(`✓ Parsed & applied ${count} keys!`);
                          }}
                          className="px-3 py-1 rounded-lg bg-amber-500 text-black font-mono text-xs font-extrabold cursor-pointer"
                        >
                          Parse &amp; Apply
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                    {Array.from({ length: editTotalItems }, (_, idx) => idx + 1).map((itemNum) => {
                      const val = editAnswerKey[itemNum];
                      const editLetters = editNumChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
                      return (
                        <div
                          key={itemNum}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                            val
                              ? 'border-emerald-500/40 bg-emerald-500/10'
                              : isLight
                              ? 'bg-white border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800'
                          }`}
                        >
                          <span className="font-mono text-xs font-extrabold w-7 text-center tabular-nums">
                            #{itemNum}
                          </span>
                          <div className="flex items-center gap-1">
                            {editLetters.map((letter) => (
                              <button
                                key={letter}
                                type="button"
                                onClick={() =>
                                  setEditAnswerKey((prev) => {
                                    const next = { ...prev };
                                    if (next[itemNum] === letter) delete next[itemNum];
                                    else next[itemNum] = letter;
                                    return next;
                                  })
                                }
                                className={`w-6 h-6 rounded-full font-mono text-[10px] font-black transition-colors cursor-pointer ${
                                  val === letter
                                    ? 'bg-emerald-500 text-black'
                                    : isLight
                                    ? 'bg-[#f5f0e6] text-[#6e6558]'
                                    : 'bg-zinc-900 text-zinc-400 hover:text-white'
                                }`}
                              >
                                {letter}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800/40 shrink-0 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setEditingGate(null)}
                  className={`px-4 py-2.5 rounded-xl border font-bold cursor-pointer ${
                    isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditedGate}
                  className={`px-5 py-2.5 rounded-xl text-black font-black cursor-pointer ${
                    isLight
                      ? 'bg-amber-500 hover:bg-amber-600'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500'
                  }`}
                >
                  Save Gate Key
                </button>
              </div>
            </SwipeableModalCard>
          </div>,
          document.body
        )}

      {/* DELETE GATE KEY CONFIRMATION MODAL */}
      {deleteConfirmGate &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="fixed inset-0" onClick={() => setDeleteConfirmGate(null)} />
            <SwipeableModalCard
              onClose={() => setDeleteConfirmGate(null)}
              isLight={isLight}
              className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-4 z-10 ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/35 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base font-mono text-rose-500">Delete Gate Key?</h3>
                  <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                    Removes &ldquo;{deleteConfirmGate.title}&rdquo; from your Gate Keys vault. Past Gradebook entries stay intact.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 pt-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmGate(null)}
                  className={`flex-1 py-2.5 rounded-xl border font-bold cursor-pointer ${
                    isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-700 text-zinc-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteKey}
                  className={`flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 font-extrabold cursor-pointer ${
                    isLight ? 'text-[#fdfbf7]' : 'text-white'
                  }`}
                >
                  Delete Key
                </button>
              </div>
            </SwipeableModalCard>
          </div>,
          document.body
        )}

      {/* "GATE CLEARED" OR "CHECKPOINT SAVED" RESULTS SUMMARY MODAL */}
      {lastGateSummary &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <div className="fixed inset-0" onClick={clearLastGateSummary} />
            <SwipeableModalCard
              onClose={clearLastGateSummary}
              isLight={isLight}
              className={`relative w-full max-w-3xl rounded-3xl border shadow-2xl p-5 sm:p-7 space-y-4 z-10 max-h-[92vh] flex flex-col ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 shrink-0">
                <div>
                  {(() => {
                    const summaryTopics = getGateTopics(lastGateSummary);
                    const isPartial = Boolean(lastGateSummary.isPartial);
                    return (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-black uppercase ${
                              isPartial
                                ? 'bg-sky-500 text-black'
                                : 'bg-amber-500 text-black'
                            }`}
                          >
                            {isPartial
                              ? `CHECKPOINT SAVED • ${lastGateSummary.answeredItemsCount}/${lastGateSummary.totalItems} DONE`
                              : `GATE CLEARED • ATTEMPT #${lastGateSummary.attemptNumber}`}
                          </span>
                          {summaryTopics.map((t) => {
                            const area = ASCENSION_TOPIC_MAP[t.topicId]?.area || lastGateSummary.subject;
                            return (
                              <span
                                key={t.topicId}
                                className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${subjectBadgeClass(area)}`}
                              >
                                {t.code}
                              </span>
                            );
                          })}
                          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono text-[10px] font-bold">
                            {lastGateSummary.mode === 'practice' ? 'Practice Raid' : 'Red Gate'}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black">{lastGateSummary.gateTitle}</h2>
                        <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                          {isPartial
                            ? `Gradebook NOT updated yet — finish the remaining ${lastGateSummary.remainingItemsCount} items next time to log this quest's score.`
                            : `${summaryTopics.map((t) => t.title).join(' • ')} • Synced to Gradebook & Ascension`}
                        </p>
                      </>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  onClick={clearLastGateSummary}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Partial Checkpoint Gradebook & Study Time Notice */}
              {lastGateSummary.isPartial && (
                <div
                  className={`p-3 rounded-2xl border font-mono text-xs flex items-center gap-2.5 shrink-0 ${
                    isLight
                      ? 'bg-sky-50 border-sky-300 text-sky-900'
                      : 'bg-sky-500/10 border-sky-500/35 text-sky-300'
                  }`}
                >
                  <Save className="w-4 h-4 shrink-0 text-sky-400" />
                  <span>
                    Progress saved ({lastGateSummary.answeredItemsCount}/{lastGateSummary.totalItems} items)
                    {lastGateSummary.sittingLoggedHours && lastGateSummary.sittingLoggedHours > 0
                      ? ` • +${lastGateSummary.sittingLoggedHours}h logged to Study Hours`
                      : ''}
                    . Answer the remaining <strong>{lastGateSummary.remainingItemsCount}</strong> items next time — official score &amp; Ascension RP record only at 100% completion.
                  </span>
                </div>
              )}

              {!lastGateSummary.isPartial &&
                lastGateSummary.sittingLoggedHours &&
                lastGateSummary.sittingLoggedHours > 0 && (
                  <div
                    className={`p-2.5 rounded-2xl border font-mono text-xs flex items-center gap-2 shrink-0 ${
                      isLight
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                    }`}
                  >
                    <Clock className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>
                      Automatically logged <strong>+{lastGateSummary.sittingLoggedHours}h</strong> to your Study Hours &amp; Daily Goal.
                    </span>
                  </div>
                )}

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono shrink-0">
                <div className={`p-3 rounded-2xl border ${isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'}`}>
                  <div className="text-[10px] opacity-65">
                    {lastGateSummary.isPartial ? 'BATCH SCORE SO FAR' : 'RAW SCORE'}
                  </div>
                  <div className="text-xl font-black tabular-nums">
                    {lastGateSummary.correctItems} /{' '}
                    {lastGateSummary.isPartial
                      ? lastGateSummary.answeredItemsCount
                      : lastGateSummary.totalItems}
                  </div>
                </div>
                <div className={`p-3 rounded-2xl border ${isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'}`}>
                  <div className="text-[10px] opacity-65">
                    {lastGateSummary.isPartial ? 'BATCH ACCURACY' : 'RATING'}
                  </div>
                  <div
                    className={`text-xl font-black tabular-nums ${
                      lastGateSummary.percentage >= 70 ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {lastGateSummary.percentage.toFixed(1)}%
                  </div>
                </div>
                <div className={`p-3 rounded-2xl border ${isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'}`}>
                  <div className="text-[10px] opacity-65">GATE TIME ELAPSED</div>
                  <div className="text-base sm:text-lg font-black text-amber-500 tabular-nums">
                    {formatElapsedTimer(lastGateSummary.elapsedSeconds)}
                  </div>
                </div>
                <div className={`p-3 rounded-2xl border ${isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'}`}>
                  <div className="text-[10px] opacity-65">FLAGGED / LEFT</div>
                  <div className="text-base sm:text-lg font-black tabular-nums">
                    {lastGateSummary.flaggedCount} / {lastGateSummary.unansweredCount}
                  </div>
                </div>
              </div>

              {/* Ascension Impact Callout (Only on full quest clear) */}
              {!lastGateSummary.isPartial && lastGateSummary.ascensionImpact && (
                <div
                  className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shrink-0 ${
                    lastGateSummary.ascensionImpact.deltaRp > 0
                      ? 'bg-emerald-500/15 border-emerald-500/40'
                      : lastGateSummary.ascensionImpact.isRemediationMarked
                      ? 'bg-amber-500/15 border-amber-500/40'
                      : isLight
                      ? 'bg-white border-[#ded7c8]'
                      : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-black">
                      <Swords className="w-4 h-4 text-amber-500 shrink-0" />
                      <span>
                        {lastGateSummary.ascensionImpact.rankUp
                          ? `RANK ASCENDED TO ${lastGateSummary.ascensionImpact.newRankShortLabel}!`
                          : lastGateSummary.ascensionImpact.deltaRp > 0
                          ? `Ascension +${lastGateSummary.ascensionImpact.deltaRp} RP Awarded (${lastGateSummary.ascensionImpact.qualifiedTier?.toUpperCase()})`
                          : lastGateSummary.ascensionImpact.isRemediationMarked
                          ? 'Active Quest Flagged for Review'
                          : 'Ascension Gate Synced'}
                      </span>
                    </div>
                    <p className={`text-xs ${isLight ? 'text-[#5a5247]' : 'text-zinc-300'}`}>
                      {lastGateSummary.ascensionImpact.statusText}
                    </p>
                    {lastGateSummary.ascensionImpact.topicResults &&
                      lastGateSummary.ascensionImpact.topicResults.length > 1 && (
                        <div className="flex flex-wrap gap-1.5 pt-1.5">
                          {lastGateSummary.ascensionImpact.topicResults.map((res) => (
                            <span
                              key={res.topicId}
                              className={`px-2 py-0.5 rounded-md border font-mono text-[10px] font-bold ${
                                res.deltaRp > 0
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                  : res.isRemediationMarked
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                                  : isLight
                                  ? 'bg-stone-100 border-stone-300 text-zinc-700'
                                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {res.code}:{' '}
                              {res.deltaRp > 0
                                ? `+${res.deltaRp} RP`
                                : res.isRemediationMarked
                                ? 'Quest Flagged'
                                : 'Defense Logged'}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearLastGateSummary();
                      setView('ascension');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/45 text-amber-400 font-mono text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Open Ascension &rarr;
                  </button>
                </div>
              )}

              {/* Item-by-item Filter & Bulk Ledger Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span className="font-mono text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Item-by-Item Review (Tap &ldquo;Fix Key&rdquo; to correct an answer key)</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  {lastGateSummary.reviewItems.some((i) => !i.isCorrect && Boolean(i.correctAnswer)) && (
                    <button
                      type="button"
                      onClick={handleLogAllMissedToLedger}
                      className="px-2.5 py-1 rounded-lg border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 font-bold flex items-center gap-1 cursor-pointer"
                      title="Save all missed or blank keyed items into your Mistake Ledger"
                    >
                      <BookMarked className="w-3 h-3" />
                      <span>
                        Log Missed ({lastGateSummary.reviewItems.filter((i) => !i.isCorrect && Boolean(i.correctAnswer)).length})
                      </span>
                    </button>
                  )}
                  {(['all', 'missed', 'flagged', 'correct'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setReviewFilter(tab)}
                      className={`px-2.5 py-1 rounded-lg border font-bold capitalize cursor-pointer ${
                        reviewFilter === tab
                          ? 'bg-amber-500 text-black border-amber-400'
                          : isLight
                          ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scrollable Item Review List */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-[160px]">
                {(() => {
                  const summaryGate = gates.find((g) => g.id === lastGateSummary.gateId);
                  const summaryChoices =
                    summaryGate?.numChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
                  return lastGateSummary.reviewItems
                    .filter((item) => {
                      if (lastGateSummary.isPartial && !item.userAnswer && !item.isFlagged) {
                        return false;
                      }
                      if (reviewFilter === 'missed') return !item.isCorrect;
                      if (reviewFilter === 'flagged') return item.isFlagged;
                      if (reviewFilter === 'correct') return item.isCorrect;
                      return true;
                    })
                    .map((item) => {
                      const isLogged = Boolean(loggedLedgerItems[item.itemNumber]);
                      const isFixing = fixingSummaryKeyItem === item.itemNumber;
                      return (
                        <div
                          key={item.itemNumber}
                          className={`p-2.5 rounded-xl border space-y-2 font-mono text-xs ${
                            item.isCorrect
                              ? 'bg-emerald-500/10 border-emerald-500/35'
                              : item.userAnswer && item.correctAnswer
                              ? 'bg-rose-500/10 border-rose-500/35'
                              : isLight
                              ? 'bg-white border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-7 rounded-lg bg-zinc-800 text-zinc-200 font-bold flex items-center justify-center tabular-nums">
                                #{item.itemNumber}
                              </span>
                              {item.isFlagged && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-bold flex items-center gap-1">
                                  <Flag className="w-3 h-3 fill-amber-400" />
                                  <span>Flagged</span>
                                </span>
                              )}
                              <span>
                                Yours: <strong>{item.userAnswer || '—'}</strong>
                              </span>
                              <span className="opacity-50">&bull;</span>
                              <span>
                                Key: <strong className="text-emerald-400">{item.correctAnswer || 'None'}</strong>
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setFixingSummaryKeyItem((prev) =>
                                    prev === item.itemNumber ? null : item.itemNumber
                                  )
                                }
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                                  isFixing
                                    ? 'bg-amber-500 text-black border-amber-400'
                                    : isLight
                                    ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:border-amber-500'
                                    : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-amber-500'
                                }`}
                                title="Correct an answer key item"
                              >
                                {isFixing ? 'Cancel' : 'Fix Key'}
                              </button>

                              {!item.isCorrect && Boolean(item.correctAnswer) && (
                                <button
                                  type="button"
                                  disabled={isLogged}
                                  onClick={() => handleLogSummaryItemToLedger(item)}
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold transition-colors ${
                                    isLogged
                                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400 cursor-default'
                                      : 'bg-sky-500/15 border-sky-500/35 text-sky-400 hover:bg-sky-500/25 cursor-pointer'
                                  }`}
                                >
                                  {isLogged ? 'Logged ✓' : '+ Ledger'}
                                </button>
                              )}

                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                  item.isCorrect
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : !item.correctAnswer
                                    ? 'bg-zinc-800 text-zinc-400'
                                    : !item.userAnswer
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-rose-500/20 text-rose-400'
                                }`}
                              >
                                {item.isCorrect
                                  ? 'Correct'
                                  : !item.correctAnswer
                                  ? 'No Key'
                                  : !item.userAnswer
                                  ? 'Blank'
                                  : 'Missed'}
                              </span>
                            </div>
                          </div>

                          {isFixing && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-zinc-800/40">
                              <span className="text-[11px] text-amber-400 font-bold">
                                Select corrected Answer Key for #{item.itemNumber}:
                              </span>
                              <div className="flex items-center gap-1.5">
                                {summaryChoices.map((letter) => (
                                  <button
                                    key={letter}
                                    type="button"
                                    onClick={() => {
                                      updateGateAnswerKeyItem(lastGateSummary.gateId, item.itemNumber, letter);
                                      setGates(loadGateKeys());
                                      setFixingSummaryKeyItem(null);
                                    }}
                                    className={`w-7 h-7 rounded-full font-black text-xs cursor-pointer transition-colors ${
                                      item.correctAnswer === letter
                                        ? 'bg-emerald-500 text-black'
                                        : isLight
                                        ? 'bg-[#efe8da] text-[#28231d] hover:bg-amber-500'
                                        : 'bg-zinc-800 text-zinc-200 hover:bg-amber-500 hover:text-black'
                                    }`}
                                  >
                                    {letter}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    });
                })()}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-zinc-800/40 shrink-0 font-mono text-xs">
                {lastGateSummary.isPartial && (lastGateSummary.remainingItemsCount || 0) > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const targetGate = loadGateKeys().find((g) => g.id === lastGateSummary.gateId);
                      clearLastGateSummary();
                      if (targetGate) {
                        handleClickEnterGate(targetGate);
                      }
                    }}
                    className="w-full sm:w-auto px-5 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-black font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    <span>Continue Remaining ({lastGateSummary.remainingItemsCount} Left)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      clearLastGateSummary();
                      setView('reports');
                    }}
                    className={`w-full sm:w-auto px-5 py-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      isLight ? 'bg-white border-[#ded7c8]' : 'bg-zinc-950 border-zinc-700 text-amber-400 hover:border-amber-500'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Open Gradebook</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearLastGateSummary}
                  className={`w-full sm:w-auto px-6 py-3 rounded-xl text-black font-black cursor-pointer ${
                    isLight
                      ? 'bg-amber-500 hover:bg-amber-600'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500'
                  }`}
                >
                  Done & Back to Gate Keys
                </button>
              </div>
            </SwipeableModalCard>
          </div>,
          document.body
        )}
    </div>
  );
};
