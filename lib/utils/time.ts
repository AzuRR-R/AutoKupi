/**
 * Format a date/ISO string as a human-readable relative time string (Bosnian).
 * < 60s   → "upravo sada"
 * < 60min → "prije {n} min"
 * < 24h   → "prije {n} h"
 * else    → "prije {n} dana"
 */
export function formatRelativeTime(input: string | Date): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return 'upravo sada';
  if (diffMin < 60) return `prije ${diffMin} min`;
  if (diffHour < 24) return `prije ${diffHour} h`;
  return `prije ${diffDay} dana`;
}
