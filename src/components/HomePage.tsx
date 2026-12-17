import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CategoryInfo, CategorySlug, HotDeal, Product } from '../types.ts';
import { formatINR, getOutboundBagUrl, getOutboundDealUrl } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface HomePageProps {
  categories: CategoryInfo[];
  featuredProducts: Product[];
  deals: HotDeal[];
  loading: boolean;
  dealsLoading: boolean;
  onNavigateCategories: () => void;
  onNavigateHotDeals: () => void;
  onSelectCategory: (slug: CategorySlug) => void;
  onSelectProduct: (product: Product) => void;
  onOpenLinkedProductId: (productId: string) => void;
  onBagAction: (product: Product) => void;
  onDealBagAction: (title: string) => void;
}

export function HomePage({
  categories,
  featuredProducts,
  deals,
  loading,
  dealsLoading,
  onNavigateCategories,
  onNavigateHotDeals,
  onSelectCategory,
  onSelectProduct,
  onOpenLinkedProductId,
  onBagAction,
  onDealBagAction,
}: HomePageProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  const safeSlideIndex =
    featuredProducts.length > 0 ? activeSlide % featuredProducts.length : 0;
  const activeProduct = featuredProducts[safeSlideIndex];

  // Curate a balanced long list of top deals & offers across departments for the right sidebar banner
  const sidebarDeals = useMemo(() => {
    if (deals.length <= 8) return deals;
    const picked: HotDeal[] = [];
    const seen = new Set<string>();
    const perCategoryCap = new Map<string, number>();

    // First pass: pick up to 2 diverse deals per category/group so the banner showcases variety
    for (const deal of deals) {
      const bucket = deal.dealGroup || deal.categorySlug;
      const count = perCategoryCap.get(bucket) || 0;
      if (count < 2) {
        picked.push(deal);
        seen.add(deal.id);
        perCategoryCap.set(bucket, count + 1);
      }
      if (picked.length >= 8) break;
    }

    // Second pass: fill up to 8 deals if needed
    if (picked.length < 8) {
      for (const deal of deals) {
        if (!seen.has(deal.id)) {
          picked.push(deal);
          seen.add(deal.id);
        }
        if (picked.length >= 8) break;
      }
    }

    return picked;
  }, [deals]);

  const handlePrevSlide = () => {
    if (featuredProducts.length === 0) return;
    setActiveSlide((prev) => (prev - 1 + featuredProducts.length) % featuredProducts.length);
  };

  const handleNextSlide = () => {
    if (featuredProducts.length === 0) return;
    setActiveSlide((prev) => (prev + 1) % featuredProducts.length);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Editorial & Storefront Column */}
        <div className="lg:col-span-9 space-y-14 min-w-0">
          {/* Section 1: Storefront Hero & Budget Promise */}
          <section>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-9">
                <div className="space-y-5">
                  <p className="text-xs font-medium tracking-wide text-[#0F5C4D]">
                    Curated Niche Marketplace · Powered by Flipkart
                  </p>

                  <h1 className="font-display text-3xl sm:text-4xl xl:text-[42px] font-semibold text-[#1C1917] leading-[1.14] tracking-tight text-balance">
                    Thoughtful niche finds for every budget and requirement.
                  </h1>

                  <p className="text-[15px] sm:text-base text-[#57534E] leading-relaxed max-w-xl">
                    NicheHaven brings clarity to online discovery by aggregating products which are the most favored and are trending right now. Then place such products that are in heavy demand under each category for our users. We also see to it that each product that we display fits every size and pocket. Each product opens up in Flipkart for the final checkout so that customers feel safe while paying and are sure about getting their delivery on time.
                  </p>
                </div>

                <div className="mt-8 pt-6 border-t border-stone-100 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onNavigateCategories}
                    className="px-6 py-3 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-sm font-medium rounded-lg transition-colors duration-150 inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C4D]"
                  >
                    <span>Browse All 5 Categories</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {activeProduct && (
                    <button
                      type="button"
                      onClick={() => onSelectProduct(activeProduct)}
                      className="px-5 py-3 bg-[#F3F1ED] hover:bg-stone-200/80 text-[#1C1917] text-sm font-medium rounded-lg transition-colors duration-150 min-h-[44px] whitespace-nowrap shrink-0"
                    >
                      Inspect Featured Pick
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-stone-200/80 bg-white flex items-center justify-center p-4 min-h-[320px] max-h-[480px]">
                <img
                  src="/assets/aistudio/fashion_e436c101.png"
                  alt="NicheHaven shopper carrying curated fashion and gift bags"
                  className="w-full h-full max-h-[440px] object-contain"
                />
              </div>
            </div>

            {/* Clean 3-column Budget & Curation Proof Strip */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white border border-stone-200/80 rounded-xl p-5">
                <p className="text-xs font-medium text-[#78716C]">Everyday Value</p>
                <p className="mt-1 text-base font-semibold text-[#1C1917] tabular-nums">
                  Under ₹1,500 Essentials
                </p>
                <p className="mt-1 text-sm text-[#57534E]">
                  Dependable daily skincare, kids wear, linen accents, and GaN chargers without compromise.
                </p>
              </div>
              <div className="bg-white border border-stone-200/80 rounded-xl p-5">
                <p className="text-xs font-medium text-[#78716C]">Smart Mid-Range</p>
                <p className="mt-1 text-base font-semibold text-[#1C1917] tabular-nums">
                  ₹1,500 – ₹15,000 Sweet Spot
                </p>
                <p className="mt-1 text-sm text-[#57534E]">
                  Balanced craftsmanship across tailored apparel, mechanical keyboards, and HEPA air care.
                </p>
              </div>
              <div className="bg-white border border-stone-200/80 rounded-xl p-5">
                <p className="text-xs font-medium text-[#78716C]">Signature Studio</p>
                <p className="mt-1 text-base font-semibold text-[#1C1917] tabular-nums">
                  ₹15,000+ Flagship Picks
                </p>
                <p className="mt-1 text-sm text-[#57534E]">
                  Heirloom solid oak furniture, OLED cinema displays, and reference wireless audio gear.
                </p>
              </div>
            </div>
          </section>

          {/* Section 2: Category Product Showcase Slider (1 Product per Category) */}
          <section aria-label="Featured Category Slider">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-medium text-[#0F5C4D] mb-1">
                  Category Spotlight Slider
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] text-balance">
                  One standout pick from each category
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePrevSlide}
                  disabled={featuredProducts.length <= 1}
                  aria-label="Previous category product"
                  className="w-11 h-11 rounded-lg border border-stone-200 bg-white hover:bg-[#F3F1ED] text-[#1C1917] inline-flex items-center justify-center transition-colors disabled:opacity-40"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-xs font-mono text-[#57534E] px-2 tabular-nums">
                  {featuredProducts.length > 0 ? `${safeSlideIndex + 1} / ${featuredProducts.length}` : '0 / 0'}
                </span>
                <button
                  type="button"
                  onClick={handleNextSlide}
                  disabled={featuredProducts.length <= 1}
                  aria-label="Next category product"
                  className="w-11 h-11 rounded-lg border border-stone-200 bg-white hover:bg-[#F3F1ED] text-[#1C1917] inline-flex items-center justify-center transition-colors disabled:opacity-40"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Category Slide Selector Tabs */}
            {featuredProducts.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4">
                {featuredProducts.map((item, idx) => {
                  const cat = categories.find((c) => c.slug === item.categorySlug);
                  const isSelected = idx === safeSlideIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                        isSelected
                          ? 'bg-[#0F5C4D] text-white'
                          : 'bg-white border border-stone-200 text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1ED]'
                      }`}
                    >
                      {cat ? cat.shortName : item.categoryName}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Active Slider Card */}
            {loading && featuredProducts.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-[#57534E]">
                Loading featured picks across all five NicheHaven categories...
              </div>
            ) : activeProduct ? (
              <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {activeProduct.imageUrl && (
                  <div className="lg:col-span-5 bg-white border-b lg:border-b-0 lg:border-r border-stone-100 relative">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(activeProduct)}
                      className="w-full h-full block text-left"
                    >
                      <ProductImage
                        src={activeProduct.imageUrl}
                        alt={activeProduct.title}
                        aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[360px]"
                        contain
                      />
                    </button>
                  </div>
                )}

                <div className={`${activeProduct.imageUrl ? 'lg:col-span-7' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between gap-6`}>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C] mb-2">
                      <button
                        type="button"
                        onClick={() => onSelectCategory(activeProduct.categorySlug)}
                        className="font-medium text-[#0F5C4D] hover:underline"
                      >
                        {activeProduct.categoryName}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span>{activeProduct.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#57534E] font-medium tabular-nums">
                        <Star className="w-3.5 h-3.5 text-[#B45309] fill-[#B45309]" aria-hidden="true" />
                        {activeProduct.rating.toFixed(1)}
                      </span>
                    </div>

                    <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-snug text-balance">
                      {activeProduct.title}
                    </h3>

                    {activeProduct.description ? (
                      <p className="mt-3 text-sm sm:text-[15px] text-[#57534E] leading-relaxed">
                        {activeProduct.description}
                      </p>
                    ) : (
                      <p className="mt-3 text-xs text-[#78716C]">
                        Product photo and full Flipkart description load from the live Flipkart Affiliate feed when API credentials are active.
                      </p>
                    )}

                    {activeProduct.highlights.length > 0 && (
                      <ul className="mt-4 space-y-1.5 text-sm text-[#57534E]">
                        {activeProduct.highlights.slice(0, 3).map((hl) => (
                          <li key={hl} className="flex items-start gap-2">
                            <span className="text-[#0F5C4D] font-semibold" aria-hidden="true">—</span>
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-5 border-t border-stone-100 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-2xl font-semibold text-[#1C1917] tabular-nums">
                          {formatINR(activeProduct.price)}
                        </span>
                        {activeProduct.mrp > activeProduct.price && (
                          <span className="text-sm text-[#78716C] line-through tabular-nums">
                            {formatINR(activeProduct.mrp)}
                          </span>
                        )}
                        {activeProduct.discountPercentage > 0 && (
                          <span className="text-xs font-semibold text-[#0F5C4D] tabular-nums">
                            Save {activeProduct.discountPercentage}%
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[#57534E]">
                        {activeProduct.budgetTier}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={getOutboundBagUrl(activeProduct.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onBagAction(activeProduct)}
                        className="px-5 py-3 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap shrink-0"
                      >
                        <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                        <span>Add to Bag</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
                      </a>

                      <button
                        type="button"
                        onClick={() => onSelectProduct(activeProduct)}
                        className="px-5 py-3 bg-[#F3F1ED] hover:bg-stone-200/80 text-[#1C1917] text-sm font-medium rounded-lg transition-colors min-h-[44px] whitespace-nowrap shrink-0"
                      >
                        View Product Details
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectCategory(activeProduct.categorySlug)}
                        className="px-3 py-3 text-xs font-medium text-[#0F5C4D] hover:underline whitespace-nowrap shrink-0"
                      >
                        More in {categories.find((c) => c.slug === activeProduct.categorySlug)?.shortName || 'Category'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {/* Section 3: 5 Curated Categories Overview */}
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-medium text-[#0F5C4D] mb-1">
                  Departments on Display
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] text-balance">
                  Explore our five niche categories
                </h2>
              </div>

              <button
                type="button"
                onClick={onNavigateCategories}
                className="text-sm font-medium text-[#0F5C4D] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <span>Open Categories Directory</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  className="group bg-white border border-stone-200/90 rounded-xl overflow-hidden text-left flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C4D]"
                >
                  <ProductImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    aspectClass="aspect-[4/3]"
                    contain={cat.slug === 'beauty-health'}
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#78716C] mb-1 tabular-nums">
                        {cat.budgetRange} <span aria-hidden="true">·</span> {cat.subFeeds.length} Sub-Feeds
                      </p>
                      <h3 className="text-base font-semibold text-[#1C1917] group-hover:text-[#0F5C4D] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#57534E] line-clamp-2">
                        {cat.tagline}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-[#0F5C4D] inline-flex items-center gap-1 pt-2">
                      <span>Open category feed</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Long Right Sidebar Banner: Best Deals & Offers */}
        <aside
          aria-label="Best Deals and Offers Banner"
          className="lg:col-span-3 w-full"
        >
          <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col">
            {/* Banner Header */}
            <div className="bg-[#EEF5F2] border-b border-[#0F5C4D]/15 p-5 space-y-2.5">
              <p className="text-xs font-medium text-[#0F5C4D] inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Flipkart Deals & Offers</span>
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] leading-tight text-balance">
                Today’s Best Deals & Offers
              </h2>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Live markdowns and verified offers fetched straight from Flipkart across top categories.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onNavigateHotDeals}
                  className="w-full px-4 py-2.5 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
                >
                  <span>Explore All Hot Deals</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Long Vertical Deals Showcase List */}
            {dealsLoading && sidebarDeals.length === 0 ? (
              <div className="p-5 space-y-4">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 bg-[#FAF9F7] border border-stone-100 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            ) : sidebarDeals.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-xs text-[#57534E]">
                  Visit Today’s Hot Deals to browse live Flipkart offers and markdowns.
                </p>
                <button
                  type="button"
                  onClick={onNavigateHotDeals}
                  className="px-4 py-2 bg-[#F3F1ED] hover:bg-stone-200/80 text-[#1C1917] text-xs font-medium rounded-lg transition-colors min-h-[40px]"
                >
                  Open Hot Deals
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-stone-100">
                {sidebarDeals.map((deal) => (
                  <li key={deal.id} className="p-4 hover:bg-[#FAF9F7]/70 transition-colors">
                    <div className="flex items-start gap-3">
                      {deal.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            deal.productId
                              ? onOpenLinkedProductId(deal.productId)
                              : onNavigateHotDeals()
                          }
                          aria-label={`View ${deal.title}`}
                          className="w-20 h-20 rounded-lg overflow-hidden border border-stone-200/80 bg-white shrink-0"
                        >
                          <ProductImage
                            src={deal.imageUrl}
                            alt={deal.title}
                            aspectClass="w-full h-full"
                            contain
                          />
                        </button>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-[11px] text-[#78716C] truncate">
                          {deal.dealGroup || deal.categoryName}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            deal.productId
                              ? onOpenLinkedProductId(deal.productId)
                              : onNavigateHotDeals()
                          }
                          className="text-left text-xs font-semibold text-[#1C1917] hover:text-[#0F5C4D] line-clamp-2 leading-snug transition-colors"
                        >
                          {deal.title}
                        </button>

                        <p className="text-xs font-semibold text-[#0F5C4D] tabular-nums">
                          {deal.discountLabel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <a
                        href={getOutboundDealUrl(deal.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onDealBagAction(deal.title)}
                        className="flex-1 px-3 py-2 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-[11px] font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 min-h-[36px] whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Grab Offer</span>
                        <ExternalLink className="w-3 h-3 opacity-80 shrink-0" aria-hidden="true" />
                      </a>

                      {deal.productId && (
                        <button
                          type="button"
                          onClick={() => onOpenLinkedProductId(deal.productId!)}
                          className="px-3 py-2 bg-[#F3F1ED] hover:bg-stone-200/80 text-[#1C1917] text-[11px] font-medium rounded-lg transition-colors min-h-[36px] whitespace-nowrap shrink-0"
                        >
                          Details
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Banner Footer Strip */}
            <div className="bg-[#FAF9F7] border-t border-stone-200/80 p-4 space-y-2.5">
              <p className="text-[11px] text-[#57534E] leading-relaxed">
                Every offer opens directly on Flipkart with verified checkout & delivery assurance.
              </p>
              <button
                type="button"
                onClick={onNavigateHotDeals}
                className="w-full px-4 py-2.5 bg-white hover:bg-[#F3F1ED] border border-stone-200 text-[#0F5C4D] text-xs font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
              >
                <span>See All {deals.length > 0 ? deals.length : ''} Hot Deals</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
