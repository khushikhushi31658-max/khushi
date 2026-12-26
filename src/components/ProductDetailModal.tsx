import React, { useEffect } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductDetailContent } from './ProductDetailContent.tsx';

export const ProductDetailModal: React.FC = () => {
  const {
    detailModalProductId,
    openProductModal,
    closeProductModal,
    products,
    cartItems,
    addToCart,
    updateCartQuantity,
    setCartDrawerOpen,
  } = useApp();

  useEffect(() => {
    if (!detailModalProductId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeProductModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailModalProductId, closeProductModal]);

  if (!detailModalProductId) return null;

  const product = products.find((p) => p.id === detailModalProductId);
  if (!product) return null;

  const cartEntry = cartItems.find((item) => item.productId === product.id);
  const qty = cartEntry?.quantity ?? 0;
  const maxStock = Math.max(0, product.stockCount);
  const atStockLimit = product.inStock && qty >= maxStock;
  const savings = Math.max(0, product.mrp - product.price);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} details`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      data-testid="product-detail-modal"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[1.5px]"
        onClick={closeProductModal}
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl border border-[#E3E7DF] shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#ECEFE9] flex items-center justify-between gap-4 bg-white shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F6B4F]">
              Product Specifications · {product.brand}
            </p>
            <p className="font-display text-base sm:text-lg font-extrabold text-[#17211B] truncate">
              {product.name}
            </p>
          </div>
          <button
            type="button"
            onClick={closeProductModal}
            aria-label="Close product modal"
            className="p-2 rounded-xl text-[#526158] hover:bg-[#F7F8F5] hover:text-[#17211B] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <ProductDetailContent
            product={product}
            onSelectSubstitute={(subId) => openProductModal(subId)}
          />
        </div>

        {/* Sticky Modal Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#E3E7DF] bg-[#F7F8F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
            <span className="font-display text-2xl font-extrabold text-[#17211B]">
              ₹{product.price}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-sm text-[#7D8A82] line-through">MRP ₹{product.mrp}</span>
                <span className="px-2 py-0.5 rounded-md bg-[#EEF4F0] text-[#2F6B4F] text-xs font-bold">
                  Save ₹{savings}
                </span>
              </>
            )}
            <span className="text-xs font-semibold text-[#526158]">
              ·{' '}
              {product.inStock ? (
                <span className="text-[#2F6B4F]">In Stock ({maxStock} packs)</span>
              ) : (
                <span className="text-[#B45309]">Out of Stock</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!product.inStock ? (
              <span className="px-4 py-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs font-bold text-[#78350F]">
                Currently Out of Stock
              </span>
            ) : qty === 0 ? (
              <button
                type="button"
                onClick={() => void addToCart(product.id, 1)}
                data-testid="modal-add-to-cart"
                className="px-6 py-2.5 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
            ) : (
              <div className="inline-flex items-center bg-[#2F6B4F] text-white rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => void updateCartQuantity(product.id, qty - 1)}
                  aria-label={`Decrease quantity of ${product.name} in modal`}
                  className="px-3.5 py-2.5 hover:bg-[#214E39] transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-bold tabular-nums" data-testid="modal-cart-qty">
                  {qty} in cart
                </span>
                <button
                  type="button"
                  disabled={atStockLimit}
                  onClick={() => void updateCartQuantity(product.id, qty + 1)}
                  aria-label={`Increase quantity of ${product.name} in modal`}
                  className="px-3.5 py-2.5 hover:bg-[#214E39] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}

            {qty > 0 && (
              <button
                type="button"
                onClick={() => {
                  closeProductModal();
                  setCartDrawerOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl border border-[#2F6B4F] text-[#2F6B4F] hover:bg-[#EEF4F0] text-xs font-bold transition-colors"
              >
                View Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
