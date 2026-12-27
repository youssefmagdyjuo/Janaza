import type {
  CemeteryDTO,
  CoordinatesDTO,
  DeceasedType,
  FuneralClaimDTO,
  FuneralReportDTO,
  MosqueDTO,
  NotificationPreferencesDTO,
  PublicFuneralNoticeDTO,
  UserDTO,
} from '../types/api.js';

export interface CreateUserEmailInput {
  email: string;
  displayName: string;
  passwordHash: string;
}

export interface UpsertGoogleUserInput {
  googleId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
}

export interface CreatePendingMosqueInput {
  name: string;
  address: string;
  cityId: string;
  coords: CoordinatesDTO;
  createdByUserId: string;
}

export interface ListFuneralsFilter {
  cityId?: string;
  date?: string; // 'today' | 'tomorrow' | 'YYYY-MM-DD'
  q?: string;
  includeExpired?: boolean;
  currentUserId?: string;
}

export interface CreateFuneralRepoInput {
  isNameHidden: boolean;
  deceasedName?: string;
  deceasedType: DeceasedType;
  cityId: string;
  deathDate?: Date;
  notes?: string;
  prayerTime: Date;
  prayerSlot: string;
  mosqueId: string;
  burialTime?: Date;
  cemeteryName?: string;
  cemeteryCoords?: CoordinatesDTO;
  infoSource: string;
  expiresAt: Date;
  createdByUserId: string;
}

export interface DuplicateCheckQuery {
  mosqueId?: string;
  customMosqueName?: string;
  prayerTime: Date;
  currentUserId?: string;
}

export interface AdminReportView {
  report: FuneralReportDTO;
  funeralId: string;
  privateInfoSource: string;
  mosqueNameAr: string;
  prayerTime: string;
}

export interface IDataRepository {
  // Users & Auth
  findUserByEmail(email: string): Promise<{ user: UserDTO; passwordHash?: string } | null>;
  findUserById(id: string): Promise<UserDTO | null>;
  createEmailUser(input: CreateUserEmailInput): Promise<UserDTO>;
  upsertGoogleUser(input: UpsertGoogleUserInput): Promise<UserDTO>;
  updateNotificationPrefs(
    userId: string,
    prefs: NotificationPreferencesDTO
  ): Promise<UserDTO | null>;
  deleteUser(userId: string): Promise<boolean>;

  // Mosques & Cemeteries
  listMosques(cityId?: string, q?: string): Promise<MosqueDTO[]>;
  getMosqueById(id: string): Promise<MosqueDTO | null>;
  createPendingMosque(input: CreatePendingMosqueInput): Promise<MosqueDTO>;
  listCemeteries(cityId?: string): Promise<CemeteryDTO[]>;

  // Funerals
  listFunerals(filter: ListFuneralsFilter): Promise<PublicFuneralNoticeDTO[]>;
  listUserFunerals(userId: string): Promise<PublicFuneralNoticeDTO[]>;
  getFuneralById(
    id: string,
    currentUserId?: string
  ): Promise<PublicFuneralNoticeDTO | null>;
  checkSoftDuplicate(query: DuplicateCheckQuery): Promise<PublicFuneralNoticeDTO[]>;
  createFuneral(input: CreateFuneralRepoInput): Promise<PublicFuneralNoticeDTO>;
  softDeleteFuneral(
    id: string,
    userId: string
  ): Promise<PublicFuneralNoticeDTO | null>;

  // Confirmations, Claims, Reports
  toggleConfirmFuneral(
    funeralId: string,
    userId: string
  ): Promise<PublicFuneralNoticeDTO | null>;
  claimFuneral(
    funeralId: string,
    userId: string,
    relationship: string,
    note?: string
  ): Promise<{ claim: FuneralClaimDTO; notice: PublicFuneralNoticeDTO } | null>;
  reportFuneral(
    funeralId: string,
    userId: string,
    reason: string,
    details?: string
  ): Promise<{ report: FuneralReportDTO; notice: PublicFuneralNoticeDTO } | null>;
  listModerationReports(): Promise<AdminReportView[]>;
}
