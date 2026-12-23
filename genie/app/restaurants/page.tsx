"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Star, MapPin, Sparkles, SearchX, RotateCcw } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getRestaurantImageUrl } from "@/lib/media";
import { StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

const ALL_CUISINES = [
  "South Indian",
  "North Indian",
  "Chinese",
  "Biryani",
  "Desserts",
  "Street Food",
  "Healthy",
  "Seafood",
];

function RestaurantsContent() {
  const sp = useSearchParams();
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [query, setQuery] = useState(sp.get("query") || "");
  const [city, setCity] = useState(sp.get("city") || "");
  const [cuisine, setCuisine] = useState(sp.get("cuisine") || "");
  const [sort, setSort] = useState("recommended");
  const [vegOnly, setVegOnly] = useState(sp.get("veg") === "true");
  const [jainOnly, setJainOnly] = useState(sp.get("jain") === "true");
  const [budgetBand, setBudgetBand] = useState("all");
  const [openOnly, setOpenOnly] = useState(false);
  const [collection, setCollection] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = sp.get("query");
    const c = sp.get("cuisine");
    if (q !== null) setQuery(q);
    if (c !== null) setCuisine(c);
    if (sp.get("veg") === "true") setVegOnly(true);
    if (sp.get("jain") === "true") setJainOnly(true);
  }, [sp]);

  const load = (qOverride?: string) => {
    setLoading(true);
    setError("");
    const activeQ = qOverride !== undefined ? qOverride : query;
    const params = new URLSearchParams({ limit: "60" });
    if (activeQ.trim()) params.set("query", activeQ.trim());
    if (city) params.set("city", city);
    if (cuisine) params.set("cuisine", cuisine);
    if (vegOnly) params.set("veg_only", "true");
    if (jainOnly) params.set("jain_only", "true");
    if (openOnly) params.set("is_open", "true");
    if (budgetBand === "1") params.set("max_price_band", "1");
    if (budgetBand === "2") params.set("max_price_band", "2");
    if (sort !== "recommended") params.set("sort", sort);
    apiFetch<{ restaurants: any[] }>(`/api/restaurants?${params.toString()}`)
      .then((d) => setRestaurants(d.restaurants || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [city, cuisine, vegOnly, jainOnly, openOnly, budgetBand, sort]);

  const applyCollection = (key: string) => {
    setCollection(key);
    if (key === "all") {
      setVegOnly(false);
      setBudgetBand("all");
      setSort("recommended");
    } else if (key === "recommended") {
      setSort("recommended");
      setVegOnly(false);
      setBudgetBand("all");
    } else if (key === "budget") {
      setBudgetBand("1");
      setSort("price_low");
    } else if (key === "vegetarian") {
      setVegOnly(true);
    }
  };

  const resetAll = () => {
    setQuery("");
    setCity("");
    setCuisine("");
    setSort("recommended");
    setVegOnly(false);
    setJainOnly(false);
    setBudgetBand("all");
    setOpenOnly(false);
    setCollection("all");
    load("");
  };

  return (
    <DashboardShell title="Explore Restaurants" subtitle="Discover safe food around you with live filters">
      <div className="space-y-6 max-w-[1220px] mx-auto pb-16">
        {/* Top Heading + Search & Quick Collections */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-2xl lg:text-3xl text-primary-text">
                Explore Restaurants
              </h2>
              <p className="text-sm text-text-muted">Discover delicious kitchens matched to your dietary profile.</p>
            </div>
            <Link
              href="/genie"
              className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-sm font-semibold shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              Ask Genie to pick
            </Link>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              load();
            }}
            className="bg-surface border border-border rounded-2xl p-4 shadow-sm space-y-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-6 relative flex items-center">
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Search restaurants"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search restaurant name or cuisine..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-background border border-border text-sm focus:bg-surface focus:border-primary focus:outline-none transition"
                />
              </div>
              <div className="md:col-span-3">
                <select
                  aria-label="Filter by city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-background border border-border text-sm focus:border-primary focus:outline-none"
                >
                  <option value="">My City</option>
                  {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3 flex gap-2">
                <select
                  aria-label="Sort restaurants"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="flex-1 h-11 px-3 rounded-xl bg-background border border-border text-sm focus:border-primary focus:outline-none"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="delivery">Fastest Delivery</option>
                  <option value="price_low">Price: Low to High</option>
                </select>
                <button
                  type="submit"
                  className="px-4 h-11 bg-primary hover:bg-primary-hover text-on-primary rounded-xl text-sm font-semibold shrink-0"
                >
                  Go
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
              {[
                { key: "all", label: "All restaurants" },
                { key: "recommended", label: "Recommended" },
                { key: "budget", label: "Budget-friendly" },
                { key: "vegetarian", label: "Vegetarian" },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => applyCollection(pill.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    collection === pill.key
                      ? "bg-primary text-on-primary"
                      : "bg-surface-subtle text-on-primary-container hover:bg-primary-container"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </form>
        </section>

        {/* Filter Sidebar + Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside
            aria-label="Restaurant filters"
            className="lg:col-span-3 bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-semibold text-sm text-primary-text">Filters</h3>
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-text-muted">Cuisine</p>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-xs text-primary-text cursor-pointer">
                  <input
                    type="radio"
                    name="cuisine"
                    checked={cuisine === ""}
                    onChange={() => setCuisine("")}
                    className="text-primary focus:ring-primary"
                  />
                  All Cuisines
                </label>
                {ALL_CUISINES.map((c) => (
                  <label key={c} className="flex items-center gap-2 text-xs text-primary-text cursor-pointer">
                    <input
                      type="radio"
                      name="cuisine"
                      checked={cuisine === c}
                      onChange={() => setCuisine(c)}
                      className="text-primary focus:ring-primary"
                    />
                    {c}
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-border">
              <p className="text-xs font-semibold text-text-muted">Dietary preferences</p>
              <label className="flex items-center gap-2 text-xs text-primary-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={vegOnly}
                  onChange={(e) => setVegOnly(e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
                Vegetarian options
              </label>
              <label className="flex items-center gap-2 text-xs text-primary-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={jainOnly}
                  onChange={(e) => setJainOnly(e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
                Jain-friendly options
              </label>
            </div>

            <div className="space-y-2 pt-3 border-t border-border">
              <p className="text-xs font-semibold text-text-muted">Price band</p>
              {[
                { val: "all", label: "Any budget" },
                { val: "1", label: "Budget (₹)" },
                { val: "2", label: "Budget to Moderate (₹₹)" },
              ].map((b) => (
                <label key={b.val} className="flex items-center gap-2 text-xs text-primary-text cursor-pointer">
                  <input
                    type="radio"
                    name="budgetBand"
                    checked={budgetBand === b.val}
                    onChange={() => setBudgetBand(b.val)}
                    className="text-primary focus:ring-primary"
                  />
                  {b.label}
                </label>
              ))}
            </div>

            <div className="space-y-2 pt-3 border-t border-border">
              <p className="text-xs font-semibold text-text-muted">Availability</p>
              <label className="flex items-center gap-2 text-xs text-primary-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => setOpenOnly(e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
                Open now only
              </label>
            </div>
          </aside>

          <div className="lg:col-span-9 space-y-4">
            <p className="text-sm text-text-muted">
              Showing <strong className="text-primary-text tabular-nums">{restaurants.length}</strong> restaurant
              {restaurants.length === 1 ? "" : "s"}
              {city ? ` in ${city}` : ""}
            </p>

            {error && (
              <div role="alert" className="p-3 bg-error-container border border-error/30 text-on-error-container rounded-xl text-xs font-semibold">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-72 rounded-2xl skeleton-shimmer border border-border" />
                ))}
              </div>
            ) : restaurants.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-surface border border-border rounded-2xl p-10 text-center flex flex-col items-center gap-3"
              >
                <div className="w-12 h-12 rounded-full bg-primary-container text-primary flex items-center justify-center">
                  <SearchX className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-base text-primary-text">
                  No restaurants match these filters
                </h3>
                <p className="text-xs text-text-muted max-w-sm">
                  Try clearing a cuisine, dietary, or budget filter, or ask Genie to find alternatives.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                >
                  Reset all filters
                </button>
              </motion.div>
            ) : (
              <StaggerGrid
                key={`${city}-${cuisine}-${openOnly}-${vegOnly}-${jainOnly}-${budgetBand}-${sort}-${restaurants.length}`}
                className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch"
                stagger={0.03}
              >
                {restaurants.map((r) => (
                  <StaggerItem key={r.id}>
                    <article className="card-elevate group h-full bg-surface border border-border rounded-2xl overflow-hidden flex flex-col justify-between">
                      <div>
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                          <FoodImage
                            src={getRestaurantImageUrl(r.cuisine, r.image_url)}
                            alt={`${r.name} — ${r.cuisine} in ${r.city}`}
                            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                              r.is_open ? "" : "opacity-75 grayscale-[30%]"
                            }`}
                          />
                          <span className="absolute top-2.5 left-2.5 flex items-center gap-1 text-xs font-semibold bg-white/95 backdrop-blur-sm text-primary px-2 py-0.5 rounded-full shadow-sm">
                            <Star className="w-3 h-3 fill-primary text-primary" /> {r.rating}
                          </span>
                          <span
                            className={`absolute top-2.5 right-2.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full shadow-sm ${
                              r.is_open
                                ? "bg-success-container text-on-success-container"
                                : "bg-error-container text-on-error-container"
                            }`}
                          >
                            {r.is_open ? "Open now" : "Closed"}
                          </span>
                        </div>
                        <div className="p-4 space-y-1.5">
                          <h3 className="font-semibold text-base text-primary-text">{r.name}</h3>
                          <p className="text-xs text-text-muted">
                            {r.cuisine} • {r.city}
                          </p>
                          <p className="text-xs text-primary-text flex items-center gap-3 tabular-nums">
                            <span className="inline-flex items-center gap-1 text-text-muted">
                              <MapPin className="w-3 h-3" /> {r.travel_minutes} mins
                            </span>
                            {r.min_dish_price > 0 && <span>From ₹{r.min_dish_price}</span>}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {r.has_veg && (
                              <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-semibold">
                                Veg
                              </span>
                            )}
                            {r.has_jain && (
                              <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
                                Jain-friendly
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="px-4 pb-4 pt-1">
                        <Link
                          href={`/restaurants/${r.id}`}
                          className={`block w-full text-center py-2 px-4 rounded-xl text-xs font-semibold transition ${
                            r.is_open
                              ? "bg-primary text-on-primary hover:bg-primary-hover"
                              : "border border-border-strong text-primary-text hover:bg-surface-hover"
                          }`}
                        >
                          View menu
                        </Link>
                      </div>
                    </article>
                  </StaggerItem>
                ))}
              </StaggerGrid>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export default function RestaurantsPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell title="Explore Restaurants">
          <div className="h-64 rounded-2xl skeleton-shimmer border border-border max-w-6xl mx-auto" />
        </DashboardShell>
      }
    >
      <RestaurantsContent />
    </Suspense>
  );
}
