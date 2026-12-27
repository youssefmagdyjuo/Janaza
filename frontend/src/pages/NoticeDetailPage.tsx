import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCheck,
  Clock,
  Flag,
  MapPin,
  Moon,
  Navigation,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { GuestGateModal } from '@/components/GuestGateModal';
import { getCityById } from '@/constants/cities';
import { REPORT_REASON_OPTIONS } from '@/constants/content';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/services/api';
import type { FuneralNotice } from '@/types/models';
import { formatDateLocalized, formatDateTimeLocalized } from '@/utils/date';
import { isNoticeExpired } from '@/utils/expiry';
import {
  buildCondolenceShareText,
  getDeceasedDisplayName,
  openExternalDirections,
} from '@/utils/maps';

export function NoticeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { language, isRTL } = useLocale();
  const { isAuthenticated } = useAuth();
  const { findNoticeLocal, toggleConfirm, claimNotice, reportNotice } =
    useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const localNotice = id ? findNoticeLocal(id) : undefined;
  const [fetchedNotice, setFetchedNotice] = useState<FuneralNotice | null>(null);
  const [loading, setLoading] = useState(!localNotice);

  const [guestOpen, setGuestOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimRel, setClaimRel] = useState('');
  const [claimNote, setClaimNote] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASON_OPTIONS[0]!.id);
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    api
      .getFuneral(id)
      .then(({ notice }) => {
        if (active) setFetchedNotice(notice);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const notice = localNotice ?? fetchedNotice;
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  if (loading && !notice) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center p-6 text-sm text-[#5C6660]">
        {t('common.loading')}
      </main>
    );
  }

  if (!notice) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center justify-center p-6">
        <EmptyState
          icon={AlertCircle}
          title={t('noticeDetail.notFound')}
          ctaLabel={t('common.back')}
          onCta={() => navigate(-1)}
        />
      </main>
    );
  }

  const deceasedName = getDeceasedDisplayName(notice, language);
  const mosqueName = language === 'ar' ? notice.mosqueNameAr : notice.mosqueNameEn;
  const mosqueAddress =
    language === 'ar' ? notice.mosqueAddressAr : notice.mosqueAddressEn;
  const city = getCityById(notice.cityId);
  const expired = isNoticeExpired(notice);

  const handleShare = async () => {
    const text = buildCondolenceShareText(notice, language);
    if (navigator.share) {
      try {
        await navigator.share({ title: deceasedName, text });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('common.copied'), 'success');
    } catch {
      showToast(text, 'info', 6000);
    }
  };

  const handleConfirm = async () => {
    if (!isAuthenticated) {
      setGuestOpen(true);
      return;
    }
    const updated = await toggleConfirm(notice.id);
    if (updated) setFetchedNotice(updated);
    showToast(t('noticeDetail.confirmSuccess'), 'success');
  };

  const handleClaimSubmit = async () => {
    if (!claimRel.trim()) return;
    const updated = await claimNotice(notice.id, claimRel.trim(), claimNote.trim() || undefined);
    if (updated) setFetchedNotice(updated);
    setClaimOpen(false);
    setClaimRel('');
    setClaimNote('');
    showToast(t('noticeDetail.claimSuccess'), 'success');
  };

  const handleReportSubmit = async () => {
    const updated = await reportNotice(
      notice.id,
      reportReason,
      reportDetails.trim() || undefined
    );
    if (updated) setFetchedNotice(updated);
    setReportOpen(false);
    setReportDetails('');
    showToast(t('noticeDetail.reportSuccess'), 'info');
  };

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 pt-4 pb-10">
      <header className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ECEAE2] bg-white text-[#1E2421]"
          aria-label={t('common.back')}
        >
          <BackIcon className="h-5 w-5" />
        </button>
        <h1 className="flex-1 text-lg font-bold text-[#1E2421]">
          {t('noticeDetail.title')}
        </h1>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ECEAE2] bg-white text-[#1B4332]"
          aria-label={t('common.share')}
        >
          <Share2 className="h-5 w-5" />
        </button>
      </header>

      <div className="space-y-4">
        {/* Hero Condolence Card */}
        <section className="rounded-3xl border-2 border-[#C5A869] bg-[#141414] p-6 text-center text-white shadow-lg">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C5A869]/20 px-3 py-1 text-xs font-bold text-[#C5A869]">
            <Moon className="h-3.5 w-3.5" />
            {t('noticeDetail.condolenceHeader')}
          </span>
          <h2 className="mt-3 text-xl font-extrabold">{deceasedName}</h2>
          {notice.isNameHidden ? (
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-[#C5A869]">
              <ShieldCheck className="h-4 w-4" />
              <span>
                {notice.deceasedType === 'male'
                  ? t('deceased.hiddenLabelMale')
                  : notice.deceasedType === 'female'
                    ? t('deceased.hiddenLabelFemale')
                    : t('deceased.hiddenLabelGeneral')}
              </span>
            </p>
          ) : null}
          <p className="mt-2 text-xs text-white/75">
            {language === 'ar' ? city.nameAr : city.nameEn}
            {notice.deathDate
              ? ` • ${formatDateLocalized(notice.deathDate, language)}`
              : ''}
          </p>
          {expired || notice.status === 'deleted' ? (
            <span className="mt-2 inline-block rounded-full bg-[#A63A3A] px-3 py-0.5 text-xs font-bold">
              {notice.status === 'deleted' ? t('common.deleted') : t('common.expired')}
            </span>
          ) : null}
        </section>

        {/* Prayer Time & Mosque */}
        <section className="space-y-4 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#5C6660]">
                {t('noticeDetail.prayerTimeTitle')}
              </p>
              <p className="text-base font-bold text-[#1E2421]">
                {formatDateTimeLocalized(notice.prayerTime, language)}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#B89B5E]">
                {t('noticeDetail.expiryNote', {
                  time: formatDateTimeLocalized(notice.expiresAt, language),
                })}
              </p>
            </div>
          </div>

          <hr className="border-[#ECEAE2]" />

          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#5C6660]">
                {t('noticeDetail.mosqueTitle')}
              </p>
              <p className="text-base font-bold text-[#1E2421]">{mosqueName}</p>
              <p className="text-xs text-[#5C6660]">{mosqueAddress}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => openExternalDirections(notice.mosqueCoords, 'google')}
              className="col-span-2 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-3 text-xs font-bold text-white"
            >
              <Navigation className="h-4 w-4" />
              <span>{t('noticeDetail.mosqueDirections')}</span>
            </button>
            <button
              type="button"
              onClick={() => openExternalDirections(notice.mosqueCoords, 'waze')}
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#1B4332] bg-white px-3 text-xs font-bold text-[#1B4332]"
            >
              {t('common.waze')}
            </button>
          </div>
        </section>

        {/* Optional Burial & Cemetery */}
        {notice.burialTime || notice.cemeteryName ? (
          <section className="space-y-3 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#5C6660]">
                  {t('noticeDetail.burialTitle')}
                </p>
                {notice.cemeteryName ? (
                  <p className="text-base font-bold text-[#1E2421]">
                    {notice.cemeteryName}
                  </p>
                ) : null}
                {notice.burialTime ? (
                  <p className="text-xs text-[#5C6660]">
                    {formatDateTimeLocalized(notice.burialTime, language)}
                  </p>
                ) : null}
              </div>
            </div>

            {notice.cemeteryCoords ? (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openExternalDirections(notice.cemeteryCoords!, 'google')
                  }
                  className="col-span-2 flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#E8F0EC] px-3 text-xs font-bold text-[#1B4332]"
                >
                  <Navigation className="h-4 w-4" />
                  <span>{t('noticeDetail.cemeteryDirections')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openExternalDirections(notice.cemeteryCoords!, 'waze')
                  }
                  className="flex min-h-[46px] items-center justify-center rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] text-xs font-bold text-[#5C6660]"
                >
                  {t('common.waze')}
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Notes & Dua */}
        {notice.notes ? (
          <section className="rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
            <p className="mb-1.5 text-xs font-bold text-[#5C6660]">
              {t('noticeDetail.notesTitle')}
            </p>
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#1E2421]">
              {notice.notes}
            </p>
          </section>
        ) : null}

        {/* Actions: Share, Confirm, Claim, Report */}
        <section className="space-y-2.5 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C5A869] text-sm font-extrabold text-[#141414]"
          >
            <Share2 className="h-4 w-4" />
            <span>{t('noticeDetail.shareCardBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleConfirm()}
            className={`flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border text-sm font-bold ${
              notice.confirmedByCurrentUser
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#1B4332] bg-white text-[#1B4332]'
            }`}
          >
            <CheckCheck className="h-4 w-4" />
            <span>
              {notice.confirmedByCurrentUser
                ? t('noticeDetail.confirmedNoticeBtn', {
                    count: notice.confirmationsCount,
                  })
                : t('noticeDetail.confirmNoticeBtn', {
                    count: notice.confirmationsCount,
                  })}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                setGuestOpen(true);
                return;
              }
              setClaimOpen(true);
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#E8F0EC] text-sm font-bold text-[#1B4332]"
          >
            <Users className="h-4 w-4" />
            <span>
              {notice.claimedByCurrentUser
                ? t('noticeDetail.claimedNoticeBtn', { count: notice.claimsCount })
                : t('noticeDetail.claimNoticeBtn', { count: notice.claimsCount })}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                setGuestOpen(true);
                return;
              }
              setReportOpen(true);
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#ECC5C5] bg-[#FBEAEA] text-sm font-bold text-[#A63A3A]"
          >
            <Flag className="h-4 w-4" />
            <span>{t('noticeDetail.reportFakeBtn')}</span>
          </button>

          <p className="pt-1 text-center text-xs text-[#858F89]">
            {t('noticeDetail.publishedBy', { name: notice.createdByDisplayName })}
          </p>
        </section>
      </div>

      {/* Claim Modal */}
      {claimOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141414]/45 sm:items-center sm:p-4"
          onClick={() => setClaimOpen(false)}
        >
          <div
            className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#1E2421]">
              {t('noticeDetail.claimModalTitle')}
            </h3>
            <input
              type="text"
              value={claimRel}
              onChange={(e) => setClaimRel(e.target.value)}
              placeholder={t('noticeDetail.claimRelationshipPlaceholder')}
              className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm"
            />
            <textarea
              rows={3}
              value={claimNote}
              onChange={(e) => setClaimNote(e.target.value)}
              placeholder={t('noticeDetail.claimNotePlaceholder')}
              className="w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] p-3 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setClaimOpen(false)}
                className="min-h-[46px] rounded-xl px-4 text-sm font-semibold text-[#5C6660]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={!claimRel.trim()}
                onClick={() => void handleClaimSubmit()}
                className="min-h-[46px] flex-1 rounded-xl bg-[#1B4332] text-sm font-bold text-white disabled:opacity-50"
              >
                {t('noticeDetail.claimSubmitBtn')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Report Modal */}
      {reportOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#141414]/45 sm:items-center sm:p-4"
          onClick={() => setReportOpen(false)}
        >
          <div
            className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#1E2421]">
              {t('noticeDetail.reportModalTitle')}
            </h3>
            <p className="text-xs text-[#5C6660]">{t('noticeDetail.reportModalHint')}</p>
            <div className="flex flex-wrap gap-1.5">
              {REPORT_REASON_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReportReason(opt.id)}
                  className={`min-h-[38px] rounded-full border px-3 text-xs font-bold ${
                    reportReason === opt.id
                      ? 'border-[#C5A869] bg-[#141414] text-white'
                      : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                  }`}
                >
                  {language === 'ar' ? opt.ar : opt.en}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder={t('noticeDetail.reportDetailsPlaceholder')}
              className="w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] p-3 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="min-h-[46px] rounded-xl px-4 text-sm font-semibold text-[#5C6660]"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleReportSubmit()}
                className="min-h-[46px] flex-1 rounded-xl bg-[#A63A3A] text-sm font-bold text-white"
              >
                {t('noticeDetail.reportSubmitBtn')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <GuestGateModal
        open={guestOpen}
        onClose={() => setGuestOpen(false)}
        message={t('auth.guestGateActionBody')}
      />
    </main>
  );
}
