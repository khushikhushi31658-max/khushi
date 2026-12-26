export type PackageShape =
  | 'pouch'
  | 'bottle'
  | 'jar'
  | 'can'
  | 'carton'
  | 'tub'
  | 'box'
  | 'sack'
  | 'tin'
  | 'bread'
  | 'eggtray'
  | 'meat'
  | 'produce';

export type IllustrationMotif =
  | 'onion'
  | 'tomato'
  | 'ginger_garlic'
  | 'herbs_mint'
  | 'green_chilli'
  | 'spinach'
  | 'capsicum'
  | 'potato_curry'
  | 'mango'
  | 'banana'
  | 'apple'
  | 'pomegranate'
  | 'lemon'
  | 'kiwi'
  | 'grapes'
  | 'paneer_malai'
  | 'paneer_soft'
  | 'tofu'
  | 'milk_taaza'
  | 'milk_gold'
  | 'curd'
  | 'butter'
  | 'cream'
  | 'cheese_blend'
  | 'cheese_slices'
  | 'greek_yogurt'
  | 'raita'
  | 'basmati_royal'
  | 'basmati_daawat'
  | 'sona_rice'
  | 'atta'
  | 'batter'
  | 'pasta'
  | 'dosa_mix'
  | 'toor_dal'
  | 'bread'
  | 'muesli'
  | 'oats'
  | 'garam_masala'
  | 'biryani_masala'
  | 'kashmiri_chilli'
  | 'tikhalal_chilli'
  | 'turmeric'
  | 'whole_spices'
  | 'saffron'
  | 'kevda'
  | 'jeera_rai'
  | 'oregano'
  | 'kasuri_methi'
  | 'coriander_powder'
  | 'chicken_biryani'
  | 'chicken_curry'
  | 'chicken_boneless'
  | 'eggs'
  | 'mutton'
  | 'soya_chunks'
  | 'makhana'
  | 'navratan'
  | 'bhujia'
  | 'lays'
  | 'trail_mix'
  | 'naan_parota'
  | 'gulab_jamun'
  | 'maggi'
  | 'dark_fantasy'
  | 'chai'
  | 'mango_lassi'
  | 'filter_coffee'
  | 'coconut_water'
  | 'nimbu_pani'
  | 'nescafe'
  | 'amul_kool'
  | 'coke_zero'
  | 'ghee'
  | 'mustard_oil'
  | 'sunflower_oil'
  | 'olive_oil'
  | 'cashews'
  | 'pasta_sauce'
  | 'salt_sugar'
  | 'peanut_butter'
  | 'ketchup'
  | 'good_day'
  | 'hide_seek'
  | 'cadbury_silk'
  | 'kurkure'
  | 'yippee'
  | 'red_bull'
  | 'tropicana'
  | 'bournvita'
  | 'bru_coffee'
  | 'chaas'
  | 'milkmaid'
  | 'kissan_jam'
  | 'hot_sweet'
  | 'cornflakes';

export interface SkuArtworkSpec {
  shape: PackageShape;
  bg: string;
  secondaryBg: string;
  accent: string;
  textColor: string;
  badge: string;
  headline: string;
  subline: string;
  motif: IllustrationMotif;
  backdropTint: string;
}

export const AISLE_SHOWCASE_PRODUCT_IDS: Record<string, string> = {
  Vegetables: 'prod_vine_tomatoes',
  Fruits: 'prod_alphonso_mangoes',
  Dairy: 'prod_fresh_milk',
  'Rice and grains': 'prod_daawat_basmati',
  Spices: 'prod_garam_masala',
  'Meat and poultry': 'prod_brown_eggs',
  Snacks: 'prod_dark_fantasy',
  Beverages: 'prod_coca_cola_zero',
  'Cooking essentials': 'prod_olive_oil',
};

export const SKU_ARTWORK_MAP: Record<string, SkuArtworkSpec> = {
  // 1. Vegetables (8)
  prod_red_onions: {
    shape: 'produce',
    bg: '#FDF2F8',
    secondaryBg: '#FCE7F3',
    accent: '#9D174D',
    textColor: '#500724',
    badge: 'NASHIK',
    headline: 'RED ONIONS',
    subline: 'Crisp Pyaaz',
    motif: 'onion',
    backdropTint: '#FFF5F9',
  },
  prod_vine_tomatoes: {
    shape: 'produce',
    bg: '#FEF2F2',
    secondaryBg: '#FEE2E2',
    accent: '#DC2626',
    textColor: '#7F1D1D',
    badge: 'VINE RIPE',
    headline: 'TOMATOES',
    subline: 'Juicy Tamatar',
    motif: 'tomato',
    backdropTint: '#FFF6F6',
  },
  prod_ginger_garlic: {
    shape: 'produce',
    bg: '#FEFCE8',
    secondaryBg: '#FEF3C7',
    accent: '#B45309',
    textColor: '#78350F',
    badge: 'COMBO',
    headline: 'GINGER & GARLIC',
    subline: 'Adrak · Lahsun',
    motif: 'ginger_garlic',
    backdropTint: '#FFFDF2',
  },
  prod_coriander_mint: {
    shape: 'produce',
    bg: '#ECFDF5',
    secondaryBg: '#D1FAE5',
    accent: '#059669',
    textColor: '#064E3B',
    badge: 'HYDRO',
    headline: 'CORIANDER & MINT',
    subline: 'Dhaniya · Pudina',
    motif: 'herbs_mint',
    backdropTint: '#F2FCF7',
  },
  prod_green_chillies: {
    shape: 'produce',
    bg: '#F7FEE7',
    secondaryBg: '#ECFCCB',
    accent: '#4D7C0F',
    textColor: '#365314',
    badge: 'SPICY',
    headline: 'GREEN CHILLIES',
    subline: 'Hari Mirch',
    motif: 'green_chilli',
    backdropTint: '#F9FFF0',
  },
  prod_baby_spinach: {
    shape: 'pouch',
    bg: '#DCFCE7',
    secondaryBg: '#BBF7D0',
    accent: '#15803D',
    textColor: '#14532D',
    badge: 'ORGANIC',
    headline: 'BABY SPINACH',
    subline: 'Pre-Washed Palak',
    motif: 'spinach',
    backdropTint: '#F2FDF5',
  },
  prod_green_capsicum: {
    shape: 'produce',
    bg: '#F0FDF4',
    secondaryBg: '#DCFCE7',
    accent: '#16A34A',
    textColor: '#14532D',
    badge: 'CRUNCH',
    headline: 'CAPSICUM',
    subline: 'Shimla Mirch',
    motif: 'capsicum',
    backdropTint: '#F3FEF6',
  },
  prod_curry_leaves_potato: {
    shape: 'produce',
    bg: '#FFFBEB',
    secondaryBg: '#FEF3C7',
    accent: '#65A30D',
    textColor: '#422006',
    badge: 'SOUTH MIX',
    headline: 'POTATO & KADI',
    subline: 'Baby Aloo & Leaves',
    motif: 'potato_curry',
    backdropTint: '#FFFDF4',
  },

  // 2. Fruits (7)
  prod_alphonso_mangoes: {
    shape: 'box',
    bg: '#FFFBEB',
    secondaryBg: '#FDE68A',
    accent: '#D97706',
    textColor: '#78350F',
    badge: 'RATNAGIRI',
    headline: 'ALPHONSO',
    subline: 'Naturally Ripened',
    motif: 'mango',
    backdropTint: '#FFFDF2',
  },
  prod_cavendish_bananas: {
    shape: 'produce',
    bg: '#FEFCE8',
    secondaryBg: '#FEF08A',
    accent: '#CA8A04',
    textColor: '#713F12',
    badge: 'RIPE',
    headline: 'ROBUSTA BANANA',
    subline: 'Sweet Yellow Kela',
    motif: 'banana',
    backdropTint: '#FFFEEB',
  },
  prod_red_apples: {
    shape: 'produce',
    bg: '#FFF1F2',
    secondaryBg: '#FFE4E6',
    accent: '#BE123C',
    textColor: '#881337',
    badge: 'SHIMLA',
    headline: 'RED APPLES',
    subline: 'Orchard Crisp Seb',
    motif: 'apple',
    backdropTint: '#FFF6F7',
  },
  prod_pomegranate: {
    shape: 'produce',
    bg: '#FDF2F8',
    secondaryBg: '#FCE7F3',
    accent: '#9F1239',
    textColor: '#4C0519',
    badge: 'RUBY',
    headline: 'POMEGRANATE',
    subline: 'Sweet Red Anar',
    motif: 'pomegranate',
    backdropTint: '#FFF5F8',
  },
  prod_lemons: {
    shape: 'produce',
    bg: '#FEFCE8',
    secondaryBg: '#ECFCCB',
    accent: '#84CC16',
    textColor: '#365314',
    badge: 'SEEDLESS',
    headline: 'KAGZI LEMONS',
    subline: 'Juicy Nimbu',
    motif: 'lemon',
    backdropTint: '#FCFFF0',
  },
  prod_zespri_kiwi: {
    shape: 'box',
    bg: '#ECFCCB',
    secondaryBg: '#D9F99D',
    accent: '#4D7C0F',
    textColor: '#1A2E05',
    badge: 'SUNGOLD',
    headline: 'ZESPRI KIWI',
    subline: 'Sweet Golden Pulp',
    motif: 'kiwi',
    backdropTint: '#F7FEE7',
  },
  prod_green_grapes: {
    shape: 'produce',
    bg: '#F0FDF4',
    secondaryBg: '#DCFCE7',
    accent: '#15803D',
    textColor: '#052E16',
    badge: 'SONAKA',
    headline: 'GREEN GRAPES',
    subline: 'Seedless Angoor',
    motif: 'grapes',
    backdropTint: '#F4FEF7',
  },

  // 3. Dairy (12)
  prod_malai_paneer: {
    shape: 'pouch',
    bg: '#EFF6FF',
    secondaryBg: '#DBEAFE',
    accent: '#DC2626',
    textColor: '#1E3A8A',
    badge: 'AMUL',
    headline: 'MALAI PANEER',
    subline: 'Fresh Cottage Cheese',
    motif: 'paneer_malai',
    backdropTint: '#F5F9FF',
  },
  prod_artisanal_paneer: {
    shape: 'pouch',
    bg: '#ECFEFF',
    secondaryBg: '#CFFAFE',
    accent: '#0284C7',
    textColor: '#0C4A6E',
    badge: 'MOTHER DAIRY',
    headline: 'SOFT PANEER',
    subline: 'Velvety Fresh Block',
    motif: 'paneer_soft',
    backdropTint: '#F2FDFF',
  },
  prod_fresh_milk: {
    shape: 'carton',
    bg: '#EFF6FF',
    secondaryBg: '#BFDBFE',
    accent: '#1D4ED8',
    textColor: '#1E3A8A',
    badge: 'TAAZA',
    headline: 'AMUL TAAZA',
    subline: 'Toned Fresh Milk',
    motif: 'milk_taaza',
    backdropTint: '#F3F8FF',
  },
  prod_amul_gold_milk: {
    shape: 'carton',
    bg: '#FEF2F2',
    secondaryBg: '#FECACA',
    accent: '#B91C1C',
    textColor: '#7F1D1D',
    badge: '6% FAT',
    headline: 'AMUL GOLD',
    subline: 'Full Cream Milk',
    motif: 'milk_gold',
    backdropTint: '#FFF6F6',
  },
  prod_creamy_curd: {
    shape: 'tub',
    bg: '#F8FAFC',
    secondaryBg: '#E0F2FE',
    accent: '#0284C7',
    textColor: '#0F172A',
    badge: 'PROBIOTIC',
    headline: 'SET DAHI',
    subline: 'Mother Dairy Curd',
    motif: 'curd',
    backdropTint: '#F4FAFF',
  },
  prod_table_butter: {
    shape: 'box',
    bg: '#FEF08A',
    secondaryBg: '#FDE047',
    accent: '#DC2626',
    textColor: '#7F1D1D',
    badge: 'UTTERLY',
    headline: 'AMUL BUTTER',
    subline: 'Pasteurised Salted',
    motif: 'butter',
    backdropTint: '#FFFCEB',
  },
  prod_fresh_cream: {
    shape: 'carton',
    bg: '#FFF1F2',
    secondaryBg: '#FCE7F3',
    accent: '#BE185D',
    textColor: '#831843',
    badge: '25% MILK FAT',
    headline: 'FRESH CREAM',
    subline: 'Amul Cooking Cream',
    motif: 'cream',
    backdropTint: '#FFF5F9',
  },
  prod_amul_cheese_slices: {
    shape: 'box',
    bg: '#FEF9C3',
    secondaryBg: '#FDE047',
    accent: '#1D4ED8',
    textColor: '#1E3A8A',
    badge: '10 SLICES',
    headline: 'CHEESE SLICES',
    subline: 'Amul Processed',
    motif: 'cheese_slices',
    backdropTint: '#FFFDF0',
  },
  prod_epigamia_yogurt: {
    shape: 'tub',
    bg: '#FDF2F8',
    secondaryBg: '#FBCFE8',
    accent: '#9D174D',
    textColor: '#500724',
    badge: 'EPIGAMIA',
    headline: 'GREEK YOGURT',
    subline: 'Wild Berry Strained',
    motif: 'greek_yogurt',
    backdropTint: '#FFF5FA',
  },

  // 4. Rice and grains
  prod_royal_basmati: {
    shape: 'sack',
    bg: '#7F1D1D',
    secondaryBg: '#991B1B',
    accent: '#FBBF24',
    textColor: '#FEF3C7',
    badge: 'INDIA GATE',
    headline: 'CLASSIC BASMATI',
    subline: '2-Year Aged Grain',
    motif: 'basmati_royal',
    backdropTint: '#FDF4F4',
  },
  prod_daawat_basmati: {
    shape: 'sack',
    bg: '#065F46',
    secondaryBg: '#047857',
    accent: '#FCD34D',
    textColor: '#ECFDF5',
    badge: 'DAAWAT',
    headline: 'ROZANA SUPER',
    subline: 'Long-Grain Basmati',
    motif: 'basmati_daawat',
    backdropTint: '#F2FBF7',
  },
  prod_sona_masoori: {
    shape: 'sack',
    bg: '#F7FEE7',
    secondaryBg: '#D9F99D',
    accent: '#3F6212',
    textColor: '#1A2E05',
    badge: '24 MANTRA',
    headline: 'SONA MASOORI',
    subline: 'Organic Unpolished',
    motif: 'sona_rice',
    backdropTint: '#F9FFF0',
  },
  prod_chakki_atta: {
    shape: 'sack',
    bg: '#FFF7ED',
    secondaryBg: '#FED7AA',
    accent: '#C2410C',
    textColor: '#7C2D12',
    badge: 'AASHIRVAAD',
    headline: 'CHAKKI ATTA',
    subline: '100% Whole Wheat',
    motif: 'atta',
    backdropTint: '#FFF9F2',
  },
  prod_dosa_batter: {
    shape: 'pouch',
    bg: '#ECFDF5',
    secondaryBg: '#FFFFFF',
    accent: '#15803D',
    textColor: '#14532D',
    badge: 'iD FRESH',
    headline: 'IDLI DOSA BATTER',
    subline: 'Stone-Ground Fresh',
    motif: 'batter',
    backdropTint: '#F3FCF6',
  },
  prod_penne_pasta: {
    shape: 'box',
    bg: '#1E3A8A',
    secondaryBg: '#1D4ED8',
    accent: '#FACC15',
    textColor: '#FFFFFF',
    badge: 'BARILLA',
    headline: 'PENNE RIGATE',
    subline: 'Durum Wheat Pasta',
    motif: 'pasta',
    backdropTint: '#F2F6FF',
  },
  prod_toor_dal: {
    shape: 'pouch',
    bg: '#FEF3C7',
    secondaryBg: '#FDE68A',
    accent: '#B45309',
    textColor: '#78350F',
    badge: 'TATA SAMPANN',
    headline: 'TOOR DAL',
    subline: 'Unpolished Arhar',
    motif: 'toor_dal',
    backdropTint: '#FFFCEB',
  },
  prod_britannia_wheat_bread: {
    shape: 'bread',
    bg: '#FEF3C7',
    secondaryBg: '#FDE68A',
    accent: '#92400E',
    textColor: '#451A03',
    badge: 'BRITANNIA',
    headline: 'WHOLE WHEAT',
    subline: '100% Atta Bread',
    motif: 'bread',
    backdropTint: '#FFFDF3',
  },
  prod_yogabar_muesli: {
    shape: 'pouch',
    bg: '#F5F3FF',
    secondaryBg: '#EDE9FE',
    accent: '#6D28D9',
    textColor: '#4C1D95',
    badge: 'YOGA BAR',
    headline: 'PROTEIN MUESLI',
    subline: 'Wholegrain & Chia',
    motif: 'muesli',
    backdropTint: '#F9F7FF',
  },
  prod_saffola_oats: {
    shape: 'pouch',
    bg: '#FEF2F2',
    secondaryBg: '#FDE68A',
    accent: '#DC2626',
    textColor: '#7F1D1D',
    badge: 'SAFFOLA GOLD',
    headline: 'ROLLED OATS',
    subline: '100% Natural Oats',
    motif: 'oats',
    backdropTint: '#FFF6F5',
  },

  // 5. Spices (12)
  prod_garam_masala: {
    shape: 'box',
    bg: '#7F1D1D',
    secondaryBg: '#B91C1C',
    accent: '#FBBF24',
    textColor: '#FEF3C7',
    badge: 'EVEREST',
    headline: 'GARAM MASALA',
    subline: 'Shahi Roasted Blend',
    motif: 'garam_masala',
    backdropTint: '#FDF5F5',
  },
  prod_biryani_masala: {
    shape: 'box',
    bg: '#9A3412',
    secondaryBg: '#C2410C',
    accent: '#FDE047',
    textColor: '#FFFBEB',
    badge: 'CATCH',
    headline: 'BIRYANI MASALA',
    subline: 'Hyderabadi Royal',
    motif: 'biryani_masala',
    backdropTint: '#FEF6F2',
  },
  prod_kashmiri_chilli: {
    shape: 'box',
    bg: '#B91C1C',
    secondaryBg: '#DC2626',
    accent: '#FDE047',
    textColor: '#FFFFFF',
    badge: 'MDH',
    headline: 'KASHMIRI MIRCH',
    subline: 'Vibrant Red Colour',
    motif: 'kashmiri_chilli',
    backdropTint: '#FFF4F4',
  },
  prod_tikhalal_chilli: {
    shape: 'box',
    bg: '#991B1B',
    secondaryBg: '#EF4444',
    accent: '#FACC15',
    textColor: '#FEF9C3',
    badge: 'EVEREST',
    headline: 'TIKHALAL CHILLI',
    subline: 'Hot Guntur Mirch',
    motif: 'tikhalal_chilli',
    backdropTint: '#FFF4F3',
  },
  prod_turmeric: {
    shape: 'box',
    bg: '#FACC15',
    secondaryBg: '#EAB308',
    accent: '#713F12',
    textColor: '#422006',
    badge: 'TATA SAMPANN',
    headline: 'SALEM HALDI',
    subline: '3%+ Curcumin Pure',
    motif: 'turmeric',
    backdropTint: '#FFFDF0',
  },
  prod_whole_spices: {
    shape: 'pouch',
    bg: '#451A03',
    secondaryBg: '#78350F',
    accent: '#F59E0B',
    textColor: '#FEF3C7',
    badge: 'CATCH',
    headline: 'KHADA MASALA',
    subline: 'Whole Biryani Spices',
    motif: 'whole_spices',
    backdropTint: '#FAF5F0',
  },
  prod_kashmiri_saffron: {
    shape: 'jar',
    bg: '#FFF1F2',
    secondaryBg: '#FECDD3',
    accent: '#9F1239',
    textColor: '#881337',
    badge: 'PAMPORE',
    headline: 'KESAR SAFFRON',
    subline: 'Grade-A Mongra',
    motif: 'saffron',
    backdropTint: '#FFF6F8',
  },
  prod_kevda_essence: {
    shape: 'bottle',
    bg: '#ECFDF5',
    secondaryBg: '#A7F3D0',
    accent: '#047857',
    textColor: '#064E3B',
    badge: 'DABUR',
    headline: 'KEVDA DROPS',
    subline: 'Biryani Rose Aroma',
    motif: 'kevda',
    backdropTint: '#F2FCF7',
  },
  prod_italian_herbs: {
    shape: 'jar',
    bg: '#ECFDF5',
    secondaryBg: '#D1FAE5',
    accent: '#DC2626',
    textColor: '#14532D',
    badge: 'KEYA',
    headline: 'OREGANO & CHILLI',
    subline: 'Italian Herb Shaker',
    motif: 'oregano',
    backdropTint: '#F3FCF7',
  },
  prod_kasuri_methi: {
    shape: 'box',
    bg: '#365314',
    secondaryBg: '#4D7C0F',
    accent: '#BEF264',
    textColor: '#F7FEE7',
    badge: 'MDH',
    headline: 'KASURI METHI',
    subline: 'Dried Fenugreek',
    motif: 'kasuri_methi',
    backdropTint: '#F7FCEB',
  },
  prod_coriander_powder: {
    shape: 'box',
    bg: '#3F6212',
    secondaryBg: '#65A30D',
    accent: '#FEF08A',
    textColor: '#FFFFFF',
    badge: 'CATCH',
    headline: 'DHANIA POWDER',
    subline: 'Stone-Ground Pure',
    motif: 'coriander_powder',
    backdropTint: '#F8FCEB',
  },

  // 6. Meat and poultry
  prod_chicken_curry_cut: {
    shape: 'meat',
    bg: '#FEF2F2',
    secondaryBg: '#FECACA',
    accent: '#BE123C',
    textColor: '#7F1D1D',
    badge: 'LICIOUS',
    headline: 'CURRY CUT',
    subline: 'Skinless Chicken',
    motif: 'chicken_curry',
    backdropTint: '#FFF5F5',
  },
  prod_chicken_boneless: {
    shape: 'meat',
    bg: '#FDF2F8',
    secondaryBg: '#FBCFE8',
    accent: '#9F1239',
    textColor: '#831843',
    badge: 'LICIOUS',
    headline: 'BONELESS BREAST',
    subline: 'Lean Tender Cut',
    motif: 'chicken_boneless',
    backdropTint: '#FFF6FA',
  },
  prod_brown_eggs: {
    shape: 'eggtray',
    bg: '#FEF3C7',
    secondaryBg: '#FDE68A',
    accent: '#92400E',
    textColor: '#451A03',
    badge: 'EGGOZ',
    headline: 'BROWN EGGS',
    subline: '6 Herbal-Feed Eggs',
    motif: 'eggs',
    backdropTint: '#FFFBF0',
  },
  prod_mutton_curry: {
    shape: 'meat',
    bg: '#FFF1F2',
    secondaryBg: '#FECDD3',
    accent: '#881337',
    textColor: '#4C0519',
    badge: 'LICIOUS',
    headline: 'GOAT MUTTON',
    subline: 'Rich Curry Cut',
    motif: 'mutton',
    backdropTint: '#FFF4F6',
  },
  prod_soya_chaap: {
    shape: 'pouch',
    bg: '#ECFDF5',
    secondaryBg: '#A7F3D0',
    accent: '#047857',
    textColor: '#064E3B',
    badge: 'VEZLAY',
    headline: 'SOYA CHUNKS',
    subline: 'Plant Protein Cut',
    motif: 'soya_chunks',
    backdropTint: '#F2FCF7',
  },

  // 7. Snacks
  prod_navratan_mix: {
    shape: 'pouch',
    bg: '#DC2626',
    secondaryBg: '#EA580C',
    accent: '#FDE047',
    textColor: '#FFFFFF',
    badge: "HALDIRAM'S",
    headline: 'NAVRATAN MIX',
    subline: 'Crisp Namkeen Blend',
    motif: 'navratan',
    backdropTint: '#FFF5F2',
  },
  prod_haldiram_bhujia: {
    shape: 'pouch',
    bg: '#F59E0B',
    secondaryBg: '#D97706',
    accent: '#991B1B',
    textColor: '#451A03',
    badge: "HALDIRAM'S",
    headline: 'ALOO BHUJIA',
    subline: 'Spiced Potato Sev',
    motif: 'bhujia',
    backdropTint: '#FFFBEB',
  },
  prod_kettle_chips: {
    shape: 'pouch',
    bg: '#1D4ED8',
    secondaryBg: '#2563EB',
    accent: '#FDE047',
    textColor: '#FFFFFF',
    badge: "LAY'S GOURMET",
    headline: 'KETTLE CHIPS',
    subline: 'Sea Salt Crisps',
    motif: 'lays',
    backdropTint: '#F2F6FF',
  },
  prod_trail_mix: {
    shape: 'pouch',
    bg: '#7C2D12',
    secondaryBg: '#9A3412',
    accent: '#FBBF24',
    textColor: '#FEF3C7',
    badge: 'HAPPILO',
    headline: 'NUT TRAIL MIX',
    subline: 'Cashew & Almond',
    motif: 'trail_mix',
    backdropTint: '#FBF5F2',
  },
  prod_gulab_jamun: {
    shape: 'tin',
    bg: '#9F1239',
    secondaryBg: '#BE123C',
    accent: '#FCD34D',
    textColor: '#FFFBEB',
    badge: "HALDIRAM'S",
    headline: 'GULAB JAMUN',
    subline: 'Cardamom Syrup Tin',
    motif: 'gulab_jamun',
    backdropTint: '#FFF4F6',
  },
  prod_maggi_noodles: {
    shape: 'pouch',
    bg: '#FACC15',
    secondaryBg: '#FDE047',
    accent: '#DC2626',
    textColor: '#7F1D1D',
    badge: '2-MINUTE',
    headline: 'MAGGI MASALA',
    subline: 'Instant Noodles 4-Pk',
    motif: 'maggi',
    backdropTint: '#FFFDE8',
  },
  prod_dark_fantasy: {
    shape: 'box',
    bg: '#2A1810',
    secondaryBg: '#451A03',
    accent: '#D4AF37',
    textColor: '#FEF3C7',
    badge: 'SUNFEAST',
    headline: 'DARK FANTASY',
    subline: 'Choco Fills Cookies',
    motif: 'dark_fantasy',
    backdropTint: '#F9F5F2',
  },

  // 8. Beverages (8)
  prod_masala_chai: {
    shape: 'box',
    bg: '#1E293B',
    secondaryBg: '#0F172A',
    accent: '#F59E0B',
    textColor: '#FEF3C7',
    badge: 'TATA TEA GOLD',
    headline: 'MASALA CHAI',
    subline: 'Kadak Assam CTC',
    motif: 'chai',
    backdropTint: '#F5F6F8',
  },
  prod_mango_lassi: {
    shape: 'pouch',
    bg: '#FDE047',
    secondaryBg: '#FACC15',
    accent: '#B45309',
    textColor: '#451A03',
    badge: 'PAPER BOAT',
    headline: 'MANGO LASSI',
    subline: 'Kesar Alphonso Drink',
    motif: 'mango_lassi',
    backdropTint: '#FFFDE9',
  },
  prod_filter_coffee: {
    shape: 'pouch',
    bg: '#451A03',
    secondaryBg: '#78350F',
    accent: '#16A34A',
    textColor: '#FEF3C7',
    badge: 'iD FRESH',
    headline: 'FILTER COFFEE',
    subline: 'Chikmagalur Decoction',
    motif: 'filter_coffee',
    backdropTint: '#FBF6F3',
  },
  prod_coconut_water: {
    shape: 'bottle',
    bg: '#ECFDF5',
    secondaryBg: '#D1FAE5',
    accent: '#059669',
    textColor: '#064E3B',
    badge: 'RAW PRESSERY',
    headline: 'COCONUT WATER',
    subline: 'Tender Pure Hydration',
    motif: 'coconut_water',
    backdropTint: '#F2FCF7',
  },
  prod_nimbu_cooler: {
    shape: 'pouch',
    bg: '#ECFCCB',
    secondaryBg: '#BEF264',
    accent: '#3F6212',
    textColor: '#1A2E05',
    badge: 'PAPER BOAT',
    headline: 'NIMBU PANI',
    subline: 'Mint & Jeera Cooler',
    motif: 'nimbu_pani',
    backdropTint: '#F7FEE8',
  },
  prod_nescafe_classic: {
    shape: 'jar',
    bg: '#3B1D12',
    secondaryBg: '#5C2B18',
    accent: '#EF4444',
    textColor: '#FEF3C7',
    badge: 'NESCAFÉ',
    headline: 'CLASSIC',
    subline: '100% Pure Instant',
    motif: 'nescafe',
    backdropTint: '#FAF5F3',
  },
  prod_amul_kool: {
    shape: 'bottle',
    bg: '#FEF08A',
    secondaryBg: '#FBBF24',
    accent: '#B45309',
    textColor: '#78350F',
    badge: 'AMUL KOOL',
    headline: 'KESAR MILK',
    subline: 'Chilled Saffron Drink',
    motif: 'amul_kool',
    backdropTint: '#FFFBEB',
  },
  prod_coca_cola_zero: {
    shape: 'can',
    bg: '#111827',
    secondaryBg: '#DC2626',
    accent: '#EF4444',
    textColor: '#FFFFFF',
    badge: 'ZERO SUGAR',
    headline: 'COCA-COLA',
    subline: 'Zero Calorie Can',
    motif: 'coke_zero',
    backdropTint: '#F6F6F7',
  },

  // 9. Cooking essentials (9)
  prod_desi_ghee: {
    shape: 'jar',
    bg: '#FEF3C7',
    secondaryBg: '#F59E0B',
    accent: '#78350F',
    textColor: '#451A03',
    badge: 'GOWARDHAN',
    headline: 'DESI COW GHEE',
    subline: 'Granular Golden Pure',
    motif: 'ghee',
    backdropTint: '#FFFBEB',
  },
  prod_groundnut_oil: {
    shape: 'bottle',
    bg: '#FEF08A',
    secondaryBg: '#FDE047',
    accent: '#B91C1C',
    textColor: '#7F1D1D',
    badge: 'FORTUNE',
    headline: 'KACHI GHANI',
    subline: 'Mustard Cooking Oil',
    motif: 'mustard_oil',
    backdropTint: '#FFFDE9',
  },
  prod_sunflower_oil: {
    shape: 'bottle',
    bg: '#FFFBEB',
    secondaryBg: '#FEF3C7',
    accent: '#EA580C',
    textColor: '#9A3412',
    badge: 'FORTUNE',
    headline: 'SUNLITE OIL',
    subline: 'Refined Sunflower',
    motif: 'sunflower_oil',
    backdropTint: '#FFFDF2',
  },
  prod_olive_oil: {
    shape: 'bottle',
    bg: '#064E3B',
    secondaryBg: '#065F46',
    accent: '#FACC15',
    textColor: '#ECFDF5',
    badge: 'BORGES',
    headline: 'EXTRA VIRGIN',
    subline: 'Spanish Olive Oil',
    motif: 'olive_oil',
    backdropTint: '#F2FAF6',
  },
  prod_cashews: {
    shape: 'pouch',
    bg: '#FFF7ED',
    secondaryBg: '#FFEDD5',
    accent: '#1D4ED8',
    textColor: '#1E3A8A',
    badge: 'TATA SAMPANN',
    headline: 'WHOLE CASHEWS',
    subline: 'W320 Grade Kaju',
    motif: 'cashews',
    backdropTint: '#FFF9F4',
  },
  prod_pasta_sauce: {
    shape: 'jar',
    bg: '#991B1B',
    secondaryBg: '#DC2626',
    accent: '#FEF08A',
    textColor: '#FFFFFF',
    badge: 'VEEBA',
    headline: 'ARRABBIATA',
    subline: 'Tomato Basil Sauce',
    motif: 'pasta_sauce',
    backdropTint: '#FFF4F4',
  },
  prod_pintola_peanut_butter: {
    shape: 'jar',
    bg: '#FEF3C7',
    secondaryBg: '#D97706',
    accent: '#15803D',
    textColor: '#451A03',
    badge: 'PINTOLA',
    headline: 'PEANUT BUTTER',
    subline: 'Unsweetened Natural',
    motif: 'peanut_butter',
    backdropTint: '#FFFBEB',
  },
  prod_kissan_ketchup: {
    shape: 'bottle',
    bg: '#DC2626',
    secondaryBg: '#B91C1C',
    accent: '#16A34A',
    textColor: '#FFFFFF',
    badge: 'KISSAN',
    headline: 'FRESH KETCHUP',
    subline: '100% Real Tomatoes',
    motif: 'ketchup',
    backdropTint: '#FFF4F4',
  },
  // Market Brand Expansion (14 SKUs)
  prod_britannia_good_day: {
    shape: 'pouch',
    bg: '#EFF6FF',
    secondaryBg: '#BFDBFE',
    accent: '#1D4ED8',
    textColor: '#1E3A8A',
    badge: 'BRITANNIA',
    headline: 'GOOD DAY',
    subline: 'Cashew Cookies',
    motif: 'good_day',
    backdropTint: '#F4F8FF',
  },
  prod_parle_hide_seek: {
    shape: 'pouch',
    bg: '#451A03',
    secondaryBg: '#78350F',
    accent: '#DC2626',
    textColor: '#FEF3C7',
    badge: 'PARLE',
    headline: 'HIDE & SEEK',
    subline: 'Choco Chip Cookies',
    motif: 'hide_seek',
    backdropTint: '#FDF6F0',
  },
  prod_cadbury_silk: {
    shape: 'box',
    bg: '#4C1D95',
    secondaryBg: '#6D28D9',
    accent: '#F59E0B',
    textColor: '#FFFBEB',
    badge: 'CADBURY',
    headline: 'DAIRY MILK SILK',
    subline: 'Roast Almond Bar',
    motif: 'cadbury_silk',
    backdropTint: '#F7F3FF',
  },
  prod_kurkure_masala: {
    shape: 'pouch',
    bg: '#EA580C',
    secondaryBg: '#C2410C',
    accent: '#FACC15',
    textColor: '#FFFFFF',
    badge: 'KURKURE',
    headline: 'MASALA MUNCH',
    subline: 'Chatpata Crunch',
    motif: 'kurkure',
    backdropTint: '#FFF6EE',
  },
  prod_yippee_noodles: {
    shape: 'pouch',
    bg: '#EA580C',
    secondaryBg: '#DC2626',
    accent: '#16A34A',
    textColor: '#FEF9C3',
    badge: 'YIPPEE!',
    headline: 'MAGIC MASALA',
    subline: 'Round Block Noodles',
    motif: 'yippee',
    backdropTint: '#FFF5F0',
  },
  prod_red_bull: {
    shape: 'can',
    bg: '#E2E8F0',
    secondaryBg: '#1E3A8A',
    accent: '#DC2626',
    textColor: '#0F172A',
    badge: 'RED BULL',
    headline: 'ENERGY DRINK',
    subline: 'Vitalizes Body & Mind',
    motif: 'red_bull',
    backdropTint: '#F3F6FA',
  },
  prod_tropicana_orange: {
    shape: 'carton',
    bg: '#FFF7ED',
    secondaryBg: '#FED7AA',
    accent: '#EA580C',
    textColor: '#7C2D12',
    badge: 'TROPICANA',
    headline: '100% ORANGE',
    subline: 'No Added Sugar Juice',
    motif: 'tropicana',
    backdropTint: '#FFF9F2',
  },
  prod_bournvita_jar: {
    shape: 'jar',
    bg: '#581C87',
    secondaryBg: '#7E22CE',
    accent: '#EA580C',
    textColor: '#FEF9C3',
    badge: 'BOURNVITA',
    headline: 'CHOCO HEALTH',
    subline: 'Vit D · Iron · Calcium',
    motif: 'bournvita',
    backdropTint: '#F8F4FF',
  },
  prod_bru_instant: {
    shape: 'jar',
    bg: '#7F1D1D',
    secondaryBg: '#991B1B',
    accent: '#D97706',
    textColor: '#FFFBEB',
    badge: 'BRU',
    headline: 'INSTANT COFFEE',
    subline: 'Rich Roasted Aroma',
    motif: 'bru_coffee',
    backdropTint: '#FDF5F5',
  },
  prod_nestle_milkmaid: {
    shape: 'tin',
    bg: '#EFF6FF',
    secondaryBg: '#DBEAFE',
    accent: '#0369A1',
    textColor: '#1E3A8A',
    badge: 'NESTLÉ',
    headline: 'MILKMAID',
    subline: 'Condensed Milk',
    motif: 'milkmaid',
    backdropTint: '#F4F8FF',
  },
  prod_kissan_jam: {
    shape: 'jar',
    bg: '#FFF1F2',
    secondaryBg: '#FFE4E6',
    accent: '#E11D48',
    textColor: '#881337',
    badge: 'KISSAN',
    headline: 'MIXED FRUIT JAM',
    subline: 'Made With 8 Fruits',
    motif: 'kissan_jam',
    backdropTint: '#FFF5F6',
  },
  prod_kelloggs_cornflakes: {
    shape: 'box',
    bg: '#FEF2F2',
    secondaryBg: '#FECACA',
    accent: '#B91C1C',
    textColor: '#7F1D1D',
    badge: "KELLOGG'S",
    headline: 'CORN FLAKES',
    subline: 'Iron & 8 Vitamins',
    motif: 'cornflakes',
    backdropTint: '#FFF6F6',
  },
};

export function getArtworkForProduct(product: {
  id: string;
  brand: string;
  name: string;
  category: string;
}): SkuArtworkSpec {
  const existing = SKU_ARTWORK_MAP[product.id];
  if (existing) return existing;

  return {
    shape: 'pouch',
    bg: '#F3F6F1',
    secondaryBg: '#E4ECE0',
    accent: '#2F6B4F',
    textColor: '#17211B',
    badge: product.brand.slice(0, 12).toUpperCase() || 'FRESH',
    headline: product.name.slice(0, 16).toUpperCase(),
    subline: product.category,
    motif: 'basmati_daawat',
    backdropTint: '#F7F8F5',
  };
}
