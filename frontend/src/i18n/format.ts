import type { Language } from './translations';

export function localeFor(language: Language): string {
  if (language === 'fr') return 'fr-FR';
  if (language === 'ar') return 'ar-SA';
  return 'en-US';
}

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(localeFor(language)).format(value);
}

export function formatPercent(value: number, language: Language): string {
  return new Intl.NumberFormat(localeFor(language), {
    style: 'percent', maximumFractionDigits: 1,
  }).format(value / 100);
}

export function formatLongDate(value: Date, language: Language): string {
  return new Intl.DateTimeFormat(localeFor(language), {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  }).format(value);
}

export function formatShortDate(value: string, language: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(localeFor(language), { month: 'short', day: 'numeric' }).format(date);
}

export function formatWeekday(value: string, language: Language): string {
  return new Intl.DateTimeFormat(localeFor(language), { weekday: 'short', timeZone: 'UTC' }).format(new Date(value));
}

export function formatRelativeMinutes(minutesAgo: number, language: Language): string {
  const formatter = new Intl.RelativeTimeFormat(localeFor(language), { numeric: 'auto' });
  if (minutesAgo < 60) return formatter.format(-minutesAgo, 'minute');
  if (minutesAgo < 1440) return formatter.format(-Math.round(minutesAgo / 60), 'hour');
  return formatter.format(-Math.round(minutesAgo / 1440), 'day');
}

export function formatDuration(seconds: number, language: Language): string {
  const locale = localeFor(language);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const parts: string[] = [];
  if (minutes > 0) parts.push(new Intl.NumberFormat(locale, { style: 'unit', unit: 'minute', unitDisplay: 'short' }).format(minutes));
  if (remainingSeconds > 0 || parts.length === 0) {
    parts.push(new Intl.NumberFormat(locale, { style: 'unit', unit: 'second', unitDisplay: 'short' }).format(remainingSeconds));
  }
  return parts.join(' ');
}
