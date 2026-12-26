export type AppRole = 'customer' | 'admin';

export type PageId =
  | 'home'
  | 'ai-assistant'
  | 'catalogue'
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'auth'
  | 'profile'
  | 'orders'
  | 'help'
  | 'admin';

export type DietaryOption =
  | 'vegetarian'
  | 'vegan'
  | 'jain'
  | 'gluten-free'
  | 'dairy-free'
  | 'halal';
export type AllergenOption = 'dairy' | 'nuts' | 'gluten' | 'soy';

export interface DarkStore {
  id: string;
  code: string;
  name: string;
  area: string;
  etaMins: number | null;
  inZone: boolean;
  distanceKm: number;
  statusLabel: string;
}

export interface StoreStockEntry {
  stockCount: number;
  inStock: boolean;
}

export type StoreInventoryMap = Record<string, Record<string, StoreStockEntry>>;

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  mrp: number;
  unit: string;
  inStock: boolean;
  stockCount: number;
  rackLocation?: string;
  image: string;
  imageUrl?: string;
  searchQuery?: string;
  description: string;
  tags: string[];
  highlights?: string[];
  dietary: string[];
  allergens: string[];
  substituteIds: string[];
}

export interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  image: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  addedFromDish?: string;
  substitutedFor?: string;
}

export type PickerItemStatus = 'pending' | 'picked' | 'out_of_stock';

export interface OrderItemSnapshot {
  productId: string;
  name: string;
  brand: string;
  unit: string;
  price: number;
  quantity: number;
  image: string;
  rackLocation?: string;
  pickStatus?: PickerItemStatus;
  substitutedFor?: string;
}

export type OrderStatus =
  | 'placed'
  | 'picking'
  | 'packed_ready'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type ReturnStatus =
  | 'requested'
  | 'pickup_scheduled'
  | 'picked_up'
  | 'refund_initiated'
  | 'refunded';

export interface ReturnRequestItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface ReturnRequest {
  status: ReturnStatus;
  reason: string;
  note?: string;
  refundMethod: 'Original Payment' | 'Dish2Cart Wallet';
  items: ReturnRequestItem[];
  refundAmount: number;
  requestedAtIso: string;
  pickupEtaMins?: number;
}

export type SupportTicketCategory =
  | 'Delivery & Tracking'
  | 'Returns & Refunds'
  | 'Missing or Damaged Item'
  | 'Payments & Coupons'
  | 'AI Dish-to-Cart'
  | 'Other';

export type SupportTicketStatus = 'open' | 'in_review' | 'resolved';

export interface SupportTicket {
  id: string;
  userId: string;
  customerEmail?: string;
  orderId?: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  createdAtIso: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  pincode: string;
  deliverySlot: string;
  paymentMethod: 'Demo UPI' | 'Demo Card' | 'Demo COD';
  items: OrderItemSnapshot[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  couponCode?: string;
  couponDiscount?: number;
  refundAmount?: number;
  total: number;
  status: OrderStatus;
  isDemoOrder: boolean;
  createdAtIso: string;
  darkStoreId?: string;
  darkStoreName?: string;
  orderType?: 'AI Dish2Cart Order' | 'Standard Order';
  deliveryOtp?: string;
  riderAssigned?: boolean;
  riderPickedUp?: boolean;
  riderName?: string;
  riderVehicle?: string;
  riderRating?: number;
  riderDistanceKm?: number;
  riderPayout?: number;
  slaMinutes?: number;
  returnRequest?: ReturnRequest;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  dietaryPreferences: DietaryOption[];
  allergenExclusions: AllergenOption[];
}

export interface RawRecipeIngredient {
  ingredientName: string;
  requiredQuantity: string;
  packsNeeded: number;
  searchKeywords: string[];
  essential: boolean;
  pantryFlag?: string;
  ambiguousCategory?: 'cooking_oil' | 'chilli';
}

export interface MatchedIngredientItem {
  id: string;
  ingredientName: string;
  requiredQuantity: string;
  packsNeeded: number;
  essential: boolean;
  matchedProduct: Product | null;
  status: 'available' | 'out_of_stock' | 'unmatched' | 'restricted' | 'low_confidence';
  restrictionReason?: string;
  substitutes: Product[];
  selectedSubstituteId: string | null;
  decision: 'approved' | 'pending' | 'skipped';
  matchConfidence?: number;
  lowConfidenceCandidates?: Product[];
  pantryFlag?: string;
  packMatchNote?: string;
  wrongItemFlagged?: boolean;
  brandAlternatives?: Product[];
}

export interface DishVariantOption {
  id: string;
  label: string;
  description: string;
}

export interface DishGenerationResult {
  dishName: string;
  servings: number;
  languageDetected: 'English' | 'Hinglish';
  source: 'gemini' | 'local-fallback';
  prepNote: string;
  ingredients: MatchedIngredientItem[];
  variantPrompt?: {
    question: string;
    options: DishVariantOption[];
  };
  selectedVariant?: string;
  latencyMs?: number;
  mealAddons?: Product[];
}

export interface AiTelemetryState {
  sessionsRun: number;
  totalLatencyMs: number;
  aiItemsSuggested: number;
  aiItemsAccepted: number;
  wrongItemFlags: number;
  subsOffered: number;
  subsAccepted: number;
  aiTimeToCartSeconds: number[];
  manualTimeToCartSeconds: number[];
}

export interface RiderState {
  isOnline: boolean;
  riderName: string;
  vehicleLabel: string;
  earningsToday: number;
  completedDeliveries: number;
  activeOrderId: string | null;
}
