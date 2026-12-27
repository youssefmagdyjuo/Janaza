import type { Coordinates, FuneralNotice, LanguageCode, Mosque } from '@/types/models';
import { formatDateTimeLocalized } from './date';

/**
 * External Google Maps Directions URL — zero paid Routes/Directions API billing.
 */
export function getGoogleMapsDirectionsUrl(coords: Coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coords.latitude},${coords.longitude}&travelmode=driving`;
}

/**
 * External Waze Navigation URL — zero billing.
 */
export function getWazeDirectionsUrl(coords: Coordinates): string {
  return `https://waze.com/ul?ll=${coords.latitude},${coords.longitude}&navigate=yes`;
}

export function openExternalDirections(
  coords: Coordinates,
  provider: 'google' | 'waze' = 'google'
): void {
  const url =
    provider === 'waze'
      ? getWazeDirectionsUrl(coords)
      : getGoogleMapsDirectionsUrl(coords);
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function getDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)) * 10) / 10;
}

export interface MosquePinItem {
  mosque: Mosque;
  activeFunerals: FuneralNotice[];
}

export type MapClusterNode =
  | {
      type: 'cluster';
      id: string;
      coords: Coordinates;
      mosqueCount: number;
      funeralCount: number;
      items: MosquePinItem[];
    }
  | {
      type: 'pin';
      id: string;
      coords: Coordinates;
      item: MosquePinItem;
    };

/**
 * Zoom-aware spatial marker clustering so dense cities remain clean and fast.
 */
export function clusterMosquePins(
  items: MosquePinItem[],
  zoom: number
): MapClusterNode[] {
  if (zoom >= 13 || items.length <= 1) {
    return items.map((item) => ({
      type: 'pin',
      id: `pin-${item.mosque.id}`,
      coords: item.mosque.coords,
      item,
    }));
  }

  // Approximate degree threshold scaled by zoom level when zoomed out
  const threshold = 0.012 * Math.pow(2, 12 - zoom);
  const visited = new Set<string>();
  const nodes: MapClusterNode[] = [];

  for (let i = 0; i < items.length; i++) {
    const seed = items[i]!;
    if (visited.has(seed.mosque.id)) continue;
    visited.add(seed.mosque.id);

    const group: MosquePinItem[] = [seed];
    let sumLat = seed.mosque.coords.latitude;
    let sumLng = seed.mosque.coords.longitude;

    for (let j = i + 1; j < items.length; j++) {
      const candidate = items[j]!;
      if (visited.has(candidate.mosque.id)) continue;
      const dLat = Math.abs(candidate.mosque.coords.latitude - seed.mosque.coords.latitude);
      const dLng = Math.abs(candidate.mosque.coords.longitude - seed.mosque.coords.longitude);
      if (dLat <= threshold && dLng <= threshold) {
        visited.add(candidate.mosque.id);
        group.push(candidate);
        sumLat += candidate.mosque.coords.latitude;
        sumLng += candidate.mosque.coords.longitude;
      }
    }

    if (group.length === 1) {
      nodes.push({
        type: 'pin',
        id: `pin-${seed.mosque.id}`,
        coords: seed.mosque.coords,
        item: seed,
      });
    } else {
      nodes.push({
        type: 'cluster',
        id: `cluster-${group.map((g) => g.mosque.id).sort().join('_')}`,
        coords: { latitude: sumLat / group.length, longitude: sumLng / group.length },
        mosqueCount: group.length,
        funeralCount: group.reduce((sum, g) => sum + g.activeFunerals.length, 0),
        items: group,
      });
    }
  }

  return nodes;
}

export function getDeceasedDisplayName(
  notice: Pick<FuneralNotice, 'isNameHidden' | 'deceasedName' | 'deceasedType'>,
  lang: LanguageCode
): string {
  if (!notice.isNameHidden && notice.deceasedName?.trim()) {
    return notice.deceasedName.trim();
  }
  if (lang === 'ar') {
    if (notice.deceasedType === 'male') return 'جنازة رجل';
    if (notice.deceasedType === 'female') return 'جنازة امرأة';
    return 'صلاة جنازة';
  }
  if (notice.deceasedType === 'male') return 'Funeral of a Man';
  if (notice.deceasedType === 'female') return 'Funeral of a Woman';
  return 'Funeral Prayer';
}

export function buildCondolenceShareText(
  notice: FuneralNotice,
  lang: LanguageCode
): string {
  const deceased = getDeceasedDisplayName(notice, lang);
  const prayerTime = formatDateTimeLocalized(notice.prayerTime, lang);
  const mosqueName = lang === 'ar' ? notice.mosqueNameAr : notice.mosqueNameEn;
  const mapsUrl = getGoogleMapsDirectionsUrl(notice.mosqueCoords);

  if (lang === 'ar') {
    const lines = [
      'إنا لله وإنا إليه راجعون',
      `صلاة الجنازة على: ${deceased}`,
      `الموعد: ${prayerTime}`,
      `المسجد: ${mosqueName}`,
    ];
    if (notice.cemeteryName) {
      lines.push(
        notice.burialTime
          ? `الدفن: ${notice.cemeteryName} (${formatDateTimeLocalized(notice.burialTime, 'ar')})`
          : `المدافن: ${notice.cemeteryName}`
      );
    }
    if (notice.notes) lines.push(`\n${notice.notes}`);
    lines.push(`\nاتجاهات المسجد: ${mapsUrl}`);
    lines.push('عبر تطبيق جنازة | Janaza');
    return lines.join('\n');
  }

  const lines = [
    'Inna lillahi wa inna ilayhi raji’un',
    `Funeral Prayer for: ${deceased}`,
    `Time: ${prayerTime}`,
    `Mosque: ${mosqueName}`,
  ];
  if (notice.cemeteryName) {
    lines.push(
      notice.burialTime
        ? `Burial: ${notice.cemeteryName} (${formatDateTimeLocalized(notice.burialTime, 'en')})`
        : `Cemetery: ${notice.cemeteryName}`
    );
  }
  if (notice.notes) lines.push(`\n${notice.notes}`);
  lines.push(`\nMosque Directions: ${mapsUrl}`);
  lines.push('Shared via Janaza | جنازة');
  return lines.join('\n');
}
