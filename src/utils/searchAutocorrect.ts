import type { Product } from '../types.ts';

export interface AutocorrectResult {
  original: string;
  corrected: string;
  wasCorrected: boolean;
  suggestions: string[];
}

const COMMON_TYPO_MAP: Record<string, string> = {
  paner: 'paneer',
  panner: 'paneer',
  panir: 'paneer',
  paneers: 'paneer',
  tmato: 'tomato',
  tomatto: 'tomato',
  tomoto: 'tomato',
  tomatoe: 'tomato',
  onoin: 'onion',
  onyon: 'onion',
  onionz: 'onion',
  pyajj: 'pyaaz',
  chiken: 'chicken',
  chickn: 'chicken',
  chikn: 'chicken',
  chcken: 'chicken',
  briyani: 'biryani',
  byriani: 'biryani',
  biriyani: 'biryani',
  birani: 'biryani',
  masla: 'masala',
  msala: 'masala',
  massala: 'masala',
  basamti: 'basmati',
  basmathi: 'basmati',
  basmti: 'basmati',
  aata: 'atta',
  ata: 'atta',
  buter: 'butter',
  buttr: 'butter',
  buteer: 'butter',
  crem: 'cream',
  creem: 'cream',
  creame: 'cream',
  corriander: 'coriander',
  coriender: 'coriander',
  coriandar: 'coriander',
  turmaric: 'turmeric',
  turmerik: 'turmeric',
  haldee: 'haldi',
  potatos: 'potato',
  potatoe: 'potato',
  potaato: 'potato',
  curdd: 'curd',
  yogart: 'yogurt',
  makana: 'makhana',
  makhna: 'makhana',
  makhni: 'makhani',
  dossa: 'dosa',
  dosaa: 'dosa',
  psta: 'pasta',
  pastaa: 'pasta',
  pene: 'penne',
  egss: 'eggs',
  eggz: 'eggs',
  milkk: 'milk',
  mlik: 'milk',
  coffie: 'coffee',
  cofee: 'coffee',
  coffe: 'coffee',
  namken: 'namkeen',
  namkin: 'namkeen',
  ghe: 'ghee',
  chashew: 'cashew',
  kajuu: 'kaju',
  daal: 'dal',
  dall: 'dal',
  spinch: 'spinach',
  paalak: 'palak',
  capsicm: 'capsicum',
  capcicum: 'capsicum',
  lemn: 'lemon',
  saffrn: 'saffron',
  safron: 'saffron',
  kessar: 'kesar',
  pomegrante: 'pomegranate',
  pomegranet: 'pomegranate',
  chilly: 'chilli',
  gingr: 'ginger',
  garlc: 'garlic',
  garlik: 'garlic',
  oliv: 'olive',
  oliev: 'olive',
  chese: 'cheese',
  cheeze: 'cheese',
  mozarela: 'mozzarella',
  tofuu: 'tofu',
  bater: 'batter',
  cocnut: 'coconut',
  coconat: 'coconut',
  almnd: 'almond',
  mangoo: 'mango',
  aple: 'apple',
  bananna: 'banana',
  aples: 'apples',
  bannana: 'banana',
  protien: 'protein',
  proten: 'protein',
  orgnic: 'organic',
  orgainc: 'organic',
  suger: 'sugar',
  choklate: 'chocolate',
  breads: 'bread',
  naann: 'naan',
  parotha: 'parota',
  kasoori: 'kasuri',
  meethi: 'methi',
  jeerra: 'jeera',
  cumn: 'cumin',
  mustrd: 'mustard',
  oragno: 'oregano',
  oregno: 'oregano',
};

const DISH_VOCABULARY = [
  'biryani',
  'chicken biryani',
  'paneer butter masala',
  'masala dosa',
  'palak paneer',
  'dal tadka',
  'dal chawal',
  'jeera rice',
  'butter chicken',
  'arrabbiata pasta',
  'masala omelette',
  'egg curry',
  'paratha',
  'sambar',
  'idli',
  'raita',
  'lassi',
  'chai',
  'coffee',
  'makhani',
  'people',
  'servings',
  'tonight',
  'for',
  'with',
  'and',
];

// Words we never want autocorrect to alter (short connectors, time/recipe terms, Hinglish stopwords)
const PROTECTED_WORDS = new Set([
  'for',
  'and',
  'with',
  'without',
  'the',
  'make',
  'want',
  'need',
  'cook',
  'tonight',
  'night',
  'dinner',
  'lunch',
  'breakfast',
  'meal',
  'recipe',
  'dish',
  'style',
  'quick',
  'easy',
  'fast',
  'ready',
  'homemade',
  'spicy',
  'extra',
  'some',
  'please',
  'under',
  'from',
  'into',
  'it',
  'in',
  'minutes',
  'minute',
  'mins',
  'min',
  'hours',
  'hour',
  'people',
  'person',
  'persons',
  'servings',
  'serving',
  'logon',
  'ke',
  'liye',
  'mujhe',
  'hai',
  'aur',
  'banane',
  'banana',
  'pack',
  'packs',
  'kg',
  'ml',
  'gm',
  'pcs',
]);

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + cost);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

export function buildSearchVocabulary(products: Product[]): {
  words: Set<string>;
  phrases: string[];
} {
  const words = new Set<string>(Object.values(COMMON_TYPO_MAP));
  const phraseSet = new Set<string>(DISH_VOCABULARY);

  for (const dish of DISH_VOCABULARY) {
    for (const part of dish.split(/\s+/)) {
      if (part.length >= 3) words.add(part);
    }
  }

  for (const p of products) {
    const cleanName = p.name.replace(/\([^)]*\)/g, '').trim();
    if (cleanName) phraseSet.add(cleanName);
    if (p.brand) {
      phraseSet.add(p.brand);
      for (const w of p.brand.toLowerCase().split(/[\s,/()-]+/)) {
        if (w.length >= 3) words.add(w);
      }
    }
    for (const w of p.name.toLowerCase().split(/[\s,/()&-]+/)) {
      if (w.length >= 3) words.add(w);
    }
    for (const w of p.category.toLowerCase().split(/[\s,/()&-]+/)) {
      if (w.length >= 3) words.add(w);
    }
    for (const tag of p.tags) {
      const lowerTag = tag.toLowerCase().trim();
      if (lowerTag.length >= 3) {
        phraseSet.add(tag.trim());
        for (const w of lowerTag.split(/[\s,/()&-]+/)) {
          if (w.length >= 3) words.add(w);
        }
      }
    }
  }

  return { words, phrases: [...phraseSet] };
}

function correctSingleWord(word: string, vocabWords: Set<string>): string {
  const lower = word.toLowerCase();
  if (lower.length < 3 || /^\d+$/.test(lower) || PROTECTED_WORDS.has(lower)) {
    return word;
  }

  if (COMMON_TYPO_MAP[lower]) {
    return COMMON_TYPO_MAP[lower];
  }

  if (vocabWords.has(lower)) {
    return word;
  }

  // If word already matches as prefix of any vocab word (user is mid-typing), don't force replace
  for (const cand of vocabWords) {
    if (cand.startsWith(lower)) {
      return word;
    }
  }

  const maxDist = lower.length <= 5 ? 1 : 2;
  let bestMatch: string | null = null;
  let bestDist = Infinity;

  for (const cand of vocabWords) {
    if (Math.abs(cand.length - lower.length) > maxDist) continue;
    const dist = damerauLevenshtein(lower, cand);
    if (dist > 0 && dist <= maxDist) {
      if (
        dist < bestDist ||
        (dist === bestDist && cand[0] === lower[0] && bestMatch?.[0] !== lower[0])
      ) {
        bestDist = dist;
        bestMatch = cand;
      }
    }
  }

  return bestMatch ?? word;
}

export function autocorrectQuery(
  rawQuery: string,
  products: Product[],
): AutocorrectResult {
  const original = rawQuery;
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return { original, corrected: '', wasCorrected: false, suggestions: [] };
  }

  const { words: vocabWords, phrases } = buildSearchVocabulary(products);
  const tokens = trimmed.split(/(\s+|,+)/);

  const correctedTokens = tokens.map((tok) => {
    if (!tok || /^[\s,]+$/.test(tok)) return tok;
    const match = tok.match(/^([^a-zA-Z0-9]*)([a-zA-Z0-9-]+)([^a-zA-Z0-9]*)$/);
    if (!match) return tok;
    const [, prefix, core, suffix] = match;
    const fixed = correctSingleWord(core, vocabWords);
    return `${prefix}${fixed}${suffix}`;
  });

  const corrected = correctedTokens.join('').replace(/\s+/g, ' ').trim();
  const wasCorrected = corrected.toLowerCase() !== trimmed.toLowerCase();

  const suggestions = getSearchSuggestions(trimmed, corrected, products, phrases);

  return {
    original,
    corrected,
    wasCorrected,
    suggestions,
  };
}

export function getSearchSuggestions(
  rawTrimmed: string,
  corrected: string,
  products: Product[],
  precomputedPhrases?: string[],
): string[] {
  const q = corrected.toLowerCase().trim();
  if (q.length < 2) return [];

  const suggestions: string[] = [];
  const seen = new Set<string>();

  const pushSuggestion = (text: string) => {
    const clean = text.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return;
    seen.add(key);
    suggestions.push(clean);
  };

  if (corrected.toLowerCase() !== rawTrimmed.toLowerCase()) {
    pushSuggestion(corrected);
  }

  // Prioritize matching product names and common dish phrases
  const scored: Array<{ label: string; score: number }> = [];
  const phrases = precomputedPhrases ?? buildSearchVocabulary(products).phrases;

  for (const phrase of phrases) {
    const pLower = phrase.toLowerCase();
    if (pLower === q) continue;
    let score = 0;
    if (pLower.startsWith(q)) score = 100 - phrase.length * 0.1;
    else if (pLower.includes(q)) score = 70 - phrase.length * 0.1;
    else {
      const qWords = q.split(/\s+/).filter((w) => w.length >= 3);
      const hits = qWords.filter((w) => pLower.includes(w)).length;
      if (hits > 0 && hits === qWords.length) score = 60;
    }
    if (score > 0) scored.push({ label: phrase, score });
  }

  scored.sort((a, b) => b.score - a.score);
  for (const item of scored) {
    pushSuggestion(item.label);
    if (suggestions.length >= 6) break;
  }

  return suggestions;
}
