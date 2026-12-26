import React, { useMemo, useState } from 'react';
import { Check, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { AutocorrectSearchInput } from '../components/AutocorrectSearchInput.tsx';
import {
  extractAvailableFilterTags,
  filterCatalogueWithAutocorrect,
} from '../utils/catalogueFilter.ts';

const INITIAL_VISIBLE_TAGS = 9;

export const CataloguePage: React.FC = () => {
  const {
    products,
    categories,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
  } = useApp();

  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showAllTags, setShowAllTags] = useState(false);

  const availableTags = useMemo(
    () => extractAvailableFilterTags(products, selectedCategory, inStockOnly, selectedTags),
    [products, selectedCategory, inStockOnly, selectedTags],
  );

  const visibleTags = useMemo(() => {
    if (showAllTags || availableTags.length <= INITIAL_VISIBLE_TAGS) {
      return availableTags;
    }
    const base = availableTags.slice(0, INITIAL_VISIBLE_TAGS);
    const baseSet = new Set(base.map((t) => t.label.toLowerCase()));
    const selectedOutside = availableTags.filter(
      (t) =>
        !baseSet.has(t.label.toLowerCase()) &&
        selectedTags.some((s) => s.toLowerCase() === t.label.toLowerCase()),
    );
    return [...base, ...selectedOutside];
  }, [availableTags, showAllTags, selectedTags]);

  const { items: filtered, autocorrect, usedCorrectedQuery } = useMemo(
    () =>
      filterCatalogueWithAutocorrect(products, {
        selectedCategory,
        inStockOnly,
        searchQuery,
        selectedTags,
        sortBy,
      }),
    [products, selectedCategory, inStockOnly, searchQuery, selectedTags, sortBy],
  );

  const toggleTag = (label: string) => {
    setSelectedTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === label.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== label.toLowerCase());
      }
      return [...prev, label];
    });
  };

  const resetAllFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setInStockOnly(false);
    setSelectedTags([]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#17211B]">Grocery Catalogue</h1>
          <p className="text-sm text-[#526158] mt-1 tabular-nums">
            Showing {filtered.length} of {products.length} products across {categories.length}{' '}
            categories
            {selectedTags.length > 0 && ` · ${selectedTags.length} tag filter${selectedTags.length > 1 ? 's' : ''} active`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AutocorrectSearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            products={products}
            placeholder="Search paneer, basmati, dal..."
            ariaLabel="Search grocery products"
            wrapperClassName="flex-1 sm:w-72"
            leadingIcon={
              <Search className="w-4 h-4 text-[#7D8A82] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            }
            inputClassName="w-full pl-10 pr-8 py-2.5 rounded-xl bg-white border border-[#D9DFD5] text-sm text-[#17211B] placeholder:text-[#7D8A82] focus:outline-none focus:border-[#2F6B4F]"
          />

          <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#D9DFD5] text-xs font-medium text-[#17211B] cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#2F6B4F]"
            />
            <span>In stock only</span>
          </label>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
            aria-label="Sort products"
            className="px-3 py-2.5 rounded-xl bg-white border border-[#D9DFD5] text-xs font-medium text-[#17211B] focus:outline-none focus:border-[#2F6B4F]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Interactive Category Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Product categories">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'All'
                ? 'bg-[#2F6B4F] text-white'
                : 'bg-white border border-[#E3E7DF] text-[#526158] hover:text-[#17211B]'
            }`}
          >
            All Categories ({products.length})
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#2F6B4F] text-white'
                    : 'bg-white border border-[#E3E7DF] text-[#526158] hover:text-[#17211B]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Health & Feature Tag Filter Strip */}
        {availableTags.length > 0 && (
          <section
            aria-label="Filter by health and feature tags"
            className="bg-white rounded-2xl border border-[#E3E7DF] px-4 py-3 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#17211B]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#2F6B4F]" aria-hidden="true" />
                <span>Filter by Health &amp; Quality Tags</span>
                {selectedTags.length > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#EEF4F0] text-[#2F6B4F] tabular-nums">
                    {selectedTags.length} selected
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {availableTags.length > INITIAL_VISIBLE_TAGS && (
                  <button
                    type="button"
                    onClick={() => setShowAllTags((prev) => !prev)}
                    className="text-xs font-semibold text-[#2F6B4F] hover:text-[#214E39]"
                  >
                    {showAllTags
                      ? 'Show fewer tags'
                      : `Show all ${availableTags.length} tags`}
                  </button>
                )}
                {selectedTags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedTags([])}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#526158] hover:text-[#17211B]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Clear tags</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Product feature tags">
              {visibleTags.map((tag) => {
                const active = selectedTags.some(
                  (t) => t.toLowerCase() === tag.label.toLowerCase(),
                );
                const inactiveToneClass =
                  tag.tone === 'amber'
                    ? 'bg-[#FDFBF5] border-[#EDE1C2] text-[#6B4E14] hover:border-[#D9BA76]'
                    : tag.tone === 'green'
                      ? 'bg-[#F8FBF9] border-[#CFE0D5] text-[#275A42] hover:border-[#2F6B4F]'
                      : 'bg-[#F7F8F5] border-[#E3E7DF] text-[#4A5750] hover:border-[#C5CFC7]';

                return (
                  <button
                    key={tag.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(tag.label)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#2F6B4F] border-[#2F6B4F] text-white'
                        : inactiveToneClass
                    }`}
                  >
                    {active && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                    <span>{tag.label}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        active ? 'text-white/80' : 'text-[#7D8A82]'
                      }`}
                    >
                      ({tag.count})
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {usedCorrectedQuery && (
        <div
          data-testid="catalogue-autocorrect-banner"
          className="bg-[#EEF4F0] border border-[#CFE0D5] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1F4B37]"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#2F6B4F] shrink-0" aria-hidden="true" />
            <span>
              Showing autocorrected results for{' '}
              <strong className="font-bold">&ldquo;{autocorrect.corrected}&rdquo;</strong> (instead of{' '}
              &ldquo;{searchQuery.trim()}&rdquo;)
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery(autocorrect.corrected)}
            className="font-semibold underline underline-offset-2 hover:text-[#17211B]"
          >
            Apply &ldquo;{autocorrect.corrected}&rdquo;
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E3E7DF] p-12 text-center">
          <p className="font-display text-lg font-bold text-[#17211B]">No matching products found</p>
          <p className="text-sm text-[#526158] mt-1 mb-5">
            Try clearing your tag or search filters or switching categories.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded-xl bg-[#2F6B4F] text-white text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
