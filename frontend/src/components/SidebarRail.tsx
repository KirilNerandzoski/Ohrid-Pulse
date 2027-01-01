import {
  Bus,
  Home,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { AuthMode, TabId, User } from '../types';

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
  user: User | null;
  onOpenAuth: (mode?: AuthMode) => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  onRefresh: () => void;
  onOpenAbout: () => void;
  onOpenNewReport: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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
  user,
  onOpenAuth,
  onOpenChangePassword,
  onLogout,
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
      aria-label={t.navAria}
      className="hidden w-[268px] shrink-0 flex-col justify-between border-r border-brass-600/80 bg-velvet-900 px-6 py-7 text-pearl-100 lg:flex"
    >
      <div>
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

        <nav className="mt-9 space-y-1.5" aria-label={t.navAria}>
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
                    : 'border-transparent text-velvet-mist hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${isActive ? 'text-brass-400' : 'text-velvet-muted'}`}
                    strokeWidth={isActive ? 2.1 : 1.8}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                {count !== undefined && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive ? 'text-brass-300' : 'text-velvet-muted'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenNewReport}
          className="mt-6 flex min-h-[46px] w-full items-center justify-center gap-2 rounded bg-brass-400 px-4 text-xs font-bold uppercase tracking-[0.08em] text-velvet-900 transition-colors hover:bg-brass-300"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
          {t.newReportCta}
        </button>

        {/* Resident Account Status / Sign-In Block */}
        <div className="mt-5 rounded border border-white/15 bg-velvet-950/45 p-3">
          {user ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-brass-400/60 bg-brass-400/15 font-mono text-xs font-bold text-brass-300">
                  {getInitials(user.displayName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-xs font-semibold text-white">
                      {user.displayName}
                    </p>
                  </div>
                  {user.role === 'SuperAdmin' ? (
                    <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-brass-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-brass-300">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {t.superAdminBadge}
                    </span>
                  ) : (
                    <p className="truncate text-[11px] text-velvet-mist">{user.email}</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onOpenChangePassword}
                  title={t.changePasswordBtn}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded border border-white/15 bg-white/[0.04] px-2 text-[11px] font-semibold text-velvet-light transition-colors hover:bg-white/10 hover:text-white"
                >
                  <KeyRound className="h-3.5 w-3.5 shrink-0 text-brass-300" aria-hidden="true" />
                  <span className="truncate">{t.authPasswordField}</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex min-h-[40px] items-center justify-center gap-1 rounded border border-white/15 bg-white/[0.04] px-2 text-[11px] font-semibold text-velvet-light transition-colors hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0 text-brass-300" aria-hidden="true" />
                  <span className="truncate">{t.signOut}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-velvet-mist">
                <Lock className="h-3 w-3 text-brass-400" aria-hidden="true" />
                <span>{t.guestModeLabel}</span>
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded border border-brass-400/50 bg-white/[0.06] px-3 text-xs font-semibold text-white transition-colors hover:bg-white/15"
              >
                <LogIn className="h-3.5 w-3.5 text-brass-300" aria-hidden="true" />
                <span>{t.signIn}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3.5 border-t border-white/15 pt-4">
        <button
          type="button"
          onClick={onOpenAbout}
          className="flex min-h-[42px] w-full items-center justify-between rounded border border-white/15 bg-velvet-950/45 px-3 text-xs font-semibold text-velvet-light transition-colors hover:border-brass-400/50 hover:bg-white/10 hover:text-white"
        >
          <span className="inline-flex items-center gap-2">
            <PhoneCall className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
            <span>{t.emergencyGuideLabel}</span>
          </span>
          <span className="font-mono text-[11px] font-bold text-brass-300">112</span>
        </button>

        <div>
          <div className="font-mono text-[22px] font-medium leading-none tracking-tight text-white tabular-nums">
            {clockTime}{' '}
            <span className="text-xs font-semibold text-brass-300">{clockTz}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-velvet-mist">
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
            aria-label={t.langAria}
            className="inline-flex h-11 items-center rounded border border-white/20 bg-velvet-950/50 p-0.5"
          >
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              aria-pressed={lang === 'en'}
              className={`h-full min-w-[40px] rounded px-2.5 text-xs font-semibold transition-colors ${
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
              className={`h-full min-w-[40px] rounded px-2.5 text-xs font-semibold transition-colors ${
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
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label={t.refreshAria}
            className="inline-flex h-11 w-11 items-center justify-center rounded border border-white/20 text-velvet-light transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-brass-400' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </aside>
  );
}
