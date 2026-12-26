import React, { useState } from 'react';
import {
  AlertTriangle,
  MapPin,
  Menu,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import type { PageId } from '../types.ts';

const CUSTOMER_LINKS: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'ai-assistant', label: 'Dish2Cart AI' },
  { id: 'catalogue', label: 'Catalogue' },
  { id: 'orders', label: 'Orders' },
  { id: 'help', label: 'Help' },
  { id: 'profile', label: 'Profile' },
];

export const Navbar: React.FC = () => {
  const {
    role,
    setRole,
    darkStores,
    activeStoreId,
    activeStore,
    setActiveStoreId,
    page,
    navigate,
    cartTotals,
    setCartDrawerOpen,
    user,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleCustomerNav = (id: PageId) => {
    setMobileOpen(false);
    setRole('customer');
    navigate(id);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E3E7DF]">
        {/* Primary Consumer Top Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand wordmark + Hyperlocal Store Selector */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => handleCustomerNav('home')}
              className="font-display text-xl font-extrabold tracking-tight text-[#2F6B4F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2F6B4F] rounded"
            >
              Dish2Cart
            </button>

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] min-w-0">
              <MapPin
                className={`w-4 h-4 shrink-0 ${activeStore.inZone ? 'text-[#2F6B4F]' : 'text-[#B45309]'}`}
                aria-hidden="true"
              />
              <label htmlFor="dark-store-selector" className="sr-only">
                Select Delivery Location
              </label>
              <select
                id="dark-store-selector"
                value={activeStoreId}
                onChange={(e) => setActiveStoreId(e.target.value)}
                className="text-xs font-semibold text-[#17211B] bg-transparent focus:outline-none max-w-[230px] truncate cursor-pointer"
              >
                {darkStores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.statusLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Zone 2: Consumer Navigation */}
          <nav className="hidden lg:flex items-center gap-1.5" aria-label="Consumer navigation">
            {CUSTOMER_LINKS.map((link) => {
              const active = role === 'customer' && page === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleCustomerNav(link.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#2F6B4F] ${
                    active
                      ? 'bg-[#2F6B4F] text-white'
                      : link.id === 'ai-assistant'
                        ? 'bg-[#FFFBEB] text-[#9A5520] border border-[#FDE68A] hover:bg-[#FEF3C7]'
                        : 'text-[#526158] hover:bg-[#F7F8F5] hover:text-[#17211B]'
                  }`}
                >
                  {link.id === 'ai-assistant' && <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{link.label}</span>
                </button>
              );
            })}
            {!user && (
              <button
                type="button"
                onClick={() => handleCustomerNav('auth')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  role === 'customer' && page === 'auth'
                    ? 'bg-[#2F6B4F] text-white'
                    : 'text-[#526158] hover:bg-[#F7F8F5] hover:text-[#17211B]'
                }`}
              >
                Sign In
              </button>
            )}
          </nav>

          {/* Zone 3: Cart Drawer Trigger + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`Open shopping cart with ${cartTotals.itemCount} items`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F6B4F]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cart</span>
              <span
                data-testid="navbar-cart-count"
                className="tabular-nums bg-[#F2A900] text-[#17211B] px-1.5 py-0.5 rounded-md text-xs font-bold leading-none"
              >
                {cartTotals.itemCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-lg text-[#17211B] hover:bg-[#F0F3EE] transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Store Bar */}
        <div className="sm:hidden bg-[#F7F8F5] border-t border-[#E3E7DF] px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <MapPin
              className={`w-4 h-4 shrink-0 ${activeStore.inZone ? 'text-[#2F6B4F]' : 'text-[#B45309]'}`}
              aria-hidden="true"
            />
            <select
              aria-label="Select Delivery Location Mobile"
              value={activeStoreId}
              onChange={(e) => setActiveStoreId(e.target.value)}
              className="text-xs font-semibold text-[#17211B] bg-transparent focus:outline-none w-full truncate"
            >
              {darkStores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.statusLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-[#E3E7DF] bg-white px-4 py-3 space-y-2">
            <div className="space-y-1">
              {CUSTOMER_LINKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCustomerNav(item.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                    role === 'customer' && page === item.id
                      ? 'bg-[#EEF4F0] text-[#2F6B4F] font-semibold'
                      : 'text-[#17211B]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleCustomerNav('auth')}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#17211B]"
              >
                {user ? 'Account Settings' : 'Sign In / Register'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Out of Zone Alert Banner when Store #03 is selected */}
      {!activeStore.inZone && role === 'customer' && (
        <div
          role="alert"
          data-testid="out-of-zone-banner"
          className="bg-[#FFFBEB] border-b border-[#FDE68A] px-4 py-2.5"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#92400E]">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
              <span>
                <strong>{activeStore.name}</strong> is currently <strong>Out of Zone</strong> (11.4 km away). You can browse prices, or switch to an active delivery location for 9–12 min delivery.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveStoreId('store_indiranagar')}
              className="px-3 py-1 rounded-lg bg-[#2F6B4F] text-white font-semibold whitespace-nowrap self-start sm:self-auto"
            >
              Switch to Indiranagar (9 mins)
            </button>
          </div>
        </div>
      )}
    </>
  );
};
