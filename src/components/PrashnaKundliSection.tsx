import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  Dices,
  HelpCircle,
  MapPin,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  AyanamsaType,
  ChartStyle,
  NodeType,
  Place,
} from '../astro/models';
import {
  computePrashnaHorary,
  getKp249Table,
  PrashnaCategory,
} from '../astro/phase1_engines';
import { lagnaView } from '../astro/varga';
import { utcOffsetHours } from '../astro/timezone';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { PlaceCoordinatesPicker } from './PlaceCoordinatesPicker';

interface PrashnaKundliSectionProps {
  defaultPlace: Place;
  ayanamsaType: AyanamsaType;
  nodeType: NodeType;
  chartStyle: ChartStyle;
  lang: Lang;
  formatDeg: (d: number) => string;
}

const CATEGORIES: { id: PrashnaCategory; hi: string; en: string }[] = [
  { id: 'general', hi: 'सामान्य इच्छा-पूर्ति (हाँ / नहीं)', en: 'General Wish (Yes / No)' },
  { id: 'career', hi: 'करियर, नौकरी व व्यापार', en: 'Career, Job & Business' },
  { id: 'marriage', hi: 'विवाह एवं संबंध', en: 'Marriage & Relationships' },
  { id: 'finance', hi: 'धन, निवेश व ऋण मुक्ति', en: 'Wealth & Finance' },
  { id: 'property', hi: 'भूमि, भवन व वाहन', en: 'Property & Vehicle' },
  { id: 'health', hi: 'स्वास्थ्य व आरोग्य', en: 'Health & Recovery' },
  { id: 'travel', hi: 'विदेश यात्रा व स्थानांतरण', en: 'Travel & Relocation' },
];

export const PrashnaKundliSection: React.FC<PrashnaKundliSectionProps> = ({
  defaultPlace,
  ayanamsaType,
  nodeType,
  chartStyle,
  lang,
  formatDeg,
}) => {
  const [horaryInput, setHoraryInput] = useState<number>(108);
  const [category, setCategory] = useState<PrashnaCategory>('general');

  const nowLocal = new Date();
  const [dateStr, setDateStr] = useState<string>(
    `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(
      nowLocal.getDate()
    ).padStart(2, '0')}`
  );
  const [timeStr, setTimeStr] = useState<string>(
    `${String(nowLocal.getHours()).padStart(2, '0')}:${String(nowLocal.getMinutes()).padStart(
      2,
      '0'
    )}`
  );
  const [place, setPlace] = useState<Place>(defaultPlace);

  const kp249Table = useMemo(() => getKp249Table(), []);
  const clampedHorary = Math.max(1, Math.min(249, Math.round(horaryInput || 1)));
  const selectedEntry = kp249Table[clampedHorary - 1];

  const useLiveTimestamp = () => {
    const n = new Date();
    setDateStr(
      `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(
        n.getDate()
      ).padStart(2, '0')}`
    );
    setTimeStr(
      `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`
    );
  };

  const pickIntuitiveNumber = () => {
    const num = Math.floor(Math.random() * 249) + 1;
    setHoraryInput(num);
  };

  const queryUtc = useMemo(() => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    const year = Number.isFinite(y) && y >= 1900 ? y : 2026;
    const month = Number.isFinite(m) && m >= 1 && m <= 12 ? m : 1;
    const day = Number.isFinite(d) && d >= 1 && d <= 31 ? d : 1;
    const hour = Number.isFinite(hh) && hh >= 0 && hh <= 23 ? hh : 12;
    const min = Number.isFinite(mm) && mm >= 0 && mm <= 59 ? mm : 0;

    const wallUtc = new Date(Date.UTC(year, month - 1, day, hour, min));
    const off = utcOffsetHours(place, wallUtc);
    return new Date(wallUtc.getTime() - off * 3600 * 1000);
  }, [dateStr, timeStr, place]);

  const effectiveAyanamsa: AyanamsaType = ayanamsaType === 'sayana' ? 'sayana' : ayanamsaType;

  const result = useMemo(
    () =>
      computePrashnaHorary(
        clampedHorary,
        queryUtc,
        place,
        category,
        effectiveAyanamsa,
        nodeType
      ),
    [clampedHorary, queryUtc, place, category, effectiveAyanamsa, nodeType]
  );

  const chartView = useMemo(() => lagnaView(result.prashnaChart), [result.prashnaChart]);

  const verdictCls =
    result.verdictLevel === 'yes'
      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
      : result.verdictLevel === 'conditional'
      ? 'bg-amber-50 border-amber-400 text-amber-950'
      : 'bg-rose-50 border-rose-300 text-rose-950';

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-5 text-[#2D241E]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-3">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#8B1E1E]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
              {tr(
                lang,
                'प्रश्न कुंडली एवं केपी होरारी (1–249 अंक ज्योतिष)',
                'Prashna Kundli — KP Horary Astrology (Numbers 1–249)'
              )}
            </h3>
            <p className="text-xs text-[#5C4B3B]">
              {tr(
                lang,
                'अपने मन में एक प्रश्न सोचें, 1 से 249 के बीच कोई एक अंक चुनें और तात्कालिक केपी निर्णय देखें',
                'Focus on one clear question, pick an intuitive number between 1 & 249, and inspect the KP horary chart'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-2xl p-3.5 space-y-3 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Horary Number 1-249 Input + Slider */}
          <div className="space-y-2 bg-white border border-[#D4AF37]/45 rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="font-bold text-[#6E1414] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-[#8B1E1E]" />
                <span>{tr(lang, 'प्रश्न अंक (1 से 249):', 'KP Horary Number (1–249):')}</span>
              </label>
              <button
                type="button"
                onClick={pickIntuitiveNumber}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FAF6EE] hover:bg-[#F3E9D2] border border-[#D4AF37] text-[10.5px] font-bold text-[#6E1414]"
              >
                <Dices className="w-3 h-3 text-[#8B1E1E]" />
                <span>{tr(lang, 'अंक चुनें', 'Pick Number')}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="text"
                inputMode="numeric"
                value={horaryInput === 0 ? '' : String(horaryInput)}
                onFocus={() => setHoraryInput(0)}
                onBlur={() => {
                  if (horaryInput < 1 || horaryInput > 249) {
                    setHoraryInput(Math.max(1, Math.min(249, horaryInput || 1)));
                  }
                }}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '');
                  if (!digits) {
                    setHoraryInput(0);
                    return;
                  }
                  const v = parseInt(digits, 10);
                  setHoraryInput(Math.max(1, Math.min(249, v)));
                }}
                placeholder="1–249"
                className="w-20 h-9 bg-[#FAF6EE] border border-[#D4AF37] rounded-lg px-2.5 text-sm font-mono font-bold text-center text-[#8B1E1E] focus:outline-none focus:border-[#8B1E1E]"
              />
              <input
                type="range"
                min={1}
                max={249}
                value={clampedHorary}
                onChange={(e) => setHoraryInput(Number(e.target.value))}
                className="flex-1 accent-[#8B1E1E] cursor-pointer"
              />
            </div>

            {selectedEntry && (
              <div className="text-[11px] bg-[#FAF6EE] rounded-lg px-2.5 py-1.5 border border-[#E5D8BF] flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#3B1818]">
                <strong className="text-[#8B1E1E] font-mono">#{selectedEntry.horaryNo}</strong>
                <span>{S.sign(selectedEntry.sign, lang)}</span>
                <span>·</span>
                <span>
                  {S.nakshatra(selectedEntry.nakshatra, lang)} ({S.planet(selectedEntry.starLord, lang)}
                  {' / '}
                  <strong className="text-[#6E1414]">{S.planet(selectedEntry.subLord, lang)}</strong>)
                </span>
              </div>
            )}
          </div>

          {/* Question Category */}
          <div className="space-y-2 bg-white border border-[#D4AF37]/45 rounded-xl p-3">
            <label className="block font-bold text-[#6E1414]">
              {tr(lang, 'प्रश्न का विषय (Category):', 'Question Category:')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as PrashnaCategory)}
              className="w-full h-9 bg-[#FAF6EE] border border-[#D8C8A8] rounded-lg px-2.5 text-xs font-semibold text-[#2D241E] focus:outline-none focus:border-[#8B1E1E]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {tr(lang, c.hi, c.en)}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#5C4B3B]">
              {tr(
                lang,
                `सक्रिय केपी सहायक भाव: ${result.keyHouses.join(', ')}`,
                `Supporting KP Houses checked: ${result.keyHouses.join(', ')}`
              )}
            </p>
          </div>
        </div>

        {/* Exact Query Timestamp & Place */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
          <div>
            <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
              {tr(lang, 'प्रश्न तिथि', 'Query Date')}
            </label>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs text-[#2D241E] focus:outline-none focus:border-[#8B1E1E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-0.5">
              <label className="text-[10.5px] font-semibold text-[#6E1414]">
                {tr(lang, 'प्रश्न समय', 'Query Time')}
              </label>
              <button
                type="button"
                onClick={useLiveTimestamp}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8B1E1E] underline"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>{tr(lang, 'अभी का समय', 'Now')}</span>
              </button>
            </div>
            <input
              type="time"
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value)}
              className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs text-[#2D241E] focus:outline-none focus:border-[#8B1E1E]"
            />
          </div>

          <PlaceCoordinatesPicker
            lang={lang}
            selectedPlace={place}
            onSelectPlace={(p) => setPlace(p)}
            compact
            label={tr(lang, 'प्रश्न स्थान', 'Query City')}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C4B3B] pt-0.5">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#8B1E1E]" />
            {(place as any)[lang] ?? place.en} ({place.lat.toFixed(2)}°N, {place.lon.toFixed(2)}°E)
          </span>
          <span className="inline-flex items-center gap-1 font-mono">
            <Clock className="w-3 h-3 text-[#8B1E1E]" />
            UTC {result.queryUtc.toISOString().slice(0, 16).replace('T', ' ')}
          </span>
        </div>
      </div>

      {/* Verdict Banner */}
      <div className={`rounded-2xl border-2 p-4 space-y-2 ${verdictCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <h4 className="text-sm sm:text-base font-bold">
              {tr(lang, result.verdictTitleHi, result.verdictTitleEn)}
            </h4>
          </div>
          <span className="font-mono text-xs font-bold bg-white/85 px-2.5 py-1 rounded-lg border border-black/10">
            {tr(lang, `अंक #${result.horaryNo}`, `Horary #${result.horaryNo}`)}
          </span>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed">
          {tr(lang, result.verdictSummaryHi, result.verdictSummaryEn)}
        </p>
        <p className="text-xs font-semibold bg-white/75 rounded-lg px-3 py-1.5 border border-black/10">
          {tr(lang, 'समय संकेत (Timing):', 'Timing Hint:')}{' '}
          {tr(lang, result.timingHintHi, result.timingHintEn)}
        </p>
      </div>

      {/* Chart + Ruling Planets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <div className="bg-[#FAF6EE]/70 border border-[#D4AF37]/50 rounded-2xl p-3.5 flex flex-col items-center space-y-2">
          <h4 className="text-xs sm:text-sm font-bold text-[#6E1414]">
            {tr(
              lang,
              `प्रश्न लग्न चक्र (अंक #${result.horaryNo} — ${S.sign(
                result.horaryEntry.sign,
                lang
              )})`,
              `Prashna Chart (Horary #${result.horaryNo} — ${S.sign(
                result.horaryEntry.sign,
                lang
              )})`
            )}
          </h4>
          {chartStyle === 'north' ? (
            <NorthChart view={chartView} lang={lang} compact />
          ) : chartStyle === 'south' ? (
            <SouthChart view={chartView} lang={lang} compact />
          ) : (
            <EastChart view={chartView} lang={lang} compact />
          )}
        </div>

        {/* Ruling Planets & Key Sub-Lords */}
        <div className="space-y-3">
          <div className="bg-[#FAF6EE] border border-[#D4AF37]/55 rounded-2xl p-3.5 space-y-2.5">
            <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>{tr(lang, 'तात्कालिक केपी शासक ग्रह (Ruling Planets)', 'KP Ruling Planets at Query Time')}</span>
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {[
                { hi: 'दिन स्वामी', en: 'Day Lord', p: result.rulingPlanets.dayLord },
                { hi: 'चंद्र राशीश', en: 'Moon Sign Lord', p: result.rulingPlanets.moonSignLord },
                { hi: 'चंद्र नक्षत्रेश', en: 'Moon Star Lord', p: result.rulingPlanets.moonStarLord },
                { hi: 'चंद्र उपस्वामी', en: 'Moon Sub-Lord', p: result.rulingPlanets.moonSubLord },
                { hi: 'प्रश्न राशीश', en: 'Horary Sign Lord', p: result.rulingPlanets.horaryAscLord },
                { hi: 'प्रश्न नक्षत्रेश', en: 'Horary Star Lord', p: result.rulingPlanets.horaryStarLord },
                { hi: 'प्रश्न उपस्वामी', en: 'Horary Sub-Lord', p: result.rulingPlanets.horarySubLord },
              ].map((rp, i) => (
                <div key={i} className="bg-white border border-[#D4AF37]/40 rounded-lg px-2.5 py-1.5">
                  <span className="text-[10px] text-[#6B5B4E] block">{tr(lang, rp.hi, rp.en)}</span>
                  <strong className="text-[#8B1E1E]">{S.planet(rp.p, lang)}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#D4AF37]/55 rounded-2xl p-3.5 space-y-2 text-xs">
            <h4 className="font-bold text-[#6E1414]">
              {tr(lang, 'मुख्य कार्येश उपस्वामी श्रृंखला (Cuspal Sub-Lords)', 'Primary & 11th Cusp Sub-Lord Chains')}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="bg-[#FAF6EE] rounded-lg p-2.5 border border-[#E5D8BF]">
                <span className="text-[10.5px] text-[#5C4B3B] block">
                  {tr(lang, 'प्रमुख प्रश्न भाव (Cusp Chain)', 'Primary Question Cusp')}
                </span>
                <strong className="text-[#6E1414]">
                  {S.planet(result.primaryCuspChain.signLord, lang)} →{' '}
                  {S.planet(result.primaryCuspChain.starLord, lang)} →{' '}
                  <span className="text-[#8B1E1E]">{S.planet(result.primaryCuspChain.subLord, lang)}</span>
                </strong>
              </div>
              <div className="bg-[#FAF6EE] rounded-lg p-2.5 border border-[#E5D8BF]">
                <span className="text-[10.5px] text-[#5C4B3B] block">
                  {tr(lang, '11वां भाव (इच्छा-पूर्ति उपस्वामी)', '11th Cusp (Wish Fulfillment)')}
                </span>
                <strong className="text-[#6E1414]">
                  {S.planet(result.cusp11Chain.signLord, lang)} →{' '}
                  {S.planet(result.cusp11Chain.starLord, lang)} →{' '}
                  <span className="text-[#8B1E1E]">{S.planet(result.cusp11Chain.subLord, lang)}</span>
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KP Placidus Cusps & Significators Table */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-[#6E1414]">
          {tr(lang, 'केपी प्रश्न भाव संधि (Cusps) व कार्येश (Significators)', 'KP Horary House Cusps & Significators')}
        </h4>
        <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/50">
          <table className="w-full text-left text-xs border-collapse min-w-[620px]">
            <thead>
              <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="p-2 text-center whitespace-nowrap">{S.t('house', lang)}</th>
                <th className="p-2 whitespace-nowrap">{S.t('sign', lang)}</th>
                <th className="p-2 whitespace-nowrap">{S.t('degree', lang)}</th>
                <th className="p-2 whitespace-nowrap">{tr(lang, 'राशीश / नक्षत्र / उपस्वामी', 'Sign / Star / Sub Lord')}</th>
                <th className="p-2">{tr(lang, 'भाव कार्येश ग्रह (Significators)', 'House Significators')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/25 bg-white">
              {result.cusps.map((c, idx) => {
                const sig = result.houseSignificators[idx];
                return (
                  <tr key={c.house} className="hover:bg-[#FAF6EE]/70">
                    <td className="p-2 text-center font-bold text-[#8B1E1E]">{c.house}</td>
                    <td className="p-2 font-medium whitespace-nowrap">{S.sign(c.chain.sign, lang)}</td>
                    <td className="p-2 font-mono whitespace-nowrap">{formatDeg(c.degInSign)}</td>
                    <td className="p-2 whitespace-nowrap">
                      {S.planet(c.chain.signLord, lang)} / {S.planet(c.chain.starLord, lang)} /{' '}
                      <strong className="text-[#8B1E1E]">{S.planet(c.chain.subLord, lang)}</strong>
                    </td>
                    <td className="p-2 text-[11px] text-[#3B1818]">
                      {sig.combined.map((p) => S.planet(p, lang)).join(', ')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
