"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getRestaurantImageUrl } from "@/lib/media";
import {
  AnimatedNumber,
  EASE_OUT,
  SPRING_SNAPPY,
  StaggerGrid,
  StaggerItem,
} from "@/components/MotionPrimitives";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [safetyEvents, setSafetyEvents] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = async (q = search) => {
    setError("");
    try {
      const rq = q ? `?limit=50&query=${encodeURIComponent(q)}` : "?limit=30";
      const [s, r, c, o, saf] = await Promise.all([
        apiFetch("/api/admin/stats"),
        apiFetch<{ restaurants: any[] }>(`/api/admin/restaurants${rq}`),
        apiFetch<{ customers: any[] }>("/api/admin/customers?limit=25"),
        apiFetch<{ orders: any[] }>("/api/admin/orders?limit=20"),
        apiFetch<{ events: any[] }>("/api/admin/safety-events?limit=20"),
      ]);
      setStats(s);
      setRestaurants(r.restaurants || []);
      setCustomers(c.customers || []);
      setOrders(o.orders || []);
      setSafetyEvents(saf.events || []);
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleOpen = async (id: string, current: boolean) => {
    setError("");
    try {
      await apiFetch(`/api/admin/restaurants/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_open: !current }),
      });
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <DashboardShell title="Admin Console" subtitle="Platform operations, restaurant availability, and safety compliance">
      <div className="space-y-8 max-w-6xl">
        {error && (
          <div role="alert" className="p-3 bg-error/10 border border-error/30 text-error rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {stats && (
          <StaggerGrid className="grid grid-cols-2 md:grid-cols-4 gap-4" stagger={0.06}>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4">
                <div className="text-xs text-secondary-text">Restaurants (Open / Closed)</div>
                <div className="text-2xl font-display font-bold text-primary-text mt-1">
                  <AnimatedNumber value={stats.total_restaurants} />{" "}
                  <span className="text-sm font-normal text-secondary-text">
                    ({stats.open_restaurants} / {stats.closed_restaurants})
                  </span>
                </div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4">
                <div className="text-xs text-secondary-text">Total Dishes</div>
                <div className="text-2xl font-display font-bold text-primary-text mt-1">
                  <AnimatedNumber value={stats.total_dishes} />
                </div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4">
                <div className="text-xs text-secondary-text">Total Orders</div>
                <div className="text-2xl font-display font-bold text-primary-text mt-1">
                  <AnimatedNumber value={stats.total_orders} />
                </div>
              </div>
            </StaggerItem>
            <StaggerItem>
              <div className="card-elevate bg-white border border-border rounded-2xl p-4">
                <div className="text-xs text-secondary-text">Safety Blocks</div>
                <div className="text-2xl font-display font-bold text-error mt-1">
                  <AnimatedNumber value={stats.safety_events} />
                </div>
              </div>
            </StaggerItem>
          </StaggerGrid>
        )}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.34, ease: EASE_OUT }}
          className="bg-white border border-border rounded-2xl p-5 space-y-4 shadow-sm shadow-primary/5"
        >
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="font-display font-bold text-base">Restaurant Management</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                load(search);
              }}
              className="flex gap-2"
            >
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-secondary-text absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  aria-label="Filter restaurants"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter name, city, cuisine..."
                  className="pl-8 pr-3 py-1.5 bg-background border border-border rounded-lg text-xs focus:border-primary transition"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                type="submit"
                className="btn-shine px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-semibold"
              >
                Filter
              </motion.button>
            </form>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border text-secondary-text">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">City</th>
                  <th className="py-2 pr-3">Cuisine</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {restaurants.map((r) => (
                  <tr key={r.id} className="hover:bg-background/70 transition-colors">
                    <td className="py-2.5 pr-3 font-mono">{r.id}</td>
                    <td className="py-2.5 pr-3 font-semibold">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-7 rounded-md overflow-hidden border border-border shrink-0 bg-surface-subtle">
                          <FoodImage src={getRestaurantImageUrl(r.cuisine, r.image_url)} alt={r.name} />
                        </div>
                        <span>{r.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">{r.city}</td>
                    <td className="py-2.5 pr-3">{r.cuisine}</td>
                    <td className="py-2.5 pr-3">
                      <span className={r.is_open ? "text-primary font-semibold" : "text-error font-semibold"}>
                        {r.is_open ? "Open" : "Closed"}
                      </span>
                    </td>
                    <td className="py-2.5">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.92 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => toggleOpen(r.id, r.is_open)}
                        className="px-2.5 py-1 rounded-lg bg-background border border-border hover:border-primary font-semibold transition-colors"
                      >
                        {r.is_open ? "Close" : "Open"}
                      </motion.button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>

        <StaggerGrid className="grid grid-cols-1 lg:grid-cols-2 gap-6" stagger={0.08}>
          <StaggerItem>
            <div className="card-elevate h-full bg-white border border-border rounded-2xl p-5">
              <h2 className="font-display font-bold text-base mb-3">Recent Orders</h2>
              <div className="space-y-2 text-xs">
                {orders.length === 0 ? (
                  <div className="text-secondary-text">No orders yet.</div>
                ) : (
                  orders.map((o) => (
                    <div key={o.order_id} className="flex justify-between items-center py-2 border-b border-border gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-7 rounded-md overflow-hidden border border-border shrink-0 bg-surface-subtle">
                          <FoodImage
                            src={getRestaurantImageUrl(null, o.restaurant_image_url)}
                            alt={o.restaurant_name || "Restaurant"}
                          />
                        </div>
                        <span className="font-mono truncate">
                          {o.order_id} • {o.restaurant_name}
                        </span>
                      </div>
                      <span className="font-semibold text-primary shrink-0">
                        ₹{o.total_amount} ({o.status})
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="card-elevate h-full bg-white border border-border rounded-2xl p-5">
              <h2 className="font-display font-bold text-base mb-3">Safety & Constraint Events</h2>
              <div className="space-y-2 text-xs max-h-64 overflow-y-auto">
                {safetyEvents.length === 0 ? (
                  <div className="text-secondary-text">No safety violations logged.</div>
                ) : (
                  safetyEvents.map((e) => (
                    <div key={e.id} className="py-2 border-b border-border">
                      <span className="font-mono font-semibold text-error">{e.event_type}</span>: {e.detail}
                    </div>
                  ))
                )}
              </div>
            </div>
          </StaggerItem>
        </StaggerGrid>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.34, ease: EASE_OUT }}
          className="bg-white border border-border rounded-2xl p-5 shadow-sm shadow-primary/5"
        >
          <h2 className="font-display font-bold text-base mb-3">Accounts & Dietary Profiles</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border text-secondary-text">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">City</th>
                  <th className="py-2 pr-3">Diet</th>
                  <th className="py-2">Allergens</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-background/70 transition-colors">
                    <td className="py-2.5 pr-3 font-mono">{c.id}</td>
                    <td className="py-2.5 pr-3 font-semibold">{c.name}</td>
                    <td className="py-2.5 pr-3 uppercase font-mono">{c.role}</td>
                    <td className="py-2.5 pr-3">{c.city}</td>
                    <td className="py-2.5 pr-3 uppercase">{c.diet}</td>
                    <td className="py-2.5">{(c.allergens || []).join(", ") || "none"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </DashboardShell>
  );
}
