"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Star, Clock, Flame, ShoppingCart } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

export default function RestaurantMenuPage() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [dishes, setDishes] = useState<any[]>([]);
  const [allergenNote, setAllergenNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch<any>(`/api/restaurants/${id}/menu`)
      .then((d) => {
        setRestaurant(d.restaurant);
        setDishes(d.dishes || []);
        setAllergenNote(d.allergen_note || "");
      })
      .catch((e) => setToast({ type: "err", msg: e.message }))
      .finally(() => setLoading(false));
  }, [id]);

  const addToCart = async (dishId: string, name: string) => {
    setToast(null);
    try {
      await apiFetch("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ dish_id: dishId, quantity: 1 }),
      });
      setToast({ type: "ok", msg: `Added ${name} to cart` });
    } catch (e: any) {
      setToast({ type: "err", msg: e.message });
    }
  };

  return (
    <DashboardShell title={restaurant?.name || "Restaurant Menu"} subtitle={restaurant ? `${restaurant.cuisine} • ${restaurant.city}` : ""}>
      <div className="space-y-6 max-w-5xl">
        <div className="flex items-center justify-between">
          <Link href="/restaurants" className="text-xs font-semibold text-primary flex items-center gap-1 hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Restaurants
          </Link>
          <Link href="/cart" className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold flex items-center gap-1.5">
            <ShoppingCart className="w-3.5 h-3.5" /> View Cart
          </Link>
        </div>

        {restaurant && !restaurant.is_open && (
          <div className="p-3.5 rounded-xl bg-error/10 border border-error/30 text-error text-xs font-semibold">
            This restaurant is currently closed and cannot accept orders.
          </div>
        )}

        {allergenNote && (
          <p className="text-[11px] text-secondary-text bg-white border border-border rounded-xl px-3.5 py-2">
            {allergenNote}
          </p>
        )}

        {toast && (
          <div
            role="status"
            className={`p-3 rounded-xl text-xs font-semibold border ${
              toast.type === "ok"
                ? "bg-primary-container border-primary/20 text-primary"
                : "bg-error/10 border-error/30 text-error"
            }`}
          >
            {toast.msg}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-24 bg-white border border-border rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : dishes.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-8 text-center text-sm text-secondary-text">
            No dishes match your dietary and allergen preferences at this restaurant.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dishes.map((d) => (
              <div key={d.id} className="bg-white border border-border rounded-2xl p-4 flex justify-between items-center gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-primary-text">{d.name}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-container text-primary uppercase">
                      {d.veg_type}{d.jain_friendly ? " • Jain" : ""}
                    </span>
                  </div>
                  <div className="text-xs text-secondary-text flex flex-wrap items-center gap-3">
                    <span className="font-bold text-primary-text">₹{d.price}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {d.eta_minutes}m</span>
                    <span className="flex items-center gap-1"><Flame className="w-3 h-3 text-error" /> {d.spice_level}/5</span>
                    <span className="flex items-center gap-1"><Star className="w-3 h-3 text-accent fill-accent" /> {d.rating}</span>
                  </div>
                  {d.allergens?.length > 0 && (
                    <div className="text-[11px] text-error">Allergens: {d.allergens.join(", ")}</div>
                  )}
                </div>
                <button
                  disabled={restaurant && !restaurant.is_open}
                  onClick={() => addToCart(d.id, d.name)}
                  className="px-3.5 py-2 bg-primary hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-semibold shrink-0"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
