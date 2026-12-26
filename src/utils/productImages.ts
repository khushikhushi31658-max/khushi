import { REAL_PACKSHOT_BY_SKU_ID } from '../data/catalogue.ts';
import { isUsableProductAssetUrl } from './productImageMatcher.ts';

/**
 * Verified front-of-pack retail product image URLs & clean produce/spice studio photography.
 * Maps product display names (plus common aliases) strictly to verified local 600x600 studio packshots.
 */
export const VERIFIED_BRAND_IMAGES: Record<string, string> = {
  // 1. Fresh Vegetables & Herbs
  'Fresh Red Onions (Pyaaz)': REAL_PACKSHOT_BY_SKU_ID.prod_red_onions,
  'Fresh Red Onion': REAL_PACKSHOT_BY_SKU_ID.prod_red_onions,
  'Vine Ripened Tomatoes (Tamatar)': REAL_PACKSHOT_BY_SKU_ID.prod_vine_tomatoes,
  'Fresh Ginger & Garlic Combo': REAL_PACKSHOT_BY_SKU_ID.prod_ginger_garlic,
  'Fresh Coriander & Mint Bunch': REAL_PACKSHOT_BY_SKU_ID.prod_coriander_mint,
  'Spicy Green Chillies (Hari Mirch)': REAL_PACKSHOT_BY_SKU_ID.prod_green_chillies,
  'Spicy Green Thai Chilli (Hari Mirchi)': REAL_PACKSHOT_BY_SKU_ID.prod_green_chillies,
  'Tender Baby Spinach (Palak)': REAL_PACKSHOT_BY_SKU_ID.prod_baby_spinach,
  'Fresh Baby Spinach (Palak)': REAL_PACKSHOT_BY_SKU_ID.prod_baby_spinach,
  'Green Capsicum (Shimla Mirch)': REAL_PACKSHOT_BY_SKU_ID.prod_green_capsicum,
  'Curry Leaves & Baby Potatoes Pack': REAL_PACKSHOT_BY_SKU_ID.prod_curry_leaves_potato,

  // 2. Fruits, Dairy & Tofu
  'Ratnagiri Alphonso Mangoes': REAL_PACKSHOT_BY_SKU_ID.prod_alphonso_mangoes,
  'Fresh Robusta Bananas (Kela)': REAL_PACKSHOT_BY_SKU_ID.prod_cavendish_bananas,
  'Crisp Shimla Red Apples': REAL_PACKSHOT_BY_SKU_ID.prod_red_apples,
  'Fresh Apple': REAL_PACKSHOT_BY_SKU_ID.prod_red_apples,
  'Ruby Pomegranate (Anar)': REAL_PACKSHOT_BY_SKU_ID.prod_pomegranate,
  'Juicy Seedless Lemons (Nimbu)': REAL_PACKSHOT_BY_SKU_ID.prod_lemons,
  'Zespri SunGold Sweet Kiwis': REAL_PACKSHOT_BY_SKU_ID.prod_zespri_kiwi,
  'OrchardPick Seedless Green Grapes': REAL_PACKSHOT_BY_SKU_ID.prod_green_grapes,
  'Amul Malai Fresh Paneer': REAL_PACKSHOT_BY_SKU_ID.prod_malai_paneer,
  'Mother Dairy Soft Paneer Block': REAL_PACKSHOT_BY_SKU_ID.prod_artisanal_paneer,
  'Amul Taaza Toned Fresh Milk': REAL_PACKSHOT_BY_SKU_ID.prod_fresh_milk,
  'Amul Gold Full Cream Milk': REAL_PACKSHOT_BY_SKU_ID.prod_amul_gold_milk,
  'Creamy Set Dahi (Yogurt)': REAL_PACKSHOT_BY_SKU_ID.prod_creamy_curd,
  'Mother Dairy Classic Thick Curd': REAL_PACKSHOT_BY_SKU_ID.prod_creamy_curd,
  'Amul Pasteurised Butter': REAL_PACKSHOT_BY_SKU_ID.prod_table_butter,
  'Amul Butter': REAL_PACKSHOT_BY_SKU_ID.prod_table_butter,
  'Amul Pasteurised Salted Butter': REAL_PACKSHOT_BY_SKU_ID.prod_table_butter,
  'Amul Fresh Cooking Cream': REAL_PACKSHOT_BY_SKU_ID.prod_fresh_cream,
  'Amul Processed Cheese Slices': REAL_PACKSHOT_BY_SKU_ID.prod_amul_cheese_slices,
  'Epigamia Wild Berry Greek Yogurt': REAL_PACKSHOT_BY_SKU_ID.prod_epigamia_yogurt,
  'Nestlé Milkmaid Sweetened Condensed Milk': REAL_PACKSHOT_BY_SKU_ID.prod_nestle_milkmaid,

  // 3. Staples, Breakfast, Spices & Sauces
  'India Gate Classic Aged Basmati Rice': REAL_PACKSHOT_BY_SKU_ID.prod_royal_basmati,
  'Daawat Rozana Super Basmati Rice': REAL_PACKSHOT_BY_SKU_ID.prod_daawat_basmati,
  '24 Mantra Organic Sona Masoori Rice': REAL_PACKSHOT_BY_SKU_ID.prod_sona_masoori,
  'Aashirvaad Shudh Chakki Atta': REAL_PACKSHOT_BY_SKU_ID.prod_chakki_atta,
  'Britannia 100% Whole Wheat Bread': REAL_PACKSHOT_BY_SKU_ID.prod_britannia_wheat_bread,
  'iD Fresh Stone-Ground Idli & Dosa Batter': REAL_PACKSHOT_BY_SKU_ID.prod_dosa_batter,
  'iD Fresh Idli & Dosa Batter': REAL_PACKSHOT_BY_SKU_ID.prod_dosa_batter,
  'Barilla Durum Wheat Penne Rigate': REAL_PACKSHOT_BY_SKU_ID.prod_penne_pasta,
  'Tata Sampann Unpolished Toor Dal': REAL_PACKSHOT_BY_SKU_ID.prod_toor_dal,
  'Saffola Gold 100% Natural Rolled Oats': REAL_PACKSHOT_BY_SKU_ID.prod_saffola_oats,
  "Kellogg's Original Corn Flakes": REAL_PACKSHOT_BY_SKU_ID.prod_kelloggs_cornflakes,
  'Yoga Bar Wholegrain Protein Muesli': REAL_PACKSHOT_BY_SKU_ID.prod_yogabar_muesli,
  'Everest Shahi Garam Masala': REAL_PACKSHOT_BY_SKU_ID.prod_garam_masala,
  'Catch Hyderabadi Biryani Masala': REAL_PACKSHOT_BY_SKU_ID.prod_biryani_masala,
  'MDH Kashmiri Mirch Powder': REAL_PACKSHOT_BY_SKU_ID.prod_kashmiri_chilli,
  'Everest Tikhalal Red Chilli Powder': REAL_PACKSHOT_BY_SKU_ID.prod_tikhalal_chilli,
  'Tata Sampann Salem Haldi Powder': REAL_PACKSHOT_BY_SKU_ID.prod_turmeric,
  'Whole Biryani Spices Kit (Khada Masala)': REAL_PACKSHOT_BY_SKU_ID.prod_whole_spices,
  'Pure Pampore Kashmiri Saffron (Kesar)': REAL_PACKSHOT_BY_SKU_ID.prod_kashmiri_saffron,
  'Dabur Kevda & Rose Biryani Aroma Drops': REAL_PACKSHOT_BY_SKU_ID.prod_kevda_essence,
  'Keya Oregano & Red Chilli Flakes': REAL_PACKSHOT_BY_SKU_ID.prod_italian_herbs,
  'MDH Kasuri Methi (Dried Fenugreek)': REAL_PACKSHOT_BY_SKU_ID.prod_kasuri_methi,
  'Catch Coriander (Dhania) Powder': REAL_PACKSHOT_BY_SKU_ID.prod_coriander_powder,
  'Tata Sampann Whole Cashews (Kaju)': REAL_PACKSHOT_BY_SKU_ID.prod_cashews,
  'Gowardhan Pure Cow Desi Ghee': REAL_PACKSHOT_BY_SKU_ID.prod_desi_ghee,
  'Fortune Kachi Ghani Mustard Cooking Oil': REAL_PACKSHOT_BY_SKU_ID.prod_groundnut_oil,
  'Fortune Filtered Groundnut Oil': REAL_PACKSHOT_BY_SKU_ID.prod_groundnut_oil,
  'Fortune Sunlite Refined Sunflower Oil': REAL_PACKSHOT_BY_SKU_ID.prod_sunflower_oil,
  'Borges Extra Virgin Olive Oil': REAL_PACKSHOT_BY_SKU_ID.prod_olive_oil,
  'Veeba Arrabbiata Tomato Basil Pasta Sauce': REAL_PACKSHOT_BY_SKU_ID.prod_pasta_sauce,
  'Veeba Rich Tomato Arrabbiata Sauce': REAL_PACKSHOT_BY_SKU_ID.prod_pasta_sauce,
  'Pintola All Natural Unsweetened Peanut Butter': REAL_PACKSHOT_BY_SKU_ID.prod_pintola_peanut_butter,
  'Pintola All Natural Peanut Butter': REAL_PACKSHOT_BY_SKU_ID.prod_pintola_peanut_butter,
  'Kissan Fresh Tomato Ketchup': REAL_PACKSHOT_BY_SKU_ID.prod_kissan_ketchup,
  'Kissan Mixed Fruit Jam': REAL_PACKSHOT_BY_SKU_ID.prod_kissan_jam,

  // 4. Meat, Poultry & Plant Protein
  'Licious Chicken Curry Cut (Skinless)': REAL_PACKSHOT_BY_SKU_ID.prod_chicken_curry_cut,
  'Licious Tender Boneless Chicken Breast': REAL_PACKSHOT_BY_SKU_ID.prod_chicken_boneless,
  'Licious Rich Goat Mutton Curry Cut': REAL_PACKSHOT_BY_SKU_ID.prod_mutton_curry,
  'Eggoz Farm Fresh Brown Eggs': REAL_PACKSHOT_BY_SKU_ID.prod_brown_eggs,
  'Vezlay Plant-Based Protein Chunks': REAL_PACKSHOT_BY_SKU_ID.prod_soya_chaap,

  // 5. Snacks, Beverages & Ready-to-Cook
  'Happilo Roasted Cashew & Almond Mix': REAL_PACKSHOT_BY_SKU_ID.prod_trail_mix,
  "Haldiram's Navratan Namkeen Mix": REAL_PACKSHOT_BY_SKU_ID.prod_navratan_mix,
  "Haldiram's Navratan Mix Namkeen": REAL_PACKSHOT_BY_SKU_ID.prod_navratan_mix,
  "Haldiram's Classic Aloo Bhujia": REAL_PACKSHOT_BY_SKU_ID.prod_haldiram_bhujia,
  "Lay's Gourmet Sea Salt Kettle Chips": REAL_PACKSHOT_BY_SKU_ID.prod_kettle_chips,
  'Kurkure Masala Munch Crunchy Namkeen': REAL_PACKSHOT_BY_SKU_ID.prod_kurkure_masala,
  'Kurkure Masala Munch': REAL_PACKSHOT_BY_SKU_ID.prod_kurkure_masala,
  "Haldiram's Classic Gulab Jamun": REAL_PACKSHOT_BY_SKU_ID.prod_gulab_jamun,
  'Maggi 2-Minute Masala Instant Noodles': REAL_PACKSHOT_BY_SKU_ID.prod_maggi_noodles,
  'Sunfeast YiPPee! Magic Masala Noodles': REAL_PACKSHOT_BY_SKU_ID.prod_yippee_noodles,
  'Sunfeast Dark Fantasy Choco Fills': REAL_PACKSHOT_BY_SKU_ID.prod_dark_fantasy,
  'Britannia Good Day Cashew Cookies': REAL_PACKSHOT_BY_SKU_ID.prod_britannia_good_day,
  'Parle Hide & Seek Choco Chip Cookies': REAL_PACKSHOT_BY_SKU_ID.prod_parle_hide_seek,
  'Parle Hide & Seek Chocolate Chip': REAL_PACKSHOT_BY_SKU_ID.prod_parle_hide_seek,
  'Cadbury Dairy Milk Silk Roast Almond': REAL_PACKSHOT_BY_SKU_ID.prod_cadbury_silk,
  'Cadbury Dairy Milk Silk Chocolate': REAL_PACKSHOT_BY_SKU_ID.prod_cadbury_silk,
  'iD Fresh South Indian Filter Coffee': REAL_PACKSHOT_BY_SKU_ID.prod_filter_coffee,
  'Raw Pressery Tender Coconut Water': REAL_PACKSHOT_BY_SKU_ID.prod_coconut_water,
  'Tata Tea Gold Kadak Masala Chai': REAL_PACKSHOT_BY_SKU_ID.prod_masala_chai,
  'Paper Boat Kesar Mango Lassi': REAL_PACKSHOT_BY_SKU_ID.prod_mango_lassi,
  'Paper Boat Mint Nimbu Pani': REAL_PACKSHOT_BY_SKU_ID.prod_nimbu_cooler,
  'Nescafé Classic 100% Pure Instant Coffee': REAL_PACKSHOT_BY_SKU_ID.prod_nescafe_classic,
  'Nescafé Classic Instant Coffee': REAL_PACKSHOT_BY_SKU_ID.prod_nescafe_classic,
  'Bru Instant Aromatic Coffee': REAL_PACKSHOT_BY_SKU_ID.prod_bru_instant,
  'BRU Instant Coffee Aroma Blend': REAL_PACKSHOT_BY_SKU_ID.prod_bru_instant,
  'Cadbury Bournvita Chocolate Health Drink': REAL_PACKSHOT_BY_SKU_ID.prod_bournvita_jar,
  'Amul Kool Kesar Flavoured Milk': REAL_PACKSHOT_BY_SKU_ID.prod_amul_kool,
  'Coca-Cola Zero Sugar Can': REAL_PACKSHOT_BY_SKU_ID.prod_coca_cola_zero,
  'Red Bull Energy Drink': REAL_PACKSHOT_BY_SKU_ID.prod_red_bull,
  'Red Bull Energy Drink Can': REAL_PACKSHOT_BY_SKU_ID.prod_red_bull,
  'Tropicana 100% Orange Juice': REAL_PACKSHOT_BY_SKU_ID.prod_tropicana_orange,
};

const NORMALIZED_VERIFIED_BRAND_IMAGES: Record<string, string> = Object.fromEntries(
  Object.entries(VERIFIED_BRAND_IMAGES)
    .filter(([, url]) => isUsableProductAssetUrl(url))
    .map(([name, url]) => [name.toLowerCase().trim(), url]),
);

export function getVerifiedBrandImage(productName: string, fallbackUrl?: string): string {
  const exact = VERIFIED_BRAND_IMAGES[productName];
  if (isUsableProductAssetUrl(exact)) {
    return exact;
  }

  const normalized = productName.toLowerCase().trim();
  if (normalized && NORMALIZED_VERIFIED_BRAND_IMAGES[normalized]) {
    return NORMALIZED_VERIFIED_BRAND_IMAGES[normalized];
  }

  return fallbackUrl && isUsableProductAssetUrl(fallbackUrl) ? fallbackUrl.trim() : '';
}
