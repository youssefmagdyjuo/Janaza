import type { LanguageCode } from '@/types/models';

/**
 * Egyptian / Standard Arabic month names — explicitly NEVER Moroccan/Maghrebi names
 * (always "ديسمبر", never "دجنبر").
 */
export const EGYPTIAN_ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

export const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const ARABIC_WEEKDAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

export const ENGLISH_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(date: Date | string, now: Date = new Date()): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  return isSameCalendarDay(d, now);
}

export function isTomorrow(date: Date | string, now: Date = new Date()): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  return isSameCalendarDay(d, tomorrow);
}

export function formatTime12h(dateInput: Date | string, lang: LanguageCode): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const hours24 = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const isPM = hours24 >= 12;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  if (lang === 'ar') {
    return `${hours12}:${minutes} ${isPM ? 'م' : 'ص'}`;
  }
  return `${hours12}:${minutes} ${isPM ? 'PM' : 'AM'}`;
}

export function formatDateLocalized(
  dateInput: Date | string,
  lang: LanguageCode,
  includeWeekday = false
): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const day = date.getDate();
  const monthIdx = date.getMonth();
  const year = date.getFullYear();

  if (lang === 'ar') {
    const monthName = EGYPTIAN_ARABIC_MONTHS[monthIdx] ?? 'ديسمبر';
    const weekday = ARABIC_WEEKDAYS[date.getDay()] ?? '';
    return includeWeekday ? `${weekday}، ${day} ${monthName} ${year}` : `${day} ${monthName} ${year}`;
  }

  const monthName = ENGLISH_MONTHS[monthIdx] ?? 'December';
  const weekday = ENGLISH_WEEKDAYS[date.getDay()] ?? '';
  return includeWeekday ? `${weekday}, ${monthName} ${day}, ${year}` : `${monthName} ${day}, ${year}`;
}

export function formatDateTimeLocalized(
  dateInput: Date | string,
  lang: LanguageCode
): string {
  return `${formatDateLocalized(dateInput, lang, true)} • ${formatTime12h(dateInput, lang)}`;
}

export function formatRelativeDayBadge(
  dateInput: Date | string,
  lang: LanguageCode,
  now: Date = new Date()
): string {
  if (isToday(dateInput, now)) return lang === 'ar' ? 'اليوم' : 'Today';
  if (isTomorrow(dateInput, now)) return lang === 'ar' ? 'غدًا' : 'Tomorrow';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const month =
    lang === 'ar'
      ? EGYPTIAN_ARABIC_MONTHS[date.getMonth()]
      : ENGLISH_MONTHS[date.getMonth()]?.slice(0, 3);
  return `${date.getDate()} ${month ?? ''}`;
}

export function toDateInputValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toTimeInputValue(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
