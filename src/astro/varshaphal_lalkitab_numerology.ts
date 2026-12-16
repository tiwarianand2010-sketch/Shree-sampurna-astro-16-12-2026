import { BirthDetails, ChartData, Dignity, Place, Planet } from './models';
import { computeChart, dignityOf, Ephemeris } from './ephemeris';
import { norm360, julianDay } from './astro_math';
import { signLordOf } from './strings';
import { SEVEN_PLANETS } from './strength';

/* ===================================================
   1. TAJIKA VARSHAPHAL (SOLAR RETURN)
   =================================================== */

export interface SahamItem {
  id: string;
  nameHi: string;
  nameEn: string;
  lon: number;
  sign: number;
  house: number;
}

export interface MonthlyVarshaItem {
  monthNo: number;
  start: Date;
  end: Date;
  activeHouse: number;
  lord: Planet;
  themeHi: string;
  themeEn: string;
}

export interface VarshaphalAnalysis {
  targetYear: number;
  completedAge: number;
  solarReturnUtc: Date;
  varshaChart: ChartData;
  munthaSign: number;
  munthaHouse: number;
  munthaLord: Planet;
  varshaLord: Planet;
  panchaVargiyaTop: { planet: Planet; points: number }[];
  tajikaYogas: { nameHi: string; nameEn: string; descHi: string; descEn: string }[];
  sahams: SahamItem[];
  monthlyForecast: MonthlyVarshaItem[];
}

function findSolarReturnUtc(
  natalSunLon: number,
  birthUtc: Date,
  targetYear: number,
  ayanamsaId: ChartData['ayanamsaId'] = 'lahiri'
): Date {
  // Initial guess: same month/day in targetYear
  const guess = new Date(
    Date.UTC(
      targetYear,
      birthUtc.getUTCMonth(),
      birthUtc.getUTCDate(),
      birthUtc.getUTCHours(),
      birthUtc.getUTCMinutes()
    )
  );
  let tMs = guess.getTime();
  const sunAt = (ms: number): number => {
    const t = Ephemeris.tCenturies(new Date(ms));
    return norm360(Ephemeris.sunTropical(t) - Ephemeris.ayanamsa(t, ayanamsaId ?? 'lahiri'));
  };

  // Iterative Newton step (Sun moves ~0.9856 deg/day)
  for (let i = 0; i < 12; i++) {
    const cur = sunAt(tMs);
    let diff = natalSunLon - cur;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    if (Math.abs(diff) < 1e-5) break;
    tMs += (diff / 0.985647) * 86400 * 1000;
  }
  return new Date(Math.round(tMs));
}

export function computeVarshaphal(
  natal: ChartData,
  details: BirthDetails,
  targetYear: number
): VarshaphalAnalysis {
  const natalSunLon = natal.planets[Planet.sun].lon;
  const solarReturnUtc = findSolarReturnUtc(
    natalSunLon,
    natal.utc,
    targetYear,
    natal.ayanamsaId ?? details.ayanamsaType ?? 'lahiri'
  );

  // Convert solarReturnUtc into local wall time for place
  const wallMs = solarReturnUtc.getTime() + natal.offsetHours * 3600 * 1000;
  const wallDate = new Date(wallMs);
  const varshaDetails: BirthDetails = {
    name: details.name,
    dateTime: solarReturnUtc,
    place: details.place,
    utcOffsetOverride: natal.offsetHours,
    ayanamsaType: natal.ayanamsaId ?? details.ayanamsaType ?? 'lahiri',
    nodeType: natal.nodeType ?? details.nodeType ?? 'mean',
    wallTime: {
      year: wallDate.getUTCFullYear(),
      month: wallDate.getUTCMonth() + 1,
      day: wallDate.getUTCDate(),
      hours: wallDate.getUTCHours(),
      minutes: wallDate.getUTCMinutes(),
      seconds: wallDate.getUTCSeconds(),
    },
  };
  const varshaChart = computeChart(varshaDetails);

  const birthYear = details.wallTime?.year ?? details.dateTime.getUTCFullYear();
  const completedAge = Math.max(0, targetYear - birthYear);

  // Muntha moves 1 sign per completed year from Natal Lagna
  const munthaSign = ((natal.lagnaSign - 1 + completedAge) % 12) + 1;
  const munthaHouse = (((munthaSign - varshaChart.lagnaSign) % 12 + 12) % 12) + 1;
  const munthaLord = signLordOf(munthaSign);

  // Candidates for Varshesha (Muntha Lord, Natal Lagna Lord, Varsha Lagna Lord, Tri-Rashi Pati, Din-Ratri Pati)
  const natalLagnaLord = signLordOf(natal.lagnaSign);
  const varshaLagnaLord = signLordOf(varshaChart.lagnaSign);
  const candidates = Array.from(
    new Set([munthaLord, varshaLagnaLord, natalLagnaLord, Planet.sun, Planet.jupiter])
  );

  const panchaVargiyaTop = candidates
    .map((p) => {
      const s = varshaChart.planets[p].sign;
      const dig = dignityOf(p, s);
      const h = varshaChart.houseOf(p);
      let pts = 8;
      if (dig === Dignity.exalted) pts += 10;
      else if (dig === Dignity.own) pts += 7;
      else if (dig === Dignity.debilitated) pts -= 4;
      if ([1, 4, 7, 10, 5, 9, 11].includes(h)) pts += 4;
      if (p === munthaLord || p === varshaLagnaLord) pts += 3;
      return { planet: p, points: pts };
    })
    .sort((a, b) => b.points - a.points);

  const varshaLord = panchaVargiyaTop[0].planet;

  // Detect Tajika Yogas (Ithasala / Muthasila between Varsha Lagna Lord & Karya Lords like 10th/9th/7th/Muntha Lord)
  const tajikaYogas: VarshaphalAnalysis['tajikaYogas'] = [];
  const tenthLord = signLordOf(((varshaChart.lagnaSign + 9 - 1) % 12) + 1);
  const seventhLord = signLordOf(((varshaChart.lagnaSign + 6 - 1) % 12) + 1);
  const checkAspect = (p1: Planet, p2: Planet) => {
    const h1 = varshaChart.houseOf(p1);
    const h2 = varshaChart.houseOf(p2);
    const d = (((h2 - h1) % 12 + 12) % 12) + 1;
    return [1, 3, 5, 7, 9, 11].includes(d);
  };

  if (checkAspect(varshaLagnaLord, tenthLord)) {
    tajikaYogas.push({
      nameHi: 'कर्मेश-लग्नेश इत्थसाल योग (करियर उन्नति)',
      nameEn: 'Lagna-10th Lord Ithasala Yoga (Career Progress)',
      descHi: 'वर्ष कुंडली में लग्नेश व कर्मेश का शुभ ताजिक संबंध पदोन्नति, सम्मान और कार्यक्षेत्र में सफलता का संकेत देता है।',
      descEn: 'Harmonious Tajika aspect between annual Lagna Lord and 10th Lord brings career growth and recognition.',
    });
  }
  if (checkAspect(varshaLagnaLord, munthaLord)) {
    tajikaYogas.push({
      nameHi: 'मुंथेश-लग्नेश संयोग (सफल वर्षफल)',
      nameEn: 'Muntha Lord & Lagna Lord Connection',
      descHi: 'मुंथा स्वामी का वर्ष लग्नेश से संबंध इस वर्ष की मुख्य महत्वाकांक्षाओं की पूर्ति में सहायक रहेगा।',
      descEn: 'Link between Muntha Lord and Year Ascendant Lord supports fulfilling core annual goals.',
    });
  }
  if (checkAspect(varshaLagnaLord, seventhLord)) {
    tajikaYogas.push({
      nameHi: 'सप्तमेश ताजिक संबंध (साझेदारी व दांपत्य)',
      nameEn: '7th Lord Tajika Aspect (Partnerships)',
      descHi: 'व्यवसाय साझेदारी, अनुबंध और पारिवारिक सामंजस्य के लिए यह वर्ष सकारात्मक अवसर प्रदान करेगा।',
      descEn: 'Positive annual momentum for business collaborations, contracts, and domestic harmony.',
    });
  }
  if (tajikaYogas.length === 0) {
    tajikaYogas.push({
      nameHi: 'संयम व स्थिर प्रगति ताजिक योग',
      nameEn: 'Steady Effort Tajika Configuration',
      descHi: 'इस वर्ष धैर्य, नियमित परिश्रम और योजनाबद्ध निर्णयों से निरंतर प्रगति प्राप्त होगी।',
      descEn: 'Steady discipline and thoughtful planning will yield consistent progress throughout the solar year.',
    });
  }

  // Key Sahams (Punya, Karma, Vivaha, Rajya, Vidya, Dhan, Roga)
  const sunL = varshaChart.planets[Planet.sun].lon;
  const moonL = varshaChart.planets[Planet.moon].lon;
  const ascL = varshaChart.lagnaLon;
  const jupL = varshaChart.planets[Planet.jupiter].lon;
  const venL = varshaChart.planets[Planet.venus].lon;
  const satL = varshaChart.planets[Planet.saturn].lon;
  const merL = varshaChart.planets[Planet.mercury].lon;
  const marL = varshaChart.planets[Planet.mars].lon;
  const isDay = wallDate.getUTCHours() >= 6 && wallDate.getUTCHours() < 18;

  const calcSaham = (a: number, b: number, c: number) => norm360(a - b + c);
  const sahamDefs = [
    {
      id: 'punya',
      nameHi: 'पुण्य सहम (भाग्य व सुख)',
      nameEn: 'Punya Saham (Fortune)',
      lon: isDay ? calcSaham(moonL, sunL, ascL) : calcSaham(sunL, moonL, ascL),
    },
    {
      id: 'karma',
      nameHi: 'कर्म सहम (कार्य-क्षेत्र)',
      nameEn: 'Karma Saham (Career)',
      lon: isDay ? calcSaham(marL, merL, ascL) : calcSaham(merL, marL, ascL),
    },
    {
      id: 'vivaha',
      nameHi: 'विवाह सहम (संबंध)',
      nameEn: 'Vivaha Saham (Relationships)',
      lon: calcSaham(venL, satL, ascL),
    },
    {
      id: 'rajya',
      nameHi: 'राज्य सहम (पद व प्रतिष्ठा)',
      nameEn: 'Rajya Saham (Authority)',
      lon: calcSaham(satL, sunL, ascL),
    },
    {
      id: 'vidya',
      nameHi: 'विद्या सहम (शिक्षा व कौशल)',
      nameEn: 'Vidya Saham (Learning)',
      lon: calcSaham(sunL, moonL, ascL),
    },
    {
      id: 'dhan',
      nameHi: 'धन सहम (वित्तीय लाभ)',
      nameEn: 'Dhana Saham (Wealth)',
      lon: calcSaham(jupL, satL, ascL),
    },
  ];

  const sahams: SahamItem[] = sahamDefs.map((sd) => {
    const sign = Math.floor(sd.lon / 30) + 1;
    const house = (((sign - varshaChart.lagnaSign) % 12 + 12) % 12) + 1;
    return { ...sd, sign, house };
  });

  // 12-Month Varshaphal guidance (~30.44 days per solar month)
  const monthMs = (365.25 / 12) * 86400 * 1000;
  const monthlyForecast: MonthlyVarshaItem[] = [];
  const houseThemesHi = [
    'आत्मविश्वास, स्वास्थ्य और नई पहल का समय।',
    'पारिवारिक सुख, वाणी और धन संचय पर ध्यान।',
    'साहस, छोटे प्रवास और संचार कौशल से लाभ।',
    'घर-परिवार, वाहन व मानसिक शांति में वृद्धि।',
    'शिक्षा, रचनात्मकता, संतान व निवेश हेतु शुभ।',
    'प्रतियोगिता में विजय; स्वास्थ्य व दिनचर्या संतुलित रखें।',
    'साझेदारी, विवाह-संबंध व व्यापारिक अनुबंध सक्रिय।',
    'गूढ़ अध्ययन, आकस्मिक परिवर्तन व धैर्य आवश्यक।',
    'भाग्य वृद्धि, उच्च शिक्षा, धर्म व लंबी यात्रा।',
    'कार्यक्षेत्र में उन्नति, नेतृत्व और नई जिम्मेदारी।',
    'आय में वृद्धि, मित्र सहयोग और इच्छाओं की पूर्ति।',
    'विदेश संपर्क, आध्यात्मिक शांति और व्यय नियंत्रण।',
  ];
  const houseThemesEn = [
    'Focus on vitality, self-confidence, and fresh personal initiatives.',
    'Emphasis on family harmony, savings, and clear speech.',
    'Courage, short travels, networking, and skill growth pay off.',
    'Domestic peace, home comforts, and property matters flourish.',
    'Favorable for learning, creative output, romance, and progeny.',
    'Victory in competition; prioritize routine health and discipline.',
    'Active period for partnerships, marriage harmony, and agreements.',
    'Period for deep research, patience, and cautious financial steps.',
    'Rise in fortune, mentorship, spiritual travel, and higher study.',
    'Strong career momentum, leadership duties, and public recognition.',
    'Financial gains, supportive social network, and goal fulfillment.',
    'Spiritual reflection, foreign connections, and mindful budgeting.',
  ];

  for (let m = 0; m < 12; m++) {
    const activeHouse = ((munthaHouse - 1 + m) % 12) + 1;
    const sign = ((varshaChart.lagnaSign + activeHouse - 2) % 12) + 1;
    const start = new Date(solarReturnUtc.getTime() + m * monthMs);
    const end = new Date(solarReturnUtc.getTime() + (m + 1) * monthMs);
    monthlyForecast.push({
      monthNo: m + 1,
      start,
      end,
      activeHouse,
      lord: signLordOf(sign),
      themeHi: houseThemesHi[activeHouse - 1],
      themeEn: houseThemesEn[activeHouse - 1],
    });
  }

  return {
    targetYear,
    completedAge,
    solarReturnUtc,
    varshaChart,
    munthaSign,
    munthaHouse,
    munthaLord,
    varshaLord,
    panchaVargiyaTop,
    tajikaYogas,
    sahams,
    monthlyForecast,
  };
}

/* ===================================================
   2. LAL KITAB ANALYSIS
   =================================================== */

export interface LalKitabPlanetRow {
  planet: Planet;
  house: number;
  isSleeping: boolean;
  natureHi: string;
  natureEn: string;
  aspectingHouses: number[];
  noteHi: string;
  noteEn: string;
  upayHi: string;
  upayEn: string;
}

export interface LalKitabRin {
  nameHi: string;
  nameEn: string;
  triggered: boolean;
  reasonHi: string;
  reasonEn: string;
  remedyHi: string;
  remedyEn: string;
}

export interface LalKitabAnalysis {
  rows: LalKitabPlanetRow[];
  rins: LalKitabRin[];
  isBlindChart: boolean;
}

// Lal Kitab house-to-house Drishti rules (from house h -> target houses)
const LK_ASPECT_MAP: Record<number, number[]> = {
  1: [7],
  2: [6],
  3: [9, 11],
  4: [10],
  5: [9],
  6: [12],
  7: [1],
  8: [2],
  9: [3, 5],
  10: [4],
  11: [3],
  12: [6],
};

export function computeLalKitab(chart: ChartData): LalKitabAnalysis {
  const housePlanets: Record<number, Planet[]> = {};
  for (let h = 1; h <= 12; h++) housePlanets[h] = [];
  for (const p of Object.values(Planet)) {
    housePlanets[chart.houseOf(p)].push(p);
  }

  // Sleeping house check: no planet in house AND no planet in houses that aspect this house
  const aspectedHouses = new Set<number>();
  for (let h = 1; h <= 12; h++) {
    if (housePlanets[h].length > 0) {
      for (const target of LK_ASPECT_MAP[h] ?? []) {
        aspectedHouses.add(target);
      }
    }
  }

  // Blind chart (Andha Kundli) in LK: 10th house has Saturn/Sun/Rahu/Ketu issues or 4th house empty + Saturn in 10th/7th
  const satH = chart.houseOf(Planet.saturn);
  const sunH = chart.houseOf(Planet.sun);
  const isBlindChart = satH === 10 && sunH === 4;

  const houseNotes: Record<number, { hi: string; en: string }> = {
    1: { hi: 'प्रथम भाव में ग्रह राजसी प्रभाव व आत्मबल देता है।', en: 'House 1 placement grants leadership and personal drive.' },
    2: { hi: 'द्वितीय भाव धर्म-स्थान व पारिवारिक समृद्धि से जुड़ा है।', en: 'House 2 governs temple virtues, speech, and family wealth.' },
    3: { hi: 'तृतीय भाव पराक्रम, साहस व भाई-बहन का कारक है।', en: 'House 3 activates willpower, siblings, and enterprise.' },
    4: { hi: 'चतुर्थ भाव माता, मन, जल व अचल संपत्ति का आधार है।', en: 'House 4 rules mother, peace of mind, and home stability.' },
    5: { hi: 'पंचम भाव संतान, बुद्धि और पूर्व पुण्य का कारक है।', en: 'House 5 brings intelligence, creativity, and children.' },
    6: { hi: 'षष्ठ भाव पाताल व सेवा-भाव है; परिश्रम से विजय दिलाता है।', en: 'House 6 tests patience and grants victory through steady service.' },
    7: { hi: 'सप्तम भाव गृहस्थी, साझेदारी व व्यापार संतुलन का केंद्र है।', en: 'House 7 directs marital harmony and business partnerships.' },
    8: { hi: 'अष्टम भाव आयु, अचानक लाभ और संयम की परीक्षा लेता है।', en: 'House 8 governs longevity, research, and sudden shifts.' },
    9: { hi: 'नवम भाव भाग्य, धर्म व गुरु-कृपा का सर्वोच्च केंद्र है।', en: 'House 9 activates fortune, elders, and higher wisdom.' },
    10: { hi: 'दशम भाव कर्म, आजीविका और शनि-प्रभाव का मुख्य स्थान है।', en: 'House 10 governs profession, karma, and public duty.' },
    11: { hi: 'एकादश भाव आय, लाभ और इच्छापूर्ति का फल देता है।', en: 'House 11 supports income, friendships, and ambitions.' },
    12: { hi: 'द्वादश भाव विश्राम, विदेश, दान और मोक्ष का सूचक है।', en: 'House 12 connects to foreign lands, charity, and spiritual rest.' },
  };

  const planetRemedies: Record<Planet, { hi: string; en: string }> = {
    [Planet.sun]: { hi: 'रविवार को गुड़ व गेहूं का दान करें तथा तांबे के पात्र से सूर्य को अर्घ्य दें।', en: 'Offer water to the rising Sun in copper and donate wheat/jaggery on Sundays.' },
    [Planet.moon]: { hi: 'चांदी के पात्र में जल पिएं और माता व बुजुर्ग स्त्रियों का आशीर्वाद लें।', en: 'Drink water from silver and honor motherly figures.' },
    [Planet.mars]: { hi: 'हनुमान चालीसा का पाठ करें और मंगलवार को मीठी रोटी/मसूर दान करें।', en: 'Recite Hanuman Chalisa and share sweet flatbreads on Tuesdays.' },
    [Planet.mercury]: { hi: 'बुधवार को हरी मूंग या गाय को हरा चारा खिलाएं; वाणी मधुर रखें।', en: 'Feed green fodder to cows on Wednesdays and keep speech gentle.' },
    [Planet.jupiter]: { hi: 'माथे पर केसर या हल्दी का तिलक लगाएं और गुरुवार को चने की दाल दान करें।', en: 'Apply saffron/turmeric tilak and donate gram lentils on Thursdays.' },
    [Planet.venus]: { hi: 'स्वच्छ वस्त्र धारण करें, इत्र का प्रयोग करें और शुक्रवार को चावल/दही दान करें।', en: 'Keep clean attire and donate rice or curd on Fridays.' },
    [Planet.saturn]: { hi: 'शनिवार को पीपल के नीचे सरसों के तेल का दीपक जलाएं और श्रमिकों का सम्मान करें।', en: 'Light a mustard-oil lamp under a Peepal tree on Saturdays and respect workers.' },
    [Planet.rahu]: { hi: 'संयुक्त परिवार का सम्मान करें, ससुराल से मधुर संबंध रखें और स्वच्छता बनाए रखें।', en: 'Maintain cleanliness and harmonious relations with in-laws.' },
    [Planet.ketu]: { hi: 'काले-सफेद श्वान (कुत्ते) को रोटी दें और धार्मिक स्थलों की सेवा करें।', en: 'Feed stray dogs and contribute to spiritual sanctuaries.' },
  };

  const rows: LalKitabPlanetRow[] = Object.values(Planet).map((p) => {
    const house = chart.houseOf(p);
    const dig = dignityOf(p, chart.planets[p].sign);
    const isPakkaGhar =
      (p === Planet.sun && house === 1) ||
      (p === Planet.moon && house === 4) ||
      (p === Planet.mars && (house === 3 || house === 8)) ||
      (p === Planet.mercury && house === 7) ||
      (p === Planet.jupiter && (house === 2 || house === 5 || house === 9 || house === 12)) ||
      (p === Planet.venus && house === 7) ||
      (p === Planet.saturn && (house === 8 || house === 10)) ||
      (p === Planet.rahu && house === 12) ||
      (p === Planet.ketu && house === 6);

    const isGood = dig === Dignity.exalted || dig === Dignity.own || isPakkaGhar;
    const isSleeping = !aspectedHouses.has(house) && housePlanets[house].length === 1;

    return {
      planet: p,
      house,
      isSleeping,
      natureHi: isGood ? 'नेक (शुभ फलदायी)' : dig === Dignity.debilitated ? 'मंदा (सावधानी व उपाय)' : 'सम (मध्यम)',
      natureEn: isGood ? 'Nek (Benefic)' : dig === Dignity.debilitated ? 'Manda (Needs Remedy)' : 'Balanced',
      aspectingHouses: LK_ASPECT_MAP[house] ?? [],
      noteHi: houseNotes[house].hi,
      noteEn: houseNotes[house].en,
      upayHi: planetRemedies[p].hi,
      upayEn: planetRemedies[p].en,
    };
  });

  // Lal Kitab Karmic Debts (Rins)
  const venH = chart.houseOf(Planet.venus);
  const merH = chart.houseOf(Planet.mercury);
  const jupH = chart.houseOf(Planet.jupiter);
  const moonH = chart.houseOf(Planet.moon);
  const marH = chart.houseOf(Planet.mars);
  const rahH = chart.houseOf(Planet.rahu);
  const ketH = chart.houseOf(Planet.ketu);

  const rins: LalKitabRin[] = [
    {
      nameHi: 'पितृ ऋण (Pitra Rin)',
      nameEn: 'Pitra Rin (Ancestral Debt)',
      triggered: [2, 5, 9, 12].includes(venH) || [2, 5, 9, 12].includes(merH) || [2, 5, 9, 12].includes(rahH),
      reasonHi: '2, 5, 9 या 12वें भाव में शुक्र, बुध या राहु की उपस्थिति पितृ ऋण के संकेत देती है।',
      reasonEn: 'Venus, Mercury, or Rahu in houses 2, 5, 9, or 12 indicates Pitra Rin.',
      remedyHi: 'परिवार के सभी सदस्यों से बराबर अंशदान लेकर किसी धर्मस्थान/मंदिर में दान करें।',
      remedyEn: 'Contribute collectively with family members toward temple or community charity.',
    },
    {
      nameHi: 'मातृ ऋण (Matri Rin)',
      nameEn: 'Matri Rin (Maternal Debt)',
      triggered: ketH === 4 || [1, 4, 7].includes(ketH) || (moonH === 4 && rahH === 4),
      reasonHi: 'चौथे भाव में केतु या चंद्र-राहु का प्रभाव मातृ ऋण सूचित करता है।',
      reasonEn: 'Ketu or lunar affliction in the 4th house signals Matri Rin.',
      remedyHi: 'रक्त संबंधी परिवारजनों से चांदी एकत्र कर बहते जल में प्रवाहित करें या माता की सेवा करें।',
      remedyEn: 'Serve your mother sincerely and donate silver/white items respectfully.',
    },
    {
      nameHi: 'स्व-ऋण (Self Debt)',
      nameEn: 'Self Debt (Swa-Rin)',
      triggered: [2, 7].includes(venH) && (rahH === 5 || satH === 5),
      reasonHi: 'पंचम भाव में शनि/राहु या शुक्र संबंधी अशुभ योग स्व-ऋण दर्शाता है।',
      reasonEn: 'Saturn/Rahu in the 5th house reflects unfulfilled personal vows.',
      remedyHi: 'सूर्य को नियमित जल दें और प्रतिदिन सत्य व परोपकार का पालन करें।',
      remedyEn: 'Offer daily water to the Sun and practice selfless service.',
    },
    {
      nameHi: 'स्त्री ऋण (Stri Rin)',
      nameEn: 'Stri Rin (Spouse/Feminine Debt)',
      triggered: [2, 7].includes(sunH) || [2, 7].includes(moonH) || [2, 7].includes(marH) && jupH === 7,
      reasonHi: 'दूसरे या सातवें भाव में सूर्य, चंद्र या मंगल का कठोर प्रभाव स्त्री ऋण बनाता है।',
      reasonEn: 'Strong solar/lunar/martial influence in houses 2 or 7 indicates Stri Rin.',
      remedyHi: 'सभी स्त्रियों का सम्मान करें व परिवार की स्त्रियों के माध्यम से गाय को चारा दान करें।',
      remedyEn: 'Honor women in your life and offer green fodder to cows via family members.',
    },
  ];

  return { rows, rins, isBlindChart };
}

/* ===================================================
   3. VEDIC NUMEROLOGY & LO SHU GRID
   =================================================== */

export interface NumerologyAnalysis {
  mulank: number; // 1..9
  bhagyank: number; // 1..9
  kuaNumber: number; // 1..9
  chaldeanNameTotal: number;
  chaldeanCompound: number;
  pythagoreanNameTotal: number;
  personalYear: number;
  loShuCounts: Record<number, number>; // 1..9
  planes: {
    nameHi: string;
    nameEn: string;
    numbers: [number, number, number];
    isComplete: boolean;
    meaningHi: string;
    meaningEn: string;
  }[];
  missingNumbers: number[];
  repeatedNumbers: { num: number; count: number }[];
  monthlyForecast: { month: number; personalMonth: number; focusHi: string; focusEn: string }[];
}

function reduceToSingleDigit(n: number): number {
  let x = Math.abs(Math.floor(n));
  while (x > 9) {
    let s = 0;
    while (x > 0) {
      s += x % 10;
      x = Math.floor(x / 10);
    }
    x = s;
  }
  return x === 0 ? 9 : x;
}

const CHALDEAN_MAP: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

const PYTHAGOREAN_MAP: Record<string, number> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

export function computeNumerology(
  name: string,
  year: number,
  month: number,
  day: number,
  currentYear: number = new Date().getFullYear()
): NumerologyAnalysis {
  const mulank = reduceToSingleDigit(day);

  const dobStr = `${day.toString().padStart(2, '0')}${month.toString().padStart(2, '0')}${year}`;
  const dobSum = dobStr.split('').reduce((acc, ch) => acc + Number(ch), 0);
  const bhagyank = reduceToSingleDigit(dobSum);

  // Kua Number (standard unisex average / traditional sum from year digits)
  const yDigits = year
    .toString()
    .split('')
    .reduce((a, b) => a + Number(b), 0);
  const yRed = reduceToSingleDigit(yDigits);
  let kuaNumber = 11 - yRed;
  if (kuaNumber > 9) kuaNumber = reduceToSingleDigit(kuaNumber);
  if (kuaNumber === 5) kuaNumber = 2;

  // Name Vibration (Latin letters fallback to Hindi vowel/consonant translit count if Devanagari)
  const upper = name.toUpperCase().replace(/[^A-Z]/g, '');
  let chaldeanCompound = 0;
  let pythCompound = 0;
  if (upper.length > 0) {
    for (const ch of upper) {
      chaldeanCompound += CHALDEAN_MAP[ch] ?? 0;
      pythCompound += PYTHAGOREAN_MAP[ch] ?? 0;
    }
  } else {
    // Support Devanagari name character numeric resonance cleanly
    const cleanChars = Array.from(name.trim()).filter((c) => /\S/.test(c));
    for (let i = 0; i < cleanChars.length; i++) {
      chaldeanCompound += (cleanChars[i].charCodeAt(0) % 8) + 1;
      pythCompound += (cleanChars[i].charCodeAt(0) % 9) + 1;
    }
  }
  const chaldeanNameTotal = chaldeanCompound > 0 ? reduceToSingleDigit(chaldeanCompound) : mulank;
  const pythagoreanNameTotal = pythCompound > 0 ? reduceToSingleDigit(pythCompound) : bhagyank;

  // Lo Shu Grid Counts (DOB non-zero digits + Mulank (if day >= 10) + Bhagyank)
  const loShuCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 };
  for (const ch of dobStr) {
    const d = Number(ch);
    if (d >= 1 && d <= 9) loShuCounts[d] += 1;
  }
  if (day > 9 && day !== 10 && day !== 20 && day !== 30) {
    loShuCounts[mulank] += 1;
  }
  loShuCounts[bhagyank] += 1;

  const hasAll = (arr: [number, number, number]) =>
    arr.every((n) => (loShuCounts[n] ?? 0) > 0);

  const planes: NumerologyAnalysis['planes'] = [
    {
      nameHi: 'मानसिक स्तर (Mental Plane)',
      nameEn: 'Mental Plane (4-9-2)',
      numbers: [4, 9, 2],
      isComplete: hasAll([4, 9, 2]),
      meaningHi: 'तीव्र स्मरण शक्ति, बौद्धिक क्षमता व विश्लेषणात्मक सोच।',
      meaningEn: 'Sharp memory, intellectual clarity, and analytical thought.',
    },
    {
      nameHi: 'भावनात्मक स्तर (Emotional Plane)',
      nameEn: 'Emotional Plane (3-5-7)',
      numbers: [3, 5, 7],
      isComplete: hasAll([3, 5, 7]),
      meaningHi: 'हृदय की संवेदनशीलता, आध्यात्मिकता व मधुर संबंध।',
      meaningEn: 'Emotional warmth, intuition, and balanced relationships.',
    },
    {
      nameHi: 'व्यावहारिक स्तर (Practical Plane)',
      nameEn: 'Practical Plane (8-1-6)',
      numbers: [8, 1, 6],
      isComplete: hasAll([8, 1, 6]),
      meaningHi: 'ठोस निर्णय क्षमता, कार्यकुशलता व भौतिक सफलता।',
      meaningEn: 'Grounded execution, work ethic, and material success.',
    },
    {
      nameHi: 'विचार स्तर (Thought Plane)',
      nameEn: 'Thought Plane (4-3-8)',
      numbers: [4, 3, 8],
      isComplete: hasAll([4, 3, 8]),
      meaningHi: 'स्पष्ट योजना, रचनात्मक रणनीति व दूरदर्शिता।',
      meaningEn: 'Structured planning, creative vision, and foresight.',
    },
    {
      nameHi: 'इच्छाशक्ति स्तर (Will Plane)',
      nameEn: 'Will Plane (9-5-1)',
      numbers: [9, 5, 1],
      isComplete: hasAll([9, 5, 1]),
      meaningHi: 'अदम्य इच्छाशक्ति, नेतृत्व और लक्ष्य के प्रति समर्पण।',
      meaningEn: 'Strong determination, leadership, and resilience.',
    },
    {
      nameHi: 'कर्म स्तर (Action Plane)',
      nameEn: 'Action Plane (2-7-6)',
      numbers: [2, 7, 6],
      isComplete: hasAll([2, 7, 6]),
      meaningHi: 'त्वरित क्रियान्वयन, परिश्रम व परिणाम देने की क्षमता।',
      meaningEn: 'Proactive execution and ability to turn plans into action.',
    },
    {
      nameHi: 'स्वर्ण राजयोग (Golden Yog)',
      nameEn: 'Golden Rajyoga (4-5-6)',
      numbers: [4, 5, 6],
      isComplete: hasAll([4, 5, 6]),
      meaningHi: 'वैभव, राजसी सुख, उच्च जीवन स्तर और सफलता का विशेष योग।',
      meaningEn: 'Rare Golden Plane conferring prosperity, luxury, and status.',
    },
    {
      nameHi: 'रजत राजयोग (Silver Yog)',
      nameEn: 'Silver Rajyoga (2-5-8)',
      numbers: [2, 5, 8],
      isComplete: hasAll([2, 5, 8]),
      meaningHi: 'भूमि, भवन, अचल संपत्ति और स्थिर आर्थिक उन्नति।',
      meaningEn: 'Silver Plane blessing real estate, property, and steady wealth.',
    },
  ];

  const missingNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => loShuCounts[n] === 0);
  const repeatedNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    .filter((n) => loShuCounts[n] > 1)
    .map((n) => ({ num: n, count: loShuCounts[n] }));

  // Personal Year = reduce(day + month + currentYear)
  const personalYear = reduceToSingleDigit(day + month + currentYear);

  const monthThemesHi: Record<number, string> = {
    1: 'नई शुरुआत, नेतृत्व और आत्मविश्वास का महीना।',
    2: 'सहयोग, धैर्य और पारिवारिक सामंजस्य का समय।',
    3: 'रचनात्मकता, ज्ञान विस्तार और सामाजिक मेलजोल।',
    4: 'अनुशासन, योजनाबद्ध कार्य और नींव मजबूत करने का समय।',
    5: 'परिवर्तन, यात्रा, संचार और नए अवसरों की प्राप्ति।',
    6: 'घर-परिवार, सुख-सुविधा और दायित्वों के निर्वहन का महीना।',
    7: 'आत्मचिंतन, शोध और आध्यात्मिक शांति का समय।',
    8: 'आर्थिक निर्णय, करियर में प्रगति और परिश्रम का फल।',
    9: 'पूर्णता, दान-पुण्य और पुराने कार्यों के समापन का समय।',
  };
  const monthThemesEn: Record<number, string> = {
    1: 'New beginnings, leadership, and bold personal initiative.',
    2: 'Cooperation, patience, diplomacy, and emotional harmony.',
    3: 'Creativity, communication, learning, and joyful networking.',
    4: 'Discipline, systematic hard work, and building solid foundations.',
    5: 'Dynamic change, travel, adaptability, and fresh opportunities.',
    6: 'Home, family responsibility, harmony, and material comfort.',
    7: 'Reflection, specialized research, meditation, and inner clarity.',
    8: 'Financial management, authority, and tangible career rewards.',
    9: 'Completion, charitable service, and preparing for the next cycle.',
  };

  const monthlyForecast = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const pm = reduceToSingleDigit(personalYear + m);
    return {
      month: m,
      personalMonth: pm,
      focusHi: monthThemesHi[pm],
      focusEn: monthThemesEn[pm],
    };
  });

  return {
    mulank,
    bhagyank,
    kuaNumber,
    chaldeanNameTotal,
    chaldeanCompound,
    pythagoreanNameTotal,
    personalYear,
    loShuCounts,
    planes,
    missingNumbers,
    repeatedNumbers,
    monthlyForecast,
  };
}
