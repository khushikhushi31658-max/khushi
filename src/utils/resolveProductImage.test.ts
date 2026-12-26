import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearProductImageCache,
  matchesProduct,
  normalize,
  resolveProductImage,
} from './productImageResolver.ts';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';

test('normalize removes punctuation and collapses whitespace', () => {
  assert.equal(normalize('  Mother Dairy - Tadka Boondi Raita (400g)! '), 'mother dairy tadka boondi raita 400g');
});

test('matchesProduct enforces exact brand matching and multi-word product overlap', () => {
  const raitaReq = {
    id: 'test_md_raita',
    name: 'Tadka Boondi Raita',
    brand: 'Mother Dairy',
    category: 'Dairy & Paneer',
  };

  assert.equal(
    matchesProduct(raitaReq, {
      product_name: 'Govind Dahi Tadka Boondi',
      brands: 'Govind',
      image_front_url: 'https://images.openfoodfacts.org/images/products/1/front_en.jpg',
    }),
    false,
  );

  assert.equal(
    matchesProduct(raitaReq, {
      product_name: 'Mother Dairy Classic Dahi',
      brands: 'Mother Dairy',
      image_front_url: 'https://images.openfoodfacts.org/images/products/2/front_en.jpg',
    }),
    false,
  );

  assert.equal(
    matchesProduct(raitaReq, {
      product_name: 'Mother Dairy Tadka Boondi Raita',
      brands: 'Mother Dairy, Mother Dairy India',
      image_front_url: 'https://images.openfoodfacts.org/images/products/3/front_en.jpg',
    }),
    true,
  );

  assert.equal(
    matchesProduct(raitaReq, {
      product_name: 'Mother Dairy Tadka Boondi Raita',
      brands: 'Mother Dairy',
      image_front_url: 'https://commons.wikimedia.org/wiki/icon.svg',
    }),
    false,
  );
});

test('resolveProductImage resolves curated catalog SKUs by product ID without network fetch', async () => {
  clearProductImageCache();
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = (async () => {
    fetchCount += 1;
    throw new Error('Should not fetch for curated SKU');
  }) as typeof fetch;

  try {
    const result = await resolveProductImage({
      id: 'prod_amul_gold_milk',
      name: 'Amul Gold Full Cream Milk',
      brand: 'Amul',
      category: 'Dairy & Paneer',
    });
    assert.equal(result.verified, true);
    assert.equal(result.source, 'Verified Catalog');
    assert.match(result.imageUrl, /packshot_amul_gold_milk_/);
    assert.equal(fetchCount, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('resolveProductImage queries Open Food Facts, caches by product.id, and never falls back to mismatched images', async () => {
  clearProductImageCache();
  const originalFetch = globalThis.fetch;
  let fetchCalls = 0;

  globalThis.fetch = (async (input: string | URL | Request) => {
    fetchCalls += 1;
    const url = String(input);
    assert.match(url, /^https:\/\/world\.openfoodfacts\.org\/cgi\/search\.pl\?/);
    if (url.includes('Maggi')) {
      return new Response(
        JSON.stringify({
          products: [
            {
              product_name: 'Yippee Magic Masala Noodles',
              brands: 'Sunfeast',
              image_front_url: 'https://images.openfoodfacts.org/images/products/999/front.jpg',
            },
            {
              product_name: 'Maggi 2-Minute Masala Noodles',
              brands: 'Nestle, Maggi',
              image_front_url: 'http://images.openfoodfacts.org/images/products/890/105/800/0290/front_en.jpg',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({
        products: [
          {
            product_name: 'Unrelated Green Beans Pack',
            brands: 'OtherBrand',
            image_front_url: 'https://images.openfoodfacts.org/images/products/111/front.jpg',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    const req = {
      id: 'custom_maggi_masala',
      name: 'Maggi Masala Noodles',
      brand: 'Maggi',
      category: 'Instant Food',
    };

    const first = await resolveProductImage(req);
    assert.equal(first.verified, true);
    assert.equal(first.source, 'Open Food Facts');
    assert.equal(
      first.imageUrl,
      'https://images.openfoodfacts.org/images/products/890/105/800/0290/front_en.jpg',
    );
    assert.equal(fetchCalls, 1);

    // Second lookup with same product.id must hit cache
    const second = await resolveProductImage(req);
    assert.deepEqual(second, first);
    assert.equal(fetchCalls, 1);

    // Unmatched item must return verified: false and empty imageUrl
    const miss = await resolveProductImage({
      id: 'custom_unknown_snack',
      name: 'Rare Mystery Crunch',
      brand: 'UnknownCo',
      category: 'Snacks',
    });
    assert.deepEqual(miss, {
      imageUrl: '',
      verified: false,
      source: 'No verified image found',
    });
    assert.equal(fetchCalls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('resolveProductImage resolves D001/D002/V001/F001 accurately and guards against mismatched brand overrides', async () => {
  clearProductImageCache();
  const originalFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = (async () => {
    networkCalls += 1;
    return new Response(JSON.stringify({ products: [] }), { status: 200 });
  }) as typeof fetch;

  try {
    const d001 = await resolveProductImage({
      id: 'D001',
      name: 'Amul Gold Full Cream Milk',
      brand: 'Amul',
      category: 'Dairy',
    });
    const d002 = await resolveProductImage({
      id: 'D002',
      name: 'Amul Butter',
      brand: 'Amul',
      category: 'Dairy',
    });
    const v001 = await resolveProductImage({
      id: 'V001',
      name: 'Fresh Red Onion',
      brand: 'FarmFresh',
      category: 'Vegetables',
    });
    const f001 = await resolveProductImage({
      id: 'F001',
      name: 'Fresh Apple',
      brand: 'OrchardPick',
      category: 'Fruits',
    });

    assert.equal(d001.verified, true);
    assert.match(d001.imageUrl, /packshot_amul_gold_milk_/);
    assert.equal(d002.verified, true);
    assert.match(d002.imageUrl, /packshot_amul_butter_/);
    assert.equal(v001.verified, true);
    assert.match(v001.imageUrl, /packshot_red_onions_/);
    assert.equal(f001.verified, true);
    assert.match(f001.imageUrl, /packshot_shimla_apples_/);
    assert.equal(networkCalls, 0);

    const mismatchedBrand = await resolveProductImage({
      id: 'D999',
      name: 'Amul Butter',
      brand: 'Mother Dairy',
      category: 'Dairy',
    });
    assert.equal(mismatchedBrand.verified, false);
    assert.equal(mismatchedBrand.imageUrl, '');
    assert.equal(networkCalls, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('all 85 Dish2Cart catalogue products resolve accurately using only { id, name, brand, category }', async () => {
  clearProductImageCache();
  for (const prod of INITIAL_PRODUCTS) {
    const resolved = await resolveProductImage({
      id: prod.id,
      name: prod.name,
      brand: prod.brand,
      category: prod.category,
    });
    assert.equal(resolved.verified, true, `Expected verified image for ${prod.id}`);
    assert.equal(resolved.imageUrl, prod.imageUrl, `Expected exact image match for ${prod.id}`);
  }
});
