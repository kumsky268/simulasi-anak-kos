import type { GameState } from '../game/types';

export const SAVE_STORAGE_KEY = 'simulasi_anak_kos_save_v1';
export const SETTINGS_STORAGE_KEY = 'sak_settings';

export type ControlMode = 'tap' | 'floating';

export interface GameSettings {
  controlMode: ControlMode;
}

const DEFAULT_SETTINGS: GameSettings = {
  controlMode: 'tap',
};

type ControlModeListener = (mode: ControlMode) => void;
const controlModeListeners = new Set<ControlModeListener>();

function readSettings(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return { ...DEFAULT_SETTINGS };
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const mode: ControlMode = parsed?.controlMode === 'floating' ? 'floating' : 'tap';
    return { controlMode: mode };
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
 * Safe localStorage wrapper for Web and Capacitor (Android/iOS).
 * Persists full GameState and user control/audio settings.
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
    if (current.controlMode !== valid) {
      writeSettings({ ...current, controlMode: valid });
    } else {
      // Ensure key is persisted even if toggling back to default
      writeSettings({ ...current, controlMode: valid });
    }
    controlModeListeners.forEach((fn) => fn(valid));
  },

  subscribeControlMode(listener: ControlModeListener): () => void {
    controlModeListeners.add(listener);
    return () => {
      controlModeListeners.delete(listener);
    };
  },
};
