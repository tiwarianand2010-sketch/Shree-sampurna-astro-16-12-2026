import { ChartData, Place, Planet } from './models';
import {
  acosD,
  atan2D,
  cosD,
  julianDay,
  norm360,
  sinD,
  tanD,
} from './astro_math';
import { Ephemeris } from './ephemeris';
import { nakshatraLordOf, signLordOf } from './strings';
import { kDashaOrder, kDashaYears } from './dasha';

/* ===================================================
   1. KP (KRISHNAMURTI PADDHATI) ENGINE
   =================================================== */

export interface KpChain {
  sign: number;
  signLord: Planet;
  starIndex: number;
  starLord: Planet;
  subLord: Planet;
  subSubLord: Planet;
}

export interface KpCuspRow {
  house: number;
  lon: number;
  degInSign: number;
  chain: KpChain;
}

export interface KpPlanetRow {
  planet: Planet;
  lon: number;
  house: number;
  chain: KpChain;
  significators: number[]; // Houses signified via 4-step logic
}

export interface KpHouseSignificators {
  house: number;
  levelA: Planet[]; // In star of occupants
  levelB: Planet[]; // Occupants
  levelC: Planet[]; // In star of owner
  levelD: Planet[]; // Owner
  combined: Planet[];
}

export function kpChain(lon: number): KpChain {
  const norm = norm360(lon);
  const sign = Math.floor(norm / 30) + 1;
  const signLord = signLordOf(sign);

  const nakSpan = 360.0 / 27.0; // 13.333333°
  const starIndex = Math.floor(norm / nakSpan) % 27;
  const starLord = nakshatraLordOf(starIndex);
  const starStartIdx = starIndex % 9;

  // Sub-Lord proportional division inside Nakshatra (total 120 Vimshottari years)
  const posInNak = norm % nakSpan;
  let acc = 0;
  let subIdx = starStartIdx;
  let subStart = 0;
  let subSpan = 0;

  for (let i = 0; i < 9; i++) {
    const idx = (starStartIdx + i) % 9;
    const span = (nakSpan * kDashaYears[idx]) / 120.0;
    if (posInNak <= acc + span + 1e-9 || i === 8) {
      subIdx = idx;
      subStart = acc;
      subSpan = span;
      break;
    }
    acc += span;
  }

  // Sub-Sub-Lord proportional division inside Sub-Lord
  const posInSub = Math.max(0, posInNak - subStart);
  let subAcc = 0;
  let subSubIdx = subIdx;
  for (let i = 0; i < 9; i++) {
    const idx = (subIdx + i) % 9;
    const span = (subSpan * kDashaYears[idx]) / 120.0;
    if (posInSub <= subAcc + span + 1e-9 || i === 8) {
      subSubIdx = idx;
      break;
    }
    subAcc += span;
  }

  return {
    sign,
    signLord,
    starIndex,
    starLord,
    subLord: kDashaOrder[subIdx],
    subSubLord: kDashaOrder[subSubIdx],
  };
}

/**
 * Computes exact Placidus Sidereal House Cusps (1..12)
 */
export function computePlacidusCusps(
  utc: Date,
  lat: number,
  lon: number,
  ayanamsaVal: number
): number[] {
  const jd = julianDay(utc);
  const t = (jd - 2451545.0) / 36525.0;
  const eps = 23.439291 - 0.0130042 * t;
  const ramc = norm360(Ephemeris.gmst(jd) + lon);

  const mcTrop = norm360(atan2D(sinD(ramc), cosD(ramc) * cosD(eps)));
  const ascTrop = Ephemeris.ascendantTropical(jd, lat, lon);

  const eclipticFromRa = (ra: number) =>
    norm360(atan2D(sinD(ra), cosD(ra) * cosD(eps)));

  // Placidus semi-arc iteration for intermediate cusps 11, 12, 2, 3
  const placidusCusp = (offsetDeg: number, fraction: number, isNocturnal: boolean): number => {
    let ra = norm360(ramc + offsetDeg);
    const safeLat = Math.max(-60, Math.min(60, lat));
    for (let iter = 0; iter < 8; iter++) {
      const lam = eclipticFromRa(ra);
      const sinDecl = sinD(eps) * sinD(lam);
      const decl = Math.asin(Math.max(-0.99, Math.min(0.99, sinDecl))) * (180 / Math.PI);
      const arg = Math.max(-0.99, Math.min(0.99, tanD(safeLat) * tanD(decl)));
      const dsa = Math.acos(-arg) * (180 / Math.PI); // diurnal semi-arc
      const nsa = 180 - dsa;
      const nextRa = isNocturnal
        ? norm360(ramc + 180 - fraction * nsa)
        : norm360(ramc + fraction * dsa);
      if (Math.abs(nextRa - ra) < 1e-4) {
        ra = nextRa;
        break;
      }
      ra = nextRa;
    }
    return eclipticFromRa(ra);
  };

  const c10 = mcTrop;
  const c11 = placidusCusp(30, 1 / 3, false);
  const c12 = placidusCusp(60, 2 / 3, false);
  const c1 = ascTrop;
  const c2 = placidusCusp(120, 2 / 3, true);
  const c3 = placidusCusp(150, 1 / 3, true);

  const tropCusps = [
    c1,
    c2,
    c3,
    norm360(c10 + 180),
    norm360(c11 + 180),
    norm360(c12 + 180),
    norm360(c1 + 180),
    norm360(c2 + 180),
    norm360(c3 + 180),
    c10,
    c11,
    c12,
  ];

  return tropCusps.map((c) => norm360(c - ayanamsaVal));
}

export interface KpAnalysis {
  cusps: KpCuspRow[];
  planets: KpPlanetRow[];
  houseSignificators: KpHouseSignificators[];
  rulingPlanets: {
    dayLord: Planet;
    moonSignLord: Planet;
    moonStarLord: Planet;
    moonSubLord: Planet;
    lagnaSignLord: Planet;
    lagnaStarLord: Planet;
    lagnaSubLord: Planet;
  };
}

export function computeKpAnalysis(
  chart: ChartData,
  place: Place,
  now: Date = new Date()
): KpAnalysis {
  const cuspLons = computePlacidusCusps(
    chart.utc,
    place.lat,
    place.lon,
    chart.ayanamsaValue
  );

  const cusps: KpCuspRow[] = cuspLons.map((lon, idx) => ({
    house: idx + 1,
    lon,
    degInSign: lon % 30,
    chain: kpChain(lon),
  }));

  const cuspHouseOf = (lon: number): number => {
    const l = norm360(lon);
    for (let i = 0; i < 12; i++) {
      const start = cuspLons[i];
      const end = cuspLons[(i + 1) % 12];
      if (start < end) {
        if (l >= start && l < end) return i + 1;
      } else {
        if (l >= start || l < end) return i + 1;
      }
    }
    return 1;
  };

  const planetEntries = Object.values(Planet).map((p) => {
    const lon = chart.planets[p].lon;
    return {
      planet: p,
      lon,
      house: cuspHouseOf(lon),
      chain: kpChain(lon),
    };
  });

  // 4-Step House Significators (A, B, C, D)
  const houseSignificators: KpHouseSignificators[] = cusps.map((c) => {
    const occupants = planetEntries
      .filter((pe) => pe.house === c.house)
      .map((pe) => pe.planet);
    const owner = c.chain.signLord;
    const inStarOfOccupants = planetEntries
      .filter((pe) => occupants.includes(pe.chain.starLord))
      .map((pe) => pe.planet);
    const inStarOfOwner = planetEntries
      .filter((pe) => pe.chain.starLord === owner)
      .map((pe) => pe.planet);

    const seen = new Set<Planet>();
    const combined: Planet[] = [];
    for (const p of [...inStarOfOccupants, ...occupants, ...inStarOfOwner, owner]) {
      if (!seen.has(p)) {
        seen.add(p);
        combined.push(p);
      }
    }

    return {
      house: c.house,
      levelA: inStarOfOccupants,
      levelB: occupants,
      levelC: inStarOfOwner,
      levelD: [owner],
      combined,
    };
  });

  const planets: KpPlanetRow[] = planetEntries.map((pe) => {
    const sigs = houseSignificators
      .filter((hs) => hs.combined.includes(pe.planet))
      .map((hs) => hs.house);
    return {
      ...pe,
      significators: sigs,
    };
  });

  // Ruling Planets at current moment `now`
  const ayType = chart.ayanamsaId ?? 'lahiri';
  const ndType = chart.nodeType ?? 'mean';
  const nowPos = Ephemeris.sidereal(now, ayType, ndType);
  const nowT = Ephemeris.tCenturies(now);
  const nowAy = Ephemeris.ayanamsa(nowT, ayType);
  const nowAsc = norm360(
    Ephemeris.ascendantTropical(julianDay(now), place.lat, place.lon) - nowAy
  );
  const dayLords = [
    Planet.sun,
    Planet.moon,
    Planet.mars,
    Planet.mercury,
    Planet.jupiter,
    Planet.venus,
    Planet.saturn,
  ];
  const localNow = new Date(now.getTime() + chart.offsetHours * 3600 * 1000);
  const dayLord = dayLords[localNow.getUTCDay()];
  const mChain = kpChain(nowPos[Planet.moon].lon);
  const lChain = kpChain(nowAsc);

  return {
    cusps,
    planets,
    houseSignificators,
    rulingPlanets: {
      dayLord,
      moonSignLord: mChain.signLord,
      moonStarLord: mChain.starLord,
      moonSubLord: mChain.subLord,
      lagnaSignLord: lChain.signLord,
      lagnaStarLord: lChain.starLord,
      lagnaSubLord: lChain.subLord,
    },
  };
}

/* ===================================================
   2. BHRIGU NANDI NADI (BNN) ENGINE
   =================================================== */

export interface BnnDirectionalGroup {
  id: 'dharma' | 'artha' | 'kama' | 'moksha';
  directionHi: string;
  directionEn: string;
  tattvaHi: string;
  tattvaEn: string;
  signs: number[];
  planets: { planet: Planet; sign: number; degInSign: number }[];
}

export function computeBnnAnalysis(chart: ChartData): BnnDirectionalGroup[] {
  const defs: Omit<BnnDirectionalGroup, 'planets'>[] = [
    {
      id: 'dharma',
      directionHi: 'पूर्व दिशा — धर्म त्रिकोण (1, 5, 9)',
      directionEn: 'East Direction — Dharma Trine (1, 5, 9)',
      tattvaHi: 'अग्नि तत्व (आत्मा, धर्म, नेतृत्व)',
      tattvaEn: 'Fire Element (Dharma, Leadership)',
      signs: [1, 5, 9],
    },
    {
      id: 'artha',
      directionHi: 'दक्षिण दिशा — अर्थ त्रिकोण (2, 6, 10)',
      directionEn: 'South Direction — Artha Trine (2, 6, 10)',
      tattvaHi: 'पृथ्वी तत्व (कर्म, धन, व्यवसाय)',
      tattvaEn: 'Earth Element (Career, Wealth)',
      signs: [2, 6, 10],
    },
    {
      id: 'kama',
      directionHi: 'पश्चिम दिशा — काम त्रिकोण (3, 7, 11)',
      directionEn: 'West Direction — Kama Trine (3, 7, 11)',
      tattvaHi: 'वायु तत्व (संपर्क, विवाह, इच्छाएं)',
      tattvaEn: 'Air Element (Relationships, Gains)',
      signs: [3, 7, 11],
    },
    {
      id: 'moksha',
      directionHi: 'उत्तर दिशा — मोक्ष त्रिकोण (4, 8, 12)',
      directionEn: 'North Direction — Moksha Trine (4, 8, 12)',
      tattvaHi: 'जल तत्व (मन, आध्यात्म, गूढ़ ज्ञान)',
      tattvaEn: 'Water Element (Inner Peace, Moksha)',
      signs: [4, 8, 12],
    },
  ];

  return defs.map((d) => {
    const planets = Object.values(Planet)
      .filter((p) => d.signs.includes(chart.planets[p].sign))
      .map((p) => ({
        planet: p,
        sign: chart.planets[p].sign,
        degInSign: chart.planets[p].degInSign,
      }))
      .sort((a, b) => a.degInSign - b.degInSign); // BNN Degree Sequence (lowest to highest deg)

    return { ...d, planets };
  });
}

/* ===================================================
   3. JAIMINI SYSTEM (CHARA KARAKAS, ARUDHA PADAS, CHARA DASHA)
   =================================================== */

export interface CharaKarakaItem {
  code: 'AK' | 'AmK' | 'BK' | 'MK' | 'PiK' | 'PK' | 'GK' | 'DK';
  nameHi: string;
  nameEn: string;
  planet: Planet;
  effectiveDeg: number;
  sign: number;
}

export interface ArudhaItem {
  code: string; // AL, A2..A12, UL
  house: number;
  sign: number;
  houseFromLagna: number;
}

export interface CharaDashaItem {
  sign: number;
  years: number;
  startAge: number;
  endAge: number;
  startDate: Date;
  endDate: Date;
  isCurrent: boolean;
}

const CHARA_KARAKA_META: {
  code: CharaKarakaItem['code'];
  nameHi: string;
  nameEn: string;
}[] = [
  { code: 'AK', nameHi: 'आत्मकारक (आत्मा व जीवन लक्ष्य)', nameEn: 'Atmakaraka (Soul & Life Purpose)' },
  { code: 'AmK', nameHi: 'अमात्यकारक (करियर व पद)', nameEn: 'Amatyakaraka (Career & Status)' },
  { code: 'BK', nameHi: 'भ्रातृकारक (साहस, गुरु व भाई)', nameEn: 'Bhratrikaraka (Courage & Siblings)' },
  { code: 'MK', nameHi: 'मातृकारक (माता, घर व शिक्षा)', nameEn: 'Matrikaraka (Mother, Home & Comfort)' },
  { code: 'PiK', nameHi: 'पितृकारक (पिता व भाग्य)', nameEn: 'Pitrikaraka (Father & Fortune)' },
  { code: 'PK', nameHi: 'पुत्रकारक (बुद्धि व संतान)', nameEn: 'Putrakaraka (Intellect & Progeny)' },
  { code: 'GK', nameHi: 'ज्ञातिकारक (चुनौतियां व सेवा)', nameEn: 'Gnatikaraka (Challenges & Service)' },
  { code: 'DK', nameHi: 'दारकारक (जीवनसाथी व साझेदारी)', nameEn: 'Darakaraka (Spouse & Partnerships)' },
];

export function computeJaiminiAnalysis(
  chart: ChartData,
  now: Date = new Date()
): {
  karakas: CharaKarakaItem[];
  arudhas: ArudhaItem[];
  charaDasha: CharaDashaItem[];
} {
  // 8 Chara Karakas (Rahu uses 30 - degInSign)
  const candidates: { planet: Planet; effectiveDeg: number; sign: number }[] = [
    Planet.sun,
    Planet.moon,
    Planet.mars,
    Planet.mercury,
    Planet.jupiter,
    Planet.venus,
    Planet.saturn,
    Planet.rahu,
  ].map((p) => {
    const pos = chart.planets[p];
    const effectiveDeg = p === Planet.rahu ? 30.0 - pos.degInSign : pos.degInSign;
    return { planet: p, effectiveDeg, sign: pos.sign };
  });

  candidates.sort((a, b) => b.effectiveDeg - a.effectiveDeg);
  const karakas: CharaKarakaItem[] = CHARA_KARAKA_META.map((meta, idx) => ({
    ...meta,
    planet: candidates[idx].planet,
    effectiveDeg: candidates[idx].effectiveDeg,
    sign: candidates[idx].sign,
  }));

  // Arudha Padas A1 (AL) .. A12 (UL)
  const arudhas: ArudhaItem[] = [];
  for (let h = 1; h <= 12; h++) {
    const houseSign = ((chart.lagnaSign + h - 2) % 12) + 1;
    const lord = signLordOf(houseSign);
    const lordSign = chart.planets[lord].sign;
    const dist = ((lordSign - houseSign) % 12 + 12) % 12; // 0..11
    let arudhaSign = ((lordSign - 1 + dist) % 12) + 1;
    // Exception: if Arudha falls in 1st or 7th from original house, move 10 signs ahead
    const diffFromHouse = ((arudhaSign - houseSign) % 12 + 12) % 12;
    if (diffFromHouse === 0 || diffFromHouse === 6) {
      arudhaSign = ((arudhaSign - 1 + 9) % 12) + 1;
    }
    const houseFromLagna = ((arudhaSign - chart.lagnaSign) % 12 + 12) % 12 + 1;
    arudhas.push({
      code: h === 1 ? 'AL' : h === 12 ? 'UL' : `A${h}`,
      house: h,
      sign: arudhaSign,
      houseFromLagna,
    });
  }

  // Jaimini Chara Dasha (K.N. Rao method)
  const ninthSign = ((chart.lagnaSign + 8 - 1) % 12) + 1;
  // Direct (Savya) if 9th sign is odd-group (1,2,3, 7,8,9), reverse (Apasavya) if (4,5,6, 10,11,12)
  const isDirect = [1, 2, 3, 7, 8, 9].includes(ninthSign);

  const charaDasha: CharaDashaItem[] = [];
  let cursorAge = 0;
  let cursorMs = chart.utc.getTime();
  const yearMs = 365.25 * 86400 * 1000;

  for (let i = 0; i < 12; i++) {
    const sign = isDirect
      ? ((chart.lagnaSign - 1 + i) % 12) + 1
      : (((chart.lagnaSign - 1 - i) % 12 + 12) % 12) + 1;

    const lord = signLordOf(sign);
    const lordSign = chart.planets[lord].sign;
    const signOddFooted = [1, 2, 3, 7, 8, 9].includes(sign);

    let years = 12;
    if (lordSign !== sign) {
      const steps = signOddFooted
        ? ((lordSign - sign) % 12 + 12) % 12
        : ((sign - lordSign) % 12 + 12) % 12;
      years = steps;
    }
    if (years <= 0) years = 12;

    const startDate = new Date(cursorMs);
    const endDate = new Date(cursorMs + years * yearMs);
    const isCurrent = now.getTime() >= startDate.getTime() && now.getTime() < endDate.getTime();

    charaDasha.push({
      sign,
      years,
      startAge: cursorAge,
      endAge: cursorAge + years,
      startDate,
      endDate,
      isCurrent,
    });

    cursorAge += years;
    cursorMs = endDate.getTime();
  }

  return { karakas, arudhas, charaDasha };
}
