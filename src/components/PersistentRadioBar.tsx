import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useSwipeDownToClose } from '../hooks/useSwipeDownToClose';
import { SwipeDownHandle } from './SwipeDownHandle';
import {
  Radio,
  Disc,
  Play,
  Pause,
  ExternalLink,
  X,
  Zap,
  Moon,
  Shuffle,
  SkipForward,
  History,
  Trash2,
  Waves,
  Minimize2,
  Maximize2,
} from 'lucide-react';

const formatSleepClock = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const PersistentRadioBar: React.FC = () => {
  const {
    view,
    setView,
    playingSounds,
    activeRadioStream,
    activeAmbientStation,
    recentRadioTracks,
    isRadioPlaying,
    hasActiveRadioBarSession,
    isAmbientShuffle,
    toggleAmbientShuffle,
    cycleNextAmbientStation,
    playRecentTrack,
    clearRecentRadioTracks,
    pauseRadioStream,
    dismissRadioBar,
    stopAllSounds,
    tubeWarmthEnabled,
    setTubeWarmthEnabled,
    radioSleepMinutes,
    radioSleepRemainingSeconds,
    userProfile,
  } = useApp();

  const isLight = userProfile?.theme === 'light';
  const [showRecentTracks, setShowRecentTracks] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const { cardRef, handleProps, cardStyle } = useSwipeDownToClose({
    onClose: () => {
      setShowRecentTracks(false);
      setIsMinimized(true);
    },
    threshold: 45,
  });

  const anyAmbientPlaying = Object.values(playingSounds).some(Boolean);
  const isAnythingPlaying = isRadioPlaying || anyAmbientPlaying;

  // Hide on Grind Radio page itself or before user starts any radio/ambient session
  if (view === 'sounds' || (!isAnythingPlaying && !hasActiveRadioBarSession)) {
    return null;
  }

  const displayTrack =
    isRadioPlaying && activeRadioStream
      ? activeRadioStream
      : anyAmbientPlaying && activeAmbientStation
      ? activeAmbientStation
      : activeAmbientStation || activeRadioStream || recentRadioTracks[0] || null;

  if (!displayTrack) {
    return null;
  }

  const handleTogglePlayPause = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isRadioPlaying) {
      pauseRadioStream();
    } else if (anyAmbientPlaying) {
      stopAllSounds();
    } else {
      playRecentTrack(displayTrack);
    }
  };

  // Compact Minimized Pill Mode (matching FloatingTimerBar pill style)
  if (isMinimized) {
    return (
      <div
        style={{ zIndex: 9998 }}
        className="fixed bottom-20 lg:bottom-4 right-4 flex items-center"
      >
        <div
          onClick={() => setIsMinimized(false)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsMinimized(false);
            }
          }}
          className={`flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-full border shadow-xl backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
            isLight
              ? 'bg-[#fdfaf3]/95 border-amber-300 text-amber-900 shadow-amber-900/15'
              : 'bg-zinc-950/95 border-amber-500/45 text-amber-300 shadow-black/80'
          }`}
          title={`${displayTrack.title} — Tap to expand radio bar`}
        >
          {displayTrack.source === 'ambient' ? (
            <Waves className={`w-3.5 h-3.5 text-amber-500 shrink-0 ${anyAmbientPlaying ? 'animate-pulse' : ''}`} />
          ) : displayTrack.source === 'vintage-radio' ? (
            <Radio className={`w-3.5 h-3.5 text-amber-500 shrink-0 ${isRadioPlaying ? 'animate-pulse' : ''}`} />
          ) : (
            <Disc className={`w-3.5 h-3.5 text-amber-500 shrink-0 ${isRadioPlaying ? 'animate-spin' : ''}`} />
          )}

          <span className="font-mono font-bold text-[11px] truncate max-w-[96px] sm:max-w-[128px]">
            {displayTrack.title}
          </span>

          {radioSleepMinutes && radioSleepRemainingSeconds > 0 && (
            <span className="text-[9.5px] font-mono font-bold text-amber-500 tabular-nums shrink-0">
              {formatSleepClock(radioSleepRemainingSeconds)}
            </span>
          )}

          <button
            type="button"
            onClick={handleTogglePlayPause}
            className="w-6 h-6 rounded-full bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            title={isAnythingPlaying ? 'Pause' : 'Play'}
          >
            {isAnythingPlaying ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3 h-3 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMinimized(false);
            }}
            className={`p-1 rounded-full shrink-0 transition-colors cursor-pointer ${
              isLight ? 'text-zinc-500 hover:text-zinc-900' : 'text-zinc-400 hover:text-white'
            }`}
            title="Expand Grind Radio mini-bar"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      style={{ ...cardStyle, zIndex: 9998 }}
      className={`fixed bottom-20 lg:bottom-4 right-3 sm:right-5 w-[calc(100vw-1.5rem)] max-w-[292px] sm:max-w-[316px] rounded-2xl border shadow-2xl p-2 backdrop-blur-xl animate-in slide-in-from-bottom-4 duration-200 transition-all ${
        isLight
          ? 'bg-[#fdfaf3]/95 border-amber-300/80 text-zinc-900 shadow-amber-900/15'
          : 'bg-zinc-950/95 border-amber-600/50 text-white shadow-black/80'
      }`}
    >
      <SwipeDownHandle
        isLight={isLight}
        {...handleProps}
        className="pt-0 pb-1"
        label="Swipe down to minimize radio"
      />

      {/* Collapsible Recent Tracks Drawer */}
      {showRecentTracks && (
        <div
          className={`mb-2 p-2 rounded-xl border space-y-1.5 ${
            isLight ? 'bg-amber-50/70 border-amber-200' : 'bg-zinc-900/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-mono">
            <span className="font-extrabold uppercase tracking-wider text-amber-500 flex items-center space-x-1">
              <History className="w-3 h-3" />
              <span>Recent ({recentRadioTracks.length})</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTubeWarmthEnabled(!tubeWarmthEnabled)}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-bold cursor-pointer ${
                  tubeWarmthEnabled
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                    : 'border-zinc-700 text-zinc-400'
                }`}
                title="Toggle Tube Static Warmth"
              >
                <Zap className="w-2.5 h-2.5" />
                <span>Static</span>
              </button>
              {recentRadioTracks.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentRadioTracks}
                  className="flex items-center space-x-0.5 text-zinc-400 hover:text-rose-400 transition-colors cursor-pointer"
                  title="Clear recent history"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {recentRadioTracks.length === 0 ? (
            <p className="text-[10.5px] font-mono text-zinc-500 py-1.5 text-center">
              Play a playlist or ambient station to build history.
            </p>
          ) : (
            <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
              {recentRadioTracks.map((track) => {
                const isActiveItem =
                  (track.source === 'ambient' &&
                    anyAmbientPlaying &&
                    track.ambientId &&
                    playingSounds[track.ambientId]) ||
                  (track.source !== 'ambient' && isRadioPlaying && activeRadioStream?.id === track.id);

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => playRecentTrack(track)}
                    className={`w-full px-2 py-1.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      isActiveItem
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-400'
                        : isLight
                        ? 'bg-white border-zinc-200 hover:border-amber-400 text-zinc-800'
                        : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700 text-zinc-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[10.5px] font-bold truncate leading-snug">
                        {track.title}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {isActiveItem ? (
                        <span className="text-[8.5px] font-mono font-extrabold text-emerald-400">LIVE</span>
                      ) : (
                        <Play className="w-2.5 h-2.5 text-amber-500 fill-current" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sleek Single-Row Mini Bar */}
      <div className="flex items-center justify-between gap-1.5 min-w-0">
        {/* Track Info */}
        <div
          onClick={() => setView('sounds')}
          className="flex items-center space-x-1.5 min-w-0 flex-1 cursor-pointer group"
          title="Click to open Grind Radio"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-black flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/20">
            {displayTrack.source === 'ambient' ? (
              <Waves className={`w-3.5 h-3.5 ${anyAmbientPlaying ? 'animate-pulse' : ''}`} />
            ) : displayTrack.source === 'vintage-radio' ? (
              <Radio className={`w-3.5 h-3.5 ${isRadioPlaying ? 'animate-pulse' : ''}`} />
            ) : (
              <Disc className={`w-3.5 h-3.5 text-black ${isRadioPlaying ? 'animate-spin' : ''}`} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center space-x-1">
              <span className="text-[8px] font-mono font-black uppercase px-1 py-0.2 rounded bg-amber-500/20 text-amber-500 shrink-0">
                {displayTrack.freqLabel ||
                  (displayTrack.source === 'ambient'
                    ? 'SYNTH'
                    : displayTrack.source === 'vintage-radio'
                    ? 'OTR'
                    : 'LIVE')}
              </span>
              {radioSleepMinutes && radioSleepRemainingSeconds > 0 && (
                <span className="text-[8.5px] font-mono font-bold text-amber-400 flex items-center space-x-0.5 shrink-0 tabular-nums">
                  <Moon className="w-2.5 h-2.5" />
                  <span>{formatSleepClock(radioSleepRemainingSeconds)}</span>
                </span>
              )}
            </div>
            <h4 className="font-bold text-[11px] truncate group-hover:text-amber-500 transition-colors leading-tight">
              {displayTrack.title}
            </h4>
          </div>
        </div>

        {/* Compact Action Cluster */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlayPause}
            className="w-6 h-6 rounded-lg bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center transition-all cursor-pointer shadow-sm active:scale-95"
            title={isAnythingPlaying ? 'Pause' : 'Play'}
          >
            {isAnythingPlaying ? (
              <Pause className="w-3 h-3 fill-current" />
            ) : (
              <Play className="w-3 h-3 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleAmbientShuffle}
            className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
              isAmbientShuffle
                ? 'bg-amber-500/20 border-amber-500/60 text-amber-400'
                : isLight
                ? 'bg-zinc-100 border-zinc-200 text-zinc-500 hover:text-zinc-800'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
            title={isAmbientShuffle ? 'Shuffle: ON' : 'Shuffle Ambient Stations'}
          >
            <Shuffle className="w-3 h-3" />
          </button>

          {isAmbientShuffle && (
            <button
              type="button"
              onClick={() => cycleNextAmbientStation()}
              className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                isLight
                  ? 'bg-amber-100 border-amber-300 text-amber-800 hover:bg-amber-200'
                  : 'bg-zinc-900 border-zinc-700 text-amber-400 hover:bg-zinc-800'
              }`}
              title="Next ambient preset station"
            >
              <SkipForward className="w-3 h-3" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowRecentTracks((prev) => !prev)}
            className={`relative w-6 h-6 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
              showRecentTracks
                ? 'bg-amber-500 text-black border-amber-400'
                : isLight
                ? 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:text-zinc-900'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Recent Tracks & Static Toggle"
          >
            <History className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => setView('sounds')}
            className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
              isLight
                ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                : 'bg-zinc-800 hover:bg-zinc-700 text-amber-400'
            }`}
            title="Open Grind Radio"
          >
            <ExternalLink className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowRecentTracks(false);
              setIsMinimized(true);
            }}
            className="w-6 h-6 rounded-lg text-zinc-400 hover:text-amber-400 hover:bg-zinc-800/60 flex items-center justify-center transition-colors cursor-pointer"
            title="Minimize to pill"
          >
            <Minimize2 className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowRecentTracks(false);
              dismissRadioBar();
            }}
            className="w-6 h-6 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-800/60 flex items-center justify-center transition-colors cursor-pointer"
            title="Turn Radio Off & Dismiss"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
