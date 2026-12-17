import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  buildCategorySummaryList,
  CATEGORY_DEFINITIONS,
  CATEGORY_SLUGS,
  CURATED_CATALOG,
  CURATED_DEALS,
  isCategorySlug,
} from './src/server/catalog.ts';
import type {
  ApiMeta,
  BudgetTier,
  CategorySlug,
  HotDeal,
  Product,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const FLIPKART_AFFILIATE_ID = (process.env.FLIPKART_AFFILIATE_ID || '').trim();
const FLIPKART_AFFILIATE_TOKEN = (process.env.FLIPKART_AFFILIATE_TOKEN || '').trim();

const ALLOWED_API_HOSTS = new Set(['affiliate-api.flipkart.net']);
const ALLOWED_REDIRECT_HOSTS = new Set([
  'www.flipkart.com',
  'flipkart.com',
  'dl.flipkart.com',
]);
const IMAGE_CACHE_DIR = path.resolve(__dirname, '.flipkart-image-cache');

function isAllowedFlipkartImageHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'flixcart.com' ||
    lower.endsWith('.flixcart.com') ||
    lower === 'fkcdn.com' ||
    lower.endsWith('.fkcdn.com') ||
    lower === 'flipkart.com' ||
    lower.endsWith('.flipkart.com')
  );
}

async function downloadFlipkartImage(rawUrl: string): Promise<string> {
  if (!rawUrl) return '';
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return '';
  }

  if (parsed.protocol !== 'https:' || !isAllowedFlipkartImageHost(parsed.hostname)) {
    return '';
  }

  // Vercel function filesystems are immutable and instance-local. Return the
  // validated CDN URL instead of writing to a cache that cannot persist.
  if (process.env.VERCEL) return parsed.toString();

  try {
    fs.mkdirSync(IMAGE_CACHE_DIR, { recursive: true });
    const hash = crypto.createHash('sha256').update(parsed.toString()).digest('hex').slice(0, 24);
    const extMatch = parsed.pathname.match(/\.(jpg|jpeg|png|webp)$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const filename = `${hash}.${ext}`;
    const targetPath = path.resolve(IMAGE_CACHE_DIR, filename);
    if (!targetPath.startsWith(IMAGE_CACHE_DIR + path.sep)) return parsed.toString();
    if (fs.existsSync(targetPath)) return `/api/flipkart/image/${filename}`;

    const res = await fetch(parsed.toString(), {
      method: 'GET',
      headers: { 'User-Agent': 'NicheHaven-MediaFetcher/1.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return parsed.toString();
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return parsed.toString();
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 8 * 1024 * 1024) return parsed.toString();
    fs.writeFileSync(targetPath, Buffer.from(arrayBuf));
    return `/api/flipkart/image/${filename}`;
  } catch (error) {
    console.warn('[NicheHaven] Local image cache unavailable; using Flipkart CDN URL.', error);
    return parsed.toString();
  }
}

interface DirectoryCache {
  fetchedAt: number;
  listings: Record<string, { apiName?: string; availableVariants?: Record<string, { get?: string }> }>;
}

let directoryCache: DirectoryCache | null = null;
const categoryFeedCache = new Map<CategorySlug, { fetchedAt: number; products: Product[] }>();
const liveProductStore = new Map<string, Product>();
const liveDealStore = new Map<string, HotDeal>();

function hasCredentials(): boolean {
  return Boolean(FLIPKART_AFFILIATE_ID && FLIPKART_AFFILIATE_TOKEN);
}

function buildMeta(mode: 'live' | 'preview', notice?: string): ApiMeta {
  return {
    configured: hasCredentials(),
    mode,
    trackingActive: Boolean(FLIPKART_AFFILIATE_ID),
    affiliateIdLabel: FLIPKART_AFFILIATE_ID || null,
    ...(notice ? { notice } : {}),
  };
}

function validateSafeUrl(rawUrl: string, allowedHosts: Set<string>): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!allowedHosts.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function fetchFlipkartApi<T>(rawUrl: string, timeoutMs = 8000): Promise<T> {
  if (!hasCredentials()) {
    throw new Error('Flipkart affiliate credentials are not configured in environment.');
  }
  const safeUrl = validateSafeUrl(rawUrl, ALLOWED_API_HOSTS);
  if (!safeUrl) {
    throw new Error('Blocked invalid or unallowed Flipkart API endpoint.');
  }

  const response = await fetch(safeUrl.toString(), {
    method: 'GET',
    headers: {
      'Fk-Affiliate-Id': FLIPKART_AFFILIATE_ID,
      'Fk-Affiliate-Token': FLIPKART_AFFILIATE_TOKEN,
      Accept: 'application/json',
      'User-Agent': 'NicheHaven-Storefront/1.0',
    },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    const responseText = await response.text().catch(() => '');
    console.error('[NicheHaven] Flipkart API request failed', {
      status: response.status,
      endpoint: safeUrl.pathname,
      response: responseText.slice(0, 500),
    });
    throw new Error(`Flipkart API responded with status ${response.status}`);
  }
  return (await response.json()) as T;
}

function cleanFlipkartText(value: unknown): string {
  const text = String(value ?? '').trim();
  if (!text || /^(na|n\/a|null|undefined|-)$/i.test(text)) {
    return '';
  }
  return text;
}

function mapFlipkartKeyToSlug(key: string, categoryPath = ''): CategorySlug {
  const combined = `${key} ${categoryPath}`.toLowerCase();
  for (const slug of CATEGORY_SLUGS) {
    if (CATEGORY_DEFINITIONS[slug].flipkartKeys.some((k) => k.key === key)) {
      return slug;
    }
  }
  if (/smartwatch|smart watch|fitness watch|health sensor|spo2|voice assistant|alexa|echo dot|google nest|robot vacuum|robotic vacuum|smart led|smart bulb|wifi bulb|earbud|headphone|keyboard|charger/.test(combined)) {
    return 'electronics-accessories';
  }
  if (/cloth|wear|shoe|foot|bag|watch|fashion|jewel|eyewear|kid|men|women|dress|kurti|top|g-shock|gshock|hilfiger/.test(combined)) {
    return 'fashion';
  }
  if (/beauty|groom|fragrance|perfume|skin|health|personal|baby|lipstick|lip|makeup|cosmetic|foundation|mascara/.test(combined)) {
    return 'beauty-health';
  }
  if (/tv|television|fridge|refrigerator|washing|appliance|air_cond|espresso|kitchen_app|microwave/.test(combined)) {
    return 'tvs-appliances';
  }
  if (/furniture|decor|furnish|dining|lamp|bedding|home/.test(combined)) {
    return 'home-furniture';
  }
  return 'electronics-accessories';
}

function computeBudgetTier(price: number): BudgetTier {
  if (price <= 1800) return 'Everyday Value';
  if (price <= 15000) return 'Smart Mid-Range';
  return 'Signature Studio';
}

async function normalizeFlipkartProduct(
  raw: any,
  fallbackSlug: CategorySlug,
  subLabel: string
): Promise<Product | null> {
  const base = raw?.productBaseInfoV1;
  if (!base || !base.productId || !base.title) return null;

  const slug = mapFlipkartKeyToSlug(subLabel, base.categoryPath || '');
  const resolvedSlug = isCategorySlug(slug) ? slug : fallbackSlug;
  const def = CATEGORY_DEFINITIONS[resolvedSlug];

  const selling = Number(base.flipkartSpecialPrice?.amount || base.flipkartSellingPrice?.amount || 0);
  const mrp = Number(base.maximumRetailPrice?.amount || selling || 0);
  const price = selling > 0 ? selling : mrp;
  if (price <= 0) return null;

  const discountPercentage =
    typeof base.discountPercentage === 'number'
      ? Math.round(base.discountPercentage)
      : mrp > price
      ? Math.round(((mrp - price) / mrp) * 100)
      : 0;

  const imageMap = base.imageUrls && typeof base.imageUrls === 'object' ? base.imageUrls : {};
  const imageCandidates = [
    imageMap['800x800'],
    imageMap['400x400'],
    imageMap['200x200'],
    imageMap['unknown'],
    ...Object.values(imageMap),
  ];
  const rawImageUrl = imageCandidates.find(
    (value): value is string =>
      typeof value === 'string' && /^https:\/\//i.test(value.trim())
  ) || '';

  const downloadedImageUrl = rawImageUrl
    ? await downloadFlipkartImage(rawImageUrl)
    : '';

  const specInfo = raw?.categorySpecificInfoV1;
  const keySpecs: string[] = Array.isArray(specInfo?.keySpecs) ? specInfo.keySpecs : [];
  const specsList = Array.isArray(specInfo?.specificationList)
    ? specInfo.specificationList.flatMap((group: any) =>
        Array.isArray(group?.values)
          ? group.values.slice(0, 3).map((v: any) => ({
              label: String(v?.key || group?.key || 'Detail'),
              value: Array.isArray(v?.value) ? v.value.join(', ') : String(v?.value || ''),
            }))
          : []
      )
    : [];

  const product: Product = {
    id: String(base.productId),
    title: String(base.title),
    brand: String(base.productBrand || 'Flipkart Select'),
    categorySlug: resolvedSlug,
    categoryName: def.name,
    subCategory: subLabel || def.shortName,
    price,
    mrp: mrp >= price ? mrp : price,
    discountPercentage,
    currency: 'INR',
    inStock: Boolean(base.inStock ?? true),
    rating: 4.5,
    budgetTier: computeBudgetTier(price),
    description: cleanFlipkartText(base.productDescription),
    imageUrl: downloadedImageUrl,
    flipkartUrl: String(base.productUrl || `https://www.flipkart.com/search?q=${encodeURIComponent(base.title)}`),
    highlights: keySpecs.slice(0, 4),
    specs: specsList.slice(0, 6),
    deliveryNote: base.codAvailable
      ? 'Cash on Delivery available on Flipkart'
      : 'Dispatched via Flipkart',
    sellerName: cleanFlipkartText(base.productBrand) || 'Flipkart Seller',
    source: 'flipkart-api',
  };

  liveProductStore.set(product.id, product);
  return product;
}

async function getFlipkartDirectory(): Promise<DirectoryCache['listings']> {
  const now = Date.now();
  if (directoryCache && now - directoryCache.fetchedAt < 10 * 60 * 1000) {
    return directoryCache.listings;
  }

  const endpoint = `https://affiliate-api.flipkart.net/affiliate/api/${encodeURIComponent(
    FLIPKART_AFFILIATE_ID
  )}.json`;
  const payload = await fetchFlipkartApi<any>(endpoint);
  const listings =
    payload?.apiGroups?.affiliate?.apiListings ??
    payload?.apiListings ??
    payload?.affiliate?.apiListings ??
    {};

  if (!listings || typeof listings !== 'object' || Array.isArray(listings) || Object.keys(listings).length === 0) {
    throw new Error('Flipkart directory returned no apiListings. Check the Affiliate ID, API token, and directory response.');
  }

  directoryCache = { fetchedAt: now, listings };
  return listings;
}

function classifyFlipkartCategory(key: string): CategorySlug | null {
  const value = key.toLowerCase();

  if (/beauty|groom|wellness|personal.?care|fragrance|perfume|baby.?care|skin.?care|hair.?care|health/.test(value)) {
    return 'beauty-health';
  }
  if (/television|(^|_)tv(s|_)?($|_)|home.?appliance|kitchen.?appliance|refrigerator|washing.?machine|air.?condition|cooler|purifier/.test(value)) {
    return 'tvs-appliances';
  }
  if (/furniture|furnishing|home.?decor|home.?decoration|kitchen.?and.?dining|bed.?linen|bath|lighting|garden/.test(value)) {
    return 'home-furniture';
  }
  if (/cloth|apparel|footwear|fashion|watch|watches|bag|wallet|belt|jewel|eyewear|sunglass|luggage/.test(value)) {
    return 'fashion';
  }
  if (/electronic|mobile|computer|laptop|camera|audio|headphone|speaker|gaming|wearable|tablet|network|accessor|smart.?home/.test(value)) {
    return 'electronics-accessories';
  }
  return null;
}

function humanizeFlipkartCategoryKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim()
    .replace(/\\b\\w/g, (letter) => letter.toUpperCase());
}

const CATEGORY_SEARCH_FALLBACKS: Record<CategorySlug, string[]> = {
  fashion: ['mens cotton shirt', 'womens kurti', 'sneakers', 'wrist watch'],
  'beauty-health': ['lipstick', 'matte liquid lipstick', 'vitamin c face serum', 'perfume'],
  'electronics-accessories': ['wireless headphones', 'mechanical keyboard', 'fast charger'],
  'tvs-appliances': ['4k smart tv', 'air purifier', 'coffee maker'],
  'home-furniture': ['wooden lounge chair', 'table lamp', 'cushion covers'],
};

async function fetchCategoryFeedFromFlipkart(slug: CategorySlug): Promise<Product[]> {
  const cached = categoryFeedCache.get(slug);
  if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
    return cached.products;
  }

  const products: Product[] = [];
  const seenIds = new Set<string>();

  if (slug === 'fashion') {
    const fashionCuratedQueries: { query: string; subCategory: string; count: number }[] = [
      { query: 'women stylish casual dress top', subCategory: 'Women’s & Girls’ Casual Wear', count: 6 },
      { query: 'girls stylish casual wear dress', subCategory: 'Women’s & Girls’ Casual Wear', count: 6 },
      { query: 'women casual stylish kurti', subCategory: 'Women’s & Girls’ Casual Wear', count: 5 },
      { query: 'casio g shock mens watch', subCategory: 'Men’s Branded Watches', count: 5 },
      { query: 'titan mens watch', subCategory: 'Men’s Branded Watches', count: 5 },
      { query: 'tommy hilfiger mens watch', subCategory: 'Men’s Branded Watches', count: 5 },
    ];

    const fashionResults = await Promise.allSettled(
      fashionCuratedQueries.map(async (item) => {
        const url = `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
          item.query
        )}&resultCount=${item.count}`;
        const data = await fetchFlipkartApi<any>(url, 8000);
        const raw = Array.isArray(data?.products) ? data.products : [];
        const normalized = await Promise.all(
          raw.map((p: any) =>
            normalizeFlipkartProduct(p, 'fashion', item.subCategory)
          )
        );
        return {
          subCategory: item.subCategory,
          items: normalized.filter((p: Product | null): p is Product => Boolean(p)),
        };
      })
    );

    for (const res of fashionResults) {
      if (res.status === 'fulfilled') {
        for (const prod of res.value.items) {
          if (!seenIds.has(prod.id)) {
            seenIds.add(prod.id);
            const normalizedProd: Product = {
              ...prod,
              categorySlug: 'fashion',
              categoryName: CATEGORY_DEFINITIONS.fashion.name,
              subCategory: res.value.subCategory,
            };
            liveProductStore.set(normalizedProd.id, normalizedProd);
            products.push(normalizedProd);
          }
        }
      }
    }
  }

  if (slug === 'beauty-health') {
    const lipstickQueries = ['lipstick', 'matte liquid lipstick', 'maybelline lipstick'];
    const lipstickResults = await Promise.allSettled(
      lipstickQueries.map(async (q) => {
        const url = `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
          q
        )}&resultCount=6`;
        const data = await fetchFlipkartApi<any>(url, 8000);
        const raw = Array.isArray(data?.products) ? data.products : [];
        const normalized = await Promise.all(
          raw.map((item: any) =>
            normalizeFlipkartProduct(item, 'beauty-health', 'Lipsticks & Lip Care')
          )
        );
        return normalized.filter((p: Product | null): p is Product => Boolean(p));
      })
    );

    for (const res of lipstickResults) {
      if (res.status === 'fulfilled') {
        for (const prod of res.value) {
          if (!seenIds.has(prod.id)) {
            seenIds.add(prod.id);
            const normalizedProd: Product = {
              ...prod,
              categorySlug: 'beauty-health',
              categoryName: CATEGORY_DEFINITIONS['beauty-health'].name,
              subCategory: 'Lipsticks & Lip Care',
            };
            liveProductStore.set(normalizedProd.id, normalizedProd);
            products.push(normalizedProd);
          }
        }
      }
    }
  }

  if (slug === 'electronics-accessories') {
    const electronicsCuratedQueries: { query: string; subCategory: string; count: number }[] = [
      { query: 'smartwatch spo2 heart rate monitor', subCategory: 'Smart Watches (Health Sensors)', count: 6 },
      { query: 'amoled smartwatch health tracker', subCategory: 'Smart Watches (Health Sensors)', count: 5 },
      { query: 'amazfit smartwatch health', subCategory: 'Smart Watches (Health Sensors)', count: 4 },
      { query: 'amazon echo dot alexa smart speaker', subCategory: 'Digital Voice Assistants', count: 6 },
      { query: 'google nest mini voice assistant', subCategory: 'Digital Voice Assistants', count: 4 },
      { query: 'robot vacuum cleaner', subCategory: 'Robot Vacuums', count: 6 },
      { query: 'smart led bulb wifi', subCategory: 'Smart LED Bulbs', count: 4 },
      { query: 'wipro smart led bulb', subCategory: 'Smart LED Bulbs', count: 4 },
      { query: 'wireless headphones anc', subCategory: 'Headphones & Audio', count: 4 },
      { query: 'gan fast charger usb c', subCategory: 'Mobile Accessories', count: 3 },
    ];

    const electronicsResults = await Promise.allSettled(
      electronicsCuratedQueries.map(async (item) => {
        const url = `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
          item.query
        )}&resultCount=${item.count}`;
        const data = await fetchFlipkartApi<any>(url, 8000);
        const raw = Array.isArray(data?.products) ? data.products : [];
        const normalized = await Promise.all(
          raw.map((p: any) =>
            normalizeFlipkartProduct(p, 'electronics-accessories', item.subCategory)
          )
        );
        return {
          subCategory: item.subCategory,
          items: normalized.filter((p: Product | null): p is Product => Boolean(p)),
        };
      })
    );

    for (const res of electronicsResults) {
      if (res.status === 'fulfilled') {
        for (const prod of res.value.items) {
          if (!seenIds.has(prod.id)) {
            seenIds.add(prod.id);
            const normalizedProd: Product = {
              ...prod,
              categorySlug: 'electronics-accessories',
              categoryName: CATEGORY_DEFINITIONS['electronics-accessories'].name,
              subCategory: res.value.subCategory,
            };
            liveProductStore.set(normalizedProd.id, normalizedProd);
            products.push(normalizedProd);
          }
        }
      }
    }
  }

  try {
    const listings = await getFlipkartDirectory();
    const def = CATEGORY_DEFINITIONS[slug];
    const configuredEntries = def.flipkartKeys.map((item) => ({
      key: item.key,
      label: item.label,
    }));
    const configuredKeys = new Set(configuredEntries.map((item) => item.key));
    const discoveredEntries = Object.keys(listings)
      .filter((key) => !configuredKeys.has(key) && classifyFlipkartCategory(key) === slug)
      .map((key) => ({ key, label: humanizeFlipkartCategoryKey(key) }));
    const matchedEntries = [...configuredEntries, ...discoveredEntries]
      .map((item) => {
        const entry = listings[item.key];
        const getUrl =
          entry?.availableVariants?.['v1.1.0']?.get ||
          entry?.availableVariants?.['v0.1.0']?.get ||
          entry?.get;
        return getUrl ? { key: item.key, label: item.label, getUrl } : null;
      })
      .filter((v): v is { key: string; label: string; getUrl: string } => Boolean(v));

    if (matchedEntries.length > 0) {
      const feedResults = await Promise.allSettled(
        matchedEntries.slice(0, 4).map(async (entry) => {
          const feedData = await fetchFlipkartApi<any>(entry.getUrl, 16000);
          const rawProducts = Array.isArray(feedData?.products) ? feedData.products : [];
          const normalized = await Promise.all(
            rawProducts
              .slice(0, 8)
              .map((p: any) => normalizeFlipkartProduct(p, slug, entry.label))
          );
          return normalized.filter((p: Product | null): p is Product => Boolean(p));
        })
      );

      for (const res of feedResults) {
        if (res.status === 'rejected') {
          console.error(`[NicheHaven] Flipkart category feed failed for ${slug}:`, res.reason);
        }
        if (res.status === 'fulfilled') {
          for (const prod of res.value) {
            if (!seenIds.has(prod.id)) {
              seenIds.add(prod.id);
              products.push(prod);
            }
          }
        }
      }
    }
  } catch {
    // Fall through to live Flipkart search API for this category
  }

  if (products.length === 0 || (slug === 'beauty-health' && products.length < 15)) {
    const queries = CATEGORY_SEARCH_FALLBACKS[slug] || [];
    const targetQueries =
      slug === 'beauty-health' ? queries.slice(2, 4) : queries.slice(0, 2);
    const searchResults = await Promise.allSettled(
      targetQueries.map(async (q) => {
        const url = `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
          q
        )}&resultCount=6`;
        const data = await fetchFlipkartApi<any>(url, 8000);
        const raw = Array.isArray(data?.products) ? data.products : [];
        const normalized = await Promise.all(
          raw.map((item: any) =>
            normalizeFlipkartProduct(item, slug, CATEGORY_DEFINITIONS[slug].shortName)
          )
        );
        return normalized.filter((p: Product | null): p is Product => Boolean(p));
      })
    );

    for (const res of searchResults) {
      if (res.status === 'fulfilled') {
        for (const prod of res.value) {
          if (!seenIds.has(prod.id)) {
            seenIds.add(prod.id);
            const normalizedProd: Product = {
              ...prod,
              categorySlug: slug,
              categoryName: CATEGORY_DEFINITIONS[slug].name,
            };
            liveProductStore.set(normalizedProd.id, normalizedProd);
            products.push(normalizedProd);
          }
        }
      }
    }
  }

  if (products.length > 0) {
    categoryFeedCache.set(slug, { fetchedAt: Date.now(), products });
  }

  return products;
}

function appendAffiliateTrackingParams(rawFlipkartUrl: string): string {
  const safe = validateSafeUrl(rawFlipkartUrl, ALLOWED_REDIRECT_HOSTS);
  const target = safe || new URL('https://www.flipkart.com/');
  if (FLIPKART_AFFILIATE_ID) {
    target.searchParams.set('affid', FLIPKART_AFFILIATE_ID);
  }
  target.searchParams.set('affExtParam1', 'nichehaven');
  return target.toString();
}

function findCatalogProduct(id: string): Product | undefined {
  return liveProductStore.get(id) || CURATED_CATALOG.find((p) => p.id === id);
}

export async function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'nichehaven-api',
      configured: hasCredentials(),
    });
  });

  app.get('/api/flipkart/categories', async (_req, res) => {
    if (!hasCredentials()) {
      return res.json({
        ...buildMeta(
          'preview',
          'Add FLIPKART_AFFILIATE_ID and FLIPKART_AFFILIATE_TOKEN in Secrets to stream live Flipkart feeds.'
        ),
        categories: buildCategorySummaryList(),
      });
    }

    try {
      const listings = await getFlipkartDirectory();
      const liveSubFeeds: Partial<Record<CategorySlug, { key: string; label: string; feedAvailable: boolean }[]>> = {};

      const directoryEntries = Object.entries(listings).filter(([key, entry]) => {
        const variants = (entry as any)?.availableVariants || {};
        return Boolean(
          variants?.['v1.1.0']?.get ||
          variants?.['v0.1.0']?.get ||
          (entry as any)?.get
        );
      });

      const knownKeys = new Set(
        CATEGORY_SLUGS.flatMap((slug) => CATEGORY_DEFINITIONS[slug].flipkartKeys.map((item) => item.key))
      );

      for (const slug of CATEGORY_SLUGS) {
        const configuredFeeds = CATEGORY_DEFINITIONS[slug].flipkartKeys.map((fk) => {
          const entry = listings[fk.key];
          const getUrl =
            entry?.availableVariants?.['v1.1.0']?.get ||
            entry?.availableVariants?.['v0.1.0']?.get ||
            (entry as any)?.get;
          return {
            key: fk.key,
            label: fk.label,
            feedAvailable: Boolean(getUrl),
          };
        });

        const discoveredFeeds = directoryEntries
          .filter(([key]) => !knownKeys.has(key) && classifyFlipkartCategory(key) === slug)
          .map(([key]) => ({
            key,
            label: humanizeFlipkartCategoryKey(key),
            feedAvailable: true,
          }));

        liveSubFeeds[slug] = [...configuredFeeds, ...discoveredFeeds];
      }

      return res.json({
        ...buildMeta('live'),
        categories: buildCategorySummaryList(undefined, liveSubFeeds, true),
        directoryCategoryCount: directoryEntries.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach Flipkart directory API.';
      console.error('[NicheHaven] /api/flipkart/categories failed:', error);
      return res.json({
        ...buildMeta('preview', `Live Flipkart API fallback active (${message}).`),
        categories: buildCategorySummaryList(),
      });
    }
  });

  app.get('/api/flipkart/featured', async (_req, res) => {
    if (hasCredentials()) {
      try {
        const perCategory = await Promise.all(
          CATEGORY_SLUGS.map(async (slug) => {
            const live = await fetchCategoryFeedFromFlipkart(slug);
            if (live.length > 0) return live[0];
            return CURATED_CATALOG.find((p) => p.categorySlug === slug)!;
          })
        );
        const anyLive = perCategory.some((p) => p.source === 'flipkart-api');
        return res.json({
          ...buildMeta(anyLive ? 'live' : 'preview'),
          products: perCategory,
        });
      } catch {
        // Fall through cleanly to curated category representatives
      }
    }

    const representatives = CATEGORY_SLUGS.map(
      (slug) => CURATED_CATALOG.find((p) => p.categorySlug === slug)!
    );
    return res.json({
      ...buildMeta(
        'preview',
        hasCredentials()
          ? 'Showing curated category showcase while live feed is unavailable.'
          : 'Add FLIPKART_AFFILIATE_ID and FLIPKART_AFFILIATE_TOKEN in Secrets to stream live Flipkart feeds.'
      ),
      products: representatives,
    });
  });

  app.get('/api/flipkart/category/:slug', async (req, res) => {
    const rawSlug = String(req.params.slug || '').trim();
    if (!isCategorySlug(rawSlug)) {
      return res.status(400).json({ error: 'Unknown category slug.' });
    }

    const categoryInfo = buildCategorySummaryList().find((c) => c.slug === rawSlug)!;
    const curatedForCategory = CURATED_CATALOG.filter((p) => p.categorySlug === rawSlug);

    if (hasCredentials()) {
      try {
        const liveProducts = await fetchCategoryFeedFromFlipkart(rawSlug);
        if (liveProducts.length > 0) {
          return res.json({
            ...buildMeta('live'),
            category: { ...categoryInfo, productCount: liveProducts.length, source: 'flipkart-api' },
            products: liveProducts,
          });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Feed unavailable';
        console.error(`[NicheHaven] /api/flipkart/category/${rawSlug} failed:`, error);
        return res.json({
          ...buildMeta('preview', `Showing curated category feed (${message}).`),
          category: categoryInfo,
          products: curatedForCategory,
        });
      }
    }

    return res.json({
      ...buildMeta('preview'),
      category: categoryInfo,
      products: curatedForCategory,
    });
  });

  app.get('/api/flipkart/search', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 120);
    if (!q) {
      return res.json({
        ...buildMeta(hasCredentials() ? 'live' : 'preview'),
        query: '',
        products: [],
      });
    }

    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const localMatches = CURATED_CATALOG.filter((product) => {
      const haystack = [
        product.title,
        product.brand,
        product.categoryName,
        product.subCategory,
        product.budgetTier,
        product.description,
        ...product.highlights,
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });

    if (hasCredentials()) {
      try {
        const searchUrl = `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
          q
        )}&resultCount=20`;
        const data = await fetchFlipkartApi<any>(searchUrl);
        const list = Array.isArray(data?.products) ? data.products : [];
        const normalizedSearch = await Promise.all(
          list.map((item: any) =>
            normalizeFlipkartProduct(
              item,
              'electronics-accessories',
              String(item?.productBaseInfoV1?.categoryPath || 'Search Result')
            )
          )
        );
        const liveMatches = normalizedSearch.filter(
          (p: Product | null): p is Product => Boolean(p)
        );

        if (liveMatches.length > 0) {
          return res.json({
            ...buildMeta('live'),
            query: q,
            products: liveMatches,
          });
        }
      } catch {
        // Fall back to curated keyword matching across all 5 categories
      }
    }

    return res.json({
      ...buildMeta('preview'),
      query: q,
      products: localMatches,
    });
  });

  app.get('/api/flipkart/product/:id', async (req, res) => {
    const id = String(req.params.id || '').trim().slice(0, 80);
    if (!id) {
      return res.status(400).json({ error: 'Product ID is required.' });
    }

    let product = findCatalogProduct(id);
    if (!product && hasCredentials()) {
      try {
        const endpoint = `https://affiliate-api.flipkart.net/affiliate/1.0/product.json?id=${encodeURIComponent(
          id
        )}`;
        const raw = await fetchFlipkartApi<any>(endpoint);
        product =
          (await normalizeFlipkartProduct(raw, 'electronics-accessories', 'Flipkart Catalog')) ||
          undefined;
      } catch {
        // Not found upstream
      }
    }

    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const related = CURATED_CATALOG.filter(
      (p) => p.categorySlug === product!.categorySlug && p.id !== product!.id
    ).slice(0, 3);

    return res.json({
      ...buildMeta(product.source === 'flipkart-api' ? 'live' : 'preview'),
      product,
      related,
    });
  });

  app.get('/api/flipkart/products', async (_req, res) => {
    if (hasCredentials()) {
      try {
        const allLive = await Promise.all(
          CATEGORY_SLUGS.map((slug) => fetchCategoryFeedFromFlipkart(slug))
        );
        const flattened = allLive.flat();
        if (flattened.length > 0) {
          return res.json({
            ...buildMeta('live'),
            products: flattened,
          });
        }
      } catch {
        // Fall back to curated multi-budget catalog
      }
    }

    return res.json({
      ...buildMeta('preview'),
      products: CURATED_CATALOG,
    });
  });

  app.get('/api/flipkart/deals', async (_req, res) => {
    let deals: HotDeal[] = CURATED_DEALS;
    let mode: 'live' | 'preview' = 'preview';
    let notice: string | undefined;

    if (hasCredentials()) {
      try {
        const [dotdRes, offersRes] = await Promise.allSettled([
          fetchFlipkartApi<any>('https://affiliate-api.flipkart.net/affiliate/1.0/deals/dotd.json'),
          fetchFlipkartApi<any>('https://affiliate-api.flipkart.net/affiliate/1.0/offers/all.json'),
        ]);
        const dotdList =
          dotdRes.status === 'fulfilled' && Array.isArray(dotdRes.value?.dotdList)
            ? dotdRes.value.dotdList
            : [];
        const allOffersList =
          offersRes.status === 'fulfilled' && Array.isArray(offersRes.value?.allOffersList)
            ? offersRes.value.allOffersList
            : [];

        const combinedRaw = [...dotdList, ...allOffersList];
        const normalizedDeals = await Promise.all(
          combinedRaw.slice(0, 18).map(async (item: any, idx: number) => {
            const title = String(item?.title || '').trim();
            const url = String(item?.url || '').trim();
            if (!title || !url) return null;

            const slug = mapFlipkartKeyToSlug(
              String(item?.category || ''),
              `${title} ${String(item?.description || '')}`
            );
            const def = CATEGORY_DEFINITIONS[slug];
            const imgs = Array.isArray(item?.imageUrls) ? item.imageUrls : [];
            const rawBestImg =
              imgs.find((i: any) => i?.resolutionType === 'high')?.url ||
              imgs.find((i: any) => i?.resolutionType === 'mid')?.url ||
              imgs[0]?.url ||
              '';

            const downloadedImg = rawBestImg
              ? await downloadFlipkartImage(String(rawBestImg))
              : '';

            const deal: HotDeal = {
              id: `fk-deal-${idx}-${title.slice(0, 12).toLowerCase().replace(/[^a-z0-9]/g, '')}`,
              title,
              description: String(item?.description || '').trim(),
              categorySlug: slug,
              categoryName: def.name,
              discountLabel: String(item?.name || 'Flipkart Hot Deal'),
              availability: String(item?.availability || 'Available Now'),
              imageUrl: downloadedImg,
              flipkartUrl: url,
              source: 'flipkart-api',
            };
            liveDealStore.set(deal.id, deal);
            return deal;
          })
        );

        const validDeals = normalizedDeals.filter((d): d is HotDeal => Boolean(d));

        // Fetch live discounted Denim wear for Girls, Boys, Women, and Men from Flipkart
        const denimQueries: { query: string; groupLabel: string }[] = [
          { query: 'girls denim jeans jacket', groupLabel: 'Denim · Girls' },
          { query: 'boys denim jeans jacket', groupLabel: 'Denim · Boys' },
          { query: 'women denim jeans jacket', groupLabel: 'Denim · Women' },
          { query: 'men denim jeans jacket', groupLabel: 'Denim · Men' },
        ];

        const denimResults = await Promise.allSettled(
          denimQueries.map(async ({ query, groupLabel }) => {
            const url = `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
              query
            )}&resultCount=6`;
            const data = await fetchFlipkartApi<any>(url, 8000);
            const raw = Array.isArray(data?.products) ? data.products : [];
            const normalized = await Promise.all(
              raw.map((p: any) => normalizeFlipkartProduct(p, 'fashion', groupLabel))
            );
            return normalized
              .filter((p: Product | null): p is Product => Boolean(p && p.discountPercentage > 0))
              .sort((a, b) => b.discountPercentage - a.discountPercentage)
              .slice(0, 4)
              .map((prod): HotDeal => {
                const deal: HotDeal = {
                  id: `fk-denim-deal-${prod.id}`,
                  title: prod.title,
                  description: prod.description,
                  categorySlug: 'fashion',
                  categoryName: CATEGORY_DEFINITIONS.fashion.name,
                  discountLabel: `${prod.discountPercentage}% Off · ₹${prod.price.toLocaleString('en-IN')}`,
                  availability: prod.inStock ? 'In Stock on Flipkart' : 'Check Availability',
                  imageUrl: prod.imageUrl,
                  flipkartUrl: prod.flipkartUrl,
                  productId: prod.id,
                  dealGroup: groupLabel,
                  source: 'flipkart-api',
                };
                liveDealStore.set(deal.id, deal);
                return deal;
              });
          })
        );

        const denimDeals: HotDeal[] = [];
        const seenDealProdIds = new Set<string>();
        for (const r of denimResults) {
          if (r.status === 'fulfilled') {
            for (const d of r.value) {
              if (!seenDealProdIds.has(d.id)) {
                seenDealProdIds.add(d.id);
                denimDeals.push(d);
              }
            }
          }
        }

        if (validDeals.length > 0 || denimDeals.length > 0) {
          const perCat = await Promise.all(
            CATEGORY_SLUGS.filter((s) => s !== 'fashion').map((slug) =>
              fetchCategoryFeedFromFlipkart(slug)
            )
          );
          const otherDiscounted = perCat
            .flat()
            .filter((p) => p.discountPercentage > 0)
            .sort((a, b) => b.discountPercentage - a.discountPercentage)
            .slice(0, 6)
            .map((prod): HotDeal => {
              const deal: HotDeal = {
                id: `fk-prod-deal-${prod.id}`,
                title: prod.title,
                description: prod.description,
                categorySlug: prod.categorySlug,
                categoryName: prod.categoryName,
                discountLabel: `${prod.discountPercentage}% Off · ₹${prod.price.toLocaleString('en-IN')}`,
                availability: prod.inStock ? 'In Stock on Flipkart' : 'Check Availability',
                imageUrl: prod.imageUrl,
                flipkartUrl: prod.flipkartUrl,
                productId: prod.id,
                source: 'flipkart-api',
              };
              liveDealStore.set(deal.id, deal);
              return deal;
            });

          deals = [...denimDeals, ...validDeals, ...otherDiscounted];
          mode = 'live';
        } else {
          const perCat = await Promise.all(
            CATEGORY_SLUGS.map((slug) => fetchCategoryFeedFromFlipkart(slug))
          );
          const liveDiscounted = perCat
            .flat()
            .filter((p) => p.discountPercentage > 0)
            .sort((a, b) => b.discountPercentage - a.discountPercentage)
            .slice(0, 12);

          if (liveDiscounted.length > 0) {
            deals = liveDiscounted.map((prod) => {
              const deal: HotDeal = {
                id: `fk-prod-deal-${prod.id}`,
                title: prod.title,
                description: prod.description,
                categorySlug: prod.categorySlug,
                categoryName: prod.categoryName,
                discountLabel: `${prod.discountPercentage}% Off · ₹${prod.price.toLocaleString('en-IN')}`,
                availability: prod.inStock ? 'In Stock on Flipkart' : 'Check Availability',
                imageUrl: prod.imageUrl,
                flipkartUrl: prod.flipkartUrl,
                productId: prod.id,
                source: 'flipkart-api',
              };
              liveDealStore.set(deal.id, deal);
              return deal;
            });
            mode = 'live';
          }
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to reach Flipkart Deals API.';
        notice = `Showing curated Flipkart deals (${msg}).`;
      }
    } else {
      notice = 'Add FLIPKART_AFFILIATE_ID and FLIPKART_AFFILIATE_TOKEN in Secrets to stream live Flipkart Deals of the Day.';
    }

    const pool =
      liveProductStore.size > 0
        ? Array.from(liveProductStore.values())
        : CURATED_CATALOG;
    const frequentlyBought = [...pool]
      .sort((a, b) => b.discountPercentage - a.discountPercentage || b.rating - a.rating)
      .slice(0, 6);

    return res.json({
      ...buildMeta(mode, notice),
      deals,
      frequentlyBought,
    });
  });

  app.get('/api/flipkart/image/:filename', (req, res) => {
    const filename = String(req.params.filename || '').trim();
    if (!/^[a-f0-9]{24}\.(jpg|jpeg|png|webp)$/i.test(filename)) {
      return res.status(400).json({ error: 'Invalid image filename.' });
    }
    const resolvedPath = path.resolve(IMAGE_CACHE_DIR, filename);
    if (!resolvedPath.startsWith(IMAGE_CACHE_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'Image not found.' });
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(resolvedPath);
  });

  app.get('/api/flipkart/outbound-deal', async (req, res) => {
    const dealId = String(req.query.dealId || '').trim().slice(0, 80);
    const deal =
      liveDealStore.get(dealId) || CURATED_DEALS.find((d) => d.id === dealId);

    if (!deal) {
      return res.status(404).json({ error: 'Deal not found for outbound redirect.' });
    }

    if (hasCredentials()) {
      try {
        await fetchFlipkartApi(
          'https://affiliate-api.flipkart.net/affiliate/1.0/deals/dotd.json'
        );
      } catch {
        // Continue to validated Flipkart offer link
      }
    }

    const destination = appendAffiliateTrackingParams(deal.flipkartUrl);
    return res.redirect(302, destination);
  });

  app.get('/api/flipkart/outbound', async (req, res) => {
    const productId = String(req.query.productId || '').trim().slice(0, 80);
    let product = productId ? findCatalogProduct(productId) : undefined;
    let fetchedFromFlipkart = false;

    // Vercel may run the product-feed and outbound routes in separate function
    // instances. Their in-memory liveProductStore Maps are not shared, so resolve
    // a missing live product directly by its Flipkart product ID before failing.
    if (!product && productId && hasCredentials()) {
      try {
        const raw = await fetchFlipkartApi<any>(
          `https://affiliate-api.flipkart.net/affiliate/1.0/product.json?id=${encodeURIComponent(productId)}`
        );
        product =
          (await normalizeFlipkartProduct(raw, 'electronics-accessories', 'Flipkart Catalog')) ||
          undefined;
        fetchedFromFlipkart = Boolean(product);
      } catch (error) {
        console.warn('[NicheHaven] Outbound product lookup failed:', {
          productId,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    if (!product) {
      return res.status(404).json({ error: 'Product not found for outbound redirect.' });
    }

    let destinationUrl = product.flipkartUrl;

    // Curated preview products have search URLs; resolve them to a live product
    // URL when Affiliate API credentials are configured.
    if (hasCredentials()) {
      try {
        if (product.source === 'flipkart-api' && !fetchedFromFlipkart) {
          const raw = await fetchFlipkartApi<any>(
            `https://affiliate-api.flipkart.net/affiliate/1.0/product.json?id=${encodeURIComponent(
              product.id
            )}`
          );
          const matchedUrl = raw?.productBaseInfoV1?.productUrl;
          if (typeof matchedUrl === 'string' && matchedUrl.startsWith('https://')) {
            destinationUrl = matchedUrl;
          }
        } else if (product.source === 'catalog') {
          const searchRes = await fetchFlipkartApi<any>(
            `https://affiliate-api.flipkart.net/affiliate/1.0/search.json?query=${encodeURIComponent(
              product.title
            )}&resultCount=1`
          );
          const matchedUrl = searchRes?.products?.[0]?.productBaseInfoV1?.productUrl;
          if (typeof matchedUrl === 'string' && matchedUrl.startsWith('https://')) {
            destinationUrl = matchedUrl;
          }
        }
      } catch {
        // Continue with the already-resolved, validated Flipkart product URL.
      }
    }

    const destination = appendAffiliateTrackingParams(destinationUrl);
    return res.redirect(302, destination);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

// Vercel imports createApp() from api/[...all].ts. Local development keeps
// the standalone Express listener so the existing npm run dev/start workflow works.
if (!process.env.VERCEL) {
  createApp()
    .then((app) => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`NicheHaven server listening on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start NicheHaven server:', err);
      process.exit(1);
    });
}
