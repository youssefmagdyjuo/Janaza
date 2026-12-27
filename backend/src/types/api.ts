export type UserRole = 'user' | 'moderator' | 'admin';
export type AuthProvider = 'email' | 'google';
export type MosqueStatus = 'verified' | 'pending_mosque';
export type DeceasedType = 'male' | 'female' | 'general';
export type FuneralStatus = 'published' | 'deleted';
export type NotificationRadiusKm = 2 | 5 | 10;

export interface NotificationPreferencesDTO {
  enabled: boolean;
  cityIds: string[];
  radiusKm: NotificationRadiusKm;
}

export interface UserDTO {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  provider: AuthProvider;
  notificationPrefs: NotificationPreferencesDTO;
  createdAt: string;
}

export interface CoordinatesDTO {
  latitude: number;
  longitude: number;
}

export interface MosqueDTO {
  id: string;
  nameAr: string;
  nameEn: string;
  cityId: string;
  districtAr: string;
  districtEn: string;
  addressAr: string;
  addressEn: string;
  coords: CoordinatesDTO;
  status: MosqueStatus;
  createdByUserId?: string;
}

export interface CemeteryDTO {
  id: string;
  nameAr: string;
  nameEn: string;
  cityId: string;
  addressAr: string;
  addressEn: string;
  coords: CoordinatesDTO;
}

/**
 * Public funeral DTO — notice that `infoSource` is NEVER included here.
 * Private `infoSource` is strictly restricted to backend moderators/admins when reviewing reports.
 */
export interface PublicFuneralNoticeDTO {
  id: string;
  isNameHidden: boolean;
  deceasedName?: string;
  deceasedType: DeceasedType;
  cityId: string;
  deathDate?: string;
  notes?: string;
  prayerTime: string;
  prayerSlot: string;
  mosqueId: string;
  mosqueNameAr: string;
  mosqueNameEn: string;
  mosqueAddressAr: string;
  mosqueAddressEn: string;
  mosqueCoords: CoordinatesDTO;
  mosqueStatus: MosqueStatus;
  burialTime?: string;
  cemeteryName?: string;
  cemeteryCoords?: CoordinatesDTO;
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

export interface FuneralClaimDTO {
  id: string;
  funeralId: string;
  userId: string;
  relationship: string;
  note?: string;
  createdAt: string;
}

export interface FuneralReportDTO {
  id: string;
  funeralId: string;
  reportedByUserId: string;
  reason: string;
  details?: string;
  createdAt: string;
}
