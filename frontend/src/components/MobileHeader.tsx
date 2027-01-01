import { useEffect, useRef, useState } from 'react';
import { Clock, KeyRound, LogIn, LogOut, PhoneCall, RefreshCw, ShieldCheck } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { AuthMode, TabId, User } from '../types';

interface MobileHeaderProps {
  onChangeTab: (tab: TabId) => void;
  clockTime: string;
  lang: Language;
  onToggleLang: (lang: Language) => void;
  isRefreshing: boolean;
  user: User | null;
  onOpenAuth: (mode?: AuthMode) => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  onRefresh: () => void;
  onOpenAbout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MobileHeader({
  onChangeTab,
  clockTime,
  lang,
  onToggleLang,
  isRefreshing,
  user,
  onOpenAuth,
  onOpenChangePassword,
  onLogout,
  onRefresh,
  onOpenAbout,
}: MobileHeaderProps) {
  const t = TRANSLATIONS[lang];
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="shrink-0 z-30 border-b border-brass-600/80 bg-velvet-900 text-pearl-100 lg:hidden">
      <div className="flex h-14 items-center justify-between gap-1 px-2.5 sm:gap-2 sm:px-5">
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          className="flex min-h-[44px] min-w-0 items-center text-left"
        >
          <span className="truncate whitespace-nowrap font-serif text-[18px] font-medium tracking-[-0.01em] text-white sm:text-xl">
            {t.appName}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <div
            className="hidden h-11 items-center gap-1 rounded border border-white/15 bg-velvet-950/50 px-2 font-mono text-xs font-medium text-white tabular-nums sm:inline-flex"
            title={t.ohridTime}
          >
            <Clock className="h-3.5 w-3.5 text-brass-400" aria-hidden="true" />
            <span>{clockTime}</span>
          </div>

          {/* Single 44×44 language switch on <640px prevents 375px MK wordmark clipping */}
          <button
            type="button"
            onClick={() => onToggleLang(lang === 'en' ? 'mk' : 'en')}
            aria-label={t.langAria}
            className="inline-flex h-11 w-11 items-center justify-center rounded border border-white/20 bg-velvet-950/50 text-xs font-bold text-brass-300 transition-colors hover:bg-white/10 hover:text-white sm:hidden"
          >
            {lang === 'en' ? 'МК' : 'EN'}
          </button>

          <div
            role="group"
            aria-label={t.langAria}
            className="hidden h-11 items-center rounded border border-white/15 bg-velvet-950/50 p-0.5 sm:inline-flex"
          >
            <button
              type="button"
              onClick={() => onToggleLang('en')}
              aria-pressed={lang === 'en'}
              className={`h-full min-w-[36px] rounded px-2 text-xs font-semibold transition-colors ${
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
              className={`h-full min-w-[36px] rounded px-2 text-xs font-semibold transition-colors ${
                lang === 'mk'
                  ? 'bg-brass-400 text-velvet-900'
                  : 'text-velvet-mist hover:text-white'
              }`}
            >
              МК
            </button>
          </div>

          {/* Account / Sign-in Control */}
          <div ref={menuRef} className="relative">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label={t.accountLabel}
                  className="inline-flex h-11 w-11 items-center justify-center rounded border border-brass-400/60 bg-brass-400/20 font-mono text-xs font-bold text-brass-300 hover:bg-brass-400/30"
                >
                  {getInitials(user.displayName)}
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-12 z-50 w-56 rounded border border-brass-600/60 bg-pearl-50 p-3 text-velvet-900 shadow-xl">
                    <p className="truncate text-xs font-bold text-velvet-900">
                      {user.displayName}
                    </p>
                    {user.role === 'SuperAdmin' && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded bg-velvet-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-brass-300">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {t.superAdminBadge}
                      </span>
                    )}
                    <p className="mt-0.5 truncate text-[11px] text-ink-600">{user.email}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenChangePassword();
                      }}
                      className="mt-2.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                      {t.changePasswordBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="mt-1.5 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded border border-pearl-400 bg-white px-3 text-xs font-semibold text-velvet-900 hover:bg-pearl-200"
                    >
                      <LogOut className="h-3.5 w-3.5 text-brass-700" aria-hidden="true" />
                      {t.signOut}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                aria-label={t.signIn}
                className="inline-flex h-11 items-center gap-1 rounded border border-brass-400/50 bg-white/[0.08] px-2.5 text-xs font-semibold text-white hover:bg-white/15"
              >
                <LogIn className="h-3.5 w-3.5 text-brass-300" aria-hidden="true" />
                <span>{t.signIn}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAbout}
            aria-label={t.aboutAria}
            title={t.emergencyGuideLabel}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-brass-300 hover:bg-white/10 hover:text-white"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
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
