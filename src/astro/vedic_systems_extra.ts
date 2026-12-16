import { BirthDetails, ChartData, Dignity, Planet } from './models';
import { norm360 } from './astro_math';
import { dignityOf } from './ephemeris';
import { Lang, S, nakshatraLordOf, signLordOf } from './strings';
import {
  bhavaChalitInfo,
  buildPlanetMeta,
  ChartView,
  divisionalView,
  navamsaSign,
  rashiRelationOf,
  dashamshaSign,
  chaturvimshamshaSign,
} from './varga';
import {
  BAV_TABLES,
  computeAshtakavarga,
  computeShadbalaAndBhavabala,
  getPlanetCondition,
  SEVEN_PLANETS,
  SourceKey,
} from './strength';
import { computeJaiminiAnalysis, computeKpAnalysis, CharaKarakaItem } from './kp_bnn_jaimini';
import { DashaPeriod, currentDashaTriplet } from './dasha';
import { TransitInfo } from './transit';
import { computeAvakahada, MaitriLevel } from './comprehensive_report_engine';
import { generatePhaladeshReport } from './phaladesh_engine';
import { computeNumerology, computeVarshaphal } from './varshaphal_lalkitab_numerology';
import { computePanchang } from './panchang';

/* ===================================================
   1. KARAKAMSHA & SWAMSHA CHARTS (JAIMINI)
   =================================================== */

export interface KarakamshaSwamshaResult {
  ak: CharaKarakaItem;
  akD9Sign: number;
  karakamshaView: ChartView; // D1 planets placed relative to AK's D9 sign as Lagna
  swamshaView: ChartView; // D9 planets placed relative to AK's D9 sign as Lagna
  karakamshaPlanetsInLagna: Planet[];
  swamshaPlanetsInLagna: Planet[];
}

export function computeKarakamshaAndSwamsha(chart: ChartData): KarakamshaSwamshaResult {
  const jaimini = computeJaiminiAnalysis(chart);
  const ak = jaimini.karakas[0];
  const akD9Sign = navamsaSign(chart.planets[ak.planet].lon);

  const d1Signs = {} as Record<Planet, number>;
  const d9Signs = {} as Record<Planet, number>;
  for (const p of Object.values(Planet)) {
    d1Signs[p] = chart.planets[p].sign;
    d9Signs[p] = navamsaSign(chart.planets[p].lon);
  }

  const karakamshaView: ChartView = {
    lagnaSign: akD9Sign,
    signs: d1Signs,
    planetMeta: buildPlanetMeta(chart, d1Signs),
  };

  const swamshaView: ChartView = {
    lagnaSign: akD9Sign,
    signs: d9Signs,
    planetMeta: buildPlanetMeta(chart, d9Signs),
  };

  const karakamshaPlanetsInLagna = Object.values(Planet).filter(
    (p) => d1Signs[p] === akD9Sign
  );
  const swamshaPlanetsInLagna = Object.values(Planet).filter(
    (p) => d9Signs[p] === akD9Sign
  );

  return {
    ak,
    akD9Sign,
    karakamshaView,
    swamshaView,
    karakamshaPlanetsInLagna,
    swamshaPlanetsInLagna,
  };
}

/* ===================================================
   2. CHALIT TABLE (START, BHAVA MADHYA, END)
   =================================================== */

export interface ChalitTableRow {
  house: number;
  startLon: number;
  startSign: number;
  startDegInSign: number;
  midLon: number;
  midSign: number;
  midDegInSign: number;
  endLon: number;
  endSign: number;
  endDegInSign: number;
  lord: Planet;
  occupants: Planet[];
}

export function computeChalitTable(chart: ChartData): ChalitTableRow[] {
  const chalit = bhavaChalitInfo(chart);
  const rows: ChalitTableRow[] = [];

  for (let h = 1; h <= 12; h++) {
    const midLon = norm360(chart.lagnaLon + (h - 1) * 30.0);
    const startLon = norm360(midLon - 15.0);
    const endLon = norm360(midLon + 15.0);

    const startSign = Math.floor(startLon / 30) + 1;
    const midSign = Math.floor(midLon / 30) + 1;
    const endSign = Math.floor(endLon / 30) + 1;

    const occupants = Object.values(Planet).filter((p) => chalit.bhavaOf[p] === h);

    rows.push({
      house: h,
      startLon,
      startSign,
      startDegInSign: startLon % 30,
      midLon,
      midSign,
      midDegInSign: midLon % 30,
      endLon,
      endSign,
      endDegInSign: endLon % 30,
      lord: signLordOf(midSign),
      occupants,
    });
  }

  return rows;
}

/* ===================================================
   3. PRASTARA ASHTAKAVARGA (8 CONTRIBUTORS × 12 SIGNS)
   =================================================== */

export interface PrastaraContributorRow {
  contributor: SourceKey;
  refSign: number;
  cells: number[]; // 12 signs (Aries=0 .. Pisces=11), each 0 or 1
  total: number;
}

export interface PrastaraPlanetTable {
  planet: Planet;
  rows: PrastaraContributorRow[];
  signTotals: number[]; // length 12 (Aries..Pisces)
  grandTotal: number;
}

export function computePrastaraAshtakavarga(
  chart: ChartData
): Record<Planet, PrastaraPlanetTable> {
  const sources: SourceKey[] = [...SEVEN_PLANETS, 'lagna'];
  const sourceSign = (src: SourceKey): number =>
    src === 'lagna' ? chart.lagnaSign : chart.planets[src].sign;

  const result = {} as Record<Planet, PrastaraPlanetTable>;

  for (const p of SEVEN_PLANETS) {
    const rules = BAV_TABLES[p];
    const signTotals = new Array(12).fill(0);
    const rows: PrastaraContributorRow[] = [];

    for (const src of sources) {
      const refSign = sourceSign(src);
      const offsets = rules[src] ?? [];
      const cells = new Array(12).fill(0);

      for (const off of offsets) {
        const targetSignIdx = (refSign - 1 + (off - 1)) % 12;
        cells[targetSignIdx] = 1;
        signTotals[targetSignIdx] += 1;
      }

      rows.push({
        contributor: src,
        refSign,
        cells,
        total: cells.reduce((a, b) => a + b, 0),
      });
    }

    result[p] = {
      planet: p,
      rows,
      signTotals,
      grandTotal: signTotals.reduce((a, b) => a + b, 0),
    };
  }

  return result;
}

/* ===================================================
   4. ASPECTS ON HOUSE MIDPOINTS (BHAVA MADHYA DRISHTI)
   =================================================== */

export interface BhavaMidpointAspectCell {
  planet: Planet;
  virupas: number; // 0..60
  rupas: number; // 0..1.00
  isBenefic: boolean;
  labelHi: string;
  labelEn: string;
}

export interface BhavaMidpointAspectRow {
  house: number;
  midLon: number;
  midSign: number;
  aspects: Record<Planet, BhavaMidpointAspectCell>;
  netBeneficVirupas: number;
  netMaleficVirupas: number;
  netScoreVirupas: number;
}

/**
 * BPHS Ch. 26 Sphuta Drishti formula (0..60 Shashtiamsa Virupas)
 * for any angular separation `arc` = norm360(targetLon - planetLon).
 */
export function bphsDrishtiVirupas(planet: Planet, arcDeg: number): number {
  const arc = norm360(arcDeg);
  let v = 0;

  if (arc >= 30 && arc < 60) {
    v = (arc - 30) * 0.5;
  } else if (arc >= 60 && arc < 90) {
    v = 15 + (arc - 60);
  } else if (arc >= 90 && arc < 120) {
    v = 45 - (arc - 90) * 0.5;
  } else if (arc >= 120 && arc < 150) {
    v = 30 - (arc - 120);
  } else if (arc >= 150 && arc < 180) {
    v = (arc - 150) * 2.0;
  } else if (arc >= 180 && arc <= 300) {
    v = (300 - arc) * 0.5;
  }

  // Special Planetary Full/Enhanced Aspects (BPHS Ch. 26)
  if (planet === Planet.saturn) {
    // 3rd (60..90) and 10th (270..300) gain +45
    if (arc >= 60 && arc <= 90) v = Math.min(60, v + 45);
    if (arc >= 270 && arc <= 300) v = Math.min(60, v + 45);
  } else if (planet === Planet.jupiter) {
    // 5th (120..150) and 9th (240..270) gain +30 (45 in peak)
    if (arc >= 120 && arc <= 150) v = Math.min(60, v + 30);
    if (arc >= 240 && arc <= 270) v = Math.min(60, v + 30);
  } else if (planet === Planet.mars) {
    // 4th (90..120) and 8th (210..240) gain +15
    if (arc >= 90 && arc <= 120) v = Math.min(60, v + 15);
    if (arc >= 210 && arc <= 240) v = Math.min(60, v + 15);
  }

  return Math.max(0, Math.min(60, Number(v.toFixed(1))));
}

export function computeAspectsOnBhavaMadhya(chart: ChartData): BhavaMidpointAspectRow[] {
  const rows: BhavaMidpointAspectRow[] = [];

  for (let h = 1; h <= 12; h++) {
    const midLon = norm360(chart.lagnaLon + (h - 1) * 30.0);
    const midSign = Math.floor(midLon / 30) + 1;
    const aspects = {} as Record<Planet, BhavaMidpointAspectCell>;
    let benSum = 0;
    let malSum = 0;

    for (const p of SEVEN_PLANETS) {
      const pLon = chart.planets[p].lon;
      const arc = norm360(midLon - pLon);
      const virupas = bphsDrishtiVirupas(p, arc);
      const rupas = Number((virupas / 60).toFixed(2));
      const cond = getPlanetCondition(chart, p);
      const isBen = cond.isBeneficNatural;

      if (isBen) benSum += virupas;
      else malSum += virupas;

      const labelHi =
        virupas >= 45
          ? 'पूर्ण दृष्टि'
          : virupas >= 30
          ? 'त्रिपाद दृष्टि'
          : virupas >= 15
          ? 'अर्ध दृष्टि'
          : virupas > 0
          ? 'अल्प दृष्टि'
          : '—';
      const labelEn =
        virupas >= 45
          ? 'Full'
          : virupas >= 30
          ? '3/4'
          : virupas >= 15
          ? 'Half'
          : virupas > 0
          ? 'Mild'
          : '—';

      aspects[p] = {
        planet: p,
        virupas,
        rupas,
        isBenefic: isBen,
        labelHi,
        labelEn,
      };
    }

    rows.push({
      house: h,
      midLon,
      midSign,
      aspects,
      netBeneficVirupas: Number(benSum.toFixed(1)),
      netMaleficVirupas: Number(malSum.toFixed(1)),
      netScoreVirupas: Number((benSum - malSum).toFixed(1)),
    });
  }

  return rows;
}

/* ===================================================
   5. FULL MAITRI CHAKRA (NAISARGIKA, TATKALIKA, PANCHADHA)
   =================================================== */

export type SimpleMaitri = 'friend' | 'neutral' | 'enemy' | 'self';
export type TempMaitri = 'friend' | 'enemy' | 'self';

export interface FullMaitriChakra {
  planets: Planet[];
  naisargika: Record<Planet, Record<Planet, SimpleMaitri>>;
  tatkalika: Record<Planet, Record<Planet, TempMaitri>>;
  panchadha: Record<Planet, Record<Planet, MaitriLevel | 'self'>>;
}

const NAT_FRIENDS_7: Record<Planet, Planet[]> = {
  [Planet.sun]: [Planet.moon, Planet.mars, Planet.jupiter],
  [Planet.moon]: [Planet.sun, Planet.mercury],
  [Planet.mars]: [Planet.sun, Planet.moon, Planet.jupiter],
  [Planet.mercury]: [Planet.sun, Planet.venus],
  [Planet.jupiter]: [Planet.sun, Planet.moon, Planet.mars],
  [Planet.venus]: [Planet.mercury, Planet.saturn],
  [Planet.saturn]: [Planet.mercury, Planet.venus],
  [Planet.rahu]: [Planet.mercury, Planet.venus, Planet.saturn],
  [Planet.ketu]: [Planet.mars, Planet.venus, Planet.saturn],
};

const NAT_ENEMIES_7: Record<Planet, Planet[]> = {
  [Planet.sun]: [Planet.venus, Planet.saturn, Planet.rahu],
  [Planet.moon]: [Planet.rahu, Planet.ketu],
  [Planet.mars]: [Planet.mercury],
  [Planet.mercury]: [Planet.moon],
  [Planet.jupiter]: [Planet.mercury, Planet.venus],
  [Planet.venus]: [Planet.sun, Planet.moon],
  [Planet.saturn]: [Planet.sun, Planet.moon, Planet.mars],
  [Planet.rahu]: [Planet.sun, Planet.moon, Planet.mars],
  [Planet.ketu]: [Planet.sun, Planet.moon],
};

export function computeFullMaitriChakra(chart: ChartData): FullMaitriChakra {
  const planets = SEVEN_PLANETS;
  const naisargika = {} as Record<Planet, Record<Planet, SimpleMaitri>>;
  const tatkalika = {} as Record<Planet, Record<Planet, TempMaitri>>;
  const panchadha = {} as Record<Planet, Record<Planet, MaitriLevel | 'self'>>;

  for (const p of planets) {
    naisargika[p] = {} as Record<Planet, SimpleMaitri>;
    tatkalika[p] = {} as Record<Planet, TempMaitri>;
    panchadha[p] = {} as Record<Planet, MaitriLevel | 'self'>;

    for (const q of planets) {
      if (p === q) {
        naisargika[p][q] = 'self';
        tatkalika[p][q] = 'self';
        panchadha[p][q] = 'self';
        continue;
      }

      const nat: SimpleMaitri = NAT_FRIENDS_7[p].includes(q)
        ? 'friend'
        : NAT_ENEMIES_7[p].includes(q)
        ? 'enemy'
        : 'neutral';
      naisargika[p][q] = nat;

      const dist = (((chart.planets[q].sign - chart.planets[p].sign) % 12 + 12) % 12) + 1;
      const isTatFriend = [2, 3, 4, 10, 11, 12].includes(dist);
      tatkalika[p][q] = isTatFriend ? 'friend' : 'enemy';

      const natScore = nat === 'friend' ? 1 : nat === 'enemy' ? -1 : 0;
      const tatScore = isTatFriend ? 1 : -1;
      const sum = natScore + tatScore;
      panchadha[p][q] =
        sum >= 2
          ? 'adhimitra'
          : sum === 1
          ? 'mitra'
          : sum === 0
          ? 'sama'
          : sum === -1
          ? 'shatru'
          : 'adhishatru';
    }
  }

  return { planets, naisargika, tatkalika, panchadha };
}

/* ===================================================
   6. SPECIAL REPORTS BUILDER (7 CALCULATION-DRIVEN REPORTS)
   =================================================== */

export type SpecialReportId =
  | 'brihat_kundli'
  | 'raj_yoga'
  | 'varsh_patrika'
  | 'annual_horoscope'
  | 'shani_report'
  | 'shishu_kundli'
  | 'career_education';

export interface SpecialReportSectionBlock {
  headingHi: string;
  headingEn: string;
  paragraphsHi: string[];
  paragraphsEn: string[];
  highlights?: { labelHi: string; labelEn: string; valueHi: string; valueEn: string }[];
}

export interface SpecialReportOutput {
  id: SpecialReportId;
  titleHi: string;
  titleEn: string;
  subtitleHi: string;
  subtitleEn: string;
  blocks: SpecialReportSectionBlock[];
}

export function buildSpecialReportContent(
  id: SpecialReportId,
  chart: ChartData,
  details: BirthDetails,
  dashaList: DashaPeriod[],
  transits: TransitInfo,
  lang: Lang
): SpecialReportOutput {
  const now = new Date();
  const curYear = now.getFullYear();
  const nextYear = curYear + 1;
  const lagnaSign = chart.lagnaSign;
  const lagnaLord = signLordOf(lagnaSign);
  const moonPos = chart.planets[Planet.moon];
  const avakahada = computeAvakahada(chart);
  const activeDasha = currentDashaTriplet(dashaList, now);
  const phaladesh = generatePhaladeshReport(chart, dashaList, now, details);
  const av = computeAshtakavarga(chart);
  const { shadbala } = computeShadbalaAndBhavabala(chart);
  const satPos = chart.planets[Planet.saturn];

  if (id === 'brihat_kundli') {
    const strongest = [...shadbala].sort((a, b) => b.ratio - a.ratio)[0];
    const maxSavIdx = av.savByHouse.indexOf(Math.max(...av.savByHouse));
    return {
      id,
      titleHi: 'बृहत् कुंडली संपूर्ण विश्लेषण',
      titleEn: 'Brihat Kundli Complete Report',
      subtitleHi: `${details.name} — लग्न, राशि, योग, महादशा एवं ग्रह बल का सारगर्भित विवरण`,
      subtitleEn: `${details.name} — Comprehensive Vedic Synthesis of Chart, Strength & Timing`,
      blocks: [
        {
          headingHi: '१. मूल कुंडली परिचय एवं व्यक्तित्व सार',
          headingEn: '1. Core Chart Signature & Temperament',
          highlights: [
            {
              labelHi: 'लग्न व लग्नेश',
              labelEn: 'Lagna & Lord',
              valueHi: `${S.sign(lagnaSign, 'hi')} (${S.planet(lagnaLord, 'hi')} - भाव ${chart.houseOf(lagnaLord)})`,
              valueEn: `${S.sign(lagnaSign, 'en')} (${S.planet(lagnaLord, 'en')} - H${chart.houseOf(lagnaLord)})`,
            },
            {
              labelHi: 'चंद्र राशि व नक्षत्र',
              labelEn: 'Moon & Nakshatra',
              valueHi: `${S.sign(moonPos.sign, 'hi')} · ${S.nakshatra(moonPos.nakshatra, 'hi')} (${moonPos.pada})`,
              valueEn: `${S.sign(moonPos.sign, 'en')} · ${S.nakshatra(moonPos.nakshatra, 'en')} (P${moonPos.pada})`,
            },
            {
              labelHi: 'सर्वाधिक बली ग्रह',
              labelEn: 'Strongest Planet',
              valueHi: `${S.planet(strongest.planet, 'hi')} (${strongest.ratio}x षड्बल)`,
              valueEn: `${S.planet(strongest.planet, 'en')} (${strongest.ratio}x Shadbala)`,
            },
            {
              labelHi: 'सर्वाधिक बली भाव (SAV)',
              labelEn: 'Strongest House (SAV)',
              valueHi: `भाव ${maxSavIdx + 1} (${av.savByHouse[maxSavIdx]} बिंदु)`,
              valueEn: `House ${maxSavIdx + 1} (${av.savByHouse[maxSavIdx]} Bindus)`,
            },
          ],
          paragraphsHi: [
            phaladesh.lagneshMeaningHi,
            phaladesh.rashiMeaningHi,
            phaladesh.extended.personalityEssay.paragraphsHi[0] ?? '',
          ].filter(Boolean),
          paragraphsEn: [
            phaladesh.lagneshMeaningEn,
            phaladesh.rashiMeaningEn,
            phaladesh.extended.personalityEssay.paragraphsEn[0] ?? '',
          ].filter(Boolean),
        },
        {
          headingHi: '२. वर्तमान विंशोत्तरी महादशा व प्रमुख जीवन क्षेत्र',
          headingEn: '2. Active Mahadasha & Key Life Domains',
          paragraphsHi: [
            `वर्तमान में ${S.planet(activeDasha.maha.lord, 'hi')} महादशा के अंतर्गत ${
              activeDasha.antar ? S.planet(activeDasha.antar.lord, 'hi') : ''
            } अंतर्दशा गतिमान है। इस अवधि में ${
              chart.houseOf(activeDasha.maha.lord)
            }वें और ${
              activeDasha.antar ? chart.houseOf(activeDasha.antar.lord) : 1
            }वें भाव से जुड़े कार्य मुख्य रूप से फलित होंगे।`,
            ...phaladesh.domains.slice(0, 4).map((d) => `${d.titleHi}: ${d.predictionHi}`),
          ],
          paragraphsEn: [
            `You are currently running ${S.planet(activeDasha.maha.lord, 'en')} Mahadasha${
              activeDasha.antar ? ` / ${S.planet(activeDasha.antar.lord, 'en')} Antardasha` : ''
            }, activating House ${chart.houseOf(activeDasha.maha.lord)}${
              activeDasha.antar ? ` and House ${chart.houseOf(activeDasha.antar.lord)}` : ''
            }.`,
            ...phaladesh.domains.slice(0, 4).map((d) => `${d.titleEn}: ${d.predictionEn}`),
          ],
        },
        {
          headingHi: '३. शुभ रत्न एवं ४०-दिवसीय वैदिक साधना',
          headingEn: '3. Recommended Gemstones & Vedic Remedies',
          paragraphsHi: [
            ...phaladesh.gemstones.recommended.map(
              (g) => `${g.roleHi}: ${g.gemHi} (${g.weight}, ${g.metalHi}, ${g.dayHi}) — मंत्र: ${g.mantra}`
            ),
            `दैनिक प्रातः अभ्यास: ${phaladesh.sadhana40Days.morningHi}`,
          ],
          paragraphsEn: [
            ...phaladesh.gemstones.recommended.map(
              (g) => `${g.roleEn}: ${g.gemEn} (${g.weight}, ${g.metalEn}, ${g.dayEn}) — Mantra: ${g.mantra}`
            ),
            `Daily Morning Practice: ${phaladesh.sadhana40Days.morningEn}`,
          ],
        },
      ],
    };
  }

  if (id === 'raj_yoga') {
    const rajYogas = phaladesh.yogas.filter((y) => y.category !== 'dosha');
    const doshas = phaladesh.yogas.filter((y) => y.category === 'dosha');
    return {
      id,
      titleHi: 'राज योग एवं विशिष्ट ग्रह योग रिपोर्ट',
      titleEn: 'Raj Yoga & Planetary Combinations Report',
      subtitleHi: 'केंद्र-त्रिकोण राजयोग, धन योग, पंच महापुरुष योग तथा दोष विश्लेषण',
      subtitleEn: 'Kendra-Trikona Rajyoga, Dhana Yoga, Panch Mahapurusha & Dosha Evaluation',
      blocks: [
        {
          headingHi: `१. कुंडली में निर्मित राजयोग व धन योग (${rajYogas.length})`,
          headingEn: `1. Auspicious Yogas Detected (${rajYogas.length})`,
          paragraphsHi:
            rajYogas.length > 0
              ? rajYogas.map((y) => `• ${y.nameHi}: ${y.descHi} [${y.shloka}]`)
              : [
                  'कुंडली में सीधा पंचमहापुरुष योग न होने पर भी लग्नेश, नवमेश और कर्मेश के भाव-संबंध तथा षड्बल से क्रमिक उन्नति और स्व-परिश्रम आधारित राजयोग फल प्राप्त होता है।',
                ],
          paragraphsEn:
            rajYogas.length > 0
              ? rajYogas.map((y) => `• ${y.nameEn}: ${y.descEn}`)
              : [
                  'Even without classical Panch Mahapurusha alignment, steady strength in Lagna, 9th, and 10th lords creates self-made rise through persistence.',
                ],
        },
        {
          headingHi: `२. दोष परीक्षण एवं परिहार (${doshas.length})`,
          headingEn: `2. Dosha Screening & Cancellation (${doshas.length})`,
          paragraphsHi:
            doshas.length > 0
              ? doshas.map((d) => `• ${d.nameHi}: ${d.descHi}`)
              : ['कुंडली मांगलिक दोष एवं कालसर्प दोष जैसे प्रमुख कठोर दोषों से मुक्त है। यह जीवन में सहज संतुलन का उत्तम संकेत है।'],
          paragraphsEn:
            doshas.length > 0
              ? doshas.map((d) => `• ${d.nameEn}: ${d.descEn}`)
              : ['No major Mangal Dosha or Kaal Sarp Dosha detected in this birth chart.'],
        },
      ],
    };
  }

  if (id === 'varsh_patrika') {
    const varsha = computeVarshaphal(chart, details, curYear);
    return {
      id,
      titleHi: `वर्ष पत्रिका (${curYear}) — ताजिक वर्षफल`,
      titleEn: `Varsh Patrika (${curYear}) — Tajika Solar Return`,
      subtitleHi: `मुंथा, वर्षेश एवं १२ मासिक चक्रों का सटीक विश्लेषण`,
      subtitleEn: `Muntha, Lord of the Year (Varshesha) & 12-Month Solar Trajectory`,
      blocks: [
        {
          headingHi: '१. वर्ष प्रवेश कुंडली व मुंथा फल',
          headingEn: '1. Solar Return Summary & Muntha Placement',
          highlights: [
            {
              labelHi: 'वर्ष लग्न',
              labelEn: 'Annual Lagna',
              valueHi: S.sign(varsha.varshaChart.lagnaSign, 'hi'),
              valueEn: S.sign(varsha.varshaChart.lagnaSign, 'en'),
            },
            {
              labelHi: 'मुंथा राशि व भाव',
              labelEn: 'Muntha Sign & House',
              valueHi: `${S.sign(varsha.munthaSign, 'hi')} (भाव ${varsha.munthaHouse})`,
              valueEn: `${S.sign(varsha.munthaSign, 'en')} (H${varsha.munthaHouse})`,
            },
            {
              labelHi: 'वर्षेश (Varshesha)',
              labelEn: 'Lord of the Year',
              valueHi: S.planet(varsha.varshaLord, 'hi'),
              valueEn: S.planet(varsha.varshaLord, 'en'),
            },
            {
              labelHi: 'पूर्ण आयु वर्ष',
              labelEn: 'Completed Years',
              valueHi: `${varsha.completedAge} वर्ष`,
              valueEn: `${varsha.completedAge} yrs`,
            },
          ],
          paragraphsHi: varsha.tajikaYogas.map((t) => `• ${t.nameHi}: ${t.descHi}`),
          paragraphsEn: varsha.tajikaYogas.map((t) => `• ${t.nameEn}: ${t.descEn}`),
        },
        {
          headingHi: '२. १२-मासिक वर्षफल मार्गदर्शन',
          headingEn: '2. 12-Month Solar Trajectory',
          paragraphsHi: varsha.monthlyForecast.map(
            (m) => `माह ${m.monthNo} (भाव ${m.activeHouse} · स्वामी ${S.planet(m.lord, 'hi')}): ${m.themeHi}`
          ),
          paragraphsEn: varsha.monthlyForecast.map(
            (m) => `Month ${m.monthNo} (House ${m.activeHouse} · Lord ${S.planet(m.lord, 'en')}): ${m.themeEn}`
          ),
        },
      ],
    };
  }

  if (id === 'annual_horoscope') {
    const vCur = computeVarshaphal(chart, details, curYear);
    const vNext = computeVarshaphal(chart, details, nextYear);
    const y = details.wallTime?.year ?? details.dateTime.getUTCFullYear();
    const m = details.wallTime?.month ?? details.dateTime.getUTCMonth() + 1;
    const d = details.wallTime?.day ?? details.dateTime.getUTCDate();
    const numCur = computeNumerology(details.name, y, m, d, curYear);
    const numNext = computeNumerology(details.name, y, m, d, nextYear);

    return {
      id,
      titleHi: `वार्षिक कुंडली (${curYear} / ${nextYear})`,
      titleEn: `Annual Horoscope (${curYear} / ${nextYear})`,
      subtitleHi: `${curYear} एवं ${nextYear} हेतु ताजिक वर्षफल, गोचर और व्यक्तिगत अंक वर्ष`,
      subtitleEn: `Dual-Year Outlook (${curYear} & ${nextYear}) via Tajika, Transits & Personal Year`,
      blocks: [
        {
          headingHi: `१. वर्ष ${curYear} — मुख्य विषय व अवसर`,
          headingEn: `1. Year ${curYear} — Key Themes & Opportunities`,
          highlights: [
            {
              labelHi: `${curYear} मुंथा व वर्षेश`,
              labelEn: `${curYear} Muntha & Lord`,
              valueHi: `${S.sign(vCur.munthaSign, 'hi')} (भा ${vCur.munthaHouse}) · ${S.planet(vCur.varshaLord, 'hi')}`,
              valueEn: `${S.sign(vCur.munthaSign, 'en')} (H${vCur.munthaHouse}) · ${S.planet(vCur.varshaLord, 'en')}`,
            },
            {
              labelHi: `${curYear} पर्सनल ईयर`,
              labelEn: `${curYear} Personal Year`,
              valueHi: `अंक ${numCur.personalYear}`,
              valueEn: `Number ${numCur.personalYear}`,
            },
            {
              labelHi: `${nextYear} मुंथा व वर्षेश`,
              labelEn: `${nextYear} Muntha & Lord`,
              valueHi: `${S.sign(vNext.munthaSign, 'hi')} (भा ${vNext.munthaHouse}) · ${S.planet(vNext.varshaLord, 'hi')}`,
              valueEn: `${S.sign(vNext.munthaSign, 'en')} (H${vNext.munthaHouse}) · ${S.planet(vNext.varshaLord, 'en')}`,
            },
            {
              labelHi: `${nextYear} पर्सनल ईयर`,
              labelEn: `${nextYear} Personal Year`,
              valueHi: `अंक ${numNext.personalYear}`,
              valueEn: `Number ${numNext.personalYear}`,
            },
          ],
          paragraphsHi: vCur.tajikaYogas.map((t) => `${curYear}: ${t.nameHi} — ${t.descHi}`),
          paragraphsEn: vCur.tajikaYogas.map((t) => `${curYear}: ${t.nameEn} — ${t.descEn}`),
        },
        {
          headingHi: `२. वर्ष ${nextYear} — आगामी दिशा व गोचर प्रभाव`,
          headingEn: `2. Year ${nextYear} — Upcoming Outlook & Transits`,
          paragraphsHi: [
            ...vNext.tajikaYogas.map((t) => `${nextYear}: ${t.nameHi} — ${t.descHi}`),
            `अंक ज्योतिषीय पर्सनल ईयर ${numNext.personalYear} (${nextYear}) नई रणनीतियों और दीर्घकालिक निर्णयों के लिए मार्गदर्शक रहेगा।`,
          ],
          paragraphsEn: [
            ...vNext.tajikaYogas.map((t) => `${nextYear}: ${t.nameEn} — ${t.descEn}`),
            `Numerology Personal Year ${numNext.personalYear} in ${nextYear} highlights fresh priorities and focused execution.`,
          ],
        },
      ],
    };
  }

  if (id === 'shani_report') {
    const satHouse = chart.houseOf(Planet.saturn);
    const satDig = dignityOf(Planet.saturn, satPos.sign);
    const statusHi = transits.sadeSati
      ? transits.sadeSatiPhase === 'rising'
        ? 'साढ़े साती का प्रथम (उदय) चरण सक्रिय है'
        : transits.sadeSatiPhase === 'peak'
        ? 'साढ़े साती का द्वितीय (शिखर) चरण सक्रिय है'
        : 'साढ़े साती का तृतीय (अस्त) चरण सक्रिय है'
      : transits.dhaiya
      ? transits.dhaiyaType === 'kantaka'
        ? 'शनि की कंटक ढैय्या (चतुर्थ भाव) सक्रिय है'
        : 'शनि की अष्टम ढैय्या सक्रिय है'
      : 'वर्तमान में साढ़े साती व ढैय्या से पूर्णतः मुक्त (शनि अनुकूल)';

    const statusEn = transits.sadeSati
      ? `Saturn Sade Sati (${transits.sadeSatiPhase.toUpperCase()} Phase) is Active`
      : transits.dhaiya
      ? `Saturn ${transits.dhaiyaType === 'kantaka' ? 'Kantaka (4th)' : 'Ashtama (8th)'} Dhaiya is Active`
      : 'Currently Free from Sade Sati & Dhaiya (Favorable)';

    return {
      id,
      titleHi: 'शनि साढ़े साती एवं ढैय्या रिपोर्ट',
      titleEn: 'Shani Sade Sati & Dhaiya Report',
      subtitleHi: 'जन्मकालीन शनि स्थिति, वर्तमान गोचर चरण तथा प्रामाणिक शनि शांति उपाय',
      subtitleEn: 'Natal Saturn Evaluation, Current Transit Phase & Classical Remedies',
      blocks: [
        {
          headingHi: '१. वर्तमान शनि गोचर व साढ़े साती स्थिति',
          headingEn: '1. Current Saturn Transit & Sade Sati Status',
          highlights: [
            {
              labelHi: 'साढ़े साती / ढैय्या',
              labelEn: 'Current Status',
              valueHi: statusHi,
              valueEn: statusEn,
            },
            {
              labelHi: 'गोचर शनि राशि',
              labelEn: 'Transit Saturn',
              valueHi: `${S.sign(transits.planets[Planet.saturn].sign, 'hi')} (चंद्र से ${transits.saturnFromMoon}वां)`,
              valueEn: `${S.sign(transits.planets[Planet.saturn].sign, 'en')} (${transits.saturnFromMoon}th from Moon)`,
            },
            {
              labelHi: 'जन्म शनि स्थिति',
              labelEn: 'Natal Saturn',
              valueHi: `${S.sign(satPos.sign, 'hi')} · भाव ${satHouse} (${S.dignity(satDig, 'hi')})`,
              valueEn: `${S.sign(satPos.sign, 'en')} · H${satHouse} (${S.dignity(satDig, 'en')})`,
            },
            {
              labelHi: 'शनि अष्टकवर्ग बिंदु',
              labelEn: 'Saturn BAV Bindus',
              valueHi: `${av.bav[Planet.saturn][transits.planets[Planet.saturn].sign - 1]} / 8`,
              valueEn: `${av.bav[Planet.saturn][transits.planets[Planet.saturn].sign - 1]} / 8`,
            },
          ],
          paragraphsHi: [
            `आपकी जन्म कुंडली में शनि देव भाव ${satHouse} में ${S.sign(satPos.sign, 'hi')} राशि में स्थित हैं। वर्तमान में गोचर शनि आपकी जन्म चंद्र राशि (${S.sign(moonPos.sign, 'hi')}) से ${transits.saturnFromMoon}वें भाव में भ्रमण कर रहे हैं।`,
            transits.sadeSati || transits.dhaiya
              ? 'इस अवधि में धैर्य, नियमित दिनचर्या, अनुशासन और न्यायपूर्ण आचरण रखने से शनि देव कर्म का श्रेष्ठ और स्थायी फल प्रदान करते हैं।'
              : 'चूंकि शनि साढ़े साती और ढैय्या का दबाव नहीं है, अतः दीर्घकालिक निवेश, करियर विस्तार और स्थायी संपत्ति निर्माण के लिए यह समय संतुलित है।',
          ],
          paragraphsEn: [
            `Natally, Saturn is placed in House ${satHouse} in ${S.sign(satPos.sign, 'en')}. Currently, transit Saturn moves through the ${transits.saturnFromMoon}th house from your Moon Sign (${S.sign(moonPos.sign, 'en')}).`,
            transits.sadeSati || transits.dhaiya
              ? 'During Sade Sati/Dhaiya, discipline, ethical clarity, patience, and structured work turn Saturn into a lasting builder of success.'
              : 'Free from Sade Sati and Dhaiya pressure, this period favors steady career execution and durable long-term commitments.',
          ],
        },
        {
          headingHi: '२. शनि शांति एवं कर्म-शुद्धि उपाय',
          headingEn: '2. Classical Shani Remedies',
          paragraphsHi: [
            '• प्रत्येक शनिवार को संध्या समय पीपल के वृक्ष के नीचे सरसों के तेल का दीपक प्रज्वलित करें।',
            '• मंत्र जप: "ॐ शं शनैश्चराय नमः" (108 बार) अथवा हनुमान चालीसा का नियमित पाठ करें।',
            '• काले तिल, उड़द की दाल या श्रमजीवियों को भोजन/वस्त्र का यथाशक्ति दान करें तथा आलस्य से बचें।',
          ],
          paragraphsEn: [
            '• Light a mustard oil lamp near a Peepal tree on Saturday evenings.',
            '• Chant "Om Sham Shanicharaya Namah" (108 times) or recite Hanuman Chalisa regularly.',
            '• Support elderly or manual workers respectfully and donate black sesame or urad dal on Saturdays.',
          ],
        },
      ],
    };
  }

  if (id === 'shishu_kundli') {
    const ng = phaladesh.extended.namingGuide;
    const birthP = computePanchang(
      new Date(
        details.wallTime?.year ?? 1995,
        (details.wallTime?.month ?? 1) - 1,
        details.wallTime?.day ?? 1
      ),
      details.place,
      chart.utc
    );
    return {
      id,
      titleHi: 'शिशु कुंडली एवं नामकरण रिपोर्ट',
      titleEn: 'Shishu Kundli & Child Astrology Report',
      subtitleHi: 'अवकहड़ा चक्र, नक्षत्र नाम अक्षर, विद्यारंभ एवं स्वास्थ्य संरक्षण',
      subtitleEn: 'Avakhada Chakra, Naming Syllables, Early Education & Protection Guide',
      blocks: [
        {
          headingHi: '१. जन्म नक्षत्र नामाक्षर एवं अवकहड़ा सार',
          headingEn: '1. Birth Nakshatra Syllables & Avakhada Summary',
          highlights: [
            {
              labelHi: 'नक्षत्र चरण नामाक्षर',
              labelEn: 'Primary Name Syllable',
              valueHi: avakahada.nakshatraAlphabet,
              valueEn: avakahada.nakshatraAlphabet,
            },
            {
              labelHi: 'जन्म पाया',
              labelEn: 'Birth Paya',
              valueHi: avakahada.payaHi,
              valueEn: avakahada.payaEn,
            },
            {
              labelHi: 'गण / नाड़ी / योनि',
              labelEn: 'Gana / Nadi / Yoni',
              valueHi: `${avakahada.ganaHi} · ${avakahada.nadiHi}`,
              valueEn: `${avakahada.ganaEn} · ${avakahada.nadiEn}`,
            },
            {
              labelHi: 'जन्म तिथि व वार',
              labelEn: 'Birth Tithi & Day',
              valueHi: `${S.tithi(birthP.tithi, 'hi')} · ${S.vara(birthP.vara, 'hi')}`,
              valueEn: `${S.tithi(birthP.tithi, 'en')} · ${S.vara(birthP.vara, 'en')}`,
            },
          ],
          paragraphsHi: [
            `नवजात शिशु का जन्म ${S.nakshatra(moonPos.nakshatra, 'hi')} नक्षत्र के ${moonPos.pada} चरण में हुआ है, जिसका शुभ नामाक्षर "${avakahada.nakshatraAlphabet}" है।`,
            ng.guidanceHi,
            `सुझाए गए पारंपरिक नाम: ${ng.traditionalNamesHi.join(', ')} | आधुनिक शुभ नाम: ${ng.modernNamesHi.join(', ')}।`,
          ],
          paragraphsEn: [
            `Birth occurred in ${S.nakshatra(moonPos.nakshatra, 'en')} Nakshatra, Pada ${moonPos.pada}, giving auspicious naming syllable "${avakahada.nakshatraAlphabet}".`,
            ng.guidanceEn,
            `Suggested Traditional Names: ${ng.traditionalNamesEn.join(', ')} | Modern Auspicious Names: ${ng.modernNamesEn.join(', ')}.`,
          ],
        },
        {
          headingHi: '२. बाल स्वास्थ्य, स्वभाव व प्रारंभिक शिक्षा संकेत',
          headingEn: '2. Child Vitality, Temperament & Early Learning',
          paragraphsHi: [
            `लग्न ${S.sign(lagnaSign, 'hi')} एवं लग्नेश ${S.planet(lagnaLord, 'hi')} (भाव ${chart.houseOf(lagnaLord)}) शिशु को स्वाभाविक जिज्ञासा और शारीरिक ऊर्जा देते हैं।`,
            'विद्यारंभ एवं संस्कार के समय गुरु व बुध का आशीर्वाद लेने तथा घर में शांत, सकारात्मक वातावरण रखने से एकाग्रता तीव्र होती है।',
          ],
          paragraphsEn: [
            `Ascendant ${S.sign(lagnaSign, 'en')} with Lagnesh ${S.planet(lagnaLord, 'en')} in House ${chart.houseOf(lagnaLord)} shapes natural curiosity and resilience.`,
            'Encouraging routine storytelling, creative arts, and balanced rest supports intellectual and emotional flourishing.',
          ],
        },
      ],
    };
  }

  // career_education
  const d10 = divisionalView(chart, dashamshaSign);
  const d24 = divisionalView(chart, chaturvimshamshaSign);
  const cd = phaladesh.extended.careerDeepDive;
  const kp = computeKpAnalysis(chart, details.place, now);
  const tenthCuspalSub = kp.cusps[9]?.chain.subLord ?? signLordOf(((lagnaSign + 8) % 12) + 1);
  const fifthCuspalSub = kp.cusps[4]?.chain.subLord ?? signLordOf(((lagnaSign + 3) % 12) + 1);

  return {
    id,
    titleHi: 'करियर एवं शिक्षा विस्तृत रिपोर्ट',
    titleEn: 'Career & Education Deep-Dive Report',
    subtitleHi: 'दशांश (D10), चतुर्विंशांश (D24), KP दशम-पंचम सब-लॉर्ड व शीर्ष करियर क्षेत्र',
    subtitleEn: 'D10 Dasamsha, D24 Siddhamsha, KP Cuspal Sub-Lords & Top Career Sectors',
    blocks: [
      {
        headingHi: '१. शिक्षा (D24) व करियर (D10) कुंडली विश्लेषण',
        headingEn: '1. Education (D24) & Career (D10) Synthesis',
        highlights: [
          {
            labelHi: 'दशांश लग्न (D10)',
            labelEn: 'D10 Lagna',
            valueHi: S.sign(d10.lagnaSign, 'hi'),
            valueEn: S.sign(d10.lagnaSign, 'en'),
          },
          {
            labelHi: 'सिद्धांश लग्न (D24)',
            labelEn: 'D24 Lagna',
            valueHi: S.sign(d24.lagnaSign, 'hi'),
            valueEn: S.sign(d24.lagnaSign, 'en'),
          },
          {
            labelHi: 'KP दशम उप-स्वामी',
            labelEn: 'KP 10th Sub-Lord',
            valueHi: S.planet(tenthCuspalSub, 'hi'),
            valueEn: S.planet(tenthCuspalSub, 'en'),
          },
          {
            labelHi: 'KP पंचम उप-स्वामी',
            labelEn: 'KP 5th Sub-Lord',
            valueHi: S.planet(fifthCuspalSub, 'hi'),
            valueEn: S.planet(fifthCuspalSub, 'en'),
          },
        ],
        paragraphsHi: [
          `${cd.verdictTitleHi}: ${cd.verdictSummaryHi}`,
          ...cd.winningSectors.slice(0, 4).map(
            (ws) => `• ${ws.titleHi} (${ws.score}% अनुकूलता): ${ws.reasonHi}`
          ),
        ],
        paragraphsEn: [
          `${cd.verdictTitleEn}: ${cd.verdictSummaryEn}`,
          ...cd.winningSectors.slice(0, 4).map(
            (ws) => `• ${ws.titleEn} (${ws.score}% Match): ${ws.reasonEn}`
          ),
        ],
      },
      {
        headingHi: '२. शुभ दिशा एवं कार्य-रणनीति',
        headingEn: '2. Favorable Career Direction & Strategy',
        paragraphsHi: [
          `अनुकूल दिशा: ${phaladesh.extended.careerDirection.primaryDirectionHi} — ${phaladesh.extended.careerDirection.basisHi}`,
          phaladesh.extended.careerDirection.relocationAnalysisHi,
        ],
        paragraphsEn: [
          `Primary Career Direction: ${phaladesh.extended.careerDirection.primaryDirectionEn} — ${phaladesh.extended.careerDirection.basisEn}`,
          phaladesh.extended.careerDirection.relocationAnalysisEn,
        ],
      },
    ],
  };
}

/* ===================================================
   7. KUNDLI AI CONTEXT BUILDER (FOR SERVER GEMINI CHAT)
   =================================================== */

export function buildKundliAiContext(
  chart: ChartData,
  details: BirthDetails,
  dashaList: DashaPeriod[],
  transits: TransitInfo,
  lang: Lang
): Record<string, unknown> {
  const now = new Date();
  const active = currentDashaTriplet(dashaList, now);
  const phaladesh = generatePhaladeshReport(chart, dashaList, now, details);
  const avakahada = computeAvakahada(chart);

  const planetsSummary = Object.values(Planet).map((p) => {
    const pos = chart.planets[p];
    const cond = getPlanetCondition(chart, p);
    const dig = dignityOf(p, pos.sign);
    const rel = rashiRelationOf(p, pos.sign);
    return {
      planet: S.planet(p, 'en'),
      planetHi: S.planet(p, 'hi'),
      sign: S.sign(pos.sign, 'en'),
      signHi: S.sign(pos.sign, 'hi'),
      house: chart.houseOf(p),
      degree: Number(pos.degInSign.toFixed(2)),
      nakshatra: S.nakshatra(pos.nakshatra, 'en'),
      pada: pos.pada,
      dignity: dig,
      rashiRelation: rel,
      retrograde: pos.retro,
      combust: cond.combust,
    };
  });

  const formatIsoDate = (d?: Date) => (d ? d.toISOString().slice(0, 10) : null);

  return {
    nativeName: details.name,
    place: `${details.place.en} (${details.place.lat.toFixed(2)}N, ${details.place.lon.toFixed(2)}E)`,
    ayanamsha: `${chart.ayanamsa} (${chart.ayanamsaValue.toFixed(3)} deg, ${chart.nodeType ?? 'mean'} node)`,
    preferredLang: lang,
    lagna: {
      signEn: S.sign(chart.lagnaSign, 'en'),
      signHi: S.sign(chart.lagnaSign, 'hi'),
      lord: S.planet(signLordOf(chart.lagnaSign), 'en'),
      degree: Number((chart.lagnaLon % 30).toFixed(2)),
    },
    moonSign: {
      signEn: S.sign(chart.planets[Planet.moon].sign, 'en'),
      signHi: S.sign(chart.planets[Planet.moon].sign, 'hi'),
      nakshatraEn: S.nakshatra(chart.planets[Planet.moon].nakshatra, 'en'),
      nakshatraHi: S.nakshatra(chart.planets[Planet.moon].nakshatra, 'hi'),
      pada: chart.planets[Planet.moon].pada,
    },
    avakahada: {
      gana: avakahada.ganaEn,
      nadi: avakahada.nadiEn,
      varna: avakahada.varnaEn,
      paya: avakahada.payaEn,
    },
    planets: planetsSummary,
    activeDasha: {
      mahadasha: `${S.planet(active.maha.lord, 'en')} (${formatIsoDate(active.maha.start)} to ${formatIsoDate(active.maha.end)})`,
      antardasha: active.antar
        ? `${S.planet(active.antar.lord, 'en')} (${formatIsoDate(active.antar.start)} to ${formatIsoDate(active.antar.end)})`
        : null,
      pratyantardasha: active.pratyantar
        ? `${S.planet(active.pratyantar.lord, 'en')} (${formatIsoDate(active.pratyantar.start)} to ${formatIsoDate(active.pratyantar.end)})`
        : null,
    },
    yogasAndDoshas: phaladesh.yogas.map((y) => ({
      nameEn: y.nameEn,
      nameHi: y.nameHi,
      category: y.category,
    })),
    transitAndShani: {
      sadeSatiActive: transits.sadeSati,
      sadeSatiPhase: transits.sadeSatiPhase,
      dhaiyaActive: transits.dhaiya,
      dhaiyaType: transits.dhaiyaType,
      saturnFromNatalMoon: transits.saturnFromMoon,
    },
  };
}

export function buildCompactKundliContext(
  chart: ChartData,
  details: BirthDetails,
  dashaList: DashaPeriod[],
  transits: TransitInfo,
  lang: Lang
): Record<string, unknown> {
  const now = new Date();
  const active = currentDashaTriplet(dashaList, now);
  const phaladesh = generatePhaladeshReport(chart, dashaList, now, details);
  const formatIso = (d?: Date) => (d ? d.toISOString().slice(0, 10) : '');

  const planets = Object.values(Planet).map((p) => {
    const pos = chart.planets[p];
    const cond = getPlanetCondition(chart, p);
    const dig = dignityOf(p, pos.sign);
    const statuses: string[] = [];
    if (dig && dig !== 'neutral') statuses.push(dig);
    if (pos.retro) statuses.push('retro');
    if (cond.combust) statuses.push('combust');

    return {
      p: S.planet(p, 'en'),
      s: S.sign(pos.sign, 'en'),
      h: chart.houseOf(p),
      deg: Number(pos.degInSign.toFixed(1)),
      ...(statuses.length > 0 ? { st: statuses.join(',') } : {}),
    };
  });

  const topYogas = phaladesh.yogas.slice(0, 5).map((y) => y.nameEn);

  return {
    name: details.name,
    lang,
    lagna: {
      sign: S.sign(chart.lagnaSign, 'en'),
      lord: S.planet(signLordOf(chart.lagnaSign), 'en'),
      deg: Number((chart.lagnaLon % 30).toFixed(1)),
    },
    rashi: {
      sign: S.sign(chart.planets[Planet.moon].sign, 'en'),
      nak: S.nakshatra(chart.planets[Planet.moon].nakshatra, 'en'),
      pada: chart.planets[Planet.moon].pada,
    },
    planets,
    dasha: {
      maha: `${S.planet(active.maha.lord, 'en')} (${formatIso(active.maha.start)}..${formatIso(active.maha.end)})`,
      antar: active.antar
        ? `${S.planet(active.antar.lord, 'en')} (${formatIso(active.antar.start)}..${formatIso(active.antar.end)})`
        : null,
    },
    ...(transits.sadeSati ? { sadeSati: transits.sadeSatiPhase || true } : {}),
    ...(transits.dhaiya ? { dhaiya: true } : {}),
    ...(topYogas.length > 0 ? { yogas: topYogas } : {}),
  };
}
