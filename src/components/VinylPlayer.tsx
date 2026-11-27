import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Disc,
  Radio,
  ExternalLink,
} from 'lucide-react';
import { StudyPlaylist } from './PlaylistsSection';

interface VinylPlayerProps {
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

export const VinylPlayer: React.FC<VinylPlayerProps> = ({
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
  const [rpm, setRpm] = useState<'33' | '45'>('33');

  if (!currentTrack) return null;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-6 shadow-2xl relative overflow-hidden max-w-full min-w-0 transition-all select-none ${
        isLight
          ? 'bg-gradient-to-br from-[#f8f5ee] via-[#efe9dc] to-[#e4dccb] border-[#d8cfbe] text-[#28231d]'
          : 'bg-gradient-to-br from-zinc-950 via-[#141418] to-zinc-950 border-zinc-800 text-white'
      }`}
    >
      {/* Wood / Brushed Metal Edge Trim */}
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-700 via-amber-500 to-amber-700 opacity-70" />

      {/* Top Header: Turntable Brand & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-zinc-800/40">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
          <span className="text-[10px] font-mono font-black tracking-widest uppercase text-amber-500">
            HI-FI TURNTABLE &bull; CELE AUDIO LAB
          </span>
        </div>

        {/* RPM Speed Selector */}
        <div className="flex items-center space-x-1.5 bg-black/30 p-1 rounded-lg border border-zinc-800/60">
          <button
            type="button"
            onClick={() => setRpm('33')}
            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
              rpm === '33'
                ? 'bg-amber-500 text-black shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            33 ⅓
          </button>
          <button
            type="button"
            onClick={() => setRpm('45')}
            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
              rpm === '45'
                ? 'bg-amber-500 text-black shadow-sm'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            45
          </button>
        </div>
      </div>

      {/* Main Turntable Stage: Vinyl Platter + Mechanical Tonearm */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6 my-2">
        {/* Left/Center: Spinning Grooved Vinyl Disc */}
        <div className="relative flex items-center justify-center p-2 sm:p-3 max-w-full">
          {/* Turntable Platter Rim with Strobe Ticks */}
          <div
            className={`w-52 h-52 sm:w-64 sm:h-64 max-w-full aspect-square rounded-full border-4 flex items-center justify-center shadow-2xl relative ${
              isLight
                ? 'bg-[#ded7c8] border-[#c5bba7]'
                : 'bg-zinc-900 border-zinc-700/80 shadow-black/80'
            }`}
          >
            {/* Platter Strobe Ring Dots */}
            <div className="absolute inset-1 rounded-full border border-dashed border-zinc-600/40 pointer-events-none" />

            {/* The Grooved Black Vinyl Record */}
            <div
              className={`w-[92%] h-[92%] rounded-full bg-[#111113] relative shadow-inner flex items-center justify-center transition-all ${
                isPlaying ? 'shadow-[0_0_25px_rgba(0,0,0,0.9)]' : ''
              }`}
              style={{
                animation: isPlaying
                  ? `spin ${rpm === '45' ? '2.2s' : '3.6s'} linear infinite`
                  : 'none',
              }}
            >
              {/* Radial Grooves Reflection Sheen */}
              <div
                className="absolute inset-0 rounded-full pointer-events-none opacity-40"
                style={{
                  background:
                    'conic-gradient(from 0deg, rgba(255,255,255,0.12) 0deg, transparent 50deg, rgba(255,255,255,0.12) 90deg, transparent 140deg, rgba(255,255,255,0.12) 180deg, transparent 230deg, rgba(255,255,255,0.12) 270deg, transparent 320deg, rgba(255,255,255,0.12) 360deg)',
                }}
              />

              {/* Concentric Vinyl Micro-Groove Circles */}
              <div className="absolute inset-3 rounded-full border border-zinc-800/80 pointer-events-none" />
              <div className="absolute inset-6 rounded-full border border-zinc-800/60 pointer-events-none" />
              <div className="absolute inset-9 rounded-full border border-zinc-800/80 pointer-events-none" />
              <div className="absolute inset-12 rounded-full border border-zinc-800/60 pointer-events-none" />
              <div className="absolute inset-16 rounded-full border border-zinc-800/80 pointer-events-none" />

              {/* Center Vinyl Paper Label */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-amber-500 via-orange-500 to-yellow-600 border-2 border-amber-300 shadow-md flex flex-col items-center justify-center text-center p-1.5 relative z-10 select-none overflow-hidden">
                <span className="text-[7px] font-mono font-black text-black tracking-widest uppercase">
                  CELE VINYL
                </span>
                <span className="text-[8px] font-bold text-black line-clamp-1 leading-tight px-1 mt-0.5">
                  {currentTrack.title}
                </span>
                <span className="text-[6.5px] font-mono text-zinc-900 uppercase">
                  {currentTrack.category}
                </span>

                {/* Spindle Center Hole */}
                <div className="w-3.5 h-3.5 rounded-full bg-[#111113] border border-amber-300 shadow-inner mt-0.5" />
              </div>
            </div>
          </div>

          {/* Strobe Light Beam Reflection in the corner */}
          <div className="absolute -bottom-1 -left-1 w-10 h-10 bg-amber-500/20 rounded-full blur-md pointer-events-none" />
        </div>

        {/* Right Stage: Tonearm Mechanism & Track Info Display */}
        <div className="flex-1 w-full min-w-0 max-w-sm space-y-4">
          {/* Tonearm Visual Indicator */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between ${
              isLight ? 'bg-white/80 border-zinc-200' : 'bg-black/40 border-zinc-800'
            }`}
          >
            <div className="flex items-center space-x-3">
              {/* Tonearm Stylus Needle State */}
              <div className="relative w-10 h-10 flex items-center justify-center">
                <div
                  className={`w-7 h-1 bg-gradient-to-r from-zinc-500 to-amber-400 rounded-full origin-left transition-transform duration-700 shadow-md ${
                    isPlaying ? 'rotate-[25deg]' : 'rotate-0'
                  }`}
                />
                <div className="absolute left-0 w-3 h-3 rounded-full bg-zinc-600 border border-zinc-400 shadow-sm" />
                <div
                  className={`absolute right-1 w-2 h-2 rounded-sm bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.9)] transition-opacity ${
                    isPlaying ? 'opacity-100' : 'opacity-40'
                  }`}
                />
              </div>

              <div>
                <span className="text-[10px] font-mono text-zinc-400 block uppercase">
                  TONEARM STATUS
                </span>
                <span className="text-xs font-mono font-bold text-amber-500">
                  {isPlaying ? 'Stylus Engaged &bull; Tracking Grooves' : 'Stylus Lifted &bull; Armrest Parked'}
                </span>
              </div>
            </div>

            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 border border-amber-500/30 uppercase font-bold">
              {rpm} RPM
            </span>
          </div>

          {/* Current Song Display Card */}
          <div
            className={`p-3.5 rounded-xl border space-y-1 ${
              isLight ? 'bg-white/90 border-zinc-200' : 'bg-zinc-900/90 border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono font-black uppercase text-amber-500 tracking-wider">
                CURRENT GROOVE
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

          {/* Mechanical Controls Bar: Shuffle, Prev, Play/Pause, Next, Repeat */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 max-w-full">
            {/* Shuffle Toggle */}
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                isShuffle
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
                  : isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-600 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border-zinc-800'
              }`}
              title={`Shuffle: ${isShuffle ? 'ON' : 'OFF'}`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            {/* Previous Track */}
            <button
              type="button"
              onClick={onPrev}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800'
              }`}
              title="Previous Song"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            {/* Play / Pause Knob */}
            <button
              type="button"
              onClick={onTogglePlay}
              className="w-12 h-12 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black shadow-lg shadow-amber-500/30 flex items-center justify-center transition-all cursor-pointer active:scale-90"
              title={isPlaying ? 'Pause Vinyl' : 'Drop Needle / Play'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current ml-0.5" />
              )}
            </button>

            {/* Next Track */}
            <button
              type="button"
              onClick={onNext}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                isLight
                  ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border-zinc-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border-zinc-800'
              }`}
              title="Next Song"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Repeat Mode Toggle: Off -> All -> One */}
            <button
              type="button"
              onClick={onToggleRepeat}
              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                repeatMode !== 'off'
                  ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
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
