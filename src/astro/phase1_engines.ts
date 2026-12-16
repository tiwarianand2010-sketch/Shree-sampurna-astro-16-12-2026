import {
  AyanamsaType,
  BirthDetails,
  ChartData,
  Dignity,
  NodeType,
  Place,
  Planet,
} from './models';
import { atan2D, cosD, julianDay, norm360, sinD, tanD } from './astro_math';
import { Ephemeris, AYANAMSA_META } from './ephemeris';
import { computePanchang, PanchangData } from './panchang';
import { transitAt, TransitInfo } from './transit';
import { kDashaOrder, kDashaYears } from './dasha';
import { KpChain, KpCuspRow, KpHouseSignificators, KpPlanetRow, kpChain } from './kp_bnn_jaimini';
import { nakshatraLordOf, S, signLordOf } from './strings';
import { utcOffsetHours } from './timezone';

/* ===================================================
   1. TARABAL & CHANDRABAL ENGINE
   =================================================== */

export interface TarabalChandrabalResult {
  date: Date;
  natalMoonSign: number;
  natalMoonNak: number;
  transitMoonSign: number;
  transitMoonNak: number;
  transitMoonPada: number;
  taraNumber: number; // 1..9
  taraNameHi: string;
  taraNameEn: string;
  taraAuspicious: boolean;
  taraDescHi: string;
  taraDescEn: string;
  chandraHouse: number; // 1..12 from Natal Moon
  chandraStatus: 'shubh' | 'madhyam' | 'savdhani';
  chandraLabelHi: string;
  chandraLabelEn: string;
  chandraDescHi: string;
  chandraDescEn: string;
  overallScore: number; // 0..100
  overallStatusHi: string;
  overallStatusEn: string;
  remedyHi: string;
  remedyEn: string;
}

export const TARA_CYCLE_INFO: {
  num: number;
  nameHi: string;
  nameEn: string;
  good: boolean;
  descHi: string;
  descEn: string;
}[] = [
  {
    num: 1,
    nameHi: 'जन्म तारा',
    nameEn: 'Janma Tara',
    good: false,
    descHi: 'शारीरिक ऊर्जा व मन संवेदनशील — नए बड़े जोखिम से बचें, नियमित कार्य शुभ।',
    descEn: 'Sensitive physical/mental energy — stick to routine tasks and avoid high-risk moves.',
  },
  {
    num: 2,
    nameHi: 'संपत तारा',
    nameEn: 'Sampat Tara',
    good: true,
    descHi: 'धन, व्यापार, निवेश एवं समृद्धि के लिए अत्यंत शुभ ताराबल।',
    descEn: 'Highly auspicious for wealth, commerce, new purchases, and financial progress.',
  },
  {
    num: 3,
    nameHi: 'विपत तारा',
    nameEn: 'Vipat Tara',
    good: false,
    descHi: 'यात्रा या विवाद में अवरोध संभव — महत्वपूर्ण निर्णय टालना श्रेष्ठ है।',
    descEn: 'Possible friction or delays — postpone crucial commitments and drive mindfully.',
  },
  {
    num: 4,
    nameHi: 'क्षेम तारा',
    nameEn: 'Kshema Tara',
    good: true,
    descHi: 'सुख, स्वास्थ्य, पारिवारिक शांति व शुभ कार्य आरंभ करने हेतु श्रेष्ठ दिन।',
    descEn: 'Auspicious for wellbeing, home harmony, healing, and initiating long-term plans.',
  },
  {
    num: 5,
    nameHi: 'प्रत्यरि तारा',
    nameEn: 'Pratyari Tara',
    good: false,
    descHi: 'विरोध या कार्य-अड़चन की संभावना — वाणी व अहंकार पर संयम रखें।',
    descEn: 'Potential opposition or obstacles — avoid arguments and verify details twice.',
  },
  {
    num: 6,
    nameHi: 'साधक तारा',
    nameEn: 'Sadhaka Tara',
    good: true,
    descHi: 'कार्य-सिद्धि, सफलता, परीक्षा व शुभ अनुष्ठान के लिए श्रेष्ठ तारा।',
    descEn: 'Brings accomplishment, focused execution, and success in endeavors.',
  },
  {
    num: 7,
    nameHi: 'नैधन (वध) तारा',
    nameEn: 'Naidhana Tara',
    good: false,
    descHi: 'अत्यंत सावधानी का दिन — शुभ मुहूर्त व बड़े अनुबंध आज न करें।',
    descEn: 'Exercise maximum caution — avoid major launches, travel risks, or heavy contracts.',
  },
  {
    num: 8,
    nameHi: 'मित्र तारा',
    nameEn: 'Mitra Tara',
    good: true,
    descHi: 'मित्रों, सहकर्मियों व साझेदारों से सहयोग एवं प्रगति प्राप्त होगी।',
    descEn: 'Favorable support from friends, peers, networking, and partnerships.',
  },
  {
    num: 9,
    nameHi: 'परममित्र तारा',
    nameEn: 'Param Mitra Tara',
    good: true,
    descHi: 'सर्वोत्तम ताराबल — समस्त शुभ कार्य, यात्रा व संकल्प पूर्णतः फलदायी हैं।',
    descEn: 'Supreme Tara strength — highly favorable for all auspicious undertakings.',
  },
];

export function computeTarabalAndChandrabal(
  natalChart: ChartData,
  date: Date,
  place: Place
): TarabalChandrabalResult {
  const ay = natalChart.ayanamsaId ?? 'lahiri';
  const nd = natalChart.nodeType ?? 'mean';
  const off = utcOffsetHours(place, new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12)));
  const evalUtc = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12) - off * 3600 * 1000
  );
  const trPos = Ephemeris.sidereal(evalUtc, ay, nd);
  const trMoon = trPos[Planet.moon];

  const natalMoonSign = natalChart.planets[Planet.moon].sign;
  const natalMoonNak = natalChart.planets[Planet.moon].nakshatra;

  const distNak = ((trMoon.nakshatra - natalMoonNak + 27) % 27) + 1;
  const taraNumber = ((distNak - 1) % 9) + 1;
  const taraMeta = TARA_CYCLE_INFO[taraNumber - 1];

  const chandraHouse = (((trMoon.sign - natalMoonSign) % 12 + 12) % 12) + 1;
  const shubhChandraHouses = [1, 3, 6, 7, 10, 11];
  const badChandraHouses = [4, 8, 12];

  const chandraStatus: TarabalChandrabalResult['chandraStatus'] = shubhChandraHouses.includes(chandraHouse)
    ? 'shubh'
    : badChandraHouses.includes(chandraHouse)
    ? 'savdhani'
    : 'madhyam';

  const chandraLabelHi =
    chandraHouse === 8
      ? 'चंद्राष्टम (8वां चंद्र — अति सावधानी)'
      : chandraStatus === 'shubh'
      ? `शुभ चंद्रबल (${chandraHouse}वां भाव)`
      : chandraStatus === 'savdhani'
      ? `अशुभ चंद्रबल (${chandraHouse}वां भाव)`
      : `मध्यम चंद्रबल (${chandraHouse}वां भाव)`;

  const chandraLabelEn =
    chandraHouse === 8
      ? 'Chandrashtama (8th Moon — Caution)'
      : chandraStatus === 'shubh'
      ? `Favorable Chandrabal (House ${chandraHouse})`
      : chandraStatus === 'savdhani'
      ? `Weak Chandrabal (House ${chandraHouse})`
      : `Moderate Chandrabal (House ${chandraHouse})`;

  const chandraDescHi =
    chandraHouse === 8
      ? 'जन्म राशि से अष्टम चंद्रमा मानसिक थकान व निर्णयों में भ्रम दे सकता है — महत्वपूर्ण कार्य टालें।'
      : chandraStatus === 'shubh'
      ? `जन्म चंद्र से ${chandraHouse}वां चंद्रमा मन की प्रसन्नता, स्पष्ट निर्णय व कार्य-लाभ प्रदान करता है।`
      : chandraStatus === 'savdhani'
      ? `जन्म चंद्र से ${chandraHouse}वां गोचर चंद्र व्यय या अस्थिरता दे सकता है; धैर्यपूर्वक दिन व्यतीत करें।`
      : `जन्म चंद्र से ${chandraHouse}वां गोचर चंद्र सामान्य व संतुलित फल देता है।`;

  const chandraDescEn =
    chandraHouse === 8
      ? 'Moon transiting 8th from Natal Moon can cause emotional strain or haste — delay major decisions.'
      : chandraStatus === 'shubh'
      ? `Moon in House ${chandraHouse} from Natal Moon brings mental clarity, confidence, and smooth flow.`
      : chandraStatus === 'savdhani'
      ? `Moon in House ${chandraHouse} from Natal Moon warns against impulsive expenses or stress.`
      : `Moon in House ${chandraHouse} from Natal Moon offers steady, moderate support.`;

  const taraPts = taraMeta.good ? 52 : taraNumber === 1 ? 26 : 14;
  const chandraPts = chandraStatus === 'shubh' ? 48 : chandraStatus === 'madhyam' ? 30 : 12;
  const overallScore = Math.min(100, Math.max(15, taraPts + chandraPts));

  const overallStatusHi =
    overallScore >= 75
      ? 'अत्यंत शुभ एवं सिद्धिदायक दिन'
      : overallScore >= 50
      ? 'संतुलित व सामान्य शुभ दिन'
      : 'सावधानी एवं संयम रखने योग्य दिन';
  const overallStatusEn =
    overallScore >= 75
      ? 'Highly Auspicious & Productive Day'
      : overallScore >= 50
      ? 'Balanced & Moderately Favorable Day'
      : 'Caution & Mindfulness Advised Today';

  const remedyHi =
    overallScore < 50
      ? 'प्रातः शिवलिंग पर जल व कच्चा दूध अर्पित करें, "ॐ सोमाय नमः" का 11 बार जप करें तथा गुड़/श्वेत अन्न का दान करें।'
      : 'शुभ तारा व चंद्रबल का पूर्ण लाभ लेने हेतु प्रातः गणेश स्मरण कर सकारात्मक संकल्प के साथ दिन आरंभ करें।';
  const remedyEn =
    overallScore < 50
      ? 'Offer water/milk to Lord Shiva, chant "Om Somaya Namah" 11 times, and avoid hurried decisions.'
      : 'Begin key work in Shukla/Abhijit or favorable Hora to maximize today’s auspicious lunar energy.';

  return {
    date,
    natalMoonSign,
    natalMoonNak,
    transitMoonSign: trMoon.sign,
    transitMoonNak: trMoon.nakshatra,
    transitMoonPada: trMoon.pada,
    taraNumber,
    taraNameHi: taraMeta.nameHi,
    taraNameEn: taraMeta.nameEn,
    taraAuspicious: taraMeta.good,
    taraDescHi: taraMeta.descHi,
    taraDescEn: taraMeta.descEn,
    chandraHouse,
    chandraStatus,
    chandraLabelHi,
    chandraLabelEn,
    chandraDescHi,
    chandraDescEn,
    overallScore,
    overallStatusHi,
    overallStatusEn,
    remedyHi,
    remedyEn,
  };
}

/* ===================================================
   2. OFFLINE DAILY & WEEKLY TRANSIT HOROSCOPE
   =================================================== */

export interface OfflineDayForecast {
  dateIso: string;
  dateLabelHi: string;
  dateLabelEn: string;
  varaHi: string;
  varaEn: string;
  moonSign: number;
  moonNak: number;
  chandraHouse: number;
  taraNameHi: string;
  taraNameEn: string;
  score: number;
  headlineHi: string;
  headlineEn: string;
  insightHi: string;
  insightEn: string;
  careerHi: string;
  careerEn: string;
  familyHi: string;
  familyEn: string;
  healthHi: string;
  healthEn: string;
  luckyColorHi: string;
  luckyColorEn: string;
  luckyNumber: string;
  remedyHi: string;
  remedyEn: string;
}

const VARA_DAY_LORDS: Planet[] = [
  Planet.sun,
  Planet.moon,
  Planet.mars,
  Planet.mercury,
  Planet.jupiter,
  Planet.venus,
  Planet.saturn,
];

const PLANET_COLORS: Record<Planet, { hi: string; en: string; num: string }> = {
  [Planet.sun]: { hi: 'केसरिया / सुनहरा', en: 'Saffron / Gold', num: '1' },
  [Planet.moon]: { hi: 'श्वेत / मोतिया', en: 'Pearl White', num: '2' },
  [Planet.mars]: { hi: 'सिंदूरी / लाल', en: 'Coral Red', num: '9' },
  [Planet.mercury]: { hi: 'हरा / पन्ना', en: 'Emerald Green', num: '5' },
  [Planet.jupiter]: { hi: 'पीला / हल्दी', en: 'Turmeric Yellow', num: '3' },
  [Planet.venus]: { hi: 'हल्का गुलाबी / क्रीम', en: 'Pastel Pink / Cream', num: '6' },
  [Planet.saturn]: { hi: 'गहरा नीला / स्लेटी', en: 'Navy Blue', num: '8' },
  [Planet.rahu]: { hi: 'धुएँ जैसा नीला', en: 'Smoky Blue', num: '4' },
  [Planet.ketu]: { hi: 'गेरुआ / भूरा', en: 'Earthy Ochre', num: '7' },
};

export function computeOfflineDailyWeeklyHoroscope(
  chart: ChartData,
  startDate: Date,
  place: Place
): OfflineDayForecast[] {
  const results: OfflineDayForecast[] = [];
  const off = utcOffsetHours(place, startDate);

  for (let i = 0; i < 7; i++) {
    const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
    const utcNoon = new Date(
      Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) - off * 3600 * 1000
    );
    const transit: TransitInfo = transitAt(utcNoon, chart);
    const tc = computeTarabalAndChandrabal(chart, d, place);
    const varaIdx = d.getDay();
    const dayLord = VARA_DAY_LORDS[varaIdx];
    const colorInfo = PLANET_COLORS[dayLord];

    const favorableGochar = transit.details.filter((td) => td.isFavorable).map((td) => td.planet);
    const jupHouse = transit.details.find((td) => td.planet === Planet.jupiter)?.fromLagna ?? 1;
    const sunHouse = transit.details.find((td) => td.planet === Planet.sun)?.fromLagna ?? 1;

    const dateIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const dateLabelHi = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    const dateLabelEn = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    const headlineHi =
      tc.overallScore >= 75
        ? `${S.sign(tc.transitMoonSign, 'hi')} चंद्रमा व ${tc.taraNameHi} से शुभ भाग्योदय`
        : tc.overallScore >= 50
        ? `${S.vara(varaIdx, 'hi')}: धैर्य व योजना से प्रगति का दिन`
        : `${tc.taraNameHi} व ${tc.chandraLabelHi.split('(')[0].trim()} — संयमित कदम बढ़ाएं`;

    const headlineEn =
      tc.overallScore >= 75
        ? `Auspicious Transit: ${S.sign(tc.transitMoonSign, 'en')} Moon & ${tc.taraNameEn}`
        : tc.overallScore >= 50
        ? `${S.vara(varaIdx, 'en')}: Steady Progress Through Focus`
        : `${tc.taraNameEn} — Mindful Pacing & Caution Advised`;

    const favNamesHi =
      favorableGochar.length > 0
        ? favorableGochar.map((p) => S.planet(p, 'hi')).join(', ')
        : S.planet(dayLord, 'hi');
    const favNamesEn =
      favorableGochar.length > 0
        ? favorableGochar.map((p) => S.planet(p, 'en')).join(', ')
        : S.planet(dayLord, 'en');

    const insightHi = `आज चंद्रमा आपके जन्म चंद्र से ${tc.chandraHouse}वें भाव (${S.sign(
      tc.transitMoonSign,
      'hi'
    )}, ${S.nakshatra(tc.transitMoonNak, 'hi')}) में संचार कर रहे हैं। ${tc.taraDescHi} ${
      favorableGochar.length > 0
        ? `गोचर में ${favNamesHi} अनुकूल होकर आपके प्रयासों को बल दे रहे हैं।`
        : 'नियमित कार्य-अनुशासन आज श्रेष्ठ परिणाम देगा।'
    }`;

    const insightEn = `Today the Moon transits House ${tc.chandraHouse} from your natal Moon (${S.sign(
      tc.transitMoonSign,
      'en'
    )}, ${S.nakshatra(tc.transitMoonNak, 'en')}). ${tc.taraDescEn} Favorable transit support from ${favNamesEn} strengthens practical progress.`;

    const careerHi =
      [1, 3, 6, 10, 11].includes(tc.chandraHouse) || [1, 2, 10, 11].includes(sunHouse)
        ? `कार्यक्षेत्र में निर्णय स्पष्ट रहेंगे। गुरु (लग्न से ${jupHouse}वां भाव) की स्थिति से नई जिम्मेदारी या आर्थिक लाभ के अवसर बनेंगे।`
        : 'करियर में रूटीन कार्यों को प्राथमिकता दें; कागजी लिखा-पढ़ी और बड़े वित्तीय लेन-देन सोच-समझकर करें।';
    const careerEn =
      [1, 3, 6, 10, 11].includes(tc.chandraHouse) || [1, 2, 10, 11].includes(sunHouse)
        ? `Clarity at work brings recognition. Jupiter in House ${jupHouse} from Lagna favors strategic planning and financial gains.`
        : 'Focus on clearing pending tasks and double-checking financial agreements rather than taking sudden risks.';

    const familyHi =
      [1, 2, 4, 5, 7, 11].includes(tc.chandraHouse)
        ? 'परिवार व जीवनसाथी के साथ मधुर संवाद रहेगा; किसी शुभ आयोजन या पारिवारिक चर्चा में सहमति बनेगी।'
        : 'परिवार में शांति बनाए रखने हेतु सुनने का धैर्य रखें और छोटे मतभेदों को तूल न दें।';
    const familyEn =
      [1, 2, 4, 5, 7, 11].includes(tc.chandraHouse)
        ? 'Warmth and mutual understanding prevail in domestic and romantic conversations today.'
        : 'Respond patiently in close relationships and avoid hasty reactions to minor misunderstandings.';

    const healthHi =
      tc.chandraStatus === 'savdhani'
        ? 'नींद पूरी लें, हल्का सात्विक भोजन करें तथा मानसिक तनाव से बचने हेतु प्राणायाम करें।'
        : 'शारीरिक ऊर्जा संतुलित रहेगी; प्रातः टहलना व पर्याप्त जल सेवन स्फूर्ति बनाए रखेगा।';
    const healthEn =
      tc.chandraStatus === 'savdhani'
        ? 'Prioritize restful sleep, light meals, and calming breathing exercises today.'
        : 'Vitality remains balanced; morning sunlight and hydration support steady energy.';

    const remedyHi = `${S.vara(varaIdx, 'hi')} के स्वामी ${S.planet(dayLord, 'hi')} की कृपा हेतु "${
      dayLord === Planet.sun
        ? 'ॐ घृणि सूर्याय नमः'
        : dayLord === Planet.moon
        ? 'ॐ सोमाय नमः'
        : dayLord === Planet.mars
        ? 'ॐ भौमाय नमः'
        : dayLord === Planet.mercury
        ? 'ॐ बुधाय नमः'
        : dayLord === Planet.jupiter
        ? 'ॐ बृहस्पतये नमः'
        : dayLord === Planet.venus
        ? 'ॐ शुक्राय नमः'
        : 'ॐ शनैश्चराय नमः'
    }" का 11 बार जप करें।`;

    const remedyEn = `Honor ${S.vara(varaIdx, 'en')} ruler ${S.planet(
      dayLord,
      'en'
    )} with 11 mindful mantra repetitions and gratitude.`;

    results.push({
      dateIso,
      dateLabelHi,
      dateLabelEn,
      varaHi: S.vara(varaIdx, 'hi'),
      varaEn: S.vara(varaIdx, 'en'),
      moonSign: tc.transitMoonSign,
      moonNak: tc.transitMoonNak,
      chandraHouse: tc.chandraHouse,
      taraNameHi: tc.taraNameHi,
      taraNameEn: tc.taraNameEn,
      score: tc.overallScore,
      headlineHi,
      headlineEn,
      insightHi,
      insightEn,
      careerHi,
      careerEn,
      familyHi,
      familyEn,
      healthHi,
      healthEn,
      luckyColorHi: colorInfo.hi,
      luckyColorEn: colorInfo.en,
      luckyNumber: colorInfo.num,
      remedyHi,
      remedyEn,
    });
  }

  return results;
}

/* ===================================================
   3. SHUBH MUHURAT FINDER & VRAT-TYOHAR CALENDAR
   =================================================== */

export type MuhuratCategory = 'vivah' | 'griha' | 'vehicle_land' | 'namkaran';

export interface MonthlyMuhuratDay {
  date: Date;
  dateIso: string;
  dayOfMonth: number;
  panchang: PanchangData;
  categories: MuhuratCategory[];
  muhuratQualityHi: string;
  muhuratQualityEn: string;
  bestWindowHi: string;
  bestWindowEn: string;
  vrats: { titleHi: string; titleEn: string; kind: 'ekadashi' | 'pradosh' | 'festival' | 'lunar' }[];
}

export interface MonthlyCalendarSummary {
  year: number;
  month: number; // 1..12
  days: MonthlyMuhuratDay[];
  kharmasNoteHi: string | null;
  kharmasNoteEn: string | null;
}

const RIKTA_TITHIS = [4, 9, 14, 19, 24, 29];
const HARSH_YOGAS = [0, 5, 8, 9, 12, 14, 16, 18, 26]; // Vishkambha, Atiganda, Shoola, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti

const VIVAH_NAK = [3, 4, 9, 11, 12, 14, 16, 18, 20, 25, 26];
const GRIHA_NAK = [3, 4, 11, 13, 16, 20, 22, 25, 26];
const VEHICLE_LAND_NAK = [0, 3, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26];
const NAMKARAN_NAK = [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26];

function fmtHHMM(d: Date): string {
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

export function computeMonthlyMuhuratAndVrat(
  year: number,
  month1to12: number,
  place: Place,
  ayanamsaType: AyanamsaType = 'lahiri'
): MonthlyCalendarSummary {
  const daysCount = new Date(year, month1to12, 0).getDate();
  const days: MonthlyMuhuratDay[] = [];

  // Previous day for Sankranti / Tithi transition checks
  let prevP = computePanchang(new Date(year, month1to12 - 1, 0), place, undefined, ayanamsaType);
  let kharmasDays = 0;

  const seenFestKeys = new Set<string>();

  for (let day = 1; day <= daysCount; day++) {
    const dt = new Date(year, month1to12 - 1, day);
    const p = computePanchang(dt, place, undefined, ayanamsaType);

    if (p.sunSign === 9 || p.sunSign === 12) kharmasDays++;

    const isBadTithi =
      RIKTA_TITHIS.includes(p.tithi) || p.tithi === 30 || p.tithi === 8 || p.tithi === 23;
    const isBadYoga = HARSH_YOGAS.includes(p.yoga);
    const isGoodVara = [1, 3, 4, 5].includes(p.vara); // Mon, Wed, Thu, Fri
    const isMediumVara = p.vara === 0 || p.vara === 6;

    const categories: MuhuratCategory[] = [];

    if (!isBadTithi && !isBadYoga) {
      // Vivah (note: classically paused in Kharmas Sun in Sagittarius/Pisces & Chaturmas Ashadha-Kartika)
      const inKharmas = p.sunSign === 9 || p.sunSign === 12;
      if (
        !inKharmas &&
        VIVAH_NAK.includes(p.nakshatra) &&
        [2, 3, 5, 7, 10, 11, 12, 13, 17, 20, 22, 25, 27].includes(p.tithi) &&
        (isGoodVara || p.vara === 0)
      ) {
        categories.push('vivah');
      }

      // Griha Pravesh
      if (
        GRIHA_NAK.includes(p.nakshatra) &&
        [2, 3, 5, 7, 10, 11, 12, 13, 17, 20, 25].includes(p.tithi) &&
        (isGoodVara || p.vara === 6)
      ) {
        categories.push('griha');
      }

      // Vehicle / Land Purchase
      if (
        VEHICLE_LAND_NAK.includes(p.nakshatra) &&
        [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 17, 20, 21, 25, 27].includes(p.tithi) &&
        (isGoodVara || isMediumVara)
      ) {
        categories.push('vehicle_land');
      }

      // Namkaran
      if (
        NAMKARAN_NAK.includes(p.nakshatra) &&
        p.tithi !== 30 &&
        !RIKTA_TITHIS.includes(p.tithi) &&
        (isGoodVara || p.vara === 0)
      ) {
        categories.push('namkaran');
      }
    }

    // Vrats & Festivals
    const vrats: MonthlyMuhuratDay['vrats'] = [];
    if (p.tithi === 11 || p.tithi === 26) {
      const k = `ek-${p.tithi}`;
      if (!seenFestKeys.has(`${k}-${Math.floor(day / 7)}`)) {
        seenFestKeys.add(`${k}-${Math.floor(day / 7)}`);
        vrats.push({
          titleHi: p.tithi === 11 ? 'शुक्ल पक्ष एकादशी व्रत' : 'कृष्ण पक्ष एकादशी व्रत',
          titleEn: p.tithi === 11 ? 'Shukla Ekadashi Vrat' : 'Krishna Ekadashi Vrat',
          kind: 'ekadashi',
        });
      }
    }
    if (p.tithi === 13 || p.tithi === 28) {
      vrats.push({
        titleHi: p.tithi === 13 ? 'शुक्ल प्रदोष व्रत' : 'कृष्ण प्रदोष व्रत',
        titleEn: p.tithi === 13 ? 'Shukla Pradosh Vrat' : 'Krishna Pradosh Vrat',
        kind: 'pradosh',
      });
    }
    if (p.tithi === 15) {
      vrats.push({
        titleHi: 'पूर्णिमा / सत्यनारायण व्रत',
        titleEn: 'Purnima / Satyanarayan Vrat',
        kind: 'lunar',
      });
    }
    if (p.tithi === 30) {
      vrats.push({
        titleHi: 'अमावस्या / पितृ तर्पण',
        titleEn: 'Amavasya / Pitru Tarpan',
        kind: 'lunar',
      });
    }
    if (p.tithi === 4) {
      vrats.push({
        titleHi: 'विनायकी चतुर्थी व्रत',
        titleEn: 'Vinayaki Chaturthi Vrat',
        kind: 'lunar',
      });
    }
    if (p.tithi === 19) {
      vrats.push({
        titleHi: 'संकष्टी गणेश चतुर्थी',
        titleEn: 'Sankashti Ganesh Chaturthi',
        kind: 'lunar',
      });
    }
    if (p.tithi === 29) {
      vrats.push({
        titleHi: 'मासिक शिवरात्रि व्रत',
        titleEn: 'Masik Shivaratri Vrat',
        kind: 'lunar',
      });
    }
    if (p.sunSign !== prevP.sunSign) {
      vrats.push({
        titleHi: `${S.sign(p.sunSign, 'hi')} संक्रांति`,
        titleEn: `${S.sign(p.sunSign, 'en')} Sankranti`,
        kind: p.sunSign === 10 ? 'festival' : 'lunar',
      });
      if (p.sunSign === 10) {
        vrats.push({
          titleHi: 'मकर संक्रांति / उत्तरायण पर्व',
          titleEn: 'Makar Sankranti Festival',
          kind: 'festival',
        });
      }
    }

    // Major Vedic Month + Tithi Festivals (with Chaitra=0 .. Phalguna=11)
    const festPairs: {
      vm: number;
      t: number;
      hi: string;
      en: string;
    }[] = [
      { vm: 0, t: 1, hi: 'चैत्र नवरात्रि आरंभ / गुड़ी पड़वा', en: 'Chaitra Navratri Begins / Gudi Padwa' },
      { vm: 0, t: 9, hi: 'श्री राम नवमी महोत्सव', en: 'Shri Ram Navami' },
      { vm: 0, t: 15, hi: 'हनुमान जन्मोत्सव', en: 'Hanuman Jayanti' },
      { vm: 1, t: 3, hi: 'अक्षय तृतीया / परशुराम जयंती', en: 'Akshaya Tritiya' },
      { vm: 1, t: 14, hi: 'नृसिंह जयंती', en: 'Narasimha Jayanti' },
      { vm: 2, t: 10, hi: 'गंगा दशहरा', en: 'Ganga Dussehra' },
      { vm: 2, t: 11, hi: 'निर्जला एकादशी', en: 'Nirjala Ekadashi' },
      { vm: 3, t: 11, hi: 'देवशयनी एकादशी', en: 'Devshayani Ekadashi' },
      { vm: 3, t: 15, hi: 'गुरु पूर्णिमा / व्यास पूजा', en: 'Guru Purnima' },
      { vm: 4, t: 5, hi: 'नाग पंचमी', en: 'Nag Panchami' },
      { vm: 4, t: 15, hi: 'रक्षाबंधन पर्व', en: 'Raksha Bandhan' },
      { vm: 4, t: 23, hi: 'श्री कृष्ण जन्माष्टमी', en: 'Shri Krishna Janmashtami' },
      { vm: 5, t: 4, hi: 'गणेश चतुर्थी स्थापना', en: 'Ganesh Chaturthi' },
      { vm: 5, t: 14, hi: 'अनंत चतुर्दशी', en: 'Anant Chaturdashi' },
      { vm: 6, t: 1, hi: 'शारदीय नवरात्रि आरंभ', en: 'Sharad Navratri Begins' },
      { vm: 6, t: 8, hi: 'दुर्गा महाष्टमी', en: 'Durga Maha Ashtami' },
      { vm: 6, t: 10, hi: 'विजयादशमी (दशहरा)', en: 'Vijayadashami (Dussehra)' },
      { vm: 6, t: 15, hi: 'शरद पूर्णिमा (कोजागरी)', en: 'Sharad Purnima' },
      { vm: 6, t: 19, hi: 'करवा चौथ व्रत', en: 'Karwa Chauth' },
      { vm: 7, t: 28, hi: 'धनतेरस (धन्वंतरि जयंती)', en: 'Dhanteras' },
      { vm: 7, t: 30, hi: 'दीपावली महापर्व / लक्ष्मी पूजा', en: 'Diwali / Lakshmi Puja' },
      { vm: 7, t: 1, hi: 'गोवर्धन पूजा / अन्नकूट', en: 'Govardhan Puja' },
      { vm: 7, t: 2, hi: 'भाई दूज (यम द्वितीया)', en: 'Bhai Dooj' },
      { vm: 7, t: 6, hi: 'छठ महापर्व (सूर्य षष्ठी)', en: 'Chhath Puja' },
      { vm: 7, t: 11, hi: 'देवउठनी (प्रबोधिनी) एकादशी', en: 'Devuthani Ekadashi' },
      { vm: 9, t: 11, hi: 'पुत्रदा एकादशी', en: 'Putrada Ekadashi' },
      { vm: 10, t: 5, hi: 'बसंत पंचमी / सरस्वती पूजा', en: 'Basant Panchami' },
      { vm: 10, t: 29, hi: 'महाशिवरात्रि महापर्व', en: 'Maha Shivaratri' },
      { vm: 11, t: 15, hi: 'होलिका दहन / पूर्णिमा', en: 'Holika Dahan' },
      { vm: 11, t: 16, hi: 'होली (धुलेंडी) रंगोत्सव', en: 'Holi Festival' },
    ];

    for (const fp of festPairs) {
      if (p.vedicMonthIndex === fp.vm && p.tithi === fp.t && !seenFestKeys.has(fp.en)) {
        seenFestKeys.add(fp.en);
        vrats.push({ titleHi: fp.hi, titleEn: fp.en, kind: 'festival' });
      }
    }

    const bestChog = p.choghadiya.find((c) => !c.night && [2, 3, 5].includes(c.key));
    const bestWindowHi =
      p.vara !== 3
        ? `अभिजीत: ${fmtHHMM(p.abhijitStart)}–${fmtHHMM(p.abhijitEnd)}`
        : bestChog
        ? `शुभ चौघड़िया: ${fmtHHMM(bestChog.start)}–${fmtHHMM(bestChog.end)}`
        : `प्रातः ${fmtHHMM(p.sunrise)} के उपरांत`;
    const bestWindowEn =
      p.vara !== 3
        ? `Abhijit: ${fmtHHMM(p.abhijitStart)}–${fmtHHMM(p.abhijitEnd)}`
        : bestChog
        ? `Shubh Choghadiya: ${fmtHHMM(bestChog.start)}–${fmtHHMM(bestChog.end)}`
        : `Morning after ${fmtHHMM(p.sunrise)}`;

    const muhuratQualityHi =
      categories.length >= 3
        ? 'सर्वार्थ सिद्धि तुल्य अति शुभ दिन'
        : categories.length > 0
        ? 'शुभ मुहूर्त योग्य दिन'
        : 'दैनिक पूजा व सामान्य कार्य';
    const muhuratQualityEn =
      categories.length >= 3
        ? 'Highly Auspicious Multi-Purpose Day'
        : categories.length > 0
        ? 'Auspicious Muhurat Day'
        : 'Routine Day';

    const dateIso = `${year}-${String(month1to12).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    days.push({
      date: dt,
      dateIso,
      dayOfMonth: day,
      panchang: p,
      categories,
      muhuratQualityHi,
      muhuratQualityEn,
      bestWindowHi,
      bestWindowEn,
      vrats,
    });

    prevP = p;
  }

  const hasKharmas = kharmasDays >= Math.floor(daysCount / 2);
  return {
    year,
    month: month1to12,
    days,
    kharmasNoteHi: hasKharmas
      ? 'इस माह के अधिकांश दिनों में सूर्य धनु या मीन राशि (खरमास / मलमास) में रहने से पारंपरिक विवाह मुहूर्त विराम रहते हैं; अन्य कार्य व व्रत-पूजा शुभ हैं।'
      : null,
    kharmasNoteEn: hasKharmas
      ? 'Solar Kharmas (Sun in Sagittarius/Pisces) spans most of this month; traditional Vivah ceremonies pause while Griha Pravesh, purchases, and Vrats remain active.'
      : null,
  };
}

/* ===================================================
   4. PRASHNA KUNDLI / KP HORARY 1–249 ENGINE
   =================================================== */

export interface Kp249Entry {
  horaryNo: number; // 1..249
  sign: number; // 1..12
  signLord: Planet;
  nakshatra: number; // 0..26
  starLord: Planet;
  subLord: Planet;
  startLon: number;
  endLon: number;
}

let CACHED_KP_249_TABLE: Kp249Entry[] | null = null;

export function getKp249Table(): Kp249Entry[] {
  if (CACHED_KP_249_TABLE) return CACHED_KP_249_TABLE;

  const nakSpan = 360.0 / 27.0;
  const entries: Kp249Entry[] = [];
  let count = 0;

  for (let nak = 0; nak < 27; nak++) {
    const nakStart = nak * nakSpan;
    const starStartIdx = nak % 9;
    const starLord = nakshatraLordOf(nak);
    let cursor = nakStart;

    for (let i = 0; i < 9; i++) {
      const subIdx = (starStartIdx + i) % 9;
      const subLord = kDashaOrder[subIdx];
      const span = (nakSpan * kDashaYears[subIdx]) / 120.0;
      const segStart = cursor;
      const segEnd = cursor + span;
      cursor = segEnd;

      const startSign = Math.floor((segStart + 1e-7) / 30.0) + 1;
      const endSign = Math.floor((segEnd - 1e-7) / 30.0) + 1;

      if (startSign !== endSign) {
        const boundary = startSign * 30.0;
        entries.push({
          horaryNo: ++count,
          sign: startSign,
          signLord: signLordOf(startSign),
          nakshatra: nak,
          starLord,
          subLord,
          startLon: segStart,
          endLon: boundary,
        });
        entries.push({
          horaryNo: ++count,
          sign: endSign > 12 ? 1 : endSign,
          signLord: signLordOf(endSign > 12 ? 1 : endSign),
          nakshatra: nak,
          starLord,
          subLord,
          startLon: boundary,
          endLon: segEnd,
        });
      } else {
        entries.push({
          horaryNo: ++count,
          sign: startSign,
          signLord: signLordOf(startSign),
          nakshatra: nak,
          starLord,
          subLord,
          startLon: segStart,
          endLon: segEnd,
        });
      }
    }
  }

  CACHED_KP_249_TABLE = entries;
  return entries;
}

export type PrashnaCategory =
  | 'general'
  | 'career'
  | 'marriage'
  | 'finance'
  | 'property'
  | 'health'
  | 'travel';

export interface PrashnaHoraryResult {
  horaryNo: number;
  horaryEntry: Kp249Entry;
  queryUtc: Date;
  prashnaChart: ChartData;
  cusps: KpCuspRow[];
  planets: KpPlanetRow[];
  houseSignificators: KpHouseSignificators[];
  rulingPlanets: {
    dayLord: Planet;
    moonSignLord: Planet;
    moonStarLord: Planet;
    moonSubLord: Planet;
    horaryAscLord: Planet;
    horaryStarLord: Planet;
    horarySubLord: Planet;
  };
  verdictLevel: 'yes' | 'conditional' | 'delayed';
  verdictTitleHi: string;
  verdictTitleEn: string;
  verdictSummaryHi: string;
  verdictSummaryEn: string;
  keyHouses: number[];
  cusp11Chain: KpChain;
  primaryCuspChain: KpChain;
  timingHintHi: string;
  timingHintEn: string;
}

function ramcForAscendant(ascTropDeg: number, lat: number, eps: number): number {
  let bestRamc = 0;
  let bestDiff = 999;
  const latClamp = Math.max(-62, Math.min(62, lat));
  const target = norm360(ascTropDeg);

  for (let deg = 0; deg < 360; deg += 2) {
    const asc = norm360(
      atan2D(cosD(deg), -(sinD(deg) * cosD(eps) + tanD(latClamp) * sinD(eps)))
    );
    let diff = Math.abs(asc - target);
    if (diff > 180) diff = 360 - diff;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestRamc = deg;
    }
  }

  // Refine via local search to 0.001 deg
  for (let step of [0.25, 0.05, 0.005]) {
    let center = bestRamc;
    for (let d = center - step * 6; d <= center + step * 6; d += step) {
      const ramc = norm360(d);
      const asc = norm360(
        atan2D(cosD(ramc), -(sinD(ramc) * cosD(eps) + tanD(latClamp) * sinD(eps)))
      );
      let diff = Math.abs(asc - target);
      if (diff > 180) diff = 360 - diff;
      if (diff < bestDiff) {
        bestDiff = diff;
        bestRamc = ramc;
      }
    }
  }

  return bestRamc;
}

function placidusCuspsFromAsc(
  horarySiderealAsc: number,
  ayVal: number,
  lat: number,
  eps: number
): number[] {
  const ascTrop = norm360(horarySiderealAsc + ayVal);
  const ramc = ramcForAscendant(ascTrop, lat, eps);
  const eclipticFromRa = (ra: number) =>
    norm360(atan2D(sinD(ra), cosD(ramc === ra ? ramc : ra) * cosD(eps)));

  const placidusCusp = (offsetDeg: number, fraction: number, isNocturnal: boolean): number => {
    let ra = norm360(ramc + offsetDeg);
    const safeLat = Math.max(-60, Math.min(60, lat));
    for (let iter = 0; iter < 8; iter++) {
      const lam = eclipticFromRa(ra);
      const sinDecl = sinD(eps) * sinD(lam);
      const decl = Math.asin(Math.max(-0.99, Math.min(0.99, sinDecl))) * (180 / Math.PI);
      const arg = Math.max(-0.99, Math.min(0.99, tanD(safeLat) * tanD(decl)));
      const dsa = Math.acos(-arg) * (180 / Math.PI);
      const nsa = 180 - dsa;
      ra = isNocturnal
        ? norm360(ramc + 180 - fraction * nsa)
        : norm360(ramc + fraction * dsa);
    }
    return eclipticFromRa(ra);
  };

  const c10 = norm360(atan2D(sinD(ramc), cosD(ramc) * cosD(eps)));
  const c11 = placidusCusp(30, 1 / 3, false);
  const c12 = placidusCusp(60, 2 / 3, false);
  const c1 = ascTrop;
  const c2 = placidusCusp(120, 2 / 3, true);
  const c3 = placidusCusp(150, 1 / 3, true);

  return [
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
  ].map((c) => norm360(c - ayVal));
}

const PRASHNA_CATEGORY_HOUSES: Record<
  PrashnaCategory,
  {
    primaryCusp: number;
    supportHouses: number[];
    badHouses: number[];
    labelHi: string;
    labelEn: string;
  }
> = {
  general: {
    primaryCusp: 11,
    supportHouses: [1, 2, 6, 10, 11],
    badHouses: [4, 8, 12],
    labelHi: 'सामान्य इच्छा-पूर्ति (हाँ / नहीं)',
    labelEn: 'General Wish Fulfillment (Yes / No)',
  },
  career: {
    primaryCusp: 10,
    supportHouses: [2, 6, 10, 11],
    badHouses: [5, 8, 12],
    labelHi: 'नौकरी, पदोन्नति एवं व्यवसाय',
    labelEn: 'Career, Promotion & Business',
  },
  marriage: {
    primaryCusp: 7,
    supportHouses: [2, 5, 7, 11],
    badHouses: [1, 6, 10, 12],
    labelHi: 'विवाह एवं जीवनसाथी',
    labelEn: 'Marriage & Partnership',
  },
  finance: {
    primaryCusp: 2,
    supportHouses: [2, 6, 10, 11],
    badHouses: [5, 8, 12],
    labelHi: 'धन लाभ, निवेश एवं ऋण मुक्ति',
    labelEn: 'Wealth, Investment & Debt Relief',
  },
  property: {
    primaryCusp: 4,
    supportHouses: [4, 11, 12],
    badHouses: [3, 6, 8],
    labelHi: 'भूमि, भवन एवं वाहन क्रय',
    labelEn: 'Property, Home & Vehicle',
  },
  health: {
    primaryCusp: 1,
    supportHouses: [1, 5, 11],
    badHouses: [6, 8, 12],
    labelHi: 'आरोग्य एवं रोग निवारण',
    labelEn: 'Health & Recovery',
  },
  travel: {
    primaryCusp: 9,
    supportHouses: [3, 9, 12],
    badHouses: [2, 4, 8],
    labelHi: 'विदेश यात्रा एवं स्थानांतरण',
    labelEn: 'Foreign Travel & Relocation',
  },
};

export function computePrashnaHorary(
  rawHoraryNo: number,
  queryUtc: Date,
  place: Place,
  category: PrashnaCategory = 'general',
  ayanamsaType: AyanamsaType = 'kp',
  nodeType: NodeType = 'mean'
): PrashnaHoraryResult {
  const table = getKp249Table();
  const horaryNo = Math.max(1, Math.min(249, Math.round(rawHoraryNo)));
  const entry = table[horaryNo - 1];

  const jd = julianDay(queryUtc);
  const t = Ephemeris.tCenturies(queryUtc);
  const ay = Ephemeris.ayanamsa(t, ayanamsaType);
  const eps = 23.439291 - 0.0130042 * ((jd - 2451545.0) / 36525.0);
  const off = utcOffsetHours(place, queryUtc);

  const planets = Ephemeris.sidereal(queryUtc, ayanamsaType, nodeType);
  const prashnaChart: ChartData = {
    lagnaLon: entry.startLon,
    lagnaSign: entry.sign,
    planets,
    utc: queryUtc,
    offsetHours: off,
    ayanamsa: AYANAMSA_META[ayanamsaType].shortEn,
    ayanamsaId: ayanamsaType,
    nodeType,
    ayanamsaValue: ay,
    houseOf: (p: Planet) => (((planets[p].sign - entry.sign) % 12 + 12) % 12) + 1,
  };

  const cuspLons = placidusCuspsFromAsc(entry.startLon, ay, place.lat, eps);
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
    const lon = planets[p].lon;
    return {
      planet: p,
      lon,
      house: cuspHouseOf(lon),
      chain: kpChain(lon),
    };
  });

  const houseSignificators: KpHouseSignificators[] = cusps.map((c) => {
    const occupants = planetEntries.filter((pe) => pe.house === c.house).map((pe) => pe.planet);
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

  const kpPlanets: KpPlanetRow[] = planetEntries.map((pe) => ({
    ...pe,
    significators: houseSignificators
      .filter((hs) => hs.combined.includes(pe.planet))
      .map((hs) => hs.house),
  }));

  const dayLords = [
    Planet.sun,
    Planet.moon,
    Planet.mars,
    Planet.mercury,
    Planet.jupiter,
    Planet.venus,
    Planet.saturn,
  ];
  const localNow = new Date(queryUtc.getTime() + off * 3600 * 1000);
  const dayLord = dayLords[localNow.getUTCDay()];
  const moonChain = kpChain(planets[Planet.moon].lon);

  const rulingPlanets = {
    dayLord,
    moonSignLord: moonChain.signLord,
    moonStarLord: moonChain.starLord,
    moonSubLord: moonChain.subLord,
    horaryAscLord: entry.signLord,
    horaryStarLord: entry.starLord,
    horarySubLord: entry.subLord,
  };

  // Evaluate KP Horary Verdict on Primary Cusp & 11th Cusp Sub-Lords
  const catRule = PRASHNA_CATEGORY_HOUSES[category];
  const primaryCusp = cusps[catRule.primaryCusp - 1];
  const cusp11 = cusps[10]; // 11th cusp

  const subLordRow = kpPlanets.find((pr) => pr.planet === primaryCusp.chain.subLord);
  const sub11Row = kpPlanets.find((pr) => pr.planet === cusp11.chain.subLord);
  const moonRow = kpPlanets.find((pr) => pr.planet === Planet.moon);

  const sigSet = new Set<number>([
    ...(subLordRow?.significators ?? []),
    ...(sub11Row?.significators ?? []),
  ]);

  const goodHits = catRule.supportHouses.filter((h) => sigSet.has(h)).length;
  const badHits = catRule.badHouses.filter((h) => sigSet.has(h)).length;
  const moonInGood = catRule.supportHouses.some((h) => (moonRow?.significators ?? []).includes(h));

  const rpSet = new Set<Planet>(Object.values(rulingPlanets));
  const rpSupport = rpSet.has(primaryCusp.chain.subLord) || rpSet.has(cusp11.chain.subLord);

  let verdictLevel: PrashnaHoraryResult['verdictLevel'] = 'conditional';
  let verdictTitleHi = '';
  let verdictTitleEn = '';
  let verdictSummaryHi = '';
  let verdictSummaryEn = '';

  if (goodHits >= 2 && (goodHits > badHits || rpSupport)) {
    verdictLevel = 'yes';
    verdictTitleHi = 'सकारात्मक संकेत — कार्य सिद्धि योग (हाँ)';
    verdictTitleEn = 'Favorable Horary Promise — Success Indicated (Yes)';
    verdictSummaryHi = `प्रश्न संख्या #${horaryNo} (${S.sign(entry.sign, 'hi')} लग्न, उपस्वामी ${S.planet(
      entry.subLord,
      'hi'
    )}) के अनुसार ${catRule.labelHi} के भाव (${catRule.supportHouses.join(', ')}) सशक्त रूप से सक्रिय हैं। ${catRule.primaryCusp}वें भाव के उपस्वामी ${S.planet(
      primaryCusp.chain.subLord,
      'hi'
    )} और 11वें उपस्वामी ${S.planet(cusp11.chain.subLord, 'hi')} ${
      rpSupport ? 'शासक ग्रहों (Ruling Planets) से भी पुष्ट हो रहे हैं' : 'इच्छा-पूर्ति भावों को दर्शित करते हैं'
    }।`;
    verdictSummaryEn = `For Horary #${horaryNo} (${S.sign(entry.sign, 'en')} Ascendant, Sub-Lord ${S.planet(
      entry.subLord,
      'en'
    )}), ${catRule.labelEn} houses (${catRule.supportHouses.join(', ')}) dominate via Cusp ${
      catRule.primaryCusp
    } Sub-Lord ${S.planet(primaryCusp.chain.subLord, 'en')} and 11th Sub-Lord ${S.planet(
      cusp11.chain.subLord,
      'en'
    )}.`;
  } else if (goodHits >= 1 || moonInGood) {
    verdictLevel = 'conditional';
    verdictTitleHi = 'प्रयास व धैर्य से आंशिक / क्रमिक सफलता';
    verdictTitleEn = 'Conditional Promise — Achievable With Patience';
    verdictSummaryHi = `प्रश्न कुंडली में सकारात्मक भाव (${catRule.supportHouses.join(
      ', '
    )}) के साथ कुछ अवरोधक भाव (${catRule.badHouses.join(
      ', '
    )}) भी सक्रिय हैं। उचित योजना व अनुकूल दशा/शासक ग्रह के समय कार्य संपन्न होगा।`;
    verdictSummaryEn = `Both supportive houses (${catRule.supportHouses.join(
      ', '
    )}) and delaying houses (${catRule.badHouses.join(
      ', '
    )}) appear in the Sub-Lord significators. Consistent follow-through will unlock success.`;
  } else {
    verdictLevel = 'delayed';
    verdictTitleHi = 'विलंब अथवा मार्ग परिवर्तन के संकेत — अभी प्रतीक्षा करें';
    verdictTitleEn = 'Delay / Obstacles Indicated — Wait or Re-Strategize';
    verdictSummaryHi = `${catRule.primaryCusp}वें व 11वें भाव के उपस्वामी (${S.planet(
      primaryCusp.chain.subLord,
      'hi'
    )}, ${S.planet(cusp11.chain.subLord, 'hi')}) मुख्यतः ${catRule.badHouses.join(
      ', '
    )} भावों के कार्येश हैं। अभी जल्दबाज़ी से बचें और उपयुक्त मुहूर्त या पुनः प्रयास की प्रतीक्षा करें।`;
    verdictSummaryEn = `Cusp ${catRule.primaryCusp} & 11 Sub-Lords currently link more to resisting houses (${catRule.badHouses.join(
      ', '
    )}). Pause major commitment and revisit during favorable Ruling Planets.`;
  }

  const timingHintHi = `शासक ग्रह (${Array.from(rpSet)
    .slice(0, 4)
    .map((p) => S.planet(p, 'hi'))
    .join(', ')}) की दशा-भुक्ति या चंद्र गोचर में शीघ्र फल प्राप्ति की संभावना।`;
  const timingHintEn = `Timing aligns when Moon or Transit activates Ruling Planets (${Array.from(rpSet)
    .slice(0, 4)
    .map((p) => S.planet(p, 'en'))
    .join(', ')}).`;

  return {
    horaryNo,
    horaryEntry: entry,
    queryUtc,
    prashnaChart,
    cusps,
    planets: kpPlanets,
    houseSignificators,
    rulingPlanets,
    verdictLevel,
    verdictTitleHi,
    verdictTitleEn,
    verdictSummaryHi,
    verdictSummaryEn,
    keyHouses: catRule.supportHouses,
    cusp11Chain: cusp11.chain,
    primaryCuspChain: primaryCusp.chain,
    timingHintHi,
    timingHintEn,
  };
}
