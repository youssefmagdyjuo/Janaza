import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DEFAULT_CITY_ID, getCityById } from '@/constants/cities';
import { api } from '@/services/api';
import type {
  Cemetery,
  CreateFuneralInput,
  DuplicateCheckResult,
  FuneralNotice,
  Mosque,
  UserProfile,
} from '@/types/models';
import { computeExpiresAt, isNoticeActive } from '@/utils/expiry';
import { useAuth } from './AuthContext';

interface AppDataContextValue {
  mosques: Mosque[];
  cemeteries: Cemetery[];
  activeNotices: FuneralNotice[];
  myNotices: FuneralNotice[];
  selectedCityId: string;
  isLoading: boolean;
  setSelectedCityId: (cityId: string) => void;
  refreshAll: () => Promise<void>;
  refreshMine: () => Promise<void>;
  checkDuplicate: (params: {
    mosqueId?: string;
    customMosqueName?: string;
    prayerTime: string;
  }) => Promise<DuplicateCheckResult>;
  publishNotice: (
    input: CreateFuneralInput,
    user: UserProfile
  ) => Promise<FuneralNotice>;
  deleteNotice: (id: string) => Promise<boolean>;
  toggleConfirm: (id: string) => Promise<FuneralNotice | null>;
  claimNotice: (
    id: string,
    relationship: string,
    note?: string
  ) => Promise<FuneralNotice | null>;
  reportNotice: (
    id: string,
    reason: string,
    details?: string
  ) => Promise<FuneralNotice | null>;
  findNoticeLocal: (id: string) => FuneralNotice | undefined;
}

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [cemeteries, setCemeteries] = useState<Cemetery[]>([]);
  const [noticesRaw, setNoticesRaw] = useState<FuneralNotice[]>([]);
  const [myNotices, setMyNotices] = useState<FuneralNotice[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<string>(DEFAULT_CITY_ID);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [expiryTick, setExpiryTick] = useState<number>(() => Date.now());

  const refreshAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [mosquesRes, cemeteriesRes, funeralsRes] = await Promise.all([
        api.listMosques(),
        api.listCemeteries(),
        api.listActiveFunerals(),
      ]);
      setMosques(mosquesRes.mosques);
      setCemeteries(cemeteriesRes.cemeteries);
      setNoticesRaw(funeralsRes.notices);
      setExpiryTick(Date.now());
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshMine = useCallback(async () => {
    if (!isAuthenticated) {
      setMyNotices([]);
      return;
    }
    try {
      const { notices } = await api.listMyFunerals();
      setMyNotices(notices);
    } catch {
      // Keep existing list on transient error
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    void refreshMine();
  }, [refreshMine, user?.id]);

  // Re-evaluate auto-expiry every 60 seconds so expired pins vanish automatically
  useEffect(() => {
    const id = window.setInterval(() => setExpiryTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const activeNotices = useMemo(() => {
    const now = new Date(expiryTick);
    return noticesRaw
      .filter((n) => isNoticeActive(n, now))
      .sort(
        (a, b) => new Date(a.prayerTime).getTime() - new Date(b.prayerTime).getTime()
      );
  }, [noticesRaw, expiryTick]);

  const checkDuplicate = useCallback(
    async (params: {
      mosqueId?: string;
      customMosqueName?: string;
      prayerTime: string;
    }) => api.checkSoftDuplicate(params),
    []
  );

  /**
   * Optimistic publish into active map + "إعلاناتي -> منشورة"
   * with automatic rollback on failure.
   */
  const publishNotice = useCallback(
    async (input: CreateFuneralInput, currentUser: UserProfile) => {
      const existingMosque = input.mosqueId
        ? mosques.find((m) => m.id === input.mosqueId)
        : undefined;
      const city = getCityById(input.cityId);
      const tempId = `fn_opt_${Date.now()}`;
      const nowIso = new Date().toISOString();

      const optimisticNotice: FuneralNotice = {
        id: tempId,
        isNameHidden: input.isNameHidden,
        deceasedName: input.isNameHidden ? undefined : input.deceasedName?.trim(),
        deceasedType: input.deceasedType,
        cityId: input.cityId,
        deathDate: input.deathDate,
        notes: input.notes?.trim() || undefined,
        prayerTime: input.prayerTime,
        prayerSlot: input.prayerSlot,
        mosqueId: existingMosque?.id ?? `msq_opt_${Date.now()}`,
        mosqueNameAr: existingMosque?.nameAr ?? input.customMosqueName?.trim() ?? '',
        mosqueNameEn: existingMosque?.nameEn ?? input.customMosqueName?.trim() ?? '',
        mosqueAddressAr:
          existingMosque?.addressAr ?? input.customMosqueAddress?.trim() ?? city.nameAr,
        mosqueAddressEn:
          existingMosque?.addressEn ?? input.customMosqueAddress?.trim() ?? city.nameEn,
        mosqueCoords:
          existingMosque?.coords ?? input.customMosqueCoords ?? city.coords,
        mosqueStatus: existingMosque ? existingMosque.status : 'pending_mosque',
        burialTime: input.burialTime,
        cemeteryName: input.cemeteryName?.trim() || undefined,
        cemeteryCoords: input.cemeteryCoords,
        expiresAt: computeExpiresAt(input.prayerTime, input.burialTime),
        status: 'published',
        createdByUserId: currentUser.id,
        createdByDisplayName: currentUser.displayName,
        confirmationsCount: 1,
        confirmedByCurrentUser: true,
        claimsCount: 0,
        claimedByCurrentUser: false,
        reportsCount: 0,
        reportedByCurrentUser: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setNoticesRaw((prev) => [optimisticNotice, ...prev]);
      setMyNotices((prev) => [optimisticNotice, ...prev]);

      try {
        const { notice, createdMosque } = await api.createFuneral(input);
        if (createdMosque) {
          setMosques((prev) => [createdMosque, ...prev]);
        }
        setNoticesRaw((prev) => prev.map((n) => (n.id === tempId ? notice : n)));
        setMyNotices((prev) => prev.map((n) => (n.id === tempId ? notice : n)));
        setExpiryTick(Date.now());
        return notice;
      } catch (err) {
        setNoticesRaw((prev) => prev.filter((n) => n.id !== tempId));
        setMyNotices((prev) => prev.filter((n) => n.id !== tempId));
        throw err;
      }
    },
    [mosques]
  );

  const upsertUpdatedNotice = useCallback((updated: FuneralNotice) => {
    setNoticesRaw((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    setMyNotices((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  }, []);

  const deleteNotice = useCallback(async (id: string) => {
    try {
      const { notice } = await api.deleteFuneral(id);
      setNoticesRaw((prev) => prev.filter((n) => n.id !== id));
      setMyNotices((prev) => prev.map((n) => (n.id === id ? notice : n)));
      return true;
    } catch {
      return false;
    }
  }, []);

  const toggleConfirm = useCallback(
    async (id: string) => {
      const { notice } = await api.toggleConfirm(id);
      upsertUpdatedNotice(notice);
      return notice;
    },
    [upsertUpdatedNotice]
  );

  const claimNotice = useCallback(
    async (id: string, relationship: string, note?: string) => {
      const { notice } = await api.claimFuneral(id, relationship, note);
      upsertUpdatedNotice(notice);
      return notice;
    },
    [upsertUpdatedNotice]
  );

  const reportNotice = useCallback(
    async (id: string, reason: string, details?: string) => {
      const { notice } = await api.reportFuneral(id, reason, details);
      upsertUpdatedNotice(notice);
      return notice;
    },
    [upsertUpdatedNotice]
  );

  const findNoticeLocal = useCallback(
    (id: string) =>
      noticesRaw.find((n) => n.id === id) ?? myNotices.find((n) => n.id === id),
    [noticesRaw, myNotices]
  );

  return (
    <AppDataContext.Provider
      value={{
        mosques,
        cemeteries,
        activeNotices,
        myNotices,
        selectedCityId,
        isLoading,
        setSelectedCityId,
        refreshAll,
        refreshMine,
        checkDuplicate,
        publishNotice,
        deleteNotice,
        toggleConfirm,
        claimNotice,
        reportNotice,
        findNoticeLocal,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}
