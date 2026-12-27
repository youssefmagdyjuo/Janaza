import { CheckCircle2, X } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Coordinates } from '@/types/models';
import { MapCanvas } from './MapCanvas';

interface MapLocationPickerModalProps {
  open: boolean;
  initialCoords: Coordinates;
  title?: string;
  onConfirm: (coords: Coordinates) => void;
  onClose: () => void;
}

export function MapLocationPickerModal({
  open,
  initialCoords,
  title,
  onConfirm,
  onClose,
}: MapLocationPickerModalProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Coordinates | null>(null);
  const coords = draft ?? initialCoords;

  if (!open) return null;

  const handleClose = () => {
    setDraft(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F7F6F2]">
      <header className="flex items-center justify-between border-b border-[#E4E1D8] bg-white px-4 py-3">
        <h2 className="text-base font-bold text-[#1E2421]">
          {title ?? t('create.mapPickerTitle')}
        </h2>
        <button
          type="button"
          onClick={handleClose}
          className="flex h-12 w-12 items-center justify-center rounded-full text-[#5C6660] hover:bg-[#F7F6F2]"
          aria-label={t('common.close')}
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="relative flex-1">
        <MapCanvas
          center={coords}
          zoom={14}
          pickerMode
          pickedCoords={coords}
          onPickCoords={setDraft}
        />
        <div className="pointer-events-none absolute top-3 left-1/2 z-[450] -translate-x-1/2 rounded-full bg-[#141414]/85 px-4 py-1.5 text-xs font-semibold text-white">
          {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
        </div>
      </div>

      <footer className="safe-bottom border-t border-[#E4E1D8] bg-white p-4">
        <p className="mb-3 text-xs text-[#5C6660]">{t('create.mapPickerTitle')}</p>
        <button
          type="button"
          onClick={() => {
            onConfirm(coords);
            setDraft(null);
            onClose();
          }}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 font-semibold text-white transition active:scale-[0.99]"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>{t('create.mapPickerConfirm')}</span>
        </button>
      </footer>
    </div>
  );
}
