import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Package, RotateCcw, Undo2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { LiveOrderTracker } from '../components/LiveOrderTracker.tsx';
import { ReturnOrderModal } from '../components/ReturnOrderModal.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import type { OrderRecord } from '../types.ts';
import {
  getReturnStatusStepIndex,
  isOrderReturnEligible,
  RETURN_STATUS_STEPS,
} from '../utils/orderSupport.ts';

export const OrdersPage: React.FC = () => {
  const {
    orders,
    products,
    user,
    addBulkToCart,
    updateOrderStatus,
    submitOrderReturn,
    openHelpForOrder,
    setCartDrawerOpen,
    navigate,
  } = useApp();
  const [returnTargetOrder, setReturnTargetOrder] = useState<OrderRecord | null>(null);

  const handleReorder = async (orderIdx: number) => {
    const order = orders[orderIdx];
    if (!order) return;
    await addBulkToCart(
      order.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })),
    );
    setCartDrawerOpen(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#17211B]">Live Orders &amp; History</h1>
          <p className="text-sm text-[#526158] mt-1">
            {user
              ? 'Showing live orders synced with your Dish2Cart account.'
              : 'Live order tracking from dark-store packing to doorstep delivery.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('help')}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-white border border-[#E3E7DF] hover:border-[#2F6B4F] text-xs font-semibold text-[#17211B] inline-flex items-center gap-1.5 transition-colors"
        >
          <HelpCircle className="w-4 h-4 text-[#2F6B4F]" aria-hidden="true" />
          <span>Help Center</span>
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-12 text-center">
          <Package className="w-10 h-10 text-[#9BA89F] mx-auto mb-3" />
          <h2 className="font-display text-xl font-bold text-[#17211B]">No orders placed yet</h2>
          <p className="text-sm text-[#526158] mt-1 mb-6">
            Try generating a recipe cart with Dish2Cart AI and placing a demo order at checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className="px-5 py-2.5 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold"
          >
            Start with Dish2Cart AI
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order, idx) => {
            const returnEligible = isOrderReturnEligible(order);
            const activeReturn = order.returnRequest;
            const returnStepIdx = activeReturn ? getReturnStatusStepIndex(activeReturn.status) : -1;

            return (
              <article
                key={order.id}
                data-testid={`order-card-${order.id}`}
                className="bg-white rounded-2xl border border-[#E3E7DF] p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F0F3EE]">
                  <div>
                    <p className="text-xs text-[#526158] tabular-nums">
                      Order #{order.id} <span aria-hidden="true">·</span>{' '}
                      {order.darkStoreName || 'Indiranagar Dark Store #01'}{' '}
                      <span aria-hidden="true">·</span> {order.paymentMethod}
                    </p>
                    <p className="font-display text-base font-bold text-[#17211B] mt-0.5 capitalize">
                      {order.orderType || 'Standard Order'} — {order.status.replace(/_/g, ' ')}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-lg font-extrabold text-[#17211B] tabular-nums mr-1">
                      ₹{order.total}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleReorder(idx)}
                      className="px-3.5 py-2 rounded-xl bg-[#EEF4F0] hover:bg-[#2F6B4F] text-[#2F6B4F] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reorder</span>
                    </button>
                    {returnEligible && (
                      <button
                        type="button"
                        data-testid={`return-order-btn-${order.id}`}
                        onClick={() => setReturnTargetOrder(order)}
                        className="px-3.5 py-2 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#9A5520] border border-[#FDE68A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>Return / Refund</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openHelpForOrder(order.id)}
                      className="px-3 py-2 rounded-xl border border-[#D9DFD5] hover:bg-[#F7F8F5] text-xs font-semibold text-[#526158] hover:text-[#17211B] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Need Help?</span>
                    </button>
                    {order.status === 'placed' && (
                      <button
                        type="button"
                        onClick={() => void updateOrderStatus(order.id, 'cancelled')}
                        className="px-3 py-2 rounded-xl border border-[#FCA5A5] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {order.status !== 'cancelled' && <LiveOrderTracker order={order} />}

                {/* Return & Refund Status Tracker */}
                {activeReturn && (
                  <div
                    data-testid={`return-status-${order.id}`}
                    className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/70 p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#9A5520]">
                          Return &amp; Refund Status · {activeReturn.refundMethod}
                        </p>
                        <p className="text-sm font-bold text-[#17211B] mt-0.5">
                          {activeReturn.reason} — Estimated Refund ₹{activeReturn.refundAmount}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-[#FDE68A] text-[11px] font-bold text-[#9A5520] capitalize self-start sm:self-auto">
                        {activeReturn.status.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {RETURN_STATUS_STEPS.map((step, stepIdx) => {
                        const done = stepIdx <= returnStepIdx;
                        const current = stepIdx === returnStepIdx;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-lg px-2.5 py-2 border text-left ${
                              current
                                ? 'bg-[#2F6B4F] border-[#2F6B4F] text-white'
                                : done
                                  ? 'bg-[#EEF4F0] border-[#CFE0D5] text-[#2F6B4F]'
                                  : 'bg-white border-[#E3E7DF] text-[#7D8A82]'
                            }`}
                          >
                            <p className="text-[11px] font-bold inline-flex items-center gap-1 leading-tight">
                              {done && <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />}
                              <span>{step.label}</span>
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-xs text-[#526158] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Returning:{' '}
                        {activeReturn.items.map((it) => `${it.name} × ${it.quantity}`).join(', ')}
                      </span>
                      {activeReturn.status === 'requested' && activeReturn.pickupEtaMins && (
                        <span className="font-semibold text-[#9A5520]">
                          Pickup ETA ~{activeReturn.pickupEtaMins} mins
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#526158]">
                  {order.items.map((item) => {
                    const matchedProd = products.find((prod) => prod.id === item.productId);
                    return (
                      <div key={item.productId} className="flex items-center justify-between gap-2.5 pr-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-md overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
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
                          <span className="truncate">
                            {item.name} × {item.quantity}
                            {item.pickStatus === 'out_of_stock' && (
                              <span className="ml-1.5 text-[#B45309] font-semibold">(Refunded)</span>
                            )}
                          </span>
                        </div>
                        <span className="tabular-nums font-medium text-[#17211B] shrink-0">
                          ₹{item.price * item.quantity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {returnTargetOrder && (
        <ReturnOrderModal
          order={returnTargetOrder}
          products={products}
          onClose={() => setReturnTargetOrder(null)}
          onSubmit={async (orderId, request) => {
            await submitOrderReturn(orderId, request);
          }}
        />
      )}
    </div>
  );
};

