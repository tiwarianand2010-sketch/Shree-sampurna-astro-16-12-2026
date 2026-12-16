import { ChartData, Planet, PlanetPos } from './models';
import { Ephemeris } from './ephemeris';

export type SadeSatiPhase = 'rising' | 'peak' | 'setting' | 'none';
export type DhaiyaType = 'kantaka' | 'ashtama' | 'none';

export interface TransitPlanetStatus {
  planet: Planet;
  pos: PlanetPos;
  fromLagna: number;
  fromMoon: number;
  isFavorable: boolean;
  vedhaFrom: number | null;
}

export interface TransitInfo {
  planets: Record<Planet, PlanetPos>;
  utc: Date;
  saturnFromMoon: number; // 1..12
  sadeSati: boolean;
  sadeSatiPhase: SadeSatiPhase;
  dhaiya: boolean;
  dhaiyaType: DhaiyaType;
  details: TransitPlanetStatus[];
}

// Classical Gochar favorable houses from Moon + Vedha obstructing house
const GOCHAR_GOOD_WITH_VEDHA: Record<Planet, Record<number, number>> = {
  [Planet.sun]: { 3: 9, 6: 12, 10: 4, 11: 5 },
  [Planet.moon]: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 },
  [Planet.mars]: { 3: 12, 6: 9, 11: 5 },
  [Planet.mercury]: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 },
  [Planet.jupiter]: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  [Planet.venus]: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 6, 12: 3 },
  [Planet.saturn]: { 3: 12, 6: 9, 11: 5 },
  [Planet.rahu]: { 3: 12, 6: 9, 11: 5 },
  [Planet.ketu]: { 3: 12, 6: 9, 11: 5 },
};

/**
 * Calculates real-time planetary transit (Gochar), Sade Sati phase, Dhaiya, and Vedha relative to natal Moon
 */
export function transitAt(utc: Date, natal: ChartData): TransitInfo {
  const pos = Ephemeris.sidereal(
    utc,
    natal.ayanamsaId ?? 'lahiri',
    natal.nodeType ?? 'mean'
  );
  const moonSign = natal.planets[Planet.moon].sign;
  const satSign = pos[Planet.saturn].sign;

  const rel = (((satSign - moonSign) % 12 + 12) % 12) + 1;

  let sadeSatiPhase: SadeSatiPhase = 'none';
  if (rel === 12) sadeSatiPhase = 'rising';
  else if (rel === 1) sadeSatiPhase = 'peak';
  else if (rel === 2) sadeSatiPhase = 'setting';

  const sadeSati = sadeSatiPhase !== 'none';

  let dhaiyaType: DhaiyaType = 'none';
  if (rel === 4) dhaiyaType = 'kantaka';
  else if (rel === 8) dhaiyaType = 'ashtama';

  const dhaiya = dhaiyaType !== 'none';

  // Compute house from Moon for all planets first for Vedha check
  const allFromMoon: Record<Planet, number> = {} as Record<Planet, number>;
  for (const p of Object.values(Planet)) {
    allFromMoon[p] = (((pos[p].sign - moonSign) % 12 + 12) % 12) + 1;
  }

  const details: TransitPlanetStatus[] = Object.values(Planet).map((p) => {
    const pPos = pos[p];
    const fromLagna = (((pPos.sign - natal.lagnaSign) % 12 + 12) % 12) + 1;
    const fromMoon = allFromMoon[p];
    const vedhaMap = GOCHAR_GOOD_WITH_VEDHA[p] ?? {};
    const vedhaHouse = vedhaMap[fromMoon];
    const isGoodHouse = vedhaHouse !== undefined;

    let vedhaFrom: number | null = null;
    if (isGoodHouse) {
      // Sun & Saturn don't cause Vedha to each other; Moon & Mercury don't cause Vedha to each other
      const hasObstruction = Object.values(Planet).some((other) => {
        if (other === p) return false;
        if ((p === Planet.sun && other === Planet.saturn) || (p === Planet.saturn && other === Planet.sun)) return false;
        if ((p === Planet.moon && other === Planet.mercury) || (p === Planet.mercury && other === Planet.moon)) return false;
        return allFromMoon[other] === vedhaHouse;
      });
      if (hasObstruction) vedhaFrom = vedhaHouse;
    }

    return {
      planet: p,
      pos: pPos,
      fromLagna,
      fromMoon,
      isFavorable: isGoodHouse && vedhaFrom === null,
      vedhaFrom,
    };
  });

  return {
    planets: pos,
    utc,
    saturnFromMoon: rel,
    sadeSati,
    sadeSatiPhase,
    dhaiya,
    dhaiyaType,
    details,
  };
}
