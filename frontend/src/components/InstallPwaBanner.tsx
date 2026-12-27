import { Download, Share, WifiOff, X } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePwaInstall } from '@/context/PwaInstallContext';

export function InstallPwaBanner() {
  const { t } = useTranslation();
  const {
    canPromptInstall,
    isIosSafari,
    isOnline,
    bannerDismissed,
    dismissBanner,
    triggerInstall,
  } = usePwaInstall();

  return (
    <div className="space-y-2">
      {!isOnline ? (
        <div className="flex items-center gap-2 rounded-xl border border-[#E9CF98] bg-[#FDF5E6] px-3.5 py-2.5 text-xs font-semibold text-[#9A6B16] shadow-sm">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{t('common.offlineBanner')}</span>
        </div>
      ) : null}

      {!bannerDismissed && (canPromptInstall || isIosSafari) ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#DFD2B0] bg-[#1B4332] px-4 py-3 text-white shadow-lg">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C5A869] bg-[#234E3D] text-[#C5A869]">
              {canPromptInstall ? (
                <Download className="h-4 w-4" />
              ) : (
                <Share className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug">
                {canPromptInstall ? t('pwa.installTitle') : t('pwa.iosTitle')}
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-white/85">
                {canPromptInstall ? t('pwa.installSubtitle') : t('pwa.iosSteps')}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canPromptInstall ? (
              <button
                type="button"
                onClick={() => void triggerInstall()}
                className="min-h-[40px] rounded-xl bg-[#C5A869] px-3.5 text-xs font-bold text-[#141414] transition active:scale-95"
              >
                {t('pwa.installBtn')}
              </button>
            ) : null}
            <button
              type="button"
              onClick={dismissBanner}
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/80 hover:bg-white/10"
              aria-label={t('common.close')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
