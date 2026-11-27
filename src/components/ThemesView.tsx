import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PersonalityThemeId } from '../types';
import {
  ORIGINAL_THEMES,
  PERSONALITY_THEMES,
  PersonalityThemeDefinition,
  RETRO_GAMING_THEMES,
  SOLO_LEVELING_THEMES,
  isLightTheme,
} from '../themes/themeConfig';
import { ThemeIcon, ThemeIconPackPreviewStrip } from './ThemeIconPack';
import { hapticEngine } from '../services/hapticEngine';
import {
  Palette,
  Volume2,
  VolumeX,
  Play,
  Square,
  Eye,
  Check,
  CheckCircle2,
  Sparkles,
  Sliders,
  RotateCcw,
  ShieldCheck,
  EyeOff,
  Swords,
  Moon,
  Vibrate,
  Zap,
  Layers,
  Gamepad2,
} from 'lucide-react';

export const ThemesView: React.FC = () => {
  const {
    userProfile,
    activeThemeId,
    previewTheme,
    setPreviewTheme,
    applyTheme,
    soundSettings,
    updateSoundSettings,
    playSoundEvent,
    previewSoundPack,
    previewSoundEvent,
    triggerHaptic,
    resetAppearanceAndSounds,
    currentSession,
    showToast,
  } = useApp();

  const [playingThemeId, setPlayingThemeId] = useState<PersonalityThemeId | null>(null);
  const [pulsingHapticId, setPulsingHapticId] = useState<PersonalityThemeId | null>(null);
  const isLight = isLightTheme(activeThemeId);
  const currentSavedTheme = userProfile.theme;

  const handlePreviewSounds = (themeId: PersonalityThemeId) => {
    if (playingThemeId === themeId) {
      setPlayingThemeId(null);
      return;
    }
    setPlayingThemeId(themeId);
    previewSoundPack(themeId, () => {
      setPlayingThemeId(null);
    });
  };

  const handleTestHaptics = (themeId: PersonalityThemeId) => {
    const res = hapticEngine.previewSignature(themeId);
    setPulsingHapticId(themeId);
    setTimeout(() => {
      setPulsingHapticId((curr) => (curr === themeId ? null : curr));
    }, 650);
    const themeDef = PERSONALITY_THEMES[themeId];
    if (!soundSettings.hapticsEnabled) {
      showToast(`Haptics are currently OFF — enable Haptics to feel "${themeDef.hapticPack.name}".`);
    } else if (!res.vibrated) {
      showToast(`${themeDef.hapticPack.name} (${res.feel}) — vibration hardware unavailable on this browser, pulse simulated.`);
    }
  };

  const handlePreviewTheme = (themeId: PersonalityThemeId) => {
    playSoundEvent('button_click');
    setPreviewTheme(themeId);
  };

  const handleCancelPreview = () => {
    playSoundEvent('button_click');
    setPreviewTheme(null);
  };

  const handleApplyTheme = (themeId: PersonalityThemeId) => {
    applyTheme(themeId);
  };

  const isUhdOn = soundSettings.uhdEffectsEnabled !== false;

  const renderThemeCard = (theme: PersonalityThemeDefinition) => {
    const isCurrentActive = currentSavedTheme === theme.id;
    const isCurrentlyPreviewed = previewTheme === theme.id;
    const isSoundPlaying = playingThemeId === theme.id;
    const p = theme.palette;
    const isSoloCard = theme.category === 'solo-leveling';
    const isRetroCard = theme.category === 'retro-gaming';
    const isPackCard = isSoloCard || isRetroCard;

    return (
      <div
        key={theme.id}
        className={`rounded-3xl border transition-all duration-300 flex flex-col justify-between overflow-hidden min-w-0 max-w-full relative shadow-lg ${
          isCurrentActive
            ? 'ring-2 ring-amber-500 border-amber-500/80 shadow-amber-500/10'
            : isCurrentlyPreviewed
            ? 'ring-2 ring-sky-500 border-sky-500/80'
            : isLight
            ? 'bg-[#ffffff] border-[#ded7c8] hover:border-amber-500/50 hover:shadow-xl'
            : 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700 hover:shadow-xl'
        }`}
      >
        {/* Card Header & Badges */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 shadow-sm"
                style={{
                  backgroundColor: p.surfaceSubtle,
                  borderColor: isPackCard ? p.accent : p.border,
                  color: p.accent,
                  boxShadow: isPackCard ? `0 0 12px ${p.accentGlow}` : undefined,
                }}
              >
                <ThemeIcon slot="home" themeId={theme.id} className="w-5 h-5" />
              </div>
              <h2 className="text-xl font-black tracking-tight font-mono truncate">
                {theme.name}
              </h2>
            </div>

            {isCurrentActive ? (
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-extrabold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>ACTIVE</span>
              </span>
            ) : isCurrentlyPreviewed ? (
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/30 text-[10px] font-mono font-extrabold shrink-0">
                <Eye className="w-3.5 h-3.5" />
                <span>PREVIEW</span>
              </span>
            ) : (
              <span className={`text-[10px] font-mono px-2 py-1 rounded-full border shrink-0 ${
                theme.mode === 'dark'
                  ? isLight
                    ? 'bg-[#eee8dc] border-[#ded7c8] text-[#4a4339]'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}>
                {isSoloCard
                  ? 'UHD HUD'
                  : isRetroCard
                  ? 'RETRO CRT'
                  : theme.mode === 'dark'
                  ? 'Dark Mode'
                  : 'Light Mode'}
              </span>
            )}
          </div>

          {/* Palette Swatches */}
          <div className="pt-2">
            <span className="text-[10px] font-mono uppercase font-bold text-zinc-500 block mb-1.5">
              Color Palette
            </span>
            <div className="flex items-center space-x-2">
              {[
                { name: 'Background', color: p.background },
                { name: 'Surface', color: p.surface },
                { name: 'Accent', color: p.accent },
                { name: 'Primary', color: p.primary },
                { name: 'Secondary', color: p.secondary },
              ].map((swatch) => (
                <div
                  key={swatch.name}
                  className="w-7 h-7 rounded-full border border-black/20 shadow-xs relative group cursor-help transition-transform hover:scale-110"
                  style={{ backgroundColor: swatch.color }}
                  title={`${swatch.name}: ${swatch.color}`}
                />
              ))}
            </div>
          </div>

          {/* Miniature UI Mockup */}
          <div className="pt-2">
            <span className="text-[10px] font-mono uppercase font-bold text-zinc-500 block mb-1.5">
              Interface Preview
            </span>
            <div
              className="p-3 rounded-2xl border text-xs font-mono space-y-2 select-none shadow-inner transition-colors relative overflow-hidden"
              style={{
                backgroundColor: p.background,
                borderColor: isPackCard ? p.accent : p.border,
                color: p.textPrimary,
                boxShadow: isPackCard ? `0 0 18px ${p.accentGlow}` : undefined,
              }}
            >
              {/* Mini Header */}
              <div
                className="p-2 rounded-xl flex items-center justify-between border"
                style={{
                  backgroundColor: p.surface,
                  borderColor: p.borderSubtle,
                }}
              >
                <div className="flex items-center space-x-1.5">
                  <div
                    className="w-4 h-4 rounded-md flex items-center justify-center text-[9px] font-bold"
                    style={{ backgroundColor: p.accent, color: '#000000' }}
                  >
                    CE
                  </div>
                  <span className="text-[10px] font-bold truncate">
                    {isPackCard ? `[ ${theme.badge} ] CELE Tracker` : 'CELE Grind Tracker'}
                  </span>
                </div>
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: p.accent }}
                />
              </div>

              {/* Mini Session & Scantron Simulation */}
              <div
                className="p-2.5 rounded-xl border flex items-center justify-between"
                style={{
                  backgroundColor: p.surfaceSubtle,
                  borderColor: p.border,
                }}
              >
                <div className="space-y-0.5">
                  <span className="text-[9px] uppercase tracking-wider font-extrabold block" style={{ color: p.accent }}>
                    PSAD &bull; 01:45:00
                  </span>
                  <span className="text-[9px]" style={{ color: p.textSecondary }}>
                    Item #1 Scantron
                  </span>
                </div>

                {/* Mini Scantron Dots */}
                <div className="flex items-center space-x-1">
                  {['A', 'B', 'C', 'D'].map((letter, idx) => (
                    <div
                      key={letter}
                      className={`w-4 h-4 rounded-full text-[8px] font-extrabold flex items-center justify-center ${
                        idx === 1 ? 'shadow-sm' : ''
                      }`}
                      style={{
                        backgroundColor: idx === 1 ? p.accent : p.surface,
                        color: idx === 1 ? '#000000' : p.textSecondary,
                        border: `1px solid ${p.border}`,
                      }}
                    >
                      {letter}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Icon Pack Showcase */}
          <div className="pt-1 space-y-1.5">
            <span className="text-[10px] font-mono uppercase font-bold text-zinc-500 flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-amber-500" />
              <span>Custom Icon Pack</span>
            </span>
            <ThemeIconPackPreviewStrip themeId={theme.id} />
          </div>

          {/* Sound Pack Audition */}
          <div
            className={`p-3 rounded-2xl border space-y-2.5 font-mono text-xs ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[11px] flex items-center space-x-1.5 text-amber-500 truncate">
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{theme.soundPack.name}</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { event: 'button_click', label: 'Tap' },
                  { event: 'timer_start', label: 'Start' },
                  { event: 'task_complete', label: 'Victory' },
                ] as const
              ).map((cue) => (
                <button
                  key={cue.event}
                  type="button"
                  onClick={() => previewSoundEvent(theme.id, cue.event)}
                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
                    isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-600 hover:text-amber-800'
                      : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:border-amber-500/60 hover:text-amber-400'
                  }`}
                >
                  <Zap className="w-2.5 h-2.5 text-amber-500" />
                  <span>{cue.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Haptic Signature Box */}
          <div
            className={`p-3 rounded-2xl border font-mono text-xs transition-all flex items-center justify-between gap-3 ${
              pulsingHapticId === theme.id ? 'ring-2 ring-amber-500/70 scale-[1.01]' : ''
            } ${isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'}`}
          >
            <div className="min-w-0 space-y-1.5">
              <span className="font-extrabold text-[11px] flex items-center space-x-1.5 text-amber-500 truncate">
                <Vibrate className={`w-3.5 h-3.5 shrink-0 ${pulsingHapticId === theme.id ? 'animate-bounce' : ''}`} />
                <span className="truncate">{theme.hapticPack.name}</span>
              </span>
              <div className="flex items-end gap-1 h-3.5" aria-hidden="true">
                {theme.hapticPack.signaturePattern.map((ms, idx) => {
                  const isPause = idx % 2 === 1;
                  return (
                    <span
                      key={`${theme.id}-hp-${idx}`}
                      className={`rounded-full transition-all ${isPause ? 'w-1 bg-transparent' : 'w-1.5'}`}
                      style={{
                        height: isPause ? '4px' : `${Math.max(5, Math.min(14, Math.round(ms / 3)))}px`,
                        backgroundColor: isPause ? 'transparent' : p.accent,
                        opacity: pulsingHapticId === theme.id ? 1 : 0.78,
                      }}
                    />
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleTestHaptics(theme.id)}
              className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold transition-all cursor-pointer active:scale-95 shrink-0 ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-amber-800 hover:bg-amber-50'
                  : 'bg-zinc-900 border-zinc-700 text-amber-400 hover:border-amber-500/50'
              }`}
            >
              Test Pulse
            </button>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div
          className={`p-4 border-t flex flex-col sm:flex-row items-center gap-2 font-mono text-xs ${
            isLight ? 'border-[#ded7c8] bg-[#fdfbf7]' : 'border-zinc-800 bg-zinc-950/40'
          }`}
        >
          {/* Preview Sound Button */}
          <button
            type="button"
            onClick={() => handlePreviewSounds(theme.id)}
            className={`w-full sm:w-auto py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
              isSoundPlaying
                ? 'bg-amber-500 text-black border-amber-400'
                : isLight
                ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-[#ede7db]'
                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
            title={`Preview ${theme.soundPack.name} audio signature`}
          >
            {isSoundPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isSoundPlaying ? 'Stop' : 'Preview Sounds'}</span>
          </button>

          {/* Preview Theme Button */}
          <button
            type="button"
            onClick={() => handlePreviewTheme(theme.id)}
            className={`w-full sm:flex-1 py-2.5 px-3 rounded-xl border font-bold flex items-center justify-center space-x-1.5 transition-all cursor-pointer ${
              isCurrentlyPreviewed
                ? 'bg-sky-500/20 border-sky-400 text-sky-400'
                : isLight
                ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-[#ede7db]'
                : 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{isCurrentlyPreviewed ? 'Previewing' : 'Preview'}</span>
          </button>

          {/* Apply Theme Button */}
          <button
            type="button"
            onClick={() => handleApplyTheme(theme.id)}
            disabled={isCurrentActive}
            className={`w-full sm:flex-1 py-2.5 px-3 rounded-xl font-extrabold flex items-center justify-center space-x-1.5 transition-all shadow-md cursor-pointer ${
              isCurrentActive
                ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 cursor-default'
                : isLight
                ? 'bg-amber-500 hover:bg-amber-600 text-black active:scale-95'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black shadow-amber-500/20 active:scale-95'
            }`}
          >
            {isCurrentActive ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                <span>Active</span>
              </>
            ) : (
              <span>Apply</span>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16 min-w-0 max-w-full overflow-x-clip">
      {/* Top Banner & Header */}
      <div
        className={`p-5 sm:p-8 rounded-3xl border shadow-xl relative overflow-hidden max-w-full min-w-0 transition-all duration-300 ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-zinc-900/95 border-zinc-800 text-white'
        }`}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8] text-amber-600' : 'bg-zinc-950 border-zinc-800 text-amber-500'
            }`}>
              <Palette className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Theme Studio &amp; Sound Packs
            </h1>
          </div>

          {/* Quick Sound, Haptics & UHD Settings Summary */}
          <div
            className={`p-3.5 sm:p-4 rounded-2xl border flex flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto min-w-0 max-w-full ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950/80 border-zinc-800'
            }`}
          >
            <div className="flex items-center space-x-2 self-start sm:self-auto font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  playSoundEvent('button_click');
                  updateSoundSettings({ soundEffectsEnabled: !soundSettings.soundEffectsEnabled });
                }}
                className={`p-2 rounded-xl border flex items-center space-x-1.5 transition-all cursor-pointer ${
                  soundSettings.soundEffectsEnabled && !soundSettings.isMuted
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : isLight
                    ? 'bg-zinc-100 border-zinc-300 text-zinc-500'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                }`}
                title="Toggle Sound Effects"
              >
                {soundSettings.soundEffectsEnabled && !soundSettings.isMuted ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
                <span className="font-bold">
                  {soundSettings.soundEffectsEnabled && !soundSettings.isMuted ? 'Audio On' : 'Audio Muted'}
                </span>
              </button>
            </div>

            {/* Haptics Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = soundSettings.hapticsEnabled === false;
                updateSoundSettings({ hapticsEnabled: next });
                if (next) hapticEngine.play(activeThemeId, 'toggle');
              }}
              className={`p-2 rounded-xl border flex items-center space-x-1.5 text-xs font-mono transition-all cursor-pointer ${
                soundSettings.hapticsEnabled !== false
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 font-bold'
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-[#6e6558]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-500'
              }`}
              title="Toggle theme-calibrated tactile haptic vibration on taps and completions"
            >
              <Vibrate className="w-3.5 h-3.5" />
              <span>Haptics: {soundSettings.hapticsEnabled !== false ? 'ON' : 'OFF'}</span>
            </button>

            {/* UHD HUD Effects Toggle */}
            <button
              type="button"
              onClick={() => {
                playSoundEvent('button_click');
                updateSoundSettings({ uhdEffectsEnabled: !isUhdOn });
              }}
              className={`p-2 rounded-xl border flex items-center space-x-1.5 text-xs font-mono transition-all cursor-pointer ${
                isUhdOn
                  ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
              title="UHD Effects: Enables holographic HUD corner brackets, luminous hairline borders, blueprint scan-grid, and ambient mana aura on Solo Leveling themes."
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>UHD Effects: {isUhdOn ? 'ON' : 'OFF'}</span>
            </button>

            {/* Distraction Free Toggle */}
            <button
              type="button"
              onClick={() => {
                playSoundEvent('button_click');
                updateSoundSettings({ distractionFreeMode: !soundSettings.distractionFreeMode });
              }}
              className={`p-2 rounded-xl border flex items-center space-x-1.5 text-xs font-mono transition-all cursor-pointer ${
                soundSettings.distractionFreeMode
                  ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
              title="Distraction-Free Mode: Hides decorative backgrounds while keeping essential timers and examination sheets visible."
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Distraction-Free: {soundSettings.distractionFreeMode ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Temporary Theme Preview Banner (If currently previewing a theme) */}
      {previewTheme && (
        <div
          style={{ zIndex: 30 }}
          className="sticky top-20 p-4 rounded-2xl bg-amber-500/15 border border-amber-500/50 shadow-lg backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden max-w-full min-w-0 animate-in slide-in-from-top-2"
        >
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-black flex items-center justify-center font-extrabold shrink-0 shadow-sm">
              <Eye className="w-5 h-5" />
            </div>
            <div className="flex items-center flex-wrap gap-2">
              <span className="font-extrabold text-sm font-mono text-amber-500">
                Previewing: {PERSONALITY_THEMES[previewTheme].name}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                Temporary Preview
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0 font-mono text-xs">
            <button
              type="button"
              onClick={handleCancelPreview}
              className={`px-4 py-2 rounded-xl border font-bold transition-all cursor-pointer ${
                isLight
                  ? 'bg-white border-[#ded7c8] text-[#28231d] hover:bg-[#ede7db]'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:text-white'
              }`}
            >
              Cancel Preview
            </button>
            <button
              type="button"
              onClick={() => handleApplyTheme(previewTheme)}
              className={`px-4 py-2 rounded-xl text-black font-extrabold transition-all shadow-md cursor-pointer flex items-center space-x-1.5 ${
                isLight
                  ? 'bg-amber-500 hover:bg-amber-600'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
              }`}
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Apply Permanently</span>
            </button>
          </div>
        </div>
      )}

      {/* Active Mock Exam Notice */}
      {currentSession.isActive && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center space-x-3 font-mono text-xs ${
            isLight
              ? 'bg-amber-50/90 border-amber-200 text-amber-900'
              : 'bg-amber-950/20 border-amber-800/40 text-amber-300'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            <strong>Active Session:</strong> Theme changes will not affect your timer or answers.
          </span>
        </div>
      )}

      {/* Section 1: Solo Leveling Theme Pack */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <Swords className="w-5 h-5 text-amber-500 shrink-0" />
            <h2 className="text-lg font-black tracking-tight font-mono">
              Solo Leveling Theme Pack
            </h2>
          </div>
          <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 self-start sm:self-auto">
            3 Variants &bull; UHD Ready
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 min-w-0 max-w-full">
          {SOLO_LEVELING_THEMES.map(renderThemeCard)}
        </div>
      </section>

      {/* Section 2: Retro Gaming Theme Pack */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <Gamepad2 className="w-5 h-5 text-amber-500 shrink-0" />
            <h2 className="text-lg font-black tracking-tight font-mono">
              Retro Gaming Theme Pack
            </h2>
          </div>
          <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30 self-start sm:self-auto">
            3 Variants &bull; 8-Bit / DMG / CRT
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 min-w-0 max-w-full">
          {RETRO_GAMING_THEMES.map(renderThemeCard)}
        </div>
      </section>

      {/* Section 3: Original Classic Themes */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2.5">
            <Moon className="w-5 h-5 text-amber-500 shrink-0" />
            <h2 className="text-lg font-black tracking-tight font-mono">
              Original Classic Themes
            </h2>
          </div>
          <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-zinc-500/15 text-zinc-400 border border-zinc-500/30 self-start sm:self-auto">
            2 Originals Preserved
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 min-w-0 max-w-full">
          {ORIGINAL_THEMES.map(renderThemeCard)}
        </div>
      </section>

      {/* =========================================================================
          APPEARANCE & SOUND PACK CONTROLS PANEL
         ========================================================================= */}
      <div
        className={`p-5 sm:p-8 rounded-3xl border shadow-xl space-y-6 overflow-hidden max-w-full min-w-0 transition-colors ${
          isLight
            ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]'
            : 'bg-zinc-900/90 border-zinc-800 text-white'
        }`}
      >
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${
          isLight ? 'border-[#ded7c8]' : 'border-zinc-800/80'
        }`}>
          <h3 className="text-lg font-black tracking-tight font-mono flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-amber-500" />
            <span>Sound Pack, Haptics &amp; Distraction Settings</span>
          </h3>

          <button
            type="button"
            onClick={() => {
              playSoundEvent('button_click');
              resetAppearanceAndSounds();
            }}
            className={`px-3 py-1.5 rounded-xl border text-xs font-mono font-bold flex items-center space-x-1.5 self-start sm:self-auto transition-all cursor-pointer ${
              isLight
                ? 'bg-white border-[#ded7c8] text-[#6e6558] hover:text-[#28231d]'
                : 'bg-zinc-950 border-zinc-700 text-zinc-400 hover:text-white'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-mono text-xs">
          {/* 1. Master Volume Control */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold flex items-center space-x-2">
                <Volume2 className="w-4 h-4 text-amber-500" />
                <span>Master Sound Volume</span>
              </span>
              <span className="text-amber-500 font-extrabold">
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
                const vol = parseFloat(e.target.value);
                updateSoundSettings({ masterVolume: vol });
              }}
              className="w-full accent-amber-500 cursor-pointer"
              title="Adjust master volume"
            />
          </div>

          {/* 2. Sound Effects, Mute All & Haptic Engine */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            <span className="font-bold block">Audio &amp; Tactile Haptics</span>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  playSoundEvent('button_click');
                  updateSoundSettings({ soundEffectsEnabled: !soundSettings.soundEffectsEnabled });
                }}
                className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                  soundSettings.soundEffectsEnabled
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 font-bold'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-zinc-500'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <span>Sound Effects Enabled</span>
                <span>{soundSettings.soundEffectsEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoundEvent('button_click');
                  updateSoundSettings({ isMuted: !soundSettings.isMuted });
                }}
                className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                  soundSettings.isMuted
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 font-bold'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                <span>Mute All Sounds</span>
                <span>{soundSettings.isMuted ? 'MUTED' : 'UNMUTED'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = soundSettings.hapticsEnabled === false;
                    updateSoundSettings({ hapticsEnabled: next });
                    if (next) hapticEngine.play(activeThemeId, 'toggle');
                  }}
                  className={`flex-1 p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                    soundSettings.hapticsEnabled !== false
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 font-bold'
                      : isLight
                      ? 'bg-white border-[#ded7c8] text-zinc-500'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Vibrate className="w-3.5 h-3.5" />
                    <span>Haptics</span>
                  </span>
                  <span>{soundSettings.hapticsEnabled !== false ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('milestone');
                    handleTestHaptics(activeThemeId);
                  }}
                  className={`px-3 py-2.5 rounded-xl border font-bold transition-all cursor-pointer shrink-0 ${
                    isLight
                      ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:border-amber-500/50'
                  }`}
                  title="Trigger active theme haptic pulse"
                >
                  Test
                </button>
              </div>
            </div>
          </div>

          {/* 3. UHD Effects, Distraction-Free & Reduced Motion */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isLight ? 'bg-[#f5f0e6] border-[#ded7c8]' : 'bg-zinc-950 border-zinc-800'
            }`}
          >
            <span className="font-bold block">UHD HUD &amp; Accessibility</span>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  playSoundEvent('button_click');
                  updateSoundSettings({ uhdEffectsEnabled: !isUhdOn });
                }}
                className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                  isUhdOn
                    ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                <span>UHD HUD Effects &amp; Aura</span>
                <span>{isUhdOn ? 'ACTIVE' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoundEvent('button_click');
                  updateSoundSettings({ distractionFreeMode: !soundSettings.distractionFreeMode });
                }}
                className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                  soundSettings.distractionFreeMode
                    ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                <span>Distraction-Free Mode</span>
                <span>{soundSettings.distractionFreeMode ? 'ACTIVE' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoundEvent('button_click');
                  updateSoundSettings({ reducedMotion: !soundSettings.reducedMotion });
                }}
                className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                  soundSettings.reducedMotion
                    ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                    : isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d]'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                <span>Reduced Motion</span>
                <span>{soundSettings.reducedMotion ? 'ACTIVE' : 'OFF'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
