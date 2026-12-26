import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInitialDemoOrders } from '../data/darkStores.ts';
import {
  buildReturnRequest,
  calculateReturnRefund,
  computeOrderEta,
  filterHelpFaqs,
  isOrderReturnEligible,
  validateSupportTicket,
} from './orderSupport.ts';

test('computeOrderEta calculates minutes left, countdown, distance and smooth progress', () => {
  const baseOrder = buildInitialDemoOrders()[0];
  const createdMs = new Date(baseOrder.createdAtIso).getTime();

  const snapshot = computeOrderEta(
    { ...baseOrder, status: 'out_for_delivery', slaMinutes: 10, riderDistanceKm: 2.0 },
    createdMs + 4 * 60 * 1000,
  );

  assert.equal(snapshot.etaMinutes, 6);
  assert.equal(snapshot.countdownFormatted, '06:00');
  assert.equal(snapshot.etaBadgeLabel, 'Arriving in 6 mins');
  assert.equal(snapshot.isDelayed, false);
  assert.ok(snapshot.riderProgress > 0.3 && snapshot.riderProgress < 0.9);
  assert.ok(snapshot.distanceRemainingKm > 0 && snapshot.distanceRemainingKm < 2.0);
});

test('computeOrderEta marks overdue active orders cleanly without negative countdown', () => {
  const baseOrder = buildInitialDemoOrders()[0];
  const createdMs = new Date(baseOrder.createdAtIso).getTime();

  const snapshot = computeOrderEta(
    { ...baseOrder, status: 'out_for_delivery', slaMinutes: 9 },
    createdMs + 15 * 60 * 1000,
  );

  assert.equal(snapshot.countdownFormatted, '00:00');
  assert.equal(snapshot.isDelayed, true);
  assert.equal(snapshot.etaBadgeLabel, 'Arriving in ~2 mins');
});

test('return eligibility and refund math validate delivered orders accurately', () => {
  const orders = buildInitialDemoOrders();
  const activeOrder = orders.find((o) => o.status === 'out_for_delivery')!;
  const deliveredOrder = orders.find((o) => o.status === 'delivered')!;

  assert.equal(isOrderReturnEligible(activeOrder), false);
  assert.equal(isOrderReturnEligible(deliveredOrder), true);

  const calc = calculateReturnRefund(deliveredOrder.items, {
    prod_fresh_milk: 1,
    prod_kissan_jam: 2, // clamped to 1
  });
  assert.equal(calc.totalUnits, 2);
  assert.equal(calc.refundAmount, 68 + 165);

  const req = buildReturnRequest({
    orderItems: deliveredOrder.items,
    selectedQuantities: { prod_fresh_milk: 2 },
    reason: 'Damaged or leaked packaging',
    note: 'Leaked near the cap',
    refundMethod: 'Dish2Cart Wallet',
  });
  assert.equal(req.ok, true);
  assert.equal(req.request?.refundAmount, 136);
  assert.equal(req.request?.status, 'requested');

  const emptyReq = buildReturnRequest({
    orderItems: deliveredOrder.items,
    selectedQuantities: {},
    reason: 'Changed my mind',
    refundMethod: 'Original Payment',
  });
  assert.equal(emptyReq.ok, false);
});

test('help FAQ filtering and support ticket validation work cleanly', () => {
  const allFaqs = filterHelpFaqs('', 'All');
  assert.ok(allFaqs.length >= 8);

  const returnFaqs = filterHelpFaqs('refund', 'Returns & Refunds');
  assert.ok(returnFaqs.length >= 2);

  const invalid = validateSupportTicket({
    subject: 'Hi',
    message: 'Too short',
    category: 'Delivery & Tracking',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.subject);
  assert.ok(invalid.errors.message);

  const valid = validateSupportTicket({
    subject: 'Delay on order D2C_DEMO_104',
    message: 'The rider has been waiting outside the gate for a few minutes.',
    category: 'Delivery & Tracking',
    orderId: 'D2C_DEMO_104',
  });
  assert.equal(valid.valid, true);
});
