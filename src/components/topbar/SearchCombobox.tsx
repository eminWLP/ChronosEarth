import React, { useEffect, useRef, useState } from 'react';
import { Anchor, Building2, MapPin, Search, ShieldAlert, UserCheck, X } from 'lucide-react';
import type { SearchResultItem } from '../../types/intel';

interface SearchComboboxProps {
  searchQuery: string;
  searchResults: SearchResultItem[];
  searchInputRef: React.RefObject<HTMLInputElement>;
  onSearchChange: (q: string) => void;
  onSelectSearchResult: (item: SearchResultItem) => void;
}

export const SearchCombobox: React.FC<SearchComboboxProps> = ({
  searchQuery,
  searchResults,
  searchInputRef,
  onSearchChange,
  onSelectSearchResult,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHighlightedIndex(-1);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapperRef.current && !wrapperRef.current.contains(target)) {
        setDropdownOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dropdownOpen) {
        e.stopPropagation();
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [dropdownOpen]);

  const showSearchResults = dropdownOpen && searchQuery.trim().length >= 2;

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSearchResults || searchResults.length === 0) {
      if (e.key === 'Escape' && dropdownOpen) {
        e.stopPropagation();
        setDropdownOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (highlightedIndex + 1) % searchResults.length;
      setHighlightedIndex(next);
      listboxRef.current?.children[next]?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = highlightedIndex <= 0 ? searchResults.length - 1 : highlightedIndex - 1;
      setHighlightedIndex(next);
      listboxRef.current?.children[next]?.scrollIntoView?.({ block: 'nearest' });
    } else if (e.key === 'Enter' && highlightedIndex >= 0 && searchResults[highlightedIndex]) {
      e.preventDefault();
      onSelectSearchResult(searchResults[highlightedIndex]);
      onSearchChange('');
      setDropdownOpen(false);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setDropdownOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative flex-1 min-w-[240px] max-w-md">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        <input
          ref={searchInputRef}
          id="chronos-search-input"
          name="searchQuery"
          type="text"
          role="combobox"
          aria-label="Ülke, il, şehir, boğaz veya olay ara"
          aria-expanded={showSearchResults}
          aria-controls="chronos-search-listbox"
          aria-activedescendant={
            showSearchResults && highlightedIndex >= 0 && searchResults[highlightedIndex]
              ? `search-opt-${searchResults[highlightedIndex].id}`
              : undefined
          }
          aria-autocomplete="list"
          value={searchQuery}
          onFocus={() => setDropdownOpen(true)}
          onKeyDown={handleSearchKeyDown}
          onChange={(e) => {
            onSearchChange(e.target.value);
            setDropdownOpen(true);
          }}
          placeholder="Ülke, il, şehir (örn: İzmir), boğaz veya olay ara... (/)"
          className="w-full rounded-full border border-white/20 bg-black/35 py-1.5 pl-9 pr-8 text-xs text-white placeholder-slate-400 outline-none transition focus:border-white/40 focus:ring-1 focus:ring-white/20"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 text-slate-400 hover:text-white"
            aria-label="Aramayı temizle"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {showSearchResults && (
        <div
          ref={listboxRef}
          id="chronos-search-listbox"
          role="listbox"
          aria-label="Arama sonuçları"
          className="absolute left-0 right-0 top-full mt-2 max-h-80 overflow-y-auto rounded-2xl content-solid-layer p-2 shadow-2xl custom-scrollbar z-50"
        >
          {searchResults.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-slate-400">
              Eşleşen ülke, il, şehir veya boğaz kaydı bulunamadı.
            </div>
          ) : (
            searchResults.map((item, idx) => {
              const isHighlighted = idx === highlightedIndex;
              return (
                <button
                  key={item.id}
                  id={`search-opt-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={isHighlighted}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => {
                    onSelectSearchResult(item);
                    onSearchChange('');
                    setDropdownOpen(false);
                  }}
                  className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left apple-interactive ${
                    isHighlighted ? 'bg-cyan-500/20 ring-1 ring-cyan-400/50' : 'hover:bg-white/10'
                  }`}
                >
                  <div className="mt-0.5 text-cyan-400">
                    {item.type === 'country' && <MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
                    {item.type === 'province' && <Building2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />}
                    {item.type === 'chokepoint' && <Anchor className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />}
                    {item.type === 'leader' && <UserCheck className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />}
                    {item.type === 'event' && <ShieldAlert className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-white">{item.title}</div>
                    <div className="truncate text-[11px] text-slate-300">{item.subtitle}</div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
