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

interface EastChartProps {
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
  own: '#15803D',
  friend: '#1D4ED8',
  neutral: '#B45309',
  enemy: '#DC2626',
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

function getDualBox(
  ty: number,
  short: string,
  symbols: string,
  pFontSize: number,
  symbolScale: number,
  maxHalfW: number,
  planetCount: number,
  hasOuterBox: boolean
) {
  const isDense = planetCount >= 4;
  const baselineY = ty + 1.2;
  const cy = baselineY - pFontSize * 0.28;
  const hh = pFontSize * (isDense ? 0.46 : 0.52);
  const boxGap = hasOuterBox ? (isDense ? 1.4 : 1.9) : 0;
  const innerMaxHalfW = Math.max(7, maxHalfW - boxGap);

  const isSingleChar = short.length === 1;
  const isHindi = /[\u0900-\u097F]/.test(short);
  const baseW = isHindi
    ? isSingleChar
      ? pFontSize * 0.72
      : pFontSize * 1.05
    : pFontSize * 1.02;
  const symW = symbols.length * pFontSize * symbolScale * 0.4;
  const padX = isDense ? 3.2 : 4.8;
  const neededHw = (baseW + symW + padX) / 2;

  const innerHw = Math.min(innerMaxHalfW, Math.max(hh * 1.02, neededHw));
  const innerHh = Math.min(innerHw, hh * (isDense ? 0.96 : 1.02));
  const innerMode: 'circle' | 'oval' = Math.abs(innerHw - innerHh) < 0.6 ? 'circle' : 'oval';
  const outerHw = Math.min(maxHalfW, innerHw + boxGap);
  const outerHh = innerHh + boxGap;
  const degGap = isDense ? 1.1 : 1.7;
  const degY = cy - (hasOuterBox ? outerHh : innerHh) - degGap;

  return { cy, innerMode, innerHw, innerHh, outerHw, outerHh, degY };
}

/**
 * Authentic East Indian / Bengali (पूर्वी भारतीय) Kundli Chakra:
 * Fixed Signs 1..12 counter-clockwise around a 3x3 grid with diagonally split corners.
 */
export const EastChart: React.FC<EastChartProps> = ({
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
  const pad = 4;
  const c1 = 136;
  const c2 = 264;
  const max = size - pad; // 396
  const uid = useId().replace(/:/g, '');
  const badgeText = centerBadge ?? tr(lang, 'ल', 'Asc');
  const pillW = Math.max(24, badgeText.length * 7 + 10);

  const activeDrishtiPlanets: Planet[] | null =
    drishtiMode === 'all'
      ? null
      : drishtiMode === 'single'
      ? [selectedDrishtiPlanets[0] ?? Planet.sun]
      : selectedDrishtiPlanets;

  // Anchor coordinates for each sign 1..12 in East Indian layout
  type SignZone = {
    type: 'box' | 'tri';
    cx: number;
    cy: number;
    signPos: [number, number];
    badgePos: [number, number];
  };

  const zones: Record<number, SignZone> = {
    // 1: Top-Center box
    1: { type: 'box', cx: 200, cy: 76, signPos: [200, 21], badgePos: [200, 34] },
    // 2: Top-Left upper-right triangle
    2: { type: 'tri', cx: 88, cy: 48, signPos: [108, 19], badgePos: [62, 19] },
    // 3: Top-Left lower-left triangle
    3: { type: 'tri', cx: 48, cy: 88, signPos: [26, 125], badgePos: [26, 56] },
    // 4: Mid-Left box
    4: { type: 'box', cx: 70, cy: 204, signPos: [70, 151], badgePos: [70, 165] },
    // 5: Bottom-Left upper-left triangle
    5: { type: 'tri', cx: 48, cy: 312, signPos: [26, 282], badgePos: [26, 346] },
    // 6: Bottom-Left lower-right triangle
    6: { type: 'tri', cx: 88, cy: 356, signPos: [106, 386], badgePos: [58, 386] },
    // 7: Bottom-Center box
    7: { type: 'box', cx: 200, cy: 334, signPos: [200, 282], badgePos: [200, 296] },
    // 8: Bottom-Right lower-left triangle
    8: { type: 'tri', cx: 312, cy: 356, signPos: [294, 386], badgePos: [342, 386] },
    // 9: Bottom-Right upper-right triangle
    9: { type: 'tri', cx: 352, cy: 312, signPos: [374, 282], badgePos: [374, 346] },
    // 10: Mid-Right box
    10: { type: 'box', cx: 330, cy: 204, signPos: [330, 151], badgePos: [330, 165] },
    // 11: Top-Right lower-right triangle
    11: { type: 'tri', cx: 352, cy: 88, signPos: [374, 125], badgePos: [374, 56] },
    // 12: Top-Right upper-left triangle
    12: { type: 'tri', cx: 312, cy: 48, signPos: [292, 19], badgePos: [338, 19] },
  };

  const drishtiData = useMemo(
    () => (showDrishti ? computeDrishtiOverlay(view) : null),
    [showDrishti, view]
  );

  const signCenters = useMemo(() => {
    const map: Record<number, [number, number]> = {};
    for (let s = 1; s <= 12; s++) {
      map[s] = [zones[s].cx, zones[s].cy];
    }
    return map;
  }, []);

  const getPlanetCoords = (sign: number, n: number, isLagna: boolean) => {
    const z = zones[sign];
    if (z.type === 'box') {
      const topOffset = isLagna ? 12 : 4;
      const baseY = z.cy + topOffset;
      if (n === 1) {
        return {
          pFont: compact ? 16.5 : 17.8,
          dFont: compact ? 10.2 : 11.0,
          maxHalfW: 34,
          coords: [{ x: z.cx, y: baseY }],
        };
      }
      if (n === 2) {
        return {
          pFont: compact ? 15.2 : 16.4,
          dFont: compact ? 9.6 : 10.4,
          maxHalfW: 24,
          coords: [
            { x: z.cx - 28, y: baseY },
            { x: z.cx + 28, y: baseY },
          ],
        };
      }
      if (n <= 4) {
        return {
          pFont: 13.8,
          dFont: 8.8,
          maxHalfW: 22,
          coords: Array.from({ length: n }, (_, i) => ({
            x: n === 3 && i === 2 ? z.cx : z.cx + (i % 2 === 0 ? -27 : 27),
            y: baseY - 11 + Math.floor(i / 2) * 28,
          })),
        };
      }
      return {
        pFont: 11.4,
        dFont: 7.4,
        maxHalfW: 16,
        coords: Array.from({ length: n }, (_, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          return {
            x: z.cx + (col - 1) * 34,
            y: baseY - 14 + row * 22,
          };
        }),
      };
    }

    // Triangular corner zones
    if (n === 1) {
      return {
        pFont: compact ? 14.5 : 15.6,
        dFont: compact ? 9.2 : 9.8,
        maxHalfW: 24,
        coords: [{ x: z.cx, y: z.cy + 4 }],
      };
    }
    if (n === 2) {
      const horizontal = sign === 2 || sign === 6 || sign === 8 || sign === 12;
      return {
        pFont: 13.4,
        dFont: 8.5,
        maxHalfW: 18,
        coords: horizontal
          ? [
              { x: z.cx - 21, y: z.cy + 4 },
              { x: z.cx + 21, y: z.cy + 4 },
            ]
          : [
              { x: z.cx, y: z.cy - 10 },
              { x: z.cx, y: z.cy + 16 },
            ],
      };
    }
    if (n <= 4) {
      return {
        pFont: 11.4,
        dFont: 7.5,
        maxHalfW: 15,
        coords: Array.from({ length: n }, (_, i) => ({
          x: n === 3 && i === 2 ? z.cx : z.cx + (i % 2 === 0 ? -19 : 19),
          y: z.cy - 8 + Math.floor(i / 2) * 21,
        })),
      };
    }
    return {
      pFont: 10.2,
      dFont: 6.8,
      maxHalfW: 12,
      coords: Array.from({ length: n }, (_, i) => ({
        x: z.cx + ((i % 3) - 1) * 24,
        y: z.cy - 10 + Math.floor(i / 3) * 19,
      })),
    };
  };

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
          {showDrishti && <DrishtiSvgDefs prefix={`east-${uid}`} />}
          <rect width={size} height={size} fill="#FFFDF9" />
          <rect
            x={pad}
            y={pad}
            width={size - pad * 2}
            height={size - pad * 2}
            fill="none"
            stroke="#D4AF37"
            strokeWidth="3"
            rx="4"
          />

          {/* Outer 3x3 Orthogonal Grid Lines */}
          <line x1={c1} y1={pad} x2={c1} y2={max} stroke="#D4AF37" strokeWidth="2" />
          <line x1={c2} y1={pad} x2={c2} y2={max} stroke="#D4AF37" strokeWidth="2" />
          <line x1={pad} y1={c1} x2={max} y2={c1} stroke="#D4AF37" strokeWidth="2" />
          <line x1={pad} y1={c2} x2={max} y2={c2} stroke="#D4AF37" strokeWidth="2" />

          {/* Corner Diagonals splitting each corner square into 2 Rashi triangles */}
          <line x1={pad} y1={pad} x2={c1} y2={c1} stroke="#D4AF37" strokeWidth="1.8" />
          <line x1={max} y1={pad} x2={c2} y2={c1} stroke="#D4AF37" strokeWidth="1.8" />
          <line x1={pad} y1={max} x2={c1} y2={c2} stroke="#D4AF37" strokeWidth="1.8" />
          <line x1={c2} y1={c2} x2={max} y2={max} stroke="#D4AF37" strokeWidth="1.8" />

          {/* Center Stamp */}
          <rect
            x={c1 + 5}
            y={c1 + 5}
            width={c2 - c1 - 10}
            height={c2 - c1 - 10}
            fill="rgba(212, 175, 55, 0.10)"
            stroke="#D4AF37"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            rx="6"
          />
          <text
            x={size / 2}
            y={size / 2 - 5}
            textAnchor="middle"
            fill="#6E1414"
            fontWeight={700}
            className="font-bold"
            fontSize="12.5"
          >
            {tr(lang, 'सम्पूर्णा चक्र', 'Sampurna Chakra')}
          </text>
          <text
            x={size / 2}
            y={size / 2 + 13}
            textAnchor="middle"
            fill="#6B21A8"
            className="font-medium"
            fontSize="10"
          >
            {S.t('style_east', lang)}
          </text>

          {drishtiData && (
            <DrishtiSvgLines
              edges={drishtiData.edges}
              signCenters={signCenters}
              selectedPlanets={activeDrishtiPlanets}
              prefix={`east-${uid}`}
            />
          )}

          {Array.from({ length: 12 }, (_, idx) => {
            const sign = idx + 1;
            const z = zones[sign];
            const isLagna = sign === view.lagnaSign;
            const planetsInSign = Object.entries(view.signs)
              .filter(([, s]) => s === sign)
              .map(([p]) => p as Planet);

            const gocharPlanetsInSign = gocharView
              ? Object.entries(gocharView.signs)
                  .filter(([, s]) => s === sign)
                  .map(([p]) => p as Planet)
              : [];

            const hasBoth = planetsInSign.length > 0 && gocharPlanetsInSign.length > 0;
            const layout = getPlanetCoords(sign, planetsInSign.length, isLagna);
            const symbolScale = planetsInSign.length <= 2 ? 0.92 : 0.84;
            const drishtiBadges = drishtiData?.byTargetSign[sign] ?? [];
            const drishtiAnchor: [number, number, number] =
              sign === 1
                ? [200, 126, 110]
                : sign === 4
                ? [70, 254, 110]
                : sign === 7
                ? [200, 386, 110]
                : sign === 10
                ? [330, 254, 110]
                : sign === 2
                ? [102, 34, 52]
                : sign === 3
                ? [28, 108, 44]
                : sign === 5
                ? [28, 294, 44]
                : sign === 6
                ? [102, 368, 52]
                : sign === 8
                ? [298, 368, 52]
                : sign === 9
                ? [372, 294, 44]
                : sign === 11
                ? [372, 108, 44]
                : [298, 34, 52];

            return (
              <g key={sign}>
                <text
                  x={z.signPos[0]}
                  y={z.signPos[1]}
                  textAnchor="middle"
                  fill="#6B21A8"
                  fontWeight={700}
                  className="font-bold"
                  fontSize={z.type === 'box' ? '10.5' : '9.5'}
                >
                  {z.type === 'box' ? S.sign(sign, lang) : `${sign}·${S.sign(sign, lang).slice(0, 3)}`}
                </text>

                {isLagna && (
                  <g>
                    <rect
                      x={z.badgePos[0] - pillW / 2}
                      y={z.badgePos[1] - 9}
                      width={pillW}
                      height={13}
                      rx="6.5"
                      fill="#FFFFFF"
                      stroke="#D4AF37"
                      strokeWidth="1.2"
                    />
                    <text
                      x={z.badgePos[0]}
                      y={z.badgePos[1] + 0.5}
                      textAnchor="middle"
                      fill="#6E1414"
                      fontWeight={800}
                      className="font-extrabold"
                      fontSize="9"
                    >
                      {badgeText}
                    </text>
                  </g>
                )}

                {planetsInSign.map((p, i) => {
                  const ptRaw = layout.coords[i] ?? { x: z.cx, y: z.cy };
                  const pt = {
                    x: ptRaw.x,
                    y: ptRaw.y + (hasBoth && z.type === 'box' ? -8 : hasBoth ? -5 : 0),
                  };
                  const disp = getPlanetDisplay(view, p, sign, lang);
                  const { inner, outer } = disp.dualNature;
                  const innerStroke = INNER_CIRCLE_STROKE[inner];
                  const outerStroke = outer ? OUTER_BOX_STROKE[outer] : null;
                  const isDense = planetsInSign.length >= 4;
                  const strokeW = compact || isDense ? 1.15 : 1.4;
                  const box = getDualBox(
                    pt.y,
                    disp.short,
                    disp.symbols,
                    layout.pFont,
                    symbolScale,
                    layout.maxHalfW,
                    planetsInSign.length,
                    outer !== null
                  );

                  return (
                    <g key={p}>
                      {outerStroke && (
                        <rect
                          x={pt.x - box.outerHw}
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
                          cx={pt.x}
                          cy={box.cy}
                          r={box.innerHh}
                          fill="none"
                          stroke={innerStroke}
                          strokeWidth={strokeW}
                        />
                      ) : (
                        <rect
                          x={pt.x - box.innerHw}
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
                          x={pt.x}
                          y={box.degY}
                          textAnchor="middle"
                          fill="#5C4B3B"
                          fontWeight={700}
                          className="font-bold"
                          fontSize={layout.dFont}
                        >
                          {disp.degStr}
                        </text>
                      )}
                      <text
                        x={pt.x}
                        y={pt.y + 1.2}
                        textAnchor="middle"
                        fill={disp.color}
                        fontWeight={700}
                        className="font-bold"
                        fontSize={layout.pFont}
                      >
                        {disp.short}
                        {disp.symbols ? (
                          <tspan fontSize={layout.pFont * symbolScale} fontWeight={700}>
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
                    if (planetsInSign.length === 0) {
                      const gCoords = getPlanetCoords(sign, gn, isLagna);
                      return gocharPlanetsInSign.map((gp, gi) => {
                        const pt = gCoords.coords[gi] ?? { x: z.cx, y: z.cy };
                        const gDisp = getGocharDisplay(gocharView, gp, lang);
                        return (
                          <GocharPlanetItemSvg
                            key={`gochar-${gp}`}
                            x={pt.x}
                            y={pt.y}
                            short={gDisp.short}
                            degStr={gDisp.degStr}
                            symbols={gDisp.symbols}
                            fontSize={Math.max(9.5, gCoords.pFont * 0.85)}
                            degFontSize={Math.max(6.8, gCoords.dFont * 0.88)}
                            maxHalfW={gCoords.maxHalfW}
                          />
                        );
                      });
                    }
                    const cols = z.type === 'box' ? Math.min(gn, 3) : Math.min(gn, 2);
                    const stepX = z.type === 'box' ? (cols === 2 ? 36 : 30) : 22;
                    const baseY = z.type === 'box' ? z.cy + 28 : z.cy + 20;
                    return gocharPlanetsInSign.map((gp, gi) => {
                      const row = Math.floor(gi / cols);
                      const col = gi % cols;
                      const rowLen = row === Math.floor((gn - 1) / cols) ? gn - row * cols : cols;
                      const gx = z.cx + (rowLen === 1 ? 0 : (col - (rowLen - 1) / 2) * stepX);
                      const gy = baseY + row * 15;
                      const gDisp = getGocharDisplay(gocharView, gp, lang);
                      return (
                        <GocharPlanetItemSvg
                          key={`gochar-${gp}`}
                          x={gx}
                          y={gy}
                          short={gDisp.short}
                          degStr={gDisp.degStr}
                          symbols={gDisp.symbols}
                          fontSize={z.type === 'box' ? 9.4 : 8.4}
                          degFontSize={z.type === 'box' ? 6.5 : 6.0}
                          maxHalfW={z.type === 'box' ? 16 : 13}
                        />
                      );
                    });
                  })()}

                {showDrishti && drishtiBadges.length > 0 && (
                  <DrishtiTargetBadgesSvg
                    badges={drishtiBadges}
                    cx={drishtiAnchor[0]}
                    y={drishtiAnchor[1]}
                    maxWidth={drishtiAnchor[2]}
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
        </div>
      )}
    </div>
  );
};
