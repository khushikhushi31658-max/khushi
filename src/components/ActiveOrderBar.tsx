import React, { useEffect, useState } from 'react';
import { ChevronRight, Clock, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { computeOrderEta } from '../utils/orderSupport.ts';

export const ActiveOrderBar: React.FC = () => {
  const { role, page, orders, navigate } = useApp();
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const activeOrder = orders.find(
    (o) =>
      o.status === 'out_for_delivery' ||
      o.status === 'packed_ready' ||
      o.status === 'picking' ||
      o.status === 'placed',
  );

  useEffect(() => {
    if (!activeOrder) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, [activeOrder?.id, activeOrder?.status]);

  if (!activeOrder || role !== 'customer' || page === 'orders' || page === 'checkout') {
    return null;
  }

  const eta = computeOrderEta(activeOrder, nowMs);

  return (
    <button
      type="button"
      onClick={() => navigate('orders')}
      data-testid="active-order-floating-bar"
      className="fixed bottom-5 right-5 z-40 max-w-xs w-[calc(100vw-2.5rem)] sm:w-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#17211B] hover:bg-[#213027] text-white shadow-xl border border-[#2F6B4F]/40 text-left transition-colors"
    >
      <span className="w-9 h-9 rounded-xl bg-[#2F6B4F] flex items-center justify-center shrink-0">
        <Truck className="w-4 h-4 text-white" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#F2A900] tabular-nums">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{eta.etaBadgeLabel}</span>
        </span>
        <span className="block text-[11px] text-[#DCE2D8] truncate">
          Order #{activeOrder.id} · {eta.distanceRemainingKm} km away
        </span>
      </span>
      <ChevronRight className="w-4 h-4 text-[#9BA89F] shrink-0" aria-hidden="true" />
    </button>
  );
};
