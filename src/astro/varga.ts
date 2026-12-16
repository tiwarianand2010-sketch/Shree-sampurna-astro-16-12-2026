import { ChartData, Dignity, Planet } from './models';
import { dignityOf } from './ephemeris';
import { signLordOf } from './strings';

export type RashiRelation = 'own' | 'friend' | 'neutral' | 'enemy';

export type FunctionalNature = 'karak' | 'marak' | 'shubh' | 'ashubh' | 'neutral';

export type InnerFunctionalNature = 'shubh' | 'ashubh' | 'neutral';
export type OuterFunctionalRole = 'karak' | 'marak' | null;

export interface DualFunctionalNature {
  inner: InnerFunctionalNature;
  outer: OuterFunctionalRole;
}

export interface ChartPlanetMeta {
  degStr: string;
  symbols: string;
  retro: boolean;
  combust: boolean;
  vargottam: boolean;
  dignity: Dignity;
  rashiRelation: RashiRelation;
  functionalNature: FunctionalNature;
  dualNature: DualFunctionalNature;
}

export interface ChartView {
  lagnaSign: number;
  signs: Record<Planet, number>;
  planetMeta?: Partial<Record<Planet, ChartPlanetMeta>>;
}

export interface DivisionalInfo {
  id: string;
  parts: number;
  nameHi: string;
  nameEn: string;
  descHi: string;
  descEn: string;
  calc: (lon: number) => number;
}

const normDeg = (lon: number) => ((lon % 360.0) + 360.0) % 360.0;

export function vargaSign(lon: number, parts: number): number {
  const norm = normDeg(lon);
  const totalParts = parts * 12;
  const partSize = 360.0 / totalParts;
  const partIndex = Math.floor(norm / partSize);
  return (partIndex % 12) + 1;
}

export function rashiSign(lon: number): number {
  return Math.floor(normDeg(lon) / 30) + 1;
}

export function horaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30); // 0..11
  const deg = norm % 30;
  const isOdd = sign % 2 === 0;
  const isFirstHalf = deg < 15;
  if (isOdd) return isFirstHalf ? 5 : 4; // Leo (5) or Cancer (4)
  return isFirstHalf ? 4 : 5;
}

export function drekkanaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 10);
  return ((sign + part * 4) % 12) + 1;
}

export function chaturthamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 7.5);
  return ((sign + part * 3) % 12) + 1;
}

export function saptamamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const deg = norm % 30;
  const part = Math.floor(deg / (30 / 7));
  const startSign = sign % 2 === 0 ? sign : sign + 6;
  return ((startSign + part) % 12) + 1;
}

export function navamsaSign(lon: number): number {
  return vargaSign(lon, 9);
}

export function dashamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 3);
  const startSign = sign % 2 === 0 ? sign : sign + 8;
  return ((startSign + part) % 12) + 1;
}

export function dwadashamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 2.5);
  return ((sign + part) % 12) + 1;
}

// D16 Shodashamsha: Movable -> Aries(0), Fixed -> Leo(4), Dual -> Sagittarius(8)
export function shodashamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / (30 / 16));
  const start = (sign % 3) * 4;
  return ((start + part) % 12) + 1;
}

// D20 Vimshamsha: Movable -> Aries(0), Fixed -> Sagittarius(8), Dual -> Leo(4)
export function vimshamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 1.5);
  const mod = sign % 3;
  const start = mod === 0 ? 0 : mod === 1 ? 8 : 4;
  return ((start + part) % 12) + 1;
}

// D24 Chaturvimshamsha: Odd -> Leo(4), Even -> Cancer(3)
export function chaturvimshamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 1.25);
  const start = sign % 2 === 0 ? 4 : 3;
  return ((start + part) % 12) + 1;
}

// D27 Saptavimshamsha: Fire->Aries(0), Earth->Cancer(3), Air->Libra(6), Water->Capricorn(9)
export function saptavimshamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / (30 / 27));
  const start = (sign % 4) * 3;
  return ((start + part) % 12) + 1;
}

// D30 Parashari Trimshamsha (unequal degree spans)
export function trimshamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const deg = norm % 30;
  const isOdd = sign % 2 === 0;
  if (isOdd) {
    if (deg < 5) return 1;   // Aries (Mars)
    if (deg < 10) return 11; // Aquarius (Saturn)
    if (deg < 18) return 9;  // Sagittarius (Jupiter)
    if (deg < 25) return 3;  // Gemini (Mercury)
    return 7;                // Libra (Venus)
  } else {
    if (deg < 5) return 2;   // Taurus (Venus)
    if (deg < 12) return 6;  // Virgo (Mercury)
    if (deg < 20) return 12; // Pisces (Jupiter)
    if (deg < 25) return 10; // Capricorn (Saturn)
    return 8;                // Scorpio (Mars)
  }
}

// D40 Khavedamsha: Odd -> Aries(0), Even -> Libra(6)
export function khavedamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / 0.75);
  const start = sign % 2 === 0 ? 0 : 6;
  return ((start + part) % 12) + 1;
}

// D45 Akshavedamsha: Movable -> Aries(0), Fixed -> Leo(4), Dual -> Sagittarius(8)
export function akshavedamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) / (30 / 45));
  const start = (sign % 3) * 4;
  return ((start + part) % 12) + 1;
}

// D60 Shashtiamsha: Start from same sign, ignore sign multiply rule -> (sign + floor(deg * 2)) % 12 + 1
export function shashtiamshaSign(lon: number): number {
  const norm = normDeg(lon);
  const sign = Math.floor(norm / 30);
  const part = Math.floor((norm % 30) * 2);
  return ((sign + part) % 12) + 1;
}

export const kDivisionalCharts: DivisionalInfo[] = [
  {
    id: 'D1',
    parts: 1,
    nameHi: 'D1 — लग्न / राशि चक्र',
    nameEn: 'D1 — Rashi (Lagna)',
    descHi: 'संपूर्ण जीवन, शरीर, स्वभाव, आरोग्य और व्यक्तित्व।',
    descEn: 'Overall life path, physical constitution, temperament, and vitality.',
    calc: rashiSign,
  },
  {
    id: 'D2',
    parts: 2,
    nameHi: 'D2 — होरा चक्र',
    nameEn: 'D2 — Hora',
    descHi: 'धन संचय, समृद्धि और आर्थिक स्थिरता।',
    descEn: 'Accumulated wealth, financial capacity, and prosperity.',
    calc: horaSign,
  },
  {
    id: 'D3',
    parts: 3,
    nameHi: 'D3 — द्रेक्काण चक्र',
    nameEn: 'D3 — Drekkana',
    descHi: 'भाई-बहन, पराक्रम, साहस और सहयोग।',
    descEn: 'Siblings, courage, initiative, and collaborative support.',
    calc: drekkanaSign,
  },
  {
    id: 'D4',
    parts: 4,
    nameHi: 'D4 — चतुर्थांश चक्र',
    nameEn: 'D4 — Chaturthamsha',
    descHi: 'भाग्य, अचल संपत्ति, भूमि, भवन और स्थायी सुख।',
    descEn: 'Fortune, fixed assets, real estate, and domestic happiness.',
    calc: chaturthamshaSign,
  },
  {
    id: 'D7',
    parts: 7,
    nameHi: 'D7 — सप्तमांश चक्र',
    nameEn: 'D7 — Saptamsha',
    descHi: 'संतान सुख, रचनात्मकता और वंश वृद्धि।',
    descEn: 'Progeny, creative legacy, and happiness through children.',
    calc: saptamamshaSign,
  },
  {
    id: 'D9',
    parts: 9,
    nameHi: 'D9 — नवांश चक्र',
    nameEn: 'D9 — Navamsa',
    descHi: 'विवाह, जीवनसाथी, धर्म और ग्रहों का आंतरिक बल।',
    descEn: 'Marriage, spouse, dharma, and inner planetary strength.',
    calc: navamsaSign,
  },
  {
    id: 'D10',
    parts: 10,
    nameHi: 'D10 — दशांश चक्र',
    nameEn: 'D10 — Dasamsa',
    descHi: 'करियर, आजीविका, पदोन्नति और सामाजिक प्रतिष्ठा।',
    descEn: 'Career, profession, authority, promotions, and public status.',
    calc: dashamshaSign,
  },
  {
    id: 'D12',
    parts: 12,
    nameHi: 'D12 — द्वादशांश चक्र',
    nameEn: 'D12 — Dwadasamsa',
    descHi: 'माता-पिता, कुल परंपरा और पूर्वजों का आशीर्वाद।',
    descEn: 'Parents, lineage, heritage, and ancestral blessings.',
    calc: dwadashamshaSign,
  },
  {
    id: 'D16',
    parts: 16,
    nameHi: 'D16 — षोडशांश चक्र',
    nameEn: 'D16 — Shodashamsha',
    descHi: 'वाहन सुख, भौतिक सुविधाएं और मानसिक शांति।',
    descEn: 'Vehicles, luxuries, conveyances, and mental comforts.',
    calc: shodashamshaSign,
  },
  {
    id: 'D20',
    parts: 20,
    nameHi: 'D20 — विंशांश चक्र',
    nameEn: 'D20 — Vimshamsha',
    descHi: 'उपासना, भक्ति, इष्ट कृपा और आध्यात्मिक उन्नति।',
    descEn: 'Worship, devotion, mantra sadhana, and spiritual evolution.',
    calc: vimshamshaSign,
  },
  {
    id: 'D24',
    parts: 24,
    nameHi: 'D24 — चतुर्विंशांश (सिद्धांश)',
    nameEn: 'D24 — Chaturvimshamsha',
    descHi: 'उच्च शिक्षा, विद्या, बौद्धिक कौशल और सिद्धि।',
    descEn: 'Formal education, academic excellence, and knowledge.',
    calc: chaturvimshamshaSign,
  },
  {
    id: 'D27',
    parts: 27,
    nameHi: 'D27 — भांश (सप्तविंशांश)',
    nameEn: 'D27 — Saptavimshamsha',
    descHi: 'शारीरिक बल, सहनशक्ति और स्वास्थ्य क्षमता।',
    descEn: 'Physical vitality, stamina, and core strengths or vulnerabilities.',
    calc: saptavimshamshaSign,
  },
  {
    id: 'D30',
    parts: 30,
    nameHi: 'D30 — त्रिंशांश चक्र',
    nameEn: 'D30 — Trimshamsha',
    descHi: 'कष्ट, बाधा, संघर्ष और उनसे बचाव की क्षमता।',
    descEn: 'Adversities, hidden obstacles, and resilience against misfortune.',
    calc: trimshamshaSign,
  },
  {
    id: 'D40',
    parts: 40,
    nameHi: 'D40 — खवेदांश चक्र',
    nameEn: 'D40 — Khavedamsha',
    descHi: 'मातृकुल संस्कार और शुभ-अशुभ सूक्ष्म परिणाम।',
    descEn: 'Maternal heritage and subtle auspicious/inauspicious tendencies.',
    calc: khavedamshaSign,
  },
  {
    id: 'D45',
    parts: 45,
    nameHi: 'D45 — अक्षवेदांश चक्र',
    nameEn: 'D45 — Akshavedamsha',
    descHi: 'चरित्र, नैतिक आचरण और पितृकुल प्रभाव।',
    descEn: 'Character integrity, ethics, and paternal ancestral traits.',
    calc: akshavedamshaSign,
  },
  {
    id: 'D60',
    parts: 60,
    nameHi: 'D60 — षष्ट्यांश चक्र',
    nameEn: 'D60 — Shashtiamsha',
    descHi: 'पूर्वजन्म के संचित कर्म और सूक्ष्म भाग्य फल।',
    descEn: 'Past-life karmic imprint and finest-grain karmic fruit.',
    calc: shashtiamshaSign,
  },
];

const CHART_COMBUST_ORBS: Partial<Record<Planet, number>> = {
  [Planet.moon]: 12,
  [Planet.mars]: 17,
  [Planet.mercury]: 14,
  [Planet.jupiter]: 11,
  [Planet.venus]: 10,
  [Planet.saturn]: 15,
};

const RASHI_FRIENDS: Record<Planet, Planet[]> = {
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

const RASHI_ENEMIES: Record<Planet, Planet[]> = {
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

export function rashiRelationOf(planet: Planet, sign: number): RashiRelation {
  const lord = signLordOf(sign);
  if (planet === lord || dignityOf(planet, sign) === Dignity.own) {
    return 'own';
  }
  if (RASHI_FRIENDS[planet]?.includes(lord)) return 'friend';
  if (RASHI_ENEMIES[planet]?.includes(lord)) return 'enemy';
  return 'neutral';
}

/**
 * Brihat Parashara Hora Shastra (BPHS Ch. 34) Lagna-specific Dual Functional Nature:
 * - inner: functional nature for the Lagna ('shubh' | 'ashubh' | 'neutral')
 * - outer: special role ('karak' | 'marak' | null)
 */
const BPHS_LAGNA_DUAL_NATURE: Record<number, Partial<Record<Planet, DualFunctionalNature>>> = {
  // 1. Aries (Mesha)
  1: {
    [Planet.mars]: { inner: 'shubh', outer: 'karak' },     // 1, 8 (Lagnesh, Moolatrikona in 1st)
    [Planet.venus]: { inner: 'neutral', outer: 'marak' },  // 2, 7 (Pure Maraka)
    [Planet.sun]: { inner: 'shubh', outer: null },         // 5 (Trikona)
    [Planet.jupiter]: { inner: 'shubh', outer: null },     // 9, 12 (Bhagya Trikona)
    [Planet.mercury]: { inner: 'ashubh', outer: null },    // 3, 6
    [Planet.saturn]: { inner: 'ashubh', outer: null },     // 10, 11 (Trishadaya)
    [Planet.moon]: { inner: 'neutral', outer: null },      // 4 (Kendra, natural benefic)
  },
  // 2. Taurus (Vrishabha)
  2: {
    [Planet.saturn]: { inner: 'shubh', outer: 'karak' },   // 9, 10 (Yogakaraka)
    [Planet.mars]: { inner: 'ashubh', outer: 'marak' },    // 7, 12 (7th Maraka + 12th)
    [Planet.venus]: { inner: 'shubh', outer: null },       // 1, 6 (Lagnesh)
    [Planet.mercury]: { inner: 'shubh', outer: null },     // 2, 5 (5th Trikona, Moolatrikona in 5th)
    [Planet.jupiter]: { inner: 'ashubh', outer: null },    // 8, 11
    [Planet.moon]: { inner: 'ashubh', outer: null },       // 3
    [Planet.sun]: { inner: 'neutral', outer: null },       // 4
  },
  // 3. Gemini (Mithuna)
  3: {
    [Planet.mercury]: { inner: 'shubh', outer: 'karak' },  // 1, 4 (Lagnesh + 4th Kendra)
    [Planet.jupiter]: { inner: 'neutral', outer: 'marak' },// 7, 10 (7th Maraka + Kendradhipati)
    [Planet.venus]: { inner: 'shubh', outer: null },       // 5, 12 (5th Trikona)
    [Planet.mars]: { inner: 'ashubh', outer: null },       // 6, 11
    [Planet.sun]: { inner: 'ashubh', outer: null },        // 3
    [Planet.moon]: { inner: 'neutral', outer: 'marak' },   // 2 (2nd Maraka, BPHS neutral)
    [Planet.saturn]: { inner: 'neutral', outer: null },    // 8, 9 (9th Trikona + 8th)
  },
  // 4. Cancer (Karka)
  4: {
    [Planet.mars]: { inner: 'shubh', outer: 'karak' },     // 5, 10 (Yogakaraka)
    [Planet.saturn]: { inner: 'ashubh', outer: 'marak' },  // 7, 8 (7th Maraka + 8th)
    [Planet.moon]: { inner: 'shubh', outer: null },        // 1 (Lagnesh)
    [Planet.jupiter]: { inner: 'shubh', outer: null },     // 6, 9 (9th Bhagya)
    [Planet.mercury]: { inner: 'ashubh', outer: null },    // 3, 12
    [Planet.venus]: { inner: 'ashubh', outer: null },      // 4, 11
    [Planet.sun]: { inner: 'neutral', outer: 'marak' },    // 2 (2nd Maraka, BPHS friend/neutral)
  },
  // 5. Leo (Simha)
  5: {
    [Planet.mars]: { inner: 'shubh', outer: 'karak' },     // 4, 9 (Yogakaraka)
    [Planet.saturn]: { inner: 'ashubh', outer: 'marak' },  // 6, 7 (7th Maraka + 6th)
    [Planet.mercury]: { inner: 'ashubh', outer: 'marak' }, // 2, 11 (2nd Maraka + 11th)
    [Planet.sun]: { inner: 'shubh', outer: null },         // 1 (Lagnesh)
    [Planet.jupiter]: { inner: 'shubh', outer: null },     // 5, 8 (5th Trikona)
    [Planet.venus]: { inner: 'ashubh', outer: null },      // 3, 10
    [Planet.moon]: { inner: 'neutral', outer: null },      // 12
  },
  // 6. Virgo (Kanya)
  6: {
    [Planet.mercury]: { inner: 'shubh', outer: 'karak' },  // 1, 10 (Lagnesh + 10th Kendra)
    [Planet.jupiter]: { inner: 'neutral', outer: 'marak' },// 4, 7 (7th Maraka + Kendradhipati)
    [Planet.venus]: { inner: 'shubh', outer: null },       // 2, 9 (9th Bhagya)
    [Planet.mars]: { inner: 'ashubh', outer: null },       // 3, 8
    [Planet.moon]: { inner: 'ashubh', outer: null },       // 11
    [Planet.sun]: { inner: 'neutral', outer: null },       // 12
    [Planet.saturn]: { inner: 'neutral', outer: null },    // 5, 6 (5th Trikona + 6th)
  },
  // 7. Libra (Tula)
  7: {
    [Planet.saturn]: { inner: 'shubh', outer: 'karak' },   // 4, 5 (Yogakaraka)
    [Planet.mars]: { inner: 'ashubh', outer: 'marak' },    // 2, 7 (Pure Maraka)
    [Planet.venus]: { inner: 'shubh', outer: null },       // 1, 8 (Lagnesh)
    [Planet.mercury]: { inner: 'shubh', outer: null },     // 9, 12 (9th Bhagya)
    [Planet.jupiter]: { inner: 'ashubh', outer: null },    // 3, 6
    [Planet.sun]: { inner: 'ashubh', outer: null },        // 11
    [Planet.moon]: { inner: 'neutral', outer: null },      // 10
  },
  // 8. Scorpio (Vrishchika)
  8: {
    [Planet.mars]: { inner: 'shubh', outer: 'karak' },     // 1, 6 (Lagnesh)
    [Planet.venus]: { inner: 'ashubh', outer: 'marak' },   // 7, 12 (7th Maraka + 12th)
    [Planet.moon]: { inner: 'shubh', outer: null },        // 9 (9th Bhagya)
    [Planet.jupiter]: { inner: 'shubh', outer: null },     // 2, 5 (5th Trikona)
    [Planet.sun]: { inner: 'shubh', outer: null },         // 10 (Friend of Lagnesh)
    [Planet.mercury]: { inner: 'ashubh', outer: null },    // 8, 11
    [Planet.saturn]: { inner: 'neutral', outer: null },    // 3, 4
  },
  // 9. Sagittarius (Dhanu)
  9: {
    [Planet.jupiter]: { inner: 'shubh', outer: 'karak' },  // 1, 4 (Lagnesh + 4th Kendra)
    [Planet.mercury]: { inner: 'neutral', outer: 'marak' },// 7, 10 (7th Maraka + Kendradhipati)
    [Planet.saturn]: { inner: 'ashubh', outer: 'marak' },  // 2, 3 (2nd Maraka + 3rd)
    [Planet.sun]: { inner: 'shubh', outer: null },         // 9 (9th Bhagya)
    [Planet.mars]: { inner: 'shubh', outer: null },        // 5, 12 (5th Trikona)
    [Planet.venus]: { inner: 'ashubh', outer: null },      // 6, 11
    [Planet.moon]: { inner: 'neutral', outer: null },      // 8 (BPHS exempt/Sama)
  },
  // 10. Capricorn (Makara)
  10: {
    [Planet.venus]: { inner: 'shubh', outer: 'karak' },    // 5, 10 (Yogakaraka)
    [Planet.moon]: { inner: 'neutral', outer: 'marak' },   // 7 (7th Maraka, natural benefic)
    [Planet.saturn]: { inner: 'shubh', outer: null },      // 1, 2 (Lagnesh)
    [Planet.mercury]: { inner: 'shubh', outer: null },     // 6, 9 (9th Bhagya)
    [Planet.mars]: { inner: 'ashubh', outer: null },       // 4, 11
    [Planet.jupiter]: { inner: 'ashubh', outer: null },    // 3, 12
    [Planet.sun]: { inner: 'neutral', outer: null },       // 8 (BPHS exempt/Sama)
  },
  // 11. Aquarius (Kumbha)
  11: {
    [Planet.venus]: { inner: 'shubh', outer: 'karak' },    // 4, 9 (Yogakaraka)
    [Planet.sun]: { inner: 'ashubh', outer: 'marak' },     // 7 (7th Maraka)
    [Planet.jupiter]: { inner: 'ashubh', outer: 'marak' }, // 2, 11 (2nd Maraka + 11th)
    [Planet.saturn]: { inner: 'shubh', outer: null },      // 1, 12 (Lagnesh)
    [Planet.moon]: { inner: 'ashubh', outer: null },       // 6
    [Planet.mars]: { inner: 'ashubh', outer: null },       // 3, 10
    [Planet.mercury]: { inner: 'neutral', outer: null },   // 5, 8
  },
  // 12. Pisces (Meena)
  12: {
    [Planet.jupiter]: { inner: 'shubh', outer: 'karak' },  // 1, 10 (Lagnesh + 10th Kendra)
    [Planet.mercury]: { inner: 'neutral', outer: 'marak' },// 4, 7 (7th Maraka + Kendradhipati)
    [Planet.moon]: { inner: 'shubh', outer: null },        // 5 (5th Trikona)
    [Planet.mars]: { inner: 'shubh', outer: null },        // 2, 9 (9th Bhagya)
    [Planet.venus]: { inner: 'ashubh', outer: null },      // 3, 8
    [Planet.saturn]: { inner: 'ashubh', outer: null },     // 11, 12
    [Planet.sun]: { inner: 'ashubh', outer: null },        // 6
  },
};

export function dualFunctionalNatureForLagna(
  planet: Planet,
  lagnaSign: number,
  chart?: ChartData
): DualFunctionalNature {
  const normLagna = (((lagnaSign - 1) % 12) + 12) % 12 + 1;
  const direct = BPHS_LAGNA_DUAL_NATURE[normLagna]?.[planet];
  if (direct) return direct;

  // Shadow nodes (Rahu / Ketu): BPHS Ch. 34 — evaluate inner nature via house & dispositor
  if (planet === Planet.rahu || planet === Planet.ketu) {
    if (!chart) return { inner: 'ashubh', outer: null };
    const sign = chart.planets[planet].sign;
    const house = chart.houseOf(planet);
    const dispositor = signLordOf(sign);
    const dispDual = BPHS_LAGNA_DUAL_NATURE[normLagna]?.[dispositor];
    const dispGood = dispDual?.outer === 'karak' || dispDual?.inner === 'shubh';
    const dispBad = dispDual?.outer === 'marak' || dispDual?.inner === 'ashubh';
    const isTrikona = house === 1 || house === 5 || house === 9;
    const isKendra = house === 1 || house === 4 || house === 7 || house === 10;

    if ((isTrikona || house === 4 || house === 10) && dispGood) {
      return { inner: 'shubh', outer: null };
    }
    if ((isKendra || isTrikona || house === 11) && !dispBad) {
      return { inner: 'neutral', outer: null };
    }
    return { inner: 'ashubh', outer: null };
  }

  return { inner: 'neutral', outer: null };
}

export function functionalNatureForLagna(
  planet: Planet,
  lagnaSign: number,
  chart?: ChartData
): FunctionalNature {
  const dual = dualFunctionalNatureForLagna(planet, lagnaSign, chart);
  if (dual.outer === 'karak') return 'karak';
  if (dual.outer === 'marak') return 'marak';
  return dual.inner;
}

export function buildPlanetMeta(
  c: ChartData,
  signs: Record<Planet, number>
): Partial<Record<Planet, ChartPlanetMeta>> {
  const sunLon = c.planets[Planet.sun].lon;
  const meta: Partial<Record<Planet, ChartPlanetMeta>> = {};

  for (const p of Object.values(Planet)) {
    const pos = c.planets[p];
    const orb = CHART_COMBUST_ORBS[p];
    let combust = false;
    if (orb !== undefined) {
      let diff = Math.abs(pos.lon - sunLon);
      if (diff > 180) diff = 360 - diff;
      const limit = pos.retro && (p === Planet.mercury || p === Planet.venus) ? orb - 2 : orb;
      combust = diff <= limit;
    }
    const vargottam = pos.sign === navamsaSign(pos.lon);
    const dig = dignityOf(p, signs[p]);
    const rashiRelation = rashiRelationOf(p, signs[p]);
    const dualNature = dualFunctionalNatureForLagna(p, c.lagnaSign, c);
    const functionalNature: FunctionalNature =
      dualNature.outer === 'karak'
        ? 'karak'
        : dualNature.outer === 'marak'
        ? 'marak'
        : dualNature.inner;

    let symbols = '';
    if (pos.retro) symbols += '*';
    if (combust) symbols += '^';
    if (vargottam) symbols += '□';
    if (dig === Dignity.exalted) symbols += '↑';
    else if (dig === Dignity.debilitated) symbols += '↓';

    const d = Math.floor(((pos.degInSign % 30) + 30) % 30);
    meta[p] = {
      degStr: `${String(d).padStart(2, '0')}°`,
      symbols,
      retro: pos.retro,
      combust,
      vargottam,
      dignity: dig,
      rashiRelation,
      functionalNature,
      dualNature,
    };
  }
  return meta;
}

export function lagnaView(c: ChartData): ChartView {
  const signs = {} as Record<Planet, number>;
  for (const p of Object.values(Planet)) {
    signs[p] = c.planets[p].sign;
  }
  return { lagnaSign: c.lagnaSign, signs, planetMeta: buildPlanetMeta(c, signs) };
}

export function moonView(c: ChartData): ChartView {
  const signs = {} as Record<Planet, number>;
  for (const p of Object.values(Planet)) {
    signs[p] = c.planets[p].sign;
  }
  return {
    lagnaSign: c.planets[Planet.moon].sign,
    signs,
    planetMeta: buildPlanetMeta(c, signs),
  };
}

export function navamsaView(c: ChartData): ChartView {
  const signs = {} as Record<Planet, number>;
  for (const p of Object.values(Planet)) {
    signs[p] = navamsaSign(c.planets[p].lon);
  }
  return {
    lagnaSign: navamsaSign(c.lagnaLon),
    signs,
    planetMeta: buildPlanetMeta(c, signs),
  };
}

export function divisionalView(c: ChartData, calc: (lon: number) => number): ChartView {
  const signs = {} as Record<Planet, number>;
  for (const p of Object.values(Planet)) {
    signs[p] = calc(c.planets[p].lon);
  }
  return {
    lagnaSign: calc(c.lagnaLon),
    signs,
    planetMeta: buildPlanetMeta(c, signs),
  };
}

/**
 * Bhava Chalit (Equal Midpoint Bhava System centered on Lagna degree)
 * Returns both the ChartView (with effective Bhava signs) and the shifted planets list.
 */
export function bhavaChalitInfo(c: ChartData): {
  view: ChartView;
  bhavaOf: Record<Planet, number>;
  shiftedPlanets: { planet: Planet; d1House: number; chalitHouse: number }[];
} {
  const bhavaOf = {} as Record<Planet, number>;
  const signs = {} as Record<Planet, number>;
  const shiftedPlanets: { planet: Planet; d1House: number; chalitHouse: number }[] = [];

  for (const p of Object.values(Planet)) {
    const lon = c.planets[p].lon;
    // Distance from (lagnaLon - 15 deg) mod 360 divided by 30
    const diff = normDeg(lon - (c.lagnaLon - 15.0));
    const bhava = Math.floor(diff / 30.0) + 1; // 1..12
    bhavaOf[p] = bhava;
    signs[p] = ((c.lagnaSign + bhava - 2) % 12) + 1;
    const d1House = c.houseOf(p);
    if (d1House !== bhava) {
      shiftedPlanets.push({ planet: p, d1House, chalitHouse: bhava });
    }
  }

  return {
    view: { lagnaSign: c.lagnaSign, signs, planetMeta: buildPlanetMeta(c, signs) },
    bhavaOf,
    shiftedPlanets,
  };
}

export interface ShodashvargaRow {
  key: 'lagna' | Planet;
  signs: Record<string, number>;
  houses: Record<string, number>;
  vimsopakaScore: number; // out of 20
}

const VIMSOPAKA_WEIGHTS: Record<string, number> = {
  D1: 3.5,
  D2: 1.0,
  D3: 1.0,
  D4: 0.5,
  D7: 0.5,
  D9: 3.0,
  D10: 0.5,
  D12: 0.5,
  D16: 2.0,
  D20: 0.5,
  D24: 0.5,
  D27: 0.5,
  D30: 1.0,
  D40: 0.5,
  D45: 0.5,
  D60: 4.0,
}; // Sums to 20.0

export function computeShodashvargaTable(c: ChartData): ShodashvargaRow[] {
  const lagnaSigns: Record<string, number> = {};
  const lagnaHouses: Record<string, number> = {};
  for (const d of kDivisionalCharts) {
    lagnaSigns[d.id] = d.calc(c.lagnaLon);
    lagnaHouses[d.id] = 1;
  }

  const rows: ShodashvargaRow[] = [
    {
      key: 'lagna',
      signs: lagnaSigns,
      houses: lagnaHouses,
      vimsopakaScore: 20,
    },
  ];

  for (const p of Object.values(Planet)) {
    const lon = c.planets[p].lon;
    const signs: Record<string, number> = {};
    const houses: Record<string, number> = {};
    let score = 0;

    for (const d of kDivisionalCharts) {
      const s = d.calc(lon);
      signs[d.id] = s;
      houses[d.id] = (((s - lagnaSigns[d.id]) % 12 + 12) % 12) + 1;

      const dig = dignityOf(p, s);
      const w = VIMSOPAKA_WEIGHTS[d.id] ?? 0;
      let factor = 0.5; // Neutral / Sam
      if (dig === Dignity.own || dig === Dignity.exalted) factor = 1.0;
      else if (dig === Dignity.debilitated) factor = 0.25;
      else if (p === Planet.rahu || p === Planet.ketu) {
        const lord = signLordOf(s);
        const lordDig = dignityOf(lord, c.planets[lord].sign);
        factor = lordDig === Dignity.exalted || lordDig === Dignity.own ? 0.85 : 0.55;
      }
      score += w * factor;
    }

    rows.push({
      key: p,
      signs,
      houses,
      vimsopakaScore: Number(score.toFixed(2)),
    });
  }

  return rows;
}
