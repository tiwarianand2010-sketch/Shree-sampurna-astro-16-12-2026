import React, { useMemo, useState } from 'react';
import { ChartData, Planet } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { AshtakavargaResult, SEVEN_PLANETS } from '../astro/strength';
import { Grid } from 'lucide-react';

interface AshtakavargaMatrixProps {
  chart: ChartData;
  av: AshtakavargaResult;
  lang: Lang;
}

type MatrixOrientation = 'houses-rows' | 'planets-rows';

interface SelectedCell {
  house: number;
  planet: Planet;
}

function getBinduHeatStyle(val: number, isSelected: boolean): string {
  const ring = isSelected
    ? 'ring-2 ring-inset ring-[#6E1414] shadow-xs scale-[1.03]'
    : '';

  if (val >= 7) {
    return `bg-[#14532D] text-white font-bold border-[#14532D] ${ring}`;
  }
  if (val === 6) {
    return `bg-[#166534] text-white font-bold border-[#166534] ${ring}`;
  }
  if (val === 5) {
    return `bg-[#DCFCE7] text-[#14532D] font-bold border-[#86EFAC] ${ring}`;
  }
  if (val === 4) {
    return `bg-[#FAF6EE] text-[#3B1818] font-semibold border-[#E5D8BF] ${ring}`;
  }
  if (val === 3) {
    return `bg-[#FEF3C7]/80 text-[#78350F] font-medium border-[#FDE68A] ${ring}`;
  }
  if (val === 2) {
    return `bg-[#FDE68A]/75 text-[#7C2D12] font-medium border-[#FCD34D] ${ring}`;
  }
  return `bg-[#FEE2E2] text-[#881337] font-semibold border-[#FECACA] ${ring}`;
}

function getSavTierStyle(sav: number): string {
  if (sav >= 32) {
    return 'bg-[#14532D]/12 text-[#14532D] font-extrabold';
  }
  if (sav >= 28) {
    return 'bg-[#DCFCE7]/85 text-[#166534] font-bold';
  }
  if (sav < 25) {
    return 'bg-[#FEE2E2]/80 text-[#881337] font-bold';
  }
  return 'bg-[#FAF6EE] text-[#6E1414] font-bold';
}

function getBinduStrengthLabel(val: number, lang: Lang): string {
  if (val >= 7) return tr(lang, 'अत्युत्तम (शिखर बल)', 'Peak Strength');
  if (val >= 5) return tr(lang, 'उत्तम / शुभ', 'Strong / Auspicious');
  if (val === 4) return tr(lang, 'संतुलित (मध्यम)', 'Balanced');
  if (val >= 2) return tr(lang, 'सामान्य से कम', 'Below Average');
  return tr(lang, 'दुर्बल (सावधानी)', 'Weak');
}

export const AshtakavargaMatrix: React.FC<AshtakavargaMatrixProps> = ({
  chart,
  av,
  lang,
}) => {
  const [orientation, setOrientation] = useState<MatrixOrientation>('houses-rows');
  const [selected, setSelected] = useState<SelectedCell>({
    house: 1,
    planet: Planet.jupiter,
  });

  // Build 12 houses starting strictly from the chart's Lagna sign
  const houseRows = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => {
      const house = idx + 1;
      const sign = ((chart.lagnaSign - 1 + idx) % 12) + 1;
      const signIdx = sign - 1;
      const bindus = SEVEN_PLANETS.map((p) => ({
        planet: p,
        value: av.bav[p]?.[signIdx] ?? 0,
      }));
      const sav = av.savByHouse[idx] ?? 0;
      return { house, sign, signIdx, bindus, sav };
    });
  }, [chart.lagnaSign, av]);

  const selectedHouseRow =
    houseRows.find((r) => r.house === selected.house) ?? houseRows[0];
  const selectedVal =
    av.bav[selected.planet]?.[selectedHouseRow.signIdx] ?? 0;
  const planetNatalHouse = chart.houseOf(selected.planet);
  const isResident = planetNatalHouse === selectedHouseRow.house;

  return (
    <section
      aria-label={tr(lang, 'अष्टकवर्ग हीट-मैप मैट्रिक्स', 'Ashtakavarga Heat-Map Matrix')}
      className="bg-white/95 rounded-2xl border-2 border-[#D4AF37] p-2.5 sm:p-5 shadow-sm space-y-3"
    >
      {/* Header Row + Interactive Axis Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#D4AF37]/40 pb-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <Grid className="w-4 h-4 text-[#8B1E1E] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-[#6E1414] leading-snug">
              {tr(
                lang,
                'अष्टकवर्ग बिंदु मैट्रिक्स (12 भाव × 7 ग्रह)',
                'Ashtakavarga Matrix (12 Houses × 7 Planets)'
              )}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#5C4B3B] leading-snug">
              {tr(
                lang,
                'भिन्नाष्टकवर्ग (0–8 बिंदु) · कुल सर्वाष्टकवर्ग:',
                'Bhinnashtakavarga Bindus (0–8) · Total SAV:'
              )}{' '}
              <strong className="text-[#6E1414] font-mono tabular-nums">{av.savTotal}</strong>
            </p>
          </div>
        </div>

        {/* Functional Axis Layout Toggle */}
        <div
          role="group"
          aria-label={tr(lang, 'मैट्रिक्स लेआउट चुनें', 'Select Matrix Layout')}
          className="inline-flex items-center self-start sm:self-auto bg-[#FAF6EE] p-1 rounded-lg border border-[#D4AF37]/50 shrink-0"
        >
          <button
            type="button"
            onClick={() => setOrientation('houses-rows')}
            className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
              orientation === 'houses-rows'
                ? 'bg-[#8B1E1E] text-white shadow-xs'
                : 'text-[#6E1414] hover:bg-white/80'
            }`}
          >
            {tr(lang, '12 भाव (पंक्ति)', '12 Houses × 7')}
          </button>
          <button
            type="button"
            onClick={() => setOrientation('planets-rows')}
            className={`min-h-[34px] sm:min-h-[36px] px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
              orientation === 'planets-rows'
                ? 'bg-[#8B1E1E] text-white shadow-xs'
                : 'text-[#6E1414] hover:bg-white/80'
            }`}
          >
            {tr(lang, '7 ग्रह (पंक्ति)', '7 Planets × 12')}
          </button>
        </div>
      </div>

      {/* Selected Cell Inspector Strip (No Pills, Clean Typographic Readout) */}
      <div className="bg-[#FAF6EE] rounded-xl border border-[#D4AF37]/45 px-3 py-2 text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[#3B1818] min-w-0">
          <span className="font-bold text-[#6E1414]">
            {tr(lang, `भाव ${selectedHouseRow.house}`, `House ${selectedHouseRow.house}`)}
          </span>
          <span className="text-[#6B5B4E]">({S.sign(selectedHouseRow.sign, lang)})</span>
          <span aria-hidden="true" className="text-[#B68D2C]">·</span>
          <span className="font-bold text-[#8B1E1E]">
            {S.planet(selected.planet, lang)}
          </span>
          {isResident && (
            <>
              <span aria-hidden="true" className="text-[#B68D2C]">·</span>
              <span className="text-[#6B21A8] font-semibold">
                {tr(lang, 'जन्म राशि स्थित', 'Natal Resident')}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
          <span className="font-bold text-[#6E1414]">
            {selectedVal}/8 {tr(lang, 'बिंदु', 'Bindus')}
          </span>
          <span aria-hidden="true" className="text-[#B68D2C]">·</span>
          <span className="font-sans font-semibold text-[#4A3B32]">
            {getBinduStrengthLabel(selectedVal, lang)}
          </span>
        </div>
      </div>

      {/* MATRIX VIEW 1: 12 HOUSES (ROWS) × 7 PLANETS + SAV (COLS) — 100% FIT ON NARROW MOBILE */}
      {orientation === 'houses-rows' ? (
        <div className="w-full rounded-xl border border-[#D4AF37]/50 overflow-hidden">
          <table className="w-full table-fixed border-collapse text-[11px] sm:text-xs">
            <thead>
              <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="w-[22%] sm:w-[155px] px-1.5 sm:px-2.5 py-2 text-left truncate">
                  {tr(lang, 'भाव · राशि', 'House · Sign')}
                </th>
                {SEVEN_PLANETS.map((p) => (
                  <th
                    key={p}
                    scope="col"
                    title={S.planet(p, lang)}
                    className="w-[9.5%] px-0.5 py-2 text-center"
                  >
                    <span className="md:hidden font-bold">{S.planetShort(p, lang)}</span>
                    <span className="hidden md:inline font-bold">{S.planet(p, lang)}</span>
                  </th>
                ))}
                <th
                  scope="col"
                  className="w-[11.5%] sm:w-[68px] px-0.5 sm:px-2 py-2 text-center bg-[#EADAB8]/70"
                >
                  SAV
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/25">
              {houseRows.map((row) => {
                const isRowSelected = row.house === selectedHouseRow.house;
                return (
                  <tr
                    key={row.house}
                    className={isRowSelected ? 'bg-[#FAF6EE]/80' : 'bg-white'}
                  >
                    <th
                      scope="row"
                      className="px-1.5 sm:px-2.5 py-1 text-left font-semibold text-[#3B1818] border-r border-[#D4AF37]/30 align-middle"
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="font-mono tabular-nums font-bold text-[#6E1414] shrink-0">
                          {tr(lang, `भा${row.house}`, `H${row.house}`)}
                        </span>
                        <span aria-hidden="true" className="text-[#B68D2C] shrink-0">·</span>
                        <span className="truncate text-[10px] sm:text-xs text-[#5C4B3B]">
                          <span className="sm:hidden">{S.sign(row.sign, lang).slice(0, 3)}</span>
                          <span className="hidden sm:inline">{S.sign(row.sign, lang)}</span>
                        </span>
                      </div>
                    </th>

                    {row.bindus.map(({ planet, value }) => {
                      const isCellSelected =
                        selectedHouseRow.house === row.house && selected.planet === planet;
                      const isPlanetHere = chart.houseOf(planet) === row.house;
                      return (
                        <td key={planet} className="p-[2px] sm:p-1 align-middle">
                          <button
                            type="button"
                            onClick={() => setSelected({ house: row.house, planet })}
                            aria-label={`${tr(lang, `भाव ${row.house}`, `House ${row.house}`)}, ${S.planet(
                              planet,
                              lang
                            )}: ${value}`}
                            aria-pressed={isCellSelected}
                            className={`relative w-full min-h-[34px] sm:min-h-[38px] rounded-[6px] sm:rounded-lg border text-[12px] sm:text-xs font-mono tabular-nums flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E1E] ${getBinduHeatStyle(
                              value,
                              isCellSelected
                            )}`}
                          >
                            <span>{value}</span>
                            {isPlanetHere && (
                              <span
                                aria-hidden="true"
                                title={tr(lang, 'ग्रह इस भाव में स्थित है', 'Planet occupies this house')}
                                className="absolute top-0.5 right-0.5 w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-current opacity-75"
                              />
                            )}
                          </button>
                        </td>
                      );
                    })}

                    <td
                      className={`px-0.5 sm:px-2 py-1 text-center font-mono tabular-nums text-[12px] sm:text-xs border-l border-[#D4AF37]/30 align-middle ${getSavTierStyle(
                        row.sav
                      )}`}
                    >
                      {row.sav}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#F3E9D2]/85 text-[#6E1414] font-bold border-t-2 border-[#D4AF37]">
                <th scope="row" className="px-1.5 sm:px-2.5 py-2 text-left text-[10.5px] sm:text-xs truncate">
                  {tr(lang, 'ग्रह योग', 'Planet Sum')}
                </th>
                {SEVEN_PLANETS.map((p) => (
                  <td
                    key={p}
                    className="px-0.5 py-2 text-center font-mono tabular-nums text-[11px] sm:text-xs"
                  >
                    {av.bavTotals[p]}
                  </td>
                ))}
                <td className="px-0.5 sm:px-2 py-2 text-center font-mono tabular-nums text-[11.5px] sm:text-xs bg-[#EADAB8]">
                  {av.savTotal}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        /* MATRIX VIEW 2: 7 PLANETS (ROWS) × 12 HOUSES (COLS) — STICKY PLANET COLUMN ON NARROW SCREENS */
        <div className="w-full overflow-x-auto rounded-xl border border-[#D4AF37]/50">
          <table className="w-full min-w-[540px] border-collapse text-[11px] sm:text-xs">
            <thead>
              <tr className="bg-[#F3E9D2] text-[#6E1414] font-bold border-b border-[#D4AF37]">
                <th className="sticky left-0 z-10 bg-[#F3E9D2] px-2.5 py-2 text-left border-r border-[#D4AF37]/40 min-w-[82px]">
                  {S.t('planet', lang)}
                </th>
                {houseRows.map((row) => (
                  <th key={row.house} scope="col" className="px-1 py-1.5 text-center min-w-[34px]">
                    <div className="font-mono tabular-nums">
                      {tr(lang, `भा${row.house}`, `H${row.house}`)}
                    </div>
                    <div className="text-[9.5px] font-medium text-[#5C4B3B]">
                      {S.sign(row.sign, lang).slice(0, 3)}
                    </div>
                  </th>
                ))}
                <th scope="col" className="px-2 py-2 text-center bg-[#EADAB8]/70 min-w-[44px]">
                  {tr(lang, 'योग', 'Sum')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4AF37]/25">
              {SEVEN_PLANETS.map((p) => (
                <tr key={p} className="bg-white">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-white px-2.5 py-1.5 text-left font-bold text-[#8B1E1E] border-r border-[#D4AF37]/40 whitespace-nowrap"
                  >
                    {S.planet(p, lang)}
                  </th>
                  {houseRows.map((row) => {
                    const value = av.bav[p]?.[row.signIdx] ?? 0;
                    const isCellSelected =
                      selectedHouseRow.house === row.house && selected.planet === p;
                    const isPlanetHere = chart.houseOf(p) === row.house;
                    return (
                      <td key={row.house} className="p-[2px] sm:p-1">
                        <button
                          type="button"
                          onClick={() => setSelected({ house: row.house, planet: p })}
                          aria-label={`${tr(lang, `भाव ${row.house}`, `House ${row.house}`)}, ${S.planet(
                            p,
                            lang
                          )}: ${value}`}
                          aria-pressed={isCellSelected}
                          className={`relative w-full min-h-[34px] sm:min-h-[38px] rounded-[6px] border text-xs font-mono tabular-nums flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B1E1E] ${getBinduHeatStyle(
                            value,
                            isCellSelected
                          )}`}
                        >
                          <span>{value}</span>
                          {isPlanetHere && (
                            <span
                              aria-hidden="true"
                              className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-current opacity-75"
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 text-center font-mono tabular-nums font-bold text-[#6E1414] bg-[#FAF6EE]">
                    {av.bavTotals[p]}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#F3E9D2]/85 font-bold text-[#6E1414] border-t-2 border-[#D4AF37]">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-[#F3E9D2] px-2.5 py-2 text-left border-r border-[#D4AF37]/40"
                >
                  SAV
                </th>
                {houseRows.map((row) => (
                  <td
                    key={row.house}
                    className={`px-1 py-2 text-center font-mono tabular-nums ${getSavTierStyle(
                      row.sav
                    )}`}
                  >
                    {row.sav}
                  </td>
                ))}
                <td className="px-2 py-2 text-center font-mono tabular-nums bg-[#EADAB8]">
                  {av.savTotal}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Compact Accessible Heat-Map Scale Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10.5px] sm:text-[11px] text-[#5C4B3B]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-xs bg-[#FEE2E2] border border-[#FECACA]" aria-hidden="true" />
            <span>0–1 {tr(lang, 'दुर्बल', 'Weak')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-xs bg-[#FEF3C7] border border-[#FDE68A]" aria-hidden="true" />
            <span>2–3 {tr(lang, 'सामान्य', 'Low')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-xs bg-[#FAF6EE] border border-[#E5D8BF]" aria-hidden="true" />
            <span>4 {tr(lang, 'सम', 'Balanced')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-xs bg-[#DCFCE7] border border-[#86EFAC]" aria-hidden="true" />
            <span>5 {tr(lang, 'शुभ', 'Strong')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 h-3 rounded-xs bg-[#14532D]" aria-hidden="true" />
            <span>6–8 {tr(lang, 'शिखर', 'Peak')}</span>
          </span>
        </div>
        <span className="text-[#6E1414]/80">
          {tr(lang, 'विवरण हेतु किसी भी बिंदु पर टैप करें', 'Tap any cell to inspect house & planet')}
        </span>
      </div>
    </section>
  );
};
