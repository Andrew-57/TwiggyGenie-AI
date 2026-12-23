"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, Star, MapPin, ArrowRight, ShoppingCart, Package, Clock, History } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

export default function CustomerHomePage() {
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [cart, setCart] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [usual, setUsual] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<any>(null);

  useEffect(() => {
    apiFetch<{ restaurants: any[] }>("/api/restaurants?limit=6")
      .then((d) => setRestaurants(d.restaurants || []))
      .catch(() => {});
    apiFetch("/api/cart").then(setCart).catch(() => {});
    apiFetch<{ orders: any[] }>("/api/orders")
      .then((d) => setOrders(d.orders || []))
      .catch(() => {});
    apiFetch("/api/orders/usual").then(setUsual).catch(() => {});
    apiFetch("/api/suggestions").then(setSuggestions).catch(() => {});
  }, []);

  return (
    <DashboardShell title="Customer Home" subtitle="Discover safe, personalized food in your city">
      <div className="space-y-8 max-w-6xl">
        {/* Hero Banner */}
        <div className="bg-primary text-white rounded-2xl p-6 lg:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-accent text-primary-text">
              AI-Powered Ordering
            </span>
            <h2 className="font-display font-bold text-2xl lg:text-3xl">
              Ask Genie to find & order your next meal safely
            </h2>
            <p className="text-sm text-primary-container">
              Every dish is automatically checked against your dietary preferences, allergens, and budget.
            </p>
          </div>
          <Link
            href="/genie"
            className="px-5 py-3 bg-accent hover:bg-accent/90 text-primary-text font-semibold rounded-xl text-sm flex items-center gap-2 shrink-0 transition"
          >
            <Sparkles className="w-4 h-4" />
            Chat with Genie
          </Link>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/restaurants" className="bg-white border border-border rounded-2xl p-5 hover:border-primary transition">
            <div className="text-xs font-semibold text-secondary-text">Available Restaurants</div>
            <div className="text-2xl font-display font-bold text-primary-text mt-1">{restaurants.length}+</div>
            <div className="text-xs text-primary font-semibold mt-2 flex items-center gap-1">
              Explore all <ArrowRight className="w-3 h-3" />
            </div>
          </Link>
          <Link href="/cart" className="bg-white border border-border rounded-2xl p-5 hover:border-primary transition">
            <div className="text-xs font-semibold text-secondary-text flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5 text-primary" /> Current Cart
            </div>
            <div className="text-2xl font-display font-bold text-primary-text mt-1">
              ₹{cart?.total_amount ?? 0}
            </div>
            <div className="text-xs text-secondary-text mt-2">{cart?.items?.length ?? 0} items</div>
          </Link>
          <Link href="/orders" className="bg-white border border-border rounded-2xl p-5 hover:border-primary transition">
            <div className="text-xs font-semibold text-secondary-text flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-accent" /> Recent Orders
            </div>
            <div className="text-2xl font-display font-bold text-primary-text mt-1">{orders.length}</div>
            <div className="text-xs text-secondary-text mt-2">
              {orders[0] ? `Latest: ${orders[0].status}` : "No orders yet"}
            </div>
          </Link>
        </div>

        {/* G2 Usual Order & Bonus Time-of-Day Suggestions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-border rounded-2xl p-5 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-1">
                <History className="w-3.5 h-3.5" /> Your Usual
              </div>
              {usual?.has_usual && usual.usual ? (
                <>
                  <h3 className="font-display font-bold text-base text-primary-text">
                    {usual.prompt || `Order again from ${usual.usual.restaurant_name}?`}
                  </h3>
                  <p className="text-xs text-secondary-text mt-1">
                    {usual.usual.count} past order(s) • Last items: {(usual.usual.last_items || []).join(", ")}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="font-semibold text-sm text-primary-text">No usual order yet</h3>
                  <p className="text-xs text-secondary-text mt-1">
                    Place your first order and Genie will remember your favorite spot here.
                  </p>
                </>
              )}
            </div>
            {usual?.has_usual && usual.usual?.restaurant_id && (
              <Link
                href={`/restaurants/${usual.usual.restaurant_id}`}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 w-fit"
              >
                Review menu <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          <div className="bg-white border border-border rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-accent-text">
                <Clock className="w-3.5 h-3.5" /> Time-of-Day Picks
              </div>
              {suggestions?.meal_slot && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent/20 text-primary-text capitalize">
                  {suggestions.meal_slot.replace("_", " ")} • {suggestions.suggested_cuisine}
                </span>
              )}
            </div>
            {suggestions?.restaurants?.length > 0 ? (
              <div className="space-y-1.5">
                {suggestions.restaurants.slice(0, 3).map((sr: any) => (
                  <Link
                    key={sr.id}
                    href={`/restaurants/${sr.id}`}
                    className="flex justify-between items-center text-xs py-1.5 px-2.5 rounded-lg bg-background hover:border-primary border border-transparent transition"
                  >
                    <span className="font-semibold text-primary-text truncate">{sr.name}</span>
                    <span className="text-secondary-text shrink-0">{sr.travel_minutes}m • ★ {sr.rating}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-secondary-text">Loading open suggestions in your city...</p>
            )}
          </div>
        </div>

        {/* Top Restaurants */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-primary-text">Top Restaurants Near You</h3>
            <Link href="/restaurants" className="text-xs font-semibold text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {restaurants.map((r) => (
              <Link
                key={r.id}
                href={`/restaurants/${r.id}`}
                className="bg-white border border-border rounded-2xl p-4 hover:border-primary transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <h4 className="font-semibold text-sm text-primary-text">{r.name}</h4>
                    <span className="flex items-center gap-1 text-xs font-semibold bg-primary-container text-primary px-2 py-0.5 rounded-full shrink-0">
                      <Star className="w-3 h-3 fill-primary text-primary" /> {r.rating}
                    </span>
                  </div>
                  <p className="text-xs text-secondary-text mb-3">{r.cuisine}</p>
                </div>
                <div className="flex items-center justify-between text-xs text-secondary-text pt-2 border-t border-border">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {r.travel_minutes} mins
                  </span>
                  <span className={r.is_open ? "text-primary font-semibold" : "text-error font-semibold"}>
                    {r.is_open ? "Open" : "Closed"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
