import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GitBranch,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AyanamsaType,
  BirthDetails,
  ChartStyle,
  NodeType,
} from '../astro/models';
import {
  BtrCandidate,
  BtrEventCategory,
  BtrLifeEvent,
  BtrTrait,
  formatMinutesAsHHMM,
  getBtrCategoryLabel,
  runBirthTimeRectification,
} from '../astro/btr_engine';
import { lagnaView } from '../astro/varga';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';

interface BirthTimeRectificationSectionProps {
  lang: Lang;
  currentDetails: BirthDetails;
  ayanamsaType: AyanamsaType;
  nodeType: NodeType;
  chartStyle: ChartStyle;
  onApplyRectifiedTime: (newTimeStr: string) => void;
}

const EVENT_CATS: BtrEventCategory[] = [
  'marriage',
  'career',
  'childbirth',
  'relocation',
  'property',
  'education',
  'health',
];

const TRAIT_OPTIONS: { id: BtrTrait; hi: string; en: string }[] = [
  { id: 'any', hi: 'कोई भी / सामान्य', en: 'Any / Balanced' },
  { id: 'leadership', hi: 'नेतृत्व व प्रशासनिक (अग्नि)', en: 'Leadership & Bold (Fire)' },
  { id: 'intellectual', hi: 'तर्क, गणित व लेखन (वायु/पृथ्वी)', en: 'Analytical & Academic' },
  { id: 'creative', hi: 'कला, सौंदर्य व संगीत (शुक्र)', en: 'Creative & Artistic' },
  { id: 'spiritual', hi: 'आध्यात्म व शोध (गुरु/जल)', en: 'Spiritual & Intuitive' },
  { id: 'service', hi: 'तकनीकी व परिश्रमी (शनि)', en: 'Technical & Service' },
];

export const BirthTimeRectificationSection: React.FC<BirthTimeRectificationSectionProps> = ({
  lang,
  currentDetails,
  ayanamsaType,
  nodeType,
  chartStyle,
  onApplyRectifiedTime,
}) => {
  const wt = currentDetails.wallTime ?? {
    year: 1995,
    month: 1,
    day: 1,
    hours: 6,
    minutes: 30,
  };
  const approxMin = wt.hours * 60 + wt.minutes;

  const [startTimeStr, setStartTimeStr] = useState<string>(() =>
    formatMinutesAsHHMM(approxMin - 30)
  );
  const [endTimeStr, setEndTimeStr] = useState<string>(() =>
    formatMinutesAsHHMM(approxMin + 30)
  );
  const [stepMinutes, setStepMinutes] = useState<number>(2);
  const [trait, setTrait] = useState<BtrTrait>('any');

  const birthYear = wt.year;
  const [events, setEvents] = useState<BtrLifeEvent[]>(() => [
    {
      id: 'ev-career',
      category: 'career',
      dateStr: `${Math.min(2026, birthYear + 23)}-06-15`,
    },
    {
      id: 'ev-marriage',
      category: 'marriage',
      dateStr: `${Math.min(2026, birthYear + 27)}-11-22`,
    },
  ]);

  const [selectedCandidateTime, setSelectedCandidateTime] = useState<string | null>(null);
  const [appliedFlash, setAppliedFlash] = useState<string | null>(null);

  const setPresetWindow = (halfMinutes: number) => {
    setStartTimeStr(formatMinutesAsHHMM(approxMin - halfMinutes));
    setEndTimeStr(formatMinutesAsHHMM(approxMin + halfMinutes));
    setStepMinutes(halfMinutes >= 90 ? 4 : halfMinutes >= 45 ? 3 : 2);
  };

  const addEvent = () => {
    setEvents((prev) => [
      ...prev,
      {
        id: `ev-${Date.now()}`,
        category: 'property',
        dateStr: `${Math.min(2026, birthYear + 25)}-04-10`,
      },
    ]);
  };

  const removeEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
  };

  const updateEvent = (id: string, patch: Partial<BtrLifeEvent>) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const result = useMemo(
    () =>
      runBirthTimeRectification({
        baseDetails: currentDetails,
        startTimeStr,
        endTimeStr,
        stepMinutes,
        events,
        trait,
        ayanamsaType,
        nodeType,
      }),
    [currentDetails, startTimeStr, endTimeStr, stepMinutes, events, trait, ayanamsaType, nodeType]
  );

  const activeCandidate: BtrCandidate =
    result.topCandidates.find((c) => c.timeStr === selectedCandidateTime) ??
    result.bestCandidate;

  const previewView = useMemo(
    () => lagnaView(activeCandidate.chart),
    [activeCandidate.chart]
  );

  const handleApply = (timeToApply: string) => {
    onApplyRectifiedTime(timeToApply);
    setAppliedFlash(timeToApply);
    setTimeout(() => setAppliedFlash(null), 4000);
  };

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-5 text-[#2D241E]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-[#8B1E1E]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
              {tr(
                lang,
                'जन्म समय शोधन (Birth Time Rectification — BTR)',
                'Birth Time Rectification (BTR Tool)'
              )}
            </h3>
            <p className="text-xs text-[#5C4B3B]">
              {tr(
                lang,
                'जीवन की प्रमुख घटनाओं, लग्न/नवमांश (D9)/दशमांश (D10) संधि, प्राणपद व केपी उपस्वामी से सटीक जन्म समय ज्ञात करें',
                'Scan uncertain birth windows using life events, D1/D9/D10 ascendant shifts, Pranapada & KP Sub-Lord verification'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Controls Grid: Time Range + Personality + Life Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 text-xs">
        {/* Left: Window Range & Temperament */}
        <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-2xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#6E1414] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#8B1E1E]" />
              <span>{tr(lang, 'अनुमानित समय सीमा (Window)', 'Uncertain Time Window')}</span>
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[15, 30, 60, 120].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPresetWindow(m)}
                  className="px-2 py-0.5 rounded bg-white hover:bg-[#F3E9D2] border border-[#D4AF37]/60 text-[10px] font-bold text-[#6E1414]"
                >
                  ±{m >= 60 ? `${m / 60}h` : `${m}m`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
                {tr(lang, 'प्रारंभ समय', 'From Time')}
              </label>
              <input
                type="time"
                value={startTimeStr}
                onChange={(e) => setStartTimeStr(e.target.value)}
                className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs font-mono text-[#2D241E]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
                {tr(lang, 'अंतिम समय', 'To Time')}
              </label>
              <input
                type="time"
                value={endTimeStr}
                onChange={(e) => setEndTimeStr(e.target.value)}
                className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs font-mono text-[#2D241E]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
                {tr(lang, 'अंतराल (मिनट)', 'Step (min)')}
              </label>
              <select
                value={stepMinutes}
                onChange={(e) => setStepMinutes(Number(e.target.value))}
                className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs font-semibold text-[#2D241E]"
              >
                <option value={1}>1 min</option>
                <option value={2}>2 min</option>
                <option value={3}>3 min</option>
                <option value={5}>5 min</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
              {tr(lang, 'स्वभाव / व्यक्तित्व संकेत (वैकल्पिक)', 'Personality Trait Hint (Optional)')}
            </label>
            <select
              value={trait}
              onChange={(e) => setTrait(e.target.value as BtrTrait)}
              className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs font-semibold text-[#2D241E]"
            >
              {TRAIT_OPTIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {tr(lang, t.hi, t.en)}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white/80 rounded-xl p-2.5 border border-[#E5D8BF] text-[11px] text-[#5C4B3B]">
            <strong className="text-[#6E1414]">
              {tr(lang, 'जाँचे गए समय बिंदु:', 'Scanned Samples:')}
            </strong>{' '}
            {result.allSamplesCount} ·{' '}
            <strong className="text-[#6E1414]">
              {tr(lang, 'वर्तमान स्थान:', 'Place:')}
            </strong>{' '}
            {(currentDetails.place as any)[lang] ?? currentDetails.place.en}
          </div>
        </div>

        {/* Right: Dated Life Events */}
        <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#6E1414]">
              {tr(lang, 'जीवन की मुख्य घटनाएं (Life Events)', 'Dated Life Events for Verification')}
            </span>
            <button
              type="button"
              onClick={addEvent}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#8B1E1E] hover:bg-[#6E1414] text-white text-[10.5px] font-bold"
            >
              <Plus className="w-3 h-3" />
              <span>{tr(lang, 'घटना जोड़ें', 'Add Event')}</span>
            </button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center gap-2 bg-white border border-[#D8C8A8] rounded-xl p-2"
              >
                <select
                  value={ev.category}
                  onChange={(e) =>
                    updateEvent(ev.id, { category: e.target.value as BtrEventCategory })
                  }
                  className="flex-1 min-w-0 h-8 bg-[#FAF6EE] border border-[#D8C8A8] rounded-lg px-2 text-xs font-semibold text-[#2D241E]"
                >
                  {EVENT_CATS.map((c) => (
                    <option key={c} value={c}>
                      {getBtrCategoryLabel(c, lang)}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={ev.dateStr}
                  onChange={(e) => updateEvent(ev.id, { dateStr: e.target.value })}
                  className="w-34 h-8 bg-[#FAF6EE] border border-[#D8C8A8] rounded-lg px-2 text-xs text-[#2D241E]"
                />
                {events.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEvent(ev.id)}
                    className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50"
                    title={tr(lang, 'हटाएं', 'Remove')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Best Recommended Rectified Time Card */}
      <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4 space-y-3 text-emerald-950">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tr(lang, 'सर्वश्रेष्ठ संशोधित जन्म समय', 'Best Rectified Birth Time')}</span>
            </span>
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[#6E1414]">
                {result.bestCandidate.timeStr}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/85 border border-emerald-300 text-xs font-bold text-emerald-900">
                {result.bestCandidate.totalScore}% {tr(lang, 'मिलान', 'Match')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleApply(activeCandidate.timeStr)}
            className="inline-flex items-center gap-1.5 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white px-4 py-2 rounded-xl text-xs font-bold border border-[#D4AF37]/60 shadow-sm cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#F5D076]" />
            <span>
              {tr(
                lang,
                `चयनित समय (${activeCandidate.timeStr}) कुंडली में लागू करें`,
                `Apply Selected Time (${activeCandidate.timeStr}) to Kundli`
              )}
            </span>
          </button>
        </div>

        {appliedFlash && (
          <div className="px-3 py-1.5 rounded-xl bg-white border border-emerald-400 text-emerald-900 text-xs font-bold">
            ✓{' '}
            {tr(
              lang,
              `संशोधित जन्म समय ${appliedFlash} सफलतापूर्वक आपकी मुख्य कुंडली में लागू हो गया है!`,
              `Rectified birth time ${appliedFlash} applied to your main Kundli!`
            )}
          </div>
        )}

        <p className="text-xs leading-relaxed">
          {tr(lang, result.bestCandidate.summaryHi, result.bestCandidate.summaryEn)}
        </p>
      </div>

      {/* Ascendant / Navamsha / Dasamsha Boundary Shifts */}
      {result.transitions.length > 0 && (
        <div className="bg-[#FAF6EE] border border-[#D4AF37]/55 rounded-2xl p-3.5 space-y-2">
          <h4 className="text-xs sm:text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
            <GitBranch className="w-4 h-4 text-[#8B1E1E]" />
            <span>
              {tr(
                lang,
                'इस समय-सीमा में लग्न, नवमांश (D9) व दशमांश (D10) परिवर्तन बिंदु',
                'Ascendant Transitions (D1, D9 Navamsha & D10 Dasamsha) Inside Window'
              )}
            </span>
          </h4>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {result.transitions.map((t, idx) => (
              <div
                key={idx}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#D8C8A8] flex items-center gap-1.5"
              >
                <span className="font-mono font-bold text-[#8B1E1E]">{t.timeStr}</span>
                <span className="font-bold uppercase text-[#6E1414]">{t.kind}</span>
                <span>
                  {S.sign(t.fromSign, lang)} → <strong>{S.sign(t.toSign, lang)}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ranked Candidates + Chart Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Candidate List */}
        <div className="lg:col-span-7 space-y-2">
          <h4 className="text-xs sm:text-sm font-bold text-[#6E1414]">
            {tr(lang, 'शीर्ष संभावित जन्म समय (रैंकिंग)', 'Top Rectified Time Candidates')}
          </h4>
          {result.topCandidates.map((cand) => {
            const isSel = cand.timeStr === activeCandidate.timeStr;
            return (
              <button
                key={cand.timeStr}
                type="button"
                onClick={() => setSelectedCandidateTime(cand.timeStr)}
                className={`w-full text-left rounded-xl border p-3 transition-all space-y-1.5 ${
                  isSel
                    ? 'bg-[#FAF6EE] border-2 border-[#8B1E1E] shadow-xs'
                    : 'bg-white border-[#D8C8A8] hover:bg-[#FAF6EE]/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold font-mono text-[#8B1E1E]">
                      {cand.timeStr}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10.5px] font-bold">
                      {cand.totalScore}%
                    </span>
                    {cand.pranapadaVerified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" />
                        {tr(lang, 'प्राणपद शुद्ध', 'Pranapada OK')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-[#6E1414]">
                    D1: {S.sign(cand.d1Sign, lang)} · D9: {S.sign(cand.d9Sign, lang)} · D10:{' '}
                    {S.sign(cand.d10Sign, lang)}
                  </div>
                </div>

                {cand.evidences.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {cand.evidences.map((ev) => (
                      <span
                        key={ev.eventId}
                        className="text-[10.5px] px-2 py-0.5 rounded bg-[#FAF6EE] border border-[#E5D8BF] text-[#3B1818]"
                      >
                        {getBtrCategoryLabel(ev.category, lang)}:{' '}
                        <strong>{tr(lang, ev.reasonHi, ev.reasonEn)}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Candidate Chart Preview */}
        <div className="lg:col-span-5 bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-2xl p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[#6E1414]">
              {tr(lang, 'चयनित समय कुंडली पूर्वावलोकन:', 'Preview Chart:')}{' '}
              <span className="font-mono text-[#8B1E1E]">{activeCandidate.timeStr}</span>
            </h4>
            <span className="text-[10.5px] font-semibold text-[#5C4B3B]">
              Sub: {S.planet(activeCandidate.lagnaSubLord, lang)}
            </span>
          </div>

          <div className="max-w-[300px] mx-auto">
            {chartStyle === 'north' ? (
              <NorthChart view={previewView} lang={lang} />
            ) : chartStyle === 'east' ? (
              <EastChart view={previewView} lang={lang} />
            ) : (
              <SouthChart view={previewView} lang={lang} />
            )}
          </div>

          <button
            type="button"
            onClick={() => handleApply(activeCandidate.timeStr)}
            className="w-full py-2 rounded-xl bg-[#8B1E1E] hover:bg-[#6E1414] text-white text-xs font-bold transition-colors"
          >
            {tr(
              lang,
              `${activeCandidate.timeStr} समय को मुख्य कुंडली में सेट करें`,
              `Set ${activeCandidate.timeStr} as Main Birth Time`
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
