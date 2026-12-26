import React, { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe2,
  Info,
  Package,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { getProductDetailMetadata } from '../data/productMetadata.ts';
import { getProductBadges, type ProductBadgeTone } from '../utils/productHighlights.ts';
import { ProductImage } from './ProductImage.tsx';
import type { Product } from '../types.ts';

const DETAIL_BADGE_TONES: Record<ProductBadgeTone, string> = {
  green: 'bg-[#EEF6F0] text-[#245A3D] border-[#CFE4D5]',
  amber: 'bg-[#FDF4E7] text-[#9A5520] border-[#F3DEC0]',
  neutral: 'bg-[#F4F6F2] text-[#3F4F46] border-[#DFE5DC]',
};

interface ProductDetailContentProps {
  product: Product;
  onSelectSubstitute?: (subId: string) => void;
}

export const ProductDetailContent: React.FC<ProductDetailContentProps> = ({
  product,
  onSelectSubstitute,
}) => {
  const { products, activeStore, addToCart } = useApp();
  const [slideIndex, setSlideIndex] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setSlideIndex(0);
  }, [product.id]);

  const meta = getProductDetailMetadata(product);
  const badges = getProductBadges(product);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const substitutes = product.substituteIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p && p.inStock));

  const slides = [
    { id: 0 as const, label: 'Front Pack' },
    { id: 1 as const, label: 'Highlights' },
    { id: 2 as const, label: 'Nutrition' },
  ];

  const handlePrev = () => setSlideIndex((prev) => (prev === 0 ? 2 : ((prev - 1) as 0 | 1 | 2)));
  const handleNext = () => setSlideIndex((prev) => (prev === 2 ? 0 : ((prev + 1) as 0 | 1 | 2)));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: 3-Slide Interactive Carousel */}
      <div className="lg:col-span-6 space-y-3">
        <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-white border border-[#E3E7DF]">
          {/* Slide 1: Front Packaging */}
          {slideIndex === 0 && (
            <div className="w-full h-full relative p-4 bg-white" data-testid="product-slide-0">
              <ProductImage product={product} size="lg" />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                {discountPct > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#2F6B4F] text-white text-[11px] font-bold tracking-wide tabular-nums shadow-xs">
                    {discountPct}% OFF
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md bg-white/95 border border-[#D9DFD5] text-[#17211B] text-[11px] font-bold shadow-2xs">
                  {product.brand}
                </span>
              </div>
              {/* Veg / Non-Veg FSSAI Symbol */}
              <div
                className="absolute top-3 right-3 bg-white/95 p-1.5 rounded-lg border border-[#D9DFD5] shadow-2xs flex items-center gap-1"
                title={meta.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
              >
                <span
                  className={`w-3.5 h-3.5 rounded-[3px] border-2 flex items-center justify-center ${
                    meta.isVeg ? 'border-[#15803D]' : 'border-[#B91C1C]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      meta.isVeg ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
                    }`}
                  />
                </span>
                <span className="text-[10px] font-bold text-[#17211B]">
                  {meta.isVeg ? 'VEG' : 'NON-VEG'}
                </span>
              </div>
            </div>
          )}

          {/* Slide 2: Highlights & Storage */}
          {slideIndex === 1 && (
            <div
              className="w-full h-full px-12 py-5 sm:px-14 sm:py-6 bg-gradient-to-br from-[#F7F9F5] to-[#EEF4F0] flex flex-col justify-between overflow-y-auto"
              data-testid="product-slide-1"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded-[3px] border-2 flex items-center justify-center bg-white ${
                        meta.isVeg ? 'border-[#15803D]' : 'border-[#B91C1C]'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          meta.isVeg ? 'bg-[#15803D]' : 'bg-[#B91C1C]'
                        }`}
                      />
                    </span>
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[#17211B]">
                      {meta.isVeg ? '100% Vegetarian Product' : 'Non-Vegetarian / Fresh Protein'}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#CFE0D5] text-[10px] font-bold text-[#2F6B4F]">
                    <ShieldCheck className="w-3 h-3" />
                    FSSAI {meta.fssaiLicense}
                  </span>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#526158] mb-1.5">
                    Key Highlights &amp; Dietary Profile
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {badges.map((badge) => (
                      <span
                        key={badge.label}
                        className={`inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-semibold ${DETAIL_BADGE_TONES[badge.tone]}`}
                      >
                        {badge.label}
                      </span>
                    ))}
                    {product.dietary.map((diet) => (
                      <span
                        key={diet}
                        className="inline-flex items-center px-2.5 py-1 rounded-md border bg-white border-[#D9DFD5] text-xs font-medium text-[#17211B] capitalize"
                      >
                        {diet}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-[#D9DFD5] space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F6B4F] inline-flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5" />
                  Storage Instructions
                </p>
                <p className="text-xs text-[#17211B] leading-relaxed">{meta.storageInstructions}</p>
              </div>
            </div>
          )}

          {/* Slide 3: Nutrition Facts */}
          {slideIndex === 2 && (
            <div
              className="w-full h-full px-12 py-5 sm:px-14 sm:py-6 bg-white flex flex-col justify-between overflow-y-auto"
              data-testid="product-slide-2"
            >
              <div>
                <div className="flex items-center justify-between border-b-2 border-[#17211B] pb-2 mb-3">
                  <div>
                    <p className="font-display text-base font-extrabold text-[#17211B]">
                      Nutrition Facts
                    </p>
                    <p className="text-[11px] text-[#526158]">
                      Approximate values ({meta.nutritionPer100g.basis})
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#EEF4F0] text-[#2F6B4F] text-[11px] font-bold">
                    {product.unit}
                  </span>
                </div>

                <table className="w-full text-xs">
                  <tbody className="divide-y divide-[#ECEFE9]">
                    <tr className="font-bold text-[#17211B]">
                      <td className="py-1.5">Energy</td>
                      <td className="py-1.5 text-right tabular-nums">
                        {meta.nutritionPer100g.energyKcal} kcal
                      </td>
                    </tr>
                    <tr className="text-[#17211B]">
                      <td className="py-1.5">Protein</td>
                      <td className="py-1.5 text-right tabular-nums font-semibold">
                        {meta.nutritionPer100g.proteinG} g
                      </td>
                    </tr>
                    <tr className="text-[#17211B]">
                      <td className="py-1.5">Carbohydrates</td>
                      <td className="py-1.5 text-right tabular-nums font-semibold">
                        {meta.nutritionPer100g.carbsG} g
                      </td>
                    </tr>
                    <tr className="text-[#17211B]">
                      <td className="py-1.5">Total Fat</td>
                      <td className="py-1.5 text-right tabular-nums font-semibold">
                        {meta.nutritionPer100g.fatG} g
                      </td>
                    </tr>
                    <tr className="text-[#17211B]">
                      <td className="py-1.5">Dietary Fiber</td>
                      <td className="py-1.5 text-right tabular-nums font-semibold">
                        {meta.nutritionPer100g.fiberG} g
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="text-[10px] text-[#6B7A71] pt-2 border-t border-[#F0F3EE]">
                * Daily values vary by batch &amp; harvest season. Refer to physical pack label for batch # details.
              </p>
            </div>
          )}

          {/* Carousel Prev / Next Arrows */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous product slide"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 border border-[#D9DFD5] shadow-sm flex items-center justify-center text-[#17211B] hover:bg-[#2F6B4F] hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next product slide"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 border border-[#D9DFD5] shadow-sm flex items-center justify-center text-[#17211B] hover:bg-[#2F6B4F] hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-white/90 border border-[#E3E7DF]">
            {slides.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIndex(s.id)}
                aria-label={`View slide ${s.id + 1}: ${s.label}`}
                className={`h-1.5 rounded-full transition-all ${
                  slideIndex === s.id ? 'w-5 bg-[#2F6B4F]' : 'w-1.5 bg-[#C5CFC7]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Clickable Slide Thumbnails */}
        <div className="grid grid-cols-3 gap-2.5" role="tablist" aria-label="Product information slides">
          {slides.map((s) => {
            const active = slideIndex === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSlideIndex(s.id)}
                className={`p-2 rounded-xl border text-left transition-colors flex items-center gap-2 ${
                  active
                    ? 'border-[#2F6B4F] bg-[#EEF4F0] text-[#17211B]'
                    : 'border-[#E3E7DF] bg-white text-[#526158] hover:border-[#2F6B4F]/50'
                }`}
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#E3E7DF] shrink-0 bg-white flex items-center justify-center">
                  {s.id === 0 ? (
                    <ProductImage product={product} size="xs" />
                  ) : s.id === 1 ? (
                    <Sparkles className="w-3.5 h-3.5 text-[#2F6B4F]" />
                  ) : (
                    <Info className="w-3.5 h-3.5 text-[#9A5520]" />
                  )}
                </div>
                <span className="text-[11px] font-bold leading-tight truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Product Info, Expiry Date, Ingredients, Origin & Substitutes */}
      <div className="lg:col-span-6 space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#526158]">
            <span className="inline-flex items-center gap-1 text-[#2F6B4F] font-bold">
              <Clock className="w-3.5 h-3.5" />
              {activeStore.etaMins ? `${activeStore.etaMins} MINS` : 'OUT OF ZONE'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.unit}</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17211B] mt-1 leading-tight">
            {product.name}
          </h2>

          <p className="text-xs font-semibold text-[#526158] mt-1">
            Brand: <strong className="text-[#17211B]">{product.brand}</strong>
          </p>

          {badges.length > 0 && (
            <div aria-label="Product feature badges" className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {badges.map((badge) => (
                <span
                  key={badge.label}
                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${DETAIL_BADGE_TONES[badge.tone]}`}
                >
                  {badge.label}
                </span>
              ))}
            </div>
          )}

          <p className="mt-3 text-sm text-[#526158] leading-relaxed">{product.description}</p>
        </div>

        {/* Expiry Date & Shelf Life Highlight Box */}
        <div
          className="p-3.5 rounded-xl bg-[#F7FAF7] border border-[#CFE4D5] grid grid-cols-1 sm:grid-cols-2 gap-3"
          data-testid="product-expiry-box"
        >
          <div className="flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-[#2F6B4F] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F6B4F]">
                Expiry / Best Before
              </p>
              <p className="text-xs font-bold text-[#17211B] mt-0.5">
                Best Before: {meta.bestBeforeLabel}
              </p>
              <p className="text-[11px] text-[#526158]">{meta.shelfLifeLabel}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Globe2 className="w-4 h-4 text-[#2F6B4F] shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F6B4F]">
                Country of Origin
              </p>
              <p className="text-xs font-bold text-[#17211B] mt-0.5">{meta.origin}</p>
              <p className="text-[11px] text-[#526158]">FSSAI Lic: {meta.fssaiLicense}</p>
            </div>
          </div>
        </div>

        {/* Full Ingredients List & Allergens */}
        <div className="p-4 rounded-xl bg-[#FAFBFA] border border-[#E3E7DF] space-y-2.5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#526158]">
              Ingredients
            </p>
            <p className="text-xs text-[#17211B] leading-relaxed mt-0.5" data-testid="product-ingredients-list">
              {meta.ingredientsList}
            </p>
          </div>
          <div className="pt-2 border-t border-[#ECEFE9] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#526158]">
              <strong className="text-[#17211B]">Allergens:</strong> {meta.allergenSummary}
            </span>
          </div>
          <div className="pt-2 border-t border-[#ECEFE9] text-xs text-[#526158]">
            <strong className="text-[#17211B]">Storage:</strong> {meta.storageInstructions}
          </div>
        </div>

        {/* Out-of-stock substitutes */}
        {!product.inStock && (
          <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2.5">
            <p className="text-xs font-bold text-[#78350F]">
              Out of stock in {activeStore.name} — In-stock culinary alternatives:
            </p>
            {substitutes.length === 0 ? (
              <p className="text-xs text-[#92400E]">Switch dark store or browse similar items in {product.category}.</p>
            ) : (
              <div className="space-y-2">
                {substitutes.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-[#F3E8C8]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSubstitute?.(sub.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left"
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
                        <ProductImage product={sub} size="xs" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#17211B] truncate">{sub.name}</p>
                        <p className="text-[11px] text-[#526158] tabular-nums">
                          {sub.unit} · ₹{sub.price}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void addToCart(sub.id, 1, { substitutedFor: product.name })}
                      className="px-3 py-1.5 rounded-lg bg-[#2F6B4F] text-white text-xs font-semibold hover:bg-[#214E39] shrink-0"
                    >
                      Add Swap
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
