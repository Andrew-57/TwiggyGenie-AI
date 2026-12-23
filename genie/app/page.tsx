"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, Star, MapPin, ArrowRight, ShoppingCart, Package, Clock, History } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getRestaurantImageUrl } from "@/lib/media";
import { AnimatedNumber, EASE_OUT, SPRING_SNAPPY, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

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
        {/* Hero Banner with subtle drifting aurora glows */}
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-secondary text-white rounded-2xl p-6 lg:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg shadow-primary/15"
        >
          <div
            aria-hidden="true"
            className="aurora-blob pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-accent/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="aurora-blob-alt pointer-events-none absolute -bottom-24 left-12 w-72 h-72 rounded-full bg-white/10 blur-3xl"
          />

          <div className="relative z-10 space-y-2 max-w-xl">
            <motion.span
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.3 }}
              className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-accent text-primary-text shadow-sm"
            >
              AI-Powered Ordering
            </motion.span>
            <h2 className="font-display font-bold text-2xl lg:text-3xl">
              Ask Genie to find & order your next meal safely
            </h2>
            <p className="text-sm text-primary-container">
              Every dish is automatically checked against your dietary preferences, allergens, and budget.
            </p>
          </div>
          <motion.div
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 shrink-0"
          >
            <Link
              href="/genie"
              className="btn-shine px-5 py-3 bg-accent hover:bg-accent-hover text-primary-text font-semibold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-black/15 transition"
            >
              <Sparkles className="w-4 h-4 float-gentle" />
              Chat with Genie
            </Link>
          </motion.div>
        </motion.div>

        {/* Animated Stat Cards */}
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-3 gap-4" stagger={0.07}>
          <StaggerItem>
            <Link
              href="/restaurants"
              className="card-elevate group block bg-white border border-border rounded-2xl p-5 hover:border-primary"
            >
              <div className="text-xs font-semibold text-secondary-text">Available Restaurants</div>
              <div className="text-2xl font-display font-bold text-primary-text mt-1">
                <AnimatedNumber value={restaurants.length} suffix="+" />
              </div>
              <div className="text-xs text-primary font-semibold mt-2 flex items-center gap-1">
                Explore all <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          </StaggerItem>
          <StaggerItem>
            <Link
              href="/cart"
              className="card-elevate group block bg-white border border-border rounded-2xl p-5 hover:border-primary"
            >
              <div className="text-xs font-semibold text-secondary-text flex items-center gap-1.5">
                <ShoppingCart className="w-3.5 h-3.5 text-primary" /> Current Cart
              </div>
              <div className="text-2xl font-display font-bold text-primary-text mt-1">
                <AnimatedNumber value={cart?.total_amount ?? 0} prefix="₹" />
              </div>
              <div className="text-xs text-secondary-text mt-2">{cart?.items?.length ?? 0} items</div>
            </Link>
          </StaggerItem>
          <StaggerItem>
            <Link
              href="/orders"
              className="card-elevate group block bg-white border border-border rounded-2xl p-5 hover:border-primary"
            >
              <div className="text-xs font-semibold text-secondary-text flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-accent" /> Recent Orders
              </div>
              <div className="text-2xl font-display font-bold text-primary-text mt-1">
                <AnimatedNumber value={orders.length} />
              </div>
              <div className="text-xs text-secondary-text mt-2">
                {orders[0] ? `Latest: ${orders[0].status}` : "No orders yet"}
              </div>
            </Link>
          </StaggerItem>
        </StaggerGrid>

        {/* G2 Usual Order & Bonus Time-of-Day Suggestions */}
        <StaggerGrid className="grid grid-cols-1 lg:grid-cols-2 gap-4" stagger={0.08}>
          <StaggerItem>
            <div className="card-elevate h-full bg-white border border-border rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-1">
                  <History className="w-3.5 h-3.5" /> Your Usual
                </div>
                {usual?.has_usual && usual.usual ? (
                  <div className="flex items-center gap-3 mt-1">
                    <div className="w-16 h-16 rounded-xl overflow-hidden border border-border shrink-0">
                      <FoodImage
                        src={getRestaurantImageUrl(null, usual.usual.restaurant_image_url)}
                        alt={usual.usual.restaurant_name}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-primary-text">
                        {usual.prompt || `Order again from ${usual.usual.restaurant_name}?`}
                      </h3>
                      <p className="text-xs text-secondary-text mt-1">
                        {usual.usual.count} past order(s) • Last items: {(usual.usual.last_items || []).join(", ")}
                      </p>
                    </div>
                  </div>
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
                  className="group text-xs font-semibold text-primary hover:underline flex items-center gap-1 w-fit"
                >
                  Review menu <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                </Link>
              )}
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="card-elevate h-full bg-white border border-border rounded-2xl p-5 space-y-2.5">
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
                  {suggestions.restaurants.slice(0, 3).map((sr: any, idx: number) => (
                    <motion.div
                      key={sr.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.12 + idx * 0.05, duration: 0.28, ease: EASE_OUT }}
                    >
                      <Link
                        href={`/restaurants/${sr.id}`}
                        className="flex justify-between items-center gap-2.5 text-xs py-1.5 px-2.5 rounded-lg bg-background hover:border-primary hover:translate-x-1 border border-transparent transition-all"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden border border-border shrink-0">
                            <FoodImage src={getRestaurantImageUrl(sr.cuisine, sr.image_url)} alt={sr.name} />
                          </div>
                          <span className="font-semibold text-primary-text truncate">{sr.name}</span>
                        </div>
                        <span className="text-secondary-text shrink-0">
                          {sr.travel_minutes}m • ★ {sr.rating}
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="h-7 rounded-lg skeleton-shimmer" />
                  ))}
                </div>
              )}
            </div>
          </StaggerItem>
        </StaggerGrid>

        {/* Top Restaurants */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg text-primary-text">Top Restaurants Near You</h3>
            <Link href="/restaurants" className="group py-1.5 px-1 text-xs font-semibold text-primary hover:underline flex items-center gap-1 min-h-[28px]">
              View all <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          {restaurants.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-56 rounded-2xl skeleton-shimmer border border-border" />
              ))}
            </div>
          ) : (
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" stagger={0.05}>
              {restaurants.map((r) => (
                <StaggerItem key={r.id}>
                  <Link
                    href={`/restaurants/${r.id}`}
                    className="card-elevate group h-full bg-white border border-border rounded-2xl overflow-hidden hover:border-primary flex flex-col justify-between"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-subtle">
                      <FoodImage
                        src={getRestaurantImageUrl(r.cuisine, r.image_url)}
                        alt={`${r.name} — ${r.cuisine} restaurant`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-2.5 right-2.5 flex items-center gap-1 text-xs font-semibold bg-white/95 backdrop-blur-sm text-primary px-2 py-0.5 rounded-full shadow-sm">
                        <Star className="w-3 h-3 fill-primary text-primary" /> {r.rating}
                      </span>
                      <span
                        className={`absolute bottom-2.5 left-2.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shadow-sm ${
                          r.is_open ? "bg-success text-white" : "bg-error text-white"
                        }`}
                      >
                        {r.is_open ? "Open" : "Closed"}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-1 justify-between">
                      <div>
                        <h4 className="font-semibold text-sm text-primary-text">{r.name}</h4>
                        <p className="text-xs text-secondary-text mt-0.5 mb-3">{r.cuisine}</p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-secondary-text pt-2 border-t border-border">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {r.travel_minutes} mins
                        </span>
                        <span className="text-primary font-semibold group-hover:underline">View menu</span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
