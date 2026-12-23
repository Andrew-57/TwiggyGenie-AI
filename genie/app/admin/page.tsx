"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  LayoutDashboard,
  UtensilsCrossed,
  ReceiptText,
  ShieldCheck,
  Store,
  X,
  Eye,
  Edit3,
  Lock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
import { AnimatedNumber, SPRING_SNAPPY } from "@/components/MotionPrimitives";

type AdminTab = "overview" | "menu" | "orders" | "safety";

const PAGE_SIZE = 10;

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [stats, setStats] = useState<any>(null);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [dishes, setDishes] = useState<any[]>([]);
  const [dishTotal, setDishTotal] = useState(0);
  const [customers, setCustomers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [safetyEvents, setSafetyEvents] = useState<any[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Overview filters
  const [restSearch, setRestSearch] = useState("");

  // Menu filters & drawers
  const [dishQuery, setDishQuery] = useState("");
  const [dishCity, setDishCity] = useState("");
  const [dishDiet, setDishDiet] = useState("");
  const [dishJain, setDishJain] = useState(false);
  const [dishPage, setDishPage] = useState(0);
  const [selectedDish, setSelectedDish] = useState<any>(null);
  const [editingDish, setEditingDish] = useState<any>(null);
  const [editPrice, setEditPrice] = useState(0);
  const [editSpice, setEditSpice] = useState(0);
  const [editPrep, setEditPrep] = useState(10);
  const [editName, setEditName] = useState("");

  // Orders filters & drawer
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatus, setOrderStatus] = useState("all");
  const [orderCity, setOrderCity] = useState("all");
  const [orderPage, setOrderPage] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  // Safety & Customers filters & drawer
  const [eventFilter, setEventFilter] = useState("all");
  const [custQuery, setCustQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  const loadCore = async (rq = restSearch) => {
    setError("");
    try {
      const rp = rq ? `?limit=120&query=${encodeURIComponent(rq)}` : "?limit=120";
      const [s, r, c, o, saf] = await Promise.all([
        apiFetch("/api/admin/stats"),
        apiFetch<{ restaurants: any[] }>(`/api/admin/restaurants${rp}`),
        apiFetch<{ customers: any[] }>("/api/admin/customers?limit=100"),
        apiFetch<{ orders: any[] }>("/api/admin/orders?limit=100"),
        apiFetch<{ events: any[] }>("/api/admin/safety-events?limit=100"),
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

  const loadDishes = async (page = dishPage) => {
    try {
      const p = new URLSearchParams({ limit: "20", offset: String(page * 20) });
      if (dishQuery.trim()) p.set("query", dishQuery.trim());
      if (dishCity) p.set("city", dishCity);
      if (dishDiet) p.set("veg_type", dishDiet);
      if (dishJain) p.set("jain_only", "true");
      const res = await apiFetch<{ total: number; dishes: any[] }>(`/api/admin/dishes?${p.toString()}`);
      setDishTotal(res.total || 0);
      setDishes(res.dishes || []);
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadCore();
  }, []);

  useEffect(() => {
    if (tab === "menu") loadDishes(dishPage);
  }, [tab, dishCity, dishDiet, dishJain, dishPage]);

  const toggleOpen = async (id: string, current: boolean) => {
    setError("");
    setNotice("");
    try {
      await apiFetch(`/api/admin/restaurants/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_open: !current }),
      });
      setNotice(`Restaurant ${id} marked ${!current ? "Open" : "Closed"}.`);
      loadCore();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const openEditDish = (d: any) => {
    setEditingDish(d);
    setEditName(d.name);
    setEditPrice(d.price);
    setEditSpice(d.spice_level);
    setEditPrep(d.prep_minutes);
  };

  const saveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDish) return;
    setError("");
    setNotice("");
    try {
      await apiFetch(`/api/admin/dishes/${editingDish.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editName.trim(),
          price: Number(editPrice),
          spice_level: Number(editSpice),
          prep_minutes: Number(editPrep),
        }),
      });
      setNotice(`Updated dish ${editingDish.id}.`);
      setEditingDish(null);
      loadDishes(dishPage);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const orderCounts = useMemo(() => {
    const total = orders.length;
    const placed = orders.filter((o) => o.status === "PLACED").length;
    const active = orders.filter((o) => ["ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY"].includes(o.status)).length;
    const delivered = orders.filter((o) => o.status === "DELIVERED").length;
    const cancelled = orders.filter((o) => o.status === "CANCELLED").length;
    return { total, placed, active, delivered, cancelled };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        q &&
        !(
          o.order_id.toLowerCase().includes(q) ||
          (o.customer_name || "").toLowerCase().includes(q) ||
          (o.restaurant_name || "").toLowerCase().includes(q)
        )
      )
        return false;
      if (orderStatus !== "all" && o.status !== orderStatus) return false;
      if (orderCity !== "all" && o.restaurant_city !== orderCity) return false;
      return true;
    });
  }, [orders, orderQuery, orderStatus, orderCity]);

  const pagedOrders = filteredOrders.slice(orderPage * PAGE_SIZE, (orderPage + 1) * PAGE_SIZE);
  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

  const safetyCounts = useMemo(() => {
    const count = (t: string) => safetyEvents.filter((e) => e.event_type.includes(t)).length;
    return {
      allergen: count("allergen"),
      diet: count("diet"),
      closed: count("closed_restaurant"),
      confirmation: count("confirmation"),
      unauthorized: count("unauthorized"),
      total: safetyEvents.length,
    };
  }, [safetyEvents]);

  const filteredEvents = useMemo(
    () => safetyEvents.filter((e) => eventFilter === "all" || e.event_type.includes(eventFilter)),
    [safetyEvents, eventFilter]
  );

  const filteredCustomers = useMemo(() => {
    const q = custQuery.trim().toLowerCase();
    return customers.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)
    );
  }, [customers, custQuery]);

  const statusBadge = (s: string) => {
    if (s === "DELIVERED") return "bg-success-container text-on-success-container";
    if (s === "CANCELLED") return "bg-error-container text-on-error-container";
    if (s === "PLACED") return "bg-warning-container text-on-warning-container";
    if (s === "PREPARING") return "bg-accent-container text-on-accent-container";
    return "bg-primary-container text-on-primary-container";
  };

  return (
    <DashboardShell
      title="Admin Console"
      subtitle="Platform operations, menu management, orders, and safety compliance"
    >
      <div className="space-y-6 max-w-[1240px] mx-auto pb-16">
        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-surface border border-border shadow-sm" role="tablist">
            {[
              { id: "overview" as AdminTab, label: "Overview & Restaurants", icon: LayoutDashboard },
              { id: "menu" as AdminTab, label: "Menu Management", icon: UtensilsCrossed },
              { id: "orders" as AdminTab, label: `Orders (${orderCounts.total})`, icon: ReceiptText },
              { id: "safety" as AdminTab, label: "Customers & Safety", icon: ShieldCheck },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                    active
                      ? "bg-primary text-on-primary shadow-sm"
                      : "text-text-muted hover:text-primary-text hover:bg-surface-subtle"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Guardrails Active
          </span>
        </div>

        {error && (
          <div role="alert" className="p-3 bg-error-container border border-error/40 text-on-error-container rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="p-3 bg-success-container border border-success/30 text-on-success-container rounded-xl text-xs font-semibold">
            {notice}
          </div>
        )}

        {/* TAB 1: OVERVIEW & RESTAURANTS */}
        {tab === "overview" && (
          <div className="space-y-6">
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm">
                  <div className="text-xs text-text-muted">Restaurants (Open / Closed)</div>
                  <div className="text-2xl font-display font-bold text-primary-text mt-1 tabular-nums">
                    <AnimatedNumber value={stats.total_restaurants} />{" "}
                    <span className="text-xs font-normal text-text-muted">
                      ({stats.open_restaurants} / {stats.closed_restaurants})
                    </span>
                  </div>
                </div>
                <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm">
                  <div className="text-xs text-text-muted">Total Dishes</div>
                  <div className="text-2xl font-display font-bold text-primary-text mt-1 tabular-nums">
                    <AnimatedNumber value={stats.total_dishes} />
                  </div>
                </div>
                <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm">
                  <div className="text-xs text-text-muted">Total Orders</div>
                  <div className="text-2xl font-display font-bold text-primary-text mt-1 tabular-nums">
                    <AnimatedNumber value={stats.total_orders} />
                  </div>
                </div>
                <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm">
                  <div className="text-xs text-text-muted">Safety Blocks</div>
                  <div className="text-2xl font-display font-bold text-error mt-1 tabular-nums">
                    <AnimatedNumber value={stats.safety_events} />
                  </div>
                </div>
              </div>
            )}

            <section className="bg-surface border border-border rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-2">
                  <Store className="w-4 h-4 text-primary" />
                  <h2 className="font-display font-bold text-base">Restaurant Management</h2>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadCore(restSearch);
                  }}
                  className="flex gap-2"
                >
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      aria-label="Filter restaurants"
                      value={restSearch}
                      onChange={(e) => setRestSearch(e.target.value)}
                      placeholder="Filter name, city, cuisine..."
                      className="pl-8 pr-3 h-9 bg-background border border-border rounded-xl text-xs focus:border-primary focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 h-9 bg-primary text-on-primary rounded-xl text-xs font-semibold hover:bg-primary-hover"
                  >
                    Filter
                  </button>
                </form>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-border text-text-muted bg-background">
                      <th className="py-2.5 px-3">ID</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3">Cuisine</th>
                      <th className="py-2.5 px-3">Rating</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {restaurants.map((r) => (
                      <tr key={r.id} className="hover:bg-surface-hover transition-colors">
                        <td className="py-2.5 px-3 font-mono text-primary">{r.id}</td>
                        <td className="py-2.5 px-3 font-semibold">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-7 rounded-md overflow-hidden border border-border shrink-0 bg-surface-subtle">
                              <FoodImage src={getRestaurantImageUrl(r.cuisine, r.image_url)} alt={r.name} />
                            </div>
                            <span>{r.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">{r.city}</td>
                        <td className="py-2.5 px-3">{r.cuisine}</td>
                        <td className="py-2.5 px-3 tabular-nums">★ {r.rating}</td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              r.is_open
                                ? "bg-success-container text-on-success-container"
                                : "bg-error-container text-on-error-container"
                            }`}
                          >
                            {r.is_open ? "Open" : "Closed"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleOpen(r.id, r.is_open)}
                            className="px-2.5 py-1 rounded-lg bg-surface border border-border hover:border-primary font-semibold transition"
                          >
                            {r.is_open ? "Close" : "Open"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: MENU MANAGEMENT */}
        {tab === "menu" && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-warning-container text-on-warning-container border border-warning text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                <strong>Allergen Disclosure Policy:</strong> Dish allergens reflect dataset-declared metadata only; cross-contamination cannot be ruled out.
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setDishPage(0);
                loadDishes(0);
              }}
              className="bg-surface border border-border rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-2.5"
            >
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-text-muted absolute left-3 top-3" />
                <input
                  type="text"
                  aria-label="Search dishes"
                  value={dishQuery}
                  onChange={(e) => setDishQuery(e.target.value)}
                  placeholder="Search dish name, ID, or restaurant..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-background border border-border text-xs"
                />
              </div>
              <select
                aria-label="Filter dishes by city"
                value={dishCity}
                onChange={(e) => {
                  setDishCity(e.target.value);
                  setDishPage(0);
                }}
                className="h-9 px-3 rounded-xl bg-background border border-border text-xs"
              >
                <option value="">All Cities</option>
                {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter dishes by dietary type"
                value={dishDiet}
                onChange={(e) => {
                  setDishDiet(e.target.value);
                  setDishPage(0);
                }}
                className="h-9 px-3 rounded-xl bg-background border border-border text-xs"
              >
                <option value="">All Diets</option>
                <option value="veg">Veg</option>
                <option value="egg">Egg</option>
                <option value="nonveg">Non-Veg</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={dishJain}
                  onChange={(e) => {
                    setDishJain(e.target.checked);
                    setDishPage(0);
                  }}
                />
                Jain-friendly
              </label>
              <button type="submit" className="px-4 h-9 rounded-xl bg-primary text-on-primary text-xs font-semibold">
                Apply
              </button>
              <button
                type="button"
                onClick={() => {
                  setDishQuery("");
                  setDishCity("");
                  setDishDiet("");
                  setDishJain(false);
                  setDishPage(0);
                }}
                className="inline-flex items-center gap-1 px-3 h-9 rounded-xl border border-border text-xs font-semibold"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </form>

            <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-background border-b border-border text-text-muted">
                      <th className="py-2.5 px-3">Image</th>
                      <th className="py-2.5 px-3">Dish ID</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">Restaurant</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 px-3">Diet</th>
                      <th className="py-2.5 px-3">Allergens</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dishes.map((d) => (
                      <tr key={d.id} className="hover:bg-surface-hover">
                        <td className="py-2 px-3">
                          <div className="w-11 h-9 rounded-lg overflow-hidden border border-border bg-surface-subtle">
                            <FoodImage src={getDishImageUrl(d.name, d.image_url, d.cuisine)} alt={d.name} />
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono text-primary">{d.id}</td>
                        <td className="py-2 px-3 font-semibold text-primary-text">{d.name}</td>
                        <td className="py-2 px-3 text-text-muted">
                          {d.restaurant_name} • {d.city}
                        </td>
                        <td className="py-2 px-3 font-bold tabular-nums">₹{d.price}</td>
                        <td className="py-2 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                              d.veg_type === "nonveg"
                                ? "bg-error-container text-on-error-container"
                                : "bg-success-container text-on-success-container"
                            }`}
                          >
                            {d.veg_type}
                            {d.jain_friendly ? " • Jain" : ""}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          {d.allergens?.length ? (
                            <span className="px-2 py-0.5 rounded-full bg-warning-container text-on-warning-container text-[11px] font-semibold">
                              {d.allergens.join(", ")}
                            </span>
                          ) : (
                            <span className="text-text-muted">None declared</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(d)}
                              className="px-2 py-1 rounded-lg bg-surface-subtle text-on-primary-container font-semibold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditDish(d)}
                              className="px-2 py-1 rounded-lg border border-border bg-surface font-semibold inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-4 py-3 border-t border-border bg-background flex flex-wrap justify-between items-center gap-2 text-xs text-text-muted">
                <span className="tabular-nums">
                  Showing {dishTotal === 0 ? 0 : dishPage * 20 + 1}–{Math.min((dishPage + 1) * 20, dishTotal)} of{" "}
                  {dishTotal} dishes
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={dishPage === 0}
                    onClick={() => setDishPage((p) => Math.max(0, p - 1))}
                    className="px-3 py-1 rounded-lg border border-border bg-surface disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={(dishPage + 1) * 20 >= dishTotal}
                    onClick={() => setDishPage((p) => p + 1)}
                    className="px-3 py-1 rounded-lg border border-border bg-surface disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: ORDER MANAGEMENT */}
        {tab === "orders" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { label: "Total orders", val: orderCounts.total, icon: ReceiptText, tint: "bg-surface-subtle text-primary" },
                { label: "Placed", val: orderCounts.placed, icon: Clock, tint: "bg-warning-container text-on-warning-container" },
                { label: "Active", val: orderCounts.active, icon: UtensilsCrossed, tint: "bg-accent-container text-on-accent-container" },
                { label: "Delivered", val: orderCounts.delivered, icon: CheckCircle2, tint: "bg-success-container text-on-success-container" },
                { label: "Cancelled", val: orderCounts.cancelled, icon: XCircle, tint: "bg-error-container text-on-error-container" },
              ].map((st) => {
                const Icon = st.icon;
                return (
                  <div key={st.label} className="bg-surface border border-border rounded-2xl p-4 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-text-muted">{st.label}</span>
                      <span className={`w-7 h-7 rounded-lg inline-flex items-center justify-center ${st.tint}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <p className="font-display font-bold text-2xl text-primary-text mt-1 tabular-nums">{st.val}</p>
                  </div>
                );
              })}
            </div>

            <div className="bg-surface border border-border rounded-2xl p-4 shadow-sm flex flex-wrap gap-2.5 items-center">
              <input
                type="text"
                aria-label="Filter orders"
                value={orderQuery}
                onChange={(e) => {
                  setOrderQuery(e.target.value);
                  setOrderPage(0);
                }}
                placeholder="Order ID, customer, or restaurant..."
                className="flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-background border border-border text-xs"
              />
              <select
                aria-label="Filter orders by city"
                value={orderCity}
                onChange={(e) => {
                  setOrderCity(e.target.value);
                  setOrderPage(0);
                }}
                className="h-9 px-3 rounded-xl bg-background border border-border text-xs"
              >
                <option value="all">All Cities</option>
                {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter orders by status"
                value={orderStatus}
                onChange={(e) => {
                  setOrderStatus(e.target.value);
                  setOrderPage(0);
                }}
                className="h-9 px-3 rounded-xl bg-background border border-border text-xs"
              >
                <option value="all">All Statuses</option>
                {["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-background border-b border-border text-text-muted">
                      <th className="py-2.5 px-3">Order ID</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Restaurant</th>
                      <th className="py-2.5 px-3">Total</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagedOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-text-muted">
                          No matching orders found.
                        </td>
                      </tr>
                    ) : (
                      pagedOrders.map((o) => (
                        <tr key={o.order_id} className="hover:bg-surface-hover">
                          <td className="py-2.5 px-3 font-mono text-primary">{o.order_id}</td>
                          <td className="py-2.5 px-3 font-semibold">{o.customer_name}</td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-6 rounded overflow-hidden border border-border shrink-0">
                                <FoodImage src={getRestaurantImageUrl(o.restaurant_cuisine, o.restaurant_image_url)} alt={o.restaurant_name} />
                              </div>
                              <span>{o.restaurant_name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-bold tabular-nums">₹{o.total_amount}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusBadge(o.status)}`}>
                              {o.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(o)}
                              className="px-2.5 py-1 rounded-lg border border-border bg-surface hover:bg-surface-subtle font-semibold inline-flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" /> Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {filteredOrders.length > PAGE_SIZE && (
                <div className="px-4 py-3 border-t border-border bg-background flex justify-between items-center text-xs text-text-muted">
                  <span>
                    Page {orderPage + 1} of {totalOrderPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={orderPage === 0}
                      onClick={() => setOrderPage((p) => p - 1)}
                      className="px-3 py-1 rounded-lg border border-border bg-surface disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={orderPage + 1 >= totalOrderPages}
                      onClick={() => setOrderPage((p) => p + 1)}
                      className="px-3 py-1 rounded-lg border border-border bg-surface disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: CUSTOMERS & SAFETY COMPLIANCE */}
        {tab === "safety" && (
          <div className="space-y-6">
            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-border-strong text-xs flex items-start gap-2">
              <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                <strong>Authorized Admin Access Only:</strong> Passwords, access tokens, and API keys are never returned or displayed here.
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {[
                { label: "Allergen blocks", val: safetyCounts.allergen, tint: "bg-error-container text-on-error-container" },
                { label: "Diet blocks", val: safetyCounts.diet, tint: "bg-warning-container text-on-warning-container" },
                { label: "Closed restaurant attempts", val: safetyCounts.closed, tint: "bg-accent-container text-on-accent-container" },
                { label: "Confirmation rejections", val: safetyCounts.confirmation, tint: "bg-error-container text-on-error-container" },
                { label: "Unauthorized access", val: safetyCounts.unauthorized, tint: "bg-error-container text-on-error-container" },
                { label: "Total safety events", val: safetyCounts.total, tint: "bg-surface-subtle text-primary" },
              ].map((m) => (
                <div key={m.label} className="bg-surface border border-border rounded-2xl p-4 shadow-sm">
                  <span className="text-xs text-text-muted">{m.label}</span>
                  <p className="font-display font-bold text-2xl mt-1 tabular-nums text-primary-text">{m.val}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${m.tint}`}>
                    Live DB count
                  </span>
                </div>
              ))}
            </div>

            <section className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-border bg-background flex flex-wrap justify-between items-center gap-2">
                <h2 className="font-display font-bold text-base">Safety & Guardrail Events</h2>
                <select
                  aria-label="Filter safety events"
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl bg-surface border border-border text-xs"
                >
                  <option value="all">All Event Types</option>
                  <option value="allergen">Allergen</option>
                  <option value="diet">Diet</option>
                  <option value="closed_restaurant">Closed Restaurant</option>
                  <option value="confirmation">Confirmation</option>
                  <option value="unauthorized">Unauthorized</option>
                </select>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-background border-b border-border text-text-muted">
                      <th className="py-2 px-3">Event ID</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3">Detail</th>
                      <th className="py-2 px-3">User Ref</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredEvents.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-text-muted">
                          No safety events logged for this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredEvents.map((e) => (
                        <tr key={e.id}>
                          <td className="py-2 px-3 font-mono text-primary">{e.id}</td>
                          <td className="py-2 px-3 font-mono font-semibold text-error">{e.event_type}</td>
                          <td className="py-2 px-3">{e.detail}</td>
                          <td className="py-2 px-3 font-mono text-text-muted">{e.user_id}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="bg-surface border border-border rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-border bg-background flex flex-wrap justify-between items-center gap-2">
                <h2 className="font-display font-bold text-base">Accounts & Dietary Profiles</h2>
                <input
                  type="text"
                  aria-label="Search accounts"
                  value={custQuery}
                  onChange={(e) => setCustQuery(e.target.value)}
                  placeholder="Search name, ID, or city..."
                  className="h-9 px-3 rounded-xl bg-surface border border-border text-xs"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="bg-background border-b border-border text-text-muted">
                      <th className="py-2.5 px-3">ID</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">City</th>
                      <th className="py-2.5 px-3">Diet</th>
                      <th className="py-2.5 px-3">Allergens</th>
                      <th className="py-2.5 px-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-surface-hover">
                        <td className="py-2.5 px-3 font-mono text-primary">{c.id}</td>
                        <td className="py-2.5 px-3 font-semibold">{c.name}</td>
                        <td className="py-2.5 px-3 font-mono uppercase">{c.role}</td>
                        <td className="py-2.5 px-3">{c.city}</td>
                        <td className="py-2.5 px-3 uppercase">{c.diet}</td>
                        <td className="py-2.5 px-3">{(c.allergens || []).join(", ") || "none"}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(c)}
                            className="px-2.5 py-1 rounded-lg border border-border bg-surface hover:bg-surface-subtle font-semibold"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Dish Detail Drawer */}
      <AnimatePresence>
        {selectedDish && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end bg-primary-text/40">
            <motion.div
              initial={{ x: 360 }}
              animate={{ x: 0 }}
              exit={{ x: 360 }}
              transition={SPRING_SNAPPY}
              className="w-full max-w-md bg-surface h-full p-6 border-l border-border shadow-xl overflow-y-auto space-y-4"
            >
              <div className="flex justify-between items-start border-b border-border pb-3">
                <div>
                  <span className="font-mono text-xs text-primary">{selectedDish.id}</span>
                  <h3 className="font-display font-bold text-xl">{selectedDish.name}</h3>
                </div>
                <button type="button" aria-label="Close drawer" onClick={() => setSelectedDish(null)} className="p-1.5 rounded-full hover:bg-surface-subtle">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="w-full h-44 rounded-xl overflow-hidden border border-border">
                <FoodImage src={getDishImageUrl(selectedDish.name, selectedDish.image_url, selectedDish.cuisine)} alt={selectedDish.name} />
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-semibold uppercase">
                  {selectedDish.veg_type}{selectedDish.jain_friendly ? " • Jain" : ""}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle font-semibold">₹{selectedDish.price}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-semibold">{selectedDish.prep_minutes} mins</span>
                <span className="px-2.5 py-0.5 rounded-full bg-background border border-border">Spice {selectedDish.spice_level}/5</span>
              </div>
              <p className="text-xs text-text-muted">{selectedDish.restaurant_name} • {selectedDish.city} • {selectedDish.cuisine}</p>
              <div className="p-3 rounded-xl bg-warning-container text-on-warning-container text-xs">
                <strong>Declared Allergens:</strong> {selectedDish.allergens?.length ? selectedDish.allergens.join(", ") : "None declared"}
              </div>
              <button
                type="button"
                onClick={() => {
                  const d = selectedDish;
                  setSelectedDish(null);
                  openEditDish(d);
                }}
                className="w-full py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold"
              >
                Edit Dish
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Dish Modal */}
      <AnimatePresence>
        {editingDish && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary-text/50">
            <motion.form
              onSubmit={saveDish}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={SPRING_SNAPPY}
              className="w-full max-w-md bg-surface rounded-2xl border border-border shadow-xl p-6 space-y-4"
            >
              <div className="flex justify-between items-center border-b border-border pb-2">
                <h3 className="font-display font-bold text-lg">Edit {editingDish.id}</h3>
                <button type="button" aria-label="Close modal" onClick={() => setEditingDish(null)} className="p-1.5 rounded-full hover:bg-surface-subtle">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <label className="block">
                  <span className="font-semibold block mb-1">Dish name</span>
                  <input required value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-background border border-border" />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="font-semibold block mb-1">Price (₹)</span>
                    <input type="number" min={1} required value={editPrice} onChange={(e) => setEditPrice(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl bg-background border border-border" />
                  </label>
                  <label className="block">
                    <span className="font-semibold block mb-1">Spice (0-5)</span>
                    <input type="number" min={0} max={5} required value={editSpice} onChange={(e) => setEditSpice(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl bg-background border border-border" />
                  </label>
                  <label className="block">
                    <span className="font-semibold block mb-1">Prep (min)</span>
                    <input type="number" min={1} max={180} required value={editPrep} onChange={(e) => setEditPrep(Number(e.target.value))} className="w-full h-10 px-3 rounded-xl bg-background border border-border" />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button type="button" onClick={() => setEditingDish(null)} className="px-4 py-2 rounded-xl border border-border text-xs font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold">
                  Save Changes
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Order Details Drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end bg-primary-text/40">
            <motion.div
              initial={{ x: 420 }}
              animate={{ x: 0 }}
              exit={{ x: 420 }}
              transition={SPRING_SNAPPY}
              className="w-full max-w-lg bg-surface h-full p-6 border-l border-border shadow-xl overflow-y-auto space-y-5"
            >
              <div className="flex justify-between items-start border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-mono font-bold text-lg">{selectedOrder.order_id}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${statusBadge(selectedOrder.status)}`}>
                      {selectedOrder.status}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">{selectedOrder.restaurant_name} • {selectedOrder.restaurant_city}</p>
                </div>
                <button type="button" aria-label="Close drawer" onClick={() => setSelectedOrder(null)} className="p-1.5 rounded-full hover:bg-surface-subtle">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3.5 rounded-xl bg-background border border-border text-xs space-y-1">
                <p className="font-bold text-primary-text">Customer: {selectedOrder.customer_name}</p>
                <p className="text-text-muted">Diet: {String(selectedOrder.customer_diet).toUpperCase()}</p>
                <p className="text-text-muted">Allergens: {(selectedOrder.customer_allergens || []).join(", ") || "none"}</p>
              </div>
              <div className="space-y-2 text-xs">
                <h4 className="font-bold text-sm">Items</h4>
                {(selectedOrder.items || []).map((i: any) => (
                  <div key={i.dish_id} className="flex justify-between py-1.5 border-b border-border">
                    <span>{i.quantity}× {i.name}</span>
                    <span className="font-semibold tabular-nums">₹{i.price * i.quantity}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 font-bold text-sm">
                  <span>Total</span>
                  <span className="tabular-nums text-primary">₹{selectedOrder.total_amount}</span>
                </div>
              </div>
              <div className="space-y-2 text-xs">
                <h4 className="font-bold text-sm">Order Event History</h4>
                <ol className="space-y-2 border-l-2 border-border pl-4">
                  {(selectedOrder.events || []).map((ev: any, idx: number) => (
                    <li key={idx}>
                      <span className="font-mono font-semibold text-primary">{ev.status}</span> — {ev.note}
                    </li>
                  ))}
                </ol>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Details Drawer */}
      <AnimatePresence>
        {selectedCustomer && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end bg-primary-text/40">
            <motion.div
              initial={{ x: 360 }}
              animate={{ x: 0 }}
              exit={{ x: 360 }}
              transition={SPRING_SNAPPY}
              className="w-full max-w-md bg-surface h-full p-6 border-l border-border shadow-xl overflow-y-auto space-y-4"
            >
              <div className="flex justify-between items-start border-b border-border pb-3">
                <div>
                  <h3 className="font-display font-bold text-xl">{selectedCustomer.name}</h3>
                  <p className="font-mono text-xs text-primary">{selectedCustomer.id}</p>
                </div>
                <button type="button" aria-label="Close drawer" onClick={() => setSelectedCustomer(null)} className="p-1.5 rounded-full hover:bg-surface-subtle">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs p-4 rounded-xl bg-background border border-border">
                <div>
                  <span className="text-text-muted block">Role</span>
                  <span className="font-mono font-semibold uppercase">{selectedCustomer.role}</span>
                </div>
                <div>
                  <span className="text-text-muted block">City</span>
                  <span className="font-semibold">{selectedCustomer.city}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Diet</span>
                  <span className="font-semibold uppercase">{selectedCustomer.diet}</span>
                </div>
                <div>
                  <span className="text-text-muted block">Default Budget</span>
                  <span className="font-bold tabular-nums">₹{selectedCustomer.default_budget}</span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-warning-container text-on-warning-container text-xs">
                <strong>Enforced Allergens:</strong> {(selectedCustomer.allergens || []).join(", ") || "None declared"}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
