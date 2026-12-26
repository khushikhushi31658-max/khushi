import React, { useState } from 'react';
import { ArrowRight, ChefHat, Search } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { AISLE_SHOWCASE_PRODUCT_IDS } from '../data/productArtwork.ts';
import { AutocorrectSearchInput } from '../components/AutocorrectSearchInput.tsx';

const QUICK_PROMPTS = [
  'Biryani for 6, need it in 30 minutes',
  'Dal chawal for 2',
  'Paneer butter masala for 4',
  'Pasta night for 3',
];

export const HomePage: React.FC = () => {
  const {
    products,
    categories,
    activeStore,
    navigate,
    setSelectedCategory,
    setSearchQuery,
    runDishToCart,
    setAssistantMode,
  } = useApp();
  const [heroDishInput, setHeroDishInput] = useState('');

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroDishInput.trim() || 'Chicken biryani for 4 people';
    setAssistantMode('ai');
    void runDishToCart(trimmed);
    navigate('ai-assistant');
  };

  const featuredProducts = React.useMemo(() => {
    const picked: typeof products = [];
    const preferredIds = [
      'prod_dark_fantasy',
      'prod_maggi_noodles',
      'prod_gulab_jamun',
      'prod_coca_cola_zero',
      'prod_olive_oil',
      'prod_fresh_milk',
      'prod_alphonso_mangoes',
      'prod_chicken_curry_cut',
    ];
    for (const id of preferredIds) {
      const p = products.find((item) => item.id === id && item.inStock);
      if (p) picked.push(p);
    }
    for (const p of products) {
      if (picked.length >= 8) break;
      if (p.inStock && !picked.some((item) => item.id === p.id)) {
        picked.push(p);
      }
    }
    return picked;
  }, [products]);

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Storefront Hero Split */}
      <section className="bg-white border-b border-[#E3E7DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide uppercase text-[#2F6B4F] mb-3">
                {activeStore.inZone
                  ? `${activeStore.etaMins}-Minute Smart Delivery · ${activeStore.name}`
                  : `${activeStore.name} · Outside 10-Min Zone`}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17211B] tracking-tight leading-[1.1] [text-wrap:balance]">
                Type any dish. Get every fresh ingredient in your cart.
              </h1>
              <p className="mt-4 text-base text-[#526158] leading-relaxed max-w-xl">
                Tell Dish2Cart what you want to cook tonight. Our AI calculates portions, matches
                in-stock Indian groceries, and lets you approve smart substitutes before checkout.
              </p>

              {/* Dish-to-Cart Instant Input */}
              <form onSubmit={handleHeroSubmit} className="mt-7">
                <label htmlFor="hero-dish-input" className="sr-only">
                  What dish or ingredient are you looking for?
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5 p-2 bg-[#F7F8F5] rounded-2xl border border-[#D9DFD5] focus-within:border-[#2F6B4F]">
                  <div className="flex-1 flex items-center gap-2.5 px-3">
                    <ChefHat className="w-5 h-5 text-[#2F6B4F] shrink-0" aria-hidden="true" />
                    <AutocorrectSearchInput
                      id="hero-dish-input"
                      type="text"
                      value={heroDishInput}
                      onChange={setHeroDishInput}
                      onSelectSuggestion={(suggestion) => {
                        setHeroDishInput(suggestion);
                        setAssistantMode('ai');
                        void runDishToCart(suggestion);
                        navigate('ai-assistant');
                      }}
                      products={products}
                      ariaLabel="What dish or ingredient are you looking for?"
                      placeholder="Try: Chicken biryani for 4, or tomato, paneer, eggs..."
                      wrapperClassName="w-full"
                      clearable={false}
                      inputClassName="w-full py-2 bg-transparent text-sm sm:text-base text-[#17211B] placeholder:text-[#7D8A82] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-3 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Build Recipe Cart</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#6B7A71]">Popular prompts:</span>
                {QUICK_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setHeroDishInput(sample);
                      setAssistantMode('ai');
                      void runDishToCart(sample);
                      navigate('ai-assistant');
                    }}
                    className="text-xs font-medium text-[#2F6B4F] hover:text-[#1F4B37] bg-[#EEF4F0] hover:bg-[#E1ECE5] px-2.5 py-1 rounded-lg transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-[#ECEFE9] flex flex-wrap items-center gap-2 text-xs text-[#526158]">
                <span>Already have most ingredients at home?</span>
                <button
                  type="button"
                  onClick={() => {
                    setAssistantMode('manual');
                    navigate('ai-assistant');
                  }}
                  className="font-semibold text-[#2F6B4F] hover:text-[#1F4B37] underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <span>Pick only missing items manually</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#ECEFE9]">
                <img
                  src="/src/assets/images/hero_biryani_table_1796039424945.jpg"
                  alt="Freshly cooked chicken biryani surrounded by basmati rice, spices, onions, and herbs"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                  <p className="text-xs font-medium text-[#F2A900]">
                    Hyderabadi Chicken Biryani <span aria-hidden="true">·</span> 4 Servings
                  </p>
                  <p className="text-sm font-semibold mt-0.5">
                    11 matched ingredients <span aria-hidden="true">·</span> Stock-checked in real time
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Value Strip below hero */}
          <div className="mt-10 pt-8 border-t border-[#E3E7DF] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-display text-lg font-bold text-[#17211B] tabular-nums">
                {products.length}+ Staples
              </p>
              <p className="text-xs text-[#526158] mt-0.5">Fresh produce, dairy, grains & masalas</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#17211B]">English & Hinglish</p>
              <p className="text-xs text-[#526158] mt-0.5">Natural dish & serving-size understanding</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#17211B]">Consent-First Swaps</p>
              <p className="text-xs text-[#526158] mt-0.5">You approve every out-of-stock substitute</p>
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#17211B] tabular-nums">Free ₹299+</p>
              <p className="text-xs text-[#526158] mt-0.5">Zero delivery fee above ₹299</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#17211B]">Shop by Aisle</h2>
            <p className="text-sm text-[#526158] mt-1">
              Explore 9 curated grocery departments stocked for Indian kitchens.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              navigate('catalogue');
            }}
            className="text-sm font-semibold text-[#2F6B4F] hover:text-[#214E39] inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Browse all {products.length} products</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat.name).length;
            const showcaseId = AISLE_SHOWCASE_PRODUCT_IDS[cat.name];
            const showcaseProduct =
              products.find((p) => p.id === showcaseId) ??
              products.find((p) => p.category === cat.name) ?? {
                id: cat.id,
                brand: 'Dish2Cart',
                name: cat.name,
                unit: `${count} items`,
                category: cat.name,
              };
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.name);
                  setSearchQuery('');
                  navigate('catalogue');
                }}
                className="group bg-white rounded-2xl border border-[#E3E7DF] p-3 text-left hover:border-[#2F6B4F] transition-all"
              >
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#ECEFE8] p-2 mb-3">
                  <ProductImage
                    product={showcaseProduct}
                    size="sm"
                    className="transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <p className="font-display text-sm font-bold text-[#17211B] truncate">{cat.name}</p>
                <p className="text-xs text-[#526158] tabular-nums mt-0.5">{count} items</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Quick-Add Groceries */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#17211B]">Everyday Kitchen Picks</h2>
            <p className="text-sm text-[#526158] mt-1">
              Add fresh staples in one tap or search the full catalogue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('catalogue')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:border-[#2F6B4F] transition-colors self-start sm:self-auto"
          >
            <Search className="w-4 h-4 text-[#2F6B4F]" />
            <span>Search Catalogue</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
