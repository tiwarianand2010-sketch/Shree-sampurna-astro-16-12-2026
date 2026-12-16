import React, { useMemo, useState } from 'react';
import { BirthDetails, ChartData, ChartStyle } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { computeLalKitab, computeVarshaphal } from '../astro/varshaphal_lalkitab_numerology';
import { lagnaView } from '../astro/varga';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { BookOpen, Calendar, Flame, ShieldAlert, Sparkles } from 'lucide-react';

interface VarshaLalKitabSectionProps {
  chart: ChartData;
  details: BirthDetails;
  lang: Lang;
  chartStyle: ChartStyle;
  formatDate: (d: Date) => string;
  initialSubTab?: 'varsha' | 'lalkitab';
}

export const VarshaLalKitabSection: React.FC<VarshaLalKitabSectionProps> = ({
  chart,
  details,
  lang,
  chartStyle,
  formatDate,
  initialSubTab = 'varsha',
}) => {
  const birthYear = details.wallTime?.year ?? details.dateTime.getUTCFullYear();
  const currentYear = new Date().getFullYear();
  const [targetYear, setTargetYear] = useState<number>(Math.max(birthYear, currentYear));
  const [subTab, setSubTab] = useState<'varsha' | 'lalkitab'>(initialSubTab);

  React.useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const varsha = useMemo(
    () => computeVarshaphal(chart, details, targetYear),
    [chart, details, targetYear]
  );
  const lk = useMemo(() => computeLalKitab(chart), [chart]);

  const ChartComp =
    chartStyle === 'north' ? NorthChart : chartStyle === 'east' ? EastChart : SouthChart;
  const yearOptions = useMemo(() => {
    const start = Math.max(birthYear, currentYear - 2);
    return Array.from({ length: 12 }, (_, i) => start + i);
  }, [birthYear, currentYear]);

  return (
    <div className="space-y-5">
      {/* Header & Switcher */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/40 pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#8B1E1E]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                {tr(
                  lang,
                  'ताजिक वर्षफल (Solar Return) एवं लाल किताब विश्लेषण',
                  'Tajika Varshaphal (Solar Return) & Lal Kitab Analysis'
                )}
              </h3>
              <p className="text-xs text-[#5C4B3B]">
                {tr(
                  lang,
                  'मुंथा, वर्षेश, ताजिक योग, सहम एवं लाल किताब कर्म-ऋण व सरल उपाय',
                  'Muntha, Varshesha, Tajika Yogas, Sahams, 12-Month guidance & Lal Kitab karmic Rins'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[#FAF6EE] p-1 rounded-xl border border-[#D4AF37]">
            <button
              type="button"
              onClick={() => setSubTab('varsha')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subTab === 'varsha' ? 'bg-[#8B1E1E] text-white' : 'text-[#6E1414] hover:bg-white'
              }`}
            >
              {tr(lang, 'ताजिक वर्षफल', 'Tajika Varshaphal')}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('lalkitab')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                subTab === 'lalkitab' ? 'bg-[#8B1E1E] text-white' : 'text-[#6E1414] hover:bg-white'
              }`}
            >
              {tr(lang, 'लाल किताब व ऋण', 'Lal Kitab & Rins')}
            </button>
          </div>
        </div>

        {/* SUB-TAB 1: TAJIKA VARSHAPHAL */}
        {subTab === 'varsha' && (
          <div className="space-y-5">
            {/* Year Selector & Core Parameters */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-[#6E1414]">
                  {tr(lang, 'वर्षफल वर्ष चुनें:', 'Select Varsha Year:')}
                </span>
                <select
                  value={targetYear}
                  onChange={(e) => setTargetYear(Number(e.target.value))}
                  className="bg-white border border-[#D4AF37] rounded-lg px-2.5 py-1 font-bold text-[#6E1414] focus:outline-none"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y} ({tr(lang, `आयु ${y - birthYear} वर्ष`, `Age ${y - birthYear}`)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-xs text-[#4A3B32] font-mono">
                <span className="font-sans font-bold text-[#6E1414]">
                  {tr(lang, 'सौर प्रवेश (Solar Return):', 'Solar Return:')}{' '}
                </span>
                {formatDate(varsha.solarReturnUtc)}{' '}
                {new Date(varsha.solarReturnUtc.getTime() + chart.offsetHours * 3600 * 1000)
                  .toISOString()
                  .slice(11, 16)}
              </div>
            </div>

            {/* Chart + Key Indicators */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-5">
                <ChartComp
                  view={lagnaView(varsha.varshaChart)}
                  lang={lang}
                  title={tr(lang, `वर्ष कुंडली (${targetYear})`, `Varsha Kundli (${targetYear})`)}
                  compact
                />
              </div>

              <div className="md:col-span-7 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                    <span className="text-[11px] text-[#6B5B4E] block">
                      {tr(lang, 'वर्ष लग्न', 'Varsha Lagna')}
                    </span>
                    <strong className="text-sm text-[#6E1414]">
                      {S.sign(varsha.varshaChart.lagnaSign, lang)}
                    </strong>
                  </div>
                  <div className="bg-[#FAF6EE] p-3 rounded-xl border border-[#D4AF37]/40">
                    <span className="text-[11px] text-[#6B5B4E] block">
                      {tr(lang, 'मुंथा राशि (भाव)', 'Muntha Sign (House)')}
                    </span>
                    <strong className="text-sm text-[#8B1E1E]">
                      {S.sign(varsha.munthaSign, lang)} ({tr(lang, `भाव ${varsha.munthaHouse}`, `H${varsha.munthaHouse}`)})
                    </strong>
                  </div>
                  <div className="bg-amber-50 p-3 rounded-xl border border-amber-300">
                    <span className="text-[11px] text-amber-800 block font-semibold">
                      {tr(lang, 'वर्षेश (Varshesha)', 'Year Lord (Varshesha)')}
                    </span>
                    <strong className="text-sm text-[#6E1414]">
                      {S.planet(varsha.varshaLord, lang)}
                    </strong>
                  </div>
                </div>

                {/* Tajika Yogas */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[#6E1414] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{tr(lang, 'प्रमुख ताजिक योग', 'Key Tajika Yogas')}</span>
                  </h4>
                  {varsha.tajikaYogas.map((ty, idx) => (
                    <div
                      key={idx}
                      className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-2.5 text-xs"
                    >
                      <div className="font-bold text-emerald-900">
                        {tr(lang, ty.nameHi, ty.nameEn)}
                      </div>
                      <p className="text-emerald-800 mt-0.5 leading-relaxed">
                        {tr(lang, ty.descHi, ty.descEn)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Key Sahams */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-[#6E1414]">
                    {tr(lang, 'प्रमुख ताजिक सहम (Sensitive Points)', 'Key Tajika Sahams')}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    {varsha.sahams.map((sh) => (
                      <div
                        key={sh.id}
                        className="bg-[#FAF6EE] border border-[#D8C8A8] rounded-lg p-2"
                      >
                        <div className="font-bold text-[#6E1414]">
                          {tr(lang, sh.nameHi, sh.nameEn)}
                        </div>
                        <div className="text-[#4A3B32] mt-0.5">
                          {S.sign(sh.sign, lang)} •{' '}
                          {tr(lang, `भाव ${sh.house}`, `House ${sh.house}`)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 12-Month Varshaphal Timeline */}
            <div className="space-y-2">
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414]">
                {tr(
                  lang,
                  `${targetYear} का द्वादश मासिक वर्षफल मार्गदर्शन`,
                  `12-Month Solar Year Forecast (${targetYear})`
                )}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {varsha.monthlyForecast.map((m) => (
                  <div
                    key={m.monthNo}
                    className="bg-[#FAF6EE]/70 border border-[#D4AF37]/40 rounded-xl p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between font-bold text-[#6E1414]">
                      <span>
                        {tr(lang, `माह ${m.monthNo}`, `Month ${m.monthNo}`)} •{' '}
                        {tr(lang, `भाव ${m.activeHouse}`, `H${m.activeHouse}`)}
                      </span>
                      <span className="text-[10px] font-mono text-[#6B5B4E]">
                        {formatDate(m.start)} – {formatDate(m.end)}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8B1E1E] font-semibold">
                      {tr(lang, 'मास स्वामी:', 'Month Lord:')} {S.planet(m.lord, lang)}
                    </div>
                    <p className="text-[11px] text-[#4A3B32] leading-relaxed">
                      {tr(lang, m.themeHi, m.themeEn)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: LAL KITAB ANALYSIS */}
        {subTab === 'lalkitab' && (
          <div className="space-y-5">
            {lk.isBlindChart && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs flex items-start gap-2 text-amber-950">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {tr(
                    lang,
                    'अंध कुंडली संकेत (शनि दशम व सूर्य चतुर्थ): बड़ों के आशीर्वाद एवं सूर्य-शनि के संतुलन हेतु नियमित उपाय लाभकारी हैं।',
                    'Andha Kundli pattern noted (Saturn 10th / Sun 4th): Seek elders’ blessings and follow Sun/Saturn harmony remedies.'
                  )}
                </span>
              </div>
            )}

            {/* Lal Kitab Planet Table */}
            <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/50">
              <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                    <th className="p-2.5">{S.t('planet', lang)}</th>
                    <th className="p-2.5 text-center">{tr(lang, 'खाना (भाव)', 'House')}</th>
                    <th className="p-2.5">{tr(lang, 'प्रकृति / जागृति', 'Nature & State')}</th>
                    <th className="p-2.5 text-center">{tr(lang, 'दृष्टि भाव', 'Aspects')}</th>
                    <th className="p-2.5">{tr(lang, 'फल एवं सरल उपाय', 'Insight & Simple Remedy')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4AF37]/20">
                  {lk.rows.map((row) => (
                    <tr key={row.planet} className="hover:bg-[#FAF6EE]/60">
                      <td className="p-2.5 font-bold text-[#8B1E1E] whitespace-nowrap">
                        {S.planet(row.planet, lang)}
                      </td>
                      <td className="p-2.5 text-center font-bold text-[#6E1414]">
                        {row.house}
                      </td>
                      <td className="p-2.5">
                        <span className="font-semibold text-[#3B1818] block">
                          {tr(lang, row.natureHi, row.natureEn)}
                        </span>
                        {row.isSleeping && (
                          <span className="text-[10px] text-amber-700 font-semibold">
                            ({tr(lang, 'सोया हुआ ग्रह', 'Sleeping Planet')})
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-center font-mono text-[#5C4B3B]">
                        {row.aspectingHouses.join(', ')}
                      </td>
                      <td className="p-2.5 space-y-1">
                        <p className="text-[#3B1818]">{tr(lang, row.noteHi, row.noteEn)}</p>
                        <p className="text-[11px] text-emerald-800 font-medium">
                          <strong>{tr(lang, 'उपाय:', 'Upay:')}</strong>{' '}
                          {tr(lang, row.upayHi, row.upayEn)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Karmic Debts (Rins) */}
            <div className="space-y-2.5">
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#C62828]" />
                <span>
                  {tr(
                    lang,
                    'लाल किताब कर्म ऋण (Rins) एवं निवारण',
                    'Lal Kitab Karmic Debts (Rins) & Remedies'
                  )}
                </span>
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {lk.rins.map((rin, idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3.5 space-y-1.5 ${
                      rin.triggered
                        ? 'bg-rose-50/70 border-rose-300'
                        : 'bg-emerald-50/50 border-emerald-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold">
                      <span className={rin.triggered ? 'text-rose-900' : 'text-emerald-900'}>
                        {tr(lang, rin.nameHi, rin.nameEn)}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full ${
                          rin.triggered
                            ? 'bg-rose-200 text-rose-900'
                            : 'bg-emerald-200 text-emerald-900'
                        }`}
                      >
                        {rin.triggered
                          ? tr(lang, 'सक्रिय', 'Active')
                          : tr(lang, 'प्रभाव नहीं', 'Clear')}
                      </span>
                    </div>
                    <p className="text-[#4A3B32] leading-relaxed">
                      {tr(lang, rin.reasonHi, rin.reasonEn)}
                    </p>
                    <p className="text-[#3B1818] font-medium">
                      <BookOpen className="w-3 h-3 inline mr-1 text-[#8B1E1E]" />
                      {tr(lang, rin.remedyHi, rin.remedyEn)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
