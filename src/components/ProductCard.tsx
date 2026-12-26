import React from 'react';
import { Clock, Minus, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { getProductBadges, type ProductBadgeTone } from '../utils/productHighlights.ts';
import { ProductImage } from './ProductImage.tsx';
import type { Product } from '../types.ts';

const BADGE_TONE_CLASSES: Record<ProductBadgeTone, string> = {
  green: 'bg-[#EEF6F0] text-[#245A3D] border-[#CFE4D5]',
  amber: 'bg-[#FDF4E7] text-[#9A5520] border-[#F3DEC0]',
  neutral: 'bg-[#F4F6F2] text-[#3F4F46] border-[#DFE5DC]',
};

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { cartItems, addToCart, updateCartQuantity, openProductModal, activeStore } = useApp();
  const cartEntry = cartItems.find((item) => item.productId === product.id);
  const qty = cartEntry?.quantity ?? 0;
  const maxStock = Math.max(0, product.stockCount);
  const atStockLimit = product.inStock && qty >= maxStock;
  const badges = getProductBadges(product);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const etaBadge = activeStore.etaMins ? `${activeStore.etaMins} MINS` : 'OUT OF ZONE';

  return (
    <article className="group bg-white rounded-2xl border border-[#E3E7DF] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => openProductModal(product.id)}
        aria-label={`View details for ${product.name}`}
        className="w-full h-44 bg-[#F7F8FA] border-b border-[#ECEFE8] overflow-hidden relative text-left flex items-center justify-center p-3 focus-visible:outline-2 focus-visible:outline-[#2F6B4F]"
      >
        <ProductImage
          product={product}
          size="md"
          className="transition-transform duration-200 group-hover:scale-105"
        />
        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 px-1.5 py-0.5 rounded-md bg-[#2F6B4F] text-white text-[10px] font-bold tracking-wide tabular-nums shadow-2xs">
            {discountPct}% OFF
          </span>
        )}
      </button>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#526158]">
            <Clock className="w-3 h-3 text-[#2F6B4F]" aria-hidden="true" />
            <span>{etaBadge}</span>
            <span aria-hidden="true">·</span>
            <span>{product.brand}</span>
          </p>
          <button
            type="button"
            onClick={() => openProductModal(product.id)}
            className="mt-1 text-left font-display text-[15px] font-semibold text-[#17211B] leading-snug line-clamp-2 hover:text-[#2F6B4F] transition-colors"
          >
            {product.name}
          </button>

          {badges.length > 0 && (
            <div
              aria-label="Product feature badges"
              data-testid="product-badge-section"
              className="mt-2 flex flex-wrap items-center gap-1.5"
            >
              {badges.map((badge) => (
                <span
                  key={badge.label}
                  className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10.5px] font-semibold leading-tight tracking-tight ${BADGE_TONE_CLASSES[badge.tone]}`}
                >
                  {badge.label}
                </span>
              ))}
            </div>
          )}

          <p className="mt-1.5 text-xs text-[#6B7A71]">
            1 pack ({product.unit})
            {!product.inStock ? (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-semibold text-[#B45309]">Out of stock</span>
              </>
            ) : maxStock <= 5 ? (
              <>
                {' '}
                <span aria-hidden="true">·</span>{' '}
                <span className="font-semibold text-[#B45309] tabular-nums">Only {maxStock} left</span>
              </>
            ) : null}
          </p>
        </div>

        <div className="pt-2 border-t border-[#F0F3EE] flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-base font-bold text-[#17211B]">₹{product.price}</span>
            {product.mrp > product.price && (
              <span className="text-xs text-[#7D8A82] line-through">₹{product.mrp}</span>
            )}
          </div>

          {!product.inStock ? (
            <button
              type="button"
              onClick={() => openProductModal(product.id)}
              className="px-3 py-1.5 rounded-lg border border-[#D9DFD5] text-xs font-semibold text-[#526158] hover:bg-[#F7F8F5] whitespace-nowrap shrink-0 transition-colors"
            >
              Alternatives
            </button>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => void addToCart(product.id, 1)}
              aria-label={`Add ${product.name} to cart`}
              className="px-4 py-1.5 rounded-lg bg-[#EEF4F0] hover:bg-[#2F6B4F] text-[#2F6B4F] hover:text-white border border-[#2F6B4F] text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              ADD
            </button>
          ) : (
            <div className="inline-flex items-center bg-[#2F6B4F] text-white rounded-lg overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => void updateCartQuantity(product.id, qty - 1)}
                aria-label={`Decrease quantity of ${product.name}`}
                className="px-2 py-1.5 hover:bg-[#214E39] transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                disabled={atStockLimit}
                onClick={() => void updateCartQuantity(product.id, qty + 1)}
                aria-label={`Increase quantity of ${product.name}`}
                title={atStockLimit ? `Max ${maxStock} available` : undefined}
                className="px-2 py-1.5 hover:bg-[#214E39] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
