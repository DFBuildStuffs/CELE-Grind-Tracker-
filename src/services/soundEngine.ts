import { AmbientSoundType } from '../types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: Map<AmbientSoundType, { gainNode: GainNode; stop: () => void }> = new Map();
  private cachedNoiseBuffers: Map<string, AudioBuffer> = new Map();
  private masterGain: GainNode | null = null;
  private masterVolume: number = 0.8;
  private suspendTimer: number | null = null;

  private getContext(): AudioContext {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private scheduleIdleSuspend() {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (this.activeNodes.size === 0 && this.ctx && this.ctx.state === 'running') {
      this.suspendTimer = window.setTimeout(() => {
        this.suspendTimer = null;
        if (this.activeNodes.size === 0 && this.ctx && this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      }, 1500);
    }
  }

  public setMasterVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx?.currentTime || 0);
    }
  }

  public setTrackVolume(type: AmbientSoundType, vol: number) {
    const active = this.activeNodes.get(type);
    if (active) {
      active.gainNode.gain.setValueAtTime(Math.max(0, Math.min(1, vol)), this.ctx?.currentTime || 0);
    }
  }

  public playTrack(type: AmbientSoundType, volume = 0.5) {
    this.stopTrack(type);
    const ctx = this.getContext();
    const trackGain = ctx.createGain();
    trackGain.gain.setValueAtTime(volume, ctx.currentTime);
    trackGain.connect(this.masterGain!);

    let stopFn = () => {};

    switch (type) {
      case 'brown-noise':
        stopFn = this.createBrownNoise(ctx, trackGain);
        break;
      case 'white-noise':
        stopFn = this.createWhiteNoise(ctx, trackGain);
        break;
      case 'binaural-alpha':
        stopFn = this.createBinauralAlpha(ctx, trackGain);
        break;
      case 'soft-rain':
        stopFn = this.createRainNoise(ctx, trackGain);
        break;
      case 'library-cafe':
        stopFn = this.createCafeNoise(ctx, trackGain);
        break;
      case 'clock-tick':
        stopFn = this.createClockTick(ctx, trackGain);
        break;
    }

    this.activeNodes.set(type, { gainNode: trackGain, stop: stopFn });
  }

  public stopTrack(type: AmbientSoundType) {
    const active = this.activeNodes.get(type);
    if (active) {
      try {
        active.stop();
        active.gainNode.disconnect();
      } catch (err) {
        console.error('Error stopping track', err);
      }
      this.activeNodes.delete(type);
      this.scheduleIdleSuspend();
    }
  }

  public stopAll() {
    for (const [type] of this.activeNodes) {
      this.stopTrack(type);
    }
    this.scheduleIdleSuspend();
  }

  public isTrackPlaying(type: AmbientSoundType): boolean {
    return this.activeNodes.has(type);
  }

  // --- Synthesis Helpers (cached buffers + complete node disconnection) ---

  private getOrCreateBuffer(
    ctx: AudioContext,
    cacheKey: string,
    fillFn: (output: Float32Array, bufferSize: number) => void
  ): AudioBuffer {
    const cached = this.cachedNoiseBuffers.get(cacheKey);
    if (cached && cached.sampleRate === ctx.sampleRate) {
      return cached;
    }
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    fillFn(noiseBuffer.getChannelData(0), bufferSize);
    this.cachedNoiseBuffers.set(cacheKey, noiseBuffer);
    return noiseBuffer;
  }

  private createBrownNoise(ctx: AudioContext, destination: AudioNode): () => void {
    const noiseBuffer = this.getOrCreateBuffer(ctx, 'brown', (output, bufferSize) => {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5;
      }
    });

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;

    source.connect(filter);
    filter.connect(destination);
    source.start();

    return () => {
      try {
        source.stop();
        source.disconnect();
        filter.disconnect();
      } catch {}
    };
  }

  private createWhiteNoise(ctx: AudioContext, destination: AudioNode): () => void {
    const noiseBuffer = this.getOrCreateBuffer(ctx, 'white', (output, bufferSize) => {
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.15;
      }
    });

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.6;

    source.connect(filter);
    filter.connect(destination);
    source.start();

    return () => {
      try {
        source.stop();
        source.disconnect();
        filter.disconnect();
      } catch {}
    };
  }

  private createBinauralAlpha(ctx: AudioContext, destination: AudioNode): () => void {
    const baseFreq = 210;
    const beatFreq = 10.5;

    const merger = ctx.createChannelMerger(2);

    const oscLeft = ctx.createOscillator();
    oscLeft.type = 'sine';
    oscLeft.frequency.value = baseFreq;

    const oscRight = ctx.createOscillator();
    oscRight.type = 'sine';
    oscRight.frequency.value = baseFreq + beatFreq;

    const gainL = ctx.createGain();
    const gainR = ctx.createGain();
    gainL.gain.value = 0.25;
    gainR.gain.value = 0.25;

    oscLeft.connect(gainL);
    gainL.connect(merger, 0, 0);

    oscRight.connect(gainR);
    gainR.connect(merger, 0, 1);

    merger.connect(destination);

    oscLeft.start();
    oscRight.start();

    return () => {
      try {
        oscLeft.stop();
        oscRight.stop();
        oscLeft.disconnect();
        oscRight.disconnect();
        gainL.disconnect();
        gainR.disconnect();
        merger.disconnect();
      } catch {}
    };
  }

  private createRainNoise(ctx: AudioContext, destination: AudioNode): () => void {
    const noiseBuffer = this.getOrCreateBuffer(ctx, 'rain', (output, bufferSize) => {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        output[i] *= 0.11;
        b6 = white * 0.115926;
      }
    });

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;

    rainSource.connect(filter);
    filter.connect(destination);
    rainSource.start();

    return () => {
      try {
        rainSource.stop();
        rainSource.disconnect();
        filter.disconnect();
      } catch {}
    };
  }

  private createCafeNoise(ctx: AudioContext, destination: AudioNode): () => void {
    const buffer = this.getOrCreateBuffer(ctx, 'cafe', (data, bufferSize) => {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.18;
      }
    });

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 650;
    bandpass.Q.value = 1.2;

    noise.connect(bandpass);
    bandpass.connect(destination);
    noise.start();

    return () => {
      try {
        noise.stop();
        noise.disconnect();
        bandpass.disconnect();
      } catch {}
    };
  }

  private createClockTick(ctx: AudioContext, destination: AudioNode): () => void {
    let timer: number | null = null;
    let isTicking = true;

    const tick = () => {
      if (!isTicking) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.03);

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);

        osc.connect(gain);
        gain.connect(destination);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {}
        };

        osc.start();
        osc.stop(ctx.currentTime + 0.035);
      } catch {}

      timer = window.setTimeout(tick, 1000);
    };

    tick();

    return () => {
      isTicking = false;
      if (timer) clearTimeout(timer);
    };
  }

  public playFlipTick(volume = 0.22) {
    if (this.masterVolume <= 0) return;
    try {
      const ctx = this.getContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // Sharp mechanical tactile snap
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.035);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, ctx.currentTime);
      filter.Q.setValueAtTime(2.5, ctx.currentTime);

      const effectiveVol = Math.max(0.01, volume * this.masterVolume);
      gain.gain.setValueAtTime(effectiveVol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain || ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {}
        this.scheduleIdleSuspend();
      };

      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {}
  }
}

export const soundEngine = new SoundEngine();
