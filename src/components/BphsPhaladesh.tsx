import React, { useEffect, useMemo, useState } from 'react';
import { BirthDetails, ChartData } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { DashaPeriod } from '../astro/dasha';
import { generatePhaladeshReport } from '../astro/phaladesh_engine';
import { safeGetItem, safeSetItem } from '../utils/safeStorage';
import {
  Activity,
  BookOpen,
  Briefcase,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Compass,
  Gem,
  HeartHandshake,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Type,
  User,
} from 'lucide-react';

interface BphsPhaladeshProps {
  chart: ChartData;
  dashaList: DashaPeriod[];
  details?: BirthDetails;
  lang: Lang;
  isPrintMode?: boolean;
}

type PhaladeshSectionFilter =
  | 'all'
  | 'personality'
  | 'career'
  | 'gemstones'
  | 'health'
  | 'domains';

export const BphsPhaladesh: React.FC<BphsPhaladeshProps> = ({
  chart,
  dashaList,
  details,
  lang,
  isPrintMode = false,
}) => {
  const report = useMemo(
    () => generatePhaladeshReport(chart, dashaList, new Date(), details),
    [chart, dashaList, details]
  );
  const ext = report.extended;

  const [sectionFilter, setSectionFilter] = useState<PhaladeshSectionFilter>('all');
  const [openCards, setOpenCards] = useState<Record<string, boolean>>({
    personality: true,
    naming: true,
    career: true,
    direction: true,
    ratna: true,
    longevity: true,
    health: true,
    yogas: true,
    domains: true,
    remedies: true,
    sadhana: true,
  });

  const isCardOpen = (key: string) => isPrintMode || openCards[key] !== false;
  const toggleCard = (key: string) => {
    setOpenCards((prev) => ({ ...prev, [key]: prev[key] === false }));
  };

  // 40-day Sadhana completion tracker persisted per chart
  const storageKey = useMemo(() => {
    const dob = details?.wallTime
      ? `${details.wallTime.year}-${details.wallTime.month}-${details.wallTime.day}`
      : chart.utc.toISOString().slice(0, 10);
    return `sadhana_40d_${dob}_${chart.lagnaSign}`;
  }, [details, chart]);

  const [completedDays, setCompletedDays] = useState<number[]>([]);

  useEffect(() => {
    try {
      const saved = safeGetItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCompletedDays(parsed);
      } else {
        setCompletedDays([]);
      }
    } catch {
      setCompletedDays([]);
    }
  }, [storageKey]);

  const toggleDay = (day: number) => {
    setCompletedDays((prev) => {
      const next = prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day].sort((a, b) => a - b);
      safeSetItem(storageKey, JSON.stringify(next));
      return next;
    });
  };

  const filterTabs: { id: PhaladeshSectionFilter; labelHi: string; labelEn: string }[] = [
    { id: 'all', labelHi: 'सभी खंड', labelEn: 'All Sections' },
    { id: 'personality', labelHi: 'व्यक्तित्व व नामकरण', labelEn: 'Personality & Naming' },
    { id: 'career', labelHi: 'करियर व दिशा', labelEn: 'Career & Direction' },
    { id: 'gemstones', labelHi: 'संपूर्ण रत्न व उपाय', labelEn: 'Gemstones & Remedies' },
    { id: 'health', labelHi: 'आयु व स्वास्थ्य', labelEn: 'Longevity & Health' },
    { id: 'domains', labelHi: '11 भाव व साधना', labelEn: '11 Domains & Sadhana' },
  ];

  const showBlock = (group: PhaladeshSectionFilter) =>
    isPrintMode || sectionFilter === 'all' || sectionFilter === group;

  return (
    <div className="space-y-2.5 sm:space-y-4 font-devanagari overflow-x-hidden">
      {/* Interactive Section Filter Pills */}
      {!isPrintMode && (
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {filterTabs.map((t) => {
            const active = sectionFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSectionFilter(t.id)}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full text-[10.5px] sm:text-xs font-bold whitespace-nowrap max-w-full transition-colors border ${
                  active
                    ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-xs'
                    : 'bg-[#FFFDF9] text-[#6E1414] border-[#D4AF37]/55 hover:bg-[#FAF6EE]'
                }`}
              >
                {tr(lang, t.labelHi, t.labelEn)}
              </button>
            );
          })}
        </div>
      )}

      {/* =======================================================
          GROUP 1: PERSONALITY ESSAY & NAMING GUIDE
         ======================================================= */}
      {showBlock('personality') && (
        <>
          {/* 1. Detailed Personality, Nature, Hobbies & Lifestyle Essay */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('personality')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <User className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '1. विस्तृत व्यक्तित्व, स्वभाव, रुचि एवं जीवन शैली लेख',
                    '1. Detailed Personality, Temperament, Interests & Lifestyle Essay'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('personality') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('personality') && (
              <div className="space-y-4 text-xs sm:text-[13px]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C4B3B]">
                  <span>
                    <strong className="text-[#6E1414]">{tr(lang, 'लग्न:', 'Lagna:')}</strong>{' '}
                    {S.sign(ext.personalityEssay.lagnaSign, lang)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#6E1414]">{tr(lang, 'लग्नेश:', 'Lagnesh:')}</strong>{' '}
                    {S.planet(ext.personalityEssay.lagnaLord, lang)} (
                    {tr(
                      lang,
                      `भाव ${ext.personalityEssay.lagnaLordHouse}`,
                      `H${ext.personalityEssay.lagnaLordHouse}`
                    )}
                    )
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#6E1414]">
                      {tr(lang, 'बली ग्रह (D1/D9):', 'Strongest (D1/D9):')}
                    </strong>{' '}
                    {S.planet(ext.personalityEssay.strongestD1Planet, lang)} /{' '}
                    {S.planet(ext.personalityEssay.strongestD9Planet, lang)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#6E1414]">{tr(lang, 'गण:', 'Gana:')}</strong>{' '}
                    {tr(lang, ext.personalityEssay.ganaHi, ext.personalityEssay.ganaEn)}
                  </span>
                </div>

                <div className="space-y-3 text-[#2D241E] leading-relaxed">
                  {(lang === 'hi'
                    ? ext.personalityEssay.paragraphsHi
                    : ext.personalityEssay.paragraphsEn
                  ).map((para, idx) => (
                    <p key={idx} className="bg-[#FAF6EE]/70 p-3.5 rounded-xl border border-[#E5D8BF]">
                      {para}
                    </p>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C8A8] space-y-1.5">
                    <div className="font-bold text-[#6E1414]">
                      {tr(lang, 'प्रमुख रुचियां व प्रतिभाएं', 'Personal Hobbies & Talents')}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[#3B1818]">
                      {(lang === 'hi'
                        ? ext.personalityEssay.hobbiesHi
                        : ext.personalityEssay.hobbiesEn
                      ).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200 space-y-1.5">
                    <div className="font-bold text-emerald-900">
                      {tr(lang, 'प्रबल गुण व शक्तियां', 'Core Strengths')}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-emerald-950">
                      {(lang === 'hi'
                        ? ext.personalityEssay.strengthsHi
                        : ext.personalityEssay.strengthsEn
                      ).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200 space-y-1.5">
                    <div className="font-bold text-amber-950">
                      {tr(lang, 'सुधार बिंदु व सामाजिक व्यवहार', 'Growth Areas & Social Style')}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-amber-950">
                      {(lang === 'hi'
                        ? ext.personalityEssay.weaknessesHi
                        : ext.personalityEssay.weaknessesEn
                      ).map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                    <p className="text-[11px] text-[#5C4B3B] pt-1">
                      {tr(
                        lang,
                        ext.personalityEssay.socialStyleHi,
                        ext.personalityEssay.socialStyleEn
                      )}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* 2. Naming Suggestions & Auspicious Letters */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('naming')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Type className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '2. नामकरण सुझाव, जन्म पाया एवं शुभ नामाक्षर',
                    '2. Naming Suggestions, Birth Paya & Auspicious Syllables'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('naming') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('naming') && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D8C8A8]">
                    <span className="block text-[11px] text-[#6B5B4E]">
                      {tr(lang, 'जन्म नक्षत्र व चरण', 'Birth Nakshatra & Pada')}
                    </span>
                    <strong className="text-[#6E1414] text-sm">
                      {tr(lang, ext.namingGuide.nakshatraHi, ext.namingGuide.nakshatraEn)} (
                      {tr(lang, `चरण ${ext.namingGuide.pada}`, `Pada ${ext.namingGuide.pada}`)})
                    </strong>
                  </div>
                  <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D8C8A8]">
                    <span className="block text-[11px] text-[#6B5B4E]">
                      {tr(lang, 'राशि एवं पाया', 'Rashi & Paya')}
                    </span>
                    <strong className="text-[#6E1414] text-sm">
                      {tr(lang, ext.namingGuide.rashiHi, ext.namingGuide.rashiEn)}
                    </strong>
                    <span className="block text-[11px] text-[#5C4B3B]">
                      {tr(lang, ext.namingGuide.payaHi, ext.namingGuide.payaEn)}
                    </span>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-300">
                    <span className="block text-[11px] text-amber-900 font-semibold">
                      {tr(lang, 'प्रमुख शुभ नामाक्षर', 'Primary Namakshar')}
                    </span>
                    <strong className="text-[#8B1E1E] text-lg font-bold">
                      {ext.namingGuide.primarySyllableHi} ({ext.namingGuide.primarySyllableEn})
                    </strong>
                  </div>
                  <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D8C8A8]">
                    <span className="block text-[11px] text-[#6B5B4E]">
                      {tr(lang, 'शुभ नामांक (अंकज्योतिष)', 'Lucky Name Numbers')}
                    </span>
                    <strong className="text-[#6E1414] text-sm font-mono tabular-nums">
                      {ext.namingGuide.luckyNameNumbers.join(' / ')}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C8A8] space-y-2">
                    <div className="font-bold text-[#6E1414]">
                      {tr(
                        lang,
                        `पारंपरिक व पौराणिक नाम ("${ext.namingGuide.primarySyllableHi}" से)`,
                        `Traditional Names (from "${ext.namingGuide.primarySyllableEn}")`
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#8B1E1E]">
                      {(lang === 'hi'
                        ? ext.namingGuide.traditionalNamesHi
                        : ext.namingGuide.traditionalNamesEn
                      ).join('  ·  ')}
                    </p>
                    <div className="text-[11px] text-[#5C4B3B]">
                      {tr(lang, 'नक्षत्र के चारों चरण अक्षर:', 'All 4 Charan Syllables:')}{' '}
                      <strong>
                        {ext.namingGuide.allCharanSyllablesHi
                          .map((s, idx) => `${s} (${ext.namingGuide.allCharanSyllablesEn[idx]})`)
                          .join(' · ')}
                      </strong>
                    </div>
                  </div>

                  <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C8A8] space-y-2">
                    <div className="font-bold text-[#6E1414]">
                      {tr(
                        lang,
                        `आधुनिक व सार्थक नाम ("${ext.namingGuide.primarySyllableHi}" से)`,
                        `Modern Meaningful Names (from "${ext.namingGuide.primarySyllableEn}")`
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#8B1E1E]">
                      {(lang === 'hi'
                        ? ext.namingGuide.modernNamesHi
                        : ext.namingGuide.modernNamesEn
                      ).join('  ·  ')}
                    </p>
                    <div className="text-[11px] text-[#5C4B3B]">
                      <strong>
                        {tr(lang, 'शुभ स्वर/वर्ण संगति:', 'Auspicious Sound Guide:')}
                      </strong>{' '}
                      {tr(
                        lang,
                        ext.namingGuide.auspiciousVowelsHi,
                        ext.namingGuide.auspiciousVowelsEn
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-[#3B1818] leading-relaxed bg-[#FAF6EE]/60 p-3 rounded-xl border border-[#E5D8BF]">
                  {tr(lang, ext.namingGuide.guidanceHi, ext.namingGuide.guidanceEn)}
                </p>
              </div>
            )}
          </section>
        </>
      )}

      {/* =======================================================
          GROUP 2: CAREER VS BUSINESS & WORK DIRECTION
         ======================================================= */}
      {showBlock('career') && (
        <>
          {/* 4. Career vs Business & Winning Sectors */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('career')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Briefcase className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '3. नौकरी बनाम व्यापार विश्लेषण एवं सफलता के सटीक क्षेत्र',
                    '3. Job vs Business Analysis & Winning Career Sectors'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('career') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('career') && (
              <div className="space-y-4 text-xs">
                <div className="bg-amber-50/75 border border-amber-300 rounded-xl p-3.5 space-y-1">
                  <div className="text-sm font-bold text-[#6E1414]">
                    {tr(lang, ext.careerDeepDive.verdictTitleHi, ext.careerDeepDive.verdictTitleEn)}
                  </div>
                  <p className="text-[#3B1818] leading-relaxed">
                    {tr(
                      lang,
                      ext.careerDeepDive.verdictSummaryHi,
                      ext.careerDeepDive.verdictSummaryEn
                    )}
                  </p>
                </div>

                {/* Suitability Bars */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      labelHi: 'नौकरी / प्रशासन (6 व 10वां भाव)',
                      labelEn: 'Job / Service (6th & 10th)',
                      pct: ext.careerDeepDive.jobPct,
                      color: 'bg-[#8B1E1E]',
                    },
                    {
                      labelHi: 'व्यापार / उद्यम (7 व 11वां भाव)',
                      labelEn: 'Business / Trade (7th & 11th)',
                      pct: ext.careerDeepDive.businessPct,
                      color: 'bg-emerald-700',
                    },
                    {
                      labelHi: 'स्वतंत्र पेशा / परामर्श (लग्न व 5/9)',
                      labelEn: 'Independent / Advisory (1st, 5th, 9th)',
                      pct: ext.careerDeepDive.independentPct,
                      color: 'bg-[#B68D2C]',
                    },
                  ].map((bar, i) => (
                    <div key={i} className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D8C8A8] space-y-1.5">
                      <div className="flex justify-between font-bold text-[#6E1414]">
                        <span>{tr(lang, bar.labelHi, bar.labelEn)}</span>
                        <span className="font-mono tabular-nums">{bar.pct}%</span>
                      </div>
                      <div className="w-full h-2 bg-[#EFE6D5] rounded-full overflow-hidden">
                        <div className={`h-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Top Winning Sectors */}
                <div className="space-y-2">
                  <div className="font-bold text-[#6E1414]">
                    {tr(
                      lang,
                      'सफलता देने वाले शीर्ष 5 उद्योग व कार्यक्षेत्र (D10 व अमात्यकारक आधारित):',
                      'Top 5 Winning Career Sectors (D10 & Amatyakaraka Matched):'
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {ext.careerDeepDive.winningSectors.map((sec, idx) => (
                      <div
                        key={idx}
                        className="bg-[#FAF6EE]/80 p-3 rounded-xl border border-[#D8C8A8] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 font-bold text-[#6E1414]">
                          <span>
                            {idx + 1}. {tr(lang, sec.titleHi, sec.titleEn)}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-[#8B1E1E] shrink-0">
                            {S.planet(sec.driverPlanet, lang)}
                          </span>
                        </div>
                        <p className="text-[#3B1818] text-[11px] leading-relaxed">
                          {tr(lang, sec.reasonHi, sec.reasonEn)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-rose-50/75 border border-rose-200 rounded-xl p-3 text-rose-950">
                  <strong>
                    {tr(lang, 'सावधानी योग्य क्षेत्र (कम प्रभाव):', 'Fields to Approach Cautiously:')}
                  </strong>{' '}
                  {(lang === 'hi'
                    ? ext.careerDeepDive.avoidSectorsHi
                    : ext.careerDeepDive.avoidSectorsEn
                  ).join(' · ')}
                </div>
              </div>
            )}
          </section>

          {/* 5. Auspicious Career Direction & Location */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('direction')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Compass className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '4. कार्यक्षेत्र की शुभ दिशा एवं स्थान चयन (जन्मस्थान बनाम प्रवास)',
                    '4. Lucky Career Direction & Place Selection (Birthplace vs Relocation)'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('direction') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('direction') && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D4AF37]/60">
                    <span className="block text-[11px] text-[#6B5B4E]">
                      {tr(lang, 'सर्वश्रेष्ठ शुभ दिशा', 'Primary Lucky Direction')}
                    </span>
                    <strong className="text-sm text-[#8B1E1E]">
                      {tr(
                        lang,
                        ext.careerDirection.primaryDirectionHi,
                        ext.careerDirection.primaryDirectionEn
                      )}
                    </strong>
                  </div>
                  <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D4AF37]/60">
                    <span className="block text-[11px] text-[#6B5B4E]">
                      {tr(lang, 'द्वितीय सहयोगी दिशा', 'Secondary Direction')}
                    </span>
                    <strong className="text-sm text-[#6E1414]">
                      {tr(
                        lang,
                        ext.careerDirection.secondaryDirectionHi,
                        ext.careerDirection.secondaryDirectionEn
                      )}
                    </strong>
                  </div>
                  <div className="bg-emerald-50/75 p-3.5 rounded-xl border border-emerald-200">
                    <span className="block text-[11px] text-emerald-900">
                      {tr(lang, 'स्थान चयन निष्कर्ष', 'Place Verdict')}
                    </span>
                    <strong className="text-xs sm:text-sm text-emerald-950">
                      {tr(
                        lang,
                        ext.careerDirection.relocationTitleHi,
                        ext.careerDirection.relocationTitleEn
                      )}
                    </strong>
                  </div>
                </div>

                <p className="text-[#2D241E] leading-relaxed bg-[#FAF6EE]/70 p-3 rounded-xl border border-[#E5D8BF]">
                  <strong>{tr(lang, 'ज्योतिषीय आधार:', 'Astrological Basis:')}</strong>{' '}
                  {tr(lang, ext.careerDirection.basisHi, ext.careerDirection.basisEn)}{' '}
                  {tr(
                    lang,
                    ext.careerDirection.relocationAnalysisHi,
                    ext.careerDirection.relocationAnalysisEn
                  )}
                </p>

                <p className="text-[#3B1818] leading-relaxed bg-amber-50/60 p-3 rounded-xl border border-amber-200">
                  <strong>
                    {tr(lang, 'आदर्श कार्य-वातावरण व मेज दिशा:', 'Ideal Workplace Traits:')}
                  </strong>{' '}
                  {tr(
                    lang,
                    ext.careerDirection.workplaceTraitsHi,
                    ext.careerDirection.workplaceTraitsEn
                  )}
                </p>
              </div>
            )}
          </section>
        </>
      )}

      {/* =======================================================
          GROUP 3: COMPREHENSIVE RATNA REPORT & REMEDIES
         ======================================================= */}
      {showBlock('gemstones') && (
        <>
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('ratna')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Gem className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '5. संपूर्ण रत्न परामर्श रिपोर्ट (जीवन, भाग्य, सुख एवं वर्जित रत्न)',
                    '5. Comprehensive Ratna Report (Life, Lucky, Benefic & Prohibited Gems)'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('ratna') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('ratna') && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {ext.comprehensiveRatna.recommended.map((gem, idx) => (
                    <div
                      key={idx}
                      className="bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-xl p-3.5 space-y-2 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#8B1E1E]">
                          {tr(lang, gem.roleHi, gem.roleEn)} · {S.planet(gem.planet, lang)}
                        </div>
                        <div className="text-sm font-bold text-[#6E1414]">
                          {tr(lang, gem.gemHi, gem.gemEn)}
                        </div>
                        <div className="text-[11px] text-[#5C4B3B]">
                          <strong>{tr(lang, 'सस्ता उपरत्न:', 'Uparatna:')}</strong>{' '}
                          {tr(lang, gem.uparatnaHi, gem.uparatnaEn)}
                        </div>
                        <div className="text-[11px] text-[#3B1818] space-y-0.5 pt-1 border-t border-[#E5D8BF]">
                          <div>
                            <strong>{tr(lang, 'वजन:', 'Weight:')}</strong> {gem.weight}
                          </div>
                          <div>
                            <strong>{tr(lang, 'धातु व अंगुली:', 'Metal & Finger:')}</strong>{' '}
                            {tr(lang, gem.metalHi, gem.metalEn)} ·{' '}
                            {tr(lang, gem.fingerHi, gem.fingerEn)}
                          </div>
                          <div>
                            <strong>{tr(lang, 'दिन व होरा:', 'Day & Hora:')}</strong>{' '}
                            {tr(lang, gem.dayHi, gem.dayEn)} ({tr(lang, gem.horaHi, gem.horaEn)})
                          </div>
                        </div>
                        <p className="text-[11px] text-[#4A3B32] leading-relaxed">
                          {tr(lang, gem.suitabilityHi, gem.suitabilityEn)}
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-semibold text-amber-950 bg-white p-2 rounded-lg border border-amber-200">
                          {gem.mantra}
                        </div>
                        <div className="text-[10.5px] text-[#5C4B3B] leading-snug">
                          <strong>{tr(lang, 'शुद्धिकरण व प्राण-प्रतिष्ठा:', 'Purification:')}</strong>{' '}
                          {tr(lang, gem.purificationVidhiHi, gem.purificationVidhiEn)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Prohibited Gemstones Warning */}
                <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-rose-900">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      {tr(
                        lang,
                        'वर्जित रत्न चेतावनी (6, 8, 12 एवं मारकेश — ये रत्न भूलकर भी न पहनें)',
                        'Strictly Prohibited Gemstones (6th, 8th, 12th & Maraka Lords — Avoid Wearing)'
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ext.comprehensiveRatna.prohibited.map((pr, idx) => (
                      <div
                        key={idx}
                        className="bg-white/85 border border-rose-200 rounded-lg p-2.5 text-[11px] text-rose-950"
                      >
                        <div className="font-bold">
                          {S.planet(pr.planet, lang)} — {tr(lang, pr.gemHi, pr.gemEn)}
                        </div>
                        <p className="mt-0.5 leading-relaxed">
                          {tr(lang, pr.reasonHi, pr.reasonEn)}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-rose-900">
                    {tr(
                      lang,
                      ext.comprehensiveRatna.generalProtocolHi,
                      ext.comprehensiveRatna.generalProtocolEn
                    )}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Vedic Remedies & Mantra Schedule */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('remedies')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <HeartHandshake className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    'शांति उपाय, वैदिक मंत्र एवं दान विधान',
                    'Vedic Remedies, Mantra Japa & Charitable Guidance'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('remedies') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('remedies') && (
              <div className="space-y-3 text-xs">
                {report.remedies.map((rem, idx) => (
                  <div
                    key={idx}
                    className="bg-[#FAF6EE]/80 border border-[#D4AF37]/50 rounded-xl p-3.5 space-y-2"
                  >
                    <div className="font-bold text-[#6E1414]">
                      {tr(lang, rem.titleHi, rem.titleEn)}
                    </div>
                    <div className="font-serif italic text-[11px] text-amber-950 bg-white p-2 rounded border border-amber-200">
                      “{rem.shloka}”
                    </div>
                    <div className="text-[#8B1E1E] font-bold">
                      {tr(lang, 'मंत्र:', 'Mantra:')} {rem.mantra}
                    </div>
                    <p className="text-[#3B1818] leading-relaxed">
                      <strong>{tr(lang, 'दान व आचरण:', 'Action & Charity:')}</strong>{' '}
                      {tr(lang, rem.charityHi, rem.charityEn)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* =======================================================
          GROUP 4: LONGEVITY & AGE-WISE HEALTH TIMELINE
         ======================================================= */}
      {showBlock('health') && (
        <>
          {/* 6. Vedic Longevity Assessment */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('longevity')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Activity className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '6. आयु विचार एवं दीर्घायु विश्लेषण (त्रिक-युग्म व होरा लग्न)',
                    '6. Vedic Longevity Assessment (Classical Three-Pair & Hora Lagna)'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('longevity') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('longevity') && (
              <div className="space-y-3 text-xs">
                <div className="bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-[#5C4B3B] block">
                      {tr(lang, 'शास्त्रीय आयु वर्ग:', 'Classical Longevity Category:')}
                    </span>
                    <strong className="text-base text-[#6E1414]">
                      {tr(
                        lang,
                        ext.longevityReport.categoryLabelHi,
                        ext.longevityReport.categoryLabelEn
                      )}
                    </strong>
                  </div>
                  <div className="text-xs font-semibold text-[#8B1E1E]">
                    {tr(
                      lang,
                      ext.longevityReport.classicalSpanHi,
                      ext.longevityReport.classicalSpanEn
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ext.longevityReport.factors.map((f, idx) => (
                    <div
                      key={idx}
                      className="bg-[#FAF6EE]/70 border border-[#D8C8A8] rounded-xl p-3"
                    >
                      <div className="font-bold text-[#6E1414]">
                        {tr(lang, f.labelHi, f.labelEn)}
                      </div>
                      <div className="text-[#3B1818] mt-0.5">
                        {tr(lang, f.valueHi, f.valueEn)}
                      </div>
                    </div>
                  ))}
                </div>

                {ext.longevityReport.sensitivePeriods.length > 0 && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-1.5">
                    <div className="font-bold text-amber-950">
                      {tr(
                        lang,
                        'संवेदनशील मारकेश / अष्टमेश दशा कालखंड (रक्षात्मक सावधानी हेतु):',
                        'Sensitive Maraka / 8th-Lord Dasha Windows (For Preventive Care):'
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ext.longevityReport.sensitivePeriods.map((sp, i) => (
                        <div
                          key={i}
                          className="bg-white/90 px-3 py-2 rounded-lg border border-amber-200 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="font-bold text-[#6E1414]">
                            {S.planet(sp.lord, lang)} ({tr(lang, sp.roleHi, sp.roleEn)})
                          </span>
                          <span className="font-mono tabular-nums text-[#5C4B3B]">
                            {tr(
                              lang,
                              `आयु ${sp.startAge}–${sp.endAge}`,
                              `Age ${sp.startAge}–${sp.endAge}`
                            )}{' '}
                            ({sp.dateRange})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-xl p-3.5 space-y-1.5">
                  <div className="font-bold text-[#8B1E1E]">
                    {tr(lang, 'महामृत्युंजय रक्षा मंत्र:', 'Mahamrityunjaya Protection Mantra:')}{' '}
                    <span className="font-serif text-[#6E1414]">
                      {ext.longevityReport.mahamrityunjayaMantra}
                    </span>
                  </div>
                  <p className="text-[#3B1818] leading-relaxed">
                    {tr(lang, ext.longevityReport.remediesHi, ext.longevityReport.remediesEn)}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* 7. Age-Wise Health & Disease Timeline */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <button
              type="button"
              onClick={() => toggleCard('health')}
              className="w-full min-h-[36px] flex items-center justify-between gap-2 text-left border-b border-[#D4AF37]/30 pb-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <HeartPulse className="w-4 h-4 text-[#8B1E1E] shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                  {tr(
                    lang,
                    '7. आयु-अनुसार स्वास्थ्य एवं रोग संभावना (0–18 से 61+ वर्ष)',
                    '7. Age-Wise Health & Disease Timeline (Ages 0–18 to 61+)'
                  )}
                </h3>
              </div>
              {!isPrintMode &&
                (isCardOpen('health') ? (
                  <ChevronUp className="w-4 h-4 text-[#6E1414] shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E1414] shrink-0" />
                ))}
            </button>

            {isCardOpen('health') && (
              <div className="space-y-3 text-xs">
                <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D8C8A8] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-[#6E1414]">
                      {tr(lang, 'आयुर्वेदिक प्रकृति:', 'Prakriti:')}
                    </strong>{' '}
                    {tr(lang, ext.healthTimeline.constitutionHi, ext.healthTimeline.constitutionEn)}
                  </span>
                  <span>
                    <strong className="text-[#6E1414]">
                      {tr(lang, 'स्वास्थ्य संकेतक ग्रह:', 'Health Watch Planets:')}
                    </strong>{' '}
                    {ext.healthTimeline.vulnerablePlanets.map((p) => S.planet(p, lang)).join(', ')}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {ext.healthTimeline.ageBrackets.map((ab, idx) => (
                    <div
                      key={idx}
                      className="bg-[#FAF6EE]/75 border border-[#D4AF37]/50 rounded-xl p-3.5 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-sm text-[#6E1414]">
                          {tr(lang, `आयु ${ab.ageRange} वर्ष`, `Ages ${ab.ageRange} yrs`)} —{' '}
                          {tr(lang, ab.phaseTitleHi, ab.phaseTitleEn)}
                        </strong>
                        <span className="text-[11px] font-mono text-[#8B1E1E]">
                          {tr(lang, 'दशा:', 'Dasha:')}{' '}
                          {tr(lang, ab.activeDashasHi, ab.activeDashasEn)}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[#5C4B3B]">
                        <strong>{tr(lang, 'संवेदनशील अंग/प्रणाली:', 'Sensitive Systems:')}</strong>{' '}
                        {tr(lang, ab.vulnerableSystemsHi, ab.vulnerableSystemsEn)}
                      </div>
                      <p className="text-[#2D241E] leading-relaxed">
                        {tr(lang, ab.forecastHi, ab.forecastEn)}
                      </p>
                      <div className="text-[11px] text-emerald-950 bg-emerald-50/70 px-2.5 py-1.5 rounded-lg border border-emerald-200">
                        <strong>{tr(lang, 'आहार, योग एवं बचाव:', 'Preventive Diet & Yoga:')}</strong>{' '}
                        {tr(lang, ab.preventiveCareHi, ab.preventiveCareEn)}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-[#3B1818]">
                  <strong>{tr(lang, 'ग्रह शांति स्वास्थ्य नियम:', 'Health Remedy Protocol:')}</strong>{' '}
                  {tr(
                    lang,
                    ext.healthTimeline.grahaShantiHealthHi,
                    ext.healthTimeline.grahaShantiHealthEn
                  )}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* =======================================================
          GROUP 5: CORE LAGNESH, YOGAS, 11 DOMAINS & 40-DAY SADHANA
         ======================================================= */}
      {showBlock('domains') && (
        <>
          {/* Core Chart Summary + Lagnesh & Rashi Shlokas */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <h3 className="text-sm font-bold text-[#6E1414] flex items-center gap-2 border-b border-[#D4AF37]/30 pb-2">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>
                {tr(
                  lang,
                  'मूल जन्म आधार: लग्न, लग्नेश, चंद्र राशि व राशीश',
                  'Core Birth Foundation: Lagna, Lagnesh, Moon Sign & Lord'
                )}
              </span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40 text-center">
                <span className="block text-[10px] text-[#6B5B4E] font-bold">
                  {tr(lang, 'लग्न (Ascendant)', 'Lagna')}
                </span>
                <strong className="text-sm text-[#6E1414] font-serif-title">
                  {S.sign(report.lagnaSign, lang)}
                </strong>
              </div>
              <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40 text-center">
                <span className="block text-[10px] text-[#6B5B4E] font-bold">
                  {tr(lang, 'लग्नेश (Lagnesh)', 'Lagnesh')}
                </span>
                <strong className="text-sm text-[#8B1E1E] font-serif-title">
                  {S.planet(report.lagnaLord, lang)}
                </strong>
                <span className="block text-[10px] text-[#4A3B32] mt-0.5">
                  {tr(lang, `भाव ${report.lagnaLordHouse} में`, `In House ${report.lagnaLordHouse}`)}
                </span>
              </div>
              <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40 text-center">
                <span className="block text-[10px] text-[#6B5B4E] font-bold">
                  {tr(lang, 'जन्म राशि', 'Moon Sign')}
                </span>
                <strong className="text-sm text-[#6E1414] font-serif-title">
                  {S.sign(report.moonSign, lang)}
                </strong>
              </div>
              <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40 text-center">
                <span className="block text-[10px] text-[#6B5B4E] font-bold">
                  {tr(lang, 'राशीश (Rashesh)', 'Moon Lord')}
                </span>
                <strong className="text-sm text-[#8B1E1E] font-serif-title">
                  {S.planet(report.moonLord, lang)}
                </strong>
                <span className="block text-[10px] text-[#4A3B32] mt-0.5">
                  {tr(lang, `भाव ${report.moonLordHouse} में`, `In House ${report.moonLordHouse}`)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-amber-50/75 border border-amber-200 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-[#6E1414]">
                  {tr(lang, 'लग्नेश फलम् (भाव आधारित श्लोक)', 'Lagnesh Placement Phaladesh')}
                </div>
                <div className="font-serif italic text-amber-950 font-semibold bg-white/80 p-2.5 rounded-lg border border-amber-200">
                  “{report.lagneshShloka}”
                </div>
                <p className="text-[#3B1818] leading-relaxed">
                  {tr(lang, report.lagneshMeaningHi, report.lagneshMeaningEn)}
                </p>
              </div>

              <div className="bg-amber-50/75 border border-amber-200 rounded-xl p-3.5 space-y-2">
                <div className="font-bold text-[#6E1414]">
                  {tr(lang, 'जन्म राशि स्वरूप एवं स्वभाव', 'Natal Moon Sign Characteristics')}
                </div>
                <div className="font-serif italic text-amber-950 font-semibold bg-white/80 p-2.5 rounded-lg border border-amber-200">
                  “{report.rashiShloka}”
                </div>
                <p className="text-[#3B1818] leading-relaxed">
                  {tr(lang, report.rashiMeaningHi, report.rashiMeaningEn)}
                </p>
              </div>
            </div>
          </section>

          {/* Detected Yogas & Doshas */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3 print-avoid-break">
            <div className="flex items-center gap-2 border-b border-[#D4AF37]/30 pb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-[#6E1414]">
                {tr(
                  lang,
                  'कुंडली में निर्मित प्रमुख राजयोग, धनयोग एवं दोष विश्लेषण',
                  'Detected Rajyogas, Dhana Yogas & Dosha Analysis'
                )}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {report.yogas.map((y, idx) => {
                const isDosha = y.category === 'dosha';
                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3.5 space-y-2 print-avoid-break ${
                      isDosha
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-emerald-50/70 border-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span className={isDosha ? 'text-rose-900' : 'text-emerald-900'}>
                        {tr(lang, y.nameHi, y.nameEn)}
                      </span>
                      <span className="text-[11px] font-semibold">
                        {isDosha
                          ? tr(lang, 'विशेष ध्यान', 'Dosha Check')
                          : tr(lang, 'शुभ योग', 'Auspicious')}
                      </span>
                    </div>
                    <div className="font-serif italic text-[11px] bg-white/80 p-2 rounded-lg border border-black/10 text-[#3B1818]">
                      “{y.shloka}”
                    </div>
                    <p className="text-[#3B1818] leading-relaxed">
                      {tr(lang, y.descHi, y.descEn)}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 11 Personalized Life Domains */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5">
            <div className="flex items-center gap-2 border-b border-[#D4AF37]/30 pb-2">
              <BookOpen className="w-4 h-4 text-[#8B1E1E]" />
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                {tr(
                  lang,
                  '11 जीवन क्षेत्रों का विस्तृत एवं सकारण फलादेश',
                  'Personalized Predictions Across 11 Life Domains'
                )}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
              {report.domains.map((dom) => (
                <div
                  key={dom.id}
                  className="bg-[#FAF6EE]/75 border border-[#D4AF37]/50 rounded-xl p-3.5 space-y-2 print-avoid-break"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-[#6E1414]">
                      {tr(lang, dom.titleHi, dom.titleEn)}
                    </h4>
                    <span className="text-[11px] font-bold text-[#8B1E1E] shrink-0">
                      {tr(lang, `भाव ${dom.houseNo}`, `House ${dom.houseNo}`)}
                    </span>
                  </div>
                  <div className="font-serif italic text-[11px] text-amber-950 bg-white/80 p-2 rounded border border-amber-200/70">
                    “{dom.shloka}”
                  </div>
                  <p className="text-[#2D241E] font-medium leading-relaxed">
                    {tr(lang, dom.predictionHi, dom.predictionEn)}
                  </p>
                  <p className="text-[11px] text-[#5C4B3B] bg-white/70 p-2 rounded-lg border border-[#E5D8BF]">
                    <strong>{tr(lang, 'ग्रह आधार:', 'Planetary Basis:')}</strong>{' '}
                    {tr(lang, dom.reasonHi, dom.reasonEn)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 40-Day Sadhana Protocol & Interactive Tracker */}
          <section className="bg-[#FFFDF9] rounded-xl sm:rounded-2xl border border-[#D4AF37] p-3 sm:p-4 shadow-xs space-y-2.5 sm:space-y-3.5 print-avoid-break">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/30 pb-2">
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                {tr(lang, report.sadhana40Days.titleHi, report.sadhana40Days.titleEn)}
              </h3>
              <span className="text-xs font-bold text-[#6E1414] tabular-nums">
                {completedDays.length} / 40 {tr(lang, 'दिन पूर्ण', 'Days Completed')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                <strong className="text-[#6E1414] block mb-1">
                  {tr(lang, 'प्रातःकाल नियम', 'Morning Protocol')}
                </strong>
                <p className="text-[#3B1818] leading-relaxed">
                  {tr(lang, report.sadhana40Days.morningHi, report.sadhana40Days.morningEn)}
                </p>
              </div>
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                <strong className="text-[#6E1414] block mb-1">
                  {tr(lang, 'संध्या साधना', 'Evening Protocol')}
                </strong>
                <p className="text-[#3B1818] leading-relaxed">
                  {tr(lang, report.sadhana40Days.eveningHi, report.sadhana40Days.eveningEn)}
                </p>
              </div>
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                <strong className="text-[#6E1414] block mb-1">
                  {tr(lang, 'साप्ताहिक दान एवं संकल्प', 'Weekly Charity & Tracking')}
                </strong>
                <p className="text-[#3B1818] leading-relaxed">
                  {tr(lang, report.sadhana40Days.weeklyHi, report.sadhana40Days.weeklyEn)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {Array.from({ length: 40 }, (_, i) => i + 1).map((day) => {
                const done = completedDays.includes(day);
                if (isPrintMode) {
                  return (
                    <div
                      key={day}
                      className="border border-[#D4AF37] rounded-md py-1.5 text-center text-[10px] font-mono bg-[#FAF6EE]"
                    >
                      {done ? '☑' : '☐'} {day}
                    </div>
                  );
                }
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`min-h-[40px] border rounded-lg py-1.5 px-1 text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                      done
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-[#FAF6EE] text-[#6E1414] border-[#D8C8A8] hover:border-[#D4AF37]'
                    }`}
                  >
                    {done ? (
                      <CheckSquare className="w-3 h-3 shrink-0" />
                    ) : (
                      <Square className="w-3 h-3 shrink-0 opacity-60" />
                    )}
                    <span>{day}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
