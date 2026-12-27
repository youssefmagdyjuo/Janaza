import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  LogIn,
  LogOut,
  MessageSquare,
  Share,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { GuestGateModal } from '@/components/GuestGateModal';
import { EGYPT_CITIES } from '@/constants/cities';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { usePwaInstall } from '@/context/PwaInstallContext';
import { useToast } from '@/context/ToastContext';
import type { NotificationRadiusKm } from '@/types/models';

const RADIUS_OPTIONS: NotificationRadiusKm[] = [2, 5, 10];

export function SettingsPage() {
  const { t } = useTranslation();
  const { language, isRTL, setLanguage } = useLocale();
  const {
    user,
    isAuthenticated,
    notificationPrefs,
    updateNotificationPrefs,
    signOut,
    deleteAccount,
  } = useAuth();
  const { canPromptInstall, isIosSafari, isStandalone, triggerInstall } =
    usePwaInstall();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [guestOpen, setGuestOpen] = useState(false);
  const Chevron = isRTL ? ChevronLeft : ChevronRight;

  const ensureAuth = () => {
    if (!isAuthenticated) {
      setGuestOpen(true);
      return false;
    }
    return true;
  };

  const handleToggleCity = async (cityId: string) => {
    if (!ensureAuth()) return;
    const exists = notificationPrefs.cityIds.includes(cityId);
    const next = exists
      ? notificationPrefs.cityIds.filter((c) => c !== cityId)
      : [...notificationPrefs.cityIds, cityId];
    if (next.length === 0) return;
    await updateNotificationPrefs({ ...notificationPrefs, cityIds: next });
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm(t('settings.deleteAccountConfirm'))) return;
    await deleteAccount();
    showToast(t('auth.accountDeletedSuccess'), 'info');
    navigate('/sign-in', { replace: true });
  };

  return (
    <main className="pb-fab-safe mx-auto min-h-screen max-w-xl space-y-4 px-4 pt-5">
      <h1 className="text-2xl font-bold text-[#1E2421]">{t('settings.title')}</h1>

      {/* 1. Language Switcher */}
      <section className="rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-[#1B4332]">
          {t('settings.languageSection')}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setLanguage('ar')}
            className={`min-h-[46px] rounded-full border text-sm font-bold ${
              language === 'ar'
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#E4E1D8] bg-white text-[#1E2421]'
            }`}
          >
            {t('settings.languageAr')}
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`min-h-[46px] rounded-full border text-sm font-bold ${
              language === 'en'
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#E4E1D8] bg-white text-[#1E2421]'
            }`}
          >
            {t('settings.languageEn')}
          </button>
        </div>
      </section>

      {/* 2. PWA Install Status / Button */}
      <section className="rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        <h2 className="mb-2 text-sm font-bold text-[#1B4332]">
          {t('settings.pwaSection')}
        </h2>
        {isStandalone ? (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0EC] px-3 py-1.5 text-xs font-bold text-[#1B4332]">
            <ShieldCheck className="h-4 w-4" />
            <span>{t('pwa.installedBadge')}</span>
          </p>
        ) : canPromptInstall ? (
          <button
            type="button"
            onClick={() => void triggerInstall()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 text-sm font-bold text-white"
          >
            <Download className="h-4 w-4" />
            <span>{t('pwa.installBtn')}</span>
          </button>
        ) : isIosSafari ? (
          <div className="flex items-start gap-2 rounded-xl bg-[#F4EFE1] p-3 text-xs leading-relaxed text-[#1E2421]">
            <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
            <span>{t('pwa.iosSteps')}</span>
          </div>
        ) : (
          <p className="text-xs leading-relaxed text-[#5C6660]">
            {t('pwa.installSubtitle')}
          </p>
        )}
      </section>

      {/* 3. Notification Preferences */}
      <section className="space-y-3 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-[#1B4332]">
          {t('settings.notificationsSection')}
        </h2>

        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[#1E2421]">
            {t('settings.notificationsToggle')}
          </span>
          <input
            type="checkbox"
            checked={notificationPrefs.enabled}
            onChange={(e) => {
              if (!ensureAuth()) return;
              void updateNotificationPrefs({
                ...notificationPrefs,
                enabled: e.target.checked,
              });
            }}
            className="h-5 w-5 accent-[#1B4332]"
          />
        </label>

        <div>
          <p className="mb-1.5 text-xs font-semibold text-[#5C6660]">
            {t('settings.notificationsRadius')}
          </p>
          <div className="flex flex-wrap gap-2">
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => {
                  if (!ensureAuth()) return;
                  void updateNotificationPrefs({
                    ...notificationPrefs,
                    radiusKm: km,
                  });
                }}
                className={`min-h-[40px] rounded-full border px-4 text-xs font-bold ${
                  notificationPrefs.radiusKm === km
                    ? 'border-[#B89B5E] bg-[#B89B5E] text-white'
                    : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                }`}
              >
                {t('settings.radiusKm', { km })}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold text-[#5C6660]">
            {t('settings.notificationsCities')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {EGYPT_CITIES.map((city) => {
              const sel = notificationPrefs.cityIds.includes(city.id);
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => void handleToggleCity(city.id)}
                  className={`min-h-[38px] rounded-full border px-3.5 text-xs font-bold ${
                    sel
                      ? 'border-[#1B4332] bg-[#1B4332] text-white'
                      : 'border-[#E4E1D8] bg-white text-[#1E2421]'
                  }`}
                >
                  {language === 'ar' ? city.nameAr : city.nameEn}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Educational Guide */}
      <section className="rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        <h2 className="mb-2 text-sm font-bold text-[#1B4332]">
          {t('settings.educationSection')}
        </h2>
        <button
          type="button"
          onClick={() => navigate('/janaza-guide')}
          className="flex min-h-[56px] w-full items-center gap-3 text-start"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[#1E2421]">
              {t('settings.educationRowTitle')}
            </span>
            <span className="block text-xs text-[#5C6660]">
              {t('settings.educationRowSubtitle')}
            </span>
          </span>
          <Chevron className="h-5 w-5 text-[#858F89]" />
        </button>
      </section>

      {/* 5. Support & Legal */}
      <section className="rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        <h2 className="mb-2 text-sm font-bold text-[#1B4332]">
          {t('settings.supportSection')}
        </h2>
        <div className="divide-y divide-[#ECEAE2]">
          {[
            { icon: MessageSquare, label: t('settings.supportFeedback'), to: '/legal/support' },
            { icon: ShieldCheck, label: t('settings.privacyPolicy'), to: '/legal/privacy' },
            { icon: FileText, label: t('settings.termsOfUse'), to: '/legal/terms' },
          ].map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.to}
                type="button"
                onClick={() => navigate(row.to)}
                className="flex min-h-[50px] w-full items-center gap-3 text-start text-sm font-semibold text-[#1E2421]"
              >
                <Icon className="h-5 w-5 text-[#1B4332]" />
                <span className="flex-1">{row.label}</span>
                <Chevron className="h-4 w-4 text-[#858F89]" />
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. Account & Security (Generous bottom clearance above floating + button) */}
      <section className="space-y-3 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        <h2 className="text-sm font-bold text-[#1B4332]">
          {t('settings.accountSection')}
        </h2>

        {isAuthenticated && user ? (
          <>
            <div className="flex items-center gap-3 rounded-2xl bg-[#F7F6F2] p-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1B4332] text-white">
                <User className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#1E2421]">
                  {user.displayName}
                </p>
                <p className="truncate text-xs text-[#5C6660]">{user.email}</p>
                <p className="text-[11px] font-semibold text-[#1B4332]">
                  {user.provider === 'google'
                    ? t('settings.accountProviderGoogle')
                    : t('settings.accountProviderEmail')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                signOut();
                showToast(t('auth.signedOutSuccess'), 'info');
                navigate('/sign-in', { replace: true });
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#1B4332] bg-white text-sm font-bold text-[#1B4332]"
            >
              <LogOut className="h-4 w-4" />
              <span>{t('settings.signOutBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#ECC5C5] bg-[#FBEAEA] text-sm font-bold text-[#A63A3A]"
            >
              <Trash2 className="h-4 w-4" />
              <span>{t('settings.deleteAccountBtn')}</span>
            </button>
          </>
        ) : (
          <>
            <p className="text-xs text-[#5C6660]">{t('settings.guestAccountHint')}</p>
            <button
              type="button"
              onClick={() => navigate('/sign-in')}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] text-sm font-bold text-white"
            >
              <LogIn className="h-4 w-4" />
              <span>{t('common.signIn')}</span>
            </button>
          </>
        )}
      </section>

      <GuestGateModal
        open={guestOpen}
        onClose={() => setGuestOpen(false)}
        message={t('auth.guestGateActionBody')}
      />
    </main>
  );
}
