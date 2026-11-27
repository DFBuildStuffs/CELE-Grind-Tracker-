import { PersonalityThemeId, SoundEvent, SoundSettings } from '../types';

class SoundPackManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private settings: SoundSettings = {
    soundEffectsEnabled: true,
    masterVolume: 0.75,
    isMuted: false,
    distractionFreeMode: false,
    reducedMotion: false,
  };
  private currentPreviewStop: (() => void) | null = null;
  private lastPlayedEventTimes: Map<string, number> = new Map();

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return null;
        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.updateGainNode();
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (e) {
      console.warn('AudioContext init error:', e);
      return null;
    }
  }

  private updateGainNode() {
    if (!this.masterGain || !this.ctx) return;
    const effectiveVol =
      !this.settings.soundEffectsEnabled || this.settings.isMuted
        ? 0
        : Math.max(0, Math.min(1, this.settings.masterVolume));
    this.masterGain.gain.setValueAtTime(effectiveVol, this.ctx.currentTime);
  }

  public updateSettings(newSettings: Partial<SoundSettings>) {
    this.settings = { ...this.settings, ...newSettings };
    this.updateGainNode();
  }

  public getSettings(): SoundSettings {
    return { ...this.settings };
  }

  /**
   * Stops any currently playing preview sounds.
   */
  public stopCurrentPreview() {
    if (this.currentPreviewStop) {
      try {
        this.currentPreviewStop();
      } catch {}
      this.currentPreviewStop = null;
    }
  }

  /**
   * Play an event sound for a specific theme.
   */
  public playEvent(themeId: PersonalityThemeId, event: SoundEvent) {
    if (!this.settings.soundEffectsEnabled || this.settings.isMuted || this.settings.masterVolume <= 0) {
      return;
    }

    // Debounce rapid fire triggers of the same event (e.g. fast clicks or re-renders)
    const now = Date.now();
    const lastTime = this.lastPlayedEventTimes.get(event) || 0;
    const cooldown = event === 'button_click' ? 40 : 150;
    if (now - lastTime < cooldown) return;
    this.lastPlayedEventTimes.set(event, now);

    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    this.synthesizeEvent(ctx, themeId, event, this.masterGain);
  }

  /**
   * Audition a specific sound event for any theme pack inside Theme Studio.
   */
  public previewSoundEvent(themeId: PersonalityThemeId, event: SoundEvent) {
    if (!this.settings.soundEffectsEnabled || this.settings.isMuted || this.settings.masterVolume <= 0) {
      return;
    }
    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;
    this.synthesizeEvent(ctx, themeId, event, this.masterGain);
  }

  /**
   * Previews a representative multi-tone signature sample of a theme's sound pack.
   */
  public previewThemeSoundPack(themeId: PersonalityThemeId, onComplete?: () => void) {
    if (!this.settings.soundEffectsEnabled || this.settings.isMuted || this.settings.masterVolume <= 0) {
      if (onComplete) onComplete();
      return;
    }

    this.stopCurrentPreview();

    const ctx = this.getContext();
    if (!ctx || !this.masterGain) {
      if (onComplete) onComplete();
      return;
    }

    const previewGain = ctx.createGain();
    previewGain.gain.setValueAtTime(1, ctx.currentTime);
    previewGain.connect(this.masterGain);

    let isCancelled = false;
    const timeouts: number[] = [];

    this.currentPreviewStop = () => {
      isCancelled = true;
      timeouts.forEach((t) => clearTimeout(t));
      try {
        previewGain.disconnect();
      } catch {}
    };

    switch (themeId as string) {
      case 'system-blue':
        // Holographic System Window open chime + crystalline triad
        this.playTone(ctx, previewGain, 587.33, 'sine', 0.09, 0.22, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 880, 'triangle', 0.14, 0.2, 0);
          }, 70)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playBell(ctx, previewGain, 1174.66, 0.55, 0.24, 0);
          }, 150)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 1760, 'sine', 0.45, 0.14, 0);
            if (onComplete) onComplete();
          }, 260)
        );
        break;

      case 'shadow-monarch':
        // Deep abyssal sub-swell + royal amethyst bell ("Arise" motif)
        this.playTone(ctx, previewGain, 146.83, 'triangle', 0.55, 0.22, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 440, 'sine', 0.35, 0.18, 0);
          }, 90)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playBell(ctx, previewGain, 659.25, 0.75, 0.24, 0);
          }, 190)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playBell(ctx, previewGain, 880, 0.85, 0.2, 0);
            if (onComplete) onComplete();
          }, 300)
        );
        break;

      case 'red-gate':
        // Crimson Gate lock + dimensional warning + clear resonance
        this.playMechanicalClick(ctx, previewGain, 0.26, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playFreqSweep(ctx, previewGain, 260, 740, 0.12, 'sawtooth', 0.16);
          }, 70)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 659.25, 'triangle', 0.25, 0.22, 0);
            this.playBell(ctx, previewGain, 987.77, 0.7, 0.24, 0.08);
            if (onComplete) onComplete();
          }, 200)
        );
        break;

      case 'retro-arcade':
        // 8-Bit Arcade: Coin pickup (B5 -> E6) + 1-Up chiptune arpeggio
        this.playTone(ctx, previewGain, 987.77, 'square', 0.07, 0.14, 0);
        this.playTone(ctx, previewGain, 1318.51, 'square', 0.18, 0.14, 0.065);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 659.25, 'square', 0.07, 0.13, 0);
            this.playTone(ctx, previewGain, 783.99, 'square', 0.07, 0.13, 0.065);
            this.playTone(ctx, previewGain, 1318.51, 'square', 0.07, 0.13, 0.13);
            this.playTone(ctx, previewGain, 1046.5, 'square', 0.07, 0.13, 0.195);
            this.playTone(ctx, previewGain, 1174.66, 'square', 0.07, 0.13, 0.26);
            this.playTone(ctx, previewGain, 1567.98, 'square', 0.22, 0.14, 0.325);
            if (onComplete) onComplete();
          }, 210)
        );
        break;

      case 'retro-gameboy':
        // Handheld DMG: Classic boot "ba-ding!" (C6 -> C7) + pocket RPG triad
        this.playTone(ctx, previewGain, 1046.5, 'square', 0.06, 0.14, 0);
        this.playTone(ctx, previewGain, 2093.0, 'square', 0.28, 0.13, 0.06);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 523.25, 'square', 0.09, 0.12, 0);
            this.playTone(ctx, previewGain, 659.25, 'square', 0.09, 0.12, 0.085);
            this.playTone(ctx, previewGain, 783.99, 'square', 0.09, 0.12, 0.17);
            this.playTone(ctx, previewGain, 1046.5, 'square', 0.26, 0.14, 0.255);
            if (onComplete) onComplete();
          }, 260)
        );
        break;

      case 'retro-synthwave':
        // 16-Bit CRT Synthwave: Outrun sweep + lush FM fifth chord
        this.playFreqSweep(ctx, previewGain, 220, 880, 0.11, 'sawtooth', 0.16);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playWarmPad(ctx, previewGain, [261.63, 329.63, 392.0, 523.25], 0.55, 0.12);
            this.playTone(ctx, previewGain, 783.99, 'sawtooth', 0.16, 0.14, 0);
            this.playBell(ctx, previewGain, 1046.5, 0.65, 0.18, 0.08);
            if (onComplete) onComplete();
          }, 150)
        );
        break;

      case 'dark':
      case 'midnight-strategist':
        // Engineering Command Center: crisp brass micro-switch -> studio fifth -> warm tungsten bell chord
        this.playMechanicalClick(ctx, previewGain, 0.18, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 392.0, 'triangle', 0.14, 0.18, 0);
            this.playTone(ctx, previewGain, 587.33, 'sine', 0.18, 0.16, 0.04);
          }, 70)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playWarmPad(ctx, previewGain, [261.63, 392.0, 493.88, 659.25], 0.72, 0.11);
            this.playBell(ctx, previewGain, 783.99, 0.78, 0.2, 0.05);
            if (onComplete) onComplete();
          }, 190)
        );
        break;

      case 'light':
      case 'academic-classic':
        // Warm Drafting Atelier: paper tap -> rosewood marimba cadence -> sunlit atelier chime
        this.playPageRustle(ctx, previewGain, 0.14);
        this.playSoftPaperTap(ctx, previewGain, 0.2, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playMarimba(ctx, previewGain, 523.25, 0.22, 0);
            this.playMarimba(ctx, previewGain, 659.25, 0.24, 0.08);
          }, 80)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playMarimba(ctx, previewGain, 783.99, 0.28, 0);
            this.playBell(ctx, previewGain, 1046.5, 0.85, 0.19, 0.07);
            if (onComplete) onComplete();
          }, 220)
        );
        break;

      case 'zen-scholar':
        // Gentle wooden temple block tap followed by resonant singing bell
        this.playWoodblock(ctx, previewGain, 580, 0.3, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playWoodblock(ctx, previewGain, 760, 0.25, 0);
          }, 120)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playBell(ctx, previewGain, 523.25, 0.8, 0.35);
            if (onComplete) onComplete();
          }, 260)
        );
        break;

      case 'cyber-engineer':
        // High-voltage frequency sweep + energetic victory synthesizer
        this.playFreqSweep(ctx, previewGain, 280, 840, 0.08, 'sawtooth', 0.2);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 987.77, 'square', 0.1, 0.15, 0);
          }, 90)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 1318.51, 'sawtooth', 0.28, 0.25, 0);
            if (onComplete) onComplete();
          }, 180)
        );
        break;

      case 'sunrise-momentum':
        // Cheerful marimba major pentatonic fanfare
        this.playMarimba(ctx, previewGain, 523.25, 0.25, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playMarimba(ctx, previewGain, 659.25, 0.25, 0);
          }, 80)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playMarimba(ctx, previewGain, 783.99, 0.25, 0);
          }, 160)
        );
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playMarimba(ctx, previewGain, 1046.5, 0.45, 0);
            if (onComplete) onComplete();
          }, 240)
        );
        break;

      case 'deep-work-minimalist':
        // Ultra-quiet micro-impulse and subdued smooth tone
        this.playMicroClick(ctx, previewGain, 0.25);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 440, 'sine', 0.15, 0.12, 0);
            if (onComplete) onComplete();
          }, 100)
        );
        break;

      default:
        // Crisp modern dual chime fallback
        this.playTone(ctx, previewGain, 523.25, 'sine', 0.12, 0.22, 0);
        timeouts.push(
          window.setTimeout(() => {
            if (isCancelled) return;
            this.playTone(ctx, previewGain, 783.99, 'triangle', 0.3, 0.22, 0);
            if (onComplete) onComplete();
          }, 90)
        );
        break;
    }
  }

  /**
   * Plays a custom Web Audio harmonic fanfare scaled by Hunter Rank (`E` -> `NATIONAL`).
   */
  public playRankAscensionFanfare(rankId: 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'NATIONAL') {
    if (!this.settings.soundEffectsEnabled || this.settings.isMuted || this.settings.masterVolume <= 0) {
      return;
    }

    const ctx = this.getContext();
    if (!ctx || !this.masterGain) return;

    const dest = this.masterGain;
    switch (rankId) {
      case 'E':
        this.playTone(ctx, dest, 440, 'sine', 0.18, 0.18, 0);
        this.playTone(ctx, dest, 659.25, 'triangle', 0.32, 0.2, 0.1);
        break;

      case 'D':
        // Crisp rising emerald triad
        this.playTone(ctx, dest, 523.25, 'sine', 0.16, 0.2, 0);
        this.playTone(ctx, dest, 659.25, 'sine', 0.2, 0.2, 0.09);
        this.playBell(ctx, dest, 783.99, 0.55, 0.22, 0.18);
        break;

      case 'C':
        // Sky Tactician swift 4-note ascending chime
        this.playTone(ctx, dest, 587.33, 'triangle', 0.15, 0.2, 0);
        this.playTone(ctx, dest, 739.99, 'sine', 0.16, 0.2, 0.08);
        this.playTone(ctx, dest, 880, 'sine', 0.22, 0.22, 0.16);
        this.playBell(ctx, dest, 1174.66, 0.65, 0.22, 0.24);
        break;

      case 'B':
        // Violet Arcane orbital shimmer chord
        this.playTone(ctx, dest, 493.88, 'triangle', 0.28, 0.18, 0);
        this.playTone(ctx, dest, 659.25, 'sine', 0.28, 0.2, 0.08);
        this.playTone(ctx, dest, 830.61, 'sine', 0.35, 0.2, 0.16);
        this.playBell(ctx, dest, 987.77, 0.8, 0.25, 0.24);
        break;

      case 'A':
        // Commander blazing major resolve fanfare
        this.playTone(ctx, dest, 349.23, 'triangle', 0.32, 0.2, 0);
        this.playTone(ctx, dest, 523.25, 'triangle', 0.22, 0.22, 0.08);
        this.playTone(ctx, dest, 698.46, 'sine', 0.3, 0.22, 0.16);
        this.playTone(ctx, dest, 880, 'sine', 0.45, 0.22, 0.24);
        this.playBell(ctx, dest, 1046.5, 0.85, 0.24, 0.32);
        break;

      case 'S':
        // Sovereign golden crescendo + deep gong fundamental
        this.playTone(ctx, dest, 261.63, 'triangle', 0.9, 0.2, 0);
        this.playMarimba(ctx, dest, 523.25, 0.24, 0.04);
        this.playMarimba(ctx, dest, 659.25, 0.24, 0.12);
        this.playMarimba(ctx, dest, 783.99, 0.26, 0.2);
        this.playBell(ctx, dest, 1046.5, 1.1, 0.26, 0.28);
        this.playTone(ctx, dest, 1318.51, 'sine', 0.8, 0.18, 0.36);
        break;

      case 'NATIONAL':
        // Celestial National Monarch full chord progression + bell resonance
        this.playTone(ctx, dest, 293.66, 'triangle', 1.15, 0.22, 0);
        this.playTone(ctx, dest, 440, 'sine', 1.0, 0.18, 0.04);
        this.playMarimba(ctx, dest, 587.33, 0.24, 0.08);
        this.playMarimba(ctx, dest, 739.99, 0.24, 0.16);
        this.playMarimba(ctx, dest, 880, 0.28, 0.24);
        this.playBell(ctx, dest, 1174.66, 1.25, 0.28, 0.32);
        this.playTone(ctx, dest, 1479.98, 'sine', 0.95, 0.2, 0.42);
        this.playBell(ctx, dest, 1760, 1.1, 0.16, 0.5);
        break;
    }
  }

  // =========================================================================
  // EVENT ROUTER BY THEME
  // =========================================================================

  private synthesizeEvent(
    ctx: AudioContext,
    themeId: PersonalityThemeId,
    event: SoundEvent,
    dest: AudioNode
  ) {
    switch (themeId as string) {
      case 'system-blue':
        this.synthesizeSystemBlue(ctx, event, dest);
        break;
      case 'shadow-monarch':
        this.synthesizeShadowMonarch(ctx, event, dest);
        break;
      case 'red-gate':
        this.synthesizeRedGate(ctx, event, dest);
        break;
      case 'retro-arcade':
        this.synthesizeRetroArcade(ctx, event, dest);
        break;
      case 'retro-gameboy':
        this.synthesizeRetroGameBoy(ctx, event, dest);
        break;
      case 'retro-synthwave':
        this.synthesizeRetroSynthwave(ctx, event, dest);
        break;
      case 'dark':
        this.synthesizeCommandCenter(ctx, event, dest);
        break;
      case 'midnight-strategist':
        this.synthesizeMidnight(ctx, event, dest);
        break;
      case 'zen-scholar':
        this.synthesizeZen(ctx, event, dest);
        break;
      case 'cyber-engineer':
        this.synthesizeCyber(ctx, event, dest);
        break;
      case 'light':
        this.synthesizeAtelier(ctx, event, dest);
        break;
      case 'academic-classic':
        this.synthesizeAcademic(ctx, event, dest);
        break;
      case 'sunrise-momentum':
        this.synthesizeSunrise(ctx, event, dest);
        break;
      case 'deep-work-minimalist':
        this.synthesizeMinimalist(ctx, event, dest);
        break;
      default:
        this.synthesizeCommandCenter(ctx, event, dest);
        break;
    }
  }

  // --- Original Dark: Engineering Command Center (Tactile Switch + Warm Synth Pads) ---
  private synthesizeCommandCenter(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playMechanicalClick(ctx, dest, 0.16, 0);
        this.playTone(ctx, dest, 1080, 'triangle', 0.025, 0.07, 0.008);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playWarmPad(ctx, dest, [261.63, 392.0], 0.36, 0.09);
        this.playTone(ctx, dest, 523.25, 'triangle', 0.14, 0.17, 0.02);
        this.playBell(ctx, dest, 783.99, 0.45, 0.18, 0.1);
        break;
      case 'session_pause':
        this.playTone(ctx, dest, 587.33, 'triangle', 0.1, 0.16, 0);
        this.playTone(ctx, dest, 392.0, 'sine', 0.18, 0.16, 0.06);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        this.playWarmPad(ctx, dest, [261.63, 392.0, 493.88, 659.25], 0.85, 0.11);
        this.playBell(ctx, dest, 783.99, 0.75, 0.22, 0.08);
        this.playBell(ctx, dest, 1046.5, 0.95, 0.18, 0.2);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playMechanicalClick(ctx, dest, 0.14, 0);
        this.playTone(ctx, dest, 523.25, 'sine', 0.14, 0.17, 0.03);
        this.playBell(ctx, dest, 783.99, 0.45, 0.18, 0.09);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 659.25, 'triangle', 0.1, 0.2, 0);
        this.playTone(ctx, dest, 523.25, 'triangle', 0.14, 0.2, 0.15);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'midnight');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 260, 'sawtooth', 0.12, 0.15, 0);
        this.playTone(ctx, dest, 196, 'triangle', 0.18, 0.16, 0.08);
        break;
    }
  }

  // --- Original Light: Warm Drafting Atelier (Paper Tactility + Marimba + Sunlit Bell) ---
  private synthesizeAtelier(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playSoftPaperTap(ctx, dest, 0.18, 0);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playPageRustle(ctx, dest, 0.14);
        this.playMarimba(ctx, dest, 523.25, 0.2, 0.03);
        this.playMarimba(ctx, dest, 783.99, 0.3, 0.11);
        break;
      case 'session_pause':
        this.playWoodblock(ctx, dest, 480, 0.18, 0);
        this.playMarimba(ctx, dest, 392.0, 0.2, 0.05);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        this.playWarmPad(ctx, dest, [261.63, 329.63, 392.0, 493.88], 0.9, 0.09);
        this.playMarimba(ctx, dest, 523.25, 0.22, 0.02);
        this.playMarimba(ctx, dest, 659.25, 0.22, 0.1);
        this.playMarimba(ctx, dest, 783.99, 0.26, 0.18);
        this.playBell(ctx, dest, 1046.5, 0.95, 0.2, 0.26);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playSoftPaperTap(ctx, dest, 0.16, 0);
        this.playMarimba(ctx, dest, 659.25, 0.18, 0.04);
        this.playBell(ctx, dest, 987.77, 0.45, 0.17, 0.11);
        break;
      case 'mock_low_time':
        this.playWoodblock(ctx, dest, 560, 0.2, 0);
        this.playWoodblock(ctx, dest, 460, 0.22, 0.16);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'academic');
        break;
      case 'error_action':
        this.playWoodblock(ctx, dest, 310, 0.18, 0);
        this.playWoodblock(ctx, dest, 250, 0.22, 0.09);
        break;
    }
  }

  // --- Solo Leveling Pack 1: System Window (Arcane Cyan) ---
  private synthesizeSystemBlue(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playTone(ctx, dest, 1240, 'sine', 0.028, 0.14, 0);
        this.playTone(ctx, dest, 1680, 'triangle', 0.025, 0.08, 0.015);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playTone(ctx, dest, 587.33, 'sine', 0.12, 0.2, 0);
        this.playTone(ctx, dest, 880, 'triangle', 0.18, 0.18, 0.06);
        this.playBell(ctx, dest, 1174.66, 0.45, 0.2, 0.12);
        break;
      case 'session_pause':
        this.playTone(ctx, dest, 880, 'sine', 0.08, 0.18, 0);
        this.playTone(ctx, dest, 587.33, 'triangle', 0.15, 0.18, 0.06);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // System [ QUEST COMPLETED ] radiant crystalline fanfare
        this.playTone(ctx, dest, 587.33, 'sine', 0.35, 0.18, 0);
        this.playTone(ctx, dest, 739.99, 'sine', 0.4, 0.18, 0.07);
        this.playTone(ctx, dest, 880, 'triangle', 0.45, 0.2, 0.14);
        this.playBell(ctx, dest, 1174.66, 0.9, 0.24, 0.21);
        this.playTone(ctx, dest, 1760, 'sine', 0.65, 0.11, 0.28);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playTone(ctx, dest, 783.99, 'sine', 0.09, 0.18, 0);
        this.playBell(ctx, dest, 1174.66, 0.4, 0.2, 0.06);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 880, 'triangle', 0.09, 0.22, 0);
        this.playTone(ctx, dest, 1174.66, 'sine', 0.12, 0.22, 0.15);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'system-blue');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 340, 'triangle', 0.12, 0.2, 0);
        this.playTone(ctx, dest, 240, 'sine', 0.2, 0.2, 0.08);
        break;
    }
  }

  // --- Solo Leveling Pack 2: Shadow Monarch (Abyssal Violet) ---
  private synthesizeShadowMonarch(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playTone(ctx, dest, 340, 'triangle', 0.035, 0.16, 0);
        this.playTone(ctx, dest, 960, 'sine', 0.025, 0.08, 0.01);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playTone(ctx, dest, 146.83, 'triangle', 0.55, 0.2, 0);
        this.playTone(ctx, dest, 440, 'sine', 0.28, 0.16, 0.06);
        this.playBell(ctx, dest, 659.25, 0.65, 0.22, 0.14);
        break;
      case 'session_pause':
        this.playTone(ctx, dest, 440, 'sine', 0.12, 0.16, 0);
        this.playTone(ctx, dest, 220, 'triangle', 0.24, 0.18, 0.07);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Sovereign "Arise" chord progression
        this.playTone(ctx, dest, 146.83, 'triangle', 0.95, 0.22, 0);
        this.playTone(ctx, dest, 440, 'sine', 0.6, 0.18, 0.06);
        this.playTone(ctx, dest, 659.25, 'sine', 0.65, 0.18, 0.14);
        this.playBell(ctx, dest, 880, 1.0, 0.22, 0.22);
        this.playBell(ctx, dest, 1174.66, 1.1, 0.18, 0.32);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playTone(ctx, dest, 293.66, 'triangle', 0.25, 0.18, 0);
        this.playBell(ctx, dest, 880, 0.5, 0.2, 0.07);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 220, 'triangle', 0.16, 0.24, 0);
        this.playTone(ctx, dest, 659.25, 'sine', 0.14, 0.2, 0.16);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'shadow-monarch');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 196, 'sawtooth', 0.14, 0.18, 0);
        this.playTone(ctx, dest, 146.83, 'triangle', 0.22, 0.2, 0.08);
        break;
    }
  }

  // --- Solo Leveling Pack 3: Dungeon Red Gate (Crimson Ember) ---
  private synthesizeRedGate(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playMechanicalClick(ctx, dest, 0.22, 0);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playFreqSweep(ctx, dest, 240, 720, 0.1, 'sawtooth', 0.16);
        this.playTone(ctx, dest, 659.25, 'triangle', 0.2, 0.2, 0.08);
        this.playBell(ctx, dest, 987.77, 0.55, 0.22, 0.16);
        break;
      case 'session_pause':
        this.playFreqSweep(ctx, dest, 640, 260, 0.1, 'triangle', 0.18);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Red Gate Cleared triumphant fanfare
        this.playTone(ctx, dest, 329.63, 'triangle', 0.45, 0.2, 0);
        this.playTone(ctx, dest, 493.88, 'triangle', 0.35, 0.2, 0.08);
        this.playTone(ctx, dest, 659.25, 'sine', 0.45, 0.22, 0.16);
        this.playBell(ctx, dest, 987.77, 0.95, 0.25, 0.24);
        this.playBell(ctx, dest, 1318.51, 0.95, 0.18, 0.34);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playMechanicalClick(ctx, dest, 0.2, 0);
        this.playTone(ctx, dest, 659.25, 'triangle', 0.16, 0.2, 0.04);
        this.playBell(ctx, dest, 987.77, 0.4, 0.2, 0.1);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 740, 'sawtooth', 0.09, 0.18, 0);
        this.playTone(ctx, dest, 587.33, 'sawtooth', 0.12, 0.18, 0.16);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'red-gate');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 260, 'sawtooth', 0.14, 0.2, 0);
        this.playTone(ctx, dest, 196, 'sawtooth', 0.18, 0.2, 0.09);
        break;
    }
  }

  // --- Retro Gaming Pack 1: 8-Bit Arcade (NES / Coin-Op Chiptune) ---
  private synthesizeRetroArcade(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playTone(ctx, dest, 920, 'square', 0.028, 0.11, 0);
        this.playTone(ctx, dest, 1380, 'square', 0.025, 0.08, 0.018);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playTone(ctx, dest, 523.25, 'square', 0.07, 0.13, 0);
        this.playTone(ctx, dest, 659.25, 'square', 0.07, 0.13, 0.065);
        this.playTone(ctx, dest, 783.99, 'square', 0.08, 0.13, 0.13);
        this.playTone(ctx, dest, 1046.5, 'square', 0.18, 0.14, 0.2);
        break;
      case 'session_pause':
        // Classic pause chime (E6-C6-E6-C6)
        this.playTone(ctx, dest, 1318.51, 'square', 0.055, 0.11, 0);
        this.playTone(ctx, dest, 1046.5, 'square', 0.055, 0.11, 0.06);
        this.playTone(ctx, dest, 1318.51, 'square', 0.055, 0.11, 0.12);
        this.playTone(ctx, dest, 1046.5, 'square', 0.1, 0.11, 0.18);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // 1-Up Stage Clear 8-bit arpeggio
        this.playTone(ctx, dest, 659.25, 'square', 0.07, 0.13, 0);
        this.playTone(ctx, dest, 783.99, 'square', 0.07, 0.13, 0.07);
        this.playTone(ctx, dest, 1318.51, 'square', 0.07, 0.13, 0.14);
        this.playTone(ctx, dest, 1046.5, 'square', 0.07, 0.13, 0.21);
        this.playTone(ctx, dest, 1174.66, 'square', 0.07, 0.13, 0.28);
        this.playTone(ctx, dest, 1567.98, 'square', 0.28, 0.14, 0.35);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        // Coin pickup (B5 -> E6)
        this.playTone(ctx, dest, 987.77, 'square', 0.065, 0.13, 0);
        this.playTone(ctx, dest, 1318.51, 'square', 0.22, 0.13, 0.06);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 880, 'square', 0.07, 0.14, 0);
        this.playTone(ctx, dest, 659.25, 'square', 0.09, 0.14, 0.14);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'retro-arcade');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 220, 'square', 0.09, 0.13, 0);
        this.playTone(ctx, dest, 155.56, 'square', 0.16, 0.13, 0.08);
        break;
    }
  }

  // --- Retro Gaming Pack 2: Handheld DMG (Game Boy Pulse Waves) ---
  private synthesizeRetroGameBoy(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playTone(ctx, dest, 1180, 'square', 0.022, 0.1, 0);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        // Handheld "ba-ding!"
        this.playTone(ctx, dest, 1046.5, 'square', 0.06, 0.13, 0);
        this.playTone(ctx, dest, 2093.0, 'square', 0.28, 0.12, 0.06);
        break;
      case 'session_pause':
        this.playTone(ctx, dest, 783.99, 'square', 0.06, 0.11, 0);
        this.playTone(ctx, dest, 523.25, 'square', 0.12, 0.11, 0.06);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Pocket RPG Level-Up Jingle
        this.playTone(ctx, dest, 523.25, 'square', 0.08, 0.12, 0);
        this.playTone(ctx, dest, 659.25, 'square', 0.08, 0.12, 0.08);
        this.playTone(ctx, dest, 783.99, 'square', 0.08, 0.12, 0.16);
        this.playTone(ctx, dest, 1046.5, 'square', 0.28, 0.13, 0.24);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playTone(ctx, dest, 880, 'square', 0.055, 0.12, 0);
        this.playTone(ctx, dest, 1174.66, 'square', 0.18, 0.12, 0.055);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 987.77, 'square', 0.07, 0.13, 0);
        this.playTone(ctx, dest, 987.77, 'square', 0.07, 0.13, 0.16);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'retro-gameboy');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 196, 'square', 0.08, 0.12, 0);
        this.playTone(ctx, dest, 146.83, 'square', 0.15, 0.12, 0.07);
        break;
    }
  }

  // --- Retro Gaming Pack 3: CRT Synthwave (16-Bit FM Synth) ---
  private synthesizeRetroSynthwave(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playFreqSweep(ctx, dest, 520, 1080, 0.032, 'triangle', 0.15);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playFreqSweep(ctx, dest, 240, 880, 0.1, 'sawtooth', 0.14);
        this.playWarmPad(ctx, dest, [261.63, 392.0], 0.36, 0.1);
        this.playTone(ctx, dest, 783.99, 'triangle', 0.22, 0.16, 0.08);
        break;
      case 'session_pause':
        this.playFreqSweep(ctx, dest, 760, 260, 0.1, 'sawtooth', 0.14);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        this.playWarmPad(ctx, dest, [261.63, 329.63, 392.0, 523.25], 0.78, 0.11);
        this.playTone(ctx, dest, 523.25, 'sawtooth', 0.12, 0.13, 0);
        this.playTone(ctx, dest, 659.25, 'sawtooth', 0.14, 0.13, 0.08);
        this.playTone(ctx, dest, 783.99, 'sawtooth', 0.18, 0.13, 0.16);
        this.playBell(ctx, dest, 1046.5, 0.8, 0.2, 0.24);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playTone(ctx, dest, 587.33, 'sawtooth', 0.08, 0.12, 0);
        this.playBell(ctx, dest, 1046.5, 0.36, 0.18, 0.06);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 698.46, 'sawtooth', 0.08, 0.14, 0);
        this.playTone(ctx, dest, 523.25, 'sawtooth', 0.1, 0.14, 0.15);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'retro-synthwave');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 233.08, 'sawtooth', 0.12, 0.16, 0);
        this.playTone(ctx, dest, 174.61, 'sawtooth', 0.18, 0.16, 0.08);
        break;
    }
  }

  // --- Theme 1: Midnight Strategist ---
  private synthesizeMidnight(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playTone(ctx, dest, 900, 'triangle', 0.03, 0.18, 0);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playTone(ctx, dest, 440, 'sine', 0.08, 0.2, 0);
        this.playTone(ctx, dest, 880, 'triangle', 0.15, 0.22, 0.06);
        break;
      case 'session_pause':
        this.playTone(ctx, dest, 660, 'sine', 0.08, 0.2, 0);
        this.playTone(ctx, dest, 440, 'triangle', 0.12, 0.18, 0.06);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Calm deep command completion chime (C-E-G-B cool chord)
        this.playTone(ctx, dest, 523.25, 'sine', 0.5, 0.2, 0);
        this.playTone(ctx, dest, 659.25, 'sine', 0.55, 0.18, 0.08);
        this.playTone(ctx, dest, 783.99, 'sine', 0.6, 0.2, 0.16);
        this.playTone(ctx, dest, 987.77, 'triangle', 0.7, 0.18, 0.24);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playTone(ctx, dest, 587.33, 'sine', 0.1, 0.2, 0);
        this.playTone(ctx, dest, 880, 'sine', 0.25, 0.22, 0.07);
        break;
      case 'mock_low_time':
        // Subtle dual pulse
        this.playTone(ctx, dest, 580, 'triangle', 0.1, 0.25, 0);
        this.playTone(ctx, dest, 580, 'triangle', 0.1, 0.25, 0.18);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'midnight');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 320, 'sawtooth', 0.15, 0.2, 0);
        this.playTone(ctx, dest, 240, 'sine', 0.2, 0.2, 0.08);
        break;
    }
  }

  // --- Theme 2: Zen Scholar ---
  private synthesizeZen(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playWoodblock(ctx, dest, 620, 0.2, 0);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playWoodblock(ctx, dest, 540, 0.25, 0);
        this.playBell(ctx, dest, 659.25, 0.5, 0.25, 0.08);
        break;
      case 'session_pause':
        this.playWoodblock(ctx, dest, 460, 0.25, 0);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Soothing singing bowl resonance
        this.playBell(ctx, dest, 440, 1.2, 0.3, 0);
        this.playBell(ctx, dest, 659.25, 1.4, 0.25, 0.15);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playWoodblock(ctx, dest, 680, 0.25, 0);
        this.playBell(ctx, dest, 880, 0.6, 0.25, 0.07);
        break;
      case 'mock_low_time':
        this.playWoodblock(ctx, dest, 500, 0.3, 0);
        this.playWoodblock(ctx, dest, 500, 0.3, 0.22);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'zen');
        break;
      case 'error_action':
        this.playWoodblock(ctx, dest, 280, 0.3, 0);
        break;
    }
  }

  // --- Theme 3: Cyber Engineer ---
  private synthesizeCyber(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playFreqSweep(ctx, dest, 600, 1200, 0.03, 'sine', 0.18);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playFreqSweep(ctx, dest, 300, 900, 0.08, 'sawtooth', 0.2);
        this.playTone(ctx, dest, 1174.66, 'square', 0.15, 0.18, 0.08);
        break;
      case 'session_pause':
        this.playFreqSweep(ctx, dest, 900, 300, 0.08, 'sawtooth', 0.2);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // High-tech victory sweep & power-up arpeggio
        this.playTone(ctx, dest, 587.33, 'sawtooth', 0.15, 0.2, 0);
        this.playTone(ctx, dest, 880, 'sawtooth', 0.18, 0.2, 0.08);
        this.playTone(ctx, dest, 1174.66, 'square', 0.22, 0.22, 0.16);
        this.playTone(ctx, dest, 1760, 'sawtooth', 0.45, 0.25, 0.24);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playTone(ctx, dest, 987.77, 'square', 0.08, 0.15, 0);
        this.playTone(ctx, dest, 1479.98, 'sawtooth', 0.2, 0.22, 0.06);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 800, 'square', 0.08, 0.2, 0);
        this.playTone(ctx, dest, 800, 'square', 0.08, 0.2, 0.15);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'cyber');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 220, 'sawtooth', 0.12, 0.25, 0);
        this.playTone(ctx, dest, 180, 'sawtooth', 0.15, 0.25, 0.08);
        break;
    }
  }

  // --- Theme 4: Academic Classic ---
  private synthesizeAcademic(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playMechanicalClick(ctx, dest, 0.22);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playPageRustle(ctx, dest, 0.18);
        this.playTone(ctx, dest, 523.25, 'sine', 0.35, 0.2, 0.08);
        break;
      case 'session_pause':
        this.playMechanicalClick(ctx, dest, 0.25);
        this.playTone(ctx, dest, 392, 'triangle', 0.18, 0.18, 0.04);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Traditional academic bronze bell chord
        this.playTone(ctx, dest, 523.25, 'sine', 0.6, 0.25, 0);
        this.playTone(ctx, dest, 659.25, 'sine', 0.6, 0.22, 0.08);
        this.playTone(ctx, dest, 783.99, 'sine', 0.7, 0.25, 0.16);
        this.playTone(ctx, dest, 1046.5, 'triangle', 0.8, 0.2, 0.24);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playMechanicalClick(ctx, dest, 0.2);
        this.playTone(ctx, dest, 659.25, 'sine', 0.25, 0.22, 0.05);
        this.playTone(ctx, dest, 783.99, 'sine', 0.35, 0.22, 0.12);
        break;
      case 'mock_low_time':
        this.playMechanicalClick(ctx, dest, 0.28, 0);
        this.playMechanicalClick(ctx, dest, 0.28, 0.18);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'academic');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 311.13, 'sine', 0.18, 0.2, 0);
        this.playTone(ctx, dest, 293.66, 'sine', 0.25, 0.2, 0.08);
        break;
    }
  }

  // --- Theme 5: Sunrise Momentum ---
  private synthesizeSunrise(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playMarimba(ctx, dest, 784, 0.12, 0);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playMarimba(ctx, dest, 523.25, 0.18, 0);
        this.playMarimba(ctx, dest, 659.25, 0.18, 0.07);
        this.playMarimba(ctx, dest, 783.99, 0.3, 0.14);
        break;
      case 'session_pause':
        this.playMarimba(ctx, dest, 659.25, 0.18, 0);
        this.playMarimba(ctx, dest, 523.25, 0.2, 0.07);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Celebratory bright major sunrise fanfare
        this.playMarimba(ctx, dest, 523.25, 0.2, 0);
        this.playMarimba(ctx, dest, 659.25, 0.2, 0.07);
        this.playMarimba(ctx, dest, 783.99, 0.22, 0.14);
        this.playMarimba(ctx, dest, 1046.5, 0.45, 0.21);
        this.playTone(ctx, dest, 1318.51, 'sine', 0.6, 0.18, 0.28);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playMarimba(ctx, dest, 659.25, 0.2, 0);
        this.playMarimba(ctx, dest, 880, 0.3, 0.08);
        break;
      case 'mock_low_time':
        this.playMarimba(ctx, dest, 587.33, 0.25, 0);
        this.playMarimba(ctx, dest, 587.33, 0.25, 0.18);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'sunrise');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 349.23, 'triangle', 0.15, 0.2, 0);
        this.playTone(ctx, dest, 329.63, 'triangle', 0.2, 0.2, 0.08);
        break;
    }
  }

  // --- Theme 6: Deep Work Minimalist ---
  private synthesizeMinimalist(ctx: AudioContext, event: SoundEvent, dest: AudioNode) {
    switch (event) {
      case 'button_click':
        this.playMicroClick(ctx, dest, 0.15);
        break;
      case 'session_start':
      case 'session_resume':
      case 'mock_start':
        this.playMicroClick(ctx, dest, 0.2);
        this.playTone(ctx, dest, 440, 'sine', 0.1, 0.12, 0.04);
        break;
      case 'session_pause':
        this.playMicroClick(ctx, dest, 0.18);
        break;
      case 'session_complete':
      case 'mock_complete':
      case 'goal_reached':
      case 'streak_milestone':
        // Quiet, unobtrusive pure sine confirmation
        this.playTone(ctx, dest, 440, 'sine', 0.25, 0.15, 0);
        this.playTone(ctx, dest, 554.37, 'sine', 0.35, 0.15, 0.1);
        break;
      case 'task_complete':
      case 'topic_complete':
      case 'revision_complete':
      case 'mock_submit':
      case 'data_transfer':
        this.playMicroClick(ctx, dest, 0.18);
        this.playTone(ctx, dest, 523.25, 'sine', 0.15, 0.14, 0.03);
        break;
      case 'mock_low_time':
        this.playTone(ctx, dest, 440, 'sine', 0.08, 0.15, 0);
        this.playTone(ctx, dest, 440, 'sine', 0.08, 0.15, 0.15);
        break;
      case 'mana_level_up':
        this.playManaLevelUpChime(ctx, dest, 'minimalist');
        break;
      case 'error_action':
        this.playTone(ctx, dest, 260, 'sine', 0.12, 0.18, 0);
        break;
    }
  }

  // =========================================================================
  // CORE AUDIO SYNTHESIS PRIMITIVES
  // =========================================================================

  /**
   * Subtle crystalline level-up / magical energy surge chime for Monarch's Domain Mana Bar completion.
   */
  private playManaLevelUpChime(
    ctx: AudioContext,
    dest: AudioNode,
    style:
      | 'midnight'
      | 'zen'
      | 'cyber'
      | 'academic'
      | 'sunrise'
      | 'minimalist'
      | 'system-blue'
      | 'shadow-monarch'
      | 'red-gate'
      | 'retro-arcade'
      | 'retro-gameboy'
      | 'retro-synthwave'
  ) {
    if (style === 'retro-arcade') {
      this.playTone(ctx, dest, 659.25, 'square', 0.07, 0.13, 0);
      this.playTone(ctx, dest, 783.99, 'square', 0.07, 0.13, 0.07);
      this.playTone(ctx, dest, 1318.51, 'square', 0.08, 0.13, 0.14);
      this.playTone(ctx, dest, 1567.98, 'square', 0.26, 0.14, 0.22);
      return;
    }

    if (style === 'retro-gameboy') {
      this.playTone(ctx, dest, 523.25, 'square', 0.08, 0.12, 0);
      this.playTone(ctx, dest, 659.25, 'square', 0.08, 0.12, 0.08);
      this.playTone(ctx, dest, 1046.5, 'square', 0.1, 0.13, 0.16);
      this.playTone(ctx, dest, 2093.0, 'square', 0.25, 0.12, 0.25);
      return;
    }

    if (style === 'retro-synthwave') {
      this.playWarmPad(ctx, dest, [261.63, 392.0, 523.25], 0.72, 0.11);
      this.playTone(ctx, dest, 783.99, 'sawtooth', 0.18, 0.13, 0.06);
      this.playBell(ctx, dest, 1046.5, 0.85, 0.18, 0.18);
      return;
    }

    if (style === 'system-blue') {
      this.playTone(ctx, dest, 587.33, 'sine', 0.22, 0.14, 0);
      this.playTone(ctx, dest, 880, 'sine', 0.26, 0.15, 0.07);
      this.playTone(ctx, dest, 1174.66, 'triangle', 0.34, 0.15, 0.14);
      this.playBell(ctx, dest, 1760, 0.95, 0.18, 0.22);
      return;
    }

    if (style === 'shadow-monarch') {
      this.playTone(ctx, dest, 146.83, 'triangle', 0.75, 0.18, 0);
      this.playTone(ctx, dest, 440, 'sine', 0.28, 0.14, 0.06);
      this.playTone(ctx, dest, 659.25, 'triangle', 0.35, 0.15, 0.14);
      this.playBell(ctx, dest, 880, 1.0, 0.18, 0.22);
      this.playBell(ctx, dest, 1318.51, 0.9, 0.13, 0.31);
      return;
    }

    if (style === 'red-gate') {
      this.playFreqSweep(ctx, dest, 260, 780, 0.11, 'sawtooth', 0.14);
      this.playTone(ctx, dest, 659.25, 'triangle', 0.24, 0.15, 0.08);
      this.playTone(ctx, dest, 987.77, 'triangle', 0.32, 0.16, 0.16);
      this.playBell(ctx, dest, 1318.51, 0.95, 0.18, 0.24);
      return;
    }

    if (style === 'minimalist') {
      this.playTone(ctx, dest, 587.33, 'sine', 0.22, 0.12, 0);
      this.playTone(ctx, dest, 880, 'sine', 0.35, 0.14, 0.09);
      this.playBell(ctx, dest, 1174.66, 0.65, 0.11, 0.18);
      return;
    }

    if (style === 'zen') {
      this.playBell(ctx, dest, 523.25, 0.75, 0.16, 0);
      this.playBell(ctx, dest, 783.99, 0.9, 0.15, 0.11);
      this.playBell(ctx, dest, 1046.5, 1.15, 0.16, 0.23);
      return;
    }

    if (style === 'sunrise') {
      this.playMarimba(ctx, dest, 587.33, 0.2, 0);
      this.playMarimba(ctx, dest, 739.99, 0.2, 0.08);
      this.playMarimba(ctx, dest, 880, 0.24, 0.16);
      this.playBell(ctx, dest, 1174.66, 0.9, 0.17, 0.24);
      return;
    }

    if (style === 'cyber') {
      this.playTone(ctx, dest, 523.25, 'triangle', 0.16, 0.14, 0);
      this.playTone(ctx, dest, 783.99, 'sine', 0.2, 0.15, 0.07);
      this.playTone(ctx, dest, 1046.5, 'triangle', 0.26, 0.16, 0.14);
      this.playBell(ctx, dest, 1567.98, 0.85, 0.15, 0.22);
      return;
    }

    if (style === 'academic') {
      this.playTone(ctx, dest, 523.25, 'sine', 0.26, 0.15, 0);
      this.playTone(ctx, dest, 659.25, 'sine', 0.28, 0.14, 0.08);
      this.playTone(ctx, dest, 783.99, 'triangle', 0.34, 0.14, 0.16);
      this.playBell(ctx, dest, 1046.5, 0.95, 0.16, 0.24);
      return;
    }

    // Midnight / Solo Leveling System default: crystalline arcane ascending surge + bell resonance
    this.playTone(ctx, dest, 554.37, 'sine', 0.24, 0.13, 0); // C#5
    this.playTone(ctx, dest, 659.25, 'sine', 0.26, 0.14, 0.075); // E5
    this.playTone(ctx, dest, 830.61, 'triangle', 0.32, 0.15, 0.15); // G#5
    this.playBell(ctx, dest, 1108.73, 0.95, 0.17, 0.23); // C#6 crystalline bell shimmer
    this.playTone(ctx, dest, 1661.22, 'sine', 0.75, 0.08, 0.3); // soft ethereal octave overtone
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    delaySec: number = 0
  ) {
    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.05);
    } catch {}
  }

  private playFreqSweep(
    ctx: AudioContext,
    dest: AudioNode,
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    try {
      const startTime = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(startFreq, startTime);
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);

      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {}
  }

  private playWoodblock(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number,
    delaySec: number = 0
  ) {
    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.4, startTime + duration);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq, startTime);
      filter.Q.value = 6.0;

      gain.gain.setValueAtTime(0.35, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {}
  }

  private playBell(
    ctx: AudioContext,
    dest: AudioNode,
    baseFreq: number,
    duration: number,
    volume: number,
    delaySec: number = 0
  ) {
    try {
      const startTime = ctx.currentTime + delaySec;
      // Fundamental + harmonic for Tibetan bowl/bell shimmer
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(baseFreq, startTime);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(baseFreq * 2.76, startTime); // Inharmonic metallic shimmer

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(dest);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.05);
      osc2.stop(startTime + duration + 0.05);
    } catch {}
  }

  private playMarimba(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    duration: number,
    delaySec: number = 0
  ) {
    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.85, startTime + duration);

      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {}
  }

  private playMechanicalClick(
    ctx: AudioContext,
    dest: AudioNode,
    volume: number,
    delaySec: number = 0
  ) {
    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(1400, startTime);
      osc.frequency.exponentialRampToValueAtTime(200, startTime + 0.025);

      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.025);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + 0.03);
    } catch {}
  }

  private playPageRustle(ctx: AudioContext, dest: AudioNode, volume: number) {
    try {
      const bufferSize = ctx.sampleRate * 0.06;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * volume;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 1.0;

      noise.connect(filter);
      filter.connect(dest);
      noise.start();
    } catch {}
  }

  private playSoftPaperTap(
    ctx: AudioContext,
    dest: AudioNode,
    volume: number,
    delaySec: number = 0
  ) {
    try {
      const startTime = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, startTime);
      osc.frequency.exponentialRampToValueAtTime(240, startTime + 0.028);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, startTime);

      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.03);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + 0.035);
    } catch {}
  }

  private playWarmPad(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    duration: number,
    volumePerVoice: number
  ) {
    try {
      const startTime = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, startTime);
      filter.connect(dest);

      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(volumePerVoice, startTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        osc.connect(gain);
        gain.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
      });
    } catch {}
  }

  private playMicroClick(ctx: AudioContext, dest: AudioNode, volume: number) {
    try {
      const startTime = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, startTime);
      gain.gain.setValueAtTime(volume * 0.5, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.015);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(startTime);
      osc.stop(startTime + 0.02);
    } catch {}
  }
}

export const soundPackManager = new SoundPackManager();
