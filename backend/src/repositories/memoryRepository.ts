import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {
  buildSeedFunerals,
  SEED_CEMETERIES,
  SEED_MOSQUES,
} from '../data/egyptSeed.js';
import type {
  CemeteryDTO,
  CoordinatesDTO,
  DeceasedType,
  FuneralClaimDTO,
  FuneralReportDTO,
  FuneralStatus,
  MosqueDTO,
  NotificationPreferencesDTO,
  PublicFuneralNoticeDTO,
  UserDTO,
} from '../types/api.js';
import { isNoticeExpired, isSameCalendarDay } from '../utils/expiry.js';
import type {
  AdminReportView,
  CreateFuneralRepoInput,
  CreatePendingMosqueInput,
  CreateUserEmailInput,
  DuplicateCheckQuery,
  IDataRepository,
  ListFuneralsFilter,
  UpsertGoogleUserInput,
} from './types.js';

const DUPLICATE_WINDOW_MS = 90 * 60 * 1000;

interface InternalUser {
  user: UserDTO;
  passwordHash?: string;
  googleId?: string;
}

interface InternalFuneral {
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
  burialTime?: string;
  cemeteryName?: string;
  cemeteryCoords?: CoordinatesDTO;
  infoSource: string; // Private, never emitted on public endpoints
  expiresAt: string;
  status: FuneralStatus;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  confirmedUserIds: Set<string>;
}

/**
 * In-memory SQL-parity repository seeded with Alexandria/Egypt mosques & notices.
 * Enables zero-setup local dev & automated integration tests when STORAGE_DRIVER=memory.
 */
export class MemoryRepository implements IDataRepository {
  private users = new Map<string, InternalUser>();
  private mosques = new Map<string, MosqueDTO>();
  private cemeteries = new Map<string, CemeteryDTO>();
  private funerals = new Map<string, InternalFuneral>();
  private claims: FuneralClaimDTO[] = [];
  private reports: FuneralReportDTO[] = [];

  constructor() {
    this.seed();
  }

  private seed() {
    const seedUserId = 'usr_community_seed';
    const seedHash = bcrypt.hashSync('Janaza@2026', 8);

    this.users.set(seedUserId, {
      user: {
        id: seedUserId,
        email: 'community@janaza.app',
        displayName: 'فريق مجتمع جنازة',
        role: 'user',
        provider: 'email',
        notificationPrefs: {
          enabled: true,
          cityIds: ['alexandria'],
          radiusKm: 5,
        },
        createdAt: new Date().toISOString(),
      },
      passwordHash: seedHash,
    });

    for (const m of SEED_MOSQUES) {
      this.mosques.set(m.id, {
        id: m.id,
        nameAr: m.nameAr,
        nameEn: m.nameEn,
        cityId: m.cityId,
        districtAr: m.districtAr,
        districtEn: m.districtEn,
        addressAr: m.addressAr,
        addressEn: m.addressEn,
        coords: { latitude: m.latitude, longitude: m.longitude },
        status: m.status === 'PENDING_MOSQUE' ? 'pending_mosque' : 'verified',
      });
    }

    for (const c of SEED_CEMETERIES) {
      this.cemeteries.set(c.id, {
        id: c.id,
        nameAr: c.nameAr,
        nameEn: c.nameEn,
        cityId: c.cityId,
        addressAr: c.addressAr,
        addressEn: c.addressEn,
        coords: { latitude: c.latitude, longitude: c.longitude },
      });
    }

    const nowIso = new Date().toISOString();
    for (const fn of buildSeedFunerals(new Date(), seedUserId)) {
      this.funerals.set(fn.id, {
        id: fn.id,
        isNameHidden: fn.isNameHidden,
        deceasedName: fn.deceasedName ?? undefined,
        deceasedType: fn.deceasedType.toLowerCase() as DeceasedType,
        cityId: fn.cityId,
        deathDate: fn.deathDate?.toISOString(),
        notes: fn.notes ?? undefined,
        prayerTime: fn.prayerTime.toISOString(),
        prayerSlot: fn.prayerSlot,
        mosqueId: fn.mosqueId,
        burialTime: fn.burialTime?.toISOString(),
        cemeteryName: fn.cemeteryName ?? undefined,
        cemeteryCoords:
          fn.cemeteryLat !== null && fn.cemeteryLng !== null
            ? { latitude: fn.cemeteryLat, longitude: fn.cemeteryLng }
            : undefined,
        infoSource: fn.infoSource,
        expiresAt: fn.expiresAt.toISOString(),
        status: 'published',
        createdByUserId: fn.createdByUserId,
        createdAt: nowIso,
        updatedAt: nowIso,
        confirmedUserIds: new Set([seedUserId]),
      });
    }
  }

  private toPublicFuneral(
    f: InternalFuneral,
    currentUserId?: string
  ): PublicFuneralNoticeDTO {
    const mosque = this.mosques.get(f.mosqueId)!;
    const owner = this.users.get(f.createdByUserId)?.user;
    const fClaims = this.claims.filter((c) => c.funeralId === f.id);
    const fReports = this.reports.filter((r) => r.funeralId === f.id);

    return {
      id: f.id,
      isNameHidden: f.isNameHidden,
      deceasedName: f.isNameHidden ? undefined : f.deceasedName,
      deceasedType: f.deceasedType,
      cityId: f.cityId,
      deathDate: f.deathDate,
      notes: f.notes,
      prayerTime: f.prayerTime,
      prayerSlot: f.prayerSlot,
      mosqueId: f.mosqueId,
      mosqueNameAr: mosque.nameAr,
      mosqueNameEn: mosque.nameEn,
      mosqueAddressAr: mosque.addressAr,
      mosqueAddressEn: mosque.addressEn,
      mosqueCoords: mosque.coords,
      mosqueStatus: mosque.status,
      burialTime: f.burialTime,
      cemeteryName: f.cemeteryName,
      cemeteryCoords: f.cemeteryCoords,
      expiresAt: f.expiresAt,
      status: f.status,
      createdByUserId: f.createdByUserId,
      createdByDisplayName: owner?.displayName ?? 'مستخدم جنازة',
      confirmationsCount: f.confirmedUserIds.size,
      confirmedByCurrentUser: currentUserId
        ? f.confirmedUserIds.has(currentUserId)
        : false,
      claimsCount: fClaims.length,
      claimedByCurrentUser: currentUserId
        ? fClaims.some((c) => c.userId === currentUserId)
        : false,
      reportsCount: fReports.length,
      reportedByCurrentUser: currentUserId
        ? fReports.some((r) => r.reportedByUserId === currentUserId)
        : false,
      createdAt: f.createdAt,
      updatedAt: f.updatedAt,
      deletedAt: f.deletedAt,
    };
  }

  async findUserByEmail(email: string) {
    const target = email.trim().toLowerCase();
    for (const entry of this.users.values()) {
      if (entry.user.email.toLowerCase() === target) {
        return { user: entry.user, passwordHash: entry.passwordHash };
      }
    }
    return null;
  }

  async findUserById(id: string) {
    return this.users.get(id)?.user ?? null;
  }

  async createEmailUser(input: CreateUserEmailInput): Promise<UserDTO> {
    const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
    const user: UserDTO = {
      id,
      email: input.email.trim().toLowerCase(),
      displayName: input.displayName.trim(),
      role: 'user',
      provider: 'email',
      notificationPrefs: {
        enabled: true,
        cityIds: ['alexandria'],
        radiusKm: 5,
      },
      createdAt: new Date().toISOString(),
    };
    this.users.set(id, { user, passwordHash: input.passwordHash });
    return user;
  }

  async upsertGoogleUser(input: UpsertGoogleUserInput): Promise<UserDTO> {
    const targetEmail = input.email.trim().toLowerCase();
    for (const entry of this.users.values()) {
      if (
        entry.googleId === input.googleId ||
        entry.user.email.toLowerCase() === targetEmail
      ) {
        entry.googleId = input.googleId;
        entry.user = {
          ...entry.user,
          displayName: input.displayName || entry.user.displayName,
          avatarUrl: input.avatarUrl ?? entry.user.avatarUrl,
        };
        return entry.user;
      }
    }

    const id = `usr_g_${crypto.randomUUID().slice(0, 10)}`;
    const user: UserDTO = {
      id,
      email: targetEmail,
      displayName: input.displayName,
      avatarUrl: input.avatarUrl,
      role: 'user',
      provider: 'google',
      notificationPrefs: {
        enabled: true,
        cityIds: ['alexandria'],
        radiusKm: 5,
      },
      createdAt: new Date().toISOString(),
    };
    this.users.set(id, { user, googleId: input.googleId });
    return user;
  }

  async updateNotificationPrefs(
    userId: string,
    prefs: NotificationPreferencesDTO
  ) {
    const entry = this.users.get(userId);
    if (!entry) return null;
    entry.user = { ...entry.user, notificationPrefs: prefs };
    return entry.user;
  }

  async deleteUser(userId: string) {
    if (!this.users.has(userId)) return false;
    this.users.delete(userId);
    for (const [id, f] of this.funerals.entries()) {
      if (f.createdByUserId === userId) {
        this.funerals.delete(id);
      } else {
        f.confirmedUserIds.delete(userId);
      }
    }
    this.claims = this.claims.filter((c) => c.userId !== userId);
    this.reports = this.reports.filter((r) => r.reportedByUserId !== userId);
    return true;
  }

  async listMosques(cityId?: string, q?: string): Promise<MosqueDTO[]> {
    const search = q?.trim().toLowerCase() ?? '';
    return Array.from(this.mosques.values()).filter((m) => {
      if (cityId && cityId !== 'all' && m.cityId !== cityId) return false;
      if (!search) return true;
      return (
        m.nameAr.toLowerCase().includes(search) ||
        m.nameEn.toLowerCase().includes(search) ||
        m.districtAr.toLowerCase().includes(search) ||
        m.districtEn.toLowerCase().includes(search) ||
        m.addressAr.toLowerCase().includes(search)
      );
    });
  }

  async getMosqueById(id: string) {
    return this.mosques.get(id) ?? null;
  }

  async createPendingMosque(input: CreatePendingMosqueInput): Promise<MosqueDTO> {
    const id = `msq_pending_${crypto.randomUUID().slice(0, 10)}`;
    const name = input.name.trim();
    const address = input.address.trim() || name;
    const mosque: MosqueDTO = {
      id,
      nameAr: name,
      nameEn: name,
      cityId: input.cityId,
      districtAr: address,
      districtEn: address,
      addressAr: address,
      addressEn: address,
      coords: input.coords,
      status: 'pending_mosque',
      createdByUserId: input.createdByUserId,
    };
    this.mosques.set(id, mosque);
    return mosque;
  }

  async listCemeteries(cityId?: string): Promise<CemeteryDTO[]> {
    return Array.from(this.cemeteries.values()).filter(
      (c) => !cityId || cityId === 'all' || c.cityId === cityId
    );
  }

  async listFunerals(filter: ListFuneralsFilter): Promise<PublicFuneralNoticeDTO[]> {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const search = filter.q?.trim().toLowerCase() ?? '';

    const results: PublicFuneralNoticeDTO[] = [];

    for (const f of this.funerals.values()) {
      if (f.status !== 'published') continue;
      if (!filter.includeExpired && isNoticeExpired(f.expiresAt, now)) continue;
      if (filter.cityId && filter.cityId !== 'all' && f.cityId !== filter.cityId) {
        continue;
      }

      const prayerDate = new Date(f.prayerTime);
      if (filter.date === 'today' && !isSameCalendarDay(prayerDate, now)) continue;
      if (filter.date === 'tomorrow' && !isSameCalendarDay(prayerDate, tomorrow)) {
        continue;
      }
      if (
        filter.date &&
        filter.date !== 'all' &&
        filter.date !== 'today' &&
        filter.date !== 'tomorrow'
      ) {
        const custom = new Date(`${filter.date}T00:00:00`);
        if (!Number.isNaN(custom.getTime()) && !isSameCalendarDay(prayerDate, custom)) {
          continue;
        }
      }

      const mosque = this.mosques.get(f.mosqueId);
      if (!mosque) continue;

      if (search) {
        const nameMatch =
          !f.isNameHidden &&
          (f.deceasedName?.toLowerCase().includes(search) ?? false);
        const mosqueMatch =
          mosque.nameAr.toLowerCase().includes(search) ||
          mosque.nameEn.toLowerCase().includes(search) ||
          mosque.addressAr.toLowerCase().includes(search);
        if (!nameMatch && !mosqueMatch) continue;
      }

      results.push(this.toPublicFuneral(f, filter.currentUserId));
    }

    return results.sort(
      (a, b) => new Date(a.prayerTime).getTime() - new Date(b.prayerTime).getTime()
    );
  }

  async listUserFunerals(userId: string): Promise<PublicFuneralNoticeDTO[]> {
    const results: PublicFuneralNoticeDTO[] = [];
    for (const f of this.funerals.values()) {
      if (f.createdByUserId === userId && this.mosques.has(f.mosqueId)) {
        results.push(this.toPublicFuneral(f, userId));
      }
    }
    return results.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getFuneralById(id: string, currentUserId?: string) {
    const f = this.funerals.get(id);
    if (!f || !this.mosques.has(f.mosqueId)) return null;
    return this.toPublicFuneral(f, currentUserId);
  }

  async checkSoftDuplicate(query: DuplicateCheckQuery) {
    const now = new Date();
    const targetMs = query.prayerTime.getTime();
    const customName = query.customMosqueName?.trim().toLowerCase() ?? '';
    const matches: PublicFuneralNoticeDTO[] = [];

    for (const f of this.funerals.values()) {
      if (f.status !== 'published' || isNoticeExpired(f.expiresAt, now)) continue;
      const mosque = this.mosques.get(f.mosqueId);
      if (!mosque) continue;

      const sameMosque =
        (query.mosqueId && f.mosqueId === query.mosqueId) ||
        (customName.length > 0 &&
          (mosque.nameAr.trim().toLowerCase() === customName ||
            mosque.nameEn.trim().toLowerCase() === customName));

      if (!sameMosque) continue;

      const diff = Math.abs(new Date(f.prayerTime).getTime() - targetMs);
      if (diff <= DUPLICATE_WINDOW_MS) {
        matches.push(this.toPublicFuneral(f, query.currentUserId));
      }
    }

    return matches;
  }

  async createFuneral(input: CreateFuneralRepoInput) {
    const id = `fn_${crypto.randomUUID().slice(0, 12)}`;
    const nowIso = new Date().toISOString();
    const internal: InternalFuneral = {
      id,
      isNameHidden: input.isNameHidden,
      deceasedName: input.isNameHidden ? undefined : input.deceasedName,
      deceasedType: input.deceasedType,
      cityId: input.cityId,
      deathDate: input.deathDate?.toISOString(),
      notes: input.notes?.slice(0, 1000),
      prayerTime: input.prayerTime.toISOString(),
      prayerSlot: input.prayerSlot,
      mosqueId: input.mosqueId,
      burialTime: input.burialTime?.toISOString(),
      cemeteryName: input.cemeteryName,
      cemeteryCoords: input.cemeteryCoords,
      infoSource: input.infoSource,
      expiresAt: input.expiresAt.toISOString(),
      status: 'published',
      createdByUserId: input.createdByUserId,
      createdAt: nowIso,
      updatedAt: nowIso,
      confirmedUserIds: new Set([input.createdByUserId]),
    };
    this.funerals.set(id, internal);
    return this.toPublicFuneral(internal, input.createdByUserId);
  }

  async softDeleteFuneral(id: string, userId: string) {
    const f = this.funerals.get(id);
    if (!f || f.createdByUserId !== userId) return null;
    const nowIso = new Date().toISOString();
    f.status = 'deleted';
    f.deletedAt = nowIso;
    f.updatedAt = nowIso;
    return this.toPublicFuneral(f, userId);
  }

  async toggleConfirmFuneral(funeralId: string, userId: string) {
    const f = this.funerals.get(funeralId);
    if (!f) return null;
    if (f.confirmedUserIds.has(userId)) {
      f.confirmedUserIds.delete(userId);
    } else {
      f.confirmedUserIds.add(userId);
    }
    f.updatedAt = new Date().toISOString();
    return this.toPublicFuneral(f, userId);
  }

  async claimFuneral(
    funeralId: string,
    userId: string,
    relationship: string,
    note?: string
  ) {
    const f = this.funerals.get(funeralId);
    if (!f) return null;
    const existingIdx = this.claims.findIndex(
      (c) => c.funeralId === funeralId && c.userId === userId
    );
    const claim: FuneralClaimDTO = {
      id:
        existingIdx >= 0
          ? this.claims[existingIdx]!.id
          : `clm_${crypto.randomUUID().slice(0, 10)}`,
      funeralId,
      userId,
      relationship,
      note,
      createdAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      this.claims[existingIdx] = claim;
    } else {
      this.claims.push(claim);
    }
    return { claim, notice: this.toPublicFuneral(f, userId) };
  }

  async reportFuneral(
    funeralId: string,
    userId: string,
    reason: string,
    details?: string
  ) {
    const f = this.funerals.get(funeralId);
    if (!f) return null;
    const existingIdx = this.reports.findIndex(
      (r) => r.funeralId === funeralId && r.reportedByUserId === userId
    );
    const report: FuneralReportDTO = {
      id:
        existingIdx >= 0
          ? this.reports[existingIdx]!.id
          : `rep_${crypto.randomUUID().slice(0, 10)}`,
      funeralId,
      reportedByUserId: userId,
      reason,
      details,
      createdAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      this.reports[existingIdx] = report;
    } else {
      this.reports.push(report);
    }
    return { report, notice: this.toPublicFuneral(f, userId) };
  }

  async listModerationReports(): Promise<AdminReportView[]> {
    return this.reports.map((report) => {
      const f = this.funerals.get(report.funeralId);
      const mosque = f ? this.mosques.get(f.mosqueId) : undefined;
      return {
        report,
        funeralId: report.funeralId,
        privateInfoSource: f?.infoSource ?? '',
        mosqueNameAr: mosque?.nameAr ?? '',
        prayerTime: f?.prayerTime ?? '',
      };
    });
  }
}
