import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import type { AllergenOption, DietaryOption } from '../types.ts';

const DIETARY_LIST: Array<{ id: DietaryOption; label: string }> = [
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'dairy-free', label: 'Dairy-Free' },
  { id: 'gluten-free', label: 'Gluten-Free' },
  { id: 'halal', label: 'Halal' },
];

const ALLERGEN_LIST: Array<{ id: AllergenOption; label: string }> = [
  { id: 'dairy', label: 'Avoid Dairy' },
  { id: 'nuts', label: 'Avoid Nuts' },
  { id: 'gluten', label: 'Avoid Gluten' },
  { id: 'soy', label: 'Avoid Soy' },
];

export const ProfilePage: React.FC = () => {
  const {
    user,
    profile,
    saveProfile,
    dietaryPreferences,
    allergenExclusions,
    toggleDietaryPreference,
    toggleAllergenExclusion,
    loginWithGoogle,
    navigate,
  } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || user?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [city, setCity] = useState(profile?.city || 'Bengaluru');
  const [pincode, setPincode] = useState(profile?.pincode || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setAddress(profile.address || '');
      setCity(profile.city || 'Bengaluru');
      setPincode(profile.pincode || '');
    }
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await saveProfile({ displayName, phone, address, city, pincode });
    setSaving(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#17211B]">User Profile</h1>
          <p className="text-sm text-[#526158] mt-1">
            Manage delivery details and dietary preferences for smart AI substitutions.
          </p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="px-4 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-xs font-semibold self-start"
          >
            Sign In with Google
          </button>
        )}
      </div>

      {/* Dietary & Allergen Preferences */}
      <section className="bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#17211B]">
            Dietary & Allergen Preferences
          </h2>
          <p className="text-xs text-[#526158] mt-1">
            Dish2Cart automatically respects these constraints when suggesting AI substitutions.
          </p>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#17211B]">Dietary Preferences</p>
          <div className="flex flex-wrap gap-2">
            {DIETARY_LIST.map((opt) => {
              const active = dietaryPreferences.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleDietaryPreference(opt.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#2F6B4F] text-white border-[#2F6B4F]'
                      : 'bg-[#F7F8F5] text-[#526158] border-[#D9DFD5] hover:border-[#2F6B4F]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#17211B]">Allergen Exclusions</p>
          <div className="flex flex-wrap gap-2">
            {ALLERGEN_LIST.map((opt) => {
              const active = allergenExclusions.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleAllergenExclusion(opt.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[#B45309] text-white border-[#B45309]'
                      : 'bg-[#F7F8F5] text-[#526158] border-[#D9DFD5] hover:border-[#B45309]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Delivery Details Form */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#17211B]">Saved Delivery Details</h2>
          {user && <span className="text-xs text-[#2F6B4F] font-medium">{user.email}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-semibold text-[#17211B] mb-1.5">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-semibold text-[#17211B] mb-1.5">
              Mobile Number
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="profile-address" className="block text-xs font-semibold text-[#17211B] mb-1.5">
            Default Address
          </label>
          <input
            id="profile-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Flat 402, Indiranagar 12th Main"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-city" className="block text-xs font-semibold text-[#17211B] mb-1.5">
              City
            </label>
            <input
              id="profile-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
          </div>
          <div>
            <label htmlFor="profile-pincode" className="block text-xs font-semibold text-[#17211B] mb-1.5">
              PIN Code
            </label>
            <input
              id="profile-pincode"
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="560038"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{user ? (saving ? 'Saving...' : 'Save Profile') : 'Sign In to Save Cloud Profile'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('orders')}
            className="px-4 py-2.5 rounded-xl border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:bg-[#F7F8F5]"
          >
            View Order History
          </button>
        </div>
      </form>
    </div>
  );
};
