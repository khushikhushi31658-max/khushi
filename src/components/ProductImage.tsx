import React, { useEffect, useState } from 'react';
import {
  Apple,
  Carrot,
  Coffee,
  Cookie,
  Droplets,
  Drumstick,
  Flame,
  Home,
  Milk,
  Package,
  Sparkles,
  Wheat,
} from 'lucide-react';
import { REAL_PACKSHOT_BY_SKU_ID, WIKIMEDIA_SKU_IMAGE_MAP } from '../data/catalogue.ts';
import { getVerifiedBrandImage } from '../utils/productImages.ts';
import {
  buildImageCacheKey,
  isGenericProduceBrand,
  isUsableProductAssetUrl,
  normalizeText,
  type ImageSourceKind,
} from '../utils/productImageMatcher.ts';
import {
  clearProductImageCache,
  resolveProductImage,
  type ProductImageRequest,
  type ProductImageResult,
} from '../utils/productImageResolver.ts';

export { resolveProductImage, type ProductImageRequest, type ProductImageResult };

export interface ProductImageProduct {
  id: string;
  brand?: string;
  name: string;
  unit?: string;
  category: string;
  imageUrl?: string;
  image?: string;
  searchQuery?: string;
}

export interface ProductImageProps {
  product: ProductImageProduct;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  onImageResolved?: (productId: string, imageUrl: string, source: ImageSourceKind) => void;
}

const IMAGE_CACHE_PREFIX = 'dish2cart_img_cache_v5:';
const CUSTOM_OVERRIDE_PREFIX = 'dish2cart_custom_img_v1:';
const LEGACY_CACHE_PREFIXES = [
  'dish2cart_img_cache_v1:',
  'dish2cart_img_cache_v2:',
  'dish2cart_img_cache_v3:',
  'dish2cart_img_cache_v4:',
];

const DELETED_LEGACY_PACKSHOTS = [
  'packshot_paneer_cubes_1796040474086',
  'packshot_basmati_rice_1796040475090',
  'packshot_desi_ghee_1796040476110',
  'packshot_farmley_makhana_1796041341998',
  'packshot_id_batter_1796041342363',
  'packshot_tata_dal_1796041343044',
  'packshot_tata_tea_1796041349724',
  'packshot_curd_tub_1796124678442',
  'packshot_cheese_bread_duo_1796124679379',
  'packshot_baby_spinach_1796288519806',
  '890/404/392/6124',
  '890/404/390/1015',
  '890/120/704/0795',
  'Seeds_of_Cumin.jpg',
  'Spices_in_an_Indian_kitchen.JPG',
  'Boondi_raita.JPG',
  '890/602/058/0770',
  '409/920/043/3219',
  'Bowl_of_Cashews_and_Almonds',
  'Textured-Soy-Protein',
  '890/605/963/5069',
];

const memoryResolvedCache = new Map<string, string>();
const inFlightRequests = new Map<string, Promise<{ imageUrl: string | null; source: ImageSourceKind }>>();

if (typeof window !== 'undefined' && window.localStorage) {
  try {
    const legacyKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && LEGACY_CACHE_PREFIXES.some((prefix) => k.startsWith(prefix))) {
        legacyKeys.push(k);
      }
    }
    legacyKeys.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // ignore storage access errors
  }
}

/** Centralized SKU-to-image lookup merging verified studio packshots, OFF CDN packshots & Wikimedia produce/spice photos. */
export const PRODUCT_IMAGE_MAP: Record<string, string> = {
  ...REAL_PACKSHOT_BY_SKU_ID,
  ...WIKIMEDIA_SKU_IMAGE_MAP,
};

function isGenericCategoryBanner(url?: string): boolean {
  if (!url) return false;
  return /\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(url.trim());
}

export function isDeletedLegacyPackshot(url?: string): boolean {
  if (!url) return false;
  return DELETED_LEGACY_PACKSHOTS.some((name) => url.includes(name));
}

function isUsableDirectProductUrl(url?: string): url is string {
  if (!isUsableProductAssetUrl(url)) return false;
  if (isGenericCategoryBanner(url)) return false;
  if (isDeletedLegacyPackshot(url)) return false;
  return true;
}

export function getProductImageUrl(productId: string): string | undefined {
  return PRODUCT_IMAGE_MAP[productId];
}

export function getProductSearchQuery(
  product: Pick<ProductImageProduct, 'brand' | 'name' | 'searchQuery'>,
): string {
  if (product.searchQuery?.trim()) return product.searchQuery.trim();
  const brand = (product.brand || '').trim();
  const name = product.name.trim();
  if (!brand) return name;
  return name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`;
}

export function isFreshProduceOrUnbrandedSpice(
  product: Pick<ProductImageProduct, 'brand' | 'category'>,
): boolean {
  const cat = product.category.trim().toLowerCase();
  const brand = (product.brand || '').trim().toLowerCase();
  if (cat === 'vegetables' || cat === 'fruits') return true;
  if (
    cat === 'spices' &&
    ['baby saffron', 'organic', 'farmfresh', 'greenbasket', 'southharvest'].includes(brand)
  ) {
    return true;
  }
  return ['farmfresh', 'greenbasket', 'organicroots', 'southharvest', 'orchardpick', 'dish2cart'].includes(
    brand,
  );
}

export function buildOpenFoodFactsSearchUrl(query: string): string {
  return `https://search.openfoodfacts.org/search?q=${encodeURIComponent(
    query,
  )}&page_size=8&fields=code,product_name,brands,quantity,image_front_url,image_url`;
}

export function buildWikimediaSearchUrl(query: string): string {
  return `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    `${query} filetype:bitmap`,
  )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=500&format=json&origin=*`;
}

export function getSavedCustomProductImageUrl(productId: string): string | undefined {
  if (!productId || typeof window === 'undefined' || !window.localStorage) return undefined;
  try {
    const val = window.localStorage.getItem(`${CUSTOM_OVERRIDE_PREFIX}${productId}`);
    if (val && isUsableDirectProductUrl(val)) return val.trim();
  } catch {
    // ignore storage errors
  }
  return undefined;
}

export function setSavedCustomProductImageUrl(productId: string, url: string | null): void {
  if (!productId || typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (url && isUsableDirectProductUrl(url)) {
      window.localStorage.setItem(`${CUSTOM_OVERRIDE_PREFIX}${productId}`, url.trim());
    } else {
      window.localStorage.removeItem(`${CUSTOM_OVERRIDE_PREFIX}${productId}`);
    }
  } catch {
    // ignore quota errors
  }
}

export function getCachedProductImageUrl(
  productId: string,
  descriptor?: Pick<ProductImageProduct, 'brand' | 'name' | 'unit'>,
): string | undefined {
  const keys = [productId];
  if (descriptor) {
    keys.push(buildImageCacheKey({ id: productId, ...descriptor }));
  }

  for (const k of keys) {
    const mem = memoryResolvedCache.get(k);
    if (mem && isUsableDirectProductUrl(mem)) return mem;
  }

  if (typeof window === 'undefined' || !window.localStorage) return undefined;
  try {
    for (const k of keys) {
      const val = window.localStorage.getItem(`${IMAGE_CACHE_PREFIX}${k}`);
      if (val && isUsableDirectProductUrl(val)) {
        memoryResolvedCache.set(k, val);
        return val;
      }
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

export function setCachedProductImageUrl(
  productId: string,
  url: string,
  descriptor?: Pick<ProductImageProduct, 'brand' | 'name' | 'unit'>,
): void {
  if (!url || !isUsableDirectProductUrl(url)) return;
  const keys = [productId];
  if (descriptor) {
    keys.push(buildImageCacheKey({ id: productId, ...descriptor }));
  }
  for (const k of keys) {
    memoryResolvedCache.set(k, url);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(`${IMAGE_CACHE_PREFIX}${k}`, url);
      } catch {
        // ignore quota errors
      }
    }
  }
}

export function evictCachedProductImageUrl(
  productId: string,
  descriptor?: Pick<ProductImageProduct, 'brand' | 'name' | 'unit'>,
): void {
  clearProductImageCache(productId);
  const keys = [productId];
  if (descriptor) {
    keys.push(buildImageCacheKey({ id: productId, ...descriptor }));
  }
  for (const k of keys) {
    memoryResolvedCache.delete(k);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(`${IMAGE_CACHE_PREFIX}${k}`);
      } catch {
        // ignore storage errors
      }
    }
  }
}

export interface ResolvedProductAsset {
  url: string | undefined;
  source: 'sku_packshot' | 'custom_override' | 'remote_cache';
  isAuthenticPhoto: boolean;
}

export function resolveProductImageAsset(
  product: Pick<ProductImageProduct, 'id' | 'brand' | 'imageUrl' | 'image'> & {
    name?: string;
    unit?: string;
  },
): ResolvedProductAsset {
  const custom = getSavedCustomProductImageUrl(product.id);
  if (custom) {
    return { url: custom, source: 'custom_override', isAuthenticPhoto: true };
  }

  const exactUrl = PRODUCT_IMAGE_MAP[product.id];
  if (exactUrl && isUsableDirectProductUrl(exactUrl)) {
    return { url: exactUrl, source: 'sku_packshot', isAuthenticPhoto: true };
  }

  if (isUsableDirectProductUrl(product.imageUrl)) {
    return { url: product.imageUrl.trim(), source: 'sku_packshot', isAuthenticPhoto: true };
  }

  if (isUsableDirectProductUrl(product.image)) {
    return { url: product.image.trim(), source: 'sku_packshot', isAuthenticPhoto: true };
  }

  if (product.name) {
    const normalizedBrand = normalizeText(product.brand || '');
    const normalizedName = normalizeText(product.name);
    const brandConsistent =
      !normalizedBrand ||
      isGenericProduceBrand(product.brand) ||
      normalizedName.includes(normalizedBrand);

    if (brandConsistent) {
      const namedUrl = getVerifiedBrandImage(product.name);
      if (namedUrl && isUsableDirectProductUrl(namedUrl)) {
        return { url: namedUrl, source: 'sku_packshot', isAuthenticPhoto: true };
      }
    }
  }

  const cached = getCachedProductImageUrl(
    product.id,
    product.name ? { brand: product.brand, name: product.name, unit: product.unit ?? '' } : undefined,
  );
  if (cached) {
    return { url: cached, source: 'remote_cache', isAuthenticPhoto: true };
  }

  return { url: undefined, source: 'remote_cache', isAuthenticPhoto: false };
}

export async function fetchVerifiedProductImage(
  product: ProductImageProduct,
  refresh = false,
): Promise<{ imageUrl: string | null; source: ImageSourceKind }> {
  const cacheKey = buildImageCacheKey(product);
  const reqKey = `${cacheKey}:${refresh ? '1' : '0'}`;

  if (!refresh) {
    const cached = getCachedProductImageUrl(product.id, product);
    if (cached) return { imageUrl: cached, source: 'openfoodfacts' };
  }

  const existing = inFlightRequests.get(reqKey);
  if (existing) return existing;

  const task = (async (): Promise<{ imageUrl: string | null; source: ImageSourceKind }> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch('/api/product-image/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          id: product.id,
          name: product.name,
          brand: product.brand,
          category: product.category,
          unit: product.unit,
          searchQuery: product.searchQuery,
          refresh,
        }),
      });
      if (!response.ok) {
        if (refresh) clearProductImageCache(product.id);
        const direct = await resolveProductImage({
          id: product.id,
          name: product.name,
          brand: product.brand,
          category: product.category,
          imageUrl: product.imageUrl,
        });
        if (direct.verified && isUsableDirectProductUrl(direct.imageUrl)) {
          setCachedProductImageUrl(product.id, direct.imageUrl, product);
          return { imageUrl: direct.imageUrl, source: 'openfoodfacts' };
        }
        return { imageUrl: null, source: 'placeholder' };
      }
      const data = (await response.json()) as {
        imageUrl?: string | null;
        source?: ImageSourceKind;
      };
      if (data.imageUrl && isUsableDirectProductUrl(data.imageUrl)) {
        setCachedProductImageUrl(product.id, data.imageUrl, product);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('dish2cart:image-resolved', {
              detail: {
                productId: product.id,
                imageUrl: data.imageUrl,
                source: data.source || 'openfoodfacts',
              },
            }),
          );
        }
        return { imageUrl: data.imageUrl, source: data.source || 'openfoodfacts' };
      }
      return { imageUrl: null, source: 'placeholder' };
    } catch {
      const direct = await resolveProductImage({
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        imageUrl: product.imageUrl,
      }).catch(() => null);
      if (direct?.verified && isUsableDirectProductUrl(direct.imageUrl)) {
        setCachedProductImageUrl(product.id, direct.imageUrl, product);
        return { imageUrl: direct.imageUrl, source: 'openfoodfacts' };
      }
      return { imageUrl: null, source: 'placeholder' };
    } finally {
      clearTimeout(timer);
    }
  })().finally(() => {
    inFlightRequests.delete(reqKey);
  });

  inFlightRequests.set(reqKey, task);
  return task;
}

function getCategoryPlaceholderVisual(category: string): {
  Icon: React.ComponentType<{ className?: string }>;
  tintBg: string;
  tintText: string;
  label: string;
} {
  const c = category.trim().toLowerCase();
  if (c.includes('veg')) {
    return { Icon: Carrot, tintBg: 'bg-[#EEF6F0]', tintText: 'text-[#245A3D]', label: 'Vegetables' };
  }
  if (c.includes('fruit')) {
    return { Icon: Apple, tintBg: 'bg-[#FEF3EC]', tintText: 'text-[#B45309]', label: 'Fruits' };
  }
  if (c.includes('dairy')) {
    return { Icon: Milk, tintBg: 'bg-[#EFF6FF]', tintText: 'text-[#1D4ED8]', label: 'Dairy' };
  }
  if (c.includes('rice') || c.includes('grain')) {
    return { Icon: Wheat, tintBg: 'bg-[#FEF9EB]', tintText: 'text-[#92400E]', label: 'Grains' };
  }
  if (c.includes('spice')) {
    return { Icon: Flame, tintBg: 'bg-[#FEF2F2]', tintText: 'text-[#B91C1C]', label: 'Spices' };
  }
  if (c.includes('meat') || c.includes('poultry')) {
    return { Icon: Drumstick, tintBg: 'bg-[#FDF2F8]', tintText: 'text-[#9D174D]', label: 'Protein' };
  }
  if (c.includes('bakery') || c.includes('bread') || c.includes('cake')) {
    return { Icon: Cookie, tintBg: 'bg-[#FEF7ED]', tintText: 'text-[#B45309]', label: 'Bakery' };
  }
  if (c.includes('snack') || c.includes('biscuit') || c.includes('chocolat') || c.includes('sweet')) {
    return { Icon: Cookie, tintBg: 'bg-[#FFFBEB]', tintText: 'text-[#9A5520]', label: category || 'Snacks' };
  }
  if (c.includes('beverage') || c.includes('drink')) {
    return { Icon: Coffee, tintBg: 'bg-[#ECFEFF]', tintText: 'text-[#0E7490]', label: 'Beverages' };
  }
  if (c.includes('cooking') || c.includes('oil') || c.includes('essential')) {
    return { Icon: Droplets, tintBg: 'bg-[#F0FDF4]', tintText: 'text-[#15803D]', label: 'Essentials' };
  }
  if (c.includes('baby')) {
    return { Icon: Sparkles, tintBg: 'bg-[#FDF2F8]', tintText: 'text-[#BE185D]', label: 'Baby Care' };
  }
  if (c.includes('personal') || c.includes('care') || c.includes('beauty') || c.includes('skin') || c.includes('soap')) {
    return { Icon: Sparkles, tintBg: 'bg-[#F5F3FF]', tintText: 'text-[#6D28D9]', label: category || 'Personal Care' };
  }
  if (c.includes('house') || c.includes('clean')) {
    return { Icon: Home, tintBg: 'bg-[#F0F9FF]', tintText: 'text-[#0369A1]', label: category || 'Household' };
  }
  return { Icon: Package, tintBg: 'bg-[#F4F6F2]', tintText: 'text-[#2F6B4F]', label: category || 'Grocery' };
}

export const ProductImage: React.FC<ProductImageProps> = ({
  product,
  size = 'md',
  className = '',
  onImageResolved,
}) => {
  const initialAsset = resolveProductImageAsset(product);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(initialAsset.url ?? null);
  const [stepIndex, setStepIndex] = useState<1 | 2 | 4>(initialAsset.url ? 1 : 2);
  const [resolving, setResolving] = useState<boolean>(!initialAsset.url);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  const imgLoaded = Boolean(resolvedUrl && loadedUrl === resolvedUrl);

  useEffect(() => {
    const el = imgRef.current;
    if (resolvedUrl && el && el.complete && el.naturalWidth > 0) {
      setLoadedUrl(resolvedUrl);
    }
  }, [resolvedUrl]);

  useEffect(() => {
    const asset = resolveProductImageAsset(product);
    if (asset.url) {
      setResolvedUrl((prev) => (prev === asset.url ? prev : asset.url!));
      setStepIndex(1);
      setResolving(false);
      return;
    }

    let cancelled = false;
    setResolvedUrl(null);
    setStepIndex(2);
    setResolving(true);

    void fetchVerifiedProductImage(product, false).then(({ imageUrl, source }) => {
      if (cancelled) return;
      if (imageUrl) {
        setResolvedUrl(imageUrl);
        setStepIndex(2);
        onImageResolved?.(product.id, imageUrl, source);
      } else {
        setResolvedUrl(null);
        setStepIndex(4);
      }
      setResolving(false);
    });

    return () => {
      cancelled = true;
    };
  }, [
    product.id,
    product.imageUrl,
    product.image,
    product.brand,
    product.name,
    product.category,
    product.unit,
  ]);

  const handleImageError = () => {
    evictCachedProductImageUrl(product.id, product);
    setSavedCustomProductImageUrl(product.id, null);
    setLoadedUrl(null);

    if (stepIndex === 1) {
      setStepIndex(2);
      setResolving(true);
      void fetchVerifiedProductImage(product, true).then(({ imageUrl, source }) => {
        if (imageUrl && imageUrl !== resolvedUrl) {
          setResolvedUrl(imageUrl);
          onImageResolved?.(product.id, imageUrl, source);
        } else {
          setResolvedUrl(null);
          setStepIndex(4);
        }
        setResolving(false);
      });
      return;
    }

    setResolvedUrl(null);
    setStepIndex(4);
    setResolving(false);
  };

  // Prevent stalled external URLs from showing an indefinite blank box
  useEffect(() => {
    if (!resolvedUrl || imgLoaded || !/^https?:\/\//i.test(resolvedUrl)) return;
    const stallTimer = window.setTimeout(() => {
      handleImageError();
    }, 7000);
    return () => window.clearTimeout(stallTimer);
  }, [resolvedUrl, imgLoaded]);

  const imageSizingClass = 'w-full h-full object-contain mix-blend-multiply';
  const boxSizingClass = size === 'md' ? '' : 'h-full p-0 rounded-none';

  const placeholderVisual = getCategoryPlaceholderVisual(product.category);
  const CategoryIcon = placeholderVisual.Icon;

  return (
    <div
      className={`product-image-box product-image-container ${boxSizingClass} relative select-none ${className}`}
      data-sku-artwork={product.id}
      data-image-step={String(stepIndex)}
    >
      {resolvedUrl ? (
        <>
          {!imgLoaded && (
            <div
              className="image-loading absolute inset-0 bg-[#F7F8F5] animate-pulse rounded-lg pointer-events-none"
              aria-hidden="true"
            />
          )}
          <img
            ref={imgRef}
            key={`${product.id}:${resolvedUrl}`}
            src={resolvedUrl}
            alt={`${product.brand ? `${product.brand} ` : ''}${product.name}`}
            loading={size === 'xs' ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            decoding="async"
            onLoad={() => setLoadedUrl(resolvedUrl)}
            onError={handleImageError}
            className={`product-image ${imageSizingClass} transition-all duration-200 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
          />
        </>
      ) : resolving ? (
        <div
          className="image-loading w-full h-full bg-[#F7F8F5] animate-pulse flex items-center justify-center rounded-lg"
          aria-label={`Loading image for ${product.name}`}
        />
      ) : size === 'xs' ? (
        <div
          className={`image-placeholder ${placeholderVisual.tintBg}`}
          title={`${product.brand ? `${product.brand} ` : ''}${product.name}`}
          data-testid="category-placeholder-xs"
        >
          <CategoryIcon className={`w-5 h-5 ${placeholderVisual.tintText}`} />
        </div>
      ) : (
        <div
          className="image-placeholder flex-col px-3 py-2 text-center bg-[#FAFBFA]"
          data-testid="category-placeholder"
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center mb-1.5 ${placeholderVisual.tintBg}`}
          >
            <CategoryIcon className={`w-5 h-5 ${placeholderVisual.tintText}`} />
          </div>
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${placeholderVisual.tintBg} ${placeholderVisual.tintText}`}
          >
            {placeholderVisual.label}
          </span>
          {product.brand && (
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#526158] mt-1 truncate max-w-full">
              {product.brand}
            </span>
          )}
          <span className="text-xs font-medium text-[#17211B] line-clamp-2 mt-0.5">
            {product.name}
          </span>
          <span className="text-[10px] text-[#7A877F] mt-0.5">Image unavailable</span>
        </div>
      )}
    </div>
  );
};

export default ProductImage;
