/**
 * Safe storage, WebView detection, and explicit date/time helpers for older
 * Android WebViews (Android 8/9/10) where localStorage may throw SecurityError
 * or Date.parse("DD-MM-YYYY") returns NaN.
 */

const memoryFallback = new Map<string, string>();

function getLocalStorageSafely(): Storage | null {
  try {
    if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // WebView may throw SecurityError when DOM storage is disabled
  }
  return null;
}

export function safeGetItem(key: string): string | null {
  const ls = getLocalStorageSafely();
  if (ls) {
    try {
      const val = ls.getItem(key);
      if (val !== null) return val;
    } catch {
      // fall through to memory fallback
    }
  }
  return memoryFallback.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  memoryFallback.set(key, value);
  const ls = getLocalStorageSafely();
  if (ls) {
    try {
      ls.setItem(key, value);
    } catch {
      // QuotaExceededError or SecurityError in restricted WebView — memory fallback keeps session alive
    }
  }
}

export function safeRemoveItem(key: string): void {
  memoryFallback.delete(key);
  const ls = getLocalStorageSafely();
  if (ls) {
    try {
      ls.removeItem(key);
    } catch {
      // ignore
    }
  }
}

export function isAndroidWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /;\s*wv\)|Android.*Version\/\d+\.\d+|WebView/i.test(ua);
}

/**
 * Explicit parser for YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, or ISO timestamps.
 * Never delegates raw "DD-MM-YYYY" directly to `new Date(str)`.
 */
export function parseExplicitDateMs(raw?: string | null): number {
  if (!raw || typeof raw !== 'string') return 0;
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  // DD-MM-YYYY or DD/MM/YYYY
  const dmy = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    const d = parseInt(dmy[1], 10);
    const m = parseInt(dmy[2], 10);
    const y = parseInt(dmy[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return Date.UTC(y, m - 1, d);
    }
  }

  // YYYY-MM-DD (without time)
  const ymd = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymd) {
    const y = parseInt(ymd[1], 10);
    const m = parseInt(ymd[2], 10);
    const d = parseInt(ymd[3], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return Date.UTC(y, m - 1, d);
    }
  }

  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatSafeTimestamp(raw?: string | null): string {
  const ms = parseExplicitDateMs(raw);
  if (!ms) return raw ?? '';
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return raw ?? '';
  try {
    return d.toLocaleString();
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}
