import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PRODUCTS } from '../data/catalogue.ts';
import { autocorrectQuery } from './searchAutocorrect.ts';

test('autocorrectQuery fixes common Indian grocery and dish spelling mistakes', () => {
  const paneer = autocorrectQuery('paner', INITIAL_PRODUCTS);
  assert.equal(paneer.wasCorrected, true);
  assert.equal(paneer.corrected, 'paneer');

  const biryani = autocorrectQuery('chiken briyani for 4 people', INITIAL_PRODUCTS);
  assert.equal(biryani.wasCorrected, true);
  assert.equal(biryani.corrected, 'chicken biryani for 4 people');

  const tomato = autocorrectQuery('tomatto', INITIAL_PRODUCTS);
  assert.equal(tomato.wasCorrected, true);
  assert.equal(tomato.corrected, 'tomato');

  const makhana = autocorrectQuery('makana', INITIAL_PRODUCTS);
  assert.equal(makhana.wasCorrected, true);
  assert.equal(makhana.corrected, 'makhana');
});

test('autocorrectQuery preserves exact words and partial prefixes while returning suggestions', () => {
  const exact = autocorrectQuery('paneer', INITIAL_PRODUCTS);
  assert.equal(exact.wasCorrected, false);
  assert.equal(exact.corrected, 'paneer');
  assert.ok(exact.suggestions.some((s) => s.toLowerCase().includes('paneer')));

  const prefix = autocorrectQuery('basm', INITIAL_PRODUCTS);
  assert.equal(prefix.wasCorrected, false);
  assert.ok(prefix.suggestions.some((s) => s.toLowerCase().includes('basmati')));

  const presetBiryani = autocorrectQuery('Biryani for 6, need it in 30 minutes', INITIAL_PRODUCTS);
  assert.equal(presetBiryani.wasCorrected, false);
  assert.equal(presetBiryani.corrected, 'Biryani for 6, need it in 30 minutes');

  const presetPasta = autocorrectQuery('Pasta night for 3', INITIAL_PRODUCTS);
  assert.equal(presetPasta.wasCorrected, false);
  assert.equal(presetPasta.corrected, 'Pasta night for 3');
});
