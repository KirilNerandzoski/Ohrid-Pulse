import type { Language } from '../i18n/translations';
import type { ReportStatus } from '../types';
import { getStatusLabel, STATUS_META } from '../utils/categories';

interface StatusBadgeProps {
  status: ReportStatus;
  lang: Language;
}

export function StatusBadge({ status, lang }: StatusBadgeProps) {
  const meta = STATUS_META[status] ?? STATUS_META.Open;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] ${meta.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      {getStatusLabel(status, lang)}
    </span>
  );
}
