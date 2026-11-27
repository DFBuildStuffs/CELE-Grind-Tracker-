import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { ForumThread, ForumReply, ForumCategory } from '../types';
import { presenceService } from '../services/presenceService';
import { UserAvatarIcon } from './UserAvatarIcon';
import { useModalDismiss } from '../hooks/useModalDismiss';
import {
  MessageSquare,
  Sparkles,
  Search,
  Plus,
  ThumbsUp,
  Clock,
  Pin,
  ChevronRight,
  Filter,
  Send,
  X,
  Share2,
  CheckCircle2,
  Bookmark,
  Layers,
  Flame,
  Star,
} from 'lucide-react';

const FORUM_CATEGORIES: ForumCategory[] = [
  'ALL',
  'General',
  'PSAD',
  'HPGE',
  'MSTE',
  'Formulas & Shortcuts',
  'Calculator Techniques',
  'Review Tips',
];

const INITIAL_SEEDED_THREADS: ForumThread[] = [
  {
    id: 'seed_pin_thankyou',
    authorUid: 'dfbuildsstuffs',
    authorNickname: 'DFBuildsStuffs',
    authorAvatarId: 'hard-hat',
    title: '📌 Thank you to everyone using this app! (From a fellow solo reviewee)',
    content:
      "To everyone grinding on CELE Grind Tracker: thank you so much! It truly means the world to me.\n\nI am just a solo reviewee studying day and night with one big goal in mind: to pass and conquer the Civil Engineering Licensure Exam (CELE). I built this tracker to keep myself disciplined, accountable, and focused, and seeing all of you here studying alongside me gives me immense strength.\n\nLet's stay consistent, keep pushing through the difficult formulas, and conquer the board exam together in 1 take. Maraming salamat at laban, future Civil Engineers! 👷‍♂️📐✨",
    category: 'General',
    tags: ['ThankYou', 'SoloReviewee', 'CELEGrind', 'LabanEngineers'],
    createdAt: Date.now() - 3600000,
    updatedAt: Date.now() - 3600000,
    likes: 0,
    likedBy: [],
    replyCount: 0,
    isPinned: true,
  },
  {
    id: 'seed_pin_1',
    authorUid: 'dfbuildsstuffs',
    authorNickname: 'DFBuildsStuffs',
    authorAvatarId: 'hard-hat',
    title: '📌 Welcome to the CELE Grind Public Forum! Review Guidelines & Board Tips',
    content:
      'Welcome future Civil Engineers! Use this space to exchange calculator techniques, clarify NSCP 2015 provisions, discuss difficult fluid mechanics problems, and motivate one another. Respect everyone, keep explanations clear, and let us pass the board together in 1 take!',
    category: 'Review Tips',
    tags: ['Guidelines', 'Topnotcher Tips', 'PRC CELE'],
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 86400000 * 2,
    likes: 0,
    likedBy: [],
    replyCount: 0,
    isPinned: true,
  },
];

export const StudyHallForum: React.FC = () => {
  const { userProfile, activeThemeId, authUser, showToast, playSoundEvent } = useApp();
  const isLight = isLightTheme(activeThemeId);

  const [threads, setThreads] = useState<ForumThread[]>(INITIAL_SEEDED_THREADS);
  const [selectedCategory, setSelectedCategory] = useState<ForumCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // User's Pinned & Favorited thread IDs (persisted locally)
  const [favoritedThreadIds, setFavoritedThreadIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cele_forum_favorites_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [userPinnedThreadIds, setUserPinnedThreadIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cele_forum_user_pins_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          if (!parsed.includes('seed_pin_thankyou')) {
            parsed.unshift('seed_pin_thankyou');
          }
          return parsed;
        }
      }
    } catch {}
    return ['seed_pin_thankyou', 'seed_pin_1'];
  });

  const toggleFavoriteThread = (threadId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFavoritedThreadIds((prev) => {
      const exists = prev.includes(threadId);
      const updated = exists ? prev.filter((id) => id !== threadId) : [...prev, threadId];
      try {
        localStorage.setItem('cele_forum_favorites_v1', JSON.stringify(updated));
      } catch {}
      showToast(exists ? 'Removed from favorites' : '⭐ Added to your saved favorites!');
      playSoundEvent('button_click');
      return updated;
    });
  };

  const togglePinThread = (threadId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setUserPinnedThreadIds((prev) => {
      const exists = prev.includes(threadId);
      const updated = exists ? prev.filter((id) => id !== threadId) : [...prev, threadId];
      try {
        localStorage.setItem('cele_forum_user_pins_v1', JSON.stringify(updated));
      } catch {}
      showToast(exists ? 'Thread unpinned' : '📌 Thread pinned to the top!');
      playSoundEvent('button_click');
      return updated;
    });
  };

  // Active Thread for Detail View
  const [activeThread, setActiveThread] = useState<ForumThread | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [newReplyText, setNewReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // New Thread Modal
  const [isNewThreadOpen, setIsNewThreadOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState<ForumCategory>('PSAD');
  const [newTags, setNewTags] = useState('');

  useModalDismiss(isNewThreadOpen, () => setIsNewThreadOpen(false));

  // Subscribe to real-time threads
  useEffect(() => {
    const unsub = presenceService.subscribeToForumThreads((realThreads) => {
      if (realThreads && realThreads.length > 0) {
        // Merge seeded pinned thread if not in remote
        const merged = [...realThreads];
        INITIAL_SEEDED_THREADS.forEach((seed) => {
          if (!merged.some((m) => m.id === seed.id)) {
            merged.push(seed);
          }
        });
        setThreads(merged);
      }
    });

    return () => unsub();
  }, []);

  // Subscribe to replies when thread is opened
  useEffect(() => {
    if (!activeThread) return;

    const unsub = presenceService.subscribeToThreadReplies(activeThread.id, (realReplies) => {
      setReplies(realReplies);
    });

    return () => unsub();
  }, [activeThread]);

  // Filtered and sorted threads (Pinned first, then user pins, then newest)
  const filteredThreads = useMemo(() => {
    const list = threads.filter((t) => {
      if (showFavoritesOnly && !favoritedThreadIds.includes(t.id)) return false;
      if (selectedCategory !== 'ALL' && t.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchContent = t.content.toLowerCase().includes(q);
        const matchAuthor = (t.authorNickname || '').toLowerCase().includes(q);
        const matchTags = (t.tags || []).some((tag) => tag.toLowerCase().includes(q));
        if (!matchTitle && !matchContent && !matchAuthor && !matchTags) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const isPinnedA = a.isPinned || userPinnedThreadIds.includes(a.id);
      const isPinnedB = b.isPinned || userPinnedThreadIds.includes(b.id);
      if (isPinnedA !== isPinnedB) return isPinnedA ? -1 : 1;
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });
  }, [threads, selectedCategory, searchQuery, showFavoritesOnly, favoritedThreadIds, userPinnedThreadIds]);

  // Create new discussion thread
  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    const authorNick = userProfile.nickname || userProfile.name || 'Future Engineer';
    const authorUid = authUser?.uid || 'guest';
    const tagsArr = newTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const createdId = await presenceService.createForumThread({
      authorUid,
      authorNickname: authorNick,
      authorAvatarId: userProfile.avatarId || 'hard-hat',
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      tags: tagsArr,
    });

    // Local optimistic addition
    const freshThread: ForumThread = {
      id: createdId || `local_${Date.now()}`,
      authorUid,
      authorNickname: authorNick,
      authorAvatarId: userProfile.avatarId || 'hard-hat',
      title: newTitle.trim(),
      content: newContent.trim(),
      category: newCategory,
      tags: tagsArr,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      likes: 0,
      likedBy: [],
      replyCount: 0,
      isPinned: false,
    };

    setThreads((prev) => [freshThread, ...prev]);
    setIsNewThreadOpen(false);
    setNewTitle('');
    setNewContent('');
    setNewTags('');
    showToast('✓ Discussion topic published to Study Hall Forum!');
    playSoundEvent('topic_complete');
  };

  // Toggle like
  const handleToggleLike = async (t: ForumThread, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const uid = authUser?.uid || 'guest';
    const hasLiked = (t.likedBy || []).includes(uid);
    const updatedLikedBy = hasLiked
      ? (t.likedBy || []).filter((id) => id !== uid)
      : [...(t.likedBy || []), uid];

    // Optimistic update
    setThreads((prev) =>
      prev.map((item) =>
        item.id === t.id
          ? {
              ...item,
              likedBy: updatedLikedBy,
              likes: updatedLikedBy.length,
            }
          : item
      )
    );

    if (activeThread && activeThread.id === t.id) {
      setActiveThread((prev) =>
        prev
          ? {
              ...prev,
              likedBy: updatedLikedBy,
              likes: updatedLikedBy.length,
            }
          : null
      );
    }

    playSoundEvent('button_click');
    await presenceService.toggleThreadLike(t.id, uid);
  };

  // Submit reply
  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !newReplyText.trim()) return;

    setIsSubmittingReply(true);
    const authorNick = userProfile.nickname || userProfile.name || 'Future Engineer';
    const authorUid = authUser?.uid || 'guest';

    const newRep: ForumReply = {
      id: `rep_local_${Date.now()}`,
      threadId: activeThread.id,
      authorUid,
      authorNickname: authorNick,
      authorAvatarId: userProfile.avatarId || 'hard-hat',
      content: newReplyText.trim(),
      createdAt: Date.now(),
      likes: 0,
      likedBy: [],
    };

    setReplies((prev) => [...prev, newRep]);
    setNewReplyText('');

    // Update parent thread reply count in local list
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, replyCount: (t.replyCount || 0) + 1, updatedAt: Date.now() }
          : t
      )
    );
    setActiveThread((prev) =>
      prev ? { ...prev, replyCount: (prev.replyCount || 0) + 1, updatedAt: Date.now() } : null
    );

    await presenceService.postThreadReply(activeThread.id, {
      authorUid,
      authorNickname: authorNick,
      authorAvatarId: userProfile.avatarId || 'hard-hat',
      content: newRep.content,
    });

    setIsSubmittingReply(false);
    playSoundEvent('button_click');
    showToast('✓ Reply posted!');
  };

  const formatRelativeTime = (timestamp: number) => {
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
    <div className="space-y-5 animate-in fade-in duration-200 min-w-0 max-w-full overflow-hidden">
      {/* Detail Modal / Slide-over if a thread is selected */}
      {activeThread ? (
        <div className="space-y-4 min-w-0 max-w-full">
          {/* Back button */}
          <button
            type="button"
            onClick={() => setActiveThread(null)}
            className="text-xs font-mono font-bold text-amber-500 hover:text-amber-400 flex items-center space-x-1 cursor-pointer transition-colors"
          >
            <span>&larr; Back to all discussions</span>
          </button>

          {/* Active Thread Detail Card */}
          <div
            className={`p-4 sm:p-6 rounded-2xl border space-y-4 shadow-xl overflow-hidden max-w-full min-w-0 ${
              isLight ? 'bg-white border-stone-200 text-[#28231d]' : 'bg-zinc-900/90 border-zinc-800 text-white'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                  {activeThread.isPinned && (
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-mono font-black bg-amber-500 text-black">
                      <Pin className="w-3 h-3" />
                      <span>PINNED</span>
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      activeThread.category === 'PSAD'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : activeThread.category === 'HPGE'
                        ? 'bg-blue-500/15 text-blue-400'
                        : activeThread.category === 'MSTE'
                        ? 'bg-orange-500/15 text-orange-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {activeThread.category}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500">
                    Posted {formatRelativeTime(activeThread.createdAt)}
                  </span>
                </div>

                <h2 className="text-lg sm:text-xl font-bold tracking-tight">
                  {activeThread.title}
                </h2>
              </div>

              {/* Author badge */}
              <div className="flex items-center space-x-2 shrink-0">
                <UserAvatarIcon
                  avatarId={activeThread.authorAvatarId}
                  seed={activeThread.authorNickname}
                  size="md"
                />
                <div className="hidden sm:block text-right">
                  <span className="font-mono text-xs font-bold block">{activeThread.authorNickname}</span>
                  <span className="text-[10px] font-mono text-zinc-500">Reviewee</span>
                </div>
              </div>
            </div>

            {/* Post Content */}
            <p className={`text-sm leading-relaxed whitespace-pre-wrap font-sans ${
              isLight ? 'text-zinc-800' : 'text-zinc-200'
            }`}>
              {activeThread.content}
            </p>

            {/* Tags */}
            {activeThread.tags && activeThread.tags.length > 0 && (
              <div className="flex items-center space-x-1.5 flex-wrap gap-y-1 pt-1">
                {activeThread.tags.map((tag) => (
                  <span
                    key={tag}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                      isLight ? 'bg-stone-100 text-stone-600' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Interactions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-800/60 text-xs font-mono">
              <div className="flex items-center space-x-2 flex-wrap gap-y-1.5">
                <button
                  type="button"
                  onClick={(e) => handleToggleLike(activeThread, e)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    (activeThread.likedBy || []).includes(authUser?.uid || 'guest')
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : isLight
                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{activeThread.likes || 0} Helpful</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => toggleFavoriteThread(activeThread.id, e)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    favoritedThreadIds.includes(activeThread.id)
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : isLight
                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                  }`}
                  title={favoritedThreadIds.includes(activeThread.id) ? 'Remove favorite' : 'Add to favorites'}
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      favoritedThreadIds.includes(activeThread.id) ? 'fill-amber-400 text-amber-400' : ''
                    }`}
                  />
                  <span>{favoritedThreadIds.includes(activeThread.id) ? 'Favorited' : 'Favorite'}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => togglePinThread(activeThread.id, e)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                    userPinnedThreadIds.includes(activeThread.id) || activeThread.isPinned
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : isLight
                      ? 'bg-stone-100 hover:bg-stone-200 text-stone-700 border-stone-300'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700'
                  }`}
                  title={userPinnedThreadIds.includes(activeThread.id) ? 'Unpin thread' : 'Pin thread'}
                >
                  <Pin
                    className={`w-3.5 h-3.5 ${
                      userPinnedThreadIds.includes(activeThread.id) || activeThread.isPinned
                        ? 'fill-amber-400 text-amber-400'
                        : ''
                    }`}
                  />
                  <span>
                    {userPinnedThreadIds.includes(activeThread.id) || activeThread.isPinned ? 'Pinned' : 'Pin'}
                  </span>
                </button>
              </div>

              <div className="flex items-center space-x-1 text-zinc-400">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{replies.length} Replies</span>
              </div>
            </div>
          </div>

          {/* Replies Section */}
          <div className="space-y-3">
            <h3 className={`font-mono font-bold text-sm ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Community Replies & Solutions ({replies.length})
            </h3>

            {replies.map((rep) => (
              <div
                key={rep.id}
                className={`p-4 rounded-xl border space-y-2 transition-all overflow-hidden max-w-full min-w-0 ${
                  isLight ? 'bg-white border-stone-200' : 'bg-zinc-950/80 border-zinc-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center space-x-2">
                    <UserAvatarIcon
                      avatarId={rep.authorAvatarId}
                      seed={rep.authorNickname}
                      size="sm"
                    />
                    <span className="font-bold">{rep.authorNickname}</span>
                  </div>
                  <span className="text-zinc-500">{formatRelativeTime(rep.createdAt)}</span>
                </div>
                <p className={`text-xs leading-relaxed whitespace-pre-wrap ${
                  isLight ? 'text-zinc-800' : 'text-zinc-300'
                }`}>
                  {rep.content}
                </p>
              </div>
            ))}

            {replies.length === 0 && (
              <div
                className={`p-6 rounded-xl border text-center font-mono text-xs ${
                  isLight ? 'bg-stone-50 border-stone-200 text-stone-500' : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                }`}
              >
                No replies yet. Share your engineering solution or thought below!
              </div>
            )}

            {/* Quick Reply Form */}
            <form onSubmit={handlePostReply} className="space-y-2 pt-2">
              <textarea
                required
                rows={3}
                placeholder="Write a constructive reply, formula derivation, or explanation..."
                value={newReplyText}
                onChange={(e) => setNewReplyText(e.target.value)}
                className={`w-full p-3 rounded-xl border font-sans text-xs focus:outline-none focus:border-amber-500 ${
                  isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                }`}
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingReply || !newReplyText.trim()}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-mono font-black text-xs flex items-center space-x-1.5 cursor-pointer shadow-md transition-all active:scale-95"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post Reply</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Thread Listing View */
        <div className="space-y-4">
          {/* Forum Header & Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className={`font-mono font-black text-base sm:text-lg flex items-center space-x-2 ${
                isLight ? 'text-zinc-900' : 'text-white'
              }`}>
                <MessageSquare className="w-4 h-4 text-amber-500" />
                <span>CELE Public Discussion Forum</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsNewThreadOpen(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-mono font-black text-xs flex items-center space-x-1.5 cursor-pointer shadow-md shadow-amber-500/20 active:scale-95 transition-all self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Ask / Start Topic</span>
            </button>
          </div>

          {/* Compact Search & Category Filter Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search forum topics (e.g. 'truss', 'Darcy', '991CW')..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-8 pr-8 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 ${
                  isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear forum search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-amber-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                aria-label="Filter forum threads by category"
                value={showFavoritesOnly ? 'FAVORITES' : selectedCategory}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'FAVORITES') {
                    setShowFavoritesOnly(true);
                  } else {
                    setSelectedCategory(val as ForumCategory);
                    if (showFavoritesOnly) setShowFavoritesOnly(false);
                  }
                }}
                className={`flex-1 sm:w-48 px-2.5 py-2 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer ${
                  !showFavoritesOnly && selectedCategory !== 'ALL'
                    ? 'border-amber-500/60 text-amber-500 ' + (isLight ? 'bg-amber-50' : 'bg-amber-500/10')
                    : isLight
                    ? 'bg-white border-stone-300 text-zinc-900'
                    : 'bg-zinc-900 border-zinc-800 text-white'
                }`}
              >
                {showFavoritesOnly && (
                  <option value="FAVORITES">Saved ({favoritedThreadIds.length})</option>
                )}
                {FORUM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                className={`px-3 py-2 rounded-xl whitespace-nowrap shrink-0 transition-all cursor-pointer font-mono text-xs font-bold flex items-center space-x-1.5 border ${
                  showFavoritesOnly
                    ? 'bg-amber-400 text-black border-amber-400 shadow-xs'
                    : isLight
                    ? 'bg-white hover:bg-stone-100 text-amber-800 border-stone-300'
                    : 'bg-zinc-900 hover:bg-zinc-800 text-amber-400 border-zinc-800'
                }`}
                title="Filter by favorited threads"
              >
                <Star className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-black' : 'fill-amber-400'}`} />
                <span>Saved ({favoritedThreadIds.length})</span>
              </button>
            </div>
          </div>

          {/* Threads List */}
          <div className="space-y-3">
            {filteredThreads.map((t) => {
              const hasLiked = (t.likedBy || []).includes(authUser?.uid || 'guest');
              const isFavorited = favoritedThreadIds.includes(t.id);
              const isPinned = t.isPinned || userPinnedThreadIds.includes(t.id);

              return (
                <div
                  key={t.id}
                  onClick={() => setActiveThread(t)}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer group space-y-3 shadow-sm overflow-hidden max-w-full min-w-0 ${
                    isPinned
                      ? isLight
                        ? 'bg-amber-50/70 border-amber-300/80 hover:border-amber-400'
                        : 'bg-amber-500/10 border-amber-500/40 hover:border-amber-400'
                      : isLight
                      ? 'bg-white border-stone-200 hover:border-amber-400 hover:shadow-md'
                      : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900'
                  }`}
                >
                  {/* Header Row */}
                  <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      {isPinned && (
                        <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-black bg-amber-500 text-black">
                          <Pin className="w-2.5 h-2.5" />
                          <span>PINNED</span>
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          t.category === 'PSAD'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : t.category === 'HPGE'
                            ? 'bg-blue-500/15 text-blue-400'
                            : t.category === 'MSTE'
                            ? 'bg-orange-500/15 text-orange-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {t.category}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {formatRelativeTime(t.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 text-zinc-400 text-xs font-mono">
                      {/* Favorite Button */}
                      <button
                        type="button"
                        onClick={(e) => toggleFavoriteThread(t.id, e)}
                        className={`p-1 rounded-lg transition-colors hover:text-amber-400 ${
                          isFavorited ? 'text-amber-400' : 'text-zinc-500 hover:text-amber-400'
                        }`}
                        title={isFavorited ? 'Remove favorite' : 'Save / Favorite this topic'}
                      >
                        <Star className={`w-3.5 h-3.5 ${isFavorited ? 'fill-amber-400' : ''}`} />
                      </button>

                      {/* Pin Button */}
                      <button
                        type="button"
                        onClick={(e) => togglePinThread(t.id, e)}
                        className={`p-1 rounded-lg transition-colors hover:text-amber-400 ${
                          isPinned ? 'text-amber-400' : 'text-zinc-500 hover:text-amber-400'
                        }`}
                        title={isPinned ? 'Unpin thread' : 'Pin thread to top'}
                      >
                        <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400' : ''}`} />
                      </button>

                      <span className="flex items-center space-x-0.5">
                        <ThumbsUp className="w-3 h-3" />
                        <span>{t.likes || 0}</span>
                      </span>
                      <span>&bull;</span>
                      <span className="flex items-center space-x-0.5 text-amber-500">
                        <MessageSquare className="w-3 h-3" />
                        <span>{t.replyCount || 0}</span>
                      </span>
                    </div>
                  </div>

                  {/* Title & Preview Content */}
                  <div>
                    <h3 className={`font-bold text-sm sm:text-base group-hover:text-amber-500 transition-colors line-clamp-2 ${
                      isLight ? 'text-zinc-900' : 'text-white'
                    }`}>
                      {t.title}
                    </h3>
                    <p className={`text-xs mt-1 line-clamp-2 font-sans leading-relaxed ${
                      isLight ? 'text-zinc-600' : 'text-zinc-400'
                    }`}>
                      {t.content}
                    </p>
                  </div>

                  {/* Footer Row: Author & Tags */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono pt-1 border-t border-zinc-800/40">
                    <div className="flex items-center space-x-2">
                      <UserAvatarIcon
                        avatarId={t.authorAvatarId}
                        seed={t.authorNickname}
                        size="sm"
                      />
                      <span className={isLight ? 'text-zinc-700' : 'text-zinc-300'}>
                        {t.authorNickname}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 text-amber-500 font-bold group-hover:translate-x-1 transition-transform">
                      <span>View thread</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredThreads.length === 0 && (
              <div
                className={`p-10 rounded-2xl border text-center space-y-2 font-mono text-xs ${
                  isLight ? 'bg-zinc-50 border-zinc-200 text-zinc-600' : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                }`}
              >
                <MessageSquare className="w-8 h-8 mx-auto text-amber-500/50" />
                <div className="font-bold">No discussion threads found</div>
                <p>Be the first examinee to post a question or review insight!</p>
                <button
                  type="button"
                  onClick={() => setIsNewThreadOpen(true)}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-black font-bold cursor-pointer hover:bg-amber-400"
                >
                  Post New Topic
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Topic Modal */}
      {isNewThreadOpen && (
        <div
          style={{ zIndex: 99999 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsNewThreadOpen(false);
          }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade"
        >
          <div
            className={`w-full max-w-lg rounded-3xl border p-6 space-y-4 shadow-2xl animate-in zoom-in-95 ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b pb-3 border-zinc-800/60">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-500">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <h3 className="font-extrabold text-base">Start a CELE Discussion Topic</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewThreadOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateThread} className="space-y-3 font-mono text-xs">
              <div>
                <label className="block mb-1 font-bold">CATEGORY</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ForumCategory)}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                >
                  {FORUM_CATEGORIES.filter((c) => c !== 'ALL').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 font-bold">TOPIC TITLE</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NSCP 2015: What is the exact formula for nominal shear strength Vc?"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">CONTENT & DETAILS</label>
                <textarea
                  required
                  rows={4}
                  placeholder="State your problem clearly. Include any formula steps, calculator models, or reference codes..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border font-sans focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                />
              </div>

              <div>
                <label className="block mb-1 font-bold">TAGS (COMMA SEPARATED)</label>
                <input
                  type="text"
                  placeholder="e.g. NSCP, Shear, Beams, Concrete"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewThreadOpen(false)}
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
                  Publish Topic &rarr;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
