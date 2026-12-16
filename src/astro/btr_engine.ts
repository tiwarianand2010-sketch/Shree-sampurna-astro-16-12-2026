import {
  AyanamsaType,
  BirthDetails,
  ChartData,
  NodeType,
  Place,
  Planet,
} from './models';
import { computeChart } from './ephemeris';
import { currentDashaTriplet, kDashaOrder, kDashaYears, vimshottari } from './dasha';
import {
  dashamshaSign,
  navamsaSign,
  saptamamshaSign,
} from './varga';
import { computeSpecialLagnas } from './panchang';
import { S, signLordOf } from './strings';
import { Lang } from './strings';
import { tr } from './i18n_ui';

export type BtrEventCategory =
  | 'marriage'
  | 'career'
  | 'childbirth'
  | 'relocation'
  | 'property'
  | 'education'
  | 'health';

export type BtrTrait =
  | 'any'
  | 'leadership'
  | 'intellectual'
  | 'creative'
  | 'spiritual'
  | 'service';

export interface BtrLifeEvent {
  id: string;
  category: BtrEventCategory;
  dateStr: string; // YYYY-MM-DD
  note?: string;
}

export interface BtrTransitionMarker {
  timeStr: string;
  minutesFromMidnight: number;
  kind: 'd1' | 'd9' | 'd10';
  fromSign: number;
  toSign: number;
}

export interface BtrCandidateEvidence {
  eventId: string;
  category: BtrEventCategory;
  mahaLord: Planet;
  antarLord: Planet;
  score: number;
  reasonHi: string;
  reasonEn: string;
}

export interface BtrCandidate {
  timeStr: string;
  minutesFromMidnight: number;
  totalScore: number; // 0..100
  d1Sign: number;
  d9Sign: number;
  d10Sign: number;
  d7Sign: number;
  lagnaSubLord: Planet;
  pranapadaVerified: boolean;
  pranapadaSign: number;
  moonStarLord: Planet;
  chart: ChartData;
  evidences: BtrCandidateEvidence[];
  summaryHi: string;
  summaryEn: string;
}

export interface BtrAnalysisResult {
  bestCandidate: BtrCandidate;
  topCandidates: BtrCandidate[];
  transitions: BtrTransitionMarker[];
  allSamplesCount: number;
}

const EVENT_RULES: Record<
  BtrEventCategory,
  { houses: number[]; karakas: Planet[]; labelHi: string; labelEn: string }
> = {
  marriage: {
    houses: [7, 2, 11, 5],
    karakas: [Planet.venus, Planet.jupiter],
    labelHi: 'विवाह / संबंध',
    labelEn: 'Marriage / Partnership',
  },
  career: {
    houses: [10, 6, 11, 2],
    karakas: [Planet.sun, Planet.saturn, Planet.mercury, Planet.mars],
    labelHi: 'नौकरी / करियर उन्नति',
    labelEn: 'Job / Career Rise',
  },
  childbirth: {
    houses: [5, 9, 2, 11],
    karakas: [Planet.jupiter, Planet.moon],
    labelHi: 'संतान प्राप्ति',
    labelEn: 'Childbirth',
  },
  relocation: {
    houses: [9, 12, 3, 4],
    karakas: [Planet.rahu, Planet.moon, Planet.saturn],
    labelHi: 'विदेश यात्रा / स्थान परिवर्तन',
    labelEn: 'Travel / Relocation',
  },
  property: {
    houses: [4, 11, 2, 9],
    karakas: [Planet.mars, Planet.venus, Planet.moon],
    labelHi: 'भूमि / घर / वाहन खरीद',
    labelEn: 'Property / Vehicle',
  },
  education: {
    houses: [4, 5, 9, 2],
    karakas: [Planet.mercury, Planet.jupiter],
    labelHi: 'उच्च शिक्षा / डिग्री',
    labelEn: 'Education / Degree',
  },
  health: {
    houses: [6, 8, 12, 1],
    karakas: [Planet.saturn, Planet.mars, Planet.rahu, Planet.ketu],
    labelHi: 'स्वास्थ्य / बड़ा बदलाव',
    labelEn: 'Health / Turning Point',
  },
};

function kpSubLordOfLon(lon: number): { starLord: Planet; subLord: Planet } {
  const norm = ((lon % 360) + 360) % 360;
  const nakSpan = 360.0 / 27.0;
  const nakIdx = Math.floor(norm / nakSpan) % 27;
  const startIdx = nakIdx % 9;
  const degInNak = norm - nakIdx * nakSpan;

  let acc = 0;
  for (let i = 0; i < 9; i++) {
    const li = (startIdx + i) % 9;
    const subSpan = (nakSpan * kDashaYears[li]) / 120.0;
    if (degInNak <= acc + subSpan + 1e-9 || i === 8) {
      return {
        starLord: kDashaOrder[startIdx],
        subLord: kDashaOrder[li],
      };
    }
    acc += subSpan;
  }
  return { starLord: kDashaOrder[startIdx], subLord: kDashaOrder[startIdx] };
}

function ownedHouses(planet: Planet, lagnaSign: number): number[] {
  const out: number[] = [];
  for (let s = 1; s <= 12; s++) {
    if (signLordOf(s) === planet) {
      out.push((((s - lagnaSign) % 12 + 12) % 12) + 1);
    }
  }
  return out;
}

function parseMinutes(timeStr: string): number {
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? Math.max(0, Math.min(23, hRaw)) : 6;
  const m = Number.isFinite(mRaw) ? Math.max(0, Math.min(59, mRaw)) : 0;
  return h * 60 + m;
}

export function formatMinutesAsHHMM(totalMin: number): string {
  const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function runBirthTimeRectification(opts: {
  baseDetails: BirthDetails;
  startTimeStr: string;
  endTimeStr: string;
  stepMinutes?: number;
  events: BtrLifeEvent[];
  trait?: BtrTrait;
  ayanamsaType?: AyanamsaType;
  nodeType?: NodeType;
}): BtrAnalysisResult {
  const wt = opts.baseDetails.wallTime ?? {
    year: 1995,
    month: 1,
    day: 1,
    hours: 6,
    minutes: 30,
  };
  const place: Place = opts.baseDetails.place;
  const ayType: AyanamsaType = opts.ayanamsaType ?? opts.baseDetails.ayanamsaType ?? 'lahiri';
  const nodeType: NodeType = opts.nodeType ?? opts.baseDetails.nodeType ?? 'mean';

  const startMin = parseMinutes(opts.startTimeStr);
  let endMin = parseMinutes(opts.endTimeStr);
  if (endMin < startMin) {
    endMin += 1440;
  }
  const span = Math.max(2, Math.min(720, endMin - startMin));
  const step = Math.max(1, Math.min(15, opts.stepMinutes ?? (span > 180 ? 4 : 2)));

  const candidates: BtrCandidate[] = [];
  const transitions: BtrTransitionMarker[] = [];

  let prevD1 = -1;
  let prevD9 = -1;
  let prevD10 = -1;

  for (let offset = 0; offset <= span; offset += step) {
    const mTotal = startMin + offset;
    const dayShift = Math.floor(mTotal / 1440);
    const modMin = mTotal % 1440;
    const hh = Math.floor(modMin / 60);
    const mm = modMin % 60;
    const timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

    const candidateDate = new Date(Date.UTC(wt.year, wt.month - 1, wt.day + dayShift, hh, mm));
    const candDetails: BirthDetails = {
      name: opts.baseDetails.name,
      dateTime: candidateDate,
      place,
      utcOffsetOverride: opts.baseDetails.utcOffsetOverride,
      ayanamsaType: ayType,
      nodeType,
      wallTime: {
        year: candidateDate.getUTCFullYear(),
        month: candidateDate.getUTCMonth() + 1,
        day: candidateDate.getUTCDate(),
        hours: hh,
        minutes: mm,
      },
    };

    const chart = computeChart(candDetails);
    const d1Sign = chart.lagnaSign;
    const d9Sign = navamsaSign(chart.lagnaLon);
    const d10Sign = dashamshaSign(chart.lagnaLon);
    const d7Sign = saptamamshaSign(chart.lagnaLon);

    if (prevD1 !== -1) {
      if (d1Sign !== prevD1) {
        transitions.push({ timeStr, minutesFromMidnight: modMin, kind: 'd1', fromSign: prevD1, toSign: d1Sign });
      }
      if (d9Sign !== prevD9) {
        transitions.push({ timeStr, minutesFromMidnight: modMin, kind: 'd9', fromSign: prevD9, toSign: d9Sign });
      }
      if (d10Sign !== prevD10) {
        transitions.push({ timeStr, minutesFromMidnight: modMin, kind: 'd10', fromSign: prevD10, toSign: d10Sign });
      }
    }
    prevD1 = d1Sign;
    prevD9 = d9Sign;
    prevD10 = d10Sign;

    const dashaList = vimshottari(chart.planets[Planet.moon].lon, chart.utc);
    const specialLagnas = computeSpecialLagnas(chart, place);
    const pranapada = specialLagnas.find((s) => s.id === 'pranapada');
    const pranapadaSign = pranapada?.sign ?? d1Sign;
    const moonSign = chart.planets[Planet.moon].sign;

    // Classical BPHS Pranapada Shodhana: trine (1,5,9) or 7th from Natal Moon or Lagna
    const distFromMoon = (((pranapadaSign - moonSign) % 12 + 12) % 12) + 1;
    const distFromLagna = (((pranapadaSign - d1Sign) % 12 + 12) % 12) + 1;
    const pranapadaVerified =
      [1, 5, 9, 7].includes(distFromMoon) || [1, 5, 9, 7].includes(distFromLagna);

    const lagnaSub = kpSubLordOfLon(chart.lagnaLon);
    const moonSub = kpSubLordOfLon(chart.planets[Planet.moon].lon);

    // Base Classical Shodhana score (Pranapada + KP Lagna-Moon sub-lord link)
    let baseScore = pranapadaVerified ? 22 : 8;
    const lagnaLord = signLordOf(d1Sign);
    if (
      lagnaSub.subLord === moonSub.starLord ||
      lagnaSub.subLord === moonSub.subLord ||
      lagnaSub.subLord === lagnaLord
    ) {
      baseScore += 10;
    }

    // Temperament / Personality trait alignment
    if (opts.trait && opts.trait !== 'any') {
      const lagnaHouseOfSun = chart.houseOf(Planet.sun);
      const lagnaHouseOfMerc = chart.houseOf(Planet.mercury);
      const lagnaHouseOfVen = chart.houseOf(Planet.venus);
      const lagnaHouseOfJup = chart.houseOf(Planet.jupiter);
      const lagnaHouseOfSat = chart.houseOf(Planet.saturn);

      const fireSigns = [1, 5, 9];
      const airEarthSigns = [3, 6, 7, 11];
      const waterSigns = [4, 8, 12];

      if (opts.trait === 'leadership' && (fireSigns.includes(d1Sign) || [1, 10].includes(lagnaHouseOfSun))) {
        baseScore += 8;
      } else if (opts.trait === 'intellectual' && (airEarthSigns.includes(d1Sign) || [1, 4, 5, 10].includes(lagnaHouseOfMerc))) {
        baseScore += 8;
      } else if (opts.trait === 'creative' && ([2, 7, 12].includes(d1Sign) || [1, 5, 7].includes(lagnaHouseOfVen))) {
        baseScore += 8;
      } else if (opts.trait === 'spiritual' && (waterSigns.includes(d1Sign) || [9, 12].includes(d1Sign) || [1, 5, 9, 12].includes(lagnaHouseOfJup))) {
        baseScore += 8;
      } else if (opts.trait === 'service' && ([6, 10, 11].includes(d1Sign) || [1, 6, 10].includes(lagnaHouseOfSat))) {
        baseScore += 8;
      }
    }

    // Score each user-supplied Life Event
    const evidences: BtrCandidateEvidence[] = [];
    let eventsTotal = 0;

    for (const ev of opts.events) {
      if (!ev.dateStr) continue;
      const [ey, em, ed] = ev.dateStr.split('-').map(Number);
      if (!Number.isFinite(ey) || ey < 1900) continue;
      const evDate = new Date(Date.UTC(ey, (em || 6) - 1, ed || 15, 12, 0));
      if (evDate.getTime() < chart.utc.getTime()) continue;

      const triplet = currentDashaTriplet(dashaList, evDate);
      const mahaLord = triplet.maha.lord;
      const antarLord = triplet.antar?.lord ?? mahaLord;

      const rule = EVENT_RULES[ev.category];
      const mahaHouses = new Set<number>([
        chart.houseOf(mahaLord),
        ...ownedHouses(mahaLord, d1Sign),
      ]);
      const antarHouses = new Set<number>([
        chart.houseOf(antarLord),
        ...ownedHouses(antarLord, d1Sign),
      ]);

      let evScore = 0;
      const matchedH: number[] = [];
      for (const h of rule.houses) {
        const hitMaha = mahaHouses.has(h);
        const hitAntar = antarHouses.has(h);
        if (hitMaha && hitAntar) {
          evScore += 28;
          matchedH.push(h);
        } else if (hitAntar) {
          evScore += 18;
          matchedH.push(h);
        } else if (hitMaha) {
          evScore += 14;
          matchedH.push(h);
        }
      }

      if (rule.karakas.includes(mahaLord)) evScore += 12;
      if (rule.karakas.includes(antarLord)) evScore += 16;

      // Varga confirmation boost
      if (ev.category === 'marriage') {
        const d9Lord = signLordOf(d9Sign);
        const d9SeventhLord = signLordOf(((d9Sign + 6 - 1) % 12) + 1);
        if (d9Lord === mahaLord || d9Lord === antarLord || d9SeventhLord === antarLord) {
          evScore += 15;
        }
      } else if (ev.category === 'career') {
        const d10TenthLord = signLordOf(((d10Sign + 9 - 1) % 12) + 1);
        if (d10TenthLord === mahaLord || d10TenthLord === antarLord) {
          evScore += 15;
        }
      } else if (ev.category === 'childbirth') {
        const d7FifthLord = signLordOf(((d7Sign + 4 - 1) % 12) + 1);
        if (d7FifthLord === mahaLord || d7FifthLord === antarLord) {
          evScore += 15;
        }
      }

      evScore = Math.min(100, evScore);
      eventsTotal += evScore;

      const uniqueH = Array.from(new Set(matchedH)).slice(0, 3);
      evidences.push({
        eventId: ev.id,
        category: ev.category,
        mahaLord,
        antarLord,
        score: evScore,
        reasonHi:
          uniqueH.length > 0
            ? `${S.planet(mahaLord, 'hi')}-${S.planet(antarLord, 'hi')} दशा ने भाव ${uniqueH.join(', ')} सक्रिय किया`
            : `${S.planet(mahaLord, 'hi')}-${S.planet(antarLord, 'hi')} दशा का आंशिक योग`,
        reasonEn:
          uniqueH.length > 0
            ? `${S.planet(mahaLord, 'en')}-${S.planet(antarLord, 'en')} Dasha activated houses ${uniqueH.join(', ')}`
            : `${S.planet(mahaLord, 'en')}-${S.planet(antarLord, 'en')} partial Dasha link`,
      });
    }

    const avgEventScore = evidences.length > 0 ? eventsTotal / evidences.length : 45;
    const totalScore = Math.min(
      99,
      Math.max(12, Math.round(baseScore * 0.35 + avgEventScore * 0.65 + (pranapadaVerified ? 14 : 0)))
    );

    const summaryHi = pranapadaVerified
      ? `प्राणपद लग्न (${S.sign(pranapadaSign, 'hi')}) चंद्र/लग्न से त्रिकोण-सप्तम में शुद्ध · लग्न उपस्वामी ${S.planet(lagnaSub.subLord, 'hi')}`
      : `D9 नवमांश ${S.sign(d9Sign, 'hi')} व लग्न उपस्वामी ${S.planet(lagnaSub.subLord, 'hi')} आधारित गणना`;

    const summaryEn = pranapadaVerified
      ? `Pranapada (${S.sign(pranapadaSign, 'en')}) verified in trine/7th · Lagna Sub-Lord ${S.planet(lagnaSub.subLord, 'en')}`
      : `D9 Navamsha ${S.sign(d9Sign, 'en')} with Lagna Sub-Lord ${S.planet(lagnaSub.subLord, 'en')}`;

    candidates.push({
      timeStr,
      minutesFromMidnight: modMin,
      totalScore,
      d1Sign,
      d9Sign,
      d10Sign,
      d7Sign,
      lagnaSubLord: lagnaSub.subLord,
      pranapadaVerified,
      pranapadaSign,
      moonStarLord: moonSub.starLord,
      chart,
      evidences,
      summaryHi,
      summaryEn,
    });
  }

  // Group adjacent identical signatures, keeping highest scoring timestamps + diversity across D9 changes
  const sorted = [...candidates].sort((a, b) => b.totalScore - a.totalScore);
  const picked: BtrCandidate[] = [];
  const seenKeys = new Set<string>();
  for (const cand of sorted) {
    const sigKey = `${cand.d1Sign}-${cand.d9Sign}-${cand.lagnaSubLord}-${cand.pranapadaVerified ? 1 : 0}`;
    if (!seenKeys.has(sigKey)) {
      seenKeys.add(sigKey);
      picked.push(cand);
    }
    if (picked.length >= 6) break;
  }

  // Fallback if fewer than 6 unique signatures exist in small window
  for (const cand of sorted) {
    if (picked.length >= 6) break;
    if (!picked.includes(cand)) picked.push(cand);
  }

  const bestCandidate = picked[0] ?? sorted[0] ?? candidates[0];
  return {
    bestCandidate,
    topCandidates: picked,
    transitions,
    allSamplesCount: candidates.length,
  };
}

export function getBtrCategoryLabel(cat: BtrEventCategory, lang: Lang): string {
  const r = EVENT_RULES[cat];
  return tr(lang, r.labelHi, r.labelEn);
}
