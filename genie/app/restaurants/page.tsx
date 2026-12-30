"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  Star,
  MapPin,
  Sparkles,
  SearchX,
  RotateCcw,
  SlidersHorizontal,
  X,
  Leaf,
  Utensils,
  Wallet,
  Clock,
  Check,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch, apiSWR } from "@/lib/api";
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
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [dishSuggestions, setDishSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const firstDebounceRef = useRef(true);

  useEffect(() => {
    const q = sp.get("query");
    const c = sp.get("cuisine");
    if (q !== null) setQuery(q);
    if (c !== null) setCuisine(c);
    if (sp.get("veg") === "true") setVegOnly(true);
    if (sp.get("jain") === "true") setJainOnly(true);
  }, [sp]);

  const load = (qOverride?: string) => {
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
    const hasCached = apiSWR<{ restaurants: any[] }>(
      `/api/restaurants?${params.toString()}`,
      (d) => {
        setRestaurants(d.restaurants || []);
        setLoading(false);
      },
      {
        freshMs: 45_000,
        onError: (e) => setError(e.message),
        onDone: () => setLoading(false),
      }
    );
    if (!hasCached) setLoading(true);
  };

  useEffect(() => {
    load();
  }, [city, cuisine, vegOnly, jainOnly, openOnly, budgetBand, sort]);

  // Live debounced search-as-you-type + autocomplete dropdown (restaurants + dishes)
  useEffect(() => {
    // Skip duplicate first fetch on mount — the filter effect above already loads initial results.
    if (firstDebounceRef.current) {
      firstDebounceRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const q = query.trim();
      load(q);
      if (!q) {
        setSuggestions([]);
        setDishSuggestions([]);
        return;
      }
      const params = new URLSearchParams({ query: q, limit: "4" });
      if (city) params.set("city", city);
      apiSWR<{ restaurants: any[] }>(
        `/api/restaurants?${params.toString()}`,
        (d) => setSuggestions((d.restaurants || []).slice(0, 4)),
        { freshMs: 60_000, onError: () => setSuggestions([]) }
      );
      apiSWR<{ dishes: any[] }>(
        `/api/dishes/search?${params.toString()}`,
        (d) => setDishSuggestions((d.dishes || []).slice(0, 4)),
        { freshMs: 60_000, onError: () => setDishSuggestions([]) }
      );
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, city]);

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

  const activeFilters: { key: string; label: string; onClear: () => void }[] = [
    ...(city ? [{ key: "city", label: city, onClear: () => setCity("") }] : []),
    ...(cuisine ? [{ key: "cuisine", label: cuisine, onClear: () => setCuisine("") }] : []),
    ...(vegOnly ? [{ key: "veg", label: "Vegetarian", onClear: () => setVegOnly(false) }] : []),
    ...(jainOnly ? [{ key: "jain", label: "Jain-friendly", onClear: () => setJainOnly(false) }] : []),
    ...(sort === "price_low"
      ? [{ key: "price_sort", label: "Price: Low to High", onClear: () => setSort("recommended") }]
      : sort === "price_high"
      ? [{ key: "price_sort", label: "Price: High to Low", onClear: () => setSort("recommended") }]
      : []),
    ...(openOnly ? [{ key: "open", label: "Open now", onClear: () => setOpenOnly(false) }] : []),
  ];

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
                <Search className="w-4 h-4 text-text-muted absolute left-3.5 pointer-events-none z-10" />
                <input
                  type="search"
                  aria-label="Search restaurants, cuisines, or dishes"
                  value={query}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => window.setTimeout(() => setShowSuggestions(false), 180)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setShowSuggestions(false);
                  }}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search restaurants, cuisines, or dishes (e.g. Dosa, Biryani, Paneer)..."
                  className="w-full h-11 pl-10 pr-9 rounded-xl bg-background border border-border text-sm focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      setSuggestions([]);
                      setShowSuggestions(false);
                      load("");
                    }}
                    className="absolute right-2.5 p-1 rounded-full text-text-muted hover:text-primary-text hover:bg-surface-subtle transition z-10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {showSuggestions && query.trim().length > 0 && (suggestions.length > 0 || dishSuggestions.length > 0) && (
                  <div
                    role="listbox"
                    aria-label="Restaurant and dish search suggestions"
                    className="absolute left-0 right-0 top-12 z-40 bg-surface border border-border rounded-2xl shadow-xl overflow-hidden max-h-[420px] overflow-y-auto"
                  >
                    {suggestions.length > 0 && (
                      <div>
                        <p className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-muted bg-background border-b border-border">
                          Restaurants
                        </p>
                        <div className="divide-y divide-border">
                          {suggestions.map((s) => (
                            <Link
                              key={s.id}
                              href={`/restaurants/${s.id}`}
                              role="option"
                              onClick={() => setShowSuggestions(false)}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-surface-subtle transition"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg overflow-hidden border border-border bg-surface-subtle shrink-0">
                                  <FoodImage
                                    src={getRestaurantImageUrl(s.cuisine, s.image_url)}
                                    alt={s.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-primary-text truncate">{s.name}</p>
                                  <p className="text-[11px] text-text-muted truncate">
                                    {s.cuisine} • {s.city}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-primary">
                                  <Star className="w-3 h-3 fill-primary text-primary" /> {s.rating}
                                </span>
                                <span
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                    s.is_open
                                      ? "bg-success-container text-on-success-container"
                                      : "bg-error-container text-on-error-container"
                                  }`}
                                >
                                  {s.is_open ? "Open" : "Closed"}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {dishSuggestions.length > 0 && (
                      <div>
                        <p className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-muted bg-background border-y border-border">
                          Dishes
                        </p>
                        <div className="divide-y divide-border">
                          {dishSuggestions.map((d) => (
                            <Link
                              key={d.id}
                              href={`/restaurants/${d.restaurant_id}`}
                              role="option"
                              onClick={() => setShowSuggestions(false)}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-surface-subtle transition"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-lg overflow-hidden border border-border bg-surface-subtle shrink-0">
                                  <FoodImage
                                    src={d.image_url}
                                    alt={d.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-primary-text truncate">{d.name}</p>
                                  <p className="text-[11px] text-text-muted truncate">
                                    at {d.restaurant_name}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs font-bold text-primary tabular-nums">₹{d.price}</span>
                                <span
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                    d.veg_type === "veg"
                                      ? "bg-success-container text-on-success-container"
                                      : "bg-accent-container text-on-accent-container"
                                  }`}
                                >
                                  {d.jain_friendly ? "Jain" : d.veg_type === "veg" ? "Veg" : "Non-veg"}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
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
                  <option value="price_high">Price: High to Low</option>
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
              <span className="hidden sm:inline text-border-strong mx-1">|</span>
              <span className="hidden sm:inline text-[11px] font-semibold text-text-muted">Try:</span>
              {["Dosa", "Biryani", "Paneer", "Noodles", "Idli", "Dessert"].map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                    query.toLowerCase() === term.toLowerCase()
                      ? "bg-accent-container border-accent text-on-accent-container"
                      : "bg-background border-border text-text-muted hover:border-primary/40 hover:text-primary-text"
                  }`}
                >
                  {term}
                </button>
              ))}
            </div>
            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mr-1">
                  Active:
                </span>
                {activeFilters.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={f.onClear}
                    className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    {f.label}
                    <X className="w-3 h-3" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-xs font-semibold text-accent-text hover:underline ml-1"
                >
                  Clear all
                </button>
              </div>
            )}
          </form>
        </section>

        {/* Filter Sidebar + Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside
            aria-label="Restaurant filters"
            className="lg:col-span-3 lg:sticky lg:top-20 bg-surface border border-border rounded-2xl shadow-sm overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-surface-subtle/80 to-surface border-b border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </span>
                <h3 className="font-display font-bold text-sm text-primary-text">Filters</h3>
                {activeFilters.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container text-[10px] font-bold tabular-nums">
                    {activeFilters.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={resetAll}
                disabled={activeFilters.length === 0 && !query.trim()}
                className="text-xs font-semibold text-primary hover:text-primary-hover disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="p-5 space-y-6">
              {/* Cuisine Chips */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-primary" /> Cuisine
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCuisine("")}
                    aria-pressed={cuisine === ""}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-1 ${
                      cuisine === ""
                        ? "bg-primary text-on-primary border-primary shadow-sm"
                        : "bg-background text-primary-text border-border hover:border-primary/40 hover:bg-surface-subtle"
                    }`}
                  >
                    {cuisine === "" && <Check className="w-3 h-3" />}
                    All
                  </button>
                  {ALL_CUISINES.map((c) => {
                    const active = cuisine === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCuisine(active ? "" : c)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-1 ${
                          active
                            ? "bg-primary text-on-primary border-primary shadow-sm"
                            : "bg-background text-primary-text border-border hover:border-primary/40 hover:bg-surface-subtle"
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dietary Toggle Switches */}
              <div className="space-y-2.5 pt-5 border-t border-border">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <Leaf className="w-3.5 h-3.5 text-success" /> Dietary
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={vegOnly}
                    onClick={() => setVegOnly((v) => !v)}
                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-all ${
                      vegOnly
                        ? "bg-success-container/50 border-success/40"
                        : "bg-background border-border hover:border-primary/30"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-primary-text">Vegetarian</p>
                      <p className="text-[11px] text-text-muted">Pure veg & veg-friendly</p>
                    </div>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                        vegOnly ? "bg-success justify-end" : "bg-border-strong/60 justify-start"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={jainOnly}
                    onClick={() => setJainOnly((v) => !v)}
                    className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-all ${
                      jainOnly
                        ? "bg-primary-container/60 border-primary/40"
                        : "bg-background border-border hover:border-primary/30"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-semibold text-primary-text">Jain-friendly</p>
                      <p className="text-[11px] text-text-muted">No onion, garlic, or root veg</p>
                    </div>
                    <span
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                        jainOnly ? "bg-primary justify-end" : "bg-border-strong/60 justify-start"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </button>
                </div>
              </div>

              {/* Price Sort Selector */}
              <div className="space-y-2.5 pt-5 border-t border-border">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-accent-text" /> Price
                </p>
                <div className="space-y-1.5">
                  {[
                    { val: "recommended", label: "Default", hint: "Recommended order", badge: "All" },
                    { val: "price_low", label: "Low to High", hint: "Lowest price first", badge: "↑" },
                    { val: "price_high", label: "High to Low", hint: "Highest price first", badge: "↓" },
                  ].map((b) => {
                    const active = sort === b.val;
                    return (
                      <button
                        key={b.val}
                        type="button"
                        onClick={() => {
                          setSort(b.val);
                          setBudgetBand("all");
                        }}
                        aria-pressed={active}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all ${
                          active
                            ? "bg-accent-container/60 border-accent text-primary-text shadow-sm"
                            : "bg-background border-border hover:border-primary/30 text-primary-text"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{b.label}</p>
                          <p className="text-[11px] text-text-muted">{b.hint}</p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                            active
                              ? "bg-accent text-on-accent"
                              : "bg-surface border border-border text-text-muted"
                          }`}
                        >
                          {b.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Availability Switch */}
              <div className="space-y-2.5 pt-5 border-t border-border">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" /> Availability
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={openOnly}
                  onClick={() => setOpenOnly((v) => !v)}
                  className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-left transition-all ${
                    openOnly
                      ? "bg-success-container/50 border-success/40"
                      : "bg-background border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        openOnly ? "bg-success animate-pulse" : "bg-border-strong"
                      }`}
                    />
                    <span className="text-xs font-semibold text-primary-text">Open now only</span>
                  </div>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      openOnly ? "bg-success justify-end" : "bg-border-strong/60 justify-start"
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                  </span>
                </button>
              </div>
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
                    <Link
                      href={`/restaurants/${r.id}`}
                      aria-label={`Open ${r.name} menu`}
                      className="card-elevate group h-full bg-surface border border-border hover:border-primary rounded-2xl overflow-hidden flex flex-col justify-between transition"
                    >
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
                          <h3 className="font-semibold text-base text-primary-text group-hover:text-primary transition-colors">{r.name}</h3>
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
                    </Link>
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
