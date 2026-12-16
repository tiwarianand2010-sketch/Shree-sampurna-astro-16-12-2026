import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Lang;
  label?: string;
  className?: string;
  iconClassName?: string;
  showAlwaysWhenNotInstalled?: boolean;
}

function getAppShareUrl(): string {
  if (typeof window === 'undefined') {
    return 'https://ais-pre-bobfqo6s6sv5jjdgk55enq-974741249138.asia-southeast1.run.app/';
  }
  const origin = window.location.origin || '';
  if (origin.includes('aistudio.google.com')) {
    return 'https://ais-dev-bobfqo6s6sv5jjdgk55enq-974741249138.asia-southeast1.run.app/';
  }
  return window.location.href;
}

/**
 * In-app PWA install trigger:
 * - Suppressed automatically when running in standalone (installed) mode.
 * - Triggers native beforeinstallprompt dialog when supported so the app installs directly to home screen.
 * - Shows a clear "Add to Home Screen" modal popup when the current browser/webview doesn't expose native install prompt.
 */
export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  label,
  className,
  iconClassName = 'w-3.5 h-3.5 text-[#F5D076] shrink-0',
}) => {
  const { canPrompt, isInstalled, isIOS, isInAppBrowser, triggerInstall } = usePWAInstall();
  const [showAddToHomeModal, setShowAddToHomeModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Hide when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canPrompt) {
      const outcome = await triggerInstall();
      if (outcome === 'accepted' || outcome === 'dismissed') {
        return;
      }
    }
    setShowAddToHomeModal(true);
  };

  const handleCopyUrl = async () => {
    const shareUrl = getAppShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const buttonText = label || tr(lang, 'इंस्टॉल करें', 'Install App');

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label={buttonText}
        title={tr(lang, 'मोबाइल की होम स्क्रीन पर ऐप की तरह इंस्टॉल करें', 'Install App to Home Screen')}
        className={
          className ||
          'inline-flex items-center justify-center gap-1.5 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white border border-[#D4AF37]/70 rounded-lg px-3 py-1.5 text-[11px] font-bold shadow-xs transition-all shrink-0 whitespace-nowrap cursor-pointer'
        }
      >
        <Download className={iconClassName} />
        <span>{buttonText}</span>
      </button>

      {showAddToHomeModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="no-print fixed inset-0 z-[120] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 safe-modal-inset"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-a2hs-title"
            onClick={() => setShowAddToHomeModal(false)}
          >
            <div
              className="w-full max-w-sm bg-[#FFFDF9] dark:bg-[#241B18] border-2 border-[#D4AF37] rounded-2xl p-4 shadow-2xl text-[#2D241E] dark:text-[#F5EFE6] space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Smartphone className="w-4 h-4 text-[#8B1E1E] dark:text-[#F5D076] shrink-0" />
                  <h3
                    id="pwa-a2hs-title"
                    className="text-sm font-bold text-[#6E1414] dark:text-[#F5D076] truncate"
                  >
                    {tr(lang, 'होम स्क्रीन पर जोड़ें (Add to Home Screen)', 'Add to Home Screen')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddToHomeModal(false)}
                  aria-label={tr(lang, 'बंद करें', 'Close')}
                  className="w-8 h-8 rounded-full hover:bg-[#FAF6EE] dark:hover:bg-[#362823] text-[#6E1414] dark:text-[#F5D076] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-[#594A42] dark:text-[#D5C9B8] leading-relaxed">
                {isIOS
                  ? tr(
                      lang,
                      'iPhone / iPad में इसे सीधे ऐप की तरह चलाने के लिए Safari में नीचे दिए कदम अपनाएँ:',
                      'To install this app on your iPhone or iPad, follow these steps in Safari:'
                    )
                  : isInAppBrowser
                  ? tr(
                      lang,
                      'आपका मौजूदा ब्राउज़र (WhatsApp / इन-ऐप व्यू) डायरेक्ट इंस्टॉल सपोर्ट नहीं करता। पहले Chrome/Safari में खोलें:',
                      'Your current in-app browser does not support direct app installation. Open in Chrome/Safari first:'
                    )
                  : tr(
                      lang,
                      'यह ब्राउज़र डायरेक्ट इंस्टॉल पॉपअप सपोर्ट नहीं कर रहा है। आप इसे सीधे अपनी होम स्क्रीन पर जोड़ सकते हैं:',
                      'Direct install prompt is unavailable in this browser. Add this app to your Home Screen in 2 easy steps:'
                    )}
              </p>

              {isIOS ? (
                <ol className="text-xs space-y-2.5 text-[#3B1818] dark:text-[#F5EFE6] bg-[#FAF6EE] dark:bg-[#1B1412] border border-[#D4AF37]/35 rounded-xl p-3 list-decimal pl-7 leading-relaxed">
                  <li>
                    <span>{tr(lang, 'Safari टूलबार में', 'Tap the')} </span>
                    <Share className="w-3.5 h-3.5 inline text-[#8B1E1E] dark:text-[#F5D076] mx-0.5" />{' '}
                    <strong>{tr(lang, 'Share', 'Share')}</strong>{' '}
                    <span>{tr(lang, 'आइकन पर टैप करें।', 'button in Safari.')}</span>
                  </li>
                  <li>
                    <span>{tr(lang, 'नीचे स्क्रॉल करके', 'Scroll down and tap')} </span>
                    <PlusSquare className="w-3.5 h-3.5 inline text-[#8B1E1E] dark:text-[#F5D076] mx-0.5" />{' '}
                    <strong>{tr(lang, 'Add to Home Screen', 'Add to Home Screen')}</strong>{' '}
                    <span>{tr(lang, 'चुनें।', 'option.')}</span>
                  </li>
                  <li>
                    <span>{tr(lang, 'ऊपर दाईं ओर', 'Tap')} </span>
                    <strong>{tr(lang, 'Add', 'Add')}</strong>{' '}
                    <span>{tr(lang, 'दबाएँ — ऐप होम स्क्रीन पर आ जाएगा।', 'at the top right to finish.')}</span>
                  </li>
                </ol>
              ) : (
                <ol className="text-xs space-y-2.5 text-[#3B1818] dark:text-[#F5EFE6] bg-[#FAF6EE] dark:bg-[#1B1412] border border-[#D4AF37]/35 rounded-xl p-3 list-decimal pl-7 leading-relaxed">
                  {isInAppBrowser && (
                    <li>
                      <span>{tr(lang, 'ऊपर दाईं ओर', 'Tap')} </span>
                      <MoreVertical className="w-3.5 h-3.5 inline text-[#8B1E1E] dark:text-[#F5D076]" />{' '}
                      <span>{tr(lang, 'दबाएँ और', 'and select')} </span>
                      <strong>{tr(lang, 'Open in Chrome / Browser', 'Open in Chrome / Browser')}</strong>
                      <span>{tr(lang, ' चुनें।', '.')}</span>
                    </li>
                  )}
                  <li>
                    <span>{tr(lang, 'ब्राउज़र मेनू', 'Open browser menu')} </span>
                    <MoreVertical className="w-3.5 h-3.5 inline text-[#8B1E1E] dark:text-[#F5D076]" />{' '}
                    <span>{tr(lang, 'खोलें (ऊपर दाईं ओर)।', '(top-right corner).')}</span>
                  </li>
                  <li>
                    <PlusSquare className="w-3.5 h-3.5 inline text-[#8B1E1E] dark:text-[#F5D076] mr-1" />
                    <strong>
                      {tr(lang, 'होम स्क्रीन पर जोड़ें / ऐप इंस्टॉल करें', 'Add to Home screen / Install app')}
                    </strong>{' '}
                    <span>{tr(lang, 'पर टैप करें।', 'and confirm Install.')}</span>
                  </li>
                </ol>
              )}

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="flex-1 min-h-[40px] rounded-xl bg-[#FAF6EE] hover:bg-[#F3E9D2] dark:bg-[#32241F] text-[#6E1414] dark:text-[#F5D076] border border-[#D4AF37] font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{tr(lang, 'लिंक कॉपी हुआ!', 'Link Copied!')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>{tr(lang, 'लिंक कॉपी करें', 'Copy Link')}</span>
                    </>
                  )}
                </button>
                <a
                  href={getAppShareUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF6EE] hover:bg-[#F3E9D2] dark:bg-[#32241F] text-[#6E1414] dark:text-[#F5D076] border border-[#D4AF37] font-bold text-xs inline-flex items-center justify-center gap-1"
                  title={tr(lang, 'नए टैब में खोलें', 'Open in Browser Tab')}
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{tr(lang, 'ब्राउज़र', 'Open')}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowAddToHomeModal(false)}
                  className="flex-1 min-h-[40px] rounded-xl bg-[#8B1E1E] hover:bg-[#6E1414] text-white font-bold text-xs cursor-pointer"
                >
                  {tr(lang, 'समझ गया', 'Got It')}
                </button>
              </div>
            </div>
          </div>,
          document.getElementById('ssa-app-shell') || document.body
        )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ lang?: Lang }> = ({ lang = 'hi' }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-3 left-3 z-[140] inline-flex items-center gap-1.5 rounded-lg bg-amber-600/95 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg border border-amber-300/60"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {tr(lang, 'ऑफ़लाइन मोड — कैश्ड ऐप सक्रिय है', 'Offline Mode — Cached app active')}
      </span>
    </div>
  );
};
