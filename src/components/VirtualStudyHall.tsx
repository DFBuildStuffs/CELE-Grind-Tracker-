import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { ActiveUserPresence, HunterRankId, StudyArea, PetSpecies } from '../types';
import { presenceService } from '../services/presenceService';
import { UserAvatarIcon } from './UserAvatarIcon';
import { HunterRankAvatar, RANK_VISUAL_CONFIG } from './HunterRankAvatar';
import { ASCENSION_ACHIEVEMENTS, HUNTER_RANKS } from '../data/ascensionData';
import { StudyHallForum } from './StudyHallForum';
import { useModalDismiss } from '../hooks/useModalDismiss';
import {
  Users,
  Sparkles,
  Flame,
  Clock,
  Radio,
  Coffee,
  Volume2,
  VolumeX,
  Plus,
  Zap,
  Play,
  Pause,
  Award,
  ChevronRight,
  MessageSquare,
  Compass,
  CheckCircle2,
  Trash2,
  Check,
} from 'lucide-react';

interface StudyHallPledgeItem {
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
}

interface KudoAnimation {
  id: string;
  targetUid: string;
  emoji: string;
  label: string;
}

export const VirtualStudyHall: React.FC = () => {
  const {
    userProfile,
    activeThemeId,
    authUser,
    currentSession,
    startSession,
    togglePauseSession,
    streak,
    setView,
    showToast,
    playSoundEvent,
    playingSounds,
    toggleSound,
    ascensionState,
    ascensionMetrics,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const selfRankId = ascensionMetrics.effectiveRank.id;
  const selfTitle =
    ASCENSION_ACHIEVEMENTS.find((a) => a.id === ascensionState.equippedTitleId)
      ?.unlockableHunterTitle || ascensionMetrics.effectiveRank.rankTitle;

  // Sub-view: 'desks' (Minimalist Live Desks & Pledges) | 'forum' (Public Forum)
  const [activeTab, setActiveTab] = useState<'desks' | 'forum'>('desks');

  // Live Users from Firestore presence
  const [users, setUsers] = useState<ActiveUserPresence[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Tabs
  const [selectedDeskArea, setSelectedDeskArea] = useState<'ALL' | 'PSAD' | 'HPGE' | 'MSTE'>('ALL');
  const [onlyStudyingNow, setOnlyStudyingNow] = useState(false);

  // Kudos Burst Animation Queue
  const [kudoBursts, setKudoBursts] = useState<KudoAnimation[]>([]);

  // Pledges Board
  const [pledges, setPledges] = useState<StudyHallPledgeItem[]>([]);
  const [isPledgeModalOpen, setIsPledgeModalOpen] = useState(false);
  const [pledgeText, setPledgeText] = useState('');
  const [pledgeArea, setPledgeArea] = useState<StudyArea>('PSAD');
  const [pledgeMinutes, setPledgeMinutes] = useState(50);
  const [myPledgeIds, setMyPledgeIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cele_my_pledge_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Quick Join Modal State
  const [quickJoinTarget, setQuickJoinTarget] = useState<ActiveUserPresence | null>(null);

  useModalDismiss(Boolean(quickJoinTarget), () => setQuickJoinTarget(null));
  useModalDismiss(isPledgeModalOpen, () => setIsPledgeModalOpen(false));

  // Subscribe to real-time users
  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = presenceService.subscribeToActiveUsers(authUser, (activeUsers) => {
      setUsers(activeUsers);
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [authUser]);

  // Subscribe to study pledges
  useEffect(() => {
    const unsub = presenceService.subscribeToPledges((pList) => {
      setPledges(pList as any);
    });
    return () => unsub();
  }, []);

  // Filtered examinees in study hall
  const hallReviewees = useMemo(() => {
    return users.filter((u) => {
      if (!u.isOnline) return false;
      if (onlyStudyingNow && !u.isStudying) return false;
      if (selectedDeskArea !== 'ALL') {
        return (u.studyArea || 'PSAD') === selectedDeskArea;
      }
      return true;
    });
  }, [users, onlyStudyingNow, selectedDeskArea]);

  // Hall Aggregate Statistics
  const activelyStudyingCount = useMemo(() => {
    return users.filter((u) => u.isOnline && u.isStudying).length;
  }, [users]);

  const totalOnlineCount = useMemo(() => {
    return users.filter((u) => u.isOnline).length;
  }, [users]);

  // Handle sending a motivational kudo
  const handleSendKudo = async (
    targetUser: ActiveUserPresence,
    kudoType: 'fistbump' | 'coffee' | 'hardhat' | 'calc' | 'fire'
  ) => {
    const fromNick = userProfile.nickname || userProfile.name || 'Future Engineer';
    const fromUid = authUser?.uid || 'guest';

    const emojiMap: Record<string, { emoji: string; label: string }> = {
      fistbump: { emoji: '👊', label: 'Fist Bump!' },
      coffee: { emoji: '☕', label: 'Coffee Boost!' },
      hardhat: { emoji: '👷‍♂️', label: 'Engineer Power!' },
      calc: { emoji: '📐', label: 'Solve it!' },
      fire: { emoji: '🔥', label: 'Padayon!' },
    };

    const animId = `kudo_${Date.now()}_${Math.random()}`;
    setKudoBursts((prev) => [
      ...prev,
      {
        id: animId,
        targetUid: targetUser.uid,
        emoji: emojiMap[kudoType].emoji,
        label: emojiMap[kudoType].label,
      },
    ]);

    setTimeout(() => {
      setKudoBursts((prev) => prev.filter((k) => k.id !== animId));
    }, 2400);

    playSoundEvent('button_click');
    showToast(`Sent ${emojiMap[kudoType].emoji} to ${targetUser.nickname}!`);

    if (authUser && !authUser.isAnonymous) {
      await presenceService.sendKudo({ uid: fromUid, nickname: fromNick }, targetUser.uid, kudoType);
    }
  };

  // Handle post pledge
  const handlePostPledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pledgeText.trim()) return;

    const fromNick = userProfile.nickname || userProfile.name || 'Future Engineer';
    const fromUid = authUser?.uid || 'guest';

    const result = await presenceService.postPledge({
      uid: fromUid,
      nickname: fromNick,
      avatarId: userProfile.avatarId || 'hard-hat',
      text: pledgeText.trim(),
      area: pledgeArea,
      targetMinutes: pledgeMinutes,
    });

    if (result && result.id) {
      setMyPledgeIds((prev) => {
        const next = [result.id, ...prev];
        try {
          localStorage.setItem('cele_my_pledge_ids', JSON.stringify(next));
        } catch {}
        return next;
      });
      setPledges((prev) => [
        {
          id: result.id,
          uid: fromUid,
          nickname: fromNick,
          avatarId: userProfile.avatarId || 'hard-hat',
          text: pledgeText.trim(),
          area: pledgeArea,
          targetMinutes: pledgeMinutes,
          createdAt: Date.now(),
          likes: 0,
          likedBy: [],
          isCompleted: false,
        },
        ...prev,
      ]);
      showToast('✓ Posted your study pledge to the Study Hall!');
      setPledgeText('');
      setIsPledgeModalOpen(false);
      playSoundEvent('topic_complete');
    }
  };

  // Toggle complete study pledge
  const handleToggleCompletePledge = async (p: StudyHallPledgeItem) => {
    const nextStatus = !p.isCompleted;
    setPledges((prev) =>
      prev.map((item) =>
        item.id === p.id
          ? {
              ...item,
              isCompleted: nextStatus,
              completedAt: nextStatus ? Date.now() : undefined,
            }
          : item
      )
    );

    if (nextStatus) {
      playSoundEvent('topic_complete');
      showToast(`🎯 Pledge marked as completed! Solid grind, ${p.nickname}!`);
    } else {
      showToast(`Pledge status reset to in-progress.`);
    }

    await presenceService.toggleCompletePledge(p.id, p.isCompleted);
  };

  // Delete study pledge
  const handleDeletePledge = async (p: StudyHallPledgeItem) => {
    setPledges((prev) => prev.filter((item) => item.id !== p.id));
    setMyPledgeIds((prev) => {
      const next = prev.filter((id) => id !== p.id);
      try {
        localStorage.setItem('cele_my_pledge_ids', JSON.stringify(next));
      } catch {}
      return next;
    });

    showToast(`🗑️ Study pledge removed.`);
    await presenceService.deletePledge(p.id);
  };

  // Quick join: Synchronize session with fellow examinee
  const handleSyncWithPeer = (peer: ActiveUserPresence) => {
    const targetArea: StudyArea = (peer.studyArea as StudyArea) || 'PSAD';
    const targetMins = peer.remainingMinutes && peer.remainingMinutes > 0 ? peer.remainingMinutes : 30;

    startSession({
      type: 'study',
      shift: (peer.currentShift as any) || 'Afternoon Shift',
      area: targetArea,
      hours: Math.max(0.5, Number((targetMins / 60).toFixed(1))),
      engine: 'pomodoro',
    });

    setView('timer');
    showToast(`⚡ Joined study session with ${peer.nickname} on ${targetArea}!`);
    setQuickJoinTarget(null);
  };

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-hidden">
      {/* Refined Minimalist Study Hall Header & Controls */}
      <div
        className={`p-4 sm:p-6 rounded-2xl border overflow-hidden max-w-full min-w-0 transition-all ${
          isLight ? 'bg-white border-stone-200' : 'bg-zinc-950/90 border-zinc-800/90'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>STUDY HALL</span>
              </span>
              <span className="inline-flex items-center space-x-1.5 text-xs font-mono text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>{activelyStudyingCount} In Flow State</span>
              </span>
              <span className="text-zinc-500 text-xs font-mono">&bull; {totalOnlineCount} Online</span>
            </div>
            <h2 className={`text-lg sm:text-xl font-bold tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Virtual Study Room & Public Forum
            </h2>
          </div>

          {/* Quick Ambience Noise Toggles (Clean, Minimalist) */}
          <div className="flex flex-wrap items-center gap-2 max-w-full">
            <button
              type="button"
              onClick={() => toggleSound('brown-noise')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-colors flex items-center space-x-1.5 cursor-pointer ${
                playingSounds['brown-noise']
                  ? 'bg-amber-500 text-black border-amber-400'
                  : isLight
                  ? 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
              }`}
              title="Toggle Brown Noise (Deep study flow rumble)"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Brown Noise {playingSounds['brown-noise'] ? 'ON' : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleSound('soft-rain')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition-colors flex items-center space-x-1.5 cursor-pointer ${
                playingSounds['soft-rain']
                  ? 'bg-cyan-500 text-black border-cyan-400'
                  : isLight
                  ? 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border-zinc-800'
              }`}
              title="Toggle Rain Ambience"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Rain {playingSounds['soft-rain'] ? 'ON' : ''}</span>
            </button>
          </div>
        </div>

        {/* Minimalist Sub-Tab Navigation: Desks vs Public Forum */}
        <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-zinc-800/40 mt-4 max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('desks')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
              activeTab === 'desks'
                ? 'bg-amber-500 text-black shadow-xs'
                : isLight
                ? 'text-stone-600 hover:bg-stone-100'
                : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Study Desks & Pledges ({hallReviewees.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('forum')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-1.5 transition-all cursor-pointer ${
              activeTab === 'forum'
                ? 'bg-amber-500 text-black shadow-xs'
                : isLight
                ? 'text-stone-600 hover:bg-stone-100'
                : 'text-zinc-400 hover:bg-zinc-900 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Public Forum & Discussions</span>
          </button>
        </div>
      </div>

      {/* RENDER ACTIVE TAB */}
      {activeTab === 'forum' ? (
        <StudyHallForum />
      ) : (
        /* DESKS & PLEDGES VIEW */
        <div className="space-y-6">
          {/* Desk Area Filters & Current User Status Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Subject Desk Switcher */}
            <div
              className={`flex items-center p-1 rounded-xl border text-xs font-mono font-bold self-start sm:self-auto overflow-x-auto max-w-full ${
                isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedDeskArea('ALL')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  selectedDeskArea === 'ALL'
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                All Wings ({totalOnlineCount})
              </button>
              <button
                type="button"
                onClick={() => setSelectedDeskArea('PSAD')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                  selectedDeskArea === 'PSAD'
                    ? 'bg-emerald-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>PSAD Wing</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedDeskArea('HPGE')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                  selectedDeskArea === 'HPGE'
                    ? 'bg-blue-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                <span>HPGE Wing</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedDeskArea('MSTE')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                  selectedDeskArea === 'MSTE'
                    ? 'bg-orange-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                <span>MSTE Wing</span>
              </button>
            </div>

            {/* Toggle Only In Flow State */}
            <label className="flex items-center space-x-2 text-xs font-mono font-bold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyStudyingNow}
                onChange={(e) => setOnlyStudyingNow(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 border-zinc-700 focus:ring-amber-500 bg-zinc-900"
              />
              <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                Show only examinees studying right now ({activelyStudyingCount})
              </span>
            </label>
          </div>

          {/* Your Desk / Active Session Header Card */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border overflow-hidden max-w-full min-w-0 transition-all ${
              currentSession.isActive && !currentSession.isPaused
                ? 'border-amber-500/60 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                : isLight
                ? 'bg-white border-stone-200'
                : 'bg-zinc-900/80 border-zinc-800'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="relative shrink-0">
                  <UserAvatarIcon
                    avatarId={userProfile.avatarId}
                    seed={userProfile.nickname || userProfile.name}
                    size="lg"
                    showOnlineDot={true}
                    isOnline={navigator.onLine}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-black ${
                      currentSession.isActive && !currentSession.isPaused
                        ? 'bg-emerald-500 text-black'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}>
                      {currentSession.isActive && !currentSession.isPaused ? '⚡ YOUR DESK: ACTIVE FOCUS' : '💤 YOUR DESK: IDLE'}
                    </span>
                    <span className={`text-xs font-mono font-bold truncate ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
                      {userProfile.nickname || userProfile.name || 'Future Engineer'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold whitespace-nowrap ${
                        isLight
                          ? 'bg-stone-100 border-stone-200 text-zinc-800'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-200'
                      }`}
                    >
                      <HunterRankAvatar
                        rankId={selfRankId}
                        avatarId={ascensionState.equippedAvatarId}
                        size="sm"
                        isLight={isLight}
                        animated={false}
                        className="!w-4 !h-4 !rounded"
                      />
                      <span>{RANK_VISUAL_CONFIG[selfRankId].label}</span>
                      <span className={isLight ? 'text-zinc-500' : 'text-zinc-400'}>· {selfTitle}</span>
                    </span>
                  </div>

                  <div className="text-sm font-mono font-black mt-1 flex items-center space-x-2">
                    {currentSession.isActive ? (
                      <span>
                        Studying: <span className="text-amber-400">{currentSession.shift}</span> • {currentSession.area}
                      </span>
                    ) : (
                      <span className={isLight ? 'text-zinc-500' : 'text-zinc-400'}>
                        No active Pomodoro running. Start one to join the live flow!
                      </span>
                    )}
                  </div>

                  {currentSession.isActive && (
                    <div className="text-xs font-mono text-zinc-400 mt-0.5 flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>
                        {Math.floor(currentSession.remainingSeconds / 60)}m {currentSession.remainingSeconds % 60}s remaining
                      </span>
                      <span>&bull;</span>
                      <span>Cycle {currentSession.pomodoroCycle}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2 self-end sm:self-auto">
                {currentSession.isActive ? (
                  <>
                    <button
                      type="button"
                      onClick={togglePauseSession}
                      className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold border flex items-center space-x-1.5 cursor-pointer ${
                        isLight
                          ? 'bg-stone-100 hover:bg-stone-200 border-stone-300 text-zinc-800'
                          : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-white'
                      }`}
                    >
                      {currentSession.isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5" />}
                      <span>{currentSession.isPaused ? 'Resume' : 'Pause'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('timer')}
                      className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-mono font-black flex items-center space-x-1.5 cursor-pointer shadow-sm"
                    >
                      <span>Open Timer &rarr;</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setView('timer')}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black text-xs font-mono font-black flex items-center space-x-1.5 cursor-pointer shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Launch Study Session</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Main Grid: Desks Layout (Left 2 cols) & Study Goal Pledges (Right col) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0 max-w-full">
            {/* Desks Section (2 columns) */}
            <div className="lg:col-span-2 space-y-4 min-w-0 max-w-full">
              <div className="flex items-center justify-between gap-2">
                <h3 className={`font-bold text-sm sm:text-base font-mono flex items-center space-x-2 ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}>
                  <Users className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Review Desks ({hallReviewees.length})</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0 max-w-full">
                {hallReviewees.map((u) => {
                  const isCurrentUser = authUser?.uid === u.uid;
                  const hasActivePomo = Boolean(u.isStudying);
                  const remainingMins = typeof u.remainingMinutes === 'number' ? u.remainingMinutes : 25;
                  const activeKudos = kudoBursts.filter((k) => k.targetUid === u.uid);
                  const peerRankId: HunterRankId =
                    u.ascensionRankId && RANK_VISUAL_CONFIG[u.ascensionRankId]
                      ? u.ascensionRankId
                      : isCurrentUser
                      ? selfRankId
                      : 'E';
                  const peerRankCfg = RANK_VISUAL_CONFIG[peerRankId];
                  const peerTitle =
                    u.ascensionTitle ||
                    (isCurrentUser
                      ? selfTitle
                      : HUNTER_RANKS.find((r) => r.id === peerRankId)?.rankTitle || 'Gate Initiate');

                  return (
                    <div
                      key={u.uid}
                      className={`p-4 rounded-2xl border transition-all relative overflow-hidden min-w-0 max-w-full flex flex-col justify-between space-y-3.5 shadow-md ${
                        isCurrentUser
                          ? isLight
                            ? 'bg-amber-50/80 border-amber-300 ring-1 ring-amber-400/50'
                            : 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30'
                          : hasActivePomo
                          ? isLight
                            ? 'bg-white border-stone-200 hover:border-amber-400'
                            : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                          : isLight
                          ? 'bg-zinc-50/90 border-zinc-200'
                          : 'bg-zinc-950/80 border-zinc-800/80 opacity-80'
                      }`}
                    >
                      {/* Floating Kudo Bursts Animation overlay */}
                      {activeKudos.map((k) => (
                        <div
                          key={k.id}
                          className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center animate-bounce bg-amber-500/20 backdrop-blur-xs rounded-2xl"
                        >
                          <div className="text-center">
                            <div className="text-3xl sm:text-4xl">{k.emoji}</div>
                            <span className="text-[10px] font-mono font-black text-amber-300 uppercase px-2 py-0.5 rounded-full bg-black/80">
                              {k.label}
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Top Row: User Avatar & Session Details */}
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="flex items-start space-x-3 min-w-0">
                          <UserAvatarIcon
                            avatarId={u.avatarId}
                            seed={u.nickname || u.uid}
                            size="md"
                            showOnlineDot={true}
                            isOnline={u.isOnline}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center space-x-1.5 flex-wrap">
                              <span className={`font-mono text-sm font-black truncate ${
                                isLight ? 'text-zinc-900' : 'text-white'
                              }`}>
                                {u.nickname}
                              </span>
                              {isCurrentUser && (
                                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-amber-500 text-black font-black shrink-0">
                                  YOU
                                </span>
                              )}
                            </div>

                            {/* Subject, Streak & Ascension Rank Badge */}
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 min-w-0">
                              <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                u.studyArea === 'PSAD'
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : u.studyArea === 'HPGE'
                                  ? 'bg-blue-500/15 text-blue-400'
                                  : 'bg-orange-500/15 text-orange-400'
                              }`}>
                                {u.studyArea || 'PSAD'}
                              </span>

                              {typeof u.streakDays === 'number' && u.streakDays > 0 && (
                                <span className="text-[10px] font-mono text-amber-500 font-bold flex items-center space-x-0.5">
                                  <Flame className="w-3 h-3 fill-amber-500" />
                                  <span>{u.streakDays}d</span>
                                </span>
                              )}
                            </div>

                            {/* Compact Ascension Hunter Crest & Equipped Title */}
                            <div className="flex items-center gap-1.5 mt-1 min-w-0">
                              <HunterRankAvatar
                                rankId={peerRankId}
                                size="sm"
                                isLight={isLight}
                                animated={peerRankId === 'S' || peerRankId === 'NATIONAL' || hasActivePomo}
                                className="!w-5 !h-5 !rounded-md shrink-0"
                              />
                              <span
                                className="text-[10px] font-mono font-bold shrink-0"
                                style={{ color: isLight && peerRankId === 'E' ? '#475569' : peerRankCfg.primary }}
                              >
                                {peerRankCfg.label}
                              </span>
                              <span className={`text-[10px] font-mono truncate ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                                · {peerTitle}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Studying Status Pill */}
                        <div>
                          {hasActivePomo ? (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-black bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                              <span>GRINDING</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium text-zinc-500 bg-zinc-800/40 border border-zinc-800">
                              <span>DESK IDLE</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Middle: Active Pomodoro / Session Information */}
                      <div className={`p-2.5 rounded-xl border text-xs font-mono space-y-1 ${
                        hasActivePomo
                          ? isLight
                            ? 'bg-amber-50/60 border-amber-200 text-zinc-800'
                            : 'bg-zinc-950/80 border-zinc-800 text-zinc-200'
                          : isLight
                          ? 'bg-stone-100 border-stone-200 text-stone-500'
                          : 'bg-zinc-950/40 border-zinc-800/40 text-zinc-500'
                      }`}>
                        {hasActivePomo ? (
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-1.5 truncate">
                              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span className="truncate font-bold">
                                {u.sessionTitle || `${u.studyArea || 'PSAD'} Problem Drill`}
                              </span>
                            </div>
                            <span className="text-amber-400 font-black shrink-0">
                              ~{remainingMins}m left
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between text-zinc-500">
                            <span>Ready to grind</span>
                            <span>Standby</span>
                          </div>
                        )}
                      </div>

                      {/* Bottom Action Row: Send Kudos & Quick Join */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-800/60">
                        {/* Kudos Buttons */}
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSendKudo(u, 'fistbump')}
                            className={`p-1.5 rounded-lg border text-xs transition-transform active:scale-125 cursor-pointer ${
                              isLight ? 'bg-white hover:bg-stone-100 border-stone-200' : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700'
                            }`}
                            title="Send Fist Bump encouragement"
                          >
                            👊
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendKudo(u, 'coffee')}
                            className={`p-1.5 rounded-lg border text-xs transition-transform active:scale-125 cursor-pointer ${
                              isLight ? 'bg-white hover:bg-stone-100 border-stone-200' : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700'
                            }`}
                            title="Send Coffee energy"
                          >
                            ☕
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendKudo(u, 'fire')}
                            className={`p-1.5 rounded-lg border text-xs transition-transform active:scale-125 cursor-pointer ${
                              isLight ? 'bg-white hover:bg-stone-100 border-stone-200' : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700'
                            }`}
                            title="Send Fire / Padayon"
                          >
                            🔥
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSendKudo(u, 'hardhat')}
                            className={`p-1.5 rounded-lg border text-xs transition-transform active:scale-125 cursor-pointer ${
                              isLight ? 'bg-white hover:bg-stone-100 border-stone-200' : 'bg-zinc-800 hover:bg-zinc-700 border-zinc-700'
                            }`}
                            title="Send Hard Hat Engineer respect"
                          >
                            👷‍♂️
                          </button>
                        </div>

                        {/* Quick Join / Match Session */}
                        {!isCurrentUser && hasActivePomo && (
                          <button
                            type="button"
                            onClick={() => setQuickJoinTarget(u)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-amber-400 font-mono text-[10px] font-black flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                            title={`Study ${u.studyArea} together with ${u.nickname}`}
                          >
                            <span>Join Session</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {hallReviewees.length === 0 && !isLoading && (
                <div className={`p-10 rounded-2xl border text-center space-y-2 font-mono ${
                  isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-600' : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}>
                  <Users className="w-8 h-8 mx-auto text-amber-500/60" />
                  <div className="font-bold text-sm">No examinees currently match this wing filter</div>
                  <p className="text-xs">
                    Switch to "All Wings" or launch a study Pomodoro from your desk to kickstart the silent study session!
                  </p>
                </div>
              )}
            </div>

            {/* Right Section: Study Pledges & Live Focus Board */}
            <div className="space-y-4 min-w-0 max-w-full">
              <div className="flex items-center justify-between">
                <h3 className={`font-bold text-sm sm:text-base font-mono flex items-center space-x-2 ${
                  isLight ? 'text-zinc-900' : 'text-white'
                }`}>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Today's Grind Pledges</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsPledgeModalOpen(true)}
                  className="text-[11px] font-mono text-amber-500 font-bold hover:underline cursor-pointer"
                >
                  + Add Pledge
                </button>
              </div>

              <div className="space-y-3">
                {pledges.map((p) => {
                  const isMine =
                    Boolean(authUser && authUser.uid === p.uid) ||
                    myPledgeIds.includes(p.id) ||
                    (!authUser && p.uid === 'guest') ||
                    p.nickname === (userProfile.nickname || userProfile.name);

                  return (
                    <div
                      key={p.id}
                      className={`p-3.5 rounded-2xl border transition-all space-y-2.5 shadow-sm relative group overflow-hidden max-w-full min-w-0 ${
                        p.isCompleted
                          ? isLight
                            ? 'bg-emerald-50/80 border-emerald-300'
                            : 'bg-emerald-950/20 border-emerald-500/40'
                          : isMine
                          ? isLight
                            ? 'bg-amber-50/90 border-amber-300'
                            : 'bg-amber-500/10 border-amber-500/40'
                          : isLight
                          ? 'bg-white border-stone-200'
                          : 'bg-zinc-900/80 border-zinc-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center space-x-2">
                          <UserAvatarIcon
                            avatarId={p.avatarId}
                            seed={p.nickname}
                            size="sm"
                          />
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className={`font-mono text-xs font-bold block leading-tight ${
                                isLight ? 'text-zinc-900' : 'text-white'
                              }`}>
                                {p.nickname}
                              </span>
                              {isMine && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500">
                                  YOU
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono text-zinc-500">
                              Target: {p.targetMinutes} mins
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          {p.isCompleted && (
                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1">
                              <Check className="w-3 h-3 stroke-[2.5]" />
                              <span>DONE</span>
                            </span>
                          )}
                          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            p.area === 'PSAD'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : p.area === 'HPGE'
                              ? 'bg-blue-500/15 text-blue-400'
                              : 'bg-orange-500/15 text-orange-400'
                          }`}>
                            {p.area}
                          </span>
                        </div>
                      </div>

                      <p className={`text-xs font-mono leading-relaxed ${
                        p.isCompleted
                          ? isLight
                            ? 'line-through text-zinc-400 italic'
                            : 'line-through text-zinc-500 italic'
                          : isLight
                          ? 'text-zinc-700'
                          : 'text-zinc-300'
                      }`}>
                        &ldquo;{p.text}&rdquo;
                      </p>

                      {/* Action Buttons: Complete and Delete */}
                      <div className={`pt-2 border-t flex items-center justify-between gap-2 ${
                        isLight ? 'border-stone-200/80' : 'border-zinc-800/80'
                      }`}>
                        {/* Complete / Done Button */}
                        <button
                          type="button"
                          onClick={() => handleToggleCompletePledge(p)}
                          className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${
                            p.isCompleted
                              ? 'bg-emerald-500 text-black hover:bg-emerald-400 shadow-sm'
                              : isLight
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-300'
                              : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30'
                          }`}
                          title={p.isCompleted ? 'Mark as in-progress' : 'Complete this pledge'}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{p.isCompleted ? 'Completed ✓' : 'Complete'}</span>
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeletePledge(p)}
                          className={`flex items-center space-x-1 px-2 py-1 rounded-lg text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                            isLight
                              ? 'text-red-600 hover:bg-red-50 hover:text-red-700 border border-transparent hover:border-red-200'
                              : 'text-red-400 hover:bg-red-500/10 hover:text-red-300 border border-transparent hover:border-red-500/20'
                          }`}
                          title="Delete this pledge"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {pledges.length === 0 && (
                  <div
                    className={`p-6 rounded-2xl border text-center space-y-2 font-mono text-xs ${
                      isLight ? 'bg-stone-50 border-stone-200 text-stone-500' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                    }`}
                  >
                    <Award className="w-6 h-6 mx-auto text-amber-500/40" />
                    <p>No study pledges posted today yet.</p>
                    <button
                      type="button"
                      onClick={() => setIsPledgeModalOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 text-black font-bold text-xs cursor-pointer hover:bg-amber-400 transition-colors"
                    >
                      Be the first to pledge today!
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Join Confirmation Modal */}
      {quickJoinTarget && (
        <div
          style={{ zIndex: 99999 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setQuickJoinTarget(null);
          }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade"
        >
          <div
            className={`w-full max-w-md rounded-3xl border p-6 space-y-5 shadow-2xl animate-in zoom-in-95 ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center space-x-3">
              <UserAvatarIcon
                avatarId={quickJoinTarget.avatarId}
                seed={quickJoinTarget.nickname}
                size="md"
              />
              <div>
                <h3 className="font-extrabold text-base">Study Together with {quickJoinTarget.nickname}</h3>
                <p className="text-xs text-zinc-400 font-mono">
                  Area: {quickJoinTarget.studyArea || 'PSAD'} &bull; ~{quickJoinTarget.remainingMinutes || 25}m remaining
                </p>
              </div>
            </div>

            <p className="text-xs font-mono leading-relaxed text-zinc-400">
              Launching this session will set your timer to <strong className="text-amber-400">{quickJoinTarget.studyArea || 'PSAD'}</strong> for{' '}
              <strong className="text-amber-400">{quickJoinTarget.remainingMinutes || 25} minutes</strong> in Pomodoro mode. Both of you will be studying side-by-side!
            </p>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setQuickJoinTarget(null)}
                className={`px-4 py-2 rounded-xl text-xs font-mono ${
                  isLight ? 'bg-stone-200 text-stone-800 hover:bg-stone-300' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSyncWithPeer(quickJoinTarget)}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-black text-xs cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
              >
                Start Matched Session &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post Study Pledge Modal */}
      {isPledgeModalOpen && (
        <div
          style={{ zIndex: 99999 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPledgeModalOpen(false);
          }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade"
        >
          <div
            className={`w-full max-w-md rounded-3xl border p-6 space-y-4 shadow-2xl animate-in zoom-in-95 ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h3 className="font-extrabold text-base">Post Today's Review Goal</h3>
            </div>
            <p className="text-xs font-mono text-zinc-400">
              Announce what topic or formula set you will conquer today to keep yourself and your fellow reviewees accountable.
            </p>

            <form onSubmit={handlePostPledge} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block mb-1 font-bold">STUDY AREA</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['PSAD', 'HPGE', 'MSTE'] as StudyArea[]).map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setPledgeArea(ar)}
                      className={`py-2 rounded-xl border font-bold text-center transition-all cursor-pointer ${
                        pledgeArea === ar
                          ? 'bg-amber-500 text-black border-amber-400 shadow-sm'
                          : isLight
                          ? 'bg-white border-stone-300 text-stone-700'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block mb-1 font-bold">YOUR PLEDGE / TARGET TOPIC</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master NSCP 2015 beam shear & 20 HPGE pipe problems"
                  value={pledgeText}
                  onChange={(e) => setPledgeText(e.target.value)}
                  className={`w-full p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">TARGET DURATION (MINUTES)</label>
                <div className="flex items-center space-x-2">
                  {[30, 45, 60, 90, 120].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setPledgeMinutes(mins)}
                      className={`flex-1 py-1.5 rounded-lg border text-center transition-all cursor-pointer ${
                        pledgeMinutes === mins
                          ? 'bg-amber-500 text-black font-black border-amber-400'
                          : isLight
                          ? 'bg-white border-stone-200 text-stone-600'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPledgeModalOpen(false)}
                  className={`px-4 py-2 rounded-xl ${
                    isLight ? 'bg-stone-200 text-stone-800' : 'bg-zinc-900 text-zinc-300'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                >
                  Publish Goal &rarr;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
