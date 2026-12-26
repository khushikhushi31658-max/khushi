import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import {
  buildManualIngredientItems,
  createManualItemEntry,
  parseManualItemQueries,
  searchCatalogueForManualAdd,
} from './manualListMatcher.ts';

test('parseManualItemQueries splits commas, newlines, and connectors cleanly', () => {
  const parsed = parseManualItemQueries('paneer, kasuri methi\nbutter and fresh cream aur Paneer');
  assert.deepEqual(parsed, ['paneer', 'kasuri methi', 'butter', 'fresh cream']);
});

test('searchCatalogueForManualAdd ranks direct matches and in-stock products first', () => {
  const results = searchCatalogueForManualAdd('paneer', INITIAL_PRODUCTS);
  assert.ok(results.length >= 2);
  assert.ok(results[0].name.toLowerCase().includes('paneer'));
  assert.equal(results[0].inStock, true);
});

test('buildManualIngredientItems matches missing pantry items and preserves out-of-stock consent', () => {
  const items = buildManualIngredientItems(
    ['tomato', 'saffron', 'kasuri methi'],
    INITIAL_PRODUCTS,
    [],
    [],
  );
  assert.equal(items.length, 3);
  const tomato = items.find((i) => i.ingredientName === 'tomato');
  const saffron = items.find((i) => i.ingredientName === 'saffron');
  const methi = items.find((i) => i.ingredientName === 'kasuri methi');

  assert.equal(tomato?.status, 'available');
  assert.equal(tomato?.decision, 'approved');
  assert.equal(saffron?.status, 'out_of_stock');
  assert.equal(saffron?.decision, 'pending');
  assert.ok((saffron?.substitutes.length ?? 0) > 0);
  assert.equal(methi?.status, 'available');
});

test('createManualItemEntry builds an approved entry for an in-stock manually picked product', () => {
  const butter = INITIAL_PRODUCTS.find((p) => p.id === 'prod_table_butter')!;
  const entry = createManualItemEntry(butter, INITIAL_PRODUCTS, [], [], 2);
  assert.equal(entry.status, 'available');
  assert.equal(entry.decision, 'approved');
  assert.equal(entry.packsNeeded, 2);
  assert.equal(entry.matchedProduct?.id, 'prod_table_butter');
});
