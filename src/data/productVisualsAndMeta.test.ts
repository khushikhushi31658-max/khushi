import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS, REAL_PACKSHOT_BY_SKU_ID, WIKIMEDIA_SKU_IMAGE_MAP } from './catalogue.ts';
import { AISLE_SHOWCASE_PRODUCT_IDS, SKU_ARTWORK_MAP } from './productArtwork.ts';
import { PRODUCT_METADATA_MAP } from './productMetadata.ts';
import {
  buildOpenFoodFactsSearchUrl,
  buildWikimediaSearchUrl,
  isFreshProduceOrUnbrandedSpice,
  PRODUCT_IMAGE_MAP,
  resolveProductImageAsset,
} from '../components/ProductImage.tsx';
import { getVerifiedBrandImage, VERIFIED_BRAND_IMAGES } from '../utils/productImages.ts';

test('every catalogue SKU has unique brand-accurate artwork in SKU_ARTWORK_MAP', () => {
  assert.equal(INITIAL_PRODUCTS.length, 85);
  const seenMotifs = new Set<string>();
  const seenVisualSignatures = new Set<string>();

  for (const prod of INITIAL_PRODUCTS) {
    const spec = SKU_ARTWORK_MAP[prod.id];
    assert.ok(spec, `Missing SKU_ARTWORK_MAP entry for ${prod.id}`);
    assert.ok(!seenMotifs.has(spec.motif), `Duplicate motif ${spec.motif} on ${prod.id}`);
    seenMotifs.add(spec.motif);

    const sig = `${spec.shape}|${spec.bg}|${spec.accent}|${spec.headline}|${spec.badge}`;
    assert.ok(!seenVisualSignatures.has(sig), `Duplicate visual tuple for ${prod.id}: ${sig}`);
    seenVisualSignatures.add(sig);
  }
});

test('all 85 SKUs resolve unique authentic photos or fall back dynamically without misplaced URLs', () => {
  const localEntries = Object.entries(REAL_PACKSHOT_BY_SKU_ID);
  const wikiEntries = Object.entries(WIKIMEDIA_SKU_IMAGE_MAP);
  assert.equal(localEntries.length, 85);
  assert.equal(wikiEntries.length, 0);
  assert.equal(Object.keys(PRODUCT_IMAGE_MAP).length, 85);

  const bannedMisplacedSubstrings = [
    'Chili_green.jpg',
    'Swedish_chili_sauces.JPG',
    'Gezuckerte_Kondensmilch',
    'Processed_cheese_slices.jpg',
    'Garammasalaphoto.jpg',
    'Golab_being_make_in_Meymand',
    'Seeds_of_Cumin.jpg',
    'Spices_in_an_Indian_kitchen.JPG',
    'Boondi_raita.JPG',
    'Bowl_of_Cashews_and_Almonds',
    'Textured-Soy-Protein',
    '/cat_',
    'packshot_paneer_cubes_1796040474086',
    'packshot_basmati_rice_1796040475090',
    'packshot_desi_ghee_1796040476110',
    'packshot_farmley_makhana_1796041341998',
    'packshot_id_batter_1796041342363',
    'packshot_tata_dal_1796041343044',
    'packshot_tata_tea_1796041349724',
    'packshot_curd_tub_1796124678442',
    'packshot_cheese_bread_duo_1796124679379',
    'packshot_baby_spinach_1796288519806',
    '89005590/front_en',
    '890/800/339/8006',
    '890/164/800/3885',
    '890/105/802/1950',
    '890/404/392/6124',
    '890/404/390/1015',
    '890/120/704/0795',
    '890/602/058/0770',
    '409/920/043/3219',
    '890/605/963/5069',
  ];

  const seenPaths = new Set<string>();
  for (const [skuId, imgPath] of localEntries) {
    assert.ok(INITIAL_PRODUCTS.some((p) => p.id === skuId), `Unknown SKU in REAL_PACKSHOT_BY_SKU_ID: ${skuId}`);
    assert.equal(PRODUCT_IMAGE_MAP[skuId], imgPath);
    assert.ok(!seenPaths.has(imgPath), `Duplicate real packshot path ${imgPath} assigned to ${skuId}`);
    seenPaths.add(imgPath);
    const diskPath = path.join(process.cwd(), imgPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Real packshot missing on disk: ${diskPath}`);
  }

  for (const [skuId, wikiUrl] of wikiEntries) {
    assert.ok(INITIAL_PRODUCTS.some((p) => p.id === skuId), `Unknown SKU in WIKIMEDIA_SKU_IMAGE_MAP: ${skuId}`);
    assert.ok(!REAL_PACKSHOT_BY_SKU_ID[skuId], `SKU ${skuId} cannot exist in both maps`);
    assert.equal(PRODUCT_IMAGE_MAP[skuId], wikiUrl);
    assert.ok(wikiUrl.startsWith('https://'), `Expected https URL for ${skuId}`);
    for (const bad of bannedMisplacedSubstrings) {
      assert.ok(!wikiUrl.includes(bad), `Banned misplaced image URL substring ${bad} found on ${skuId}`);
    }
    assert.ok(!seenPaths.has(wikiUrl), `Duplicate image URL assigned to ${skuId}`);
    seenPaths.add(wikiUrl);
  }

  const seenProductImages = new Set<string>();
  for (const prod of INITIAL_PRODUCTS) {
    assert.ok(prod.searchQuery && prod.searchQuery.length >= 4, `Expected searchQuery on ${prod.id}`);
    assert.ok(prod.imageUrl && prod.imageUrl.length >= 8, `Expected imageUrl on ${prod.id}`);
    assert.equal(prod.image, prod.imageUrl, `Expected prod.image to match prod.imageUrl on ${prod.id}`);
    assert.ok(!seenProductImages.has(prod.imageUrl), `Duplicate product imageUrl ${prod.imageUrl} on ${prod.id}`);
    seenProductImages.add(prod.imageUrl);
    assert.equal(getVerifiedBrandImage(prod.name), prod.imageUrl, `Expected getVerifiedBrandImage('${prod.name}') to match ${prod.id}`);
    for (const bad of bannedMisplacedSubstrings) {
      assert.ok(!prod.imageUrl.includes(bad), `Banned image substring ${bad} on ${prod.id}`);
    }
  }

  // Exact SKU matches must override stale imageUrl/image passed from older Firestore or cart snapshots
  const staleOverrideTest = resolveProductImageAsset({
    id: 'prod_toor_dal',
    brand: 'Tata Sampann',
    imageUrl: 'https://images.openfoodfacts.org/images/products/890/404/392/6124/front_en.3.400.jpg',
    image: '/src/assets/images/cat_rice_spices_1796039425891.jpg',
  });
  assert.equal(staleOverrideTest.source, 'sku_packshot');
  assert.equal(staleOverrideTest.url, REAL_PACKSHOT_BY_SKU_ID.prod_toor_dal);

  // Exact SKU matches while unknown SKUs never inherit unrelated brand packshots
  assert.equal(
    resolveProductImageAsset({ id: 'prod_maggi_noodles', brand: 'Maggi' }).source,
    'sku_packshot',
  );
  assert.equal(
    resolveProductImageAsset({ id: 'prod_custom_unknown_amul', brand: 'Amul', name: 'Amul Unknown Item' }).url,
    undefined,
  );
  assert.equal(
    resolveProductImageAsset({ id: 'prod_brand_mismatch_amul', brand: 'Mother Dairy', name: 'Amul Butter' }).url,
    undefined,
  );
  assert.equal(
    resolveProductImageAsset({ id: 'prod_custom_studio_check', brand: 'Mother Dairy', name: 'Mother Dairy Classic Thick Curd' }).url?.includes('studio_motherdairy_dahi_'),
    true,
  );
  assert.equal(isFreshProduceOrUnbrandedSpice({ brand: 'FarmFresh', category: 'Vegetables' }), true);
  assert.equal(isFreshProduceOrUnbrandedSpice({ brand: 'Maggi', category: 'Snacks' }), false);
  assert.ok(buildOpenFoodFactsSearchUrl('Maggi Masala').includes('search.openfoodfacts.org/search'));
  assert.ok(buildWikimediaSearchUrl('Spinach vegetable').includes('commons.wikimedia.org/w/api.php'));
  assert.ok(buildWikimediaSearchUrl('Spinach vegetable').includes('filetype%3Abitmap'));

  // Verify VERIFIED_BRAND_IMAGES and getVerifiedBrandImage never emit bare domain URLs or loose partial matches
  for (const [name, url] of Object.entries(VERIFIED_BRAND_IMAGES)) {
    assert.ok(url.length > 0, `Empty VERIFIED_BRAND_IMAGES URL for ${name}`);
    assert.ok(!/^https?:\/\/(world\.|in\.)?openfoodfacts\.org\/?$/i.test(url), `Invalid root OFF URL on ${name}`);
  }
  assert.equal(getVerifiedBrandImage('Unknown Custom Item', 'https://openfoodfacts.org'), '');
  assert.equal(getVerifiedBrandImage('Amul Milkshake Strawberry'), '');
  assert.ok(getVerifiedBrandImage('Tata Tea Gold Kadak Masala Chai').includes('packshot_tata_tea_gold_'));
  assert.ok(getVerifiedBrandImage('Spicy Green Thai Chilli (Hari Mirchi)').includes('packshot_green_chillies_'));

  // Every Home Shop-by-Aisle showcase product must have a real studio packshot
  for (const showcaseSku of Object.values(AISLE_SHOWCASE_PRODUCT_IDS)) {
    assert.ok(REAL_PACKSHOT_BY_SKU_ID[showcaseSku], `Showcase SKU ${showcaseSku} missing real packshot`);
  }
});

test('all categories have valid unique showcase products in AISLE_SHOWCASE_PRODUCT_IDS', () => {
  const seenShowcases = new Set<string>();
  for (const cat of INITIAL_CATEGORIES) {
    const prodId = AISLE_SHOWCASE_PRODUCT_IDS[cat.name];
    assert.ok(prodId, `Missing showcase SKU for category ${cat.name}`);
    assert.ok(!seenShowcases.has(prodId), `Duplicate showcase SKU ${prodId}`);
    seenShowcases.add(prodId);
    assert.ok(
      INITIAL_PRODUCTS.some((p) => p.id === prodId && p.category === cat.name),
      `Showcase SKU ${prodId} must exist in category ${cat.name}`,
    );
  }
});

test('every catalogue SKU has Dec 2026+ future expiry, ingredients, storage, origin, and nutrition metadata', () => {
  for (const prod of INITIAL_PRODUCTS) {
    const meta = PRODUCT_METADATA_MAP[prod.id];
    assert.ok(meta, `Missing PRODUCT_METADATA_MAP entry for ${prod.id}`);
    assert.match(meta.bestBeforeLabel, /(Dec 2026|2027|2028)$/, `Expected future expiry on ${prod.id}: ${meta.bestBeforeLabel}`);
    assert.ok(meta.shelfLifeLabel.length >= 6);
    assert.ok(meta.ingredientsList.length >= 12);
    assert.ok(meta.storageInstructions.length >= 10);
    assert.ok(meta.origin.length >= 3);
    assert.ok(meta.nutritionPer100g.energyKcal >= 0);
    assert.ok(meta.nutritionPer100g.proteinG >= 0);

    if (prod.id === 'prod_chicken_curry_cut' || prod.id === 'prod_chicken_boneless' || prod.id === 'prod_brown_eggs' || prod.id === 'prod_mutton_curry') {
      assert.equal(meta.isVeg, false);
    } else if (prod.category !== 'Meat and poultry') {
      assert.equal(meta.isVeg, true);
    }
  }
});
