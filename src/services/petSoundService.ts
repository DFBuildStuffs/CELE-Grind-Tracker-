import { PetSpecies, SoundSettings } from '../types';
import { soundPackManager } from './soundPackManager';

class PetSoundService {
  private ctx: AudioContext | null = null;
  private lastPlayTime: number = 0;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return null;
        this.ctx = new AudioContextClass();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (e) {
      console.warn('AudioContext init error for pet sounds:', e);
      return null;
    }
  }

  /**
   * Play the species-specific sound effect when clicked or interacting.
   */
  public playPetSound(species: PetSpecies, settings?: SoundSettings) {
    const effectiveSettings = settings || soundPackManager.getSettings();
    if (!effectiveSettings.soundEffectsEnabled || effectiveSettings.isMuted || effectiveSettings.masterVolume <= 0) {
      return;
    }

    // Cooldown to avoid ear-jarring audio spam on super fast double taps
    const now = Date.now();
    if (now - this.lastPlayTime < 90) return;
    this.lastPlayTime = now;

    const ctx = this.getContext();
    if (!ctx) return;

    const baseVol = Math.max(0.1, Math.min(1, effectiveSettings.masterVolume)) * 0.75;

    switch (species) {
      case 'cat':
        this.playCatMeow(ctx, baseVol);
        break;
      case 'dog':
        this.playDogBark(ctx, baseVol);
        break;
      case 'bird':
        this.playBirdChirp(ctx, baseVol);
        break;
      case 'rabbit':
        this.playRabbitBoing(ctx, baseVol);
        break;
      case 'beru':
        this.playBeruCry(ctx, baseVol);
        break;
      case 'igris':
        this.playIgrisBlade(ctx, baseVol);
        break;
      case 'tank':
        this.playTankGrowl(ctx, baseVol);
        break;
      case 'iron':
        this.playIronClang(ctx, baseVol);
        break;
      case 'tusk':
        this.playTuskChant(ctx, baseVol);
        break;
      case 'bellion':
        this.playBellionSlash(ctx, baseVol);
        break;
      default:
        this.playCatMeow(ctx, baseVol);
        break;
    }
  }

  /**
   * Cat Meow (Engr. Whiskers)
   * A sweet, authentic feline "m-e-e-o-o-w" with pitch curvature, vowel formant, and tiny purr undertone.
   */
  private playCatMeow(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const duration = 0.36;

      // 1. Primary vocal fundamental (sine wave sweeping 500Hz -> 820Hz -> 540Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(490, now);
      // Gentle rise
      osc1.frequency.exponentialRampToValueAtTime(840, now + 0.12);
      // Sweet melodic drop
      osc1.frequency.exponentialRampToValueAtTime(510, now + duration);

      // Volume envelope with gentle attack and warm decay
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(vol * 0.55, now + 0.06);
      gain1.gain.setValueAtTime(vol * 0.55, now + 0.22);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);

      // 2. Harmonic overtone (soft triangle wave for body)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(980, now);
      osc2.frequency.exponentialRampToValueAtTime(1680, now + 0.12);
      osc2.frequency.exponentialRampToValueAtTime(1020, now + duration);

      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(vol * 0.15, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + duration);

      // 3. Bandpass formant filter (simulates cat mouth cavity ~1200Hz)
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.frequency.linearRampToValueAtTime(1450, now + 0.12);
      filter.frequency.linearRampToValueAtTime(950, now + duration);
      filter.Q.value = 2.0;

      // Connect nodes
      osc1.connect(gain1);
      osc2.connect(gain2);

      gain1.connect(filter);
      gain2.connect(filter);

      filter.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);

      osc1.stop(now + duration + 0.02);
      osc2.stop(now + duration + 0.02);
    } catch (e) {
      console.warn('Error playing cat meow:', e);
    }
  }

  /**
   * Dog Bark (Engr. Scout)
   * Upbeat double "woof-woof!" with punchy attack, low-mid resonance, and puppy enthusiasm.
   */
  private playDogBark(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;

      // Helper for a single bark
      const bark = (startTime: number, startFreq: number, endFreq: number, intensity: number) => {
        const barkDuration = 0.09;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(startFreq, startTime);
        osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + barkDuration);

        // Warm lowpass filter to remove harsh buzzy highs and leave round "woof" body
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, startTime);
        filter.frequency.linearRampToValueAtTime(600, startTime + barkDuration);
        filter.Q.value = 1.8;

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(vol * intensity, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + barkDuration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + barkDuration + 0.01);
      };

      // Bark 1
      bark(now, 330, 150, 0.6);
      // Bark 2 (slightly higher and punchier after 110ms)
      bark(now + 0.11, 380, 175, 0.7);
    } catch (e) {
      console.warn('Error playing dog bark:', e);
    }
  }

  /**
   * Bird Chirp / Tweet (Engr. Pippin)
   * Bright, cheerful high-frequency 3-tone tweet with swift pitch vibrato.
   */
  private playBirdChirp(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;

      const singleChirp = (startTime: number, baseFreq: number, peakFreq: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, startTime);
        osc.frequency.exponentialRampToValueAtTime(peakFreq, startTime + duration * 0.45);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.95, startTime + duration);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(vol * 0.45, startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + duration + 0.01);
      };

      // 3 rapid melodic chirps
      singleChirp(now, 2400, 3600, 0.055);
      singleChirp(now + 0.07, 2800, 4200, 0.06);
      singleChirp(now + 0.15, 3100, 3800, 0.075);
    } catch (e) {
      console.warn('Error playing bird chirp:', e);
    }
  }

  /**
   * Rabbit Boing / Hop (Engr. Clover)
   * Cute bouncy cartoon spring sound ("boooing!") with pleasant resonant sweep and high sparkle.
   */
  private playRabbitBoing(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const duration = 0.22;

      // 1. Spring sweep oscillator
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      // Springy upward curve
      osc.frequency.exponentialRampToValueAtTime(740, now + 0.11);
      osc.frequency.exponentialRampToValueAtTime(620, now + duration);

      // Resonant bandpass filter for rubbery cartoon boing
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(350, now);
      filter.frequency.linearRampToValueAtTime(800, now + 0.11);
      filter.Q.value = 3.2;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.6, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.01);

      // 2. Cute high chime on top (soft bell ding)
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();

      chime.type = 'triangle';
      chime.frequency.setValueAtTime(1480, now + 0.03);
      chime.frequency.exponentialRampToValueAtTime(1760, now + 0.18);

      chimeGain.gain.setValueAtTime(0.001, now + 0.03);
      chimeGain.gain.linearRampToValueAtTime(vol * 0.18, now + 0.045);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);

      chime.start(now + 0.03);
      chime.stop(now + 0.22);
    } catch (e) {
      console.warn('Error playing rabbit boing:', e);
    }
  }

  /**
   * Marshal Beru — Sovereign Shadow Ant Screech + Violet Resonance
   */
  private playBeruCry(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1420, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);

      // Rapid insectoid flutter modulation
      mod.type = 'sine';
      mod.frequency.setValueAtTime(42, now);
      modGain.gain.setValueAtTime(95, now);
      mod.connect(modGain);
      modGain.connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, now);
      filter.Q.value = 3.0;

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.42, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      mod.start(now);
      osc.stop(now + 0.32);
      mod.stop(now + 0.32);
    } catch (e) {
      console.warn('Error playing beru cry:', e);
    }
  }

  /**
   * Commander Igris — Crisp Metallic Shadow Blade Ring
   */
  private playIgrisBlade(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const freqs = [980, 1480, 2220];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.18, now + 0.06);
        osc.frequency.exponentialRampToValueAtTime(f * 0.98, now + 0.34);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(vol * (0.32 / (idx + 1)), now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.37);
      });
    } catch (e) {
      console.warn('Error playing igris blade:', e);
    }
  }

  /**
   * General Tank — Deep Shadow Ice-Bear Rumble + Frost Shimmer
   */
  private playTankGrowl(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.28);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.linearRampToValueAtTime(220, now + 0.28);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol * 0.58, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);

      // Frost crystal sparkle
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1760, now + 0.04);
      chime.frequency.exponentialRampToValueAtTime(2093, now + 0.18);
      chimeGain.gain.setValueAtTime(0.001, now + 0.04);
      chimeGain.gain.linearRampToValueAtTime(vol * 0.16, now + 0.06);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(now + 0.04);
      chime.stop(now + 0.22);
    } catch (e) {
      console.warn('Error playing tank growl:', e);
    }
  }

  /**
   * Knight Iron — Heavy Tower-Shield Impact Clang
   */
  private playIronClang(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const ratios = [196, 392, 587];
      ratios.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.24);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(vol * (idx === 0 ? 0.5 : 0.16), now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.27);
      });
    } catch (e) {
      console.warn('Error playing iron clang:', e);
    }
  }

  /**
   * Archmage Tusk — Mystic Arcane Hymn Pulse
   */
  private playTuskChant(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const chord = [293.66, 440, 554.37];
      chord.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.035);
        osc.frequency.exponentialRampToValueAtTime(f * 1.03, now + 0.34);

        gain.gain.setValueAtTime(0.001, now + idx * 0.035);
        gain.gain.linearRampToValueAtTime(vol * 0.24, now + idx * 0.035 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.035);
        osc.stop(now + 0.4);
      });
    } catch (e) {
      console.warn('Error playing tusk chant:', e);
    }
  }

  /**
   * Grand-Marshal Bellion — Twin-Wing Shadow Whip Chord
   */
  private playBellionSlash(ctx: AudioContext, vol: number) {
    try {
      const now = ctx.currentTime;
      const notes = [523.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 1 ? 'triangle' : 'sine';
        const start = now + idx * 0.03;
        osc.frequency.setValueAtTime(f * 0.94, start);
        osc.frequency.exponentialRampToValueAtTime(f * 1.08, start + 0.14);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(vol * 0.26, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.34);
      });
    } catch (e) {
      console.warn('Error playing bellion slash:', e);
    }
  }
}

export const petSoundService = new PetSoundService();
