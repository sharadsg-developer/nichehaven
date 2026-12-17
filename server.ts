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
  if (process.env.VERCEL) {
    return parsed.toString();
  }

  try {
    fs.mkdirSync(IMAGE_CACHE_DIR, { recursive: true });
    const hash = crypto.createHash('sha256').update(parsed.toString()).digest('hex').slice(0, 24);
    const extMatch = parsed.pathname.match(/\.(jpg|jpeg|png|webp)$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
    const filename = `${hash}.${ext}`;
    const targetPath = path.resolve(IMAGE_CACHE_DIR, filename);

    if (!targetPath.startsWith(IMAGE_CACHE_DIR + path.sep)) {
      return parsed.toString();
    }

    if (fs.existsSync(targetPath)) {
      return `/api/flipkart/image/${filename}`;
    }

    const res = await fetch(parsed.toString(), {
      method: 'GET',
      headers: { 'User-Agent': 'NicheHaven-MediaFetcher/1.0' },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) return parsed.toString();
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return parsed.toString();

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 8 * 1024 * 1024) {
      return parsed.toString();
    }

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