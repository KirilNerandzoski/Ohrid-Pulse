import type { Language } from '../i18n/translations';
import type { ReportType } from '../types';
import { getCategoryLabel, REPORT_TYPE_META } from '../utils/categories';

interface CategoryBadgeProps {
  reportType: ReportType;
  category: string;
  lang: Language;
}

export function CategoryBadge({ reportType, category, lang }: CategoryBadgeProps) {
  const meta = REPORT_TYPE_META[reportType];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] ${meta.textClass}`}
    >
      {meta.pinShape === 'diamond' && (
        <span className={`h-2 w-2 rotate-45 ${meta.dotClass}`} aria-hidden="true" />
      )}
      {meta.pinShape === 'circle' && (
        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      )}
      {meta.pinShape === 'square' && (
        <span className={`h-2 w-2 rounded-[2px] ${meta.dotClass}`} aria-hidden="true" />
      )}
      {getCategoryLabel(category, lang)}
    </span>
  );
}
