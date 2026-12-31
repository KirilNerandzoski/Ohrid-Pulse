import type { Language } from './translations';
import type { BusRoute } from '../types';

const PLACE_TRANSLATIONS: Record<string, { en: string; mk: string; aliases: string[] }> = {
  ohrid: {
    en: 'Ohrid',
    mk: 'Охрид',
    aliases: ['ohrid', 'охрид'],
  },
  struga: {
    en: 'Struga',
    mk: 'Струга',
    aliases: ['struga', 'струга'],
  },
  skopje: {
    en: 'Skopje',
    mk: 'Скопје',
    aliases: ['skopje', 'скопје'],
  },
  pestani: {
    en: 'Pestani',
    mk: 'Пештани',
    aliases: ['pestani', 'peštani', 'peshtani', 'пештани'],
  },
  'st. naum': {
    en: 'St. Naum',
    mk: 'Св. Наум',
    aliases: ['st. naum', 'st naum', 'sveti naum', 'sv naum', 'св. наум', 'свети наум', 'наум'],
  },
  'ohrid airport': {
    en: 'Ohrid Airport',
    mk: 'Аеродром Охрид',
    aliases: ['ohrid airport', 'airport', 'st paul', 'аеродром', 'аеродром охрид'],
  },
};

const OPERATOR_TRANSLATIONS: Record<string, { en: string; mk: string }> = {
  'galeb ohrid': { en: 'Galeb Ohrid', mk: 'Галеб Охрид' },
  'galeb ohrid / classic company': {
    en: 'Galeb Ohrid / Classic Company',
    mk: 'Галеб Охрид / Класик Компани',
  },
  'jp ohridski komunalec / local line': {
    en: 'Ohrid Local Line',
    mk: 'Локална крајбрежна линија',
  },
  'ohrid airport shuttle': {
    en: 'Ohrid Airport Shuttle',
    mk: 'Аеродромски шатл Охрид',
  },
};

export interface CorridorMeta {
  durationMinutes: number;
  stopsEn: string[];
  stopsMk: string[];
  sundayNoteEn: string;
  sundayNoteMk: string;
}

const CORRIDOR_META: Record<string, CorridorMeta> = {
  struga: {
    durationMinutes: 20,
    stopsEn: ['Main Station', 'Blvd. Turisticka', 'Podmolje', 'Struga Center'],
    stopsMk: ['Главна станица', 'Бул. Туристичка', 'Подмоље', 'Центар Струга'],
    sundayNoteEn: 'Reduced frequency on Sundays & national holidays (every 60–90 min).',
    sundayNoteMk: 'Намалена фреквенција во недела и празници (на секои 60–90 мин).',
  },
  skopje: {
    durationMinutes: 185,
    stopsEn: ['Main Station', 'Kicevo', 'Gostivar', 'Tetovo', 'Skopje SAS'],
    stopsMk: ['Главна станица', 'Кичево', 'Гостивар', 'Тетово', 'Скопје САС'],
    sundayNoteEn: 'Express departures run daily; confirm holiday seats at Galeb counter.',
    sundayNoteMk: 'Редовни линии секој ден; проверете празнични термини на шалтер.',
  },
  pestani: {
    durationMinutes: 25,
    stopsEn: ['Main Station', 'Biljanini Izvori', 'St. Stefan', 'Lagadin', 'Pestani'],
    stopsMk: ['Главна станица', 'Билјанини Извори', 'Св. Стефан', 'Лагадин', 'Пештани'],
    sundayNoteEn: 'Sunday morning departures start 30–60 min later in Winter.',
    sundayNoteMk: 'Во недела наутро поаѓањата почнуваат 30–60 мин подоцна во зима.',
  },
  'st. naum': {
    durationMinutes: 45,
    stopsEn: ['Main Station', 'Biljanini Izvori', 'Pestani', 'Trpejca', 'Ljubanista', 'St. Naum'],
    stopsMk: ['Главна станица', 'Билјанини Извори', 'Пештани', 'Трпејца', 'Љубаништа', 'Св. Наум'],
    sundayNoteEn: 'Limited afternoon returns on winter Sundays — double-check last bus.',
    sundayNoteMk: 'Ограничени попладневни враќања во зимски недели — проверете последен автобус.',
  },
  'ohrid airport': {
    durationMinutes: 18,
    stopsEn: ['Main Station', 'Blvd. Turisticka', 'Podmolje Junction', 'St. Paul the Apostle Airport'],
    stopsMk: ['Главна станица', 'Бул. Туристичка', 'Крстосница Подмоље', 'Аеродром Св. Апостол Павле'],
    sundayNoteEn: 'Shuttles align with flight arrivals & departures year-round.',
    sundayNoteMk: 'Шатлот е усогласен со пристигнувањата и полетувањата.',
  },
};

export interface EmergencyContact {
  id: string;
  nameEn: string;
  nameMk: string;
  roleEn: string;
  roleMk: string;
  phoneDisplay: string;
  phoneHref: string;
}

export const OHRID_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'emergency-112',
    nameEn: 'Emergency Services (Police / Fire / Medical)',
    nameMk: 'Итни служби (Полиција / Пожар / Брза помош)',
    roleEn: '24/7 National Emergency',
    roleMk: '24/7 Итен број',
    phoneDisplay: '112',
    phoneHref: 'tel:112',
  },
  {
    id: 'vodovod',
    nameEn: 'JP Vodovod Ohrid',
    nameMk: 'ЈП Водовод Охрид',
    roleEn: 'Water supply & pipe breaks',
    roleMk: 'Водоснабдување и дефекти',
    phoneDisplay: '+389 46 250 122',
    phoneHref: 'tel:+38946250122',
  },
  {
    id: 'evn',
    nameEn: 'EVN Macedonia Contact Center',
    nameMk: 'ЕВН Македонија Контакт Центар',
    roleEn: '24/7 Power outages & grid faults',
    roleMk: '24/7 Прекини на струја и дефекти',
    phoneDisplay: '+389 2 320 5000',
    phoneHref: 'tel:+38923205000',
  },
  {
    id: 'komunalec',
    nameEn: 'JP Ohridski Komunalec',
    nameMk: 'ЈП Охридски Комуналец',
    roleEn: 'Waste collection & public hygiene',
    roleMk: 'Комунален отпад и јавна чистота',
    phoneDisplay: '+389 46 263 325',
    phoneHref: 'tel:+38946263325',
  },
  {
    id: 'galeb',
    nameEn: 'Ohrid Main Bus Station (Galeb)',
    nameMk: 'Главна автобуска станица (Галеб)',
    roleEn: 'Timetable & ticket desk',
    roleMk: 'Информации и билетарница',
    phoneDisplay: '+389 46 260 339',
    phoneHref: 'tel:+38946260339',
  },
];

export function localizePlaceName(name: string, lang: Language): string {
  const key = name.trim().toLowerCase();
  const entry = PLACE_TRANSLATIONS[key];
  if (!entry) return name;
  return lang === 'mk' ? entry.mk : entry.en;
}

export function localizeOperatorName(operator: string | null, lang: Language): string {
  if (!operator) {
    return lang === 'mk' ? 'Охридска локална линија' : 'Ohrid Local Line';
  }
  const entry = OPERATOR_TRANSLATIONS[operator.trim().toLowerCase()];
  if (!entry) return operator;
  return lang === 'mk' ? entry.mk : entry.en;
}

export function getCorridorMeta(route: Pick<BusRoute, 'origin' | 'destination'>): CorridorMeta | null {
  const o = route.origin.trim().toLowerCase();
  const d = route.destination.trim().toLowerCase();
  const key = o === 'ohrid' ? d : o;
  const meta = CORRIDOR_META[key];
  if (!meta) return null;

  // Reverse stops automatically for return trips into Ohrid
  if (o !== 'ohrid') {
    return {
      ...meta,
      stopsEn: [...meta.stopsEn].reverse(),
      stopsMk: [...meta.stopsMk].reverse(),
    };
  }
  return meta;
}

export function isOutboundFromOhrid(route: Pick<BusRoute, 'origin'>): boolean {
  return route.origin.trim().toLowerCase() === 'ohrid';
}

function getSearchTokens(placeName: string): string[] {
  const key = placeName.trim().toLowerCase();
  const entry = PLACE_TRANSLATIONS[key];
  return entry ? [key, ...entry.aliases] : [key];
}

/**
 * Matches route queries in BOTH Latin and Macedonian Cyrillic (e.g., "Струга", "Struga", "Пештани", "Pestani").
 */
export function matchesRouteQuery(route: BusRoute, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    ...getSearchTokens(route.origin),
    ...getSearchTokens(route.destination),
    route.operator?.toLowerCase() ?? '',
    localizeOperatorName(route.operator, 'mk').toLowerCase(),
  ];

  const meta = getCorridorMeta(route);
  if (meta) {
    haystack.push(...meta.stopsEn.map((s) => s.toLowerCase()));
    haystack.push(...meta.stopsMk.map((s) => s.toLowerCase()));
  }

  return haystack.some((token) => token.includes(q));
}
