// Hybrid Audio Engine for SUMI-NO-SHIRO V3
// Tries local files in /audio/ first (MP3), silently falls back to procedural Web Audio API synth.

type SfxKey = 'sfx_build' | 'sfx_merge' | 'sfx_hit' | 'sfx_victory';
type BgmKey = 'bgm_sanctuary' | 'bgm_expedition';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.45;
  private ambientEnabled = false;
  private ambientTimer: number | null = null;

  // Hybrid local audio file cache
  private fileAvailability: Record<string, 'unknown' | 'available' | 'missing'> = {};
  private bgmAudio: HTMLAudioElement | null = null;
  private currentBgmKey: BgmKey = 'bgm_sanctuary';

  private readonly kotoScale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tryPlayCustomSfx(key: SfxKey, fallback: () => void) {
    if (this.muted) return;
    const status = this.fileAvailability[key] ?? 'unknown';
    if (status === 'missing') {
      fallback();
      return;
    }

    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${key}.mp3`);
    audio.volume = this.volume;
    audio.addEventListener('error', () => {
      this.fileAvailability[key] = 'missing';
      fallback();
    });
    audio.addEventListener('canplaythrough', () => {
      this.fileAvailability[key] = 'available';
    });
    audio.play().catch(() => {
      this.fileAvailability[key] = 'missing';
      fallback();
    });
  }

  public setBgmMode(mode: 'sanctuary' | 'expedition') {
    const key: BgmKey = mode === 'sanctuary' ? 'bgm_sanctuary' : 'bgm_expedition';
    if (this.currentBgmKey === key) return;
    this.currentBgmKey = key;
    if (this.ambientEnabled) {
      this.stopAmbient();
      this.startAmbientLoop();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.bgmAudio) {
      this.bgmAudio.muted = muted;
    }
    if (muted) {
      this.stopAmbient();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.volume * 0.65;
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public isAmbientEnabled(): boolean {
    return this.ambientEnabled;
  }

  public toggleAmbient(enable?: boolean): boolean {
    const target = enable !== undefined ? enable : !this.ambientEnabled;
    this.ambientEnabled = target;
    if (target) {
      this.ensureContext();
      this.startAmbientLoop();
    } else {
      this.stopAmbient();
    }
    return this.ambientEnabled;
  }

  private startAmbientLoop() {
    if (this.ambientTimer !== null || this.bgmAudio) return;

    const bgmKey = this.currentBgmKey;
    const status = this.fileAvailability[bgmKey] ?? 'unknown';

    if (status !== 'missing') {
      const audio = new Audio(`${import.meta.env.BASE_URL}audio/${bgmKey}.mp3`);
      audio.loop = true;
      audio.volume = this.volume * 0.65;
      audio.muted = this.muted;
      audio.addEventListener('error', () => {
        this.fileAvailability[bgmKey] = 'missing';
        this.bgmAudio = null;
        if (this.ambientEnabled) this.startProceduralKoto();
      });
      audio.addEventListener('canplaythrough', () => {
        this.fileAvailability[bgmKey] = 'available';
      });
      this.bgmAudio = audio;
      audio.play().catch(() => {
        this.fileAvailability[bgmKey] = 'missing';
        this.bgmAudio = null;
        if (this.ambientEnabled) this.startProceduralKoto();
      });
      return;
    }

    this.startProceduralKoto();
  }

  private startProceduralKoto() {
    if (this.ambientTimer !== null) return;
    const scheduleNext = () => {
      if (!this.ambientEnabled) return;
      if (!this.muted) {
        this.playKotoPluck(
          this.kotoScale[Math.floor(Math.random() * this.kotoScale.length)],
          0.14
        );
      }
      const delay = 1400 + Math.random() * 2400;
      this.ambientTimer = window.setTimeout(scheduleNext, delay);
    };
    scheduleNext();
  }

  private stopAmbient() {
    if (this.ambientTimer !== null) {
      window.clearTimeout(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.bgmAudio) {
      this.bgmAudio.pause();
      this.bgmAudio = null;
    }
  }

  private playKotoPluck(freq: number, gainLevel = 0.16) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.5, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, now + 1.6);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 2.1);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.15);
    osc2.stop(now + 2.15);
  }

  public playBrushAndTaiko() {
    this.tryPlayCustomSfx('sfx_build', () => this.synthBrushAndTaiko());
  }

  private synthBrushAndTaiko() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1600, now);
    bandpass.Q.setValueAtTime(1.5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);

    const osc = ctx.createOscillator();
    const taikoGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);

    taikoGain.gain.setValueAtTime(0.45, now);
    taikoGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(taikoGain);
    taikoGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  public playSuzuMerge(rank = 2) {
    this.tryPlayCustomSfx('sfx_merge', () => this.synthSuzuMerge(rank));
  }

  private synthSuzuMerge(rank = 2) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const baseFreq = 523.25 * Math.pow(1.12, Math.max(0, rank - 1));
    const partials = [1, 2.0, 2.756];

    partials.forEach((mult, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * mult, now);

      const amp = 0.22 / (idx + 1);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.85 - idx * 0.15);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  public playCombatHit(heavy = false) {
    this.tryPlayCustomSfx('sfx_hit', () => this.synthCombatHit(heavy));
  }

  private synthCombatHit(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 180 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 55 : 95, now + 0.08);

    gain.gain.setValueAtTime(heavy ? 0.14 : 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playBossRoar() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.75);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.75);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.35, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.88);
  }

  public playPentatonicFanfare() {
    this.tryPlayCustomSfx('sfx_victory', () => this.synthPentatonicFanfare());
  }

  private synthPentatonicFanfare() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const notes = [293.66, 392.0, 440.0, 587.33, 659.25];
    notes.forEach((freq, idx) => {
      window.setTimeout(() => {
        this.playKotoPluck(freq, 0.16);
      }, idx * 85);
    });
  }

  public playDragonStroke() {
    this.synthBrushAndTaiko();
    this.synthPentatonicFanfare();
  }
}

export const soundEngine = new SoundEngine();
