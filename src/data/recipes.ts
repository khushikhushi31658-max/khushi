import { INITIAL_PRODUCTS } from './catalogue.ts';
import type { Product, RawRecipeIngredient } from '../types.ts';

export interface LocalRecipeTemplate {
  id: string;
  dishName: string;
  aliases: string[];
  baseServings: number;
  prepNote: string;
  ingredients: Array<{
    ingredientName: string;
    baseAmount: number;
    unitLabel: string;
    packGramsOrUnits: number;
    searchKeywords: string[];
    essential: boolean;
    pantryFlag?: string;
    ambiguousCategory?: 'cooking_oil' | 'chilli';
  }>;
}

export const LOCAL_RECIPE_TEMPLATES: LocalRecipeTemplate[] = [
  {
    id: 'chicken_biryani',
    dishName: 'Hyderabadi Chicken Biryani',
    aliases: ['biryani', 'chicken biryani', 'dum biryani', 'murgh biryani', 'hyderabadi biryani', 'lucknowi biryani', 'veg biryani', 'paneer biryani'],
    baseServings: 4,
    prepNote: 'Marinate chicken with curd, biryani masala, and mint for 45 minutes before layering with par-boiled basmati rice and saffron aroma.',
    ingredients: [
      { ingredientName: 'Chicken Curry Cut', baseAmount: 500, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['curry cut', 'chicken'], essential: true },
      { ingredientName: 'Aged Basmati Rice', baseAmount: 500, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['basmati rice', 'basmati'], essential: true },
      { ingredientName: 'Red Onions (for Birista)', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Creamy Curd / Dahi', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 400, searchKeywords: ['curd', 'dahi'], essential: true },
      { ingredientName: 'Ginger & Garlic', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic', 'ginger'], essential: true },
      { ingredientName: 'Fresh Coriander & Mint Leaves', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander', 'mint'], essential: true },
      { ingredientName: 'Hyderabadi Biryani Masala', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 50, searchKeywords: ['biryani masala'], essential: true },
      { ingredientName: 'Whole Biryani Spices', baseAmount: 25, unitLabel: 'g', packGramsOrUnits: 50, searchKeywords: ['whole spices', 'khada masala'], essential: true },
      { ingredientName: 'Cooking Oil (for Birista)', baseAmount: 60, unitLabel: 'ml', packGramsOrUnits: 1000, searchKeywords: ['cooking oil', 'sunflower oil'], essential: true, ambiguousCategory: 'cooking_oil' },
      { ingredientName: 'Pure Desi Ghee', baseAmount: 60, unitLabel: 'ml', packGramsOrUnits: 500, searchKeywords: ['ghee', 'desi ghee'], essential: false, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Fresh Lemons', baseAmount: 2, unitLabel: 'pcs', packGramsOrUnits: 6, searchKeywords: ['lemon', 'nimbu'], essential: false },
    ],
  },
  {
    id: 'paneer_butter_masala',
    dishName: 'Paneer Butter Masala',
    aliases: ['paneer butter masala', 'paneer makhani', 'butter paneer', 'shahi paneer', 'kadai paneer'],
    baseServings: 3,
    prepNote: 'Simmer vine tomatoes, cashews, and Kashmiri chilli until velvety, then finish with butter, cream, and kasuri methi.',
    ingredients: [
      { ingredientName: 'Fresh Paneer', baseAmount: 250, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['malai paneer', 'paneer'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato', 'tamatar'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 200, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Table Butter', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter', 'makkhan'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Fresh Cooking Cream', baseAmount: 80, unitLabel: 'ml', packGramsOrUnits: 250, searchKeywords: ['fresh cream', 'cream'], essential: true },
      { ingredientName: 'Whole Cashews (Kaju)', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['cashew', 'kaju'], essential: false },
      { ingredientName: 'Chilli (Kashmiri or Hot)', baseAmount: 15, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['kashmiri mirch', 'chilli powder'], essential: true, ambiguousCategory: 'chilli' },
      { ingredientName: 'Shahi Garam Masala', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['garam masala'], essential: true },
      { ingredientName: 'Kasuri Methi', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 50, searchKeywords: ['kasuri methi'], essential: false },
      { ingredientName: 'Ginger & Garlic', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic'], essential: true },
    ],
  },
  {
    id: 'masala_dosa',
    dishName: 'Crispy Masala Dosa & Chutney',
    aliases: ['dosa', 'masala dosa', 'plain dosa', 'idli dosa', 'uttapam'],
    baseServings: 3,
    prepNote: 'Temper mustard seeds, curry leaves, and green chillies with mashed potatoes, then spread crisp dosas on a hot tawa.',
    ingredients: [
      { ingredientName: 'Stone-Ground Dosa Batter', baseAmount: 600, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['dosa batter'], essential: true },
      { ingredientName: 'Curry Leaves & Potatoes', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['potato', 'curry leaves'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Green Chillies', baseAmount: 25, unitLabel: 'g', packGramsOrUnits: 150, searchKeywords: ['green chilli', 'hari mirch'], essential: true },
      { ingredientName: 'Cooking Oil (for Dosa)', baseAmount: 30, unitLabel: 'ml', packGramsOrUnits: 1000, searchKeywords: ['cooking oil', 'sunflower oil'], essential: true, ambiguousCategory: 'cooking_oil', pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Turmeric (Haldi) Powder', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['turmeric', 'haldi'], essential: true },
      { ingredientName: 'Pure Desi Ghee', baseAmount: 45, unitLabel: 'ml', packGramsOrUnits: 500, searchKeywords: ['ghee'], essential: false },
    ],
  },
  {
    id: 'arrabbiata_pasta',
    dishName: 'Classic Arrabbiata Penne Pasta',
    aliases: ['pasta', 'penne pasta', 'red sauce pasta', 'arrabbiata', 'italian pasta', 'macaroni', 'pasta night'],
    baseServings: 3,
    prepNote: 'Boil penne al dente, sauté garlic and capsicum in extra virgin olive oil, toss in arrabbiata sauce, and finish with cheese and oregano.',
    ingredients: [
      { ingredientName: 'Durum Wheat Penne Pasta', baseAmount: 350, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['penne', 'pasta'], essential: true },
      { ingredientName: 'Arrabbiata Pasta Sauce', baseAmount: 300, unitLabel: 'g', packGramsOrUnits: 350, searchKeywords: ['pasta sauce', 'arrabbiata'], essential: true },
      { ingredientName: 'Green Capsicum', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['capsicum'], essential: false },
      { ingredientName: 'Amul Processed Cheese Slices', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['cheese slices', 'cheese'], essential: false },
      { ingredientName: 'Cooking Oil / Olive Oil', baseAmount: 30, unitLabel: 'ml', packGramsOrUnits: 500, searchKeywords: ['olive oil', 'cooking oil'], essential: true, ambiguousCategory: 'cooking_oil' },
      { ingredientName: 'Italian Oregano & Chilli Flakes', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 60, searchKeywords: ['oregano', 'chilli flakes'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Garlic & Ginger', baseAmount: 30, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['garlic', 'ginger garlic'], essential: true },
    ],
  },
  {
    id: 'palak_paneer',
    dishName: 'Restaurant-Style Palak Paneer',
    aliases: ['palak paneer', 'saag paneer', 'spinach paneer'],
    baseServings: 3,
    prepNote: 'Blanch baby spinach for vibrant green colour, blend with green chillies, and fold in golden-seared paneer cubes.',
    ingredients: [
      { ingredientName: 'Baby Spinach (Palak)', baseAmount: 250, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['spinach', 'palak'], essential: true },
      { ingredientName: 'Fresh Paneer', baseAmount: 200, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['malai paneer', 'paneer'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato'], essential: true },
      { ingredientName: 'Ginger & Garlic', baseAmount: 30, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic'], essential: true },
      { ingredientName: 'Green Chillies', baseAmount: 20, unitLabel: 'g', packGramsOrUnits: 150, searchKeywords: ['green chilli'], essential: true },
      { ingredientName: 'Fresh Cooking Cream', baseAmount: 50, unitLabel: 'ml', packGramsOrUnits: 250, searchKeywords: ['cream'], essential: false },
      { ingredientName: 'Shahi Garam Masala', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['garam masala'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
    ],
  },
  {
    id: 'dal_tadka_chawal',
    dishName: 'Home-Style Dal Tadka & Jeera Rice',
    aliases: ['dal tadka', 'dal chawal', 'dal fry', 'jeera rice', 'sambar rice'],
    baseServings: 2,
    prepNote: 'Pressure cook toor dal with haldi and finish with a sizzling desi ghee tadka of jeera, garlic, and Kashmiri chilli.',
    ingredients: [
      { ingredientName: 'Unpolished Toor Dal', baseAmount: 200, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['toor dal', 'dal'], essential: true },
      { ingredientName: 'Basmati Rice', baseAmount: 250, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['basmati rice', 'rice'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 120, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion'], essential: true },
      { ingredientName: 'Vine Tomatoes', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato'], essential: true },
      { ingredientName: 'Pure Desi Ghee', baseAmount: 35, unitLabel: 'ml', packGramsOrUnits: 500, searchKeywords: ['ghee'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Kashmiri Red Chilli Powder', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['kashmiri mirch'], essential: true },
      { ingredientName: 'Turmeric (Haldi)', baseAmount: 8, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['turmeric', 'haldi'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Fresh Coriander', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander'], essential: false },
    ],
  },
  {
    id: 'butter_chicken',
    dishName: 'Creamy Chicken Curry / Butter Chicken',
    aliases: ['butter chicken', 'chicken curry', 'chicken masala', 'murgh makhani', 'kadai chicken'],
    baseServings: 4,
    prepNote: 'Simmer marinated boneless or curry-cut chicken in spiced tomato-butter gravy finished with cream and kasuri methi.',
    ingredients: [
      { ingredientName: 'Chicken Curry Cut', baseAmount: 500, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['curry cut', 'chicken'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato', 'tamatar'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 250, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Table Butter', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter', 'makkhan'], essential: true },
      { ingredientName: 'Fresh Cooking Cream', baseAmount: 100, unitLabel: 'ml', packGramsOrUnits: 250, searchKeywords: ['fresh cream', 'cream'], essential: true },
      { ingredientName: 'Ginger & Garlic', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic'], essential: true },
      { ingredientName: 'Kashmiri Red Chilli Powder', baseAmount: 15, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['kashmiri mirch'], essential: true },
      { ingredientName: 'Shahi Garam Masala', baseAmount: 15, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['garam masala'], essential: true },
      { ingredientName: 'Kasuri Methi', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 50, searchKeywords: ['kasuri methi'], essential: false },
    ],
  },
  {
    id: 'egg_curry_omelette',
    dishName: 'Spiced Masala Omelette & Egg Curry',
    aliases: ['omelette', 'omlette', 'egg curry', 'anda bhurji', 'egg bhurji', 'anda curry'],
    baseServings: 2,
    prepNote: 'Whisk farm-fresh brown eggs with finely chopped onions, tomatoes, green chillies, turmeric, and coriander.',
    ingredients: [
      { ingredientName: 'Farm Fresh Brown Eggs', baseAmount: 6, unitLabel: 'pcs', packGramsOrUnits: 6, searchKeywords: ['eggs', 'brown eggs', 'anda'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato', 'tamatar'], essential: true },
      { ingredientName: 'Green Chillies', baseAmount: 20, unitLabel: 'g', packGramsOrUnits: 150, searchKeywords: ['green chilli', 'hari mirch'], essential: true },
      { ingredientName: 'Coriander & Mint Leaves', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander'], essential: false },
      { ingredientName: 'Table Butter', baseAmount: 30, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter'], essential: false },
    ],
  },
  {
    id: 'chole_bhature',
    dishName: 'Punjabi Chole Bhature Feast',
    aliases: ['chole bhature', 'chole', 'chana masala', 'amritsari chole', 'bhature'],
    baseServings: 4,
    prepNote: 'Simmer tangy onion-tomato gravy with garam masala, ginger-garlic, and kasuri methi; serve hot with fluffy wheat-flour bhature and nimbu.',
    ingredients: [
      { ingredientName: 'Whole Wheat Chakki Atta (for Bhature)', baseAmount: 500, unitLabel: 'g', packGramsOrUnits: 5000, searchKeywords: ['chakki atta', 'atta'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 300, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 350, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato', 'tamatar'], essential: true },
      { ingredientName: 'Ginger & Garlic', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic'], essential: true },
      { ingredientName: 'Green Chillies', baseAmount: 25, unitLabel: 'g', packGramsOrUnits: 150, searchKeywords: ['green chilli'], essential: true },
      { ingredientName: 'Creamy Curd (for dough)', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 400, searchKeywords: ['curd', 'dahi'], essential: true },
      { ingredientName: 'Shahi Garam Masala', baseAmount: 20, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['garam masala'], essential: true },
      { ingredientName: 'Coriander (Dhania) Powder', baseAmount: 20, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander powder', 'dhania'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Cooking Oil (for frying)', baseAmount: 150, unitLabel: 'ml', packGramsOrUnits: 1000, searchKeywords: ['cooking oil', 'sunflower oil'], essential: true, ambiguousCategory: 'cooking_oil' },
      { ingredientName: 'Fresh Lemons', baseAmount: 2, unitLabel: 'pcs', packGramsOrUnits: 6, searchKeywords: ['lemon', 'nimbu'], essential: false },
    ],
  },
  {
    id: 'rajma_chawal',
    dishName: 'Jammu-Style Rajma Chawal',
    aliases: ['rajma chawal', 'rajma', 'rajma masala', 'rajma rice'],
    baseServings: 3,
    prepNote: 'Slow-simmer spiced tomato-onion masala with desi ghee, jeera, and fresh coriander; pair with steamed aromatic basmati rice.',
    ingredients: [
      { ingredientName: 'Aged Basmati Rice', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['basmati rice', 'rice'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 250, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion', 'pyaaz'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 350, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato', 'tamatar'], essential: true },
      { ingredientName: 'Ginger & Garlic', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic'], essential: true },
      { ingredientName: 'Kashmiri Red Chilli Powder', baseAmount: 15, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['kashmiri mirch'], essential: true },
      { ingredientName: 'Pure Desi Ghee', baseAmount: 45, unitLabel: 'ml', packGramsOrUnits: 500, searchKeywords: ['ghee'], essential: true, pantryFlag: 'Bought 4 days ago — Already in pantry?' },
      { ingredientName: 'Fresh Coriander & Mint', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander'], essential: false },
    ],
  },
  {
    id: 'pav_bhaji',
    dishName: 'Mumbai Butter Pav Bhaji',
    aliases: ['pav bhaji', 'mumbai pav bhaji', 'bhaji'],
    baseServings: 4,
    prepNote: 'Mash boiled potatoes and green capsicum in sizzling butter, Kashmiri chilli, and tangy tomatoes; toast soft bread rolls with Amul butter.',
    ingredients: [
      { ingredientName: 'Potatoes & Curry Mix', baseAmount: 500, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['potato'], essential: true },
      { ingredientName: 'Vine Ripened Tomatoes', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 250, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion'], essential: true },
      { ingredientName: 'Green Capsicum', baseAmount: 200, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['capsicum'], essential: true },
      { ingredientName: 'Table Butter', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter', 'makkhan'], essential: true },
      { ingredientName: 'Whole Wheat Bread / Pav Rolls', baseAmount: 1, unitLabel: 'pack', packGramsOrUnits: 1, searchKeywords: ['bread', 'wheat bread'], essential: true },
      { ingredientName: 'Kashmiri Red Chilli Powder', baseAmount: 20, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['kashmiri mirch'], essential: true },
      { ingredientName: 'Fresh Lemons', baseAmount: 3, unitLabel: 'pcs', packGramsOrUnits: 6, searchKeywords: ['lemon'], essential: false },
    ],
  },
  {
    id: 'aloo_paratha',
    dishName: 'Dhaba-Style Aloo Paratha & Dahi',
    aliases: ['aloo paratha', 'paratha', 'stuffed paratha', 'breakfast paratha'],
    baseServings: 3,
    prepNote: 'Stuff spiced mashed potato, green chilli, and coriander into soft whole wheat atta dough; pan-roast with desi ghee and serve with thick curd.',
    ingredients: [
      { ingredientName: 'Whole Wheat Chakki Atta', baseAmount: 450, unitLabel: 'g', packGramsOrUnits: 5000, searchKeywords: ['chakki atta', 'atta'], essential: true },
      { ingredientName: 'Baby Potatoes', baseAmount: 450, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['potato'], essential: true },
      { ingredientName: 'Green Chillies', baseAmount: 25, unitLabel: 'g', packGramsOrUnits: 150, searchKeywords: ['green chilli'], essential: true },
      { ingredientName: 'Fresh Coriander & Mint', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander'], essential: true },
      { ingredientName: 'Pure Desi Ghee / Butter', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter', 'ghee'], essential: true },
      { ingredientName: 'Creamy Curd / Dahi', baseAmount: 400, unitLabel: 'g', packGramsOrUnits: 400, searchKeywords: ['curd', 'dahi'], essential: true },
    ],
  },
  {
    id: 'masala_maggi',
    dishName: 'Street-Style Veggie Masala Maggi',
    aliases: ['maggi', 'masala maggi', 'noodles', '2 minute noodles', 'cheese maggi'],
    baseServings: 2,
    prepNote: 'Sauté diced onions, tomatoes, green capsicum, and chillies in butter before simmering Maggi noodles and topping with melted cheese.',
    ingredients: [
      { ingredientName: 'Maggi 2-Minute Masala Noodles', baseAmount: 2, unitLabel: 'packs', packGramsOrUnits: 1, searchKeywords: ['maggi', 'noodles'], essential: true },
      { ingredientName: 'Red Onions', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['onion'], essential: true },
      { ingredientName: 'Vine Tomatoes', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato'], essential: true },
      { ingredientName: 'Green Capsicum', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['capsicum'], essential: false },
      { ingredientName: 'Table Butter', baseAmount: 25, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter'], essential: false },
      { ingredientName: 'Cheese Slices / Blend', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['cheese slices', 'cheese'], essential: false },
    ],
  },
  {
    id: 'cheese_sandwich',
    dishName: 'Bombay Grilled Cheese Sandwich',
    aliases: ['sandwich', 'cheese sandwich', 'grilled sandwich', 'veg sandwich', 'club sandwich'],
    baseServings: 2,
    prepNote: 'Layer crisp capsicum, tomato, onion, mint chutney, and Amul cheese slices between butter-toasted whole wheat bread.',
    ingredients: [
      { ingredientName: '100% Whole Wheat Bread', baseAmount: 1, unitLabel: 'pack', packGramsOrUnits: 1, searchKeywords: ['bread', 'wheat bread'], essential: true },
      { ingredientName: 'Amul Cheese Slices', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['cheese slices', 'cheese'], essential: true },
      { ingredientName: 'Table Butter', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter'], essential: true },
      { ingredientName: 'Green Capsicum', baseAmount: 120, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['capsicum'], essential: true },
      { ingredientName: 'Vine Tomatoes', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['tomato'], essential: true },
      { ingredientName: 'Fresh Coriander & Mint', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander', 'mint'], essential: false },
      { ingredientName: 'Tomato Ketchup', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['ketchup'], essential: false },
    ],
  },
  {
    id: 'white_sauce_pasta',
    dishName: 'Creamy Alfredo / White Sauce Pasta',
    aliases: ['white sauce pasta', 'alfredo pasta', 'creamy pasta', 'cheesy pasta', 'bechamel pasta'],
    baseServings: 3,
    prepNote: 'Melt butter with wheat flour and milk to make a silky white sauce, fold in mozzarella-cheddar cheese, capsicum, and oregano.',
    ingredients: [
      { ingredientName: 'Durum Wheat Penne Pasta', baseAmount: 350, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['penne', 'pasta'], essential: true },
      { ingredientName: 'Fresh Toned Milk', baseAmount: 400, unitLabel: 'ml', packGramsOrUnits: 1000, searchKeywords: ['milk', 'taaza'], essential: true },
      { ingredientName: 'Table Butter', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter'], essential: true },
      { ingredientName: 'Amul Processed Cheese Slices', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['cheese slices', 'cheese'], essential: true },
      { ingredientName: 'Fresh Cooking Cream', baseAmount: 80, unitLabel: 'ml', packGramsOrUnits: 250, searchKeywords: ['cream'], essential: false },
      { ingredientName: 'Green Capsicum', baseAmount: 120, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['capsicum'], essential: true },
      { ingredientName: 'Italian Oregano & Chilli Flakes', baseAmount: 10, unitLabel: 'g', packGramsOrUnits: 60, searchKeywords: ['oregano', 'italian'], essential: true },
    ],
  },
  {
    id: 'protein_oat_bowl',
    dishName: 'High-Protein Fruit & Peanut Butter Oat Bowl',
    aliases: ['oats', 'oatmeal', 'smoothie bowl', 'protein breakfast', 'overnight oats', 'muesli bowl'],
    baseServings: 2,
    prepNote: 'Simmer rolled oats in toned milk or yogurt, swirl in unsweetened peanut butter, and top with sliced bananas and crunchy pomegranate.',
    ingredients: [
      { ingredientName: 'Saffola Gold Rolled Oats', baseAmount: 150, unitLabel: 'g', packGramsOrUnits: 1000, searchKeywords: ['oats', 'saffola'], essential: true },
      { ingredientName: 'Unsweetened Peanut Butter', baseAmount: 60, unitLabel: 'g', packGramsOrUnits: 350, searchKeywords: ['peanut butter', 'pintola'], essential: true },
      { ingredientName: 'Fresh Milk / Greek Yogurt', baseAmount: 350, unitLabel: 'ml', packGramsOrUnits: 1000, searchKeywords: ['milk', 'greek yogurt'], essential: true },
      { ingredientName: 'Cavendish Bananas', baseAmount: 4, unitLabel: 'pcs', packGramsOrUnits: 6, searchKeywords: ['banana'], essential: true },
      { ingredientName: 'Pomegranate / Apples', baseAmount: 200, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['pomegranate', 'apple'], essential: false },
    ],
  },
  {
    id: 'chicken_tikka',
    dishName: 'Tandoori Chicken Tikka & Mint Dip',
    aliases: ['chicken tikka', 'tandoori chicken', 'tikka', 'grilled chicken'],
    baseServings: 3,
    prepNote: 'Marinate boneless chicken breast cubes in thick curd, Kashmiri chilli, ginger-garlic, and lemon juice before pan-searing in butter.',
    ingredients: [
      { ingredientName: 'Tender Boneless Chicken Breast', baseAmount: 500, unitLabel: 'g', packGramsOrUnits: 500, searchKeywords: ['boneless chicken', 'chicken breast'], essential: true },
      { ingredientName: 'Thick Creamed Curd', baseAmount: 200, unitLabel: 'g', packGramsOrUnits: 400, searchKeywords: ['curd', 'dahi'], essential: true },
      { ingredientName: 'Ginger & Garlic', baseAmount: 50, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['ginger garlic'], essential: true },
      { ingredientName: 'Kashmiri Red Chilli Powder', baseAmount: 15, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['kashmiri mirch'], essential: true },
      { ingredientName: 'Fresh Coriander & Mint', baseAmount: 100, unitLabel: 'g', packGramsOrUnits: 200, searchKeywords: ['coriander', 'mint'], essential: true },
      { ingredientName: 'Fresh Lemons', baseAmount: 2, unitLabel: 'pcs', packGramsOrUnits: 6, searchKeywords: ['lemon'], essential: true },
      { ingredientName: 'Table Butter', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 100, searchKeywords: ['butter'], essential: false },
    ],
  },
  {
    id: 'evening_chai_snacks',
    dishName: 'Monsoon Masala Chai & Crispy Snack Platter',
    aliases: ['chai', 'masala chai', 'tea time', 'evening snacks', 'snacks party'],
    baseServings: 4,
    prepNote: 'Brew Assam spiced chai with full-cream milk and ginger; plate crisp kettle chips, Bikaneri bhujia, and warm gulab jamun.',
    ingredients: [
      { ingredientName: 'Assam Gold Masala Chai', baseAmount: 40, unitLabel: 'g', packGramsOrUnits: 250, searchKeywords: ['masala chai', 'tea'], essential: true },
      { ingredientName: 'Amul Gold Full Cream Milk', baseAmount: 500, unitLabel: 'ml', packGramsOrUnits: 1000, searchKeywords: ['amul gold', 'milk'], essential: true },
      { ingredientName: 'Britannia Good Day Cookies', baseAmount: 1, unitLabel: 'pack', packGramsOrUnits: 1, searchKeywords: ['good day', 'cookies'], essential: true },
      { ingredientName: "Lay's Magic Masala Chips", baseAmount: 1, unitLabel: 'pack', packGramsOrUnits: 1, searchKeywords: ['lays', 'chips'], essential: true },
      { ingredientName: "Haldiram's Aloo Bhujia", baseAmount: 1, unitLabel: 'pack', packGramsOrUnits: 1, searchKeywords: ['bhujia', 'haldiram'], essential: false },
      { ingredientName: 'Dark Fantasy Choco Fills', baseAmount: 1, unitLabel: 'pack', packGramsOrUnits: 1, searchKeywords: ['dark fantasy', 'choco'], essential: false },
    ],
  },
];

const FILLER_WORDS = new Set([
  'i', 'want', 'to', 'make', 'cook', 'buy', 'get', 'find', 'search', 'need', 'some',
  'for', 'with', 'and', 'or', 'the', 'a', 'an', 'of', 'in', 'on', 'me', 'please',
  'fresh', 'pack', 'packs', 'packet', 'kg', 'gm', 'gms', 'grams', 'ml', 'litre',
  'people', 'person', 'persons', 'serving', 'servings', 'plates', 'log', 'logon',
  'ke', 'liye', 'ka', 'ki', 'ko', 'saman', 'saaman', 'chahiye', 'banane', 'hai',
]);

function tokenizeIngredientQuery(prompt: string): string[] {
  return prompt
    .toLowerCase()
    .replace(/\bbanana\s+(?:hai|chahiye|chahie)\b/g, ' ')
    .split(/[^a-z0-9]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !FILLER_WORDS.has(w) && !/^\d+$/.test(w));
}

function singularize(token: string): string {
  if (token.endsWith('ies') && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && token.length > 3) return token.slice(0, -1);
  return token;
}

function scoreCatalogueItemForIngredientQuery(product: Product, rawLower: string, tokens: string[]): number {
  const nameLower = product.name.toLowerCase();
  const brandLower = product.brand.toLowerCase();
  const catLower = product.category.toLowerCase();
  const descLower = product.description.toLowerCase();
  const tagsLower = product.tags.map((t) => t.toLowerCase());
  let score = 0;

  if (rawLower.length >= 2) {
    if (nameLower.includes(rawLower)) score += 60;
    if (tagsLower.some((t) => t === rawLower)) score += 65;
    else if (tagsLower.some((t) => t.includes(rawLower))) score += 35;
  }

  for (const token of tokens) {
    const stem = singularize(token);
    if (tagsLower.some((t) => t === token || t === stem)) score += 50;
    else if (tagsLower.some((t) => t.includes(stem))) score += 26;

    if (nameLower.includes(token) || nameLower.includes(stem)) score += 35;
    if (brandLower.includes(stem)) score += 20;
    if (catLower.includes(stem)) score += 16;
    if (descLower.includes(stem)) score += 10;
  }

  return score;
}

export function extractServingsFromPrompt(prompt: string): number {
  const lower = prompt.toLowerCase();
  const match = lower.match(/(?:for|serve|serves|serving|logon|logo|people|persons|ppl|jan)\s*(\d{1,2})|(\d{1,2})\s*(?:people|persons|servings|plates|log|logon|members|ppl)/i);
  if (match) {
    const n = Number(match[1] ?? match[2]);
    if (Number.isFinite(n) && n >= 1 && n <= 20) return n;
  }
  return 2;
}

export function detectLanguageFromPrompt(prompt: string): 'English' | 'Hinglish' {
  const hinglishWords = [
    'banane', 'bnana', 'banao', 'chahiye', 'chahie', 'karna', 'karni',
    'ke liye', 'logon', 'logo', 'saman', 'saaman', 'masala', 'pyaaz', 'tamatar',
    'aaj', 'raat', 'subah', 'ghar', 'pe', 'aur', 'mujhe', 'humko', 'chai',
  ];
  const lower = prompt.toLowerCase();
  const hits = hinglishWords.filter((w) => lower.includes(w));
  if (/\bbanana\s+(?:hai|chahiye|chahie)\b/.test(lower)) hits.push('banana hai');
  return hits.length >= 1 ? 'Hinglish' : 'English';
}

export function buildLocalRecipeFallback(
  prompt: string,
  catalogue: Product[] = INITIAL_PRODUCTS,
  options?: { servingsOverride?: number; regionalVariant?: string },
): {
  dishName: string;
  servings: number;
  languageDetected: 'English' | 'Hinglish';
  prepNote: string;
  rawIngredients: RawRecipeIngredient[];
  variantPrompt?: {
    question: string;
    options: Array<{ id: string; label: string; description: string }>;
  };
  selectedVariant?: string;
} {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const servings = options?.servingsOverride ?? extractServingsFromPrompt(trimmed);
  const languageDetected = detectLanguageFromPrompt(trimmed);

  let matched: LocalRecipeTemplate | null = null;
  let bestScore = 0;

  for (const template of LOCAL_RECIPE_TEMPLATES) {
    let score = 0;
    for (const alias of template.aliases) {
      if (lower.includes(alias)) {
        score += alias.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      matched = template;
    }
  }

  // If no multi-ingredient dish template matched, decompose multi-ingredient prompts & search the catalogue
  if (!matched) {
    const TOKEN_SYNONYMS: Record<string, string> = {
      toast: 'bread',
      roti: 'atta',
      chapati: 'atta',
      sabzi: 'potato',
      curd: 'dahi',
      yogurt: 'curd',
      soda: 'coca',
      cola: 'coca',
    };
    const tokens = tokenizeIngredientQuery(trimmed).map((t) => TOKEN_SYNONYMS[t] ?? t);
    const clauses = trimmed
      .toLowerCase()
      .split(/[,+&]|\band\b|\bwith\b/i)
      .map((c) => c.trim())
      .filter((c) => c.length >= 2);

    const pickedProducts: Product[] = [];
    const seenProductIds = new Set<string>();

    // First pass: check explicit multi-clause lists (e.g. "olive oil and garlic")
    if (clauses.length > 1) {
      for (const clause of clauses) {
        const clauseTokens = tokenizeIngredientQuery(clause).map((t) => TOKEN_SYNONYMS[t] ?? t);
        const topForClause = catalogue
          .map((product) => ({
            product,
            score: scoreCatalogueItemForIngredientQuery(product, clause, clauseTokens),
          }))
          .filter((entry) => entry.score >= 22)
          .sort((a, b) => b.score - a.score)[0];
        if (topForClause && !seenProductIds.has(topForClause.product.id)) {
          pickedProducts.push(topForClause.product);
          seenProductIds.add(topForClause.product.id);
        }
      }
    }

    // Second pass: if prompt has multiple distinct food words (e.g. "peanut butter banana toast"), match multi-word combos & individual ingredients
    if (tokens.length >= 2 && clauses.length <= 1) {
      const coveredIndices = new Set<number>();
      for (let i = 0; i < tokens.length - 1; i += 1) {
        const bigram = `${tokens[i]} ${tokens[i + 1]}`;
        const bigramMatch = catalogue
          .map((product) => ({
            product,
            score: scoreCatalogueItemForIngredientQuery(product, bigram, [tokens[i], tokens[i + 1]]),
          }))
          .filter((entry) => {
            const nameAndTags = `${entry.product.name} ${entry.product.tags.join(' ')}`.toLowerCase();
            return entry.score >= 60 && nameAndTags.includes(bigram);
          })
          .sort((a, b) => b.score - a.score)[0];
        if (bigramMatch && !seenProductIds.has(bigramMatch.product.id)) {
          pickedProducts.push(bigramMatch.product);
          seenProductIds.add(bigramMatch.product.id);
          coveredIndices.add(i);
          coveredIndices.add(i + 1);
        }
      }

      for (let i = 0; i < tokens.length; i += 1) {
        if (coveredIndices.has(i) || pickedProducts.length >= 8) continue;
        const token = tokens[i];
        const bestTokenSku = catalogue
          .map((product) => ({
            product,
            score: scoreCatalogueItemForIngredientQuery(product, token, [token]),
          }))
          .filter((entry) => entry.score >= 30)
          .sort((a, b) => b.score - a.score)[0];
        if (bestTokenSku && !seenProductIds.has(bestTokenSku.product.id)) {
          pickedProducts.push(bestTokenSku.product);
          seenProductIds.add(bestTokenSku.product.id);
        }
      }
    }

    // Third pass: full query phrase match (ideal for single items like "tomato", "paneer", "brown eggs")
    if (pickedProducts.length === 0 || (tokens.length <= 2 && clauses.length <= 1)) {
      const scoredProducts = catalogue
        .map((product) => ({
          product,
          score: scoreCatalogueItemForIngredientQuery(product, lower, tokens),
        }))
        .filter((entry) => entry.score >= 16)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      for (const entry of scoredProducts) {
        if (pickedProducts.length >= 8) break;
        if (!seenProductIds.has(entry.product.id)) {
          pickedProducts.push(entry.product);
          seenProductIds.add(entry.product.id);
        }
      }
    }

    const displayQuery = trimmed.slice(0, 60);

    if (pickedProducts.length > 0) {
      const packsNeeded = Math.max(1, Math.min(6, Math.ceil(servings / 4)));
      const rawIngredients: RawRecipeIngredient[] = pickedProducts.map((product) => ({
        ingredientName: product.name,
        requiredQuantity: `${packsNeeded} × ${product.unit}`,
        packsNeeded,
        searchKeywords: [product.name, ...product.tags.slice(0, 3)],
        essential: true,
      }));

      return {
        dishName: `Ingredient Match: ${displayQuery}`,
        servings,
        languageDetected,
        prepNote: `Found ${pickedProducts.length} matching ${pickedProducts.length === 1 ? 'grocery item' : 'grocery items'} for "${displayQuery}". Adjust packs or accept smart alternatives for out-of-stock picks.`,
        rawIngredients,
      };
    }

    return {
      dishName: `Ingredient Search: ${displayQuery}`,
      servings,
      languageDetected,
      prepNote: `No exact product matched "${displayQuery}" in our current ${catalogue.length}-item catalogue. Try browsing all categories or searching another staple.`,
      rawIngredients: [
        {
          ingredientName: displayQuery || 'Requested ingredient',
          requiredQuantity: '1 pack',
          packsNeeded: 1,
          searchKeywords: tokens.length > 0 ? tokens : [lower],
          essential: true,
        },
      ],
    };
  }

  // Dish template matched
  const isVegRequested =
    lower.includes('veg ') || lower.includes('vegetarian') || lower.includes('paneer biryani');
  const scale = servings / matched.baseServings;

  const explicitlyHyderabadi = lower.includes('hyderabadi');
  const explicitlyLucknowi = lower.includes('lucknowi') || lower.includes('awadhi');
  const chosenVariant =
    options?.regionalVariant ||
    (explicitlyLucknowi ? 'lucknowi' : explicitlyHyderabadi ? 'hyderabadi' : undefined);

  const variantPrompt =
    matched.id === 'chicken_biryani' && !explicitlyHyderabadi && !explicitlyLucknowi
      ? {
          question: 'Hyderabadi or Lucknowi style?',
          options: [
            {
              id: 'hyderabadi',
              label: 'Hyderabadi Dum',
              description: 'Spiced masala, green chillies & crisp birista',
            },
            {
              id: 'lucknowi',
              label: 'Lucknowi Awadhi',
              description: 'Fragrant kewra essence, whole spices & subtle richness',
            },
          ],
        }
      : undefined;

  let templateIngredients = [...matched.ingredients];
  if (matched.id === 'chicken_biryani' && chosenVariant === 'lucknowi') {
    templateIngredients = templateIngredients.map((ing) =>
      ing.ingredientName.includes('Hyderabadi Biryani Masala')
        ? {
            ingredientName: 'Kevda & Rose Biryani Essence',
            baseAmount: 15,
            unitLabel: 'ml',
            packGramsOrUnits: 50,
            searchKeywords: ['kevda', 'biryani essence'],
            essential: true,
          }
        : ing,
    );
  }

  const rawIngredients: RawRecipeIngredient[] = templateIngredients.map((item) => {
    let ingredientName = item.ingredientName;
    let searchKeywords = [...item.searchKeywords];

    if (
      matched.id === 'chicken_biryani' &&
      isVegRequested &&
      item.ingredientName.toLowerCase().includes('chicken')
    ) {
      ingredientName = 'Fresh Paneer / Soya Chunks';
      searchKeywords = ['paneer', 'soya chunks'];
    }

    const scaledAmount = Math.max(1, Math.round(item.baseAmount * scale));
    const packsNeeded = Math.max(1, Math.min(8, Math.ceil(scaledAmount / item.packGramsOrUnits)));

    return {
      ingredientName,
      requiredQuantity: `${scaledAmount} ${item.unitLabel}`,
      packsNeeded,
      searchKeywords,
      essential: item.essential,
      ...(item.pantryFlag ? { pantryFlag: item.pantryFlag } : {}),
      ...(item.ambiguousCategory ? { ambiguousCategory: item.ambiguousCategory } : {}),
    };
  });

  let dishName = matched.dishName;
  if (matched.id === 'chicken_biryani') {
    if (isVegRequested) {
      dishName =
        chosenVariant === 'lucknowi'
          ? 'Lucknowi Veg Dum Biryani'
          : 'Hyderabadi Veg Dum Biryani';
    } else if (chosenVariant === 'lucknowi') {
      dishName = 'Lucknowi Awadhi Chicken Biryani';
    }
  }

  return {
    dishName,
    servings,
    languageDetected,
    prepNote:
      chosenVariant === 'lucknowi'
        ? 'Infuse basmati rice with kewra water and whole spices, layering tenderly marinated meat for authentic Awadhi dum.'
        : matched.prepNote,
    rawIngredients,
    variantPrompt,
    selectedVariant: chosenVariant,
  };
}
