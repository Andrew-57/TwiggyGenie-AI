"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, XCircle, Package, Radio } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { FoodImage } from "@/components/FoodImage";
import { API_BASE, apiFetch, getToken } from "@/lib/api";
import { getDishImageUrl, getRestaurantImageUrl } from "@/lib/media";
import {
  LivePulseDot,
  OrderProgressTrack,
  SPRING_SNAPPY,
  StaggerGrid,
  StaggerItem,
} from "@/components/MotionPrimitives";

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
        <AnimatePresence>
          {liveCount > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 text-xs text-primary font-semibold bg-primary-container border border-primary/20 rounded-xl px-3.5 py-2 w-fit"
            >
              <LivePulseDot tone="primary" size="sm" />
              <Radio className="w-3.5 h-3.5" />
              Live SSE updates active ({liveCount} order{liveCount > 1 ? "s" : ""})
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <div role="alert" className="p-3 bg-error/10 border border-error/30 text-error rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-border rounded-2xl p-10 text-center space-y-2 shadow-sm shadow-primary/5"
          >
            <Package className="w-8 h-8 text-secondary-text mx-auto float-gentle" />
            <div className="text-sm font-semibold text-primary-text">No orders yet</div>
          </motion.div>
        ) : (
          <StaggerGrid className="space-y-4" stagger={0.05}>
            {orders.map((o) => (
              <StaggerItem key={o.order_id}>
                <div className="card-elevate bg-white border border-border rounded-2xl p-5 space-y-3.5">
                  <div className="flex flex-wrap justify-between items-center gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl overflow-hidden border border-border shrink-0 bg-surface-subtle">
                        <FoodImage
                          src={getRestaurantImageUrl(null, o.restaurant_image_url)}
                          alt={o.restaurant_name || "Restaurant"}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-primary">{o.order_id}</span>
                        <h3 className="font-semibold text-base text-primary-text truncate">{o.restaurant_name}</h3>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <motion.span
                        key={o.status}
                        initial={{ scale: 0.85, opacity: 0.6 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SPRING_SNAPPY}
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          o.status === "CANCELLED"
                            ? "bg-error-container text-error"
                            : o.status === "DELIVERED"
                            ? "bg-success-container text-success"
                            : "bg-primary-container text-primary"
                        }`}
                      >
                        {o.status}
                      </motion.span>
                      {!TERMINAL_STATES.has(o.status) && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={() => cancelOrder(o.order_id)}
                          className="text-xs font-semibold text-error hover:underline flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </motion.button>
                      )}
                    </div>
                  </div>

                  {/* Animated 5-step order progress track */}
                  <OrderProgressTrack status={o.status} />

                  {o.items?.length > 0 && (
                    <div className="text-xs text-secondary-text space-y-2">
                      {o.items.map((i: any) => (
                        <div key={i.dish_id} className="flex justify-between items-center gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg overflow-hidden border border-border shrink-0 bg-surface-subtle">
                              <FoodImage
                                src={getDishImageUrl(i.name, i.image_url)}
                                fallbackSrc={getRestaurantImageUrl(null, o.restaurant_image_url)}
                                alt={i.name}
                              />
                            </div>
                            <span className="truncate">
                              {i.name} × {i.quantity}
                            </span>
                          </div>
                          <span className="shrink-0">₹{i.price * i.quantity}</span>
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
                        <motion.span
                          key={`${ev.status}-${idx}`}
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={SPRING_SNAPPY}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-background border border-border text-secondary-text"
                        >
                          {ev.status}
                        </motion.span>
                      ))}
                    </div>
                  )}
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </div>
    </DashboardShell>
  );
}
