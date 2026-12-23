"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Star, MapPin } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ limit: "30" });
    if (query) params.set("query", query);
    if (city) params.set("city", city);
    if (cuisine) params.set("cuisine", cuisine);
    if (openOnly) params.set("is_open", "true");
    apiFetch<{ restaurants: any[] }>(`/api/restaurants?${params.toString()}`)
      .then((d) => setRestaurants(d.restaurants || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [city, cuisine, openOnly]);

  return (
    <DashboardShell title="Explore Restaurants" subtitle="Filter by city, cuisine, and availability">
      <div className="space-y-6 max-w-6xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load();
          }}
          className="bg-white border border-border rounded-2xl p-4 flex flex-wrap gap-3 items-center"
        >
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-4 h-4 text-secondary-text absolute left-3 top-3" />
            <input
              type="text"
              aria-label="Search restaurants"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search restaurant or cuisine..."
              className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-xl text-sm"
            />
          </div>
          <select
            aria-label="Filter by city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="px-3 py-2 bg-background border border-border rounded-xl text-sm"
          >
            <option value="">My City</option>
            {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Filter by cuisine"
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
            className="px-3 py-2 bg-background border border-border rounded-xl text-sm"
          >
            <option value="">All Cuisines</option>
            {["South Indian", "North Indian", "Chinese", "Biryani", "Desserts", "Street Food", "Healthy", "Seafood"].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-xs font-medium text-primary-text cursor-pointer">
            <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
            Open Now
          </label>
          <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-xl text-sm font-semibold">
            Search
          </button>
        </form>

        {error && (
          <div className="p-3 bg-error/10 border border-error/30 text-error rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 bg-white border border-border rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : restaurants.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-10 text-center text-sm text-secondary-text">
            No restaurants matched your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {restaurants.map((r) => (
              <Link
                key={r.id}
                href={`/restaurants/${r.id}`}
                className="bg-white border border-border rounded-2xl p-5 hover:border-primary transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <h3 className="font-semibold text-base text-primary-text">{r.name}</h3>
                    <span className="flex items-center gap-1 text-xs font-semibold bg-primary-container text-primary px-2 py-0.5 rounded-full shrink-0">
                      <Star className="w-3 h-3 fill-primary text-primary" /> {r.rating}
                    </span>
                  </div>
                  <p className="text-xs text-secondary-text mb-3">{r.cuisine} • {r.city}</p>
                </div>
                <div className="flex justify-between items-center text-xs pt-3 border-t border-border">
                  <span className="flex items-center gap-1 text-secondary-text">
                    <MapPin className="w-3 h-3" /> {r.travel_minutes} mins
                  </span>
                  <span className={r.is_open ? "text-primary font-semibold" : "text-error font-semibold"}>
                    {r.is_open ? "Open" : "Closed"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
