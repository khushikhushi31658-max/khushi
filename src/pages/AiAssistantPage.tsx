import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChefHat,
  ClipboardList,
  Flag,
  Loader2,
  MapPin,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductImage } from '../components/ProductImage.tsx';
import { AutocorrectSearchInput } from '../components/AutocorrectSearchInput.tsx';
import { buildApprovedCartItems } from '../utils/recipeMatcher.ts';
import {
  buildManualIngredientItems,
  createManualItemEntry,
  parseManualItemQueries,
  searchCatalogueForManualAdd,
} from '../utils/manualListMatcher.ts';
import { autocorrectQuery } from '../utils/searchAutocorrect.ts';
import { getProductHighlights } from '../utils/productHighlights.ts';
import type { AllergenOption, DietaryOption, MatchedIngredientItem, Product } from '../types.ts';

const SAMPLE_DISHES = [
  'Biryani for 6, need it in 30 minutes',
  'Dal chawal for 2',
  'Paneer butter masala for 4',
  'Pasta night for 3',
  'Mujhe 4 logon ke liye masala dosa banana hai',
];

const QUICK_MISSING_EXAMPLES = [
  'paneer, fresh cream, kasuri methi, butter',
  'dosa batter, curry leaves, coconut water',
  'basmati rice, garam masala, coriander, curd',
];

const QUICK_DIET_MODES: Array<{ id: 'all' | DietaryOption; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'vegetarian', label: 'Veg' },
  { id: 'jain', label: 'Jain' },
  { id: 'vegan', label: 'Vegan' },
];

const SERVING_OPTIONS = [2, 4, 6, 8];

const ALLERGEN_OPTIONS: Array<{ id: AllergenOption; label: string }> = [
  { id: 'dairy', label: 'No Dairy' },
  { id: 'nuts', label: 'No Nuts' },
  { id: 'gluten', label: 'No Gluten' },
  { id: 'soy', label: 'No Soy' },
];

export const AiAssistantPage: React.FC = () => {
  const {
    products,
    categories,
    activeStore,
    assistantMode,
    setAssistantMode,
    manualListItems,
    setManualListItems,
    aiPromptInput,
    setAiPromptInput,
    aiResult,
    setAiResult,
    aiLoading,
    aiPipelineStep,
    aiError,
    runDishToCart,
    dietaryPreferences,
    allergenExclusions,
    setSingleDietMode,
    toggleAllergenExclusion,
    addToCart,
    addBulkToCart,
    setCartDrawerOpen,
    openProductModal,
    navigate,
    showToast,
    flagWrongAiItem,
    recordSubAccepted,
  } = useApp();

  // Serving scaler state
  const [selectedServings, setSelectedServings] = useState<number>(4);

  // Manual mode local input state
  const [manualTextInput, setManualTextInput] = useState('');
  const [manualPickerSearch, setManualPickerSearch] = useState('');
  const [manualPickerCategory, setManualPickerCategory] = useState('All');

  // Inline "+ Add Missing Item" inside AI results checklist
  const [aiExtraQuery, setAiExtraQuery] = useState('');

  // Low-confidence "Choose Your Match" drawer state
  const [matchDrawerItemId, setMatchDrawerItemId] = useState<string | null>(null);

  const activeQuickDiet: 'all' | DietaryOption = dietaryPreferences.includes('jain')
    ? 'jain'
    : dietaryPreferences.includes('vegan')
      ? 'vegan'
      : dietaryPreferences.includes('vegetarian')
        ? 'vegetarian'
        : 'all';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runDishToCart(aiPromptInput);
  };

  const handleSelectServings = (servings: number) => {
    setSelectedServings(servings);
    const activePrompt = aiPromptInput.trim() || aiResult?.dishName;
    if (aiResult && activePrompt) {
      void runDishToCart(activePrompt, false, {
        servingsOverride: servings,
        regionalVariant: aiResult.selectedVariant,
      });
    }
  };

  const handleSelectDietMode = (mode: 'all' | DietaryOption) => {
    setSingleDietMode(mode);
    const nextDiet: DietaryOption[] = mode === 'all' ? [] : [mode];
    const activePrompt = aiPromptInput.trim() || aiResult?.dishName;
    if (aiResult && activePrompt) {
      void runDishToCart(activePrompt, false, {
        servingsOverride: aiResult.servings,
        regionalVariant: aiResult.selectedVariant,
        dietaryOverride: nextDiet,
      });
    }
  };

  // --- Shared Item List Helpers ---
  const updateList = (
    target: 'ai' | 'manual',
    updater: (items: MatchedIngredientItem[]) => MatchedIngredientItem[],
  ) => {
    if (target === 'ai') {
      setAiResult((prev) => (prev ? { ...prev, ingredients: updater(prev.ingredients) } : prev));
    } else {
      setManualListItems((prev) => updater(prev));
    }
  };

  const handleAcceptSubstitute = (target: 'ai' | 'manual', itemId: string, subId: string) => {
    updateList(target, (items) =>
      items.map((ing) =>
        ing.id === itemId
          ? {
              ...ing,
              selectedSubstituteId: subId,
              decision: 'approved',
              packsNeeded: Math.max(1, ing.packsNeeded),
            }
          : ing,
      ),
    );
    if (target === 'ai') {
      recordSubAccepted();
    }
    showToast('Smart swap accepted');
  };

  const handleSkipItem = (target: 'ai' | 'manual', itemId: string) => {
    updateList(target, (items) =>
      items.map((ing) => (ing.id === itemId ? { ...ing, decision: 'skipped' } : ing)),
    );
  };

  const handleToggleAvailable = (target: 'ai' | 'manual', itemId: string) => {
    updateList(target, (items) =>
      items.map((ing) => {
        if (ing.id !== itemId) return ing;
        const nextDecision = ing.decision === 'approved' ? 'skipped' : 'approved';
        return {
          ...ing,
          decision: nextDecision,
          packsNeeded: nextDecision === 'approved' ? Math.max(1, ing.packsNeeded) : 0,
        };
      }),
    );
  };

  const handlePantrySkipToggle = (target: 'ai' | 'manual', itemId: string, skipForPantry: boolean) => {
    updateList(target, (items) =>
      items.map((ing) => {
        if (ing.id !== itemId) return ing;
        return {
          ...ing,
          decision: skipForPantry ? 'skipped' : 'approved',
          packsNeeded: skipForPantry ? 0 : Math.max(1, ing.packsNeeded || 1),
        };
      }),
    );
    if (skipForPantry) {
      showToast('Marked as already in pantry — skipped from cart');
    }
  };

  const handleSwitchBrandAlternative = (
    target: 'ai' | 'manual',
    itemId: string,
    productId: string,
  ) => {
    const candidate = products.find((p) => p.id === productId);
    if (!candidate) return;
    updateList(target, (items) =>
      items.map((ing) => {
        if (ing.id !== itemId) return ing;
        return {
          ...ing,
          matchedProduct: candidate,
          status: candidate.inStock ? 'available' : 'out_of_stock',
          decision: candidate.inStock ? 'approved' : 'pending',
          matchConfidence: 96,
          packsNeeded: Math.max(1, ing.packsNeeded),
        };
      }),
    );
    showToast(`Switched to ${candidate.brand} ${candidate.name} (${candidate.unit})`);
  };

  const handlePickLowConfidenceSku = (itemId: string, chosen: Product) => {
    setAiResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ingredients: prev.ingredients.map((ing) =>
          ing.id === itemId
            ? {
                ...ing,
                matchedProduct: chosen,
                status: chosen.inStock ? 'available' : 'out_of_stock',
                decision: chosen.inStock ? 'approved' : 'pending',
                matchConfidence: 98,
                packsNeeded: Math.max(1, ing.packsNeeded),
              }
            : ing,
        ),
      };
    });
    setMatchDrawerItemId(null);
    showToast(`Confirmed SKU: ${chosen.name} (${chosen.unit})`);
  };

  const handlePacksChange = (target: 'ai' | 'manual', itemId: string, delta: number) => {
    updateList(target, (items) =>
      items.map((ing) => {
        if (ing.id !== itemId) return ing;
        const nextPacks = Math.max(0, Math.min(12, ing.packsNeeded + delta));
        const isIssue = ing.status === 'out_of_stock' || ing.status === 'restricted';
        let nextDecision = ing.decision;
        if (nextPacks === 0) {
          nextDecision = 'skipped';
        } else if (ing.packsNeeded === 0 && delta > 0) {
          nextDecision = isIssue && !ing.selectedSubstituteId ? 'pending' : 'approved';
        }
        return { ...ing, packsNeeded: nextPacks, decision: nextDecision };
      }),
    );
  };

  const handleRemoveItem = (target: 'ai' | 'manual', itemId: string) => {
    updateList(target, (items) => items.filter((item) => item.id !== itemId));
  };

  const handleSelectAllAi = (selectAll: boolean) => {
    setAiResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ingredients: prev.ingredients.map((ing) => {
          if (ing.status === 'available') {
            return {
              ...ing,
              decision: selectAll ? 'approved' : 'skipped',
              packsNeeded: selectAll ? Math.max(1, ing.packsNeeded) : 0,
            };
          }
          return ing;
        }),
      };
    });
  };

  // Manual text list matcher
  const handleManualTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const queries = parseManualItemQueries(manualTextInput);
    if (queries.length === 0) return;

    const matched = buildManualIngredientItems(
      queries,
      products,
      dietaryPreferences,
      allergenExclusions,
    );

    setManualListItems((prev) => {
      const existingProductIds = new Set(
        prev.map((p) => p.matchedProduct?.id).filter((id): id is string => Boolean(id)),
      );
      const next = [...prev];
      let addedCount = 0;

      for (const item of matched) {
        if (item.matchedProduct && existingProductIds.has(item.matchedProduct.id)) {
          const idx = next.findIndex((p) => p.matchedProduct?.id === item.matchedProduct?.id);
          if (idx >= 0) {
            next[idx] = {
              ...next[idx],
              packsNeeded: Math.min(12, next[idx].packsNeeded + 1),
            };
          }
        } else {
          if (item.matchedProduct) existingProductIds.add(item.matchedProduct.id);
          next.push(item);
          addedCount += 1;
        }
      }

      showToast(
        addedCount > 0
          ? `Added ${addedCount} ${addedCount === 1 ? 'item' : 'items'} to your missing-items list`
          : 'Updated quantities in your missing-items list',
      );
      return next;
    });

    setManualTextInput('');
  };

  const handlePickProductForManualList = (product: Product) => {
    setManualListItems((prev) => {
      const existingIdx = prev.findIndex((item) => item.matchedProduct?.id === product.id);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          decision: 'approved',
          packsNeeded: Math.min(12, updated[existingIdx].packsNeeded + 1),
        };
        return updated;
      }
      const entry = createManualItemEntry(
        product,
        products,
        dietaryPreferences,
        allergenExclusions,
        1,
      );
      return [...prev, entry];
    });
    showToast(`Added ${product.name} to your manual list`);
  };

  const handleAddExtraProductToAi = (product: Product) => {
    setAiResult((prev) => {
      if (!prev) return prev;
      const existingIdx = prev.ingredients.findIndex((i) => i.matchedProduct?.id === product.id);
      if (existingIdx >= 0) {
        const updated = [...prev.ingredients];
        updated[existingIdx] = {
          ...updated[existingIdx],
          decision: 'approved',
          packsNeeded: Math.min(12, updated[existingIdx].packsNeeded + 1),
        };
        return { ...prev, ingredients: updated };
      }
      const entry = createManualItemEntry(
        product,
        products,
        dietaryPreferences,
        allergenExclusions,
        1,
      );
      return {
        ...prev,
        ingredients: [...prev.ingredients, entry],
      };
    });
    setAiExtraQuery('');
    showToast(`Added ${product.name} to recipe list`);
  };

  const getApprovedPrice = (items: MatchedIngredientItem[]): number => {
    let total = 0;
    for (const item of items) {
      if (item.decision !== 'approved') continue;
      if (item.status === 'available' && item.matchedProduct) {
        total += item.matchedProduct.price * item.packsNeeded;
      } else if (
        (item.status === 'out_of_stock' || item.status === 'restricted') &&
        item.selectedSubstituteId
      ) {
        const sub = item.substitutes.find((s) => s.id === item.selectedSubstituteId);
        if (sub) total += sub.price * item.packsNeeded;
      }
    }
    return total;
  };

  const pickerAutocorrect = useMemo(
    () => autocorrectQuery(manualPickerSearch, products),
    [manualPickerSearch, products],
  );

  const pickerProducts = useMemo(
    () => searchCatalogueForManualAdd(manualPickerSearch, products, manualPickerCategory).slice(0, 6),
    [manualPickerSearch, products, manualPickerCategory],
  );

  const aiExtraMatches = useMemo(() => {
    if (!aiExtraQuery.trim()) return [];
    return searchCatalogueForManualAdd(aiExtraQuery, products).slice(0, 5);
  }, [aiExtraQuery, products]);

  const approvedCartItems = aiResult
    ? buildApprovedCartItems(aiResult.ingredients, aiResult.dishName)
    : [];
  const pendingSubstitutions = aiResult
    ? aiResult.ingredients.filter(
        (i) => (i.status === 'out_of_stock' || i.status === 'restricted') && i.decision === 'pending',
      )
    : [];
  const lowConfidenceItems = aiResult
    ? aiResult.ingredients.filter((i) => i.status === 'low_confidence')
    : [];
  const approvedTotal = aiResult ? getApprovedPrice(aiResult.ingredients) : 0;

  const manualApprovedCartItems = buildApprovedCartItems(
    manualListItems,
    'Manual Missing Items',
  );
  const manualPendingSubstitutions = manualListItems.filter(
    (i) => (i.status === 'out_of_stock' || i.status === 'restricted') && i.decision === 'pending',
  );
  const manualApprovedTotal = getApprovedPrice(manualListItems);

  const handleAddApproved = async (target: 'ai' | 'manual') => {
    const itemsToAdd = target === 'ai' ? approvedCartItems : manualApprovedCartItems;
    if (itemsToAdd.length === 0) return;
    await addBulkToCart(itemsToAdd, target);
    setCartDrawerOpen(true);
  };

  const drawerItem = useMemo(
    () => aiResult?.ingredients.find((i) => i.id === matchDrawerItemId) ?? null,
    [aiResult, matchDrawerItemId],
  );

  const renderIngredientRow = (item: MatchedIngredientItem, target: 'ai' | 'manual') => {
    const isIssue = item.status === 'out_of_stock' || item.status === 'restricted';
    const isSkippedForPantry = Boolean(item.pantryFlag && item.decision === 'skipped');

    return (
      <div
        key={item.id}
        className={`bg-white rounded-2xl border p-4 sm:p-5 space-y-3 transition-colors ${
          item.wrongItemFlagged
            ? 'border-[#FCA5A5] bg-[#FEF2F2]/30'
            : item.status === 'low_confidence'
              ? 'border-[#F59E0B] bg-[#FFFBEB]/40'
              : 'border-[#E3E7DF]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {item.matchedProduct && (
              <button
                type="button"
                onClick={() => openProductModal(item.matchedProduct!.id)}
                aria-label={`Inspect ${item.matchedProduct.name}`}
                className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#E3E7DF] shrink-0 hover:border-[#2F6B4F] transition-colors"
              >
                <ProductImage product={item.matchedProduct} size="xs" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#526158]">
                <span>Needed: {item.requiredQuantity}</span>
                <span aria-hidden="true">·</span>
                <span>{target === 'manual' ? 'Manual Pick' : item.essential ? 'Essential' : 'Optional'}</span>
                {item.status === 'available' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#2F6B4F]">In Stock</span>
                  </>
                )}
                {item.status === 'out_of_stock' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B45309]">Out of Stock</span>
                  </>
                )}
                {item.status === 'restricted' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B91C1C]">
                      Filtered ({item.restrictionReason})
                    </span>
                  </>
                )}
                {item.status === 'low_confidence' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B45309]">
                      Low Match ({item.matchConfidence ?? 64}%)
                    </span>
                  </>
                )}
              </div>

              {item.matchedProduct ? (
                <button
                  type="button"
                  onClick={() => openProductModal(item.matchedProduct!.id)}
                  className="font-display text-base font-bold text-[#17211B] hover:text-[#2F6B4F] mt-0.5 truncate block text-left max-w-full transition-colors"
                >
                  {item.matchedProduct.name}
                </button>
              ) : (
                <h3 className="font-display text-base font-bold text-[#17211B] mt-0.5 truncate">
                  {item.ingredientName}
                </h3>
              )}

              {item.matchedProduct && (
                <>
                  {getProductHighlights(item.matchedProduct).length > 0 && (
                    <p className="text-xs font-medium text-[#9A5520] mt-0.5">
                      {getProductHighlights(item.matchedProduct).map((feature, fIdx) => (
                        <React.Fragment key={feature}>
                          {fIdx > 0 && (
                            <span className="mx-1.5 text-[#D2B496]" aria-hidden="true">
                              ·
                            </span>
                          )}
                          <span>{feature}</span>
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                  <p className="text-xs text-[#526158] mt-0.5">
                    {item.matchedProduct.brand} <span aria-hidden="true">·</span>{' '}
                    {item.matchedProduct.unit} <span aria-hidden="true">·</span> ₹
                    {item.matchedProduct.price} each
                    {item.packMatchNote && (
                      <>
                        {' '}
                        <span aria-hidden="true">·</span>{' '}
                        <span className="text-[#2F6B4F] font-medium">{item.packMatchNote}</span>
                      </>
                    )}
                  </p>
                </>
              )}

              {/* Brand / Pack Size Edit Selector */}
              {item.status === 'available' &&
                item.matchedProduct &&
                item.brandAlternatives &&
                item.brandAlternatives.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label
                      htmlFor={`alt-${item.id}`}
                      className="text-[11px] font-semibold text-[#526158]"
                    >
                      Brand / Size:
                    </label>
                    <select
                      id={`alt-${item.id}`}
                      value={item.matchedProduct.id}
                      onChange={(e) => handleSwitchBrandAlternative(target, item.id, e.target.value)}
                      className="px-2 py-1 rounded-lg bg-[#F7F8F5] border border-[#D9DFD5] text-xs font-medium text-[#17211B] focus:outline-none focus:border-[#2F6B4F]"
                    >
                      {[
                        item.matchedProduct,
                        ...item.brandAlternatives.filter((a) => a.id !== item.matchedProduct?.id),
                      ].map((alt) => (
                        <option key={alt.id} value={alt.id}>
                          {alt.brand} · {alt.unit} · ₹{alt.price}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
            {item.status === 'unmatched' && (
              <button
                type="button"
                onClick={() => navigate('catalogue')}
                className="px-3 py-1.5 rounded-lg border border-[#D9DFD5] text-xs font-semibold text-[#2F6B4F] hover:bg-[#F7F8F5]"
              >
                Browse Catalogue
              </button>
            )}

            {item.status === 'available' && item.matchedProduct && (
              <>
                <div className="inline-flex items-center border border-[#D9DFD5] rounded-lg">
                  <button
                    type="button"
                    disabled={item.packsNeeded <= 0}
                    onClick={() => handlePacksChange(target, item.id, -1)}
                    aria-label={`Decrease packs for ${item.matchedProduct.name}`}
                    className="px-2.5 py-1 text-xs font-bold hover:bg-[#F7F8F5] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    −
                  </button>
                  <span className="px-2.5 text-xs font-bold tabular-nums">
                    {item.packsNeeded} {item.packsNeeded === 1 ? 'pack' : 'packs'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePacksChange(target, item.id, 1)}
                    aria-label={`Increase packs for ${item.matchedProduct.name}`}
                    className="px-2.5 py-1 text-xs font-bold hover:bg-[#F7F8F5]"
                  >
                    +
                  </button>
                </div>

                <span className="text-sm font-bold text-[#17211B] tabular-nums w-14 text-right">
                  ₹{item.matchedProduct.price * item.packsNeeded}
                </span>

                <button
                  type="button"
                  onClick={() => handleToggleAvailable(target, item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    item.decision === 'approved' && item.packsNeeded > 0
                      ? 'bg-[#EEF4F0] text-[#2F6B4F] border border-[#2F6B4F]/30'
                      : 'bg-[#F7F8F5] text-[#6B7A71] border border-[#D9DFD5]'
                  }`}
                >
                  {item.decision === 'approved' && item.packsNeeded > 0 ? 'Included' : 'Skipped'}
                </button>
              </>
            )}

            {target === 'ai' && item.matchedProduct && (
              <button
                type="button"
                onClick={() => flagWrongAiItem(item.id)}
                title="Report inaccurate ingredient match"
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                  item.wrongItemFlagged
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                    : 'bg-white text-[#6B7A71] border-[#E3E7DF] hover:text-[#17211B]'
                }`}
              >
                <Flag className="w-3 h-3" />
                <span>{item.wrongItemFlagged ? 'Flagged' : 'Wrong item?'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleRemoveItem(target, item.id)}
              aria-label={`Cancel ${item.matchedProduct?.name ?? item.ingredientName} from list`}
              title="Cancel item"
              className="p-1.5 rounded-lg text-[#6B7A71] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Pantry Awareness Checkbox */}
        {target === 'ai' && item.pantryFlag && item.status === 'available' && (
          <div className="pt-2.5 border-t border-[#F0F3EE] flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#526158] cursor-pointer">
              <input
                type="checkbox"
                checked={isSkippedForPantry}
                onChange={(e) => handlePantrySkipToggle(target, item.id, e.target.checked)}
                className="accent-[#2F6B4F] rounded"
              />
              <PackageCheck className="w-3.5 h-3.5 text-[#2F6B4F]" />
              <span>
                <strong className="text-[#17211B]">{item.pantryFlag}</strong> — Skip from this cart
              </span>
            </label>
          </div>
        )}

        {/* Low-Confidence Intercept (<75% Match): Opens "Choose Your Match" Drawer */}
        {target === 'ai' &&
          item.status === 'low_confidence' &&
          item.lowConfidenceCandidates &&
          item.lowConfidenceCandidates.length > 0 && (
            <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs text-[#78350F]">
                <strong>Ambiguous ingredient ({item.ingredientName})</strong> —{' '}
                {item.matchConfidence ?? 64}% confidence. Pick an exact SKU instead of auto-adding.
              </p>
              <button
                type="button"
                onClick={() => setMatchDrawerItemId(item.id)}
                className="px-3.5 py-1.5 rounded-lg bg-[#F2A900] hover:bg-[#D99700] text-[#17211B] text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                Choose Your Match ({item.lowConfidenceCandidates.length} SKUs)
              </button>
            </div>
          )}

        {/* Smart Substitution Box (only when out of stock or restricted) */}
        {isIssue && (
          <div className="pt-3 border-t border-[#F0F3EE]">
            {item.substitutes.length === 0 ? (
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#78350F]">
                {item.matchedProduct?.name ?? item.ingredientName} is unavailable or restricted under
                your diet settings, and no compliant substitute is in stock at {activeStore.name}.
              </div>
            ) : (
              <div className="space-y-2.5">
                {item.substitutes.map((sub) => {
                  const isAccepted =
                    item.decision === 'approved' && item.selectedSubstituteId === sub.id;
                  const originalLabel = item.matchedProduct?.name ?? item.ingredientName;
                  return (
                    <div
                      key={sub.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isAccepted
                          ? 'bg-[#EEF4F0] border-[#2F6B4F]'
                          : 'bg-[#FFFBEB] border-[#FDE68A]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => openProductModal(sub.id)}
                          aria-label={`Inspect swap ${sub.name}`}
                          className="w-11 h-11 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0"
                        >
                          <ProductImage product={sub} size="xs" />
                        </button>
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-bold text-[#78350F]">
                            {item.status === 'out_of_stock'
                              ? `${originalLabel} is out of stock. Smart Swap: ${sub.name} (${sub.unit}) — Similar flavor, in stock`
                              : `Filtered (${item.restrictionReason}). Diet-safe Swap: ${sub.name} (${sub.unit})`}
                          </p>
                          <p className="text-xs text-[#526158] tabular-nums">
                            {sub.brand} <span aria-hidden="true">·</span> ₹{sub.price} ×{' '}
                            {Math.max(1, item.packsNeeded)} = ₹
                            {sub.price * Math.max(1, item.packsNeeded)}
                            {dietaryPreferences.length > 0 && (
                              <span className="ml-2 text-[#2F6B4F] font-semibold">
                                · Verified {dietaryPreferences.join(' & ')} safe
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAcceptSubstitute(target, item.id, sub.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                            isAccepted
                              ? 'bg-[#2F6B4F] text-white'
                              : 'bg-white border border-[#2F6B4F] text-[#2F6B4F] hover:bg-[#2F6B4F] hover:text-white'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isAccepted ? 'Swap Accepted' : 'Accept Swap'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSkipItem(target, item.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border transition-colors ${
                            item.decision === 'skipped'
                              ? 'bg-[#17211B] text-white border-[#17211B]'
                              : 'bg-white text-[#526158] border-[#D9DFD5] hover:bg-[#ECEFE9]'
                          }`}
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Skip</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Mode Switcher Bar & Active Dark Store Context */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAssistantMode('ai')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 border transition-colors ${
              assistantMode === 'ai'
                ? 'bg-[#2F6B4F] text-white border-[#2F6B4F] shadow-sm'
                : 'bg-white text-[#526158] border-[#D9DFD5] hover:border-[#2F6B4F] hover:text-[#17211B]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Dish2Cart AI Mode</span>
          </button>

          <button
            type="button"
            onClick={() => setAssistantMode('manual')}
            data-testid="manual-mode-tab"
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 border transition-colors ${
              assistantMode === 'manual'
                ? 'bg-[#2F6B4F] text-white border-[#2F6B4F] shadow-sm'
                : 'bg-white text-[#526158] border-[#D9DFD5] hover:border-[#2F6B4F] hover:text-[#17211B]'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Manual Missing-Items List</span>
            {manualListItems.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-xs font-bold tabular-nums ${
                  assistantMode === 'manual'
                    ? 'bg-[#F2A900] text-[#17211B]'
                    : 'bg-[#EEF4F0] text-[#2F6B4F]'
                }`}
              >
                {manualListItems.length}
              </span>
            )}
          </button>
        </div>

        <p className="text-xs font-medium text-[#526158] inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#2F6B4F]" />
          <span>
            Live stock from <strong className="text-[#17211B]">{activeStore.name}</strong>
          </span>
        </p>
      </div>

      {/* MODE 1: AI DISH-TO-CART */}
      {assistantMode === 'ai' && (
        <>
          <section className="bg-white rounded-2xl border border-[#E3E7DF] p-6 sm:p-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2F6B4F]">
                Dish2Cart AI Engine · 3-Stage Probabilistic Pipeline
              </p>
              <h1 className="font-display text-3xl font-extrabold text-[#17211B] mt-1">
                Describe any meal in English or Hinglish
              </h1>
              <p className="text-sm text-[#526158] mt-2 leading-relaxed">
                Automatically extracts ingredients, selects closest pack sizes, flags pantry staples,
                protects Jain/Vegan rules, and asks before swapping out-of-stock SKUs.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="dish-prompt-input" className="sr-only">
                  Enter a dish, recipe, or ingredient
                </label>
                <AutocorrectSearchInput
                  id="dish-prompt-input"
                  type="text"
                  value={aiPromptInput}
                  onChange={setAiPromptInput}
                  onSelectSuggestion={(suggestion) => void runDishToCart(suggestion)}
                  products={products}
                  placeholder='e.g. "Biryani for 6, need it in 30 minutes", "Dal chawal for 2", "Paneer butter masala for 4"'
                  wrapperClassName="flex-1"
                  inputClassName="w-full px-4 pr-8 py-3 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm sm:text-base text-[#17211B] placeholder:text-[#7D8A82] focus:outline-none focus:border-[#2F6B4F]"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="px-6 py-3 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Running Pipeline...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Ingredients</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#6B7A71]">Try presets:</span>
                {SAMPLE_DISHES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void runDishToCart(sample)}
                    className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#F7F8F5] hover:bg-[#EEF4F0] text-[#2F6B4F] border border-[#E3E7DF] transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </form>

            {/* 3-Stage Probabilistic Pipeline Simulation Progress */}
            {aiLoading && (
              <div
                data-testid="ai-pipeline-banner"
                className="mt-5 p-4 rounded-xl bg-[#EEF4F0] border border-[#2F6B4F]/30 grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                {[
                  { step: 1, title: '1. Entity Extraction', desc: 'Dish, servings & language' },
                  { step: 2, title: '2. Catalog Vector Match', desc: 'Pack sizes & SKU confidence' },
                  { step: 3, title: '3. Heuristic & Stock Guardrails', desc: 'Diet rules & smart swaps' },
                ].map((stage) => {
                  const done = aiPipelineStep > stage.step;
                  const active = aiPipelineStep === stage.step;
                  return (
                    <div
                      key={stage.step}
                      className={`p-3 rounded-lg border text-xs transition-colors ${
                        active
                          ? 'bg-white border-[#2F6B4F] text-[#17211B]'
                          : done
                            ? 'bg-white/70 border-[#A7F3D0] text-[#2F6B4F]'
                            : 'bg-white/40 border-transparent text-[#6B7A71]'
                      }`}
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        {done ? (
                          <Check className="w-3.5 h-3.5 text-[#2F6B4F]" />
                        ) : active ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2F6B4F]" />
                        ) : null}
                        <span>{stage.title}</span>
                      </p>
                      <p className="text-[11px] text-[#526158] mt-0.5">{stage.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Diet Filters + Serving Scaler + Allergens */}
            <div className="mt-6 pt-5 border-t border-[#F0F3EE] space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#526158] mr-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Diet Filter:
                  </span>
                  {QUICK_DIET_MODES.map((opt) => {
                    const active = activeQuickDiet === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectDietMode(opt.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-[#2F6B4F] text-white border-[#2F6B4F]'
                            : 'bg-white text-[#526158] border-[#D9DFD5] hover:border-[#2F6B4F]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#526158] mr-1">Servings:</span>
                  {SERVING_OPTIONS.map((count) => {
                    const current = aiResult?.servings ?? selectedServings;
                    const active = current === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => handleSelectServings(count)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                          active
                            ? 'bg-[#F2A900] text-[#17211B] border-[#F2A900]'
                            : 'bg-white text-[#526158] border-[#D9DFD5] hover:border-[#F2A900]'
                        }`}
                      >
                        {count} ppl
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#526158] mr-1">Allergens:</span>
                {ALLERGEN_OPTIONS.map((opt) => {
                  const active = allergenExclusions.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleAllergenExclusion(opt.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#B45309] text-white border-[#B45309]'
                          : 'bg-white text-[#526158] border-[#D9DFD5] hover:border-[#B45309]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {aiError && (
              <div className="mt-5 p-4 rounded-xl border bg-[#FEF2F2] border-[#FECACA]">
                <p className="text-sm text-[#991B1B]">{aiError}</p>
              </div>
            )}
          </section>

          {aiResult && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-4">
                <div className="bg-white rounded-2xl border border-[#E3E7DF] p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#F0F3EE]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded bg-[#EEF4F0] text-[#2F6B4F] text-[11px] font-bold tabular-nums">
                          Parsed in {((aiResult.latencyMs ?? 820) / 1000).toFixed(2)}s · 3-Stage Pipeline
                        </span>
                        <span className="text-xs text-[#526158] tabular-nums">
                          {aiResult.servings} servings · {aiResult.languageDetected}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#17211B]">
                        {aiResult.dishName}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => void runDishToCart(aiPromptInput || aiResult.dishName)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F6B4F] hover:text-[#214E39]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Recalculate</span>
                    </button>
                  </div>

                  {/* Regional Variant Disambiguation Pill Bar */}
                  {aiResult.variantPrompt && (
                    <div className="mt-4 p-3.5 rounded-xl bg-[#EEF4F0] border border-[#2F6B4F]/25 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs font-bold text-[#17211B]">
                        {aiResult.variantPrompt.question}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {aiResult.variantPrompt.options.map((opt) => {
                          const isSelected = aiResult.selectedVariant === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                void runDishToCart(aiPromptInput || aiResult.dishName, false, {
                                  regionalVariant: opt.id,
                                  servingsOverride: aiResult.servings,
                                })
                              }
                              title={opt.description}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                                isSelected
                                  ? 'bg-[#2F6B4F] text-white border-[#2F6B4F]'
                                  : 'bg-white text-[#2F6B4F] border-[#2F6B4F]/40 hover:bg-[#2F6B4F] hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <p className="mt-3 text-sm text-[#526158] leading-relaxed">{aiResult.prepNote}</p>

                  {/* Quick pantry ownership controls + inline manual item add */}
                  <div className="mt-4 pt-4 border-t border-[#F0F3EE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-[#526158]">
                        Have most at home?
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectAllAi(false)}
                        className="px-2.5 py-1 rounded-lg border border-[#D9DFD5] bg-[#F7F8F5] hover:bg-[#ECEFE9] text-xs font-semibold text-[#17211B]"
                      >
                        Uncheck All (Pick missing)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectAllAi(true)}
                        className="px-2.5 py-1 rounded-lg border border-[#D9DFD5] bg-white hover:bg-[#EEF4F0] text-xs font-semibold text-[#2F6B4F]"
                      >
                        Select All
                      </button>
                    </div>

                    <div className="relative w-full sm:w-72">
                      <Search
                        className="w-3.5 h-3.5 text-[#7D8A82] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={aiExtraQuery}
                        onChange={(e) => setAiExtraQuery(e.target.value)}
                        placeholder="+ Manually add extra item..."
                        aria-label="Manually add extra item to recipe list"
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#F7F8F5] border border-[#D9DFD5] text-xs text-[#17211B] placeholder:text-[#7D8A82] focus:outline-none focus:border-[#2F6B4F]"
                      />
                      {aiExtraMatches.length > 0 && (
                        <div className="absolute left-0 right-0 mt-1 bg-white rounded-xl border border-[#D9DFD5] shadow-lg z-20 divide-y divide-[#F0F3EE] overflow-hidden">
                          {aiExtraMatches.map((prod) => (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => handleAddExtraProductToAi(prod)}
                              className="w-full px-3 py-2 text-left hover:bg-[#EEF4F0] flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#17211B] truncate">
                                  {prod.name}
                                </p>
                                <p className="text-[11px] text-[#526158]">
                                  {prod.unit} · ₹{prod.price}
                                </p>
                              </div>
                              <span className="text-[11px] font-bold text-[#2F6B4F] shrink-0">
                                + Add
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {pendingSubstitutions.length > 0 && (
                  <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#78350F]">
                        {pendingSubstitutions.length}{' '}
                        {pendingSubstitutions.length === 1 ? 'item needs' : 'items need'} your swap
                        approval
                      </p>
                      <p className="text-xs text-[#92400E] mt-0.5">
                        Dish2Cart never swaps silently. Review each warning card below and choose
                        Accept Swap or Skip.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {aiResult.ingredients.map((item) => renderIngredientRow(item, 'ai'))}
                </div>

                {/* Non-pushy Meal Add-ons */}
                {aiResult.mealAddons && aiResult.mealAddons.length > 0 && (
                  <div className="bg-white rounded-2xl border border-[#E3E7DF] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#17211B]">
                          Complete your meal (Optional add-ons)
                        </h3>
                        <p className="text-xs text-[#526158]">
                          Popular accompaniments for {aiResult.dishName}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {aiResult.mealAddons.map((addon) => (
                        <div
                          key={addon.id}
                          className="p-3 rounded-xl border border-[#E3E7DF] bg-[#FAFBFA] flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => openProductModal(addon.id)}
                              aria-label={`Inspect ${addon.name}`}
                              className="w-10 h-10 rounded-lg overflow-hidden border border-[#E3E7DF] bg-white shrink-0"
                            >
                              <ProductImage product={addon} size="xs" />
                            </button>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#17211B] truncate">{addon.name}</p>
                              <p className="text-[11px] text-[#526158] tabular-nums">
                                {addon.unit} · ₹{addon.price}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void addToCart(addon.id, 1, { addedFromDish: aiResult.dishName })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-[#2F6B4F] text-[#2F6B4F] hover:bg-[#2F6B4F] hover:text-white text-xs font-bold shrink-0 transition-colors"
                          >
                            + Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#17211B]">
                  Recipe Cart Summary
                </h2>
                <div className="space-y-2 text-sm border-b border-[#F0F3EE] pb-4">
                  <div className="flex justify-between text-[#526158]">
                    <span>Approved products</span>
                    <span className="tabular-nums font-semibold text-[#17211B]">
                      {approvedCartItems.length}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#526158]">
                    <span>Pending smart swaps</span>
                    <span className="tabular-nums font-semibold text-[#B45309]">
                      {pendingSubstitutions.length}
                    </span>
                  </div>
                  {lowConfidenceItems.length > 0 && (
                    <div className="flex justify-between text-[#526158]">
                      <span>Low-confidence matches</span>
                      <span className="tabular-nums font-semibold text-[#B45309]">
                        {lowConfidenceItems.length}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-[#17211B] pt-2">
                    <span>Estimated recipe total</span>
                    <span className="tabular-nums">₹{approvedTotal}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleAddApproved('ai')}
                  disabled={approvedCartItems.length === 0}
                  className="w-full py-3 px-4 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add Approved Items to Cart ({approvedCartItems.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('catalogue')}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#D9DFD5] text-sm font-medium text-[#17211B] hover:bg-[#F7F8F5] transition-colors"
                >
                  Browse Full Catalogue
                </button>
              </aside>
            </section>
          )}
        </>
      )}

      {/* MODE 2: MANUAL MISSING-ITEMS LIST */}
      {assistantMode === 'manual' && (
        <>
          <section className="bg-white rounded-2xl border border-[#E3E7DF] p-6 sm:p-8 space-y-6">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2F6B4F]">
                Manual Missing-Items Builder
              </p>
              <h1 className="font-display text-3xl font-extrabold text-[#17211B] mt-1">
                Already have most ingredients at home? Add only what you need
              </h1>
              <p className="text-sm text-[#526158] mt-2 leading-relaxed">
                Type multiple missing items at once or search and pick individual groceries below.
                Every item is checked against stock and your dietary preferences before going to your
                cart.
              </p>
            </div>

            <form onSubmit={handleManualTextSubmit} className="space-y-3">
              <label htmlFor="manual-missing-input" className="block text-xs font-semibold text-[#17211B]">
                Quick Add Missing Items (separate with commas or new lines)
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="manual-missing-input"
                  type="text"
                  value={manualTextInput}
                  onChange={(e) => setManualTextInput(e.target.value)}
                  placeholder='e.g. "paneer, fresh cream, kasuri methi, butter"'
                  className="flex-1 px-4 py-3 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm sm:text-base text-[#17211B] placeholder:text-[#7D8A82] focus:outline-none focus:border-[#2F6B4F]"
                />
                <button
                  type="submit"
                  className="px-6 py-3 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Items to List</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#6B7A71]">Sample lists:</span>
                {QUICK_MISSING_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setManualTextInput(ex)}
                    className="text-xs font-medium px-2.5 py-1 rounded-lg bg-[#F7F8F5] hover:bg-[#EEF4F0] text-[#2F6B4F] border border-[#E3E7DF] transition-colors"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </form>

            <div className="pt-5 border-t border-[#F0F3EE] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-[#17211B]">
                    Search &amp; Pick Individual Groceries
                  </h2>
                  {manualPickerSearch.trim() && pickerAutocorrect.wasCorrected && (
                    <p className="text-xs text-[#2F6B4F] mt-0.5">
                      Autocorrected &ldquo;{manualPickerSearch.trim()}&rdquo; → &ldquo;{pickerAutocorrect.corrected}&rdquo;
                    </p>
                  )}
                </div>
                <AutocorrectSearchInput
                  value={manualPickerSearch}
                  onChange={setManualPickerSearch}
                  products={products}
                  placeholder="Search tomato, paneer, masala, dal..."
                  ariaLabel="Search groceries to manually add"
                  wrapperClassName="w-full sm:w-80"
                  leadingIcon={
                    <Search
                      className="w-4 h-4 text-[#7D8A82] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                  }
                  inputClassName="w-full pl-9 pr-8 py-2 rounded-xl bg-[#F7F8F5] border border-[#D9DFD5] text-sm text-[#17211B] focus:outline-none focus:border-[#2F6B4F]"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {['All', ...categories.map((c) => c.name)].map((catName) => {
                  const active = manualPickerCategory === catName;
                  return (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => setManualPickerCategory(catName)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                        active
                          ? 'bg-[#2F6B4F] text-white border-[#2F6B4F]'
                          : 'bg-white text-[#526158] border-[#E3E7DF] hover:border-[#2F6B4F]'
                      }`}
                    >
                      {catName}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {pickerProducts.map((prod) => {
                  const existingEntry = manualListItems.find(
                    (item) => item.matchedProduct?.id === prod.id,
                  );
                  return (
                    <div
                      key={prod.id}
                      className="p-3 rounded-xl border border-[#E3E7DF] bg-[#FAFBFA] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
                          <ProductImage product={prod} size="xs" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#17211B] truncate">{prod.name}</p>
                          <p className="text-[11px] text-[#526158] tabular-nums">
                            {prod.unit} <span aria-hidden="true">·</span> ₹{prod.price}
                            {!prod.inStock && (
                              <span className="text-[#B45309] font-semibold"> · Out of Stock</span>
                            )}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePickProductForManualList(prod)}
                        aria-label={`Add ${prod.name} to manual list`}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
                          existingEntry
                            ? 'bg-[#2F6B4F] text-white border-[#2F6B4F]'
                            : 'bg-white text-[#2F6B4F] border-[#2F6B4F] hover:bg-[#2F6B4F] hover:text-white'
                        }`}
                      >
                        {existingEntry ? `Added (${existingEntry.packsNeeded})` : '+ Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {manualPendingSubstitutions.length > 0 && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#78350F]">
                      {manualPendingSubstitutions.length}{' '}
                      {manualPendingSubstitutions.length === 1 ? 'item needs' : 'items need'} your
                      approval
                    </p>
                    <p className="text-xs text-[#92400E] mt-0.5">
                      Choose Accept Swap or Skip on each out-of-stock or restricted substitute below.
                    </p>
                  </div>
                </div>
              )}

              {manualListItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E3E7DF] p-10 text-center space-y-2">
                  <p className="font-display text-lg font-bold text-[#17211B]">
                    Your manual missing-items list is empty
                  </p>
                  <p className="text-sm text-[#526158]">
                    Type comma-separated items above or click + Add on any product to build a
                    custom list of only the groceries you are missing at home.
                  </p>
                </div>
              ) : (
                <div className="space-y-3" data-testid="manual-items-checklist">
                  {manualListItems.map((item) => renderIngredientRow(item, 'manual'))}
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white rounded-2xl border border-[#E3E7DF] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                Missing Items Summary
              </h2>
              <div className="space-y-2 text-sm border-b border-[#F0F3EE] pb-4">
                <div className="flex justify-between text-[#526158]">
                  <span>Items ready to add</span>
                  <span className="tabular-nums font-semibold text-[#17211B]">
                    {manualApprovedCartItems.length}
                  </span>
                </div>
                <div className="flex justify-between text-[#526158]">
                  <span>Pending substitutions</span>
                  <span className="tabular-nums font-semibold text-[#B45309]">
                    {manualPendingSubstitutions.length}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#17211B] pt-2">
                  <span>Estimated total</span>
                  <span className="tabular-nums">₹{manualApprovedTotal}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleAddApproved('manual')}
                disabled={manualApprovedCartItems.length === 0}
                className="w-full py-3 px-4 rounded-xl bg-[#2F6B4F] hover:bg-[#214E39] disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add Missing Items to Cart ({manualApprovedCartItems.length})</span>
              </button>

              {manualListItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setManualListItems([])}
                  className="w-full py-2.5 px-4 rounded-xl border border-[#D9DFD5] text-sm font-medium text-[#526158] hover:text-[#B91C1C] hover:border-[#FECACA] transition-colors"
                >
                  Clear Missing-Items List
                </button>
              )}
            </aside>
          </section>
        </>
      )}

      {/* Interactive "Choose Your Match" Drawer for <75% Low-Confidence Intercept */}
      {drawerItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="choose-match-title"
          className="fixed inset-0 z-50 flex justify-end bg-black/40"
        >
          <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-[#E3E7DF] p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E3E7DF]">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#B45309]">
                    Low-Confidence Intercept ({drawerItem.matchConfidence ?? 68}%)
                  </p>
                  <h2 id="choose-match-title" className="font-display text-xl font-bold text-[#17211B] mt-0.5">
                    Choose Your Match for &ldquo;{drawerItem.ingredientName}&rdquo;
                  </h2>
                  <p className="text-xs text-[#526158] mt-1">
                    Pick the exact SKU you want instead of letting AI guess ambiguously.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMatchDrawerItemId(null)}
                  aria-label="Close SKU match drawer"
                  className="p-1.5 rounded-lg text-[#526158] hover:bg-[#F7F8F5]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                {(drawerItem.lowConfidenceCandidates ?? []).map((cand) => {
                  const isCurrent = drawerItem.matchedProduct?.id === cand.id;
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      disabled={!cand.inStock}
                      onClick={() => handlePickLowConfidenceSku(drawerItem.id, cand)}
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                        isCurrent
                          ? 'border-[#2F6B4F] bg-[#EEF4F0]'
                          : 'border-[#E3E7DF] hover:border-[#2F6B4F] bg-white'
                      } disabled:opacity-50`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-white border border-[#E3E7DF] shrink-0">
                          <ProductImage product={cand} size="xs" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#17211B] truncate">{cand.name}</p>
                          <p className="text-xs text-[#526158] tabular-nums">
                            {cand.brand} · {cand.unit} · ₹{cand.price}
                          </p>
                          <p className="text-[11px] font-semibold text-[#2F6B4F] mt-0.5">
                            {cand.inStock ? `${cand.stockCount} in stock` : 'Out of Stock'}
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-[#2F6B4F] text-white text-xs font-bold shrink-0">
                        {isCurrent ? 'Selected' : 'Select SKU'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMatchDrawerItemId(null)}
              className="mt-6 w-full py-2.5 rounded-xl border border-[#D9DFD5] text-sm font-semibold text-[#17211B] hover:bg-[#F7F8F5]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
