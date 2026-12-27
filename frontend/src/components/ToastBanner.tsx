import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import React from 'react';
import { useToast } from '@/context/ToastContext';

export function ToastBanner() {
  const { toast, hideToast } = useToast();
  if (!toast) return null;

  const bg =
    toast.variant === 'success'
      ? 'bg-[#1B4332]'
      : toast.variant === 'error'
        ? 'bg-[#A63A3A]'
        : 'bg-[#141414]';

  const Icon =
    toast.variant === 'success'
      ? CheckCircle2
      : toast.variant === 'error'
        ? AlertCircle
        : Info;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <button
        type="button"
        onClick={hideToast}
        className={`pointer-events-auto flex w-full max-w-md items-center gap-2.5 rounded-xl px-4 py-3 text-start text-sm font-semibold text-white shadow-xl ${bg}`}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <span className="flex-1 leading-snug">{toast.text}</span>
      </button>
    </div>
  );
}
