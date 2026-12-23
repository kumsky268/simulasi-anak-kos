const BGM_STORAGE_KEY = 'sak_bgm_enabled';
const LEGACY_BGM_STORAGE_KEY = 'simulasi_anak_kos_bgm_on';

// Warm cozy lofi/acoustic chord progression (Cmaj7 -> Am7 -> Fmaj7 -> G6) in Hz
const BGM_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
];

const BGM_MELODY_NOTES: number[] = [
  523.25, 659.25, 587.33, 493.88,
  523.25, 440.0, 392.0, 440.0,
  523.25, 659.25, 783.99, 659.25,
  587.33, 523.25, 493.88, 392.0,
];

class CozySoundFX {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmAudioEl: HTMLAudioElement | null = null;
  private externalBgmUrl: string | null = null;
  private listenersBound = false;

  // Lightweight Web Audio rain ambience (outdoor crisp vs indoor muffled)
  private rainBuffer: AudioBuffer | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainWanted = false;
  private rainMuffled = false;

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this._muted = val;
    if (val) {
      this.stopRainNodes();
    } else if (this.rainWanted) {
      this.syncRainAmbience();
    }
  }

  constructor() {
    this.bgmEnabled = this.readStoredBgmPref();
    this.bindLifecycleListeners();
  }

  private readStoredBgmPref(): boolean {
    if (typeof window === 'undefined') return true;
    try {
      const val =
        window.localStorage.getItem(BGM_STORAGE_KEY) ??
        window.localStorage.getItem(LEGACY_BGM_STORAGE_KEY);
      if (val === null) return true;
      return val === '1' || val === 'true';
    } catch {
      return true;
    }
  }

  private bindLifecycleListeners() {
    if (this.listenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersBound = true;

    const unlockAndStart = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmEnabled && !document.hidden) {
        this.startBgmLoop();
      }
      if (this.rainWanted && !this._muted && !document.hidden) {
        this.syncRainAmbience();
      }
    };
    window.addEventListener('pointerdown', unlockAndStart, { passive: true });
    window.addEventListener('touchend', unlockAndStart, { passive: true });
    window.addEventListener('click', unlockAndStart, { passive: true });
    window.addEventListener('keydown', unlockAndStart, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseBgmForBackground();
        this.stopRainNodes();
      } else {
        if (this.bgmEnabled) {
          this.startBgmLoop();
        }
        if (this.rainWanted && !this._muted) {
          this.syncRainAmbience();
        }
      }
    });
  }

  private ensureAudioContext(ignoreSfxMute = false): AudioContext | null {
    if (!ignoreSfxMute && this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  /** Optional hook to swap in an external .mp3 BGM track later */
  public setExternalBgmUrl(url: string | null) {
    this.externalBgmUrl = url;
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause();
      this.bgmAudioEl = null;
    }
    if (this.bgmEnabled && typeof document !== 'undefined' && !document.hidden) {
      this.stopSynthTimer();
      this.startBgmLoop();
    }
  }

  /**
   * SFX hujan ringan berbasis Web Audio pink-noise loop:
   * - muffled = false (outdoor): suara hujan segar lembut (~2500 Hz)
   * - muffled = true  (interior): suara hujan meredam di balik atap & jendela (~650 Hz)
   * Selalu menghormati status `muted` & background tab.
   */
  public setRainAmbience(active: boolean, muffled = false) {
    this.rainWanted = active;
    this.rainMuffled = muffled;
    this.syncRainAmbience();
  }

  public setInteriorRainAmbience(active: boolean, muffled = true) {
    this.setRainAmbience(active, muffled);
  }

  private ensureRainBuffer(ctx: AudioContext): AudioBuffer {
    if (this.rainBuffer && this.rainBuffer.sampleRate === ctx.sampleRate) {
      return this.rainBuffer;
    }
    const durationSec = 2.5;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet pink-noise approximation (hangat, tidak menusuk telinga)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, sample));
    }

    // Crossfade ujung buffer agar loop 100% mulus tanpa bunyi klik
    const fadeSamples = Math.min(2048, Math.floor(length * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      data[length - fadeSamples + i] = data[length - fadeSamples + i] * (1 - t) + data[i] * t;
    }

    this.rainBuffer = buffer;
    return buffer;
  }

  private syncRainAmbience() {
    if (!this.rainWanted || this._muted || (typeof document !== 'undefined' && document.hidden)) {
      this.stopRainNodes();
      return;
    }

    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const targetFreq = this.rainMuffled ? 650 : 2500;
    const targetGain = this.rainMuffled ? 0.036 : 0.062;
    const now = ctx.currentTime;

    if (this.rainSource && this.rainFilter && this.rainGain) {
      this.rainFilter.frequency.cancelScheduledValues(now);
      this.rainFilter.frequency.setValueAtTime(this.rainFilter.frequency.value, now);
      this.rainFilter.frequency.linearRampToValueAtTime(targetFreq, now + 0.35);

      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setValueAtTime(this.rainGain.gain.value, now);
      this.rainGain.gain.linearRampToValueAtTime(targetGain, now + 0.35);
      return;
    }

    try {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureRainBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(targetFreq, now);
      filter.Q.setValueAtTime(0.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(targetGain, now + 0.45);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.rainSource = src;
      this.rainFilter = filter;
      this.rainGain = gain;
    } catch {
      this.stopRainNodes();
    }
  }

  private stopRainNodes() {
    if (this.rainSource) {
      try {
        this.rainSource.stop();
        this.rainSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.rainSource = null;
    }
    if (this.rainFilter) {
      try {
        this.rainFilter.disconnect();
      } catch {
        // Ignore
      }
      this.rainFilter = null;
    }
    if (this.rainGain) {
      try {
        this.rainGain.disconnect();
      } catch {
        // Ignore
      }
      this.rainGain = null;
    }
  }

  public setBgmEnabled(enabled: boolean) {
    this.bgmEnabled = enabled;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(BGM_STORAGE_KEY, enabled ? '1' : '0');
        window.localStorage.setItem(LEGACY_BGM_STORAGE_KEY, enabled ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
    }
    if (enabled) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  public startBgmLoop() {
    if (!this.bgmEnabled) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    // External MP3 path if configured
    if (this.externalBgmUrl && typeof Audio !== 'undefined') {
      if (!this.bgmAudioEl) {
        this.bgmAudioEl = new Audio(this.externalBgmUrl);
        this.bgmAudioEl.loop = true;
        this.bgmAudioEl.volume = 0.25;
      }
      this.bgmAudioEl.play().catch(() => {});
      return;
    }

    if (this.bgmTimer !== null) return;
    const ctx = this.ensureAudioContext(true);
    if (!ctx) return;

    const tickBgmStep = () => {
      if (!this.bgmEnabled || (typeof document !== 'undefined' && document.hidden)) {
        this.stopSynthTimer();
        return;
      }
      const audioCtx = this.ensureAudioContext(true);
      if (!audioCtx || audioCtx.state !== 'running') return;

      const step = this.bgmStep++;
      const chordIdx = Math.floor(step / 4) % BGM_CHORDS.length;
      const beatInBar = step % 4;
      const now = audioCtx.currentTime;

      // Soft warm lofi pad on beat 0 of each bar
      if (beatInBar === 0) {
        const chord = BGM_CHORDS[chordIdx];
        chord.forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const filter = audioCtx.createBiquadFilter();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.03);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(880, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.011, now + 0.18);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + i * 0.03);
          osc.stop(now + 2.45);
        });
      }

      // Gentle acoustic pluck melody every beat (resting softly on beat 3 occasionally)
      if (beatInBar !== 3 || step % 8 === 7) {
        const noteFreq = BGM_MELODY_NOTES[step % BGM_MELODY_NOTES.length];
        const osc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.018, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.6);
      }
    };

    tickBgmStep();
    this.bgmTimer = window.setInterval(tickBgmStep, 640);
  }

  private stopSynthTimer() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private pauseBgmForBackground() {
    this.stopSynthTimer();
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause();
    }
  }

  public stopBgmLoop() {
    this.stopSynthTimer();
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause();
      this.bgmAudioEl.currentTime = 0;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureAudioContext(false);
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public tap() {
    this.playTone(520, 0.07, 'triangle', 0.06);
  }

  public step() {
    this.playTone(190 + Math.random() * 35, 0.04, 'sine', 0.025);
  }

  public coin() {
    this.playTone(784, 0.09, 'triangle', 0.07, 0);
    this.playTone(1046.5, 0.14, 'triangle', 0.07, 0.07);
  }

  public heart() {
    this.playTone(587.3, 0.1, 'sine', 0.07, 0);
    this.playTone(740, 0.1, 'sine', 0.07, 0.08);
    this.playTone(880, 0.18, 'sine', 0.07, 0.16);
  }

  public chat() {
    this.playTone(660, 0.08, 'sine', 0.06, 0);
    this.playTone(880, 0.1, 'sine', 0.05, 0.06);
  }

  public door() {
    this.playTone(320, 0.08, 'triangle', 0.06, 0);
    this.playTone(440, 0.11, 'triangle', 0.05, 0.06);
  }

  public sleep() {
    this.playTone(392, 0.22, 'sine', 0.06, 0);
    this.playTone(329.6, 0.26, 'sine', 0.06, 0.16);
    this.playTone(261.6, 0.35, 'sine', 0.05, 0.34);
  }

  public morningChime() {
    this.playTone(523.25, 0.14, 'sine', 0.06, 0);
    this.playTone(659.25, 0.16, 'sine', 0.06, 0.1);
    this.playTone(783.99, 0.24, 'triangle', 0.07, 0.2);
  }

  public typeKey() {
    this.playTone(560 + Math.random() * 180, 0.032, 'triangle', 0.032);
  }

  public fanfare() {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.1);
    this.playTone(783.99, 0.12, 'triangle', 0.08, 0.2);
    this.playTone(1046.5, 0.32, 'triangle', 0.09, 0.3);
  }

  public pop() {
    this.playTone(620, 0.055, 'sine', 0.075, 0);
    this.playTone(880, 0.08, 'triangle', 0.06, 0.045);
  }

  public errorBuzz() {
    this.playTone(230, 0.11, 'sawtooth', 0.045, 0);
    this.playTone(185, 0.14, 'triangle', 0.05, 0.08);
  }

  public tokenBeep() {
    this.playTone(2050, 0.08, 'sine', 0.032, 0);
    this.playTone(2050, 0.08, 'sine', 0.032, 0.15);
  }
}

export const soundFX = new CozySoundFX();
