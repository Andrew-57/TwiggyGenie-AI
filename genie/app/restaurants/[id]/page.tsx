"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Star, Clock, Flame, ShoppingCart, Check } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch, apiSWR } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
import { SPRING_SNAPPY, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

export default function RestaurantMenuPage() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [dishes, setDishes] = useState<any[]>([]);
  const [allergenNote, setAllergenNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    const hasCached = apiSWR<any>(
      `/api/restaurants/${id}/menu`,
      (d) => {
        setRestaurant(d.restaurant);
        setDishes(d.dishes || []);
        setAllergenNote(d.allergen_note || "");
        setLoading(false);
      },
      {
        freshMs: 60_000,
        onError: (e) => setToast({ type: "err", msg: e.message }),
        onDone: () => setLoading(false),
      }
    );
    if (!hasCached) setLoading(true);
  }, [id]);

  const addToCart = async (dishId: string, name: string) => {
    setToast(null);
    try {
      await apiFetch("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ dish_id: dishId, quantity: 1 }),
      });
      setAddedId(dishId);
      setToast({ type: "ok", msg: `Added ${name} to cart` });
      setTimeout(() => setAddedId((prev) => (prev === dishId ? null : prev)), 1400);
    } catch (e: any) {
      setToast({ type: "err", msg: e.message });
    }
  };

  return (
    <DashboardShell
      title={restaurant?.name || "Restaurant Menu"}
      subtitle={restaurant ? `${restaurant.cuisine} • ${restaurant.city}` : ""}
    >
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <Link href="/restaurants" className="group py-1.5 px-1 min-h-[28px] text-xs font-semibold text-primary flex items-center gap-1 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" /> Back to Restaurants
          </Link>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={SPRING_SNAPPY}>
            <Link
              href="/cart"
              className="btn-shine px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-primary/20"
            >
              <ShoppingCart className="w-3.5 h-3.5" /> View Cart
            </Link>
          </motion.div>
        </div>

        {restaurant && (
          <div className="relative h-44 md:h-52 rounded-2xl overflow-hidden border border-border shadow-sm">
            <FoodImage
              src={getRestaurantImageUrl(restaurant.cuisine, restaurant.image_url)}
              alt={`${restaurant.name} — ${restaurant.cuisine}`}
              eager
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-2 text-white">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-white/80">
                  {restaurant.cuisine} • {restaurant.city}
                </div>
                <h2 className="font-display font-bold text-2xl">{restaurant.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-semibold bg-white/95 text-primary px-2.5 py-1 rounded-full">
                  <Star className="w-3.5 h-3.5 fill-primary text-primary" /> {restaurant.rating}
                </span>
                <span className="text-xs font-semibold bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  {restaurant.travel_minutes} mins travel
                </span>
              </div>
            </div>
          </div>
        )}

        <AnimatePresence>
          {restaurant && !restaurant.is_open && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3.5 rounded-xl bg-error/10 border border-error/30 text-error text-xs font-semibold"
            >
              This restaurant is currently closed and cannot accept orders.
            </motion.div>
          )}
        </AnimatePresence>

        {allergenNote && (
          <p className="text-[11px] text-secondary-text bg-white border border-border rounded-xl px-3.5 py-2">
            {allergenNote}
          </p>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.msg}
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={SPRING_SNAPPY}
              role="status"
              className={`p-3 rounded-xl text-xs font-semibold border ${
                toast.type === "ok"
                  ? "bg-primary-container border-primary/20 text-primary"
                  : "bg-error/10 border-error/30 text-error"
              }`}
            >
              {toast.msg}
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-24 rounded-2xl skeleton-shimmer border border-border" />
            ))}
          </div>
        ) : dishes.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white border border-border rounded-2xl p-8 text-center text-sm text-secondary-text"
          >
            No dishes match your dietary and allergen preferences at this restaurant.
          </motion.div>
        ) : (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 gap-4" stagger={0.03}>
            {dishes.map((d) => {
              const justAdded = addedId === d.id;
              return (
                <StaggerItem key={d.id}>
                  <div className="card-elevate h-full bg-white border border-border rounded-2xl p-3.5 flex justify-between items-center gap-3.5 hover:border-primary/50">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-20 h-20 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-subtle">
                        <FoodImage
                          src={getDishImageUrl(d.name, d.image_url, restaurant?.cuisine)}
                          fallbackSrc={getRestaurantImageUrl(restaurant?.cuisine, restaurant?.image_url)}
                          alt={d.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-primary-text">{d.name}</span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-container text-primary uppercase">
                            {d.veg_type}
                            {d.jain_friendly ? " • Jain" : ""}
                          </span>
                        </div>
                        <div className="text-xs text-secondary-text flex flex-wrap items-center gap-3">
                          <span className="font-bold text-primary-text">₹{d.price}</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {d.eta_minutes}m
                          </span>
                          <span className="flex items-center gap-1">
                            <Flame className="w-3 h-3 text-error" /> {d.spice_level}/5
                          </span>
                          <span className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-accent fill-accent" /> {d.rating}
                          </span>
                        </div>
                        {d.allergens?.length > 0 && (
                          <div className="text-[11px] text-error">Allergens: {d.allergens.join(", ")}</div>
                        )}
                      </div>
                    </div>
                    <motion.button
                      whileHover={restaurant && !restaurant.is_open ? undefined : { scale: 1.06 }}
                      whileTap={restaurant && !restaurant.is_open ? undefined : { scale: 0.92 }}
                      transition={SPRING_SNAPPY}
                      disabled={restaurant && !restaurant.is_open}
                      onClick={() => addToCart(d.id, d.name)}
                      className={`px-3.5 py-2 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors ${
                        justAdded ? "bg-success text-white" : "bg-primary hover:bg-primary-hover text-white"
                      }`}
                    >
                      {justAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Added
                        </>
                      ) : (
                        "+ Add"
                      )}
                    </motion.button>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </div>
    </DashboardShell>
  );
}
