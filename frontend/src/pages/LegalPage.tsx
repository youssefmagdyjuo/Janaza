import { ArrowLeft, ArrowRight, Send } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { useLocale } from '@/context/LocaleContext';
import { useToast } from '@/context/ToastContext';

export function LegalPage() {
  const { type } = useParams<{ type: string }>();
  const { t } = useTranslation();
  const { isRTL } = useLocale();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [message, setMessage] = useState('');
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const mode =
    type === 'privacy' || type === 'terms' || type === 'support'
      ? type
      : 'privacy';

  const title =
    mode === 'privacy'
      ? t('legal.privacyTitle')
      : mode === 'terms'
        ? t('legal.termsTitle')
        : t('legal.supportTitle');

  const paragraphs =
    mode === 'privacy'
      ? (t('legal.privacyBody', { returnObjects: true }) as string[])
      : mode === 'terms'
        ? (t('legal.termsBody', { returnObjects: true }) as string[])
        : [];

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 pt-4 pb-10">
      <header className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ECEAE2] bg-white text-[#1E2421]"
          aria-label={t('common.back')}
        >
          <BackIcon className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-[#1E2421]">{title}</h1>
      </header>

      <section className="space-y-4 rounded-3xl border border-[#ECEAE2] bg-white p-5 shadow-sm">
        {mode === 'support' ? (
          <>
            <div>
              <p className="text-xs font-semibold text-[#5C6660]">
                {t('legal.supportEmailLabel')}
              </p>
              <p className="text-base font-bold text-[#1B4332]">
                support@janaza.app
              </p>
            </div>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('legal.supportFeedbackPlaceholder')}
              className="w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] p-3.5 text-sm"
            />
            <button
              type="button"
              disabled={!message.trim()}
              onClick={() => {
                setMessage('');
                showToast(t('legal.supportSentToast'), 'success');
                navigate(-1);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] text-sm font-bold text-white disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{t('legal.supportSubmitBtn')}</span>
            </button>
          </>
        ) : (
          paragraphs.map((p, idx) => (
            <p key={idx} className="text-sm leading-relaxed text-[#1E2421]">
              {p}
            </p>
          ))
        )}
      </section>
    </main>
  );
}
