import React, { useState, useEffect, useMemo, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { PetSpecies } from '../types';
import {
  Sparkles,
  Heart,
  MessageSquare,
  Award,
  Shield,
  Headphones,
  Coffee,
  Zap,
  AlertTriangle,
  BatteryCharging,
  Smile,
} from 'lucide-react';
import { petSoundService } from '../services/petSoundService';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';

interface StudyPetProps {
  accomplishmentTrigger?: {
    id: string;
    text: string;
    timestamp: number;
  } | null;
}

interface PetRankTier {
  level: number;
  title: string;
  badgeColor: string;
  hatAccent: string;
  nextThresholdDays: number;
}

export type PetMood = 'calm' | 'focused' | 'stressed' | 'recharged';

export const StudyPet: React.FC<StudyPetProps> = ({ accomplishmentTrigger }) => {
  const {
    userProfile,
    activeThemeId,
    updateUserProfile,
    soundSettings,
    streak,
    studyLogs,
    currentSession,
  } = useApp();

  const rawPet = userProfile.petSpecies || 'cat';
  const currentPet: PetSpecies = PET_DETAILS[rawPet] ? rawPet : 'cat';
  const isShadowPet =
    currentPet === 'beru' ||
    currentPet === 'igris' ||
    currentPet === 'tank' ||
    currentPet === 'iron' ||
    currentPet === 'tusk' ||
    currentPet === 'bellion';
  const isLight = isLightTheme(activeThemeId);

  const [isBouncing, setIsBouncing] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [currentLine, setCurrentLine] = useState('');
  const [dialogueType, setDialogueType] = useState<'greeting' | 'accomplishment' | 'poke'>('greeting');
  const [dialogueKey, setDialogueKey] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastBreakTimestamp, setLastBreakTimestamp] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('cele_pet_last_break_v1');
      if (saved) {
        const parsed = Number(saved);
        return Number.isFinite(parsed) ? parsed : null;
      }
    } catch {}
    return null;
  });
  const [moodTick, setMoodTick] = useState<number>(() => Date.now());

  useModalDismiss(isModalOpen, () => setIsModalOpen(false));

  // Refresh time-windowed mood calculations cleanly every 30s
  useEffect(() => {
    const interval = window.setInterval(() => {
      setMoodTick(Date.now());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  // Determine Time of Day (reactive to 30s moodTick)
  const timeSlot = useMemo<'morning' | 'afternoon' | 'night'>(() => {
    const hour = new Date(moodTick).getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    return 'night';
  }, [moodTick]);

  // Compute Today Hours, Total Hours & Pet Evolution Rank
  const todayKey = (() => {
    const now = new Date(moodTick);
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  })();

  const { todayHours, totalHours, rankTier, xpPercent } = useMemo(() => {
    let tHours = 0;
    let sumHours = 0;
    for (const log of studyLogs) {
      if (log.isDeleted) continue;
      sumHours += log.hours || 0;
      if (log.date === todayKey) tHours += log.hours || 0;
    }

    const sDays = streak?.currentStreak || 0;

    let tier: PetRankTier;
    let nextXpPct = 0;

    if (sDays >= 100 || sumHours >= 200) {
      tier = {
        level: 4,
        title: 'Board Topnotcher',
        badgeColor: 'text-yellow-400 bg-yellow-500/15 border-yellow-400/50',
        hatAccent: '#fbbf24',
        nextThresholdDays: 200,
      };
      nextXpPct = Math.min(100, Math.round((sDays / 200) * 100));
    } else if (sDays >= 30 || sumHours >= 80) {
      tier = {
        level: 3,
        title: 'Senior Specialist',
        badgeColor: 'text-amber-400 bg-amber-500/15 border-amber-500/40',
        hatAccent: '#f97316',
        nextThresholdDays: 100,
      };
      nextXpPct = Math.min(100, Math.round(((sDays - 30) / 70) * 100));
    } else if (sDays >= 7 || sumHours >= 20) {
      tier = {
        level: 2,
        title: 'Field Engineer',
        badgeColor: 'text-sky-400 bg-sky-500/15 border-sky-500/40',
        hatAccent: '#0ea5e9',
        nextThresholdDays: 30,
      };
      nextXpPct = Math.min(100, Math.round(((sDays - 7) / 23) * 100));
    } else {
      tier = {
        level: 1,
        title: 'Apprentice Cadet',
        badgeColor: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/40',
        hatAccent: '#eab308',
        nextThresholdDays: 7,
      };
      nextXpPct = Math.min(100, Math.round((Math.max(sDays, sumHours / 3) / 7) * 100));
    }

    return {
      todayHours: Number(tHours.toFixed(1)),
      totalHours: Number(sumHours.toFixed(1)),
      rankTier: tier,
      xpPercent: Math.max(8, nextXpPct),
    };
  }, [studyLogs, streak?.currentStreak, todayKey]);

  const dailyGoalHours = userProfile.dailyGoalHours || 4;
  const isStudyingLive = currentSession.isActive && !currentSession.isPaused && currentSession.phase === 'focus';
  const isOnBreak = currentSession.isActive && currentSession.phase === 'break';

  // Track real break phases & pauses after study so mood fluctuates smoothly into 'recharged'
  const prevPhaseRef = useRef(currentSession.phase);
  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = currentSession.phase;

    if (isOnBreak || (prevPhase === 'break' && currentSession.phase === 'focus')) {
      const now = Date.now();
      setLastBreakTimestamp(now);
      try {
        localStorage.setItem('cele_pet_last_break_v1', String(now));
      } catch {}
    }
  }, [isOnBreak, currentSession.phase]);

  // Compute dynamic Pet Mood & Focus Stamina from study duration + breaks
  const { mood, moodMeta, staminaPct, uninterruptedFocusMins } = useMemo(() => {
    const elapsedSec = currentSession.elapsedFocusSeconds || 0;
    const focusMins = currentSession.pomodoroFocusMinutes || 50;
    const cycleOffsetSec =
      currentSession.engine === 'pomodoro'
        ? Math.max(0, (currentSession.pomodoroCycle || 1) - 1) * focusMins * 60
        : 0;
    const currentStretchMins = Math.max(0, Math.round((elapsedSec - cycleOffsetSec) / 60));
    const effectiveTodayHours = todayHours + (currentSession.isActive ? elapsedSec / 3600 : 0);

    const msSinceBreak = lastBreakTimestamp ? Math.max(0, moodTick - lastBreakTimestamp) : Infinity;
    const recentlyRecharged = msSinceBreak <= 10 * 60 * 1000;

    const isMockCrunch =
      currentSession.isActive &&
      currentSession.type === 'mock' &&
      currentSession.phase === 'focus' &&
      currentSession.remainingSeconds <= 15 * 60;

    const isLongStretchStress = isStudyingLive && currentStretchMins >= 45;
    const isOverworkStress =
      effectiveTodayHours >= Math.max(dailyGoalHours * 1.35, 6) &&
      msSinceBreak > 45 * 60 * 1000 &&
      !isOnBreak;

    let computedMood: PetMood = 'calm';
    if (isOnBreak || (recentlyRecharged && currentStretchMins < 25 && !isMockCrunch)) {
      computedMood = 'recharged';
    } else if (isMockCrunch || isLongStretchStress || isOverworkStress) {
      computedMood = 'stressed';
    } else if (isStudyingLive) {
      computedMood = 'focused';
    }

    // Stamina reflects how rested vs strained the pet is (0–100%)
    const baseDrain = currentStretchMins * 1.45 + Math.max(0, effectiveTodayHours - dailyGoalHours * 0.5) * 8;
    const breakBoost = isOnBreak ? 35 : recentlyRecharged ? 25 : 0;
    const computedStamina = Math.max(12, Math.min(100, Math.round(96 - baseDrain + breakBoost)));

    const metaMap: Record<
      PetMood,
      {
        label: string;
        pillClass: string;
        glowClass: string;
        hint: string;
      }
    > = {
      calm: {
        label: 'Calm',
        pillClass: 'bg-zinc-500/15 border-zinc-500/35 text-zinc-300',
        glowClass: 'bg-amber-500/15',
        hint: 'Steady baseline energy — ready for the next study block.',
      },
      focused: {
        label: 'Focused',
        pillClass: 'bg-amber-500/20 border-amber-500/45 text-amber-400',
        glowClass: 'bg-amber-500/30 animate-pulse',
        hint: `${currentStretchMins}m deep focus stretch — pacing cleanly.`,
      },
      stressed: {
        label: 'Stressed',
        pillClass: 'bg-rose-500/20 border-rose-500/50 text-rose-400 animate-pulse',
        glowClass: 'bg-rose-500/30 animate-pulse',
        hint: isMockCrunch
          ? 'Final 15-min exam crunch! Stay composed and trust your pace.'
          : `${currentStretchMins > 0 ? `${currentStretchMins}m` : `${todayHours}h`} intense grind — take a break soon!`,
      },
      recharged: {
        label: 'Recharged',
        pillClass: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
        glowClass: 'bg-emerald-400/30 animate-pulse',
        hint: isOnBreak
          ? 'Recharging on break — spinning with fresh recall energy!'
          : 'Post-break bounce! Fresh mind ready for problem sets.',
      },
    };

    return {
      mood: computedMood,
      moodMeta: metaMap[computedMood],
      staminaPct: computedStamina,
      uninterruptedFocusMins: currentStretchMins,
    };
  }, [
    currentSession.elapsedFocusSeconds,
    currentSession.engine,
    currentSession.pomodoroCycle,
    currentSession.isActive,
    currentSession.type,
    currentSession.phase,
    currentSession.remainingSeconds,
    todayHours,
    dailyGoalHours,
    lastBreakTimestamp,
    moodTick,
    isOnBreak,
    isStudyingLive,
  ]);

  // Pet Dialogue Database
  const DIALOGUES = useMemo<
    Record<
      PetSpecies,
      {
        morning: string[];
        afternoon: string[];
        night: string[];
        accomplishments: string[];
        pokes: string[];
      }
    >
  >(
    () => ({
      cat: {
        morning: [
          'Good morning Engr.! Purr-fect time for structural design! 🌅',
          'Coffee ready, pencil sharp! Let’s crush the morning shift! ☕',
          'Rise and grind! Steel & Concrete formulas await our review! 📐',
        ],
        afternoon: [
          'Afternoon drill time! Don’t let the food coma win, Hydraulics is calling! 🌊',
          'Midday check! Fluid mechanics & soil relations are waiting! 💧',
          'Keep that steady focus, Engr.! Halfway through today’s grind! ☀️',
        ],
        night: [
          'Night recall shift! Memorize those formulas and definitions before bed! 🌙',
          'Late night dedication makes topnotchers! Reviewing terms with you! ✨',
          'Quiet night, deep recall. You’re closer to that license every single day! 🕯️',
        ],
        accomplishments: [
          'Meow-velous! 🌟 Another topic down! One step closer to Engr.!',
          'Purr-fect focus! That’s how topnotchers are built! 🏆',
          'Task checked! Your hard hat is shining brighter, Engr.! 👷‍♂️',
          'Outstanding grind! Keep this unstoppable momentum going! 🎯',
        ],
        pokes: [
          'Purrrr! I believe in you, future Civil Engineer! 🐾',
          'Head scratches recharge my structural engineering intuition! 🏗️',
          'Together we will top the board exam! Padayon! 🥇',
        ],
      },
      dog: {
        morning: [
          'Woof! Good morning Engr.! Let’s fetch that license! 🎾',
          'Barks of encouragement! Morning focus is the key to top grades! ☀️',
          'Tail wagging at 100%! Ready to solve those trusses and beams! 🦺',
        ],
        afternoon: [
          'Arf! Afternoon power hour! Don’t let up on the problem solving! ⚡',
          'Hydrate and solve! Fluid pressure and flow problems can’t stop us! 🌊',
          'Paws on the calculator! You’re doing amazing today Engr.! 🦴',
        ],
        night: [
          'Woof! Night endurance shift! Memorizing terms with full loyalty! 🌙',
          'Loyal companion on duty! Let’s lock down those Surveying terms! 🔭',
          'Rest well soon, but first: nail that night recall drill! 💤',
        ],
        accomplishments: [
          'WOOF WOOF! 🎉 You crushed that task! I’m doing happy zoomies!',
          'PAWS UP! 🥇 Topnotcher energy right there! Keep going!',
          'YES! Another topic eliminated! That board exam won’t know what hit it! 🔥',
          'Good job Engr.! That’s how high scores are earned! 🏆',
        ],
        pokes: [
          'Woof! You’ve got the heart of a champion engineer! 💛',
          'Give me a paw! We are passing in one take! 🐾',
          'Always by your side through every single equation! 🐶',
        ],
      },
      bird: {
        morning: [
          'Chirp chirp! Early bird gets the top 1 ranking! Rise and fly! ☀️',
          'Tweet! Clear morning skies for clear engineering calculations! 🌤️',
          'Wings spread for morning study! Let’s master mechanics! 🪶',
        ],
        afternoon: [
          'Afternoon flight! Soaring through hydraulics & soil mechanics! 🌊',
          'Chirp! Keep your altitude high, stay sharp through the afternoon! 💧',
          'Pecking away at difficult problems, one step at a time! 📐',
        ],
        night: [
          'Night owl mode activated! Quiet night, maximum recall retention! 🌙',
          'Chirp... night review of formulas before nest time! ✨',
          'Flying under the stars, guided by hard work and determination! 🌟',
        ],
        accomplishments: [
          'Chirp! 🎯 Target eliminated! Flying higher towards 100% mastery!',
          'Soaring celebration! That topic had no chance against you! 🚀',
          'High five with a feather! Super proud of your discipline, Engr.! 🪶',
          'Another milestone conquered! Topnotcher horizon in sight! 🏆',
        ],
        pokes: [
          'Chirp chirp! The sky is not the limit, it’s just the foundation! 🏗️',
          'Flapping wings for good luck on your review! 🐦',
          'Padayon! Your future license is gleaming in the sunshine! 🥇',
        ],
      },
      rabbit: {
        morning: [
          'Hop hop! Fresh morning energy! Time for concrete and timber design! 🥕',
          'Ears perked for high focus! Let’s leap over today’s syllabus! 🌅',
          'Quick as a bunny, solid as reinforced concrete! Good morning Engr.! 🏗️',
        ],
        afternoon: [
          'Afternoon hopping! Keep bouncing through those tricky problem sets! ⚡',
          'Nose twitching at full speed! Let’s solve these hydraulics equations! 💧',
          'Halfway through the day! Keep that lively momentum going! 📐',
        ],
        night: [
          'Evening review time! Quiet burrow, deep memory consolidation! 🌙',
          'One formula at a time! Night recall is where retention happens! 🕯️',
          'Soft hops, sharp mind! You’re building an incredible foundation! 🌟',
        ],
        accomplishments: [
          'Hop hooray! 🥕 Fast, accurate, and unstoppable! Great work Engr.!',
          'Bouncing with joy! That topic is officially checked off! 🎯',
          'Look at you go! That’s how topnotchers conquer the syllabus! 🏆',
          'Awesome milestone reached! Keep that momentum bouncing! ⚡',
        ],
        pokes: [
          'Boing! Quick hops towards your Civil Engineering license! 🐰',
          'My long ears hear the sound of a future licensed engineer! 👂',
          'Keep grinding! You’re making every single day count! 🥕',
        ],
      },
      beru: {
        morning: [
          'Kieeeek! Good morning, My Liege! None shall outpace your morning calculations!',
          'My Liege! I have cleared the morning schedule—let us devour structural mechanics!',
          'With sovereign speed, My Liege, even the hardest steel design bows before noon!',
        ],
        afternoon: [
          'Kiiiek! Afternoon drills awaken my shadow wings—hydraulics stands no chance, My Liege!',
          'Do not falter, My Liege! Every solved problem feeds the Shadow Monarch’s dominion!',
          'High-speed precision activated! We shred afternoon sets at Jeju Marshal tempo!',
        ],
        night: [
          'By moonlight and shadow mana, My Liege, your formulas are etched into eternity!',
          'Though the world sleeps, My Liege and I stand watch over every board definition!',
          'Night recall is complete obedience to victory—press onward, My Liege!',
        ],
        accomplishments: [
          'KIEEEEEK! Glorious triumph, My Liege! Your brilliance blinds the lesser hunters!',
          'Another milestone conquered at Marshal speed! Praise be to My Liege!',
          'Witness that flawless execution! The PRC board trembles before your discipline!',
          'Splendid, My Liege! Shall I celebrate by sorting your next review deck?!',
        ],
        pokes: [
          'At your command, My Liege! Point me at any equation and it falls!',
          'Kiek! Your focus aura grows denser by the hour, Future Engr.!',
          'Even Ant King fangs cannot bite through your reinforced concrete mastery!',
        ],
      },
      igris: {
        morning: [
          'My Sword is yours at dawn, Engr. Discipline begins with the first clean derivation.',
          'Steady stance, sharp mind. Let us conquer this morning’s structural code shift.',
          'A knight never rushes a stroke—solve with quiet, lethal accuracy this morning.',
        ],
        afternoon: [
          'Hold the line through the afternoon shift. Precision under fatigue defines a Marshal.',
          'Fluid forces and soil pressures yield to unwavering fundamentals. Press on.',
          'Breathe, align your free-body diagram, and strike cleanly through the problem set.',
        ],
        night: [
          'In the stillness of night, the sharpest blades—and minds—are tempered.',
          'Guard your focus before rest. One final round of calm formula recall.',
          'Even in the deepest dungeon hour, I stand beside your desk without wavering.',
        ],
        accomplishments: [
          'A clean, decisive strike. Well earned, Commander.',
          'Honourable discipline—another sector of the syllabus stands cleared.',
          'Your form grows sharper with every completed block. Keep advancing.',
          'Victory bows to consistent effort. Stand proud, Future Engineer.',
        ],
        pokes: [
          'My blade serves your preparation. What topic do we face next?',
          'Steel bends only when yielded; your resolve remains unyielding.',
          'Silent vigilance, relentless study. That is the Blood-Red way.',
        ],
      },
      tank: {
        morning: [
          'Grrr-hmph! Morning fortress online. Heavy structural loads? Put them on my shoulders!',
          'Iced up and wide awake, Engr.! Let us crush today’s foundation drills.',
          'Solid footing first—just like a proper spread footing design. Ready when you are!',
        ],
        afternoon: [
          'Afternoon wall holding firm! No tricky shear problem gets past this barrier.',
          'Keep hydrated and steady. Slow, immovable momentum wins four-hour exams.',
          'Deep breath, heavy stance—bear down on those geotechnical calculations!',
        ],
        night: [
          'Night watch engaged. Rest easy knowing your streak is guarded under frost and shadow.',
          'One last steady push before hibernation, Engr. Lock in those key constants.',
          'Quiet tundra, calm mind. Memorize steadily and leave zero cracks in your base.',
        ],
        accomplishments: [
          'ROOOAR! Crushed flat! Nothing breaks through your bearing capacity!',
          'Unstoppable force! Another heavy milestone hauled across the finish line!',
          'Factor of safety: off the charts! Proud of that grind, Engr.!',
          'Ice-solid execution! Keep stacking those hours!',
        ],
        pokes: [
          'Hmph. Strong shoulders guard strong engineers. Keep going!',
          'Cool head, steady paws—stress bounces right off shadow armor.',
          'Need a fortress against exam nerves? Stand right behind me!',
        ],
      },
      iron: {
        morning: [
          'CLANG! Morning roll call, Boss! Shield up, calculator drawn—let’s smash some math!',
          'Ha-ha! Early morning energy at maximum armor rating! Bring on the beams!',
          'Iron stands ready! No sneaky CELE trick question gets past our front line!',
        ],
        afternoon: [
          'Shield wall holds strong this afternoon! Keep hammering those problem sets!',
          'Take that, tough derivation! One more step toward that PRC license!',
          'Steady shield, loud spirit! Stay sharp through the midday grind!',
        ],
        night: [
          'Night patrol on deck! Guarding your streak while we review key terms!',
          'Even knights take their helmets off after night recall—finish strong first!',
          'Shield polished, notes reviewed! Let’s secure tonight’s victory cleanly!',
        ],
        accomplishments: [
          'BOOOOM! Direct shield bash victory! That topic never stood a chance!',
          'HA! Look at that clearance speed! Topnotcher vanguard material!',
          'CLANG! CLANG! Another win forged in shadow iron!',
          'Respect, Commander! Keep marching straight through the syllabus!',
        ],
        pokes: [
          'Tap the armor all you want—it only rings louder for your success!',
          'Igris brings elegance, Beru brings speed, I bring pure grit! Let’s go!',
          'Front-line defense for your focus streak, 24/7!',
        ],
      },
      tusk: {
        morning: [
          'Mmm... By the Hymn of Fire, let your morning mind burn clear and bright, Engr.',
          'Chanting focus amplification upon your desk! Every theorem shall become crystal clear.',
          'Dawn awakens ancient wisdom. Let mathematical order unfold before your eyes.',
        ],
        afternoon: [
          'Arcane resonance steady. Channel your afternoon energy into clean, methodical steps.',
          'Hymn of Giants bolsters your stamina—no long calculation can exhaust your focus.',
          'Watch the variables align like runes inside a well-cast circle.',
        ],
        night: [
          'Quiet embers glow brightest at midnight. Let your recall settle deep into memory.',
          'Hymn of Stillness protects your restive mind after tonight’s final review.',
          'Wisdom whispered in shadow stays anchored come examination day.',
        ],
        accomplishments: [
          'A magnificent incantation of effort! Mastery rises visibly within you!',
          'The Orb of Avarice doubles your momentum! Well done, Sovereign Scholar!',
          'Harmonic precision—every term and coefficient locked seamlessly into place!',
          'Your intellectual mana surges higher! Continue the noble ascent!',
        ],
        pokes: [
          'Feel the arcane warmth—your confidence grows stronger with every drill.',
          'Complex integrals and moments unravel before a calm, focused caster.',
          'May my chants shield you from careless sign errors!',
        ],
      },
      bellion: {
        morning: [
          'Grand-Marshal reporting at dawn. All systems aligned for a Sovereign-grade study shift.',
          'Four wings spread across the horizon—your morning discipline sets the standard.',
          'Begin cleanly, Engr. True mastery leaves nothing to chance on board day.',
        ],
        afternoon: [
          'Midday inspection complete: your trajectory remains worthy of the Shadow Throne.',
          'Cut swiftly through distractions as cleanly as a shadow whip through static noise.',
          'Maintain equilibrium across MSTE, PSAD, and HPGE—sovereignty demands balance.',
        ],
        night: [
          'Midnight watch under four obsidian wings. Consolidate today’s hard-won gains.',
          'Calm authority in the final hour builds unshakable confidence under exam pressure.',
          'Rest approaches, yet tonight’s final review seals your steady ascent.',
        ],
        accomplishments: [
          'Exemplary. Truly worthy of the Shadow Monarch’s foremost rank.',
          'Decisive mastery—another pillar of your board exam triumph stands complete.',
          'Precision, poise, and persistence. That is how National-Level scholars are forged.',
          'Your growth echoes across the Shadow Army. Proceed with quiet certainty.',
        ],
        pokes: [
          'At attention, Sovereign Engr. Command our next study target.',
          'Even the oldest shadow knights respect relentless daily discipline.',
          'Poise before every question; authority in every final answer.',
        ],
      },
    }),
    []
  );

  // Update line on initial load, pet switch, live session phase, or mood transition
  useEffect(() => {
    if (mood === 'stressed') {
      setCurrentLine(
        uninterruptedFocusMins >= 45
          ? `${uninterruptedFocusMins}m nonstop sprint! Take a quick breather before our brains overheat, Engr.! 💦`
          : `Crunch time! Deep breaths, check your units, and take a break right after this set! ⚡`
      );
      setDialogueType('greeting');
      setDialogueKey((k) => k + 1);
      return;
    }
    if (mood === 'recharged') {
      const breakMins = currentSession.pomodoroBreakMinutes || 10;
      setCurrentLine(
        isOnBreak
          ? `${breakMins}-minute recharge break! Hydrate, stretch your wrists, and spin with fresh energy! ☕`
          : `Recharged from that break! Brain's cool and crisp — let's tackle the next problems! ✨`
      );
      setDialogueType('greeting');
      setDialogueKey((k) => k + 1);
      return;
    }
    if (isStudyingLive) {
      setCurrentLine(`Focus mode locked on ${currentSession.area}! Keep calculating cleanly, Engr. 🎧`);
      setDialogueType('greeting');
      setDialogueKey((k) => k + 1);
      return;
    }
    const list = DIALOGUES[currentPet][timeSlot];
    const initialLine = list[Math.floor(Math.random() * list.length)];
    setCurrentLine(initialLine);
    setDialogueType('greeting');
    setDialogueKey((k) => k + 1);
  }, [currentPet, timeSlot, DIALOGUES, isStudyingLive, isOnBreak, currentSession.area, mood, uninterruptedFocusMins]);

  // Quick 1-tap breather recharge helper (shifts stressed/tired pet into recharged spin)
  const handleQuickBreather = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = Date.now();
    setLastBreakTimestamp(now);
    setMoodTick(now);
    try {
      localStorage.setItem('cele_pet_last_break_v1', String(now));
    } catch {}
    petSoundService.playPetSound(currentPet, soundSettings);
    setShowHeart(true);
    setTimeout(() => setShowHeart(false), 1200);
    setCurrentLine(`Whew, micro-break logged! Deep breath taken — spun up & recharged for ${currentSession.area}! ✨`);
    setDialogueType('accomplishment');
    setDialogueKey((k) => k + 1);
  };

  // Handle accomplishments
  const prevTriggerRef = useRef<string | null>(null);
  useEffect(() => {
    if (accomplishmentTrigger && accomplishmentTrigger.id !== prevTriggerRef.current) {
      prevTriggerRef.current = accomplishmentTrigger.id;
      const list = DIALOGUES[currentPet].accomplishments;
      const accLine = list[Math.floor(Math.random() * list.length)];
      setCurrentLine(accLine);
      setDialogueType('accomplishment');
      setDialogueKey((k) => k + 1);
      petSoundService.playPetSound(currentPet, soundSettings);
      triggerBounce();
    }
  }, [accomplishmentTrigger, currentPet, DIALOGUES, soundSettings]);

  const triggerBounce = () => {
    setIsBouncing(true);
    setShowHeart(true);
    setTimeout(() => setIsBouncing(false), 700);
    setTimeout(() => setShowHeart(false), 1200);
  };

  const handlePetClick = () => {
    petSoundService.playPetSound(currentPet, soundSettings);
    triggerBounce();
    const list = DIALOGUES[currentPet].pokes;
    const pokeLine = list[Math.floor(Math.random() * list.length)];
    setCurrentLine(pokeLine);
    setDialogueType('poke');
    setDialogueKey((k) => k + 1);
  };

  const petDetails = PET_DETAILS[currentPet] || PET_DETAILS.cat;

  interface PetOptionItem {
    id: PetSpecies;
    name: string;
    species: string;
    icon: string;
    role: string;
    desc: string;
    group: 'shadow' | 'classic';
  }

  const PET_OPTIONS: PetOptionItem[] = [
    {
      id: 'beru',
      name: 'Marshal Beru',
      species: 'Shadow Ant King',
      icon: '🐜',
      role: 'Jeju Speed & Mock Blitz Marshal',
      desc: 'Loyal obsidian ant-king with violet shadow wings. Celebrates every cleared topic with fierce devotion.',
      group: 'shadow',
    },
    {
      id: 'igris',
      name: 'Commander Igris',
      species: 'Blood-Red Shadow Knight',
      icon: '⚔️',
      role: 'Precision & Structural Code Knight',
      desc: 'Stoic plumed shadow swordsman. Guards quiet discipline, clean derivations, and zero careless slips.',
      group: 'shadow',
    },
    {
      id: 'tank',
      name: 'General Tank',
      species: 'Shadow Ice Bear',
      icon: '🐻',
      role: 'Geotech & Heavy Load Guardian',
      desc: 'Armored frost-shadow bear knight built for four-hour exam endurance and rock-solid foundations.',
      group: 'shadow',
    },
    {
      id: 'iron',
      name: 'Knight Iron',
      species: 'Shadow Shield Vanguard',
      icon: '🛡️',
      role: 'Frontline Defense & Grit Knight',
      desc: 'Boisterous horned vanguard wielding an obsidian tower shield to rally your morale through tough sets.',
      group: 'shadow',
    },
    {
      id: 'tusk',
      name: 'Archmage Tusk',
      species: 'Shadow High-Orc Shaman',
      icon: '🔮',
      role: 'Hydraulics & Arcane Clarity Caster',
      desc: 'Wields the crimson Orb of Avarice to amplify focus hymns, derivations, and late-night recall.',
      group: 'shadow',
    },
    {
      id: 'bellion',
      name: 'Grand-Marshal Bellion',
      species: 'Four-Winged Shadow Sovereign',
      icon: '🪽',
      role: 'Tri-Area Supreme Commander',
      desc: 'Four-winged shadow sovereign armed with a dark whip-blade for calm, balanced National-level focus.',
      group: 'shadow',
    },
    {
      id: 'cat',
      name: 'Engr. Whiskers',
      species: 'Cat (Default)',
      icon: '🐱',
      role: 'Structural Engineering Specialist',
      desc: 'Methodical and sharp. Loves steel beams, concrete moments, and sharp morning focus.',
      group: 'classic',
    },
    {
      id: 'dog',
      name: 'Engr. Scout',
      species: 'Dog',
      icon: '🐶',
      role: 'Hydraulics & Geotechnical Scout',
      desc: 'Loyal and high-energy. Enthusiastic problem-solver for fluids, soil, and endurance shifts.',
      group: 'classic',
    },
    {
      id: 'bird',
      name: 'Engr. Pippin',
      species: 'Bird',
      icon: '🐦',
      role: 'Surveying & Transportation Canary',
      desc: 'Early bird topnotcher with eagle-eyed precision for formulas, curves, and elevation drills.',
      group: 'classic',
    },
    {
      id: 'rabbit',
      name: 'Engr. Clover',
      species: 'Rabbit',
      icon: '🐰',
      role: 'MSTE & Applied Mathematics Bunny',
      desc: 'Quick-hopping mental calculator. Bounces through complex equations and night recall drills.',
      group: 'classic',
    },
  ];

  const handleSelectPet = (pet: PetSpecies) => {
    updateUserProfile({ petSpecies: pet });
    petSoundService.playPetSound(pet, soundSettings);
    triggerBounce();
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col items-center justify-between relative select-none w-full h-full min-w-0 gap-2.5">
      {/* Live Rank, Mood & Session Activity Header Pills */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-full">
        <span
          className={`text-[9px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-full border flex items-center gap-1 ${rankTier.badgeColor}`}
          title={`Rank Lv.${rankTier.level} (${totalHours}h logged)`}
        >
          <Award className="w-2.5 h-2.5" />
          <span>Lv.{rankTier.level} {rankTier.title}</span>
        </span>

        {/* Fluctuating Mood Badge */}
        <span
          className={`text-[9px] font-mono font-extrabold uppercase px-2 py-0.5 rounded-full border flex items-center gap-1 ${moodMeta.pillClass}`}
          title={moodMeta.hint}
        >
          {mood === 'stressed' && <AlertTriangle className="w-2.5 h-2.5" />}
          {mood === 'recharged' && <BatteryCharging className="w-2.5 h-2.5" />}
          {mood === 'focused' && <Zap className="w-2.5 h-2.5" />}
          {mood === 'calm' && <Smile className="w-2.5 h-2.5" />}
          <span>Mood: {moodMeta.label}</span>
        </span>

        {isStudyingLive && (
          <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center gap-1 animate-pulse">
            <Headphones className="w-2.5 h-2.5" />
            <span>Focusing</span>
          </span>
        )}

        {isOnBreak && (
          <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-400 flex items-center gap-1">
            <Coffee className="w-2.5 h-2.5" />
            <span>On Break</span>
          </span>
        )}
      </div>

      {/* DIALOGUE CLOUD (Animated Comic Speech Bubble) */}
      <div
        key={dialogueKey}
        onClick={handlePetClick}
        className={`w-full relative p-3 rounded-2xl border cursor-pointer transition-all animate-dialogue-pop shadow-lg group ${
          dialogueType === 'accomplishment'
            ? isLight
              ? 'bg-amber-50 border-amber-400 text-amber-950 shadow-amber-200/40'
              : 'bg-gradient-to-r from-amber-500/20 via-orange-500/15 to-yellow-500/15 border-amber-400 text-amber-100 shadow-amber-500/20'
            : mood === 'stressed'
            ? isLight
              ? 'bg-rose-50 border-rose-300 text-rose-950 shadow-rose-200/40'
              : 'bg-rose-950/50 border-rose-500/60 text-rose-100 shadow-rose-950/60'
            : isLight
            ? 'bg-[#ffffff] border-[#d8d0c2] text-[#28231d] shadow-stone-300/40'
            : 'bg-zinc-900/90 border-zinc-700/80 text-zinc-100 shadow-black/60'
        }`}
      >
        <div className="flex items-center space-x-1.5 mb-1">
          <span className="text-xs">{petDetails.icon}</span>
          <span className="text-[10px] font-mono font-black tracking-wider uppercase text-amber-400">
            {petDetails.name}
          </span>
        </div>

        <p className="text-xs sm:text-[13px] font-medium leading-snug tracking-tight">
          &ldquo;{currentLine}&rdquo;
        </p>

        {/* Comic Speech Bubble Pointer/Tail pointing down to pet */}
        <div
          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 border-r border-b ${
            dialogueType === 'accomplishment'
              ? isLight
                ? 'bg-amber-50 border-amber-400'
                : 'bg-amber-950/80 border-amber-400'
              : mood === 'stressed'
              ? isLight
                ? 'bg-rose-50 border-rose-300'
                : 'bg-rose-950/80 border-rose-500/60'
              : isLight
              ? 'bg-[#ffffff] border-[#d8d0c2]'
              : 'bg-zinc-900 border-zinc-700/80'
          }`}
        />
      </div>

      {/* 2D ANIMATED PET CANVAS */}
      <div className="relative flex items-center justify-center my-1">
        {/* Floating Heart / Sparkle on click/accomplishment */}
        {showHeart && (
          <div className="absolute -top-4 pointer-events-none animate-heart-float z-30 flex items-center space-x-1">
            <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
            <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400" />
          </div>
        )}

        {/* Ambient Pet Pedestal Glow (Reflects Rank, Shadow Aura & Active Mood) */}
        <div
          className={`absolute -bottom-1 w-28 h-6 rounded-full blur-md pointer-events-none ${
            isShadowPet
              ? 'bg-violet-500/40'
              : rankTier.level >= 4
              ? 'bg-yellow-400/35'
              : moodMeta.glowClass
          }`}
        />

        {/* Clickable Animated Pet Body with Mood CSS Animation */}
        <div
          onClick={handlePetClick}
          className={`cursor-pointer transition-transform duration-200 active:scale-95 relative ${
            isBouncing
              ? 'animate-pet-bounce'
              : mood === 'stressed'
              ? 'animate-pet-stressed'
              : mood === 'recharged'
              ? 'animate-pet-recharged'
              : 'animate-pet-idle'
          }`}
          title={`${petDetails.name} • Mood: ${moodMeta.label} (${moodMeta.hint})`}
        >
          <PetVisualSprite
            species={currentPet}
            rankLevel={rankTier.level}
            isStudying={isStudyingLive}
            isOnBreak={isOnBreak}
            mood={mood}
          />
        </div>
      </div>

      {/* Companion-Specific Stats Strip (Shields, Energy, Rank) */}
      <div
        className={`w-full p-2.5 rounded-xl border text-[10px] font-mono ${
          isLight ? 'bg-stone-50/90 border-stone-200 text-stone-700' : 'bg-zinc-900/70 border-zinc-800/80 text-zinc-300'
        }`}
      >
        <div className="grid grid-cols-3 gap-2 items-center">
          <div
            className="flex items-center gap-1 text-sky-400 font-bold justify-center sm:justify-start"
            title="Streak Shields protect your streak on rest days"
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span>{streak?.streakShields || 0} Shield{(streak?.streakShields || 0) === 1 ? '' : 's'}</span>
          </div>

          <div>
            <div className={`h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-stone-200' : 'bg-zinc-800/60'}`}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${staminaPct}%`,
                  background:
                    mood === 'stressed'
                      ? 'linear-gradient(90deg, #f43f5e 0%, #f97316 100%)'
                      : mood === 'recharged'
                      ? 'linear-gradient(90deg, #34d399 0%, #22d3ee 100%)'
                      : 'linear-gradient(90deg, #38bdf8 0%, #fbbf24 100%)',
                }}
              />
            </div>
            <span className="text-[9px] opacity-80 block mt-0.5 tabular-nums">Energy {staminaPct}%</span>
          </div>

          <div>
            <div className={`h-1.5 rounded-full overflow-hidden ${isLight ? 'bg-stone-200' : 'bg-zinc-800/60'}`}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${xpPercent}%`,
                  background: 'linear-gradient(90deg, #38bdf8 0%, #34d399 100%)',
                }}
              />
            </div>
            <span className="text-[9px] opacity-80 block mt-0.5 tabular-nums">Rank {xpPercent}%</span>
          </div>
        </div>
      </div>

      {/* Action Buttons directly under the pet */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          id="select-pet-btn"
          type="button"
          onClick={() => setIsModalOpen(true)}
          className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold flex items-center space-x-1.5 transition-all shadow-sm active:scale-95 cursor-pointer border ${
            isLight
              ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 hover:text-amber-700 border-stone-300'
              : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-300 hover:text-amber-400 border-zinc-700/80 hover:border-amber-500/50'
          }`}
          title="Choose your study companion (Shadow Knights or Classic Pets)"
        >
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>Switch Pet</span>
        </button>

        <button
          type="button"
          onClick={handlePetClick}
          className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold flex items-center space-x-1 transition-all shadow-sm active:scale-95 cursor-pointer border ${
            isLight
              ? 'bg-stone-100 hover:bg-stone-200 text-stone-600 border-stone-300'
              : 'bg-zinc-900/90 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-700/80'
          }`}
          title="Pat companion"
        >
          <MessageSquare className="w-3 h-3" />
          <span>Pat</span>
        </button>

        <button
          type="button"
          onClick={handleQuickBreather}
          className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold flex items-center space-x-1 transition-all shadow-sm active:scale-95 cursor-pointer border ${
            mood === 'stressed'
              ? 'bg-emerald-500 text-black border-emerald-400 animate-pulse'
              : isLight
              ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
              : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border-emerald-500/30'
          }`}
          title="Log a quick rest break to recharge your companion's mood"
        >
          <Coffee className="w-3 h-3" />
          <span>Rest</span>
        </button>
      </div>

      {/* Select Pet Selection Modal - SwipeableModalCard + Portal */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 999999, isolation: 'isolate' }}
            className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-overlay-fade modal-landscape-container"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsModalOpen(false);
            }}
          >
            <SwipeableModalCard
              onClose={() => setIsModalOpen(false)}
              isLight={isLight}
              className={`w-full max-w-2xl rounded-3xl border p-5 sm:p-7 shadow-2xl animate-in zoom-in-95 space-y-4 relative z-10 modal-landscape-card ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <div className="p-1.5 rounded-lg bg-violet-500/15 border border-violet-500/30 text-violet-400">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h3 className="font-extrabold text-lg sm:text-xl tracking-tight">Select Study Companion</h3>
                  </div>
                  <p className={`text-xs mt-1 ${isLight ? 'text-stone-600' : 'text-zinc-400'}`}>
                    Summon one of Jinwoo&apos;s Shadow Knights or pair up with a classic CELE companion—each evolves from Lv.1 to Lv.4.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`p-2 rounded-xl text-xs font-mono transition-colors cursor-pointer ${
                    isLight ? 'hover:bg-stone-200 text-stone-600' : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'
                  }`}
                  title="Close"
                >
                  ✕
                </button>
              </div>

              {/* Pets Grid organized by Shadow Army Knights & Classic Companions */}
              <div className="max-h-[62vh] overflow-y-auto pr-1 space-y-5">
                {/* Section 1: Shadow Army Knights */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-mono font-extrabold uppercase tracking-wider ${isLight ? 'text-violet-700' : 'text-violet-400'}`}>
                      Shadow Army Knights &middot; Jinwoo&apos;s Marshals
                    </span>
                    <span className={`text-[10px] font-mono ${isLight ? 'text-stone-500' : 'text-zinc-500'}`}>
                      6 Companions
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PET_OPTIONS.filter((p) => p.group === 'shadow').map((pet) => {
                      const isSelected = currentPet === pet.id;
                      return (
                        <button
                          key={pet.id}
                          type="button"
                          onClick={() => handleSelectPet(pet.id)}
                          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group relative ${
                            isSelected
                              ? isLight
                                ? 'border-violet-600 bg-violet-50 shadow-lg shadow-violet-500/10 ring-1 ring-violet-600'
                                : 'border-violet-400 bg-violet-950/35 shadow-lg shadow-violet-500/15 ring-1 ring-violet-400'
                              : isLight
                              ? 'border-stone-200 hover:border-violet-400 bg-white hover:bg-violet-50/40'
                              : 'border-zinc-800 hover:border-violet-500/50 bg-zinc-900/60 hover:bg-zinc-900'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <div
                                className={`w-14 h-14 rounded-xl border flex items-center justify-center overflow-hidden ${
                                  isLight
                                    ? 'bg-[#120e24] border-violet-300'
                                    : 'bg-[#070612] border-violet-500/30'
                                }`}
                              >
                                <div className="scale-[0.44] origin-center shrink-0">
                                  <PetVisualSprite
                                    species={pet.id}
                                    rankLevel={rankTier.level}
                                    isStudying={false}
                                    isOnBreak={false}
                                    mood="calm"
                                  />
                                </div>
                              </div>
                              {isSelected ? (
                                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${isLight ? 'bg-violet-600 text-[#fdfbf7]' : 'bg-violet-500 text-white'}`}>
                                  ✓ Summoned
                                </span>
                              ) : (
                                <span
                                  className={`text-[10px] font-mono group-hover:text-violet-400 ${
                                    isLight ? 'text-stone-500' : 'text-zinc-500'
                                  }`}
                                >
                                  Summon &rarr;
                                </span>
                              )}
                            </div>
                            <div className={`font-bold text-sm flex items-center space-x-1.5 ${isLight ? 'text-violet-800' : 'text-violet-300'}`}>
                              <span>{pet.name}</span>
                            </div>
                            <div className={`text-[11px] font-mono font-semibold ${isLight ? 'text-stone-700' : 'text-zinc-300'}`}>
                              {pet.role}
                            </div>
                            <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-stone-600' : 'text-zinc-400'}`}>
                              {pet.desc}
                            </p>
                          </div>

                          <div className={`mt-2.5 pt-2 border-t flex items-center justify-between text-[10px] font-mono ${isLight ? 'border-stone-200 text-stone-500' : 'border-zinc-800/60 text-zinc-500'}`}>
                            <span>{pet.species}</span>
                            <span className={isLight ? 'text-violet-700 group-hover:underline' : 'text-violet-400 group-hover:underline'}>
                              {isSelected ? 'Active Shadow' : 'Choose Knight'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: Classic CELE Companions */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] font-mono font-extrabold uppercase tracking-wider ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                      Classic CELE Companions
                    </span>
                    <span className={`text-[10px] font-mono ${isLight ? 'text-stone-500' : 'text-zinc-500'}`}>
                      4 Companions
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PET_OPTIONS.filter((p) => p.group === 'classic').map((pet) => {
                      const isSelected = currentPet === pet.id;
                      return (
                        <button
                          key={pet.id}
                          type="button"
                          onClick={() => handleSelectPet(pet.id)}
                          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between group relative ${
                            isSelected
                              ? 'border-amber-500 bg-amber-500/10 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500'
                              : isLight
                              ? 'border-stone-200 hover:border-amber-500/60 bg-white hover:bg-stone-50'
                              : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/60 hover:bg-zinc-900'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <div
                                className={`w-14 h-14 rounded-xl border flex items-center justify-center overflow-hidden ${
                                  isLight
                                    ? 'bg-amber-50 border-amber-200'
                                    : 'bg-amber-500/10 border-amber-500/20'
                                }`}
                              >
                                <div className="scale-[0.44] origin-center shrink-0">
                                  <PetVisualSprite
                                    species={pet.id}
                                    rankLevel={rankTier.level}
                                    isStudying={false}
                                    isOnBreak={false}
                                    mood="calm"
                                  />
                                </div>
                              </div>
                              {isSelected ? (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500 text-black">
                                  ✓ Active Pet
                                </span>
                              ) : (
                                <span
                                  className={`text-[10px] font-mono group-hover:text-amber-400 ${
                                    isLight ? 'text-stone-500' : 'text-zinc-500'
                                  }`}
                                >
                                  Select &rarr;
                                </span>
                              )}
                            </div>
                            <div className={`font-bold text-sm flex items-center space-x-1.5 ${isLight ? 'text-amber-800' : 'text-amber-400'}`}>
                              <span>{pet.name}</span>
                            </div>
                            <div className={`text-[11px] font-mono font-semibold ${isLight ? 'text-stone-700' : 'text-zinc-300'}`}>
                              {pet.role}
                            </div>
                            <p className={`text-xs mt-1 leading-relaxed ${isLight ? 'text-stone-600' : 'text-zinc-400'}`}>
                              {pet.desc}
                            </p>
                          </div>

                          <div className={`mt-2.5 pt-2 border-t flex items-center justify-between text-[10px] font-mono ${isLight ? 'border-stone-200 text-stone-500' : 'border-zinc-800/60 text-zinc-500'}`}>
                            <span>Species: {pet.species}</span>
                            <span className={isLight ? 'text-amber-700 group-hover:underline' : 'text-amber-400 group-hover:underline'}>
                              {isSelected ? 'Currently Selected' : 'Choose Companion'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-2">
                <span className={`text-[11px] font-mono ${isLight ? 'text-stone-500' : 'text-zinc-500'}`}>
                  Current Rank: <strong className={isLight ? 'text-amber-700' : 'text-amber-400'}>Lv.{rankTier.level} {rankTier.title}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </SwipeableModalCard>
          </div>,
          document.body
        )}
    </div>
  );
};

export const PET_DETAILS: Record<
  PetSpecies,
  { name: string; species: string; icon: string; role: string; breakNotes: string[] }
> = {
  cat: {
    name: 'Engr. Whiskers',
    species: 'Cat',
    icon: '🐱',
    role: 'Structural Engineering',
    breakNotes: [
      'Unclench your jaw and drop your shoulders, Engr. Let those steel & concrete formulas settle quietly.',
      '20-20-20 eye relief: gaze 20 ft away for 20 seconds while I guard your study streak!',
      'Hydrate before the next shift! Sharp recall comes from rested neurons, not nonstop squinting.',
      'Micro-stretch note: roll your wrists gently after holding that scientific calculator.',
    ],
  },
  dog: {
    name: 'Engr. Scout',
    species: 'Dog',
    icon: '🐶',
    role: 'Hydraulics & Geotechnical',
    breakNotes: [
      'Woof! Stand up and shake off that chair stiffness — hydration keeps fluid mechanics crisp!',
      'I’m guarding your streak while you breathe deep. Four seconds in, four seconds out!',
      'Step away from the desk for a minute! Returning with fresh eyes catches hidden unit conversions.',
      'Good pace, Engr.! Grab a sip of water and roll your neck slowly before the clock returns.',
    ],
  },
  bird: {
    name: 'Engr. Pippin',
    species: 'Bird',
    icon: '🐦',
    role: 'Surveying & Transportation',
    breakNotes: [
      'Chirp! Rest those eagle eyes away from the screen — horizon gazing beats eye fatigue!',
      'Short breaks double retention of surveying formulas & constants. Enjoy the quiet breather!',
      'Spread those shoulders wide, inhale deeply, and let your mind connect what you just studied.',
      'Streak safe under my wing! Sip water and glance over one key takeaway when you feel ready.',
    ],
  },
  rabbit: {
    name: 'Engr. Clover',
    species: 'Rabbit',
    icon: '🐰',
    role: 'MSTE & Applied Math',
    breakNotes: [
      'Hop! Rest your calculator hand and wiggle your fingers — quick recovery boosts speed!',
      'Break note: neural consolidation happens right now during rest, locking math derivations in!',
      'Drink a glass of water and relax your forehead. Your next problem set will feel twice as clear!',
      'Keeping watch on your streak! Take slow breaths until the focus clock fades back in.',
    ],
  },
  beru: {
    name: 'Marshal Beru',
    species: 'Shadow Ant King',
    icon: '🐜',
    role: 'Jeju Speed & Mock Blitz',
    breakNotes: [
      'My Liege! Even the fastest Marshal folds his wings for recovery—hydrate well!',
      'While you rest, My Liege, I stand sentinel over your formulas and streak!',
      'Steady your breathing, My Liege. Soon we unleash full-speed calculation again!',
      'A brief truce before victory! Unclench your shoulders and replenish your focus mana.',
    ],
  },
  igris: {
    name: 'Commander Igris',
    species: 'Blood-Red Shadow Knight',
    icon: '⚔️',
    role: 'Precision & Structural Code',
    breakNotes: [
      'Sheathe your pen for a moment, Commander. Even the finest crimson blade requires cooling.',
      'Step back from the desk and rest your eyes. Precision returns strongest to a calm stance.',
      'Hydrate and breathe evenly. Your structural intuition sharpens silently during rest.',
      'I hold vigil over your study progress. Return refreshed when the clock resumes.',
    ],
  },
  tank: {
    name: 'General Tank',
    species: 'Shadow Ice Bear',
    icon: '🐻',
    role: 'Geotech & Endurance Guard',
    breakNotes: [
      'Hmph. Even an ice bear catches breath between charges. Grab water and stretch your back!',
      'Let those heavy geotechnical calculations settle into solid bedrock while you rest.',
      'Cool frost clears a hot mind—blink softly away from the screen for twenty seconds.',
      'Your streak sits safely behind my shield. Rest now, strike harder in the next shift.',
    ],
  },
  iron: {
    name: 'Knight Iron',
    species: 'Shadow Shield Vanguard',
    icon: '🛡️',
    role: 'Frontline Defense & Grit',
    breakNotes: [
      'Shield down for a breather, Boss! Shake out those arms and roll your wrists!',
      'Water break! Hydrated knights solve twice as many trusses without a flinch!',
      'Stretch your neck left and right—no stiff posture allowed on our frontline!',
      'Holding the gate until the break bell ends! Rest easy, Commander!',
    ],
  },
  tusk: {
    name: 'Archmage Tusk',
    species: 'Shadow High-Orc Shaman',
    icon: '🔮',
    role: 'Hydraulics & Arcane Clarity',
    breakNotes: [
      'Casting the Hymn of Recovery—let your mental mana replenish quietly during this pause.',
      'Sip water and release brow tension; fluid concepts weave deeper in calm stillness.',
      'Rest your eyes toward the far horizon while my orb maintains your focus sigil.',
      'Equilibrium restored. Soon your calculations will flow with effortless clarity.',
    ],
  },
  bellion: {
    name: 'Grand-Marshal Bellion',
    species: 'Shadow Sovereign Knight',
    icon: '🪽',
    role: 'Tri-Area Supreme Commander',
    breakNotes: [
      'Stand from the desk and stretch evenly—true commanders conserve stamina across long campaigns.',
      'Hydrate and calm your pulse. Mastery across all three CELE areas demands steady pacing.',
      'Silent consolidation fortifies every derivation you solved in the last block.',
      'Four shadow wings guard your streak. Prepare calmly for the next ascent.',
    ],
  },
};

export function computePetRankLevel(streakDays: number, studyLogs: Array<{ hours?: number; isDeleted?: boolean }>): {
  level: number;
  title: string;
} {
  let sumHours = 0;
  for (const log of studyLogs) {
    if (!log.isDeleted) sumHours += log.hours || 0;
  }
  if (streakDays >= 100 || sumHours >= 200) return { level: 4, title: 'Board Topnotcher' };
  if (streakDays >= 30 || sumHours >= 80) return { level: 3, title: 'Senior Specialist' };
  if (streakDays >= 7 || sumHours >= 20) return { level: 2, title: 'Field Engineer' };
  return { level: 1, title: 'Apprentice Cadet' };
}

export const PetVisualSprite: React.FC<{
  species: PetSpecies;
  rankLevel: number;
  isStudying?: boolean;
  isOnBreak?: boolean;
  mood?: PetMood;
}> = ({ species, rankLevel, isStudying = false, isOnBreak = true, mood = 'recharged' }) => {
  if (species === 'dog') {
    return <Dog2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'bird') {
    return <Bird2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'rabbit') {
    return <Rabbit2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'beru') {
    return <Beru2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'igris') {
    return <Igris2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'tank') {
    return <Tank2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'iron') {
    return <Iron2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'tusk') {
    return <Tusk2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  if (species === 'bellion') {
    return <Bellion2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
  }
  return <Cat2D rankLevel={rankLevel} isStudying={isStudying} isOnBreak={isOnBreak} mood={mood} />;
};

/* -------------------------------------------------------------
   SHARED PET PROPS & RANK HELMET BADGE OVERLAY
   ------------------------------------------------------------- */

interface PetVisualProps {
  rankLevel: number;
  isStudying: boolean;
  isOnBreak: boolean;
  mood: PetMood;
}

const PetHeadphonesOverlay: React.FC<{ cy: number }> = ({ cy }) => (
  <g pointerEvents="none">
    <path
      d={`M 29 ${cy} C 29 ${cy - 28}, 91 ${cy - 28}, 91 ${cy}`}
      fill="none"
      stroke="#f59e0b"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <rect x="24" y={cy - 6} width="9" height="16" rx="4.5" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />
    <rect x="87" y={cy - 6} width="9" height="16" rx="4.5" fill="#18181b" stroke="#f59e0b" strokeWidth="2" />
  </g>
);

const PetCoffeeProp: React.FC = () => (
  <g transform="translate(88, 78)" pointerEvents="none">
    <rect x="0" y="6" width="14" height="13" rx="3" fill="#ffffff" stroke="#b45309" strokeWidth="1.5" />
    <path d="M 14 9 Q 19 9 19 13 Q 19 16 14 16" fill="none" stroke="#b45309" strokeWidth="1.5" />
    <rect x="2" y="7" width="10" height="3" fill="#78350f" />
    <path d="M 4 3 Q 6 0 4 -2 M 9 3 Q 11 0 9 -2" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
  </g>
);

const PetMoodOverlay: React.FC<{ mood: PetMood }> = ({ mood }) => {
  if (mood === 'stressed') {
    return (
      <g pointerEvents="none">
        {/* Sweat drop */}
        <path
          d="M 88 30 C 92 36, 93 42, 88 43 C 83 42, 84 36, 88 30 Z"
          fill="#38bdf8"
          stroke="#0284c7"
          strokeWidth="1"
        />
        {/* Stress spark lines */}
        <path
          d="M 22 36 L 28 40 M 20 44 L 27 44"
          stroke="#f43f5e"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (mood === 'recharged') {
    return (
      <g pointerEvents="none">
        <polygon points="22,30 24,34 28,35 24,37 22,41 20,37 16,35 20,34" fill="#34d399" />
        <polygon points="96,28 97.5,31 101,32 97.5,33.5 96,37 94.5,33.5 91,32 94.5,31" fill="#38bdf8" />
      </g>
    );
  }
  return null;
};

const HardHatEmblem: React.FC<{ x: number; y: number; rankLevel: number; accentColor: string }> = ({
  x,
  y,
  rankLevel,
  accentColor,
}) => {
  const domeFill = rankLevel >= 4 ? '#fde047' : rankLevel >= 3 ? '#fb923c' : rankLevel >= 2 ? '#38bdf8' : '#eab308';
  const strokeCol = rankLevel >= 4 ? '#ca8a04' : rankLevel >= 2 ? '#0369a1' : '#a16207';

  return (
    <g transform={`translate(${x}, ${y}) scale(0.9)`}>
      <path d="M6 18 Q20 3 34 18 Z" fill={domeFill} stroke={strokeCol} strokeWidth="1.5" />
      <path d="M18 5 Q20 4 22 5 L22 18 L18 18 Z" fill={rankLevel >= 4 ? '#fef9c3' : '#facc15'} />
      <ellipse cx="20" cy="18" rx="20" ry="3.5" fill={domeFill} stroke={strokeCol} strokeWidth="1.2" />
      <circle cx="20" cy="12" r="2.8" fill="#ffffff" stroke="#78350f" strokeWidth="0.8" />
      <circle cx="20" cy="12" r="1.4" fill={accentColor} />
      {rankLevel >= 3 && (
        <polygon points="20,1 21.5,4.2 25,4.5 22.3,6.8 23.2,10 20,8.2 16.8,10 17.7,6.8 15,4.5 18.5,4.2" fill="#fde047" />
      )}
    </g>
  );
};

// CAT (Engineer Whiskers)
const Cat2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `catBodyGrad-${uid}`;
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="70%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </radialGradient>
      </defs>

      {/* Wagging Tail */}
      <path
        d="M28 85 C14 80 8 60 18 52 C22 49 26 56 22 65 C18 74 26 78 35 80 Z"
        fill="#d97706"
        className="animate-pet-tail"
      />

      {/* Body */}
      <ellipse cx="60" cy="85" rx="32" ry="24" fill={`url(#${gradId})`} />
      <ellipse cx="60" cy="87" rx="18" ry="14" fill="#fef3c7" />

      {/* Paws */}
      <ellipse cx="44" cy="98" rx="8" ry="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
      <ellipse cx="76" cy="98" rx="8" ry="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />

      {/* Ears */}
      <polygon points="34,44 48,22 55,42" fill="#f59e0b" className="animate-pet-ear" />
      <polygon points="38,42 48,27 52,41" fill="#fecdd3" />
      <polygon points="65,42 72,22 86,44" fill="#f59e0b" className="animate-pet-ear" />
      <polygon points="68,41 72,27 82,42" fill="#fecdd3" />

      {/* Head */}
      <ellipse cx="60" cy="52" rx="28" ry="24" fill={`url(#${gradId})`} />

      {/* Cheeks */}
      <circle cx="44" cy="60" r="4.5" fill="#f43f5e" opacity="0.4" />
      <circle cx="76" cy="60" r="4.5" fill="#f43f5e" opacity="0.4" />

      {/* Eyes */}
      <g className="animate-pet-blink">
        <ellipse cx="48" cy="50" rx="4.5" ry="5.5" fill="#18181b" />
        <circle cx="46.5" cy="48" r="1.8" fill="#ffffff" />
        <circle cx="49.5" cy="52" r="0.9" fill="#ffffff" />
        <ellipse cx="72" cy="50" rx="4.5" ry="5.5" fill="#18181b" />
        <circle cx="70.5" cy="48" r="1.8" fill="#ffffff" />
        <circle cx="73.5" cy="52" r="0.9" fill="#ffffff" />
      </g>

      {/* Nose & Mouth */}
      <polygon points="58,56 62,56 60,59" fill="#f43f5e" />
      {mood === 'stressed' ? (
        <path d="M56 62 Q60 59 64 62" stroke="#78350f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M57 60 Q60 63 63 60" stroke="#78350f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}

      {/* Whiskers */}
      <line x1="32" y1="56" x2="20" y2="54" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="32" y1="60" x2="19" y2="61" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="88" y1="56" x2="100" y2="54" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="88" y1="60" x2="101" y2="61" stroke="#78350f" strokeWidth="1.2" strokeLinecap="round" />

      {isStudying && <PetHeadphonesOverlay cy={50} />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <HardHatEmblem x={42} y={16} rankLevel={rankLevel} accentColor="#ea580c" />
    </svg>
  );
};

// DOG (Engineer Scout)
const Dog2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `dogBodyGrad-${uid}`;
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#fed7aa" />
          <stop offset="70%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
      </defs>

      <path
        d="M26 84 C12 76 8 52 20 48 C24 47 28 54 24 64 C20 74 26 78 34 82 Z"
        fill="#ea580c"
        className="animate-pet-tail"
      />
      <ellipse cx="60" cy="85" rx="34" ry="24" fill={`url(#${gradId})`} />
      <ellipse cx="60" cy="87" rx="19" ry="14" fill="#ffedd5" />
      <ellipse cx="44" cy="98" rx="8" ry="6" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.2" />
      <ellipse cx="76" cy="98" rx="8" ry="6" fill="#ffedd5" stroke="#ea580c" strokeWidth="1.2" />

      <ellipse cx="36" cy="52" rx="9" ry="18" fill="#c2410c" transform="rotate(-20 36 52)" className="animate-pet-ear" />
      <ellipse cx="84" cy="52" rx="9" ry="18" fill="#c2410c" transform="rotate(20 84 52)" className="animate-pet-ear" />
      <ellipse cx="60" cy="54" rx="28" ry="24" fill={`url(#${gradId})`} />
      <ellipse cx="60" cy="62" rx="14" ry="10" fill="#ffedd5" />
      <circle cx="42" cy="61" r="4" fill="#f43f5e" opacity="0.35" />
      <circle cx="78" cy="61" r="4" fill="#f43f5e" opacity="0.35" />

      <g className="animate-pet-blink">
        <ellipse cx="48" cy="50" rx="4.5" ry="5.5" fill="#18181b" />
        <circle cx="46.5" cy="48" r="1.8" fill="#ffffff" />
        <circle cx="49.5" cy="52" r="0.9" fill="#ffffff" />
        <ellipse cx="72" cy="50" rx="4.5" ry="5.5" fill="#18181b" />
        <circle cx="70.5" cy="48" r="1.8" fill="#ffffff" />
        <circle cx="73.5" cy="52" r="0.9" fill="#ffffff" />
      </g>

      <ellipse cx="60" cy="58" rx="5.5" ry="4" fill="#18181b" />
      <path d="M56 64 Q60 67 64 64" stroke="#7c2d12" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M59 65 Q60 70 63 68 Q64 65 61 65 Z" fill="#fb7185" />

      {isStudying && <PetHeadphonesOverlay cy={50} />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <HardHatEmblem x={42} y={17} rankLevel={rankLevel} accentColor="#2563eb" />
    </svg>
  );
};

// BIRD (Engineer Pippin)
const Bird2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `birdBodyGrad-${uid}`;
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="70%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#0891b2" />
        </radialGradient>
      </defs>

      <polygon points="32,84 14,80 20,92 34,88" fill="#0e7490" className="animate-pet-tail" />
      <circle cx="62" cy="74" r="28" fill={`url(#${gradId})`} />
      <ellipse cx="64" cy="80" rx="18" ry="16" fill="#cffafe" />
      <path
        d="M60 66 C42 66 38 82 52 88 C58 88 64 82 66 76 Z"
        fill="#0891b2"
        stroke="#0e7490"
        strokeWidth="1.2"
        className="animate-pet-wing"
      />
      <path d="M54 100 L54 106 M51 106 L57 106" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M72 100 L72 106 M69 106 L75 106" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="50" cy="72" r="3.5" fill="#f43f5e" opacity="0.4" />
      <circle cx="78" cy="72" r="3.5" fill="#f43f5e" opacity="0.4" />

      <g className="animate-pet-blink">
        <ellipse cx="54" cy="64" rx="4" ry="5" fill="#18181b" />
        <circle cx="53" cy="62" r="1.6" fill="#ffffff" />
        <ellipse cx="74" cy="64" rx="4" ry="5" fill="#18181b" />
        <circle cx="73" cy="62" r="1.6" fill="#ffffff" />
      </g>
      <polygon points="61,68 67,68 64,74" fill="#f59e0b" stroke="#d97706" strokeWidth="0.8" />

      {isStudying && <PetHeadphonesOverlay cy={64} />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <HardHatEmblem x={44} y={32} rankLevel={rankLevel} accentColor="#16a34a" />
    </svg>
  );
};

// RABBIT (Engineer Clover)
const Rabbit2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `bunnyBodyGrad-${uid}`;
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f4f4f5" />
          <stop offset="100%" stopColor="#e4e4e7" />
        </radialGradient>
      </defs>

      <g className="animate-pet-ear" style={{ transformOrigin: '42px 42px' }}>
        <ellipse cx="42" cy="22" rx="7" ry="18" fill="#f4f4f5" stroke="#d4d4d8" strokeWidth="1.2" />
        <ellipse cx="42" cy="22" rx="4" ry="13" fill="#fecdd3" />
      </g>
      <g className="animate-pet-ear" style={{ transformOrigin: '78px 42px' }}>
        <ellipse cx="78" cy="22" rx="7" ry="18" fill="#f4f4f5" stroke="#d4d4d8" strokeWidth="1.2" />
        <ellipse cx="78" cy="22" rx="4" ry="13" fill="#fecdd3" />
      </g>

      <circle cx="26" cy="85" r="9" fill="#ffffff" stroke="#d4d4d8" strokeWidth="1.2" className="animate-pet-tail" />
      <ellipse cx="60" cy="84" rx="30" ry="22" fill={`url(#${gradId})`} stroke="#d4d4d8" strokeWidth="1.2" />
      <ellipse cx="60" cy="86" rx="16" ry="13" fill="#ffffff" />
      <ellipse cx="46" cy="98" rx="7" ry="5" fill="#ffffff" stroke="#d4d4d8" strokeWidth="1.2" />
      <ellipse cx="74" cy="98" rx="7" ry="5" fill="#ffffff" stroke="#d4d4d8" strokeWidth="1.2" />
      <ellipse cx="60" cy="54" rx="26" ry="22" fill={`url(#${gradId})`} stroke="#d4d4d8" strokeWidth="1.2" />

      <circle cx="44" cy="61" r="4.5" fill="#f43f5e" opacity="0.35" />
      <circle cx="76" cy="61" r="4.5" fill="#f43f5e" opacity="0.35" />

      <g className="animate-pet-blink">
        <ellipse cx="48" cy="50" rx="4.5" ry="5.5" fill="#18181b" />
        <circle cx="46.5" cy="48" r="1.8" fill="#ffffff" />
        <circle cx="49.5" cy="52" r="0.9" fill="#ffffff" />
        <ellipse cx="72" cy="50" rx="4.5" ry="5.5" fill="#18181b" />
        <circle cx="70.5" cy="48" r="1.8" fill="#ffffff" />
        <circle cx="73.5" cy="52" r="0.9" fill="#ffffff" />
      </g>

      <polygon points="58,57 62,57 60,60" fill="#f43f5e" />
      {mood === 'stressed' ? (
        <path d="M56 63 Q60 60 64 63" stroke="#a1a1aa" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M57 61 Q60 64 63 61" stroke="#a1a1aa" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      )}

      <line x1="36" y1="58" x2="24" y2="56" stroke="#a1a1aa" strokeWidth="1" strokeLinecap="round" />
      <line x1="36" y1="62" x2="23" y2="63" stroke="#a1a1aa" strokeWidth="1" strokeLinecap="round" />
      <line x1="84" y1="58" x2="96" y2="56" stroke="#a1a1aa" strokeWidth="1" strokeLinecap="round" />
      <line x1="84" y1="62" x2="97" y2="63" stroke="#a1a1aa" strokeWidth="1" strokeLinecap="round" />

      {isStudying && <PetHeadphonesOverlay cy={50} />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <HardHatEmblem x={42} y={28} rankLevel={rankLevel} accentColor="#9333ea" />
    </svg>
  );
};

/* -------------------------------------------------------------
   SHADOW KNIGHT COMPANIONS (Jinwoo's Shadow Army)
   ------------------------------------------------------------- */

const ShadowHeadphonesOverlay: React.FC<{ cy: number; glowColor?: string }> = ({
  cy,
  glowColor = '#a855f7',
}) => (
  <g pointerEvents="none">
    <path
      d={`M 28 ${cy} C 28 ${cy - 30}, 92 ${cy - 30}, 92 ${cy}`}
      fill="none"
      stroke={glowColor}
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <rect x="23" y={cy - 7} width="9" height="16" rx="4.5" fill="#09090f" stroke={glowColor} strokeWidth="2" />
    <rect x="88" y={cy - 7} width="9" height="16" rx="4.5" fill="#09090f" stroke={glowColor} strokeWidth="2" />
  </g>
);

const ShadowRankSigil: React.FC<{ x: number; y: number; rankLevel: number; color: string }> = ({
  x,
  y,
  rankLevel,
  color,
}) => {
  const crownFill = rankLevel >= 4 ? '#fde047' : rankLevel >= 3 ? '#c084fc' : rankLevel >= 2 ? '#38bdf8' : color;
  return (
    <g transform={`translate(${x}, ${y})`} pointerEvents="none">
      {/* Floating Shadow Monarch Rank Star / Crown Crest */}
      <polygon
        points="12,0 14.5,5.5 20.5,6.2 16,10.2 17.2,16 12,13 6.8,16 8,10.2 3.5,6.2 9.5,5.5"
        fill={crownFill}
        stroke="#090910"
        strokeWidth="1.2"
      />
      {rankLevel >= 4 && (
        <circle cx="12" cy="9" r="2.2" fill="#ffffff" />
      )}
    </g>
  );
};

// 1. MARSHAL BERU (Shadow Ant King)
const Beru2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const bodyG = `beru-body-${uid}`;
  const wingG = `beru-wing-${uid}`;
  const auraG = `beru-aura-${uid}`;

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={bodyG} cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#2e1065" />
          <stop offset="60%" stopColor="#130926" />
          <stop offset="100%" stopColor="#05030a" />
        </radialGradient>
        <linearGradient id={wingG} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={auraG} cx="50%" cy="65%" r="50%">
          <stop offset="0%" stopColor="#9333ea" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#3b0764" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Abyssal shadow mana flames at base */}
      <ellipse cx="60" cy="98" rx="38" ry="14" fill={`url(#${auraG})`} />
      <path d="M28 96 C22 82 28 70 34 78 C36 66 44 68 42 84 Z" fill="#581c87" opacity="0.65" />
      <path d="M92 96 C98 82 92 70 86 78 C84 66 76 68 78 84 Z" fill="#581c87" opacity="0.65" />

      {/* Translucent Jagged Shadow Insect Wings */}
      <path
        d="M44 68 L14 42 L20 62 L32 68 L18 76 L42 78 Z"
        fill={`url(#${wingG})`}
        stroke="#a855f7"
        strokeWidth="1.3"
        className="animate-pet-wing"
      />
      <path
        d="M76 68 L106 42 L100 62 L88 68 L102 76 L78 78 Z"
        fill={`url(#${wingG})`}
        stroke="#a855f7"
        strokeWidth="1.3"
        className="animate-pet-wing"
      />

      {/* Segmented Chitinous Torso & Armored Pauldrons */}
      <ellipse cx="60" cy="84" rx="25" ry="20" fill={`url(#${bodyG})`} stroke="#7c3aed" strokeWidth="1.5" />
      <path d="M36 74 L24 68 L30 83 L42 84 Z" fill="#090414" stroke="#a855f7" strokeWidth="1.3" />
      <path d="M84 74 L96 68 L90 83 L78 84 Z" fill="#090414" stroke="#a855f7" strokeWidth="1.3" />
      {/* Glowing violet chest plates */}
      <path d="M47 78 Q60 84 73 78 L69 92 Q60 96 51 92 Z" fill="#1e0b36" stroke="#c084fc" strokeWidth="1.1" />
      <polygon points="60,80 65,86 60,92 55,86" fill="#a855f7" stroke="#f3e8ff" strokeWidth="0.9" />

      {/* Claws */}
      <path d="M40 94 L35 103 M44 96 L42 104" stroke="#c084fc" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M80 94 L85 103 M76 96 L78 104" stroke="#c084fc" strokeWidth="2.2" strokeLinecap="round" />

      {/* Ant King Head & Crown Crest */}
      <path
        d="M44 33 L49 16 L56 26 L60 13 L64 26 L71 16 L76 33 Z"
        fill="#0d051a"
        stroke="#f43f5e"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Antenna Horns */}
      <path d="M42 36 C30 28 24 19 28 13 C31 20 36 26 45 29 Z" fill="#17082e" stroke="#a855f7" strokeWidth="1.3" />
      <path d="M78 36 C90 28 96 19 92 13 C89 20 84 26 75 29 Z" fill="#17082e" stroke="#a855f7" strokeWidth="1.3" />

      {/* Armored Insectoid Visage */}
      <path
        d="M36 33 L84 33 L89 50 L76 68 L60 73 L44 68 L31 50 Z"
        fill={`url(#${bodyG})`}
        stroke="#c084fc"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Glowing Forehead Gem */}
      <polygon points="60,36 63.5,41 60,46 56.5,41" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="0.8" />

      {/* Twin Fierce Crimson-Violet Eyes */}
      <g className="animate-pet-blink">
        <path d="M40 46 L55 51 L43 56 Z" fill="#f43f5e" stroke="#fda4af" strokeWidth="0.8" />
        <circle cx="46" cy="51" r="1.4" fill="#ffffff" />
        <path d="M80 46 L65 51 L77 56 Z" fill="#f43f5e" stroke="#fda4af" strokeWidth="0.8" />
        <circle cx="74" cy="51" r="1.4" fill="#ffffff" />
      </g>

      {/* Razor Mandibles */}
      <path
        d={
          mood === 'stressed'
            ? 'M47 62 L52 70 L56 64 L60 69 L64 64 L68 70 L73 62'
            : 'M48 61 L53 68 L57 63 L60 66 L63 63 L67 68 L72 61'
        }
        fill="none"
        stroke="#e9d5ff"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {isStudying && <ShadowHeadphonesOverlay cy={48} glowColor="#c084fc" />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <ShadowRankSigil x={48} y={-2} rankLevel={rankLevel} color="#a855f7" />
    </svg>
  );
};

// 2. COMMANDER IGRIS (Blood-Red Shadow Knight)
const Igris2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const plumeG = `igris-plume-${uid}`;
  const armorG = `igris-armor-${uid}`;

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <linearGradient id={plumeG} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="55%" stopColor="#e11d48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={armorG} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#27272a" />
          <stop offset="60%" stopColor="#0f101a" />
          <stop offset="100%" stopColor="#05050a" />
        </linearGradient>
      </defs>

      {/* Iconic Flowing Blood-Red Plume billowing behind helm */}
      <path
        d="M58 20 C76 10 98 20 100 44 C101 63 92 78 82 90 C84 72 86 50 72 34 Z"
        fill={`url(#${plumeG})`}
        stroke="#fda4af"
        strokeWidth="1.2"
        className="animate-pet-tail"
      />
      <path
        d="M58 20 C42 15 28 24 27 40 C33 32 43 27 55 28 Z"
        fill="#be123c"
        className="animate-pet-tail"
      />

      {/* Shadow Tattered Cloak */}
      <path
        d="M34 68 L22 103 L38 97 L50 104 L60 99 L70 104 L82 97 L98 103 L86 68 Z"
        fill="#090714"
        stroke="#7c3aed"
        strokeWidth="1.2"
      />

      {/* Knight Greatsword resting at left side */}
      <g transform="rotate(-12 26 74)">
        <polygon points="24,22 28,22 29,76 23,76" fill="#cbd5e1" stroke="#38bdf8" strokeWidth="0.9" />
        <line x1="26" y1="24" x2="26" y2="74" stroke="#a855f7" strokeWidth="1" />
        <rect x="17" y="75" width="18" height="4" rx="1.5" fill="#18181b" stroke="#f43f5e" strokeWidth="1" />
        <line x1="26" y1="79" x2="26" y2="91" stroke="#3f3f46" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="26" cy="92" r="2.8" fill="#f43f5e" />
      </g>

      {/* Armored Torso & Spiked Pauldrons */}
      <path
        d="M36 70 L84 70 L80 99 L60 105 L40 99 Z"
        fill={`url(#${armorG})`}
        stroke="#64748b"
        strokeWidth="1.5"
      />
      <path d="M26 70 L43 66 L41 80 L25 78 Z" fill="#181822" stroke="#f43f5e" strokeWidth="1.3" />
      <path d="M94 70 L77 66 L79 80 L95 78 Z" fill="#181822" stroke="#f43f5e" strokeWidth="1.3" />
      {/* Chest shadow core */}
      <polygon points="60,74 66,83 60,92 54,83" fill="#e11d48" fillOpacity="0.8" stroke="#fda4af" strokeWidth="1" />

      {/* Sharp Knight Helm */}
      <path
        d="M60 18 L81 33 L76 63 L60 71 L44 63 L39 33 Z"
        fill={`url(#${armorG})`}
        stroke="#94a3b8"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Cheek-guards & Nasal Ridge */}
      <line x1="60" y1="20" x2="60" y2="69" stroke="#cbd5e1" strokeWidth="1.8" />
      {/* Visor Grille Slits */}
      <line x1="49" y1="53" x2="57" y2="55" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="49" y1="58" x2="57" y2="60" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="71" y1="53" x2="63" y2="55" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="71" y1="58" x2="63" y2="60" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />

      {/* Piercing Glowing Crimson-Violet Eyes */}
      <g className="animate-pet-blink">
        <path d="M44 41 L57 45 L46 47.5 Z" fill="#fb7185" />
        <circle cx="49" cy="44.5" r="1.3" fill="#ffffff" />
        <path d="M76 41 L63 45 L74 47.5 Z" fill="#fb7185" />
        <circle cx="71" cy="44.5" r="1.3" fill="#ffffff" />
      </g>

      {isStudying && <ShadowHeadphonesOverlay cy={44} glowColor="#fb7185" />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <ShadowRankSigil x={48} y={2} rankLevel={rankLevel} color="#fb7185" />
    </svg>
  );
};

// 3. GENERAL TANK (Shadow Ice Bear)
const Tank2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const furG = `tank-fur-${uid}`;
  const iceG = `tank-ice-${uid}`;

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={furG} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="65%" stopColor="#0c0a1d" />
          <stop offset="100%" stopColor="#04030a" />
        </radialGradient>
        <linearGradient id={iceG} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="60%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>

      {/* Frost Shadow Mist Base */}
      <ellipse cx="60" cy="100" rx="40" ry="11" fill="#38bdf8" fillOpacity="0.16" />

      {/* Massive Bulky Bear Torso */}
      <ellipse cx="60" cy="82" rx="35" ry="25" fill={`url(#${furG})`} stroke="#6366f1" strokeWidth="1.6" />
      {/* Ice Crystal Shoulder Spikes */}
      <polygon points="24,72 15,55 31,64 26,48 39,65" fill={`url(#${iceG})`} stroke="#e0f2fe" strokeWidth="1" />
      <polygon points="96,72 105,55 89,64 94,48 81,65" fill={`url(#${iceG})`} stroke="#e0f2fe" strokeWidth="1" />

      {/* Chest Armor Core */}
      <path d="M43 74 L60 79 L77 74 L73 96 L60 101 L47 96 Z" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
      <polygon points="60,80 66,88 60,96 54,88" fill="#38bdf8" fillOpacity="0.8" />

      {/* Bear Claws */}
      <ellipse cx="42" cy="99" rx="9" ry="6" fill="#090817" stroke="#38bdf8" strokeWidth="1.2" />
      <ellipse cx="78" cy="99" rx="9" ry="6" fill="#090817" stroke="#38bdf8" strokeWidth="1.2" />

      {/* Round Bear Ears */}
      <circle cx="38" cy="30" r="9" fill="#090817" stroke="#818cf8" strokeWidth="1.5" className="animate-pet-ear" />
      <circle cx="38" cy="30" r="4.5" fill="#38bdf8" fillOpacity="0.45" />
      <circle cx="82" cy="30" r="9" fill="#090817" stroke="#818cf8" strokeWidth="1.5" className="animate-pet-ear" />
      <circle cx="82" cy="30" r="4.5" fill="#38bdf8" fillOpacity="0.45" />

      {/* Broad Bear Head */}
      <ellipse cx="60" cy="50" rx="29" ry="24" fill={`url(#${furG})`} stroke="#818cf8" strokeWidth="1.7" />
      {/* Muzzle */}
      <ellipse cx="60" cy="59" rx="14" ry="10" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="1" />
      <polygon points="55,54 65,54 60,60" fill="#bae6fd" />
      {/* Signature Battle Scar over Left Eye */}
      <line x1="42" y1="35" x2="51" y2="54" stroke="#c4b5fd" strokeWidth="1.8" strokeLinecap="round" />

      {/* Glowing Cyan-Violet Bear Eyes */}
      <g className="animate-pet-blink">
        <path d="M41 44 L53 47 L43 50 Z" fill="#38bdf8" />
        <circle cx="46" cy="47" r="1.4" fill="#ffffff" />
        <path d="M79 44 L67 47 L77 50 Z" fill="#38bdf8" />
        <circle cx="74" cy="47" r="1.4" fill="#ffffff" />
      </g>

      {/* Fang Grin */}
      <path d="M51 64 Q60 67 69 64" stroke="#7dd3fc" strokeWidth="1.4" fill="none" />
      <polygon points="52,64 55,64 53.5,68" fill="#ffffff" />
      <polygon points="65,64 68,64 66.5,68" fill="#ffffff" />

      {isStudying && <ShadowHeadphonesOverlay cy={48} glowColor="#38bdf8" />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <ShadowRankSigil x={48} y={6} rankLevel={rankLevel} color="#38bdf8" />
    </svg>
  );
};

// 4. KNIGHT IRON (Shadow Shield Vanguard)
const Iron2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const plateG = `iron-plate-${uid}`;
  const shieldG = `iron-shield-${uid}`;

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <linearGradient id={plateG} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#111827" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>
        <linearGradient id={shieldG} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#09090b" />
        </linearGradient>
      </defs>

      {/* Dark Knight Cloak Behind */}
      <path d="M32 68 L22 103 L60 99 L98 103 L88 68 Z" fill="#090714" stroke="#6366f1" strokeWidth="1.2" />

      {/* Heavy Broad Armored Body */}
      <path d="M33 68 L87 68 L83 102 L37 102 Z" fill={`url(#${plateG})`} stroke="#94a3b8" strokeWidth="1.6" />
      {/* Studded Broad Pauldrons */}
      <path d="M21 67 C24 57 39 58 43 71 L24 76 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />
      <path d="M99 67 C96 57 81 58 77 71 L96 76 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.4" />

      {/* Towering Shadow Kite Shield at Left */}
      <path
        d="M12 52 L34 46 L34 86 L23 101 L12 86 Z"
        fill={`url(#${shieldG})`}
        stroke="#38bdf8"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <line x1="23" y1="53" x2="23" y2="92" stroke="#a855f7" strokeWidth="1.8" />
      <line x1="15" y1="68" x2="31" y2="68" stroke="#a855f7" strokeWidth="1.8" />

      {/* Twin Knight Helm Horns */}
      <path d="M40 34 C29 29 25 18 30 12 C32 19 37 24 44 26 Z" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1" />
      <path d="M80 34 C91 29 95 18 90 12 C88 19 83 24 76 26 Z" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="1" />

      {/* Heavy Rounded Vanguard Helm */}
      <path
        d="M36 33 C36 18 84 18 84 33 L82 62 L60 70 L38 62 Z"
        fill={`url(#${plateG})`}
        stroke="#cbd5e1"
        strokeWidth="1.8"
      />
      {/* T-Visor Opening & Glowing Cyan Eyes */}
      <path d="M42 42 L78 42 L75 50 L64 50 L64 63 L56 63 L56 50 L45 50 Z" fill="#020617" stroke="#64748b" strokeWidth="1.2" />
      <g className="animate-pet-blink">
        <rect x="47" y="44" width="8" height="4" rx="1.5" fill="#38bdf8" />
        <rect x="65" y="44" width="8" height="4" rx="1.5" fill="#38bdf8" />
      </g>

      {isStudying && <ShadowHeadphonesOverlay cy={44} glowColor="#38bdf8" />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <ShadowRankSigil x={48} y={2} rankLevel={rankLevel} color="#38bdf8" />
    </svg>
  );
};

// 5. ARCHMAGE TUSK (Shadow High-Orc Shaman)
const Tusk2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const robeG = `tusk-robe-${uid}`;
  const orbG = `tusk-orb-${uid}`;

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <radialGradient id={robeG} cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#3b0764" />
          <stop offset="65%" stopColor="#18082b" />
          <stop offset="100%" stopColor="#07020f" />
        </radialGradient>
        <radialGradient id={orbG} cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#f43f5e" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
      </defs>

      {/* Mystical Shadow Aura Ring */}
      <ellipse cx="60" cy="99" rx="36" ry="10" fill="#a855f7" fillOpacity="0.22" />

      {/* Shamanic Robe & Tattered Mantle */}
      <path
        d="M32 69 L88 69 L94 103 L75 99 L60 105 L45 99 L26 103 Z"
        fill={`url(#${robeG})`}
        stroke="#a855f7"
        strokeWidth="1.5"
      />
      {/* Shaman Bead Necklace */}
      <circle cx="45" cy="73" r="3.2" fill="#e2e8f0" stroke="#7c3aed" strokeWidth="1" />
      <circle cx="52" cy="77" r="3.4" fill="#f43f5e" stroke="#fda4af" strokeWidth="1" />
      <circle cx="60" cy="79" r="3.8" fill="#fbbf24" stroke="#fef08a" strokeWidth="1" />
      <circle cx="68" cy="77" r="3.4" fill="#f43f5e" stroke="#fda4af" strokeWidth="1" />
      <circle cx="75" cy="73" r="3.2" fill="#e2e8f0" stroke="#7c3aed" strokeWidth="1" />

      {/* Floating Orb of Avarice (right side) */}
      <g className="animate-pet-idle">
        <circle cx="96" cy="58" r="10" fill="#f43f5e" fillOpacity="0.22" />
        <circle cx="96" cy="58" r="6.5" fill={`url(#${orbG})`} stroke="#fde68a" strokeWidth="1.2" />
      </g>

      {/* High-Orc Shaman Hood & Crown Crest */}
      <path d="M35 38 L44 17 L60 23 L76 17 L85 38 Z" fill="#1e0b36" stroke="#c084fc" strokeWidth="1.4" />
      <ellipse cx="60" cy="48" rx="25" ry="22" fill="#0d051a" stroke="#a855f7" strokeWidth="1.7" />
      {/* Forehead Arcane Rune */}
      <polygon points="60,30 64,36 60,42 56,36" fill="#f43f5e" stroke="#fde68a" strokeWidth="0.9" />

      {/* Piercing Ruby-Violet Caster Eyes */}
      <g className="animate-pet-blink">
        <path d="M42 44 L54 47.5 L44 50.5 Z" fill="#fb7185" />
        <circle cx="47" cy="47.5" r="1.3" fill="#fef08a" />
        <path d="M78 44 L66 47.5 L76 50.5 Z" fill="#fb7185" />
        <circle cx="73" cy="47.5" r="1.3" fill="#fef08a" />
      </g>

      {/* Iconic Twin Upward-Curving Ivory Tusks */}
      <path d="M42 59 C36 53 36 45 41 42 C41 48 44 54 48 58 Z" fill="#f8fafc" stroke="#c084fc" strokeWidth="1" />
      <path d="M78 59 C84 53 84 45 79 42 C79 48 76 54 72 58 Z" fill="#f8fafc" stroke="#c084fc" strokeWidth="1" />
      <path d="M51 60 Q60 63 69 60" stroke="#c084fc" strokeWidth="1.5" fill="none" />

      {isStudying && <ShadowHeadphonesOverlay cy={46} glowColor="#f43f5e" />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <ShadowRankSigil x={48} y={1} rankLevel={rankLevel} color="#f43f5e" />
    </svg>
  );
};

// 6. GRAND-MARSHAL BELLION (Four-Winged Shadow Sovereign Knight)
const Bellion2D: React.FC<PetVisualProps> = ({ rankLevel, isStudying, isOnBreak, mood }) => {
  const uid = useId().replace(/:/g, '');
  const wingG = `bellion-wing-${uid}`;
  const armorG = `bellion-armor-${uid}`;

  return (
    <svg width="120" height="120" viewBox="0 0 120 120" className="overflow-visible">
      <defs>
        <linearGradient id={wingG} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#31105f" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={armorG} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="55%" stopColor="#09071a" />
          <stop offset="100%" stopColor="#030208" />
        </linearGradient>
      </defs>

      {/* Four Sovereign Shadow Wings */}
      <g className="animate-pet-wing">
        {/* Upper pair */}
        <path d="M44 58 L8 25 L16 48 L36 60 Z" fill={`url(#${wingG})`} stroke="#c4b5fd" strokeWidth="1.2" />
        <path d="M76 58 L112 25 L104 48 L84 60 Z" fill={`url(#${wingG})`} stroke="#c4b5fd" strokeWidth="1.2" />
        {/* Lower pair */}
        <path d="M44 72 L13 68 L22 86 L42 82 Z" fill={`url(#${wingG})`} stroke="#8b5cf6" strokeWidth="1.1" />
        <path d="M76 72 L107 68 L98 86 L78 82 Z" fill={`url(#${wingG})`} stroke="#8b5cf6" strokeWidth="1.1" />
      </g>

      {/* Articulated Shadow Whip-Sword Coiling on Right */}
      <path
        d="M84 78 C98 78 106 90 96 98 C89 104 102 108 110 100"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="4 2"
      />

      {/* Sovereign Chest Armor & Pauldrons */}
      <path d="M36 69 L84 69 L79 102 L60 108 L41 102 Z" fill={`url(#${armorG})`} stroke="#8b5cf6" strokeWidth="1.6" />
      <path d="M27 68 L44 65 L42 79 L26 77 Z" fill="#0f0b26" stroke="#c4b5fd" strokeWidth="1.3" />
      <path d="M93 68 L76 65 L78 79 L94 77 Z" fill="#0f0b26" stroke="#c4b5fd" strokeWidth="1.3" />
      <polygon points="60,74 66,84 60,94 54,84" fill="#8b5cf6" stroke="#e0f2fe" strokeWidth="1" />

      {/* Winged Grand-Marshal Helm */}
      <path d="M40 36 L27 20 L45 27 Z" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.2" />
      <path d="M80 36 L93 20 L75 27 Z" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.2" />
      <path
        d="M60 19 L80 32 L76 61 L60 69 L44 61 L40 32 Z"
        fill={`url(#${armorG})`}
        stroke="#c4b5fd"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Forehead Sovereign Crest */}
      <polygon points="60,22 63.5,29 60,36 56.5,29" fill="#38bdf8" stroke="#f5f3ff" strokeWidth="0.9" />

      {/* Luminous Violet-Azure Marshal Eyes */}
      <g className="animate-pet-blink">
        <path d="M44 43 L56 46.5 L46 49 Z" fill="#38bdf8" />
        <circle cx="49" cy="46" r="1.3" fill="#ffffff" />
        <path d="M76 43 L64 46.5 L74 49 Z" fill="#38bdf8" />
        <circle cx="71" cy="46" r="1.3" fill="#ffffff" />
      </g>

      {/* Stoic Mouthplate */}
      <path d="M51 56 L60 60 L69 56" fill="none" stroke="#a78bfa" strokeWidth="1.4" strokeLinecap="round" />

      {isStudying && <ShadowHeadphonesOverlay cy={45} glowColor="#a78bfa" />}
      {isOnBreak && <PetCoffeeProp />}
      <PetMoodOverlay mood={mood} />
      <ShadowRankSigil x={48} y={2} rankLevel={rankLevel} color="#c084fc" />
    </svg>
  );
};

