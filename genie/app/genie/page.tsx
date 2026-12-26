"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Send,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Shield,
  Plus,
  MessageSquare,
  Clock,
  ShoppingCart,
  MapPin,
  LocateFixed,
  Star,
} from "lucide-react";
import { DashboardShell, UserProfile } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getRestaurantImageUrl } from "@/lib/media";
import { AnimatedNumber, EASE_OUT, SPRING_SNAPPY, TypingDots } from "@/components/MotionPrimitives";

interface Message {
  role: "user" | "assistant";
  content: string;
  tool_calls?: any[];
  model?: string;
  fallback_reason?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-background border border-border font-mono text-[11px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SafeMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = (keyBase: string) => {
    if (bullets.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyBase}`} className="list-disc pl-5 space-y-0.5 my-1">
        {bullets.map((b, i) => (
          <li key={i}>{renderInline(b)}</li>
        ))}
      </ul>
    );
    bullets = [];
  };

  lines.forEach((raw, idx) => {
    const trimmed = raw.trim();
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
      bullets.push(trimmed.slice(2));
      return;
    }
    flushBullets(String(idx));
    if (!trimmed) {
      blocks.push(<div key={`sp-${idx}`} className="h-1.5" />);
      return;
    }
    blocks.push(<p key={`p-${idx}`}>{renderInline(raw)}</p>);
  });
  flushBullets("end");
  return <div className="space-y-0.5">{blocks}</div>;
}

const WELCOME_MSG: Message = {
  role: "assistant",
  content:
    "Hey there! ✨ I'm Genie, your lively Twiggy food concierge. Tell me what you're craving, your budget, or just tap a quick prompt — I'll find safe, tasty dishes and ask before placing anything!",
};

function needsYesNo(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("?") ||
    lower.includes("confirm") ||
    lower.includes("proceed") ||
    lower.includes("would you like") ||
    lower.includes("shall i") ||
    lower.includes("reply yes") ||
    lower.includes("say yes")
  );
}

const SUGGESTED_PROMPTS = [
  "Find vegetarian restaurants.",
  "Show spicy dishes under ₹300.",
  "Find Jain-friendly food.",
  "Recommend food without peanuts.",
  "Show restaurants near me.",
];

const RECENT_CONVERSATIONS = [
  { key: "active", label: "Spicy Veg Under ₹300", prompt: "Show spicy vegetarian dishes under ₹300 without peanuts." },
  { key: "jain", label: "Jain Dinner Options", prompt: "Find Jain-friendly food for dinner." },
  { key: "breakfast", label: "South Indian Breakfast", prompt: "Show South Indian breakfast restaurants open now." },
];

export default function GenieChatPage() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<any>(null);
  const [previewRequested, setPreviewRequested] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeConv, setActiveConv] = useState("active");
  const [locStatus, setLocStatus] = useState<"idle" | "detecting" | "denied" | "error">("idle");
  const [locLabel, setLocLabel] = useState<string>("");
  const endRef = useRef<HTMLDivElement>(null);

  const detectLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setLocStatus("error");
      return;
    }
    setLocStatus("detecting");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLocStatus("idle");
        setLocLabel(`GPS (${lat.toFixed(2)}, ${lng.toFixed(2)})`);
        try {
          const data = await apiFetch<any>(
            `/api/restaurants/nearby?lat=${lat}&lng=${lng}&radius_km=3&limit=8`
          );
          const rests = data.restaurants || [];
          const effR = data.effective_radius_km ?? 3;
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: rests.length
                ? `I found **${rests.length} open restaurants** near your GPS coordinates (radius: **${effR} km**, source: \`DATASET_SNAPSHOT\` — nothing added to cart).`
                : `No open dataset restaurants found within **${effR} km** of your GPS coordinates. Our current dataset covers Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune.`,
              tool_calls: [{ tool: "search_nearby_restaurants", args: { lat, lng, radius_km: 3 }, result: data, error: null }],
            },
          ]);
        } catch (err: any) {
          setMessages((prev) => [...prev, { role: "assistant", content: `Location search error: ${err.message}` }]);
        }
      },
      (err) => {
        setLocStatus(err.code === 1 ? "denied" : "error");
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    apiFetch("/api/cart").then(setCart).catch(() => {});
    apiFetch<UserProfile>("/api/auth/profile").then(setProfile).catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    const next: Message[] = [...messages, { role: "user", content: msg }];
    setMessages(next);
    if (!text) setInput("");
    setLoading(true);
    try {
      const data = await apiFetch<any>("/api/genie/chat", {
        method: "POST",
        body: JSON.stringify({ messages: next.map((m) => ({ role: m.role, content: m.content })) }),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          tool_calls: data.tool_calls,
          model: data.model,
          fallback_reason: data.fallback_reason,
        },
      ]);
      if (data.cart) setCart(data.cart);
      if (data.tool_calls?.some((tc: any) => tc.tool === "preview_order" && !tc.error)) {
        setPreviewRequested(true);
      }
      if (data.tool_calls?.some((tc: any) => tc.tool === "place_order" && !tc.error)) {
        setPreviewRequested(false);
      }
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MSG]);
    setActiveConv("active");
    setPreviewRequested(false);
  };

  const hasItems = cart?.items?.length > 0;
  const cartCount = hasItems ? cart.items.reduce((acc: number, i: any) => acc + i.quantity, 0) : 0;
  const showOrderPreview = hasItems && previewRequested;
  const filterLabel =
    profile?.allergens && profile.allergens.length > 0
      ? `${profile.allergens.join(", ")}-free filter active`
      : profile?.diet
      ? `${profile.diet.toUpperCase()} filter active`
      : "Safety filter active";

  return (
    <DashboardShell title="Genie AI Assistant" subtitle="Online · AI Food Concierge">
      <div className="flex flex-col -mt-2 max-w-[1260px] mx-auto">
        {/* GENIE SESSION & CONVERSATION BAR */}
        <div className="bg-surface border border-border rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm mb-6">
          <div className="flex items-center gap-1.5 flex-wrap" role="navigation" aria-label="Recent Genie conversations">
            <span className="text-xs font-semibold text-text-muted mr-1 whitespace-nowrap">Recent:</span>
            {RECENT_CONVERSATIONS.map((c) => {
              const active = activeConv === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    setActiveConv(c.key);
                    sendMessage(c.prompt);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                    active
                      ? "bg-primary-container text-on-primary-container"
                      : "bg-background border border-border text-text-muted hover:text-primary-text hover:border-border-strong"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={detectLocation}
              disabled={locStatus === "detecting"}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background border border-border hover:border-primary text-primary-text text-xs font-semibold whitespace-nowrap transition"
              title="Use browser GPS to find nearby restaurants"
            >
              {locStatus === "detecting" ? (
                <LocateFixed className="w-3.5 h-3.5 text-primary animate-pulse" />
              ) : (
                <MapPin className="w-3.5 h-3.5 text-primary" />
              )}
              {locStatus === "detecting"
                ? "Detecting location..."
                : locStatus === "denied"
                ? "Location denied"
                : locStatus === "error"
                ? "Location unavailable"
                : locLabel || "Use my location"}
            </button>
            {hasItems && !showOrderPreview && (
              <Link
                href="/cart"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-container text-on-accent-container text-xs font-semibold whitespace-nowrap hover:opacity-90 transition"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                {cartCount} in cart
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-subtle border border-border text-on-primary-container text-xs font-semibold whitespace-nowrap">
              <Shield className="w-3.5 h-3.5 text-primary" />
              {filterLabel}
            </span>
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary text-on-primary hover:bg-primary-hover text-xs font-semibold whitespace-nowrap transition shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              New conversation
            </button>
          </div>
        </div>

        {/* MAIN CENTERED CHAT AREA */}
        <div className="flex flex-col justify-between max-w-[940px] w-full mx-auto gap-6 pb-4">
          <div className="flex flex-col gap-6">
            <AnimatePresence initial={false}>
              {messages.map((m, idx) =>
                m.role === "user" ? (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="flex flex-col items-end gap-1"
                  >
                    <div className="max-w-xl bg-primary text-on-primary px-5 py-3 rounded-2xl rounded-br-sm shadow-sm text-sm leading-relaxed whitespace-pre-wrap">
                      {m.content}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                    className="flex items-start gap-3.5"
                  >
                    <div className="w-9 h-9 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center shrink-0 mt-1 shadow-sm">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="flex-1 flex flex-col gap-3 min-w-0 max-w-2xl">
                      {/* Tool Activity Trace */}
                      {m.tool_calls && m.tool_calls.length > 0 && (
                        <div className="bg-surface border border-border rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-sm">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-primary-text">Genie Actions</span>
                            <span className="font-semibold text-on-success-container">
                              {m.tool_calls.length} step{m.tool_calls.length === 1 ? "" : "s"} completed
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {m.tool_calls.map((tc, tIdx) => (
                              <details
                                key={tIdx}
                                className={`rounded-lg px-2.5 py-1.5 text-xs ${
                                  tc.error
                                    ? "bg-error-container text-on-error-container"
                                    : "bg-success-container text-on-success-container"
                                }`}
                              >
                                <summary className="cursor-pointer flex items-center gap-1.5 font-semibold truncate">
                                  {tc.error ? (
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span className="truncate">{tc.tool}</span>
                                </summary>
                                <pre className="mt-1.5 p-2 rounded bg-surface text-[10px] text-text-muted overflow-x-auto font-mono border border-border">
                                  {JSON.stringify({ args: tc.args, error: tc.error }, null, 2)}
                                </pre>
                              </details>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* AI Response Bubble */}
                      <div className="bg-surface border border-border rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm text-sm text-primary-text leading-relaxed">
                        <SafeMarkdown content={m.content} />
                        {m.model && (
                          <div className="mt-2 pt-1.5 border-t border-border/60 text-[10px] font-mono text-text-muted">
                            {m.fallback_reason
                              ? m.fallback_reason
                              : m.model === "fallback-deterministic"
                              ? "Mode: deterministic fallback (live LLM unavailable)"
                              : `Model: ${m.model}`}
                          </div>
                        )}
                      </div>

                      {/* CHAT-03: Structured Nearby Restaurant Cards */}
                      {(() => {
                        const nearbyCall = (m.tool_calls || []).find(
                          (tc: any) => tc.tool === "search_nearby_restaurants" && tc.result?.restaurants?.length > 0
                        );
                        if (!nearbyCall) return null;
                        const cards = nearbyCall.result.restaurants.slice(0, 6);
                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                            {cards.map((r: any) => (
                              <Link
                                key={r.id}
                                href={`/restaurants/${r.id}`}
                                className="group bg-surface border border-border hover:border-primary rounded-2xl overflow-hidden shadow-sm transition flex flex-col justify-between"
                              >
                                <div className="relative h-28 bg-surface-subtle overflow-hidden">
                                  <FoodImage
                                    src={getRestaurantImageUrl(r.cuisine, r.id)}
                                    alt={`${r.name} — ${r.cuisine}`}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-[10px] font-bold bg-white/95 text-primary px-2 py-0.5 rounded-full shadow-sm">
                                    <Star className="w-3 h-3 fill-primary text-primary" /> {r.rating}
                                  </span>
                                  <span className="absolute top-2 right-2 text-[10px] font-semibold bg-success-container text-on-success-container px-2 py-0.5 rounded-full shadow-sm">
                                    Open
                                  </span>
                                </div>
                                <div className="p-3 space-y-1">
                                  <p className="font-semibold text-xs text-primary-text group-hover:text-primary truncate">
                                    {r.name}
                                  </p>
                                  <p className="text-[11px] text-text-muted truncate">
                                    {r.cuisine} • {r.distance_km} km • {r.travel_minutes}m ETA
                                  </p>
                                  <p className="text-[11px] font-semibold text-primary-text tabular-nums">
                                    From ₹{r.min_dish_price}
                                  </p>
                                </div>
                              </Link>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Suggested Prompts under the welcome message */}
                      {idx === 0 && (
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested prompts">
                          {SUGGESTED_PROMPTS.map((q, qIdx) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => sendMessage(q)}
                              className={`px-3.5 py-1.5 rounded-full border text-xs transition ${
                                qIdx === 1
                                  ? "bg-primary-container border-primary text-on-primary-container font-semibold"
                                  : "bg-surface border-border hover:border-primary hover:bg-primary-container text-primary-text"
                              }`}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Responsive Yes / No quick-reply pills on the latest Genie question */}
                      {idx === messages.length - 1 && idx > 0 && needsYesNo(m.content) && !loading && (
                        <div className="flex flex-wrap items-center gap-2 pt-0.5" role="group" aria-label="Quick responses">
                          <motion.button
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.95 }}
                            type="button"
                            onClick={() => sendMessage("Yes")}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-success-container text-on-success-container border border-success/40 hover:bg-success hover:text-white text-xs font-semibold transition shadow-sm"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Yes, go ahead
                          </motion.button>
                          <motion.button
                            whileHover={{ scale: 1.04 }}
                            whileTap={{ scale: 0.95 }}
                            type="button"
                            onClick={() => sendMessage("No, show me other options")}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface text-primary-text border border-border-strong hover:bg-error-container hover:text-on-error-container hover:border-error/40 text-xs font-semibold transition"
                          >
                            No, change it
                          </motion.button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )
              )}
            </AnimatePresence>

            {/* INLINE ORDER PREVIEW CARD — ONLY shown after explicit preview_order tool call */}
            {showOrderPreview && (
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center shrink-0 mt-1 shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <section
                  aria-label="Order preview awaiting confirmation"
                  className="flex-1 max-w-2xl bg-surface border-2 border-dashed border-warning rounded-2xl overflow-hidden shadow-sm"
                >
                  <div className="bg-warning-container text-on-warning-container px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      Order Preview — Not Placed Yet
                    </span>
                    <span>Awaiting confirmation</span>
                  </div>
                  <div className="p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                      <div>
                        <p className="text-[11px] font-semibold text-text-muted">Restaurant</p>
                        <h3 className="font-display font-bold text-base text-primary-text">
                          {cart.restaurant_name}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold">
                        {cart.eta_minutes}m ETA
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 text-sm">
                      {cart.items.map((item: any) => (
                        <div key={item.dish_id} className="flex items-center justify-between gap-3">
                          <span className="text-primary-text truncate">
                            {item.quantity}× {item.name}
                            {cart.restaurant_count > 1 && item.restaurant_name ? (
                              <span className="text-xs text-text-muted"> · {item.restaurant_name}</span>
                            ) : null}
                          </span>
                          <span className="font-mono text-xs font-semibold text-primary-text tabular-nums shrink-0">
                            ₹{item.subtotal}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-semibold text-text-muted">Total price</p>
                        <p className="font-display font-bold text-xl text-primary-text tabular-nums">
                          <AnimatedNumber value={cart.total_amount} prefix="₹" />
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link
                          href="/cart"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-strong text-xs font-semibold text-primary-text hover:bg-surface-hover transition"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          Edit cart
                        </Link>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => sendMessage(`Yes, confirm and place my order for ₹${cart.total_amount}`)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 text-xs font-semibold transition shadow-sm"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Confirm &amp; place order
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* Loading / Standing by indicator */}
            <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface border border-border self-start text-xs text-text-muted">
              {loading ? (
                <>
                  <TypingDots />
                  <span>Genie is checking safe menus…</span>
                </>
              ) : (
                <>
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary opacity-70" />
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary opacity-40" />
                  </span>
                  <span>Genie is standing by for changes…</span>
                </>
              )}
            </div>

            <div ref={endRef} />
          </div>

          {/* STICKY MESSAGE COMPOSER */}
          <div className="sticky bottom-4 z-10 bg-surface border border-border rounded-2xl p-2 shadow-lg">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
              role="form"
              aria-label="Send message to Genie"
            >
              <input
                type="text"
                aria-label="Message Genie"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Genie to swap a dish, check allergens, or confirm your order..."
                className="flex-1 h-11 px-4 bg-transparent border-0 text-sm text-primary-text placeholder:text-text-muted focus:ring-0 focus:outline-none"
              />
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex items-center gap-1.5 px-5 h-10 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-40 text-sm font-semibold transition shrink-0"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </motion.button>
            </form>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
