import type {
  AiTelemetryState,
  DarkStore,
  OrderRecord,
  Product,
  RiderState,
  StoreInventoryMap,
} from '../types.ts';
import { PACKSHOT_IMAGES } from './catalogue.ts';

export const DARK_STORES: DarkStore[] = [
  {
    id: 'store_indiranagar',
    code: 'DS-01',
    name: 'Indiranagar, Bengaluru',
    area: '100 Feet Road, Indiranagar',
    etaMins: 9,
    inZone: true,
    distanceKm: 1.6,
    statusLabel: 'Indiranagar, Bengaluru · 9 mins',
  },
  {
    id: 'store_koramangala',
    code: 'DS-02',
    name: 'Koramangala, Bengaluru',
    area: '4th Block, Koramangala',
    etaMins: 12,
    inZone: true,
    distanceKm: 2.4,
    statusLabel: 'Koramangala, Bengaluru · 12 mins',
  },
  {
    id: 'store_whitefield',
    code: 'DS-03',
    name: 'Whitefield, Bengaluru',
    area: 'ITPL Main Road, Whitefield',
    etaMins: null,
    inZone: false,
    distanceKm: 11.4,
    statusLabel: 'Whitefield, Bengaluru · Out of Zone',
  },
];

export const DEFAULT_DARK_STORE_ID = 'store_indiranagar';

export function buildInitialStoreInventory(products: Product[]): StoreInventoryMap {
  const map: StoreInventoryMap = {
    store_indiranagar: {},
    store_koramangala: {},
    store_whitefield: {},
  };

  for (const prod of products) {
    // Store #01 (Indiranagar): Fresh Coriander & Mint and Kashmiri Saffron & Malai Paneer OOS to demonstrate live Smart Swaps
    const oosInStore1 =
      prod.id === 'prod_coriander_mint' ||
      prod.id === 'prod_malai_paneer' ||
      prod.id === 'prod_kashmiri_saffron' ||
      prod.id === 'prod_royal_basmati';

    const lowInStore1 = prod.id === 'prod_trail_mix' || prod.id === 'prod_mutton_curry';
    const store1Count = oosInStore1 ? 0 : lowInStore1 ? 4 : Math.max(8, prod.stockCount);

    map.store_indiranagar[prod.id] = {
      stockCount: store1Count,
      inStock: store1Count > 0,
    };

    // Store #02 (Koramangala): Coriander is in stock, while Creamy Curd & Green Capsicum are OOS
    const oosInStore2 =
      prod.id === 'prod_creamy_curd' ||
      prod.id === 'prod_green_capsicum' ||
      prod.id === 'prod_royal_basmati';
    const store2Count = oosInStore2 ? 0 : Math.max(6, Math.round(prod.stockCount * 0.85));

    map.store_koramangala[prod.id] = {
      stockCount: store2Count,
      inStock: store2Count > 0,
    };

    // Store #03 (Whitefield): Out of zone reference stock
    map.store_whitefield[prod.id] = {
      stockCount: Math.max(5, Math.round(prod.stockCount * 0.7)),
      inStock: prod.stockCount > 0,
    };
  }

  return map;
}

export function applyStoreInventoryToProducts(
  baseProducts: Product[],
  inventory: StoreInventoryMap,
  storeId: string,
): Product[] {
  const storeStock = inventory[storeId];
  if (!storeStock) return baseProducts;

  return baseProducts.map((prod) => {
    const entry = storeStock[prod.id];
    if (!entry) return prod;
    return {
      ...prod,
      stockCount: entry.stockCount,
      inStock: entry.inStock && entry.stockCount > 0,
    };
  });
}

export function buildInitialAiTelemetry(): AiTelemetryState {
  return {
    sessionsRun: 14,
    totalLatencyMs: 16240, // ~1.16s avg (<1.8s target)
    aiItemsSuggested: 112,
    aiItemsAccepted: 98, // ~87.5% (>82% target)
    wrongItemFlags: 4, // ~96.4% precision (>95% target)
    subsOffered: 18,
    subsAccepted: 15, // ~83.3%
    aiTimeToCartSeconds: [42, 51, 38, 64, 47],
    manualTimeToCartSeconds: [195, 230, 178, 212],
  };
}

export function buildInitialRiderState(): RiderState {
  return {
    isOnline: true,
    riderName: 'Karthik Gowda',
    vehicleLabel: 'TVS iQube EV · KA-03-EV-4821',
    earningsToday: 425,
    completedDeliveries: 7,
    activeOrderId: null,
  };
}

export function buildInitialDemoOrders(): OrderRecord[] {
  const now = Date.now();
  return [
    {
      id: 'D2C_DEMO_104',
      userId: 'guest_session',
      customerName: 'Ananya Rao',
      customerEmail: 'ananya@dish2cart.local',
      customerPhone: '9845012345',
      deliveryAddress: 'Apt 304, Prestige Langleigh, 12th Main Indiranagar',
      pincode: '560038',
      deliverySlot: 'Express (9 mins)',
      paymentMethod: 'Demo UPI',
      items: [
        {
          productId: 'prod_daawat_basmati',
          name: 'Daawat Rozana Super Basmati Rice',
          brand: 'Daawat',
          unit: '1 kg',
          price: 148,
          quantity: 1,
          image: PACKSHOT_IMAGES.daawatBasmati,
          rackLocation: 'Aisle G1 - Rack 1',
          pickStatus: 'pending',
        },
        {
          productId: 'prod_creamy_curd',
          name: 'Creamy Set Dahi (Yogurt)',
          brand: 'Mother Dairy',
          unit: '400 g',
          price: 46,
          quantity: 1,
          image: PACKSHOT_IMAGES.motherDairyDahi,
          rackLocation: 'Chiller C1 - Rack 2',
          pickStatus: 'pending',
        },
        {
          productId: 'prod_biryani_masala',
          name: 'Catch Hyderabadi Biryani Masala',
          brand: 'Catch',
          unit: '50 g',
          price: 64,
          quantity: 1,
          image: PACKSHOT_IMAGES.catchBiryani,
          rackLocation: 'Aisle S1 - Rack 3',
          pickStatus: 'pending',
        },
      ],
      subtotal: 258,
      deliveryFee: 29,
      discount: 35,
      couponCode: 'FIRST50',
      couponDiscount: 50,
      refundAmount: 0,
      total: 237,
      status: 'out_for_delivery',
      isDemoOrder: true,
      createdAtIso: new Date(now - 210 * 1000).toISOString(),
      darkStoreId: 'store_indiranagar',
      darkStoreName: 'Indiranagar, Bengaluru',
      orderType: 'AI Dish2Cart Order',
      deliveryOtp: '4829',
      riderAssigned: true,
      riderPickedUp: true,
      riderName: 'Karthik Gowda',
      riderVehicle: 'TVS iQube EV · KA-03-EV-4821',
      riderRating: 4.9,
      riderDistanceKm: 1.6,
      riderPayout: 48,
      slaMinutes: 9,
    },
    {
      id: 'D2C_DEMO_103',
      userId: 'guest_session',
      customerName: 'Rohan Kulkarni',
      customerEmail: 'rohan@dish2cart.local',
      customerPhone: '9900112233',
      deliveryAddress: '18, 6th Cross, HAL 2nd Stage, Indiranagar',
      pincode: '560038',
      deliverySlot: 'Express (9 mins)',
      paymentMethod: 'Demo Card',
      items: [
        {
          productId: 'prod_artisanal_paneer',
          name: 'Mother Dairy Soft Paneer Block',
          brand: 'Mother Dairy',
          unit: '200 g',
          price: 102,
          quantity: 2,
          image: PACKSHOT_IMAGES.motherDairyPaneer,
          rackLocation: 'Chiller C1 - Rack 1',
          pickStatus: 'picked',
        },
        {
          productId: 'prod_vine_tomatoes',
          name: 'Vine Ripened Tomatoes (Tamatar)',
          brand: 'FarmFresh',
          unit: '500 g',
          price: 34,
          quantity: 1,
          image: PACKSHOT_IMAGES.vineTomatoes,
          rackLocation: 'Aisle A1 - Rack 2',
          pickStatus: 'picked',
        },
        {
          productId: 'prod_table_butter',
          name: 'Amul Pasteurised Butter',
          brand: 'Amul',
          unit: '100 g',
          price: 58,
          quantity: 1,
          image: PACKSHOT_IMAGES.amulButter,
          rackLocation: 'Chiller C1 - Rack 3',
          pickStatus: 'picked',
        },
      ],
      subtotal: 296,
      deliveryFee: 29,
      discount: 26,
      couponDiscount: 0,
      refundAmount: 0,
      total: 325,
      status: 'packed_ready',
      isDemoOrder: true,
      createdAtIso: new Date(now - 310 * 1000).toISOString(),
      darkStoreId: 'store_indiranagar',
      darkStoreName: 'Indiranagar, Bengaluru',
      orderType: 'Standard Order',
      deliveryOtp: '7314',
      riderAssigned: true,
      riderPickedUp: false,
      riderName: 'Suresh Nair',
      riderVehicle: 'Ather 450X · KA-01-EV-9023',
      riderRating: 4.8,
      riderDistanceKm: 1.9,
      riderPayout: 52,
      slaMinutes: 9,
    },
    {
      id: 'D2C_DEMO_102',
      userId: 'guest_session',
      customerName: 'Ananya Rao',
      customerEmail: 'ananya@dish2cart.local',
      customerPhone: '9845012345',
      deliveryAddress: 'Apt 304, Prestige Langleigh, 12th Main Indiranagar',
      pincode: '560038',
      deliverySlot: 'Express (9 mins)',
      paymentMethod: 'Demo UPI',
      items: [
        {
          productId: 'prod_fresh_milk',
          name: 'Amul Taaza Toned Fresh Milk',
          brand: 'Amul',
          unit: '1 L',
          price: 68,
          quantity: 2,
          image: PACKSHOT_IMAGES.amulMilk,
          rackLocation: 'Chiller C2 - Rack 1',
          pickStatus: 'picked',
        },
        {
          productId: 'prod_britannia_wheat_bread',
          name: 'Britannia 100% Whole Wheat Bread',
          brand: 'Britannia',
          unit: '400 g',
          price: 52,
          quantity: 1,
          image: PACKSHOT_IMAGES.britanniaBread,
          rackLocation: 'Aisle B1 - Rack 2',
          pickStatus: 'picked',
        },
        {
          productId: 'prod_kissan_jam',
          name: 'Kissan Mixed Fruit Jam',
          brand: 'Kissan',
          unit: '500 g',
          price: 165,
          quantity: 1,
          image: PACKSHOT_IMAGES.kissanJam,
          rackLocation: 'Aisle C2 - Rack 4',
          pickStatus: 'picked',
        },
      ],
      subtotal: 353,
      deliveryFee: 0,
      discount: 28,
      couponDiscount: 0,
      refundAmount: 0,
      total: 353,
      status: 'delivered',
      isDemoOrder: true,
      createdAtIso: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
      darkStoreId: 'store_indiranagar',
      darkStoreName: 'Indiranagar, Bengaluru',
      orderType: 'Standard Order',
      deliveryOtp: '6192',
      riderAssigned: true,
      riderPickedUp: true,
      riderName: 'Karthik Gowda',
      riderVehicle: 'TVS iQube EV · KA-03-EV-4821',
      riderRating: 4.9,
      riderDistanceKm: 1.6,
      riderPayout: 48,
      slaMinutes: 9,
    },
  ];
}
