import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, PlayCircle, Sparkles, X } from 'lucide-react';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { WEB_AD_PREVIEW_SECONDS } from '../services/adService';

interface RewardedAdModalProps {
  isOpen: boolean;
  lang: Lang;
  onComplete: () => void;
  onClose: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  isOpen,
  lang,
  onComplete,
  onClose,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(WEB_AD_PREVIEW_SECONDS);
  const [rewardGranted, setRewardGranted] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setSecondsLeft(WEB_AD_PREVIEW_SECONDS);
      setRewardGranted(false);
      return;
    }

    setSecondsLeft(WEB_AD_PREVIEW_SECONDS);
    setRewardGranted(false);

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && secondsLeft === 0 && !rewardGranted) {
      setRewardGranted(true);
      onComplete();
    }
  }, [isOpen, secondsLeft, rewardGranted, onComplete]);

  if (!isOpen || typeof document === 'undefined') return null;

  const progressPct = Math.min(
    100,
    Math.round(((WEB_AD_PREVIEW_SECONDS - secondsLeft) / WEB_AD_PREVIEW_SECONDS) * 100)
  );

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[140] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 safe-modal-inset"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-modal-title"
    >
      <div className="w-full max-w-sm bg-[#FFFDF9] dark:bg-[#241B18] border-2 border-[#D4AF37] rounded-2xl overflow-hidden shadow-2xl text-[#2D241E] dark:text-[#F5EFE6]">
        {/* Header */}
        <div className="bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <PlayCircle className="w-4 h-4 text-[#F5D076] shrink-0" />
            <span id="rewarded-ad-modal-title" className="text-xs sm:text-sm font-bold text-[#F5D076] truncate">
              {tr(lang, 'Ad Preview — +1 AI क्रेडिट कमाएँ', 'Ad Preview — Earn +1 AI Credit')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'बंद करें', 'Close')}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simulated Video Frame */}
        <div className="p-4 space-y-3.5">
          <div className="relative rounded-xl bg-[linear-gradient(145deg,#2D1212,#4A1616)] border border-[#D4AF37]/60 p-4 text-center text-white space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/10 border border-[#D4AF37]/40 text-[10px] font-bold text-[#F5D076]">
              <Sparkles className="w-3 h-3" />
              <span>{tr(lang, 'प्रायोजित विज्ञापन पूर्वावलोकन', 'Sponsored Ad Preview')}</span>
            </div>

            {rewardGranted ? (
              <div className="py-2 space-y-1.5">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <p className="text-sm font-bold text-[#F5D076]">
                  {tr(lang, '+1 AI क्रेडिट जोड़ दिया गया!', '+1 AI Credit Added!')}
                </p>
                <p className="text-[11px] text-white/80">
                  {tr(
                    lang,
                    'अब आप वैदिक ज्योतिष एआई से अपना प्रश्न पूछ सकते हैं।',
                    'You can now ask your Vedic astrology question.'
                  )}
                </p>
              </div>
            ) : (
              <div className="py-2 space-y-1.5">
                <div className="text-2xl font-bold font-mono text-[#F5D076] tabular-nums">
                  {secondsLeft}s
                </div>
                <p className="text-xs font-medium text-white/90">
                  {tr(
                    lang,
                    'श्री सम्पूर्ण वैदिक पंचांग, मुहूर्त एवं संपूर्ण कुंडली परामर्श',
                    'Shri Sampurna Vedic Panchang, Muhurat & Kundli Consultation'
                  )}
                </p>
                <p className="text-[10.5px] text-white/70">
                  {tr(
                    lang,
                    `+1 मुफ़्त क्रेडिट के लिए कृपया ${secondsLeft} सेकंड प्रतीक्षा करें...`,
                    `Please wait ${secondsLeft}s to receive +1 free AI credit...`
                  )}
                </p>
              </div>
            )}

            {/* Progress bar */}
            <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#F5D076] transition-all duration-500 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            {rewardGranted ? (
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
              >
                {tr(lang, 'जारी रखें (+1 क्रेडिट प्राप्त)', 'Continue (+1 Credit Granted)')}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-[#D4AF37]/60 bg-[#FAF6EE] dark:bg-[#32241F] text-[#6E1414] dark:text-[#F5D076] text-xs font-bold cursor-pointer"
              >
                {tr(lang, 'रद्द करें (क्रेडिट नहीं मिलेगा)', 'Cancel (No Credit)')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.getElementById('ssa-app-shell') || document.body
  );
};
