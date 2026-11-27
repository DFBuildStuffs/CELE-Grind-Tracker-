import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { ActiveUserPresence } from '../types';
import { presenceService } from '../services/presenceService';
import { UserAvatarIcon } from './UserAvatarIcon';
import { SIMPLE_AVATARS, getAvatarForUser } from '../data/avatars';
import { VirtualStudyHall } from './VirtualStudyHall';
import { useModalDismiss } from '../hooks/useModalDismiss';
import {
  Users,
  Search,
  Sparkles,
  Flame,
  BookOpen,
  Edit3,
  Check,
  X,
  Radio,
  Filter,
  Shield,
  Clock,
  ArrowRight,
  Headphones,
} from 'lucide-react';
import { SwipeableModalCard } from './SwipeableModalCard';

export const BoardHubView: React.FC = () => {
  const {
    userProfile,
    activeThemeId,
    updateUserProfile,
    authUser,
    streak,
    currentSession,
    showToast,
    setIsAccountsCenterOpen,
    setView,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const [users, setUsers] = useState<ActiveUserPresence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'online' | 'PSAD' | 'HPGE' | 'MSTE'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'streak'>('recent');
  // Hub Tab: 'hall' (Virtual Study Hall) | 'directory' (Examinee Roster)
  const [hubTab, setHubTab] = useState<'hall' | 'directory'>('hall');

  // Nickname Editing State
  const [isEditingNickname, setIsEditingNickname] = useState(false);
  const [newNickname, setNewNickname] = useState(userProfile.nickname || userProfile.name || 'Future Engineer');
  const [selectedAvatarId, setSelectedAvatarId] = useState(userProfile.avatarId || 'hard-hat');

  useModalDismiss(isEditingNickname, () => setIsEditingNickname(false));

  // Keep temporary states in sync
  useEffect(() => {
    setNewNickname(userProfile.nickname || userProfile.name || 'Future Engineer');
    setSelectedAvatarId(userProfile.avatarId || 'hard-hat');
  }, [userProfile.nickname, userProfile.name, userProfile.avatarId]);

  // Subscribe to real-time presence collection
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

  const handleSaveNickname = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanNick = newNickname.trim() || userProfile.name || 'Engineer';
    updateUserProfile({
      nickname: cleanNick,
      avatarId: selectedAvatarId,
    });

    if (authUser && !authUser.isAnonymous) {
      presenceService.setUserPresence(
        {
          uid: authUser.uid,
          displayName: userProfile.name,
          email: authUser.email,
          photoURL: authUser.photoURL,
          nickname: cleanNick,
          avatarId: selectedAvatarId,
          studyArea: currentSession.area || 'PSAD',
          streakDays: streak.currentStreak || 0,
        },
        true
      );
    }

    setIsEditingNickname(false);
    showToast(`✓ Updated Board Hub Nickname to "${cleanNick}"`);
  };

  // Filtered, Searched & Sorted Users
  const filteredUsers = useMemo(() => {
    const list = users.filter((u) => {
      // Search by nickname only (no emails)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const nickMatch = (u.nickname || '').toLowerCase().includes(query);
        if (!nickMatch) return false;
      }

      // Filter modes
      if (filterMode === 'online') return u.isOnline;
      if (filterMode === 'PSAD' || filterMode === 'HPGE' || filterMode === 'MSTE') {
        return u.studyArea === filterMode;
      }

      return true;
    });

    // Sorting: 'recent' (Recently Active) vs 'streak' (Longest Streak)
    return list.sort((a, b) => {
      if (sortBy === 'streak') {
        const streakA = a.streakDays || 0;
        const streakB = b.streakDays || 0;
        if (streakB !== streakA) {
          return streakB - streakA;
        }
        // Secondary sort: online first, then recent
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return (b.lastSeen || 0) - (a.lastSeen || 0);
      } else {
        // Recently active
        // 1. Online users first
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        // 2. Most recent lastSeen first
        return (b.lastSeen || 0) - (a.lastSeen || 0);
      }
    });
  }, [users, searchQuery, filterMode, sortBy]);

  const onlineCount = users.filter((u) => u.isOnline).length;
  const offlineCount = Math.max(0, users.length - onlineCount);

  const formatLastSeen = (timestamp: number) => {
    if (!timestamp) return 'Recently';
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all ${
          isLight
            ? 'bg-gradient-to-r from-amber-50 via-orange-50/50 to-white border-amber-200/80 shadow-amber-500/5'
            : 'bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800'
        }`}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center space-x-2 px-3 py-1 rounded-lg border text-xs font-mono font-bold ${
                isLight
                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                  : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>BOARD HUB</span>
            </div>
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{onlineCount} {onlineCount === 1 ? 'Examinee' : 'Examinees'} Online</span>
            </span>
          </div>

          <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
            CELE Board Hub
          </h1>
        </div>

        {/* Current User Identity Card */}
        <div
          className={`p-3.5 sm:p-4 rounded-2xl border flex items-center space-x-3.5 shrink-0 shadow-sm ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8]'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <UserAvatarIcon
            avatarId={userProfile.avatarId}
            seed={userProfile.nickname || userProfile.name}
            size="md"
            showOnlineDot={true}
            isOnline={navigator.onLine}
          />
          <div>
            <span className={`font-mono text-sm font-black truncate block ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              {userProfile.nickname || userProfile.name || 'Future Engineer'}
            </span>
            <button
              type="button"
              onClick={() => setIsEditingNickname(true)}
              className="text-[11px] font-mono text-amber-500 hover:underline flex items-center space-x-1 mt-0.5 cursor-pointer font-bold"
            >
              <Edit3 className="w-3 h-3" />
              <span>Edit Nickname & Avatar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nickname & Avatar Quick Editor Modal / Drawer */}
      {isEditingNickname && (
        <div
          style={{ zIndex: 99999 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditingNickname(false);
          }}
          className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto animate-overlay-fade"
        >
          <SwipeableModalCard
            onClose={() => setIsEditingNickname(false)}
            isLight={isLight}
            className={`w-full max-w-lg md:max-w-2xl landscape:max-w-3xl rounded-3xl border p-5 sm:p-7 landscape:p-4 shadow-2xl space-y-4 landscape:space-y-2.5 animate-in zoom-in-95 max-h-[96vh] overflow-y-auto ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b pb-2.5 border-zinc-800/60">
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-500">
                  <Edit3 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">Board Hub Profile</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingNickname(false)}
                className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNickname} className="text-xs font-mono">
              <div className="grid grid-cols-1 md:grid-cols-2 landscape:grid-cols-2 gap-4 items-start">
                {/* Left Column: Nickname */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-zinc-400 font-bold mb-1.5 uppercase">
                      Reviewer Nickname
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={30}
                      value={newNickname}
                      onChange={(e) => setNewNickname(e.target.value)}
                      placeholder="e.g. DFBuildsStuffs, SteelTiger, Top1Hunter"
                      className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 font-bold ${
                        isLight
                          ? 'bg-white border-zinc-300 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-700 text-white'
                      }`}
                    />
                  </div>

                  <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
                    isLight ? 'bg-amber-50/70 border-amber-200 text-amber-900' : 'bg-amber-950/20 border-amber-800/40 text-amber-300/90'
                  }`}>
                    Your nickname and avatar represent you across Live Study Rooms, chat messages, and the peer grind board.
                  </div>
                </div>

                {/* Right Column: Simple Avatar Selection */}
                <div>
                  <label className="block text-zinc-400 font-bold mb-1.5 uppercase">
                    Select Simple Avatar
                  </label>
                  <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-36 sm:max-h-44 landscape:max-h-36 overflow-y-auto p-1 border rounded-xl border-zinc-800/40">
                    {SIMPLE_AVATARS.map((av) => {
                      const isSelected = selectedAvatarId === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => setSelectedAvatarId(av.id)}
                          className={`p-1.5 rounded-xl border flex flex-col items-center justify-center space-y-1 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-amber-500 bg-amber-500/20 ring-2 ring-amber-500 scale-105'
                              : isLight
                              ? 'border-stone-200 bg-white hover:border-amber-400'
                              : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                          }`}
                          title={av.name}
                        >
                          <UserAvatarIcon avatarId={av.id} size="sm" />
                          <span className="text-[8px] truncate max-w-full font-bold">
                            {av.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 mt-3 border-t border-zinc-800/60">
                <button
                  type="button"
                  onClick={() => setIsEditingNickname(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 cursor-pointer font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-amber-500 text-black font-extrabold hover:bg-amber-400 cursor-pointer shadow-md shadow-amber-500/20"
                >
                  Save Nickname
                </button>
              </div>
            </form>
          </SwipeableModalCard>
        </div>
      )}

      {/* Hub Top View Navigation Tabs */}
      <div
        className={`flex items-center p-1.5 rounded-2xl border text-xs font-mono font-bold self-start w-full sm:w-auto shadow-md ${
          isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950 border-zinc-800'
        }`}
      >
        <button
          type="button"
          onClick={() => setHubTab('hall')}
          className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
            hubTab === 'hall'
              ? 'bg-amber-500 text-black font-extrabold shadow-md'
              : isLight
              ? 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          <Radio className={`w-4 h-4 ${hubTab === 'hall' ? 'animate-pulse text-black' : 'text-amber-500'}`} />
          <span>Virtual Study Hall & Desks</span>
        </button>

        <button
          type="button"
          onClick={() => setHubTab('directory')}
          className={`flex-1 sm:flex-initial px-5 py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 cursor-pointer ${
            hubTab === 'directory'
              ? 'bg-amber-500 text-black font-extrabold shadow-md'
              : isLight
              ? 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Examinees Roster & Streaks ({users.length})</span>
        </button>
      </div>

      {/* Conditionally render Virtual Study Hall or Examinees Roster */}
      {hubTab === 'hall' ? (
        <VirtualStudyHall />
      ) : (
        <>
          {/* Search & Filter Toolbar */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border space-y-3 shadow-md ${
              isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/80 border-zinc-800'
            }`}
          >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search by Nickname */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search examinees by nickname..."
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 ${
                isLight
                  ? 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                  : 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-3 text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Controls: Filter & Sort */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            {/* Filter Pills */}
            <div
              className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border self-start sm:self-auto max-w-full text-xs font-mono font-bold ${
                isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                All ({users.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('online')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 whitespace-nowrap ${
                  filterMode === 'online'
                    ? 'bg-emerald-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Online ({onlineCount})</span>
              </button>
            </div>

            {/* Sorting Toggle: Recently Active or Longest Streak */}
            <div
              className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border max-w-full text-xs font-mono font-bold ${
                isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-zinc-950 border-zinc-800'
              }`}
            >
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  sortBy === 'recent'
                    ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Sort examinees by recently active"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Recently Active</span>
              </button>
              <button
                type="button"
                onClick={() => setSortBy('streak')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center space-x-1.5 cursor-pointer whitespace-nowrap ${
                  sortBy === 'streak'
                    ? 'bg-orange-500 text-black font-extrabold shadow-sm'
                    : isLight
                    ? 'text-zinc-600 hover:text-zinc-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Sort examinees by longest review streak"
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Longest Streak</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Examinees List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredUsers.map((u, idx) => {
          const isCurrentUser = authUser?.uid === u.uid;
          const userAvatar = getAvatarForUser(u.avatarId, u.nickname || u.uid);

          return (
            <div
              key={u.uid}
              className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 shadow-md relative ${
                isCurrentUser
                  ? isLight
                    ? 'bg-amber-50/70 border-amber-300 ring-1 ring-amber-400/50'
                    : 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30'
                  : isLight
                  ? 'bg-white border-zinc-200 hover:border-amber-300'
                  : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {/* Streak Ranking Badge when sorted by Longest Streak */}
              {sortBy === 'streak' && (
                <div
                  className={`absolute -top-2.5 right-4 px-2 py-0.5 rounded-full text-[9px] font-mono font-black border shadow-xs flex items-center space-x-1 ${
                    idx === 0
                      ? 'bg-amber-400 text-black border-amber-300 shadow-amber-400/30'
                      : idx === 1
                      ? 'bg-zinc-300 text-black border-zinc-200'
                      : idx === 2
                      ? 'bg-amber-700 text-white border-amber-600'
                      : isLight
                      ? 'bg-zinc-100 text-zinc-600 border-zinc-200'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}
                  title={`Rank #${idx + 1} by streak`}
                >
                  <Flame className="w-2.5 h-2.5 fill-current" />
                  <span>#{idx + 1}</span>
                </div>
              )}

              {/* Avatar & Nickname (NO email displayed) */}
              <div className="flex items-center space-x-3 min-w-0">
                <UserAvatarIcon
                  avatarId={u.avatarId}
                  seed={u.nickname || u.uid}
                  size="md"
                  showOnlineDot={true}
                  isOnline={u.isOnline}
                />
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <span
                      className={`font-mono text-sm font-black truncate ${
                        isLight ? 'text-zinc-900' : 'text-white'
                      }`}
                      title={u.nickname}
                    >
                      {u.nickname}
                    </span>
                    {isCurrentUser && (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-amber-500 text-black font-black shrink-0">
                        YOU
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 text-[11px] font-mono mt-0.5">
                    <span className={`px-1.5 py-0.5 rounded font-bold ${
                      u.studyArea === 'PSAD'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : u.studyArea === 'HPGE'
                        ? 'bg-blue-500/15 text-blue-400'
                        : 'bg-orange-500/15 text-orange-400'
                    }`}>
                      {u.studyArea || 'PSAD'}
                    </span>
                    {typeof u.streakDays === 'number' && u.streakDays > 0 && (
                      <span className="text-amber-500 flex items-center space-x-0.5 font-bold">
                        <Flame className="w-3 h-3 fill-amber-500" />
                        <span>{u.streakDays}d</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Pill */}
              <div className="shrink-0 text-right">
                {u.isOnline ? (
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Online</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium text-zinc-500 bg-zinc-800/40 border border-zinc-800">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{formatLastSeen(u.lastSeen)}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredUsers.length === 0 && !isLoading && (
        <div
          className={`p-12 rounded-3xl border text-center space-y-3 font-mono ${
            isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-600' : 'bg-zinc-950 border-zinc-800 text-zinc-400'
          }`}
        >
          <Users className="w-10 h-10 mx-auto text-amber-500/60" />
          <h3 className="font-extrabold text-base">No examinees found</h3>
          <p className="text-xs max-w-md mx-auto">
            {searchQuery
              ? `No reviewee matches the nickname "${searchQuery}".`
              : 'Connect with Google to display your nickname on the live Board Hub!'}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-1.5 rounded-xl bg-amber-500 text-black font-bold text-xs cursor-pointer hover:bg-amber-400"
            >
              Clear Search
            </button>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
};
