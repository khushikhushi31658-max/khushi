import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import {
  applyStoreInventoryToProducts,
  buildInitialAiTelemetry,
  buildInitialDemoOrders,
  buildInitialStoreInventory,
} from '../data/darkStores.ts';
import {
  areAllPickerItemsHandled,
  calculatePickerRefundAdjustment,
  computeDashboardKpis,
  sortOrderItemsByRack,
  validateCouponCode,
} from './quickCommerceOps.ts';

test('store inventory dynamically switches live stock across dark store zones', () => {
  const inventory = buildInitialStoreInventory(INITIAL_PRODUCTS);
  const store1 = applyStoreInventoryToProducts(INITIAL_PRODUCTS, inventory, 'store_indiranagar');
  const store2 = applyStoreInventoryToProducts(INITIAL_PRODUCTS, inventory, 'store_koramangala');

  const cor1 = store1.find((p) => p.id === 'prod_coriander_mint');
  const cor2 = store2.find((p) => p.id === 'prod_coriander_mint');
  assert.equal(cor1?.inStock, false, 'Fresh Coriander should start out-of-stock in Dark Store #01');
  assert.equal(cor2?.inStock, true, 'Fresh Coriander should be in-stock in Dark Store #02');
});

test('picker sorting orders items by aisle/rack and calculates out-of-stock refunds', () => {
  const sorted = sortOrderItemsByRack([
    {
      productId: 'b',
      name: 'Curd',
      brand: 'Mother Dairy',
      unit: '400 g',
      price: 46,
      quantity: 1,
      image: '',
      rackLocation: 'Chiller C1 - Rack 2',
      pickStatus: 'picked',
    },
    {
      productId: 'a',
      name: 'Onions',
      brand: 'FarmFresh',
      unit: '1 kg',
      price: 48,
      quantity: 2,
      image: '',
      rackLocation: 'Aisle A1 - Rack 1',
      pickStatus: 'out_of_stock',
    },
  ]);

  assert.equal(sorted[0].productId, 'a');
  assert.equal(sorted[1].productId, 'b');
  assert.equal(calculatePickerRefundAdjustment(sorted), 96);
  assert.equal(areAllPickerItemsHandled(sorted), true);
});

test('FIRST50 coupon validates threshold and computes ₹50 discount', () => {
  assert.equal(validateCouponCode('first50', 250).discount, 50);
  assert.equal(validateCouponCode('FIRST50', 80).valid, false);
  assert.equal(validateCouponCode('BOGUS', 250).valid, false);
});

test('dashboard KPIs compute GMV, active orders, and AI telemetry targets cleanly', () => {
  const orders = buildInitialDemoOrders();
  const telemetry = buildInitialAiTelemetry();
  const kpis = computeDashboardKpis(INITIAL_PRODUCTS, orders, telemetry);

  assert.ok(kpis.totalGmv > 0);
  assert.equal(kpis.activeOrdersCount, 2);
  assert.ok(kpis.cartAcceptanceRate > 82);
  assert.ok(kpis.mappingPrecisionRate >= 95);
  assert.ok(kpis.avgAiLatencySeconds < 1.8);
});
