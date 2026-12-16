import React, { useMemo, useState } from 'react';
import { ChartData, ChartStyle, Planet } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  bhavaChalitInfo,
  computeShodashvargaTable,
  divisionalView,
  kDivisionalCharts,
  lagnaView,
  moonView,
} from '../astro/varga';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { Layers, Table } from 'lucide-react';

interface VargaSectionProps {
  chart: ChartData;
  lang: Lang;
  chartStyle: ChartStyle;
}

export const VargaSection: React.FC<VargaSectionProps> = ({
  chart,
  lang,
  chartStyle,
}) => {
  const [selectedId, setSelectedId] = useState<string>('ALL');
  const [tableMode, setTableMode] = useState<'rashi' | 'bhava'>('rashi');

  const chalit = useMemo(() => bhavaChalitInfo(chart), [chart]);
  const shodaRows = useMemo(() => computeShodashvargaTable(chart), [chart]);

  const ChartComp =
    chartStyle === 'north' ? NorthChart : chartStyle === 'east' ? EastChart : SouthChart;

  return (
    <div className="space-y-5">
      {/* Primary Triplet + Bhava Chalit */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#8B1E1E]" />
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
              {tr(
                lang,
                'प्रमुख चक्र: लग्न, भाव चलित व चंद्र कुंडली',
                'Core Charts: Lagna, Bhava Chalit & Moon Chart'
              )}
            </h3>
          </div>
          {chalit.shiftedPlanets.length > 0 && (
            <span className="text-[11px] bg-amber-50 text-amber-900 border border-amber-300 px-2.5 py-1 rounded-lg font-medium">
              {tr(lang, 'भाव चलित में स्थान परिवर्तन:', 'Bhava Chalit Shifts:')}{' '}
              {chalit.shiftedPlanets
                .map((sp) => `${S.planet(sp.planet, lang)} (${sp.d1House}→${sp.chalitHouse})`)
                .join(', ')}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <ChartComp view={lagnaView(chart)} lang={lang} title={S.t('lagna_chart', lang)} compact />
          <ChartComp view={chalit.view} lang={lang} title={S.t('bhava_chart', lang)} compact />
          <ChartComp
            view={moonView(chart)}
            lang={lang}
            title={S.t('moon_chart', lang)}
            centerBadge={S.t('moon_short', lang)}
            compact
          />
        </div>
      </div>

      {/* All 16 Shodashvarga Charts (D1 - D60) */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
              {tr(
                lang,
                'षोडशवर्ग कुंडलियाँ (D1 – D60)',
                'Complete Shodashvarga Divisional Charts (D1 – D60)'
              )}
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {tr(
                lang,
                'महर्षि पराशर द्वारा वर्णित सोलह वर्ग चक्र एवं विंशोपक बल',
                'All 16 Parashari divisional charts with Vimsopaka strength'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setSelectedId('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                selectedId === 'ALL'
                  ? 'bg-[#8B1E1E] text-white border-[#8B1E1E]'
                  : 'bg-[#FAF6EE] text-[#6E1414] border-[#D8C8A8]'
              }`}
            >
              {tr(lang, 'सभी (16)', 'All (16)')}
            </button>
            {kDivisionalCharts.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                  selectedId === d.id
                    ? 'bg-[#8B1E1E] text-white border-[#8B1E1E]'
                    : 'bg-[#FAF6EE] text-[#6E1414] border-[#D8C8A8]'
                }`}
              >
                {d.id}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid gap-4 ${
            selectedId === 'ALL'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid-cols-1 max-w-sm mx-auto'
          }`}
        >
          {kDivisionalCharts
            .filter((d) => selectedId === 'ALL' || d.id === selectedId)
            .map((d) => (
              <div
                key={d.id}
                className="bg-[#FAF6EE]/60 rounded-xl border border-[#D4AF37]/50 p-3 flex flex-col items-center"
              >
                <ChartComp
                  view={divisionalView(chart, d.calc)}
                  lang={lang}
                  title={tr(lang, d.nameHi, d.nameEn)}
                  compact={selectedId === 'ALL'}
                />
                <p className="text-[11px] text-[#5C4B3B] text-center mt-1.5 leading-snug">
                  {tr(lang, d.descHi, d.descEn)}
                </p>
              </div>
            ))}
        </div>
      </div>

      {/* Shodashvarga Rashi / Bhava Matrix Table */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-2.5">
          <div className="flex items-center gap-2">
            <Table className="w-4 h-4 text-[#8B1E1E]" />
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
              {tr(
                lang,
                'षोडशवर्ग तालिका एवं विंशोपक बल',
                'Shodashvarga Matrix & Vimsopaka Bala'
              )}
            </h3>
          </div>
          <div className="flex items-center gap-1 bg-[#FAF6EE] p-1 rounded-lg border border-[#D4AF37]">
            <button
              type="button"
              onClick={() => setTableMode('rashi')}
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                tableMode === 'rashi' ? 'bg-[#8B1E1E] text-white' : 'text-[#6E1414]'
              }`}
            >
              {tr(lang, 'राशि अनुसार', 'By Sign')}
            </button>
            <button
              type="button"
              onClick={() => setTableMode('bhava')}
              className={`px-2.5 py-1 rounded text-xs font-bold ${
                tableMode === 'bhava' ? 'bg-[#8B1E1E] text-white' : 'text-[#6E1414]'
              }`}
            >
              {tr(lang, 'भाव अनुसार', 'By House')}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/40">
          <table className="w-full text-left text-[11px] border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="p-2 sticky left-0 bg-[#F3E9D2]">{S.t('planet', lang)}</th>
                {kDivisionalCharts.map((d) => (
                  <th key={d.id} className="p-2 text-center">
                    {d.id}
                  </th>
                ))}
                <th className="p-2 text-center">
                  {tr(lang, 'विंशोपक / 20', 'Vimsopaka / 20')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/20">
              {shodaRows.map((row) => (
                <tr key={row.key} className="hover:bg-[#FAF6EE]">
                  <td className="p-2 font-bold text-[#8B1E1E] sticky left-0 bg-white">
                    {row.key === 'lagna' ? S.t('asc_short', lang) : S.planet(row.key as Planet, lang)}
                  </td>
                  {kDivisionalCharts.map((d) => (
                    <td key={d.id} className="p-2 text-center">
                      {tableMode === 'rashi'
                        ? S.sign(row.signs[d.id], lang).slice(0, 4)
                        : row.houses[d.id]}
                    </td>
                  ))}
                  <td className="p-2 text-center font-bold font-mono text-emerald-800">
                    {row.key === 'lagna' ? '-' : row.vimsopakaScore.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
