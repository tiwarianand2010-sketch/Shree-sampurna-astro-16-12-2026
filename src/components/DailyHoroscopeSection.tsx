import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Heart,
  HeartPulse,
  Loader2,
  RefreshCw,
  Sparkles,
  Sun,
  WifiOff,
} from 'lucide-react';
import { BirthDetails, ChartData, Place, Planet } from '../astro/models';
import { DashaPeriod } from '../astro/dasha';
import { TransitInfo } from '../astro/transit';
import {
  computeOfflineDailyWeeklyHoroscope,
  OfflineDayForecast,
} from '../astro/phase1_engines';
import { buildKundliAiContext } from '../astro/vedic_systems_extra';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { callGeminiDailyHoroscopeFromBrowser } from '../services/geminiBrowserFallback';

interface DailyHoroscopeSectionProps {
  chart: ChartData;
  details: BirthDetails;
  dashaList: DashaPeriod[];
  transits: TransitInfo;
  place: Place;
  lang: Lang;
}

interface AiDailyHoroscopeResponse {
  date: string;
  headline: string;
  insight: string;
  luckyColor: string;
  luckyNumber: string;
  remedy: string;
}

export const DailyHoroscopeSection: React.FC<DailyHoroscopeSectionProps> = ({
  chart,
  details,
  dashaList,
  transits,
  place,
  lang,
}) => {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);

  const weeklyForecasts = useMemo<OfflineDayForecast[]>(
    () => computeOfflineDailyWeeklyHoroscope(chart, new Date(), place),
    [chart, place]
  );

  const activeDay = weeklyForecasts[selectedDayIdx] ?? weeklyForecasts[0];
  const todayIso = weeklyForecasts[0]?.dateIso ?? new Date().toISOString().slice(0, 10);

  // Live AI Daily Horoscope (/api/daily-horoscope) with automatic graceful offline fallback
  const [aiData, setAiData] = useState<AiDailyHoroscopeResponse | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiOfflineNote, setAiOfflineNote] = useState<string | null>(null);

  const cacheKey = `${todayIso}_${lang}_${details.name}_${chart.lagnaSign}_${chart.planets[Planet.moon].sign}`;

  const fetchAiDailyHoroscope = async (force = false) => {
    if (!force && typeof sessionStorage !== 'undefined') {
      try {
        const cached = sessionStorage.getItem(`ssa_ai_daily_${cacheKey}`);
        if (cached) {
          setAiData(JSON.parse(cached) as AiDailyHoroscopeResponse);
          setAiOfflineNote(null);
          return;
        }
      } catch {
        // ignore storage errors
      }
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setAiOfflineNote(
        tr(
          lang,
          'इंटरनेट ऑफ़लाइन है — नीचे पूर्ण ऑफ़लाइन वैदिक गोचर राशिफल सक्रिय है।',
          'Offline mode detected — showing deterministic Vedic Gochar daily & weekly forecast below.'
        )
      );
      return;
    }

    setAiLoading(true);
    setAiOfflineNote(null);
    try {
      const kundliContext = buildKundliAiContext(chart, details, dashaList, transits, lang);
      let json: AiDailyHoroscopeResponse | null = null;
      let serverErrorMessage = '';

      try {
        const res = await fetch('/api/daily-horoscope', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lang, todayDate: todayIso, kundliContext }),
        });
        const isJson = (res.headers.get('content-type') || '').toLowerCase().includes('application/json');
        if (res.ok && isJson) {
          json = (await res.json()) as AiDailyHoroscopeResponse;
        } else if (isJson) {
          const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
          serverErrorMessage = errPayload.error || '';
        }
      } catch {
        // Static deployment or offline network
      }

      if (!json) {
        json = await callGeminiDailyHoroscopeFromBrowser({
          lang,
          todayDate: todayIso,
          kundliContext,
        });
      }

      if (!json) {
        throw new Error(serverErrorMessage);
      }

      setAiData(json);
      if (typeof sessionStorage !== 'undefined') {
        try {
          sessionStorage.setItem(`ssa_ai_daily_${cacheKey}`, JSON.stringify(json));
        } catch {
          // ignore quota error
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setAiOfflineNote(
        msg
          ? `${msg} · ${tr(lang, 'ऑफ़लाइन गोचर राशिफल नीचे उपलब्ध है।', 'Offline Gochar forecast active below.')}`
          : tr(
              lang,
              'लाइव AI सेवा अभी अनुपलब्ध है — ऑफ़लाइन गोचर दैनिक एवं साप्ताहिक राशिफल नीचे देखें।',
              'Live AI horoscope unavailable — offline Gochar daily & weekly horoscope shown below.'
            )
      );
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    setAiData(null);
    void fetchAiDailyHoroscope(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-5 text-[#2D241E]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-3">
        <div className="flex items-center gap-2">
          <Sun className="w-5 h-5 text-[#8B1E1E]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
              {tr(
                lang,
                'दैनिक व साप्ताहिक गोचर राशिफल (ऑनलाइन AI + ऑफ़लाइन)',
                'Daily & Weekly Gochar Horoscope (Live AI + Offline)'
              )}
            </h3>
            <p className="text-xs text-[#5C4B3B]">
              {details.name} · {S.sign(chart.planets[Planet.moon].sign, lang)} {S.t('moon_short', lang)} ·{' '}
              {S.nakshatra(chart.planets[Planet.moon].nakshatra, lang)}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={aiLoading}
          onClick={() => void fetchAiDailyHoroscope(true)}
          className="inline-flex items-center gap-1.5 bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] px-3 py-1.5 rounded-xl text-xs font-bold disabled:opacity-60"
        >
          {aiLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8B1E1E]" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5 text-[#8B1E1E]" />
          )}
          <span>{tr(lang, 'AI राशिफल ताज़ा करें', 'Refresh AI Reading')}</span>
        </button>
      </div>

      {/* Live /api/daily-horoscope Card */}
      <div className="rounded-2xl border border-[#D4AF37] bg-gradient-to-br from-[#FAF6EE] to-[#FFFDF9] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#8B1E1E]">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <span>
              {tr(
                lang,
                `आज का वैयक्तिकृत AI दैनिक राशिफल (${todayIso})`,
                `Today's Personalized AI Horoscope (${todayIso})`
              )}
            </span>
          </div>
          {aiData && (
            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
              {tr(lang, 'लाइव AI सक्रिय', 'Live AI Active')}
            </span>
          )}
        </div>

        {aiLoading && !aiData ? (
          <div className="flex items-center gap-2 py-3 text-xs text-[#5C4B3B]">
            <Loader2 className="w-4 h-4 animate-spin text-[#8B1E1E]" />
            <span>
              {tr(
                lang,
                'आपकी कुंडली व आज के गोचर से दैनिक AI राशिफल तैयार किया जा रहा है...',
                'Synthesizing today’s personalized AI horoscope...'
              )}
            </span>
          </div>
        ) : aiData ? (
          <div className="space-y-2.5">
            <h4 className="text-sm sm:text-base font-bold text-[#6E1414]">{aiData.headline}</h4>
            <p className="text-xs sm:text-sm leading-relaxed text-[#2D241E]">{aiData.insight}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
              <div className="bg-white border border-[#D4AF37]/40 rounded-lg px-3 py-2">
                <span className="text-[10px] text-[#6B5B4E] block">
                  {tr(lang, 'शुभ रंग', 'Lucky Color')}
                </span>
                <strong className="text-[#6E1414]">{aiData.luckyColor}</strong>
              </div>
              <div className="bg-white border border-[#D4AF37]/40 rounded-lg px-3 py-2">
                <span className="text-[10px] text-[#6B5B4E] block">
                  {tr(lang, 'शुभ अंक', 'Lucky Number')}
                </span>
                <strong className="text-[#6E1414] font-mono">{aiData.luckyNumber}</strong>
              </div>
              <div className="bg-white border border-[#D4AF37]/40 rounded-lg px-3 py-2">
                <span className="text-[10px] text-[#6B5B4E] block">
                  {tr(lang, 'आज का उपाय', 'Today Remedy')}
                </span>
                <strong className="text-[#8B1E1E]">{aiData.remedy}</strong>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2 text-xs text-[#5C4B3B] bg-white/80 rounded-xl p-2.5 border border-[#D4AF37]/35">
            <WifiOff className="w-4 h-4 text-[#8B1E1E] shrink-0 mt-0.5" />
            <span>
              {aiOfflineNote ||
                tr(
                  lang,
                  'ऑफ़लाइन दैनिक व साप्ताहिक गोचर विश्लेषण नीचे स्वतः उपलब्ध है।',
                  'Offline Gochar daily & weekly analysis is active below.'
                )}
            </span>
          </div>
        )}
      </div>

      {/* 7-Day Weekly Transit Strip (100% Offline) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#D4AF37]" />
            <span>
              {tr(
                lang,
                '7-दिवसीय ऑफ़लाइन गोचर पंचांग-राशिफल (चुनने हेतु टैप करें)',
                '7-Day Offline Gochar Transit Horoscope (Tap any day)'
              )}
            </span>
          </h4>
          <span className="text-[10.5px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
            {tr(lang, '100% ऑफ़लाइन कार्यशील', '100% Offline Ready')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {weeklyForecasts.map((day, idx) => {
            const isSelected = idx === selectedDayIdx;
            return (
              <button
                key={day.dateIso}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`text-left rounded-xl p-2.5 border transition-all ${
                  isSelected
                    ? 'bg-[#8B1E1E] text-white border-[#8B1E1E] shadow-xs'
                    : 'bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#2D241E] border-[#D4AF37]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold">
                  <span>
                    {idx === 0
                      ? tr(lang, 'आज', 'Today')
                      : tr(lang, day.dateLabelHi, day.dateLabelEn)}
                  </span>
                  <span
                    className={`font-mono px-1.5 py-0.2 rounded ${
                      isSelected
                        ? 'bg-white/20 text-[#F5D076]'
                        : day.score >= 70
                        ? 'bg-emerald-100 text-emerald-800'
                        : day.score >= 50
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {day.score}%
                  </span>
                </div>
                <div className="text-[11px] font-bold mt-1 truncate">
                  {tr(lang, day.varaHi, day.varaEn)}
                </div>
                <div
                  className={`text-[10px] truncate mt-0.5 ${
                    isSelected ? 'text-[#F5D076]' : 'text-[#5C4B3B]'
                  }`}
                >
                  {S.sign(day.moonSign, lang)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Detailed Offline Transit Prediction */}
      {activeDay && (
        <div className="bg-white border border-[#D4AF37]/60 rounded-2xl p-4 space-y-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/35 pb-2.5">
            <div>
              <span className="text-[11px] font-semibold text-[#8B1E1E]">
                {activeDay.dateIso} · {tr(lang, activeDay.varaHi, activeDay.varaEn)} ·{' '}
                {tr(lang, activeDay.taraNameHi, activeDay.taraNameEn)}
              </span>
              <h4 className="text-sm sm:text-base font-bold text-[#6E1414] mt-0.5">
                {tr(lang, activeDay.headlineHi, activeDay.headlineEn)}
              </h4>
            </div>
            <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-xl px-3 py-1.5 text-center">
              <span className="text-[10px] text-[#5C4B3B] block">
                {tr(lang, 'गोचर बल', 'Transit Score')}
              </span>
              <strong className="text-base font-mono text-[#8B1E1E] tabular-nums">
                {activeDay.score}/100
              </strong>
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[#2D241E]">
            {tr(lang, activeDay.insightHi, activeDay.insightEn)}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-[#FAF6EE] border border-[#D4AF37]/40 rounded-xl p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#6E1414]">
                <Briefcase className="w-3.5 h-3.5 text-[#8B1E1E]" />
                <span>{tr(lang, 'करियर एवं धन', 'Career & Wealth')}</span>
              </div>
              <p className="leading-relaxed text-[#3B1818]">
                {tr(lang, activeDay.careerHi, activeDay.careerEn)}
              </p>
            </div>

            <div className="bg-[#FAF6EE] border border-[#D4AF37]/40 rounded-xl p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#6E1414]">
                <Heart className="w-3.5 h-3.5 text-[#8B1E1E]" />
                <span>{tr(lang, 'परिवार एवं संबंध', 'Family & Relationships')}</span>
              </div>
              <p className="leading-relaxed text-[#3B1818]">
                {tr(lang, activeDay.familyHi, activeDay.familyEn)}
              </p>
            </div>

            <div className="bg-[#FAF6EE] border border-[#D4AF37]/40 rounded-xl p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-[#6E1414]">
                <HeartPulse className="w-3.5 h-3.5 text-[#8B1E1E]" />
                <span>{tr(lang, 'स्वास्थ्य व ऊर्जा', 'Health & Energy')}</span>
              </div>
              <p className="leading-relaxed text-[#3B1818]">
                {tr(lang, activeDay.healthHi, activeDay.healthEn)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
              <span className="text-[10px] text-amber-900 block">
                {tr(lang, 'दिन का शुभ रंग', 'Day Lucky Color')}
              </span>
              <strong className="text-[#6E1414]">
                {tr(lang, activeDay.luckyColorHi, activeDay.luckyColorEn)}
              </strong>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
              <span className="text-[10px] text-amber-900 block">
                {tr(lang, 'शुभ अंक व चंद्र भाव', 'Number & Moon House')}
              </span>
              <strong className="text-[#6E1414] font-mono">
                {activeDay.luckyNumber} · {tr(lang, `भाव ${activeDay.chandraHouse}`, `H${activeDay.chandraHouse}`)}
              </strong>
            </div>
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-3 py-2">
              <span className="text-[10px] text-emerald-900 block">
                {tr(lang, 'वैदिक मंत्र / उपाय', 'Vedic Mantra / Remedy')}
              </span>
              <strong className="text-emerald-950">
                {tr(lang, activeDay.remedyHi, activeDay.remedyEn)}
              </strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
