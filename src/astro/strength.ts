import { ChartData, Dignity, Planet } from './models';
import { dignityOf } from './ephemeris';
import { signLordOf } from './strings';
import {
  drekkanaSign,
  navamsaSign,
  saptamamshaSign,
  dwadashamshaSign,
  trimshamshaSign,
  horaSign,
} from './varga';
import { cosD, norm360, sinD } from './astro_math';

export const SEVEN_PLANETS: Planet[] = [
  Planet.sun,
  Planet.moon,
  Planet.mars,
  Planet.mercury,
  Planet.jupiter,
  Planet.venus,
  Planet.saturn,
];

/* ===================================================
   1. PLANETARY AVASTHA & COMBUSTION
   =================================================== */

export interface PlanetCondition {
  planet: Planet;
  combust: boolean;
  combustOrb: number | null;
  baladiHi: string;
  baladiEn: string;
  jagradadiHi: string;
  jagradadiEn: string;
  isBeneficNatural: boolean;
}

const COMBUSTION_ORBS: Partial<Record<Planet, number>> = {
  [Planet.moon]: 12,
  [Planet.mars]: 17,
  [Planet.mercury]: 14,
  [Planet.jupiter]: 11,
  [Planet.venus]: 10,
  [Planet.saturn]: 15,
};

export function getPlanetCondition(chart: ChartData, p: Planet): PlanetCondition {
  const pos = chart.planets[p];
  const sunLon = chart.planets[Planet.sun].lon;
  let combust = false;
  let combustOrb: number | null = null;

  const orbLimit = COMBUSTION_ORBS[p];
  if (orbLimit !== undefined) {
    let diff = Math.abs(pos.lon - sunLon);
    if (diff > 180) diff = 360 - diff;
    const effectiveLimit = pos.retro && (p === Planet.mercury || p === Planet.venus) ? orbLimit - 2 : orbLimit;
    combust = diff <= effectiveLimit;
    combustOrb = Number(diff.toFixed(2));
  }

  // Baladi Avastha: 6-deg segments, reversed in even signs
  const isOddSign = pos.sign % 2 === 1;
  const seg = Math.min(4, Math.floor(pos.degInSign / 6));
  const idx = isOddSign ? seg : 4 - seg;
  const baladiListHi = ['बाल (शिशु)', 'कुमार', 'युवा (पूर्ण बल)', 'वृद्ध', 'मृत'];
  const baladiListEn = ['Bala (Infant)', 'Kumara (Youth)', 'Yuva (Adult)', 'Vriddha (Old)', 'Mrita (Dormant)'];

  // Jagradadi Avastha from Dignity
  const dig = dignityOf(p, pos.sign);
  let jagradadiHi = 'स्वप्न (मध्यम)';
  let jagradadiEn = 'Swapna (Dreaming / Moderate)';
  if (dig === Dignity.exalted || dig === Dignity.own) {
    jagradadiHi = 'जाग्रत (पूर्ण चैतन्य)';
    jagradadiEn = 'Jagrata (Awake / Full)';
  } else if (dig === Dignity.debilitated) {
    jagradadiHi = 'सुषुप्त (सुप्त)';
    jagradadiEn = 'Sushupta (Asleep)';
  }

  // Natural benefic check (Moon Shukla Paksha >= 120 deg from Sun, Mercury not with malefic, Jup, Ven)
  let moonBright = true;
  if (p === Planet.moon) {
    const el = norm360(pos.lon - sunLon);
    moonBright = el >= 60 && el <= 300;
  }
  const isBeneficNatural =
    p === Planet.jupiter ||
    p === Planet.venus ||
    p === Planet.mercury ||
    (p === Planet.moon && moonBright);

  return {
    planet: p,
    combust,
    combustOrb,
    baladiHi: baladiListHi[idx],
    baladiEn: baladiListEn[idx],
    jagradadiHi,
    jagradadiEn,
    isBeneficNatural,
  };
}

/* ===================================================
   2. ASHTAKAVARGA (BAV, SAV & SHODHYA PINDA)
   =================================================== */

export type SourceKey = Planet | 'lagna';

export const BAV_TABLES: Record<Planet, Partial<Record<SourceKey, number[]>>> = {
  [Planet.sun]: {
    [Planet.sun]: [1, 2, 4, 7, 8, 9, 10, 11],
    [Planet.moon]: [3, 6, 10, 11],
    [Planet.mars]: [1, 2, 4, 7, 8, 9, 10, 11],
    [Planet.mercury]: [3, 5, 6, 9, 10, 11, 12],
    [Planet.jupiter]: [5, 6, 9, 11],
    [Planet.venus]: [6, 7, 12],
    [Planet.saturn]: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [3, 4, 6, 10, 11, 12],
  },
  [Planet.moon]: {
    [Planet.sun]: [3, 6, 7, 8, 10, 11],
    [Planet.moon]: [1, 3, 6, 7, 10, 11],
    [Planet.mars]: [2, 3, 5, 6, 9, 10, 11],
    [Planet.mercury]: [1, 3, 4, 5, 7, 8, 10, 11],
    [Planet.jupiter]: [1, 4, 7, 8, 10, 11, 12],
    [Planet.venus]: [3, 4, 5, 7, 9, 10, 11],
    [Planet.saturn]: [3, 5, 6, 11],
    lagna: [3, 6, 10, 11],
  },
  [Planet.mars]: {
    [Planet.sun]: [3, 5, 6, 10, 11],
    [Planet.moon]: [3, 6, 11],
    [Planet.mars]: [1, 2, 4, 7, 8, 10, 11],
    [Planet.mercury]: [3, 5, 6, 11],
    [Planet.jupiter]: [6, 10, 11, 12],
    [Planet.venus]: [6, 8, 11, 12],
    [Planet.saturn]: [1, 4, 7, 8, 9, 10, 11],
    lagna: [1, 3, 6, 10, 11],
  },
  [Planet.mercury]: {
    [Planet.sun]: [5, 6, 9, 11, 12],
    [Planet.moon]: [2, 4, 6, 8, 10, 11],
    [Planet.mars]: [1, 2, 4, 7, 8, 9, 10, 11],
    [Planet.mercury]: [1, 3, 5, 6, 9, 10, 11, 12],
    [Planet.jupiter]: [6, 8, 11, 12],
    [Planet.venus]: [1, 2, 3, 4, 5, 8, 9, 11],
    [Planet.saturn]: [1, 2, 4, 7, 8, 9, 10, 11],
    lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  [Planet.jupiter]: {
    [Planet.sun]: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    [Planet.moon]: [2, 5, 7, 9, 11],
    [Planet.mars]: [1, 2, 4, 7, 8, 10, 11],
    [Planet.mercury]: [1, 2, 4, 5, 6, 9, 10, 11],
    [Planet.jupiter]: [1, 2, 3, 4, 7, 8, 10, 11],
    [Planet.venus]: [2, 5, 6, 9, 10, 11],
    [Planet.saturn]: [3, 5, 6, 12],
    lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  [Planet.venus]: {
    [Planet.sun]: [8, 11, 12],
    [Planet.moon]: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    [Planet.mars]: [3, 5, 6, 9, 11, 12],
    [Planet.mercury]: [3, 5, 6, 9, 11],
    [Planet.jupiter]: [5, 8, 9, 10, 11],
    [Planet.venus]: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    [Planet.saturn]: [3, 4, 5, 8, 9, 10, 11],
    lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  [Planet.saturn]: {
    [Planet.sun]: [1, 2, 4, 7, 8, 10, 11],
    [Planet.moon]: [3, 6, 11],
    [Planet.mars]: [3, 5, 6, 10, 11, 12],
    [Planet.mercury]: [6, 8, 9, 10, 11, 12],
    [Planet.jupiter]: [5, 6, 11, 12],
    [Planet.venus]: [6, 11, 12],
    [Planet.saturn]: [3, 5, 6, 11],
    lagna: [1, 3, 4, 6, 10, 11],
  },
  [Planet.rahu]: {},
  [Planet.ketu]: {},
};

const RASHI_MULTIPLIER = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12]; // Aries..Pisces
const GRAHA_MULTIPLIER: Partial<Record<Planet, number>> = {
  [Planet.sun]: 5,
  [Planet.moon]: 5,
  [Planet.mars]: 8,
  [Planet.mercury]: 5,
  [Planet.jupiter]: 10,
  [Planet.venus]: 7,
  [Planet.saturn]: 5,
};

export interface AshtakavargaResult {
  bav: Record<Planet, number[]>; // 12 values (index 0 = Aries .. 11 = Pisces)
  bavTotals: Record<Planet, number>;
  sav: number[]; // 12 values (Aries..Pisces)
  savTotal: number;
  savByHouse: number[]; // 12 values (House 1..12)
  shodhyaPinda: Record<Planet, number>;
}

export function computeAshtakavarga(chart: ChartData): AshtakavargaResult {
  const bav = {} as Record<Planet, number[]>;
  const bavTotals = {} as Record<Planet, number>;
  const sav = new Array(12).fill(0);
  const shodhyaPinda = {} as Record<Planet, number>;

  const sourceSign = (src: SourceKey): number =>
    src === 'lagna' ? chart.lagnaSign : chart.planets[src].sign;

  for (const p of SEVEN_PLANETS) {
    const arr = new Array(12).fill(0);
    const rules = BAV_TABLES[p];
    const sources: SourceKey[] = [...SEVEN_PLANETS, 'lagna'];

    for (const src of sources) {
      const refSign = sourceSign(src);
      const offsets = rules[src] ?? [];
      for (const off of offsets) {
        const targetSignIdx = (refSign - 1 + (off - 1)) % 12;
        arr[targetSignIdx] += 1;
      }
    }

    bav[p] = arr;
    bavTotals[p] = arr.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 12; i++) sav[i] += arr[i];

    // 1. Trikona Shodhana on 4 element triads: (0,4,8), (1,5,9), (2,6,10), (3,7,11)
    const trikona = [...arr];
    for (let t = 0; t < 4; t++) {
      const i1 = t, i2 = t + 4, i3 = t + 8;
      const minVal = Math.min(trikona[i1], trikona[i2], trikona[i3]);
      trikona[i1] -= minVal;
      trikona[i2] -= minVal;
      trikona[i3] -= minVal;
    }

    // 2. Ekadhipatya Shodhana for dual-ruled signs (Mars 0/7, Venus 1/6, Mercury 2/5, Jupiter 8/11, Saturn 9/10)
    const eka = [...trikona];
    const occCount = (signIdx: number) =>
      SEVEN_PLANETS.filter((pl) => chart.planets[pl].sign === signIdx + 1).length;
    const pairs: [number, number][] = [
      [0, 7],
      [1, 6],
      [2, 5],
      [8, 11],
      [9, 10],
    ];
    for (const [s1, s2] of pairs) {
      const o1 = occCount(s1) > 0;
      const o2 = occCount(s2) > 0;
      if (!o1 && !o2) {
        const m = Math.min(eka[s1], eka[s2]);
        eka[s1] -= m;
        eka[s2] -= m;
      } else if (o1 && !o2 && eka[s2] < eka[s1]) {
        eka[s2] = 0;
      } else if (o2 && !o1 && eka[s1] < eka[s2]) {
        eka[s1] = 0;
      }
    }

    let rashiPinda = 0;
    for (let i = 0; i < 12; i++) rashiPinda += eka[i] * RASHI_MULTIPLIER[i];
    let grahaPinda = 0;
    for (const pl of SEVEN_PLANETS) {
      const sIdx = chart.planets[pl].sign - 1;
      grahaPinda += eka[sIdx] * (GRAHA_MULTIPLIER[pl] ?? 0);
    }
    shodhyaPinda[p] = rashiPinda + grahaPinda;
  }

  const savByHouse: number[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIdx = (chart.lagnaSign - 1 + h - 1) % 12;
    savByHouse.push(sav[signIdx]);
  }

  return {
    bav,
    bavTotals,
    sav,
    savTotal: sav.reduce((a, b) => a + b, 0),
    savByHouse,
    shodhyaPinda,
  };
}

/* ===================================================
   3. SHADBALA & BHAVABALA (BPHS Ch. 27)
   =================================================== */

export interface ShadbalaItem {
  planet: Planet;
  sthana: number;
  dig: number;
  kala: number;
  cheshta: number;
  naisargika: number;
  drik: number;
  totalVirupas: number;
  totalRupas: number;
  requiredRupas: number;
  ratio: number;
  ishtaPhala: number;
  kashtaPhala: number;
}

export interface BhavabalaItem {
  house: number;
  sign: number;
  lord: Planet;
  adhipatiBala: number;
  digBala: number;
  drishtiBala: number;
  totalVirupas: number;
  totalRupas: number;
}

const EXALT_DEGREES: Record<Planet, number> = {
  [Planet.sun]: 10,      // Aries 10
  [Planet.moon]: 33,     // Taurus 3
  [Planet.mars]: 298,    // Capricorn 28
  [Planet.mercury]: 165, // Virgo 15
  [Planet.jupiter]: 95,  // Cancer 5
  [Planet.venus]: 357,   // Pisces 27
  [Planet.saturn]: 200,  // Libra 20
  [Planet.rahu]: 50,
  [Planet.ketu]: 230,
};

const NAISARGIKA_BALA: Record<Planet, number> = {
  [Planet.sun]: 60.0,
  [Planet.moon]: 51.43,
  [Planet.venus]: 42.86,
  [Planet.jupiter]: 34.29,
  [Planet.mercury]: 25.71,
  [Planet.mars]: 17.14,
  [Planet.saturn]: 8.57,
  [Planet.rahu]: 15.0,
  [Planet.ketu]: 15.0,
};

const REQUIRED_RUPAS: Record<Planet, number> = {
  [Planet.sun]: 6.5,
  [Planet.moon]: 6.0,
  [Planet.mars]: 5.0,
  [Planet.mercury]: 7.0,
  [Planet.jupiter]: 6.5,
  [Planet.venus]: 5.5,
  [Planet.saturn]: 5.0,
  [Planet.rahu]: 5.0,
  [Planet.ketu]: 5.0,
};

function shortestAngle(a: number, b: number): number {
  let d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

export function computeShadbalaAndBhavabala(chart: ChartData): {
  shadbala: ShadbalaItem[];
  bhavabala: BhavabalaItem[];
} {
  const localWall = new Date(chart.utc.getTime() + chart.offsetHours * 3600 * 1000);
  const localHour = localWall.getUTCHours() + localWall.getUTCMinutes() / 60.0;
  const isDay = localHour >= 6 && localHour < 18;
  const moonSunAngle = shortestAngle(chart.planets[Planet.moon].lon, chart.planets[Planet.sun].lon);

  const shadbala: ShadbalaItem[] = SEVEN_PLANETS.map((p) => {
    const pos = chart.planets[p];
    const house = chart.houseOf(p);

    // 1. Sthana Bala = Uchcha + Saptavargaja + Ojayugma + Kendradi + Drekkana
    const debLon = norm360(EXALT_DEGREES[p] + 180);
    const uchcha = shortestAngle(pos.lon, debLon) / 3.0; // max 60

    const vargaFns = [
      (l: number) => Math.floor(norm360(l) / 30) + 1,
      horaSign,
      drekkanaSign,
      saptamamshaSign,
      navamsaSign,
      dwadashamshaSign,
      trimshamshaSign,
    ];
    let saptavarga = 0;
    for (const fn of vargaFns) {
      const s = fn(pos.lon);
      const d = dignityOf(p, s);
      saptavarga += d === Dignity.own ? 30 : d === Dignity.exalted ? 25 : d === Dignity.debilitated ? 5 : 15;
    }

    const isEvenSign = pos.sign % 2 === 0;
    const isFemalePlanet = p === Planet.moon || p === Planet.venus;
    const ojayugma = (isFemalePlanet && isEvenSign) || (!isFemalePlanet && !isEvenSign) ? 15 : 0;
    const navEven = navamsaSign(pos.lon) % 2 === 0;
    const ojayugmaNav = (isFemalePlanet && navEven) || (!isFemalePlanet && !navEven) ? 15 : 0;

    const kendradi = [1, 4, 7, 10].includes(house) ? 60 : [2, 5, 8, 11].includes(house) ? 30 : 15;
    const decan = Math.floor(pos.degInSign / 10); // 0,1,2
    const drekkanaBala =
      (p === Planet.sun || p === Planet.mars || p === Planet.jupiter) && decan === 0
        ? 15
        : (p === Planet.venus || p === Planet.moon) && decan === 1
        ? 15
        : (p === Planet.saturn || p === Planet.mercury) && decan === 2
        ? 15
        : 0;

    const sthana = uchcha + saptavarga + ojayugma + ojayugmaNav + kendradi + drekkanaBala;

    // 2. Dig Bala (Directional strength: max 60 at best house cusp, 0 at opposite)
    const digZeroHouse: Record<Planet, number> = {
      [Planet.sun]: 4,
      [Planet.mars]: 4,
      [Planet.jupiter]: 7,
      [Planet.mercury]: 7,
      [Planet.moon]: 10,
      [Planet.venus]: 10,
      [Planet.saturn]: 1,
      [Planet.rahu]: 4,
      [Planet.ketu]: 10,
    };
    const zeroLon = norm360(chart.lagnaLon + (digZeroHouse[p] - 1) * 30);
    const dig = shortestAngle(pos.lon, zeroLon) / 3.0;

    // 3. Kala Bala (Natonnata + Paksha + Tribhaga + Ayana)
    const distFromMidnight = Math.min(localHour, 24 - localHour); // 0..12
    const natonnata =
      p === Planet.mercury
        ? 60
        : p === Planet.sun || p === Planet.jupiter || p === Planet.venus
        ? (distFromMidnight / 12) * 60
        : ((12 - distFromMidnight) / 12) * 60;

    const isNaturalBenefic = p === Planet.jupiter || p === Planet.venus || p === Planet.moon || p === Planet.mercury;
    const paksha = isNaturalBenefic ? moonSunAngle / 3.0 : (180 - moonSunAngle) / 3.0;
    const tribhaga = p === Planet.jupiter ? 60 : isDay ? 30 : 20;
    const ayana = 30 + 15 * sinD(pos.lon); // approx declination effect
    const kala = natonnata + paksha + tribhaga + ayana;

    // 4. Cheshta Bala (Motional strength)
    let cheshta = 30;
    if (p === Planet.sun) cheshta = ayana;
    else if (p === Planet.moon) cheshta = paksha;
    else cheshta = pos.retro ? 55 : 28 + 10 * Math.abs(cosD(pos.lon - chart.planets[Planet.sun].lon));

    // 5. Naisargika Bala
    const naisargika = NAISARGIKA_BALA[p];

    // 6. Drik Bala (net aspect strength from benefics & malefics)
    let drik = 15;
    for (const other of SEVEN_PLANETS) {
      if (other === p) continue;
      const diff = norm360(pos.lon - chart.planets[other].lon);
      // 7th house opposition = strong aspect
      const oppStrength = Math.max(0, 1 - Math.abs(diff - 180) / 45);
      const isBen = other === Planet.jupiter || other === Planet.venus || other === Planet.mercury || other === Planet.moon;
      drik += (isBen ? 15 : -12) * oppStrength;
    }
    drik = Math.max(-30, Math.min(45, drik));

    const totalVirupas = sthana + dig + kala + cheshta + naisargika + drik;
    const totalRupas = totalVirupas / 60.0;
    const requiredRupas = REQUIRED_RUPAS[p];

    const ishtaPhala = Math.sqrt(Math.max(0, uchcha * cheshta));
    const kashtaPhala = Math.sqrt(Math.max(0, (60 - uchcha) * (60 - cheshta)));

    return {
      planet: p,
      sthana: Number(sthana.toFixed(1)),
      dig: Number(dig.toFixed(1)),
      kala: Number(kala.toFixed(1)),
      cheshta: Number(cheshta.toFixed(1)),
      naisargika: Number(naisargika.toFixed(1)),
      drik: Number(drik.toFixed(1)),
      totalVirupas: Number(totalVirupas.toFixed(1)),
      totalRupas: Number(totalRupas.toFixed(2)),
      requiredRupas,
      ratio: Number((totalRupas / requiredRupas).toFixed(2)),
      ishtaPhala: Number(ishtaPhala.toFixed(1)),
      kashtaPhala: Number(kashtaPhala.toFixed(1)),
    };
  });

  const shadbalaMap = Object.fromEntries(shadbala.map((s) => [s.planet, s]));

  // Bhavabala for 12 houses
  const bhavabala: BhavabalaItem[] = [];
  for (let h = 1; h <= 12; h++) {
    const sign = ((chart.lagnaSign + h - 2) % 12) + 1;
    const lord = signLordOf(sign);
    const adhipatiBala = shadbalaMap[lord]?.totalVirupas ?? 300;
    // House nature digbala: Nara (3,6,7,11) strong at 1st, Jalachara (4,12) at 4th, Chatushpada (1,2,5,9,10) at 10th, Keeta (8) at 7th
    const digBala = [1, 4, 7, 10].includes(h) ? 45 : [2, 5, 9, 11].includes(h) ? 30 : 20;
    let drishtiBala = 0;
    for (const p of SEVEN_PLANETS) {
      const pHouse = chart.houseOf(p);
      const aspectDist = (((h - pHouse) % 12 + 12) % 12) + 1;
      const aspects =
        aspectDist === 7 ||
        (p === Planet.mars && (aspectDist === 4 || aspectDist === 8)) ||
        (p === Planet.jupiter && (aspectDist === 5 || aspectDist === 9)) ||
        (p === Planet.saturn && (aspectDist === 3 || aspectDist === 10));
      if (aspects) {
        const isBen = p === Planet.jupiter || p === Planet.venus || p === Planet.mercury || p === Planet.moon;
        drishtiBala += isBen ? 25 : -15;
      }
    }
    const totalVirupas = adhipatiBala + digBala + drishtiBala;
    bhavabala.push({
      house: h,
      sign,
      lord,
      adhipatiBala: Number(adhipatiBala.toFixed(1)),
      digBala,
      drishtiBala,
      totalVirupas: Number(totalVirupas.toFixed(1)),
      totalRupas: Number((totalVirupas / 60.0).toFixed(2)),
    });
  }

  return { shadbala, bhavabala };
}
