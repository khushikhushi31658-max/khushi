import React, { useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { autocorrectQuery } from '../utils/searchAutocorrect.ts';
import type { Product } from '../types.ts';

interface AutocorrectSearchInputProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  onSelectSuggestion?: (suggestion: string) => void;
  products: Product[];
  placeholder: string;
  ariaLabel?: string;
  type?: 'text' | 'search';
  inputClassName?: string;
  wrapperClassName?: string;
  leadingIcon?: React.ReactNode;
  clearable?: boolean;
}

export const AutocorrectSearchInput: React.FC<AutocorrectSearchInputProps> = ({
  id,
  value,
  onChange,
  onSelectSuggestion,
  products,
  placeholder,
  ariaLabel,
  type = 'search',
  inputClassName = '',
  wrapperClassName = '',
  leadingIcon,
  clearable = true,
}) => {
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const auto = useMemo(() => autocorrectQuery(value, products), [value, products]);

  const dropdownItems = useMemo(() => {
    const items: Array<{ value: string; isCorrection: boolean }> = [];
    if (auto.wasCorrected) {
      items.push({ value: auto.corrected, isCorrection: true });
    }
    for (const s of auto.suggestions) {
      if (auto.wasCorrected && s.toLowerCase() === auto.corrected.toLowerCase()) continue;
      items.push({ value: s, isCorrection: false });
      if (items.length >= 6) break;
    }
    return items;
  }, [auto]);

  const showDropdown = focused && value.trim().length >= 2 && dropdownItems.length > 0;

  const handleChoose = (suggestion: string) => {
    onChange(suggestion);
    setActiveIndex(-1);
    setFocused(false);
    onSelectSuggestion?.(suggestion);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || dropdownItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % dropdownItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? dropdownItems.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && dropdownItems[activeIndex]) {
      e.preventDefault();
      handleChoose(dropdownItems[activeIndex].value);
    } else if (e.key === 'Escape') {
      setFocused(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className={`relative ${wrapperClassName}`}>
      {leadingIcon}
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setActiveIndex(-1);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          window.setTimeout(() => setFocused(false), 120);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-autocomplete="list"
        autoComplete="off"
        autoCorrect="on"
        spellCheck={true}
        className={`${inputClassName} [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-cancel-button]:hidden`}
      />
      {clearable && value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            setActiveIndex(-1);
          }}
          aria-label="Clear search query"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7D8A82] hover:text-[#17211B]"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {showDropdown && (
        <div
          role="listbox"
          aria-label="Search autocorrect suggestions"
          className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl border border-[#D9DFD5] shadow-lg z-30 overflow-hidden divide-y divide-[#F0F3EE]"
        >
          {dropdownItems.map((item, idx) => {
            const isHighlighted = idx === activeIndex;
            if (item.isCorrection) {
              return (
                <button
                  key={`corr_${item.value}`}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleChoose(item.value);
                  }}
                  className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                    isHighlighted
                      ? 'bg-[#E1ECE5] text-[#214E39]'
                      : 'bg-[#F8FBF9] hover:bg-[#EEF4F0] text-[#2F6B4F]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Autocorrect:{' '}
                      <strong className="underline underline-offset-2">{item.value}</strong>
                    </span>
                  </span>
                  <span className="text-[11px] text-[#6B7A71] shrink-0">Tap to apply</span>
                </button>
              );
            }

            return (
              <button
                key={item.value}
                type="button"
                role="option"
                aria-selected={isHighlighted}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleChoose(item.value);
                }}
                className={`w-full px-3.5 py-2 text-left text-xs font-medium transition-colors flex items-center justify-between ${
                  isHighlighted
                    ? 'bg-[#EEF4F0] text-[#2F6B4F]'
                    : 'text-[#17211B] hover:bg-[#F7F8F5]'
                }`}
              >
                <span className="truncate">{item.value}</span>
                <span className="text-[11px] text-[#7D8A82] shrink-0 ml-2">Select</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
