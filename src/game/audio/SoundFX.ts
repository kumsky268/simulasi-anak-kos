const BGM_STORAGE_KEY = 'sak_bgm_enabled';
const LEGACY_BGM_STORAGE_KEY = 'simulasi_anak_kos_bgm_on';

export type BgmMood =
  | 'title'
  | 'create'
  | 'day'
  | 'evening'
  | 'night'
  | 'pasar'
  | 'cafe'
  | 'romantic'
  | 'tense'
  | 'minigame';
export type BgmDuckMode = 'normal' | 'ducked' | 'silent';

interface BgmMoodConfig {
  bpm: number;
  filterHz: number;
  chords: number[][]; // 8-bar progression in Hz
  bass: number[]; // root per bar in Hz
  melodyA: (number | null)[]; // 16 eighth-note slots (2 bars cycle)
  melodyB: (number | null)[];
  kickSteps: number[]; // 0..7 eighth-note slots per bar
  hatSteps: number[];
  rimSteps: number[];
  chordGain: number;
  bassGain: number;
  leadGain: number;
  drumGain: number;
  vinyl: boolean;
}

const BGM_MOODS: Record<BgmMood, BgmMoodConfig> = {
  // Title Menu: signature nostalgic warm G-major Rhodes & music-box theme
  title: {
    bpm: 86,
    filterHz: 1620,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [293.66, 369.99, 440.0, 523.25], // D7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [164.81, 196.0, 246.94, 329.63], // Em9
      [220.0, 261.63, 329.63, 392.0], // Am7
      [293.66, 329.63, 392.0, 440.0], // D9sus4
    ],
    bass: [98.0, 82.41, 130.81, 146.83, 123.47, 82.41, 110.0, 146.83],
    melodyA: [587.33, null, 739.99, null, 783.99, null, 659.25, null, 587.33, null, 493.88, null, 440.0, null, null, null],
    melodyB: [783.99, null, 739.99, null, 659.25, null, 587.33, null, 493.88, null, 587.33, null, 659.25, null, 587.33, null],
    kickSteps: [0],
    hatSteps: [4],
    rimSteps: [],
    chordGain: 0.024,
    bassGain: 0.036,
    leadGain: 0.028,
    drumGain: 0.022,
    vinyl: false,
  },
  // Character Creator: bright playful F-major creative dress-up groove
  create: {
    bpm: 98,
    filterHz: 1950,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 329.63, 392.0, 466.16], // C7
    ],
    bass: [87.31, 98.0, 110.0, 116.54, 87.31, 146.83, 98.0, 130.81],
    melodyA: [523.25, null, 587.33, 698.46, null, 659.25, 587.33, null, 523.25, null, 440.0, null, 523.25, null, 587.33, null],
    melodyB: [698.46, null, 659.25, null, 587.33, 523.25, 440.0, null, 466.16, null, 523.25, null, 587.33, null, 523.25, null],
    kickSteps: [0, 4],
    hatSteps: [0, 2, 4, 6],
    rimSteps: [2, 6],
    chordGain: 0.021,
    bassGain: 0.036,
    leadGain: 0.025,
    drumGain: 0.036,
    vinyl: false,
  },
  // Day: cozy indie morning-afternoon lo-fi groove (C major)
  day: {
    bpm: 92,
    filterHz: 1900,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [246.94, 293.66, 392.0, 493.88], // G/B
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [220.0, 261.63, 329.63, 493.88], // Am9
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
    ],
    bass: [130.81, 146.83, 123.47, 110.0, 87.31, 110.0, 146.83, 98.0],
    melodyA: [659.25, null, 587.33, 523.25, null, 659.25, 783.99, null, 659.25, null, 523.25, null, 587.33, null, null, 493.88],
    melodyB: [523.25, null, 659.25, null, 783.99, 659.25, 587.33, null, 440.0, null, 523.25, null, 493.88, 440.0, 392.0, null],
    kickSteps: [0, 5],
    hatSteps: [0, 2, 4, 6, 7],
    rimSteps: [2, 6],
    chordGain: 0.02,
    bassGain: 0.038,
    leadGain: 0.022,
    drumGain: 0.042,
    vinyl: false,
  },
  // Evening / Golden Hour (16:00–18:59): warm sunset jazz-lofi (Eb major)
  evening: {
    bpm: 82,
    filterHz: 1420,
    chords: [
      [311.13, 392.0, 466.16, 587.33], // Ebmaj7
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [207.65, 261.63, 311.13, 392.0], // Abmaj7
      [233.08, 293.66, 349.23, 415.3], // Bb7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [174.61, 207.65, 261.63, 311.13], // Fm7
      [233.08, 261.63, 311.13, 349.23], // Bb9sus4
    ],
    bass: [155.56, 130.81, 103.83, 116.54, 98.0, 130.81, 87.31, 116.54],
    melodyA: [622.25, null, 587.33, null, 466.16, null, 523.25, null, 466.16, null, 392.0, null, 415.3, null, null, null],
    melodyB: [466.16, null, 523.25, null, 587.33, null, 622.25, null, 523.25, null, 466.16, null, 392.0, null, null, null],
    kickSteps: [0, 5],
    hatSteps: [2, 6],
    rimSteps: [4],
    chordGain: 0.022,
    bassGain: 0.036,
    leadGain: 0.021,
    drumGain: 0.028,
    vinyl: true,
  },
  // Night (19:00–04:59): mellow sleepy lo-fi with subtle vinyl crackle (A minor)
  night: {
    bpm: 72,
    filterHz: 1120,
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [220.0, 261.63, 329.63, 493.88], // Am9
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
    ],
    bass: [110.0, 87.31, 130.81, 98.0, 110.0, 146.83, 82.41, 87.31],
    melodyA: [392.0, null, null, null, 440.0, null, 523.25, null, null, null, 493.88, null, 392.0, null, null, null],
    melodyB: [523.25, null, null, 440.0, 392.0, null, null, null, 329.63, null, null, 392.0, 329.63, null, null, null],
    kickSteps: [0],
    hatSteps: [4],
    rimSteps: [6],
    chordGain: 0.022,
    bassGain: 0.036,
    leadGain: 0.017,
    drumGain: 0.02,
    vinyl: true,
  },
  // Pasar Nawasena & Pasar Kaget: lively cheerful folk-pentatonic market groove (D major)
  pasar: {
    bpm: 106,
    filterHz: 2100,
    chords: [
      [293.66, 369.99, 440.0, 587.33], // Dadd9
      [196.0, 246.94, 293.66, 392.0], // G6
      [220.0, 277.18, 329.63, 440.0], // A
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 277.18, 329.63, 392.0], // A7
    ],
    bass: [146.83, 98.0, 110.0, 146.83, 123.47, 98.0, 82.41, 110.0],
    melodyA: [587.33, 659.25, 739.99, null, 880.0, null, 739.99, 659.25, 587.33, null, 493.88, 587.33, 659.25, null, 587.33, null],
    melodyB: [880.0, null, 739.99, 659.25, 587.33, 659.25, 739.99, null, 659.25, null, 587.33, 493.88, 440.0, null, 587.33, null],
    kickSteps: [0, 3, 4],
    hatSteps: [0, 2, 3, 4, 6, 7],
    rimSteps: [2, 6],
    chordGain: 0.019,
    bassGain: 0.039,
    leadGain: 0.026,
    drumGain: 0.044,
    vinyl: false,
  },
  // Kafe Kopi Senja, Warkop & Warteg: cozy bossa-lofi chill (F major)
  cafe: {
    bpm: 78,
    filterHz: 1350,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 329.63, 392.0, 466.16], // C7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [293.66, 369.99, 440.0, 523.25], // D7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [261.63, 293.66, 349.23, 466.16], // C9sus4
    ],
    bass: [87.31, 146.83, 98.0, 130.81, 110.0, 146.83, 98.0, 130.81],
    melodyA: [523.25, null, null, 587.33, 523.25, null, 440.0, null, 466.16, null, 440.0, null, 392.0, null, null, null],
    melodyB: [440.0, null, 523.25, null, 659.25, null, 587.33, null, 523.25, null, 466.16, null, 440.0, null, null, null],
    kickSteps: [0, 3, 6],
    hatSteps: [0, 2, 4, 6],
    rimSteps: [2, 5],
    chordGain: 0.022,
    bassGain: 0.036,
    leadGain: 0.02,
    drumGain: 0.026,
    vinyl: true,
  },
  // Romantic / Heart Events / Confessions / Emotional Cutscenes: tender dreamy Dmaj9, no drums
  romantic: {
    bpm: 74,
    filterHz: 1650,
    chords: [
      [293.66, 369.99, 440.0, 554.37], // Dmaj7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [220.0, 277.18, 329.63, 440.0], // Aadd9
      [185.0, 220.0, 277.18, 329.63], // F#m7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [220.0, 293.66, 329.63, 440.0], // Asus4
    ],
    bass: [146.83, 123.47, 98.0, 110.0, 92.5, 123.47, 98.0, 110.0],
    melodyA: [739.99, null, null, 659.25, 587.33, null, null, null, 493.88, null, 587.33, null, 659.25, null, null, null],
    melodyB: [880.0, null, 739.99, null, 659.25, null, 587.33, null, 554.37, null, 587.33, null, 739.99, null, null, null],
    kickSteps: [],
    hatSteps: [],
    rimSteps: [],
    chordGain: 0.025,
    bassGain: 0.032,
    leadGain: 0.024,
    drumGain: 0.0,
    vinyl: false,
  },
  // Tense / Klinik / Pass-out / Crisis: hushed emotional E-minor pulse
  tense: {
    bpm: 96,
    filterHz: 1080,
    chords: [
      [164.81, 196.0, 246.94, 293.66], // Em7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [246.94, 293.66, 369.99, 440.0], // Bm7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [185.0, 220.0, 261.63, 329.63], // F#m7b5
      [246.94, 311.13, 369.99, 440.0], // B7
    ],
    bass: [82.41, 110.0, 123.47, 82.41, 130.81, 110.0, 92.5, 123.47],
    melodyA: [329.63, null, null, 392.0, 369.99, null, null, null, 329.63, null, 293.66, null, 246.94, null, null, null],
    melodyB: [493.88, null, null, 440.0, 392.0, null, 369.99, null, 329.63, null, null, null, 293.66, null, null, null],
    kickSteps: [0, 2],
    hatSteps: [4, 6],
    rimSteps: [],
    chordGain: 0.022,
    bassGain: 0.038,
    leadGain: 0.018,
    drumGain: 0.03,
    vinyl: false,
  },
  // Minigame: upbeat bouncy lo-fi groove
  minigame: {
    bpm: 114,
    filterHz: 1980,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
      [261.63, 329.63, 392.0, 587.33], // Cadd9
      [196.0, 246.94, 293.66, 392.0], // G6
    ],
    bass: [130.81, 98.0, 110.0, 87.31, 146.83, 98.0, 130.81, 98.0],
    melodyA: [523.25, 659.25, 783.99, null, 659.25, null, 587.33, 523.25, 659.25, null, 783.99, null, 880.0, 783.99, 659.25, null],
    melodyB: [783.99, null, 659.25, 587.33, 523.25, null, 659.25, null, 587.33, 659.25, 783.99, null, 659.25, 523.25, 587.33, null],
    kickSteps: [0, 3, 4],
    hatSteps: [0, 1, 2, 3, 4, 5, 6, 7],
    rimSteps: [2, 6],
    chordGain: 0.017,
    bassGain: 0.04,
    leadGain: 0.025,
    drumGain: 0.052,
    vinyl: false,
  },
};

class CozySoundFX {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private bgmEnabled = true;
  private bgmMood: BgmMood = 'title';
  private pendingBgmMood: BgmMood | null = null;
  private bgmTransitioning = false;
  private bgmDuckMode: BgmDuckMode = 'normal';
  private bgmSchedulerTimer: number | null = null;
  private bgmFadeTimer: number | null = null;
  private bgmNextNoteTime = 0;
  private bgmStep = 0;
  private bgmAudioEl: HTMLAudioElement | null = null;
  private externalBgmUrl: string | null = null;
  private listenersBound = false;

  // Dedicated BGM audio bus nodes
  private bgmMasterGain: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private bgmFilter: BiquadFilterNode | null = null;
  private bgmDelay: DelayNode | null = null;
  private bgmDelayFb: GainNode | null = null;
  private bgmDelayWet: GainNode | null = null;
  private bgmNoiseBuffer: AudioBuffer | null = null;
  private vinylSource: AudioBufferSourceNode | null = null;
  private vinylGain: GainNode | null = null;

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
      this.stopSynthTimer();
      this.stopVinylCrackle();
      if (this.bgmAudioEl) {
        try {
          this.bgmAudioEl.pause();
        } catch {
          // Ignore pause errors
        }
      }
      if (this.ctx && this.bgmMasterGain) {
        try {
          const now = this.ctx.currentTime;
          this.bgmMasterGain.gain.cancelScheduledValues(now);
          this.bgmMasterGain.gain.setValueAtTime(0.0001, now);
        } catch {
          // Ignore gain errors
        }
      }
    } else {
      this.unlockAudio();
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

  private isContextInactive(ctx: AudioContext): boolean {
    const state = ctx.state as string;
    return state === 'suspended' || state === 'interrupted';
  }

  private playSilentUnlockTick(ctx: AudioContext) {
    try {
      const buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore if AudioContext is not ready yet
    }
  }

  private resumeContextSafely(ctx: AudioContext, withSilentTick = false) {
    try {
      if (this.isContextInactive(ctx)) {
        const res = ctx.resume();
        if (res && typeof res.then === 'function') {
          res
            .then(() => {
              if (withSilentTick && ctx.state === 'running') {
                this.playSilentUnlockTick(ctx);
              }
              if (
                this.bgmEnabled &&
                !this._muted &&
                typeof document !== 'undefined' &&
                !document.hidden
              ) {
                this.syncVinylCrackle();
              }
            })
            .catch(() => {});
        }
      } else if (withSilentTick && ctx.state === 'running') {
        this.playSilentUnlockTick(ctx);
      }
    } catch {
      // Never throw on restricted mobile audio policies
    }
  }

  private safePlayExternalBgm() {
    if (!this.bgmAudioEl) return;
    try {
      const p = this.bgmAudioEl.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch {
      // Ignore autoplay rejection
    }
  }

  /**
   * Safely unlocks/resumes Web Audio & BGM on iOS/iPadOS Safari user gesture or unmute.
   * Never throws or leaves an unhandled promise rejection.
   */
  public unlockAudio() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (document.hidden || this._muted) return;

    const ctx = this.ensureAudioContext(false);
    if (ctx) {
      this.resumeContextSafely(ctx, true);
    }

    if (this.bgmEnabled) {
      this.startBgmLoop();
      this.safePlayExternalBgm();
    }

    if (this.rainWanted) {
      this.syncRainAmbience();
    }
  }

  private bindLifecycleListeners() {
    if (this.listenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.listenersBound = true;

    const unlockAndStart = () => {
      this.unlockAudio();
    };
    window.addEventListener('pointerdown', unlockAndStart, { passive: true });
    window.addEventListener('touchstart', unlockAndStart, { passive: true });
    window.addEventListener('touchend', unlockAndStart, { passive: true });
    window.addEventListener('click', unlockAndStart, { passive: true });
    window.addEventListener('keydown', unlockAndStart, { passive: true });

    const resumeWhenVisible = () => {
      if (document.hidden || this._muted) return;
      if (this.ctx) {
        this.resumeContextSafely(this.ctx, false);
      }
      if (this.bgmEnabled) {
        this.startBgmLoop();
        this.safePlayExternalBgm();
      }
      if (this.rainWanted) {
        this.syncRainAmbience();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseBgmForBackground();
        this.stopRainNodes();
      } else {
        resumeWhenVisible();
      }
    });

    window.addEventListener('pageshow', () => {
      resumeWhenVisible();
    });

    window.addEventListener('focus', () => {
      resumeWhenVisible();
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
        try {
          this.ctx = new AudioCtx();
          this.ctx.onstatechange = () => {
            if (
              this.ctx &&
              this.ctx.state === 'running' &&
              this.bgmEnabled &&
              !this._muted &&
              typeof document !== 'undefined' &&
              !document.hidden
            ) {
              this.startBgmLoop();
            }
          };
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.isContextInactive(this.ctx)) {
      this.resumeContextSafely(this.ctx, false);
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
    if (enabled && !this._muted) {
      this.unlockAudio();
    } else {
      this.stopBgmLoop();
    }
  }

  private ensureBgmBus(ctx: AudioContext): BiquadFilterNode | null {
    if (this.bgmFilter && this.bgmMasterGain && this.bgmDuckGain) {
      return this.bgmFilter;
    }
    try {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = BGM_MOODS[this.bgmMood].filterHz;
      filter.Q.value = 0.65;

      const duckGain = ctx.createGain();
      duckGain.gain.value = this.getDuckTarget(this.bgmDuckMode);

      const masterGain = ctx.createGain();
      masterGain.gain.value = 1.0;

      // Subtle short room ambiance (tight enough to never echo across chord changes)
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.11;
      const delayFb = ctx.createGain();
      delayFb.gain.value = 0.08;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.05;

      filter.connect(duckGain);
      filter.connect(delay);
      delay.connect(delayFb);
      delayFb.connect(delay);
      delay.connect(delayWet);
      delayWet.connect(duckGain);

      duckGain.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.bgmFilter = filter;
      this.bgmDuckGain = duckGain;
      this.bgmMasterGain = masterGain;
      this.bgmDelay = delay;
      this.bgmDelayFb = delayFb;
      this.bgmDelayWet = delayWet;
      return filter;
    } catch {
      return null;
    }
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.bgmNoiseBuffer && this.bgmNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.bgmNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.bgmNoiseBuffer = buf;
    return buf;
  }

  private getDuckTarget(mode: BgmDuckMode): number {
    if (mode === 'silent') return 0.04;
    if (mode === 'ducked') return 0.38;
    return 1.0;
  }

  public getBgmMood(): BgmMood {
    return this.bgmMood;
  }

  public setBgmDuck(mode: BgmDuckMode) {
    this.bgmDuckMode = mode;
    if (!this.ctx || !this.bgmDuckGain) return;
    try {
      const now = this.ctx.currentTime;
      const target = this.getDuckTarget(mode);
      this.bgmDuckGain.gain.cancelScheduledValues(now);
      this.bgmDuckGain.gain.setTargetAtTime(target, now, 0.12);
    } catch {
      // Ignore
    }
    if (this.bgmAudioEl) {
      this.bgmAudioEl.volume = 0.25 * this.getDuckTarget(mode);
    }
  }

  public setBgmMood(mood: BgmMood) {
    if (mood === this.bgmMood && !this.bgmTransitioning) return;
    if (this.bgmTransitioning && this.pendingBgmMood === mood) return;
    this.pendingBgmMood = mood;

    if (this.bgmFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }

    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain || !this.bgmFilter || !this.bgmEnabled) {
      this.bgmMood = mood;
      this.pendingBgmMood = null;
      this.bgmTransitioning = false;
      this.bgmStep = 0;
      return;
    }

    // Pause scheduling immediately while fading out so old & new bars NEVER overlap!
    this.bgmTransitioning = true;
    try {
      const now = ctx.currentTime;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.setValueAtTime(Math.max(0.0001, this.bgmMasterGain.gain.value), now);
      this.bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.24);
    } catch {
      // Ignore
    }

    this.bgmFadeTimer = window.setTimeout(() => {
      this.bgmFadeTimer = null;
      if (this.pendingBgmMood) {
        this.bgmMood = this.pendingBgmMood;
        this.pendingBgmMood = null;
      }
      this.bgmStep = 0;
      this.bgmNextNoteTime = (this.ctx?.currentTime || 0) + 0.06;
      this.bgmTransitioning = false;
      if (this.ctx && this.bgmFilter) {
        const now = this.ctx.currentTime;
        this.bgmFilter.frequency.cancelScheduledValues(now);
        this.bgmFilter.frequency.setTargetAtTime(BGM_MOODS[this.bgmMood].filterHz, now, 0.2);
      }
      this.syncVinylCrackle();
      if (this.ctx && this.bgmMasterGain && this.bgmEnabled) {
        const now = this.ctx.currentTime;
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setValueAtTime(0.0001, now);
        this.bgmMasterGain.gain.linearRampToValueAtTime(1.0, now + 0.34);
      }
    }, 300);
  }

  private syncVinylCrackle() {
    const wantVinyl =
      this.bgmEnabled &&
      BGM_MOODS[this.bgmMood].vinyl &&
      typeof document !== 'undefined' &&
      !document.hidden;
    if (!wantVinyl) {
      this.stopVinylCrackle();
      return;
    }
    const ctx = this.ensureAudioContext(true);
    if (!ctx || ctx.state !== 'running') return;
    if (this.vinylSource) return;
    const bus = this.ensureBgmBus(ctx);
    if (!bus) return;
    try {
      const len = Math.floor(ctx.sampleRate * 2.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        // Ultra-sparse delicate vinyl ticks + soft floor
        const r = Math.random();
        data[i] = r < 0.0012 ? (Math.random() * 2 - 1) * 0.55 : (Math.random() * 2 - 1) * 0.018;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;

      const g = ctx.createGain();
      g.gain.value = 0.032;

      src.connect(hp);
      hp.connect(g);
      g.connect(this.bgmMasterGain || ctx.destination);
      src.start();
      this.vinylSource = src;
      this.vinylGain = g;
    } catch {
      this.stopVinylCrackle();
    }
  }

  private stopVinylCrackle() {
    if (this.vinylSource) {
      try {
        this.vinylSource.stop();
        this.vinylSource.disconnect();
      } catch {
        // Ignore
      }
      this.vinylSource = null;
    }
    if (this.vinylGain) {
      try {
        this.vinylGain.disconnect();
      } catch {
        // Ignore
      }
      this.vinylGain = null;
    }
  }

  private scheduleBgmStep(ctx: AudioContext, dest: AudioNode, time: number, step: number) {
    const cfg = BGM_MOODS[this.bgmMood];
    const eighthDur = 60 / cfg.bpm / 2;
    const barIdx = Math.floor(step / 8) % cfg.chords.length;
    const slotInBar = step % 8;
    const slotIn2Bar = step % 16;

    // 1. Warm Electric Piano (Rhodes-style: fundamental + gentle 2nd harmonic)
    const activeChord = cfg.chords[barIdx];
    if (slotInBar === 0 || (this.bgmMood === 'minigame' && slotInBar === 4)) {
      const dur = this.bgmMood === 'minigame' ? eighthDur * 3.0 : eighthDur * 5.8;
      activeChord.forEach((freq, i) => {
        const t = time + i * 0.018;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const g = ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 2, t);
        const harmG = ctx.createGain();
        harmG.gain.value = 0.14;

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(cfg.chordGain, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        osc1.connect(g);
        osc2.connect(harmG);
        harmG.connect(g);
        g.connect(dest);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + dur + 0.04);
        osc2.stop(t + dur + 0.04);
      });
    }

    // 2. Soft Bass following chord root
    if (slotInBar === 0 || (this.bgmMood === 'minigame' && slotInBar === 4)) {
      const root = cfg.bass[barIdx];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(root, time);
      const dur = eighthDur * (this.bgmMood === 'minigame' ? 2.8 : 5.4);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(cfg.bassGain, time + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }

    // 3. Gentle Pentatonic Lead / Pluck (harmonically guarded against semitone clashes)
    const phrase = Math.floor(step / 16) % 2 === 0 ? cfg.melodyA : cfg.melodyB;
    const rawNote = phrase[slotIn2Bar];
    if (rawNote) {
      // Prevent minor-2nd semitone clashes against any active chord tone across octaves
      let note = rawNote;
      const isSemitoneClash = (f: number) =>
        activeChord.some((cf) => {
          const semitones = Math.abs(12 * Math.log2(f / cf)) % 12;
          const dist = Math.min(semitones, 12 - semitones);
          return dist > 0.35 && dist < 1.35;
        });
      if (isSemitoneClash(note)) {
        // Snap smoothly to the nearest clean chord tone in the melody register
        const chordHi = activeChord.map((cf) => (cf < 360 ? cf * 2 : cf));
        note = chordHi.reduce((best, cand) =>
          Math.abs(cand - rawNote) < Math.abs(best - rawNote) ? cand : best
        );
      }

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, time);
      const dur = eighthDur * 1.45;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(cfg.leadGain, time + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }

    // 4. Lo-fi Percussion (soft kick, brushed shaker/hat, gentle rim)
    if (cfg.kickSteps.includes(slotInBar)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(cfg.drumGain * 1.45, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      osc.connect(g);
      g.connect(dest);
      osc.start(time);
      osc.stop(time + 0.18);
    }

    if (cfg.hatSteps.includes(slotInBar)) {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(cfg.drumGain * 0.35, time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      src.connect(hp);
      hp.connect(g);
      g.connect(dest);
      src.start(time);
      src.stop(time + 0.07);
    }

    if (cfg.rimSteps.includes(slotInBar)) {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(cfg.drumGain * 0.48, time + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(time);
      src.stop(time + 0.09);
    }
  }

  public startBgmLoop() {
    if (!this.bgmEnabled || this._muted) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    // External MP3 path if configured
    if (this.externalBgmUrl && typeof Audio !== 'undefined') {
      if (!this.bgmAudioEl) {
        this.bgmAudioEl = new Audio(this.externalBgmUrl);
        this.bgmAudioEl.loop = true;
        this.bgmAudioEl.volume = 0.25 * this.getDuckTarget(this.bgmDuckMode);
      }
      this.safePlayExternalBgm();
      return;
    }

    const ctx = this.ensureAudioContext(false);
    if (!ctx) return;
    if (this.isContextInactive(ctx)) {
      this.resumeContextSafely(ctx, false);
    }
    const bus = this.ensureBgmBus(ctx);
    if (!bus) return;

    if (this.bgmMasterGain) {
      try {
        const now = ctx.currentTime;
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setValueAtTime(
          Math.max(0.0001, this.bgmMasterGain.gain.value),
          now
        );
        this.bgmMasterGain.gain.linearRampToValueAtTime(1.0, now + 0.35);
      } catch {
        // Ignore gain scheduling errors
      }
    }
    this.syncVinylCrackle();

    if (this.bgmSchedulerTimer !== null) return;
    this.bgmNextNoteTime = ctx.currentTime + 0.06;

    // Lookahead scheduler: runs every 70ms, schedules 150ms ahead for rock-solid mobile timing
    const lookaheadSec = 0.15;
    this.bgmSchedulerTimer = window.setInterval(() => {
      if (!this.bgmEnabled || this._muted || (typeof document !== 'undefined' && document.hidden)) {
        this.stopSynthTimer();
        this.stopVinylCrackle();
        return;
      }
      if (this.bgmTransitioning) return;
      const audioCtx = this.ensureAudioContext(false);
      if (!audioCtx || audioCtx.state !== 'running') return;
      const dest = this.ensureBgmBus(audioCtx);
      if (!dest) return;

      const eighthDur = 60 / BGM_MOODS[this.bgmMood].bpm / 2;
      if (this.bgmNextNoteTime < audioCtx.currentTime - 0.1) {
        this.bgmNextNoteTime = audioCtx.currentTime + 0.04;
      }
      while (this.bgmNextNoteTime < audioCtx.currentTime + lookaheadSec) {
        this.scheduleBgmStep(audioCtx, dest, this.bgmNextNoteTime, this.bgmStep++);
        this.bgmNextNoteTime += eighthDur;
      }
    }, 70);
  }

  private stopSynthTimer() {
    if (this.bgmFadeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.bgmFadeTimer);
      this.bgmFadeTimer = null;
    }
    if (this.bgmSchedulerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmSchedulerTimer);
      this.bgmSchedulerTimer = null;
    }
  }

  private pauseBgmForBackground() {
    this.stopSynthTimer();
    this.stopVinylCrackle();
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause();
    }
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public stopBgmLoop() {
    this.stopSynthTimer();
    this.stopVinylCrackle();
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

  /**
   * Procedural gentle running-water SFX (filtered white noise) for bathing/washing.
   * Respects global mute state cleanly.
   */
  public playShowerWater(durationMs = 1500) {
    if (this._muted) return;
    const ctx = this.ensureAudioContext(false);
    if (!ctx) return;
    try {
      const durationSec = Math.max(0.4, durationMs / 1000);
      const length = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // Softly smoothed noise for natural water flow
        prev = prev * 0.65 + white * 0.35;
        data[i] = prev * 0.45;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1150;
      bandpass.Q.value = 0.7;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2600;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.18);
      gain.gain.setValueAtTime(0.14, now + Math.max(0.22, durationSec - 0.32));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      source.connect(bandpass);
      bandpass.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + durationSec + 0.02);
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }

  private lastSizzleAtMs = 0;

  /**
   * Short throttled stove sizzle noise burst (respects global mute).
   */
  public playCookSizzle() {
    if (this._muted) return;
    const nowMs = Date.now();
    if (nowMs - this.lastSizzleAtMs < 240) return;
    this.lastSizzleAtMs = nowMs;

    const ctx = this.ensureAudioContext(false);
    if (!ctx) return;
    try {
      const durationSec = 0.2;
      const length = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3600;
      bp.Q.value = 0.9;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      source.connect(hp);
      hp.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + durationSec + 0.02);
    } catch {
      // Ignore Web Audio errors
    }
  }

  /**
   * Plays a brief cheerful chime (perfect/normal) or comical low buzz (burnt).
   */
  public playCookResult(quality: 'perfect' | 'normal' | 'burnt') {
    if (quality === 'perfect') {
      this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
      this.playTone(659.25, 0.1, 'triangle', 0.08, 0.08);
      this.playTone(783.99, 0.12, 'triangle', 0.085, 0.16);
      this.playTone(1046.5, 0.28, 'triangle', 0.09, 0.25);
    } else if (quality === 'normal') {
      this.playTone(523.25, 0.1, 'sine', 0.07, 0);
      this.playTone(659.25, 0.18, 'sine', 0.07, 0.09);
    } else {
      this.playTone(220, 0.13, 'sawtooth', 0.045, 0);
      this.playTone(175, 0.16, 'triangle', 0.055, 0.11);
      this.playTone(138, 0.24, 'triangle', 0.05, 0.23);
    }
  }

  private mosquitoOsc: OscillatorNode | null = null;
  private mosquitoLfo: OscillatorNode | null = null;
  private mosquitoLfoGain: GainNode | null = null;
  private mosquitoFilter: BiquadFilterNode | null = null;
  private mosquitoGain: GainNode | null = null;

  /**
   * Soft, non-piercing singleton "ngiiing" mosquito buzz (Web Audio).
   * Always guarded so nodes never stack or leak.
   */
  public startMosquitoBuzz() {
    if (this._muted) return;
    if (this.mosquitoOsc) return;
    const ctx = this.ensureAudioContext(false);
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 640;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 5.2;

      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 55;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 700;
      filter.Q.value = 2.6;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.25);

      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      lfo.start(now);

      this.mosquitoOsc = osc;
      this.mosquitoLfo = lfo;
      this.mosquitoLfoGain = lfoGain;
      this.mosquitoFilter = filter;
      this.mosquitoGain = gain;
    } catch {
      this.stopMosquitoBuzz();
    }
  }

  public stopMosquitoBuzz() {
    try {
      if (this.mosquitoOsc) {
        this.mosquitoOsc.stop();
        this.mosquitoOsc.disconnect();
      }
      if (this.mosquitoLfo) {
        this.mosquitoLfo.stop();
        this.mosquitoLfo.disconnect();
      }
      this.mosquitoLfoGain?.disconnect();
      this.mosquitoFilter?.disconnect();
      this.mosquitoGain?.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
    this.mosquitoOsc = null;
    this.mosquitoLfo = null;
    this.mosquitoLfoGain = null;
    this.mosquitoFilter = null;
    this.mosquitoGain = null;
  }

  public playMosquitoSlap(hit: boolean) {
    if (this._muted) return;
    const ctx = this.ensureAudioContext(false);
    if (!ctx) return;
    try {
      const durationSec = hit ? 0.11 : 0.08;
      const length = Math.floor(ctx.sampleRate * durationSec);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * (hit ? 0.8 : 0.3);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = hit ? 1600 : 520;
      filter.Q.value = hit ? 1.1 : 0.8;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(hit ? 0.18 : 0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      source.stop(now + durationSec + 0.01);
    } catch {
      // Ignore Web Audio errors
    }
  }

  public playMosquitoResult(won: boolean) {
    if (won) {
      this.playTone(523.25, 0.1, 'sine', 0.075, 0);
      this.playTone(659.25, 0.1, 'sine', 0.075, 0.08);
      this.playTone(783.99, 0.22, 'triangle', 0.08, 0.16);
    } else {
      this.playTone(300, 0.14, 'triangle', 0.06, 0);
      this.playTone(235, 0.24, 'triangle', 0.055, 0.13);
    }
  }

  public playOjolOrderBell() {
    this.playTone(698.46, 0.1, 'sine', 0.075, 0);
    this.playTone(880.0, 0.2, 'triangle', 0.08, 0.09);
  }

  public playOjolMove() {
    this.playTone(380, 0.05, 'triangle', 0.04, 0);
    this.playTone(520, 0.055, 'sine', 0.035, 0.025);
  }

  public playOjolCoin() {
    this.playTone(987.77, 0.065, 'sine', 0.07, 0);
    this.playTone(1318.51, 0.13, 'triangle', 0.075, 0.05);
  }

  public playOjolCrash() {
    this.playTone(340, 0.09, 'sawtooth', 0.055, 0);
    this.playTone(145, 0.16, 'square', 0.045, 0.05);
  }

  private lastVoiceBlipMs = 0;

  /**
   * Short, cozy procedural voice blip per NPC character for VN typewriter.
   * Respects global mute, iOS unlock, and uses soft lowpass + envelope ramps.
   */
  public playVoiceBlip(speakerId?: string, mood?: string) {
    if (this._muted) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastVoiceBlipMs < 55) return;

    const ctx = this.ensureAudioContext(false);
    if (!ctx || ctx.state !== 'running') return;
    this.lastVoiceBlipMs = nowMs;

    const norm = (speakerId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    let baseFreq = 240;
    let wave: OscillatorType = 'sine';
    let filterHz = 1100;
    let vol = 0.012; // subtle narrator / default

    const matchAny = (keys: string[]) => keys.some((k) => norm.includes(k));

    if (!norm || norm === 'narrator' || norm === 'narasi') {
      baseFreq = 240;
      wave = 'sine';
      filterHz = 920;
      vol = 0.011;
    } else if (matchAny(['pakjoko', 'pakbambang', 'pakhajidede', 'hajidede', 'bangden', 'hendra', 'ayah'])) {
      // Bass hangat (155–195Hz)
      baseFreq = norm.includes('ayah') || norm.includes('dede') ? 164 : norm.includes('bambang') ? 172 : 184;
      wave = 'triangle';
      filterHz = 900;
      vol = 0.028;
    } else if (matchAny(['rendi', 'ferry', 'gustavo', 'arfi', 'kangepat', 'kangigap', 'dimas', 'epat', 'igap'])) {
      // Cowok santai (210–255Hz)
      baseFreq = norm.includes('gustavo') || norm.includes('dimas') ? 218 : norm.includes('epat') || norm.includes('igap') ? 228 : 242;
      wave = 'triangle';
      filterHz = 1180;
      vol = 0.024;
    } else if (matchAny(['buretno', 'retno', 'cipopon', 'popon', 'karin', 'ibu'])) {
      // Dewasa hangat (270–320Hz)
      baseFreq = norm.includes('karin') ? 308 : norm.includes('popon') ? 296 : 278;
      wave = 'sine';
      filterHz = 1320;
      vol = 0.025;
    } else if (matchAny(['lia', 'dinda', 'jessyln', 'tania'])) {
      // Ceria tinggi (340–410Hz)
      baseFreq = norm.includes('jessyln') || norm.includes('tania') ? 388 : 358;
      wave = 'sine';
      filterHz = 1520;
      vol = 0.023;
    }

    // Mood pitch nudge (±8%)
    const m = (mood || '').toLowerCase();
    let moodMult = 1;
    if (m === 'happy' || m === 'smile' || m === 'surprised' || m === 'excited') {
      moodMult = 1.08;
    } else if (m === 'sad' || m === 'serious' || m === 'angry' || m === 'annoyed' || m === 'tired') {
      moodMult = 0.92;
    }

    // Natural pitch jitter (±6%)
    const jitter = 0.94 + Math.random() * 0.12;
    const freq = baseFreq * moodMult * jitter;
    const durSec = 0.036 + Math.random() * 0.012; // 36–48ms

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + durSec * 0.45);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.97, now + durSec);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, now);
      filter.Q.value = 0.9;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + durSec + 0.01);
    } catch {
      // Ignore Web Audio errors
    }
  }

  public playSuitPick() {
    this.playTone(460, 0.055, 'triangle', 0.055, 0);
    this.playTone(620, 0.06, 'sine', 0.045, 0.03);
  }

  public playSuitRound(result: 'win' | 'draw' | 'lose') {
    if (result === 'win') {
      this.playTone(523.25, 0.08, 'triangle', 0.07, 0);
      this.playTone(659.25, 0.09, 'triangle', 0.075, 0.07);
      this.playTone(783.99, 0.16, 'sine', 0.075, 0.14);
    } else if (result === 'draw') {
      this.playTone(440, 0.09, 'sine', 0.055, 0);
      this.playTone(440, 0.11, 'sine', 0.05, 0.1);
    } else {
      this.playTone(310, 0.11, 'triangle', 0.055, 0);
      this.playTone(230, 0.18, 'triangle', 0.05, 0.1);
    }
  }

  public playJogJump() {
    this.playTone(320, 0.06, 'sine', 0.06, 0);
    this.playTone(520, 0.08, 'triangle', 0.055, 0.04);
  }

  public playJogPickup() {
    this.playTone(740, 0.06, 'sine', 0.065, 0);
    this.playTone(1046.5, 0.11, 'triangle', 0.07, 0.05);
  }

  public playJogStumble() {
    this.playTone(210, 0.09, 'sawtooth', 0.05, 0);
    this.playTone(135, 0.13, 'triangle', 0.05, 0.05);
  }

  public playJogSprintTap() {
    this.playTone(580, 0.04, 'triangle', 0.045, 0);
  }

  public playJogFinish(won: boolean) {
    if (won) {
      this.playTone(523.25, 0.08, 'triangle', 0.075, 0);
      this.playTone(659.25, 0.08, 'triangle', 0.075, 0.07);
      this.playTone(783.99, 0.09, 'triangle', 0.08, 0.14);
      this.playTone(1046.5, 0.24, 'sine', 0.085, 0.22);
    } else {
      this.playTone(440, 0.09, 'sine', 0.06, 0);
      this.playTone(392, 0.12, 'triangle', 0.06, 0.09);
      this.playTone(329.63, 0.2, 'triangle', 0.055, 0.19);
    }
  }

  public playCatMeow() {
    if (this._muted) return;
    const ctx = this.ensureAudioContext(false);
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.28);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // ignore
    }
  }

  public playRoosterCrow() {
    this.playTone(587.33, 0.07, 'sawtooth', 0.04, 0);
    this.playTone(783.99, 0.08, 'sawtooth', 0.045, 0.07);
    this.playTone(698.46, 0.07, 'sawtooth', 0.04, 0.15);
    this.playTone(987.77, 0.22, 'triangle', 0.06, 0.22);
  }

  public playBirdChirp() {
    this.playTone(1480, 0.055, 'sine', 0.055, 0);
    this.playTone(1920, 0.065, 'sine', 0.06, 0.065);
    this.playTone(1680, 0.075, 'sine', 0.05, 0.14);
  }

  public playWaterBubble() {
    if (this._muted) return;
    const ctx = this.ensureAudioContext(false);
    if (!ctx || ctx.state !== 'running') return;
    try {
      const now = ctx.currentTime;
      [0, 0.09].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const base = i === 0 ? 340 : 460;
        osc.frequency.setValueAtTime(base, now + offset);
        osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + offset + 0.07);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.06, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.09);
      });
    } catch {
      // ignore
    }
  }

  public playOjolFinish(stars: number) {
    if (stars >= 4) {
      this.playTone(523.25, 0.09, 'triangle', 0.075, 0);
      this.playTone(659.25, 0.09, 'triangle', 0.075, 0.08);
      this.playTone(783.99, 0.1, 'triangle', 0.08, 0.16);
      this.playTone(1046.5, 0.24, 'triangle', 0.085, 0.24);
    } else if (stars >= 2) {
      this.playTone(523.25, 0.1, 'sine', 0.065, 0);
      this.playTone(659.25, 0.18, 'sine', 0.065, 0.09);
    } else {
      this.playTone(260, 0.14, 'triangle', 0.055, 0);
      this.playTone(195, 0.24, 'triangle', 0.05, 0.12);
    }
  }

  /** Soft mute-aware metronome pulse for CPR rhythm mini-game (~100-120 BPM). */
  public playCprBeat(accent = false) {
    try {
      if (this._muted) return;
      this.playTone(accent ? 540 : 440, 0.045, 'sine', accent ? 0.045 : 0.032, 0);
    } catch {
      // Never throw if browser audio is blocked
    }
  }

  public playCprHit(rating: 'tepat' | 'bagus' | 'meleset') {
    try {
      if (this._muted) return;
      if (rating === 'tepat') {
        this.playTone(784, 0.06, 'triangle', 0.065, 0);
        this.playTone(1046.5, 0.08, 'sine', 0.05, 0.04);
      } else if (rating === 'bagus') {
        this.playTone(659.25, 0.06, 'triangle', 0.055, 0);
      } else {
        this.playTone(210, 0.09, 'triangle', 0.045, 0);
      }
    } catch {
      // ignore
    }
  }

  public playPracticumGrade(grade: 'A' | 'B' | 'C' | 'perlu_latihan') {
    try {
      if (this._muted) return;
      if (grade === 'A') {
        this.playTone(523.25, 0.08, 'triangle', 0.075, 0);
        this.playTone(659.25, 0.08, 'triangle', 0.075, 0.08);
        this.playTone(783.99, 0.1, 'triangle', 0.08, 0.16);
        this.playTone(1046.5, 0.24, 'sine', 0.085, 0.24);
      } else if (grade === 'B') {
        this.playTone(523.25, 0.09, 'triangle', 0.07, 0);
        this.playTone(659.25, 0.1, 'triangle', 0.07, 0.09);
        this.playTone(783.99, 0.2, 'sine', 0.075, 0.18);
      } else if (grade === 'C') {
        this.playTone(440, 0.09, 'sine', 0.06, 0);
        this.playTone(523.25, 0.16, 'sine', 0.06, 0.1);
      } else {
        this.playTone(349.23, 0.11, 'sine', 0.055, 0);
        this.playTone(293.66, 0.18, 'triangle', 0.05, 0.11);
      }
    } catch {
      // ignore
    }
  }
}

export const soundFX = new CozySoundFX();
