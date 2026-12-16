import React, { useMemo, useState } from 'react';
import {
  Crown,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  HeartHandshake,
  ListChecks,
  Loader2,
  Printer,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Star,
  Table2,
  UserCheck,
} from 'lucide-react';
import { ApkDownloadButton } from './ApkDownloadButton';
import { PWAInstallButton } from './PWAInstallButton';
import { BirthDetails, ChartData, ChartStyle, Dignity, Planet } from '../astro/models';
import { dignityOf } from '../astro/ephemeris';
import { DashaPeriod } from '../astro/dasha';
import { kpChain, computeJaiminiAnalysis } from '../astro/kp_bnn_jaimini';
import { PanchangData, SpecialLagnaItem, vedicMonthName } from '../astro/panchang';
import {
  computeShadbalaAndBhavabala,
  getPlanetCondition,
  SEVEN_PLANETS,
} from '../astro/strength';
import { Lang, S, nakshatraLordOf, signLordOf } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  navamsaSign,
  rashiRelationOf,
  RashiRelation,
} from '../astro/varga';
import {
  computeAvakahada,
  MaitriLevel,
} from '../astro/comprehensive_report_engine';
import { generatePhaladeshReport } from '../astro/phaladesh_engine';
import {
  computeAspectsOnBhavaMadhya,
  computeChalitTable,
  computeFullMaitriChakra,
  computeKarakamshaAndSwamsha,
  computePrastaraAshtakavarga,
  SimpleMaitri,
  TempMaitri,
} from '../astro/vedic_systems_extra';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { PdfReportMode } from './PrintDossier';

const RELATION_BADGE: Record<
  RashiRelation,
  { cls: string; hi: string; en: string }
> = {
  own: {
    cls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    hi: 'स्वगृह',
    en: 'Own Sign',
  },
  friend: {
    cls: 'bg-blue-100 text-blue-800 border-blue-300',
    hi: 'मित्र गृह',
    en: 'Friend Sign',
  },
  neutral: {
    cls: 'bg-amber-100 text-amber-800 border-amber-300',
    hi: 'सम गृह',
    en: 'Neutral',
  },
  enemy: {
    cls: 'bg-rose-100 text-rose-800 border-rose-300',
    hi: 'शत्रु गृह',
    en: 'Enemy Sign',
  },
};

/* ===================================================
   TAB 6: PLANETARY POSITIONS (ग्रह स्थिति)
   =================================================== */

export const PlanetaryPositionsView: React.FC<{
  chart: ChartData;
  details: BirthDetails;
  lang: Lang;
  formatDeg: (d: number) => string;
}> = ({ chart, details, lang, formatDeg }) => {
  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2.5">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#8B1E1E]" />
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, `ग्रह स्थिति तालिका — ${details.name}`, `Planetary Positions — ${details.name}`)}
          </h3>
        </div>
        <span className="text-[11px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
          {tr(lang, 'निरयण लाहिरी', 'Sidereal Lahiri')}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/45">
        <table className="w-full text-left text-xs border-collapse min-w-[650px]">
          <thead>
            <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
              <th className="p-2.5">{S.t('planet', lang)}</th>
              <th className="p-2.5">{S.t('sign', lang)}</th>
              <th className="p-2.5">{S.t('degree', lang)}</th>
              <th className="p-2.5">{S.t('nakshatra', lang)}</th>
              <th className="p-2.5 text-center">{S.t('house', lang)}</th>
              <th className="p-2.5">{tr(lang, 'राशि मैत्री', 'Sign Relation')}</th>
              <th className="p-2.5">{S.t('status', lang)}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/20">
            <tr className="bg-amber-50/70 font-semibold text-[#6E1414]">
              <td className="p-2.5 font-bold">{S.t('asc', lang)}</td>
              <td className="p-2.5">{S.sign(chart.lagnaSign, lang)}</td>
              <td className="p-2.5 font-mono">{formatDeg(chart.lagnaLon % 30)}</td>
              <td className="p-2.5">
                {S.nakshatra(Math.floor(chart.lagnaLon / (360 / 27)) % 27, lang)}
              </td>
              <td className="p-2.5 text-center font-bold">1</td>
              <td className="p-2.5 text-gray-500">—</td>
              <td className="p-2.5 text-gray-500">—</td>
            </tr>

            {Object.values(Planet).map((p) => {
              const pos = chart.planets[p];
              const dig = dignityOf(p, pos.sign);
              const rel = rashiRelationOf(p, pos.sign);
              const cond = getPlanetCondition(chart, p);
              const vargottama = pos.sign === navamsaSign(pos.lon);
              const relBadge = RELATION_BADGE[rel];

              return (
                <tr key={p} className="hover:bg-[#FAF6EE]/60 text-gray-800">
                  <td className="p-2.5 font-bold text-[#8B1E1E] whitespace-nowrap">
                    {S.planet(p, lang)}
                    {pos.retro && (
                      <span className="ml-1 text-[10px] bg-red-100 text-red-700 px-1 rounded font-mono">
                        {tr(lang, 'वक्री', 'R')}
                      </span>
                    )}
                    {cond.combust && (
                      <span className="ml-1 text-[10px] bg-orange-100 text-orange-800 px-1 rounded">
                        {tr(lang, 'अस्त', 'C')}
                      </span>
                    )}
                    {vargottama && (
                      <span className="ml-1 text-[10px] bg-purple-100 text-purple-800 px-1 rounded">
                        □
                      </span>
                    )}
                  </td>
                  <td className="p-2.5 font-medium">{S.sign(pos.sign, lang)}</td>
                  <td className="p-2.5 font-mono">{formatDeg(pos.degInSign)}</td>
                  <td className="p-2.5 whitespace-nowrap">
                    {S.nakshatra(pos.nakshatra, lang)}{' '}
                    <span className="text-gray-500 font-mono">
                      ({tr(lang, `च ${pos.pada}`, `P${pos.pada}`)})
                    </span>
                  </td>
                  <td className="p-2.5 text-center font-bold text-[#6E1414]">
                    {chart.houseOf(p)}
                  </td>
                  <td className="p-2.5 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${relBadge.cls}`}
                    >
                      {tr(lang, relBadge.hi, relBadge.en)}
                    </span>
                  </td>
                  <td className="p-2.5 whitespace-nowrap">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        dig === Dignity.exalted
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : dig === Dignity.debilitated
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : dig === Dignity.own
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'text-gray-600'
                      }`}
                    >
                      {S.dignity(dig, lang)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 8: ALL PLANETARY DETAILS (ग्रह स्थिति सब)
   =================================================== */

export const AllPlanetaryDetailsView: React.FC<{
  chart: ChartData;
  lang: Lang;
  formatDeg: (d: number) => string;
}> = ({ chart, lang, formatDeg }) => {
  const { shadbala } = useMemo(() => computeShadbalaAndBhavabala(chart), [chart]);
  const shadMap = Object.fromEntries(shadbala.map((s) => [s.planet, s]));

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2.5">
        <ListChecks className="w-4 h-4 text-[#8B1E1E]" />
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, 'ग्रह स्थिति सब (संपूर्ण सूक्ष्म विवरण)', 'All Planetary Details (Full Vedic + KP Breakdown)')}
          </h3>
          <p className="text-[11px] text-[#5C4B3B]">
            {tr(
              lang,
              'नक्षत्र, चरण, नक्षत्रेश, उपस्वामी (SL), सूक्ष्मस्वामी (SSL), अवस्था व मैत्री',
              'Nakshatra, Pada, Star Lord, Sub Lord, Sub-Sub Lord, Avastha, Dignity & Strength'
            )}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/45">
        <table className="w-full text-left text-[11px] border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
              <th className="p-2 sticky left-0 bg-[#F3E9D2]">{S.t('planet', lang)}</th>
              <th className="p-2">{S.t('sign', lang)}</th>
              <th className="p-2">{tr(lang, 'राशीश', 'Sign Lord')}</th>
              <th className="p-2">{S.t('degree', lang)}</th>
              <th className="p-2">{S.t('nakshatra', lang)}</th>
              <th className="p-2">{tr(lang, 'नक्षत्रेश', 'Star Lord')}</th>
              <th className="p-2">{tr(lang, 'उपस्वामी (SL)', 'Sub Lord')}</th>
              <th className="p-2">{tr(lang, 'सूक्ष्म (SSL)', 'Sub-Sub')}</th>
              <th className="p-2">{tr(lang, 'अवस्था', 'Avastha')}</th>
              <th className="p-2">{tr(lang, 'राशि संबंध', 'Relation')}</th>
              <th className="p-2 text-right">{tr(lang, 'षड्बल', 'Shadbala')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/20">
            {Object.values(Planet).map((p) => {
              const pos = chart.planets[p];
              const chain = kpChain(pos.lon);
              const cond = getPlanetCondition(chart, p);
              const rel = rashiRelationOf(p, pos.sign);
              const relBadge = RELATION_BADGE[rel];
              const sb = shadMap[p];

              return (
                <tr key={p} className="hover:bg-[#FAF6EE]/60 text-gray-800">
                  <td className="p-2 font-bold text-[#8B1E1E] sticky left-0 bg-[#FFFDF9] whitespace-nowrap">
                    {S.planet(p, lang)}
                    {pos.retro ? ` (${tr(lang, 'वक्री', 'R')})` : ''}
                  </td>
                  <td className="p-2 whitespace-nowrap">{S.sign(pos.sign, lang)}</td>
                  <td className="p-2 whitespace-nowrap">{S.planet(signLordOf(pos.sign), lang)}</td>
                  <td className="p-2 font-mono whitespace-nowrap">{formatDeg(pos.degInSign)}</td>
                  <td className="p-2 whitespace-nowrap">
                    {S.nakshatra(pos.nakshatra, lang)} ({pos.pada})
                  </td>
                  <td className="p-2 font-semibold">{S.planet(chain.starLord, lang)}</td>
                  <td className="p-2 font-bold text-[#6B21A8]">{S.planet(chain.subLord, lang)}</td>
                  <td className="p-2 text-gray-600">{S.planet(chain.subSubLord, lang)}</td>
                  <td className="p-2 whitespace-nowrap">
                    {`${tr(lang, cond.baladiHi, cond.baladiEn)} · ${tr(lang, cond.jagradadiHi, cond.jagradadiEn)}`}
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${relBadge.cls}`}>
                      {tr(lang, relBadge.hi, relBadge.en)}
                    </span>
                  </td>
                  <td className="p-2 text-right font-mono font-bold text-[#6E1414]">
                    {sb ? `${sb.totalRupas} (${sb.ratio}x)` : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 9: CHALIT TABLE (चलित तालिका)
   =================================================== */

export const ChalitTableView: React.FC<{
  chart: ChartData;
  lang: Lang;
  formatDeg: (d: number) => string;
}> = ({ chart, lang, formatDeg }) => {
  const rows = useMemo(() => computeChalitTable(chart), [chart]);

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2.5">
        <Table2 className="w-4 h-4 text-[#8B1E1E]" />
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, 'चलित भाव तालिका (भाव संधि व भाव मध्य)', 'Chalit House Table (Start, Midpoint & End)')}
          </h3>
          <p className="text-[11px] text-[#5C4B3B]">
            {tr(
              lang,
              'प्रत्येक भाव का आरंभ अंश, भावमध्य (Midpoint) और समाप्ति अंश',
              'House cusp boundaries (Bhava Arambha, Bhava Madhya & Bhava Anta) and occupants'
            )}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/45">
        <table className="w-full text-left text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
              <th className="p-2.5 text-center">{S.t('house', lang)}</th>
              <th className="p-2.5">{tr(lang, 'भाव आरंभ (Start)', 'Start Sign & Deg')}</th>
              <th className="p-2.5">{tr(lang, 'भावमध्य (Midpoint)', 'Bhava Madhya')}</th>
              <th className="p-2.5">{tr(lang, 'भाव अंत (End)', 'End Sign & Deg')}</th>
              <th className="p-2.5">{tr(lang, 'भावेश', 'Lord')}</th>
              <th className="p-2.5">{tr(lang, 'चलित स्थित ग्रह', 'Planets in Bhava')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/20">
            {rows.map((r) => (
              <tr key={r.house} className="hover:bg-[#FAF6EE]/60">
                <td className="p-2.5 text-center font-extrabold text-[#8B1E1E]">{r.house}</td>
                <td className="p-2.5 whitespace-nowrap">
                  <span className="font-semibold text-[#3B1818]">{S.sign(r.startSign, lang)}</span>{' '}
                  <span className="font-mono text-gray-600">{formatDeg(r.startDegInSign)}</span>
                </td>
                <td className="p-2.5 whitespace-nowrap bg-amber-50/45">
                  <span className="font-bold text-[#6E1414]">{S.sign(r.midSign, lang)}</span>{' '}
                  <span className="font-mono font-semibold text-[#8B1E1E]">
                    {formatDeg(r.midDegInSign)}
                  </span>
                </td>
                <td className="p-2.5 whitespace-nowrap">
                  <span className="font-semibold text-[#3B1818]">{S.sign(r.endSign, lang)}</span>{' '}
                  <span className="font-mono text-gray-600">{formatDeg(r.endDegInSign)}</span>
                </td>
                <td className="p-2.5 font-semibold text-[#6B21A8]">{S.planet(r.lord, lang)}</td>
                <td className="p-2.5 font-semibold text-emerald-800">
                  {r.occupants.length > 0
                    ? r.occupants.map((p) => S.planet(p, lang)).join(', ')
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 10: BIRTH DETAILS & AVAKHADA CHAKRA (जन्म विवरण)
   =================================================== */

export const BirthDetailsAvakhadaView: React.FC<{
  chart: ChartData;
  details: BirthDetails;
  birthPanchang: PanchangData;
  specialLagnas: SpecialLagnaItem[];
  lang: Lang;
  dateStr: string;
  timeStr: string;
  formatDeg: (d: number) => string;
  formatTime: (d: Date) => string;
}> = ({
  chart,
  details,
  birthPanchang,
  specialLagnas,
  lang,
  dateStr,
  timeStr,
  formatDeg,
  formatTime,
}) => {
  const avakahada = useMemo(() => computeAvakahada(chart), [chart]);
  const moonPos = chart.planets[Planet.moon];

  const avRows = [
    { k: tr(lang, 'वर्ण', 'Varna'), v: tr(lang, avakahada.varnaHi, avakahada.varnaEn) },
    { k: tr(lang, 'वश्य', 'Vashya'), v: tr(lang, avakahada.vashyaHi, avakahada.vashyaEn) },
    { k: tr(lang, 'योनि', 'Yoni'), v: tr(lang, avakahada.yoniHi, avakahada.yoniEn) },
    { k: tr(lang, 'गण', 'Gana'), v: tr(lang, avakahada.ganaHi, avakahada.ganaEn) },
    { k: tr(lang, 'नाड़ी', 'Nadi'), v: tr(lang, avakahada.nadiHi, avakahada.nadiEn) },
    { k: tr(lang, 'राशि स्वामी', 'Sign Lord'), v: S.planet(avakahada.rashiLord, lang) },
    {
      k: tr(lang, 'जन्म नक्षत्र (चरण)', 'Birth Nakshatra (Pada)'),
      v: `${S.nakshatra(moonPos.nakshatra, lang)} (${moonPos.pada})`,
    },
    {
      k: tr(lang, 'नक्षत्र स्वामी', 'Nakshatra Lord'),
      v: S.planet(nakshatraLordOf(moonPos.nakshatra), lang),
    },
    { k: tr(lang, 'नामाक्षर', 'Name Syllable'), v: avakahada.nakshatraAlphabet },
    { k: tr(lang, 'तत्व', 'Tatva (Element)'), v: tr(lang, avakahada.tatvaHi, avakahada.tatvaEn) },
    { k: tr(lang, 'पाया (पाद)', 'Paya'), v: tr(lang, avakahada.payaHi, avakahada.payaEn) },
    { k: tr(lang, 'युंजा / हंसक', 'Yunja / Hansak'), v: `${tr(lang, avakahada.yunjaHi, avakahada.yunjaEn)} · ${tr(lang, avakahada.hansakHi, avakahada.hansakEn)}` },
    { k: tr(lang, 'घातक राशि / वार', 'Ghatak Sign / Day'), v: `${tr(lang, avakahada.ghatakSignHi, avakahada.ghatakSignEn)} · ${tr(lang, avakahada.ghatakDayHi, avakahada.ghatakDayEn)}` },
  ];

  return (
    <div className="space-y-4">
      {/* Basic Birth Info */}
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2">
          <UserCheck className="w-4 h-4 text-[#8B1E1E]" />
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, 'मूल जन्म विवरण (Birth Information)', 'Core Birth Details')}
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="bg-[#FAF6EE] p-2.5 rounded-xl border border-[#D8C8A8]">
            <span className="text-[10.5px] text-[#6B5B4E] block">{S.t('name', lang)}</span>
            <strong className="text-[#6E1414]">{details.name}</strong>
          </div>
          <div className="bg-[#FAF6EE] p-2.5 rounded-xl border border-[#D8C8A8]">
            <span className="text-[10.5px] text-[#6B5B4E] block">{tr(lang, 'जन्म दिनांक व समय', 'Date & Time')}</span>
            <strong className="text-[#6E1414]">{dateStr} · {timeStr}</strong>
          </div>
          <div className="bg-[#FAF6EE] p-2.5 rounded-xl border border-[#D8C8A8]">
            <span className="text-[10.5px] text-[#6B5B4E] block">{tr(lang, 'जन्म स्थान', 'Birth Place')}</span>
            <strong className="text-[#6E1414]">
              {(details.place as any)[lang] ?? details.place.en}
            </strong>
            <span className="block text-[10px] font-mono text-gray-500">
              {details.place.lat.toFixed(2)}°N, {details.place.lon.toFixed(2)}°E
            </span>
          </div>
          <div className="bg-[#FAF6EE] p-2.5 rounded-xl border border-[#D8C8A8]">
            <span className="text-[10.5px] text-[#6B5B4E] block">{tr(lang, 'संवत्सर व मास', 'Samvat & Month')}</span>
            <strong className="text-[#6E1414]">
              {vedicMonthName(birthPanchang.vedicMonthIndex, lang)} · {birthPanchang.vikramSamvat}
            </strong>
            <span className="block text-[10px] text-gray-500">
              {tr(lang, 'सूर्योदय:', 'Sunrise:')} {formatTime(birthPanchang.sunrise)}
            </span>
          </div>
        </div>
      </div>

      {/* Avakhada Chakra */}
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, 'अवकहड़ा चक्र (Avakhada Chakra)', 'Avakhada Chakra Details')}
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
          {avRows.map((item, idx) => (
            <div key={idx} className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-xl p-2.5">
              <span className="text-[10.5px] text-[#6B5B4E] block">{item.k}</span>
              <strong className="text-[#6E1414] mt-0.5 block">{item.v}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* 8 Classical Special Lagnas */}
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
        <h3 className="text-sm sm:text-base font-bold text-[#6E1414] border-b border-[#D4AF37]/45 pb-2">
          {tr(lang, 'अष्ट विशेष लग्न (8 Special Lagnas)', 'Eight Classical Special Lagnas')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          {specialLagnas.map((sl) => (
            <div key={sl.id} className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-xl p-2.5">
              <div className="flex justify-between items-center font-bold text-[#6E1414]">
                <span>{tr(lang, sl.nameHi, sl.nameEn)}</span>
                <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-[#D4AF37]/40">
                  {tr(lang, `भा ${sl.house}`, `H${sl.house}`)}
                </span>
              </div>
              <div className="font-semibold text-[#8B1E1E] mt-0.5">
                {S.sign(sl.sign, lang)} · <span className="font-mono">{formatDeg(sl.degInSign)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 13 & 14: KARAKAMSHA & SWAMSHA CHARTS
   =================================================== */

export const JaiminiSpecialChartView: React.FC<{
  mode: 'karakamsha' | 'swamsha';
  chart: ChartData;
  lang: Lang;
  chartStyle: ChartStyle;
}> = ({ mode, chart, lang, chartStyle }) => {
  const ks = useMemo(() => computeKarakamshaAndSwamsha(chart), [chart]);
  const jaimini = useMemo(() => computeJaiminiAnalysis(chart), [chart]);
  const view = mode === 'karakamsha' ? ks.karakamshaView : ks.swamshaView;
  const ChartComp =
    chartStyle === 'north' ? NorthChart : chartStyle === 'east' ? EastChart : SouthChart;
  const lagnaOccupants =
    mode === 'karakamsha' ? ks.karakamshaPlanetsInLagna : ks.swamshaPlanetsInLagna;

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2.5">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-[#8B1E1E]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                {mode === 'karakamsha'
                  ? tr(lang, 'कारकांश कुंडली (Karakamsha Chart)', 'Karakamsha Chart (Jaimini)')
                  : tr(lang, 'स्वांश कुंडली (Swamsha Chart)', 'Swamsha Chart (Jaimini)')}
              </h3>
              <p className="text-[11px] text-[#5C4B3B]">
                {mode === 'karakamsha'
                  ? tr(
                      lang,
                      'आत्मकारक ग्रह की नवांश राशि को लग्न मानकर जन्म राश्यानुसार ग्रह स्थिति',
                      'Atmakaraka’s Navamsha sign set as Lagna with D1 planetary placements'
                    )
                  : tr(
                      lang,
                      'आत्मकारक ग्रह की नवांश राशि को लग्न मानकर नवांश ग्रहों की स्थिति',
                      'Atmakaraka’s Navamsha sign set as Lagna with D9 planetary placements'
                    )}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-amber-50 border border-[#D4AF37] px-3 py-1 rounded-full text-[#8B1E1E]">
            AK: {S.planet(ks.ak.planet, lang)} → {S.sign(ks.akD9Sign, lang)}
          </span>
        </div>

        <div className="flex justify-center">
          <ChartComp
            view={view}
            lang={lang}
            centerBadge={mode === 'karakamsha' ? tr(lang, 'का', 'KL') : tr(lang, 'स्व', 'SL')}
          />
        </div>

        <div className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-xl p-3 text-xs text-[#3B1818] space-y-1">
          <div className="font-bold text-[#6E1414]">
            {tr(lang, 'जैमिनी विश्लेषण सार:', 'Jaimini Synthesis:')}
          </div>
          <p>
            {`${tr(lang, 'आत्मकारक ग्रह', 'Atmakaraka')}: ${S.planet(ks.ak.planet, lang)} → ${S.sign(ks.akD9Sign, lang)} (D9). ${
              lagnaOccupants.length > 0
                ? `${S.t('planets_label', lang)}: ${lagnaOccupants.map((p) => S.planet(p, lang)).join(', ')}`
                : `${tr(lang, 'राशीश', 'Sign Lord')}: ${S.planet(signLordOf(ks.akD9Sign), lang)}`
            }`}
          </p>
        </div>

        {/* 8 Chara Karakas strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
          {jaimini.karakas.map((ck) => (
            <div key={ck.code} className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-lg p-2">
              <div className="flex justify-between text-[10px] font-bold text-[#8B1E1E]">
                <span>{ck.code}</span>
                <span className="text-gray-500">{ck.effectiveDeg.toFixed(1)}°</span>
              </div>
              <div className="font-bold text-[#3B1818] mt-0.5">
                {S.planet(ck.planet, lang)} ({S.sign(ck.sign, lang)})
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 17: PRASTARA ASHTAKAVARGA (प्रस्तरअष्टकवर्ग)
   =================================================== */

export const PrastaraAshtakavargaView: React.FC<{
  chart: ChartData;
  lang: Lang;
}> = ({ chart, lang }) => {
  const [selectedPlanet, setSelectedPlanet] = useState<Planet>(Planet.sun);
  const prastara = useMemo(() => computePrastaraAshtakavarga(chart), [chart]);
  const table = prastara[selectedPlanet];

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-2.5">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-4 h-4 text-[#8B1E1E]" />
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
              {tr(lang, 'प्रस्तर अष्टकवर्ग चक्र (Prastara Ashtakavarga)', 'Prastara Ashtakavarga Matrix')}
            </h3>
            <p className="text-[11px] text-[#5C4B3B]">
              {tr(
                lang,
                'प्रत्येक ग्रह के लिए सभी ८ कारकों (सूर्य–शनि व लग्न) द्वारा प्रदत्त १/० बिंदु तालिका',
                '8-contributor (Sun–Saturn & Lagna) benefic bindu contribution across 12 signs'
              )}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold bg-[#FAF6EE] border border-[#D4AF37] px-3 py-1 rounded-full text-[#6E1414]">
          {tr(lang, `कुल बिंदु: ${table.grandTotal}`, `Total Bindus: ${table.grandTotal}`)}
        </span>
      </div>

      {/* 7-Planet Switcher */}
      <div className="flex flex-wrap gap-1.5">
        {SEVEN_PLANETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setSelectedPlanet(p)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              selectedPlanet === p
                ? 'bg-[#8B1E1E] text-white border-[#8B1E1E]'
                : 'bg-[#FAF6EE] text-[#6E1414] border-[#D4AF37]/50 hover:bg-[#F3E9D2]'
            }`}
          >
            {S.planet(p, lang)} ({prastara[p].grandTotal})
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/45">
        <table className="w-full text-center text-[11px] border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
              <th className="p-2 text-left sticky left-0 bg-[#F3E9D2]">
                {tr(lang, 'प्रदाता कारक', 'Contributor')}
              </th>
              {Array.from({ length: 12 }, (_, i) => (
                <th key={i} className="p-2">
                  {S.sign(i + 1, lang).slice(0, 3)}
                </th>
              ))}
              <th className="p-2">{tr(lang, 'योग', 'Sum')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/20">
            {table.rows.map((row) => (
              <tr key={row.contributor} className="hover:bg-[#FAF6EE]">
                <td className="p-2 text-left font-bold text-[#8B1E1E] sticky left-0 bg-[#FFFDF9]">
                  {row.contributor === 'lagna'
                    ? S.t('asc_short', lang)
                    : S.planet(row.contributor, lang)}{' '}
                  <span className="text-[10px] font-normal text-gray-500">
                    ({S.sign(row.refSign, lang).slice(0, 3)})
                  </span>
                </td>
                {row.cells.map((v, idx) => (
                  <td
                    key={idx}
                    className={`p-2 font-mono ${
                      v === 1 ? 'font-bold text-emerald-700 bg-emerald-50/40' : 'text-gray-300'
                    }`}
                  >
                    {v}
                  </td>
                ))}
                <td className="p-2 font-bold font-mono text-[#6E1414]">{row.total}</td>
              </tr>
            ))}
            <tr className="bg-[#F3E9D2]/70 font-extrabold text-[#6E1414]">
              <td className="p-2 text-left sticky left-0 bg-[#F3E9D2]">
                {tr(lang, 'कुल BAV बिंदु', 'BAV Total')}
              </td>
              {table.signTotals.map((sum, idx) => (
                <td key={idx} className="p-2 font-mono">
                  {sum}
                </td>
              ))}
              <td className="p-2 font-mono">{table.grandTotal}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 18: ASPECTS ON HOUSE MIDPOINTS (भावमध्य पर दृष्टि)
   =================================================== */

export const BhavaMadhyaAspectsView: React.FC<{
  chart: ChartData;
  lang: Lang;
  formatDeg: (d: number) => string;
}> = ({ chart, lang, formatDeg }) => {
  const rows = useMemo(() => computeAspectsOnBhavaMadhya(chart), [chart]);

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
      <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2.5">
        <Eye className="w-4 h-4 text-[#8B1E1E]" />
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, 'भावमध्य पर स्पष्ट ग्रह दृष्टि (विरूप में)', 'Planetary Aspects on House Midpoints (Virupas)')}
          </h3>
          <p className="text-[11px] text-[#5C4B3B]">
            {tr(
              lang,
              'बृहत् पराशर होरा शास्त्र (अ. २६) अनुसार ६० विरूप (१ रूप) पैमाने पर द्वादश भावमध्य दृष्टि बल',
              'Exact BPHS Sphuta Drishti values (0–60 Virupas) cast on each Bhava Madhya cusp'
            )}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/45">
        <table className="w-full text-center text-[11px] border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
              <th className="p-2 text-left sticky left-0 bg-[#F3E9D2]">
                {tr(lang, 'भावमध्य', 'Bhava Mid')}
              </th>
              {SEVEN_PLANETS.map((p) => (
                <th key={p} className="p-2">
                  {S.planetShort(p, lang)}
                </th>
              ))}
              <th className="p-2 text-emerald-800">{tr(lang, 'शुभ योग', 'Benefic')}</th>
              <th className="p-2 text-rose-800">{tr(lang, 'पाप योग', 'Malefic')}</th>
              <th className="p-2">{tr(lang, 'शुद्ध बल', 'Net')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/20">
            {rows.map((row) => (
              <tr key={row.house} className="hover:bg-[#FAF6EE]">
                <td className="p-2 text-left font-bold text-[#6E1414] sticky left-0 bg-[#FFFDF9]">
                  {tr(lang, `भा ${row.house}`, `H${row.house}`)}{' '}
                  <span className="text-[10px] font-normal text-gray-500">
                    ({S.sign(row.midSign, lang).slice(0, 3)} {formatDeg(row.midLon % 30)})
                  </span>
                </td>
                {SEVEN_PLANETS.map((p) => {
                  const cell = row.aspects[p];
                  return (
                    <td
                      key={p}
                      className={`p-2 font-mono ${
                        cell.virupas >= 45
                          ? 'font-bold text-[#6E1414] bg-amber-50/70'
                          : cell.virupas > 0
                          ? 'text-gray-800'
                          : 'text-gray-300'
                      }`}
                    >
                      {cell.virupas > 0 ? cell.virupas.toFixed(0) : '0'}
                    </td>
                  );
                })}
                <td className="p-2 font-mono font-bold text-emerald-700">
                  +{row.netBeneficVirupas.toFixed(0)}
                </td>
                <td className="p-2 font-mono font-bold text-rose-700">
                  -{row.netMaleficVirupas.toFixed(0)}
                </td>
                <td
                  className={`p-2 font-mono font-extrabold ${
                    row.netScoreVirupas >= 0 ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {row.netScoreVirupas >= 0 ? `+${row.netScoreVirupas.toFixed(0)}` : row.netScoreVirupas.toFixed(0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ===================================================
   TAB 19: MAITRI CHAKRA (मैत्री चक्र — ३ तालिकाएँ)
   =================================================== */

export const MaitriChakraView: React.FC<{
  chart: ChartData;
  lang: Lang;
}> = ({ chart, lang }) => {
  const maitri = useMemo(() => computeFullMaitriChakra(chart), [chart]);

  const simpleLabel = (v: SimpleMaitri) => {
    if (v === 'self') return '—';
    if (v === 'friend') return tr(lang, 'मित्र', 'Friend');
    if (v === 'enemy') return tr(lang, 'शत्रु', 'Enemy');
    return tr(lang, 'सम', 'Neutral');
  };

  const tempLabel = (v: TempMaitri) => {
    if (v === 'self') return '—';
    return v === 'friend' ? tr(lang, 'मित्र', 'Friend') : tr(lang, 'शत्रु', 'Enemy');
  };

  const panchadhaLabel = (v: MaitriLevel | 'self') => {
    if (v === 'self') return '—';
    const map: Record<MaitriLevel, { hi: string; en: string }> = {
      adhimitra: { hi: 'अधिमित्र', en: 'Best Fr.' },
      mitra: { hi: 'मित्र', en: 'Friend' },
      sama: { hi: 'सम', en: 'Neutral' },
      shatru: { hi: 'शत्रु', en: 'Enemy' },
      adhishatru: { hi: 'अधिशत्रु', en: 'Bitter En.' },
    };
    return tr(lang, map[v].hi, map[v].en);
  };

  const cellClass = (v: string) => {
    if (v === 'self') return 'text-gray-400';
    if (v === 'adhimitra' || v === 'friend') return 'bg-emerald-50 text-emerald-800 font-bold';
    if (v === 'mitra') return 'bg-blue-50 text-blue-800 font-semibold';
    if (v === 'shatru' || v === 'enemy') return 'bg-orange-50 text-orange-800 font-semibold';
    if (v === 'adhishatru') return 'bg-rose-100 text-rose-900 font-bold';
    return 'bg-amber-50/40 text-amber-900';
  };

  const renderGrid = (
    title: string,
    sub: string,
    getter: (p: Planet, q: Planet) => string,
    formatter: (v: any) => string
  ) => (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-2.5">
      <div className="border-b border-[#D4AF37]/40 pb-2">
        <h4 className="text-xs sm:text-sm font-bold text-[#6E1414]">{title}</h4>
        <p className="text-[11px] text-[#5C4B3B]">{sub}</p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/45">
        <table className="w-full text-center text-[11px] border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-[#F3E9D2]/90 text-[#6E1414] font-bold border-b border-[#D4AF37]">
              <th className="p-2 text-left sticky left-0 bg-[#F3E9D2]">{S.t('planet', lang)}</th>
              {maitri.planets.map((q) => (
                <th key={q} className="p-2">
                  {S.planetShort(q, lang)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D4AF37]/20">
            {maitri.planets.map((p) => (
              <tr key={p}>
                <td className="p-2 text-left font-bold text-[#8B1E1E] sticky left-0 bg-[#FFFDF9]">
                  {S.planet(p, lang)}
                </td>
                {maitri.planets.map((q) => {
                  const val = getter(p, q);
                  return (
                    <td key={q} className={`p-2 ${cellClass(val)}`}>
                      {formatter(val)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 px-1">
        <HeartHandshake className="w-4 h-4 text-[#8B1E1E]" />
        <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
          {tr(lang, 'ग्रह मैत्री चक्र (नैसर्गिक, तात्कालिक व पंचधा)', 'Planetary Friendship (Maitri Chakra)')}
        </h3>
      </div>

      {renderGrid(
        tr(lang, '१. पंचधा मैत्री चक्र (5-Fold Compound Friendship)', '1. Panchadha Maitri (5-Fold Compound Friendship)'),
        tr(
          lang,
          'नैसर्गिक और तात्कालिक मैत्री के योग से वास्तविक फलदायी संबंध',
          'Combined Permanent + Temporary friendship governing true planetary cooperation'
        ),
        (p, q) => maitri.panchadha[p][q],
        panchadhaLabel
      )}

      {renderGrid(
        tr(lang, '२. तात्कालिक मैत्री चक्र (Temporary Friendship)', '2. Tatkalika Maitri (Temporary Friendship)'),
        tr(
          lang,
          'कुंडली में ग्रह से २, ३, ४, १०, ११, १२वें स्थान पर स्थित ग्रह तात्कालिक मित्र होते हैं',
          'Planets in houses 2, 3, 4, 10, 11, or 12 from another planet become temporary friends'
        ),
        (p, q) => maitri.tatkalika[p][q],
        tempLabel
      )}

      {renderGrid(
        tr(lang, '३. नैसर्गिक मैत्री चक्र (Permanent Friendship)', '3. Naisargika Maitri (Natural Friendship)'),
        tr(
          lang,
          'महर्षि पराशर द्वारा निर्धारित सप्तग्रहों का स्थायी संबंध',
          'Classical eternal planetary friendship per Brihat Parashar Hora Shastra'
        ),
        (p, q) => maitri.naisargika[p][q],
        simpleLabel
      )}
    </div>
  );
};

/* ===================================================
   TAB 20: DOWNLOAD PDF HUB (डाउनलोड पीडीएफ)
   =================================================== */

export const DownloadPdfTabView: React.FC<{
  details: BirthDetails;
  lang: Lang;
  isGeneratingPdf: PdfReportMode | null;
  pdfProgress: { done: number; total: number } | null;
  onDownloadPdf: (mode: PdfReportMode) => void;
}> = ({ details, lang, isGeneratingPdf, pdfProgress, onDownloadPdf }) => {
  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-4 sm:p-6 shadow-xs space-y-4">
      <div className="border-b border-[#D4AF37]/45 pb-3">
        <h3 className="text-base sm:text-lg font-bold text-[#6E1414]">
          {tr(lang, `कुंडली PDF रिपोर्ट डाउनलोड — ${details.name}`, `Download Kundli PDF Reports — ${details.name}`)}
        </h3>
        <p className="text-xs text-[#5C4B3B] mt-0.5">
          {tr(
            lang,
            'आपकी वास्तविक कुंडली गणना पर आधारित उच्च-गुणवत्ता प्रिंट-रेडी PDF फाइलें',
            'Print-ready PDF reports generated dynamically from your exact Kundli calculations'
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#6E1414] font-bold text-sm">
              <FileText className="w-4 h-4 text-[#D4AF37]" />
              <span>{tr(lang, 'संक्षिप्त कुंडली PDF (Summary)', 'Summary Kundli PDF')}</span>
            </div>
            <p className="text-xs text-[#5C4B3B] mt-1.5 leading-relaxed">
              {tr(
                lang,
                'लग्न व नवांश कुंडली, ग्रह स्पष्ट तालिका, पंचांग एवं सक्रिय विंशोत्तरी दशा का त्वरित २-पृष्ठीय सारांश।',
                'Quick 2-page executive Kundli sheet with Lagna/D9 charts, planetary longitudes, Panchang & active Dasha.'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={isGeneratingPdf !== null}
            onClick={() => onDownloadPdf('summary')}
            className="w-full h-10 bg-white hover:bg-amber-50 disabled:opacity-60 text-[#6E1414] border border-[#D4AF37] rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2"
          >
            {isGeneratingPdf === 'summary' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#8B1E1E]" />
                <span>{tr(lang, 'तैयार हो रहा है...', 'Generating...')}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#8B1E1E]" />
                <span>{tr(lang, 'संक्षिप्त PDF डाउनलोड करें', 'Download Summary PDF')}</span>
              </>
            )}
          </button>
        </div>

        <div className="bg-[linear-gradient(135deg,#FFFDF7,#F6ECDA)] border-2 border-[#D4AF37] rounded-xl p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#6E1414] font-bold text-sm">
              <Printer className="w-4 h-4 text-[#8B1E1E]" />
              <span>{tr(lang, 'संपूर्ण फलादेश PDF (200+ पृष्ठ)', 'Complete Kundli Phaladesh PDF')}</span>
            </div>
            <p className="text-xs text-[#5C4B3B] mt-1.5 leading-relaxed">
              {tr(
                lang,
                'संपूर्ण षोडशवर्ग (D1–D60), अष्टकवर्ग, षड्बल, केपी, जैमिनी, लाल किताब, वर्षफल, अंकज्योतिष, दशा-प्रत्यंतर एवं विस्तृत फलादेश निबंध।',
                'Complete 200+ page report with D1–D60 charts, Ashtakavarga, Shadbala, KP, Jaimini, Lal Kitab, Varshaphal, Dashas & deep essays.'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={isGeneratingPdf !== null}
            onClick={() => onDownloadPdf('complete')}
            className="w-full h-10 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 disabled:opacity-65 text-white border border-[#D4AF37]/60 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 shadow-xs"
          >
            {isGeneratingPdf === 'complete' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#F5D076]" />
                <span>
                  {pdfProgress
                    ? `${pdfProgress.done}/${pdfProgress.total}`
                    : tr(lang, 'गणना हो रही है...', 'Building...')}
                </span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-[#F5D076]" />
                <span>{tr(lang, 'संपूर्ण फलादेश PDF डाउनलोड करें', 'Download Complete Report PDF')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Android APK Download Card */}
      <div className="bg-[#FAF6EE] border border-[#D4AF37]/75 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-[#6E1414] font-bold text-sm">
            <Smartphone className="w-4 h-4 text-[#8B1E1E] shrink-0" />
            <span>
              {tr(
                lang,
                'Android / iPhone ऐप इंस्टॉल करें (WebAPK — बिना Parse Error)',
                'Install Android / iOS App (WebAPK — Zero Parse Error)'
              )}
            </span>
          </div>
          <p className="text-xs text-[#5C4B3B] leading-relaxed">
            {tr(
              lang,
              'मोबाइल की होम स्क्रीन पर सीधे ऐप की तरह इंस्टॉल करें (PWA), या 100% ऑफ़लाइन HTML ऐप फ़ाइल डाउनलोड करें।',
              'Install directly to your Android or iOS home screen as a PWA, or download the standalone 100% offline HTML app.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PWAInstallButton
            lang={lang}
            label={tr(lang, 'इंस्टॉल करें', 'Install App')}
            className="h-10 px-4 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white border border-[#D4AF37]/60 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 shrink-0 shadow-xs whitespace-nowrap cursor-pointer"
            iconClassName="w-4 h-4 text-[#F5D076]"
          />
          <ApkDownloadButton
            href="/shri_sampurna_astrology_offline.html"
            fileName="Shri_Sampurna_Astrology_Offline.html"
            label={tr(lang, 'ऑफ़लाइन HTML ऐप', 'Offline HTML App')}
            downloadingLabel={tr(lang, 'डाउनलोड हो रहा है...', 'Downloading...')}
            className="h-10 px-3.5 bg-white hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap"
            iconClassName="w-3.5 h-3.5 text-[#8B1E1E]"
          />
        </div>
      </div>
    </div>
  );
};

/* ===================================================
   QUICK ACCESS DEEP VIEW: RAJ YOGA & DOSHAS
   =================================================== */

export const RajYogaDoshaView: React.FC<{
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  lang: Lang;
}> = ({ chart, details, dashaList, lang }) => {
  const report = useMemo(
    () => generatePhaladeshReport(chart, dashaList, new Date(), details),
    [chart, dashaList, details]
  );

  const yogas = report.yogas.filter((y) => y.category !== 'dosha');
  const doshas = report.yogas.filter((y) => y.category === 'dosha');

  return (
    <div className="space-y-4">
      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2">
          <Crown className="w-4 h-4 text-[#8B1E1E]" />
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, `राज योग एवं धन योग (${yogas.length})`, `Raj Yogas & Wealth Combinations (${yogas.length})`)}
          </h3>
        </div>

        {yogas.length === 0 ? (
          <p className="text-xs text-[#5C4B3B]">
            {tr(
              lang,
              'इस कुंडली में कर्म और परिश्रम से राजयोग समान उन्नति के संकेत विद्यमान हैं।',
              'Gradual self-made rise through karma and planetary periods.'
            )}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {yogas.map((y, idx) => (
              <div
                key={idx}
                className="bg-[#FAF6EE] border border-[#D4AF37]/65 rounded-xl p-3 space-y-1.5"
              >
                <div className="font-bold text-xs sm:text-sm text-[#8B1E1E]">
                  {tr(lang, y.nameHi, y.nameEn)}
                </div>
                <p className="text-[11px] font-serif text-[#6E1414]/80 italic">{y.shloka}</p>
                <p className="text-xs text-[#3B1818] leading-relaxed">
                  {tr(lang, y.descHi, y.descEn)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D4AF37]/45 pb-2">
          <ShieldAlert className="w-4 h-4 text-[#8B1E1E]" />
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(lang, `दोष विश्लेषण व परिहार (${doshas.length})`, `Dosha Screening & Mitigations (${doshas.length})`)}
          </h3>
        </div>

        {doshas.length === 0 ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-900 font-semibold">
            {tr(
              lang,
              'मांगलिक दोष एवं कालसर्प दोष जैसे प्रमुख कठोर दोष नहीं पाए गए।',
              'No major Mangal Dosha or Kaal Sarp Dosha detected in this chart.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {doshas.map((d, idx) => (
              <div
                key={idx}
                className="bg-rose-50/70 border border-rose-200 rounded-xl p-3 space-y-1.5"
              >
                <div className="font-bold text-xs sm:text-sm text-rose-900">
                  {tr(lang, d.nameHi, d.nameEn)}
                </div>
                <p className="text-[11px] font-serif text-rose-800/80 italic">{d.shloka}</p>
                <p className="text-xs text-rose-950 leading-relaxed">
                  {tr(lang, d.descHi, d.descEn)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
