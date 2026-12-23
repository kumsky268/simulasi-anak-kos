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

/**
 * Guard keamanan Play Store: tautan donasi eksternal hanya aktif di versi Web browser,
 * otomatis disembunyikan saat dibuild sebagai APK/AAB native Capacitor.
 */
export const ENABLE_EXTERNAL_SUPPORT_LINK = !IS_NATIVE_CAPACITOR;

/**
 * URL Trakteer yang sudah divalidasi (wajib diawali https://).
 * Diatur lewat environment variable `VITE_TRAKTEER_URL` (lihat `.env.example`).
 */
export const TRAKTEER_URL: string | null = resolveValidHttpsUrl(
  import.meta.env.VITE_TRAKTEER_URL
);

export const SUPPORT_PITCH_TEXT =
  'Game ini gratis dimainkan. Kalau suka dan mau ikut patungan biaya rilis Android (Google Play), boleh traktir lewat Trakteer.';

export const LOCAL_SAVE_NOTE_TEXT =
  'Progres tersimpan di browser ini (hindari hapus data browser). Cloud save menyusul!';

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
