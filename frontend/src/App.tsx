import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { BottomNav } from '@/components/BottomNav';
import { ToastBanner } from '@/components/ToastBanner';
import { AppDataProvider } from '@/context/AppDataContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LocaleProvider } from '@/context/LocaleContext';
import { PwaInstallProvider } from '@/context/PwaInstallContext';
import { ToastProvider } from '@/context/ToastContext';
import { CreateNoticePage } from '@/pages/CreateNoticePage';
import { HomePage } from '@/pages/HomePage';
import { JanazaGuidePage } from '@/pages/JanazaGuidePage';
import { LegalPage } from '@/pages/LegalPage';
import { MyNoticesPage } from '@/pages/MyNoticesPage';
import { NoticeDetailPage } from '@/pages/NoticeDetailPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { SearchPage } from '@/pages/SearchPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SignInPage } from '@/pages/SignInPage';

function TabsShell() {
  return (
    <>
      <Outlet />
      <BottomNav />
    </>
  );
}

function AppRoutes() {
  const { isAuthReady } = useAuth();

  if (!isAuthReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1B4332]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#C5A869] border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route element={<TabsShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/create" element={<CreateNoticePage />} />
          <Route path="/my-notices" element={<MyNoticesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/notice/:id" element={<NoticeDetailPage />} />
        <Route path="/janaza-guide" element={<JanazaGuidePage />} />
        <Route path="/legal/:type" element={<LegalPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastBanner />
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <LocaleProvider>
        <PwaInstallProvider>
          <ToastProvider>
            <AuthProvider>
              <AppDataProvider>
                <AppRoutes />
              </AppDataProvider>
            </AuthProvider>
          </ToastProvider>
        </PwaInstallProvider>
      </LocaleProvider>
    </BrowserRouter>
  );
}

export default App;
