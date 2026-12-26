import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck, Tag, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { validateCheckoutForm } from '../utils/cartLogic.ts';
import { LiveOrderTracker } from '../components/LiveOrderTracker.tsx';
import { ProductImage } from '../components/ProductImage.tsx';

export const CheckoutPage: React.FC = () => {
  const {
    user,
    profile,
    activeStore,
    setActiveStoreId,
    cartItems,
    cartTotals,
    products,
    couponCode,
    applyCouponCode,
    clearCouponCode,
    placeOrder,
    orders,
    lastPlacedOrder,
    navigate,
    loginWithGoogle,
  } = useApp();

  const [customerName, setCustomerName] = useState(profile?.displayName || user?.displayName || 'Aarav Sharma');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '9876543210');
  const [deliveryAddress, setDeliveryAddress] = useState(
    profile?.address || 'Flat 402, Palm Grove Apartments, 12th Main Indiranagar',
  );
  const [pincode, setPincode] = useState(profile?.pincode || '560038');
  const [deliverySlot, setDeliverySlot] = useState('Express (9 mins)');
  const [paymentMethod, setPaymentMethod] = useState<'Demo UPI' | 'Demo Card' | 'Demo COD'>('Demo UPI');
  const [couponInput, setCouponInput] = useState(couponCode || '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [orderConfirmedId, setOrderConfirmedId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (profile.displayName) setCustomerName(profile.displayName);
      if (profile.phone) setCustomerPhone(profile.phone);
      if (profile.address) setDeliveryAddress(profile.address);
      if (profile.pincode) setPincode(profile.pincode);
    }
  }, [profile]);

  const confirmedOrder =
    orders.find((o) => o.id === orderConfirmedId) ??
    (lastPlacedOrder && lastPlacedOrder.id === orderConfirmedId ? lastPlacedOrder : null);

  if (orderConfirmedId && confirmedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-start gap-4">
              <CheckCircle2 className="w-10 h-10 text-[#2F6B4F] shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#2F6B4F]">
                  Order Confirmed <span aria-hidden="true">·</span> {confirmedOrder.paymentMethod}{' '}
                  <span aria-hidden="true">·</span> {confirmedOrder.darkStoreName}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17211B] mt-1">
                  Order #{confirmedOrder.id}
                </h1>
                <p className="text-sm text-[#526158] mt-1">
                  Live store inventory updated. Your order is being packed for 10-minute delivery.
                </p>
              </div>
            </div>
          </div>

          <LiveOrderTracker order={confirmedOrder} />

          <div className="p-4 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] text-sm space-y-1">
            <p className="font-semibold text-[#17211B]">
              Delivering to {confirmedOrder.customerName} ({confirmedOrder.customerPhone})
            </p>
            <p className="text-[#526158]">
              {confirmedOrder.deliveryAddress}, PIN {confirmedOrder.pincode}
            </p>
          </div>

          <div className="divide-y divide-[#F0F3EE] border-y border-[#F0F3EE]">
            {confirmedOrder.items.map((item) => {
              const matchedProd = products.find((prod) => prod.id === item.productId);
              return (
                <div key={item.productId} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
                      <ProductImage
                        product={
                          matchedProd ?? {
                            id: item.productId,
                            name: item.name,
                            brand: item.brand,
                            unit: item.unit,
                            category: 'Cooking essentials',
                            imageUrl: item.image,
                          }
                        }
                        size="xs"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[#17211B] truncate">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-xs text-[#526158]">
                        {item.unit} {item.rackLocation ? `· ${item.rackLocation}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold tabular-nums shrink-0">₹{item.price * item.quantity}</span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between text-base font-bold text-[#17211B]">
            <span>Total Paid ({confirmedOrder.paymentMethod})</span>
            <span className="tabular-nums">₹{confirmedOrder.total}</span>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('orders')}
              className="px-5 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold hover:bg-[#214E39]"
            >
              View All Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('catalogue')}
              className="px-5 py-2.5 rounded-xl border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:bg-[#F7F8F5]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateCheckoutForm({
      customerName,
      customerPhone,
      deliveryAddress,
      pincode,
    });
    if (!validation.valid) {
      setFieldErrors(validation.errors as Record<string, string>);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    const res = await placeOrder({
      customerName,
      customerPhone,
      deliveryAddress,
      pincode,
      deliverySlot,
      paymentMethod,
    });
    setSubmitting(false);

    if (!res.ok || !res.order) {
      setSubmitError(res.error || 'Could not place order.');
      return;
    }

    setOrderConfirmedId(res.order.id);
  };

  if (cartItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-[#17211B]">Nothing to check out yet</h1>
          <p className="text-sm text-[#526158] mt-1 mb-6">
            Add groceries from the catalogue or generate a dish cart first.
          </p>
          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className="px-5 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold"
          >
            Go to Dish2Cart AI
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#17211B]">Checkout</h1>
        <p className="text-sm text-[#526158] mt-1">
          Fulfilled from <strong>{activeStore.name}</strong> — simulated checkout deducts live store inventory.
        </p>
      </div>

      {!activeStore.inZone && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#991B1B]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>
              <strong>{activeStore.name}</strong> is outside our 10-minute delivery zone. Switch to an in-zone dark store to complete checkout.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveStoreId('store_indiranagar')}
            className="px-4 py-2 rounded-xl bg-[#2F6B4F] text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            Switch to Indiranagar #01
          </button>
        </div>
      )}

      {!user && (
        <div className="bg-white rounded-2xl border border-[#D9DFD5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#17211B]">
            Sign in with Google to sync orders to Firestore, or place a local session order below.
          </p>
          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="px-4 py-2 rounded-xl bg-[#2F6B4F] text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Sign In with Google
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white rounded-2xl border border-[#E3E7DF] p-6 sm:p-8 space-y-6"
          noValidate
        >
          <h2 className="font-display text-lg font-bold text-[#17211B]">Delivery Address</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-name" className="block text-xs font-semibold text-[#17211B] mb-1.5">
                Full Name
              </label>
              <input
                id="checkout-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              />
              {fieldErrors.customerName && (
                <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.customerName}</p>
              )}
            </div>

            <div>
              <label htmlFor="checkout-phone" className="block text-xs font-semibold text-[#17211B] mb-1.5">
                Mobile Number
              </label>
              <input
                id="checkout-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              />
              {fieldErrors.customerPhone && (
                <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.customerPhone}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="checkout-address" className="block text-xs font-semibold text-[#17211B] mb-1.5">
              Flat / House No., Street & Landmark
            </label>
            <textarea
              id="checkout-address"
              rows={2}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Flat 402, Palm Grove Apartments, 12th Main Indiranagar"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
            {fieldErrors.deliveryAddress && (
              <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.deliveryAddress}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-pincode" className="block text-xs font-semibold text-[#17211B] mb-1.5">
                PIN Code
              </label>
              <input
                id="checkout-pincode"
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="560038"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              />
              {fieldErrors.pincode && (
                <p className="text-xs text-[#B91C1C] mt-1">{fieldErrors.pincode}</p>
              )}
            </div>

            <div>
              <label htmlFor="checkout-slot" className="block text-xs font-semibold text-[#17211B] mb-1.5">
                Delivery Slot
              </label>
              <select
                id="checkout-slot"
                value={deliverySlot}
                onChange={(e) => setDeliverySlot(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
              >
                <option value={`Express (${activeStore.etaMins ?? 9} mins)`}>
                  Express ({activeStore.etaMins ?? 9} mins)
                </option>
                <option value="Evening (6:00 PM – 8:00 PM)">Evening (6:00 PM – 8:00 PM)</option>
                <option value="Tomorrow Morning (7:00 AM – 9:00 AM)">
                  Tomorrow Morning (7:00 AM – 9:00 AM)
                </option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#F0F3EE] space-y-3">
            <h2 className="font-display text-lg font-bold text-[#17211B]">Payment Method (Simulated)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['Demo UPI', 'Demo Card', 'Demo COD'] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    paymentMethod === method
                      ? 'border-[#2F6B4F] bg-[#EEF4F0]'
                      : 'border-[#D9DFD5] bg-white hover:bg-[#F7F8F5]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#17211B]">{method}</p>
                  <p className="text-xs text-[#526158] mt-0.5">
                    {method === 'Demo UPI'
                      ? 'GPay / PhonePe / Paytm'
                      : method === 'Demo Card'
                        ? 'Visa / Mastercard / RuPay'
                        : 'Cash / Pay on Delivery'}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {submitError && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !activeStore.inZone}
            className="w-full py-3.5 px-5 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Placing Order & Updating Store Stock...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Pay &amp; Place Order (₹{cartTotals.total})</span>
              </>
            )}
          </button>
        </form>

        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#17211B]">Order Summary</h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {cartItems.map((item) => {
              const p = products.find((prod) => prod.id === item.productId);
              if (!p) return null;
              return (
                <div key={item.productId} className="flex items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
                      <ProductImage product={p} size="xs" />
                    </div>
                    <span className="text-[#17211B] truncate pr-1">
                      {p.name} × {item.quantity}
                    </span>
                  </div>
                  <span className="tabular-nums font-semibold shrink-0">
                    ₹{p.price * item.quantity}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Coupon inside checkout summary */}
          <div className="pt-3 border-t border-[#F0F3EE]">
            {couponCode ? (
              <div className="p-2.5 rounded-xl bg-[#EEF4F0] border border-[#2F6B4F]/30 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#2F6B4F] inline-flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" />
                  {couponCode} (−₹{cartTotals.couponDiscount})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearCouponCode();
                    setCouponInput('');
                  }}
                  aria-label="Remove coupon"
                  className="text-[#526158] hover:text-[#B91C1C]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Coupon (FIRST50)"
                  aria-label="Enter promo coupon code"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-xs font-semibold uppercase"
                />
                <button
                  type="button"
                  onClick={() => applyCouponCode(couponInput || 'FIRST50')}
                  className="px-3 py-1.5 rounded-xl bg-[#17211B] text-white text-xs font-semibold"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[#F0F3EE] space-y-2 text-sm">
            <div className="flex justify-between text-[#526158]">
              <span>Subtotal</span>
              <span className="tabular-nums">₹{cartTotals.subtotal}</span>
            </div>
            {cartTotals.couponDiscount > 0 && (
              <div className="flex justify-between text-[#2F6B4F] font-semibold">
                <span>Coupon ({cartTotals.couponCode})</span>
                <span className="tabular-nums">−₹{cartTotals.couponDiscount}</span>
              </div>
            )}
            <div className="flex justify-between text-[#526158]">
              <span>Delivery fee</span>
              <span className="tabular-nums">
                {cartTotals.deliveryFee === 0 ? 'FREE' : `₹${cartTotals.deliveryFee}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#17211B] pt-2 border-t border-[#E3E7DF]">
              <span>Total</span>
              <span className="tabular-nums">₹{cartTotals.total}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

