import React from 'react';
import { LogIn, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const AuthPage: React.FC = () => {
  const { user, isAdmin, loginWithGoogle, logout, authError, clearAuthError, navigate } = useApp();

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-2xl border border-[#E3E7DF] p-8 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2F6B4F]">
            Dish2Cart Account
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17211B] mt-1">
            {user ? 'You are signed in' : 'Sign in or create your account'}
          </h1>
          <p className="text-sm text-[#526158] mt-2 leading-relaxed">
            {user
              ? 'Your grocery cart, dietary filters, delivery address, and demo orders sync automatically with Firestore.'
              : 'Continue with your Google account to create a Dish2Cart profile, save carts across devices, and track orders.'}
          </p>
        </div>

        {authError && (
          <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] flex items-center justify-between gap-3 text-xs text-[#991B1B]">
            <span>{authError}</span>
            <button type="button" onClick={clearAuthError} className="font-semibold underline">
              Dismiss
            </button>
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] flex items-center gap-3">
              <UserCheck className="w-6 h-6 text-[#2F6B4F] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#17211B] truncate">
                  {user.displayName || 'Dish2Cart Member'}
                </p>
                <p className="text-xs text-[#526158] truncate">{user.email}</p>
                {isAdmin && (
                  <p className="text-xs font-semibold text-[#2F6B4F] mt-0.5 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Store Administrator</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="py-2.5 px-4 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold hover:bg-[#214E39]"
              >
                Manage Profile
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="py-2.5 px-4 rounded-xl border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:bg-[#F7F8F5] inline-flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="w-full py-3.5 px-5 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Continue with Google</span>
            </button>

            <div className="pt-4 border-t border-[#F0F3EE] text-xs text-[#526158] space-y-1.5">
              <p className="font-semibold text-[#17211B]">Guest browsing supported</p>
              <p>
                You can explore the 59+ product catalogue, run AI Dish-to-Cart recipes, and build
                your cart right away without signing in.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
