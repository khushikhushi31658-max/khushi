import type { Product } from '../types.ts';
import { getProductBadges, type ProductBadgeTone } from './productHighlights.ts';
import { autocorrectQuery, type AutocorrectResult } from './searchAutocorrect.ts';

export interface FilterTagOption {
  label: string;
  tone: ProductBadgeTone;
  count: number;
}

export interface CatalogueFilterCriteria {
  selectedCategory: string;
  inStockOnly: boolean;
  searchQuery: string;
  selectedTags: string[];
  sortBy: 'featured' | 'price-asc' | 'price-desc';
}

const PRIORITY_HEALTH_TAGS = [
  'High Protein',
  'No Added Sugar',
  'Organic',
  'Whole Wheat',
  'High Fiber',
  'Unpolished',
  'No Preservatives',
  'Cold-Pressed',
  'Probiotic',
  'Roasted, Not Fried',
  'Zero Maida',
  'Zero Cholesterol',
  'No Trans-Fat',
  'Low Fat',
  'Gluten-Free',
  'Dairy-Free',
  'Plant-Based',
  'Calcium Rich',
  'Antibiotic-Free',
  'No Palm Oil',
  'Stone-Ground',
  'No Added Soda',
  'Carbide-Free',
  'Heart-Healthy MUFA',
  'High Curcumin',
  'Rich in Iron',
  'Natural Electrolytes',
] as const;

const PRIORITY_RANK = new Map<string, number>(
  PRIORITY_HEALTH_TAGS.map((label, index) => [label.toLowerCase(), index]),
);

const CURATED_TAG_SET = new Set<string>(
  PRIORITY_HEALTH_TAGS.map((label) => label.toLowerCase()),
);

function getNormalizedTagTokens(product: Product): Set<string> {
  const tokens = new Set<string>();
  for (const badge of getProductBadges(product)) {
    tokens.add(badge.label.toLowerCase());
  }
  if (Array.isArray(product.tags)) {
    for (const raw of product.tags) {
      if (typeof raw === 'string' && raw.trim()) {
        const clean = raw.trim().toLowerCase();
        tokens.add(clean.startsWith('badge:') ? clean.slice(6).trim() : clean);
      }
    }
  }
  if (Array.isArray(product.highlights)) {
    for (const raw of product.highlights) {
      if (typeof raw === 'string' && raw.trim()) {
        tokens.add(raw.trim().toLowerCase());
      }
    }
  }
  return tokens;
}

export function productMatchesSelectedTags(
  product: Product,
  selectedTags: string[],
): boolean {
  if (selectedTags.length === 0) return true;
  const tokens = getNormalizedTagTokens(product);
  return selectedTags.every((tag) => {
    const normalized = tag.trim().toLowerCase();
    if (!normalized) return true;
    if (tokens.has(normalized)) return true;
    // Also tolerate hyphen/space variations such as 'high-protein' vs 'high protein'
    const spaced = normalized.replace(/-/g, ' ');
    const hyphenated = normalized.replace(/\s+/g, '-');
    return tokens.has(spaced) || tokens.has(hyphenated);
  });
}

export function extractAvailableFilterTags(
  allProducts: Product[],
  selectedCategory: string = 'All',
  inStockOnly: boolean = false,
  selectedTags: string[] = [],
): FilterTagOption[] {
  const globalCounts = new Map<string, { label: string; tone: ProductBadgeTone; count: number }>();
  for (const p of allProducts) {
    const seenForProduct = new Set<string>();
    for (const badge of getProductBadges(p)) {
      const key = badge.label.toLowerCase();
      if (seenForProduct.has(key)) continue;
      seenForProduct.add(key);
      const existing = globalCounts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        globalCounts.set(key, { label: badge.label, tone: badge.tone, count: 1 });
      }
    }
  }

  const scopedProducts = allProducts.filter((p) => {
    if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
    if (inStockOnly && !p.inStock) return false;
    return true;
  });

  const scopedCounts = new Map<string, number>();
  for (const p of scopedProducts) {
    const tokens = getNormalizedTagTokens(p);
    for (const [key, entry] of globalCounts.entries()) {
      if (tokens.has(key) || tokens.has(entry.label.toLowerCase())) {
        scopedCounts.set(key, (scopedCounts.get(key) ?? 0) + 1);
      }
    }
  }

  const selectedSet = new Set(selectedTags.map((t) => t.trim().toLowerCase()));
  const options: FilterTagOption[] = [];

  for (const [key, entry] of globalCounts.entries()) {
    const isCurated = CURATED_TAG_SET.has(key);
    const isSelected = selectedSet.has(key);
    // Surface curated health/feature tags and recurring catalogue tags (>= 2 items)
    if (!isCurated && entry.count < 2 && !isSelected) continue;

    const count = scopedCounts.get(key) ?? 0;
    if (count === 0 && !isSelected) continue;

    options.push({
      label: entry.label,
      tone: entry.tone,
      count,
    });
  }

  options.sort((a, b) => {
    const rankA = PRIORITY_RANK.get(a.label.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    const rankB = PRIORITY_RANK.get(b.label.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) return rankA - rankB;
    if (b.count !== a.count) return b.count - a.count;
    return a.label.localeCompare(b.label);
  });

  return options;
}

export function filterCatalogueProducts(
  products: Product[],
  criteria: CatalogueFilterCriteria,
): Product[] {
  const q = criteria.searchQuery.trim().toLowerCase();
  let list = products.filter((p) => {
    if (criteria.selectedCategory !== 'All' && p.category !== criteria.selectedCategory) {
      return false;
    }
    if (criteria.inStockOnly && !p.inStock) return false;
    if (!productMatchesSelectedTags(p, criteria.selectedTags)) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q)) ||
      getProductBadges(p).some((b) => b.label.toLowerCase().includes(q))
    );
  });

  if (criteria.sortBy === 'price-asc') {
    list = [...list].sort((a, b) => a.price - b.price);
  } else if (criteria.sortBy === 'price-desc') {
    list = [...list].sort((a, b) => b.price - a.price);
  }
  return list;
}

export interface CatalogueAutocorrectFilterResult {
  items: Product[];
  autocorrect: AutocorrectResult;
  usedCorrectedQuery: boolean;
}

export function filterCatalogueWithAutocorrect(
  products: Product[],
  criteria: CatalogueFilterCriteria,
): CatalogueAutocorrectFilterResult {
  const autocorrect = autocorrectQuery(criteria.searchQuery, products);
  const directItems = filterCatalogueProducts(products, criteria);
  if (directItems.length > 0 || !autocorrect.wasCorrected) {
    return {
      items: directItems,
      autocorrect,
      usedCorrectedQuery: false,
    };
  }

  const correctedItems = filterCatalogueProducts(products, {
    ...criteria,
    searchQuery: autocorrect.corrected,
  });

  return {
    items: correctedItems,
    autocorrect,
    usedCorrectedQuery: correctedItems.length > 0,
  };
}
