import { Archive, FileText, PlusCircle } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { FuneralCard } from '@/components/FuneralCard';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isNoticeExpired } from '@/utils/expiry';

export function MyNoticesPage() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const { myNotices, deleteNotice } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'published' | 'deleted'>('published');

  const publishedNotices = useMemo(
    () => myNotices.filter((n) => n.status === 'published' && !isNoticeExpired(n)),
    [myNotices]
  );

  const deletedOrArchived = useMemo(
    () => myNotices.filter((n) => n.status === 'deleted' || isNoticeExpired(n)),
    [myNotices]
  );

  if (!isAuthenticated) {
    return (
      <main className="pb-fab-safe mx-auto flex min-h-screen max-w-xl items-center justify-center px-4">
        <EmptyState
          icon={FileText}
          title={t('myNotices.guestTitle')}
          body={t('myNotices.guestBody')}
          ctaLabel={t('common.signIn')}
          onCta={() => navigate('/sign-in')}
        />
      </main>
    );
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm(t('myNotices.deleteConfirm'))) return;
    const ok = await deleteNotice(id);
    if (ok) showToast(t('myNotices.deleteSuccess'), 'info');
  };

  const list = tab === 'published' ? publishedNotices : deletedOrArchived;

  return (
    <main className="pb-fab-safe mx-auto min-h-screen max-w-xl px-4 pt-5">
      <h1 className="text-2xl font-bold text-[#1E2421]">{t('myNotices.title')}</h1>

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#EFECE4] p-1">
        <button
          type="button"
          onClick={() => setTab('published')}
          className={`min-h-[44px] rounded-lg text-xs font-bold transition ${
            tab === 'published'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-[#5C6660]'
          }`}
        >
          {t('myNotices.tabPublished')} ({publishedNotices.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('deleted')}
          className={`min-h-[44px] rounded-lg text-xs font-bold transition ${
            tab === 'deleted'
              ? 'bg-white text-[#1B4332] shadow-sm'
              : 'text-[#5C6660]'
          }`}
        >
          {t('myNotices.tabDeleted')} ({deletedOrArchived.length})
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {list.length === 0 ? (
          tab === 'published' ? (
            <EmptyState
              icon={PlusCircle}
              title={t('myNotices.emptyPublishedTitle')}
              body={t('myNotices.emptyPublishedBody')}
              ctaLabel={t('myNotices.publishCta')}
              onCta={() => navigate('/create')}
            />
          ) : (
            <EmptyState
              icon={Archive}
              title={t('myNotices.emptyDeletedTitle')}
              body={t('myNotices.emptyDeletedBody')}
            />
          )
        ) : (
          list.map((notice) => (
            <FuneralCard
              key={notice.id}
              notice={notice}
              showStatusBadges
              onOpenDetail={() => navigate(`/notice/${notice.id}`)}
              onDelete={
                tab === 'published' ? () => void handleDelete(notice.id) : undefined
              }
            />
          ))
        )}
      </div>
    </main>
  );
}
