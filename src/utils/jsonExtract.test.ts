import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRobustJson, stripMarkdownAndExtraneousText } from './jsonExtract.ts';

test('parseRobustJson parses plain JSON cleanly', () => {
  const parsed = parseRobustJson<{ dishName: string; servings: number }>(
    '{"dishName":"Biryani","servings":4}',
  );
  assert.equal(parsed.dishName, 'Biryani');
  assert.equal(parsed.servings, 4);
});

test('parseRobustJson strips Markdown code fences and extraneous prose', () => {
  const wrapped = `Sure! Here is your grocery list:

\`\`\`json
{
  "dishName": "Paneer Butter Masala",
  "servings": 3,
  "prepNote": "Keep {warm} and serve [fresh]."
}
\`\`\`

Let me know if you want changes!`;

  const parsed = parseRobustJson<{ dishName: string; servings: number; prepNote: string }>(wrapped);
  assert.equal(parsed.dishName, 'Paneer Butter Masala');
  assert.equal(parsed.servings, 3);
  assert.equal(parsed.prepNote, 'Keep {warm} and serve [fresh].');
});

test('parseRobustJson extracts JSON from leading/trailing non-JSON text without fences', () => {
  const noisy = `AI Result: {"ok":true,"items":["tomato","onion"]} -- end of output`;
  const parsed = parseRobustJson<{ ok: boolean; items: string[] }>(noisy);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.items, ['tomato', 'onion']);
});

test('stripMarkdownAndExtraneousText rejects HTML error pages cleanly', () => {
  assert.throws(
    () => stripMarkdownAndExtraneousText('<!doctype html><html><body>504</body></html>'),
    /Received HTML instead of JSON/,
  );
});
