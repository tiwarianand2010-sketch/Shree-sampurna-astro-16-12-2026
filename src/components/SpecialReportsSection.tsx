import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Baby,
  BookMarked,
  Briefcase,
  CalendarRange,
  ChevronRight,
  Crown,
  FileText,
  Printer,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { BirthDetails, ChartData } from '../astro/models';
import { DashaPeriod } from '../astro/dasha';
import { TransitInfo } from '../astro/transit';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  buildSpecialReportContent,
  SpecialReportId,
} from '../astro/vedic_systems_extra';

interface SpecialReportsSectionProps {
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  lang: Lang;
  onDownloadCompletePdf: () => void;
  onDownloadSummaryPdf: () => void;
}

export const SpecialReportsSection: React.FC<SpecialReportsSectionProps> = ({
  chart,
  details,
  dashaList,
  transits,
  lang,
  onDownloadCompletePdf,
  onDownloadSummaryPdf,
}) => {
  const curYear = new Date().getFullYear();
  const nextYear = curYear + 1;
  const [activeReportId, setActiveReportId] = useState<SpecialReportId | null>(null);

  const reportCards: {
    id: SpecialReportId;
    titleHi: string;
    titleEn: string;
    descHi: string;
    descEn: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      id: 'brihat_kundli',
      titleHi: 'बृहत् कुंडली',
      titleEn: 'Brihat Kundli',
      descHi: 'संपूर्ण जीवन विश्लेषण, ग्रह बल, दशा व रत्न सुझाव',
      descEn: 'Complete life synthesis, strength, Dasha & gemstones',
      icon: BookMarked,
      accent: 'from-[#8B1E1E] to-[#631010]',
    },
    {
      id: 'raj_yoga',
      titleHi: 'राज योग रिपोर्ट',
      titleEn: 'Raj Yoga Report',
      descHi: 'केंद्र-त्रिकोण राजयोग, धन योग व दोष परीक्षण',
      descEn: 'Raj Yogas, Dhana Yoga, Panch Mahapurusha & Doshas',
      icon: Crown,
      accent: 'from-amber-700 to-amber-900',
    },
    {
      id: 'varsh_patrika',
      titleHi: 'वर्ष पत्रिका',
      titleEn: 'Varsh Patrika',
      descHi: `${curYear} ताजिक वर्षफल, मुंथा एवं वर्षेश चक्र`,
      descEn: `${curYear} Tajika Solar Return, Muntha & 12-month forecast`,
      icon: Sparkles,
      accent: 'from-purple-800 to-purple-950',
    },
    {
      id: 'annual_horoscope',
      titleHi: `वार्षिक कुंडली (${curYear} / ${nextYear})`,
      titleEn: `Annual Horoscope (${curYear} / ${nextYear})`,
      descHi: `${curYear} व ${nextYear} का तुलनात्मक वार्षिक भविष्यफल`,
      descEn: `Dual-year trajectory for ${curYear} and ${nextYear}`,
      icon: CalendarRange,
      accent: 'from-blue-800 to-indigo-950',
    },
    {
      id: 'shani_report',
      titleHi: 'शनि रिपोर्ट',
      titleEn: 'Shani Sade Sati & Dhaiya',
      descHi: 'साढ़े साती, ढैय्या स्थिति व शनि शांति उपाय',
      descEn: 'Real-time Saturn Sade Sati, Dhaiya & classic remedies',
      icon: ShieldAlert,
      accent: 'from-slate-700 to-slate-900',
    },
    {
      id: 'shishu_kundli',
      titleHi: 'शिशु कुंडली',
      titleEn: 'Shishu Kundli',
      descHi: 'बाल ज्योतिष, नक्षत्र नामाक्षर व नामकरण सुझाव',
      descEn: 'Child astrology, naming syllables & early vitality',
      icon: Baby,
      accent: 'from-emerald-700 to-emerald-950',
    },
    {
      id: 'career_education',
      titleHi: 'करियर एवं शिक्षा रिपोर्ट',
      titleEn: 'Career & Education Report',
      descHi: 'D10 दशांश, D24 विद्या एवं शीर्ष करियर क्षेत्र',
      descEn: 'D10 Dasamsha, D24 education & top career paths',
      icon: Briefcase,
      accent: 'from-rose-800 to-red-950',
    },
  ];

  const activeReport = useMemo(() => {
    if (!activeReportId) return null;
    return buildSpecialReportContent(
      activeReportId,
      chart,
      details,
      dashaList,
      transits,
      lang
    );
  }, [activeReportId, chart, details, dashaList, transits, lang]);

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
              {tr(lang, 'विशेष ज्योतिषीय रिपोर्ट्स', 'Personalized Special Reports')}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#5C4B3B]">
              {tr(
                lang,
                'आपकी वास्तविक जन्म कुंडली गणना पर आधारित त्वरित रिपोर्ट (निःशुल्क)',
                'Instantly calculated from your real birth chart'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadCompletePdf}
            className="inline-flex items-center gap-1.5 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold border border-[#D4AF37]/50 shadow-xs"
          >
            <FileText className="w-3.5 h-3.5 text-[#F5D076]" />
            <span>{tr(lang, 'संपूर्ण PDF डाउनलोड', 'Complete PDF')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {reportCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveReportId(card.id)}
                className="text-left bg-[#FAF6EE] hover:bg-[#F3E9D2] active:scale-[0.99] border border-[#D4AF37]/70 rounded-xl p-3 flex items-center gap-3 transition-all shadow-2xs"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.accent} flex items-center justify-center shrink-0 shadow-xs`}
                >
                  <Icon className="w-5 h-5 text-[#F5D076]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold text-[#6E1414] truncate">
                    {tr(lang, card.titleHi, card.titleEn)}
                  </div>
                  <div className="text-[10.5px] sm:text-[11px] text-[#5C4B3B] line-clamp-2 mt-0.5 leading-snug">
                    {tr(lang, card.descHi, card.descEn)}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8B1E1E] shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Report Reader Modal */}
      {activeReport &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-xs flex items-center justify-center safe-modal-inset"
            role="dialog"
            aria-modal="true"
          >
          <div className="w-full max-w-2xl modal-max-vh bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h4 className="text-sm sm:text-base font-bold truncate text-[#F5D076]">
                  {tr(lang, activeReport.titleHi, activeReport.titleEn)}
                </h4>
                <p className="text-[10.5px] sm:text-xs text-white/85 truncate">
                  {tr(lang, activeReport.subtitleHi, activeReport.subtitleEn)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveReportId(null)}
                aria-label={tr(lang, 'बंद करें', 'Close')}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Report Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs sm:text-sm text-[#2D241E]">
              {activeReport.blocks.map((block, bIdx) => (
                <div
                  key={bIdx}
                  className="bg-[#FAF6EE] border border-[#D4AF37]/55 rounded-xl p-3.5 space-y-2.5"
                >
                  <h5 className="font-bold text-[#6E1414] text-xs sm:text-sm border-b border-[#D4AF37]/40 pb-1.5">
                    {tr(lang, block.headingHi, block.headingEn)}
                  </h5>

                  {block.highlights && block.highlights.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {block.highlights.map((hl, hIdx) => (
                        <div
                          key={hIdx}
                          className="bg-white rounded-lg border border-[#E5D8BF] px-2.5 py-2"
                        >
                          <div className="text-[10px] text-[#6B5B4E] font-medium">
                            {tr(lang, hl.labelHi, hl.labelEn)}
                          </div>
                          <div className="text-xs font-bold text-[#8B1E1E] mt-0.5">
                            {tr(lang, hl.valueHi, hl.valueEn)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1.5 leading-relaxed text-[12px] sm:text-[13px] text-[#3B1818]">
                    {block.paragraphsHi.map((pHi, pIdx) => (
                      <p key={pIdx}>{tr(lang, pHi, block.paragraphsEn[pIdx] ?? pHi)}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer */}
            <div className="border-t border-[#D4AF37]/45 bg-[#FAF6EE] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 bg-white hover:bg-amber-50 text-[#6E1414] border border-[#D4AF37] px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'प्रिंट करें', 'Print')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveReportId(null);
                    if (activeReportId === 'brihat_kundli') {
                      onDownloadCompletePdf();
                    } else {
                      onDownloadSummaryPdf();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 bg-[linear-gradient(135deg,#8B1E1E,#631010)] text-white px-3 py-1.5 rounded-lg text-xs font-bold"
                >
                  <FileText className="w-3.5 h-3.5 text-[#F5D076]" />
                  <span>{tr(lang, 'PDF डाउनलोड करें', 'Download PDF')}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveReportId(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#6E1414] hover:bg-[#F3E9D2]"
              >
                {tr(lang, 'बंद करें', 'Close')}
              </button>
            </div>
          </div>
        </div>,
        document.getElementById('ssa-app-shell') || document.body
      )}
    </div>
  );
};
