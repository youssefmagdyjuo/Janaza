import { Building2, Calendar, MapPin, Search, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { CityPickerModal } from '@/components/CityPickerModal';
import { EmptyState } from '@/components/EmptyState';
import { FuneralCard } from '@/components/FuneralCard';
import { MosqueCard } from '@/components/MosqueCard';
import { getCityById } from '@/constants/cities';
import { useAppData } from '@/context/AppDataContext';
import { useLocale } from '@/context/LocaleContext';
import type { SearchDateFilter } from '@/types/models';
import { isSameCalendarDay, isToday, isTomorrow, toDateInputValue } from '@/utils/date';
import { openExternalDirections } from '@/utils/maps';

export function SearchPage() {
  const { t } = useTranslation();
  const { language } = useLocale();
  const { activeNotices, mosques } = useAppData();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [cityId, setCityId] = useState('all');
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState<SearchDateFilter>('all');
  const [customDate, setCustomDate] = useState(toDateInputValue(new Date()));
  const [tab, setTab] = useState<'funerals' | 'mosques'>('funerals');

  const activeCountByMosque = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of activeNotices) {
      map.set(n.mosqueId, (map.get(n.mosqueId) ?? 0) + 1);
    }
    return map;
  }, [activeNotices]);

  const filteredFunerals = useMemo(() => {
    const q = query.trim().toLowerCase();
    const parsedCustom = new Date(`${customDate}T00:00:00`);
    return activeNotices.filter((n) => {
      if (cityId !== 'all' && n.cityId !== cityId) return false;
      if (dateFilter === 'today' && !isToday(n.prayerTime)) return false;
      if (dateFilter === 'tomorrow' && !isTomorrow(n.prayerTime)) return false;
      if (
        dateFilter === 'custom' &&
        !Number.isNaN(parsedCustom.getTime()) &&
        !isSameCalendarDay(new Date(n.prayerTime), parsedCustom)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (n.deceasedName?.toLowerCase().includes(q) ?? false) ||
        n.mosqueNameAr.toLowerCase().includes(q) ||
        n.mosqueNameEn.toLowerCase().includes(q) ||
        n.mosqueAddressAr.toLowerCase().includes(q)
      );
    });
  }, [activeNotices, cityId, dateFilter, customDate, query]);

  const filteredMosques = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mosques.filter((m) => {
      if (cityId !== 'all' && m.cityId !== cityId) return false;
      if (!q) return true;
      return (
        m.nameAr.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.districtAr.toLowerCase().includes(q) ||
        m.addressAr.toLowerCase().includes(q)
      );
    });
  }, [mosques, cityId, query]);

  const cityLabel =
    cityId === 'all'
      ? t('search.allCities')
      : language === 'ar'
        ? getCityById(cityId).nameAr
        : getCityById(cityId).nameEn;

  return (
    <main className="pb-fab-safe mx-auto min-h-screen max-w-xl px-4 pt-5">
      <header className="mb-4">
        <h1 className="text-2xl font-bold text-[#1E2421]">{t('search.title')}</h1>
        <p className="mt-0.5 text-sm text-[#5C6660]">{t('search.subtitle')}</p>
      </header>

      {/* Search Input */}
      <div className="flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E4E1D8] bg-white px-3.5 shadow-sm">
        <Search className="h-4 w-4 text-[#858F89]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('search.placeholder')}
          className="w-full bg-transparent text-sm text-[#1E2421] placeholder:text-[#858F89] focus:outline-none"
        />
        {query ? (
          <button type="button" onClick={() => setQuery('')} className="text-[#858F89]">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Filters Row */}
      <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCityModalOpen(true)}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold ${
            cityId !== 'all'
              ? 'border-[#1B4332] bg-[#1B4332] text-white'
              : 'border-[#E4E1D8] bg-white text-[#1E2421]'
          }`}
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>{cityLabel}</span>
        </button>

        {(
          [
            { id: 'all', label: t('search.dateAll'), cls: 'bg-[#1B4332] text-white border-[#1B4332]' },
            { id: 'today', label: t('search.dateToday'), cls: 'bg-[#141414] text-white border-[#C5A869]' },
            { id: 'tomorrow', label: t('search.dateTomorrow'), cls: 'bg-[#B89B5E] text-white border-[#B89B5E]' },
          ] as const
        ).map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDateFilter(d.id)}
            className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-bold ${
              dateFilter === d.id
                ? d.cls
                : 'border-[#E4E1D8] bg-white text-[#1E2421]'
            }`}
          >
            {d.label}
          </button>
        ))}

        <label
          className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold ${
            dateFilter === 'custom'
              ? 'border-[#1B4332] bg-[#1B4332] text-white'
              : 'border-[#E4E1D8] bg-white text-[#1E2421]'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          <input
            type="date"
            value={customDate}
            onChange={(e) => {
              setCustomDate(e.target.value);
              setDateFilter('custom');
            }}
            className="bg-transparent text-xs font-bold focus:outline-none"
          />
        </label>
      </div>

      {/* Segmented Tabs */}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#EFECE4] p-1">
        <button
          type="button"
          onClick={() => setTab('funerals')}
          className={`min-h-[44px] rounded-lg text-xs font-bold transition ${
            tab === 'funerals'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-[#5C6660]'
          }`}
        >
          {t('search.tabFunerals')} ({filteredFunerals.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('mosques')}
          className={`min-h-[44px] rounded-lg text-xs font-bold transition ${
            tab === 'mosques'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-[#5C6660]'
          }`}
        >
          {t('search.tabMosques')} ({filteredMosques.length})
        </button>
      </div>

      {/* Results */}
      <div className="mt-4 space-y-3">
        {tab === 'funerals' ? (
          filteredFunerals.length === 0 ? (
            <EmptyState icon={Search} title={t('search.emptyFunerals')} />
          ) : (
            filteredFunerals.map((notice) => (
              <FuneralCard
                key={notice.id}
                notice={notice}
                onOpenDetail={() => navigate(`/notice/${notice.id}`)}
              />
            ))
          )
        ) : filteredMosques.length === 0 ? (
          <EmptyState icon={Building2} title={t('search.emptyMosques')} />
        ) : (
          filteredMosques.map((mosque) => (
            <MosqueCard
              key={mosque.id}
              mosque={mosque}
              activeFuneralCount={activeCountByMosque.get(mosque.id) ?? 0}
              onSelect={() => openExternalDirections(mosque.coords, 'google')}
            />
          ))
        )}
      </div>

      <CityPickerModal
        open={cityModalOpen}
        selectedCityId={cityId}
        includeAllOption
        onSelect={setCityId}
        onClose={() => setCityModalOpen(false)}
      />
    </main>
  );
}
