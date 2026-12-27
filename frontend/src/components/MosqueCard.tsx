import { Building2, Navigation } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '@/context/LocaleContext';
import type { Coordinates, Mosque } from '@/types/models';
import { getDistanceKm, openExternalDirections } from '@/utils/maps';

interface MosqueCardProps {
  mosque: Mosque;
  activeFuneralCount: number;
  userCoords?: Coordinates | null;
  onSelect: () => void;
}

export function MosqueCard({
  mosque,
  activeFuneralCount,
  userCoords,
  onSelect,
}: MosqueCardProps) {
  const { t } = useTranslation();
  const { language } = useLocale();

  const name = language === 'ar' ? mosque.nameAr : mosque.nameEn;
  const address = language === 'ar' ? mosque.addressAr : mosque.addressEn;
  const distanceKm = userCoords ? getDistanceKm(userCoords, mosque.coords) : null;

  return (
    <article
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className="cursor-pointer rounded-2xl border border-[#ECEAE2] bg-white p-4 shadow-sm transition hover:border-[#DFD2B0]"
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
            activeFuneralCount > 0
              ? 'border-2 border-[#C5A869] bg-[#141414] text-[#C5A869]'
              : 'bg-[#E8F0EC] text-[#1B4332]'
          }`}
        >
          <Building2 className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="truncate text-base font-bold text-[#1E2421]">{name}</h3>
            {activeFuneralCount > 0 ? (
              <span className="rounded-full border border-[#C5A869] bg-[#141414] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {activeFuneralCount === 1
                  ? t('common.funeralsCount', { count: 1 })
                  : t('common.funeralsCountPlural', { count: activeFuneralCount })}
              </span>
            ) : null}
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#5C6660]">{address}</p>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {mosque.status === 'pending_mosque' ? (
                <span className="rounded-full bg-[#FDF5E6] px-2 py-0.5 text-[11px] font-semibold text-[#9A6B16]">
                  {t('common.pendingMosque')}
                </span>
              ) : null}
              {distanceKm !== null ? (
                <span className="text-xs font-semibold text-[#5C6660]">
                  {t('common.kmAway', { distance: distanceKm })}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openExternalDirections(mosque.coords, 'google');
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[#E8F0EC] px-3 text-xs font-semibold text-[#1B4332]"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>{t('common.directions')}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openExternalDirections(mosque.coords, 'waze');
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-[#E4E1D8] bg-[#F7F6F2] px-2.5 text-xs font-semibold text-[#5C6660]"
              >
                <span>{t('common.waze')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
