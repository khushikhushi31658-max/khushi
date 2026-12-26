import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { FREE_DELIVERY_THRESHOLD } from '../utils/cartLogic.ts';

export const CartPage: React.FC = () => {
  const {
    cartItems,
    cartTotals,
    products,
    couponCode,
    applyCouponCode,
    clearCouponCode,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    openProductModal,
    navigate,
  } = useApp();

  const [couponInput, setCouponInput] = useState(couponCode || '');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  const progressPct = Math.min(100, Math.round((cartTotals.subtotal / FREE_DELIVERY_THRESHOLD) * 100));

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponMsg(res.message);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#17211B]">Shopping Cart</h1>
          <p className="text-sm text-[#526158] mt-1 tabular-nums">
            {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'item' : 'items'} in your basket
          </p>
        </div>

        {cartItems.length > 0 && (
          <button
            type="button"
            onClick={() => void clearCart()}
            className="text-xs font-semibold text-[#B91C1C] hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {cartItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-[#9BA89F] mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#17211B]">Your cart is empty</h2>
          <p className="text-sm text-[#526158] mt-1 mb-6 max-w-md mx-auto">
            Use the AI Dish-to-Cart assistant to auto-fill ingredients for any dish, or browse our
            fresh grocery catalogue.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('ai-assistant')}
              className="px-5 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold hover:bg-[#214E39]"
            >
              Open Dish2Cart AI
            </button>
            <button
              type="button"
              onClick={() => navigate('catalogue')}
              className="px-5 py-2.5 rounded-xl border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:bg-[#F7F8F5]"
            >
              Browse Catalogue
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white rounded-2xl border border-[#E3E7DF] p-4">
              <p className="text-xs font-medium text-[#17211B] tabular-nums">
                {cartTotals.amountToFreeDelivery === 0
                  ? 'Free delivery unlocked (₹299+ order)'
                  : `Add ₹${cartTotals.amountToFreeDelivery} more to unlock free delivery`}
              </p>
              <div className="mt-2 h-1.5 bg-[#E3E7DF] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2F6B4F] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E3E7DF] divide-y divide-[#F0F3EE]">
              {cartItems.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;
                return (
                  <div
                    key={item.productId}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <button
                        type="button"
                        onClick={() => openProductModal(product.id)}
                        className="w-20 h-16 rounded-xl overflow-hidden bg-[#F7F8FA] p-1.5 border border-[#E3E7DF] shrink-0"
                      >
                        <ProductImage product={product} size="xs" />
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openProductModal(product.id)}
                          className="font-display text-base font-bold text-[#17211B] hover:text-[#2F6B4F] text-left truncate block"
                        >
                          {product.name}
                        </button>
                        <p className="text-xs text-[#526158] mt-0.5 tabular-nums">
                          {product.brand} <span aria-hidden="true">·</span> {product.unit}{' '}
                          <span aria-hidden="true">·</span> ₹{product.price}
                        </p>
                        {item.addedFromDish && (
                          <p className="text-xs text-[#2F6B4F] mt-1">
                            Added for {item.addedFromDish}
                          </p>
                        )}
                        {item.substitutedFor && (
                          <p className="text-xs text-[#9A6700] mt-0.5">
                            Substituted for {item.substitutedFor}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="inline-flex items-center border border-[#D9DFD5] rounded-xl">
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${product.name}`}
                          className="p-2 hover:bg-[#F7F8F5]"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="px-3 text-sm font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label={`Increase quantity of ${product.name}`}
                          className="p-2 hover:bg-[#F7F8F5]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      <span className="font-display text-base font-bold text-[#17211B] tabular-nums w-16 text-right">
                        ₹{product.price * item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() => void removeFromCart(item.productId)}
                        aria-label={`Remove ${product.name}`}
                        className="p-2 text-[#7D8A82] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-5">
            {/* Coupon Box */}
            <div className="space-y-2 pb-4 border-b border-[#F0F3EE]">
              <div className="flex items-center justify-between">
                <label htmlFor="cart-coupon-input" className="text-xs font-bold text-[#17211B] inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#2F6B4F]" />
                  <span>Promo Coupon</span>
                </label>
                {!couponCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setCouponInput('FIRST50');
                      const res = applyCouponCode('FIRST50');
                      setCouponMsg(res.message);
                    }}
                    className="text-[11px] font-bold text-[#2F6B4F] hover:underline"
                  >
                    Tap FIRST50 (₹50 off)
                  </button>
                )}
              </div>

              {couponCode ? (
                <div className="p-2.5 rounded-xl bg-[#EEF4F0] border border-[#2F6B4F]/30 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#2F6B4F]">{couponCode} Applied</p>
                    <p className="text-[11px] text-[#526158] tabular-nums">
                      Saving ₹{cartTotals.couponDiscount} on this order
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearCouponCode();
                      setCouponInput('');
                      setCouponMsg(null);
                    }}
                    aria-label="Remove coupon"
                    className="p-1 rounded-lg text-[#526158] hover:text-[#B91C1C]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    id="cart-coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter FIRST50"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-xs font-semibold uppercase focus:outline-none focus:border-[#2F6B4F]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#17211B] text-white text-xs font-semibold hover:bg-[#2F6B4F] transition-colors"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponMsg && !couponCode && (
                <p className="text-[11px] text-[#B45309]">{couponMsg}</p>
              )}
            </div>

            <div className="space-y-2.5 text-sm">
              <h2 className="font-display text-lg font-bold text-[#17211B]">Bill Summary</h2>
              <div className="flex justify-between text-[#526158]">
                <span>Item total (MRP)</span>
                <span className="tabular-nums">₹{cartTotals.mrpTotal}</span>
              </div>
              {cartTotals.savings > 0 && (
                <div className="flex justify-between text-[#2F6B4F] font-medium">
                  <span>Catalogue savings</span>
                  <span className="tabular-nums">−₹{cartTotals.savings}</span>
                </div>
              )}
              <div className="flex justify-between text-[#526158]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#17211B]">₹{cartTotals.subtotal}</span>
              </div>
              {cartTotals.couponDiscount > 0 && (
                <div className="flex justify-between text-[#2F6B4F] font-semibold">
                  <span>Coupon ({cartTotals.couponCode})</span>
                  <span className="tabular-nums">−₹{cartTotals.couponDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#526158]">
                <span>Delivery fee</span>
                <span className="tabular-nums font-medium text-[#17211B]">
                  {cartTotals.deliveryFee === 0 ? 'FREE' : `₹${cartTotals.deliveryFee}`}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E3E7DF] flex justify-between text-lg font-bold text-[#17211B]">
                <span>To Pay</span>
                <span className="tabular-nums">₹{cartTotals.total}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('checkout')}
              className="w-full py-3 px-4 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};

