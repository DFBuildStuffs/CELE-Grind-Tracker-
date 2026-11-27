import React from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Radio,
  Sparkles,
} from 'lucide-react';
import { StudyPlaylist } from './PlaylistsSection';

interface CassettePlayerProps {
  currentTrack: StudyPlaylist | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  isShuffle: boolean;
  onToggleShuffle: () => void;
  repeatMode: 'off' | 'all' | 'one';
  onToggleRepeat: () => void;
  isLight?: boolean;
}

export const CassettePlayer: React.FC<CassettePlayerProps> = ({
  currentTrack,
  isPlaying,
  onTogglePlay,
  onNext,
  onPrev,
  isShuffle,
  onToggleShuffle,
  repeatMode,
  onToggleRepeat,
  isLight = false,
}) => {
  if (!currentTrack) return null;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-6 shadow-2xl relative overflow-hidden max-w-full min-w-0 transition-all select-none ${
        isLight
          ? 'bg-gradient-to-br from-[#f8f5ee] via-[#efe9dc] to-[#e4dccb] border-[#d8cfbe] text-[#28231d]'
          : 'bg-gradient-to-br from-zinc-950 via-[#16161a] to-zinc-950 border-zinc-800 text-white'
      }`}
    >
      {/* Top Metallic Walkman Accent Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-zinc-800/40">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="text-[10px] font-mono font-black tracking-widest uppercase text-emerald-400">
            AUTO-REVERSE CASSETTE DECK &bull; HIGH BIAS CrO2
          </span>
        </div>

        {/* Dancing VU Level Meter */}
        <div className="flex items-end space-x-1 h-5 px-2 py-1 rounded bg-black/40 border border-zinc-800/60">
          <span className="text-[8px] font-mono text-zinc-500 mr-1">VU</span>
          {[0.4, 0.7, 0.9, 0.6, 0.8, 0.5, 0.9].map((val, idx) => (
            <div
              key={idx}
              className={`w-1 rounded-sm transition-all duration-150 ${
                isPlaying
                  ? idx >= 5
                    ? 'bg-rose-500 animate-pulse'
                    : idx >= 3
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-emerald-400 animate-pulse'
                  : 'bg-zinc-700 h-1'
              }`}
              style={{
                height: isPlaying ? `${Math.max(20, (val * 100 * (1 + (idx % 3) * 0.2)) % 100)}%` : '20%',
              }}
            />
          ))}
        </div>
      </div>

      {/* Main Cassette Tape Stage */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 my-2">
        {/* Left/Center: Realistic Compact Cassette Body */}
        <div className="w-full min-w-0 max-w-sm sm:max-w-md">
          {/* Cassette Shell Enclosure */}
          <div
            className={`rounded-2xl border-4 p-3.5 shadow-2xl relative ${
              isLight
                ? 'bg-[#ded7c8] border-[#c0b49f]'
                : 'bg-zinc-900 border-zinc-700 shadow-black/80'
            }`}
          >
            {/* Top Tape Label Strip */}
            <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-lg p-2 text-black mb-3 shadow-sm flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <div className="flex items-center space-x-1.5">
                  <span className="text-[8px] font-mono font-black px-1 py-0.5 bg-black text-amber-400 rounded">
                    SIDE A
                  </span>
                  <span className="text-[9px] font-mono font-black tracking-wider uppercase truncate">
                    CELE GRIND MIXTAPE
                  </span>
                </div>
                <h4 className="text-xs font-black truncate leading-tight mt-0.5">
                  {currentTrack.title}
                </h4>
              </div>
              <span className="text-[8px] font-mono font-bold uppercase shrink-0 px-1 py-0.5 bg-black/20 rounded">
                C-90
              </span>
            </div>

            {/* Transparent Tape Deck Window with Dual Spools & Magnetic Ribbon */}
            <div className="bg-[#0a0a0c] rounded-xl border-2 border-zinc-800 p-3 relative overflow-hidden flex items-center justify-around h-28 sm:h-32 shadow-inner">
              {/* Magnetic Brown Tape Guide Area */}
              <div className="absolute inset-x-8 bottom-3 h-4 bg-gradient-to-r from-amber-950 via-[#3a2010] to-amber-950 opacity-90 rounded-sm" />

              {/* Left Supply Reel */}
              <div className="relative flex items-center justify-center">
                {/* Outer Tape Pack (Shrinks/Grows) */}
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#2a1b10] border border-amber-950/80 flex items-center justify-center shadow-md">
                  {/* Rotating 6-Toothed Center Spool */}
                  <div
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border-2 border-zinc-300 relative flex items-center justify-center"
                    style={{
                      animation: isPlaying ? 'spin 2.5s linear infinite' : 'none',
                    }}
                  >
                    {/* 6 Teeth Spokes */}
                    <div className="absolute w-full h-1 bg-zinc-800" />
                    <div className="absolute w-full h-1 bg-zinc-800 rotate-60" />
                    <div className="absolute w-full h-1 bg-zinc-800 rotate-120" />
                    <div className="w-3 h-3 rounded-full bg-black border border-white z-10" />
                  </div>
                </div>
              </div>

              {/* Center Cassette Cutout & Ruler Marks */}
              <div className="flex flex-col items-center justify-center space-y-1 z-10 opacity-70">
                <div className="flex space-x-1">
                  <div className="w-1 h-3 bg-zinc-700" />
                  <div className="w-1 h-2 bg-zinc-700" />
                  <div className="w-1 h-4 bg-amber-500" />
                  <div className="w-1 h-2 bg-zinc-700" />
                  <div className="w-1 h-3 bg-zinc-700" />
                </div>
                <span className="text-[8px] font-mono text-zinc-500 font-bold">CrO2</span>
              </div>

              {/* Right Take-Up Reel */}
              <div className="relative flex items-center justify-center">
                {/* Outer Tape Pack */}
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#2a1b10] border border-amber-950/80 flex items-center justify-center shadow-md">
                  {/* Rotating 6-Toothed Center Spool */}
                  <div
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border-2 border-zinc-300 relative flex items-center justify-center"
                    style={{
                      animation: isPlaying ? 'spin 2.5s linear infinite' : 'none',
                    }}
                  >
                    {/* 6 Teeth Spokes */}
                    <div className="absolute w-full h-1 bg-zinc-800" />
                    <div className="absolute w-full h-1 bg-zinc-800 rotate-60" />
                    <div className="absolute w-full h-1 bg-zinc-800 rotate-120" />
                    <div className="w-3 h-3 rounded-full bg-black border border-white z-10" />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Tape Roller Holes & Alignment Screws */}
            <div className="flex items-center justify-between px-3 pt-2 text-zinc-600 text-[8px] font-mono">
              <span>&#x25CF; L-CH</span>
              <span className="uppercase">{currentTrack.category}</span>
              <span>R-CH &#x25CF;</span>
            </div>
          </div>
        </div>

        {/* Right Stage: Tactile Mechanical Transport Keys & Current Song Info */}
        <div className="flex-1 w-full min-w-0 max-w-sm space-y-4">
          {/* Deck Playback Status */}
          <div
            className={`p-3.5 rounded-xl border space-y-1 ${
              isLight ? 'bg-white/90 border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono font-black uppercase text-emerald-400 tracking-wider">
                CASSETTE STATUS
              </span>
              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300">
                {currentTrack.platform}
              </span>
            </div>
            <h3 className="font-extrabold text-sm sm:text-base leading-snug line-clamp-1">
              {currentTrack.title}
            </h3>
            <span className="text-[11px] font-mono text-zinc-400 block">
              {currentTrack.category}
            </span>
          </div>

          {/* Mechanical Tape Transport Controls: Shuffle, Prev, Play/Pause, Next, Repeat */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 max-w-full">
            {/* Shuffle Toggle */}
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isShuffle
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-md shadow-emerald-500/20'
                  : isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
              }`}
              title={`Shuffle: ${isShuffle ? 'ON' : 'OFF'}`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            {/* Rewind / Prev */}
            <button
              type="button"
              onClick={onPrev}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800'
              }`}
              title="Previous Tape Track"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            {/* Play / Pause Mechanical Button */}
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-12 h-12 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black shadow-lg shadow-emerald-500/30 flex items-center justify-center transition-all cursor-pointer active:scale-90"
              title={isPlaying ? 'Pause Tape' : 'Press Play'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            {/* Fast-Forward / Next */}
            <button
              type="button"
              onClick={onNext}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800'
              }`}
              title="Next Tape Track"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Repeat Mode Toggle */}
            <button
              type="button"
              onClick={onToggleRepeat}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                repeatMode !== 'off'
                  ? 'bg-emerald-500 text-black border-emerald-400 shadow-md shadow-emerald-500/20'
                  : isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
              }`}
              title={`Repeat: ${repeatMode.toUpperCase()}`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
