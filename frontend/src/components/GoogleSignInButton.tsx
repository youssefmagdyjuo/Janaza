import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => void;
  onUnavailableClick?: () => void;
}

type GoogleAccountsWindow = Window & {
  google?: {
    accounts?: {
      id?: {
        initialize: (cfg: {
          client_id: string;
          callback: (resp: { credential?: string }) => void;
        }) => void;
        renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
      };
    };
  };
};

/**
 * Web-compatible Google Identity Services OAuth button.
 * Renders the official Google button when VITE_GOOGLE_CLIENT_ID is configured;
 * otherwise displays an accessible fallback button with clear setup guidance.
 */
export function GoogleSignInButton({
  onCredential,
  onUnavailableClick,
}: GoogleSignInButtonProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() ?? '';

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let active = true;

    const initButton = () => {
      const w = window as GoogleAccountsWindow;
      if (!active || !containerRef.current || !w.google?.accounts?.id) return;
      containerRef.current.innerHTML = '';
      w.google.accounts.id.initialize({
        client_id: clientId,
        callback: (resp) => {
          if (resp.credential) onCredentialRef.current(resp.credential);
        },
      });
      w.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 320,
      });
    };

    const w = window as GoogleAccountsWindow;
    if (w.google?.accounts?.id) {
      initButton();
      return () => {
        active = false;
      };
    }

    let script = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', initButton);
    return () => {
      active = false;
      script?.removeEventListener('load', initButton);
    };
  }, [clientId]);

  if (clientId) {
    return <div ref={containerRef} className="flex min-h-[48px] justify-center" />;
  }

  return (
    <button
      type="button"
      onClick={onUnavailableClick}
      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#1B4332] bg-white px-4 text-sm font-semibold text-[#1B4332] transition hover:bg-[#F7F6F2]"
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.69 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.04-.15-1.93Z"
        />
      </svg>
      <span>{t('auth.googleSignInBtn')}</span>
    </button>
  );
}
