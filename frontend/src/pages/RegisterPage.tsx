import { ArrowLeft, ArrowRight, UserPlus } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '@/components/GoogleSignInButton';
import { useAuth } from '@/context/AuthContext';
import { useLocale } from '@/context/LocaleContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';

export function RegisterPage() {
  const { t } = useTranslation();
  const { isRTL } = useLocale();
  const { registerWithEmail, loginWithGoogleToken } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError(t('auth.nameRequired'));
      return;
    }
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
      await registerWithEmail(displayName, email, password);
      showToast(t('auth.registeredSuccess'), 'success');
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'EMAIL_ALREADY_EXISTS') {
        setError(t('auth.emailTaken'));
      } else {
        setError(t('auth.invalidEmail'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8">
      <div className="mb-5 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ECEAE2] bg-white text-[#1E2421]"
          aria-label={t('common.back')}
        >
          <BackIcon className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-[#1E2421]">
          {t('auth.registerBtn')}
        </h1>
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
              {t('auth.nameLabel')}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t('auth.namePlaceholder')}
              className="min-h-[48px] w-full rounded-xl border border-[#E4E1D8] bg-[#F7F6F2] px-3.5 text-sm text-[#1E2421] focus:border-[#1B4332] focus:outline-none"
            />
          </div>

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
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 text-sm font-bold text-white disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            <span>{loading ? t('common.loading') : t('auth.registerBtn')}</span>
          </button>
        </form>

        <div className="mt-4">
          <GoogleSignInButton
            onCredential={async (token) => {
              try {
                await loginWithGoogleToken(token);
                showToast(t('auth.signedInSuccess'), 'success');
                navigate('/', { replace: true });
              } catch {
                setError(t('auth.googleSetupHint'));
              }
            }}
            onUnavailableClick={() => setError(t('auth.googleSetupHint'))}
          />
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-[#5C6660]">
        {t('auth.hasAccountPrompt')}{' '}
        <Link to="/sign-in" className="font-bold text-[#1B4332] underline">
          {t('auth.signInLink')}
        </Link>
      </p>
    </main>
  );
}
