import React, { useMemo, useState } from 'react';
import { AlertCircle, Minus, Plus, RotateCcw, ShieldCheck, X } from 'lucide-react';
import type { OrderRecord, Product } from '../types.ts';
import { ProductImage } from './ProductImage.tsx';
import {
  buildReturnRequest,
  calculateReturnRefund,
  RETURN_REASONS,
} from '../utils/orderSupport.ts';

interface ReturnOrderModalProps {
  order: OrderRecord;
  products: Product[];
  onClose: () => void;
  onSubmit: (orderId: string, request: NonNullable<OrderRecord['returnRequest']>) => Promise<void>;
}

export const ReturnOrderModal: React.FC<ReturnOrderModalProps> = ({
  order,
  products,
  onClose,
  onSubmit,
}) => {
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const item of order.items) {
      if (item.pickStatus !== 'out_of_stock') {
        initial[item.productId] = item.quantity;
      }
    }
    return initial;
  });
  const [reason, setReason] = useState<string>(RETURN_REASONS[0]);
  const [refundMethod, setRefundMethod] = useState<'Dish2Cart Wallet' | 'Original Payment'>(
    'Dish2Cart Wallet',
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const refundCalc = useMemo(
    () => calculateReturnRefund(order.items, selectedQty),
    [order.items, selectedQty],
  );

  const toggleItem = (productId: string, maxQty: number) => {
    setSelectedQty((prev) => ({
      ...prev,
      [productId]: (prev[productId] ?? 0) > 0 ? 0 : maxQty,
    }));
    setError(null);
  };

  const adjustQty = (productId: string, nextQty: number, maxQty: number) => {
    const clamped = Math.max(0, Math.min(maxQty, nextQty));
    setSelectedQty((prev) => ({ ...prev, [productId]: clamped }));
    setError(null);
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    const built = buildReturnRequest({
      orderItems: order.items,
      selectedQuantities: selectedQty,
      reason,
      note,
      refundMethod,
    });
    if (!built.ok || !built.request) {
      setError(built.error || 'Please review your return selection.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(order.id, built.request);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit return request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17211B]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
    >
      <div className="bg-white rounded-2xl border border-[#E3E7DF] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E3E7DF] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2F6B4F]">
              Return &amp; Refund Request
            </p>
            <h2 id="return-modal-title" className="font-display text-lg font-extrabold text-[#17211B]">
              Order #{order.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close return order modal"
            className="p-2 rounded-xl hover:bg-[#F7F8F5] text-[#526158]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmReturn} className="overflow-y-auto px-6 py-5 space-y-5 flex-1">
          {/* Select items */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-[#526158]">
                1. Select items to return
              </p>
              <span className="text-xs font-semibold text-[#2F6B4F] tabular-nums">
                {refundCalc.totalUnits} unit{refundCalc.totalUnits === 1 ? '' : 's'} selected
              </span>
            </div>

            <div className="divide-y divide-[#F0F3EE] border border-[#E3E7DF] rounded-xl overflow-hidden">
              {order.items
                .filter((i) => i.pickStatus !== 'out_of_stock')
                .map((item) => {
                  const qty = selectedQty[item.productId] ?? 0;
                  const checked = qty > 0;
                  const matchedProd = products.find((p) => p.id === item.productId);
                  return (
                    <div
                      key={item.productId}
                      className={`p-3 flex items-center justify-between gap-3 transition-colors ${
                        checked ? 'bg-[#F7FAF8]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(item.productId, item.quantity)}
                          aria-label={`Select ${item.name} for return`}
                          className="w-4 h-4 accent-[#2F6B4F] shrink-0 cursor-pointer"
                        />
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
                          <p className="text-xs font-semibold text-[#17211B] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#526158] tabular-nums">
                            {item.unit} · ₹{item.price} each (Ordered {item.quantity})
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustQty(item.productId, qty - 1, item.quantity)}
                          aria-label={`Decrease return quantity for ${item.name}`}
                          className="w-7 h-7 rounded-lg border border-[#D9DFD5] bg-white flex items-center justify-center text-[#17211B] hover:bg-[#F7F8F5]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold tabular-nums">{qty}</span>
                        <button
                          type="button"
                          onClick={() => adjustQty(item.productId, qty + 1, item.quantity)}
                          aria-label={`Increase return quantity for ${item.name}`}
                          className="w-7 h-7 rounded-lg border border-[#D9DFD5] bg-white flex items-center justify-center text-[#17211B] hover:bg-[#F7F8F5]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Return reason */}
          <div className="space-y-2">
            <label htmlFor="return-reason-select" className="block text-xs font-bold uppercase tracking-wide text-[#526158]">
              2. Reason for return
            </label>
            <select
              id="return-reason-select"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setError(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm text-[#17211B] focus:outline-none focus:border-[#2F6B4F]"
            >
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Refund method */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#526158]">
              3. Refund destination
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'Dish2Cart Wallet',
                    desc: 'Instant credit upon pickup approval',
                  },
                  {
                    id: 'Original Payment',
                    desc: `${order.paymentMethod} · 2–3 business days`,
                  },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setRefundMethod(option.id)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    refundMethod === option.id
                      ? 'border-[#2F6B4F] bg-[#EEF4F0]'
                      : 'border-[#D9DFD5] bg-white hover:bg-[#F7F8F5]'
                  }`}
                >
                  <p className="text-xs font-bold text-[#17211B]">{option.id}</p>
                  <p className="text-[11px] text-[#526158] mt-0.5">{option.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Optional note */}
          <div className="space-y-1.5">
            <label htmlFor="return-note-input" className="block text-xs font-semibold text-[#17211B]">
              Additional details (optional)
            </label>
            <textarea
              id="return-note-input"
              rows={2}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Milk pouch seal was open when delivered..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm focus:outline-none focus:border-[#2F6B4F]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-semibold text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer summary */}
          <div className="pt-4 border-t border-[#E3E7DF] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#526158] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#2F6B4F]" />
                Estimated refund
              </span>
              <span
                data-testid="return-refund-total"
                className="font-display text-xl font-extrabold text-[#17211B] tabular-nums"
              >
                ₹{refundCalc.refundAmount}
              </span>
            </div>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#D9DFD5] text-xs font-semibold text-[#17211B] hover:bg-[#F7F8F5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || refundCalc.refundAmount <= 0}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Confirm Return Request'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
