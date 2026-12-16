import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Gem,
  Globe,
  Grid3X3,
  Heart,
  HeartHandshake,
  Layers,
  ListChecks,
  MessageCircleQuestion,
  Phone,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Table2,
  UserCheck,
} from 'lucide-react';
import { Lang } from '../astro/strings';
import { tr, trKey } from '../astro/i18n_ui';

export type KundliTabId =
  | 'traditional'
  | 'lagna'
  | 'navamsa'
  | 'chandra'
  | 'chalit'
  | 'planets'
  | 'phaladesh'
  | 'vivah_milan'
  | 'daily_horoscope'
  | 'muhurat_vrat'
  | 'prashna'
  | 'tarabal_ratna'
  | 'btr'
  | 'planets_all'
  | 'chalit_table'
  | 'birth_details'
  | 'panchang'
  | 'ashtakavarga'
  | 'karakamsha'
  | 'swamsha'
  | 'gochar'
  | 'shadbala'
  | 'prastara'
  | 'bhava_drishti'
  | 'maitri'
  | 'download_pdf'
  | 'reports'
  | 'ask_question'
  | 'help_centre';

export interface KundliTabMeta {
  id: KundliTabId;
  labelHi: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const KUNDLI_TABS: KundliTabMeta[] = [
  { id: 'traditional', labelHi: 'पारंपरिक', labelEn: 'Traditional', icon: Compass },
  { id: 'lagna', labelHi: 'लग्न', labelEn: 'Lagna', icon: Sun },
  { id: 'navamsa', labelHi: 'नवमांश', labelEn: 'Navamsha', icon: Layers },
  { id: 'chandra', labelHi: 'चन्द्र', labelEn: 'Chandra', icon: Sparkles },
  { id: 'chalit', labelHi: 'चलित', labelEn: 'Chalit', icon: Grid3X3 },
  { id: 'planets', labelHi: 'ग्रह स्थिति', labelEn: 'Planetary Positions', icon: Globe },
  { id: 'phaladesh', labelHi: 'फलादेश', labelEn: 'Phaladesh', icon: BookOpen },
  { id: 'vivah_milan', labelHi: 'विवाह मिलान (36 गुण)', labelEn: 'Vivah Milan', icon: Heart },
  { id: 'daily_horoscope', labelHi: 'दैनिक राशिफल', labelEn: 'Daily Horoscope', icon: Sun },
  { id: 'muhurat_vrat', labelHi: 'मुहूर्त व व्रत', labelEn: 'Muhurat & Vrat', icon: Calendar },
  { id: 'prashna', labelHi: 'प्रश्न कुंडली (1–249)', labelEn: 'Prashna 1–249', icon: Compass },
  { id: 'tarabal_ratna', labelHi: 'ताराबल व रत्न विधि', labelEn: 'Tarabal & Ratna', icon: Gem },
  { id: 'btr', labelHi: 'जन्म समय शोधन (BTR)', labelEn: 'Time Rectification', icon: Clock },
  { id: 'planets_all', labelHi: 'ग्रह स्थिति सब', labelEn: 'All Planetary Details', icon: ListChecks },
  { id: 'chalit_table', labelHi: 'चलित तालिका', labelEn: 'Chalit Table', icon: Table2 },
  { id: 'birth_details', labelHi: 'जन्म विवरण', labelEn: 'Birth Details', icon: UserCheck },
  { id: 'panchang', labelHi: 'पंचांग', labelEn: 'Panchang', icon: Calendar },
  { id: 'ashtakavarga', labelHi: 'अष्टक वर्ग', labelEn: 'Ashtakavarga', icon: ShieldCheck },
  { id: 'karakamsha', labelHi: 'कारकांश', labelEn: 'Karakamsha', icon: Star },
  { id: 'swamsha', labelHi: 'स्वांश', labelEn: 'Swamsha', icon: Compass },
  { id: 'gochar', labelHi: 'गोचर', labelEn: 'Gochar', icon: RefreshCw },
  { id: 'shadbala', labelHi: 'षड्बल', labelEn: 'Shadbala', icon: Scale },
  { id: 'prastara', labelHi: 'प्रस्तरअष्टकवर्ग', labelEn: 'Prastara Ashtakavarga', icon: FileSpreadsheet },
  { id: 'bhava_drishti', labelHi: 'भावमध्य पर दृष्टि', labelEn: 'Aspects on Midpoints', icon: Eye },
  { id: 'maitri', labelHi: 'मैत्री चक्र', labelEn: 'Maitri Chakra', icon: HeartHandshake },
  { id: 'download_pdf', labelHi: 'डाउनलोड पीडीएफ', labelEn: 'Download PDF', icon: Download },
  { id: 'reports', labelHi: 'रिपोर्ट्स', labelEn: 'Reports', icon: FileText },
  { id: 'ask_question', labelHi: 'प्रश्न पूछें', labelEn: 'Ask Question', icon: MessageCircleQuestion },
  { id: 'help_centre', labelHi: 'सहायता केंद्र', labelEn: 'Help Centre', icon: Phone },
];

interface HorizontalSlidingTabsProps {
  activeTab: KundliTabId;
  onSelectTab: (id: KundliTabId) => void;
  lang: Lang;
}

export const HorizontalSlidingTabs: React.FC<HorizontalSlidingTabsProps> = ({
  activeTab,
  onSelectTab,
  lang,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Partial<Record<KundliTabId, HTMLButtonElement | null>>>({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollShadows = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateScrollShadows();
    const el = scrollRef.current;
    if (!el) return;
    window.addEventListener('resize', updateScrollShadows);
    return () => window.removeEventListener('resize', updateScrollShadows);
  }, []);

  useEffect(() => {
    const activeBtn = btnRefs.current[activeTab];
    if (activeBtn) {
      try {
        activeBtn.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      } catch {
        // Fallback for older Android WebViews
        const el = scrollRef.current;
        if (el) {
          el.scrollLeft = Math.max(0, activeBtn.offsetLeft - el.clientWidth / 2 + activeBtn.clientWidth / 2);
        }
      }
    }
    const timer = setTimeout(updateScrollShadows, 240);
    return () => clearTimeout(timer);
  }, [activeTab]);

  const scrollByStep = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.65));
    try {
      el.scrollBy({ left: dir * step, behavior: 'smooth' });
    } catch {
      el.scrollLeft += dir * step;
    }
  };

  return (
    <div className="relative bg-[#FFFDF9] border border-[#D4AF37]/70 rounded-xl shadow-xs overflow-hidden">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByStep(-1)}
          aria-label={tr(lang, 'बाएं खिसकाएं', 'Scroll tabs left')}
          className="absolute left-0 top-0 bottom-0 z-10 w-7 bg-gradient-to-r from-[#FFFDF9] via-[#FFFDF9]/95 to-transparent flex items-center justify-start pl-0.5 text-[#6E1414]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollShadows}
        role="tablist"
        aria-label={tr(lang, 'कुंडली अनुभाग', 'Kundli Sections')}
        className="flex items-center gap-1 overflow-x-auto no-scrollbar snap-x snap-proximity px-2 py-1.5 scroll-smooth"
      >
        {KUNDLI_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const tabLabel = trKey(lang, `tab_${tab.id}`);
          return (
            <button
              key={tab.id}
              ref={(el) => {
                btnRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTab(tab.id)}
              className={`snap-center shrink-0 inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all border ${
                isActive
                  ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-xs'
                  : 'bg-[#FAF6EE]/80 text-[#6E1414] border-[#D4AF37]/40 hover:bg-[#F3E9D2]'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isActive ? 'text-[#F5D076]' : 'text-[#B68D2C]'
                }`}
              />
              <span>{tabLabel !== `tab_${tab.id}` ? tabLabel : tr(lang, tab.labelHi, tab.labelEn)}</span>
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByStep(1)}
          aria-label={tr(lang, 'दाएं खिसकाएं', 'Scroll tabs right')}
          className="absolute right-0 top-0 bottom-0 z-10 w-7 bg-gradient-to-l from-[#FFFDF9] via-[#FFFDF9]/95 to-transparent flex items-center justify-end pr-0.5 text-[#6E1414]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
