import type { GameState } from '../game/types';

export const SAVE_STORAGE_KEY = 'simulasi_anak_kos_save_v1';
export const SETTINGS_STORAGE_KEY = 'sak_settings';

export type ControlMode = 'tap' | 'floating';
export type GraphicsQuality = 'normal' | 'low';
export type OrientationMode = 'auto' | 'portrait' | 'landscape';

export interface GameSettings {
  controlMode: ControlMode;
  graphicsQuality: GraphicsQuality;
  orientationMode: OrientationMode;
  controlChoiceSeen?: boolean;
}

const DEFAULT_SETTINGS: GameSettings = {
  controlMode: 'tap',
  graphicsQuality: 'normal',
  orientationMode: 'auto',
  controlChoiceSeen: false,
};

type ControlModeListener = (mode: ControlMode) => void;
type GraphicsQualityListener = (quality: GraphicsQuality) => void;
type OrientationModeListener = (mode: OrientationMode) => void;
const controlModeListeners = new Set<ControlModeListener>();
const graphicsQualityListeners = new Set<GraphicsQualityListener>();
const orientationModeListeners = new Set<OrientationModeListener>();

function readSettings(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_SETTINGS };
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const mode: ControlMode = parsed?.controlMode === 'floating' ? 'floating' : 'tap';
    const quality: GraphicsQuality = parsed?.graphicsQuality === 'low' ? 'low' : 'normal';
    const orientationMode: OrientationMode =
      parsed?.orientationMode === 'portrait' || parsed?.orientationMode === 'landscape'
        ? parsed.orientationMode
        : 'auto';
    const controlChoiceSeen = Boolean(parsed?.controlChoiceSeen);
    return { controlMode: mode, graphicsQuality: quality, orientationMode, controlChoiceSeen };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function writeSettings(next: GameSettings): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the capped Device Pixel Ratio to prevent high-DPI mobile phones
 * from overheating or lagging: max 1.5 in Normal mode, fixed 1.0 in Low mode.
 */
export function getEffectiveDpr(quality?: GraphicsQuality): number {
  const q = quality ?? SaveManager.getGraphicsQuality();
  if (q === 'low') return 1;
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.max(1, Math.min(raw, 1.5));
}

/**
 * Safe localStorage wrapper for Web and Capacitor (Android/iOS).
 * Persists full GameState and user control/audio/graphics/orientation settings.
 */
export const SaveManager = {
  saveGame(data: GameState): boolean {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  },

  loadGame(): GameState | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  },

  hasSave(): boolean {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<GameState>;
      return Boolean(parsed && parsed.started);
    } catch {
      return false;
    }
  },

  clearSave(): boolean {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      window.localStorage.removeItem(SAVE_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  },

  getControlMode(): ControlMode {
    return readSettings().controlMode;
  },

  setControlMode(mode: ControlMode): void {
    const valid: ControlMode = mode === 'floating' ? 'floating' : 'tap';
    const current = readSettings();
    writeSettings({ ...current, controlMode: valid });
    controlModeListeners.forEach((fn) => fn(valid));
  },

  subscribeControlMode(listener: ControlModeListener): () => void {
    controlModeListeners.add(listener);
    return () => {
      controlModeListeners.delete(listener);
    };
  },

  hasSeenControlChoice(): boolean {
    return Boolean(readSettings().controlChoiceSeen);
  },

  markControlChoiceSeen(): void {
    const current = readSettings();
    if (!current.controlChoiceSeen) {
      writeSettings({ ...current, controlChoiceSeen: true });
    }
  },

  getGraphicsQuality(): GraphicsQuality {
    return readSettings().graphicsQuality;
  },

  setGraphicsQuality(quality: GraphicsQuality): void {
    const valid: GraphicsQuality = quality === 'low' ? 'low' : 'normal';
    const current = readSettings();
    writeSettings({ ...current, graphicsQuality: valid });
    graphicsQualityListeners.forEach((fn) => fn(valid));
  },

  subscribeGraphicsQuality(listener: GraphicsQualityListener): () => void {
    graphicsQualityListeners.add(listener);
    return () => {
      graphicsQualityListeners.delete(listener);
    };
  },

  getOrientationMode(): OrientationMode {
    return readSettings().orientationMode;
  },

  setOrientationMode(mode: OrientationMode): void {
    const valid: OrientationMode =
      mode === 'portrait' || mode === 'landscape' ? mode : 'auto';
    const current = readSettings();
    writeSettings({ ...current, orientationMode: valid });
    orientationModeListeners.forEach((fn) => fn(valid));
    // Best-effort Screen Orientation API lock (silently ignored on unsupported browsers)
    try {
      const orient = (window.screen as unknown as {
        orientation?: { lock?: (o: string) => Promise<void>; unlock?: () => void };
      })?.orientation;
      if (valid === 'auto') {
        orient?.unlock?.();
      } else if (valid === 'portrait') {
        orient?.lock?.('portrait')?.catch(() => {});
      } else if (valid === 'landscape') {
        orient?.lock?.('landscape')?.catch(() => {});
      }
    } catch {
      // ignore orientation lock restrictions
    }
  },

  subscribeOrientationMode(listener: OrientationModeListener): () => void {
    orientationModeListeners.add(listener);
    return () => {
      orientationModeListeners.delete(listener);
    };
  },
};
