const IN_APP_BROWSER_RE = /\b(Threads|Barcelona|Instagram|FBAN|FBAV|FBIOS|FB_IAB|Line)\b|Line\//i;
const IOS_DEVICE_RE = /iPhone|iPad|iPod/i;

/**
 * Detects Threads, Instagram, Facebook, and Line in-app WebViews where WebGL contexts
 * and aggressive memory limits frequently cause blank renders or silent page reloads.
 */
export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || navigator.vendor || '';
  return IN_APP_BROWSER_RE.test(ua);
}

/**
 * Detects iOS / iPadOS devices (including iPad desktop-class Safari UAs) where WebKit
 * enforces strict GPU/canvas backing-store RAM limits (~224–384 MB) before silent reload.
 */
export function isIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || navigator.vendor || '';
  if (IOS_DEVICE_RE.test(ua)) return true;
  // iPadOS 13+ reports Macintosh in UA with multi-touch support
  return (
    navigator.platform === 'MacIntel' &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1
  );
}

/**
 * Forces Phaser.CANVAS instead of WebGL on iOS and in-app WebViews to prevent
 * WebGL context loss and sudden WebKit Jetsam reloads.
 */
export function shouldForceCanvasRenderer(): boolean {
  return isIOS() || isInAppBrowser();
}

/**
 * Caps effective DPR to 1.0 on iOS and in-app WebViews to minimize canvas RAM spikes.
 */
export function shouldCapDprToOne(): boolean {
  return isIOS() || isInAppBrowser();
}
