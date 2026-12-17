import { ArrowRight } from 'lucide-react';

interface AboutPageProps {
  onNavigateCategories: () => void;
}

export function AboutPage({ onNavigateCategories }: AboutPageProps) {
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="space-y-4 border-b border-stone-200/80 pb-8">
        <p className="text-xs font-medium text-[#0F5C4D]">About NicheHaven</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] text-balance">
          Focused discovery across five essential lifestyle niches.
        </h1>
        <p className="text-base text-[#57534E] leading-relaxed">
          Instead of overwhelming shoppers with millions of unranked listings, NicheHaven narrows the lens to five high-utility categories—Fashion (Men, Women & Kids), Beauty, Personal Care & Health, Electronics & Accessories, TVs & Appliances, and Home & Furniture—curating options across Everyday Value, Smart Mid-Range, and Signature Studio budgets.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-stone-200/80 rounded-xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-[#1C1917]">01. Every Budget Covered</h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Whether your budget is under ₹1,500 for daily skincare and kids apparel or ₹60,000+ for OLED home cinema, every category offers clear price filtering.
          </p>
        </div>
        <div className="bg-white border border-stone-200/80 rounded-xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-[#1C1917]">02. Flipkart Catalog Integration</h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Category feeds, product specifications, and keyword search connect to Flipkart Affiliate endpoints with authenticated server-side tracking headers.
          </p>
        </div>
        <div className="bg-white border border-stone-200/80 rounded-xl p-6 space-y-2">
          <h2 className="text-base font-semibold text-[#1C1917]">03. Direct Bag Handoff</h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Clicking Add to Bag routes directly to the matching product on Flipkart with affiliate attribution intact so checkout stays fast and trusted.
          </p>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={onNavigateCategories}
          className="px-6 py-3 bg-[#0F5C4D] hover:bg-[#0B473B] text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 min-h-[44px]"
        >
          <span>Explore Categories</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
