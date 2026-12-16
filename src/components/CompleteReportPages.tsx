import React from 'react';
import { BirthDetails, ChartData, ChartStyle, Dignity, Planet } from '../astro/models';
import { dignityOf } from '../astro/ephemeris';
import { Lang, S, nakshatraLordOf, signLordOf } from '../astro/strings';
import { vedicMonthName } from '../astro/panchang';
import { tr, MONTHS_I18N } from '../astro/i18n_ui';
import { divisionalView, lagnaView, moonView, navamsaView } from '../astro/varga';
import { SEVEN_PLANETS, getPlanetCondition } from '../astro/strength';
import { kpChain } from '../astro/kp_bnn_jaimini';
import {
  ComprehensiveReportData,
  MaitriLevel,
} from '../astro/comprehensive_report_engine';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import {
  BcpWheelSvg,
  BhavabalaBarChartSvg,
  KotaChakraSvg,
  KpDomainScoresSvg,
  LoShuGridBox,
  SarvatobhadraGridSvg,
  SavBarChartSvg,
  ShadbalaBarChartSvg,
} from './CompleteReportDiagrams';

export interface CompletePageSpec {
  id: string;
  chapterKey: string;
  chapterTitleHi: string;
  chapterTitleEn: string;
  render: (pageNo: number, totalPages: number) => React.ReactNode;
}

export interface CompleteReportContext {
  data: ComprehensiveReportData;
  chart: ChartData;
  details: BirthDetails;
  lang: Lang;
  chartStyle: ChartStyle;
  dateStr: string;
  timeStr: string;
  formatDeg: (d: number) => string;
  formatDate: (d: Date) => string;
  formatTime: (d: Date) => string;
}

const pageFrameStyle: React.CSSProperties = {
  width: '794px',
  minHeight: '1122px',
  height: '1122px',
  padding: '22px 26px',
  backgroundColor: '#FFFFFF',
  color: '#2D241E',
  fontFamily: "'Noto Sans Devanagari', 'Poppins', sans-serif",
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  position: 'relative',
  overflow: 'hidden',
};

const innerBorderStyle: React.CSSProperties = {
  border: '1.5px solid #D4AF37',
  borderRadius: '10px',
  padding: '14px 18px',
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: '#FFFFFF',
  boxSizing: 'border-box',
  position: 'relative',
  overflow: 'hidden',
};

const pdfWatermarkLayerStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'none',
  zIndex: 0,
};

const tblStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '9.5px',
  border: '1px solid #D4AF37',
};

const thStyle: React.CSSProperties = {
  padding: '5px 6px',
  backgroundColor: '#F3E9D2',
  color: '#6E1414',
  fontWeight: 700,
  borderBottom: '1px solid #D4AF37',
  textAlign: 'left',
};

const tdStyle: React.CSSProperties = {
  padding: '4.5px 6px',
  borderTop: '1px solid #EFE6D5',
  verticalAlign: 'top',
};

const cardStyle: React.CSSProperties = {
  backgroundColor: '#FAF6EE',
  border: '1px solid #D4AF37',
  borderRadius: '8px',
  padding: '9px 11px',
};

const sectionHeadingStyle: React.CSSProperties = {
  fontSize: '12.5px',
  fontWeight: 700,
  color: '#6E1414',
  borderBottom: '1.5px solid #D4AF37',
  paddingBottom: '4px',
  marginBottom: '9px',
};

function maitriText(m: MaitriLevel, lang: Lang): string {
  const map: Record<MaitriLevel, { hi: string; en: string }> = {
    adhimitra: { hi: 'अधिमित्र', en: 'Best Friend' },
    mitra: { hi: 'मित्र', en: 'Friend' },
    sama: { hi: 'सम', en: 'Neutral' },
    shatru: { hi: 'शत्रु', en: 'Enemy' },
    adhishatru: { hi: 'अधिशत्रु', en: 'Bitter Enemy' },
  };
  return tr(lang, map[m].hi, map[m].en);
}

export function buildCompleteReportPages(ctx: CompleteReportContext): CompletePageSpec[] {
  const { data, chart, details, lang, chartStyle, dateStr, timeStr, formatDeg, formatDate, formatTime } = ctx;
  const ChartComp =
    chartStyle === 'north' ? NorthChart : chartStyle === 'east' ? EastChart : SouthChart;
  const placeName = `${(details.place as any)[lang] ?? details.place.en}, ${details.place.country}`;
  const astrologerTag = tr(
    lang,
    'आचार्य सम्पूर्णानन्द शास्त्री | संपर्क: +91 7275547797',
    'Acharya Sampoornanand Shastri | Contact: +91 7275547797'
  );
  const genTs = `${data.generatedAt.toLocaleDateString()} • ${data.generatedAt.toTimeString().slice(0, 5)}`;

  const renderPage = (
    pageNo: number,
    totalPages: number,
    subtitleHi: string,
    subtitleEn: string,
    body: React.ReactNode
  ) => (
    <div data-pdf-page={String(pageNo)} style={pageFrameStyle}>
      <div style={innerBorderStyle}>
        <div aria-hidden="true" style={pdfWatermarkLayerStyle}>
          <img
            src="./assets/images/logo.png"
            alt=""
            style={{ width: '420px', height: '420px', objectFit: 'contain', opacity: 0.08 }}
          />
        </div>
        {/* Header */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '2px solid #D4AF37',
            paddingBottom: '8px',
            marginBottom: '11px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <img
              src="./assets/images/logo.png"
              alt="Logo"
              style={{ width: '36px', height: '36px', objectFit: 'contain' }}
            />
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#6E1414' }}>
                {S.t('app_title', lang)}
              </div>
              <div style={{ fontSize: '10px', fontWeight: 600, color: '#8B1E1E' }}>
                {tr(lang, subtitleHi, subtitleEn)}
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#6E1414' }}>
              {astrologerTag}
            </div>
            <div style={{ fontSize: '9.5px', color: '#5C4B3B', marginTop: '2px' }}>
              {details.name} • {tr(lang, `पृष्ठ ${pageNo} / ${totalPages}`, `Page ${pageNo} of ${totalPages}`)}
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {body}
        </div>

        {/* Footer */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            marginTop: 'auto',
            paddingTop: '7px',
            borderTop: '1px solid #D4AF37',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '8.5px',
            color: '#6B5B4E',
          }}
        >
          <span>{S.t('app_title', lang)} • {astrologerTag}</span>
          <span>
            {tr(lang, 'निर्मित:', 'Generated:')} {genTs} • {tr(lang, `पृष्ठ ${pageNo}/${totalPages}`, `P.${pageNo}/${totalPages}`)}
          </span>
        </div>
      </div>
    </div>
  );

  const pages: CompletePageSpec[] = [];
  const pushPage = (
    id: string,
    chapterKey: string,
    subtitleHi: string,
    subtitleEn: string,
    renderBody: (pageNo: number, totalPages: number) => React.ReactNode
  ) => {
    pages.push({
      id,
      chapterKey,
      chapterTitleHi: subtitleHi,
      chapterTitleEn: subtitleEn,
      render: (pageNo, totalPages) =>
        renderPage(pageNo, totalPages, subtitleHi, subtitleEn, renderBody(pageNo, totalPages)),
    });
  };

  /* =========================================================
     CHAPTER 1: COVER, PANCHANG, AVAKAHADA, CORE CHARTS, YOGAS (6 PAGES)
     ========================================================= */

  // Page 1: Ornate Vedic Cover Page (custom full-frame cover)
  pages.push({
    id: 'cover',
    chapterKey: 'core',
    chapterTitleHi: 'मुखपृष्ठ एवं जन्म कुंडली परिचय',
    chapterTitleEn: 'Cover & Birth Chart Overview',
    render: (pageNo, totalPages) => (
      <div data-pdf-page={String(pageNo)} style={pageFrameStyle}>
        <div
          style={{
            border: '3px solid #D4AF37',
            borderRadius: '14px',
            padding: '24px 28px',
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#FFFDF9',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div aria-hidden="true" style={pdfWatermarkLayerStyle}>
            <img
              src="./assets/images/logo.png"
              alt=""
              style={{ width: '440px', height: '440px', objectFit: 'contain', opacity: 0.075 }}
            />
          </div>
          <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#8B1E1E', letterSpacing: '1px' }}>
              ॥ श्री गणेशाय नमः ॥ श्री सरस्वत्यै नमः ॥
            </div>
            <img
              src="./assets/images/logo.png"
              alt="Logo"
              style={{ width: '92px', height: '92px', objectFit: 'contain', margin: '12px auto 6px' }}
            />
            <h1 style={{ fontSize: '25px', fontWeight: 700, color: '#6E1414', margin: '4px 0' }}>
              {S.t('app_title', lang)}
            </h1>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#8B1E1E' }}>
              {astrologerTag}
            </div>
            <div style={{ fontSize: '10.5px', color: '#5C4B3B', marginTop: '4px' }}>
              {S.t('app_subtitle', lang)}
            </div>
          </div>

          {/* Sacred Geometric Mandala SVG */}
          <div style={{ margin: '10px auto' }}>
            <svg viewBox="0 0 240 240" style={{ width: '215px', height: '215px', display: 'block', margin: '0 auto' }}>
              <circle cx="120" cy="120" r="110" fill="#FAF6EE" stroke="#D4AF37" strokeWidth="2.5" />
              <circle cx="120" cy="120" r="92" fill="none" stroke="#8B1E1E" strokeWidth="1.2" strokeDasharray="4 3" />
              <circle cx="120" cy="120" r="68" fill="#FFFDF9" stroke="#D4AF37" strokeWidth="1.8" />
              {Array.from({ length: 12 }, (_, i) => {
                const ang = (i * 30 * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={120 + 68 * Math.cos(ang)}
                    y1={120 + 68 * Math.sin(ang)}
                    x2={120 + 110 * Math.cos(ang)}
                    y2={120 + 110 * Math.sin(ang)}
                    stroke="#D4AF37"
                    strokeWidth="1"
                  />
                );
              })}
              <polygon points="120,56 175,150 65,150" fill="none" stroke="#8B1E1E" strokeWidth="1.6" />
              <polygon points="120,184 175,90 65,90" fill="none" stroke="#8B1E1E" strokeWidth="1.6" />
              <circle cx="120" cy="120" r="24" fill="#6E1414" />
              <text x="120" y="127" textAnchor="middle" fill="#F5D076" fontSize="20" fontWeight="bold">
                ॐ
              </text>
            </svg>
          </div>

          {/* Native Dossier Banner */}
          <div style={{ backgroundColor: '#FAF6EE', border: '1.5px solid #D4AF37', borderRadius: '12px', padding: '16px 18px' }}>
            <div style={{ display: 'inline-block', backgroundColor: '#6E1414', color: '#F5D076', padding: '4px 14px', borderRadius: '99px', fontSize: '10.5px', fontWeight: 700, marginBottom: '8px' }}>
              {tr(
                lang,
                `सम्पूर्ण जन्म कुंडली एवं बृहत् फलादेश ग्रंथ (${totalPages} पृष्ठ)`,
                `Complete Vedic, KP & Phaladesh Dossier (${totalPages} Pages)`
              )}
            </div>
            <h2 style={{ fontSize: '23px', fontWeight: 700, color: '#6E1414', margin: '4px 0' }}>
              {details.name}
            </h2>
            <div style={{ fontSize: '11.5px', color: '#4A3B32', marginBottom: '12px' }}>
              {dateStr} • {timeStr} (UTC{chart.offsetHours >= 0 ? `+${chart.offsetHours}` : chart.offsetHours}) • {placeName}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'left', fontSize: '10px' }}>
              <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9px' }}>{S.t('asc', lang)}</span>
                <strong style={{ color: '#6E1414' }}>{S.sign(chart.lagnaSign, lang)} ({formatDeg(chart.lagnaLon % 30)})</strong>
              </div>
              <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9px' }}>{S.t('moon_sign', lang)}</span>
                <strong style={{ color: '#6E1414' }}>{S.sign(chart.planets[Planet.moon].sign, lang)}</strong>
              </div>
              <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9px' }}>{S.t('nakshatra', lang)}</span>
                <strong style={{ color: '#6E1414' }}>
                  {S.nakshatra(chart.planets[Planet.moon].nakshatra, lang)} ({chart.planets[Planet.moon].pada})
                </strong>
              </div>
              <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #E5D8BF' }}>
                <span style={{ color: '#6B5B4E', display: 'block', fontSize: '9px' }}>{S.t('lahiri', lang)}</span>
                <strong style={{ color: '#6E1414' }}>{chart.ayanamsaValue.toFixed(4)}°</strong>
              </div>
            </div>
          </div>

          <div style={{ fontSize: '9.5px', color: '#5C4B3B', lineHeight: 1.5, borderTop: '1px solid #D4AF37', paddingTop: '8px' }}>
            <div>{S.t('disclaimer', lang)}</div>
            <div style={{ fontWeight: 700, color: '#6E1414', marginTop: '4px' }}>
              {S.t('app_title', lang)} • {astrologerTag} • {tr(lang, `पृष्ठ ${pageNo} / ${totalPages}`, `Page ${pageNo} of ${totalPages}`)}
            </div>
          </div>
          </div>
        </div>
      </div>
    ),
  });

  // Page 2: Birth Panchang & Avakahada Chakra
  pushPage('panchang-avakahada', 'core', 'जन्म पंचांग, मुहूर्त एवं अवकहड़ा चक्र', 'Birth Panchang, Muhurta & Avakahada Chakra', () => {
    const bp = data.birthPanchang;
    const avk = data.avakahada;
    return (
      <>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '1. जन्मकालीन पंचांग एवं मुहूर्त सारणी', '1. Birth Panchang & Muhurta Details')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          <table style={tblStyle}>
            <tbody>
              <tr><th style={thStyle}>{S.t('tithi', lang)}</th><td style={tdStyle}>{S.tithi(bp.tithi, lang)} ({bp.tithiPercentLeft.toFixed(1)}%)</td></tr>
              <tr><th style={thStyle}>{S.t('vara', lang)}</th><td style={tdStyle}>{S.vara(bp.vara, lang)}</td></tr>
              <tr><th style={thStyle}>{S.t('nakshatra', lang)}</th><td style={tdStyle}>{S.nakshatra(bp.nakshatra, lang)} ({tr(lang, `चरण ${bp.nakshatraPada}`, `Pada ${bp.nakshatraPada}`)})</td></tr>
              <tr><th style={thStyle}>{S.t('yoga', lang)}</th><td style={tdStyle}>{S.yoga(bp.yoga, lang)}</td></tr>
              <tr><th style={thStyle}>{S.t('karana', lang)}</th><td style={tdStyle}>{S.karana(bp.karana, lang)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'वैदिक मास व संवत्', 'Vedic Month & Samvat')}</th><td style={tdStyle}>{vedicMonthName(bp.vedicMonthIndex, lang)} • V.S. {bp.vikramSamvat} / Shaka {bp.shakaSamvat}</td></tr>
            </tbody>
          </table>
          <table style={tblStyle}>
            <tbody>
              <tr><th style={thStyle}>{S.t('sunrise', lang)}</th><td style={tdStyle}>{formatTime(bp.sunrise)}</td></tr>
              <tr><th style={thStyle}>{S.t('sunset', lang)}</th><td style={tdStyle}>{formatTime(bp.sunset)}</td></tr>
              <tr><th style={thStyle}>{S.t('rahu_kaal', lang)}</th><td style={tdStyle}>{formatTime(bp.rahuStart)} – {formatTime(bp.rahuEnd)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'यमगंड काल', 'Yamaganda Kaal')}</th><td style={tdStyle}>{formatTime(bp.yamagandaStart)} – {formatTime(bp.yamagandaEnd)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'गुलिक काल', 'Gulika Kaal')}</th><td style={tdStyle}>{formatTime(bp.gulikaStart)} – {formatTime(bp.gulikaEnd)}</td></tr>
              <tr><th style={thStyle}>{S.t('abhijit', lang)}</th><td style={tdStyle}>{formatTime(bp.abhijitStart)} – {formatTime(bp.abhijitEnd)}</td></tr>
            </tbody>
          </table>
        </div>

        <h3 style={sectionHeadingStyle}>
          {tr(lang, '2. अवकहड़ा चक्र एवं घातक विचार (Avakahada & Ghatak Chakra)', '2. Avakahada Chakra & Ghatak Considerations')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <table style={tblStyle}>
            <tbody>
              <tr><th style={thStyle}>{tr(lang, 'जन्म लग्न / लग्नेश', 'Ascendant / Lord')}</th><td style={tdStyle}>{S.sign(chart.lagnaSign, lang)} ({S.planet(signLordOf(chart.lagnaSign), lang)})</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'जन्म राशि / राशीश', 'Moon Sign / Lord')}</th><td style={tdStyle}>{S.sign(chart.planets.moon.sign, lang)} ({S.planet(avk.rashiLord, lang)})</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'नक्षत्र / नक्षत्र स्वामी', 'Nakshatra / Star Lord')}</th><td style={tdStyle}>{S.nakshatra(chart.planets.moon.nakshatra, lang)} ({S.planet(nakshatraLordOf(chart.planets.moon.nakshatra), lang)})</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'नामाक्षर (पाया अक्षर)', 'Nakshatra Syllable')}</th><td style={tdStyle}>{avk.nakshatraAlphabet}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'वर्ण', 'Varna')}</th><td style={tdStyle}>{tr(lang, avk.varnaHi, avk.varnaEn)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'वश्य', 'Vashya')}</th><td style={tdStyle}>{tr(lang, avk.vashyaHi, avk.vashyaEn)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'योनि', 'Yoni')}</th><td style={tdStyle}>{tr(lang, avk.yoniHi, avk.yoniEn)}</td></tr>
            </tbody>
          </table>
          <table style={tblStyle}>
            <tbody>
              <tr><th style={thStyle}>{tr(lang, 'गण', 'Gana')}</th><td style={tdStyle}>{tr(lang, avk.ganaHi, avk.ganaEn)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'नाड़ी', 'Nadi')}</th><td style={tdStyle}>{tr(lang, avk.nadiHi, avk.nadiEn)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'तत्व', 'Element (Tatva)')}</th><td style={tdStyle}>{tr(lang, avk.tatvaHi, avk.tatvaEn)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'पाया (पाद)', 'Paya (Foot)')}</th><td style={tdStyle}>{tr(lang, avk.payaHi, avk.payaEn)}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'हंसक / युंजा', 'Hansak / Yunja')}</th><td style={tdStyle}>{lang === 'hi' ? `${avk.hansakHi} • ${avk.yunjaHi}` : `${avk.hansakEn} • ${avk.yunjaEn}`}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'घातक राशि', 'Ghatak Sign')}</th><td style={tdStyle}>{lang === 'hi' ? avk.ghatakSignHi : avk.ghatakSignEn}</td></tr>
              <tr><th style={thStyle}>{tr(lang, 'घातक वार', 'Ghatak Day')}</th><td style={tdStyle}>{lang === 'hi' ? avk.ghatakDayHi : avk.ghatakDayEn}</td></tr>
            </tbody>
          </table>
        </div>

        <div style={cardStyle}>
          <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
            {tr(lang, 'जन्म संक्षिप्त निर्देश:', 'Birth Synthesis Note:')}
          </strong>
          <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '4px 0 0' }}>
            {lang === 'hi'
              ? `जातक का जन्म ${S.vara(bp.vara, lang)} को ${S.tithi(bp.tithi, lang)} एवं ${S.nakshatra(bp.nakshatra, lang)} नक्षत्र (चरण ${bp.nakshatraPada}) में हुआ। चंद्र राशि ${S.sign(chart.planets.moon.sign, lang)} के अनुसार नामाक्षर "${avk.nakshatraAlphabet}", ${avk.ganaHi} तथा ${avk.nadiHi} है। शुभ कार्यों के लिए ${avk.ghatakDayHi} एवं ${avk.ghatakSignHi} चंद्र गोचर के समय विशेष सावधानी रखनी चाहिए।`
              : `${S.vara(bp.vara, lang)} · ${S.tithi(bp.tithi, lang)} · ${S.nakshatra(bp.nakshatra, lang)} (${tr(lang, `चरण ${bp.nakshatraPada}`, `Pada ${bp.nakshatraPada}`)}) · ${S.sign(chart.planets.moon.sign, lang)} · "${avk.nakshatraAlphabet}" · ${tr(lang, avk.ganaHi, avk.ganaEn)} · ${tr(lang, avk.nadiHi, avk.nadiEn)}.`}
          </p>
        </div>
      </>
    );
  });

  // Page 3: Sidereal Planetary Positions & Bhava Chalit Cusps
  pushPage('degrees-cusps', 'core', 'निरयण ग्रह स्पष्ट, अवस्था एवं भाव चलित संधि', 'Sidereal Planetary Positions & Bhava Chalit Cusps', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, '1. निरयण (लाहिरी) ग्रह स्पष्ट एवं अवस्था सारणी', '1. Sidereal Planetary Longitudes, KP & Avasthas')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '9px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{S.t('sign', lang)}</th>
            <th style={thStyle}>{S.t('degree', lang)}</th>
            <th style={thStyle}>{S.t('nakshatra', lang)}</th>
            <th style={thStyle}>{tr(lang, 'नक्षत्र स्वामी', 'Star Lord')}</th>
            <th style={thStyle}>{tr(lang, 'KP उप-स्वामी', 'Sub Lord')}</th>
            <th style={thStyle}>{S.t('house', lang)}</th>
            <th style={thStyle}>{tr(lang, 'अवस्था व बल', 'Avastha & Dignity')}</th>
          </tr>
        </thead>
        <tbody>
          <tr style={{ backgroundColor: '#FFFBEB', fontWeight: 700 }}>
            <td style={tdStyle}>{S.t('asc', lang)}</td>
            <td style={tdStyle}>{S.sign(chart.lagnaSign, lang)}</td>
            <td style={tdStyle}>{formatDeg(chart.lagnaLon % 30)}</td>
            <td style={tdStyle}>{S.nakshatra(Math.floor(chart.lagnaLon / (360 / 27)) % 27, lang)}</td>
            <td style={tdStyle}>{S.planet(kpChain(chart.lagnaLon).starLord, lang)}</td>
            <td style={tdStyle}>{S.planet(kpChain(chart.lagnaLon).subLord, lang)}</td>
            <td style={tdStyle}>1</td>
            <td style={tdStyle}>—</td>
          </tr>
          {Object.values(Planet).map((p) => {
            const pos = chart.planets[p];
            const dig = dignityOf(p, pos.sign);
            const cond = getPlanetCondition(chart, p);
            const ch = kpChain(pos.lon);
            return (
              <tr key={p}>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>
                  {S.planet(p, lang)} {pos.retro ? (lang === 'hi' ? '(व)' : '(R)') : ''} {cond.combust ? (lang === 'hi' ? '[अ]' : '[C]') : ''}
                </td>
                <td style={tdStyle}>{S.sign(pos.sign, lang)}</td>
                <td style={tdStyle}>{formatDeg(pos.degInSign)}</td>
                <td style={tdStyle}>{S.nakshatra(pos.nakshatra, lang)} ({pos.pada})</td>
                <td style={tdStyle}>{S.planet(ch.starLord, lang)}</td>
                <td style={tdStyle}>{S.planet(ch.subLord, lang)}</td>
                <td style={{ ...tdStyle, fontWeight: 700 }}>{chart.houseOf(p)}</td>
                <td style={tdStyle}>{S.dignity(dig, lang)} • {tr(lang, cond.baladiHi, cond.baladiEn)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '8px' }}>
        {tr(lang, '2. भाव चलित मध्य एवं संधि विवरण (Bhava Chalit)', '2. Bhava Chalit Midpoints & House Boundaries')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '9px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('house', lang)}</th>
            <th style={thStyle}>{tr(lang, 'भाव आरंभ (संधि)', 'Start Cusp')}</th>
            <th style={thStyle}>{tr(lang, 'भाव मध्य (स्फुट)', 'Midpoint')}</th>
            <th style={thStyle}>{S.t('sign', lang)}</th>
            <th style={thStyle}>{tr(lang, 'भाव स्वामी', 'House Lord')}</th>
            <th style={thStyle}>{tr(lang, 'चलित स्थित ग्रह', 'Chalit Occupants')}</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 12 }, (_, idx) => {
            const house = idx + 1;
            const mid = (((chart.lagnaLon + idx * 30) % 360) + 360) % 360;
            const start = (((mid - 15) % 360) + 360) % 360;
            const sign = Math.floor(mid / 30) + 1;
            const occ = Object.entries(data.chalit.bhavaOf)
              .filter(([_, hh]) => hh === house)
              .map(([pl]) => S.planetShort(pl as Planet, lang))
              .join(', ');
            return (
              <tr key={house}>
                <td style={{ ...tdStyle, fontWeight: 700 }}>{house}</td>
                <td style={tdStyle}>{S.sign(Math.floor(start / 30) + 1, lang)} {formatDeg(start % 30)}</td>
                <td style={tdStyle}>{S.sign(sign, lang)} {formatDeg(mid % 30)}</td>
                <td style={tdStyle}>{S.sign(sign, lang)}</td>
                <td style={tdStyle}>{S.planet(signLordOf(sign), lang)}</td>
                <td style={tdStyle}>{occ || '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  ));

  // Page 4: 4 Core Charts + 8 Special Lagnas
  pushPage('core-charts', 'core', 'प्रमुख चार कुंडली चक्र एवं अष्ट विशेष लग्न', 'Four Core Charts & Eight Special Lagnas', () => (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px', backgroundColor: '#FFFDF9' }}>
          <ChartComp view={lagnaView(chart)} lang={lang} title={S.t('chart_lagna', lang)} compact />
        </div>
        <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px', backgroundColor: '#FFFDF9' }}>
          <ChartComp view={data.chalit.view} lang={lang} title={S.t('bhava_chart', lang)} compact />
        </div>
        <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px', backgroundColor: '#FFFDF9' }}>
          <ChartComp view={moonView(chart)} lang={lang} title={S.t('chart_moon', lang)} centerBadge={S.t('moon_short', lang)} compact />
        </div>
        <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px', backgroundColor: '#FFFDF9' }}>
          <ChartComp view={navamsaView(chart)} lang={lang} title={S.t('chart_navamsa', lang)} compact />
        </div>
      </div>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '4px' }}>
        {tr(lang, 'अष्ट विशेष लग्न एवं भृगु बिन्दु (Special Lagnas)', 'Eight Classical Special Lagnas & Bhrigu Bindu')}
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', fontSize: '8.5px' }}>
        {data.specialLagnas.map((sl) => (
          <div key={sl.id} style={{ ...cardStyle, padding: '6px 7px' }}>
            <div style={{ fontWeight: 700, color: '#6E1414' }}>{tr(lang, sl.nameHi, sl.nameEn)}</div>
            <div style={{ fontWeight: 600, color: '#8B1E1E', margin: '2px 0' }}>
              {S.sign(sl.sign, lang)} {formatDeg(sl.degInSign)} ({tr(lang, `भा.${sl.house}`, `H${sl.house}`)})
            </div>
            <div style={{ color: '#4A3B32', lineHeight: 1.3 }}>{lang === 'hi' ? sl.descHi : sl.descEn}</div>
          </div>
        ))}
      </div>
    </>
  ));

  // Page 5: Panchadha Maitri & Planetary Aspects
  pushPage('maitri-aspects', 'core', 'पञ्चधा मैत्री चक्र एवं पारस्परिक ग्रह दृष्टि', 'Panchadha Maitri & Planetary Aspects', () => {
    const allP = Object.values(Planet);
    return (
      <>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '1. पञ्चधा मैत्री सारणी (नैसर्गिक + तात्कालिक मैत्री)', '1. Five-Fold Planetary Friendship (Panchadha Maitri)')}
        </h3>
        <table style={{ ...tblStyle, fontSize: '8.5px', textAlign: 'center' }}>
          <thead>
            <tr>
              <th style={thStyle}>{S.t('planet', lang)}</th>
              {allP.map((p) => (
                <th key={p} style={{ ...thStyle, textAlign: 'center' }}>{S.planetShort(p, lang)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.maitriRows.map((row) => (
              <tr key={row.planet}>
                <td style={{ ...tdStyle, textAlign: 'left', fontWeight: 700, color: '#6E1414' }}>
                  {S.planet(row.planet, lang)}
                </td>
                {allP.map((q) => (
                  <td
                    key={q}
                    style={{
                      ...tdStyle,
                      backgroundColor:
                        row.planet === q
                          ? '#F3E9D2'
                          : row.relations[q] === 'adhimitra' || row.relations[q] === 'mitra'
                          ? '#ECFDF5'
                          : row.relations[q] === 'adhishatru' || row.relations[q] === 'shatru'
                          ? '#FEF2F2'
                          : '#FFFFFF',
                    }}
                  >
                    {row.planet === q ? '—' : maitriText(row.relations[q], lang)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <h3 style={{ ...sectionHeadingStyle, marginTop: '8px' }}>
          {tr(lang, '2. पराशरी ग्रह दृष्टि एवं संबंध विश्लेषण', '2. Parashari Planetary Aspects & Conjunct Influences')}
        </h3>
        <table style={{ ...tblStyle, fontSize: '9px' }}>
          <thead>
            <tr>
              <th style={thStyle}>{S.t('planet', lang)}</th>
              <th style={thStyle}>{tr(lang, 'स्थित भाव', 'House')}</th>
              <th style={thStyle}>{tr(lang, 'दृष्टि भाव (पूर्ण दृष्टि)', 'Houses Aspected')}</th>
              <th style={thStyle}>{tr(lang, 'इस ग्रह पर प्रभाव डालने वाले ग्रह', 'Influenced By (Conjunct/Aspect)')}</th>
            </tr>
          </thead>
          <tbody>
            {data.maitriRows.map((row) => (
              <tr key={row.planet}>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(row.planet, lang)}</td>
                <td style={tdStyle}>{chart.houseOf(row.planet)}</td>
                <td style={tdStyle}>{row.aspectsHouses.map((h) => tr(lang, `भाव ${h}`, `H${h}`)).join(', ')}</td>
                <td style={tdStyle}>
                  {row.aspectingPlanets.length
                    ? row.aspectingPlanets.map((p) => S.planet(p, lang)).join(', ')
                    : tr(lang, 'कोई नहीं', 'None')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    );
  });

  // Page 6: Yogas & Doshas
  pushPage('yogas-doshas', 'core', 'प्रमुख राजयोग, धनयोग एवं दोष विश्लेषण', 'Classical Rajyogas, Dhana Yogas & Doshas', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'जन्म कुंडली में निर्मित विशिष्ट योग एवं दोष', 'Calculated Vedic Yogas & Dosha Evaluations')}
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '8px' }}>
        {data.phaladesh.yogas.map((yg, idx) => (
          <div
            key={idx}
            style={{
              border: yg.category === 'dosha' ? '1.5px solid #FCA5A5' : '1.5px solid #86EFAC',
              backgroundColor: yg.category === 'dosha' ? '#FEF2F2' : '#ECFDF5',
              borderRadius: '8px',
              padding: '9px 12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: '11px', color: yg.category === 'dosha' ? '#7F1D1D' : '#065F46' }}>
                {idx + 1}. {tr(lang, yg.nameHi, yg.nameEn)}
              </strong>
              <span style={{ fontSize: '9px', fontWeight: 700, color: '#5C4B3B' }}>
                {yg.category === 'rajyoga'
                  ? tr(lang, 'राजयोग', 'Rajyoga')
                  : yg.category === 'dhana'
                  ? tr(lang, 'धनयोग', 'Dhana Yoga')
                  : yg.category === 'dosha'
                  ? tr(lang, 'दोष विचार', 'Dosha Check')
                  : tr(lang, 'विशिष्ट योग', 'Special Yoga')}
              </span>
            </div>
            <div style={{ fontStyle: 'italic', fontSize: '9px', color: '#78350F', margin: '3px 0' }}>
              “{yg.shloka}”
            </div>
            <div style={{ fontSize: '9.5px', lineHeight: 1.45, color: '#2D241E' }}>
              {lang === 'hi' ? yg.descHi : yg.descEn}
            </div>
          </div>
        ))}
      </div>
    </>
  ));

  /* =========================================================
     CHAPTER 2: SHODASHVARGA CHARTS D1-D60 (8 PAGES)
     ========================================================= */

  // Page 7: Shodashvarga Sign Table
  pushPage('shodashvarga-table', 'varga', 'षोडशवर्ग एवं अष्टदश वर्ग राशि तालिका (D1–D60)', 'Shodashvarga & 18 Divisional Sign Table', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'समस्त वर्ग कुंडली राशि तालिका (D1 से D60)', 'Divisional Sign Positions Across D1–D60')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '8px', textAlign: 'center' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            {data.divisionalCharts.slice(0, 12).map((dc) => (
              <th key={dc.div} style={{ ...thStyle, textAlign: 'center' }}>D{dc.div}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.shodaRows.map((row) => (
            <tr key={row.key}>
              <td style={{ ...tdStyle, textAlign: 'left', fontWeight: 700, color: '#6E1414' }}>
                {row.key !== 'lagna' ? S.planet(row.key, lang) : S.t('asc', lang)}
              </td>
              {data.divisionalCharts.slice(0, 12).map((dc) => (
                <td key={dc.id} style={tdStyle}>
                  {S.sign(row.signs[dc.id], lang).slice(0, 4)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '10px' }}>
        {tr(lang, 'उच्चतर सूक्ष्म वर्ग तालिका (D27 से D60) एवं वर्गोत्तम स्थिति', 'Higher Harmonic Vargas (D27–D60) & Vargottama Check')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '8.5px', textAlign: 'center' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            {data.divisionalCharts.slice(12).map((dc) => (
              <th key={dc.id} style={{ ...thStyle, textAlign: 'center' }}>{dc.id}</th>
            ))}
            <th style={thStyle}>{tr(lang, 'वर्गोत्तम (D1=D9)', 'Vargottama')}</th>
          </tr>
        </thead>
        <tbody>
          {data.shodaRows.map((row) => {
            const isVargottama = row.signs['D1'] === row.signs['D9'];
            return (
              <tr key={row.key}>
                <td style={{ ...tdStyle, textAlign: 'left', fontWeight: 700, color: '#6E1414' }}>
                  {row.key !== 'lagna' ? S.planet(row.key, lang) : S.t('asc', lang)}
                </td>
                {data.divisionalCharts.slice(12).map((dc) => (
                  <td key={dc.id} style={tdStyle}>{S.sign(row.signs[dc.id], lang)}</td>
                ))}
                <td style={{ ...tdStyle, fontWeight: 700, color: isVargottama ? '#059669' : '#6B5B4E' }}>
                  {isVargottama ? tr(lang, 'हाँ ✓', 'Yes ✓') : '—'}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  ));

  // Pages 8–13: All 18 Divisional Charts (3 charts per page)
  const vargaDescriptions: Record<number, { hi: string; en: string }> = {
    1: { hi: 'संपूर्ण व्यक्तित्व, स्वास्थ्य एवं जीवन की आधारशिला।', en: 'Physical body, overall destiny, and core life foundation.' },
    2: { hi: 'धन-संपत्ति, परिवार व आर्थिक संचय क्षमता।', en: 'Wealth accumulation, resources, and financial prosperity.' },
    3: { hi: 'पराक्रम, साहस, भाई-बहन व स्व-उद्यम।', en: 'Courage, siblings, enterprise, and personal initiative.' },
    4: { hi: 'भूमि, भवन, वाहन, अचल संपत्ति व भाग्य सुख।', en: 'Home, real estate, vehicles, and fixed assets.' },
    6: { hi: 'स्वास्थ्य प्रतिरोध, रोग, ऋण व सेवा संघर्ष।', en: 'Health resilience, immunity, debts, and competitive victory.' },
    7: { hi: 'संतान सुख, सृजनशीलता व वंश वृद्धि।', en: 'Children, creative legacy, and progeny happiness.' },
    8: { hi: 'आयु, आकस्मिक घटनाएं व गूढ़ शोध।', en: 'Longevity, deep research, and sudden transformation.' },
    9: { hi: 'विवाह, जीवनसाथी, धर्म व ग्रहों का वास्तविक बल।', en: 'Marriage, spouse, dharma, and true inner planetary strength.' },
    10: { hi: 'करियर, पदोन्नति, शासन व कर्मयोग की पराकाष्ठा।', en: 'Career peak, public authority, and professional achievements.' },
    12: { hi: 'माता-पिता का सुख, कुल परंपरा व पूर्वजों का आशीर्वाद।', en: 'Parents, ancestral lineage, and hereditary blessings.' },
    16: { hi: 'वाहन, मानसिक सुख-शांति व भौतिक वैभव।', en: 'Vehicles, luxury comforts, and emotional contentment.' },
    20: { hi: 'आध्यात्मिक साधना, मंत्र, भक्ति व दैवीय कृपा।', en: 'Spiritual evolution, devotion, and meditative depth.' },
    24: { hi: 'उच्च शिक्षा, विद्या, शोध व बौद्धिक सिद्धि।', en: 'Higher academics, formal degrees, and scholarly mastery.' },
    27: { hi: 'शारीरिक शक्ति, सहनशीलता व बल-वीर्य।', en: 'Physical stamina, vigor, and core vitality.' },
    30: { hi: 'संकट परिहार, दोष निवारण व सूक्ष्म परीक्षा।', en: 'Mitigation of misfortunes, character testing, and resilience.' },
    40: { hi: 'मातृ पक्ष से शुभ-अशुभ फल व मानसिक संस्कार।', en: 'Maternal lineage blessings and subtle karmic tendencies.' },
    45: { hi: 'पितृ पक्ष से शुभ फल, आचरण व नैतिक चरित्र।', en: 'Paternal blessings, ethics, and overall moral fortune.' },
    50: { hi: 'सूक्ष्म काल व दैहिक-दैविक संयोग।', en: 'Micro-harmonic spiritual and destiny alignment.' },
    60: { hi: 'पूर्व जन्म कर्म व सूक्ष्मतम परिणाम (षष्ट्यंश)।', en: 'Subtle past-life karmic blueprint and root destiny.' },
  };

  for (let i = 0; i < data.divisionalCharts.length; i += 3) {
    const slice = data.divisionalCharts.slice(i, i + 3);
    pushPage(
      `varga-charts-${i}`,
      'varga',
      `षोडशवर्ग कुंडली चक्र (${slice.map((s) => `D${s.div}`).join(', ')})`,
      `Divisional Charts (${slice.map((s) => `D${s.div}`).join(', ')})`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {slice.map((dc) => {
            const dv = divisionalView(chart, dc.calc);
            const desc = vargaDescriptions[dc.div] ?? { hi: dc.nameHi, en: dc.nameEn };
            return (
              <div
                key={dc.div}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '220px 1fr',
                  gap: '12px',
                  border: '1px solid #D4AF37',
                  borderRadius: '8px',
                  padding: '8px',
                  backgroundColor: '#FFFDF9',
                  alignItems: 'center',
                }}
              >
                <ChartComp view={dv} lang={lang} title={tr(lang, dc.nameHi, dc.nameEn)} compact />
                <div style={{ fontSize: '9.5px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#6E1414', marginBottom: '4px' }}>
                    {tr(lang, dc.nameHi, dc.nameEn)} — {tr(lang, 'लग्न:', 'Lagna:')} {S.sign(dv.lagnaSign, lang)} ({S.planet(signLordOf(dv.lagnaSign), lang)})
                  </div>
                  <p style={{ margin: '0 0 6px', color: '#4A3B32', lineHeight: 1.4 }}>
                    {tr(lang, desc.hi, desc.en)}
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px', fontSize: '8.5px' }}>
                    {Object.values(Planet).map((p) => {
                      const s = dv.signs[p];
                      const h = (((s - dv.lagnaSign) % 12 + 12) % 12) + 1;
                      return (
                        <div key={p} style={{ backgroundColor: '#FAF6EE', padding: '3px 5px', borderRadius: '4px' }}>
                          <strong>{S.planetShort(p, lang)}:</strong> {S.sign(s, lang).slice(0, 4)} ({tr(lang, `भा.${h}`, `H${h}`)})
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )
    );
  }

  // Page 14: Vargottama & Divisional Dignity Summary
  pushPage('varga-summary', 'varga', 'विंशोपक बल एवं वर्गगत ग्रह स्थिति सारांश', 'Divisional Strength & Vargottama Summary', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'प्रत्येक ग्रह का वर्गगत बल (D1, D2, D3, D9, D10, D12, D60)', 'Planetary Dignity Across Major Divisional Charts')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '9px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            {[1, 2, 3, 9, 10, 12, 60].map((dNum) => (
              <th key={dNum} style={thStyle}>D{dNum}</th>
            ))}
            <th style={thStyle}>{tr(lang, 'उच्च/स्वराशि संख्या', 'Strong Vargas')}</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(Planet).map((p) => {
            const divs = [1, 2, 3, 9, 10, 12, 60];
            let strongCount = 0;
            return (
              <tr key={p}>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(p, lang)}</td>
                {divs.map((dNum) => {
                  const dc = data.divisionalCharts.find((x) => x.div === dNum);
                  const s = dc ? divisionalView(chart, dc.calc).signs[p] : chart.planets[p].sign;
                  const dig = dignityOf(p, s);
                  if (dig === Dignity.exalted || dig === Dignity.own) strongCount++;
                  return (
                    <td
                      key={dNum}
                      style={{
                        ...tdStyle,
                        backgroundColor:
                          dig === Dignity.exalted || dig === Dignity.own
                            ? '#ECFDF5'
                            : dig === Dignity.debilitated
                            ? '#FEF2F2'
                            : 'transparent',
                      }}
                    >
                      {S.sign(s, lang).slice(0, 4)}
                    </td>
                  );
                })}
                <td style={{ ...tdStyle, fontWeight: 700, color: '#065F46' }}>{strongCount} / 7</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={cardStyle}>
        <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
          {tr(lang, 'षोडशवर्ग फल निष्कर्ष:', 'Shodashvarga Synthesis:')}
        </strong>
        <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '4px 0 0' }}>
          {tr(
            lang,
            'जो ग्रह D1 (लग्न), D9 (नवांश) एवं D10 (दशमांश) में स्वराशि या उच्च राशि के होते हैं वे जीवन में स्थायी राजयोग एवं दीर्घकालिक सफलता प्रदान करते हैं। वर्गोत्तम ग्रह अपनी दशा में अत्यंत बली फल देते हैं।',
            'Planets retaining own or exalted signs across D1, D9, and D10 provide enduring stability and high career achievement. Vargottama planets act with heightened clarity during their Dasha.'
          )}
        </p>
      </div>
    </>
  ));

  /* =========================================================
     CHAPTER 3: ASHTAKAVARGA, SHADBALA & BHAVABALA (7 PAGES)
     ========================================================= */

  // Page 15: SAV Bar Chart + Complete Matrix
  pushPage('ashtakavarga-sav', 'strength', 'सर्वाष्टकवर्ग (337 बिंदु) एवं भिन्नाष्टकवर्ग तालिका', 'Sarvashtakavarga (337 Bindus) & BAV Table', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, `1. सर्वाष्टकवर्ग भाव बल ग्राफ (कुल ${data.av.savTotal} बिंदु)`, `1. Sarvashtakavarga House Strength (Total ${data.av.savTotal} Bindus)`)}
      </h3>
      <SavBarChartSvg savByHouse={data.av.savByHouse} lang={lang} />

      <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>
        {tr(lang, '2. संपूर्ण भिन्नाष्टकवर्ग (BAV) एवं सर्वाष्टकवर्ग सारणी', '2. Complete Bhinnashtakavarga (BAV) & SAV Matrix')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '9px', textAlign: 'center' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            {Array.from({ length: 12 }, (_, i) => (
              <th key={i} style={{ ...thStyle, textAlign: 'center' }}>{tr(lang, `भा.${i + 1}`, `H${i + 1}`)}</th>
            ))}
            <th style={{ ...thStyle, textAlign: 'center' }}>{tr(lang, 'योग', 'Tot')}</th>
          </tr>
        </thead>
        <tbody>
          {SEVEN_PLANETS.map((p) => (
            <tr key={p}>
              <td style={{ ...tdStyle, textAlign: 'left', fontWeight: 700, color: '#8B1E1E' }}>{S.planet(p, lang)}</td>
              {Array.from({ length: 12 }, (_, hIdx) => {
                const sIdx = (chart.lagnaSign - 1 + hIdx) % 12;
                const val = data.av.bav[p][sIdx];
                return (
                  <td key={hIdx} style={{ ...tdStyle, backgroundColor: val >= 5 ? '#ECFDF5' : val <= 2 ? '#FEF2F2' : 'transparent', fontWeight: val >= 5 ? 700 : 400 }}>
                    {val}
                  </td>
                );
              })}
              <td style={{ ...tdStyle, fontWeight: 700 }}>{data.av.bavTotals[p]}</td>
            </tr>
          ))}
          <tr style={{ backgroundColor: '#FAF6EE', fontWeight: 700, color: '#6E1414' }}>
            <td style={{ ...tdStyle, textAlign: 'left' }}>SAV</td>
            {data.av.savByHouse.map((pt, i) => (
              <td key={i} style={tdStyle}>{pt}</td>
            ))}
            <td style={tdStyle}>{data.av.savTotal}</td>
          </tr>
        </tbody>
      </table>

      <div style={cardStyle}>
        <strong style={{ color: '#6E1414', fontSize: '10px' }}>
          {tr(lang, 'सर्वाष्टकवर्ग गोचर नियम:', 'Ashtakavarga Transit Interpretation:')}
        </strong>
        <p style={{ fontSize: '9px', lineHeight: 1.45, margin: '3px 0 0' }}>
          {lang === 'hi'
            ? `30 या अधिक बिंदु वाले भाव (${data.av.savByHouse.map((v, i) => (v >= 30 ? `भाव ${i + 1}(${v})` : null)).filter(Boolean).join(', ') || 'संतुलित'}) अत्यंत बलवान हैं। गोचर के दौरान जब कोई ग्रह 5+ BAV बिंदु वाली राशि से गुजरता है तब उत्तम फल देता है।`
            : `30+ BAV/SAV: ${data.av.savByHouse.map((v, i) => (v >= 30 ? `${tr(lang, `भा.${i + 1}`, `H${i + 1}`)}(${v})` : null)).filter(Boolean).join(', ') || '—'}`}
        </p>
      </div>
    </>
  ));

  // Pages 16–17: Individual Planet BAV Breakdown (4 + 3 planets)
  const bavBatches = [SEVEN_PLANETS.slice(0, 4), SEVEN_PLANETS.slice(4, 7)];
  bavBatches.forEach((batch, bIdx) => {
    pushPage(
      `bav-detail-${bIdx}`,
      'strength',
      `भिन्नाष्टकवर्ग ग्रह-वार विवरण (भाग ${bIdx + 1})`,
      `Individual Planet Bhinnashtakavarga (Part ${bIdx + 1})`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {batch.map((p) => {
            const total = data.av.bavTotals[p];
            const bestHouses = Array.from({ length: 12 }, (_, hIdx) => {
              const sIdx = (chart.lagnaSign - 1 + hIdx) % 12;
              return { house: hIdx + 1, sign: sIdx + 1, pts: data.av.bav[p][sIdx] };
            });
            const top = [...bestHouses].sort((a, b) => b.pts - a.pts).slice(0, 3);
            return (
              <div key={p} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                  <strong style={{ color: '#6E1414', fontSize: '11px' }}>
                    {S.planet(p, lang)} {tr(lang, 'भिन्नाष्टकवर्ग', 'Bhinnashtakavarga')}
                  </strong>
                  <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#065F46' }}>
                    {tr(lang, 'योग', 'Tot')}: {total} • {tr(lang, 'शोध्य पिंड', 'Shodhya Pinda')}: {data.av.shodhyaPinda[p]}
                  </span>
                </div>
                <table style={{ ...tblStyle, fontSize: '8.5px', textAlign: 'center', marginBottom: '5px' }}>
                  <thead>
                    <tr>
                      {bestHouses.map((bh) => (
                        <th key={bh.house} style={{ ...thStyle, textAlign: 'center' }}>
                          {S.sign(bh.sign, lang).slice(0, 3)} ({bh.house})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {bestHouses.map((bh) => (
                        <td key={bh.house} style={{ ...tdStyle, fontWeight: bh.pts >= 5 ? 700 : 400, backgroundColor: bh.pts >= 5 ? '#ECFDF5' : '#FFF' }}>
                          {bh.pts}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                <div style={{ fontSize: '9px', color: '#4A3B32' }}>
                  {S.planet(p, lang)} — {top.map((t) => `${S.sign(t.sign, lang)} (${t.pts})`).join(', ')}
                </div>
              </div>
            );
          })}
        </div>
      )
    );
  });

  // Page 18: Trikona, Ekadhipatya & Shodhya Pinda
  pushPage('shodhya-pinda', 'strength', 'त्रिकोण शोधन, एकाधिपत्य शोधन एवं शोध्य पिंड', 'Trikona Shodhana, Ekadhipatya & Shodhya Pinda', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'अष्टकवर्ग शोधन एवं शोध्य पिंड तालिका', 'Ashtakavarga Reductions & Shodhya Pinda')}
      </h3>
      <table style={tblStyle}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{tr(lang, 'मूल BAV योग', 'Raw BAV Total')}</th>
            <th style={thStyle}>{tr(lang, 'शोध्य पिंड (राशि + ग्रह)', 'Shodhya Pinda')}</th>
            <th style={thStyle}>{tr(lang, 'शक्ति मूल्यांकन', 'Pinda Strength')}</th>
          </tr>
        </thead>
        <tbody>
          {SEVEN_PLANETS.map((p) => {
            const sp = data.av.shodhyaPinda[p];
            return (
              <tr key={p}>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(p, lang)}</td>
                <td style={tdStyle}>{data.av.bavTotals[p]}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{sp}</td>
                <td style={tdStyle}>
                  {sp >= 140
                    ? tr(lang, 'अत्यंत उच्च (श्रेष्ठ फलदायी)', 'Very High (Strong)')
                    : sp >= 90
                    ? tr(lang, 'उत्तम / संतुलित', 'Good / Balanced')
                    : tr(lang, 'मध्यम (नियमित प्रयास)', 'Moderate')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={cardStyle}>
        <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
          {tr(lang, 'त्रिकोण व एकाधिपत्य शोधन विधि:', 'Trikona & Ekadhipatya Shodhana Notes:')}
        </strong>
        <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '4px 0 0' }}>
          {tr(
            lang,
            'त्रिकोण शोधन में समान तत्व (अग्नि 1-5-9, पृथ्वी 2-6-10, वायु 3-7-11, जल 4-8-12) की राशियों से न्यूनतम बिंदु घटाए जाते हैं, तथा एकाधिपत्य शोधन में दो राशियों के स्वामी ग्रहों (मंगल, शुक्र, बुध, गुरु, शनि) के रिक्त भावों का संतुलन कर राशि गुणक व ग्रह गुणक से शोध्य पिंड निकाला जाता है।',
            'Trikona Shodhana subtracts the minimum bindus across elemental triads (1-5-9, 2-6-10, 3-7-11, 4-8-12), followed by Ekadhipatya reduction across dual-ruled signs before applying Rashi and Graha multipliers to obtain Shodhya Pinda.'
          )}
        </p>
      </div>
    </>
  ));

  // Page 19: Shadbala Bar Chart & Virupa Table
  pushPage('shadbala-main', 'strength', 'षड्बल ग्राफ एवं घटक तालिका (रूपा व विरूपा)', 'Shadbala Bar Chart & Component Breakdown', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, '1. सप्तग्रह षड्बल (रूपा) तुलनात्मक ग्राफ', '1. Planetary Shadbala Strength Chart (Rupas)')}
      </h3>
      <ShadbalaBarChartSvg items={data.shadbala} lang={lang} />

      <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>
        {tr(lang, '2. षड्बल षट्-अंग विस्तृत तालिका (विरूपा एवं रूपा)', '2. Six-Fold Shadbala Components (Virupas & Rupas)')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '9px', textAlign: 'center' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{tr(lang, 'स्थान', 'Sthana')}</th>
            <th style={thStyle}>{tr(lang, 'दिग्', 'Dig')}</th>
            <th style={thStyle}>{tr(lang, 'काल', 'Kala')}</th>
            <th style={thStyle}>{tr(lang, 'चेष्टा', 'Cheshta')}</th>
            <th style={thStyle}>{tr(lang, 'नैसर्गिक', 'Naisargika')}</th>
            <th style={thStyle}>{tr(lang, 'दृग्', 'Drik')}</th>
            <th style={thStyle}>{tr(lang, 'कुल विरूपा', 'Virupas')}</th>
            <th style={thStyle}>{tr(lang, 'रूपा / मानक', 'Rupas / Req')}</th>
          </tr>
        </thead>
        <tbody>
          {data.shadbala.map((sb) => (
            <tr key={sb.planet}>
              <td style={{ ...tdStyle, textAlign: 'left', fontWeight: 700, color: '#8B1E1E' }}>{S.planet(sb.planet, lang)}</td>
              <td style={tdStyle}>{sb.sthana.toFixed(1)}</td>
              <td style={tdStyle}>{sb.dig.toFixed(1)}</td>
              <td style={tdStyle}>{sb.kala.toFixed(1)}</td>
              <td style={tdStyle}>{sb.cheshta.toFixed(1)}</td>
              <td style={tdStyle}>{sb.naisargika.toFixed(1)}</td>
              <td style={tdStyle}>{sb.drik.toFixed(1)}</td>
              <td style={{ ...tdStyle, fontWeight: 700 }}>{sb.totalVirupas.toFixed(1)}</td>
              <td style={{ ...tdStyle, fontWeight: 700, color: sb.ratio >= 1 ? '#065F46' : '#B45309' }}>
                {sb.totalRupas.toFixed(2)} / {sb.requiredRupas} ({sb.ratio.toFixed(2)}x)
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  ));

  // Page 20: Ishta/Kashta Phala & Shadbala Interpretation
  pushPage('shadbala-ishta', 'strength', 'इष्ट-कष्ट फल एवं षड्बल वरीयता विश्लेषण', 'Ishta/Kashta Phala & Shadbala Ranking', () => {
    const ranked = [...data.shadbala].sort((a, b) => b.ratio - a.ratio);
    return (
      <>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '1. इष्ट फल एवं कष्ट फल सारणी', '1. Ishta Phala vs Kashta Phala Table')}
        </h3>
        <table style={tblStyle}>
          <thead>
            <tr>
              <th style={thStyle}>{tr(lang, 'वरीयता', 'Rank')}</th>
              <th style={thStyle}>{S.t('planet', lang)}</th>
              <th style={thStyle}>{tr(lang, 'अनुपात', 'Ratio')}</th>
              <th style={thStyle}>{tr(lang, 'इष्ट फल (शुभ)', 'Ishta Phala')}</th>
              <th style={thStyle}>{tr(lang, 'कष्ट फल (चुनौती)', 'Kashta Phala')}</th>
              <th style={thStyle}>{tr(lang, 'नेट शुभता', 'Net Nature')}</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((sb, i) => (
              <tr key={sb.planet}>
                <td style={{ ...tdStyle, fontWeight: 700 }}>#{i + 1}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(sb.planet, lang)}</td>
                <td style={tdStyle}>{sb.ratio.toFixed(2)}x</td>
                <td style={{ ...tdStyle, color: '#065F46', fontWeight: 700 }}>{sb.ishtaPhala.toFixed(1)}</td>
                <td style={{ ...tdStyle, color: '#991B1B' }}>{sb.kashtaPhala.toFixed(1)}</td>
                <td style={tdStyle}>
                  {sb.ishtaPhala >= sb.kashtaPhala
                    ? tr(lang, 'शुभ फल प्रधान', 'Benefic Dominant')
                    : tr(lang, 'परिश्रम से शुभ', 'Effort-Driven')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={cardStyle}>
          <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
            {tr(lang, 'प्रबलतम एवं निर्बल ग्रह मार्गदर्शन:', 'Strongest & Weakest Planet Insights:')}
          </strong>
          <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '4px 0 0' }}>
            {S.planet(ranked[0].planet, lang)} ({ranked[0].ratio.toFixed(2)}x) · {S.planet(ranked[1].planet, lang)} ({ranked[1].ratio.toFixed(2)}x) | {S.planet(ranked[ranked.length - 1].planet, lang)} ({ranked[ranked.length - 1].ratio.toFixed(2)}x)
          </p>
        </div>
      </>
    );
  });

  // Page 21: Bhavabala Bar Chart & Table
  pushPage('bhavabala', 'strength', 'द्वादश भावबल (Bhavabala) विश्लेषण', 'Twelve-House Bhavabala Analysis', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, '1. भावबल तुलनात्मक ग्राफ (रूपा)', '1. House Strength (Bhavabala) Chart')}
      </h3>
      <BhavabalaBarChartSvg items={data.bhavabala} lang={lang} />

      <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>
        {tr(lang, '2. द्वादश भावबल विस्तृत तालिका', '2. Twelve-House Bhavabala Table')}
      </h3>
      <table style={{ ...tblStyle, fontSize: '9px', textAlign: 'center' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('house', lang)}</th>
            <th style={thStyle}>{S.t('sign', lang)}</th>
            <th style={thStyle}>{tr(lang, 'स्वामी', 'Lord')}</th>
            <th style={thStyle}>{tr(lang, 'भावाधिपति बल', 'Adhipati')}</th>
            <th style={thStyle}>{tr(lang, 'दिग्बल', 'Digbala')}</th>
            <th style={thStyle}>{tr(lang, 'दृष्टि बल', 'Drishti')}</th>
            <th style={thStyle}>{tr(lang, 'कुल विरूपा', 'Virupas')}</th>
            <th style={thStyle}>{tr(lang, 'कुल रूपा', 'Rupas')}</th>
          </tr>
        </thead>
        <tbody>
          {data.bhavabala.map((bb) => (
            <tr key={bb.house}>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{bb.house}</td>
              <td style={tdStyle}>{S.sign(bb.sign, lang)}</td>
              <td style={tdStyle}>{S.planet(bb.lord, lang)}</td>
              <td style={tdStyle}>{bb.adhipatiBala.toFixed(1)}</td>
              <td style={tdStyle}>{bb.digBala}</td>
              <td style={tdStyle}>{bb.drishtiBala}</td>
              <td style={{ ...tdStyle, fontWeight: 700 }}>{bb.totalVirupas.toFixed(1)}</td>
              <td style={{ ...tdStyle, fontWeight: 700, color: bb.totalRupas >= 7 ? '#065F46' : '#6E1414' }}>{bb.totalRupas.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  ));

  /* =========================================================
     CHAPTER 4: COMPLETE 12-HOUSE ANALYSIS (12 PAGES)
     ========================================================= */

  data.houses.forEach((h) => {
    pushPage(
      `house-${h.house}`,
      'houses',
      `द्वादश भाव फलादेश — ${h.nameHi}`,
      `12-House Analysis — ${tr(lang, h.nameHi, h.nameEn)}`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', fontSize: '9.5px' }}>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{S.t('sign', lang)}</span>
              <strong style={{ color: '#6E1414' }}>{S.sign(h.sign, lang)}</strong>
            </div>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'भावेश व स्थिति', 'Lord & Placement')}</span>
              <strong style={{ color: '#8B1E1E' }}>
                {S.planet(h.lord, lang)} ({tr(lang, `भा.${h.lordHouse}`, `H${h.lordHouse}`)} • {S.dignity(h.lordDignity, lang)})
              </strong>
            </div>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'SAV बिंदु / भावबल', 'SAV / Bhavabala')}</span>
              <strong>{h.savBindus} {tr(lang, 'बिंदु', 'Pts')} • {h.bhavabalaRupas.toFixed(2)} R</strong>
            </div>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'भाव कारक', 'Significator')}</span>
              <strong>{lang === 'hi' ? h.karakaHi : h.karakaEn}</strong>
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontWeight: 700, color: '#6E1414', fontSize: '11px', marginBottom: '4px' }}>
              {tr(lang, `भाव ${h.house} समग्र स्थिति (${h.strengthLabelHi})`, `House ${h.house} Overall Assessment (${tr(lang, h.strengthLabelHi, h.strengthLabelEn)})`)}
            </div>
            <p style={{ fontSize: '10px', lineHeight: 1.6, margin: 0 }}>
              {lang === 'hi' ? h.overviewHi : h.overviewEn}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '10px', backgroundColor: '#FFFDF9' }}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
                {tr(lang, 'भाव स्थित ग्रह', 'Planets Occupying House')}
              </strong>
              <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: 0 }}>
                {h.occupants.length
                  ? h.occupants.map((p) => `${S.planet(p, lang)} (${S.dignity(dignityOf(p, chart.planets[p].sign), lang)})`).join(', ')
                  : tr(lang, 'यह भाव ग्रह-रिक्त है; अतः इसका फल मुख्यतः भावेश तथा दृष्टि ग्रहों से संचालित होता है।', 'Unoccupied; results flow primarily via the house ruler and aspecting planets.')}
              </p>
            </div>
            <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '10px', backgroundColor: '#FFFDF9' }}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
                {tr(lang, 'दृष्टि डालने वाले ग्रह', 'Aspecting Planets')}
              </strong>
              <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: 0 }}>
                {h.aspectingPlanets.length
                  ? h.aspectingPlanets.map((p) => S.planet(p, lang)).join(', ')
                  : tr(lang, 'इस भाव पर किसी अन्य ग्रह की सीधी पूर्ण दृष्टि नहीं है।', 'No direct full Parashari aspects fall upon this house.')}
              </p>
            </div>
          </div>

          <div style={{ backgroundColor: '#ECFDF5', border: '1px solid #86EFAC', borderRadius: '8px', padding: '10px' }}>
            <strong style={{ color: '#065F46', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
              {tr(lang, 'उन्नति व शुभ अवसर', 'Growth & Opportunities')}
            </strong>
            <p style={{ fontSize: '9.5px', lineHeight: 1.55, margin: 0 }}>{lang === 'hi' ? h.opportunitiesHi : h.opportunitiesEn}</p>
          </div>

          <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '10px' }}>
            <strong style={{ color: '#7F1D1D', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
              {tr(lang, 'सावधानी एवं संतुलन सूत्र', 'Cautions & Preventive Discipline')}
            </strong>
            <p style={{ fontSize: '9.5px', lineHeight: 1.55, margin: 0 }}>{lang === 'hi' ? h.cautionHi : h.cautionEn}</p>
          </div>

          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB' }}>
            <strong style={{ color: '#92400E', fontSize: '10px', display: 'block', marginBottom: '3px' }}>
              {tr(lang, 'वैदिक सद्भाव उपाय', 'Supportive Remedy')}
            </strong>
            <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: 0 }}>{lang === 'hi' ? h.remedyTipHi : h.remedyTipEn}</p>
          </div>
        </div>
      )
    );
  });

  /* =========================================================
     CHAPTER 5: COMPLETE 9-PLANET DETAILED RESULTS (9 PAGES)
     ========================================================= */

  data.planetsDetailed.forEach((pd) => {
    const pName = S.planet(pd.planet, lang);
    pushPage(
      `planet-${pd.planet}`,
      'planets',
      `नवग्रह फलादेश — ${pName}`,
      `Planetary Dossier — ${pName}`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', fontSize: '9.5px' }}>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{S.t('sign', lang)} &amp; {S.t('degree', lang)}</span>
              <strong style={{ color: '#6E1414' }}>{S.sign(pd.sign, lang)} ({formatDeg(pd.degInSign)})</strong>
            </div>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{S.t('house', lang)}</span>
              <strong style={{ color: '#8B1E1E' }}>{tr(lang, `भाव ${pd.house}`, `House ${pd.house}`)}</strong>
            </div>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{S.t('nakshatra', lang)}</span>
              <strong>{S.nakshatra(pd.nakshatra, lang)} ({pd.pada})</strong>
            </div>
            <div>
              <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'KP उप-स्वामी / बल', 'KP SL / Shadbala')}</span>
              <strong>{S.planet(pd.subLord, lang)} {pd.shadbalaRupas !== null ? `• ${pd.shadbalaRupas}R` : ''}</strong>
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ fontWeight: 700, color: '#6E1414', fontSize: '11px', marginBottom: '3px' }}>
              {lang === 'hi' ? pd.roleHi : pd.roleEn}
            </div>
            <div style={{ fontSize: '9px', color: '#5C4B3B', marginBottom: '6px' }}>
              {tr(lang, 'अवस्था:', 'State:')} {S.dignity(pd.dignity, lang)} • {lang === 'hi' ? pd.condition.baladiHi : pd.condition.baladiEn} • {lang === 'hi' ? pd.condition.jagradadiHi : pd.condition.jagradadiEn}
              {pd.retro ? ` • ${tr(lang, 'वक्री', 'Retrograde')}` : ''}
              {pd.condition.combust ? ` • ${tr(lang, 'अस्त', 'Combust')}` : ''}
            </div>
            <p style={{ fontSize: '10px', lineHeight: 1.6, margin: 0 }}>{lang === 'hi' ? pd.analysisHi : pd.analysisEn}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '10px', backgroundColor: '#FFFDF9' }}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
                {tr(lang, 'स्वामित्व एवं दृष्टि प्रभाव', 'Lordship & Aspects Cast')}
              </strong>
              <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: 0 }}>
                <strong>{tr(lang, 'स्वामित्व भाव:', 'Houses Ruled:')}</strong>{' '}
                {pd.housesOwned.length ? pd.housesOwned.map((h) => tr(lang, `भाव ${h}`, `H${h}`)).join(', ') : tr(lang, 'छाया ग्रह', 'Shadow Node')}
                <br />
                <strong>{tr(lang, 'दृष्टि भाव:', 'Aspects Cast:')}</strong>{' '}
                {pd.aspectsCastHouses.map((h) => tr(lang, `भाव ${h}`, `H${h}`)).join(', ')}
                <br />
                <strong>{tr(lang, 'युति:', 'Conjunct:')}</strong>{' '}
                {pd.conjunctWith.length ? pd.conjunctWith.map((p) => S.planet(p, lang)).join(', ') : tr(lang, 'कोई नहीं', 'None')}
              </p>
            </div>
            <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '10px', backgroundColor: '#FFFDF9' }}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
                {tr(lang, 'दशा-अंतर्दशा सक्रियता', 'Dasha Activation Pattern')}
              </strong>
              <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: 0 }}>{lang === 'hi' ? pd.dashaEffectHi : pd.dashaEffectEn}</p>
            </div>
          </div>

          <div style={{ ...cardStyle, backgroundColor: '#ECFDF5', borderColor: '#86EFAC' }}>
            <strong style={{ color: '#065F46', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
              {tr(lang, 'वैदिक बीज मंत्र एवं शुभ उपाय', 'Vedic Beej Mantra & Remedy')}
            </strong>
            <div style={{ fontWeight: 700, color: '#6E1414', fontSize: '10.5px', marginBottom: '4px' }}>{pd.mantra}</div>
            <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: 0 }}>{lang === 'hi' ? pd.remedyHi : pd.remedyEn}</p>
          </div>
        </div>
      )
    );
  });

  /* =========================================================
     CHAPTER 6: VIMSHOTTARI 9 MDs × 9 ADs (36 PGS) + OVERVIEW + YOGINI + BCP (39 PGS)
     ========================================================= */

  // Page 43: Vimshottari 120-Yr Overview
  pushPage('vimshottari-overview', 'dasha', 'विंशोत्तरी महादशा चक्र (120 वर्ष) एवं वर्तमान दशा', 'Vimshottari 120-Year Overview & Active Period', () => (
    <>
      <div style={{ ...cardStyle, backgroundColor: '#FFFBEB' }}>
        <strong style={{ color: '#6E1414', fontSize: '11px' }}>
          {tr(lang, 'वर्तमान सक्रिय विंशोत्तरी दशा त्रयी', 'Current Active Vimshottari Dasha Triplet')}
        </strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '6px', fontSize: '9.5px' }}>
          <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
            <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('mahadasha', lang)}</span>
            <strong style={{ color: '#8B1E1E' }}>{S.planet(data.activeTriplet.maha.lord, lang)}</strong>
            <div>{formatDate(data.activeTriplet.maha.start)} – {formatDate(data.activeTriplet.maha.end)}</div>
          </div>
          {data.activeTriplet.antar && (
            <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
              <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('antardasha', lang)}</span>
              <strong style={{ color: '#8B1E1E' }}>{S.planet(data.activeTriplet.antar.lord, lang)}</strong>
              <div>{formatDate(data.activeTriplet.antar.start)} – {formatDate(data.activeTriplet.antar.end)}</div>
            </div>
          )}
          {data.activeTriplet.pratyantar && (
            <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '6px', border: '1px solid #D4AF37' }}>
              <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('pratyantardasha', lang)}</span>
              <strong style={{ color: '#8B1E1E' }}>{S.planet(data.activeTriplet.pratyantar.lord, lang)}</strong>
              <div>{formatDate(data.activeTriplet.pratyantar.start)} – {formatDate(data.activeTriplet.pratyantar.end)}</div>
            </div>
          )}
        </div>
      </div>

      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'जन्म से 120 वर्षीय विंशोत्तरी महादशा सारणी', 'Complete 120-Year Vimshottari Mahadasha Schedule')}
      </h3>
      <table style={tblStyle}>
        <thead>
          <tr>
            <th style={thStyle}>#</th>
            <th style={thStyle}>{S.t('mahadasha', lang)}</th>
            <th style={thStyle}>{tr(lang, 'प्रारंभ तिथि', 'Start Date')}</th>
            <th style={thStyle}>{tr(lang, 'समाप्ति तिथि', 'End Date')}</th>
            <th style={thStyle}>{tr(lang, 'भाव / बल', 'House / Dignity')}</th>
            <th style={thStyle}>{tr(lang, 'कार्यात्मक भूमिका', 'Functional Role')}</th>
          </tr>
        </thead>
        <tbody>
          {data.vimshottariDetailed.map((md) => (
            <tr key={md.index} style={{ backgroundColor: md.isCurrent ? '#FEF3C7' : 'transparent' }}>
              <td style={tdStyle}>{md.index}</td>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>
                {S.planet(md.lord, lang)} {md.isCurrent ? `(${S.t('running', lang)})` : ''}
              </td>
              <td style={tdStyle}>{formatDate(md.start)}</td>
              <td style={tdStyle}>{formatDate(md.end)}</td>
              <td style={tdStyle}>{tr(lang, `भा.${md.lordHouse}`, `H${md.lordHouse}`)} • {S.dignity(md.lordDignity, lang)}</td>
              <td style={tdStyle}>{lang === 'hi' ? md.functionalRoleHi : md.functionalRoleEn}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  ));

  // 9 Mahadashas × 4 Pages each = 36 Pages (covering all 81 Antardashas + all Pratyantardashas!)
  data.vimshottariDetailed.forEach((md) => {
    const mdName = S.planet(md.lord, lang);
    // Page A: MD Dossier + AD 1..3
    pushPage(
      `md-${md.index}-a`,
      'dasha',
      `${mdName} महादशा एवं अंतर्दशा फलादेश (1/4)`,
      `${mdName} Mahadasha & Antardasha Analysis (1/4)`,
      () => (
        <>
          <div style={{ ...cardStyle, backgroundColor: md.isCurrent ? '#FEF3C7' : '#FAF6EE' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <strong style={{ fontSize: '11.5px', color: '#6E1414' }}>
                {md.index}. {mdName} {S.t('mahadasha', lang)} ({formatDate(md.start)} – {formatDate(md.end)})
              </strong>
              <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#8B1E1E' }}>
                {lang === 'hi' ? md.functionalRoleHi : md.functionalRoleEn}
              </span>
            </div>
            <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '0 0 5px' }}>{lang === 'hi' ? md.overviewHi : md.overviewEn}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '9px' }}>
              <div style={{ backgroundColor: '#FFF', padding: '6px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
                <strong>{tr(lang, 'करियर एवं धन:', 'Career & Finance:')}</strong> {lang === 'hi' ? md.careerFinanceHi : md.careerFinanceEn}
              </div>
              <div style={{ backgroundColor: '#FFF', padding: '6px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
                <strong>{tr(lang, 'परिवार एवं स्वास्थ्य:', 'Family & Health:')}</strong> {lang === 'hi' ? md.familyHealthHi : md.familyHealthEn}
              </div>
            </div>
          </div>

          <h4 style={{ ...sectionHeadingStyle, marginTop: '4px' }}>
            {tr(lang, 'अंतर्दशा फलादेश (1–3)', 'Antardasha Predictions (1–3)')}
          </h4>
          {md.antardashas.slice(0, 3).map((ad, aIdx) => (
            <div key={aIdx} style={{ border: '1px solid #D4AF37', borderRadius: '7px', padding: '8px 10px', backgroundColor: '#FFFDF9' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 700, color: '#6E1414', marginBottom: '3px' }}>
                <span>{mdName} – {S.planet(ad.antarLord, lang)} {S.t('antardasha', lang)}</span>
                <span>{formatDate(ad.start)} – {formatDate(ad.end)}</span>
              </div>
              <div style={{ fontSize: '8.5px', fontWeight: 600, color: '#8B1E1E', marginBottom: '3px' }}>
                {lang === 'hi' ? ad.relationHi : ad.relationEn}
              </div>
              <p style={{ fontSize: '9.5px', lineHeight: 1.45, margin: 0 }}>{lang === 'hi' ? ad.predictionHi : ad.predictionEn}</p>
            </div>
          ))}
        </>
      )
    );

    // Page B: AD 4..6
    pushPage(
      `md-${md.index}-b`,
      'dasha',
      `${mdName} महादशा — अंतर्दशा फलादेश (4–6)`,
      `${mdName} Mahadasha — Antardashas (4–6)`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {mdName} {S.t('mahadasha', lang)} — {tr(lang, 'अंतर्दशा विश्लेषण (भाग 2/4)', 'Antardasha Analysis (2/4)')}
          </h3>
          {md.antardashas.slice(3, 6).map((ad, aIdx) => (
            <div key={aIdx} style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '11px 13px', backgroundColor: '#FAF6EE' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', fontWeight: 700, color: '#6E1414', marginBottom: '4px' }}>
                <span>{aIdx + 4}. {mdName} – {S.planet(ad.antarLord, lang)} {S.t('antardasha', lang)}</span>
                <span>{formatDate(ad.start)} – {formatDate(ad.end)}</span>
              </div>
              <div style={{ fontSize: '9px', fontWeight: 600, color: '#8B1E1E', marginBottom: '4px' }}>
                {lang === 'hi' ? ad.relationHi : ad.relationEn}
              </div>
              <p style={{ fontSize: '9.8px', lineHeight: 1.55, margin: 0 }}>{lang === 'hi' ? ad.predictionHi : ad.predictionEn}</p>
            </div>
          ))}
        </div>
      )
    );

    // Page C: AD 7..9
    pushPage(
      `md-${md.index}-c`,
      'dasha',
      `${mdName} महादशा — अंतर्दशा फलादेश (7–9)`,
      `${mdName} Mahadasha — Antardashas (7–9)`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {mdName} {S.t('mahadasha', lang)} — {tr(lang, 'अंतर्दशा विश्लेषण (भाग 3/4)', 'Antardasha Analysis (3/4)')}
          </h3>
          {md.antardashas.slice(6, 9).map((ad, aIdx) => (
            <div key={aIdx} style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '11px 13px', backgroundColor: '#FAF6EE' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', fontWeight: 700, color: '#6E1414', marginBottom: '4px' }}>
                <span>{aIdx + 7}. {mdName} – {S.planet(ad.antarLord, lang)} {S.t('antardasha', lang)}</span>
                <span>{formatDate(ad.start)} – {formatDate(ad.end)}</span>
              </div>
              <div style={{ fontSize: '9px', fontWeight: 600, color: '#8B1E1E', marginBottom: '4px' }}>
                {lang === 'hi' ? ad.relationHi : ad.relationEn}
              </div>
              <p style={{ fontSize: '9.8px', lineHeight: 1.55, margin: 0 }}>{lang === 'hi' ? ad.predictionHi : ad.predictionEn}</p>
            </div>
          ))}
        </div>
      )
    );

    // Page D: Complete 9×9 Pratyantardasha Matrix for this Mahadasha
    pushPage(
      `md-${md.index}-d`,
      'dasha',
      `${mdName} महादशा — संपूर्ण प्रत्यंतर्दशा (81 कालखंड)`,
      `${mdName} Mahadasha — Pratyantardasha Matrix`,
      () => (
        <>
          <h3 style={sectionHeadingStyle}>
            {mdName} {S.t('mahadasha', lang)} — {tr(lang, 'समस्त अंतर्दशा एवं प्रत्यंतर्दशा तिथियां', 'All Antardasha & Pratyantardasha Dates')}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '7px' }}>
            {md.antardashas.map((ad, aIdx) => (
              <div key={aIdx} style={{ border: '1px solid #D4AF37', borderRadius: '6px', padding: '6px', backgroundColor: '#FFFDF9', fontSize: '8px' }}>
                <div style={{ fontWeight: 700, color: '#6E1414', borderBottom: '1px solid #E5D8BF', paddingBottom: '2px', marginBottom: '3px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{S.planetShort(md.lord, lang)}–{S.planetShort(ad.antarLord, lang)}</span>
                  <span>{formatDate(ad.start)}</span>
                </div>
                {ad.pratyantars.map((pd, pIdx) => (
                  <div key={pIdx} style={{ display: 'flex', justifyContent: 'space-between', lineHeight: 1.38 }}>
                    <span style={{ fontWeight: 600 }}>{S.planetShort(pd.lord, lang)}</span>
                    <span>{formatDate(pd.start)}–{formatDate(pd.end)}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )
    );
  });

  // Page 80: Yogini Dasha
  pushPage('yogini-dasha', 'dasha', 'योगिनी दशा (36 वर्षीय चक्र एवं अंतर्दशा)', 'Yogini Dasha (36-Year Cycle & Sub-Periods)', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'योगिनी महादशा एवं अंतर्दशा सारणी (2 चक्र — 72 वर्ष)', 'Yogini Mahadasha & Antardasha Table')}
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
        {data.yoginiList.slice(0, 12).map((yg, idx) => (
          <div key={idx} style={{ border: '1px solid #D4AF37', borderRadius: '7px', padding: '7px 9px', backgroundColor: '#FAF6EE', fontSize: '8.5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', marginBottom: '3px' }}>
              <span>{lang === 'hi' ? yg.yogini.nameHi : yg.yogini.nameEn} ({S.planet(yg.yogini.lord, lang)} • {yg.yogini.years}y)</span>
              <span>{formatDate(yg.start)} – {formatDate(yg.end)}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 8px', color: '#4A3B32' }}>
              {yg.sub.map((sub, sIdx) => (
                <div key={sIdx} style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{lang === 'hi' ? sub.yogini.nameHi : sub.yogini.nameEn}</span>
                  <span>{formatDate(sub.start)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  ));

  // Page 81: Bhrigu Chakra Paddhati (BCP)
  pushPage('bcp-wheel', 'dasha', 'भृगु चक्र पद्धति (BCP चक्र एवं आयु वर्ष फल)', 'Bhrigu Chakra Paddhati (BCP Wheel & Age Activation)', () => {
    const bcpSign = S.sign(((chart.lagnaSign + data.bcp.activeHouse - 2) % 12) + 1, lang);
    const bcpLord = S.planet(signLordOf(((chart.lagnaSign + data.bcp.activeHouse - 2) % 12) + 1), lang);
    return (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '12px', alignItems: 'center' }}>
          <BcpWheelSvg bcp={data.bcp} lang={lang} />
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '11px', display: 'block', marginBottom: '5px' }}>
              {tr(lang, `वर्तमान सक्रिय वर्ष: ${data.bcp.currentAgeRunning}वां वर्ष (भाव ${data.bcp.activeHouse})`, `Active Year: Age ${data.bcp.currentAgeRunning} (House ${data.bcp.activeHouse})`)}
            </strong>
            <p style={{ fontSize: '9.5px', lineHeight: 1.55, margin: 0 }}>
              {lang === 'hi'
                ? `भृगु चक्र पद्धति के अनुसार प्रतिवर्ष एक भाव सक्रिय होता है (12-वर्षीय आवृत्ति)। वर्तमान में आपका भाव ${data.bcp.activeHouse} (${bcpSign}) सक्रिय है, जिसके स्वामी ${bcpLord} हैं।`
                : `Under Bhrigu Chakra Paddhati, one house activates each year of life in a 12-year cycle. Currently House ${data.bcp.activeHouse} (${bcpSign}) is active, ruled by ${bcpLord}.`}
            </p>
          </div>
        </div>

        <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>
          {tr(lang, 'द्वादश भाव बीसीपी आयु सक्रियता तालिका (1–96 वर्ष)', '12-House BCP Age Activation Schedule (Ages 1–96)')}
        </h3>
        <table style={tblStyle}>
          <thead>
            <tr>
              <th style={thStyle}>{S.t('house', lang)}</th>
              <th style={thStyle}>{S.t('sign', lang)}</th>
              <th style={thStyle}>{tr(lang, 'भावेश', 'Lord')}</th>
              <th style={thStyle}>{tr(lang, 'स्थित ग्रह', 'Occupants')}</th>
              <th style={thStyle}>{tr(lang, 'सक्रिय आयु वर्ष', 'Active Ages')}</th>
            </tr>
          </thead>
          <tbody>
            {data.bcp.nodes.map((n) => (
              <tr key={n.house} style={{ backgroundColor: n.isActiveNow ? '#FEF3C7' : 'transparent', fontWeight: n.isActiveNow ? 700 : 400 }}>
                <td style={tdStyle}>{n.house}</td>
                <td style={tdStyle}>{S.sign(n.sign, lang)}</td>
                <td style={tdStyle}>{S.planet(n.lord, lang)}</td>
                <td style={tdStyle}>{n.occupants.length ? n.occupants.map((p) => S.planetShort(p, lang)).join(', ') : '—'}</td>
                <td style={tdStyle}>{n.ages.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    );
  });

  /* =========================================================
     CHAPTER 7: COMPREHENSIVE KP SYSTEM DOSSIER (29 PAGES)
     ========================================================= */

  // Page 82: KP Cusps, Planets & Ruling Planets
  pushPage('kp-cusps-rp', 'kp', 'केपी (KP) भाव संधि, ग्रह स्पष्ट एवं शासक ग्रह (RP)', 'KP Placidus Cusps, Planets & Ruling Planets', () => {
    const rp = data.kpExtended.base.rulingPlanets;
    return (
      <>
        <h3 style={sectionHeadingStyle}>{tr(lang, '1. केपी प्लेसिडस भाव संधि (Cusps 1–12)', '1. KP Placidus House Cusps (1–12)')}</h3>
        <table style={{ ...tblStyle, fontSize: '9px' }}>
          <thead>
            <tr>
              <th style={thStyle}>{tr(lang, 'भाव', 'Cusp')}</th>
              <th style={thStyle}>{S.t('sign', lang)}</th>
              <th style={thStyle}>{S.t('degree', lang)}</th>
              <th style={thStyle}>{tr(lang, 'राशीश (RL)', 'Sign Lord')}</th>
              <th style={thStyle}>{tr(lang, 'नक्षत्रेश (NL)', 'Star Lord')}</th>
              <th style={thStyle}>{tr(lang, 'उप-स्वामी (SL)', 'Sub Lord')}</th>
              <th style={thStyle}>{tr(lang, 'उप-उपस्वामी (SSL)', 'Sub-Sub Lord')}</th>
            </tr>
          </thead>
          <tbody>
            {data.kpExtended.base.cusps.map((c) => (
              <tr key={c.house}>
                <td style={{ ...tdStyle, fontWeight: 700 }}>{c.house}</td>
                <td style={tdStyle}>{S.sign(c.chain.sign, lang)}</td>
                <td style={tdStyle}>{formatDeg(c.degInSign)}</td>
                <td style={tdStyle}>{S.planet(c.chain.signLord, lang)}</td>
                <td style={tdStyle}>{S.planet(c.chain.starLord, lang)}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(c.chain.subLord, lang)}</td>
                <td style={tdStyle}>{S.planet(c.chain.subSubLord, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 style={{ ...sectionHeadingStyle, marginTop: '8px' }}>{tr(lang, '2. तात्कालिक शासक ग्रह (Ruling Planets)', '2. Ruling Planets (RP at Analysis Time)')}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '7px', fontSize: '9px' }}>
          <div style={cardStyle}><span>{tr(lang, 'दिन स्वामी', 'Day Lord')}:</span> <strong>{S.planet(rp.dayLord, lang)}</strong></div>
          <div style={cardStyle}><span>{tr(lang, 'चंद्र राशीश', 'Moon RL')}:</span> <strong>{S.planet(rp.moonSignLord, lang)}</strong></div>
          <div style={cardStyle}><span>{tr(lang, 'चंद्र नक्षत्रेश', 'Moon NL')}:</span> <strong>{S.planet(rp.moonStarLord, lang)}</strong></div>
          <div style={cardStyle}><span>{tr(lang, 'चंद्र उप-स्वामी', 'Moon SL')}:</span> <strong>{S.planet(rp.moonSubLord, lang)}</strong></div>
          <div style={cardStyle}><span>{tr(lang, 'लग्न राशीश', 'Asc RL')}:</span> <strong>{S.planet(rp.lagnaSignLord, lang)}</strong></div>
          <div style={cardStyle}><span>{tr(lang, 'लग्न नक्षत्रेश', 'Asc NL')}:</span> <strong>{S.planet(rp.lagnaStarLord, lang)}</strong></div>
          <div style={cardStyle}><span>{tr(lang, 'लग्न उप-स्वामी', 'Asc SL')}:</span> <strong>{S.planet(rp.lagnaSubLord, lang)}</strong></div>
        </div>
      </>
    );
  });

  // Page 83: KP 4-Fold Significators
  pushPage('kp-4fold', 'kp', 'केपी चतुःस्तरीय कार्येश (4-Fold House Significators)', 'KP 4-Fold House & Planet Significators', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. भाव कार्येश तालिका (A, B, C, D)', '1. 4-Fold House Significators (Levels A–D)')}</h3>
      <table style={{ ...tblStyle, fontSize: '8.5px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{tr(lang, 'भाव', 'H')}</th>
            <th style={thStyle}>{tr(lang, 'A (स्थित के नक्षत्र में)', 'A (Star of Occ)')}</th>
            <th style={thStyle}>{tr(lang, 'B (भाव में स्थित)', 'B (Occupants)')}</th>
            <th style={thStyle}>{tr(lang, 'C (स्वामी के नक्षत्र में)', 'C (Star of Owner)')}</th>
            <th style={thStyle}>{tr(lang, 'D (भाव स्वामी)', 'D (Owner)')}</th>
            <th style={thStyle}>{tr(lang, 'संयुक्त कार्येश', 'Combined')}</th>
          </tr>
        </thead>
        <tbody>
          {data.kpExtended.base.houseSignificators.map((hs) => (
            <tr key={hs.house}>
              <td style={{ ...tdStyle, fontWeight: 700 }}>{hs.house}</td>
              <td style={tdStyle}>{hs.levelA.map((p) => S.planetShort(p, lang)).join(', ') || '—'}</td>
              <td style={tdStyle}>{hs.levelB.map((p) => S.planetShort(p, lang)).join(', ') || '—'}</td>
              <td style={tdStyle}>{hs.levelC.map((p) => S.planetShort(p, lang)).join(', ') || '—'}</td>
              <td style={tdStyle}>{hs.levelD.map((p) => S.planetShort(p, lang)).join(', ')}</td>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{hs.combined.map((p) => S.planetShort(p, lang)).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '8px' }}>{tr(lang, '2. ग्रह कार्येश सारणी (KP Planet Significators)', '2. KP Planetary Significators')}</h3>
      <table style={{ ...tblStyle, fontSize: '8.5px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{tr(lang, 'KP भाव', 'KP House')}</th>
            <th style={thStyle}>{tr(lang, 'राशीश / नक्षत्रेश / उप-स्वामी', 'RL / NL / SL')}</th>
            <th style={thStyle}>{tr(lang, 'सक्रिय कार्येश भाव', 'Signified Houses')}</th>
          </tr>
        </thead>
        <tbody>
          {data.kpExtended.base.planets.map((pr) => (
            <tr key={pr.planet}>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(pr.planet, lang)}</td>
              <td style={tdStyle}>{pr.house}</td>
              <td style={tdStyle}>{S.planetShort(pr.chain.signLord, lang)} / {S.planetShort(pr.chain.starLord, lang)} / <strong>{S.planetShort(pr.chain.subLord, lang)}</strong></td>
              <td style={{ ...tdStyle, fontWeight: 700 }}>{pr.significators.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  ));

  // Page 84: KP 6-Fold Significators
  pushPage('kp-6fold', 'kp', 'केपी षट्-स्तरीय कार्येश सारणी (6-Fold Matrix S1–S6)', 'KP 6-Fold Significator Matrix (S1–S6)', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'षट्-स्तरीय भाव कार्येश (S1 से S6)', 'Six-Fold KP House Significators (S1–S6)')}</h3>
      <table style={{ ...tblStyle, fontSize: '8.5px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{tr(lang, 'भाव', 'H')}</th>
            <th style={thStyle}>S1</th>
            <th style={thStyle}>S2</th>
            <th style={thStyle}>S3</th>
            <th style={thStyle}>S4</th>
            <th style={thStyle}>S5</th>
            <th style={thStyle}>S6 (SL)</th>
            <th style={thStyle}>{tr(lang, 'संपूर्ण कार्येश', 'Combined')}</th>
          </tr>
        </thead>
        <tbody>
          {data.kpExtended.sixFold.map((row) => (
            <tr key={row.house}>
              <td style={{ ...tdStyle, fontWeight: 700 }}>{row.house}</td>
              <td style={tdStyle}>{row.s1.map((p) => S.planetShort(p, lang)).join(',') || '—'}</td>
              <td style={tdStyle}>{row.s2.map((p) => S.planetShort(p, lang)).join(',') || '—'}</td>
              <td style={tdStyle}>{row.s3.map((p) => S.planetShort(p, lang)).join(',') || '—'}</td>
              <td style={tdStyle}>{row.s4.map((p) => S.planetShort(p, lang)).join(',') || '—'}</td>
              <td style={tdStyle}>{row.s5.map((p) => S.planetShort(p, lang)).join(',') || '—'}</td>
              <td style={{ ...tdStyle, fontWeight: 700 }}>{row.s6.map((p) => S.planetShort(p, lang)).join(',')}</td>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{row.combined.map((p) => S.planetShort(p, lang)).join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  ));

  // Pages 85–93: KP 4-Step Theory for all 9 planets (1/page)
  data.kpExtended.fourStep.forEach((fs) => {
    const pLoc = S.planet(fs.planet, lang);
    const step2Loc = S.planet(fs.step2StarLord, lang);
    const step3Loc = S.planet(fs.step3SubLord, lang);
    const step4Loc = S.planet(fs.step4StarOfSub, lang);
    pushPage(
      `kp-4step-${fs.planet}`,
      'kp',
      `केपी 4-स्टेप सिद्धांत — ${pLoc}`,
      `KP 4-Step Theory — ${pLoc}`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {tr(lang, `${pLoc} का चतुर्विध कार्येश (4-Step Theory) विश्लेषण`, `4-Step Significator Breakdown for ${pLoc}`)}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
                {tr(lang, `Step 1: स्वयं ग्रह (${pLoc})`, `Step 1: Planet Self (${pLoc})`)}
              </strong>
              <p style={{ fontSize: '9.5px', margin: '5px 0 0' }}>
                {tr(lang, 'सक्रिय भाव:', 'Houses:')} <strong>{fs.step1SelfHouses.join(', ')}</strong>
              </p>
            </div>
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
                {tr(lang, `Step 2: नक्षत्र स्वामी (${step2Loc})`, `Step 2: Star Lord (${step2Loc})`)}
              </strong>
              <p style={{ fontSize: '9.5px', margin: '5px 0 0' }}>
                {tr(lang, 'प्रबल परिणाम भाव:', 'Primary Result Houses:')} <strong>{fs.step2Houses.join(', ')}</strong>
              </p>
            </div>
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
                {tr(lang, `Step 3: उप-स्वामी (${step3Loc})`, `Step 3: Sub-Lord (${step3Loc})`)}
              </strong>
              <p style={{ fontSize: '9.5px', margin: '5px 0 0' }}>
                {tr(lang, 'निर्णायक गुणवत्ता भाव:', 'Final Verdict Houses:')} <strong>{fs.step3Houses.join(', ')}</strong>
              </p>
            </div>
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
                {tr(lang, `Step 4: उप-स्वामी का नक्षत्रेश (${step4Loc})`, `Step 4: Star Lord of Sub (${step4Loc})`)}
              </strong>
              <p style={{ fontSize: '9.5px', margin: '5px 0 0' }}>
                {tr(lang, 'सहायक भाव:', 'Supporting Houses:')} <strong>{fs.step4Houses.join(', ')}</strong>
              </p>
            </div>
          </div>

          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB' }}>
            <strong style={{ color: '#8B1E1E', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
              {tr(lang, `शुद्ध KP कार्येश निष्कर्ष (${fs.netSignificators.join(', ')})`, `Net KP Signification (${fs.netSignificators.join(', ')})`)}
            </strong>
            <p style={{ fontSize: '9.8px', lineHeight: 1.6, margin: 0 }}>
              {lang === 'hi'
                ? `केपी पद्धति में ग्रह स्वयं स्रोत, नक्षत्र स्वामी फल और उप-स्वामी निर्णय करता है। अतः ${pLoc} अपनी दशा में मुख्य रूप से नक्षत्र स्वामी ${step2Loc} के भावों (${fs.step2Houses.join(', ')}) तथा उप-स्वामी ${step3Loc} के भावों (${fs.step3Houses.join(', ')}) के अनुसार परिणाम देगा।`
                : `In KP astrology, the planet acts as source, its Star Lord delivers results, and its Sub-Lord seals quality. Thus ${pLoc} manifests events of ${step2Loc} (${fs.step2Houses.join(', ')}) filtered through Sub-Lord ${step3Loc} (${fs.step3Houses.join(', ')}).`}
            </p>
          </div>
        </div>
      )
    );
  });

  // Pages 94–98: KP Domain Scores Chart + 11 Formula Windows
  pushPage('kp-scores-overview', 'kp', 'केपी (KP) जीवन क्षेत्र स्कोर एवं प्रमुख सूत्र', 'KP Domain Scores & Timing Formulas (Overview)', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. केपी जीवन क्षेत्र अनुकूलता सूचकांक', '1. KP Life-Domain Promise Scores')}</h3>
      <KpDomainScoresSvg windows={data.kpExtended.formulaWindows} lang={lang} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
        {data.kpExtended.formulaWindows.slice(0, 2).map((fw) => (
          <div key={fw.id} style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '10.5px' }}>
              <span>{lang === 'hi' ? fw.titleHi : fw.titleEn} ({fw.formula})</span>
              <span>{fw.score}%</span>
            </div>
            <p style={{ fontSize: '9.5px', margin: '4px 0' }}>{lang === 'hi' ? fw.verdictHi : fw.verdictEn}</p>
            <div style={{ fontSize: '9px', color: '#065F46', fontWeight: 600 }}>
              {tr(lang, 'प्रमुख समय अवधि:', 'Key Timing Windows:')} {lang === 'hi' ? fw.favorableDashaHi : fw.favorableDashaEn}
            </div>
          </div>
        ))}
      </div>
    </>
  ));

  for (let i = 2; i < data.kpExtended.formulaWindows.length; i += 3) {
    const slice = data.kpExtended.formulaWindows.slice(i, i + 3);
    pushPage(
      `kp-formulas-${i}`,
      'kp',
      `केपी (KP) सूत्र व फलित कालखंड (${i - 1}–${i + slice.length - 2})`,
      `KP Timing Formulas & Promise Analysis`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {tr(lang, 'केपी सूत्र आधारित घटना समय निर्धारण', 'KP Formula-Based Timing Windows')}
          </h3>
          {slice.map((fw) => (
            <div key={fw.id} style={{ ...cardStyle, padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '11px', marginBottom: '5px' }}>
                <span>{lang === 'hi' ? fw.titleHi : fw.titleEn} — [{fw.formula}]</span>
                <span style={{ color: fw.score >= 70 ? '#065F46' : '#8B1E1E' }}>{fw.score}%</span>
              </div>
              <div style={{ fontSize: '9px', color: '#5C4B3B', marginBottom: '5px' }}>
                {tr(lang, `भाव ${fw.cuspHouse}`, `Cusp ${fw.cuspHouse}`)} · {tr(lang, 'उप-स्वामी (SL)', 'Sub Lord')}: {S.planet(fw.subLord, lang)} · {tr(lang, 'सक्रिय कार्येश भाव', 'Signifies')}: {fw.subLordSignifies.join(', ')}
              </div>
              <p style={{ fontSize: '9.8px', lineHeight: 1.55, margin: '0 0 6px' }}>{lang === 'hi' ? fw.verdictHi : fw.verdictEn}</p>
              <div style={{ backgroundColor: '#FFF', padding: '6px 8px', borderRadius: '5px', border: '1px solid #E5D8BF', fontSize: '9px', color: '#065F46', fontWeight: 600 }}>
                {tr(lang, 'अनुकूल दशा कालखंड:', 'Favorable Dasha Periods:')} {lang === 'hi' ? fw.favorableDashaHi : fw.favorableDashaEn}
              </div>
            </div>
          ))}
        </div>
      )
    );
  }

  pushPage('kp-rp-guidance', 'kp', 'केपी शासक ग्रह एवं घटना सिद्धि मार्गदर्शन', 'KP Ruling Planets & Event Rectification Guide', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, 'केपी प्रश्न एवं घटना समय सिद्धि नियम', 'KP Event Confirmation & Timing Methodology')}
      </h3>
      <div style={cardStyle}>
        <p style={{ fontSize: '9.8px', lineHeight: 1.6, margin: 0 }}>
          {lang === 'hi'
            ? 'कृष्णमूर्ति पद्धति में किसी भी घटना की सिद्धि के लिए महादशा स्वामी (DBA), अंतर्दशा स्वामी और प्रत्यंतर्दशा स्वामी का उस भाव समूह के कार्येशों में शामिल होना आवश्यक है। साथ ही सूर्य और चंद्रमा के तात्कालिक गोचर को शासक ग्रहों (Ruling Planets) से मिलाने पर सटीक तिथि प्राप्त होती है।'
            : 'In Krishnamurti Paddhati, event manifestation requires the Dasha, Bhukti, and Antara lords to be significators of the target house group, synchronized with Sun/Moon transits matching Ruling Planets.'}
        </p>
      </div>
    </>
  ));

  // Pages 99–110: KP 12 Cusp Sub-Lord Detailed Pages (1/page)
  data.kpExtended.cuspPredictions.forEach((cp, idx) => {
    const cRow = data.kpExtended.base.cusps[idx];
    const hMeta = data.houses[idx];
    const hTopic = lang === 'hi' ? hMeta.nameHi : tr(lang, hMeta.nameHi, hMeta.nameEn);
    pushPage(
      `kp-cusp-${cp.house}`,
      'kp',
      `केपी भाव ${cp.house} उप-स्वामी (CSL) फलादेश`,
      `KP Cusp ${cp.house} Sub-Lord Analysis`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {tr(lang, `भाव ${cp.house} (${hTopic}) — KP उप-स्वामी निर्णय`, `House ${cp.house} (${hTopic}) — KP CSL Verdict`)}
          </h3>
          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', fontSize: '9.5px' }}>
            <div><span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{S.t('sign', lang)}</span><strong>{S.sign(cRow.chain.sign, lang)} ({formatDeg(cRow.degInSign)})</strong></div>
            <div><span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'नक्षत्रेश', 'Star Lord')}</span><strong>{S.planet(cRow.chain.starLord, lang)}</strong></div>
            <div><span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'उप-स्वामी (CSL)', 'Sub Lord (CSL)')}</span><strong style={{ color: '#8B1E1E' }}>{S.planet(cp.subLord, lang)}</strong></div>
            <div><span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'उप-उपस्वामी', 'SSL')}</span><strong>{S.planet(cRow.chain.subSubLord, lang)}</strong></div>
          </div>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '10.5px', display: 'block', marginBottom: '4px' }}>
              {tr(lang, `CSL कार्येश भाव: ${cp.signifies.join(', ')}`, `CSL Signified Houses: ${cp.signifies.join(', ')}`)}
            </strong>
            <p style={{ fontSize: '10px', lineHeight: 1.6, margin: 0 }}>{lang === 'hi' ? cp.summaryHi : cp.summaryEn}</p>
          </div>
          <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '10px', backgroundColor: '#FFFDF9' }}>
            <strong style={{ color: '#6E1414', fontSize: '10px', display: 'block', marginBottom: '4px' }}>
              {tr(lang, 'भाव के मुख्य विषय व पारशरी समन्वय', 'House Themes & Parashari Correlation')}
            </strong>
            <p style={{ fontSize: '9.5px', lineHeight: 1.55, margin: 0 }}>{lang === 'hi' ? hMeta.opportunitiesHi : hMeta.opportunitiesEn}</p>
          </div>
        </div>
      )
    );
  });

  /* =========================================================
     CHAPTER 8: JAIMINI SYSTEM, ARGALA (48 ROWS), SBC & KOTA (10 PAGES)
     ========================================================= */

  // Page 111: Chara Karakas, Karakamsha & Arudha Padas
  pushPage('jaimini-karakas', 'jaimini', 'जैमिनी चर कारक, कारकांश एवं आरूढ़ पद', 'Jaimini Chara Karakas, Karakamsha & Arudha Padas', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. अष्ट चर कारक (Atmakaraka to Darakaraka)', '1. Eight Jaimini Chara Karakas')}</h3>
      <table style={tblStyle}>
        <thead>
          <tr>
            <th style={thStyle}>{tr(lang, 'कारक', 'Karaka')}</th>
            <th style={thStyle}>{tr(lang, 'विवरण', 'Significance')}</th>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{S.t('sign', lang)}</th>
            <th style={thStyle}>{tr(lang, 'प्रभावी अंश', 'Effective Deg')}</th>
          </tr>
        </thead>
        <tbody>
          {data.jaiminiExtended.base.karakas.map((k) => (
            <tr key={k.code}>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{k.code}</td>
              <td style={tdStyle}>{lang === 'hi' ? k.nameHi : k.nameEn}</td>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(k.planet, lang)}</td>
              <td style={tdStyle}>{S.sign(k.sign, lang)}</td>
              <td style={tdStyle}>{k.effectiveDeg.toFixed(2)}°</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', marginTop: '4px' }}>
        <strong style={{ color: '#6E1414', fontSize: '10px' }}>
          {tr(lang, 'कारकांश लग्न', 'Karakamsha')}: {S.sign(data.jaiminiExtended.karakamshaSign, lang)} • {tr(lang, 'उपपद (UL)', 'Upapada (UL)')}: {S.sign(data.jaiminiExtended.upapadaSign, lang)}
        </strong>
      </div>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '4px' }}>{tr(lang, '2. द्वादश आरूढ़ पद (AL से UL)', '2. Twelve Arudha Padas (AL to UL)')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', fontSize: '9px' }}>
        {data.jaiminiExtended.base.arudhas.map((a) => (
          <div key={a.code} style={{ ...cardStyle, padding: '6px 8px' }}>
            <strong style={{ color: '#6E1414' }}>{a.code}</strong> ({tr(lang, `भा.${a.house}`, `H${a.house}`)}) → <strong>{S.sign(a.sign, lang)}</strong> ({tr(lang, `भा.${a.houseFromLagna}`, `H${a.houseFromLagna}`)})
          </div>
        ))}
      </div>
    </>
  ));

  // Page 112: Rashi Drishti Matrix
  pushPage('jaimini-rashi-drishti', 'jaimini', 'जैमिनी राशि दृष्टि सारणी एवं कारकांश फल', 'Jaimini Rashi Drishti & Karakamsha Synthesis', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'द्वादश राशि दृष्टि चक्र (Jaimini Sign Aspects)', '12-Sign Jaimini Rashi Drishti Table')}</h3>
      <table style={tblStyle}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('sign', lang)}</th>
            <th style={thStyle}>{tr(lang, 'राशि स्वभाव', 'Modality')}</th>
            <th style={thStyle}>{tr(lang, 'राशि दृष्टि प्राप्त राशियाँ', 'Signs Aspected')}</th>
            <th style={thStyle}>{tr(lang, 'स्थित ग्रह', 'Planets Placed')}</th>
          </tr>
        </thead>
        <tbody>
          {data.jaiminiExtended.rashiDrishti.map((rd) => {
            const mod = rd.sign % 3 === 1 ? tr(lang, 'चर', 'Movable') : rd.sign % 3 === 2 ? tr(lang, 'स्थिर', 'Fixed') : tr(lang, 'द्विस्वभाव', 'Dual');
            const pls = Object.values(Planet).filter((p) => chart.planets[p].sign === rd.sign);
            return (
              <tr key={rd.sign}>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{S.sign(rd.sign, lang)}</td>
                <td style={tdStyle}>{mod}</td>
                <td style={tdStyle}>{rd.aspectsSigns.map((s) => S.sign(s, lang)).join(', ')}</td>
                <td style={tdStyle}>{pls.length ? pls.map((p) => S.planetShort(p, lang)).join(', ') : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  ));

  // Pages 113–114: Chara Dasha
  [0, 6].forEach((offset, idx) => {
    const slice = data.jaiminiExtended.base.charaDasha.slice(offset, offset + 6);
    pushPage(
      `jaimini-chara-${idx}`,
      'jaimini',
      `जैमिनी चर दशा एवं राशि फल (${idx + 1}/2)`,
      `Jaimini Chara Dasha Timeline (${idx + 1}/2)`,
      () => (
        <>
          <h3 style={sectionHeadingStyle}>
            {tr(lang, `जैमिनी चर महादशा (${offset + 1}–${offset + slice.length})`, `Jaimini Chara Mahadasha Periods (${offset + 1}–${offset + slice.length})`)}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {slice.map((cd, cIdx) => {
              const pls = Object.values(Planet).filter((p) => chart.planets[p].sign === cd.sign);
              const cdSign = S.sign(cd.sign, lang);
              const cdLord = S.planet(signLordOf(cd.sign), lang);
              return (
                <div key={cIdx} style={{ ...cardStyle, backgroundColor: cd.isCurrent ? '#FEF3C7' : '#FAF6EE' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '10.5px' }}>
                    <span>{cdSign} ({tr(lang, `${cd.years} वर्ष`, `${cd.years} Yrs`)}) {cd.isCurrent ? `• ${S.t('running', lang)}` : ''}</span>
                    <span>{formatDate(cd.startDate)} – {formatDate(cd.endDate)} ({tr(lang, `आयु ${cd.startAge}–${cd.endAge}`, `Age ${cd.startAge}–${cd.endAge}`)})</span>
                  </div>
                  <p style={{ fontSize: '9.5px', margin: '4px 0 0' }}>
                    {lang === 'hi'
                      ? `${cdSign} के स्वामी ${cdLord} हैं। इस राशि में स्थित ग्रह: ${pls.length ? pls.map((p) => S.planet(p, lang)).join(', ') : 'कोई नहीं (राशि दृष्टि प्रभावी)'}।`
                      : `Ruled by ${cdLord}. Occupants: ${pls.length ? pls.map((p) => S.planet(p, lang)).join(', ') : tr(lang, 'कोई नहीं', 'None')}.`}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )
    );
  });

  // Pages 115–118: Complete 48-Row Sign Argala & Virodhargala Matrix (12 rows/page)
  for (let i = 0; i < data.jaiminiExtended.argalaMatrix.length; i += 12) {
    const slice = data.jaiminiExtended.argalaMatrix.slice(i, i + 12);
    const pageIdx = Math.floor(i / 12) + 1;
    pushPage(
      `jaimini-argala-${pageIdx}`,
      'jaimini',
      `जैमिनी अर्गला एवं विरोधार्गला चक्र (${pageIdx}/4)`,
      `Jaimini Sign Argala & Virodhargala (${pageIdx}/4)`,
      () => (
        <>
          <h3 style={sectionHeadingStyle}>
            {tr(lang, `राशि अर्गला एवं विरोधार्गला सारणी (पंक्ति ${i + 1}–${i + slice.length})`, `Sign Argala & Virodhargala Matrix (Rows ${i + 1}–${i + slice.length})`)}
          </h3>
          <table style={{ ...tblStyle, fontSize: '8.5px' }}>
            <thead>
              <tr>
                <th style={thStyle}>{S.t('sign', lang)}</th>
                <th style={thStyle}>{tr(lang, 'अर्गला स्थान', 'Argala')}</th>
                <th style={thStyle}>{tr(lang, 'अर्गला ग्रह', 'Argala Planets')}</th>
                <th style={thStyle}>{tr(lang, 'विरोधार्गला', 'Obstruction')}</th>
                <th style={thStyle}>{tr(lang, 'बाधक ग्रह', 'Obs Planets')}</th>
                <th style={thStyle}>{tr(lang, 'निष्कर्ष', 'Net Status')}</th>
              </tr>
            </thead>
            <tbody>
              {slice.map((row, rIdx) => (
                <tr key={rIdx}>
                  <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{S.sign(row.sign, lang)}</td>
                  <td style={tdStyle}>{row.argalaHouseNo} ({S.sign(row.argalaSign, lang).slice(0, 4)})</td>
                  <td style={tdStyle}>{row.argalaPlanets.map((p) => S.planetShort(p, lang)).join(', ') || '—'}</td>
                  <td style={tdStyle}>{row.obstructionHouseNo} ({S.sign(row.obstructionSign, lang).slice(0, 4)})</td>
                  <td style={tdStyle}>{row.obstructionPlanets.map((p) => S.planetShort(p, lang)).join(', ') || '—'}</td>
                  <td style={tdStyle}>{lang === 'hi' ? row.netStatusHi : row.netStatusEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )
    );
  }

  // Page 119: Sarvatobhadra Chakra
  pushPage('sarvatobhadra', 'chakras', 'सर्वतोभद्र चक्र (9×9 नक्षत्र वेध विश्लेषण)', 'Sarvatobhadra Chakra & Nakshatra Vedha', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'सर्वतोभद्र चक्र (जन्म एवं तात्कालिक गोचर ग्रह)', 'Sarvatobhadra Chakra (Natal & Transit Overlay)')}</h3>
      <SarvatobhadraGridSvg chakras={data.chakras} lang={lang} />
      <div style={cardStyle}>
        <strong style={{ color: '#6E1414', fontSize: '10px' }}>{tr(lang, 'संकेत एवं विश्लेषण:', 'Legend & Interpretation:')}</strong>
        <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '4px 0 0' }}>
          {lang === 'hi'
            ? `हरा अक्षर = जन्म ग्रह • लाल (*) = गोचर ग्रह। ${data.chakras.sbcSummaryHi}`
            : `Green = Natal Planets • Red (*) = Transit Planets. ${data.chakras.sbcSummaryEn}`}
        </p>
      </div>
    </>
  ));

  // Page 120: Kota Chakra
  pushPage('kota-chakra', 'chakras', 'कोट चक्र (दुर्ग रक्षा एवं गोचर प्रभाव)', 'Kota Chakra (Fortress Transit Shield)', () => (
    <>
      <h3 style={sectionHeadingStyle}>
        {tr(lang, `कोट चक्र — सुरक्षा सूचकांक: ${100 - data.chakras.kotaVulnerabilityScore}%`, `Kota Chakra — Shield Index: ${100 - data.chakras.kotaVulnerabilityScore}%`)}
      </h3>
      <KotaChakraSvg chakras={data.chakras} lang={lang} />
      <table style={{ ...tblStyle, marginTop: '6px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{tr(lang, 'दुर्ग स्तर', 'Kota Zone')}</th>
            <th style={thStyle}>{tr(lang, 'जन्म ग्रह', 'Natal Planets')}</th>
            <th style={thStyle}>{tr(lang, 'गोचर ग्रह', 'Transit Planets')}</th>
          </tr>
        </thead>
        <tbody>
          {data.chakras.kotaZones.map((kz) => (
            <tr key={kz.zone}>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414' }}>{lang === 'hi' ? kz.zoneHi : kz.zoneEn}</td>
              <td style={tdStyle}>{kz.natalPlanets.length ? kz.natalPlanets.map((p) => S.planet(p, lang)).join(', ') : '—'}</td>
              <td style={tdStyle}>{kz.transitPlanets.length ? kz.transitPlanets.map((p) => S.planet(p, lang)).join(', ') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  ));

  /* =========================================================
     CHAPTER 9: BHRIGU NANDI NADI (BNN) & PROGRESSIONS (10 PAGES)
     ========================================================= */

  // Page 121: BNN 4 Directional Cross Groups
  pushPage('bnn-directions', 'bnn', 'भृगु नंदी नाड़ी — चतुर्दिशा त्रिकोण समूह', 'Bhrigu Nandi Nadi — Directional Trine Groups', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'पूर्व, दक्षिण, पश्चिम व उत्तर दिशा नाड़ी समूह', 'East, South, West & North Directional Trine Charts')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        {data.bnnExtended.groups.map((grp) => (
          <div key={grp.id} style={cardStyle}>
            <div style={{ fontWeight: 700, color: '#6E1414', fontSize: '10.5px' }}>{lang === 'hi' ? grp.directionHi : grp.directionEn}</div>
            <div style={{ fontSize: '9px', color: '#8B1E1E', marginBottom: '6px' }}>{lang === 'hi' ? grp.tattvaHi : grp.tattvaEn}</div>
            <div style={{ fontSize: '9.5px', backgroundColor: '#FFF', padding: '8px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
              {grp.planets.length > 0
                ? grp.planets.map((pl) => `${S.planet(pl.planet, lang)} (${S.sign(pl.sign, lang)} ${pl.degInSign.toFixed(1)}°)`).join(' → ')
                : tr(lang, 'कोई ग्रह नहीं', 'No Planets Placed')}
            </div>
          </div>
        ))}
      </div>
    </>
  ));

  // Page 122: BNN Degree Sequence
  pushPage('bnn-degrees', 'bnn', 'भृगु नंदी नाड़ी — अंश क्रम श्रृंखला', 'BNN Planetary Degree Sequence & Links', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'अंश क्रम (0° से 30° आरोही क्रम)', 'Ascending Planetary Degree Sequence (0°–30°)')}</h3>
      <table style={tblStyle}>
        <thead>
          <tr>
            <th style={thStyle}>#</th>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{S.t('sign', lang)}</th>
            <th style={thStyle}>{S.t('degree', lang)}</th>
            <th style={thStyle}>{tr(lang, 'नाड़ी त्रिकोण दिशा', 'Directional Trine')}</th>
          </tr>
        </thead>
        <tbody>
          {data.bnnExtended.degreeRanking.map((dr, idx) => {
            const grp = data.bnnExtended.groups.find((g) => g.signs.includes(dr.sign))!;
            return (
              <tr key={dr.planet}>
                <td style={tdStyle}>{idx + 1}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(dr.planet, lang)}</td>
                <td style={tdStyle}>{S.sign(dr.sign, lang)}</td>
                <td style={tdStyle}>{formatDeg(dr.degInSign)}</td>
                <td style={tdStyle}>{lang === 'hi' ? grp.directionHi : grp.directionEn}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  ));

  // Pages 123–126: BNN Nadi Combinations (4 pages covering all 5 major planet strings)
  data.bnnExtended.trineStrings.slice(0, 4).forEach((ts, idx) => {
    const bpName = S.planet(ts.basePlanet, lang);
    pushPage(
      `bnn-string-${idx}`,
      'bnn',
      `भृगु नंदी नाड़ी सूत्र — ${bpName} श्रृंखला`,
      `BNN Nadi Combinations — ${bpName} String`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {bpName} — {tr(lang, 'नाड़ी योग व फलित व्याख्या', 'Nadi Trine & Next-Sign Interpretation')}
          </h3>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '11px' }}>
              {tr(lang, 'संबंधित ग्रह श्रृंखला:', 'Linked Planets:')}{' '}
              {ts.relatedPlanets.length ? ts.relatedPlanets.map((p) => S.planet(p, lang)).join(' + ') : tr(lang, 'स्वतंत्र', 'Independent')}
            </strong>
            <p style={{ fontSize: '10px', lineHeight: 1.65, margin: '8px 0 0' }}>{lang === 'hi' ? ts.meaningHi : ts.meaningEn}</p>
          </div>
          {idx === 3 && data.bnnExtended.trineStrings[4] && (
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '11px' }}>
                {S.planet(data.bnnExtended.trineStrings[4].basePlanet, lang)} —{' '}
                {data.bnnExtended.trineStrings[4].relatedPlanets.map((p) => S.planet(p, lang)).join(' + ') || '—'}
              </strong>
              <p style={{ fontSize: '10px', lineHeight: 1.65, margin: '6px 0 0' }}>
                {lang === 'hi' ? data.bnnExtended.trineStrings[4].meaningHi : data.bnnExtended.trineStrings[4].meaningEn}
              </p>
            </div>
          )}
        </div>
      )
    );
  });

  // Pages 127–130: BNN Jeeva & Karma Progressions (2 pages Jeeva + 2 pages Karma)
  [0, 4].forEach((offset, idx) => {
    pushPage(`bnn-jeeva-${idx}`, 'bnn', `BNN जीव (गुरु) संचरण चक्र (${idx + 1}/2)`, `BNN Jeeva (Jupiter) Progression (${idx + 1}/2)`, () => (
      <>
        <h3 style={sectionHeadingStyle}>{tr(lang, 'बृहस्पति 12-वर्षीय जीव संचरण तालिका', 'Jupiter 12-Year Jeeva Progression Cycle')}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {data.bnnExtended.jeevaProgressions.slice(offset, offset + 4).map((jp, jIdx) => (
            <div key={jIdx} style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
                {tr(lang, `आयु ${jp.ageRange}`, `Age ${jp.ageRange}`)} • {S.sign(jp.sign, lang)}
              </strong>
              <p style={{ fontSize: '9.5px', margin: '4px 0 0' }}>{lang === 'hi' ? jp.themeHi : jp.themeEn}</p>
            </div>
          ))}
        </div>
      </>
    ));
  });

  [0, 6].forEach((offset, idx) => {
    pushPage(`bnn-karma-${idx}`, 'bnn', `BNN कर्म (शनि) संचरण चक्र (${idx + 1}/2)`, `BNN Karma (Saturn) Progression (${idx + 1}/2)`, () => (
      <>
        <h3 style={sectionHeadingStyle}>{tr(lang, 'शनि ढाई-वर्षीय कर्म संचरण तालिका', 'Saturn 2.5-Year Karma Progression Cycle')}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          {data.bnnExtended.karmaProgressions.slice(offset, offset + 6).map((kpItem, kIdx) => (
            <div key={kIdx} style={cardStyle}>
              <strong style={{ color: '#6E1414', fontSize: '10px' }}>
                {tr(lang, `आयु ${kpItem.ageRange}`, `Age ${kpItem.ageRange}`)} • {S.sign(kpItem.sign, lang)}
              </strong>
              <p style={{ fontSize: '9.5px', margin: '3px 0 0' }}>{lang === 'hi' ? kpItem.themeHi : kpItem.themeEn}</p>
            </div>
          ))}
        </div>
      </>
    ));
  });

  /* =========================================================
     CHAPTER 10: LAL KITAB ANALYSIS & 60-YEAR CYCLE (6 PAGES)
     ========================================================= */

  // Page 131: Lal Kitab Fixed Chart (Aries=1) + Status
  pushPage('lk-chart', 'lalkitab', 'लाल किताब कुंडली (कालपुरुष) एवं पक्का घर विचार', 'Lal Kitab Chart & Pakka Ghar Overview', () => {
    const lkView = { lagnaSign: 1, signs: Object.fromEntries(Object.values(Planet).map((p) => [p, chart.houseOf(p)])) as Record<Planet, number> };
    return (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '12px', alignItems: 'center' }}>
          <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px', backgroundColor: '#FFFDF9' }}>
            <ChartComp view={lkView} lang={lang} title={tr(lang, 'लाल किताब चक्र', 'Lal Kitab Chart')} compact />
          </div>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '11px', display: 'block', marginBottom: '5px' }}>
              {tr(lang, 'लाल किताब विशेष जांच', 'Lal Kitab Key Diagnostics')}
            </strong>
            <div style={{ fontSize: '9.5px', lineHeight: 1.6 }}>
              <div><strong>{tr(lang, 'अंधी कुंडली योग:', 'Blind Chart Status:')}</strong> {data.lalKitab.isBlindChart ? tr(lang, 'प्रभाव सक्रिय (सचेत रहें)', 'Active (Caution)') : tr(lang, 'नहीं (स्पष्ट दृष्टि)', 'Clear')}</div>
              <div><strong>{tr(lang, 'सुप्त ग्रह (Sleeping Planets):', 'Sleeping Planets:')}</strong> {data.lalKitab.rows.filter((r) => r.isSleeping).map((r) => S.planet(r.planet, lang)).join(', ') || tr(lang, 'कोई नहीं', 'None')}</div>
              <div><strong>{tr(lang, 'नेक (शुभ) ग्रह:', 'Benefic (Nek) Planets:')}</strong> {data.lalKitab.rows.filter((r) => r.natureEn.startsWith('Nek')).map((r) => S.planet(r.planet, lang)).join(', ') || '—'}</div>
            </div>
          </div>
        </div>
      </>
    );
  });

  // Pages 132–133: Lal Kitab 9 Planets (5 + 4)
  [0, 5].forEach((offset, idx) => {
    const slice = data.lalKitab.rows.slice(offset, offset + 5);
    pushPage(`lk-planets-${idx}`, 'lalkitab', `लाल किताब ग्रह फलादेश व उपाय (${idx + 1}/2)`, `Lal Kitab Planet Readings (${idx + 1}/2)`, () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h3 style={sectionHeadingStyle}>{tr(lang, 'ग्रह अनुसार लाल किताब विश्लेषण व सरल उपाय', 'Lal Kitab House Placement & Remedies')}</h3>
        {slice.map((r) => (
          <div key={r.planet} style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '10.5px' }}>
              <span>{S.planet(r.planet, lang)} — {tr(lang, `भाव ${r.house}`, `House ${r.house}`)}</span>
              <span style={{ color: '#8B1E1E' }}>{lang === 'hi' ? r.natureHi : r.natureEn}</span>
            </div>
            <p style={{ fontSize: '9.5px', margin: '3px 0' }}>{lang === 'hi' ? r.noteHi : r.noteEn}</p>
            <div style={{ fontSize: '9px', color: '#065F46', fontWeight: 600 }}>
              {tr(lang, 'उपाय:', 'Upay:')} {lang === 'hi' ? r.upayHi : r.upayEn}
            </div>
          </div>
        ))}
      </div>
    ));
  });

  // Page 134: Lal Kitab Aspects & 4 Karmic Rins
  pushPage('lk-rins', 'lalkitab', 'लाल किताब दृष्टि एवं कर्म ऋण (Rins) निवारण', 'Lal Kitab Aspects & Karmic Debts (Rins)', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. लाल किताब भाव दृष्टि सारणी', '1. Lal Kitab House Drishti Table')}</h3>
      <table style={{ ...tblStyle, fontSize: '9px' }}>
        <thead>
          <tr>
            <th style={thStyle}>{S.t('planet', lang)}</th>
            <th style={thStyle}>{tr(lang, 'स्थित खाना', 'Placed House')}</th>
            <th style={thStyle}>{tr(lang, 'दृष्टि खाना', 'Aspecting Houses')}</th>
            <th style={thStyle}>{tr(lang, 'सुप्त स्थिति', 'Sleeping')}</th>
          </tr>
        </thead>
        <tbody>
          {data.lalKitab.rows.map((r) => (
            <tr key={r.planet}>
              <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(r.planet, lang)}</td>
              <td style={tdStyle}>{r.house}</td>
              <td style={tdStyle}>{r.aspectingHouses.join(', ')}</td>
              <td style={tdStyle}>{r.isSleeping ? tr(lang, 'सुप्त', 'Sleeping') : tr(lang, 'जाग्रत', 'Awake')}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>{tr(lang, '2. लाल किताब कर्म ऋण विश्लेषण', '2. Lal Kitab Karmic Rins')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {data.lalKitab.rins.map((rin, idx) => (
          <div key={idx} style={{ border: rin.triggered ? '1px solid #FCA5A5' : '1px solid #86EFAC', backgroundColor: rin.triggered ? '#FEF2F2' : '#ECFDF5', borderRadius: '7px', padding: '8px', fontSize: '9px' }}>
            <div style={{ fontWeight: 700, color: '#6E1414' }}>
              {lang === 'hi' ? rin.nameHi : rin.nameEn} — {rin.triggered ? tr(lang, 'सक्रिय', 'Triggered') : tr(lang, 'प्रभाव नहीं', 'Clear')}
            </div>
            <p style={{ margin: '3px 0' }}>{lang === 'hi' ? rin.reasonHi : rin.reasonEn}</p>
            <div style={{ fontWeight: 600 }}>{lang === 'hi' ? rin.remedyHi : rin.remedyEn}</div>
          </div>
        ))}
      </div>
    </>
  ));

  // Pages 135–136: Lal Kitab 60-Year Varshaphal Cycle (1–30 and 31–60)
  const lkCycleRows = (startAge: number) =>
    Array.from({ length: 30 }, (_, idx) => {
      const age = startAge + idx;
      const shift = (age - 1) % 12;
      const sunH = ((chart.houseOf(Planet.sun) - 1 + shift) % 12) + 1;
      const jupH = ((chart.houseOf(Planet.jupiter) - 1 + shift) % 12) + 1;
      const satH = ((chart.houseOf(Planet.saturn) - 1 + shift) % 12) + 1;
      return { age, activeHouse: (shift % 12) + 1, sunH, jupH, satH };
    });

  [1, 31].forEach((startAge, idx) => {
    const rows = lkCycleRows(startAge);
    pushPage(`lk-varsha-${idx}`, 'lalkitab', `लाल किताब वर्षफल आयु तालिका (${startAge}–${startAge + 29} वर्ष)`, `Lal Kitab Varshaphal Ages (${startAge}–${startAge + 29})`, () => (
      <>
        <h3 style={sectionHeadingStyle}>{tr(lang, `लाल किताब वार्षिक चक्र (आयु ${startAge} से ${startAge + 29})`, `Lal Kitab Annual Progression (Ages ${startAge}–${startAge + 29})`)}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          {[rows.slice(0, 15), rows.slice(15, 30)].map((half, hIdx) => (
            <table key={hIdx} style={{ ...tblStyle, fontSize: '8.5px', textAlign: 'center' }}>
              <thead>
                <tr>
                  <th style={thStyle}>{tr(lang, 'वर्ष', 'Age')}</th>
                  <th style={thStyle}>{tr(lang, 'प्रमुख खाना', 'Key H')}</th>
                  <th style={thStyle}>{S.planetShort(Planet.sun, lang)}</th>
                  <th style={thStyle}>{S.planetShort(Planet.jupiter, lang)}</th>
                  <th style={thStyle}>{S.planetShort(Planet.saturn, lang)}</th>
                </tr>
              </thead>
              <tbody>
                {half.map((r) => (
                  <tr key={r.age}>
                    <td style={{ ...tdStyle, fontWeight: 700 }}>{r.age}</td>
                    <td style={tdStyle}>{r.activeHouse}</td>
                    <td style={tdStyle}>{r.sunH}</td>
                    <td style={tdStyle}>{r.jupH}</td>
                    <td style={tdStyle}>{r.satH}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      </>
    ));
  });

  /* =========================================================
     CHAPTER 11: 5-YEAR TAJIKA VARSHAPHAL (25 PAGES = 5 YRS × 5 PGS)
     ========================================================= */

  data.varshaphal5Years.forEach((yv) => {
    const va = yv.analysis;
    const yr = va.targetYear;
    const vc = va.varshaChart;

    // Year Page 1: Solar Return Chart + Muntha + Varshesha + Tajika Yogas
    pushPage(`varsha-${yr}-1`, 'varshaphal', `ताजिक वर्षफल ${yr} (1/5) — वर्ष कुंडली व मुंथा`, `Tajika Varshaphal ${yr} (1/5) — Chart & Muntha`, () => (
      <>
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '12px', alignItems: 'center' }}>
          <div style={{ border: '1px solid #D4AF37', borderRadius: '8px', padding: '6px', backgroundColor: '#FFFDF9' }}>
            <ChartComp view={lagnaView(vc)} lang={lang} title={tr(lang, `वर्ष कुंडली ${yr}`, `Varsha ${yr}`)} compact />
          </div>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '11px', display: 'block', marginBottom: '5px' }}>
              {tr(lang, `वर्ष प्रवेश सारांश (${yr} • आयु ${va.completedAge} वर्ष)`, `Solar Return Summary (${yr} • Age ${va.completedAge})`)}
            </strong>
            <div style={{ fontSize: '9.5px', lineHeight: 1.65 }}>
              <div><strong>{tr(lang, 'वर्ष प्रवेश:', 'Solar Return:')}</strong> {formatDate(va.solarReturnUtc)}</div>
              <div><strong>{tr(lang, 'वर्ष लग्न:', 'Varsha Lagna:')}</strong> {S.sign(vc.lagnaSign, lang)} ({formatDeg(vc.lagnaLon % 30)})</div>
              <div><strong>{tr(lang, 'मुंथा:', 'Muntha:')}</strong> {S.sign(va.munthaSign, lang)} ({tr(lang, `भाव ${va.munthaHouse}`, `H${va.munthaHouse}`)})</div>
              <div><strong>{tr(lang, 'वर्षेश:', 'Varshesha:')}</strong> {S.planet(va.varshaLord, lang)}</div>
            </div>
          </div>
        </div>
        <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>{tr(lang, 'प्रमुख ताजिक योग एवं पंचवर्गीय बल', 'Tajika Yogas & Pancha-Vargiya Bala')}</h3>
        {va.tajikaYogas.map((ty, i) => (
          <div key={i} style={{ ...cardStyle, backgroundColor: '#ECFDF5', borderColor: '#86EFAC' }}>
            <strong style={{ color: '#065F46', fontSize: '10px' }}>{lang === 'hi' ? ty.nameHi : ty.nameEn}</strong>
            <p style={{ fontSize: '9.5px', margin: '3px 0 0' }}>{lang === 'hi' ? ty.descHi : ty.descEn}</p>
          </div>
        ))}
      </>
    ));

    // Year Page 2: Annual Planet Table & 14 Sahams
    pushPage(`varsha-${yr}-2`, 'varshaphal', `ताजिक वर्षफल ${yr} (2/5) — ग्रह स्पष्ट व 14 सहम`, `Tajika Varshaphal ${yr} (2/5) — Planets & 14 Sahams`, () => (
      <>
        <h3 style={sectionHeadingStyle}>{tr(lang, `${yr} वर्ष कुंडली ग्रह तालिका`, `${yr} Annual Planetary Table`)}</h3>
        <table style={{ ...tblStyle, fontSize: '8.5px' }}>
          <thead>
            <tr>
              <th style={thStyle}>{S.t('planet', lang)}</th>
              <th style={thStyle}>{S.t('sign', lang)}</th>
              <th style={thStyle}>{S.t('degree', lang)}</th>
              <th style={thStyle}>{S.t('house', lang)}</th>
              <th style={thStyle}>{S.t('status', lang)}</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(Planet).map((p) => {
              const pos = vc.planets[p];
              return (
                <tr key={p}>
                  <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(p, lang)}</td>
                  <td style={tdStyle}>{S.sign(pos.sign, lang)}</td>
                  <td style={tdStyle}>{formatDeg(pos.degInSign)}</td>
                  <td style={tdStyle}>{vc.houseOf(p)}</td>
                  <td style={tdStyle}>{S.dignity(dignityOf(p, pos.sign), lang)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>{tr(lang, 'चतुर्दश ताजिक सहम (14 Sahams)', 'Fourteen Tajika Sahams')}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px', fontSize: '8.5px' }}>
          {yv.all14Sahams.map((sh) => (
            <div key={sh.id} style={{ ...cardStyle, padding: '5px 8px', display: 'flex', justifyContent: 'space-between' }}>
              <strong>{lang === 'hi' ? sh.nameHi : sh.nameEn}</strong>
              <span>{S.sign(sh.sign, lang)} ({tr(lang, `भा.${sh.house}`, `H${sh.house}`)})</span>
            </div>
          ))}
        </div>
      </>
    ));

    // Year Page 3 & 4: 16 Domain Forecasts (8 + 8)
    [0, 8].forEach((offset, pIdx) => {
      pushPage(`varsha-${yr}-${pIdx + 3}`, 'varshaphal', `ताजिक वर्षफल ${yr} (${pIdx + 3}/5) — वार्षिक फलादेश`, `Tajika Varshaphal ${yr} (${pIdx + 3}/5) — Area Forecasts`, () => (
        <>
          <h3 style={sectionHeadingStyle}>
            {tr(lang, `${yr} वार्षिक जीवन क्षेत्र फल (${offset + 1}–${offset + 8})`, `${yr} Annual Domain Forecasts (${offset + 1}–${offset + 8})`)}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            {yv.domainForecasts.slice(offset, offset + 8).map((df, i) => (
              <div key={i} style={cardStyle}>
                <strong style={{ color: '#6E1414', fontSize: '9.5px', display: 'block', marginBottom: '3px' }}>
                  {offset + i + 1}. {lang === 'hi' ? df.titleHi : df.titleEn}
                </strong>
                <p style={{ fontSize: '8.8px', lineHeight: 1.45, margin: 0 }}>{lang === 'hi' ? df.textHi : df.textEn}</p>
              </div>
            ))}
          </div>
        </>
      ));
    });

    // Year Page 5: 12-Month Breakdown Table
    pushPage(`varsha-${yr}-5`, 'varshaphal', `ताजिक वर्षफल ${yr} (5/5) — द्वादश मासिक फल`, `Tajika Varshaphal ${yr} (5/5) — 12-Month Breakdown`, () => (
      <>
        <h3 style={sectionHeadingStyle}>{tr(lang, `${yr} सौर मासिक फल एवं मुंथा संचरण`, `${yr} Solar Monthly Breakdown`)}</h3>
        <table style={{ ...tblStyle, fontSize: '8.5px' }}>
          <thead>
            <tr>
              <th style={thStyle}>{tr(lang, 'मास', 'Mo')}</th>
              <th style={thStyle}>{tr(lang, 'अवधि', 'Period')}</th>
              <th style={thStyle}>{tr(lang, 'सक्रिय भाव', 'Active House')}</th>
              <th style={thStyle}>{tr(lang, 'स्वामी', 'Lord')}</th>
              <th style={thStyle}>{tr(lang, 'मासिक मार्गदर्शन', 'Monthly Guidance')}</th>
            </tr>
          </thead>
          <tbody>
            {va.monthlyForecast.map((mf) => (
              <tr key={mf.monthNo}>
                <td style={{ ...tdStyle, fontWeight: 700 }}>{mf.monthNo}</td>
                <td style={tdStyle}>{formatDate(mf.start)}–{formatDate(mf.end)}</td>
                <td style={{ ...tdStyle, textAlign: 'center', fontWeight: 700 }}>{mf.activeHouse}</td>
                <td style={tdStyle}>{S.planet(mf.lord, lang)}</td>
                <td style={tdStyle}>{lang === 'hi' ? mf.themeHi : mf.themeEn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </>
    ));
  });

  /* =========================================================
     CHAPTER 12: VEDIC NUMEROLOGY & LO-SHU GRID DOSSIER (17 PAGES)
     ========================================================= */

  const num = data.numerology;
  const vedicGridCounts: Record<number, number> = { ...num.loShuCounts };
  vedicGridCounts[num.mulank] = (vedicGridCounts[num.mulank] ?? 0) + 1;

  // Page 162: Core Numbers & Grids
  pushPage('num-core', 'numerology', 'वैदिक अंकज्योतिष एवं लो शू ग्रिड (मूल अंक)', 'Numerology Core Numbers & Lo Shu Grids', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. मुख्य जन्म एवं नाम अंक तालिका', '1. Core Birth & Name Numerology Numbers')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', fontSize: '9.5px' }}>
        <div style={cardStyle}><span>{tr(lang, 'मूलांक (Driver)', 'Mulank (Driver)')}:</span> <strong style={{ fontSize: '14px', color: '#6E1414' }}>{num.mulank}</strong></div>
        <div style={cardStyle}><span>{tr(lang, 'भाग्यांक (Destiny)', 'Bhagyank (Destiny)')}:</span> <strong style={{ fontSize: '14px', color: '#6E1414' }}>{num.bhagyank}</strong></div>
        <div style={cardStyle}><span>{tr(lang, 'कुआ अंक (Kua)', 'Kua Number')}:</span> <strong style={{ fontSize: '14px', color: '#6E1414' }}>{num.kuaNumber}</strong></div>
        <div style={cardStyle}><span>{tr(lang, 'कैल्डियन नामांक', 'Chaldean Name')}:</span> <strong>{num.chaldeanCompound} → {num.chaldeanNameTotal}</strong></div>
        <div style={cardStyle}><span>{tr(lang, 'पाइथागोरियन नामांक', 'Pythagorean Name')}:</span> <strong>{num.pythagoreanNameTotal}</strong></div>
        <div style={cardStyle}><span>{tr(lang, 'व्यक्तिगत वर्ष (Personal Year)', 'Personal Year')}:</span> <strong style={{ fontSize: '14px', color: '#8B1E1E' }}>{num.personalYear}</strong></div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: '10px' }}>
        <LoShuGridBox counts={num.loShuCounts} title={tr(lang, 'लो शू ग्रिड (Lo Shu 3×3 Grid)', 'Lo Shu 3×3 Grid')} />
        <LoShuGridBox counts={vedicGridCounts} title={tr(lang, 'वैदिक अंक कुंडली ग्रिड', 'Vedic Numerology Grid')} />
      </div>
    </>
  ));

  // Page 163: 8 Lo Shu Planes / Arrows
  pushPage('num-planes', 'numerology', 'लो शू ग्रिड शक्ति तल एवं विशेष राजयोग', 'Lo Shu Planes & Arrows of Strength', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '8 लो शू तल एवं योग विश्लेषण', 'Eight Lo Shu Planes & Special Yogas')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {num.planes.map((pl, i) => (
          <div
            key={i}
            style={{
              border: pl.isComplete ? '1.5px solid #86EFAC' : '1px solid #E5D8BF',
              backgroundColor: pl.isComplete ? '#ECFDF5' : '#FAF6EE',
              borderRadius: '8px',
              padding: '9px',
              fontSize: '9.5px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414' }}>
              <span>{lang === 'hi' ? pl.nameHi : pl.nameEn}</span>
              <span>[{pl.numbers.join('-')}] {pl.isComplete ? '✓' : '—'}</span>
            </div>
            <p style={{ margin: '4px 0 0', color: '#2D241E', lineHeight: 1.45 }}>{lang === 'hi' ? pl.meaningHi : pl.meaningEn}</p>
          </div>
        ))}
      </div>
    </>
  ));

  // Page 164: Missing & Repeated Numbers
  pushPage('num-missing-rep', 'numerology', 'अनुपस्थित एवं पुनरावृत्त अंकों का प्रभाव व उपाय', 'Missing & Repeated Numbers Analysis', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. अनुपस्थित अंक (Missing Numbers) एवं संतुलन उपाय', '1. Missing Numbers & Remedies')}</h3>
      <div style={cardStyle}>
        {num.missingNumbers.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '7px', fontSize: '9.5px' }}>
            {num.missingNumbers.map((mn) => (
              <div key={mn} style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
                <strong style={{ color: '#8B1E1E' }}>{tr(lang, `अंक ${mn} अनुपस्थित:`, `Missing ${mn}:`)}</strong>{' '}
                {mn === 1 ? tr(lang, 'तांबे का कड़ा या सूर्य अर्घ्य लाभकारी।', 'Copper bracelet or morning Sun water.')
                  : mn === 2 ? tr(lang, 'चांदी धारण व चंद्र शांति।', 'Wear silver and honor mother.')
                  : mn === 3 ? tr(lang, 'हल्दी/केसर तिलक व गुरु सम्मान।', 'Saffron/turmeric tilak on Thursdays.')
                  : mn === 4 ? tr(lang, 'रुद्राक्ष या लकड़ी का ब्रेसलेट।', 'Wooden bracelet / Tulsi bead.')
                  : mn === 5 ? tr(lang, 'हरी वस्तु व बुध मंत्र।', 'Green accents and clear speech.')
                  : mn === 6 ? tr(lang, 'सुनहरा धात्विक घड़ी या शुक्र सम्मान।', 'Golden watch / tidy harmonious home.')
                  : mn === 7 ? tr(lang, 'चांदी/गणेश उपासना।', 'Silver band and quiet meditation.')
                  : mn === 8 ? tr(lang, 'शनिवार सेवा व नीलम/शनि मंत्र।', 'Saturday charity and disciplined routine.')
                  : tr(lang, 'मंगलवार हनुमान आराधना व लाल धागा।', 'Red thread and compassionate courage.')}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: '9.5px', margin: 0 }}>{tr(lang, 'लो शू ग्रिड में सभी 1–9 अंक उपस्थित हैं (दुर्लभ पूर्ण संतुलन)।', 'All digits 1–9 are present in your chart.')}</p>
        )}
      </div>

      <h3 style={{ ...sectionHeadingStyle, marginTop: '6px' }}>{tr(lang, '2. पुनरावृत्त अंकों (Repeated Numbers) का प्रभाव', '2. Repeated Numbers Impact')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '9.5px' }}>
        {num.repeatedNumbers.map((rn) => (
          <div key={rn.num} style={cardStyle}>
            <strong style={{ color: '#6E1414' }}>{tr(lang, `अंक ${rn.num} (${rn.count} बार)`, `Digit ${rn.num} (×${rn.count})`)}</strong>
            <p style={{ margin: '3px 0 0' }}>
              {lang === 'hi'
                ? `अंक ${rn.num} की अतिरिक्त ऊर्जा से इस अंक के गुण तीव्र होते हैं; मानसिक संतुलन बनाए रखें।`
                : `Repeated presence amplifies digit ${rn.num} traits; channel its intensity mindfully.`}
            </p>
          </div>
        ))}
      </div>
    </>
  ));

  // Pages 165–166: Name Vibration, Lucky Dates, Colors, Directions
  [0, 1].forEach((pIdx) => {
    pushPage(`num-lucky-${pIdx}`, 'numerology', `अंकज्योतिष — नामांक, शुभ तिथियां, रंग व दिशाएं (${pIdx + 1}/2)`, `Numerology Name Vibration, Lucky Dates & Directions (${pIdx + 1}/2)`, () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h3 style={sectionHeadingStyle}>
          {pIdx === 0
            ? tr(lang, 'नाम स्पंदन एवं व्यवसाय संगति', 'Name Vibration & Business Alignment')
            : tr(lang, 'शुभ तिथियां, रंग, दिशा एवं साझेदारी अंक', 'Lucky Dates, Colors, Directions & Compatibility')}
        </h3>
        {pIdx === 0 ? (
          <div style={cardStyle}>
            <p style={{ fontSize: '10px', lineHeight: 1.6, margin: 0 }}>
              {lang === 'hi'
                ? `आपका मूलांक ${num.mulank} एवं भाग्यांक ${num.bhagyank} है। वर्तमान नाम "${details.name}" का कैल्डियन योग ${num.chaldeanCompound} (एकल अंक ${num.chaldeanNameTotal}) है। यदि नामांक ${num.mulank}, ${num.bhagyank}, 1, 3, 5 या 6 के अनुकूल रहता है तो ब्रांडिंग, हस्ताक्षर और करियर में शीघ्र पहचान मिलती है।`
                : `Your Driver (Mulank) is ${num.mulank} and Destiny (Bhagyank) is ${num.bhagyank}. "${details.name}" carries Chaldean compound ${num.chaldeanCompound} (single digit ${num.chaldeanNameTotal}), harmonizing personal branding and career outreach.`}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '9.5px' }}>
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414' }}>{tr(lang, 'शुभ तिथियां (Lucky Dates)', 'Favorable Dates')}</strong>
              <p style={{ margin: '4px 0 0' }}>{[num.mulank, num.bhagyank, ((num.mulank + 8) % 9) + 1].map((x) => `${x}, ${x + 9}, ${x + 18}`).join(' | ')}</p>
            </div>
            <div style={cardStyle}>
              <strong style={{ color: '#6E1414' }}>{tr(lang, 'शुभ दिशा (Kua Direction)', 'Auspicious Direction')}</strong>
              <p style={{ margin: '4px 0 0' }}>{[1, 3, 4, 9].includes(num.kuaNumber) ? tr(lang, 'पूर्व, दक्षिण-पूर्व, उत्तर, दक्षिण', 'East, South-East, North, South') : tr(lang, 'पश्चिम, उत्तर-पश्चिम, दक्षिण-पश्चिम, उत्तर-पूर्व', 'West, NW, SW, NE')}</p>
            </div>
          </div>
        )}
      </div>
    ));
  });

  // Pages 167–172: Age-Based Numerology Mahadasha/Antardasha + Mini Grids (6 pages covering ages 1–90)
  for (let pIdx = 0; pIdx < 6; pIdx++) {
    const startAge = pIdx * 15 + 1;
    const cycles = [0, 1, 2].map((sub) => {
      const ageS = startAge + sub * 5;
      const mdNum = ((num.mulank - 1 + pIdx * 3 + sub) % 9) + 1;
      const adNum = ((num.bhagyank - 1 + pIdx * 2 + sub) % 9) + 1;
      const grid = { ...num.loShuCounts, [mdNum]: (num.loShuCounts[mdNum] ?? 0) + 1, [adNum]: (num.loShuCounts[adNum] ?? 0) + 1 };
      return { ageRange: `${ageS}–${ageS + 4}`, mdNum, adNum, grid };
    });
    pushPage(`num-timeline-${pIdx}`, 'numerology', `वैदिक अंक दशा एवं ग्रिड चक्र (आयु ${startAge}–${startAge + 14})`, `Vedic Numerology Dasha Grids (Ages ${startAge}–${startAge + 14})`, () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h3 style={sectionHeadingStyle}>{tr(lang, `आयु ${startAge} से ${startAge + 14} वर्ष — अंक महादशा एवं अंतर्दशा`, `Age ${startAge}–${startAge + 14} Numerology Periods`)}</h3>
        {cycles.map((cy, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: '10px', ...cardStyle, alignItems: 'center' }}>
            <LoShuGridBox counts={cy.grid} title={tr(lang, `आयु ${cy.ageRange}`, `Age ${cy.ageRange}`)} compact />
            <div style={{ fontSize: '9.5px' }}>
              <strong style={{ color: '#6E1414' }}>
                {tr(lang, `अंक महादशा: ${cy.mdNum} • अंतर्दशा: ${cy.adNum}`, `Number MD: ${cy.mdNum} • AD: ${cy.adNum}`)}
              </strong>
              <p style={{ margin: '5px 0 0', lineHeight: 1.5 }}>
                {lang === 'hi'
                  ? `इस कालखंड में अंक ${cy.mdNum} (मुख्य दिशा) और अंक ${cy.adNum} (सहयोगी ऊर्जा) सक्रिय रहते हैं, जिससे कार्य, संबंध और आर्थिक योजनाओं में नई गति आती है।`
                  : `Active Number ${cy.mdNum} (primary theme) and Number ${cy.adNum} (supporting pulse) guide career milestones, finances, and personal decisions during ages ${cy.ageRange}.`}
              </p>
            </div>
          </div>
        ))}
      </div>
    ));
  }

  // Pages 173–178: 12-Month Detailed Numerology Forecast (6 pages, 2 months/page)
  const monthNamesLoc = MONTHS_I18N[lang];
  for (let i = 0; i < 12; i += 2) {
    const slice = num.monthlyForecast.slice(i, i + 2);
    pushPage(`num-month-${i}`, 'numerology', `अंकज्योतिष 12-मासिक भविष्यफल (${monthNamesLoc[i]}–${monthNamesLoc[i + 1]})`, `12-Month Numerology Forecast (${monthNamesLoc[i]}–${monthNamesLoc[i + 1]})`, () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, `व्यक्तिगत वर्ष ${num.personalYear} — मासिक अंक भविष्यफल`, `Personal Year ${num.personalYear} — Monthly Forecast`)}
        </h3>
        {slice.map((mf) => (
          <div key={mf.month} style={{ ...cardStyle, padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '11.5px', marginBottom: '6px' }}>
              <span>{monthNamesLoc[mf.month - 1]}</span>
              <span style={{ color: '#8B1E1E' }}>{tr(lang, `व्यक्तिगत मास अंक: ${mf.personalMonth}`, `Personal Month: ${mf.personalMonth}`)}</span>
            </div>
            <p style={{ fontSize: '10px', lineHeight: 1.6, margin: '0 0 8px' }}>{lang === 'hi' ? mf.focusHi : mf.focusEn}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '9px' }}>
              <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
                <strong>{tr(lang, 'शुभ तिथियां:', 'Lucky Dates:')}</strong> {mf.personalMonth}, {mf.personalMonth + 9}, {mf.personalMonth + 18}
              </div>
              <div style={{ backgroundColor: '#FFF', padding: '7px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
                <strong>{tr(lang, 'करियर व वित्त सलाह:', 'Action Advice:')}</strong>{' '}
                {tr(lang, 'महत्वपूर्ण निर्णय शुभ तिथियों पर लेना लाभकारी रहेगा।', 'Schedule key meetings and commitments on your personal lucky dates.')}
              </div>
            </div>
          </div>
        ))}
      </div>
    ));
  }

  /* =========================================================
     CHAPTER 13: EXTENDED PHALADESH ESSAYS, NAMING, CAREER, LONGEVITY, HEALTH, RATNA & SADHANA
     ========================================================= */

  const ext = data.phaladesh.extended;

  // Extended Page 1: Detailed Personality, Temperament & Lifestyle Essay
  pushPage(
    'personality-essay',
    'phaladesh',
    'विस्तृत व्यक्तित्व, स्वभाव, रुचि एवं जीवन शैली लेख',
    'Detailed Personality, Temperament & Lifestyle Essay',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '1. विस्तृत व्यक्तित्व एवं जीवन शैली लेख (लग्न, चंद्र, नक्षत्र व नवांश आधार)', '1. Narrative Personality Essay (Lagna, Moon, Nakshatra & D9)')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '7px', fontSize: '9px' }}>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block' }}>{S.t('asc', lang)}</span>
            <strong style={{ color: '#6E1414' }}>{S.sign(ext.personalityEssay.lagnaSign, lang)}</strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block' }}>{tr(lang, 'लग्नेश स्थिति', 'Lagnesh')}</span>
            <strong style={{ color: '#6E1414' }}>
              {S.planet(ext.personalityEssay.lagnaLord, lang)} ({tr(lang, `भा.${ext.personalityEssay.lagnaLordHouse}`, `H${ext.personalityEssay.lagnaLordHouse}`)})
            </strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block' }}>{tr(lang, 'सर्वाधिक बली ग्रह (D1/D9)', 'Strongest (D1/D9)')}</span>
            <strong style={{ color: '#6E1414' }}>
              {S.planet(ext.personalityEssay.strongestD1Planet, lang)} / {S.planet(ext.personalityEssay.strongestD9Planet, lang)}
            </strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block' }}>{tr(lang, 'जन्म गण व तत्व', 'Gana & Element')}</span>
            <strong style={{ color: '#6E1414' }}>
              {(lang === 'hi' ? ext.personalityEssay.ganaHi : ext.personalityEssay.ganaEn).split(' ')[0]} · {(lang === 'hi' ? ext.personalityEssay.elementHi : ext.personalityEssay.elementEn).split(' ')[0]}
            </strong>
          </div>
        </div>
        {(lang === 'hi' ? ext.personalityEssay.paragraphsHi : ext.personalityEssay.paragraphsEn).map((para, idx) => (
          <div key={idx} style={{ ...cardStyle, padding: '11px 13px', backgroundColor: idx % 2 === 0 ? '#FAF6EE' : '#FFFDF9' }}>
            <p style={{ fontSize: '10px', lineHeight: 1.65, margin: 0, color: '#2D241E' }}>{para}</p>
          </div>
        ))}
      </div>
    )
  );

  // Extended Page 2: Hobbies, Strengths, Weaknesses & Social Style
  pushPage(
    'personality-lifestyle',
    'phaladesh',
    'व्यक्तिगत रुचियां, प्रबल शक्तियां, सुधार बिंदु एवं सामाजिक व्यवहार',
    'Personal Hobbies, Strengths, Growth Areas & Social Conduct',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '2. व्यक्तिगत रुचियां, छिपी प्रतिभाएं एवं व्यवहार विश्लेषण', '2. Hobbies, Talents, Strengths & Behavioral Profile')}
        </h3>
        <div style={cardStyle}>
          <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
            {tr(lang, 'स्वाभाविक रुचियां व कलात्मक झुकाव (Hobbies & Hidden Talents):', 'Natural Interests, Hobbies & Hidden Talents:')}
          </strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '10px', lineHeight: 1.7 }}>
            {(lang === 'hi' ? ext.personalityEssay.hobbiesHi : ext.personalityEssay.hobbiesEn).map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ ...cardStyle, backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }}>
            <strong style={{ color: '#065F46', fontSize: '10.5px' }}>
              {tr(lang, 'प्रबल गुण एवं जीवन शक्तियां (Strengths):', 'Core Strengths:')}
            </strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '16px', fontSize: '9.8px', lineHeight: 1.65, color: '#064E3B' }}>
              {(lang === 'hi' ? ext.personalityEssay.strengthsHi : ext.personalityEssay.strengthsEn).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', borderColor: '#FCD34D' }}>
            <strong style={{ color: '#78350F', fontSize: '10.5px' }}>
              {tr(lang, 'सुधार एवं संतुलन बिंदु (Watch-outs):', 'Growth & Balance Points:')}
            </strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '16px', fontSize: '9.8px', lineHeight: 1.65, color: '#78350F' }}>
              {(lang === 'hi' ? ext.personalityEssay.weaknessesHi : ext.personalityEssay.weaknessesEn).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
        <div style={cardStyle}>
          <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>
            {tr(lang, 'सामाजिक व्यवहार एवं जीवन शैली मार्गदर्शन:', 'Social Behavior & Lifestyle Rhythm:')}
          </strong>
          <p style={{ fontSize: '10px', lineHeight: 1.65, margin: '6px 0 0' }}>
            {lang === 'hi' ? ext.personalityEssay.socialStyleHi : ext.personalityEssay.socialStyleEn}
          </p>
        </div>
      </div>
    )
  );

  // Extended Page 3: Naming Suggestions & Auspicious Letters
  pushPage(
    'naming-guide',
    'phaladesh',
    'नामकरण सुझाव, जन्म पाया एवं शुभ नामाक्षर मार्गदर्शिका',
    'Vedic Naming Suggestions, Paya & Auspicious Letters',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, 'नक्षत्र-चरण आधारित नामकरण एवं शुभ नामाक्षर', 'Nakshatra-Pada Based Naming & Auspicious Syllables')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', fontSize: '9.5px' }}>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'नक्षत्र व चरण', 'Nakshatra & Pada')}</span>
            <strong style={{ color: '#6E1414' }}>{lang === 'hi' ? ext.namingGuide.nakshatraHi : ext.namingGuide.nakshatraEn} ({ext.namingGuide.pada})</strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'राशि व पाया', 'Rashi & Paya')}</span>
            <strong style={{ color: '#6E1414' }}>{lang === 'hi' ? ext.namingGuide.rashiHi : ext.namingGuide.rashiEn}</strong>
            <div style={{ fontSize: '8.5px', color: '#5C4B3B' }}>{lang === 'hi' ? ext.namingGuide.payaHi : ext.namingGuide.payaEn}</div>
          </div>
          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', borderColor: '#D4AF37' }}>
            <span style={{ color: '#78350F', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'प्रमुख नामाक्षर', 'Primary Namakshar')}</span>
            <strong style={{ color: '#8B1E1E', fontSize: '14px' }}>{ext.namingGuide.primarySyllableHi} ({ext.namingGuide.primarySyllableEn})</strong>
          </div>
          <div style={cardStyle}>
            <span style={{ color: '#6B5B4E', display: 'block', fontSize: '8.5px' }}>{tr(lang, 'शुभ नामांक', 'Lucky Name Numbers')}</span>
            <strong style={{ color: '#6E1414', fontSize: '12px' }}>{ext.namingGuide.luckyNameNumbers.join(' / ')}</strong>
          </div>
        </div>

        <table style={{ ...tblStyle, fontSize: '9.5px' }}>
          <thead>
            <tr>
              <th style={thStyle}>{tr(lang, 'चरण (Pada)', 'Charan')}</th>
              <th style={thStyle}>{tr(lang, 'देवनागरी अक्षर', 'Devanagari Syllable')}</th>
              <th style={thStyle}>{tr(lang, 'अंग्रेज़ी ध्वनि', 'Phonetic Sound')}</th>
              <th style={thStyle}>{tr(lang, 'स्थिति', 'Status')}</th>
            </tr>
          </thead>
          <tbody>
            {ext.namingGuide.allCharanSyllablesHi.map((syl, idx) => {
              const isBirthPada = idx + 1 === ext.namingGuide.pada;
              return (
                <tr key={idx} style={{ backgroundColor: isBirthPada ? '#FFFBEB' : 'transparent' }}>
                  <td style={{ ...tdStyle, fontWeight: 700 }}>{tr(lang, `चरण ${idx + 1}`, `Pada ${idx + 1}`)}</td>
                  <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{syl}</td>
                  <td style={tdStyle}>{ext.namingGuide.allCharanSyllablesEn[idx]}</td>
                  <td style={{ ...tdStyle, fontWeight: isBirthPada ? 700 : 400, color: isBirthPada ? '#065F46' : '#6B5B4E' }}>
                    {isBirthPada ? tr(lang, 'जन्म चरण (मुख्य)', 'Birth Pada (Primary)') : tr(lang, 'सहायक चरण', 'Secondary')}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '10px' }}>
              {tr(lang, `पारंपरिक व शास्त्रीय नाम ("${ext.namingGuide.primarySyllableHi}" से):`, `Traditional Names (from "${ext.namingGuide.primarySyllableEn}"):`)}
            </strong>
            <p style={{ fontSize: '11px', fontWeight: 700, color: '#8B1E1E', margin: '6px 0 0' }}>
              {(lang === 'hi' ? ext.namingGuide.traditionalNamesHi : ext.namingGuide.traditionalNamesEn).join('  ·  ')}
            </p>
          </div>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '10px' }}>
              {tr(lang, `आधुनिक व सार्थक नाम ("${ext.namingGuide.primarySyllableHi}" से):`, `Modern Names (from "${ext.namingGuide.primarySyllableEn}"):`)}
            </strong>
            <p style={{ fontSize: '11px', fontWeight: 700, color: '#8B1E1E', margin: '6px 0 0' }}>
              {(lang === 'hi' ? ext.namingGuide.modernNamesHi : ext.namingGuide.modernNamesEn).join('  ·  ')}
            </p>
          </div>
        </div>

        <div style={cardStyle}>
          <strong style={{ color: '#6E1414', fontSize: '10px' }}>{tr(lang, 'शुभ स्वर व नामकरण सिद्धांत:', 'Auspicious Vowels & Name Numerology Guidance:')}</strong>
          <p style={{ fontSize: '9.8px', lineHeight: 1.6, margin: '5px 0 0' }}>
            {lang === 'hi' ? ext.namingGuide.auspiciousVowelsHi : ext.namingGuide.auspiciousVowelsEn}{' '}
            {lang === 'hi' ? ext.namingGuide.guidanceHi : ext.namingGuide.guidanceEn}
          </p>
        </div>
      </div>
    )
  );

  // Extended Page 4: Job vs Business Comparative Analysis
  pushPage(
    'career-vs-business',
    'phaladesh',
    'नौकरी बनाम व्यापार एवं स्वतंत्र पेशा तुलनात्मक विश्लेषण',
    'Job vs Business vs Independent Profession Suitability',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '1. आजीविका निर्धारण: नौकरी, व्यापार अथवा स्वतंत्र पेशा?', '1. Career Path Verdict: Job vs Business vs Independent Practice')}
        </h3>
        <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', padding: '12px 14px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#6E1414', marginBottom: '5px' }}>
            {lang === 'hi' ? ext.careerDeepDive.verdictTitleHi : ext.careerDeepDive.verdictTitleEn}
          </div>
          <p style={{ fontSize: '10px', lineHeight: 1.6, margin: 0 }}>
            {lang === 'hi' ? ext.careerDeepDive.verdictSummaryHi : ext.careerDeepDive.verdictSummaryEn}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '9px' }}>
          {[
            { labelHi: 'नौकरी / प्रशासन (6 व 10 भाव)', labelEn: 'Job / Service (6th & 10th)', pct: ext.careerDeepDive.jobPct, fill: '#8B1E1E' },
            { labelHi: 'व्यापार / उद्यम (7 व 11 भाव)', labelEn: 'Business / Trade (7th & 11th)', pct: ext.careerDeepDive.businessPct, fill: '#065F46' },
            { labelHi: 'स्वतंत्र पेशा / परामर्श (1, 5, 9)', labelEn: 'Independent / Consulting', pct: ext.careerDeepDive.independentPct, fill: '#B68D2C' },
          ].map((b, i) => (
            <div key={i} style={cardStyle}>
              <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#6E1414' }}>{tr(lang, b.labelHi, b.labelEn)}</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: b.fill, margin: '4px 0' }}>{b.pct}%</div>
              <div style={{ width: '100%', height: '8px', backgroundColor: '#EFE6D5', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${b.pct}%`, height: '100%', backgroundColor: b.fill }} />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '10px' }}>{tr(lang, 'अमात्यकारक व दशमांश (D10) सूत्र:', 'Amatyakaraka & D10 Key:')}</strong>
            <p style={{ fontSize: '9.8px', lineHeight: 1.55, margin: '5px 0 0' }}>
              {lang === 'hi'
                ? `आपका जैमिनी अमात्यकारक ${S.planet(ext.careerDeepDive.amatyakaraka, lang)} तथा दशमांश (D10) लग्न ${S.sign(ext.careerDeepDive.d10LagnaSign, lang)} है। यह संयोग करियर में आपकी कार्य-शैली, निर्णय शक्ति और अधिकार स्तर को निर्धारित करता है।`
                : `Your Jaimini Amatyakaraka is ${S.planet(ext.careerDeepDive.amatyakaraka, lang)} and Dashamsha (D10) Lagna is ${S.sign(ext.careerDeepDive.d10LagnaSign, lang)}, shaping your authority and professional rise.`}
            </p>
          </div>
          <div style={{ ...cardStyle, backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }}>
            <strong style={{ color: '#7F1D1D', fontSize: '10px' }}>{tr(lang, 'सावधानी योग्य व्यवसाय/क्षेत्र:', 'Sectors to Avoid / Handle Cautiously:')}</strong>
            <ul style={{ margin: '5px 0 0', paddingLeft: '16px', fontSize: '9.3px', lineHeight: 1.55, color: '#7F1D1D' }}>
              {(lang === 'hi' ? ext.careerDeepDive.avoidSectorsHi : ext.careerDeepDive.avoidSectorsEn).map((av, idx) => (
                <li key={idx}>{av}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    )
  );

  // Extended Page 5: Top 5 Winning Industry Sectors
  pushPage(
    'career-sectors',
    'phaladesh',
    'सफलता देने वाले शीर्ष व्यवसाय एवं कार्यक्षेत्र (D10 आधारित)',
    'Top Winning Industries & Career Sectors (D10 Matched)',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, '2. आपकी कुंडली के अनुसार सफलता के शीर्ष 5 क्षेत्र', '2. Top 5 High-Success Industries Matched to Your Chart')}
        </h3>
        {ext.careerDeepDive.winningSectors.map((sec, idx) => (
          <div key={idx} style={{ ...cardStyle, padding: '11px 13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '10.8px', color: '#6E1414', marginBottom: '4px' }}>
              <span>{idx + 1}. {lang === 'hi' ? sec.titleHi : sec.titleEn}</span>
              <span style={{ color: '#8B1E1E' }}>{S.planet(sec.driverPlanet, lang)} · {tr(lang, `अनुकूलता सूचकांक ${sec.score}`, `Index ${sec.score}`)}</span>
            </div>
            <p style={{ fontSize: '9.8px', lineHeight: 1.55, margin: 0, color: '#2D241E' }}>
              {lang === 'hi' ? sec.reasonHi : sec.reasonEn}
            </p>
          </div>
        ))}
      </div>
    )
  );

  // Extended Page 6: Career Direction & Place Selection
  pushPage(
    'career-direction',
    'phaladesh',
    'कार्यक्षेत्र की शुभ दिशा एवं जन्मस्थान बनाम प्रवास/विदेश फल',
    'Lucky Career Direction & Birthplace vs Relocation Analysis',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, 'कार्यक्षेत्र की शुभ दिशा एवं स्थान चयन विश्लेषण', 'Auspicious Geographical Direction & Place Selection')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '9px' }}>
          <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', borderColor: '#D4AF37' }}>
            <span style={{ fontSize: '8.5px', color: '#78350F', display: 'block' }}>{tr(lang, 'प्रमुख शुभ दिशा', 'Primary Lucky Direction')}</span>
            <strong style={{ fontSize: '12px', color: '#8B1E1E' }}>{lang === 'hi' ? ext.careerDirection.primaryDirectionHi : ext.careerDirection.primaryDirectionEn}</strong>
          </div>
          <div style={cardStyle}>
            <span style={{ fontSize: '8.5px', color: '#6B5B4E', display: 'block' }}>{tr(lang, 'द्वितीय सहयोगी दिशा', 'Secondary Direction')}</span>
            <strong style={{ fontSize: '11px', color: '#6E1414' }}>{lang === 'hi' ? ext.careerDirection.secondaryDirectionHi : ext.careerDirection.secondaryDirectionEn}</strong>
          </div>
          <div style={{ ...cardStyle, backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }}>
            <span style={{ fontSize: '8.5px', color: '#065F46', display: 'block' }}>{tr(lang, 'स्थान चयन निष्कर्ष', 'Place Verdict')}</span>
            <strong style={{ fontSize: '10px', color: '#064E3B' }}>{lang === 'hi' ? ext.careerDirection.relocationTitleHi : ext.careerDirection.relocationTitleEn}</strong>
          </div>
        </div>
        <div style={{ ...cardStyle, padding: '12px 14px' }}>
          <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>{tr(lang, 'दिशा एवं प्रवास का शास्त्रीय आधार:', 'Direction & Relocation Reasoning:')}</strong>
          <p style={{ fontSize: '10px', lineHeight: 1.65, margin: '6px 0 0' }}>
            {lang === 'hi' ? ext.careerDirection.basisHi : ext.careerDirection.basisEn}{' '}
            {lang === 'hi' ? ext.careerDirection.relocationAnalysisHi : ext.careerDirection.relocationAnalysisEn}
          </p>
        </div>
        <div style={{ ...cardStyle, padding: '12px 14px', backgroundColor: '#FFFBEB' }}>
          <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>{tr(lang, 'आदर्श कार्य-वातावरण व मेज की दिशा:', 'Ideal Workplace Environment & Desk Orientation:')}</strong>
          <p style={{ fontSize: '10px', lineHeight: 1.65, margin: '6px 0 0' }}>
            {lang === 'hi' ? ext.careerDirection.workplaceTraitsHi : ext.careerDirection.workplaceTraitsEn}
          </p>
        </div>
      </div>
    )
  );

  // Extended Page 7: Vedic Longevity Assessment
  pushPage(
    'longevity-assessment',
    'phaladesh',
    'आयु विचार, दीर्घायु योग एवं मारकेश रक्षा विश्लेषण',
    'Vedic Longevity Assessment, Hora Lagna & Maraka Protection',
    () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h3 style={sectionHeadingStyle}>
          {tr(lang, 'शास्त्रीय आयु विचार (त्रिक-युग्म, शनि व होरा लग्न आधारित)', 'Classical Vedic Longevity Evaluation (Three-Pair & Hora Lagna)')}
        </h3>
        <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px' }}>
          <div>
            <span style={{ fontSize: '9px', color: '#78350F', display: 'block' }}>{tr(lang, 'दीर्घायु श्रेणी:', 'Longevity Category:')}</span>
            <strong style={{ fontSize: '14px', color: '#6E1414' }}>{lang === 'hi' ? ext.longevityReport.categoryLabelHi : ext.longevityReport.categoryLabelEn}</strong>
          </div>
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#8B1E1E', maxWidth: '340px', textAlign: 'right' }}>
            {lang === 'hi' ? ext.longevityReport.classicalSpanHi : ext.longevityReport.classicalSpanEn}
          </div>
        </div>

        <table style={tblStyle}>
          <thead>
            <tr>
              <th style={thStyle}>{tr(lang, 'शास्त्रीय घटक', 'Classical Factor')}</th>
              <th style={thStyle}>{tr(lang, 'कुंडली स्थिति एवं परिणाम', 'Chart Evaluation & Result')}</th>
            </tr>
          </thead>
          <tbody>
            {ext.longevityReport.factors.map((f, idx) => (
              <tr key={idx}>
                <td style={{ ...tdStyle, fontWeight: 700, color: '#6E1414', width: '35%' }}>{lang === 'hi' ? f.labelHi : f.labelEn}</td>
                <td style={tdStyle}>{lang === 'hi' ? f.valueHi : f.valueEn}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {ext.longevityReport.sensitivePeriods.length > 0 && (
          <div style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '10px', display: 'block', marginBottom: '5px' }}>
              {tr(lang, 'संवेदनशील मारकेश / अष्टमेश दशा कालखंड (सजगता हेतु):', 'Sensitive Maraka / 8th-Lord Dasha Periods (Preventive Care):')}
            </strong>
            <table style={{ ...tblStyle, fontSize: '9px' }}>
              <thead>
                <tr>
                  <th style={thStyle}>{S.t('planet', lang)}</th>
                  <th style={thStyle}>{tr(lang, 'भूमिका', 'Role')}</th>
                  <th style={thStyle}>{tr(lang, 'आयु वर्ग', 'Age Span')}</th>
                  <th style={thStyle}>{tr(lang, 'अवधि', 'Years')}</th>
                </tr>
              </thead>
              <tbody>
                {ext.longevityReport.sensitivePeriods.map((sp, i) => (
                  <tr key={i}>
                    <td style={{ ...tdStyle, fontWeight: 700, color: '#8B1E1E' }}>{S.planet(sp.lord, lang)}</td>
                    <td style={tdStyle}>{lang === 'hi' ? sp.roleHi : sp.roleEn}</td>
                    <td style={tdStyle}>{tr(lang, `${sp.startAge}–${sp.endAge} वर्ष`, `${sp.startAge}–${sp.endAge} yrs`)}</td>
                    <td style={tdStyle}>{sp.dateRange}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ ...cardStyle, backgroundColor: '#FAF6EE' }}>
          <strong style={{ color: '#8B1E1E', fontSize: '10px' }}>{tr(lang, 'महामृत्युंजय आयुष्य रक्षा विधान:', 'Mahamrityunjaya Longevity Shield:')}</strong>
          <div style={{ fontWeight: 700, color: '#6E1414', fontSize: '9.8px', margin: '4px 0' }}>{ext.longevityReport.mahamrityunjayaMantra}</div>
          <p style={{ fontSize: '9.5px', lineHeight: 1.55, margin: 0 }}>{lang === 'hi' ? ext.longevityReport.remediesHi : ext.longevityReport.remediesEn}</p>
        </div>
      </div>
    )
  );

  // Extended Page 8 & 9: Age-Wise Health & Disease Timeline (2 pages)
  const healthSlices = [ext.healthTimeline.ageBrackets.slice(0, 3), ext.healthTimeline.ageBrackets.slice(3)];
  healthSlices.forEach((hSlice, hPageIdx) => {
    pushPage(
      `health-timeline-${hPageIdx}`,
      'phaladesh',
      `आयु-अनुसार स्वास्थ्य एवं रोग संभावना (भाग ${hPageIdx + 1}/2)`,
      `Age-Wise Health & Disease Forecast (Part ${hPageIdx + 1}/2)`,
      () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={sectionHeadingStyle}>
            {hPageIdx === 0
              ? tr(lang, 'आयु-अनुसार स्वास्थ्य विश्लेषण (0–18, 19–30 व 31–45 वर्ष)', 'Age-Wise Health Timeline (Ages 0–18, 19–30 & 31–45)')
              : tr(lang, 'आयु-अनुसार स्वास्थ्य विश्लेषण (46–60 व 61+ वर्ष) व आरोग्य नियम', 'Age-Wise Health Timeline (46–60 & 61+) & Preventive Protocol')}
          </h3>

          {hPageIdx === 0 && (
            <div style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', fontSize: '9.5px' }}>
              <div><strong>{tr(lang, 'आयुर्वेदिक प्रकृति:', 'Prakriti:')}</strong> {lang === 'hi' ? ext.healthTimeline.constitutionHi : ext.healthTimeline.constitutionEn}</div>
              <div><strong>{tr(lang, 'संवेदनशील ग्रह:', 'Health Watch:')}</strong> {ext.healthTimeline.vulnerablePlanets.map((p) => S.planet(p, lang)).join(', ')}</div>
            </div>
          )}

          {hSlice.map((ab, idx) => (
            <div key={idx} style={{ ...cardStyle, padding: '12px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '11px', marginBottom: '4px' }}>
                <span>{tr(lang, `आयु ${ab.ageRange} वर्ष`, `Ages ${ab.ageRange} yrs`)} — {lang === 'hi' ? ab.phaseTitleHi : ab.phaseTitleEn}</span>
                <span style={{ color: '#8B1E1E', fontSize: '9.5px' }}>{tr(lang, 'दशा:', 'Dasha:')} {lang === 'hi' ? ab.activeDashasHi : ab.activeDashasEn}</span>
              </div>
              <div style={{ fontSize: '9.5px', fontWeight: 600, color: '#5C4B3B', marginBottom: '4px' }}>
                <strong>{tr(lang, 'संवेदनशील अंग/प्रणाली:', 'Vulnerable Systems:')}</strong> {lang === 'hi' ? ab.vulnerableSystemsHi : ab.vulnerableSystemsEn}
              </div>
              <p style={{ fontSize: '9.8px', lineHeight: 1.55, margin: '0 0 6px' }}>{lang === 'hi' ? ab.forecastHi : ab.forecastEn}</p>
              <div style={{ fontSize: '9.2px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '5px', padding: '6px 8px', color: '#064E3B' }}>
                <strong>{tr(lang, 'रोकथाम (आहार व योग):', 'Preventive Diet & Yoga:')}</strong> {lang === 'hi' ? ab.preventiveCareHi : ab.preventiveCareEn}
              </div>
            </div>
          ))}

          {hPageIdx === 1 && (
            <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', padding: '12px 14px' }}>
              <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>{tr(lang, 'संपूर्ण स्वास्थ्य रक्षा एवं ग्रह शांति सूत्र:', 'Holistic Graha Shanti Health Protocol:')}</strong>
              <p style={{ fontSize: '9.8px', lineHeight: 1.6, margin: '5px 0 0' }}>
                {lang === 'hi' ? ext.healthTimeline.grahaShantiHealthHi : ext.healthTimeline.grahaShantiHealthEn}
              </p>
            </div>
          )}
        </div>
      )
    );
  });

  // Pages 188–193: Lagnesh + Rashi + 11 Life Domains (2/page)
  for (let i = 0; i < data.phaladesh.domains.length; i += 2) {
    const slice = data.phaladesh.domains.slice(i, i + 2);
    pushPage(`bphs-dom-${i}`, 'phaladesh', `बृहत् पराशर फलादेश — जीवन क्षेत्र (${i + 1}–${i + slice.length})`, `BPHS Phaladesh — Life Domains (${i + 1}–${i + slice.length})`, () => (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {i === 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div style={{ ...cardStyle, backgroundColor: '#FFFBEB' }}>
              <strong style={{ color: '#6E1414', fontSize: '10px' }}>{tr(lang, 'लग्नेश फलम्', 'Lagnesh Placement')}</strong>
              <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: '#78350F', margin: '3px 0' }}>“{data.phaladesh.lagneshShloka}”</div>
              <p style={{ fontSize: '9.2px', margin: 0 }}>{lang === 'hi' ? data.phaladesh.lagneshMeaningHi : data.phaladesh.lagneshMeaningEn}</p>
            </div>
            <div style={{ ...cardStyle, backgroundColor: '#FFFBEB' }}>
              <strong style={{ color: '#6E1414', fontSize: '10px' }}>{tr(lang, 'जन्म राशि स्वरूप', 'Moon Sign Traits')}</strong>
              <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: '#78350F', margin: '3px 0' }}>“{data.phaladesh.rashiShloka}”</div>
              <p style={{ fontSize: '9.2px', margin: 0 }}>{lang === 'hi' ? data.phaladesh.rashiMeaningHi : data.phaladesh.rashiMeaningEn}</p>
            </div>
          </div>
        )}
        {slice.map((dom) => (
          <div key={dom.id} style={{ ...cardStyle, padding: '12px 14px' }}>
            <strong style={{ color: '#6E1414', fontSize: '11px', display: 'block', marginBottom: '3px' }}>
              {lang === 'hi' ? dom.titleHi : dom.titleEn} ({tr(lang, `भाव ${dom.houseNo}`, `House ${dom.houseNo}`)})
            </strong>
            <div style={{ fontStyle: 'italic', fontSize: '9px', color: '#78350F', marginBottom: '5px' }}>“{dom.shloka}”</div>
            <p style={{ fontSize: '10px', lineHeight: 1.55, margin: '0 0 6px' }}>{lang === 'hi' ? dom.predictionHi : dom.predictionEn}</p>
            <div style={{ fontSize: '9px', color: '#4A3B32', backgroundColor: '#FFF', padding: '6px 8px', borderRadius: '5px', border: '1px solid #E5D8BF' }}>
              <strong>{tr(lang, 'ज्योतिषीय आधार:', 'Astrological Basis:')}</strong> {lang === 'hi' ? dom.reasonHi : dom.reasonEn}
            </div>
          </div>
        ))}
      </div>
    ));
  }

  // Comprehensive Ratna Report (3 pages: Recommended Stones + Purification/Pran-Pratishtha + Prohibited Stones + Crystals)
  pushPage('gemstones', 'remedies', 'संपूर्ण रत्न परामर्श — जीवन, भाग्य एवं सुख रत्न', 'Comprehensive Ratna Report — Recommended Gemstones', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '1. त्रिकोणेश (लग्नेश, नवमेश व पंचमेश) आधारित शुभ रत्न', '1. Recommended Trikona Gemstones (Life, Lucky & Benefic)')}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {ext.comprehensiveRatna.recommended.map((gem, idx) => (
          <div key={idx} style={{ ...cardStyle, padding: '11px 13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#6E1414', fontSize: '11px' }}>
              <span>{lang === 'hi' ? gem.roleHi : gem.roleEn} — {lang === 'hi' ? gem.gemHi : gem.gemEn}</span>
              <span>{gem.weight}</span>
            </div>
            <div style={{ fontSize: '9.3px', margin: '4px 0', color: '#4A3B32' }}>
              <strong>{tr(lang, 'धातु:', 'Metal:')}</strong> {lang === 'hi' ? gem.metalHi : gem.metalEn} • <strong>{tr(lang, 'अंगुली:', 'Finger:')}</strong> {lang === 'hi' ? gem.fingerHi : gem.fingerEn} • <strong>{tr(lang, 'दिन व होरा:', 'Day & Hora:')}</strong> {lang === 'hi' ? `${gem.dayHi} (${gem.horaHi})` : `${gem.dayEn} (${gem.horaEn})`}
            </div>
            <div style={{ fontSize: '9.2px', color: '#5C4B3B', marginBottom: '4px' }}>
              <strong>{tr(lang, 'सस्ता उपरत्न:', 'Substitute Uparatna:')}</strong> {lang === 'hi' ? gem.uparatnaHi : gem.uparatnaEn}
            </div>
            <p style={{ fontSize: '9.2px', margin: '0 0 5px', color: '#2D241E' }}>{lang === 'hi' ? gem.suitabilityHi : gem.suitabilityEn}</p>
            <div style={{ fontWeight: 700, color: '#8B1E1E', fontSize: '9.2px' }}>{tr(lang, 'बीज मंत्र:', 'Beej Mantra:')} {gem.mantra}</div>
          </div>
        ))}
      </div>
    </>
  ));

  pushPage('gemstones-vidhi', 'remedies', 'रत्न शुद्धिकरण, प्राण-प्रतिष्ठा विधि एवं वर्जित रत्न चेतावनी', 'Gemstone Purification Ritual & Strictly Prohibited Gems', () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <h3 style={sectionHeadingStyle}>{tr(lang, '2. रत्न शुद्धिकरण व प्राण-प्रतिष्ठा विधि', '2. Purification & Pran-Pratishtha Wearing Ritual')}</h3>
      {ext.comprehensiveRatna.recommended.map((gem, idx) => (
        <div key={idx} style={cardStyle}>
          <strong style={{ color: '#6E1414', fontSize: '10px' }}>{lang === 'hi' ? gem.gemHi : gem.gemEn} ({S.planet(gem.planet, lang)})</strong>
          <p style={{ fontSize: '9.3px', lineHeight: 1.5, margin: '4px 0 0' }}>{lang === 'hi' ? gem.purificationVidhiHi : gem.purificationVidhiEn}</p>
        </div>
      ))}

      <h3 style={{ ...sectionHeadingStyle, marginTop: '4px', color: '#7F1D1D' }}>
        {tr(lang, '3. वर्जित रत्न चेतावनी (6, 8, 12 एवं मारकेश — भूलकर भी न पहनें)', '3. Strictly Prohibited Gemstones (6th, 8th, 12th & Maraka Lords)')}
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        {ext.comprehensiveRatna.prohibited.map((pr, idx) => (
          <div key={idx} style={{ backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '8px 10px', fontSize: '9px', color: '#7F1D1D' }}>
            <strong>{S.planet(pr.planet, lang)} — {lang === 'hi' ? pr.gemHi : pr.gemEn}</strong>
            <p style={{ margin: '3px 0 0', lineHeight: 1.45 }}>{lang === 'hi' ? pr.reasonHi : pr.reasonEn}</p>
          </div>
        ))}
      </div>
      <div style={{ ...cardStyle, fontSize: '9.2px', color: '#4A3B32' }}>
        <strong>{tr(lang, 'विशेष रत्न नियम:', 'Important Protocol:')}</strong> {lang === 'hi' ? ext.comprehensiveRatna.generalProtocolHi : ext.comprehensiveRatna.generalProtocolEn}
      </div>
    </div>
  ));

  pushPage('crystals', 'remedies', 'उप-रत्न (Crystals), रुद्राक्ष एवं ऊर्जा संतुलन मार्गदर्शिका', 'Crystal Alternatives, Rudraksha & Energy Guide', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'प्राकृतिक उप-रत्न एवं रुद्राक्ष सुझाव', 'Natural Crystal & Rudraksha Alternatives')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '9px' }}>
        {ext.comprehensiveRatna.recommended.map((gem, idx) => (
          <div key={idx} style={cardStyle}>
            <strong style={{ color: '#6E1414', fontSize: '10.5px' }}>{S.planet(gem.planet, lang)} — {lang === 'hi' ? gem.uparatnaHi : gem.uparatnaEn}</strong>
            <p style={{ fontSize: '9.5px', lineHeight: 1.5, margin: '4px 0 0' }}>
              {lang === 'hi'
                ? `यदि मुख्य रत्न (${gem.gemHi}) धारण करना संभव न हो तो इसका प्रामाणिक उपरत्न (${gem.uparatnaHi}) या मंत्र साधना से भी समान सकारात्मक ऊर्जा प्राप्त होती है।`
                : `${gem.gemEn} → ${gem.uparatnaEn} · ${gem.mantra}`}
            </p>
          </div>
        ))}
      </div>
    </>
  ));

  // Pages 187–188: Vedic Remedies & Conduct
  pushPage('remedies-1', 'remedies', 'वैदिक ग्रह शांति उपाय, दान एवं मंत्र', 'Vedic Planetary Remedies, Mantras & Charity', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'ग्रह दोष निवारण एवं दशा शांति उपाय', 'Targeted Planetary & Dasha Remedies')}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {data.phaladesh.remedies.map((rem, idx) => (
          <div key={idx} style={cardStyle}>
            <div style={{ fontWeight: 700, color: '#6E1414', fontSize: '10.5px' }}>{lang === 'hi' ? rem.titleHi : rem.titleEn}</div>
            <div style={{ fontStyle: 'italic', fontSize: '8.5px', color: '#78350F', margin: '3px 0' }}>“{rem.shloka}”</div>
            <div style={{ fontWeight: 700, color: '#8B1E1E', fontSize: '9.5px', marginBottom: '3px' }}>{rem.mantra}</div>
            <p style={{ fontSize: '9.5px', margin: 0 }}>{lang === 'hi' ? rem.charityHi : rem.charityEn}</p>
          </div>
        ))}
      </div>
    </>
  ));

  pushPage('remedies-2', 'remedies', 'सदाचार, सेवा एवं आध्यात्मिक जीवन शैली', 'Ethical Conduct, Seva & Spiritual Lifestyle', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, 'वैदिक सदाचार एवं सप्तवार नियमित नियम', 'Daily Vedic Conduct & Weekly Seva')}</h3>
      <div style={cardStyle}>
        <p style={{ fontSize: '9.8px', lineHeight: 1.65, margin: 0 }}>
          {lang === 'hi'
            ? 'वैदिक ज्योतिष में मंत्र और रत्न के साथ-साथ व्यक्ति का आचरण (सदाचार) सर्वाधिक महत्वपूर्ण होता है। माता-पिता एवं गुरुजनों का सम्मान, सत्यवादिता, गौ-सेवा, निर्धनों को अन्नदान और नियमित प्रातःकालीन ध्यान किसी भी प्रतिकूल ग्रह योग को शांत कर जीवन में शांति व समृद्धि लाते हैं।'
            : 'In Vedic tradition, upright character, respect for parents and teachers, compassionate charity, and daily meditation form the strongest shield against planetary afflictions.'}
        </p>
      </div>
    </>
  ));

  // Pages 189–190: 40-Day 6-Week Sadhana & Closing Blessings
  pushPage('sadhana-plan', 'remedies', '40-दिवसीय साप्ताहिक साधना एवं संकल्प विधि', '40-Day 6-Week Vedic Sadhana Protocol', () => (
    <>
      <h3 style={sectionHeadingStyle}>{lang === 'hi' ? data.phaladesh.sadhana40Days.titleHi : data.phaladesh.sadhana40Days.titleEn}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={cardStyle}><strong>{tr(lang, 'प्रातःकालीन नियम:', 'Morning Practice:')}</strong> <p style={{ fontSize: '9.5px', margin: '3px 0 0' }}>{lang === 'hi' ? data.phaladesh.sadhana40Days.morningHi : data.phaladesh.sadhana40Days.morningEn}</p></div>
        <div style={cardStyle}><strong>{tr(lang, 'संध्याकालीन नियम:', 'Evening Practice:')}</strong> <p style={{ fontSize: '9.5px', margin: '3px 0 0' }}>{lang === 'hi' ? data.phaladesh.sadhana40Days.eveningHi : data.phaladesh.sadhana40Days.eveningEn}</p></div>
        <div style={cardStyle}><strong>{tr(lang, 'साप्ताहिक सेवा नियम:', 'Weekly Seva:')}</strong> <p style={{ fontSize: '9.5px', margin: '3px 0 0' }}>{lang === 'hi' ? data.phaladesh.sadhana40Days.weeklyHi : data.phaladesh.sadhana40Days.weeklyEn}</p></div>
      </div>
    </>
  ));

  pushPage('sadhana-checklist', 'remedies', '40-दिवसीय साधना प्रगति तालिका एवं मंगलकामना', '40-Day Practice Checklist & Closing Blessings', () => (
    <>
      <h3 style={sectionHeadingStyle}>{tr(lang, '40-दिवसीय दैनिक साधना चेकलिस्ट (दिवस 1 से 40)', '40-Day Practice Tracker (Days 1–40)')}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '7px', fontSize: '9.5px', marginBottom: '12px' }}>
        {Array.from({ length: 40 }, (_, i) => i + 1).map((day) => (
          <div key={day} style={{ border: '1px solid #D4AF37', borderRadius: '6px', padding: '8px 6px', backgroundColor: '#FAF6EE', textAlign: 'center', fontWeight: 700, color: '#6E1414' }}>
            ☐ {tr(lang, `दिवस ${day}`, `Day ${day}`)}
          </div>
        ))}
      </div>
      <div style={{ ...cardStyle, backgroundColor: '#FFFBEB', textAlign: 'center', padding: '14px' }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#6E1414' }}>॥ सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः ॥</div>
        <p style={{ fontSize: '9.5px', margin: '6px 0 4px', color: '#4A3B32' }}>{S.t('disclaimer', lang)}</p>
        <div style={{ fontWeight: 700, color: '#8B1E1E', fontSize: '10.5px' }}>
          {S.t('app_title', lang)} • {astrologerTag}
        </div>
      </div>
    </>
  ));

  return pages;
}
