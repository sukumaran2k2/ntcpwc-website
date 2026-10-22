const compactFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const fullFormat = new Intl.NumberFormat('en');

export const compact = (n) => compactFormat.format(n || 0);
export const full = (n) => fullFormat.format(n || 0);

// "2026-10-22" -> "22 Oct"
export function shortDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function longDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

// Percentage change against the previous period; null when there is nothing to compare with.
export function change(current, previous) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

// Round the axis maximum up to a tidy number so the ticks read 0 / 25 / 50 / 75 / 100.
export function niceMax(value) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => value / (s * magnitude) <= 4) ?? 10;
  return Math.ceil(value / (step * magnitude)) * step * magnitude;
}
