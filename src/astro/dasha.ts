import { ChartData, Planet } from './models';
import { signLordOf } from './strings';

export const kDashaOrder: Planet[] = [
  Planet.ketu,
  Planet.venus,
  Planet.sun,
  Planet.moon,
  Planet.mars,
  Planet.rahu,
  Planet.jupiter,
  Planet.saturn,
  Planet.mercury,
];

export const kDashaYears: number[] = [7, 20, 6, 10, 7, 18, 16, 19, 17];
export const kYearDays = 365.25;

export interface DashaPeriod {
  lord: Planet;
  start: Date;
  end: Date;
  sub: DashaPeriod[];
  contains: (t: Date) => boolean;
}

function addYears(d: Date, years: number): Date {
  const ms = Math.round(years * kYearDays * 86400 * 1000);
  return new Date(d.getTime() + ms);
}

function createPeriod(
  lord: Planet,
  start: Date,
  end: Date,
  sub: DashaPeriod[]
): DashaPeriod {
  return {
    lord,
    start,
    end,
    sub,
    contains: (t: Date) => t.getTime() >= start.getTime() && t.getTime() < end.getTime(),
  };
}

function pratyantar(
  antarIdx: number,
  start: Date,
  antarYears: number
): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  let s = start;
  for (let i = 0; i < 9; i++) {
    const li = (antarIdx + i) % 9;
    const y = (antarYears * kDashaYears[li]) / 120.0;
    const e = addYears(s, y);
    out.push(createPeriod(kDashaOrder[li], s, e, []));
    s = e;
  }
  return out;
}

function antar(mahaIdx: number, start: Date, mahaYears: number): DashaPeriod[] {
  const out: DashaPeriod[] = [];
  let s = start;
  for (let i = 0; i < 9; i++) {
    const li = (mahaIdx + i) % 9;
    const y = (mahaYears * kDashaYears[li]) / 120.0;
    const e = addYears(s, y);
    out.push(createPeriod(kDashaOrder[li], s, e, pratyantar(li, s, y)));
    s = e;
  }
  return out;
}

/**
 * Vimshottari Dasha calculation (Mahadasha -> Antardasha -> Pratyantardasha)
 */
export function vimshottari(moonLon: number, birthUtc: Date): DashaPeriod[] {
  const span = 360.0 / 27.0; // 13°20'
  const nak = Math.floor(moonLon / span) % 27;
  const frac = (moonLon % span) / span;
  const idx = nak % 9;

  let start = addYears(birthUtc, -kDashaYears[idx] * frac);
  const result: DashaPeriod[] = [];

  for (let i = 0; i < 9; i++) {
    const li = (idx + i) % 9;
    const years = kDashaYears[li];
    const end = addYears(start, years);
    result.push(createPeriod(kDashaOrder[li], start, end, antar(li, start, years)));
    start = end;
  }
  return result;
}

export function currentDashaTriplet(
  dashaList: DashaPeriod[],
  at: Date = new Date()
): { maha: DashaPeriod; antar?: DashaPeriod; pratyantar?: DashaPeriod } {
  const maha = dashaList.find((m) => m.contains(at)) ?? dashaList[0];
  const antarPeriod = maha?.sub.find((a) => a.contains(at)) ?? maha?.sub[0];
  const pratyantarPeriod =
    antarPeriod?.sub.find((p) => p.contains(at)) ?? antarPeriod?.sub[0];
  return { maha, antar: antarPeriod, pratyantar: pratyantarPeriod };
}

/* ===========================
   YOGINI DASHA (36-Year Cycle)
   =========================== */

export interface YoginiInfo {
  id: string;
  nameHi: string;
  nameEn: string;
  lord: Planet;
  years: number;
}

export const kYoginis: YoginiInfo[] = [
  { id: 'mangala', nameHi: 'मंगला', nameEn: 'Mangala', lord: Planet.moon, years: 1 },
  { id: 'pingala', nameHi: 'पिंगला', nameEn: 'Pingala', lord: Planet.sun, years: 2 },
  { id: 'dhanya', nameHi: 'धान्या', nameEn: 'Dhanya', lord: Planet.jupiter, years: 3 },
  { id: 'bhramari', nameHi: 'भ्रामरी', nameEn: 'Bhramari', lord: Planet.mars, years: 4 },
  { id: 'bhadrika', nameHi: 'भद्रिका', nameEn: 'Bhadrika', lord: Planet.mercury, years: 5 },
  { id: 'ulka', nameHi: 'उल्का', nameEn: 'Ulka', lord: Planet.saturn, years: 6 },
  { id: 'siddha', nameHi: 'सिद्धा', nameEn: 'Siddha', lord: Planet.venus, years: 7 },
  { id: 'sankata', nameHi: 'संकटा', nameEn: 'Sankata', lord: Planet.rahu, years: 8 },
];

export interface YoginiPeriod {
  yogini: YoginiInfo;
  start: Date;
  end: Date;
  sub: { yogini: YoginiInfo; start: Date; end: Date }[];
  contains: (t: Date) => boolean;
}

export function yoginiDasha(
  moonLon: number,
  birthUtc: Date,
  cycles: number = 3
): YoginiPeriod[] {
  const span = 360.0 / 27.0;
  const nak0 = Math.floor(moonLon / span) % 27; // 0..26
  const nak1 = nak0 + 1; // 1..27
  const frac = (moonLon % span) / span;
  // Classical rule: (Nakshatra + 3) mod 8 => 1..8 (0 becomes 8)
  const mod8 = (nak1 + 3) % 8;
  const startIdx = mod8 === 0 ? 7 : mod8 - 1; // 0..7

  let s = addYears(birthUtc, -kYoginis[startIdx].years * frac);
  const periods: YoginiPeriod[] = [];

  for (let c = 0; c < cycles; c++) {
    for (let i = 0; i < 8; i++) {
      const idx = (startIdx + i) % 8;
      const yInfo = kYoginis[idx];
      const e = addYears(s, yInfo.years);

      // Antardashas inside this Yogini Mahadasha
      const sub: { yogini: YoginiInfo; start: Date; end: Date }[] = [];
      let subS = s;
      for (let j = 0; j < 8; j++) {
        const sIdx = (idx + j) % 8;
        const subY = kYoginis[sIdx];
        const subDur = (yInfo.years * subY.years) / 36.0;
        const subE = addYears(subS, subDur);
        sub.push({ yogini: subY, start: subS, end: subE });
        subS = subE;
      }

      const startCopy = s;
      const endCopy = e;
      periods.push({
        yogini: yInfo,
        start: startCopy,
        end: endCopy,
        sub,
        contains: (t: Date) =>
          t.getTime() >= startCopy.getTime() && t.getTime() < endCopy.getTime(),
      });
      s = e;
    }
  }

  return periods;
}

/* ===========================
   BHRIGU CHAKRA PADDHATI (BCP)
   =========================== */

export interface BcpHouseNode {
  house: number; // 1..12
  sign: number; // 1..12
  lord: Planet;
  occupants: Planet[];
  ages: number[]; // e.g., [1, 13, 25, 37, 49, 61, 73, 85]
  isActiveNow: boolean;
}

export interface BcpAnalysis {
  currentAgeRunning: number; // e.g. 32nd year running
  completedYears: number;
  activeHouse: number; // 1..12
  nodes: BcpHouseNode[];
}

export function computeBcp(
  chart: ChartData,
  birthUtc: Date,
  now: Date = new Date()
): BcpAnalysis {
  const diffYears = (now.getTime() - birthUtc.getTime()) / (kYearDays * 86400 * 1000);
  const completedYears = Math.max(0, Math.floor(diffYears));
  const currentAgeRunning = completedYears + 1;
  const activeHouse = ((currentAgeRunning - 1) % 12) + 1;

  const nodes: BcpHouseNode[] = [];
  for (let h = 1; h <= 12; h++) {
    const sign = ((chart.lagnaSign + h - 2) % 12) + 1;
    const lord = signLordOf(sign);
    const occupants = Object.values(Planet).filter((p) => chart.houseOf(p) === h);
    const ages: number[] = [];
    for (let k = 0; k < 8; k++) {
      ages.push(h + k * 12);
    }
    nodes.push({
      house: h,
      sign,
      lord,
      occupants,
      ages,
      isActiveNow: h === activeHouse,
    });
  }

  return {
    currentAgeRunning,
    completedYears,
    activeHouse,
    nodes,
  };
}
