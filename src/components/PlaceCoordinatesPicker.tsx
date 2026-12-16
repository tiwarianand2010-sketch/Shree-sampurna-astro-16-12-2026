import React, { useMemo, useState } from 'react';
import { Crosshair, Globe, Loader2, MapPin, Search, SlidersHorizontal, X } from 'lucide-react';
import { Place } from '../astro/models';
import {
  createCustomPlace,
  findNearestPlace,
  formatCoords,
  searchPlaces,
} from '../astro/places';
import { getBrowserTimeZone, utcOffsetHours } from '../astro/timezone';
import { Lang, S } from '../astro/strings';
import { tr, trKey } from '../astro/i18n_ui';

interface PlaceCoordinatesPickerProps {
  lang: Lang;
  selectedPlace: Place;
  onSelectPlace: (place: Place) => void;
  compact?: boolean;
  label?: string;
}

export const PlaceCoordinatesPicker: React.FC<PlaceCoordinatesPickerProps> = ({
  lang,
  selectedPlace,
  onSelectPlace,
  compact = false,
  label,
}) => {
  const [query, setQuery] = useState<string>(
    `${(selectedPlace as any)[lang] ?? selectedPlace.en}, ${selectedPlace.country}`
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [isGpsLoading, setIsGpsLoading] = useState<boolean>(false);
  const [gpsFeedback, setGpsFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [showManual, setShowManual] = useState<boolean>(false);

  const [manualName, setManualName] = useState<string>(selectedPlace.en);
  const [manualLat, setManualLat] = useState<string>(selectedPlace.lat.toFixed(4));
  const [manualLon, setManualLon] = useState<string>(selectedPlace.lon.toFixed(4));
  const [manualTz, setManualTz] = useState<string>(selectedPlace.tz);
  const manualBackupRef = React.useRef<{ name: string; lat: string; lon: string; tz: string }>({
    name: selectedPlace.en,
    lat: selectedPlace.lat.toFixed(4),
    lon: selectedPlace.lon.toFixed(4),
    tz: selectedPlace.tz,
  });

  // Keep input text synced when parent switches profile/place externally
  React.useEffect(() => {
    setQuery(`${(selectedPlace as any)[lang] ?? selectedPlace.en}, ${selectedPlace.country}`);
    setManualName((selectedPlace as any)[lang] ?? selectedPlace.en);
    setManualLat(selectedPlace.lat.toFixed(4));
    setManualLon(selectedPlace.lon.toFixed(4));
    setManualTz(selectedPlace.tz);
  }, [selectedPlace, lang]);

  const formattedSelectedLabel = `${(selectedPlace as any)[lang] ?? selectedPlace.en}, ${selectedPlace.country}`;

  const suggestions = useMemo(() => searchPlaces(query, lang), [query, lang]);

  const currentOffset = useMemo(
    () => utcOffsetHours(selectedPlace, new Date()),
    [selectedPlace]
  );

  const choosePlace = (p: Place) => {
    onSelectPlace(p);
    setQuery(`${(p as any)[lang] ?? p.en}, ${p.country}`);
    setIsDropdownOpen(false);
    setGpsFeedback(null);
  };

  const handleUseGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsFeedback({
        kind: 'err',
        text: tr(
          lang,
          'इस डिवाइस पर GPS लोकेशन उपलब्ध नहीं है। कृपया मैनुअल अक्षांश-देशांतर दर्ज करें।',
          'GPS geolocation is unavailable here. Please enter Manual Lat/Lon.'
        ),
      });
      setShowManual(true);
      return;
    }

    setIsGpsLoading(true);
    setGpsFeedback(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const nearest = findNearestPlace(lat, lon);
        const browserTz = getBrowserTimeZone();
        const custom = createCustomPlace({
          name: `${(nearest as any)[lang] ?? nearest.en} (GPS)`,
          lat,
          lon,
          tz: browserTz || nearest.tz,
        });
        custom.country = nearest.country;
        onSelectPlace(custom);
        setQuery(`${custom.en} · ${formatCoords(lat, lon)}`);
        setIsDropdownOpen(false);
        setIsGpsLoading(false);
        setGpsFeedback({
          kind: 'ok',
          text: tr(
            lang,
            `GPS लोकेशन मिल गई: ${formatCoords(lat, lon)}`,
            `GPS located: ${formatCoords(lat, lon)}`
          ),
        });
      },
      (err) => {
        setIsGpsLoading(false);
        const denied = err?.code === 1;
        setGpsFeedback({
          kind: 'err',
          text: denied
            ? tr(
                lang,
                'GPS अनुमति नहीं मिली। ब्राउज़र लोकेशन चालू करें या मैनुअल अक्षांश-देशांतर भरें।',
                'Location permission denied. Enable GPS or use Manual Lat/Lon.'
              )
            : tr(
                lang,
                'GPS सिग्नल नहीं मिला। कृपया मैनुअल अक्षांश-देशांतर का उपयोग करें।',
                'Unable to detect GPS location. Use Manual Lat/Lon.'
              ),
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleApplyManual = (e?: React.FormEvent) => {
    e?.preventDefault();
    const latNum = parseFloat(manualLat);
    const lonNum = parseFloat(manualLon);
    if (!Number.isFinite(latNum) || latNum < -89.9 || latNum > 89.9) {
      setGpsFeedback({
        kind: 'err',
        text: tr(
          lang,
          'अक्षांश -89.9 से +89.9 के बीच होना चाहिए।',
          'Latitude must be between -89.9 and +89.9.'
        ),
      });
      return;
    }
    if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
      setGpsFeedback({
        kind: 'err',
        text: tr(
          lang,
          'देशांतर -180 से +180 के बीच होना चाहिए।',
          'Longitude must be between -180 and +180.'
        ),
      });
      return;
    }

    const custom = createCustomPlace({
      name: manualName.trim() || undefined,
      lat: latNum,
      lon: lonNum,
      tz: manualTz.trim() || undefined,
    });
    onSelectPlace(custom);
    setShowManual(false);
    setGpsFeedback({
      kind: 'ok',
      text: tr(
        lang,
        `कस्टम स्थान लागू: ${formatCoords(latNum, lonNum)}`,
        `Custom location applied: ${formatCoords(latNum, lonNum)}`
      ),
    });
  };

  return (
    <div className="space-y-1.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[11px] font-semibold text-[#6E1414] leading-tight truncate">
          {label || S.t('search_place', lang)}
        </label>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isGpsLoading}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-bold transition-colors disabled:opacity-60"
            title={trKey(lang, 'use_gps')}
          >
            {isGpsLoading ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Crosshair className="w-3 h-3" />
            )}
            <span>{compact ? 'GPS' : tr(lang, 'GPS लोकेशन', 'GPS')}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowManual((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold transition-colors ${
              showManual
                ? 'bg-[#8B1E1E] text-white border-[#8B1E1E]'
                : 'bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border-[#D4AF37]'
            }`}
            title={trKey(lang, 'manual_coords')}
          >
            <SlidersHorizontal className="w-2.5 h-2.5" />
            <span>{compact ? 'Lat/Lon' : tr(lang, 'अक्षांश/देशांतर', 'Lat/Lon')}</span>
          </button>
        </div>
      </div>

      {/* Autocomplete Global & District Search */}
      <div className="relative min-w-0">
        <div className="relative">
          <input
            type="text"
            inputMode="search"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsDropdownOpen(true);
            }}
            onFocus={() => {
              setQuery('');
              setIsDropdownOpen(true);
            }}
            onBlur={() => {
              setTimeout(() => {
                setIsDropdownOpen(false);
                setQuery((prev) => (prev.trim() === '' ? formattedSelectedLabel : prev));
              }, 180);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && suggestions.length > 0) {
                e.preventDefault();
                choosePlace(suggestions[0]);
              }
            }}
            placeholder={tr(
              lang,
              'शहर, जिला या देश खोजें (उदा. Delhi, Dubai, London, New York)',
              'Search city, district or country (e.g. Delhi, Dubai, London, NY)'
            )}
            className={`w-full ${
              compact ? 'h-9 text-xs' : 'h-[clamp(37px,5.5vh,42px)] text-[13px] sm:text-sm'
            } box-border bg-[#FAF6EE] border border-[#D8C8A8] rounded-[10px] pl-8 pr-8 text-[#3B1818] font-medium placeholder:text-gray-400 placeholder:font-normal focus:outline-none focus:border-[#8B1E1E] focus:ring-2 focus:ring-[#8B1E1E]/15 transition-all`}
          />
          <Search className="w-3.5 h-3.5 text-[#B68D2C] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          {query && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                setQuery('');
                setIsDropdownOpen(true);
              }}
              aria-label={tr(lang, 'साफ़ करें', 'Clear')}
              className="w-6 h-6 rounded-full hover:bg-[#EFE6D5] text-[#6B5B4E] flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isDropdownOpen && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-[#FFFDF9] border border-[#D4AF37] rounded-[10px] shadow-xl z-50 max-h-48 overflow-y-auto">
            {suggestions.length === 0 ? (
              <div className="px-3 py-2.5 text-xs text-[#6B5B4E] flex items-center justify-between gap-2">
                <span>
                  {tr(lang, 'सूची में नहीं मिला? मैनुअल Lat/Lon उपयोग करें', 'Not listed? Use Manual Lat/Lon')}
                </span>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setIsDropdownOpen(false);
                    setShowManual(true);
                  }}
                  className="text-[#8B1E1E] font-bold underline shrink-0"
                >
                  Lat/Lon
                </button>
              </div>
            ) : (
              suggestions.map((p, idx) => (
                <button
                  key={`${p.en}-${p.lat}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choosePlace(p);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-[#FAF6EE] text-xs border-b border-[#EFE6D5] last:border-b-0 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-[#3B1818] block truncate">
                      {(p as any)[lang] ?? p.en}
                    </span>
                    <span className="text-[10px] text-[#6B5B4E] flex items-center gap-1">
                      <Globe className="w-2.5 h-2.5" />
                      {p.country} · {p.tz}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#6B5B4E] font-mono shrink-0">
                    {formatCoords(p.lat, p.lon)}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected Coordinates + Offset Pill */}
      {!compact && (
        <div className="bg-[#FAF6EE] border border-[#E5D8BF] rounded-[10px] px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 text-[#4A3B32]">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#8B1E1E] shrink-0" />
            <span className="font-semibold truncate">
              {(selectedPlace as any)[lang] ?? selectedPlace.en} •{' '}
              {formatCoords(selectedPlace.lat, selectedPlace.lon)}
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#6E1414] shrink-0">
            UTC{currentOffset >= 0 ? `+${currentOffset}` : currentOffset}
          </span>
        </div>
      )}

      {/* Feedback Banner */}
      {gpsFeedback && (
        <div
          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-medium border flex items-center justify-between gap-2 ${
            gpsFeedback.kind === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span>{gpsFeedback.text}</span>
          <button
            type="button"
            onClick={() => setGpsFeedback(null)}
            className="shrink-0 opacity-70 hover:opacity-100"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Manual Lat/Lon Entry Drawer */}
      {showManual && (
        <div className="bg-[#FAF6EE] border border-[#D4AF37] rounded-xl p-2.5 space-y-2 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#6E1414]">
              {trKey(lang, 'manual_coords')}
            </span>
            <button
              type="button"
              onClick={() => setShowManual(false)}
              className="text-[#6B5B4E] hover:text-[#6E1414]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-[#6E1414] mb-0.5">
                {trKey(lang, 'place_label')}
              </label>
              <input
                type="text"
                value={manualName}
                onFocus={() => {
                  if (manualName) {
                    manualBackupRef.current.name = manualName;
                    setManualName('');
                  }
                }}
                onBlur={() => {
                  if (!manualName.trim()) setManualName(manualBackupRef.current.name);
                }}
                onChange={(e) => setManualName(e.target.value)}
                placeholder={tr(lang, 'गाँव या शहर', 'Village / City')}
                className="w-full h-8 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs text-[#3B1818]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#6E1414] mb-0.5">
                IANA Timezone
              </label>
              <input
                type="text"
                value={manualTz}
                onFocus={() => {
                  if (manualTz) {
                    manualBackupRef.current.tz = manualTz;
                    setManualTz('');
                  }
                }}
                onBlur={() => {
                  if (!manualTz.trim()) setManualTz(manualBackupRef.current.tz);
                }}
                onChange={(e) => setManualTz(e.target.value)}
                placeholder="Asia/Kolkata, America/New_York"
                className="w-full h-8 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs font-mono text-[#3B1818]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#6E1414] mb-0.5">
                {trKey(lang, 'latitude')} (-90..90)
              </label>
              <input
                type="number"
                step="0.0001"
                value={manualLat}
                onFocus={() => {
                  if (manualLat) {
                    manualBackupRef.current.lat = manualLat;
                    setManualLat('');
                  }
                }}
                onBlur={() => {
                  if (!manualLat.trim()) setManualLat(manualBackupRef.current.lat);
                }}
                onChange={(e) => setManualLat(e.target.value)}
                className="w-full h-8 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs font-mono text-[#3B1818]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-[#6E1414] mb-0.5">
                {trKey(lang, 'longitude')} (-180..180)
              </label>
              <input
                type="number"
                step="0.0001"
                value={manualLon}
                onFocus={() => {
                  if (manualLon) {
                    manualBackupRef.current.lon = manualLon;
                    setManualLon('');
                  }
                }}
                onBlur={() => {
                  if (!manualLon.trim()) setManualLon(manualBackupRef.current.lon);
                }}
                onChange={(e) => setManualLon(e.target.value)}
                className="w-full h-8 bg-white border border-[#D8C8A8] rounded-lg px-2 text-xs font-mono text-[#3B1818]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={handleApplyManual}
              className="px-3 py-1 rounded-lg bg-[#8B1E1E] hover:bg-[#6E1414] text-white font-bold text-[11px]"
            >
              {trKey(lang, 'apply_coords')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
