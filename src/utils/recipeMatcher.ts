import type {
  AllergenOption,
  CartItem,
  DietaryOption,
  MatchedIngredientItem,
  Product,
  RawRecipeIngredient,
} from '../types.ts';
import { NON_SUBSTITUTE_MATCH_TAGS } from './productHighlights.ts';

export function isProductCompatible(
  product: Product,
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
): { compatible: boolean; reason?: string } {
  for (const pref of dietaryFilters) {
    if (!product.dietary.includes(pref)) {
      return { compatible: false, reason: `Not ${pref}` };
    }
  }

  for (const allergen of allergenExclusions) {
    if (product.allergens.includes(allergen)) {
      return { compatible: false, reason: `Contains ${allergen}` };
    }
  }

  return { compatible: true };
}

function scoreProductMatch(product: Product, keywords: string[], ingredientName: string): number {
  const nameLower = product.name.toLowerCase();
  const tagsLower = product.tags.map((t) => t.toLowerCase());
  const ingLower = ingredientName.toLowerCase();
  let score = 0;

  if (nameLower.includes(ingLower)) score += 45;

  for (const kw of keywords) {
    const k = kw.toLowerCase().trim();
    if (!k) continue;
    if (tagsLower.includes(k)) score += 35;
    else if (tagsLower.some((t) => t.includes(k) || k.includes(t))) score += 20;
    if (nameLower.includes(k)) score += 25;
  }

  // Slight tie-breaker preference for exact word hits
  const ingWords = ingLower.split(/[\s,/()-]+/).filter((w) => w.length >= 3);
  for (const word of ingWords) {
    if (nameLower.includes(word)) score += 8;
    if (tagsLower.some((t) => t.includes(word))) score += 8;
  }

  return score;
}

export function findCompliantSubstitutes(
  primaryProduct: Product,
  catalogue: Product[],
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
): Product[] {
  const candidates: Product[] = [];
  const wantsPlantBased =
    dietaryFilters.includes('vegetarian') || dietaryFilters.includes('vegan');
  const isPoultryOrMeat =
    primaryProduct.category === 'Meat and poultry' &&
    !primaryProduct.dietary.includes('vegetarian');

  for (const subId of primaryProduct.substituteIds) {
    const sub = catalogue.find((p) => p.id === subId);
    if (!sub || !sub.inStock) continue;
    if (!isProductCompatible(sub, dietaryFilters, allergenExclusions).compatible) continue;

    // For non-veg meat cuts when user has NOT selected Veg/Vegan, offer only true meat/poultry cuts
    if (isPoultryOrMeat && !wantsPlantBased && sub.dietary.includes('vegetarian')) {
      continue;
    }

    candidates.push(sub);
  }

  return candidates;
}

function getAmbiguousCandidates(
  ambiguousCategory: 'cooking_oil' | 'chilli' | undefined,
  ingredientName: string,
  catalogue: Product[],
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
): { isAmbiguous: boolean; candidates: Product[] } {
  const lower = ingredientName.toLowerCase();
  const category =
    ambiguousCategory ??
    (lower === 'cooking oil' || lower === 'oil'
      ? 'cooking_oil'
      : lower === 'chilli' || lower === 'chili'
        ? 'chilli'
        : undefined);

  if (!category) return { isAmbiguous: false, candidates: [] };

  const targetIds =
    category === 'cooking_oil'
      ? ['prod_sunflower_oil', 'prod_groundnut_oil', 'prod_olive_oil']
      : ['prod_kashmiri_chilli', 'prod_tikhalal_chilli', 'prod_green_chillies'];

  const candidates = targetIds
    .map((id) => catalogue.find((p) => p.id === id))
    .filter(
      (p): p is Product =>
        Boolean(p && p.inStock && isProductCompatible(p, dietaryFilters, allergenExclusions).compatible),
    );

  return {
    isAmbiguous: candidates.length >= 2,
    candidates,
  };
}

export function matchIngredientsToCatalogue(
  rawIngredients: RawRecipeIngredient[],
  catalogue: Product[],
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
): MatchedIngredientItem[] {
  return rawIngredients.map((raw, idx) => {
    const ambiguous = getAmbiguousCandidates(
      raw.ambiguousCategory,
      raw.ingredientName,
      catalogue,
      dietaryFilters,
      allergenExclusions,
    );

    if (ambiguous.isAmbiguous) {
      return {
        id: `ing_${idx}_ambiguous_${raw.ingredientName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        ingredientName: raw.ingredientName,
        requiredQuantity: raw.requiredQuantity,
        packsNeeded: raw.packsNeeded,
        essential: raw.essential,
        matchedProduct: ambiguous.candidates[0] ?? null,
        status: 'low_confidence',
        substitutes: [],
        selectedSubstituteId: null,
        decision: 'pending',
        matchConfidence: 64,
        lowConfidenceCandidates: ambiguous.candidates,
        pantryFlag: raw.pantryFlag,
      };
    }

    const scored = catalogue
      .map((product) => ({
        product,
        score: scoreProductMatch(product, raw.searchKeywords, raw.ingredientName),
      }))
      .filter((entry) => entry.score >= 15)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const aCompat = isProductCompatible(a.product, dietaryFilters, allergenExclusions).compatible ? 1 : 0;
        const bCompat = isProductCompatible(b.product, dietaryFilters, allergenExclusions).compatible ? 1 : 0;
        return bCompat - aCompat;
      });

    const best = scored[0]?.product ?? null;

    if (!best) {
      return {
        id: `ing_${idx}_${raw.ingredientName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        ingredientName: raw.ingredientName,
        requiredQuantity: raw.requiredQuantity,
        packsNeeded: raw.packsNeeded,
        essential: raw.essential,
        matchedProduct: null,
        status: 'unmatched',
        substitutes: [],
        selectedSubstituteId: null,
        decision: 'skipped',
        matchConfidence: 0,
      };
    }

    const compat = isProductCompatible(best, dietaryFilters, allergenExclusions);
    const substitutes = findCompliantSubstitutes(best, catalogue, dietaryFilters, allergenExclusions);
    const wantsPlantBased =
      dietaryFilters.includes('vegetarian') || dietaryFilters.includes('vegan');
    const isBestPoultryOrMeat =
      best.category === 'Meat and poultry' && !best.dietary.includes('vegetarian');
    const bestLower = best.name.toLowerCase();
    const brandAlternatives = scored
      .slice(1, 4)
      .map((s) => s.product)
      .filter((p) => {
        if (p.id === best.id || !p.inStock) return false;
        if (!isProductCompatible(p, dietaryFilters, allergenExclusions).compatible) return false;
        if (isBestPoultryOrMeat && !wantsPlantBased && p.dietary.includes('vegetarian')) {
          return false;
        }
        const pLower = p.name.toLowerCase();
        if (bestLower.includes('chicken') && pLower.includes('mutton')) return false;
        if (bestLower.includes('mutton') && pLower.includes('chicken')) return false;
        return true;
      })
      .slice(0, 2);

    if (!compat.compatible) {
      return {
        id: `ing_${idx}_${best.id}`,
        ingredientName: raw.ingredientName,
        requiredQuantity: raw.requiredQuantity,
        packsNeeded: raw.packsNeeded,
        essential: raw.essential,
        matchedProduct: best,
        status: 'restricted',
        restrictionReason: compat.reason,
        substitutes,
        selectedSubstituteId: substitutes[0]?.id ?? null,
        decision: 'pending',
        matchConfidence: 88,
        pantryFlag: raw.pantryFlag,
      };
    }

    if (!best.inStock || best.stockCount <= 0) {
      return {
        id: `ing_${idx}_${best.id}`,
        ingredientName: raw.ingredientName,
        requiredQuantity: raw.requiredQuantity,
        packsNeeded: raw.packsNeeded,
        essential: raw.essential,
        matchedProduct: best,
        status: 'out_of_stock',
        substitutes,
        selectedSubstituteId: substitutes[0]?.id ?? null,
        decision: 'pending',
        matchConfidence: 93,
        pantryFlag: raw.pantryFlag,
      };
    }

    return {
      id: `ing_${idx}_${best.id}`,
      ingredientName: raw.ingredientName,
      requiredQuantity: raw.requiredQuantity,
      packsNeeded: raw.packsNeeded,
      essential: raw.essential,
      matchedProduct: best,
      status: 'available',
      substitutes: [],
      selectedSubstituteId: null,
      decision: 'approved',
      matchConfidence: 96,
      pantryFlag: raw.pantryFlag,
      packMatchNote: `Needs ${raw.requiredQuantity} · Auto-matched ${best.unit} pack`,
      brandAlternatives,
    };
  });
}

export function getMealAddonsForDish(
  dishName: string,
  catalogue: Product[],
  dietaryFilters: DietaryOption[],
  allergenExclusions: AllergenOption[],
): Product[] {
  const lower = dishName.toLowerCase();
  let preferredIds: string[] = ['prod_creamy_curd', 'prod_gulab_jamun', 'prod_nimbu_cooler'];

  if (lower.includes('paneer') || lower.includes('palak')) {
    preferredIds = ['prod_britannia_wheat_bread', 'prod_creamy_curd', 'prod_gulab_jamun'];
  } else if (lower.includes('pasta')) {
    preferredIds = ['prod_coconut_water', 'prod_trail_mix', 'prod_gulab_jamun'];
  } else if (lower.includes('dosa')) {
    preferredIds = ['prod_filter_coffee', 'prod_coconut_water', 'prod_gulab_jamun'];
  }

  return preferredIds
    .map((id) => catalogue.find((p) => p.id === id))
    .filter(
      (p): p is Product =>
        Boolean(p && p.inStock && isProductCompatible(p, dietaryFilters, allergenExclusions).compatible),
    );
}

export function buildApprovedCartItems(items: MatchedIngredientItem[], dishName: string): CartItem[] {
  const result: CartItem[] = [];

  for (const item of items) {
    if (item.decision !== 'approved' || item.packsNeeded <= 0) continue;

    if ((item.status === 'available' || item.status === 'low_confidence') && item.matchedProduct) {
      result.push({
        productId: item.matchedProduct.id,
        quantity: item.packsNeeded,
        addedFromDish: dishName,
      });
    } else if (
      (item.status === 'out_of_stock' || item.status === 'restricted') &&
      item.selectedSubstituteId
    ) {
      result.push({
        productId: item.selectedSubstituteId,
        quantity: item.packsNeeded,
        addedFromDish: dishName,
        substitutedFor: item.matchedProduct?.name ?? item.ingredientName,
      });
    }
  }

  return result;
}
