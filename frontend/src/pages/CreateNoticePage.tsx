import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  PlusCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CityPickerModal } from '@/components/CityPickerModal';
import { EmptyState } from '@/components/EmptyState';
import { MapLocationPickerModal } from '@/components/MapLocationPickerModal';
import {
  DAILY_PRAYER_SLOTS,
  DEFAULT_CITY_ID,
  getCityById,
  getEstimatedPrayerTime,
} from '@/constants/cities';
import { INFO_SOURCE_CHIPS, QUICK_DUA_CHIPS } from '@/constants/content';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { useToast } from '@/context/ToastContext';
import type {
  Coordinates,
  DeceasedType,
  FuneralNotice,
  PrayerSlot,
} from '@/types/models';
import {
  formatDateLocalized,
  formatDateTimeLocalized,
  formatTime12h,
  toDateInputValue,
  toTimeInputValue,
} from '@/utils/date';
import { computeExpiresAt } from '@/utils/expiry';
import { getDeceasedDisplayName } from '@/utils/maps';

type WizardStep = 1 | 2 | 3 | 4;

export function CreateNoticePage() {
  const { t } = useTranslation();
  const { language, isRTL } = useLocale();
  const { user, isAuthenticated } = useAuth();
  const {
    mosques,
    cemeteries,
    selectedCityId,
    checkDuplicate,
    publishNotice,
  } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1
  const [isNameHidden, setIsNameHidden] = useState(false);
  const [deceasedName, setDeceasedName] = useState('');
  const [deceasedType, setDeceasedType] = useState<DeceasedType>('male');
  const [cityId, setCityId] = useState(selectedCityId || DEFAULT_CITY_ID);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [deathDateStr, setDeathDateStr] = useState('');
  const [notes, setNotes] = useState('');

  // Step 2
  const initialPrayer = useMemo(
    () => getEstimatedPrayerTime(selectedCityId || DEFAULT_CITY_ID, 'asr', new Date()),
    [selectedCityId]
  );
  const [prayerDateStr, setPrayerDateStr] = useState(() => toDateInputValue(initialPrayer));
  const [prayerTimeStr, setPrayerTimeStr] = useState(() => toTimeInputValue(initialPrayer));
  const [prayerSlot, setPrayerSlot] = useState<PrayerSlot>('asr');

  const [mosqueMode, setMosqueMode] = useState<'existing' | 'custom'>('existing');
  const [mosqueSearch, setMosqueSearch] = useState('');
  const [selectedMosqueId, setSelectedMosqueId] = useState<string | null>(null);
  const [customMosqueName, setCustomMosqueName] = useState('');
  const [customMosqueAddress, setCustomMosqueAddress] = useState('');
  const [customMosqueCoords, setCustomMosqueCoords] = useState<Coordinates>(
    getCityById(selectedCityId || DEFAULT_CITY_ID).coords
  );
  const [mosqueMapOpen, setMosqueMapOpen] = useState(false);

  const [includeBurial, setIncludeBurial] = useState(false);
  const [burialTimeStr, setBurialTimeStr] = useState('16:00');
  const [cemeteryName, setCemeteryName] = useState('');
  const [cemeteryCoords, setCemeteryCoords] = useState<Coordinates | null>(null);
  const [cemeteryMapOpen, setCemeteryMapOpen] = useState(false);

  // Non-blocking Soft Duplicate Check
  const [duplicateMatches, setDuplicateMatches] = useState<FuneralNotice[]>([]);
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);

  // Step 3
  const [infoSource, setInfoSource] = useState('');

  // Step 4
  const [confirmedAccuracy, setConfirmedAccuracy] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const selectedCity = useMemo(() => getCityById(cityId), [cityId]);
  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  const prayerDateObj = useMemo(() => {
    const d = new Date(`${prayerDateStr}T${prayerTimeStr || '12:00'}:00`);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [prayerDateStr, prayerTimeStr]);

  const burialDateObj = useMemo(() => {
    if (!includeBurial) return undefined;
    const d = new Date(`${prayerDateStr}T${burialTimeStr || '16:00'}:00`);
    return Number.isNaN(d.getTime()) ? undefined : d;
  }, [includeBurial, prayerDateStr, burialTimeStr]);

  const cityMosques = useMemo(() => {
    const q = mosqueSearch.trim().toLowerCase();
    return mosques.filter((m) => {
      if (m.cityId !== cityId) return false;
      if (!q) return true;
      return (
        m.nameAr.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.districtAr.toLowerCase().includes(q)
      );
    });
  }, [mosques, cityId, mosqueSearch]);

  const cityCemeteries = useMemo(
    () => cemeteries.filter((c) => c.cityId === cityId),
    [cemeteries, cityId]
  );

  const selectedMosqueObj = useMemo(
    () => mosques.find((m) => m.id === selectedMosqueId) ?? null,
    [mosques, selectedMosqueId]
  );

  const hasMosqueForCheck =
    (mosqueMode === 'existing' && Boolean(selectedMosqueId)) ||
    (mosqueMode === 'custom' && customMosqueName.trim().length > 2);

  useEffect(() => {
    if (step !== 2 || !hasMosqueForCheck) return;
    let cancelled = false;
    checkDuplicate({
      mosqueId: mosqueMode === 'existing' ? selectedMosqueId ?? undefined : undefined,
      customMosqueName:
        mosqueMode === 'custom' ? customMosqueName.trim() : undefined,
      prayerTime: prayerDateObj.toISOString(),
    })
      .then((res) => {
        if (cancelled) return;
        setDuplicateMatches(res.matchingNotices);
        if (!res.hasPotentialDuplicate) setDuplicateAcknowledged(false);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [
    step,
    hasMosqueForCheck,
    mosqueMode,
    selectedMosqueId,
    customMosqueName,
    prayerDateObj,
    checkDuplicate,
  ]);

  const visibleDuplicates = hasMosqueForCheck ? duplicateMatches : [];

  if (!isAuthenticated || !user) {
    return (
      <main className="pb-fab-safe mx-auto flex min-h-screen max-w-xl items-center justify-center px-4">
        <EmptyState
          icon={PlusCircle}
          title={t('auth.guestGateTitle')}
          body={t('auth.guestGatePublishBody')}
          ctaLabel={t('common.signIn')}
          onCta={() => navigate('/sign-in')}
        />
      </main>
    );
  }

  const handleCityChange = (nextCityId: string) => {
    setCityId(nextCityId);
    setSelectedMosqueId(null);
    setCustomMosqueCoords(getCityById(nextCityId).coords);
  };

  const applyQuickPrayer = (slot: Exclude<PrayerSlot, 'custom'>) => {
    const computed = getEstimatedPrayerTime(cityId, slot, prayerDateObj);
    setPrayerTimeStr(toTimeInputValue(computed));
    setPrayerSlot(slot);
    setDuplicateAcknowledged(false);
  };

  const appendDua = (text: string) => {
    setNotes((prev) => {
      const next = prev.trim() ? `${prev.trim()}\n${text}` : text;
      return next.slice(0, 1000);
    });
  };

  const handleNext = () => {
    if (step === 1) {
      if (!isNameHidden && !deceasedName.trim()) {
        showToast(t('create.errDeceasedNameRequired'), 'error');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (mosqueMode === 'existing' && !selectedMosqueId) {
        showToast(t('create.errMosqueRequired'), 'error');
        return;
      }
      if (mosqueMode === 'custom' && !customMosqueName.trim()) {
        showToast(t('create.errMosqueRequired'), 'error');
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (!infoSource.trim()) {
        showToast(t('create.errInfoSourceRequired'), 'error');
        return;
      }
      setStep(4);
    }
  };

  const handlePublish = async () => {
    if (!confirmedAccuracy) {
      showToast(t('create.errConfirmRequired'), 'error');
      return;
    }
    setPublishing(true);
    try {
      await publishNotice(
        {
          isNameHidden,
          deceasedName: isNameHidden ? undefined : deceasedName.trim(),
          deceasedType,
          cityId,
          deathDate: deathDateStr
            ? new Date(`${deathDateStr}T00:00:00`).toISOString()
            : undefined,
          notes: notes.trim() || undefined,
          prayerTime: prayerDateObj.toISOString(),
          prayerSlot,
          mosqueId:
            mosqueMode === 'existing' ? selectedMosqueId ?? undefined : undefined,
          customMosqueName:
            mosqueMode === 'custom' ? customMosqueName.trim() : undefined,
          customMosqueAddress:
            mosqueMode === 'custom' ? customMosqueAddress.trim() : undefined,
          customMosqueCoords:
            mosqueMode === 'custom' ? customMosqueCoords : undefined,
          burialTime: burialDateObj?.toISOString(),
          cemeteryName:
            includeBurial && cemeteryName.trim()
              ? cemeteryName.trim()
              : undefined,
          cemeteryCoords:
            includeBurial && cemeteryCoords ? cemeteryCoords : undefined,
          infoSource: infoSource.trim(),
        },
        user
      );
      showToast(t('create.publishSuccess'), 'success');
      navigate('/my-notices', { replace: true });
    } catch {
      showToast(t('create.publishFailed'), 'error');
    } finally {
      setPublishing(false);
    }
  };

  const stepTitles: Record<WizardStep, string> = {
    1: t('create.step1Title'),
    2: t('create.step2Title'),
    3: t('create.step3Title'),
    4: t('create.step4Title'),
  };

  const previewExpiresAt = computeExpiresAt(
    prayerDateObj.toISOString(),
    burialDateObj?.toISOString()
  );

  const reviewMosqueText =
    mosqueMode === 'existing' && selectedMosqueObj
      ? language === 'ar'
        ? selectedMosqueObj.nameAr
        : selectedMosqueObj.nameEn
      : customMosqueName.trim()
        ? `${customMosqueName.trim()} (${t('common.pendingMosque')})`
        : t('common.optionalUnspecified');

  return (
    <main className="pb-fab-safe mx-auto min-h-screen max-w-xl px-4 pt-5">
      {/* Header & Progress */}
      <header className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-[#1E2421]">{t('create.title')}</h1>
          <span className="rounded-full bg-[#E8F0EC] px-3 py-1 text-xs font-bold text-[#1B4332]">
            {t('create.stepCounter', { current: step, total: 4 })}
          </span>
        </div>
        <p className="mt-1 text-sm font-bold text-[#1B4332]">{stepTitles[step]}</p>
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((num) => (
            <div
              key={num}
              className={`h-1.5 rounded-full transition ${
                num <= step ? 'bg-[#1B4332]' : 'bg-[#E4E1D8]'
              }`}
            />
          ))}
        </div>
      </header>

      {/* Wizard Card */}
      <section className="space-y-4 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        {/* ================= STEP 1 ================= */}
        {step === 1 ? (
          <>
            {/* Privacy Toggle */}
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#F7F6F2] p-3.5">
              <div>
                <p className="text-sm font-bold text-[#1E2421]">
                  {t('create.hideNameLabel')}
                </p>
                <p className="mt-0.5 text-xs text-[#5C6660]">
                  {t('create.hideNameHint')}
                </p>
              </div>
              <input
                type="checkbox"
                checked={isNameHidden}
                onChange={(e) => setIsNameHidden(e.target.checked)}
                className="h-5 w-5 accent-[#1B4332]"
              />
            </label>

            {isNameHidden ? (
              <div>
                <label className="mb-2 block text-sm font-bold text-[#1E2421]">
                  {t('create.deceasedTypeLabel')}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'male', label: t('deceased.male') },
                      { id: 'female', label: t('deceased.female') },
                      { id: 'general', label: t('deceased.general') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDeceasedType(opt.id)}
                      className={`min-h-[42px] rounded-full border px-4 text-xs font-bold ${
                        deceasedType === opt.id
                          ? 'border-[#C5A869] bg-[#141414] text-white'
                          : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-sm font-bold text-[#1E2421]">
                  {t('create.deceasedNameLabel')} *
                </label>
                <input
                  type="text"
                  value={deceasedName}
                  onChange={(e) => setDeceasedName(e.target.value)}
                  placeholder={t('create.deceasedNamePlaceholder')}
                  className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm text-[#1E2421] focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            )}

            {/* City */}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#1E2421]">
                {t('create.cityLabel')} *
              </label>
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm font-semibold text-[#1E2421]"
              >
                <span>
                  {language === 'ar' ? selectedCity.nameAr : selectedCity.nameEn}
                </span>
                <Chevron className="h-4 w-4 text-[#5C6660]" />
              </button>
            </div>

            {/* Optional Death Date */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-bold text-[#1E2421]">
                  {t('create.deathDateLabel')}
                </label>
                <span className="text-xs text-[#858F89]">{t('common.optional')}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={deathDateStr}
                  onChange={(e) => setDeathDateStr(e.target.value)}
                  className="min-h-[48px] flex-1 rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm text-[#1E2421]"
                />
                {deathDateStr ? (
                  <button
                    type="button"
                    onClick={() => setDeathDateStr('')}
                    className="min-h-[48px] px-3 text-xs font-bold text-[#A63A3A]"
                  >
                    {t('create.clearDate')}
                  </button>
                ) : null}
              </div>
            </div>

            {/* Optional Notes (1000 chars) + Quick Dua Chips */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-bold text-[#1E2421]">
                  {t('create.notesLabel')}
                </label>
                <span className="text-xs text-[#858F89]">
                  {t('create.charsRemaining', { count: notes.length })}
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 1000))}
                placeholder={t('create.notesPlaceholder')}
                className="w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] p-3.5 text-sm text-[#1E2421] focus:border-[#1B4332] focus:outline-none"
              />
              <p className="mt-2 mb-1.5 text-xs font-bold text-[#1B4332]">
                {t('create.quickDuaTitle')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_DUA_CHIPS.map((dua) => {
                  const text = language === 'ar' ? dua.ar : dua.en;
                  return (
                    <button
                      key={dua.id}
                      type="button"
                      onClick={() => appendDua(text)}
                      className="min-h-[38px] rounded-full border border-[#E4E1D8] bg-[#F7F6F2] px-3 py-1 text-xs font-medium text-[#1E2421] hover:border-[#1B4332]"
                    >
                      + {text}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : null}

        {/* ================= STEP 2 ================= */}
        {step === 2 ? (
          <>
            {/* Prayer Date + Manual Time */}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#1E2421]">
                {t('create.prayerDateLabel')} & {t('create.prayerTimeLabel')} *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={prayerDateStr}
                  onChange={(e) => setPrayerDateStr(e.target.value)}
                  className="min-h-[48px] rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3 text-sm font-medium text-[#1E2421]"
                />
                <input
                  type="time"
                  value={prayerTimeStr}
                  onChange={(e) => {
                    setPrayerTimeStr(e.target.value);
                    setPrayerSlot('custom');
                  }}
                  className="min-h-[48px] rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3 text-sm font-medium text-[#1E2421]"
                />
              </div>
            </div>

            {/* Quick-fill ALL 5 Daily Prayers */}
            <div>
              <p className="text-xs font-bold text-[#1B4332]">
                {t('create.quickPrayersTitle', {
                  city: language === 'ar' ? selectedCity.nameAr : selectedCity.nameEn,
                })}
              </p>
              <p className="mb-2 text-xs text-[#5C6660]">{t('create.quickPrayersHint')}</p>
              <div className="flex flex-wrap gap-1.5">
                {DAILY_PRAYER_SLOTS.map((slot) => {
                  const est = getEstimatedPrayerTime(cityId, slot.slot, prayerDateObj);
                  const active = prayerSlot === slot.slot;
                  return (
                    <button
                      key={slot.slot}
                      type="button"
                      onClick={() => applyQuickPrayer(slot.slot)}
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold ${
                        active
                          ? 'border-[#B89B5E] bg-[#B89B5E] text-white'
                          : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                      }`}
                    >
                      {language === 'ar' ? slot.labelAr : slot.labelEn} (
                      {formatTime12h(est, language)})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mosque Picker OR Free-Text Pending Mosque */}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#1E2421]">
                {t('create.mosqueSectionTitle')} *
              </label>
              <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-[#EFECE4] p-1">
                <button
                  type="button"
                  onClick={() => setMosqueMode('existing')}
                  className={`min-h-[42px] rounded-lg px-2 text-xs font-bold ${
                    mosqueMode === 'existing'
                      ? 'bg-white text-[#1B4332] shadow-sm'
                      : 'text-[#5C6660]'
                  }`}
                >
                  {t('create.mosqueModeExisting')}
                </button>
                <button
                  type="button"
                  onClick={() => setMosqueMode('custom')}
                  className={`min-h-[42px] rounded-lg px-2 text-xs font-bold ${
                    mosqueMode === 'custom'
                      ? 'bg-white text-[#1B4332] shadow-sm'
                      : 'text-[#5C6660]'
                  }`}
                >
                  {t('create.mosqueModeCustom')}
                </button>
              </div>

              {mosqueMode === 'existing' ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={mosqueSearch}
                    onChange={(e) => setMosqueSearch(e.target.value)}
                    placeholder={t('create.mosqueSearchPlaceholder')}
                    className="min-h-[46px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm"
                  />
                  <div className="max-h-56 space-y-1.5 overflow-y-auto">
                    {cityMosques.map((m) => {
                      const sel = selectedMosqueId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedMosqueId(m.id);
                            setDuplicateAcknowledged(false);
                          }}
                          className={`flex min-h-[54px] w-full items-center justify-between gap-2 rounded-xl border p-3 text-start ${
                            sel
                              ? 'border-[#1B4332] bg-[#E8F0EC]'
                              : 'border-[#ECEAE2] bg-[#F7F6F2]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-bold ${
                                sel ? 'text-[#1B4332]' : 'text-[#1E2421]'
                              }`}
                            >
                              {language === 'ar' ? m.nameAr : m.nameEn}
                            </p>
                            <p className="truncate text-xs text-[#5C6660]">
                              {language === 'ar' ? m.addressAr : m.addressEn}
                            </p>
                          </div>
                          {sel ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#1B4332]" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={customMosqueName}
                    onChange={(e) => setCustomMosqueName(e.target.value)}
                    placeholder={t('create.customMosqueNamePlaceholder')}
                    className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm"
                  />
                  <input
                    type="text"
                    value={customMosqueAddress}
                    onChange={(e) => setCustomMosqueAddress(e.target.value)}
                    placeholder={t('create.customMosqueAddressPlaceholder')}
                    className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setMosqueMapOpen(true)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#E8F0EC] px-3 text-xs font-bold text-[#1B4332]"
                  >
                    <MapPin className="h-4 w-4" />
                    <span>
                      {t('create.pickMosqueOnMap')} ({customMosqueCoords.latitude.toFixed(3)},{' '}
                      {customMosqueCoords.longitude.toFixed(3)})
                    </span>
                  </button>
                  <p className="text-xs text-[#5C6660]">
                    {t('create.customMosquePendingNote')}
                  </p>
                </div>
              )}
            </div>

            {/* Non-Blocking Soft Duplicate Warning Card */}
            {visibleDuplicates.length > 0 && !duplicateAcknowledged ? (
              <div className="space-y-3 rounded-2xl border-2 border-[#E9CF98] bg-[#FDF5E6] p-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9A6B16]" />
                  <div>
                    <p className="text-sm font-bold text-[#9A6B16]">
                      {t('create.duplicateWarningTitle')}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#1E2421]">
                      {t('create.duplicateWarningBody')}
                    </p>
                  </div>
                </div>

                {visibleDuplicates.slice(0, 2).map((match) => (
                  <div
                    key={match.id}
                    className="rounded-xl border border-[#E9CF98] bg-white p-3"
                  >
                    <p className="text-sm font-bold text-[#1E2421]">
                      {getDeceasedDisplayName(match, language)}
                    </p>
                    <p className="text-xs text-[#5C6660]">
                      {formatDateTimeLocalized(match.prayerTime, language)}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate(`/notice/${match.id}`)}
                      className="mt-2 min-h-[40px] w-full rounded-lg border border-[#1B4332] text-xs font-bold text-[#1B4332]"
                    >
                      {t('create.duplicateConfirmExisting')}
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setDuplicateAcknowledged(true)}
                  className="min-h-[44px] w-full rounded-xl bg-[#C5A869] text-xs font-extrabold text-[#141414]"
                >
                  {t('create.duplicateProceedOther')}
                </button>
              </div>
            ) : null}

            {/* Optional Burial & Cemetery */}
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-[#F7F6F2] p-3.5">
                <div>
                  <p className="text-sm font-bold text-[#1E2421]">
                    {t('create.burialSectionTitle')}
                  </p>
                  <p className="text-xs text-[#5C6660]">{t('create.addBurialToggle')}</p>
                </div>
                <input
                  type="checkbox"
                  checked={includeBurial}
                  onChange={(e) => setIncludeBurial(e.target.checked)}
                  className="h-5 w-5 accent-[#1B4332]"
                />
              </label>

              {includeBurial ? (
                <div className="space-y-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#5C6660]">
                      {t('create.burialTimeLabel')}
                    </label>
                    <input
                      type="time"
                      value={burialTimeStr}
                      onChange={(e) => setBurialTimeStr(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    value={cemeteryName}
                    onChange={(e) => setCemeteryName(e.target.value)}
                    placeholder={t('create.cemeteryNamePlaceholder')}
                    className="min-h-[46px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm"
                  />
                  {cityCemeteries.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {cityCemeteries.map((cem) => {
                        const label = language === 'ar' ? cem.nameAr : cem.nameEn;
                        return (
                          <button
                            key={cem.id}
                            type="button"
                            onClick={() => {
                              setCemeteryName(label);
                              setCemeteryCoords(cem.coords);
                            }}
                            className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold ${
                              cemeteryName === label
                                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                                : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setCemeteryMapOpen(true)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#E8F0EC] px-3 text-xs font-bold text-[#1B4332]"
                  >
                    <MapPin className="h-4 w-4" />
                    <span>{t('create.pickCemeteryOnMap')}</span>
                  </button>
                </div>
              ) : null}
            </div>
          </>
        ) : null}

        {/* ================= STEP 3 ================= */}
        {step === 3 ? (
          <>
            <div className="rounded-2xl bg-[#E8F0EC] p-4">
              <div className="flex items-center gap-2 text-[#1B4332]">
                <Lock className="h-4 w-4 shrink-0" />
                <p className="text-sm font-bold">{t('create.infoSourceTitle')}</p>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1E2421]">
                {t('create.infoSourcePrivacyBanner')}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#1E2421]">
                {t('create.infoSourceLabel')} *
              </label>
              <input
                type="text"
                value={infoSource}
                onChange={(e) => setInfoSource(e.target.value)}
                placeholder={t('create.infoSourcePlaceholder')}
                className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm"
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-bold text-[#1B4332]">
                {t('create.infoSourceQuickChips')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {INFO_SOURCE_CHIPS.map((c) => {
                  const label = language === 'ar' ? c.ar : c.en;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setInfoSource(label)}
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-bold ${
                        infoSource === label
                          ? 'border-[#1B4332] bg-[#1B4332] text-white'
                          : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : null}

        {/* ================= STEP 4 ================= */}
        {step === 4 ? (
          <>
            <h2 className="text-base font-bold text-[#1E2421]">
              {t('create.reviewTitle')}
            </h2>

            <div className="space-y-3">
              <ReviewRow
                label={t('create.reviewDeceased')}
                value={getDeceasedDisplayName(
                  { isNameHidden, deceasedName, deceasedType },
                  language
                )}
              />
              <ReviewRow
                label={t('create.reviewCity')}
                value={language === 'ar' ? selectedCity.nameAr : selectedCity.nameEn}
              />
              <ReviewRow
                label={t('create.reviewPrayerTime')}
                value={formatDateTimeLocalized(prayerDateObj, language)}
              />
              <ReviewRow label={t('create.reviewMosque')} value={reviewMosqueText} />
              <ReviewRow label={t('create.reviewInfoSource')} value={infoSource} />

              <hr className="border-[#ECEAE2]" />

              <ReviewRow
                label={t('create.reviewDeathDate')}
                value={
                  deathDateStr
                    ? formatDateLocalized(new Date(`${deathDateStr}T00:00:00`), language)
                    : t('common.optionalUnspecified')
                }
                optional
                skipped={!deathDateStr}
              />
              <ReviewRow
                label={t('create.reviewBurialTime')}
                value={
                  burialDateObj
                    ? formatTime12h(burialDateObj, language)
                    : t('common.optionalUnspecified')
                }
                optional
                skipped={!burialDateObj}
              />
              <ReviewRow
                label={t('create.reviewCemetery')}
                value={
                  includeBurial && cemeteryName.trim()
                    ? cemeteryName.trim()
                    : t('common.optionalUnspecified')
                }
                optional
                skipped={!includeBurial || !cemeteryName.trim()}
              />
              <ReviewRow
                label={t('create.reviewNotes')}
                value={notes.trim() || t('common.optionalUnspecified')}
                optional
                skipped={!notes.trim()}
              />
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[#F4EFE1] p-3 text-xs font-semibold text-[#1E2421]">
              <Clock className="h-4 w-4 shrink-0 text-[#1B4332]" />
              <span>
                {t('create.reviewAutoExpiry')}:{' '}
                {formatDateTimeLocalized(previewExpiresAt, language)}
              </span>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-relaxed text-[#1E2421]">
              <input
                type="checkbox"
                checked={confirmedAccuracy}
                onChange={(e) => setConfirmedAccuracy(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 accent-[#1B4332]"
              />
              <span>{t('create.confirmAccuracyCheckbox')}</span>
            </label>
          </>
        ) : null}
      </section>

      {/* Wizard Navigation */}
      <div className="mt-4 flex items-center gap-2.5">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s - 1) as WizardStep)}
            className="min-h-[48px] min-w-[104px] rounded-xl border border-[#1B4332] bg-white px-4 text-sm font-bold text-[#1B4332]"
          >
            {t('common.back')}
          </button>
        ) : null}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="min-h-[48px] flex-1 rounded-xl bg-[#1B4332] px-5 text-sm font-bold text-white transition active:scale-[0.99]"
          >
            {t('common.next')}
          </button>
        ) : (
          <button
            type="button"
            disabled={!confirmedAccuracy || publishing}
            onClick={() => void handlePublish()}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 text-sm font-bold text-white disabled:opacity-50"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>
              {publishing ? t('create.publishing') : t('create.publishBtn')}
            </span>
          </button>
        )}
      </div>

      <CityPickerModal
        open={cityModalOpen}
        selectedCityId={cityId}
        onSelect={handleCityChange}
        onClose={() => setCityModalOpen(false)}
      />
      <MapLocationPickerModal
        open={mosqueMapOpen}
        initialCoords={customMosqueCoords}
        title={t('create.pickMosqueOnMap')}
        onConfirm={setCustomMosqueCoords}
        onClose={() => setMosqueMapOpen(false)}
      />
      <MapLocationPickerModal
        open={cemeteryMapOpen}
        initialCoords={cemeteryCoords ?? selectedCity.coords}
        title={t('create.pickCemeteryOnMap')}
        onConfirm={setCemeteryCoords}
        onClose={() => setCemeteryMapOpen(false)}
      />
    </main>
  );
}

function ReviewRow({
  label,
  value,
  optional = false,
  skipped = false,
}: {
  label: string;
  value: string;
  optional?: boolean;
  skipped?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#5C6660]">{label}</span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
            optional
              ? 'bg-[#EFECE4] text-[#5C6660]'
              : 'bg-[#E8F0EC] text-[#1B4332]'
          }`}
        >
          {optional
            ? t('create.reviewOptionalBadge')
            : t('create.reviewRequiredBadge')}
        </span>
      </div>
      <p
        className={`mt-0.5 text-sm ${
          skipped ? 'italic text-[#858F89]' : 'font-semibold text-[#1E2421]'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
