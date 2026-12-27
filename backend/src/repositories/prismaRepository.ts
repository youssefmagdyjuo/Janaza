import {
  DeceasedType as PrismaDeceasedType,
  FuneralStatus as PrismaFuneralStatus,
  MosqueStatus as PrismaMosqueStatus,
  PrismaClient,
  UserRole as PrismaUserRole,
} from '@prisma/client';
import type {
  CemeteryDTO,
  DeceasedType,
  FuneralClaimDTO,
  FuneralReportDTO,
  MosqueDTO,
  NotificationPreferencesDTO,
  NotificationRadiusKm,
  PublicFuneralNoticeDTO,
  UserDTO,
  UserRole,
} from '../types/api.js';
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

function mapRole(role: PrismaUserRole): UserRole {
  return role.toLowerCase() as UserRole;
}

function mapDeceasedToPrisma(t: DeceasedType): PrismaDeceasedType {
  if (t === 'female') return PrismaDeceasedType.FEMALE;
  if (t === 'general') return PrismaDeceasedType.GENERAL;
  return PrismaDeceasedType.MALE;
}

function mapDeceasedFromPrisma(t: PrismaDeceasedType): DeceasedType {
  return t.toLowerCase() as DeceasedType;
}

function parseRadius(val: number): NotificationRadiusKm {
  if (val === 2 || val === 5 || val === 10) return val;
  return 5;
}

function mapUser(u: {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  role: PrismaUserRole;
  provider: 'EMAIL' | 'GOOGLE';
  notifEnabled: boolean;
  notifRadiusKm: number;
  notifCityIds: unknown;
  createdAt: Date;
}): UserDTO {
  const cityIds = Array.isArray(u.notifCityIds)
    ? u.notifCityIds.filter((c): c is string => typeof c === 'string')
    : ['alexandria'];
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl ?? undefined,
    role: mapRole(u.role),
    provider: u.provider === 'GOOGLE' ? 'google' : 'email',
    notificationPrefs: {
      enabled: u.notifEnabled,
      radiusKm: parseRadius(u.notifRadiusKm),
      cityIds: cityIds.length > 0 ? cityIds : ['alexandria'],
    },
    createdAt: u.createdAt.toISOString(),
  };
}

function mapMosque(m: {
  id: string;
  nameAr: string;
  nameEn: string;
  cityId: string;
  districtAr: string;
  districtEn: string;
  addressAr: string;
  addressEn: string;
  latitude: number;
  longitude: number;
  status: PrismaMosqueStatus;
  createdByUserId: string | null;
}): MosqueDTO {
  return {
    id: m.id,
    nameAr: m.nameAr,
    nameEn: m.nameEn,
    cityId: m.cityId,
    districtAr: m.districtAr,
    districtEn: m.districtEn,
    addressAr: m.addressAr,
    addressEn: m.addressEn,
    coords: { latitude: m.latitude, longitude: m.longitude },
    status: m.status === PrismaMosqueStatus.PENDING_MOSQUE ? 'pending_mosque' : 'verified',
    createdByUserId: m.createdByUserId ?? undefined,
  };
}

const funeralInclude = {
  mosque: true,
  createdBy: { select: { id: true, displayName: true } },
  confirmations: { select: { userId: true } },
  claims: { select: { userId: true } },
  reports: { select: { reportedByUserId: true } },
} as const;

type FuneralWithRelations = {
  id: string;
  isNameHidden: boolean;
  deceasedName: string | null;
  deceasedType: PrismaDeceasedType;
  cityId: string;
  deathDate: Date | null;
  notes: string | null;
  prayerTime: Date;
  prayerSlot: string;
  mosqueId: string;
  burialTime: Date | null;
  cemeteryName: string | null;
  cemeteryLat: number | null;
  cemeteryLng: number | null;
  expiresAt: Date;
  status: PrismaFuneralStatus;
  createdByUserId: string;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  mosque: {
    id: string;
    nameAr: string;
    nameEn: string;
    addressAr: string;
    addressEn: string;
    latitude: number;
    longitude: number;
    status: PrismaMosqueStatus;
  };
  createdBy: { id: string; displayName: string };
  confirmations: { userId: string }[];
  claims: { userId: string }[];
  reports: { reportedByUserId: string }[];
};

function mapPublicFuneral(
  f: FuneralWithRelations,
  currentUserId?: string
): PublicFuneralNoticeDTO {
  return {
    id: f.id,
    isNameHidden: f.isNameHidden,
    deceasedName: f.isNameHidden ? undefined : f.deceasedName ?? undefined,
    deceasedType: mapDeceasedFromPrisma(f.deceasedType),
    cityId: f.cityId,
    deathDate: f.deathDate?.toISOString(),
    notes: f.notes ?? undefined,
    prayerTime: f.prayerTime.toISOString(),
    prayerSlot: f.prayerSlot,
    mosqueId: f.mosqueId,
    mosqueNameAr: f.mosque.nameAr,
    mosqueNameEn: f.mosque.nameEn,
    mosqueAddressAr: f.mosque.addressAr,
    mosqueAddressEn: f.mosque.addressEn,
    mosqueCoords: {
      latitude: f.mosque.latitude,
      longitude: f.mosque.longitude,
    },
    mosqueStatus:
      f.mosque.status === PrismaMosqueStatus.PENDING_MOSQUE
        ? 'pending_mosque'
        : 'verified',
    burialTime: f.burialTime?.toISOString(),
    cemeteryName: f.cemeteryName ?? undefined,
    cemeteryCoords:
      f.cemeteryLat !== null && f.cemeteryLng !== null
        ? { latitude: f.cemeteryLat, longitude: f.cemeteryLng }
        : undefined,
    expiresAt: f.expiresAt.toISOString(),
    status: f.status === PrismaFuneralStatus.DELETED ? 'deleted' : 'published',
    createdByUserId: f.createdByUserId,
    createdByDisplayName: f.createdBy.displayName,
    confirmationsCount: f.confirmations.length,
    confirmedByCurrentUser: currentUserId
      ? f.confirmations.some((c) => c.userId === currentUserId)
      : false,
    claimsCount: f.claims.length,
    claimedByCurrentUser: currentUserId
      ? f.claims.some((c) => c.userId === currentUserId)
      : false,
    reportsCount: f.reports.length,
    reportedByCurrentUser: currentUserId
      ? f.reports.some((r) => r.reportedByUserId === currentUserId)
      : false,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
    deletedAt: f.deletedAt?.toISOString(),
  };
}

function getDateWindow(dateFilter?: string): { gte: Date; lt: Date } | undefined {
  if (!dateFilter || dateFilter === 'all') return undefined;
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (dateFilter === 'today') {
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { gte: start, lt: end };
  }
  if (dateFilter === 'tomorrow') {
    start.setDate(start.getDate() + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { gte: start, lt: end };
  }
  const parsed = new Date(`${dateFilter}T00:00:00`);
  if (!Number.isNaN(parsed.getTime())) {
    const end = new Date(parsed);
    end.setDate(end.getDate() + 1);
    return { gte: parsed, lt: end };
  }
  return undefined;
}

export class PrismaRepository implements IDataRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma = new PrismaClient()) {
    this.prisma = prisma;
  }

  async findUserByEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) return null;
    return { user: mapUser(user), passwordHash: user.passwordHash ?? undefined };
  }

  async findUserById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? mapUser(user) : null;
  }

  async createEmailUser(input: CreateUserEmailInput) {
    const user = await this.prisma.user.create({
      data: {
        email: input.email.trim().toLowerCase(),
        displayName: input.displayName.trim(),
        passwordHash: input.passwordHash,
        role: PrismaUserRole.USER,
        provider: 'EMAIL',
      },
    });
    return mapUser(user);
  }

  async upsertGoogleUser(input: UpsertGoogleUserInput) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ googleId: input.googleId }, { email: normalizedEmail }] },
    });

    if (existing) {
      const updated = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          googleId: input.googleId,
          displayName: input.displayName || existing.displayName,
          avatarUrl: input.avatarUrl ?? existing.avatarUrl,
        },
      });
      return mapUser(updated);
    }

    const created = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        googleId: input.googleId,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        role: PrismaUserRole.USER,
        provider: 'GOOGLE',
      },
    });
    return mapUser(created);
  }

  async updateNotificationPrefs(
    userId: string,
    prefs: NotificationPreferencesDTO
  ) {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) return null;
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        notifEnabled: prefs.enabled,
        notifRadiusKm: prefs.radiusKm,
        notifCityIds: prefs.cityIds,
      },
    });
    return mapUser(updated);
  }

  async deleteUser(userId: string) {
    const existing = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!existing) return false;
    await this.prisma.user.delete({ where: { id: userId } });
    return true;
  }

  async listMosques(cityId?: string, q?: string): Promise<MosqueDTO[]> {
    const search = q?.trim();
    const mosques = await this.prisma.mosque.findMany({
      where: {
        ...(cityId && cityId !== 'all' ? { cityId } : {}),
        ...(search
          ? {
              OR: [
                { nameAr: { contains: search, mode: 'insensitive' } },
                { nameEn: { contains: search, mode: 'insensitive' } },
                { districtAr: { contains: search, mode: 'insensitive' } },
                { districtEn: { contains: search, mode: 'insensitive' } },
                { addressAr: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
    return mosques.map(mapMosque);
  }

  async getMosqueById(id: string): Promise<MosqueDTO | null> {
    const mosque = await this.prisma.mosque.findUnique({ where: { id } });
    return mosque ? mapMosque(mosque) : null;
  }

  async createPendingMosque(input: CreatePendingMosqueInput): Promise<MosqueDTO> {
    const name = input.name.trim();
    const address = input.address.trim() || name;
    const mosque = await this.prisma.mosque.create({
      data: {
        nameAr: name,
        nameEn: name,
        cityId: input.cityId,
        districtAr: address,
        districtEn: address,
        addressAr: address,
        addressEn: address,
        latitude: input.coords.latitude,
        longitude: input.coords.longitude,
        status: PrismaMosqueStatus.PENDING_MOSQUE,
        createdByUserId: input.createdByUserId,
      },
    });
    return mapMosque(mosque);
  }

  async listCemeteries(cityId?: string): Promise<CemeteryDTO[]> {
    const cemeteries = await this.prisma.cemetery.findMany({
      where: cityId && cityId !== 'all' ? { cityId } : undefined,
    });
    return cemeteries.map((c) => ({
      id: c.id,
      nameAr: c.nameAr,
      nameEn: c.nameEn,
      cityId: c.cityId,
      addressAr: c.addressAr,
      addressEn: c.addressEn,
      coords: { latitude: c.latitude, longitude: c.longitude },
    }));
  }

  async listFunerals(filter: ListFuneralsFilter): Promise<PublicFuneralNoticeDTO[]> {
    const now = new Date();
    const dateWindow = getDateWindow(filter.date);
    const search = filter.q?.trim();

    const rows = await this.prisma.funeralNotice.findMany({
      where: {
        status: PrismaFuneralStatus.PUBLISHED,
        ...(filter.includeExpired ? {} : { expiresAt: { gt: now } }),
        ...(filter.cityId && filter.cityId !== 'all'
          ? { cityId: filter.cityId }
          : {}),
        ...(dateWindow ? { prayerTime: dateWindow } : {}),
        ...(search
          ? {
              OR: [
                {
                  isNameHidden: false,
                  deceasedName: { contains: search, mode: 'insensitive' },
                },
                { mosque: { nameAr: { contains: search, mode: 'insensitive' } } },
                { mosque: { nameEn: { contains: search, mode: 'insensitive' } } },
                {
                  mosque: {
                    addressAr: { contains: search, mode: 'insensitive' },
                  },
                },
              ],
            }
          : {}),
      },
      include: funeralInclude,
      orderBy: { prayerTime: 'asc' },
    });

    return rows.map((row) => mapPublicFuneral(row, filter.currentUserId));
  }

  async listUserFunerals(userId: string): Promise<PublicFuneralNoticeDTO[]> {
    const rows = await this.prisma.funeralNotice.findMany({
      where: { createdByUserId: userId },
      include: funeralInclude,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => mapPublicFuneral(row, userId));
  }

  async getFuneralById(id: string, currentUserId?: string) {
    const row = await this.prisma.funeralNotice.findUnique({
      where: { id },
      include: funeralInclude,
    });
    return row ? mapPublicFuneral(row, currentUserId) : null;
  }

  async checkSoftDuplicate(query: DuplicateCheckQuery) {
    const now = new Date();
    const minTime = new Date(query.prayerTime.getTime() - DUPLICATE_WINDOW_MS);
    const maxTime = new Date(query.prayerTime.getTime() + DUPLICATE_WINDOW_MS);
    const customName = query.customMosqueName?.trim();

    const rows = await this.prisma.funeralNotice.findMany({
      where: {
        status: PrismaFuneralStatus.PUBLISHED,
        expiresAt: { gt: now },
        prayerTime: { gte: minTime, lte: maxTime },
        ...(query.mosqueId
          ? { mosqueId: query.mosqueId }
          : customName
            ? {
                mosque: {
                  OR: [
                    { nameAr: { equals: customName, mode: 'insensitive' } },
                    { nameEn: { equals: customName, mode: 'insensitive' } },
                  ],
                },
              }
            : { id: '__none__' }),
      },
      include: funeralInclude,
      orderBy: { prayerTime: 'asc' },
    });

    return rows.map((r) => mapPublicFuneral(r, query.currentUserId));
  }

  async createFuneral(input: CreateFuneralRepoInput) {
    const created = await this.prisma.funeralNotice.create({
      data: {
        isNameHidden: input.isNameHidden,
        deceasedName: input.isNameHidden ? null : input.deceasedName ?? null,
        deceasedType: mapDeceasedToPrisma(input.deceasedType),
        cityId: input.cityId,
        deathDate: input.deathDate ?? null,
        notes: input.notes?.slice(0, 1000) ?? null,
        prayerTime: input.prayerTime,
        prayerSlot: input.prayerSlot,
        mosqueId: input.mosqueId,
        burialTime: input.burialTime ?? null,
        cemeteryName: input.cemeteryName ?? null,
        cemeteryLat: input.cemeteryCoords?.latitude ?? null,
        cemeteryLng: input.cemeteryCoords?.longitude ?? null,
        infoSource: input.infoSource,
        expiresAt: input.expiresAt,
        status: PrismaFuneralStatus.PUBLISHED,
        createdByUserId: input.createdByUserId,
        confirmations: {
          create: { userId: input.createdByUserId },
        },
      },
      include: funeralInclude,
    });
    return mapPublicFuneral(created, input.createdByUserId);
  }

  async softDeleteFuneral(id: string, userId: string) {
    const existing = await this.prisma.funeralNotice.findUnique({
      where: { id },
    });
    if (!existing || existing.createdByUserId !== userId) return null;

    const updated = await this.prisma.funeralNotice.update({
      where: { id },
      data: {
        status: PrismaFuneralStatus.DELETED,
        deletedAt: new Date(),
      },
      include: funeralInclude,
    });
    return mapPublicFuneral(updated, userId);
  }

  async toggleConfirmFuneral(funeralId: string, userId: string) {
    const notice = await this.prisma.funeralNotice.findUnique({
      where: { id: funeralId },
    });
    if (!notice) return null;

    const existing = await this.prisma.funeralConfirmation.findUnique({
      where: { funeralId_userId: { funeralId, userId } },
    });

    if (existing) {
      await this.prisma.funeralConfirmation.delete({
        where: { id: existing.id },
      });
    } else {
      await this.prisma.funeralConfirmation.create({
        data: { funeralId, userId },
      });
    }

    return this.getFuneralById(funeralId, userId);
  }

  async claimFuneral(
    funeralId: string,
    userId: string,
    relationship: string,
    note?: string
  ) {
    const notice = await this.prisma.funeralNotice.findUnique({
      where: { id: funeralId },
    });
    if (!notice) return null;

    const claim = await this.prisma.funeralClaim.upsert({
      where: { funeralId_userId: { funeralId, userId } },
      update: { relationship, note: note ?? null },
      create: { funeralId, userId, relationship, note: note ?? null },
    });

    const updated = await this.getFuneralById(funeralId, userId);
    if (!updated) return null;

    const claimDto: FuneralClaimDTO = {
      id: claim.id,
      funeralId: claim.funeralId,
      userId: claim.userId,
      relationship: claim.relationship,
      note: claim.note ?? undefined,
      createdAt: claim.createdAt.toISOString(),
    };
    return { claim: claimDto, notice: updated };
  }

  async reportFuneral(
    funeralId: string,
    userId: string,
    reason: string,
    details?: string
  ) {
    const notice = await this.prisma.funeralNotice.findUnique({
      where: { id: funeralId },
    });
    if (!notice) return null;

    const report = await this.prisma.funeralReport.upsert({
      where: {
        funeralId_reportedByUserId: { funeralId, reportedByUserId: userId },
      },
      update: { reason, details: details ?? null },
      create: {
        funeralId,
        reportedByUserId: userId,
        reason,
        details: details ?? null,
      },
    });

    const updated = await this.getFuneralById(funeralId, userId);
    if (!updated) return null;

    const reportDto: FuneralReportDTO = {
      id: report.id,
      funeralId: report.funeralId,
      reportedByUserId: report.reportedByUserId,
      reason: report.reason,
      details: report.details ?? undefined,
      createdAt: report.createdAt.toISOString(),
    };
    return { report: reportDto, notice: updated };
  }

  async listModerationReports(): Promise<AdminReportView[]> {
    const reports = await this.prisma.funeralReport.findMany({
      include: {
        funeral: {
          include: { mosque: { select: { nameAr: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reports.map((r) => ({
      report: {
        id: r.id,
        funeralId: r.funeralId,
        reportedByUserId: r.reportedByUserId,
        reason: r.reason,
        details: r.details ?? undefined,
        createdAt: r.createdAt.toISOString(),
      },
      funeralId: r.funeralId,
      privateInfoSource: r.funeral.infoSource,
      mosqueNameAr: r.funeral.mosque.nameAr,
      prayerTime: r.funeral.prayerTime.toISOString(),
    }));
  }
}
