export type CategorySlug =
  | 'fashion'
  | 'beauty-health'
  | 'electronics-accessories'
  | 'tvs-appliances'
  | 'home-furniture';

export type BudgetTier = 'Everyday Value' | 'Smart Mid-Range' | 'Signature Studio';

export interface SubFeedInfo {
  key: string;
  label: string;
  feedAvailable: boolean;
}

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  budgetRange: string;
  imageUrl: string;
  subFeeds: SubFeedInfo[];
  productCount: number;
  source: 'flipkart-api' | 'catalog';
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  categorySlug: CategorySlug;
  categoryName: string;
  subCategory: string;
  price: number;
  mrp: number;
  discountPercentage: number;
  currency: 'INR';
  inStock: boolean;
  rating: number;
  budgetTier: BudgetTier;
  description: string;
  imageUrl: string;
  flipkartUrl: string;
  highlights: string[];
  specs: ProductSpec[];
  deliveryNote: string;
  sellerName: string;
  source: 'flipkart-api' | 'catalog';
}

export interface ApiMeta {
  configured: boolean;
  mode: 'live' | 'preview';
  trackingActive: boolean;
  affiliateIdLabel: string | null;
  notice?: string;
}

export interface CategoriesResponse extends ApiMeta {
  categories: CategoryInfo[];
}

export interface CategoryProductsResponse extends ApiMeta {
  category: CategoryInfo;
  products: Product[];
}

export interface FeaturedResponse extends ApiMeta {
  products: Product[];
}

export interface SearchResponse extends ApiMeta {
  query: string;
  products: Product[];
}

export interface ProductDetailResponse extends ApiMeta {
  product: Product;
  related: Product[];
}

export interface HotDeal {
  id: string;
  title: string;
  description: string;
  categorySlug: CategorySlug;
  categoryName: string;
  discountLabel: string;
  availability: string;
  imageUrl: string;
  flipkartUrl: string;
  productId?: string;
  dealGroup?: string;
  source: 'flipkart-api' | 'catalog';
}

export interface DealsResponse extends ApiMeta {
  deals: HotDeal[];
  frequentlyBought: Product[];
}

