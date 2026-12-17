import { ExternalLink, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../types.ts';
import { formatINR, getOutboundBagUrl } from '../utils/format.ts';
import { ProductImage } from './ProductImage.tsx';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onBagAction: (product: Product) => void;
}

export function ProductCard({
  product,
  onSelectProduct,
  onBagAction,
}: ProductCardProps) {
  return (
    <article className="group bg-white border border-stone-200/90 rounded-xl overflow-hidden flex flex-col transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md">
      {product.imageUrl && (
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="text-left border-b border-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F5C4D]"
        >
          <ProductImage
            src={product.imageUrl}
            alt={product.title}
            aspectClass="aspect-[4/3]"
            contain
          />
        </button>
      )}

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#78716C] mb-1.5">
            <span className="truncate">
              {product.brand} <span aria-hidden="true">·</span> {product.subCategory}
            </span>
            <span className="inline-flex items-center gap-1 text-[#57534E] font-medium tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 text-[#B45309] fill-[#B45309]" aria-hidden="true" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="text-left w-full focus-visible:outline-none focus-visible:underline"
          >
            <h3 className="text-base font-semibold text-[#1C1917] leading-snug line-clamp-2 group-hover:text-[#0F5C4D] transition-colors">
              {product.title}
            </h3>
          </button>

          {product.description && (
            <p className="mt-2 text-xs text-[#57534E] line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}

          <p className="mt-2 text-xs text-[#57534E]">
            {product.budgetTier} <span aria-hidden="true">·</span>{' '}
            <span className={product.inStock ? 'text-[#0F5C4D] font-medium' : 'text-amber-700 font-medium'}>
              {product.inStock ? 'In Stock' : 'Check Availability'}
            </span>
          </p>
        </div>

        <div className="pt-3 border-t border-stone-100 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-semibold text-[#1C1917] tabular-nums">
                {formatINR(product.price)}
              </span>
              {product.mrp > product.price && (
                <span className="text-xs text-[#78716C] line-through tabular-nums">
                  {formatINR(product.mrp)}
                </span>
              )}
            </div>
            {product.discountPercentage > 0 && (
              <span className="text-xs font-semibold text-[#0F5C4D] tabular-nums">
                {product.discountPercentage}% off
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="px-3 py-2 text-xs font-medium text-[#1C1917] bg-[#F3F1ED] hover:bg-stone-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              View Details
            </button>
            <a
              href={getOutboundBagUrl(product.id)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onBagAction(product)}
              className="px-3 py-2 text-xs font-medium text-white bg-[#0F5C4D] hover:bg-[#0B473B] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] inline-flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Add to Bag</span>
              <ExternalLink className="w-3 h-3 opacity-80 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
