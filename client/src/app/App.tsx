import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider, useStore } from '../context/StoreContext';
import { AuthProvider } from '../context/AuthContext';
import { CustomerAuthProvider } from '../context/CustomerAuthContext';
import { SmoothScrollProvider } from '../components/SmoothScrollProvider';
import { StorefrontHeader } from '../components/storefront/StorefrontHeader';
import { HeroSection } from '../components/storefront/HeroSection';
import { VideoShowcaseSection } from '../components/storefront/VideoShowcaseSection';
import { BrandsSection } from '../components/storefront/BrandsSection';
import { CatalogSection } from '../components/storefront/CatalogSection';
import { JournalSection } from '../components/storefront/JournalSection';
import { FooterSection } from '../components/storefront/FooterSection';
import { FloatingContact } from '../components/storefront/FloatingContact';
import { SearchOverlay } from '../components/storefront/SearchOverlay';
import { CartDrawer } from '../components/storefront/CartDrawer';
import {
  ArticleModal,
  BookingModal,
  PolicyModal,
  ProductDetailModal,
} from '../components/storefront/StorefrontModals';
import { AdminRouteGuard } from '../components/guards/AdminRouteGuard';
import { AdminLoginPage } from '../pages/auth/AdminLoginPage';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminProducts } from '../components/admin/AdminProducts';
import { AdminBrands } from '../components/admin/AdminBrands';
import { AdminHeroVideo } from '../components/admin/AdminHeroVideo';
import { AdminArticles } from '../components/admin/AdminArticles';
import { AdminOrders } from '../components/admin/AdminOrders';
import { AdminCustomers } from '../components/admin/AdminCustomers';
import { AdminSettings } from '../components/admin/AdminSettings';
import { AdminSuppliers } from '../components/admin/AdminSuppliers';
import { AdminImports } from '../components/admin/AdminImports';
import { ArticleDetailPage } from '../pages/public/ArticleDetailPage';
import { ProductDetailPage } from '../pages/public/ProductDetailPage';
import { NewsPage } from '../pages/public/NewsPage';
import { CustomerModals } from '../components/storefront/CustomerModals';

function StorefrontView() {
  const { isAnyModalOpen, refreshStorefront } = useStore();

  React.useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  return (
    <SmoothScrollProvider paused={isAnyModalOpen}>
      <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#1A1A18]">
        <StorefrontHeader />
        <main className="flex-1">
          <HeroSection />
          <VideoShowcaseSection />
          <BrandsSection />
          <CatalogSection />
          <JournalSection />
        </main>
        <FooterSection />
        <FloatingContact />

        {/* Storefront Drawers & Modals */}
        <SearchOverlay />
        <CartDrawer />
        <ProductDetailModal />
        <ArticleModal />
        <BookingModal />
        <PolicyModal />
        <CustomerModals />
      </div>
    </SmoothScrollProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CustomerAuthProvider>
          <StoreProvider>
            <Routes>
              {/* Public Storefront */}
              <Route path="/" element={<StorefrontView />} />
              <Route path="/san-pham/:slug" element={<ProductDetailPage />} />
              <Route path="/tin-tuc" element={<NewsPage />} />
              <Route path="/tin-tuc/:slug" element={<ArticleDetailPage />} />

            {/* Admin Login */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Routes */}
            <Route
              path="/admin"
              element={
                <AdminRouteGuard>
                  <AdminDashboard />
                </AdminRouteGuard>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminOverview />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="suppliers" element={<AdminSuppliers />} />
              <Route path="imports" element={<AdminImports />} />
              <Route path="brands" element={<AdminBrands />} />
              <Route path="hero-video" element={<AdminHeroVideo />} />
              <Route path="articles" element={<AdminArticles />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="*" element={<Navigate to="dashboard" replace />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </StoreProvider>
        </CustomerAuthProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
