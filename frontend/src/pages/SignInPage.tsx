import { Globe, Mail, Map, Moon } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';

export function SignInPage() {
  const { t } = useTranslation();
  const { language, toggleLanguage } = useLocale();
  const { loginWithEmail, loginWithGoogleToken, continueAsGuest } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError(t('auth.invalidEmail'));
      return;
    }
    if (password.length < 6) {
      setError(t('auth.weakPassword'));
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      showToast(t('auth.signedInSuccess'), 'success');
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_CREDENTIALS') {
        setError(t('auth.invalidCreds'));
      } else {
        setError(t('auth.invalidCreds'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setError(null);
    try {
      await loginWithGoogleToken(idToken);
      showToast(t('auth.signedInSuccess'), 'success');
      navigate('/', { replace: true });
    } catch {
      setError(t('auth.googleSetupHint'));
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8">
      <div className="mb-4 flex justify-end">
        <button
          type="button"
          onClick={toggleLanguage}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E4E1D8] bg-white px-4 text-xs font-bold text-[#1B4332]"
        >
          <Globe className="h-4 w-4" />
          <span>{language === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-[#C5A869] bg-[#1B4332] text-[#C5A869] shadow-md">
          <Moon className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#1B4332]">
          {t('auth.welcomeTitle')}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#5C6660]">
          {t('auth.welcomeSubtitle')}
        </p>
      </div>

      <div className="rounded-3xl border border-[#ECEAE2] bg-white p-6 shadow-sm">
        {error ? (
          <div className="mb-4 rounded-xl border border-[#ECC5C5] bg-[#FBEAEA] px-3.5 py-2.5 text-xs font-semibold text-[#A63A3A]">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#1E2421]">
              {t('auth.emailLabel')}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm text-[#1E2421] focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#1E2421]">
              {t('auth.passwordLabel')}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('auth.passwordPlaceholder')}
              className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm text-[#1E2421] focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 text-sm font-bold text-white transition active:scale-[0.99] disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            <span>{loading ? t('common.loading') : t('auth.signInBtn')}</span>
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#ECEAE2]" />
          <span className="text-xs text-[#858F89]">
            {language === 'ar' ? 'أو' : 'OR'}
          </span>
          <div className="h-px flex-1 bg-[#ECEAE2]" />
        </div>

        <div className="space-y-2.5">
          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onUnavailableClick={() => setError(t('auth.googleSetupHint'))}
          />

          <button
            type="button"
            onClick={() => {
              continueAsGuest();
              navigate('/', { replace: true });
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#E8F0EC] px-4 text-sm font-bold text-[#1B4332]"
          >
            <Map className="h-4 w-4" />
            <span>{t('auth.continueAsGuest')}</span>
          </button>
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-[#5C6660]">
        {t('auth.noAccountPrompt')}{' '}
        <Link to="/register" className="font-bold text-[#1B4332] underline">
          {t('auth.createAccountLink')}
        </Link>
      </p>
    </main>
  );
}
