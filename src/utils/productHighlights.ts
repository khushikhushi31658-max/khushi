import type { Product } from '../types.ts';

export type ProductBadgeTone = 'green' | 'amber' | 'neutral';

export interface ProductBadge {
  label: string;
  tone: ProductBadgeTone;
}

interface BadgeRule {
  label: string;
  tone: ProductBadgeTone;
  aliases: string[];
}

const BADGE_RULES: BadgeRule[] = [
  { label: 'Whole Wheat', tone: 'amber', aliases: ['100% whole wheat', 'whole wheat'] },
  { label: 'Zero Maida', tone: 'green', aliases: ['zero maida', 'no maida', 'maida free'] },
  { label: 'High Protein', tone: 'amber', aliases: ['high protein', 'high-protein', 'protein rich'] },
  { label: 'No Added Sugar', tone: 'neutral', aliases: ['no added sugar', 'zero added sugar', 'sugar free', 'sugar-free'] },
  { label: 'Organic', tone: 'green', aliases: ['organic', 'certified organic'] },
  { label: 'High Fiber', tone: 'amber', aliases: ['high fiber', 'high fibre', 'fiber rich'] },
  { label: 'Unpolished', tone: 'amber', aliases: ['unpolished'] },
  { label: 'Cold-Pressed', tone: 'green', aliases: ['cold-pressed', 'cold pressed', 'cold-extracted'] },
  { label: 'Heart-Healthy MUFA', tone: 'green', aliases: ['heart-healthy mufa', 'heart healthy mufa'] },
  { label: 'Zero Cholesterol', tone: 'neutral', aliases: ['zero cholesterol', 'cholesterol free'] },
  { label: 'No Trans-Fat', tone: 'neutral', aliases: ['no trans-fat', 'no trans fat', 'trans fat free', 'zero trans fat'] },
  { label: 'Low Fat', tone: 'green', aliases: ['low fat', 'low fat lean cut'] },
  { label: 'Plant-Based', tone: 'green', aliases: ['plant-based', '100% plant-based', 'plant based'] },
  { label: 'Dairy-Free', tone: 'green', aliases: ['dairy-free', 'dairy free'] },
  { label: 'Gluten-Free', tone: 'neutral', aliases: ['gluten-free', 'gluten free'] },
  { label: 'Probiotic', tone: 'amber', aliases: ['probiotic'] },
  { label: 'Antibiotic-Free', tone: 'amber', aliases: ['antibiotic-free', 'antibiotic free'] },
  { label: 'No Hormones', tone: 'amber', aliases: ['no hormones', 'hormone-free', 'hormone free'] },
  { label: 'Pasture-Raised', tone: 'amber', aliases: ['pasture-raised', 'pasture raised'] },
  { label: 'Roasted, Not Fried', tone: 'amber', aliases: ['roasted, not fried', 'roasted not fried'] },
  { label: 'No Palm Oil', tone: 'neutral', aliases: ['no palm oil', 'palm oil free'] },
  { label: 'Stone-Ground', tone: 'amber', aliases: ['stone-ground', 'stone ground'] },
  { label: 'No Added Soda', tone: 'neutral', aliases: ['no added soda'] },
  { label: 'No Preservatives', tone: 'neutral', aliases: ['no preservatives', 'zero preservatives', 'preservative-free', 'preservative free', 'zero-preservative'] },
  { label: 'Carbide-Free', tone: 'green', aliases: ['carbide-free', 'carbide free'] },
  { label: 'Naturally Ripened', tone: 'green', aliases: ['naturally ripened'] },
  { label: 'Calcium Rich', tone: 'amber', aliases: ['calcium rich'] },
  { label: 'Rich in Iron', tone: 'amber', aliases: ['rich in iron', 'high iron'] },
  { label: 'High Curcumin', tone: 'amber', aliases: ['high curcumin', 'high curcumin (3%+)'] },
  { label: 'Natural Electrolytes', tone: 'green', aliases: ['natural electrolytes'] },
  { label: 'No Artificial Colour', tone: 'neutral', aliases: ['no artificial colour', 'no added colour'] },
  { label: 'No MSG', tone: 'neutral', aliases: ['no msg'] },
  { label: 'Pesticide-Safe', tone: 'green', aliases: ['pesticide-safe', 'hydroponically rinsed'] },
];

const ALIAS_TO_RULE = new Map<string, BadgeRule>();
for (const rule of BADGE_RULES) {
  for (const alias of rule.aliases) {
    ALIAS_TO_RULE.set(alias, rule);
  }
}

/**
 * Attribute/badge tags that must NOT be used as cross-category substitute similarity matches.
 */
export const NON_SUBSTITUTE_MATCH_TAGS = new Set<string>([
  ...ALIAS_TO_RULE.keys(),
  'vegan',
  'halal',
  'vegetarian',
  'healthy snack',
  'protein',
]);

export function getProductBadges(product: Product): ProductBadge[] {
  const badges: ProductBadge[] = [];
  const seen = new Set<string>();

  const addRuleBadge = (rule: BadgeRule) => {
    const key = rule.label.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    badges.push({ label: rule.label, tone: rule.tone });
  };

  // 1. Verified health/nutrition tags from product.tags
  if (Array.isArray(product.tags)) {
    for (const rawTag of product.tags) {
      if (typeof rawTag !== 'string') continue;
      const trimmed = rawTag.trim().toLowerCase();
      if (!trimmed) continue;

      const normalized = trimmed.startsWith('badge:') ? trimmed.slice(6).trim() : trimmed;
      const matchedRule = ALIAS_TO_RULE.get(normalized);
      if (matchedRule) {
        addRuleBadge(matchedRule);
      }
    }
  }

  // 2. Verified explicit highlights (only recognized health-conscious highlights are displayed)
  if (Array.isArray(product.highlights)) {
    for (const rawHighlight of product.highlights) {
      if (typeof rawHighlight !== 'string') continue;
      const matchedRule = ALIAS_TO_RULE.get(rawHighlight.trim().toLowerCase());
      if (matchedRule) {
        addRuleBadge(matchedRule);
      }
    }
  }

  // 3. Strictly factual fallback derivation ONLY when title/description explicitly proves the attribute
  if (badges.length < 3) {
    const text = `${product.name} ${product.description}`.toLowerCase();

    if (text.includes('whole wheat')) {
      addRuleBadge(ALIAS_TO_RULE.get('whole wheat')!);
    }
    if (text.includes('high-protein') || text.includes('high protein')) {
      addRuleBadge(ALIAS_TO_RULE.get('high protein')!);
    }
    if (text.includes('organic')) {
      addRuleBadge(ALIAS_TO_RULE.get('organic')!);
    }
    if (text.includes('zero added sugar') || text.includes('no added sugar')) {
      addRuleBadge(ALIAS_TO_RULE.get('no added sugar')!);
    }
    if (text.includes('cold-pressed') || text.includes('cold-extracted')) {
      addRuleBadge(ALIAS_TO_RULE.get('cold-pressed')!);
    }
    if (text.includes('unpolished')) {
      addRuleBadge(ALIAS_TO_RULE.get('unpolished')!);
    }
    if (text.includes('antibiotic-free')) {
      addRuleBadge(ALIAS_TO_RULE.get('antibiotic-free')!);
    }
    if (text.includes('dairy-free')) {
      addRuleBadge(ALIAS_TO_RULE.get('dairy-free')!);
    }
    if (text.includes('plant-based')) {
      addRuleBadge(ALIAS_TO_RULE.get('plant-based')!);
    }
  }

  // Do NOT emit generic fallback badges (e.g., Freshly Packed / Quality Checked):
  // products without verified health-conscious highlights render zero badges so healthier choices stand out.
  return badges.slice(0, 3);
}

export function getProductHighlights(product: Product): string[] {
  return getProductBadges(product).map((b) => b.label);
}
