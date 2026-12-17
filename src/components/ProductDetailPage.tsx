import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import type { CategorySlug, Product } from '../types.ts';
import { formatINR, getOutboundBagUrl } from '../utils/format.ts';
import { ProductCard } from './ProductCard.tsx';
import { ProductImage } from './ProductImage.tsx';

interface ProductDetailPageProps {
  product: Product | null;
  related: Product[];
  loading: boolean;
  searchContext?: { query: string; matches: Product[] } | null;
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (slug: CategorySlug) => void;
  onBack: () => void;
  onBagAction: (product: Product) => void;
}

export function ProductDetailPage({
  product,
  related,
  loading,
  searchContext,
  onSelectProduct,
  onSelectCategory,
  onBack,
  onBagAction,
}: ProductDetailPageProps) {
  if (loading && !product) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 bg-white border border-stone-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#1C1917]">
          Product not found
        </h1>
        <p className="text-sm text-[#57534E]">
          The requested item could not be located in the current Flipkart feed.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-2.5 bg-[#0F5C4D] text-white text-sm font-medium rounded-lg"
        >
          Return to Storefront
        </button>
      </div>
    );
  }

  const savings = Math.max(0, product.mrp - product.price);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24 sm:pb-14 space-y-12">
      {/* Search match switcher bar when opened from Search Widget */}
      {searchContext && searchContext.matches.length > 1 && (
        <div className="bg-white border border-stone-200/90 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#57534E]">
            Search matches for <strong className="text-[#1C1917]">"{searchContext.query}"</strong>{' '}
            <span className="tabular-nums">({searchContext.matches.length} found)</span>:
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {searchContext.matches.slice(0, 5).map((match) => (
              <button
                key={match.id}
                type="button"
                onClick={() => onSelectProduct(match)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  match.id === product.id
                    ? 'bg-[#0F5C4D] text-white'
                    : 'bg-[#F3F1ED] text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {match.brand} · {formatINR(match.price)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 hover:text-[#0F5C4D] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => onSelectCategory(product.categorySlug)}
          className="hover:text-[#0F5C4D] transition-colors"
        >
          {product.categoryName}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#1C1917] font-medium truncate max-w-[260px]">
          {product.title}
        </span>
      </nav>

      {/* Contiguous Purchase Module (Sticky Flipkart Gallery Left when available + Purchase Module Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {product.imageUrl && (
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
              <ProductImage
                src={product.imageUrl}
                alt={product.title}
                aspectClass="aspect-[4/3]"
                contain
              />
            </div>
          </div>
        )}

        <div className={`${product.imageUrl ? 'lg:col-span-6' : 'lg:col-span-10 lg:col-start-2'} bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 space-y-6`}>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
              <span className="font-semibold text-[#0F5C4D]">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.subCategory}</span>
              <span aria-hidden="true">·</span>
              <span>{product.budgetTier}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] leading-tight text-balance">
              {product.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-[#1C1917] tabular-nums">
                <Star className="w-4 h-4 text-[#B45309] fill-[#B45309]" aria-hidden="true" />
                {product.rating.toFixed(1)} Customer Rating
              </span>
              <span aria-hidden="true" className="text-stone-300">|</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F5C4D]">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {product.inStock ? 'In Stock on Flipkart' : 'Check Stock on Flipkart'}
              </span>
            </div>
          </div>

          {/* Pricing Block */}
          <div className="py-4 border-y border-stone-100 space-y-1">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-semibold text-[#1C1917] tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <span className="text-base text-[#78716C] line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
              )}
              {product.discountPercentage > 0 && (
                <span className="text-sm font-semibold text-[#0F5C4D] tabular-nums">
                  {product.discountPercentage}% off (Save {formatINR(savings)})
                </span>
              )}
            </div>
            <p className="text-xs text-[#78716C]">
              Inclusive of all taxes · Verified Flipkart Affiliate link
            </p>
          </div>

          {product.description ? (
            <p className="text-sm sm:text-[15px] text-[#57534E] leading-relaxed">
              {product.description}
            </p>
          ) : (
            <p className="text-xs text-[#78716C]">
              Flipkart product photo and full description load automatically from the live Flipkart Affiliate API when your API credentials are active.
            </p>
          )}

          {/* Primary Add to Bag Action -> Direct Flipkart Affiliate Link */}
          <div className="space-y-3">
            <a
              href={getOutboundBagUrl(product.id)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onBagAction(product)}
              className="w-full py-3.5 px-6 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2.5 min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C4D]"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Add to Bag on Flipkart</span>
              <ExternalLink className="w-4 h-4 opacity-85" aria-hidden="true" />
            </a>
            <p className="text-xs text-[#78716C] text-center">
              Opens the official Flipkart product page directly with NicheHaven affiliate tracking attached.
            </p>
          </div>

          {/* Highlights */}
          {product.highlights.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <h2 className="text-sm font-semibold text-[#1C1917]">Key Highlights</h2>
              <ul className="space-y-2 text-sm text-[#57534E]">
                {product.highlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2.5">
                    <span className="text-[#0F5C4D] font-bold" aria-hidden="true">•</span>
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Delivery & Seller */}
          <div className="pt-4 border-t border-stone-100 space-y-2.5 text-xs text-[#57534E]">
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{product.deliveryNote}</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0F5C4D] shrink-0 mt-0.5" aria-hidden="true" />
              <span>Seller: {product.sellerName}</span>
            </div>
          </div>

          {/* Specifications Table */}
          {product.specs.length > 0 && (
            <div className="pt-4 border-t border-stone-100 space-y-3">
              <h2 className="text-sm font-semibold text-[#1C1917]">
                Product Specifications
              </h2>
              <dl className="divide-y divide-stone-100 border border-stone-200/80 rounded-xl overflow-hidden">
                {product.specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="grid grid-cols-3 gap-4 px-4 py-2.5 text-xs bg-[#FAF9F7]/60"
                  >
                    <dt className="font-medium text-[#78716C]">{spec.label}</dt>
                    <dd className="col-span-2 text-[#1C1917] font-medium tabular-nums">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-6 border-t border-stone-200/80 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#0F5C4D] mb-1">
                More from {product.categoryName}
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917]">
                Explore complementary picks
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectCategory(product.categorySlug)}
              className="text-xs font-medium text-[#0F5C4D] hover:underline whitespace-nowrap shrink-0"
            >
              View full category feed
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                onSelectProduct={onSelectProduct}
                onBagAction={onBagAction}
              />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar (<= 15% mobile viewport height) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-stone-200 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1C1917] tabular-nums">
            {formatINR(product.price)}
          </p>
          <p className="text-[11px] text-[#0F5C4D] truncate">{product.brand}</p>
        </div>
        <a
          href={getOutboundBagUrl(product.id)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onBagAction(product)}
          className="px-4 py-2.5 bg-[#0F5C4D] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[42px]"
        >
          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add to Bag</span>
        </a>
      </div>
    </div>
  );
}
