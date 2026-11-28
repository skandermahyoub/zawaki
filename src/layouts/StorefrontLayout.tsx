import React, { useEffect } from 'react';
import { Navigate, Outlet, useParams } from 'react-router-dom';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { CartDrawer } from '../components/storefront/CartDrawer';
import { MobileBottomBar } from '../components/storefront/MobileBottomBar';
import { StoreFooter } from '../components/storefront/StoreFooter';
import { StoreHeader } from '../components/storefront/StoreHeader';
import { useApp } from '../contexts/AppContext';
import { Lang } from '../types';

const VALID_LANGS: Lang[] = ['ar', 'en', 'id'];

export const StorefrontLayout: React.FC = () => {
  const { lang: routeLang } = useParams<{ lang: string }>();
  const { lang, setLang } = useApp();

  const isValidLang = Boolean(routeLang && VALID_LANGS.includes(routeLang as Lang));

  useEffect(() => {
    if (isValidLang && routeLang !== lang) {
      setLang(routeLang as Lang);
    }
  }, [isValidLang, routeLang, lang, setLang]);

  if (!isValidLang) {
    return <Navigate to="/ar" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E7] dark:bg-[#1E1612] text-[#29221D] dark:text-[#F6F1E7] pb-14 lg:pb-0">
      <OfflineIndicator />
      <StoreHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <StoreFooter />
      <CartDrawer />
      <MobileBottomBar />
    </div>
  );
};
