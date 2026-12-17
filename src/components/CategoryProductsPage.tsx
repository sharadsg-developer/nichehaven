import { ArrowLeft, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CategoryInfo, Product } from '../types.ts';
import { formatINR } from '../utils/format.ts';
import { ProductCard } from './ProductCard.tsx';

interface CategoryProductsPageProps {
  category: CategoryInfo | null;
  products: Product[];
  loading: boolean;
  error: string | null;
  isAllProducts?: boolean;
  onBackCategories: () => void;
  onSelectProduct: (product: Product) => void;
  onBagAction: (product: Product) => void;
}

type PriceRangeKey = 'all' | 'under-1500' | '1500-5000' | '5000-20000' | 'above-20000';
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount-desc';

const PRICE_PRESETS: { key: PriceRangeKey; label: string }[] = [
  { key: 'all', label: 'All Budgets' },
  { key: 'under-1500', label: 'Under ₹1,500' },
  { key: '1500-5000', label: '₹1,500 – ₹5,000' },
  { key: '5000-20000', label: '₹5,000 – ₹20,000' },
  { key: 'above-20000', label: 'Above ₹20,000' },
];

export function CategoryProductsPage({
  category,
  products,
  loading,
  error,
  isAllProducts = false,
  onBackCategories,
  onSelectProduct,
  onBagAction,
}: CategoryProductsPageProps) {
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<PriceRangeKey>('all');
  const [minPriceInput, setMinPriceInput] = useState<string>('');
  const [maxPriceInput, setMaxPriceInput] = useState<string>('');
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [filtersOpenMobile, setFiltersOpenMobile] = useState<boolean>(false);

  // Reset filters when switching categories
  useEffect(() => {
    setSelectedSubCategory('all');
    setSelectedBrand('all');
    setPriceRange('all');
    setMinPriceInput('');
    setMaxPriceInput('');
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('featured');
  }, [category?.slug, isAllProducts]);

  const subCategories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (isAllProducts) {
        set.add(p.categoryName);
      } else if (p.subCategory) {
        set.add(p.subCategory);
      }
    });
    return Array.from(set);
  }, [products, isAllProducts]);

  const brands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    const minCustom = minPriceInput.trim() ? Number(minPriceInput) : null;
    const maxCustom = maxPriceInput.trim() ? Number(maxPriceInput) : null;

    const list = products.filter((p) => {
      if (selectedSubCategory !== 'all') {
        const matchVal = isAllProducts ? p.categoryName : p.subCategory;
        if (matchVal !== selectedSubCategory) return false;
      }

      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (inStockOnly && !p.inStock) return false;
      if (minRating > 0 && p.rating < minRating) return false;

      if (priceRange === 'under-1500' && p.price >= 1500) return false;
      if (priceRange === '1500-5000' && (p.price < 1500 || p.price > 5000)) return false;
      if (priceRange === '5000-20000' && (p.price < 5000 || p.price > 20000)) return false;
      if (priceRange === 'above-20000' && p.price <= 20000) return false;

      if (minCustom !== null && !Number.isNaN(minCustom) && p.price < minCustom) return false;
      if (maxCustom !== null && !Number.isNaN(maxCustom) && p.price > maxCustom) return false;

      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'discount-desc') {
      return [...list].sort((a, b) => b.discountPercentage - a.discountPercentage);
    }
    return list;
  }, [
    products,
    selectedSubCategory,
    selectedBrand,
    priceRange,
    minPriceInput,
    maxPriceInput,
    minRating,
    inStockOnly,
    sortBy,
    isAllProducts,
  ]);

  const resetFilters = () => {
    setSelectedSubCategory('all');
    setSelectedBrand('all');
    setPriceRange('all');
    setMinPriceInput('');
    setMaxPriceInput('');
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('featured');
  };

  const hasActiveFilters =
    selectedSubCategory !== 'all' ||
    selectedBrand !== 'all' ||
    priceRange !== 'all' ||
    minPriceInput !== '' ||
    maxPriceInput !== '' ||
    minRating > 0 ||
    inStockOnly;

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Breadcrumb & Category Header */}
      <div className="space-y-4 border-b border-stone-200/80 pb-6">
        <button
          type="button"
          onClick={onBackCategories}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#0F5C4D] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Categories</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-[#0F5C4D]">
              {isAllProducts ? 'Full Catalog Feed' : 'Flipkart Category Feed'}
              {category ? ` · ${category.budgetRange}` : ''}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
              {isAllProducts
                ? 'All NicheHaven Products'
                : category?.name || 'Category Products'}
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {isAllProducts
                ? 'Filter across all five NicheHaven departments by budget, brand, availability, and rating.'
                : category?.description}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setFiltersOpenMobile((prev) => !prev)}
              className="lg:hidden px-3.5 py-2 bg-white border border-stone-200 rounded-lg text-xs font-medium text-[#1C1917] inline-flex items-center gap-2 min-h-[40px]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>

            <label className="inline-flex items-center gap-2 text-xs text-[#57534E]">
              <span className="whitespace-nowrap">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="h-10 px-3 bg-white border border-stone-200 rounded-lg text-xs font-medium text-[#1C1917] focus:outline-none focus:border-[#0F5C4D]"
              >
                <option value="featured">Featured Picks</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="discount-desc">Highest Savings</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {/* Sub-category / Department quick filter strip */}
      {subCategories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedSubCategory('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
              selectedSubCategory === 'all'
                ? 'bg-[#1C1917] text-white'
                : 'bg-white border border-stone-200 text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {isAllProducts ? 'All Departments' : 'All Sub-Categories'}
          </button>
          {subCategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubCategory(sub)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                selectedSubCategory === sub
                  ? 'bg-[#1C1917] text-white'
                  : 'bg-white border border-stone-200 text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      {/* Main Content Split: Sidebar Filters + 3-col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          aria-label="Product Filters"
          className={`lg:col-span-3 bg-white border border-stone-200/90 rounded-xl p-5 space-y-6 ${
            filtersOpenMobile ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-sm font-semibold text-[#1C1917] inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
              <span>Filter Feed</span>
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#0F5C4D] hover:underline inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Budget Preset */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#1C1917]">Budget Range</p>
            <div className="space-y-1">
              {PRICE_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => setPriceRange(preset.key)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors min-h-[36px] ${
                    priceRange === preset.key
                      ? 'bg-[#0F5C4D]/10 text-[#0F5C4D] font-semibold'
                      : 'text-[#57534E] hover:bg-[#FAF9F7] hover:text-[#1C1917]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Price Bounds */}
          <div className="space-y-2.5 pt-2 border-t border-stone-100">
            <p className="text-xs font-semibold text-[#1C1917]">Custom Price (INR)</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                placeholder="Min ₹"
                aria-label="Minimum price in INR"
                className="h-9 px-2.5 bg-[#FAF9F7] border border-stone-200 rounded-md text-xs tabular-nums text-[#1C1917] focus:outline-none focus:border-[#0F5C4D]"
              />
              <input
                type="number"
                min={0}
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder="Max ₹"
                aria-label="Maximum price in INR"
                className="h-9 px-2.5 bg-[#FAF9F7] border border-stone-200 rounded-md text-xs tabular-nums text-[#1C1917] focus:outline-none focus:border-[#0F5C4D]"
              />
            </div>
          </div>

          {/* Brand Filter */}
          {brands.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-stone-100">
              <label htmlFor="brand-filter" className="block text-xs font-semibold text-[#1C1917]">
                Brand
              </label>
              <select
                id="brand-filter"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full h-9 px-2.5 bg-[#FAF9F7] border border-stone-200 rounded-md text-xs text-[#1C1917] focus:outline-none focus:border-[#0F5C4D]"
              >
                <option value="all">All Brands ({brands.length})</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Minimum Rating */}
          <div className="space-y-2.5 pt-2 border-t border-stone-100">
            <p className="text-xs font-semibold text-[#1C1917]">Customer Rating</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { val: 0, label: 'All' },
                { val: 4.3, label: '4.3+' },
                { val: 4.6, label: '4.6+' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setMinRating(opt.val)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium tabular-nums transition-colors ${
                    minRating === opt.val
                      ? 'bg-[#0F5C4D] text-white'
                      : 'bg-[#FAF9F7] text-[#57534E] border border-stone-200 hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Availability */}
          <div className="pt-2 border-t border-stone-100">
            <label className="flex items-center gap-2.5 text-xs text-[#1C1917] cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 accent-[#0F5C4D] rounded"
              />
              <span>In stock only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#57534E]">
            <span className="tabular-nums">
              Showing <strong className="text-[#1C1917]">{filteredProducts.length}</strong> of{' '}
              {products.length} products
              {filteredProducts.length > 0 && (
                <>
                  {' · '}From {formatINR(Math.min(...filteredProducts.map((p) => p.price)))}
                </>
              )}
            </span>
          </div>

          {error ? (
            <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm font-medium text-[#1C1917]">Unable to load this category feed.</p>
              <p className="text-xs text-[#57534E]">{error}</p>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 bg-white border border-stone-200/80 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#1C1917]">
                No products match your current filters
              </p>
              <p className="text-sm text-[#57534E]">
                Try widening your budget range or clearing the active brand filter.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 px-4 py-2 bg-[#0F5C4D] text-white text-xs font-medium rounded-lg hover:bg-[#0B473B] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelectProduct={onSelectProduct}
                  onBagAction={onBagAction}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
