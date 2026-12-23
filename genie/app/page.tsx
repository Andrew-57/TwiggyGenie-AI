"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Sparkles,
  Star,
  Clock,
  ArrowRight,
  Plus,
  Check,
  Leaf,
  Flame,
  ShieldCheck,
  Utensils,
  History,
  RotateCcw,
} from "lucide-react";
import { DashboardShell, UserProfile } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
import { EASE_OUT, SPRING_SNAPPY, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

const QUICK_CATEGORIES = [
  { label: "Vegetarian", href: "/restaurants?veg=true", icon: Leaf, tint: "bg-success-container text-on-success-container" },
  { label: "Jain", href: "/restaurants?jain=true", icon: ShieldCheck, tint: "bg-surface-subtle text-primary" },
  { label: "South Indian", href: "/restaurants?cuisine=South+Indian", icon: Utensils, tint: "bg-accent-container text-on-accent-container" },
  { label: "North Indian", href: "/restaurants?cuisine=North+Indian", icon: Flame, tint: "bg-warning-container text-on-warning-container" },
  { label: "Chinese", href: "/restaurants?cuisine=Chinese", icon: Utensils, tint: "bg-secondary-container text-on-secondary-container" },
  { label: "Biryani", href: "/restaurants?cuisine=Biryani", icon: Flame, tint: "bg-accent-container text-on-accent-container" },
  { label: "Street Food", href: "/restaurants?cuisine=Street+Food", icon: Utensils, tint: "bg-warning-container text-on-warning-container" },
  { label: "Desserts", href: "/restaurants?cuisine=Desserts", icon: Sparkles, tint: "bg-primary-container text-on-primary-container" },
];

const BUDGET_BANDS = [
  { key: "199", label: "Under ₹199", min: 0, max: 199 },
  { key: "349", label: "₹200–₹349", min: 200, max: 349 },
  { key: "499", label: "₹350–₹499", min: 350, max: 499 },
];

export default function CustomerHomePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [featured, setFeatured] = useState<any[]>([]);
  const [budgetDishes, setBudgetDishes] = useState<any[]>([]);
  const [budgetBand, setBudgetBand] = useState("199");
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [usual, setUsual] = useState<any>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    apiFetch<UserProfile>("/api/auth/profile").then(setProfile).catch(() => {});
    apiFetch<{ dishes: any[] }>("/api/dishes/featured?limit=4")
      .then((d) => setFeatured(d.dishes || []))
      .catch(() => {});
    apiFetch<{ restaurants: any[] }>("/api/restaurants?is_open=true&limit=3")
      .then((d) => setRestaurants(d.restaurants || []))
      .catch(() => {});
    apiFetch<{ orders: any[] }>("/api/orders")
      .then((d) => setOrders(d.orders || []))
      .catch(() => {});
    apiFetch("/api/orders/usual").then(setUsual).catch(() => {});
  }, []);

  useEffect(() => {
    const band = BUDGET_BANDS.find((b) => b.key === budgetBand) || BUDGET_BANDS[0];
    apiFetch<{ dishes: any[] }>(`/api/dishes/featured?min_price=${band.min}&max_price=${band.max}&limit=4`)
      .then((d) => setBudgetDishes(d.dishes || []))
      .catch(() => {});
  }, [budgetBand]);

  const quickAdd = async (dishId: string, name: string) => {
    setToast("");
    try {
      await apiFetch("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ dish_id: dishId, quantity: 1 }),
      });
      setAddedId(dishId);
      setToast(`Added ${name} to cart`);
      setTimeout(() => setAddedId((p) => (p === dishId ? null : p)), 1500);
    } catch (e: any) {
      setToast(e.message || "Could not add item");
    }
  };

  const firstName = (profile?.name || "there").split(" ")[0];
  const cityLabel = profile?.city || "your city";

  return (
    <DashboardShell
      title={`Welcome back, ${firstName}!`}
      subtitle={`Safe, dietary-checked ordering in ${cityLabel}`}
    >
      <div className="space-y-10 max-w-[1180px] mx-auto pb-16">
        {toast && (
          <div role="status" className="p-3 rounded-xl bg-primary-container border border-primary/20 text-on-primary-container text-xs font-semibold">
            {toast}
          </div>
        )}

        {/* SPLIT HERO SECTION */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className="bg-surface border border-border rounded-2xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 items-stretch"
        >
          <div className="lg:col-span-6 p-6 lg:p-10 flex flex-col justify-center gap-4">
            <span className="inline-flex self-start items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Powered by Twiggy Genie
            </span>
            <h2 className="font-display font-bold text-3xl lg:text-[42px] lg:leading-[48px] text-primary-text">
              Craving something delicious?
            </h2>
            <p className="text-sm lg:text-base text-text-muted max-w-prose">
              Every recommendation is automatically checked against your{" "}
              <strong className="text-primary-text uppercase">{profile?.diet || "diet"}</strong> profile
              {profile?.allergens?.length ? `, excluding ${profile.allergens.join(", ")}` : ""}, within your ₹
              {profile?.default_budget ?? 500} budget.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <motion.div whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
                <Link
                  href="/genie"
                  className="btn-shine inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-sm font-semibold shadow-sm"
                >
                  <Sparkles className="w-4 h-4" />
                  Start with Genie
                </Link>
              </motion.div>
              <Link
                href="/restaurants"
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 py-1.5 min-h-[28px]"
              >
                Explore all kitchens <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[240px] lg:min-h-[320px] relative bg-surface-subtle">
            <FoodImage
              src="/images/indian-feast.jpg"
              alt="Freshly prepared Indian culinary feast"
              eager
              className="w-full h-full object-cover"
            />
          </div>
        </motion.section>

        {/* QUICK CATEGORIES */}
        <section aria-labelledby="categories-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 id="categories-heading" className="font-display font-bold text-xl text-primary-text">
              Quick categories
            </h3>
            <span className="text-xs text-text-muted">Tap a craving to filter</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {QUICK_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.label}
                  href={cat.href}
                  className="card-elevate flex flex-col items-center justify-center gap-2 p-3.5 rounded-2xl bg-surface border border-border hover:border-primary text-primary-text text-center"
                >
                  <span className={`w-10 h-10 rounded-full inline-flex items-center justify-center ${cat.tint}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-semibold">{cat.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* RECOMMENDED FOR YOU (REAL PROFILE-SAFE DISHES) */}
        <section aria-labelledby="recommended-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container inline-flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h3 id="recommended-heading" className="font-display font-bold text-xl text-primary-text">
                  Recommended for you
                </h3>
                <p className="text-xs text-text-muted">Profile-safe dishes from open kitchens in {cityLabel}</p>
              </div>
            </div>
            <Link
              href="/genie"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline py-1.5 min-h-[28px]"
            >
              Ask Genie for more <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {featured.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-72 rounded-2xl skeleton-shimmer border border-border" />
              ))}
            </div>
          ) : (
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch" stagger={0.05}>
              {featured.map((d) => (
                <StaggerItem key={d.id}>
                  <article className="card-elevate h-full bg-surface border border-border rounded-2xl overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className="relative h-40 bg-surface-subtle">
                        <FoodImage
                          src={getDishImageUrl(d.name, d.image_url, d.cuisine)}
                          alt={d.name}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase shadow-sm ${
                            d.veg_type === "nonveg"
                              ? "bg-accent-container text-on-accent-container"
                              : "bg-success-container text-on-success-container"
                          }`}
                        >
                          {d.veg_type}
                          {d.jain_friendly ? " • Jain" : ""}
                        </span>
                      </div>
                      <div className="p-4 space-y-1">
                        <h4 className="font-semibold text-sm text-primary-text truncate">{d.name}</h4>
                        <p className="text-xs text-text-muted truncate">
                          {d.restaurant_name} • {d.cuisine}
                        </p>
                        <div className="flex items-center justify-between pt-2 text-xs">
                          <span className="flex items-center gap-1 text-text-muted">
                            <Clock className="w-3.5 h-3.5" /> {d.eta_minutes}m
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-subtle text-on-primary-container font-semibold tabular-nums">
                            <Star className="w-3 h-3 fill-primary text-primary" /> {d.rating}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-primary-text tabular-nums">₹{d.price}</span>
                      <button
                        type="button"
                        onClick={() => quickAdd(d.id, d.name)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition ${
                          addedId === d.id
                            ? "bg-success text-white"
                            : "bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary"
                        }`}
                      >
                        {addedId === d.id ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        {addedId === d.id ? "Added" : "Add"}
                      </button>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}
        </section>

        {/* POPULAR RESTAURANTS */}
        <section aria-labelledby="popular-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 id="popular-heading" className="font-display font-bold text-xl text-primary-text">
                Popular restaurants in {cityLabel}
              </h3>
              <p className="text-xs text-text-muted">Open kitchens rated highest near you</p>
            </div>
            <Link
              href="/restaurants"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline py-1.5 min-h-[28px]"
            >
              Explore all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {restaurants.map((r) => (
              <Link
                key={r.id}
                href={`/restaurants/${r.id}`}
                className="card-elevate group bg-surface border border-border rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-surface-subtle">
                    <FoodImage
                      src={getRestaurantImageUrl(r.cuisine, r.image_url)}
                      alt={`${r.name} — ${r.cuisine}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-surface text-primary-text border border-border text-[11px] font-semibold">
                      {r.travel_minutes} mins
                    </span>
                  </div>
                  <div className="p-4 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-base text-primary-text">{r.name}</h4>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-success-container text-on-success-container text-xs font-semibold shrink-0 tabular-nums">
                        <Star className="w-3 h-3 fill-success text-success" /> {r.rating}
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">
                      {r.cuisine}
                      {r.has_veg ? " • Veg options" : ""}
                      {r.has_jain ? " • Jain" : ""}
                    </p>
                  </div>
                </div>
                <div className="px-4 pb-4 text-xs font-semibold text-primary inline-flex items-center gap-1">
                  View menu <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* BUDGET-FRIENDLY & RECENT ORDERS SPLIT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 bg-surface border border-border rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-primary-text">Budget-friendly picks</h3>
                <p className="text-xs text-text-muted">Safe dishes matched to your price range</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {BUDGET_BANDS.map((b) => (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setBudgetBand(b.key)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                      budgetBand === b.key
                        ? "bg-primary text-on-primary"
                        : "bg-background border border-border text-primary-text hover:bg-surface-subtle"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
            {budgetDishes.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted bg-background rounded-xl border border-border">
                No safe dishes found in this price range right now.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {budgetDishes.map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-subtle">
                        <FoodImage src={getDishImageUrl(d.name, d.image_url, d.cuisine)} alt={d.name} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-primary-text truncate">{d.name}</h4>
                        <p className="text-xs text-text-muted truncate">
                          {d.restaurant_name} • {d.veg_type} • {d.eta_minutes}m
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-sm tabular-nums">₹{d.price}</span>
                      <button
                        type="button"
                        onClick={() => quickAdd(d.id, d.name)}
                        className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-on-accent text-xs font-semibold inline-flex items-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-5 bg-surface border border-border rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-primary-text">Recent orders</h3>
              <Link href="/orders" className="text-xs font-semibold text-primary hover:underline py-1.5 min-h-[28px]">
                View all
              </Link>
            </div>
            {usual?.has_usual && usual.usual && (
              <div className="p-3.5 rounded-xl bg-surface-subtle border border-border flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg overflow-hidden border border-border shrink-0">
                  <FoodImage
                    src={getRestaurantImageUrl(null, usual.usual.restaurant_image_url)}
                    alt={usual.usual.restaurant_name}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-primary flex items-center gap-1">
                    <History className="w-3 h-3" /> Your Usual
                  </div>
                  <div className="text-xs font-bold text-primary-text truncate">{usual.usual.restaurant_name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/restaurants/${usual.usual.restaurant_id}`)}
                  className="px-2.5 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold shrink-0"
                >
                  Open
                </button>
              </div>
            )}
            {orders.length === 0 ? (
              <div className="py-8 text-center text-xs text-text-muted bg-background rounded-xl border border-border">
                You have no orders yet. Start with Genie or explore restaurants.
              </div>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 2).map((o) => (
                  <article key={o.order_id} className="p-3.5 rounded-xl bg-background border border-border space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-text-muted">{o.order_id}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-success-container text-on-success-container">
                        {o.status}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-primary-text truncate">{o.restaurant_name}</p>
                    <p className="text-xs text-text-muted truncate">
                      {(o.items || []).map((i: any) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="font-bold text-sm tabular-nums">₹{o.total_amount}</span>
                      <Link
                        href={`/restaurants/${o.restaurant_id}`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                      >
                        <RotateCcw className="w-3 h-3" /> Reorder
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
