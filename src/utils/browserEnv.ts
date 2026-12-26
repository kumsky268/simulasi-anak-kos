const IN_APP_BROWSER_RE = /Threads|Barcelona|Instagram|FBAN|FBAV/i;

/**
 * Detects Threads, Instagram, and Facebook in-app WebViews where WebGL contexts
 * frequently render blank black/brown frames or drop GPU memory aggressively.
 */
export function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || navigator.vendor || '';
  return IN_APP_BROWSER_RE.test(ua);
}
