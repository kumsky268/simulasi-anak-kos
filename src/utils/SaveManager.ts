import type { GameState } from '../game/types';
import { shouldCapDprToOne } from './browserEnv';

export const SAVE_STORAGE_KEY = 'simulasi_anak_kos_save_v1';
export const SETTINGS_STORAGE_KEY = 'sak_settings';
const PLAYING_SESSION_KEY = 'sak_active_play_session';
const INAPP_BANNER_DISMISSED_KEY = 'sak_inapp_banner_dismissed';

export const SAVE_SCHEMA_VERSION = 1;
export const SAVE_SLOT_IDS = [1, 2, 3] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

const ACTIVE_SLOT_KEY = 'sak_active_save_slot';
const slotDataKey = (slotId: SaveSlotId) => `sak_save_slot_${slotId}`;
const slotMetaKey = (slotId: SaveSlotId) => `sak_save_meta_${slotId}`;

export interface SaveSlotMeta {
  slotId: SaveSlotId;
  schemaVersion: number;
  playerName: string;
  major: string;
  semester: number;
  qLabel: string;
  day: number;
  money: number;
  updatedAt: string;
}

export interface SaveBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  slotId: SaveSlotId;
  meta: SaveSlotMeta;
  saveData: GameState;
}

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

function safeGetItem(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemoveItem(key: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function isValidSlotId(raw: unknown): raw is SaveSlotId {
  return raw === 1 || raw === 2 || raw === 3;
}

export function buildSaveSlotMeta(
  slotId: SaveSlotId,
  data: GameState,
  updatedAt?: string
): SaveSlotMeta {
  const classesAttended = Math.max(0, Math.floor(Number(data.classesAttended) || 0));
  const semester = Math.max(1, Math.min(8, Math.floor(classesAttended / 8) + 1));
  const qNum = (classesAttended % 8) + 1;
  const qLabel = data.graduated ? 'Lulus' : qNum === 8 ? 'Q8 UAS' : `Q${qNum}`;
  return {
    slotId,
    schemaVersion: SAVE_SCHEMA_VERSION,
    playerName: typeof data.playerName === 'string' && data.playerName.trim() ? data.playerName.trim() : 'Mahasiswa',
    major: typeof data.major === 'string' && data.major.trim() ? data.major.trim() : 'S1 Teknik Informatika (IT)',
    semester,
    qLabel,
    day: Math.max(1, Math.floor(Number(data.totalDaysPlayed) || 1)),
    money: Math.round(Number(data.money) || 0),
    updatedAt: updatedAt || new Date().toISOString(),
  };
}

let legacyMigrationChecked = false;

/**
 * Safely migrates the old single-slot save key (`simulasi_anak_kos_save_v1`)
 * into `slot_1` if `slot_1` is still empty. Keeps legacy key intact unless
 * writing and reading back `slot_1` succeeds cleanly.
 */
function ensureLegacyMigrated(): void {
  if (legacyMigrationChecked) return;
  legacyMigrationChecked = true;
  try {
    const existingSlot1 = safeGetItem(slotDataKey(1));
    if (existingSlot1) return;
    const legacyRaw = safeGetItem(SAVE_STORAGE_KEY);
    if (!legacyRaw) return;
    const parsed = JSON.parse(legacyRaw) as GameState;
    if (!parsed || typeof parsed !== 'object' || !parsed.started) return;
    const wroteData = safeSetItem(slotDataKey(1), legacyRaw);
    if (!wroteData) return;
    const verify = safeGetItem(slotDataKey(1));
    if (!verify) return;
    const meta = buildSaveSlotMeta(1, parsed);
    safeSetItem(slotMetaKey(1), JSON.stringify(meta));
    // Note: intentionally keep SAVE_STORAGE_KEY intact as fallback safety net
  } catch {
    // ignore corrupted legacy data
  }
}

function readSettings(): GameSettings {
  try {
    const raw = safeGetItem(SETTINGS_STORAGE_KEY);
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
  return safeSetItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
}

/**
 * Returns the capped Device Pixel Ratio to prevent high-DPI mobile phones
 * from overheating, crashing, or reloading:
 * - Fixed 1.0 on iOS / in-app WebViews (Threads/IG/FB/Line) and in Low graphics mode
 * - Max 1.5 in Normal mode on other devices
 */
export function getEffectiveDpr(quality?: GraphicsQuality): number {
  if (shouldCapDprToOne()) return 1;
  const q = quality ?? SaveManager.getGraphicsQuality();
  if (q === 'low') return 1;
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.max(1, Math.min(raw, 1.5));
}

/**
 * Safe multi-slot localStorage wrapper for Web and Capacitor (Android/iOS).
 * Supports 3 save slots (Slot 1 free, Slots 2-3 Supporter), legacy auto-migration,
 * and free JSON export/import backup for every player.
 */
export const SaveManager = {
  getActiveSlotId(): SaveSlotId {
    const raw = safeGetItem(ACTIVE_SLOT_KEY);
    const num = Number(raw);
    return isValidSlotId(num) ? num : 1;
  },

  setActiveSlotId(slotId: SaveSlotId): void {
    if (!isValidSlotId(slotId)) return;
    safeSetItem(ACTIVE_SLOT_KEY, String(slotId));
  },

  saveSlot(slotId: SaveSlotId, data: GameState, updatedAt?: string): boolean {
    if (!isValidSlotId(slotId)) return false;
    try {
      const serialized = JSON.stringify(data);
      const ok = safeSetItem(slotDataKey(slotId), serialized);
      if (!ok) return false;
      const meta = buildSaveSlotMeta(slotId, data, updatedAt);
      safeSetItem(slotMetaKey(slotId), JSON.stringify(meta));
      // Mirror Slot 1 to legacy key for full backward compatibility
      if (slotId === 1) {
        safeSetItem(SAVE_STORAGE_KEY, serialized);
      }
      return true;
    } catch {
      return false;
    }
  },

  loadSlot(slotId: SaveSlotId): GameState | null {
    if (!isValidSlotId(slotId)) return null;
    ensureLegacyMigrated();
    try {
      const raw = safeGetItem(slotDataKey(slotId));
      if (!raw) {
        if (slotId === 1) {
          const legacyRaw = safeGetItem(SAVE_STORAGE_KEY);
          if (!legacyRaw) return null;
          const legacyParsed = JSON.parse(legacyRaw) as GameState;
          return legacyParsed && typeof legacyParsed === 'object' ? legacyParsed : null;
        }
        return null;
      }
      const parsed = JSON.parse(raw) as GameState;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  },

  deleteSlot(slotId: SaveSlotId): boolean {
    if (!isValidSlotId(slotId)) return false;
    safeRemoveItem(slotDataKey(slotId));
    safeRemoveItem(slotMetaKey(slotId));
    if (slotId === 1) {
      safeRemoveItem(SAVE_STORAGE_KEY);
      safeRemoveItem(PLAYING_SESSION_KEY);
    }
    return true;
  },

  getSlotMeta(slotId: SaveSlotId): SaveSlotMeta | null {
    if (!isValidSlotId(slotId)) return null;
    ensureLegacyMigrated();
    try {
      const rawMeta = safeGetItem(slotMetaKey(slotId));
      if (rawMeta) {
        const parsed = JSON.parse(rawMeta) as SaveSlotMeta;
        if (parsed && typeof parsed === 'object' && parsed.updatedAt) {
          return { ...parsed, slotId };
        }
      }
      const data = this.loadSlot(slotId);
      if (!data || !data.started) return null;
      const meta = buildSaveSlotMeta(slotId, data);
      safeSetItem(slotMetaKey(slotId), JSON.stringify(meta));
      return meta;
    } catch {
      return null;
    }
  },

  getAllSlotMetas(): Record<SaveSlotId, SaveSlotMeta | null> {
    return {
      1: this.getSlotMeta(1),
      2: this.getSlotMeta(2),
      3: this.getSlotMeta(3),
    };
  },

  hasSlotSave(slotId: SaveSlotId): boolean {
    const data = this.loadSlot(slotId);
    return Boolean(data && data.started);
  },

  // Backward-compatible single-call APIs operate on the active slot
  saveGame(data: GameState): boolean {
    return this.saveSlot(this.getActiveSlotId(), data);
  },

  loadGame(): GameState | null {
    return this.loadSlot(this.getActiveSlotId());
  },

  hasSave(): boolean {
    ensureLegacyMigrated();
    return SAVE_SLOT_IDS.some((id) => this.hasSlotSave(id));
  },

  clearSave(): boolean {
    return this.deleteSlot(this.getActiveSlotId());
  },

  exportSaveJson(slotId?: SaveSlotId): string | null {
    const targetSlot = slotId ?? this.getActiveSlotId();
    const data = this.loadSlot(targetSlot);
    if (!data || !data.started) return null;
    const payload: SaveBackupPayload = {
      schemaVersion: SAVE_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      slotId: targetSlot,
      meta: buildSaveSlotMeta(targetSlot, data),
      saveData: data,
    };
    return JSON.stringify(payload, null, 2);
  },

  downloadSaveJson(slotId?: SaveSlotId): boolean {
    try {
      const targetSlot = slotId ?? this.getActiveSlotId();
      const json = this.exportSaveJson(targetSlot);
      if (!json || typeof document === 'undefined') return false;
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `simulasi-anak-kos-slot${targetSlot}-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return true;
    } catch {
      return false;
    }
  },

  parseImportedSaveJson(rawText: string): {
    ok: boolean;
    state?: GameState;
    error?: string;
  } {
    try {
      if (!rawText || typeof rawText !== 'string') {
        return { ok: false, error: 'File backup kosong.' };
      }
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Format JSON tidak valid.' };
      }
      const candidate =
        parsed.saveData && typeof parsed.saveData === 'object'
          ? (parsed.saveData as Partial<GameState>)
          : (parsed as Partial<GameState>);
      if (
        typeof candidate.playerName !== 'string' ||
        typeof candidate.money !== 'number' ||
        typeof candidate.totalDaysPlayed !== 'number'
      ) {
        return {
          ok: false,
          error: 'Struktur data save tidak dikenali. Pastikan memilih file backup Simulasi Anak Kos.',
        };
      }
      return {
        ok: true,
        state: { ...candidate, started: true } as GameState,
      };
    } catch {
      return { ok: false, error: 'Gagal membaca file JSON (file rusak atau bukan JSON).' };
    }
  },

  markPlayingSession(active: boolean): void {
    if (active) {
      safeSetItem(PLAYING_SESSION_KEY, '1');
    } else {
      safeRemoveItem(PLAYING_SESSION_KEY);
    }
  },

  wasInterruptedSession(): boolean {
    return safeGetItem(PLAYING_SESSION_KEY) === '1' && this.hasSave();
  },

  isInAppBannerDismissed(): boolean {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) return false;
      return window.sessionStorage.getItem(INAPP_BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  },

  dismissInAppBanner(): void {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) return;
      window.sessionStorage.setItem(INAPP_BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage restrictions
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
