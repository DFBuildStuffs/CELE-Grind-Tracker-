import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { AmbientSoundType } from '../types';
import { PlaylistsSection } from './PlaylistsSection';
import { Vintage1920RadioPlayer } from './Vintage1920RadioPlayer';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  CloudRain,
  Coffee,
  Clock,
  Radio,
  Sparkles,
  Headphones,
  Music,
  Moon,
  Zap,
  Shuffle,
  SkipForward,
  Check,
  RotateCcw,
  BookmarkCheck,
} from 'lucide-react';

interface SoundOption {
  id: AmbientSoundType;
  title: string;
  category: string;
  icon: React.ReactNode;
}

const formatSleepCountdown = (totalSeconds: number) => {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const AmbientSoundsView: React.FC = () => {
  const {
    playingSounds,
    soundVolumes,
    masterVolume,
    toggleSound,
    setTrackVolume,
    setMasterVolume,
    stopAllSounds,
    isRadioPlaying,
    isAmbientShuffle,
    ambientShuffleIntervalSec,
    setAmbientShuffleIntervalSec,
    toggleAmbientShuffle,
    cycleNextAmbientStation,
    activeAmbientStation,
    tubeWarmthEnabled,
    radioSleepMinutes,
    radioSleepRemainingSeconds,
    setRadioSleepTimer,
    applyAudioScene,
    autoSwitchSoundProfile,
    setAutoSwitchSoundProfile,
    activeAmbientProfile,
    ambientProfiles,
    applyAmbientProfile,
    saveCurrentMixAsProfile,
    resetAmbientProfilesToDefault,
    currentSession,
    userProfile,
  } = useApp();

  const isLight = userProfile?.theme === 'light';
  const [activeTab, setActiveTab] = useState<'playlists' | 'ambient'>('playlists');

  const sounds: SoundOption[] = [
    {
      id: 'brown-noise',
      title: 'Brown Noise',
      category: 'Deep Flow',
      icon: <Radio className="w-4 h-4 text-amber-500" />,
    },
    {
      id: 'binaural-alpha',
      title: 'Binaural Alpha (10.5 Hz)',
      category: 'Brainwaves',
      icon: <Headphones className="w-4 h-4 text-orange-500" />,
    },
    {
      id: 'soft-rain',
      title: 'Gentle Rain',
      category: 'Nature',
      icon: <CloudRain className="w-4 h-4 text-amber-400" />,
    },
    {
      id: 'white-noise',
      title: 'White Noise',
      category: 'Masking',
      icon: <Sparkles className="w-4 h-4 text-yellow-400" />,
    },
    {
      id: 'library-cafe',
      title: 'Library Cafe',
      category: 'Atmosphere',
      icon: <Coffee className="w-4 h-4 text-orange-400" />,
    },
    {
      id: 'clock-tick',
      title: 'Metronome (60 BPM)',
      category: 'Pacing Drill',
      icon: <Clock className="w-4 h-4 text-amber-500" />,
    },
  ];

  const anyPlaying =
    Object.values(playingSounds).some(Boolean) || isRadioPlaying || tubeWarmthEnabled || isAmbientShuffle;

  const anyAmbientPlaying = Object.values(playingSounds).some(Boolean);

  const getProfileSoundLabels = (mode: 'focus' | 'relax') => {
    const profile = ambientProfiles[mode];
    return sounds
      .filter((s) => profile[s.id]?.enabled)
      .map((s) => s.title);
  };

  const focusSoundLabels = getProfileSoundLabels('focus');
  const relaxSoundLabels = getProfileSoundLabels('relax');

  const isTimerRunningStudy = currentSession.isActive && currentSession.type === 'study';
  const timerPhaseIsBreak = isTimerRunningStudy && currentSession.phase === 'break';

  const audioScenes: Array<{
    id: 'rainy-1920s' | 'deep-psad' | 'midnight-cafe' | 'board-pacing';
    label: string;
    detail: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'rainy-1920s',
      label: 'Rainy 1920s Study',
      detail: '680 KC + Rain + Tube',
      icon: <Radio className="w-3 h-3 text-amber-500" />,
    },
    {
      id: 'deep-psad',
      label: 'Deep PSAD Focus',
      detail: 'Brown + Alpha 10.5Hz',
      icon: <Zap className="w-3 h-3 text-orange-500" />,
    },
    {
      id: 'midnight-cafe',
      label: 'Midnight Library',
      detail: 'Cafe + Gentle Rain',
      icon: <Coffee className="w-3 h-3 text-amber-400" />,
    },
    {
      id: 'board-pacing',
      label: 'Board Pacing Drill',
      detail: '60 BPM + White Noise',
      icon: <Clock className="w-3 h-3 text-emerald-500" />,
    },
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-300 min-w-0 max-w-full overflow-hidden">
      {/* Header Banner - Catchy & Minimalist */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border shadow-lg relative overflow-hidden ${
          isLight
            ? 'bg-gradient-to-r from-amber-50/80 via-white to-orange-50/60 border-amber-200'
            : 'bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800'
        }`}
      >
        <div className="absolute -top-10 -right-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-500 text-[10px] font-mono font-bold mb-1">
              <Radio className="w-3 h-3 animate-pulse" />
              <span>24/7 STUDY TUNES & AMBIENCE</span>
            </div>
            <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Grind Radio
            </h1>
          </div>

          {/* Master Volume & Mute All Controls */}
          <div
            className={`p-2.5 sm:p-3 rounded-xl border flex items-center space-x-3 w-full sm:w-auto min-w-0 max-w-full shadow-sm ${
              isLight ? 'bg-white border-zinc-200' : 'bg-zinc-950/90 border-zinc-800'
            }`}
          >
            <div className="space-y-0.5 flex-1 sm:flex-none min-w-0">
              <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                <span>MASTER VOL</span>
                <span className="text-amber-500 font-bold">{Math.round(masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={masterVolume}
                onChange={(e) => setMasterVolume(Number(e.target.value))}
                className="w-full sm:w-36 min-w-0 accent-amber-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
              />
            </div>

            <button
              onClick={stopAllSounds}
              disabled={!anyPlaying}
              className={`p-2 rounded-lg border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                isLight
                  ? 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:text-rose-500 hover:bg-zinc-200'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-rose-400 hover:bg-zinc-800'
              }`}
              title="Stop and Mute All Sounds"
            >
              {anyPlaying ? <VolumeX className="w-4 h-4 text-amber-500" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 1-Tap Audio Scenes + Sleep Timer Bar */}
        <div className="mt-3 pt-3 border-t border-zinc-800/30 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 relative z-10">
          {/* Quick Scene Mixes */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 shrink-0 mr-1">
              SCENES:
            </span>
            {audioScenes.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => applyAudioScene(scene.id)}
                className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono transition-all cursor-pointer shrink-0 active:scale-95 ${
                  isLight
                    ? 'bg-white border-zinc-200 hover:border-amber-400 text-zinc-800'
                    : 'bg-zinc-900/90 border-zinc-800 hover:border-amber-500/60 text-zinc-200 hover:text-white'
                }`}
                title={scene.detail}
              >
                {scene.icon}
                <span className="font-bold">{scene.label}</span>
              </button>
            ))}
          </div>

          {/* Sleep Timer */}
          <div className="flex flex-wrap items-center gap-1.5 max-w-full font-mono text-[10px]">
            <div className="flex items-center space-x-1 text-zinc-400 mr-0.5">
              <Moon className={`w-3.5 h-3.5 ${radioSleepMinutes ? 'text-amber-500' : ''}`} />
              <span className="font-bold uppercase">
                {radioSleepMinutes && radioSleepRemainingSeconds > 0
                  ? formatSleepCountdown(radioSleepRemainingSeconds)
                  : 'SLEEP:'}
              </span>
            </div>
            {([null, 15, 30, 60] as Array<number | null>).map((mins) => {
              const isSelected = radioSleepMinutes === mins;
              return (
                <button
                  key={mins === null ? 'off' : mins}
                  type="button"
                  onClick={() => setRadioSleepTimer(mins)}
                  className={`px-2 py-1 rounded-md border font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-500 text-black border-amber-400'
                      : isLight
                      ? 'bg-white border-zinc-200 text-zinc-600 hover:border-amber-400'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {mins === null ? 'Off' : `${mins}m`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="mt-3 pt-3 border-t border-zinc-800/40 flex flex-wrap items-center gap-2 max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('playlists')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'playlists'
                ? 'bg-amber-500 text-black shadow-sm'
                : isLight
                ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>Playlists</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ambient')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'ambient'
                ? 'bg-amber-500 text-black shadow-sm'
                : isLight
                ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Focus Sounds & 1920s Radio</span>
            {anyPlaying && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
            )}
          </button>
        </div>
      </div>

      {/* Timer-Synced Focus vs Relax Ambient Sound Profiles */}
      <div
        id="ambient-focus-relax-profiles"
        className={`p-4 sm:p-5 rounded-2xl border shadow-lg space-y-3.5 transition-colors ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8]'
            : 'bg-zinc-900/90 border-zinc-800'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <span className="text-xs font-mono font-black uppercase tracking-wider text-amber-500 flex items-center gap-1.5">
                <Headphones className="w-4 h-4 shrink-0" />
                <span>Timer-Synced Audio Profiles</span>
              </span>
              {autoSwitchSoundProfile ? (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/35">
                  {isTimerRunningStudy
                    ? timerPhaseIsBreak
                      ? 'SYNCED • BREAK → RELAX'
                      : 'SYNCED • STUDY → FOCUS'
                    : 'AUTO-SWITCH ARMED'}
                </span>
              ) : (
                <span
                  className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                    isLight
                      ? 'bg-stone-100 text-stone-600 border-stone-300'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800'
                  }`}
                >
                  MANUAL MODE
                </span>
              )}
            </div>
            <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
              Automatically switches between your <strong className="text-amber-500">Focus</strong> mix during study sessions and <strong className="text-emerald-400">Relax</strong> mix on breaks.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={resetAmbientProfilesToDefault}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-mono font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
              title="Reset Focus & Relax profiles to defaults"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Defaults</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={autoSwitchSoundProfile}
              onClick={() => setAutoSwitchSoundProfile(!autoSwitchSoundProfile)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-mono font-extrabold inline-flex items-center gap-2 cursor-pointer transition-all ${
                autoSwitchSoundProfile
                  ? isLight
                    ? 'bg-amber-500 hover:bg-amber-600 border-amber-600 text-black shadow-sm shadow-amber-500/20'
                    : 'bg-gradient-to-r from-amber-500 to-orange-500 border-amber-400 text-black shadow-md shadow-amber-500/20'
                  : isLight
                  ? 'bg-white border-stone-300 text-zinc-700 hover:border-amber-500'
                  : 'bg-zinc-950 border-zinc-700 text-zinc-300 hover:border-amber-500/60'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  autoSwitchSoundProfile ? 'bg-black animate-pulse' : 'bg-zinc-500'
                }`}
              />
              <span>Auto-Switch: {autoSwitchSoundProfile ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Focus vs Relax Profile Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* FOCUS PROFILE */}
          <div
            className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
              activeAmbientProfile === 'focus'
                ? isLight
                  ? 'bg-amber-50/90 border-amber-400 ring-1 ring-amber-400'
                  : 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/40'
                : isLight
                ? 'bg-[#f5f0e6] border-[#ded7c8]'
                : 'bg-zinc-950/90 border-zinc-800'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-500 flex items-center justify-center shrink-0">
                    <Zap className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className={`text-xs font-mono font-black uppercase ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                      Focus Profile
                    </div>
                    <div className="text-[10px] font-mono text-amber-500 font-bold">
                      During Study Sessions
                    </div>
                  </div>
                </div>
                {activeAmbientProfile === 'focus' && (
                  <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-amber-500 text-black flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>ACTIVE</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1 pt-0.5">
                {focusSoundLabels.length > 0 ? (
                  focusSoundLabels.map((title) => (
                    <span
                      key={title}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                        isLight
                          ? 'bg-white border-amber-200 text-amber-900'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {title}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] font-mono text-zinc-500 italic">No sounds selected</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('ambient');
                  applyAmbientProfile('focus');
                }}
                className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono font-extrabold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Play className="w-3 h-3 fill-black" />
                <span>Activate Focus</span>
              </button>
              <button
                type="button"
                disabled={!anyAmbientPlaying}
                onClick={() => saveCurrentMixAsProfile('focus')}
                className={`py-1.5 px-2.5 rounded-lg border font-mono font-bold text-[11px] inline-flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-500'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-amber-500'
                }`}
                title="Save currently playing ambient tracks & volumes into the Focus profile"
              >
                <BookmarkCheck className="w-3 h-3 text-amber-500" />
                <span>Save Mix</span>
              </button>
            </div>
          </div>

          {/* RELAX PROFILE */}
          <div
            className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
              activeAmbientProfile === 'relax'
                ? isLight
                  ? 'bg-emerald-50/90 border-emerald-400 ring-1 ring-emerald-400'
                  : 'bg-emerald-500/10 border-emerald-500/60 ring-1 ring-emerald-500/40'
                : isLight
                ? 'bg-[#f5f0e6] border-[#ded7c8]'
                : 'bg-zinc-950/90 border-zinc-800'
            }`}
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                    <Coffee className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className={`text-xs font-mono font-black uppercase ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                      Relax Profile
                    </div>
                    <div className="text-[10px] font-mono text-emerald-400 font-bold">
                      During Break Periods
                    </div>
                  </div>
                </div>
                {activeAmbientProfile === 'relax' && (
                  <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-emerald-500 text-black flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    <span>ACTIVE</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1 pt-0.5">
                {relaxSoundLabels.length > 0 ? (
                  relaxSoundLabels.map((title) => (
                    <span
                      key={title}
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                        isLight
                          ? 'bg-white border-emerald-200 text-emerald-900'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {title}
                    </span>
                  ))
                ) : (
                  <span className="text-[10px] font-mono text-zinc-500 italic">No sounds selected</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('ambient');
                  applyAmbientProfile('relax');
                }}
                className="flex-1 py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-extrabold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Play className="w-3 h-3 fill-black" />
                <span>Activate Relax</span>
              </button>
              <button
                type="button"
                disabled={!anyAmbientPlaying}
                onClick={() => saveCurrentMixAsProfile('relax')}
                className={`py-1.5 px-2.5 rounded-lg border font-mono font-bold text-[11px] inline-flex items-center gap-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-emerald-500'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:border-emerald-500'
                }`}
                title="Save currently playing ambient tracks & volumes into the Relax profile"
              >
                <BookmarkCheck className="w-3 h-3 text-emerald-400" />
                <span>Save Mix</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'playlists' ? (
        <PlaylistsSection isLight={isLight} />
      ) : (
        <div className="space-y-4">
          {/* Vintage 1920s Cathedral Radio Player Centerpiece */}
          <Vintage1920RadioPlayer isLight={isLight} />

          {/* Ambient Study Station Shuffle Controls */}
          <div
            className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 overflow-hidden max-w-full ${
              isAmbientShuffle
                ? isLight
                  ? 'bg-amber-50/90 border-amber-400'
                  : 'bg-amber-500/10 border-amber-500/50'
                : isLight
                ? 'bg-white border-zinc-200'
                : 'bg-zinc-900/80 border-zinc-800'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              <button
                type="button"
                onClick={toggleAmbientShuffle}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                  isAmbientShuffle
                    ? 'bg-amber-500 text-black shadow-sm'
                    : isLight
                    ? 'bg-zinc-100 hover:bg-zinc-200 text-zinc-700'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Ambient Shuffle: {isAmbientShuffle ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => cycleNextAmbientStation()}
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border font-mono text-[11px] font-bold transition-all cursor-pointer ${
                  isLight
                    ? 'bg-white border-zinc-200 hover:border-amber-400 text-zinc-700'
                    : 'bg-zinc-950 border-zinc-800 hover:border-amber-500/50 text-amber-400'
                }`}
                title="Jump to another random preset ambient study station"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Next Preset</span>
              </button>
            </div>

            <div className="flex items-center flex-wrap gap-1.5 font-mono text-[10px]">
              {isAmbientShuffle && activeAmbientStation && (
                <span className="text-amber-500 font-bold mr-2 truncate max-w-full sm:max-w-[160px]">
                  Now: {activeAmbientStation.title}
                </span>
              )}
              <span className="text-zinc-500 uppercase font-bold">Cycle:</span>
              {[
                { sec: 30, label: '30s' },
                { sec: 90, label: '90s' },
                { sec: 180, label: '3m' },
                { sec: 300, label: '5m' },
              ].map((opt) => (
                <button
                  key={opt.sec}
                  type="button"
                  onClick={() => setAmbientShuffleIntervalSec(opt.sec)}
                  className={`px-2 py-1 rounded-md border font-bold transition-all cursor-pointer ${
                    ambientShuffleIntervalSec === opt.sec
                      ? 'bg-amber-500 text-black border-amber-400'
                      : isLight
                      ? 'bg-zinc-50 border-zinc-200 text-zinc-600'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Individual Focus Sound Stations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3 min-w-0 max-w-full">
          {sounds.map((sound) => {
            const isPlaying = playingSounds[sound.id];
            const volume = soundVolumes[sound.id] ?? 0.5;

            return (
              <div
                key={sound.id}
                className={`p-3 rounded-xl border transition-all flex flex-col justify-between space-y-2.5 relative overflow-hidden min-w-0 max-w-full ${
                  isPlaying
                    ? isLight
                      ? 'bg-amber-50/90 border-amber-400 shadow-md ring-1 ring-amber-400'
                      : 'bg-amber-500/10 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/50'
                    : isLight
                    ? 'bg-white border-zinc-200 hover:border-zinc-300'
                    : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                {/* Active Pulse Glow */}
                {isPlaying && (
                  <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/15 rounded-full blur-xl pointer-events-none animate-pulse" />
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center space-x-2 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                        isLight ? 'bg-amber-50 border-amber-200' : 'bg-zinc-950 border-zinc-800'
                      }`}
                    >
                      {sound.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className={`font-bold text-xs truncate ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                        {sound.title}
                      </h3>
                      <span className="text-[9px] font-mono text-amber-500 uppercase font-semibold block truncate">
                        {sound.category}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleSound(sound.id)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer shadow-sm shrink-0 ${
                      isPlaying
                        ? 'bg-amber-500 text-black hover:bg-amber-400'
                        : isLight
                        ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
                    }`}
                    title={isPlaying ? 'Pause' : 'Play Sound'}
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
                  </button>
                </div>

                {/* Compact Volume Slider */}
                <div className={`pt-1.5 border-t ${isLight ? 'border-zinc-200/80' : 'border-zinc-800/80'}`}>
                  <div className="flex justify-between text-[10px] font-mono text-zinc-500 mb-0.5">
                    <span>VOL</span>
                    <span className="text-amber-500 font-bold">{Math.round(volume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={volume}
                    onChange={(e) => setTrackVolume(sound.id, Number(e.target.value))}
                    className="w-full accent-amber-500 h-1 bg-zinc-800 rounded cursor-pointer"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
};
