import type {
  AllergenOption,
  DietaryOption,
  MatchedIngredientItem,
  Product,
  RawRecipeIngredient,
} from '../types.ts';
import { isProductCompatible, matchIngredientsToCatalogue } from './recipeMatcher.ts';
import { autocorrectQuery } from './searchAutocorrect.ts';

/**
 * Splits user-typed missing items (comma, newline, semicolon, or "and"/"aur")
 * into unique, clean ingredient search phrases.
 */
export function parseManualItemQueries(input: string): string[] {
  const normalized = input
    .replace(/\r?\n/g, ',')
    .replace(/;/g, ',')
    .replace(/\s+(?:and|aur)\s+/gi, ',');

  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of normalized.split(',')) {
    const cleaned = part.replace(/^[-*•\d.)\s]+/, '').trim();
    if (cleaned.length < 2) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result.slice(0, 24);
}

function scoreManualSearch(pool: Product[], queryLower: string): Product[] {
  const tokens = queryLower.split(/[\s,/()-]+/).filter((t) => t.length >= 2);
  return pool
    .map((product) => {
      const nameLower = product.name.toLowerCase();
      const brandLower = product.brand.toLowerCase();
      const catLower = product.category.toLowerCase();
      const descLower = product.description.toLowerCase();
      const tagsLower = product.tags.map((t) => t.toLowerCase());

      let score = 0;
      if (nameLower === queryLower) score += 120;
      else if (nameLower.startsWith(queryLower)) score += 90;
      else if (nameLower.includes(queryLower)) score += 65;

      if (tagsLower.some((t) => t === queryLower)) score += 75;
      else if (tagsLower.some((t) => t.includes(queryLower))) score += 40;

      if (brandLower.includes(queryLower)) score += 35;
      if (catLower.includes(queryLower)) score += 20;
      if (descLower.includes(queryLower)) score += 12;

      for (const tok of tokens) {
        if (nameLower.includes(tok)) score += 25;
        if (tagsLower.some((t) => t.includes(tok))) score += 18;
        if (brandLower.includes(tok)) score += 12;
      }

      if (score > 0 && product.inStock) score += 8;

      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return Number(b.product.inStock) - Number(a.product.inStock);
    })
    .map((entry) => entry.product);
}

/**
 * Searches the grocery catalogue for manual item selection, ranking in-stock
 * and exact/prefix matches first, with automatic typo correction fallback.
 */
export function searchCatalogueForManualAdd(
  query: string,
  catalogue: Product[],
  category = 'All',
): Product[] {
  const q = query.trim().toLowerCase();

  const pool =
    category === 'All'
      ? catalogue
      : catalogue.filter((p) => p.category === category);

  if (!q) {
    return [...pool].sort((a, b) => Number(b.inStock) - Number(a.inStock));
  }

  const direct = scoreManualSearch(pool, q);
  if (direct.length > 0) return direct;

  const auto = autocorrectQuery(q, catalogue);
  if (auto.wasCorrected) {
    return scoreManualSearch(pool, auto.corrected.toLowerCase());
  }

  return [];
}

/**
 * Matches an array of manually typed missing item names against the catalogue.
 */
export function buildManualIngredientItems(
  queries: string[],
  catalogue: Product[],
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
): MatchedIngredientItem[] {
  const rawIngredients: RawRecipeIngredient[] = queries.map((q) => {
    const auto = autocorrectQuery(q, catalogue);
    const effective = auto.wasCorrected ? auto.corrected : q;
    const tokens = effective
      .toLowerCase()
      .split(/[\s,/()-]+/)
      .filter((t) => t.length >= 2);
    return {
      ingredientName: effective,
      requiredQuantity: '1 pack',
      packsNeeded: 1,
      searchKeywords: [effective, ...tokens.slice(0, 4)],
      essential: true,
    };
  });

  const matched = matchIngredientsToCatalogue(
    rawIngredients,
    catalogue,
    dietaryFilters,
    allergenExclusions,
  );

  // Prefix IDs with manual_ and deduplicate identical matched products
  const seenProductIds = new Set<string>();
  const unique: MatchedIngredientItem[] = [];

  for (let i = 0; i < matched.length; i += 1) {
    const item = matched[i];
    if (item.matchedProduct) {
      if (seenProductIds.has(item.matchedProduct.id)) continue;
      seenProductIds.add(item.matchedProduct.id);
    }
    unique.push({
      ...item,
      id: `manual_${Date.now().toString(36)}_${i}_${item.matchedProduct?.id ?? 'unmatched'}`,
    });
  }

  return unique;
}

/**
 * Creates a MatchedIngredientItem directly from a user-selected catalogue Product.
 */
export function createManualItemEntry(
  product: Product,
  catalogue: Product[],
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
  packsNeeded = 1,
): MatchedIngredientItem {
  const compat = isProductCompatible(product, dietaryFilters, allergenExclusions);
  const safePacks = Math.max(1, Math.min(12, Math.round(packsNeeded)));

  if (!compat.compatible || !product.inStock || product.stockCount <= 0) {
    const [matched] = matchIngredientsToCatalogue(
      [
        {
          ingredientName: product.name,
          requiredQuantity: product.unit,
          packsNeeded: safePacks,
          searchKeywords: [product.name, ...product.tags.slice(0, 3)],
          essential: true,
        },
      ],
      catalogue,
      dietaryFilters,
      allergenExclusions,
    );
    return {
      ...matched,
      id: `manual_${Date.now().toString(36)}_${product.id}`,
      matchedProduct: product,
    };
  }

  return {
    id: `manual_${Date.now().toString(36)}_${product.id}`,
    ingredientName: product.name,
    requiredQuantity: product.unit,
    packsNeeded: safePacks,
    essential: true,
    matchedProduct: product,
    status: 'available',
    substitutes: [],
    selectedSubstituteId: null,
    decision: 'approved',
  };
}
