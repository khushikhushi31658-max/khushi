import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import { getProductBadges, getProductHighlights } from './productHighlights.ts';

test('getProductBadges extracts recognized display tags from Firestore product.tags array', () => {
  const sample = {
    ...INITIAL_PRODUCTS[0],
    highlights: undefined,
    tags: ['paneer', 'High Protein', 'no added sugar', 'organic', 'dairy'],
  };
  const badges = getProductBadges(sample);
  assert.deepEqual(badges, [
    { label: 'High Protein', tone: 'amber' },
    { label: 'No Added Sugar', tone: 'neutral' },
    { label: 'Organic', tone: 'green' },
  ]);
});

test('getProductHighlights merges tags and explicit highlights capped to 3 items without duplicates', () => {
  const sample = {
    ...INITIAL_PRODUCTS[0],
    tags: ['protein', 'High Protein', 'organic'],
    highlights: ['High protein', 'No added sugar', 'Antibiotic-free', 'Traditional recipe'],
  };
  assert.deepEqual(getProductHighlights(sample), [
    'High Protein',
    'Organic',
    'No Added Sugar',
  ]);
});

test('getProductHighlights derives meaningful badges when tags and highlights have none', () => {
  const derived = getProductHighlights({
    ...INITIAL_PRODUCTS[0],
    name: 'Organic Protein Oats',
    description: 'High protein breakfast with zero added sugar.',
    tags: ['oats', 'breakfast'],
    highlights: undefined,
  });
  assert.ok(derived.includes('High Protein'));
  assert.ok(derived.includes('Organic'));
  assert.ok(derived.includes('No Added Sugar'));
});

test('regular or indulgent items without genuine health highlights emit zero badges while whole wheat shows accurately', () => {
  const atta = INITIAL_PRODUCTS.find((p) => p.id === 'prod_chakki_atta');
  assert.ok(atta);
  assert.deepEqual(getProductHighlights(atta), ['Whole Wheat', 'High Fiber', 'Zero Maida']);

  for (const id of [
    'prod_kettle_chips',
    'prod_navratan_mix',
    'prod_kurkure_masala',
    'prod_britannia_good_day',
    'prod_penne_pasta',
    'prod_amul_cheese_slices',
    'prod_maggi_noodles',
    'prod_haldiram_bhujia',
    'prod_dark_fantasy',
    'prod_kissan_ketchup',
  ]) {
    const item = INITIAL_PRODUCTS.find((p) => p.id === id);
    assert.ok(item, `Missing product ${id}`);
    assert.deepEqual(
      getProductHighlights(item),
      [],
      `${item.name} must not display health highlight badges`,
    );
  }

  const bread = INITIAL_PRODUCTS.find((p) => p.id === 'prod_britannia_wheat_bread');
  assert.ok(bread);
  assert.deepEqual(getProductHighlights(bread), ['Whole Wheat', 'High Fiber', 'Zero Maida']);

  const pb = INITIAL_PRODUCTS.find((p) => p.id === 'prod_pintola_peanut_butter');
  assert.ok(pb);
  assert.deepEqual(getProductHighlights(pb), ['High Protein', 'No Added Sugar', 'No Palm Oil']);
});
