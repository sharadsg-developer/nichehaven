import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Product, SearchResponse } from '../types.ts';
import { formatINR } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface SearchBarSectionProps {
  onOpenProduct: (product: Product, otherMatches?: Product[], query?: string) => void;
}

const SUGGESTED_KEYWORDS = [
  'Headphones',
  'Linen Overshirt',
  'Vitamin C Serum',
  'OLED TV',
  'Oak Chair',
  'Mechanical Keyboard',
];

export function SearchBarSection({ onOpenProduct }: SearchBarSectionProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchedOnce(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/flipkart/search?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as SearchResponse;
        setResults(data.products || []);
        setSearchedOnce(true);
        setDropdownOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  const executeSearch = async (overrideQuery?: string) => {
    const term = (overrideQuery ?? query).trim();
    if (!term) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/flipkart/search?q=${encodeURIComponent(term)}`);
      const data = (await res.json()) as SearchResponse;
      const matches = data.products || [];
      setResults(matches);
      setSearchedOnce(true);

      if (matches.length > 0) {
        setDropdownOpen(false);
        onOpenProduct(matches[0], matches, term);
      } else {
        setDropdownOpen(true);
      }
    } catch {
      setResults([]);
      setSearchedOnce(true);
      setDropdownOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSearch();
  };

  return (
    <section
      aria-label="Product Search"
      className="bg-white border-b border-stone-200/80"
    >
      <div ref={containerRef} className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 relative">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                if (results.length > 0 || searchedOnce) setDropdownOpen(true);
              }}
              placeholder="Search products across Fashion, Beauty, Electronics, TVs & Appliances, Home..."
              aria-label="Search products across all NicheHaven categories"
              className="w-full h-11 pl-10 pr-10 bg-[#FAF9F7] border border-stone-200 rounded-lg text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#0F5C4D] focus:ring-2 focus:ring-[#0F5C4D]/15 transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setSearchedOnce(false);
                  setDropdownOpen(false);
                }}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || query.trim().length === 0}
            className="h-11 px-6 bg-[#1C1917] text-white text-sm font-medium rounded-lg hover:bg-[#0F5C4D] disabled:opacity-45 disabled:hover:bg-[#1C1917] transition-colors duration-150 whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C4D]"
          >
            <span>{loading ? 'Searching...' : 'Find Product'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick keyword jump bar */}
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5 text-xs text-[#78716C]">
          <span className="shrink-0 font-medium text-[#57534E]">Popular searches:</span>
          {SUGGESTED_KEYWORDS.map((kw, idx) => (
            <span key={kw} className="inline-flex items-center gap-2 shrink-0">
              {idx > 0 && <span aria-hidden="true" className="text-stone-300">·</span>}
              <button
                type="button"
                onClick={() => {
                  setQuery(kw);
                  void executeSearch(kw);
                }}
                className="hover:text-[#0F5C4D] hover:underline whitespace-nowrap shrink-0 transition-colors py-0.5"
              >
                {kw}
              </button>
            </span>
          ))}
        </div>

        {/* Live Search Dropdown */}
        {dropdownOpen && (results.length > 0 || (searchedOnce && !loading)) && (
          <div className="absolute left-4 right-4 sm:left-6 sm:right-6 top-full mt-1 z-30 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
            {results.length === 0 ? (
              <div className="p-5 text-sm text-[#57534E]">
                No products matched <span className="font-medium text-[#1C1917]">"{query}"</span> across the 5 categories. Try searching for a product type, brand, or material such as <button type="button" onClick={() => { setQuery('Headphones'); void executeSearch('Headphones'); }} className="text-[#0F5C4D] underline font-medium">Headphones</button> or <button type="button" onClick={() => { setQuery('Oak'); void executeSearch('Oak'); }} className="text-[#0F5C4D] underline font-medium">Oak</button>.
              </div>
            ) : (
              <div>
                <div className="px-4 py-2.5 bg-[#FAF9F7] border-b border-stone-200/80 flex items-center justify-between text-xs text-[#57534E]">
                  <span>
                    Found <strong className="text-[#1C1917] tabular-nums">{results.length}</strong> matching {results.length === 1 ? 'product' : 'products'} across categories
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenProduct(results[0], results, query.trim());
                    }}
                    className="text-[#0F5C4D] font-medium hover:underline whitespace-nowrap shrink-0"
                  >
                    Open top match
                  </button>
                </div>
                <ul className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
                  {results.slice(0, 6).map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          onOpenProduct(item, results, query.trim());
                        }}
                        className="w-full px-4 py-3 flex items-center gap-4 text-left hover:bg-[#FAF9F7] transition-colors"
                      >
                        {item.imageUrl && (
                          <div className="w-14 h-11 rounded-md overflow-hidden shrink-0 border border-stone-200/80">
                            <ProductImage src={item.imageUrl} alt={item.title} aspectClass="w-full h-full" contain />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[#78716C] truncate">
                            {item.brand} · {item.categoryName}
                          </p>
                          <p className="text-sm font-semibold text-[#1C1917] truncate">
                            {item.title}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-semibold text-[#1C1917] tabular-nums">
                            {formatINR(item.price)}
                          </p>
                          {item.discountPercentage > 0 && (
                            <p className="text-xs text-[#0F5C4D] tabular-nums">
                              {item.discountPercentage}% off
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
