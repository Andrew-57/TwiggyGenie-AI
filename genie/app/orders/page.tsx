"use client";

import React, { useEffect, useRef, useState } from "react";
import { Clock, XCircle, Package, Radio } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { API_BASE, apiFetch, getToken } from "@/lib/api";

const TERMINAL_STATES = new Set(["DELIVERED", "CANCELLED"]);

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [liveCount, setLiveCount] = useState(0);
  const [error, setError] = useState("");
  const activeStreams = useRef<Map<string, AbortController>>(new Map());

  const load = () =>
    apiFetch<{ orders: any[] }>("/api/orders")
      .then((d) => {
        setOrders(d.orders || []);
        setError("");
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  // G3: Subscribe via authenticated fetch-based SSE stream for each active order
  useEffect(() => {
    const token = getToken();
    const activeIds = new Set(orders.filter((o) => !TERMINAL_STATES.has(o.status)).map((o) => o.order_id));

    // Close streams for orders that reached terminal state or disappeared
    activeStreams.current.forEach((ctrl, id) => {
      if (!activeIds.has(id)) {
        ctrl.abort();
        activeStreams.current.delete(id);
      }
    });

    if (!token || activeIds.size === 0) {
      setLiveCount(activeStreams.current.size);
      return;
    }

    activeIds.forEach((orderId) => {
      if (activeStreams.current.has(orderId)) return;
      const ctrl = new AbortController();
      activeStreams.current.set(orderId, ctrl);

      (async () => {
        try {
          const resp = await fetch(`${API_BASE}/api/orders/${orderId}/stream`, {
            headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
            signal: ctrl.signal,
          });
          if (!resp.ok || !resp.body) {
            throw new Error(`SSE unavailable (${resp.status})`);
          }
          const reader = resp.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split("\n\n");
            buffer = frames.pop() || "";
            for (const frame of frames) {
              const dataLine = frame.split("\n").find((l) => l.startsWith("data:"));
              if (!dataLine) continue;
              const payload = JSON.parse(dataLine.slice(5).trim());
              setOrders((prev) => prev.map((o) => (o.order_id === payload.order_id ? payload : o)));
              if (TERMINAL_STATES.has(payload.status)) {
                ctrl.abort();
                activeStreams.current.delete(orderId);
                setLiveCount(activeStreams.current.size);
                return;
              }
            }
          }
        } catch {
          // Fallback silently to a single refresh if stream closes/aborts unexpectedly
          if (!ctrl.signal.aborted) {
            load();
          }
        } finally {
          activeStreams.current.delete(orderId);
          setLiveCount(activeStreams.current.size);
        }
      })();
    });

    setLiveCount(activeStreams.current.size);
  }, [orders]);

  useEffect(() => {
    const streams = activeStreams.current;
    return () => {
      streams.forEach((ctrl) => ctrl.abort());
      streams.clear();
    };
  }, []);

  const cancelOrder = async (orderId: string) => {
    setError("");
    try {
      const updated = await apiFetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
      setOrders((prev) => prev.map((o) => (o.order_id === orderId ? updated : o)));
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <DashboardShell title="My Orders" subtitle="Live order tracking (SSE) and history">
      <div className="max-w-4xl space-y-4">
        {liveCount > 0 && (
          <div className="flex items-center gap-2 text-xs text-primary font-semibold bg-primary-container border border-primary/20 rounded-xl px-3.5 py-2 w-fit">
            <Radio className="w-3.5 h-3.5" /> Live SSE updates active ({liveCount} order{liveCount > 1 ? "s" : ""})
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 bg-error/10 border border-error/30 text-error rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-10 text-center space-y-2">
            <Package className="w-8 h-8 text-secondary-text mx-auto" />
            <div className="text-sm font-semibold text-primary-text">No orders yet</div>
          </div>
        ) : (
          orders.map((o) => (
            <div key={o.order_id} className="bg-white border border-border rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <span className="font-mono text-xs font-semibold text-primary">{o.order_id}</span>
                  <h3 className="font-semibold text-base text-primary-text">{o.restaurant_name}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary-container text-primary">
                    {o.status}
                  </span>
                  {!TERMINAL_STATES.has(o.status) && (
                    <button
                      onClick={() => cancelOrder(o.order_id)}
                      className="text-xs font-semibold text-error hover:underline flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
              {o.items?.length > 0 && (
                <div className="text-xs text-secondary-text space-y-1">
                  {o.items.map((i: any) => (
                    <div key={i.dish_id} className="flex justify-between">
                      <span>{i.name} × {i.quantity}</span>
                      <span>₹{i.price * i.quantity}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="text-xs text-secondary-text flex items-center gap-4 pt-2 border-t border-border">
                <span className="font-bold text-primary-text">₹{o.total_amount}</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {o.eta_minutes} mins ETA
                </span>
              </div>
              {o.events?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {o.events.map((ev: any, idx: number) => (
                    <span key={idx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-background border border-border text-secondary-text">
                      {ev.status}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
