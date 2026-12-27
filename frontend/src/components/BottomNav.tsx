import { FileText, Map, Plus, Search, Settings } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, useLocation } from 'react-router-dom';

export function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();

  const items = [
    { to: '/', label: t('tabs.home'), icon: Map, isFab: false },
    { to: '/search', label: t('tabs.search'), icon: Search, isFab: false },
    { to: '/create', label: t('tabs.create'), icon: Plus, isFab: true },
    { to: '/my-notices', label: t('tabs.myNotices'), icon: FileText, isFab: false },
    { to: '/settings', label: t('tabs.settings'), icon: Settings, isFab: false },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-[#ECEAE2] bg-white/95 shadow-[0_-6px_24px_rgba(20,20,20,0.08)] backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-xl items-end justify-around px-2 pt-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);

          if (item.isFab) {
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="flex flex-1 flex-col items-center justify-end"
                aria-label={item.label}
              >
                <span
                  className={`-mt-7 flex h-[60px] w-[60px] items-center justify-center rounded-full border-[2.5px] border-[#C5A869] shadow-lg transition active:scale-95 ${
                    active ? 'bg-[#141414]' : 'bg-[#1B4332]'
                  }`}
                >
                  <Icon className="h-7 w-7 text-white" strokeWidth={2.5} />
                </span>
                <span
                  className={`mt-1 text-[11px] font-bold ${
                    active ? 'text-[#141414]' : 'text-[#1B4332]'
                  }`}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 transition ${
                active ? 'text-[#1B4332]' : 'text-[#5C6660]'
              }`}
            >
              <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 1.9} />
              <span className={`text-[11px] ${active ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
