import React, { useMemo } from 'react';
import { BirthDetails } from '../astro/models';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { computeNumerology } from '../astro/varshaphal_lalkitab_numerology';
import { Calendar, Grid, Hash, Sparkles } from 'lucide-react';

interface NumerologySectionProps {
  details: BirthDetails;
  lang: Lang;
}

const LO_SHU_LAYOUT: [number, number, number][] = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
];

const NUMBER_TRAITS_HI: Record<number, { planet: string; note: string }> = {
  1: { planet: 'सूर्य (नेतृत्व व संचार)', note: 'आत्मविश्वास, नई पहल और स्पष्ट संवाद।' },
  2: { planet: 'चंद्र (संवेदनशीलता)', note: 'सहज अंतर्ज्ञान, सहयोग और भावनात्मक संतुलन।' },
  3: { planet: 'गुरु (ज्ञान व रचनात्मकता)', note: 'बुद्धिमत्ता, कल्पनाशीलता व योजना शक्ति।' },
  4: { planet: 'राहु (अनुशासन व व्यवस्था)', note: 'व्यावहारिक संगठन, परिश्रम और स्थिरता।' },
  5: { planet: 'बुध (संतुलन व व्यापार)', note: 'केंद्र-बिंदु, संवाद कुशलता व लचीलापन।' },
  6: { planet: 'शुक्र (परिवार व वैभव)', note: 'गृहस्थ सुख, कला, वाहन व समृद्धि।' },
  7: { planet: 'केतु (शोध व अध्यात्म)', note: 'गहन विश्लेषण, सीखने की प्रवृत्ति व भक्ति।' },
  8: { planet: 'शनि (न्याय व संपत्ति)', note: 'वित्त प्रबंधन, धैर्य और ठोस कर्मफल।' },
  9: { planet: 'मंगल (उत्साह व प्रतिष्ठा)', note: 'मानवतावाद, साहस, ऊर्जा व सामाजिक सम्मान।' },
};

const NUMBER_TRAITS_EN: Record<number, { planet: string; note: string }> = {
  1: { planet: 'Sun (Leadership & Speech)', note: 'Initiative, self-expression, and confidence.' },
  2: { planet: 'Moon (Intuition & Sensitivity)', note: 'Cooperation, diplomacy, and emotional insight.' },
  3: { planet: 'Jupiter (Wisdom & Creativity)', note: 'Memory, planning skill, and creative growth.' },
  4: { planet: 'Rahu (Order & Practicality)', note: 'Discipline, organization, and grounded execution.' },
  5: { planet: 'Mercury (Balance & Wealth)', note: 'Center of gravity, adaptability, and communication.' },
  6: { planet: 'Venus (Home & Luxury)', note: 'Family harmony, comforts, and supportive networks.' },
  7: { planet: 'Ketu (Research & Spirituality)', note: 'Analytical depth, reflection, and inner wisdom.' },
  8: { planet: 'Saturn (Discipline & Property)', note: 'Financial sense, patience, and material achievement.' },
  9: { planet: 'Mars (Vitality & Fame)', note: 'Courage, idealism, ambition, and humanitarian spirit.' },
};

export const NumerologySection: React.FC<NumerologySectionProps> = ({
  details,
  lang,
}) => {
  const currentYear = new Date().getFullYear();
  const y = details.wallTime?.year ?? details.dateTime.getUTCFullYear();
  const m = details.wallTime?.month ?? details.dateTime.getUTCMonth() + 1;
  const d = details.wallTime?.day ?? details.dateTime.getUTCDate();

  const num = useMemo(
    () => computeNumerology(details.name, y, m, d, currentYear),
    [details.name, y, m, d, currentYear]
  );

  const traitLabel = (n: number) =>
    tr(lang, NUMBER_TRAITS_HI[n].planet, NUMBER_TRAITS_EN[n].planet);

  return (
    <div className="space-y-5">
      {/* Core Numbers Summary */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/40 pb-3">
          <div className="flex items-center gap-2">
            <Hash className="w-4 h-4 text-[#8B1E1E]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
                {tr(
                  lang,
                  'वैदिक अंक ज्योतिष एवं लो शू ग्रिड (Lo Shu Grid)',
                  'Vedic Numerology & 3×3 Lo Shu Grid'
                )}
              </h3>
              <p className="text-xs text-[#5C4B3B]">
                {tr(
                  lang,
                  'मूलांक, भाग्यांक, कुआ अंक, कैल्डियन/पाइथागोरस नामांक एवं राजयोग विश्लेषण',
                  'Mulank, Bhagyank, Kua, Chaldean & Pythagorean Name Numbers, Planes & Personal Year'
                )}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-[#FAF6EE] border border-[#D4AF37] px-3 py-1 rounded-full text-[#6E1414]">
            {tr(
              lang,
              `व्यक्तिगत वर्ष ${currentYear}: ${num.personalYear}`,
              `Personal Year ${currentYear}: ${num.personalYear}`
            )}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 text-xs">
          <div className="bg-[#FAF6EE] border border-[#D4AF37]/50 rounded-xl p-3 text-center">
            <span className="text-[11px] text-[#6B5B4E] block">
              {tr(lang, 'मूलांक (Psychic)', 'Mulank (Driver)')}
            </span>
            <strong className="text-2xl font-bold text-[#8B1E1E]">{num.mulank}</strong>
            <span className="block text-[10px] text-[#4A3B32] mt-0.5">
              {traitLabel(num.mulank)}
            </span>
          </div>
          <div className="bg-[#FAF6EE] border border-[#D4AF37]/50 rounded-xl p-3 text-center">
            <span className="text-[11px] text-[#6B5B4E] block">
              {tr(lang, 'भाग्यांक (Destiny)', 'Bhagyank (Life Path)')}
            </span>
            <strong className="text-2xl font-bold text-[#6E1414]">{num.bhagyank}</strong>
            <span className="block text-[10px] text-[#4A3B32] mt-0.5">
              {traitLabel(num.bhagyank)}
            </span>
          </div>
          <div className="bg-[#FAF6EE] border border-[#D4AF37]/50 rounded-xl p-3 text-center">
            <span className="text-[11px] text-[#6B5B4E] block">
              {tr(lang, 'कुआ अंक (Kua)', 'Kua Number')}
            </span>
            <strong className="text-2xl font-bold text-[#8B1E1E]">{num.kuaNumber}</strong>
            <span className="block text-[10px] text-[#4A3B32] mt-0.5">
              {tr(lang, 'वास्तु व दिशा बल', 'Directional Support')}
            </span>
          </div>
          <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-3 text-center">
            <span className="text-[11px] text-amber-800 block">
              {tr(lang, 'कैल्डियन नामांक', 'Chaldean Name')}
            </span>
            <strong className="text-2xl font-bold text-amber-900">
              {num.chaldeanNameTotal}
            </strong>
            <span className="block text-[10px] text-amber-700 mt-0.5 font-mono">
              ({tr(lang, 'यौगिक', 'Compound')}: {num.chaldeanCompound})
            </span>
          </div>
          <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-3 text-center">
            <span className="text-[11px] text-amber-800 block">
              {tr(lang, 'पाइथागोरस नामांक', 'Pythagorean Name')}
            </span>
            <strong className="text-2xl font-bold text-amber-900">
              {num.pythagoreanNameTotal}
            </strong>
            <span className="block text-[10px] text-amber-700 mt-0.5">
              {details.name}
            </span>
          </div>
        </div>

        {/* Lo Shu Grid & Planes */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start pt-2">
          <div className="md:col-span-5 space-y-3">
            <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
              <Grid className="w-4 h-4 text-[#D4AF37]" />
              <span>{tr(lang, '3×3 लो शू ग्रिड (Lo Shu Grid)', '3×3 Lo Shu Natal Grid')}</span>
            </h4>
            <div className="grid grid-cols-3 gap-2 max-w-[290px] mx-auto bg-[#FAF6EE] p-3 rounded-2xl border-2 border-[#D4AF37]">
              {LO_SHU_LAYOUT.flat().map((cellNum) => {
                const count = num.loShuCounts[cellNum] ?? 0;
                const display = count > 0 ? String(cellNum).repeat(count) : '—';
                return (
                  <div
                    key={cellNum}
                    className={`aspect-square rounded-xl border flex flex-col items-center justify-center p-2 text-center ${
                      count > 1
                        ? 'bg-amber-100 border-[#D4AF37] text-[#6E1414]'
                        : count === 1
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-white/70 border-dashed border-gray-300 text-gray-400'
                    }`}
                  >
                    <span className="text-lg sm:text-xl font-bold tracking-wider">
                      {display}
                    </span>
                    <span className="text-[9px] mt-0.5 opacity-80">
                      {tr(lang, `अंक ${cellNum}`, `#${cellNum}`)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="text-xs space-y-1.5 bg-[#FAF6EE] p-3 rounded-xl border border-[#D8C8A8]">
              <div>
                <strong className="text-rose-800">
                  {tr(lang, 'अनुपस्थित अंक (Missing):', 'Missing Numbers:')}{' '}
                </strong>
                <span className="font-mono font-bold text-[#3B1818]">
                  {num.missingNumbers.length > 0 ? num.missingNumbers.join(', ') : tr(lang, 'कोई नहीं', 'None')}
                </span>
              </div>
              <div>
                <strong className="text-amber-800">
                  {tr(lang, 'आवर्ती अंक (Repeated):', 'Repeated Numbers:')}{' '}
                </strong>
                <span className="font-mono font-bold text-[#3B1818]">
                  {num.repeatedNumbers.length > 0
                    ? num.repeatedNumbers.map((r) => `${r.num} (×${r.count})`).join(', ')
                    : tr(lang, 'कोई नहीं', 'None')}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 space-y-2.5">
            <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>{tr(lang, 'अंक ज्योतिष योग एवं स्तर (Planes & Rajyogas)', 'Lo Shu Planes & Rajyogas')}</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {num.planes.map((pl, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl border p-2.5 ${
                    pl.isComplete
                      ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                      : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>{tr(lang, pl.nameHi, pl.nameEn)}</span>
                    <span className="font-mono text-[11px]">
                      {pl.numbers.join('-')}
                    </span>
                  </div>
                  <p className="text-[11px] mt-1 leading-snug">
                    {tr(lang, pl.meaningHi, pl.meaningEn)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 12-Month Personal Year Forecast */}
      <div className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-[#D4AF37]/40 pb-2.5">
          <Calendar className="w-4 h-4 text-[#8B1E1E]" />
          <h3 className="text-sm sm:text-base font-bold text-[#6E1414]">
            {tr(
              lang,
              `व्यक्तिगत वर्ष ${num.personalYear} — ${currentYear} का 12-मासिक पूर्वानुमान`,
              `Personal Year ${num.personalYear} — 12-Month Forecast (${currentYear})`
            )}
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {num.monthlyForecast.map((mf) => (
            <div
              key={mf.month}
              className="bg-[#FAF6EE]/80 border border-[#D4AF37]/40 rounded-xl p-2.5"
            >
              <div className="flex items-center justify-between font-bold text-[#6E1414]">
                <span>{tr(lang, `माह ${mf.month}`, `Month ${mf.month}`)}</span>
                <span className="text-[10px] bg-white px-2 py-0.5 rounded border border-[#D4AF37]/40 font-mono">
                  {tr(lang, `अंक ${mf.personalMonth}`, `PM ${mf.personalMonth}`)}
                </span>
              </div>
              <p className="text-[11px] text-[#4A3B32] mt-1 leading-relaxed">
                {tr(lang, mf.focusHi, mf.focusEn)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
