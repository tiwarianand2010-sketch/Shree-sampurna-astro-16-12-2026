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

interface NorthChartProps {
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
  neutral: '#B45309', // Amber/Yellow: Neutral sign (high contrast on cream)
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

function getDualShapeBox(
  itemY: number,
  short: string,
  symbols: string,
  planetFont: number,
  symbolScale: number,
  maxHalfW: number,
  planetCount: number,
  hasOuterBox: boolean
) {
  const isMultiRow = planetCount >= 3;
  const isDense = planetCount >= 5;
  const baselineY = itemY + 1.5;
  const cy = baselineY - planetFont * 0.28;
  const hh = planetFont * (isDense ? 0.49 : isMultiRow ? 0.53 : 0.56);
  const boxGap = hasOuterBox ? (isDense ? 1.8 : isMultiRow ? 2.1 : 2.4) : 0;
  const innerMaxHalfW = Math.max(8, maxHalfW - boxGap);

  const isSingleChar = short.length === 1;
  const isHindi = /[\u0900-\u097F]/.test(short);
  const baseW = isHindi
    ? isSingleChar
      ? planetFont * 0.72
      : planetFont * 1.1
    : planetFont * 1.06;
  const symW = symbols.length * planetFont * symbolScale * 0.42;
  const padX = isDense ? 4.0 : 5.6;
  const neededHw = (baseW + symW + padX) / 2;

  let innerMode: 'circle' | 'oval' = 'circle';
  let innerHw: number;
  let innerHh: number;

  if (!isMultiRow && neededHw <= hh * 1.38) {
    const r = Math.min(innerMaxHalfW, Math.max(hh * 1.04, neededHw));
    innerMode = 'circle';
    innerHw = r;
    innerHh = r;
  } else if (!isDense && neededHw <= hh * 1.18) {
    const r = Math.min(innerMaxHalfW, Math.max(hh * 1.02, neededHw));
    innerMode = 'circle';
    innerHw = r;
    innerHh = r;
  } else {
    innerHw = Math.min(innerMaxHalfW, Math.max(hh * 1.02, neededHw));
    innerHh = Math.min(innerHw, hh * (isDense ? 1.0 : 1.05));
    innerMode = Math.abs(innerHw - innerHh) < 0.6 ? 'circle' : 'oval';
  }

  const outerHw = Math.min(maxHalfW, innerHw + boxGap);
  const outerHh = innerHh + boxGap;
  const degGap = isDense ? 1.4 : isMultiRow ? 1.8 : 2.2;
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

export const NorthChart: React.FC<NorthChartProps> = ({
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
  const uid = useId().replace(/:/g, '');
  const badgeText = centerBadge ?? tr(lang, 'ल', 'Asc');

  const activeDrishtiPlanets: Planet[] | null =
    drishtiMode === 'all'
      ? null
      : drishtiMode === 'single'
      ? [selectedDrishtiPlanets[0] ?? Planet.sun]
      : selectedDrishtiPlanets;

  const drishtiData = useMemo(
    () => (showDrishti ? computeDrishtiOverlay(view) : null),
    [showDrishti, view]
  );

  const signCenters = useMemo(() => {
    const map: Record<number, [number, number]> = {};
    for (let h = 1; h <= 12; h++) {
      const sign = ((view.lagnaSign + h - 2) % 12) + 1;
      if (h === 1) map[sign] = [200, 106];
      else if (h === 4) map[sign] = [102, 200];
      else if (h === 7) map[sign] = [200, 300];
      else if (h === 10) map[sign] = [298, 200];
      else if (h === 2) map[sign] = [102, 50];
      else if (h === 12) map[sign] = [298, 50];
      else if (h === 6) map[sign] = [102, 350];
      else if (h === 8) map[sign] = [298, 350];
      else if (h === 3) map[sign] = [44, 102];
      else if (h === 5) map[sign] = [44, 298];
      else if (h === 9) map[sign] = [356, 298];
      else map[sign] = [356, 102];
    }
    return map;
  }, [view.lagnaSign]);

  const getHouseLayout = (h: number, planets: Planet[]) => {
    const isDiamond = h === 1 || h === 4 || h === 7 || h === 10;
    const n = planets.length;

    if (isDiamond) {
      // Diamonds: H1 (top), H4 (left), H7 (bottom), H10 (right)
      const cx = h === 4 ? 102 : h === 10 ? 298 : 200;
      const topY = h === 1 ? 26 : h === 7 ? 226 : 126;
      const signPos: [number, number] = [cx, topY];
      const badgePos: [number, number] | null = h === 1 ? [cx, topY + 18] : null;
      const cy = h === 1 ? 112 : h === 7 ? 302 : 202;

      let items: { p: Planet; x: number; y: number }[] = [];
      let planetFont = 19.5;
      let degFont = 12.2;
      let maxHalfW = 46;

      if (n <= 2) {
        planetFont = compact ? 18.2 : 19.8;
        degFont = compact ? 11.4 : 12.4;
        maxHalfW = 46;
        const rowStep = 39;
        const startY = cy - ((n - 1) * rowStep) / 2 + 4;
        items = planets.map((p, i) => ({
          p,
          x: cx,
          y: startY + i * rowStep,
        }));
      } else if (n <= 4) {
        planetFont = compact ? 15.8 : 16.8;
        degFont = compact ? 10.0 : 10.6;
        maxHalfW = 34;
        const rows = Math.ceil(n / 2);
        const rowStep = 36;
        const startY = cy - ((rows - 1) * rowStep) / 2 + 4;
        items = planets.map((p, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const rowItems = row === rows - 1 && n % 2 === 1 ? 1 : 2;
          return {
            p,
            x: rowItems === 1 ? cx : cx + (col === 0 ? -38 : 38),
            y: startY + row * rowStep,
          };
        });
      } else if (n <= 6) {
        planetFont = 14.2;
        degFont = 9.2;
        maxHalfW = 30;
        const dCy = h === 1 ? 105 : cy;
        const rows = Math.ceil(n / 2);
        const rowStep = 28;
        const startY = dCy - ((rows - 1) * rowStep) / 2 + 3;
        items = planets.map((p, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const rowItems = row === rows - 1 && n % 2 === 1 ? 1 : 2;
          return {
            p,
            x: rowItems === 1 ? cx : cx + (col === 0 ? -34 : 34),
            y: startY + row * rowStep,
          };
        });
      } else {
        planetFont = 12.8;
        degFont = 8.4;
        maxHalfW = 18;
        const dCy = h === 1 ? 105 : cy;
        const rows = Math.ceil(n / 3);
        const rowStep = 24;
        const startY = dCy - ((rows - 1) * rowStep) / 2 + 3;
        items = planets.map((p, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const dx = col === 0 ? -40 : col === 1 ? 0 : 40;
          return { p, x: cx + dx, y: startY + row * rowStep };
        });
      }

      return { signPos, badgePos, items, planetFont, degFont, maxHalfW };
    }

    // Top & Bottom Triangles: H2 (top-left), H12 (top-right), H6 (bot-left), H8 (bot-right)
    if (h === 2 || h === 12 || h === 6 || h === 8) {
      const cx = h === 2 || h === 6 ? 102 : 298;
      const isTop = h === 2 || h === 12;
      const signPos: [number, number] = [cx, isTop ? 88 : 323];

      let items: { p: Planet; x: number; y: number }[] = [];
      let planetFont = 18.2;
      let degFont = 11.4;
      let maxHalfW = 42;

      if (n === 1) {
        planetFont = compact ? 17.5 : 18.8;
        degFont = compact ? 11.0 : 11.8;
        maxHalfW = 42;
        items = [{ p: planets[0], x: cx, y: isTop ? 49 : 362 }];
      } else if (n === 2) {
        planetFont = compact ? 16.6 : 17.8;
        degFont = compact ? 10.4 : 11.2;
        maxHalfW = 31;
        const y = isTop ? 42 : 368;
        items = [
          { p: planets[0], x: cx - 35, y },
          { p: planets[1], x: cx + 35, y },
        ];
      } else if (n === 3) {
        // Wide base gets 2 planets, narrower inner center gets 1 planet
        planetFont = 15.6;
        degFont = 10.0;
        maxHalfW = 32;
        const wideY = isTop ? 33 : 377;
        const innerY = isTop ? 61 : 349;
        items = [
          { p: planets[0], x: cx - 38, y: wideY },
          { p: planets[1], x: cx + 38, y: wideY },
          { p: planets[2], x: cx, y: innerY },
        ];
      } else if (n === 4) {
        // 3 on wide base row + 1 on narrower row
        planetFont = 14.8;
        degFont = 9.5;
        maxHalfW = 20.5;
        const wideY = isTop ? 31 : 379;
        const innerY = isTop ? 59 : 351;
        items = [
          { p: planets[0], x: cx - 46, y: wideY },
          { p: planets[1], x: cx, y: wideY },
          { p: planets[2], x: cx + 46, y: wideY },
          { p: planets[3], x: cx, y: innerY },
        ];
      } else if (n <= 6) {
        // 4 on wide base row + up to 2 on narrower row
        planetFont = 13.2;
        degFont = 8.6;
        maxHalfW = 15.5;
        const wideY = isTop ? 28 : 381;
        const innerY = isTop ? 55 : 353;
        items = planets.map((p, i) => {
          if (i < 4) {
            const offsets = [-52, -18, 18, 52];
            return { p, x: cx + offsets[i], y: wideY };
          }
          const innerCount = n - 4;
          const dx = innerCount === 1 ? 0 : i === 4 ? -22 : 22;
          return { p, x: cx + dx, y: innerY };
        });
      } else {
        planetFont = 11.6;
        degFont = 7.8;
        maxHalfW = 15;
        const y1 = isTop ? 25 : 384;
        const y2 = isTop ? 48 : 361;
        const y3 = isTop ? 69 : 340;
        items = planets.map((p, i) => {
          if (i < 4) {
            const offsets = [-52, -18, 18, 52];
            return { p, x: cx + offsets[i], y: y1 };
          }
          if (i < 7) {
            const offsets = [-30, 0, 30];
            return { p, x: cx + offsets[i - 4], y: y2 };
          }
          const rem = n - 7;
          const dx = rem === 1 ? 0 : i === 7 ? -18 : 18;
          return { p, x: cx + dx, y: y3 };
        });
      }

      return { signPos, badgePos: null, items, planetFont, degFont, maxHalfW };
    }

    // Side Triangles: H3 (upper-left), H5 (lower-left), H9 (lower-right), H11 (upper-right)
    const isLeft = h === 3 || h === 5;
    const cy = h === 3 || h === 11 ? 102 : 298;
    const signPos: [number, number] = [isLeft ? 87 : 313, cy + 4];

    let items: { p: Planet; x: number; y: number }[] = [];
    let planetFont = 17.5;
    let degFont = 11.0;
    let maxHalfW = 25;

    if (n === 1) {
      planetFont = compact ? 17.0 : 18.0;
      degFont = compact ? 10.6 : 11.4;
      maxHalfW = 26;
      items = [{ p: planets[0], x: isLeft ? 36 : 364, y: cy + 5 }];
    } else if (n === 2) {
      planetFont = compact ? 16.2 : 17.4;
      degFont = compact ? 10.2 : 11.0;
      maxHalfW = 25;
      const x = isLeft ? 34 : 366;
      items = [
        { p: planets[0], x, y: cy - 15 },
        { p: planets[1], x, y: cy + 23 },
      ];
    } else if (n === 3) {
      // Tall outer edge comfortably stacks 3 planets without horizontal squeeze
      planetFont = 15.0;
      degFont = 9.8;
      maxHalfW = 24;
      const x = isLeft ? 33 : 367;
      items = [
        { p: planets[0], x, y: cy - 28 },
        { p: planets[1], x, y: cy + 5 },
        { p: planets[2], x, y: cy + 38 },
      ];
    } else if (n <= 6) {
      // 2-column vertical split: 3 in outer column, remaining 1..3 in inner column
      planetFont = 13.0;
      degFont = 8.6;
      maxHalfW = 16;
      const outerX = isLeft ? 24 : 376;
      const innerX = isLeft ? 60 : 340;
      const outerCount = 3;
      const innerCount = n - outerCount;
      items = planets.map((p, i) => {
        if (i < outerCount) {
          const rowStep = 33;
          const startY = cy - ((outerCount - 1) * rowStep) / 2 + 4;
          return { p, x: outerX, y: startY + i * rowStep };
        }
        const innerIdx = i - outerCount;
        const rowStep = innerCount === 3 ? 27 : 32;
        const startY = cy - ((innerCount - 1) * rowStep) / 2 + 4;
        return { p, x: innerX, y: startY + innerIdx * rowStep };
      });
    } else {
      planetFont = 11.6;
      degFont = 7.8;
      maxHalfW = 15;
      const outerX = isLeft ? 22 : 378;
      const innerX = isLeft ? 58 : 342;
      const outerCount = 4;
      const innerCount = n - outerCount;
      items = planets.map((p, i) => {
        if (i < outerCount) {
          const rowStep = 27;
          const startY = cy - ((outerCount - 1) * rowStep) / 2 + 4;
          return { p, x: outerX, y: startY + i * rowStep };
        }
        const innerIdx = i - outerCount;
        const rowStep = innerCount >= 4 ? 23 : 26;
        const startY = cy - ((innerCount - 1) * rowStep) / 2 + 4;
        return { p, x: innerX, y: startY + innerIdx * rowStep };
      });
    }

    return { signPos, badgePos: null, items, planetFont, degFont, maxHalfW };
  };

  const pillW = Math.max(28, badgeText.length * 8 + 12);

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
          {showDrishti && <DrishtiSvgDefs prefix={`north-${uid}`} />}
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
          <line x1={4} y1={4} x2={size - 4} y2={size - 4} stroke="#D4AF37" strokeWidth="2" />
          <line x1={size - 4} y1={4} x2={4} y2={size - 4} stroke="#D4AF37" strokeWidth="2" />
          <polygon
            points={`${size / 2},4 ${size - 4},${size / 2} ${size / 2},${size - 4} 4,${size / 2}`}
            fill="rgba(212, 175, 55, 0.08)"
            stroke="#D4AF37"
            strokeWidth="2.5"
          />

          {drishtiData && (
            <DrishtiSvgLines
              edges={drishtiData.edges}
              signCenters={signCenters}
              selectedPlanets={activeDrishtiPlanets}
              prefix={`north-${uid}`}
            />
          )}

          {Array.from({ length: 12 }, (_, idx) => {
            const h = idx + 1;
            const sign = ((view.lagnaSign + h - 2) % 12) + 1;
            const planetsInSign = Object.entries(view.signs)
              .filter(([_, s]) => s === sign)
              .map(([p]) => p as Planet);

            const gocharPlanetsInSign = gocharView
              ? Object.entries(gocharView.signs)
                  .filter(([_, s]) => s === sign)
                  .map(([p]) => p as Planet)
              : [];

            const hasBoth = planetsInSign.length > 0 && gocharPlanetsInSign.length > 0;
            const layout = getHouseLayout(h, planetsInSign);
            const symbolScale = planetsInSign.length <= 2 ? 0.94 : 0.86;

            // Compute compact non-overlapping coordinates for Gochar planets in this house
            const getGocharOverlayCoords = () => {
              if (gocharPlanetsInSign.length === 0) return { font: 11, degFont: 7.5, maxHalfW: 20, items: [] as { p: Planet; x: number; y: number }[] };
              if (planetsInSign.length === 0) {
                const gLayout = getHouseLayout(h, gocharPlanetsInSign);
                return {
                  font: Math.max(10.5, gLayout.planetFont * 0.86),
                  degFont: Math.max(7.2, gLayout.degFont * 0.88),
                  maxHalfW: gLayout.maxHalfW,
                  items: gLayout.items,
                };
              }
              const gn = gocharPlanetsInSign.length;
              const isDiamond = h === 1 || h === 4 || h === 7 || h === 10;
              if (isDiamond) {
                const cx = h === 4 ? 102 : h === 10 ? 298 : 200;
                const baseY = h === 1 ? 155 : h === 7 ? 355 : 249;
                const cols = Math.min(gn, 3);
                const stepX = cols === 1 ? 0 : cols === 2 ? 42 : 34;
                return {
                  font: gn >= 4 ? 9.5 : 10.5,
                  degFont: 7.0,
                  maxHalfW: 19,
                  items: gocharPlanetsInSign.map((p, i) => {
                    const row = Math.floor(i / 3);
                    const col = i % 3;
                    const rowLen = row === Math.floor((gn - 1) / 3) ? gn - row * 3 : 3;
                    const xOff = rowLen === 1 ? 0 : (col - (rowLen - 1) / 2) * stepX;
                    return { p, x: cx + xOff, y: baseY + row * 20 };
                  }),
                };
              }
              if (h === 2 || h === 12 || h === 6 || h === 8) {
                const cx = h === 2 || h === 6 ? 102 : 298;
                const isTop = h === 2 || h === 12;
                const baseY = isTop ? 67 : 342;
                const stepX = gn <= 2 ? 34 : 26;
                return {
                  font: gn >= 3 ? 9.0 : 9.8,
                  degFont: 6.6,
                  maxHalfW: 16,
                  items: gocharPlanetsInSign.map((p, i) => {
                    const xOff = gn === 1 ? 0 : (i - (gn - 1) / 2) * stepX;
                    return { p, x: cx + xOff, y: baseY };
                  }),
                };
              }
              // Side triangles (3, 5, 9, 11)
              const isLeft = h === 3 || h === 5;
              const cy = h === 3 || h === 11 ? 102 : 298;
              const gx = isLeft ? 64 : 336;
              return {
                font: gn >= 3 ? 8.8 : 9.5,
                degFont: 6.5,
                maxHalfW: 15,
                items: gocharPlanetsInSign.map((p, i) => ({
                  p,
                  x: gx,
                  y: cy - ((gn - 1) * 18) / 2 + i * 18 + 4,
                })),
              };
            };

            const gocharLayout = getGocharOverlayCoords();
            const drishtiBadges = drishtiData?.byTargetSign[sign] ?? [];
            const drishtiAnchor: [number, number, number] =
              h === 1
                ? [200, 176, 80]
                : h === 7
                ? [200, 378, 86]
                : h === 4
                ? [102, 266, 80]
                : h === 10
                ? [298, 266, 80]
                : h === 2
                ? [102, 13, 120]
                : h === 12
                ? [298, 13, 120]
                : h === 6
                ? [102, 389, 120]
                : h === 8
                ? [298, 389, 120]
                : h === 3
                ? [25, 160, 44]
                : h === 5
                ? [25, 356, 44]
                : h === 9
                ? [375, 356, 44]
                : [375, 160, 44];

            const natalYOffset = hasBoth && (h === 1 || h === 4 || h === 7 || h === 10) ? -12 : 0;

            return (
              <g key={h}>
                <text
                  x={layout.signPos[0]}
                  y={layout.signPos[1]}
                  textAnchor="middle"
                  fill="#6B21A8"
                  fontWeight={700}
                  className="font-bold"
                  fontSize={compact ? '12.5' : '12'}
                >
                  {sign}
                </text>

                {layout.badgePos && (
                  <g>
                    <rect
                      x={layout.badgePos[0] - pillW / 2}
                      y={layout.badgePos[1] - 11}
                      width={pillW}
                      height={15}
                      rx="7.5"
                      fill="#FFFFFF"
                      stroke="#D4AF37"
                      strokeWidth="1.2"
                    />
                    <text
                      x={layout.badgePos[0]}
                      y={layout.badgePos[1] - 0.5}
                      textAnchor="middle"
                      fill="#6E1414"
                      fontWeight={800}
                      className="font-extrabold"
                      fontSize="10"
                    >
                      {badgeText}
                    </text>
                  </g>
                )}

                {layout.items.map((item) => {
                  const adjY = item.y + natalYOffset;
                  const disp = getPlanetDisplay(view, item.p, sign, lang);
                  const { inner, outer } = disp.dualNature;
                  const innerStroke = INNER_CIRCLE_STROKE[inner];
                  const outerStroke = outer ? OUTER_BOX_STROKE[outer] : null;
                  const isDense = planetsInSign.length >= 5;
                  const strokeW = compact || isDense ? 1.25 : 1.5;
                  const box = getDualShapeBox(
                    adjY,
                    disp.short,
                    disp.symbols,
                    layout.planetFont,
                    symbolScale,
                    layout.maxHalfW,
                    planetsInSign.length,
                    outer !== null
                  );

                  return (
                    <g key={item.p}>
                      {outerStroke && (
                        <rect
                          x={item.x - box.outerHw}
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
                          cx={item.x}
                          cy={box.cy}
                          r={box.innerHh}
                          fill="none"
                          stroke={innerStroke}
                          strokeWidth={strokeW}
                        />
                      ) : (
                        <rect
                          x={item.x - box.innerHw}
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
                          x={item.x}
                          y={box.degY}
                          textAnchor="middle"
                          fill="#5C4B3B"
                          fontWeight={700}
                          className="font-bold"
                          fontSize={layout.degFont}
                        >
                          {disp.degStr}
                        </text>
                      )}
                      <text
                        x={item.x}
                        y={adjY + 1.5}
                        textAnchor="middle"
                        fill={disp.color}
                        fontWeight={700}
                        className="font-bold"
                        fontSize={layout.planetFont}
                      >
                        {disp.short}
                        {disp.symbols ? (
                          <tspan
                            fontSize={layout.planetFont * symbolScale}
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
                  gocharLayout.items.map((gItem) => {
                    const gDisp = getGocharDisplay(gocharView, gItem.p, lang);
                    return (
                      <GocharPlanetItemSvg
                        key={`gochar-${gItem.p}`}
                        x={gItem.x}
                        y={gItem.y}
                        short={gDisp.short}
                        degStr={gDisp.degStr}
                        symbols={gDisp.symbols}
                        fontSize={gocharLayout.font}
                        degFontSize={gocharLayout.degFont}
                        maxHalfW={gocharLayout.maxHalfW}
                      />
                    );
                  })}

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
