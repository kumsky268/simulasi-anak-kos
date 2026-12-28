import { Capacitor } from '@capacitor/core';

function detectNativeCapacitor(): boolean {
  try {
    return typeof Capacitor !== 'undefined' && typeof Capacitor.isNativePlatform === 'function'
      ? Capacitor.isNativePlatform()
      : false;
  } catch {
    return false;
  }
}

function resolveValidHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !trimmed.startsWith('https://')) return null;
  return trimmed;
}

/**
 * True saat berjalan di build native Capacitor (Android/iOS).
 * False saat berjalan di browser web biasa (Vercel / localhost).
 */
export const IS_NATIVE_CAPACITOR = detectNativeCapacitor();

export const IS_PLAYSTORE_BUILD =
  String(import.meta.env.VITE_PLAYSTORE_BUILD || '').toLowerCase() === 'true';

/**
 * Guard keamanan Play Store: tautan donasi eksternal hanya aktif di versi Web browser,
 * otomatis disembunyikan saat dibuild sebagai APK/AAB native Capacitor atau Play Store build.
 */
export const ENABLE_EXTERNAL_SUPPORT_LINK = !IS_NATIVE_CAPACITOR && !IS_PLAYSTORE_BUILD;

/**
 * URL Trakteer yang sudah divalidasi (wajib diawali https://).
 * Diatur lewat environment variable `VITE_TRAKTEER_URL` (lihat `.env.example`),
 * dengan fallback aman ke https://teer.id/arfie105.
 */
export const TRAKTEER_URL: string | null =
  resolveValidHttpsUrl(import.meta.env.VITE_TRAKTEER_URL) || 'https://teer.id/arfie105';

export const SUPPORT_PITCH_TEXT =
  'Game ini gratis dimainkan. Kalau suka dan mau ikut patungan biaya rilis Android (Google Play), boleh traktir lewat Trakteer.';

export const LOCAL_SAVE_NOTE_TEXT =
  'Gratis Slot 1 + backup file .json di browser ini. Slot 2–3 & Cloud Save Google tersedia untuk Supporter Trakteer.';

export function isTrakteerSupportVisible(): boolean {
  return ENABLE_EXTERNAL_SUPPORT_LINK && Boolean(TRAKTEER_URL);
}

export function openTrakteerSupport(): boolean {
  if (!isTrakteerSupportVisible() || !TRAKTEER_URL || typeof window === 'undefined') {
    return false;
  }
  window.open(TRAKTEER_URL, '_blank', 'noopener,noreferrer');
  return true;
}
