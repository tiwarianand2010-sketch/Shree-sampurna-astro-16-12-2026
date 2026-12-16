import { ChartData, Dignity, Planet } from './models';
import { TransitInfo } from './transit';
import { dignityOf } from './ephemeris';
import {
  ChartPlanetMeta,
  ChartView,
  dualFunctionalNatureForLagna,
  navamsaSign,
  rashiRelationOf,
} from './varga';

export const PLANET_ORDER: Planet[] = [
  Planet.sun,
  Planet.moon,
  Planet.mars,
  Planet.mercury,
  Planet.jupiter,
  Planet.venus,
  Planet.saturn,
  Planet.rahu,
  Planet.ketu,
];

/**
 * Distinct high-contrast color per planet for Drishti Sambandh lines & badges
 * (legible on both cream #FFFDF9 and warm dark #191311 chart backgrounds).
 */
export const PLANET_DRISHTI_COLORS: Record<Planet, string> = {
  [Planet.sun]: '#EA580C',     // Saffron Orange
  [Planet.moon]: '#0284C7',    // Sky Blue
  [Planet.mars]: '#DC2626',    // Crimson Red
  [Planet.mercury]: '#16A34A', // Emerald Green
  [Planet.jupiter]: '#D97706', // Warm Gold-Amber
  [Planet.venus]: '#DB2777',   // Magenta Rose
  [Planet.saturn]: '#4F46E5',  // Royal Indigo
  [Planet.rahu]: '#0D9488',    // Deep Teal
  [Planet.ketu]: '#9333EA',    // Deep Purple
};

/**
 * Classical Parashari Drishti (aspects) by house distance from the planet's position.
 */
export const PLANET_ASPECT_OFFSETS: Record<Planet, number[]> = {
  [Planet.sun]: [7],
  [Planet.moon]: [7],
  [Planet.mars]: [4, 7, 8],
  [Planet.mercury]: [7],
  [Planet.jupiter]: [5, 7, 9],
  [Planet.venus]: [7],
  [Planet.saturn]: [3, 7, 10],
  [Planet.rahu]: [5, 7, 9],
  [Planet.ketu]: [5, 7, 9],
};

export interface DrishtiEdge {
  id: string;
  planet: Planet;
  fromSign: number;
  toSign: number;
  aspectNumber: number;
  color: string;
}

export interface DrishtiTargetBadge {
  planet: Planet;
  aspectNumber: number;
  color: string;
}

export interface DrishtiOverlayData {
  edges: DrishtiEdge[];
  byTargetSign: Record<number, DrishtiTargetBadge[]>;
}

export function computeDrishtiOverlay(view: ChartView): DrishtiOverlayData {
  const edges: DrishtiEdge[] = [];
  const byTargetSign: Record<number, DrishtiTargetBadge[]> = {};
  for (let s = 1; s <= 12; s++) {
    byTargetSign[s] = [];
  }

  for (const planet of PLANET_ORDER) {
    const fromSign = view.signs[planet];
    if (!fromSign) continue;
    const offsets = PLANET_ASPECT_OFFSETS[planet];
    const color = PLANET_DRISHTI_COLORS[planet];

    for (const aspectNumber of offsets) {
      const toSign = ((fromSign - 1 + (aspectNumber - 1)) % 12) + 1;
      edges.push({
        id: `${planet}-${aspectNumber}`,
        planet,
        fromSign,
        toSign,
        aspectNumber,
        color,
      });
      byTargetSign[toSign].push({
        planet,
        aspectNumber,
        color,
      });
    }
  }

  return { edges, byTargetSign };
}

const TRANSIT_COMBUST_ORBS: Partial<Record<Planet, number>> = {
  [Planet.moon]: 12,
  [Planet.mars]: 17,
  [Planet.mercury]: 14,
  [Planet.jupiter]: 11,
  [Planet.venus]: 10,
  [Planet.saturn]: 15,
};

/**
 * Builds a complete ChartView for live transit (Gochar) planets, including
 * exact sign location, degree string, and all 5 Vedic symbols (* ^ □ ↑ ↓).
 */
export function buildGocharChartView(
  transits: TransitInfo,
  natalChart: ChartData,
  baseLagnaSign: number,
  useNavamsaSign = false
): ChartView {
  const signs = {} as Record<Planet, number>;
  const planetMeta: Partial<Record<Planet, ChartPlanetMeta>> = {};
  const transitSunLon = transits.planets[Planet.sun].lon;

  for (const p of PLANET_ORDER) {
    const pos = transits.planets[p];
    const sign = useNavamsaSign ? navamsaSign(pos.lon) : pos.sign;
    signs[p] = sign;

    const orb = TRANSIT_COMBUST_ORBS[p];
    let combust = false;
    if (orb !== undefined) {
      let diff = Math.abs(pos.lon - transitSunLon);
      if (diff > 180) diff = 360 - diff;
      const limit = pos.retro && (p === Planet.mercury || p === Planet.venus) ? orb - 2 : orb;
      combust = diff <= limit;
    }

    const vargottam = pos.sign === navamsaSign(pos.lon);
    const dig = dignityOf(p, sign);
    const rashiRelation = rashiRelationOf(p, sign);
    const dualNature = dualFunctionalNatureForLagna(p, baseLagnaSign, natalChart);

    let symbols = '';
    if (pos.retro) symbols += '*';
    if (combust) symbols += '^';
    if (vargottam) symbols += '□';
    if (dig === Dignity.exalted) symbols += '↑';
    else if (dig === Dignity.debilitated) symbols += '↓';

    const d = Math.floor(((pos.degInSign % 30) + 30) % 30);
    planetMeta[p] = {
      degStr: `${String(d).padStart(2, '0')}°`,
      symbols,
      retro: pos.retro,
      combust,
      vargottam,
      dignity: dig,
      rashiRelation,
      functionalNature:
        dualNature.outer === 'karak'
          ? 'karak'
          : dualNature.outer === 'marak'
          ? 'marak'
          : dualNature.inner,
      dualNature,
    };
  }

  return {
    lagnaSign: baseLagnaSign,
    signs,
    planetMeta,
  };
}
