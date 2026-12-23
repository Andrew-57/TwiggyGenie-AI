"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCheck,
  ChevronDown,
  HelpCircle,
  Search,
  ShieldCheck,
  Receipt,
  Utensils,
  Headphones,
  CheckCircle2,
  XCircle,
  Truck,
  BellOff,
  ArrowRight,
  Send,
} from "lucide-react";
import { DashboardShell, UserProfile } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

interface NotificationItem {
  id: string;
  category: "order" | "confirmation" | "cancellation" | "account";
  badge: string;
  title: string;
  body: string;
  orderId?: string;
  time: string;
  href: string;
  cta: string;
}

const FAQS = [
  {
    q: "How does order confirmation work before an order is placed?",
    a: "Before any order is sent, Twiggy Genie generates a short-lived server confirmation ID (CONF-*) showing itemized INR (₹) prices, delivery address, and ETA. Nothing is placed until you explicitly confirm.",
  },
  {
    q: "How are my declared allergens and dietary restrictions protected?",
    a: "Your saved diet and allergen exclusions are enforced directly in backend code across search, menu retrieval, Genie chat, cart adds, order previews, and placement. Filtering relies on dataset-declared metadata only; cross-contamination cannot be ruled out.",
  },
  {
    q: "When can I cancel an order?",
    a: "Active orders not yet in DELIVERED or CANCELLED status can be cancelled from My Orders. Repeat cancellation requests are rejected by the backend.",
  },
  {
    q: "How does the budget guardrail work?",
    a: "Your default budget in My Profile is checked during Genie recommendations and flagged on Order Preview. Orders above ₹2,000 require explicit high-value confirmation stating the exact amount.",
  },
  {
    q: "Where can I track my active order status?",
    a: "Visit My Orders for live status milestones pushed via authenticated Server-Sent Events (SSE): PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED.",
  },
  {
    q: "Why did Twiggy Genie block an order from a closed restaurant?",
    a: "Closed restaurants are blocked server-side at cart addition, cart update, order preview, and order placement so orders can never be placed outside open status.",
  },
];

export default function HelpAndNotificationsPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [filter, setFilter] = useState("all");
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [supportMsg, setSupportMsg] = useState("");
  const [supportTopic, setSupportTopic] = useState("order");
  const [supportOrderId, setSupportOrderId] = useState("");
  const [supportSaved, setSupportSaved] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("twiggy_read_notifs") || "[]");
      if (Array.isArray(saved)) setReadIds(saved);
    } catch {
      // ignore invalid storage
    }
    apiFetch<{ orders: any[] }>("/api/orders").then((d) => setOrders(d.orders || [])).catch(() => {});
    apiFetch<UserProfile>("/api/auth/profile").then(setProfile).catch(() => {});
  }, []);

  const persistRead = (ids: string[]) => {
    setReadIds(ids);
    try {
      localStorage.setItem("twiggy_read_notifs", JSON.stringify(ids));
    } catch {
      // ignore quota errors
    }
  };

  // Derive real notifications directly from user's orders and profile
  const notifications = useMemo<NotificationItem[]>(() => {
    const out: NotificationItem[] = [];
    for (const o of orders) {
      if (o.status === "CANCELLED") {
        out.push({
          id: `cancel-${o.order_id}`,
          category: "cancellation",
          badge: "Cancellation",
          title: `Order ${o.order_id} was cancelled`,
          body: `Your order from ${o.restaurant_name} (₹${o.total_amount}) is marked CANCELLED.`,
          orderId: o.order_id,
          time: "Order event",
          href: "/orders",
          cta: "View Order",
        });
      } else {
        out.push({
          id: `status-${o.order_id}-${o.status}`,
          category: o.status === "PLACED" ? "confirmation" : "order",
          badge: o.status === "PLACED" ? "Confirmation" : "Order Update",
          title: `Order ${o.order_id}: ${o.status.replace(/_/g, " ")}`,
          body: `${o.restaurant_name} — ₹${o.total_amount} • ETA ${o.eta_minutes} mins`,
          orderId: o.order_id,
          time: "Live status",
          href: "/orders",
          cta: "Track Order",
        });
      }
    }
    if (profile) {
      out.push({
        id: `profile-${profile.id}-${profile.diet}`,
        category: "account",
        badge: "Account & Safety",
        title: "Dietary & allergen guardrails active",
        body: `Diet: ${profile.diet.toUpperCase()} • Exclusions: ${
          profile.allergens.length ? profile.allergens.join(", ") : "none"
        } • Default budget: ₹${profile.default_budget}.`,
        time: "Profile",
        href: "/profile",
        cta: "Review Profile",
      });
    }
    return out;
  }, [orders, profile]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;
  const visibleNotifs = notifications.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !readIds.includes(n.id);
    return n.category === filter;
  });

  const filteredFaqs = FAQS.filter(
    (f) => !faqQuery.trim() || `${f.q} ${f.a}`.toLowerCase().includes(faqQuery.trim().toLowerCase())
  );

  const toggleRead = (id: string) => {
    persistRead(readIds.includes(id) ? readIds.filter((x) => x !== id) : [...readIds, id]);
  };

  const markAllRead = () => {
    persistRead(notifications.map((n) => n.id));
  };

  const submitSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMsg.trim()) return;
    setSupportSaved(true);
    setSupportMsg("");
    setSupportOrderId("");
  };

  return (
    <DashboardShell
      title="Notifications & Help Center"
      subtitle="Live order alerts, safety guides, and frequently asked questions"
    >
      <div className="max-w-[1220px] mx-auto space-y-8 pb-16">
        {/* Section Jump Pills */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-2xl text-primary-text">Notifications & Help Center</h2>
            <p className="text-sm text-text-muted">
              Real-time alerts derived from your orders and dietary profile.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="#notification-center"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface border border-border text-xs font-semibold hover:border-primary"
            >
              <Bell className="w-3.5 h-3.5 text-primary" /> Notifications
              {unreadCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-on-accent inline-flex items-center justify-center text-[11px] font-bold">
                  {unreadCount}
                </span>
              )}
            </a>
            <a
              href="#help-center"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface border border-border text-xs font-semibold hover:border-primary"
            >
              <HelpCircle className="w-3.5 h-3.5 text-secondary" /> FAQs
            </a>
          </div>
        </div>

        {/* NOTIFICATION CENTER */}
        <section
          id="notification-center"
          className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-lg text-primary-text">Notification Center</h3>
                  <span className="px-2 py-0.5 rounded-full bg-accent-container text-on-accent-container text-[11px] font-semibold tabular-nums">
                    {unreadCount} unread
                  </span>
                </div>
                <p className="text-xs text-text-muted">Order confirmations, status milestones, and safety settings.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold disabled:opacity-40"
            >
              <CheckCheck className="w-4 h-4 text-primary" /> Mark all as read
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter notifications">
            {[
              { id: "all", label: "All" },
              { id: "unread", label: "Unread" },
              { id: "order", label: "Order Updates" },
              { id: "confirmation", label: "Confirmations" },
              { id: "cancellation", label: "Cancellations" },
              { id: "account", label: "Account & Safety" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                  filter === tab.id
                    ? "bg-primary text-on-primary"
                    : "bg-background border border-border text-text-muted hover:text-primary-text"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {visibleNotifs.length === 0 ? (
            <div className="py-10 text-center rounded-xl border border-dashed border-border-strong bg-background space-y-2">
              <BellOff className="w-7 h-7 text-text-muted mx-auto" />
              <p className="text-sm font-semibold text-primary-text">No notifications match this filter</p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Show all notifications
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleNotifs.map((n) => {
                const isRead = readIds.includes(n.id);
                const Icon =
                  n.category === "cancellation"
                    ? XCircle
                    : n.category === "confirmation"
                    ? CheckCircle2
                    : n.category === "account"
                    ? ShieldCheck
                    : Truck;
                const badgeTint =
                  n.category === "cancellation"
                    ? "bg-error-container text-on-error-container"
                    : n.category === "confirmation"
                    ? "bg-success-container text-on-success-container"
                    : n.category === "account"
                    ? "bg-secondary-container text-on-secondary-container"
                    : "bg-accent-container text-on-accent-container";
                return (
                  <article
                    key={n.id}
                    className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isRead ? "bg-surface border-border" : "bg-surface-subtle/60 border-primary/30"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${badgeTint}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {!isRead && <span className="w-2 h-2 rounded-full bg-accent" aria-label="Unread" />}
                          <span className={`px-2 py-0.5 rounded-full font-semibold ${badgeTint}`}>{n.badge}</span>
                          {n.orderId && <span className="font-mono text-text-muted">{n.orderId}</span>}
                          <span className="text-text-muted">{n.time}</span>
                        </div>
                        <h4 className="font-semibold text-sm text-primary-text">{n.title}</h4>
                        <p className="text-xs text-text-muted">{n.body}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Link
                        href={n.href}
                        className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover"
                      >
                        {n.cta}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleRead(n.id)}
                        className="px-2.5 py-1.5 rounded-full border border-border bg-surface text-xs font-semibold text-text-muted hover:text-primary-text"
                      >
                        {isRead ? "Mark unread" : "Mark read"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* HELP CENTER */}
        <section id="help-center" className="space-y-6">
          <div className="bg-surface border border-border rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-xl text-primary-text">How can we help you today?</h3>
              <p className="text-xs text-text-muted">Search guides on ordering, confirmations, cancellations, and allergen safety.</p>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-3" />
              <input
                type="search"
                aria-label="Search FAQs"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search (e.g. allergen, cancel, budget)..."
                className="w-full h-10 pl-10 pr-4 rounded-full bg-background border border-border text-xs focus:bg-surface focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-2">
              <span className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center">
                <Utensils className="w-5 h-5" />
              </span>
              <h4 className="font-display font-bold text-base">Ordering Help</h4>
              <p className="text-xs text-text-muted">Browse menus, chat with Genie, or track active deliveries via live SSE updates.</p>
              <Link href="/genie" className="mt-auto pt-2 text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                Try AI Genie <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-2">
              <span className="w-10 h-10 rounded-xl bg-accent-container text-on-accent-container flex items-center justify-center">
                <Receipt className="w-5 h-5" />
              </span>
              <h4 className="font-display font-bold text-base">Order Preview & Checkout</h4>
              <p className="text-xs text-text-muted">Every order requires an explicit server-issued confirmation ID before placement.</p>
              <Link href="/cart" className="mt-auto pt-2 text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                Review My Cart <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="bg-surface border border-warning/60 rounded-2xl p-5 flex flex-col gap-2">
              <span className="w-10 h-10 rounded-xl bg-warning-container text-on-warning-container flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <h4 className="font-display font-bold text-base">Dietary & Allergen Safety</h4>
              <p className="text-xs text-text-muted">Dataset-declared exclusions are enforced in backend code; cross-contamination cannot be ruled out.</p>
              <Link href="/profile" className="mt-auto pt-2 text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                Manage Profile <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <h3 className="font-display font-bold text-lg text-primary-text">Frequently Asked Questions</h3>
              <div className="space-y-2">
                {filteredFaqs.map((f, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={f.q} className="border border-border rounded-xl overflow-hidden">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="w-full flex items-center justify-between gap-3 p-4 text-left bg-surface hover:bg-surface-hover text-sm font-semibold text-primary-text"
                      >
                        <span>{f.q}</span>
                        <ChevronDown className={`w-4 h-4 text-text-muted shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-4 pt-1 border-t border-border bg-background/60 text-xs text-text-muted leading-relaxed">
                          {f.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-start gap-2.5 pb-3 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-primary-text">Contact Support</h3>
                  <p className="text-xs text-text-muted">Demo intake form (no live email/ticketing backend connected yet).</p>
                </div>
              </div>
              <form onSubmit={submitSupport} className="space-y-3">
                <div>
                  <label htmlFor="support-topic" className="text-xs font-semibold text-primary-text block mb-1">
                    Topic
                  </label>
                  <select
                    id="support-topic"
                    value={supportTopic}
                    onChange={(e) => setSupportTopic(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs"
                  >
                    <option value="order">Active order issue</option>
                    <option value="cancellation">Cancellation question</option>
                    <option value="allergen">Dietary & allergen safety concern</option>
                    <option value="account">Account preferences</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="support-order" className="text-xs font-semibold text-primary-text block mb-1">
                    Order ID (optional)
                  </label>
                  <input
                    id="support-order"
                    type="text"
                    value={supportOrderId}
                    onChange={(e) => setSupportOrderId(e.target.value)}
                    placeholder="e.g. ORD-..."
                    className="w-full h-10 px-3 rounded-xl bg-background border border-border text-xs font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="support-msg" className="text-xs font-semibold text-primary-text block mb-1">
                    Message
                  </label>
                  <textarea
                    id="support-msg"
                    required
                    rows={3}
                    value={supportMsg}
                    onChange={(e) => setSupportMsg(e.target.value)}
                    placeholder="Describe your question..."
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs resize-none"
                  />
                </div>
                {supportSaved && (
                  <div role="status" className="p-3 rounded-xl bg-warning-container text-on-warning-container text-xs">
                    Message captured locally in this browser session. Live support email/ticketing is not yet configured on this server.
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full h-10 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Submit Request
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
