import React, { useMemo } from 'react';
import { ChartData } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  SEVEN_PLANETS,
  computeAshtakavarga,
  computeShadbalaAndBhavabala,
} from '../astro/strength';
import { AshtakavargaMatrix } from './AshtakavargaMatrix';
import { BarChart3, Shield } from 'lucide-react';

interface StrengthSectionProps {
  chart: ChartData;
  lang: Lang;
  focusSection?: 'all' | 'ashtakavarga' | 'shadbala';
}

export const StrengthSection: React.FC<StrengthSectionProps> = ({
  chart,
  lang,
  focusSection = 'all',
}) => {
  const av = useMemo(() => computeAshtakavarga(chart), [chart]);
  const { shadbala, bhavabala } = useMemo(() => computeShadbalaAndBhavabala(chart), [chart]);
  const showAshtakavarga = focusSection === 'all' || focusSection === 'ashtakavarga';
  const showShadbala = focusSection === 'all' || focusSection === 'shadbala';

  const shadbalaSummary = useMemo(() => {
    const sorted = [...shadbala].sort((a, b) => b.ratio - a.ratio);
    const rankMap = new Map<string, number>();
    sorted.forEach((item, idx) => rankMap.set(item.planet, idx + 1));
    const maxRupas = Math.max(
      10,
      ...shadbala.map((s) => Math.max(s.totalRupas, s.requiredRupas))
    );
    return { rankMap, maxRupas };
  }, [shadbala]);

  const bhavabalaSummary = useMemo(() => {
    const maxRupas = Math.max(10, ...bhavabala.map((b) => b.totalRupas));
    const topHouse = bhavabala.reduce(
      (best, cur) => (cur.totalRupas > best.totalRupas ? cur : best),
      bhavabala[0]
    );
    return { maxRupas, topHouse };
  }, [bhavabala]);

  return (
    <div className="space-y-4 sm:space-y-5 min-w-0">
      {/* 1. VISUAL ASHTAKAVARGA MATRIX (12 HOUSES × 7 PLANETS HEAT-MAP) */}
      {showAshtakavarga && <AshtakavargaMatrix chart={chart} av={av} lang={lang} />}

      {/* 2. SARVASHTAKAVARGA & BHINNASHTAKAVARGA (SIGN-WISE & SHODHYA PINDA) */}
      {showAshtakavarga && (
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#8B1E1E]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                {tr(
                  lang,
                  'अष्टकवर्ग विश्लेषण (सर्वाष्टकवर्ग व भिन्नाष्टकवर्ग)',
                  'Ashtakavarga Strength (Sarvashtakavarga & Bhinnashtakavarga)'
                )}
              </h3>
              <p className="text-xs text-[#5C4B3B]">
                {tr(
                  lang,
                  'कुल 337 बिंदु (28+ बिंदु वाला भाव विशेष शुभ और फलदायी माना जाता है)',
                  '337 Total Bindus across 12 Signs (28+ Bindus indicate strong house prosperity)'
                )}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-[#FAF6EE] border border-[#D4AF37] px-3 py-1 rounded-full text-[#6E1414]">
            {tr(lang, `कुल बिंदु: ${av.savTotal}`, `Total SAV: ${av.savTotal}`)}
          </span>
        </div>

        {/* House-wise SAV Summary Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-12 gap-2">
          {av.savByHouse.map((pts, idx) => {
            const h = idx + 1;
            const sign = ((chart.lagnaSign + h - 2) % 12) + 1;
            const strong = pts >= 28;
            return (
              <div
                key={h}
                className={`rounded-xl border p-2 text-center ${
                  strong
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : pts < 25
                    ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                    : 'bg-[#FAF6EE] border-[#D8C8A8] text-[#3B1818]'
                }`}
              >
                <div className="text-[10px] font-bold">
                  {tr(lang, `भा ${h}`, `H${h}`)}
                </div>
                <div className="text-[10px] text-gray-600 truncate">
                  {S.sign(sign, lang).slice(0, 4)}
                </div>
                <div className="text-base font-extrabold mt-0.5">{pts}</div>
              </div>
            );
          })}
        </div>

        {/* Full BAV & Shodhya Pinda Matrix */}
        <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/40">
          <table className="w-full text-left text-[11px] border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="p-2 sticky left-0 bg-[#F3E9D2]">{S.t('planet', lang)}</th>
                {Array.from({ length: 12 }, (_, i) => (
                  <th key={i} className="p-2 text-center">
                    {S.sign(i + 1, lang).slice(0, 3)}
                  </th>
                ))}
                <th className="p-2 text-center">{tr(lang, 'कुल', 'Total')}</th>
                <th className="p-2 text-center">{tr(lang, 'शोध्य पिंड', 'Shodhya Pinda')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/20">
              {SEVEN_PLANETS.map((p) => (
                <tr key={p} className="hover:bg-[#FAF6EE]">
                  <td className="p-2 font-bold text-[#8B1E1E] sticky left-0 bg-white">
                    {S.planet(p, lang)}
                  </td>
                  {av.bav[p].map((val, idx) => (
                    <td
                      key={idx}
                      className={`p-2 text-center font-mono ${
                        val >= 5 ? 'font-bold text-emerald-700' : val <= 2 ? 'text-rose-700' : ''
                      }`}
                    >
                      {val}
                    </td>
                  ))}
                  <td className="p-2 text-center font-bold">{av.bavTotals[p]}</td>
                  <td className="p-2 text-center font-bold font-mono text-[#6B21A8]">
                    {av.shodhyaPinda[p]}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#F3E9D2]/60 font-extrabold text-[#6E1414]">
                <td className="p-2 sticky left-0 bg-[#F3E9D2]">SAV ({tr(lang, 'योग', 'Sum')})</td>
                {av.sav.map((val, idx) => (
                  <td key={idx} className="p-2 text-center">
                    {val}
                  </td>
                ))}
                <td className="p-2 text-center">{av.savTotal}</td>
                <td className="p-2 text-center">-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* 2. SHADBALA COMPACT HORIZONTAL BAR GRAPH + DETAILED TABLE */}
      {showShadbala && (
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-3.5 sm:p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 className="w-4 h-4 text-[#8B1E1E] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414] leading-tight">
                {tr(lang, 'षड्बल (सप्तग्रह शक्ति ग्राफ)', 'Shadbala (7-Planet Strength Graph)')}
              </h3>
              <p className="text-[11px] text-[#5C4B3B] leading-tight">
                {tr(
                  lang,
                  'आवश्यक बल के सापेक्ष रूप/विरूप व स्थान रैंक',
                  'Rupas & Virupas compared against required minimum strength'
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-semibold">
            <span className="inline-flex items-center gap-1 text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              {tr(lang, 'बलवान (≥1x)', 'Strong (≥1x)')}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
              {tr(lang, 'कमजोर (<1x)', 'Weak (<1x)')}
            </span>
          </div>
        </div>

        {/* Compact 7-Planet Horizontal Bar Graph */}
        <div className="space-y-1.5">
          {shadbala.map((row) => {
            const rank = shadbalaSummary.rankMap.get(row.planet) ?? 1;
            const pct = Math.min(100, Math.max(6, (row.totalRupas / shadbalaSummary.maxRupas) * 100));
            const reqPct = Math.min(96, (row.requiredRupas / shadbalaSummary.maxRupas) * 100);
            const isStrong = row.ratio >= 1.0;
            const isMid = row.ratio >= 0.85 && row.ratio < 1.0;

            return (
              <div
                key={row.planet}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAF6EE]/85 border border-[#E5D8BF]/85"
              >
                <div className="w-[74px] sm:w-[92px] shrink-0 flex items-center justify-between gap-1">
                  <span className="text-[11.5px] sm:text-xs font-bold text-[#6E1414] truncate">
                    {S.planet(row.planet, lang)}
                  </span>
                  <span
                    className={`text-[9.5px] font-bold px-1 rounded ${
                      rank <= 2
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-[#F3E9D2] text-[#6B5B4E]'
                    }`}
                  >
                    #{rank}
                  </span>
                </div>

                <div className="flex-1 min-w-0 relative h-2.5 bg-[#E5D8BF]/70 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isStrong
                        ? 'bg-[linear-gradient(90deg,#15803d,#22c55e)]'
                        : isMid
                        ? 'bg-[linear-gradient(90deg,#b45309,#f59e0b)]'
                        : 'bg-[linear-gradient(90deg,#8B1E1E,#dc2626)]'
                    }`}
                    style={{ width: `${pct.toFixed(1)}%` }}
                  />
                  <div
                    title={tr(
                      lang,
                      `न्यूनतम आवश्यक: ${row.requiredRupas} रूप`,
                      `Min Required: ${row.requiredRupas} Rupas`
                    )}
                    className="absolute top-0 bottom-0 w-[2px] bg-[#3B1818]/65"
                    style={{ left: `${reqPct.toFixed(1)}%` }}
                  />
                </div>

                <div className="shrink-0 flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-mono">
                  <span className="font-bold text-[#6E1414]">
                    {row.totalRupas.toFixed(2)}R
                  </span>
                  <span className="hidden sm:inline text-[#6B5B4E]">
                    · {Math.round(row.totalVirupas)}V
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded font-bold text-[9.5px] ${
                      isStrong
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {row.ratio.toFixed(2)}x
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible Full 6-Fold Component Breakdown Table */}
        <details className="group pt-1">
          <summary className="cursor-pointer select-none text-[11px] font-bold text-[#8B1E1E] hover:text-[#6E1414] inline-flex items-center gap-1.5">
            <span>
              {tr(
                lang,
                'विस्तृत षड्बल घटकीय तालिका (स्थान, दिक्, काल, चेष्टा, नैसर्गिक, दृक् व इष्ट-कष्ट) देखें',
                'View Detailed Six-Fold Shadbala Table (Sthana, Dig, Kala, Cheshta, Naisargika, Drik)'
              )}
            </span>
          </summary>
          <div className="mt-2 overflow-x-auto rounded-xl border border-[#D4AF37]/40">
            <table className="w-full text-left text-[11px] border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                  <th className="p-2">{S.t('planet', lang)}</th>
                  <th className="p-2 text-right">{tr(lang, 'स्थान', 'Sthana')}</th>
                  <th className="p-2 text-right">{tr(lang, 'दिक्', 'Dig')}</th>
                  <th className="p-2 text-right">{tr(lang, 'काल', 'Kala')}</th>
                  <th className="p-2 text-right">{tr(lang, 'चेष्टा', 'Cheshta')}</th>
                  <th className="p-2 text-right">{tr(lang, 'नैसर्गिक', 'Naisargika')}</th>
                  <th className="p-2 text-right">{tr(lang, 'दृक्', 'Drik')}</th>
                  <th className="p-2 text-right">{tr(lang, 'कुल रूप', 'Total Rupas')}</th>
                  <th className="p-2 text-right">{tr(lang, 'आवश्यक', 'Min Req')}</th>
                  <th className="p-2 text-center">{tr(lang, 'अनुपात', 'Ratio')}</th>
                  <th className="p-2 text-right">{tr(lang, 'इष्ट / कष्ट', 'Ishta / Kashta')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/20">
                {shadbala.map((row) => (
                  <tr key={row.planet} className="hover:bg-[#FAF6EE]">
                    <td className="p-2 font-bold text-[#8B1E1E]">{S.planet(row.planet, lang)}</td>
                    <td className="p-2 text-right font-mono">{row.sthana}</td>
                    <td className="p-2 text-right font-mono">{row.dig}</td>
                    <td className="p-2 text-right font-mono">{row.kala}</td>
                    <td className="p-2 text-right font-mono">{row.cheshta}</td>
                    <td className="p-2 text-right font-mono">{row.naisargika}</td>
                    <td className="p-2 text-right font-mono">{row.drik}</td>
                    <td className="p-2 text-right font-bold font-mono text-[#6E1414]">
                      {row.totalRupas}
                    </td>
                    <td className="p-2 text-right font-mono text-gray-500">{row.requiredRupas}</td>
                    <td className="p-2 text-center">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                          row.ratio >= 1
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {row.ratio.toFixed(2)}x
                      </span>
                    </td>
                    <td className="p-2 text-right font-mono text-[10px]">
                      <span className="text-emerald-700 font-bold">{row.ishtaPhala}</span> /{' '}
                      <span className="text-rose-700">{row.kashtaPhala}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      )}

      {/* 3. BHAVABALA (12 HOUSES COMPACT HORIZONTAL BAR GRAPH) */}
      {showShadbala && (
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-3.5 sm:p-4 shadow-sm space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414] leading-tight">
              {tr(
                lang,
                'द्वादश भावबल (12 भाव शक्ति ग्राफ)',
                'Dwadash Bhavabala (12 Houses Strength Graph)'
              )}
            </h3>
            <p className="text-[11px] text-[#5C4B3B] leading-tight">
              {tr(
                lang,
                'प्रत्येक भाव का भावेश, रूप (R) और विरूप (V) बल एक नज़र में',
                'All 12 houses with Bhavesh, Rupas (R), and Virupas (V) at a glance'
              )}
            </p>
          </div>
          {bhavabalaSummary.topHouse && (
            <span className="text-[10.5px] font-bold bg-[#FAF6EE] border border-[#D4AF37] px-2.5 py-0.5 rounded-full text-[#6E1414]">
              {tr(
                lang,
                `सर्वोच्च: भाव ${bhavabalaSummary.topHouse.house}`,
                `Strongest: H${bhavabalaSummary.topHouse.house}`
              )}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1.5">
          {bhavabala.map((b) => {
            const pct = Math.min(
              100,
              Math.max(8, (b.totalRupas / bhavabalaSummary.maxRupas) * 100)
            );
            const isStrong = b.totalRupas >= 7.5;
            const isLow = b.totalRupas < 5.5;

            return (
              <div
                key={b.house}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAF6EE]/85 border border-[#E5D8BF]/85"
              >
                <div className="w-[106px] sm:w-[122px] shrink-0 flex items-center gap-1 min-w-0">
                  <span className="text-[11px] font-bold text-[#6E1414] whitespace-nowrap">
                    {tr(lang, `भा ${b.house}`, `H${b.house}`)}
                  </span>
                  <span className="text-[10.5px] text-[#5C4B3B] truncate">
                    ({S.sign(b.sign, lang).slice(0, 4)})
                  </span>
                  <span className="text-[10px] font-semibold text-[#8B1E1E] shrink-0">
                    · {S.planet(b.lord, lang).slice(0, 3)}
                  </span>
                </div>

                <div className="flex-1 min-w-0 h-2 bg-[#E5D8BF]/70 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      isStrong
                        ? 'bg-[linear-gradient(90deg,#15803d,#22c55e)]'
                        : isLow
                        ? 'bg-[linear-gradient(90deg,#9f1239,#e11d48)]'
                        : 'bg-[linear-gradient(90deg,#8B1E1E,#D4AF37)]'
                    }`}
                    style={{ width: `${pct.toFixed(1)}%` }}
                  />
                </div>

                <div className="w-[82px] sm:w-[92px] shrink-0 text-right font-mono text-[10.5px] whitespace-nowrap">
                  <span className="font-bold text-[#6E1414]">
                    {b.totalRupas.toFixed(2)}R
                  </span>{' '}
                  <span className="text-[#6B5B4E]">
                    · {Math.round(b.totalVirupas)}V
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
};
