import { Clock, Info, RefreshCw } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { TabId } from '../types';

interface MobileHeaderProps {
  onChangeTab: (tab: TabId) => void;
  clockTime: string;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenAbout: () => void;
}

export function MobileHeader({
  onChangeTab,
  clockTime,
  lang,
  onToggleLang,
  isRefreshing,
  onRefresh,
  onOpenAbout,
}: MobileHeaderProps) {
  const t = TRANSLATIONS[lang];

  return (
    <header className="shrink-0 z-30 border-b border-brass-600/80 bg-velvet-900 text-pearl-100 lg:hidden">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-5">
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          className="flex min-h-[44px] items-center gap-2 text-left"
        >
          <span className="whitespace-nowrap font-serif text-xl font-medium tracking-[-0.01em] text-white">
            {t.appName}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <div
            className="inline-flex h-11 items-center gap-1 rounded border border-white/15 bg-velvet-950/50 px-2 font-mono text-xs font-medium text-white tabular-nums"
            title={t.ohridTime}
          >
            <Clock className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
            <span>{clockTime}</span>
          </div>

          <div
            role="group"
            aria-label={t.langAria}
            className="inline-flex h-11 items-center rounded border border-white/15 bg-velvet-950/50 p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              aria-pressed={lang === 'en'}
              className={`h-full min-w-[34px] rounded px-2 text-xs font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-brass-400 text-velvet-900'
                  : 'text-velvet-mist hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('mk')}
              aria-pressed={lang === 'mk'}
              className={`h-full min-w-[34px] rounded px-2 text-xs font-semibold transition-colors ${
                lang === 'mk'
                  ? 'bg-brass-400 text-velvet-900'
                  : 'text-velvet-mist hover:text-white'
              }`}
            >
              МК
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAbout}
            aria-label={t.aboutAria}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-velvet-light hover:bg-white/10 hover:text-white"
          >
            <Info className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label={t.refreshAria}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-velvet-light hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-brass-400' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </header>
  );
}
