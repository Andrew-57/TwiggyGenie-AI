import re
from typing import Optional

CUISINE_SLUGS = {
    "south indian": "south-indian",
    "north indian": "north-indian",
    "chinese": "chinese",
    "biryani": "biryani",
    "desserts": "desserts",
    "street food": "street-food",
    "healthy": "healthy",
    "seafood": "seafood",
}

DISH_BASE_SLUGS = {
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
    "rasmalai": "rasmalai",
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
    "dabeli": "dabeli",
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
}


def _slugify(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")


def _base_dish_name(name: str) -> str:
    return re.sub(r"\s*\([^)]*\)\s*$", "", name or "").strip().lower()


def get_restaurant_image_url(cuisine: Optional[str], restaurant_id: Optional[str] = None) -> str:
    if restaurant_id and re.match(r"^R\d{3}$", restaurant_id.strip().upper()):
        return f"/images/restaurants/{restaurant_id.strip().upper()}.jpg"
    key = (cuisine or "").strip().lower()
    slug = CUISINE_SLUGS.get(key)
    if slug:
        return f"/images/cuisines/{slug}.jpg"
    return "/images/indian-feast.jpg"


def get_dish_image_url(dish_name: Optional[str], fallback_cuisine: Optional[str] = None) -> str:
    base = _base_dish_name(dish_name or "")
    slug = DISH_BASE_SLUGS.get(base)
    if slug:
        return f"/images/dishes/{slug}.jpg"
    # Partial keyword fallback before cuisine cover
    for known, known_slug in DISH_BASE_SLUGS.items():
        if known in base or base in known:
            return f"/images/dishes/{known_slug}.jpg"
    if fallback_cuisine:
        return get_restaurant_image_url(fallback_cuisine)
    return "/images/indian-feast.jpg"
