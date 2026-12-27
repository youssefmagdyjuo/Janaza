import type { City, Coordinates, PrayerSlot } from '@/types/models';

export const ALEXANDRIA_FALLBACK_COORDS: Coordinates = {
  latitude: 31.2001,
  longitude: 29.9187,
};

export const DEFAULT_CITY_ID = 'alexandria';

export const EGYPT_CITIES: City[] = [
  {
    id: 'alexandria',
    nameAr: 'الإسكندرية',
    nameEn: 'Alexandria',
    coords: { latitude: 31.2001, longitude: 29.9187 },
    zoom: 13,
    prayerOffsetMinutes: 0,
  },
  {
    id: 'cairo',
    nameAr: 'القاهرة',
    nameEn: 'Cairo',
    coords: { latitude: 30.0444, longitude: 31.2357 },
    zoom: 12,
    prayerOffsetMinutes: -5,
  },
  {
    id: 'giza',
    nameAr: 'الجيزة',
    nameEn: 'Giza',
    coords: { latitude: 30.0131, longitude: 31.2089 },
    zoom: 12,
    prayerOffsetMinutes: -5,
  },
  {
    id: 'mansoura',
    nameAr: 'المنصورة',
    nameEn: 'Mansoura',
    coords: { latitude: 31.0409, longitude: 31.3785 },
    zoom: 13,
    prayerOffsetMinutes: -6,
  },
  {
    id: 'tanta',
    nameAr: 'طنطا',
    nameEn: 'Tanta',
    coords: { latitude: 30.7865, longitude: 31.0004 },
    zoom: 13,
    prayerOffsetMinutes: -4,
  },
  {
    id: 'port_said',
    nameAr: 'بورسعيد',
    nameEn: 'Port Said',
    coords: { latitude: 31.2653, longitude: 32.3019 },
    zoom: 13,
    prayerOffsetMinutes: -9,
  },
];

export interface DailyPrayerSlotOption {
  slot: Exclude<PrayerSlot, 'custom'>;
  labelAr: string;
  labelEn: string;
  baseHour: number;
  baseMinute: number;
}

export const DAILY_PRAYER_SLOTS: DailyPrayerSlotOption[] = [
  { slot: 'fajr', labelAr: 'الفجر', labelEn: 'Fajr', baseHour: 5, baseMinute: 15 },
  { slot: 'dhuhr', labelAr: 'الظهر', labelEn: 'Dhuhr', baseHour: 12, baseMinute: 5 },
  { slot: 'asr', labelAr: 'العصر', labelEn: 'Asr', baseHour: 15, baseMinute: 0 },
  { slot: 'maghrib', labelAr: 'المغرب', labelEn: 'Maghrib', baseHour: 17, baseMinute: 15 },
  { slot: 'isha', labelAr: 'العشاء', labelEn: 'Isha', baseHour: 18, baseMinute: 40 },
];

export function getCityById(cityId: string): City {
  return EGYPT_CITIES.find((c) => c.id === cityId) ?? EGYPT_CITIES[0]!;
}

export function getEstimatedPrayerTime(
  cityId: string,
  slot: Exclude<PrayerSlot, 'custom'>,
  referenceDate: Date = new Date()
): Date {
  const city = getCityById(cityId);
  const cfg = DAILY_PRAYER_SLOTS.find((s) => s.slot === slot) ?? DAILY_PRAYER_SLOTS[1]!;
  const month = referenceDate.getMonth();
  const isSummer = month >= 4 && month <= 8;
  const seasonalMinutes: Record<Exclude<PrayerSlot, 'custom'>, number> = {
    fajr: isSummer ? -50 : 0,
    dhuhr: isSummer ? 50 : 0,
    asr: isSummer ? 85 : 0,
    maghrib: isSummer ? 110 : 0,
    isha: isSummer ? 120 : 0,
  };

  const totalMinutes =
    cfg.baseHour * 60 + cfg.baseMinute + seasonalMinutes[slot] + city.prayerOffsetMinutes;
  const result = new Date(referenceDate);
  result.setHours(0, 0, 0, 0);
  result.setMinutes(totalMinutes);
  return result;
}
