import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImageCacheKey,
  isSafeRemoteImageUrl,
  isUsableProductAssetUrl,
  MINIMUM_MATCH_SCORE,
  scoreImageCandidate,
  selectBestImageCandidate,
  type ImageSearchCandidate,
} from './productImageMatcher.ts';

test('isSafeRemoteImageUrl blocks unsafe protocols, loopback/private IPs, root URLs, SVGs, PDFs, and stock watermarks', () => {
  assert.equal(isSafeRemoteImageUrl('https://images.openfoodfacts.org/images/products/890/404/390/1015/front_en.34.400.jpg'), true);
  assert.equal(isSafeRemoteImageUrl('https://openfoodfacts.org'), false);
  assert.equal(isSafeRemoteImageUrl('https://world.openfoodfacts.org/'), false);
  assert.equal(isSafeRemoteImageUrl('http://localhost:3000/img.jpg'), false);
  assert.equal(isSafeRemoteImageUrl('http://127.0.0.1/img.jpg'), false);
  assert.equal(isSafeRemoteImageUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafeRemoteImageUrl('http://192.168.1.10/test.png'), false);
  assert.equal(isSafeRemoteImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeRemoteImageUrl('data:image/png;base64,abc'), false);
  assert.equal(isSafeRemoteImageUrl('https://commons.wikimedia.org/wiki/foo.svg'), false);
  assert.equal(isSafeRemoteImageUrl('https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/doc.pdf/page1-500px-doc.pdf.jpg'), false);
  assert.equal(isSafeRemoteImageUrl('https://www.shutterstock.com/image-photo/milk-pack-123.jpg'), false);

  assert.equal(isUsableProductAssetUrl('/src/assets/images/packshot_amul_milk_1796043254592.jpg'), true);
});

test('scoreImageCandidate matches exact branded packaged goods and rejects wrong brands or wrong variants', () => {
  const product = {
    id: 'prod_amul_cheese_slices',
    name: 'Amul Processed Cheese Slices',
    brand: 'Amul',
    category: 'Dairy',
    unit: '100 g',
  };

  const good: ImageSearchCandidate = {
    url: 'https://images.openfoodfacts.org/images/products/200/000/013/6641/front_en.4.400.jpg',
    brand: 'Amul',
    title: 'Amul Cheese Slices',
    quantity: '100 g',
    source: 'openfoodfacts',
    isFrontPack: true,
    width: 400,
    height: 400,
  };

  const wrongBrand: ImageSearchCandidate = {
    url: 'https://images.openfoodfacts.org/images/products/111/222/front.jpg',
    brand: 'Mother Dairy',
    title: 'Mother Dairy Cheese Slices',
    quantity: '100 g',
    source: 'openfoodfacts',
    isFrontPack: true,
  };

  const genericUnbranded: ImageSearchCandidate = {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ee/Processed_cheese_slices.jpg/500px-Processed_cheese_slices.jpg',
    title: 'Processed cheese slices',
    source: 'wikimedia',
  };

  const sGood = scoreImageCandidate(good, product);
  assert.equal(sGood.rejected, false);
  assert.ok(sGood.score >= MINIMUM_MATCH_SCORE);

  const sWrongBrand = scoreImageCandidate(wrongBrand, product);
  assert.equal(sWrongBrand.rejected, true);

  const sGeneric = scoreImageCandidate(genericUnbranded, product);
  assert.equal(sGeneric.rejected, true);
});

test('scoreImageCandidate protects Dove Soap against Dove Chocolate and rejects clipart or cooked dishes', () => {
  const doveSoap = {
    name: 'Dove Cream Beauty Bathing Bar Soap',
    brand: 'Dove',
    category: 'Personal Care',
    unit: '125 g',
  };

  const doveChocolate: ImageSearchCandidate = {
    url: 'https://images.openfoodfacts.org/images/products/999/front_en.jpg',
    brand: 'Dove',
    title: 'Dove Silky Smooth Milk Chocolate Bar',
    source: 'openfoodfacts',
  };

  const realDoveSoap: ImageSearchCandidate = {
    url: 'https://images.openfoodfacts.org/images/products/890/103/082/4968/front_en.3.400.jpg',
    brand: 'Dove',
    title: 'Dove Cream Beauty Bathing Bar Soap',
    quantity: '125 g',
    source: 'openfoodfacts',
    isFrontPack: true,
  };

  assert.equal(scoreImageCandidate(doveChocolate, doveSoap).rejected, true);
  const chosen = selectBestImageCandidate([doveChocolate, realDoveSoap], doveSoap);
  assert.equal(chosen?.candidate.url, realDoveSoap.url);

  const greenChillies = {
    name: 'Spicy Green Chillies',
    brand: 'FarmFresh',
    category: 'Vegetables',
    unit: '100 g',
  };

  const badDish: ImageSearchCandidate = {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/2/chicken_curry.jpg/500px-chicken_curry.jpg',
    title: 'Spicy Green Chilli Chicken Curry',
    source: 'wikimedia',
  };
  const goodChilli: ImageSearchCandidate = {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/39/Green_chili_peppers.jpg/500px-Green_chili_peppers.jpg',
    title: 'Green chili peppers',
    source: 'wikimedia',
    width: 500,
    height: 300,
  };

  assert.equal(scoreImageCandidate(badDish, greenChillies).rejected, true);
  assert.equal(selectBestImageCandidate([badDish, goodChilli], greenChillies)?.candidate.url, goodChilli.url);
});

test('scoreImageCandidate matches variant milk packs and organic produce accurately', () => {
  const amulMilk = {
    name: 'Amul Gold Full Cream Milk',
    brand: 'Amul',
    category: 'Dairy & Paneer',
    unit: '1 L',
  };
  const amulCandidate: ImageSearchCandidate = {
    url: 'https://images.openfoodfacts.org/images/products/890/126/215/0095/front_en.3.400.jpg',
    brand: 'Amul',
    title: 'Amul Gold Milk 200ml',
    source: 'openfoodfacts',
    isFrontPack: true,
  };
  const amulScored = scoreImageCandidate(amulCandidate, amulMilk);
  assert.equal(amulScored.rejected, false);
  assert.ok(amulScored.score >= MINIMUM_MATCH_SCORE);

  const purpleCabbage = {
    name: 'Organic Purple Cabbage',
    brand: '',
    category: 'Vegetables',
    unit: '500 g',
  };
  const cabbageCandidate: ImageSearchCandidate = {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/Purple_Cabbage.JPG/500px-Purple_Cabbage.JPG',
    title: 'File:Purple Cabbage.JPG',
    source: 'wikimedia',
    mime: 'image/jpeg',
    width: 500,
    height: 375,
  };
  const cabbageScored = scoreImageCandidate(cabbageCandidate, purpleCabbage);
  assert.equal(cabbageScored.rejected, false);
  assert.ok(cabbageScored.score >= MINIMUM_MATCH_SCORE);
});

test('buildImageCacheKey generates deterministic filesystem/storage-safe keys', () => {
  const k1 = buildImageCacheKey({ id: 'prod_amul_milk', brand: 'Amul', name: 'Amul Gold Milk' });
  const k2 = buildImageCacheKey({ brand: 'Dove', name: 'Dove Soap', unit: '125 g' });
  assert.match(k1, /^[a-z0-9_]+$/);
  assert.match(k2, /^dyn__dove__dove_soap__125g$/);
});
