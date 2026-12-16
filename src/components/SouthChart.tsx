import React, { useId, useMemo } from 'react';
import {
  ChartView,
  DualFunctionalNature,
  dualFunctionalNatureForLagna,
  InnerFunctionalNature,
  RashiRelation,
  rashiRelationOf,
} from '../astro/varga';
import { Lang, S } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import { Planet } from '../astro/models';
import { computeDrishtiOverlay } from '../astro/chart_overlays';
import {
  ChartOverlayLegends,
  DrishtiSvgDefs,
  DrishtiSvgLines,
  DrishtiTargetBadgesSvg,
  DrishtiViewMode,
  getGocharDisplay,
  GocharPlanetItemSvg,
} from './ChartOverlaySvg';

interface SouthChartProps {
  view: ChartView;
  lang: Lang;
  title?: string;
  centerBadge?: string;
  compact?: boolean;
  gocharView?: ChartView | null;
  showDrishti?: boolean;
  drishtiMode?: DrishtiViewMode;
  selectedDrishtiPlanets?: Planet[];
  onChangeDrishtiMode?: (mode: DrishtiViewMode) => void;
  onToggleDrishtiPlanet?: (p: Planet) => void;
  onStepDrishtiPlanet?: (dir: -1 | 1) => void;
  onSelectAllDrishtiPlanets?: () => void;
  onClearDrishtiPlanets?: () => void;
}

const RELATION_FILL: Record<RashiRelation, string> = {
  own: '#15803D',     // Green: Own sign
  friend: '#1D4ED8',  // Blue: Friendly sign
  neutral: '#B45309', // Amber/Yellow: Neutral sign (legible on cream)
  enemy: '#DC2626',   // Red: Enemy sign
};

const INNER_CIRCLE_STROKE: Record<InnerFunctionalNature, string> = {
  shubh: '#16a34a',
  ashubh: '#dc2626',
  neutral: '#eab308',
};

const OUTER_BOX_STROKE: Record<'karak' | 'marak', string> = {
  karak: '#16a34a',
  marak: '#dc2626',
};

function getPlanetDisplay(view: ChartView, p: Planet, sign: number, lang: Lang) {
  const short = S.planetShort(p, lang);
  const meta = view.planetMeta?.[p];
  const rel: RashiRelation = meta?.rashiRelation ?? rashiRelationOf(p, sign);
  const dualNature: DualFunctionalNature =
    meta?.dualNature ?? dualFunctionalNatureForLagna(p, view.lagnaSign);
  const degStr = meta?.degStr ?? '';
  const symbols = meta?.symbols ?? '';
  return {
    short,
    symbols,
    degStr,
    color: RELATION_FILL[rel],
    dualNature,
  };
}

function getSouthDualShapeBox(
  ty: number,
  short: string,
  symbols: string,
  pFontSize: number,
  symbolScale: number,
  maxHalfW: number,
  planetCount: number,
  isLagna: boolean,
  hasOuterBox: boolean
) {
  const isMultiRow = planetCount >= 3 || (isLagna && planetCount >= 2);
  const isDense = planetCount >= 5;
  const baselineY = ty + 1.5;
  const cy = baselineY - pFontSize * 0.28;
  const hh = pFontSize * (isDense ? (isLagna ? 0.46 : 0.49) : isLagna && planetCount >= 3 ? 0.49 : isMultiRow ? 0.52 : 0.55);
  const boxGap = hasOuterBox
    ? isDense
      ? 1.6
      : isLagna && planetCount >= 3
      ? 1.8
      : isMultiRow
      ? 2.0
      : 2.3
    : 0;
  const innerMaxHalfW = Math.max(7.5, maxHalfW - boxGap);

  const isSingleChar = short.length === 1;
  const isHindi = /[\u0900-\u097F]/.test(short);
  const baseW = isHindi
    ? isSingleChar
      ? pFontSize * 0.72
      : pFontSize * 1.1
    : pFontSize * 1.06;
  const symW = symbols.length * pFontSize * symbolScale * 0.42;
  const padX = isDense ? 3.8 : 5.4;
  const neededHw = (baseW + symW + padX) / 2;

  let innerMode: 'circle' | 'oval' = 'circle';
  let innerHw: number;
  let innerHh: number;

  if (planetCount <= 2 && !isLagna && neededHw <= hh * 1.38) {
    const r = Math.min(innerMaxHalfW, Math.max(hh * 1.04, neededHw));
    innerMode = 'circle';
    innerHw = r;
    innerHh = r;
  } else if (!isDense && neededHw <= hh * 1.16) {
    const r = Math.min(innerMaxHalfW, Math.max(hh * 1.02, neededHw));
    innerMode = 'circle';
    innerHw = r;
    innerHh = r;
  } else {
    innerHw = Math.min(innerMaxHalfW, Math.max(hh * 1.02, neededHw));
    innerHh = Math.min(innerHw, hh * (isDense ? 0.98 : 1.04));
    innerMode = Math.abs(innerHw - innerHh) < 0.6 ? 'circle' : 'oval';
  }

  const outerHw = Math.min(maxHalfW, innerHw + boxGap);
  const outerHh = innerHh + boxGap;
  const degGap = isDense ? (isLagna ? 1.1 : 1.35) : isLagna && planetCount >= 3 ? 1.4 : 2.1;
  const degY = cy - (hasOuterBox ? outerHh : innerHh) - degGap;

  return {
    cy,
    innerMode,
    innerHw,
    innerHh,
    outerHw,
    outerHh,
    degY,
  };
}

export const SouthChart: React.FC<SouthChartProps> = ({
  view,
  lang,
  title,
  centerBadge,
  compact = false,
  gocharView = null,
  showDrishti = false,
  drishtiMode = 'single',
  selectedDrishtiPlanets = [Planet.sun],
  onChangeDrishtiMode,
  onToggleDrishtiPlanet,
  onStepDrishtiPlanet,
  onSelectAllDrishtiPlanets,
  onClearDrishtiPlanets,
}) => {
  const size = 400;
  const cell = size / 4; // 100px per cell
  const uid = useId().replace(/:/g, '');
  const badgeText = centerBadge ?? tr(lang, 'ल', 'Asc');

  const activeDrishtiPlanets: Planet[] | null =
    drishtiMode === 'all'
      ? null
      : drishtiMode === 'single'
      ? [selectedDrishtiPlanets[0] ?? Planet.sun]
      : selectedDrishtiPlanets;

  // Grid coordinates [row, col] for signs 1 (Aries) to 12 (Pisces)
  const pos: [number, number][] = [
    [0, 1], // 1: Mesha (Aries)
    [0, 2], // 2: Vrishabha (Taurus)
    [0, 3], // 3: Mithuna (Gemini)
    [1, 3], // 4: Karka (Cancer)
    [2, 3], // 5: Simha (Leo)
    [3, 3], // 6: Kanya (Virgo)
    [3, 2], // 7: Tula (Libra)
    [3, 1], // 8: Vrishchika (Scorpio)
    [3, 0], // 9: Dhanu (Sagittarius)
    [2, 0], // 10: Makara (Capricorn)
    [1, 0], // 11: Kumbha (Aquarius)
    [0, 0], // 12: Meena (Pisces)
  ];

  const drishtiData = useMemo(
    () => (showDrishti ? computeDrishtiOverlay(view) : null),
    [showDrishti, view]
  );

  const signCenters = useMemo(() => {
    const map: Record<number, [number, number]> = {};
    for (let s = 1; s <= 12; s++) {
      const [row, col] = pos[s - 1];
      map[s] = [col * cell + cell / 2, row * cell + cell * 0.56];
    }
    return map;
  }, [cell]);

  const pillW = Math.max(26, badgeText.length * 7.5 + 10);

  return (
    <div className="flex flex-col items-center w-full">
      {title && (
        <h3
          className={`${
            compact ? 'text-xs mb-1.5' : 'text-sm sm:text-base mb-2'
          } font-bold text-[#6E1414] tracking-wide text-center`}
        >
          {title}
        </h3>
      )}
      <div
        className={`relative w-full ${
          compact ? 'max-w-[230px]' : 'kundli-chart-box'
        } aspect-square mx-auto rounded-xl overflow-hidden shadow-xs bg-[#FFFDF9] border-[1.5px] border-[#D4AF37]`}
      >
        <svg
          viewBox={`0 0 ${size} ${size}`}
          shapeRendering="geometricPrecision"
          className="ssa-kundli-svg w-full h-full select-none block"
        >
          {showDrishti && <DrishtiSvgDefs prefix={`south-${uid}`} />}
          <rect width={size} height={size} fill="#FFFDF9" />
          <rect
            x={4}
            y={4}
            width={size - 8}
            height={size - 8}
            fill="none"
            stroke="#D4AF37"
            strokeWidth="3"
            rx="4"
          />

          <line x1={cell} y1={4} x2={cell} y2={size - 4} stroke="#D4AF37" strokeWidth="2" />
          <line x1={cell * 2} y1={4} x2={cell * 2} y2={cell} stroke="#D4AF37" strokeWidth="2" />
          <line x1={cell * 2} y1={cell * 3} x2={cell * 2} y2={size - 4} stroke="#D4AF37" strokeWidth="2" />
          <line x1={cell * 3} y1={4} x2={cell * 3} y2={size - 4} stroke="#D4AF37" strokeWidth="2" />

          <line x1={4} y1={cell} x2={size - 4} y2={cell} stroke="#D4AF37" strokeWidth="2" />
          <line x1={4} y1={cell * 2} x2={cell} y2={cell * 2} stroke="#D4AF37" strokeWidth="2" />
          <line x1={cell * 3} y1={cell * 2} x2={size - 4} y2={cell * 2} stroke="#D4AF37" strokeWidth="2" />
          <line x1={4} y1={cell * 3} x2={size - 4} y2={cell * 3} stroke="#D4AF37" strokeWidth="2" />

          <rect
            x={cell + 6}
            y={cell + 6}
            width={cell * 2 - 12}
            height={cell * 2 - 12}
            fill="rgba(212, 175, 55, 0.10)"
            stroke="#D4AF37"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            rx="6"
          />
          <text
            x={size / 2}
            y={size / 2 - 6}
            textAnchor="middle"
            fill="#6E1414"
            fontWeight={700}
            className="font-bold"
            fontSize="14"
          >
            {tr(lang, 'सम्पूर्णा चक्र', 'Sampurna Chakra')}
          </text>
          <text
            x={size / 2}
            y={size / 2 + 14}
            textAnchor="middle"
            fill="#6B21A8"
            className="font-medium"
            fontSize="10.5"
          >
            {S.t('style_south', lang)}
          </text>

          {drishtiData && (
            <DrishtiSvgLines
              edges={drishtiData.edges}
              signCenters={signCenters}
              selectedPlanets={activeDrishtiPlanets}
              prefix={`south-${uid}`}
            />
          )}

          {Array.from({ length: 12 }, (_, idx) => {
            const sign = idx + 1;
            const [row, col] = pos[idx];
            const x0 = col * cell;
            const y0 = row * cell;
            const px = x0 + cell / 2;

            const isLagna = sign === view.lagnaSign;
            const planetsInSign = Object.entries(view.signs)
              .filter(([_, s]) => s === sign)
              .map(([p]) => p as Planet);

            const gocharPlanetsInSign = gocharView
              ? Object.entries(gocharView.signs)
                  .filter(([_, s]) => s === sign)
                  .map(([p]) => p as Planet)
              : [];

            const hasBoth = planetsInSign.length > 0 && gocharPlanetsInSign.length > 0;
            const n = planetsInSign.length;
            const symbolScale = n <= 2 ? 0.94 : 0.86;
            const drishtiBadges = drishtiData?.byTargetSign[sign] ?? [];

            let pFontSize = 18.2;
            let degFontSize = 11.4;
            let maxHalfW = 38;
            let coords: { x: number; y: number }[] = [];

            if (n === 1) {
              pFontSize = compact ? 17.5 : 18.6;
              degFontSize = compact ? 11.0 : 11.6;
              maxHalfW = 38;
              coords = [{ x: px, y: isLagna ? y0 + 70 : y0 + 64 }];
            } else if (n === 2) {
              if (!isLagna) {
                pFontSize = compact ? 16.8 : 17.8;
                degFontSize = compact ? 10.6 : 11.2;
                maxHalfW = 38;
                coords = [
                  { x: px, y: y0 + 49 },
                  { x: px, y: y0 + 84 },
                ];
              } else {
                pFontSize = compact ? 15.6 : 16.4;
                degFontSize = compact ? 9.8 : 10.4;
                maxHalfW = 21;
                coords = [
                  { x: px - 24, y: y0 + 70 },
                  { x: px + 24, y: y0 + 70 },
                ];
              }
            } else if (n <= 4) {
              pFontSize = isLagna ? 14.4 : 15.6;
              degFontSize = isLagna ? 9.3 : 10.0;
              maxHalfW = 21;
              const startY = isLagna ? y0 + 57 : y0 + 48;
              const rowStep = isLagna ? 26 : 31;
              coords = planetsInSign.map((_, i) => {
                const pCol = i % 2;
                const pRow = Math.floor(i / 2);
                const rowCount = pRow === Math.floor((n - 1) / 2) && n % 2 === 1 ? 1 : 2;
                return {
                  x: rowCount === 1 ? px : px + (pCol === 0 ? -24 : 24),
                  y: startY + pRow * rowStep,
                };
              });
            } else if (n <= 6) {
              pFontSize = isLagna ? 12.2 : 13.4;
              degFontSize = isLagna ? 7.8 : 8.8;
              maxHalfW = 21;
              const startY = isLagna ? y0 + 48 : y0 + 41;
              const rowStep = isLagna ? 19 : 23;
              coords = planetsInSign.map((_, i) => {
                const pCol = i % 2;
                const pRow = Math.floor(i / 2);
                const rowCount = pRow === Math.floor((n - 1) / 2) && n % 2 === 1 ? 1 : 2;
                return {
                  x: rowCount === 1 ? px : px + (pCol === 0 ? -24 : 24),
                  y: startY + pRow * rowStep,
                };
              });
            } else {
              pFontSize = 11.2;
              degFontSize = 7.4;
              maxHalfW = 13.5;
              const startY = isLagna ? y0 + 48 : y0 + 41;
              const rowStep = isLagna ? 19 : 22;
              coords = planetsInSign.map((_, i) => {
                const pCol = i % 3;
                const pRow = Math.floor(i / 3);
                const dx = pCol === 0 ? -30 : pCol === 1 ? 0 : 30;
                return {
                  x: px + dx,
                  y: startY + pRow * rowStep,
                };
              });
            }

            return (
              <g key={sign}>
                <text
                  x={px}
                  y={y0 + 16}
                  textAnchor="middle"
                  fill="#6B21A8"
                  fontWeight={700}
                  className="font-bold"
                  fontSize="11"
                >
                  {S.sign(sign, lang)}
                </text>

                {isLagna && (
                  <g>
                    <rect
                      x={px - pillW / 2}
                      y={y0 + 20}
                      width={pillW}
                      height={14}
                      rx="7"
                      fill="#FFFFFF"
                      stroke="#D4AF37"
                      strokeWidth="1.2"
                    />
                    <text
                      x={px}
                      y={y0 + 30}
                      textAnchor="middle"
                      fill="#6E1414"
                      fontWeight={800}
                      className="font-extrabold"
                      fontSize="9.5"
                    >
                      {badgeText}
                    </text>
                  </g>
                )}

                {planetsInSign.map((p, i) => {
                  const natalShiftY = hasBoth && !isLagna ? -7 : hasBoth ? -4 : 0;
                  const { x: tx } = coords[i];
                  const ty = coords[i].y + natalShiftY;
                  const disp = getPlanetDisplay(view, p, sign, lang);
                  const { inner, outer } = disp.dualNature;
                  const innerStroke = INNER_CIRCLE_STROKE[inner];
                  const outerStroke = outer ? OUTER_BOX_STROKE[outer] : null;
                  const isDense = n >= 5;
                  const strokeW = compact || isDense ? 1.25 : 1.5;
                  const box = getSouthDualShapeBox(
                    ty,
                    disp.short,
                    disp.symbols,
                    pFontSize,
                    symbolScale,
                    maxHalfW,
                    n,
                    isLagna,
                    outer !== null
                  );

                  return (
                    <g key={p}>
                      {outerStroke && (
                        <rect
                          x={tx - box.outerHw}
                          y={box.cy - box.outerHh}
                          width={box.outerHw * 2}
                          height={box.outerHh * 2}
                          rx={3}
                          fill="none"
                          stroke={outerStroke}
                          strokeWidth={strokeW}
                        />
                      )}
                      {box.innerMode === 'circle' ? (
                        <circle
                          cx={tx}
                          cy={box.cy}
                          r={box.innerHh}
                          fill="none"
                          stroke={innerStroke}
                          strokeWidth={strokeW}
                        />
                      ) : (
                        <rect
                          x={tx - box.innerHw}
                          y={box.cy - box.innerHh}
                          width={box.innerHw * 2}
                          height={box.innerHh * 2}
                          rx={box.innerHh}
                          fill="none"
                          stroke={innerStroke}
                          strokeWidth={strokeW}
                        />
                      )}
                      {disp.degStr && (
                        <text
                          x={tx}
                          y={box.degY}
                          textAnchor="middle"
                          fill="#5C4B3B"
                          fontWeight={700}
                          className="font-bold"
                          fontSize={degFontSize}
                        >
                          {disp.degStr}
                        </text>
                      )}
                      <text
                        x={tx}
                        y={ty + 1.5}
                        textAnchor="middle"
                        fill={disp.color}
                        fontWeight={700}
                        className="font-bold"
                        fontSize={pFontSize}
                      >
                        {disp.short}
                        {disp.symbols ? (
                          <tspan
                            fontSize={pFontSize * symbolScale}
                            fontWeight={700}
                          >
                            {disp.symbols}
                          </tspan>
                        ) : null}
                      </text>
                    </g>
                  );
                })}

                {gocharView &&
                  gocharPlanetsInSign.length > 0 &&
                  (() => {
                    const gn = gocharPlanetsInSign.length;
                    const gFont = n === 0 ? (gn >= 4 ? 11.5 : 13.5) : gn >= 4 ? 8.6 : 9.6;
                    const gDegFont = n === 0 ? 8.0 : 6.6;
                    const cols = Math.min(gn, n === 0 ? 3 : 3);
                    const stepX = cols === 1 ? 0 : cols === 2 ? 36 : 29;
                    const baseY =
                      n === 0
                        ? isLagna
                          ? y0 + 62
                          : y0 + 54
                        : gn > 3
                        ? y0 + 73
                        : y0 + 82;
                    return gocharPlanetsInSign.map((gp, gi) => {
                      const row = Math.floor(gi / 3);
                      const col = gi % 3;
                      const rowLen = row === Math.floor((gn - 1) / 3) ? gn - row * 3 : 3;
                      const gx = px + (rowLen === 1 ? 0 : (col - (rowLen - 1) / 2) * stepX);
                      const gy = baseY + row * (n === 0 ? 22 : 16);
                      const gDisp = getGocharDisplay(gocharView, gp, lang);
                      return (
                        <GocharPlanetItemSvg
                          key={`gochar-${gp}`}
                          x={gx}
                          y={gy}
                          short={gDisp.short}
                          degStr={gDisp.degStr}
                          symbols={gDisp.symbols}
                          fontSize={gFont}
                          degFontSize={gDegFont}
                          maxHalfW={17}
                        />
                      );
                    });
                  })()}

                {showDrishti && drishtiBadges.length > 0 && (
                  <DrishtiTargetBadgesSvg
                    badges={drishtiBadges}
                    cx={px}
                    y={y0 + 92}
                    maxWidth={88}
                    lang={lang}
                    selectedPlanets={activeDrishtiPlanets}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {!compact && (
        <ChartOverlayLegends
          lang={lang}
          view={view}
          showGochar={Boolean(gocharView)}
          showDrishti={showDrishti}
          drishtiMode={drishtiMode}
          selectedDrishtiPlanets={selectedDrishtiPlanets}
          onChangeDrishtiMode={onChangeDrishtiMode}
          onToggleDrishtiPlanet={onToggleDrishtiPlanet}
          onStepDrishtiPlanet={onStepDrishtiPlanet}
          onSelectAllDrishtiPlanets={onSelectAllDrishtiPlanets}
          onClearDrishtiPlanets={onClearDrishtiPlanets}
        />
      )}

      {!compact && (
        <div className="w-full max-w-[380px] mt-1.5 text-center space-y-1">
          <div className="text-[9.5px] sm:text-[10.5px] text-[#5C4B3B] font-medium leading-tight">
            {tr(
              lang,
              '* वक्री · ^ अस्त · □ वर्गोत्तम · ↑ उच्च · ↓ नीच',
              '* Retro · ^ Combust · □ Vargottama · ↑ Exalted · ↓ Debilitated'
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[9.5px] sm:text-[10.5px] font-semibold">
            <span className="inline-flex items-center gap-1 text-[#15803D]">
              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
              {tr(lang, 'स्वगृह', 'Own')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
              <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />
              {tr(lang, 'मित्र', 'Friend')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#B45309]">
              <span className="w-2 h-2 rounded-full bg-[#EAB308]" />
              {tr(lang, 'सम', 'Neutral')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#DC2626]">
              <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
              {tr(lang, 'शत्रु', 'Enemy')}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[9.5px] sm:text-[10.5px] font-semibold">
            <span className="inline-flex items-center gap-1 text-[#16a34a]">
              <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#16a34a] inline-block" />
              {tr(lang, 'शुभ', 'Shubh')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#dc2626]">
              <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#dc2626] inline-block" />
              {tr(lang, 'अशुभ', 'Ashubh')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#B45309]">
              <span className="w-2.5 h-2.5 rounded-full border-[1.5px] border-[#eab308] inline-block" />
              {tr(lang, 'सम', 'Neutral')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#16a34a]">
              <span className="w-2.5 h-2.5 rounded-[2.5px] border-[1.5px] border-[#16a34a] inline-block" />
              {tr(lang, 'कारक', 'Karak')}
            </span>
            <span className="inline-flex items-center gap-1 text-[#dc2626]">
              <span className="w-2.5 h-2.5 rounded-[2.5px] border-[1.5px] border-[#dc2626] inline-block" />
              {tr(lang, 'मारक', 'Marak')}
            </span>
          </div>
          <div className="text-[9px] sm:text-[10px] text-[#5C4B3B] font-medium leading-tight">
            {tr(
              lang,
              '(गोला = शुभ/अशुभ/सम, बाहरी बॉक्स = कारक/मारक — दोनों होने पर गोले के बाहर बॉक्स दिखेगा)',
              '(Circle = Nature, Outer Box = Karak/Marak — nested when both apply)'
            )}
          </div>
        </div>
      )}
    </div>
  );
};
