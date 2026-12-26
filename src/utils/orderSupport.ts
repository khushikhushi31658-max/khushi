import type {
  OrderItemSnapshot,
  OrderRecord,
  OrderStatus,
  ReturnRequest,
  ReturnRequestItem,
  ReturnStatus,
  SupportTicketCategory,
} from '../types.ts';

export const RETURN_WINDOW_HOURS = 48;

export const RETURN_REASONS = [
  'Damaged or leaked packaging',
  'Expired or spoiled item',
  'Missing item from bag',
  'Wrong item delivered',
  'Quality not as expected',
  'Changed my mind',
] as const;

export const SUPPORT_CATEGORIES: SupportTicketCategory[] = [
  'Delivery & Tracking',
  'Returns & Refunds',
  'Missing or Damaged Item',
  'Payments & Coupons',
  'AI Dish-to-Cart',
  'Other',
];

export const RETURN_STATUS_STEPS: Array<{
  key: ReturnStatus;
  label: string;
  description: string;
}> = [
  {
    key: 'requested',
    label: 'Return Requested',
    description: 'We received your request and are reviewing the items.',
  },
  {
    key: 'pickup_scheduled',
    label: 'Pickup Scheduled',
    description: 'An EV rider will arrive from your local dark store.',
  },
  {
    key: 'picked_up',
    label: 'Picked Up',
    description: 'Returned items collected and verified by rider.',
  },
  {
    key: 'refund_initiated',
    label: 'Refund Initiated',
    description: 'Refund is being processed to your chosen method.',
  },
  {
    key: 'refunded',
    label: 'Refunded',
    description: 'Full eligible refund has been credited.',
  },
];

export interface HelpFaqItem {
  id: string;
  category: SupportTicketCategory;
  question: string;
  answer: string;
}

export const HELP_FAQS: HelpFaqItem[] = [
  {
    id: 'faq-eta',
    category: 'Delivery & Tracking',
    question: 'How do I check how many minutes my order will take to arrive?',
    answer:
      'Open the Orders tab or tap the live delivery bar at the bottom of the screen to see a minute-by-minute countdown, exact estimated arrival clock time, distance remaining, and live EV rider location from your local dark store.',
  },
  {
    id: 'faq-otp',
    category: 'Delivery & Tracking',
    question: 'Why do I need a 4-digit Delivery OTP?',
    answer:
      'Every order includes a unique 4-digit Delivery OTP visible on your live tracking card. Share it with your delivery partner at the door so your groceries are handed over safely to the right person.',
  },
  {
    id: 'faq-late',
    category: 'Delivery & Tracking',
    question: 'What if my order is delayed past the estimated minutes?',
    answer:
      'Traffic or store rush can occasionally add a few minutes. You can follow the rider live on the route map, reach out to the rider directly from the tracking card, or raise a quick ticket here linked to your order ID.',
  },
  {
    id: 'faq-return-how',
    category: 'Returns & Refunds',
    question: 'How do I return an order or get a refund?',
    answer:
      'Go to Orders (or the Returns section below) and click "Return / Refund" on any delivered order. Select the items and quantities to return, pick a reason, choose Wallet (instant) or Original Payment (2–3 business days), and confirm.',
  },
  {
    id: 'faq-return-window',
    category: 'Returns & Refunds',
    question: 'What is the return window for fresh groceries and packaged items?',
    answer:
      'You can request a return or refund within 48 hours of delivery. Damaged, expired, spoiled, or wrong items are prioritized for free reverse pickup or instant refund.',
  },
  {
    id: 'faq-refund-time',
    category: 'Returns & Refunds',
    question: 'How long do refunds take to reach me?',
    answer:
      'Dish2Cart Wallet refunds credit instantly once approved. Original payment refunds (UPI / Card) usually reflect in 2–3 business days depending on your bank.',
  },
  {
    id: 'faq-missing',
    category: 'Missing or Damaged Item',
    question: 'An item in my bag was damaged or missing — what should I do?',
    answer:
      'If an item went out of stock during packing, we automatically refund it (marked "Refunded" on your order card). If something arrived damaged or missing after delivery, use "Return / Refund" on that order or submit a ticket with the item name.',
  },
  {
    id: 'faq-coupon',
    category: 'Payments & Coupons',
    question: 'How do I apply the FIRST50 coupon?',
    answer:
      'Add at least ₹99 worth of groceries to your cart, open the Cart Drawer or Checkout page, enter FIRST50, and click Apply to receive ₹50 off immediately.',
  },
  {
    id: 'faq-ai',
    category: 'AI Dish-to-Cart',
    question: 'How does Dish2Cart AI pick quantities and substitutes?',
    answer:
      'Tell Dish2Cart AI any dish and serving count in English or Hinglish. It matches in-stock SKUs to the closest pack size, flags pantry staples you may already have, and always asks for your approval before swapping out-of-stock items.',
  },
  {
    id: 'faq-cancel',
    category: 'Delivery & Tracking',
    question: 'Can I cancel my order after placing it?',
    answer:
      'Yes, you can cancel directly from the Orders page while the order status is still "Placed" before our store team starts picking your bag.',
  },
];

export interface OrderEtaSnapshot {
  stageIndex: number;
  etaMinutes: number;
  remainingSeconds: number;
  countdownFormatted: string;
  arrivalClockLabel: string;
  distanceTotalKm: number;
  distanceRemainingKm: number;
  riderProgress: number; // 0..1 along route
  statusHeadline: string;
  etaBadgeLabel: string;
  isDelayed: boolean;
}

const STAGE_ORDER: OrderStatus[] = [
  'placed',
  'picking',
  'packed_ready',
  'out_for_delivery',
  'delivered',
];

function formatClockTime(timestampMs: number): string {
  try {
    return new Date(timestampMs).toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function computeOrderEta(order: OrderRecord, nowMs: number): OrderEtaSnapshot {
  const slaMinutes = Math.max(1, order.slaMinutes ?? 10);
  const createdMs = new Date(order.createdAtIso).getTime();
  const safeCreatedMs = Number.isFinite(createdMs) ? createdMs : nowMs;
  const targetMs = safeCreatedMs + slaMinutes * 60 * 1000;
  const rawRemainingSec = Math.floor((targetMs - nowMs) / 1000);
  const isActive = order.status !== 'delivered' && order.status !== 'cancelled';
  const remainingSeconds = isActive ? Math.max(0, rawRemainingSec) : 0;
  const isDelayed = isActive && rawRemainingSec <= 0;

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const countdownFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const etaMinutes = isActive ? Math.max(1, Math.ceil(remainingSeconds / 60)) : 0;

  const stageIndex = Math.max(0, STAGE_ORDER.indexOf(order.status));
  const distanceTotalKm = Math.max(0.4, Math.round((order.riderDistanceKm ?? 1.6) * 10) / 10);

  // Progress along route curve smoothly interpolates during out_for_delivery
  let riderProgress = 0.06;
  if (order.status === 'placed') {
    riderProgress = 0.06;
  } else if (order.status === 'picking') {
    riderProgress = 0.1;
  } else if (order.status === 'packed_ready') {
    riderProgress = 0.16;
  } else if (order.status === 'out_for_delivery') {
    const elapsedFraction = Math.min(1, Math.max(0, (nowMs - safeCreatedMs) / (slaMinutes * 60 * 1000)));
    riderProgress = Math.min(0.92, Math.max(0.28, 0.25 + elapsedFraction * 0.67));
  } else if (order.status === 'delivered') {
    riderProgress = 1;
  }

  const distanceRemainingKm =
    order.status === 'delivered'
      ? 0
      : Math.max(0.1, Math.round(distanceTotalKm * (1 - riderProgress) * 10) / 10);

  let statusHeadline = 'Order received at dark store';
  if (order.status === 'picking') statusHeadline = 'Picker is collecting your groceries';
  if (order.status === 'packed_ready') statusHeadline = 'Bag sealed · Rider assigned for pickup';
  if (order.status === 'out_for_delivery') {
    statusHeadline = isDelayed
      ? 'Rider is almost at your gate'
      : `Rider is ${distanceRemainingKm} km away · On the way`;
  }
  if (order.status === 'delivered') statusHeadline = 'Delivered safely to your doorstep';
  if (order.status === 'cancelled') statusHeadline = 'Order cancelled';

  const arrivalMs = isDelayed ? nowMs + 2 * 60 * 1000 : targetMs;
  const arrivalClockLabel =
    order.status === 'delivered' ? 'Delivered' : isDelayed ? 'Arriving shortly' : `By ${formatClockTime(arrivalMs)}`;

  const etaBadgeLabel =
    order.status === 'delivered'
      ? 'Delivered'
      : order.status === 'cancelled'
        ? 'Cancelled'
        : isDelayed
          ? 'Arriving in ~2 mins'
          : `Arriving in ${etaMinutes} ${etaMinutes === 1 ? 'min' : 'mins'}`;

  return {
    stageIndex,
    etaMinutes,
    remainingSeconds,
    countdownFormatted,
    arrivalClockLabel,
    distanceTotalKm,
    distanceRemainingKm,
    riderProgress,
    statusHeadline,
    etaBadgeLabel,
    isDelayed,
  };
}

export function isOrderReturnEligible(order: OrderRecord, nowMs = Date.now()): boolean {
  if (order.status !== 'delivered') return false;
  if (order.returnRequest) return false;
  const createdMs = new Date(order.createdAtIso).getTime();
  if (!Number.isFinite(createdMs)) return true;
  if (order.isDemoOrder) return true;
  const ageHours = (nowMs - createdMs) / (1000 * 60 * 60);
  return ageHours <= RETURN_WINDOW_HOURS;
}

export function calculateReturnRefund(
  orderItems: OrderItemSnapshot[],
  selectedQuantities: Record<string, number>,
): { items: ReturnRequestItem[]; refundAmount: number; totalUnits: number } {
  const items: ReturnRequestItem[] = [];
  let refundAmount = 0;
  let totalUnits = 0;

  for (const item of orderItems) {
    if (item.pickStatus === 'out_of_stock') continue;
    const requestedQty = Math.floor(selectedQuantities[item.productId] ?? 0);
    const clampedQty = Math.max(0, Math.min(item.quantity, requestedQty));
    if (clampedQty <= 0) continue;
    items.push({
      productId: item.productId,
      name: item.name,
      quantity: clampedQty,
      price: item.price,
    });
    refundAmount += item.price * clampedQty;
    totalUnits += clampedQty;
  }

  return { items, refundAmount, totalUnits };
}

export function buildReturnRequest(params: {
  orderItems: OrderItemSnapshot[];
  selectedQuantities: Record<string, number>;
  reason: string;
  note?: string;
  refundMethod: 'Original Payment' | 'Dish2Cart Wallet';
  nowIso?: string;
}): { ok: boolean; request?: ReturnRequest; error?: string } {
  const reason = params.reason.trim();
  if (!reason || reason.length < 3 || reason.length > 120) {
    return { ok: false, error: 'Please select a valid reason for returning the order.' };
  }
  const { items, refundAmount } = calculateReturnRefund(
    params.orderItems,
    params.selectedQuantities,
  );
  if (items.length === 0 || refundAmount <= 0) {
    return { ok: false, error: 'Select at least one item to return.' };
  }
  const cleanNote = (params.note ?? '').trim().slice(0, 300);
  return {
    ok: true,
    request: {
      status: 'requested',
      reason,
      ...(cleanNote ? { note: cleanNote } : {}),
      refundMethod: params.refundMethod,
      items,
      refundAmount,
      requestedAtIso: params.nowIso ?? new Date().toISOString(),
      pickupEtaMins: params.refundMethod === 'Dish2Cart Wallet' ? 12 : 18,
    },
  };
}

export function filterHelpFaqs(query: string, category: SupportTicketCategory | 'All'): HelpFaqItem[] {
  const norm = query.trim().toLowerCase();
  return HELP_FAQS.filter((faq) => {
    if (category !== 'All' && faq.category !== category) return false;
    if (!norm) return true;
    return (
      faq.question.toLowerCase().includes(norm) ||
      faq.answer.toLowerCase().includes(norm) ||
      faq.category.toLowerCase().includes(norm)
    );
  });
}

export function validateSupportTicket(input: {
  subject: string;
  message: string;
  category: SupportTicketCategory;
  orderId?: string;
}): { valid: boolean; errors: Partial<Record<'subject' | 'message', string>> } {
  const errors: Partial<Record<'subject' | 'message', string>> = {};
  const subj = input.subject.trim();
  const msg = input.message.trim();

  if (subj.length < 4 || subj.length > 120) {
    errors.subject = 'Please enter a short summary (4–120 characters).';
  }
  if (msg.length < 10 || msg.length > 800) {
    errors.message = 'Please describe your issue in 10–800 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function getReturnStatusStepIndex(status: ReturnStatus): number {
  const idx = RETURN_STATUS_STEPS.findIndex((s) => s.key === status);
  return idx >= 0 ? idx : 0;
}
