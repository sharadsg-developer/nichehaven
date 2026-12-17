import { Check, Info, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage.tsx';
import { CategoriesPage } from './components/CategoriesPage.tsx';
import { CategoryProductsPage } from './components/CategoryProductsPage.tsx';
import { Header, type NavRoute } from './components/Header.tsx';
import { HomePage } from './components/HomePage.tsx';
import { HotDealsPage } from './components/HotDealsPage.tsx';
import { ProductDetailPage } from './components/ProductDetailPage.tsx';
import { SearchBarSection } from './components/SearchBarSection.tsx';
import type {
  CategoriesResponse,
  CategoryInfo,
  CategoryProductsResponse,
  CategorySlug,
  DealsResponse,
  FeaturedResponse,
  HotDeal,
  Product,
  ProductDetailResponse,
} from './types.ts';

type RouteState =
  | { page: 'home' }
  | { page: 'categories' }
  | { page: 'hot-deals' }
  | { page: 'category'; slug: CategorySlug }
  | { page: 'products' }
  | { page: 'product'; id: string }
  | { page: 'about' };

function parseLocationPath(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/categories') return { page: 'categories' };
  if (clean === '/hot-deals') return { page: 'hot-deals' };
  if (clean === '/products') return { page: 'products' };
  if (clean === '/about') return { page: 'about' };
  if (clean.startsWith('/category/')) {
    const slug = clean.slice('/category/'.length) as CategorySlug;
    return { page: 'category', slug };
  }
  if (clean.startsWith('/product/')) {
    const id = decodeURIComponent(clean.slice('/product/'.length));
    return { page: 'product', id };
  }
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() =>
    parseLocationPath(window.location.pathname)
  );

  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [mode, setMode] = useState<'live' | 'preview'>('preview');
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const [initialLoading, setInitialLoading] = useState(true);
  const [categoryProducts, setCategoryProducts] = useState<Product[]>([]);
  const [activeCategoryInfo, setActiveCategoryInfo] = useState<CategoryInfo | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [productLoading, setProductLoading] = useState(false);
  const [searchContext, setSearchContext] = useState<{
    query: string;
    matches: Product[];
  } | null>(null);

  const [deals, setDeals] = useState<HotDeal[]>([]);
  const [frequentlyBought, setFrequentlyBought] = useState<Product[]>([]);
  const [dealsCatalogPool, setDealsCatalogPool] = useState<Product[]>([]);
  const [dealsLoading, setDealsLoading] = useState(false);

  const [bagToast, setBagToast] = useState<string | null>(null);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseLocationPath(path));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocationPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load Categories Directory, Featured Slider Picks & Hot Deals
  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      setInitialLoading(true);
      setDealsLoading(true);
      try {
        const [catRes, featRes, dealsRes] = await Promise.all([
          fetch('/api/flipkart/categories'),
          fetch('/api/flipkart/featured'),
          fetch('/api/flipkart/deals'),
        ]);
        const catData = (await catRes.json()) as CategoriesResponse;
        const featData = (await featRes.json()) as FeaturedResponse;
        const dealsData = (await dealsRes.json()) as DealsResponse;
        if (cancelled) return;

        setCategories(catData.categories || []);
        setFeatured(featData.products || []);
        setDeals(dealsData.deals || []);
        setFrequentlyBought(dealsData.frequentlyBought || []);
        setMode(catData.mode || 'preview');
        if (catData.notice) {
          setNotice(catData.notice);
        }
      } catch {
        // Keep safe defaults
      } finally {
        if (!cancelled) {
          setInitialLoading(false);
          setDealsLoading(false);
        }
      }
    }
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load Category Feed or All Products when route changes
  useEffect(() => {
    let cancelled = false;
    if (route.page === 'category') {
      setCategoryLoading(true);
      setCategoryError(null);
      fetch(`/api/flipkart/category/${encodeURIComponent(route.slug)}`)
        .then(async (res) => {
          if (!res.ok) throw new Error('Category feed could not be loaded.');
          return (await res.json()) as CategoryProductsResponse;
        })
        .then((data) => {
          if (cancelled) return;
          setActiveCategoryInfo(data.category);
          setCategoryProducts(data.products || []);
        })
        .catch((err) => {
          if (cancelled) return;
          setCategoryError(err instanceof Error ? err.message : 'Unable to fetch category feed.');
        })
        .finally(() => {
          if (!cancelled) setCategoryLoading(false);
        });
    } else if (route.page === 'products') {
      setCategoryLoading(true);
      setCategoryError(null);
      setActiveCategoryInfo(null);
      fetch('/api/flipkart/products')
        .then(async (res) => {
          if (!res.ok) throw new Error('Catalog could not be loaded.');
          return (await res.json()) as { products: Product[] };
        })
        .then((data) => {
          if (cancelled) return;
          setCategoryProducts(data.products || []);
        })
        .catch((err) => {
          if (cancelled) return;
          setCategoryError(err instanceof Error ? err.message : 'Unable to load products.');
        })
        .finally(() => {
          if (!cancelled) setCategoryLoading(false);
        });
    } else if (route.page === 'product') {
      if (!selectedProduct || selectedProduct.id !== route.id) {
        setProductLoading(true);
        fetch(`/api/flipkart/product/${encodeURIComponent(route.id)}`)
          .then(async (res) => {
            if (!res.ok) throw new Error('Product not found');
            return (await res.json()) as ProductDetailResponse;
          })
          .then((data) => {
            if (cancelled) return;
            setSelectedProduct(data.product);
            setRelatedProducts(data.related || []);
          })
          .catch(() => {
            if (cancelled) return;
            setSelectedProduct(null);
          })
          .finally(() => {
            if (!cancelled) setProductLoading(false);
          });
      }
    } else if (route.page === 'hot-deals') {
      setDealsLoading(true);
      Promise.all([
        fetch('/api/flipkart/deals').then((r) => r.json() as Promise<DealsResponse>),
        fetch('/api/flipkart/products').then((r) => r.json() as Promise<{ products: Product[] }>),
      ])
        .then(([dealsData, prodData]) => {
          if (cancelled) return;
          setDeals(dealsData.deals || []);
          setFrequentlyBought(dealsData.frequentlyBought || []);
          setDealsCatalogPool(prodData.products || []);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setDealsLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [route, selectedProduct]);

  const handleOpenProduct = useCallback(
    (product: Product, otherMatches?: Product[], query?: string) => {
      setSelectedProduct(product);
      if (otherMatches && query) {
        setSearchContext({ query, matches: otherMatches });
      } else if (!otherMatches) {
        setSearchContext(null);
      }

      // Fetch related products cleanly in background
      fetch(`/api/flipkart/product/${encodeURIComponent(product.id)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: ProductDetailResponse | null) => {
          if (data?.related) {
            setRelatedProducts(data.related);
          }
        })
        .catch(() => {});

      navigate(`/product/${encodeURIComponent(product.id)}`);
    },
    [navigate]
  );

  const handleBagAction = useCallback((product: Product) => {
    setBagToast(`Opening ${product.title} on Flipkart`);
    setTimeout(() => {
      setBagToast((current) =>
        current === `Opening ${product.title} on Flipkart` ? null : current
      );
    }, 3500);
  }, []);

  const handleDealBagAction = useCallback((title: string) => {
    setBagToast(`Opening ${title} on Flipkart`);
    setTimeout(() => {
      setBagToast((current) =>
        current === `Opening ${title} on Flipkart` ? null : current
      );
    }, 3500);
  }, []);

  const handleOpenLinkedProductId = useCallback(
    (productId: string) => {
      const found =
        dealsCatalogPool.find((p) => p.id === productId) ||
        frequentlyBought.find((p) => p.id === productId) ||
        featured.find((p) => p.id === productId);
      if (found) {
        handleOpenProduct(found);
      } else {
        navigate(`/product/${encodeURIComponent(productId)}`);
      }
    },
    [dealsCatalogPool, frequentlyBought, featured, handleOpenProduct, navigate]
  );

  const navRoute: NavRoute =
    route.page === 'categories' || route.page === 'category'
      ? 'categories'
      : route.page === 'hot-deals'
      ? 'hot-deals'
      : route.page === 'products'
      ? 'products'
      : route.page === 'about'
      ? 'about'
      : 'home';

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#1C1917]">
      {/* Slim Dismissible Notice Bar (only when API credentials are not configured yet, <= 40px) */}
      {notice && !noticeDismissed && (
        <div className="bg-[#F3F1ED] border-b border-stone-200/80 px-4 py-1.5 text-xs text-[#57534E]">
          <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-4">
            <p className="inline-flex items-center gap-2 truncate">
              <Info className="w-3.5 h-3.5 text-[#0F5C4D] shrink-0" aria-hidden="true" />
              <span className="truncate">{notice}</span>
            </p>
            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="Dismiss notice"
              className="p-1 hover:text-[#1C1917] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Zone-Contract Top Navigation Bar */}
      <Header activeRoute={navRoute} onNavigate={navigate} />

      {/* Product Search Widget directly below navigation bar */}
      <SearchBarSection onOpenProduct={handleOpenProduct} />

      {/* Main Content */}
      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage
            categories={categories}
            featuredProducts={featured}
            deals={deals}
            loading={initialLoading}
            dealsLoading={dealsLoading}
            onNavigateCategories={() => navigate('/categories')}
            onNavigateHotDeals={() => navigate('/hot-deals')}
            onSelectCategory={(slug) => navigate(`/category/${slug}`)}
            onSelectProduct={(p) => handleOpenProduct(p)}
            onOpenLinkedProductId={handleOpenLinkedProductId}
            onBagAction={handleBagAction}
            onDealBagAction={handleDealBagAction}
          />
        )}

        {route.page === 'categories' && (
          <CategoriesPage
            categories={categories}
            loading={initialLoading}
            mode={mode}
            onSelectCategory={(slug) => navigate(`/category/${slug}`)}
          />
        )}

        {route.page === 'category' && (
          <CategoryProductsPage
            category={
              activeCategoryInfo ||
              categories.find((c) => c.slug === route.slug) ||
              null
            }
            products={categoryProducts}
            loading={categoryLoading}
            error={categoryError}
            onBackCategories={() => navigate('/categories')}
            onSelectProduct={(p) => handleOpenProduct(p)}
            onBagAction={handleBagAction}
          />
        )}

        {route.page === 'products' && (
          <CategoryProductsPage
            category={null}
            products={categoryProducts}
            loading={categoryLoading}
            error={categoryError}
            isAllProducts
            onBackCategories={() => navigate('/categories')}
            onSelectProduct={(p) => handleOpenProduct(p)}
            onBagAction={handleBagAction}
          />
        )}

        {route.page === 'product' && (
          <ProductDetailPage
            product={selectedProduct}
            related={relatedProducts}
            loading={productLoading}
            searchContext={searchContext}
            onSelectProduct={(p) =>
              handleOpenProduct(p, searchContext?.matches, searchContext?.query)
            }
            onSelectCategory={(slug) => navigate(`/category/${slug}`)}
            onBack={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                navigate('/categories');
              }
            }}
            onBagAction={handleBagAction}
          />
        )}

        {route.page === 'hot-deals' && (
          <HotDealsPage
            deals={deals}
            frequentlyBought={frequentlyBought}
            allProducts={dealsCatalogPool}
            loading={dealsLoading}
            mode={mode}
            onSelectProduct={(p) => handleOpenProduct(p)}
            onOpenLinkedProductId={handleOpenLinkedProductId}
            onBagAction={handleDealBagAction}
          />
        )}

        {route.page === 'about' && (
          <AboutPage onNavigateCategories={() => navigate('/categories')} />
        )}
      </main>

      {/* Bag Redirect Toast Feedback */}
      {bagToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#1C1917] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2.5 max-w-sm"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="truncate">{bagToast}</span>
        </div>
      )}

      {/* Clean Minimal Editorial Footer */}
      <footer className="bg-white border-t border-stone-200/80 mt-auto">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 text-xs text-[#57534E]">
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-[#1C1917]">
              NicheHaven
            </p>
            <p>
              Curated niche finds across Fashion, Beauty & Health, Electronics, TVs & Appliances, and Home & Furniture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('/hot-deals')}
              className="font-medium text-[#0F5C4D] hover:underline whitespace-nowrap"
            >
              Today’s Hot Deals
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="hover:text-[#0F5C4D] hover:underline whitespace-nowrap"
              >
                {cat.shortName}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
