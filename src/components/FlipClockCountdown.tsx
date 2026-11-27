import React, { useState, useEffect, useRef } from 'react';
import { Clock, Sparkles, Edit3 } from 'lucide-react';
import { soundEngine } from '../services/soundEngine';

interface FlipClockCountdownProps {
  targetDateString: string;
  onEditDate?: () => void;
  isLight?: boolean;
  soundEnabled?: boolean;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

interface FlipCardProps {
  currentValue: number;
  label: string;
  padLength?: number;
  isLight?: boolean;
  soundEnabled?: boolean;
  forceFlipTrigger?: number;
}

/**
 * Single Mechanical Split-Flap Digit Card Component
 * Uses pure CSS 3D transforms & keyframes for smooth 60fps GPU-accelerated flipping.
 * Optimized for fluid responsiveness across tablets (portrait & landscape) and mobile.
 */
const FlipCard: React.FC<FlipCardProps> = ({
  currentValue,
  label,
  padLength = 2,
  isLight = false,
  soundEnabled = false,
  forceFlipTrigger = 0,
}) => {
  const [displayedValue, setDisplayedValue] = useState(currentValue);
  const [incomingValue, setIncomingValue] = useState(currentValue);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipId, setFlipId] = useState(0);

  const prevValueRef = useRef(currentValue);
  const prevTriggerRef = useRef(forceFlipTrigger);
  const pendingValueRef = useRef(currentValue);
  const soundEnabledRef = useRef(soundEnabled);
  const flipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  // Trigger flip animation cleanly without losing settle callback on StrictMode / sound toggles
  useEffect(() => {
    const valueChanged = currentValue !== prevValueRef.current;
    const forceTriggered = forceFlipTrigger !== prevTriggerRef.current && forceFlipTrigger > 0;

    if (!valueChanged && !forceTriggered) return;

    const previousSettled = pendingValueRef.current;
    prevValueRef.current = currentValue;
    prevTriggerRef.current = forceFlipTrigger;
    pendingValueRef.current = currentValue;

    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }

    // Ensure bottom static half shows the immediate previous value before starting the new flip
    setDisplayedValue(forceTriggered && !valueChanged ? currentValue : previousSettled);
    setIncomingValue(currentValue);
    setFlipId((id) => id + 1);
    setIsFlipping(true);

    if (soundEnabledRef.current) {
      soundEngine.playFlipTick(0.2);
    }

    flipTimerRef.current = window.setTimeout(() => {
      setDisplayedValue(currentValue);
      setIsFlipping(false);
      flipTimerRef.current = null;
    }, 430);
  }, [currentValue, forceFlipTrigger]);

  const currentFormatted = String(displayedValue).padStart(padLength, '0');
  const nextFormatted = String(incomingValue).padStart(padLength, '0');
  const isThreeDigits = padLength > 2 || incomingValue > 99 || displayedValue > 99;
  const digitSizeClass = isThreeDigits
    ? 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl'
    : 'text-2xl sm:text-4xl md:text-5xl lg:text-[3.35rem]';
  const cardBgClass = isLight ? 'bg-[#181614]' : 'bg-[#0a0a0d]';

  return (
    <div className="flex flex-col items-center select-none flex-1 min-w-0 max-w-[7.2rem] sm:max-w-[8rem]">
      {/* 3D Perspective Card Container */}
      <div
        className={`relative flip-perspective rounded-2xl shadow-2xl border transition-colors flex flex-col justify-center items-center w-full ${
          isLight
            ? 'bg-[#181614] text-amber-400 border-amber-900/40 shadow-stone-400/25'
            : 'bg-[#0a0a0d] text-amber-400 border-zinc-800 shadow-black'
        }`}
        style={{
          maxWidth: isThreeDigits ? '7.2rem' : '6.2rem',
          height: 'clamp(4rem, 7.5vw, 6rem)',
        }}
      >
        {/* 1. STATIC UPPER CARD (Next value top half) */}
        <div className={`absolute inset-x-0 top-0 h-1/2 rounded-t-2xl overflow-hidden border-b border-black/80 ${cardBgClass}`}>
          <div className="w-full h-[200%] flex items-center justify-center bg-gradient-to-b from-white/[0.06] to-transparent">
            <span
              className={`flip-clock-digit font-mono font-black tabular-nums ${digitSizeClass} tracking-tight leading-none text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] px-1`}
            >
              {nextFormatted}
            </span>
          </div>
          <div className="absolute inset-x-0 top-0 h-[1px] bg-white/25" />
        </div>

        {/* 2. STATIC LOWER CARD (Current value bottom half) */}
        <div className={`absolute inset-x-0 bottom-0 h-1/2 rounded-b-2xl overflow-hidden ${cardBgClass}`}>
          <div className="w-full h-[200%] -translate-y-1/2 flex items-center justify-center bg-gradient-to-t from-black/45 to-transparent">
            <span
              className={`flip-clock-digit font-mono font-black tabular-nums ${digitSizeClass} tracking-tight leading-none text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] px-1`}
            >
              {currentFormatted}
            </span>
          </div>
        </div>

        {/* 3. ANIMATED FLIPPING TOP LEAF (Falls forward 0deg -> -90deg) */}
        {isFlipping && (
          <div
            key={`top-leaf-${flipId}`}
            className={`absolute inset-x-0 top-0 h-1/2 rounded-t-2xl overflow-hidden border-b border-black/90 flip-card-top-leaf z-20 ${cardBgClass}`}
          >
            <div className="w-full h-[200%] flex items-center justify-center bg-gradient-to-b from-white/[0.06] to-transparent">
              <span
                className={`flip-clock-digit font-mono font-black tabular-nums ${digitSizeClass} tracking-tight leading-none text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] px-1`}
              >
                {currentFormatted}
              </span>
            </div>
            <div className="absolute inset-0 bg-black/10 pointer-events-none" />
            <div className="absolute inset-x-0 top-0 h-[1px] bg-white/20" />
          </div>
        )}

        {/* 4. ANIMATED FLIPPING BOTTOM LEAF (Unfolds down 90deg -> 0deg) */}
        {isFlipping && (
          <div
            key={`bottom-leaf-${flipId}`}
            className={`absolute inset-x-0 bottom-0 h-1/2 rounded-b-2xl overflow-hidden flip-card-bottom-leaf z-30 ${cardBgClass}`}
          >
            <div className="w-full h-[200%] -translate-y-1/2 flex items-center justify-center bg-gradient-to-t from-black/45 to-transparent">
              <span
                className={`flip-clock-digit font-mono font-black tabular-nums ${digitSizeClass} tracking-tight leading-none text-amber-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] px-1`}
              >
                {nextFormatted}
              </span>
            </div>
            <div className="absolute inset-x-0 top-0 h-[1px] bg-black/80" />
          </div>
        )}

        {/* Horizontal Split Line Hinge Slit */}
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-black/95 pointer-events-none z-40 shadow-[0_1px_1px_rgba(255,255,255,0.06)]" />

        {/* Inset Mechanical Side Notch Hinge Pins */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 sm:w-2 h-2 sm:h-2.5 rounded-r-sm bg-zinc-600 border-r border-black z-50 shadow-sm" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 sm:w-2 h-2 sm:h-2.5 rounded-l-sm bg-zinc-600 border-l border-black z-50 shadow-sm" />
      </div>

      {/* Card Unit Label */}
      <span
        className={`text-[10px] sm:text-xs md:text-sm font-mono font-extrabold uppercase tracking-wider mt-1.5 sm:mt-2 ${
          isLight ? 'text-stone-600' : 'text-zinc-400'
        }`}
      >
        {label}
      </span>
    </div>
  );
};

export const FlipClockCountdown: React.FC<FlipClockCountdownProps> = ({
  targetDateString,
  onEditDate,
  isLight = false,
  soundEnabled: controlledSoundEnabled,
}) => {
  // Fallback Flip Sound state with localStorage persistence when uncontrolled
  const [fallbackSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('cele_flip_sound_enabled');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const soundEnabled =
    controlledSoundEnabled !== undefined ? controlledSoundEnabled : fallbackSoundEnabled;

  // Manual trigger for testing flip motion
  const [manualFlipCount, setManualFlipCount] = useState(0);

  const parseTargetDate = (dateStr: string): Date => {
    if (!dateStr) {
      const now = new Date();
      const currentYear = now.getFullYear();
      const targetYear = now.getMonth() >= 10 ? currentYear + 1 : currentYear;
      return new Date(targetYear, 10, 14, 7, 0, 0);
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(y, m - 1, d, 7, 0, 0); // 7:00 AM local time on target day
    }

    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date(new Date().getFullYear() + 1, 10, 14, 7, 0, 0) : d;
  };

  const calculateTime = (): TimeRemaining => {
    const now = new Date();
    const target = parseTargetDate(targetDateString);
    const diff = target.getTime() - now.getTime();

    if (diff <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return { days, hours, minutes, seconds, totalMs: diff };
  };

  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining>(calculateTime);

  useEffect(() => {
    let timeoutId: number | null = null;
    let cancelled = false;

    const tickAligned = () => {
      if (cancelled) return;
      setTimeRemaining(calculateTime());
      const nowMs = Date.now();
      const targetMs = parseTargetDate(targetDateString).getTime();
      const diffMs = Math.max(0, targetMs - nowMs);
      // Align next tick precisely to when diffMs crosses its next 1000ms boundary
      const msUntilNextBoundary = diffMs > 0 ? (diffMs % 1000) || 1000 : 1000;
      timeoutId = window.setTimeout(tickAligned, msUntilNextBoundary + 15);
    };

    const handleResume = () => {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      tickAligned();
    };

    tickAligned();
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    return () => {
      cancelled = true;
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [targetDateString]);

  const handleTestFlip = () => {
    setManualFlipCount((c) => c + 1);
  };

  return (
    <div
      id="cele-flip-clock"
      className={`p-4 sm:p-6 rounded-2xl border shadow-xl flex flex-col justify-between fluid-card transition-all relative overflow-hidden w-full ${
        isLight
          ? 'bg-white/95 border-stone-200 text-[#28231d]'
          : 'bg-zinc-950/90 border-zinc-800 text-white'
      }`}
    >
      {/* Header Info & Controls */}
      <div className="flex flex-wrap items-center justify-between mb-3.5 gap-2 min-w-0">
        <div className="flex items-center space-x-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
            <Clock className="w-3.5 h-3.5" />
          </div>
          <span
            className={`text-xs font-mono font-extrabold uppercase tracking-wider truncate ${
              isLight ? 'text-stone-800' : 'text-zinc-200'
            }`}
          >
            Board Exam Countdown
          </span>
        </div>

        {/* Action Controls: Test Flip & Edit Date/Audio */}
        <div className="flex items-center space-x-1.5 shrink-0">
          {/* Test Flip Trigger Button */}
          <button
            type="button"
            onClick={handleTestFlip}
            className={`px-2 py-1.5 rounded-lg border text-[10px] font-mono font-bold flex items-center space-x-1 transition-all cursor-pointer ${
              isLight
                ? 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-700'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-300 hover:text-amber-400'
            }`}
            title="Preview mechanical flip animation"
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span className="hidden sm:inline">Flip</span>
          </button>

          {/* Edit Target Date & Countdown Sound Button */}
          {onEditDate && (
            <button
              type="button"
              onClick={onEditDate}
              className="p-1.5 rounded-lg border border-transparent hover:border-zinc-700 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
              title="Edit target board exam date & countdown sound"
              aria-label="Edit exam date and countdown sound"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mechanical Flipping Clock Cards Row */}
      <div className="flex items-center justify-center gap-2 sm:gap-3.5 md:gap-4 py-1.5 w-full max-w-full">
        {/* Days Card */}
        <FlipCard
          currentValue={timeRemaining.days}
          label="Days"
          padLength={timeRemaining.days > 99 ? 3 : 2}
          isLight={isLight}
          soundEnabled={soundEnabled}
          forceFlipTrigger={manualFlipCount}
        />

        {/* Colon Separator */}
        <div className="flex flex-col justify-center space-y-2 pb-5 sm:pb-6 shrink-0 px-0.5 sm:px-1">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
        </div>

        {/* Hours Card */}
        <FlipCard
          currentValue={timeRemaining.hours}
          label="Hours"
          padLength={2}
          isLight={isLight}
          soundEnabled={soundEnabled}
          forceFlipTrigger={manualFlipCount}
        />

        {/* Colon Separator */}
        <div className="flex flex-col justify-center space-y-2 pb-5 sm:pb-6 shrink-0 px-0.5 sm:px-1">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
        </div>

        {/* Minutes Card */}
        <FlipCard
          currentValue={timeRemaining.minutes}
          label="Mins"
          padLength={2}
          isLight={isLight}
          soundEnabled={soundEnabled}
          forceFlipTrigger={manualFlipCount}
        />

        {/* Colon Separator */}
        <div className="flex flex-col justify-center space-y-2 pb-5 sm:pb-6 shrink-0 px-0.5 sm:px-1">
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
          <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
        </div>

        {/* Seconds Card */}
        <FlipCard
          currentValue={timeRemaining.seconds}
          label="Secs"
          padLength={2}
          isLight={isLight}
          soundEnabled={soundEnabled}
          forceFlipTrigger={manualFlipCount}
        />
      </div>
    </div>
  );
};
