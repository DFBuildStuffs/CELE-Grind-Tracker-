import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ActiveUserPresence } from '../types';
import { presenceService } from '../services/presenceService';
import { Users, ArrowRight } from 'lucide-react';
import { UserAvatarIcon } from './UserAvatarIcon';

interface LoggedInUsersMenuSectionProps {
  isLight: boolean;
}

export const LoggedInUsersMenuSection: React.FC<LoggedInUsersMenuSectionProps> = ({ isLight }) => {
  const { authUser, setView, setIsNavigationDrawerOpen } = useApp();
  const [users, setUsers] = useState<ActiveUserPresence[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const onlineCount = users.filter((u) => u.isOnline).length;

  const handleOpenBoardHub = () => {
    setIsNavigationDrawerOpen(false);
    setView('board-hub');
  };

  return (
    <div
      id="main-menu-board-hub-section"
      className={`my-2 p-3 rounded-2xl border transition-all ${
        isLight
          ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
          : 'bg-zinc-900/60 border-zinc-800/90 text-zinc-200'
      }`}
    >
      {/* Clickable Header: Board Hub */}
      <div
        onClick={handleOpenBoardHub}
        className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800/50 cursor-pointer group"
      >
        <div className="flex items-center space-x-2">
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
              isLight ? 'bg-amber-100 text-amber-800 group-hover:bg-amber-200' : 'bg-amber-500/15 text-amber-400 group-hover:bg-amber-500/25'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className={`text-xs font-mono font-black uppercase tracking-wider group-hover:text-amber-500 transition-colors ${
                isLight ? 'text-zinc-800' : 'text-zinc-200'
              }`}>
                Board Hub
              </span>
              <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold">
                LIVE
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Online Indicator & Hub Link */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <span className="relative flex h-2 w-2">
              {onlineCount > 0 && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  onlineCount > 0 ? 'bg-emerald-500' : 'bg-zinc-500'
                }`}
              ></span>
            </span>
            <span
              className={`text-[10px] font-mono font-bold ${
                onlineCount > 0
                  ? isLight
                    ? 'text-emerald-700'
                    : 'text-emerald-400'
                  : 'text-zinc-500'
              }`}
            >
              {onlineCount} Online
            </span>
          </div>

          <div className="flex items-center space-x-0.5 text-[10px] font-mono text-amber-500 group-hover:translate-x-0.5 transition-transform font-bold">
            <span>Open</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </div>
      </div>

      {/* Users List: Nickname Only, Simple Avatars, Strictly NO Emails */}
      {users.length > 0 ? (
        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
          {users.slice(0, 5).map((u) => {
            const isCurrentUser = authUser?.uid === u.uid;
            const displayNickname = u.nickname || u.displayName || 'Future Engineer';

            return (
              <div
                key={u.uid}
                onClick={handleOpenBoardHub}
                className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isCurrentUser
                    ? isLight
                      ? 'bg-amber-50/70 border-amber-300/80 shadow-xs'
                      : 'bg-amber-500/10 border-amber-500/30 shadow-xs'
                    : isLight
                    ? 'bg-white/80 border-stone-200/80 hover:border-amber-400/50'
                    : 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                {/* Left: Simple Avatar with Online Dot */}
                <div className="flex items-center space-x-2.5 min-w-0">
                  <UserAvatarIcon
                    avatarId={u.avatarId}
                    seed={displayNickname}
                    size="sm"
                    isOnline={u.isOnline}
                    showOnlineDot={true}
                  />

                  {/* Nickname Only (Strict Privacy: NO Email!) */}
                  <div className="min-w-0 truncate">
                    <div className="flex items-center space-x-1.5">
                      <span
                        className={`font-mono text-xs font-bold truncate ${
                          isLight ? 'text-zinc-900' : 'text-zinc-100'
                        }`}
                        title={displayNickname}
                      >
                        {displayNickname}
                      </span>
                      {isCurrentUser && (
                        <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-amber-500/20 text-amber-500 border border-amber-500/30 font-bold shrink-0">
                          YOU
                        </span>
                      )}
                    </div>
                    {u.studyArea && (
                      <span className={`text-[10px] font-mono block ${isLight ? 'text-zinc-500' : 'text-zinc-400'}`}>
                        {u.studyArea}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: Status Pill */}
                <div className="shrink-0">
                  {u.isOnline ? (
                    <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Online</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-mono font-medium bg-zinc-800/40 border border-zinc-700/50 text-zinc-500">
                      Offline
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {users.length > 5 && (
            <button
              type="button"
              onClick={handleOpenBoardHub}
              className="w-full py-1.5 text-center text-[10px] font-mono font-bold text-amber-500 hover:underline cursor-pointer"
            >
              +{users.length - 5} more examinees in Board Hub &rarr;
            </button>
          )}
        </div>
      ) : isLoading ? (
        <div className="py-2 text-center text-xs font-mono text-zinc-500 animate-pulse">
          Connecting real-time Board Hub...
        </div>
      ) : (
        <div className="py-2 text-center font-mono text-xs text-zinc-500">
          <p className="text-[11px] mb-1">Join fellow examinees in the Board Hub</p>
          <button
            type="button"
            onClick={handleOpenBoardHub}
            className="text-[10px] text-amber-500 hover:underline font-bold inline-flex items-center space-x-1 cursor-pointer"
          >
            <span>Open Board Hub</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};
