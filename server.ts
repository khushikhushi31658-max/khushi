import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { INITIAL_PRODUCTS } from './src/data/catalogue.ts';
import { buildLocalRecipeFallback } from './src/data/recipes.ts';
import { matchIngredientsToCatalogue } from './src/utils/recipeMatcher.ts';
import { calculateCartTotals, validateCheckoutForm } from './src/utils/cartLogic.ts';
import { parseRobustJson } from './src/utils/jsonExtract.ts';
import {
  buildImageCacheKey,
  isGenericProduceBrand,
  isSafeRemoteImageUrl,
  MINIMUM_MATCH_SCORE,
  scoreImageCandidate,
  type ImageSearchCandidate,
  type ImageSourceKind,
  type ProductImageDescriptor,
} from './src/utils/productImageMatcher.ts';
import { matchesProduct } from './src/utils/resolveProductImage.ts';
import type {
  AllergenOption,
  CartItem,
  DietaryOption,
  DishGenerationResult,
  Product,
  RawRecipeIngredient,
} from './src/types.ts';

function getCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${flag}=`;
  const matched = process.argv.find((arg) => arg.startsWith(prefix));
  return matched ? matched.slice(prefix.length) : undefined;
}

const cliPort = Number(getCliArg('--port'));
const envPort = Number(process.env.PORT);
const nginxPort = Number(process.env.NGINX_PORT);
const defaultPort = Number(process.env.DEFAULT_APP_PORT || 3000);
const PORT =
  Number.isFinite(cliPort) && cliPort > 0 && (!nginxPort || cliPort !== nginxPort)
    ? cliPort
    : Number.isFinite(envPort) && envPort > 0 && (!nginxPort || envPort !== nginxPort)
      ? envPort
      : defaultPort;
const HOST = getCliArg('--host') || '0.0.0.0';
const isDev = process.env.NODE_ENV === 'development';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeCatalogue(input: unknown): Product[] {
  if (!Array.isArray(input) || input.length === 0) {
    return INITIAL_PRODUCTS;
  }
  const safe: Product[] = [];
  for (const item of input.slice(0, 200)) {
    if (
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.price === 'number'
    ) {
      safe.push({
        id: item.id,
        name: item.name,
        brand: typeof item.brand === 'string' ? item.brand : 'Dish2Cart',
        category: typeof item.category === 'string' ? item.category : 'Cooking essentials',
        price: item.price,
        mrp: typeof item.mrp === 'number' ? item.mrp : item.price,
        unit: typeof item.unit === 'string' ? item.unit : '1 unit',
        inStock: Boolean(item.inStock),
        stockCount: typeof item.stockCount === 'number' ? item.stockCount : 0,
        image: typeof item.image === 'string' ? item.image : '',
        description: typeof item.description === 'string' ? item.description : '',
        tags: Array.isArray(item.tags) ? item.tags.filter((t: unknown) => typeof t === 'string') : [],
        dietary: Array.isArray(item.dietary) ? item.dietary.filter((t: unknown) => typeof t === 'string') : [],
        allergens: Array.isArray(item.allergens) ? item.allergens.filter((t: unknown) => typeof t === 'string') : [],
        highlights: Array.isArray(item.highlights)
          ? item.highlights.filter((t: unknown) => typeof t === 'string').slice(0, 6)
          : undefined,
        substituteIds: Array.isArray(item.substituteIds)
          ? item.substituteIds.filter((t: unknown) => typeof t === 'string')
          : [],
      });
    }
  }
  return safe.length > 0 ? safe : INITIAL_PRODUCTS;
}

const VALID_DIETARY: DietaryOption[] = ['vegetarian', 'vegan', 'jain', 'gluten-free', 'dairy-free', 'halal'];
const VALID_ALLERGENS: AllergenOption[] = ['dairy', 'nuts', 'gluten', 'soy'];

async function callWithTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface ResolvedImageResponse {
  ok: boolean;
  productId?: string;
  imageUrl: string | null;
  source: ImageSourceKind;
  confidence: number;
  reason: string;
}

const IMAGE_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const serverImageCache = new Map<
  string,
  { result: ResolvedImageResponse; cachedAt: number }
>();
const inFlightImageLookups = new Map<string, Promise<ResolvedImageResponse>>();

async function fetchJsonSafe<T>(
  url: string,
  timeoutMs = 4500,
  headers: Record<string, string> = {},
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Dish2Cart/1.0 (+https://dish2cart.local)',
        Accept: 'application/json',
        ...headers,
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function verifyRemoteImageAccessible(rawUrl: string): Promise<boolean> {
  if (!isSafeRemoteImageUrl(rawUrl)) return false;

  const tryMethod = async (method: 'HEAD' | 'GET'): Promise<boolean> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(rawUrl, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Dish2Cart/1.0 (+https://dish2cart.local)',
          ...(method === 'GET' ? { Range: 'bytes=0-1023' } : {}),
        },
      });
      if (!res.ok) return false;
      if (res.url && !isSafeRemoteImageUrl(res.url)) return false;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      return !contentType || contentType.startsWith('image/');
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  };

  if (await tryMethod('HEAD')) return true;
  return tryMethod('GET');
}

async function queryOpenFoodFactsCandidates(
  descriptor: ProductImageDescriptor,
): Promise<ImageSearchCandidate[]> {
  const brand = (descriptor.brand ?? '').trim();
  const cleanName = descriptor.name.replace(/\(.*?\)/g, '').trim();
  const primaryQuery = descriptor.searchQuery?.trim()
    ? descriptor.searchQuery.trim()
    : brand && !isGenericProduceBrand(brand) && !cleanName.toLowerCase().startsWith(brand.toLowerCase())
      ? `${brand} ${cleanName}`
      : cleanName;

  const simplifiedTokens = cleanName
    .replace(/\b(full\s+cream|organic|fresh|classic|premium|pure|natural|toned|double\s+toned|cream\s+beauty|bathing\s+bar)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const compactTail =
    simplifiedTokens.length > 2
      ? `${simplifiedTokens[0]} ${simplifiedTokens[simplifiedTokens.length - 1]}`
      : simplifiedTokens.join(' ');
  const fallbackQuery =
    brand && !isGenericProduceBrand(brand) && !compactTail.toLowerCase().startsWith(brand.toLowerCase())
      ? `${brand} ${compactTail}`.trim()
      : compactTail;

  const queriesToTry = Array.from(
    new Set([primaryQuery, fallbackQuery].map((q) => q.trim()).filter((q) => q.length >= 2)),
  );

  const hits: ImageSearchCandidate[] = [];
  const seenUrls = new Set<string>();

  for (const query of queriesToTry) {
    const searchUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
      query,
    )}&page_size=8&fields=code,product_name,brands,quantity,image_front_url,image_url`;

    const data = await fetchJsonSafe<{
      hits?: Array<{
        product_name?: string;
        brands?: string | string[];
        quantity?: string;
        image_front_url?: string;
        image_url?: string;
      }>;
    }>(searchUrl, 4500);

    for (const item of data?.hits ?? []) {
      const url = item.image_front_url || item.image_url;
      if (!url || !isSafeRemoteImageUrl(url)) continue;
      const safeUrl = url.replace(/^http:\/\//i, 'https://');
      if (seenUrls.has(safeUrl)) continue;

      const rawBrands = Array.isArray(item.brands)
        ? item.brands.join(', ')
        : typeof item.brands === 'string'
          ? item.brands
          : '';
      const cleanBrand = rawBrands.replace(/(^|,\s*)xx:/gi, '$1').trim();
      const candidateTitle = typeof item.product_name === 'string' ? item.product_name : '';

      const strictMatch = matchesProduct(
        {
          id: descriptor.id || descriptor.name,
          name: descriptor.name,
          brand: isGenericProduceBrand(brand) ? undefined : brand,
          category: descriptor.category ?? '',
        },
        {
          product_name: candidateTitle,
          brands: cleanBrand,
          image_front_url: safeUrl,
        },
      );
      if (brand && !isGenericProduceBrand(brand) && !strictMatch) {
        const scoredQuick = scoreImageCandidate(
          {
            url: safeUrl,
            title: candidateTitle,
            brand: cleanBrand,
            quantity: typeof item.quantity === 'string' ? item.quantity : '',
            source: 'openfoodfacts',
            isFrontPack: Boolean(item.image_front_url),
          },
          descriptor,
        );
        if (scoredQuick.rejected) continue;
      }

      seenUrls.add(safeUrl);
      hits.push({
        url: safeUrl,
        title: candidateTitle,
        brand: cleanBrand,
        quantity: typeof item.quantity === 'string' ? item.quantity : '',
        source: 'openfoodfacts',
        isFrontPack: Boolean(item.image_front_url),
      });
    }

    if (hits.length === 0) {
      const cgiUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
        query,
      )}&search_simple=1&action=process&json=1&page_size=20&fields=product_name,brands,quantity,image_front_url,image_url`;
      const cgiData = await fetchJsonSafe<{
        products?: Array<{
          product_name?: string;
          brands?: string | string[];
          quantity?: string;
          image_front_url?: string;
          image_url?: string;
        }>;
      }>(cgiUrl, 5000);

      for (const item of cgiData?.products ?? []) {
        const url = item.image_front_url || item.image_url;
        if (!url || !isSafeRemoteImageUrl(url)) continue;
        const safeUrl = url.replace(/^http:\/\//i, 'https://');
        if (seenUrls.has(safeUrl)) continue;

        const rawBrands = Array.isArray(item.brands)
          ? item.brands.join(', ')
          : typeof item.brands === 'string'
            ? item.brands
            : '';
        const cleanBrand = rawBrands.replace(/(^|,\s*)xx:/gi, '$1').trim();
        const candidateTitle = typeof item.product_name === 'string' ? item.product_name : '';

        if (
          !matchesProduct(
            {
              id: descriptor.id || descriptor.name,
              name: descriptor.name,
              brand: isGenericProduceBrand(brand) ? undefined : brand,
              category: descriptor.category ?? '',
            },
            {
              product_name: candidateTitle,
              brands: cleanBrand,
              image_front_url: safeUrl,
            },
          )
        ) {
          continue;
        }

        seenUrls.add(safeUrl);
        hits.push({
          url: safeUrl,
          title: candidateTitle,
          brand: cleanBrand,
          quantity: typeof item.quantity === 'string' ? item.quantity : '',
          source: 'openfoodfacts',
          isFrontPack: Boolean(item.image_front_url),
        });
      }
    }

    if (hits.length >= 3) break;
  }

  return hits;
}

async function querySerpApiCandidates(
  descriptor: ProductImageDescriptor,
): Promise<ImageSearchCandidate[]> {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_SERPAPI_API_KEY') return [];

  const brand = (descriptor.brand ?? '').trim();
  const cleanName = descriptor.name.replace(/\(.*?\)/g, '').trim();
  const baseQuery =
    brand && !isGenericProduceBrand(brand) && !cleanName.toLowerCase().startsWith(brand.toLowerCase())
      ? `${brand} ${cleanName}`
      : cleanName;
  const fullQuery = `${baseQuery} ${descriptor.unit ?? ''} product packaging`.trim();

  const url = `https://serpapi.com/search.json?engine=google_images&q=${encodeURIComponent(
    fullQuery,
  )}&safe=active&num=8&api_key=${encodeURIComponent(apiKey)}`;

  const data = await fetchJsonSafe<{
    images_results?: Array<{
      original?: string;
      thumbnail?: string;
      title?: string;
      source?: string;
      original_width?: number;
      original_height?: number;
    }>;
  }>(url, 5000);

  const candidates: ImageSearchCandidate[] = [];
  for (const img of data?.images_results ?? []) {
    const candUrl = img.original || img.thumbnail;
    if (!candUrl || !isSafeRemoteImageUrl(candUrl)) continue;
    candidates.push({
      url: candUrl,
      title: img.title || '',
      source: 'serpapi',
      isFrontPack: true,
      width: typeof img.original_width === 'number' ? img.original_width : undefined,
      height: typeof img.original_height === 'number' ? img.original_height : undefined,
      sourceDomain: img.source || '',
    });
  }
  return candidates;
}

async function queryWikimediaCandidates(
  descriptor: ProductImageDescriptor,
): Promise<ImageSearchCandidate[]> {
  const cat = (descriptor.category ?? '').trim().toLowerCase();
  const brand = (descriptor.brand ?? '').trim();
  const cleanName = descriptor.name
    .replace(/\(.*?\)/g, '')
    .replace(/\b(organic|fresh|natural|premium|farm)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const suffix =
    cat.includes('veg')
      ? ' vegetable'
      : cat.includes('fruit')
        ? ' fruit'
        : cat.includes('spice') || cat.includes('masala')
          ? ' spice'
          : cat.includes('bakery') || cat.includes('bread')
            ? ' bread bakery'
            : cat.includes('personal') || cat.includes('beauty') || cat.includes('skin')
              ? ' packaging bottle'
              : cat.includes('clean') || cat.includes('house')
                ? ' bottle product'
                : '';
  const queryPrefix =
    brand && !isGenericProduceBrand(brand) && !cleanName.toLowerCase().includes(brand.toLowerCase())
      ? `${brand} ${cleanName}`
      : cleanName;
  const query = `${queryPrefix}${suffix} filetype:bitmap`.trim();

  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query,
  )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=500&format=json&origin=*`;

  const data = await fetchJsonSafe<{
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            thumburl?: string;
            url?: string;
            mime?: string;
            width?: number;
            height?: number;
          }>;
        }
      >;
    };
  }>(url, 4500);

  const candidates: ImageSearchCandidate[] = [];
  for (const page of Object.values(data?.query?.pages ?? {})) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const candUrl = (info.thumburl || info.url || '').split('?')[0];
    if (!candUrl || !isSafeRemoteImageUrl(candUrl)) continue;
    candidates.push({
      url: candUrl,
      title: page.title || '',
      source: 'wikimedia',
      mime: info.mime || '',
      width: info.width,
      height: info.height,
    });
  }
  return candidates;
}

async function resolveProductImageServer(
  descriptor: ProductImageDescriptor,
  bypassCache = false,
): Promise<ResolvedImageResponse> {
  const cacheKey = buildImageCacheKey(descriptor);
  if (!bypassCache) {
    const cached = serverImageCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < IMAGE_CACHE_TTL_MS) {
      return cached.result;
    }
  }

  const inflight = inFlightImageLookups.get(cacheKey);
  if (inflight && !bypassCache) return inflight;

  const task = (async (): Promise<ResolvedImageResponse> => {
    const catLower = (descriptor.category ?? '').toLowerCase();
    const isFreshUnbranded =
      isGenericProduceBrand(descriptor.brand) &&
      (catLower === 'vegetables' ||
        catLower === 'fruits' ||
        catLower === 'spices' ||
        catLower === 'meat and poultry');

    const isNonFoodCategory = /\b(personal care|household|cleaning|hygiene|beauty|home|baby care|pet)\b/.test(
      catLower,
    );

    const candidatePool: ImageSearchCandidate[] = [];

    if (!isFreshUnbranded) {
      if (isNonFoodCategory && process.env.SERPAPI_API_KEY?.trim()) {
        candidatePool.push(...(await querySerpApiCandidates(descriptor)));
      }
      candidatePool.push(...(await queryOpenFoodFactsCandidates(descriptor)));
    }

    let passing = candidatePool
      .map((c) => scoreImageCandidate(c, descriptor))
      .filter((s) => !s.rejected && s.score >= MINIMUM_MATCH_SCORE)
      .sort((a, b) => b.score - a.score);

    // Fallback to SerpApi for any packaged/general SKU missing in Open Food Facts
    if (passing.length === 0 && process.env.SERPAPI_API_KEY?.trim()) {
      const serpCands = await querySerpApiCandidates(descriptor);
      candidatePool.push(...serpCands);
      passing = candidatePool
        .map((c) => scoreImageCandidate(c, descriptor))
        .filter((s) => !s.rejected && s.score >= MINIMUM_MATCH_SCORE)
        .sort((a, b) => b.score - a.score);
    }

    // Query Wikimedia Commons for fresh produce/spices/meat or general public photography fallback
    if (passing.length === 0 || isFreshUnbranded) {
      const wikiCands = await queryWikimediaCandidates(descriptor);
      candidatePool.push(...wikiCands);
      passing = candidatePool
        .map((c) => scoreImageCandidate(c, descriptor))
        .filter((s) => !s.rejected && s.score >= MINIMUM_MATCH_SCORE)
        .sort((a, b) => b.score - a.score);
    }

    for (const scored of passing.slice(0, 3)) {
      const accessible = await verifyRemoteImageAccessible(scored.candidate.url);
      if (accessible) {
        const result: ResolvedImageResponse = {
          ok: true,
          productId: descriptor.id,
          imageUrl: scored.candidate.url,
          source: scored.candidate.source,
          confidence: Math.min(100, scored.score),
          reason: scored.reasons.join('; '),
        };
        serverImageCache.set(cacheKey, { result, cachedAt: Date.now() });
        return result;
      }
    }

    const placeholderResult: ResolvedImageResponse = {
      ok: true,
      productId: descriptor.id,
      imageUrl: null,
      source: 'placeholder',
      confidence: 0,
      reason: 'No verified exact product image matched confidence threshold',
    };
    serverImageCache.set(cacheKey, { result: placeholderResult, cachedAt: Date.now() });
    return placeholderResult;
  })().finally(() => {
    inFlightImageLookups.delete(cacheKey);
  });

  inFlightImageLookups.set(cacheKey, task);
  return task;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(getGeminiClient()),
      serpApiConfigured: Boolean(process.env.SERPAPI_API_KEY?.trim()),
    });
  });

  app.get('/api/product-image/resolve', async (req, res) => {
    const name = typeof req.query.name === 'string' ? req.query.name.trim().slice(0, 140) : '';
    if (name.length < 2) {
      return res.status(400).json({ error: 'Product name must be at least 2 characters.' });
    }
    const result = await resolveProductImageServer(
      {
        id: typeof req.query.id === 'string' ? req.query.id.trim().slice(0, 128) : undefined,
        name,
        brand: typeof req.query.brand === 'string' ? req.query.brand.trim().slice(0, 80) : '',
        category: typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 60) : '',
        unit: typeof req.query.unit === 'string' ? req.query.unit.trim().slice(0, 40) : '',
        searchQuery:
          typeof req.query.searchQuery === 'string'
            ? req.query.searchQuery.trim().slice(0, 160)
            : undefined,
      },
      req.query.refresh === '1',
    );
    return res.json(result);
  });

  app.post('/api/product-image/resolve', async (req, res) => {
    try {
      const body = req.body ?? {};
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 140) : '';
      if (name.length < 2) {
        return res.status(400).json({ error: 'Product name must be at least 2 characters.' });
      }
      const result = await resolveProductImageServer(
        {
          id: typeof body.id === 'string' ? body.id.trim().slice(0, 128) : undefined,
          name,
          brand: typeof body.brand === 'string' ? body.brand.trim().slice(0, 80) : '',
          category: typeof body.category === 'string' ? body.category.trim().slice(0, 60) : '',
          unit: typeof body.unit === 'string' ? body.unit.trim().slice(0, 40) : '',
          searchQuery:
            typeof body.searchQuery === 'string' ? body.searchQuery.trim().slice(0, 160) : undefined,
        },
        Boolean(body.refresh),
      );
      return res.json(result);
    } catch (error) {
      return res.status(500).json({
        ok: false,
        imageUrl: null,
        source: 'placeholder',
        confidence: 0,
        reason: error instanceof Error ? error.message : 'Image resolution failed',
      });
    }
  });

  app.post('/api/ai/dish-to-cart', async (req, res) => {
    try {
      const body = req.body ?? {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const forceFallback = Boolean(body.useLocalFallback);

      if (prompt.length < 2 || prompt.length > 300) {
        return res.status(400).json({
          error: 'Please enter a dish or ingredient request between 2 and 300 characters.',
        });
      }

      const dietaryFilters: DietaryOption[] = Array.isArray(body.dietaryFilters)
        ? body.dietaryFilters.filter((d: unknown): d is DietaryOption =>
            typeof d === 'string' && VALID_DIETARY.includes(d as DietaryOption),
          )
        : [];

      const allergenExclusions: AllergenOption[] = Array.isArray(body.allergenExclusions)
        ? body.allergenExclusions.filter((a: unknown): a is AllergenOption =>
            typeof a === 'string' && VALID_ALLERGENS.includes(a as AllergenOption),
          )
        : [];

      const catalogue = sanitizeCatalogue(body.catalogue);
      const aiClient = forceFallback ? null : getGeminiClient();

      if (!aiClient) {
        const local = buildLocalRecipeFallback(prompt, catalogue);
        const matched = matchIngredientsToCatalogue(
          local.rawIngredients,
          catalogue,
          dietaryFilters,
          allergenExclusions,
        );
        const result: DishGenerationResult = {
          dishName: local.dishName,
          servings: local.servings,
          languageDetected: local.languageDetected,
          source: 'local-fallback',
          prepNote: local.prepNote,
          ingredients: matched,
        };
        return res.json(result);
      }

      const catalogueDigest = catalogue
        .map((p) => `${p.name} [tags: ${p.tags.slice(0, 4).join(', ')}] (${p.unit})`)
        .join('\n');

      const systemInstruction = `You are Dish2Cart's Indian quick-commerce culinary & grocery planner.
Understand BOTH any custom recipe/dish in the world AND single or multiple ingredient queries in English and Hinglish (e.g., "Chole bhature for 4", "4 logon ke liye chicken biryani banana hai", "peanut butter banana toast", "paneer butter masala for 3 people", "tomato", "brown eggs").
- If the user asks for a dish: extract the normalized dishName, serving size (default 2), languageDetected ("English" or "Hinglish"), a 1-sentence prepNote, and all required grocery ingredients scaled for servings.
- If the user types one or more ingredients: set dishName to a clear summary like "Ingredient Match: <item>", keep servings at 2 (or requested count), include matching catalogue variants as essential: true, and optional pairings as essential: false.
- For common kitchen staples (cooking oil, ghee, butter, turmeric, jeera, oregano), include pantryFlag: "Bought 4 days ago — Already in pantry?" on up to 2 staples.
- If an ingredient is generic cooking oil or generic chilli, set ambiguousCategory to "cooking_oil" or "chilli".
For each ingredient, include 2-4 concise searchKeywords matching the catalogue items below.
Respect these user dietary preferences if specified: ${dietaryFilters.join(', ') || 'none'}.
Avoid allergens if specified: ${allergenExclusions.join(', ') || 'none'}.
Available catalogue items for reference:
${catalogueDigest}`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          dishName: { type: Type.STRING },
          servings: { type: Type.INTEGER },
          languageDetected: { type: Type.STRING },
          prepNote: { type: Type.STRING },
          ingredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                ingredientName: { type: Type.STRING },
                requiredQuantity: { type: Type.STRING },
                packsNeeded: { type: Type.INTEGER },
                searchKeywords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                essential: { type: Type.BOOLEAN },
                pantryFlag: { type: Type.STRING },
                ambiguousCategory: { type: Type.STRING },
              },
              required: [
                'ingredientName',
                'requiredQuantity',
                'packsNeeded',
                'searchKeywords',
                'essential',
              ],
            },
          },
        },
        required: ['dishName', 'servings', 'languageDetected', 'prepNote', 'ingredients'],
      };

      let response;
      try {
        response = await callWithTimeout(
          aiClient.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
          2800,
          'gemini-2.5-flash',
        );
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : '';
        const isAuthFailure =
          msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || msg.includes('403');
        if (isAuthFailure) {
          throw primaryErr;
        }
        // Fallback cleanly to gemini-4-hydrogen if gemini-2.5-flash timed out or was unavailable
        response = await callWithTimeout(
          aiClient.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
          2500,
          'gemini-4-hydrogen',
        );
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Gemini returned an empty recipe response.');
      }

      const parsed = parseRobustJson<{
        dishName?: string;
        servings?: number;
        languageDetected?: string;
        prepNote?: string;
        ingredients?: RawRecipeIngredient[];
      }>(rawText);

      const rawIngredients: RawRecipeIngredient[] = Array.isArray(parsed.ingredients)
        ? parsed.ingredients.slice(0, 24).map((ing) => ({
            ingredientName: String(ing.ingredientName || 'Grocery item').slice(0, 80),
            requiredQuantity: String(ing.requiredQuantity || '1 pack').slice(0, 40),
            packsNeeded: Math.max(1, Math.min(12, Math.round(Number(ing.packsNeeded) || 1))),
            searchKeywords: Array.isArray(ing.searchKeywords)
              ? ing.searchKeywords.map((k) => String(k).slice(0, 40)).slice(0, 6)
              : [String(ing.ingredientName || '')],
            essential: Boolean(ing.essential),
            ...(typeof ing.pantryFlag === 'string' && ing.pantryFlag.trim()
              ? { pantryFlag: ing.pantryFlag.trim().slice(0, 80) }
              : {}),
            ...(ing.ambiguousCategory === 'cooking_oil' || ing.ambiguousCategory === 'chilli'
              ? { ambiguousCategory: ing.ambiguousCategory }
              : {}),
          }))
        : [];

      const matched = matchIngredientsToCatalogue(
        rawIngredients,
        catalogue,
        dietaryFilters,
        allergenExclusions,
      );

      const result: DishGenerationResult = {
        dishName: String(parsed.dishName || prompt).slice(0, 100),
        servings: Math.max(1, Math.min(20, Math.round(Number(parsed.servings) || 2))),
        languageDetected: parsed.languageDetected === 'Hinglish' ? 'Hinglish' : 'English',
        source: 'gemini',
        prepNote: String(parsed.prepNote || 'Prep fresh ingredients before cooking.').slice(0, 240),
        ingredients: matched,
      };

      return res.json(result);
    } catch {
      const safePrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const safeCatalogue = sanitizeCatalogue(req.body?.catalogue);
      const safeDiet: DietaryOption[] = Array.isArray(req.body?.dietaryFilters)
        ? req.body.dietaryFilters.filter((d: unknown): d is DietaryOption =>
            typeof d === 'string' && VALID_DIETARY.includes(d as DietaryOption),
          )
        : [];
      const safeAllergens: AllergenOption[] = Array.isArray(req.body?.allergenExclusions)
        ? req.body.allergenExclusions.filter((a: unknown): a is AllergenOption =>
            typeof a === 'string' && VALID_ALLERGENS.includes(a as AllergenOption),
          )
        : [];
      const local = buildLocalRecipeFallback(safePrompt, safeCatalogue);
      const matched = matchIngredientsToCatalogue(
        local.rawIngredients,
        safeCatalogue,
        safeDiet,
        safeAllergens,
      );
      const result: DishGenerationResult = {
        dishName: local.dishName,
        servings: local.servings,
        languageDetected: local.languageDetected,
        source: 'local-fallback',
        prepNote: local.prepNote,
        ingredients: matched,
      };
      return res.json(result);
    }
  });

  app.post('/api/orders/validate', (req, res) => {
    try {
      const body = req.body ?? {};
      const formValidation = validateCheckoutForm({
        customerName: String(body.customerName || ''),
        customerPhone: String(body.customerPhone || ''),
        deliveryAddress: String(body.deliveryAddress || ''),
        pincode: String(body.pincode || ''),
      });

      if (!formValidation.valid) {
        return res.status(400).json({
          error: 'Please check your delivery details.',
          fieldErrors: formValidation.errors,
        });
      }

      const catalogue = sanitizeCatalogue(body.catalogue);
      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0 || rawItems.length > 50) {
        return res.status(400).json({
          error: 'Your shopping cart must contain between 1 and 50 line items.',
        });
      }

      const cartItems: CartItem[] = [];
      const orderItems = [];
      const stockErrors: string[] = [];

      for (const entry of rawItems) {
        const productId = typeof entry?.productId === 'string' ? entry.productId : '';
        const quantity = Math.round(Number(entry?.quantity) || 0);
        const product = catalogue.find((p) => p.id === productId);

        if (!product || quantity < 1 || quantity > 99) {
          stockErrors.push(`Invalid cart item: ${productId || 'unknown'}`);
          continue;
        }

        if (!product.inStock || product.stockCount < quantity) {
          stockErrors.push(`${product.name} is out of stock or has insufficient inventory.`);
          continue;
        }

        cartItems.push({
          productId: product.id,
          quantity,
          addedFromDish: typeof entry.addedFromDish === 'string' ? entry.addedFromDish : undefined,
          substitutedFor: typeof entry.substitutedFor === 'string' ? entry.substitutedFor : undefined,
        });

        orderItems.push({
          productId: product.id,
          name: product.name,
          brand: product.brand,
          unit: product.unit,
          price: product.price,
          quantity,
          image: product.imageUrl || product.image,
          ...(typeof entry.substitutedFor === 'string' && entry.substitutedFor
            ? { substitutedFor: entry.substitutedFor.slice(0, 120) }
            : {}),
        });
      }

      if (stockErrors.length > 0) {
        return res.status(409).json({
          error: stockErrors[0],
          stockErrors,
        });
      }

      const couponCode = typeof body.couponCode === 'string' ? body.couponCode : null;
      const totals = calculateCartTotals(cartItems, catalogue, couponCode);
      const orderId = `D2C_${Date.now().toString(36).toUpperCase()}_${Math.random()
        .toString(36)
        .slice(2, 6)
        .toUpperCase()}`;

      return res.json({
        valid: true,
        orderId,
        items: orderItems,
        subtotal: totals.subtotal,
        deliveryFee: totals.deliveryFee,
        discount: totals.savings,
        couponCode: totals.couponCode,
        couponDiscount: totals.couponDiscount,
        total: totals.total,
        isDemoOrder: true,
      });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'Order validation failed',
      });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const message = err instanceof Error ? err.message : 'Unexpected server error';
      return res.status(400).json({ error: message, fallbackAvailable: true });
    }
    return next(err);
  });

  if (isDev) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vitePromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          ...(disableHmr ? { hmr: false, ws: false } : { hmr: { server: httpServer } }),
        },
        appType: 'spa',
      }),
    );
    vitePromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.on('error', (err) => {
    console.error(`Dish2Cart server failed to listen on ${HOST}:${PORT}:`, err);
    process.exit(1);
  });
  httpServer.listen(PORT, HOST, () => {
    console.log(`Dish2Cart server listening on http://${HOST}:${PORT} (${isDev ? 'dev' : 'prod'})`);
  });
}

startServer();
