import { CheckCircle2, MapPin, X } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { EGYPT_CITIES } from '@/constants/cities';
import { useLocale } from '@/context/LocaleContext';

interface CityPickerModalProps {
  open: boolean;
  selectedCityId: string;
  includeAllOption?: boolean;
  onSelect: (cityId: string) => void;
  onClose: () => void;
}

export function CityPickerModal({
  open,
  selectedCityId,
  includeAllOption = false,
  onSelect,
  onClose,
}: CityPickerModalProps) {
  const { t } = useTranslation();
  const { language } = useLocale();

  if (!open) return null;

  const items = [
    ...(includeAllOption ? [{ id: 'all', label: t('search.allCities') }] : []),
    ...EGYPT_CITIES.map((c) => ({
      id: c.id,
      label: language === 'ar' ? c.nameAr : c.nameEn,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141414]/45 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl bg-white pb-6 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#E4E1D8]" />
        <div className="flex items-center justify-between border-b border-[#ECEAE2] px-5 py-3">
          <h2 className="text-lg font-bold text-[#1E2421]">
            {t('home.citySelect')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#5C6660] hover:bg-[#F7F6F2]"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] divide-y divide-[#ECEAE2] overflow-y-auto px-2 py-1">
          {items.map((item) => {
            const selected = item.id === selectedCityId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onClose();
                }}
                className={`flex min-h-[52px] w-full items-center justify-between rounded-xl px-4 text-start transition ${
                  selected
                    ? 'bg-[#E8F0EC] font-bold text-[#1B4332]'
                    : 'text-[#1E2421] hover:bg-[#F7F6F2]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <MapPin
                    className={`h-4 w-4 ${selected ? 'text-[#1B4332]' : 'text-[#5C6660]'}`}
                  />
                  <span>{item.label}</span>
                </span>
                {selected ? <CheckCircle2 className="h-5 w-5 text-[#1B4332]" /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
