import { ArrowLeft, ArrowRight } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { JANAZA_EDUCATION } from '@/constants/content';
import { useLocale } from '@/context/LocaleContext';

export function JanazaGuidePage() {
  const { t } = useTranslation();
  const { language, isRTL } = useLocale();
  const navigate = useNavigate();
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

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
        <h1 className="text-xl font-bold text-[#1E2421]">{t('education.title')}</h1>
      </header>

      <div className="space-y-4">
        <section className="rounded-3xl bg-[#1B4332] p-5 text-white shadow-sm">
          <h2 className="text-base font-bold text-[#C5A869]">
            {t('education.virtueTitle')}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed">
            {language === 'ar'
              ? JANAZA_EDUCATION.virtueAr
              : JANAZA_EDUCATION.virtueEn}
          </p>
        </section>

        <section className="rounded-2xl border border-[#DFD2B0] bg-[#F4EFE1] p-4">
          <h3 className="text-sm font-bold text-[#1B4332]">
            {t('education.noteTitle')}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#1E2421]">
            {t('education.noteBody')}
          </p>
        </section>

        <h2 className="pt-1 text-base font-bold text-[#1E2421]">
          {t('education.hadithsTitle')}
        </h2>
        {JANAZA_EDUCATION.hadiths.map((h) => (
          <article
            key={h.id}
            className="rounded-2xl border border-[#ECEAE2] bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium leading-loose text-[#1E2421]">
              {language === 'ar' ? h.textAr : h.textEn}
            </p>
            <p className="mt-2 text-xs font-bold text-[#B89B5E]">
              — {language === 'ar' ? h.sourceAr : h.sourceEn}
            </p>
          </article>
        ))}

        <h2 className="pt-1 text-base font-bold text-[#1E2421]">
          {t('education.howToTitle')}
        </h2>
        {JANAZA_EDUCATION.steps.map((s) => (
          <article
            key={s.number}
            className="space-y-2.5 rounded-2xl border border-[#ECEAE2] bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1B4332] text-sm font-bold text-[#C5A869]">
                {s.number}
              </span>
              <h3 className="text-sm font-bold text-[#1E2421]">
                {language === 'ar' ? s.titleAr : s.titleEn}
              </h3>
            </div>
            <p className="text-sm leading-relaxed text-[#5C6660]">
              {language === 'ar' ? s.bodyAr : s.bodyEn}
            </p>
            {s.duaAr || s.duaEn ? (
              <div className="rounded-xl border border-[#ECEAE2] bg-[#F7F6F2] p-3.5 text-sm font-medium leading-relaxed text-[#1B4332]">
                {language === 'ar' ? s.duaAr : s.duaEn}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </main>
  );
}
