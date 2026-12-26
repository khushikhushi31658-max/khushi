import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import { buildLocalRecipeFallback } from '../data/recipes.ts';
import {
  buildApprovedCartItems,
  matchIngredientsToCatalogue,
} from './recipeMatcher.ts';

test('local recipe fallback detects Hinglish and extracts serving size', () => {
  const result = buildLocalRecipeFallback('Mujhe 4 logon ke liye chicken biryani banana hai');
  assert.equal(result.languageDetected, 'Hinglish');
  assert.equal(result.servings, 4);
  assert.equal(result.dishName, 'Hyderabadi Chicken Biryani');
  assert.ok(result.rawIngredients.length >= 8);
});

test('out-of-stock products are never added without user approval and offer compliant substitutes', () => {
  const recipe = buildLocalRecipeFallback('I want to make paneer butter masala for 3 people');
  const matched = matchIngredientsToCatalogue(recipe.rawIngredients, INITIAL_PRODUCTS, [], []);

  const paneerItem = matched.find((m) => m.matchedProduct?.id === 'prod_malai_paneer');
  assert.ok(paneerItem, 'Paneer should match Malai Fresh Paneer');
  assert.equal(paneerItem.status, 'out_of_stock');
  assert.equal(paneerItem.decision, 'pending', 'Out-of-stock items must remain pending until user accepts or skips');
  assert.ok(paneerItem.substitutes.some((s) => s.id === 'prod_artisanal_paneer'));

  // Without approving substitution, out-of-stock item is excluded from cart
  const cartWithoutApproval = buildApprovedCartItems(matched, recipe.dishName);
  assert.ok(!cartWithoutApproval.some((c) => c.productId === 'prod_malai_paneer'));
  assert.ok(!cartWithoutApproval.some((c) => c.productId === 'prod_artisanal_paneer'));

  // Once user accepts substitution, substitute enters cart with substitutedFor trace
  paneerItem.decision = 'approved';
  paneerItem.selectedSubstituteId = 'prod_artisanal_paneer';
  const cartAfterApproval = buildApprovedCartItems(matched, recipe.dishName);
  const subCartItem = cartAfterApproval.find((c) => c.productId === 'prod_artisanal_paneer');
  assert.ok(subCartItem);
  assert.equal(subCartItem.substitutedFor, 'Amul Malai Fresh Paneer');
});

test('dietary vegan and dairy-free constraints avoid dairy substitutes', () => {
  const recipe = buildLocalRecipeFallback('Make paneer butter masala for 2 people');
  const matched = matchIngredientsToCatalogue(
    recipe.rawIngredients,
    INITIAL_PRODUCTS,
    ['vegan', 'dairy-free'],
    ['dairy'],
  );

  const paneerItem = matched.find((m) => m.matchedProduct?.id === 'prod_malai_paneer');
  assert.ok(paneerItem);
  assert.ok(
    paneerItem.substitutes.every((sub) => !sub.allergens.includes('dairy') && sub.dietary.includes('vegan')),
    'Substitutes must respect vegan and dairy-free constraints',
  );
  assert.ok(
    paneerItem.substitutes.some((sub) => sub.id === 'prod_soya_chaap'),
    'Plant-based protein chunks should be recommended as vegan paneer substitute',
  );
});

test('local recipe fallback supports arbitrary single-ingredient searches', () => {
  const tomatoSearch = buildLocalRecipeFallback('tomato', INITIAL_PRODUCTS);
  const tomatoMatched = matchIngredientsToCatalogue(tomatoSearch.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.ok(tomatoSearch.dishName.includes('Ingredient Match'));
  assert.ok(tomatoMatched.some((m) => m.matchedProduct?.id === 'prod_vine_tomatoes'));

  const paneerSearch = buildLocalRecipeFallback('paneer', INITIAL_PRODUCTS);
  const paneerMatched = matchIngredientsToCatalogue(paneerSearch.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.ok(paneerMatched.some((m) => m.matchedProduct?.id === 'prod_artisanal_paneer'));

  const eggSearch = buildLocalRecipeFallback('brown eggs', INITIAL_PRODUCTS);
  const eggMatched = matchIngredientsToCatalogue(eggSearch.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.ok(eggMatched.some((m) => m.matchedProduct?.id === 'prod_brown_eggs'));

  const unknownSearch = buildLocalRecipeFallback('quinoa', INITIAL_PRODUCTS);
  const unknownMatched = matchIngredientsToCatalogue(unknownSearch.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.equal(unknownMatched.length, 1);
  assert.equal(unknownMatched[0].status, 'unmatched');
});

test('buildApprovedCartItems excludes items whose pack count is 0', () => {
  const recipe = buildLocalRecipeFallback('tomato', INITIAL_PRODUCTS);
  const matched = matchIngredientsToCatalogue(recipe.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.ok(matched.length >= 1 && matched[0].matchedProduct);
  const zeroedId = matched[0].matchedProduct.id;
  matched[0].packsNeeded = 0;
  const cartItems = buildApprovedCartItems(matched, recipe.dishName);
  assert.ok(!cartItems.some((c) => c.productId === zeroedId));
});

test('biryani prompts trigger regional disambiguation and low-confidence oil intercept while Dark Store #01 swaps coriander', () => {
  const generic = buildLocalRecipeFallback('Biryani for 6, need it in 30 minutes', INITIAL_PRODUCTS);
  assert.equal(generic.servings, 6);
  assert.ok(generic.variantPrompt?.options.some((o) => o.id === 'hyderabadi'));
  assert.ok(generic.variantPrompt?.options.some((o) => o.id === 'lucknowi'));

  const lucknowi = buildLocalRecipeFallback('Biryani for 6', INITIAL_PRODUCTS, {
    servingsOverride: 6,
    regionalVariant: 'lucknowi',
  });
  assert.equal(lucknowi.dishName, 'Lucknowi Awadhi Chicken Biryani');

  const matched = matchIngredientsToCatalogue(generic.rawIngredients, INITIAL_PRODUCTS, [], []);
  const oilItem = matched.find((m) => m.status === 'low_confidence');
  assert.ok(oilItem, 'Ambiguous cooking oil should trigger low-confidence intercept');
  assert.ok((oilItem.matchConfidence ?? 100) < 75);
  assert.equal(oilItem.decision, 'pending');
  assert.ok((oilItem.lowConfidenceCandidates?.length ?? 0) >= 2);

  const pantryItem = matched.find((m) => Boolean(m.pantryFlag));
  assert.ok(pantryItem, 'Should flag common pantry staple for quick skip');
});

test('jain dietary guardrail restricts onions/garlic and blocks non-jain substitutes', () => {
  const recipe = buildLocalRecipeFallback('Paneer butter masala for 4', INITIAL_PRODUCTS);
  const matched = matchIngredientsToCatalogue(recipe.rawIngredients, INITIAL_PRODUCTS, ['jain'], []);

  const onionItem = matched.find((m) => m.matchedProduct?.id === 'prod_red_onions');
  assert.equal(onionItem?.status, 'restricted');
  assert.ok(
    onionItem?.substitutes.every((s) => s.dietary.includes('jain')),
    'All substitutes must comply with Jain dietary rule',
  );
});

test('culinary-only Smart Swaps never suggest onions for coriander and respect meat vs plant protein roles', () => {
  const oosCorianderCatalogue = INITIAL_PRODUCTS.map((p) =>
    p.id === 'prod_coriander_mint' ? { ...p, inStock: false, stockCount: 0 } : p,
  );
  const biryani = buildLocalRecipeFallback('Biryani for 6, need it in 30 minutes', oosCorianderCatalogue);
  const matchedAll = matchIngredientsToCatalogue(biryani.rawIngredients, oosCorianderCatalogue, [], []);

  const corianderItem = matchedAll.find((m) => m.matchedProduct?.id === 'prod_coriander_mint');
  assert.ok(corianderItem, 'Coriander item should match');
  assert.equal(corianderItem.status, 'out_of_stock');
  assert.ok(
    corianderItem.substitutes.every(
      (s) => s.id === 'prod_coriander_powder' || s.id === 'prod_kasuri_methi',
    ),
    'Coriander must swap ONLY to coriander powder or kasuri methi, never red onions',
  );
  assert.ok(!corianderItem.substitutes.some((s) => s.id === 'prod_red_onions'));

  const chickenItem = matchedAll.find((m) => m.matchedProduct?.id === 'prod_chicken_curry_cut');
  assert.ok(chickenItem);
  assert.ok(
    (chickenItem.brandAlternatives?.length ?? 0) >= 1 &&
      chickenItem.brandAlternatives!.every((s) => s.id === 'prod_chicken_boneless'),
    'Non-veg user swapping chicken cut should get only chicken cuts',
  );

  const oosChickenCatalogue = oosCorianderCatalogue.map((p) =>
    p.id === 'prod_chicken_curry_cut' ? { ...p, inStock: false, stockCount: 0 } : p,
  );
  const matchedOosChicken = matchIngredientsToCatalogue(
    biryani.rawIngredients,
    oosChickenCatalogue,
    [],
    [],
  );
  const oosChickenItem = matchedOosChicken.find(
    (m) => m.matchedProduct?.id === 'prod_chicken_curry_cut',
  );
  assert.equal(oosChickenItem?.status, 'out_of_stock');
  assert.ok(
    (oosChickenItem?.substitutes.length ?? 0) >= 1 &&
      oosChickenItem!.substitutes.every((s) => s.id === 'prod_chicken_boneless'),
    'OOS chicken curry cut should swap only to chicken boneless for non-veg users',
  );

  // Under vegan filter, chicken cut restricts cleanly to soya chunks
  const matchedVegan = matchIngredientsToCatalogue(
    biryani.rawIngredients,
    oosCorianderCatalogue,
    ['vegan'],
    [],
  );
  const veganChickenItem = matchedVegan.find((m) => m.matchedProduct?.id === 'prod_chicken_curry_cut');
  assert.equal(veganChickenItem?.status, 'restricted');
  assert.ok(veganChickenItem?.substitutes.some((s) => s.id === 'prod_soya_chaap'));
});

test('custom non-preset dishes and multi-ingredient queries resolve cleanly to catalogue SKUs', () => {
  const chole = buildLocalRecipeFallback('Chole bhature for 4', INITIAL_PRODUCTS);
  assert.equal(chole.servings, 4);
  assert.ok(chole.dishName.toLowerCase().includes('chole'));
  const choleMatched = matchIngredientsToCatalogue(chole.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.ok(choleMatched.filter((m) => m.matchedProduct !== null).length >= 6);

  const customCombo = buildLocalRecipeFallback('peanut butter banana toast', INITIAL_PRODUCTS);
  const comboMatched = matchIngredientsToCatalogue(customCombo.rawIngredients, INITIAL_PRODUCTS, [], []);
  assert.ok(comboMatched.some((m) => m.matchedProduct?.id === 'prod_pintola_peanut_butter'));
  assert.ok(comboMatched.some((m) => m.matchedProduct?.id === 'prod_cavendish_bananas'));
});
