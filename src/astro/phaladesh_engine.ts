import { BirthDetails, ChartData, Dignity, Planet } from './models';
import { dignityOf } from './ephemeris';
import { Lang, S, signLordOf } from './strings';
import { tr } from './i18n_ui';
import { DashaPeriod, currentDashaTriplet } from './dasha';
import { SEVEN_PLANETS } from './strength';
import {
  computeExtendedPhaladeshModules,
  ExtendedPhaladeshBundle,
} from './extended_phaladesh_modules';

export interface YogaItem {
  nameHi: string;
  nameEn: string;
  category: 'rajyoga' | 'dhana' | 'special' | 'dosha';
  shloka: string;
  descHi: string;
  descEn: string;
}

export interface DomainPrediction {
  id: string;
  titleHi: string;
  titleEn: string;
  houseNo: number;
  houseLord: Planet;
  lordHouse: number;
  occupants: Planet[];
  shloka: string;
  predictionHi: string;
  predictionEn: string;
  reasonHi: string;
  reasonEn: string;
}

export interface GemstoneRec {
  roleHi: string;
  roleEn: string;
  planet: Planet;
  gemHi: string;
  gemEn: string;
  weight: string;
  metalHi: string;
  metalEn: string;
  fingerHi: string;
  fingerEn: string;
  dayHi: string;
  dayEn: string;
  mantra: string;
}

export interface RemedyItem {
  titleHi: string;
  titleEn: string;
  planet?: Planet;
  shloka: string;
  mantra: string;
  charityHi: string;
  charityEn: string;
}

export interface PhaladeshReport {
  lagnaSign: number;
  lagnaLord: Planet;
  lagnaLordHouse: number;
  moonSign: number;
  moonLord: Planet;
  moonLordHouse: number;
  lagneshShloka: string;
  lagneshMeaningHi: string;
  lagneshMeaningEn: string;
  rashiShloka: string;
  rashiMeaningHi: string;
  rashiMeaningEn: string;
  yogas: YogaItem[];
  domains: DomainPrediction[];
  gemstones: {
    recommended: GemstoneRec[];
    avoidPlanets: Planet[];
    cautionHi: string;
    cautionEn: string;
  };
  remedies: RemedyItem[];
  sadhana40Days: {
    titleHi: string;
    titleEn: string;
    morningHi: string;
    morningEn: string;
    eveningHi: string;
    eveningEn: string;
    weeklyHi: string;
    weeklyEn: string;
  };
  extended: ExtendedPhaladeshBundle;
}

function lordOfHouse(lagnaSign: number, h: number): Planet {
  const sign = ((lagnaSign + h - 2) % 12) + 1;
  return signLordOf(sign);
}

function isBeneficHouse(h: number): boolean {
  return [1, 2, 4, 5, 7, 9, 10, 11].includes(h);
}

function planetListStr(planets: Planet[], lang: Lang): string {
  if (planets.length === 0) return tr(lang, 'कोई नहीं', 'None');
  return planets.map((p) => S.planet(p, lang)).join(', ');
}

export function generatePhaladeshReport(
  chart: ChartData,
  dashaList: DashaPeriod[],
  now: Date = new Date(),
  details?: BirthDetails
): PhaladeshReport {
  const lagnaSign = chart.lagnaSign;
  const lagnaLord = signLordOf(lagnaSign);
  const lagnaLordHouse = chart.houseOf(lagnaLord);
  const moonSign = chart.planets[Planet.moon].sign;
  const moonLord = signLordOf(moonSign);
  const moonLordHouse = chart.houseOf(moonLord);
  const active = currentDashaTriplet(dashaList, now);

  const occupantsOf = (h: number) =>
    Object.values(Planet).filter((p) => chart.houseOf(p) === h);

  // Lagnesh BPHS Shlokas (Ch. 22 Bhavesh Phala)
  const lagneshDb: Record<number, { shloka: string; hi: string; en: string }> = {
    1: {
      shloka: 'लग्नेशे लग्नगे पुंसः सुखी भुजपराक्रमी । मनस्वी चातिचञ्चलो यशस्वी गुणवान् भवेत् ॥',
      hi: 'लग्नेश लग्न भाव में स्थित होकर जातक को आत्मविश्वास, सुदृढ़ स्वास्थ्य, नेतृत्व क्षमता और स्वाभिमानी व्यक्तित्व प्रदान करता है।',
      en: 'Lagnesh placed in the 1st house bestows vitality, self-reliance, natural authority, and strong personal magnetism.',
    },
    2: {
      shloka: 'लग्नेशे धनगे नित्यं सलाभः पण्डितो नरः । सुशीलो धर्मवान् मानी धनधान्यसमन्वितः ॥',
      hi: 'लग्नेश द्वितीय (धन) भाव में होने से जातक वाणी से प्रभावशाली, विद्वान, पारिवारिक मूल्यों का पालक और आर्थिक रूप से संपन्न होता है।',
      en: 'Lagnesh in the 2nd house grants articulate speech, scholarly temperament, family devotion, and steady wealth accumulation.',
    },
    3: {
      shloka: 'लग्नेशे सहजे याते सिंहतुल्यपराक्रमी । सर्वसम्पद्युतो मानी मतिमान् कार्यसाधकः ॥',
      hi: 'लग्नेश तृतीय भाव में स्थित होने पर जातक सिंह के समान पराक्रमी, साहसी, स्व-परिश्रम से उन्नति करने वाला और बुद्धिमान होता है।',
      en: 'Lagnesh in the 3rd house confers lion-like courage, self-made enterprise, communication mastery, and determination.',
    },
    4: {
      shloka: 'लग्नेशे सुखगे नित्यं पितृमातृसुखान्वितः । वाहनैर्बहुभिर्युक्तो गुणसौन्दर्यसंयुतः ॥',
      hi: 'लग्नेश चतुर्थ भाव में होने से माता-पिता का सुख, भूमि, भवन, वाहन और पारिवारिक शांति की सुंदर प्राप्ति होती है।',
      en: 'Lagnesh in the 4th house blesses the native with maternal warmth, property, vehicles, and inner emotional contentment.',
    },
    5: {
      shloka: 'लग्नेशे सुतगे दानी विद्यावान् विनयान्वितः । बुद्धिमान् कीर्तिमान् नित्यं सुतसौख्यसमन्वितः ॥',
      hi: 'लग्नेश पंचम भाव में होने से जातक बुद्धिमान, रचनात्मक, नीतिवान, उच्च शिक्षा प्राप्त तथा सलाहकार प्रकृति का होता है।',
      en: 'Lagnesh in the 5th house grants sharp intellect, creative brilliance, ethical judgment, and recognition for wisdom.',
    },
    6: {
      shloka: 'लग्नेशे रिपुगे धीरः शत्रुहन्ता प्रतापवान् । सेवाकर्मसु संलग्नः रोगारिविजयी भवेत् ॥',
      hi: 'लग्नेश छठे भाव में होने पर जातक संघर्षों से न घबराने वाला, प्रतिस्पर्धा में विजयी और सेवा या चिकित्सा/प्रशासन क्षेत्र में सफल होता है।',
      en: 'Lagnesh in the 6th house gives resilience to overcome rivals, legal or competitive success, and strength in service fields.',
    },
    7: {
      shloka: 'लग्नेशे सप्तमे याते व्यवहारपटुः सुधीः । देशान्तरगतः क्वापि साझेदारीसुखं लभेत् ॥',
      hi: 'लग्नेश सप्तम भाव में होने से जातक व्यवहार-कुशल, साझेदारी व जनसंपर्क में निपुण तथा यात्राओं से उन्नति करने वाला होता है।',
      en: 'Lagnesh in the 7th house fosters diplomatic skill, thriving public partnerships, and growth through travel or collaborations.',
    },
    8: {
      shloka: 'लग्नेशे रन्ध्रगे विद्वान् गूढविद्याविशारदः । संयमी दीर्घजीवी च अनुसन्धानतत्परः ॥',
      hi: 'लग्नेश अष्टम भाव में होने से जातक गहन शोधकर्ता, गूढ़ ज्ञान व रहस्यमयी विषयों का ज्ञाता होता है; नियमित स्वास्थ्य अनुशासन आवश्यक है।',
      en: 'Lagnesh in the 8th house draws the native toward research, occult sciences, and deep transformation; regular health care is advised.',
    },
    9: {
      shloka: 'लग्नेशे धर्मगे पुंसो भाग्यवान् जनवल्लभः । धर्मनिष्ठः पटुर्वाग्मी पुत्रदारधनैर्युतः ॥',
      hi: 'लग्नेश नवम (भाग्य) भाव में होना अत्यंत श्रेष्ठ है — जातक परम भाग्यशाली, धर्मपरायण, गुरु-भक्त, जनप्रिय और दीर्घ यश प्राप्त करता है।',
      en: 'Lagnesh in the 9th house is highly auspicious, granting abundant fortune, spiritual inclination, mentorship, and lasting honor.',
    },
    10: {
      shloka: 'लग्नेशे कर्मगे नित्यं राज्यसम्मानकीर्तिदः । स्वोपार्जितधनप्राप्तिः श्रेष्ठकर्मसु तत्परः ॥',
      hi: 'लग्नेश दशम (कर्म) भाव में होने पर जातक अपने कर्मबल से उच्च पद, राज्य सम्मान, नेतृत्व और व्यावसायिक प्रतिष्ठा अर्जित करता है।',
      en: 'Lagnesh in the 10th house indicates distinguished career achievement, leadership authority, and self-earned social prestige.',
    },
    11: {
      shloka: 'लग्नेशे लाभगे पुंसो बहुलाभधनप्रदः । यशस्वी मित्रसम्पन्नः सर्वकामसमन्वितः ॥',
      hi: 'लग्नेश एकादश (लाभ) भाव में होने से आय के विविध स्रोत बनते हैं, मित्रों का सहयोग मिलता है और महत्वाकांक्षाएं पूर्ण होती हैं।',
      en: 'Lagnesh in the 11th house creates multiple income channels, influential friendships, and fulfillment of major aspirations.',
    },
    12: {
      shloka: 'लग्नेशे व्ययगे दाता परोपकारतत्परः । विदेशवासयोगः स्यात् मोक्षमार्गानुसारकः ॥',
      hi: 'लग्नेश द्वादश भाव में होने पर जातक उदार, दानशील, आध्यात्मिक रुचि वाला तथा जन्मस्थान से दूर या विदेश में सफलता पाने वाला होता है।',
      en: 'Lagnesh in the 12th house nurtures generosity, spiritual depth, and success in foreign lands or behind-the-scenes work.',
    },
  };

  const rashiDb: Record<number, { shloka: string; hi: string; en: string }> = {
    1: { shloka: 'मेषराशिः कुजाधिपः साहसी च प्रतापवान् । पूर्ववासी क्रियाशीलः नेतृत्वगुणसंयुतः ॥', hi: 'मेष राशि अग्नि तत्व व मंगल स्वामित्व वाली है; जातक शीघ्र निर्णय लेने वाला, उत्साही, स्पष्टवादी और अग्रणी होता है।', en: 'Aries Moon (Mars-ruled) gives dynamic initiative, pioneering courage, direct expression, and restless energy.' },
    2: { shloka: 'वृषः शुक्राधिपः सौम्यः स्थिरबुद्धिर्धनान्वितः । कलाप्रियः सत्यवादी भोगसम्पत्समन्वितः ॥', hi: 'वृषभ राशि पृथ्वी तत्व व शुक्र स्वामित्व वाली है; जातक स्थिर बुद्धि, कला व सौंदर्य प्रेमी, विश्वसनीय तथा समृद्धिप्रिय होता है।', en: 'Taurus Moon (Venus-ruled) confers emotional steadiness, artistic refinement, loyalty, and appreciation for comfort.' },
    3: { shloka: 'मिथुनो बुधाधिपः प्राज्ञः चतुरो वाक्पटुः सुधीः । बहुशास्त्ररतो नित्यं संवादकुशलो नरः ॥', hi: 'मिथुन राशि वायु तत्व व बुध स्वामित्व वाली है; जातक तीव्र बुद्धि, वाकपटु, जिज्ञासु और बहुमुखी प्रतिभा का धनी होता है।', en: 'Gemini Moon (Mercury-ruled) bestows quick wit, versatility, strong communication skills, and lifelong curiosity.' },
    4: { shloka: 'कर्कटो चन्द्रमाः स्वामी दयालुः संवेदनशीलः । सत्त्वगुणी जनप्रियः स्मृतिशक्तिसमन्वितः ॥', hi: 'कर्क राशि जल तत्व व चंद्र स्वामित्व वाली है; जातक अत्यंत दयालु, पारिवारिक, भावुक, कल्पनाशील व परोपकारी होता है।', en: 'Cancer Moon (Moon-ruled) creates deep empathy, protective care for family, strong intuition, and emotional depth.' },
    5: { shloka: 'सिंहः सूर्याधिपः सत्त्वी तेजस्वी च पराक्रमी । उदारहृदयो मानी राजतुल्यप्रभाववान् ॥', hi: 'सिंह राशि अग्नि तत्व व सूर्य स्वामित्व वाली है; जातक उदार हृदय, तेजस्वी, आत्मसम्मानी और स्वाभाविक नेतृत्वकर्ता होता है।', en: 'Leo Moon (Sun-ruled) gives magnanimous warmth, dignified pride, creative radiance, and natural command.' },
    6: { shloka: 'कन्या बुधाधिपा राशी सूक्ष्मबुद्धिर्विवेकिनी । गणितज्ञः सुशीला च सेवाकार्यपरायणा ॥', hi: 'कन्या राशि पृथ्वी तत्व व बुध स्वामित्व वाली है; जातक सूक्ष्म विश्लेषक, व्यवस्थित, बुद्धिमान और व्यावहारिक कौशल से युक्त होता है।', en: 'Virgo Moon (Mercury-ruled) nurtures precision, analytical intelligence, practical service, and discernment.' },
    7: { shloka: 'तुला शुक्राधिपा सौम्या न्यायप्रिया समा मतिः । व्यापारकुशला नित्यं मैत्रीभावसमन्विता ॥', hi: 'तुला राशि वायु तत्व व शुक्र स्वामित्व वाली है; जातक न्यायप्रिय, संतुलित, कूटनीतिज्ञ, कलाप्रेमी और व्यवहार-कुशल होता है।', en: 'Libra Moon (Venus-ruled) emphasizes fairness, diplomacy, aesthetic balance, and harmonious social bonds.' },
    8: { shloka: 'वृश्चिको भौमस्वामी च गम्भीरो दृढनिश्चयः । रहस्यज्ञः प्रतापवान् स्वकर्मणि दृढव्रतः ॥', hi: 'वृश्चिक राशि जल तत्व व मंगल स्वामित्व वाली है; जातक गंभीर, दृढ़निश्चयी, शोधकर्ता और संकटों में अडिग रहने वाला होता है।', en: 'Scorpio Moon (Mars-ruled) gives intense determination, investigative depth, resilience, and quiet strength.' },
    9: { shloka: 'धनुर्गुरुस्वामियुता सात्त्विकी धर्मतत्परा । सत्यवाक् शास्त्रनिपुणा उच्चलक्ष्यपरायणा ॥', hi: 'धनु राशि अग्नि तत्व व गुरु स्वामित्व वाली है; जातक दार्शनिक, सत्यनिष्ठ, आशावादी, ज्ञानपिपासु और धर्मपरायण होता है।', en: 'Sagittarius Moon (Jupiter-ruled) inspires philosophical breadth, optimism, honesty, and devotion to higher truth.' },
    10: { shloka: 'मकरः शनिस्वामी च कर्मठः श्रमशीलवान् । धैर्यवान् नीतिनिपुणः क्रमेणोन्नतिदायकः ॥', hi: 'मकर राशि पृथ्वी तत्व व शनि स्वामित्व वाली है; जातक कर्मठ, धैर्यशील, अनुशासित और निरंतर परिश्रम से ऊंचाई छूने वाला होता है।', en: 'Capricorn Moon (Saturn-ruled) confers disciplined endurance, pragmatic ambition, and steady long-term rise.' },
    11: { shloka: 'कुम्भः शनिस्वामियुतः मानवतापरः सुधीः । विचारशीलः स्वतन्त्रश्च नवाचारप्रवर्तकः ॥', hi: 'कुंभ राशि वायु तत्व व शनि स्वामित्व वाली है; जातक मानवतावादी, स्वतंत्र चिंतक, मौलिक विचारों वाला और समाज-हितैषी होता है।', en: 'Aquarius Moon (Saturn-ruled) fosters humanitarian ideals, independent thinking, innovation, and broad vision.' },
    12: { shloka: 'मीनो गुरुस्वामियुतः आध्यात्मिको दयामयः । शान्तचित्तः परोपकारी ज्ञानविज्ञानसंयुतः ॥', hi: 'मीन राशि जल तत्व व गुरु स्वामित्व वाली है; जातक आध्यात्मिक, करुणामय, संवेदनशील, स्वप्नद्रष्टा और सृजनशील होता है।', en: 'Pisces Moon (Jupiter-ruled) brings compassion, spiritual intuition, artistic imagination, and gentle wisdom.' },
  };

  // Detect Yogas & Doshas
  const yogas: YogaItem[] = [];
  const moonH = chart.houseOf(Planet.moon);
  const jupH = chart.houseOf(Planet.jupiter);
  const sunH = chart.houseOf(Planet.sun);
  const merH = chart.houseOf(Planet.mercury);
  const marH = chart.houseOf(Planet.mars);
  const venH = chart.houseOf(Planet.venus);
  const satH = chart.houseOf(Planet.saturn);

  // 1. Gajakesari Yoga
  const diffJM = (((jupH - moonH) % 12) + 12) % 12;
  if ([0, 3, 6, 9].includes(diffJM)) {
    yogas.push({
      nameHi: 'गजकेसरी योग (राजयोग)',
      nameEn: 'Gajakesari Yoga',
      category: 'rajyoga',
      shloka: 'चन्द्रात् केन्द्रगते देवगुरौ शशाङ्काद्यो गजकेसरीति । (बृ.प.हो.शा. अ. १४)',
      descHi: `गुरु (भाव ${jupH}) चंद्रमा (भाव ${moonH}) से केंद्र में स्थित हैं। यह योग प्रखर बुद्धि, सम्मान, उदार चरित्र और दीर्घकालिक यश प्रदान करता है।`,
      descEn: `Jupiter (House ${jupH}) is in a Kendra from Moon (House ${moonH}), granting wisdom, dignity, wealth, and lasting reputation.`,
    });
  }

  // 2. Budhaditya Yoga
  if (sunH === merH) {
    yogas.push({
      nameHi: 'बुधादित्य योग (विवेक व निपुणता)',
      nameEn: 'Budhaditya Yoga',
      category: 'special',
      shloka: 'रविबुधसंयोगे नरो विद्वान् सुशीलवान् । प्रसिद्धिं कार्यकौशल्यं लभते नात्र संशयः ॥',
      descHi: `सूर्य और बुध भाव ${sunH} में युति कर रहे हैं। यह योग बौद्धिक तीक्ष्णता, लेखन-प्रबंधन कौशल और प्रशासनिक दक्षता देता है।`,
      descEn: `Sun and Mercury conjoin in House ${sunH}, sharpening intellect, communication, and analytical capability.`,
    });
  }

  // 3. Pancha Mahapurusha Yogas
  const mahapurushaDefs: { p: Planet; h: number; nameHi: string; nameEn: string }[] = [
    { p: Planet.mars, h: marH, nameHi: 'रुचक महापुरुष योग', nameEn: 'Ruchaka Mahapurusha Yoga' },
    { p: Planet.mercury, h: merH, nameHi: 'भद्र महापुरुष योग', nameEn: 'Bhadra Mahapurusha Yoga' },
    { p: Planet.jupiter, h: jupH, nameHi: 'हंस महापुरुष योग', nameEn: 'Hamsa Mahapurusha Yoga' },
    { p: Planet.venus, h: venH, nameHi: 'मालव्य महापुरुष योग', nameEn: 'Malavya Mahapurusha Yoga' },
    { p: Planet.saturn, h: satH, nameHi: 'शश महापुरुष योग', nameEn: 'Sasa Mahapurusha Yoga' },
  ];
  for (const mp of mahapurushaDefs) {
    const d = dignityOf(mp.p, chart.planets[mp.p].sign);
    if ([1, 4, 7, 10].includes(mp.h) && (d === Dignity.exalted || d === Dignity.own)) {
      yogas.push({
        nameHi: mp.nameHi,
        nameEn: mp.nameEn,
        category: 'rajyoga',
        shloka: 'स्वोच्चस्वक्षेत्रगे केन्द्रे भौमाद्यैः पञ्चकीर्तिताः । महापुरुषयोगास्ते नृपसमानफलप्रदाः ॥',
        descHi: `${S.planet(mp.p, 'hi')} केंद्र भाव (${mp.h}) में उच्च या स्वराशि होकर पञ्चमहापुरुष योग बना रहे हैं, जो उच्च पद और असाधारण सफलता देता है।`,
        descEn: `${S.planet(mp.p, 'en')} is in Kendra (House ${mp.h}) in own or exalted sign, forming a Pancha Mahapurusha Rajyoga.`,
      });
    }
  }

  // 4. Kendra-Trikona Rajyoga (Lord of 9th/5th in 1,4,7,10 or conjunct Lagna/10th Lord)
  const l5 = lordOfHouse(lagnaSign, 5);
  const l9 = lordOfHouse(lagnaSign, 9);
  const l10 = lordOfHouse(lagnaSign, 10);
  if (
    chart.houseOf(l9) === chart.houseOf(l10) ||
    chart.houseOf(l5) === chart.houseOf(lagnaLord) ||
    chart.houseOf(l9) === chart.houseOf(lagnaLord)
  ) {
    yogas.push({
      nameHi: 'केंद्र-त्रिकोण धर्मकर्माधिपति राजयोग',
      nameEn: 'Kendra-Trikona Rajyoga',
      category: 'rajyoga',
      shloka: 'केन्द्रत्रिकोणपतयः सम्बन्धं यान्ति चेन्मिथः । तदा राजयोगः प्रोक्तो महदैश्वर्यदायकः ॥',
      descHi: `लग्नेश (${S.planet(lagnaLord, 'hi')}), पंचमेश (${S.planet(l5, 'hi')}), नवमेश (${S.planet(l9, 'hi')}) एवं दशमेश (${S.planet(l10, 'hi')}) के शुभ संबंध से राजयोग निर्मित हुआ है।`,
      descEn: `Harmonious association among Kendra and Trikona lords (${S.planet(lagnaLord, 'en')}, ${S.planet(l9, 'en')}, ${S.planet(l10, 'en')}) generates strong Rajyoga results.`,
    });
  }

  // 5. Dhana Yoga (2nd & 11th Lords)
  const l2 = lordOfHouse(lagnaSign, 2);
  const l11 = lordOfHouse(lagnaSign, 11);
  if ([1, 2, 5, 9, 10, 11].includes(chart.houseOf(l2)) && [1, 2, 5, 9, 10, 11].includes(chart.houseOf(l11))) {
    yogas.push({
      nameHi: 'धन समृद्धि योग',
      nameEn: 'Dhana Yoga (Wealth Combination)',
      category: 'dhana',
      shloka: 'धनेशलाभेशयुतौ शुभस्थाने व्यवस्थितौ । महद्धनप्रदो योगो जायते नात्र संशयः ॥',
      descHi: `द्वितीयेश (${S.planet(l2, 'hi')}) व एकादशेश (${S.planet(l11, 'hi')}) शुभ भावों में स्थित होकर जीवन में सुदृढ़ धन-संचय का योग बना रहे हैं।`,
      descEn: `2nd Lord (${S.planet(l2, 'en')}) and 11th Lord (${S.planet(l11, 'en')}) are well placed, supporting sustained wealth accumulation.`,
    });
  }

  // 6. Manglik Dosha check (Mars in 1, 2, 4, 7, 8, 12 from Lagna)
  const isManglikRaw = [1, 2, 4, 7, 8, 12].includes(marH);
  const jupAspectsMars =
    jupH === marH || [5, 7, 9].includes((((marH - jupH) % 12 + 12) % 12) + 1);
  const marsOwnOrExalt =
    dignityOf(Planet.mars, chart.planets[Planet.mars].sign) === Dignity.own ||
    dignityOf(Planet.mars, chart.planets[Planet.mars].sign) === Dignity.exalted;

  if (isManglikRaw) {
    const cancelled = jupAspectsMars || marsOwnOrExalt;
    yogas.push({
      nameHi: cancelled ? 'मंगल दोष (स्वतः भंग / परिहार युक्त)' : 'मांगलिक स्थिति (कुज दोष)',
      nameEn: cancelled ? 'Mangal Dosha (Cancelled / Mitigated)' : 'Mangal Dosha Present',
      category: 'dosha',
      shloka: 'लग्ने व्यये च पाताले जामित्रे चाष्टमे कुजे । गुरुणा वीक्षिते वापि स्वोच्चे दोषः प्रणश्यति ॥',
      descHi: cancelled
        ? `मंगल भाव ${marH} में हैं परंतु गुरु की शुभ दृष्टि या स्व/उच्च राशि होने से मंगल दोष का प्रभाव संतुलित (भंग) हो जाता है।`
        : `मंगल भाव ${marH} में स्थित हैं। विवाह से पूर्व उचित गुण-मिलान एवं मंगलवार को हनुमान आराधना लाभप्रद रहती है।`,
      descEn: cancelled
        ? `Mars is in House ${marH}, but Jupiter's aspect or strong dignity cancels harsh Manglik effects.`
        : `Mars occupies House ${marH}. Mindful compatibility matching and Tuesday remedies bring marital smoothness.`,
    });
  }

  // 7. Kaal Sarp check (all 7 planets between Rahu and Ketu)
  const rahuLon = chart.planets[Planet.rahu].lon;
  const ketuLon = chart.planets[Planet.ketu].lon;
  const arcRK = ((ketuLon - rahuLon) % 360 + 360) % 360;
  const allSide1 = SEVEN_PLANETS.every(
    (p) => (((chart.planets[p].lon - rahuLon) % 360 + 360) % 360) <= arcRK
  );
  const allSide2 = SEVEN_PLANETS.every(
    (p) => (((chart.planets[p].lon - ketuLon) % 360 + 360) % 360) <= (360 - arcRK)
  );
  if (allSide1 || allSide2) {
    yogas.push({
      nameHi: 'कालसर्प योग स्थिति',
      nameEn: 'Kaal Sarp Yoga Alignment',
      category: 'dosha',
      shloka: 'राहुकेत्वन्तरे सर्वे ग्रहा यस्य व्यवस्थिताः । तस्य जीवनयात्रायां धैर्यात् सिद्धिः प्रजायते ॥',
      descHi: 'सभी सात ग्रह राहु-केतु अक्ष के एक ओर स्थित हैं। यह योग प्रारंभिक संघर्ष के बाद अचानक बड़ी उपलब्धि और आध्यात्मिक गहराई देता है।',
      descEn: 'All seven planets sit on one side of the Rahu-Ketu axis, bringing intense karmic focus and breakthrough success after patience.',
    });
  }

  // 11 Personalized Domain Predictions
  const domainSpecs: {
    id: string;
    titleHi: string;
    titleEn: string;
    houseNo: number;
    shloka: string;
    goodHi: string;
    modHi: string;
    goodEn: string;
    modEn: string;
  }[] = [
    {
      id: 'personality',
      titleHi: '1. व्यक्तित्व एवं स्वभाव',
      titleEn: '1. Personality & Temperament',
      houseNo: 1,
      shloka: 'तनुभावात् शरीरं च वर्णं चिह्नं बलाबलम् । सुखं दुःखं स्वभावश्च विचिन्त्यं लग्ननायकात् ॥',
      goodHi: 'आपका आत्मबल, व्यक्तित्व प्रभाव और निर्णय क्षमता प्रबल है। लोग आपकी स्पष्टता और स्वाभाविक नेतृत्व का सम्मान करते हैं।',
      modHi: 'आप संवेदनशील और विचारशील हैं; कभी-कभी अधिक सोचने से बचकर आत्मविश्वास को स्थिर रखना लाभकारी रहेगा।',
      goodEn: 'Your self-confidence, personal presence, and leadership qualities stand out naturally.',
      modEn: 'You are reflective and adaptable; staying decisive during stressful phases unlocks stronger self-assurance.',
    },
    {
      id: 'education',
      titleHi: '2. शिक्षा एवं कौशल',
      titleEn: '2. Education & Intellectual Skills',
      houseNo: 5,
      shloka: 'पञ्चमाद् बुद्धिविद्या च नीतिर्ज्ञानं च चिन्तयेत् ।',
      goodHi: 'विश्लेषणात्मक बुद्धि, उच्च अध्ययन और तकनीकी या शास्त्र-ज्ञान में उत्कृष्ट पकड़ प्राप्त होती है।',
      modHi: 'नियमित अभ्यास और एकाग्रता से शिक्षा तथा व्यावसायिक कौशल में क्रमशः श्रेष्ठ सफलता मिलती है।',
      goodEn: 'Strong aptitude for higher learning, analytical subjects, advisory work, and specialized certifications.',
      modEn: 'Structured study habits and mentorship steadily elevate your academic and technical mastery.',
    },
    {
      id: 'career',
      titleHi: '3. करियर एवं पदोन्नति',
      titleEn: '3. Career & Promotions',
      houseNo: 10,
      shloka: 'कर्मस्थानात् पदं मानं राज्यप्रसादमधिकृतम् । व्यवसायप्रवृत्तिश्च दशमेशबलात् फलम् ॥',
      goodHi: 'कार्यक्षेत्र में उच्च पद, प्रशासनिक उत्तरदायित्व और दीर्घकालिक प्रतिष्ठा प्राप्त होने के प्रबल योग हैं।',
      modHi: 'करियर में प्रारंभिक परिश्रम के बाद स्थिर प्रगति व अनुभव आधारित पदोन्नति प्राप्त होती है।',
      goodEn: 'Favorable planetary support for authoritative roles, promotions, and respected professional standing.',
      modEn: 'Persistent diligence and strategic upskilling bring steady career advancement over time.',
    },
    {
      id: 'business',
      titleHi: '4. व्यवसाय एवं उद्यम',
      titleEn: '4. Business & Entrepreneurship',
      houseNo: 7,
      shloka: 'जायास्थानाद् वणिग्वृत्तिं व्यवहारं च साझेदारीम् ।',
      goodHi: 'स्वतंत्र व्यापार, परामर्श या विश्वसनीय साझेदारी से उत्तम लाभ और विस्तार के संकेत हैं।',
      modHi: 'व्यवसाय में लिखित अनुबंध, पारदर्शी लेखा-जोखा और अनुभवी सलाहकार के साथ आगे बढ़ना श्रेष्ठ रहेगा।',
      goodEn: 'Well-suited for client-facing enterprise, consultancy, and balanced commercial partnerships.',
      modEn: 'Clear agreements, prudent risk controls, and careful partner selection ensure smooth business growth.',
    },
    {
      id: 'wealth',
      titleHi: '5. धन, संचय एवं वित्त',
      titleEn: '5. Wealth & Financial Stability',
      houseNo: 2,
      shloka: 'धनाद् वित्तं कुटुम्बं च वाक्सिद्धिं सञ्जयं तथा ।',
      goodHi: 'धन संचय, पैतृक सहयोग और विविध आय स्रोतों से आर्थिक सुरक्षा सुदृढ़ बनी रहती है।',
      modHi: 'आकस्मिक व्यय पर नियंत्रण और अनुशासित दीर्घकालिक निवेश से आर्थिक संतुलन मजबूत रहेगा।',
      goodEn: 'Strong potential for steady savings, family financial backing, and diversified income growth.',
      modEn: 'Disciplined budgeting and long-term asset allocation protect and grow your net worth.',
    },
    {
      id: 'marriage',
      titleHi: '6. विवाह एवं पारिवारिक संबंध',
      titleEn: '6. Marriage & Relationships',
      houseNo: 7,
      shloka: 'सप्तमाद् दारसौख्यं च प्रीतिर्दांपत्यजीवनम् ।',
      goodHi: 'जीवनसाथी समझदार और सहयोगी रहता है; परस्पर सम्मान व संवाद से दांपत्य जीवन सुखमय रहता है।',
      modHi: 'रिश्तों में धैर्य, अहं त्याग और शांत संवाद से वैवाहिक सामंजस्य अत्यंत मधुर बना रहता है।',
      goodEn: 'Supportive partnership with shared values, mutual respect, and steady domestic harmony.',
      modEn: 'Patience, empathetic listening, and mutual compromise keep marital bonds harmonious.',
    },
    {
      id: 'children',
      titleHi: '7. संतान सुख एवं सृजन',
      titleEn: '7. Children & Legacy',
      houseNo: 5,
      shloka: 'पुत्रस्थानात् सुतप्राप्तिं वंशवृद्धिं च पश्यतु ।',
      goodHi: 'संतान गुणवान, बुद्धिमान और परिवार का गौरव बढ़ाने वाली होती है।',
      modHi: 'संतान के स्वास्थ्य व शिक्षा पर स्नेहपूर्ण ध्यान देने से संतोषजनक सुख प्राप्त होता है।',
      goodEn: 'Blessings of intelligent, well-mannered progeny and fulfilling creative legacy.',
      modEn: 'Attentive guidance and patience nurture joyful, rewarding bonds with children.',
    },
    {
      id: 'property',
      titleHi: '8. संपत्ति, भूमि एवं वाहन',
      titleEn: '8. Property, Real Estate & Vehicles',
      houseNo: 4,
      shloka: 'सुखस्थानात् गृहं भूमिं वाहनं मातृसौख्यकम् ।',
      goodHi: 'स्व-अर्जित या पारिवारिक भवन, भूमि-संपत्ति और वाहन सुख के प्रबल योग विद्यमान हैं।',
      modHi: 'संपत्ति क्रय करते समय दस्तावेजों की भली-भांति जांच करने से सुरक्षित स्थायी सुख प्राप्त होता है।',
      goodEn: 'Auspicious indicators for owning a comfortable home, real estate, and reliable vehicles.',
      modEn: 'Careful legal due diligence leads to secure property acquisition over time.',
    },
    {
      id: 'foreign',
      titleHi: '9. विदेश यात्रा एवं प्रवास',
      titleEn: '9. Foreign Travel & Relocation',
      houseNo: 12,
      shloka: 'व्ययस्थानाद् विदेशाश्च दूरयात्राः प्रवासकम् ।',
      goodHi: 'दूर देश की यात्राएं, बहुराष्ट्रीय कार्य या जन्मस्थान से दूर प्रवास में उन्नति के अच्छे अवसर हैं।',
      modHi: 'लघु व कार्य-संबंधित यात्राएं सफल रहती हैं; बड़े प्रवास की योजना सोची-समझी होनी चाहिए।',
      goodEn: 'Strong indications for overseas opportunities, long-distance travel, or cross-border success.',
      modEn: 'Work-related travel brings benefits; plan permanent relocation carefully around favorable Dashas.',
    },
    {
      id: 'health',
      titleHi: '10. स्वास्थ्य एवं जीवन शक्ति',
      titleEn: '10. Health & Vitality',
      houseNo: 6,
      shloka: 'रोगस्थानाद् बलाबलं व्याधिं शत्रून् निरामयम् ।',
      goodHi: 'रोग प्रतिरोधक क्षमता अच्छी रहती है; प्रातःकालीन योग व संतुलित आहार से पूर्ण आरोग्य मिलता है।',
      modHi: 'पाचन, निद्रा और तनाव प्रबंधन पर नियमित ध्यान रखना उत्तम स्वास्थ्य की कुंजी है।',
      goodEn: 'Good baseline vitality and recovery capacity, further strengthened by morning routines.',
      modEn: 'Balanced sleep, digestive care, and stress management safeguard long-term wellness.',
    },
    {
      id: 'spiritual',
      titleHi: '11. आध्यात्मिक विकास एवं धर्म',
      titleEn: '11. Spiritual Growth & Dharma',
      houseNo: 9,
      shloka: 'धर्मस्थानात् तपो भक्तिर्दानं गुरुकृपा तथा ।',
      goodHi: 'ईश्वर भक्ति, सद्गुरु मार्गदर्शन, तीर्थयात्रा और आध्यात्मिक शांति की गहरी अनुभूति होती है।',
      modHi: 'नियमित ध्यान, मंत्र जप और निःस्वार्थ सेवा से आंतरिक शांति व भाग्य का उदय होता है।',
      goodEn: 'Natural inclination toward dharma, sacred wisdom, mentorship, and inner spiritual peace.',
      modEn: 'Daily meditation, mantra discipline, and charitable acts deepen spiritual clarity.',
    },
  ];

  const domains: DomainPrediction[] = domainSpecs.map((ds) => {
    const houseLord = lordOfHouse(lagnaSign, ds.houseNo);
    const lordHouse = chart.houseOf(houseLord);
    const lordDignity = dignityOf(houseLord, chart.planets[houseLord].sign);
    const occupants = occupantsOf(ds.houseNo);
    const hasBeneficOcc = occupants.some((p) =>
      [Planet.jupiter, Planet.venus, Planet.mercury, Planet.moon].includes(p)
    );
    const isStrong =
      isBeneficHouse(lordHouse) ||
      lordDignity === Dignity.exalted ||
      lordDignity === Dignity.own ||
      hasBeneficOcc;

    const lordNameHi = S.planet(houseLord, 'hi');
    const lordNameEn = S.planet(houseLord, 'en');
    const activeDashaHi = `${S.planet(active.maha.lord, 'hi')} महादशा` + (active.antar ? ` / ${S.planet(active.antar.lord, 'hi')} अंतर्दशा` : '');
    const activeDashaEn = `${S.planet(active.maha.lord, 'en')} MD` + (active.antar ? ` / ${S.planet(active.antar.lord, 'en')} AD` : '');

    return {
      id: ds.id,
      titleHi: ds.titleHi,
      titleEn: ds.titleEn,
      houseNo: ds.houseNo,
      houseLord,
      lordHouse,
      occupants,
      shloka: ds.shloka,
      predictionHi: isStrong ? ds.goodHi : ds.modHi,
      predictionEn: isStrong ? ds.goodEn : ds.modEn,
      reasonHi: `भाव ${ds.houseNo} के स्वामी ${lordNameHi} भाव ${lordHouse} में (${S.dignity(lordDignity, 'hi')}) स्थित हैं${
        occupants.length > 0 ? ` तथा भाव में ${planetListStr(occupants, 'hi')} विराजमान हैं` : ''
      }। वर्तमान ${activeDashaHi} इसके फल को सक्रिय कर रही है।`,
      reasonEn: `House ${ds.houseNo} Lord ${lordNameEn} sits in House ${lordHouse} (${S.dignity(lordDignity, 'en')})${
        occupants.length > 0 ? `, with ${planetListStr(occupants, 'en')} occupying the house` : ''
      }. Active ${activeDashaEn} shapes current manifestation.`,
    };
  });

  // Gemstone Recommendations (Trikona Lords: 1st, 5th, 9th)
  const GEM_DB: Record<
    Planet,
    { gemHi: string; gemEn: string; weight: string; metalHi: string; metalEn: string; fingerHi: string; fingerEn: string; dayHi: string; dayEn: string; mantra: string }
  > = {
    [Planet.sun]: { gemHi: 'माणिक्य (Ruby)', gemEn: 'Ruby (Manikya)', weight: '5.25 – 6.25 Ratti', metalHi: 'स्वर्ण / तांबा', metalEn: 'Gold / Copper', fingerHi: 'अनामिका (Ring Finger)', fingerEn: 'Ring Finger', dayHi: 'रविवार प्रातः', dayEn: 'Sunday Morning', mantra: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः' },
    [Planet.moon]: { gemHi: 'मोती (Pearl)', gemEn: 'Natural Pearl (Moti)', weight: '5.25 – 7.25 Ratti', metalHi: 'चांदी', metalEn: 'Silver', fingerHi: 'कनिष्ठा (Little Finger)', fingerEn: 'Little Finger', dayHi: 'सोमवार प्रातः', dayEn: 'Monday Morning', mantra: 'ॐ श्रां श्रीं श्रौं सः चंद्रमसे नमः' },
    [Planet.mars]: { gemHi: 'मूंगा (Red Coral)', gemEn: 'Red Coral (Moonga)', weight: '6.25 – 8.25 Ratti', metalHi: 'स्वर्ण / तांबा', metalEn: 'Gold / Copper', fingerHi: 'अनामिका (Ring Finger)', fingerEn: 'Ring Finger', dayHi: 'मंगलवार प्रातः', dayEn: 'Tuesday Morning', mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः' },
    [Planet.mercury]: { gemHi: 'पन्ना (Emerald)', gemEn: 'Emerald (Panna)', weight: '4.25 – 6.25 Ratti', metalHi: 'स्वर्ण / पंचधातु', metalEn: 'Gold / Panchdhatu', fingerHi: 'कनिष्ठा (Little Finger)', fingerEn: 'Little Finger', dayHi: 'बुधवार प्रातः', dayEn: 'Wednesday Morning', mantra: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः' },
    [Planet.jupiter]: { gemHi: 'पुखराज (Yellow Sapphire)', gemEn: 'Yellow Sapphire (Pukhraj)', weight: '5.25 – 7.25 Ratti', metalHi: 'स्वर्ण', metalEn: 'Gold', fingerHi: 'तर्जनी (Index Finger)', fingerEn: 'Index Finger', dayHi: 'गुरुवार प्रातः', dayEn: 'Thursday Morning', mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः' },
    [Planet.venus]: { gemHi: 'ओपल / हीरा (Opal / Diamond)', gemEn: 'Opal / Diamond', weight: '6.25 Ratti (Opal)', metalHi: 'चांदी / प्लैटिनम', metalEn: 'Silver / White Gold', fingerHi: 'मध्यमा / अनामिका', fingerEn: 'Middle / Ring Finger', dayHi: 'शुक्रवार प्रातः', dayEn: 'Friday Morning', mantra: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः' },
    [Planet.saturn]: { gemHi: 'नीलम (Blue Sapphire - परीक्षण पश्चात)', gemEn: 'Blue Sapphire (After Trial)', weight: '4.25 – 6.25 Ratti', metalHi: 'चांदी / पंचधातु', metalEn: 'Silver / Panchdhatu', fingerHi: 'मध्यमा (Middle Finger)', fingerEn: 'Middle Finger', dayHi: 'शनिवार संध्या', dayEn: 'Saturday Evening', mantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः' },
    [Planet.rahu]: { gemHi: 'गोमेद (Hessonite)', gemEn: 'Hessonite (Gomed)', weight: '6.25 Ratti', metalHi: 'चांदी', metalEn: 'Silver', fingerHi: 'मध्यमा', fingerEn: 'Middle Finger', dayHi: 'शनिवार', dayEn: 'Saturday', mantra: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः' },
    [Planet.ketu]: { gemHi: 'लहसुनिया (Cat’s Eye)', gemEn: 'Cat’s Eye (Lehsunia)', weight: '5.25 Ratti', metalHi: 'चांदी', metalEn: 'Silver', fingerHi: 'मध्यमा', fingerEn: 'Middle Finger', dayHi: 'गुरुवार / मंगलवार', dayEn: 'Thursday / Tuesday', mantra: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः' },
  };

  const trikonaP = Array.from(new Set([lagnaLord, l9, l5]));
  const recommended: GemstoneRec[] = trikonaP.map((p, idx) => ({
    roleHi: idx === 0 ? 'जीवन रत्न (लग्नेश)' : idx === 1 ? 'भाग्य रत्न (नवमेश)' : 'पंचमेश / कारक रत्न',
    roleEn: idx === 0 ? 'Life Stone (Lagnesh)' : idx === 1 ? 'Lucky Stone (9th Lord)' : 'Benefic Stone (5th Lord)',
    planet: p,
    ...GEM_DB[p],
  }));

  const avoidPlanets = Array.from(
    new Set([lordOfHouse(lagnaSign, 6), lordOfHouse(lagnaSign, 8), lordOfHouse(lagnaSign, 12)])
  ).filter((p) => !trikonaP.includes(p));

  const remedies: RemedyItem[] = [
    {
      titleHi: `लग्नेश (${S.planet(lagnaLord, 'hi')}) बल वृद्धि व महामृत्युंजय साधना`,
      titleEn: `Lagnesh (${S.planet(lagnaLord, 'en')}) Empowerment & Mahamrityunjaya`,
      planet: lagnaLord,
      shloka: 'तदोषपरिहारार्थं रुद्रजापं च कारयेत् । महामृत्युञ्जयो मन्त्रः सर्वोपद्रवनाशनः ॥ (बृ.प.हो.शा.)',
      mantra: GEM_DB[lagnaLord].mantra,
      charityHi: `${S.planet(lagnaLord, 'hi')} से संबंधित अन्न-वस्त्र का यथाशक्ति दान एवं प्रातः सूर्य नमस्कार करें।`,
      charityEn: `Practice morning Surya Namaskar and charitable giving aligned with ${S.planet(lagnaLord, 'en')}.`,
    },
    {
      titleHi: `वर्तमान महादशा स्वामी (${S.planet(active.maha.lord, 'hi')}) शांति उपाय`,
      titleEn: `Active Mahadasha Lord (${S.planet(active.maha.lord, 'en')}) Harmony`,
      planet: active.maha.lord,
      shloka: 'दशानाथस्य संतुष्ट्यै जपदानहविः क्रियाः । क्लेशनाशकरी नित्यं सौख्यसम्पत्प्रदायिनी ॥',
      mantra: GEM_DB[active.maha.lord].mantra,
      charityHi: `वर्तमान ${S.planet(active.maha.lord, 'hi')} महादशा के शुभ फल हेतु प्रतिदिन 108 बार उपरोक्त मंत्र का जप करें।`,
      charityEn: `Chant the above mantra 108 times daily to harmonize your active ${S.planet(active.maha.lord, 'en')} Mahadasha.`,
    },
    {
      titleHi: 'पारंपरिक पंच-महायज्ञ एवं दान विधान (BPHS शांति)',
      titleEn: 'Classical BPHS Charity & Spiritual Discipline',
      shloka: 'गोदानं स्वर्णदानं च अन्नदानं विशेषतः । आयुःप्रदं तु सर्वेषां दुःखदारिद्र्यनाशनम् ॥',
      mantra: 'ॐ नमो भगवते वासुदेवाय',
      charityHi: 'जरूरतमंदों को अन्नदान, गौ-सेवा तथा माता-पिता व गुरुजनों का नित्य चरण स्पर्श करें।',
      charityEn: 'Offer food grains to the needy, serve cows/animals, and honor parents and teachers daily.',
    },
  ];

  return {
    lagnaSign,
    lagnaLord,
    lagnaLordHouse,
    moonSign,
    moonLord,
    moonLordHouse,
    lagneshShloka: lagneshDb[lagnaLordHouse]?.shloka ?? lagneshDb[1].shloka,
    lagneshMeaningHi: lagneshDb[lagnaLordHouse]?.hi ?? lagneshDb[1].hi,
    lagneshMeaningEn: lagneshDb[lagnaLordHouse]?.en ?? lagneshDb[1].en,
    rashiShloka: rashiDb[moonSign]?.shloka ?? rashiDb[1].shloka,
    rashiMeaningHi: rashiDb[moonSign]?.hi ?? rashiDb[1].hi,
    rashiMeaningEn: rashiDb[moonSign]?.en ?? rashiDb[1].en,
    yogas,
    domains,
    gemstones: {
      recommended,
      avoidPlanets,
      cautionHi: 'रत्न धारण करने से पूर्व शुद्धता जांचें तथा नीच या 6/8/12वें भाव के स्वामी (अकारक ग्रह) का रत्न बिना विशेषज्ञ परामर्श के न पहनें।',
      cautionEn: 'Verify gem purity and avoid wearing stones of 6th/8th/12th lords or incompatible planets together.',
    },
    remedies,
    sadhana40Days: {
      titleHi: '40-दिवसीय संकल्प साधना एवं उपाय अनुष्ठान',
      titleEn: '40-Day Structured Sadhana & Remedy Protocol',
      morningHi: `प्रातः स्नान के बाद तांबे के लोटे से सूर्य को अर्घ्य दें और ${S.planet(lagnaLord, 'hi')} मंत्र का 1 माला (108 बार) जप करें।`,
      morningEn: `After morning bath, offer water to the Sun and chant 108 repetitions of your Lagnesh (${S.planet(lagnaLord, 'en')}) mantra.`,
      eveningHi: `संध्या समय घी या तिल के तेल का दीपक जलाकर वर्तमान महादशा स्वामी (${S.planet(active.maha.lord, 'hi')}) के 108 मंत्र जप व 10 मिनट मौन ध्यान करें।`,
      eveningEn: `At dusk, light a lamp and recite 108 chants for your active Mahadasha lord (${S.planet(active.maha.lord, 'en')}) followed by 10 minutes of quiet meditation.`,
      weeklyHi: 'सप्ताह में कम से कम एक दिन अन्न, गुड़ या हरे चारे का दान करें और प्रतिदिन 40-दिन ट्रैकर में अपना संकल्प चिह्नित करें।',
      weeklyEn: 'Perform simple food/grain charity at least once a week and mark your daily completion in the 40-day tracker below.',
    },
    extended: computeExtendedPhaladeshModules(chart, dashaList, details),
  };
}
