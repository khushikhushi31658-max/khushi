import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Navbar } from './components/Navbar.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AiAssistantPage } from './pages/AiAssistantPage.tsx';
import { CataloguePage } from './pages/CataloguePage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { OrdersPage } from './pages/OrdersPage.tsx';
import { HelpCenterPage } from './pages/HelpCenterPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { ActiveOrderBar } from './components/ActiveOrderBar.tsx';

const Dish2CartShell: React.FC = () => {
  const { role, page, navigate, toastMessage, resetDemoData } = useApp();

  const renderPage = () => {
    if (role === 'admin') return <AdminPage />;

    switch (page) {
      case 'home':
        return <HomePage />;
      case 'ai-assistant':
        return <AiAssistantPage />;
      case 'catalogue':
        return <CataloguePage />;
      case 'product-detail':
        return <ProductDetailPage />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'auth':
        return <AuthPage />;
      case 'profile':
        return <ProfilePage />;
      case 'orders':
        return <OrdersPage />;
      case 'help':
        return <HelpCenterPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#17211B]">
      <Navbar />

      <main className="flex-1">{renderPage()}</main>

      <footer className="border-t border-[#E3E7DF] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#526158]">
          <div>
            <span className="font-display font-bold text-[#2F6B4F] text-sm">Dish2Cart</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Smart Indian quick-commerce grocery shopping</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigate('ai-assistant')} className="hover:text-[#17211B]">
              AI Dish-to-Cart
            </button>
            <button type="button" onClick={() => navigate('catalogue')} className="hover:text-[#17211B]">
              Catalogue
            </button>
            <button type="button" onClick={() => navigate('orders')} className="hover:text-[#17211B]">
              Order History
            </button>
            <button type="button" onClick={() => navigate('help')} className="hover:text-[#17211B]">
              Help Center
            </button>
            <button type="button" onClick={() => navigate('auth')} className="hover:text-[#17211B]">
              Account
            </button>
            <button type="button" onClick={() => navigate('admin')} className="hover:text-[#17211B]">
              Admin
            </button>
            <button type="button" onClick={resetDemoData} className="hover:text-[#B91C1C]">
              Reset Demo Data
            </button>
          </div>
        </div>
      </footer>

      <ActiveOrderBar />
      <CartDrawer />
      <ProductDetailModal />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 px-4 py-3 rounded-xl bg-[#17211B] text-white text-xs font-semibold shadow-lg max-w-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Dish2CartShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
