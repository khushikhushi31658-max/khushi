import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import {
  calculateCartTotals,
  FREE_DELIVERY_THRESHOLD,
  mergeCartItems,
  STANDARD_DELIVERY_FEE,
  validateCheckoutForm,
} from './cartLogic.ts';

test('cart totals compute subtotal, savings, and delivery fee threshold accurately', () => {
  const cheapCart = [{ productId: 'prod_red_onions', quantity: 2 }]; // 2 * 48 = 96
  const lowTotals = calculateCartTotals(cheapCart, INITIAL_PRODUCTS);
  assert.equal(lowTotals.subtotal, 96);
  assert.equal(lowTotals.deliveryFee, STANDARD_DELIVERY_FEE);
  assert.equal(lowTotals.total, 96 + STANDARD_DELIVERY_FEE);
  assert.equal(lowTotals.amountToFreeDelivery, FREE_DELIVERY_THRESHOLD - 96);

  const freeCart = [{ productId: 'prod_desi_ghee', quantity: 1 }]; // 345 >= 299
  const freeTotals = calculateCartTotals(freeCart, INITIAL_PRODUCTS);
  assert.equal(freeTotals.subtotal, 345);
  assert.equal(freeTotals.deliveryFee, 0);
  assert.equal(freeTotals.total, 345);
  assert.equal(freeTotals.amountToFreeDelivery, 0);
});

test('mergeCartItems aggregates quantities cleanly up to 99', () => {
  const merged = mergeCartItems(
    [{ productId: 'prod_red_onions', quantity: 1 }],
    [
      { productId: 'prod_red_onions', quantity: 2, addedFromDish: 'Biryani' },
      { productId: 'prod_fresh_milk', quantity: 1, addedFromDish: 'Biryani' },
    ],
  );
  assert.equal(merged.length, 2);
  assert.equal(merged.find((i) => i.productId === 'prod_red_onions')?.quantity, 3);
  assert.equal(merged.find((i) => i.productId === 'prod_red_onions')?.addedFromDish, 'Biryani');
});

test('checkout form validation rejects invalid inputs', () => {
  const invalid = validateCheckoutForm({
    customerName: 'A',
    customerPhone: '123',
    deliveryAddress: 'Home',
    pincode: '12',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.customerName);
  assert.ok(invalid.errors.customerPhone);
  assert.ok(invalid.errors.deliveryAddress);
  assert.ok(invalid.errors.pincode);

  const valid = validateCheckoutForm({
    customerName: 'Aarav Sharma',
    customerPhone: '9876543210',
    deliveryAddress: 'Flat 402, Indiranagar 12th Main, Bengaluru',
    pincode: '560038',
  });
  assert.equal(valid.valid, true);
});
