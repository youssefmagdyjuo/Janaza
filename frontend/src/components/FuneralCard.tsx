import {
  Building2,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Navigation,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '@/context/LocaleContext';
import type { Coordinates, FuneralNotice } from '@/types/models';
import { formatRelativeDayBadge, formatTime12h } from '@/utils/date';
import { isNoticeExpired } from '@/utils/expiry';
import {
  getDeceasedDisplayName,
  getDistanceKm,
  openExternalDirections,
} from '@/utils/maps';

interface FuneralCardProps {
  notice: FuneralNotice;
  userCoords?: Coordinates | null;
  onOpenDetail: () => void;
  onFocusMap?: () => void;
  showStatusBadges?: boolean;
  onDelete?: () => void;
}

export function FuneralCard({
  notice,
  userCoords,
  onOpenDetail,
  onFocusMap,
  showStatusBadges = false,
  onDelete,
}: FuneralCardProps) {
  const { t } = useTranslation();
  const { language, isRTL } = useLocale();

  const deceasedTitle = getDeceasedDisplayName(notice, language);
  const mosqueName = language === 'ar' ? notice.mosqueNameAr : notice.mosqueNameEn;
  const dayLabel = formatRelativeDayBadge(notice.prayerTime, language);
  const timeLabel = formatTime12h(notice.prayerTime, language);
  const expired = isNoticeExpired(notice);
  const distanceKm = userCoords ? getDistanceKm(userCoords, notice.mosqueCoords) : null;
  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  return (
    <article
      onClick={onOpenDetail}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenDetail();
        }
      }}
      className="cursor-pointer rounded-2xl border border-[#ECEAE2] bg-white p-4 shadow-sm transition hover:border-[#DFD2B0] active:scale-[0.995]"
    >
      {/* Top Row: High-contrast charcoal/gold active funeral badge + distance/chevron */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold text-white ${
              expired || notice.status === 'deleted'
                ? 'border-[#E4E1D8] bg-[#5C6660]'
                : 'border-[#C5A869] bg-[#141414]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                expired || notice.status === 'deleted' ? 'bg-white' : 'bg-[#C5A869]'
              }`}
            />
            {dayLabel} • {timeLabel}
          </span>

          {notice.isNameHidden ? (
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]"
              title={t('create.hideNameLabel')}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
          ) : null}

          {showStatusBadges && expired && notice.status === 'published' ? (
            <span className="rounded-full bg-[#EFECE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C6660]">
              {t('myNotices.expiredTag')}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1 text-xs font-semibold text-[#5C6660]">
          {distanceKm !== null ? (
            <span>{t('common.kmAway', { distance: distanceKm })}</span>
          ) : null}
          <Chevron className="h-4 w-4 text-[#858F89]" />
        </div>
      </div>

      {/* Deceased Name / Privacy-Safe Category */}
      <h3 className="mt-2 text-base font-bold text-[#1E2421]">{deceasedTitle}</h3>

      {/* Mosque */}
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-medium text-[#1B4332]">
        <Building2 className="h-4 w-4 shrink-0" />
        <span className="truncate">{mosqueName}</span>
        {notice.mosqueStatus === 'pending_mosque' ? (
          <span className="rounded-full border border-[#E9CF98] bg-[#FDF5E6] px-2 py-0.5 text-[10px] font-semibold text-[#9A6B16]">
            {t('common.pendingMosque')}
          </span>
        ) : null}
      </div>

      {notice.cemeteryName ? (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#5C6660]">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{notice.cemeteryName}</span>
        </div>
      ) : null}

      {/* Footer Actions */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#ECEAE2] pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openExternalDirections(notice.mosqueCoords, 'google');
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 text-xs font-semibold text-[#1B4332] hover:bg-[#D6E5DD]"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>{t('common.directions')}</span>
          </button>

          {onFocusMap ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFocusMap();
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#E4E1D8] bg-[#F7F6F2] px-3 text-xs font-semibold text-[#5C6660] hover:bg-[#EFECE4]"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{t('home.focusMap')}</span>
            </button>
          ) : null}

          {onDelete ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-[#FBEAEA] px-3 text-xs font-semibold text-[#A63A3A]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t('common.delete')}</span>
            </button>
          ) : null}
        </div>

        <span className="inline-flex items-center gap-1 rounded-full bg-[#F4EFE1] px-2.5 py-1 text-xs font-bold text-[#1E2421]">
          <CheckCheck className="h-3.5 w-3.5 text-[#B89B5E]" />
          {notice.confirmationsCount}
        </span>
      </div>
    </article>
  );
}
