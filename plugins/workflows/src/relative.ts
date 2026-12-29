import { formatRelativeTime } from '@timon/ui';

export function formatRelative(ms: number | null | undefined): string {
  if (!ms) return '—';
  return formatRelativeTime(ms);
}
