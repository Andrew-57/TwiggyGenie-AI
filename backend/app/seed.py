import json
from pathlib import Path
from sqlalchemy.orm import Session
from app.models import Dish, Restaurant


def seed_database(db: Session, dataset_dir: Path | None = None) -> tuple[int, int]:
    existing = db.query(Restaurant).count()
    if existing > 0:
        return existing, db.query(Dish).count()

    if dataset_dir is None:
        local_ds = Path(__file__).resolve().parents[1] / "dataset" / "twiggy_genie_v1"
        repo_ds = Path(__file__).resolve().parents[2] / "dataset" / "twiggy_genie_v1"
        dataset_dir = local_ds if local_ds.exists() else repo_ds

    restaurants_data = json.loads((dataset_dir / "restaurants.json").read_text(encoding="utf-8"))
    dishes_data = json.loads((dataset_dir / "dishes.json").read_text(encoding="utf-8"))

    for r in restaurants_data:
        db.add(
            Restaurant(
                id=r["id"],
                name=r["name"],
                city=r["city"],
                cuisine=r["cuisine"],
                description=r["description"],
                lat=r["lat"],
                lng=r["lng"],
                rating=r["rating"],
                open_hours=r["open_hours"],
                is_open=bool(r["is_open"]),
                price_band=r["price_band"],
            )
        )

    for d in dishes_data:
        db.add(
            Dish(
                id=d["id"],
                restaurant_id=d["restaurant_id"],
                name=d["name"],
                veg_type=d["veg_type"],
                jain_friendly=bool(d["jain_friendly"]),
                spice_level=d["spice_level"],
                allergens=d.get("allergens", []),
                price=d["price"],
                prep_minutes=d["prep_minutes"],
                rating=d["rating"],
            )
        )

    db.commit()
    return len(restaurants_data), len(dishes_data)
