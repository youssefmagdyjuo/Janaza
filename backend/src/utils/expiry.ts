const HOUR_MS = 60 * 60 * 1000;
export const BURIAL_EXPIRY_HOURS = 2;
export const PRAYER_ONLY_EXPIRY_HOURS = 3;

/**
 * Auto-expiry rule:
 * - If burialTime exists: expiresAt = burialTime + 2 hours
 * - Otherwise: expiresAt = prayerTime + 3 hours
 */
export function computeExpiresAt(prayerTime: Date, burialTime?: Date | null): Date {
  if (burialTime && !Number.isNaN(burialTime.getTime())) {
    return new Date(burialTime.getTime() + BURIAL_EXPIRY_HOURS * HOUR_MS);
  }
  return new Date(prayerTime.getTime() + PRAYER_ONLY_EXPIRY_HOURS * HOUR_MS);
}

export function isNoticeExpired(expiresAt: Date | string, now: Date = new Date()): boolean {
  const ms = typeof expiresAt === 'string' ? new Date(expiresAt).getTime() : expiresAt.getTime();
  return ms <= now.getTime();
}

export function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
