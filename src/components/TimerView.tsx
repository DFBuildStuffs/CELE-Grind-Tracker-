import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { StudyArea, StudyShift, TimerEngine, AmbientSoundType } from '../types';
import {
  Clock,
  Play,
  Pause,
  CheckCircle2,
  XCircle,
  Volume2,
  Zap,
  HardHat,
  Calculator,
  Layers,
  Sparkles,
  FileCheck,
  Check,
  X,
  AlertCircle,
  Award,
  BookOpen,
  Coffee,
  RotateCcw,
  Loader2,
  Radio,
  Camera,
  ClipboardPaste,
  BookMarked,
  Upload,
  Flame,
  RefreshCw,
  SkipForward,
} from 'lucide-react';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';
import { getLocalDateString } from './DateRangeFilter';
import { PET_DETAILS, PetVisualSprite, computePetRankLevel } from './StudyPet';
import { petSoundService } from '../services/petSoundService';
import { StudySystemClock } from './StudySystemClock';

type PomodoroPresetId = 'sprint' | 'classic' | 'grind' | 'deep' | 'custom';

const POMODORO_PRESET_OPTIONS: Array<{
  id: Exclude<PomodoroPresetId, 'custom'>;
  name: string;
  ratio: string;
  focusMinutes: number;
  breakMinutes: number;
  desc: string;
}> = [
  { id: 'sprint', name: 'Sprint Drill', ratio: '15 / 3', focusMinutes: 15, breakMinutes: 3, desc: 'Fast recall bursts' },
  { id: 'classic', name: 'Classic', ratio: '25 / 5', focusMinutes: 25, breakMinutes: 5, desc: 'Standard Pomodoro' },
  { id: 'grind', name: 'CELE Grind', ratio: '50 / 10', focusMinutes: 50, breakMinutes: 10, desc: 'Board exam pace' },
  { id: 'deep', name: 'Ultradian', ratio: '90 / 20', focusMinutes: 90, breakMinutes: 20, desc: 'Deep problem sets' },
];

export const TimerView: React.FC = () => {
  const {
    currentSession,
    startSession,
    togglePauseSession,
    skipBreakPhase,
    completeSession,
    abortSession,
    setUserAnswer,
    submitExamForChecking,
    cancelExamChecking,
    recordCheckedExamScore,
    addLedgerEntry,
    playingSounds,
    toggleSound,
    setView,
    userProfile,
    activeThemeId,
    streak,
    studyLogs,
    soundSettings,
    showToast,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);

  // Setup form states (General Study Timer)
  const [shift, setShift] = useState<StudyShift>('Morning Shift');
  const [area, setArea] = useState<StudyArea>('PSAD');
  const [hours, setHours] = useState<number>(2);
  const [engine, setEngine] = useState<TimerEngine>('pomodoro');
  const [pomodoroPreset, setPomodoroPreset] = useState<PomodoroPresetId>('grind');
  const [customFocusMins, setCustomFocusMins] = useState<number>(40);
  const [customBreakMins, setCustomBreakMins] = useState<number>(8);

  // Break-time Streak Pet & Notes state
  const [breakNoteIdx, setBreakNoteIdx] = useState<number>(0);
  const [breakMemo, setBreakMemo] = useState<string>('');
  const prevPhaseRef = useRef(currentSession.phase);

  // Filter state for answer sheet during active mock exam
  const [answerFilter, setAnswerFilter] = useState<'all' | 'answered' | 'unanswered'>('all');

  // Answer Key state for checking exam
  const [checkingAnswerKey, setCheckingAnswerKey] = useState<Record<number, string>>({});
  const [manualMarks, setManualMarks] = useState<Record<number, boolean>>({}); // item -> isCorrect
  const [examNotes, setExamNotes] = useState<string>('');

  // In-app modal confirmations (prevent window.confirm iframe errors)
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showAbortModal, setShowAbortModal] = useState(false);
  const [isCompletingShift, setIsCompletingShift] = useState(false);

  // Snap / Paste AI Answer Key Modal States
  const [isAutoKeyModalOpen, setIsAutoKeyModalOpen] = useState(false);
  const [autoKeyTab, setAutoKeyTab] = useState<'paste' | 'snap'>('paste');
  const [rawKeyText, setRawKeyText] = useState('');
  const [snappedImagePreview, setSnappedImagePreview] = useState<string | null>(null);
  const [snappedImageMime, setSnappedImageMime] = useState<string>('image/jpeg');
  const [isParsingKey, setIsParsingKey] = useState(false);
  const [parseKeyError, setParseKeyError] = useState('');
  const [loggedWrongItems, setLoggedWrongItems] = useState<Record<number, boolean>>({});

  useModalDismiss(showSubmitModal, () => setShowSubmitModal(false));
  useModalDismiss(showAbortModal, () => setShowAbortModal(false));
  useModalDismiss(isAutoKeyModalOpen, () => setIsAutoKeyModalOpen(false));

  const handleCompleteShift = () => {
    if (isCompletingShift) return;
    setIsCompletingShift(true);
    setTimeout(() => {
      setBreakMemo('');
      completeSession();
      setIsCompletingShift(false);
    }, 450);
  };

  // When shift changes, update recommended areas
  const handleShiftChange = (newShift: StudyShift) => {
    setShift(newShift);
    if (newShift === 'Night Shift') {
      // Retain individual areas or default to PSAD
      if (!['PSAD', 'HPGE', 'MSTE', 'PSAD+MSTE', 'MSTE+HPGE', 'HPGE+PSAD', 'General'].includes(area)) {
        setArea('PSAD');
      }
    } else if (newShift === 'Morning Shift') {
      setArea('PSAD');
    } else if (newShift === 'Afternoon Shift') {
      setArea('HPGE');
    }
  };

  const activePomodoroConfig = useMemo(() => {
    if (pomodoroPreset === 'custom') {
      const f = Math.max(5, Math.min(180, Number(customFocusMins) || 40));
      const b = Math.max(1, Math.min(60, Number(customBreakMins) || 8));
      return { focusMinutes: f, breakMinutes: b, label: `Custom ${f}/${b}` };
    }
    const found = POMODORO_PRESET_OPTIONS.find((p) => p.id === pomodoroPreset) || POMODORO_PRESET_OPTIONS[2];
    return {
      focusMinutes: found.focusMinutes,
      breakMinutes: found.breakMinutes,
      label: `${found.name} ${found.ratio}`,
    };
  }, [pomodoroPreset, customFocusMins, customBreakMins]);

  const selectedPetSpecies = userProfile.petSpecies || 'cat';
  const selectedPetMeta = PET_DETAILS[selectedPetSpecies] || PET_DETAILS.cat;
  const petRank = useMemo(
    () => computePetRankLevel(streak?.currentStreak || 0, studyLogs),
    [streak?.currentStreak, studyLogs]
  );

  // Trigger pet chime & cycle fresh note when transitioning into break phase
  useEffect(() => {
    const prev = prevPhaseRef.current;
    prevPhaseRef.current = currentSession.phase;
    if (currentSession.isActive && currentSession.phase === 'break' && prev !== 'break') {
      petSoundService.playPetSound(selectedPetSpecies, soundSettings);
      setBreakNoteIdx((currentSession.pomodoroCycle || 1) % selectedPetMeta.breakNotes.length);
    }
  }, [currentSession.isActive, currentSession.phase, currentSession.pomodoroCycle, selectedPetSpecies, selectedPetMeta.breakNotes.length, soundSettings]);

  const handleLaunch = () => {
    startSession({
      type: 'study',
      shift,
      area,
      hours,
      engine,
      pomodoroFocusMinutes: engine === 'pomodoro' ? activePomodoroConfig.focusMinutes : undefined,
      pomodoroBreakMinutes: engine === 'pomodoro' ? activePomodoroConfig.breakMinutes : undefined,
      pomodoroPresetLabel: engine === 'pomodoro' ? activePomodoroConfig.label : undefined,
    });
  };

  const formatSeconds = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Initialize or reset answer keys when checking exam starts
  useEffect(() => {
    if (currentSession.isCheckingExam) {
      setCheckingAnswerKey({});
      setManualMarks({});
      setLoggedWrongItems({});
    }
  }, [currentSession.isCheckingExam, currentSession.numberOfItems]);

  // Compute live score during exam checking
  const checkedResults = useMemo(() => {
    if (!currentSession.isCheckingExam) {
      return { total: 0, correct: 0, percentage: 0 };
    }
    const total = currentSession.numberOfItems || 25;
    const userAns = currentSession.userAnswers || {};
    let correctCount = 0;

    for (let i = 1; i <= total; i++) {
      const keyLetter = checkingAnswerKey[i];
      const studentAns = userAns[i];
      const isManual = manualMarks[i];

      if (isManual !== undefined && isManual) {
        correctCount++;
      } else if (isManual === undefined && keyLetter && studentAns && studentAns === keyLetter) {
        correctCount++;
      }
    }

    const percentage = total > 0 ? Number(((correctCount / total) * 100).toFixed(1)) : 0;
    return { total, correct: correctCount, percentage };
  }, [currentSession.isCheckingExam, currentSession.numberOfItems, currentSession.userAnswers, checkingAnswerKey, manualMarks]);

  // Handle setting correct answer key for an item
  const handleSetKeyForItem = (itemIdx: number, letter: string) => {
    setCheckingAnswerKey((prev) => {
      const next = { ...prev };
      if (next[itemIdx] === letter) {
        delete next[itemIdx];
      } else {
        next[itemIdx] = letter;
      }
      return next;
    });
    // Reset manual override so the key selection drives the result
    setManualMarks((prev) => {
      const next = { ...prev };
      delete next[itemIdx];
      return next;
    });
  };

  // Toggle manual mark for an item
  const handleToggleManualMark = (itemIdx: number) => {
    const studentAns = currentSession.userAnswers?.[itemIdx];
    const keyLetter = checkingAnswerKey[itemIdx];
    const isCorrectByKey = Boolean(keyLetter && studentAns && studentAns === keyLetter);
    const currentlyCorrect = manualMarks[itemIdx] !== undefined ? manualMarks[itemIdx] : isCorrectByKey;

    setManualMarks((prev) => ({
      ...prev,
      [itemIdx]: !currentlyCorrect,
    }));
  };

  // Mark all answered items as correct (quick grading helper)
  const handleMarkAllAnsweredCorrect = () => {
    const userAns = currentSession.userAnswers || {};
    const total = currentSession.numberOfItems || 25;
    const newKeys: Record<number, string> = {};
    const newMarks: Record<number, boolean> = {};

    for (let i = 1; i <= total; i++) {
      if (userAns[i]) {
        newKeys[i] = userAns[i];
        newMarks[i] = true;
      }
    }
    setCheckingAnswerKey(newKeys);
    setManualMarks(newMarks);
    showToast('✨ All answered items marked as correct in answer key.');
  };

  const handleResetCheckingKeys = () => {
    setCheckingAnswerKey({});
    setManualMarks({});
    showToast('Reset all answer keys and marks.');
  };

  // Compress camera/upload image safely via canvas for fast tablet upload
  const handleSelectAnswerKeyImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseKeyError('');

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setSnappedImagePreview(compressed);
          setSnappedImageMime('image/jpeg');
        } else {
          setSnappedImagePreview(dataUrl);
          setSnappedImageMime(file.type || 'image/jpeg');
        }
      };
      img.onerror = () => {
        setSnappedImagePreview(dataUrl);
        setSnappedImageMime(file.type || 'image/jpeg');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Call Gemini Hydrogen /api/parse-answer-key to auto-fill checkingAnswerKey
  const handleRunAutoFillKey = async () => {
    const total = currentSession.numberOfItems || 25;
    const choicesCount = currentSession.numberOfChoices === 5 ? 5 : 4;

    if (autoKeyTab === 'paste' && !rawKeyText.trim()) {
      setParseKeyError('Please paste an answer key list first (e.g. "1. A, 2. C, 3. B").');
      return;
    }
    if (autoKeyTab === 'snap' && !snappedImagePreview) {
      setParseKeyError('Please take a photo or choose an image of the answer key.');
      return;
    }

    setIsParsingKey(true);
    setParseKeyError('');

    try {
      const res = await fetch('/api/parse-answer-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText: autoKeyTab === 'paste' ? rawKeyText : '',
          imageBase64: autoKeyTab === 'snap' ? snappedImagePreview : undefined,
          imageMimeType: snappedImageMime,
          totalItems: total,
          numberOfChoices: choicesCount,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setParseKeyError(data?.error || 'Could not parse answer key. Please try again.');
        return;
      }

      const parsedMap: Record<number, string> = data.answerKey || {};
      const parsedKeys = Object.keys(parsedMap).map(Number);

      if (parsedKeys.length === 0) {
        setParseKeyError('No valid item answers (A–E) were detected. Try clearer text or a sharper photo.');
        return;
      }

      setCheckingAnswerKey((prev) => ({
        ...prev,
        ...parsedMap,
      }));
      // Clear manual overrides for parsed items so the auto-filled key scores them cleanly
      setManualMarks((prev) => {
        const next = { ...prev };
        for (const itemNum of parsedKeys) {
          delete next[itemNum];
        }
        return next;
      });

      setIsAutoKeyModalOpen(false);
      showToast(`✨ Auto-filled ${parsedKeys.length} / ${total} answer keys (${data.source === 'gemini-4-hydrogen' ? 'Gemini Hydrogen' : 'Smart Parser'})!`);
    } catch {
      setParseKeyError('Network error reaching the answer-key parser.');
    } finally {
      setIsParsingKey(false);
    }
  };

  // Send missed exam item directly to Problem Ledger in 1 tap
  const handlePushMissedItemToLedger = (itemNum: number, studentAns?: string, correctKey?: string) => {
    const ledgerArea: 'PSAD' | 'HPGE' | 'MSTE' =
      currentSession.area === 'HPGE' || currentSession.area === 'MSTE' ? currentSession.area : 'PSAD';

    const todayStr = getLocalDateString();
    addLedgerEntry({
      area: ledgerArea,
      topic: `${currentSession.examType || 'Mock Exam'} • Item #${itemNum}`,
      difficulty: `Missed question (Answered: ${studentAns || 'None'} | Correct Key: ${correctKey || 'Review Needed'})`,
      solution: examNotes.trim() ? `Context: ${examNotes.trim()}` : 'Review derivation and solution step-by-step.',
      date: todayStr,
      starred: true,
    });
    setLoggedWrongItems((prev) => ({ ...prev, [itemNum]: true }));
    showToast(`📒 Sent Item #${itemNum} to Problem Ledger!`);
  };

  const handleFinalizeExamScore = () => {
    const total = currentSession.numberOfItems || 25;
    recordCheckedExamScore({
      examType: currentSession.examType || 'Practice Problems',
      area: currentSession.area,
      totalItems: total,
      correctItems: checkedResults.correct,
      notes: examNotes.trim() || undefined,
      userAnswers: currentSession.userAnswers,
      answerKey: checkingAnswerKey,
    });
    setView('reports');
  };

  // =========================================================================
  // VIEW 1: ACTIVE SESSION (Clock + Bubble Sheet Scantron OR Checking Screen)
  // =========================================================================
  if (currentSession.isActive) {
    const isMock = currentSession.type === 'mock';
    const isBreak = currentSession.phase === 'break';
    const reducedMotion = soundSettings.reducedMotion;
    const sessionFocusMins = currentSession.pomodoroFocusMinutes || 50;
    const sessionBreakMins = currentSession.pomodoroBreakMinutes || 10;
    const totalPhaseSeconds = isBreak
      ? sessionBreakMins * 60
      : currentSession.engine === 'pomodoro'
      ? sessionFocusMins * 60
      : currentSession.totalDurationSeconds;
    const progressPercent = Math.min(
      100,
      Math.max(0, ((totalPhaseSeconds - currentSession.remainingSeconds) / totalPhaseSeconds) * 100)
    );
    const breakElapsedSeconds = isBreak
      ? Math.max(0, totalPhaseSeconds - currentSession.remainingSeconds)
      : 0;
    const showBreakDialogue =
      isBreak &&
      !isMock &&
      breakElapsedSeconds >= 5 &&
      currentSession.remainingSeconds > 5;

    const numItems = currentSession.numberOfItems || 25;
    const choices = (currentSession.numberOfChoices === 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D']);
    const userAnswers = currentSession.userAnswers || {};
    const answeredCount = Object.keys(userAnswers).length;
    const unansweredCount = Math.max(0, numItems - answeredCount);

    // =========================================================================
    // SUB-VIEW 1B: CHECK EXAM MODE (After clicking Submit Exam)
    // =========================================================================
    if (currentSession.isCheckingExam) {
      const isPassed = checkedResults.percentage >= 70;

      return (
        <div className="max-w-3xl w-full min-w-0 mx-auto space-y-6 animate-in fade-in duration-300">
          <div
            className={`p-4 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden max-w-full transition-colors ${
              isLight
                ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
                : 'bg-zinc-900 border-zinc-800 text-white'
            }`}
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
              <div>
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-500 font-mono text-xs font-bold mb-2">
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>EXAMINATION CHECKING MODE</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {currentSession.examType || 'Examination'} &bull; {currentSession.area}
                </h2>
                <p className={`text-xs font-mono mt-1 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Review your answers, select the answer key or mark items as correct.
                </p>
              </div>

              {/* Live Score Counter Pill */}
              <div
                className={`p-4 rounded-2xl border text-center font-mono shadow-md ${
                  isPassed
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                }`}
              >
                <span className="text-[10px] block uppercase font-bold tracking-wider">Calculated Rating</span>
                <div className="text-2xl sm:text-3xl font-black">
                  {checkedResults.correct} / {checkedResults.total}
                </div>
                <span className="text-xs font-extrabold block">
                  {checkedResults.percentage}% &bull; {isPassed ? 'PASSED 🎯' : 'REVIEW'}
                </span>
              </div>
            </div>

            {/* Answer Key Grid / List */}
            <div className="py-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-sm uppercase tracking-wider font-mono flex items-center space-x-2">
                    <Award className="w-4 h-4 text-amber-500" />
                    <span>Item Review & Answer Key</span>
                  </h3>
                  <p className={`text-xs font-mono mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                    Click a letter to assign the answer key, or toggle the manual check button to mark any item.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setParseKeyError('');
                      setIsAutoKeyModalOpen(true);
                    }}
                    className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-extrabold transition-all cursor-pointer flex items-center space-x-1.5 active:scale-95 ${
                      isLight
                        ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 border border-sky-500/60 shadow-sm'
                        : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 hover:from-sky-300 hover:to-violet-400 text-white shadow-md shadow-indigo-500/25'
                    }`}
                    title="Auto-fill Answer Keys by snapping a photo or pasting text using Gemini Hydrogen"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Snap / Paste Key (AI)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleMarkAllAnsweredCorrect}
                    className="px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-mono text-xs font-bold transition-all cursor-pointer shadow-xs"
                    title="Quickly set student answers as the correct answer key"
                  >
                    Mark All Correct
                  </button>
                  <button
                    type="button"
                    onClick={handleResetCheckingKeys}
                    className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-bold transition-all cursor-pointer ${
                      isLight
                        ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    Reset Keys
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {Array.from({ length: numItems }, (_, idx) => idx + 1).map((itemNum) => {
                  const studentAns = userAnswers[itemNum];
                  const correctKey = checkingAnswerKey[itemNum];
                  const isCorrectByKey = Boolean(correctKey && studentAns && studentAns === correctKey);
                  const isManual = manualMarks[itemNum];
                  const itemIsCorrect = isManual !== undefined ? isManual : isCorrectByKey;

                  return (
                    <div
                      key={itemNum}
                      className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 max-w-full transition-colors ${
                        itemIsCorrect
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : correctKey && studentAns && studentAns !== correctKey
                          ? 'bg-rose-500/10 border-rose-500/30'
                          : isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8]'
                          : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      {/* Left: Item # and student answer */}
                      <div className="flex items-center space-x-3">
                        <span className="w-8 h-8 rounded-xl bg-zinc-800 text-zinc-200 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          #{itemNum}
                        </span>

                        <div className="flex items-center space-x-2">
                          <span className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                            Your Answer:
                          </span>
                          {studentAns ? (
                            <span className="w-7 h-7 rounded-full bg-amber-500 text-black font-extrabold text-xs flex items-center justify-center font-mono shadow-sm">
                              {studentAns}
                            </span>
                          ) : (
                            <span className="text-xs font-mono text-zinc-500 italic">No Answer</span>
                          )}
                        </div>
                      </div>

                      {/* Right: Key selector dot choices + Quick check toggle */}
                      <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 self-end sm:self-auto max-w-full min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className={`text-[10px] font-mono mr-1 hidden md:inline ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                            Correct Key:
                          </span>
                          {choices.map((letter) => {
                            const isSelectedKey = correctKey === letter;
                            return (
                              <button
                                key={letter}
                                type="button"
                                onClick={() => handleSetKeyForItem(itemNum, letter)}
                                className={`w-7 h-7 rounded-full font-mono text-xs font-bold transition-all cursor-pointer ${
                                  isSelectedKey
                                    ? 'bg-emerald-500 text-black shadow-sm scale-105'
                                    : isLight
                                    ? 'bg-[#fdfbf7] border border-[#ded7c8] text-[#28231d] hover:border-emerald-500'
                                    : 'bg-zinc-900 border border-zinc-700 text-zinc-300 hover:border-emerald-500'
                                }`}
                                title={`Set ${letter} as correct key`}
                              >
                                {letter}
                              </button>
                            );
                          })}
                        </div>

                        {/* Quick Manual Checkmark / Cross Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleManualMark(itemNum)}
                          className={`p-1.5 px-2.5 rounded-xl border text-xs font-mono font-bold flex items-center space-x-1 transition-all cursor-pointer ${
                            itemIsCorrect
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                              : isLight
                              ? 'bg-[#fdfbf7] border-[#ded7c8] text-zinc-500 hover:text-zinc-800'
                              : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200'
                          }`}
                          title="Toggle correct / incorrect"
                        >
                          {itemIsCorrect ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                          <span className="text-[11px]">{itemIsCorrect ? 'Correct' : 'Mark'}</span>
                        </button>

                        {/* 1-Tap Push Missed Item to Problem Ledger */}
                        {!itemIsCorrect && (correctKey || studentAns) && (
                          <button
                            type="button"
                            disabled={!!loggedWrongItems[itemNum]}
                            onClick={() => handlePushMissedItemToLedger(itemNum, studentAns, correctKey)}
                            className={`p-1.5 px-2 rounded-xl border text-[10px] font-mono font-bold flex items-center space-x-1 transition-all ${
                              loggedWrongItems[itemNum]
                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-400 cursor-default'
                                : 'bg-zinc-900 border-zinc-700 text-amber-400 hover:border-amber-500 hover:bg-amber-500/10 cursor-pointer'
                            }`}
                            title="Log this missed item straight into Problem Ledger"
                          >
                            <BookMarked className="w-3 h-3" />
                            <span>{loggedWrongItems[itemNum] ? 'Logged' : '+ Ledger'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optional Notes Input */}
            <div className="pt-2">
              <label className={`block text-xs font-mono font-bold mb-1.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                Notes / Topic Covered (Optional)
              </label>
              <input
                type="text"
                value={examNotes}
                onChange={(e) => setExamNotes(e.target.value)}
                placeholder="e.g. Structural Theory, Fluid Statics, Traffic Flow"
                className={`w-full p-3 rounded-xl border font-mono text-xs focus:outline-none focus:border-amber-500 transition-colors ${
                  isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-950 border-zinc-800 text-white'
                }`}
              />
            </div>

            {/* Final Action Buttons */}
            <div className="pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center gap-3">
              <button
                type="button"
                onClick={handleFinalizeExamScore}
                className={`w-full sm:flex-1 py-4 px-6 rounded-2xl font-extrabold font-mono text-sm tracking-wide transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99] ${
                  isLight
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 border border-sky-500/60 shadow-lg shadow-sky-500/20'
                    : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 hover:from-sky-300 hover:to-violet-400 text-white shadow-xl shadow-indigo-500/25'
                }`}
              >
                <Award className="w-5 h-5" />
                <span>RECORD SCORE IN GRADEBOOK ({checkedResults.correct}/{checkedResults.total})</span>
              </button>

              <button
                type="button"
                onClick={cancelExamChecking}
                className={`w-full sm:w-auto py-4 px-5 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer ${
                  isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#6e6558] hover:border-indigo-400 hover:text-[#28231d]'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-sky-400/50 hover:text-white'
                }`}
              >
                Back to Exam Sheet
              </button>

              <button
                type="button"
                onClick={() => setShowAbortModal(true)}
                className={`w-full sm:w-auto py-4 px-5 rounded-2xl border font-mono text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                  isLight
                    ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    : 'bg-zinc-950 border-rose-900/50 text-rose-400 hover:bg-rose-950/40'
                }`}
              >
                <XCircle className="w-4 h-4" />
                <span>Abort Exam</span>
              </button>
            </div>
          </div>

          {/* Abort Confirmation Modal for Checking View */}
          {showAbortModal &&
            typeof document !== 'undefined' &&
            createPortal(
              <div style={{ zIndex: 99999 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade modal-landscape-container">
                <div className="fixed inset-0" onClick={() => setShowAbortModal(false)} />
                <SwipeableModalCard
                  onClose={() => setShowAbortModal(false)}
                  isLight={isLight}
                  className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-5 z-10 modal-landscape-card ${
                    isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-lg font-mono text-rose-500">Abort Examination?</h3>
                      <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                        Discard exam without saving score
                      </p>
                    </div>
                  </div>

                  <p className={`text-xs font-mono leading-relaxed ${isLight ? 'text-[#6e6558]' : 'text-zinc-300'}`}>
                    Are you sure you want to abort this examination? All marked answers will be discarded and no score will be recorded in your Gradebook.
                  </p>

                  <div className="flex items-center space-x-3 pt-2 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => setShowAbortModal(false)}
                      className={`flex-1 py-3 px-4 rounded-xl border font-bold transition-all cursor-pointer ${
                        isLight ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-zinc-50' : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-white'
                      }`}
                    >
                      Resume Review
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAbortModal(false);
                        setBreakMemo('');
                        abortSession();
                      }}
                      className={`flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 font-extrabold transition-all shadow-md shadow-rose-600/30 cursor-pointer ${
                        isLight ? 'text-[#fdfbf7]' : 'text-white'
                      }`}
                    >
                      Yes, Abort Exam
                    </button>
                  </div>
                </SwipeableModalCard>
              </div>,
              document.body
            )}

          {/* Snap / Paste Answer Key Auto-Fill Modal (Gemini Hydrogen) */}
          {isAutoKeyModalOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <div style={{ zIndex: 99999 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade modal-landscape-container">
                <div className="fixed inset-0" onClick={() => setIsAutoKeyModalOpen(false)} />
                <SwipeableModalCard
                  onClose={() => setIsAutoKeyModalOpen(false)}
                  isLight={isLight}
                  className={`relative w-full max-w-lg rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-4 z-10 text-left modal-landscape-card overflow-y-auto max-h-[92vh] ${
                    isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-500 border border-amber-500/40 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-base sm:text-lg font-mono">Snap / Paste Answer Key</h3>
                        <p className={`text-[11px] font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                          Auto-fill {numItems} answer keys ({choices.join(', ')}) instantly
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAutoKeyModalOpen(false)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mode Tabs */}
                  <div className={`grid grid-cols-2 gap-2 p-1 rounded-xl border ${isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoKeyTab('paste');
                        setParseKeyError('');
                      }}
                      className={`py-2 rounded-lg font-mono text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                        autoKeyTab === 'paste'
                          ? 'bg-sky-400 text-slate-950 shadow-sm font-extrabold'
                          : isLight
                          ? 'text-[#6e6558] hover:text-[#28231d]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      <span>Paste Key Text</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoKeyTab('snap');
                        setParseKeyError('');
                      }}
                      className={`py-2 rounded-lg font-mono text-xs font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
                        autoKeyTab === 'snap'
                          ? 'bg-sky-400 text-slate-950 shadow-sm font-extrabold'
                          : isLight
                          ? 'text-[#6e6558] hover:text-[#28231d]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Snap / Upload Photo</span>
                    </button>
                  </div>

                  {autoKeyTab === 'paste' ? (
                    <div className="space-y-2">
                      <label className={`block text-[11px] font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                        PASTE ANSWER KEY TEXT (Supports any format)
                      </label>
                      <textarea
                        rows={5}
                        value={rawKeyText}
                        onChange={(e) => setRawKeyText(e.target.value)}
                        placeholder={'Examples:\n1. A  2. C  3. D  4. B\nor paste: A B C D A C B ...'}
                        className={`w-full p-3 rounded-xl border font-mono text-xs focus:outline-none focus:border-amber-500 ${
                          isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
                        }`}
                      />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label
                        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-5 cursor-pointer transition-all ${
                          isLight
                            ? 'border-[#ded7c8] hover:border-amber-500 bg-[#f5f0e6]/70'
                            : 'border-zinc-800 hover:border-amber-500/60 bg-zinc-900/60'
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleSelectAnswerKeyImage}
                          className="hidden"
                        />
                        {snappedImagePreview ? (
                          <div className="w-full space-y-2 text-center">
                            <img
                              src={snappedImagePreview}
                              alt="Answer key preview"
                              className="max-h-44 mx-auto rounded-xl object-contain border border-amber-500/40"
                            />
                            <span className="text-[11px] font-mono text-amber-500 font-bold block">
                              Tap to retake or choose another photo
                            </span>
                          </div>
                        ) : (
                          <div className="text-center space-y-1.5">
                            <Upload className="w-7 h-7 text-amber-500 mx-auto" />
                            <p className="text-xs font-mono font-bold">Tap to Snap Camera or Upload Screenshot</p>
                            <p className="text-[10px] font-mono text-zinc-500">
                              Reads printed sheets, multi-column PDFs & handwritten keys
                            </p>
                          </div>
                        )}
                      </label>
                    </div>
                  )}

                  {parseKeyError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-mono flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{parseKeyError}</span>
                    </div>
                  )}

                  <div className="flex items-center space-x-2.5 pt-1 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => setIsAutoKeyModalOpen(false)}
                      className={`px-4 py-3 rounded-xl border font-bold cursor-pointer ${
                        isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isParsingKey}
                      onClick={handleRunAutoFillKey}
                      className={`flex-1 py-3 px-4 rounded-xl font-extrabold flex items-center justify-center space-x-2 ${
                        isLight
                          ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-md shadow-sky-500/20'
                          : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 hover:from-sky-300 hover:to-violet-400 text-white shadow-lg shadow-indigo-500/25'
                      } ${isParsingKey ? 'opacity-80 cursor-wait' : 'cursor-pointer'}`}
                    >
                      {isParsingKey ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Extracting Answer Key...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Auto-Fill Key Sheet</span>
                        </>
                      )}
                    </button>
                  </div>
                </SwipeableModalCard>
              </div>,
              document.body
            )}
        </div>
      );
    }

    // =========================================================================
    // SUB-VIEW 1A: ACTIVE CLOCK + CLICKABLE DOT CHOICES (SCANTRON ANSWER SHEET)
    // =========================================================================
    const isStudyLowTime =
      !isBreak && currentSession.remainingSeconds > 0 && currentSession.remainingSeconds < 120;
    const cadenceLabel = isMock
      ? `${numItems} items`
      : currentSession.engine === 'pomodoro'
      ? `Pomodoro ${sessionFocusMins}/${sessionBreakMins} · #${currentSession.pomodoroCycle}`
      : 'Continuous';
    const bracketColor = currentSession.isPaused
      ? 'border-amber-400'
      : isBreak
      ? 'border-emerald-400'
      : isStudyLowTime
      ? 'border-rose-500'
      : 'border-sky-400';
    const headerAccentColor = currentSession.isPaused
      ? 'text-amber-500'
      : isBreak
      ? 'text-emerald-400'
      : isStudyLowTime
      ? 'text-rose-400'
      : isLight
      ? 'text-indigo-700'
      : 'text-sky-400';

    // Clock-matched primary CTA & control styling across all StudySystemClock states
    const clockPrimaryBtnClass = currentSession.isPaused
      ? isLight
        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border border-amber-500/60 shadow-md shadow-amber-500/20'
        : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black shadow-lg shadow-amber-500/25'
      : isBreak
      ? isLight
        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border border-emerald-500/60 shadow-md shadow-emerald-500/20'
        : 'bg-gradient-to-r from-emerald-400 to-sky-400 hover:from-emerald-300 hover:to-sky-300 text-slate-950 shadow-lg shadow-emerald-500/25'
      : isStudyLowTime
      ? isLight
        ? 'bg-rose-400 hover:bg-rose-300 text-slate-950 border border-rose-500/60 shadow-md shadow-rose-500/20'
        : 'bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 shadow-lg shadow-rose-500/25'
      : isMock
      ? isLight
        ? 'bg-indigo-200 hover:bg-indigo-300 text-indigo-950 border border-indigo-400 shadow-md shadow-indigo-500/15'
        : 'bg-gradient-to-r from-amber-400 via-indigo-500 to-sky-400 hover:from-amber-300 hover:to-sky-300 text-slate-950 shadow-lg shadow-indigo-500/25'
      : isLight
      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 border border-sky-500/60 shadow-md shadow-sky-500/20'
      : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 hover:from-sky-300 hover:to-violet-400 text-white shadow-lg shadow-indigo-500/25';

    const clockSecondaryBtnClass = currentSession.isPaused
      ? 'bg-amber-400 hover:bg-amber-300 text-black border-amber-400'
      : isBreak
      ? isLight
        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:border-emerald-500'
        : 'bg-[#091614] border-emerald-500/40 hover:border-emerald-400 text-emerald-300'
      : isStudyLowTime
      ? isLight
        ? 'bg-rose-50 border-rose-300 text-rose-900 hover:border-rose-500'
        : 'bg-[#1a0b12] border-rose-500/45 hover:border-rose-400 text-rose-300'
      : isLight
      ? 'bg-indigo-50 border-indigo-300 text-indigo-950 hover:border-indigo-500'
      : 'bg-[#0e1326] border-sky-500/35 hover:border-sky-400 text-sky-300';

    const clockAccentSolidClass = currentSession.isPaused
      ? 'bg-amber-400 text-black border-amber-400'
      : isBreak
      ? 'bg-emerald-400 text-slate-950 border-emerald-400'
      : isStudyLowTime
      ? 'bg-rose-400 text-slate-950 border-rose-400'
      : 'bg-sky-400 text-slate-950 border-sky-400';

    return (
      <div className="max-w-3xl w-full min-w-0 mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
        <div
          className={`p-5 sm:p-10 rounded-3xl border text-center shadow-2xl relative overflow-hidden max-w-full transition-colors duration-700 ${
            currentSession.isPaused
              ? isLight
                ? 'bg-[#fffaf0] border-amber-300 text-[#28231d]'
                : 'bg-gradient-to-br from-[#19130a] via-[#110e0a] to-[#07070a] border-amber-500/45 text-white'
              : isBreak
              ? isLight
                ? 'bg-[#f4fbf8] border-emerald-300 text-[#28231d]'
                : 'bg-gradient-to-br from-[#0a1916] via-[#091015] to-[#06070b] border-emerald-500/40 text-white'
              : isStudyLowTime
              ? isLight
                ? 'bg-[#fff5f6] border-rose-400/80 text-[#28231d]'
                : 'bg-gradient-to-br from-[#230e17] via-[#110d17] to-[#06060b] border-rose-500/55 text-white'
              : isLight
              ? 'bg-[#f7f9ff] border-indigo-300 text-[#28231d]'
              : 'bg-gradient-to-br from-[#0c1226] via-[#090b16] to-[#06060b] border-sky-500/40 text-white'
          }`}
        >
          {/* Ambient Solo Leveling Aura Wash Inside Container */}
          <div
            className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-700"
            style={{
              background: currentSession.isPaused
                ? 'radial-gradient(circle at 50% 42%, rgba(245, 158, 11, 0.12) 0%, transparent 68%)'
                : isBreak
                ? 'radial-gradient(circle at 50% 42%, rgba(16, 185, 129, 0.14) 0%, rgba(56, 189, 248, 0.06) 45%, transparent 72%)'
                : isStudyLowTime
                ? 'radial-gradient(circle at 50% 42%, rgba(244, 63, 94, 0.18) 0%, rgba(245, 158, 11, 0.08) 50%, transparent 72%)'
                : isLight
                ? 'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.1) 0%, rgba(99, 102, 241, 0.06) 46%, transparent 72%)'
                : 'radial-gradient(circle at 50% 42%, rgba(56, 189, 248, 0.16) 0%, rgba(99, 102, 241, 0.1) 46%, transparent 74%)',
            }}
            aria-hidden="true"
          />

          {/* Solo Leveling System Corner Brackets */}
          <span
            className={`pointer-events-none absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 rounded-tl-md opacity-80 z-20 ${bracketColor}`}
            aria-hidden="true"
          />
          <span
            className={`pointer-events-none absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 rounded-tr-md opacity-80 z-20 ${bracketColor}`}
            aria-hidden="true"
          />
          <span
            className={`pointer-events-none absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 rounded-bl-md opacity-80 z-20 ${bracketColor}`}
            aria-hidden="true"
          />
          <span
            className={`pointer-events-none absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 rounded-br-md opacity-80 z-20 ${bracketColor}`}
            aria-hidden="true"
          />

          {/* Unboxed System Session Header */}
          <div className="relative z-10 space-y-1.5 mb-5">
            <div
              className={`flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-extrabold uppercase tracking-widest ${headerAccentColor}`}
            >
              <span>[ SYSTEM ]</span>
              <span className="opacity-40" aria-hidden="true">&middot;</span>
              <span>
                {isMock
                  ? `${currentSession.examType || 'Examination'} (${numItems} Items)`
                  : currentSession.shift}
              </span>
              <span className="opacity-40" aria-hidden="true">&middot;</span>
              <span>{currentSession.area}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {isBreak
                ? `${sessionBreakMins}-Minute Recharge Break`
                : isMock
                ? `${currentSession.examType || 'Examination Simulation'}`
                : `Deep Study Shift (${currentSession.area})`}
            </h2>

            <p className={`text-xs sm:text-sm font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              {isMock ? (
                <span>
                  Target: {numItems} Items &bull; {currentSession.selectedHours} Hour Examination Window
                </span>
              ) : (
                <span>
                  Engine:{' '}
                  {currentSession.engine === 'pomodoro'
                    ? `Pomodoro (${sessionFocusMins}m / ${sessionBreakMins}m) • Cycle #${currentSession.pomodoroCycle}`
                    : 'Continuous Clock'}{' '}
                  &bull; Target: {currentSession.selectedHours} hrs
                </span>
              )}
            </p>
          </div>

          {/* Focus Clock <-> Break Streak Pet Staged GPU Cross-Fade Stage */}
          <div className="relative z-10 w-full max-w-md mx-auto mb-6 grid grid-cols-1 place-items-center min-h-[340px] sm:min-h-[370px]">
            {/* Layer 1: Solo Leveling System Chrono-Sigil Clock */}
            <div
              aria-hidden={isBreak}
              className={`col-start-1 row-start-1 w-full flex items-center justify-center will-change-[opacity,transform] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                reducedMotion
                  ? 'duration-150 delay-0'
                  : isBreak
                  ? 'duration-[650ms] delay-0'
                  : 'duration-[850ms] delay-[280ms]'
              } ${
                isBreak
                  ? 'opacity-0 scale-95 pointer-events-none select-none'
                  : 'opacity-100 scale-100 pointer-events-auto'
              }`}
            >
              <StudySystemClock
                formattedTime={formatSeconds(currentSession.remainingSeconds)}
                progressPercent={progressPercent}
                isPaused={Boolean(currentSession.isPaused)}
                isBreak={isBreak}
                isMock={isMock}
                isLowTime={isStudyLowTime}
                reducedMotion={Boolean(reducedMotion)}
                isLight={isLight}
                cadenceLabel={cadenceLabel}
                elapsedSeconds={currentSession.elapsedFocusSeconds || 0}
                selectedHours={currentSession.selectedHours}
              />
            </div>

            {/* Layer 2: Homepage Selected Streak Pet Break Companion */}
            <div
              aria-hidden={!isBreak}
              className={`col-start-1 row-start-1 w-full flex flex-col items-center justify-center px-2 will-change-[opacity,transform] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                reducedMotion
                  ? 'duration-150 delay-0'
                  : isBreak
                  ? 'duration-[900ms] delay-[300ms]'
                  : 'duration-[650ms] delay-0'
              } ${
                isBreak
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 scale-95 translate-y-2 pointer-events-none select-none'
              }`}
            >
              {/* Status & Streak Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 mb-2">
                <span className="text-[10px] font-mono font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center gap-1">
                  <Flame className="w-3 h-3 fill-amber-400" />
                  <span>{streak?.currentStreak || 0}d Streak Protected</span>
                </span>
                <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-400 flex items-center gap-1 tabular-nums">
                  <Coffee className="w-3 h-3" />
                  <span>{formatSeconds(currentSession.remainingSeconds)} left</span>
                </span>
              </div>

              {/* Selected Homepage Pet SVG Sprite */}
              <div className="relative flex items-center justify-center my-0.5">
                <div className="absolute -bottom-1 w-28 h-6 rounded-full bg-emerald-400/25 blur-md pointer-events-none" />
                <div
                  className={currentSession.isPaused || reducedMotion ? 'animate-pet-idle' : 'animate-pet-recharged'}
                  title={`${selectedPetMeta.name} • Lv.${petRank.level} ${petRank.title}`}
                >
                  <PetVisualSprite
                    species={selectedPetSpecies}
                    rankLevel={petRank.level}
                    isStudying={false}
                    isOnBreak={true}
                    mood="recharged"
                  />
                </div>
              </div>

              {/* Pet Break Note Dialogue: Appears 5s after break starts, disappears 5s before clock returns */}
              <div
                aria-hidden={!showBreakDialogue}
                className={`w-full mt-2 will-change-[opacity,transform] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  reducedMotion ? 'duration-150' : showBreakDialogue ? 'duration-700' : 'duration-[600ms]'
                } ${
                  showBreakDialogue
                    ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
                    : 'opacity-0 translate-y-2 scale-[0.97] pointer-events-none select-none'
                }`}
              >
                <div
                  className={`w-full p-3 sm:p-3.5 rounded-2xl border text-left shadow-xl space-y-2 ${
                    isLight
                      ? 'bg-emerald-50/90 border-emerald-300 text-[#28231d]'
                      : 'bg-zinc-950/95 border-emerald-500/35 text-zinc-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm">{selectedPetMeta.icon}</span>
                      <span className="text-[11px] font-mono font-black uppercase tracking-wider text-emerald-400 truncate">
                        {selectedPetMeta.name} &bull; Break Notes
                      </span>
                    </div>
                    <button
                      type="button"
                      tabIndex={showBreakDialogue ? 0 : -1}
                      disabled={!showBreakDialogue}
                      onClick={() => setBreakNoteIdx((i) => (i + 1) % selectedPetMeta.breakNotes.length)}
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0 ${
                        isLight
                          ? 'bg-white border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-zinc-900 border-zinc-700 text-emerald-400 hover:bg-zinc-800'
                      }`}
                      title="Show another break note"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>Next Note</span>
                    </button>
                  </div>

                  <p className={`text-xs sm:text-[13px] leading-relaxed font-medium ${isLight ? 'text-[#28231d]' : 'text-zinc-200'}`}>
                    &ldquo;{selectedPetMeta.breakNotes[breakNoteIdx % selectedPetMeta.breakNotes.length]}&rdquo;
                  </p>

                  <input
                    type="text"
                    tabIndex={showBreakDialogue ? 0 : -1}
                    readOnly={!showBreakDialogue}
                    value={breakMemo}
                    onChange={(e) => setBreakMemo(e.target.value)}
                    placeholder="Quick break note: jot what to solve next when the clock returns..."
                    className={`w-full px-2.5 py-1.5 rounded-xl border text-[11px] font-mono focus:outline-none focus:border-emerald-400 ${
                      isLight
                        ? 'bg-white border-emerald-200 text-[#28231d]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-200 placeholder:text-zinc-500'
                    }`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Carry-over Next Focus Objective banner from Break */}
          {!isBreak && breakMemo.trim().length > 0 && (
            <div
              className={`max-w-md mx-auto mb-6 px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left animate-in fade-in duration-300 ${
                isLight
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
              }`}
            >
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-500 block">
                  Next Focus Objective ({selectedPetMeta.name} Reminder)
                </span>
                <p className="text-xs font-mono font-bold truncate">{breakMemo.trim()}</p>
              </div>
              <button
                type="button"
                onClick={() => setBreakMemo('')}
                className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                title="Dismiss memo"
                aria-label="Dismiss next focus objective"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* System Focus Telemetry Strip */}
          <div className="relative z-10 w-full max-w-lg mx-auto mb-7 space-y-3">
            <div
              className={`grid grid-cols-3 divide-x font-mono py-2.5 border-y ${
                isLight
                  ? 'divide-[#ded7c8] border-[#ded7c8]'
                  : 'divide-sky-500/20 border-sky-500/20'
              }`}
            >
              <div className="px-2">
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Focus Logged
                </div>
                <div className="text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                  {formatSeconds(currentSession.elapsedFocusSeconds || 0)}
                </div>
              </div>
              <div className="px-2">
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Phase Charge
                </div>
                <div className="text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                  {Math.round(progressPercent)}%
                </div>
              </div>
              <div className="px-2">
                <div className={`text-[10px] uppercase tracking-wider ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  Shift Target
                </div>
                <div className="text-sm sm:text-base font-extrabold tabular-nums mt-0.5">
                  {currentSession.selectedHours}h
                </div>
              </div>
            </div>

            <div
              className={`w-full h-1.5 rounded-full overflow-hidden ${
                isLight ? 'bg-indigo-100' : 'bg-[#121629]'
              }`}
            >
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.max(0, progressPercent))}%`,
                  background: currentSession.isPaused
                    ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                    : isBreak
                    ? 'linear-gradient(90deg, #10b981, #38bdf8)'
                    : isStudyLowTime
                    ? 'linear-gradient(90deg, #f43f5e, #f59e0b)'
                    : 'linear-gradient(90deg, #38bdf8, #6366f1, #a78bfa)',
                }}
              />
            </div>
          </div>

          {/* Primary Action Controls */}
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-8">
            <button
              onClick={togglePauseSession}
              className={`px-6 py-3.5 rounded-2xl border font-bold font-mono text-sm transition-all flex items-center space-x-2 cursor-pointer shadow-md ${clockSecondaryBtnClass}`}
            >
              {currentSession.isPaused ? <Play className="w-4 h-4 fill-black" /> : <Pause className="w-4 h-4" />}
              <span>{currentSession.isPaused ? 'Resume Timer' : 'Pause Timer'}</span>
            </button>

            {isBreak && !isMock && (
              <button
                type="button"
                onClick={skipBreakPhase}
                className={`px-5 py-3.5 rounded-2xl border font-bold font-mono text-sm transition-all flex items-center space-x-2 cursor-pointer shadow-md ${
                  isLight
                    ? 'bg-emerald-100 border-emerald-400 text-emerald-950 hover:bg-emerald-200'
                    : 'bg-emerald-500/20 border-emerald-400/50 hover:bg-emerald-500/30 text-emerald-300'
                }`}
              >
                <SkipForward className="w-4 h-4" />
                <span>END BREAK</span>
              </button>
            )}

            {/* If Mock Exam: Submit Exam Button */}
            {isMock ? (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className={`px-6 py-3.5 rounded-2xl font-extrabold font-mono text-sm transition-all flex items-center space-x-2 cursor-pointer active:scale-95 ${clockPrimaryBtnClass}`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>SUBMIT EXAM & CHECK</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isCompletingShift}
                onClick={handleCompleteShift}
                className={`px-6 py-3.5 rounded-2xl font-extrabold font-mono text-sm transition-all flex items-center space-x-2 active:scale-95 ${clockPrimaryBtnClass} ${
                  isCompletingShift ? 'opacity-85 cursor-wait' : 'cursor-pointer'
                }`}
              >
                {isCompletingShift ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>LOGGING SHIFT...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>COMPLETE SHIFT</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowAbortModal(true)}
              className={`px-5 py-3.5 rounded-2xl border font-bold font-mono text-sm transition-all flex items-center space-x-2 cursor-pointer ${
                isLight
                  ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-zinc-950 border-rose-900/50 hover:bg-rose-950/40 text-rose-400'
              }`}
            >
              <XCircle className="w-4 h-4" />
              <span>ABORT</span>
            </button>
          </div>

          {/* =========================================================================
              UNDER THE CLOCK: CLICKABLE DOT CHOICES BASED ON NUMBER OF ITEMS & CHOICES
             ========================================================================= */}
          {isMock && (
            <div className="pt-8 border-t border-zinc-800/80 text-left space-y-4">
              {/* Answer Sheet Header & Progress */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-base font-mono flex items-center space-x-2">
                    <FileCheck className="w-4 h-4 text-amber-500" />
                    <span>Scantron Answer Sheet</span>
                  </h3>
                  <p className={`text-xs font-mono mt-0.5 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                    Click your chosen dot choice for each item. You can change your choice anytime before submitting.
                  </p>
                </div>

                {/* Answered progress pill */}
                <div className="flex items-center space-x-2 self-start sm:self-auto font-mono text-xs">
                  <span className={`px-3 py-1 rounded-full border font-bold ${
                    answeredCount === numItems
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                  }`}>
                    {answeredCount} / {numItems} Answered
                  </span>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs max-w-full">
                <button
                  type="button"
                  onClick={() => setAnswerFilter('all')}
                  className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    answerFilter === 'all'
                      ? `${clockAccentSolidClass} font-extrabold`
                      : isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#6e6558]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  All ({numItems})
                </button>
                <button
                  type="button"
                  onClick={() => setAnswerFilter('answered')}
                  className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    answerFilter === 'answered'
                      ? `${clockAccentSolidClass} font-extrabold`
                      : isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#6e6558]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Answered ({answeredCount})
                </button>
                <button
                  type="button"
                  onClick={() => setAnswerFilter('unanswered')}
                  className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    answerFilter === 'unanswered'
                      ? `${clockAccentSolidClass} font-extrabold`
                      : isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#6e6558]'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Unanswered ({unansweredCount})
                </button>
              </div>

              {/* Clickable Dots Answer Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 max-h-[520px] overflow-y-auto pr-1">
                {Array.from({ length: numItems }, (_, idx) => idx + 1)
                  .filter((itemNum) => {
                    const isAns = !!userAnswers[itemNum];
                    if (answerFilter === 'answered') return isAns;
                    if (answerFilter === 'unanswered') return !isAns;
                    return true;
                  })
                  .map((itemNum) => {
                    const selectedChoice = userAnswers[itemNum];

                    return (
                      <div
                        key={itemNum}
                        className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 min-w-0 max-w-full transition-all ${
                          selectedChoice
                            ? isLight
                              ? 'bg-amber-500/10 border-amber-500/30'
                              : 'bg-amber-500/10 border-amber-500/30'
                            : isLight
                            ? 'bg-[#f5f0e6] border-[#ded7c8]'
                            : 'bg-zinc-950 border-zinc-800'
                        }`}
                      >
                        {/* Item Number */}
                        <div className="flex items-center space-x-2.5 shrink-0">
                          <span className={`w-8 h-8 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                            selectedChoice
                              ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                              : isLight
                              ? 'bg-[#ded7c8] text-[#28231d]'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}>
                            {itemNum}
                          </span>
                        </div>

                        {/* Clickable Dot Choices */}
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                          {choices.map((letter) => {
                            const isSelected = selectedChoice === letter;

                            return (
                              <button
                                key={letter}
                                type="button"
                                onClick={() => setUserAnswer(itemNum, letter)}
                                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full font-mono text-xs font-black transition-all cursor-pointer flex items-center justify-center shadow-xs ${
                                  isSelected
                                    ? 'bg-amber-500 text-black scale-110 shadow-md ring-2 ring-amber-400'
                                    : isLight
                                    ? 'bg-[#fdfbf7] border-2 border-[#ded7c8] text-[#6e6558] hover:border-amber-500 hover:text-[#28231d]'
                                    : 'bg-zinc-900 border-2 border-zinc-700 text-zinc-300 hover:border-amber-400 hover:text-white'
                                }`}
                                title={`Select Choice ${letter} for Item #${itemNum}`}
                                aria-label={`Item ${itemNum} Choice ${letter}`}
                              >
                                {letter}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Quick Submit Prompt at Bottom of Sheet */}
              <div className="pt-4 flex flex-wrap items-center justify-between gap-2">
                <span className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                  {answeredCount} of {numItems} items marked
                </span>

                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className={`px-5 py-2.5 rounded-xl font-extrabold font-mono text-xs transition-all flex items-center space-x-1.5 cursor-pointer active:scale-95 ${clockPrimaryBtnClass}`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit & Check Exam</span>
                </button>
              </div>
            </div>
          )}

          {/* Ambient Sound Quick Bar */}
          <div className="pt-6 border-t border-zinc-800/80">
            <div className="flex items-center justify-between text-xs font-mono text-zinc-400 mb-3">
              <span className={`flex items-center space-x-1.5 ${headerAccentColor}`}>
                <Radio className="w-4 h-4" />
                <span className="font-bold">Grind Radio:</span>
              </span>
              <button
                onClick={() => setView('sounds')}
                className="text-zinc-400 hover:text-sky-400 underline cursor-pointer"
              >
                Open Grind Radio &rarr;
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'brown-noise' as AmbientSoundType, label: 'Brown Noise' },
                { id: 'binaural-alpha' as AmbientSoundType, label: 'Binaural 10Hz' },
                { id: 'soft-rain' as AmbientSoundType, label: 'Soft Rain' },
              ].map((sound) => {
                const isPlaying = playingSounds[sound.id];
                return (
                  <button
                    key={sound.id}
                    onClick={() => toggleSound(sound.id)}
                    className={`p-2.5 rounded-xl text-xs font-mono font-bold transition-all border cursor-pointer ${
                      isPlaying
                        ? `${clockAccentSolidClass} shadow-md`
                        : isLight
                        ? 'bg-[#f5f0e6] text-[#28231d] border-[#ded7c8] hover:border-indigo-500'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-sky-500/40'
                    }`}
                  >
                    {isPlaying ? '🔊 ' : '🔇 '}
                    {sound.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit Confirmation Modal */}
        {showSubmitModal &&
          typeof document !== 'undefined' &&
          createPortal(
            <div style={{ zIndex: 99999 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade">
              <div className="fixed inset-0 cursor-pointer" onClick={() => setShowSubmitModal(false)} />
              <SwipeableModalCard
                onClose={() => setShowSubmitModal(false)}
                isLight={isLight}
                className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-5 z-10 text-left ${
                  isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg font-mono">Submit Examination?</h3>
                    <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      Proceed to Answer Sheet Checking Mode
                    </p>
                  </div>
                </div>

                <div className={`p-4 rounded-2xl border space-y-2 font-mono text-xs ${
                  isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="opacity-70">Total Exam Items:</span>
                    <span className="font-bold">{numItems}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="opacity-70">Answered Questions:</span>
                    <span className="font-bold text-amber-500">{answeredCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="opacity-70">Unanswered Questions:</span>
                    <span className={`font-bold ${unansweredCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {unansweredCount}
                    </span>
                  </div>
                </div>

                {unansweredCount > 0 && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>You still have {unansweredCount} unanswered questions. You can submit now to check your work, or go back to answer remaining items.</span>
                  </div>
                )}

                <div className="flex items-center space-x-3 pt-2 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(false)}
                    className={`flex-1 py-3 px-4 rounded-xl border font-bold transition-all cursor-pointer ${
                      isLight ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-zinc-50' : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-white'
                    }`}
                  >
                    Keep Answering
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSubmitModal(false);
                      submitExamForChecking();
                    }}
                    className={`flex-1 py-3 px-4 rounded-xl font-extrabold transition-all cursor-pointer ${clockPrimaryBtnClass}`}
                  >
                    Submit & Check
                  </button>
                </div>
              </SwipeableModalCard>
            </div>,
            document.body
          )}

        {/* Abort Confirmation Modal for Active Session */}
        {showAbortModal &&
          typeof document !== 'undefined' &&
          createPortal(
            <div style={{ zIndex: 99999 }} className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade">
              <div className="fixed inset-0 cursor-pointer" onClick={() => setShowAbortModal(false)} />
              <SwipeableModalCard
                onClose={() => setShowAbortModal(false)}
                isLight={isLight}
                className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-5 z-10 text-left ${
                  isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg font-mono text-rose-500">Abort Session?</h3>
                    <p className={`text-xs font-mono ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                      End current session without saving
                    </p>
                  </div>
                </div>

                <p className={`text-xs font-mono leading-relaxed ${isLight ? 'text-[#6e6558]' : 'text-zinc-300'}`}>
                  Are you sure you want to abort this session? All marked answers and timer progress will be discarded, and no study hours or Gradebook score will be saved.
                </p>

                <div className="flex items-center space-x-3 pt-2 font-mono text-xs">
                  <button
                    type="button"
                    onClick={() => setShowAbortModal(false)}
                    className={`flex-1 py-3 px-4 rounded-xl border font-bold transition-all cursor-pointer ${
                      isLight ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-zinc-50' : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:text-white'
                    }`}
                  >
                    Resume Session
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAbortModal(false);
                      setBreakMemo('');
                      abortSession();
                    }}
                    className={`flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 font-extrabold transition-all shadow-md shadow-rose-600/30 cursor-pointer ${
                      isLight ? 'text-[#fdfbf7]' : 'text-white'
                    }`}
                  >
                    Yes, Abort Session
                  </button>
                </div>
              </SwipeableModalCard>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: SETUP & LAUNCHER FORM
  // =========================================================================
  return (
    <div className="max-w-2xl w-full min-w-0 mx-auto space-y-6 animate-in fade-in duration-300">
      <div
        className={`p-4 sm:p-8 rounded-3xl border shadow-2xl space-y-6 overflow-hidden max-w-full transition-colors ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-zinc-900/90 border-zinc-800 text-white'
        }`}
      >
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-lg bg-sky-500/15 border border-sky-500/35 text-sky-400 font-mono text-[11px] font-bold mb-2">
            <Clock className="w-3.5 h-3.5" />
            <span>GENERAL STUDY TIMER</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
            General Study Shift Timer
          </h2>
          <p className={`text-xs sm:text-sm mt-1 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
            Pick a Pomodoro cadence or continuous stopwatch for distraction-free CELE study shifts.
          </p>
        </div>

        {/* Timer Engine Mode Selector (Pomodoro vs Continuous) */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 p-1 rounded-2xl border ${
            isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
          }`}
        >
          <button
            type="button"
            onClick={() => setEngine('pomodoro')}
            className={`py-3 rounded-xl text-xs sm:text-sm font-bold font-mono transition-all flex items-center justify-center space-x-2 cursor-pointer ${
              engine === 'pomodoro'
                ? isLight
                  ? 'bg-sky-400 text-slate-950 border border-sky-500/60 shadow-md font-extrabold'
                  : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 text-white shadow-md font-extrabold'
                : isLight
                ? 'text-[#6e6558] hover:text-[#28231d]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>
              Pomodoro ({activePomodoroConfig.focusMinutes}m / {activePomodoroConfig.breakMinutes}m)
            </span>
          </button>

          <button
            type="button"
            onClick={() => setEngine('continuous')}
            className={`py-3 rounded-xl text-xs sm:text-sm font-bold font-mono transition-all flex items-center justify-center space-x-2 cursor-pointer ${
              engine === 'continuous'
                ? isLight
                  ? 'bg-sky-400 text-slate-950 border border-sky-500/60 shadow-md font-extrabold'
                  : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 text-white shadow-md font-extrabold'
                : isLight
                ? 'text-[#6e6558] hover:text-[#28231d]'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <HardHat className="w-4 h-4" />
            <span>Continuous Stopwatch</span>
          </button>
        </div>

        {/* POMODORO CADENCE PRESETS */}
        {engine === 'pomodoro' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between gap-2">
              <label className={`text-xs font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                POMODORO CADENCE (FOCUS / BREAK)
              </label>
              <span className="text-[11px] font-mono font-bold text-sky-400">
                {activePomodoroConfig.label}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {POMODORO_PRESET_OPTIONS.map((preset) => {
                const selected = pomodoroPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPomodoroPreset(preset.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? isLight
                          ? 'bg-sky-100 border-sky-500 text-sky-950 shadow-sm'
                          : 'bg-sky-500/15 border-sky-400 text-sky-300 shadow-sm'
                        : isLight
                        ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] hover:border-sky-500'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-sky-500/50'
                    }`}
                  >
                    <div className="font-mono font-black text-xs tabular-nums">{preset.ratio}</div>
                    <div className="font-bold text-[11px] truncate">{preset.name}</div>
                    <div className={`text-[10px] truncate ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
                      {preset.desc}
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setPomodoroPreset('custom')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer col-span-2 sm:col-span-1 ${
                  pomodoroPreset === 'custom'
                    ? isLight
                      ? 'bg-sky-100 border-sky-500 text-sky-950 shadow-sm'
                      : 'bg-sky-500/15 border-sky-400 text-sky-300 shadow-sm'
                    : isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] hover:border-sky-500'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-sky-500/50'
                }`}
              >
                <div className="font-mono font-black text-xs tabular-nums">
                  {customFocusMins} / {customBreakMins}
                </div>
                <div className="font-bold text-[11px] truncate">Custom</div>
                <div className={`text-[10px] truncate ${isLight ? 'text-[#6e6558]' : 'text-zinc-500'}`}>
                  Your pace
                </div>
              </button>
            </div>

            {pomodoroPreset === 'custom' && (
              <div
                className={`p-3 rounded-xl border grid grid-cols-2 gap-3 ${
                  isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
                }`}
              >
                <div className="space-y-1">
                  <label className={`block text-[10px] font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                    FOCUS MINS (5–180)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={180}
                    value={customFocusMins}
                    onChange={(e) => setCustomFocusMins(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono text-sm font-bold tabular-nums focus:outline-none focus:border-amber-500 ${
                      isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-700 text-white'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <label className={`block text-[10px] font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                    BREAK MINS (1–60)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={customBreakMins}
                    onChange={(e) => setCustomBreakMins(Number(e.target.value))}
                    className={`w-full px-3 py-2 rounded-lg border font-mono text-sm font-bold tabular-nums focus:outline-none focus:border-amber-500 ${
                      isLight ? 'bg-white border-[#ded7c8] text-[#28231d]' : 'bg-zinc-900 border-zinc-700 text-white'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* STUDY SHIFT OPTIONS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in duration-200">
          <div className="space-y-2">
            <label className={`block text-xs font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              STUDY SHIFT
            </label>
            <select
              value={shift}
              onChange={(e) => handleShiftChange(e.target.value as StudyShift)}
              className={`w-full p-3.5 rounded-xl border font-mono text-sm focus:outline-none focus:border-amber-500 ${
                isLight
                  ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-700 text-white'
              }`}
            >
              <option value="Morning Shift">Morning Shift (Fresh Mind)</option>
              <option value="Afternoon Shift">Afternoon Shift (Problem Solving)</option>
              <option value="Night Shift">Night Shift (Combined Review &amp; Individual)</option>
              <option value="Custom Simulation">Custom Focus Block</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className={`block text-xs font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              CELE SUBJECT CLUSTER
            </label>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value as StudyArea)}
              className={`w-full p-3.5 rounded-xl border font-mono font-bold text-sm focus:outline-none focus:border-amber-500 ${
                isLight
                  ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-700 text-amber-400'
              }`}
            >
              {shift === 'Night Shift' ? (
                <>
                  <optgroup label="Three Individual Subject Clusters">
                    <option value="PSAD">PSAD (Principles of Structural Analysis &amp; Design - 35%)</option>
                    <option value="HPGE">HPGE (Hydraulics &amp; Geotechnical Engineering - 30%)</option>
                    <option value="MSTE">MSTE (Math, Surveying &amp; Transportation - 35%)</option>
                  </optgroup>
                  <optgroup label="Combined Subject Clusters">
                    <option value="PSAD+MSTE">PSAD + MSTE Combined</option>
                    <option value="MSTE+HPGE">MSTE + HPGE Combined</option>
                    <option value="HPGE+PSAD">HPGE + PSAD Combined</option>
                    <option value="General">All 3 Clusters (General Review)</option>
                  </optgroup>
                </>
              ) : (
                <>
                  <option value="PSAD">PSAD (Principles of Structural Analysis &amp; Design)</option>
                  <option value="HPGE">HPGE (Hydraulics &amp; Geotechnical Engg)</option>
                  <option value="MSTE">MSTE (Math, Surveying &amp; Transportation)</option>
                </>
              )}
            </select>
          </div>
        </div>

        {/* Duration Selector */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className={`block text-xs font-mono font-bold ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              STUDY DURATION [1 - 5 HOURS]
            </label>
            <span className={`text-xs font-mono font-bold ${isLight ? 'text-indigo-700' : 'text-sky-400'}`}>
              {hours} Hour(s) Session
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5">
            {[1, 2, 3, 4, 5].map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHours(h)}
                className={`py-3 rounded-xl border font-mono font-extrabold text-sm transition-all cursor-pointer ${
                  hours === h
                    ? 'bg-sky-400 text-slate-950 border-sky-300 shadow-md shadow-sky-500/20'
                    : isLight
                    ? 'bg-[#f5f0e6] text-[#6e6558] border-[#ded7c8] hover:border-sky-500'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-sky-500/50 hover:text-white'
                }`}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleLaunch}
          className={`w-full py-4 rounded-2xl font-black font-mono text-base tracking-wide transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99] ${
            isLight
              ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 border border-sky-500/60 shadow-lg shadow-sky-500/20'
              : 'bg-gradient-to-r from-sky-400 via-indigo-500 to-violet-500 hover:from-sky-300 hover:to-violet-400 text-white shadow-xl shadow-indigo-500/25'
          }`}
        >
          <Zap className="w-5 h-5 fill-current" />
          <span>START GENERAL STUDY SHIFT 🚀</span>
        </button>
      </div>
    </div>
  );
};
