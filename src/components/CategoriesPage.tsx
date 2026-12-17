import { ArrowRight, Layers } from 'lucide-react';
import type { CategoryInfo, CategorySlug } from '../types.ts';
import { ProductImage } from './ProductImage.tsx';

interface CategoriesPageProps {
  categories: CategoryInfo[];
  loading: boolean;
  mode: 'live' | 'preview';
  onSelectCategory: (slug: CategorySlug) => void;
}

export function CategoriesPage({
  categories,
  loading,
  mode,
  onSelectCategory,
}: CategoriesPageProps) {
  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      <div className="border-b border-stone-200/80 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#0F5C4D]">
            Flipkart Catalog Directory <span aria-hidden="true">·</span>{' '}
            {mode === 'live' ? 'Live API Feeds' : 'Curated Showcase Feeds'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            NicheHaven Categories
          </h1>
          <p className="text-sm sm:text-[15px] text-[#57534E] leading-relaxed">
            Select any department below to open its linked Flipkart product feed, filter by budget and brand, and inspect full specifications.
          </p>
        </div>

        <div className="text-xs text-[#57534E] flex items-center gap-2 shrink-0">
          <Layers className="w-4 h-4 text-[#0F5C4D]" aria-hidden="true" />
          <span className="tabular-nums">{categories.length} Specialized Departments</span>
        </div>
      </div>

      {loading && categories.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-72 bg-white border border-stone-200/80 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((category, index) => (
            <article
              key={category.slug}
              className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch transition-all duration-200 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => onSelectCategory(category.slug)}
                className={`md:col-span-5 text-left overflow-hidden ${
                  category.slug === 'beauty-health' ? 'bg-white' : 'bg-[#F3F1ED]'
                }`}
              >
                <ProductImage
                  src={category.imageUrl}
                  alt={category.name}
                  aspectClass="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[260px] md:max-h-[320px]"
                  contain={category.slug === 'beauty-health'}
                />
              </button>

              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                    <span className="font-mono text-[#0F5C4D] font-medium">
                      0{index + 1}.
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{category.budgetRange}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {category.productCount} Featured Items
                    </span>
                  </div>

                  <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                    <button
                      type="button"
                      onClick={() => onSelectCategory(category.slug)}
                      className="text-left hover:text-[#0F5C4D] transition-colors"
                    >
                      {category.name}
                    </button>
                  </h2>

                  <p className="text-sm text-[#57534E] leading-relaxed">
                    {category.description}
                  </p>

                  <div className="pt-2">
                    <p className="text-xs font-medium text-[#1C1917] mb-1">
                      Linked Flipkart Sub-Feeds:
                    </p>
                    <p className="text-xs text-[#78716C] leading-relaxed">
                      {category.subFeeds.map((sf, i) => (
                        <span key={sf.key}>
                          {i > 0 && <span aria-hidden="true"> · </span>}
                          <span className={sf.feedAvailable ? 'text-[#57534E]' : 'text-[#78716C]'}>
                            {sf.label}
                          </span>
                        </span>
                      ))}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-100 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.slug)}
                    className="px-5 py-2.5 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 min-h-[42px] whitespace-nowrap shrink-0"
                  >
                    <span>Open Category Feed</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-[#78716C]">
                    Includes price, brand & stock filters
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
