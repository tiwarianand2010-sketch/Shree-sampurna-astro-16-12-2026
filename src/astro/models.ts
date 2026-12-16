export enum Planet {
  sun = 'sun',
  moon = 'moon',
  mars = 'mars',
  mercury = 'mercury',
  jupiter = 'jupiter',
  venus = 'venus',
  saturn = 'saturn',
  rahu = 'rahu',
  ketu = 'ketu',
}

export enum Dignity {
  exalted = 'exalted',
  debilitated = 'debilitated',
  own = 'own',
  neutral = 'neutral',
}

export interface PlanetPos {
  lon: number;
  retro: boolean;
  sign: number; // 1 = Mesha (Aries) ... 12 = Meena (Pisces)
  degInSign: number;
  nakshatra: number; // 0..26
  pada: number; // 1..4
}

export interface Place {
  en: string;
  hi: string;
  zh: string;
  bn?: string;
  mr?: string;
  gu?: string;
  ta?: string;
  te?: string;
  ml?: string;
  kn?: string;
  country: string;
  lat: number;
  lon: number;
  tz: string;
}

export type AyanamsaType = 'lahiri' | 'kp' | 'raman' | 'sayana';
export type NodeType = 'mean' | 'true';
export type ChartStyle = 'north' | 'south' | 'east';

export interface BirthDetails {
  name: string;
  dateTime: Date;
  place: Place;
  utcOffsetOverride?: number;
  ayanamsaType?: AyanamsaType;
  nodeType?: NodeType;
  wallTime?: {
    year: number;
    month: number; // 1..12
    day: number; // 1..31
    hours: number; // 0..23
    minutes: number; // 0..59
    seconds?: number;
  };
}

export interface ChartData {
  lagnaLon: number;
  planets: Record<Planet, PlanetPos>;
  lagnaSign: number;
  isDemo?: boolean;
  ayanamsa: string;
  ayanamsaId?: AyanamsaType;
  nodeType?: NodeType;
  utc: Date;
  offsetHours: number;
  ayanamsaValue: number;
  houseOf: (p: Planet) => number;
}
