import React from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductDetailContent } from '../components/ProductDetailContent.tsx';

export const ProductDetailPage: React.FC = () => {
  const {
    products,
    selectedProductId,
    navigate,
    cartItems,
    addToCart,
    updateCartQuantity,
  } = useApp();

  const product = products.find((p) => p.id === selectedProductId) ?? products[0];
  if (!product) return null;

  const cartEntry = cartItems.find((c) => c.productId === product.id);
  const qty = cartEntry?.quantity ?? 0;

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      <div>
        <button
          type="button"
          onClick={() => navigate('catalogue')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#2F6B4F] hover:text-[#214E39]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalogue</span>
        </button>
      </div>

      {/* Contiguous Purchase Module */}
      <div className="bg-white rounded-2xl border border-[#E3E7DF] p-6 sm:p-8 space-y-6">
        <ProductDetailContent
          product={product}
          onSelectSubstitute={(subId) => navigate('product-detail', subId)}
        />

        <div className="pt-5 border-t border-[#F0F3EE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-baseline gap-3 tabular-nums">
            <span className="font-display text-3xl font-extrabold text-[#17211B]">
              ₹{product.price}
            </span>
            {product.mrp > product.price && (
              <>
                <span className="text-base text-[#7D8A82] line-through">₹{product.mrp}</span>
                <span className="text-xs font-semibold text-[#2F6B4F]">
                  Save ₹{product.mrp - product.price}
                </span>
              </>
            )}
          </div>

          {product.inStock && (
            <div className="flex items-center gap-3">
              {qty === 0 ? (
                <button
                  type="button"
                  onClick={() => void addToCart(product.id, 1)}
                  className="px-6 py-3 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>
              ) : (
                <div className="inline-flex items-center bg-[#2F6B4F] text-white rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => void updateCartQuantity(product.id, qty - 1)}
                    aria-label="Decrease quantity"
                    className="px-4 py-3 hover:bg-[#214E39]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 text-sm font-bold tabular-nums">{qty} in cart</span>
                  <button
                    type="button"
                    onClick={() => void updateCartQuantity(product.id, qty + 1)}
                    aria-label="Increase quantity"
                    className="px-4 py-3 hover:bg-[#214E39]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => navigate('cart')}
                className="px-5 py-3 rounded-xl border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:bg-[#F7F8F5]"
              >
                Go to Cart
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-5">
          <h2 className="font-display text-xl font-bold text-[#17211B]">
            More in {product.category}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
