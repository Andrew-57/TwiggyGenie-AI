"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Send,
  CheckCircle2,
  ShoppingBag,
  AlertTriangle,
  Sparkles,
  ShieldCheck,
  Clock,
  RotateCcw,
  Flame,
  Leaf,
  Wand2,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { DashboardShell, UserProfile } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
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
        <code key={idx} className="px-1 py-0.5 rounded bg-surface border border-border font-mono text-[11px]">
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
    "Hello! I'm Genie, your personal Twiggy food concierge. Ask me for dishes in your budget, swap items, check allergens, or preview your order before placing.",
};

export default function GenieChatPage() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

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
    } catch (err: any) {
      setMessages((prev) => [...prev, { role: "assistant", content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MSG]);
  };

  const isFreshChat = messages.length === 1 && messages[0].role === "assistant";
  const hasItems = cart?.items?.length > 0;

  return (
    <DashboardShell title="Genie AI Assistant" subtitle="Natural-language food ordering powered by LangGraph & MCP">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1280px] mx-auto h-[calc(100vh-9.5rem)] min-h-[560px]">
        {/* Chat Column */}
        <section className="lg:col-span-8 bg-surface border border-border rounded-2xl flex flex-col overflow-hidden shadow-sm">
          {/* Elevated Concierge Status Strip */}
          <div className="px-5 py-3 border-b border-border bg-gradient-to-r from-surface-subtle via-surface to-surface flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-secondary text-on-primary flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="font-display font-bold text-sm text-primary-text mr-1">Genie</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" aria-hidden="true" />
                Live
              </span>
              {profile && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  {profile.diet.toUpperCase()}
                  {profile.allergens.length > 0 ? ` • No ${profile.allergens.join(", ")}` : ""}
                </span>
              )}
              {profile?.budget ? (
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-semibold tabular-nums">
                  <Wallet className="w-3 h-3" />
                  ₹{profile.budget}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-surface-subtle hover:border-primary/30 text-xs font-semibold text-primary-text transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> New chat
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-gradient-to-b from-background/40 to-surface">
            {isFreshChat ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-4 space-y-6"
              >
                <div className="space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-primary to-secondary text-on-primary flex items-center justify-center shadow-lg shadow-primary/20">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl text-primary-text tracking-tight">
                    What are you craving today?
                  </h2>
                  <p className="text-sm text-text-muted max-w-md mx-auto">
                    I&apos;ll search safe menus matched to your diet &amp; allergens, build your live cart, and always ask before placing an order.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                  {[
                    {
                      icon: Flame,
                      iconClass: "bg-accent-container text-on-accent-container",
                      title: "Spicy under ₹300",
                      prompt: "Order something spicy under ₹300 in 30 mins",
                    },
                    {
                      icon: Leaf,
                      iconClass: "bg-success-container text-on-success-container",
                      title: "Jain-friendly picks",
                      prompt: "Find Jain-friendly food",
                    },
                    {
                      icon: Wand2,
                      iconClass: "bg-primary-container text-on-primary-container",
                      title: "Surprise me safely",
                      prompt: "Something nice",
                    },
                    {
                      icon: ShieldCheck,
                      iconClass: "bg-secondary-container text-on-secondary-container",
                      title: "Preview & confirm",
                      prompt: "Yes, confirm and place order",
                    },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.title}
                        type="button"
                        onClick={() => sendMessage(card.prompt)}
                        className="group p-3.5 rounded-2xl bg-surface border border-border hover:border-primary/50 hover:shadow-md hover:shadow-primary/5 transition-all flex items-start gap-3 text-left"
                      >
                        <span className={`w-9 h-9 rounded-xl ${card.iconClass} flex items-center justify-center shrink-0`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-xs font-bold text-primary-text group-hover:text-primary transition-colors">
                              {card.title}
                            </p>
                            <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                          </div>
                          <p className="text-[11px] text-text-muted truncate mt-0.5">{card.prompt}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <AnimatePresence initial={false}>
                {messages.map((m, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                    className={`flex items-start gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    {m.role === "assistant" && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-secondary text-on-primary inline-flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    )}

                    <div className={`flex flex-col gap-2 max-w-[85%] sm:max-w-xl ${m.role === "user" ? "items-end" : "items-start"}`}>
                      {m.tool_calls && m.tool_calls.length > 0 && (
                        <div className="w-full bg-surface-subtle/60 border border-border rounded-xl p-3 space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-primary-text flex items-center gap-1.5">
                              <Wand2 className="w-3 h-3 text-primary" /> Genie Actions
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-semibold">
                              {m.tool_calls.length} step{m.tool_calls.length === 1 ? "" : "s"}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {m.tool_calls.map((tc, tIdx) => (
                              <details
                                key={tIdx}
                                className={`text-[11px] rounded-lg px-2.5 py-1 border ${
                                  tc.error
                                    ? "bg-error-container border-error/30 text-on-error-container"
                                    : "bg-surface border-border text-primary-text"
                                }`}
                              >
                                <summary className="cursor-pointer flex items-center gap-1.5 font-mono font-semibold">
                                  {tc.error ? (
                                    <AlertTriangle className="w-3 h-3 shrink-0" />
                                  ) : (
                                    <CheckCircle2 className="w-3 h-3 text-success shrink-0" />
                                  )}
                                  <span>{tc.tool}</span>
                                </summary>
                                <pre className="mt-1.5 p-2 rounded bg-background text-[10px] text-text-muted overflow-x-auto max-w-md font-mono border border-border">
                                  {JSON.stringify({ args: tc.args, error: tc.error }, null, 2)}
                                </pre>
                              </details>
                            ))}
                          </div>
                        </div>
                      )}

                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          m.role === "user"
                            ? "bg-gradient-to-br from-primary to-primary-hover text-on-primary rounded-br-sm whitespace-pre-wrap shadow-sm"
                            : "bg-surface border border-border rounded-tl-sm text-primary-text shadow-sm"
                        }`}
                      >
                        {m.role === "assistant" ? <SafeMarkdown content={m.content} /> : m.content}
                        {m.role === "assistant" && m.model && (
                          <div className="mt-2 pt-1.5 border-t border-border/60 text-[10px] font-mono text-text-muted">
                            {m.fallback_reason
                              ? m.fallback_reason
                              : m.model === "fallback-deterministic"
                              ? "Mode: deterministic fallback (live LLM unavailable)"
                              : `Model: ${m.model}`}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}

            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-secondary text-on-primary inline-flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="bg-surface border border-border rounded-2xl px-4 py-3 flex items-center gap-2.5 shadow-sm">
                    <TypingDots />
                    <span className="text-xs text-text-muted font-medium">Checking safe menus...</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={endRef} />
          </div>

          {/* Suggested Prompt Pills (shown once chat has started) */}
          {!isFreshChat && (
            <div className="px-4 pt-2 pb-1 flex gap-2 overflow-x-auto bg-surface border-t border-border/50">
              {[
                "Order something spicy under ₹300 in 30 mins",
                "Find Jain-friendly food",
                "Something nice",
                "Yes, confirm and place order",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="text-xs whitespace-nowrap px-3.5 py-1.5 rounded-full bg-background border border-border hover:border-primary hover:bg-primary-container text-primary-text transition shrink-0"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3.5 border-t border-border bg-surface"
          >
            <div className="flex items-center gap-2 p-1.5 pl-4 rounded-2xl bg-background border border-border focus-within:bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary-container transition">
              <input
                type="text"
                aria-label="Message Genie"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Genie to find dishes, swap items, or confirm your order..."
                className="flex-1 bg-transparent py-2 text-sm text-primary-text placeholder:text-text-muted focus:outline-none"
              />
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                type="submit"
                disabled={loading || !input.trim()}
                className="btn-shine px-4 py-2 bg-primary hover:bg-primary-hover disabled:opacity-40 text-on-primary rounded-xl text-sm font-semibold flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </motion.button>
            </div>
          </form>
        </section>

        {/* Right Live Cart / Order Preview Rail */}
        <aside className="lg:col-span-4 bg-surface border border-border rounded-2xl p-5 flex flex-col justify-between shadow-sm overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <span className="w-7 h-7 rounded-lg bg-primary-container text-primary flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                Live Cart
              </div>
              {hasItems && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-accent text-on-accent tabular-nums">
                  {cart.items.reduce((acc: number, i: any) => acc + i.quantity, 0)} item
                  {cart.items.reduce((acc: number, i: any) => acc + i.quantity, 0) === 1 ? "" : "s"}
                </span>
              )}
            </div>

            {!hasItems ? (
              <div className="text-xs text-text-muted bg-background border border-dashed border-border-strong rounded-2xl p-8 text-center space-y-2.5">
                <div className="w-11 h-11 mx-auto rounded-full bg-surface-subtle text-primary flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <p className="font-semibold text-sm text-primary-text">Your cart is empty</p>
                <p className="leading-relaxed">Ask Genie for safe meal suggestions to build your live order preview here.</p>
              </div>
            ) : (
              <div className="rounded-2xl border border-warning/60 overflow-hidden shadow-sm">
                <div className="bg-warning-container text-on-warning-container px-3.5 py-2 flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Order Preview — Not Placed
                  </span>
                </div>
                <div className="p-4 space-y-3 bg-surface">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-border">
                    <div className="w-9 h-9 rounded-lg overflow-hidden border border-border shrink-0 bg-surface-subtle">
                      <FoodImage
                        src={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                        alt={cart.restaurant_name || "Restaurant"}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-primary truncate">{cart.restaurant_name}</div>
                      <div className="text-[11px] text-text-muted">{cart.eta_minutes}m ETA</div>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {cart.items.map((item: any) => (
                      <div key={item.dish_id} className="flex justify-between items-center gap-2 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden border border-border shrink-0 bg-surface-subtle">
                            <FoodImage
                              src={getDishImageUrl(item.name, item.image_url)}
                              fallbackSrc={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                              alt={item.name}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-primary-text">
                              {item.quantity}× {item.name}
                            </p>
                            {cart.restaurant_count > 1 && item.restaurant_name && (
                              <p className="text-[10px] text-text-muted truncate">{item.restaurant_name}</p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono font-semibold tabular-nums shrink-0">₹{item.subtotal}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2.5 border-t border-border text-sm font-bold">
                    <span>Total</span>
                    <span className="font-display text-primary tabular-nums">
                      <AnimatedNumber value={cart.total_amount} prefix="₹" />
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-4">
            {hasItems && (
              <button
                type="button"
                disabled={loading}
                onClick={() => sendMessage(`Yes, confirm and place my order for ₹${cart.total_amount}`)}
                className="w-full py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary font-semibold rounded-xl text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm & Place Order (₹{cart.total_amount})
              </button>
            )}
            <Link
              href="/cart"
              className="block w-full py-2.5 bg-accent hover:bg-accent-hover text-on-accent font-semibold rounded-xl text-xs text-center shadow-sm transition"
            >
              {hasItems ? "Edit Cart & Checkout" : "Go to Cart"}
            </Link>
          </div>
        </aside>
      </div>
    </DashboardShell>
  );
}
