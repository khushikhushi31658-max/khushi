import type {
  AiTelemetryState,
  OrderItemSnapshot,
  OrderRecord,
  Product,
} from '../types.ts';

export function sortOrderItemsByRack(items: OrderItemSnapshot[]): OrderItemSnapshot[] {
  return [...items].sort((a, b) => {
    const rackA = (a.rackLocation || 'Z99').toLowerCase();
    const rackB = (b.rackLocation || 'Z99').toLowerCase();
    if (rackA !== rackB) return rackA.localeCompare(rackB);
    return a.name.localeCompare(b.name);
  });
}

export function calculatePickerRefundAdjustment(items: OrderItemSnapshot[]): number {
  let refund = 0;
  for (const item of items) {
    if (item.pickStatus === 'out_of_stock') {
      refund += item.price * item.quantity;
    }
  }
  return refund;
}

export function areAllPickerItemsHandled(items: OrderItemSnapshot[]): boolean {
  if (items.length === 0) return false;
  return items.every(
    (item) => item.pickStatus === 'picked' || item.pickStatus === 'out_of_stock',
  );
}

export function generateFourDigitOtp(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export interface ComputedTelemetryKpis {
  totalGmv: number;
  activeOrdersCount: number;
  avgDeliveryTimeMins: number;
  lowStockAlerts: Product[];
  outOfStockCount: number;
  cartAcceptanceRate: number; // percentage
  mappingPrecisionRate: number; // percentage (100 - wrong item rate)
  wrongItemRate: number; // percentage
  avgAiLatencySeconds: number;
  subAcceptanceRate: number; // percentage
  avgAiTimeToCartSeconds: number;
  avgManualTimeToCartSeconds: number;
}

export function computeDashboardKpis(
  products: Product[],
  orders: OrderRecord[],
  telemetry: AiTelemetryState,
): ComputedTelemetryKpis {
  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalGmv = validOrders.reduce(
    (sum, o) => sum + Math.max(0, o.total - (o.refundAmount ?? 0)),
    0,
  );
  const activeOrdersCount = orders.filter(
    (o) =>
      o.status === 'placed' ||
      o.status === 'picking' ||
      o.status === 'packed_ready' ||
      o.status === 'out_for_delivery',
  ).length;

  const avgDeliveryTimeMins =
    validOrders.length > 0
      ? Math.round(
          (validOrders.reduce((sum, o) => sum + (o.slaMinutes ?? 10), 0) / validOrders.length) *
            10,
        ) / 10
      : 9.8;

  const lowStockAlerts = products.filter((p) => p.stockCount <= 6);
  const outOfStockCount = products.filter((p) => !p.inStock || p.stockCount <= 0).length;

  const cartAcceptanceRate =
    telemetry.aiItemsSuggested > 0
      ? Math.round((telemetry.aiItemsAccepted / telemetry.aiItemsSuggested) * 1000) / 10
      : 87.5;

  const wrongItemRate =
    telemetry.aiItemsSuggested > 0
      ? Math.round((telemetry.wrongItemFlags / telemetry.aiItemsSuggested) * 1000) / 10
      : 3.6;

  const mappingPrecisionRate = Math.max(0, Math.round((100 - wrongItemRate) * 10) / 10);

  const avgAiLatencySeconds =
    telemetry.sessionsRun > 0
      ? Math.round((telemetry.totalLatencyMs / telemetry.sessionsRun / 1000) * 100) / 100
      : 1.15;

  const subAcceptanceRate =
    telemetry.subsOffered > 0
      ? Math.round((telemetry.subsAccepted / telemetry.subsOffered) * 1000) / 10
      : 83.3;

  const avgAiTimeToCartSeconds =
    telemetry.aiTimeToCartSeconds.length > 0
      ? Math.round(
          telemetry.aiTimeToCartSeconds.reduce((a, b) => a + b, 0) /
            telemetry.aiTimeToCartSeconds.length,
        )
      : 48;

  const avgManualTimeToCartSeconds =
    telemetry.manualTimeToCartSeconds.length > 0
      ? Math.round(
          telemetry.manualTimeToCartSeconds.reduce((a, b) => a + b, 0) /
            telemetry.manualTimeToCartSeconds.length,
        )
      : 204;

  return {
    totalGmv,
    activeOrdersCount,
    avgDeliveryTimeMins,
    lowStockAlerts,
    outOfStockCount,
    cartAcceptanceRate,
    mappingPrecisionRate,
    wrongItemRate,
    avgAiLatencySeconds,
    subAcceptanceRate,
    avgAiTimeToCartSeconds,
    avgManualTimeToCartSeconds,
  };
}

export function validateCouponCode(
  code: string,
  subtotal: number,
): { valid: boolean; normalizedCode: string; discount: number; message: string } {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, normalizedCode: '', discount: 0, message: 'Enter a coupon code.' };
  }
  if (normalized === 'FIRST50') {
    if (subtotal < 99) {
      return {
        valid: false,
        normalizedCode: normalized,
        discount: 0,
        message: 'Add at least ₹99 of groceries to apply FIRST50.',
      };
    }
    return {
      valid: true,
      normalizedCode: 'FIRST50',
      discount: Math.min(50, subtotal),
      message: 'FIRST50 applied — ₹50 instant savings!',
    };
  }
  return {
    valid: false,
    normalizedCode: normalized,
    discount: 0,
    message: 'Invalid coupon code. Try FIRST50 for ₹50 off.',
  };
}
