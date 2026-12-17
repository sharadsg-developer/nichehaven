import {
  ExternalLink,
  Flame,
  ShoppingBag,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CategorySlug, HotDeal, Product } from '../types.ts';
import {
  formatINR,
  getOutboundBagUrl,
  getOutboundDealUrl,
} from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface HotDealsPageProps {
  deals: HotDeal[];
  frequentlyBought: Product[];
  allProducts: Product[];
  loading: boolean;
  mode: 'live' | 'preview';
  onSelectProduct: (product: Product) => void;
  onOpenLinkedProductId: (productId: string) => void;
  onBagAction: (title: string) => void;
}

const DEAL_TABS: { slug: CategorySlug | 'all' | 'denim'; label: string }[] = [
  { slug: 'all', label: 'All Deals' },
  { slug: 'denim', label: 'Denim Discounts' },
  { slug: 'fashion', label: 'Fashion' },
  { slug: 'beauty-health', label: 'Beauty & Health' },
  { slug: 'electronics-accessories', label: 'Electronics' },
  { slug: 'tvs-appliances', label: 'TVs & Appliances' },
  { slug: 'home-furniture', label: 'Home & Furniture' },
];

type SidebarBudgetKey = 'value' | 'mid' | 'studio';

export function HotDealsPage({
  deals,
  frequentlyBought,
  allProducts,
  loading,
  mode,
  onSelectProduct,
  onOpenLinkedProductId,
  onBagAction,
}: HotDealsPageProps) {
  const [activeCategory, setActiveCategory] = useState<CategorySlug | 'all' | 'denim'>('all');
  const [sidebarBudget, setSidebarBudget] = useState<SidebarBudgetKey>('value');

  const visibleDeals = useMemo(() => {
    if (activeCategory === 'all') return deals;
    if (activeCategory === 'denim') {
      return deals.filter(
        (d) =>
          Boolean(d.dealGroup?.toLowerCase().includes('denim')) ||
          d.title.toLowerCase().includes('denim')
      );
    }
    return deals.filter((d) => d.categorySlug === activeCategory);
  }, [deals, activeCategory]);

  const budgetHotProducts = useMemo(() => {
    const sourcePool = allProducts.length > 0 ? allProducts : frequentlyBought;
    return sourcePool
      .filter((p) => {
        if (sidebarBudget === 'value') return p.price <= 2500;
        if (sidebarBudget === 'mid') return p.price > 2500 && p.price <= 15000;
        return p.price > 15000;
      })
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3);
  }, [allProducts, frequentlyBought, sidebarBudget]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Page Header */}
      <div className="border-b border-stone-200/80 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#0F5C4D] inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Flipkart Deals of the Day <span aria-hidden="true">·</span>{' '}
              {mode === 'live' ? 'Live Flipkart Offers Feed' : 'Curated Flipkart Offers'}
            </span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
            Today’s Hot Deals
          </h1>
          <p className="text-sm sm:text-[15px] text-[#57534E] leading-relaxed">
            Handpicked daily Flipkart markdowns across every NicheHaven department, paired with our sidebar of hot products frequently bought by shoppers.
          </p>
        </div>

        <p className="text-xs text-[#57534E] tabular-nums shrink-0">
          {visibleDeals.length} active {visibleDeals.length === 1 ? 'deal' : 'deals'} listed
        </p>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {DEAL_TABS.map((tab) => (
          <button
            key={tab.slug}
            type="button"
            onClick={() => setActiveCategory(tab.slug)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
              activeCategory === tab.slug
                ? 'bg-[#0F5C4D] text-white'
                : 'bg-white border border-stone-200 text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3F1ED]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 12-Column Split: Main Flipkart Deals Grid + Right Sidebar Frequently Bought Hot Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Deals Feed */}
        <section aria-label="Flipkart Today's Deals" className="lg:col-span-8 space-y-6">
          {loading && deals.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-80 bg-white border border-stone-200/80 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : visibleDeals.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#1C1917]">
                No deals found in this department right now
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="px-4 py-2 bg-[#0F5C4D] text-white text-xs font-medium rounded-lg"
              >
                Show All Today’s Deals
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {visibleDeals.map((deal) => (
                <article
                  key={deal.id}
                  className="group bg-white border border-stone-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {deal.imageUrl && (
                    <div className="border-b border-stone-100">
                      <ProductImage
                        src={deal.imageUrl}
                        alt={deal.title}
                        aspectClass="aspect-[4/3]"
                        contain
                      />
                    </div>
                  )}

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-[#78716C] mb-1.5 truncate">
                        {deal.dealGroup ? (
                          <>
                            <span className="font-medium text-[#0F5C4D]">{deal.dealGroup}</span>{' '}
                            <span aria-hidden="true">·</span>{' '}
                          </>
                        ) : null}
                        {deal.categoryName} <span aria-hidden="true">·</span> {deal.availability}
                      </p>

                      <h2 className="text-base font-semibold text-[#1C1917] leading-snug line-clamp-2">
                        {deal.title}
                      </h2>

                      <p className="mt-2 text-xs font-semibold text-[#0F5C4D] tabular-nums">
                        {deal.discountLabel}
                      </p>

                      {deal.description && (
                        <p className="mt-2 text-xs sm:text-sm text-[#57534E] line-clamp-2 leading-relaxed">
                          {deal.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center gap-2.5">
                      <a
                        href={getOutboundDealUrl(deal.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onBagAction(deal.title)}
                        className="flex-1 px-4 py-2.5 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Grab Deal on Flipkart</span>
                        <ExternalLink className="w-3 h-3 opacity-80 shrink-0" aria-hidden="true" />
                      </a>

                      {deal.productId && (
                        <button
                          type="button"
                          onClick={() => onOpenLinkedProductId(deal.productId!)}
                          className="px-3.5 py-2.5 bg-[#F3F1ED] hover:bg-stone-200/80 text-[#1C1917] text-xs font-medium rounded-lg transition-colors min-h-[40px] whitespace-nowrap shrink-0"
                        >
                          Details
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Right Sidebar: Hot Products Frequently Bought by Users */}
        <aside
          aria-label="Frequently Bought Hot Products"
          className="lg:col-span-4 space-y-6 lg:sticky lg:top-24"
        >
          {/* Widget 1: Frequently Bought Hot Products */}
          <div className="bg-white border border-stone-200/90 rounded-xl p-5 space-y-4">
            <div className="border-b border-stone-100 pb-3">
              <p className="text-xs font-medium text-[#0F5C4D] inline-flex items-center gap-1.5 mb-0.5">
                <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Shopper Favorites</span>
              </p>
              <h2 className="text-base font-semibold text-[#1C1917]">
                Frequently Bought Hot Products
              </h2>
            </div>

            <ul className="divide-y divide-stone-100">
              {frequentlyBought.map((product) => (
                <li key={product.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3">
                    {product.imageUrl && (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="w-16 h-14 rounded-lg overflow-hidden border border-stone-200/80 shrink-0 bg-white"
                      >
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.title}
                          aspectClass="w-full h-full"
                          contain
                        />
                      </button>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[11px] text-[#78716C] truncate">
                        {product.brand} <span aria-hidden="true">·</span> {product.subCategory}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-left text-xs font-semibold text-[#1C1917] hover:text-[#0F5C4D] line-clamp-2 leading-snug transition-colors"
                      >
                        {product.title}
                      </button>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-xs font-semibold text-[#1C1917] tabular-nums">
                            {formatINR(product.price)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-[#57534E] tabular-nums">
                            <Star className="w-3 h-3 text-[#B45309] fill-[#B45309]" aria-hidden="true" />
                            {product.rating.toFixed(1)}
                          </span>
                        </div>

                        <a
                          href={getOutboundBagUrl(product.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onBagAction(product.title)}
                          className="px-2.5 py-1 bg-[#F3F1ED] hover:bg-[#0F5C4D] hover:text-white text-[#1C1917] text-[11px] font-medium rounded-md transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <ShoppingBag className="w-3 h-3" aria-hidden="true" />
                          <span>Add to Bag</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Widget 2: Most Bought by Budget */}
          <div className="bg-white border border-stone-200/90 rounded-xl p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#1C1917]">
                Top Bought by Budget
              </h2>
              <p className="text-xs text-[#78716C]">
                Popular picks users add to their Flipkart bag most often.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F3F1ED] rounded-lg">
              {(
                [
                  { key: 'value', label: '≤ ₹2.5k' },
                  { key: 'mid', label: '₹2.5k–15k' },
                  { key: 'studio', label: '₹15k+' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSidebarBudget(tab.key)}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-medium tabular-nums whitespace-nowrap transition-colors ${
                    sidebarBudget === tab.key
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <ul className="divide-y divide-stone-100">
              {budgetHotProducts.map((item) => (
                <li key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(item)}
                    className="min-w-0 text-left group"
                  >
                    <p className="text-xs font-medium text-[#1C1917] group-hover:text-[#0F5C4D] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#78716C] tabular-nums">
                      {formatINR(item.price)} <span aria-hidden="true">·</span> {item.discountPercentage}% off
                    </p>
                  </button>

                  <a
                    href={getOutboundBagUrl(item.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onBagAction(item.title)}
                    aria-label={`Add ${item.title} to bag on Flipkart`}
                    className="w-8 h-8 rounded-lg bg-[#0F5C4D]/10 hover:bg-[#0F5C4D] text-[#0F5C4D] hover:text-white inline-flex items-center justify-center transition-colors shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
