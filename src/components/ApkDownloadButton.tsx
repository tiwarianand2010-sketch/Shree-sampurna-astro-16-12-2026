import React, { useState } from 'react';
import { Check, Download, Loader2, Package } from 'lucide-react';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { safeGetItem } from '../utils/safeStorage';
import { HOSTED_APK_URL } from '../config/authConfig';

interface ApkDownloadButtonProps {
  href: string;
  fileName: string;
  label: string;
  mobileLabel?: string;
  downloadingLabel?: string;
  className?: string;
  iconClassName?: string;
}

export const ApkDownloadButton: React.FC<ApkDownloadButtonProps> = ({
  href,
  fileName,
  label,
  mobileLabel,
  downloadingLabel = 'Downloading...',
  className = '',
  iconClassName = 'w-3.5 h-3.5 text-[#F5D076]',
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isAndroidWebView = /; wv\)/i.test(ua);
    if (isAndroidWebView) {
      return;
    }

    e.preventDefault();
    if (isDownloading) return;

    setIsDownloading(true);
    setErrorMsg(null);

    const cacheBustedUrl = `${href}${href.includes('?') ? '&' : '?'}t=${Date.now()}`;

    try {
      const response = await fetch(cacheBustedUrl, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html') && !fileName.endsWith('.html')) {
        throw new Error('Server returned HTML instead of binary file');
      }

      const rawBlob = await response.blob();
      if (rawBlob.size < 10 * 1024) {
        throw new Error('File too small or incomplete');
      }

      const mimeType = fileName.endsWith('.zip')
        ? 'application/zip'
        : fileName.endsWith('.html')
        ? 'text/html;charset=utf-8'
        : 'application/vnd.android.package-archive';
      const fileBlob = new Blob([rawBlob], { type: mimeType });
      const blobUrl = URL.createObjectURL(fileBlob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 60 * 1000);
    } catch {
      setErrorMsg('Direct download fallback...');
      const link = document.createElement('a');
      link.href = cacheBustedUrl;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <a
      href={href}
      download={fileName}
      onClick={handleClick}
      aria-busy={isDownloading}
      title={errorMsg || label}
      className={className}
    >
      {isDownloading ? (
        <Loader2 className={`${iconClassName} animate-spin shrink-0`} />
      ) : (
        <Download className={`${iconClassName} shrink-0`} />
      )}
      {isDownloading ? (
        <span className="truncate">{downloadingLabel}</span>
      ) : mobileLabel ? (
        <>
          <span className="sm:hidden">{mobileLabel}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </a>
  );
};

interface DedicatedApkButtonProps {
  lang: Lang;
  label?: string;
  className?: string;
  iconClassName?: string;
}

const CUSTOM_APK_URL_KEY = 'ssa_custom_apk_url_v1';

async function triggerDirectFileDownload(
  url: string,
  fileName: string,
  mimeType: string
): Promise<void> {
  const bust = `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
  const isCrossOrigin = /^https?:\/\//i.test(url) && !url.startsWith(window.location.origin);

  if (!isCrossOrigin) {
    try {
      const resp = await fetch(bust, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      if (resp.ok) {
        const rawBlob = await resp.blob();
        if (rawBlob.size > 1024) {
          const blob = new Blob([rawBlob], { type: mimeType });
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = fileName;
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
          return;
        }
      }
    } catch {
      // Fall through to anchor download
    }
  }

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Direct 1-click APK / Offline App download button — never opens any intermediate modal or page.
 */
export const DedicatedApkButton: React.FC<DedicatedApkButtonProps> = ({
  lang,
  label,
  className,
  iconClassName = 'w-3.5 h-3.5 text-[#F5D076] shrink-0',
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [justStarted, setJustStarted] = useState(false);

  const handleDirectDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setJustStarted(false);

    try {
      let directApkUrl: string | null = null;

      if (typeof window !== 'undefined' && /^https?:/.test(window.location.protocol)) {
        try {
          const res = await fetch(`/api/apk-status?t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as {
              available?: boolean;
              url?: string | null;
            };
            if (data?.available && data?.url) {
              directApkUrl = data.url;
            }
          }
        } catch {
          // Ignore network error and fall back below
        }
      }

      if (!directApkUrl) {
        const customUrl = (safeGetItem(CUSTOM_APK_URL_KEY) || '').trim();
        if (customUrl && /^https?:\/\//i.test(customUrl)) {
          directApkUrl = customUrl;
        } else if (HOSTED_APK_URL) {
          directApkUrl = HOSTED_APK_URL;
        }
      }

      if (directApkUrl) {
        await triggerDirectFileDownload(
          directApkUrl,
          'shri_sampurna_astrology.apk',
          'application/vnd.android.package-archive'
        );
      } else {
        await triggerDirectFileDownload(
          '/shri_sampurna_astrology_offline.html',
          'Shri_Sampurna_Astrology_Offline.html',
          'text/html;charset=utf-8'
        );
      }

      setJustStarted(true);
      window.setTimeout(() => setJustStarted(false), 2600);
    } finally {
      setIsDownloading(false);
    }
  };

  const buttonText = isDownloading
    ? tr(lang, 'डाउनलोड हो रहा है...', 'Downloading...')
    : justStarted
    ? tr(lang, 'डाउनलोड शुरू', 'Download Started')
    : label || 'Android APK';

  return (
    <button
      type="button"
      onClick={() => void handleDirectDownload()}
      disabled={isDownloading}
      aria-busy={isDownloading}
      aria-label={tr(lang, 'Android APK डाउनलोड करें', 'Download Android APK')}
      title={tr(lang, 'सीधा डाउनलोड शुरू करें', 'Start Direct Download')}
      className={
        className ||
        'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white border border-[#D4AF37]/70 text-[11px] font-bold shadow-2xs transition-all shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-70'
      }
    >
      {isDownloading ? (
        <Loader2 className={`${iconClassName} animate-spin`} />
      ) : justStarted ? (
        <Check className={iconClassName} />
      ) : (
        <Package className={iconClassName} />
      )}
      <span>{buttonText}</span>
    </button>
  );
};
