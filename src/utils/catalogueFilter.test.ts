import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import {
  extractAvailableFilterTags,
  filterCatalogueProducts,
  filterCatalogueWithAutocorrect,
  productMatchesSelectedTags,
} from './catalogueFilter.ts';

test('extractAvailableFilterTags prioritizes health-conscious tags with accurate counts', () => {
  const tags = extractAvailableFilterTags(INITIAL_PRODUCTS);
  const labels = tags.map((t) => t.label);
  assert.ok(labels.includes('High Protein'));
  assert.ok(labels.includes('No Added Sugar'));
  assert.ok(labels.includes('Organic'));
  assert.ok(labels.includes('No Preservatives'));

  const highProteinTag = tags.find((t) => t.label === 'High Protein');
  assert.ok(highProteinTag && highProteinTag.count >= 10);
});

test('extractAvailableFilterTags scopes counts to selected category', () => {
  const allTags = extractAvailableFilterTags(INITIAL_PRODUCTS, 'All');
  const dairyTags = extractAvailableFilterTags(INITIAL_PRODUCTS, 'Dairy');

  const allProtein = allTags.find((t) => t.label === 'High Protein')?.count ?? 0;
  const dairyProtein = dairyTags.find((t) => t.label === 'High Protein')?.count ?? 0;

  assert.ok(dairyProtein > 0);
  assert.ok(dairyProtein < allProtein);
});

test('productMatchesSelectedTags enforces multi-tag AND matching across tags and badges', () => {
  const sample = {
    ...INITIAL_PRODUCTS[0],
    tags: ['paneer', 'High Protein', 'no added sugar', 'dairy'],
    highlights: undefined,
    dietary: ['vegetarian'],
  };

  assert.equal(productMatchesSelectedTags(sample, []), true);
  assert.equal(productMatchesSelectedTags(sample, ['High Protein']), true);
  assert.equal(productMatchesSelectedTags(sample, ['High Protein', 'No Added Sugar']), true);
  assert.equal(productMatchesSelectedTags(sample, ['High Protein', 'Gluten-Free']), false);
});

test('filterCatalogueProducts combines category, tags, stock, search, and price sorting', () => {
  const filtered = filterCatalogueProducts(INITIAL_PRODUCTS, {
    selectedCategory: 'All',
    inStockOnly: true,
    searchQuery: '',
    selectedTags: ['High Protein', 'No Added Sugar'],
    sortBy: 'price-asc',
  });

  assert.ok(filtered.length > 0);
  assert.ok(filtered.every((p) => p.inStock));
  assert.ok(
    filtered.every((p) => productMatchesSelectedTags(p, ['High Protein', 'No Added Sugar'])),
  );
  for (let i = 1; i < filtered.length; i += 1) {
    assert.ok(filtered[i].price >= filtered[i - 1].price);
  }
});

import fs from 'node:fs';
import path from 'node:path';

test('filterCatalogueWithAutocorrect surfaces corrected matches for misspelled queries', () => {
  const res = filterCatalogueWithAutocorrect(INITIAL_PRODUCTS, {
    selectedCategory: 'All',
    inStockOnly: false,
    searchQuery: 'paner',
    selectedTags: [],
    sortBy: 'featured',
  });
  assert.equal(res.usedCorrectedQuery, true);
  assert.equal(res.autocorrect.corrected, 'paneer');
  assert.ok(res.items.some((p) => p.name.toLowerCase().includes('paneer')));
});

test('all INITIAL_PRODUCTS have existing local or verified HTTPS image assets and valid Firestore schema bounds', () => {
  assert.ok(INITIAL_PRODUCTS.length >= 68, 'Expected expanded branded catalogue variety');
  const seenIds = new Set<string>();

  for (const prod of INITIAL_PRODUCTS) {
    assert.ok(!seenIds.has(prod.id), `Duplicate product id ${prod.id}`);
    seenIds.add(prod.id);

    assert.match(prod.id, /^[a-zA-Z0-9_-]{1,128}$/);
    assert.ok(prod.name.length >= 2 && prod.name.length <= 120);
    assert.ok(prod.brand.length >= 1 && prod.brand.length <= 80);
    assert.ok(prod.category.length >= 2 && prod.category.length <= 60);
    assert.ok(prod.price > 0 && prod.mrp >= prod.price);
    assert.ok(prod.unit.length >= 1 && prod.unit.length <= 40);
    assert.ok(prod.image.length >= 1 && prod.image.length <= 300);
    assert.ok(prod.description.length >= 1 && prod.description.length <= 600);
    assert.ok(prod.tags.length <= 12 && prod.tags.every((t) => t.length <= 64));
    assert.ok((prod.highlights ?? []).length <= 6 && (prod.highlights ?? []).every((h) => h.length <= 64));
    assert.ok(prod.dietary.length <= 8);
    assert.ok(prod.allergens.length <= 8);
    assert.ok(prod.substituteIds.length <= 6);
    assert.ok(!prod.rackLocation || prod.rackLocation.length <= 80);

    if (prod.image.startsWith('https://')) {
      assert.ok(
        prod.image.startsWith('https://images.openfoodfacts.org/') ||
          prod.image.startsWith('https://thumb.wikimedia.org/') ||
          prod.image.startsWith('https://upload.wikimedia.org/'),
        `Unexpected remote image host for ${prod.id}: ${prod.image}`,
      );
    } else {
      const diskPath = path.join(process.cwd(), prod.image.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing image asset for ${prod.id}: ${diskPath}`);
    }
  }

  const dairyItems = INITIAL_PRODUCTS.filter((p) => p.category === 'Dairy');
  assert.ok(dairyItems.length >= 10);
  for (const item of dairyItems) {
    assert.ok(
      item.image.includes('/packshot_') || item.image.includes('/studio_'),
      `Expected verified local studio packshot for dairy item ${item.id}`,
    );
  }

  for (const fruitId of ['prod_alphonso_mangoes', 'prod_cavendish_bananas', 'prod_red_apples', 'prod_pomegranate']) {
    const fruit = INITIAL_PRODUCTS.find((p) => p.id === fruitId);
    assert.ok(fruit?.image.includes('/packshot_'), `Expected packshot for fruit ${fruitId}`);
  }
});

