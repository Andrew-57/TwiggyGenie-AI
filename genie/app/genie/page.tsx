"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Send, Wrench, CheckCircle2, ShoppingCart, AlertTriangle } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { apiFetch } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
import {
  AnimatedNumber,
  EASE_OUT,
  SPRING_SNAPPY,
  TypingDots,
} from "@/components/MotionPrimitives";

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
        <code key={idx} className="px-1 py-0.5 rounded bg-white border border-border font-mono text-[11px]">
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

export default function GenieChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        'Hi! I am Genie, your Twiggy AI assistant. Tell me what you want to eat — e.g. "order something spicy under ₹300 in 30 mins".',
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<any>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiFetch("/api/cart").then(setCart).catch(() => {});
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

  return (
    <DashboardShell title="Genie AI Chat" subtitle="Natural-language food ordering powered by LangGraph & MCP">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-10rem)]">
        {/* Chat Column */}
        <div className="lg:col-span-2 bg-white border border-border rounded-2xl flex flex-col overflow-hidden shadow-sm shadow-primary/5">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <AnimatePresence initial={false}>
              {messages.map((m, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 12, x: m.role === "user" ? 12 : -12 }}
                  animate={{ opacity: 1, y: 0, x: 0 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  {m.tool_calls && m.tool_calls.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5 max-w-xl">
                      {m.tool_calls.map((tc, tIdx) => (
                        <motion.details
                          key={tIdx}
                          initial={{ opacity: 0, scale: 0.88 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: tIdx * 0.06, ...SPRING_SNAPPY }}
                          className="text-xs bg-background border border-border hover:border-primary/40 rounded-lg px-2.5 py-1 text-primary-text transition-colors"
                        >
                          <summary className="cursor-pointer flex items-center gap-1.5 font-mono">
                            <Wrench className="w-3 h-3 text-primary" />
                            <span>{tc.tool}</span>
                            {tc.error ? (
                              <span className="inline-flex items-center gap-0.5 text-error">
                                <AlertTriangle className="w-3 h-3" /> blocked
                              </span>
                            ) : (
                              <CheckCircle2 className="w-3 h-3 text-success" />
                            )}
                          </summary>
                          <pre className="mt-1.5 text-[11px] text-secondary-text overflow-x-auto max-w-md font-mono">
                            {JSON.stringify({ args: tc.args, error: tc.error }, null, 2)}
                          </pre>
                        </motion.details>
                      ))}
                    </div>
                  )}
                  <div
                    className={`max-w-xl rounded-2xl px-4 py-3 text-sm ${
                      m.role === "user"
                        ? "bg-gradient-to-br from-primary to-secondary text-white whitespace-pre-wrap shadow-sm shadow-primary/20"
                        : "bg-background border border-border text-primary-text"
                    }`}
                  >
                    {m.role === "assistant" ? <SafeMarkdown content={m.content} /> : m.content}
                    {m.role === "assistant" && m.model && (
                      <div className="mt-2 pt-1.5 border-t border-border/60 text-[10px] font-mono text-secondary-text">
                        {m.fallback_reason
                          ? m.fallback_reason
                          : m.model === "fallback-deterministic"
                          ? "Mode: deterministic fallback (live LLM unavailable)"
                          : `Model: ${m.model}`}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            <AnimatePresence>
              {loading && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="bg-background border border-border rounded-2xl px-4 py-3 w-fit flex items-center gap-2.5"
                >
                  <TypingDots />
                  <span className="text-xs text-secondary-text font-medium">Checking safe menus...</span>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={endRef} />
          </div>

          <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
            {[
              "Order something spicy under ₹300 in 30 mins",
              "Something nice",
              "Yes, confirm and place order",
            ].map((q) => (
              <motion.button
                key={q}
                whileHover={{ y: -1, scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => sendMessage(q)}
                className="text-xs whitespace-nowrap px-3 py-1.5 rounded-full bg-background border border-border hover:border-primary hover:bg-primary-container/50 text-primary-text transition"
              >
                {q}
              </motion.button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-border flex gap-2"
          >
            <input
              type="text"
              aria-label="Message Genie"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Genie to find dishes, edit your cart, or place an order..."
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition"
            />
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              type="submit"
              disabled={loading || !input.trim()}
              className="btn-shine px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition"
            >
              <Send className="w-4 h-4" /> Send
            </motion.button>
          </form>
        </div>

        {/* Live Animated Cart Summary */}
        <div className="bg-white border border-border rounded-2xl p-5 flex flex-col justify-between shadow-sm shadow-primary/5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <ShoppingCart className="w-4 h-4 text-primary" />
                Live Cart
              </div>
              {cart?.items?.length > 0 && (
                <motion.span
                  key={cart.items.length}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={SPRING_SNAPPY}
                  className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary-container text-primary"
                >
                  {cart.items.reduce((acc: number, i: any) => acc + i.quantity, 0)}
                </motion.span>
              )}
            </div>
            {!cart || cart.items?.length === 0 ? (
              <div className="text-xs text-secondary-text bg-background border border-border rounded-xl p-6 text-center">
                Your cart is empty.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg overflow-hidden border border-border shrink-0">
                    <FoodImage
                      src={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                      alt={cart.restaurant_name || "Restaurant"}
                    />
                  </div>
                  <div className="text-xs font-semibold text-primary truncate">{cart.restaurant_name}</div>
                </div>
                <AnimatePresence initial={false}>
                  {cart.items.map((item: any) => (
                    <motion.div
                      key={item.dish_id}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={SPRING_SNAPPY}
                      className="flex justify-between items-center gap-2 text-xs border-b border-border pb-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-lg overflow-hidden border border-border shrink-0 bg-surface-subtle">
                          <FoodImage
                            src={getDishImageUrl(item.name, item.image_url)}
                            fallbackSrc={getRestaurantImageUrl(null, cart.restaurant_image_url)}
                            alt={item.name}
                          />
                        </div>
                        <span className="truncate">
                          {item.name} × {item.quantity}
                        </span>
                      </div>
                      <span className="font-semibold shrink-0">₹{item.subtotal}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div className="flex justify-between text-sm font-bold pt-1">
                  <span>Total ({cart.eta_minutes}m ETA)</span>
                  <AnimatedNumber value={cart.total_amount} prefix="₹" />
                </div>
              </div>
            )}
          </div>
          <motion.div whileHover={{ y: -1, scale: 1.01 }} whileTap={{ scale: 0.97 }} transition={SPRING_SNAPPY}>
            <Link
              href="/cart"
              className="btn-shine mt-4 block w-full py-2.5 bg-accent hover:bg-accent-hover text-primary-text font-semibold rounded-xl text-xs text-center shadow-sm transition"
            >
              Go to Cart & Checkout
            </Link>
          </motion.div>
        </div>
      </div>
    </DashboardShell>
  );
}
