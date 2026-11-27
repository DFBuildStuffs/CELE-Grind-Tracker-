import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Swords,
  Crown,
  Flame,
  Shield,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Star,
  Search,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Bookmark,
  Award,
  Compass,
  BookOpen,
  Scale,
  AlertTriangle,
  X,
  Trophy,
  Clock,
  Check,
  Zap,
  History,
  ChevronsUp,
  ArrowUpCircle,
  Play,
  ChevronsDown,
  SlidersHorizontal,
  KeyRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { getGateTopics, loadGateKeys } from '../utils/gateStorage';
import {
  AREA_META,
  ASCENSION_ACHIEVEMENTS,
  ASCENSION_TOPICS,
  ASCENSION_TOPIC_MAP,
  AscensionAchievementDef,
  CHALLENGE_TIERS,
  HUNTER_RANKS,
  MAX_TOTAL_RP,
  TIER_ORDER,
  getNextRecommendedTopics,
  getTierUpgradeDelta,
  getUpgradeableTiers,
} from '../data/ascensionData';
import {
  AscensionArea,
  AscensionTopicClaim,
  AscensionTopicDef,
  ChallengeTier,
} from '../types';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';
import { HunterRankAvatar, RANK_VISUAL_CONFIG } from './HunterRankAvatar';
import { LiveAscensionProgressBar } from './LiveAscensionProgressBar';
import { getRankButtonTheme } from '../utils/rankAuraTheme';
import { resolveEquippedAvatar } from '../data/hunterAvatars';
import { HunterAvatarModal } from './HunterAvatarModal';
import { HunterAvatarSelectionPanel } from './HunterAvatarSelectionPanel';
import { SoloLevelingSystemPanel } from './SoloLevelingSystemPanel';

type AscensionTab = 'tree' | 'challenges' | 'achievements' | 'avatars';
type ClaimStatusFilter = 'ALL' | 'AVAILABLE' | 'IN_PROGRESS' | 'CLEARED';
type StarFilter = 'ALL' | '5' | '4' | '3' | 'LOW' | 'UNRATED';

const ACHIEVEMENT_ICONS: Record<AscensionAchievementDef['iconKey'], React.ReactNode> = {
  awakening: <Zap className="w-5 h-5" />,
  flame: <Flame className="w-5 h-5" />,
  compass: <Compass className="w-5 h-5" />,
  shield: <Shield className="w-5 h-5" />,
  crown: <Crown className="w-5 h-5" />,
  swords: <Swords className="w-5 h-5" />,
  book: <BookOpen className="w-5 h-5" />,
  star: <Star className="w-5 h-5" />,
  balance: <Scale className="w-5 h-5" />,
  national: <Trophy className="w-5 h-5" />,
};

export const AscensionView: React.FC = () => {
  const {
    userProfile,
    activeThemeId,
    soundSettings,
    ascensionState,
    ascensionMetrics,
    toggleAscensionInProgress,
    completeAscensionChallenge,
    equipAscensionTitle,
    replayRankCeremony,
    launchGateForTopic,
    setView,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const reducedMotion = soundSettings.reducedMotion;

  const gateCountByTopicId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const gate of loadGateKeys()) {
      for (const ref of getGateTopics(gate)) {
        if (ref.topicId) counts[ref.topicId] = (counts[ref.topicId] || 0) + 1;
      }
    }
    return counts;
  }, []);

  const [activeTab, setActiveTab] = useState<AscensionTab>('tree');
  const [areaFilter, setAreaFilter] = useState<'ALL' | AscensionArea>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [starFilter, setStarFilter] = useState<StarFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<ClaimStatusFilter>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Collapsed by default across ALL areas (ALL / MSTE / PSAD / HPGE): topics show only when clicking a category
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = useState(false);

  // Rank Thresholds & Avatar Armory Modals
  const [isThresholdsModalOpen, setIsThresholdsModalOpen] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const skillTreeRef = useRef<HTMLDivElement | null>(null);

  const handleJumpToSkillTree = () => {
    setActiveTab('tree');
    skillTreeRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const handleOpenAvatarSelection = () => {
    setActiveTab('avatars');
    skillTreeRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  // Challenge Modal state (Three-Choice Reward Flow)
  const [challengeModalTopic, setChallengeModalTopic] = useState<AscensionTopicDef | null>(null);
  const [selectedTier, setSelectedTier] = useState<ChallengeTier>('intermediate');
  const [checkedSteps, setCheckedSteps] = useState<[boolean, boolean]>([false, false]);
  const [verificationMode, setVerificationMode] = useState<'drill' | 'derivation' | 'concept'>('drill');
  const [challengeNote, setChallengeNote] = useState('');

  // Read-only Claim Receipt Modal for already claimed topics
  const [receiptTopic, setReceiptTopic] = useState<{
    topic: AscensionTopicDef;
    claim: AscensionTopicClaim;
  } | null>(null);

  useModalDismiss(Boolean(challengeModalTopic), () => setChallengeModalTopic(null));
  useModalDismiss(Boolean(receiptTopic), () => setReceiptTopic(null));
  useModalDismiss(isThresholdsModalOpen, () => setIsThresholdsModalOpen(false));

  const openChallengeModal = (topic: AscensionTopicDef, preferUpgrade: boolean = false) => {
    const existingClaim = ascensionState.topicClaims[topic.id];
    const upgradeOptions = getUpgradeableTiers(existingClaim);

    if (existingClaim && (!preferUpgrade || upgradeOptions.length === 0)) {
      setReceiptTopic({ topic, claim: existingClaim });
      return;
    }

    setReceiptTopic(null);
    setChallengeModalTopic(topic);
    setSelectedTier(existingClaim ? upgradeOptions[0] : 'intermediate');
    setCheckedSteps([false, false]);
    setVerificationMode(existingClaim?.verificationMode || 'drill');
    setChallengeNote(existingClaim?.note || '');
  };

  const handleSubmitChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeModalTopic) return;
    if (!checkedSteps[0] || !checkedSteps[1]) return;

    const result = completeAscensionChallenge({
      topicId: challengeModalTopic.id,
      tier: selectedTier,
      verificationMode,
      note: challengeNote,
    });
    if (result.success) {
      setChallengeModalTopic(null);
    }
  };

  // Equipped Hunter Title & Avatar
  const equippedAchievement = useMemo(() => {
    const unlockedIds = new Set(ascensionMetrics.unlockedAchievements.map((a) => a.id));
    if (unlockedIds.has(ascensionState.equippedTitleId)) {
      return ASCENSION_ACHIEVEMENTS.find((a) => a.id === ascensionState.equippedTitleId) || null;
    }
    return ascensionMetrics.unlockedAchievements[0] || null;
  }, [ascensionState.equippedTitleId, ascensionMetrics.unlockedAchievements]);

  const equippedAvatar = useMemo(
    () => resolveEquippedAvatar(ascensionState.equippedAvatarId, ascensionMetrics),
    [ascensionState.equippedAvatarId, ascensionMetrics]
  );

  // Available subjects based on selected Area filter
  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    ASCENSION_TOPICS.forEach((t) => {
      if (areaFilter === 'ALL' || t.area === areaFilter) {
        set.add(t.subjectArea);
      }
    });
    return Array.from(set);
  }, [areaFilter]);

  const handleAreaChange = (nextArea: 'ALL' | AscensionArea) => {
    setAreaFilter(nextArea);
    setSubjectFilter('ALL');
  };

  // Filtered Topics
  const filteredTopics = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return ASCENSION_TOPICS.filter((t) => {
      if (areaFilter !== 'ALL' && t.area !== areaFilter) return false;
      if (subjectFilter !== 'ALL' && t.subjectArea !== subjectFilter) return false;

      if (starFilter === '5' && t.starRating !== 5) return false;
      if (starFilter === '4' && t.starRating !== 4) return false;
      if (starFilter === '3' && t.starRating !== 3) return false;
      if (starFilter === 'LOW' && (t.starRating === null || t.starRating > 2)) return false;
      if (starFilter === 'UNRATED' && t.starRating !== null) return false;

      const isClaimed = Boolean(ascensionState.topicClaims[t.id]);
      const isInProgress = !isClaimed && ascensionState.inProgressTopicIds.includes(t.id);

      if (statusFilter === 'AVAILABLE' && (isClaimed || isInProgress)) return false;
      if (statusFilter === 'IN_PROGRESS' && !isInProgress) return false;
      if (statusFilter === 'CLEARED' && !isClaimed) return false;

      if (q) {
        const hay = `${t.code} ${t.area} ${t.subjectArea} ${t.title} ${t.remarks}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [areaFilter, subjectFilter, starFilter, statusFilter, searchTerm, ascensionState]);

  // Group filtered topics by `${area}::${subjectArea}`
  const groupedSubjects = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        area: AscensionArea;
        subjectArea: string;
        topics: AscensionTopicDef[];
      }
    >();

    for (const t of filteredTopics) {
      const key = `${t.area}::${t.subjectArea}`;
      if (!map.has(key)) {
        map.set(key, { key, area: t.area, subjectArea: t.subjectArea, topics: [] });
      }
      map.get(key)!.topics.push(t);
    }

    return Array.from(map.values());
  }, [filteredTopics]);

  const toggleSubjectExpand = (key: string) => {
    setExpandedSubjects((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Active & Recommended Eligible Quests + Completed Claims History for Challenges Tab
  const activeQuestTopics = useMemo(
    () =>
      ascensionState.inProgressTopicIds
        .map((id) => ASCENSION_TOPIC_MAP[id])
        .filter((t): t is AscensionTopicDef => Boolean(t && !ascensionState.topicClaims[t.id])),
    [ascensionState.inProgressTopicIds, ascensionState.topicClaims]
  );

  const recommendedHighYieldTopics = useMemo(
    () =>
      ASCENSION_TOPICS.filter(
        (t) =>
          !ascensionState.topicClaims[t.id] &&
          !ascensionState.inProgressTopicIds.includes(t.id) &&
          t.starRating === 5
      ).slice(0, 9),
    [ascensionState.topicClaims, ascensionState.inProgressTopicIds]
  );

  const completedClaimsSorted = useMemo(() => {
    return (Object.values(ascensionState.topicClaims) as AscensionTopicClaim[])
      .map((claim) => ({
        claim,
        topic: ASCENSION_TOPIC_MAP[claim.topicId],
      }))
      .filter((item): item is { claim: AscensionTopicClaim; topic: AscensionTopicDef } => Boolean(item.topic))
      .sort((a, b) => b.claim.completedAt - a.claim.completedAt);
  }, [ascensionState.topicClaims]);

  const renderStars = (topic: AscensionTopicDef) => {
    if (topic.starRating === null) {
      return (
        <span
          className={`inline-flex items-center space-x-1 text-[10px] font-mono px-2 py-0.5 rounded-full border ${
            isLight
              ? 'bg-amber-50 border-amber-300 text-amber-800'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
          title={topic.ratingNote || 'PDF star rating obscured'}
        >
          <AlertTriangle className="w-3 h-3" />
          <span>Unrated</span>
        </span>
      );
    }

    return (
      <span
        className="inline-flex items-center space-x-0.5"
        title={topic.ratingNote || `Exam Importance: ${topic.starRating}/5`}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`w-3 h-3 ${
              i <= (topic.starRating || 0)
                ? 'text-amber-400 fill-amber-400'
                : isLight
                ? 'text-stone-300'
                : 'text-zinc-700'
            }`}
          />
        ))}
      </span>
    );
  };

  const {
    effectiveRank,
    rpRank,
    nextRank,
    topicRp,
    assessmentRp,
    totalRp,
    totalClaimed,
    totalTopics,
    overallCompletionPct,
    remainingRpForNextRank,
    progressPctToNextRank,
    isBalanceLocked,
    blockedTargetRank,
    balanceGateTargetRank,
    areas,
    tierCounts,
    unlockedAchievements,
  } = ascensionMetrics;

  const balanceTarget = blockedTargetRank || balanceGateTargetRank;
  const activeRankVisual = RANK_VISUAL_CONFIG[effectiveRank.id];
  const rankBtnTheme = getRankButtonTheme(effectiveRank.id, isLight);
  const priorityPick = useMemo(
    () => getNextRecommendedTopics(ascensionMetrics, ascensionState, 1)[0] || null,
    [ascensionMetrics, ascensionState]
  );
  const showSheen =
    !reducedMotion &&
    (effectiveRank.id === 'C' ||
      effectiveRank.id === 'B' ||
      effectiveRank.id === 'A' ||
      effectiveRank.id === 'S' ||
      effectiveRank.id === 'NATIONAL');

  const areaSurfaceTint =
    areaFilter === 'MSTE'
      ? isLight
        ? 'border-sky-300 bg-sky-50/40'
        : 'border-sky-500/35 bg-sky-950/15'
      : areaFilter === 'PSAD'
      ? isLight
        ? 'border-amber-300 bg-amber-50/40'
        : 'border-amber-500/35 bg-amber-950/15'
      : areaFilter === 'HPGE'
      ? isLight
        ? 'border-emerald-300 bg-emerald-50/40'
        : 'border-emerald-500/35 bg-emerald-950/15'
      : '';

  return (
    <div className="space-y-5 min-w-0 max-w-full overflow-hidden">
      {/* =====================================================================
          1. HUNTER RANK PROFILE & LIVE PROGRESSION CARD (EVOLVING RANK FRAME)
         ===================================================================== */}
      <section
        className={`ascension-rank-frame ascension-rank-frame-${effectiveRank.id} rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden ${
          isLight
            ? 'bg-[#fdfbf7] text-[#28231d]'
            : 'bg-gradient-to-br from-zinc-950 via-zinc-900/95 to-zinc-950 text-white'
        }`}
        style={{
          boxShadow: `0 16px 40px -16px ${activeRankVisual.glow}`,
        }}
      >
        <div className="ascension-rank-frame-border" aria-hidden="true" />
        {showSheen && <div className="ascension-rank-frame-sheen" aria-hidden="true" />}

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 min-w-0">
          {/* Left: Dynamic Rank Frame Halo + Animated Rank Avatar + Concise Identity */}
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={handleOpenAvatarSelection}
              className={`ascension-avatar-halo ascension-avatar-halo-${effectiveRank.id} shrink-0 group relative cursor-pointer rounded-[1.45rem] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
              title={`Equipped: ${equippedAvatar.name} — Click to open Avatar Selection`}
              aria-label={`Change Solo Leveling Avatar (Currently ${equippedAvatar.name})`}
            >
              <div
                className="ascension-avatar-halo-ring"
                style={{
                  background:
                    effectiveRank.id === 'S' || effectiveRank.id === 'NATIONAL'
                      ? undefined
                      : `linear-gradient(135deg, ${activeRankVisual.primary}, ${activeRankVisual.secondary})`,
                }}
                aria-hidden="true"
              />
              <HunterRankAvatar
                rankId={effectiveRank.id}
                avatarId={equippedAvatar.id}
                size="lg"
                isLight={isLight}
                animated={!reducedMotion}
              />
              <span
                className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-md text-[9px] font-mono font-black uppercase tracking-wider bg-zinc-950/90 text-sky-300 border border-sky-400/50 shadow opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none"
              >
                Armory
              </span>
            </button>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span
                  className="font-black uppercase tracking-wider"
                  style={{ color: isLight ? activeRankVisual.primary : activeRankVisual.secondary }}
                >
                  {effectiveRank.shortLabel} Profile
                </span>
                <span className="opacity-40">&middot;</span>
                <span className={`font-bold truncate ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                  {equippedAvatar.name}
                </span>
                {equippedAchievement && (
                  <>
                    <span className="opacity-40">&middot;</span>
                    <span className="inline-flex items-center space-x-1 font-bold text-amber-500">
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span>{equippedAchievement.unlockableHunterTitle}</span>
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black font-mono tracking-tight truncate">
                {effectiveRank.name}
              </h1>

              <p className={`text-xs font-mono ${isLight ? 'text-[#5a5247]' : 'text-zinc-400'}`}>
                Engr. {userProfile.name || 'Candidate'} &middot;{' '}
                <span className="text-amber-500 font-bold">
                  {totalClaimed}/{totalTopics} Topics
                </span>{' '}
                ({overallCompletionPct}%)
                {ascensionMetrics.gateVerifiedCount > 0 && (
                  <>
                    {' '}
                    &middot;{' '}
                    <span className="text-emerald-400 font-bold">
                      {ascensionMetrics.gateVerifiedCount} Gate-Verified
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Right: 4 Compact Metric Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5 shrink-0">
            <div
              className={`p-3 rounded-2xl border min-w-0 ${
                isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950/80 border-zinc-800'
              }`}
            >
              <span className="text-[10px] font-mono uppercase opacity-70 block">Total RP</span>
              <span className="text-lg font-black font-mono text-amber-500 block tabular-nums">
                {totalRp.toLocaleString()}
              </span>
              <span className="text-[10px] font-mono opacity-60 tabular-nums block truncate">
                {assessmentRp > 0
                  ? `${topicRp.toLocaleString()} Topic + ${assessmentRp.toLocaleString()} Exam`
                  : `/ ${MAX_TOTAL_RP.toLocaleString()}`}
              </span>
            </div>

            <div
              className={`p-3 rounded-2xl border min-w-0 ${
                isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950/80 border-zinc-800'
              }`}
            >
              <span className="text-[10px] font-mono uppercase opacity-70 block">Mastery</span>
              <span className="text-lg font-black font-mono text-emerald-500 block">
                {overallCompletionPct}%
              </span>
              <span className="text-[10px] font-mono opacity-60">{totalTopics - totalClaimed} left</span>
            </div>

            <div
              className={`p-3 rounded-2xl border min-w-0 ${
                isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950/80 border-zinc-800'
              }`}
            >
              <span className="text-[10px] font-mono uppercase opacity-70 block">Active</span>
              <span className="text-lg font-black font-mono text-sky-400 block">
                {activeQuestTopics.length}
              </span>
              <span className="text-[10px] font-mono opacity-60">Quests</span>
            </div>

            <div
              className={`p-3 rounded-2xl border min-w-0 ${
                isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950/80 border-zinc-800'
              }`}
            >
              <span className="text-[10px] font-mono uppercase opacity-70 block">Titles</span>
              <span className="text-lg font-black font-mono text-orange-400 block">
                {unlockedAchievements.length}/{ASCENSION_ACHIEVEMENTS.length}
              </span>
              <span className="text-[10px] font-mono opacity-60">Unlocked</span>
            </div>
          </div>
        </div>

        {/* Live Animated Rank Progress Bar + Thresholds Modal Button */}
        <div
          className={`mt-5 p-4 rounded-2xl border space-y-2 ${
            isLight ? 'bg-[#f5f0e6]/90 border-[#ded7c8]' : 'bg-zinc-950/70 border-zinc-800/90'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div className="flex items-center space-x-2 min-w-0">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="font-bold truncate">
                {nextRank ? `Next: ${nextRank.name}` : 'National Level Attained'}
              </span>
              <span className="text-[11px] font-bold text-amber-500 whitespace-nowrap tabular-nums">
                {nextRank
                  ? remainingRpForNextRank > 0
                    ? `· ${remainingRpForNextRank.toLocaleString()} RP left`
                    : `· Balance Seal (${nextRank.minAreaCompletionPct}% all)`
                  : `· ${totalRp.toLocaleString()} RP Earned`}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleOpenAvatarSelection}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold flex items-center space-x-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-all ${rankBtnTheme.softBtn}`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Avatar Selection</span>
              </button>

              <button
                type="button"
                onClick={() => setIsThresholdsModalOpen(true)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-mono font-bold flex items-center space-x-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-all ${rankBtnTheme.outlineBtn}`}
              >
                <Crown className={`w-3.5 h-3.5 shrink-0 ${rankBtnTheme.accentText}`} />
                <span>Rank Thresholds</span>
              </button>
            </div>
          </div>

          <LiveAscensionProgressBar
            percentage={progressPctToNextRank}
            primaryColor={activeRankVisual.primary}
            secondaryColor={activeRankVisual.secondary}
            heightClass="h-4"
            isLight={isLight}
            reducedMotion={reducedMotion}
            intense={true}
          />

          <div className="flex items-center justify-between text-[10px] font-mono opacity-70">
            <span>
              {effectiveRank.shortLabel} ({effectiveRank.minRp.toLocaleString()} RP)
            </span>
            <span>
              {nextRank
                ? `${nextRank.shortLabel} (${nextRank.minRp.toLocaleString()} RP${
                    nextRank.minAreaCompletionPct > 0
                      ? ` · ${nextRank.minAreaCompletionPct}% each`
                      : ''
                  })`
                : `${MAX_TOTAL_RP.toLocaleString()} RP Max`}
            </span>
          </div>
        </div>

        {/* Balance Gate Warning Banner (Only when RP threshold is met but balance gate holds rank) */}
        {isBalanceLocked && blockedTargetRank && (
          <div
            className={`mt-4 p-3.5 rounded-2xl border flex items-center gap-3 text-xs font-mono ${
              isLight
                ? 'bg-orange-50 border-orange-300 text-orange-950'
                : 'bg-orange-950/30 border-orange-500/40 text-orange-200'
            }`}
          >
            <Lock className="w-4 h-4 text-orange-500 shrink-0" />
            <p className="min-w-0 leading-snug">
              <strong>{blockedTargetRank.shortLabel}</strong> requires{' '}
              <strong>&ge;{blockedTargetRank.minAreaCompletionPct}%</strong> completion in MSTE,
              PSAD, and HPGE ({totalRp.toLocaleString()} RP qualifies for {rpRank.shortLabel}).
            </p>
          </div>
        )}
      </section>

      {/* =====================================================================
          1B. SOLO LEVELING SYSTEM STATUS WINDOW (TELEMETRY & RADAR STATS)
         ===================================================================== */}
      <SoloLevelingSystemPanel
        onOpenAvatarSelection={handleOpenAvatarSelection}
        onJumpToSkillTree={handleJumpToSkillTree}
      />

      {/* =====================================================================
          2. BALANCED ADVANCEMENT GATE (COMPACT TRI-AREA STATUS STRIP)
         ===================================================================== */}
      <section
        className={`rounded-3xl border p-4 sm:p-5 space-y-3 min-w-0 ${
          isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Scale className="w-4 h-4 text-amber-500 shrink-0" />
            <h2 className="font-mono font-extrabold text-xs sm:text-sm uppercase tracking-wider">
              Balanced Advancement Gate
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold text-amber-500">
            S-Rank &ge;60% &middot; National &ge;90% each area
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {(['MSTE', 'PSAD', 'HPGE'] as AscensionArea[]).map((areaKey) => {
            const m = areas[areaKey];
            const targetPct = balanceTarget?.minAreaCompletionPct || 60;
            const targetCount =
              targetPct === 90 ? m.requiredForNationalCount : m.requiredForSCount;
            const missing = Math.max(0, targetCount - m.completed);
            const met = m.completionPct >= targetPct;

            return (
              <div key={areaKey} className="space-y-1 min-w-0">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold">
                    {areaKey} ({m.completed}/{m.total})
                  </span>
                  <span className={met ? 'text-emerald-500 font-bold' : 'text-amber-500 font-bold'}>
                    {m.completionPct}% {met ? '✓' : `· ${missing} for ${targetPct}%`}
                  </span>
                </div>
                <LiveAscensionProgressBar
                  percentage={m.completionPct}
                  primaryColor={AREA_META[areaKey].primaryColor}
                  secondaryColor={AREA_META[areaKey].secondaryColor}
                  heightClass="h-2"
                  isLight={isLight}
                  reducedMotion={reducedMotion}
                  intense={false}
                  markers={[
                    { pct: 60, label: '60% S-Rank Gate' },
                    { pct: 90, label: '90% National Gate', highlight: true },
                  ]}
                />
              </div>
            );
          })}
        </div>

        {/* Concise Next High-Yield Bottleneck Pick */}
        {priorityPick && (
          <div
            className={`mt-1 pt-3 border-t flex flex-wrap items-center justify-between gap-2.5 ${
              isLight ? 'border-[#ded7c8]' : 'border-zinc-800/70'
            }`}
          >
            <div className="flex items-center space-x-2 min-w-0 text-xs font-mono">
              <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="opacity-70 shrink-0">Priority Pick:</span>
              <span className={`font-black shrink-0 ${AREA_META[priorityPick.area].colorClass}`}>
                {priorityPick.code}
              </span>
              <span className="font-bold truncate">{priorityPick.title}</span>
              {priorityPick.starRating === 5 && (
                <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => launchGateForTopic(priorityPick.id)}
                className={`px-3 py-1.5 rounded-xl border font-mono font-bold text-[11px] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${rankBtnTheme.outlineBtn}`}
                title="Open or create an Ascension Gate exam for this topic"
              >
                <KeyRound className={`w-3.5 h-3.5 shrink-0 ${rankBtnTheme.accentText}`} />
                <span>Gate</span>
              </button>
              <button
                type="button"
                onClick={() => openChallengeModal(priorityPick)}
                className={`px-3 py-1.5 rounded-xl font-mono font-bold text-[11px] shrink-0 whitespace-nowrap cursor-pointer transition-colors ${rankBtnTheme.softBtn}`}
              >
                Start Challenge &rarr;
              </button>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          3. THREE CELE EXAMINATION AREA CARDS (MSTE 122 | PSAD 50 | HPGE 39)
         ===================================================================== */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 min-w-0">
        {(['MSTE', 'PSAD', 'HPGE'] as AscensionArea[]).map((areaKey) => {
          const meta = AREA_META[areaKey];
          const stat = areas[areaKey];
          const isSelected = areaFilter === areaKey;

          return (
            <button
              key={areaKey}
              type="button"
              onClick={() => {
                setActiveTab('tree');
                handleAreaChange(isSelected ? 'ALL' : areaKey);
              }}
              className={`text-left rounded-3xl border p-4 sm:p-5 transition-all cursor-pointer fluid-card min-w-0 ${
                isSelected
                  ? 'border-amber-500 ring-2 ring-amber-500/30 ' +
                    (isLight ? 'bg-[#fffaf0]' : 'bg-zinc-900')
                  : isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] hover:border-amber-500/60'
                  : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-black font-mono ${meta.colorClass}`}>
                      {areaKey}
                    </span>
                    <span className="text-[10px] font-mono opacity-65">
                      {meta.celeWeight}
                    </span>
                  </div>
                  <p className={`text-[11px] font-mono mt-0.5 truncate ${isLight ? 'text-[#5a5247]' : 'text-zinc-400'}`}>
                    {meta.fullName}
                  </p>
                </div>

                <span className="text-lg font-black font-mono shrink-0">
                  {stat.completionPct}%
                </span>
              </div>

              <div className="mt-2.5">
                <LiveAscensionProgressBar
                  percentage={stat.completionPct}
                  primaryColor={meta.primaryColor}
                  secondaryColor={meta.secondaryColor}
                  heightClass="h-2.5"
                  isLight={isLight}
                  reducedMotion={reducedMotion}
                  intense={false}
                  markers={[
                    { pct: 60, label: '60% S-Rank Threshold' },
                    { pct: 90, label: '90% National Level Threshold', highlight: true },
                  ]}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 mt-2.5 pt-2.5 border-t border-zinc-800/40 text-[11px] font-mono">
                <div>
                  <span className="opacity-65 block text-[10px]">Done</span>
                  <span className="font-bold text-emerald-500">
                    {stat.completed}/{stat.total}
                  </span>
                </div>
                <div>
                  <span className="opacity-65 block text-[10px]">Left</span>
                  <span className="font-bold">{stat.remaining}</span>
                </div>
                <div className="text-right">
                  <span className="opacity-65 block text-[10px]">RP</span>
                  <span className="font-bold text-amber-500">
                    {stat.earnedRp.toLocaleString()}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* =====================================================================
          4. ASCENSION NAVIGATION TABS
         ===================================================================== */}
      <div ref={skillTreeRef} className="flex flex-wrap items-center gap-2 scroll-mt-4">
        <button
          type="button"
          onClick={() => setActiveTab('tree')}
          className={`px-4 py-2.5 rounded-2xl border font-mono font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'tree'
              ? rankBtnTheme.tabActive
              : isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-zinc-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
          }`}
        >
          <Swords className="w-4 h-4 shrink-0" />
          <span>Skill Tree ({totalTopics})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('challenges')}
          className={`px-4 py-2.5 rounded-2xl border font-mono font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'challenges'
              ? rankBtnTheme.tabActive
              : isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-zinc-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
          }`}
        >
          <History className="w-4 h-4 shrink-0" />
          <span>Challenges ({totalClaimed})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('achievements')}
          className={`px-4 py-2.5 rounded-2xl border font-mono font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'achievements'
              ? rankBtnTheme.tabActive
              : isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-zinc-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
          }`}
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span>
            Titles ({unlockedAchievements.length}/{ASCENSION_ACHIEVEMENTS.length})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('avatars')}
          className={`px-4 py-2.5 rounded-2xl border font-mono font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'avatars'
              ? rankBtnTheme.tabActive
              : isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d] hover:border-zinc-400'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Avatar Selection (3)</span>
        </button>

        <button
          type="button"
          onClick={() => setView('ascension-gate')}
          className={`ml-auto px-4 py-2.5 rounded-2xl font-mono font-bold text-xs flex items-center space-x-2 transition-all cursor-pointer whitespace-nowrap ${rankBtnTheme.softBtn}`}
          title="Jump to Ascension Gate Scantron Mock Exams"
        >
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>Ascension Gate Vault</span>
        </button>
      </div>

      {/* =====================================================================
          TAB 1: SKILL TREE (CATEGORIES ONLY UNTIL CLICKED IN ALL AREAS)
         ===================================================================== */}
      {activeTab === 'tree' && (
        <section className="space-y-4 min-w-0">
          {/* Compact Filter Toolbar */}
          {(() => {
            const extraFilterCount =
              (starFilter !== 'ALL' ? 1 : 0) + (statusFilter !== 'ALL' ? 1 : 0);
            const hasAnyFilter =
              areaFilter !== 'ALL' ||
              subjectFilter !== 'ALL' ||
              starFilter !== 'ALL' ||
              statusFilter !== 'ALL' ||
              searchTerm.trim() !== '';

            return (
              <div
                className={`rounded-2xl border p-2.5 sm:p-3 space-y-2 transition-colors ${
                  areaSurfaceTint ||
                  (isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800')
                }`}
              >
                <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 min-w-0">
                  {/* Search */}
                  <div className="relative flex-1 min-w-[170px]">
                    <Search className="w-3.5 h-3.5 text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search topics or subjects..."
                      className={`w-full pl-8 pr-7 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d]'
                          : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Area Dropdown (Replaces 4 bulky Area pill buttons) */}
                  <select
                    aria-label="Filter by CELE Area"
                    value={areaFilter}
                    onChange={(e) => handleAreaChange(e.target.value as 'ALL' | AscensionArea)}
                    className={`w-full sm:w-auto sm:min-w-[135px] px-2.5 py-2 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer ${
                      areaFilter !== 'ALL'
                        ? 'border-amber-500/60 text-amber-500 ' +
                          (isLight ? 'bg-amber-50' : 'bg-amber-500/10')
                        : isLight
                        ? 'bg-white border-[#ded7c8] text-[#28231d]'
                        : 'bg-zinc-950 border-zinc-800 text-white'
                    }`}
                  >
                    <option value="ALL">All Areas ({totalTopics})</option>
                    <option value="MSTE">MSTE ({AREA_META.MSTE.totalTopics})</option>
                    <option value="PSAD">PSAD ({AREA_META.PSAD.totalTopics})</option>
                    <option value="HPGE">HPGE ({AREA_META.HPGE.totalTopics})</option>
                  </select>

                  {/* Subject Category Dropdown */}
                  <select
                    aria-label="Filter by Subject Category"
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className={`w-full sm:w-48 px-2.5 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 cursor-pointer truncate ${
                      subjectFilter !== 'ALL'
                        ? 'border-amber-500/60 text-amber-500 ' +
                          (isLight ? 'bg-amber-50' : 'bg-amber-500/10')
                        : isLight
                        ? 'bg-white border-[#ded7c8] text-[#28231d]'
                        : 'bg-zinc-950 border-zinc-800 text-white'
                    }`}
                  >
                    <option value="ALL">All Categories ({availableSubjects.length})</option>
                    {availableSubjects.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>

                  {/* Compact Utility Actions (1 Filter Toggle + 1 Expand/Collapse Toggle) */}
                  <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                    <button
                      type="button"
                      onClick={() => setIsMoreFiltersOpen((prev) => !prev)}
                      aria-expanded={isMoreFiltersOpen}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-mono font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isMoreFiltersOpen || extraFilterCount > 0
                          ? rankBtnTheme.softBtn
                          : isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-zinc-400'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Filters{extraFilterCount > 0 ? ` (${extraFilterCount})` : ''}</span>
                    </button>

                    {expandedSubjects.size > 0 ? (
                      <button
                        type="button"
                        onClick={() => setExpandedSubjects(new Set())}
                        className={`px-2.5 py-2 rounded-xl border text-xs font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${rankBtnTheme.outlineBtn}`}
                      >
                        <ChevronsUp className="w-3.5 h-3.5" />
                        <span>Collapse</span>
                      </button>
                    ) : (
                      hasAnyFilter &&
                      groupedSubjects.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSubjects(new Set(groupedSubjects.map((g) => g.key)))
                          }
                          className={`px-2.5 py-2 rounded-xl text-xs font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${rankBtnTheme.softBtn}`}
                        >
                          <ChevronsDown className="w-3.5 h-3.5" />
                          <span>Expand</span>
                        </button>
                      )
                    )}

                    <span
                      className={`text-[11px] font-mono tabular-nums px-1.5 whitespace-nowrap ${
                        searchTerm.trim() ? 'font-bold text-amber-500' : 'opacity-65'
                      }`}
                    >
                      {groupedSubjects.length} · {filteredTopics.length}
                    </span>
                  </div>
                </div>

                {/* Collapsible Secondary Filters (Importance ★ & Status) */}
                {isMoreFiltersOpen && (
                  <div
                    className={`pt-2 border-t flex flex-wrap items-center gap-2 text-xs font-mono ${
                      isLight ? 'border-[#ded7c8]' : 'border-zinc-800/80'
                    }`}
                  >
                    <select
                      aria-label="Filter by Exam Importance"
                      value={starFilter}
                      onChange={(e) => setStarFilter(e.target.value as StarFilter)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 cursor-pointer ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d]'
                          : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    >
                      <option value="ALL">All Importance (★)</option>
                      <option value="5">5★ Must-Master</option>
                      <option value="4">4★ High Yield</option>
                      <option value="3">3★ Core</option>
                      <option value="LOW">1–2★ Supporting</option>
                      <option value="UNRATED">Unrated</option>
                    </select>

                    <select
                      aria-label="Filter by Quest Status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as ClaimStatusFilter)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 cursor-pointer ${
                        isLight
                          ? 'bg-white border-[#ded7c8] text-[#28231d]'
                          : 'bg-zinc-950 border-zinc-800 text-white'
                      }`}
                    >
                      <option value="ALL">All Status</option>
                      <option value="AVAILABLE">Available</option>
                      <option value="IN_PROGRESS">Active</option>
                      <option value="CLEARED">Cleared</option>
                    </select>

                    {hasAnyFilter && (
                      <button
                        type="button"
                        onClick={() => {
                          setAreaFilter('ALL');
                          setSubjectFilter('ALL');
                          setStarFilter('ALL');
                          setStatusFilter('ALL');
                          setSearchTerm('');
                        }}
                        className={`ml-auto text-[11px] font-mono font-bold hover:underline cursor-pointer whitespace-nowrap ${rankBtnTheme.accentText}`}
                      >
                        Reset All
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Grouped Subject Category Cards — Topics reveal ONLY on category click */}
          {groupedSubjects.length === 0 ? (
            <div
              className={`rounded-3xl border p-8 text-center space-y-2 font-mono ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/80 border-zinc-800'
              }`}
            >
              <p className="text-sm font-bold">No matching categories or topics.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {groupedSubjects.map((group) => {
                const isExpanded = expandedSubjects.has(group.key);
                const clearedInGroup = group.topics.filter(
                  (t) => Boolean(ascensionState.topicClaims[t.id])
                ).length;
                const earnedInGroup = group.topics.reduce(
                  (sum, t) => sum + (ascensionState.topicClaims[t.id]?.rpAwarded || 0),
                  0
                );

                return (
                  <div
                    key={group.key}
                    className={`rounded-2xl border overflow-hidden transition-colors ${
                      areaFilter !== 'ALL'
                        ? `${AREA_META[group.area].borderClass} ` +
                          (isLight ? 'bg-[#fdfbf7]' : 'bg-zinc-900/90')
                        : isLight
                        ? 'bg-[#fdfbf7] border-[#ded7c8]'
                        : 'bg-zinc-900/90 border-zinc-800'
                    }`}
                  >
                    {/* Clickable Category Header */}
                    <button
                      type="button"
                      onClick={() => toggleSubjectExpand(group.key)}
                      className={`w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isLight ? 'hover:bg-[#f5f0e6]' : 'hover:bg-zinc-800/40'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-amber-500 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-amber-500 shrink-0" />
                        )}
                        <span
                          className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-lg border shrink-0 ${
                            AREA_META[group.area].badgeClass
                          }`}
                        >
                          {group.area}
                        </span>
                        <h3 className="font-mono font-extrabold text-xs sm:text-sm truncate">
                          {group.subjectArea}
                        </h3>
                      </div>

                      <div className="flex items-center space-x-3 shrink-0 text-[11px] font-mono">
                        <span className="font-bold text-emerald-500">
                          {clearedInGroup}/{group.topics.length}
                        </span>
                        {earnedInGroup > 0 && (
                          <span className="hidden sm:inline font-bold text-amber-500">
                            +{earnedInGroup} RP
                          </span>
                        )}
                      </div>
                    </button>

                    {/* Topic Rows (Only rendered when category is clicked/expanded) */}
                    {isExpanded && (
                      <div className="divide-y divide-zinc-800/50 border-t border-zinc-800/50">
                        {group.topics.map((topic) => {
                          const claim = ascensionState.topicClaims[topic.id];
                          const isInProgress =
                            !claim && ascensionState.inProgressTopicIds.includes(topic.id);

                          return (
                            <div
                              key={topic.id}
                              className={`p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                                claim
                                  ? isLight
                                    ? 'bg-emerald-50/40'
                                    : 'bg-emerald-950/10'
                                  : isInProgress
                                  ? isLight
                                    ? 'bg-amber-50/50'
                                    : 'bg-amber-950/10'
                                  : ''
                              }`}
                            >
                              <div className="min-w-0 space-y-1 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${
                                      isLight
                                        ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#5a5247]'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                                    }`}
                                  >
                                    {topic.code}
                                  </span>

                                  {renderStars(topic)}

                                  {isInProgress && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                                      ACTIVE
                                    </span>
                                  )}

                                  {claim && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                                      {CHALLENGE_TIERS[claim.tier].name} (+{claim.rpAwarded} RP)
                                    </span>
                                  )}

                                  {claim?.verificationSource === 'red-gate' && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                                      Red Gate{typeof claim.bestGateScore === 'number' ? ` · ${claim.bestGateScore.toFixed(0)}%` : ''}
                                    </span>
                                  )}

                                  {claim?.verificationSource === 'practice-gate' && (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30">
                                      Practice Raid{typeof claim.bestGateScore === 'number' ? ` · ${claim.bestGateScore.toFixed(0)}%` : ''}
                                    </span>
                                  )}
                                </div>

                                <div className="font-bold text-sm tracking-tight">
                                  {topic.title}
                                </div>

                                <p
                                  className={`text-[11px] font-mono leading-snug ${
                                    isLight ? 'text-[#6e6558]' : 'text-zinc-400'
                                  }`}
                                >
                                  {topic.remarks}
                                </p>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {!claim && (
                                  <button
                                    type="button"
                                    onClick={() => toggleAscensionInProgress(topic.id)}
                                    className={`p-2 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                                      isInProgress
                                        ? rankBtnTheme.softBtn
                                        : isLight
                                        ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:border-zinc-400'
                                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                                    }`}
                                    title={isInProgress ? 'Unmark Active' : 'Bookmark Active Quest'}
                                    aria-label="Toggle Active Quest"
                                  >
                                    <Bookmark
                                      className={`w-4 h-4 ${isInProgress ? 'fill-current' : ''}`}
                                    />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => launchGateForTopic(topic.id)}
                                  className={`px-2.5 py-2 rounded-xl border font-mono font-bold text-xs flex items-center space-x-1 transition-all cursor-pointer whitespace-nowrap ${rankBtnTheme.outlineBtn}`}
                                  title="Open or create an Ascension Gate exam for this topic"
                                >
                                  <KeyRound className={`w-3.5 h-3.5 shrink-0 ${rankBtnTheme.accentText}`} />
                                  <span>Gate{gateCountByTopicId[topic.id] ? ` (${gateCountByTopicId[topic.id]})` : ''}</span>
                                </button>

                                {claim ? (
                                  <div className="flex items-center space-x-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openChallengeModal(topic, false)}
                                      className={`px-3 py-2 rounded-xl border font-mono font-bold text-xs flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                                        isLight
                                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                                          : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400 hover:bg-emerald-950/70'
                                      }`}
                                    >
                                      <ShieldCheck className="w-4 h-4" />
                                      <span>
                                        {claim.rpAwarded >= 30
                                          ? 'Maxed (+30 RP)'
                                          : `+${claim.rpAwarded} RP`}
                                      </span>
                                    </button>
                                    {claim.rpAwarded < 30 && (
                                      <button
                                        type="button"
                                        onClick={() => openChallengeModal(topic, true)}
                                        className={`px-3 py-2 rounded-xl font-mono font-extrabold text-xs flex items-center space-x-1 cursor-pointer transition-colors whitespace-nowrap ${rankBtnTheme.softBtn}`}
                                        title={`Upgrade challenge tier to earn up to +${30 - claim.rpAwarded} delta RP`}
                                      >
                                        <ArrowUpCircle className="w-3.5 h-3.5" />
                                        <span>Upgrade (+{30 - claim.rpAwarded})</span>
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openChallengeModal(topic)}
                                    className={`px-3.5 py-2 rounded-xl font-mono font-extrabold text-xs flex items-center space-x-1.5 cursor-pointer transition-all whitespace-nowrap ${rankBtnTheme.primaryBtn}`}
                                  >
                                    <Swords className="w-3.5 h-3.5" />
                                    <span>Challenge</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          TAB 2: CHALLENGES LOG
         ===================================================================== */}
      {activeTab === 'challenges' && (
        <section className="space-y-5 min-w-0">
          {/* Tier Distribution Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(['basic', 'intermediate', 'advanced'] as ChallengeTier[]).map((tierKey) => {
              const t = CHALLENGE_TIERS[tierKey];
              const count = tierCounts[tierKey];
              return (
                <div
                  key={tierKey}
                  className={`rounded-2xl border p-4 flex items-center justify-between ${
                    isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
                  }`}
                >
                  <div>
                    <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-full border ${t.accentBadge}`}>
                      {t.name} (+{t.rp} RP)
                    </span>
                    <div className="text-xl font-black font-mono mt-2">
                      {count} Cleared
                    </div>
                    <div className="text-[11px] font-mono opacity-70">
                      {(count * t.rp).toLocaleString()} RP
                    </div>
                  </div>
                  <Swords className="w-7 h-7 text-amber-500/70" />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Active & High-Yield Quests */}
            <div
              className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-mono font-extrabold text-sm flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>
                    {activeQuestTopics.length > 0
                      ? `Active Quests (${activeQuestTopics.length})`
                      : '5★ High-Yield Topics'}
                  </span>
                </h3>
                <span className="text-[10px] font-mono opacity-70">10 / 20 / 30 RP</span>
              </div>

              <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                {(activeQuestTopics.length > 0 ? activeQuestTopics : recommendedHighYieldTopics).map(
                  (topic) => (
                    <div
                      key={topic.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                        isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950/70 border-zinc-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] font-mono font-black ${AREA_META[topic.area].colorClass}`}>
                            {topic.area}
                          </span>
                          <span className="text-[10px] font-mono opacity-70 truncate">
                            {topic.subjectArea}
                          </span>
                        </div>
                        <div className="font-bold text-xs sm:text-sm truncate mt-0.5">
                          {topic.title}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openChallengeModal(topic)}
                        className={`px-3 py-1.5 rounded-xl font-mono font-bold text-xs shrink-0 cursor-pointer transition-all ${rankBtnTheme.primaryBtn}`}
                      >
                        Challenge
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Completed Challenges History */}
            <div
              className={`rounded-3xl border p-4 sm:p-5 space-y-3 ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-mono font-extrabold text-sm flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Cleared ({completedClaimsSorted.length})</span>
                </h3>
                <span className="text-[10px] font-mono text-emerald-500 font-bold">
                  Claim Locked
                </span>
              </div>

              {completedClaimsSorted.length === 0 ? (
                <div className="py-12 text-center font-mono text-xs opacity-70">
                  <p className="font-bold">No challenges cleared yet.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                  {completedClaimsSorted.map(({ claim, topic }) => (
                    <div
                      key={claim.topicId}
                      onClick={() => setReceiptTopic({ topic, claim })}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8] hover:border-emerald-500'
                          : 'bg-zinc-950/70 border-zinc-800 hover:border-emerald-500/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-[10px] font-mono font-black ${AREA_META[topic.area].colorClass}`}>
                            {topic.code}
                          </span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${CHALLENGE_TIERS[claim.tier].accentBadge}`}>
                            {CHALLENGE_TIERS[claim.tier].name}
                          </span>
                          {claim.verificationSource === 'red-gate' && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-400 border border-rose-500/30 font-bold">
                              Red Gate{typeof claim.bestGateScore === 'number' ? ` · ${claim.bestGateScore.toFixed(0)}%` : ''}
                            </span>
                          )}
                          {claim.verificationSource === 'practice-gate' && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30 font-bold">
                              Practice Raid{typeof claim.bestGateScore === 'number' ? ` · ${claim.bestGateScore.toFixed(0)}%` : ''}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-xs sm:text-sm truncate mt-0.5">
                          {topic.title}
                        </div>
                        <div className="text-[10px] font-mono opacity-65 flex items-center space-x-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(claim.completedAt).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-sm text-amber-500 block">
                          +{claim.rpAwarded} RP
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          TAB 3: ACHIEVEMENTS & UNLOCKABLE TITLES
         ===================================================================== */}
      {activeTab === 'achievements' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
          {ASCENSION_ACHIEVEMENTS.map((ach) => {
            const isUnlocked = unlockedAchievements.some((u) => u.id === ach.id);
            const isEquipped = equippedAchievement?.id === ach.id;

            return (
              <div
                key={ach.id}
                className={`rounded-3xl border p-4 sm:p-5 flex items-start justify-between gap-4 transition-all ${
                  isEquipped
                    ? 'border-amber-500 ring-1 ring-amber-500/40 ' +
                      (isLight ? 'bg-[#fffaf0]' : 'bg-zinc-900')
                    : isUnlocked
                    ? isLight
                      ? 'bg-[#fdfbf7] border-emerald-300'
                      : 'bg-zinc-900/90 border-emerald-500/35'
                    : isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] opacity-75'
                    : 'bg-zinc-950/60 border-zinc-800/80 opacity-70'
                }`}
              >
                <div className="flex items-start space-x-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                      isUnlocked
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-500'
                        : isLight
                        ? 'bg-[#eee8dc] border-[#ded7c8] text-[#8c8273]'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                    }`}
                  >
                    {isUnlocked ? ACHIEVEMENT_ICONS[ach.iconKey] : <Lock className="w-5 h-5" />}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span className="font-black uppercase text-amber-500">{ach.rarity}</span>
                      <span className="opacity-40">&middot;</span>
                      <span className="font-bold">{ach.unlockableHunterTitle}</span>
                    </div>
                    <h4 className="font-mono font-extrabold text-sm">{ach.title}</h4>
                    <p className={`text-xs font-mono leading-snug ${isLight ? 'text-[#5a5247]' : 'text-zinc-400'}`}>
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => equipAscensionTitle(ach.id)}
                      disabled={isEquipped}
                      className={`px-3 py-1.5 rounded-xl font-mono font-bold text-xs transition-all cursor-pointer whitespace-nowrap ${
                        isEquipped
                          ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/40 cursor-default'
                          : rankBtnTheme.primaryBtn
                      }`}
                    >
                      {isEquipped ? 'Equipped ✓' : 'Equip'}
                    </button>
                  ) : (
                    <span className="text-[10px] font-mono uppercase opacity-60 inline-block">
                      Locked
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* =====================================================================
          TAB 4: AVATAR SELECTION (3 UNIQUE RANK-SPECIFIC AVATARS + PREVIEW)
         ===================================================================== */}
      {activeTab === 'avatars' && (
        <HunterAvatarSelectionPanel
          onOpenFullArmory={() => setIsAvatarModalOpen(true)}
        />
      )}

      {/* =====================================================================
          MODAL 0: HUNTER RANK THRESHOLDS MODAL (OPENED VIA BUTTON)
         ===================================================================== */}
      {isThresholdsModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-overlay-fade modal-landscape-container"
          >
            <div
              className="fixed inset-0 cursor-pointer"
              onClick={() => setIsThresholdsModalOpen(false)}
            />

            <SwipeableModalCard
              onClose={() => setIsThresholdsModalOpen(false)}
              isLight={isLight}
              className={`relative w-full max-w-xl rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-4 z-10 max-h-[90vh] overflow-y-auto animate-scaleIn modal-landscape-card ${
                isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              <div className="flex items-center justify-between gap-3 pb-2 border-b border-zinc-800/40">
                <div className="flex items-center space-x-2">
                  <Crown className="w-5 h-5 text-amber-500" />
                  <h2 className="font-mono font-black text-base sm:text-lg">
                    Hunter Rank Thresholds
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsThresholdsModalOpen(false)}
                  className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                    isLight ? 'hover:bg-[#eee8dc] text-[#6e6558]' : 'hover:bg-zinc-800 text-zinc-400'
                  }`}
                  aria-label="Close Rank Thresholds"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                {HUNTER_RANKS.map((rank) => {
                  const isCurrent = effectiveRank.id === rank.id;
                  const isUnlocked =
                    totalRp >= rank.minRp &&
                    !(
                      rank.id === 'S' &&
                      (!areas.MSTE.meetsSBalance ||
                        !areas.PSAD.meetsSBalance ||
                        !areas.HPGE.meetsSBalance)
                    ) &&
                    !(
                      rank.id === 'NATIONAL' &&
                      (!areas.MSTE.meetsNationalBalance ||
                        !areas.PSAD.meetsNationalBalance ||
                        !areas.HPGE.meetsNationalBalance)
                    );
                  const isRpOnlyLocked = totalRp >= rank.minRp && !isUnlocked;

                  return (
                    <div
                      key={rank.id}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-amber-500/15 border-amber-500 ring-1 ring-amber-500/40'
                          : isUnlocked
                          ? isLight
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-emerald-950/20 border-emerald-500/35'
                          : isRpOnlyLocked
                          ? isLight
                            ? 'bg-orange-50 border-orange-300'
                            : 'bg-orange-950/25 border-orange-500/40'
                          : isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8] opacity-80'
                          : 'bg-zinc-900/70 border-zinc-800 opacity-75'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <HunterRankAvatar
                          rankId={rank.id}
                          avatarId={isCurrent ? equippedAvatar.id : `${rank.id}-1`}
                          size="sm"
                          isLight={isLight}
                          animated={!reducedMotion && (isCurrent || isUnlocked)}
                        />
                        <div className="min-w-0">
                          <div className="font-mono font-black text-xs sm:text-sm truncate">
                            {rank.name}
                          </div>
                          <div className="text-[11px] font-mono opacity-75">
                            {rank.minRp.toLocaleString()}–{rank.maxRp.toLocaleString()} RP
                            {rank.minAreaCompletionPct > 0
                              ? ` · >=${rank.minAreaCompletionPct}% Each Area`
                              : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {(isCurrent || isUnlocked) && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsThresholdsModalOpen(false);
                              replayRankCeremony(rank);
                            }}
                            className={`px-2.5 py-1 rounded-xl border text-[10px] font-mono font-bold flex items-center space-x-1 cursor-pointer whitespace-nowrap transition-colors ${rankBtnTheme.outlineBtn}`}
                            title={`Replay ${rank.name} Ascension Ceremony`}
                          >
                            <Play className={`w-3 h-3 fill-current ${rankBtnTheme.accentText}`} />
                            <span>Replay</span>
                          </button>
                        )}
                        {isCurrent ? (
                          <span className={`text-[10px] font-mono font-black px-2.5 py-1 rounded-full border uppercase whitespace-nowrap ${rankBtnTheme.tabActive}`}>
                            Current
                          </span>
                        ) : isUnlocked ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : isRpOnlyLocked ? (
                          <span className="text-[10px] font-mono font-bold text-orange-400 uppercase whitespace-nowrap">
                            Seal Locked
                          </span>
                        ) : (
                          <Lock className="w-4 h-4 opacity-50" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </SwipeableModalCard>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 1: THREE-CHOICE CHALLENGE REWARD MODAL
         ===================================================================== */}
      {challengeModalTopic &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-overlay-fade modal-landscape-container"
          >
            <div
              className="fixed inset-0 cursor-pointer"
              onClick={() => setChallengeModalTopic(null)}
            />

            <SwipeableModalCard
              onClose={() => setChallengeModalTopic(null)}
              isLight={isLight}
              className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl p-5 sm:p-6 space-y-4 z-10 max-h-[92vh] overflow-y-auto animate-scaleIn modal-landscape-card ${
                isLight
                  ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-800/50">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-lg border ${AREA_META[challengeModalTopic.area].badgeClass}`}>
                      {challengeModalTopic.code} &middot; {challengeModalTopic.subjectArea}
                    </span>
                    {renderStars(challengeModalTopic)}
                  </div>
                  <h2 className="font-mono font-black text-lg sm:text-xl leading-tight">
                    {challengeModalTopic.title}
                  </h2>
                  <p className={`text-xs font-mono ${isLight ? 'text-[#5a5247]' : 'text-zinc-400'}`}>
                    {challengeModalTopic.remarks}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setChallengeModalTopic(null)}
                  className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
                    isLight ? 'hover:bg-[#eee8dc] text-[#6e6558]' : 'hover:bg-zinc-800 text-zinc-400'
                  }`}
                  aria-label="Close Challenge Modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitChallenge} className="space-y-4">
                {(() => {
                  const existingClaim = ascensionState.topicClaims[challengeModalTopic.id];
                  const selectedDelta = getTierUpgradeDelta(existingClaim, selectedTier);
                  const canSubmitSelected =
                    checkedSteps[0] && checkedSteps[1] && selectedDelta > 0;

                  return (
                    <>
                      {/* Step 1: Select Challenge / Upgrade Tier */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-500 block">
                            {existingClaim
                              ? `Upgrade Tier (Current: ${CHALLENGE_TIERS[existingClaim.tier].name} · ${existingClaim.rpAwarded}/30 RP)`
                              : 'Select Challenge Tier'}
                          </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {(['basic', 'intermediate', 'advanced'] as ChallengeTier[]).map((tierKey) => {
                            const tier = CHALLENGE_TIERS[tierKey];
                            const isOwnedOrLower = Boolean(
                              existingClaim && TIER_ORDER[tierKey] <= TIER_ORDER[existingClaim.tier]
                            );
                            const delta = getTierUpgradeDelta(existingClaim, tierKey);
                            const active = selectedTier === tierKey && !isOwnedOrLower;

                            return (
                              <button
                                key={tierKey}
                                type="button"
                                disabled={isOwnedOrLower}
                                onClick={() => {
                                  if (isOwnedOrLower) return;
                                  setSelectedTier(tierKey);
                                  setCheckedSteps([false, false]);
                                }}
                                className={`p-3.5 rounded-2xl border text-left transition-all space-y-1 ${
                                  isOwnedOrLower
                                    ? isLight
                                      ? 'bg-emerald-50/60 border-emerald-200 text-zinc-500 opacity-65 cursor-not-allowed'
                                      : 'bg-zinc-900/40 border-zinc-800/70 text-zinc-500 opacity-60 cursor-not-allowed'
                                    : active
                                    ? 'border-amber-500 bg-amber-500/15 ring-1 ring-amber-500/40 cursor-pointer'
                                    : isLight
                                    ? 'bg-[#f5f0e6] border-[#ded7c8] hover:border-amber-500/50 cursor-pointer'
                                    : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 cursor-pointer'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-mono font-black text-xs">{tier.name}</span>
                                  {isOwnedOrLower ? (
                                    <span className="font-mono font-bold text-[10px] text-emerald-500">
                                      Claimed ✓
                                    </span>
                                  ) : (
                                    <span className="font-mono font-black text-sm text-amber-500">
                                      +{delta} RP
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono opacity-75">
                                  {existingClaim && !isOwnedOrLower
                                    ? `Brings topic to ${tier.rp}/30 RP`
                                    : tier.estimatedMinutes}
                                </div>
                                <p className="text-[11px] font-mono leading-snug opacity-85">
                                  {tier.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Step 2: Verification Checklist */}
                      <div
                        className={`p-4 rounded-2xl border space-y-2.5 ${
                          isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
                        }`}
                      >
                        <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-500 block">
                          Verify Completion
                        </span>

                        {CHALLENGE_TIERS[selectedTier].requirements.map((reqText, idx) => {
                          const checked = checkedSteps[idx];
                          return (
                            <label
                              key={reqText}
                              className={`flex items-start space-x-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors text-xs font-mono ${
                                checked
                                  ? isLight
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                    : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                                  : isLight
                                  ? 'bg-white border-[#ded7c8]'
                                  : 'bg-zinc-950 border-zinc-800'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setCheckedSteps((prev) =>
                                    idx === 0 ? [!prev[0], prev[1]] : [prev[0], !prev[1]]
                                  )
                                }
                                className="mt-0.5 accent-amber-500 cursor-pointer"
                              />
                              <span>{reqText}</span>
                            </label>
                          );
                        })}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          <div>
                            <label className="text-[10px] font-mono uppercase opacity-75 block mb-1">
                              Method
                            </label>
                            <select
                              value={verificationMode}
                              onChange={(e) =>
                                setVerificationMode(e.target.value as 'drill' | 'derivation' | 'concept')
                              }
                              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                                isLight
                                  ? 'bg-white border-[#ded7c8] text-[#28231d]'
                                  : 'bg-zinc-950 border-zinc-800 text-white'
                              }`}
                            >
                              <option value="drill">Timed Problem Drill</option>
                              <option value="derivation">Formula Derivation</option>
                              <option value="concept">Active Recall Sheet</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[10px] font-mono uppercase opacity-75 block mb-1">
                              Note (Optional)
                            </label>
                            <input
                              type="text"
                              value={challengeNote}
                              onChange={(e) => setChallengeNote(e.target.value)}
                              placeholder="Key formula or trap..."
                              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono ${
                                isLight
                                  ? 'bg-white border-[#ded7c8] text-[#28231d]'
                                  : 'bg-zinc-950 border-zinc-800 text-white'
                              }`}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                        <span className="text-[10px] font-mono opacity-65 flex items-center space-x-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>Max 30 RP cap per topic</span>
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setChallengeModalTopic(null)}
                            className={`px-4 py-2.5 rounded-xl border font-mono font-bold text-xs cursor-pointer ${
                              isLight
                                ? 'bg-white border-[#ded7c8] text-[#28231d]'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                            }`}
                          >
                            Cancel
                          </button>

                          <button
                            type="submit"
                            disabled={!canSubmitSelected}
                            className={`px-5 py-2.5 rounded-xl font-mono font-black text-xs flex items-center space-x-2 transition-all ${
                              canSubmitSelected
                                ? `${rankBtnTheme.primaryBtn} cursor-pointer`
                                : 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-60'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                            <span>
                              {existingClaim ? `Upgrade +${selectedDelta} RP` : `Claim +${selectedDelta} RP`}
                            </span>
                          </button>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </form>
            </SwipeableModalCard>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 2: CLAIM RECEIPT & TIER DELTA UPGRADE ENTRYPOINT
         ===================================================================== */}
      {receiptTopic &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{ zIndex: 99999 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-overlay-fade"
          >
            <div className="fixed inset-0 cursor-pointer" onClick={() => setReceiptTopic(null)} />

            <SwipeableModalCard
              onClose={() => setReceiptTopic(null)}
              isLight={isLight}
              className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-4 z-10 animate-scaleIn ${
                isLight
                  ? 'bg-[#fdfbf7] border-emerald-300 text-[#28231d]'
                  : 'bg-zinc-950 border-emerald-500/40 text-white'
              }`}
            >
              <div className="flex items-start justify-between">
                <span className="text-[10px] font-mono font-black uppercase px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                  {receiptTopic.claim.rpAwarded >= 30 ? 'Max Tier Mastered (30/30 RP)' : 'Cleared · Upgrade Eligible'}
                </span>
                <button
                  type="button"
                  onClick={() => setReceiptTopic(null)}
                  className="p-1.5 rounded-xl hover:bg-zinc-800/40 cursor-pointer"
                  aria-label="Close Receipt"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-mono text-amber-500 font-bold">
                  {receiptTopic.topic.code} &middot; {receiptTopic.topic.subjectArea}
                </div>
                <h3 className="font-mono font-black text-lg">{receiptTopic.topic.title}</h3>
              </div>

              <div
                className={`p-4 rounded-2xl border space-y-2 text-xs font-mono ${
                  isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <div className="flex justify-between">
                  <span className="opacity-70">Current Tier:</span>
                  <span className="font-bold">{CHALLENGE_TIERS[receiptTopic.claim.tier].name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Earned RP:</span>
                  <span className="font-black text-amber-500">{receiptTopic.claim.rpAwarded} / 30 RP</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Verification:</span>
                  <span className="font-bold">
                    {receiptTopic.claim.verificationSource === 'red-gate'
                      ? `Red Gate Exam${typeof receiptTopic.claim.bestGateScore === 'number' ? ` (${receiptTopic.claim.bestGateScore.toFixed(1)}%)` : ''}`
                      : receiptTopic.claim.verificationSource === 'practice-gate'
                      ? `Practice Raid${typeof receiptTopic.claim.bestGateScore === 'number' ? ` (${receiptTopic.claim.bestGateScore.toFixed(1)}%)` : ''}`
                      : 'Manual Challenge'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Cleared:</span>
                  <span className="font-bold">
                    {new Date(receiptTopic.claim.completedAt).toLocaleString()}
                  </span>
                </div>
                {receiptTopic.claim.note && (
                  <div className="pt-2 border-t border-zinc-800/40">
                    <span className="opacity-70 block mb-0.5">Note:</span>
                    <p className="italic opacity-90">{receiptTopic.claim.note}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {receiptTopic.claim.rpAwarded < 30 && (
                  <button
                    type="button"
                    onClick={() => openChallengeModal(receiptTopic.topic, true)}
                    className={`flex-1 py-2.5 px-3 rounded-xl font-mono font-black text-xs flex items-center justify-center space-x-1.5 cursor-pointer transition-all ${rankBtnTheme.primaryBtn}`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    <span>Upgrade (+{30 - receiptTopic.claim.rpAwarded} RP)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const targetId = receiptTopic.topic.id;
                    setReceiptTopic(null);
                    launchGateForTopic(targetId);
                  }}
                  className={`py-2.5 px-3.5 rounded-xl border font-mono font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer transition-colors ${rankBtnTheme.outlineBtn}`}
                >
                  <KeyRound className={`w-3.5 h-3.5 shrink-0 ${rankBtnTheme.accentText}`} />
                  <span>Gate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptTopic(null)}
                  className={`px-4 py-2.5 rounded-xl border font-mono font-bold text-xs cursor-pointer ${
                    isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d]'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-amber-500'
                  }`}
                >
                  Close
                </button>
              </div>
            </SwipeableModalCard>
          </div>,
          document.body
        )}

      {/* =====================================================================
          MODAL 3: SOLO LEVELING AVATAR ARMORY (21 RANK-SPECIFIC AVATARS)
         ===================================================================== */}
      <HunterAvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />
    </div>
  );
};
