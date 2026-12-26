import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { FREE_DELIVERY_THRESHOLD, HANDLING_FEE } from '../utils/cartLogic.ts';
import { ProductImage } from './ProductImage.tsx';

export const CartDrawer: React.FC = () => {
  const {
    cartDrawerOpen,
    setCartDrawerOpen,
    cartItems,
    cartTotals,
    products,
    couponCode,
    applyCouponCode,
    clearCouponCode,
    updateCartQuantity,
    removeFromCart,
    openProductModal,
    navigate,
  } = useApp();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<string | null>(null);

  if (!cartDrawerOpen) return null;

  const progressPct = Math.min(100, Math.round((cartTotals.subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const totalSavings = cartTotals.savings + cartTotals.couponDiscount;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponMsg(res.message);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E3E7DF]">
        <div className="px-5 py-4 border-b border-[#E3E7DF] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#17211B]">Your Grocery Cart</h2>
            <p className="text-xs text-[#526158] tabular-nums">
              {cartTotals.itemCount} {cartTotals.itemCount === 1 ? 'item' : 'items'}
              {totalSavings > 0 ? ` · Saving ₹${totalSavings}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close cart drawer"
            className="p-2 rounded-lg text-[#526158] hover:bg-[#F7F8F5]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery progress */}
        <div className="px-5 py-3 bg-[#F7F8F5] border-b border-[#E3E7DF]">
          <p className="text-xs font-medium text-[#17211B] tabular-nums">
            {cartTotals.amountToFreeDelivery === 0 && cartTotals.subtotal > 0
              ? 'Free delivery unlocked on this order'
              : `Add ₹${cartTotals.amountToFreeDelivery} more for free delivery (₹${FREE_DELIVERY_THRESHOLD}+)`}
          </p>
          <div className="mt-2 h-1.5 bg-[#E3E7DF] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2F6B4F] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Cart items list */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cartItems.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="w-10 h-10 text-[#9BA89F] mx-auto mb-3" />
              <p className="font-display font-semibold text-[#17211B]">Your cart is empty</p>
              <p className="text-sm text-[#526158] mt-1 mb-5">
                Ask Dish2Cart AI to build a recipe cart or browse fresh groceries.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('ai-assistant');
                }}
                className="px-4 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold hover:bg-[#214E39] transition-colors"
              >
                Try AI Dish-to-Cart
              </button>
            </div>
          ) : (
            cartItems.map((item) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              const maxStock = Math.max(0, product.stockCount);
              const atLimit = item.quantity >= maxStock;
              const itemSaved = Math.max(0, (product.mrp - product.price) * item.quantity);

              return (
                <div
                  key={item.productId}
                  className="flex gap-3 pb-4 border-b border-[#F0F3EE] last:border-b-0"
                >
                  <button
                    type="button"
                    onClick={() => openProductModal(product.id)}
                    aria-label={`View ${product.name} details`}
                    className="w-16 h-16 rounded-xl overflow-hidden bg-[#F7F8FA] p-1.5 border border-[#E3E7DF] shrink-0"
                  >
                    <ProductImage product={product} size="xs" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => openProductModal(product.id)}
                      className="text-sm font-semibold text-[#17211B] hover:text-[#2F6B4F] truncate block text-left w-full"
                    >
                      {product.name}
                    </button>
                    <p className="text-xs text-[#526158] tabular-nums">
                      {product.unit} <span aria-hidden="true">·</span> ₹{product.price}
                      {itemSaved > 0 && (
                        <span className="ml-1.5 text-[#2F6B4F] font-semibold">
                          (Save ₹{itemSaved})
                        </span>
                      )}
                    </p>
                    {item.addedFromDish && (
                      <p className="text-[11px] text-[#2F6B4F] mt-0.5 truncate">
                        For {item.addedFromDish}
                      </p>
                    )}
                    {item.substitutedFor && (
                      <p className="text-[11px] text-[#9A6700] mt-0.5 truncate">
                        Replaces {item.substitutedFor}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#D9DFD5] rounded-lg">
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${product.name}`}
                          className="p-1.5 text-[#17211B] hover:bg-[#F7F8F5]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={atLimit}
                          onClick={() => void updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label={`Increase quantity of ${product.name}`}
                          title={atLimit ? `Max ${maxStock} in stock` : undefined}
                          className="p-1.5 text-[#17211B] hover:bg-[#F7F8F5] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right tabular-nums">
                          <span className="text-sm font-bold text-[#17211B]">
                            ₹{product.price * item.quantity}
                          </span>
                          {product.mrp > product.price && (
                            <span className="block text-[10px] text-[#7D8A82] line-through">
                              ₹{product.mrp * item.quantity}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeFromCart(item.productId)}
                          aria-label={`Remove ${product.name} from cart`}
                          className="p-1 text-[#7D8A82] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer promo & bill breakdown */}
        {cartItems.length > 0 && (
          <div className="p-5 border-t border-[#E3E7DF] bg-[#F7F8F5] space-y-3">
            {/* Promo Coupon */}
            <div>
              {couponCode ? (
                <div className="px-3 py-2 rounded-xl bg-[#EEF4F0] border border-[#2F6B4F]/30 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#2F6B4F] inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    {couponCode} applied (−₹{cartTotals.couponDiscount})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearCouponCode();
                      setCouponInput('');
                      setCouponMsg(null);
                    }}
                    aria-label="Remove coupon from drawer"
                    className="text-[#526158] hover:text-[#B91C1C]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#526158] inline-flex items-center gap-1">
                      <Tag className="w-3 h-3 text-[#2F6B4F]" />
                      Promo Code
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponInput('FIRST50');
                        const res = applyCouponCode('FIRST50');
                        setCouponMsg(res.message);
                      }}
                      className="font-bold text-[#2F6B4F] hover:underline"
                    >
                      Tap FIRST50 (₹50 off)
                    </button>
                  </div>
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter FIRST50"
                      aria-label="Drawer promo code"
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#D9DFD5] text-xs font-semibold uppercase focus:outline-none focus:border-[#2F6B4F]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[#17211B] text-white text-xs font-semibold hover:bg-[#2F6B4F] transition-colors"
                    >
                      Apply
                    </button>
                  </form>
                  {couponMsg && <p className="text-[11px] text-[#B45309]">{couponMsg}</p>}
                </div>
              )}
            </div>

            <div className="space-y-1 text-xs pt-2 border-t border-[#E3E7DF]">
              <div className="flex justify-between text-[#526158]">
                <span>Item Total (MRP ₹{cartTotals.mrpTotal})</span>
                <span className="tabular-nums font-medium text-[#17211B]">₹{cartTotals.subtotal}</span>
              </div>
              {cartTotals.savings > 0 && (
                <div className="flex justify-between text-[#2F6B4F] font-medium">
                  <span>Item Savings</span>
                  <span className="tabular-nums">−₹{cartTotals.savings}</span>
                </div>
              )}
              {cartTotals.couponDiscount > 0 && (
                <div className="flex justify-between text-[#2F6B4F] font-semibold">
                  <span>Promo ({cartTotals.couponCode})</span>
                  <span className="tabular-nums">−₹{cartTotals.couponDiscount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#526158]">
                <span>Handling Fee</span>
                <span className="tabular-nums font-medium text-[#2F6B4F]">
                  {HANDLING_FEE === 0 ? (
                    <>
                      <span className="line-through text-[#7D8A82] mr-1">₹9</span>
                      FREE
                    </>
                  ) : (
                    `₹${HANDLING_FEE}`
                  )}
                </span>
              </div>
              <div className="flex justify-between text-[#526158]">
                <span>Delivery Fee</span>
                <span className="tabular-nums font-medium text-[#17211B]">
                  {cartTotals.deliveryFee === 0 ? 'FREE' : `₹${cartTotals.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#17211B] pt-1.5 border-t border-[#E3E7DF]">
                <span>To Pay</span>
                <span className="tabular-nums">₹{cartTotals.total}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('cart');
                }}
                className="py-2.5 px-3 rounded-xl border border-[#2F6B4F] text-[#2F6B4F] text-sm font-semibold hover:bg-[#EEF4F0] transition-colors"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('checkout');
                }}
                className="py-2.5 px-3 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
