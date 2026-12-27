import { LogIn, User } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

interface GuestGateModalProps {
  open: boolean;
  onClose: () => void;
  message?: string;
}

export function GuestGateModal({ open, onClose, message }: GuestGateModalProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141414]/45 p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
          <User className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-bold text-[#1E2421]">
          {t('auth.guestGateTitle')}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#5C6660]">
          {message ?? t('auth.guestGatePublishBody')}
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('/sign-in');
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 font-semibold text-white"
          >
            <LogIn className="h-4 w-4" />
            <span>{t('common.signIn')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full rounded-xl text-sm font-semibold text-[#5C6660] hover:bg-[#F7F6F2]"
          >
            {t('common.cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
