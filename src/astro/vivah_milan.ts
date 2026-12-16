import { BirthDetails, ChartData, Planet } from './models';
import { computeChart, dignityOf } from './ephemeris';
import { S, signLordOf } from './strings';

export interface KootaResult {
  id: 'varna' | 'vashya' | 'tara' | 'yoni' | 'maitri' | 'gana' | 'bhakoot' | 'nadi';
  nameHi: string;
  nameEn: string;
  maxPoints: number;
  points: number;
  brideAttrHi: string;
  brideAttrEn: string;
  groomAttrHi: string;
  groomAttrEn: string;
  status: 'good' | 'moderate' | 'dosha' | 'cancelled';
  noteHi: string;
  noteEn: string;
}

export interface DoshaExceptionResult {
  present: boolean;
  cancelled: boolean;
  doshaNameHi: string;
  doshaNameEn: string;
  reasonHi: string;
  reasonEn: string;
}

export interface PartnerManglikProfile {
  isManglik: boolean;
  severity: 'none' | 'anshik' | 'high';
  lagnaHouse: number;
  moonHouse: number;
  venusHouse: number;
  triggeredFromHi: string[];
  triggeredFromEn: string[];
  ownExceptionsHi: string[];
  ownExceptionsEn: string[];
}

export interface VivahMilanResult {
  brideChart: ChartData;
  groomChart: ChartData;
  totalPoints: number;
  maxPoints: 36;
  verdictLevel: 'uttam' | 'shreshtha' | 'madhyam' | 'savdhani';
  verdictTitleHi: string;
  verdictTitleEn: string;
  verdictDescHi: string;
  verdictDescEn: string;
  kootas: KootaResult[];
  nadiException: DoshaExceptionResult;
  bhakootException: DoshaExceptionResult;
  brideManglik: PartnerManglikProfile;
  groomManglik: PartnerManglikProfile;
  manglikCompatibility: {
    compatible: boolean;
    titleHi: string;
    titleEn: string;
    descHi: string;
    descEn: string;
  };
}

// 1. Varna by Moon Sign (1..12)
// 4=Brahmin (4,8,12), 3=Kshatriya (1,5,9), 2=Vaishya (2,6,10), 1=Shudra (3,7,11)
function signVarna(sign: number): { rank: number; hi: string; en: string } {
  if ([4, 8, 12].includes(sign)) return { rank: 4, hi: 'ब्राह्मण', en: 'Brahmin' };
  if ([1, 5, 9].includes(sign)) return { rank: 3, hi: 'क्षत्रिय', en: 'Kshatriya' };
  if ([2, 6, 10].includes(sign)) return { rank: 2, hi: 'वैश्य', en: 'Vaishya' };
  return { rank: 1, hi: 'शूद्र', en: 'Shudra' };
}

// 2. Vashya by Moon Sign (1..12): 0=Chatushpada, 1=Manava(Nara), 2=Jalachara, 3=Vanachara, 4=Keeta
function signVashya(sign: number): { cat: number; hi: string; en: string } {
  if ([1, 2].includes(sign)) return { cat: 0, hi: 'चतुष्पद', en: 'Chatushpada' };
  if ([3, 6, 7, 11].includes(sign)) return { cat: 1, hi: 'मानव (नर)', en: 'Manava' };
  if ([4, 12].includes(sign)) return { cat: 2, hi: 'जलचर', en: 'Jalachara' };
  if (sign === 5) return { cat: 3, hi: 'वनचर', en: 'Vanachara' };
  if (sign === 8) return { cat: 4, hi: 'कीट', en: 'Keeta' };
  // Sagittarius (9) & Capricorn (10) are dual in Vashya (9: Manava/Chatushpada, 10: Chatushpada/Jalachara)
  if (sign === 9) return { cat: 1, hi: 'मानव/चतुष्पद', en: 'Manava/Quadruped' };
  return { cat: 0, hi: 'चतुष्पद/जलचर', en: 'Quadruped/Aquatic' };
}

const VASHYA_MATRIX: number[][] = [
  // Chatushpada, Manava, Jalachara, Vanachara, Keeta
  [2, 1, 1, 0, 1],
  [1, 2, 0.5, 0, 1],
  [1, 1, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

// 4. Yoni across 27 Nakshatras (0..13 animals)
// 0:Ashwa, 1:Gaja, 2:Mesha, 3:Sarpa, 4:Shwana, 5:Marjara, 6:Mushika, 7:Gau, 8:Mahisha, 9:Vyaghra, 10:Mriga, 11:Vanara, 12:Nakula, 13:Simha
const NAK_YONI: number[] = [
  0, 1, 2, 3, 3, 4, 5, 2, 5,
  6, 6, 7, 8, 9, 8, 9, 10, 10,
  4, 11, 12, 11, 13, 0, 13, 7, 1,
];

const YONI_NAMES_HI = [
  'अश्व', 'गज', 'मेष', 'सर्प', 'श्वान', 'मार्जार', 'मूषक',
  'गौ', 'महिष', 'व्याघ्र', 'मृग', 'वानर', 'नकुल', 'सिंह',
];
const YONI_NAMES_EN = [
  'Horse', 'Elephant', 'Sheep', 'Serpent', 'Dog', 'Cat', 'Rat',
  'Cow', 'Buffalo', 'Tiger', 'Deer', 'Monkey', 'Mongoose', 'Lion',
];

// Classical Sworn Enemy Pairs (0 points) & Friendly/Neutral rules
const YONI_ENEMY_PAIRS: [number, number][] = [
  [7, 9],  // Cow - Tiger
  [1, 13], // Elephant - Lion
  [0, 8],  // Horse - Buffalo
  [4, 10], // Dog - Deer
  [3, 12], // Serpent - Mongoose
  [11, 2], // Monkey - Sheep/Goat
  [5, 6],  // Cat - Rat
];

function yoniScore(y1: number, y2: number): number {
  if (y1 === y2) return 4;
  for (const [a, b] of YONI_ENEMY_PAIRS) {
    if ((y1 === a && y2 === b) || (y1 === b && y2 === a)) return 0;
  }
  const diff = Math.abs(y1 - y2);
  if (diff <= 2) return 3;
  if (diff <= 6) return 2;
  return 1;
}

// 5. Natural Graha Maitri (7 planets)
const GRAHA_FRIENDS: Partial<Record<Planet, Planet[]>> = {
  [Planet.sun]: [Planet.moon, Planet.mars, Planet.jupiter],
  [Planet.moon]: [Planet.sun, Planet.mercury],
  [Planet.mars]: [Planet.sun, Planet.moon, Planet.jupiter],
  [Planet.mercury]: [Planet.sun, Planet.venus],
  [Planet.jupiter]: [Planet.sun, Planet.moon, Planet.mars],
  [Planet.venus]: [Planet.mercury, Planet.saturn],
  [Planet.saturn]: [Planet.mercury, Planet.venus],
};

const GRAHA_NEUTRALS: Partial<Record<Planet, Planet[]>> = {
  [Planet.sun]: [Planet.mercury],
  [Planet.moon]: [Planet.mars, Planet.jupiter, Planet.venus, Planet.saturn],
  [Planet.mars]: [Planet.venus, Planet.saturn],
  [Planet.mercury]: [Planet.mars, Planet.jupiter, Planet.saturn],
  [Planet.jupiter]: [Planet.saturn],
  [Planet.venus]: [Planet.mars, Planet.jupiter],
  [Planet.saturn]: [Planet.jupiter],
};

function naturalRelation(p1: Planet, p2: Planet): 'friend' | 'neutral' | 'enemy' {
  if (p1 === p2) return 'friend';
  if (GRAHA_FRIENDS[p1]?.includes(p2)) return 'friend';
  if (GRAHA_NEUTRALS[p1]?.includes(p2)) return 'neutral';
  return 'enemy';
}

function grahaMaitriPoints(p1: Planet, p2: Planet): number {
  if (p1 === p2) return 5;
  const r12 = naturalRelation(p1, p2);
  const r21 = naturalRelation(p2, p1);
  if (r12 === 'friend' && r21 === 'friend') return 5;
  if ((r12 === 'friend' && r21 === 'neutral') || (r12 === 'neutral' && r21 === 'friend')) return 4;
  if (r12 === 'neutral' && r21 === 'neutral') return 3;
  if ((r12 === 'friend' && r21 === 'enemy') || (r12 === 'enemy' && r21 === 'friend')) return 1;
  if ((r12 === 'neutral' && r21 === 'enemy') || (r12 === 'enemy' && r21 === 'neutral')) return 0.5;
  return 0;
}

// 6. Gana across 27 Nakshatras: 0=Deva, 1=Manushya, 2=Rakshasa
const NAK_GANA: number[] = [
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
];
const GANA_HI = ['देव गण', 'मनुष्य गण', 'राक्षस गण'];
const GANA_EN = ['Deva', 'Manushya', 'Rakshasa'];

// 8. Nadi across 27 Nakshatras: 0=Adi, 1=Madhya, 2=Antya
const NAK_NADI: number[] = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
];
const NADI_HI = ['आदि नाड़ी (वात)', 'मध्य नाड़ी (पित्त)', 'अन्त्य नाड़ी (कफ)'];
const NADI_EN = ['Adi Nadi', 'Madhya Nadi', 'Antya Nadi'];

function assessPartnerManglik(chart: ChartData): PartnerManglikProfile {
  const marsSign = chart.planets[Planet.mars].sign;
  const lagnaHouse = chart.houseOf(Planet.mars);
  const moonSign = chart.planets[Planet.moon].sign;
  const venusSign = chart.planets[Planet.venus].sign;
  const moonHouse = (((marsSign - moonSign) % 12 + 12) % 12) + 1;
  const venusHouse = (((marsSign - venusSign) % 12 + 12) % 12) + 1;

  const manglikHouses = [1, 2, 4, 7, 8, 12];
  const triggeredFromHi: string[] = [];
  const triggeredFromEn: string[] = [];

  if (manglikHouses.includes(lagnaHouse)) {
    triggeredFromHi.push(`लग्न से ${lagnaHouse}वां भाव`);
    triggeredFromEn.push(`House ${lagnaHouse} from Lagna`);
  }
  if (manglikHouses.includes(moonHouse)) {
    triggeredFromHi.push(`चंद्र से ${moonHouse}वां भाव`);
    triggeredFromEn.push(`House ${moonHouse} from Moon`);
  }
  if (manglikHouses.includes(venusHouse)) {
    triggeredFromHi.push(`शुक्र से ${venusHouse}वां भाव`);
    triggeredFromEn.push(`House ${venusHouse} from Venus`);
  }

  const ownExceptionsHi: string[] = [];
  const ownExceptionsEn: string[] = [];
  const marsDig = dignityOf(Planet.mars, marsSign);

  if (triggeredFromHi.length > 0) {
    if (marsDig === 'own' || marsDig === 'exalted') {
      ownExceptionsHi.push('मंगल स्वराशि या उच्च राशि में स्थित होकर दोष कम कर रहे हैं।');
      ownExceptionsEn.push('Mars is in Own or Exalted sign, reducing Manglik intensity.');
    }
    const jupHouse = chart.houseOf(Planet.jupiter);
    const jupDiff = (((lagnaHouse - jupHouse) % 12 + 12) % 12);
    if (jupHouse === lagnaHouse || [4, 6, 8].includes(jupDiff)) {
      ownExceptionsHi.push('मंगल पर देवगुरु बृहस्पति की युति या शुभ दृष्टि से मंगल दोष परिहार।');
      ownExceptionsEn.push('Jupiter conjunction or benefic aspect on Mars mitigates Mangal Dosha.');
    }
    if (lagnaHouse === 2 && [3, 6].includes(marsSign)) {
      ownExceptionsHi.push('द्वितीय भाव में मिथुन/कन्या का मंगल होने से दोष भंग।');
      ownExceptionsEn.push('Mars in 2nd house in Gemini/Virgo cancels dosha.');
    }
  }

  const isLagnaHigh = [1, 4, 7, 8, 12].includes(lagnaHouse);
  const isMoonHigh = [1, 4, 7, 8, 12].includes(moonHouse);
  const isManglik = triggeredFromHi.length > 0;
  let severity: PartnerManglikProfile['severity'] = 'none';
  if (isManglik) {
    severity = isLagnaHigh && isMoonHigh && ownExceptionsHi.length === 0 ? 'high' : 'anshik';
  }

  return {
    isManglik,
    severity,
    lagnaHouse,
    moonHouse,
    venusHouse,
    triggeredFromHi,
    triggeredFromEn,
    ownExceptionsHi,
    ownExceptionsEn,
  };
}

export function computeVivahMilan(
  brideDetails: BirthDetails,
  groomDetails: BirthDetails
): VivahMilanResult {
  const brideChart = computeChart(brideDetails);
  const groomChart = computeChart(groomDetails);

  const bMoon = brideChart.planets[Planet.moon];
  const gMoon = groomChart.planets[Planet.moon];

  const bSign = bMoon.sign;
  const gSign = gMoon.sign;
  const bNak = bMoon.nakshatra;
  const gNak = gMoon.nakshatra;
  const bPada = bMoon.pada;
  const gPada = gMoon.pada;
  const bLord = signLordOf(bSign);
  const gLord = signLordOf(gSign);

  // 1. Varna (1)
  const bVarna = signVarna(bSign);
  const gVarna = signVarna(gSign);
  const varnaPts = gVarna.rank >= bVarna.rank ? 1 : 0;

  // 2. Vashya (2)
  const bVashya = signVashya(bSign);
  const gVashya = signVashya(gSign);
  const vashyaPts = VASHYA_MATRIX[gVashya.cat][bVashya.cat] ?? 1;

  // 3. Tara (3)
  const distBG = ((gNak - bNak + 27) % 27) + 1;
  const distGB = ((bNak - gNak + 27) % 27) + 1;
  const taraBG = ((distBG - 1) % 9) + 1;
  const taraGB = ((distGB - 1) % 9) + 1;
  const badTaras = [3, 5, 7];
  const bgOk = !badTaras.includes(taraBG);
  const gbOk = !badTaras.includes(taraGB);
  const taraPts = bgOk && gbOk ? 3 : bgOk || gbOk ? 1.5 : 0;

  // 4. Yoni (4)
  const bYoni = NAK_YONI[bNak] ?? 0;
  const gYoni = NAK_YONI[gNak] ?? 0;
  const yoniPts = yoniScore(bYoni, gYoni);

  // 5. Graha Maitri (5)
  const maitriPts = grahaMaitriPoints(bLord, gLord);

  // 6. Gana (6)
  const bGana = NAK_GANA[bNak] ?? 1;
  const gGana = NAK_GANA[gNak] ?? 1;
  let ganaPts = 0;
  if (bGana === gGana) ganaPts = 6;
  else if (gGana === 0 && bGana === 1) ganaPts = 6;
  else if (gGana === 1 && bGana === 0) ganaPts = 5;
  else if (gGana === 0 && bGana === 2) ganaPts = 1;
  else if (gGana === 2 && bGana === 0) ganaPts = 1;
  else ganaPts = 0; // Manushya + Rakshasa

  // 7. Bhakoot (7) + Classical Exceptions
  const distSignsBG = (((gSign - bSign) % 12 + 12) % 12) + 1; // 1..12
  const isDwidwadasha = distSignsBG === 2 || distSignsBG === 12;
  const isNavapanchama = distSignsBG === 5 || distSignsBG === 9;
  const isShadashtaka = distSignsBG === 6 || distSignsBG === 8;
  const bhakootDoshaPresent = isDwidwadasha || isNavapanchama || isShadashtaka;
  const bhakootPts = bhakootDoshaPresent ? 0 : 7;

  let bhakootCancelled = false;
  let bhakootReasonHi = 'राशि स्थिति शुभ व अनुकूल है (कोई भकूट दोष नहीं)।';
  let bhakootReasonEn = 'Sign distance is harmonious (No Bhakoot Dosha).';

  if (bhakootDoshaPresent) {
    const mutualRel = naturalRelation(bLord, gLord) === 'friend' && naturalRelation(gLord, bLord) === 'friend';
    const doshaTypeHi = isDwidwadasha ? 'द्विद्वादश (2-12)' : isNavapanchama ? 'नवपंचम (5-9)' : 'षडाष्टक (6-8)';
    const doshaTypeEn = isDwidwadasha ? '2-12 (Dwidwadasha)' : isNavapanchama ? '5-9 (Navapanchama)' : '6-8 (Shadashtaka)';
    if (bLord === gLord || mutualRel) {
      bhakootCancelled = true;
      bhakootReasonHi = `${doshaTypeHi} भकूट दोष बन रहा है, परंतु दोनों चंद्र राशियों के स्वामी (${S.planet(bLord, 'hi')} और ${S.planet(gLord, 'hi')}) ${bLord === gLord ? 'एक ही' : 'परस्पर मित्र'} होने से शास्त्रीय भकूट अपवाद/परिहार लागू होता है।`;
      bhakootReasonEn = `${doshaTypeEn} Bhakoot Dosha is present, but cancelled because Moon lords (${S.planet(bLord, 'en')} & ${S.planet(gLord, 'en')}) are ${bLord === gLord ? 'identical' : 'mutual friends'}.`;
    } else {
      bhakootReasonHi = `${doshaTypeHi} भकूट दोष सक्रिय है — भावात्मक व आर्थिक तालमेल हेतु विशेष सावधानी व विवाह पूर्व कुंडली गहराई से देखें।`;
      bhakootReasonEn = `${doshaTypeEn} Bhakoot Dosha is active without lordship cancellation; evaluate planetary aspects carefully.`;
    }
  }

  // 8. Nadi (8) + Classical Exceptions
  const bNadi = NAK_NADI[bNak] ?? 0;
  const gNadi = NAK_NADI[gNak] ?? 0;
  const nadiDoshaPresent = bNadi === gNadi;
  const nadiPts = nadiDoshaPresent ? 0 : 8;

  let nadiCancelled = false;
  let nadiReasonHi = 'दोनों की नाड़ी भिन्न है (नाड़ी दोष नहीं — संतान व स्वास्थ्य हेतु शुभ)।';
  let nadiReasonEn = 'Different Nadis — auspicious for progeny and vitality (No Nadi Dosha).';

  if (nadiDoshaPresent) {
    if (bSign === gSign && bNak !== gNak) {
      nadiCancelled = true;
      nadiReasonHi = `दोनों की ${NADI_HI[bNadi]} होने पर भी जन्म राशि (${S.sign(bSign, 'hi')}) एक है और नक्षत्र भिन्न हैं — अतः पंचांग-शास्त्र के अनुसार नाड़ी दोष भंग (अपवाद) होता है।`;
      nadiReasonEn = `Same ${NADI_EN[bNadi]}, but cancelled because both share the same Moon Sign (${S.sign(bSign, 'en')}) with different Nakshatras.`;
    } else if (bNak === gNak && bSign !== gSign) {
      nadiCancelled = true;
      nadiReasonHi = `दोनों का नक्षत्र एक (${S.nakshatra(bNak, 'hi')}) है परंतु चंद्र राशियाँ भिन्न होने से नाड़ी दोष परिहार माना जाता है।`;
      nadiReasonEn = `Same Nakshatra (${S.nakshatra(bNak, 'en')}) across different Moon signs grants classical Nadi Dosha cancellation.`;
    } else if (bNak === gNak && bPada !== gPada) {
      nadiCancelled = true;
      nadiReasonHi = `एक ही नक्षत्र (${S.nakshatra(bNak, 'hi')}) परंतु भिन्न चरण (${bPada} बनाम ${gPada}) होने से पाद-भेद नाड़ी अपवाद लागू होता है।`;
      nadiReasonEn = `Same Nakshatra (${S.nakshatra(bNak, 'en')}) in different Padas (${bPada} vs ${gPada}) mitigates Nadi Dosha.`;
    } else {
      nadiReasonHi = `दोनों की ${NADI_HI[bNadi]} होने से पूर्ण नाड़ी दोष उपस्थित है — पारंपरिक रूप से इसे अशुभ माना जाता है; महामृत्युंजय जप, नाड़ी दोष शांति व चिकित्सकीय जांच परामर्शित है।`;
      nadiReasonEn = `Both share ${NADI_EN[bNadi]} (Nadi Dosha active) without standard cancellation. Traditional Nadi Shanti and wellness check advised.`;
    }
  }

  const totalPoints = Number(
    (varnaPts + vashyaPts + taraPts + yoniPts + maitriPts + ganaPts + bhakootPts + nadiPts).toFixed(1)
  );

  // Koota rows
  const kootas: KootaResult[] = [
    {
      id: 'varna',
      nameHi: 'वर्ण कूट',
      nameEn: 'Varna',
      maxPoints: 1,
      points: varnaPts,
      brideAttrHi: bVarna.hi,
      brideAttrEn: bVarna.en,
      groomAttrHi: gVarna.hi,
      groomAttrEn: gVarna.en,
      status: varnaPts === 1 ? 'good' : 'moderate',
      noteHi: varnaPts === 1 ? 'वैचारिक व आध्यात्मिक तालमेल उत्तम' : 'प्रयास से वैचारिक सामंजस्य संभव',
      noteEn: varnaPts === 1 ? 'Harmonious spiritual & temperament alignment' : 'Minor temperament adjustment advised',
    },
    {
      id: 'vashya',
      nameHi: 'वश्य कूट',
      nameEn: 'Vashya',
      maxPoints: 2,
      points: vashyaPts,
      brideAttrHi: bVashya.hi,
      brideAttrEn: bVashya.en,
      groomAttrHi: gVashya.hi,
      groomAttrEn: gVashya.en,
      status: vashyaPts >= 1.5 ? 'good' : vashyaPts >= 1 ? 'moderate' : 'dosha',
      noteHi: vashyaPts >= 1 ? 'परस्पर आकर्षण व सहयोग अच्छा' : 'आपसी संवाद में विनम्रता रखें',
      noteEn: vashyaPts >= 1 ? 'Good mutual attraction and cooperation' : 'Practice patient communication',
    },
    {
      id: 'tara',
      nameHi: 'तारा कूट',
      nameEn: 'Tara',
      maxPoints: 3,
      points: taraPts,
      brideAttrHi: S.nakshatra(bNak, 'hi'),
      brideAttrEn: S.nakshatra(bNak, 'en'),
      groomAttrHi: S.nakshatra(gNak, 'hi'),
      groomAttrEn: S.nakshatra(gNak, 'en'),
      status: taraPts === 3 ? 'good' : taraPts >= 1.5 ? 'moderate' : 'dosha',
      noteHi: taraPts >= 1.5 ? 'भाग्य एवं आयु-समृद्धि अनुकूल' : 'तारा शुद्धि व दान लाभदायक',
      noteEn: taraPts >= 1.5 ? 'Auspicious fortune & longevity alignment' : 'Tara remedy recommended',
    },
    {
      id: 'yoni',
      nameHi: 'योनि कूट',
      nameEn: 'Yoni',
      maxPoints: 4,
      points: yoniPts,
      brideAttrHi: YONI_NAMES_HI[bYoni],
      brideAttrEn: YONI_NAMES_EN[bYoni],
      groomAttrHi: YONI_NAMES_HI[gYoni],
      groomAttrEn: YONI_NAMES_EN[gYoni],
      status: yoniPts >= 3 ? 'good' : yoniPts >= 1.5 ? 'moderate' : 'dosha',
      noteHi: yoniPts >= 2 ? 'दाम्पत्य सुख व स्वाभाविक स्नेह अनुकूल' : 'अंतरंग सामंजस्य में धैर्य अपेक्षित',
      noteEn: yoniPts >= 2 ? 'Supportive physical & emotional compatibility' : 'Mutual understanding needed',
    },
    {
      id: 'maitri',
      nameHi: 'ग्रह मैत्री',
      nameEn: 'Graha Maitri',
      maxPoints: 5,
      points: maitriPts,
      brideAttrHi: `${S.sign(bSign, 'hi')} (${S.planet(bLord, 'hi')})`,
      brideAttrEn: `${S.sign(bSign, 'en')} (${S.planet(bLord, 'en')})`,
      groomAttrHi: `${S.sign(gSign, 'hi')} (${S.planet(gLord, 'hi')})`,
      groomAttrEn: `${S.sign(gSign, 'en')} (${S.planet(gLord, 'en')})`,
      status: maitriPts >= 4 ? 'good' : maitriPts >= 1 ? 'moderate' : 'dosha',
      noteHi: maitriPts >= 4 ? 'मानसिक मैत्री व जीवनदृष्टि उत्कृष्ट' : 'वैचारिक मतभेद संवाद से सुलझाएं',
      noteEn: maitriPts >= 4 ? 'Strong mental harmony & friendship' : 'Bridging differences through dialogue helps',
    },
    {
      id: 'gana',
      nameHi: 'गण कूट',
      nameEn: 'Gana',
      maxPoints: 6,
      points: ganaPts,
      brideAttrHi: GANA_HI[bGana],
      brideAttrEn: GANA_EN[bGana],
      groomAttrHi: GANA_HI[gGana],
      groomAttrEn: GANA_EN[gGana],
      status: ganaPts >= 5 ? 'good' : ganaPts >= 1 ? 'moderate' : 'dosha',
      noteHi: ganaPts >= 5 ? 'स्वभाव व जीवनशैली में श्रेष्ठ सामंजस्य' : 'राक्षस-मनुष्य गण भेद: ग्रह मैत्री बल देखें',
      noteEn: ganaPts >= 5 ? 'Compatible daily temperament & lifestyle' : 'Gana difference requires emotional patience',
    },
    {
      id: 'bhakoot',
      nameHi: 'भकूट कूट',
      nameEn: 'Bhakoot',
      maxPoints: 7,
      points: bhakootPts,
      brideAttrHi: S.sign(bSign, 'hi'),
      brideAttrEn: S.sign(bSign, 'en'),
      groomAttrHi: S.sign(gSign, 'hi'),
      groomAttrEn: S.sign(gSign, 'en'),
      status: !bhakootDoshaPresent ? 'good' : bhakootCancelled ? 'cancelled' : 'dosha',
      noteHi: bhakootReasonHi,
      noteEn: bhakootReasonEn,
    },
    {
      id: 'nadi',
      nameHi: 'नाड़ी कूट',
      nameEn: 'Nadi',
      maxPoints: 8,
      points: nadiPts,
      brideAttrHi: NADI_HI[bNadi],
      brideAttrEn: NADI_EN[bNadi],
      groomAttrHi: NADI_HI[gNadi],
      groomAttrEn: NADI_EN[gNadi],
      status: !nadiDoshaPresent ? 'good' : nadiCancelled ? 'cancelled' : 'dosha',
      noteHi: nadiReasonHi,
      noteEn: nadiReasonEn,
    },
  ];

  const brideManglik = assessPartnerManglik(brideChart);
  const groomManglik = assessPartnerManglik(groomChart);

  let manglikCompatible = true;
  let manglikTitleHi = 'दोनों अमांगलिक — मांगलिक दृष्टि से पूर्णतः अनुकूल';
  let manglikTitleEn = 'Neither Partner Manglik — Fully Compatible';
  let manglikDescHi = 'दोनों कुंडलियों में मंगल दोष नहीं होने से दाम्पत्य जीवन शांत व स्थिर रहेगा।';
  let manglikDescEn = 'Neither chart shows Mangal Dosha; Mars placement supports peaceful marriage.';

  if (brideManglik.isManglik && groomManglik.isManglik) {
    manglikCompatible = true;
    manglikTitleHi = 'दोनों मांगलिक — परस्पर मांगलिक परिहार (शुभ मिलान)';
    manglikTitleEn = 'Both Partners Manglik — Balanced & Cancelled';
    manglikDescHi = 'वधू एवं वर दोनों की कुंडली में मांगलिक योग होने से मंगल का तीव्र प्रभाव परस्पर संतुलित हो जाता है।';
    manglikDescEn = 'Because both Bride and Groom have Manglik placement, the Mars intensity mutually cancels out.';
  } else if (brideManglik.isManglik !== groomManglik.isManglik) {
    const affected = brideManglik.isManglik ? brideManglik : groomManglik;
    const whoHi = brideManglik.isManglik ? 'वधू' : 'वर';
    const whoEn = brideManglik.isManglik ? 'Bride' : 'Groom';
    if (affected.ownExceptionsHi.length > 0 || affected.severity === 'anshik') {
      manglikCompatible = true;
      manglikTitleHi = `${whoHi} आंशिक मांगलिक — शास्त्रीय अपवाद से दोष न्यून`;
      manglikTitleEn = `${whoEn} Partial Manglik — Mitigated by Exceptions`;
      manglikDescHi = affected.ownExceptionsHi.join(' ') || 'लग्न या चंद्र से आंशिक मांगलिक होने के कारण कुंभ विवाह/मंगल शांति उपाय उपरांत विवाह अनुकूल है।';
      manglikDescEn = affected.ownExceptionsEn.join(' ') || 'Partial Manglik effect is manageable with standard Vedic Mars harmony remedies.';
    } else {
      manglikCompatible = false;
      manglikTitleHi = `असमान मांगलिक स्थिति — केवल ${whoHi} पूर्ण मांगलिक`;
      manglikTitleEn = `Manglik Mismatch — Only ${whoEn} is Strongly Manglik`;
      manglikDescHi = `${whoHi} की कुंडली में लग्न व चंद्र दोनों से मांगलिक दोष है जबकि जीवनसाथी अमांगलिक हैं। विवाह से पूर्व घट/पीपल विवाह व मंगल शांति आवश्यक है।`;
      manglikDescEn = `Only the ${whoEn} has full Manglik placement while the partner does not. Consult a Vedic astrologer for Mars remedies before proceeding.`;
    }
  }

  let verdictLevel: VivahMilanResult['verdictLevel'] = 'madhyam';
  let verdictTitleHi = 'मध्यम मिलान — कुल कुंडली विवेचना परामर्शित';
  let verdictTitleEn = 'Moderate Match — Holistic Chart Review Advised';
  let verdictDescHi = '';
  let verdictDescEn = '';

  const uncancelledMajorDosha =
    (nadiDoshaPresent && !nadiCancelled) || (bhakootDoshaPresent && !bhakootCancelled);

  if (totalPoints >= 28 && !uncancelledMajorDosha && manglikCompatible) {
    verdictLevel = 'shreshtha';
    verdictTitleHi = `अति श्रेष्ठ गुण मिलान (${totalPoints}/36 गुण)`;
    verdictTitleEn = `Excellent Match (${totalPoints}/36 Gunas)`;
    verdictDescHi = 'अष्टकूट गुण, ग्रह मैत्री व मांगलिक संतुलन अत्यंत शुभ हैं। यह संबंध दीर्घकालिक सुख, समृद्धि और पारिवारिक सौहार्द प्रदान करता है।';
    verdictDescEn = 'Ashtakoot points, planetary friendship, and Manglik balance are highly auspicious for a lasting, harmonious marriage.';
  } else if (totalPoints >= 18 && !uncancelledMajorDosha && manglikCompatible) {
    verdictLevel = 'uttam';
    verdictTitleHi = `उत्तम विवाह मिलान (${totalPoints}/36 गुण)`;
    verdictTitleEn = `Good & Auspicious Match (${totalPoints}/36 Gunas)`;
    verdictDescHi = 'अष्टकूट न्यूनतम सीमा (18 गुण) से ऊपर है और मुख्य दोष संतुलित हैं। सप्तम भाव व नवांश (D9) अनुकूल होने पर विवाह शुभ है।';
    verdictDescEn = 'Score exceeds the 18-point threshold with major doshas resolved or absent. Proceeding after D9 check is auspicious.';
  } else if (totalPoints >= 18 && (uncancelledMajorDosha || !manglikCompatible)) {
    verdictLevel = 'madhyam';
    verdictTitleHi = `गुण पर्याप्त (${totalPoints}/36), पर दोष-निवारण आवश्यक`;
    verdictTitleEn = `Points Adequate (${totalPoints}/36), Dosha Remedies Required`;
    verdictDescHi = 'अष्टकूट अंक ठीक हैं, किंतु अपवाद-रहित नाड़ी/भकूट अथवा मांगलिक अंतर उपस्थित है। दोनों लग्न व नवांश कुंडली मिलाकर उचित शांति उपाय करें।';
    verdictDescEn = 'Guna score is acceptable, but an uncancelled Nadi, Bhakoot, or Manglik factor exists. Perform remedies and cross-check Navamsa.';
  } else {
    verdictLevel = 'savdhani';
    verdictTitleHi = `कम गुण मिलान (${totalPoints}/36 गुण) — विशेष सावधानी`;
    verdictTitleEn = `Low Compatibility Score (${totalPoints}/36) — Caution`;
    verdictDescHi = 'अष्टकूट अंक 18 से कम हैं। विवाह निर्णय से पहले सप्तमेश, शुक्र-गुरु की स्थिति एवं दोनों नवांश (D9) कुंडलियों का विस्तृत परीक्षण कराएं।';
    verdictDescEn = 'Score is below 18 Gunas. Detailed analysis of 7th house, Venus/Jupiter strength, and Navamsa compatibility is strongly advised.';
  }

  return {
    brideChart,
    groomChart,
    totalPoints,
    maxPoints: 36,
    verdictLevel,
    verdictTitleHi,
    verdictTitleEn,
    verdictDescHi,
    verdictDescEn,
    kootas,
    nadiException: {
      present: nadiDoshaPresent,
      cancelled: nadiCancelled,
      doshaNameHi: 'नाड़ी दोष (Nadi Dosha)',
      doshaNameEn: 'Nadi Dosha',
      reasonHi: nadiReasonHi,
      reasonEn: nadiReasonEn,
    },
    bhakootException: {
      present: bhakootDoshaPresent,
      cancelled: bhakootCancelled,
      doshaNameHi: 'भकूट दोष (Bhakoot Dosha)',
      doshaNameEn: 'Bhakoot Dosha',
      reasonHi: bhakootReasonHi,
      reasonEn: bhakootReasonEn,
    },
    brideManglik,
    groomManglik,
    manglikCompatibility: {
      compatible: manglikCompatible,
      titleHi: manglikTitleHi,
      titleEn: manglikTitleEn,
      descHi: manglikDescHi,
      descEn: manglikDescEn,
    },
  };
}
