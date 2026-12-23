"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, Wrench, CheckCircle2, ShoppingCart } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
  tool_calls?: any[];
  model?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx} className="font-semibold">{part.slice(2, -2)}</strong>;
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
  }, [messages]);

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
        { role: "assistant", content: data.reply, tool_calls: data.tool_calls, model: data.model },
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
        <div className="lg:col-span-2 bg-white border border-border rounded-2xl flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                {m.tool_calls && m.tool_calls.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5 max-w-xl">
                    {m.tool_calls.map((tc, tIdx) => (
                      <details
                        key={tIdx}
                        className="text-xs bg-background border border-border rounded-lg px-2.5 py-1 text-primary-text"
                      >
                        <summary className="cursor-pointer flex items-center gap-1.5 font-mono">
                          <Wrench className="w-3 h-3 text-primary" />
                          <span>{tc.tool}</span>
                          {tc.error ? (
                            <span className="text-error">(blocked)</span>
                          ) : (
                            <CheckCircle2 className="w-3 h-3 text-primary" />
                          )}
                        </summary>
                        <pre className="mt-1.5 text-[11px] text-secondary-text overflow-x-auto max-w-md font-mono">
                          {JSON.stringify({ args: tc.args, error: tc.error }, null, 2)}
                        </pre>
                      </details>
                    ))}
                  </div>
                )}
                <div
                  className={`max-w-xl rounded-2xl px-4 py-3 text-sm ${
                    m.role === "user" ? "bg-primary text-white whitespace-pre-wrap" : "bg-background border border-border text-primary-text"
                  }`}
                >
                  {m.role === "assistant" ? <SafeMarkdown content={m.content} /> : m.content}
                  {m.role === "assistant" && m.model && (
                    <div className="mt-2 pt-1.5 border-t border-border/60 text-[10px] font-mono text-secondary-text">
                      {m.model === "fallback-deterministic"
                        ? "Mode: deterministic fallback (live LLM unavailable)"
                        : `Model: ${m.model}`}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="bg-background border border-border rounded-2xl px-4 py-3 text-sm text-secondary-text w-fit">
                Genie is thinking...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
            {[
              "Order something spicy under ₹300 in 30 mins",
              "Something nice",
              "Yes, confirm and place order",
            ].map((q) => (
              <button
                key={q}
                onClick={() => sendMessage(q)}
                className="text-xs whitespace-nowrap px-3 py-1.5 rounded-full bg-background border border-border hover:border-primary text-primary-text transition"
              >
                {q}
              </button>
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
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Genie to find dishes, edit your cart, or place an order..."
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-5 py-2.5 bg-primary hover:bg-primary-hover disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>

        {/* Live Cart Summary */}
        <div className="bg-white border border-border rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 font-display font-bold text-base mb-4">
              <ShoppingCart className="w-4 h-4 text-primary" />
              Live Cart
            </div>
            {!cart || cart.items?.length === 0 ? (
              <div className="text-xs text-secondary-text bg-background border border-border rounded-xl p-6 text-center">
                Your cart is empty.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-primary">{cart.restaurant_name}</div>
                {cart.items.map((item: any) => (
                  <div key={item.dish_id} className="flex justify-between text-xs border-b border-border pb-2">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-semibold">₹{item.subtotal}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm font-bold pt-1">
                  <span>Total ({cart.eta_minutes}m ETA)</span>
                  <span>₹{cart.total_amount}</span>
                </div>
              </div>
            )}
          </div>
          <Link
            href="/cart"
            className="mt-4 w-full py-2.5 bg-accent hover:bg-accent/90 text-primary-text font-semibold rounded-xl text-xs text-center transition"
          >
            Go to Cart & Checkout
          </Link>
        </div>
      </div>
    </DashboardShell>
  );
}
