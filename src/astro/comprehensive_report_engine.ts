import {
  BirthDetails,
  ChartData,
  Dignity,
  Planet,
} from './models';
import { dignityOf } from './ephemeris';
import { norm360 } from './astro_math';
import { Lang, S, nakshatraLordOf, signLordOf } from './strings';
import {
  computePanchang,
  computeSpecialLagnas,
  PanchangData,
  SpecialLagnaItem,
} from './panchang';
import {
  bhavaChalitInfo,
  computeShodashvargaTable,
  divisionalView,
  kDivisionalCharts,
  navamsaSign,
  ShodashvargaRow,
} from './varga';
import {
  computeBcp,
  currentDashaTriplet,
  DashaPeriod,
  yoginiDasha,
  YoginiPeriod,
  BcpAnalysis,
} from './dasha';
import {
  AshtakavargaResult,
  BhavabalaItem,
  computeAshtakavarga,
  computeShadbalaAndBhavabala,
  getPlanetCondition,
  PlanetCondition,
  SEVEN_PLANETS,
  ShadbalaItem,
} from './strength';
import {
  ArudhaItem,
  BnnDirectionalGroup,
  CharaDashaItem,
  CharaKarakaItem,
  computeBnnAnalysis,
  computeJaiminiAnalysis,
  computeKpAnalysis,
  KpAnalysis,
  kpChain,
  KpChain,
} from './kp_bnn_jaimini';
import {
  computeLalKitab,
  computeNumerology,
  computeVarshaphal,
  LalKitabAnalysis,
  NumerologyAnalysis,
  VarshaphalAnalysis,
} from './varshaphal_lalkitab_numerology';
import {
  generatePhaladeshReport,
  PhaladeshReport,
  YogaItem,
} from './phaladesh_engine';
import { transitAt, TransitInfo } from './transit';

/* ===================================================
   1. AVAKAHADA CHAKRA & GHATAK DETAILS
   =================================================== */

export interface AvakahadaChakra {
  varnaHi: string;
  varnaEn: string;
  vashyaHi: string;
  vashyaEn: string;
  yoniHi: string;
  yoniEn: string;
  ganaHi: string;
  ganaEn: string;
  nadiHi: string;
  nadiEn: string;
  tatvaHi: string;
  tatvaEn: string;
  payaHi: string;
  payaEn: string;
  hansakHi: string;
  hansakEn: string;
  yunjaHi: string;
  yunjaEn: string;
  nakshatraAlphabet: string;
  rashiLord: Planet;
  ghatakSignHi: string;
  ghatakSignEn: string;
  ghatakDayHi: string;
  ghatakDayEn: string;
}

const NAK_ALPHABETS: string[][] = [
  ['चू', 'चे', 'चो', 'ला'], // 0 Ashwini
  ['ली', 'लू', 'ले', 'लो'], // 1 Bharani
  ['अ', 'ई', 'उ', 'ए'], // 2 Krittika
  ['ओ', 'वा', 'वी', 'वू'], // 3 Rohini
  ['वे', 'वो', 'का', 'की'], // 4 Mrigashira
  ['कू', 'घ', 'ङ', 'छ'], // 5 Ardra
  ['के', 'को', 'हा', 'ही'], // 6 Punarvasu
  ['हू', 'हे', 'हो', 'डा'], // 7 Pushya
  ['डी', 'डू', 'डे', 'डो'], // 8 Ashlesha
  ['मा', 'मी', 'मू', 'मे'], // 9 Magha
  ['मो', 'टा', 'टी', 'टू'], // 10 Purva Phalguni
  ['टे', 'टो', 'पा', 'पी'], // 11 Uttara Phalguni
  ['पू', 'ष', 'ण', 'ठ'], // 12 Hasta
  ['पे', 'पो', 'रा', 'री'], // 13 Chitra
  ['रू', 'रे', 'रो', 'ता'], // 14 Swati
  ['ती', 'तू', 'ते', 'तो'], // 15 Vishakha
  ['ना', 'नी', 'नू', 'ने'], // 16 Anuradha
  ['नो', 'या', 'यी', 'यू'], // 17 Jyeshtha
  ['ये', 'यो', 'भा', 'भी'], // 18 Mula
  ['भू', 'धा', 'फा', 'ढा'], // 19 Purva Ashadha
  ['भे', 'भो', 'जा', 'जी'], // 20 Uttara Ashadha
  ['खी', 'खू', 'खे', 'खो'], // 21 Shravana
  ['गा', 'गी', 'गू', 'गे'], // 22 Dhanishta
  ['गो', 'सा', 'सी', 'सू'], // 23 Shatabhisha
  ['से', 'सो', 'दा', 'दी'], // 24 Purva Bhadrapada
  ['दू', 'थ', 'झ', 'ञ'], // 25 Uttara Bhadrapada
  ['दे', 'दो', 'चा', 'ची'], // 26 Revati
];

const NAK_ALPHABETS_EN: string[][] = [
  ['Chu', 'Che', 'Cho', 'La'],
  ['Li', 'Lu', 'Le', 'Lo'],
  ['A', 'I', 'U', 'E'],
  ['O', 'Va', 'Vi', 'Vu'],
  ['Ve', 'Vo', 'Ka', 'Ki'],
  ['Ku', 'Gha', 'Nga', 'Chha'],
  ['Ke', 'Ko', 'Ha', 'Hi'],
  ['Hu', 'He', 'Ho', 'Da'],
  ['Di', 'Du', 'De', 'Do'],
  ['Ma', 'Mi', 'Mu', 'Me'],
  ['Mo', 'Ta', 'Ti', 'Tu'],
  ['Te', 'To', 'Pa', 'Pi'],
  ['Pu', 'Sha', 'Na', 'Tha'],
  ['Pe', 'Po', 'Ra', 'Ri'],
  ['Ru', 'Re', 'Ro', 'Ta'],
  ['Ti', 'Tu', 'Te', 'To'],
  ['Na', 'Ni', 'Nu', 'Ne'],
  ['No', 'Ya', 'Yi', 'Yu'],
  ['Ye', 'Yo', 'Bha', 'Bhi'],
  ['Bhu', 'Dha', 'Pha', 'Dha'],
  ['Bhe', 'Bho', 'Ja', 'Ji'],
  ['Khi', 'Khu', 'Khe', 'Kho'],
  ['Ga', 'Gi', 'Gu', 'Ge'],
  ['Go', 'Sa', 'Si', 'Su'],
  ['Se', 'So', 'Da', 'Di'],
  ['Du', 'Tha', 'Jha', 'Nya'],
  ['De', 'Do', 'Cha', 'Chi'],
];

const YONI_BY_NAK: { hi: string; en: string }[] = [
  { hi: 'अश्व (घोड़ा)', en: 'Ashwa (Horse)' },
  { hi: 'गज (हाथी)', en: 'Gaja (Elephant)' },
  { hi: 'मेष (भेड़)', en: 'Mesha (Sheep)' },
  { hi: 'सर्प (नाग)', en: 'Sarpa (Serpent)' },
  { hi: 'सर्प (नाग)', en: 'Sarpa (Serpent)' },
  { hi: 'श्वान (कुत्ता)', en: 'Shwana (Dog)' },
  { hi: 'मार्जार (बिल्ली)', en: 'Marjara (Cat)' },
  { hi: 'मेष (भेड़)', en: 'Mesha (Sheep)' },
  { hi: 'मार्जार (बिल्ली)', en: 'Marjara (Cat)' },
  { hi: 'मूषक (चूहा)', en: 'Mushaka (Rat)' },
  { hi: 'मूषक (चूहा)', en: 'Mushaka (Rat)' },
  { hi: 'गौ (गाय)', en: 'Gau (Cow)' },
  { hi: 'महिष (भैंस)', en: 'Mahisha (Buffalo)' },
  { hi: 'व्याघ्र (बाघ)', en: 'Vyaghra (Tiger)' },
  { hi: 'महिष (भैंस)', en: 'Mahisha (Buffalo)' },
  { hi: 'व्याघ्र (बाघ)', en: 'Vyaghra (Tiger)' },
  { hi: 'मृग (हिरण)', en: 'Mriga (Deer)' },
  { hi: 'मृग (हिरण)', en: 'Mriga (Deer)' },
  { hi: 'श्वान (कुत्ता)', en: 'Shwana (Dog)' },
  { hi: 'वानर (बंदर)', en: 'Vanara (Monkey)' },
  { hi: 'नकुल (नेवला)', en: 'Nakula (Mongoose)' },
  { hi: 'वानर (बंदर)', en: 'Vanara (Monkey)' },
  { hi: 'सिंह (शेर)', en: 'Simha (Lion)' },
  { hi: 'अश्व (घोड़ा)', en: 'Ashwa (Horse)' },
  { hi: 'सिंह (शेर)', en: 'Simha (Lion)' },
  { hi: 'गौ (गाय)', en: 'Gau (Cow)' },
  { hi: 'गज (हाथी)', en: 'Gaja (Elephant)' },
];

const GANA_BY_NAK = [
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
]; // 0=Deva, 1=Manushya, 2=Rakshasa

const NADI_BY_NAK = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
]; // 0=Aadi, 1=Madhya, 2=Antya

export function computeAvakahada(chart: ChartData): AvakahadaChakra {
  const moonPos = chart.planets[Planet.moon];
  const moonSign = moonPos.sign;
  const nak = moonPos.nakshatra;
  const pada = moonPos.pada;
  const moonHouse = chart.houseOf(Planet.moon);

  // Varna by Moon Sign
  const varnaMap: Record<number, { hi: string; en: string }> = {
    4: { hi: 'ब्राह्मण', en: 'Brahmin' },
    8: { hi: 'ब्राह्मण', en: 'Brahmin' },
    12: { hi: 'ब्राह्मण', en: 'Brahmin' },
    1: { hi: 'क्षत्रिय', en: 'Kshatriya' },
    5: { hi: 'क्षत्रिय', en: 'Kshatriya' },
    9: { hi: 'क्षत्रिय', en: 'Kshatriya' },
    2: { hi: 'वैश्य', en: 'Vaishya' },
    6: { hi: 'वैश्य', en: 'Vaishya' },
    10: { hi: 'वैश्य', en: 'Vaishya' },
    3: { hi: 'शूद्र', en: 'Shudra' },
    7: { hi: 'शूद्र', en: 'Shudra' },
    11: { hi: 'शूद्र', en: 'Shudra' },
  };

  // Vashya
  const vashyaMap: Record<number, { hi: string; en: string }> = {
    1: { hi: 'चतुष्पद', en: 'Chatushpada (Quadruped)' },
    2: { hi: 'चतुष्पद', en: 'Chatushpada (Quadruped)' },
    3: { hi: 'द्विपद (नर)', en: 'Manava (Human)' },
    4: { hi: 'जलचर', en: 'Jalachara (Aquatic)' },
    5: { hi: 'वनचर', en: 'Vanachara (Wild)' },
    6: { hi: 'द्विपद (नर)', en: 'Manava (Human)' },
    7: { hi: 'द्विपद (नर)', en: 'Manava (Human)' },
    8: { hi: 'कीट', en: 'Keeta (Insect)' },
    9: { hi: 'द्विपद (पूर्व) / चतुष्पद', en: 'Manava / Chatushpada' },
    10: { hi: 'चतुष्पद / जलचर', en: 'Chatushpada / Jalachara' },
    11: { hi: 'द्विपद (नर)', en: 'Manava (Human)' },
    12: { hi: 'जलचर', en: 'Jalachara (Aquatic)' },
  };

  const ganaLabels = [
    { hi: 'देव गण', en: 'Deva Gana' },
    { hi: 'मनुष्य गण', en: 'Manushya Gana' },
    { hi: 'राक्षस गण', en: 'Rakshasa Gana' },
  ];
  const nadiLabels = [
    { hi: 'आदि नाड़ी (वात)', en: 'Adi Nadi (Vata)' },
    { hi: 'मध्य नाड़ी (पित्त)', en: 'Madhya Nadi (Pitta)' },
    { hi: 'अन्त्य नाड़ी (कफ)', en: 'Antya Nadi (Kapha)' },
  ];

  // Element by Moon Sign
  const elemIdx = (moonSign - 1) % 4;
  const tatvas = [
    { hi: 'अग्नि तत्व', en: 'Fire (Agni)' },
    { hi: 'पृथ्वी तत्व', en: 'Earth (Prithvi)' },
    { hi: 'वायु तत्व', en: 'Air (Vayu)' },
    { hi: 'जल तत्व', en: 'Water (Jala)' },
  ];

  // Paya by Moon's house from Lagna
  const paya =
    [1, 6, 11].includes(moonHouse)
      ? { hi: 'स्वर्ण पाद (सोने का पाया)', en: 'Swarna Paya (Gold)' }
      : [2, 5, 9].includes(moonHouse)
      ? { hi: 'रजत पाद (चांदी का पाया)', en: 'Rajata Paya (Silver)' }
      : [3, 7, 10].includes(moonHouse)
      ? { hi: 'ताम्र पाद (तांबे का पाया)', en: 'Tamra Paya (Copper)' }
      : { hi: 'लौह पाद (लोहे का पाया)', en: 'Loha Paya (Iron)' };

  const yunjaIdx = nak % 3;
  const yunjas = [
    { hi: 'पूर्व युंजा', en: 'Purva Yunja' },
    { hi: 'मध्य युंजा', en: 'Madhya Yunja' },
    { hi: 'अन्त्य युंजा', en: 'Antya Yunja' },
  ];

  // Ghatak Sign & Day by Moon Sign (Classical Muhurta Chintamani)
  const ghatakSigns = [1, 6, 11, 5, 10, 2, 12, 2, 12, 11, 3, 9];
  const ghatakDays = [0, 5, 1, 2, 6, 6, 4, 5, 5, 2, 4, 5];
  const gSign = ghatakSigns[(moonSign - 1) % 12];
  const gDay = ghatakDays[(moonSign - 1) % 12];

  return {
    varnaHi: varnaMap[moonSign].hi,
    varnaEn: varnaMap[moonSign].en,
    vashyaHi: vashyaMap[moonSign].hi,
    vashyaEn: vashyaMap[moonSign].en,
    yoniHi: YONI_BY_NAK[nak].hi,
    yoniEn: YONI_BY_NAK[nak].en,
    ganaHi: ganaLabels[GANA_BY_NAK[nak]].hi,
    ganaEn: ganaLabels[GANA_BY_NAK[nak]].en,
    nadiHi: nadiLabels[NADI_BY_NAK[nak]].hi,
    nadiEn: nadiLabels[NADI_BY_NAK[nak]].en,
    tatvaHi: tatvas[elemIdx].hi,
    tatvaEn: tatvas[elemIdx].en,
    payaHi: paya.hi,
    payaEn: paya.en,
    hansakHi: elemIdx === 0 || elemIdx === 2 ? 'अग्नि / वायु हंसक' : 'पृथ्वी / जल हंसक',
    hansakEn: elemIdx === 0 || elemIdx === 2 ? 'Agni / Vayu Hansak' : 'Prithvi / Jala Hansak',
    yunjaHi: yunjas[yunjaIdx].hi,
    yunjaEn: yunjas[yunjaIdx].en,
    nakshatraAlphabet: `${NAK_ALPHABETS[nak][pada - 1]} (${NAK_ALPHABETS_EN[nak][pada - 1]})`,
    rashiLord: signLordOf(moonSign),
    ghatakSignHi: S.sign(gSign, 'hi'),
    ghatakSignEn: S.sign(gSign, 'en'),
    ghatakDayHi: S.vara(gDay, 'hi'),
    ghatakDayEn: S.vara(gDay, 'en'),
  };
}

/* ===================================================
   2. PANCHADHA MAITRI & PARASHARI ASPECTS
   =================================================== */

export type MaitriLevel = 'adhimitra' | 'mitra' | 'sama' | 'shatru' | 'adhishatru';

export interface PlanetMaitriRow {
  planet: Planet;
  relations: Record<Planet, MaitriLevel>;
  aspectsHouses: number[];
  aspectingPlanets: Planet[];
}

const NATURAL_FRIENDS: Record<Planet, Planet[]> = {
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

const NATURAL_ENEMIES: Record<Planet, Planet[]> = {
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

export function parashariAspectsFrom(p: Planet, fromHouse: number): number[] {
  const offsets =
    p === Planet.mars
      ? [4, 7, 8]
      : p === Planet.jupiter || p === Planet.rahu || p === Planet.ketu
      ? [5, 7, 9]
      : p === Planet.saturn
      ? [3, 7, 10]
      : [7];
  return offsets.map((off) => ((fromHouse + off - 2) % 12) + 1);
}

export function computeMaitriAndAspects(chart: ChartData): PlanetMaitriRow[] {
  const all = Object.values(Planet);
  return all.map((p) => {
    const h = chart.houseOf(p);
    const relations = {} as Record<Planet, MaitriLevel>;
    for (const q of all) {
      if (p === q) {
        relations[q] = 'sama';
        continue;
      }
      const natScore = NATURAL_FRIENDS[p].includes(q)
        ? 1
        : NATURAL_ENEMIES[p].includes(q)
        ? -1
        : 0;
      const dist = (((chart.planets[q].sign - chart.planets[p].sign) % 12 + 12) % 12) + 1;
      const tatkalikaScore = [2, 3, 4, 10, 11, 12].includes(dist) ? 1 : -1;
      const sum = natScore + tatkalikaScore;
      relations[q] =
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

    const aspectsHouses = parashariAspectsFrom(p, h);
    const aspectingPlanets = all.filter((other) => {
      if (other === p) return false;
      const oh = chart.houseOf(other);
      return oh === h || parashariAspectsFrom(other, oh).includes(h);
    });

    return { planet: p, relations, aspectsHouses, aspectingPlanets };
  });
}

/* ===================================================
   3. TWELVE HOUSE DETAILED ANALYSIS (H1..H12)
   =================================================== */

export interface DetailedHouseAnalysis {
  house: number;
  nameHi: string;
  nameEn: string;
  karakaHi: string;
  karakaEn: string;
  sign: number;
  lord: Planet;
  lordHouse: number;
  lordDignity: Dignity;
  occupants: Planet[];
  aspectingPlanets: Planet[];
  savBindus: number;
  bhavabalaRupas: number;
  strengthLabelHi: string;
  strengthLabelEn: string;
  overviewHi: string;
  overviewEn: string;
  opportunitiesHi: string;
  opportunitiesEn: string;
  cautionHi: string;
  cautionEn: string;
  remedyTipHi: string;
  remedyTipEn: string;
}

const HOUSE_META: {
  nameHi: string;
  nameEn: string;
  karakaHi: string;
  karakaEn: string;
  themeHi: string;
  themeEn: string;
}[] = [
  {
    nameHi: 'प्रथम भाव (तनु / लग्न भाव)',
    nameEn: '1st House (Tanu / Ascendant)',
    karakaHi: 'सूर्य (आत्मा व स्वास्थ्य)',
    karakaEn: 'Sun (Self & Vitality)',
    themeHi: 'शारीरिक गठन, व्यक्तित्व, आत्मबल, स्वास्थ्य, जीवन-दृष्टि और यश',
    themeEn: 'physical vitality, persona, self-confidence, appearance, and life direction',
  },
  {
    nameHi: 'द्वितीय भाव (धन / कुटुंब भाव)',
    nameEn: '2nd House (Dhana / Wealth & Family)',
    karakaHi: 'गुरु (धन) व बुध (वाणी)',
    karakaEn: 'Jupiter (Wealth) & Mercury (Speech)',
    themeHi: 'संचित धन, बैंक बैलेंस, पारिवारिक संस्कार, वाणी, नेत्र व भोजन',
    themeEn: 'accumulated savings, family lineage, speech quality, values, and diet',
  },
  {
    nameHi: 'तृतीय भाव (सहज / पराक्रम भाव)',
    nameEn: '3rd House (Sahaja / Courage & Siblings)',
    karakaHi: 'मंगल (साहस) व बुध (संचार)',
    karakaEn: 'Mars (Courage) & Mercury (Communication)',
    themeHi: 'पराक्रम, छोटे भाई-बहन, लेखन, मीडिया, छोटी यात्राएं व कौशल',
    themeEn: 'initiative, siblings, communication skills, short journeys, and self-effort',
  },
  {
    nameHi: 'चतुर्थ भाव (सुख / मातृ भाव)',
    nameEn: '4th House (Sukha / Home & Mother)',
    karakaHi: 'चंद्र (मन/माता) व मंगल (भूमि)',
    karakaEn: 'Moon (Mind/Mother) & Mars (Property)',
    themeHi: 'माता का सुख, घर, अचल संपत्ति, वाहन, प्रारंभिक शिक्षा व मानसिक शांति',
    themeEn: 'mother, domestic peace, real estate, vehicles, foundational education, and inner comfort',
  },
  {
    nameHi: 'पंचम भाव (सुत / बुद्धि भाव)',
    nameEn: '5th House (Putra / Intellect & Progeny)',
    karakaHi: 'गुरु (ज्ञान व संतान)',
    karakaEn: 'Jupiter (Wisdom & Children)',
    themeHi: 'बुद्धि, उच्च कौशल, पूर्व पुण्य, संतान सुख, मंत्र सिद्धि व निवेश विवेक',
    themeEn: 'creative intelligence, children, mantra/merit, romance, and speculative wisdom',
  },
  {
    nameHi: 'षष्ठ भाव (रिपु / सेवा भाव)',
    nameEn: '6th House (Ari / Service & Health)',
    karakaHi: 'मंगल व शनि',
    karakaEn: 'Mars & Saturn',
    themeHi: 'प्रतियोगिता, नौकरी-सेवा, रोग प्रतिरोधक क्षमता, ऋण प्रबंधन व शत्रु विजय',
    themeEn: 'competitive exams, daily work ethic, immunity, debt resolution, and service',
  },
  {
    nameHi: 'सप्तम भाव (कलत्र / साझेदारी भाव)',
    nameEn: '7th House (Kalatra / Marriage & Business)',
    karakaHi: 'शुक्र (विवाह) व गुरु',
    karakaEn: 'Venus (Spouse) & Jupiter',
    themeHi: 'वैवाहिक जीवन, जीवनसाथी, व्यापारिक साझेदारी, अनुबंध व जनसंपर्क',
    themeEn: 'marriage, life partner, commercial partnerships, contracts, and public trade',
  },
  {
    nameHi: 'अष्टम भाव (रन्ध्र / आयु व शोध भाव)',
    nameEn: '8th House (Randhra / Transformation)',
    karakaHi: 'शनि (आयु व तप)',
    karakaEn: 'Saturn (Longevity & Depth)',
    themeHi: 'आयु, गहन शोध, गूढ़ विद्या, पैतृक/बीमा लाभ व जीवन के बड़े परिवर्तन',
    themeEn: 'longevity, deep research, occult insight, inheritance, and transformative shifts',
  },
  {
    nameHi: 'नवम भाव (धर्म / भाग्य भाव)',
    nameEn: '9th House (Dharma / Fortune & Higher Learning)',
    karakaHi: 'गुरु व सूर्य',
    karakaEn: 'Jupiter & Sun',
    themeHi: 'भाग्योदय, धर्म, पिता, गुरु कृपा, उच्च शिक्षा व लंबी तीर्थ/विदेश यात्रा',
    themeEn: 'fortune, dharma, father, mentors, higher philosophy, and long-distance travel',
  },
  {
    nameHi: 'दशम भाव (कर्म / राज्य भाव)',
    nameEn: '10th House (Karma / Career & Status)',
    karakaHi: 'सूर्य, बुध, गुरु व शनि',
    karakaEn: 'Sun, Mercury, Jupiter & Saturn',
    themeHi: 'आजीविका, करियर शिखर, प्रशासनिक अधिकार, सामाजिक सम्मान व कर्मयोग',
    themeEn: 'career authority, public reputation, executive achievement, and worldly action',
  },
  {
    nameHi: 'एकादश भाव (लाभ / आय भाव)',
    nameEn: '11th House (Labha / Gains & Network)',
    karakaHi: 'गुरु (समृद्धि)',
    karakaEn: 'Jupiter (Abundance)',
    themeHi: 'नियमित व अतिरिक्त आय, बड़े भाई-बहन, मित्र मंडल व महत्वाकांक्षा पूर्ति',
    themeEn: 'income growth, elder siblings, influential networks, and fulfillment of aspirations',
  },
  {
    nameHi: 'द्वादश भाव (व्यय / मोक्ष भाव)',
    nameEn: '12th House (Vyaya / Foreign & Liberation)',
    karakaHi: 'शनि व केतु',
    karakaEn: 'Saturn & Ketu',
    themeHi: 'विदेश प्रवास, शय्या सुख, दान-पुण्य, निद्रा, व्यय प्रबंधन व मोक्ष साधना',
    themeEn: 'foreign residence, rest, charitable spending, subconscious insight, and spiritual liberation',
  },
];

export function computeTwelveHouseAnalysis(
  chart: ChartData,
  av: AshtakavargaResult,
  bhavabala: BhavabalaItem[]
): DetailedHouseAnalysis[] {
  const allPlanets = Object.values(Planet);
  return HOUSE_META.map((meta, idx) => {
    const h = idx + 1;
    const sign = ((chart.lagnaSign + h - 2) % 12) + 1;
    const lord = signLordOf(sign);
    const lordHouse = chart.houseOf(lord);
    const lordDignity = dignityOf(lord, chart.planets[lord].sign);
    const occupants = allPlanets.filter((p) => chart.houseOf(p) === h);
    const aspectingPlanets = allPlanets.filter((p) => {
      const ph = chart.houseOf(p);
      return ph !== h && parashariAspectsFrom(p, ph).includes(h);
    });

    const savBindus = av.savByHouse[idx] ?? 28;
    const bbItem = bhavabala[idx];
    const bhavabalaRupas = bbItem?.totalRupas ?? 6.5;

    const beneficsCount =
      occupants.filter((p) => [Planet.jupiter, Planet.venus, Planet.mercury, Planet.moon].includes(p)).length +
      aspectingPlanets.filter((p) => [Planet.jupiter, Planet.venus].includes(p)).length;
    const dusthanaLord = [6, 8, 12].includes(lordHouse);
    const score =
      (savBindus >= 30 ? 2 : savBindus >= 26 ? 1 : 0) +
      (lordDignity === Dignity.exalted || lordDignity === Dignity.own ? 2 : lordDignity === Dignity.debilitated ? -1 : 0) +
      ([1, 4, 5, 7, 9, 10, 11].includes(lordHouse) ? 1 : dusthanaLord ? -1 : 0) +
      (beneficsCount > 0 ? 1 : 0);

    const isStrong = score >= 3;
    const isModerate = score >= 1 && score < 3;

    const strengthLabelHi = isStrong ? 'प्रबल एवं शुभ फलदायी' : isModerate ? 'संतुलित / मध्यम बल' : 'संवेदनशील / धैर्य अपेक्षित';
    const strengthLabelEn = isStrong ? 'Strong & Auspicious' : isModerate ? 'Balanced / Moderate' : 'Sensitive / Needs Care';

    const occHi = occupants.length ? occupants.map((p) => S.planet(p, 'hi')).join(', ') : 'रिक्त (कोई ग्रह नहीं)';
    const occEn = occupants.length ? occupants.map((p) => S.planet(p, 'en')).join(', ') : 'Unoccupied';
    const aspHi = aspectingPlanets.length ? aspectingPlanets.map((p) => S.planet(p, 'hi')).join(', ') : 'कोई विशेष दृष्टि नहीं';
    const aspEn = aspectingPlanets.length ? aspectingPlanets.map((p) => S.planet(p, 'en')).join(', ') : 'No direct aspect';

    const lordHi = S.planet(lord, 'hi');
    const lordEn = S.planet(lord, 'en');
    const signHi = S.sign(sign, 'hi');
    const signEn = S.sign(sign, 'en');

    const overviewHi = `भाव ${h} (${signHi} राशि) ${meta.themeHi} का प्रतिनिधित्व करता है। इसके भावेश ${lordHi} कुंडली के भाव ${lordHouse} में (${S.dignity(lordDignity, 'hi')}) विराजमान हैं। इस भाव में ${occHi} स्थित हैं तथा ${aspHi} की दृष्टि पड़ रही है। सर्वाष्टकवर्ग में ${savBindus} बिंदु और भावबल ${bhavabalaRupas.toFixed(2)} रूपा होने से यह भाव ${strengthLabelHi.toLowerCase()} स्थिति में है।`;
    const overviewEn = `House ${h} (${signEn}) governs ${meta.themeEn}. Its ruler ${lordEn} occupies House ${lordHouse} in ${S.dignity(lordDignity, 'en')} dignity. Occupants: ${occEn}; aspected by: ${aspEn}. With ${savBindus} SAV bindus and ${bhavabalaRupas.toFixed(2)} Rupas Bhavabala, this house operates in a ${strengthLabelEn.toLowerCase()} capacity.`;

    const opportunitiesHi = isStrong
      ? `${lordHi} की सुदृढ़ स्थिति और ${savBindus} अष्टकवर्ग बिंदुओं के कारण ${meta.themeHi} में स्वाभाविक उन्नति, सम्मान और अनुकूल अवसर प्राप्त होते हैं।`
      : `भावेश ${lordHi} की दशा-अंतर्दशा तथा सकारात्मक गोचर के दौरान प्रयास करने पर ${meta.themeHi} से जुड़े कार्यों में क्रमशः ठोस प्रगति प्राप्त होती है।`;
    const opportunitiesEn = isStrong
      ? `Strong placement of ${lordEn} and ${savBindus} SAV bindus naturally support growth, recognition, and rewarding milestones across ${meta.themeEn}.`
      : `During favorable ${lordEn} Dashas and supportive transits, focused effort yields steady, durable gains in ${meta.themeEn}.`;

    const cautionHi = dusthanaLord || lordDignity === Dignity.debilitated
      ? `चूंकि भावेश ${lordHi} भाव ${lordHouse} में स्थित हैं, अतः ${meta.themeHi} से जुड़े बड़े निर्णयों में जल्दबाजी न करें और दस्तावेज व स्वास्थ्य अनुशासन बनाए रखें।`
      : `इस भाव की ऊर्जा को संतुलित रखने के लिए अहंकार, अनियमित दिनचर्या या अनावश्यक विवादों से बचें।`;
    const cautionEn = dusthanaLord || lordDignity === Dignity.debilitated
      ? `Because House ${h} lord ${lordEn} resides in House ${lordHouse} (${S.dignity(lordDignity, 'en')}), avoid impulsive decisions in matters of ${meta.themeEn} and verify commitments carefully.`
      : `Maintain consistency, humility, and balanced routines so this house's positive potential remains steady.`;

    const remedyTipHi = `भावेश ${lordHi} के वार को संबंधित दान-सेवा व मंत्र जप करने से भाव ${h} का शुभ फल तीव्र होता है।`;
    const remedyTipEn = `Observing weekly prayers, mindful charity, and mantra recitation for ${lordEn} strengthens House ${h} outcomes.`;

    return {
      house: h,
      nameHi: meta.nameHi,
      nameEn: meta.nameEn,
      karakaHi: meta.karakaHi,
      karakaEn: meta.karakaEn,
      sign,
      lord,
      lordHouse,
      lordDignity,
      occupants,
      aspectingPlanets,
      savBindus,
      bhavabalaRupas,
      strengthLabelHi,
      strengthLabelEn,
      overviewHi,
      overviewEn,
      opportunitiesHi,
      opportunitiesEn,
      cautionHi,
      cautionEn,
      remedyTipHi,
      remedyTipEn,
    };
  });
}

/* ===================================================
   4. NINE PLANET DETAILED ANALYSIS (Sun..Ketu)
   =================================================== */

export interface DetailedPlanetAnalysis {
  planet: Planet;
  sign: number;
  house: number;
  degInSign: number;
  nakshatra: number;
  pada: number;
  starLord: Planet;
  subLord: Planet;
  dignity: Dignity;
  retro: boolean;
  condition: PlanetCondition;
  shadbalaRupas: number | null;
  shadbalaRatio: number | null;
  housesOwned: number[];
  conjunctWith: Planet[];
  aspectsCastHouses: number[];
  roleHi: string;
  roleEn: string;
  analysisHi: string;
  analysisEn: string;
  dashaEffectHi: string;
  dashaEffectEn: string;
  mantra: string;
  remedyHi: string;
  remedyEn: string;
}

const PLANET_KARAKA_INFO: Record<
  Planet,
  { roleHi: string; roleEn: string; mantra: string; remHi: string; remEn: string }
> = {
  [Planet.sun]: {
    roleHi: 'आत्मा, पिता, आत्मविश्वास, प्रशासन एवं नेतृत्व का कारक',
    roleEn: 'Significator of Soul, Father, Authority, Vitality & Leadership',
    mantra: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
    remHi: 'प्रातः तांबे के लोटे से सूर्य को जल अर्पित करें व आदित्य हृदय स्तोत्र का पाठ करें।',
    remEn: 'Offer morning water to the Sun in a copper vessel and recite Aditya Hridayam.',
  },
  [Planet.moon]: {
    roleHi: 'मन, माता, भावनाएं, जल, शांति एवं जनसंपर्क का कारक',
    roleEn: 'Significator of Mind, Mother, Emotions, Public Goodwill & Comfort',
    mantra: 'ॐ श्रां श्रीं श्रौं सः चंद्रमसे नमः',
    remHi: 'सोमवार को शिवलिंग पर जल या दूध अर्पित करें और माता का सम्मान करें।',
    remEn: 'Offer water/milk to Lord Shiva on Mondays and nurture emotional calm.',
  },
  [Planet.mars]: {
    roleHi: 'पराक्रम, ऊर्जा, भूमि-भवन, तकनीक एवं रक्षा का कारक',
    roleEn: 'Significator of Courage, Energy, Real Estate, Engineering & Discipline',
    mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
    remHi: 'मंगलवार को हनुमान चालीसा का पाठ करें और क्रोध पर संयम रखें।',
    remEn: 'Recite Hanuman Chalisa on Tuesdays and channel physical energy constructively.',
  },
  [Planet.mercury]: {
    roleHi: 'बुद्धि, वाणी, व्यापार, गणित, लेखन एवं संचार का कारक',
    roleEn: 'Significator of Intellect, Speech, Commerce, Analytics & Communication',
    mantra: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
    remHi: 'बुधवार को विष्णु सहस्रनाम सुनें/पढ़ें और हरे मूंग या गौ-सेवा करें।',
    remEn: 'Feed cows on Wednesdays, practice clear communication, and study systematically.',
  },
  [Planet.jupiter]: {
    roleHi: 'ज्ञान, धर्म, गुरु, धन, संतान एवं भाग्य विस्तार का कारक',
    roleEn: 'Significator of Wisdom, Dharma, Wealth, Children & Divine Grace',
    mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
    remHi: 'गुरुवार को केसर/हल्दी का तिलक लगाएं, गुरुजनों का सम्मान व पीली वस्तु दान करें।',
    remEn: 'Honor teachers and elders on Thursdays and donate yellow gram or turmeric.',
  },
  [Planet.venus]: {
    roleHi: 'प्रेम, विवाह, कला, सौंदर्य, वाहन एवं भौतिक सुख का कारक',
    roleEn: 'Significator of Love, Marriage, Arts, Luxury, Vehicles & Harmony',
    mantra: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
    remHi: 'शुक्रवार को श्रीसूक्त का पाठ करें, स्वच्छता रखें और जीवनसाथी का सम्मान करें।',
    remEn: 'Recite Sri Suktam on Fridays, maintain grace, and donate white sweets.',
  },
  [Planet.saturn]: {
    roleHi: 'कर्म, न्याय, धैर्य, दीर्घायु, सेवा एवं स्थायी सफलता का कारक',
    roleEn: 'Significator of Karma, Justice, Endurance, Longevity & Structural Mastery',
    mantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
    remHi: 'शनिवार को पीपल के नीचे दीपक जलाएं और श्रमिकों/जरूरतमंदों की सहायता करें।',
    remEn: 'Light an oil lamp under a Peepal tree on Saturdays and serve laborers humbly.',
  },
  [Planet.rahu]: {
    roleHi: 'नवाचार, महत्वाकांक्षा, विदेश, तकनीक एवं आकस्मिक उन्नति का कारक',
    roleEn: 'Significator of Innovation, Ambition, Foreign Lands, Tech & Breakthroughs',
    mantra: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
    remHi: 'भैरव या दुर्गा चालीसा का पाठ करें और निर्णय लेते समय पारदर्शिता रखें।',
    remEn: 'Recite Durga Chalisa, cultivate grounded focus, and avoid shortcuts.',
  },
  [Planet.ketu]: {
    roleHi: 'मोक्ष, वैराग्य, सूक्ष्म अंतर्दृष्टि, शोध एवं पूर्व पुण्य का कारक',
    roleEn: 'Significator of Moksha, Intuition, Deep Research, Spirituality & Detachment',
    mantra: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
    remHi: 'भगवान गणेश की आराधना करें और कुत्तों को रोटी खिलाएं।',
    remEn: 'Worship Lord Ganesha, practice quiet meditation, and feed stray dogs.',
  },
};

export function housesOwnedBy(lagnaSign: number, p: Planet): number[] {
  const owned: number[] = [];
  for (let h = 1; h <= 12; h++) {
    const s = ((lagnaSign + h - 2) % 12) + 1;
    if (signLordOf(s) === p) owned.push(h);
  }
  return owned;
}

export function computeNinePlanetAnalysis(
  chart: ChartData,
  shadbala: ShadbalaItem[]
): DetailedPlanetAnalysis[] {
  const all = Object.values(Planet);
  const sbMap = Object.fromEntries(shadbala.map((s) => [s.planet, s]));

  return all.map((p) => {
    const pos = chart.planets[p];
    const h = chart.houseOf(p);
    const dig = dignityOf(p, pos.sign);
    const cond = getPlanetCondition(chart, p);
    const chain = kpChain(pos.lon);
    const sb = sbMap[p];
    const owned = housesOwnedBy(chart.lagnaSign, p);
    const conjunctWith = all.filter((o) => o !== p && chart.houseOf(o) === h);
    const aspectsCastHouses = parashariAspectsFrom(p, h);
    const meta = PLANET_KARAKA_INFO[p];

    const pHi = S.planet(p, 'hi');
    const pEn = S.planet(p, 'en');
    const ownedHi = owned.length ? owned.map((x) => `${x}`).join(', ') : 'छाया ग्रह (भाव ' + h + ' के भावेश के अधीन)';
    const ownedEn = owned.length ? owned.map((x) => `H${x}`).join(', ') : `Shadow node (acts as agent of H${h} lord)`;
    const conjHi = conjunctWith.length ? conjunctWith.map((x) => S.planet(x, 'hi')).join(', ') : 'एकाकी (कोई युति नहीं)';
    const conjEn = conjunctWith.length ? conjunctWith.map((x) => S.planet(x, 'en')).join(', ') : 'Unconjunct';

    const goodHouse = [1, 2, 4, 5, 7, 9, 10, 11].includes(h);
    const strongDig = dig === Dignity.exalted || dig === Dignity.own;

    const analysisHi = `${pHi} आपकी कुंडली के भाव ${h} (${S.sign(pos.sign, 'hi')} राशि, ${pos.degInSign.toFixed(2)}°) में ${S.nakshatra(pos.nakshatra, 'hi')} नक्षत्र (चरण ${pos.pada}, स्वामी ${S.planet(chain.starLord, 'hi')}, KP उप-स्वामी ${S.planet(chain.subLord, 'hi')}) में स्थित हैं। स्वामित्व भाव: ${ownedHi}। युति: ${conjHi}। स्थिति: ${S.dignity(dig, 'hi')}${pos.retro ? ', वक्री' : ''}${cond.combust ? ', अस्त' : ''} एवं अवस्था ${cond.baladiHi} / ${cond.jagradadiHi}। ${
      strongDig || goodHouse
        ? `${pHi} की अनुकूल स्थिति जीवन में स्थायित्व, विवेक और संबंधित भावों की वृद्धि प्रदान करती है।`
        : `${pHi} के भाव ${h} में होने से धैर्य, सतत प्रयास और अनुशासन द्वारा क्रमशः श्रेष्ठ परिणाम प्राप्त होते हैं।`
    }`;

    const analysisEn = `${pEn} occupies House ${h} in ${S.sign(pos.sign, 'en')} (${pos.degInSign.toFixed(2)}°), Nakshatra ${S.nakshatra(pos.nakshatra, 'en')} Pada ${pos.pada} (Star Lord ${S.planet(chain.starLord, 'en')}, KP Sub-Lord ${S.planet(chain.subLord, 'en')}). Houses ruled: ${ownedEn}. Conjunction: ${conjEn}. Dignity: ${S.dignity(dig, 'en')}${pos.retro ? ', Retrograde' : ''}${cond.combust ? ', Combust' : ''}; Avastha: ${cond.baladiEn}. ${
      strongDig || goodHouse
        ? `This favorable placement strengthens confidence, steady execution, and auspicious results for houses ${ownedEn}.`
        : `This placement rewards patience, disciplined routines, and measured choices in matters connected to ${ownedEn}.`
    }`;

    const dashaEffectHi = `${pHi} की महादशा या अंतर्दशा में भाव ${h} तथा स्वामित्व वाले भावों (${ownedHi}) के विषय प्रमुखता से सक्रिय होते हैं। दृष्टि भावों (${aspectsCastHouses.join(', ')}) में भी महत्वपूर्ण परिवर्तन आते हैं।`;
    const dashaEffectEn = `During ${pEn} Mahadasha or Antardasha, themes of House ${h}, ruled houses (${ownedEn}), and aspected houses (${aspectsCastHouses.map((x) => `H${x}`).join(', ')}) become actively manifested.`;

    return {
      planet: p,
      sign: pos.sign,
      house: h,
      degInSign: pos.degInSign,
      nakshatra: pos.nakshatra,
      pada: pos.pada,
      starLord: chain.starLord,
      subLord: chain.subLord,
      dignity: dig,
      retro: pos.retro,
      condition: cond,
      shadbalaRupas: sb ? sb.totalRupas : null,
      shadbalaRatio: sb ? sb.ratio : null,
      housesOwned: owned,
      conjunctWith,
      aspectsCastHouses,
      roleHi: meta.roleHi,
      roleEn: meta.roleEn,
      analysisHi,
      analysisEn,
      dashaEffectHi,
      dashaEffectEn,
      mantra: meta.mantra,
      remedyHi: meta.remHi,
      remedyEn: meta.remEn,
    };
  });
}

/* ===================================================
   5. COMPLETE 9 MAHADASHA × 9 ANTARDASHA (81 ADs)
   =================================================== */

export interface AntardashaDetailed {
  mahaLord: Planet;
  antarLord: Planet;
  start: Date;
  end: Date;
  relationHi: string;
  relationEn: string;
  quality: 'excellent' | 'good' | 'mixed';
  predictionHi: string;
  predictionEn: string;
  pratyantars: { lord: Planet; start: Date; end: Date }[];
}

export interface MahadashaDetailed {
  index: number;
  lord: Planet;
  start: Date;
  end: Date;
  isCurrent: boolean;
  lordHouse: number;
  lordDignity: Dignity;
  housesOwned: number[];
  functionalRoleHi: string;
  functionalRoleEn: string;
  overviewHi: string;
  overviewEn: string;
  careerFinanceHi: string;
  careerFinanceEn: string;
  familyHealthHi: string;
  familyHealthEn: string;
  antardashas: AntardashaDetailed[];
}

export function computeVimshottariDetailed(
  chart: ChartData,
  dashaList: DashaPeriod[],
  now: Date
): MahadashaDetailed[] {
  return dashaList.map((maha, idx) => {
    const ml = maha.lord;
    const mlHouse = chart.houseOf(ml);
    const mlDig = dignityOf(ml, chart.planets[ml].sign);
    const owned = housesOwnedBy(chart.lagnaSign, ml);
    const isTrikona = owned.some((h) => [1, 5, 9].includes(h));
    const isKendra = owned.some((h) => [1, 4, 7, 10].includes(h));
    const isYogaKaraka = isTrikona && isKendra;

    const functionalRoleHi = isYogaKaraka
      ? 'राजयोग कारक ग्रह (केंद्र + त्रिकोण स्वामी)'
      : isTrikona
      ? 'परम शुभ त्रिकोण स्वामी'
      : isKendra
      ? 'केंद्राधिपति (कर्म व स्थायित्व दाता)'
      : owned.some((h) => [2, 11].includes(h))
      ? 'धन व लाभ प्रदायक'
      : 'कर्म व अनुभव प्रदायक ग्रह';

    const functionalRoleEn = isYogaKaraka
      ? 'Yogakaraka Planet (Kendra + Trikona Lord)'
      : isTrikona
      ? 'Auspicious Trikona Lord'
      : isKendra
      ? 'Kendra Lord (Stability & Action)'
      : owned.some((h) => [2, 11].includes(h))
      ? 'Dhana / Labha Wealth Lord'
      : 'Karmic Growth & Endurance Lord';

    const mlHi = S.planet(ml, 'hi');
    const mlEn = S.planet(ml, 'en');
    const ownedTxtHi = owned.length ? owned.join(', ') : `${mlHouse}`;
    const ownedTxtEn = owned.length ? owned.map((x) => `H${x}`).join(', ') : `H${mlHouse}`;

    const overviewHi = `${mlHi} महादशा में ग्रह की स्थिति भाव ${mlHouse} (${S.sign(chart.planets[ml].sign, 'hi')}, ${S.dignity(mlDig, 'hi')}) एवं स्वामित्व भाव (${ownedTxtHi}) का संपूर्ण प्रभाव प्रकट होता है। यह काल जीवन में ${functionalRoleHi} के रूप में दिशा निर्धारित करता है।`;
    const overviewEn = `During ${mlEn} Mahadasha, planetary results unfold via House ${mlHouse} (${S.sign(chart.planets[ml].sign, 'en')}, ${S.dignity(mlDig, 'en')}) and ruled houses (${ownedTxtEn}). Functionally, ${mlEn} operates as a ${functionalRoleEn}.`;

    const careerFinanceHi = [1, 2, 5, 9, 10, 11].includes(mlHouse) || isTrikona || isKendra
      ? `कार्यक्षेत्र में नई जिम्मेदारियां, प्रतिष्ठा वृद्धि और आय के स्रोतों में विस्तार के सकारात्मक अवसर बनते हैं।`
      : `कार्यस्थल पर निरंतर परिश्रम, अनुभवी मार्गदर्शन और सोच-समझकर किए गए वित्तीय निर्णयों से स्थिर उन्नति प्राप्त होती है।`;
    const careerFinanceEn = [1, 2, 5, 9, 10, 11].includes(mlHouse) || isTrikona || isKendra
      ? `Favorable momentum for professional advancement, higher authority, and progressive income growth.`
      : `Disciplined effort, structured budgeting, and patient strategy deliver reliable long-term career gains.`;

    const familyHealthHi = [6, 8, 12].includes(mlHouse)
      ? `दिनचर्या, निद्रा, रक्तचाप/पाचन एवं पारिवारिक संवाद में संयम और नियमित योग-ध्यान विशेष लाभकारी रहेगा।`
      : `पारिवारिक सद्भाव, सगे-संबंधियों का सहयोग और संतुलित स्वास्थ्य बना रहेगा।`;
    const familyHealthEn = [6, 8, 12].includes(mlHouse)
      ? `Prioritize preventive healthcare, balanced rest, and calm domestic communication during demanding phases.`
      : `Supportive family warmth, steady vitality, and constructive domestic milestones are favored.`;

    const antardashas: AntardashaDetailed[] = maha.sub.map((ant) => {
      const al = ant.lord;
      const alHouse = chart.houseOf(al);
      const alDig = dignityOf(al, chart.planets[al].sign);
      const dist = (((alHouse - mlHouse) % 12 + 12) % 12) + 1;

      const isTrineOrKendraRel = [1, 4, 5, 7, 9, 10, 11].includes(dist);
      const isChallengingRel = [6, 8, 12].includes(dist);
      const quality: AntardashaDetailed['quality'] =
        isTrineOrKendraRel && (alDig === Dignity.exalted || alDig === Dignity.own || [1, 2, 4, 5, 9, 10, 11].includes(alHouse))
          ? 'excellent'
          : isChallengingRel
          ? 'mixed'
          : 'good';

      const relationHi =
        dist === 1
          ? 'समान भाव युति संबंध (1/1)'
          : [5, 9].includes(dist)
          ? `शुभ नवम-पंचम (त्रिकोण) संबंध (${dist}वां भाव)`
          : [4, 7, 10].includes(dist)
          ? `केंद्र संबंध (${dist}वां भाव)`
          : [3, 11].includes(dist)
          ? `उपचय / लाभ संबंध (${dist}वां भाव)`
          : `षडाष्टक / द्वादश संबंध (${dist}वां भाव — सावधानी)`;

      const relationEn =
        dist === 1
          ? 'Conjunct / Same-House Axis (1/1)'
          : [5, 9].includes(dist)
          ? `Auspicious 5/9 Trine Relation (H${dist})`
          : [4, 7, 10].includes(dist)
          ? `Dynamic Kendra Axis (H${dist})`
          : [3, 11].includes(dist)
          ? `Growth / Upachaya Relation (H${dist})`
          : `Challenging 6/8/12 Axis (H${dist} — Caution)`;

      const alHi = S.planet(al, 'hi');
      const alEn = S.planet(al, 'en');
      const alOwned = housesOwnedBy(chart.lagnaSign, al);

      const predictionHi = `${mlHi} महादशा में ${alHi} अंतर्दशा के दौरान ${alHi} (भाव ${alHouse}, ${S.dignity(alDig, 'hi')}${
        alOwned.length ? `, स्वामित्व भाव ${alOwned.join(',')}` : ''
      }) सक्रिय रहते हैं। ${
        quality === 'excellent'
          ? 'यह अत्यंत शुभ समय है — पदोन्नति, आर्थिक लाभ, नवीन संपत्ति या मांगलिक कार्य सिद्धि के प्रबल योग हैं।'
          : quality === 'good'
          ? 'संतुलित एवं प्रगतिशील अवधि है — नियमित परिश्रम से कार्य, शिक्षा और पारिवारिक जीवन में अच्छे फल प्राप्त होंगे।'
          : 'परिवर्तनशील अवधि है — बड़े निवेश या विवादों से बचें, स्वास्थ्य का ध्यान रखें और संबंधित ग्रह के मंत्र/दान का पालन करें।'
      }`;

      const predictionEn = `Within ${mlEn} MD, ${alEn} AD activates House ${alHouse} (${S.dignity(alDig, 'en')}${
        alOwned.length ? `, ruling ${alOwned.map((x) => `H${x}`).join(',')}` : ''
      }). ${
        quality === 'excellent'
          ? 'A highly rewarding window supporting career elevation, financial prosperity, and auspicious family milestones.'
          : quality === 'good'
          ? 'A constructive period yielding steady progress in work, learning, and relationships through consistent action.'
          : 'A testing, transitional window; exercise prudence in finances and health while observing grounding remedies.'
      }`;

      return {
        mahaLord: ml,
        antarLord: al,
        start: ant.start,
        end: ant.end,
        relationHi,
        relationEn,
        quality,
        predictionHi,
        predictionEn,
        pratyantars: ant.sub.map((pd) => ({ lord: pd.lord, start: pd.start, end: pd.end })),
      };
    });

    return {
      index: idx + 1,
      lord: ml,
      start: maha.start,
      end: maha.end,
      isCurrent: maha.contains(now),
      lordHouse: mlHouse,
      lordDignity: mlDig,
      housesOwned: owned,
      functionalRoleHi,
      functionalRoleEn,
      overviewHi,
      overviewEn,
      careerFinanceHi,
      careerFinanceEn,
      familyHealthHi,
      familyHealthEn,
      antardashas,
    };
  });
}

/* ===================================================
   6. KP EXTENDED (4-STEP, 6-FOLD, FORMULA TIMING WINDOWS)
   =================================================== */

export interface KpFourStepRow {
  planet: Planet;
  step1SelfHouses: number[];
  step2StarLord: Planet;
  step2Houses: number[];
  step3SubLord: Planet;
  step3Houses: number[];
  step4StarOfSub: Planet;
  step4Houses: number[];
  netSignificators: number[];
}

export interface KpSixFoldRow {
  house: number;
  s1: Planet[]; // Star lord of occupant
  s2: Planet[]; // Occupant
  s3: Planet[]; // Star lord of house owner
  s4: Planet[]; // House owner
  s5: Planet[]; // Aspect / conjunct
  s6: Planet[]; // Sub-lord link
  combined: Planet[];
}

export interface KpFormulaWindow {
  id: string;
  titleHi: string;
  titleEn: string;
  formula: string;
  cuspHouse: number;
  subLord: Planet;
  subLordSignifies: number[];
  score: number; // 0..100
  verdictHi: string;
  verdictEn: string;
  favorableDashaHi: string;
  favorableDashaEn: string;
}

export interface KpExtendedReport {
  base: KpAnalysis;
  fourStep: KpFourStepRow[];
  sixFold: KpSixFoldRow[];
  formulaWindows: KpFormulaWindow[];
  cuspPredictions: {
    house: number;
    subLord: Planet;
    signifies: number[];
    summaryHi: string;
    summaryEn: string;
  }[];
}

export function computeKpExtended(
  chart: ChartData,
  details: BirthDetails,
  dashaList: DashaPeriod[],
  now: Date
): KpExtendedReport {
  const base = computeKpAnalysis(chart, details.place, now);
  const planetSigMap = Object.fromEntries(base.planets.map((r) => [r.planet, r]));

  const fourStep: KpFourStepRow[] = base.planets.map((pr) => {
    const sl = pr.chain.starLord;
    const sub = pr.chain.subLord;
    const subRow = planetSigMap[sub];
    const starOfSub = subRow ? subRow.chain.starLord : sub;

    const s1 = Array.from(new Set([pr.house, ...housesOwnedBy(chart.lagnaSign, pr.planet)]));
    const s2 = planetSigMap[sl]?.significators ?? [];
    const s3 = planetSigMap[sub]?.significators ?? [];
    const s4 = planetSigMap[starOfSub]?.significators ?? [];
    const net = Array.from(new Set([...s1, ...s2, ...s3])).sort((a, b) => a - b);

    return {
      planet: pr.planet,
      step1SelfHouses: s1,
      step2StarLord: sl,
      step2Houses: s2,
      step3SubLord: sub,
      step3Houses: s3,
      step4StarOfSub: starOfSub,
      step4Houses: s4,
      netSignificators: net,
    };
  });

  const sixFold: KpSixFoldRow[] = base.houseSignificators.map((hs) => {
    const cusp = base.cusps.find((c) => c.house === hs.house)!;
    const subL = cusp.chain.subLord;
    const occSet = new Set(hs.levelB);
    const conjunctOrAsp = base.planets
      .filter((p) => occSet.has(p.planet) || parashariAspectsFrom(p.planet, chart.houseOf(p.planet)).includes(hs.house))
      .map((p) => p.planet)
      .slice(0, 4);
    const combined = Array.from(
      new Set([...hs.levelA, ...hs.levelB, ...hs.levelC, ...hs.levelD, subL])
    );

    return {
      house: hs.house,
      s1: hs.levelA,
      s2: hs.levelB,
      s3: hs.levelC,
      s4: hs.levelD,
      s5: conjunctOrAsp,
      s6: [subL],
      combined,
    };
  });

  const formulaDefs: {
    id: string;
    titleHi: string;
    titleEn: string;
    houses: number[];
    cusp: number;
  }[] = [
    { id: 'finance', titleHi: 'धन व वित्तीय प्रवाह', titleEn: 'Finance & Wealth Flow', houses: [2, 6, 11], cusp: 2 },
    { id: 'career', titleHi: 'करियर, नौकरी व पदोन्नति', titleEn: 'Career, Job & Promotion', houses: [2, 6, 10, 11], cusp: 10 },
    { id: 'business', titleHi: 'व्यापार व उद्यमिता', titleEn: 'Business & Commercial Trade', houses: [2, 7, 10, 11], cusp: 7 },
    { id: 'marriage', titleHi: 'विवाह व दांपत्य योग', titleEn: 'Marriage & Partnership', houses: [2, 7, 11], cusp: 7 },
    { id: 'love', titleHi: 'प्रेम व भावनात्मक संबंध', titleEn: 'Romance & Emotional Bond', houses: [2, 5, 7, 11], cusp: 5 },
    { id: 'children', titleHi: 'संतान सुख व वंश वृद्धि', titleEn: 'Children & Progeny', houses: [2, 5, 11], cusp: 5 },
    { id: 'property', titleHi: 'भूमि, भवन एवं वाहन', titleEn: 'Property, Home & Vehicles', houses: [2, 4, 11, 12], cusp: 4 },
    { id: 'foreign', titleHi: 'विदेश यात्रा व प्रवास', titleEn: 'Foreign Travel & Settlement', houses: [3, 9, 12], cusp: 12 },
    { id: 'education', titleHi: 'उच्च शिक्षा एवं योग्यता', titleEn: 'Education & Academic Merit', houses: [2, 4, 5, 9, 11], cusp: 4 },
    { id: 'health', titleHi: 'आरोग्य एवं रोग मुक्ति', titleEn: 'Health & Recovery', houses: [1, 5, 11], cusp: 1 },
    { id: 'litigation', titleHi: 'प्रतियोगिता एवं विवाद विजय', titleEn: 'Competition & Legal Victory', houses: [3, 6, 11], cusp: 6 },
  ];

  const formulaWindows: KpFormulaWindow[] = formulaDefs.map((fd) => {
    const cuspRow = base.cusps.find((c) => c.house === fd.cusp)!;
    const subLord = cuspRow.chain.subLord;
    const subSigs = planetSigMap[subLord]?.significators ?? [];
    const matches = fd.houses.filter((h) => subSigs.includes(h));
    const ratio = matches.length / fd.houses.length;
    const negHits = [6, 8, 12].filter((h) => !fd.houses.includes(h) && subSigs.includes(h)).length;
    const score = Math.max(32, Math.min(96, Math.round(45 + ratio * 52 - negHits * 6)));

    // Find best active/upcoming Mahadasha+Antardasha matching formula houses
    const goodLords = new Set(
      base.planets
        .filter((pr) => fd.houses.filter((h) => pr.significators.includes(h)).length >= 2)
        .map((pr) => pr.planet)
    );
    const matchingMahas = dashaList
      .filter((m) => goodLords.has(m.lord) || m.end.getTime() > now.getTime())
      .slice(0, 3);

    const fmtPeriod = (d: Date) => `${d.getUTCFullYear()}`;
    const favorableDashaHi = matchingMahas
      .map((m) => `${S.planet(m.lord, 'hi')} (${fmtPeriod(m.start)}–${fmtPeriod(m.end)})`)
      .join(', ');
    const favorableDashaEn = matchingMahas
      .map((m) => `${S.planet(m.lord, 'en')} (${fmtPeriod(m.start)}–${fmtPeriod(m.end)})`)
      .join(', ');

    const verdictHi =
      score >= 72
        ? `भाव ${fd.cusp} उप-स्वामी ${S.planet(subLord, 'hi')} (${subSigs.join(', ')}) सूत्र ${fd.houses.join('-')} का प्रबल समर्थन करते हैं।`
        : score >= 52
        ? `भाव ${fd.cusp} उप-स्वामी ${S.planet(subLord, 'hi')} मध्यम फल दे रहे हैं; उचित दशा में सफलता मिलेगी।`
        : `भाव ${fd.cusp} उप-स्वामी ${S.planet(subLord, 'hi')} से धैर्य व प्रयास की आवश्यकता सूचित होती है।`;

    const verdictEn =
      score >= 72
        ? `Cusp ${fd.cusp} Sub-Lord ${S.planet(subLord, 'en')} (${subSigs.join(', ')}) strongly activates the ${fd.houses.join('-')} formula.`
        : score >= 52
        ? `Cusp ${fd.cusp} Sub-Lord ${S.planet(subLord, 'en')} shows moderate promise; results mature during supportive Dashas.`
        : `Cusp ${fd.cusp} Sub-Lord ${S.planet(subLord, 'en')} calls for structured persistence and careful timing.`;

    return {
      id: fd.id,
      titleHi: fd.titleHi,
      titleEn: fd.titleEn,
      formula: fd.houses.join('-'),
      cuspHouse: fd.cusp,
      subLord,
      subLordSignifies: subSigs,
      score,
      verdictHi,
      verdictEn,
      favorableDashaHi,
      favorableDashaEn,
    };
  });

  const cuspPredictions = base.cusps.map((c) => {
    const sigs = planetSigMap[c.chain.subLord]?.significators ?? [];
    const posHits = sigs.filter((h) => [1, 2, 3, 4, 5, 7, 9, 10, 11].includes(h));
    const subHi = S.planet(c.chain.subLord, 'hi');
    const subEn = S.planet(c.chain.subLord, 'en');
    return {
      house: c.house,
      subLord: c.chain.subLord,
      signifies: sigs,
      summaryHi: `${c.house}वें भाव के उप-स्वामी (CSL) ${subHi} हैं जो भाव ${sigs.join(', ')} के कार्येश हैं। ${
        posHits.length >= 2
          ? `शुभ भावों (${posHits.join(', ')}) से जुड़ाव होने के कारण इस भाव के विषय जीवन में फलित होते हैं।`
          : `सावधानीपूर्वक योजना और अनुकूल प्रत्यंतर्दशा में कार्य करने से श्रेष्ठ परिणाम मिलते हैं।`
      }`,
      summaryEn: `House ${c.house} Cusp Sub-Lord is ${subEn}, signifying houses ${sigs.join(', ')}. ${
        posHits.length >= 2
          ? `Strong connection to fruitful houses (${posHits.join(', ')}) promises constructive results.`
          : `Deliberate planning and supportive Pratyantardasha timing enhance realization.`
      }`,
    };
  });

  return { base, fourStep, sixFold, formulaWindows, cuspPredictions };
}

/* ===================================================
   7. JAIMINI EXTENDED (48-ROW ARGALA + RASHI DRISHTI)
   =================================================== */

export interface SignArgalaRow {
  sign: number;
  argalaHouseNo: 2 | 4 | 11 | 5;
  argalaSign: number;
  argalaPlanets: Planet[];
  obstructionHouseNo: 12 | 10 | 3 | 9;
  obstructionSign: number;
  obstructionPlanets: Planet[];
  netStatusHi: string;
  netStatusEn: string;
}

export interface JaiminiExtended {
  base: {
    karakas: CharaKarakaItem[];
    arudhas: ArudhaItem[];
    charaDasha: CharaDashaItem[];
  };
  karakamshaSign: number;
  upapadaSign: number;
  rashiDrishti: { sign: number; aspectsSigns: number[] }[];
  argalaMatrix: SignArgalaRow[]; // 12 signs * 4 pairs = 48 rows
}

export function jaiminiSignAspects(sign: number): number[] {
  // Movable (1,4,7,10) aspect Fixed (2,5,8,11) except adjacent
  // Fixed (2,5,8,11) aspect Movable except adjacent
  // Dual (3,6,9,12) aspect other 3 Dual signs
  const mod = sign % 3;
  if (mod === 1) {
    // Movable -> Fixed except next sign
    const next = (sign % 12) + 1;
    return [2, 5, 8, 11].filter((s) => s !== next);
  }
  if (mod === 2) {
    // Fixed -> Movable except previous sign
    const prev = ((sign - 2 + 12) % 12) + 1;
    return [1, 4, 7, 10].filter((s) => s !== prev);
  }
  return [3, 6, 9, 12].filter((s) => s !== sign);
}

export function computeJaiminiExtended(chart: ChartData, now: Date): JaiminiExtended {
  const base = computeJaiminiAnalysis(chart, now);
  const ak = base.karakas[0];
  const karakamshaSign = divisionalView(chart, navamsaSign).signs[ak.planet];
  const upapadaSign = base.arudhas.find((a) => a.code === 'UL')?.sign ?? 1;

  const planetsInSign = (s: number) =>
    Object.values(Planet).filter((p) => chart.planets[p].sign === s);

  const rashiDrishti = Array.from({ length: 12 }, (_, idx) => ({
    sign: idx + 1,
    aspectsSigns: jaiminiSignAspects(idx + 1),
  }));

  const pairs: { arg: 2 | 4 | 11 | 5; obs: 12 | 10 | 3 | 9 }[] = [
    { arg: 2, obs: 12 },
    { arg: 4, obs: 10 },
    { arg: 11, obs: 3 },
    { arg: 5, obs: 9 },
  ];

  const argalaMatrix: SignArgalaRow[] = [];
  for (let s = 1; s <= 12; s++) {
    for (const pair of pairs) {
      const aSign = ((s - 1 + pair.arg - 1) % 12) + 1;
      const oSign = ((s - 1 + pair.obs - 1) % 12) + 1;
      const aPl = planetsInSign(aSign);
      const oPl = planetsInSign(oSign);
      let netStatusHi = 'निष्क्रिय (कोई ग्रह नहीं)';
      let netStatusEn = 'Inactive (Empty)';
      if (aPl.length > oPl.length) {
        netStatusHi = 'प्रबल अर्गला (हस्तक्षेप सक्रिय)';
        netStatusEn = 'Active Argala (Unobstructed)';
      } else if (aPl.length > 0 && oPl.length >= aPl.length) {
        netStatusHi = 'विरोधार्गला द्वारा संतुलित/बाधित';
        netStatusEn = 'Balanced / Obstructed by Virodhargala';
      } else if (oPl.length > 0) {
        netStatusHi = 'केवल प्रतिरोध स्थिति';
        netStatusEn = 'Counter-Influence Only';
      }

      argalaMatrix.push({
        sign: s,
        argalaHouseNo: pair.arg,
        argalaSign: aSign,
        argalaPlanets: aPl,
        obstructionHouseNo: pair.obs,
        obstructionSign: oSign,
        obstructionPlanets: oPl,
        netStatusHi,
        netStatusEn,
      });
    }
  }

  return { base, karakamshaSign, upapadaSign, rashiDrishti, argalaMatrix };
}

/* ===================================================
   8. SARVATOBHADRA CHAKRA & KOTA CHAKRA
   =================================================== */

export interface KotaPlacement {
  zone: 'stambha' | 'madhya' | 'prakara' | 'bahya';
  zoneHi: string;
  zoneEn: string;
  nakshatras28: number[]; // 0..27 (with Abhijit = 21)
  natalPlanets: Planet[];
  transitPlanets: Planet[];
}

export interface ChakrasData {
  moonNak28: number;
  kotaZones: KotaPlacement[];
  kotaVulnerabilityScore: number;
  sbcSummaryHi: string;
  sbcSummaryEn: string;
  natalNakPlanets: Record<number, Planet[]>; // 0..26 standard 27
  transitNakPlanets: Record<number, Planet[]>;
}

export function lonToNak28Index(lon: number): number {
  const n = norm360(lon);
  // Abhijit lies 276°40' to 280°53'20" (Uttara Ashadha 4th pada to Shravana start)
  if (n >= 276.6667 && n < 280.8889) return 21; // Abhijit
  const nak27 = Math.floor(n / (360 / 27)) % 27;
  return nak27 >= 21 ? nak27 + 1 : nak27;
}

export function computeSarvatobhadraAndKota(
  chart: ChartData,
  transits: TransitInfo
): ChakrasData {
  const moonNak28 = lonToNak28Index(chart.planets[Planet.moon].lon);
  const offset = (target: number) => (moonNak28 + target) % 28;

  // Classical Kota Chakra zones counted from Janma Nakshatra (28-nakshatra cycle)
  const stambhaNaks = [0, 7, 14, 21].map(offset);
  const madhyaNaks = [1, 2, 8, 9, 15, 16, 22, 23].map(offset);
  const prakaraNaks = [3, 4, 10, 11, 17, 18, 24, 25].map(offset);
  const bahyaNaks = [5, 6, 12, 13, 19, 20, 26, 27].map(offset);

  const all = Object.values(Planet);
  const mapZones = (
    zone: KotaPlacement['zone'],
    zoneHi: string,
    zoneEn: string,
    naks: number[]
  ): KotaPlacement => ({
    zone,
    zoneHi,
    zoneEn,
    nakshatras28: naks,
    natalPlanets: all.filter((p) => naks.includes(lonToNak28Index(chart.planets[p].lon))),
    transitPlanets: all.filter((p) => naks.includes(lonToNak28Index(transits.planets[p].lon))),
  });

  const kotaZones = [
    mapZones('stambha', 'स्तम्भ (दुर्ग केंद्र / आंतरिक स्तंभ)', 'Stambha (Inner Pillar)', stambhaNaks),
    mapZones('madhya', 'मध्य (आंतरिक कक्ष)', 'Madhya (Inner Chamber)', madhyaNaks),
    mapZones('prakara', 'प्राकार (सुरक्षा प्राचीर)', 'Prakara (Fort Wall)', prakaraNaks),
    mapZones('bahya', 'बाह्य (बाहरी परिधि)', 'Bahya (Outer Perimeter)', bahyaNaks),
  ];

  const malefics = new Set([Planet.saturn, Planet.mars, Planet.rahu, Planet.ketu, Planet.sun]);
  const innerMalefics = [...kotaZones[0].transitPlanets, ...kotaZones[1].transitPlanets].filter((p) =>
    malefics.has(p)
  ).length;
  const kotaVulnerabilityScore = Math.min(95, 25 + innerMalefics * 18);

  const natalNakPlanets: Record<number, Planet[]> = {};
  const transitNakPlanets: Record<number, Planet[]> = {};
  for (let i = 0; i < 27; i++) {
    natalNakPlanets[i] = [];
    transitNakPlanets[i] = [];
  }
  for (const p of all) {
    natalNakPlanets[chart.planets[p].nakshatra].push(p);
    transitNakPlanets[transits.planets[p].nakshatra].push(p);
  }

  const sbcSummaryHi = `जन्म नक्षत्र ${S.nakshatra(chart.planets[Planet.moon].nakshatra, 'hi')} के आधार पर कोट चक्र के आंतरिक स्तंभ में ${kotaZones[0].transitPlanets.length} गोचर ग्रह स्थित हैं। वर्तमान में सुरक्षा प्राचीर (प्राकार) का बल संतुलित है।`;
  const sbcSummaryEn = `Based on Janma Nakshatra ${S.nakshatra(chart.planets[Planet.moon].nakshatra, 'en')}, ${kotaZones[0].transitPlanets.length} transit planet(s) currently cross the inner Stambha pillar of Kota Chakra.`;

  return {
    moonNak28,
    kotaZones,
    kotaVulnerabilityScore,
    sbcSummaryHi,
    sbcSummaryEn,
    natalNakPlanets,
    transitNakPlanets,
  };
}

/* ===================================================
   9. BNN EXTENDED (PROGRESSIONS & DEGREE RANKING)
   =================================================== */

export interface BnnExtended {
  groups: BnnDirectionalGroup[];
  degreeRanking: { planet: Planet; sign: number; degInSign: number }[];
  trineStrings: {
    basePlanet: Planet;
    relatedPlanets: Planet[];
    meaningHi: string;
    meaningEn: string;
  }[];
  jeevaProgressions: { ageRange: string; sign: number; planetsInSign: Planet[]; themeHi: string; themeEn: string }[];
  karmaProgressions: { ageRange: string; sign: number; planetsInSign: Planet[]; themeHi: string; themeEn: string }[];
}

export function computeBnnExtended(chart: ChartData): BnnExtended {
  const groups = computeBnnAnalysis(chart);
  const all = Object.values(Planet);
  const degreeRanking = all
    .map((p) => ({ planet: p, sign: chart.planets[p].sign, degInSign: chart.planets[p].degInSign }))
    .sort((a, b) => a.degInSign - b.degInSign);

  const keyPlanets = [Planet.jupiter, Planet.saturn, Planet.venus, Planet.mars, Planet.mercury];
  const trineStrings = keyPlanets.map((bp) => {
    const bSign = chart.planets[bp].sign;
    const trineSigns = [bSign, ((bSign + 3) % 12) + 1, ((bSign + 7) % 12) + 1];
    const nextSign = (bSign % 12) + 1;
    const rel = all.filter(
      (p) => p !== bp && (trineSigns.includes(chart.planets[p].sign) || chart.planets[p].sign === nextSign)
    );
    const bpHi = S.planet(bp, 'hi');
    const bpEn = S.planet(bp, 'en');
    const relHi = rel.length ? rel.map((p) => S.planet(p, 'hi')).join(' + ') : 'स्वतंत्र प्रभाव';
    const relEn = rel.length ? rel.map((p) => S.planet(p, 'en')).join(' + ') : 'Independent';

    return {
      basePlanet: bp,
      relatedPlanets: rel,
      meaningHi: `${bpHi} (त्रिकोण व अगले भाव में ${relHi}): जीवन के ${
        bp === Planet.jupiter
          ? 'ज्ञान, परिवार व जीवन-दिशा'
          : bp === Planet.saturn
          ? 'कर्म, आजीविका व व्यवसाय'
          : bp === Planet.venus
          ? 'वैवाहिक सुख, वाहन व वित्त'
          : bp === Planet.mars
          ? 'साहस, संपत्ति व तकनीक'
          : 'शिक्षा, व्यापार व संवाद'
      } क्षेत्र में इन ग्रहों का संयुक्त नाड़ी योग फलित होता है।`,
      meaningEn: `${bpEn} Nadi String (${relEn}): Combines energies in trines/next sign to shape ${
        bp === Planet.jupiter
          ? 'life direction, wisdom, and personal growth'
          : bp === Planet.saturn
          ? 'profession, karma, and long-term duty'
          : bp === Planet.venus
          ? 'wealth, partnerships, and comforts'
          : bp === Planet.mars
          ? 'enterprise, property, and resilience'
          : 'commerce, intellect, and communication'
      }.`,
    };
  });

  // BNN 12-year cycle for Jupiter (Jeeva) and 30-year cycle (2.5 yrs/sign) for Saturn (Karma)
  const jupSign = chart.planets[Planet.jupiter].sign;
  const satSign = chart.planets[Planet.saturn].sign;
  const jeevaProgressions = Array.from({ length: 8 }, (_, k) => {
    const s = ((jupSign - 1 + k) % 12) + 1;
    const pls = all.filter((p) => chart.planets[p].sign === s);
    return {
      ageRange: `${k * 12}–${(k + 1) * 12}`,
      sign: s,
      planetsInSign: pls,
      themeHi: `${S.sign(s, 'hi')} राशि संचरण (12-वर्षीय चक्र): ${pls.length ? pls.map((p) => S.planet(p, 'hi')).join(', ') + ' का सक्रिय प्रभाव।' : 'स्वाभाविक ज्ञान व विकास चरण।'}`,
      themeEn: `${S.sign(s, 'en')} 12-Yr Cycle: ${pls.length ? 'Activates ' + pls.map((p) => S.planet(p, 'en')).join(', ') + '.' : 'Steady personal development phase.'}`,
    };
  });

  const karmaProgressions = Array.from({ length: 12 }, (_, k) => {
    const s = ((satSign - 1 + k) % 12) + 1;
    const pls = all.filter((p) => chart.planets[p].sign === s);
    const startA = (k * 2.5).toFixed(1);
    const endA = ((k + 1) * 2.5).toFixed(1);
    return {
      ageRange: `${startA}–${endA}`,
      sign: s,
      planetsInSign: pls,
      themeHi: `${S.sign(s, 'hi')} कर्म चक्र: ${pls.length ? pls.map((p) => S.planet(p, 'hi')).join(', ') + ' से जुड़े कार्यक्षेत्र फल।' : 'स्थिर कार्य व अनुशासन।'}`,
      themeEn: `${S.sign(s, 'en')} Karma Cycle: ${pls.length ? 'Engages ' + pls.map((p) => S.planet(p, 'en')).join(', ') + ' in career.' : 'Steady vocational discipline.'}`,
    };
  });

  return { groups, degreeRanking, trineStrings, jeevaProgressions, karmaProgressions };
}

/* ===================================================
   10. LAL KITAB 60-YEAR VARSHAPHAL & EXTENDED SAHAMS
   =================================================== */

export interface ExtendedSaham {
  id: string;
  nameHi: string;
  nameEn: string;
  lon: number;
  sign: number;
  house: number;
}

export interface ExtendedVarshaphal {
  analysis: VarshaphalAnalysis;
  all14Sahams: ExtendedSaham[];
  domainForecasts: { titleHi: string; titleEn: string; textHi: string; textEn: string }[];
}

export function computeExtendedSahams(varshaChart: ChartData, isDay: boolean): ExtendedSaham[] {
  const asc = varshaChart.lagnaLon;
  const sun = varshaChart.planets[Planet.sun].lon;
  const moon = varshaChart.planets[Planet.moon].lon;
  const mars = varshaChart.planets[Planet.mars].lon;
  const mer = varshaChart.planets[Planet.mercury].lon;
  const jup = varshaChart.planets[Planet.jupiter].lon;
  const ven = varshaChart.planets[Planet.venus].lon;
  const sat = varshaChart.planets[Planet.saturn].lon;

  const s = (a: number, b: number, c: number) => norm360(a - b + c);
  const defs = [
    { id: 'punya', nameHi: 'पुण्य सहम (भाग्य)', nameEn: 'Punya Saham (Fortune)', lon: isDay ? s(moon, sun, asc) : s(sun, moon, asc) },
    { id: 'vidya', nameHi: 'विद्या सहम (शिक्षा)', nameEn: 'Vidya Saham (Learning)', lon: isDay ? s(sun, moon, asc) : s(moon, sun, asc) },
    { id: 'yashas', nameHi: 'यश सहम (कीर्ति)', nameEn: 'Yashas Saham (Fame)', lon: isDay ? s(jup, asc, sun) : s(asc, jup, sun) },
    { id: 'mitra', nameHi: 'मित्र सहम (सहयोग)', nameEn: 'Mitra Saham (Friends)', lon: s(jup, moon, ven) },
    { id: 'mahatmya', nameHi: 'माहात्म्य सहम (गौरव)', nameEn: 'Mahatmya Saham (Greatness)', lon: s(sun, mars, asc) },
    { id: 'asha', nameHi: 'आशा सहम (इच्छापूर्ति)', nameEn: 'Asha Saham (Hopes)', lon: s(sat, mars, asc) },
    { id: 'samartha', nameHi: 'समर्थ सहम (सामर्थ्य)', nameEn: 'Samartha Saham (Capability)', lon: s(mars, asc, asc) },
    { id: 'bhratri', nameHi: 'भ्रातृ सहम (साहस)', nameEn: 'Bhratri Saham (Siblings)', lon: s(jup, sat, asc) },
    { id: 'gaurava', nameHi: 'गौरव सहम (सम्मान)', nameEn: 'Gaurava Saham (Honor)', lon: s(jup, moon, sun) },
    { id: 'pitri', nameHi: 'पितृ सहम (पिता)', nameEn: 'Pitri Saham (Father)', lon: s(sat, sun, asc) },
    { id: 'rajya', nameHi: 'राज्य सहम (अधिकार)', nameEn: 'Rajya Saham (Authority)', lon: s(sat, sun, mer) },
    { id: 'vivaha', nameHi: 'विवाह सहम (दांपत्य)', nameEn: 'Vivaha Saham (Marriage)', lon: s(ven, sat, asc) },
    { id: 'karma', nameHi: 'कर्म सहम (व्यवसाय)', nameEn: 'Karma Saham (Career)', lon: isDay ? s(mars, mer, asc) : s(mer, mars, asc) },
    { id: 'dhana', nameHi: 'धन सहम (संपत्ति)', nameEn: 'Dhana Saham (Wealth)', lon: s(jup, ven, asc) },
  ];

  return defs.map((d) => {
    const sign = Math.floor(d.lon / 30) + 1;
    const house = (((sign - varshaChart.lagnaSign) % 12 + 12) % 12) + 1;
    return { ...d, sign, house };
  });
}

export function computeFiveYearVarshaphal(
  chart: ChartData,
  details: BirthDetails,
  startYear: number
): ExtendedVarshaphal[] {
  return Array.from({ length: 5 }, (_, idx) => {
    const yr = startYear + idx;
    const analysis = computeVarshaphal(chart, details, yr);
    const vc = analysis.varshaChart;
    const wall = new Date(analysis.solarReturnUtc.getTime() + chart.offsetHours * 3600 * 1000);
    const isDay = wall.getUTCHours() >= 6 && wall.getUTCHours() < 18;
    const all14Sahams = computeExtendedSahams(vc, isDay);

    const areaDefs = [
      { id: 1, titleHi: 'व्यक्तित्व एवं आत्मबल', titleEn: 'Personality & Confidence', house: 1 },
      { id: 2, titleHi: 'धन संचय एवं कुटुंब', titleEn: 'Savings & Family', house: 2 },
      { id: 3, titleHi: 'साहस, संचार व यात्रा', titleEn: 'Courage & Short Trips', house: 3 },
      { id: 4, titleHi: 'गृह, भूमि एवं वाहन', titleEn: 'Home, Property & Vehicles', house: 4 },
      { id: 5, titleHi: 'शिक्षा, संतान व बुद्धि', titleEn: 'Education, Children & Intellect', house: 5 },
      { id: 6, titleHi: 'प्रतियोगिता एवं सेवा', titleEn: 'Competition & Service', house: 6 },
      { id: 7, titleHi: 'विवाह एवं साझेदारी', titleEn: 'Marriage & Partnerships', house: 7 },
      { id: 8, titleHi: 'शोध, परिवर्तन व स्वास्थ्य', titleEn: 'Transformation & Caution', house: 8 },
      { id: 9, titleHi: 'भाग्य, धर्म व उच्च ज्ञान', titleEn: 'Fortune & Higher Wisdom', house: 9 },
      { id: 10, titleHi: 'करियर, पदोन्नति व कर्म', titleEn: 'Career, Promotion & Status', house: 10 },
      { id: 11, titleHi: 'आय वृद्धि एवं मित्र सहयोग', titleEn: 'Income Gains & Network', house: 11 },
      { id: 12, titleHi: 'विदेश संपर्क एवं व्यय नियंत्रण', titleEn: 'Foreign Ties & Budgeting', house: 12 },
      { id: 13, titleHi: 'मुंथा स्थान प्रभाव', titleEn: 'Muntha House Activation', house: analysis.munthaHouse },
      { id: 14, titleHi: 'वर्षेश ग्रह प्रभाव', titleEn: 'Varshesha (Year Lord) Impact', house: vc.houseOf(analysis.varshaLord) },
      { id: 15, titleHi: 'पुण्य सहम फल', titleEn: 'Punya Saham Blessings', house: all14Sahams[0].house },
      { id: 16, titleHi: 'कर्म व धन सहम योग', titleEn: 'Karma & Dhana Saham Synergy', house: all14Sahams[12].house },
    ];

    const domainForecasts = areaDefs.map((ad) => {
      const sign = ((vc.lagnaSign + ad.house - 2) % 12) + 1;
      const lord = signLordOf(sign);
      const lHouse = vc.houseOf(lord);
      const occ = Object.values(Planet).filter((p) => vc.houseOf(p) === ad.house);
      const isGood = [1, 2, 4, 5, 7, 9, 10, 11].includes(lHouse);
      return {
        titleHi: ad.titleHi,
        titleEn: ad.titleEn,
        textHi: `वर्ष कुंडली के भाव ${ad.house} (${S.sign(sign, 'hi')}) के स्वामी ${S.planet(lord, 'hi')} भाव ${lHouse} में स्थित हैं${
          occ.length ? ` तथा ${occ.map((p) => S.planet(p, 'hi')).join(', ')} इस भाव में हैं` : ''
        }। ${isGood ? 'इस वर्ष सकारात्मक प्रगति व अनुकूल अवसर प्राप्त होंगे।' : 'इस क्षेत्र में धैर्य व योजनाबद्ध प्रयास लाभकारी रहेंगे।'}`,
        textEn: `Annual House ${ad.house} (${S.sign(sign, 'en')}) ruler ${S.planet(lord, 'en')} sits in House ${lHouse}${
          occ.length ? ` with ${occ.map((p) => S.planet(p, 'en')).join(', ')}` : ''
        }. ${isGood ? 'Supports steady upward progress this solar year.' : 'Benefits from careful pacing and mindful decisions.'}`,
      };
    });

    return { analysis, all14Sahams, domainForecasts };
  });
}

/* ===================================================
   11. MASTER REPORT DATA BUILDER
   =================================================== */

export interface ComprehensiveReportData {
  generatedAt: Date;
  lang: Lang;
  y: number;
  m: number;
  d: number;
  birthPanchang: PanchangData;
  avakahada: AvakahadaChakra;
  specialLagnas: SpecialLagnaItem[];
  chalit: ReturnType<typeof bhavaChalitInfo>;
  maitriRows: PlanetMaitriRow[];
  shodaRows: ShodashvargaRow[];
  divisionalCharts: { id: string; div: number; nameHi: string; nameEn: string; calc: (lon: number) => number }[];
  av: AshtakavargaResult;
  shadbala: ShadbalaItem[];
  bhavabala: BhavabalaItem[];
  houses: DetailedHouseAnalysis[];
  planetsDetailed: DetailedPlanetAnalysis[];
  vimshottariDetailed: MahadashaDetailed[];
  activeTriplet: ReturnType<typeof currentDashaTriplet>;
  yoginiList: YoginiPeriod[];
  bcp: BcpAnalysis;
  kpExtended: KpExtendedReport;
  jaiminiExtended: JaiminiExtended;
  chakras: ChakrasData;
  bnnExtended: BnnExtended;
  lalKitab: LalKitabAnalysis;
  varshaphal5Years: ExtendedVarshaphal[];
  numerology: NumerologyAnalysis;
  phaladesh: PhaladeshReport;
  transits: TransitInfo;
}

export function buildComprehensiveReportData(
  chart: ChartData,
  details: BirthDetails,
  dashaList: DashaPeriod[],
  transitsInput: TransitInfo | null,
  lang: Lang
): ComprehensiveReportData {
  const now = new Date();
  const y = details.wallTime?.year ?? details.dateTime.getUTCFullYear();
  const m = details.wallTime?.month ?? details.dateTime.getUTCMonth() + 1;
  const d = details.wallTime?.day ?? details.dateTime.getUTCDate();

  const transits = transitsInput ?? transitAt(now, chart);
  const birthPanchang = computePanchang(new Date(y, m - 1, d), details.place, chart.utc);
  const avakahada = computeAvakahada(chart);
  const specialLagnas = computeSpecialLagnas(chart, details.place);
  const chalit = bhavaChalitInfo(chart);
  const maitriRows = computeMaitriAndAspects(chart);
  const shodaRows = computeShodashvargaTable(chart);
  const av = computeAshtakavarga(chart);
  const { shadbala, bhavabala } = computeShadbalaAndBhavabala(chart);
  const houses = computeTwelveHouseAnalysis(chart, av, bhavabala);
  const planetsDetailed = computeNinePlanetAnalysis(chart, shadbala);
  const vimshottariDetailed = computeVimshottariDetailed(chart, dashaList, now);
  const activeTriplet = currentDashaTriplet(dashaList, now);
  const yoginiList = yoginiDasha(chart.planets.moon.lon, chart.utc, 3);
  const bcp = computeBcp(chart, chart.utc, now);
  const kpExtended = computeKpExtended(chart, details, dashaList, now);
  const jaiminiExtended = computeJaiminiExtended(chart, now);
  const chakras = computeSarvatobhadraAndKota(chart, transits);
  const bnnExtended = computeBnnExtended(chart);
  const lalKitab = computeLalKitab(chart);
  const varshaphal5Years = computeFiveYearVarshaphal(
    chart,
    details,
    Math.max(y, now.getFullYear())
  );
  const numerology = computeNumerology(details.name, y, m, d, now.getFullYear());
  const phaladesh = generatePhaladeshReport(chart, dashaList, now, details);

  // Add extra classical yogas if not already present so Yogas page is always rich
  const extraYogas: YogaItem[] = [...phaladesh.yogas];
  const moonH = chart.houseOf(Planet.moon);
  const hasAdjacentToMoon = Object.values(Planet).some((p) => {
    if (p === Planet.moon || p === Planet.sun || p === Planet.rahu || p === Planet.ketu) return false;
    const h = chart.houseOf(p);
    return h === ((moonH % 12) + 1) || h === (((moonH - 2 + 12) % 12) + 1);
  });
  if (!hasAdjacentToMoon) {
    extraYogas.push({
      nameHi: 'केमद्रुम योग (भंग विचार सहित)',
      nameEn: 'Kemadruma Yoga (With Cancellation Check)',
      category: 'special',
      shloka: 'शशिनः द्वितीयद्वादशयोः ग्रहाभावे केमद्रुमः । केन्द्रे शुभग्रहे भङ्गः ॥',
      descHi: 'चंद्रमा से द्वितीय व द्वादश भाव में शुभ ग्रह न होने पर व्यक्ति आत्मनिर्भर और स्वाध्यायशील बनता है; केंद्र में ग्रह होने पर इसका भंग हो जाता है।',
      descEn: 'Absence of planets flanking Moon fosters fierce self-reliance; planets in Kendra from Lagna/Moon mitigate loneliness.',
    });
  }
  const jupHouse = chart.houseOf(Planet.jupiter);
  const venHouse = chart.houseOf(Planet.venus);
  const merHouse = chart.houseOf(Planet.mercury);
  if ([6, 7, 8].includes(((jupHouse - moonH + 12) % 12) + 1) || [6, 7, 8].includes(((venHouse - moonH + 12) % 12) + 1)) {
    extraYogas.push({
      nameHi: 'अधि योग (चांद्र अधि योग)',
      nameEn: 'Chandra Adhi Yoga',
      category: 'rajyoga',
      shloka: 'चन्द्रात् षष्ठसप्तमाष्टमगेषु सौम्येषु अधियोगः ॥',
      descHi: `चंद्रमा से 6, 7 या 8वें भाव में नैसर्गिक शुभ ग्रह होने से जातक विश्वसनीय, नेतृत्वकुशल और दीर्घकालिक समृद्धि प्राप्त करता है।`,
      descEn: `Natural benefics occupying 6th, 7th, or 8th from Moon confer leadership, trustworthiness, and steady affluence.`,
    });
  }
  if (merHouse === venHouse) {
    extraYogas.push({
      nameHi: 'लक्ष्मी-नारायण योग (बुध-शुक्र युति)',
      nameEn: 'Lakshmi-Narayana Yoga (Mercury-Venus)',
      category: 'dhana',
      shloka: 'बुधभृगुयोगे नरो विद्वान् कलावान् धनसम्पन्नः ॥',
      descHi: `बुध और शुक्र की भाव ${merHouse} में युति मधुर वाणी, कलात्मक प्रतिभा, व्यवसाय कुशलता और धन वृद्धि प्रदान करती है।`,
      descEn: `Conjunction of Mercury and Venus in House ${merHouse} blesses eloquence, artistic refinement, and commercial prosperity.`,
    });
  }

  return {
    generatedAt: now,
    lang,
    y,
    m,
    d,
    birthPanchang,
    avakahada,
    specialLagnas,
    chalit,
    maitriRows,
    shodaRows,
    divisionalCharts: kDivisionalCharts.map((dc) => ({
      id: dc.id,
      div: dc.parts,
      nameHi: dc.nameHi,
      nameEn: dc.nameEn,
      calc: dc.calc,
    })),
    av,
    shadbala,
    bhavabala,
    houses,
    planetsDetailed,
    vimshottariDetailed,
    activeTriplet,
    yoginiList,
    bcp,
    kpExtended,
    jaiminiExtended,
    chakras,
    bnnExtended,
    lalKitab,
    varshaphal5Years,
    numerology,
    phaladesh: { ...phaladesh, yogas: extraYogas },
    transits,
  };
}
