import { Bus, Home, MapPin } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  activeReportCount: number;
  lang: Language;
}

const NAV_ITEMS: { id: TabId; icon: typeof Home }[] = [
  { id: 'home', icon: Home },
  { id: 'transit', icon: Bus },
  { id: 'map', icon: MapPin },
];

export function BottomNav({ activeTab, onChangeTab, activeReportCount, lang }: BottomNavProps) {
  const t = TRANSLATIONS[lang];

  const getLabel = (id: TabId) => {
    if (id === 'home') return t.navHome;
    if (id === 'transit') return t.navTransit;
    return t.navMap;
  };

  return (
    <nav
      aria-label={t.mobileNavAria}
      className="shrink-0 z-50 border-t border-brass-600/70 bg-velvet-900 pb-safe lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-3 px-1">
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-medium transition-colors ${
                isActive ? 'text-white' : 'text-velvet-mist hover:text-white'
              }`}
            >
              {isActive && (
                <span
                  className="absolute inset-x-4 top-0 h-[2.5px] bg-brass-400"
                  aria-hidden="true"
                />
              )}
              <span className="relative">
                <Icon
                  className={`h-5 w-5 ${isActive ? 'text-brass-400' : 'text-velvet-muted'}`}
                  strokeWidth={isActive ? 2.2 : 1.8}
                  aria-hidden="true"
                />
                {id === 'map' && activeReportCount > 0 && (
                  <span className="absolute -right-3.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded bg-pearl-200 px-1 font-mono text-[10px] font-bold leading-none text-velvet-900">
                    {activeReportCount > 99 ? '99+' : activeReportCount}
                  </span>
                )}
              </span>
              <span className="leading-none">{getLabel(id)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
