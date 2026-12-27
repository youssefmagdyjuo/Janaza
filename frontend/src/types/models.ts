export type LanguageCode = 'ar' | 'en';
export type UserRole = 'user' | 'moderator' | 'admin';
export type AuthProvider = 'email' | 'google';
export type MosqueStatus = 'verified' | 'pending_mosque';
export type DeceasedType = 'male' | 'female' | 'general';
export type PrayerSlot = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'custom';
export type FuneralStatus = 'published' | 'deleted';
export type NotificationRadiusKm = 2 | 5 | 10;
export type HomeFilter = 'all' | 'today' | 'tomorrow' | 'mosques_only';
export type SearchDateFilter = 'all' | 'today' | 'tomorrow' | 'custom';

export interface NotificationPreferences {
  enabled: boolean;
  cityIds: string[];
  radiusKm: NotificationRadiusKm;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  provider: AuthProvider;
  notificationPrefs: NotificationPreferences;
  createdAt: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface City {
  id: string;
  nameAr: string;
  nameEn: string;
  coords: Coordinates;
  zoom: number;
  prayerOffsetMinutes: number;
}

export interface Mosque {
  id: string;
  nameAr: string;
  nameEn: string;
  cityId: string;
  districtAr: string;
  districtEn: string;
  addressAr: string;
  addressEn: string;
  coords: Coordinates;
  status: MosqueStatus;
  createdByUserId?: string;
}

export interface Cemetery {
  id: string;
  nameAr: string;
  nameEn: string;
  cityId: string;
  addressAr: string;
  addressEn: string;
  coords: Coordinates;
}

export interface FuneralNotice {
  id: string;
  isNameHidden: boolean;
  deceasedName?: string;
  deceasedType: DeceasedType;
  cityId: string;
  deathDate?: string;
  notes?: string;
  prayerTime: string;
  prayerSlot: PrayerSlot;
  mosqueId: string;
  mosqueNameAr: string;
  mosqueNameEn: string;
  mosqueAddressAr: string;
  mosqueAddressEn: string;
  mosqueCoords: Coordinates;
  mosqueStatus: MosqueStatus;
  burialTime?: string;
  cemeteryName?: string;
  cemeteryCoords?: Coordinates;
  expiresAt: string;
  status: FuneralStatus;
  createdByUserId: string;
  createdByDisplayName: string;
  confirmationsCount: number;
  confirmedByCurrentUser: boolean;
  claimsCount: number;
  claimedByCurrentUser: boolean;
  reportsCount: number;
  reportedByCurrentUser: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface CreateFuneralInput {
  isNameHidden: boolean;
  deceasedName?: string;
  deceasedType: DeceasedType;
  cityId: string;
  deathDate?: string;
  notes?: string;
  prayerTime: string;
  prayerSlot: PrayerSlot;
  mosqueId?: string;
  customMosqueName?: string;
  customMosqueAddress?: string;
  customMosqueCoords?: Coordinates;
  burialTime?: string;
  cemeteryName?: string;
  cemeteryCoords?: Coordinates;
  infoSource: string;
}

export interface DuplicateCheckResult {
  hasPotentialDuplicate: boolean;
  matchingNotices: FuneralNotice[];
}
