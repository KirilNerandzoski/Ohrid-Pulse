import { Bus, Home, Info, MapPin, Plus, RefreshCw } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { TabId } from '../types';

interface SidebarRailProps {
  activeTab: TabId;
  onChangeTab: (tab: TabId) => void;
  routeCount: number;
  activeReportCount: number;
  clockTime: string;
  clockTz: string;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  isRefreshing: boolean;
  lastUpdatedTime: string | null;
  onRefresh: () => void;
  onOpenAbout: () => void;
  onOpenNewReport: () => void;
}

export function SidebarRail({
  activeTab,
  onChangeTab,
  routeCount,
  activeReportCount,
  clockTime,
  clockTz,
  lang,
  onToggleLang,
  isRefreshing,
  lastUpdatedTime,
  onRefresh,
  onOpenAbout,
  onOpenNewReport,
}: SidebarRailProps) {
  const t = TRANSLATIONS[lang];

  const items: { id: TabId; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'transit', label: t.navTransit, icon: Bus, count: routeCount > 0 ? routeCount : undefined },
    { id: 'map', label: t.navMap, icon: MapPin, count: activeReportCount > 0 ? activeReportCount : undefined },
  ];

  return (
    <aside
      aria-label="Primary navigation"
      className="hidden w-[268px] shrink-0 flex-col justify-between border-r border-brass-600/80 bg-velvet-900 px-6 py-8 text-pearl-100 lg:flex"
    >
      <div>
        {/* Editorial Wordmark */}
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          className="group block text-left"
        >
          <span className="block font-serif text-[30px] font-medium leading-none tracking-[-0.015em] text-white transition-opacity group-hover:opacity-90">
            {t.appName}
          </span>
          <span className="mt-2 block text-[11px] font-semibold uppercase tracking-[0.14em] text-brass-300">
            {t.appSubtitle}
          </span>
        </button>

        {/* Vertical Navigation */}
        <nav className="mt-10 space-y-1.5" aria-label="Sections">
          {items.map(({ id, label, icon: Icon, count }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[46px] w-full items-center justify-between rounded border px-3.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-brass-400/40 bg-white/[0.09] text-white'
                    : 'border-transparent text-[#B8C7D6] hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-brass-400' : 'text-[#8FA5BA]'}`}
                    strokeWidth={isActive ? 2.1 : 1.8}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                {count !== undefined && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive ? 'text-brass-300' : 'text-[#8FA5BA]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Primary Burnished Brass Report Action */}
        <button
          type="button"
          onClick={onOpenNewReport}
          className="mt-7 flex min-h-[46px] w-full items-center justify-center gap-2 rounded bg-brass-400 px-4 text-xs font-bold uppercase tracking-[0.08em] text-velvet-900 transition-colors hover:bg-brass-300"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
          {t.newReportCta}
        </button>
      </div>

      {/* Rail Footer: Live Ohrid Clock, Language & Utilities */}
      <div className="space-y-4 border-t border-white/15 pt-5">
        <div>
          <div className="font-mono text-[22px] font-medium leading-none tracking-tight text-white tabular-nums">
            {clockTime}{' '}
            <span className="text-xs font-semibold text-brass-300">{clockTz}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-[#A5B8CB]">
            <span>{t.ohridLocation}</span>
            {lastUpdatedTime && (
              <span className="font-mono text-[11px]">
                {t.updatedAt} {lastUpdatedTime}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Language"
            className="inline-flex h-10 items-center rounded border border-white/20 bg-velvet-950/50 p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              aria-pressed={lang === 'en'}
              className={`h-full rounded px-2.5 text-xs font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-brass-400 text-velvet-900'
                  : 'text-[#B8C7D6] hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('mk')}
              aria-pressed={lang === 'mk'}
              className={`h-full rounded px-2.5 text-xs font-semibold transition-colors ${
                lang === 'mk'
                  ? 'bg-brass-400 text-velvet-900'
                  : 'text-[#B8C7D6] hover:text-white'
              }`}
            >
              МК
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenAbout}
              aria-label={t.aboutAria}
              className="inline-flex h-10 w-10 items-center justify-center rounded text-[#B8C7D6] transition-colors hover:bg-white/10 hover:text-white"
            >
              <Info className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label={t.refreshAria}
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-white/20 text-[#D8E2EC] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-brass-400' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
