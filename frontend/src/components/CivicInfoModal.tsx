import { useEffect, useRef } from 'react';
import { Bus, Info, ShieldAlert, X } from 'lucide-react';
import type { Language } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';

interface CivicInfoModalProps {
  isOpen: boolean;
  lang: Language;
  onClose: () => void;
}

export function CivicInfoModal({ isOpen, lang, onClose }: CivicInfoModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="civic-info-title"
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-velvet-950/60 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-lg border border-brass-600/60 bg-pearl-100 shadow-2xl sm:rounded-md">
        <div className="flex items-center justify-between border-b border-brass-600/70 bg-velvet-900 px-5 py-4 text-pearl-100">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-brass-400" aria-hidden="true" />
            <h2 id="civic-info-title" className="font-serif text-xl font-medium text-white">
              {t.aboutTitle}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-11 w-11 items-center justify-center rounded text-[#B8C7D6] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-ink-700">
          <p>{t.aboutIntro}</p>

          <section className="space-y-1.5 border-t border-pearl-300 pt-4">
            <h3 className="flex items-center gap-2 font-serif text-base font-medium text-velvet-900">
              <ShieldAlert className="h-4 w-4 text-garnet-700" aria-hidden="true" />
              {t.aboutCommunityHeading}
            </h3>
            <p className="text-xs leading-relaxed text-ink-600">{t.aboutCommunityBody}</p>
          </section>

          <section className="space-y-2 border-t border-pearl-300 pt-4">
            <h3 className="font-serif text-base font-medium text-velvet-900">
              {t.aboutStatusHeading}
            </h3>
            <ul className="space-y-1.5 text-xs text-ink-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-velvet-900" />
                <span>{t.aboutStatusOpen}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brass-600" />
                <span>{t.aboutStatusProgress}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-pine-700" />
                <span>{t.aboutStatusResolved}</span>
              </li>
            </ul>
          </section>

          <section className="space-y-1.5 border-t border-pearl-300 pt-4">
            <h3 className="flex items-center gap-2 font-serif text-base font-medium text-velvet-900">
              <Bus className="h-4 w-4 text-brass-700" aria-hidden="true" />
              {t.aboutSeasonsHeading}
            </h3>
            <p className="text-xs leading-relaxed text-ink-600">{t.aboutSeasonsBody}</p>
          </section>
        </div>

        <div className="flex justify-end border-t border-pearl-300 bg-pearl-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded bg-velvet-900 px-5 text-sm font-semibold text-pearl-100 hover:bg-velvet-800"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
