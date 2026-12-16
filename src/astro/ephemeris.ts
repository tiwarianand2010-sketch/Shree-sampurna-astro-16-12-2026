import {
  d2r,
  norm360,
  sinD,
  cosD,
  tanD,
  julianDay,
  deltaT,
  atan2D,
} from './astro_math';
import {
  AyanamsaType,
  BirthDetails,
  ChartData,
  Dignity,
  NodeType,
  Planet,
  PlanetPos,
} from './models';
import { utcOffsetHours } from './timezone';

import { Lang } from './strings';

export const AYANAMSA_META: Record<
  AyanamsaType,
  { id: AyanamsaType; labelHi: string; labelEn: string; shortHi: string; shortEn: string }
> = {
  lahiri: {
    id: 'lahiri',
    labelHi: 'लाहिरी (चित्रपक्ष)',
    labelEn: 'Lahiri (Chitrapaksha)',
    shortHi: 'लाहिरी',
    shortEn: 'Lahiri',
  },
  kp: {
    id: 'kp',
    labelHi: 'केपी (कृष्णमूर्ति न्यू)',
    labelEn: 'KP (Krishnamurti)',
    shortHi: 'केपी',
    shortEn: 'KP',
  },
  raman: {
    id: 'raman',
    labelHi: 'रमन (बी.वी. रमन)',
    labelEn: 'B.V. Raman',
    shortHi: 'रमन',
    shortEn: 'Raman',
  },
  sayana: {
    id: 'sayana',
    labelHi: 'सायन (ट्रॉपिकल 0°)',
    labelEn: 'Sayana (Tropical 0°)',
    shortHi: 'सायन',
    shortEn: 'Sayana',
  },
};

const AYANAMSA_10LANG_SHORT: Record<AyanamsaType, Record<Lang, string>> = {
  lahiri: { hi: 'लाहिरी', en: 'Lahiri', bn: 'লাহিড়ী', mr: 'लाहिरी', gu: 'લાહિરી', ta: 'லஹிரி', te: 'లహిరి', ml: 'ലാഹിരി', kn: 'ಲಹಿರಿ', zh: '拉希里' },
  kp: { hi: 'केपी', en: 'KP', bn: 'কেপি', mr: 'केपी', gu: 'કેપી', ta: 'கேபி', te: 'కేపీ', ml: 'കെപി', kn: 'ಕೆಪಿ', zh: 'KP' },
  raman: { hi: 'रमन', en: 'Raman', bn: 'রমন', mr: 'रमन', gu: 'રમન', ta: 'ரமன்', te: 'రమన్', ml: 'രമൻ', kn: 'ರಮನ್', zh: '拉曼' },
  sayana: { hi: 'सायन', en: 'Sayana', bn: 'সায়ন', mr: 'सायन', gu: 'સાયન', ta: 'சாயனம்', te: 'సాయనం', ml: 'സായനം', kn: 'ಸಾಯನ', zh: '回归黄道' },
};

const AYANAMSA_10LANG_FULL: Record<AyanamsaType, Record<Lang, string>> = {
  lahiri: {
    hi: 'लाहिरी (चित्रपक्ष)', en: 'Lahiri (Chitrapaksha)', bn: 'লাহিড়ী (চিত্রপক্ষ)', mr: 'लाहिरी (चित्रपक्ष)', gu: 'લાહિરી (ચિત્રપક્ષ)',
    ta: 'லஹிரி (சித்திரபக்ஷம்)', te: 'లహిరి (చిత్రపక్ష)', ml: 'ലാഹിരി (ചിത്രപക്ഷം)', kn: 'ಲಹಿರಿ (ಚಿತ್ರಪಕ್ಷ)', zh: '拉希里岁差 (Lahiri)',
  },
  kp: {
    hi: 'केपी (कृष्णमूर्ति न्यू)', en: 'KP (Krishnamurti)', bn: 'কেপি (কৃষ্ণমূর্তি)', mr: 'केपी (कृष्णमूर्ती)', gu: 'કેપી (કૃષ્ણમૂર્તિ)',
    ta: 'கேபி (கிருஷ்ணமூர்த்தி)', te: 'కేపీ (కృష్ణమూర్తి)', ml: 'കെപി (കൃഷ്ണമൂർത്തി)', kn: 'ಕೆಪಿ (ಕೃಷ್ಣಮೂರ್ತಿ)', zh: 'KP 克里希那穆提岁差',
  },
  raman: {
    hi: 'रमन (बी.वी. रमन)', en: 'B.V. Raman', bn: 'বি.ভি. রমন', mr: 'बी.व्ही. रमन', gu: 'બી.વી. રમન',
    ta: 'பி.வி. ரமன்', te: 'బి.వి. రమన్', ml: 'ബി.വി. രമൻ', kn: 'ಬಿ.ವಿ. ರಮನ್', zh: '拉曼岁差 (B.V. Raman)',
  },
  sayana: {
    hi: 'सायन (ट्रॉपिकल 0°)', en: 'Sayana (Tropical 0°)', bn: 'সায়ন (ট্রপিক্যাল ০°)', mr: 'सायन (ट्रॉपिकल ०°)', gu: 'સાયન (ટ્રોપિકલ ૦°)',
    ta: 'சாயனம் (வெப்பமண்டல 0°)', te: 'సాయనం (ట్రాపికల్ 0°)', ml: 'സായനം (ട്രോപ്പിക്കൽ 0°)', kn: 'ಸಾಯನ (ಟ್ರಾಪಿಕಲ್ 0°)', zh: '回归黄道制 (Tropical 0°)',
  },
};

export function getAyanamsaLabel(type: AyanamsaType, lang: Lang, short = false): string {
  const dict = short ? AYANAMSA_10LANG_SHORT : AYANAMSA_10LANG_FULL;
  return dict[type]?.[lang] ?? dict[type]?.en ?? type;
}

export class Ephemeris {
  /**
   * Julian centuries from J2000.0 (TT)
   */
  static tCenturies(utc: Date): number {
    const jd = julianDay(utc);
    const dec = utc.getUTCFullYear() + (utc.getUTCMonth() + 0.5) / 12.0;
    return (jd + deltaT(dec) / 86400.0 - 2451545.0) / 36525.0;
  }

  static precession(t: number): number {
    return (5028.796195 * t + 1.1054348 * t * t) / 3600.0;
  }

  /**
   * Selectable Ayanamsha in degrees:
   * - lahiri: Chitrapaksha (Spica = 180°)
   * - kp: Krishnamurti New (~5'52" less than Lahiri)
   * - raman: B.V. Raman (~1°26'54" less than Lahiri)
   * - sayana: Tropical (0°)
   */
  static ayanamsa(t: number, type: AyanamsaType = 'lahiri'): number {
    if (type === 'sayana') return 0.0;
    const t0 = (2435553.5 - 2451545.0) / 36525.0;
    const lahiri = 23.245524743 + (this.precession(t) - this.precession(t0));
    if (type === 'kp') return lahiri - 5.87 / 60.0;
    if (type === 'raman') return lahiri - (1.0 + 26.9 / 60.0);
    return lahiri;
  }

  static sunTropical(t: number): number {
    const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
    const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
    const c =
      (1.914602 - 0.004817 * t - 0.000014 * t * t) * sinD(m) +
      (0.019993 - 0.000101 * t) * sinD(2 * m) +
      0.000289 * sinD(3 * m);
    return norm360(l0 + c - 0.00569);
  }

  // D, M, M', F, coef (1e-6 deg): Meeus Table 47.A
  private static readonly moonTerms: number[][] = [
    [0, 0, 1, 0, 6288774],
    [2, 0, -1, 0, 1274027],
    [2, 0, 0, 0, 658314],
    [0, 0, 2, 0, 213618],
    [0, 1, 0, 0, -185116],
    [0, 0, 0, 2, -114332],
    [2, 0, -2, 0, 58793],
    [2, -1, -1, 0, 57066],
    [2, 0, 1, 0, 53322],
    [2, -1, 0, 0, 45758],
    [0, 1, -1, 0, -40923],
    [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383],
    [2, 0, 0, -2, 15327],
    [0, 0, 1, 2, -12528],
    [0, 0, 1, -2, 10980],
    [4, 0, -1, 0, 10675],
    [0, 0, 3, 0, 10034],
    [2, 0, -1, -2, 8752],
    [4, 0, -2, 0, 8548],
    [2, 1, -1, 0, -7888],
    [2, 1, 0, 0, -6766],
    [1, 0, -1, 0, -5163],
    [1, 1, 0, 0, 4987],
    [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994],
    [4, 0, 0, 0, 3861],
    [2, 0, -3, 0, 3665],
    [0, 1, -2, 0, -2689],
    [2, 0, -1, 2, -2602],
    [2, -1, -2, 0, 2390],
    [1, 0, 1, 0, -2348],
    [2, -2, 0, 0, 2236],
    [0, 1, 2, 0, -2120],
    [0, 2, 0, 0, -2069],
    [2, -2, -1, 0, 2048],
    [2, 0, 1, -2, -1773],
    [2, 0, 0, 2, -1595],
    [4, -1, -1, 0, 1215],
    [0, 0, 2, 2, -1110],
    [3, 0, -1, 0, -892],
    [2, 1, 1, 0, -810],
    [4, -1, -2, 0, 759],
    [0, 2, -1, 0, -713],
    [2, 2, -1, 0, -700],
    [2, 1, -2, 0, 691],
    [2, -1, 0, -2, 596],
    [4, 0, 1, 0, 549],
    [0, 0, 4, 0, 537],
    [4, -1, 0, 0, 520],
    [1, 0, -2, 0, -487],
    [2, 1, 0, -2, -399],
    [0, 0, 2, -2, -381],
    [1, 1, 1, 0, 351],
    [3, 0, -2, 0, -340],
    [4, 0, -3, 0, 330],
    [2, -1, 2, 0, 327],
    [0, 2, 1, 0, -323],
    [1, 1, -1, 0, 299],
    [2, 0, 3, 0, 294],
  ];

  static moonTropical(t: number): number {
    const t2 = t * t;
    const t3 = t2 * t;
    const t4 = t3 * t;
    const lp =
      218.3164477 +
      481267.88123421 * t -
      0.0015786 * t2 +
      t3 / 538841.0 -
      t4 / 65194000.0;
    const d =
      297.8501921 +
      445267.1114034 * t -
      0.0018819 * t2 +
      t3 / 545868.0 -
      t4 / 113065000.0;
    const ms =
      357.5291092 +
      35999.0502909 * t -
      0.0001536 * t2 +
      t3 / 24490000.0;
    const mp =
      134.9633964 +
      477198.8675055 * t +
      0.0087414 * t2 +
      t3 / 69699.0 -
      t4 / 14712000.0;
    const f =
      93.272095 +
      483202.0175233 * t -
      0.0036539 * t2 -
      t3 / 3526000.0 +
      t4 / 863310000.0;
    const a1 = 119.75 + 131.849 * t;
    const a2 = 53.09 + 479264.29 * t;
    const e = 1 - 0.002516 * t - 0.0000074 * t2;

    let s = 0.0;
    for (const r of this.moonTerms) {
      const m = r[1];
      const k = m === 0 ? 1.0 : Math.abs(m) === 1 ? e : e * e;
      s += r[4] * k * sinD(r[0] * d + m * ms + r[2] * mp + r[3] * f);
    }
    s += 3958 * sinD(a1) + 1962 * sinD(lp - f) + 318 * sinD(a2);
    return norm360(lp + s / 1e6);
  }

  // a, da, e, de, I, dI, L, dL, w, dw, node, dnode (JPL Standish)
  private static readonly elements: Record<string, number[]> = {
    mercury: [
      0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749,
      252.2503235, 149472.67411175, 77.45779628, 0.16047689, 48.33076593,
      -0.12534081,
    ],
    venus: [
      0.72333566, 0.0000039, 0.00677672, -0.00004107, 3.39467605, -0.0007889,
      181.9790995, 58517.81538729, 131.60246718, 0.00268329, 76.67984255,
      -0.27769418,
    ],
    earth: [
      1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531,
      -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0.0,
      0.0,
    ],
    mars: [
      1.52371034, 0.00001847, 0.0933941, 0.00007882, 1.84969142, -0.00813131,
      -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891,
      -0.29257343,
    ],
    jupiter: [
      5.202887, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714,
      34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909,
      0.20469106,
    ],
    saturn: [
      9.53667594, -0.0012506, 0.05386179, -0.00050991, 2.48599187, 0.00193609,
      49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448,
      -0.28867794,
    ],
  };

  private static helio(name: string, t: number): [number, number, number] {
    const el = this.elements[name];
    const a = el[0] + el[1] * t;
    const e = el[2] + el[3] * t;
    const inc = el[4] + el[5] * t;
    const l = el[6] + el[7] * t;
    const w = el[8] + el[9] * t;
    const node = el[10] + el[11] * t;
    const om = w - node;
    const mAnom = norm360(l - w + 180.0) - 180.0;
    const es = e / d2r;
    let ecc = mAnom + es * sinD(mAnom);
    for (let i = 0; i < 30; i++) {
      const dm = mAnom - (ecc - es * sinD(ecc));
      const de = dm / (1 - e * cosD(ecc));
      ecc += de;
      if (Math.abs(de) < 1e-9) break;
    }
    const xp = a * (cosD(ecc) - e);
    const yp = a * Math.sqrt(1 - e * e) * sinD(ecc);
    const co = cosD(om),
      so = sinD(om),
      cn = cosD(node),
      sn = sinD(node);
    const ci = cosD(inc),
      si = sinD(inc);
    const x =
      (co * cn - so * sn * ci) * xp + (-so * cn - co * sn * ci) * yp;
    const y =
      (co * sn + so * cn * ci) * xp + (-so * sn + co * cn * ci) * yp;
    const z = so * si * xp + co * si * yp;
    return [x, y, z];
  }

  static planetLonJ2000(name: string, t: number): number {
    const p = this.helio(name, t);
    const e = this.helio('earth', t);
    return norm360(atan2D(p[1] - e[1], p[0] - e[0]));
  }

  static meanNode(t: number): number {
    return norm360(
      125.0445479 -
        1934.1362891 * t +
        0.0020754 * t * t +
        (t * t * t) / 467441.0 -
        (t * t * t * t) / 60616000.0
    );
  }

  /**
   * True Lunar Node (Meeus Ch. 47 periodic perturbation terms added to Mean Node)
   */
  static trueNodeTropical(t: number): number {
    const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
    const m = 357.5291092 + 35999.0502909 * t - 0.0001536 * t * t;
    const mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t * t;
    const f = 93.272095 + 483202.0175233 * t - 0.0036539 * t * t;
    const delta =
      -1.4979 * sinD(2 * d - 2 * f) -
      0.15 * sinD(m) -
      0.1226 * sinD(2 * d) +
      0.1176 * sinD(2 * f) -
      0.0801 * sinD(2 * mp - 2 * f);
    return norm360(this.meanNode(t) + delta);
  }

  static gmst(jdUt: number): number {
    const t = (jdUt - 2451545.0) / 36525.0;
    return norm360(
      280.46061837 +
        360.98564736629 * (jdUt - 2451545.0) +
        0.000387933 * t * t -
        (t * t * t) / 38710000.0
    );
  }

  static ascendantTropical(jdUt: number, lat: number, lon: number): number {
    const t = (jdUt - 2451545.0) / 36525.0;
    const eps = 23.439291 - 0.0130042 * t;
    const th = norm360(this.gmst(jdUt) + lon);
    return norm360(
      atan2D(cosD(th), -(sinD(th) * cosD(eps) + tanD(lat) * sinD(eps)))
    );
  }

  static sidereal(
    utc: Date,
    ayanamsaType: AyanamsaType = 'lahiri',
    nodeType: NodeType = 'mean'
  ): Record<Planet, PlanetPos> {
    const t = this.tCenturies(utc);
    const ay = this.ayanamsa(t, ayanamsaType);
    const pr = this.precession(t);
    const dt = 1.0 / 36525.0; // 1 day

    function wrapDiff(a: number, b: number): number {
      let d = (((b - a) % 360.0) + 360.0) % 360.0;
      if (d > 180) d -= 360;
      return d;
    }

    function createPlanetPos(lon: number, retro: boolean): PlanetPos {
      const normalizedLon = norm360(lon);
      return {
        lon: normalizedLon,
        retro,
        sign: Math.floor(normalizedLon / 30) + 1,
        degInSign: normalizedLon % 30,
        nakshatra: Math.floor(normalizedLon / (360 / 27)) % 27,
        pada: Math.floor((normalizedLon % (360 / 27)) / (360 / 108)) + 1,
      };
    }

    const calcPlanet = (name: string): PlanetPos => {
      const l1 = this.planetLonJ2000(name, t);
      const l2 = this.planetLonJ2000(name, t + dt);
      return createPlanetPos(l1 + pr - ay, wrapDiff(l1, l2) < 0);
    };

    let rahuTrop: number;
    let nodeRetro = true;
    if (nodeType === 'true') {
      rahuTrop = this.trueNodeTropical(t);
      const nextNode = this.trueNodeTropical(t + dt / 24.0);
      nodeRetro = wrapDiff(rahuTrop, nextNode) < 0;
    } else {
      rahuTrop = this.meanNode(t);
      nodeRetro = true;
    }

    const rahuLon = norm360(rahuTrop - ay);
    const ketuLon = norm360(rahuLon + 180.0);

    return {
      [Planet.sun]: createPlanetPos(this.sunTropical(t) - ay, false),
      [Planet.moon]: createPlanetPos(this.moonTropical(t) - ay, false),
      [Planet.mars]: calcPlanet('mars'),
      [Planet.mercury]: calcPlanet('mercury'),
      [Planet.jupiter]: calcPlanet('jupiter'),
      [Planet.venus]: calcPlanet('venus'),
      [Planet.saturn]: calcPlanet('saturn'),
      [Planet.rahu]: createPlanetPos(rahuLon, nodeRetro),
      [Planet.ketu]: createPlanetPos(ketuLon, nodeRetro),
    };
  }
}

export function dignityOf(p: Planet, sign: number): Dignity {
  const exalt: Partial<Record<Planet, number>> = {
    [Planet.sun]: 1, // Aries
    [Planet.moon]: 2, // Taurus
    [Planet.mars]: 10, // Capricorn
    [Planet.mercury]: 6, // Virgo
    [Planet.jupiter]: 4, // Cancer
    [Planet.venus]: 12, // Pisces
    [Planet.saturn]: 7, // Libra
  };

  const own: Partial<Record<Planet, number[]>> = {
    [Planet.sun]: [5], // Leo
    [Planet.moon]: [4], // Cancer
    [Planet.mars]: [1, 8], // Aries, Scorpio
    [Planet.mercury]: [3, 6], // Gemini, Virgo
    [Planet.jupiter]: [9, 12], // Sagittarius, Pisces
    [Planet.venus]: [2, 7], // Taurus, Libra
    [Planet.saturn]: [10, 11], // Capricorn, Aquarius
  };

  const e = exalt[p];
  if (e === undefined) return Dignity.neutral;
  if (sign === e) return Dignity.exalted;
  if (sign === (((e - 1 + 6) % 12) + 1)) return Dignity.debilitated;
  if (own[p]?.includes(sign)) return Dignity.own;
  return Dignity.neutral;
}

export function computeChart(b: BirthDetails): ChartData {
  const local = b.dateTime;
  const wallMs = b.wallTime
    ? Date.UTC(
        b.wallTime.year,
        b.wallTime.month - 1,
        b.wallTime.day,
        b.wallTime.hours,
        b.wallTime.minutes,
        b.wallTime.seconds ?? 0
      )
    : Date.UTC(
        local.getFullYear(),
        local.getMonth(),
        local.getDate(),
        local.getHours(),
        local.getMinutes(),
        local.getSeconds(),
        local.getMilliseconds()
      );
  const off = b.utcOffsetOverride ?? utcOffsetHours(b.place, new Date(wallMs));
  const utc = new Date(wallMs - off * 3600 * 1000);
  const jd = julianDay(utc);
  const t = Ephemeris.tCenturies(utc);
  const ayanamsaId: AyanamsaType = b.ayanamsaType ?? 'lahiri';
  const nodeType: NodeType = b.nodeType ?? 'mean';
  const ay = Ephemeris.ayanamsa(t, ayanamsaId);
  const asc = norm360(
    Ephemeris.ascendantTropical(jd, b.place.lat, b.place.lon) - ay
  );
  const lagnaSign = Math.floor(asc / 30) + 1;
  const planets = Ephemeris.sidereal(utc, ayanamsaId, nodeType);

  return {
    lagnaLon: asc,
    lagnaSign,
    planets,
    utc,
    offsetHours: off,
    ayanamsa: AYANAMSA_META[ayanamsaId].shortEn,
    ayanamsaId,
    nodeType,
    ayanamsaValue: ay,
    // Note the fixed positive modulo calculation:
    houseOf: (p: Planet) =>
      (((planets[p].sign - lagnaSign) % 12 + 12) % 12) + 1,
  };
}
