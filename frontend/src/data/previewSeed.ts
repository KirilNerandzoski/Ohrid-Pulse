import type { Language } from '../i18n/translations';
import type { BusRoute, Report, ReportComment, Season } from '../types';
import { getSkopjeCurrentHHMM } from '../utils/time';

interface SeedRoute {
  id: number;
  origin: string;
  destination: string;
  operator: string;
  season: 'Winter' | 'Summer';
  departureTimes: string[];
}

const SEED_ROUTES: SeedRoute[] = [
  // Outbound from Ohrid — Winter
  {
    id: 1,
    origin: 'Ohrid',
    destination: 'Struga',
    operator: 'Galeb Ohrid',
    season: 'Winter',
    departureTimes: ['06:00', '06:45', '07:30', '08:30', '09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30', '21:30'],
  },
  {
    id: 2,
    origin: 'Ohrid',
    destination: 'Skopje',
    operator: 'Galeb Ohrid / Classic Company',
    season: 'Winter',
    departureTimes: ['05:30', '07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00'],
  },
  {
    id: 3,
    origin: 'Ohrid',
    destination: 'Pestani',
    operator: 'JP Ohridski Komunalec / Local Line',
    season: 'Winter',
    departureTimes: ['06:30', '08:00', '10:00', '12:00', '14:00', '15:30', '17:00', '19:00', '20:30'],
  },
  {
    id: 4,
    origin: 'Ohrid',
    destination: 'St. Naum',
    operator: 'Galeb Ohrid',
    season: 'Winter',
    departureTimes: ['07:00', '10:00', '13:00', '15:30', '17:30'],
  },
  {
    id: 5,
    origin: 'Ohrid',
    destination: 'Ohrid Airport',
    operator: 'Ohrid Airport Shuttle',
    season: 'Winter',
    departureTimes: ['05:45', '08:30', '11:45', '14:30', '18:15'],
  },

  // Outbound from Ohrid — Summer
  {
    id: 6,
    origin: 'Ohrid',
    destination: 'Struga',
    operator: 'Galeb Ohrid',
    season: 'Summer',
    departureTimes: ['05:45', '06:15', '06:45', '07:15', '07:45', '08:15', '09:00', '09:45', '10:30', '11:15', '12:00', '12:45', '13:30', '14:15', '15:00', '15:45', '16:30', '17:15', '18:00', '18:45', '19:30', '20:15', '21:00', '22:00', '23:00'],
  },
  {
    id: 7,
    origin: 'Ohrid',
    destination: 'Skopje',
    operator: 'Galeb Ohrid / Classic Company',
    season: 'Summer',
    departureTimes: ['05:00', '06:30', '08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00'],
  },
  {
    id: 8,
    origin: 'Ohrid',
    destination: 'Pestani',
    operator: 'JP Ohridski Komunalec / Local Line',
    season: 'Summer',
    departureTimes: ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'],
  },
  {
    id: 9,
    origin: 'Ohrid',
    destination: 'St. Naum',
    operator: 'Galeb Ohrid',
    season: 'Summer',
    departureTimes: ['06:30', '08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00'],
  },
  {
    id: 10,
    origin: 'Ohrid',
    destination: 'Ohrid Airport',
    operator: 'Ohrid Airport Shuttle',
    season: 'Summer',
    departureTimes: ['04:45', '06:30', '08:15', '10:00', '12:00', '14:00', '16:15', '18:30', '20:45', '22:30'],
  },

  // Return to Ohrid — Winter
  {
    id: 11,
    origin: 'Struga',
    destination: 'Ohrid',
    operator: 'Galeb Ohrid',
    season: 'Winter',
    departureTimes: ['06:15', '07:00', '07:45', '08:45', '09:45', '10:45', '11:45', '12:45', '13:45', '14:45', '15:45', '16:45', '17:45', '18:45', '19:45', '20:45', '21:45'],
  },
  {
    id: 12,
    origin: 'Skopje',
    destination: 'Ohrid',
    operator: 'Galeb Ohrid / Classic Company',
    season: 'Winter',
    departureTimes: ['06:00', '08:00', '10:00', '12:30', '14:30', '16:30', '18:30', '20:00'],
  },
  {
    id: 13,
    origin: 'Pestani',
    destination: 'Ohrid',
    operator: 'JP Ohridski Komunalec / Local Line',
    season: 'Winter',
    departureTimes: ['07:00', '08:30', '10:30', '12:30', '14:30', '16:00', '17:30', '19:30', '21:00'],
  },
  {
    id: 14,
    origin: 'St. Naum',
    destination: 'Ohrid',
    operator: 'Galeb Ohrid',
    season: 'Winter',
    departureTimes: ['08:00', '11:00', '14:00', '16:30', '18:30'],
  },
  {
    id: 15,
    origin: 'Ohrid Airport',
    destination: 'Ohrid',
    operator: 'Ohrid Airport Shuttle',
    season: 'Winter',
    departureTimes: ['06:30', '09:15', '12:30', '15:15', '19:00'],
  },

  // Return to Ohrid — Summer
  {
    id: 16,
    origin: 'Struga',
    destination: 'Ohrid',
    operator: 'Galeb Ohrid',
    season: 'Summer',
    departureTimes: ['06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:15', '10:00', '10:45', '11:30', '12:15', '13:00', '13:45', '14:30', '15:15', '16:00', '16:45', '17:30', '18:15', '19:00', '19:45', '20:30', '21:15', '22:15', '23:15'],
  },
  {
    id: 17,
    origin: 'Skopje',
    destination: 'Ohrid',
    operator: 'Galeb Ohrid / Classic Company',
    season: 'Summer',
    departureTimes: ['05:30', '07:00', '08:30', '10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00', '20:30'],
  },
  {
    id: 18,
    origin: 'Pestani',
    destination: 'Ohrid',
    operator: 'JP Ohridski Komunalec / Local Line',
    season: 'Summer',
    departureTimes: ['06:30', '07:30', '08:30', '09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30', '21:30', '22:30'],
  },
  {
    id: 19,
    origin: 'St. Naum',
    destination: 'Ohrid',
    operator: 'Galeb Ohrid',
    season: 'Summer',
    departureTimes: ['07:30', '09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00'],
  },
  {
    id: 20,
    origin: 'Ohrid Airport',
    destination: 'Ohrid',
    operator: 'Ohrid Airport Shuttle',
    season: 'Summer',
    departureTimes: ['05:30', '07:15', '09:00', '10:45', '12:45', '14:45', '17:00', '19:15', '21:30', '23:15'],
  },
];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function getPreviewRoutes(season: Season): BusRoute[] {
  const nowMinutes = toMinutes(getSkopjeCurrentHHMM());
  const filtered =
    season === 'All'
      ? SEED_ROUTES
      : SEED_ROUTES.filter((r) => r.season === season);

  return filtered
    .map((route) => {
      const sorted = [...route.departureTimes].sort();
      const nextToday = sorted.find((t) => toMinutes(t) >= nowMinutes);
      if (nextToday) {
        return {
          ...route,
          departureTimes: sorted,
          nextDeparture: nextToday,
          minutesUntilNext: Math.max(0, toMinutes(nextToday) - nowMinutes),
          isTomorrow: false,
        };
      }
      const firstTomorrow = sorted[0] ?? null;
      return {
        ...route,
        departureTimes: sorted,
        nextDeparture: firstTomorrow,
        minutesUntilNext: firstTomorrow ? 24 * 60 - nowMinutes + toMinutes(firstTomorrow) : null,
        isTomorrow: true,
      };
    })
    .sort((a, b) => (a.minutesUntilNext ?? 9999) - (b.minutesUntilNext ?? 9999));
}

const MK_REPORT_OVERRIDES: Record<
  number,
  { sourceTitle: string; title: string; description: string }
> = {
  1: {
    sourceTitle: 'Water outage on Blvd. Turisticka',
    title: 'Прекин на вода на Бул. Туристичка',
    description:
      'Целосен прекин на водоснабдувањето кај кружниот тек на Бул. Туристичка од 14:00 часот. Екипи се на терен кај главниот вентил.',
  },
  2: {
    sourceTitle: 'Ohrid → Struga departure delayed by 15 min',
    title: 'Автобусот Охрид → Струга доцни 15 мин',
    description:
      'Автобусот е задржан во густ сообраќај кај крстосницата Подмоље. Патниците на Главната станица се известени за доцнење од 15 минути.',
  },
  3: {
    sourceTitle: 'Deep pothole on cobblestone approach to Upper Gate',
    title: 'Длабока ударна дупка пред Горна Порта',
    description:
      'Широка дупка полна со вода на калдрмата пред влезот кај Горна Порта во Стар Град. Опасна за велосипедисти и пониски возила.',
  },
  4: {
    sourceTitle: 'Three streetlights out along Kej Makedonija',
    title: 'Три изгаснати светилки на Кеј Македонија',
    description:
      'Темен дел долж крајбрежното шеталиште меѓу пристаништето и градскиот парк. Отежнато движење во вечерните часови.',
  },
  5: {
    sourceTitle: 'Pack of stray dogs near Ohrid Green Market',
    title: 'Група бездомни кучиња кај Зелен Пазар',
    description:
      'Пет до шест бездомни кучиња се собираат околу јужниот влез на Зелениот Пазар и лаат по минувачи и доставни возила.',
  },
  6: {
    sourceTitle: 'Overflowing waste containers at Biljanini Izvori',
    title: 'Преполни контејнери кај Билјанини Извори',
    description:
      'Јавните контејнери кај паркингот на Билјанини Извори се преполни два дена и ветерот разнесува отпад.',
  },
};

export function localizeSeedReport(
  report: Report,
  lang: Language,
  isPreviewMode = false,
): Report {
  if (!isPreviewMode || lang !== 'mk') return report;
  const mk = MK_REPORT_OVERRIDES[report.id];
  if (!mk || report.title !== mk.sourceTitle) return report;
  return { ...report, title: mk.title, description: mk.description };
}

export function getPreviewReports(): Report[] {
  const now = Date.now();
  return [
    {
      id: 1,
      reportType: 'Outage',
      category: 'Water',
      title: 'Water outage on Blvd. Turisticka',
      description:
        'Complete water cut affecting residential buildings near the Blvd. Turisticka roundabout — crews spotted at the main valve.',
      lat: 41.1195,
      lng: 20.8075,
      routeId: null,
      route: null,
      photoUrl: null,
      status: 'Open',
      confirmations: 4,
      commentCount: 2,
      createdAt: new Date(now - 35 * 60_000).toISOString(),
    },
    {
      id: 2,
      reportType: 'BusDelay',
      category: 'LateBus',
      title: 'Ohrid → Struga departure delayed by 15 min',
      description:
        'Bus is held up in heavy traffic near Podmolje junction. Waiting passengers at the main bus station were advised of a 15-minute delay.',
      lat: 41.1256,
      lng: 20.8085,
      routeId: 1,
      route: {
        id: 1,
        origin: 'Ohrid',
        destination: 'Struga',
        operator: 'Galeb Ohrid',
        season: 'Winter',
      },
      photoUrl: null,
      status: 'Open',
      confirmations: 3,
      commentCount: 1,
      createdAt: new Date(now - 48 * 60_000).toISOString(),
    },
    {
      id: 3,
      reportType: 'Issue',
      category: 'Pothole',
      title: 'Deep pothole on cobblestone approach to Upper Gate',
      description:
        'Wide, water-filled pothole right before the Upper Gate (Gorna Porta) entrance in Old Town. Risky for cyclists and low-clearance cars.',
      lat: 41.1149,
      lng: 20.7939,
      routeId: null,
      route: null,
      photoUrl: null,
      status: 'Open',
      confirmations: 2,
      createdAt: new Date(now - 3 * 3_600_000).toISOString(),
    },
    {
      id: 4,
      reportType: 'Issue',
      category: 'Streetlight',
      title: 'Three streetlights out along Kej Makedonija',
      description:
        'Dark stretch along the lakeside promenade between the harbor pier and the city park. Makes evening walks unsafe.',
      lat: 41.1118,
      lng: 20.8018,
      routeId: null,
      route: null,
      photoUrl: null,
      status: 'InProgress',
      confirmations: 5,
      createdAt: new Date(now - 7 * 3_600_000).toISOString(),
    },
    {
      id: 5,
      reportType: 'Issue',
      category: 'StrayDogs',
      title: 'Pack of stray dogs near Ohrid Green Market',
      description:
        'Five to six stray dogs congregating around the south entrance of the Green Market (Zelen Pazar), barking at pedestrians and delivery vans.',
      lat: 41.1168,
      lng: 20.8022,
      routeId: null,
      route: null,
      photoUrl: null,
      status: 'Open',
      confirmations: 2,
      createdAt: new Date(now - 12 * 3_600_000).toISOString(),
    },
    {
      id: 6,
      reportType: 'Issue',
      category: 'Trash',
      title: 'Overflowing waste containers at Biljanini Izvori',
      description:
        'Public dumpsters near the parking area at Biljanini Izvori have been overflowing for two days and wind is scattering litter.',
      lat: 41.1072,
      lng: 20.8145,
      routeId: null,
      route: null,
      photoUrl: null,
      status: 'Open',
      confirmations: 1,
      commentCount: 0,
      createdAt: new Date(now - 24 * 3_600_000).toISOString(),
    },
  ];
}

export function getPreviewComments(reportId: number, lang: Language): ReportComment[] {
  const now = Date.now();
  if (reportId === 1) {
    return [
      {
        id: 101,
        reportId: 1,
        authorId: null,
        authorName: lang === 'mk' ? 'Марија Т.' : 'Marija T.',
        authorRole: 'Resident',
        body:
          lang === 'mk'
            ? 'Во зградите спроти аптеката сè уште нема вода.'
            : 'Still no water in the buildings across from the pharmacy.',
        createdAt: new Date(now - 22 * 60_000).toISOString(),
      },
      {
        id: 102,
        reportId: 1,
        authorId: 1,
        authorName: 'Ohrid Super Admin',
        authorRole: 'SuperAdmin',
        body:
          lang === 'mk'
            ? 'Екипата на ЈП Водовод потврди замена на вентил — се очекува враќање за ~45 мин.'
            : 'JP Vodovod crew confirmed valve repair in progress — restoration expected in ~45 min.',
        createdAt: new Date(now - 10 * 60_000).toISOString(),
      },
    ];
  }
  if (reportId === 2) {
    return [
      {
        id: 103,
        reportId: 2,
        authorId: null,
        authorName: lang === 'mk' ? 'Стефан К.' : 'Stefan K.',
        authorRole: 'Resident',
        body:
          lang === 'mk'
            ? 'Автобусот штотуку помина кај Подмоље, стигнува за 5–10 минути.'
            : 'Bus just passed Podmolje — should reach the station in 5–10 minutes.',
        createdAt: new Date(now - 14 * 60_000).toISOString(),
      },
    ];
  }
  return [];
}
