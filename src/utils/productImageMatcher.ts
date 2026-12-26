export type ImageSourceKind = 'serpapi' | 'openfoodfacts' | 'wikimedia' | 'placeholder';

export interface ProductImageDescriptor {
  id?: string;
  name: string;
  brand?: string;
  category?: string;
  unit?: string;
  searchQuery?: string;
}

export interface ImageSearchCandidate {
  url: string;
  title?: string;
  brand?: string;
  quantity?: string;
  source: Exclude<ImageSourceKind, 'placeholder'>;
  isFrontPack?: boolean;
  width?: number;
  height?: number;
  mime?: string;
  sourceDomain?: string;
}

export interface ScoredImageCandidate {
  candidate: ImageSearchCandidate;
  score: number;
  rejected: boolean;
  reasons: string[];
  brandMatched: boolean;
  nameMatched: boolean;
}

export const MINIMUM_MATCH_SCORE = 55;

const GENERIC_PRODUCE_BRANDS = new Set([
  '',
  'generic',
  'unbranded',
  'farmfresh',
  'greenbasket',
  'organicroots',
  'southharvest',
  'orchardpick',
  'dish2cart',
  'baby saffron',
  'fresh',
  'local',
]);

const BANNED_DOMAINS = [
  'shutterstock.com',
  'gettyimages.com',
  'gettyimages.in',
  'istockphoto.com',
  'alamy.com',
  '123rf.com',
  'dreamstime.com',
  'depositphotos.com',
  'vecteezy.com',
  'vectorstock.com',
  'clipart-library.com',
  'pngtree.com',
];

const BANNED_TEXT_TOKENS = [
  'clipart',
  'vector',
  'cartoon',
  'illustration',
  'silhouette',
  'line art',
  'coloring page',
  'sketch',
  'template',
  'wireframe',
  'barcode',
  'nutrition facts',
  'nutrition label',
  'back of pack',
  'ingredients list',
  'product recall',
  'recalled',
  'pdf',
  'djvu',
  'wikimedia commons logo',
];

const PREPARED_DISH_TOKENS = [
  'curry',
  'biryani',
  'soup',
  'salad',
  'sandwich',
  'burger',
  'pizza',
  'smoothie',
  'milkshake',
  'cake',
  'roti',
  'chapati',
  'thali',
  'khao soi',
  'bhaaji',
  'sekuwa',
  'stew',
  'casserole',
  'fried rice',
  'omelette',
  'roasted on plate',
];

const FILLER_TOKENS = new Set([
  'fresh',
  'organic',
  'classic',
  'original',
  'special',
  'premium',
  'best',
  'pure',
  'natural',
  'super',
  'spicy',
  'sweet',
  'tender',
  'ripe',
  'juicy',
  'seedless',
  'crispy',
  'crunchy',
  'authentic',
  'traditional',
  'pack',
  'combo',
  'duo',
  'kit',
  'with',
  'and',
  'for',
  'the',
  'of',
  'in',
  'on',
  'gm',
  'g',
  'kg',
  'ml',
  'l',
  'ltr',
  'pcs',
  'pc',
  'piece',
  'pieces',
  'bottle',
  'jar',
  'pouch',
  'box',
  'tub',
  'can',
  'tin',
]);

const KNOWN_COMPETING_BRANDS: string[] = [
  'amul',
  'mother dairy',
  'nestle',
  'maggi',
  'britannia',
  'parle',
  'sunfeast',
  'yippee',
  'tata',
  'aashirvaad',
  'fortune',
  'saffola',
  'india gate',
  'daawat',
  'everest',
  'mdh',
  'catch',
  'keya',
  'dabur',
  'kissan',
  'veeba',
  'pintola',
  'cadbury',
  'bournvita',
  'nescafe',
  'bru',
  'tropicana',
  'paper boat',
  'raw pressery',
  'coca-cola',
  'coca cola',
  'pepsi',
  'sprite',
  'red bull',
  'monster',
  'lays',
  'kurkure',
  'haldiram',
  'farmley',
  'happilo',
  'epigamia',
  'yoga bar',
  'eggoz',
  'licious',
  'freshtohome',
  'id fresh',
  'borges',
  'barilla',
  'kellogg',
  'dove',
  'nivea',
  'lux',
  'pears',
  'dettol',
  'lifebuoy',
  'santoor',
  'colgate',
  'pepsodent',
  'sensodyne',
  'surf excel',
  'ariel',
  'tide',
  'vim',
  'harpic',
  'lizol',
  'head & shoulders',
  'pantene',
  'clinic plus',
  'pampers',
  'huggies',
  'mamy poko',
  'johnson',
  'himalaya',
  'vaseline',
  'ponds',
  'garnier',
  'loreal',
  'mamaearth',
  'plum',
  'minimalist',
  'lakme',
  'oral b',
  'mccain',
  'harvest gold',
  'english oven',
  'ferrero',
  'lindt',
  'hershey',
  'kitkat',
  'oreo',
  'marie gold',
  'monaco',
  'krackjack',
  'maaza',
  'frooti',
  'slice',
  'thums up',
  'limca',
  'sprite',
  'milky mist',
  'patanjali',
  '24 mantra',
  'organic india',
  'dhara',
  'sundrop',
  'emami',
  'colin',
  'odomos',
  'good knight',
  'hit',
  'pril',
  'vanish',
  'rin',
  'wheel',
  'comfort',
];

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(?:chillies|chilis|chilli|chili)\b/g, 'chilli')
    .replace(/\btomatoes\b/g, 'tomato')
    .replace(/\bpotatoes\b/g, 'potato')
    .replace(/\bonions\b/g, 'onion')
    .replace(/\bleaves\b/g, 'leaf')
    .replace(/\bslices\b/g, 'slice')
    .replace(/\blemons\b/g, 'lemon')
    .replace(/\bkiwis\b/g, 'kiwi')
    .replace(/\bcashews\b/g, 'cashew')
    .replace(/\balmonds\b/g, 'almond')
    .trim();
}

export function tokenizeWords(input: string): string[] {
  const norm = normalizeText(input);
  if (!norm) return [];
  return norm.split(/\s+/).filter(Boolean);
}

export function isGenericProduceBrand(brand?: string): boolean {
  const norm = normalizeText(brand ?? '');
  return GENERIC_PRODUCE_BRANDS.has(norm);
}

export function extractUnitTokens(unit?: string): string[] {
  if (!unit) return [];
  const norm = normalizeText(unit);
  const tokens: string[] = [];
  const matches = norm.match(/\b\d+(?:\.\d+)?\s*(?:kg|g|gm|ml|l|ltr|pcs|pc|pack)?\b/g);
  if (matches) {
    for (const m of matches) {
      const compact = m.replace(/\s+/g, '');
      if (compact.length >= 2) tokens.push(compact);
    }
  }
  return Array.from(new Set(tokens));
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const h = hostname.toLowerCase().trim();
  if (!h) return true;
  if (
    h === 'localhost' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h === '[::1]' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h.endsWith('.localhost')
  ) {
    return true;
  }
  // IPv4 private / link-local / loopback ranges
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  const match172 = h.match(/^172\.(\d+)\./);
  if (match172) {
    const second = Number(match172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  // IPv6 ULA / link-local
  if (/^\[?(fc|fd|fe80)/i.test(h)) {
    return true;
  }
  return false;
}

export function isSafeRemoteImageUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }
  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    return false;
  }

  // Reject bare root homepages (like https://openfoodfacts.org)
  if (!parsed.pathname || parsed.pathname === '/') {
    return false;
  }

  const lowerUrl = trimmed.toLowerCase();
  const lowerHost = parsed.hostname.toLowerCase();
  if (BANNED_DOMAINS.some((domain) => lowerHost === domain || lowerHost.endsWith(`.${domain}`))) {
    return false;
  }

  if (
    /\.(svg|pdf|djvu|tif|tiff|html|htm)(\?|$|#)/i.test(parsed.pathname) ||
    lowerUrl.includes('/page1-') ||
    lowerUrl.includes('.pdf/')
  ) {
    return false;
  }

  return true;
}

export function isUsableProductAssetUrl(rawUrl?: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return /\.(jpg|jpeg|png|webp)(\?|$)/i.test(trimmed);
  }
  return isSafeRemoteImageUrl(trimmed);
}

export function buildImageCacheKey(product: ProductImageDescriptor): string {
  const idPart = normalizeText(product.id ?? '').replace(/\s+/g, '_');
  const brandPart = normalizeText(product.brand ?? '').replace(/\s+/g, '_');
  const namePart = normalizeText(product.name).replace(/\s+/g, '_');
  const unitPart = normalizeText(product.unit ?? '').replace(/\s+/g, '');
  if (idPart && !idPart.startsWith('unmatched') && !idPart.startsWith('tmp')) {
    return `${idPart}__${brandPart}__${namePart}`.slice(0, 140);
  }
  return `dyn__${brandPart}__${namePart}__${unitPart}`.slice(0, 140);
}

function getCoreNameTokens(name: string, brand: string): string[] {
  const brandWords = new Set(tokenizeWords(brand));
  const rawWords = tokenizeWords(name);
  const meaningful = rawWords.filter(
    (w) => w.length >= 2 && !FILLER_TOKENS.has(w) && !brandWords.has(w) && !/^\d+$/.test(w),
  );
  if (meaningful.length > 0) return Array.from(new Set(meaningful));
  return rawWords.filter((w) => w.length >= 2 && !brandWords.has(w));
}

function detectCategoryMismatch(
  product: ProductImageDescriptor,
  candidateNormText: string,
): string | null {
  const prodNorm = normalizeText(`${product.brand ?? ''} ${product.name} ${product.category ?? ''}`);
  const wantsSoapOrPersonalCare = /\b(soap|shampoo|conditioner|body wash|face wash|lotion|cream|toothpaste|toothbrush|deodorant|personal care|skincare|beauty|serum|sunscreen|moisturizer|diaper|baby)\b/.test(
    prodNorm,
  );
  if (
    wantsSoapOrPersonalCare &&
    /\b(chocolate|truffle|caramel|candy|biscuit|cookie|ice cream|cereal|milkshake|cake)\b/.test(candidateNormText) &&
    !/\b(soap|bar|wash|shampoo|lotion|toothpaste|body|cream|diaper|wipe|serum)\b/.test(candidateNormText)
  ) {
    return 'Conflicting food/chocolate product for personal-care item';
  }

  const wantsCleaningOrHousehold = /\b(detergent|dishwash|cleaner|toilet|phenyl|floor|spray|bleach|mosquito|coil|scrubber|household|cleaning)\b/.test(
    prodNorm,
  );
  if (
    wantsCleaningOrHousehold &&
    /\b(recipe|salad|soup|curry|smoothie|cake|juice)\b/.test(candidateNormText)
  ) {
    return 'Conflicting food image for cleaning/household item';
  }

  // Raw meat / vegetables / whole fruits / whole spices should not match cooked multi-dish plates
  const isRawProduceOrMeat =
    /\b(vegetables|fruits|meat and poultry|spices)\b/.test(normalizeText(product.category ?? '')) &&
    !/\b(batter|sauce|raita|paste|jam|masala|powder|chilli powder|garlic naan|parota)\b/.test(prodNorm);

  if (isRawProduceOrMeat) {
    for (const dish of PREPARED_DISH_TOKENS) {
      if (candidateNormText.includes(dish) && !prodNorm.includes(dish)) {
        return `Prepared dish image ("${dish}") rejected for raw ingredient`;
      }
    }
  }

  // If product specifically states "slices", reject butter/milk/curd unless cheese+slice/slices present
  if (/\bslice|slices\b/.test(prodNorm) && /\b(butter|ghee|milk|curd)\b/.test(candidateNormText) && !/\bslice/.test(candidateNormText)) {
    return 'Dairy variant mismatch (not slices)';
  }

  // Green chillies must not match fava/broad beans or red chilli powder
  if (/\bgreen chill/.test(prodNorm) && /\b(fava|broad bean|beans|powder)\b/.test(candidateNormText)) {
    return 'Wrong vegetable/spice variant for green chillies';
  }

  return null;
}

export function scoreImageCandidate(
  candidate: ImageSearchCandidate,
  product: ProductImageDescriptor,
): ScoredImageCandidate {
  const reasons: string[] = [];

  if (!isSafeRemoteImageUrl(candidate.url)) {
    return {
      candidate,
      score: 0,
      rejected: true,
      reasons: ['Unsafe, root-only, or non-raster URL'],
      brandMatched: false,
      nameMatched: false,
    };
  }

  if (candidate.mime) {
    const mime = candidate.mime.toLowerCase();
    if (!mime.startsWith('image/jpeg') && !mime.startsWith('image/png') && !mime.startsWith('image/webp') && !mime.startsWith('image/jpg')) {
      return {
        candidate,
        score: 0,
        rejected: true,
        reasons: [`Unsupported MIME type: ${candidate.mime}`],
        brandMatched: false,
        nameMatched: false,
      };
    }
  }

  if (typeof candidate.width === 'number' && typeof candidate.height === 'number') {
    if (candidate.width > 0 && candidate.height > 0) {
      if (candidate.width < 120 || candidate.height < 120) {
        return {
          candidate,
          score: 0,
          rejected: true,
          reasons: ['Image resolution too small (<120px)'],
          brandMatched: false,
          nameMatched: false,
        };
      }
      const ratio = candidate.width / candidate.height;
      if (ratio > 3.2 || ratio < 0.3) {
        return {
          candidate,
          score: 0,
          rejected: true,
          reasons: ['Extreme aspect ratio banner/strip rejected'],
          brandMatched: false,
          nameMatched: false,
        };
      }
    }
  }

  const candidateCombined = `${candidate.brand ?? ''} ${candidate.title ?? ''} ${candidate.quantity ?? ''} ${candidate.url}`;
  const candidateNorm = normalizeText(candidateCombined);

  for (const banned of BANNED_TEXT_TOKENS) {
    if (candidateNorm.includes(banned)) {
      return {
        candidate,
        score: 0,
        rejected: true,
        reasons: [`Rejected keyword "${banned}"`],
        brandMatched: false,
        nameMatched: false,
      };
    }
  }

  const categoryMismatch = detectCategoryMismatch(product, candidateNorm);
  if (categoryMismatch) {
    return {
      candidate,
      score: 0,
      rejected: true,
      reasons: [categoryMismatch],
      brandMatched: false,
      nameMatched: false,
    };
  }

  const brandRaw = (product.brand ?? '').trim();
  const isGenericBrand = isGenericProduceBrand(brandRaw);
  const brandNorm = normalizeText(brandRaw);
  const brandWords = tokenizeWords(brandRaw).filter((w) => w.length >= 2);
  const candidateBrandAndTitleNorm = normalizeText(`${candidate.brand ?? ''} ${candidate.title ?? ''} ${candidate.url}`);

  let brandMatched = false;
  if (!isGenericBrand && brandWords.length > 0) {
    if (brandNorm && candidateBrandAndTitleNorm.includes(brandNorm)) {
      brandMatched = true;
    } else if (brandWords.every((bw) => candidateBrandAndTitleNorm.includes(bw))) {
      brandMatched = true;
    } else if (brandWords[0].length >= 4 && candidateBrandAndTitleNorm.includes(brandWords[0])) {
      brandMatched = true;
    }

    // Check competing retail brand mismatch
    const candidateBrandNorm = normalizeText(`${candidate.brand ?? ''} ${candidate.title ?? ''}`);
    for (const competitor of KNOWN_COMPETING_BRANDS) {
      if (brandNorm.includes(competitor) || competitor.includes(brandNorm)) continue;
      if (new RegExp(`\\b${competitor}\\b`).test(candidateBrandNorm) && !brandMatched) {
        return {
          candidate,
          score: 0,
          rejected: true,
          reasons: [`Competing brand "${competitor}" instead of "${brandRaw}"`],
          brandMatched: false,
          nameMatched: false,
        };
      }
    }

    // Branded packaged items must match their brand unless produce/unbranded
    if (!brandMatched) {
      return {
        candidate,
        score: 0,
        rejected: true,
        reasons: [`Brand "${brandRaw}" not matched in candidate`],
        brandMatched: false,
        nameMatched: false,
      };
    }
  }

  const coreTokens = getCoreNameTokens(product.name, brandRaw);
  const matchedTokens = coreTokens.filter((token) => candidateNorm.includes(token));
  const overlapRatio = coreTokens.length > 0 ? matchedTokens.length / coreTokens.length : 0;
  const nameMatched = matchedTokens.length >= 1 && (coreTokens.length === 1 || overlapRatio >= 0.45);

  if (!nameMatched) {
    return {
      candidate,
      score: 0,
      rejected: true,
      reasons: ['Insufficient product name keyword overlap'],
      brandMatched,
      nameMatched: false,
    };
  }

  let score = 0;

  if (!isGenericBrand && brandMatched) {
    score += 35;
    reasons.push('Exact brand match (+35)');
  } else if (isGenericBrand) {
    // Produce/unbranded rely primarily on strong core noun accuracy
    score += 22;
    reasons.push('Produce/unbranded base (+22)');
  }

  const namePoints = Math.round(overlapRatio * 45);
  score += namePoints;
  reasons.push(`Name keyword overlap ${matchedTokens.length}/${coreTokens.length} (+${namePoints})`);

  const strippedProdName = normalizeText(product.name.replace(/\(.*?\)/g, ''));
  if (strippedProdName.length >= 4 && candidateNorm.includes(strippedProdName)) {
    score += 10;
    reasons.push('Full product phrase match (+10)');
  }

  const prodUnits = extractUnitTokens(product.unit);
  const candUnitStr = normalizeText(`${candidate.quantity ?? ''} ${candidate.title ?? ''}`).replace(/\s+/g, '');
  if (prodUnits.length > 0 && prodUnits.some((u) => candUnitStr.includes(u))) {
    score += 10;
    reasons.push('Variant/pack size match (+10)');
  }

  if (candidate.isFrontPack || candidate.source === 'openfoodfacts') {
    score += 8;
    reasons.push('Packshot / retail source (+8)');
  }

  if (
    typeof candidate.width === 'number' &&
    typeof candidate.height === 'number' &&
    candidate.width >= 250 &&
    candidate.height >= 250
  ) {
    score += 5;
    reasons.push('High resolution (+5)');
  }

  return {
    candidate,
    score,
    rejected: score < MINIMUM_MATCH_SCORE,
    reasons,
    brandMatched,
    nameMatched,
  };
}

export function selectBestImageCandidate(
  candidates: ImageSearchCandidate[],
  product: ProductImageDescriptor,
): ScoredImageCandidate | null {
  const scored = candidates
    .map((c) => scoreImageCandidate(c, product))
    .filter((s) => !s.rejected && s.score >= MINIMUM_MATCH_SCORE)
    .sort((a, b) => b.score - a.score);

  return scored[0] ?? null;
}
