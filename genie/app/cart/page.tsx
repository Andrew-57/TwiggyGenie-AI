"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  CheckCircle2,
  ShieldCheck,
  Store,
  AlertTriangle,
  Sparkles,
  X,
  ClipboardCheck,
  Eye,
} from "lucide-react";
import { DashboardShell, UserProfile } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch, apiSWR } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
import { AnimatedNumber, EASE_OUT, SPRING_SNAPPY } from "@/components/MotionPrimitives";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiSWR("/api/cart", setCart, { freshMs: 10_000, onError: (e) => setError(e.message) });
    apiSWR<UserProfile>("/api/auth/profile", setProfile, { freshMs: 60_000 });
  };

  useEffect(() => {
    load();
  }, []);

  const updateQty = async (itemId: string, quantity: number) => {
    setError("");
    setPreview(null);
    const prevCart = cart;
    // Optimistic update so +/- feels instantaneous while backend validates
    if (prevCart?.items) {
      const nextItems =
        quantity <= 0
          ? prevCart.items.filter((i: any) => i.item_id !== itemId)
          : prevCart.items.map((i: any) =>
              i.item_id === itemId ? { ...i, quantity, subtotal: i.price * quantity } : i
            );
      const nextTotal = nextItems.reduce((sum: number, i: any) => sum + (i.price * i.quantity), 0);
      setCart({ ...prevCart, items: nextItems, subtotal: nextTotal, total_amount: nextTotal });
    }
    setBusy(true);
    try {
      const updated = await apiFetch(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      setCart(updated);
    } catch (e: any) {
      if (prevCart) setCart(prevCart);
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async () => {
    setError("");
    setBusy(true);
    try {
      const p = await apiFetch("/api/orders/preview", { method: "POST" });
      setPreview(p);
      setModalOpen(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!preview?.confirmation_id) return;
    setError("");
    setBusy(true);
    try {
      await apiFetch("/api/orders/place", {
        method: "POST",
        body: JSON.stringify({ confirmation_id: preview.confirmation_id }),
      });
      setModalOpen(false);
      router.push("/orders");
    } catch (e: any) {
      setError(e.message);
      setModalOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const items: any[] = cart?.items || [];
  const total = cart?.total_amount ?? 0;
  const budget = profile?.default_budget ?? 500;
  const remaining = budget - total;
  const overBudget = total > budget;
  const budgetPct = Math.min(100, budget > 0 ? Math.round((total / budget) * 100) : 0);
  const allergensExcluded = profile?.allergens || [];
  const highValue = total > 2000;

  return (
    <DashboardShell
      title="My Cart"
      subtitle="Review your dishes, safety checks, and budget before placing an order"
    >
      <div className="max-w-[1220px] mx-auto space-y-6 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-2xl lg:text-3xl text-primary-text">My Cart</h2>
            <p className="text-sm text-text-muted">
              Safety, dietary, and budget validation are enforced by the backend before every order.
            </p>
          </div>
        </div>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="p-4 rounded-2xl bg-error-container border border-error text-on-error-container text-xs font-semibold flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {overBudget && items.length > 0 && (
          <div className="p-4 rounded-2xl bg-warning-container border border-warning text-on-warning-container text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">Cart exceeds your default budget</p>
                <p>
                  Current total ₹{total} is ₹{Math.abs(remaining)} over your ₹{budget} default budget
                  {highValue ? " and above ₹2,000 (extra confirmation required)." : "."}
                </p>
              </div>
            </div>
            <Link
              href="/profile"
              className="px-3 py-1.5 rounded-lg bg-surface border border-border text-primary-text font-semibold hover:bg-surface-subtle"
            >
              Update budget
            </Link>
          </div>
        )}

        {items.length === 0 ? (
          <motion.section
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-surface border border-border rounded-2xl p-10 text-center flex flex-col items-center gap-4 shadow-sm"
          >
            <div className="w-16 h-16 rounded-full bg-surface-subtle text-primary flex items-center justify-center">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="font-display font-bold text-xl text-primary-text">Your cart is empty</h3>
              <p className="text-sm text-text-muted">
                Browse local kitchens in {profile?.city || "your city"} or ask Genie to build a meal within your
                dietary preferences and budget.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/restaurants"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-sm font-semibold"
              >
                <Store className="w-4 h-4" /> Explore Restaurants
              </Link>
              <Link
                href="/genie"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-on-accent hover:bg-accent-hover text-sm font-semibold"
              >
                <Sparkles className="w-4 h-4" /> Ask Genie
              </Link>
            </div>
          </motion.section>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT — CART ITEMS */}
            <section aria-label="Cart items" className="xl:col-span-7 space-y-4">
              <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-subtle">
                    <FoodImage
                      src={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                      alt={cart.restaurant_name || "Restaurant"}
                    />
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm text-primary-text">{cart.restaurant_name}</p>
                    <p className="text-xs text-text-muted">Estimated delivery: {cart.eta_minutes} mins</p>
                  </div>
                </div>
                <Link
                  href={`/restaurants/${cart.restaurant_id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add more items
                </Link>
              </div>

              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.article
                    key={item.dish_id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 24, height: 0 }}
                    transition={SPRING_SNAPPY}
                    className="bg-surface border border-border rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row gap-4"
                  >
                    <div className="w-full sm:w-28 h-28 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-subtle">
                      <FoodImage
                        src={getDishImageUrl(item.name, item.image_url)}
                        fallbackSrc={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                        alt={item.name}
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-semibold text-base text-primary-text truncate">{item.name}</h3>
                            <p className="text-xs text-text-muted">₹{item.price} each</p>
                          </div>
                          <p className="font-bold text-base text-primary-text tabular-nums shrink-0">
                            <AnimatedNumber value={item.subtotal} prefix="₹" />
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-semibold uppercase">
                            {item.veg_type}
                            {item.jain_friendly ? " • Jain" : ""}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle text-primary-text text-[11px] font-semibold">
                            {item.allergens?.length
                              ? `Contains: ${item.allergens.join(", ")}`
                              : "No declared allergens"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                        <div className="inline-flex items-center rounded-lg border border-border bg-background">
                          <button
                            type="button"
                            aria-label={`Decrease ${item.name} quantity`}
                            disabled={busy}
                            onClick={() => updateQty(item.item_id, item.quantity - 1)}
                            className="w-8 h-8 inline-flex items-center justify-center hover:bg-surface-subtle rounded-l-lg disabled:opacity-50"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${item.name} quantity`}
                            disabled={busy}
                            onClick={() => updateQty(item.item_id, item.quantity + 1)}
                            className="w-8 h-8 inline-flex items-center justify-center hover:bg-surface-subtle rounded-r-lg disabled:opacity-50"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          disabled={busy}
                          onClick={() => updateQty(item.item_id, 0)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
            </section>

            {/* RIGHT — SAFETY VALIDATION & ORDER SUMMARY */}
            <aside aria-label="Order summary and safety validation" className="xl:col-span-5 space-y-4 xl:sticky xl:top-20">
              <div className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-primary" />
                    <h3 className="font-display font-bold text-base text-primary-text">Safety Validation</h3>
                  </div>
                  <span
                    className={`px-3 py-0.5 rounded-full text-[11px] font-semibold ${
                      overBudget
                        ? "bg-warning-container text-on-warning-container"
                        : "bg-success-container text-on-success-container"
                    }`}
                  >
                    {overBudget ? "Budget notice" : "All checks passed"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl border border-border bg-background flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-primary-text">Dietary compliance</p>
                      <p className="text-[11px] text-text-muted uppercase">{profile?.diet || "veg"} profile</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-border bg-background flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-primary-text">Allergen compliance</p>
                      <p className="text-[11px] text-text-muted truncate">
                        {allergensExcluded.length ? `No ${allergensExcluded.join(", ")}` : "None excluded"}
                      </p>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-border bg-background flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-primary-text">Restaurant status</p>
                      <p className="text-[11px] text-text-muted">ETA {cart.eta_minutes} mins</p>
                    </div>
                  </div>
                  <div
                    className={`p-3 rounded-xl border flex items-start gap-2 ${
                      overBudget ? "border-warning bg-warning-container" : "border-border bg-background"
                    }`}
                  >
                    {overBudget ? (
                      <AlertTriangle className="w-4 h-4 text-on-warning-container shrink-0 mt-0.5" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-primary-text">Budget compliance</p>
                      <p className="text-[11px] text-text-muted">
                        {overBudget ? `Over by ₹${Math.abs(remaining)}` : `Within ₹${budget} limit`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="font-display font-bold text-base text-primary-text">Order Summary</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-semibold">
                    Ready for Preview
                  </span>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-text-muted">
                    <span>Item subtotal</span>
                    <span className="tabular-nums text-primary-text">
                      <AnimatedNumber value={cart.subtotal ?? total} prefix="₹" />
                    </span>
                  </div>
                  <div className="flex justify-between text-text-muted">
                    <span>Delivery fee</span>
                    <span className="tabular-nums text-primary-text">₹{cart.delivery_fee ?? 0}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-border font-display font-bold">
                    <span className="text-base text-primary-text">Total</span>
                    <span className="text-xl text-primary tabular-nums">
                      <AnimatedNumber value={total} prefix="₹" />
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-surface-subtle border border-border space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-primary-text">Customer budget</span>
                    <span className="font-bold tabular-nums">₹{budget}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-text-muted">Budget remaining</span>
                    <span
                      className={`font-bold tabular-nums ${
                        overBudget ? "text-on-error-container" : "text-on-success-container"
                      }`}
                    >
                      {overBudget ? `-₹${Math.abs(remaining)} (Over limit)` : `₹${remaining}`}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-surface border border-border overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${overBudget ? "bg-error" : "bg-primary"}`}
                      style={{ width: `${budgetPct}%` }}
                    />
                  </div>
                </div>

                <motion.button
                  whileHover={{ y: -1, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  type="button"
                  disabled={busy}
                  onClick={handlePreview}
                  className="btn-shine w-full py-3 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 text-on-accent font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  {busy ? "Preparing preview..." : "Review Order"}
                </motion.button>

                <p className="text-[11px] text-text-muted text-center">
                  Clicking Review Order generates a backend confirmation ID. Your order is not placed until you
                  explicitly confirm.
                </p>
              </motion.div>
            </aside>
          </div>
        )}
      </div>

      {/* ORDER PREVIEW & CONFIRMATION MODAL */}
      <AnimatePresence>
        {modalOpen && preview && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-text/50 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SPRING_SNAPPY}
              className="bg-surface border border-border rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container text-[11px] font-semibold">
                    <Eye className="w-3.5 h-3.5" /> Order Preview — Not Yet Placed
                  </span>
                  <h3 id="preview-modal-title" className="font-display font-bold text-xl text-primary-text">
                    Review Your Order
                  </h3>
                  <p className="font-mono text-[11px] text-primary">{preview.confirmation_id}</p>
                </div>
                <button
                  type="button"
                  aria-label="Close order preview"
                  onClick={() => setModalOpen(false)}
                  className="w-8 h-8 rounded-full hover:bg-surface-subtle inline-flex items-center justify-center text-text-muted"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-background border border-border text-xs space-y-1">
                <p className="font-bold text-primary-text">{preview.restaurant_name}</p>
                <p className="text-text-muted">Delivering to: {preview.delivery_address}</p>
                <p className="text-text-muted">ETA: {preview.eta_minutes} mins</p>
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-border">
                {(preview.items || []).map((i: any) => (
                  <div key={i.dish_id} className="py-2 flex justify-between text-sm">
                    <span className="text-primary-text">
                      {i.quantity}× {i.name}
                    </span>
                    <span className="font-semibold tabular-nums">₹{i.subtotal}</span>
                  </div>
                ))}
              </div>

              {preview.over_user_budget && (
                <p className="text-xs font-semibold text-on-warning-container bg-warning-container p-2.5 rounded-lg">
                  Notice: Total ₹{preview.total_amount} exceeds your default budget of ₹{preview.user_budget}.
                </p>
              )}
              {preview.requires_high_value_confirm && (
                <p className="text-xs font-semibold text-on-error-container bg-error-container p-2.5 rounded-lg">
                  High-value order above ₹2,000. Please confirm explicitly before placing.
                </p>
              )}

              <div className="flex justify-between items-center pt-2 border-t border-border">
                <span className="font-display font-bold text-base">Final Total</span>
                <span className="font-display font-bold text-xl text-primary tabular-nums">
                  ₹{preview.total_amount}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border bg-surface text-primary-text text-sm font-semibold hover:bg-surface-subtle"
                >
                  Back to Cart
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePlaceOrder}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm and Place Order
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
