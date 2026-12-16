import { BirthDetails, ChartData, Dignity, Place, Planet } from './models';
import { dignityOf } from './ephemeris';
import { DashaPeriod } from './dasha';
import { computeSpecialLagnas } from './panchang';
import { computeShadbalaAndBhavabala, getPlanetCondition, SEVEN_PLANETS } from './strength';
import { navamsaSign, dashamshaSign } from './varga';
import { Lang, S, nakshatraLordOf, signLordOf } from './strings';

/* ===================================================
   SHARED INTERFACES FOR THE 7 NEW PHALADESH MODULES
   =================================================== */

export interface PersonalityEssayReport {
  lagnaSign: number;
  lagnaLord: Planet;
  lagnaLordHouse: number;
  lagnaLordDignity: Dignity;
  moonSign: number;
  moonNakshatra: number;
  moonPada: number;
  navamsaLagnaSign: number;
  strongestD1Planet: Planet;
  strongestD9Planet: Planet;
  ganaHi: string;
  ganaEn: string;
  elementHi: string;
  elementEn: string;
  paragraphsHi: string[];
  paragraphsEn: string[];
  hobbiesHi: string[];
  hobbiesEn: string[];
  strengthsHi: string[];
  strengthsEn: string[];
  weaknessesHi: string[];
  weaknessesEn: string[];
  socialStyleHi: string;
  socialStyleEn: string;
}

export interface NamingGuideReport {
  nakshatraIndex: number;
  nakshatraHi: string;
  nakshatraEn: string;
  pada: number;
  rashiSign: number;
  rashiHi: string;
  rashiEn: string;
  payaHi: string;
  payaEn: string;
  primarySyllableHi: string;
  primarySyllableEn: string;
  allCharanSyllablesHi: string[];
  allCharanSyllablesEn: string[];
  traditionalNamesHi: string[];
  traditionalNamesEn: string[];
  modernNamesHi: string[];
  modernNamesEn: string[];
  luckyNameNumbers: number[];
  auspiciousVowelsHi: string;
  auspiciousVowelsEn: string;
  guidanceHi: string;
  guidanceEn: string;
}

export interface DetailedGemstoneEntry {
  roleHi: string;
  roleEn: string;
  planet: Planet;
  gemHi: string;
  gemEn: string;
  uparatnaHi: string;
  uparatnaEn: string;
  weight: string;
  metalHi: string;
  metalEn: string;
  fingerHi: string;
  fingerEn: string;
  dayHi: string;
  dayEn: string;
  horaHi: string;
  horaEn: string;
  mantra: string;
  purificationVidhiHi: string;
  purificationVidhiEn: string;
  suitabilityHi: string;
  suitabilityEn: string;
}

export interface ProhibitedGemstoneEntry {
  planet: Planet;
  gemHi: string;
  gemEn: string;
  ruledHouses: number[];
  reasonHi: string;
  reasonEn: string;
}

export interface ComprehensiveRatnaReport {
  recommended: DetailedGemstoneEntry[];
  prohibited: ProhibitedGemstoneEntry[];
  generalProtocolHi: string;
  generalProtocolEn: string;
}

export interface WinningSectorItem {
  titleHi: string;
  titleEn: string;
  score: number;
  driverPlanet: Planet;
  reasonHi: string;
  reasonEn: string;
}

export interface CareerDeepDiveReport {
  jobPct: number;
  businessPct: number;
  independentPct: number;
  primaryMode: 'job' | 'business' | 'independent';
  verdictTitleHi: string;
  verdictTitleEn: string;
  verdictSummaryHi: string;
  verdictSummaryEn: string;
  amatyakaraka: Planet;
  d10LagnaSign: number;
  winningSectors: WinningSectorItem[];
  avoidSectorsHi: string[];
  avoidSectorsEn: string[];
}

export interface CareerDirectionReport {
  primaryDirectionHi: string;
  primaryDirectionEn: string;
  secondaryDirectionHi: string;
  secondaryDirectionEn: string;
  basisHi: string;
  basisEn: string;
  relocationMode: 'birthplace' | 'other_city' | 'foreign';
  relocationTitleHi: string;
  relocationTitleEn: string;
  relocationAnalysisHi: string;
  relocationAnalysisEn: string;
  workplaceTraitsHi: string;
  workplaceTraitsEn: string;
}

export interface LongevitySensitivePeriod {
  lord: Planet;
  roleHi: string;
  roleEn: string;
  startAge: number;
  endAge: number;
  dateRange: string;
}

export interface LongevityReport {
  category: 'alpayu' | 'madhyayu' | 'purnayu';
  categoryLabelHi: string;
  categoryLabelEn: string;
  classicalSpanHi: string;
  classicalSpanEn: string;
  horaLagnaSign: number;
  ayushkarakaHouse: number;
  factors: {
    labelHi: string;
    labelEn: string;
    valueHi: string;
    valueEn: string;
  }[];
  marakaPlanets: Planet[];
  sensitivePeriods: LongevitySensitivePeriod[];
  mahamrityunjayaMantra: string;
  remediesHi: string;
  remediesEn: string;
}

export interface AgeHealthBracket {
  ageRange: string;
  phaseTitleHi: string;
  phaseTitleEn: string;
  activeDashasHi: string;
  activeDashasEn: string;
  vulnerableSystemsHi: string;
  vulnerableSystemsEn: string;
  forecastHi: string;
  forecastEn: string;
  preventiveCareHi: string;
  preventiveCareEn: string;
}

export interface HealthTimelineReport {
  constitutionHi: string;
  constitutionEn: string;
  vulnerablePlanets: Planet[];
  ageBrackets: AgeHealthBracket[];
  grahaShantiHealthHi: string;
  grahaShantiHealthEn: string;
}

export interface ExtendedPhaladeshBundle {
  personalityEssay: PersonalityEssayReport;
  namingGuide: NamingGuideReport;
  comprehensiveRatna: ComprehensiveRatnaReport;
  careerDeepDive: CareerDeepDiveReport;
  careerDirection: CareerDirectionReport;
  longevityReport: LongevityReport;
  healthTimeline: HealthTimelineReport;
}

/* ===================================================
   STATIC CLASSICAL REFERENCE DICTIONARIES (27x4 NAKSHATRAS, ETC.)
   =================================================== */

const NAK_SYLLABLES_HI: string[][] = [
  ['चू', 'चे', 'चो', 'ला'],
  ['ली', 'लू', 'ले', 'लो'],
  ['अ', 'ई', 'उ', 'ए'],
  ['ओ', 'वा', 'वी', 'वू'],
  ['वे', 'वो', 'का', 'की'],
  ['कू', 'घ', 'ङ', 'छ'],
  ['के', 'को', 'हा', 'ही'],
  ['हू', 'हे', 'हो', 'डा'],
  ['डी', 'डू', 'डे', 'डो'],
  ['मा', 'मी', 'मू', 'मे'],
  ['मो', 'टा', 'टी', 'टू'],
  ['टे', 'टो', 'पा', 'पी'],
  ['पू', 'ष', 'ण', 'ठ'],
  ['पे', 'पो', 'रा', 'री'],
  ['रू', 'रे', 'रो', 'ता'],
  ['ती', 'तू', 'ते', 'तो'],
  ['ना', 'नी', 'नू', 'ने'],
  ['नो', 'या', 'यी', 'यू'],
  ['ये', 'यो', 'भा', 'भी'],
  ['भू', 'धा', 'फा', 'ढा'],
  ['भे', 'भो', 'जा', 'जी'],
  ['खी', 'खू', 'खे', 'खो'],
  ['गा', 'गी', 'गू', 'गे'],
  ['गो', 'सा', 'सी', 'सू'],
  ['से', 'सो', 'दा', 'दी'],
  ['दू', 'थ', 'झ', 'ञ'],
  ['दे', 'दो', 'चा', 'ची'],
];

const NAK_SYLLABLES_EN: string[][] = [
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

interface NameSuggestionSet {
  tradHi: string[];
  tradEn: string[];
  modHi: string[];
  modEn: string[];
}

// Authentic curated name suggestions indexed by starting syllable (covers every Nakshatra charan sound)
const SYLLABLE_NAME_BANK: Record<string, NameSuggestionSet> = {
  'चू': { tradHi: ['चूडामणि', 'चूड़ावत'], tradEn: ['Chudamani', 'Chudavat'], modHi: ['चूड़ांत', 'चूलिका'], modEn: ['Chudant', 'Chulika'] },
  'चे': { tradHi: ['चेतन', 'चेतना'], tradEn: ['Chetan', 'Chetna'], modHi: ['चेतांश', 'चेतस्वी'], modEn: ['Chetansh', 'Chetasvi'] },
  'चो': { tradHi: ['चोखेलाल', 'चोला'], tradEn: ['Chokhelal', 'Chola'], modHi: ['चोक्ष', 'चोलिका'], modEn: ['Choksh', 'Cholika'] },
  'ला': { tradHi: ['लालित्य', 'लाडली'], tradEn: ['Lalitya', 'Ladli'], modHi: ['लावण्य', 'लावण्या'], modEn: ['Lavanya', 'Lavanya'] },
  'ली': { tradHi: ['लीलाधर', 'लीलावती'], tradEn: ['Leeladhar', 'Leelavati'], modHi: ['लीन', 'लीना'], modEn: ['Leen', 'Leena'] },
  'लू': { tradHi: ['लूणकरण', 'लूनिका'], tradEn: ['Lunkaran', 'Lunika'], modHi: ['लूनम', 'लूनाक्षी'], modEn: ['Lunam', 'Lunakshi'] },
  'ले': { tradHi: ['लेखराज', 'लेखा'], tradEn: ['Lekhraj', 'Lekha'], modHi: ['लेखांग', 'लेखिनी'], modEn: ['Lekhang', 'Lekhini'] },
  'लो': { tradHi: ['लोकेश', 'लोचन'], tradEn: ['Lokesh', 'Lochan'], modHi: ['लोहित', 'लोचना'], modEn: ['Lohit', 'Lochana'] },
  'अ': { tradHi: ['अनिरुद्ध', 'अरुंधती', 'अभिषेक'], tradEn: ['Aniruddha', 'Arundhati', 'Abhishek'], modHi: ['अद्वैत', 'अन्विता', 'आरव'], modEn: ['Advait', 'Anvita', 'Aarav'] },
  'ई': { tradHi: ['ईश्वर', 'ईशानी'], tradEn: ['Ishwar', 'Ishani'], modHi: ['ईशान', 'ईशिता'], modEn: ['Ishaan', 'Ishita'] },
  'उ': { tradHi: ['उदय', 'उमा', 'उत्तम'], tradEn: ['Uday', 'Uma', 'Uttam'], modHi: ['उत्कर्ष', 'उन्नति', 'उर्वी'], modEn: ['Utkarsh', 'Unnati', 'Urvi'] },
  'ए': { tradHi: ['एकनाथ', 'एकता'], tradEn: ['Eknath', 'Ekta'], modHi: ['एकांश', 'एकाक्षी'], modEn: ['Ekansh', 'Ekakshi'] },
  'ओ': { tradHi: ['ओमकार', 'ओजस्वी'], tradEn: ['Omkar', 'Ojasvi'], modHi: ['ओजस', 'ओजस्विनी'], modEn: ['Ojas', 'Ojaswini'] },
  'वा': { tradHi: ['वासुदेव', 'वागीश', 'वाणी'], tradEn: ['Vasudev', 'Vagish', 'Vani'], modHi: ['वामिक', 'वामिका', 'वात्सल्य'], modEn: ['Vamik', 'Vamika', 'Vatsalya'] },
  'वी': { tradHi: ['वीरेंद्र', 'वीणा', 'वीरभद्र'], tradEn: ['Virendra', 'Veena', 'Veerbhadra'], modHi: ['वीर', 'वीरिका', 'विहान'], modEn: ['Veer', 'Veerika', 'Vihaan'] },
  'वू': { tradHi: ['वृंदावन', 'वृषभ'], tradEn: ['Vrindavan', 'Vrishabh'], modHi: ['वृषांक', 'वृंदा'], modEn: ['Vrishank', 'Vrinda'] },
  'वे': { tradHi: ['वेदप्रकाश', 'वेदांत', 'वेदिका'], tradEn: ['Vedprakash', 'Vedant', 'Vedika'], modHi: ['वेदांश', 'वेदश्री'], modEn: ['Vedansh', 'Vedshree'] },
  'वो': { tradHi: ['वोमेश', 'वोमिका'], tradEn: ['Vomesh', 'Vomika'], modHi: ['वोरिश', 'वोमिता'], modEn: ['Vorish', 'Vomita'] },
  'का': { tradHi: ['कार्तिकेय', 'काव्य', 'कामिनी'], tradEn: ['Kartikeya', 'Kavya', 'Kamini'], modHi: ['काव्यांश', 'काव्या', 'कनिष्क'], modEn: ['Kavyansh', 'Kavya', 'Kanishk'] },
  'की': { tradHi: ['कीर्तिमान', 'कीर्ति'], tradEn: ['Kirtiman', 'Kirti'], modHi: ['कीर्तन', 'कीर्तना'], modEn: ['Kirtan', 'Kirtana'] },
  'कू': { tradHi: ['कुलदीप', 'कुमुद', 'कुंज'], tradEn: ['Kuldeep', 'Kumud', 'Kunj'], modHi: ['कुश', 'कुशाग्र', 'कुहू'], modEn: ['Kush', 'Kushagra', 'Kuhu'] },
  'घ': { tradHi: ['घनश्याम', 'घनानंद'], tradEn: ['Ghanshyam', 'Ghananand'], modHi: ['घनतेज', 'घनिष्ठा'], modEn: ['Ghantej', 'Ghanishtha'] },
  'ङ': { tradHi: ['अंगद', 'मंगल', 'गंगाधर'], tradEn: ['Angad', 'Mangal', 'Gangadhar'], modHi: ['अंगिरा', 'गंगेश'], modEn: ['Angira', 'Gangesh'] },
  'छ': { tradHi: ['छत्रपाल', 'छवि'], tradEn: ['Chhatrapal', 'Chhavi'], modHi: ['छत्रेश', 'छविका'], modEn: ['Chhatresh', 'Chhavika'] },
  'के': { tradHi: ['केशव', 'केदार', 'केतकी'], tradEn: ['Keshav', 'Kedar', 'Ketaki'], modHi: ['केयान', 'केया', 'केवल'], modEn: ['Keyaan', 'Keya', 'Keval'] },
  'को': { tradHi: ['कौशल', 'कोमल'], tradEn: ['Kaushal', 'Komal'], modHi: ['कोविद', 'कोशिका'], modEn: ['Kovid', 'Koshika'] },
  'हा': { tradHi: ['हरिहर', 'हार्दिक', 'हारिणी'], tradEn: ['Harihar', 'Hardik', 'Harini'], modHi: ['हर्षित', 'हर्षिता'], modEn: ['Harshit', 'Harshita'] },
  'ही': { tradHi: ['हीरामन', 'हीरा', 'हिमांशु'], tradEn: ['Heeraman', 'Heera', 'Himanshu'], modHi: ['हिरण्य', 'हिया', 'हिमानी'], modEn: ['Hiranya', 'Hiya', 'Himani'] },
  'हू': { tradHi: ['हुकुमचंद', 'हृदयेश'], tradEn: ['Hukumchand', 'Hridayesh'], modHi: ['हृदयांश', 'हृदि'], modEn: ['Hridayansh', 'Hridi'] },
  'हे': { tradHi: ['हेमंत', 'हेमलता', 'हेमराज'], tradEn: ['Hemant', 'Hemlata', 'Hemraj'], modHi: ['हेमांग', 'हेमांशी'], modEn: ['Hemang', 'Hemanshi'] },
  'हो': { tradHi: ['होमेश', 'होत्री'], tradEn: ['Homesh', 'Hotri'], modHi: ['होमिका', 'होशंग'], modEn: ['Homika', 'Hoshang'] },
  'डा': { tradHi: ['डालचंद', 'डाकिनी'], tradEn: ['Dalchand', 'Dakini'], modHi: ['डामर', 'डालिया'], modEn: ['Damar', 'Daliya'] },
  'डी': { tradHi: ['डीगंबर', 'दीपेंद्र'], tradEn: ['Digambar', 'Deependra'], modHi: ['दीक्षांत', 'दीक्षा'], modEn: ['Dikshant', 'Diksha'] },
  'डू': { tradHi: ['डुंगरसिंह', 'दूर्वा'], tradEn: ['Dungarsingh', 'Durva'], modHi: ['दुर्गेश', 'दुर्गिका'], modEn: ['Durgesh', 'Durgika'] },
  'डे': { tradHi: ['देवेंद्र', 'देवकी'], tradEn: ['Devendra', 'Devaki'], modHi: ['देवांश', 'देवांशी'], modEn: ['Devansh', 'Devanshi'] },
  'डो': { tradHi: ['डोलचंद', 'दोला'], tradEn: ['Dolchand', 'Dola'], modHi: ['डोरिश', 'दोहिता'], modEn: ['Dorish', 'Dohita'] },
  'मा': { tradHi: ['माधव', 'मानस', 'माधवी'], tradEn: ['Madhav', 'Manas', 'Madhavi'], modHi: ['मानव', 'मायरा', 'मान्या'], modEn: ['Manav', 'Myra', 'Manya'] },
  'मी': { tradHi: ['मीनाराम', 'मीरा', 'मीनाक्षी'], tradEn: ['Meenaram', 'Meera', 'Meenakshi'], modHi: ['मिहिर', 'मीरांश', 'मिहिका'], modEn: ['Mihir', 'Meeransh', 'Mihika'] },
  'मू': { tradHi: ['मुरलीधर', 'मुकुंद', 'मुक्ता'], tradEn: ['Muralidhar', 'Mukund', 'Mukta'], modHi: ['मुदित', 'मुदिता'], modEn: ['Mudit', 'Mudita'] },
  'मे': { tradHi: ['मेघनाद', 'मेघना', 'मेधा'], tradEn: ['Meghnad', 'Meghna', 'Medha'], modHi: ['मेघांश', 'मेधावी'], modEn: ['Meghansh', 'Medhavi'] },
  'मो': { tradHi: ['मोहन', 'मोहिनी', 'मोरेश्वर'], tradEn: ['Mohan', 'Mohini', 'Moreshwar'], modHi: ['मोहित', 'मोक्षा'], modEn: ['Mohit', 'Moksha'] },
  'टा': { tradHi: ['टंकार', 'ताराचंद'], tradEn: ['Tankar', 'Tarachand'], modHi: ['तानिश', 'तारा'], modEn: ['Tanish', 'Tara'] },
  'टी': { tradHi: ['टीकाराम', 'तीर्थराज'], tradEn: ['Tikaram', 'Tirthraj'], modHi: ['तीर्थ', 'टीना'], modEn: ['Tirth', 'Tina'] },
  'टू': { tradHi: ['टुंडेलाल', 'तुलसीदास'], tradEn: ['Tundelal', 'Tulsidas'], modHi: ['तुषार', 'तुलिका'], modEn: ['Tushar', 'Tulika'] },
  'टे': { tradHi: ['टेकचंद', 'तेजस्वी'], tradEn: ['Tekchand', 'Tejasvi'], modHi: ['तेजस', 'तेजस्विनी'], modEn: ['Tejas', 'Tejaswini'] },
  'टो': { tradHi: ['टोडरमल', 'तोषणी'], tradEn: ['Todarmal', 'Toshani'], modHi: ['तोष', 'तोषिणी'], modEn: ['Tosh', 'Toshini'] },
  'पा': { tradHi: ['पांडुरंग', 'पार्वती', 'पार्थ'], tradEn: ['Pandurang', 'Parvati', 'Parth'], modHi: ['पार्थिव', 'पावनी', 'पाखी'], modEn: ['Parthiv', 'Pavani', 'Pakhi'] },
  'पी': { tradHi: ['पीतांबर', 'पीयूष', 'प्रियंका'], tradEn: ['Pitambar', 'Piyush', 'Priyanka'], modHi: ['पीहू', 'प्रियांश'], modEn: ['Pihu', 'Priyansh'] },
  'पू': { tradHi: ['पूरणमल', 'पूजा', 'पूर्णमासी'], tradEn: ['Puranmal', 'Pooja', 'Purnamasi'], modHi: ['पूर्ण', 'पूर्णिमा', 'पूर्वी'], modEn: ['Purna', 'Purnima', 'Purvi'] },
  'ष': { tradHi: ['षडानन', 'षण्मुख', 'शैलजा'], tradEn: ['Shadanana', 'Shanmukh', 'Shailaja'], modHi: ['शौर्य', 'शनाया'], modEn: ['Shaurya', 'Shanaya'] },
  'ण': { tradHi: ['नारायण', 'नंदिनी', 'प्रणव'], tradEn: ['Narayan', 'Nandini', 'Pranav'], modHi: ['निर्वाण', 'नव्या'], modEn: ['Nirvaan', 'Navya'] },
  'ठ': { tradHi: ['ठाकुरदास', 'ठकुराइन'], tradEn: ['Thakurdas', 'Thakurain'], modHi: ['ठाकुर', 'ठुमरी'], modEn: ['Thakur', 'Thumri'] },
  'पे': { tradHi: ['पेशवा', 'प्रेमचंद', 'प्रेरणा'], tradEn: ['Peshwa', 'Premchand', 'Prerna'], modHi: ['प्रेमांश', 'प्रेक्षा'], modEn: ['Premansh', 'Preksha'] },
  'पो': { tradHi: ['पोहकर', 'पौलोमी'], tradEn: ['Pohkar', 'Paulomi'], modHi: ['पोरस', 'पोषिका'], modEn: ['Poras', 'Poshika'] },
  'रा': { tradHi: ['राघव', 'राधिका', 'राजेंद्र'], tradEn: ['Raghav', 'Radhika', 'Rajendra'], modHi: ['राघवेंद्र', 'राध्या', 'रेयांश'], modEn: ['Raghavendra', 'Radhya', 'Reyansh'] },
  'री': { tradHi: ['रीतेश', 'रीति', 'ऋषभ'], tradEn: ['Ritesh', 'Riti', 'Rishabh'], modHi: ['रियांश', 'रिया', 'ऋतिका'], modEn: ['Riyansh', 'Riya', 'Ritika'] },
  'रू': { tradHi: ['रूपचंद', 'रुक्मिणी', 'रुद्र'], tradEn: ['Roopchand', 'Rukmini', 'Rudra'], modHi: ['रुद्रांश', 'रूही'], modEn: ['Rudransh', 'Ruhi'] },
  'रे': { tradHi: ['रेवतीरमण', 'रेखा', 'रेणुका'], tradEn: ['Revatiraman', 'Rekha', 'Renuka'], modHi: ['रेवांश', 'रेवा'], modEn: ['Revansh', 'Reva'] },
  'रो': { tradHi: ['रोहिताश्व', 'रोहिणी'], tradEn: ['Rohitashva', 'Rohini'], modHi: ['रोहन', 'रोशनी', 'रोनित'], modEn: ['Rohan', 'Roshni', 'Ronit'] },
  'ता': { tradHi: ['तारकेश्वर', 'तारा', 'तानसेन'], tradEn: ['Tarkeshwar', 'Tara', 'Tansen'], modHi: ['तानिष्क', 'तान्या', 'तन्वी'], modEn: ['Tanishk', 'Tanya', 'Tanvi'] },
  'ती': { tradHi: ['तीर्थंकर', 'तीर्था'], tradEn: ['Tirthankar', 'Tirtha'], modHi: ['तीव्र', 'तीर्थांगी'], modEn: ['Teevra', 'Tirthangi'] },
  'तू': { tradHi: ['तुलसीराम', 'तुहिना'], tradEn: ['Tulsiram', 'Tuhina'], modHi: ['तुहिन', 'तूलिका'], modEn: ['Tuhin', 'Tulika'] },
  'ते': { tradHi: ['तेजपाल', 'तेजस्विनी'], tradEn: ['Tejpal', 'Tejaswini'], modHi: ['तेजस', 'तेजल'], modEn: ['Tejas', 'Tejal'] },
  'तो': { tradHi: ['तोषराम', 'तोषी'], tradEn: ['Toshram', 'Toshi'], modHi: ['तोषांक', 'तोशिका'], modEn: ['Toshank', 'Toshika'] },
  'ना': { tradHi: ['नागेंद्र', 'नारायणी', 'नानक'], tradEn: ['Nagendra', 'Narayani', 'Nanak'], modHi: ['नायरा', 'नव्यांश'], modEn: ['Nayra', 'Navyansh'] },
  'नी': { tradHi: ['नीलकंठ', 'नीहारिका', 'नीरज'], tradEn: ['Neelkanth', 'Niharika', 'Neeraj'], modHi: ['नील', 'नीतिका', 'निखिल'], modEn: ['Neel', 'Nitika', 'Nikhil'] },
  'नू': { tradHi: ['नूतनकुमार', 'नूपुर'], tradEn: ['Nutankumar', 'Nupur'], modHi: ['नूतन', 'नूरी'], modEn: ['Nutan', 'Noori'] },
  'ने': { tradHi: ['नेमिनाथ', 'नेहा'], tradEn: ['Neminath', 'Neha'], modHi: ['नेहल', 'नेत्र'], modEn: ['Nehal', 'Netra'] },
  'नो': { tradHi: ['नोनिहाल', 'नौमी'], tradEn: ['Nonihal', 'Naumi'], modHi: ['नोहित', 'नोमिका'], modEn: ['Nohit', 'Nomika'] },
  'या': { tradHi: ['यादवेंद्र', 'यामिनी', 'याज्ञवल्क्य'], tradEn: ['Yadavendra', 'Yamini', 'Yagyavalkya'], modHi: ['याज्ञिक', 'यशस्वी', 'यशिका'], modEn: ['Yagyik', 'Yashasvi', 'Yashika'] },
  'यी': { tradHi: ['योगेंद्र', 'योगिता'], tradEn: ['Yogendra', 'Yogita'], modHi: ['योगेश', 'यितिका'], modEn: ['Yogesh', 'Yitika'] },
  'यू': { tradHi: ['युधिष्ठिर', 'युवराज', 'यूथिका'], tradEn: ['Yudhishthir', 'Yuvraj', 'Yuthika'], modHi: ['युग', 'युक्ता'], modEn: ['Yug', 'Yukta'] },
  'ये': { tradHi: ['येशुदास', 'येरुषा'], tradEn: ['Yeshudas', 'Yerusha'], modHi: ['यश', 'येशा'], modEn: ['Yash', 'Yesha'] },
  'यो': { tradHi: ['योगीश्वर', 'योगमाया'], tradEn: ['Yogeshwar', 'Yogmaya'], modHi: ['योग्या', 'योषित'], modEn: ['Yogya', 'Yoshit'] },
  'भा': { tradHi: ['भास्कर', 'भारती', 'भागीरथ'], tradEn: ['Bhaskar', 'Bharti', 'Bhagirath'], modHi: ['भावेश', 'भाव्या', 'भव्य'], modEn: ['Bhavesh', 'Bhavya', 'Bhavya'] },
  'भी': { tradHi: ['भीष्म', 'भीमसेन'], tradEn: ['Bhishma', 'Bhimsen'], modHi: ['भीमांश', 'भीतिका'], modEn: ['Bhimansh', 'Bhitika'] },
  'भू': { tradHi: ['भूपेंद्र', 'भूमिजा', 'भूषण'], tradEn: ['Bhupendra', 'Bhumija', 'Bhushan'], modHi: ['भूदेव', 'भूमि'], modEn: ['Bhudev', 'Bhumi'] },
  'धा': { tradHi: ['धार्मिक', 'धात्री', 'धनंजय'], tradEn: ['Dharmik', 'Dhatri', 'Dhananjay'], modHi: ['धारव', 'धारा'], modEn: ['Dharav', 'Dhara'] },
  'फा': { tradHi: ['फाल्गुन', 'फाल्गुनी'], tradEn: ['Phalgun', 'Phalguni'], modHi: ['फणेंद्र', 'फाल्गुनिका'], modEn: ['Phanendra', 'Phalgunika'] },
  'ढा': { tradHi: ['ढालसिंह', 'ध्रुव'], tradEn: ['Dhalsingh', 'Dhruv'], modHi: ['ध्रुवांश', 'ध्वनि'], modEn: ['Dhruvansh', 'Dhwani'] },
  'भे': { tradHi: ['भैरव', 'भैरवी'], tradEn: ['Bhairav', 'Bhairavi'], modHi: ['भेदांत', 'भेरिका'], modEn: ['Bhedant', 'Bherika'] },
  'भो': { tradHi: ['भोलानाथ', 'भोजराज'], tradEn: ['Bholanath', 'Bhojraj'], modHi: ['भोमेश', 'भोजिका'], modEn: ['Bhomesh', 'Bhojika'] },
  'जा': { tradHi: ['जानकीरमण', 'जानकी', 'जगदीश'], tradEn: ['Jankiraman', 'Janaki', 'Jagdish'], modHi: ['जाह्नवी', 'जायन'], modEn: ['Janhavi', 'Jayan'] },
  'जी': { tradHi: ['जीवनलाल', 'जीवंती', 'जितेंद्र'], tradEn: ['Jeevanlal', 'Jeevanti', 'Jitendra'], modHi: ['जीवेश', 'जीवा'], modEn: ['Jivesh', 'Jiva'] },
  'खी': { tradHi: ['खींवराज', 'क्षीरजा'], tradEn: ['Kheevraj', 'Ksheeraja'], modHi: ['खिलन', 'खीरा'], modEn: ['Khilan', 'Kheera'] },
  'खू': { tradHi: ['खुशवंत', 'खुशबू'], tradEn: ['Khushwant', 'Khushboo'], modHi: ['खुशाल', 'खुशी'], modEn: ['Khushal', 'Khushi'] },
  'खे': { tradHi: ['खेमचंद', 'खेमराज'], tradEn: ['Khemchand', 'Khemraj'], modHi: ['खेमेश', 'खेमिका'], modEn: ['Khemesh', 'Khemika'] },
  'खो': { tradHi: ['खोखर', 'खोजेश'], tradEn: ['Khokhar', 'Khojesh'], modHi: ['खोमेश', 'खोजिता'], modEn: ['Khomesh', 'Khojita'] },
  'गा': { tradHi: ['गांगेय', 'गायत्री', 'गार्गी'], tradEn: ['Gangeya', 'Gayatri', 'Gargi'], modHi: ['गौरव', 'गाथा'], modEn: ['Gaurav', 'Gatha'] },
  'गी': { tradHi: ['गीतेश', 'गीतांजलि'], tradEn: ['Geetesh', 'Geetanjali'], modHi: ['गीत', 'गीतिका'], modEn: ['Geet', 'Geetika'] },
  'गू': { tradHi: ['गुणेश', 'गुंजन'], tradEn: ['Gunesh', 'Gunjan'], modHi: ['गुरप्रीत', 'गुणी'], modEn: ['Gurpreet', 'Guni'] },
  'गे': { tradHi: ['गेहलोत', 'गौरी'], tradEn: ['Gehlot', 'Gauri'], modHi: ['गेवेश', 'गेशिका'], modEn: ['Gevesh', 'Geshika'] },
  'गो': { tradHi: ['गोविंद', 'गोपिका', 'गोपाल'], tradEn: ['Govind', 'Gopika', 'Gopal'], modHi: ['गौरव', 'गौरांगी'], modEn: ['Gaurav', 'Gaurangi'] },
  'सा': { tradHi: ['साकेत', 'सावित्री', 'सारंग'], tradEn: ['Saket', 'Savitri', 'Sarang'], modHi: ['सार्थक', 'सान्वी', 'सात्विक'], modEn: ['Sarthak', 'Sanvi', 'Satvik'] },
  'सी': { tradHi: ['सीताराम', 'सीता', 'सीमा'], tradEn: ['Sitaram', 'Sita', 'Seema'], modHi: ['सिद्धार्थ', 'सिया'], modEn: ['Siddharth', 'Siya'] },
  'सू': { tradHi: ['सूर्यप्रकाश', 'सूर्या', 'सुदर्शन'], tradEn: ['Suryaprakash', 'Surya', 'Sudarshan'], modHi: ['सूजल', 'सुहानी'], modEn: ['Sujal', 'Suhani'] },
  'से': { tradHi: ['सेवकराम', 'सेवंती'], tradEn: ['Sewakram', 'Sewanti'], modHi: ['सेजल', 'सेवानंद'], modEn: ['Sejal', 'Sewanand'] },
  'सो': { tradHi: ['सोमनाथ', 'सोनाली', 'सोमेश'], tradEn: ['Somnath', 'Sonali', 'Somesh'], modHi: ['सोहम', 'सोनाक्षी'], modEn: ['Soham', 'Sonakshi'] },
  'दा': { tradHi: ['दामोदर', 'दामिनी', 'दाशरथि'], tradEn: ['Damodar', 'Damini', 'Dasharathi'], modHi: ['दक्ष', 'दानिका'], modEn: ['Daksh', 'Danika'] },
  'दी': { tradHi: ['दीपक', 'दीपिका', 'दीनानाथ'], tradEn: ['Deepak', 'Deepika', 'Deenanath'], modHi: ['दीपांशु', 'दिया', 'दीप्ती'], modEn: ['Deepanshu', 'Diya', 'Deepti'] },
  'दू': { tradHi: ['दुर्गादत्त', 'दूर्वा'], tradEn: ['Durgadatt', 'Durva'], modHi: ['दुष्यंत', 'दूर्वांगी'], modEn: ['Dushyant', 'Durvangi'] },
  'थ': { tradHi: ['थावरचंद', 'थरेश'], tradEn: ['Thavarchand', 'Tharesh'], modHi: ['थिरन', 'थायरा'], modEn: ['Thiran', 'Thayra'] },
  'झ': { tradHi: ['झूमरमल', 'झिलमिल'], tradEn: ['Jhumarmal', 'Jhilmil'], modHi: ['झनक', 'झलक'], modEn: ['Jhanak', 'Jhalak'] },
  'ञ': { tradHi: ['ज्ञानेंद्र', 'ज्ञानदा'], tradEn: ['Gyanendra', 'Gyanda'], modHi: ['ज्ञानी', 'ज्ञानवी'], modEn: ['Gyani', 'Gyanvi'] },
  'दे': { tradHi: ['देवव्रत', 'देविका', 'देवदत्त'], tradEn: ['Devavrat', 'Devika', 'Devdatt'], modHi: ['देवांश', 'देविशा'], modEn: ['Devansh', 'Devisha'] },
  'दो': { tradHi: ['दौलतराम', 'दामिनी'], tradEn: ['Daulatram', 'Damini'], modHi: ['दोहित', 'दोला'], modEn: ['Dohit', 'Dola'] },
  'चा': { tradHi: ['चाणक्य', 'चारुदत्त', 'चारु'], tradEn: ['Chanakya', 'Charudatt', 'Charu'], modHi: ['चार्वी', 'चांदनी', 'चार्विक'], modEn: ['Charvi', 'Chandni', 'Charvik'] },
  'ची': { tradHi: ['चिरंजीवी', 'चिनमयी'], tradEn: ['Chiranjeevi', 'Chinmayi'], modHi: ['चिन्मय', 'चिरायु', 'चित्रा'], modEn: ['Chinmay', 'Chirayu', 'Chitra'] },
};

const PLANET_GEM_DETAILS: Record<
  Planet,
  {
    gemHi: string;
    gemEn: string;
    uparatnaHi: string;
    uparatnaEn: string;
    weightBase: number;
    metalHi: string;
    metalEn: string;
    fingerHi: string;
    fingerEn: string;
    dayHi: string;
    dayEn: string;
    horaHi: string;
    horaEn: string;
    mantra: string;
  }
> = {
  [Planet.sun]: {
    gemHi: 'माणिक्य (Ruby)',
    gemEn: 'Natural Ruby (Manikya)',
    uparatnaHi: 'सूर्यकांत मणि / लाल गार्नेट (Sunstone / Red Garnet)',
    uparatnaEn: 'Sunstone / Red Garnet (Tamra-Mani)',
    weightBase: 5.25,
    metalHi: 'स्वर्ण अथवा तांबा',
    metalEn: 'Gold or Copper',
    fingerHi: 'अनामिका (Ring Finger)',
    fingerEn: 'Ring Finger',
    dayHi: 'शुक्ल पक्ष रविवार, प्रातः सूर्योदय के 1 घंटे भीतर',
    dayEn: 'Shukla Paksha Sunday, within 1 hour of sunrise',
    horaHi: 'सूर्य होरा',
    horaEn: 'Surya Hora',
    mantra: 'ॐ ह्रां ह्रीं ह्रौं सः सूर्याय नमः',
  },
  [Planet.moon]: {
    gemHi: 'मोती (Natural Pearl)',
    gemEn: 'Natural South Sea / Basra Pearl',
    uparatnaHi: 'चंद्रकांत मणि (Moonstone)',
    uparatnaEn: 'Moonstone (Chandrakant)',
    weightBase: 6.25,
    metalHi: 'चांदी (शुद्ध रजत)',
    metalEn: 'Pure Silver',
    fingerHi: 'कनिष्ठा (Little Finger)',
    fingerEn: 'Little Finger',
    dayHi: 'शुक्ल पक्ष सोमवार, प्रातः',
    dayEn: 'Shukla Paksha Monday morning',
    horaHi: 'चंद्र होरा',
    horaEn: 'Chandra Hora',
    mantra: 'ॐ श्रां श्रीं श्रौं सः चंद्रमसे नमः',
  },
  [Planet.mars]: {
    gemHi: 'लाल मूंगा (Red Coral)',
    gemEn: 'Italian Red Coral (Moonga)',
    uparatnaHi: 'तामड़ा / रक्तमणि (Carnelian / Red Jasper)',
    uparatnaEn: 'Red Carnelian / Red Onyx',
    weightBase: 7.25,
    metalHi: 'स्वर्ण अथवा तांबा',
    metalEn: 'Gold or Copper',
    fingerHi: 'अनामिका (Ring Finger)',
    fingerEn: 'Ring Finger',
    dayHi: 'शुक्ल पक्ष मंगलवार, प्रातः',
    dayEn: 'Shukla Paksha Tuesday morning',
    horaHi: 'मंगल होरा',
    horaEn: 'Mangal Hora',
    mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः',
  },
  [Planet.mercury]: {
    gemHi: 'पन्ना (Emerald)',
    gemEn: 'Natural Emerald (Panna)',
    uparatnaHi: 'पेरिडॉट / मरगज (Peridot / Green Onyx)',
    uparatnaEn: 'Peridot / Green Tourmaline',
    weightBase: 5.25,
    metalHi: 'स्वर्ण अथवा पंचधातु',
    metalEn: 'Gold or Panchdhatu',
    fingerHi: 'कनिष्ठा (Little Finger)',
    fingerEn: 'Little Finger',
    dayHi: 'शुक्ल पक्ष बुधवार, प्रातः',
    dayEn: 'Shukla Paksha Wednesday morning',
    horaHi: 'बुध होरा',
    horaEn: 'Budh Hora',
    mantra: 'ॐ ब्रां ब्रीं ब्रौं सः बुधाय नमः',
  },
  [Planet.jupiter]: {
    gemHi: 'पुखराज (Yellow Sapphire)',
    gemEn: 'Ceylon Yellow Sapphire (Pukhraj)',
    uparatnaHi: 'सुनहला / पीला टोपाज़ (Citrine / Golden Topaz)',
    uparatnaEn: 'Natural Citrine (Sunela) / Yellow Topaz',
    weightBase: 5.25,
    metalHi: 'स्वर्ण (सोना)',
    metalEn: 'Gold',
    fingerHi: 'तर्जनी (Index Finger)',
    fingerEn: 'Index Finger',
    dayHi: 'शुक्ल पक्ष गुरुवार, प्रातः',
    dayEn: 'Shukla Paksha Thursday morning',
    horaHi: 'गुरु होरा',
    horaEn: 'Guru Hora',
    mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः',
  },
  [Planet.venus]: {
    gemHi: 'हीरा अथवा सफेद ओपल (Diamond / Opal)',
    gemEn: 'Diamond or Australian Fire Opal',
    uparatnaHi: 'सफेद पुखराज / स्फटिक / ज़र्कन (White Zircon / Quartz)',
    uparatnaEn: 'White Zircon / Clear Crystal Quartz',
    weightBase: 6.25,
    metalHi: 'चांदी अथवा प्लैटिनम',
    metalEn: 'Silver or Platinum',
    fingerHi: 'मध्यमा अथवा अनामिका',
    fingerEn: 'Middle or Ring Finger',
    dayHi: 'शुक्ल पक्ष शुक्रवार, प्रातः',
    dayEn: 'Shukla Paksha Friday morning',
    horaHi: 'शुक्र होरा',
    horaEn: 'Shukra Hora',
    mantra: 'ॐ द्रां द्रीं द्रौं सः शुक्राय नमः',
  },
  [Planet.saturn]: {
    gemHi: 'नीलम (Blue Sapphire — परीक्षण उपरांत)',
    gemEn: 'Blue Sapphire (Neelam — after 7-day trial)',
    uparatnaHi: 'जामुनिया / काका नीली (Amethyst / Iolite)',
    uparatnaEn: 'Amethyst (Jamunia) / Blue Iolite (Neeli)',
    weightBase: 5.25,
    metalHi: 'चांदी अथवा पंचधातु',
    metalEn: 'Silver or Panchdhatu',
    fingerHi: 'मध्यमा (Middle Finger)',
    fingerEn: 'Middle Finger',
    dayHi: 'शुक्ल पक्ष शनिवार, संध्याकाल',
    dayEn: 'Shukla Paksha Saturday evening',
    horaHi: 'शनि होरा',
    horaEn: 'Shani Hora',
    mantra: 'ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः',
  },
  [Planet.rahu]: {
    gemHi: 'गोमेद (Hessonite)',
    gemEn: 'Ceylonese Hessonite (Gomed)',
    uparatnaHi: 'तुरसा / ऑरेंज गार्नेट (Spessartite Garnet)',
    uparatnaEn: 'Tursa / Orange Garnet',
    weightBase: 6.25,
    metalHi: 'चांदी अथवा अष्टधातु',
    metalEn: 'Silver or Ashtadhatu',
    fingerHi: 'मध्यमा (Middle Finger)',
    fingerEn: 'Middle Finger',
    dayHi: 'शनिवार संध्या, स्वाति/आर्द्रा/शतभिषा नक्षत्र में',
    dayEn: 'Saturday evening during Rahu Nakshatra',
    horaHi: 'शनि होरा',
    horaEn: 'Shani Hora',
    mantra: 'ॐ भ्रां भ्रीं भ्रौं सः राहवे नमः',
  },
  [Planet.ketu]: {
    gemHi: 'लहसुनिया (Cat’s Eye)',
    gemEn: 'Chrysoberyl Cat’s Eye (Lehsunia)',
    uparatnaHi: 'टाइगर आई / गोदंती (Tiger Eye)',
    uparatnaEn: 'Golden Tiger Eye',
    weightBase: 5.25,
    metalHi: 'चांदी अथवा पंचधातु',
    metalEn: 'Silver or Panchdhatu',
    fingerHi: 'मध्यमा (Middle Finger)',
    fingerEn: 'Middle Finger',
    dayHi: 'मंगलवार अथवा गुरुवार संध्या',
    dayEn: 'Tuesday or Thursday evening',
    horaHi: 'गुरु / मंगल होरा',
    horaEn: 'Guru / Mangal Hora',
    mantra: 'ॐ स्रां स्रीं स्रौं सः केतवे नमः',
  },
};

function lordOfHouse(lagnaSign: number, h: number): Planet {
  const sign = ((lagnaSign + h - 2) % 12) + 1;
  return signLordOf(sign);
}

function planetRuledHouses(lagnaSign: number, planet: Planet): number[] {
  const res: number[] = [];
  for (let h = 1; h <= 12; h++) {
    if (lordOfHouse(lagnaSign, h) === planet) res.push(h);
  }
  return res;
}

function reduceToSingleDigit(n: number): number {
  let x = Math.abs(Math.trunc(n));
  if (x === 0) return 9;
  while (x > 9) {
    let s = 0;
    while (x > 0) {
      s += x % 10;
      x = Math.floor(x / 10);
    }
    x = s;
  }
  return x;
}

const PLANET_NUM_MAP: Record<Planet, number> = {
  [Planet.sun]: 1,
  [Planet.moon]: 2,
  [Planet.jupiter]: 3,
  [Planet.rahu]: 4,
  [Planet.mercury]: 5,
  [Planet.venus]: 6,
  [Planet.ketu]: 7,
  [Planet.saturn]: 8,
  [Planet.mars]: 9,
};

function aspectingPlanetsOnHouse(chart: ChartData, targetHouse: number): Planet[] {
  const res: Planet[] = [];
  for (const p of Object.values(Planet)) {
    const h = chart.houseOf(p);
    const diff = (((targetHouse - h) % 12) + 12) % 12;
    let aspects = diff === 6; // 7th aspect
    if (p === Planet.mars && (diff === 3 || diff === 7)) aspects = true;
    if ((p === Planet.jupiter || p === Planet.rahu || p === Planet.ketu) && (diff === 4 || diff === 8))
      aspects = true;
    if (p === Planet.saturn && (diff === 2 || diff === 9)) aspects = true;
    if (aspects) res.push(p);
  }
  return res;
}

/* ===================================================
   MASTER CALCULATOR FOR ALL 7 EXTENDED PHALADESH MODULES
   =================================================== */

export function computeExtendedPhaladeshModules(
  chart: ChartData,
  dashaList: DashaPeriod[],
  details?: BirthDetails
): ExtendedPhaladeshBundle {
  const lagnaSign = chart.lagnaSign;
  const lagnaLord = signLordOf(lagnaSign);
  const lagnaLordHouse = chart.houseOf(lagnaLord);
  const lagnaLordDig = dignityOf(lagnaLord, chart.planets[lagnaLord].sign);

  const moonPos = chart.planets[Planet.moon];
  const moonSign = moonPos.sign;
  const moonNak = moonPos.nakshatra;
  const moonPada = moonPos.pada;
  const moonHouse = chart.houseOf(Planet.moon);
  const navamsaLagnaSign = navamsaSign(chart.lagnaLon);
  const d10LagnaSign = dashamshaSign(chart.lagnaLon);

  const { shadbala } = computeShadbalaAndBhavabala(chart);
  const shadbalaByPlanet = Object.fromEntries(shadbala.map((s) => [s.planet, s])) as Record<
    Planet,
    (typeof shadbala)[number]
  >;

  // Strongest planet in D1 (combining Shadbala ratio + Dignity + Kendra/Trikona + Vargottama)
  let strongestD1Planet: Planet = lagnaLord;
  let bestD1Score = -1;
  let strongestD9Planet: Planet = lagnaLord;
  let bestD9Score = -1;

  for (const p of SEVEN_PLANETS) {
    const sRatio = shadbalaByPlanet[p]?.ratio ?? 1;
    const h = chart.houseOf(p);
    const dig = dignityOf(p, chart.planets[p].sign);
    const d9s = navamsaSign(chart.planets[p].lon);
    const d9Dig = dignityOf(p, d9s);
    const isVargottama = d9s === chart.planets[p].sign;

    const score1 =
      sRatio * 50 +
      (dig === Dignity.exalted ? 30 : dig === Dignity.own ? 22 : dig === Dignity.debilitated ? -15 : 5) +
      ([1, 4, 7, 10, 5, 9].includes(h) ? 14 : 0) +
      (isVargottama ? 12 : 0);
    if (score1 > bestD1Score) {
      bestD1Score = score1;
      strongestD1Planet = p;
    }

    const d9H = (((d9s - navamsaLagnaSign) % 12 + 12) % 12) + 1;
    const score9 =
      sRatio * 35 +
      (d9Dig === Dignity.exalted ? 35 : d9Dig === Dignity.own ? 25 : d9Dig === Dignity.debilitated ? -15 : 5) +
      ([1, 4, 7, 10, 5, 9].includes(d9H) ? 15 : 0);
    if (score9 > bestD9Score) {
      bestD9Score = score9;
      strongestD9Planet = p;
    }
  }

  /* -------------------------------------------------
     1. PERSONALITY ESSAY
     ------------------------------------------------- */
  const elemIdx = (lagnaSign - 1) % 4;
  const elements = [
    { hi: 'अग्नि तत्व (तेज, उत्साह व पहल)', en: 'Fire Element (Drive, Initiative & Warmth)' },
    { hi: 'पृथ्वी तत्व (स्थिरता, व्यावहारिकता व धैर्य)', en: 'Earth Element (Stability, Practicality & Endurance)' },
    { hi: 'वायु तत्व (विचार, संवाद व जिज्ञासा)', en: 'Air Element (Intellect, Communication & Adaptability)' },
    { hi: 'जल तत्व (संवेदना, कल्पना व अंतर्ज्ञान)', en: 'Water Element (Empathy, Intuition & Emotional Depth)' },
  ];
  const ganaArr = [
    0, 1, 2, 1, 0, 1, 0, 0, 2,
    2, 1, 1, 0, 2, 0, 2, 0, 2,
    2, 1, 1, 0, 2, 2, 1, 1, 0,
  ];
  const ganaLabels = [
    { hi: 'देव गण (सात्विक, सौम्य व विवेकशील)', en: 'Deva Gana (Harmonious, Thoughtful & Principled)' },
    { hi: 'मनुष्य गण (व्यावहारिक, महत्वाकांक्षी व सामाजिक)', en: 'Manushya Gana (Practical, Balanced & Sociable)' },
    { hi: 'राक्षस गण (निर्भीक, स्वतंत्र व दृढ़निश्चयी)', en: 'Rakshasa Gana (Fearless, Independent & Sharp-Witted)' },
  ];
  const gana = ganaLabels[ganaArr[moonNak] ?? 1];
  const firstOcc = Object.values(Planet).filter((p) => chart.houseOf(p) === 1);
  const firstAsp = aspectingPlanetsOnHouse(chart, 1);

  const hobbyMap: Record<Planet, { hi: string[]; en: string[] }> = {
    [Planet.sun]: { hi: ['नेतृत्व व सार्वजनिक भाषण', 'इतिहास व प्रशासनिक अध्ययन', 'सूर्य-साधना व अनुशासन'], en: ['Leadership & Public Speaking', 'History & Civics', 'Fitness & Discipline'] },
    [Planet.moon]: { hi: ['यात्रा व प्राकृतिक पर्यटन', 'संगीत, काव्य व पाक-कला', 'परिवार व समाज सेवा'], en: ['Nature Travel', 'Music, Poetry & Culinary Arts', 'Family & Hospitality'] },
    [Planet.mars]: { hi: ['खेलकूद व साहसिक यात्रा', 'तकनीकी निर्माण व यांत्रिकी', 'मार्शल आर्ट्स / योग'], en: ['Sports & Trekking', 'Engineering & DIY Tech', 'Athletics & Martial Fitness'] },
    [Planet.mercury]: { hi: ['लेखन, पठन व वाद-विवाद', 'सॉफ्टवेयर, व्यापार व गणित', 'नवीन भाषाएं सीखना'], en: ['Writing, Reading & Debate', 'Coding, Trading & Analytics', 'Learning Languages'] },
    [Planet.jupiter]: { hi: ['दर्शन, ज्योतिष व शास्त्र अध्ययन', 'शिक्षण व परामर्श कार्य', 'तीर्थयात्रा व आध्यात्मिक संगति'], en: ['Philosophy & Sacred Texts', 'Teaching & Mentoring', 'Spiritual Travel & Wisdom'] },
    [Planet.venus]: { hi: ['संगीत, कला व डिज़ाइनिंग', 'फोटोग्राफी, सौंदर्य व सज्जा', 'फिल्म, साहित्य व संस्कृति'], en: ['Music, Art & Design', 'Photography & Aesthetics', 'Cinema, Culture & Luxury Crafts'] },
    [Planet.saturn]: { hi: ['शतरंज व दीर्घकालिक रणनीति', 'वास्तुकला व शोध', 'प्रकृति व समाजसेवा'], en: ['Chess & Strategy', 'Architecture & Deep Research', 'Social Reform & Gardening'] },
    [Planet.rahu]: { hi: ['नवाचार व आधुनिक तकनीक', 'गूढ़ विज्ञान व मीडिया', 'विदेश संस्कृति अध्ययन'], en: ['Emerging Tech & Media', 'Research & Mysticism', 'Global Cultures'] },
    [Planet.ketu]: { hi: ['ध्यान, योग व आध्यात्मिक एकांत', 'ज्योतिष व आयुर्वेद', 'सूक्ष्म कला व साहित्य'], en: ['Meditation & Yoga', 'Astrology & Ayurveda', 'Minimalist Art & Contemplation'] },
  };

  const l3Lord = lordOfHouse(lagnaSign, 3);
  const l5Lord = lordOfHouse(lagnaSign, 5);
  const hobbiesHi = Array.from(new Set([...hobbyMap[strongestD1Planet].hi, ...hobbyMap[l5Lord].hi.slice(0, 1), ...hobbyMap[l3Lord].hi.slice(0, 1)]));
  const hobbiesEn = Array.from(new Set([...hobbyMap[strongestD1Planet].en, ...hobbyMap[l5Lord].en.slice(0, 1), ...hobbyMap[l3Lord].en.slice(0, 1)]));

  const p1OccStrHi = firstOcc.length > 0 ? firstOcc.map((p) => S.planet(p, 'hi')).join(', ') : 'कोई नहीं (स्वच्छ लग्न)';
  const p1OccStrEn = firstOcc.length > 0 ? firstOcc.map((p) => S.planet(p, 'en')).join(', ') : 'Unoccupied (pure Lagna expression)';
  const p1AspStrHi = firstAsp.length > 0 ? firstAsp.map((p) => S.planet(p, 'hi')).join(', ') : 'सौम्य संतुलन';
  const p1AspStrEn = firstAsp.length > 0 ? firstAsp.map((p) => S.planet(p, 'en')).join(', ') : 'self-contained energy';

  const paragraphsHi = [
    `आपका जन्म ${S.sign(lagnaSign, 'hi')} लग्न (${(chart.lagnaLon % 30).toFixed(1)}°) में हुआ है, जो ${elements[elemIdx].hi} का प्रतिनिधित्व करता है। आपके लग्नेश ${S.planet(lagnaLord, 'hi')} कुंडली के भाव ${lagnaLordHouse} में ${S.dignity(lagnaLordDig, 'hi')} अवस्था में विराजमान हैं। लग्न भाव में ${p1OccStrHi} की स्थिति तथा ${p1AspStrHi} की दृष्टि आपके व्यक्तित्व को एक विशिष्ट तेज, आत्मगौरव और परिस्थितियों के अनुसार स्वयं को ढालने की अद्भुत क्षमता प्रदान करती है। आप किसी भी नए कार्य में उतरने से पहले उसकी जड़ तक पहुंचने का प्रयास करते हैं और अपने सिद्धांतों के प्रति निष्ठावान रहते हैं।`,
    `मानसिक और भावनात्मक स्तर पर आपकी जन्म राशि ${S.sign(moonSign, 'hi')} तथा जन्म नक्षत्र ${S.nakshatra(moonNak, 'hi')} (चरण ${moonPada}) है। ${gana.hi} के प्रभाव से आपका अंतर्मन संवेदनशील होते हुए भी विवेकपूर्ण रहता है। आप बाहरी दिखावे से अधिक व्यवहार की सच्चाई और पारिवारिक स्नेह को महत्व देते हैं। कठिन समय में आपकी आंतरिक अंतर्ज्ञान शक्ति आपको सही मार्ग दिखाती है, और आप अन्याय या बनावटी व्यवहार को शीघ्र पहचान लेते हैं।`,
    `आपकी लग्न कुंडली (D1) में सर्वाधिक बली ग्रह ${S.planet(strongestD1Planet, 'hi')} हैं तथा नवांश (D9) लग्न ${S.sign(navamsaLagnaSign, 'hi')} (नवांश बलवान ग्रह: ${S.planet(strongestD9Planet, 'hi')}) है। इन दोनों वर्गों का संयुक्त संकेत दर्शाता है कि आपके भीतर रचनात्मकता, गंभीर चिंतन और कार्य-कुशलता का स्वाभाविक संगम है। आपकी मुख्य रुचियां ${hobbiesHi.slice(0, 3).join(', ')} में निहित रहती हैं और यही गुण आपकी जीवन शैली को संतुलित तथा प्रेरणादायक बनाते हैं।`,
    `सामाजिक व्यवहार में आप मित्रों व सहकर्मियों के लिए विश्वसनीय स्तंभ सिद्ध होते हैं। आपकी सबसे बड़ी शक्ति आपकी स्पष्ट सोच और कार्य-प्रतिबद्धता है, जबकि कभी-कभी अति-चिंतन या अपने निर्णयों में अत्यधिक कठोरता लाना आपकी संभावित कमजोरी हो सकती है। यदि आप धैर्य, नियमित प्राणायाम और विनम्र संवाद को अपनी जीवन शैली का हिस्सा बना लें, तो समाज में उच्च सम्मान एवं स्थायी मानसिक शांति प्राप्त होती है।`,
  ];

  const paragraphsEn = [
    `Your Ascendant (Lagna) rises in ${S.sign(lagnaSign, 'en')} (${(chart.lagnaLon % 30).toFixed(1)}°), embodying the ${elements[elemIdx].en}. Lagna Lord ${S.planet(lagnaLord, 'en')} sits in House ${lagnaLordHouse} in ${S.dignity(lagnaLordDig, 'en')} dignity. With ${p1OccStrEn} in the 1st house and aspects from ${p1AspStrEn}, your outward aura projects quiet dignity, self-reliance, and purposeful focus. You prefer understanding the root mechanics of any endeavor before committing.`,
    `Emotionally, your natal Moon occupies ${S.sign(moonSign, 'en')} in ${S.nakshatra(moonNak, 'en')} Nakshatra (Pada ${moonPada}), placing you under ${gana.en}. This shapes a mind that values genuine loyalty and emotional integrity over superficial show. Your intuitive judgment in reading people is sharp, helping you navigate sensitive domestic and professional situations calmly.`,
    `In D1, ${S.planet(strongestD1Planet, 'en')} emerges as your strongest planetary anchor, while your Navamsa (D9) rises in ${S.sign(navamsaLagnaSign, 'en')} (led by ${S.planet(strongestD9Planet, 'en')}). This D1–D9 synergy unlocks hidden talents toward ${hobbiesEn.slice(0, 3).join(', ')}. Blending practical execution with reflective study defines your finest lifestyle rhythm.`,
    `Socially, peers rely on your steady counsel and ethical clarity. Your greatest assets are persistence and principled integrity, while occasional overthinking or rigid expectations can create avoidable stress. Cultivating flexible communication, daily mindfulness, and creative hobbies keeps both ambition and inner peace flourishing.`,
  ];

  const strengthsHi = [
    `${S.planet(strongestD1Planet, 'hi')} के प्रभाव से प्रबल कार्य-निष्ठा व बौद्धिक स्पष्टता`,
    `${S.sign(lagnaSign, 'hi')} लग्न की स्वाभाविक नेतृत्व व निर्णय क्षमता`,
    `${S.nakshatra(moonNak, 'hi')} नक्षत्र जनित अंतर्ज्ञान व संवेदनशील विवेक`,
  ];
  const strengthsEn = [
    `Strong drive and clarity anchored by ${S.planet(strongestD1Planet, 'en')}`,
    `Natural self-assurance of ${S.sign(lagnaSign, 'en')} Ascendant`,
    `Intuitive depth from ${S.nakshatra(moonNak, 'en')} Nakshatra`,
  ];
  const weaknessesHi = [
    [6, 8, 12].includes(lagnaLordHouse)
      ? 'मानसिक तनाव व अनिर्णय से बचने हेतु नियमित दिनचर्या आवश्यक'
      : 'अपने ऊंचे मानकों के कारण कभी-कभी अधीरता या अति-विश्लेषण',
    'महत्वपूर्ण आर्थिक व पारिवारिक निर्णयों में भावनात्मक जल्दबाजी से बचें',
  ];
  const weaknessesEn = [
    [6, 8, 12].includes(lagnaLordHouse)
      ? 'Tendency toward stress or self-doubt during heavy workload — keep a steady routine'
      : 'Occasional impatience or over-analysis when holding high personal standards',
    'Avoid impulsive emotional reactions in major financial or family commitments',
  ];
  const socialStyleHi = `मित्रों व कार्यस्थल पर मर्यादित, विश्वसनीय एवं परामर्शदात्री छवि (${S.sign(navamsaLagnaSign, 'hi')} नवांश प्रभाव)।`;
  const socialStyleEn = `Dignified, trustworthy, and advisory social presence shaped by ${S.sign(navamsaLagnaSign, 'en')} Navamsa.`;

  const personalityEssay: PersonalityEssayReport = {
    lagnaSign,
    lagnaLord,
    lagnaLordHouse,
    lagnaLordDignity: lagnaLordDig,
    moonSign,
    moonNakshatra: moonNak,
    moonPada,
    navamsaLagnaSign,
    strongestD1Planet,
    strongestD9Planet,
    ganaHi: gana.hi,
    ganaEn: gana.en,
    elementHi: elements[elemIdx].hi,
    elementEn: elements[elemIdx].en,
    paragraphsHi,
    paragraphsEn,
    hobbiesHi,
    hobbiesEn,
    strengthsHi,
    strengthsEn,
    weaknessesHi,
    weaknessesEn,
    socialStyleHi,
    socialStyleEn,
  };

  /* -------------------------------------------------
     2. NAMING SUGGESTIONS & AUSPICIOUS LETTERS
     ------------------------------------------------- */
  const pIdx = Math.max(0, Math.min(3, moonPada - 1));
  const allCharanHi = NAK_SYLLABLES_HI[moonNak] ?? NAK_SYLLABLES_HI[0];
  const allCharanEn = NAK_SYLLABLES_EN[moonNak] ?? NAK_SYLLABLES_EN[0];
  const primarySyllableHi = allCharanHi[pIdx];
  const primarySyllableEn = allCharanEn[pIdx];
  const nameEntry = SYLLABLE_NAME_BANK[primarySyllableHi] ?? {
    tradHi: [`${primarySyllableHi}मेश`, `${primarySyllableHi}तिका`],
    tradEn: [`${primarySyllableEn}mesh`, `${primarySyllableEn}tika`],
    modHi: [`${primarySyllableHi}यांश`, `${primarySyllableHi}विका`],
    modEn: [`${primarySyllableEn}yansh`, `${primarySyllableEn}vika`],
  };

  const payaObj =
    [1, 6, 11].includes(moonHouse)
      ? { hi: 'स्वर्ण पाद (सोने का पाया)', en: 'Swarna Paya (Gold)' }
      : [2, 5, 9].includes(moonHouse)
      ? { hi: 'रजत पाद (चांदी का पाया)', en: 'Rajata Paya (Silver)' }
      : [3, 7, 10].includes(moonHouse)
      ? { hi: 'ताम्र पाद (तांबे का पाया)', en: 'Tamra Paya (Copper)' }
      : { hi: 'लौह पाद (लोहे का पाया)', en: 'Loha Paya (Iron)' };

  const birthDay = details?.wallTime?.day ?? details?.dateTime.getUTCDate() ?? 1;
  const birthMonth = details?.wallTime?.month ?? (details ? details.dateTime.getUTCMonth() + 1 : 1);
  const birthYear = details?.wallTime?.year ?? details?.dateTime.getUTCFullYear() ?? 1995;
  const mulank = reduceToSingleDigit(birthDay);
  const bhagyank = reduceToSingleDigit(birthDay + birthMonth + birthYear);
  const nakLord = nakshatraLordOf(moonNak);
  const luckyNameNumbers = Array.from(
    new Set([mulank, bhagyank, PLANET_NUM_MAP[lagnaLord], PLANET_NUM_MAP[nakLord]])
  ).slice(0, 4);

  const vowelMapByElem = [
    { hi: 'अ, आ, र, स वर्ण तथा 1, 3, 9 नामांक शुभ।', en: 'Vowels A/Aa, R, S sounds and Name Numbers 1, 3, 9 harmonize.' },
    { hi: 'इ, उ, म, प, व वर्ण तथा 4, 5, 6 नामांक शुभ।', en: 'Vowels I/U, M, P, V sounds and Name Numbers 4, 5, 6 harmonize.' },
    { hi: 'ए, क, ग, ह वर्ण तथा 3, 5, 6 नामांक शुभ।', en: 'Vowels E, K, G, H sounds and Name Numbers 3, 5, 6 harmonize.' },
    { hi: 'ओ, न, द, च वर्ण तथा 2, 3, 7 नामांक शुभ।', en: 'Vowels O, N, D, Ch sounds and Name Numbers 2, 3, 7 harmonize.' },
  ];
  const vowelGuide = vowelMapByElem[elemIdx];

  const namingGuide: NamingGuideReport = {
    nakshatraIndex: moonNak,
    nakshatraHi: S.nakshatra(moonNak, 'hi'),
    nakshatraEn: S.nakshatra(moonNak, 'en'),
    pada: moonPada,
    rashiSign: moonSign,
    rashiHi: S.sign(moonSign, 'hi'),
    rashiEn: S.sign(moonSign, 'en'),
    payaHi: payaObj.hi,
    payaEn: payaObj.en,
    primarySyllableHi,
    primarySyllableEn,
    allCharanSyllablesHi: allCharanHi,
    allCharanSyllablesEn: allCharanEn,
    traditionalNamesHi: nameEntry.tradHi,
    traditionalNamesEn: nameEntry.tradEn,
    modernNamesHi: nameEntry.modHi,
    modernNamesEn: nameEntry.modEn,
    luckyNameNumbers,
    auspiciousVowelsHi: vowelGuide.hi,
    auspiciousVowelsEn: vowelGuide.en,
    guidanceHi: `जन्म नक्षत्र ${S.nakshatra(moonNak, 'hi')} (चरण ${moonPada}) एवं ${S.sign(moonSign, 'hi')} राशि के अनुसार प्रथम नामाक्षर "${primarySyllableHi}" (${primarySyllableEn}) सर्वोत्तम है। यदि प्रचलित नाम का कैल्डियन नामांक ${luckyNameNumbers.join(' / ')} पर सेट किया जाए तो भाग्य व करियर में विशेष सहयोग मिलता है।`,
    guidanceEn: `Based on ${S.nakshatra(moonNak, 'en')} Pada ${moonPada} and ${S.sign(moonSign, 'en')} Rashi, starting syllable "${primarySyllableEn}" (${primarySyllableHi}) is your primary Vedic Namakshar. Tuning spelling to Chaldean numbers ${luckyNameNumbers.join(' / ')} enhances luck and recognition.`,
  };

  /* -------------------------------------------------
     3. COMPREHENSIVE RATNA / GEMSTONE REPORT
     ------------------------------------------------- */
  const l9 = lordOfHouse(lagnaSign, 9);
  const l5 = lordOfHouse(lagnaSign, 5);
  const trikonaRoles: { planet: Planet; roleHi: string; roleEn: string }[] = [
    { planet: lagnaLord, roleHi: 'जीवन रत्न (लग्नेश — स्वास्थ्य व आत्मबल)', roleEn: 'Life Stone (Lagnesh — Vitality & Shield)' },
    { planet: l9, roleHi: 'भाग्य रत्न (नवमेश — धर्म व भाग्योदय)', roleEn: 'Lucky Stone (9th Lord — Fortune & Grace)' },
    { planet: l5, roleHi: 'सुख/संतान व बुद्धि रत्न (पंचमेश)', roleEn: 'Benefic Stone (5th Lord — Wisdom & Creativity)' },
  ];

  const seenGemPlanets = new Set<Planet>();
  const recommended: DetailedGemstoneEntry[] = [];
  for (const tr of trikonaRoles) {
    if (seenGemPlanets.has(tr.planet)) continue;
    seenGemPlanets.add(tr.planet);

    const g = PLANET_GEM_DETAILS[tr.planet];
    const pHouse = chart.houseOf(tr.planet);
    const pDig = dignityOf(tr.planet, chart.planets[tr.planet].sign);
    const sRatio = shadbalaByPlanet[tr.planet]?.ratio ?? 1;
    const adjWeight = sRatio < 0.9 ? g.weightBase + 1 : g.weightBase;
    const weightStr = `${adjWeight.toFixed(2)} – ${(adjWeight + 1.25).toFixed(2)} Ratti`;

    const cautionFlag = [6, 8, 12].includes(pHouse) || pDig === Dignity.debilitated;
    recommended.push({
      roleHi: tr.roleHi,
      roleEn: tr.roleEn,
      planet: tr.planet,
      gemHi: g.gemHi,
      gemEn: g.gemEn,
      uparatnaHi: g.uparatnaHi,
      uparatnaEn: g.uparatnaEn,
      weight: weightStr,
      metalHi: g.metalHi,
      metalEn: g.metalEn,
      fingerHi: g.fingerHi,
      fingerEn: g.fingerEn,
      dayHi: g.dayHi,
      dayEn: g.dayEn,
      horaHi: g.horaHi,
      horaEn: g.horaEn,
      mantra: g.mantra,
      purificationVidhiHi: `अंगूठी को कच्चे दूध, गंगाजल व पंचामृत में स्नान कराकर धूप-दीप दिखाएं तथा "${g.mantra}" की 1 माला (108 बार) जप कर ${g.dayHi} (${g.horaHi}) में धारण करें।`,
      purificationVidhiEn: `Immerse the ring briefly in raw milk & sacred water (Gangajal), offer incense, recite "${g.mantra}" 108 times, and wear on ${g.dayEn} (${g.horaEn}).`,
      suitabilityHi: cautionFlag
        ? `${S.planet(tr.planet, 'hi')} भाव ${pHouse} (${S.dignity(pDig, 'hi')}) में होने से पहले 5 दिन तक रत्न को पास रखकर परीक्षण (Trial) करें, अनुकूल लगने पर ही स्थायी धारण करें।`
        : `${S.planet(tr.planet, 'hi')} त्रिकोण स्वामी होकर भाव ${pHouse} (${S.dignity(pDig, 'hi')}) में शुभ स्थिति में हैं, अतः यह रत्न अत्यंत लाभप्रद रहेगा।`,
      suitabilityEn: cautionFlag
        ? `Because ${S.planet(tr.planet, 'en')} sits in House ${pHouse} (${S.dignity(pDig, 'en')}), conduct a 5-day trial before permanent setting.`
        : `${S.planet(tr.planet, 'en')} rules a sacred Trikona and sits in House ${pHouse} (${S.dignity(pDig, 'en')}), making this stone highly supportive.`,
    });
  }

  // Strictly prohibited: 6th, 8th, 12th, 2nd, 7th lords NOT in Trikona or classical Yogakaraka
  const yogakarakaByLagna: Partial<Record<number, Planet>> = {
    2: Planet.saturn,
    4: Planet.mars,
    5: Planet.mars,
    7: Planet.saturn,
    10: Planet.venus,
    11: Planet.venus,
  };
  const yk = yogakarakaByLagna[lagnaSign];
  const dusthanaMarakaCandidates = [
    lordOfHouse(lagnaSign, 6),
    lordOfHouse(lagnaSign, 8),
    lordOfHouse(lagnaSign, 12),
    lordOfHouse(lagnaSign, 2),
    lordOfHouse(lagnaSign, 7),
  ];
  const prohibitedMap = new Map<Planet, Set<number>>();
  for (const hNum of [6, 8, 12, 2, 7]) {
    const lp = lordOfHouse(lagnaSign, hNum);
    if (seenGemPlanets.has(lp) || lp === yk) continue;
    if (!prohibitedMap.has(lp)) prohibitedMap.set(lp, new Set());
    prohibitedMap.get(lp)!.add(hNum);
  }
  const prohibited: ProhibitedGemstoneEntry[] = Array.from(prohibitedMap.entries()).map(([pl, hSet]) => {
    const ruledHouses = Array.from(hSet).sort((a, b) => a - b);
    const g = PLANET_GEM_DETAILS[pl];
    const hasDusthana = ruledHouses.some((x) => [6, 8, 12].includes(x));
    return {
      planet: pl,
      gemHi: g.gemHi,
      gemEn: g.gemEn,
      ruledHouses,
      reasonHi: `${S.planet(pl, 'hi')} आपकी कुंडली में ${ruledHouses.join(', ')}वें भाव के स्वामी हैं (${hasDusthana ? 'त्रिक/अनिष्ट भाव' : 'मारक भाव'})। इनका रत्न धारण करने से अनावश्यक बाधा, मानसिक तनाव या स्वास्थ्य व्यय बढ़ सकता है; इनके लिए रत्न के स्थान पर दान व मंत्र श्रेष्ठ हैं।`,
      reasonEn: `${S.planet(pl, 'en')} rules House(s) ${ruledHouses.join(', ')} (${hasDusthana ? 'Dusthana / obstacle houses' : 'Maraka houses'}). Wearing its gem may amplify friction or stress; prefer charity and mantra over wearing this stone.`,
    };
  });

  // Always include Rahu/Ketu caution if not already listed
  if (!prohibitedMap.has(Planet.rahu) && dusthanaMarakaCandidates.length > 0) {
    prohibited.push({
      planet: Planet.rahu,
      gemHi: PLANET_GEM_DETAILS[Planet.rahu].gemHi,
      gemEn: PLANET_GEM_DETAILS[Planet.rahu].gemEn,
      ruledHouses: [chart.houseOf(Planet.rahu)],
      reasonHi: `राहु भाव ${chart.houseOf(Planet.rahu)} में स्थित हैं; छाया ग्रह होने के कारण बिना विशेषज्ञ परामर्श गोमेद धारण करने से भ्रम या आकस्मिक उतार-चढ़ाव आ सकते हैं।`,
      reasonEn: `Rahu sits in House ${chart.houseOf(Planet.rahu)}; as a shadow node, avoid wearing Hessonite without specific need to prevent erratic fluctuations.`,
    });
  }

  const comprehensiveRatna: ComprehensiveRatnaReport = {
    recommended,
    prohibited,
    generalProtocolHi:
      'एक साथ शत्रु ग्रहों के रत्न कभी न पहनें। रत्न सदैव प्राकृतिक, बिना दरार वाला (अभ्रक/दाग रहित) होना चाहिए और त्वचा को स्पर्श करता रहे। यदि रत्न पहनने के बाद मन अशांत लगे तो तुरंत उतार दें।',
    generalProtocolEn:
      'Never combine mutually inimical gemstones together. Ensure stones are natural, untreated, and touch the skin gently. Remove immediately if discomfort arises during the trial period.',
  };

  /* -------------------------------------------------
     4. JOB VS BUSINESS & WINNING SECTORS DEEP-DIVE
     ------------------------------------------------- */
  const l6 = lordOfHouse(lagnaSign, 6);
  const l7 = lordOfHouse(lagnaSign, 7);
  const l10 = lordOfHouse(lagnaSign, 10);
  const l11 = lordOfHouse(lagnaSign, 11);

  const hStrength = (h: number, lord: Planet): number => {
    const lh = chart.houseOf(lord);
    const dig = dignityOf(lord, chart.planets[lord].sign);
    const ratio = shadbalaByPlanet[lord]?.ratio ?? 1;
    const occ = Object.values(Planet).filter((p) => chart.houseOf(p) === h).length;
    return (
      40 +
      ratio * 22 +
      ([1, 4, 7, 10, 5, 9, 11].includes(lh) ? 18 : 6) +
      (dig === Dignity.exalted ? 20 : dig === Dignity.own ? 15 : dig === Dignity.debilitated ? -10 : 5) +
      occ * 8
    );
  };

  // Amatyakaraka = 2nd highest degree in sign among 7 planets (or 8 including Rahu)
  const amkSorted = [...SEVEN_PLANETS].sort(
    (a, b) => chart.planets[b].degInSign - chart.planets[a].degInSign
  );
  const amatyakaraka = amkSorted[1] ?? l10;

  const rawJob = hStrength(6, l6) * 0.55 + hStrength(10, l10) * 0.45 + (chart.houseOf(Planet.saturn) === 6 || chart.houseOf(Planet.saturn) === 10 ? 12 : 0);
  const rawBiz = hStrength(7, l7) * 0.5 + hStrength(11, l11) * 0.35 + hStrength(2, lordOfHouse(lagnaSign, 2)) * 0.15 + (chart.houseOf(Planet.mercury) === 7 || chart.houseOf(Planet.mercury) === 11 ? 10 : 0);
  const rawInd = hStrength(1, lagnaLord) * 0.4 + hStrength(5, l5) * 0.3 + hStrength(9, l9) * 0.3 + (shadbalaByPlanet[amatyakaraka]?.ratio ?? 1) * 12;

  const sumCareer = rawJob + rawBiz + rawInd;
  const jobPct = Math.round((rawJob / sumCareer) * 100);
  const businessPct = Math.round((rawBiz / sumCareer) * 100);
  const independentPct = 100 - jobPct - businessPct;

  const primaryMode: CareerDeepDiveReport['primaryMode'] =
    jobPct >= businessPct && jobPct >= independentPct
      ? 'job'
      : businessPct >= jobPct && businessPct >= independentPct
      ? 'business'
      : 'independent';

  // Score 8 industry sectors from career planets
  const careerWeights: Record<Planet, number> = {
    [Planet.sun]: 20,
    [Planet.moon]: 20,
    [Planet.mars]: 20,
    [Planet.mercury]: 20,
    [Planet.jupiter]: 20,
    [Planet.venus]: 20,
    [Planet.saturn]: 20,
    [Planet.rahu]: 15,
    [Planet.ketu]: 15,
  };
  for (const p of SEVEN_PLANETS) {
    careerWeights[p] += (shadbalaByPlanet[p]?.ratio ?? 1) * 35;
    if (dignityOf(p, chart.planets[p].sign) === Dignity.exalted || dignityOf(p, chart.planets[p].sign) === Dignity.own)
      careerWeights[p] += 22;
    if ([1, 5, 9, 10, 11].includes(chart.houseOf(p))) careerWeights[p] += 15;
    if (dignityOf(p, chart.planets[p].sign) === Dignity.debilitated || [6, 8, 12].includes(chart.houseOf(p)))
      careerWeights[p] -= 12;
  }
  careerWeights[l10] += 32;
  careerWeights[amatyakaraka] += 28;
  const d1010Lord = signLordOf(((d10LagnaSign + 8) % 12) + 1);
  careerWeights[d1010Lord] += 22;
  for (const p of Object.values(Planet)) {
    if (chart.houseOf(p) === 10) careerWeights[p] += 24;
  }

  const sectorDefs: { titleHi: string; titleEn: string; driver: Planet; reasonHi: string; reasonEn: string }[] = [
    {
      titleHi: 'प्रशासन, सरकारी सेवा एवं प्रबंधन (Govt / Administration)',
      titleEn: 'Government, Civil Services & Executive Management',
      driver: Planet.sun,
      reasonHi: `सूर्य व दशमेश (${S.planet(l10, 'hi')}) के प्रभाव से प्रशासनिक पद, नीति-निर्माण और नेतृत्व भूमिका में विशेष सफलता।`,
      reasonEn: `Supported by Solar authority and 10th Lord ${S.planet(l10, 'en')} for governance, leadership, and institutional roles.`,
    },
    {
      titleHi: 'बैंकिंग, वित्त, लेखा एवं शेयर बाजार (Finance / Audit)',
      titleEn: 'Banking, Finance, Accounting & Wealth Management',
      driver: Planet.mercury,
      reasonHi: `बुध एवं गुरु के आर्थिक संयोग से बैंकिंग, टैक्स-लेखा, विश्लेषण और वित्तीय परामर्श में उत्कृष्ट लाभ।`,
      reasonEn: `Driven by Mercury's analytical precision for banking, auditing, fintech, and financial consulting.`,
    },
    {
      titleHi: 'सॉफ्टवेयर, आईटी, इंजीनियरिंग एवं तकनीक (IT / Tech)',
      titleEn: 'Engineering, Software, AI & Technical Systems',
      driver: Planet.mars,
      reasonHi: `मंगल, शनि एवं अमात्यकारक ${S.planet(amatyakaraka, 'hi')} के तकनीकी बल से अभियांत्रिकी, डेटा व टेक्नोलॉजी में श्रेष्ठ प्रगति।`,
      reasonEn: `Powered by Mars & Amatyakaraka ${S.planet(amatyakaraka, 'en')} for engineering, software, automation, and technical problem-solving.`,
    },
    {
      titleHi: 'चिकित्सा, फार्मा एवं हीलिंग क्षेत्र (Medical / Healthcare)',
      titleEn: 'Healthcare, Pharmacy, Diagnostics & Wellness',
      driver: Planet.moon,
      reasonHi: `चंद्र व सूर्य के जीवनी बल से मेडिकल सेवा, आयुर्वेद, स्वास्थ्य प्रबंधन व केयर उद्योग अनुकूल रहते हैं।`,
      reasonEn: `Aligned with Moon's nurturing strength for medicine, pharma, diagnostics, and holistic wellness.`,
    },
    {
      titleHi: 'रियल एस्टेट, निर्माण, लॉजिस्टिक्स व धातु उद्योग',
      titleEn: 'Real Estate, Infrastructure, Manufacturing & Logistics',
      driver: Planet.saturn,
      reasonHi: `शनि एवं भूमि-कारक मंगल की स्थिति से अचल संपत्ति, इन्फ्रास्ट्रक्चर, ट्रांसपोर्ट व औद्योगिक व्यापार फलता है।`,
      reasonEn: `Anchored by Saturn's structural endurance for infrastructure, construction, real estate, and logistics.`,
    },
    {
      titleHi: 'शिक्षा, कानून, परामर्श एवं आध्यात्मिक मार्गदर्शन',
      titleEn: 'Education, Law, Advisory & Mentorship',
      driver: Planet.jupiter,
      reasonHi: `बृहस्पति के ज्ञान बल से अध्यापन, वकालत, कॉर्पोरेट सलाहकार व प्रशिक्षण संस्थानों में प्रतिष्ठा मिलती है।`,
      reasonEn: `Blessed by Jupiter's wisdom for academia, legal counsel, executive coaching, and advisory practices.`,
    },
    {
      titleHi: 'मीडिया, डिज़ाइन, वस्त्र, आतिथ्य एवं विलासिता व्यवसाय',
      titleEn: 'Media, Design, Hospitality, Fashion & Luxury Retail',
      driver: Planet.venus,
      reasonHi: `शुक्र की कलात्मक दृष्टि से ब्रांडिंग, कला, आभूषण, इवेंट मैनेजमेंट व हॉस्पिटैलिटी क्षेत्र लाभदायक होते हैं।`,
      reasonEn: `Guided by Venusian aesthetics for creative media, hospitality, design studios, and luxury commerce.`,
    },
    {
      titleHi: 'ई-कॉमर्स, आयात-निर्यात व डिजिटल मीडिया (Global Trade)',
      titleEn: 'E-Commerce, Import-Export & Digital Commerce',
      driver: Planet.rahu,
      reasonHi: `राहु व एकादश भाव के आधुनिक संयोग से ऑनलाइन प्लेटफॉर्म, विदेशी क्लाइंट्स व स्केलेबल व्यापार सफल होते हैं।`,
      reasonEn: `Rahu's modern scalability favors digital commerce, cross-border trade, and global client networks.`,
    },
  ];

  const rankedSectors: WinningSectorItem[] = sectorDefs
    .map((sd) => ({
      titleHi: sd.titleHi,
      titleEn: sd.titleEn,
      score: Math.round(careerWeights[sd.driver]),
      driverPlanet: sd.driver,
      reasonHi: sd.reasonHi,
      reasonEn: sd.reasonEn,
    }))
    .sort((a, b) => b.score - a.score);

  const winningSectors = rankedSectors.slice(0, 5);
  const weakSectors = rankedSectors.slice(-2);
  const avoidSectorsHi = weakSectors.map((w) => `${w.titleHi} (संबंधित ग्रह ${S.planet(w.driverPlanet, 'hi')} अपेक्षाकृत कमजोर/संघर्षपूर्ण)`);
  const avoidSectorsEn = weakSectors.map((w) => `${w.titleEn} (governing planet ${S.planet(w.driverPlanet, 'en')} faces higher friction)`);

  const verdictTitleHi =
    primaryMode === 'job'
      ? `उच्च पद की नौकरी एवं प्रशासनिक सेवा सर्वाधिक उपयुक्त (${jobPct}%)`
      : primaryMode === 'business'
      ? `स्वतंत्र व्यापार एवं उद्यमिता में सर्वाधिक उन्नति (${businessPct}%)`
      : `स्वतंत्र पेशा, परामर्श एवं विशेषज्ञ कार्य सर्वोत्तम (${independentPct}%)`;
  const verdictTitleEn =
    primaryMode === 'job'
      ? `Structured Job & Executive Service Optimal (${jobPct}%)`
      : primaryMode === 'business'
      ? `Business & Entrepreneurship Optimal (${businessPct}%)`
      : `Independent Profession & Advisory Optimal (${independentPct}%)`;

  const careerDeepDive: CareerDeepDiveReport = {
    jobPct,
    businessPct,
    independentPct,
    primaryMode,
    verdictTitleHi,
    verdictTitleEn,
    verdictSummaryHi: `कुंडली के षष्ठेश ${S.planet(l6, 'hi')} (भाव ${chart.houseOf(l6)}), सप्तमेश ${S.planet(l7, 'hi')} (भाव ${chart.houseOf(l7)}), दशमेश ${S.planet(l10, 'hi')} (भाव ${chart.houseOf(l10)}), दशमांश (D10) लग्न ${S.sign(d10LagnaSign, 'hi')} एवं अमात्यकारक ${S.planet(amatyakaraka, 'hi')} के संयुक्त विश्लेषण से ${verdictTitleHi}।`,
    verdictSummaryEn: `Evaluating 6th Lord ${S.planet(l6, 'en')}, 7th Lord ${S.planet(l7, 'en')}, 10th Lord ${S.planet(l10, 'en')}, D10 Lagna ${S.sign(d10LagnaSign, 'en')}, and Amatyakaraka ${S.planet(amatyakaraka, 'en')} confirms ${verdictTitleEn}.`,
    amatyakaraka,
    d10LagnaSign,
    winningSectors,
    avoidSectorsHi,
    avoidSectorsEn,
  };

  /* -------------------------------------------------
     5. CAREER DIRECTION & RELOCATION ANALYSIS
     ------------------------------------------------- */
  const PLANET_DIR: Record<Planet, { hi: string; en: string }> = {
    [Planet.sun]: { hi: 'पूर्व दिशा (East)', en: 'East' },
    [Planet.venus]: { hi: 'आग्नेय / दक्षिण-पूर्व दिशा (South-East)', en: 'South-East (Agneya)' },
    [Planet.mars]: { hi: 'दक्षिण दिशा (South)', en: 'South' },
    [Planet.rahu]: { hi: 'नैऋत्य / दक्षिण-पश्चिम दिशा (South-West)', en: 'South-West (Nairitya)' },
    [Planet.saturn]: { hi: 'पश्चिम दिशा (West)', en: 'West' },
    [Planet.moon]: { hi: 'वायव्य / उत्तर-पश्चिम दिशा (North-West)', en: 'North-West (Vayavya)' },
    [Planet.mercury]: { hi: 'उत्तर दिशा (North)', en: 'North' },
    [Planet.jupiter]: { hi: 'ईशान / उत्तर-पूर्व दिशा (North-East)', en: 'North-East (Ishan)' },
    [Planet.ketu]: { hi: 'ईशान / दक्षिण-पश्चिम (Ishan / SW)', en: 'North-East / South-West' },
  };
  const SIGN_DIR: { hi: string; en: string }[] = [
    { hi: 'पूर्व दिशा (East)', en: 'East' },
    { hi: 'दक्षिण दिशा (South)', en: 'South' },
    { hi: 'पश्चिम दिशा (West)', en: 'West' },
    { hi: 'उत्तर दिशा (North)', en: 'North' },
  ];

  const primaryDir = PLANET_DIR[l10];
  const tenthSign = ((lagnaSign + 9 - 1) % 12) + 1;
  const secondaryDir = SIGN_DIR[(tenthSign - 1) % 4];

  const l4 = lordOfHouse(lagnaSign, 4);
  const l12 = lordOfHouse(lagnaSign, 12);
  const foreignScore =
    ([9, 12].includes(chart.houseOf(l10)) ? 2 : 0) +
    ([9, 12].includes(chart.houseOf(lagnaLord)) ? 2 : 0) +
    ([7, 9, 12].includes(chart.houseOf(l4)) ? 2 : 0) +
    (chart.houseOf(Planet.rahu) === 10 || chart.houseOf(Planet.rahu) === 12 ? 1 : 0) +
    ([1, 4, 7, 10].includes(tenthSign) ? 1 : 0); // Chara sign promotes travel

  const relocationMode: CareerDirectionReport['relocationMode'] =
    foreignScore >= 4 ? 'foreign' : foreignScore >= 2 ? 'other_city' : 'birthplace';

  const relocationTitleHi =
    relocationMode === 'foreign'
      ? 'विदेश अथवा दूर-देश प्रवास से सर्वाधिक आर्थिक उन्नति'
      : relocationMode === 'other_city'
      ? 'जन्मस्थान से दूर अन्य शहर/राज्य में स्थानांतरण से विशेष भाग्योदय'
      : 'जन्मस्थान के निकट या गृह-नगर क्षेत्र में स्थिर एवं स्थायी उन्नति';

  const relocationTitleEn =
    relocationMode === 'foreign'
      ? 'Foreign Lands & Multinational Growth Highly Favored'
      : relocationMode === 'other_city'
      ? 'Relocation to Another City / State Brings Strongest Breakthrough'
      : 'Near Birthplace or Home Region Offers Best Stability';

  const careerDirection: CareerDirectionReport = {
    primaryDirectionHi: primaryDir.hi,
    primaryDirectionEn: primaryDir.en,
    secondaryDirectionHi: secondaryDir.hi,
    secondaryDirectionEn: secondaryDir.en,
    basisHi: `दशमेश ${S.planet(l10, 'hi')} की दिशा (${primaryDir.hi}) तथा दशम भाव राशि ${S.sign(tenthSign, 'hi')} की दिशा (${secondaryDir.hi}) के समन्वय से यह कार्य-दिशा अत्यंत शुभ है।`,
    basisEn: `Derived from 10th Lord ${S.planet(l10, 'en')} (${primaryDir.en}) combined with 10th House Sign ${S.sign(tenthSign, 'en')} (${secondaryDir.en}).`,
    relocationMode,
    relocationTitleHi,
    relocationTitleEn,
    relocationAnalysisHi:
      relocationMode === 'foreign'
        ? `नवमेश (${S.planet(l9, 'hi')}), द्वादशेश (${S.planet(l12, 'hi')}) एवं लग्नेश के प्रवास योग दर्शाते हैं कि जन्मस्थान से दूर, महानगर या विदेश/अंतर्राष्ट्रीय परियोजनाओं से जुड़े कार्य आपके लिए अपार धन व पद लाएंगे।`
        : relocationMode === 'other_city'
        ? `दशम व चतुर्थ भाव के गतिशील योग दर्शाते हैं कि जन्मस्थान से ${primaryDir.hi} की ओर किसी बड़े व्यापारिक या प्रशासनिक नगर में कार्य करना आपकी आय और पहचान को दोगुना कर सकता है।`
        : `चतुर्थेश (${S.planet(l4, 'hi')}) व लग्नेश का स्थिर संबंध दर्शाता है कि अपने मूल क्षेत्र, पैतृक नगर या निकटवर्ती शहर में नेटवर्क बनाकर काम करने से सर्वाधिक सुख व लाभ प्राप्त होगा।`,
    relocationAnalysisEn:
      relocationMode === 'foreign'
        ? `Strong 9th/12th house ties with Lagna and 10th lords favor working overseas, with international clients, or in global hubs far from your birthplace.`
        : relocationMode === 'other_city'
        ? `Dynamic movement across your 4th and 10th lords indicates rapid career acceleration by relocating toward ${primaryDir.en} into a larger commercial center.`
        : `Strong rootedness in 4th Lord ${S.planet(l4, 'en')} favors building influence, property, and clientele within or near your home region.`,
    workplaceTraitsHi: `कार्यस्थल पर आपकी मेज या कार्यालय का मुख ${primaryDir.hi} की ओर होना एकाग्रता बढ़ाएगा। स्वच्छ प्रकाशयुक्त, शांत एवं व्यवस्थित कार्य-वातावरण आपकी उत्पादकता को शिखर पर रखता है।`,
    workplaceTraitsEn: `Facing ${primaryDir.en} at your work desk boosts focus and authority. A well-lit, structured, clutter-free workplace brings out peak performance.`,
  };

  /* -------------------------------------------------
     6. VEDIC LONGEVITY ASSESSMENT (JAIMINI THREE PAIRS + PARASHARI)
     ------------------------------------------------- */
  const l8 = lordOfHouse(lagnaSign, 8);
  const l3 = lordOfHouse(lagnaSign, 3);
  const signNature = (s: number): 'movable' | 'fixed' | 'dual' =>
    s % 3 === 1 ? 'movable' : s % 3 === 2 ? 'fixed' : 'dual';

  const pairScore = (s1: number, s2: number): 'long' | 'medium' | 'short' => {
    const n1 = signNature(s1);
    const n2 = signNature(s2);
    if (n1 === n2) {
      return n1 === 'movable' ? 'long' : n1 === 'fixed' ? 'short' : 'medium';
    }
    if ((n1 === 'movable' && n2 === 'dual') || (n1 === 'dual' && n2 === 'movable')) return 'short';
    if ((n1 === 'fixed' && n2 === 'dual') || (n1 === 'dual' && n2 === 'fixed')) return 'long';
    return 'medium'; // movable + fixed
  };

  const specialLagnas = computeSpecialLagnas(chart, details?.place ?? { en: 'New Delhi', hi: 'नई दिल्ली', zh: '新德里', lat: 28.6139, lon: 77.209, tz: 'Asia/Kolkata', country: 'IN' });
  const horaLagnaSign = specialLagnas.find((s) => s.id === 'hora')?.sign ?? lagnaSign;
  const saturnSign = chart.planets[Planet.saturn].sign;
  const saturnHouse = chart.houseOf(Planet.saturn);

  const pA = pairScore(chart.planets[lagnaLord].sign, chart.planets[l8].sign);
  const pB = pairScore(moonSign, saturnSign);
  const pC = pairScore(lagnaSign, horaLagnaSign);

  const longCount = [pA, pB, pC].filter((x) => x === 'long').length;
  const shortCount = [pA, pB, pC].filter((x) => x === 'short').length;

  let ayuPoints = longCount * 2 - shortCount;
  if ([1, 4, 5, 8, 9, 10, 11].includes(lagnaLordHouse)) ayuPoints += 1;
  if (saturnHouse === 8 || saturnHouse === 3 || dignityOf(Planet.saturn, saturnSign) === Dignity.exalted || dignityOf(Planet.saturn, saturnSign) === Dignity.own)
    ayuPoints += 1;

  const category: LongevityReport['category'] =
    ayuPoints >= 2 ? 'purnayu' : ayuPoints >= 0 ? 'madhyayu' : 'alpayu';

  const categoryLabels: Record<LongevityReport['category'], { hi: string; en: string; spanHi: string; spanEn: string }> = {
    purnayu: {
      hi: 'पूर्णायु / दीर्घायु योग',
      en: 'Purnayu (Long Life Span)',
      spanHi: 'पारंपरिक शास्त्रीय मानक: 75 से 95+ वर्ष (स्वस्थ जीवनचर्या सहित)',
      spanEn: 'Classical Traditional Span: 75 – 95+ Years (with healthy discipline)',
    },
    madhyayu: {
      hi: 'मध्यायु योग (संतुलित आयु)',
      en: 'Madhyayu (Medium-to-Long Span)',
      spanHi: 'पारंपरिक शास्त्रीय मानक: 62 से 78 वर्ष (नियमित आरोग्य संरक्षण से वृद्धि योग्य)',
      spanEn: 'Classical Traditional Span: 62 – 78 Years (extendable with preventive wellness)',
    },
    alpayu: {
      hi: 'अल्पायु / संवेदनशील आयु योग (रक्षा उपाय आवश्यक)',
      en: 'Alpayu / Sensitive Vitality (Protective Remedies Advised)',
      spanHi: 'शास्त्रीय संकेत: प्रारंभिक व मध्य अवस्था में विशेष स्वास्थ्य सजगता एवं महामृत्युंजय रक्षा आवश्यक',
      spanEn: 'Classical Note: Heightened health vigilance and protective Mahamrityunjaya discipline advised',
    },
  };

  const l2 = lordOfHouse(lagnaSign, 2);
  const marakaPlanets = Array.from(new Set([l2, l7]));
  const sensitiveLords = Array.from(new Set([...marakaPlanets, l8]));
  const birthMs = chart.utc.getTime();
  const yearMs = 365.2425 * 86400 * 1000;

  const sensitivePeriods: LongevitySensitivePeriod[] = [];
  for (const md of dashaList) {
    if (sensitiveLords.includes(md.lord)) {
      const sAge = Math.max(0, Math.round((md.start.getTime() - birthMs) / yearMs));
      const eAge = Math.min(95, Math.round((md.end.getTime() - birthMs) / yearMs));
      if (eAge > 0 && sAge < 90) {
        sensitivePeriods.push({
          lord: md.lord,
          roleHi: marakaPlanets.includes(md.lord) ? 'मारकेश (2/7वें भाव स्वामी)' : 'अष्टमेश (आयु परिवर्तन)',
          roleEn: marakaPlanets.includes(md.lord) ? 'Maraka Lord (2nd/7th)' : '8th Lord (Transformation)',
          startAge: sAge,
          endAge: eAge,
          dateRange: `${md.start.getUTCFullYear()} – ${md.end.getUTCFullYear()}`,
        });
      }
    }
  }

  const pairText = (v: 'long' | 'medium' | 'short', isHi: boolean) =>
    v === 'long' ? (isHi ? 'दीर्घायु संकेतक' : 'Long-life indicator') : v === 'medium' ? (isHi ? 'मध्यायु संकेतक' : 'Medium indicator') : isHi ? 'सजगता संकेतक' : 'Sensitive indicator';

  const longevityReport: LongevityReport = {
    category,
    categoryLabelHi: categoryLabels[category].hi,
    categoryLabelEn: categoryLabels[category].en,
    classicalSpanHi: categoryLabels[category].spanHi,
    classicalSpanEn: categoryLabels[category].spanEn,
    horaLagnaSign,
    ayushkarakaHouse: saturnHouse,
    factors: [
      {
        labelHi: 'लग्नेश एवं अष्टमेश युग्म',
        labelEn: 'Lagnesh & 8th Lord Pair',
        valueHi: `${S.planet(lagnaLord, 'hi')} (भाव ${lagnaLordHouse}) + ${S.planet(l8, 'hi')} (भाव ${chart.houseOf(l8)}) → ${pairText(pA, true)}`,
        valueEn: `${S.planet(lagnaLord, 'en')} (H${lagnaLordHouse}) + ${S.planet(l8, 'en')} (H${chart.houseOf(l8)}) → ${pairText(pA, false)}`,
      },
      {
        labelHi: 'चंद्र एवं आयुष्कारक शनि युग्म',
        labelEn: 'Moon & Ayushkaraka Saturn Pair',
        valueHi: `चंद्र (${S.sign(moonSign, 'hi')}) + शनि (भाव ${saturnHouse}, ${S.dignity(dignityOf(Planet.saturn, saturnSign), 'hi')}) → ${pairText(pB, true)}`,
        valueEn: `Moon (${S.sign(moonSign, 'en')}) + Saturn (H${saturnHouse}, ${S.dignity(dignityOf(Planet.saturn, saturnSign), 'en')}) → ${pairText(pB, false)}`,
      },
      {
        labelHi: 'जन्म लग्न एवं होरा लग्न युग्म',
        labelEn: 'Lagna & Hora Lagna Pair',
        valueHi: `${S.sign(lagnaSign, 'hi')} + होरा लग्न (${S.sign(horaLagnaSign, 'hi')}) → ${pairText(pC, true)}`,
        valueEn: `${S.sign(lagnaSign, 'en')} + Hora Lagna (${S.sign(horaLagnaSign, 'en')}) → ${pairText(pC, false)}`,
      },
      {
        labelHi: 'तृतीय एवं अष्टम भाव बल',
        labelEn: '3rd & 8th House Vitality',
        valueHi: `तृतीयेश ${S.planet(l3, 'hi')} (भाव ${chart.houseOf(l3)}) • अष्टमेश ${S.planet(l8, 'hi')} (भाव ${chart.houseOf(l8)})`,
        valueEn: `3rd Lord ${S.planet(l3, 'en')} (H${chart.houseOf(l3)}) • 8th Lord ${S.planet(l8, 'en')} (H${chart.houseOf(l8)})`,
      },
    ],
    marakaPlanets,
    sensitivePeriods: sensitivePeriods.slice(0, 4),
    mahamrityunjayaMantra: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् । उर्वारुकमिव बन्धनान् मृत्योर्मुक्षीय माऽमृतात् ॥',
    remediesHi: `मारकेश (${marakaPlanets.map((p) => S.planet(p, 'hi')).join(', ')}) की दशा के समय प्रत्येक सोमवार को शिवलिंग पर जल व बिल्वपत्र अर्पित कर महामृत्युंजय मंत्र की 1 माला जप, आयुष्य सूक्त पाठ तथा शनिवार को तिल/अन्न दान अत्यंत रक्षात्मक कवच बनाता है।`,
    remediesEn: `During sensitive periods of ${marakaPlanets.map((p) => S.planet(p, 'en')).join(', ')}, recite 108 repetitions of the Mahamrityunjaya Mantra on Mondays, offer water/Bilva leaves to Lord Shiva, and practice regular preventive health checkups.`,
  };

  /* -------------------------------------------------
     7. AGE-WISE HEALTH & DISEASE TIMELINE
     ------------------------------------------------- */
  const nadiMod = [
    0, 1, 2, 2, 1, 0, 0, 1, 2,
    2, 1, 0, 0, 1, 2, 2, 1, 0,
    0, 1, 2, 2, 1, 0, 0, 1, 2,
  ][moonNak] ?? 0;
  const constitutionObj =
    nadiMod === 0
      ? { hi: 'वात प्रधान प्रकृति (आदि नाड़ी) — स्नायु, जोड़ों व पाचन-वायु की संवेदनशीलता', en: 'Vata-Dominant Prakriti — Mindful care of nervous calm, joints & digestion' }
      : nadiMod === 1
      ? { hi: 'पित्त प्रधान प्रकृति (मध्य नाड़ी) — अम्लता, रक्तचाप व नेत्र तेज पर ध्यान', en: 'Pitta-Dominant Prakriti — Mindful care of acidity, blood heat & eyes' }
      : { hi: 'कफ प्रधान प्रकृति (अन्त्य नाड़ी) — श्वसन, साइनस व चयापचय संतुलन आवश्यक', en: 'Kapha-Dominant Prakriti — Mindful care of respiratory health & metabolism' };

  const PLANET_HEALTH_SYS: Record<Planet, { hi: string; en: string; dietHi: string; dietEn: string }> = {
    [Planet.sun]: { hi: 'हृदय, नेत्र ज्योति, रक्तचाप व रोग प्रतिरोधक शक्ति', en: 'Heart vitality, eyesight, blood pressure & immunity', dietHi: 'सूर्य अर्घ्य, विटामिन-डी धूप व कम नमक आहार', dietEn: 'Morning sunlight, heart-friendly greens & low-sodium diet' },
    [Planet.moon]: { hi: 'मन, निद्रा, छाती/कफ व तरल संतुलन', en: 'Mental peace, sleep cycle, respiratory fluids', dietHi: 'भ्रामरी प्राणायाम, पर्याप्त जल व रात्रि शांत दिनचर्या', dietEn: 'Bhramari Pranayama, hydration & early calming sleep routine' },
    [Planet.mars]: { hi: 'रक्तचाप, मांसपेशियां, पित्त व चोट-दुर्घटना बचाव', en: 'Blood pressure, muscles, inflammation & injury caution', dietHi: 'शीतल पेय, मसालेदार भोजन पर संयम व ध्यानपूर्वक वाहन संचालन', dietEn: 'Cooling foods, controlled spice intake & mindful driving' },
    [Planet.mercury]: { hi: 'स्नायु तंत्र, त्वचा, वाणी व पाचन क्रिया', en: 'Nervous system, skin health, speech & digestion', dietHi: 'हरी पत्तेदार सब्जियां, समयबद्ध भोजन व स्क्रीन-विश्राम', dietEn: 'Leafy greens, timely meals & regular digital detox' },
    [Planet.jupiter]: { hi: 'यकृत (लिवर), मधुमेह/वजन व वसा चयापचय', en: 'Liver function, blood sugar & metabolic balance', dietHi: 'मीठे व तले भोजन पर नियंत्रण, तेज चलना व हल्दी-आंवला', dietEn: 'Limit refined sugars, brisk daily walks & turmeric/amla' },
    [Planet.venus]: { hi: 'हार्मोनल संतुलन, गुर्दे (किडनी) व नेत्र', en: 'Hormonal equilibrium, kidneys & ocular comfort', dietHi: 'पर्याप्त जल, ताजे फल व शुद्ध सात्विक दिनचर्या', dietEn: 'Balanced hydration, fresh fruits & restful sleep' },
    [Planet.saturn]: { hi: 'जोड़ों का दर्द, अस्थि/दंत, वात व दीर्घकालिक थकान', en: 'Joints, bones, teeth, Vata stiffness & fatigue', dietHi: 'नियमित सूक्ष्म व्यायाम, कैल्शियम युक्त आहार व तिल तेल मालिश', dietEn: 'Joint mobility yoga, warm nourishing food & oil massage' },
    [Planet.rahu]: { hi: 'मानसिक तनाव, अनिद्रा, एलर्जी व अज्ञात रोग भ्रम', en: 'Stress, irregular sleep, allergies & sudden fluctuations', dietHi: 'प्राणायाम, ताजा सात्विक भोजन व बासी खाद्य त्याग', dietEn: 'Deep breathing, fresh home-cooked meals & zero processed food' },
    [Planet.ketu]: { hi: 'रक्त विकार, त्वचा एलर्जी, रीढ़ व सूक्ष्म चिंता', en: 'Skin sensitivity, spine posture & psychosomatic strain', dietHi: 'योग, ध्यान, स्वच्छ जल व नियमित स्वास्थ्य जांच', dietEn: 'Meditation, spine stretches & periodic preventive screening' },
  };

  const vulnerablePlanets = Array.from(
    new Set([
      l6,
      l8,
      l12,
      ...Object.values(Planet).filter((p) => {
        const c = getPlanetCondition(chart, p);
        const d = dignityOf(p, chart.planets[p].sign);
        return d === Dignity.debilitated || c.combust || [6, 8, 12].includes(chart.houseOf(p));
      }),
    ])
  ).slice(0, 5);

  const ageDefs = [
    { start: 0, end: 18, range: '0 – 18', hi: 'बाल्यावस्था व किशोरावस्था (विकास काल)', en: 'Childhood & Adolescence (Formative Vitality)' },
    { start: 19, end: 30, range: '19 – 30', hi: 'युवावस्था व आरंभिक करियर काल', en: 'Early Adulthood & Career Build' },
    { start: 31, end: 45, range: '31 – 45', hi: 'मध्य अवस्था व कार्यभार शिखर काल', en: 'Peak Responsibility & Stress Management' },
    { start: 46, end: 60, range: '46 – 60', hi: 'प्रौढ़ावस्था व चयापचय (Metabolic) संरक्षण', en: 'Mid-Life & Metabolic Resilience' },
    { start: 61, end: 90, range: '61+', hi: 'वरिष्ठ अवस्था व दीर्घायु रक्षा', en: 'Senior Wellness & Longevity Shield' },
  ];

  const ageBrackets: AgeHealthBracket[] = ageDefs.map((ad, idx) => {
    const startMs = birthMs + ad.start * yearMs;
    const endMs = birthMs + ad.end * yearMs;
    const activeMds = dashaList.filter((m) => m.end.getTime() >= startMs && m.start.getTime() <= endMs);
    const mdLords = activeMds.length > 0 ? activeMds.map((m) => m.lord) : [lagnaLord];
    const primaryHealthPlanet = mdLords.find((p) => vulnerablePlanets.includes(p)) ?? vulnerablePlanets[idx % vulnerablePlanets.length] ?? mdLords[0];
    const hInfo = PLANET_HEALTH_SYS[primaryHealthPlanet];

    const activeDashasHi = activeMds
      .map((m) => `${S.planet(m.lord, 'hi')} (${m.start.getUTCFullYear()}–${m.end.getUTCFullYear()})`)
      .join(', ');
    const activeDashasEn = activeMds
      .map((m) => `${S.planet(m.lord, 'en')} (${m.start.getUTCFullYear()}–${m.end.getUTCFullYear()})`)
      .join(', ');

    const isSensitivePhase = mdLords.some((p) => [l6, l8, l12].includes(p));

    return {
      ageRange: ad.range,
      phaseTitleHi: ad.hi,
      phaseTitleEn: ad.en,
      activeDashasHi: activeDashasHi || S.planet(lagnaLord, 'hi'),
      activeDashasEn: activeDashasEn || S.planet(lagnaLord, 'en'),
      vulnerableSystemsHi: hInfo.hi,
      vulnerableSystemsEn: hInfo.en,
      forecastHi: isSensitivePhase
        ? `इस आयु वर्ग में ${S.planet(primaryHealthPlanet, 'hi')} का प्रभाव 6/8/12 भाव से जुड़ने के कारण ${hInfo.hi} के प्रति अतिरिक्त सतर्कता अपेक्षित है। समय पर जांच और संयमित दिनचर्या से सभी लक्षण नियंत्रण में रहेंगे।`
        : `इस कालखंड में सामान्य रोग प्रतिरोधक क्षमता संतोषजनक रहती है; कार्य के दबाव के बीच ${hInfo.hi} की नियमित देखभाल आपको पूर्णतः स्वस्थ रखेगी।`,
      forecastEn: isSensitivePhase
        ? `Because active Mahadasha/natal ties link ${S.planet(primaryHealthPlanet, 'en')} with houses 6/8/12, pay extra preventive attention to ${hInfo.en}. Routine screening keeps health steady.`
        : `Baseline vitality remains supportive during this stage; simple consistency protecting ${hInfo.en} sustains high energy.`,
      preventiveCareHi: hInfo.dietHi,
      preventiveCareEn: hInfo.dietEn,
    };
  });

  const healthTimeline: HealthTimelineReport = {
    constitutionHi: constitutionObj.hi,
    constitutionEn: constitutionObj.en,
    vulnerablePlanets,
    ageBrackets,
    grahaShantiHealthHi: `रोग निवारण हेतु षष्ठेश ${S.planet(l6, 'hi')} व अष्टमेश ${S.planet(l8, 'hi')} की शांति, नित्य सूर्य नमस्कार, अनुलोम-विलोम प्राणायाम तथा ताम्र पात्र का जल सेवन सर्वोत्तम आरोग्य प्रदान करता है।`,
    grahaShantiHealthEn: `Harmonize 6th Lord ${S.planet(l6, 'en')} and 8th Lord ${S.planet(l8, 'en')} alongside daily Surya Namaskar, Pranayama, and balanced seasonal nutrition for lifelong vitality.`,
  };

  return {
    personalityEssay,
    namingGuide,
    comprehensiveRatna,
    careerDeepDive,
    careerDirection,
    longevityReport,
    healthTimeline,
  };
}

export function formatPlanetListLocalized(planets: Planet[], lang: Lang): string {
  return planets.map((p) => S.planet(p, lang)).join(', ');
}
