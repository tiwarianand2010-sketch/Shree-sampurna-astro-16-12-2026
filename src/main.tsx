import React, { Component, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Shri Sampurna Astrology Runtime Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ position: 'fixed', inset: 0, background: '#FAF6EE', zIndex: 200000, padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Noto Sans Devanagari', 'Poppins', sans-serif" }}>
          <div style={{ maxWidth: 380, width: '100%', background: '#FFFDF9', border: '1px solid rgba(212,175,55,0.6)', borderRadius: 16, padding: 24, boxShadow: '0 8px 24px rgba(45,36,30,0.12)', textAlign: 'center' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>⚠️</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: '#6E1414', margin: '0 0 8px 0' }}>रेंडर त्रुटि (Render Exception)</h3>
            <p style={{ fontSize: 13, color: '#594A42', lineHeight: 1.5, margin: '0 0 16px 0' }}>
              ऐप में एक अनपेक्षित त्रुटि आई है। कृपया पुनः लोड करें।<br />
              <span style={{ fontSize: 11, opacity: 0.85 }}>An unexpected application error occurred. Please reload.</span>
            </p>
            <div style={{ fontSize: 11, color: '#8B1E1E', background: 'rgba(139,30,30,0.06)', padding: '8px 12px', borderRadius: 8, marginBottom: 16, wordBreak: 'break-all', maxHeight: 80, overflowY: 'auto', textAlign: 'left' }}>
              {this.state.error?.message || 'Unknown render error'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={() => window.location.reload()}
                style={{ background: '#6E1414', color: '#FFF', border: 'none', borderRadius: 10, padding: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer', minHeight: 44, boxShadow: '0 2px 6px rgba(110,20,20,0.2)' }}
              >
                पुनः लोड करें (Reload App)
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.clear();
                    sessionStorage.clear();
                  } catch (e) {}
                  window.location.reload();
                }}
                style={{ background: '#FFF8F0', color: '#6E1414', border: '1px solid #6E1414', borderRadius: 10, padding: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer', minHeight: 44 }}
              >
                डेटा रीसेट और पुनः लोड (Reset Data & Reload)
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Robust service worker update handler to prevent stale cached versions (WhatsApp / PWA / Mobile)
export const APP_CACHE_VERSION =
  typeof __APP_BUILD_VERSION__ !== 'undefined' ? __APP_BUILD_VERSION__ : '2026-11-30-v3';

export async function triggerFullAppRefresh(): Promise<void> {
  try {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key).catch(() => false)));
    }
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)));
    }
  } catch {
    // Ignore cleanup errors and proceed with reload
  }
  const url = new URL(window.location.href);
  url.searchParams.set('v', String(Date.now()));
  window.location.replace(url.toString());
}

export async function checkAppVersion(): Promise<string | null> {
  if (
    typeof window === 'undefined' ||
    !/^https?:/.test(window.location.protocol) ||
    window.location.hostname === 'appassets.androidplatform.net' ||
    Boolean((window as Window & { SSANative?: { isOfflineApk?: () => boolean } }).SSANative?.isOfflineApk?.())
  ) {
    return null;
  }
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { version?: unknown };
    const remoteVersion = typeof data?.version === 'string' ? data.version.trim() : '';
    if (remoteVersion && remoteVersion !== APP_CACHE_VERSION) {
      return remoteVersion;
    }
    return null;
  } catch {
    return null;
  }
}

const VersionUpdateToast: React.FC = () => {
  const [remoteVersion, setRemoteVersion] = React.useState<string | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    const runCheck = async () => {
      const nextVersion = await checkAppVersion();
      if (active && nextVersion) {
        setRemoteVersion(nextVersion);
      }
    };

    runCheck();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runCheck();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    const timer = window.setInterval(runCheck, 60 * 1000);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(timer);
    };
  }, []);

  if (!remoteVersion) return null;

  const handleRefresh = () => {
    if (refreshing) return;
    setRefreshing(true);
    void triggerFullAppRefresh();
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-[150000] w-[calc(100%-24px)] max-w-md bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl shadow-2xl px-4 py-3 flex items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-bold text-[#6E1414] leading-tight">
          New version available
        </p>
        <p className="text-[11px] text-[#594A42] leading-snug mt-0.5">
          नया वर्ज़न ({remoteVersion}) उपलब्ध है — अपडेट के लिए रीफ्रेश करें।
        </p>
      </div>
      <button
        type="button"
        onClick={handleRefresh}
        disabled={refreshing}
        className="shrink-0 h-9 px-3.5 rounded-xl bg-[#6E1414] hover:bg-[#570F0F] text-[#F5D076] text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-70"
      >
        {refreshing ? 'Refreshing...' : 'Refresh'}
      </button>
    </div>
  );
};

if (typeof window !== 'undefined' && 'caches' in window) {
  try {
    const prevVersion = localStorage.getItem('__ssa_cache_version');
    if (prevVersion !== APP_CACHE_VERSION) {
      localStorage.setItem('__ssa_cache_version', APP_CACHE_VERSION);
      caches
        .keys()
        .then((keys) => {
          keys.forEach((key) => {
            if (!key.includes('google-fonts-cache')) {
              caches.delete(key).catch(() => {});
            }
          });
        })
        .catch(() => {});
    }
  } catch {
    // Ignore storage/cache access errors
  }
}

const isNativeOfflineApk =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'appassets.androidplatform.net' ||
    Boolean((window as Window & { SSANative?: { isOfflineApk?: () => boolean } }).SSANative?.isOfflineApk?.()));

if (
  typeof window !== 'undefined' &&
  !isNativeOfflineApk &&
  'serviceWorker' in navigator &&
  /^https?:/.test(window.location.protocol)
) {
  try {
    let isReloading = false;
    const hadController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Never reload on first-ever SW claim (hadController === false),
      // as mid-startup reloads abort active ES module fetches.
      if (!hadController || isReloading) return;
      try {
        if (sessionStorage.getItem('__ssa_sw_reloaded') === APP_CACHE_VERSION) {
          return;
        }
        sessionStorage.setItem('__ssa_sw_reloaded', APP_CACHE_VERSION);
      } catch {
        // Ignore sessionStorage errors in restricted WebViews
      }
      isReloading = true;
      window.location.reload();
    });

    const wireRegistrationLifecycle = (reg: ServiceWorkerRegistration) => {
      reg.update().catch(() => {});
      if ('caches' in window && navigator.serviceWorker?.ready) {
        navigator.serviceWorker.ready
          .then(() => caches.open('html-pages-network-first-v3'))
          .then(async (cache) => {
            const rootKey = `${window.location.origin}/`;
            const existing = await cache.match(rootKey);
            if (!existing) {
              const resp = await fetch(rootKey, { cache: 'no-store', credentials: 'same-origin' });
              if (resp.ok && (resp.headers.get('content-type') || '').includes('text/html')) {
                await cache.put(rootKey, resp.clone());
              }
            }
          })
          .catch(() => {});
      }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          reg.update().catch(() => {});
        }
      });
      setInterval(() => {
        reg.update().catch(() => {});
      }, 60 * 1000);
    };

    registerSW({
      immediate: true,
      onNeedRefresh() {
        if (!hadController || isReloading) return;
        isReloading = true;
        window.location.reload();
      },
      onRegisteredSW(_swUrl, r) {
        if (r) {
          wireRegistrationLifecycle(r);
        } else {
          navigator.serviceWorker
            .register('/service-worker.js', { scope: '/' })
            .then(wireRegistrationLifecycle)
            .catch(() => {});
        }
      },
    });
  } catch {
    // Ignore
  }
}

// Mount App with ErrorBoundary
const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
      <VersionUpdateToast />
    </ErrorBoundary>
  );
  if (typeof (window as Window & { __markAppMounted?: () => void }).__markAppMounted === 'function') {
    (window as Window & { __markAppMounted?: () => void }).__markAppMounted!();
  }
}
