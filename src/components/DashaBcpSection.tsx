import React, { useMemo, useState } from 'react';
import { ChartData } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  DashaPeriod,
  computeBcp,
  currentDashaTriplet,
  yoginiDasha,
} from '../astro/dasha';
import { ChevronDown, ChevronRight, Clock, Search, Sparkles } from 'lucide-react';

interface DashaBcpSectionProps {
  chart: ChartData;
  dashaList: DashaPeriod[];
  lang: Lang;
  formatDate: (d: Date) => string;
}

export const DashaBcpSection: React.FC<DashaBcpSectionProps> = ({
  chart,
  dashaList,
  lang,
  formatDate,
}) => {
  const [subTab, setSubTab] = useState<'vimshottari' | 'yogini' | 'bcp'>('vimshottari');
  const [dashaSearch, setDashaSearch] = useState('');
  const [expandedMaha, setExpandedMaha] = useState<string | null>(null);
  const [expandedAntar, setExpandedAntar] = useState<string | null>(null);
  const [expandedYogini, setExpandedYogini] = useState<number | null>(null);

  const now = useMemo(() => new Date(), []);
  const activeTriplet = useMemo(() => currentDashaTriplet(dashaList, now), [dashaList, now]);
  const yoginiList = useMemo(
    () => yoginiDasha(chart.planets.moon.lon, chart.utc, 3),
    [chart]
  );
  const activeYogini = useMemo(
    () => yoginiList.find((y) => y.contains(now)) ?? yoginiList[0],
    [yoginiList, now]
  );
  const bcp = useMemo(() => computeBcp(chart, chart.utc, now), [chart, now]);

  return (
    <div className="space-y-5">
      {/* Current Active Triplet & System Switcher */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D4AF37]/40 pb-3">
          <div className="pt-0.5">
            <h3 className="text-base sm:text-lg font-bold text-[#6E1414] leading-snug">
              {tr(
                lang,
                'विंशोत्तरी दशा (120 वर्ष), योगिनी एवं भृगु चक्र पद्धति',
                'Vimshottari (120 Years), Yogini Dasha & Bhrigu Chakra Paddhati'
              )}
            </h3>
            <p className="text-xs text-[#5C4B3B] mt-0.5">
              {tr(
                lang,
                'चंद्र नक्षत्र के आधार पर महादशा, अंतर्दशा, प्रत्यंतर्दशा एवं वार्षिक चक्र कालक्रम',
                'Complete Mahadasha, Antardasha, Pratyantardasha, Yogini, and BCP annual house cycle'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 bg-[#FAF6EE] p-1 rounded-xl border border-[#D4AF37]">
            {[
              { id: 'vimshottari', label: tr(lang, 'विंशोत्तरी (120 वर्ष)', 'Vimshottari (120Y)') },
              { id: 'yogini', label: tr(lang, 'योगिनी दशा (36 वर्ष)', 'Yogini (36Y)') },
              { id: 'bcp', label: tr(lang, 'भृगु चक्र (BCP 12 वर्ष)', 'Bhrigu Chakra (BCP)') },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  subTab === t.id
                    ? 'bg-[#8B1E1E] text-white shadow-xs'
                    : 'text-[#6E1414] hover:bg-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Period Highlight Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase text-[#6E1414]/80 block">
              {tr(lang, 'वर्तमान सक्रिय विंशोत्तरी', 'Active Vimshottari (MD / AD / PD)')}
            </span>
            <div className="font-bold text-sm text-[#8B1E1E] mt-0.5">
              {S.planet(activeTriplet.maha.lord, lang)}
              {activeTriplet.antar ? ` → ${S.planet(activeTriplet.antar.lord, lang)}` : ''}
              {activeTriplet.pratyantar ? ` → ${S.planet(activeTriplet.pratyantar.lord, lang)}` : ''}
            </div>
            {activeTriplet.pratyantar && (
              <div className="text-[11px] font-mono text-gray-600 mt-0.5">
                {formatDate(activeTriplet.pratyantar.start)} – {formatDate(activeTriplet.pratyantar.end)}
              </div>
            )}
          </div>

          <div className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase text-[#6E1414]/80 block">
              {tr(lang, 'वर्तमान सक्रिय योगिनी दशा', 'Active Yogini Dasha')}
            </span>
            <div className="font-bold text-sm text-[#8B1E1E] mt-0.5">
              {tr(lang, activeYogini.yogini.nameHi, activeYogini.yogini.nameEn)} ({S.planet(activeYogini.yogini.lord, lang)})
            </div>
            <div className="text-[11px] font-mono text-gray-600 mt-0.5">
              {formatDate(activeYogini.start)} – {formatDate(activeYogini.end)}
            </div>
          </div>

          <div className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3">
            <span className="text-[10px] font-bold uppercase text-[#6E1414]/80 block">
              {tr(lang, 'सक्रिय भृगु चक्र भाव (BCP)', 'Active BCP House')}
            </span>
            <div className="font-bold text-sm text-[#8B1E1E] mt-0.5">
              {tr(
                lang,
                `आयु ${bcp.currentAgeRunning}वां वर्ष → भाव ${bcp.activeHouse} (${S.sign(bcp.nodes[bcp.activeHouse - 1].sign, lang)})`,
                `Age Year ${bcp.currentAgeRunning} → House ${bcp.activeHouse} (${S.sign(bcp.nodes[bcp.activeHouse - 1].sign, lang)})`
              )}
            </div>
            <div className="text-[11px] text-gray-600 mt-0.5">
              {tr(lang, 'भावेश:', 'House Lord:')} {S.planet(bcp.nodes[bcp.activeHouse - 1].lord, lang)}
            </div>
          </div>
        </div>

        {/* SUB-TAB 1: VIMSHOTTARI MD -> AD -> PD */}
        {subTab === 'vimshottari' && (
          <div className="space-y-3">
            <div className="relative">
              <input
                type="text"
                value={dashaSearch}
                onFocus={() => {
                  if (dashaSearch) setDashaSearch('');
                }}
                onChange={(e) => setDashaSearch(e.target.value)}
                placeholder={tr(
                  lang,
                  'ग्रह नाम से महादशा या अंतर्दशा खोजें (जैसे: सूर्य, शनि, Jupiter)...',
                  'Search Mahadasha or Antardasha by planet name...'
                )}
                className="w-full bg-[#FAF6EE] border border-[#D8C8A8] rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-[#3B1818] font-medium focus:outline-none focus:border-[#8B1E1E]"
              />
              <Search className="w-4 h-4 text-[#B68D2C] absolute left-3 top-2.5" />
            </div>

            <div className="space-y-2.5">
              {dashaList
                .filter((m) => {
                  if (!dashaSearch.trim()) return true;
                  const q = dashaSearch.trim().toLowerCase();
                  return (
                    m.lord.toLowerCase().includes(q) ||
                    S.planet(m.lord, lang).toLowerCase().includes(q) ||
                    S.planet(m.lord, 'hi').toLowerCase().includes(q) ||
                    m.sub.some(
                      (a) =>
                        a.lord.toLowerCase().includes(q) ||
                        S.planet(a.lord, lang).toLowerCase().includes(q) ||
                        S.planet(a.lord, 'hi').toLowerCase().includes(q)
                    )
                  );
                })
                .map((m, mIdx) => {
                  const isMahaRunning = m.contains(now);
                  const mKey = `${m.lord}_${mIdx}`;
                  const isExpanded =
                    dashaSearch.trim().length > 0 ||
                    expandedMaha === mKey ||
                    (expandedMaha === null && isMahaRunning);

                  return (
                    <div
                      key={mKey}
                      className={`border-2 rounded-xl overflow-hidden ${
                        isMahaRunning
                          ? 'border-[#8B1E1E] bg-red-50/20'
                          : 'border-[#D4AF37]/50 bg-[#FAF6EE]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedMaha(isExpanded ? '' : mKey)}
                        className="w-full text-left p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-white/60 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-[#D4AF37]" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
                          )}
                          <span className="font-bold text-sm text-[#6E1414]">
                            {S.planet(m.lord, lang)} {S.t('mahadasha', lang)}
                          </span>
                          {isMahaRunning && (
                            <span className="bg-[#8B1E1E] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              {S.t('running', lang)}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono font-semibold text-gray-700">
                          {formatDate(m.start)} – {formatDate(m.end)}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-[#D4AF37]/30 bg-white/80 p-3 space-y-2">
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {m.sub
                              .filter((a) => {
                                  if (!dashaSearch.trim()) return true;
                                  const q = dashaSearch.trim().toLowerCase();
                                  return (
                                    a.lord.toLowerCase().includes(q) ||
                                    S.planet(a.lord, lang).toLowerCase().includes(q) ||
                                    S.planet(a.lord, 'hi').toLowerCase().includes(q) ||
                                    m.lord.toLowerCase().includes(q) ||
                                    S.planet(m.lord, lang).toLowerCase().includes(q) ||
                                    S.planet(m.lord, 'hi').toLowerCase().includes(q)
                                  );
                                })
                                .map((a, aIdx) => {
                                  const isAntarRunning = a.contains(now);
                                  const aKey = `${mKey}_${a.lord}_${aIdx}`;
                                  const isAntarOpen =
                                    expandedAntar === aKey ||
                                    (expandedAntar === null && isAntarRunning);

                                  return (
                                    <div
                                      key={aKey}
                                      className={`rounded-lg border p-2 text-xs transition-all ${
                                        isAntarRunning
                                          ? 'border-[#8B1E1E] bg-red-50/70 text-[#8B1E1E] shadow-xs'
                                          : 'border-[#E5D8BF] bg-[#FAF6EE]/50 text-gray-700'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedAntar(isAntarOpen ? '' : aKey)
                                        }
                                        className="w-full text-left flex items-center justify-between gap-1 font-bold"
                                      >
                                        <span>
                                          {S.planet(m.lord, lang)} / {S.planet(a.lord, lang)}
                                        </span>
                                        <span className="text-[10px] underline font-medium">
                                          {isAntarOpen
                                            ? tr(lang, 'PD छुपाएं', 'Hide PD')
                                            : tr(lang, 'प्रत्यंतर देखें', 'Show PD')}
                                        </span>
                                      </button>
                                    <div className="text-[10px] font-mono text-gray-600 mt-0.5">
                                      {formatDate(a.start)} – {formatDate(a.end)}
                                    </div>

                                    {isAntarOpen && a.sub.length > 0 && (
                                      <div className="mt-2 pt-1.5 border-t border-[#D4AF37]/30 space-y-1">
                                        <div className="text-[10px] font-bold text-[#6E1414]">
                                          {S.t('pratyantardasha', lang)}:
                                        </div>
                                        {a.sub.map((pd, pIdx) => {
                                          const isPdRunning = pd.contains(now);
                                          return (
                                            <div
                                              key={pIdx}
                                              className={`flex items-center justify-between text-[10px] px-1.5 py-0.5 rounded ${
                                                isPdRunning
                                                  ? 'bg-[#8B1E1E] text-white font-bold'
                                                  : 'text-gray-700'
                                              }`}
                                            >
                                              <span>{S.planet(pd.lord, lang)}</span>
                                              <span className="font-mono">
                                                {formatDate(pd.start)} – {formatDate(pd.end)}
                                              </span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* SUB-TAB 2: YOGINI DASHA */}
        {subTab === 'yogini' && (
          <div className="space-y-2.5">
            {yoginiList.map((y, idx) => {
              const isCur = y.contains(now);
              const isOpen = expandedYogini === idx || (expandedYogini === null && isCur);
              return (
                <div
                  key={idx}
                  className={`border-2 rounded-xl overflow-hidden ${
                    isCur ? 'border-[#8B1E1E] bg-red-50/20' : 'border-[#D4AF37]/50 bg-[#FAF6EE]/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedYogini(isOpen ? -1 : idx)}
                    className="w-full p-3 flex items-center justify-between text-left hover:bg-white/60"
                  >
                    <div className="flex items-center gap-2">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-[#D4AF37]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
                      )}
                      <span className="font-bold text-sm text-[#6E1414]">
                        {tr(lang, y.yogini.nameHi, y.yogini.nameEn)} ({S.planet(y.yogini.lord, lang)} — {y.yogini.years}{' '}
                        {tr(lang, 'वर्ष', 'Yrs')})
                      </span>
                      {isCur && (
                        <span className="bg-[#8B1E1E] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {S.t('running', lang)}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-gray-700">
                      {formatDate(y.start)} – {formatDate(y.end)}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="p-3 border-t border-[#D4AF37]/30 bg-white grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      {y.sub.map((s, sIdx) => {
                        const subNow =
                          now.getTime() >= s.start.getTime() && now.getTime() < s.end.getTime();
                        return (
                          <div
                            key={sIdx}
                            className={`p-2 rounded-lg border ${
                              subNow
                                ? 'border-[#8B1E1E] bg-red-50 font-bold text-[#8B1E1E]'
                                : 'border-[#E5D8BF] bg-[#FAF6EE]/50 text-gray-700'
                            }`}
                          >
                            <div>
                              {tr(lang, s.yogini.nameHi, s.yogini.nameEn)} ({S.planet(s.yogini.lord, lang)})
                            </div>
                            <div className="text-[10px] font-mono text-gray-500 mt-0.5">
                              {formatDate(s.start)} – {formatDate(s.end)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SUB-TAB 3: BHRIGU CHAKRA PADDHATI (BCP) */}
        {subTab === 'bcp' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Visual 12-House BCP Wheel SVG */}
              <div className="md:col-span-5 flex justify-center">
                <svg viewBox="0 0 300 300" className="w-full max-w-[280px] select-none">
                  <circle cx="150" cy="150" r="140" fill="#FFFDF9" stroke="#D4AF37" strokeWidth="3" />
                  <circle cx="150" cy="150" r="65" fill="#FAF6EE" stroke="#D4AF37" strokeWidth="2" />
                  {bcp.nodes.map((node, idx) => {
                    const angleStart = (idx * 30 - 105) * (Math.PI / 180);
                    const angleEnd = ((idx + 1) * 30 - 105) * (Math.PI / 180);
                    const angleMid = (angleStart + angleEnd) / 2;
                    const x1 = 150 + 65 * Math.cos(angleStart);
                    const y1 = 150 + 65 * Math.sin(angleStart);
                    const x2 = 150 + 140 * Math.cos(angleStart);
                    const y2 = 150 + 140 * Math.sin(angleStart);
                    const tx = 150 + 104 * Math.cos(angleMid);
                    const ty = 150 + 104 * Math.sin(angleMid);
                    const ox = 150 + 126 * Math.cos(angleMid);
                    const oy = 150 + 126 * Math.sin(angleMid);

                    return (
                      <g key={node.house}>
                        {node.isActiveNow && (
                          <path
                            d={`M ${150 + 65 * Math.cos(angleStart)} ${150 + 65 * Math.sin(angleStart)} L ${150 + 140 * Math.cos(angleStart)} ${150 + 140 * Math.sin(angleStart)} A 140 140 0 0 1 ${150 + 140 * Math.cos(angleEnd)} ${150 + 140 * Math.sin(angleEnd)} L ${150 + 65 * Math.cos(angleEnd)} ${150 + 65 * Math.sin(angleEnd)} A 65 65 0 0 0 ${150 + 65 * Math.cos(angleStart)} ${150 + 65 * Math.sin(angleStart)} Z`}
                            fill="rgba(139, 30, 30, 0.16)"
                          />
                        )}
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#D4AF37" strokeWidth="1.5" />
                        <text
                          x={tx}
                          y={ty + 4}
                          textAnchor="middle"
                          fontSize="11"
                          className={node.isActiveNow ? 'fill-[#8B1E1E] font-extrabold' : 'fill-[#6E1414] font-bold'}
                        >
                          {tr(lang, `भा ${node.house}`, `H${node.house}`)}
                        </text>
                        {node.occupants.length > 0 && (
                          <text x={ox} y={oy + 3} textAnchor="middle" fontSize="8.5" className="fill-[#6B21A8] font-bold">
                            {node.occupants.map((p) => S.planetShort(p, lang)).join(' ')}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  <text x="150" y="143" textAnchor="middle" fontSize="12" className="fill-[#6E1414] font-bold">
                    {tr(lang, `आयु वर्ष ${bcp.currentAgeRunning}`, `Age Yr ${bcp.currentAgeRunning}`)}
                  </text>
                  <text x="150" y="162" textAnchor="middle" fontSize="11" className="fill-[#8B1E1E] font-bold">
                    {tr(lang, `सक्रिय भाव: ${bcp.activeHouse}`, `Active: H${bcp.activeHouse}`)}
                  </text>
                </svg>
              </div>

              {/* 12-Year BCP Cycle Table */}
              <div className="md:col-span-7 overflow-x-auto rounded-xl border border-[#D4AF37]/40">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-2">{S.t('house', lang)}</th>
                      <th className="p-2">{S.t('sign', lang)}</th>
                      <th className="p-2">{tr(lang, 'स्थित ग्रह', 'Planets')}</th>
                      <th className="p-2">{tr(lang, 'सक्रिय आयु वर्ष', 'Active Age Years')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/20">
                    {bcp.nodes.map((node) => (
                      <tr
                        key={node.house}
                        className={node.isActiveNow ? 'bg-red-50 font-bold text-[#8B1E1E]' : 'text-gray-700'}
                      >
                        <td className="p-2">
                          {tr(lang, `भाव ${node.house}`, `House ${node.house}`)}
                          {node.isActiveNow && ' ★'}
                        </td>
                        <td className="p-2">{S.sign(node.sign, lang)}</td>
                        <td className="p-2">
                          {node.occupants.length > 0
                            ? node.occupants.map((p) => S.planet(p, lang)).join(', ')
                            : '-'}
                        </td>
                        <td className="p-2 font-mono text-[11px]">{node.ages.slice(0, 6).join(', ')}...</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
