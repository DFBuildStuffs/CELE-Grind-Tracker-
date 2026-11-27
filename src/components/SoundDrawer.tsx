import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Volume2,
  VolumeX,
  X,
  Radio,
  Headphones,
  CloudRain,
  Coffee,
  Clock,
  Sparkles,
  Zap,
  Moon,
  Bell,
  ArrowRight,
  Power,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AmbientSoundType } from '../types';
import { isLightTheme } from '../themes/themeConfig';

const AMBIENT_TRACKS: Array<{
  id: AmbientSoundType;
  label: string;
  category: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'brown-noise',
    label: 'Brown Noise',
    category: 'Deep Flow',
    icon: <Radio className="w-4 h-4 text-amber-500" />,
  },
  {
    id: 'binaural-alpha',
    label: 'Binaural Alpha',
    category: '10.5 Hz Brainwaves',
    icon: <Headphones className="w-4 h-4 text-orange-500" />,
  },
  {
    id: 'soft-rain',
    label: 'Gentle Rain',
    category: 'Nature',
    icon: <CloudRain className="w-4 h-4 text-sky-400" />,
  },
  {
    id: 'white-noise',
    label: 'White Noise',
    category: 'Masking',
    icon: <Sparkles className="w-4 h-4 text-yellow-400" />,
  },
  {
    id: 'library-cafe',
    label: 'Library Cafe',
    category: 'Atmosphere',
    icon: <Coffee className="w-4 h-4 text-orange-400" />,
  },
  {
    id: 'clock-tick',
    label: 'Metronome',
    category: '60 BPM Pacing',
    icon: <Clock className="w-4 h-4 text-amber-500" />,
  },
];

const formatSleepClock = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const SoundDrawer: React.FC = () => {
  const {
    isSoundDrawerOpen,
    setIsSoundDrawerOpen,
    activeThemeId,
    playingSounds,
    soundVolumes,
    toggleSound,
    setTrackVolume,
    setMasterVolume,
    stopAllSounds,
    isRadioPlaying,
    isAmbientShuffle,
    tubeWarmthEnabled,
    soundSettings,
    updateSoundSettings,
    autoSwitchSoundProfile,
    setAutoSwitchSoundProfile,
    activeAmbientProfile,
    applyAmbientProfile,
    radioSleepMinutes,
    radioSleepRemainingSeconds,
    setRadioSleepTimer,
    setView,
    showToast,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);

  useEffect(() => {
    if (!isSoundDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSoundDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSoundDrawerOpen, setIsSoundDrawerOpen]);

  if (!isSoundDrawerOpen || typeof document === 'undefined') {
    return null;
  }

  const activeTracksCount = Object.values(playingSounds).filter(Boolean).length;
  const anyAudioPlaying =
    activeTracksCount > 0 || isRadioPlaying || isAmbientShuffle || tubeWarmthEnabled;

  const dividerClass = isLight ? 'border-[#ded7c8]' : 'border-zinc-800/80';
  const mutedTextClass = isLight ? 'text-[#6e6558]' : 'text-zinc-400';

  return createPortal(
    <div
      style={{ zIndex: 100001 }}
      className="fixed inset-0 bg-black/75 backdrop-blur-sm flex justify-end animate-overlay-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Sound Controls Drawer"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={() => setIsSoundDrawerOpen(false)}
      />

      {/* Slide-Over Right Drawer Panel */}
      <aside
        className={`relative w-full max-w-md h-full flex flex-col shadow-2xl border-l overflow-y-auto overscroll-contain animate-drawer-panel-right ${
          isLight
            ? 'bg-[#f7f4ed] border-[#ded7c8] text-[#28231d]'
            : 'bg-[#0e0e12] border-zinc-800 text-zinc-100'
        }`}
      >
        {/* Header */}
        <div
          className={`p-4 sm:p-5 border-b flex items-center justify-between gap-3 sticky top-0 z-10 backdrop-blur-md ${
            isLight
              ? 'bg-[#f5f0e6]/95 border-[#ded7c8]'
              : 'bg-zinc-950/90 border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                soundSettings.isMuted
                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-400'
                  : anyAudioPlaying
                  ? 'bg-amber-500/20 border-amber-500/45 text-amber-500'
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-amber-700'
                  : 'bg-zinc-900 border-zinc-800 text-amber-400'
              }`}
            >
              {soundSettings.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm sm:text-base tracking-tight truncate">
                Sound &amp; Audio Mixer
              </h2>
              <p className={`text-[11px] font-mono tabular-nums truncate ${mutedTextClass}`}>
                {soundSettings.isMuted
                  ? 'Muted'
                  : activeTracksCount > 0
                  ? `${activeTracksCount} ambient track${activeTracksCount > 1 ? 's' : ''} active`
                  : isRadioPlaying
                  ? 'Radio stream playing'
                  : 'Ready'}
                {' · '}
                {Math.round(soundSettings.masterVolume * 100)}% vol
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsSoundDrawerOpen(false)}
            className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
              isLight
                ? 'text-[#6e6558] hover:text-[#28231d] hover:bg-[#eee8dc]'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
            aria-label="Close Sound Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 divide-y divide-zinc-800/30">
          {/* Section 1: Master Output & Mute */}
          <div className={`p-4 sm:p-5 space-y-3.5 border-b ${dividerClass}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs font-mono font-bold ${mutedTextClass}`}>
                Master Volume
              </span>
              <span className="text-sm font-mono font-black tabular-nums text-amber-500">
                {Math.round(soundSettings.masterVolume * 100)}%
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={soundSettings.masterVolume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                updateSoundSettings({ masterVolume: v, isMuted: v === 0 });
                setMasterVolume(v);
              }}
              aria-label="Master Volume"
              className={`w-full accent-amber-500 cursor-pointer h-2 rounded-lg ${
                isLight ? 'bg-[#ded7c8]' : 'bg-zinc-800'
              }`}
            />

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !soundSettings.isMuted;
                  updateSoundSettings({ isMuted: nextMuted });
                  showToast(nextMuted ? 'Audio muted' : 'Audio unmuted');
                }}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-mono font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  soundSettings.isMuted
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-500'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-amber-500/50'
                }`}
              >
                {soundSettings.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-500" />}
                <span>{soundSettings.isMuted ? 'Unmute Audio' : 'Mute Audio'}</span>
              </button>

              <button
                type="button"
                disabled={!anyAudioPlaying}
                onClick={() => stopAllSounds()}
                className={`py-2 px-3.5 rounded-xl border text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-rose-600 hover:bg-rose-50'
                    : 'bg-zinc-900 border-zinc-800 text-rose-400 hover:bg-rose-950/40'
                }`}
                title="Stop all ambient sounds and radio playback"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Stop All</span>
              </button>
            </div>
          </div>

          {/* Section 2: Timer-Synced Focus vs Relax Profiles */}
          <div className={`p-4 sm:p-5 space-y-3 border-b ${dividerClass}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-mono font-extrabold">Study &amp; Break Audio Profiles</h3>
                <p className={`text-[11px] ${mutedTextClass}`}>
                  Auto-switch between Focus and Relax mixes on breaks
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoSwitchSoundProfile}
                onClick={() => setAutoSwitchSoundProfile(!autoSwitchSoundProfile)}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-mono font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  autoSwitchSoundProfile
                    ? 'bg-amber-500 text-black border-amber-400'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                Auto: {autoSwitchSoundProfile ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <button
                type="button"
                onClick={() => applyAmbientProfile('focus')}
                className={`py-2.5 px-3 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  activeAmbientProfile === 'focus'
                    ? 'bg-amber-500/20 border-amber-500 text-amber-500'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-500'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Focus Mix</span>
              </button>

              <button
                type="button"
                onClick={() => applyAmbientProfile('relax')}
                className={`py-2.5 px-3 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  activeAmbientProfile === 'relax'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-emerald-500'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>Relax Mix</span>
              </button>
            </div>
          </div>

          {/* Section 3: Ambient Soundscapes */}
          <div className={`p-4 sm:p-5 space-y-2.5 border-b ${dividerClass}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-extrabold">Ambient Soundscapes</h3>
              <span className={`text-[11px] font-mono tabular-nums ${mutedTextClass}`}>
                {activeTracksCount} / {AMBIENT_TRACKS.length} on
              </span>
            </div>

            <div className="space-y-2">
              {AMBIENT_TRACKS.map((track) => {
                const isPlaying = Boolean(playingSounds[track.id]);
                const trackVol = Math.round((soundVolumes[track.id] ?? 0.5) * 100);

                return (
                  <div
                    key={track.id}
                    className={`p-2.5 rounded-xl border transition-colors ${
                      isPlaying
                        ? isLight
                          ? 'bg-amber-50/90 border-amber-400'
                          : 'bg-amber-500/10 border-amber-500/45'
                        : isLight
                        ? 'bg-white border-[#ded7c8]'
                        : 'bg-zinc-900/75 border-zinc-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSound(track.id)}
                      className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isPlaying
                              ? 'bg-amber-500/20 border-amber-500/40'
                              : isLight
                              ? 'bg-[#f5f0e6] border-[#ded7c8]'
                              : 'bg-zinc-950 border-zinc-800'
                          }`}
                        >
                          {track.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{track.label}</div>
                          <div className={`text-[10px] font-mono truncate ${mutedTextClass}`}>
                            {track.category}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-mono font-extrabold px-2 py-1 rounded-lg border whitespace-nowrap shrink-0 ${
                          isPlaying
                            ? 'bg-amber-500 text-black border-amber-400'
                            : isLight
                            ? 'bg-[#f5f0e6] text-[#6e6558] border-[#ded7c8]'
                            : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                        }`}
                      >
                        {isPlaying ? `ON · ${trackVol}%` : 'OFF'}
                      </span>
                    </button>

                    {isPlaying && (
                      <div className="mt-2 pt-2 border-t border-amber-500/20 flex items-center gap-2.5">
                        <span className={`text-[10px] font-mono shrink-0 ${mutedTextClass}`}>Vol</span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={soundVolumes[track.id] ?? 0.5}
                          onChange={(e) => setTrackVolume(track.id, parseFloat(e.target.value))}
                          aria-label={`${track.label} volume`}
                          className="w-full accent-amber-500 cursor-pointer h-1.5 rounded-lg bg-zinc-800"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 4: Sleep Timer & UI Sound Effects */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                <Moon className={`w-3.5 h-3.5 ${radioSleepMinutes ? 'text-amber-500' : mutedTextClass}`} />
                <span>Sleep Timer</span>
              </div>
              {radioSleepMinutes && radioSleepRemainingSeconds > 0 && (
                <span className="text-xs font-mono font-black text-amber-500 tabular-nums">
                  {formatSleepClock(radioSleepRemainingSeconds)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
              {([null, 15, 30, 60] as Array<number | null>).map((mins) => {
                const selected = radioSleepMinutes === mins;
                return (
                  <button
                    key={mins === null ? 'off' : mins}
                    type="button"
                    onClick={() => setRadioSleepTimer(mins)}
                    className={`py-2 rounded-xl border font-bold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-amber-500 text-black border-amber-400'
                        : isLight
                        ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:border-amber-500'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {mins === null ? 'Off' : `${mins}m`}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                const nextEnabled = !soundSettings.soundEffectsEnabled;
                updateSoundSettings({ soundEffectsEnabled: nextEnabled });
                showToast(nextEnabled ? 'UI chimes enabled' : 'UI chimes disabled');
              }}
              className={`w-full p-3 rounded-xl border text-left text-xs font-mono flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                soundSettings.soundEffectsEnabled
                  ? isLight
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                    : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400 font-bold'
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 shrink-0" />
                <span>UI Chimes &amp; Alerts</span>
              </span>
              <span className="text-[10px] font-black uppercase">
                {soundSettings.soundEffectsEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Sticky Footer: Full Grind Radio Navigation */}
        <div
          className={`p-4 border-t sticky bottom-0 backdrop-blur-md ${
            isLight
              ? 'bg-[#f5f0e6]/95 border-[#ded7c8]'
              : 'bg-zinc-950/95 border-zinc-800'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setView('sounds');
              setIsSoundDrawerOpen(false);
            }}
            className={`w-full py-2.5 px-4 rounded-xl text-black font-mono font-extrabold text-xs inline-flex items-center justify-center gap-2 cursor-pointer shadow-md ${
              isLight
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Open Full Grind Radio Mixer</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
};
