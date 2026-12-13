import type { AudioCueKey } from '../types/game';
import { customAudioStore } from './customAudioStore';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private themeAudioEl: HTMLAudioElement | null = null;
  private synthThemeInterval: number | null = null;
  private themePlaying = false;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async unlock(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      // Play a tiny silent buffer to satisfy strict autoplay policies
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      this.unlocked = true;
      return true;
    } catch {
      return false;
    }
  }

  isUnlocked(): boolean {
    return this.unlocked && this.ctx?.state === 'running';
  }

  isThemePlaying(): boolean {
    return this.themePlaying;
  }

  async play(cue: AudioCueKey | 'tick'): Promise<void> {
    await customAudioStore.init();

    if (cue === 'theme') {
      this.toggleTheme(!this.themePlaying);
      return;
    }

    // Priority 1: Custom uploaded audio clip
    if (cue !== 'tick') {
      const custom = customAudioStore.getClip(cue);
      if (custom?.dataUrl) {
        try {
          const audio = new Audio(custom.dataUrl);
          audio.volume = 0.92;
          await audio.play();
          this.unlocked = true;
          return;
        } catch {
          // Fall back to synthesizer if playback fails
        }
      }
    }

    // Priority 2: Web Audio API synthesizer
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;

    switch (cue) {
      case 'ding':
        this.synthDing(ctx);
        break;
      case 'buzzer':
        this.synthBuzzer(ctx);
        break;
      case 'repeat':
        this.synthRepeat(ctx);
        break;
      case 'zero':
        this.synthZero(ctx);
        break;
      case 'faceoff':
        this.synthFaceoff(ctx);
        break;
      case 'timesUp':
        this.synthTimesUp(ctx);
        break;
      case 'win':
        this.synthWin(ctx);
        break;
      case 'tick':
        this.synthTick(ctx);
        break;
    }
  }

  async toggleTheme(shouldPlay: boolean): Promise<void> {
    await customAudioStore.init();
    if (!shouldPlay) {
      this.stopTheme();
      return;
    }

    this.stopTheme();
    this.themePlaying = true;

    const customTheme = customAudioStore.getClip('theme');
    if (customTheme?.dataUrl) {
      try {
        const audio = new Audio(customTheme.dataUrl);
        audio.loop = true;
        audio.volume = 0.55;
        await audio.play();
        this.themeAudioEl = audio;
        this.unlocked = true;
        return;
      } catch {
        // Fallback to synth loop
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    this.startSynthThemeLoop(ctx);
  }

  stopTheme(): void {
    this.themePlaying = false;
    if (this.themeAudioEl) {
      this.themeAudioEl.pause();
      this.themeAudioEl.currentTime = 0;
      this.themeAudioEl = null;
    }
    if (this.synthThemeInterval !== null) {
      window.clearInterval(this.synthThemeInterval);
      this.synthThemeInterval = null;
    }
  }

  // --- Web Audio API Synthesized Game-Show Cues ---

  private synthDing(ctx: AudioContext) {
    const now = ctx.currentTime;
    const strikeBell = (startTime: number, baseFreq: number, peakGain: number) => {
      const partials = [1, 2.0, 3.01, 4.18];
      partials.forEach((ratio, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(baseFreq * ratio, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(
          peakGain / (idx + 1),
          startTime + 0.01
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.72);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.75);
      });
    };
    // Double-struck tubular chime bell
    strikeBell(now, 1046.5, 0.34); // C6
    strikeBell(now + 0.085, 1318.5, 0.28); // E6
  }

  private synthBuzzer(ctx: AudioContext) {
    const now = ctx.currentTime;
    const duration = 0.65;
    const freqs = [92, 98.5, 146.8];
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);

    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.32, now + 0.02);
    master.gain.setValueAtTime(0.32, now + duration - 0.1);
    master.gain.exponentialRampToValueAtTime(0.001, now + duration);

    filter.connect(master);
    master.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }

  private synthRepeat(ctx: AudioContext) {
    const now = ctx.currentTime;
    const burst = (start: number) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(165, start);
      osc2.frequency.setValueAtTime(174, start);
      gain.gain.setValueAtTime(0.24, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + 0.18);
      osc2.stop(start + 0.18);
    };
    burst(now);
    burst(now + 0.2);
  }

  private synthZero(ctx: AudioContext) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.34);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  private synthFaceoff(ctx: AudioContext) {
    const now = ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }

  private synthTimesUp(ctx: AudioContext) {
    const now = ctx.currentTime;
    const duration = 0.9;
    const freqs = [220, 277.18, 329.63];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    gain.gain.setValueAtTime(0.28, now + duration - 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    filter.connect(gain);
    gain.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }

  private synthWin(ctx: AudioContext) {
    const now = ctx.currentTime;
    const arpeggio = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const timings = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    const lengths = [0.16, 0.16, 0.16, 0.22, 0.16, 0.65];

    arpeggio.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + timings[i]);
      osc2.frequency.setValueAtTime(freq * 0.5, now + timings[i]);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now + timings[i]);

      const t = now + timings[i];
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + lengths[i]);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc2.start(t);
      osc.stop(t + lengths[i] + 0.05);
      osc2.stop(t + lengths[i] + 0.05);
    });
  }

  private synthTick(ctx: AudioContext) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  private startSynthThemeLoop(ctx: AudioContext) {
    // Funky retro game-show bass & brass groove (120 BPM, 8th-note steps)
    const bassLine = [130.81, 0, 155.56, 164.81, 196.0, 0, 174.61, 196.0];
    const brassHits = [0, 0, 523.25, 0, 659.25, 0, 587.33, 0];
    let step = 0;

    const playStep = () => {
      if (!this.themePlaying) return;
      const now = ctx.currentTime;
      const bass = bassLine[step % bassLine.length];
      const brass = brassHits[step % brassHits.length];

      if (bass > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bass, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      if (brass > 0) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(brass, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      }

      step++;
    };

    playStep();
    this.synthThemeInterval = window.setInterval(playStep, 250);
  }
}

export const soundEngine = new SoundEngine();
