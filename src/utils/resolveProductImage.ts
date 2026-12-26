import { REAL_PACKSHOT_BY_SKU_ID, WIKIMEDIA_SKU_IMAGE_MAP } from '../data/catalogue.ts';
import {
  isGenericProduceBrand,
  isSafeRemoteImageUrl,
  isUsableProductAssetUrl,
} from './productImageMatcher.ts';
import { getVerifiedBrandImage } from './productImages.ts';

export interface ProductImageRequest {
  id: string;
  name: string;
  brand?: string;
  category: string;
  imageUrl?: string;
}

export interface ProductImageResult {
  imageUrl: string;
  verified: boolean;
  source: string;
}

export interface OpenFoodFactsCandidate {
  product_name?: string;
  brands?: string;
  image_front_url?: string;
}

const CATALOG_VERIFIED_IMAGES: Record<string, string> = {
  ...REAL_PACKSHOT_BY_SKU_ID,
  ...WIKIMEDIA_SKU_IMAGE_MAP,
};

const imageCache = new Map<string, ProductImageResult>();

export function clearProductImageCache(productId?: string): void {
  if (productId) {
    imageCache.delete(productId);
    return;
  }
  imageCache.clear();
}

// Normalize product names before matching.
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Check whether a product image belongs to the product.
export function matchesProduct(
  product: ProductImageRequest,
  candidate: OpenFoodFactsCandidate,
): boolean {
  const productName = normalize(product.name);
  const candidateName = normalize(candidate.product_name || '');

  const productBrand = normalize(product.brand || '');
  const rawCandidateBrands = String(candidate.brands || '');

  if (!candidateName || !candidate.image_front_url) {
    return false;
  }

  if (!isSafeRemoteImageUrl(candidate.image_front_url)) {
    return false;
  }

  // Brand must match when a brand is specified.
  if (productBrand) {
    const brands = rawCandidateBrands
      .split(',')
      .map((b: string) => normalize(b))
      .filter(Boolean);

    if (!brands.includes(productBrand)) {
      return false;
    }
  }

  // Avoid matching unrelated products.
  const productWords = productName.split(' ').filter(Boolean);
  const candidateWords = candidateName.split(' ').filter(Boolean);
  const significantProductWords = productWords.filter((w) => w.length > 2);

  if (significantProductWords.length === 0) {
    return false;
  }

  const commonWords = significantProductWords.filter((word) =>
    candidateWords.includes(word),
  );

  return commonWords.length >= Math.min(2, significantProductWords.length);
}

// Search Open Food Facts (primary + search.openfoodfacts fallback).
export async function searchOpenFoodFacts(
  product: ProductImageRequest,
): Promise<ProductImageResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const queryText = `${product.brand || ''} ${product.name}`.trim();
    if (!queryText) return null;

    const query = encodeURIComponent(queryText);
    const response = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${query}&search_simple=1&action=process&json=1&page_size=20&fields=product_name,brands,image_front_url`,
      { signal: controller.signal },
    );

    if (response.ok) {
      const data = (await response.json()) as {
        products?: OpenFoodFactsCandidate[];
      };
      const products = Array.isArray(data.products) ? data.products : [];
      const matchedProduct = products.find((item) => matchesProduct(product, item));

      if (matchedProduct?.image_front_url) {
        const safeUrl = matchedProduct.image_front_url.replace(/^http:\/\//i, 'https://').trim();
        if (isSafeRemoteImageUrl(safeUrl)) {
          return {
            imageUrl: safeUrl,
            verified: true,
            source: 'Open Food Facts',
          };
        }
      }
      return null;
    }

    const searchApiRes = await fetch(
      `https://search.openfoodfacts.org/search?q=${query}&page_size=10&fields=product_name,brands,image_front_url`,
      { signal: controller.signal },
    );
    if (!searchApiRes.ok) return null;

    const searchData = (await searchApiRes.json()) as {
      hits?: Array<{
        product_name?: string;
        brands?: string | string[];
        image_front_url?: string;
      }>;
    };
    const hits = Array.isArray(searchData.hits) ? searchData.hits : [];
    const matchedHit = hits.find((item) =>
      matchesProduct(product, {
        product_name: item.product_name,
        brands: Array.isArray(item.brands)
          ? item.brands.map((b) => b.replace(/^xx:/i, '')).join(', ')
          : item.brands,
        image_front_url: item.image_front_url,
      }),
    );

    if (!matchedHit?.image_front_url) return null;

    const safeUrl = matchedHit.image_front_url.replace(/^http:\/\//i, 'https://').trim();
    if (!isSafeRemoteImageUrl(safeUrl)) return null;

    return {
      imageUrl: safeUrl,
      verified: true,
      source: 'Open Food Facts',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveProductImage(
  product: ProductImageRequest,
): Promise<ProductImageResult> {
  if (imageCache.has(product.id)) {
    return imageCache.get(product.id)!;
  }

  const catalogUrl = CATALOG_VERIFIED_IMAGES[product.id];
  if (catalogUrl && isUsableProductAssetUrl(catalogUrl)) {
    const catalogResult: ProductImageResult = {
      imageUrl: catalogUrl,
      verified: true,
      source: 'Verified Catalog',
    };
    imageCache.set(product.id, catalogResult);
    return catalogResult;
  }

  if (
    product.imageUrl &&
    /^\/src\/assets\/images\/(?:packshot|studio)_[a-z0-9_]+\.(jpg|jpeg|png|webp)$/i.test(
      product.imageUrl.trim(),
    )
  ) {
    const localResult: ProductImageResult = {
      imageUrl: product.imageUrl.trim(),
      verified: true,
      source: 'Verified Packshot',
    };
    imageCache.set(product.id, localResult);
    return localResult;
  }

  const normalizedBrand = normalize(product.brand || '');
  const normalizedName = normalize(product.name);
  const brandConsistent =
    !normalizedBrand ||
    isGenericProduceBrand(product.brand) ||
    normalizedName.includes(normalizedBrand);

  if (brandConsistent) {
    const namedUrl = getVerifiedBrandImage(product.name);
    if (namedUrl && isUsableProductAssetUrl(namedUrl)) {
      const namedResult: ProductImageResult = {
        imageUrl: namedUrl,
        verified: true,
        source: 'Verified Catalog',
      };
      imageCache.set(product.id, namedResult);
      return namedResult;
    }
  }

  const offResult = await searchOpenFoodFacts(product);
  if (offResult) {
    imageCache.set(product.id, offResult);
    return offResult;
  }

  const fallbackResult: ProductImageResult = {
    imageUrl: '',
    verified: false,
    source: 'No verified image found',
  };
  imageCache.set(product.id, fallbackResult);
  return fallbackResult;
}
