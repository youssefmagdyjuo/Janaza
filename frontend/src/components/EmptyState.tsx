import type { LucideIcon } from 'lucide-react';
import React from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body?: string;
  ctaLabel?: string;
  onCta?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  ctaLabel,
  onCta,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F0EC] text-[#1B4332]">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-bold text-[#1E2421]">{title}</h3>
      {body ? (
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#5C6660]">
          {body}
        </p>
      ) : null}
      {ctaLabel && onCta ? (
        <button
          type="button"
          onClick={onCta}
          className="mt-5 min-h-[48px] rounded-xl bg-[#1B4332] px-6 text-sm font-semibold text-white transition active:scale-95"
        >
          {ctaLabel}
        </button>
      ) : null}
    </div>
  );
}
