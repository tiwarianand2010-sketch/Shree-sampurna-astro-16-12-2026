import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AyanamsaType,
  BirthDetails,
  ChartStyle,
  NodeType,
  Place,
  Planet,
} from '../astro/models';
import { computeVivahMilan } from '../astro/vivah_milan';
import { lagnaView } from '../astro/varga';
import { kPlaces } from '../astro/places';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { SavedKundliRecord } from '../types/account';
import { NorthChart } from './NorthChart';
import { SouthChart } from './SouthChart';
import { EastChart } from './EastChart';
import { PlaceCoordinatesPicker } from './PlaceCoordinatesPicker';

interface VivahMilanSectionProps {
  lang: Lang;
  currentDetails: BirthDetails;
  ayanamsaType: AyanamsaType;
  nodeType: NodeType;
  chartStyle: ChartStyle;
  savedRecords?: SavedKundliRecord[];
}

interface PartnerDraft {
  name: string;
  dateStr: string;
  timeStr: string;
  place: Place;
  placeQuery: string;
  dropdownOpen: boolean;
}

function toDateStr(d: Date, wall?: BirthDetails['wallTime']): string {
  if (wall) {
    return `${String(wall.year).padStart(4, '0')}-${String(wall.month).padStart(2, '0')}-${String(
      wall.day
    ).padStart(2, '0')}`;
  }
  return d.toISOString().slice(0, 10);
}

function toTimeStr(d: Date, wall?: BirthDetails['wallTime']): string {
  if (wall) {
    return `${String(wall.hours).padStart(2, '0')}:${String(wall.minutes).padStart(2, '0')}`;
  }
  return d.toISOString().slice(11, 16);
}

function draftToBirthDetails(
  draft: PartnerDraft,
  fallbackName: string,
  ayanamsaType: AyanamsaType,
  nodeType: NodeType
): BirthDetails {
  const [yRaw, mRaw, dRaw] = draft.dateStr.split('-').map(Number);
  const [hRaw, minRaw] = draft.timeStr.split(':').map(Number);
  const year = Number.isFinite(yRaw) && yRaw >= 1800 && yRaw <= 2100 ? yRaw : 1995;
  const month = Number.isFinite(mRaw) && mRaw >= 1 && mRaw <= 12 ? mRaw : 1;
  const day = Number.isFinite(dRaw) && dRaw >= 1 && dRaw <= 31 ? dRaw : 1;
  const hours = Number.isFinite(hRaw) && hRaw >= 0 && hRaw <= 23 ? hRaw : 6;
  const minutes = Number.isFinite(minRaw) && minRaw >= 0 && minRaw <= 59 ? minRaw : 30;

  return {
    name: draft.name.trim() || fallbackName,
    dateTime: new Date(Date.UTC(year, month - 1, day, hours, minutes)),
    place: draft.place,
    wallTime: { year, month, day, hours, minutes },
    ayanamsaType,
    nodeType,
  };
}

export const VivahMilanSection: React.FC<VivahMilanSectionProps> = ({
  lang,
  currentDetails,
  ayanamsaType,
  nodeType,
  chartStyle,
  savedRecords = [],
}) => {
  const defaultPlace = currentDetails.place || kPlaces[0];

  const [groom, setGroom] = useState<PartnerDraft>(() => ({
    name: currentDetails.name || tr(lang, 'वर (Groom)', 'Groom'),
    dateStr: toDateStr(currentDetails.dateTime, currentDetails.wallTime),
    timeStr: toTimeStr(currentDetails.dateTime, currentDetails.wallTime),
    place: defaultPlace,
    placeQuery: (defaultPlace as any)[lang] ?? defaultPlace.en,
    dropdownOpen: false,
  }));

  const [bride, setBride] = useState<PartnerDraft>(() => ({
    name: tr(lang, 'वधू (Bride)', 'Bride'),
    dateStr: '1997-05-14',
    timeStr: '09:45',
    place: defaultPlace,
    placeQuery: (defaultPlace as any)[lang] ?? defaultPlace.en,
    dropdownOpen: false,
  }));

  const applyCurrentTo = (who: 'bride' | 'groom') => {
    const next: PartnerDraft = {
      name: currentDetails.name || (who === 'bride' ? tr(lang, 'वधू (Bride)', 'Bride') : tr(lang, 'वर (Groom)', 'Groom')),
      dateStr: toDateStr(currentDetails.dateTime, currentDetails.wallTime),
      timeStr: toTimeStr(currentDetails.dateTime, currentDetails.wallTime),
      place: currentDetails.place,
      placeQuery: (currentDetails.place as any)[lang] ?? currentDetails.place.en,
      dropdownOpen: false,
    };
    if (who === 'bride') setBride(next);
    else setGroom(next);
  };

  const applySavedTo = (who: 'bride' | 'groom', recId: string) => {
    const rec = savedRecords.find((r) => r.id === recId);
    if (!rec) return;
    const matchedPlace = rec.place;

    const next: PartnerDraft = {
      name: rec.name,
      dateStr: rec.dob,
      timeStr: rec.tob,
      place: matchedPlace,
      placeQuery: (matchedPlace as any)[lang] ?? matchedPlace.en,
      dropdownOpen: false,
    };
    if (who === 'bride') setBride(next);
    else setGroom(next);
  };

  const brideDetails = useMemo(
    () => draftToBirthDetails(bride, tr(lang, 'वधू', 'Bride'), ayanamsaType, nodeType),
    [bride, lang, ayanamsaType, nodeType]
  );

  const groomDetails = useMemo(
    () => draftToBirthDetails(groom, tr(lang, 'वर', 'Groom'), ayanamsaType, nodeType),
    [groom, lang, ayanamsaType, nodeType]
  );

  const result = useMemo(
    () => computeVivahMilan(brideDetails, groomDetails),
    [brideDetails, groomDetails]
  );

  const brideView = useMemo(() => lagnaView(result.brideChart), [result.brideChart]);
  const groomView = useMemo(() => lagnaView(result.groomChart), [result.groomChart]);

  const scorePct = Math.round((result.totalPoints / 36) * 100);

  const verdictTheme =
    result.verdictLevel === 'uttam'
      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
      : result.verdictLevel === 'shreshtha'
      ? 'bg-amber-50 border-amber-400 text-amber-950'
      : result.verdictLevel === 'madhyam'
      ? 'bg-orange-50 border-orange-300 text-orange-950'
      : 'bg-rose-50 border-rose-300 text-rose-950';

  const renderPartnerForm = (
    who: 'groom' | 'bride',
    draft: PartnerDraft,
    setDraft: React.Dispatch<React.SetStateAction<PartnerDraft>>
  ) => {
    const isBride = who === 'bride';
    const title = isBride
      ? tr(lang, 'वधू जन्म विवरण (Bride)', 'Bride Birth Details')
      : tr(lang, 'वर जन्म विवरण (Groom)', 'Groom Birth Details');

    return (
      <div className="bg-[#FAF6EE] border border-[#D4AF37]/70 rounded-xl p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/35 pb-2">
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#8B1E1E]" />
            <h4 className="text-xs sm:text-sm font-bold text-[#6E1414]">{title}</h4>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyCurrentTo(who)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-[#F3E9D2] border border-[#D4AF37]/70 text-[10px] font-bold text-[#6E1414] whitespace-nowrap"
            >
              <UserCheck className="w-3 h-3 text-[#8B1E1E]" />
              <span>{tr(lang, 'वर्तमान कुंडली भरें', 'Use Current')}</span>
            </button>
            {savedRecords.length > 0 && (
              <select
                aria-label={tr(lang, 'सहेजी कुंडली चुनें', 'Pick Saved Kundli')}
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) applySavedTo(who, e.target.value);
                  e.target.value = '';
                }}
                className="h-6 bg-white border border-[#D4AF37]/70 rounded-lg px-1.5 text-[10px] font-semibold text-[#6E1414] max-w-[125px]"
              >
                <option value="">{tr(lang, 'सहेजी कुंडली...', 'Saved...')}</option>
                {savedRecords.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div>
            <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
              {S.t('name', lang)}
            </label>
            <input
              type="text"
              value={draft.name}
              onFocus={() => {
                if (draft.name) setDraft((prev) => ({ ...prev, name: '' }));
              }}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2.5 text-xs text-[#2D241E] font-medium focus:outline-none focus:border-[#8B1E1E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
                {S.t('dob', lang)}
              </label>
              <input
                type="date"
                value={draft.dateStr}
                onChange={(e) => setDraft((prev) => ({ ...prev, dateStr: e.target.value }))}
                className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs text-[#2D241E] focus:outline-none focus:border-[#8B1E1E]"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-semibold text-[#6E1414] mb-0.5">
                {S.t('tob', lang)}
              </label>
              <input
                type="time"
                value={draft.timeStr}
                onChange={(e) => setDraft((prev) => ({ ...prev, timeStr: e.target.value }))}
                className="w-full h-9 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs text-[#2D241E] focus:outline-none focus:border-[#8B1E1E]"
              />
            </div>
          </div>

          <PlaceCoordinatesPicker
            lang={lang}
            selectedPlace={draft.place}
            onSelectPlace={(p) =>
              setDraft((prev) => ({
                ...prev,
                place: p,
                placeQuery: `${(p as any)[lang] ?? p.en}, ${p.country}`,
                dropdownOpen: false,
              }))
            }
            compact
            label={S.t('pob', lang)}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#FFFDF9] rounded-2xl border-[1.5px] border-[#D4AF37] p-3.5 sm:p-5 shadow-xs space-y-5 text-[#2D241E]">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/45 pb-3">
        <div className="flex items-center gap-2">
          <HeartHandshake className="w-5 h-5 text-[#8B1E1E]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold font-serif-title text-[#6E1414]">
              {tr(
                lang,
                'विवाह मिलान — 36 अष्टकूट गुण, दोष अपवाद एवं मांगलिक तुलना',
                'Vivah Milan — 36 Ashtakoot Guna, Dosha Exceptions & Manglik Match'
              )}
            </h3>
            <p className="text-xs text-[#5C4B3B]">
              {tr(
                lang,
                'नाड़ी व भकूट दोष परिहार नियम तथा लग्न, चंद्र और शुक्र से मांगलिक विचार सहित',
                'Includes Nadi & Bhakoot cancellation (Parihara) checks and 3-reference Manglik comparison'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Dual Birth Input Forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {renderPartnerForm('groom', groom, setGroom)}
        {renderPartnerForm('bride', bride, setBride)}
      </div>

      {/* 36 Guna Score Gauge & Overall Verdict */}
      <div className={`rounded-2xl border-2 p-4 space-y-3 ${verdictTheme}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block">
              {tr(lang, 'अष्टकूट कुल गुणांक', 'Ashtakoot Total Compatibility')}
            </span>
            <h4 className="text-base sm:text-lg font-bold mt-0.5">
              {tr(lang, result.verdictTitleHi, result.verdictTitleEn)}
            </h4>
          </div>
          <div className="flex items-baseline gap-1 bg-white/85 px-3.5 py-2 rounded-xl border border-black/10 shadow-2xs">
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[#8B1E1E] tabular-nums">
              {result.totalPoints}
            </span>
            <span className="text-xs font-bold text-[#5C4B3B]">/ 36</span>
            <span className="ml-1.5 text-[11px] font-bold text-[#6E1414]">({scorePct}%)</span>
          </div>
        </div>

        <div className="w-full h-3 rounded-full bg-white/80 border border-black/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500 bg-[linear-gradient(90deg,#8B1E1E,#D4AF37,#15803D)]"
            style={{ width: `${Math.min(100, Math.max(4, scorePct))}%` }}
          />
        </div>

        <p className="text-xs sm:text-sm leading-relaxed">
          {tr(lang, result.verdictDescHi, result.verdictDescEn)}
        </p>

        {/* Partner Rashi & Nakshatra Quick Line */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
          <div className="bg-white/75 rounded-lg px-3 py-2 border border-black/10">
            <strong className="text-[#6E1414]">{groomDetails.name}:</strong>{' '}
            {S.sign(result.groomChart.planets[Planet.moon].sign, lang)} ·{' '}
            {S.nakshatra(result.groomChart.planets[Planet.moon].nakshatra, lang)} (
            {tr(
              lang,
              `चरण ${result.groomChart.planets[Planet.moon].pada}`,
              `P${result.groomChart.planets[Planet.moon].pada}`
            )}
            )
          </div>
          <div className="bg-white/75 rounded-lg px-3 py-2 border border-black/10">
            <strong className="text-[#6E1414]">{brideDetails.name}:</strong>{' '}
            {S.sign(result.brideChart.planets[Planet.moon].sign, lang)} ·{' '}
            {S.nakshatra(result.brideChart.planets[Planet.moon].nakshatra, lang)} (
            {tr(
              lang,
              `चरण ${result.brideChart.planets[Planet.moon].pada}`,
              `P${result.brideChart.planets[Planet.moon].pada}`
            )}
            )
          </div>
        </div>
      </div>

      {/* All 8 Ashtakoot Gunas Table */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-[#6E1414] flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          <span>{tr(lang, 'अष्टकूट (8 कूट / 36 गुण) विस्तृत तालिका', 'Ashtakoot (8 Kootas / 36 Gunas) Breakdown')}</span>
        </h4>
        <div className="overflow-x-auto rounded-xl border border-[#D4AF37]/50">
          <table className="w-full text-left text-xs border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="p-2.5 whitespace-nowrap">{tr(lang, 'कूट', 'Koota')}</th>
                <th className="p-2.5 whitespace-nowrap">{tr(lang, 'वर पक्ष', 'Groom')}</th>
                <th className="p-2.5 whitespace-nowrap">{tr(lang, 'वधू पक्ष', 'Bride')}</th>
                <th className="p-2.5 text-center whitespace-nowrap">{tr(lang, 'प्राप्तांक / कुल', 'Score')}</th>
                <th className="p-2.5 whitespace-nowrap">{tr(lang, 'स्थिति', 'Status')}</th>
                <th className="p-2.5">{tr(lang, 'विवेचन', 'Note')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/25 bg-white">
              {result.kootas.map((k) => {
                const badgeCls =
                  k.status === 'good'
                    ? 'bg-emerald-100 text-emerald-800'
                    : k.status === 'cancelled'
                    ? 'bg-sky-100 text-sky-900'
                    : k.status === 'moderate'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800';
                const statusLabel =
                  k.status === 'good'
                    ? tr(lang, 'शुभ', 'Good')
                    : k.status === 'cancelled'
                    ? tr(lang, 'अपवाद / परिहार', 'Cancelled')
                    : k.status === 'moderate'
                    ? tr(lang, 'मध्यम', 'Moderate')
                    : tr(lang, 'दोष', 'Dosha');
                return (
                  <tr key={k.id} className="hover:bg-[#FAF6EE]/70">
                    <td className="p-2.5 font-bold text-[#6E1414] whitespace-nowrap">
                      {tr(lang, k.nameHi, k.nameEn)}
                    </td>
                    <td className="p-2.5 font-medium whitespace-nowrap">
                      {tr(lang, k.groomAttrHi, k.groomAttrEn)}
                    </td>
                    <td className="p-2.5 font-medium whitespace-nowrap">
                      {tr(lang, k.brideAttrHi, k.brideAttrEn)}
                    </td>
                    <td className="p-2.5 text-center font-mono font-bold text-[#8B1E1E] tabular-nums whitespace-nowrap">
                      {k.points} / {k.maxPoints}
                    </td>
                    <td className="p-2.5 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded font-bold text-[10.5px] ${badgeCls}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="p-2.5 text-[11px] text-[#4A3B32] leading-snug">
                      {tr(lang, k.noteHi, k.noteEn)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explicit Nadi & Bhakoot Dosha Exception / Cancellation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {[result.nadiException, result.bhakootException].map((ex, i) => {
          const isClear = !ex.present || ex.cancelled;
          return (
            <div
              key={i}
              className={`rounded-xl border p-3.5 space-y-1.5 ${
                isClear
                  ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                  : 'bg-rose-50/80 border-rose-300 text-rose-950'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm">
                  {isClear ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{tr(lang, ex.doshaNameHi, ex.doshaNameEn)}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    !ex.present
                      ? 'bg-emerald-200/80 text-emerald-900'
                      : ex.cancelled
                      ? 'bg-sky-100 text-sky-900'
                      : 'bg-rose-200 text-rose-950'
                  }`}
                >
                  {!ex.present
                    ? tr(lang, 'दोष मुक्त', 'Absent')
                    : ex.cancelled
                    ? tr(lang, 'अपवाद द्वारा निरस्त', 'Cancelled')
                    : tr(lang, 'दोष प्रभावी', 'Active')}
                </span>
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                {tr(lang, ex.reasonHi, ex.reasonEn)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Manglik / Kuja Dosha Comparison */}
      <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/35 pb-2">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-[#8B1E1E]" />
            <h4 className="text-sm font-bold text-[#6E1414]">
              {tr(lang, 'मांगलिक / कुज दोष तुलना (लग्न, चंद्र व शुक्र से)', 'Manglik / Mangal Dosha Comparison')}
            </h4>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
              result.manglikCompatibility.compatible
                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                : 'bg-rose-100 text-rose-900 border-rose-300'
            }`}
          >
            {tr(lang, result.manglikCompatibility.titleHi, result.manglikCompatibility.titleEn)}
          </span>
        </div>

        <p className="text-xs text-[#3B1818] leading-relaxed">
          {tr(lang, result.manglikCompatibility.descHi, result.manglikCompatibility.descEn)}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {[
            { label: groomDetails.name, profile: result.groomManglik },
            { label: brideDetails.name, profile: result.brideManglik },
          ].map((item, idx) => {
            const triggeredList = item.profile.triggeredFromHi.map((hiTxt, j) =>
              tr(lang, hiTxt, item.profile.triggeredFromEn[j] ?? hiTxt)
            );
            const exceptionList = item.profile.ownExceptionsHi.map((hiTxt, j) =>
              tr(lang, hiTxt, item.profile.ownExceptionsEn[j] ?? hiTxt)
            );
            return (
              <div key={idx} className="bg-white border border-[#D4AF37]/40 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#6E1414]">{item.label}</strong>
                  <span
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold ${
                      item.profile.severity === 'none'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.profile.severity === 'anshik'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-rose-100 text-rose-900'
                    }`}
                  >
                    {item.profile.severity === 'none'
                      ? tr(lang, 'अमांगलिक (दोष नहीं)', 'Non-Manglik')
                      : item.profile.severity === 'anshik'
                      ? tr(lang, 'आंशिक मांगलिक', 'Anshik Manglik')
                      : tr(lang, 'पूर्ण मांगलिक', 'Strong Manglik')}
                  </span>
                </div>
                <div className="text-[11px] text-[#5C4B3B] font-mono">
                  {tr(
                    lang,
                    `मंगल स्थिति: लग्न से ${item.profile.lagnaHouse}वां · चंद्र से ${item.profile.moonHouse}वां · शुक्र से ${item.profile.venusHouse}वां`,
                    `Mars House: Lagna H${item.profile.lagnaHouse} · Moon H${item.profile.moonHouse} · Venus H${item.profile.venusHouse}`
                  )}
                </div>
                {triggeredList.length > 0 && (
                  <p className="text-[11px] text-[#8B1E1E]">
                    <strong>{tr(lang, 'प्रभावी संदर्भ:', 'Triggered:')}</strong>{' '}
                    {triggeredList.join(', ')}
                  </p>
                )}
                {exceptionList.length > 0 && (
                  <p className="text-[11px] text-emerald-800">
                    <strong>{tr(lang, 'कुंडली परिहार:', 'Self Exceptions:')}</strong>{' '}
                    {exceptionList.join(' · ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Side-by-Side Bride & Groom Lagna Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {[
          { title: `${groomDetails.name} — ${S.t('chart_lagna', lang)}`, view: groomView },
          { title: `${brideDetails.name} — ${S.t('chart_lagna', lang)}`, view: brideView },
        ].map((c, idx) => (
          <div
            key={idx}
            className="bg-[#FAF6EE]/70 border border-[#D4AF37]/50 rounded-xl p-3 flex flex-col items-center space-y-2"
          >
            <h5 className="text-xs font-bold text-[#6E1414]">{c.title}</h5>
            {chartStyle === 'north' ? (
              <NorthChart view={c.view} lang={lang} compact />
            ) : chartStyle === 'south' ? (
              <SouthChart view={c.view} lang={lang} compact />
            ) : (
              <EastChart view={c.view} lang={lang} compact />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
