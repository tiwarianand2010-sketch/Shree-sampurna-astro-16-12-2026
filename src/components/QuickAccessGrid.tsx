import React from 'react';
import {
  BookOpen,
  Clock,
  Compass,
  Crown,
  Flame,
  Globe,
  Layers,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';

export type QuickAccessAction =
  | 'planets'
  | 'dasha'
  | 'predictions'
  | 'kp'
  | 'shodashvarga'
  | 'lalkitab'
  | 'varshaphal'
  | 'rajyoga'
  | 'gochar';

interface QuickAccessGridProps {
  lang: Lang;
  onSelect: (action: QuickAccessAction) => void;
}

export const QuickAccessGrid: React.FC<QuickAccessGridProps> = ({ lang, onSelect }) => {
  const items: {
    id: QuickAccessAction;
    titleHi: string;
    titleEn: string;
    subHi: string;
    subEn: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'planets',
      titleHi: 'ग्रह',
      titleEn: 'Planets',
      subHi: 'अंश व नक्षत्र',
      subEn: 'Positions',
      icon: Globe,
    },
    {
      id: 'dasha',
      titleHi: 'दशा',
      titleEn: 'Dasha',
      subHi: 'विंशोत्तरी व योगिनी',
      subEn: 'Vimshottari & Char',
      icon: Clock,
    },
    {
      id: 'predictions',
      titleHi: 'भविष्यवाणी',
      titleEn: 'Predictions',
      subHi: 'संपूर्ण फलादेश',
      subEn: 'Life Reading',
      icon: BookOpen,
    },
    {
      id: 'kp',
      titleHi: 'केपी प्रणाली',
      titleEn: 'KP System',
      subHi: 'सब-लॉर्ड व कार्येश',
      subEn: 'Cusps & Significators',
      icon: Compass,
    },
    {
      id: 'shodashvarga',
      titleHi: 'षोडशवर्ग',
      titleEn: 'Shodashvarga',
      subHi: 'D1 – D60 चक्र',
      subEn: 'All 16 Vargas',
      icon: Layers,
    },
    {
      id: 'lalkitab',
      titleHi: 'लाल किताब',
      titleEn: 'Lal Kitab',
      subHi: 'ऋण व अचूक उपाय',
      subEn: 'Rins & Remedies',
      icon: Flame,
    },
    {
      id: 'varshaphal',
      titleHi: 'वर्षफल',
      titleEn: 'Varshaphal',
      subHi: 'मुंथा व वर्ष कुंडली',
      subEn: 'Tajika Annual',
      icon: Sun,
    },
    {
      id: 'rajyoga',
      titleHi: 'राज योग',
      titleEn: 'Raj Yoga',
      subHi: 'योग एवं दोष',
      subEn: 'Yogas & Doshas',
      icon: Crown,
    },
    {
      id: 'gochar',
      titleHi: 'गोचर',
      titleEn: 'Gochar',
      subHi: 'तात्कालिक भ्रमण',
      subEn: 'Live Transit',
      icon: RefreshCw,
    },
  ];

  return (
    <div className="pt-2 border-t border-[#D4AF37]/35 space-y-1.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[11px] font-bold text-[#6E1414]">
          {tr(lang, 'त्वरित ज्योतिष मॉड्यूल (Quick Access)', 'Quick Access Modules')}
        </span>
        <span className="text-[10px] text-[#6B5B4E]">
          {tr(lang, 'खोलने के लिए टैप करें', 'Tap to open')}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className="group bg-[#FAF6EE] hover:bg-[#F3E9D2] active:scale-[0.98] border border-[#D4AF37]/60 hover:border-[#8B1E1E] rounded-xl px-2 py-2 sm:py-2.5 flex flex-col items-center justify-center text-center transition-all shadow-2xs min-w-0"
            >
              <div className="w-7 h-7 rounded-full bg-white border border-[#D4AF37]/70 flex items-center justify-center mb-1 group-hover:bg-[#8B1E1E] transition-colors">
                <Icon className="w-3.5 h-3.5 text-[#8B1E1E] group-hover:text-[#F5D076] transition-colors" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-[#6E1414] leading-tight truncate w-full">
                {tr(lang, item.titleHi, item.titleEn)}
              </span>
              <span className="text-[9.5px] sm:text-[10px] text-[#5C4B3B] leading-tight truncate w-full mt-0.5">
                {tr(lang, item.subHi, item.subEn)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
