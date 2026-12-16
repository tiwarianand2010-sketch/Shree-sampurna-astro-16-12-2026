import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Baby,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartHandshake,
  Home,
  Sparkles,
  Star,
} from 'lucide-react';
import { AyanamsaType, Place } from '../astro/models';
import {
  computeMonthlyMuhuratAndVrat,
  MonthlyMuhuratDay,
  MuhuratCategory,
} from '../astro/phase1_engines';
import { Lang, S } from '../astro/strings';
import { MONTHS_I18N, WEEKDAYS_SHORT_I18N, tr } from '../astro/i18n_ui';

interface MuhuratVratSectionProps {
  place: Place;
  ayanamsaType: AyanamsaType;
  lang: Lang;
}

type FilterKey = 'all' | MuhuratCategory | 'vrat';

export const MuhuratVratSection: React.FC<MuhuratVratSectionProps> = ({
  place,
  ayanamsaType,
  lang,
}) => {
  const now = new Date();
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth() + 1); // 1..12
  const [filter, setFilter] = useState<FilterKey>('all');
  const localizedMonths = MONTHS_I18N[lang] ?? MONTHS_I18N.en;
  const localizedWeekdays = WEEKDAYS_SHORT_I18N[lang] ?? WEEKDAYS_SHORT_I18N.en;

  const summary = useMemo(
    () => computeMonthlyMuhuratAndVrat(year, month, place, ayanamsaType),
    [year, month, place, ayanamsaType]
  );

  const stepMonth = (delta: number) => {
    let m = month + delta;
    let y = year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setYear(y);
    setMonth(m);
  };

  const categoryMeta: Record<
    MuhuratCategory,
    { labelHi: string; labelEn: string; cls: string; icon: React.ComponentType<{ className?: string }> }
  > = {
    vivah: {
      labelHi: 'विवाह',
      labelEn: 'Vivah',
      cls: 'bg-rose-100 text-rose-900 border-rose-300',
      icon: HeartHandshake,
    },
    griha: {
      labelHi: 'गृह प्रवेश',
      labelEn: 'Griha Pravesh',
      cls: 'bg-amber-100 text-amber-900 border-amber-300',
      icon: Home,
    },
    vehicle_land: {
      labelHi: 'वाहन / भूमि',
      labelEn: 'Vehicle / Land',
      cls: 'bg-emerald-100 text-emerald-900 border-emerald-300',
      icon: Car,
    },
    namkaran: {
      labelHi: 'नामकरण',
      labelEn: 'Namkaran',
      cls: 'bg-sky-100 text-sky-900 border-sky-300',
      icon: Baby,
    },
  };

  const firstWeekday = useMemo(() => new Date(year, month - 1, 1).getDay(), [year, month]);

  const vratList = useMemo(() => {
    const items: {
      dateIso: string;
      day: number;
      vara: number;
      titleHi: string;
      titleEn: string;
      kind: 'ekadashi' | 'pradosh' | 'festival' | 'lunar';
    }[] = [];
    for (const d of summary.days) {
      for (const v of d.vrats) {
        items.push({
          dateIso: d.dateIso,
          day: d.dayOfMonth,
          vara: d.panchang.vara,
          titleHi: v.titleHi,
          titleEn: v.titleEn,
          kind: v.kind,
        });
      }
    }
    return items;
  }, [summary]);

  const filteredDays = useMemo<MonthlyMuhuratDay[]>(() => {
    if (filter === 'all') {
      return summary.days.filter((d) => d.categories.length > 0 || d.vrats.length > 0);
    }
    if (filter === 'vrat') {
      return summary.days.filter((d) => d.vrats.length > 0);
    }
    return summary.days.filter((d) => d.categories.includes(filter));
  }, [summary, filter]);

  const counts = useMemo(
    () => ({
      vivah: summary.days.filter((d) => d.categories.includes('vivah')).length,
      griha: summary.days.filter((d) => d.categories.includes('griha')).length,
      vehicle_land: summary.days.filter((d) => d.categories.includes('vehicle_land')).length,
      namkaran: summary.days.filter((d) => d.categories.includes('namkaran')).length,
      vrat: vratList.length,
    }),
    [summary, vratList]
  );

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-5 text-[#2D241E]">
      {/* Header + Month Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/45 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#8B1E1E]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
              {tr(
                lang,
                'शुभ मुहूर्त खोजक एवं मासिक व्रत-त्योहार कैलेंडर',
                'Shubh Muhurat Finder & Vrat-Festival Calendar'
              )}
            </h3>
            <p className="text-xs text-[#5C4B3B]">
              {(place as any)[lang] ?? place.en} ·{' '}
              {tr(
                lang,
                'विवाह, गृह प्रवेश, वाहन/भूमि व नामकरण मुहूर्त',
                'Vivah, Griha Pravesh, Vehicle/Land & Namkaran Dates'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-1">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            aria-label={tr(lang, 'पिछला माह', 'Previous month')}
            className="w-7 h-7 rounded-lg hover:bg-[#F3E9D2] flex items-center justify-center text-[#6E1414]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            aria-label={tr(lang, 'माह चुनें', 'Select month')}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="bg-transparent text-xs font-bold text-[#6E1414] focus:outline-none px-1 cursor-pointer"
          >
            {localizedMonths.map((mName, idx) => (
              <option key={idx} value={idx + 1}>
                {mName}
              </option>
            ))}
          </select>

          <select
            aria-label={tr(lang, 'वर्ष चुनें', 'Select year')}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="bg-transparent text-xs font-bold font-mono text-[#6E1414] focus:outline-none px-1 cursor-pointer"
          >
            {Array.from({ length: 11 }, (_, i) => now.getFullYear() - 2 + i).map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => stepMonth(1)}
            aria-label={tr(lang, 'अगला माह', 'Next month')}
            className="w-7 h-7 rounded-lg hover:bg-[#F3E9D2] flex items-center justify-center text-[#6E1414]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Kharmas / Solar Pause Notice if applicable */}
      {summary.kharmasNoteHi && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-950 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{tr(lang, summary.kharmasNoteHi, summary.kharmasNoteEn ?? summary.kharmasNoteHi)}</span>
        </div>
      )}

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', hi: 'सभी शुभ दिन', en: 'All Auspicious' },
            { id: 'vivah', hi: `विवाह (${counts.vivah})`, en: `Vivah (${counts.vivah})` },
            { id: 'griha', hi: `गृह प्रवेश (${counts.griha})`, en: `Griha Pravesh (${counts.griha})` },
            {
              id: 'vehicle_land',
              hi: `वाहन / भूमि (${counts.vehicle_land})`,
              en: `Vehicle / Land (${counts.vehicle_land})`,
            },
            {
              id: 'namkaran',
              hi: `नामकरण (${counts.namkaran})`,
              en: `Namkaran (${counts.namkaran})`,
            },
            {
              id: 'vrat',
              hi: `व्रत व त्योहार (${counts.vrat})`,
              en: `Vrat & Festivals (${counts.vrat})`,
            },
          ] as { id: FilterKey; hi: string; en: string }[]
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setFilter(btn.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all whitespace-nowrap ${
              filter === btn.id
                ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-xs'
                : 'bg-[#FAF6EE] text-[#6E1414] border-[#D4AF37]/50 hover:bg-[#F3E9D2]'
            }`}
          >
            {tr(lang, btn.hi, btn.en)}
          </button>
        ))}
      </div>

      {/* Compact Monthly Calendar Matrix */}
      <div className="bg-white border border-[#D4AF37]/55 rounded-2xl p-3 space-y-2">
        <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold text-[#8B1E1E]">
          {localizedWeekdays.map((wd: string) => (
            <div key={wd} className="py-1 bg-[#FAF6EE] rounded">
              {wd}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 text-xs">
          {Array.from({ length: firstWeekday }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[54px] sm:min-h-[64px] rounded-lg bg-gray-50/50" />
          ))}
          {summary.days.map((d) => {
            const matchesFilter =
              filter === 'all'
                ? d.categories.length > 0 || d.vrats.length > 0
                : filter === 'vrat'
                ? d.vrats.length > 0
                : d.categories.includes(filter);
            const hasFestival = d.vrats.some((v) => v.kind === 'festival');
            const hasEkadashi = d.vrats.some((v) => v.kind === 'ekadashi');

            return (
              <div
                key={d.dateIso}
                className={`min-h-[54px] sm:min-h-[64px] rounded-lg border p-1 sm:p-1.5 flex flex-col justify-between transition-colors ${
                  matchesFilter
                    ? hasFestival
                      ? 'bg-rose-50/80 border-rose-300'
                      : d.categories.length > 0
                      ? 'bg-emerald-50/55 border-emerald-300'
                      : 'bg-amber-50/70 border-amber-300'
                    : 'bg-[#FAF6EE]/40 border-[#E5D8BF]/60 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-0.5">
                  <span className="font-mono font-bold text-[11px] sm:text-xs text-[#6E1414]">
                    {d.dayOfMonth}
                  </span>
                  {d.categories.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" />
                  )}
                </div>
                <div className="text-[9px] text-[#5C4B3B] leading-tight truncate">
                  {S.tithi(d.panchang.tithi, lang).split(' ')[0]}
                </div>
                {(hasFestival || hasEkadashi || d.vrats.length > 0) && (
                  <div className="text-[8.5px] font-bold text-[#8B1E1E] truncate">
                    {tr(lang, d.vrats[0].titleHi, d.vrats[0].titleEn)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Monthly Vrat & Festival Highlights */}
      {vratList.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
            <Star className="w-4 h-4 text-[#D4AF37]" />
            <span>
              {tr(
                lang,
                `${MONTHS_I18N.hi[month - 1]} ${year} — मुख्य व्रत व त्योहार सूची`,
                `${MONTHS_I18N.en[month - 1]} ${year} — Vrat & Festival Highlights`
              )}
            </span>
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {vratList.map((v, idx) => (
              <div
                key={`${v.dateIso}-${idx}`}
                className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                  v.kind === 'festival'
                    ? 'bg-rose-50 border-rose-300 text-rose-950'
                    : v.kind === 'ekadashi'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-[#FAF6EE] border-[#D4AF37]/50 text-[#2D241E]'
                }`}
              >
                <div className="min-w-0">
                  <strong className="block truncate">{tr(lang, v.titleHi, v.titleEn)}</strong>
                  <span className="text-[10.5px] text-[#5C4B3B]">
                    {S.vara(v.vara, lang)}
                  </span>
                </div>
                <span className="font-mono font-bold text-[11px] bg-white/85 px-2 py-0.5 rounded border border-black/10 shrink-0">
                  {v.dateIso}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chronological Filtered Auspicious Dates List */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <span>
            {tr(
              lang,
              `चयनित शुभ मुहूर्त व तिथियाँ (${filteredDays.length} दिन)`,
              `Selected Auspicious Dates & Panchang (${filteredDays.length} days)`
            )}
          </span>
        </h4>

        {filteredDays.length === 0 ? (
          <div className="bg-[#FAF6EE] border border-[#D4AF37]/50 rounded-xl p-4 text-xs text-center text-[#5C4B3B]">
            {tr(
              lang,
              'इस श्रेणी के लिए इस माह में कोई विशेष मुहूर्त उपलब्ध नहीं है (कृपया अन्य माह या श्रेणी चुनें)।',
              'No auspicious dates found for this filter in this month. Try another category or month.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {filteredDays.map((d) => (
              <div
                key={d.dateIso}
                className="bg-white border border-[#D4AF37]/55 rounded-xl p-3 space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#D4AF37]/25 pb-1.5">
                  <div>
                    <strong className="text-sm font-mono text-[#6E1414]">{d.dateIso}</strong>
                    <span className="ml-2 font-semibold text-[#8B1E1E]">
                      {S.vara(d.panchang.vara, lang)}
                    </span>
                  </div>
                  <span className="text-[10.5px] font-semibold text-[#5C4B3B] bg-[#FAF6EE] px-2 py-0.5 rounded border border-[#D4AF37]/40">
                    {tr(lang, d.muhuratQualityHi, d.muhuratQualityEn)}
                  </span>
                </div>

                <div className="text-[11.5px] text-[#3B1818] flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>
                    <strong>{S.t('tithi', lang)}:</strong> {S.tithi(d.panchang.tithi, lang)}
                  </span>
                  <span>
                    <strong>{S.t('nakshatra', lang)}:</strong> {S.nakshatra(d.panchang.nakshatra, lang)}
                  </span>
                  <span>
                    <strong>{S.t('yoga', lang)}:</strong> {S.yoga(d.panchang.yoga, lang)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900 bg-emerald-50/80 border border-emerald-200 rounded-lg px-2.5 py-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{tr(lang, d.bestWindowHi, d.bestWindowEn)}</span>
                </div>

                {(d.categories.length > 0 || d.vrats.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {d.categories.map((cat) => {
                      const meta = categoryMeta[cat];
                      const Icon = meta.icon;
                      return (
                        <span
                          key={cat}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10.5px] font-bold ${meta.cls}`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{tr(lang, meta.labelHi, meta.labelEn)}</span>
                        </span>
                      );
                    })}
                    {d.vrats.map((v, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border bg-purple-100 text-purple-900 border-purple-300 text-[10.5px] font-bold"
                      >
                        {tr(lang, v.titleHi, v.titleEn)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
