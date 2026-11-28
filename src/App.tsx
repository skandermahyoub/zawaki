/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './contexts/AppContext';
import { StoreDataProvider } from './contexts/StoreDataContext';
import { StorefrontLayout } from './layouts/StorefrontLayout';
import { AdminPage } from './pages/admin/AdminPage';
import { AboutPage } from './pages/storefront/AboutPage';
import { AccountPage } from './pages/storefront/AccountPage';
import { B2BPortalPage } from './pages/storefront/B2BPortalPage';
import { BatchVerifyPage } from './pages/storefront/BatchVerifyPage';
import { CheckoutPage } from './pages/storefront/CheckoutPage';
import { CollectionsPage } from './pages/storefront/CollectionsPage';
import {
  CmsLegalPage,
  ContactPage,
  GiftConciergePage,
  ScentFinderPage,
} from './pages/storefront/ContactAndToolsPage';
import { HomePage } from './pages/storefront/HomePage';
import { JournalPage } from './pages/storefront/JournalPage';
import { ProductDetailPage } from './pages/storefront/ProductDetailPage';
import { ShopPage } from './pages/storefront/ShopPage';

const ToastBanner: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;

  const toneStyle =
    toast.tone === 'error'
      ? 'bg-red-900 text-white border-red-400/40'
      : toast.tone === 'success'
        ? 'bg-[#351A0C] text-[#EBD6A4] border-[#EBD6A4]/35'
        : 'bg-[#29221D] text-[#F6F1E7] border-[#EBD6A4]/25';

  return (
    <div className="fixed bottom-16 lg:bottom-5 end-5 z-[60] max-w-sm pointer-events-none">
      <div className={`px-4 py-3 text-xs font-medium border shadow-xl ${toneStyle}`}>
        {toast.message}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <StoreDataProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Navigate to="/ar" replace />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/*" element={<AdminPage />} />

              <Route path="/:lang" element={<StorefrontLayout />}>
                <Route index element={<HomePage />} />
                <Route path="shop" element={<ShopPage />} />
                <Route path="products/:slug" element={<ProductDetailPage />} />
                <Route path="collections" element={<CollectionsPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="journal" element={<JournalPage />} />
                <Route path="journal/:slug" element={<JournalPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="account" element={<AccountPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="scent-finder" element={<ScentFinderPage />} />
                <Route path="gift-concierge" element={<GiftConciergePage />} />
                <Route path="verify" element={<BatchVerifyPage />} />
                <Route path="verify/:batchNumber" element={<BatchVerifyPage />} />
                <Route path="b2b" element={<B2BPortalPage />} />
                <Route path="page/:pageSlug" element={<CmsLegalPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/ar" replace />} />
            </Routes>
            <ToastBanner />
          </BrowserRouter>
        </StoreDataProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}
