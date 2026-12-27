import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  Navigation,
  ShieldCheck,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CityPickerModal } from '@/components/CityPickerModal';
import { InstallPwaBanner } from '@/components/InstallPwaBanner';
import { MapCanvas, MapFocusTarget } from '@/components/MapCanvas';
import { ALEXANDRIA_FALLBACK_COORDS, getCityById } from '@/constants/cities';
import { useAppData } from '@/context/AppDataContext';
import { useLocale } from '@/context/LocaleContext';
import type { Coordinates, FuneralNotice, HomeFilter } from '@/types/models';
import {
  formatRelativeDayBadge,
  formatTime12h,
  isToday,
  isTomorrow,
} from '@/utils/date';
import {
  getDeceasedDisplayName,
  getDistanceKm,
  MosquePinItem,
  openExternalDirections,
} from '@/utils/maps';

export function HomePage() {
  const { t } = useTranslation();
  const { language, isRTL, toggleLanguage } = useLocale();
  const { mosques, activeNotices, selectedCityId, setSelectedCityId } = useAppData();
  const navigate = useNavigate();

  const selectedCity = useMemo(() => getCityById(selectedCityId), [selectedCityId]);
  const DetailsChevron = isRTL ? ChevronLeft : ChevronRight;

  const [userCoords, setUserCoords] = useState<Coordinates | null>(null);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [filter, setFilter] = useState<HomeFilter>('all');
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [selectedMosqueId, setSelectedMosqueId] = useState<string | null>(null);

  // Graceful geolocation with Alexandria fallback (31.2001, 29.9187)
  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: Coordinates = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setUserCoords(coords);
        setFocusTarget({ coords, zoom: 13, nonce: Date.now() });
      },
      () => {
        // Fallback to Alexandria automatically
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  }, []);

  const focusCoords = useCallback((coords: Coordinates, zoom = 15) => {
    setFocusTarget({ coords, zoom, nonce: Date.now() });
  }, []);

  const handleCitySelect = useCallback(
    (cityId: string) => {
      setSelectedCityId(cityId);
      setSelectedMosqueId(null);
      const city = getCityById(cityId);
      focusCoords(city.coords, city.zoom);
    },
    [setSelectedCityId, focusCoords]
  );

  const cityMosques = useMemo(
    () => mosques.filter((m) => m.cityId === selectedCityId),
    [mosques, selectedCityId]
  );

  const cityActiveNotices = useMemo(
    () => activeNotices.filter((n) => n.cityId === selectedCityId),
    [activeNotices, selectedCityId]
  );

  const mapPins = useMemo<MosquePinItem[]>(() => {
    const grouped = new Map<string, FuneralNotice[]>();
    for (const n of cityActiveNotices) {
      if (filter === 'today' && !isToday(n.prayerTime)) continue;
      if (filter === 'tomorrow' && !isTomorrow(n.prayerTime)) continue;
      const arr = grouped.get(n.mosqueId) ?? [];
      arr.push(n);
      grouped.set(n.mosqueId, arr);
    }

    return cityMosques
      .map((mosque) => ({
        mosque,
        activeFunerals:
          filter === 'mosques_only' ? [] : grouped.get(mosque.id) ?? [],
      }))
      .filter((item) => {
        if (filter === 'today' || filter === 'tomorrow') {
          return item.activeFunerals.length > 0;
        }
        return true;
      });
  }, [cityMosques, cityActiveNotices, filter]);

  const selectedPin = useMemo(
    () => mapPins.find((p) => p.mosque.id === selectedMosqueId) ?? null,
    [mapPins, selectedMosqueId]
  );

  const selectedDistance =
    selectedPin && userCoords
      ? getDistanceKm(userCoords, selectedPin.mosque.coords)
      : null;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#F7F6F2]">
      {/* Full-Screen Clean Map */}
      <MapCanvas
        center={ALEXANDRIA_FALLBACK_COORDS}
        zoom={selectedCity.zoom}
        focusTarget={focusTarget}
        pins={mapPins}
        selectedMosqueId={selectedMosqueId}
        userCoords={userCoords}
        onSelectMosque={(id) => {
          setSelectedMosqueId(id);
          const m = cityMosques.find((x) => x.id === id);
          if (m) focusCoords(m.coords, 15);
        }}
        onClearSelection={() => setSelectedMosqueId(null)}
      />

      {/* Slim Top Overlay: City Selector + Quick Filter Chips + Language + Recenter */}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-30 mx-auto max-w-xl space-y-2 px-3">
        <div className="pointer-events-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setCityPickerOpen(true)}
            className="flex min-h-[46px] items-center gap-2 rounded-full border border-[#ECEAE2] bg-white/95 px-4 text-sm font-bold text-[#1E2421] shadow-md backdrop-blur"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#1B4332]" />
            <span>
              {language === 'ar' ? selectedCity.nameAr : selectedCity.nameEn}
            </span>
            <ChevronDown className="h-4 w-4 text-[#5C6660]" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="flex h-[46px] min-w-[46px] items-center justify-center rounded-full border border-[#ECEAE2] bg-white/95 px-3 text-xs font-bold text-[#1B4332] shadow-md backdrop-blur"
              aria-label="Switch Language"
            >
              {language === 'ar' ? 'EN' : 'عربي'}
            </button>
            <button
              type="button"
              onClick={() => focusCoords(userCoords ?? selectedCity.coords, 14)}
              className="flex h-[46px] w-[46px] items-center justify-center rounded-full border border-[#ECEAE2] bg-white/95 text-[#1B4332] shadow-md backdrop-blur"
              aria-label={t('home.recenter')}
            >
              <LocateFixed className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Slim floating quick-filter pills */}
        <div className="no-scrollbar pointer-events-auto flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              {
                id: 'all',
                label: t('home.filterAll'),
                activeCls: 'bg-[#1B4332] text-white border-[#1B4332]',
              },
              {
                id: 'today',
                label: t('home.filterToday'),
                activeCls: 'bg-[#141414] text-white border-[#C5A869]',
              },
              {
                id: 'tomorrow',
                label: t('home.filterTomorrow'),
                activeCls: 'bg-[#B89B5E] text-white border-[#B89B5E]',
              },
              {
                id: 'mosques_only',
                label: t('home.filterMosquesOnly'),
                activeCls: 'bg-[#1B4332] text-white border-[#1B4332]',
              },
            ] as const
          ).map((chip) => {
            const selected = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setFilter(chip.id);
                  setSelectedMosqueId(null);
                }}
                className={`min-h-[36px] shrink-0 rounded-full border px-3.5 text-xs font-bold shadow-sm backdrop-blur transition ${
                  selected
                    ? chip.activeCls
                    : 'border-[#ECEAE2] bg-white/95 text-[#1E2421]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto">
          <InstallPwaBanner />
        </div>
      </div>

      {/* Compact Pin Preview Card — ONLY appears when tapping a pin on the map */}
      {selectedPin ? (
        <div className="fixed inset-x-0 bottom-[104px] z-30 mx-auto max-w-md px-3">
          <div className="rounded-3xl border border-[#DFD2B0] bg-white p-4 shadow-2xl">
            {/* Card Header: Mosque + Close */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Building2 className="h-4 w-4 shrink-0 text-[#1B4332]" />
                  <h2 className="truncate text-sm font-bold text-[#1B4332]">
                    {language === 'ar'
                      ? selectedPin.mosque.nameAr
                      : selectedPin.mosque.nameEn}
                  </h2>
                  {selectedPin.activeFunerals.length > 1 ? (
                    <span className="rounded-full border border-[#C5A869] bg-[#141414] px-2 py-0.5 text-[10px] font-bold text-white">
                      {t('common.funeralsCountPlural', {
                        count: selectedPin.activeFunerals.length,
                      })}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-xs text-[#5C6660]">
                  {language === 'ar'
                    ? selectedPin.mosque.addressAr
                    : selectedPin.mosque.addressEn}
                  {selectedDistance !== null
                    ? ` • ${t('common.kmAway', { distance: selectedDistance })}`
                    : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMosqueId(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F6F2] text-[#5C6660] hover:bg-[#EFECE4]"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Active Funeral(s) compact preview */}
            {selectedPin.activeFunerals.length > 0 ? (
              <div className="mt-3 max-h-[210px] space-y-2.5 overflow-y-auto">
                {selectedPin.activeFunerals.map((notice) => (
                  <div
                    key={notice.id}
                    className="rounded-2xl border border-[#ECEAE2] bg-[#F7F6F2] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A869] bg-[#141414] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#C5A869]" />
                        {formatRelativeDayBadge(notice.prayerTime, language)} •{' '}
                        {formatTime12h(notice.prayerTime, language)}
                      </span>
                      {notice.isNameHidden ? (
                        <ShieldCheck className="h-4 w-4 text-[#1B4332]" />
                      ) : null}
                    </div>

                    <p className="mt-1.5 text-sm font-bold text-[#1E2421]">
                      {getDeceasedDisplayName(notice, language)}
                    </p>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/notice/${notice.id}`)}
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#1B4332] px-3 text-xs font-bold text-white transition active:scale-[0.99]"
                      >
                        <span>{t('home.viewDetails')}</span>
                        <DetailsChevron className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openExternalDirections(notice.mosqueCoords, 'google')
                        }
                        className="flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#1B4332] bg-white px-3 text-xs font-bold text-[#1B4332]"
                        aria-label={t('common.directions')}
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        <span>{t('common.directions')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Regular Mosque without active funerals */
              <div className="mt-3 space-y-2.5">
                <p className="text-xs text-[#5C6660]">
                  {t('home.noFuneralsAtMosque')}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openExternalDirections(selectedPin.mosque.coords, 'google')
                    }
                    className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B4332] px-3 text-xs font-bold text-white"
                  >
                    <Navigation className="h-4 w-4" />
                    <span>{t('common.directions')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openExternalDirections(selectedPin.mosque.coords, 'waze')
                    }
                    className="flex min-h-[42px] items-center justify-center rounded-xl border border-[#1B4332] bg-white px-4 text-xs font-bold text-[#1B4332]"
                  >
                    {t('common.waze')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <CityPickerModal
        open={cityPickerOpen}
        selectedCityId={selectedCityId}
        onSelect={handleCitySelect}
        onClose={() => setCityPickerOpen(false)}
      />
    </div>
  );
}
