import React, { useMemo } from 'react';
import { BirthDetails, ChartData, ChartStyle, Planet } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { dignityOf } from '../astro/ephemeris';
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
import { generatePhaladeshReport } from '../astro/phaladesh_engine';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { PdfReportMode } from './PrintDossier';

interface PdfExportDocumentProps {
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

export const PdfExportDocument: React.FC<PdfExportDocumentProps> = ({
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
    () => computePanchang(new Date(y, m - 1, d), details.place, chart.utc),
    [y, m, d, details.place, chart.utc]
  );
  const specialLagnas = useMemo(
    () => computeSpecialLagnas(chart, details.place),
    [chart, details.place]
  );
  const activeTriplet = useMemo(() => currentDashaTriplet(dashaList, now), [dashaList, now]);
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
    [chart, mode]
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
  const phaladesh = useMemo(
    () => (mode === 'complete' ? generatePhaladeshReport(chart, dashaList, now, details) : null),
    [chart, dashaList, details, mode, now]
  );

  const generatedTimestamp = `${now.toLocaleDateString()} • ${now.toTimeString().slice(0, 5)}`;
  const astrologerTag = `${tr(lang, 'आचार्य सम्पूर्णानन्द शास्त्री', 'Acharya Sampoornanand Shastri')} | +91 7275547797`;

  const totalPages = mode === 'summary' ? 2 : 8;

  const PageHeader = ({ pageNo, subtitle }: { pageNo: number; subtitle: string }) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '2px solid #D4AF37',
        paddingBottom: '10px',
        marginBottom: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <img
          src="./assets/images/logo.png"
          alt="Logo"
          style={{ width: '42px', height: '42px', objectFit: 'contain' }}
        />
        <div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#6E1414' }}>
            {S.t('app_title', lang)}
          </div>
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#8B1E1E' }}>
            {subtitle}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E1414' }}>
          {astrologerTag}
        </div>
        <div style={{ fontSize: '10px', color: '#5C4B3B', marginTop: '2px' }}>
          {details.name} • {tr(lang, `पृष्ठ ${pageNo} / ${totalPages}`, `Page ${pageNo} of ${totalPages}`)}
        </div>
      </div>
    </div>
  );

  const PageFooter = () => (
    <div
      style={{
        marginTop: 'auto',
        paddingTop: '10px',
        borderTop: '1px solid #D4AF37',
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '9.5px',
        color: '#6B5B4E',
      }}
    >
      <span>{S.t('app_title', lang)} • {astrologerTag}</span>
      <span>{tr(lang, 'निर्मित:', 'Generated:')} {generatedTimestamp}</span>
    </div>
  );

  const PageWatermark = () => (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <img
        src="./assets/images/logo.png"
        alt=""
        style={{
          width: '420px',
          height: '420px',
          objectFit: 'contain',
          opacity: 0.08,
        }}
      />
    </div>
  );

  const pageBoxStyle: React.CSSProperties = {
    width: '794px',
    minHeight: '1122px',
    padding: '28px 30px',
    backgroundColor: '#FFFFFF',
    color: '#2D241E',
    fontFamily: "'Noto Sans Devanagari', 'Poppins', sans-serif",
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    overflow: 'hidden',
  };

  const pageInnerContentStyle: React.CSSProperties = {
    position: 'relative',
    zIndex: 1,
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  };

  const sadeSatiLabel =
    transits.sadeSatiPhase === 'rising'
      ? S.t('sade_sati_rising', lang)
      : transits.sadeSatiPhase === 'peak'
      ? S.t('sade_sati_peak', lang)
      : transits.sadeSatiPhase === 'setting'
      ? S.t('sade_sati_setting', lang)
      : transits.dhaiya
      ? S.t('dhaiya_yes', lang)
      : S.t('sade_sati_no', lang);

  return (
    <div style={{ width: '794px', backgroundColor: '#FFFFFF' }}>
      {/* =========================================================
          SUMMARY PDF MODE (2 CRISP A4 PAGES)
         ========================================================= */}
      {mode === 'summary' && (
        <>
          {/* SUMMARY PAGE 1: Astrologer Header + Birth Details + Lagna/Moon Charts */}
          <div data-pdf-page="1" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={1}
              subtitle={tr(
                lang,
                'संक्षिप्त जन्म कुंडली सारांश रिपोर्ट',
                'Summary Horoscope Report'
              )}
            />

            {/* Native Birth Details Box */}
            <div
              style={{
                backgroundColor: '#FAF6EE',
                border: '1.5px solid #D4AF37',
                borderRadius: '10px',
                padding: '12px 14px',
                marginBottom: '14px',
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '10px',
                  fontSize: '11px',
                }}
              >
                <div>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '10px' }}>
                    {S.t('name', lang)}
                  </span>
                  <strong style={{ color: '#6E1414', fontSize: '13px' }}>{details.name}</strong>
                </div>
                <div>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '10px' }}>
                    {S.t('dob', lang)} &amp; {S.t('tob', lang)}
                  </span>
                  <strong>
                    {dateStr} • {timeStr} (UTC{chart.offsetHours >= 0 ? `+${chart.offsetHours}` : chart.offsetHours})
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '10px' }}>
                    {S.t('search_place', lang)}
                  </span>
                  <strong>
                    {(details.place as any)[lang] ?? details.place.en}, {details.place.country} (
                    {details.place.lat.toFixed(2)}°N, {details.place.lon.toFixed(2)}°E)
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '10px' }}>
                    {S.t('asc', lang)}
                  </span>
                  <strong style={{ color: '#8B1E1E' }}>
                    {S.sign(chart.lagnaSign, lang)} ({formatDeg(chart.lagnaLon % 30)})
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '10px' }}>
                    {S.t('moon_sign', lang)}
                  </span>
                  <strong style={{ color: '#8B1E1E' }}>
                    {S.sign(chart.planets[Planet.moon].sign, lang)} (
                    {formatDeg(chart.planets[Planet.moon].degInSign)})
                  </strong>
                </div>
                <div>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '10px' }}>
                    {S.t('nakshatra', lang)} &amp; {S.t('lahiri', lang)}
                  </span>
                  <strong>
                    {S.nakshatra(chart.planets[Planet.moon].nakshatra, lang)} (
                    {tr(lang, `चरण ${chart.planets[Planet.moon].pada}`, `P${chart.planets[Planet.moon].pada}`)}) •{' '}
                    {chart.ayanamsaValue.toFixed(4)}°
                  </strong>
                </div>
              </div>
            </div>

            {/* Birth Panchang Strip */}
            <div
              style={{
                backgroundColor: '#FFFDF9',
                border: '1px solid #D4AF37',
                borderRadius: '10px',
                padding: '10px 12px',
                marginBottom: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '8px',
                fontSize: '10.5px',
              }}
            >
              <div>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>
                  {S.t('tithi', lang)}
                </span>
                <strong style={{ color: '#6E1414' }}>{S.tithi(birthPanchang.tithi, lang)}</strong>
              </div>
              <div>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>
                  {S.t('vara', lang)}
                </span>
                <strong style={{ color: '#6E1414' }}>{S.vara(birthPanchang.vara, lang)}</strong>
              </div>
              <div>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>
                  {S.t('yoga', lang)}
                </span>
                <strong style={{ color: '#6E1414' }}>{S.yoga(birthPanchang.yoga, lang)}</strong>
              </div>
              <div>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>
                  {S.t('karana', lang)}
                </span>
                <strong style={{ color: '#6E1414' }}>{S.karana(birthPanchang.karana, lang)}</strong>
              </div>
              <div>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>
                  {S.t('sunrise', lang)} / {S.t('sunset', lang)}
                </span>
                <strong>
                  {formatTime(birthPanchang.sunrise)} / {formatTime(birthPanchang.sunset)}
                </strong>
              </div>
            </div>

            {/* Lagna & Moon Chart Side-by-Side */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                marginBottom: '14px',
              }}
            >
              <div
                style={{
                  border: '1.5px solid #D4AF37',
                  borderRadius: '10px',
                  padding: '10px',
                  backgroundColor: '#FFFDF9',
                }}
              >
                <ChartComp
                  view={lagnaView(chart)}
                  lang={lang}
                  title={S.t('chart_lagna', lang)}
                  compact
                />
              </div>
              <div
                style={{
                  border: '1.5px solid #D4AF37',
                  borderRadius: '10px',
                  padding: '10px',
                  backgroundColor: '#FFFDF9',
                }}
              >
                <ChartComp
                  view={moonView(chart)}
                  lang={lang}
                  title={S.t('chart_moon', lang)}
                  centerBadge={S.t('moon_short', lang)}
                  compact
                />
              </div>
            </div>

            {/* Sade Sati & Active Dasha Highlight */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                fontSize: '11px',
              }}
            >
              <div
                style={{
                  backgroundColor: '#FAF6EE',
                  border: '1px solid #D4AF37',
                  borderRadius: '10px',
                  padding: '10px 12px',
                }}
              >
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '4px' }}>
                  {tr(lang, 'वर्तमान सक्रिय विंशोत्तरी दशा', 'Current Active Vimshottari Dasha')}
                </strong>
                <div>
                  <strong>{S.t('mahadasha', lang)}:</strong> {S.planet(activeTriplet.maha.lord, lang)} (
                  {formatDate(activeTriplet.maha.start)} – {formatDate(activeTriplet.maha.end)})
                </div>
                {activeTriplet.antar && (
                  <div>
                    <strong>{S.t('antardasha', lang)}:</strong> {S.planet(activeTriplet.antar.lord, lang)} (
                    {formatDate(activeTriplet.antar.start)} – {formatDate(activeTriplet.antar.end)})
                  </div>
                )}
                {activeTriplet.pratyantar && (
                  <div>
                    <strong>{S.t('pratyantardasha', lang)}:</strong>{' '}
                    {S.planet(activeTriplet.pratyantar.lord, lang)} (
                    {formatDate(activeTriplet.pratyantar.start)} –{' '}
                    {formatDate(activeTriplet.pratyantar.end)})
                  </div>
                )}
              </div>

              <div
                style={{
                  backgroundColor: '#FAF6EE',
                  border: '1px solid #D4AF37',
                  borderRadius: '10px',
                  padding: '10px 12px',
                }}
              >
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '4px' }}>
                  {S.t('transit_now', lang)}
                </strong>
                <div style={{ color: '#8B1E1E', fontWeight: 700 }}>{sadeSatiLabel}</div>
                <div style={{ marginTop: '3px' }}>
                  {tr(lang, 'गोचर शनि:', 'Transit Saturn:')}{' '}
                  {S.sign(transits.planets[Planet.saturn].sign, lang)} (
                  {tr(lang, `चंद्र से भाव ${transits.saturnFromMoon}`, `H${transits.saturnFromMoon} from Moon`)})
                </div>
              </div>
            </div>

            <PageFooter />
            </div>
          </div>

          {/* SUMMARY PAGE 2: Planetary Positions Table + Full Mahadasha Timeline */}
          <div data-pdf-page="2" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={2}
              subtitle={tr(
                lang,
                'ग्रह स्पष्ट तालिका एवं विंशोत्तरी महादशा क्रम',
                'Planetary Positions & Vimshottari Dasha Timeline'
              )}
            />

            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#6E1414', marginBottom: '8px' }}>
              {tr(lang, 'निरयण (लाहिरी) ग्रह स्पष्ट सारणी', 'Sidereal Planetary Positions (Lahiri)')}
            </h3>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '10.5px',
                marginBottom: '18px',
                border: '1px solid #D4AF37',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#F3E9D2', color: '#6E1414' }}>
                  <th style={{ padding: '7px', textAlign: 'left', borderBottom: '1px solid #D4AF37' }}>
                    {S.t('planet', lang)}
                  </th>
                  <th style={{ padding: '7px', textAlign: 'left', borderBottom: '1px solid #D4AF37' }}>
                    {S.t('sign', lang)}
                  </th>
                  <th style={{ padding: '7px', textAlign: 'left', borderBottom: '1px solid #D4AF37' }}>
                    {S.t('degree', lang)}
                  </th>
                  <th style={{ padding: '7px', textAlign: 'left', borderBottom: '1px solid #D4AF37' }}>
                    {S.t('nakshatra', lang)}
                  </th>
                  <th style={{ padding: '7px', textAlign: 'left', borderBottom: '1px solid #D4AF37' }}>
                    {tr(lang, 'KP उप-स्वामी', 'KP Sub-Lord')}
                  </th>
                  <th style={{ padding: '7px', textAlign: 'center', borderBottom: '1px solid #D4AF37' }}>
                    {S.t('house', lang)}
                  </th>
                  <th style={{ padding: '7px', textAlign: 'left', borderBottom: '1px solid #D4AF37' }}>
                    {S.t('status', lang)}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ backgroundColor: '#FFFBEB', fontWeight: 600 }}>
                  <td style={{ padding: '6px 7px', color: '#6E1414' }}>{S.t('asc', lang)}</td>
                  <td style={{ padding: '6px 7px' }}>{S.sign(chart.lagnaSign, lang)}</td>
                  <td style={{ padding: '6px 7px' }}>{formatDeg(chart.lagnaLon % 30)}</td>
                  <td style={{ padding: '6px 7px' }}>
                    {S.nakshatra(Math.floor(chart.lagnaLon / (360 / 27)) % 27, lang)}
                  </td>
                  <td style={{ padding: '6px 7px' }}>
                    {S.planet(kpChain(chart.lagnaLon).subLord, lang)}
                  </td>
                  <td style={{ padding: '6px 7px', textAlign: 'center' }}>1</td>
                  <td style={{ padding: '6px 7px' }}>—</td>
                </tr>
                {Object.values(Planet).map((p) => {
                  const pos = chart.planets[p];
                  const dig = dignityOf(p, pos.sign);
                  const cond = getPlanetCondition(chart, p);
                  const chain = kpChain(pos.lon);
                  return (
                    <tr key={p} style={{ borderTop: '1px solid #EFE6D5' }}>
                      <td style={{ padding: '6px 7px', fontWeight: 700, color: '#8B1E1E' }}>
                        {S.planet(p, lang)} {pos.retro ? `(${tr(lang, 'वक्री', 'R')})` : ''}{' '}
                        {cond.combust ? `[${tr(lang, 'अस्त', 'C')}]` : ''}
                      </td>
                      <td style={{ padding: '6px 7px' }}>{S.sign(pos.sign, lang)}</td>
                      <td style={{ padding: '6px 7px' }}>{formatDeg(pos.degInSign)}</td>
                      <td style={{ padding: '6px 7px' }}>
                        {S.nakshatra(pos.nakshatra, lang)} ({tr(lang, `चरण ${pos.pada}`, `P${pos.pada}`)})
                      </td>
                      <td style={{ padding: '6px 7px' }}>{S.planet(chain.subLord, lang)}</td>
                      <td style={{ padding: '6px 7px', textAlign: 'center', fontWeight: 700 }}>
                        {chart.houseOf(p)}
                      </td>
                      <td style={{ padding: '6px 7px' }}>
                        {S.dignity(dig, lang)} • {tr(lang, cond.baladiHi, cond.baladiEn)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#6E1414', marginBottom: '8px' }}>
              {tr(lang, 'विंशोत्तरी महादशा चक्र (120 वर्ष)', 'Vimshottari Mahadasha Cycle (120 Years)')}
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '10px',
                fontSize: '10.5px',
                marginBottom: '16px',
              }}
            >
              {dashaList.map((maha, idx) => {
                const running = maha.contains(now);
                return (
                  <div
                    key={idx}
                    style={{
                      border: running ? '1.5px solid #8B1E1E' : '1px solid #D4AF37',
                      backgroundColor: running ? '#FEF2F2' : '#FAF6EE',
                      borderRadius: '8px',
                      padding: '8px 10px',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: '#6E1414' }}>
                      {S.planet(maha.lord, lang)} {S.t('mahadasha', lang)}
                      {running ? ` (${S.t('running', lang)})` : ''}
                    </div>
                    <div style={{ color: '#4A3B32', marginTop: '3px' }}>
                      {formatDate(maha.start)} – {formatDate(maha.end)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                backgroundColor: '#FFFBEB',
                border: '1px solid #D4AF37',
                borderRadius: '10px',
                padding: '10px 12px',
                fontSize: '10px',
                color: '#5C4B3B',
                lineHeight: 1.5,
              }}
            >
              {S.t('disclaimer', lang)}
            </div>

            <PageFooter />
            </div>
          </div>
        </>
      )}

      {/* =========================================================
          COMPLETE REPORT PDF MODE (8 CRISP A4 PAGES)
         ========================================================= */}
      {mode === 'complete' && bcp && phaladesh && av && shadbalaData && kp && bnn && jaimini && varsha && lalKitab && numerology && (
        <>
          {/* PAGE 1: DECORATIVE COVER + ASTROLOGER HEADER + BIRTH PANCHANG & SPECIAL LAGNAS */}
          <div data-pdf-page="1" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={1}
              subtitle={tr(
                lang,
                'बृहत् संपूर्ण जन्म कुंडली एवं फलादेश रिपोर्ट',
                'Complete Vedic, KP & Phaladesh Dossier'
              )}
            />

            <div
              style={{
                border: '2px solid #D4AF37',
                borderRadius: '14px',
                padding: '16px',
                backgroundColor: '#FFFDF9',
                textAlign: 'center',
                marginBottom: '14px',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#8B1E1E' }}>
                ॥ श्री गणेशाय नमः ॥
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '18px',
                  margin: '10px 0',
                }}
              >
                <img
                  src="./assets/images/logo.png"
                  alt="Logo"
                  style={{ width: '74px', height: '74px', objectFit: 'contain' }}
                />
                <svg viewBox="0 0 140 140" style={{ width: '90px', height: '90px' }}>
                  <circle cx="70" cy="70" r="64" fill="#FAF6EE" stroke="#D4AF37" strokeWidth="2" />
                  <polygon points="70,18 114,96 26,96" fill="none" stroke="#8B1E1E" strokeWidth="1.4" />
                  <polygon points="70,122 114,44 26,44" fill="none" stroke="#8B1E1E" strokeWidth="1.4" />
                  <circle cx="70" cy="70" r="18" fill="#6E1414" />
                  <text x="70" y="76" textAnchor="middle" fill="#F5D076" fontSize="14" fontWeight="bold">
                    ॐ
                  </text>
                </svg>
              </div>
              <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#6E1414', margin: '4px 0' }}>
                {details.name}
              </h1>
              <div style={{ fontSize: '11px', color: '#5C4B3B' }}>
                {dateStr} • {timeStr} • {(details.place as any)[lang] ?? details.place.en},{' '}
                {details.place.country} ({details.place.lat.toFixed(2)}°N, {details.place.lon.toFixed(2)}°E)
              </div>
              <div
                style={{
                  marginTop: '10px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '8px',
                  fontSize: '10.5px',
                  textAlign: 'left',
                }}
              >
                <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>{S.t('asc', lang)}</span>
                  <strong style={{ color: '#6E1414' }}>{S.sign(chart.lagnaSign, lang)} ({formatDeg(chart.lagnaLon % 30)})</strong>
                </div>
                <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>{S.t('moon_sign', lang)}</span>
                  <strong style={{ color: '#6E1414' }}>{S.sign(chart.planets[Planet.moon].sign, lang)}</strong>
                </div>
                <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>{S.t('nakshatra', lang)}</span>
                  <strong style={{ color: '#6E1414' }}>{S.nakshatra(chart.planets[Planet.moon].nakshatra, lang)} ({chart.planets[Planet.moon].pada})</strong>
                </div>
                <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                  <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9.5px' }}>{S.t('lahiri', lang)}</span>
                  <strong style={{ color: '#6E1414' }}>{chart.ayanamsaValue.toFixed(4)}°</strong>
                </div>
              </div>
            </div>

            {/* Birth Panchang */}
            <h3 style={{ fontSize: '12.5px', fontWeight: 700, color: '#6E1414', marginBottom: '6px' }}>
              {tr(lang, '1. जन्मकालीन पंचांग एवं मुहूर्त विवरण', '1. Birth Panchang & Muhurta')}
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '7px',
                fontSize: '10px',
                marginBottom: '14px',
              }}
            >
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('tithi', lang)}</span>
                <strong>{S.tithi(birthPanchang.tithi, lang)}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('vara', lang)}</span>
                <strong>{S.vara(birthPanchang.vara, lang)}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('yoga', lang)} / {S.t('karana', lang)}</span>
                <strong>{S.yoga(birthPanchang.yoga, lang)} / {S.karana(birthPanchang.karana, lang)}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{tr(lang, 'मास व संवत्', 'Month & Samvat')}</span>
                <strong>{vedicMonthName(birthPanchang.vedicMonthIndex, lang)} • V.S. {birthPanchang.vikramSamvat}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('sunrise', lang)} / {S.t('sunset', lang)}</span>
                <strong>{formatTime(birthPanchang.sunrise)} / {formatTime(birthPanchang.sunset)}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('rahu_kaal', lang)}</span>
                <strong>{formatTime(birthPanchang.rahuStart)}–{formatTime(birthPanchang.rahuEnd)}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{tr(lang, 'यमगंड / गुलिक', 'Yamaganda / Gulika')}</span>
                <strong>{formatTime(birthPanchang.yamagandaStart)} / {formatTime(birthPanchang.gulikaStart)}</strong>
              </div>
              <div style={{ backgroundColor: '#FAF6EE', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
                <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('abhijit', lang)}</span>
                <strong>{formatTime(birthPanchang.abhijitStart)}–{formatTime(birthPanchang.abhijitEnd)}</strong>
              </div>
            </div>

            {/* 8 Special Lagnas */}
            <h3 style={{ fontSize: '12.5px', fontWeight: 700, color: '#6E1414', marginBottom: '6px' }}>
              {tr(lang, '2. अष्ट विशेष लग्न (Special Lagnas)', '2. Eight Classical Special Lagnas')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '7px', fontSize: '10px' }}>
              {specialLagnas.map((sl) => (
                <div
                  key={sl.id}
                  style={{
                    backgroundColor: '#FFFDF9',
                    padding: '7px',
                    borderRadius: '6px',
                    border: '1px solid #D8C8A8',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#6E1414' }}>
                    {tr(lang, sl.nameHi, sl.nameEn)}
                  </div>
                  <div style={{ marginTop: '2px' }}>
                    {S.sign(sl.sign, lang)} • {formatDeg(sl.degInSign)} (
                    {tr(lang, `भाव ${sl.house}`, `H${sl.house}`)})
                  </div>
                </div>
              ))}
            </div>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 2: CORE 4 CHARTS + PLANETARY TABLE */}
          <div data-pdf-page="2" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={2}
              subtitle={tr(
                lang,
                'प्रमुख कुंडली चक्र एवं ग्रह स्पष्ट सारणी',
                'Core Vedic Charts & Planetary Positions'
              )}
            />

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px',
                marginBottom: '12px',
              }}
            >
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px' }}>
                <ChartComp view={lagnaView(chart)} lang={lang} title={S.t('chart_lagna', lang)} compact />
              </div>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px' }}>
                <ChartComp
                  view={moonView(chart)}
                  lang={lang}
                  title={S.t('chart_moon', lang)}
                  centerBadge={S.t('moon_short', lang)}
                  compact
                />
              </div>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px' }}>
                <ChartComp view={navamsaView(chart)} lang={lang} title={S.t('chart_navamsa', lang)} compact />
              </div>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px' }}>
                <ChartComp view={chalit.view} lang={lang} title={S.t('bhava_chart', lang)} compact />
              </div>
            </div>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '9.5px',
                border: '1px solid #D4AF37',
              }}
            >
              <thead>
                <tr style={{ backgroundColor: '#F3E9D2', color: '#6E1414' }}>
                  <th style={{ padding: '5px', textAlign: 'left' }}>{S.t('planet', lang)}</th>
                  <th style={{ padding: '5px', textAlign: 'left' }}>{S.t('sign', lang)}</th>
                  <th style={{ padding: '5px', textAlign: 'left' }}>{S.t('degree', lang)}</th>
                  <th style={{ padding: '5px', textAlign: 'left' }}>{S.t('nakshatra', lang)}</th>
                  <th style={{ padding: '5px', textAlign: 'left' }}>{tr(lang, 'KP उप-स्वामी', 'KP SL')}</th>
                  <th style={{ padding: '5px', textAlign: 'center' }}>{S.t('house', lang)}</th>
                  <th style={{ padding: '5px', textAlign: 'left' }}>{S.t('status', lang)}</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ backgroundColor: '#FFFBEB', fontWeight: 600 }}>
                  <td style={{ padding: '4.5px 5px', color: '#6E1414' }}>{S.t('asc', lang)}</td>
                  <td style={{ padding: '4.5px 5px' }}>{S.sign(chart.lagnaSign, lang)}</td>
                  <td style={{ padding: '4.5px 5px' }}>{formatDeg(chart.lagnaLon % 30)}</td>
                  <td style={{ padding: '4.5px 5px' }}>{S.nakshatra(Math.floor(chart.lagnaLon / (360 / 27)) % 27, lang)}</td>
                  <td style={{ padding: '4.5px 5px' }}>{S.planet(kpChain(chart.lagnaLon).subLord, lang)}</td>
                  <td style={{ padding: '4.5px 5px', textAlign: 'center' }}>1</td>
                  <td style={{ padding: '4.5px 5px' }}>—</td>
                </tr>
                {Object.values(Planet).map((p) => {
                  const pos = chart.planets[p];
                  const dig = dignityOf(p, pos.sign);
                  const cond = getPlanetCondition(chart, p);
                  const chain = kpChain(pos.lon);
                  return (
                    <tr key={p} style={{ borderTop: '1px solid #EFE6D5' }}>
                      <td style={{ padding: '4.5px 5px', fontWeight: 700, color: '#8B1E1E' }}>
                        {S.planet(p, lang)} {pos.retro ? `(${tr(lang, 'वक्री', 'R')})` : ''} {cond.combust ? `[${tr(lang, 'अस्त', 'C')}]` : ''}
                      </td>
                      <td style={{ padding: '4.5px 5px' }}>{S.sign(pos.sign, lang)}</td>
                      <td style={{ padding: '4.5px 5px' }}>{formatDeg(pos.degInSign)}</td>
                      <td style={{ padding: '4.5px 5px' }}>{S.nakshatra(pos.nakshatra, lang)} ({pos.pada})</td>
                      <td style={{ padding: '4.5px 5px' }}>{S.planet(chain.subLord, lang)}</td>
                      <td style={{ padding: '4.5px 5px', textAlign: 'center', fontWeight: 700 }}>{chart.houseOf(p)}</td>
                      <td style={{ padding: '4.5px 5px' }}>{S.dignity(dig, lang)} • {tr(lang, cond.baladiHi, cond.baladiEn)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 3: VIMSHOTTARI + YOGINI + BCP + TRANSIT */}
          <div data-pdf-page="3" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={3}
              subtitle={tr(
                lang,
                'विंशोत्तरी दशा (MD/AD/PD), योगिनी, भृगु चक्र व गोचर',
                'Vimshottari, Yogini, Bhrigu Chakra Paddhati & Live Transit'
              )}
            />

            {/* Active Dasha + Transit */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px', fontSize: '10.5px' }}>
              <div style={{ backgroundColor: '#FAF6EE', border: '1px solid #D4AF37', borderRadius: '8px', padding: '9px' }}>
                <strong style={{ color: '#6E1414' }}>{tr(lang, 'वर्तमान सक्रिय दशा', 'Current Active Dasha')}</strong>
                <div>{S.t('mahadasha', lang)}: {S.planet(activeTriplet.maha.lord, lang)} ({formatDate(activeTriplet.maha.start)}–{formatDate(activeTriplet.maha.end)})</div>
                {activeTriplet.antar && <div>{S.t('antardasha', lang)}: {S.planet(activeTriplet.antar.lord, lang)} ({formatDate(activeTriplet.antar.start)}–{formatDate(activeTriplet.antar.end)})</div>}
                {activeTriplet.pratyantar && <div>{S.t('pratyantardasha', lang)}: {S.planet(activeTriplet.pratyantar.lord, lang)} ({formatDate(activeTriplet.pratyantar.start)}–{formatDate(activeTriplet.pratyantar.end)})</div>}
              </div>
              <div style={{ backgroundColor: '#FAF6EE', border: '1px solid #D4AF37', borderRadius: '8px', padding: '9px' }}>
                <strong style={{ color: '#6E1414' }}>{S.t('transit_now', lang)}</strong>
                <div style={{ color: '#8B1E1E', fontWeight: 700 }}>{sadeSatiLabel}</div>
                <div>{tr(lang, 'गोचर शनि:', 'Saturn:')} {S.sign(transits.planets[Planet.saturn].sign, lang)} ({tr(lang, `चंद्र से भाव ${transits.saturnFromMoon}`, `H${transits.saturnFromMoon}`)})</div>
              </div>
            </div>

            {/* 9 Mahadashas with Antardasha summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '12px' }}>
              {dashaList.map((maha, idx) => (
                <div key={idx} style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '7px', fontSize: '9px', backgroundColor: '#FFFDF9' }}>
                  <div style={{ fontWeight: 700, color: '#6E1414', borderBottom: '1px solid #E5D8BF', paddingBottom: '3px', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{S.planet(maha.lord, lang)}</span>
                    <span>{formatDate(maha.start)}–{formatDate(maha.end)}</span>
                  </div>
                  {maha.sub.map((ant, aIdx) => (
                    <div key={aIdx} style={{ display: 'flex', justifyContent: 'space-between', color: '#4A3B32', lineHeight: 1.35 }}>
                      <span>{S.planetShort(ant.lord, lang)}</span>
                      <span>{formatDate(ant.start)}–{formatDate(ant.end)}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Yogini + BCP */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '9.5px' }}>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', backgroundColor: '#FAF6EE' }}>
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '5px' }}>
                  {tr(lang, 'योगिनी दशा (36 वर्ष चक्र)', 'Yogini Dasha (36-Year Cycle)')}
                </strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {yoginiList.slice(0, 10).map((yg, i) => (
                    <div key={i} style={{ backgroundColor: '#FFF', padding: '3px 6px', borderRadius: '4px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{tr(lang, yg.yogini.nameHi, yg.yogini.nameEn)}</span>
                      <span>{formatDate(yg.start)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', backgroundColor: '#FAF6EE' }}>
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '5px' }}>
                  {tr(lang, `भृगु चक्र पद्धति (वर्ष ${bcp.currentAgeRunning} • भाव ${bcp.activeHouse})`, `Bhrigu Chakra Paddhati (Age ${bcp.currentAgeRunning} • H${bcp.activeHouse})`)}
                </strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {bcp.nodes.map((node) => (
                    <div key={node.house} style={{ backgroundColor: node.isActiveNow ? '#FEF3C7' : '#FFF', fontWeight: node.isActiveNow ? 700 : 400, padding: '3px 6px', borderRadius: '4px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{tr(lang, `भाव ${node.house}`, `H${node.house}`)} ({S.sign(node.sign, lang)})</span>
                      <span>{node.ages.slice(0, 3).join(',')}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 4: SHODASHVARGA D1-D60 + ASHTAKAVARGA (337) + SHADBALA */}
          <div data-pdf-page="4" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={4}
              subtitle={tr(
                lang,
                'षोडशवर्ग (D1–D60), अष्टकवर्ग (337 बिंदु) एवं षड्बल',
                'Shodashvarga (D1–D60), Ashtakavarga (337 Bindus) & Shadbala'
              )}
            />

            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, 'षोडशवर्ग राशि तालिका एवं विश्वोपक बल', 'Shodashvarga Sign Matrix & Vimsopaka Bala')}
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8.5px', textAlign: 'center', border: '1px solid #D4AF37', marginBottom: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F3E9D2', color: '#6E1414' }}>
                  <th style={{ padding: '4px', textAlign: 'left' }}>{S.t('planet', lang)}</th>
                  {kDivisionalCharts.map((sp) => (
                    <th key={sp.id} style={{ padding: '4px' }}>{sp.id}</th>
                  ))}
                  <th style={{ padding: '4px' }}>VB</th>
                </tr>
              </thead>
              <tbody>
                {shodaRows.map((row) => (
                  <tr key={row.key} style={{ borderTop: '1px solid #EFE6D5' }}>
                    <td style={{ padding: '3.5px 4px', textAlign: 'left', fontWeight: 700, color: '#8B1E1E' }}>
                      {row.key === 'lagna' ? S.t('asc_short', lang) : S.planetShort(row.key, lang)}
                    </td>
                    {kDivisionalCharts.map((sp) => (
                      <td key={sp.id} style={{ padding: '3.5px 4px' }}>{row.signs[sp.id]}</td>
                    ))}
                    <td style={{ padding: '3.5px 4px', fontWeight: 700, color: '#065F46' }}>{row.vimsopakaScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, `सर्वाष्टकवर्ग (${av.savTotal} बिंदु) एवं भिन्नाष्टकवर्ग`, `Sarvashtakavarga (${av.savTotal} Bindus) & BAV`)}
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px', textAlign: 'center', border: '1px solid #D4AF37', marginBottom: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F3E9D2', color: '#6E1414' }}>
                  <th style={{ padding: '4.5px', textAlign: 'left' }}>{S.t('planet', lang)}</th>
                  {Array.from({ length: 12 }, (_, i) => (
                    <th key={i} style={{ padding: '4.5px' }}>{i + 1}</th>
                  ))}
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'योग', 'Tot')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'पिंड', 'Pinda')}</th>
                </tr>
              </thead>
              <tbody>
                {SEVEN_PLANETS.map((p) => (
                  <tr key={p} style={{ borderTop: '1px solid #EFE6D5' }}>
                    <td style={{ padding: '4px', textAlign: 'left', fontWeight: 700, color: '#8B1E1E' }}>{S.planet(p, lang)}</td>
                    {Array.from({ length: 12 }, (_, hIdx) => {
                      const sIdx = (chart.lagnaSign - 1 + hIdx) % 12;
                      return <td key={hIdx} style={{ padding: '4px' }}>{av.bav[p][sIdx]}</td>;
                    })}
                    <td style={{ padding: '4px', fontWeight: 700 }}>{av.bavTotals[p]}</td>
                    <td style={{ padding: '4px', fontWeight: 700, color: '#92400E' }}>{av.shodhyaPinda[p]}</td>
                  </tr>
                ))}
                <tr style={{ backgroundColor: '#FAF6EE', fontWeight: 700, color: '#6E1414', borderTop: '1.5px solid #D4AF37' }}>
                  <td style={{ padding: '4.5px', textAlign: 'left' }}>SAV</td>
                  {av.savByHouse.map((pt, idx) => (
                    <td key={idx} style={{ padding: '4.5px' }}>{pt}</td>
                  ))}
                  <td style={{ padding: '4.5px' }}>{av.savTotal}</td>
                  <td style={{ padding: '4.5px' }}>—</td>
                </tr>
              </tbody>
            </table>

            <h3 style={{ fontSize: '12px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, 'षड्बल एवं इष्ट-कष्ट फल (रूपा व विरूपा)', 'Shadbala & Ishta/Kashta Phala')}
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5px', textAlign: 'center', border: '1px solid #D4AF37' }}>
              <thead>
                <tr style={{ backgroundColor: '#F3E9D2', color: '#6E1414' }}>
                  <th style={{ padding: '4.5px', textAlign: 'left' }}>{S.t('planet', lang)}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'स्थान', 'Sthana')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'दिग्', 'Dig')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'काल', 'Kala')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'चेष्टा', 'Cheshta')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'नैसर्गिक', 'Naisargika')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'दृग्', 'Drik')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'कुल रूपा', 'Rupas')}</th>
                  <th style={{ padding: '4.5px' }}>{tr(lang, 'इष्ट/कष्ट', 'Ishta/Kashta')}</th>
                </tr>
              </thead>
              <tbody>
                {shadbalaData.shadbala.map((sb) => (
                  <tr key={sb.planet} style={{ borderTop: '1px solid #EFE6D5' }}>
                    <td style={{ padding: '4px', textAlign: 'left', fontWeight: 700, color: '#8B1E1E' }}>{S.planet(sb.planet, lang)}</td>
                    <td style={{ padding: '4px' }}>{sb.sthana.toFixed(0)}</td>
                    <td style={{ padding: '4px' }}>{sb.dig.toFixed(0)}</td>
                    <td style={{ padding: '4px' }}>{sb.kala.toFixed(0)}</td>
                    <td style={{ padding: '4px' }}>{sb.cheshta.toFixed(0)}</td>
                    <td style={{ padding: '4px' }}>{sb.naisargika.toFixed(0)}</td>
                    <td style={{ padding: '4px' }}>{sb.drik.toFixed(0)}</td>
                    <td style={{ padding: '4px', fontWeight: 700 }}>{sb.totalRupas.toFixed(2)} ({sb.ratio >= 1 ? '✓' : '!'})</td>
                    <td style={{ padding: '4px' }}>{sb.ishtaPhala.toFixed(0)}/{sb.kashtaPhala.toFixed(0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 5: KP, BNN, JAIMINI, VARSHAPHAL & NUMEROLOGY */}
          <div data-pdf-page="5" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={5}
              subtitle={tr(
                lang,
                'केपी (KP), भृगु नंदी नाड़ी, जैमिनी, वर्षफल एवं अंकज्योतिष',
                'KP System, BNN, Jaimini, Varshaphal & Numerology'
              )}
            />

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9px', border: '1px solid #D4AF37', marginBottom: '12px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F3E9D2', color: '#6E1414' }}>
                  <th style={{ padding: '4px', textAlign: 'center' }}>{tr(lang, 'भाव', 'Cusp')}</th>
                  <th style={{ padding: '4px', textAlign: 'left' }}>{S.t('sign', lang)}</th>
                  <th style={{ padding: '4px', textAlign: 'left' }}>{S.t('degree', lang)}</th>
                  <th style={{ padding: '4px', textAlign: 'left' }}>RL / NL / SL</th>
                  <th style={{ padding: '4px', textAlign: 'left' }}>{tr(lang, 'कार्येश ग्रह', 'Significators')}</th>
                </tr>
              </thead>
              <tbody>
                {kp.cusps.map((c) => {
                  const sigs = kp.houseSignificators.find((hs) => hs.house === c.house)?.combined ?? [];
                  return (
                    <tr key={c.house} style={{ borderTop: '1px solid #EFE6D5' }}>
                      <td style={{ padding: '3.5px 4px', textAlign: 'center', fontWeight: 700 }}>{c.house}</td>
                      <td style={{ padding: '3.5px 4px' }}>{S.sign(c.chain.sign, lang)}</td>
                      <td style={{ padding: '3.5px 4px' }}>{formatDeg(c.degInSign)}</td>
                      <td style={{ padding: '3.5px 4px' }}>
                        {S.planetShort(c.chain.signLord, lang)} / {S.planetShort(c.chain.starLord, lang)} /{' '}
                        <strong>{S.planetShort(c.chain.subLord, lang)}</strong>
                      </td>
                      <td style={{ padding: '3.5px 4px' }}>
                        {sigs.map((p) => S.planetShort(p, lang)).join(', ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '9.5px', marginBottom: '12px' }}>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', backgroundColor: '#FFFDF9' }}>
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '4px' }}>
                  {tr(lang, 'भृगु नंदी नाड़ी (दिशा त्रिकोण)', 'Bhrigu Nandi Nadi Trines')}
                </strong>
                {bnn.map((bnnItem) => (
                  <div key={bnnItem.id} style={{ backgroundColor: '#FAF6EE', padding: '4px 6px', borderRadius: '4px', marginBottom: '4px' }}>
                    <strong>{tr(lang, bnnItem.directionHi, bnnItem.directionEn)}:</strong>{' '}
                    {bnnItem.planets.length > 0
                      ? bnnItem.planets.map((pl) => `${S.planetShort(pl.planet, lang)}(${pl.degInSign.toFixed(1)}°)`).join(' → ')
                      : '—'}
                  </div>
                ))}
              </div>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', backgroundColor: '#FFFDF9' }}>
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '4px' }}>
                  {tr(lang, 'जैमिनी चर कारक व आरूढ़ लग्न', 'Jaimini Chara Karakas & Arudhas')}
                </strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  {jaimini.karakas.map((k) => (
                    <div key={k.code} style={{ backgroundColor: '#FAF6EE', padding: '3px 6px', borderRadius: '4px' }}>
                      <strong>{k.code}:</strong> {S.planetShort(k.planet, lang)} ({k.effectiveDeg.toFixed(1)}°)
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: '6px', fontWeight: 700, color: '#8B1E1E' }}>
                  AL: {S.sign(jaimini.arudhas.find((a) => a.code === 'AL')?.sign ?? 1, lang)} | UL:{' '}
                  {S.sign(jaimini.arudhas.find((a) => a.code === 'UL')?.sign ?? 1, lang)}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '9.5px' }}>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', backgroundColor: '#FAF6EE' }}>
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '4px' }}>
                  {tr(lang, `ताजिक वर्षफल (${varsha.targetYear})`, `Tajika Varshaphal (${varsha.targetYear})`)}
                </strong>
                <div>
                  <strong>{tr(lang, 'वर्ष लग्न:', 'Varsha Lagna:')}</strong> {S.sign(varsha.varshaChart.lagnaSign, lang)} |{' '}
                  <strong>{tr(lang, 'मुंथा:', 'Muntha:')}</strong> {S.sign(varsha.munthaSign, lang)} ({tr(lang, `भा ${varsha.munthaHouse}`, `H${varsha.munthaHouse}`)}) |{' '}
                  <strong>{tr(lang, 'वर्षेश:', 'Varshesha:')}</strong> {S.planet(varsha.varshaLord, lang)}
                </div>
                {varsha.tajikaYogas.slice(0, 2).map((ty, idx) => (
                  <div key={idx} style={{ backgroundColor: '#ECFDF5', padding: '4px 6px', borderRadius: '4px', marginTop: '4px' }}>
                    <strong>{tr(lang, ty.nameHi, ty.nameEn)}:</strong> {tr(lang, ty.descHi, ty.descEn)}
                  </div>
                ))}
              </div>
              <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', backgroundColor: '#FAF6EE' }}>
                <strong style={{ color: '#6E1414', display: 'block', marginBottom: '4px' }}>
                  {tr(lang, 'वैदिक अंक ज्योतिष व लो शू ग्रिड', 'Numerology & Lo Shu Grid')}
                </strong>
                <div style={{ marginBottom: '6px' }}>
                  <strong>{tr(lang, 'मूलांक:', 'Mulank:')}</strong> {numerology.mulank} |{' '}
                  <strong>{tr(lang, 'भाग्यांक:', 'Bhagyank:')}</strong> {numerology.bhagyank} |{' '}
                  <strong>{tr(lang, 'कुआ:', 'Kua:')}</strong> {numerology.kuaNumber} |{' '}
                  <strong>{tr(lang, 'नामांक:', 'Name:')}</strong> {numerology.chaldeanNameTotal}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', maxWidth: '160px', margin: '0 auto', textAlign: 'center' }}>
                  {LO_SHU_LAYOUT.flat().map((n) => (
                    <div key={n} style={{ border: '1px solid #D4AF37', borderRadius: '4px', padding: '4px', fontWeight: 700, backgroundColor: '#FFF' }}>
                      {numerology.loShuCounts[n] > 0 ? String(n).repeat(numerology.loShuCounts[n]) : '—'}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 6: LAGNESH, RASHI, YOGAS/DOSHAS & DOMAINS 1-4 */}
          <div data-pdf-page="6" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={6}
              subtitle={tr(
                lang,
                'बृहत् पराशर फलादेश — योग, दोष एवं जीवन क्षेत्र (1–4)',
                'BPHS Phaladesh — Yogas, Doshas & Life Domains (1–4)'
              )}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px', fontSize: '9.5px' }}>
              <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: '8px', padding: '8px' }}>
                <strong style={{ color: '#6E1414' }}>{tr(lang, 'लग्नेश फलम्', 'Lagnesh Placement')}</strong>
                <div style={{ fontStyle: 'italic', color: '#78350F', margin: '3px 0' }}>“{phaladesh.lagneshShloka}”</div>
                <div>{tr(lang, phaladesh.lagneshMeaningHi, phaladesh.lagneshMeaningEn)}</div>
              </div>
              <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: '8px', padding: '8px' }}>
                <strong style={{ color: '#6E1414' }}>{tr(lang, 'जन्म राशि स्वरूप', 'Moon Sign Characteristics')}</strong>
                <div style={{ fontStyle: 'italic', color: '#78350F', margin: '3px 0' }}>“{phaladesh.rashiShloka}”</div>
                <div>{tr(lang, phaladesh.rashiMeaningHi, phaladesh.rashiMeaningEn)}</div>
              </div>
            </div>

            <h3 style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, 'प्रमुख राजयोग, धनयोग एवं दोष विश्लेषण', 'Rajyogas, Dhana Yogas & Doshas')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px', marginBottom: '12px', fontSize: '9px' }}>
              {phaladesh.yogas.slice(0, 6).map((yg, idx) => (
                <div
                  key={idx}
                  style={{
                    border: yg.category === 'dosha' ? '1px solid #FCA5A5' : '1px solid #86EFAC',
                    backgroundColor: yg.category === 'dosha' ? '#FEF2F2' : '#ECFDF5',
                    borderRadius: '7px',
                    padding: '6px 8px',
                  }}
                >
                  <div style={{ fontWeight: 700, color: yg.category === 'dosha' ? '#7F1D1D' : '#065F46' }}>
                    {tr(lang, yg.nameHi, yg.nameEn)}
                  </div>
                  <div style={{ marginTop: '2px', color: '#2D241E' }}>{tr(lang, yg.descHi, yg.descEn)}</div>
                </div>
              ))}
            </div>

            <h3 style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, 'व्यक्तिगत जीवन क्षेत्र फलादेश (भाग 1)', 'Personalized Life Domains (Part 1)')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '9.5px' }}>
              {phaladesh.domains.slice(0, 4).map((dom) => (
                <div key={dom.id} style={{ backgroundColor: '#FAF6EE', border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px' }}>
                  <div style={{ fontWeight: 700, color: '#6E1414' }}>{tr(lang, dom.titleHi, dom.titleEn)}</div>
                  <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: '#78350F', margin: '2px 0' }}>“{dom.shloka}”</div>
                  <div style={{ marginBottom: '3px' }}>{tr(lang, dom.predictionHi, dom.predictionEn)}</div>
                  <div style={{ fontSize: '8.5px', color: '#5C4B3B' }}>{tr(lang, dom.reasonHi, dom.reasonEn)}</div>
                </div>
              ))}
            </div>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 7: DOMAINS 5-11 */}
          <div data-pdf-page="7" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={7}
              subtitle={tr(
                lang,
                'बृहत् पराशर फलादेश — जीवन क्षेत्र (5–11)',
                'BPHS Phaladesh — Life Domains (5–11)'
              )}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px', fontSize: '9.5px' }}>
              {phaladesh.domains.slice(4, 11).map((dom) => (
                <div key={dom.id} style={{ backgroundColor: '#FAF6EE', border: '1px solid #D4AF37', borderRadius: '8px', padding: '9px' }}>
                  <div style={{ fontWeight: 700, color: '#6E1414', marginBottom: '2px' }}>
                    {tr(lang, dom.titleHi, dom.titleEn)} ({tr(lang, `भाव ${dom.houseNo}`, `H${dom.houseNo}`)})
                  </div>
                  <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: '#78350F', margin: '2px 0' }}>“{dom.shloka}”</div>
                  <div style={{ marginBottom: '4px', lineHeight: 1.4 }}>{tr(lang, dom.predictionHi, dom.predictionEn)}</div>
                  <div style={{ fontSize: '8.5px', color: '#5C4B3B', backgroundColor: '#FFF', padding: '4px 6px', borderRadius: '4px' }}>
                    {tr(lang, dom.reasonHi, dom.reasonEn)}
                  </div>
                </div>
              ))}
            </div>

            <PageFooter />
            </div>
          </div>

          {/* PAGE 8: GEMSTONES, REMEDIES, LAL KITAB RINS & 40-DAY SADHANA */}
          <div data-pdf-page="8" style={pageBoxStyle}>
            <PageWatermark />
            <div style={pageInnerContentStyle}>
            <PageHeader
              pageNo={8}
              subtitle={tr(
                lang,
                'रत्न विधान, वैदिक उपाय, लाल किताब ऋण एवं 40-दिवसीय साधना',
                'Gemstones, Remedies, Lal Kitab Rins & 40-Day Sadhana'
              )}
            />

            <h3 style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, 'शुभ रत्न सुझाव एवं धारण विधि', 'Gemstone Recommendations')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '8px', fontSize: '9px' }}>
              {phaladesh.gemstones.recommended.map((gem, idx) => (
                <div key={idx} style={{ backgroundColor: '#FAF6EE', border: '1px solid #D4AF37', borderRadius: '7px', padding: '7px' }}>
                  <div style={{ fontWeight: 700, color: '#8B1E1E' }}>{tr(lang, gem.roleHi, gem.roleEn)}</div>
                  <div style={{ fontWeight: 700, fontSize: '10.5px', color: '#6E1414' }}>{tr(lang, gem.gemHi, gem.gemEn)}</div>
                  <div>{gem.weight} • {tr(lang, gem.metalHi, gem.metalEn)}</div>
                  <div>{tr(lang, gem.fingerHi, gem.fingerEn)} • {tr(lang, gem.dayHi, gem.dayEn)}</div>
                  <div style={{ marginTop: '3px', fontWeight: 600, color: '#78350F' }}>{gem.mantra}</div>
                </div>
              ))}
            </div>
            <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '6px', padding: '6px 8px', fontSize: '9px', color: '#7F1D1D', marginBottom: '10px' }}>
              <strong>{tr(lang, 'सावधानी:', 'Caution:')}</strong> {tr(lang, phaladesh.gemstones.cautionHi, phaladesh.gemstones.cautionEn)}
            </div>

            <h3 style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, 'वैदिक शांति उपाय एवं लाल किताब ऋण', 'Vedic Remedies & Lal Kitab Rins')}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px', fontSize: '9px' }}>
              {phaladesh.remedies.map((rem, idx) => (
                <div key={idx} style={{ backgroundColor: '#FFFDF9', border: '1px solid #D4AF37', borderRadius: '7px', padding: '7px' }}>
                  <div style={{ fontWeight: 700, color: '#6E1414' }}>{tr(lang, rem.titleHi, rem.titleEn)}</div>
                  <div style={{ color: '#8B1E1E', fontWeight: 600, margin: '2px 0' }}>{rem.mantra}</div>
                  <div>{tr(lang, rem.charityHi, rem.charityEn)}</div>
                </div>
              ))}
              <div style={{ backgroundColor: '#FFFDF9', border: '1px solid #D4AF37', borderRadius: '7px', padding: '7px' }}>
                <div style={{ fontWeight: 700, color: '#6E1414' }}>{tr(lang, 'लाल किताब कर्म ऋण सारांश', 'Lal Kitab Karmic Rins')}</div>
                {lalKitab.rins.map((rin, idx) => (
                  <div key={idx} style={{ marginTop: '2px' }}>
                    <strong>{tr(lang, rin.nameHi, rin.nameEn)}:</strong> {rin.triggered ? tr(lang, 'सक्रिय', 'Active') : tr(lang, 'प्रभाव नहीं', 'Clear')} — {tr(lang, rin.remedyHi, rin.remedyEn)}
                  </div>
                ))}
              </div>
            </div>

            <h3 style={{ fontSize: '11.5px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
              {tr(lang, phaladesh.sadhana40Days.titleHi, phaladesh.sadhana40Days.titleEn)}
            </h3>
            <div style={{ backgroundColor: '#FAF6EE', border: '1px solid #D4AF37', borderRadius: '8px', padding: '8px', fontSize: '9px', marginBottom: '8px' }}>
              <div><strong>{tr(lang, 'प्रातःकाल:', 'Morning:')}</strong> {tr(lang, phaladesh.sadhana40Days.morningHi, phaladesh.sadhana40Days.morningEn)}</div>
              <div style={{ marginTop: '2px' }}><strong>{tr(lang, 'संध्याकाल:', 'Evening:')}</strong> {tr(lang, phaladesh.sadhana40Days.eveningHi, phaladesh.sadhana40Days.eveningEn)}</div>
              <div style={{ marginTop: '2px' }}><strong>{tr(lang, 'साप्ताहिक:', 'Weekly:')}</strong> {tr(lang, phaladesh.sadhana40Days.weeklyHi, phaladesh.sadhana40Days.weeklyEn)}</div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '4px', fontSize: '9px', textAlign: 'center' }}>
              {Array.from({ length: 40 }, (_, i) => i + 1).map((day) => (
                <div key={day} style={{ border: '1px solid #D4AF37', borderRadius: '4px', padding: '3px', backgroundColor: '#FFFDF9' }}>
                  ☐ {day}
                </div>
              ))}
            </div>

            <PageFooter />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
