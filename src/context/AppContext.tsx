import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase.ts';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '../data/catalogue.ts';
import { isDeletedLegacyPackshot, PRODUCT_IMAGE_MAP } from '../components/ProductImage.tsx';
import { resolveProductImage } from '../utils/productImageResolver.ts';
import { buildLocalRecipeFallback } from '../data/recipes.ts';
import {
  applyStoreInventoryToProducts,
  buildInitialAiTelemetry,
  buildInitialDemoOrders,
  buildInitialStoreInventory,
  DARK_STORES,
  DEFAULT_DARK_STORE_ID,
} from '../data/darkStores.ts';
import {
  getMealAddonsForDish,
  matchIngredientsToCatalogue,
} from '../utils/recipeMatcher.ts';
import { autocorrectQuery } from '../utils/searchAutocorrect.ts';
import { parseRobustJson } from '../utils/jsonExtract.ts';
import {
  calculateCartTotals,
  mergeCartItems,
  type CartTotals,
} from '../utils/cartLogic.ts';
import {
  generateFourDigitOtp,
  sortOrderItemsByRack,
  validateCouponCode,
} from '../utils/quickCommerceOps.ts';
import type {
  AiTelemetryState,
  AllergenOption,
  AppRole,
  CartItem,
  CategoryInfo,
  DarkStore,
  DietaryOption,
  DishGenerationResult,
  MatchedIngredientItem,
  OrderRecord,
  OrderStatus,
  PageId,
  PickerItemStatus,
  Product,
  ReturnRequest,
  ReturnStatus,
  StoreInventoryMap,
  SupportTicket,
  SupportTicketCategory,
  UserProfile,
} from '../types.ts';

async function readApiResponseJson<T>(response: Response): Promise<{
  okJson: boolean;
  data: T | null;
  errorText?: string;
}> {
  const rawText = await response.text();
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { okJson: false, data: null, errorText: `Empty server response (HTTP ${response.status})` };
  }
  if (/^<!doctype\s|^<html[\s>]|^</i.test(trimmed)) {
    return {
      okJson: false,
      data: null,
      errorText: `Server gateway returned HTML instead of JSON (HTTP ${response.status})`,
    };
  }
  try {
    return { okJson: true, data: parseRobustJson<T>(trimmed) };
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Invalid JSON';
    return {
      okJson: false,
      data: null,
      errorText: `Unexpected response format from server (HTTP ${response.status}): ${detail}`,
    };
  }
}

const REMOVED_CATALOGUE_SKU_IDS = new Set([
  'prod_organic_tofu',
  'prod_pizza_cheese',
  'prod_boondi_raita',
  'prod_mother_dairy_chaas',
  'prod_dosa_kit',
  'prod_jeera_mustard',
  'prod_chicken_biryani_cut',
  'prod_roasted_makhana',
  'prod_garlic_naan',
  'prod_salt_sugar',
  'prod_maggi_hot_sweet',
]);

const STORAGE_SCHEMA_VERSION_KEY = 'dish2cart_schema_version';
const CURRENT_STORAGE_SCHEMA_VERSION = 'v7_tracking_returns_help_2026_12';
const LEGACY_KEYS_TO_CLEAR = [
  'dish2cart_guest_cart_v1',
  'dish2cart_guest_orders_v2',
  'dish2cart_guest_prefs_v1',
  'dish2cart_manual_list_v1',
  'dish2cart_active_role_v1',
  'dish2cart_active_store_v1',
  'dish2cart_store_inventory_v1',
  'dish2cart_ai_telemetry_v1',
  'dish2cart_coupon_v1',
  'dish2cart_guest_cart_v3',
  'dish2cart_guest_orders_v3',
  'dish2cart_guest_prefs_v3',
  'dish2cart_manual_list_v3',
  'dish2cart_active_role_v3',
  'dish2cart_active_store_v3',
  'dish2cart_store_inventory_v3',
  'dish2cart_ai_telemetry_v3',
  'dish2cart_coupon_v3',
  'dish2cart_guest_cart_v4',
  'dish2cart_guest_orders_v4',
  'dish2cart_guest_prefs_v4',
  'dish2cart_manual_list_v4',
  'dish2cart_active_role_v4',
  'dish2cart_active_store_v4',
  'dish2cart_store_inventory_v4',
  'dish2cart_ai_telemetry_v4',
  'dish2cart_coupon_v4',
  'dish2cart_guest_cart_v5',
  'dish2cart_guest_orders_v5',
  'dish2cart_guest_prefs_v5',
  'dish2cart_manual_list_v5',
  'dish2cart_active_role_v5',
  'dish2cart_active_store_v5',
  'dish2cart_store_inventory_v5',
  'dish2cart_ai_telemetry_v5',
  'dish2cart_coupon_v5',
  'dish2cart_guest_orders_v6',
];

const GUEST_CART_KEY = 'dish2cart_guest_cart_v6';
const GUEST_ORDERS_KEY = 'dish2cart_guest_orders_v7';
const GUEST_PREFS_KEY = 'dish2cart_guest_prefs_v6';
const MANUAL_LIST_KEY = 'dish2cart_manual_list_v6';
const ROLE_KEY = 'dish2cart_active_role_v6';
const STORE_ID_KEY = 'dish2cart_active_store_v6';
const STORE_INVENTORY_KEY = 'dish2cart_store_inventory_v6';
const TELEMETRY_KEY = 'dish2cart_ai_telemetry_v6';
const COUPON_KEY = 'dish2cart_coupon_v6';
const CUSTOM_IMAGES_KEY = 'dish2cart_custom_images_v1';
const SUPPORT_TICKETS_KEY = 'dish2cart_support_tickets_v1';

function ensureStorageSchemaMigrated(): void {
  try {
    const current = localStorage.getItem(STORAGE_SCHEMA_VERSION_KEY);
    if (current === CURRENT_STORAGE_SCHEMA_VERSION) return;
    for (const key of LEGACY_KEYS_TO_CLEAR) {
      localStorage.removeItem(key);
    }
    localStorage.setItem(STORAGE_SCHEMA_VERSION_KEY, CURRENT_STORAGE_SCHEMA_VERSION);
  } catch {
    // ignore storage access issues
  }
}
ensureStorageSchemaMigrated();

interface AppContextValue {
  // Ecosystem Role Switcher & Dark Store
  role: AppRole;
  setRole: (nextRole: AppRole) => void;
  darkStores: DarkStore[];
  activeStoreId: string;
  activeStore: DarkStore;
  setActiveStoreId: (storeId: string) => void;
  storeInventory: StoreInventoryMap;
  updateStoreStock: (storeId: string, productId: string, stockCount: number, inStock?: boolean) => void;
  resetDemoData: () => void;

  // Customer Page Router & Product Detail Modal
  page: PageId;
  navigate: (nextPage: PageId, productId?: string) => void;
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  detailModalProductId: string | null;
  openProductModal: (productId: string) => void;
  closeProductModal: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;

  // Auth & Profile
  authReady: boolean;
  user: User | null;
  isAdmin: boolean;
  profile: UserProfile | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  authError: string | null;
  clearAuthError: () => void;

  // Dietary & Allergens
  dietaryPreferences: DietaryOption[];
  allergenExclusions: AllergenOption[];
  toggleDietaryPreference: (opt: DietaryOption) => void;
  toggleAllergenExclusion: (opt: AllergenOption) => void;
  setSingleDietMode: (opt: DietaryOption | 'all') => void;

  // Catalogue (with live active-store stock applied)
  baseProducts: Product[];
  products: Product[];
  categories: CategoryInfo[];
  catalogueSyncedToCloud: boolean;
  syncSeedCatalogueToFirestore: () => Promise<void>;
  upsertProduct: (product: Product) => Promise<void>;
  updateProductImage: (productId: string, imageUrl: string, persistToCloud?: boolean) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  upsertCategory: (category: CategoryInfo) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;

  // Cart, Coupon & Drawer
  cartItems: CartItem[];
  couponCode: string;
  applyCouponCode: (code: string) => { ok: boolean; message: string };
  clearCouponCode: () => void;
  cartTotals: CartTotals;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (productId: string, quantity?: number, meta?: { addedFromDish?: string; substitutedFor?: string }) => Promise<void>;
  addBulkToCart: (items: CartItem[], sourceMode?: 'ai' | 'manual') => Promise<void>;
  updateCartQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;

  // AI Dish-to-Cart & Manual Missing-Items State
  assistantMode: 'ai' | 'manual';
  setAssistantMode: (mode: 'ai' | 'manual') => void;
  manualListItems: MatchedIngredientItem[];
  setManualListItems: React.Dispatch<React.SetStateAction<MatchedIngredientItem[]>>;
  aiPromptInput: string;
  setAiPromptInput: (val: string) => void;
  aiResult: DishGenerationResult | null;
  setAiResult: React.Dispatch<React.SetStateAction<DishGenerationResult | null>>;
  aiLoading: boolean;
  aiPipelineStep: 0 | 1 | 2 | 3;
  aiError: string | null;
  runDishToCart: (
    prompt: string,
    useLocalFallback?: boolean,
    options?: { servingsOverride?: number; regionalVariant?: string; dietaryOverride?: DietaryOption[] },
  ) => Promise<void>;

  // AI Telemetry & Feedback
  aiTelemetry: AiTelemetryState;
  flagWrongAiItem: (itemId: string) => void;
  recordSubAccepted: () => void;

  // Orders & Live Delivery Tracking
  orders: OrderRecord[];
  lastPlacedOrder: OrderRecord | null;
  placeOrder: (input: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    pincode: string;
    deliverySlot: string;
    paymentMethod: 'Demo UPI' | 'Demo Card' | 'Demo COD';
  }) => Promise<{ ok: boolean; order?: OrderRecord; error?: string }>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  submitOrderReturn: (orderId: string, request: ReturnRequest) => Promise<void>;
  updateReturnStatus: (orderId: string, status: ReturnStatus) => Promise<void>;

  // Help Center & Support Tickets
  supportTickets: SupportTicket[];
  helpLinkedOrderId: string | null;
  setHelpLinkedOrderId: (orderId: string | null) => void;
  openHelpForOrder: (orderId: string) => void;
  submitSupportTicket: (input: {
    category: SupportTicketCategory;
    orderId?: string;
    subject: string;
    message: string;
  }) => Promise<SupportTicket>;

  // Toast feedback
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRoleState] = useState<AppRole>(() => {
    const stored = loadJsonStorage<string>(ROLE_KEY, 'customer');
    return stored === 'admin' ? 'admin' : 'customer';
  });
  const [activeStoreId, setActiveStoreIdState] = useState<string>(() =>
    loadJsonStorage<string>(STORE_ID_KEY, DEFAULT_DARK_STORE_ID),
  );
  const [storeInventory, setStoreInventory] = useState<StoreInventoryMap>(() =>
    loadJsonStorage<StoreInventoryMap>(
      STORE_INVENTORY_KEY,
      buildInitialStoreInventory(INITIAL_PRODUCTS),
    ),
  );

  const [page, setPage] = useState<PageId>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [detailModalProductId, setDetailModalProductId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const openProductModal = (productId: string) => {
    setDetailModalProductId(productId);
  };

  const closeProductModal = () => {
    setDetailModalProductId(null);
  };

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guestPrefs, setGuestPrefs] = useState<{
    dietaryPreferences: DietaryOption[];
    allergenExclusions: AllergenOption[];
  }>(() => loadJsonStorage(GUEST_PREFS_KEY, { dietaryPreferences: [], allergenExclusions: [] }));

  const [baseProducts, setBaseProducts] = useState<Product[]>(() => {
    const savedImgs = loadJsonStorage<Record<string, string>>(CUSTOM_IMAGES_KEY, {});
    const savedCustomProds = loadJsonStorage<Product[]>('dish2cart_custom_products_v1', []);
    const isValidOverride = (url?: string): url is string =>
      Boolean(
        url &&
          url.trim().length > 0 &&
          !isDeletedLegacyPackshot(url) &&
          !/\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(url.trim()),
      );
    const map = new Map<string, Product>();
    for (const base of INITIAL_PRODUCTS) {
      const override = savedImgs[base.id];
      map.set(
        base.id,
        isValidOverride(override)
          ? {
              ...base,
              imageUrl: override.trim(),
              image: override.trim().length <= 300 ? override.trim() : base.image,
            }
          : base,
      );
    }
    for (const custom of savedCustomProds) {
      if (REMOVED_CATALOGUE_SKU_IDS.has(custom.id)) continue;
      const override = savedImgs[custom.id];
      map.set(
        custom.id,
        isValidOverride(override)
          ? {
              ...custom,
              imageUrl: override.trim(),
              image: override.trim().length <= 300 ? override.trim() : custom.image,
            }
          : custom,
      );
    }
    return Array.from(map.values());
  });
  const [categories, setCategories] = useState<CategoryInfo[]>(INITIAL_CATEGORIES);
  const [catalogueSyncedToCloud, setCatalogueSyncedToCloud] = useState(false);

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    loadJsonStorage<CartItem[]>(GUEST_CART_KEY, []),
  );
  const [couponCode, setCouponCode] = useState<string>(() =>
    loadJsonStorage<string>(COUPON_KEY, ''),
  );
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [assistantMode, setAssistantMode] = useState<'ai' | 'manual'>('ai');
  const [manualListItems, setManualListItems] = useState<MatchedIngredientItem[]>(() =>
    loadJsonStorage<MatchedIngredientItem[]>(MANUAL_LIST_KEY, []),
  );
  const [aiPromptInput, setAiPromptInput] = useState('');
  const [aiResult, setAiResult] = useState<DishGenerationResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPipelineStep, setAiPipelineStep] = useState<0 | 1 | 2 | 3>(0);
  const [aiError, setAiError] = useState<string | null>(null);

  const [aiTelemetry, setAiTelemetry] = useState<AiTelemetryState>(() =>
    loadJsonStorage<AiTelemetryState>(TELEMETRY_KEY, buildInitialAiTelemetry()),
  );

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    const stored = loadJsonStorage<OrderRecord[] | null>(GUEST_ORDERS_KEY, null);
    return stored && stored.length > 0 ? stored : buildInitialDemoOrders();
  });
  const [lastPlacedOrder, setLastPlacedOrder] = useState<OrderRecord | null>(null);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() =>
    loadJsonStorage<SupportTicket[]>(SUPPORT_TICKETS_KEY, []),
  );
  const [helpLinkedOrderId, setHelpLinkedOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const orderProgressionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      orderProgressionTimersRef.current.forEach((id) => window.clearTimeout(id));
      orderProgressionTimersRef.current = [];
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const activeStore = useMemo(
    () => DARK_STORES.find((s) => s.id === activeStoreId) ?? DARK_STORES[0],
    [activeStoreId],
  );

  // Store-specific live stock applied over baseProducts
  const products = useMemo(
    () => applyStoreInventoryToProducts(baseProducts, storeInventory, activeStoreId),
    [baseProducts, storeInventory, activeStoreId],
  );

  const setRole = (nextRole: AppRole) => {
    setRoleState(nextRole);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setActiveStoreId = (storeId: string) => {
    setActiveStoreIdState(storeId);
    const store = DARK_STORES.find((s) => s.id === storeId);
    if (store) {
      showToast(
        store.inZone
          ? `Switched to ${store.name} (${store.etaMins} mins)`
          : `${store.name} is outside your 10-min delivery zone`,
      );
    }
  };

  const navigate = (nextPage: PageId, productId?: string) => {
    if (nextPage === 'admin') {
      setRoleState('admin');
    } else if (role !== 'customer') {
      setRoleState('customer');
    }
    if (productId) {
      setSelectedProductId(productId);
    }
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAdmin = useMemo(() => {
    if (!user) return false;
    const isBootstrapped =
      user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    return Boolean(isBootstrapped || isAdminDoc);
  }, [user, isAdminDoc]);

  const dietaryPreferences = profile?.dietaryPreferences ?? guestPrefs.dietaryPreferences;
  const allergenExclusions = profile?.allergenExclusions ?? guestPrefs.allergenExclusions;

  // Persist ecosystem state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(ROLE_KEY, JSON.stringify(role));
    } catch {
      // ignore
    }
  }, [role]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_ID_KEY, JSON.stringify(activeStoreId));
    } catch {
      // ignore
    }
  }, [activeStoreId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_INVENTORY_KEY, JSON.stringify(storeInventory));
    } catch {
      // ignore
    }
  }, [storeInventory]);

  useEffect(() => {
    try {
      localStorage.setItem(TELEMETRY_KEY, JSON.stringify(aiTelemetry));
    } catch {
      // ignore
    }
  }, [aiTelemetry]);

  useEffect(() => {
    try {
      localStorage.setItem(COUPON_KEY, JSON.stringify(couponCode));
    } catch {
      // ignore
    }
  }, [couponCode]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cartItems));
      } catch {
        // ignore storage quota
      }
    }
  }, [cartItems, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(orders));
      } catch {
        // ignore storage quota
      }
    }
  }, [orders, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(supportTickets));
      } catch {
        // ignore storage quota
      }
    }
  }, [supportTickets, user]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(guestPrefs));
    } catch {
      // ignore
    }
  }, [guestPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(MANUAL_LIST_KEY, JSON.stringify(manualListItems));
    } catch {
      // ignore
    }
  }, [manualListItems]);

  // Initial public read of products & categories from Firestore (one-shot)
  useEffect(() => {
    let active = true;
    async function loadPublicCatalogue() {
      try {
        const [prodSnap, catSnap] = await Promise.all([
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'categories')),
        ]);
        if (!active) return;

        if (!prodSnap.empty) {
          setCatalogueSyncedToCloud(true);
          const savedImgs = loadJsonStorage<Record<string, string>>(CUSTOM_IMAGES_KEY, {});
          const cloudMap = new Map<string, Product>();
          for (const base of INITIAL_PRODUCTS) cloudMap.set(base.id, base);
          prodSnap.forEach((docSnap) => {
            if (REMOVED_CATALOGUE_SKU_IDS.has(docSnap.id)) return;
            const d = docSnap.data() as Product;
            const existingBase = cloudMap.get(docSnap.id);
            const rawOverride = savedImgs[docSnap.id];
            const isValidOverride =
              rawOverride &&
              !isDeletedLegacyPackshot(rawOverride) &&
              !/\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(rawOverride);
            const overrideUrl = isValidOverride ? rawOverride.trim() : undefined;
            const isDocGenericCatBanner =
              /\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(d.image || '') ||
              /\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(d.imageUrl || '');
            const isDocLegacyDeleted = isDeletedLegacyPackshot(d.image) || isDeletedLegacyPackshot(d.imageUrl);
            const cleanDocImage = !isDocGenericCatBanner && !isDocLegacyDeleted ? d.image : undefined;
            const cleanDocImageUrl = !isDocGenericCatBanner && !isDocLegacyDeleted ? d.imageUrl : undefined;
            const resolvedImageUrl = existingBase
              ? overrideUrl || existingBase.imageUrl || cleanDocImageUrl || cleanDocImage
              : overrideUrl || cleanDocImageUrl || cleanDocImage;
            cloudMap.set(docSnap.id, {
              ...d,
              id: docSnap.id,
              imageUrl: resolvedImageUrl,
              image:
                overrideUrl && overrideUrl.length <= 300
                  ? overrideUrl
                  : existingBase?.image || cleanDocImage || d.image,
            });
          });
          setBaseProducts(Array.from(cloudMap.values()));
        }

        if (!catSnap.empty) {
          const cloudCats: CategoryInfo[] = [];
          catSnap.forEach((docSnap) => {
            const d = docSnap.data() as CategoryInfo;
            cloudCats.push({ ...d, id: docSnap.id });
          });
          cloudCats.sort((a, b) => a.displayOrder - b.displayOrder);
          setCategories(cloudCats);
        }
      } catch (err) {
        console.warn('Public catalogue fetch skipped or unavailable:', err);
      }
    }
    void loadPublicCatalogue();
    return () => {
      active = false;
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setIsAdminDoc(false);
        setProfile(null);
        setCartItems(loadJsonStorage<CartItem[]>(GUEST_CART_KEY, []));
        const storedOrders = loadJsonStorage<OrderRecord[] | null>(GUEST_ORDERS_KEY, null);
        setOrders(storedOrders && storedOrders.length > 0 ? storedOrders : buildInitialDemoOrders());
        return;
      }

      try {
        const adminDocRef = doc(db, 'admins', nextUser.uid);
        const adminSnap = await getDoc(adminDocRef);
        setIsAdminDoc(adminSnap.exists());
      } catch {
        setIsAdminDoc(false);
      }

      try {
        const profileRef = doc(db, 'users', nextUser.uid, 'private', 'profile');
        const profileSnap = await getDoc(profileRef);
        if (!profileSnap.exists()) {
          const initialProfile = {
            uid: nextUser.uid,
            displayName: nextUser.displayName || 'Dish2Cart Shopper',
            email: nextUser.email || '',
            phone: '',
            address: '',
            city: 'Bengaluru',
            pincode: '',
            dietaryPreferences: guestPrefs.dietaryPreferences,
            allergenExclusions: guestPrefs.allergenExclusions,
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, initialProfile);
        }

        const guestCart = loadJsonStorage<CartItem[]>(GUEST_CART_KEY, []);
        if (guestCart.length > 0) {
          const batch = writeBatch(db);
          for (const item of guestCart) {
            const cartRef = doc(db, 'users', nextUser.uid, 'cart', item.productId);
            batch.set(cartRef, {
              uid: nextUser.uid,
              productId: item.productId,
              quantity: Math.max(1, Math.min(99, item.quantity)),
              ...(item.addedFromDish ? { addedFromDish: item.addedFromDish.slice(0, 120) } : {}),
              ...(item.substitutedFor ? { substitutedFor: item.substitutedFor.slice(0, 120) } : {}),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          localStorage.removeItem(GUEST_CART_KEY);
        }
      } catch (err) {
        console.error('Error syncing initial user state:', err);
      }
    });

    return () => unsub();
  }, []);

  // Authenticated Firestore realtime listeners
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'products'),
        (snap) => {
          if (snap.empty) return;
          setCatalogueSyncedToCloud(true);
          const savedImgs = loadJsonStorage<Record<string, string>>(CUSTOM_IMAGES_KEY, {});
          const merged = new Map<string, Product>();
          for (const base of INITIAL_PRODUCTS) merged.set(base.id, base);
          snap.forEach((d) => {
            if (REMOVED_CATALOGUE_SKU_IDS.has(d.id)) return;
            const data = d.data() as Product;
            const existingBase = merged.get(d.id);
            const rawOverride = savedImgs[d.id];
            const isValidOverride =
              rawOverride &&
              !isDeletedLegacyPackshot(rawOverride) &&
              !/\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(rawOverride);
            const overrideUrl = isValidOverride ? rawOverride.trim() : undefined;
            const isDocGenericCatBanner =
              /\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(data.image || '') ||
              /\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)(\?|$)/i.test(data.imageUrl || '');
            const isDocLegacyDeleted = isDeletedLegacyPackshot(data.image) || isDeletedLegacyPackshot(data.imageUrl);
            const cleanDocImage = !isDocGenericCatBanner && !isDocLegacyDeleted ? data.image : undefined;
            const cleanDocImageUrl = !isDocGenericCatBanner && !isDocLegacyDeleted ? data.imageUrl : undefined;
            const resolvedImageUrl = existingBase
              ? overrideUrl || existingBase.imageUrl || cleanDocImageUrl || cleanDocImage
              : overrideUrl || cleanDocImageUrl || cleanDocImage;
            merged.set(d.id, {
              ...data,
              id: d.id,
              imageUrl: resolvedImageUrl,
              image:
                overrideUrl && overrideUrl.length <= 300
                  ? overrideUrl
                  : existingBase?.image || cleanDocImage || data.image,
            });
          });
          setBaseProducts(Array.from(merged.values()));
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'products');
        },
      ),
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'categories'),
        (snap) => {
          if (snap.empty) return;
          const list: CategoryInfo[] = [];
          snap.forEach((d) => list.push({ ...(d.data() as CategoryInfo), id: d.id }));
          list.sort((a, b) => a.displayOrder - b.displayOrder);
          setCategories(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'categories');
        },
      ),
    );

    const profilePath = `users/${user.uid}/private/profile`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', user.uid, 'private', 'profile'),
        (snap) => {
          if (!snap.exists()) return;
          const data = snap.data() as Partial<UserProfile>;
          setProfile({
            uid: user.uid,
            displayName: data.displayName || user.displayName || 'Shopper',
            email: data.email || user.email || '',
            phone: data.phone || '',
            address: data.address || '',
            city: data.city || '',
            pincode: data.pincode || '',
            dietaryPreferences: Array.isArray(data.dietaryPreferences) ? data.dietaryPreferences : [],
            allergenExclusions: Array.isArray(data.allergenExclusions) ? data.allergenExclusions : [],
          });
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, profilePath);
        },
      ),
    );

    const cartPath = `users/${user.uid}/cart`;
    const cartQuery = query(collection(db, 'users', user.uid, 'cart'), where('uid', '==', user.uid));
    unsubs.push(
      onSnapshot(
        cartQuery,
        (snap) => {
          const items: CartItem[] = [];
          snap.forEach((d) => {
            const data = d.data() as CartItem;
            items.push({
              productId: data.productId,
              quantity: data.quantity,
              addedFromDish: data.addedFromDish,
              substitutedFor: data.substitutedFor,
            });
          });
          setCartItems(items);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, cartPath);
        },
      ),
    );

    const ordersQuery = isAdmin
      ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
      : query(
          collection(db, 'orders'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
        );

    unsubs.push(
      onSnapshot(
        ordersQuery,
        (snap) => {
          const list: OrderRecord[] = [];
          snap.forEach((d) => {
            const data = d.data() as Record<string, unknown>;
            const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
            list.push({
              id: d.id,
              userId: String(data.userId || ''),
              customerName: String(data.customerName || ''),
              customerEmail: String(data.customerEmail || ''),
              customerPhone: String(data.customerPhone || ''),
              deliveryAddress: String(data.deliveryAddress || ''),
              pincode: String(data.pincode || ''),
              deliverySlot: String(data.deliverySlot || '9 mins'),
              paymentMethod:
                data.paymentMethod === 'Demo UPI'
                  ? 'Demo UPI'
                  : data.paymentMethod === 'Demo Card'
                    ? 'Demo Card'
                    : 'Demo COD',
              items: Array.isArray(data.items) ? (data.items as OrderRecord['items']) : [],
              subtotal: Number(data.subtotal || 0),
              deliveryFee: Number(data.deliveryFee || 0),
              discount: Number(data.discount || 0),
              couponCode: typeof data.couponCode === 'string' ? data.couponCode : undefined,
              couponDiscount: Number(data.couponDiscount || 0),
              refundAmount: Number(data.refundAmount || 0),
              total: Number(data.total || 0),
              status: (data.status as OrderStatus) || 'placed',
              isDemoOrder: Boolean(data.isDemoOrder ?? true),
              createdAtIso: createdAtRaw?.toDate
                ? createdAtRaw.toDate().toISOString()
                : new Date().toISOString(),
              darkStoreId: typeof data.darkStoreId === 'string' ? data.darkStoreId : DEFAULT_DARK_STORE_ID,
              darkStoreName:
                typeof data.darkStoreName === 'string'
                  ? data.darkStoreName
                  : 'Indiranagar Dark Store #01',
              orderType:
                data.orderType === 'AI Dish2Cart Order' ? 'AI Dish2Cart Order' : 'Standard Order',
              deliveryOtp: typeof data.deliveryOtp === 'string' ? data.deliveryOtp : '4829',
              slaMinutes: Number(data.slaMinutes || 9),
              riderName: typeof data.riderName === 'string' ? data.riderName : undefined,
              riderVehicle: typeof data.riderVehicle === 'string' ? data.riderVehicle : undefined,
              riderRating: typeof data.riderRating === 'number' ? data.riderRating : undefined,
              returnRequest:
                data.returnRequest && typeof data.returnRequest === 'object'
                  ? (data.returnRequest as ReturnRequest)
                  : undefined,
            });
          });
          if (list.length > 0) setOrders(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'orders');
        },
      ),
    );

    const ticketsQuery = isAdmin
      ? query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'))
      : query(
          collection(db, 'supportTickets'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
        );

    unsubs.push(
      onSnapshot(
        ticketsQuery,
        (snap) => {
          const list: SupportTicket[] = [];
          snap.forEach((d) => {
            const data = d.data() as Record<string, unknown>;
            const createdAtRaw = data.createdAt as { toDate?: () => Date } | undefined;
            list.push({
              id: d.id,
              userId: String(data.userId || ''),
              orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
              category: (data.category as SupportTicketCategory) || 'Other',
              subject: String(data.subject || ''),
              message: String(data.message || ''),
              status: (data.status as SupportTicket['status']) || 'open',
              createdAtIso: createdAtRaw?.toDate
                ? createdAtRaw.toDate().toISOString()
                : new Date().toISOString(),
            });
          });
          setSupportTickets(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'supportTickets');
        },
      ),
    );

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, user, isAdmin]);

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      showToast('Signed out');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-out failed';
      setAuthError(msg);
    }
  };

  const saveProfile = async (updates: Partial<UserProfile>) => {
    if (!user) {
      showToast('Sign in with Google to save your profile permanently.');
      return;
    }
    const next: UserProfile = {
      uid: user.uid,
      displayName: updates.displayName ?? profile?.displayName ?? user.displayName ?? 'Shopper',
      email: profile?.email ?? user.email ?? '',
      phone: updates.phone ?? profile?.phone ?? '',
      address: updates.address ?? profile?.address ?? '',
      city: updates.city ?? profile?.city ?? '',
      pincode: updates.pincode ?? profile?.pincode ?? '',
      dietaryPreferences: updates.dietaryPreferences ?? dietaryPreferences,
      allergenExclusions: updates.allergenExclusions ?? allergenExclusions,
    };
    const path = `users/${user.uid}/private/profile`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'private', 'profile'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      setProfile(next);
      showToast('Profile saved to your account');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const toggleDietaryPreference = (opt: DietaryOption) => {
    const exists = dietaryPreferences.includes(opt);
    const next = exists
      ? dietaryPreferences.filter((p) => p !== opt)
      : [...dietaryPreferences, opt];

    if (user && profile) {
      void saveProfile({ dietaryPreferences: next });
    } else {
      setGuestPrefs((prev) => ({ ...prev, dietaryPreferences: next }));
    }
  };

  const setSingleDietMode = (opt: DietaryOption | 'all') => {
    const next: DietaryOption[] = opt === 'all' ? [] : [opt];
    if (user && profile) {
      void saveProfile({ dietaryPreferences: next });
    } else {
      setGuestPrefs((prev) => ({ ...prev, dietaryPreferences: next }));
    }
  };

  const toggleAllergenExclusion = (opt: AllergenOption) => {
    const exists = allergenExclusions.includes(opt);
    const next = exists
      ? allergenExclusions.filter((a) => a !== opt)
      : [...allergenExclusions, opt];

    if (user && profile) {
      void saveProfile({ allergenExclusions: next });
    } else {
      setGuestPrefs((prev) => ({ ...prev, allergenExclusions: next }));
    }
  };

  const cartTotals = useMemo(
    () => calculateCartTotals(cartItems, products, couponCode),
    [cartItems, products, couponCode],
  );

  const applyCouponCode = (code: string): { ok: boolean; message: string } => {
    const check = validateCouponCode(code, cartTotals.subtotal);
    if (!check.valid) {
      showToast(check.message);
      return { ok: false, message: check.message };
    }
    setCouponCode(check.normalizedCode);
    showToast(check.message);
    return { ok: true, message: check.message };
  };

  const clearCouponCode = () => {
    setCouponCode('');
    showToast('Coupon removed');
  };

  const addToCart = async (
    productId: string,
    quantity = 1,
    meta?: { addedFromDish?: string; substitutedFor?: string },
  ) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    if (!product.inStock) {
      showToast(`${product.name} is currently out of stock in ${activeStore.name}.`);
      return;
    }

    const existing = cartItems.find((c) => c.productId === productId);
    const maxStock = Math.max(1, product.stockCount);
    const desiredQty = (existing?.quantity ?? 0) + quantity;
    if ((existing?.quantity ?? 0) >= maxStock) {
      showToast(`Only ${maxStock} pack(s) of ${product.name} available in ${activeStore.name}.`);
      return;
    }
    const nextQty = Math.max(1, Math.min(99, maxStock, desiredQty));

    if (user) {
      const path = `users/${user.uid}/cart/${productId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'cart', productId), {
          uid: user.uid,
          productId,
          quantity: nextQty,
          ...(meta?.addedFromDish || existing?.addedFromDish
            ? { addedFromDish: (meta?.addedFromDish || existing?.addedFromDish || '').slice(0, 120) }
            : {}),
          ...(meta?.substitutedFor || existing?.substitutedFor
            ? { substitutedFor: (meta?.substitutedFor || existing?.substitutedFor || '').slice(0, 120) }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    } else {
      setCartItems((prev) =>
        mergeCartItems(prev, [
          {
            productId,
            quantity: Math.max(1, nextQty - (existing?.quantity ?? 0)),
            addedFromDish: meta?.addedFromDish,
            substitutedFor: meta?.substitutedFor,
          },
        ]),
      );
    }
    showToast(`Added ${product.name} to cart`);
  };

  const addBulkToCart = async (itemsToAdd: CartItem[], sourceMode: 'ai' | 'manual' = 'ai') => {
    if (itemsToAdd.length === 0) return;

    if (user) {
      const merged = mergeCartItems(cartItems, itemsToAdd);
      const batch = writeBatch(db);
      for (const item of merged) {
        batch.set(doc(db, 'users', user.uid, 'cart', item.productId), {
          uid: user.uid,
          productId: item.productId,
          quantity: Math.max(1, Math.min(99, item.quantity)),
          ...(item.addedFromDish ? { addedFromDish: item.addedFromDish.slice(0, 120) } : {}),
          ...(item.substitutedFor ? { substitutedFor: item.substitutedFor.slice(0, 120) } : {}),
          updatedAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/cart`);
      }
    } else {
      setCartItems((prev) => mergeCartItems(prev, itemsToAdd));
    }

    if (sourceMode === 'ai') {
      setAiTelemetry((prev) => ({
        ...prev,
        aiItemsAccepted: prev.aiItemsAccepted + itemsToAdd.length,
        aiTimeToCartSeconds: [...prev.aiTimeToCartSeconds.slice(-15), 34 + itemsToAdd.length * 2],
      }));
    } else {
      setAiTelemetry((prev) => ({
        ...prev,
        manualTimeToCartSeconds: [...prev.manualTimeToCartSeconds.slice(-15), 145 + itemsToAdd.length * 12],
      }));
    }

    showToast(`Added ${itemsToAdd.length} ingredients to your cart`);
  };

  const updateCartQuantity = async (productId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(productId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    const maxStock = product ? Math.max(1, product.stockCount) : 99;
    if (product && quantity > maxStock) {
      showToast(`Only ${maxStock} pack(s) of ${product.name} left in ${activeStore.name}.`);
    }
    const clamped = Math.min(99, maxStock, quantity);
    if (user) {
      const existing = cartItems.find((c) => c.productId === productId);
      const path = `users/${user.uid}/cart/${productId}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'cart', productId), {
          uid: user.uid,
          productId,
          quantity: clamped,
          ...(existing?.addedFromDish ? { addedFromDish: existing.addedFromDish } : {}),
          ...(existing?.substitutedFor ? { substitutedFor: existing.substitutedFor } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      setCartItems((prev) =>
        prev.map((item) => (item.productId === productId ? { ...item, quantity: clamped } : item)),
      );
    }
  };

  const removeFromCart = async (productId: string) => {
    if (user) {
      const path = `users/${user.uid}/cart/${productId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'cart', productId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setCartItems((prev) => prev.filter((item) => item.productId !== productId));
    }
  };

  const clearCart = async () => {
    if (user) {
      const batch = writeBatch(db);
      for (const item of cartItems) {
        batch.delete(doc(db, 'users', user.uid, 'cart', item.productId));
      }
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/cart`);
      }
    } else {
      setCartItems([]);
    }
  };

  const runDishToCart = async (
    prompt: string,
    useLocalFallback = false,
    options?: { servingsOverride?: number; regionalVariant?: string; dietaryOverride?: DietaryOption[] },
  ) => {
    const rawTrimmed = prompt.trim();
    if (rawTrimmed.length < 2) {
      setAiError('Please enter at least 2 characters for a dish or ingredient.');
      return;
    }

    const activeDiet = options?.dietaryOverride ?? dietaryPreferences;
    const auto = autocorrectQuery(rawTrimmed, products);
    const trimmed = auto.wasCorrected ? auto.corrected : rawTrimmed;
    if (auto.wasCorrected) {
      showToast(`Autocorrected "${rawTrimmed}" to "${trimmed}"`);
    }

    setAiPromptInput(trimmed);
    setAiLoading(true);
    setAiPipelineStep(1);
    setAiError(null);

    const startedAt = performance.now();

    const buildLocalResult = (elapsedMs: number): DishGenerationResult => {
      const local = buildLocalRecipeFallback(trimmed, products, {
        servingsOverride: options?.servingsOverride,
        regionalVariant: options?.regionalVariant,
      });
      const matched = matchIngredientsToCatalogue(
        local.rawIngredients,
        products,
        activeDiet,
        allergenExclusions,
      );
      const mealAddons = getMealAddonsForDish(
        local.dishName,
        products,
        activeDiet,
        allergenExclusions,
      );
      return {
        dishName: local.dishName,
        servings: local.servings,
        languageDetected: local.languageDetected,
        source: 'local-fallback',
        prepNote: local.prepNote,
        ingredients: matched,
        variantPrompt: local.variantPrompt,
        selectedVariant: local.selectedVariant,
        latencyMs: elapsedMs,
        mealAddons,
      };
    };

    const recordRunTelemetry = (res: DishGenerationResult) => {
      const subsCount = res.ingredients.filter(
        (i) => i.status === 'out_of_stock' || i.status === 'restricted',
      ).length;
      setAiTelemetry((prev) => ({
        ...prev,
        sessionsRun: prev.sessionsRun + 1,
        totalLatencyMs: prev.totalLatencyMs + (res.latencyMs ?? 850),
        aiItemsSuggested: prev.aiItemsSuggested + res.ingredients.length,
        subsOffered: prev.subsOffered + subsCount,
      }));
    };

    // Fast visual 3-stage pipeline steps (<1.2s total)
    await new Promise((r) => setTimeout(r, 220));
    setAiPipelineStep(2);
    await new Promise((r) => setTimeout(r, 240));
    setAiPipelineStep(3);

    if (useLocalFallback || options?.regionalVariant || options?.servingsOverride) {
      await new Promise((r) => setTimeout(r, 180));
      const elapsed = Math.round(performance.now() - startedAt);
      const result = buildLocalResult(elapsed);
      setAiResult(result);
      recordRunTelemetry(result);
      setAiLoading(false);
      setAiPipelineStep(0);
      return;
    }

    const controller = new AbortController();
    // Allow live Gemini 2.5 Flash plenty of time while falling back cleanly if offline/unconfigured
    const timer = window.setTimeout(() => controller.abort(), 6500);

    try {
      const response = await fetch('/api/ai/dish-to-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: trimmed,
          dietaryFilters: activeDiet,
          allergenExclusions,
          catalogue: products,
          useLocalFallback,
        }),
      });

      const parsed = await readApiResponseJson<DishGenerationResult & { error?: string }>(
        response,
      );

      const elapsed = Math.round(performance.now() - startedAt);
      if (!parsed.okJson || !parsed.data || !response.ok) {
        const result = buildLocalResult(elapsed);
        setAiResult(result);
        recordRunTelemetry(result);
        return;
      }

      const localFallbackMeta = buildLocalRecipeFallback(trimmed, products);
      const enrichedResult: DishGenerationResult = {
        ...parsed.data,
        latencyMs: elapsed,
        variantPrompt: localFallbackMeta.variantPrompt,
        selectedVariant: localFallbackMeta.selectedVariant,
        mealAddons: getMealAddonsForDish(
          parsed.data.dishName,
          products,
          activeDiet,
          allergenExclusions,
        ),
      };
      setAiResult(enrichedResult);
      recordRunTelemetry(enrichedResult);
    } catch {
      const elapsed = Math.round(performance.now() - startedAt);
      const result = buildLocalResult(elapsed);
      setAiResult(result);
      recordRunTelemetry(result);
    } finally {
      window.clearTimeout(timer);
      setAiLoading(false);
      setAiPipelineStep(0);
    }
  };

  const flagWrongAiItem = (itemId: string) => {
    setAiResult((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ingredients: prev.ingredients.map((ing) =>
          ing.id === itemId ? { ...ing, wrongItemFlagged: !ing.wrongItemFlagged } : ing,
        ),
      };
    });
    setAiTelemetry((prev) => ({
      ...prev,
      wrongItemFlags: prev.wrongItemFlags + 1,
    }));
    showToast('Flagged item for AI precision review. Pick an alternative SKU anytime.');
  };

  const recordSubAccepted = () => {
    setAiTelemetry((prev) => ({
      ...prev,
      subsAccepted: prev.subsAccepted + 1,
    }));
  };

  const updateStoreStock = (
    storeId: string,
    productId: string,
    stockCount: number,
    inStock?: boolean,
  ) => {
    const clamped = Math.max(0, Math.round(stockCount));
    const nextInStock = typeof inStock === 'boolean' ? inStock && clamped > 0 : clamped > 0;
    setStoreInventory((prev) => ({
      ...prev,
      [storeId]: {
        ...(prev[storeId] ?? {}),
        [productId]: {
          stockCount: nextInStock ? clamped : 0,
          inStock: nextInStock,
        },
      },
    }));
  };

  const toFirestoreProductPayload = (prod: Product) => ({
    id: prod.id,
    name: prod.name,
    brand: prod.brand,
    category: prod.category,
    price: prod.price,
    mrp: prod.mrp,
    unit: prod.unit,
    inStock: prod.inStock,
    stockCount: prod.stockCount,
    image: prod.image,
    ...(prod.imageUrl ? { imageUrl: prod.imageUrl } : {}),
    description: prod.description,
    tags: prod.tags,
    dietary: prod.dietary,
    allergens: prod.allergens,
    ...(prod.highlights ? { highlights: prod.highlights } : {}),
    substituteIds: prod.substituteIds,
    ...(prod.rackLocation ? { rackLocation: prod.rackLocation } : {}),
    updatedAt: serverTimestamp(),
  });

  const syncSeedCatalogueToFirestore = async () => {
    if (!isAdmin) {
      showToast('Admin Google Sign-In required to sync catalogue to Firestore.');
      return;
    }

    try {
      const batch = writeBatch(db);
      for (const cat of categories) {
        batch.set(doc(db, 'categories', cat.id), {
          ...cat,
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of baseProducts) {
        batch.set(doc(db, 'products', prod.id), toFirestoreProductPayload(prod));
      }
      for (const removedId of REMOVED_CATALOGUE_SKU_IDS) {
        batch.delete(doc(db, 'products', removedId));
      }
      await batch.commit();
      setCatalogueSyncedToCloud(true);
      showToast(`Synced ${baseProducts.length} products and ${categories.length} categories to Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  const persistCustomImagesMap = (productId: string, imageUrl: string) => {
    try {
      const current = loadJsonStorage<Record<string, string>>(CUSTOM_IMAGES_KEY, {});
      current[productId] = imageUrl;
      localStorage.setItem(CUSTOM_IMAGES_KEY, JSON.stringify(current));
    } catch {
      // ignore storage errors
    }
  };

  const persistCustomProductsList = (nextBaseProducts: Product[]) => {
    try {
      const builtInIds = new Set(INITIAL_PRODUCTS.map((p) => p.id));
      const customOnly = nextBaseProducts.filter((p) => !builtInIds.has(p.id));
      localStorage.setItem('dish2cart_custom_products_v1', JSON.stringify(customOnly));
    } catch {
      // ignore storage errors
    }
  };

  const updateProductImage = async (
    productId: string,
    imageUrl: string,
    persistToCloud = true,
  ) => {
    const cleanUrl = imageUrl.trim();
    if (!cleanUrl) return;
    persistCustomImagesMap(productId, cleanUrl);
    try {
      localStorage.setItem(`dish2cart_custom_img_v1:${productId}`, cleanUrl);
    } catch {
      // ignore
    }

    let updatedTarget: Product | null = null;
    setBaseProducts((prev) => {
      const next = prev.map((p) => {
        if (p.id !== productId) return p;
        updatedTarget = {
          ...p,
          imageUrl: cleanUrl,
          image: cleanUrl.length <= 300 ? cleanUrl : p.image,
        };
        return updatedTarget;
      });
      persistCustomProductsList(next);
      return next;
    });

    if (persistToCloud && isAdmin && updatedTarget) {
      try {
        await setDoc(doc(db, 'products', productId), toFirestoreProductPayload(updatedTarget));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `products/${productId}`);
      }
    }
  };

  useEffect(() => {
    const onResolved = (evt: Event) => {
      const detail = (evt as CustomEvent<{ productId?: string; imageUrl?: string }>).detail;
      if (!detail?.productId || !detail?.imageUrl) return;
      if (PRODUCT_IMAGE_MAP[detail.productId]) return;
      const matchesCatalog = baseProducts.some((p) => p.id === detail.productId);
      if (!matchesCatalog) return;
      const target = baseProducts.find((p) => p.id === detail.productId);
      if (target && target.imageUrl === detail.imageUrl) return;
      void updateProductImage(detail.productId, detail.imageUrl, false);
    };
    window.addEventListener('dish2cart:image-resolved', onResolved);
    return () => window.removeEventListener('dish2cart:image-resolved', onResolved);
  }, [baseProducts]);

  const upsertProduct = async (product: Product) => {
    updateStoreStock(activeStoreId, product.id, product.stockCount, product.inStock);
    const hasExplicitPhoto = Boolean(
      (product.imageUrl && product.imageUrl.trim()) ||
        (product.image && !/\/cat_[a-z0-9_]+\.(jpg|jpeg|png|webp)/i.test(product.image)),
    );

    let finalProduct: Product = hasExplicitPhoto
      ? product
      : {
          ...product,
          image: '',
          imageUrl: undefined,
        };

    if (!hasExplicitPhoto) {
      let resolvedUrl = '';
      try {
        const res = await fetch('/api/product-image/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: product.id,
            name: product.name,
            brand: product.brand,
            category: product.category,
            unit: product.unit,
            searchQuery: product.searchQuery,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { imageUrl?: string | null };
          if (data.imageUrl) {
            resolvedUrl = data.imageUrl;
          }
        }
      } catch {
        // fallback to direct resolver below
      }

      if (!resolvedUrl) {
        try {
          const direct = await resolveProductImage({
            id: product.id,
            name: product.name,
            brand: product.brand,
            category: product.category,
          });
          if (direct.verified && direct.imageUrl) {
            resolvedUrl = direct.imageUrl;
          }
        } catch {
          // non-blocking: ProductImage component renders verified category placeholder
        }
      }

      if (resolvedUrl) {
        finalProduct = {
          ...product,
          imageUrl: resolvedUrl,
          image: resolvedUrl.length <= 300 ? resolvedUrl : product.image,
        };
      }
    }

    if (finalProduct.imageUrl) {
      persistCustomImagesMap(finalProduct.id, finalProduct.imageUrl);
      try {
        localStorage.setItem(`dish2cart_custom_img_v1:${finalProduct.id}`, finalProduct.imageUrl);
      } catch {
        // ignore
      }
    }

    setBaseProducts((prev) => {
      const exists = prev.some((p) => p.id === finalProduct.id);
      const next = exists
        ? prev.map((p) => (p.id === finalProduct.id ? finalProduct : p))
        : [finalProduct, ...prev];
      persistCustomProductsList(next);
      return next;
    });

    if (isAdmin) {
      const path = `products/${finalProduct.id}`;
      try {
        await setDoc(doc(db, 'products', finalProduct.id), toFirestoreProductPayload(finalProduct));
        showToast(`Saved "${finalProduct.name}" to Firestore`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    } else {
      showToast(`Updated "${finalProduct.name}" in ${activeStore.name}`);
    }
  };

  const deleteProduct = async (productId: string) => {
    setBaseProducts((prev) => {
      const next = prev.filter((p) => p.id !== productId);
      persistCustomProductsList(next);
      return next;
    });
    if (isAdmin) {
      const path = `products/${productId}`;
      try {
        await deleteDoc(doc(db, 'products', productId));
        showToast('Product deleted from Firestore');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      showToast('Product removed in session preview');
    }
  };

  const upsertCategory = async (category: CategoryInfo) => {
    if (isAdmin) {
      const path = `categories/${category.id}`;
      try {
        await setDoc(doc(db, 'categories', category.id), {
          ...category,
          updatedAt: serverTimestamp(),
        });
        showToast(`Saved category "${category.name}" to Firestore`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    } else {
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === category.id);
        const updated = exists
          ? prev.map((c) => (c.id === category.id ? category : c))
          : [...prev, category];
        return updated.sort((a, b) => a.displayOrder - b.displayOrder);
      });
      showToast(`Saved category "${category.name}" in session preview`);
    }
  };

  const deleteCategory = async (categoryId: string) => {
    if (isAdmin) {
      const path = `categories/${categoryId}`;
      try {
        await deleteDoc(doc(db, 'categories', categoryId));
        showToast('Category deleted from Firestore');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    } else {
      setCategories((prev) => prev.filter((c) => c.id !== categoryId));
      showToast('Category removed in session preview');
    }
  };

  const placeOrder: AppContextValue['placeOrder'] = async (input) => {
    if (!activeStore.inZone) {
      return {
        ok: false,
        error: `${activeStore.name} is outside our 10-minute delivery zone. Switch to Indiranagar #01 or Koramangala #02 to checkout.`,
      };
    }

    try {
      const response = await fetch('/api/orders/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          couponCode,
          items: cartItems,
          catalogue: products,
        }),
      });
      const parsed = await readApiResponseJson<{
        error?: string;
        orderId?: string;
        items?: OrderRecord['items'];
        subtotal?: number;
        deliveryFee?: number;
        discount?: number;
        couponCode?: string | null;
        couponDiscount?: number;
        total?: number;
      }>(response);
      if (!parsed.okJson || !parsed.data) {
        return { ok: false, error: parsed.errorText || 'Order validation service returned an unexpected response.' };
      }
      const data = parsed.data;
      if (!response.ok) {
        return { ok: false, error: data?.error || 'Order validation failed.' };
      }

      const orderId = String(data.orderId);
      const otp = generateFourDigitOtp();
      const isAiOrder = cartItems.some((c) => Boolean(c.addedFromDish && c.addedFromDish !== 'Manual Missing Items'));

      const enrichedItems = sortOrderItemsByRack(
        (data.items ?? []).map((item) => {
          const prod = products.find((p) => p.id === item.productId);
          return {
            ...item,
            rackLocation: prod?.rackLocation || 'Aisle A1 - Rack 1',
            pickStatus: 'pending' as PickerItemStatus,
          };
        }),
      );

      const orderRecord: OrderRecord = {
        id: orderId,
        userId: user?.uid || 'guest_session',
        customerName: input.customerName.trim(),
        customerEmail: user?.email || 'guest@dish2cart.local',
        customerPhone: input.customerPhone.trim(),
        deliveryAddress: input.deliveryAddress.trim(),
        pincode: input.pincode.trim(),
        deliverySlot: input.deliverySlot,
        paymentMethod: input.paymentMethod,
        items: enrichedItems,
        subtotal: data.subtotal ?? 0,
        deliveryFee: data.deliveryFee ?? 0,
        discount: data.discount ?? 0,
        couponCode: data.couponCode ?? undefined,
        couponDiscount: data.couponDiscount ?? 0,
        refundAmount: 0,
        total: data.total ?? 0,
        status: 'placed',
        isDemoOrder: true,
        createdAtIso: new Date().toISOString(),
        darkStoreId: activeStore.id,
        darkStoreName: activeStore.name,
        orderType: isAiOrder ? 'AI Dish2Cart Order' : 'Standard Order',
        deliveryOtp: otp,
        riderAssigned: false,
        riderPickedUp: false,
        riderDistanceKm: activeStore.distanceKm,
        riderPayout: Math.round(35 + activeStore.distanceKm * 8),
        slaMinutes: activeStore.etaMins ?? 10,
        riderName: 'Karthik Gowda',
        riderVehicle: 'TVS iQube EV · KA-03-EV-4821',
        riderRating: 4.9,
      };

      // Deduct live dark-store stock immediately
      setStoreInventory((prev) => {
        const currentStore = { ...(prev[activeStoreId] ?? {}) };
        for (const item of cartItems) {
          const prod = products.find((p) => p.id === item.productId);
          const curCount = currentStore[item.productId]?.stockCount ?? prod?.stockCount ?? 10;
          const nextCount = Math.max(0, curCount - item.quantity);
          currentStore[item.productId] = {
            stockCount: nextCount,
            inStock: nextCount > 0,
          };
        }
        return {
          ...prev,
          [activeStoreId]: currentStore,
        };
      });

      if (user) {
        const path = `orders/${orderId}`;
        try {
          await setDoc(doc(db, 'orders', orderId), {
            id: orderRecord.id,
            userId: orderRecord.userId,
            customerName: orderRecord.customerName,
            customerEmail: orderRecord.customerEmail,
            customerPhone: orderRecord.customerPhone,
            deliveryAddress: orderRecord.deliveryAddress,
            pincode: orderRecord.pincode,
            deliverySlot: orderRecord.deliverySlot,
            paymentMethod: orderRecord.paymentMethod,
            items: orderRecord.items,
            subtotal: orderRecord.subtotal,
            deliveryFee: orderRecord.deliveryFee,
            discount: orderRecord.discount,
            couponCode: orderRecord.couponCode ?? null,
            couponDiscount: orderRecord.couponDiscount ?? 0,
            refundAmount: 0,
            total: orderRecord.total,
            status: 'placed',
            isDemoOrder: true,
            darkStoreId: orderRecord.darkStoreId,
            darkStoreName: orderRecord.darkStoreName,
            orderType: orderRecord.orderType,
            deliveryOtp: orderRecord.deliveryOtp,
            slaMinutes: orderRecord.slaMinutes,
            riderName: orderRecord.riderName,
            riderVehicle: orderRecord.riderVehicle,
            riderRating: orderRecord.riderRating,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setOrders((prev) => [orderRecord, ...prev]);
      }

      setLastPlacedOrder(orderRecord);
      setCouponCode('');
      await clearCart();
      showToast(`Order #${orderId} confirmed at ${activeStore.name}! Delivery OTP: ${otp}`);

      // Simulate Blinkit-style automatic order progression for end-user live tracking
      const progressionSteps: Array<{ delayMs: number; nextStatus: OrderStatus }> = [
        { delayMs: 4000, nextStatus: 'picking' },
        { delayMs: 8000, nextStatus: 'packed_ready' },
        { delayMs: 12000, nextStatus: 'out_for_delivery' },
        { delayMs: 20000, nextStatus: 'delivered' },
      ];
      for (const step of progressionSteps) {
        const timerId = window.setTimeout(() => {
          const advanceOrder = (prevOrder: OrderRecord): OrderRecord => {
            if (prevOrder.id !== orderId || prevOrder.status === 'cancelled' || prevOrder.status === 'delivered') {
              return prevOrder;
            }
            return {
              ...prevOrder,
              status: step.nextStatus,
              riderAssigned: step.nextStatus === 'out_for_delivery' || step.nextStatus === 'delivered' ? true : prevOrder.riderAssigned,
              riderPickedUp: step.nextStatus === 'out_for_delivery' || step.nextStatus === 'delivered' ? true : prevOrder.riderPickedUp,
              items:
                step.nextStatus === 'packed_ready' || step.nextStatus === 'out_for_delivery' || step.nextStatus === 'delivered'
                  ? prevOrder.items.map((it) => ({ ...it, pickStatus: it.pickStatus === 'out_of_stock' ? 'out_of_stock' : 'picked' }))
                  : prevOrder.items,
            };
          };
          setOrders((prev) => prev.map(advanceOrder));
          setLastPlacedOrder((prev) => (prev ? advanceOrder(prev) : prev));
        }, step.delayMs);
        orderProgressionTimersRef.current.push(timerId);
      }

      return { ok: true, order: orderRecord };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to place order right now.',
      };
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    if (lastPlacedOrder?.id === orderId) {
      setLastPlacedOrder((prev) => (prev ? { ...prev, status } : prev));
    }
    if (user) {
      const path = `orders/${orderId}`;
      try {
        await setDoc(
          doc(db, 'orders', orderId),
          { status, updatedAt: serverTimestamp() },
          { merge: true },
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
    showToast(`Order ${orderId} updated to ${status.replace(/_/g, ' ')}`);
  };

  const submitOrderReturn = async (orderId: string, request: ReturnRequest) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, returnRequest: request } : o)),
    );
    if (lastPlacedOrder?.id === orderId) {
      setLastPlacedOrder((prev) => (prev ? { ...prev, returnRequest: request } : prev));
    }
    if (user) {
      const path = `orders/${orderId}`;
      try {
        await setDoc(
          doc(db, 'orders', orderId),
          { returnRequest: request, updatedAt: serverTimestamp() },
          { merge: true },
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
    showToast(`Return requested for #${orderId} · Est. refund ₹${request.refundAmount}`);
  };

  const updateReturnStatus = async (orderId: string, status: ReturnStatus) => {
    let nextReturn: ReturnRequest | undefined;
    let nextRefundAmount: number | undefined;
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId || !o.returnRequest) return o;
        nextReturn = { ...o.returnRequest, status };
        nextRefundAmount = status === 'refunded' ? nextReturn.refundAmount : o.refundAmount;
        return {
          ...o,
          returnRequest: nextReturn,
          refundAmount: nextRefundAmount,
        };
      }),
    );
    if (lastPlacedOrder?.id === orderId && lastPlacedOrder.returnRequest) {
      const updatedRet = { ...lastPlacedOrder.returnRequest, status };
      setLastPlacedOrder((prev) =>
        prev
          ? {
              ...prev,
              returnRequest: updatedRet,
              refundAmount: status === 'refunded' ? updatedRet.refundAmount : prev.refundAmount,
            }
          : prev,
      );
    }
    if (user && nextReturn) {
      const path = `orders/${orderId}`;
      try {
        const payload: Record<string, unknown> = {
          returnRequest: nextReturn,
          updatedAt: serverTimestamp(),
        };
        if (typeof nextRefundAmount === 'number') {
          payload.refundAmount = nextRefundAmount;
        }
        await setDoc(doc(db, 'orders', orderId), payload, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
    showToast(`Return status for #${orderId} updated to ${status.replace(/_/g, ' ')}`);
  };

  const openHelpForOrder = (orderId: string) => {
    setHelpLinkedOrderId(orderId);
    navigate('help');
  };

  const submitSupportTicket = async (input: {
    category: SupportTicketCategory;
    orderId?: string;
    subject: string;
    message: string;
  }): Promise<SupportTicket> => {
    const id = `TKT_${Date.now().toString(36).toUpperCase()}`;
    const ticket: SupportTicket = {
      id,
      userId: user?.uid || 'guest_session',
      orderId: input.orderId?.trim() || undefined,
      category: input.category,
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: 'open',
      createdAtIso: new Date().toISOString(),
    };
    if (user) {
      const path = `supportTickets/${id}`;
      try {
        await setDoc(doc(db, 'supportTickets', id), {
          id: ticket.id,
          userId: ticket.userId,
          orderId: ticket.orderId ?? null,
          category: ticket.category,
          subject: ticket.subject,
          message: ticket.message,
          status: ticket.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    } else {
      setSupportTickets((prev) => [ticket, ...prev]);
    }
    showToast(`Support ticket #${id} raised. Our team usually replies under 5 mins.`);
    return ticket;
  };

  const resetDemoData = () => {
    orderProgressionTimersRef.current.forEach((id) => window.clearTimeout(id));
    orderProgressionTimersRef.current = [];
    const keysToRemove = [
      GUEST_CART_KEY,
      GUEST_ORDERS_KEY,
      GUEST_PREFS_KEY,
      MANUAL_LIST_KEY,
      STORE_ID_KEY,
      STORE_INVENTORY_KEY,
      TELEMETRY_KEY,
      COUPON_KEY,
      ROLE_KEY,
      CUSTOM_IMAGES_KEY,
      SUPPORT_TICKETS_KEY,
      'dish2cart_custom_products_v1',
    ];
    for (const key of keysToRemove) {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    }
    setActiveStoreIdState(DEFAULT_DARK_STORE_ID);
    setBaseProducts(INITIAL_PRODUCTS);
    setCategories(INITIAL_CATEGORIES);
    setStoreInventory(buildInitialStoreInventory(INITIAL_PRODUCTS));
    setCartItems([]);
    setCouponCode('');
    setManualListItems([]);
    setAiResult(null);
    setAiPromptInput('');
    setAiError(null);
    setGuestPrefs({ dietaryPreferences: [], allergenExclusions: [] });
    setOrders(buildInitialDemoOrders());
    setLastPlacedOrder(null);
    setSupportTickets([]);
    setHelpLinkedOrderId(null);
    setAiTelemetry(buildInitialAiTelemetry());
    setRoleState('customer');
    setPage('home');
    showToast('Demo data reset to fresh Indiranagar Dark Store #01 defaults');
  };

  const value: AppContextValue = {
    role,
    setRole,
    darkStores: DARK_STORES,
    activeStoreId,
    activeStore,
    setActiveStoreId,
    storeInventory,
    updateStoreStock,
    resetDemoData,
    page,
    navigate,
    selectedProductId,
    setSelectedProductId,
    detailModalProductId,
    openProductModal,
    closeProductModal,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    authReady,
    user,
    isAdmin,
    profile,
    loginWithGoogle,
    logout,
    saveProfile,
    authError,
    clearAuthError: () => setAuthError(null),
    dietaryPreferences,
    allergenExclusions,
    toggleDietaryPreference,
    toggleAllergenExclusion,
    setSingleDietMode,
    baseProducts,
    products,
    categories,
    catalogueSyncedToCloud,
    syncSeedCatalogueToFirestore,
    upsertProduct,
    updateProductImage,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    cartItems,
    couponCode,
    applyCouponCode,
    clearCouponCode,
    cartTotals,
    cartDrawerOpen,
    setCartDrawerOpen,
    addToCart,
    addBulkToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    assistantMode,
    setAssistantMode,
    manualListItems,
    setManualListItems,
    aiPromptInput,
    setAiPromptInput,
    aiResult,
    setAiResult,
    aiLoading,
    aiPipelineStep,
    aiError,
    runDishToCart,
    aiTelemetry,
    flagWrongAiItem,
    recordSubAccepted,
    orders,
    lastPlacedOrder,
    placeOrder,
    updateOrderStatus,
    submitOrderReturn,
    updateReturnStatus,
    supportTickets,
    helpLinkedOrderId,
    setHelpLinkedOrderId,
    openHelpForOrder,
    submitSupportTicket,
    toastMessage,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
