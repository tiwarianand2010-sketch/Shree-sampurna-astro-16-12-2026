import { norm360, sinD, cosD, atan2D, asinD, acosD, norm24 } from './astro_math';
import { AyanamsaType, ChartData, Place, Planet } from './models';
import { Ephemeris } from './ephemeris';
import { utcOffsetHours } from './timezone';
import { Lang, nakshatraLordOf, signLordOf } from './strings';

export interface Slot {
  key: number;
  start: Date;
  end: Date;
  night: boolean;
}

export interface PanchangData {
  date: Date;
  vara: number; // 0 = Sunday ... 6 = Saturday
  sunrise: Date;
  sunset: Date;
  approxSun: boolean;
  tithi: number; // 1..30
  tithiPercentLeft: number;
  nakshatra: number; // 0..26
  nakshatraPada: number; // 1..4
  nakshatraLord: Planet;
  yoga: number; // 0..26
  karana: number; // 0..59
  moonSign: number; // 1..12
  sunSign: number; // 1..12
  vedicMonthIndex: number; // 0..11 (Chaitra..Phalguna)
  vikramSamvat: number;
  shakaSamvat: number;
  rahuStart: Date;
  rahuEnd: Date;
  yamagandaStart: Date;
  yamagandaEnd: Date;
  gulikaStart: Date;
  gulikaEnd: Date;
  abhijitStart: Date;
  abhijitEnd: Date;
  choghadiya: Slot[];
  hora: Slot[];
  shukla: boolean;
}

export interface SpecialLagnaItem {
  id: string;
  nameHi: string;
  nameEn: string;
  lon: number;
  sign: number;
  degInSign: number;
  house: number;
  descHi: string;
  descEn: string;
}

export function sunEventHours(
  date: Date,
  lat: number,
  lon: number,
  rising: boolean,
  off: number
): number | null {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();

  const n1 = Math.floor((275 * m) / 9);
  const n2 = Math.floor((m + 9) / 12);
  const n3 = 1 + Math.floor((y - 4 * Math.floor(y / 4) + 2) / 3);
  const n = n1 - n2 * n3 + d - 30;

  const lh = lon / 15.0;
  const t = n + ((rising ? 6 : 18) - lh) / 24.0;
  const mAnom = 0.9856 * t - 3.289;
  const l = norm360(
    mAnom + 1.916 * sinD(mAnom) + 0.02 * sinD(2 * mAnom) + 282.634
  );
  const ra = norm360(atan2D(0.91764 * sinD(l), cosD(l))) / 15.0;

  const sd = 0.39782 * sinD(l);
  const cd = cosD(asinD(sd));
  const ch = (cosD(90.833) - sd * sinD(lat)) / (cd * cosD(lat));
  if (Math.abs(ch) > 1) return null;

  let h = rising ? 360.0 - acosD(ch) : acosD(ch);
  h /= 15.0;
  const tt = h + ra - 0.06571 * t - 6.622;
  const ut = norm24(tt - lh);

  return norm24(ut + off);
}

export function computePanchang(
  date: Date,
  place: Place,
  atUtcOverride?: Date,
  ayanamsaType: AyanamsaType = 'lahiri'
): PanchangData {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const day = new Date(y, m, d);
  const dayWallUtcMs = Date.UTC(y, m, d);
  const off = utcOffsetHours(place, new Date(Date.UTC(y, m, d, 12)));

  const rawRise = sunEventHours(day, place.lat, place.lon, true, off);
  const rawSet = sunEventHours(day, place.lat, place.lon, false, off);
  const approx = rawRise === null || rawSet === null;

  const riseH = rawRise ?? 6.0;
  let setH = rawSet ?? 18.0;
  if (setH <= riseH) setH += 24.0;

  const at = (h: number): Date =>
    new Date(dayWallUtcMs + Math.round(h * 60) * 60 * 1000);

  const sunrise = at(riseH);
  const sunset = at(setH);
  const dayLenMs = sunset.getTime() - sunrise.getTime();
  const nightLenMs = 24 * 3600 * 1000 - dayLenMs;

  const evalUtc =
    atUtcOverride ??
    new Date(dayWallUtcMs + Math.round((riseH - off) * 60) * 60 * 1000);

  const t = Ephemeris.tCenturies(evalUtc);
  const ay = Ephemeris.ayanamsa(t, ayanamsaType);
  const sunT = Ephemeris.sunTropical(t);
  const moonT = Ephemeris.moonTropical(t);

  const diff = norm360(moonT - sunT);
  const tithi = Math.floor(diff / 12.0) + 1; // 1..30
  const tithiPercentLeft = Math.max(0, Math.min(100, Math.round((1 - (diff % 12.0) / 12.0) * 100)));
  const karana = Math.floor(diff / 6.0); // 0..59

  const moonS = norm360(moonT - ay);
  const sunS = norm360(sunT - ay);
  const sunSign = Math.floor(sunS / 30.0) + 1; // 1..12

  const nak = Math.floor(moonS / (360.0 / 27.0)) % 27;
  const nakPada = Math.floor((moonS % (360.0 / 27.0)) / (360.0 / 108.0)) + 1;
  const yoga = Math.floor(norm360(moonS + sunS) / (360.0 / 27.0)) % 27;
  const vara = day.getDay(); // 0 = Sunday ... 6 = Saturday

  // Vedic Lunar Month approx from Solar Sign (12=Chaitra, 1=Vaishakha, ... 11=Phalguna)
  const vedicMonthIndex = sunSign === 12 ? 0 : sunSign; // 0=Chaitra..11=Phalguna
  // Vikram Samvat starts around Chaitra (March/April)
  const vikramSamvat = m >= 3 || (m === 2 && d >= 22) ? y + 57 : y + 56;
  const shakaSamvat = m >= 3 || (m === 2 && d >= 22) ? y - 78 : y - 79;

  // Rahu Kaal (Sun=8, Mon=2, Tue=7, Wed=5, Thu=6, Fri=4, Sat=3)
  const rahuPart = [8, 2, 7, 5, 6, 4, 3];
  // Yamaganda (Sun=5, Mon=4, Tue=3, Wed=2, Thu=1, Fri=7, Sat=6)
  const yamaPart = [5, 4, 3, 2, 1, 7, 6];
  // Gulika (Sun=7, Mon=6, Tue=5, Wed=4, Thu=3, Fri=2, Sat=1)
  const gulikaPart = [7, 6, 5, 4, 3, 2, 1];

  const partLenMs = Math.floor(dayLenMs / 8);
  const rs = new Date(sunrise.getTime() + partLenMs * (rahuPart[vara] - 1));
  const re = new Date(rs.getTime() + partLenMs);
  const ys = new Date(sunrise.getTime() + partLenMs * (yamaPart[vara] - 1));
  const ye = new Date(ys.getTime() + partLenMs);
  const gs = new Date(sunrise.getTime() + partLenMs * (gulikaPart[vara] - 1));
  const ge = new Date(gs.getTime() + partLenMs);

  // Abhijit Muhurat (midday ± 24 minutes)
  const mid = new Date(sunrise.getTime() + Math.floor(dayLenMs / 2));
  const halfAbhijitMs = Math.floor(dayLenMs / 30);
  const abhijitStart = new Date(mid.getTime() - halfAbhijitMs);
  const abhijitEnd = new Date(mid.getTime() + halfAbhijitMs);

  // Choghadiya: 0: Udveg, 1: Char, 2: Labh, 3: Amrit, 4: Kaal, 5: Shubh, 6: Rog
  const dayStart = [0, 3, 6, 2, 5, 1, 4];
  const chog: Slot[] = [];
  const dLenMs = Math.floor(dayLenMs / 8);
  const nLenMs = Math.floor(nightLenMs / 8);

  for (let i = 0; i < 8; i++) {
    chog.push({
      key: (dayStart[vara] + i) % 7,
      start: new Date(sunrise.getTime() + dLenMs * i),
      end: new Date(sunrise.getTime() + dLenMs * (i + 1)),
      night: false,
    });
  }

  const nightStart = (dayStart[vara] + 5) % 7;
  for (let i = 0; i < 8; i++) {
    chog.push({
      key: (nightStart + i) % 7,
      start: new Date(sunset.getTime() + nLenMs * i),
      end: new Date(sunset.getTime() + nLenMs * (i + 1)),
      night: true,
    });
  }

  // Hora: Sun, Venus, Mercury, Moon, Saturn, Jupiter, Mars
  const horaOrder = [0, 5, 3, 1, 6, 4, 2];
  const horaStart = [0, 3, 6, 2, 5, 1, 4];
  const hora: Slot[] = [];
  const hdMs = Math.floor(dayLenMs / 12);
  const hndMs = Math.floor(nightLenMs / 12);

  for (let i = 0; i < 12; i++) {
    hora.push({
      key: horaOrder[(horaStart[vara] + i) % 7],
      start: new Date(sunrise.getTime() + hdMs * i),
      end: new Date(sunrise.getTime() + hdMs * (i + 1)),
      night: false,
    });
  }

  for (let i = 0; i < 12; i++) {
    hora.push({
      key: horaOrder[(horaStart[vara] + 12 + i) % 7],
      start: new Date(sunset.getTime() + hndMs * i),
      end: new Date(sunset.getTime() + hndMs * (i + 1)),
      night: true,
    });
  }

  return {
    date: day,
    vara,
    sunrise,
    sunset,
    approxSun: approx,
    tithi,
    tithiPercentLeft,
    nakshatra: nak,
    nakshatraPada: nakPada,
    nakshatraLord: nakshatraLordOf(nak),
    yoga,
    karana,
    moonSign: Math.floor(moonS / 30) + 1,
    sunSign,
    vedicMonthIndex,
    vikramSamvat,
    shakaSamvat,
    rahuStart: rs,
    rahuEnd: re,
    yamagandaStart: ys,
    yamagandaEnd: ye,
    gulikaStart: gs,
    gulikaEnd: ge,
    abhijitStart,
    abhijitEnd,
    choghadiya: chog,
    hora,
    shukla: tithi <= 15,
  };
}

export function vedicMonthName(idx: number, langOrBool: boolean | Lang): string {
  const m: Record<Lang, string[]> = {
    hi: ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'],
    en: ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'],
    bn: ['চৈত্র', 'বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন'],
    mr: ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'],
    gu: ['ચૈત્ર', 'વૈશાખ', 'જેઠ', 'અષાઢ', 'શ્રાવણ', 'ભાદરવો', 'આસો', 'કારતક', 'માગશર', 'પોષ', 'મહા', 'ફાગણ'],
    ta: ['சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி', 'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி'],
    te: ['చైత్రం', 'వైశాఖం', 'జ్యేష్ఠం', 'ఆషాఢం', 'శ్రావణం', 'భాద్రపదం', 'ఆశ్వయుజం', 'కార్తీకం', 'మార్గశిరం', 'పుష్యం', 'మాఘం', 'ఫాల్గుణం'],
    ml: ['ചൈത്രം', 'വൈശാഖം', 'ജ്യേഷ്ഠം', 'ആഷാഢം', 'ശ്രാവണം', 'ഭാദ്രപദം', 'ആശ്വിനം', 'കാർത്തികം', 'മാർഗശീർഷം', 'പൗഷം', 'മാഘം', 'ഫാൽഗുനം'],
    kn: ['ಚೈತ್ರ', 'ವೈಶಾಖ', 'ಜ್ಯೇಷ್ಠ', 'ಆಷಾಢ', 'ಶ್ರಾವಣ', 'ಭಾದ್ರಪದ', 'ಆಶ್ವಯುಜ', 'ಕಾರ್ತಿಕ', 'ಮಾರ್ಗಶಿರ', 'ಪುಷ್ಯ', 'ಮಾಘ', 'ಫಾಲ್ಗುಣ'],
    zh: ['制怛罗月 (Chaitra)', '毗舍佉月 (Vaishakha)', '逝瑟吒月 (Jyeshtha)', '阿沙荼月 (Ashadha)', '室罗伐拿月 (Shravana)', '婆陀罗钵陀月 (Bhadrapada)', '阿湿缚庾阇月 (Ashwin)', '迦剌底迦月 (Kartika)', '末伽始罗月 (Margashirsha)', '报沙月 (Pausha)', '磨祛月 (Magha)', '颇勒गु拿月 (Phalguna)'],
  };
  const lang: Lang = typeof langOrBool === 'boolean' ? (langOrBool ? 'hi' : 'en') : langOrBool;
  const i = ((idx % 12) + 12) % 12;
  return m[lang]?.[i] ?? m.en[i];
}

/**
 * Computes 8 classical Special Lagnas (BPHS Ch. 5 + Jaimini / Tajika traditions)
 */
export function computeSpecialLagnas(
  chart: ChartData,
  place: Place
): SpecialLagnaItem[] {
  // Find Sunrise on birth local date
  const localWall = new Date(chart.utc.getTime() + chart.offsetHours * 3600 * 1000);
  const wallDate = new Date(
    localWall.getUTCFullYear(),
    localWall.getUTCMonth(),
    localWall.getUTCDate()
  );
  const riseH = sunEventHours(wallDate, place.lat, place.lon, true, chart.offsetHours) ?? 6.0;
  const birthLocalH =
    localWall.getUTCHours() +
    localWall.getUTCMinutes() / 60.0 +
    localWall.getUTCSeconds() / 3600.0;

  let hoursSinceSunrise = birthLocalH - riseH;
  if (hoursSinceSunrise < 0) hoursSinceSunrise += 24.0;
  const ghatis = hoursSinceSunrise * 2.5; // 1 hour = 2.5 Ghatis

  // Sun longitude at sunrise
  const riseUtcMs =
    Date.UTC(
      localWall.getUTCFullYear(),
      localWall.getUTCMonth(),
      localWall.getUTCDate()
    ) +
    Math.round((riseH - chart.offsetHours) * 3600 * 1000);
  const riseT = Ephemeris.tCenturies(new Date(riseUtcMs));
  const sunAtSunrise = norm360(
    Ephemeris.sunTropical(riseT) -
      Ephemeris.ayanamsa(riseT, chart.ayanamsaId ?? 'lahiri')
  );

  // 1. Bhava Lagna: 1 sign per 2 hours (5 Ghatis) = 15 deg/hour from Sun at sunrise
  const bhavaLon = norm360(sunAtSunrise + hoursSinceSunrise * 15.0);
  // 2. Hora Lagna: 1 sign per 1 hour (2.5 Ghatis) = 30 deg/hour
  const horaLon = norm360(sunAtSunrise + hoursSinceSunrise * 30.0);
  // 3. Ghati Lagna: 1 sign per 1 Ghati (24 min) = 75 deg/hour
  const ghatiLon = norm360(sunAtSunrise + ghatis * 30.0);

  // 4. Indu Lagna: Kalas of 9th lord from Lagna + 9th lord from Moon -> mod 12 from Moon
  const kalas: Record<Planet, number> = {
    [Planet.sun]: 30,
    [Planet.moon]: 16,
    [Planet.mars]: 6,
    [Planet.mercury]: 8,
    [Planet.jupiter]: 10,
    [Planet.venus]: 12,
    [Planet.saturn]: 1,
    [Planet.rahu]: 0,
    [Planet.ketu]: 0,
  };
  const ninthFromLagnaSign = ((chart.lagnaSign + 8 - 1) % 12) + 1;
  const ninthFromMoonSign = ((chart.planets[Planet.moon].sign + 8 - 1) % 12) + 1;
  const totalKala =
    kalas[signLordOf(ninthFromLagnaSign)] + kalas[signLordOf(ninthFromMoonSign)];
  const rem = totalKala % 12 === 0 ? 12 : totalKala % 12;
  const induSign = ((chart.planets[Planet.moon].sign + rem - 2) % 12) + 1;
  const induLon = (induSign - 1) * 30 + (chart.planets[Planet.moon].degInSign);

  // 5. Sri Lagna: Nakshatra balance of Moon mapped across 12 signs from Lagna
  const nakSpan = 360.0 / 27.0;
  const moonElapsedFrac = (chart.planets[Planet.moon].lon % nakSpan) / nakSpan;
  const sriLon = norm360(chart.lagnaLon + moonElapsedFrac * 360.0);

  // 6. Varnada Lagna (based on odd/even count of Lagna & Hora Lagna)
  const isOddSign = (s: number) => s % 2 === 1;
  const horaSign = Math.floor(horaLon / 30) + 1;
  const c1 = isOddSign(chart.lagnaSign) ? chart.lagnaSign : 13 - chart.lagnaSign;
  const c2 = isOddSign(horaSign) ? horaSign : 13 - horaSign;
  const sumOrDiff =
    isOddSign(chart.lagnaSign) === isOddSign(horaSign)
      ? c1 + c2
      : Math.abs(c1 - c2) || 12;
  const vCount = ((sumOrDiff - 1) % 12) + 1;
  const varnadaSign = isOddSign(chart.lagnaSign) ? vCount : 13 - vCount;
  const varnadaLon = (varnadaSign - 1) * 30 + (chart.lagnaLon % 30);

  // 7. Pranapada Lagna (BPHS Ch. 3): Vighatis / 15 + Sun sign (movable: Sun, fixed: 9th from Sun, dual: 5th from Sun)
  const vighatis = ghatis * 60.0;
  const sunS = chart.planets[Planet.sun].sign;
  const baseShift = sunS % 3 === 1 ? 0 : sunS % 3 === 2 ? 240 : 120; // movable/fixed/dual
  const pranapadaLon = norm360(chart.planets[Planet.sun].lon + baseShift + (vighatis / 15.0) * 30.0);

  // 8. Bhrigu Bindu: Midpoint of Moon & Rahu
  const moonL = chart.planets[Planet.moon].lon;
  const rahuL = chart.planets[Planet.rahu].lon;
  const diffMR = norm360(moonL - rahuL);
  const bhriguLon = norm360(rahuL + diffMR / 2.0);

  const makeItem = (
    id: string,
    nameHi: string,
    nameEn: string,
    lon: number,
    descHi: string,
    descEn: string
  ): SpecialLagnaItem => {
    const sign = Math.floor(lon / 30) + 1;
    const house = (((sign - chart.lagnaSign) % 12 + 12) % 12) + 1;
    return {
      id,
      nameHi,
      nameEn,
      lon,
      sign,
      degInSign: lon % 30,
      house,
      descHi,
      descEn,
    };
  };

  return [
    makeItem('bhava', 'भाव लग्न', 'Bhava Lagna', bhavaLon, 'सामान्य जीवन शक्ति एवं बाह्य प्रभाव का सूचक।', 'Indicates overall vitality and outward personality projection.'),
    makeItem('hora', 'होरा लग्न', 'Hora Lagna', horaLon, 'धन, संपत्ति और आर्थिक समृद्धि का विशेष केंद्र।', 'Key indicator of wealth accumulation and financial flow.'),
    makeItem('ghati', 'घटी लग्न', 'Ghati Lagna', ghatiLon, 'प्रसिद्धि, राजयोग, अधिकार और सामाजिक प्रतिष्ठा।', 'Signifies fame, authority, leadership, and public recognition.'),
    makeItem('indu', 'इन्दु लग्न', 'Indu Lagna', induLon, 'कुबेर-तुल्य धन और वित्तीय उन्नति का सूचक।', 'Classical marker of prosperity and financial abundance.'),
    makeItem('varnada', 'वर्णद लग्न', 'Varnada Lagna', varnadaLon, 'सामाजिक प्रतिष्ठा, कार्य-कौशल और आजीविका।', 'Reflects social standing, career skill, and reputation.'),
    makeItem('sri', 'श्री लग्न', 'Sri Lagna', sriLon, 'महालक्ष्मी कृपा, जीवन सुख और वैभव।', 'Measures overall fortune, harmony, and prosperity.'),
    makeItem('pranapada', 'प्राणपद लग्न', 'Pranapada Lagna', pranapadaLon, 'जीवनी शक्ति, प्राण ऊर्जा और जन्म समय शुद्धता।', 'Represents vital life-force and birth-time rectification.'),
    makeItem('bhrigu', 'भृगु बिन्दु', 'Bhrigu Bindu', bhriguLon, 'राहु और चंद्र का मध्य-बिन्दु; कर्म व भाग्य मोड़।', 'Midpoint of Rahu and Moon; sensitive karmic destiny point.'),
  ];
}

export function getPlaceWallDateStr(place: Place, nowUtc: Date = new Date()): string {
  const off = utcOffsetHours(place, nowUtc);
  const wall = new Date(nowUtc.getTime() + off * 3600 * 1000);
  return `${wall.getUTCFullYear()}-${String(wall.getUTCMonth() + 1).padStart(2, '0')}-${String(
    wall.getUTCDate()
  ).padStart(2, '0')}`;
}

export function findActivePanchangSlots(
  panchang: PanchangData,
  panchangDateStr: string,
  place: Place,
  nowUtc: Date = new Date()
): {
  isToday: boolean;
  placeTodayStr: string;
  activeChoghadiyaIndex: number;
  activeHoraIndex: number;
  activeChoghadiya: Slot | null;
  activeHora: Slot | null;
  placeLocalTimeStr: string;
} {
  const off = utcOffsetHours(place, nowUtc);
  const wallMs = nowUtc.getTime() + off * 3600 * 1000;
  const wall = new Date(wallMs);
  const placeTodayStr = `${wall.getUTCFullYear()}-${String(wall.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}-${String(wall.getUTCDate()).padStart(2, '0')}`;
  const placeLocalTimeStr = `${String(wall.getUTCHours()).padStart(2, '0')}:${String(
    wall.getUTCMinutes()
  ).padStart(2, '0')}`;

  if (panchangDateStr !== placeTodayStr) {
    return {
      isToday: false,
      placeTodayStr,
      activeChoghadiyaIndex: -1,
      activeHoraIndex: -1,
      activeChoghadiya: null,
      activeHora: null,
      placeLocalTimeStr,
    };
  }

  // If current local time is before today's sunrise (e.g. 00:00..05:59), match against the after-midnight night slots (+24h)
  const effectiveWallMs =
    wallMs < panchang.sunrise.getTime() ? wallMs + 24 * 3600 * 1000 : wallMs;

  const activeChoghadiyaIndex = panchang.choghadiya.findIndex(
    (s) => effectiveWallMs >= s.start.getTime() && effectiveWallMs < s.end.getTime()
  );
  const activeHoraIndex = panchang.hora.findIndex(
    (s) => effectiveWallMs >= s.start.getTime() && effectiveWallMs < s.end.getTime()
  );

  return {
    isToday: true,
    placeTodayStr,
    activeChoghadiyaIndex,
    activeHoraIndex,
    activeChoghadiya:
      activeChoghadiyaIndex >= 0 ? panchang.choghadiya[activeChoghadiyaIndex] : null,
    activeHora: activeHoraIndex >= 0 ? panchang.hora[activeHoraIndex] : null,
    placeLocalTimeStr,
  };
}
