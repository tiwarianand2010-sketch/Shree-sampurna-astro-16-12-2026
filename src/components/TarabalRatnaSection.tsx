import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Gem,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BirthDetails, ChartData, Place } from '../astro/models';
import { DashaPeriod } from '../astro/dasha';
import {
  computeTarabalAndChandrabal,
  TARA_CYCLE_INFO,
} from '../astro/phase1_engines';
import { computeExtendedPhaladeshModules } from '../astro/extended_phaladesh_modules';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';

interface TarabalRatnaSectionProps {
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  place: Place;
  lang: Lang;
}

export const TarabalRatnaSection: React.FC<TarabalRatnaSectionProps> = ({
  chart,
  details,
  dashaList,
  place,
  lang,
}) => {
  const todayLocal = new Date();
  const [dateStr, setDateStr] = useState<string>(
    `${todayLocal.getFullYear()}-${String(todayLocal.getMonth() + 1).padStart(2, '0')}-${String(
      todayLocal.getDate()
    ).padStart(2, '0')}`
  );

  const selectedDate = useMemo(() => {
    const [y, m, d] = dateStr.split('-').map(Number);
    if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
      return new Date(y, m - 1, d);
    }
    return new Date();
  }, [dateStr]);

  const tc = useMemo(
    () => computeTarabalAndChandrabal(chart, selectedDate, place),
    [chart, selectedDate, place]
  );

  const ratnaReport = useMemo(
    () => computeExtendedPhaladeshModules(chart, dashaList, details).comprehensiveRatna,
    [chart, dashaList, details]
  );

  const setToday = () => {
    const n = new Date();
    setDateStr(
      `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(
        n.getDate()
      ).padStart(2, '0')}`
    );
  };

  return (
    <div className="space-y-5 text-[#2D241E]">
      {/* PART A: PERSONAL TARABAL & CHANDRABAL */}
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/45 pb-3">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-[#8B1E1E]" />
            <div>
              <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
                {tr(
                  lang,
                  'व्यक्तिगत ताराबल व चंद्रबल (जन्म नक्षत्र आधारित)',
                  'Personal Tarabal & Chandrabal (Daily Transit Strength)'
                )}
              </h3>
              <p className="text-xs text-[#5C4B3B]">
                {details.name} · {tr(lang, 'जन्म राशि:', 'Natal Moon:')}{' '}
                <strong>{S.sign(tc.natalMoonSign, lang)}</strong> ·{' '}
                {tr(lang, 'जन्म नक्षत्र:', 'Natal Nakshatra:')}{' '}
                <strong>{S.nakshatra(tc.natalMoonNak, lang)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#D4AF37]" />
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="bg-[#FAF6EE] border border-[#D4AF37] rounded-lg px-2.5 py-1 text-xs font-semibold text-[#6E1414] focus:outline-none"
            />
            <button
              type="button"
              onClick={setToday}
              className="px-2.5 py-1 rounded-lg bg-[#8B1E1E] text-white text-xs font-bold"
            >
              {tr(lang, 'आज', 'Today')}
            </button>
          </div>
        </div>

        {/* Overall Score & Transit Moon Summary */}
        <div
          className={`rounded-2xl border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            tc.overallScore >= 75
              ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
              : tc.overallScore >= 50
              ? 'bg-amber-50 border-amber-400 text-amber-950'
              : 'bg-rose-50 border-rose-300 text-rose-950'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {tc.overallScore >= 50 ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0" />
              )}
              <h4 className="text-sm sm:text-base font-bold">
                {tr(lang, tc.overallStatusHi, tc.overallStatusEn)}
              </h4>
            </div>
            <p className="text-xs opacity-90">
              {tr(lang, 'गोचर चंद्र स्थिति:', 'Transit Moon:')}{' '}
              <strong>{S.sign(tc.transitMoonSign, lang)}</strong> ·{' '}
              <strong>{S.nakshatra(tc.transitMoonNak, lang)}</strong> (
              {tr(lang, `चरण ${tc.transitMoonPada}`, `P${tc.transitMoonPada}`)})
            </p>
          </div>

          <div className="bg-white/85 border border-black/10 rounded-xl px-4 py-2 text-center shrink-0">
            <span className="text-[10px] text-[#5C4B3B] block">
              {tr(lang, 'दिन का समग्र बल', 'Day Strength')}
            </span>
            <strong className="text-xl font-mono font-extrabold text-[#8B1E1E] tabular-nums">
              {tc.overallScore}%
            </strong>
          </div>
        </div>

        {/* Tarabal & Chandrabal Side-by-Side Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          <div
            className={`rounded-xl border p-3.5 space-y-2 ${
              tc.taraAuspicious
                ? 'bg-emerald-50/60 border-emerald-300'
                : 'bg-rose-50/70 border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#6E1414]">
                {tr(
                  lang,
                  `ताराबल #${tc.taraNumber}: ${tc.taraNameHi}`,
                  `Tarabal #${tc.taraNumber}: ${tc.taraNameEn}`
                )}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${
                  tc.taraAuspicious
                    ? 'bg-emerald-200/80 text-emerald-950'
                    : 'bg-rose-200/80 text-rose-950'
                }`}
              >
                {tc.taraAuspicious
                  ? tr(lang, 'शुभ तारा', 'Auspicious')
                  : tr(lang, 'सावधानी', 'Caution')}
              </span>
            </div>
            <p className="leading-relaxed text-[#2D241E]">
              {tr(lang, tc.taraDescHi, tc.taraDescEn)}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 space-y-2 ${
              tc.chandraStatus === 'shubh'
                ? 'bg-emerald-50/60 border-emerald-300'
                : tc.chandraStatus === 'madhyam'
                ? 'bg-amber-50/60 border-amber-300'
                : 'bg-rose-50/70 border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#6E1414]">
                {tr(lang, tc.chandraLabelHi, tc.chandraLabelEn)}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${
                  tc.chandraStatus === 'shubh'
                    ? 'bg-emerald-200/80 text-emerald-950'
                    : tc.chandraStatus === 'madhyam'
                    ? 'bg-amber-200/80 text-amber-950'
                    : 'bg-rose-200/80 text-rose-950'
                }`}
              >
                {tc.chandraStatus === 'shubh'
                  ? tr(lang, 'शुभ चंद्र', 'Strong')
                  : tc.chandraStatus === 'madhyam'
                  ? tr(lang, 'मध्यम', 'Moderate')
                  : tr(lang, 'प्रतिकूल', 'Weak')}
              </span>
            </div>
            <p className="leading-relaxed text-[#2D241E]">
              {tr(lang, tc.chandraDescHi, tc.chandraDescEn)}
            </p>
          </div>
        </div>

        {/* 9-Tara Cycle Grid */}
        <div className="space-y-2">
          <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <span>{tr(lang, 'नव-तारा चक्र स्थिति (9 Tara Cycle)', '9-Tara Cycle Reference')}</span>
          </h4>
          <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5 text-[10.5px]">
            {TARA_CYCLE_INFO.map((item) => {
              const isActive = item.num === tc.taraNumber;
              return (
                <div
                  key={item.num}
                  className={`rounded-lg border p-2 text-center transition-all ${
                    isActive
                      ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-xs ring-2 ring-[#D4AF37]'
                      : item.good
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50/60 border-rose-200 text-rose-950'
                  }`}
                >
                  <span className="font-mono font-bold block">{item.num}</span>
                  <strong className="block leading-tight mt-0.5">
                    {tr(lang, item.nameHi.replace(' तारा', ''), item.nameEn.replace(' Tara', ''))}
                  </strong>
                  <span
                    className={`block text-[9px] mt-0.5 ${
                      isActive ? 'text-[#F5D076]' : 'opacity-80'
                    }`}
                  >
                    {item.good ? tr(lang, 'शुभ', 'Good') : tr(lang, 'अशुभ', 'Avoid')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#FAF6EE] border border-[#D4AF37]/50 rounded-xl p-3 text-xs">
          <strong className="text-[#8B1E1E]">{tr(lang, 'आज का तारा-चंद्र उपाय:', 'Daily Remedy:')}</strong>{' '}
          {tr(lang, tc.remedyHi, tc.remedyEn)}
        </div>
      </div>

      {/* PART B: DETAILED GEMSTONE WEARING RULES, VIDHI & MUHURAT */}
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-3">
          <div className="flex items-center gap-2">
            <Gem className="w-5 h-5 text-[#8B1E1E]" />
            <div>
              <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
                {tr(
                  lang,
                  'विस्तृत रत्न चयन, धारण विधि एवं शुभ मुहूर्त नियम',
                  'Detailed Gemstone Recommendations, Wearing Vidhi & Muhurat'
                )}
              </h3>
              <p className="text-xs text-[#5C4B3B]">
                {tr(
                  lang,
                  'लग्नेश, पंचमेश व भाग्येश पर आधारित रत्न, उपरत्न, धातु, अंगुली, मंत्र एवं प्राण-प्रतिष्ठा विधि',
                  'Lagna, 5th & 9th Lord gemstones with substitutes, weight, metal, finger, Hora & purification Vidhi'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Recommended Gemstones */}
        <div className="grid grid-cols-1 gap-3.5">
          {ratnaReport.recommended.map((gem, idx) => (
            <div
              key={idx}
              className="bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-2xl p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/35 pb-2">
                <div>
                  <span className="text-[10.5px] font-bold text-[#8B1E1E] uppercase block">
                    {tr(lang, gem.roleHi, gem.roleEn)} · {S.planet(gem.planet, lang)}
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-[#6E1414]">
                    {tr(lang, gem.gemHi, gem.gemEn)}
                  </h4>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-[#D4AF37]/60 text-[11px] font-bold text-[#6E1414]">
                  {tr(lang, 'वैकल्पिक उपरत्न:', 'Uparatna:')}{' '}
                  {tr(lang, gem.uparatnaHi, gem.uparatnaEn)}
                </span>
              </div>

              <p className="text-xs text-[#3B1818] leading-relaxed">
                {tr(lang, gem.suitabilityHi, gem.suitabilityEn)}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-white border border-[#D4AF37]/40 rounded-lg p-2">
                  <span className="text-[10px] text-[#6B5B4E] block">
                    {tr(lang, 'भार (Weight)', 'Weight')}
                  </span>
                  <strong className="text-[#6E1414]">{gem.weight}</strong>
                </div>
                <div className="bg-white border border-[#D4AF37]/40 rounded-lg p-2">
                  <span className="text-[10px] text-[#6B5B4E] block">
                    {tr(lang, 'धातु (Metal)', 'Metal')}
                  </span>
                  <strong className="text-[#6E1414]">{tr(lang, gem.metalHi, gem.metalEn)}</strong>
                </div>
                <div className="bg-white border border-[#D4AF37]/40 rounded-lg p-2">
                  <span className="text-[10px] text-[#6B5B4E] block">
                    {tr(lang, 'अंगुली (Finger)', 'Finger')}
                  </span>
                  <strong className="text-[#6E1414]">{tr(lang, gem.fingerHi, gem.fingerEn)}</strong>
                </div>
                <div className="bg-white border border-[#D4AF37]/40 rounded-lg p-2">
                  <span className="text-[10px] text-[#6B5B4E] block">
                    {tr(lang, 'वार व होरा मुहूर्त', 'Day & Hora Muhurat')}
                  </span>
                  <strong className="text-[#8B1E1E]">
                    {tr(lang, gem.dayHi, gem.dayEn)} ({tr(lang, gem.horaHi, gem.horaEn)})
                  </strong>
                </div>
              </div>

              <div className="bg-white border border-[#D4AF37]/45 rounded-xl p-3 space-y-1.5 text-xs">
                <div>
                  <strong className="text-[#8B1E1E]">
                    {tr(lang, 'सिद्ध बीज मंत्र (108 जप):', 'Energizing Beej Mantra (108x):')}
                  </strong>{' '}
                  <span className="font-semibold text-[#6E1414]">{gem.mantra}</span>
                </div>
                <div className="text-[#3B1818] leading-relaxed">
                  <strong className="text-[#6E1414]">
                    {tr(lang, 'शुद्धिकरण व धारण विधि:', 'Purification & Wearing Vidhi:')}
                  </strong>{' '}
                  {tr(lang, gem.purificationVidhiHi, gem.purificationVidhiEn)}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* General Shastra-Sammat Ratna Muhurat & Vidhi Protocol */}
        <div className="bg-emerald-50/70 border border-emerald-300 rounded-2xl p-4 space-y-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-emerald-950 text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>
              {tr(
                lang,
                'रत्न प्राण-प्रतिष्ठा एवं मुहूर्त के आवश्यक शास्त्रीय नियम',
                'Essential Vedic Gemstone Muhurat & Energization Rules'
              )}
            </span>
          </div>
          <p className="text-emerald-950 leading-relaxed">
            {tr(lang, ratnaReport.generalProtocolHi, ratnaReport.generalProtocolEn)}
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11.5px] text-emerald-950">
            <li className="bg-white/80 rounded-lg p-2.5 border border-emerald-200">
              <strong>{tr(lang, '१. शुक्ल पक्ष व ताराबल:', '1. Shukla Paksha & Tarabal:')}</strong>{' '}
              {tr(
                lang,
                'रत्न सदैव शुक्ल पक्ष में, अपने शुभ ताराबल (ऊपर 2, 4, 6, 8, 9 तारा) व ग्रहण-मुक्त दिन में ही धारण करें।',
                'Always wear gemstones during Shukla Paksha (waxing Moon) on an auspicious Tarabal day free from eclipses.'
              )}
            </li>
            <li className="bg-white/80 rounded-lg p-2.5 border border-emerald-200">
              <strong>{tr(lang, '२. पंचामृत शुद्धिकरण:', '2. Panchamrit Shuddhikaran:')}</strong>{' '}
              {tr(
                lang,
                'अंगूठी को कच्चा दूध, गंगाजल, दही, घी, शहद व तुलसी जल में स्नान कराकर धूप-दीप दिखाएं।',
                'Bathe the ring in unboiled milk, Gangajal, honey, ghee, and pure water, then offer incense & lamp.'
              )}
            </li>
            <li className="bg-white/80 rounded-lg p-2.5 border border-emerald-200">
              <strong>{tr(lang, '३. खुली पीठ (Open Back) सेटिंग:', '3. Open-Back Ring Setting:')}</strong>{' '}
              {tr(
                lang,
                'रत्न का निचला सिरा त्वचा को स्पर्श करे और उसमें कोई दरार, काला धब्बा या दूधियापन न हो।',
                'Ensure the gemstone touches your skin beneath the ring setting and is free from cracks or dark inclusions.'
              )}
            </li>
            <li className="bg-white/80 rounded-lg p-2.5 border border-emerald-200">
              <strong>{tr(lang, '४. नीलम व गोमेद परीक्षण:', '4. Mandatory Trial Rule:')}</strong>{' '}
              {tr(
                lang,
                'नीलम (Blue Sapphire), गोमेद या लहसुनिया सीधे सोने में जड़वाने से पहले 3–7 दिन तकिया या बांह पर बांधकर परीक्षण करें।',
                'Test Blue Sapphire, Hessonite, or Cat’s Eye under supervision for 3–7 days before permanent wearing.'
              )}
            </li>
          </ul>
        </div>

        {/* Prohibited / Avoidable Gemstones */}
        {ratnaReport.prohibited.length > 0 && (
          <div className="bg-rose-50/75 border border-rose-300 rounded-2xl p-4 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-rose-950 text-sm">
              <Sun className="w-4 h-4 text-rose-700" />
              <span>
                {tr(
                  lang,
                  'निषिद्ध / अशुभ रत्न (इन्हें बिना परामर्श कदापि धारण न करें)',
                  'Prohibited Gemstones (Avoid Wearing Without Expert Advice)'
                )}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {ratnaReport.prohibited.map((pg, idx) => (
                <div
                  key={idx}
                  className="bg-white/90 border border-rose-200 rounded-xl p-2.5 space-y-0.5"
                >
                  <div className="font-bold text-rose-900">
                    {tr(lang, pg.gemHi, pg.gemEn)} ({S.planet(pg.planet, lang)}) —{' '}
                    <span className="font-mono text-[10.5px]">
                      {tr(lang, `भाव ${pg.ruledHouses.join(', ')}`, `H${pg.ruledHouses.join(', ')}`)}
                    </span>
                  </div>
                  <p className="text-[11px] text-rose-950/90 leading-snug">
                    {tr(lang, pg.reasonHi, pg.reasonEn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
