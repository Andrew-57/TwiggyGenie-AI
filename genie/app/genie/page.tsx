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

  const hasItems = cart?.items?.length > 0;

  return (
    <DashboardShell title="Genie AI Assistant" subtitle="Natural-language food ordering powered by LangGraph & MCP">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1260px] mx-auto h-[calc(100vh-9.5rem)] min-h-[540px]">
        {/* Chat Column */}
        <section className="lg:col-span-8 bg-surface border border-border rounded-2xl flex flex-col overflow-hidden shadow-sm">
          {/* Status Strip */}
          <div className="px-4 py-2.5 border-b border-border bg-background/70 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-semibold">
                <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
                Online
              </span>
              {profile && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-subtle text-on-primary-container font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  {profile.diet.toUpperCase()}
                  {profile.allergens.length > 0 ? ` • No ${profile.allergens.join(", ")}` : ""}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={resetChat}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold text-primary-text transition"
            >
              <RotateCcw className="w-3 h-3" /> New chat
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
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
                    <div className="w-8 h-8 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center shrink-0 mt-1 shadow-sm">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}

                  <div className={`flex flex-col gap-2 max-w-[85%] sm:max-w-xl ${m.role === "user" ? "items-end" : "items-start"}`}>
                    {m.tool_calls && m.tool_calls.length > 0 && (
                      <div className="w-full bg-background border border-border rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-primary-text">Genie Actions</span>
                          <span className="text-on-success-container font-semibold">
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
                                  : "bg-success-container border-success/20 text-on-success-container"
                              }`}
                            >
                              <summary className="cursor-pointer flex items-center gap-1.5 font-mono font-semibold">
                                {tc.error ? (
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                ) : (
                                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                                )}
                                <span>{tc.tool}</span>
                              </summary>
                              <pre className="mt-1.5 p-2 rounded bg-surface text-[10px] text-text-muted overflow-x-auto max-w-md font-mono border border-border">
                                {JSON.stringify({ args: tc.args, error: tc.error }, null, 2)}
                              </pre>
                            </details>
                          ))}
                        </div>
                      </div>
                    )}

                    <div
                      className={`rounded-2xl px-4 py-3 text-sm ${
                        m.role === "user"
                          ? "bg-primary text-on-primary rounded-br-sm whitespace-pre-wrap shadow-sm"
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

            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-full bg-secondary text-on-secondary inline-flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="bg-background border border-border rounded-2xl px-4 py-3 flex items-center gap-2.5">
                    <TypingDots />
                    <span className="text-xs text-text-muted font-medium">Checking safe menus...</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={endRef} />
          </div>

          {/* Suggested Prompt Pills */}
          <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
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
                className="text-xs whitespace-nowrap px-3.5 py-1.5 rounded-full bg-surface border border-border hover:border-primary hover:bg-primary-container text-primary-text transition shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3.5 border-t border-border bg-surface flex gap-2"
          >
            <input
              type="text"
              aria-label="Message Genie"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Genie to swap a dish, check allergens, or confirm your order..."
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:bg-surface focus:outline-none focus:border-primary transition"
            />
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-shine px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary rounded-xl text-sm font-semibold flex items-center gap-1.5 shrink-0"
            >
              <span>Send</span>
              <Send className="w-4 h-4" />
            </motion.button>
          </form>
        </section>

        {/* Right Live Cart / Order Preview Rail */}
        <aside className="lg:col-span-4 bg-surface border border-border rounded-2xl p-5 flex flex-col justify-between shadow-sm overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <ShoppingBag className="w-4 h-4 text-primary" />
                Live Cart
              </div>
              {hasItems && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-accent text-on-accent tabular-nums">
                  {cart.items.reduce((acc: number, i: any) => acc + i.quantity, 0)}
                </span>
              )}
            </div>

            {!hasItems ? (
              <div className="text-xs text-text-muted bg-background border border-dashed border-border-strong rounded-xl p-6 text-center space-y-1">
                <p className="font-semibold text-primary-text">Your cart is empty</p>
                <p>Ask Genie for safe meal suggestions to build your preview here.</p>
              </div>
            ) : (
              <div className="rounded-xl border-2 border-dashed border-warning overflow-hidden">
                <div className="bg-warning-container text-on-warning-container px-3 py-1.5 flex items-center justify-between text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Order Preview — Not Placed
                  </span>
                </div>
                <div className="p-3.5 space-y-3 bg-surface">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-border">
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
                  <div className="space-y-2">
                    {cart.items.map((item: any) => (
                      <div key={item.dish_id} className="flex justify-between items-center gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded-lg overflow-hidden border border-border shrink-0 bg-surface-subtle">
                            <FoodImage
                              src={getDishImageUrl(item.name, item.image_url)}
                              fallbackSrc={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                              alt={item.name}
                            />
                          </div>
                          <span className="truncate">
                            {item.quantity}× {item.name}
                          </span>
                        </div>
                        <span className="font-mono font-semibold tabular-nums shrink-0">₹{item.subtotal}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-border text-sm font-bold">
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
                className="w-full py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-on-primary font-semibold rounded-xl text-xs inline-flex items-center justify-center gap-1.5"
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
