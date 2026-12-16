import React, { useState } from 'react';
import {
  Camera,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  UserRound,
  X,
} from 'lucide-react';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { ApkDownloadButton } from './ApkDownloadButton';
import { PWAInstallButton } from './PWAInstallButton';

interface HelpCentreProps {
  lang: Lang;
}

const DEFAULT_ASTROLOGER_PHOTO = './assets/aistudio/ashtrologer_photo_d8859bb2.jpeg';

export const HelpCentre: React.FC<HelpCentreProps> = ({ lang }) => {
  const [photoSrc, setPhotoSrc] = useState<string>(DEFAULT_ASTROLOGER_PHOTO);
  const [photoFailed, setPhotoFailed] = useState<boolean>(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoSrc(reader.result);
        setPhotoFailed(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const contacts = [
    {
      id: 'primary',
      badge: '01',
      roleHi: 'प्रधान आचार्य (Primary Support)',
      roleEn: 'Primary Astrologer Helpline',
      displayNumber: '+917275547797',
      telHref: 'tel:+917275547797',
      waHref:
        'https://wa.me/917275547797?text=' +
        encodeURIComponent(
          tr(
            lang,
            'नमस्ते आचार्य जी, मुझे श्री सम्पूर्ण एस्ट्रोलॉजी ऐप से ज्योतिषीय परामर्श चाहिए।',
            'Namaste Acharya Ji, I need astrology guidance from Shri Sampurna Astrology.'
          )
        ),
    },
    {
      id: 'secondary',
      badge: '02',
      roleHi: 'सहायक आचार्य (Secondary Support)',
      roleEn: 'Secondary Astrologer Helpline',
      displayNumber: '9451140566',
      telHref: 'tel:9451140566',
      waHref:
        'https://wa.me/919451140566?text=' +
        encodeURIComponent(
          tr(
            lang,
            'नमस्ते आचार्य जी, मुझे श्री सम्पूर्ण एस्ट्रोलॉजी ऐप से ज्योतिषीय सहायता चाहिए।',
            'Namaste Acharya Ji, I need astrology support from Shri Sampurna Astrology.'
          )
        ),
    },
  ];

  return (
    <div className="bg-gradient-to-br from-[#FFFDF9] via-[#FAF6EE] to-[#F3E9D2] border-2 border-[#D4AF37] rounded-2xl p-3.5 sm:p-5 shadow-sm space-y-4 text-[#2D241E]">
      {/* Astrologer Profile Row: Side-by-side Grid on Mobile & Desktop */}
      <div className="grid grid-cols-[88px_minmax(0,1fr)] sm:grid-cols-[120px_minmax(0,1fr)] items-center gap-3.5 sm:gap-5">
        <div className="relative shrink-0">
          <div className="w-[88px] h-[88px] sm:w-[120px] sm:h-[120px] rounded-2xl border-2 border-[#D4AF37] overflow-hidden shadow-md bg-[#FAF6EE] flex items-center justify-center">
            {!photoFailed ? (
              <img
                src={photoSrc}
                alt={tr(lang, 'ज्योतिष आचार्य प्रोफ़ाइल फोटो', 'Astrologer Profile Photo')}
                className="w-full h-full object-cover object-top"
                onError={() => setPhotoFailed(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-[#8B1E1E]/75 p-2 text-center">
                <UserRound className="w-10 h-10 sm:w-12 sm:h-12 mb-1" />
                <span className="text-[10px] font-semibold leading-tight">
                  {tr(lang, 'आचार्य फोटो', 'Astrologer Photo')}
                </span>
              </div>
            )}
          </div>
          <label
            title={tr(lang, 'फोटो बदलें', 'Change Photo')}
            className="absolute -bottom-1.5 -right-1.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#8B1E1E] hover:bg-[#6E1414] text-[#F5D076] border-2 border-[#FFFDF9] shadow-md flex items-center justify-center cursor-pointer transition-colors"
          >
            <Camera className="w-3.5 h-3.5" />
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </label>
        </div>

        <div className="min-w-0 flex flex-col justify-center gap-1.5 text-left">
          <h2 className="text-[15px] sm:text-lg font-bold font-serif-title text-[#6E1414] leading-snug">
            {tr(
              lang,
              'श्री सम्पूर्ण ज्योतिष परामर्श एवं सहायता केंद्र',
              'Shri Sampurna Astrology Support & Consultation'
            )}
          </h2>

          <p className="text-[11.5px] sm:text-sm text-[#594A42] leading-snug">
            {tr(
              lang,
              'कुंडली विश्लेषण, विवाह मिलान, दशा उपाय या ऐप सहायता के लिए आचार्य जी से सीधे कॉल या WhatsApp करें।',
              'Connect directly via phone call or WhatsApp with our astrologers for Kundli reading, remedies, or app support.'
            )}
          </p>

          <div className="inline-flex self-start items-center gap-1.5 text-[10.5px] sm:text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {tr(
                lang,
                'प्रातः 9:00 – रात्रि 9:00 बजे',
                'Daily · 9:00 AM – 9:00 PM IST'
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Two Contact Phone Cards with Aligned tel: & WhatsApp Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#D4AF37]/45">
        {contacts.map((contact) => (
          <div
            key={contact.id}
            className="bg-[#FFFDF9] border border-[#D4AF37]/75 rounded-xl p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6B5B4E] block truncate">
                  {tr(lang, contact.roleHi, contact.roleEn)}
                </span>
                <a
                  href={contact.telHref}
                  className="text-[15px] sm:text-base font-bold text-[#6E1414] hover:underline font-mono tracking-tight tabular-nums inline-block mt-0.5"
                >
                  {contact.displayNumber}
                </a>
              </div>
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FAF6EE] border border-[#D4AF37] text-[#6E1414] flex items-center justify-center text-[11px] font-bold shrink-0">
                {contact.badge}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 w-full">
              <a
                href={contact.telHref}
                className="h-9 sm:h-10 w-full bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs transition-all"
              >
                <Phone className="w-3.5 h-3.5 text-[#F5D076] shrink-0" />
                <span>{tr(lang, 'कॉल करें', 'Call Now')}</span>
              </a>

              <a
                href={contact.waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 sm:h-10 w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs transition-all"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Android WebAPK, Direct APK & Offline HTML Section */}
      <div className="pt-3 border-t border-[#D4AF37]/45 flex flex-col gap-2.5 bg-[#FFFDF9] rounded-xl p-3 border border-[#D4AF37]/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FAF6EE] border border-[#D4AF37] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-[#8B1E1E]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#6E1414] truncate">
                {tr(
                  lang,
                  'मोबाइल की होम स्क्रीन पर ऐप इंस्टॉल करें (PWA)',
                  'Install App on Mobile Home Screen (PWA)'
                )}
              </p>
              <p className="text-[11px] text-[#594A42]">
                {tr(
                  lang,
                  'सीधे मोबाइल की होम स्क्रीन पर ऐप की तरह इंस्टॉल करें या ऑफ़लाइन HTML संस्करण सहेजें।',
                  'Install directly to your phone home screen as a standalone PWA, or save the offline HTML version.'
                )}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton
              lang={lang}
              label={tr(lang, 'इंस्टॉल करें', 'Install App')}
              className="h-9 px-3.5 rounded-xl bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white border border-[#D4AF37]/60 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 shadow-xs transition-all cursor-pointer"
              iconClassName="w-3.5 h-3.5 text-[#F5D076]"
            />
            <ApkDownloadButton
              href="/shri_sampurna_astrology_offline.html"
              fileName="Shri_Sampurna_Astrology_Offline.html"
              label={tr(lang, 'ऑफ़लाइन HTML ऐप', 'Offline HTML App')}
              downloadingLabel={tr(lang, 'डाउनलोड हो रहा है...', 'Downloading...')}
              className="h-9 px-3 rounded-xl bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-all"
              iconClassName="w-3.5 h-3.5 text-[#8B1E1E]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface HelpCentreModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Lang;
}

export const HelpCentreModal: React.FC<HelpCentreModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[120] bg-black/65 backdrop-blur-[2px] flex items-center justify-center safe-modal-inset p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl modal-max-vh overflow-y-auto bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl shadow-2xl p-3 sm:p-5 space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FAF6EE] border border-[#D4AF37] flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4 text-[#8B1E1E]" />
            </div>
            <h2 className="text-sm sm:text-base font-bold font-serif-title text-[#6E1414] truncate">
              {tr(lang, 'सहायता केंद्र (Help Centre)', 'Help Centre & Astrologer Support')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'बंद करें', 'Close')}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:bg-[#FAF6EE] text-[#6E1414] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <HelpCentre lang={lang} />
      </div>
    </div>
  );
};
