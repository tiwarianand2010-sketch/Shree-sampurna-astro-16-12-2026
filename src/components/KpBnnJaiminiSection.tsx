import React, { useMemo, useState } from 'react';
import { ChartData, Place } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  computeBnnAnalysis,
  computeJaiminiAnalysis,
  computeKpAnalysis,
} from '../astro/kp_bnn_jaimini';
import { Compass, Sparkles } from 'lucide-react';

interface KpBnnJaiminiSectionProps {
  chart: ChartData;
  place: Place;
  lang: Lang;
  formatDeg: (d: number) => string;
  formatDate: (d: Date) => string;
}

export const KpBnnJaiminiSection: React.FC<KpBnnJaiminiSectionProps> = ({
  chart,
  place,
  lang,
  formatDeg,
  formatDate,
}) => {
  const [subTab, setSubTab] = useState<'kp' | 'bnn' | 'jaimini'>('kp');

  const kp = useMemo(() => computeKpAnalysis(chart, place), [chart, place]);
  const bnn = useMemo(() => computeBnnAnalysis(chart), [chart]);
  const jaimini = useMemo(() => computeJaiminiAnalysis(chart), [chart]);

  return (
    <div className="space-y-5">
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#8B1E1E]" />
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
              {tr(
                lang,
                'कृष्णमूर्ति पद्धति (KP), भृगु नंदी नाड़ी (BNN) एवं जैमिनी ज्योतिष',
                'KP System, Bhrigu Nandi Nadi (BNN) & Jaimini Sutras'
              )}
            </h3>
          </div>
          <div className="flex flex-wrap gap-1.5 bg-[#FAF6EE] p-1 rounded-xl border border-[#D4AF37]">
            {[
              { id: 'kp', label: tr(lang, 'केपी (KP सब-लॉर्ड)', 'KP Sub-Lord') },
              { id: 'bnn', label: tr(lang, 'भृगु नंदी नाड़ी', 'Bhrigu Nandi Nadi') },
              { id: 'jaimini', label: tr(lang, 'जैमिनी प्रणाली', 'Jaimini System') },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as 'kp' | 'bnn' | 'jaimini')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  subTab === t.id ? 'bg-[#8B1E1E] text-white' : 'text-[#6E1414] hover:bg-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* SUB-TAB 1: KP SYSTEM */}
        {subTab === 'kp' && (
          <div className="space-y-5">
            {/* Ruling Planets Strip */}
            <div className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3">
              <div className="text-xs font-bold text-[#6E1414] mb-2">
                {tr(
                  lang,
                  'वर्तमान तात्कालिक शासक ग्रह (KP Ruling Planets)',
                  'Current KP Ruling Planets (Horary / Confirmation)'
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-xs">
                {[
                  { k: tr(lang, 'वारेश', 'Day Lord'), p: kp.rulingPlanets.dayLord },
                  { k: tr(lang, 'चंद्र राशि', 'Moon Sign'), p: kp.rulingPlanets.moonSignLord },
                  { k: tr(lang, 'चंद्र नक्षत्र', 'Moon Star'), p: kp.rulingPlanets.moonStarLord },
                  { k: tr(lang, 'चंद्र सब', 'Moon Sub'), p: kp.rulingPlanets.moonSubLord },
                  { k: tr(lang, 'लग्न राशि', 'Lagna Sign'), p: kp.rulingPlanets.lagnaSignLord },
                  { k: tr(lang, 'लग्न नक्षत्र', 'Lagna Star'), p: kp.rulingPlanets.lagnaStarLord },
                  { k: tr(lang, 'लग्न सब', 'Lagna Sub'), p: kp.rulingPlanets.lagnaSubLord },
                ].map((rp, i) => (
                  <div key={i} className="bg-white p-2 rounded-lg border border-[#E5D8BF] text-center">
                    <span className="text-[10px] text-gray-500 block">{rp.k}</span>
                    <strong className="text-[#8B1E1E]">{S.planet(rp.p, lang)}</strong>
                  </div>
                ))}
              </div>
            </div>

            {/* KP Planet Chain & 4-Step Significators */}
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] mb-2">
                {tr(
                  lang,
                  'ग्रह स्पष्ट: राशि-नक्षत्र-उपस्वामी-सूक्ष्मस्वामी (RL-NL-SL-SSL) व कार्येश भाव',
                  'KP Planets: Sign-Star-Sub-SubSub Lords & Significated Houses'
                )}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/40">
                <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-2.5">{S.t('planet', lang)}</th>
                      <th className="p-2.5">{S.t('house', lang)}</th>
                      <th className="p-2.5">{tr(lang, 'RL (राशि)', 'RL (Sign)')}</th>
                      <th className="p-2.5">{tr(lang, 'NL (नक्षत्र)', 'NL (Star)')}</th>
                      <th className="p-2.5">{tr(lang, 'SL (सब-लॉर्ड)', 'SL (Sub)')}</th>
                      <th className="p-2.5">SSL</th>
                      <th className="p-2.5">{tr(lang, 'कार्येश भाव (Significators)', 'Signifies Houses')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/20">
                    {kp.planets.map((kpP) => (
                      <tr key={kpP.planet} className="hover:bg-[#FAF6EE]">
                        <td className="p-2.5 font-bold text-[#8B1E1E]">{S.planet(kpP.planet, lang)}</td>
                        <td className="p-2.5 font-mono">{kpP.house}</td>
                        <td className="p-2.5">{S.planet(kpP.chain.signLord, lang)}</td>
                        <td className="p-2.5">{S.planet(kpP.chain.starLord, lang)}</td>
                        <td className="p-2.5 font-bold text-[#6B21A8]">{S.planet(kpP.chain.subLord, lang)}</td>
                        <td className="p-2.5 text-gray-600">{S.planet(kpP.chain.subSubLord, lang)}</td>
                        <td className="p-2.5 font-mono font-semibold text-emerald-800">
                          {kpP.significators.join(', ') || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* KP 12 House Cusps + 4-Step Significators */}
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] mb-2">
                {tr(
                  lang,
                  'प्लासिडस द्वादश भाव संधि (KP Cusps) व 4-स्तरीय कार्येश (A-B-C-D)',
                  '12 KP House Cusps & 4-Step House Significators (A-B-C-D)'
                )}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/40">
                <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-2">{S.t('house', lang)}</th>
                      <th className="p-2">{S.t('sign', lang)}</th>
                      <th className="p-2">{S.t('degree', lang)}</th>
                      <th className="p-2">RL</th>
                      <th className="p-2">NL</th>
                      <th className="p-2">SL</th>
                      <th className="p-2">{tr(lang, 'प्रमुख कार्येश ग्रह (A→D)', '4-Step Significators')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/20">
                    {kp.cusps.map((c, i) => {
                      const hs = kp.houseSignificators[i];
                      return (
                        <tr key={c.house} className="hover:bg-[#FAF6EE]">
                          <td className="p-2 font-bold text-[#8B1E1E]">{c.house}</td>
                          <td className="p-2">{S.sign(c.chain.sign, lang)}</td>
                          <td className="p-2 font-mono">{formatDeg(c.degInSign)}</td>
                          <td className="p-2">{S.planet(c.chain.signLord, lang)}</td>
                          <td className="p-2">{S.planet(c.chain.starLord, lang)}</td>
                          <td className="p-2 font-bold text-[#6B21A8]">{S.planet(c.chain.subLord, lang)}</td>
                          <td className="p-2">
                            {hs.combined.map((p) => S.planet(p, lang)).join(', ')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: BHRIGU NANDI NADI */}
        {subTab === 'bnn' && (
          <div className="space-y-4">
            <p className="text-xs text-[#5C4B3B]">
              {tr(
                lang,
                'भृगु नंदी नाड़ी (BNN) में एक ही दिशा-त्रिकोण (1-5-9) की राशियों में स्थित ग्रह अंशों के बढ़ते क्रम (कम अंश से अधिक अंश) में परस्पर युति व कर्मफल श्रृंखला बनाते हैं।',
                'In Bhrigu Nandi Nadi, planets sharing the same directional trine (1-5-9 from each sign) connect in ascending degree order to reveal karmic life sequences.'
              )}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bnn.map((grp) => (
                <div
                  key={grp.id}
                  className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-3.5 space-y-2"
                >
                  <div className="font-bold text-sm text-[#6E1414]">
                    {tr(lang, grp.directionHi, grp.directionEn)}
                  </div>
                  <div className="text-[11px] text-[#5C4B3B]">
                    {tr(lang, grp.tattvaHi, grp.tattvaEn)}
                  </div>
                  {grp.planets.length === 0 ? (
                    <p className="text-xs italic text-gray-500">
                      {tr(lang, 'इस त्रिकोण में कोई ग्रह स्थित नहीं है।', 'No planets posited in this directional trine.')}
                    </p>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {grp.planets.map((pl, idx) => (
                          <React.Fragment key={pl.planet}>
                            <span className="bg-white border border-[#D8C8A8] rounded-lg px-2 py-1 text-xs font-bold text-[#8B1E1E]">
                              {S.planet(pl.planet, lang)} ({S.sign(pl.sign, lang).slice(0, 3)}{' '}
                              {formatDeg(pl.degInSign)})
                            </span>
                            {idx < grp.planets.length - 1 && (
                              <span className="text-[#D4AF37] font-bold">→</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                      {grp.planets.length >= 2 && (
                        <p className="text-[11px] text-[#3B1818] bg-white/70 p-2 rounded-lg border border-[#E5D8BF]">
                          <Sparkles className="w-3 h-3 inline text-[#D4AF37] mr-1" />
                          {tr(
                            lang,
                            `अंश-क्रम युति: ${grp.planets.map((p) => S.planet(p.planet, lang)).join(' → ')} परस्पर त्रिकोण संबंध से कर्म एवं जीवन दिशा को जोड़ रहे हैं।`,
                            `Degree-sequence chain: ${grp.planets.map((p) => S.planet(p.planet, lang)).join(' → ')} interact through directional trine link.`
                          )}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUB-TAB 3: JAIMINI SYSTEM */}
        {subTab === 'jaimini' && (
          <div className="space-y-5">
            {/* Chara Karakas */}
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] mb-2">
                {tr(lang, 'जैमिनी चर कारक (अष्ट-कारक चक्र)', 'Jaimini 8 Chara Karakas (Significators by Degree)')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {jaimini.karakas.map((ck) => (
                  <div
                    key={ck.code}
                    className={`p-3 rounded-xl border text-xs ${
                      ck.code === 'AK' || ck.code === 'AmK'
                        ? 'bg-amber-50/70 border-[#D4AF37]'
                        : 'bg-[#FAF6EE] border-[#E5D8BF]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-[#8B1E1E]">{ck.code}</span>
                      <span className="font-mono text-[11px] text-gray-600">
                        {formatDeg(ck.effectiveDeg)}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-[#3B1818] mt-1">
                      {S.planet(ck.planet, lang)} ({S.sign(ck.sign, lang)})
                    </div>
                    <div className="text-[11px] text-[#5C4B3B] mt-0.5">
                      {tr(lang, ck.nameHi, ck.nameEn)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Arudha Padas (AL, UL, A1..A12) */}
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] mb-2">
                {tr(lang, 'आरूढ़ पद (AL — आरूढ़ लग्न, UL — उपपद एवं A2–A11)', 'Jaimini Arudha Padas (AL, A2–A11 & Upapada UL)')}
              </h4>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
                {jaimini.arudhas.map((ar) => (
                  <div
                    key={ar.code}
                    className={`p-2 rounded-xl border text-center ${
                      ar.code === 'AL' || ar.code === 'UL'
                        ? 'bg-red-50/70 border-[#8B1E1E]/40'
                        : 'bg-[#FAF6EE] border-[#E5D8BF]'
                    }`}
                  >
                    <div className="font-extrabold text-[#8B1E1E]">{ar.code}</div>
                    <div className="font-semibold text-[#3B1818] mt-0.5">
                      {S.sign(ar.sign, lang)}
                    </div>
                    <div className="text-[10px] text-gray-500">
                      {tr(lang, `भाव ${ar.houseFromLagna}`, `H${ar.houseFromLagna}`)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Chara Dasha */}
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] mb-2">
                {tr(lang, 'जैमिनी चर दशा (राशि महादशा क्रम)', 'Jaimini Chara Dasha Timeline')}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/40">
                <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-[#F3E9D2]/80 text-[#6E1414] font-bold border-b border-[#D4AF37]">
                      <th className="p-2">{S.t('sign', lang)}</th>
                      <th className="p-2 text-center">{tr(lang, 'अवधि (वर्ष)', 'Years')}</th>
                      <th className="p-2 text-center">{tr(lang, 'आयु', 'Age')}</th>
                      <th className="p-2">{tr(lang, 'दिनांक अवधि', 'Date Span')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D4AF37]/20">
                    {jaimini.charaDasha.map((cd, idx) => (
                      <tr
                        key={idx}
                        className={cd.isCurrent ? 'bg-red-50 font-bold text-[#8B1E1E]' : 'text-gray-700'}
                      >
                        <td className="p-2">
                          {S.sign(cd.sign, lang)}
                          {cd.isCurrent && (
                            <span className="ml-2 text-[10px] bg-[#8B1E1E] text-white px-1.5 py-0.5 rounded">
                              {S.t('running', lang)}
                            </span>
                          )}
                        </td>
                        <td className="p-2 text-center">{cd.years}</td>
                        <td className="p-2 text-center font-mono">
                          {cd.startAge}–{cd.endAge}
                        </td>
                        <td className="p-2 font-mono">
                          {formatDate(cd.startDate)} – {formatDate(cd.endDate)}
                        </td>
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
