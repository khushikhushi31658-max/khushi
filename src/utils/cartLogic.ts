import type { CartItem, Product } from '../types.ts';

import { validateCouponCode } from './quickCommerceOps.ts';

export const FREE_DELIVERY_THRESHOLD = 299;
export const STANDARD_DELIVERY_FEE = 29;
export const HANDLING_FEE = 0;

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  savings: number;
  deliveryFee: number;
  amountToFreeDelivery: number;
  couponCode: string | null;
  couponDiscount: number;
  total: number;
}

export function calculateCartTotals(
  cartItems: CartItem[],
  products: Product[],
  couponCode?: string | null,
): CartTotals {
  let itemCount = 0;
  let subtotal = 0;
  let mrpTotal = 0;

  for (const item of cartItems) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || item.quantity <= 0) continue;
    itemCount += item.quantity;
    subtotal += product.price * item.quantity;
    mrpTotal += Math.max(product.mrp, product.price) * item.quantity;
  }

  const savings = Math.max(0, mrpTotal - subtotal);
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const amountToFreeDelivery =
    subtotal === 0 ? FREE_DELIVERY_THRESHOLD : Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  const couponCheck = couponCode ? validateCouponCode(couponCode, subtotal) : null;
  const couponDiscount = couponCheck?.valid ? couponCheck.discount : 0;
  const appliedCode = couponCheck?.valid ? couponCheck.normalizedCode : null;

  const total = Math.max(0, subtotal - couponDiscount) + deliveryFee;

  return {
    itemCount,
    subtotal,
    mrpTotal,
    savings,
    deliveryFee,
    amountToFreeDelivery,
    couponCode: appliedCode,
    couponDiscount,
    total,
  };
}

export function mergeCartItems(existing: CartItem[], incoming: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of existing) {
    map.set(item.productId, { ...item });
  }
  for (const item of incoming) {
    const prev = map.get(item.productId);
    if (prev) {
      map.set(item.productId, {
        ...prev,
        quantity: Math.min(99, prev.quantity + item.quantity),
        addedFromDish: item.addedFromDish ?? prev.addedFromDish,
        substitutedFor: item.substitutedFor ?? prev.substitutedFor,
      });
    } else {
      map.set(item.productId, {
        ...item,
        quantity: Math.max(1, Math.min(99, item.quantity)),
      });
    }
  }
  return Array.from(map.values());
}

export interface CheckoutFormInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  pincode: string;
}

export interface CheckoutValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof CheckoutFormInput, string>>;
}

export function validateCheckoutForm(input: CheckoutFormInput): CheckoutValidationResult {
  const errors: Partial<Record<keyof CheckoutFormInput, string>> = {};

  if (!input.customerName || input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter a recipient name (at least 2 characters).';
  }
  const cleanPhone = (input.customerPhone || '').replace(/[\s\-+()]/g, '');
  if (!/^\d{10,13}$/.test(cleanPhone)) {
    errors.customerPhone = 'Enter a valid 10-digit mobile number.';
  }
  if (!input.deliveryAddress || input.deliveryAddress.trim().length < 8) {
    errors.deliveryAddress = 'Enter house/flat number, street, and landmark.';
  }
  if (!/^\d{6}$/.test((input.pincode || '').trim())) {
    errors.pincode = 'Enter a valid 6-digit Indian PIN code.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
