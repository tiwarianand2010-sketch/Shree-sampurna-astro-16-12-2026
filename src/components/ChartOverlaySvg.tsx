import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DrishtiEdge,
  DrishtiTargetBadge,
  PLANET_ASPECT_OFFSETS,
  PLANET_DRISHTI_COLORS,
  PLANET_ORDER,
} from '../astro/chart_overlays';
import { Planet } from '../astro/models';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { ChartView } from '../astro/varga';

export type DrishtiViewMode = 'single' | 'multi' | 'all';

export const DrishtiSvgDefs: React.FC<{ prefix: string }> = ({ prefix }) => (
  <defs>
    {PLANET_ORDER.map((p) => (
      <marker
        key={p}
        id={`${prefix}-drishti-arrow-${p}`}
        viewBox="0 0 8 8"
        refX="6.5"
        refY="4"
        markerWidth="4.8"
        markerHeight="4.8"
        orient="auto-start-reverse"
      >
        <path d="M 0 1 L 7 4 L 0 7 z" fill={PLANET_DRISHTI_COLORS[p]} />
      </marker>
    ))}
  </defs>
);

export const DrishtiSvgLines: React.FC<{
  edges: DrishtiEdge[];
  signCenters: Record<number, [number, number]>;
  selectedPlanets?: Planet[] | null;
  highlightedPlanet?: Planet | null;
  prefix: string;
}> = ({
  edges,
  signCenters,
  selectedPlanets = null,
  highlightedPlanet = null,
  prefix,
}) => {
  const activeSet = selectedPlanets
    ? new Set(selectedPlanets)
    : highlightedPlanet
    ? new Set([highlightedPlanet])
    : null;

  const visibleEdges = activeSet
    ? edges.filter((e) => activeSet.has(e.planet))
    : edges;

  if (visibleEdges.length === 0) return null;

  const activePlanetsCount = activeSet ? activeSet.size : PLANET_ORDER.length;

  // Group edges sharing the exact same (fromSign -> toSign) corridor so conjunct planets separate cleanly
  const corridorTotals: Record<string, number> = {};
  const corridorCounters: Record<string, number> = {};
  for (const edge of visibleEdges) {
    const key = `${edge.fromSign}-${edge.toSign}`;
    corridorTotals[key] = (corridorTotals[key] || 0) + 1;
  }

  return (
    <g className="pointer-events-none">
      {visibleEdges.map((edge) => {
        const start = signCenters[edge.fromSign];
        const end = signCenters[edge.toSign];
        if (!start || !end) return null;

        const key = `${edge.fromSign}-${edge.toSign}`;
        const laneTotal = corridorTotals[key] || 1;
        const laneIdx = corridorCounters[key] || 0;
        corridorCounters[key] = laneIdx + 1;

        const dx = end[0] - start[0];
        const dy = end[1] - start[1];
        const dist = Math.hypot(dx, dy);
        if (dist < 10) return null;

        const ux = dx / dist;
        const uy = dy / dist;
        // Perpendicular unit vector
        const nx = -uy;
        const ny = ux;

        // Parallel lane shift when multiple planets sit in same sign & aspect same house
        const laneShift = laneTotal > 1 ? (laneIdx - (laneTotal - 1) / 2) * 7.5 : 0;

        // Trim ends so arrows start/finish inside house boundaries without overlapping sign labels
        const trimStart = Math.min(22, dist * 0.15);
        const trimEnd = Math.min(25, dist * 0.17);
        const sx = start[0] + ux * trimStart + nx * laneShift;
        const sy = start[1] + uy * trimStart + ny * laneShift;
        const ex = end[0] - ux * trimEnd + nx * laneShift;
        const ey = end[1] - uy * trimEnd + ny * laneShift;

        // Distinct curvature per planet & aspect number so crossing rays remain visually separated
        const pIdx = PLANET_ORDER.indexOf(edge.planet);
        const curveSign = (pIdx + laneIdx) % 2 === 0 ? 1 : -1;
        const baseCurve = activePlanetsCount === 1 ? 14 : 11 + (pIdx % 4) * 5.5 + (edge.aspectNumber === 7 ? 0 : 9);
        const curveMag = baseCurve * curveSign + laneShift * 1.1;
        const mx = (sx + ex) / 2 + nx * curveMag;
        const my = (sy + ey) / 2 + ny * curveMag;

        const strokeOpacity =
          activePlanetsCount <= 1 ? 0.94 : activePlanetsCount <= 3 ? 0.82 : 0.45;
        const strokeWidth =
          activePlanetsCount <= 1 ? 2.25 : activePlanetsCount <= 3 ? 1.7 : 1.15;

        return (
          <g key={edge.id}>
            {activePlanetsCount <= 3 && (
              <circle
                cx={sx}
                cy={sy}
                r={activePlanetsCount === 1 ? 2.8 : 2.2}
                fill={edge.color}
                fillOpacity={strokeOpacity}
              />
            )}
            <path
              d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`}
              fill="none"
              stroke={edge.color}
              strokeWidth={strokeWidth}
              strokeOpacity={strokeOpacity}
              strokeDasharray={edge.aspectNumber === 7 ? undefined : '4.5 2.5'}
              markerEnd={`url(#${prefix}-drishti-arrow-${edge.planet})`}
            />
          </g>
        );
      })}
    </g>
  );
};

export const DrishtiTargetBadgesSvg: React.FC<{
  badges: DrishtiTargetBadge[];
  cx: number;
  y: number;
  maxWidth: number;
  lang: Lang;
  selectedPlanets?: Planet[] | null;
  highlightedPlanet?: Planet | null;
}> = ({
  badges,
  cx,
  y,
  maxWidth,
  lang,
  selectedPlanets = null,
  highlightedPlanet = null,
}) => {
  const activeSet = selectedPlanets
    ? new Set(selectedPlanets)
    : highlightedPlanet
    ? new Set([highlightedPlanet])
    : null;

  const visible = activeSet ? badges.filter((b) => activeSet.has(b.planet)) : badges;

  if (visible.length === 0) return null;

  const isFocused = activeSet !== null && activeSet.size <= 3;
  const pillW = Math.min(
    isFocused ? 29 : 25,
    Math.max(18, (maxWidth - 4) / Math.min(visible.length, 4) - 2)
  );
  const pillH = isFocused ? 11.5 : 10.5;
  const maxPerRow = Math.max(2, Math.floor(maxWidth / (pillW + 2)));
  const shown = visible.slice(0, maxPerRow * 2);

  return (
    <g className="pointer-events-none">
      {shown.map((badge, idx) => {
        const row = Math.floor(idx / maxPerRow);
        const col = idx % maxPerRow;
        const rowCount =
          row === Math.floor((shown.length - 1) / maxPerRow)
            ? shown.length - row * maxPerRow
            : maxPerRow;
        const totalW = rowCount * pillW + (rowCount - 1) * 2;
        const px = cx - totalW / 2 + col * (pillW + 2) + pillW / 2;
        const py = y + row * (pillH + 2);
        const label = `${S.planetShort(badge.planet, lang)}${badge.aspectNumber}`;

        return (
          <g key={`${badge.planet}-${badge.aspectNumber}-${idx}`}>
            <rect
              x={px - pillW / 2}
              y={py - pillH / 2}
              width={pillW}
              height={pillH}
              rx={3}
              fill={badge.color}
              fillOpacity={isFocused ? 0.18 : 0.13}
              stroke={badge.color}
              strokeWidth={isFocused ? 1.15 : 0.95}
              strokeOpacity={0.92}
            />
            <text
              x={px}
              y={py + (isFocused ? 2.8 : 2.6)}
              textAnchor="middle"
              fill={badge.color}
              fontWeight={800}
              className="font-extrabold"
              fontSize={isFocused ? '7.6' : '7.1'}
            >
              {label}
            </text>
          </g>
        );
      })}
    </g>
  );
};

export const GocharPlanetItemSvg: React.FC<{
  x: number;
  y: number;
  short: string;
  degStr: string;
  symbols: string;
  fontSize: number;
  degFontSize: number;
  maxHalfW: number;
}> = ({ x, y, short, degStr, symbols, fontSize, degFontSize, maxHalfW }) => {
  const fullText = `${short}${symbols}`;
  const approxW = Math.max(
    18,
    Math.min(maxHalfW * 2, fullText.length * fontSize * 0.62 + 8)
  );
  const pillH = fontSize * 1.25;
  const cy = y - fontSize * 0.28;

  return (
    <g className="ssa-gochar-planet pointer-events-none">
      <rect
        x={x - approxW / 2}
        y={cy - pillH / 2}
        width={approxW}
        height={pillH}
        rx={pillH / 2}
        fill="#0EA5E9"
        fillOpacity={0.11}
        stroke="#38BDF8"
        strokeOpacity={0.62}
        strokeWidth={0.9}
        strokeDasharray="2.5 1.5"
        className="ssa-gochar-pill"
      />
      {degStr && (
        <text
          x={x}
          y={cy - pillH / 2 - 1.6}
          textAnchor="middle"
          fill="#475569"
          fillOpacity={0.78}
          fontWeight={700}
          className="font-bold ssa-gochar-deg"
          fontSize={degFontSize}
        >
          {degStr}
        </text>
      )}
      <text
        x={x}
        y={y + 1}
        textAnchor="middle"
        fill="#0284C7"
        fillOpacity={0.72}
        fontWeight={700}
        className="font-bold ssa-gochar-text"
        fontSize={fontSize}
      >
        {short}
        {symbols ? (
          <tspan fontSize={fontSize * 0.85} fontWeight={700}>
            {symbols}
          </tspan>
        ) : null}
      </text>
    </g>
  );
};

export function getGocharDisplay(view: ChartView, p: Planet, lang: Lang) {
  const short = S.planetShort(p, lang);
  const meta = view.planetMeta?.[p];
  return {
    short,
    degStr: meta?.degStr ?? '',
    symbols: meta?.symbols ?? '',
  };
}

function getHouseFromSign(sign: number, lagnaSign: number): number {
  return ((sign - lagnaSign + 12) % 12) + 1;
}

export const ChartOverlayLegends: React.FC<{
  lang: Lang;
  view?: ChartView;
  showGochar?: boolean;
  showDrishti?: boolean;
  drishtiMode?: DrishtiViewMode;
  selectedDrishtiPlanets?: Planet[];
  onChangeDrishtiMode?: (mode: DrishtiViewMode) => void;
  onToggleDrishtiPlanet?: (p: Planet) => void;
  onStepDrishtiPlanet?: (dir: -1 | 1) => void;
  onSelectAllDrishtiPlanets?: () => void;
  onClearDrishtiPlanets?: () => void;
}> = ({
  lang,
  view,
  showGochar = false,
  showDrishti = false,
  drishtiMode = 'single',
  selectedDrishtiPlanets = [Planet.sun],
  onChangeDrishtiMode,
  onToggleDrishtiPlanet,
  onStepDrishtiPlanet,
  onSelectAllDrishtiPlanets,
  onClearDrishtiPlanets,
}) => {
  if (!showGochar && !showDrishti) return null;

  const activeSinglePlanet = selectedDrishtiPlanets[0] ?? Planet.sun;
  const singleIdx = Math.max(0, PLANET_ORDER.indexOf(activeSinglePlanet));
  const multiSet = new Set(selectedDrishtiPlanets);

  const formatAspectSummary = (p: Planet) => {
    if (!view) return null;
    const fromSign = view.signs[p];
    if (!fromSign) return null;
    const fromHouse = getHouseFromSign(fromSign, view.lagnaSign);
    const targetHouses = PLANET_ASPECT_OFFSETS[p].map((off) => ((fromHouse - 1 + (off - 1)) % 12) + 1);
    return `${S.planet(p, lang)} (${tr(lang, `भा. ${fromHouse}`, `H${fromHouse}`)}) ${tr(lang, 'दृष्टि →', 'Aspects →')} ${targetHouses.map((h) => tr(lang, `भा. ${h}`, `H${h}`)).join(', ')}`;
  };

  return (
    <div className="w-full max-w-[390px] mt-1.5 space-y-1.5 text-center">
      {showGochar && (
        <div className="bg-sky-50/85 border border-sky-200 rounded-lg px-2 py-1 text-[9.5px] sm:text-[10.5px] text-sky-900 font-semibold leading-snug flex items-center justify-center gap-1.5 flex-wrap">
          <span className="inline-block w-4 h-2.5 rounded-full border border-dashed border-sky-400 bg-sky-400/15 shrink-0" />
          <span>
            {tr(
              lang,
              'हल्का नीला रंग / डैश बॉक्स = वर्तमान गोचर ग्रह (डिग्री व * ^ □ ↑ ↓ चिह्नों सहित)',
              'Light sky tint / dashed pill = Current Gochar (Transit) planets with degrees & symbols'
            )}
          </span>
        </div>
      )}

      {showDrishti && (
        <div className="bg-[#FAF6EE] border border-[#D4AF37]/60 rounded-xl px-2 py-2 space-y-1.5 shadow-2xs">
          {/* Drishti View Mode Switcher: 1-by-1 | Multi | All (9) */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <span className="text-[9.5px] sm:text-[10px] font-bold text-[#6E1414]">
              {tr(lang, 'दृष्टि मोड:', 'Drishti Mode:')}
            </span>
            <div className="inline-flex items-center gap-0.5 bg-white border border-[#D4AF37]/60 rounded-lg p-0.5">
              {(
                [
                  { id: 'single', label: tr(lang, 'एक-एक ग्रह', '1-by-1') },
                  { id: 'multi', label: tr(lang, 'कई ग्रह (Multi)', 'Multi') },
                  { id: 'all', label: tr(lang, 'सभी (9)', 'All (9)') },
                ] as { id: DrishtiViewMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeDrishtiMode?.(m.id)}
                  className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    drishtiMode === m.id
                      ? 'bg-[#8B1E1E] text-white shadow-2xs'
                      : 'text-[#6E1414] hover:bg-[#FAF6EE]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* 1-by-1 Stepper Bar (Prev / Current Planet & Aspect Houses / Next) */}
          {drishtiMode === 'single' && (
            <div className="flex items-center justify-between gap-1.5 bg-white border border-[#D4AF37]/50 rounded-lg px-1.5 py-1">
              <button
                type="button"
                onClick={() => onStepDrishtiPlanet?.(-1)}
                aria-label={tr(lang, 'पिछला', 'Prev')}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-[#FAF6EE] hover:bg-[#F3E9D2] border border-[#D4AF37]/60 text-[10px] font-bold text-[#6E1414] cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{tr(lang, 'पिछला', 'Prev')}</span>
              </button>

              <div className="min-w-0 flex-1 px-1">
                <div className="flex items-center justify-center gap-1.5 text-[10.5px] font-extrabold truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: PLANET_DRISHTI_COLORS[activeSinglePlanet] }}
                  />
                  <span style={{ color: PLANET_DRISHTI_COLORS[activeSinglePlanet] }}>
                    {S.planet(activeSinglePlanet, lang)} ({singleIdx + 1}/9)
                  </span>
                </div>
                {view && (
                  <div className="text-[9px] font-semibold text-[#5C4B3B] truncate">
                    {formatAspectSummary(activeSinglePlanet)}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onStepDrishtiPlanet?.(1)}
                aria-label={tr(lang, 'अगला', 'Next')}
                className="inline-flex items-center gap-0.5 px-2 py-1 rounded-md bg-[#FAF6EE] hover:bg-[#F3E9D2] border border-[#D4AF37]/60 text-[10px] font-bold text-[#6E1414] cursor-pointer shrink-0"
              >
                <span>{tr(lang, 'अगला', 'Next')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Multi-Select Helper Strip (Selected count + Quick All / Clear) */}
          {drishtiMode === 'multi' && (
            <div className="flex items-center justify-between gap-2 text-[9.5px] px-0.5">
              <span className="font-semibold text-[#5C4B3B]">
                {selectedDrishtiPlanets.length === 0
                  ? tr(
                      lang,
                      'दृष्टि संबंध देखने के लिए एक या अधिक ग्रह चुनें।',
                      'Select one or more planets to view Drishti aspects.'
                    )
                  : `${selectedDrishtiPlanets.length}/9 ${selectedDrishtiPlanets
                      .slice(0, 3)
                      .map((p) => S.planetShort(p, lang))
                      .join(' · ')}${selectedDrishtiPlanets.length > 3 ? '…' : ''}`}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectAllDrishtiPlanets?.()}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-[#F3E9D2] border border-[#D4AF37]/60 text-[9px] font-bold text-[#6E1414] cursor-pointer"
                >
                  {tr(lang, 'सभी', 'All')}
                </button>
                <button
                  type="button"
                  onClick={() => onClearDrishtiPlanets?.()}
                  className="px-1.5 py-0.5 rounded bg-white hover:bg-rose-50 border border-[#D4AF37]/60 text-[9px] font-bold text-[#8B1E1E] cursor-pointer"
                >
                  {tr(lang, 'साफ़', 'Clear All')}
                </button>
              </div>
            </div>
          )}

          {/* Clickable 9-Planet Color Chips */}
          <div className="flex flex-wrap items-center justify-center gap-1">
            {PLANET_ORDER.map((p) => {
              const color = PLANET_DRISHTI_COLORS[p];
              const isSelected =
                drishtiMode === 'all'
                  ? true
                  : drishtiMode === 'single'
                  ? activeSinglePlanet === p
                  : multiSet.has(p);
              const isFilled =
                drishtiMode === 'single'
                  ? activeSinglePlanet === p
                  : drishtiMode === 'multi' && multiSet.has(p);
              const isDimmed = !isSelected;
              const aspectsLabel = PLANET_ASPECT_OFFSETS[p].join(',');

              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onToggleDrishtiPlanet?.(p)}
                  style={{
                    borderColor: color,
                    backgroundColor: isFilled ? color : `${color}14`,
                    color: isFilled ? '#FFFFFF' : color,
                  }}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border text-[9px] sm:text-[9.5px] font-bold transition-all cursor-pointer ${
                    isDimmed ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: isFilled ? '#FFFFFF' : color }}
                  />
                  <span>
                    {drishtiMode === 'multi' && isFilled ? '✓ ' : ''}
                    {S.planetShort(p, lang)} ({aspectsLabel})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
