const CUISINE_SLUGS: Record<string, string> = {
  "south indian": "south-indian",
  "north indian": "north-indian",
  chinese: "chinese",
  biryani: "biryani",
  desserts: "desserts",
  "street food": "street-food",
  healthy: "healthy",
  seafood: "seafood",
};

const DISH_BASE_SLUGS: Record<string, string> = {
  "crab masala": "crab-masala",
  "fish fry": "fish-fry",
  "prawn curry": "prawn-curry",
  "veg thali": "veg-thali",
  "grilled chicken bowl": "grilled-chicken-bowl",
  "millet khichdi": "millet-khichdi",
  "sprouts chaat": "sprouts-chaat",
  "paneer tikka salad": "paneer-tikka-salad",
  "hyderabadi chicken biryani": "hyderabadi-chicken-biryani",
  "quinoa salad": "quinoa-salad",
  "veg dum biryani": "veg-dum-biryani",
  "gulab jamun": "gulab-jamun",
  "egg biryani": "egg-biryani",
  "paneer biryani": "paneer-biryani",
  "mutton biryani": "mutton-biryani",
  rasmalai: "rasmalai",
  "mysore masala dosa": "mysore-masala-dosa",
  "rava upma": "rava-upma",
  "masala dosa": "masala-dosa",
  "veg manchurian": "veg-manchurian",
  "pav bhaji": "pav-bhaji",
  "bhel puri": "bhel-puri",
  "medu vada": "medu-vada",
  "lemon rice": "lemon-rice",
  "chilli paneer": "chilli-paneer",
  "veg hakka noodles": "veg-hakka-noodles",
  "fruit custard": "fruit-custard",
  "chocolate brownie": "chocolate-brownie",
  "chettinad chicken": "chettinad-chicken",
  "idli sambar": "idli-sambar",
  "schezwan fried rice": "schezwan-fried-rice",
  "vada pav": "vada-pav",
  dabeli: "dabeli",
  "chicken kathi roll": "chicken-kathi-roll",
  "kung pao chicken": "kung-pao-chicken",
  "egg fried rice": "egg-fried-rice",
  "pani puri": "pani-puri",
  "peanut chikki": "peanut-chikki",
  "jeera rice": "jeera-rice",
  "dal makhani": "dal-makhani",
  "paneer butter masala": "paneer-butter-masala",
  "kadai paneer": "kadai-paneer",
  "chole bhature": "chole-bhature",
  "aloo paratha": "aloo-paratha",
  "butter chicken": "butter-chicken",
  "rogan josh": "rogan-josh",
};

export function getRestaurantImageUrl(cuisine?: string | null, apiUrl?: string | null): string {
  if (apiUrl) return apiUrl;
  const slug = CUISINE_SLUGS[(cuisine || "").trim().toLowerCase()];
  return slug ? `/images/cuisines/${slug}.jpg` : "/images/indian-feast.jpg";
}

export function getDishImageUrl(
  name?: string | null,
  apiUrl?: string | null,
  fallbackCuisine?: string | null
): string {
  if (apiUrl) return apiUrl;
  const base = (name || "").replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
  if (DISH_BASE_SLUGS[base]) return `/images/dishes/${DISH_BASE_SLUGS[base]}.jpg`;
  for (const [known, slug] of Object.entries(DISH_BASE_SLUGS)) {
    if (base.includes(known) || known.includes(base)) return `/images/dishes/${slug}.jpg`;
  }
  return getRestaurantImageUrl(fallbackCuisine);
}
