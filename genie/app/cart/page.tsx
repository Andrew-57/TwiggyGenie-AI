"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Minus, Trash2, ShoppingCart, CheckCircle2 } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<any>(null);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => apiFetch("/api/cart").then(setCart).catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const updateQty = async (itemId: string, quantity: number) => {
    setError("");
    setPreview(null);
    setBusy(true);
    try {
      const updated = await apiFetch(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      setCart(updated);
    } catch (e: any) {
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
      router.push("/orders");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell title="My Cart & Checkout" subtitle="Review your items and confirm before placing">
      <div className="max-w-3xl space-y-6">
        {error && (
          <div role="alert" className="p-3 bg-error/10 border border-error/30 text-error rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {!cart || cart.items?.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-10 text-center space-y-2">
            <ShoppingCart className="w-8 h-8 text-secondary-text mx-auto" />
            <div className="font-semibold text-sm text-primary-text">Your cart is empty</div>
            <p className="text-xs text-secondary-text">Explore restaurants or ask Genie to add dishes.</p>
          </div>
        ) : (
          <div className="bg-white border border-border rounded-2xl p-6 space-y-4">
            <div className="text-sm font-bold text-primary">{cart.restaurant_name}</div>
            <div className="divide-y divide-border">
              {cart.items.map((item: any) => (
                <div key={item.dish_id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-primary-text truncate">{item.name}</div>
                    <div className="text-xs text-secondary-text">₹{item.price} each</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      aria-label={`Decrease ${item.name} quantity`}
                      disabled={busy}
                      onClick={() => updateQty(item.item_id, item.quantity - 1)}
                      className="p-1.5 bg-background border border-border rounded-lg disabled:opacity-50"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm font-semibold w-5 text-center">{item.quantity}</span>
                    <button
                      aria-label={`Increase ${item.name} quantity`}
                      disabled={busy}
                      onClick={() => updateQty(item.item_id, item.quantity + 1)}
                      className="p-1.5 bg-background border border-border rounded-lg disabled:opacity-50"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      aria-label={`Remove ${item.name}`}
                      disabled={busy}
                      onClick={() => updateQty(item.item_id, 0)}
                      className="p-1.5 text-secondary-text hover:text-error rounded-lg disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-sm w-16 text-right">₹{item.subtotal}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-secondary-text">
                <span>Subtotal</span>
                <span>₹{cart.subtotal ?? cart.total_amount}</span>
              </div>
              <div className="flex justify-between text-secondary-text">
                <span>Delivery Fee</span>
                <span>₹{cart.delivery_fee ?? 0}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-sm font-semibold text-secondary-text">Total ({cart.eta_minutes} mins ETA)</span>
                <span className="text-xl font-display font-bold text-primary-text">₹{cart.total_amount}</span>
              </div>
            </div>

            {!preview ? (
              <button
                disabled={busy}
                onClick={handlePreview}
                className="w-full py-3 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white font-semibold rounded-xl text-sm transition"
              >
                Preview Order
              </button>
            ) : (
              <div className="bg-primary-container border border-primary/20 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-primary">
                  <CheckCircle2 className="w-4 h-4" />
                  Order Preview Ready (<span className="font-mono text-xs">{preview.confirmation_id}</span>)
                </div>
                <div className="text-xs text-primary-text">
                  Delivery Address: <span className="font-semibold">{preview.delivery_address}</span>
                </div>
                {preview.over_user_budget && (
                  <p className="text-xs text-accent-text font-semibold">
                    Notice: Total ₹{preview.total_amount} exceeds your default budget of ₹{preview.user_budget}.
                  </p>
                )}
                {preview.requires_high_value_confirm && (
                  <p className="text-xs text-error font-semibold">
                    High-value order above ₹2,000. Please confirm you want to proceed.
                  </p>
                )}
                <button
                  disabled={busy}
                  onClick={handlePlaceOrder}
                  className="w-full py-3 bg-accent hover:bg-accent-hover disabled:opacity-50 text-on-accent font-bold rounded-xl text-sm transition"
                >
                  Confirm & Place Order (₹{preview.total_amount})
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
