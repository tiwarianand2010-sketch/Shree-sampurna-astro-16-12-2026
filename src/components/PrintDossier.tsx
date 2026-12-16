import React, { useMemo } from 'react';
import { BirthDetails, ChartData, ChartStyle, Planet } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { dignityOf, getAyanamsaLabel } from '../astro/ephemeris';
import { DashaPeriod, computeBcp, currentDashaTriplet, yoginiDasha } from '../astro/dasha';
import { TransitInfo } from '../astro/transit';
import {
  computePanchang,
  computeSpecialLagnas,
  vedicMonthName,
} from '../astro/panchang';
import {
  bhavaChalitInfo,
  computeShodashvargaTable,
  divisionalView,
  kDivisionalCharts,
  lagnaView,
  moonView,
  navamsaView,
} from '../astro/varga';
import {
  SEVEN_PLANETS,
  computeAshtakavarga,
  computeShadbalaAndBhavabala,
  getPlanetCondition,
} from '../astro/strength';
import {
  computeBnnAnalysis,
  computeJaiminiAnalysis,
  computeKpAnalysis,
  kpChain,
} from '../astro/kp_bnn_jaimini';
import {
  computeLalKitab,
  computeNumerology,
  computeVarshaphal,
} from '../astro/varshaphal_lalkitab_numerology';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { BphsPhaladesh } from './BphsPhaladesh';

export type PdfReportMode = 'summary' | 'complete';

interface PrintDossierProps {
  mode: PdfReportMode;
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  lang: Lang;
  chartStyle: ChartStyle;
  dateStr: string;
  timeStr: string;
  formatDeg: (d: number) => string;
  formatDate: (d: Date) => string;
  formatTime: (d: Date) => string;
}

const LO_SHU_LAYOUT: [number, number, number][] = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
];

export const PrintDossier: React.FC<PrintDossierProps> = ({
  mode,
  chart,
  details,
  dashaList,
  transits,
  lang,
  chartStyle,
  dateStr,
  timeStr,
  formatDeg,
  formatDate,
  formatTime,
}) => {
  const now = useMemo(() => new Date(), []);
  const ChartComp =
    chartStyle === 'north' ? NorthChart : chartStyle === 'east' ? EastChart : SouthChart;

  const y = details.wallTime?.year ?? details.dateTime.getUTCFullYear();
  const m = details.wallTime?.month ?? details.dateTime.getUTCMonth() + 1;
  const d = details.wallTime?.day ?? details.dateTime.getUTCDate();

  const birthPanchang = useMemo(
    () => computePanchang(new Date(y, m - 1, d), details.place, chart.utc, chart.ayanamsaId ?? 'lahiri'),
    [y, m, d, details.place, chart.utc, chart.ayanamsaId]
  );
  const specialLagnas = useMemo(
    () => computeSpecialLagnas(chart, details.place),
    [chart, details.place]
  );
  const activeTriplet = useMemo(() => currentDashaTriplet(dashaList, now), [dashaList, now]);

  // Heavy computations only executed if complete dossier or summary needs them
  const chalit = useMemo(() => bhavaChalitInfo(chart), [chart]);
  const shodaRows = useMemo(
    () => (mode === 'complete' ? computeShodashvargaTable(chart) : []),
    [chart, mode]
  );
  const yoginiList = useMemo(
    () => (mode === 'complete' ? yoginiDasha(chart.planets.moon.lon, chart.utc, 2) : []),
    [chart, mode]
  );
  const bcp = useMemo(
    () => (mode === 'complete' ? computeBcp(chart, chart.utc, now) : null),
    [chart, mode, now]
  );
  const av = useMemo(
    () => (mode === 'complete' ? computeAshtakavarga(chart) : null),
    [chart, mode]
  );
  const shadbalaData = useMemo(
    () => (mode === 'complete' ? computeShadbalaAndBhavabala(chart) : null),
    [chart, mode]
  );
  const kp = useMemo(
    () => (mode === 'complete' ? computeKpAnalysis(chart, details.place, now) : null),
    [chart, details.place, mode, now]
  );
  const bnn = useMemo(
    () => (mode === 'complete' ? computeBnnAnalysis(chart) : null),
    [chart, mode]
  );
  const jaimini = useMemo(
    () => (mode === 'complete' ? computeJaiminiAnalysis(chart, now) : null),
    [chart, mode, now]
  );
  const varsha = useMemo(
    () =>
      mode === 'complete'
        ? computeVarshaphal(chart, details, Math.max(y, now.getFullYear()))
        : null,
    [chart, details, y, mode, now]
  );
  const lalKitab = useMemo(
    () => (mode === 'complete' ? computeLalKitab(chart) : null),
    [chart, mode]
  );
  const numerology = useMemo(
    () =>
      mode === 'complete'
        ? computeNumerology(details.name, y, m, d, now.getFullYear())
        : null,
    [details.name, y, m, d, mode, now]
  );

  const generatedTimestamp = `${now.toLocaleDateString()} • ${now
    .toTimeString()
    .slice(0, 5)}`;

  const astrologerTag = tr(
    lang,
    'आचार्य सम्पूर्णानन्द शास्त्री | +91 7275547797',
    'Acharya Sampoornanand Shastri | +91 7275547797'
  );

  const SectionBanner = ({ num, title }: { num: string; title: string }) => (
    <div className="print-section-banner flex items-center justify-between border-b-2 border-[#D4AF37] pb-1.5 mb-3">
      <div className="flex items-center gap-2">
        <span className="bg-[#6E1414] text-[#F5D076] text-[10px] font-bold px-2 py-0.5 rounded">
          {num}
        </span>
        <h2 className="text-sm font-bold text-[#6E1414]">{title}</h2>
      </div>
      <div className="text-[9.5px] text-[#6B5B4E] font-medium">
        {details.name} • {astrologerTag}
      </div>
    </div>
  );

  return (
    <div className="print-only print-report font-devanagari text-[#2D241E] relative">
      {/* Repeating Print Watermark on every printed A4 page */}
      <div
        aria-hidden="true"
        className="print-watermark fixed inset-0 pointer-events-none flex items-center justify-center z-20"
      >
        <img
          src="./assets/images/logo.png"
          alt=""
          className="w-[380px] h-[380px] object-contain opacity-[0.075] mix-blend-multiply"
        />
      </div>
      {/* =========================================================
          PAGE 1: DECORATIVE VEDIC MANDALA COVER PAGE
         ========================================================= */}
      <div className="print-cover-page border-[3px] border-[#D4AF37] rounded-2xl p-8 bg-[#FFFDF9]/95 flex flex-col justify-between min-h-[258mm] relative z-10">
        <div className="border border-[#D4AF37]/60 rounded-xl p-6 flex-1 flex flex-col justify-between items-center text-center">
          {/* Top Brand */}
          <div className="space-y-2 pt-2">
            <div className="text-xs font-bold tracking-widest uppercase text-[#8B1E1E]">
              ॥ श्री गणेशाय नमः ॥
            </div>
            <img
              src="./assets/images/logo.png"
              alt="Shri Sampurna Astrology"
              className="w-24 h-24 mx-auto object-contain"
            />
            <h1 className="text-2xl font-bold font-serif-title text-[#6E1414]">
              {S.t('app_title', lang)}
            </h1>
            <p className="text-xs font-bold text-[#8B1E1E]">{astrologerTag}</p>
            <p className="text-xs text-[#5C4B3B]">{S.t('app_subtitle', lang)}</p>
          </div>

          {/* Decorative Vedic Mandala / Sun-Zodiac SVG */}
          <div className="my-4">
            <svg viewBox="0 0 240 240" className="w-56 h-56 mx-auto">
              <circle cx="120" cy="120" r="110" fill="#FAF6EE" stroke="#D4AF37" strokeWidth="2.5" />
              <circle cx="120" cy="120" r="92" fill="none" stroke="#8B1E1E" strokeWidth="1.2" strokeDasharray="4 3" />
              <circle cx="120" cy="120" r="68" fill="#FFFDF9" stroke="#D4AF37" strokeWidth="1.8" />
              {Array.from({ length: 12 }, (_, i) => {
                const ang = (i * 30 * Math.PI) / 180;
                const x1 = 120 + 68 * Math.cos(ang);
                const y1 = 120 + 68 * Math.sin(ang);
                const x2 = 120 + 110 * Math.cos(ang);
                const y2 = 120 + 110 * Math.sin(ang);
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#D4AF37"
                    strokeWidth="1"
                  />
                );
              })}
              {/* Star / Yantra Geometry */}
              <polygon
                points="120,60 172,150 68,150"
                fill="none"
                stroke="#8B1E1E"
                strokeWidth="1.5"
              />
              <polygon
                points="120,180 172,90 68,90"
                fill="none"
                stroke="#8B1E1E"
                strokeWidth="1.5"
              />
              <circle cx="120" cy="120" r="24" fill="#6E1414" />
              <text
                x="120"
                y="126"
                textAnchor="middle"
                fill="#F5D076"
                fontSize="18"
                fontWeight="bold"
              >
                ॐ
              </text>
            </svg>
          </div>

          {/* Report Title */}
          <div className="space-y-1.5">
            <div className="inline-block bg-[#6E1414] text-[#F5D076] px-4 py-1 rounded-full text-[11px] font-bold">
              {mode === 'complete'
                ? tr(
                    lang,
                    'बृहत् संपूर्ण वैदिक एवं केपी ज्योतिष रिपोर्ट',
                    'COMPLETE VEDIC, KP & PHALADESH DOSSIER'
                  )
                : tr(
                    lang,
                    'संक्षिप्त जन्म कुंडली एवं फलादेश रिपोर्ट',
                    'SUMMARY HOROSCOPE & PHALADESH REPORT'
                  )}
            </div>
            <h2 className="text-xl font-bold text-[#6E1414] pt-1">
              {details.name}
            </h2>
          </div>

          {/* Birth Metadata Grid */}
          <div className="w-full max-w-lg bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-4 text-left text-xs grid grid-cols-2 gap-3">
            <div>
              <span className="text-[#6B5B4E] block text-[10px]">{S.t('dob', lang)}</span>
              <strong className="text-[#3B1818]">{dateStr}</strong>
            </div>
            <div>
              <span className="text-[#6B5B4E] block text-[10px]">{S.t('tob', lang)}</span>
              <strong className="text-[#3B1818]">
                {timeStr} (UTC{chart.offsetHours >= 0 ? `+${chart.offsetHours}` : chart.offsetHours})
              </strong>
            </div>
            <div>
              <span className="text-[#6B5B4E] block text-[10px]">{S.t('search_place', lang)}</span>
              <strong className="text-[#3B1818]">
                {(details.place as Record<string, any>)[lang] ?? details.place.en}, {details.place.country}
              </strong>
            </div>
            <div>
              <span className="text-[#6B5B4E] block text-[10px]">
                {tr(lang, 'अक्षांश / देशांतर', 'Coordinates')}
              </span>
              <strong className="text-[#3B1818] font-mono">
                {details.place.lat.toFixed(2)}°N, {details.place.lon.toFixed(2)}°E
              </strong>
            </div>
            <div>
              <span className="text-[#6B5B4E] block text-[10px]">{S.t('asc', lang)}</span>
              <strong className="text-[#6E1414]">
                {S.sign(chart.lagnaSign, lang)} ({formatDeg(chart.lagnaLon % 30)})
              </strong>
            </div>
            <div>
              <span className="text-[#6B5B4E] block text-[10px]">
                {tr(lang, 'जन्म राशि व नक्षत्र', 'Moon Sign & Nakshatra')}
              </span>
              <strong className="text-[#6E1414]">
                {S.sign(chart.planets[Planet.moon].sign, lang)} •{' '}
                {S.nakshatra(chart.planets[Planet.moon].nakshatra, lang)} (
                {tr(lang, `चरण ${chart.planets[Planet.moon].pada}`, `P${chart.planets[Planet.moon].pada}`)})
              </strong>
            </div>
          </div>

          {/* Timestamp Footer */}
          <div className="w-full flex items-center justify-between text-[10px] text-[#6B5B4E] border-t border-[#D4AF37]/50 pt-3">
            <span>
              {getAyanamsaLabel(chart.ayanamsaId ?? 'lahiri', lang)}:{' '}
              {chart.ayanamsaValue.toFixed(4)}°
            </span>
            <span>
              {tr(lang, 'निर्मित:', 'Generated:')} {generatedTimestamp}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================
          SECTION 1: BIRTH PANCHANG, SPECIAL LAGNAS & PLANETS
         ========================================================= */}
      <div className="print-break-before space-y-4">
        <SectionBanner
          num="01"
          title={tr(
            lang,
            'जन्म पंचांग, विशेष लग्न एवं ग्रह स्पष्ट सारणी',
            'Birth Panchang, Special Lagnas & Planetary Longitudes'
          )}
        />

        {/* Birth Panchang Summary */}
        <div className="border border-[#D4AF37] rounded-xl p-3 bg-[#FFFDF9] print-avoid-break">
          <div className="grid grid-cols-4 gap-2 text-[10.5px]">
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('tithi', lang)}</span>
              <strong className="text-[#6E1414]">
                {S.tithi(birthPanchang.tithi, lang)} ({birthPanchang.tithiPercentLeft.toFixed(0)}%)
              </strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('vara', lang)}</span>
              <strong className="text-[#6E1414]">{S.vara(birthPanchang.vara, lang)}</strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('nakshatra', lang)}</span>
              <strong className="text-[#6E1414]">
                {S.nakshatra(birthPanchang.nakshatra, lang)} (
                {tr(lang, `चरण ${birthPanchang.nakshatraPada}`, `P${birthPanchang.nakshatraPada}`)})
              </strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('yoga', lang)} / {S.t('karana', lang)}</span>
              <strong className="text-[#6E1414]">
                {S.yoga(birthPanchang.yoga, lang)} / {S.karana(birthPanchang.karana, lang)}
              </strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{tr(lang, 'मास / संवत्', 'Vedic Month / Samvat')}</span>
              <strong className="text-[#3B1818]">
                {vedicMonthName(birthPanchang.vedicMonthIndex, lang)} • V.S. {birthPanchang.vikramSamvat}
              </strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('sunrise', lang)} / {S.t('sunset', lang)}</span>
              <strong className="font-mono text-[#3B1818]">
                {formatTime(birthPanchang.sunrise)} / {formatTime(birthPanchang.sunset)}
              </strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('rahu_kaal', lang)}</span>
              <strong className="font-mono text-rose-800">
                {formatTime(birthPanchang.rahuStart)}–{formatTime(birthPanchang.rahuEnd)}
              </strong>
            </div>
            <div className="bg-[#FAF6EE] p-2 rounded">
              <span className="text-[#6B5B4E] block">{S.t('abhijit', lang)}</span>
              <strong className="font-mono text-emerald-800">
                {formatTime(birthPanchang.abhijitStart)}–{formatTime(birthPanchang.abhijitEnd)}
              </strong>
            </div>
          </div>
        </div>

        {/* Planetary Table with KP Sub-Lord & Avastha */}
        <div className="border border-[#D4AF37] rounded-xl overflow-hidden bg-white print-avoid-break">
          <table className="w-full text-left text-[10px] border-collapse">
            <thead>
              <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="p-1.5">{S.t('planet', lang)}</th>
                <th className="p-1.5">{S.t('sign', lang)}</th>
                <th className="p-1.5">{S.t('degree', lang)}</th>
                <th className="p-1.5">{S.t('nakshatra', lang)}</th>
                <th className="p-1.5">{tr(lang, 'केपी उप-स्वामी', 'KP SL')}</th>
                <th className="p-1.5 text-center">{S.t('house', lang)}</th>
                <th className="p-1.5">{tr(lang, 'अवस्था / बल', 'State / Dignity')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/30">
              <tr className="bg-amber-50/70 font-semibold text-[#6E1414]">
                <td className="p-1.5 font-bold">{S.t('asc', lang)}</td>
                <td className="p-1.5">{S.sign(chart.lagnaSign, lang)}</td>
                <td className="p-1.5 font-mono">{formatDeg(chart.lagnaLon % 30)}</td>
                <td className="p-1.5">
                  {S.nakshatra(Math.floor(chart.lagnaLon / (360 / 27)) % 27, lang)}
                </td>
                <td className="p-1.5">{S.planet(kpChain(chart.lagnaLon).subLord, lang)}</td>
                <td className="p-1.5 text-center font-bold">1</td>
                <td className="p-1.5">—</td>
              </tr>
              {Object.values(Planet).map((p) => {
                const pos = chart.planets[p];
                const dig = dignityOf(p, pos.sign);
                const cond = getPlanetCondition(chart, p);
                const chain = kpChain(pos.lon);
                return (
                  <tr key={p}>
                    <td className="p-1.5 font-bold text-[#8B1E1E]">
                      {S.planet(p, lang)} {pos.retro ? '(R)' : ''}{' '}
                      {cond.combust ? tr(lang, '[अस्त]', '[C]') : ''}
                    </td>
                    <td className="p-1.5">{S.sign(pos.sign, lang)}</td>
                    <td className="p-1.5 font-mono">{formatDeg(pos.degInSign)}</td>
                    <td className="p-1.5">
                      {S.nakshatra(pos.nakshatra, lang)} ({pos.pada})
                    </td>
                    <td className="p-1.5">{S.planet(chain.subLord, lang)}</td>
                    <td className="p-1.5 text-center font-bold">{chart.houseOf(p)}</td>
                    <td className="p-1.5">
                      {S.dignity(dig, lang)} •{' '}
                      {tr(lang, cond.baladiHi, cond.baladiEn)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 8 Special Lagnas */}
        <div className="border border-[#D4AF37] rounded-xl p-3 bg-[#FFFDF9] print-avoid-break">
          <h3 className="text-xs font-bold text-[#6E1414] mb-2">
            {tr(lang, 'अष्ट विशेष लग्न (Special Lagnas)', 'Eight Classical Special Lagnas')}
          </h3>
          <div className="grid grid-cols-4 gap-2 text-[10px]">
            {specialLagnas.map((sl) => (
              <div key={sl.id} className="bg-[#FAF6EE] p-2 rounded border border-[#D8C8A8]">
                <div className="font-bold text-[#6E1414]">{tr(lang, sl.nameHi, sl.nameEn)}</div>
                <div>
                  {S.sign(sl.sign, lang)} • {formatDeg(sl.degInSign)} ({tr(lang, `भाव ${sl.house}`, `H${sl.house}`)})
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================
          SECTION 2: CORE CHARTS (D1, BHAVA, MOON, D9)
         ========================================================= */}
      <div className="print-break-before space-y-4">
        <SectionBanner
          num="02"
          title={tr(
            lang,
            'प्रमुख कुंडली चक्र: लग्न, भाव चलित, चंद्र व नवांश',
            'Core Vedic Charts: Lagna, Bhava Chalit, Moon & Navamsa'
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <div className="border border-[#D4AF37] rounded-xl p-2 bg-white print-avoid-break">
            <ChartComp view={lagnaView(chart)} lang={lang} title={S.t('chart_lagna', lang)} compact />
          </div>
          <div className="border border-[#D4AF37] rounded-xl p-2 bg-white print-avoid-break">
            <ChartComp
              view={moonView(chart)}
              lang={lang}
              title={S.t('chart_moon', lang)}
              centerBadge={S.t('moon_short', lang)}
              compact
            />
          </div>
          <div className="border border-[#D4AF37] rounded-xl p-2 bg-white print-avoid-break">
            <ChartComp view={navamsaView(chart)} lang={lang} title={S.t('chart_navamsa', lang)} compact />
          </div>
          <div className="border border-[#D4AF37] rounded-xl p-2 bg-white print-avoid-break">
            <ChartComp view={chalit.view} lang={lang} title={S.t('bhava_chart', lang)} compact />
          </div>
        </div>

        {/* Active Dasha + Live Transit Summary */}
        <div className="grid grid-cols-2 gap-4 text-[10.5px] print-avoid-break">
          <div className="border border-[#D4AF37] rounded-xl p-3 bg-[#FAF6EE]">
            <h3 className="font-bold text-[#6E1414] mb-1">
              {tr(lang, 'वर्तमान सक्रिय विंशोत्तरी दशा', 'Current Active Vimshottari Dasha')}
            </h3>
            <p>
              <strong>{S.t('mahadasha', lang)}:</strong> {S.planet(activeTriplet.maha.lord, lang)} (
              {formatDate(activeTriplet.maha.start)} – {formatDate(activeTriplet.maha.end)})
            </p>
            {activeTriplet.antar && (
              <p>
                <strong>{S.t('antardasha', lang)}:</strong> {S.planet(activeTriplet.antar.lord, lang)} (
                {formatDate(activeTriplet.antar.start)} – {formatDate(activeTriplet.antar.end)})
              </p>
            )}
            {activeTriplet.pratyantar && (
              <p>
                <strong>{S.t('pratyantardasha', lang)}:</strong> {S.planet(activeTriplet.pratyantar.lord, lang)} (
                {formatDate(activeTriplet.pratyantar.start)} – {formatDate(activeTriplet.pratyantar.end)})
              </p>
            )}
          </div>

          <div className="border border-[#D4AF37] rounded-xl p-3 bg-[#FAF6EE]">
            <h3 className="font-bold text-[#6E1414] mb-1">
              {tr(lang, 'वर्तमान गोचर व शनि साढ़े साती स्थिति', 'Current Transit & Sade Sati Status')}
            </h3>
            <p className="font-semibold text-[#8B1E1E]">
              {transits.sadeSatiPhase === 'rising'
                ? S.t('sade_sati_rising', lang)
                : transits.sadeSatiPhase === 'peak'
                ? S.t('sade_sati_peak', lang)
                : transits.sadeSatiPhase === 'setting'
                ? S.t('sade_sati_setting', lang)
                : transits.dhaiya
                ? S.t('dhaiya_yes', lang)
                : S.t('sade_sati_no', lang)}
            </p>
            <p className="mt-1">
              {tr(lang, 'गोचर शनि:', 'Transit Saturn:')}{' '}
              {S.sign(transits.planets[Planet.saturn].sign, lang)} ({tr(lang, `चंद्र से भाव ${transits.saturnFromMoon}`, `H${transits.saturnFromMoon} from Moon`)})
            </p>
          </div>
        </div>
      </div>

      {/* =========================================================
          COMPLETE DOSSIER ONLY: SECTIONS 3 TO 8
         ========================================================= */}
      {mode === 'complete' && (
        <>
          {/* SECTION 3: ALL 16 SHODASHVARGA CHARTS & MATRIX */}
          <div className="print-break-before space-y-4">
            <SectionBanner
              num="03"
              title={tr(
                lang,
                'संपूर्ण षोडशवर्ग (D1–D60) कुंडली संग्रह व विश्वोपक बल',
                'Complete Shodashvarga (D1–D60) Charts & Vimsopaka Bala'
              )}
            />
            <div className="grid grid-cols-3 gap-3">
              {kDivisionalCharts.map((spec) => (
                <div
                  key={spec.id}
                  className="border border-[#D4AF37]/70 rounded-xl p-1.5 bg-white print-avoid-break"
                >
                  <ChartComp
                    view={divisionalView(chart, spec.calc)}
                    lang={lang}
                    title={`${spec.id} — ${tr(lang, spec.nameHi, spec.nameEn)}`}
                    compact
                  />
                </div>
              ))}
            </div>

            <div className="border border-[#D4AF37] rounded-xl overflow-hidden bg-white print-avoid-break">
              <table className="w-full text-center text-[9px] border-collapse">
                <thead>
                  <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                    <th className="p-1 text-left">{S.t('planet', lang)}</th>
                    {kDivisionalCharts.map((sp) => (
                      <th key={sp.id} className="p-1">{sp.id}</th>
                    ))}
                    <th className="p-1">VB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {shodaRows.map((row) => (
                    <tr key={row.key}>
                      <td className="p-1 text-left font-bold text-[#8B1E1E]">
                        {row.key === 'lagna' ? S.t('asc_short', lang) : S.planetShort(row.key, lang)}
                      </td>
                      {kDivisionalCharts.map((sp) => (
                        <td key={sp.id} className="p-1 font-mono">
                          {row.signs[sp.id]}
                        </td>
                      ))}
                      <td className="p-1 font-bold text-emerald-800">{row.vimsopakaScore}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 4: VIMSHOTTARI (120 YR), YOGINI & BCP */}
          <div className="print-break-before space-y-4">
            <SectionBanner
              num="04"
              title={tr(
                lang,
                'विंशोत्तरी दशा (120 वर्ष), योगिनी दशा एवं भृगु चक्र पद्धति',
                'Vimshottari (120 Years), Yogini Dasha & Bhrigu Chakra Paddhati'
              )}
            />
            <div className="grid grid-cols-3 gap-2.5">
              {dashaList.map((maha, idx) => (
                <div
                  key={idx}
                  className="border border-[#D4AF37]/60 rounded-lg p-2 bg-white text-[9.5px] print-avoid-break"
                >
                  <div className="font-bold text-[#6E1414] border-b border-[#D4AF37]/40 pb-1 mb-1 flex justify-between">
                    <span>{S.planet(maha.lord, lang)}</span>
                    <span className="font-mono">
                      {formatDate(maha.start)}–{formatDate(maha.end)}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {maha.sub.map((ant, aIdx) => (
                      <div key={aIdx} className="flex justify-between text-[#4A3B32]">
                        <span>{S.planetShort(ant.lord, lang)}</span>
                        <span className="font-mono">
                          {formatDate(ant.start)}–{formatDate(ant.end)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 print-avoid-break">
              <div className="border border-[#D4AF37] rounded-xl p-3 bg-white text-[9.5px]">
                <h3 className="font-bold text-[#6E1414] mb-1.5">
                  {tr(lang, 'योगिनी दशा क्रम (36 वर्ष चक्र)', 'Yogini Dasha Cycle (36 Years)')}
                </h3>
                <div className="grid grid-cols-2 gap-1">
                  {yoginiList.slice(0, 12).map((yg, i) => (
                    <div key={i} className="flex justify-between bg-[#FAF6EE] px-1.5 py-0.5 rounded">
                      <span className="font-semibold">
                        {tr(lang, yg.yogini.nameHi, yg.yogini.nameEn)} ({S.planetShort(yg.yogini.lord, lang)})
                      </span>
                      <span className="font-mono">
                        {formatDate(yg.start)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {bcp && (
                <div className="border border-[#D4AF37] rounded-xl p-3 bg-white text-[9.5px]">
                  <h3 className="font-bold text-[#6E1414] mb-1.5">
                    {tr(
                      lang,
                      `भृगु चक्र पद्धति (सक्रिय वर्ष ${bcp.currentAgeRunning} • भाव ${bcp.activeHouse})`,
                      `Bhrigu Chakra Paddhati (Age ${bcp.currentAgeRunning} • H${bcp.activeHouse})`
                    )}
                  </h3>
                  <div className="grid grid-cols-2 gap-1">
                    {bcp.nodes.map((node) => (
                      <div
                        key={node.house}
                        className={`flex justify-between px-1.5 py-0.5 rounded ${
                          node.isActiveNow ? 'bg-amber-100 font-bold text-[#6E1414]' : 'bg-[#FAF6EE]'
                        }`}
                      >
                        <span>
                          {tr(lang, `भाव ${node.house}`, `H${node.house}`)} ({S.sign(node.sign, lang)})
                        </span>
                        <span className="font-mono">{node.ages.slice(0, 4).join(',')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 5: ASHTAKAVARGA, SHADBALA & BHAVABALA */}
          {av && shadbalaData && (
            <div className="print-break-before space-y-4">
              <SectionBanner
                num="05"
                title={tr(
                  lang,
                  'अष्टकवर्ग (सर्वाष्टकवर्ग 337 बिंदु), षड्बल एवं भावबल',
                  'Ashtakavarga (SAV 337 Bindus), Shadbala & Bhavabala'
                )}
              />

              {/* BAV + SAV */}
              <div className="border border-[#D4AF37] rounded-xl overflow-hidden bg-white print-avoid-break">
                <table className="w-full text-center text-[9.5px] border-collapse">
                  <thead>
                    <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-1.5 text-left">{tr(lang, 'ग्रह \\ भाव', 'Planet \\ H')}</th>
                      {Array.from({ length: 12 }, (_, i) => (
                        <th key={i} className="p-1.5">{i + 1}</th>
                      ))}
                      <th className="p-1.5">{tr(lang, 'योग', 'Tot')}</th>
                      <th className="p-1.5">{tr(lang, 'पिंड', 'Pinda')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {SEVEN_PLANETS.map((p) => (
                      <tr key={p}>
                        <td className="p-1.5 text-left font-bold text-[#8B1E1E]">
                          {S.planet(p, lang)}
                        </td>
                        {Array.from({ length: 12 }, (_, hIdx) => {
                          const sIdx = (chart.lagnaSign - 1 + hIdx) % 12;
                          return (
                            <td key={hIdx} className="p-1.5 font-mono">
                              {av.bav[p][sIdx]}
                            </td>
                          );
                        })}
                        <td className="p-1.5 font-bold">{av.bavTotals[p]}</td>
                        <td className="p-1.5 font-bold text-amber-800">{av.shodhyaPinda[p]}</td>
                      </tr>
                    ))}
                    <tr className="bg-[#FAF6EE] font-bold text-[#6E1414]">
                      <td className="p-1.5 text-left">SAV</td>
                      {av.savByHouse.map((pt, hIdx) => (
                        <td key={hIdx} className="p-1.5">{pt}</td>
                      ))}
                      <td className="p-1.5">{av.savTotal}</td>
                      <td className="p-1.5">—</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Shadbala */}
              <div className="border border-[#D4AF37] rounded-xl overflow-hidden bg-white print-avoid-break">
                <table className="w-full text-center text-[9.5px] border-collapse">
                  <thead>
                    <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-1.5 text-left">{S.t('planet', lang)}</th>
                      <th className="p-1.5">{tr(lang, 'स्थान', 'Sthana')}</th>
                      <th className="p-1.5">{tr(lang, 'दिग्', 'Dig')}</th>
                      <th className="p-1.5">{tr(lang, 'काल', 'Kala')}</th>
                      <th className="p-1.5">{tr(lang, 'चेष्टा', 'Cheshta')}</th>
                      <th className="p-1.5">{tr(lang, 'नैसर्गिक', 'Naisargika')}</th>
                      <th className="p-1.5">{tr(lang, 'दृग्', 'Drik')}</th>
                      <th className="p-1.5">{tr(lang, 'कुल रूपा', 'Rupas')}</th>
                      <th className="p-1.5">{tr(lang, 'इष्ट/कष्ट', 'Ishta/Kashta')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {shadbalaData.shadbala.map((sb) => (
                      <tr key={sb.planet}>
                        <td className="p-1.5 text-left font-bold text-[#8B1E1E]">
                          {S.planet(sb.planet, lang)}
                        </td>
                        <td className="p-1.5 font-mono">{sb.sthana.toFixed(0)}</td>
                        <td className="p-1.5 font-mono">{sb.dig.toFixed(0)}</td>
                        <td className="p-1.5 font-mono">{sb.kala.toFixed(0)}</td>
                        <td className="p-1.5 font-mono">{sb.cheshta.toFixed(0)}</td>
                        <td className="p-1.5 font-mono">{sb.naisargika.toFixed(0)}</td>
                        <td className="p-1.5 font-mono">{sb.drik.toFixed(0)}</td>
                        <td className="p-1.5 font-bold">
                          {sb.totalRupas.toFixed(2)} ({sb.ratio >= 1 ? '✓' : '!'})
                        </td>
                        <td className="p-1.5 font-mono">
                          {sb.ishtaPhala.toFixed(0)}/{sb.kashtaPhala.toFixed(0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SECTION 6: KP, BHRIGU NANDI NADI & JAIMINI */}
          {kp && bnn && jaimini && (
            <div className="print-break-before space-y-4">
              <SectionBanner
                num="06"
                title={tr(
                  lang,
                  'कृष्णमूर्ति पद्धति (KP), भृगु नंदी नाड़ी (BNN) एवं जैमिनी ज्योतिष',
                  'KP System, Bhrigu Nandi Nadi (BNN) & Jaimini Sutras'
                )}
              />

              {/* KP Cusps */}
              <div className="border border-[#D4AF37] rounded-xl overflow-hidden bg-white print-avoid-break">
                <table className="w-full text-left text-[9.5px] border-collapse">
                  <thead>
                    <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-1.5 text-center">{tr(lang, 'भाव', 'Cusp')}</th>
                      <th className="p-1.5">{S.t('sign', lang)}</th>
                      <th className="p-1.5">{S.t('degree', lang)}</th>
                      <th className="p-1.5">RL / NL / SL</th>
                      <th className="p-1.5">{tr(lang, 'कार्येश ग्रह', 'Significators')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {kp.cusps.map((c) => {
                      const sigs = kp.houseSignificators.find((hs) => hs.house === c.house)?.combined ?? [];
                      return (
                        <tr key={c.house}>
                          <td className="p-1.5 text-center font-bold">{c.house}</td>
                          <td className="p-1.5">{S.sign(c.chain.sign, lang)}</td>
                          <td className="p-1.5 font-mono">{formatDeg(c.degInSign)}</td>
                          <td className="p-1.5">
                            {S.planetShort(c.chain.signLord, lang)} / {S.planetShort(c.chain.starLord, lang)} /{' '}
                            <strong>{S.planetShort(c.chain.subLord, lang)}</strong>
                          </td>
                          <td className="p-1.5">
                            {sigs.map((p) => S.planetShort(p, lang)).join(', ')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* BNN & Jaimini Karakas */}
              <div className="grid grid-cols-2 gap-3 print-avoid-break text-[9.5px]">
                <div className="border border-[#D4AF37] rounded-xl p-3 bg-white space-y-1.5">
                  <h3 className="font-bold text-[#6E1414]">
                    {tr(lang, 'भृगु नंदी नाड़ी (दिशा त्रिकोण)', 'Bhrigu Nandi Nadi Trines')}
                  </h3>
                  {bnn.map((bnnItem) => (
                    <div key={bnnItem.id} className="bg-[#FAF6EE] p-1.5 rounded">
                      <strong>{tr(lang, bnnItem.directionHi, bnnItem.directionEn)}:</strong>{' '}
                      {bnnItem.planets.length > 0
                        ? bnnItem.planets
                            .map((pl) => `${S.planetShort(pl.planet, lang)}(${pl.degInSign.toFixed(1)}°)`)
                            .join(' → ')
                        : '—'}
                    </div>
                  ))}
                </div>

                <div className="border border-[#D4AF37] rounded-xl p-3 bg-white space-y-1.5">
                  <h3 className="font-bold text-[#6E1414]">
                    {tr(lang, 'जैमिनी चर कारक व आरूढ़ लग्न', 'Jaimini Chara Karakas & Arudhas')}
                  </h3>
                  <div className="grid grid-cols-2 gap-1">
                    {jaimini.karakas.map((k) => (
                      <div key={k.code} className="bg-[#FAF6EE] px-1.5 py-0.5 rounded">
                        <strong>{k.code}:</strong> {S.planetShort(k.planet, lang)} ({k.effectiveDeg.toFixed(1)}°)
                      </div>
                    ))}
                  </div>
                  <div className="pt-1 text-[#8B1E1E] font-semibold">
                    AL: {S.sign(jaimini.arudhas.find((a) => a.code === 'AL')?.sign ?? 1, lang)} | UL:{' '}
                    {S.sign(jaimini.arudhas.find((a) => a.code === 'UL')?.sign ?? 1, lang)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 7: VARSHAPHAL, LAL KITAB & NUMEROLOGY */}
          {varsha && lalKitab && numerology && (
            <div className="print-break-before space-y-4">
              <SectionBanner
                num="07"
                title={tr(
                  lang,
                  'ताजिक वर्षफल, लाल किताब एवं वैदिक अंक ज्योतिष (लो शू ग्रिड)',
                  'Tajika Varshaphal, Lal Kitab & Vedic Numerology (Lo Shu Grid)'
                )}
              />

              {/* Varshaphal & Numerology Side-by-Side */}
              <div className="grid grid-cols-2 gap-3 text-[9.5px] print-avoid-break">
                <div className="border border-[#D4AF37] rounded-xl p-3 bg-white space-y-1.5">
                  <h3 className="font-bold text-[#6E1414]">
                    {tr(lang, `वर्षफल (${varsha.targetYear})`, `Tajika Varshaphal (${varsha.targetYear})`)}
                  </h3>
                  <p>
                    <strong>{tr(lang, 'वर्ष लग्न:', 'Varsha Lagna:')}</strong> {S.sign(varsha.varshaChart.lagnaSign, lang)} |{' '}
                    <strong>{tr(lang, 'मुंथा:', 'Muntha:')}</strong> {S.sign(varsha.munthaSign, lang)} ({tr(lang, `भाव ${varsha.munthaHouse}`, `H${varsha.munthaHouse}`)}) |{' '}
                    <strong>{tr(lang, 'वर्षेश:', 'Varshesha:')}</strong> {S.planet(varsha.varshaLord, lang)}
                  </p>
                  {varsha.tajikaYogas.map((ty, idx) => (
                    <div key={idx} className="bg-emerald-50/70 p-1.5 rounded">
                      <strong>{tr(lang, ty.nameHi, ty.nameEn)}:</strong> {tr(lang, ty.descHi, ty.descEn)}
                    </div>
                  ))}
                </div>

                <div className="border border-[#D4AF37] rounded-xl p-3 bg-white space-y-2">
                  <h3 className="font-bold text-[#6E1414]">
                    {tr(lang, 'वैदिक अंक ज्योतिष व लो शू ग्रिड', 'Numerology & Lo Shu Grid')}
                  </h3>
                  <p>
                    <strong>{tr(lang, 'मूलांक:', 'Mulank:')}</strong> {numerology.mulank} |{' '}
                    <strong>{tr(lang, 'भाग्यांक:', 'Bhagyank:')}</strong> {numerology.bhagyank} |{' '}
                    <strong>{tr(lang, 'कुआ:', 'Kua:')}</strong> {numerology.kuaNumber} |{' '}
                    <strong>{tr(lang, 'नामांक:', 'Name:')}</strong> {numerology.chaldeanNameTotal}
                  </p>
                  <div className="grid grid-cols-3 gap-1 max-w-[160px] mx-auto text-center">
                    {LO_SHU_LAYOUT.flat().map((n) => (
                      <div key={n} className="border border-[#D4AF37] rounded p-1 font-bold bg-[#FAF6EE]">
                        {numerology.loShuCounts[n] > 0 ? String(n).repeat(numerology.loShuCounts[n]) : '—'}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Lal Kitab Rins */}
              <div className="border border-[#D4AF37] rounded-xl p-3 bg-white text-[9.5px] space-y-1.5 print-avoid-break">
                <h3 className="font-bold text-[#6E1414]">
                  {tr(lang, 'लाल किताब कर्म ऋण एवं उपाय', 'Lal Kitab Karmic Rins & Upay')}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {lalKitab.rins.map((rin, idx) => (
                    <div key={idx} className="bg-[#FAF6EE] p-2 rounded border border-[#D8C8A8]">
                      <div className="font-bold text-[#8B1E1E]">
                        {tr(lang, rin.nameHi, rin.nameEn)} —{' '}
                        {rin.triggered ? tr(lang, 'सक्रिय', 'Active') : tr(lang, 'प्रभाव नहीं', 'Clear')}
                      </div>
                      <p>{tr(lang, rin.remedyHi, rin.remedyEn)}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* =========================================================
          FINAL SECTION: COMPLETE BPHS PHALADESH, GEMSTONES, REMEDIES & 40-DAY SADHANA
         ========================================================= */}
      <div className="print-break-before">
        <SectionBanner
          num={mode === 'complete' ? '08' : '03'}
          title={tr(
            lang,
            'संपूर्ण पराशर फलादेश, योग-दोष, रत्न विधान एवं 40-दिवसीय साधना',
            'Complete BPHS Phaladesh, Yogas, Gemstones & 40-Day Sadhana'
          )}
        />
        <BphsPhaladesh
          chart={chart}
          dashaList={dashaList}
          details={details}
          lang={lang}
          isPrintMode
        />
      </div>
    </div>
  );
};
