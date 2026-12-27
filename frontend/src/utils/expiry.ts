import type { FuneralNotice } from '@/types/models';

const HOUR_MS = 60 * 60 * 1000;
export const BURIAL_EXPIRY_HOURS = 2;
export const PRAYER_ONLY_EXPIRY_HOURS = 3;

export function computeExpiresAt(
  prayerTimeISO: string,
  burialTimeISO?: string
): string {
  if (burialTimeISO) {
    const burialMs = new Date(burialTimeISO).getTime();
    if (!Number.isNaN(burialMs)) {
      return new Date(burialMs + BURIAL_EXPIRY_HOURS * HOUR_MS).toISOString();
    }
  }
  const prayerMs = new Date(prayerTimeISO).getTime();
  return new Date(prayerMs + PRAYER_ONLY_EXPIRY_HOURS * HOUR_MS).toISOString();
}

export function isNoticeExpired(
  notice: Pick<FuneralNotice, 'expiresAt'>,
  now: Date = new Date()
): boolean {
  return new Date(notice.expiresAt).getTime() <= now.getTime();
}

export function isNoticeActive(
  notice: Pick<FuneralNotice, 'status' | 'expiresAt'>,
  now: Date = new Date()
): boolean {
  return notice.status === 'published' && !isNoticeExpired(notice, now);
}
