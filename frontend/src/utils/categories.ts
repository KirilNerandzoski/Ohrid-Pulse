import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { ReportStatus, ReportType } from '../types';

export const OHRID_CENTER: [number, number] = [41.1231, 20.8016];
export const OHRID_BUS_STATION: [number, number] = [41.1256, 20.8085];

export interface NeighborhoodPreset {
  id: string;
  labelEn: string;
  labelMk: string;
  lat: number;
  lng: number;
}

export const OHRID_NEIGHBORHOODS: NeighborhoodPreset[] = [
  { id: 'turisticka', labelEn: 'Blvd. Turisticka', labelMk: 'Бул. Туристичка', lat: 41.1195, lng: 20.8075 },
  { id: 'oldtown', labelEn: 'Old Town', labelMk: 'Стар Град', lat: 41.1149, lng: 20.7939 },
  { id: 'kej', labelEn: 'Kej Makedonija', labelMk: 'Кеј Македонија', lat: 41.1118, lng: 20.8018 },
  { id: 'busstation', labelEn: 'Main Bus Station', labelMk: 'Автобуска станица', lat: 41.1256, lng: 20.8085 },
  { id: 'market', labelEn: 'Green Market', labelMk: 'Зелен Пазар', lat: 41.1168, lng: 20.8022 },
  { id: 'biljanini', labelEn: 'Biljanini Izvori', labelMk: 'Билјанини Извори', lat: 41.1072, lng: 20.8145 },
];

export const CATEGORIES_BY_TYPE: Record<ReportType, string[]> = {
  Issue: ['Pothole', 'Streetlight', 'Trash', 'StrayDogs'],
  Outage: ['Water', 'Power'],
  BusDelay: ['LateBus', 'CancelledBus'],
};

export const REPORT_TYPE_META: Record<
  ReportType,
  {
    pinColor: string;
    pinShape: 'diamond' | 'circle' | 'square';
    pinSize: number;
    textClass: string;
    tagBg: string;
    tagText: string;
    tagBorder: string;
    dotClass: string;
  }
> = {
  Outage: {
    pinColor: '#9E2A2B',
    pinShape: 'diamond',
    pinSize: 36,
    textClass: 'text-garnet-700',
    tagBg: 'bg-garnet-50',
    tagText: 'text-garnet-800',
    tagBorder: 'border-garnet-200',
    dotClass: 'bg-garnet-700',
  },
  Issue: {
    pinColor: '#9A4310',
    pinShape: 'circle',
    pinSize: 30,
    textClass: 'text-ochre-700',
    tagBg: 'bg-ochre-50',
    tagText: 'text-ochre-800',
    tagBorder: 'border-ochre-200',
    dotClass: 'bg-ochre-700',
  },
  BusDelay: {
    pinColor: '#1E468A',
    pinShape: 'square',
    pinSize: 32,
    textClass: 'text-cobalt-700',
    tagBg: 'bg-cobalt-50',
    tagText: 'text-cobalt-800',
    tagBorder: 'border-cobalt-200',
    dotClass: 'bg-cobalt-700',
  },
};

export const STATUS_META: Record<ReportStatus, { text: string; dot: string }> = {
  Open: {
    text: 'text-ink-900',
    dot: 'bg-ink-900',
  },
  InProgress: {
    text: 'text-brass-800',
    dot: 'bg-brass-600',
  },
  Resolved: {
    text: 'text-pine-700',
    dot: 'bg-pine-700',
  },
};

export function getTypeLabel(reportType: ReportType, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (reportType) {
    case 'Outage':
      return t.typeOutage;
    case 'Issue':
      return t.typeIssue;
    case 'BusDelay':
      return t.typeBusDelay;
  }
}

export function getFilterLabel(filter: 'All' | ReportType, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (filter) {
    case 'All':
      return t.filterAll;
    case 'Outage':
      return t.filterOutage;
    case 'Issue':
      return t.filterIssue;
    case 'BusDelay':
      return t.filterBusDelay;
  }
}

export function getStatusLabel(status: ReportStatus, lang: Language): string {
  const t = TRANSLATIONS[lang];
  switch (status) {
    case 'Open':
      return t.statusOpen;
    case 'InProgress':
      return t.statusInProgress;
    case 'Resolved':
      return t.statusResolved;
  }
}

export function getCategoryLabel(category: string, lang: Language): string {
  const t = TRANSLATIONS[lang];
  const map: Record<string, string> = {
    pothole: t.catPothole,
    streetlight: t.catStreetlight,
    trash: t.catTrash,
    straydogs: t.catStrayDogs,
    water: t.catWater,
    power: t.catPower,
    latebus: t.catLateBus,
    cancelledbus: t.catCancelledBus,
  };
  return map[category.toLowerCase()] ?? category.replace(/([a-z])([A-Z])/g, '$1 $2');
}

export function getStatusOptions(lang: Language): { value: ReportStatus; label: string }[] {
  return [
    { value: 'Open', label: getStatusLabel('Open', lang) },
    { value: 'InProgress', label: getStatusLabel('InProgress', lang) },
    { value: 'Resolved', label: getStatusLabel('Resolved', lang) },
  ];
}
