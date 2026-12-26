import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesContent = fs.readFileSync('DRAFT_firestore.rules', 'utf8');

test('security rules enforce default-deny safety net and rules_version 2', () => {
  assert.match(rulesContent, /rules_version = '2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('security rules require email_verified for admin and write paths', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /isVerified\(\)/);
});

test('security rules enforce validation helpers on all updates and isolate PII', () => {
  assert.match(rulesContent, /isValidProduct\(incoming\(\), productId\)/);
  assert.match(rulesContent, /'highlights'/);
  assert.match(rulesContent, /'rackLocation'/);
  assert.match(rulesContent, /isValidOrder\(incoming\(\), orderId\)/);
  assert.match(rulesContent, /'Demo Card'/);
  assert.match(rulesContent, /'picking'/);
  assert.match(rulesContent, /'packed_ready'/);
  assert.match(rulesContent, /match \/private\/profile/);
  assert.match(rulesContent, /resource\.data\.userId == request\.auth\.uid/);
});
